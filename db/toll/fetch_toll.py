#!/usr/bin/env python3
"""한국도로공사 고속도로 공공데이터 포털 → 우리 지역끼리 승용차(1종) 통행료(toll.json).
1) 영업소 위치(locationinfoUnit) 2) 영업소마다 출발 기준 영업소간 통행요금(bhoinstIntoTollList) 전부 → 원본 요금표 toll_raw.json.gz
3) 지도에서 길이 지나는 요금소인데 위치 목록에 없는 민자 영업소(구리포천·신대구부산 등)의 출발 요금도 더 받음(v310)
4) 지역 쌍 요금(pair): 가까운 영업소끼리의 요금. 길을 못 푼 쌍에서만 길이와 맞을 때 씀
5) 길 따라 더한 요금(road): chain.py — 길이 실제로 지나는 요금소 차례대로(v310에서 다시 짬)
키: 환경변수 EX_KEY. 요금은 자주 안 바뀌므로 refresh.sh가 28일마다 한 번만 부름. OUT_DIR가 있으면(시험 실행) 결과를 거기에도 남김.
원본 요금표가 3일 안의 것이면 다시 받지 않고 빠진 영업소만 더 받음."""
import os, re, sys, json, gzip, math, time, datetime, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = os.environ.get('OUT_DIR') or ''
KEY = os.environ.get('EX_KEY', '').strip()
OFF = os.environ.get('TOLL_OFFLINE') == '1'   # 가진 원본 요금표로 다시 계산만(인터넷 안 씀)
if not KEY and not OFF: print('도로공사 키 없음, 그대로'); sys.exit(0)
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'site', 'index.html')
TODAY = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()
def get(path, **q):
    q.update(key=KEY, type='json', numOfRows=99)
    u = 'https://data.ex.co.kr/openapi/' + path + '?' + urllib.parse.urlencode(q)
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=60) as r:
                j = json.loads(r.read().decode('utf-8', 'replace'))
            if j.get('code') == 'SUCCESS': return j
            raise RuntimeError(str(j.get('code')) + ' ' + str(j.get('message'))[:80])
        except Exception as e:
            err = repr(e).replace(KEY, '***')[:200]; time.sleep(2 + 3 * t)
    raise RuntimeError(err)
def pages(path, **q):
    j = get(path, pageNo=1, **q); out = list(j.get('list') or []); n = int(j.get('pageSize') or 1)
    for p in range(2, n + 1): out += get(path, pageNo=p, **q).get('list') or []
    return out
