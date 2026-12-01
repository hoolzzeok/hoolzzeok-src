#!/usr/bin/env python3
"""v172 공식 자료 받기 (GitHub Actions diag 전용, 키는 DATA_KEY 환경변수, 결과에 키를 남기지 않음)
1) 행정안전부 휴게음식점 인허가(rest_cafes/info): 도착지 시군마다 '영업 중' 카페 후보
   - 프랜차이즈·카페 아닌 곳은 빼고, 넓은 매장(150㎡ 이상) 또는 10년 넘게 영업한 곳만 남김(도착지당 60곳까지)
   - 좌표는 EPSG:5174 그대로(변환은 로컬에서)
2) 전국주차장정보표준데이터: 되면 전부(공영·민영, 위치·요금), 안 되면 오류만 기록"""
import os, re, json, time, urllib.request, urllib.parse, datetime
K = os.environ.get('DATA_KEY', ''); KE = urllib.parse.quote(K, safe='')
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
OUT = os.environ.get('OUT_DIR', HERE); os.makedirs(OUT, exist_ok=True)
mask = lambda t: t.replace(K, '***').replace(KE, '***') if K else t
st = {'calls': 0, 'err': [], 'places': {}}
def get(u):
    for a in range(3):
        try:
            st['calls'] += 1
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as r: raw = r.read().decode('utf-8', 'replace')
            if 'LIMITED_NUMBER' in raw: return 'LIMIT'
            return json.loads(raw)
        except urllib.error.HTTPError as e:
            body = ''
            try: body = e.read(600).decode('utf-8', 'replace')
            except Exception: pass
            if e.code in (401, 403): return 'ERR ' + str(e.code) + ' ' + mask(body)[:300]
            time.sleep(3 + 3 * a)
        except Exception as e: time.sleep(3 + 3 * a); last = mask(str(e))[:200]
    return 'ERR retry'
s = open(SITE, encoding='utf-8').read()
raw = s[s.find('const RAW = ['):]; raw = raw[:raw.find('];') + 1].replace('const RAW = ', ''); raw = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); raw = re.sub(r',\s*\]$', ']', raw.strip())
R = json.loads(raw)
SIDO = {'서울': '서울특별시', '부산': '부산광역시', '대구': '대구광역시', '인천': '인천광역시', '광주': '광주광역시', '대전': '대전광역시', '울산': '울산광역시', '세종': '세종특별자치시',
        '경기': '경기도', '강원': '강원특별자치도', '충북': '충청북도', '충남': '충청남도', '전북': '전북특별자치도', '전남': '전라남도', '경북': '경상북도', '경남': '경상남도', '제주': '제주특별자치도'}
