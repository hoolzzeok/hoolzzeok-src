#!/usr/bin/env python3
"""v224: toll.json → 사이트(index.html)의 `const TOLL = {...};` 줄(멱등). 지역 순서는 사이트 RAW 순서(섬 제외), 위 삼각형만 두 글자 36진수."""
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
f = os.path.join(HERE, 'toll.json')
if not os.path.exists(f): print('통행료 파일 없음, 그대로'); sys.exit(0)
d = json.load(open(f, encoding='utf-8')); s = open(p, encoding='utf-8').read()
m = re.search(r'^const TOLL = \{date: "([0-9-]*)".*\};$', s, re.M)
if not m: print('실패: 사이트의 TOLL 줄을 못 찾음'); sys.exit(1)
if d['date'] < m.group(1): print('통행료 파일이 사이트보다 오래됨, 그대로'); sys.exit(0)
blk = s[s.index('const RAW = ['):s.index('const PLACES = ')]
ids = [r[0] for r in re.findall(r'\["([a-z0-9_-]+)","[^"]*","[^"]*","([^"]*)"', blk) if r[1] != '제주' and r[0] not in ('ulleung', 'dokdo')]
def b36(n): A = '0123456789abcdefghijklmnopqrstuvwxyz'; return A[n // 36] + A[n % 36]
out = []; hit = 0
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        v = d['pair'].get(a + '-' + b, d['pair'].get(b + '-' + a))
        if v is None: out.append('--')   # 비밀키 검사(16진 64자)에 안 걸리게 '00' 대신
        elif v == 0: out.append('zz'); hit += 1
        else: out.append(b36(min(1294, round(v / 100)))); hit += 1
line = f'const TOLL = {{date: "{d["date"]}", ids: "{",".join(ids)}", m: "{"".join(out)}"}};'
s2 = s[:m.start()] + line + s[m.end():]
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('통행료 반영', d['date'], '지역', len(ids), '쌍', hit, '/', len(out), f'{len(line)//1024}KB')
