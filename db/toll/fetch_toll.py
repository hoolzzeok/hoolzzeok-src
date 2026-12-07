#!/usr/bin/env python3
"""v224: 한국도로공사 고속도로 공공데이터 포털 → 우리 지역끼리 승용차(1종) 고속도로 통행료(toll.json).
1) 영업소 위치(locationinfoUnit) → 지역마다 가장 가까운 영업소 3곳(후보)
2) 후보 영업소마다 출발 기준 영업소간 통행요금(bhoinstIntoTollList, dprtrTolofCd) 전부 받기
3) 지역 쌍마다: 후보 중 요금이 있는 첫 영업소끼리의 1종 정상요금. 같은 영업소거나 없으면 비움(사이트는 예전 공식)
키: 환경변수 EX_KEY. 요금은 자주 안 바뀌므로 refresh.sh가 28일마다 한 번만 부름. OUT_DIR가 있으면 진단 파일도 남김."""
import os, re, sys, json, math, time, datetime, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get('EX_KEY', '').strip()
if not KEY: print('도로공사 키 없음, 그대로'); sys.exit(0)
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'site', 'index.html')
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
# 우리 지역(섬 제외)
s = open(SITE, encoding='utf-8').read()
blk = s[s.index('const RAW = ['):s.index('const PLACES = ')]
places = [(m[0], m[3], float(m[4]), float(m[5])) for m in re.findall(r'\["([a-z0-9_-]+)","([^"]*)","([^"]*)","([^"]*)",([\d.]+),([\d.]+)', blk)]
places = [p for p in places if p[1] != '제주' and p[0] not in ('ulleung', 'dokdo')]
def hv(a1, o1, a2, o2):
    r = math.radians; d = math.sin(r(a2 - a1) / 2) ** 2 + math.cos(r(a1)) * math.cos(r(a2)) * math.sin(r(o2 - o1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(d))
t0 = time.time()
loc = {}
for r in pages('locationinfo/locationinfoUnit'):
    c = (r.get('unitCode') or '').strip()
    try: x, y = float(r['xValue']), float(r['yValue'])
    except Exception: continue
    if c and 124 < x < 132 and 33 < y < 39: loc[c] = ((r.get('unitName') or '').strip(), y, x)
cand = {}
for pid, prov, lat, lon in places:
    near = sorted(loc, key=lambda c: hv(lat, lon, loc[c][1], loc[c][2]))[:8]
    cand[pid] = [(c, round(hv(lat, lon, loc[c][1], loc[c][2]), 1)) for c in near if hv(lat, lon, loc[c][1], loc[c][2]) <= 40] or [(near[0], round(hv(lat, lon, loc[near[0]][1], loc[near[0]][2]), 1))]
need = sorted({c for v in cand.values() for c, _ in v})
fare = {}; dup = 0; errs = []; dupx = []
def one(c):
    try: return c, pages('toll/bhoinstIntoTollList', dprtrTolofCd=c), None
    except Exception as e: return c, [], str(e)[:120]
with ThreadPoolExecutor(4) as ex:
    for c, rows, e in ex.map(one, need):
        if e: errs.append((c, e)); continue
        for r in rows:
            if (r.get('dprtrTolofCd') or '').strip() != c: continue
            a = (r.get('arrvTolofCd') or '').strip()
            try: v = int(float(r.get('nrmlKnd1Amt') or 0))
            except Exception: continue
            if v <= 0: continue
            k = (c, a); h = (r.get('hoinstCd') or '').strip()
            g = fare.setdefault(k, {})
            if h in g: dup += 1
            if len(dupx) < 12 and (h in g or g): dupx.append([c, a, h, (r.get('hoinstNm') or '').strip(), v, r.get('crgw2SumDstne'), r.get('crgw4SumDstne'), r.get('crgw6SumDstne'), (r.get('pathCnt') or '').strip()])
            g[h] = min(g.get(h, v), v)
multi = sum(1 for g in fare.values() if len(g) > 1)
fare = {k: sum(g.values()) for k, g in fare.items()}   # 운영기관(도공·민자)마다 따로 오면 더함
cnt = {}
for (c, a) in fare: cnt[c] = cnt.get(c, 0) + 1
for k in cand:   # 폐쇄식 요금망에 이어진 요금소만(도착지 50곳 이상), 가까운 순 4곳
    good = [x for x in cand[k] if cnt.get(x[0], 0) >= 50][:4]
    cand[k] = good or cand[k][:1]
pair = {}; miss = 0
for i, (a, *_ ) in enumerate(places):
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
ratio = []
for i, (a, _, la, lo) in enumerate(places):
    for b, _, lb, lob in places[i + 1:]:
        v = pair.get(a + '-' + b)
        if v: km = hv(la, lo, lb, lob) * 1.2; ratio.append(round(v / (900 + 44.3 * km), 2))
ratio.sort()
info = {'multi_hoinst': multi, 'dupx': dupx, 'ratio_p10_50_90': [ratio[len(ratio) // 10], ratio[len(ratio) // 2], ratio[len(ratio) * 9 // 10]] if ratio else None, 'gates': len(loc), 'need': len(need), 'fares': len(fare), 'dup': dup, 'errs': errs[:10], 'pairs': len(pair), 'miss': miss,
        'sec': round(time.time() - t0), 'cand': {k: [(c, loc[c][0], d) for c, d in v] for k, v in list(cand.items())[:40]},
        'check': {k: pair.get(k) for k in ('seoul-busan', 'seoul-gangneung', 'busan-yeosu', 'seoul-daejeon', 'daegu-gyeongju', 'incheon-mokpo', 'seoul-jeonju', 'seoul-gyeongju', 'busan-seoul')}}
if os.environ.get('OUT_DIR'):
    os.makedirs(os.environ['OUT_DIR'], exist_ok=True); json.dump(info, open(os.path.join(os.environ['OUT_DIR'], 'toll_fetch.json'), 'w'), ensure_ascii=False, indent=1)
if len(errs) > len(need) * 0.2 or len(pair) < 5000:
    print('실패: 통행료 응답이 모자람', {k: info[k] for k in ('need', 'fares', 'pairs', 'miss')}, errs[:2]); sys.exit(1)
date = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d')
gate = {k: v[0][0] for k, v in cand.items()}
json.dump({'date': date, 'src': '한국도로공사', 'pair': pair, 'gate': {k: [loc[g][0], cand[k][0][1]] for k, g in gate.items()}},
          open(os.path.join(HERE, 'toll.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.environ.get('OUT_DIR'): import shutil; shutil.copy(os.path.join(HERE, 'toll.json'), os.path.join(os.environ['OUT_DIR'], 'toll.json'))
print('통행료', date, '영업소', len(need), '요금', len(fare), '지역쌍', len(pair), '빈쌍', miss, f'{info["sec"]}초')
