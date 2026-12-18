// 브라우저 안에서 서버를 흉내 내는 저장소. 같은 브라우저의 여러 탭이 교수·학생 역할을 하며
// 전체 수업 흐름을 시연·테스트할 수 있다. (실서비스는 supabase.ts)
// 입장 규칙은 supabase/schema.sql 의 join_session 과 같게 유지한다.
import { makeJoinCode, newId, nameKey, normalizeCode, normalizeName, type Group, type Participant, type SessionFull, type SessionLive, type SessionStatus, type SessionSummary } from "../model";
import type { Deck } from "../types";
import { RepoError, type CreateSessionInput, type Repo, type StoredDeck } from "./types";

const DECKS = "rp2:decks";
const SESSIONS = "rp2:l:sessions";
const PROF = "local-prof";

const read = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") as T; } catch { return d; } };
const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

const sessions = () => read<SessionFull[]>(SESSIONS, []);
function mutate<T>(id: string, fn: (s: SessionFull) => T): T {
  const all = sessions();
  const s = all.find((x) => x.id === id);
  if (!s) throw new RepoError("not_found");
  const out = fn(s);
  write(SESSIONS, all);
  return out;
}
const live = ({ deck: _deck, ...rest }: SessionFull): SessionLive => rest;

export const localRepo: Repo = {
  mode: "local",

  async currentUser() { return { id: PROF, email: "체험 모드" }; },
  async signInWithEmail() {},
  async signOut() {},

  async listDecks() {
    return read<StoredDeck[]>(DECKS, []).sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async getDeck(id) { return read<StoredDeck[]>(DECKS, []).find((d) => d.id === id) ?? null; },
  async createDeck(deck) {
    const rec = { id: newId(), updatedAt: Date.now(), deck };
    write(DECKS, [...read<StoredDeck[]>(DECKS, []), rec]);
    return rec;
  },
  async saveDeck(id, deck) {
    write(DECKS, read<StoredDeck[]>(DECKS, []).map((d) => (d.id === id ? { ...d, deck, updatedAt: Date.now() } : d)));
  },
  async deleteDeck(id) { write(DECKS, read<StoredDeck[]>(DECKS, []).filter((d) => d.id !== id)); },

  async listSessions(): Promise<SessionSummary[]> {
    return sessions()
      .map(({ deck: _d, participants, groups, ...m }) => ({ ...m, participantCount: participants.length, groupCount: groups.length }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async createSession(input: CreateSessionInput) {
    const all = sessions();
    let joinCode = makeJoinCode();
    while (all.some((s) => s.joinCode === joinCode)) joinCode = makeJoinCode();
    const s: SessionFull = {
      id: newId(), title: input.title, joinCode, status: "lobby",
      perPerson: input.perPerson, roundMinutes: input.roundMinutes, roundDeadline: null,
      createdAt: new Date().toISOString(),
      deck: structuredClone(input.deck), participants: input.participants, groups: [],
    };
    write(SESSIONS, [...all, s]);
    return s;
  },
  async saveRoster(id, participants, groups) {
    mutate(id, (s) => {
      // 입장 연결(userId)은 서버와 같이 기존 값을 유지한다
      const prev = new Map(s.participants.map((p) => [p.id, p]));
      const keys = new Set<string>();
      for (const p of participants) {
        const k = nameKey(p.name);
        if (keys.has(k)) throw new RepoError("name_taken", `이름이 겹칩니다: ${p.name}`);
        keys.add(k);
      }
      s.participants = participants.map((p) => ({ ...p, userId: prev.get(p.id)?.userId ?? null }));
      s.groups = groups;
    });
  },
  async setStatus(id, status: SessionStatus) { mutate(id, (s) => { s.status = status; }); },
  async updateSettings(id, st) { mutate(id, (s) => { s.perPerson = st.perPerson; s.roundMinutes = st.roundMinutes; }); },
  async setRounds(id, updates) {
    mutate(id, (s) => { for (const u of updates) { const g = s.groups.find((x) => x.idx === u.idx); if (g) g.currentRound = u.round; } });
  },
  async setDeadline(id, iso) { mutate(id, (s) => { s.roundDeadline = iso; }); },
  async deleteSession(id) { write(SESSIONS, sessions().filter((s) => s.id !== id)); },
  async deleteAllMyData() { write(SESSIONS, []); write(DECKS, []); },

  async getSession(id) { return sessions().find((s) => s.id === id) ?? null; },
  async pollSession(id) { const s = sessions().find((x) => x.id === id); return s ? live(s) : null; },

  async myId() {
    // 탭마다 다른 학생이 되도록 sessionStorage에 둔다
    let id = sessionStorage.getItem("rp2:l:uid");
    if (!id) { id = newId(); sessionStorage.setItem("rp2:l:uid", id); }
    return id;
  },
  async join(code, name) {
    const uid = (await this.myId())!;
    const v = normalizeName(name);
    if (v.length < 1 || v.length > 30) throw new RepoError("invalid_name");
    const c = normalizeCode(code);
    const s = sessions().find((x) => x.joinCode === c && x.status !== "closed");
    if (!s) throw new RepoError("invalid_code");
    return mutate(s.id, (sess) => {
      const mine = sess.participants.find((p) => p.userId === uid);
      if (mine) return { sessionId: sess.id, participantId: mine.id };
      const claim = sess.participants.find((p) => p.userId == null && nameKey(p.name) === nameKey(v));
      if (claim) { claim.userId = uid; return { sessionId: sess.id, participantId: claim.id }; }
      if (sess.participants.some((p) => nameKey(p.name) === nameKey(v))) throw new RepoError("name_taken");
      if (sess.status !== "lobby") throw new RepoError("session_started");
      const p: Participant = { id: newId(), name: v, track: "", cardIds: [], groupIdx: null, userId: uid };
      sess.participants.push(p);
      return { sessionId: sess.id, participantId: p.id };
    });
  },
};

export type { Deck, Group };
