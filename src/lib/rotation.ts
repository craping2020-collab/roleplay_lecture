import type { Member, Round } from "./types.ts";

/** 인원을 3명 단위 조로 나눈다. 남는 인원은 앞 조부터 1명씩 더해 4~5명 조가 된다. */
export function splitGroups<T>(items: T[]): T[][] {
  const n = items.length;
  if (n < 3) throw new Error("조를 만들려면 최소 3명이 필요합니다.");
  const g = Math.floor(n / 3);
  const sizes = Array<number>(g).fill(3);
  for (let i = 0; i < n % 3; i++) sizes[i % g]++;
  const out: T[][] = [];
  let at = 0;
  for (const s of sizes) {
    out.push(items.slice(at, at + s));
    at += s;
  }
  return out;
}

/**
 * 한 조의 라운드표를 만든다.
 * - 라운드는 j(바퀴)-우선 순서: 1바퀴에 모든 사람이 한 번씩 수행자.
 * - 압박자는 (i + 1 + j) mod n, 나머지는 관찰자.
 * - 카드는 수행자의 cardIds를 바퀴 순서대로 쓴다(없으면 오류).
 * 3명·perPerson=2이면 기존 v1의 6라운드와 동일하다.
 */
export function generateRounds(members: Member[], perPerson = 2): Round[] {
  const n = members.length;
  if (n < 3) throw new Error("조는 최소 3명이어야 합니다.");
  if (perPerson < 1 || perPerson > n - 1)
    throw new Error(`1인당 수행 횟수는 1~${n - 1}회입니다.`);
  const rounds: Round[] = [];
  for (let j = 0; j < perPerson; j++) {
    for (let i = 0; i < n; i++) {
      const performer = members[i];
      if (performer.cardIds.length === 0)
        throw new Error(`${performer.name}에게 배정된 카드가 없습니다.`);
      const pi = (i + 1 + j) % n;
      rounds.push({
        index: rounds.length,
        performer: performer.id,
        presser: members[pi].id,
        observers: members.filter((_, k) => k !== i && k !== pi).map((m) => m.id),
        cardId: performer.cardIds[j % performer.cardIds.length],
      });
    }
  }
  return rounds;
}

/** 라운드에서 해당 사람의 역할: 0 수행자, 1 압박자, 2 관찰자 */
export function roleOf(round: Round, memberId: string): 0 | 1 | 2 {
  if (round.performer === memberId) return 0;
  if (round.presser === memberId) return 1;
  return 2;
}
