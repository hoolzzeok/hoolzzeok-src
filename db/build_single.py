#!/usr/bin/env python3
"""v278: 나눠 둔 사이트 첫 화면을 한 파일로 다시 합침 — Claude 안의 훌쩍(아티팩트)에 올릴 때 씀.
쓰는 법: python3 build_single.py [사이트 폴더] [결과 파일]"""
import os, re, sys
W = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/www.hoolzzeok.com'; O = sys.argv[2] if len(sys.argv) > 2 else '/tmp/hz_single/index.html'
s = open(f'{W}/index.html', encoding='utf-8').read()
late = []
for k in ('more', 'food'):
    m = re.search(rf' data-{k}="(app/[^"]+)"', s); late.append(m.group(1)); s = s.replace(m.group(0), '', 1)
s = re.sub(r' data-first="[^"]*"', '', s, count=1)   # 외국어 미리 그리기는 사이트 판만
rd = lambda p: open(f'{W}/{p}', encoding='utf-8').read().replace('src="/img/', 'src="img/').replace('"/img/', '"img/')
tags = re.findall(r'<script defer src="(app/[^"]+)"></script>\n', s); assert len(tags) == 3, tags
first = True
for t in tags:
    js = (''.join(rd(f) + '</script>\n<script>' for f in late) if first else '') + rd(t); first = False
    assert '</script' not in rd(t) and not any('</script' in rd(f) for f in late)
    s = s.replace(f'<script defer src="{t}"></script>\n', '<script>' + js + '</script>\n', 1)
assert 'src="app/' not in s
os.makedirs(os.path.dirname(O), exist_ok=True); open(O, 'w', encoding='utf-8').write(s); print(O, len(s.encode()))
