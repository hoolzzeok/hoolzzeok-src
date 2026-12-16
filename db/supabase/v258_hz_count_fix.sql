-- v258: hz_count 고침. v241 함수는 매개변수 ev 와 표의 칸 ev 이름이 겹쳐서
--       "column reference \"ev\" is ambiguous" 오류(사이트에선 400)가 남. 받는 이름(ev)은 그대로 두고 함수 안에서만 구분.
-- Supabase SQL Editor에서 한 번 실행. 실행 뒤 db/supa_config.json 의 "count": true 로 다시 켜면 됨.
create or replace function public.hz_count(ev text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if hz_count.ev not in ('result','share','copy','book') then return; end if;
  insert into public.hz_counts as c (day, ev, n) values ((now() at time zone 'Asia/Seoul')::date, hz_count.ev, 1)
  on conflict (day, ev) do update set n = c.n + 1 where c.n < 200000;
end $$;
revoke all on function public.hz_count(text) from public;
grant execute on function public.hz_count(text) to anon, authenticated;
