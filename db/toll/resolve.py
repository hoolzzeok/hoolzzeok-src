#!/usr/bin/env python3
"""v306: 지역끼리 통행료를 '실제로 지나는 요금소' 기준으로 고름(road/road_raw.json의 pass, 지도 요금소).
차례: ① 요금소를 지나지 않는 길 = 0원 ② 길이 지나는 요금소 차례대로 더한 도로공사 요금(toll.json의 road, chain.py)
③ 첫·끝 요금소가 이미 아는 지역 요금소와 같으면 그 공식 요금 ④ 가까운 요금소끼리의 공식 요금이 길이와 잘 맞으면(단가의 0.95~1.25배) 그 값
⑤ 그 밖은 공식 단가(900원 + 44.3원/km)를 실제 유료도로 길이에 곱하고 차로·민자 할증을 넣은 계산값(FIT) → 화면에 '계산한 값'이라고 적음
v310 정확도(②로 풀린 6,567쌍을 정답으로): ③ 90%가 차이 0 · ④ 가운데 6%·90%가 14% 안(예전 1.6배까지 받을 때는 30%) · ⑤ 가운데 7%·90%가 16% 안"""
import os, re, json, math, collections
H = os.path.dirname(os.path.abspath(__file__)); LO, HI = .95, 1.25
FIT = lambda tl: 1.07 if tl < 50 else 1.12 if tl < 200 else 1.14   # v310: 요금표로 풀린 6,567쌍의 가운데 배율(길수록 넓은 길·민자가 섞여 조금 비쌈)
CITY = re.compile('남산|우면산|용마|터널|광안|부산항대교|을숙도|마창|팔공산|범안|앞산|거가|천변|만월산|문학|원적산|국채보상|수정|백양|지산|두류|일산대교|^아천$|^선암$|소태')   # 시내 유료 터널·다리(고속도로 요금표에 없음)
def hav(a, b, c, d):
    r = math.pi / 180; h = math.sin((c - a) * r / 2) ** 2 + math.cos(a * r) * math.cos(c * r) * math.sin((d - b) * r / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))
cl = lambda s: re.sub(r'(톨게이트|요금소|영업소|하이패스|TG|IC|나들목|\(.*?\)|\s)', '', s)
rule = lambda tl: 900 + 44.3 * tl
def load():
    R = json.load(open(os.path.join(H, '..', 'road', 'road_raw.json'), encoding='utf-8')); G = R['gates']
    P = [[g for g in p if not CITY.search(G[g][2])] for p in R['pass']]
    return R, G, P
def resolve(T):
    """T = toll.json. 돌려줌: {(a, b): (요금, 갈래)} 갈래 0·road·gate·near·calc"""
    R, G, P = load(); ids = R['ids']; n = len(ids); PT = {x[0]: x for x in json.load(open(os.path.join(H, '..', 'road', 'pts.json'), encoding='utf-8'))}
    pair = T['pair']; old = lambda a, b: pair.get(a + '-' + b, pair.get(b + '-' + a)); road = T.get('road') or {}
    PG = set(T.get('pg') or [])
    use = collections.Counter(g for p in P for g in p); M = {}
    for p, (g, d) in T['gate'].items():   # 지역의 가까운 요금소(이름·거리) → 지도 요금소
        if p not in PT: continue
        c = [(abs(hav(PT[p][2], PT[p][3], x[1], x[0]) - d), i) for i, x in enumerate(G)]; same = lambda x: cl(x) == cl(g) or cl(x) in cl(g) or cl(g) in cl(x)
        a = [(e, i) for e, i in c if e < .6 and G[i][2] and same(G[i][2])]
        if a: M[p] = min(a)[1]; continue
        b = [i for e, i in c if e < .35 and use[i] and (not G[i][2] or same(G[i][2]))]
        if len(b) == 1: M[p] = b[0]
    F = collections.defaultdict(collections.Counter); K = [p for p in ids if p in M]
    for i, a in enumerate(K):
        for b in K[i + 1:]:
            v = old(a, b)
            if v and M[a] != M[b]: F[tuple(sorted((M[a], M[b])))][v] += 1
    FX = {k: c.most_common(1)[0][0] for k, c in F.items() if c.most_common(1)[0][1] * 3 >= 2 * sum(c.values())}
    out = {}; k = 0
    for i in range(n):
        for j in range(i + 1, n):
            a, b, p, tl = ids[i], ids[j], P[k], R['toll'][k]; k += 1; r = rule(tl); fit = lambda v, hi=HI: v is not None and v > 0 and LO * r <= v <= hi * r + (300 if hi > 2 else 0)
            if not p and tl < 1.5: out[(a, b)] = (0, '0'); continue
            v = road.get(a + '-' + b)
            if v: out[(a, b)] = (v, 'road'); continue
            v = FX.get(tuple(sorted((p[0], p[-1])))) if len(p) > 1 else None
            if fit(v, 1.5): out[(a, b)] = (v, 'gate'); continue
            v = old(a, b); pv = any(g in PG for g in p)   # 민자가 끼면 공식 단가보다 비쌈: 계산값에 9%를 더하고, 가까운 요금소 값도 1.45배까지 받음(v310 측정)
            if fit(v, 1.45 if pv else HI): out[(a, b)] = (v, 'near'); continue
            out[(a, b)] = (round(r * FIT(tl) * (1.09 if pv else 1) / 100) * 100, 'calc')
    return out
if __name__ == '__main__':
    T = json.load(open(os.path.join(H, 'toll.json'), encoding='utf-8')); o = resolve(T); print(collections.Counter(v[1] for v in o.values()))
    for k in ('seoul-busan', 'seoul-gangneung', 'seoul-taebaek', 'seoul-uljin', 'seoul-haenam', 'goyang-busan', 'daejeon-daegu', 'busan-gyeongju'):
        a, b = k.split('-'); print(k, o.get((a, b)) or o.get((b, a)), '전', T['pair'].get(a + '-' + b, T['pair'].get(b + '-' + a)))