METRO = {'seoul', 'busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'dokdo'}
FRAN = re.compile(r'스타벅스|투섬|투썸|이디야|메가|컴포즈|빽다방|파스쿠찌|할리스|커피빈|엔제리너스|탐앤탐스|폴바셋|더벤티|매머드|공차|요거프레소|카페베네|드롭탑|커피에반하다|하삼동|텐퍼센트|블루보틀|바나프레소|더착한커피|만랩|cafe\s*bom|봄봄|쥬씨|감성커피|커피나무|커피베이|빈스빈스|셀렉토|토프레소|그라찌에|커피스미스|읍천리|청자다방|우지커피|팔공티|설빙|던킨|배스킨|파리바게|뚜레쥬르|롯데리아|맥도날드|버거킹|맘스터치|와플대학|크린토피아|씨유|GS25|세븐일레븐|이마트24|PC|피씨|노래|코인|만화|스터디|키즈|보드게임|방탈출|분식|김밥|떡볶이|토스트|핫도그|치킨|피자|버거|아이스크림|휴게소|구내|매점|편의점|주식회사|\(주\)', re.I)
CAFEY = re.compile(r'카페|커피|cafe|coffee|베이커리|bakery|제과|빵|브레드|bread|찻집|다원|茶|티하우스|로스터|roast', re.I)
today = datetime.date.today()
T0 = time.time(); BUDGET = 55 * 60      # Actions 작업 제한(75분) 안에 끝내고 저장. 남은 곳은 다음 실행에서 이어서
prev = {}
try: prev = json.load(open(os.path.join(OUT, 'v172.json'), encoding='utf-8'))
except Exception: pass
out = dict(prev.get('cafe') or {}); st['places'] = dict((prev.get('stat') or {}).get('places') or {})
for e in (prev.get('stat') or {}).get('err') or []:        # 오류 난 곳은 다시
    out.pop(e.split(' ')[0], None)
HAVE = json.loads(re.search(r'const CAFE = (\{.*?\});\n', s, re.S).group(1))
R.sort(key=lambda r: (r[3] == '경기', len(HAVE.get(r[0], []))))      # 카페 자료가 적은 곳부터, 경기 도시는 뒤로
for r in R:
    pid, ko, sd = r[0], r[1], r[3]
    if pid in METRO or sd not in SIDO or pid in out: continue
    if time.time() - T0 > BUDGET: st['err'].append('시간 다 씀, 다음에 이어서'); break
    like = SIDO[sd] + ('' if sd == '세종' else ' ' + re.sub(r'\(.*\)', '', ko))
    got, page, total = [], 1, 0
    while page <= 10:
        q = urllib.parse.urlencode({'pageNo': page, 'numOfRows': 100, 'returnType': 'json', 'cond[ROAD_NM_ADDR::LIKE]': like, 'cond[SALS_STTS_CD::EQ]': '01'}, safe='[]:')
        d = get('https://apis.data.go.kr/1741000/rest_cafes/info?serviceKey=' + KE + '&' + q)
        if d == 'LIMIT': st['err'].append('한도'); break
        if isinstance(d, str): st['err'].append(pid + ' ' + d[:200]); got = None; break
        b = d.get('response', {}).get('body', {}); total = int(b.get('totalCount') or 0)
        it = (b.get('items') or {}).get('item') or []
        if isinstance(it, dict): it = [it]
        for x in it:
            nm = (x.get('BPLC_NM') or '').strip(); bz = x.get('BZSTAT_SE_NM') or ''
            if not nm or FRAN.search(nm): continue
            if not (bz in ('커피숍', '전통찻집', '과자점', '떡카페') or (bz == '기타 휴게음식점' and CAFEY.search(nm))): continue
            try: area = float(x.get('LCTN_AREA') or x.get('FCLT_TOTAL_SCL') or 0)
            except Exception: area = 0
            ymd = (x.get('LCPMT_YMD') or '')[:10]
            try: yrs = (today - datetime.date.fromisoformat(ymd)).days / 365.25
            except Exception: yrs = 0
            if area < 150 and yrs < 10: continue
            got.append({'n': nm, 'bz': bz, 'a': round(area), 'y': ymd, 'x': x.get('CRD_INFO_X'), 'yy': x.get('CRD_INFO_Y'), 'ad': x.get('ROAD_NM_ADDR') or x.get('LOTNO_ADDR') or '', 'tel': x.get('TELNO') or ''})
        if page * 100 >= total: break
        page += 1
    if got is None: continue
    big = sorted([g for g in got if g['a'] >= 150], key=lambda g: -g['a'])[:30]; old = sorted([g for g in got if g['a'] < 150], key=lambda g: g['y'])[:30]
    out[pid] = big + old; st['places'][pid] = [like, total, len(got)]
    if st['err'] and st['err'][-1] == '한도': break
# 주차장
park, pe = list(prev.get('park') or []), ''
for base in ([] if (park or time.time() - T0 > BUDGET + 8 * 60) else ['https://api.data.go.kr/openapi/tn_pubr_prkplce_info_api?', 'http://api.data.go.kr/openapi/tn_pubr_prkplce_info_api?']):
    page = 1
    while page <= 40:
        d = get(base + 'serviceKey=' + KE + '&' + urllib.parse.urlencode({'pageNo': page, 'numOfRows': 1000, 'type': 'json'}))
        if isinstance(d, str): pe = d[:300]; break
        b = d.get('response', {}).get('body', {}); it = b.get('items') or []
        if isinstance(it, dict): it = it.get('item') or []
        for x in it:
            try: la, lo = float(x.get('latitude') or 0), float(x.get('longitude') or 0)
            except Exception: continue
            if not la: continue
            park.append([x.get('prkplceNm', ''), x.get('prkplceSe', ''), round(la, 5), round(lo, 5), x.get('prkcmprt', ''), x.get('parkingchrgeInfo', ''), x.get('basicTime', ''), x.get('basicCharge', ''), x.get('weekdayOperOpenHhmm', ''), x.get('weekdayOperColseHhmm', '')])
        if page * 1000 >= int(b.get('totalCount') or 0): break
        page += 1
    if park: pe = ''; break
json.dump({'cafe': out, 'park': park, 'park_err': pe, 'stat': st, '_at': (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).isoformat()}, open(os.path.join(OUT, 'v172.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('ok calls', st['calls'], 'cafe places', len(out), 'cafes', sum(map(len, out.values())), 'park', len(park), pe[:100], st['err'][:3])
