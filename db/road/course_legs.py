#!/usr/bin/env python3
"""v307: 추천 코스(COURSES)의 이동을 실제 길로. ① python3 course_legs.py pts → course_pts.json(정거장 좌표) ② spots.py가 지도 작업에서 재서 course_raw.json ③ python3 course_legs.py apply <index.html> → 이동·도착 시각·택시비를 다시 셈(멱등)
걷기 = 걷는 길 1.6km 안(시속 4km), 그 밖은 택시 = 찻길 시간 + 잡는 시간 5분, 요금은 시·도 미터 요금. 시간은 5분 단위로 올림"""
import json, math, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(H, '..', 'courses'); J = lambda f: json.load(open(f, encoding='utf-8'))
PROV = {'seoul': '서울', 'busan': '부산', 'gyeongju': '경북', 'suwon': '경기', 'jeju': '제주', 'jeonju': '전북', 'gangneung': '강원', 'asan': '충남', 'chungju': '충북', 'daejeon': '대전'}   # v312: 택시 요금은 계산기 표(const TAXI) 하나만 씀
def taxi_table(p): return json.loads(re.search(r'const TAXI = (\{.*?\});', open(p, encoding='utf-8').read()).group(1))
HILL = {'남산서울타워': 35}   # 일반 차·택시가 못 올라가는 곳(남산서울타워 자주 묻는 질문, 서울의 공원 '남산공원': 2005-05-01부터 승용차·택시 통행 금지) → 순환버스 01번이나 케이블카, 분은 충무로역까지 전철 + 기다림(6~9분) + 버스
up5 = lambda m: int(math.ceil(m / 5 - 1e-9) * 5); hm = lambda s: int(s[:2]) * 60 + int(s[3:5]); fmt = lambda m: f'{m // 60:02d}:{m % 60:02d}'
def site(p): s = open(p, encoding='utf-8').read(); i = s.index('const COURSES = ') + 16; j = s.index(';\n', i); return s, i, j, json.loads(s[i:j])
def pts(p):
    sp, E, EC = J(C + '/spots.json'), {}, J(C + '/eat_coords.json')
    for f in ('eat_cand.json', 'eat_cand_v134.json', 'eat_cand_v168.json', 'eat_cand_pri.json'):
        for r in J(C + '/' + f): E.setdefault((r['place_id'], r['name']), []).append(r)
    out = {}; no = []
    for pid, L in site(p)[3].items():
        for c in L:
            q = []
            for x in c['stops']:
                if x['k'] == 'spot': s = sp.get(f'{pid}|{x["ko"]}'); q.append([round(float(s['lat']), 5), round(float(s['lon']), 5)] if s and s.get('lat') else None)
                else:
                    r = [y for y in E.get((pid, x.get('name')), []) if EC.get(str(y['id'])) and EC[str(y['id'])].get('lat')]; q.append([round(EC[str(r[0]['id'])]['lat'], 5), round(EC[str(r[0]['id'])]['lon'], 5)] if r else None)
                if q[-1] is None: no.append([pid, c['id'], x.get('ko') or x.get('name') or x.get('slot')])
            out[f'{pid}/{c["id"]}'] = q
    json.dump(out, open(H + '/course_pts.json', 'w'), separators=(',', ':')); print('코스', len(out), '정거장', sum(map(len, out.values())), '좌표 없음', len(no), no[:12])
def apply(p):
    s, i, j, D = site(p); R = J(H + '/course_raw.json')['c']; facts = J(C + '/course_def.json')['facts']; log = []; ch = 0; TX = taxi_table(p)
    for pid, L in D.items():
        base, bk, per = TX[PROV[pid]]
        for c in L:
            q = R.get(f'{pid}/{c["id"]}'); S = c['stops']
            if not q or len(q) != len(S): log.append(('길이 다름', pid, c['id'])); continue
            t = hm(S[0]['at']) + S[0]['stay']; walk = taxi = 0; pos = 0
            for k, x in enumerate(S):
                if k:
                    m = q[k]
                    if m:   # {'f': 걷는 km, 'c': 찻길 km, 't': 분}
                        if x.get('ko') in HILL: lg = {'m': 'hill', 'min': HILL[x['ko']]}
                        elif m.get('f') is not None and m['f'] <= 1.6 or m.get('c') is None: lg = {'m': 'walk', 'min': max(5, up5(m['f'] / 4 * 60)), 'km': round(m['f'], 1)}
                        else: lg = {'m': 'taxi', 'min': up5(m['t'] + 5), 'km': round(m['c'], 1), 'fare': base + max(0, math.ceil((m['c'] - bk) * 1000 / per)) * 100}
                        if x.get('leg') != lg: ch += 1
                        x['leg'] = lg
                    lg = x.get('leg') or {}; t += lg.get('min', 0); at = fmt(t); walk += lg.get('km', 0) if lg.get('m') == 'walk' else 0; taxi += lg.get('fare', 0); x['at'] = at; t += x['stay']
                    f = facts.get(x.get('ko'), {}) if x['k'] == 'spot' else {}; w = f"opens {f['open']}" if f.get('open') and hm(at) < hm(f['open']) else f"last entry {f['close']}" if f.get('close') and hm(at) > hm(f['close']) else ''
                    if x['k'] == 'spot' and (w or x.get('warn')) and w != x.get('warn', ''): log.append((pid, c['id'], x['ko'], at, w or '경고 없어짐')); x['warn'] = w
            c['end'] = fmt(t); c['walkKm'] = round(walk, 1); c['taxi'] = int(round(taxi, -2))
    n = s[:i] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + s[j:]
    if n != s: open(p, 'w', encoding='utf-8').write(n)
    print('코스 이동 반영', sum(map(len, D.values())), '코스, 바뀐 이동', ch, '알림', log)
if __name__ == '__main__': (pts if sys.argv[1] == 'pts' else apply)(sys.argv[2])