def hv(a1, o1, a2, o2):
    r = math.radians; d = math.sin(r(a2 - a1) / 2) ** 2 + math.cos(r(a1)) * math.cos(r(a2)) * math.sin(r(o2 - o1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(d))
t0 = time.time(); errs = []
def fares(codes, raw):
    def one(c):
        try: return c, pages('toll/bhoinstIntoTollList', dprtrTolofCd=c), None
        except Exception as e: return c, [], str(e)[:120]
    with ThreadPoolExecutor(4) as ex:
        for c, rows, e in ex.map(one, codes):
            if e: errs.append((c, e)); continue
            m = raw['fare'].setdefault(c, {})
            for r in rows:
                if (r.get('dprtrTolofCd') or '').strip() != c: continue
                a = (r.get('arrvTolofCd') or '').strip(); n = (r.get('arrvTolofNm') or '').strip()
                if n: raw['nm'].setdefault(a, n)
                try: v = int(float(r.get('nrmlKnd1Amt') or 0))
                except Exception: continue
                if v > 0: h = (r.get('hoinstCd') or '').strip(); g = m.setdefault(a, {}); g[h] = min(g.get(h, v), v)   # 운영기관(도공·민자)마다 따로 옴 → 쓸 때 더함
raw = None
for f in [os.path.join(d, 'toll_raw.json.gz') for d in (OUT, HERE) if d]:
    if os.path.exists(f):
        j = json.load(gzip.open(f, 'rt', encoding='utf-8'))
        if OFF or (TODAY - datetime.date.fromisoformat(j['date'])).days <= 3: raw = j; break
first = raw is None
if first:
    raw = {'date': str(TODAY), 'src': '한국도로공사', 'loc': {}, 'nm': {}, 'fare': {}}
    for r in pages('locationinfo/locationinfoUnit'):
        c = (r.get('unitCode') or '').strip()
        try: x, y = float(r['xValue']), float(r['yValue'])
        except Exception: continue
        if c and 124 < x < 132 and 33 < y < 39: raw['loc'][c] = [(r.get('unitName') or '').strip(), round(y, 5), round(x, 5)]
    fares(sorted(raw['loc']), raw)
from chain import solve
more = []   # 위치 목록에 없는 민자·하이패스 영업소는 출발 요금을 묻지 않음(v310: 159곳을 물었더니 20분 넘게 걸림)
loc = raw['loc']; n_need = len(loc) + len(more)
fare = {(c, a): sum(g.values()) for c, m in raw['fare'].items() for a, g in m.items()}
if len(errs) > n_need * 0.1 or len(fare) < 120000: print('실패: 통행료 응답이 모자람', n_need, len(fare), errs[:2]); sys.exit(1)
for d in [x for x in (OUT, HERE) if x and not OFF]:
    os.makedirs(d, exist_ok=True)
    with gzip.open(os.path.join(d, 'toll_raw.json.gz'), 'wt', encoding='utf-8') as fz: json.dump(raw, fz, ensure_ascii=False, separators=(',', ':'))
# 지역마다 가까운 영업소(폐쇄식 요금망에 이어진 곳, 도착지 50곳 이상)끼리의 요금
s = open(SITE, encoding='utf-8').read(); blk = s[s.index('const RAW = ['):s.index('const PLACES = ')]
places = [(m[0], m[3], float(m[4]), float(m[5])) for m in re.findall(r'\["([a-z0-9_-]+)","([^"]*)","([^"]*)","([^"]*)",([\d.]+),([\d.]+)', blk)]
places = [p for p in places if p[1] != '제주' and p[0] not in ('ulleung', 'dokdo')]
cand = {}
for pid, prov, lat, lon in places:
    near = sorted((round(hv(lat, lon, v[1], v[2]), 1), c) for c, v in loc.items())[:8]
    good = [(c, d) for d, c in near if d <= 40 and len(raw['fare'].get(c, {})) >= 50][:4]
    cand[pid] = good or [(near[0][1], near[0][0])]
pair = {}; miss = 0
for i, (a, *_) in enumerate(places):
    for b, *_ in places[i + 1:]:
        v = None
        for ca, _ in cand[a]:
            for cb, _ in cand[b]:
                if ca == cb: v = 0; break
                f = fare.get((ca, cb)) or fare.get((cb, ca))
                if f: v = f; break
            if v is not None: break
        if v is None: miss += 1
        else: pair[a + '-' + b] = v   # 0 = 같은 요금소(통행료 없음)
road, why, how, det, U = solve(raw)
from resolve import load
pg = sorted(g for g in {g for p in load()[2] for g in p} if g not in U or U[g][0] not in loc or U[g][0].startswith('6'))   # 민자 고속도로(또는 모르는) 요금소: 계산식을 쓸 때 할증을 더함
if len(pair) < 5000 or len(road) < 5000: print('실패: 통행료가 모자람', len(pair), len(road), dict(why)); sys.exit(1)
out = {'v': 3, 'date': raw['date'], 'src': '한국도로공사', 'pair': pair, 'road': road, 'pg': pg, 'gate': {k: [loc[v[0][0]][0], v[0][1]] for k, v in cand.items()}}
for d in [x for x in (OUT, HERE) if x]: json.dump(out, open(os.path.join(d, 'toll.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('통행료', TODAY, '영업소', n_need, '요금', len(fare), '지역쌍', len(pair), '빈쌍', miss, '길 따라 푼 쌍', len(road), dict(why), dict(how), '오류', len(errs), f'{round(time.time() - t0)}초')
