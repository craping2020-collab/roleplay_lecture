import test from "node:test";
import assert from "node:assert/strict";
import { parsePeople, assignCards } from "../src/lib/assign.ts";

const cards = ["a", "b", "c", "d"].map((id, i) => ({ id, track: i < 2 ? "취업" : "창업" }));

test("parsePeople: 트랙, 빈 줄, 중복 이름", () => {
  const p = parsePeople("김하나, 취업\n\n이둘\n김하나\n  박셋 ,창업 ");
  assert.deepEqual(p, [
    { name: "김하나", track: "취업" },
    { name: "이둘" },
    { name: "김하나(2)" },
    { name: "박셋", track: "창업" },
  ]);
});

test("트랙이 있으면 해당 트랙 카드, 없으면 덱을 돌려 가며", () => {
  const m = assignCards([{ name: "A", track: "창업" }, { name: "B" }, { name: "C" }], cards, 2);
  assert.deepEqual(m[0].cardIds, ["c", "d"]);
  assert.deepEqual(m[1].cardIds, ["a", "b"]);
  assert.deepEqual(m[2].cardIds, ["c", "d"]);
});

test("트랙 카드가 부족하면 반복, 없는 트랙은 자동 배정", () => {
  const m = assignCards([{ name: "A", track: "창업" }, { name: "B", track: "없는트랙" }], [cards[0], cards[2]], 2);
  assert.deepEqual(m[0].cardIds, ["c", "c"]);
  assert.deepEqual(m[1].cardIds, ["a", "c"]);
});

test("카드 없음", () => {
  assert.throws(() => assignCards([{ name: "A" }], [], 1));
});
