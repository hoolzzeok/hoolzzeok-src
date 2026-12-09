#!/usr/bin/env python3
"""전기차 급속충전소 → index.html 의 EV_ST
   EV_ST = {도착지: {n: 중심 10km 안 급속충전소 수, f: 그중 주차 무료 수, s: [[이름, 위도, 경도, 최대kW, 급속 대수, 표시(1=주차무료,2=24시간)], ...]}}
   s = 관광공사 명소마다 5km 안 가장 가까운 급속충전소 2곳을 모은 것(화면에서 숙소 근처 지점과 가까운 순으로 고름)
   python3 apply_ev.py db/ev/ev_st.json"""
import json, re, sys, math, os
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'ev_st.json'), encoding='utf-8'))
ST = D['st']
s = open(SITE, encoding='utf-8').read()
i = s.index('const TOUR = '); j = s.index(';\n', i); TOUR = json.loads(s[i + 13:j])
i = s.index('const RAW = ['); j = s.index('\n];', i)
RAW = [json.loads(m) for m in re.findall(r'\["[a-z0-9_]+","[^"]*","[^"]*","[^"]*",[0-9.]+,[0-9.]+,[^\]]*\]', s[i:j])]
def km(a, b, c, e):
    p = math.pi / 180; return 6371 * math.hypot((e - b) * p * math.cos((a + c) / 2 * p), (c - a) * p)
grid = {}
for t in ST: grid.setdefault((round(t[2], 1), round(t[3], 1)), []).append(t)
def near(la, lo, r):
    out = []
    for dx in (-0.1, 0, 0.1):
        for dy in (-0.1, 0, 0.1):
            for t in grid.get((round(la + dx, 1), round(lo + dy, 1)), []):
                d = km(la, lo, t[2], t[3])
                if d <= r: out.append((d, t))
    return sorted(out, key=lambda x: x[0])
def nm(t): return re.sub(r'\s+', ' ', re.sub(r'^\((급속|완속|공용)\)\s*', '', t[1])).strip()[:30]
def nk(t): return re.sub(r'\([^)]*\)|\s', '', t[1])
def dup(t, pick): return any(u[0] != t[0] and nk(u) == nk(t) and km(u[2], u[3], t[2], t[3]) < 0.3 for u in pick.values())
out = {}
for r in RAW:
    pid, la, lo = r[0], r[4], r[5]
    c10 = near(la, lo, 10)
    pick = {}
    for sp in (TOUR.get(pid) or {}).values():
        if sp[5] is None or sp[6] is None: continue
        k = 0
        for d, t in near(sp[6], sp[5], 5):
            if k >= 2: break
            if dup(t, pick): continue
            pick[t[0]] = t; k += 1
    if not pick:
        for d, t in c10:
            if len(pick) >= 4: break
            if not dup(t, pick): pick[t[0]] = t
    if not c10 and not pick: continue
    out[pid] = {'n': len(c10), 'f': sum(1 for d, t in c10 if t[6]),
                's': [[nm(t), t[2], t[3], t[4], t[5], t[6] + 2 * t[7]] for t in pick.values()]}
js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
head = f'/* 전기차 급속충전소(50kW 이상, 이용 제한 없는 곳): 한국환경공단 전기자동차 충전소 정보(공공데이터포털, 공공누리 1유형) {D["asof"]} 수집 */\n'
line = 'const EV_ST = ' + js + ';\nconst EV_ASOF = "' + D['asof'] + '";\n'
if 'const EV_ST = ' in s:
    s = re.sub(r'/\* 전기차 급속충전소[^\n]*\*/\nconst EV_ST = .*?;\nconst EV_ASOF = "[^"]*";\n', lambda m: head + line, s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', head + line + 'const CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('도착지', len(out), '충전소', sum(len(v['s']) for v in out.values()), '글자', len(js), '0곳', [k for k, v in out.items() if v['n'] == 0][:20])
