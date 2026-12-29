#!/usr/bin/env python3
"""v294: 자동 갱신(TAGO)이 쉬는 동안 비어 있던 KTX 구간을 코레일 평일 시간표·운임표 값으로 채움. 손으로 한 번 돌림(다음 주간 갱신이 TAGO 값으로 덮어씀).
- 시간표 2026-11-01 기준 평일(수), 운임표 2026-09-01 기준 어른 일반실. 확인처: funsoft.co.kr(코레일 파일), makka.co.kr(국토교통부 열차정보 12/28 조회) — 편수·첫차·막차·요금이 서로 맞음
- 편수는 '떠나는 횟수': 두 대를 이어 달리는 열차(중련)는 한 번으로 셈. min = 가운데 소요시간(분)
- 서울 쪽은 그 노선이 떠나는 역 하나로 셈(광주·목포·순천·여수 = 용산, 안동 = 청량리). 전에는 서울역과 용산·청량리역에 모두 서는 열차를 두 번 셌음(안동 16 → 10, 여수 23 → 18)"""
import json, os, sys
P = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'train.json')
K = {'src': 'korail', 'asof': '2026-11-01'}
def e(n, first, last, mn, fare, **x): return {'n': n, 'first': first, 'last': last, 'min': mn, 'fare': fare, **x, **K}
Y = dict(st='yongsan')
NEW = {
 'seoul-daejeon': e(74, '05:03', '23:28', 66, 21600), 'daejeon-seoul': e(76, '05:55', '23:40', 68, 21600),
 'seoul-daegu': e(73, '05:03', '22:58', 115, 39000), 'daegu-seoul': e(74, '05:57', '22:57', 116, 39000),
 'seoul-ulsan': e(36, '05:13', '22:28', 143, 48400), 'ulsan-seoul': e(35, '05:32', '22:23', 146, 48400),
 'seoul-gwangju': e(28, '05:08', '22:23', 120, 42000, sts={'yongsan': 28}, **Y), 'gwangju-seoul': e(28, '05:37', '22:24', 125, 42000, sts={'yongsan': 28}, **Y),
 'seoul-mokpo': e(19, '05:08', '21:18', 155, 48000, sts={'yongsan': 19}, **Y), 'mokpo-seoul': e(20, '05:23', '21:46', 163, 48000, sts={'yongsan': 20}, **Y),
 'seoul-suncheon': e(18, '05:08', '21:48', 164, 42300, sts={'yongsan': 18}, **Y), 'suncheon-seoul': e(17, '05:26', '22:15', 166, 42300, sts={'yongsan': 17}, **Y),
 'seoul-pohang': e(16, '05:03', '22:18', 146, 48800), 'pohang-seoul': e(16, '05:35', '21:36', 153, 48800),
 'daejeon-busan': e(87, '06:14', '23:44', 96, 33100), 'busan-daejeon': e(87, '05:00', '23:00', 96, 33100),
 'daegu-busan': e(87, '06:58', '00:28', 47, 15600), 'busan-daegu': e(87, '05:00', '23:00', 48, 15600),
 'seoul-yeosu': e(18, '05:08', '21:48', 186, 45400, sts={'yongsan': 18, 'seoul': 5}, **Y), 'yeosu-seoul': e(17, '05:05', '21:54', 187, 45400, sts={'yongsan': 17, 'seoul': 9}, **Y),
 'seoul-andong': e(10, '05:40', '21:52', 115, 27700, st='cheongnyangni', sts={'cheongnyangni': 10, 'seoul': 6}), 'andong-seoul': e(10, '06:01', '21:07', 121, 27700, st='cheongnyangni', sts={'cheongnyangni': 10, 'seoul': 6})}
d = json.load(open(P, encoding='utf-8')); d['r'].update(NEW)
# v295: TAGO로 받아 둔 구간도 중련(같은 시각에 이어 달리는 두 대)을 한 번으로. 코레일 평일 시간표(수)와 하나하나 맞춰 봄: 서울-부산 55 → 53, 부산-서울 55 → 53, 서울-경주 29 → 28, 경주-서울 25 → 24, 부산-경주 35 → 34, 경주-부산 41 → 40.
#   서울-강릉 14·14, 용산-전주 19·18은 겹치는 열차가 없어 그대로(다음 자동 갱신부터는 fetch_train.py uniq()가 같은 방식으로 셈)
for k, raw, n in [('seoul-busan', 55, 53), ('busan-seoul', 55, 53), ('seoul-gyeongju', 29, 28), ('gyeongju-seoul', 25, 24), ('busan-gyeongju', 35, 34), ('gyeongju-busan', 41, 40)]:
    if d['r'][k]['n'] == raw: d['r'][k]['n'] = n
for k in ('yongsan-jeonju', 'jeonju-yongsan'): d['r'][k].update(st='yongsan', sts={'yongsan': d['r'][k]['n']})
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False); print('KTX 구간', len(d['r']))
