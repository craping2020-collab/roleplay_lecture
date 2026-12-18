import test from "node:test";
import assert from "node:assert/strict";
import { splitGroups, generateRounds, roleOf } from "../src/lib/rotation.ts";

const m = (id, ...cardIds) => ({ id, name: id, cardIds });

test("3명 · 2바퀴는 v1의 6라운드와 같다", () => {
  const r = generateRounds([m("A", "E-1", "E-2"), m("B", "F-1", "F-2"), m("C", "C-1", "C-2")], 2);
  const got = r.map((x) => [x.performer, x.presser, x.observers[0], x.cardId].join(""));
  // v1: p=[수행,압박,관찰]
  assert.deepEqual(got, ["ABCE-1", "BCAF-1", "CABC-1", "ACBE-2", "BACF-2", "CBAC-2"]);
});

test("모든 라운드에서 세 역할이 서로 다르다", () => {
  for (const n of [3, 4, 5]) {
    const members = Array.from({ length: n }, (_, i) => m("P" + i, "x", "y"));
    for (const r of generateRounds(members, Math.min(2, n - 1))) {
      const all = [r.performer, r.presser, ...r.observers];
      assert.equal(new Set(all).size, n);
      assert.equal(r.observers.length, n - 2);
    }
  }
});

test("모두가 같은 횟수 수행자가 된다", () => {
  const members = ["A", "B", "C", "D"].map((id) => m(id, "x"));
  const r = generateRounds(members, 3);
  for (const mem of members) assert.equal(r.filter((x) => x.performer === mem.id).length, 3);
  // perPerson=3, n=4: 각자 나머지 3명을 한 번씩 압박자로 만난다
  for (const mem of members) {
    const pressers = r.filter((x) => x.performer === mem.id).map((x) => x.presser);
    assert.equal(new Set(pressers).size, 3);
  }
});

test("splitGroups", () => {
  const sizes = (n) => splitGroups(Array.from({ length: n }, (_, i) => i)).map((g) => g.length);
  assert.deepEqual(sizes(3), [3]);
  assert.deepEqual(sizes(4), [4]);
  assert.deepEqual(sizes(5), [5]);
  assert.deepEqual(sizes(6), [3, 3]);
  assert.deepEqual(sizes(7), [4, 3]);
  assert.deepEqual(sizes(8), [4, 4]);
  assert.deepEqual(sizes(10), [4, 3, 3]);
  assert.throws(() => sizes(2));
});

test("오류 처리", () => {
  assert.throws(() => generateRounds([m("A", "x"), m("B", "x")], 1));
  assert.throws(() => generateRounds([m("A", "x"), m("B", "x"), m("C", "x")], 3));
  assert.throws(() => generateRounds([m("A"), m("B", "x"), m("C", "x")], 1));
});

test("roleOf", () => {
  const [r] = generateRounds([m("A", "x"), m("B", "x"), m("C", "x")], 1);
  assert.equal(roleOf(r, "A"), 0);
  assert.equal(roleOf(r, "B"), 1);
  assert.equal(roleOf(r, "C"), 2);
});
