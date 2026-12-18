-- 압박 롤플레잉 v2 · Supabase 스키마
-- 적용: Supabase 대시보드 > SQL Editor에 통째로 붙여 넣어 실행 (처음 한 번).
-- 사전 설정: Authentication > Providers > Email 켜기(매직링크), "Allow anonymous sign-ins" 켜기.
--   교수 = 이메일 로그인 / 학생 = 익명 로그인 + 수업 코드와 이름으로 입장
-- 이 파일은 tests/sql.test.mjs 에서 실제 Postgres(PGlite)로 실행·검증된다.


-- ───────── 덱: 교수가 만드는 카드 묶음 (Deck JSON 전체를 content에 보관) ─────────
create table public.decks (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null,
  description text not null default '',
  content     jsonb not null,                  -- src/lib/types.ts 의 Deck
  is_template boolean not null default false,  -- true: 모든 교수가 복사해 쓸 수 있는 공식 템플릿
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ───────── 수업(세션) ─────────
create table public.sessions (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 80),
  join_code      text not null unique check (join_code ~ '^[A-Z0-9]{4,10}$'),
  status         text not null default 'lobby' check (status in ('lobby','running','closed')),
  settings       jsonb not null default '{"perPerson":2,"roundMinutes":12}',
  deck_snapshot  jsonb not null,               -- 만든 시점의 덱 복사본(이후 덱을 고쳐도 영향 없음)
  round_deadline timestamptz,                  -- 교수 타이머가 끝나는 시각 (없으면 null)
  created_at     timestamptz not null default now()
);

-- ───────── 조 ─────────
create table public.groups (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.sessions(id) on delete cascade,
  idx           int  not null check (idx >= 0),
  rounds        jsonb not null default '[]',   -- Round[] (src/lib/rotation.ts)
  current_round int  not null default 0 check (current_round >= 0),
  unique (session_id, idx)
);

-- ───────── 참여자 ─────────
-- user_id가 null = 교수가 미리 적어 둔 이름(아직 입장 전). 학생이 입장하며 연결된다.
create or replace function public.name_key(t text) returns text
  language sql immutable as $$ select lower(regexp_replace(btrim(t), '\s', '', 'g')) $$;

create table public.participants (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id    uuid,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  track      text not null default '',
  group_id   uuid references public.groups(id) on delete set null,
  card_ids   text[] not null default '{}',
  joined_at  timestamptz
);
create unique index participants_session_user on public.participants (session_id, user_id) where user_id is not null;
create unique index participants_session_name on public.participants (session_id, (public.name_key(name)));
create index on public.sessions (owner_id);
create index on public.groups (session_id);
create index on public.participants (session_id);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger decks_touch before update on public.decks
  for each row execute function public.touch_updated_at();

-- ───────── 헬퍼 (RLS 재귀를 피하려고 security definer) ─────────
create or replace function public.is_session_owner(sid uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from sessions where id = sid and owner_id = auth.uid()) $$;

create or replace function public.is_session_member(sid uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from participants where session_id = sid and user_id = auth.uid()) $$;

