#!/usr/bin/env python3
"""v242: 일정 후보 명소(out/fee_todo.json) 입장료 더 받기. 한 번에 240곳(하루 호출 한도 1,000 안), 이어 받기.
searchKeyword2로 contentid 찾기(좌표 3km 안, 이름 비슷) → 관광지·레포츠 detailInfo2 / 문화시설 detailIntro2(usefee).
결과 OUT_DIR/fee_more.json = 이전 결과(out/fee_more.json) + 새로 받은 것. (diag:tourapi/fetch_fee_more.py)"""
import os, json, time, re, math, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
K = os.environ.get('TOURAPI_KEY') or os.environ.get('DATA_KEY', ''); OUT = os.environ.get('OUT_DIR', '/tmp'); N = 240
def call(op, **p):
    u = f"https://apis.data.go.kr/B551011/KorService2/{op}?serviceKey={urllib.parse.quote(K, safe='')}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    for a in range(3):
        try:
            with urllib.request.urlopen(u, timeout=40) as r: d = json.loads(r.read().decode())
            b = d['response']['body']; it = b.get('items') or {}; it = it.get('item', []) if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e: err = e; time.sleep(2 + a)
    print('ERR', op, repr(err)[:80].replace(K, '***')); return None
nk = lambda t: re.sub(r'\(.*?\)|[·,\s/\-]', '', t or '')
def km(a, b, c, d): p = math.pi / 180; return 6371 * math.hypot((d - b) * p * math.cos((a + c) / 2 * p), (c - a) * p)
todo = json.load(open(os.path.join(HERE, 'out', 'fee_todo.json'), encoding='utf-8'))
pf = os.path.join(HERE, 'out', 'fee_more.json'); done = json.load(open(pf, encoding='utf-8')) if os.path.exists(pf) else {}
n = calls = 0
for pid, name, la, lo in todo:
    key = pid + '|' + name
    if key in done: continue
    if n >= N: break
    n += 1; row = {'place': pid, 'spot': name, 'cid': None, 'ct': None, 'title': None, 'fee': '', 'info': []}
    q = re.sub(r'\(.*?\)', '', name).split('/')[0].strip()
    r = call('searchKeyword2', keyword=q, numOfRows=10, pageNo=1); calls += 1
    best = None
    for x in r or []:
        if x.get('contenttypeid') not in ('12', '14', '28', '38'): continue
        try: d = km(la, lo, float(x['mapy']), float(x['mapx'])) if la is not None else (0 if nk(x.get('title')) == nk(q) else 99)
        except Exception: d = 99
        sim = nk(q) in nk(x.get('title')) or nk(x.get('title')) in nk(q)
        if d <= 3 and (sim or d <= .5) and (best is None or d < best[0]): best = (d, x)
    if best:
        x = best[1]; row.update(cid=x['contentid'], ct=x['contenttypeid'], title=x.get('title'))
        if x['contenttypeid'] == '14':
            it = call('detailIntro2', contentId=x['contentid'], contentTypeId='14'); calls += 1
            if it: row['fee'] = it[0].get('usefee', '') or ''
        else:
            it = call('detailInfo2', contentId=x['contentid'], contentTypeId=x['contenttypeid']); calls += 1
            for y in it or []:
                nm = re.sub(r'\s', '', y.get('infoname', ''))
                if re.search(r'입장료|이용요금|관람료|시설이용료|요금|입장권|탑승', nm): row['info'].append([y.get('infoname', ''), y.get('infotext', '')])
    done[key] = row; time.sleep(.1)
os.makedirs(OUT, exist_ok=True)
json.dump(done, open(os.path.join(OUT, 'fee_more.json'), 'w'), ensure_ascii=False)
print('이번', n, '호출', calls, '누적', len(done), '/', len(todo), '찾음', sum(1 for v in done.values() if v['cid']))
