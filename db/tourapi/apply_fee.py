#!/usr/bin/env python3
"""v241: out/spot_fee.json(관광공사 detailInfo2·usefee) → index.html SPOT_FEE {도착지: {명소: 어른 1명 입장료}}. 0 = 무료. 금액을 못 읽으면 넣지 않음"""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
SKIP = {'장태산자연휴양림', '다랭이마을', '선샤인랜드', '에버랜드', '국립아시아문화전당', '온양온천', '통닭거리'}
# 관광공사 값이 옛날 값인 곳(공식 발표로 고침): 대릉원 2023-05-04부터 무료(경북매일 2023-04-19, 아시아경제 2023-01-25). 안쪽 천마총은 따로 유료
ZERO = {'대릉원', '쇠소깍', '문경새재 도립공원', '헤이리 예술마을', '금산사', '국립현대미술관 청주', '이천도자예술마을 (예스파크)', '창동예술촌', '국립김해박물관'}
# 권이 여러 개인 곳은 기본권(딥 리서치 12/10 확인): 뮤지엄 산 기본권 23,000(관광공사 12/10, 브런치 2026-06-03)
# v296: 원문은 있는데 꼴이 달라 못 읽던 곳. 알파카월드 입장권 18,000 / 홍성스카이타워 3,000 / 봉천사 평소 무료(축제 기간만 12,000)
FIX = {'뮤지엄 산': 23000, '알파카월드': 18000, '홍성스카이타워': 3000, '봉천사': 0}
def fee_of(v):
    sp = v['spot']
    if sp in FIX: return FIX[sp]
    if sp in SKIP: return None
    if sp in ZERO: return 0
    cut = lambda t: re.sub(r'\[[^\]]*(샤워|모노레일|짚|야영|숙박|캠핑|템플스테이|숲속의집|휴양관|수련장|회의시설|객실)[^\]]*\][^\[]*', ' ', t)   # 샤워장·모노레일 같은 부대시설 요금 칸은 뺌
    info = [[x[0], cut(x[1])] for x in v['info'] if not re.search(r'주차', x[0])]
    info = [x for x in info if x[1].strip() and not ('입장' not in re.sub(r'\s', '', x[0]) and re.search(r'샤워|모노레일|짚|야영|숙박|캠핑|템플스테이|숲속의집|휴양관|수련장|회의시설|객실', x[1]) and not re.search(r'입장|대인|어른|성인|일반', x[1]))]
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
        if not a or not b or not (a in b or b in a or a in re.sub(r'[\s·]', '', v['title'])): continue   # v296: 괄호 안 이름도(장흥조각공원(양주시립장욱진미술관))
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
# v296: 테마 코스(외국인 일정)에 나오는데 표에 없던 곳. 2026-12-29에 출처 2곳 이상 확인(동궁과 월지처럼 이미 있는 값은 그대로)
#  무료: DDP(전시는 따로)·국립중앙박물관(공식 관람 안내; 2027년 중 유료로 바꿀 계획, 날짜·금액 미정)·전쟁기념관(공식 누리집 12/15 확인 글)·서울숲·별마당도서관·봉은사(서울 무료 명소 안내 여러 곳)·
#        해동용궁사(관광공사 원문)·동백섬·복천박물관(부산시 보도자료 2026-09)·동래읍성 역사관(관광공사 영문)·동래온천 노천족욕탕(관광공사)·오설록·불국사/석굴암·월정교(관광공사)·전동성당·오목대·경포대
#  유료: 해운대 해변열차 1회 10,000(미포·송정 출발, 2026-05-01부터) / 센텀 스파랜드 26,000 / 허심청 평일 15,000(주말·공휴일 18,000은 feeAdj) / 스파렉스 동대문 주간 15,000 /
#        성산일출봉 5,000·천지연폭포 2,000·카멜리아힐 12,000(서귀포 표와 같은 값)·대포주상절리 2,000
#  N서울타워: 광장은 무료, 전망대 29,000은 따로(site의 FEE_NOTE가 알려 줌)
MORE = {'seoul': {'동대문디자인플라자': 0, '남산서울타워': 0, 'N서울타워 (남산)': 0, '국립중앙박물관': 0, '전쟁기념관': 0, '스파렉스 동대문': 15000, '서울숲': 0, '별마당도서관': 0, '봉은사': 0, '길상사': 0, '팔각정북악스카이': 0},
        'busan': {'해동용궁사': 0, '해운대블루라인파크': 10000, '동백섬': 0, '센텀 스파랜드': 26000, '복천박물관': 0, '동래읍성 역사관': 0, '동래온천 노천족욕탕': 0, '허심청': 15000},
        'jeju': {'성산일출봉': 5000, '오설록티뮤지엄': 0, '카멜리아힐': 12000, '주상절리대': 2000, '천지연폭포': 2000, '만장굴': 4000, '비자림': 3000},
        'seogwipo': {'오설록티뮤지엄': 0}, 'gyeongju': {'불국사': 0, '석굴암': 0, '월정교': 0}, 'jeonju': {'전동성당': 0, '오목대': 0}, 'gangneung': {'경포대': 0},
        # 국내 일정에서 값이 큰 곳(2026-12-29, 출처 2곳 이상): 삼악산 호수케이블카 일반 왕복 24,000(공식 요금표) / 발왕산 케이블카 27,000(2026-07-01부터) / 합천영상테마파크 5,000 / 순천드라마촬영장 3,000 /
        # 레일바이크는 한 대 값을 사람 수로 나눔(feeAdj): 삼척 2인승 25,000(공식) / 의왕 평일 28,000·주말 30,000
        'chuncheon': {'춘천삼악산호수케이블카': 24000}, 'pyeongchang': {'발왕산케이블카': 27000}, 'hapcheon': {'합천영상테마파크': 5000}, 'suncheon': {'순천오픈세트장': 3000},
        'samcheok': {'삼척해양레일바이크': 12500}, 'uiwang': {'의왕레일바이크': 14000, '왕송호수 (레일바이크)': 0},
        # v297(2026-12-30): 목포해상케이블카 일반 왕복 24,000·사천바다케이블카 18,000(둘 다 공식 요금표 + 안내 1곳 이상), 롯데월드 어드벤처 부산 1일권 49,000(공식 요금표 확인 글·예매처)
        'mokpo': {'목포해상케이블카': 24000}, 'sacheon': {'사천바다케이블카': 18000}, 'gijang': {'롯데월드 어드벤처 부산': 49000},
        # v298(2026-12-30): 명소마다 안내 2곳 이상에서 같은 금액(공식 안내가 있으면 그 금액). 달·사람 수에 따라 달라지는 곳은 site/index.html feeAdj
        # 에버랜드 1일권 정가 71,000(4·5·10월)/65,000(6·9·11월)/55,000(그 밖) · 대전오월드 입장권 17,000(12~2월 10,000) · 무릉별유천지 4,000(6~9월 6,000) · 정선레일바이크 한 대 30,000(2인승)/40,000(4인승)
        'yongin': {'에버랜드': 55000}, 'daejeon': {'대전오월드': 17000}, 'donghae': {'무릉별유천지': 4000},
        'jeongseon': {'정선가리왕산케이블카': 15000, '병방치스카이워크': 2000, '정선레일바이크': 15000}, 'danyang': {'만천하스카이워크': 4000, '도담삼봉': 0},
        'sunchang': {'채계산출렁다리': 0}, 'cheongyang': {'천장호출렁다리': 0, '칠갑타워&스카이워크': 7000}, 'yesan': {'예당호출렁다리': 0},
        'sinan': {'퍼플섬': 5000}, 'tongyeong': {'스카이라인루지/통영': 33000}, 'geoje': {'거제정글돔': 5000},
        'jeongeup': {'내장산케이블카': 11000}, 'muju': {'무주덕유산리조트곤돌라': 27000}, 'jecheon': {'제천옥순봉출렁다리': 3000, '청풍문화재단지': 3000},
        'chungju': {'활옥동굴': 10000}, 'imsil': {'옥정호출렁다리': 4000}, 'gapyeong': {'에델바이스스위스테마파크': 8000}, 'ulju': {'언양자수정동굴나라': 8000},
        'yeongwol': {'고씨동굴': 4000}, 'yeoju': {'세종대왕릉 (영릉)': 500}, 'gwacheon': {'서울동물원': 5000}}
for pl, m in MORE.items():
    for sp, fee in m.items(): out.setdefault(pl, {}).setdefault(sp, fee)
s = open(SITE, encoding='utf-8').read()
line = '/* v241: 명소 입장료(어른 1명, 개인). 한국관광공사 TourAPI detailInfo2·usefee, 2026-12-09~10 받음. 0 = 무료 */\nconst SPOT_FEE = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
if 'const SPOT_FEE = ' in s: s = re.sub(r'/\* v241: 명소 입장료[^\n]*\*/\nconst SPOT_FEE = .*?;\n', lambda m: line, s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', line + 'const CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('무료', n0, '유료', n1); print({k: v for k, v in out.items() if k in ('seoul', 'gangneung', 'busan', 'gyeongju', 'seogwipo', 'jeonju')})
