import type { Deck, Round } from "./types.ts";

export type SessionStatus = "lobby" | "running" | "closed";

export type Participant = {
  id: string;
  name: string;
  track: string; // 자동 편성 때 같은 트랙의 카드를 우선 배정. 없으면 ""
  cardIds: string[]; // 수행자로 맡을 카드(바퀴 순서)
  groupIdx: number | null; // null = 아직 조에 속하지 않음
  userId: string | null; // 학생이 입장해 연결되면 채워짐. null = 교수가 미리 적어 둔 이름(미입장)
};

export type Group = { idx: number; rounds: Round[]; currentRound: number };

export type SessionMeta = {
  id: string;
  title: string;
  joinCode: string;
  status: SessionStatus;
  perPerson: number; // 1인당 수행 횟수
  roundMinutes: number; // 한 라운드 권장 시간(분) — 교수 타이머 기본값
  roundDeadline: string | null; // ISO. 교수 타이머가 끝나는 시각
  createdAt: string;
};

export type SessionLive = SessionMeta & { participants: Participant[]; groups: Group[] };
export type SessionFull = SessionLive & { deck: Deck };
export type SessionSummary = SessionMeta & { participantCount: number; groupCount: number };

// 헷갈리는 글자(0/O, 1/I/L)를 뺀 입장 코드
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function makeJoinCode(rand: () => number = Math.random, len = 6): string {
  let s = "";
  for (let i = 0; i < len; i++) s += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return s;
}
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const normalizeName = (s: string) => s.trim().replace(/\s+/g, " ");
/** 이름 비교용 키(대소문자·공백 무시) */
export const nameKey = (s: string) => normalizeName(s).toLowerCase().replace(/\s/g, "");

export function newId(): string {
  return globalThis.crypto.randomUUID();
}
