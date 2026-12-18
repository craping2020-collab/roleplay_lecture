// supabase/schema.sql 을 실제 Postgres(PGlite)에서 실행해 테이블·RLS·입장 함수를 검증한다.
// Supabase 대신 auth 스키마/롤을 최소한으로 흉내 낸다(auth.uid()는 request.jwt.claim.sub를 읽는다).
import test, { before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const schema = ["schema.sql", "002_privacy.sql"].map((f) => fs.readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8")).join(";\n");
const PROF = "11111111-1111-1111-1111-111111111111";
const PROF2 = "22222222-2222-2222-2222-222222222222";
const S1 = "aaaaaaaa-0000-0000-0000-000000000001";
const S2 = "aaaaaaaa-0000-0000-0000-000000000002";
const S3 = "aaaaaaaa-0000-0000-0000-000000000003";
const S4 = "aaaaaaaa-0000-0000-0000-000000000004";

const db = new PGlite();

async function as(uid, fn) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  await db.exec(uid ? "set role authenticated" : "set role anon");
  try { return await fn(); } finally { await db.exec("reset role"); }
}
const q = async (sql, params) => (await db.query(sql, params)).rows;

before(async () => {
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon nologin; create role authenticated nologin;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
  `);
  await db.exec(schema);
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant all on all tables in schema public to anon, authenticated;
    insert into auth.users(id) values ('${PROF}'), ('${PROF2}');
  `);
});

let sessionId, other, g0, g1;
const P = ["p1", "p2", "p3", "p4", "p5", "p6"].map((n, i) => `bbbbbbbb-0000-0000-0000-00000000000${i + 1}`);

test("교수가 수업을 만들고, 다른 교수는 볼 수 없다", async () => {
  sessionId = (await as(PROF, () => q(
    `insert into sessions (title, join_code, deck_snapshot) values ('수업A','ABC234','{"cards":[]}') returning id`)))[0].id;
  other = (await as(PROF2, () => q(
    `insert into sessions (title, join_code, deck_snapshot) values ('남의 수업','ZZZ999','{}') returning id`)))[0].id;
  assert.equal((await as(PROF, () => q(`select id from sessions`))).length, 1);
  assert.equal((await as(PROF2, () => q(`select id from sessions`))).length, 1);
  assert.equal((await as(PROF2, () => q(`select id from sessions where id=$1`, [sessionId]))).length, 0);
});

test("입장 코드는 중복될 수 없고, 형식이 맞아야 한다", async () => {
  await assert.rejects(as(PROF, () => q(`insert into sessions (title, join_code, deck_snapshot) values ('x','ABC234','{}')`)), /unique|duplicate/i);
  await assert.rejects(as(PROF, () => q(`insert into sessions (title, join_code, deck_snapshot) values ('x','ab','{}')`)), /check/i);
});

test("save_roster: 명단+조 저장, 이름 중복(공백·대소문자 무시) 방지", async () => {
  const groups = [
    { idx: 0, rounds: [{ index: 0 }], current_round: 0 },
    { idx: 1, rounds: [], current_round: 0 },
  ];
  const members = [
    { id: P[0], name: "김하나", track: "취업", card_ids: ["E-1", "E-2"], group_idx: 0 },
    { id: P[1], name: "이 둘", track: "", card_ids: ["F-1"], group_idx: 0 },
    { id: P[2], name: "박셋", track: "", card_ids: [], group_idx: 0 },
    { id: P[3], name: "최넷", track: "", card_ids: [], group_idx: 1 },
    { id: P[4], name: "정다섯", track: "", card_ids: [], group_idx: null },
  ];
  await as(PROF, () => q(`select save_roster($1, $2::jsonb, $3::jsonb)`, [sessionId, JSON.stringify(groups), JSON.stringify(members)]));
  const rows = await as(PROF, () => q(`select p.name, p.card_ids, g.idx, p.user_id from participants p left join groups g on g.id=p.group_id where p.session_id=$1 order by p.name`, [sessionId]));
  assert.equal(rows.length, 5);
  assert.deepEqual(rows.find((r) => r.name === "김하나").card_ids, ["E-1", "E-2"]);
  assert.equal(rows.find((r) => r.name === "정다섯").idx, null);
  assert.ok(rows.every((r) => r.user_id === null));
  g0 = (await q(`select id from groups where session_id=$1 and idx=0`, [sessionId]))[0].id;
  g1 = (await q(`select id from groups where session_id=$1 and idx=1`, [sessionId]))[0].id;

  const dup = [...members, { id: P[5], name: "김  하나", track: "", card_ids: [], group_idx: 1 }];
  await assert.rejects(as(PROF, () => q(`select save_roster($1, $2::jsonb, $3::jsonb)`, [sessionId, JSON.stringify(groups), JSON.stringify(dup)])), /unique|duplicate/i);
  assert.equal((await q(`select count(*)::int n from participants where session_id=$1`, [sessionId]))[0].n, 5); // 롤백됨
});

