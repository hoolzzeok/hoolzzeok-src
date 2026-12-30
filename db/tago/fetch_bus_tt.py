#!/usr/bin/env python3
"""v225: 국토교통부 TAGO 고속·시외버스 운행정보 → 실제 시간표(bus_tt.json).
- 구간: fares.json(서울·부산·대구·광주·대전 출발 243개, 가장 싼 등급 요금을 찾은 그 터미널 쌍)
- 가는 편(큰 도시 → 지역)·오는 편(지역 → 큰 도시) 모두 '내일' 운행분. API가 오늘~모레까지만 줘서 매일 다시 받음
- 편마다 출발 시각·걸린 분·등급·요금. 요금은 심야 등급을 뺀 가장 싼 값도 따로(사이트 BUS_REAL 갱신용)
키: 환경변수 DATA_KEY(공공데이터포털 일반 인증키). 파일·로그에 안 씀. OUT_DIR가 있으면 진단 요약도 남김."""
import os, sys, json, time, datetime, statistics, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
K = os.environ.get('DATA_KEY', '').strip()
if not K: print('키 없음, 그대로'); sys.exit(0)
KST = datetime.timezone(datetime.timedelta(hours=9)); now = datetime.datetime.now(KST)
sat = sun = (now + datetime.timedelta(days=1)).date()   # TAGO 버스 시간표는 오늘~모레까지만 나옴(2026-12-07 진단) → 매일 '내일' 운행표
SVC = {'exp': ('ExpBusInfo', 'GetStrtpntAlocFndExpbusInfo'), 'sub': ('SuburbsBusInfo', 'GetStrtpntAlocFndSuberbsBusInfo')}
def call(kind, dep, arr, day):
    svc, op = SVC[kind]
    u = (f'https://apis.data.go.kr/1613000/{svc}/{op}?serviceKey={urllib.parse.quote(K, safe="")}&_type=json&numOfRows=500&pageNo=1&'
         + urllib.parse.urlencode({'depTerminalId': dep, 'arrTerminalId': arr, 'depPlandTime': day.strftime('%Y%m%d')}))
    err = None
    for a in range(3):
        try:
            with urllib.request.urlopen(u, timeout=40) as r: d = json.loads(r.read().decode('utf-8', 'replace'))
            h = d['response']['header']
            if h.get('resultCode') != '00': raise RuntimeError(f"{h.get('resultCode')} {h.get('resultMsg')}")
            it = d['response']['body'].get('items') or {}
            it = it.get('item', []) if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e:
            err = repr(e).replace(K, '***')[:160]
            if 'LIMITED' in err: break
            time.sleep(1.5 + 2 * a)
    raise RuntimeError(err)
def hm(v):
    s = str(v or '')
    return s[8:12] if len(s) >= 12 and s[:12].isdigit() else None
def mins(a, b):   # 'HHMM' 두 개 → 분(자정 넘김 처리)
    x = int(a[:2]) * 60 + int(a[2:]); y = int(b[:2]) * 60 + int(b[2:]); return (y - x) % 1440
def trips(items):
    out = {}
    for i in items:
        t, ta = hm(i.get('depPlandTime')), hm(i.get('arrPlandTime'))
        if not t or t > '2359' or t[2:] > '59': continue
        dur = mins(t, ta) if ta and ta[2:] <= '59' else None
        g = str(i.get('gradeNm') or '').strip() or '일반'
        try: c = int(i.get('charge') or 0)
        except Exception: c = 0
        k = (t, g)
        if k not in out or (c and c < out[k][2]): out[k] = (t, dur, c, g)
    return sorted(out.values())
fares = json.load(open(os.path.join(HERE, 'fares.json'), encoding='utf-8'))
jobs = []
for key, v in fares.items():
    if not v: continue
    hub, pid = key.split('-', 1); fare, kind, dep, arr = v
    jobs += [(hub, pid, kind, dep, arr, sat), (pid, hub, kind, arr, dep, sun)]
try:   # v303: 확인한 요금만 있는 구간도 터미널을 알면 매일 받아 봄(받아지면 그 값이 먼저)
    for key, v in json.load(open(os.path.join(HERE, 'fares_checked.json'), encoding='utf-8'))['r'].items():
        if v.get('ids'): (a, b), (da, db) = key.split('|'), v['ids']; jobs += [(a, b, 'sub', da, db, sat), (b, a, 'sub', db, da, sun)]
except Exception as e: print('확인한 요금 파일 건너뜀', str(e)[:80])
res = {}; errs = []
def one(j):
    a, b, kind, dep, arr, day = j
    try: return j, trips(call(kind, dep, arr, day)), None
    except Exception as e: return j, None, str(e)
ejobs = []
def add(j, t, e):
    a, b, kind, dep, arr, day = j
    if e: ejobs.append((j, e)); return
    if not t: return
    k = f'{a}>{b}'
    if k in res: return   # 같은 방향이 두 번이면(큰 도시끼리) 먼저 받은 것
    res[k] = {'k': kind, 'dep': dep, 'arr': arr, 'trips': t, 'day': '1' if day == sat else '2'}
with ThreadPoolExecutor(4) as ex:
    for j, t, e in ex.map(one, jobs): add(j, t, e)
