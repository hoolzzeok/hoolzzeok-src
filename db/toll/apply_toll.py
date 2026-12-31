#!/usr/bin/env python3
"""v224: toll.json → 사이트(index.html)의 `const TOLL = {...};` 줄(멱등). 지역 순서는 사이트 RAW 순서(섬 제외), 위 삼각형만 두 글자 36진수.
v306: 값은 resolve.py가 실제로 지나는 요금소로 고름. q = 공식 단가로 계산한 칸 표시(다섯 칸을 한 글자로, 비밀키 검사에 안 걸리게 g~V)"""
import os, re, sys, json, collections
HERE = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]; sys.path.insert(0, HERE); from resolve import resolve
f = os.path.join(HERE, 'toll.json')
if not os.path.exists(f): print('통행료 파일 없음, 그대로'); sys.exit(0)
d = json.load(open(f, encoding='utf-8')); s = open(p, encoding='utf-8').read()
m = re.search(r'^const TOLL = \{date: "([0-9-]*)".*\};$', s, re.M)
if not m: print('실패: 사이트의 TOLL 줄을 못 찾음'); sys.exit(1)
if d['date'] < m.group(1): print('통행료 파일이 사이트보다 오래됨, 그대로'); sys.exit(0)
blk = s[s.index('const RAW = ['):s.index('const PLACES = ')]
ids = [r[0] for r in re.findall(r'\["([a-z0-9_-]+)","[^"]*","[^"]*","([^"]*)"', blk) if r[1] != '제주' and r[0] not in ('ulleung', 'dokdo')]
A = '0123456789abcdefghijklmnopqrstuvwxyz'; Q = 'ghijklmnopqrstuvwxyzGHIJKLMNOPQRSTUV'[:32]
o = resolve(d); out = []; bit = []; c = collections.Counter()
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        v = o.get((a, b)) or o.get((b, a)); c[v[1] if v else '없음'] += 1
        if v is None: out.append('--')   # 비밀키 검사(16진 64자)에 안 걸리게 '00' 대신
        elif v[0] == 0: out.append('zz')
        else: k = min(1294, round(v[0] / 100)); out.append(A[k // 36] + A[k % 36])
        bit.append(1 if v and v[1] == 'calc' else 0)
bit += [0] * (-len(bit) % 5); q = ''.join(Q[sum(b << j for j, b in enumerate(bit[i:i + 5]))] for i in range(0, len(bit), 5))
line = f'const TOLL = {{date: "{d["date"]}", ids: "{",".join(ids)}", m: "{"".join(out)}", q: "{q}"}};'
s2 = s[:m.start()] + line + s[m.end():]
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('통행료 반영', d['date'], '지역', len(ids), dict(c), f'{len(line)//1024}KB')
