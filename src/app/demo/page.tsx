import PlayApp from "@/components/PlayApp";
import seed from "@/data/seed-deck.json";
import { generateRounds } from "@/lib/rotation";
import type { Deck, Member } from "@/lib/types";

const deck = seed as unknown as Deck;

// 데모 참여자: 취업/프리랜서/창업 카드 2장씩 (v1과 동일한 6라운드)
const members: Member[] = [
  { id: "m1", name: "가온", cardIds: ["E-1", "E-2"] },
  { id: "m2", name: "나래", cardIds: ["F-1", "F-2"] },
  { id: "m3", name: "다솜", cardIds: ["C-1", "C-2"] },
];
const rounds = generateRounds(members, 2);

export default function Demo() {
  return (
    <>
      <div className="demobar">샘플 체험 모드 · 기록은 이 브라우저에만 저장됩니다</div>
      <PlayApp deck={deck} members={members} rounds={rounds} storageKey="demo-v2" />
    </>
  );
}