# v265: 아침엔 공공데이터 서버가 바빠 실패가 잦음(12/15~12/21 아침 9~33건 → 그 구간은 시간표가 빠짐, 낮 갱신은 0건)
# → 잠깐 쉬었다가 실패한 것만 천천히(2개씩) 한 번 더. 하루 호출 한도(LIMITED)에 걸린 거면 다시 부르지 않음
if ejobs and not any('LIMITED' in e for _, e in ejobs):
    time.sleep(20)
    again = [j for j, _ in ejobs]; ejobs = []
    with ThreadPoolExecutor(2) as ex:
        for j, t, e in ex.map(one, again): add(j, t, e)
errs = [(j[0], j[1], e) for j, e in ejobs]
# 터미널 이름: 응답에 있는 출발·도착지 이름을 쓰려고 한 번 더 부르지 않고, 받아 둔 터미널 목록에서 찾음
names = {}
for f in ('ExpBusInfo_terminals.json', 'SuburbsBusInfo_terminals.json'):
    try:
        for t in json.load(open(os.path.join(HERE, f), encoding='utf-8')): names[t['terminalId']] = t['terminalNm']
    except Exception: pass
grades = sorted({tr[3] for v in res.values() for tr in v['trips']})
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b2(n): n = max(0, min(1295, int(n))); return B36[n // 36] + B36[n % 36]
r = {}; cheap = {}; up = {}; changes = []
for k, v in sorted(res.items()):
    ts = v['trips']; durs = [t[1] for t in ts if t[1]]
    md = int(statistics.median(durs)) if durs else 0
    r[k] = [names.get(v['dep'], ''), names.get(v['arr'], ''), v['k'][0], ''.join(t[0] + B36[16 + grades.index(t[3])] + b2(t[1] or md) for t in ts), v['day']]   # 등급 글자는 g~z(16진수가 아닌 글자) → 비밀키 검사에 안 걸림
    day_fares = [t[2] for t in ts if t[2] > 0 and '심야' not in t[3]]
    if day_fares: cheap[k] = min(day_fares)
    uf = [t[2] for t in ts if t[2] > 0 and t[3] == '우등']   # v277: 실제 우등 요금(어림 대신 씀)
    if uf: up[k] = statistics.mode(uf)
for key, v in fares.items():   # 요금 바뀐 것 견주기(가는 편 기준)
    if not v: continue
    hub, pid = key.split('-', 1); n = cheap.get(f'{hub}>{pid}')
    if n and n != v[0]: changes.append((key, v[0], n))
info = {'sat': str(sat), 'sun': str(sun), 'jobs': len(jobs), 'got': len(res), 'empty': len(jobs) - len(res) - len(errs), 'errs': errs[:8], 'nerr': len(errs),
        'grades': grades, 'deps': sum(len(v['trips']) for v in res.values()), 'fare_changes': changes[:30], 'nchange': len(changes),
        'sample': {k: res[k]['trips'][:5] for k in list(res)[:3]}}
if os.environ.get('OUT_DIR'):
    os.makedirs(os.environ['OUT_DIR'], exist_ok=True); json.dump(info, open(os.path.join(os.environ['OUT_DIR'], 'bus_tt_info.json'), 'w'), ensure_ascii=False, indent=1)
if len(errs) > len(jobs) * 0.2 or len(res) < 300:
    print('실패: 버스 시간표가 모자람', {k: info[k] for k in ('jobs', 'got', 'nerr')}, errs[:2]); sys.exit(1)
# v295: 표에 쓰는 터미널 말고 다른 터미널에서도 많이 다니는 구간(서울고속버스터미널 경부선 ↔ 강릉·속초고속). 안내 쪽에 따로 보여 줌. 못 받으면 전에 받은 것을 그대로 둠
X2 = [('seoul', 'gangneung', 'NAEK010', 'NAEK200'), ('seoul', 'sokcho', 'NAEK010', 'NAEK230')]; x2 = {}
try: x2 = json.load(open(os.path.join(HERE, 'bus_tt.json'), encoding='utf-8')).get('x', {})
except Exception: pass
for a, b, da, db in X2:
    for k, dep, arr in ((f'{a}>{b}', da, db), (f'{b}>{a}', db, da)):
        try: t = trips(call('exp', dep, arr, sat))
        except Exception as e: print('다른 터미널', k, '받기 실패 → 이전 값', str(e)[:80]); continue
        if t: x2[k] = {'day': str(sat), 'dep': names.get(dep, ''), 'arr': names.get(arr, ''), 'min': int(statistics.median([v[1] for v in t if v[1]] or [0])), 't': [[v[0][:2] + ':' + v[0][2:], v[3], v[2]] for v in t]}
out = {'date': now.strftime('%Y-%m-%d'), 'd1': str(sat), 'd2': str(sun), 'g': grades, 'r': r, 'cheap': cheap, 'up': up, 'x': x2}
json.dump(out, open(os.path.join(HERE, 'bus_tt.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.environ.get('OUT_DIR'): json.dump(out, open(os.path.join(os.environ['OUT_DIR'], 'bus_tt.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('버스 시간표', out['date'], f'{sat}·{sun}', '구간', len(r), '/', len(jobs), '편', info['deps'], '요금 바뀜', len(changes), '오류', len(errs))
