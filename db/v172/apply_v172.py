"""v172: 진단으로 받은 휴게음식점 인허가 카페·주차장(v172.json)을 CAFE에 더함.
   python3 apply_v172.py <v172.json>
   - 새 카페: 도착지 중심 20km 안, 이미 있는 카페와 이름 겹치면 뺌. 종류: 베이커리(과자점·빵) / 넓은 카페(150㎡↑) / 오래된 카페(10년↑). 도착지당 6곳까지
   - 모든 카페에 가장 가까운 주차장(400m 안)을 붙임: [9] = '공영주차장 120m, 기본 30분 1,000원', [10] = 인허가 연도(오래된 카페)"""
import json, re, sys, math, os
from pyproj import Transformer
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
d = json.load(open(sys.argv[1], encoding='utf-8'))
s = open(SITE, encoding='utf-8').read()
raw = s[s.find('const RAW = ['):]; raw = raw[:raw.find('];') + 1].replace('const RAW = ', ''); raw = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); raw = re.sub(r',\s*\]$', ']', raw.strip())
PL = {r[0]: (float(r[4]), float(r[5])) for r in json.loads(raw)}
def km(a, b, c, e):
    p = math.pi / 180; return 6371 * math.hypot((e - b) * p * math.cos((a + c) / 2 * p), (c - a) * p)
tr = Transformer.from_crs('EPSG:5174', 'EPSG:4326', always_xy=True)
C = json.loads(re.search(r'const CAFE = (\{.*?\});\n', s, re.S).group(1))
C = {k: [x[:9] for x in v if not (len(x) > 11 and x[11] == 'lic')] for k, v in C.items()}   # 다시 돌리면 예전 인허가 몫은 지움
nz = lambda t: re.sub(r'\(.*?\)|[\s·]|카페|커피|cafe|coffee', '', t, flags=re.I).lower()
FRAN2 = re.compile(r'투섬|투썸|스타벅스|이디야|메가커피|컴포즈|빽다방|할리스|파스쿠찌|엔제리너스|탐앤탐스|커피빈|폴바셋|더벤티|매머드')
BAK = re.compile(r'베이커리|bakery|제과|빵|브레드|bread|과자|떡', re.I)
add = 0
for pid, lst in d['cafe'].items():
    if pid not in PL: continue
    la0, lo0 = PL[pid]; have = [nz(x[0]) for x in C.get(pid, [])]; pick = {'bakery': [], 'big': [], 'old': []}
    for g in lst:
        try: lo, la = tr.transform(float(g['x']), float(g['yy']))
        except Exception: continue
        if not (33 < la < 39 and 124 < lo < 132) or km(la0, lo0, la, lo) > 20: continue
        k = nz(g['n'])
        if FRAN2.search(g['n']): continue
        if not k or any(k == h or (len(k) >= 3 and (k in h or h in k)) for h in have): continue
        kind = 'bakery' if (g['bz'] == '과자점' or BAK.search(g['n'])) else 'big' if g['a'] >= 150 else 'old'
        cap = {'bakery': 2, 'big': 3, 'old': 3}[kind]
        if len(pick[kind]) >= cap: continue
        yr = g['y'][:4] if kind == 'old' or g['y'][:4] <= str(2016) else ''
        pick[kind].append([g['n'][:40], kind, g['ad'].split(',')[0].strip()[:60], '', '', '', '', round(la, 5), round(lo, 5), '', yr, 'lic']); have.append(k)
    new = pick['big'] + pick['old'] + pick['bakery']
    if new: C.setdefault(pid, []).extend(new[:6]); add += len(new[:6])
# 가까운 주차장
P = d.get('park') or []
near = 0
if P:
    grid = {}
    for p in P: grid.setdefault((round(p[2], 2), round(p[3], 2)), []).append(p)
    def money(v):
        try: v = int(float(v)); return f'{v:,}원'
        except Exception: return ''
    for pid, lst in C.items():
        for x in lst:
            while len(x) < 12: x.append('')
            if x[3] and re.search(r'가능|있음|무료|유료|대', x[3]): continue
            la, lo = x[7], x[8]; best = None
            for dx in (-0.01, 0, 0.01):
                for dy in (-0.01, 0, 0.01):
                    for p in grid.get((round(la + dx, 2), round(lo + dy, 2)), []):
                        m = km(la, lo, p[2], p[3]) * 1000
                        if m <= 400 and (best is None or m < best[0]): best = (m, p)
            if best:
                m, p = best; kind = '공영주차장' if '공영' in (p[1] or '') else '주차장'
                fee = '무료' if p[5] == '무료' or money(p[7]) == '0원' else (f'기본 {p[6]}분 {money(p[7])}' if p[6] and money(p[7]) else '')
                x[9] = f'{kind} {int(round(m, -1))}m' + (f', {fee}' if fee else ''); near += 1
for k in C:
    C[k] = [x[:11] + ([x[11]] if len(x) > 11 and x[11] else []) if len(x) > 9 and (x[9] or x[10] or (len(x) > 11 and x[11])) else x[:9] for x in C[k]]
js = json.dumps(C, ensure_ascii=False, separators=(',', ':'))
s = re.sub(r'const CAFE = \{.*?\};\n', lambda m: 'const CAFE = ' + js + ';\n', s, count=1, flags=re.S)
open(SITE, 'w', encoding='utf-8').write(s)
print('카페 더함', add, '도착지', len(C), '카페 합계', sum(map(len, C.values())), '| 주차장', len(P), '가까운 주차장 붙임', near, '| 주차장 오류', (d.get('park_err') or '')[:120])
