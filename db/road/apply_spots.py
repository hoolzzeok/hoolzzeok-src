#!/usr/bin/env python3
"""v307: spots_raw.json → `const SPOTKM = {...};`, rail_raw.json → `const METRO = {...};` (사이트 index.html, 멱등).
- SPOTKM.p[도시] = "점들|거리들|차로 분". 점 = 위도·경도 × 1만의 1296 나머지를 두 글자씩(0번 = 도시 가운데), 거리 = i<j 차례로 두 글자 36진수(0.1km). 걸어서 1.5km 안이면 걷는 거리, 아니면 찻길(두 방향 평균). "--" 모름
- METRO.f = 역 쌍마다 요금(50원 단위), METRO.k = 거리(km). 규칙: 10km까지 1,550원, 50km까지 5km마다·그 뒤 8km마다 100원, 수도권 밖(평택~신창, 가평~춘천)을 이어 타면 그 구간은 4km마다 100원(코레일 전철이용안내, 서울시·인천교통공사 같은 내용)
  지도로 잰 철길은 공식 거리보다 2%쯤 짧아 코레일이 적어 둔 두 구간(서울역~평택역 73.3km, 서울역~천안역 94.9km)에 맞춰 늘림"""
import os, re, sys, json, math
H = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]; s = open(p, encoding='utf-8').read(); A = '0123456789abcdefghijklmnopqrstuvwxyz'
b2 = lambda n: A[n // 36] + A[n % 36]; r0 = lambda x: int(x + .5)
S = json.load(open(os.path.join(H, 'spots_raw.json'), encoding='utf-8')); R = json.load(open(os.path.join(H, 'rail_raw.json'), encoding='utf-8'))
out = {}; n = miss = walk = 0
for pid, v in S['p'].items():
    if len(v['pt']) < 2: continue
    m = ''; t = ''.join('--' if x is None else b2(max(1, min(1295, r0(x)))) for x in v['min'])
    for c, f in zip(v['car'], v['foot']):
        n += 1; k = f if f is not None and f <= 1.5 and c is not None else c
        if k is f and f is not None: walk += 1
        if k is None: miss += 1; m += '--'
        else: m += b2(min(1295, r0(k * 10)))
    out[pid] = ''.join(b2(r0(la * 1e4) % 1296) + b2(r0(lo * 1e4) % 1296) for la, lo in v['pt']) + '|' + m + '|' + t
if len(out) < 150 or miss > n * .1: print('실패: 명소 거리 자료가 모자람', len(out), miss, n); sys.exit(1)
K = R['km']; g = lambda a, b: K.get('|'.join(sorted((a, b)))); fit = (73.3 / g('_pt', 'seoul') + 94.9 / g('cheonan', 'seoul')) / 2
if not .98 < fit < 1.05: print('실패: 철길 거리가 공식 거리와 안 맞음', fit); sys.exit(1)
OUTS = {'cheonan': g('_pt', 'cheonan') * fit, 'asan': g('_pt', 'asan') * fit, 'chuncheon': g('_gp', 'chuncheon') * fit}; up = lambda x: math.ceil(x - 1e-9)
norm = lambda k: 1550 + (up((min(k, 50) - 10) / 5) * 100 if k > 10 else 0) + (up((k - 50) / 8) * 100 if k > 50 else 0)
def fare(a, b):
    k = g(a, b) * fit; o = OUTS.get(a, 0) + OUTS.get(b, 0)
    if {a, b} == {'cheonan', 'asan'} or o == 0 or k - o < 1: return norm(k), k   # 수도권 밖에서만 타면 보통 규칙
    return norm(k - o) + up(o / 4) * 100, k
ids = [x for x in R['st'] if not x.startswith('_') and g(x, 'seoul' if x != 'seoul' else 'suwon') is not None]; F = ''; D = ''
for i, a in enumerate(ids):
    for b in ids[i + 1:]: f, k = fare(a, b); F += b2(f // 50); D += b2(r0(k))
st = {x: (R['st'][x] if R['st'][x].endswith('역') else R['st'][x] + '역') for x in ids}
for (a, b), w in {('seoul', 'pyeongtaek'): 2650, ('seoul', 'cheonan'): 3250, ('suwon', 'cheonan'): 2650, ('pyeongtaek', 'cheonan'): 1850, ('cheonan', 'asan'): 1650, ('uiwang', 'cheonan'): 2850, ('anyang', 'cheonan'): 3050}.items():   # 코레일 예시 두 개와 2023년 역별 요금표(기본 1,400원)에 150원을 더한 값
    if a in ids and b in ids and fare(a, b)[0] != w: print('실패: 전철 요금이 알려진 값과 다름', a, b, fare(a, b), w); sys.exit(1)
L1 = 'const SPOTKM = ' + json.dumps({'date': S['asof'], 'p': out}, ensure_ascii=False, separators=(',', ':')) + ';'; L2 = 'const METRO = ' + json.dumps({'date': R['asof'], 'st': st, 'f': F, 'k': D}, ensure_ascii=False, separators=(',', ':')) + ';'; s2 = s
for nm, L in (('SPOTKM', L1), ('METRO', L2)):
    s2, c = re.subn(r'^const ' + nm + r' = \{.*\};$', lambda m: L, s2, flags=re.M)
    if c != 1: print('실패: 사이트의', nm, '줄을 못 찾음'); sys.exit(1)
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('명소 거리 반영', S['asof'], '도시', len(out), '쌍', n, '걷기', walk, '모름', miss, f'{len(L1) // 1024}KB · 전철', len(ids), '역, 거리 맞춤', round(fit, 4), '못 찾은 역', R['miss'])
