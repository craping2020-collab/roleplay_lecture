// Supabase 저장소. supabase/schema.sql 이 적용된 프로젝트에 연결한다.
// 교수 = 이메일(매직링크) 로그인, 학생 = 익명 로그인 + join_session 함수.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Group, Participant, SessionFull, SessionLive, SessionStatus, SessionSummary } from "../model";
import type { Deck } from "../types";
import { RepoError, type CreateSessionInput, type Repo, type RepoErrorCode, type StoredDeck } from "./types";
import { makeJoinCode } from "../model";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const hasSupabase = Boolean(URL && KEY);

let _sb: SupabaseClient | null = null;
const sb = (): SupabaseClient => (_sb ??= createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } }));

const CODES: RepoErrorCode[] = ["invalid_code", "invalid_name", "name_taken", "session_started", "not_authenticated", "not_owner"];
function fail(e: { message?: string; code?: string } | null | undefined): never {
  const msg = e?.message ?? "";
  const code = CODES.find((c) => msg.includes(c)) ?? "unknown";
  throw new RepoError(code, code === "unknown" ? msg || "unknown" : undefined);
}
const must = <T,>(r: { data: T | null; error: { message?: string } | null }): T => {
  if (r.error) fail(r.error);
  return r.data as T;
};

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const metaOf = (r: Row) => ({
  id: r.id as string,
  title: r.title as string,
  joinCode: r.join_code as string,
  status: r.status as SessionStatus,
  perPerson: Number(r.settings?.perPerson ?? 2),
  roundMinutes: Number(r.settings?.roundMinutes ?? 12),
  roundDeadline: (r.round_deadline as string | null) ?? null,
  createdAt: r.created_at as string,
});

function groupsOf(rows: Row[]): { groups: Group[]; idxById: Map<string, number> } {
  const idxById = new Map<string, number>();
  const groups = rows.map((g) => { idxById.set(g.id, g.idx); return { idx: g.idx as number, rounds: g.rounds ?? [], currentRound: g.current_round as number }; })
    .sort((a, b) => a.idx - b.idx);
  return { groups, idxById };
}
const participantsOf = (rows: Row[], idxById: Map<string, number>): Participant[] =>
  rows.map((p) => ({
    id: p.id, name: p.name, track: p.track ?? "", cardIds: p.card_ids ?? [],
    groupIdx: p.group_id ? (idxById.get(p.group_id) ?? null) : null, userId: p.user_id ?? null,
  })).sort((a, b) => a.name.localeCompare(b.name, "ko"));

const LIVE_COLS = "id,title,join_code,status,settings,round_deadline,created_at,groups(id,idx,rounds,current_round),participants(id,name,track,card_ids,group_id,user_id)";

async function liveOf(id: string, withDeck: boolean): Promise<(SessionLive & { deck?: Deck }) | null> {
  const cols = withDeck ? `${LIVE_COLS},deck_snapshot` : LIVE_COLS;
  const { data, error } = await sb().from("sessions").select(cols).eq("id", id).maybeSingle();
  if (error) fail(error);
  if (!data) return null;
  const r = data as unknown as Row;
  const { groups, idxById } = groupsOf(r.groups ?? []);
  return { ...metaOf(r), groups, participants: participantsOf(r.participants ?? [], idxById), ...(withDeck ? { deck: r.deck_snapshot as Deck } : {}) };
}

const deckOf = (r: Row): StoredDeck => ({ id: r.id, updatedAt: Date.parse(r.updated_at), deck: r.content as Deck });

