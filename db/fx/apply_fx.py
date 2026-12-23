#!/usr/bin/env python3
"""v170: fx.json 값을 사이트(index.html)의 `const FX = {...}` 와 `const FX_TWD = ...;` 줄에 넣음(멱등).
fx.json 의 날짜가 사이트 날짜보다 오래되면 손대지 않음."""
import os, re, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
p = sys.argv[1]
f = os.path.join(HERE, 'fx.json')
if not os.path.exists(f): print('환율 파일 없음, 그대로'); sys.exit(0)
fx = json.load(open(f, encoding='utf-8'))
need = ('usd', 'jpy100', 'cny', 'eur', 'twd', 'date')
if not all(fx.get(k) for k in need): print('환율 파일에 빈 값, 그대로'); sys.exit(0)
s = open(p, encoding='utf-8').read()
m = re.search(r'^const FX = \{usd: [0-9.]+, jpy100: [0-9.]+, cny: [0-9.]+, eur: [0-9.]+, date: "(\d{4}-\d\d-\d\d)", src: "[^"]*"\};', s, re.M)
if not m: print('실패: 사이트의 FX 줄을 못 찾음'); sys.exit(1)
if fx['date'] < m.group(1): print('환율 파일이 사이트보다 오래됨, 그대로'); sys.exit(0)
line = f'const FX = {{usd: {fx["usd"]}, jpy100: {fx["jpy100"]}, cny: {fx["cny"]}, eur: {fx["eur"]}, date: "{fx["date"]}", src: "서울외국환중개 매매기준율"}};'
s2 = s[:m.start()] + line + s[m.end():]
s2, n = re.subn(r'^const FX_TWD = [0-9.]+;', f'const FX_TWD = {fx["twd"]};', s2, count=1, flags=re.M)
if n != 1: print('실패: FX_TWD 줄을 못 찾음'); sys.exit(1)
if fx.get('hkd'):   # v272 홍콩달러(있을 때만)
    s2 = re.sub(r'^const FX_HKD = (?:[0-9.]+|null);', f'const FX_HKD = {fx["hkd"]};', s2, count=1, flags=re.M)
if s2 != s: open(p, 'w', encoding='utf-8').write(s2)
print('환율 반영', fx['date'], 'USD', fx['usd'], 'EUR', fx['eur'], '100JPY', fx['jpy100'], 'CNH', fx['cny'], 'TWD', fx['twd'], 'HKD', fx.get('hkd'))