test("save_roster는 수업 소유자만 쓸 수 있다", async () => {
  await assert.rejects(as(PROF2, () => q(`select save_roster($1, '[]'::jsonb, '[]'::jsonb)`, [sessionId])), /not_owner/);
  await assert.rejects(as(S1, () => q(`select save_roster($1, '[]'::jsonb, '[]'::jsonb)`, [sessionId])), /not_owner/);
});

test("학생 입장: 코드는 소문자·공백·하이픈 허용, 미리 적힌 이름을 이어받는다", async () => {
  const r = await as(S1, () => q(`select join_session(' abc-234 ', '김  하나') r`));
  assert.equal(r[0].r.session_id, sessionId);
  assert.equal(r[0].r.participant_id, P[0]);
  const row = (await q(`select user_id, joined_at from participants where id=$1`, [P[0]]))[0];
  assert.equal(row.user_id, S1);
  assert.ok(row.joined_at);
  // 같은 사람이 다시 입장하면 같은 자리
  const again = await as(S1, () => q(`select join_session('ABC234', '아무이름') r`));
  assert.equal(again[0].r.participant_id, P[0]);
});

test("학생 입장: 이미 다른 사람이 쓴 이름은 막고, 잘못된 코드/이름은 오류", async () => {
  await assert.rejects(as(S2, () => q(`select join_session('ABC234', '김하나')`)), /name_taken/);
  await assert.rejects(as(S2, () => q(`select join_session('NOPE22', '누구')`)), /invalid_code/);
  await assert.rejects(as(S2, () => q(`select join_session('ABC234', '   ')`)), /invalid_name/);
  await assert.rejects(as(S2, () => q(`select join_session('ABC234', $1)`, ["가".repeat(31)])), /invalid_name/);
});

test("학생 입장: 명단에 없는 새 이름은 대기실에서만 추가된다", async () => {
  const r = await as(S2, () => q(`select join_session('ABC234', '지각생') r`));
  const row = (await q(`select name, group_id from participants where id=$1`, [r[0].r.participant_id]))[0];
  assert.equal(row.name, "지각생");
  assert.equal(row.group_id, null);
  await as(PROF, () => q(`update sessions set status='running' where id=$1`, [sessionId]));
  await assert.rejects(as(S3, () => q(`select join_session('ABC234', '또 지각생')`)), /session_started/);
  // 진행 중이어도 명단에 있는 이름은 입장 가능
  const ok = await as(S3, () => q(`select join_session('ABC234', '이둘') r`));
  assert.equal(ok[0].r.participant_id, P[1]);
});

test("종료된 수업은 입장할 수 없다", async () => {
  // 남의 수업은 종료시킬 수 없다(0행), 소유자만 종료시킬 수 있다
  const no = await as(PROF, () => db.query(`update sessions set status='closed' where id=$1`, [other]));
  assert.equal(no.affectedRows, 0);
  await as(PROF2, () => q(`update sessions set status='closed' where id=$1`, [other]));
  await assert.rejects(as(S4, () => q(`select join_session('ZZZ999', '누구')`)), /invalid_code/);
});

test("로그인하지 않은(anon) 사용자는 입장 함수를 호출할 수 없다", async () => {
  await assert.rejects(as(null, () => q(`select join_session('ABC234', '누구')`)), /permission denied/i);
});

test("학생 RLS: 내 수업의 수업·조·참여자만 읽고, 남의 수업은 안 보인다", async () => {
  assert.equal((await as(S1, () => q(`select id from sessions`))).length, 1);
  assert.equal((await as(S1, () => q(`select id from sessions where id=$1`, [other]))).length, 0);
  assert.equal((await as(S1, () => q(`select id from groups`))).length, 2);
  assert.equal((await as(S1, () => q(`select id from participants`))).length, 6); // 5 + 지각생
  assert.equal((await as(S4, () => q(`select id from sessions`))).length, 0); // 입장 안 한 사람
});

