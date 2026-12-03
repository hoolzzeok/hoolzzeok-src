"""v196: 한반도 지도 윤곽 만들기 — Natural Earth 10m(퍼블릭 도메인)
k1.json  = 남한 17개 시도 (ne_10m_admin_1_states_provinces 에서 KOR만)
kp0.json = 남·북한 국가 경계 (ne_10m_admin_0_countries 에서 KOR, PRK만)
지도 좌표는 index.html 의 PX/PY 와 같은 식. 출력: SVG path 문자열(JS 상수로 붙임)"""
import json, math, os, sys
D = os.path.dirname(os.path.abspath(__file__))
PX = lambda lon: (lon - 125.6) * 100 * 0.809017
PY = lambda lat: (38.75 - lat) * 100
TOL = float(sys.argv[1]) if len(sys.argv) > 1 else 0.35

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1e-9
    i, dm = 0, -1
    for k in range(1, len(pts)-1):
        p = pts[k]; d = abs(dy*p[0] - dx*p[1] + b[0]*a[1] - b[1]*a[0]) / L if (dx or dy) else math.hypot(p[0]-a[0], p[1]-a[1])
        if d > dm: i, dm = k, d
    if dm > eps: return rdp(pts[:i+1], eps)[:-1] + rdp(pts[i:], eps)
    return [a, b]

def ring_path(ring, keep_small=False):
    pts = [(PX(x), PY(y)) for x, y in ring]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    if not keep_small and (max(xs)-min(xs)) < .9 and (max(ys)-min(ys)) < .9: return ""
    s = rdp(pts, TOL)
    if len(s) < 4: s = pts
    out, prev = [], None
    for x, y in s:
        q = (round(x, 1), round(y, 1))
        if q != prev: out.append(q); prev = q
    if len(out) < 3: return ""
    return "M" + "L".join(f"{x:g},{y:g}" for x, y in out) + "Z"

def polys(g): return g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
def near_dokdo(r): return any(131.8 < x < 132 and 37.2 < y < 37.3 for x, y in r)

kor = []
for f in json.load(open(os.path.join(D, "k1.json")))["features"]:
    d = "".join(ring_path(p[0], near_dokdo(p[0])) for p in polys(f["geometry"]))
    if d: kor.append(d)
nk = ""
for f in json.load(open(os.path.join(D, "kp0.json")))["features"]:
    if f["properties"]["ADM0_A3"] == "PRK":
        nk = "".join(ring_path(p[0]) for p in polys(f["geometry"]))
svg = f'<path class="nk" d="{nk}"/>' + "".join(f'<path class="land" d="{d}"/>' for d in kor)
print(svg)
