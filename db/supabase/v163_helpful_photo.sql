-- 훌쩍 v163: 후기 "도움 됐어요" + 후기 사진 1장
-- Supabase → SQL Editor에 통째로 붙여 넣고 Run. 여러 번 실행해도 안전(이미 있으면 건너뜀).
-- 맨 아래 확인 쿼리 결과가 ok 다섯 줄이면 성공.
-- 중간에 오류가 나면 전체가 취소되므로(아무것도 안 바뀜) 고친 파일로 다시 실행하면 됨.

----------------------------------------------------------------------
-- 1) 도움 됐어요: 로그인한 사람만, 남의 '공개된' 후기에만, 한 후기에 한 번
----------------------------------------------------------------------
create table if not exists public.review_helpful (
  review_id  text not null references public.reviews(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);
create index if not exists review_helpful_user_idx on public.review_helpful (user_id);
alter table public.review_helpful enable row level security;

-- 남의 공개된 후기인지 (후기 표는 본인·관리자만 읽을 수 있어서 이 함수로 확인)
create or replace function public.review_votable(rid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reviews r where r.id = rid and r.status = 'approved' and r.user_id <> auth.uid());
$$;
revoke all on function public.review_votable(text) from public, anon;
grant execute on function public.review_votable(text) to authenticated;

drop policy if exists "본인 것 읽기" on public.review_helpful;
create policy "본인 것 읽기" on public.review_helpful for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "본인 누르기" on public.review_helpful;
create policy "본인 누르기" on public.review_helpful for insert to authenticated
  with check (user_id = auth.uid() and public.review_votable(review_id));
drop policy if exists "본인 취소" on public.review_helpful;
create policy "본인 취소" on public.review_helpful for delete to authenticated
  using (user_id = auth.uid());

-- 하루 100번까지 (장난 누르기 막기)
create or replace function public.review_helpful_daily_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.review_helpful h where h.user_id = new.user_id and h.created_at > now() - interval '24 hours') >= 100 then
    raise exception 'daily limit';
  end if;
  return new;
end $$;
drop trigger if exists review_helpful_daily_limit on public.review_helpful;
create trigger review_helpful_daily_limit before insert on public.review_helpful
  for each row execute function public.review_helpful_daily_limit();

-- 공개용 개수 (누가 눌렀는지는 안 나감)
create or replace view public.review_helpful_counts as
  select h.review_id, count(*)::int as n
  from public.review_helpful h join public.reviews r on r.id = h.review_id and r.status = 'approved'
  group by h.review_id;

grant select, insert, delete on public.review_helpful to authenticated;
grant select on public.review_helpful_counts to anon, authenticated;

----------------------------------------------------------------------
-- 2) 후기 사진 1장: 비공개 저장소, 승인된 후기 사진만 남에게 보임
--    경로: <내 계정 id>/<후기 id>.jpg  (화면에서 1280px 이하 JPEG로 다시 만들어 올림 → 위치 정보(EXIF) 없음)
----------------------------------------------------------------------
-- (지금 DB에는 mood 열이 없어서 v95 때 만들려던 것을 같이 만듦. 별점에서 자동으로 정해지는 값: 좋았어요/괜찮았어요/아쉬웠어요)
alter table public.reviews add column if not exists mood text check (mood in ('good','ok','bad'));
alter table public.reviews add column if not exists photo text
  check (photo is null or photo ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{6,40}\.jpg$');

-- 후기 보내기 규칙: 사진은 내 폴더 것만
drop policy if exists "본인 후기 보내기" on public.reviews;
create policy "본인 후기 보내기" on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and approved_at is null
              and (photo is null or split_part(photo, '/', 1) = auth.uid()::text));

-- 실제 DB에 '어땠어요(mood)' 칸이 없어서 같이 만듦(v95 때 빠짐). 화면은 이미 mood를 보내고 있음
alter table public.reviews add column if not exists mood text check (mood in ('good','ok','bad'));

-- 공개 후기 다시 만들기(사진 경로 추가). 지금 DB의 열 구성이 달라도 되게 지우고 새로 만듦
drop view if exists public.public_reviews;
create view public.public_reviews as
  select id, title, origin, dest, region, nights, mode, people, tags, cost, body, created_at, approved_at, mood, photo
  from public.reviews where status = 'approved';
grant select on public.public_reviews to anon, authenticated;

-- 저장소 칸: 비공개, 2MB, JPEG만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg'];

create or replace function public.review_photo_public(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reviews r where r.photo = p and r.status = 'approved');
$$;
revoke all on function public.review_photo_public(text) from public;
grant execute on function public.review_photo_public(text) to anon, authenticated;

drop policy if exists "후기 사진 보기" on storage.objects;
create policy "후기 사진 보기" on storage.objects for select to anon, authenticated
  using (bucket_id = 'review-photos' and (
    public.review_photo_public(name)
    or (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()));
drop policy if exists "후기 사진 올리기" on storage.objects;
create policy "후기 사진 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'review-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "후기 사진 지우기" on storage.objects;
create policy "후기 사진 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'review-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

----------------------------------------------------------------------
-- 확인: ok 다섯 줄이면 성공
----------------------------------------------------------------------
select 'ok 도움 표' where to_regclass('public.review_helpful') is not null
union all select 'ok 도움 개수' where to_regclass('public.review_helpful_counts') is not null
union all select 'ok 사진 열' where exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reviews' and column_name = 'photo')
union all select 'ok 공개 후기에 사진' where exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_reviews' and column_name = 'photo')
union all select 'ok 사진 저장소' where exists (select 1 from storage.buckets where id = 'review-photos' and public = false);
