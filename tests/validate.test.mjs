import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateDeck } from "../src/lib/validate.ts";

const seed = () => JSON.parse(fs.readFileSync(new URL("../src/data/seed-deck.json", import.meta.url), "utf8"));

test("이관한 샘플 덱은 오류가 없다", () => {
  const issues = validateDeck(seed());
  assert.deepEqual(issues.filter((i) => i.level === "error"), []);
});

test("카드 번호 중복과 빈 질문을 잡는다", () => {
  const d = seed();
  d.cards[1].id = d.cards[0].id;
  d.cards[2].flow[0].qs[0].say = " ";
  const errs = validateDeck(d).filter((i) => i.level === "error").map((i) => i.msg);
  assert.ok(errs.some((m) => m.includes("겹칩니다")));
  assert.ok(errs.some((m) => m.includes("질문 내용이 비어")));
});

test("타이머 순서와 빈 덱", () => {
  const d = seed();
  d.timerMarks = [120, 60, 240];
  d.cards = [];
  const errs = validateDeck(d).filter((i) => i.level === "error").map((i) => i.where);
  assert.ok(errs.includes("타이머"));
  assert.ok(errs.includes("덱"));
});

test("샘플 덱은 새 기준을 지킨다: 압박 3개 · 팁 3개 · 한 줄 설명", () => {
  const d = seed();
  for (const c of d.cards) {
    assert.equal(c.pressures.length, 3, `${c.id} 예상되는 압박`);
    assert.equal(c.tips.length, 3, `${c.id} 대응 팁`);
    assert.ok(c.labels.length === 3, `${c.id} 볼 것 3가지`);
    for (const k of ["short", "me", "opp", "goal"]) assert.ok(c[k].length <= 70, `${c.id}.${k} ${c[k].length}자`);
  }
  assert.deepEqual(validateDeck(d).filter((i) => i.level === "warn"), []);
});

test("너무 긴 상황 설명은 주의로 알려 준다", () => {
  const d = seed();
  d.cards[0].short = "가".repeat(90);
  assert.ok(validateDeck(d).some((i) => i.level === "warn" && i.msg.includes("90자")));
});
