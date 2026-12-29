#!/usr/bin/env python3
"""v296: 문을 닫은 드래곤힐스파를 스파렉스 동대문으로 바꿈(서울 '박물관과 찜질방' 코스).
드래곤힐스파: 2021년부터 휴업, 건물 1층은 식당가로 바뀜(다음 뉴스·나무위키·안내 누리집, 2026-12-29 확인).
스파렉스 동대문: 굿모닝시티 지하 3층(장충단로 247), 24시간, 어른 주간 15,000·야간 18,000(creatrip 2026-12, unniesays 2026-12, namanecard 2026-12-23). 좌표는 근사값(approx).
사이트의 COURSES는 손질한 값(사진 주소·밥집)이 있어 그 정거장만 바꿈. 다시 돌려도 같음."""
import json, re, os, sys, math
D = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(D, '..', '..', 'site', 'index.html')
OLD, NEW = '드래곤힐스파', '스파렉스 동대문'
rd = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
def wr(f, o, raw): json.dump(o, open(os.path.join(D, f), 'w', encoding='utf-8'), ensure_ascii=False, **raw)
def style(f):
    t = open(os.path.join(D, f), encoding='utf-8').read(400)
    return {'indent': 1} if t[1:3] == '\n ' and t[3] != ' ' else {'indent': 2} if t[1:4] == '\n  ' else {'indent': 0} if t[1] == '\n' else {}
c, s, n = rd('course_def.json'), rd('spots.json'), rd('names_i18n_ok.json')
st = {f: style(f) for f in ('course_def.json', 'spots.json', 'names_i18n_ok.json')}
EN, JA, ZH, ZT = 'Sparex Dongdaemun (jjimjilbang)', 'スパレックス東大門（チムジルバン）', 'SPAREX东大门汗蒸幕', 'SPAREX東大門汗蒸幕'
for d in (c['names'], c['facts'], n): d.pop(OLD, None)
c['names'][NEW] = [EN]; c['facts'][NEW] = {'h': '24시간, 연중무휴', 'spa': 1}; n[NEW] = [JA, ZH, ZT]
s.pop('seoul|' + OLD, None)
s['seoul|' + NEW] = {'place': 'seoul', 'want': NEW, 'cid': 'approx-sparex', 'ct': '28', 'title': NEW, 'addr': '서울특별시 중구 장충단로 247 굿모닝시티 지하 3층', 'lat': 37.5668, 'lon': 127.0074, 'img': '', 'cpy': '', 'overview': ''}
sp = next(x for x in c['courses']['seoul'] if x['id'] == 'spa')
sp['d'] = {'ko': '용산에서 박물관을 보고 저녁엔 동대문 24시간 찜질방에서 쉬어요', 'en': 'Museums in Yongsan, then unwind at a 24-hour Korean spa in Dongdaemun', 'ja': '龍山で博物館を見て、夜は東大門の24時間チムジルバンでのんびり', 'zh': '在龙山逛博物馆，晚上去东大门的24小时汗蒸幕放松'}
for x in sp['stops']:
    if x[1] == OLD: x[1] = NEW
    if x[0] == 'meal' and x[1] == 'dinner': x[3] = '을지로|광희동|신당동'
wr('course_def.json', c, st['course_def.json']); wr('spots.json', s, st['spots.json']); wr('names_i18n_ok.json', n, st['names_i18n_ok.json'])
# 사이트의 정거장 하나 + 이동 + 끝나는 시각
km = lambda a, b: 2 * 6371 * math.asin(math.sqrt(math.sin(math.radians(b[0] - a[0]) / 2) ** 2 + math.cos(math.radians(a[0])) * math.cos(math.radians(b[0])) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2))
up5 = lambda m: int(math.ceil(m / 5.0) * 5); hm = lambda t: int(t[:2]) * 60 + int(t[3:]); fmt = lambda m: f'{m // 60:02d}:{m % 60:02d}'
a, b = s['seoul|전쟁기념관'], s['seoul|' + NEW]; road = km((a['lat'], a['lon']), (b['lat'], b['lon'])) * 1.35
leg = {'m': 'taxi', 'min': up5(road / (20 if road < 5 else 35) * 60 + 5), 'km': round(road, 1), 'fare': int(round(4800 + max(0, road - 1.6) * 1000 / 131 * 100, -2))}
h = open(SITE, encoding='utf-8').read(); m = re.search(r'const COURSES = (\{.*?\});\n', h, re.S); C = json.loads(m.group(1))
q = next(x for x in C['seoul'] if x['id'] == 'spa'); i = next(k for k, x in enumerate(q['stops']) if x.get('ko') in (OLD, NEW)); z = q['stops'][i]; pv = q['stops'][i - 1]
z.update({'ko': NEW, 'en': EN, 'ja': JA, 'zh': ZH, 'zt': ZT, 'addr': b['addr'], 'leg': leg}); q['d'] = sp['d']
t = hm(pv['at']) + pv['stay'] + leg['min']; z['at'] = fmt(t); t += z['stay']
for x in q['stops'][i + 1:]: x['at'] = fmt(t + (x['leg'] or {}).get('min', 0)); t = hm(x['at']) + x['stay']; x['area'] = '을지로6가'
q['end'] = fmt(t); q['taxi'] = sum((x.get('leg') or {}).get('fare', 0) for x in q['stops'])
h = h[:m.start(1)] + json.dumps(C, ensure_ascii=False, separators=(',', ':')) + h[m.end(1):]
open(SITE, 'w', encoding='utf-8').write(h)
print(leg, [(x.get('ko') or x['slot'], x['at']) for x in q['stops']], q['end'], q['taxi'])
