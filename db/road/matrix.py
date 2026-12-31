#!/usr/bin/env python3
"""v306: 지역끼리 실제 도로 거리·막히지 않을 때 시간·지나는 요금소(road_raw.json).
- 자료: 오픈스트리트맵 도로망(© OpenStreetMap 기여자, ODbL 1.0), Geofabrik의 South Korea 추출본. 길 찾기: OSRM(자동차, 가장 빠른 길, 배 타는 길 제외)
- .github/workflows/roadnet.yml 안에서만 돎(127.0.0.1:5000에 OSRM, KR_PBF에 지도 파일). 석 달에 한 번
- road_raw.json: {"asof": 지도 날짜, "ids": [...], "km": [...], "min": [...], "toll": [...], "gates": [[경도, 위도, 이름], ...], "pass": [[요금소 번호, ...], ...], "snap": {id: m}}
  배열은 i<j 차례(0-1, 0-2, …). km는 두 방향 평균(0.1km), min은 분, toll은 유료도로 km, pass는 i→j 길이 지나는 요금소 차례"""
import json, math, os, sys, urllib.request
from concurrent.futures import ProcessPoolExecutor
import osmium
H = os.path.dirname(os.path.abspath(__file__)); B = 'http://127.0.0.1:5000'
P = json.load(open(os.path.join(H, 'pts.json'), encoding='utf-8'))
def get(u):
    with urllib.request.urlopen(B + u, timeout=60) as r: return json.loads(r.read())
def hav(a, b):
    r = math.pi / 180; h = math.sin((b[1] - a[1]) * r / 2) ** 2 + math.cos(a[1] * r) * math.cos(b[1] * r) * math.sin((b[0] - a[0]) * r / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))
class Booth(osmium.SimpleHandler):   # 요금소: barrier=toll_booth 점
    def __init__(s): super().__init__(); s.n = []
    def node(s, n):
        if n.tags.get('barrier') == 'toll_booth' or n.tags.get('highway') == 'toll_gantry': s.n.append((round(n.location.lon, 6), round(n.location.lat, 6), n.tags.get('name:ko') or n.tags.get('name') or ''))
b = Booth(); b.apply_file(os.environ['KR_PBF'])
G = []; IX = {}   # 400m 안의 점은 한 요금소
for lo, la, nm in sorted(b.n):
    for g in reversed(G):
        if lo - g['lo'] > .012: break
        if hav((lo, la), (g['lo'], g['la'])) < .4: break
    else: g = None
    if g is None or hav((lo, la), (g['lo'], g['la'])) >= .4: g = {'lo': lo, 'la': la, 'nm': {}, 'i': len(G)}; G.append(g)
    if nm: g['nm'][nm] = g['nm'].get(nm, 0) + 1
    IX[(round(lo * 1e5), round(la * 1e5))] = g['i']
def near(x, y):
    a, c = round(x * 1e5), round(y * 1e5)
    for i in (0, -1, 1):
        for j in (0, -1, 1):
            if (a + i, c + j) in IX: return IX[(a + i, c + j)]
def one(ij):
    s, t = P[ij[0]], P[ij[1]]
    r = get(f'/route/v1/driving/{s[3]},{s[2]};{t[3]},{t[2]}?steps=true&overview=full&geometries=geojson&exclude=ferry')['routes'][0]
    q = get(f'/route/v1/driving/{t[3]},{t[2]};{s[3]},{s[2]}?overview=false&exclude=ferry')['routes'][0]
    tk = 0; X = [x for st in r['legs'][0]['steps'] for x in st['intersections']]
    for u, v in zip(X, X[1:]):
        if 'toll' in (u.get('classes') or []): tk += hav(u['location'], v['location'])
    ps = []
    for x, y in r['geometry']['coordinates']:
        g = near(x, y)
        if g is not None and (not ps or ps[-1] != g): ps.append(g)
    return round((r['distance'] + q['distance']) / 2000, 1), round((r['duration'] + q['duration']) / 120), round(tk, 1), ps
if __name__ == '__main__':
    snap = {x[0]: round(get(f'/nearest/v1/driving/{x[3]},{x[2]}')['waypoints'][0]['distance']) for x in P}
    IJ = [(i, j) for i in range(len(P)) for j in range(i + 1, len(P))]
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(one, IJ, chunksize=40))
    gates = [[g['lo'], g['la'], max(g['nm'], key=g['nm'].get) if g['nm'] else ''] for g in G]
    json.dump({'asof': os.environ.get('PBF_DATE', ''), 'ids': [x[0] for x in P], 'km': [r[0] for r in R], 'min': [r[1] for r in R], 'toll': [r[2] for r in R], 'gates': gates, 'pass': [r[3] for r in R], 'snap': snap},
              open(os.path.join(H, 'road_raw.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    ix = {x[0]: i for i, x in enumerate(P)}
    for a, c in (('seoul', 'busan'), ('seoul', 'gangneung'), ('seoul', 'taebaek'), ('daejeon', 'daegu'), ('seoul', 'wando'), ('goyang', 'busan')):
        i, j = sorted((ix[a], ix[c])); z = R[IJ.index((i, j))]; print(a, c, z[:3], [gates[g][2] or gates[g][:2] for g in z[3]])
    print('쌍', len(R), '요금소 점', len(b.n), '묶음', len(G), '이름 있음', sum(1 for g in gates if g[2]), '요금소를 지나는 쌍', sum(1 for r in R if r[3]))
