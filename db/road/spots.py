#!/usr/bin/env python3
"""v307: 한 도시 안에서 명소끼리의 실제 거리(spots_raw.json)와 수도권 전철 역 사이 철길 거리(rail_raw.json).
- .github/workflows/roadspot.yml 안에서만 돎: 127.0.0.1:5000 = 자동차 길, 5001 = 걷는 길(OSRM), KR_PBF = 오픈스트리트맵(© OpenStreetMap 기여자, ODbL 1.0)
- 점: 도시 가운데(시청·군청) + 관광공사 명소(TOUR) + 중심 관광지(HUB, HUB_ALT). 화면에서 뽑은 spots_pts.json(gen_pts.js)을 읽음
- spots_raw.json: {"asof", "p": {도시: {"pt": [[위도, 경도], …(0번 = 가운데)], "car": [km], "foot": [km 또는 null], "min": [차로 분]}}} 배열은 i<j 차례. 배를 타야 하는 곳은 null. 산꼭대기처럼 길에서 떨어진 곳은 가장 가까운 찻길까지(5km 안)"""
import json, math, os, re, sys, urllib.request, collections, heapq
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__))
def get(port, u):
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{port}{u}', timeout=60) as r: return json.loads(r.read())
    except urllib.error.HTTPError as e: return json.loads(e.read() or b'{}')
def hav(a, b):   # (위도, 경도)
    r = math.pi / 180; h = math.sin((b[0] - a[0]) * r / 2) ** 2 + math.cos(a[0] * r) * math.cos(b[0] * r) * math.sin((b[1] - a[1]) * r / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))
def points():   # gen_pts.js가 화면에서 뽑은 점
    return {k: [tuple(x) for x in v] for k, v in json.load(open(os.path.join(H, 'spots_pts.json'), encoding='utf-8')).items()}
# v308: 배로만 가는 명소는 배 타는 곳까지의 길로 잼(뱃삯은 SPOT_FEE에 들어 있음). 통영은 지도에서 여객선터미널을 찾고, 외도는 구조라 선착장(주차장, 환경공단 충전소 좌표)
PIER = {('tongyeong', (34.7783, 128.4868)): '통영.*여객선', ('geoje', (34.76947, 128.71139)): (34.80944, 128.69055)}
def piers():
    import osmium
    F = {k: v for k, v in PIER.items() if isinstance(v, str)}; hit = {k: [] for k in F}; wn = {}
    class A(osmium.SimpleHandler):
        def t(s, o, f):
            n = o.tags.get('name:ko') or o.tags.get('name') or ''
            if n and ('여객선' in n or o.tags.get('amenity') == 'ferry_terminal'):
                for k, rx in F.items():
                    if re.search(rx, n): f(k, n)
        def node(s, o): s.t(o, lambda k, n: hit[k].append((n, (o.location.lat, o.location.lon))))
        def way(s, o): s.t(o, lambda k, n: wn.setdefault(o.nodes[0].ref, (k, n)))
    A().apply_file(os.environ['KR_PBF'])
    class B(osmium.SimpleHandler):
        def node(s, o):
            if o.id in wn: k, n = wn[o.id]; hit[k].append((n, (o.location.lat, o.location.lon)))
    if wn: B().apply_file(os.environ['KR_PBF'])
    out = {k: v for k, v in PIER.items() if not isinstance(v, str)}
    for k, L in hit.items():
        L = [x for x in L if hav(x[1], k[1]) < 15]; L.sort(key=lambda x: ('터미널' not in x[0], hav(x[1], k[1])))
        if L: out[k] = tuple(round(z, 5) for z in L[0][1])
        print('배 타는 곳', k[0], L[:3])
    return out
def table(port, prof, L, ex):
    c = ';'.join(f'{x[1]},{x[0]}' for x in L); r = get(port, f'/table/v1/{prof}/{c}?annotations=distance,duration{ex}')
    if r.get('code') != 'Ok': return None
    snap = [max(a['distance'], b['distance']) for a, b in zip(r['sources'], r['destinations'])]; return r['distances'], snap, r['durations']
