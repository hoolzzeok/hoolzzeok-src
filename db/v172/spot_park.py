"""v172: 중심 관광지(HUB)마다 가장 가까운 주차장(500m 안, 전국주차장정보표준데이터) → SPOT_PARK = {도착지: {관광지 이름: '공영주차장 120m, 무료'}}
   python3 spot_park.py <v172.json(주차장 포함)>"""
import json, re, sys, math, os
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
P = json.load(open(sys.argv[1], encoding='utf-8'))['park']
s = open(SITE, encoding='utf-8').read()
i = s.index('const HUB = '); j = s.index(';\n', i); H = json.loads(s[i + 12:j])
ia = s.index('const HUB_ALT = '); ja = s.index(';\n', ia); HA = json.loads(s[ia + 16:ja])
def km(a, b, c, e):
    p = math.pi / 180; return 6371 * math.hypot((e - b) * p * math.cos((a + c) / 2 * p), (c - a) * p)
grid = {}
for p in P: grid.setdefault((round(p[2], 2), round(p[3], 2)), []).append(p)
def money(v):
    try: v = int(float(v)); return f'{v:,}원'
    except Exception: return ''
out = {}
for pid in set(H) | set(HA):
    lst = ((H.get(pid) or [[]])[0]) or HA.get(pid) or []
    for h in lst:
        try: lo, la = float(h[2]), float(h[3])
        except Exception: continue
        best = None
        for dx in (-0.01, 0, 0.01):
            for dy in (-0.01, 0, 0.01):
                for p in grid.get((round(la + dx, 2), round(lo + dy, 2)), []):
                    m = km(la, lo, p[2], p[3]) * 1000
                    if m <= 500 and (best is None or m < best[0]): best = (m, p)
        if best:
            m, p = best; kind = '공영주차장' if '공영' in (p[1] or '') else '주차장'
            fee = '무료' if p[5] == '무료' or money(p[7]) == '0원' else (f'기본 {p[6]}분 {money(p[7])}' if p[6] and money(p[7]) else '')
            out.setdefault(pid, {})[h[0]] = f'{kind} {int(round(m, -1))}m' + (f', {fee}' if fee else '')
js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
if 'const SPOT_PARK = ' in s: s = re.sub(r'const SPOT_PARK = \{.*?\};\n', lambda m: 'const SPOT_PARK = ' + js + ';\n', s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', '/* v172: 중심 관광지 가까운 주차장(전국주차장정보표준데이터, 500m 안) */\nconst SPOT_PARK = ' + js + ';\nconst CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('관광지 주차장 붙임: 도착지', len(out), '관광지', sum(map(len, out.values())), '글자', len(js))
