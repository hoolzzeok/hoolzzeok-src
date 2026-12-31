#!/usr/bin/env python3
"""v303: TAGO에 없는 시외버스 구간의 확인한 요금(fares_checked.json) → 사이트 BUS_REAL에 [요금, "c"]로 넣음(멱등).
- 정부 자료로 받아진 구간(종류 e·s)이 있으면 건드리지 않음. 파일에서 뺀 구간은 BUS_REAL에서도 뺌"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
C = json.load(open(os.path.join(H, 'fares_checked.json'), encoding='utf-8')); s = open(p, encoding='utf-8').read()
m = re.search(r'^const BUS_REAL = (\{.*\});$', s, re.M); br = json.loads(m.group(1)); old = dict(br)
T = json.load(open(os.path.join(H, 'bus_tt.json'), encoding='utf-8')).get('cheap', {}) if os.path.exists(os.path.join(H, 'bus_tt.json')) else {}
for k in [k for k, v in br.items() if v[1] == 'c' and k not in C['r']]: del br[k]
HUB = {'|'.join(sorted(k.split('-', 1))) for k, v in json.load(open(os.path.join(H, 'fares.json'), encoding='utf-8')).items() if v}
for k in [k for k, v in br.items() if v[1] in 'es' and k not in HUB]: del br[k]   # 전에 bus_all.json에서 넣은 것 → 아래에서 다시 넣음(노선이 없어지면 빠짐)
for k, v in C['r'].items():
    a, b = k.split('|'); assert a < b, '이름 순서 ' + k
    t = T.get(f'{a}>{b}') or T.get(f'{b}>{a}')
    if t: br[k] = [t, 's']   # 이제 정부 자료로 받아짐
    elif k not in br or br[k][1] == 'c': br[k] = [v['fare'], 'c']
# v305: 전국 구간을 조금씩 받아 모은 정부 자료(bus_all.json, 90일 안). 확인한 값(c)과 둘 다 있으면 싼 쪽(다른 터미널)
import datetime
A = json.load(open(os.path.join(H, 'bus_all.json'), encoding='utf-8')).get('r', {}) if os.path.exists(os.path.join(H, 'bus_all.json')) else {}
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date(); na = 0
for k, v in A.items():
    if (now - datetime.date.fromisoformat(v[6])).days > 90 or v[0] < 1000: continue
    if k in br and br[k][1] == 'c' and br[k][0] < v[0]: continue
    if k in br and br[k][1] in 'es': continue   # 매일 받는 구간은 그 값이 먼저
    br[k] = [v[0], 's']; na += 1
br = dict(sorted(br.items()))
s = s[:m.start()] + 'const BUS_REAL = ' + json.dumps(br, ensure_ascii=False, separators=(',', ':')) + ';' + s[m.end():]
# v305: 싼 일반이 하루 1~3편뿐인 구간의 실제 우등 요금(정부 자료에 우등이 없을 때만)
m = re.search(r'^const BUS_TYP = (\{.*\});', s, re.M); bt = json.loads(m.group(1))
for k, v in bt.items():
    if (len(v) < 2 or not v[1]) and C.get('ups', {}).get(k, 0) > br.get(k, [0])[0]: bt[k] = [v[0], C['ups'][k]]
s = s[:m.start()] + 'const BUS_TYP = ' + json.dumps(bt, separators=(',', ':')) + ';' + s[m.end():]
open(p, 'w', encoding='utf-8').write(s)
print('확인한 버스 요금', sum(v[1] == 'c' for v in br.values()), '구간', '정부 자료에서 더함', na, '바뀜' if br != old else '그대로')
