// 실제 Supabase 프로젝트 스모크 테스트: node --env-file=.env.local scripts/smoke.mjs
// 교수 = 익명 세션 하나(소유자), 학생 = 다른 익명 세션. 끝나면 만든 수업을 지운다.
import { createClient } from "@supabase/supabase-js";
import seed from "../src/data/seed-deck.json" with { type: "json" };

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const mk = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let bad = 0;
const ok = (c, m, x = "") => { console.log((c ? "PASS " : "FAIL ") + m + (c ? "" : " " + x)); if (!c) bad++; };

const prof = mk(), stu = mk(), stu2 = mk();
for (const c of [prof, stu, stu2]) { const { error } = await c.auth.signInAnonymously(); if (error) { console.log("익명 로그인 실패", error.message); process.exit(1); } }

const [A, B, C] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
const code = "T" + Math.random().toString(36).slice(2, 7).toUpperCase().replace(/[01OIL]/g, "X");
const { data: s, error: e1 } = await prof.from("sessions").insert({ title: "smoke", join_code: code, settings: { perPerson: 1, roundMinutes: 5 }, deck_snapshot: seed }).select("id").single();
ok(!e1 && s, "교수: 수업 생성", e1?.message);
const id = s?.id;
try {
  const { error: e2 } = await prof.rpc("save_roster", { p_session: id,
    p_groups: [{ idx: 0, rounds: [{ cardId: "E-1", performer: A, presser: B, observers: [C] }, { cardId: "E-1", performer: B, presser: C, observers: [A] }], current_round: 0 }],
    p_members: [{ id: A, name: "김하나", track: "", card_ids: ["E-1"], group_idx: 0 }, { id: B, name: "이둘", track: "", card_ids: [], group_idx: 0 }, { id: C, name: "박셋", track: "", card_ids: [], group_idx: 0 }] });
  ok(!e2, "교수: 명단·조 저장(save_roster)", e2?.message);

  const j = await stu.rpc("join_session", { p_code: code, p_name: "김하나" });
  ok(!j.error && j.data?.session_id === id, "학생: 코드·이름으로 입장(명단 이름 선점)", j.error?.message);
  const j2 = await stu.rpc("join_session", { p_code: code, p_name: "김하나" });
  ok(!j2.error, "학생: 같은 사람이 다시 입장해도 OK(멱등)", j2.error?.message);
  const dup = await stu2.rpc("join_session", { p_code: code, p_name: "김하나" });
  ok(/name_taken/.test(dup.error?.message ?? ""), "다른 사람이 같은 이름 → name_taken", dup.error?.message);
  const bc = await stu2.rpc("join_session", { p_code: "ZZZZZZ", p_name: "누구" });
  ok(/invalid_code/.test(bc.error?.message ?? ""), "없는 코드 → invalid_code", bc.error?.message);

  const rd = await stu.from("sessions").select("id,title,status,deck_snapshot,groups(idx,current_round),participants(name,user_id)").eq("id", id).maybeSingle();
  ok(rd.data?.participants?.length === 3 && rd.data.participants.some((p) => p.user_id), "학생: 자기 수업 읽기 + 입장 표시", rd.error?.message);
  const other = await stu2.from("sessions").select("id").eq("id", id).maybeSingle();
  ok(!other.data, "입장 안 한 사람은 수업을 못 읽음(RLS)");
  const hack = await stu.from("sessions").update({ status: "closed" }).eq("id", id).select();
  ok(!hack.data?.length, "학생은 수업 상태를 못 바꿈(RLS)");
  const hack2 = await stu.from("groups").update({ current_round: 1 }).eq("session_id", id).select();
  ok(!hack2.data?.length, "학생은 라운드를 못 바꿈(RLS)");

  const st = await prof.from("sessions").update({ status: "running" }).eq("id", id).select();
  ok(st.data?.length === 1, "교수: 수업 시작");
  const late = await stu2.rpc("join_session", { p_code: code, p_name: "지각생" });
  ok(/session_started/.test(late.error?.message ?? ""), "시작 후 새 이름 입장 → session_started", late.error?.message);
  const rr = await prof.from("groups").update({ current_round: 1 }).eq("session_id", id).select();
  ok(rr.data?.length === 1, "교수: 라운드 이동");
  const dl = await prof.from("sessions").update({ round_deadline: new Date(Date.now() + 300000).toISOString() }).eq("id", id).select();
  ok(dl.data?.length === 1, "교수: 타이머 설정");
  const rd2 = await stu.from("sessions").select("round_deadline,groups(current_round)").eq("id", id).single();
  ok(rd2.data?.groups?.[0]?.current_round === 1 && rd2.data.round_deadline, "학생: 라운드·타이머 변경이 보임");
} finally {
  const del = await prof.from("sessions").delete().eq("id", id);
  ok(!del.error, "정리: 테스트 수업 삭제", del.error?.message);
}
console.log(bad ? `\n실패 ${bad}건` : "\n모두 통과");
process.exit(bad ? 1 : 0);
