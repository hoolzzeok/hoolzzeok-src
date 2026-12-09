#!/usr/bin/env python3
"""v241: out/spot_fee.json(관광공사 detailInfo2·usefee) → index.html SPOT_FEE {도착지: {명소: 어른 1명 입장료}}. 0 = 무료. 금액을 못 읽으면 넣지 않음"""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
SKIP = {'장태산자연휴양림', '다랭이마을', '선샤인랜드', '에버랜드', '국립아시아문화전당', '온양온천', '통닭거리'}
# 관광공사 값이 옛날 값인 곳(공식 발표로 고침): 대릉원 2023-05-04부터 무료(경북매일 2023-04-19, 아시아경제 2023-01-25). 안쪽 천마총은 따로 유료
ZERO = {'대릉원', '쇠소깍', '문경새재 도립공원', '헤이리 예술마을', '금산사', '국립현대미술관 청주', '이천도자예술마을 (예스파크)', '창동예술촌', '국립김해박물관'}
def fee_of(v):
    sp = v['spot']
    if sp in SKIP: return None
    if sp in ZERO: return 0
    cut = lambda t: re.sub(r'\[[^\]]*(샤워|모노레일|짚|야영|숙박)[^\]]*\][^\[]*', ' ', t)   # 샤워장·모노레일 같은 부대시설 요금 칸은 뺌
    info = [[x[0], cut(x[1])] for x in v['info'] if not re.search(r'주차', x[0])]
    info = [x for x in info if x[1].strip() and not (re.search(r'샤워|모노레일|짚|야영|숙박', x[1]) and not re.search(r'입장|대인|어른|성인|일반', x[1]))]
    pri = [x for x in info if re.search(r'입장', re.sub(r'\s', '', x[0]))]
    rows = [x[1] for x in (pri or info)] or ([v['fee']] if v['fee'] else [])
    t = re.sub(r'<[^>]+>', ' ', ' / '.join(rows)); t = re.sub(r'\s+', ' ', t).strip()
    if not t: return None
    if re.match(r'^(무료|입장료 없음)', t) and not re.search(r'[0-9,]{3,}\s*원', t.split('/')[0]): return 0
    m = re.search(r'(대인|어른|성인|일반|입장료)(?:\s*\([^)]*\))?[^0-9\[\]]{0,25}?([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,6})\s*원', t)
    if m: return int(m.group(2).replace(',', ''))
    m = re.search(r'성인\s*[:：]\s*([0-9,]+)', t)
    if m: return int(m.group(1).replace(',', ''))
    if '상이' in t: return None
    m = re.match(r'^[^0-9]{0,12}([0-9]{1,3}(?:,[0-9]{3})+)\s*원?', t)
    if m: return int(m.group(1).replace(',', ''))
    return None
d = json.load(open(os.path.join(HERE, 'out', 'spot_fee.json'), encoding='utf-8'))
out, n0, n1 = {}, 0, 0
for v in d.values():
    f = fee_of(v)
    if f is None: continue
    out.setdefault(v['place'], {})[v['spot']] = f
    n0 += f == 0; n1 += f > 0
s = open(SITE, encoding='utf-8').read()
line = '/* v241: 명소 입장료(어른 1명, 개인). 한국관광공사 TourAPI detailInfo2·usefee, 2026-12-09 받음. 0 = 무료 */\nconst SPOT_FEE = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
if 'const SPOT_FEE = ' in s: s = re.sub(r'/\* v241: 명소 입장료[^\n]*\*/\nconst SPOT_FEE = .*?;\n', lambda m: line, s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', line + 'const CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('무료', n0, '유료', n1); print({k: v for k, v in out.items() if k in ('seoul', 'gangneung', 'busan', 'gyeongju', 'seogwipo', 'jeonju')})
