#!/usr/bin/env python3
"""v168 찜질방·온천 코스 후보를 관광공사 TourAPI 공식 정보로 받음 (GitHub Actions diag 전용).
국문(KorService2): 이름·좌표·주소·사진·저작권·소개·이용시간·쉬는날·요금
다국어(Eng/Jpn/Chs/ChtService2): 같은 장소 이름 (국문 이름 검색 3km → 없으면 반경 500m)
결과: $OUT_DIR/v168.json. 인증키는 DATA_KEY 환경변수(파일에 안 씀)."""
import os, sys, json, re, time, math, html, urllib.request, urllib.parse
os.environ.setdefault('TOURAPI_KEY', os.environ.get('DATA_KEY', ''))
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..')); sys.path.insert(0, os.path.join(HERE, '..', 'tourapi'))
import keyfix
import tourapi_i18n as T
K = keyfix.key('TOURAPI_KEY')
OUT = os.environ.get('OUT_DIR', '.'); os.makedirs(OUT, exist_ok=True)

def call(op, **p):
    u = f"https://apis.data.go.kr/B551011/KorService2/{op}?serviceKey={K}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    err = None
    for a in range(4):
        try:
            with urllib.request.urlopen(u, timeout=40) as r: d = json.loads(r.read().decode())
            it = d['response']['body']['items']; it = it['item'] if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e: err = e; time.sleep(2 + a * 2)
    raise err
km = lambda a, b, c, d: 2 * 6371 * math.asin(math.sqrt(math.sin(math.radians(c - a) / 2) ** 2 + math.cos(math.radians(a)) * math.cos(math.radians(c)) * math.sin(math.radians(d - b) / 2) ** 2))
norm = lambda s: re.sub(r"[\s()\[\]·,.\-/]", "", s or "")
F = {'12': ('usetime', 'restdate', 'infocenter', 'usefee'), '14': ('usetimeculture', 'restdateculture', 'infocenterculture', 'usefee'),
     '28': ('usetimeleports', 'restdateleports', 'infocenterleports', 'usefeeleports'), '38': ('opentime', 'restdateshopping', 'infocentershopping', 'usefee'),
     '32': ('checkintime', 'refundregulation', 'infocenterlodging', 'subfacility')}

