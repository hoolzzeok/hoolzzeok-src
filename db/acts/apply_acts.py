#!/usr/bin/env python3
"""v309 체험 자료 바로잡기 + 외국어 이름. site/index.html 의 ACTS 줄과 ACT_NM 줄을 고침(여러 번 돌려도 같은 결과).
 - 대표가(10번째 칸)는 '어른 한 사람 값'이어야 함. 배 한 척·그물 하나·단체 값이면 null + "grp"(합계에 넣지 않고 원래 요금 글만 보여 줌)
 - 숙박(글램핑·카라반) 값이거나, 한 사람 값인지 알 수 없는 것은 null
 - names.tsv: 한국어 이름(;로 여러 개) → 영·일·중"""
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); P = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/hoolzzeok_site/index.html'
s = open(P, encoding='utf-8').read(); L = s.split('\n')
a = next(i for i, l in enumerate(L) if l.startswith('const ACTS = [['))
z = next(i for i in range(a, len(L)) if L[i].rstrip().endswith(']];'))
rows = []
for i in range(a, z + 1):
    t = L[i].strip()
    if i == a: t = t[len('const ACTS = ['):]
    t = t[:-2] if i == z else t.rstrip(',')
    rows.append(json.loads(t))
K = {}
for r in rows: K.setdefault((r[0], r[3]), []).append(r)
def one(pl, nm):
    r = K.get((pl, nm)) or []
    if len(r) != 1: sys.exit(f'실패: {pl} {nm} {len(r)}줄')
    return r[0]
def put(r, price=False, text=None, flag=None, months=None, typ=None):
    while len(r) < 13: r.append(None)
    if price is not False: r[9] = price
    if text: r[4] = text
    if flag: r[12] = flag
    if months: r[11] = months
    if typ: r[2] = typ
GRP = [("boryeong", "선상낚시체험"), ("incheon", "건간망체험"), ("incheon", "건강망체험"), ("namhae", "독좌대 낚시"), ("namhae", "문어잡이통발체험(큰배)"), ("ansan", "맨손미꾸라지잡기"),
 ("jindo", "굴시식체험"), ("jindo", "생선회시식 및 어촌생활체험"), ("jindo", "해상투어"), ("geoje", "자망체험"), ("geoje", "정치망 체험"), ("uljin", "바다배낚시"), ("uljin", "어선승선체험"), ("uljin", "주신호"),
 ("changwon", "통발체험"), ("yangyang", "문어빵 만들기 체험"), ("yangyang", "물총보트 체험"), ("sokcho", "낚시체험"), ("sokcho", "바다줄다리기체험"), ("jangheung", "도자기체험"), ("seogwipo", "바다낚시"), ("seogwipo", "선상낚시 체험"),
 ("gangjin", "어선타기체험"), ("yeosu", "선상낚시 체험"), ("yeosu", "정치망 체험"), ("gangneung", "바다배낚시체험"), ("ulsan", "낚시체험"), ("ulsan", "어선승선체험"), ("ulsan", "우뭇가사리묵,미역떡,바다버거 만들기체험"),
 ("pohang", "고둥잡기체험"), ("pohang", "통발체험"), ("pohang", "후릿그물체험"), ("sinan", "후리질 체험")]
for k in GRP: put(one(*k), None, flag='grp')
# 숙박 값·회원 값·한 사람 값인지 알 수 없는 값
for k in [("goseong-gn", "아트앤체험캠프"), ("pocheon", "깊이울관광농원"), ("yeongcheon", "영천아우노펠리스"), ("yangju", "천보웰니스"), ("yesan", "피플앤독힐링캠프"), ("sangju", "상주보캠프존휴"), ("hanam", "숲에정원"),
          ("gijang", "지오클럽"), ("pohang", "아쿠아베이"), ("ulsan", "태화강 SUP"), ("seosan", "마을 투어 체험_예정")]: put(one(*k), None)
