#!/usr/bin/env python3
"""v168 2차 (GitHub Actions diag 전용):
1) 서울 찜질방 후보를 관광공사 국문·영문 서비스에서 넓게 검색(드래곤힐스파 등) → 제목·유형·좌표·이용시간
2) 스파랜드·허심청 요금(detailInfo2)
3) 새 코스 동네 착한가격 밥집(eat_cand_v168.json) → 인허가 좌표(eat_coords.py)
결과: $OUT_DIR/v168b.json, $OUT_DIR/eat_coords_v168.json. 인증키는 DATA_KEY 환경변수."""
import os, sys, json, re, time, html, urllib.request, urllib.parse, subprocess, shutil
os.environ.setdefault('TOURAPI_KEY', os.environ.get('DATA_KEY', ''))
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
import keyfix
K = keyfix.key('TOURAPI_KEY'); OUT = os.environ.get('OUT_DIR', '.'); os.makedirs(OUT, exist_ok=True)
def call(svc, op, **p):
    u = f"https://apis.data.go.kr/B551011/{svc}/{op}?serviceKey={K}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    err = None
    for a in range(4):
        try:
            with urllib.request.urlopen(u, timeout=40) as r: d = json.loads(r.read().decode())
            it = d['response']['body']['items']; it = it['item'] if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e: err = e; time.sleep(2 + a * 2)
    print('ERR', op, p, str(err)[:80]); return []
clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<br\s*/?>", " / ", str(v or ""), flags=re.I))).strip()
res = {'_at': time.strftime('%Y-%m-%d %H:%M'), 'kor': {}, 'eng': {}, 'detail': {}}
for kw in ['드래곤힐', '찜질', '스파', '사우나', '한증막', '불가마']:
    its = call('KorService2', 'searchKeyword2', keyword=kw, areaCode=1, numOfRows=50, pageNo=1, arrange='A'); time.sleep(.15)
    res['kor'][kw] = [{'title': i.get('title'), 'ct': i.get('contenttypeid'), 'cid': i.get('contentid'), 'addr': i.get('addr1', ''), 'lat': i.get('mapy'), 'lon': i.get('mapx'), 'mod': i.get('modifiedtime', '')} for i in its]
for kw in ['Dragon Hill Spa', 'Jjimjilbang', 'Spa', 'Sauna']:
    its = call('EngService2', 'searchKeyword2', keyword=kw, numOfRows=50, pageNo=1, arrange='A'); time.sleep(.15)
    res['eng'][kw] = [{'title': i.get('title'), 'ct': i.get('contenttypeid'), 'cid': i.get('contentid'), 'addr': i.get('addr1', ''), 'lat': i.get('mapy'), 'lon': i.get('mapx'), 'area': i.get('areacode'), 'mod': i.get('modifiedtime', '')} for i in its]
# 서울 찜질방으로 보이는 것은 소개·이용시간·요금까지
want = [x for kw in res['kor'] for x in res['kor'][kw] if re.search(r'드래곤힐|찜질|스파|사우나|한증막|불가마', x['title'] or '')]
want += [{'svc': 'EngService2', **x} for kw in res['eng'] for x in res['eng'][kw] if x.get('area') in ('1', '6') and re.search(r'Spa|Sauna|Jjimjil', x['title'] or '', re.I)]
seen = set()
for x in want[:40]:
    svc = x.get('svc', 'KorService2'); key = svc + ':' + str(x['cid'])
    if key in seen: continue
    seen.add(key)
    c = (call(svc, 'detailCommon2', contentId=x['cid']) or [{}])[0]; time.sleep(.15)
    r = (call(svc, 'detailIntro2', contentId=x['cid'], contentTypeId=x['ct']) or [{}])[0]; time.sleep(.15)
    inf = call(svc, 'detailInfo2', contentId=x['cid'], contentTypeId=x['ct']); time.sleep(.15)
    res['detail'][key] = {'title': x['title'], 'ct': x['ct'], 'addr': x['addr'], 'lat': x['lat'], 'lon': x['lon'], 'homepage': clean(c.get('homepage')), 'overview': clean(c.get('overview'))[:400],
                          'intro': {k: clean(v) for k, v in r.items() if v and k not in ('contentid', 'contenttypeid')}, 'info': [{k: clean(v) for k, v in i.items() if k in ('infoname', 'infotext')} for i in inf]}
# 스파랜드·허심청 요금
for cid, ct in [('1371519', '12'), ('126964', '12')]:
    pass
for kw, lat in [('스파랜드', 35.17), ('허심청', 35.22)]:
    its = [i for i in call('KorService2', 'searchKeyword2', keyword=kw, areaCode=6, numOfRows=20, pageNo=1, arrange='A') if i.get('contenttypeid') == '12']; time.sleep(.15)
    for i in its[:2]:
        inf = call('KorService2', 'detailInfo2', contentId=i['contentid'], contentTypeId='12'); time.sleep(.15)
        r = (call('KorService2', 'detailIntro2', contentId=i['contentid'], contentTypeId='12') or [{}])[0]; time.sleep(.15)
        res['detail']['busan:' + i['title']] = {'cid': i['contentid'], 'intro': {k: clean(v) for k, v in r.items() if v and k not in ('contentid', 'contenttypeid')}, 'info': [{k: clean(v) for k, v in x.items() if k in ('infoname', 'infotext')} for x in inf]}
json.dump(res, open(os.path.join(OUT, 'v168b.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('kor', {k: len(v) for k, v in res['kor'].items()}, 'eng', {k: len(v) for k, v in res['eng'].items()}, 'detail', len(res['detail']))
# 밥집 좌표
os.chdir(HERE)
if os.path.exists('eat_coords.json'): shutil.copy('eat_coords.json', '/tmp/eat_coords_before.json')
subprocess.run([sys.executable, 'eat_coords.py', 'eat_cand_v168.json'], check=False)
ids = {r['id'] for r in json.load(open('eat_cand_v168.json', encoding='utf-8'))}
allc = json.load(open('eat_coords.json', encoding='utf-8')) if os.path.exists('eat_coords.json') else {}
json.dump({k: v for k, v in allc.items() if k in ids}, open(os.path.join(OUT, 'eat_coords_v168.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('eat coords', sum(1 for k, v in allc.items() if k in ids and isinstance(v, dict) and 'lat' in v), '/', len(ids))
