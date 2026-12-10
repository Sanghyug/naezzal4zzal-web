import test from 'node:test';
import assert from 'node:assert/strict';
import { startSerialPolling } from '../src/lib/serialPolling.ts';
import { videoProgressCopy } from '../src/lib/videoProgress.ts';

test('a slow status request never overlaps or queues another request', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let calls = 0, finish;
  const stop = startSerialPolling(async () => {
    calls++;
    await new Promise(resolve => { finish = resolve; });
  }, 5000);
  t.mock.timers.tick(5000);
  assert.equal(calls, 1);
  t.mock.timers.tick(60000);
  assert.equal(calls, 1);
  finish();
  await new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(4999);
  assert.equal(calls, 1);
  t.mock.timers.tick(1);
  assert.equal(calls, 2);
  stop();
  finish();
  await new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(60000);
  assert.equal(calls, 2);
});

test('a failed read retries after the delay and cleanup cancels the next read', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let calls = 0;
  const stop = startSerialPolling(async () => { calls++; throw Error('offline'); }, 5000);
  t.mock.timers.tick(5000);
  await new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(5000);
  assert.equal(calls, 2);
  await new Promise(resolve => setImmediate(resolve));
  stop();
  t.mock.timers.tick(60000);
  assert.equal(calls, 2);
});

test('pending receipt is not described as active video generation', () => {
  assert.match(videoProgressCopy('submitting').title, /접수/);
  assert.doesNotMatch(videoProgressCopy('submitting').detail, /제작 중|2분/);
  assert.match(videoProgressCopy('processing').detail, /제작 중/);
  assert.match(videoProgressCopy('storing').title, /완성된 영상/);
});
