#!/usr/bin/env python3
"""v306: 지역끼리 실제 도로 거리·막히지 않을 때 시간·유료도로 길이(road_raw.json).
- 자료: 오픈스트리트맵 도로망(© OpenStreetMap 기여자, ODbL 1.0), Geofabrik의 South Korea 추출본. 길 찾기: OSRM(자동차, 가장 빠른 길, 배 타는 길 제외)
- .github/workflows/roadnet.yml 안에서만 돎(127.0.0.1:5000에 OSRM이 떠 있어야 함). 도로는 자주 안 바뀌어 손으로 돌리거나 석 달에 한 번
- road_raw.json: {"asof": 지도 날짜, "ids": [...], "km": [...], "min": [...], "toll": [...], "snap": {id: m}}  배열은 i<j 차례(0-1, 0-2, …), km는 0.1km, min은 분, toll은 유료도로 km"""
import json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); B = 'http://127.0.0.1:5000'
P = json.load(open(os.path.join(H, 'pts.json'), encoding='utf-8'))
def get(u):
    with urllib.request.urlopen(B + u, timeout=60) as r: return json.loads(r.read())
def hav(a, b):
    r = math.pi / 180; h = math.sin((b[1] - a[1]) * r / 2) ** 2 + math.cos(a[1] * r) * math.cos(b[1] * r) * math.sin((b[0] - a[0]) * r / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))
snap = {x[0]: round(get(f'/nearest/v1/driving/{x[3]},{x[2]}')['waypoints'][0]['distance']) for x in P}
def one(ij):
    a, b = P[ij[0]], P[ij[1]]; res = []
    for s, t in ((a, b), (b, a)):   # 가는 길·오는 길(일방통행·나들목 때문에 조금 다름) 가운데 짧은 쪽이 아니라 평균
        j = get(f'/route/v1/driving/{s[3]},{s[2]};{t[3]},{t[2]}?steps=true&overview=false&exclude=ferry'); r = j['routes'][0]; tk = 0
        X = [x for st in r['legs'][0]['steps'] for x in st['intersections']]
        for u, v in zip(X, X[1:]):
            if 'toll' in (u.get('classes') or []): tk += hav(u['location'], v['location'])
        res.append((r['distance'] / 1000, r['duration'] / 60, tk))
    return [round(sum(x[k] for x in res) / 2, 1) for k in range(3)]
IJ = [(i, j) for i in range(len(P)) for j in range(i + 1, len(P))]
with ThreadPoolExecutor(8) as ex: R = list(ex.map(one, IJ))
json.dump({'asof': os.environ.get('PBF_DATE', ''), 'ids': [x[0] for x in P], 'km': [r[0] for r in R], 'min': [round(r[1]) for r in R], 'toll': [r[2] for r in R], 'snap': snap}, open(os.path.join(H, 'road_raw.json'), 'w'), separators=(',', ':'))
ix = {x[0]: i for i, x in enumerate(P)}
for a, b in (('seoul', 'busan'), ('seoul', 'gangneung'), ('seoul', 'gwangju'), ('daejeon', 'daegu'), ('seoul', 'wando')):
    i, j = sorted((ix[a], ix[b])); print(a, b, R[IJ.index((i, j))])
print('쌍', len(R), '길에서 먼 점(1km 넘음)', {k: v for k, v in snap.items() if v > 1000})
