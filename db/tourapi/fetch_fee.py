#!/usr/bin/env python3
"""v241: 명소 입장료 — 관광지(12)·쇼핑(38)·레포츠(28)는 detailInfo2 반복정보에서 '입장료·이용요금·관람료' 줄을 찾음.
문화시설(14)은 spots_intro.json 의 usefee 를 그대로. 결과 OUT_DIR/spot_fee.json (GitHub Actions 진단: diag:tourapi/fetch_fee.py)"""
import os, json, time, re, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
K = os.environ.get('TOURAPI_KEY') or os.environ.get('DATA_KEY', ''); OUT = os.environ.get('OUT_DIR', '/tmp')
def call(op, **p):
    u = f"https://apis.data.go.kr/B551011/KorService2/{op}?serviceKey={urllib.parse.quote(K, safe='')}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    for a in range(3):
        try:
            with urllib.request.urlopen(u, timeout=40) as r: d = json.loads(r.read().decode())
            it = d['response']['body']['items']; it = it['item'] if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e: err = e; time.sleep(2 + a)
    print('ERR', op, p.get('contentId'), repr(err)[:80].replace(K, '***')); return None
src = json.load(open(os.path.join(HERE, 'out', 'spots_intro.json'), encoding='utf-8'))
out, n = {}, 0
for cid, v in src.items():
    row = {'place': v['place'], 'spot': v['spot'], 'ct': v['ct'], 'fee': v.get('fee', ''), 'info': []}
    if v['ct'] != '14':
        r = call('detailInfo2', contentId=cid, contentTypeId=v['ct']); n += 1
        for x in r or []:
            nm = re.sub(r'\s', '', x.get('infoname', ''))
            if re.search(r'입장료|이용요금|관람료|시설이용료|요금|입장권', nm): row['info'].append([x.get('infoname', ''), x.get('infotext', '')])
        time.sleep(.12)
    out[cid] = row
os.makedirs(OUT, exist_ok=True)
json.dump(out, open(os.path.join(OUT, 'spot_fee.json'), 'w'), ensure_ascii=False)
print('명소', len(out), '호출', n, '요금 줄 있음', sum(1 for v in out.values() if v['info'] or v['fee']))
