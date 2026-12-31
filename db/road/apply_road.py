#!/usr/bin/env python3
"""v306: road_raw.json → 사이트(index.html)의 `const ROAD = {...};` 줄(멱등). 지역 차례는 TOLL의 ids와 같고, 칸마다 두 글자 36진수(km, 반올림)."""
import os, re, sys, json
H = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]; s = open(p, encoding='utf-8').read(); R = json.load(open(os.path.join(H, 'road_raw.json'), encoding='utf-8'))
ids = re.search(r'^const TOLL = \{date: "[0-9-]*", ids: "([^"]*)"', s, re.M).group(1).split(','); ix = {x: i for i, x in enumerate(R['ids'])}; n = len(R['ids'])
if set(ids) - set(ix): print('실패: 거리를 재지 않은 지역', set(ids) - set(ix)); sys.exit(1)
if len(R['km']) != n * (n - 1) // 2 or min(R['km']) < 1 or max(R['km']) > 700: print('실패: 도로 거리 자료가 이상함'); sys.exit(1)
A = '0123456789abcdefghijklmnopqrstuvwxyz'; out = []
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        x, y = sorted((ix[a], ix[b])); v = max(1, int(R['km'][x * n - x * (x + 1) // 2 + y - x - 1] + .5)); out.append(A[v // 36] + A[v % 36])
line = f'const ROAD = {{date: "{R["asof"]}", m: "{"".join(out)}"}};'
s2, k = re.subn(r'^const ROAD = \{date: "[0-9-]*", m: "[0-9a-z]*"\};$', lambda m: line, s, flags=re.M)
if k != 1: print('실패: 사이트의 ROAD 줄을 못 찾음'); sys.exit(1)
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('도로 거리 반영', R['asof'], '쌍', len(out), f'{len(line) // 1024}KB')
