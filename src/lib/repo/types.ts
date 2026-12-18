import type { Deck } from "../types";
import type { Group, Participant, SessionFull, SessionLive, SessionStatus, SessionSummary } from "../model";

export type StoredDeck = { id: string; updatedAt: number; deck: Deck };
export type AuthUser = { id: string; email?: string };

export type RepoErrorCode =
  | "invalid_code" | "invalid_name" | "name_taken" | "session_started"
  | "not_authenticated" | "not_owner" | "not_found" | "unknown";

export class RepoError extends Error {
  code: RepoErrorCode;
  constructor(code: RepoErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
  }
}

export const ERROR_TEXT: Record<RepoErrorCode, string> = {
  invalid_code: "수업 코드를 찾을 수 없거나 이미 종료된 수업입니다.",
  invalid_name: "이름은 1~30자로 입력해 주세요.",
  name_taken: "이미 다른 사람이 사용 중인 이름입니다. 본인 이름이 맞다면 교수에게 알려 주세요.",
  session_started: "수업이 이미 시작되어 명단에 없는 이름으로는 들어올 수 없습니다. 교수에게 이름 추가를 요청하세요.",
  not_authenticated: "로그인이 필요합니다.",
  not_owner: "이 수업을 수정할 권한이 없습니다.",
  not_found: "찾을 수 없습니다.",
  unknown: "문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.",
};

export type CreateSessionInput = { title: string; deck: Deck; perPerson: number; roundMinutes: number; participants: Participant[] };

/** 화면이 쓰는 저장소 인터페이스. 구현: local.ts(브라우저 안), supabase.ts(서버). */
export interface Repo {
  mode: "local" | "supabase";

  // 교수 계정
  currentUser(): Promise<AuthUser | null>;
  signInWithEmail(email: string): Promise<void>;
  signOut(): Promise<void>;

  // 덱
  listDecks(): Promise<StoredDeck[]>;
  getDeck(id: string): Promise<StoredDeck | null>;
  createDeck(deck: Deck): Promise<StoredDeck>;
  saveDeck(id: string, deck: Deck): Promise<void>;
  deleteDeck(id: string): Promise<void>;

  // 수업 (교수)
  listSessions(): Promise<SessionSummary[]>;
  createSession(input: CreateSessionInput): Promise<SessionFull>;
  saveRoster(id: string, participants: Participant[], groups: Group[]): Promise<void>;
  setStatus(id: string, status: SessionStatus): Promise<void>;
  updateSettings(id: string, settings: { perPerson: number; roundMinutes: number }): Promise<void>;
  setRounds(id: string, updates: { idx: number; round: number }[]): Promise<void>;
  setDeadline(id: string, iso: string | null): Promise<void>;
  deleteSession(id: string): Promise<void>;
  deleteAllMyData(): Promise<void>; // 내 모든 수업·덱 삭제

  // 수업 읽기 (교수·학생 공통)
  getSession(id: string): Promise<SessionFull | null>; // 덱 포함, 처음 한 번
  pollSession(id: string): Promise<SessionLive | null>; // 덱 제외, 주기적 갱신

  // 학생
  myId(): Promise<string | null>;
  join(code: string, name: string): Promise<{ sessionId: string; participantId: string }>;
}