export const supabaseRepo: Repo = {
  mode: "supabase",

  async currentUser() {
    const { data } = await sb().auth.getSession();
    const u = data.session?.user;
    if (!u || u.is_anonymous) return null; // 익명(학생)은 교수 화면에 들어올 수 없다
    return { id: u.id, email: u.email ?? undefined };
  },
  async signInWithEmail(email) {
    const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    if (error) throw new RepoError("unknown", error.message);
  },
  async signOut() { await sb().auth.signOut(); },

  async listDecks() {
    const rows = must(await sb().from("decks").select("*").eq("is_template", false).order("updated_at", { ascending: false }));
    return (rows as Row[]).map(deckOf);
  },
  async getDeck(id) {
    const { data, error } = await sb().from("decks").select("*").eq("id", id).maybeSingle();
    if (error) fail(error);
    return data ? deckOf(data) : null;
  },
  async createDeck(deck) {
    const row = must<Row>(await sb().from("decks").insert({ title: deck.title, description: deck.description, content: deck }).select("*").single());
    return deckOf(row);
  },
  async saveDeck(id, deck) {
    const { error } = await sb().from("decks").update({ title: deck.title, description: deck.description, content: deck }).eq("id", id);
    if (error) fail(error);
  },
  async deleteDeck(id) {
    const { error } = await sb().from("decks").delete().eq("id", id);
    if (error) fail(error);
  },

  async listSessions(): Promise<SessionSummary[]> {
    const rows = must(await sb().from("sessions").select("id,title,join_code,status,settings,round_deadline,created_at,groups(id),participants(id)").order("created_at", { ascending: false }));
    return (rows as Row[]).map((r) => ({ ...metaOf(r), participantCount: (r.participants ?? []).length, groupCount: (r.groups ?? []).length }));
  },
  async createSession(input: CreateSessionInput) {
    let created: Row | null = null;
    for (let i = 0; i < 6 && !created; i++) {
      const { data, error } = await sb().from("sessions").insert({
        title: input.title, join_code: makeJoinCode(),
        settings: { perPerson: input.perPerson, roundMinutes: input.roundMinutes }, deck_snapshot: input.deck,
      }).select("id").single();
      if (error) { if (error.code === "23505") continue; fail(error); }
      created = (data as unknown as Row | null) ?? null;
    }
    if (!created) throw new RepoError("unknown", "입장 코드를 만들지 못했습니다. 다시 시도해 주세요.");
    if (input.participants.length) await this.saveRoster(created.id, input.participants, []);
    return (await this.getSession(created.id))!;
  },
  async saveRoster(id, participants, groups) {
    const { error } = await sb().rpc("save_roster", {
      p_session: id,
      p_groups: groups.map((g) => ({ idx: g.idx, rounds: g.rounds, current_round: g.currentRound })),
      p_members: participants.map((p) => ({ id: p.id, name: p.name, track: p.track, card_ids: p.cardIds, group_idx: p.groupIdx })),
    });
    if (error) fail(error);
  },
  async setStatus(id, status) {
    const { error } = await sb().from("sessions").update({ status }).eq("id", id);
    if (error) fail(error);
  },
  async updateSettings(id, st) {
    const { error } = await sb().from("sessions").update({ settings: st }).eq("id", id);
    if (error) fail(error);
  },
  async setRounds(id, updates) {
    const rs = await Promise.all(updates.map((u) => sb().from("groups").update({ current_round: u.round }).eq("session_id", id).eq("idx", u.idx)));
    const bad = rs.find((r) => r.error);
    if (bad?.error) fail(bad.error);
  },
  async setDeadline(id, iso) {
    const { error } = await sb().from("sessions").update({ round_deadline: iso }).eq("id", id);
    if (error) fail(error);
  },
  async deleteSession(id) {
    const { error } = await sb().from("sessions").delete().eq("id", id);
    if (error) fail(error);
  },
  async deleteAllMyData() {
    const { error } = await sb().rpc("delete_my_data");
    if (error) fail(error);
  },

  async getSession(id) {
    const r = await liveOf(id, true);
    return r ? ({ ...r, deck: r.deck as Deck } as SessionFull) : null;
  },
  async pollSession(id) {
    const r = await liveOf(id, false);
    return r;
  },

  async myId() {
    const { data } = await sb().auth.getSession();
    return data.session?.user.id ?? null;
  },
  async join(code, name) {
    const { data: s } = await sb().auth.getSession();
    if (!s.session) {
      const { error } = await sb().auth.signInAnonymously();
      if (error) throw new RepoError("unknown", `익명 로그인에 실패했습니다: ${error.message}`);
    }
    const { data, error } = await sb().rpc("join_session", { p_code: code, p_name: name });
    if (error) fail(error);
    const r = data as { session_id: string; participant_id: string };
    return { sessionId: r.session_id, participantId: r.participant_id };
  },
};
