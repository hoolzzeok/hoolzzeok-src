#!/usr/bin/env python3
"""v224 진단: 한국도로공사 고속도로 공공데이터 포털(data.ex.co.kr) 응답 모양 확인. 키: 환경변수 EX_KEY (파일·로그에 안 씀).
OUT_DIR/toll_diag.json 에 영업소 위치·영업소간 통행요금 첫 페이지 견본과 건수를 남김."""
import os, json, urllib.request, urllib.parse, time
KEY = os.environ.get('EX_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
def get(path, **q):
    q.update(key=KEY, type='json')
    u = 'https://data.ex.co.kr/openapi/' + path + '?' + urllib.parse.urlencode(q)
    t = time.time()
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=40) as r:
        b = r.read().decode('utf-8', 'replace')
    try: j = json.loads(b)
    except Exception: j = {'_raw': b[:600]}
    return j, round(time.time() - t, 2)
def safe(x): return json.loads(json.dumps(x, ensure_ascii=False).replace(KEY, '***')) if KEY else x
d = {'has_key': bool(KEY)}
for name, path, q in [('loc', 'locationinfo/locationinfoUnit', {'numOfRows': 99, 'pageNo': 1}),
                      ('toll', 'toll/bhoinstIntoTollList', {'numOfRows': 99, 'pageNo': 1}),
                      ('toll_seoul', 'toll/bhoinstIntoTollList', {'numOfRows': 99, 'pageNo': 1, 'dprtrTolofNm': '서울'})]:
    try:
        j, sec = get(path, **q)
        lst = next((v for v in j.values() if isinstance(v, list)), []) if isinstance(j, dict) else []
        d[name] = {'sec': sec, 'top_keys': list(j.keys())[:20] if isinstance(j, dict) else None,
                   'meta': {k: v for k, v in j.items() if not isinstance(v, list)} if isinstance(j, dict) else None,
                   'n': len(lst), 'sample': lst[:4]}
    except Exception as e: d[name] = {'err': repr(e)[:300]}
os.makedirs(OUT, exist_ok=True)
json.dump(safe(d), open(os.path.join(OUT, 'toll_diag.json'), 'w'), ensure_ascii=False, indent=1)
print('진단 저장', {k: (v.get('n'), v.get('err', '')[:60]) for k, v in d.items() if isinstance(v, dict)})