test("학생은 쓰기 불가: 조 진행·참여자 추가·수업 상태 변경 모두 막힌다", async () => {
  const up = await as(S1, () => db.query(`update groups set current_round = 3 where session_id=$1`, [sessionId]));
  assert.equal(up.affectedRows, 0);
  await assert.rejects(as(S1, () => q(`insert into participants (session_id, user_id, name) values ($1, $2, '해커')`, [sessionId, S1])), /row-level security/i);
  const st = await as(S1, () => db.query(`update sessions set status='lobby' where id=$1`, [sessionId]));
  assert.equal(st.affectedRows, 0);
  const del = await as(S1, () => db.query(`delete from participants where session_id=$1`, [sessionId]));
  assert.equal(del.affectedRows, 0);
});

test("교수가 라운드를 넘기면 학생이 새 값을 읽는다", async () => {
  await as(PROF, () => q(`update groups set current_round = 2 where session_id=$1 and idx=0`, [sessionId]));
  assert.equal((await as(S1, () => q(`select current_round from groups where idx=0`)))[0].current_round, 2);
  const dl = "2030-01-01T00:00:00Z";
  await as(PROF, () => q(`update sessions set round_deadline=$2 where id=$1`, [sessionId, dl]));
  assert.ok((await as(S1, () => q(`select round_deadline from sessions where id=$1`, [sessionId])))[0].round_deadline);
});

test("save_roster 재저장: 입장 연결(user_id)은 유지, 빠진 사람은 삭제", async () => {
  const groups = [{ idx: 0, rounds: [], current_round: 2 }];
  const members = [
    { id: P[0], name: "김하나(수정)", track: "", card_ids: ["E-1"], group_idx: 0 },
    { id: P[1], name: "이 둘", track: "", card_ids: ["F-1"], group_idx: 0 },
  ];
  await as(PROF, () => q(`select save_roster($1, $2::jsonb, $3::jsonb)`, [sessionId, JSON.stringify(groups), JSON.stringify(members)]));
  const rows = await q(`select id, name, user_id from participants where session_id=$1 order by name`, [sessionId]);
  assert.equal(rows.length, 2);
  assert.equal(rows.find((r) => r.id === P[0]).user_id, S1);
  assert.equal(rows.find((r) => r.id === P[0]).name, "김하나(수정)");
  assert.equal((await q(`select count(*)::int n from groups where session_id=$1`, [sessionId]))[0].n, 1);
  assert.equal((await q(`select current_round from groups where session_id=$1 and idx=0`, [sessionId]))[0].current_round, 2);
});

test("다른 교수의 참여자 id로 save_roster를 호출해도 남의 수업 데이터는 바뀌지 않는다", async () => {
  // PROF2가 자기 수업에 PROF 수업의 참여자 id를 끼워 넣어도, 그 행은 갱신되지 않는다
  await as(PROF2, () => q(`select save_roster($1, '[{"idx":0,"rounds":[],"current_round":0}]'::jsonb, $2::jsonb)`,
    [other, JSON.stringify([{ id: P[0], name: "탈취", track: "", card_ids: [], group_idx: 0 }])]).catch(() => null));
  const mine = (await q(`select name from participants where id=$1`, [P[0]]))[0];
  assert.equal(mine?.name, "김하나(수정)");
});

test("덱: 소유자만 접근, 템플릿은 모두 읽기", async () => {
  await as(PROF, () => q(`insert into decks (title, content) values ('내 덱', '{}'), ('공식', '{}')`));
  await as(PROF, () => q(`update decks set is_template = true where title='공식'`));
  assert.equal((await as(PROF, () => q(`select id from decks`))).length, 2);
  const seen = await as(PROF2, () => q(`select title from decks`));
  assert.deepEqual(seen.map((d) => d.title), ["공식"]);
  const hit = await as(PROF2, () => db.query(`update decks set title='해킹' where title='내 덱'`));
  assert.equal(hit.affectedRows, 0);
});

test("개인정보: delete_my_data는 내 것만 지우고, purge는 일반 사용자가 호출할 수 없다", async () => {
  const mine = (await as(PROF, () => q(`select count(*)::int n from sessions`)))[0].n;
  assert.ok(mine > 0);
  await as(PROF, () => q(`select delete_my_data()`));
  assert.equal((await as(PROF, () => q(`select count(*)::int n from sessions`)))[0].n, 0);
  assert.equal((await as(PROF, () => q(`select count(*)::int n from decks where not is_template`)))[0].n, 0);
  assert.ok((await as(PROF2, () => q(`select count(*)::int n from sessions`)))[0].n > 0, "다른 교수의 수업은 남아 있다");
  await assert.rejects(() => as(PROF2, () => q(`select purge_old_sessions(0)`)));
});
