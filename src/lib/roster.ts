// 명단·조 편집의 순수 함수들. 서버와 무관하며 화면과 로컬 저장소가 함께 쓴다.
import { assignCards } from "./assign.ts";
import { generateRounds, splitGroups } from "./rotation.ts";
import { nameKey, normalizeName, newId, type Group, type Participant } from "./model.ts";
import type { Deck } from "./types.ts";

export function membersOf(parts: Participant[], idx: number): Participant[] {
  return parts.filter((p) => p.groupIdx === idx);
}
export const groupIndexes = (parts: Participant[]): number[] =>
  [...new Set(parts.filter((p) => p.groupIdx != null).map((p) => p.groupIdx as number))].sort((a, b) => a - b);

function shuffled<T>(a: T[], rnd: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** 이름 목록("이름" 또는 "이름, 트랙")을 참여자로 바꾼다. 이미 있는 이름은 건너뛴다. */
export function addPeople(parts: Participant[], text: string): { parts: Participant[]; added: number; skipped: string[] } {
  const have = new Set(parts.map((p) => nameKey(p.name)));
  const out = [...parts];
  const skipped: string[] = [];
  let added = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const [n, ...rest] = line.split(/[,\t]/);
    const name = normalizeName(n);
    if (!name) continue;
    if (have.has(nameKey(name))) { skipped.push(name); continue; }
    have.add(nameKey(name));
    out.push({ id: newId(), name, track: rest.join(",").trim(), cardIds: [], groupIdx: null, userId: null });
    added++;
  }
  return { parts: out, added, skipped };
}

/** 모든 참여자를 3~5명 조로 자동 편성하고 카드·라운드를 만든다. */
export function autoAssign(parts: Participant[], deck: Deck, perPerson: number, opts: { shuffle?: boolean; rnd?: () => number } = {}): { participants: Participant[]; groups: Group[] } {
  if (parts.length < 3) throw new Error("조를 만들려면 최소 3명이 필요합니다.");
  if (deck.cards.length === 0) throw new Error("덱에 카드가 없습니다.");
  const rnd = opts.rnd ?? Math.random;
  const order = opts.shuffle === false ? [...parts] : shuffled(parts, rnd);
  const members = assignCards(order.map((p) => ({ name: p.name, track: p.track || undefined })), deck.cards, perPerson);
  const byId = new Map<string, Participant>();
  order.forEach((p, i) => byId.set(p.id, { ...p, cardIds: members[i].cardIds, groupIdx: null }));
  const parted = splitGroups(order.map((p) => byId.get(p.id)!));
  const minSize = Math.min(...parted.map((g) => g.length));
  if (perPerson > minSize - 1) throw new Error(`가장 작은 조가 ${minSize}명이라 1인당 수행 횟수는 최대 ${minSize - 1}회입니다.`);
  parted.forEach((g, gi) => g.forEach((p) => { p.groupIdx = gi; }));
  const participants = parts.map((p) => byId.get(p.id)!);
  return { participants, groups: rebuildRounds(participants, perPerson, []).groups };
}

/** 현재 조 구성으로 라운드표를 다시 만든다. 만들 수 없는 조는 rounds가 빈 채로 남고 problems에 나온다. */
export function rebuildRounds(parts: Participant[], perPerson: number, prev: Group[]): { groups: Group[]; problems: string[] } {
  const groups: Group[] = [];
  const problems: string[] = [];
  for (const idx of groupIndexes(parts)) {
    const ms = membersOf(parts, idx);
    const old = prev.find((g) => g.idx === idx);
    let rounds: Group["rounds"] = [];
    if (ms.length < 3) problems.push(`${idx + 1}조: 최소 3명이 필요합니다. (현재 ${ms.length}명)`);
    else if (perPerson > ms.length - 1) problems.push(`${idx + 1}조: ${ms.length}명이라 1인당 수행 횟수는 최대 ${ms.length - 1}회입니다.`);
    else if (ms.some((m) => m.cardIds.length === 0)) problems.push(`${idx + 1}조: 카드가 배정되지 않은 사람이 있습니다.`);
    else rounds = generateRounds(ms.map((m) => ({ id: m.id, name: m.name, cardIds: m.cardIds })), perPerson);
    groups.push({ idx, rounds, currentRound: Math.min(old?.currentRound ?? 0, Math.max(rounds.length - 1, 0)) });
  }
  return { groups, problems };
}

/** 시작 전 점검: 비어 있으면 수업을 시작해도 된다. */
export function rosterProblems(parts: Participant[], perPerson: number, deck: Deck): string[] {
  const out: string[] = [];
  const loose = parts.filter((p) => p.groupIdx == null);
  if (parts.length === 0) return ["참여자가 없습니다."];
  if (loose.length) out.push(`조가 없는 사람이 ${loose.length}명 있습니다: ${loose.slice(0, 5).map((p) => p.name).join(", ")}${loose.length > 5 ? " 외" : ""}`);
  out.push(...rebuildRounds(parts, perPerson, []).problems);
  const ids = new Set(deck.cards.map((c) => c.id));
  parts.forEach((p) => p.cardIds.filter((c) => !ids.has(c)).forEach((c) => out.push(`${p.name}: 덱에 없는 카드(${c})가 배정되어 있습니다.`)));
  return out;
}

export function movePerson(parts: Participant[], id: string, to: number | null): Participant[] {
  return parts.map((p) => (p.id === id ? { ...p, groupIdx: to } : p));
}
export function setPersonCards(parts: Participant[], id: string, cardIds: string[]): Participant[] {
  return parts.map((p) => (p.id === id ? { ...p, cardIds } : p));
}
export function removePerson(parts: Participant[], id: string): Participant[] {
  return parts.filter((p) => p.id !== id);
}
export function renamePerson(parts: Participant[], id: string, name: string): Participant[] {
  return parts.map((p) => (p.id === id ? { ...p, name: normalizeName(name) } : p));
}
export const nextGroupIdx = (parts: Participant[]): number => (groupIndexes(parts).at(-1) ?? -1) + 1;

/** 1인당 수행 횟수를 바꿀 때 카드 목록 길이를 맞춘다(모자라면 덱 카드를 돌려 채움). */
export function resizeCards(parts: Participant[], deck: Deck, perPerson: number): Participant[] {
  let ptr = 0;
  return parts.map((p) => {
    const ids = p.cardIds.slice(0, perPerson);
    while (ids.length < perPerson && deck.cards.length) ids.push(deck.cards[ptr++ % deck.cards.length].id);
    return { ...p, cardIds: ids };
  });
}

/** 빈 조 번호를 없애 0부터 연속되게 정리한다. */
export function compactGroups(parts: Participant[]): Participant[] {
  const map = new Map(groupIndexes(parts).map((idx, i) => [idx, i]));
  return parts.map((p) => (p.groupIdx == null ? p : { ...p, groupIdx: map.get(p.groupIdx)! }));
}
