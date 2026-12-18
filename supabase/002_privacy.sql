-- 개인정보: 데이터 삭제·보관 기간 정리. schema.sql 적용 후 SQL Editor에서 한 번 실행한다.

-- 교수가 자기 수업·덱을 모두 지운다(참여자·조는 cascade로 함께 삭제).
create or replace function public.delete_my_data() returns void
  language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  delete from sessions where owner_id = auth.uid();
  delete from decks where owner_id = auth.uid() and not is_template;
end $$;

-- 만든 지 p_days일이 지난 수업을 지운다. 사용자 호출 불가(서버 스케줄러 전용).
create or replace function public.purge_old_sessions(p_days int default 180) returns int
  language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from sessions where created_at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
revoke all on function public.purge_old_sessions(int) from public, anon, authenticated;

-- 자동 삭제 예약(선택): Database → Extensions에서 pg_cron을 켠 뒤 아래 주석을 풀어 실행.
-- select cron.schedule('purge-old-sessions', '0 18 * * *', $$select public.purge_old_sessions(180)$$);
