#!/usr/bin/env python3
"""v225: bus_tt.json → 사이트(index.html) `const BUS_TT = {...};` 줄 + BUS_REAL 실제 요금 갱신(멱등).
요금은 가는 편(큰 도시 → 지역) 심야 아닌 가장 싼 값. 내려간 값(40% 안)·12% 안 오른 값만 바꿈. 더 크게 오르면 그날 싼 등급이 안 다닌 것일 수 있어 그대로 두고 알림."""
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
br = json.loads(mb.group(1)); upd = []; odd = []
for k, n in d.get('cheap', {}).items():
    a, b = k.split('>')
    from_hub = a in ('seoul', 'busan', 'daegu', 'gwangju', 'daejeon')
    if not from_hub: continue
    kk = '|'.join(sorted([a, b]))
    if kk not in br: continue
    o = br[kk][0]
    if n == o: continue
    if n > o * 1.12 or n < o * 0.6: odd.append((kk, o, n)); continue   # 크게 오르면 그날 싼 등급이 안 다니는 것일 수 있어 둠(요금 인상은 보통 10% 안)
    br[kk][0] = n; upd.append((kk, o, n))
s = s[:mb.start()] + 'const BUS_REAL = ' + json.dumps(br, ensure_ascii=False, separators=(',', ':')) + ';' + s[mb.end():]
open(p, 'w', encoding='utf-8').write(s)
print('버스 시간표 반영', d['date'], '구간', len(d['r']), f'{len(line) // 1024}KB', '요금 바꿈', len(upd), '이상해서 둠', len(odd), odd[:3])