# 장소: (지역 id, 중심 좌표, 찾을 이름들) — 첫 이름부터 검색, 맞는 것이 없으면 다음 이름
CAND = {
 'seoul': (37.5326, 126.9650, [['드래곤힐스파', '용산 드래곤힐스파'], ['스파렉스', '스파렉스 동대문'], ['국립중앙박물관'], ['전쟁기념관'], ['용산가족공원'], ['국립한글박물관'], ['남산서울타워']]),
 'busan': (35.1900, 129.1000, [['스파랜드', '신세계 센텀시티 스파랜드', '센텀 스파랜드'], ['허심청'], ['동래온천노천족욕탕', '동래온천 노천족욕탕'], ['금강공원'], ['동래읍성', '동래읍성지'],
           ['복천박물관'], ['동래시장'], ['온천천시민공원', '온천천'], ['충렬사'], ['영화의전당'], ['APEC나루공원'], ['해운대해수욕장'], ['동백섬'], ['더베이101'], ['범어사']]),
 'asan': (36.7898, 127.0018, [['온양온천'], ['현충사'], ['외암마을', '아산 외암리 민속마을'], ['온양민속박물관'], ['신정호', '신정호수공원'], ['온양온천시장'], ['아산스파비스'], ['곡교천 은행나무길', '곡교천']]),
 'chungju': (36.9910, 127.9259, [['수안보온천'], ['수안보 물탕공원', '물탕공원'], ['탄금대'], ['중앙탑사적공원', '중앙탑'], ['활옥동굴'], ['충주호', '충주호 관광선'], ['수안보 족욕길', '수안보 족욕']]),
 'daejeon': (36.3504, 127.3845, [['유성온천'], ['유성온천 족욕체험장', '유성온천공원'], ['계룡스파텔'], ['국립중앙과학관'], ['한밭수목원'], ['엑스포과학공원', '대전엑스포과학공원'], ['유림공원'], ['대전시민천문대']]),
}
res = {'_at': time.strftime('%Y-%m-%d %H:%M'), 'spots': {}, 'miss': [], 'raw': {}}
for pid, (lat, lon, groups) in CAND.items():
    for names in groups:
        want = names[0]; best = None
        for n in names:
            try: items = call('searchKeyword2', keyword=n, numOfRows=30, pageNo=1, arrange='A')
            except Exception as e: print('ERR', n, str(e)[:80]); items = []
            time.sleep(.15)
            res['raw'][f'{pid}|{n}'] = [(i.get('title'), i.get('contenttypeid'), i.get('addr1', '')[:30]) for i in items[:8]]
            for i in items:
                if i.get('contenttypeid') not in F: continue
                try: d = km(lat, lon, float(i['mapy']), float(i['mapx']))
                except Exception: continue
                if d > 45: continue
                t, w = norm(i['title']), norm(n)
                s = 100 if t == w else 70 if (t.startswith(w) or w.startswith(t)) else 50 if (w in t or t in w) else 0
                if not s: continue
                if best is None or s - d / 10 > best[0]: best = (s - d / 10, i)
            if best: break
        if not best: res['miss'].append(f'{pid}|{want}'); print('NOMATCH', pid, want); continue
        i = best[1]; cid = i['contentid']; ct = i['contenttypeid']
        c = (call('detailCommon2', contentId=cid) or [{}])[0]; time.sleep(.15)
        r = (call('detailIntro2', contentId=cid, contentTypeId=ct) or [{}])[0]; time.sleep(.15)
        f = F[ct]; ov = html.unescape(re.sub(r"<[^>]+>", " ", c.get('overview', ''))); ov = re.sub(r"\s+", " ", ov).strip()
        clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<br\s*/?>", " / ", str(v or ""), flags=re.I))).strip()
        sp = {'place': pid, 'want': want, 'cid': cid, 'ct': ct, 'title': i['title'], 'addr': i.get('addr1', ''), 'lat': float(i['mapy']), 'lon': float(i['mapx']),
              'img': i.get('firstimage2') or i.get('firstimage') or '', 'cpy': i.get('cpyrhtDivCd') or c.get('cpyrhtDivCd', ''), 'overview': ov,
              'use': clean(r.get(f[0])), 'rest': clean(r.get(f[1])), 'tel': clean(r.get(f[2])), 'fee': clean(r.get(f[3])), 'mod': i.get('modifiedtime', '')}
        # 다국어 이름
        nm = {}
        for lg, svc in (('en', 'EngService2'), ('ja', 'JpnService2'), ('zh', 'ChsService2'), ('zt', 'ChtService2')):
            try:
                b = T.pick(T.call(svc, 'searchKeyword2', keyword=T.clean(want), numOfRows=30, pageNo=1, arrange='A'), want, sp['lat'], sp['lon'], 3, True); time.sleep(.15)
                if not b:
                    b = T.pick(T.call(svc, 'locationBasedList2', mapX=sp['lon'], mapY=sp['lat'], radius=500, arrange='E', numOfRows=30, pageNo=1), want, sp['lat'], sp['lon'], 0.5, False); time.sleep(.15)
                nm[lg] = re.sub(r"\s+", " ", re.sub(r"[（(][^）)]*[가-힣][^）)]*[）)]", "", b[1]['title'])).strip(" ·") if b else ''
            except Exception as e: nm[lg] = ''; print('i18n ERR', want, lg, str(e)[:60])
        sp['i18n'] = nm
        res['spots'][f'{pid}|{want}'] = sp
        print('OK', pid, want, '->', i['title'], ct, '|', sp['use'][:60], '|', sp['rest'][:40], '|', nm)
        json.dump(res, open(os.path.join(OUT, 'v168.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(res, open(os.path.join(OUT, 'v168.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('done', len(res['spots']), 'miss', res['miss'])
