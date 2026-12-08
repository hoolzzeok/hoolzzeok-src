#!/usr/bin/env python3
"""v228: air/air_tt.json → `const AIR_TT`, ship/ship_tt.json + ship_hist.json → `const SHIP_TT` (멱등). 모양은 BUS_TT와 같음(편마다 7글자)."""
import os, re, sys, json
DB = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); p = sys.argv[1]
s = open(p, encoding='utf-8').read()
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b2(n): n = max(0, min(1295, int(n or 0))); return B36[n // 36] + B36[n % 36]
def enc(rows, grades):
    out = ''
    for t, m, g in rows:
        gi = grades.index(g)
        if gi > 19: continue   # 글자 g~z(20개)까지만
        out += t + B36[16 + gi] + b2(m)
    return out
def put(name, line):
    global s
    m = re.search(rf'^const {name} = \{{date: "([0-9-]*)".*\}};$', s, re.M)
    if not m: print(f'실패: 사이트의 {name} 줄을 못 찾음'); sys.exit(1)
    s = s[:m.start()] + line + s[m.end():]
APN = {'GMP': '김포', 'ICN': '인천', 'PUS': '김해', 'TAE': '대구', 'KWJ': '광주', 'CJJ': '청주', 'USN': '울산', 'KPO': '포항경주', 'RSU': '여수', 'HIN': '사천', 'KUV': '군산', 'WJU': '원주', 'CJU': '제주'}
msg = []
f = os.path.join(DB, 'air', 'air_tt.json')
if os.path.exists(f):
    d = json.load(open(f, encoding='utf-8')); ap = d['ap']
    al = sorted({x[2] for v in d['r'].values() for x in v}); al = al[:20]
    r = {}
    for k, rows in d['r'].items():
        a, b = k.split('>'); rows = [x for x in rows if x[2] in al]
        r[k] = [APN.get(ap[a], a), APN.get(ap[b], b), 'a', enc([(x[0], x[1], x[2]) for x in rows], al), '1']
    put('AIR_TT', 'const AIR_TT = {date: ' + json.dumps(d['date']) + ', d1: ' + json.dumps(d['day']) + ', d2: ' + json.dumps(d['day']) + ', g: ' + json.dumps(al, ensure_ascii=False, separators=(',', ':')) + ', r: ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '};')
    msg.append(f"비행기 {d['day']} {len(r)}구간")
PN = {'pohang': '포항', 'donghae': '묵호', 'mokpo': '목포', 'wando': '완도', 'jindo': '진도', 'ulleung': '울릉', 'jeju': '제주'}
f = os.path.join(DB, 'ship', 'ship_tt.json')
if os.path.exists(f):
    d = json.load(open(f, encoding='utf-8'))
    lab = lambda x: x[1] + ('|통제|' + x[3] if x[2] == '통제' else '')
    gs = sorted({lab(x) for v in d['r'].values() for x in v})[:20]
    r = {}
    for k, rows in d['r'].items():
        a, b = k.split('>')
        r[k] = [PN.get(a, a), PN.get(b, b), 'f', enc([(x[0], 0, lab(x)) for x in rows if lab(x) in gs], gs), '1']
    hp = os.path.join(DB, 'ship', 'ship_hist.json'); hist = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
    days = sorted(hist)[-30:]; h = {}
    for dd in days:
        for k, (pl, ct) in hist[dd].items(): c = h.setdefault(k, [0, 0]); c[0] += pl; c[1] += ct
    put('SHIP_TT', 'const SHIP_TT = {date: ' + json.dumps(d['date']) + ', d1: ' + json.dumps(d['day']) + ', d2: ' + json.dumps(d['day']) + ', at: ' + json.dumps(d.get('at', '')) + ', g: ' + json.dumps(gs, ensure_ascii=False, separators=(',', ':')) + ', r: ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) + ', h: ' + json.dumps(h, separators=(',', ':')) + ', hn: ' + str(len(days)) + '};')
    msg.append(f"배 {d['day']} {len(r)}방향, 통제 기록 {len(days)}일")
open(p, 'w', encoding='utf-8').write(s)
print('비행기·배 반영', ' / '.join(msg) or '파일 없음, 그대로')
