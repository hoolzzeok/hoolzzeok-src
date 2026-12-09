-- 훌쩍 v241: ① 익명 세기(날짜·이벤트 합계만) ② '틀린 곳 알려 주기'(cost_feedback에 'wrong' + 항목)
-- 받지 않는 것: 이름, 연락처, 이메일, 회원 id, IP, 기기 정보, 쿠키. 사람마다 줄을 만들지 않고 숫자만 1씩 올림
-- 실행 뒤 db/supa_config.json 에 "count": true, "wrong": true 를 넣으면 사이트에서 켜짐 (처리방침 안내·시행 뒤에)

-- ② 틀린 곳 알려 주기
alter table public.cost_feedback drop constraint if exists cost_feedback_verdict_check;
alter table public.cost_feedback add constraint cost_feedback_verdict_check check (verdict in ('more','same','less','wrong'));
alter table public.cost_feedback add column if not exists part text check (part is null or part in ('trans','lodge','food','local','other'));

-- ① 익명 세기
create table if not exists public.hz_counts (
  day date not null,
  ev text not null check (ev in ('result','share','copy','book')),
  n integer not null default 0,
  primary key (day, ev)
);
alter table public.hz_counts enable row level security;
revoke all on public.hz_counts from anon, authenticated;
-- 읽기 정책 없음 → 사이트에서는 아무도 못 읽음. 관리자는 SQL 편집기에서 봄

create or replace function public.hz_count(ev text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if ev not in ('result','share','copy','book') then return; end if;
  insert into public.hz_counts as c (day, ev, n) values ((now() at time zone 'Asia/Seoul')::date, ev, 1)
  on conflict (day, ev) do update set n = c.n + 1 where c.n < 200000;   -- 하루 이벤트당 20만 번에서 멈춤(장난 방지)
end $$;
revoke all on function public.hz_count(text) from public;
grant execute on function public.hz_count(text) to anon, authenticated;

-- 보기(관리자): select day, ev, n from public.hz_counts order by day desc, ev;
-- 결과 → 보내기·예약 누름 비율: select day, max(n) filter (where ev='result') as result, max(n) filter (where ev='book') as book, max(n) filter (where ev='share') as share from public.hz_counts group by day order by day desc;
-- 틀린 곳: select dest, part, count(*) from public.cost_feedback where verdict='wrong' group by 1,2 order by 3 desc;
