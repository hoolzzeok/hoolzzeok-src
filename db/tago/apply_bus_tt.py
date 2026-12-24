#!/usr/bin/env python3
"""v225: bus_tt.json → 사이트(index.html) `const BUS_TT = {...};` 줄 + BUS_REAL 실제 요금 갱신(멱등).
요금은 가는 편(큰 도시 → 지역) 심야 아닌 가장 싼 값의 최근 10일 최빈값(bus_days.json에 21일치 보관)."""
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
f = os.path.join(HERE, 'bus_tt.json')
if not os.path.exists(f): print('버스 시간표 파일 없음, 그대로'); sys.exit(0)
d = json.load(open(f, encoding='utf-8')); s = open(p, encoding='utf-8').read()
m = re.search(r'^const BUS_TT = \{date: "([0-9-]*)".*\};$', s, re.M)
if not m: print('실패: 사이트의 BUS_TT 줄을 못 찾음'); sys.exit(1)
if d['date'] < m.group(1): print('버스 시간표 파일이 사이트보다 오래됨, 그대로'); sys.exit(0)
line = 'const BUS_TT = {date: ' + json.dumps(d['date']) + ', d1: ' + json.dumps(d['d1']) + ', d2: ' + json.dumps(d['d2']) + ', g: ' + json.dumps(d['g'], ensure_ascii=False, separators=(',', ':')) + ', r: ' + json.dumps(d['r'], ensure_ascii=False, separators=(',', ':')) + '};'
s = s[:m.start()] + line + s[m.end():]
mb = re.search(r'^const BUS_REAL = (\{.*\});$', s, re.M)
br = json.loads(mb.group(1)); upd = []
# v277: 하루치가 아니라 최근 10일에서 가장 흔한 '그날 가장 싼 낮 버스 요금'을 씀.
#  전엔 다음 날 하루만 보고 정해서, 싼 일반이 금~일에만 다니는 구간(서울-여수 26,700 ↔ 39,600)은 요일마다 1박 2일 금액이 2만 6천 원씩 뒤집히고,
#  어쩌다 하루 다닌 싼 버스(부산-광주 21,700, 평소 31,200)가 그대로 굳었음
HF = os.path.join(HERE, 'bus_days.json'); KEEP, LOOK = 21, 10
H = json.load(open(HF, encoding='utf-8')) if os.path.exists(HF) else {}
today = {}
for k, r in d['r'].items():
    t = r[3]; c = u = 0
    for i in range(0, len(t) - 6, 7):
        g = d['g'][ord(t[i + 4]) - 103]
        if '심야' in g: continue
        if g in ('고속', '일반'): c += 1
        else: u += 1
    today[k] = [c, u, d.get('cheap', {}).get(k) or 0, d.get('up', {}).get(k) or 0]
H[d['d1']] = today; H = {k: H[k] for k in sorted(H)[-KEEP:]}
json.dump(H, open(HF, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
HUBS = ('seoul', 'busan', 'daegu', 'gwangju', 'daejeon'); days = sorted(H)[-LOOK:]; typ = {}
def mode(xs):   # 가장 흔한 값(같으면 더 최근 것)
    n = {}
    for x in xs: n[x] = n.get(x, 0) + 1
    top = max(n.values()); return [x for x in xs if n[x] == top][-1]
for kk in br:
    a, b = kk.split('|'); both = [f'{a}>{b}', f'{b}>{a}']; dirs = [x for x in both if x.split('>')[0] in HUBS]
    fs = [H[x][k][2] for x in days for k in dirs if k in H[x] and H[x][k][2]]
    if len(fs) < 3: continue
    f = mode(fs)
    if br[kk][1] == 'e':   # 고속: 싼 일반이 하루 3편 안팎이고 대부분 우등이면, 타기 쉬운 우등 요금으로
        per = [[sum(H[x][k][i] for k in both if k in H[x]) / sum(1 for k in both if k in H[x]) for i in (0, 1)] for x in days if any(k in H[x] for k in both)]
        c, u = (sum(p[i] for p in per) / len(per) for i in (0, 1))
        if 0.2 <= c <= 3.2 and u >= 2 * c:   # 0.2 아래 = 열흘에 하루이틀 어쩌다 다닌 것 → 없는 셈 치고 흔한 값(f)
            on = [H[x][k][2] for x in days for k in dirs if k in H[x] and H[x][k][0] > 0 and H[x][k][2]]
            up = [H[x][k][3] for x in days for k in dirs if k in H[x] and len(H[x][k]) > 3 and H[x][k][3]]   # 받아 둔 우등 요금
            up = up or [H[x][k][2] for x in days for k in dirs if k in H[x] and H[x][k][0] == 0 and H[x][k][2]]   # 없으면 일반이 없는 날의 가장 싼 요금 = 실제 우등 요금
            if on: f = mode(on)   # BUS_REAL은 늘 '가장 싼 일반', 계산에 쓰는 우등은 BUS_TYP
            run = [p[0] for p in per if p[0] > 0]
            typ[kk] = [max(1, round(sum(run) / len(run)))] + ([mode(up)] if up and mode(up) > f else [])   # [일반이 다니는 날의 편수, 실제 우등 요금(알 때만)]
    if f != br[kk][0]: upd.append((kk, br[kk][0], f)); br[kk][0] = f
s = s[:mb.start()] + 'const BUS_REAL = ' + json.dumps(br, ensure_ascii=False, separators=(',', ':')) + ';' + s[mb.end():]
s, n = re.subn(r'^const BUS_TYP = \{.*\};', lambda m: 'const BUS_TYP = ' + json.dumps(typ, separators=(',', ':')) + ';', s, flags=re.M)
if n != 1: print('실패: 사이트의 BUS_TYP 줄을 못 찾음'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('버스 시간표 반영', d['date'], '구간', len(d['r']), f'{len(line) // 1024}KB', '요금 바꿈', len(upd), upd[:12], '우등 어림', len(typ), typ)