def city(kv):
    p, L = kv; n = len(L); car = []; ft = []; mn = []; L0 = L; L = [PORT.get((p, x), x) for x in L]
    if n < 2: return p, {'pt': L0, 'car': [], 'foot': [], 'min': []}
    A = table(5000, 'driving', L, '&exclude=ferry'); B = table(5001, 'foot', L, '')
    for i in range(n):
        for j in range(i + 1, n):
            def pick(X, lim):
                if not X or X[1][i] > lim or X[1][j] > lim: return None
                v = [z for z in (X[0][i][j], X[0][j][i]) if z is not None]; return round(sum(v) / len(v) / 1000, 2) if v else None
            v = [z for z in (A[2][i][j], A[2][j][i]) if z is not None] if A else []
            car.append(pick(A, 5000)); mn.append(round(sum(v) / len(v) / 60, 1) if v and car[-1] is not None else None); ft.append(pick(B, 500) if hav(L[i], L[j]) < 3 else None)
    return p, {'pt': L0, 'car': car, 'foot': ft, 'min': mn}
# ── 수도권 전철: 노선 관계(route=subway·train·light_rail)의 정차 차례와 선로로 역 사이 거리
ST = {'seoul': '서울역', 'incheon': '인천', 'suwon': '수원', 'seongnam': '모란', 'uijeongbu': '의정부', 'anyang': '안양', 'bucheon': '부천', 'gwangmyeong': '철산', 'pyeongtaek': '평택', 'dongducheon': '동두천중앙', 'ansan': '중앙', 'goyang': '정발산', 'gwacheon': '대공원',
      'guri': '구리', 'namyangju': '도농', 'osan': '오산', 'siheung': '시흥시청', 'gunpo': '산본', 'uiwang': '의왕', 'hanam': '하남시청', 'yongin': '시청·용인대', 'paju': '금촌', 'icheon': '이천', 'gimpo': '사우', 'hwaseong': '병점', 'gwangju-gg': '경기광주', 'yangju': '양주',
      'yeoju': '여주', 'yangpyeong': '양평', 'gapyeong': '가평', 'chuncheon': '춘천', 'cheonan': '천안', 'asan': '온양온천', 'yeoncheon': '연천'}
nz = lambda s: re.sub(r'(역|\(.*?\)|\s|[·.ㆍ])', '', s or '') or (s or '')
SKIP = re.compile('신분당|GTX|광역급행|의정부|U Line|자기부상|KTX|SRT|ITX|무궁화|새마을|고속|누리로|A선')
def rail(center):
    import osmium
    pbf = os.environ['KR_PBF']; box = lambda la, lo: 36.6 < la < 38.3 and 126.2 < lo < 128.0
    rel = []; need = set(); names = {}
    class R(osmium.SimpleHandler):
        def relation(s, r):
            t = r.tags
            if t.get('type') == 'route' and t.get('route') in ('subway', 'train', 'light_rail', 'monorail'):
                nm = ' '.join(filter(None, (t.get('name:ko'), t.get('name'), t.get('ref'), t.get('network'))));
                rel.append((r.id, t.get('route'), nm, [m.ref for m in r.members if m.type == 'n' and 'stop' in (m.role or '')], [m.ref for m in r.members if m.type == 'w' and 'platform' not in (m.role or '')]))
    R().apply_file(pbf)
    keep = [x for x in rel if len(x[3]) >= 3 and x[4]]; ways = {w for x in keep for w in x[4]}; stops = {n for x in keep for n in x[3]}
    loc = {}; wn = {}
    class W(osmium.SimpleHandler):
        def node(s, n):
            if n.id in stops: names[n.id] = n.tags.get('name:ko') or n.tags.get('name') or ''; loc[n.id] = (n.location.lat, n.location.lon)
        def way(s, w):
            if w.id in ways: wn[w.id] = [n.ref for n in w.nodes]
    W().apply_file(pbf); nd = {n for v in wn.values() for n in v}
    class N(osmium.SimpleHandler):
        def node(s, n):
            if n.id in nd: loc[n.id] = (n.location.lat, n.location.lon)
    N().apply_file(pbf)
    g = collections.defaultdict(list); pos = {}; log = []; used = []
    def add(a, b, d): g[a].append((b, d)); g[b].append((a, d))
    for rid, kind, nm, S, WY in keep:
        S = [n for n in S if n in loc and box(*loc[n]) and names.get(n)]
        if len(S) < 3 or SKIP.search(nm): log.append(['뺌', nm[:60], len(S)]); continue
        adj = collections.defaultdict(list)
        for w in WY:
            v = wn.get(w) or []
            for a, b in zip(v, v[1:]):
                if a in loc and b in loc: d = hav(loc[a], loc[b]); adj[a].append((b, d)); adj[b].append((a, d))
        bad = 0
        def near(n): return n if n in adj else min(adj, key=lambda m: hav(loc[m], loc[n]), default=None)
        Q = [near(n) for n in S]
        for a, b, x, y in zip(S, S[1:], Q, Q[1:]):
            c = hav(loc[a], loc[b]); lim = c * 1.8 + 1.5; D = {x: 0}; h = [(0, x)]; r = None
            while h:
                d, u = heapq.heappop(h)
                if u == y: r = d; break
                if d > D[u] or d > lim: continue
                for v, w in adj[u]:
                    if d + w < D.get(v, 1e9): D[v] = d + w; heapq.heappush(h, (d + w, v))
            if r is None: bad += 1; r = c * 1.05 if c < 6 else None
            if r is not None: add(nz(names[a]) + '|' + str(rid), nz(names[b]) + '|' + str(rid), r)
        for n in S: pos.setdefault(nz(names[n]), []).append((loc[n], nz(names[n]) + '|' + str(rid)))
        used.append([nm[:70], len(S), bad])
    for k, L in pos.items():   # 같은 이름의 역(1.2km 안)은 갈아타기 0km
        for i in range(len(L)):
            for j in range(i):
                if L[i][1] != L[j][1] and hav(L[i][0], L[j][0]) < 1.2: add(L[i][1], L[j][1], 0)
    E = {}; miss = []
    for p, nm in list(ST.items()) + [('_pt', '평택'), ('_gp', '가평')]:
        c = center[{'_pt': 'pyeongtaek', '_gp': 'gapyeong'}.get(p, p)]; L = sorted((hav(x[0], c), x[1]) for x in pos.get(nz(nm), [])); L = [x for x in L if x[0] < 30]
        if L: E[p] = [x[1] for x in L if x[0] < L[0][0] + 1]
        else: miss.append([p, nm])
    out = {}
    for p in E:
        D = {x: 0 for x in E[p]}; h = [(0, x) for x in E[p]]
        while h:
            d, u = heapq.heappop(h)
            if d > D[u]: continue
            for v, w in g[u]:
                if d + w < D.get(v, 1e9): D[v] = d + w; heapq.heappush(h, (d + w, v))
        for q in E:
            if q > p: r = min((D.get(x, 1e9) for x in E[q]), default=1e9); out[p + '|' + q] = round(r, 2) if r < 1e8 else None
    print('전철 노선', len(used), '못 이은 곳', sum(x[2] for x in used), '못 찾은 역', miss); print('서울~평택', out.get('_pt|seoul'), '(공식 73.3) 서울~천안', out.get('cheonan|seoul'), '(공식 94.9)')
    return {'st': ST, 'km': out, 'lines': used, 'skip': log, 'miss': miss}
