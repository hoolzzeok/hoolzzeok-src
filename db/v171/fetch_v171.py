#!/usr/bin/env python3
"""v171 공식 자료 받기 (GitHub Actions diag 전용, 키는 DATA_KEY 환경변수, 파일에 안 씀)
1) 행사·축제: 오늘부터 열리는 전국 행사(searchFestival2) → 가까운 도착지에 붙임
2) 카페: 관광공사 '카페/전통찻집'(음식점 39, A05020900) 전국 목록 → 도착지마다 최대 5곳 → 소개정보(주차·영업시간·쉬는 날·대표 메뉴)
3) 체험: 체험관광지(A0203) + 레포츠(28) 전국 목록 → 도착지마다 최대 3곳 → 소개정보(요금·이용시간)
상세기능별 하루 호출 한도(개발계정)를 넘지 않게 소개정보 호출은 900번까지만. 한도 오류가 나면 멈추고 받은 것까지 저장."""
import os, re, sys, json, time, math, html, urllib.request, urllib.parse, datetime
K = os.environ.get('TOURAPI_KEY') or os.environ.get('DATA_KEY', '')
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
OUT = os.environ.get('OUT_DIR', HERE); os.makedirs(OUT, exist_ok=True)
KST = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)
calls = {'n': 0, 'intro': 0, 'stop': ''}
def call(op, **p):
    u = f"https://apis.data.go.kr/B551011/KorService2/{op}?serviceKey={K}&MobileOS=ETC&MobileApp=hoolzzeok&_type=json&" + urllib.parse.urlencode(p)
    err = None
    for a in range(3):
        try:
            calls['n'] += 1
            with urllib.request.urlopen(u, timeout=40) as r: raw = r.read().decode('utf-8', 'replace')
            if 'LIMITED_NUMBER' in raw or 'EXCEEDS' in raw: calls['stop'] = op + ' 한도'; return None
            d = json.loads(raw); b = d['response']['body']; it = b['items']; it = it['item'] if isinstance(it, dict) else []
            return {'items': it if isinstance(it, list) else [it], 'total': int(b.get('totalCount') or 0)}
        except Exception as e: err = e; time.sleep(2 + a * 2)
    print('ERR', op, str(err)[:100]); return {'items': [], 'total': 0}
def allpages(op, **p):
    out, page = [], 1
    while True:
        r = call(op, numOfRows=1000, pageNo=page, **p)
        if r is None: break
        out += r['items']
        if not r['items'] or len(out) >= r['total'] or page >= 40: break
        page += 1; time.sleep(.2)
    return out
km = lambda a, b, c, d: 2 * 6371 * math.asin(math.sqrt(math.sin(math.radians(c - a) / 2) ** 2 + math.cos(math.radians(a)) * math.cos(math.radians(c)) * math.sin(math.radians(d - b) / 2) ** 2))
clean = lambda v: re.sub(r"\s+", " ", html.unescape(re.sub(r"<br\s*/?>", " / ", str(v or ""), flags=re.I)).replace('<', ' ')).strip(" /")
# 도착지 좌표
s = open(SITE, encoding='utf-8').read()
raw = s[s.find('const RAW = ['):]; raw = raw[:raw.find('];') + 1].replace('const RAW = ', ''); raw = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); raw = re.sub(r',\s*\]$', ']', raw.strip())
PL = [(r[0], r[1], float(r[4]), float(r[5]), r[7] if len(r) > 7 else '') for r in json.loads(raw)]
def nearest(lat, lon, lim):
    best = None
    for pid, ko, a, b, kind in PL:
        d = km(lat, lon, a, b)
        if d <= lim and (best is None or d < best[1]): best = (pid, d)
    return best
def pos(i):
    try: return float(i['mapy']), float(i['mapx'])
    except Exception: return None
res = {'_at': KST.strftime('%Y-%m-%d %H:%M'), 'fest': [], 'cafe': {}, 'exp': {}, 'raw_counts': {}}
# 1) 축제
fe = allpages('searchFestival2', eventStartDate=KST.strftime('%Y%m%d'), arrange='A')
res['raw_counts']['fest'] = len(fe)
end_lim = (KST + datetime.timedelta(days=200)).strftime('%Y%m%d')
for i in fe:
    p = pos(i)
    if not p or (i.get('eventstartdate') or '') > end_lim: continue
    n = nearest(p[0], p[1], 30)
    if not n: continue
    res['fest'].append({'place': n[0], 'km': round(n[1], 1), 'title': i.get('title', ''), 'start': i.get('eventstartdate', ''), 'end': i.get('eventenddate', ''), 'addr': i.get('addr1', ''),
                        'cid': i.get('contentid'), 'lat': p[0], 'lon': p[1], 'img': i.get('firstimage2') or i.get('firstimage') or '', 'cpy': i.get('cpyrhtDivCd', '')})
