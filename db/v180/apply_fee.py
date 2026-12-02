"""v180: fee180.json(관광공사 반복정보·개요의 요금 글) → ACTS의 관광공사 체험(kto) 가격 채움.
   python3 apply_fee.py <fee180.json>
   - 성인·대인·어른·일반 뒤 금액을 먼저, 없으면 1,000원 이상 금액 가운데 가장 작은 값. 금액 없이 '무료'면 0
   - 300,000원 넘는 값(단체·연회원 등)은 버림"""
import json, re, sys, os, html
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
fee = json.load(open(sys.argv[1], encoding='utf-8'))['fee']
src = json.load(open(os.path.join(HERE, '..', 'v171', 'v171.json'), encoding='utf-8'))
cl = lambda t, n: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html.unescape(re.sub(r'<br\s*/?>', ' ', str(t or ''), flags=re.I)))).strip()[:n]
title = {}
for pid, lst in src['exp'].items():
    for x in lst: title[str(x['cid'])] = (pid, cl(x['title'], 40))
AMT = r'(\d{1,3}(?:,\d{3})+|\d{4,6})\s*원'
def parse(rows):
    txt = ' / '.join(cl(t, 400) for n, t in rows)
    if not txt: return None
    m = re.search(r'(성인|대인|어른|일반|1인)[^0-9]{0,12}' + AMT, txt)
    vals = [int(v.replace(',', '')) for v in re.findall(AMT, txt)]
    vals = [v for v in vals if 1000 <= v <= 300000]
    if m and 1000 <= int(m.group(2).replace(',', '')) <= 300000: v = int(m.group(2).replace(',', ''))
    elif vals: v = min(vals)
    elif re.search(r'무료', txt) and not re.search(r'\d\s*원', txt): v = 0
    else: return None
    short = cl(txt, 70)
    return v, short
s = open(SITE, encoding='utf-8').read()
i = s.index('const ACTS = '); j = s.index('];', i) + 2
acts = json.loads(s[i + 13:j - 1])
idx = {(a[0], a[3]): a for a in acts if len(a) > 10 and a[10] == 'kto'}
got = miss = 0
for cid, rows in fee.items():
    if cid not in title or not rows: continue
    a = idx.get(title[cid])
    if not a: miss += 1; continue
    r = parse(rows)
    if not r: continue
    a[9], a[4] = r[0], r[1]; got += 1
s = s[:i] + 'const ACTS = ' + json.dumps(acts, ensure_ascii=False).replace('], [', '],\n  [') + ';' + s[j:]
open(SITE, 'w', encoding='utf-8').write(s)
print('요금 글 있는 곳', sum(1 for v in fee.values() if v), '가격 채움', got, '체험 목록에 없음(걸러진 것)', miss, '전체 가격 있음', sum(1 for a in acts if a[9] is not None), '/', len(acts))
