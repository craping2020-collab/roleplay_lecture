import type { Deck } from "./types.ts";

export type Issue = { level: "error" | "warn"; where: string; msg: string };

/** 수업에 쓰기 전에 교수에게 보여 줄 덱 점검. error가 있으면 수업 생성을 막는다. */
export function validateDeck(deck: Deck): Issue[] {
  const out: Issue[] = [];
  const err = (where: string, msg: string) => out.push({ level: "error", where, msg });
  const warn = (where: string, msg: string) => out.push({ level: "warn", where, msg });

  if (!deck.title.trim()) err("덱", "덱 이름이 비어 있습니다.");
  const [a, b, c] = deck.timerMarks;
  if (!(a > 0 && a < b && b < c)) err("타이머", "단계 시간은 1단계 < 2단계 < 끝 순서의 양수여야 합니다.");
  if (deck.roles.some((r) => !r.name.trim())) err("역할", "역할 이름이 비어 있습니다.");
  if (deck.cards.length === 0) err("덱", "카드가 한 장도 없습니다.");
  if (deck.common.safety.length === 0) warn("안전 수칙", "안전 수칙이 비어 있습니다. 압박 상황 훈련에는 '정지' 규칙을 꼭 넣으세요.");

  const ids = new Set<string>();
  const techNames = new Set(deck.common.techniques.map((t) => t.name));
  for (const card of deck.cards) {
    const w = `카드 ${card.id || "(번호 없음)"}`;
    if (!card.id.trim()) err(w, "카드 번호가 비어 있습니다.");
    else if (ids.has(card.id)) err(w, "카드 번호가 다른 카드와 겹칩니다.");
    ids.add(card.id);
    if (!card.title.trim()) err(w, "제목이 비어 있습니다.");
    if (!card.short.trim()) warn(w, "상황 한 줄 설명이 비어 있습니다.");
    if (!card.p_ban.trim()) warn(w, "압박자 금지 사항이 비어 있습니다. 개인 특성 질문 금지 등을 적어 두세요.");
    if (!card.release.trim()) warn(w, "압박 해제 멘트가 비어 있습니다.");
    if (card.flow.length === 0) err(w, "단계가 없습니다.");
    card.flow.forEach((s) => {
      if (s.qs.length === 0) err(w, `${s.name || s.n + "단계"}에 질문이 없습니다.`);
      if (!s.qs.some((q) => q.must)) warn(w, `${s.name || s.n + "단계"}에 필수(★) 질문이 없습니다.`);
      s.qs.forEach((q, i) => {
        if (!q.say.trim()) err(w, `${s.name || s.n + "단계"} ${i + 1}번 질문 내용이 비어 있습니다.`);
        if (q.reps.length === 0) warn(w, `${s.name || s.n + "단계"} ${i + 1}번 질문에 반응 대본이 없습니다.`);
      });
    });
    if (card.obs.length === 0) warn(w, "관찰자 체크 항목이 없습니다.");
    if (card.pressures.length === 0) warn(w, "'예상되는 압박'이 비어 있습니다. 수행자가 무엇을 준비할지 알 수 없습니다.");
    if (card.tips.length === 0) warn(w, "'대응 팁'이 비어 있습니다.");
    (["short", "me", "opp", "goal"] as const).forEach((k) => {
      if (card[k].length > 70) warn(w, `'${{ short: "상황", me: "수행자 설정", opp: "상대 설정", goal: "목표" }[k]}'이 ${card[k].length}자입니다. 한 줄(70자 이내)로 줄이면 학생이 빨리 읽습니다.`);
    });
    card.techs.filter((t) => !techNames.has(t)).forEach((t) => warn(w, `'${t}'는 대처 기술 목록에 없습니다.`));
  }
  return out;
}