# 어린이 값·샤워비·범위의 큰 값이 들어가 있던 것 → 어른 한 사람이 내는 가장 낮은 값
FIX = {("seoul", "국립국악원 토요명품공연"): (20000,), ("inje", "엑스게임리조트 (내린천 번지점프 63m)"): (60000,), ("busan", "부산 송도해상케이블카"): (19000, "에어크루즈 왕복 19,000원 / 크리스탈 왕복 24,000원"),
 ("busan", "요트탈래 해운대 요트투어"): (15000,), ("gapyeong", "리버포인트 수상레저"): (30000,), ("busan", "해운대 블루라인파크 해변열차·스카이캡슐"): (8000,), ("anseong", "올드타임"): (6000,),
 ("seoul", "내맘대로폰케이스 홍대점"): (19000, "모루인형 만들기 19,000원 / 폰케이스 만들기 19,000원 (다른 체험은 가게에 문의)"), ("ulju", "와나스타"): (35000, "원데이클래스 35,000원 (맞춤형은 문의)"), ("sacheon", "요라파목장"): (20000,),
 ("yeongdeok", "영덕대게보존마을"): (10000, "수상자전거 10,000원 / 패들링·카약 10,000원 / 선상낚시 60,000원"), ("danyang", "만천하 알파인코스터"): (18000, "개인 18,000원 (20명 이상 단체 15,000원)"),
 ("goryeong", "고령 대가야카라반"): (25000, "승마체험 성인 25,000원 (카라반 숙박은 별도)"), ("sancheong", "경호강래프팅"): (35000, "래프팅 35,000원 (40명 이상 단체 25,000원)"),
 ("ansan", "A.T.V 체험-4륜 오토바이"): (15000,), ("tongyeong", "고동 잡기 체험"): (10000,), ("tongyeong", "골뱅이 잡기 체험"): (10000,), ("tongyeong", "돌게 잡기 체험"): (10000,), ("tongyeong", "돌문어 잡기 체험"): (10000,),
 ("seosan", "바지락캐기 체험"): (10000,), ("hadong", "갯벌체험"): (5000,), ("hadong", "조개캐기체험"): (5000,), ("gyeongju", "스노쿨링"): (12000,), ("gyeongju", "풍덩"): (5000,), ("gunsan", "바지락캐기 체험"): (5000,),
 ("samcheok", "투명카누체험"): (11000,), ("pohang", "투명카누체험"): (10000,), ("geoje", "좌대낚시"): (30000,),
 ("seongju", "청담1942"): (10000, "티백 차 만들기 10,000원 / 수제 청·곤약 젤리·비니거 만들기 각 20,000원"), ("ulsan", "레이홉"): (45000, "1인 클래스 45,000~150,000원 / 커플·우정·키즈 클래스 35,000~45,000원"),
 ("changnyeong", "산토끼 노래동산"): (2000, "일반 2,000원 / 청소년·군인 1,500원 / 어린이 1,000원"), ("hoengseong", "횡성스포랜드"): (15000, "페인트볼 사격 15,000원 / 권총 사격 20,000원 / 클레이 사격 30,000원")}
for k, v in FIX.items(): put(one(*k), v[0], v[1] if len(v) > 1 else None)
# 래프팅 철: 동강 5~10월 성수기(관광공사 글), 한탄강은 10월에 끝나고 겨울엔 물윗길(서울신문 2025-03-14) → 4~10월로 넉넉히
for k in [("inje", "내린천 래프팅"), ("inje", "곰레포츠 내린천 래프팅/ATV"), ("cheorwon", "한탄강 래프팅 (당일 패키지)"), ("yeongwol", "태용래프팅 동강"), ("sancheong", "경호강래프팅")]: put(one(*k), months=[4, 5, 6, 7, 8, 9, 10])
# 종류가 잘못 붙은 것
for k, t in {("ansan", "A.T.V 체험-4륜 오토바이"): "레포츠", ("jangheung", "도자기체험"): "공예체험", ("gyeongju", "아라나비"): "짚라인", ("uljin", "조개캔들,액자만들기"): "공예체험", ("gangneung", "성게관찰 및 시식 체험"): "생태학습",
             ("yeosu", "동고지 일출 체험"): "기타체험", ("yeosu", "무인도 체험"): "기타체험", ("yeongdeok", "맨손잡이체험"): "어업체험", ("ulsan", "어선승선체험"): "어업체험"}.items(): put(one(*k), typ=t)
one("busan", "부산 송도해상케이블카")[6] = "2026년 4월 15일부터 오른 요금"
for r in rows:   # 글 앞의 군더더기 줄표
    if isinstance(r[4], str): r[4] = re.sub(r'^- ', '', r[4]).strip()
out = []
for i, r in enumerate(rows):
    while r and r[-1] is None and len(r) > 10: r.pop()
    t = json.dumps(r, ensure_ascii=False)
    out.append(('const ACTS = [' if i == 0 else '  ') + t + (']' + ';' if i == len(rows) - 1 else ','))
L[a:z + 1] = out
nm = {}
for l in open(os.path.join(H, 'names.tsv'), encoding='utf-8'):
    c = l.rstrip('\n').split('\t')
    if len(c) == 4:
        for k in c[0].split(';'): nm[k] = c[1:]
have = {r[3] for r in rows}
bad = [k for k in nm if k not in have] + [r[3] for r in rows if r[9] is not None and r[3] not in nm]
if bad: sys.exit('실패: 이름 표와 안 맞음 ' + ', '.join(bad))
line = 'const ACT_NM = ' + json.dumps(nm, ensure_ascii=False, separators=(',', ':')) + ';'
j = next((i for i, l in enumerate(L) if l.startswith('const ACT_NM = ')), None)
if j is None: L.insert(a + len(out), line)
else: L[j] = line
open(P, 'w', encoding='utf-8').write('\n'.join(L))
print(f'체험 {len(rows)} · 값 있음 {sum(r[9] is not None for r in rows)} · 배·단체 {sum(len(r) > 12 and r[12] == "grp" for r in rows)} · 이름 {len(nm)}')