print('축제', len(fe), '→ 도착지 연결', len(res['fest']))
# 2) 카페 목록
cafes = allpages('areaBasedList2', contentTypeId=39, cat1='A05', cat2='A0502', cat3='A05020900', arrange='Q')
res['raw_counts']['cafe'] = len(cafes)
print('카페 전국', len(cafes))
BAK = re.compile(r'베이커리|빵|브레드|bakery|BAKERY|Bakery|베이크|제과|과자점|도넛|파티스리')
VIEW = re.compile(r'오션|바다|해변|비치|뷰|전망|루프탑|호수|강변|정원|가든|숲|힐|마운틴|산장|리버|레이크|마운|스카이|언덕|등대|항구|포레스트')
by = {}
for i in cafes:
    p = pos(i)
    if not p: continue
    n = nearest(p[0], p[1], 15)
    if not n: continue
    t = i.get('title', '')
    kind = 'bakery' if BAK.search(t) else 'view' if VIEW.search(t) else 'small'
    by.setdefault(n[0], []).append({'cid': i['contentid'], 'title': t, 'kind': kind, 'addr': i.get('addr1', ''), 'lat': p[0], 'lon': p[1], 'km': round(n[1], 1),
                                    'img': i.get('firstimage2') or i.get('firstimage') or '', 'cpy': i.get('cpyrhtDivCd', ''), 'tel': i.get('tel', '')})
pick_cafe = {}
for pid, lst in by.items():
    lst.sort(key=lambda x: (not x['img'], x['km']))
    sel = [x for x in lst if x['kind'] == 'bakery'][:2] + [x for x in lst if x['kind'] == 'view'][:2] + [x for x in lst if x['kind'] == 'small'][:2]
    pick_cafe[pid] = sel[:5]
# 3) 체험 목록
exp1 = allpages('areaBasedList2', contentTypeId=12, cat1='A02', cat2='A0203', arrange='Q')
exp2 = allpages('areaBasedList2', contentTypeId=28, arrange='Q')
res['raw_counts']['exp_tour'] = len(exp1); res['raw_counts']['exp_leports'] = len(exp2)
print('체험관광지', len(exp1), '레포츠', len(exp2))
SKIP = re.compile(r'골프|CC|컨트리클럽|체력단련|수영장|헬스|볼링|당구|PC방|스크린|테니스|사격장|경마|경륜|경정|카지노|낚시터')
bye = {}
for ct, arr in (('12', exp1), ('28', exp2)):
    for i in arr:
        p = pos(i); t = i.get('title', '')
        if not p or SKIP.search(t): continue
        n = nearest(p[0], p[1], 20)
        if not n: continue
        bye.setdefault(n[0], []).append({'cid': i['contentid'], 'ct': ct, 'cat3': i.get('cat3', ''), 'title': t, 'addr': i.get('addr1', ''), 'lat': p[0], 'lon': p[1], 'km': round(n[1], 1),
                                         'img': i.get('firstimage2') or i.get('firstimage') or '', 'cpy': i.get('cpyrhtDivCd', '')})
pick_exp = {}
for pid, lst in bye.items():
    lst.sort(key=lambda x: (not x['img'], x['ct'] != '12', x['km']))
    seen, sel = set(), []
    for x in lst:
        k = re.sub(r'\s|\(.*?\)', '', x['title'])[:6]
        if k in seen: continue
        seen.add(k); sel.append(x)
        if len(sel) >= 3: break
    pick_exp[pid] = sel
# 4) 소개정보 (한도 안에서)
F = {'39': ('opentimefood', 'restdatefood', 'parkingfood', 'firstmenu', 'treatmenu', 'infocenterfood'),
     '12': ('usetime', 'restdate', 'parking', 'expguide', 'usefee', 'infocenter'),
     '28': ('usetimeleports', 'restdateleports', 'parkingleports', 'expagerangeleports', 'usefeeleports', 'infocenterleports')}
LIMIT = 900
def intro(x, ct):
    if calls['stop'] or calls['intro'] >= LIMIT: return False
    r = call('detailIntro2', contentId=x['cid'], contentTypeId=ct); calls['intro'] += 1; time.sleep(.12)
    if r is None: return False
    it = (r['items'] or [{}])[0]; f = F[ct]
    x.update({'use': clean(it.get(f[0])), 'rest': clean(it.get(f[1])), 'park': clean(it.get(f[2])), 'menu': clean(it.get(f[3])), 'more': clean(it.get(f[4])), 'tel2': clean(it.get(f[5]))})
    return True
# 도착지를 돌아가며(한 곳에 몰리지 않게) 카페 → 체험 순서
order = sorted(set(pick_cafe) | set(pick_exp))
for rnd in range(5):
    for pid in order:
        for kind, pk, ct in (('cafe', pick_cafe, None), ('exp', pick_exp, None)):
            lst = pk.get(pid, [])
            if rnd < len(lst) and 'use' not in lst[rnd]:
                x = lst[rnd]; intro(x, '39' if kind == 'cafe' else x['ct'])
res['cafe'] = {k: [x for x in v if 'use' in x] for k, v in pick_cafe.items()}
res['exp'] = {k: [x for x in v if 'use' in x] for k, v in pick_exp.items()}
res['calls'] = calls
json.dump(res, open(os.path.join(OUT, 'v171.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('완료', calls, '카페 도착지', sum(1 for v in res['cafe'].values() if v), '카페', sum(len(v) for v in res['cafe'].values()), '체험', sum(len(v) for v in res['exp'].values()))
