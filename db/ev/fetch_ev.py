#!/usr/bin/env python3
"""전기차 급속충전소 모으기 (한국환경공단_전기자동차 충전소 정보, data.go.kr 15076352, 공공누리 1유형 출처표시).
GitHub Actions 진단으로 실행: .github/run-now 에 'diag:ev/fetch_ev.py' → OUT_DIR/ev_st.json
충전기(행) → 충전소(statId)로 묶음. 급속 = output 50kW 이상. 이용자 제한(limitYn=Y)·삭제(delYn=Y)는 뺌."""
import os, json, time, urllib.request, urllib.parse, urllib.error, collections
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
BASE = 'https://apis.data.go.kr/B552584/EvCharger/getChargerInfo'
ROWS = 9999
def get(page, z=None):
    q = {'pageNo': page, 'numOfRows': ROWS, 'dataType': 'JSON'}
    if z: q['zcode'] = z
    u = BASE + '?serviceKey=' + urllib.parse.quote(K, safe='') + '&' + urllib.parse.urlencode(q)
    for t in range(4):
        try:
            with urllib.request.urlopen(u, timeout=180) as r: return json.loads(r.read().decode('utf-8', 'replace'))
        except Exception as e:
            print('  재시도', page, z, repr(e)[:120].replace(K, '***')); time.sleep(10 * (t + 1))
    return None
st, types, rows, kinds = {}, collections.Counter(), 0, collections.Counter()
def eat(items):
    global rows
    for c in items:
        rows += 1; types[c.get('chgerType', '')] += 1
        if c.get('delYn') == 'Y' or c.get('limitYn') == 'Y': continue
        try: kw = int(float(c.get('output') or 0))
        except Exception: kw = 0
        if kw < 50: continue
        try: la, lo = float(c['lat']), float(c['lng'])
        except Exception: continue
        if not (33 < la < 39 and 124 < lo < 132): continue
        sid = c.get('statId') or ''
        s = st.get(sid)
        if not s:
            s = st[sid] = [sid, (c.get('statNm') or '').strip(), round(la, 5), round(lo, 5), 0, 0, 0, 0, (c.get('busiNm') or '').strip(), c.get('kindDetail') or '']
            kinds[c.get('kind') or ''] += 1
        s[4] = max(s[4], kw); s[5] += 1
        if c.get('parkingFree') == 'Y': s[6] = 1
        if '24' in (c.get('useTime') or ''): s[7] = 1
def run(z=None):
    first = get(1, z)
    if not first: return 0
    tot = int(first.get('totalCount') or 0); eat((first.get('items') or {}).get('item') or [])
    pages = (tot + ROWS - 1) // ROWS
    print('zcode', z, '전체', tot, '쪽', pages)
    for p in range(2, pages + 1):
        d = get(p, z)
        if d: eat((d.get('items') or {}).get('item') or [])
    return tot
t0 = time.time()
if run() == 0:
    for z in ['11','26','27','28','29','30','31','36','41','42','43','44','45','46','47','48','50','51','52']: run(z)
out = {'asof': time.strftime('%Y-%m-%d'), 'rows': rows, 'types': dict(types), 'kinds': dict(kinds),
       'cols': ['statId','name','lat','lng','maxKW','nFast','parkFree','h24','busiNm','kindDetail'], 'st': list(st.values())}
os.makedirs(OUT, exist_ok=True)
json.dump(out, open(os.path.join(OUT, 'ev_st.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('전기차 충전기', rows, '급속충전소', len(st), '초', int(time.time() - t0), '종류', dict(types))
