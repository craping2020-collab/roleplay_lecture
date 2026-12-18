// 덱(Deck) = 교수가 만드는 카드 묶음. 한 수업(Session)은 덱의 스냅샷을 사용한다.

export type ReactionKind = "good" | "bad" | "etc" | "next";
export type Reaction = { k: ReactionKind; cond: string; reply: string };
export type Question = { must: boolean; say: string; reps: Reaction[] };
export type Stage = {
  n: number;
  name: string;
  time: string; // 표시용 "1:00~3:00"
  act: string;
  qs: Question[];
};

export type Card = {
  id: string;
  track: string; // 분류(취업/창업/…): 교수가 자유롭게 지정
  title: string;
  short: string; // 상황 한 줄
  me: string; // 수행자 설정
  opp: string; // 압박자 설정
  goal: string;
  techs: string[]; // 사용할 대처 기술 이름
  data_title: string;
  data: [string, string][];
  data_note?: string;
  dont: string; // " · "로 구분
  p_goal: string;
  p_ban: string;
  release: string;
  obs: string[]; // 관찰자 태도 체크 (카드 고유)
  labels: string[]; // 위 항목의 짧은 라벨(피드백 문장용)
  flow: Stage[];
  pressures: [string, string][]; // 수행자: 예상되는 압박 [단계 이름, 이런 말이 올 수 있어요]
  tips: [string, string][]; // 수행자: 대응 팁 [팁 이름, 이렇게 말해 보세요]
  glossary: [string, string][];
};

export type Technique = { name: string; what: string; example: string; warn: string };

export type DeckCommon = {
  obs: string[]; // 모든 카드 공통 태도 체크
  labels: string[];
  safety: string[];
  push: string[]; // 압박자 막힐 때 문장
  save: [string, string][]; // 수행자 막힐 때 문장
  techniques: Technique[];
};

export type RoleDef = { name: string; color: string };

export type Deck = {
  title: string;
  description: string;
  roles: [RoleDef, RoleDef, RoleDef]; // 수행자, 압박자, 관찰자 (이름·색은 변경 가능)
  timerMarks: [number, number, number]; // 단계 경계(초): 기본 60/180/240
  common: DeckCommon;
  cards: Card[];
};

// ---- 수업 진행 ----
export type Member = { id: string; name: string; cardIds: string[] };
export type Round = {
  index: number;
  performer: string;
  presser: string;
  observers: string[];
  cardId: string;
};
export type SessionSettings = { perPerson: number; groupSize: number };
