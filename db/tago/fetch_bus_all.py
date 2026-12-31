#!/usr/bin/env python3
"""v305: 전국 지역 쌍의 시외버스 실제 요금을 정부 자료(국토교통부 TAGO)에서 조금씩 받아 모음 → bus_all.json
- 왜: fetch_bus_tt.py는 큰 도시 5곳 출발 243개 구간만 받음. 나머지는 요금을 몰라 갈아타는 요금으로 잇거나 아예 못 고름(CEO 12/31 '어림값 없이')
- 하루 BUS_ALL_MAX번(기본 3,000번, 공공데이터 하루 한도 1만 번)만 묻고, 다음 날 이어서. 며칠이면 한 바퀴
- 버스가 있는 구간은 28일 뒤, 없는 구간은 60일 뒤에 다시 물음. 오류는 기록하지 않아 다음 날 다시 물음
- bus_all.json: {"date", "r": {"a|b"(이름 순서): [싼 요금(심야 제외), 우등 요금 또는 0, 하루 편수, 걸리는 분, 타는 곳, 내리는 곳, 운행일]}, "e": {"a|b": 물어본 날(없음)}, "x": {"a|b": 오류 횟수}}
- 적용은 apply_checked.py (BUS_REAL 종류 's'). 키: 환경변수 DATA_KEY. 파일·로그에 안 씀"""
import os, sys, json, time, datetime, statistics, math
HERE = os.path.dirname(os.path.abspath(__file__))
if not os.environ.get('DATA_KEY', '').strip(): print('키 없음, 그대로'); sys.exit(0)
import importlib.util
from concurrent.futures import ThreadPoolExecutor
def load_common():   # fetch_bus_tt.py에서 호출·편 정리 함수만 가져옴(파일 앞부분: fares 읽기 전까지)
    src = open(os.path.join(HERE, 'fetch_bus_tt.py'), encoding='utf-8').read().split('\nfares = json.load')[0]
    ns = {'__file__': os.path.join(HERE, 'fetch_bus_tt.py'), '__name__': 'bus_common'}; exec(compile(src, 'fetch_bus_tt.py', 'exec'), ns); return ns
C = load_common(); call, trips = C['call'], C['trips']
KST = datetime.timezone(datetime.timedelta(hours=9)); NOW = datetime.datetime.now(KST); TODAY = NOW.date(); DAY = TODAY + datetime.timedelta(days=1)
MAX = int(os.environ.get('BUS_ALL_MAX', '3000')); LIMIT_S = int(os.environ.get('BUS_ALL_SEC', '600'))
PT = json.load(open(os.path.join(HERE, 'place_terminals.json'), encoding='utf-8'))
PL = json.load(open(os.path.join(HERE, 'place_ll.json'), encoding='utf-8'))   # {id: [위도, 경도, 많이 찾는 정도]}
fp = os.path.join(HERE, 'bus_all.json')
D = json.load(open(fp, encoding='utf-8')) if os.path.exists(fp) else {'date': '', 'r': {}, 'e': {}}
D.setdefault('x', {})   # 오류가 난 구간: 뒤로 미룸(같은 구간에서 날마다 막히지 않게)
HUB = {'|'.join(sorted(k.split('-', 1))) for k, v in json.load(open(os.path.join(HERE, 'fares.json'), encoding='utf-8')).items() if v}   # 매일 받는 구간
def km(a, b):
    (la, lo, _), (lb, lp, _) = PL[a], PL[b]; r = math.pi / 180
    h = math.sin((lb - la) * r / 2) ** 2 + math.cos(la * r) * math.cos(lb * r) * math.sin((lp - lo) * r / 2) ** 2
    return 1.2 * 2 * 6371 * math.asin(math.sqrt(h))
def age(s): return (TODAY - datetime.date.fromisoformat(s)).days if s else 9999
todo = []
ids = sorted(i for i in PT if i in PL)
for x, a in enumerate(ids):
    for b in ids[x + 1:]:
        k = f'{a}|{b}'
        if k in HUB: continue
        d = km(a, b)
        if d < 12 or d > 520: continue
        if k in D['r']:
            if age(D['r'][k][6]) < 28: continue
            pri = 0                                   # 이미 있는 버스는 먼저 새로 받음
        elif k in D['e']:
            if age(D['e'][k]) < 60: continue
            pri = 3
        else: pri = 1
        if k in D['x']: pri = 2 + min(5, D['x'][k])
        todo.append((pri, -(PL[a][2] + PL[b][2]), d, a, b))
todo.sort()
used = 0; got = 0; none = 0; errs = 0; row = 0; stop = ''; t0 = time.time(); names = {}
for t in json.load(open(os.path.join(HERE, 'SuburbsBusInfo_terminals.json'), encoding='utf-8')): names[t['terminalId']] = t['terminalNm']
def one(j):
    a, b = j[3], j[4]; best = None; n = 0; bad = None
    for ta in PT[a]:
        for tb in PT[b]:
            n += 1
            try: ts = trips(call('sub', ta, tb, DAY))
            except Exception as e: bad = str(e); continue
            f = [t[2] for t in ts if t[2] > 0 and '심야' not in t[3] and '프리미엄' not in t[3]]
            if not f: continue
            up = [t[2] for t in ts if t[2] > 0 and t[3] == '우등']; du = [t[1] for t in ts if t[1]]
            v = [min(f), statistics.mode(up) if up else 0, len(ts), int(statistics.median(du)) if du else 0, names.get(ta, ''), names.get(tb, ''), str(DAY)]
            if not best or v[0] < best[0] or (v[0] == best[0] and v[2] > best[2]): best = v
    return f'{a}|{b}', best, n, bad
i = 0
with ThreadPoolExecutor(6) as ex:
    while i < len(todo) and used < MAX and not stop:
        if time.time() - t0 > LIMIT_S: stop = '시간'; break
        batch = todo[i:i + 60]; i += len(batch)
        for k, v, n, bad in ex.map(one, batch):
            used += n
            if v: D['r'][k] = v; D['e'].pop(k, None); D['x'].pop(k, None); got += 1; row = 0
            elif bad:
                errs += 1; row += 1; D['x'][k] = D['x'].get(k, 0) + 1
                if 'LIMITED' in bad: stop = '하루 한도'
                elif row >= 40: stop = '오류가 이어짐'
            else:
                D['e'][k] = str(TODAY); D['r'].pop(k, None); D['x'].pop(k, None); none += 1; row = 0
D['date'] = str(TODAY); D['left'] = max(0, len(todo) - got - none)
json.dump(D, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('전국 버스 요금', f'물음 {used}번', f'찾음 {got}', f'없음 {none}', f'오류 {errs}', f'모은 구간 {len(D["r"])}', f'남은 구간 {D["left"]}', stop)
