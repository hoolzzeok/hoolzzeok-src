-- v272: 사용 횟수를 화면 언어별로도 셈 (CEO 승인 2026-12-23, 처리방침 5판 2026-12-30 시행)
--   이벤트 이름 뒤에 화면 언어를 붙임: result.en, share.zt 등 (ko·en·ja·zh·zt). 개인정보는 그대로 없음(합계 숫자만)
--   새 이벤트 qt: 3문항 여행 계획(외국어 안내 페이지의 '3번 누르기')이 열린 횟수
--   예전 이름(result 등)도 계속 받음 → 시행일 전까지 사이트는 예전 이름만 보냄
alter table public.hz_counts drop constraint if exists hz_counts_ev_check;
alter table public.hz_counts add constraint hz_counts_ev_check
  check (ev ~ '^(result|share|copy|book|qt)(\.(ko|en|ja|zh|zt))?$');
create or replace function public.hz_count(ev text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if hz_count.ev is null or hz_count.ev !~ '^(result|share|copy|book|qt)(\.(ko|en|ja|zh|zt))?$' then return; end if;
  insert into public.hz_counts as c (day, ev, n) values ((now() at time zone 'Asia/Seoul')::date, hz_count.ev, 1)
  on conflict (day, ev) do update set n = c.n + 1 where c.n < 200000;
end $$;
revoke all on function public.hz_count(text) from public;
grant execute on function public.hz_count(text) to anon, authenticated;
