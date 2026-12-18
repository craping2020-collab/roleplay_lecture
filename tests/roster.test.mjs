import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { makeJoinCode, nameKey, normalizeCode } from "../src/lib/model.ts";
import * as R from "../src/lib/roster.ts";

const deck = JSON.parse(fs.readFileSync(new URL("../src/data/seed-deck.json", import.meta.url), "utf8"));
const people = (n) => R.addPeople([], Array.from({ length: n }, (_, i) => `학생${i + 1}`).join("\n")).parts;

test("입장 코드: 6자, 헷갈리는 글자 없음", () => {
  for (let i = 0; i < 200; i++) assert.match(makeJoinCode(), /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  assert.equal(normalizeCode(" ab-c 12 "), "ABC12");
  assert.equal(nameKey(" 김  하나 "), nameKey("김하나"));
});

test("addPeople: 트랙 파싱, 중복(공백·대소문자 무시) 건너뜀", () => {
  const a = R.addPeople([], "김하나, 취업\n이둘\n\n김 하나");
  assert.equal(a.added, 2);
  assert.deepEqual(a.skipped, ["김 하나"]);
  assert.equal(a.parts[0].track, "취업");
  const b = R.addPeople(a.parts, "이둘\n박셋");
  assert.equal(b.added, 1);
  assert.deepEqual(b.skipped, ["이둘"]);
});

test("autoAssign: 7명 → 4+3, 모두 조·카드를 받고 라운드표가 만들어진다", () => {
  const { participants, groups } = R.autoAssign(people(7), deck, 2, { shuffle: false });
  assert.deepEqual(groups.map((g) => R.membersOf(participants, g.idx).length), [4, 3]);
  assert.deepEqual(groups.map((g) => g.rounds.length), [8, 6]);
  assert.ok(participants.every((p) => p.groupIdx != null && p.cardIds.length === 2));
  assert.deepEqual(R.rosterProblems(participants, 2, deck), []);
});

test("autoAssign: 트랙이 있으면 해당 카드를 받는다", () => {
  const p = R.addPeople([], "A, 창업\nB, 취업\nC, 프리랜서").parts;
  const { participants } = R.autoAssign(p, deck, 2, { shuffle: false });
  const tr = (n) => participants.find((x) => x.name === n).cardIds.map((id) => deck.cards.find((c) => c.id === id).track);
  assert.deepEqual(tr("A"), ["창업", "창업"]);
  assert.deepEqual(tr("B"), ["취업", "취업"]);
});

test("autoAssign 오류: 3명 미만, 횟수 초과", () => {
  assert.throws(() => R.autoAssign(people(2), deck, 1));
  assert.throws(() => R.autoAssign(people(3), deck, 3));
});

test("수동 편집: 사람을 옮기면 점검이 문제를 알려 주고, 되돌리면 해결된다", () => {
  let { participants } = R.autoAssign(people(6), deck, 2, { shuffle: false }); // 3+3
  const mover = R.membersOf(participants, 1)[0];
  participants = R.movePerson(participants, mover.id, 0); // 4+2
  let probs = R.rosterProblems(participants, 2, deck);
  assert.ok(probs.some((m) => m.includes("2조") && m.includes("최소 3명")));
  participants = R.movePerson(participants, mover.id, 1);
  assert.deepEqual(R.rosterProblems(participants, 2, deck), []);
});

test("조 없는 사람(결석 처리)과 새 사람 추가 후 재편성 필요 표시", () => {
  let { participants } = R.autoAssign(people(6), deck, 1, { shuffle: false });
  participants = R.movePerson(participants, participants[0].id, null);
  assert.ok(R.rosterProblems(participants, 1, deck).some((m) => m.includes("조가 없는 사람")));
  participants = R.removePerson(participants, participants[0].id);
  assert.ok(R.rosterProblems(participants, 1, deck).some((m) => m.includes("최소 3명")));
});

test("rebuildRounds: 현재 라운드는 범위 안으로 유지", () => {
  const { participants, groups } = R.autoAssign(people(3), deck, 2, { shuffle: false });
  groups[0].currentRound = 5;
  const r = R.rebuildRounds(participants, 1, groups); // 라운드 수 3으로 줄어듦
  assert.equal(r.groups[0].rounds.length, 3);
  assert.equal(r.groups[0].currentRound, 2);
});

test("resizeCards: 횟수를 늘리면 채우고 줄이면 자른다", () => {
  const { participants } = R.autoAssign(people(4), deck, 2, { shuffle: false });
  assert.ok(R.resizeCards(participants, deck, 3).every((p) => p.cardIds.length === 3));
  assert.ok(R.resizeCards(participants, deck, 1).every((p) => p.cardIds.length === 1));
});

test("compactGroups: 빈 조 번호 정리", () => {
  const p = people(3).map((x, i) => ({ ...x, groupIdx: i === 0 ? 0 : 3 }));
  assert.deepEqual(R.compactGroups(p).map((x) => x.groupIdx), [0, 1, 1]);
});

test("덱에 없는 카드가 배정되면 점검이 알려 준다", () => {
  let { participants } = R.autoAssign(people(3), deck, 1, { shuffle: false });
  participants = R.setPersonCards(participants, participants[0].id, ["없는카드"]);
  assert.ok(R.rosterProblems(participants, 1, deck).some((m) => m.includes("덱에 없는 카드")));
});
