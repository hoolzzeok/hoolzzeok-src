-- v265: RLS 정책의 auth.uid()를 (select auth.uid())로 — 줄마다 다시 계산하지 않고 한 번만(Supabase 성능 경고 auth_rls_initplan 8건)
-- 2026-12-21 대표 승인 후 적용. 확인: 본인 신고는 됨, 남의 이름 신고는 권한 규칙이 막음, 성능 경고 0건
-- 뜻(누가 무엇을 할 수 있는지)은 그대로. ALTER POLICY라서 정책을 지웠다 만드는 틈이 없음
begin;
alter policy "본인 또는 관리자 읽기" on public.reports using ((user_id = (select auth.uid())) or is_admin());
alter policy "본인 신고" on public.reports with check (user_id = (select auth.uid()));
alter policy "본인 것 읽기" on public.review_helpful using (user_id = (select auth.uid()));
alter policy "본인 누르기" on public.review_helpful with check ((user_id = (select auth.uid())) and review_votable(review_id));
alter policy "본인 취소" on public.review_helpful using (user_id = (select auth.uid()));
alter policy "본인 또는 관리자 삭제" on public.reviews using ((user_id = (select auth.uid())) or is_admin());
alter policy "본인 또는 관리자 읽기" on public.reviews using ((user_id = (select auth.uid())) or is_admin());
alter policy "본인 후기 보내기" on public.reviews with check ((user_id = (select auth.uid())) and (status = 'pending') and (approved_at is null) and ((photo is null) or (split_part(photo, '/', 1) = ((select auth.uid()))::text)));
commit;
