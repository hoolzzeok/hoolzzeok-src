"""v163 확인(읽기만, 아무것도 넣지 않음): 도움 개수 공개, 도움 표는 막힘, 공개 후기에 photo 열, 사진 저장소는 남에게 안 열림.
GitHub Actions에서 .github/run-now 에 diag:supa_check_v163 로 실행. 키 값은 출력 안 함."""
import json, os, urllib.request
c = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'supa_config.json')))
H = {'apikey': c['key']}
def go(path, method='GET', body=None):
    req = urllib.request.Request(c['url'] + path, method=method, headers=dict(H, **({'Content-Type': 'application/json'} if body else {})), data=json.dumps(body).encode() if body else None)
    try:
        r = urllib.request.urlopen(req, timeout=20); return r.status, r.read().decode()[:120]
    except Exception as e:
        return getattr(e, 'code', 'ERR'), (e.read().decode()[:160] if hasattr(e, 'read') else str(e)[:160])
print('도움 개수 읽기(200이어야)', go('/rest/v1/review_helpful_counts?select=review_id,n&limit=1'))
print('도움 표 직접 읽기(막혀야: 401/403)', go('/rest/v1/review_helpful?select=review_id&limit=1'))
print('공개 후기 photo 열(200이어야)', go('/rest/v1/public_reviews?select=id,photo&limit=1'))
print('가입 없이 도움 누르기(막혀야: 401/403)', go('/rest/v1/review_helpful', 'POST', {'review_id': 'x', 'user_id': '00000000-0000-0000-0000-000000000000'}))
print('저장소 목록(비공개: 빈 목록이거나 거절)', go('/storage/v1/object/list/review-photos', 'POST', {'prefix': '', 'limit': 5}))
print('공개 주소로 열기(비공개라 400/404여야)', go('/storage/v1/object/public/review-photos/x.jpg'))