-- ───────── 학생 입장 ─────────
-- 1) 이미 입장한 사람이면 기존 정보를 돌려준다.
-- 2) 교수가 미리 적어 둔 같은 이름이 있으면 그 자리를 이어받는다.
-- 3) 같은 이름을 다른 사람이 쓰고 있으면 name_taken.
-- 4) 명단에 없는 새 이름은 대기실(lobby)일 때만 새로 추가한다.
create or replace function public.join_session(p_code text, p_name text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  s sessions; pid uuid;
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if char_length(v_name) < 1 or char_length(v_name) > 30 then raise exception 'invalid_name'; end if;
  select * into s from sessions where join_code = v_code and status <> 'closed';
  if not found then raise exception 'invalid_code'; end if;

  select id into pid from participants where session_id = s.id and user_id = auth.uid();
  if found then return jsonb_build_object('session_id', s.id, 'participant_id', pid); end if;

  update participants set user_id = auth.uid(), joined_at = now()
    where session_id = s.id and user_id is null and name_key(name) = name_key(v_name)
    returning id into pid;
  if found then return jsonb_build_object('session_id', s.id, 'participant_id', pid); end if;

  if exists (select 1 from participants where session_id = s.id and name_key(name) = name_key(v_name)) then
    raise exception 'name_taken';
  end if;
  if s.status <> 'lobby' then raise exception 'session_started'; end if;

  insert into participants (session_id, user_id, name, joined_at)
    values (s.id, auth.uid(), v_name, now()) returning id into pid;
  return jsonb_build_object('session_id', s.id, 'participant_id', pid);
end $$;

-- ───────── 명단·조 저장 (교수) ─────────
-- p_groups : [{idx, rounds, current_round}]
-- p_members: [{id, name, track, card_ids[], group_idx|null}]   (목록에 없는 참여자는 삭제된다)
-- user_id(입장 연결)는 건드리지 않는다.
create or replace function public.save_roster(p_session uuid, p_groups jsonb, p_members jsonb) returns void
  language plpgsql security definer set search_path = public as $$
begin
  if not is_session_owner(p_session) then raise exception 'not_owner'; end if;

  delete from groups where session_id = p_session
    and idx not in (select (g->>'idx')::int from jsonb_array_elements(p_groups) g);

  insert into groups (session_id, idx, rounds, current_round)
    select p_session, (g->>'idx')::int, coalesce(g->'rounds', '[]'::jsonb), coalesce((g->>'current_round')::int, 0)
    from jsonb_array_elements(p_groups) g
  on conflict (session_id, idx) do update
    set rounds = excluded.rounds, current_round = excluded.current_round;

  delete from participants where session_id = p_session
    and id not in (select (m->>'id')::uuid from jsonb_array_elements(p_members) m);

  insert into participants (id, session_id, name, track, card_ids, group_id)
    select (m->>'id')::uuid, p_session, btrim(m->>'name'), coalesce(m->>'track', ''),
           coalesce(array(select jsonb_array_elements_text(m->'card_ids')), '{}'),
           (select gr.id from groups gr where gr.session_id = p_session and gr.idx = (m->>'group_idx')::int)
    from jsonb_array_elements(p_members) m
  on conflict (id) do update
    set name = excluded.name, track = excluded.track, card_ids = excluded.card_ids, group_id = excluded.group_id
    where participants.session_id = excluded.session_id;
end $$;

revoke all on function public.join_session(text, text) from public, anon;
revoke all on function public.save_roster(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.join_session(text, text) to authenticated;
grant execute on function public.save_roster(uuid, jsonb, jsonb) to authenticated;

-- ───────── RLS ─────────
alter table public.decks        enable row level security;
alter table public.sessions     enable row level security;
alter table public.groups       enable row level security;
alter table public.participants enable row level security;

create policy decks_owner  on public.decks for all    using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy decks_tmpl   on public.decks for select using (is_template);

create policy sessions_owner  on public.sessions for all    using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy sessions_member on public.sessions for select using (is_session_member(id));

create policy groups_owner  on public.groups for all    using (is_session_owner(session_id)) with check (is_session_owner(session_id));
create policy groups_member on public.groups for select using (is_session_member(session_id));

-- 참여자: 교수는 전체 관리, 학생은 같은 수업 사람들을 읽기만(쓰기는 join_session 함수로만)
create policy part_owner  on public.participants for all    using (is_session_owner(session_id)) with check (is_session_owner(session_id));
create policy part_member on public.participants for select using (is_session_member(session_id));

-- 알려진 한계(MVP): deck_snapshot에 모든 역할의 대본이 들어 있어, 참여자가 API를 직접 호출하면
-- 다른 역할의 화면 내용을 볼 수 있다. 역할별 분리는 UI 수준이다. 시험·평가용이라면
-- 서버(RPC)에서 역할별로 걸러 주도록 확장해야 한다.
