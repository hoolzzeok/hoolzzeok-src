#!/usr/bin/env python3
"""v303: TAGO에 없는 시외버스 구간의 확인한 요금(fares_checked.json) → 사이트 BUS_REAL에 [요금, "c"]로 넣음(멱등).
- 정부 자료로 받아진 구간(종류 e·s)이 있으면 건드리지 않음. 파일에서 뺀 구간은 BUS_REAL에서도 뺌"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
C = json.load(open(os.path.join(H, 'fares_checked.json'), encoding='utf-8')); s = open(p, encoding='utf-8').read()
m = re.search(r'^const BUS_REAL = (\{.*\});$', s, re.M); br = json.loads(m.group(1)); old = dict(br)
T = json.load(open(os.path.join(H, 'bus_tt.json'), encoding='utf-8')).get('cheap', {}) if os.path.exists(os.path.join(H, 'bus_tt.json')) else {}
for k in [k for k, v in br.items() if v[1] == 'c' and k not in C['r']]: del br[k]
for k, v in C['r'].items():
    a, b = k.split('|'); assert a < b, '이름 순서 ' + k
    t = T.get(f'{a}>{b}') or T.get(f'{b}>{a}')
    if t: br[k] = [t, 's']   # 이제 정부 자료로 받아짐
    elif k not in br or br[k][1] == 'c': br[k] = [v['fare'], 'c']
br = dict(sorted(br.items()))
s = s[:m.start()] + 'const BUS_REAL = ' + json.dumps(br, ensure_ascii=False, separators=(',', ':')) + ';' + s[m.end():]
open(p, 'w', encoding='utf-8').write(s)
print('확인한 버스 요금', sum(v[1] == 'c' for v in br.values()), '구간', '바뀜' if br != old else '그대로')
