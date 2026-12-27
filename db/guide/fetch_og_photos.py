"""v284 한국어 구간별 경비 쪽(/gyeongbi/)의 공유 그림에 넣는 도착지 사진. 관광공사 사진 가운데 공공누리 1유형만(변경 가능, 출처 표시).
사용: python3 guide/fetch_og_photos.py   (손으로 돌림. 결과 guide/og_photo/<도착지>.jpg, 높이 630)  쓰는 곳: build_og.js
평창·군산은 1유형 사진이 없어 사진 없이 예전 모양 그대로"""
import json, os, io, urllib.request
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); DB = os.path.dirname(D); OUT = os.path.join(D, 'og_photo'); os.makedirs(OUT, exist_ok=True)
PICK = {'andong': '병산서원', 'chuncheon': '소양강 스카이워크', 'damyang': '담양 소쇄원', 'danyang': '도담삼봉', 'geoje': '바람의 언덕', 'mokpo': '유달산', 'namhae': '상주은모래비치', 'pohang': '영일대해수욕장', 'samcheok': '삼척해상케이블카', 'suncheon': '순천만습지', 'tongyeong': '한산도 제승당', 'yangyang': '낙산사'}
PH = {'seoul': 'seoul|창덕궁', 'busan': 'busan|해운대블루라인파크', 'jeju': 'jeju|협재해수욕장', 'seogwipo': 'jeju|성산일출봉', 'gyeongju': 'gyeongju|동궁과 월지', 'jeonju': 'jeonju|경기전', 'gangneung': 'gangneung|경포대', 'sokcho': 'sokcho|영금정', 'yeosu': 'yeosu|향일암'}
src = {k: v['src'] for k, v in ((k, json.load(open(os.path.join(D, 'photos.json'), encoding='utf8'))[p]) for k, p in PH.items())}
for x in json.load(open(os.path.join(DB, 'tourapi', 'out', 'spots_matched.json'), encoding='utf8')):
    m = x.get('match') or {}
    if PICK.get(x['place']) == x['spot'] and m.get('cpyrhtDivCd') == 'Type1': src[x['place']] = m['firstimage']
for x in json.load(open(os.path.join(DB, 'pull', 'hub78_detail.json'), encoding='utf8'))['places']:
    if x.get('region') in PICK and PICK[x['region']] == x.get('title') and (x.get('photo') or {}).get('cpyrhtDivCd') == 'Type1': src.setdefault(x['region'], x['photo']['url'])
miss = [k for k in {**PICK, **PH} if k not in src]; assert not miss, miss
for k, u in sorted(src.items()):
    b = urllib.request.urlopen(urllib.request.Request(u.replace('http://', 'https://').replace('_image3_1', '_image2_1'), headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
    im = Image.open(io.BytesIO(b)).convert('RGB'); im = im.resize((round(im.width * 630 / im.height), 630), Image.LANCZOS); im.save(os.path.join(OUT, k + '.jpg'), quality=80); print(k, im.size, u)
