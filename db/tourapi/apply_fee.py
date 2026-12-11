#!/usr/bin/env python3
"""v241: out/spot_fee.json(관광공사 detailInfo2·usefee) → index.html SPOT_FEE {도착지: {명소: 어른 1명 입장료}}. 0 = 무료. 금액을 못 읽으면 넣지 않음"""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
SKIP = {'장태산자연휴양림', '다랭이마을', '선샤인랜드', '에버랜드', '국립아시아문화전당', '온양온천', '통닭거리'}
# 관광공사 값이 옛날 값인 곳(공식 발표로 고침): 대릉원 2023-05-04부터 무료(경북매일 2023-04-19, 아시아경제 2023-01-25). 안쪽 천마총은 따로 유료
ZERO = {'대릉원', '쇠소깍', '문경새재 도립공원', '헤이리 예술마을', '금산사', '국립현대미술관 청주', '이천도자예술마을 (예스파크)', '창동예술촌', '국립김해박물관'}
# 권이 여러 개인 곳은 기본권(딥 리서치 12/10 확인): 뮤지엄 산 기본권 23,000(관광공사 12/10, 브런치 2026-06-03)
FIX = {'뮤지엄 산': 23000}
def fee_of(v):
    sp = v['spot']
    if sp in FIX: return FIX[sp]
    if sp in SKIP: return None
    if sp in ZERO: return 0
    cut = lambda t: re.sub(r'\[[^\]]*(샤워|모노레일|짚|야영|숙박|캠핑|템플스테이|숲속의집|휴양관|수련장|회의시설|객실)[^\]]*\][^\[]*', ' ', t)   # 샤워장·모노레일 같은 부대시설 요금 칸은 뺌
    info = [[x[0], cut(x[1])] for x in v['info'] if not re.search(r'주차', x[0])]
    info = [x for x in info if x[1].strip() and not (re.search(r'샤워|모노레일|짚|야영|숙박|캠핑|템플스테이|숲속의집|휴양관|수련장|회의시설|객실', x[1]) and not re.search(r'입장|대인|어른|성인|일반', x[1]))]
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
# v242: 일정 후보 명소(fetch_fee_more.py, 240곳씩) 합침. 검색 결과 이름이 명소 이름과 맞을 때만 씀(다른 곳을 잘못 잡지 않게)
core = lambda t: re.sub(r'[\s·()\[\]/,.-]', '', re.sub(r'\([^)]*\)|\[[^\]]*\]', '', t or ''))
mp = os.path.join(HERE, 'out', 'fee_more.json'); nm = 0
if os.path.exists(mp):
    have = {(v['place'], v['spot']) for v in d.values()}
    for k, v in json.load(open(mp, encoding='utf-8')).items():
        if not v.get('cid') or (v['place'], v['spot']) in have: continue
        a, b = core(v['spot']), core(v['title'])
        if not a or not b or not (a in b or b in a): continue
        if re.search(r'캠핑|야영|글램핑', v['title']) or (str(v.get('ct')) in ('28', '32') and a != b): continue   # 이름 비슷한 캠핑장·레포츠 시설을 잘못 잡지 않게(얼음골 → 얼음골까투리오토캠핑장)
        d['m:' + k] = v; nm += 1
print('더 받은 곳 합침', nm)
out, n0, n1 = {}, 0, 0
for v in d.values():
    f = fee_of(v)
    if f is None: continue
    out.setdefault(v['place'], {})[v['spot']] = f
    n0 += f == 0; n1 += f > 0
# 일정에 나오는데 검색 이름이 달라 못 받은 곳: 관광공사 원문을 손으로 이음(딥 리서치 12/10)
# 4대 궁·종묘(국가유산청 현행 성인 요금, 2005년부터 그대로 — 연합뉴스·코리아헤럴드·코리아타임스 2026-08~10. 2027년 인상안은 미정)
for pl, sp, fee in [('yeosu', '여수해상케이블카', 17000), ('seoul', '경복궁', 3000), ('seoul', '창덕궁', 3000), ('seoul', '덕수궁', 1000), ('seoul', '창경궁', 1000), ('seoul', '종묘', 1000)]:   # contentid 1997202 이용요금 '왕복 대인 17,000원'
    out.setdefault(pl, {}).setdefault(sp, fee)
s = open(SITE, encoding='utf-8').read()
line = '/* v241: 명소 입장료(어른 1명, 개인). 한국관광공사 TourAPI detailInfo2·usefee, 2026-12-09~10 받음. 0 = 무료 */\nconst SPOT_FEE = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
if 'const SPOT_FEE = ' in s: s = re.sub(r'/\* v241: 명소 입장료[^\n]*\*/\nconst SPOT_FEE = .*?;\n', lambda m: line, s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', line + 'const CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('무료', n0, '유료', n1); print({k: v for k, v in out.items() if k in ('seoul', 'gangneung', 'busan', 'gyeongju', 'seogwipo', 'jeonju')})
