#!/usr/bin/env python3
"""v310: 길이 지나는 요금소 차례(road/road_raw.json, 지도) × 한국도로공사 영업소간 요금표(toll_raw.json.gz) → 지역끼리 통행료.
요금소는 두 가지. 요금표에 '자기 자신'만 있으면 개방식, 아니면 폐쇄식(영암순천선처럼 다른 길과 떨어진 작은 폐쇄식 길도 있음)
 - 개방식: 지나기만 하면 정해진 돈(자기끼리 요금)
 - 폐쇄식: 들어간 곳과 나온 곳으로 정해짐. 하나만 찍혔으면 다른 끝을 모르는 것 → 풀지 않음(v2는 '자기끼리 요금'(되돌아 나온 차가 내는 가장 비싼 값)을 잘못 더했음)
지도 요금소 → 영업소: 이름이 같은 곳(3km 안) → 이름이 같은데 위치가 안 나오는 민자 본선 요금소(풍세·남논산 등, 상·하행) → 가까운 곳(0.8km, 이름 없는 점은 2km 안에서 다음 후보보다 2배 넘게 가까울 때)"""
import os, re, sys, json, gzip, collections
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from resolve import load, hav, cl, rule
base = lambda s: re.sub(r'(상|하|동|서|남|북)$', '', s) if len(s) > 2 else s
cz = lambda s: re.sub(r'(하행선?|상행선?|톨게이트|요금소|TG|^TG)', '', cl(s))
def build(raw):
    """돌려줌: UNIT {지도 요금소: [영업소 코드들]}, F(a, b) 요금, openq(코드)"""
    R, G, P = load(); loc, fr, nm = raw['loc'], raw['fare'], raw['nm']
    deg = collections.Counter(); ind = collections.Counter()
    for a, v in fr.items():
        deg[a] = len(v)
        for b in v: ind[b] += 1
    def F(a, b):
        v = fr.get(a, {}).get(b) or fr.get(b, {}).get(a); return sum(v.values()) if v else None
    closed = lambda c: set(fr.get(c, {})) != {c}   # 요금표에 자기 자신만 있으면 개방식(성남·하남 등 17곳)
    off = collections.defaultdict(list)   # 위치가 없는 영업소 이름(상·하행 붙은 것은 떼고)
    have = {cz(v[0]) for v in loc.values()}
    for c, n in nm.items():
        if c in loc: continue
        for k in {cz(n), base(cz(n)) if n[-1:] in '상하' else cz(n)}: off[k].append(c)
    U = {}; how = collections.Counter()
    for g in sorted({g for p in P for g in p}):
        x, y, n = G[g]; k = cz(n) if n else ''; near = sorted((hav(y, x, v[1], v[2]), c) for c, v in loc.items())[:6]
        same = [c for d, c in near if d <= 3 and k and cz(loc[c][0]) == k]
        if same: U[g] = [same[0]]; how['이름'] += 1; continue
        if k and k not in have and off.get(k): U[g] = sorted(set(off[k])); how['민자 이름'] += 1; continue
        if near[0][0] <= .8 or (not k and near[0][0] <= 2 and near[1][0] > 2 * near[0][0]): U[g] = [near[0][1]]; how['가까운 곳'] += 1; continue
        how['모름'] += 1
    return R, G, P, U, F, closed, how
def solve(raw, why_x=None):
    R, G, P, U, F, closed, how = build(raw); ids = R['ids']; nm, loc, fr = raw['nm'], raw['loc'], raw['fare']; out = {}; why = collections.Counter(); k = -1; det = []
    name = lambda c: loc[c][0] if c in loc else nm.get(c, '')
    bar = lambda c: len(name(c)) > 2 and name(c)[-1] in '상하'   # 본선 한가운데 요금소(풍세상·남논산하 등): 여기서 나가거나 들어온 것이 아님
    def piece(A, B):
        v = [(sum(f.values()), any(h != '00' for h in f)) for a in A for b in B for f in [fr.get(a, {}).get(b) or fr.get(b, {}).get(a)] if f]; return min(v) if v else None
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            k += 1; p = P[k]; tl = R['toll'][k]
            if not p: why['요금소 없음'] += 1; continue
            # 영업소를 모르는 요금소가 길 중간에 있으면 '본선 요금소를 지나침'으로 보고(끝이 될 수 없음), 길이가 더 빡빡하게 맞을 때만 씀
            if p[0] not in U or p[-1] not in U: why['끝 요금소를 모름'] += 1; continue
            hid = any(g not in U for g in p)
            u = [U.get(g, []) for g in p]; u = [c for q, c in enumerate(u) if not q or u[q - 1] != c]; n = len(u); cq = [not c or closed(c[0]) for c in u]; bq = [not c or bar(c[0]) for c in u]
            # 조각: 개방식은 홀로(정해진 돈). 폐쇄식은 들어간 곳~나온 곳(사이에 본선·폐쇄식 요금소가 찍힐 수 있지만 개방식은 못 낌). 본선 한가운데 요금소는 끝이 될 수 없음
            res = [[] for _ in range(n + 1)]; res[0] = [(0, 0, False)]
            for j in range(1, n + 1):
                if not cq[j - 1]:
                    f = piece(u[j - 1], u[j - 1])
                    if f: res[j] += [(m + 1, s + f[0], x or f[1]) for m, s, x in res[j - 1]]
                elif not bq[j - 1]:
                    for q in range(j - 2, -1, -1):
                        if not cq[q]: break
                        if bq[q]: continue
                        f = piece(u[q], u[j - 1])
                        if f: res[j] += [(m + 1, s + f[0], x or f[1]) for m, s, x in res[q]]
                res[j] = sorted(set(res[j]))[:60]
            if not res[n]: why['한쪽 끝만 찍힘·요금 없음'] += 1; continue
            # 조각이 적은 것 먼저. 길이(공식 단가 900원+44.3원/km)와 맞아야 함. 민자 구간이 끼면 비싸서 더 넉넉히
            ok = lambda x: (.97 if hid else .9) <= x[1] / (900 * x[0] + 44.3 * tl) <= ((1.7 if tl < 60 else 1.45) if x[2] else 1.3 if hid else 1.4)
            c = [x for x in res[n] if ok(x)]
            if not c: why['길이와 안 맞음'] += 1; det.append((round(min(x[1] for x in res[n]) / rule(tl), 2), a, b, res[n][:3], tl, [G[g][2] or g for g in p])); continue
            out[a + '-' + b] = min(c)[1]; why['풀림'] += 1
    return out, why, how, det, U
if __name__ == '__main__':
    raw = json.load(gzip.open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, 'toll_raw.json.gz'), 'rt', encoding='utf-8'))
    o, w, h, d, U = solve(raw); print(dict(w), dict(h))
