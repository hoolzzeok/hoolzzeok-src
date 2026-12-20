-- v264 (2026-12-21, CEO 승인): 트리거·이벤트 트리거 전용 함수는 API(rpc)로 부를 일이 없음.
-- 트리거가 실행될 때는 EXECUTE 권한을 보지 않으므로 동작은 그대로(로그인 사용자 신고 넣기 시험 통과).
revoke execute on function public.reports_daily_limit() from public, anon, authenticated;
revoke execute on function public.review_helpful_daily_limit() from public, anon, authenticated;
revoke execute on function public.reviews_daily_limit() from public, anon, authenticated;
revoke execute on function public.reviews_pending_limit() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