if __name__ == '__main__':
    P = points(); asof = os.environ.get('PBF_DATE', '')
    if 'rail' not in sys.argv[1:]:
        PORT = piers()
        with ThreadPoolExecutor(4) as ex: R = dict(ex.map(city, P.items()))
        json.dump({'asof': asof, 'p': R}, open(os.path.join(H, 'spots_raw.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        c = [x for v in R.values() for x in v['car']]; print('도시', len(R), '점', sum(len(v['pt']) for v in R.values()), '쌍', len(c), '못 잰 쌍', sum(x is None for x in c))
    CP = json.load(open(os.path.join(H, 'course_pts.json'), encoding='utf-8'))   # 추천 코스의 이동(앞 정거장 → 다음 정거장, 좌표 없는 곳은 건너뜀)
    if 'rail' not in sys.argv[1:]:
        CR = {}
        for k, q in CP.items():
            r = [None] * len(q); pv = None
            for i, x in enumerate(q):
                if x and pv:
                    u = f'{pv[1]},{pv[0]};{x[1]},{x[0]}?overview=false'; a = get(5000, '/route/v1/driving/' + u + '&exclude=ferry').get('routes'); f = get(5001, '/route/v1/foot/' + u).get('routes') if hav(pv, x) < 3 else None
                    r[i] = {'c': round(a[0]['distance'] / 1000, 2) if a else None, 't': round(a[0]['duration'] / 60, 1) if a else None, 'f': round(f[0]['distance'] / 1000, 2) if f else None}
                    if r[i]['c'] is None and r[i]['f'] is None: r[i] = None
                if x: pv = x
            CR[k] = r
        json.dump({'asof': asof, 'c': CR}, open(os.path.join(H, 'course_raw.json'), 'w', encoding='utf-8'), separators=(',', ':')); print('코스 이동', sum(x is not None for r in CR.values() for x in r))
    json.dump({'asof': asof, **rail({k: v[0] for k, v in P.items()})}, open(os.path.join(H, 'rail_raw.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), indent=None)
