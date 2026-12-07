#!/usr/bin/env python3
"""v223: fuel.json → 사이트(index.html)의 `const FUEL = {...};` 줄(멱등). 파일이 없거나 옛날 것이면 그대로."""
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); p = sys.argv[1]
f = os.path.join(HERE, 'fuel.json')
if not os.path.exists(f): print('기름값 파일 없음, 그대로'); sys.exit(0)
d = json.load(open(f, encoding='utf-8'))
s = open(p, encoding='utf-8').read()
m = re.search(r'^const FUEL = \{date: "([0-9-]*)".*\};$', s, re.M)
if not m: print('실패: 사이트의 FUEL 줄을 못 찾음'); sys.exit(1)
if d['date'] < m.group(1): print('기름값 파일이 사이트보다 오래됨, 그대로'); sys.exit(0)
sido = {k: round(v['B027']) for k, v in sorted(d['sido'].items()) if v.get('B027')}
line = f'const FUEL = {{date: "{d["date"]}", src: "{d["src"]}", nat: {round(d["nat"]["B027"])}, sido: {json.dumps(sido, ensure_ascii=False, separators=(",", ":"))}}};'
s2 = s[:m.start()] + line + s[m.end():]
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('기름값 반영', d['date'], '전국', round(d['nat']['B027']), '시도', len(sido))
