#!/usr/bin/env python3
"""v228: 한국공항공사 항공기 운항 스케줄(GW) → '내일' 실제 운항편(air_tt.json).
구간: 사이트의 제주행 공항 12곳 ↔ 제주, 육지 노선(김포↔김해·울산·여수). 내일 날짜가 운항 기간 안이고 그 요일 운항(Y)인 편만.
키: DATA_KEY. 출처: 한국공항공사(이용허락범위 제한 없음)."""
import os, sys, json, time, datetime, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); K = os.environ.get('DATA_KEY', '').strip()
if not K: print('키 없음, 그대로'); sys.exit(0)
KST = datetime.timezone(datetime.timedelta(hours=9)); now = datetime.datetime.now(KST); day = (now + datetime.timedelta(days=1)).date()
AP = {'seoul': 'GMP', 'incheon': 'ICN', 'busan': 'PUS', 'daegu': 'TAE', 'gwangju': 'KWJ', 'cheongju': 'CJJ', 'ulsan': 'USN', 'pohang': 'KPO', 'yeosu': 'RSU', 'sacheon': 'HIN', 'gunsan': 'KUV', 'wonju': 'WJU', 'jeju': 'CJU'}
PAIRS = [(a, 'jeju') for a in AP if a != 'jeju'] + [('seoul', 'busan'), ('seoul', 'ulsan'), ('seoul', 'yeosu')]
WD = ['domesticMon', 'domesticTue', 'domesticWed', 'domesticThu', 'domesticFri', 'domesticSat', 'domesticSun'][day.weekday()]
def get(dep, arr, page):
    u = 'https://apis.data.go.kr/B551178/flight-schedule/dom?' + f'serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode({'pageNo': page, 'numOfRows': 100, 'type': 'json', 'schDeptCityCode': dep, 'schArrvCityCode': arr, 'schDate': day.strftime('%Y%m%d')})
    err = None
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=40) as r: j = json.loads(r.read().decode('utf-8', 'replace'))
            h = j['response']['header']
            if h.get('resultCode') != '00': raise RuntimeError(f"{h.get('resultCode')} {h.get('resultMsg')}")
            b = j['response']['body']; it = (b.get('items') or {})
            it = it.get('item', []) if isinstance(it, dict) else []
            return (it if isinstance(it, list) else [it]), int(b.get('totalCount') or 0)
        except Exception as e: err = repr(e).replace(K, '***')[:160]; time.sleep(2 + 3 * a)
    raise RuntimeError(err)
def hm(s): s = str(s or '').strip(); return s if len(s) == 4 and s.isdigit() and s[:2] < '24' and s[2:] < '60' else None
res = {}; errs = []
def one(x, y):
    rows, tot = get(AP[x], AP[y], 1); p = 1
    while len(rows) < tot and p < 8: p += 1; rows += get(AP[x], AP[y], p)[0]
    seen = {}
    for r in rows:
        if (r.get('startcityCode'), r.get('arrivalcityCode')) != (AP[x], AP[y]): continue
        sd, ed = str(r.get('domesticStdate') or '')[:10], str(r.get('domesticEddate') or '')[:10]
        if not (sd <= str(day) <= ed) or r.get(WD) != 'Y': continue
        t, ta = hm(r.get('domesticStartTime')), hm(r.get('domesticArrivalTime'))
        if not t: continue
        m = ((int(ta[:2]) * 60 + int(ta[2:])) - (int(t[:2]) * 60 + int(t[2:]))) % 1440 if ta else 0
        fn = str(r.get('domesticNum') or '').strip()
        seen[fn or t] = (t, m, (r.get('airlineKorean') or '').strip() or '항공사')
    if seen: res[f'{x}>{y}'] = sorted(seen.values())
todo = [q for a, b in PAIRS for q in ((a, b), (b, a))]
for k in range(3):   # v311: 끊긴 구간은 잠시 쉬었다가 두 번 더(김포→제주가 통째로 빠진 적이 있음)
    errs = []
    for x, y in todo:
        try: one(x, y)
        except Exception as e: errs.append((x, y, str(e)))
    todo = [(x, y) for x, y, _ in errs]
    if not todo: break
    if k < 2: time.sleep(int(os.environ.get('AIR_WAIT', '40')) * (k + 1))
try: prev = json.load(open(os.path.join(HERE, 'air_tt.json'), encoding='utf-8'))
except Exception: prev = {}
back = [f'{x}>{y}' for x, y in todo if prev.get('day') == str(day) and f'{x}>{y}' in prev['r']]
for q in back: res[q] = prev['r'][q]   # 같은 날 것을 이미 받아 둔 구간은 그 값을 씀
if any(f'{x}>{y}' not in res and len((prev.get('r') or {}).get(f'{x}>{y}') or []) >= 20 for x, y in todo): print('실패: 편이 많은 구간을 못 받음', todo, errs[:2]); sys.exit(1)
if len(res) < 10: print('실패: 비행기 운항편이 모자람', len(res), errs[:2]); sys.exit(1)
json.dump({'date': now.strftime('%Y-%m-%d'), 'day': str(day), 'ap': AP, 'r': res}, open(os.path.join(HERE, 'air_tt.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.environ.get('OUT_DIR'): os.makedirs(os.environ['OUT_DIR'], exist_ok=True); import shutil; shutil.copy(os.path.join(HERE, 'air_tt.json'), os.path.join(os.environ['OUT_DIR'], 'air_tt.json'))
if os.environ.get('OUT_DIR'): json.dump({'errs': errs, 'n': {k: len(v) for k, v in res.items()}, 'sample': {k: v[:4] for k, v in list(res.items())[:4]}}, open(os.path.join(os.environ['OUT_DIR'], 'air_info.json'), 'w'), ensure_ascii=False, indent=1)
print('비행기 시간표', day, '구간', len(res), '편', sum(len(v) for v in res.values()), '오류', len(errs), '되살림', len(back))
