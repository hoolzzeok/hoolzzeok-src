"""v283 외국어 안내 쪽(일정·도시 경비)에 넣는 사진. 한국관광공사 TourAPI 사진 가운데 공공누리 1유형(출처표시)만.
사용: python3 guide/fetch_photos.py   (손으로 돌림. 빌드에서는 안 돌림 — 결과는 site/img/g/*.webp 와 guide/photos.json 에 저장)
- 원본: courses/spots.json, tourapi/out/spots_matched.json 의 사진 주소. 3유형(변경금지)·표기 없음은 쓰지 않음
- 워터마크는 자르지 않음(원본 비율 그대로 크기만 줄임)
- SKIP: 사람 얼굴이 크게 보이거나 어두워서 뺀 것(2026-12-27 눈으로 확인)"""
import json, os, io, hashlib, urllib.request
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); DB = os.path.dirname(D); OUT = os.path.join(DB, '..', 'site', 'img', 'g'); os.makedirs(OUT, exist_ok=True)
SKIP = {'busan|동래온천 노천족욕탕', 'seoul|통인시장'}
CITY = ('busan', 'seoul', 'jeju', 'suwon', 'gyeongju', 'jeonju', 'gangneung')
src = {}
for k, m in json.load(open(os.path.join(DB, 'courses', 'spots.json'), encoding='utf8')).items():
    if m and k.split('|')[0] in CITY and m.get('cpy') == 'Type1' and m.get('img'): src[k] = (m['img'], m['cid'])
for x in json.load(open(os.path.join(DB, 'tourapi', 'out', 'spots_matched.json'), encoding='utf8')):
    t = x.get('match') or {}
    if x['place'] in ('sokcho', 'yeosu') and t.get('cpyrhtDivCd') == 'Type1' and t.get('firstimage'): src[f"{x['place']}|{x['spot']}"] = (t['firstimage'], t['contentid'])
# v285 당일치기 안내(build_daytrips.js)에만 쓰는 사진. 외국인 결과 화면(G_PH)에는 넣지 않음. 남이섬(3유형)·DMZ(표기 없음)는 못 씀
EXTRA = {'incheon|월미도': 'incheon|월미도', 'chuncheon|소양강 스카이워크': 'chuncheon|소양강 스카이워크', 'ulsan|대왕암공원': 'ulsan|대왕암공원', 'tongyeong|한산도 제승당': 'tongyeong|한산도 제승당', 'pohang|스페이스워크': 'pohang|스페이스워크', 'daegu|수성못': 'daegu|수성못',
    'gumi|금오산 도립공원': 'gumi|금오산 도립공원', 'icheon|이천도자예술마을 (예스파크)': 'icheon|이천도자예술마을 (예스파크)'}   # 아래 둘은 v287 벚꽃 쪽(실제 벚꽃이 찍힌 사진)
for x in json.load(open(os.path.join(DB, 'tourapi', 'out', 'spots_matched.json'), encoding='utf8')):
    t = x.get('match') or {}; k = EXTRA.get(f"{x['place']}|{x['spot']}")
    if k and t.get('cpyrhtDivCd') == 'Type1' and t.get('firstimage'): src[k] = (t['firstimage'], t['contentid'])
old = json.load(open(os.path.join(D, 'photos.json'), encoding='utf8')) if os.path.exists(os.path.join(D, 'photos.json')) else {}
res = {}
for k, (u, cid) in sorted(src.items()):
    if k in SKIP: continue
    if k in old and all(os.path.exists(os.path.join(DB, '..', 'site', old[k][f])) for f in ('f800', 'f400')): res[k] = old[k]; continue   # 이미 받은 것은 그대로
    best = None
    for v in dict.fromkeys([u.replace('http://', 'https://').replace('_image3_1', '_image2_1'), u.replace('http://', 'https://')]):
        try:
            b = urllib.request.urlopen(urllib.request.Request(v, headers={'User-Agent': 'Mozilla/5.0'}), timeout=25).read(); im = Image.open(io.BytesIO(b)); im.load()
            if not best or im.width > best[0].width: best = (im.convert('RGB'), v)
        except Exception: pass
    if not best or best[0].width < 700: print('뺌', k); continue
    im, v = best; r = {'src': v, 'cid': cid}
    for w, q in ((800, 68), (400, 66)):
        t = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); bio = io.BytesIO(); t.save(bio, 'WEBP', quality=q, method=6); data = bio.getvalue()
        n = hashlib.sha1(data).hexdigest()[:10] + '.webp'; open(os.path.join(OUT, n), 'wb').write(data); r[f'f{w}'] = 'img/g/' + n; r[f'h{w}'] = t.height
    res[k] = r
json.dump(res, open(os.path.join(D, 'photos.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
keep = {os.path.basename(r[f]) for r in res.values() for f in ('f800', 'f400')}
for n in os.listdir(OUT):
    if n not in keep: os.remove(os.path.join(OUT, n))
# 외국인 일정 결과 화면에서도 씀: site/index.html 의 G_PH 줄(400px 것만)
p = os.path.join(DB, '..', 'site', 'index.html'); h = open(p, encoding='utf8').read(); i = h.find('const G_PH = ')
if i > 0:
    j = h.index('\n', i); line = 'const G_PH = ' + json.dumps({k: r['f400'][6:-5] for k, r in res.items() if k not in EXTRA.values()}, ensure_ascii=False, separators=(',', ':')) + ';   // v283 일정 사진(guide/fetch_photos.py, 관광공사 공공누리 1유형)'
    open(p, 'w', encoding='utf8').write(h[:i] + line + h[j:])
print('사진', len(res), '장', round(sum(os.path.getsize(os.path.join(OUT, n)) for n in keep) / 1e6, 1), 'MB')
