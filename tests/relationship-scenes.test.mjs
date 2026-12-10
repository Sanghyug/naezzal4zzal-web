import test from "node:test";
import assert from "node:assert/strict";
import { relationshipScenes, relationshipScene, scenesForCount } from "../src/lib/relationshipScenes.ts";
test("nine approved scenes, retired cheering keeps its historical title", () => {
  assert.equal(new Set(relationshipScenes.map(s => s.id)).size, 19);
  assert.equal(scenesForCount(0).length, 0);
  assert.equal(scenesForCount(1).length, 0);
  assert.deepEqual(scenesForCount(2).map(s => s.id), ["a03", "a01", "c04"]);
  assert.deepEqual(scenesForCount(3).map(s => s.id), ["b01", "b04", "b02"]);
  for (const count of [4, 7, 20]) {
    assert.deepEqual(scenesForCount(count).map(s => s.id), ["d01", "d04", "d06"]);
  }
  assert.equal(relationshipScene("d05").title, "골! 다 같이 환호");
  assert.equal(relationshipScene("d06").title, "장난꾸러기 등장");
  assert.equal(relationshipScene("arbitrary prompt"), undefined);
});
