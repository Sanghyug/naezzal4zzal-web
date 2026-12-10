import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import { sqliteStore, postgresStore } from '../server/launch/store.ts';
import { initialState, signup, reserveJob, settle } from '../server/launch/domain.ts';
import { LaunchService } from '../server/launch/service.ts';

const completedState = () => {
  const s = initialState(), now = Date.now();
  s.config.generation = true;
  signup(s, 'owner', 'identity-owner', now, undefined, now);
  const j = reserveJob(s, 'owner', 'single-request', 'fingerprint', 'memory', now);
  j.providerId = 'provider-existing';
  j.output = 'owner/existing.mp4';
  j.expires = now + 86400000;
  j.error = 'Temporary connection delay';
  settle(s, j.id, true, now);
  return { s, id: j.id };
};
const serviceFor = (store) => new LaunchService(store, {
  async get(bucket, key) {
    assert.equal(bucket, 'launch-results');
    assert.equal(key, 'owner/existing.mp4');
    return Buffer.from('existing video');
  },
}, { kind: 'disabled' }, { kind: 'heygen', async submit() { throw Error('must not regenerate'); } });

test('status, account and existing video reads succeed while a writer holds the ledger lock', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'nz-read-'));
  const file = path.join(dir, 'db.sqlite'), store = await sqliteStore(file);
  const { s, id } = completedState();
  const writer = new DatabaseSync(file);
  writer.prepare('UPDATE launch_state SET body=? WHERE id=1').run(JSON.stringify(s));
  const before = writer.prepare('SELECT body FROM launch_state WHERE id=1').get().body;
  writer.exec('BEGIN IMMEDIATE');
  const pending = structuredClone(s);
  pending.jobs[id].status = 'storing';
  writer.prepare('UPDATE launch_state SET body=? WHERE id=1').run(JSON.stringify(pending));
  try {
    const service = serviceFor(store);
    assert.equal((await service.config()).generation, true);
    assert.equal((await service.account('owner')).balance.available, 3);
    const j = await service.jobStatus('owner', id);
    assert.equal(j.status, 'completed');
    assert.equal(j.error, undefined);
    assert.equal(j.downloadable, true);
    assert.equal((await service.work('owner', id)).status, 'completed');
    assert.equal((await service.file('owner', id)).toString(), 'existing video');
    await assert.rejects(service.jobStatus('another-user', id), /찾지 못/);
    await assert.rejects(service.file('another-user', id), /찾지 못/);
    // Changes to a read snapshot must not leak back into the authoritative ledger.
    await store.read(snapshot => { snapshot.jobs[id].status = 'failed'; });
    assert.equal((await service.jobStatus('owner', id)).status, 'completed');
  } finally {
    writer.exec('ROLLBACK');
    assert.equal(writer.prepare('SELECT body FROM launch_state WHERE id=1').get().body, before);
    writer.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('Postgres polling uses committed snapshots without starting a write transaction', async (t) => {
  const { s, id } = completedState(), before = JSON.stringify(s);
  let reads = 0;
  t.mock.method(Pool.prototype, 'connect', async () => { throw Error('write connection is occupied'); });
  t.mock.method(Pool.prototype, 'query', async (sql, args) => {
    assert.match(sql, /^SELECT body /);
    assert.doesNotMatch(sql, /FOR UPDATE|INSERT|UPDATE|BEGIN/i);
    assert.deepEqual(args, ['test-reads']);
    reads++;
    return { rows: [{ body: structuredClone(s) }] };
  });
  const store = await postgresStore('postgres://unused.invalid/unused', 'test-reads');
  const service = serviceFor(store);
  await Promise.all(Array.from({ length: 20 }, () => service.jobStatus('owner', id)));
  await service.account('owner');
  await service.config();
  await service.work('owner', id);
  await service.file('owner', id);
  assert.equal(reads, 24);
  assert.equal(JSON.stringify(s), before);
});
