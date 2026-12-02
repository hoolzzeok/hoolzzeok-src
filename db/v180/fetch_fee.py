#!/usr/bin/env python3
"""v180: 체험 요금 찾기 — 관광공사 detailInfo2(반복 정보: '이용요금' 등)와 detailCommon2(개요) 글에서 요금 줄을 모음.
   대상: db/v171/v171.json 의 체험·레포츠 487곳. Actions diag 전용(키는 환경변수, 결과에 안 남김). 50분 넘으면 저장하고 끝."""
import os, re, json, time, urllib.request, urllib.parse
K = os.environ.get('DATA_KEY') or os.environ.get('TOURAPI_KEY', '')
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT_DIR', HERE); os.makedirs(OUT, exist_ok=True)
mask = lambda t: t.replace(K, '***') if K else t
st = {'calls': 0, 'err': []}
def get(op, **p):
    u = f"https://apis.data.go.kr/B551011/KorService2/{op}?serviceKey={K}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    for a in range(3):
        try:
            st['calls'] += 1
            with urllib.request.urlopen(u, timeout=40) as r: raw = r.read().decode('utf-8', 'replace')
            if 'LIMITED' in raw: return 'LIMIT'
            it = json.loads(raw).get('response', {}).get('body', {}).get('items') or {}
            it = it.get('item') if isinstance(it, dict) else []
            return [it] if isinstance(it, dict) else (it or [])
        except Exception as e: last = mask(str(e))[:150]; time.sleep(2 + 2 * a)
    return 'ERR ' + last
src = json.load(open(os.path.join(HERE, '..', 'v171', 'v171.json'), encoding='utf-8'))
items = [x for v in src['exp'].values() for x in v]
prev = {}
try: prev = json.load(open(os.path.join(OUT, 'fee180.json'), encoding='utf-8')).get('fee', {})
except Exception: pass
fee = dict(prev); T0 = time.time()
KEY = re.compile(r'요금|이용료|체험료|입장료|가격|비용|참가비|이용 요금|대여료|탑승료')
for x in items:
    cid = str(x['cid'])
    if cid in fee: continue
    if time.time() - T0 > 50 * 60: st['err'].append('시간'); break
    rows = get('detailInfo2', contentId=cid, contentTypeId=x['ct'], numOfRows=50, pageNo=1)
    if rows == 'LIMIT': st['err'].append('한도'); break
    out = []
    if isinstance(rows, list):
        for r in rows:
            nm, tx = str(r.get('infoname') or ''), str(r.get('infotext') or '')
            if KEY.search(nm) or (re.search(r'\d[\d,]*\s*원', tx) and len(tx) < 800): out.append([nm[:40], tx[:600]])
    else: st['err'].append(cid + ' ' + rows[:80])
    if not out:   # 개요에서 금액 문장
        c = get('detailCommon2', contentId=cid, numOfRows=1, pageNo=1)
        if isinstance(c, list) and c:
            ov = str(c[0].get('overview') or '')
            for m in re.finditer(r'[^.。\n]{0,80}\d[\d,]{2,}\s*원[^.。\n]{0,60}', ov): out.append(['개요', m.group(0)[:200]])
    fee[cid] = out
json.dump({'fee': fee, 'stat': st}, open(os.path.join(OUT, 'fee180.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('ok calls', st['calls'], 'done', len(fee), 'with fee', sum(1 for v in fee.values() if v), st['err'][:3])
