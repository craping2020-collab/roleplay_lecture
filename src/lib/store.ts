// 덱 기본값·가져오기 도우미. 저장은 src/lib/repo 가 맡는다.
import seed from "@/data/seed-deck.json";
import type { Deck } from "./types";

export const sampleDeck = (): Deck => structuredClone(seed) as unknown as Deck;

export const blankDeck = (): Deck => ({
  title: "새 덱",
  description: "",
  roles: [
    { name: "수행자", color: "#2b4eff" },
    { name: "압박자", color: "#e8391a" },
    { name: "관찰자", color: "#0a8a57" },
  ],
  timerMarks: [60, 180, 240],
  common: {
    obs: ["첫 문장에 결론(핵심)을 말했다", "질문을 듣고 1~2초 멈춘 뒤 답했다", "한숨·언성·비꼬기 같은 감정 표현이 없었다"],
    labels: ["첫 문장에 결론 말하기", "1~2초 멈추고 답하기", "감정 드러내지 않기"],
    safety: [
      "① 이것은 훈련이며, 압박자의 대사는 역할일 뿐 인신공격이 아닙니다.",
      "② 힘들면 누구든 '정지'라고 말할 수 있고, '정지'가 들리면 즉시 멈춥니다. 이유는 묻지 않습니다.",
      "③ 압박자는 외모·나이·출신·가족·결혼 등 개인 특성을 언급하지 않습니다.",
      "④ 라운드가 끝나면 압박자는 해제 멘트를 하고 웃으며 역할에서 벗어납니다.",
      "⑤ 점수와 피드백은 성적이 아니라 성장 확인용입니다.",
    ],
    push: ["\"구체적으로 말씀해 주시겠어요?\"", "\"그래서 결론이 뭡니까?\""],
    save: [["생각할 시간이 필요할 때", "\"잠시 생각을 정리하고 답하겠습니다.\""]],
    techniques: [{ name: "멈춤", what: "질문을 듣고 1~2초 숨을 고른 뒤 답한다.", example: "(숨 한 번) \"네, 말씀드리겠습니다.\"", warn: "3초 넘게 말이 없으면 피하는 것처럼 보인다." }],
  },
  cards: [],
});

export const blankCard = (existingIds: string[]): Deck["cards"][number] => {
  let n = existingIds.length + 1;
  while (existingIds.includes(`K-${n}`)) n++;
  return {
    id: `K-${n}`, track: "", title: "새 카드", short: "", me: "", opp: "", goal: "", techs: [],
    data_title: "내 가상 자료", data: [], dont: "", p_goal: "", p_ban: "외모·나이·가족·출신 지역 질문, 인신공격 금지",
    release: "\"여기까지 하겠습니다. 수고하셨습니다.\" — 웃으며 역할에서 벗어난다.",
    obs: [], labels: [],
    flow: [
      { n: 1, name: "LV1 · 몸풀기", time: "0:00~1:00", act: "", qs: [] },
      { n: 2, name: "LV2 · 압박", time: "1:00~3:00", act: "", qs: [] },
      { n: 3, name: "LV3 · 시간 압박", time: "3:00~4:00", act: "", qs: [] },
    ],
    pressures: [["LV1 몸풀기", ""], ["LV2 압박", ""], ["LV3 시간 압박", ""]],
    tips: [],
    glossary: [],
  };
};

/** 가져오기: 최소한의 형태 검사 후 Deck으로 받는다. 잘못된 파일이면 오류를 던진다. */
export function parseDeckJson(text: string): Deck {
  const d = JSON.parse(text);
  if (!d || typeof d.title !== "string" || !Array.isArray(d.cards) || !d.common || !Array.isArray(d.roles) || d.roles.length !== 3 || !Array.isArray(d.timerMarks))
    throw new Error("덱 파일 형식이 아닙니다.");
  return d as Deck;
}
