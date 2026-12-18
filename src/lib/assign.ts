import type { Card, Member } from "./types.ts";

export type Person = { name: string; track?: string };

/** "이름" 또는 "이름, 트랙" 줄들을 읽는다. 빈 줄은 무시, 같은 이름은 (2)를 붙여 구분. */
export function parsePeople(text: string): Person[] {
  const seen = new Map<string, number>();
  const out: Person[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const [n, ...rest] = line.split(/[,\t]/);
    let name = n.trim();
    if (!name) continue;
    const c = (seen.get(name) ?? 0) + 1;
    seen.set(name, c);
    if (c > 1) name = `${name}(${c})`;
    const track = rest.join(",").trim();
    out.push(track ? { name, track } : { name });
  }
  return out;
}

/**
 * 사람마다 수행자로 맡을 카드를 정한다.
 * - 트랙이 적혀 있고 같은 트랙 카드가 있으면 그 카드들을 순서대로(부족하면 반복).
 * - 아니면 덱 전체 카드를 돌려 가며 배정(사람마다 겹치지 않게 최대한 분산).
 */
export function assignCards(people: Person[], cards: Card[], perPerson: number): Member[] {
  if (cards.length === 0) throw new Error("카드가 없습니다.");
  let ptr = 0;
  return people.map((p, i) => {
    const pool = p.track ? cards.filter((c) => c.track === p.track) : [];
    const ids: string[] = [];
    for (let j = 0; j < perPerson; j++) {
      if (pool.length) ids.push(pool[j % pool.length].id);
      else { ids.push(cards[ptr % cards.length].id); ptr++; }
    }
    return { id: `m${i}`, name: p.name, cardIds: ids };
  });
}
