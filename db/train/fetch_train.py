#!/usr/bin/env python3
"""TAGO 열차정보 → 딸깍 도시 간 KTX 요약(하루 편수, 첫차·막차, 보통 걸리는 시간, 가장 흔한 어른 요금). DATA_KEY 환경변수.
결과 train.json {date, r: {"seoul-busan": {n, first, last, min, fare}}}"""
import json, sys, time, datetime, statistics, urllib.request, urllib.parse
from collections import Counter
sys.path.insert(0, '..'); from keyfix import key
K = key('DATA_KEY')
ST = {'seoul': 'NAT010000', 'yongsan': 'NAT010032', 'busan': 'NAT014445', 'gyeongju': 'NATH13421', 'jeonju': 'NAT040257', 'gangneung': 'NAT601936'}
ROUTES = [('seoul', 'busan'), ('seoul', 'gyeongju'), ('seoul', 'jeonju'), ('yongsan', 'jeonju'), ('seoul', 'gangneung'), ('busan', 'gyeongju')]
# v272: 안동(중앙선 KTX-이음, 청량리·서울역)·여수(전라선 KTX, 용산·서울역). 역 번호는 TAGO 역 목록에서 이름으로 찾아 stations.json에 저장
#   키는 사이트 장소 id(seoul-andong). 서울 쪽은 여러 역을 합쳐 셈. st = 서울 쪽에서 열차가 가장 많은 역
EXTRA = [('seoul', 'andong', ['서울', '청량리'], '안동'), ('seoul', 'yeosu', ['서울', '용산'], '여수EXPO'),
         # v278: "대전에서 서울" 같은 검색으로 들어온 손님이 있어 KTX가 다니는 큰 도시를 더함(역 이름을 못 찾으면 그 구간만 건너뜀)
         ('seoul', 'daejeon', ['서울', '용산'], '대전'), ('seoul', 'daegu', ['서울'], '동대구'), ('seoul', 'gwangju', ['용산', '서울'], '광주송정'), ('seoul', 'ulsan', ['서울'], '울산'),
         ('seoul', 'pohang', ['서울'], '포항'), ('seoul', 'mokpo', ['용산', '서울'], '목포'), ('seoul', 'suncheon', ['용산', '서울'], '순천'), ('busan', 'daejeon', ['부산'], '대전'), ('busan', 'daegu', ['부산'], '동대구')]
ST_EN = {'부산': 'busan', '서울': 'seoul', '청량리': 'cheongnyangni', '용산': 'yongsan'}
def get(**q): return api('GetStrtpntAlocFndTrainInfo', **q)
def api(op, **q):
    url = "https://apis.data.go.kr/1613000/TrainInfo/" + op + "?serviceKey=" + K + "&" + urllib.parse.urlencode(dict(_type='json', numOfRows=300, pageNo=1, **q))
    for a in range(6):
        try:
            with urllib.request.urlopen(url, timeout=60) as r: d = json.loads(r.read().decode())
            it = (d['response']['body'].get('items') or {}); it = it.get('item', []) if isinstance(it, dict) else []
            return it if isinstance(it, list) else [it]
        except Exception as e: err = e; time.sleep(3 + a)
    raise err
def ts(v):   # 2026-12-07: 부산-경주 구간에 '…999999' 같은 이상한 시각이 섞여 옴 → 읽을 수 없는 시각은 None(그 열차 빼고 계산)
    d = ''.join(c for c in str(v) if c.isdigit())[:14]
    try: return datetime.datetime.strptime(d, '%Y%m%d%H%M%S') if len(d) == 14 else None
    except ValueError: return None
def sttn(names):   # 역 이름 → TAGO 역 번호 (캐시 stations.json)
    try: cache = json.load(open('stations.json', encoding='utf-8'))
    except Exception: cache = {}
    if all(x in cache for x in names): return cache
    for c in api('GetCtyCodeList'):
        try: rows = api('GetCtyAcctoTrainSttnList', cityCode=c['citycode'])
        except Exception: continue
        for r in rows:
            nm = str(r.get('nodename', '')).strip().replace('엑스포', 'EXPO').split('(')[0]   # '울산(통도사)' → '울산'
            if nm in names and nm not in cache: cache[nm] = r['nodeid']
        if all(x in cache for x in names): break
    json.dump(cache, open('stations.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return cache
def uniq(it):   # v294: 같은 역에서 같은 시각에 떠나는 두 열차 = 두 대를 이어 달리는 것(중련) → 한 번으로 셈
    u = {}
    for i in it: u.setdefault(str(i['depplandtime']), i)
    return list(u.values())
def join(per, top, far):   # 서울역·용산역에 모두 서는 열차를 두 번 세지 않음: 열차가 가장 많은 역(top)을 기준으로, 거기 안 서는 열차만 더함
    base = uniq(per[top]); no = {str(i.get('trainno')) for i in per[top]}; tm = {str(i[far]) for i in per[top]}
    for x in per:
        if x != top: base += [i for i in uniq(per[x]) if str(i.get('trainno')) not in no and str(i[far]) not in tm]
    return base
def summ(it):
    it = [i for i in it if ts(i['depplandtime']) is not None and ts(i['arrplandtime']) is not None]
    if not it: return None
    mins = [(ts(i['arrplandtime']) - ts(i['depplandtime'])).seconds // 60 for i in it]
    fare = Counter(int(i['adultcharge']) for i in it if int(i['adultcharge']) > 0).most_common(1)[0][0]
    t = sorted(ts(i['depplandtime']) for i in it)   # 자정 넘어 떠나는 막차가 첫차로 잡히지 않게 날짜까지 보고 정렬
    return {'n': len(it), 'first': t[0].strftime('%H:%M'), 'last': t[-1].strftime('%H:%M'), 'min': int(statistics.median(mins)), 'fare': fare}
today = datetime.date.today(); dt = today + datetime.timedelta(days=(2 - today.weekday()) % 7 + 7)   # 다음다음 수요일(평일 기준)
out = {'date': dt.strftime('%Y%m%d'), 'r': {}}
for a, b in ROUTES:
    for x, y in ((a, b), (b, a)):
        it = [i for i in get(depPlaceId=ST[x], arrPlaceId=ST[y], depPlandTime=out['date']) if i['traingradename'].startswith('KTX')]
        bad = [i for i in it if ts(i['depplandtime']) is None or ts(i['arrplandtime']) is None]
        if bad: print(x, y, '시각 이상 빼고 계산', len(bad), [(i['depplandtime'], i['arrplandtime']) for i in bad[:2]])
        it = [i for i in it if i not in bad]
        if not it: print(x, y, 'none'); continue
        r = summ(uniq(it))
        if not r: print(x, y, 'none'); continue
        if 'yongsan' in (x, y): r.update(st='yongsan', sts={'yongsan': r['n']})
        out['r'][f'{x}-{y}'] = r
        print(x, y, out['r'][f'{x}-{y}'], Counter(int(i['adultcharge']) for i in it).most_common(3))
try:
    names = sorted({x for e in EXTRA for x in e[2]} | {e[3] for e in EXTRA}); sid = sttn(names); print('못 찾은 역', [x for x in names if x not in sid])
    for pa, pb, seoul_st, far in EXTRA:
        if far not in sid: print(pa, pb, '역 번호 없음', far); continue
        for go in (True, False):
            per = {}
            for st in seoul_st:
                if st not in sid: continue
                q = dict(depPlaceId=sid[st], arrPlaceId=sid[far]) if go else dict(depPlaceId=sid[far], arrPlaceId=sid[st])
                try: per[st] = [i for i in get(depPlandTime=out['date'], **q) if str(i.get('traingradename', '')).startswith('KTX')]
                except Exception as e: print(pa, pb, st, '받기 실패', type(e).__name__)
            top0 = max(per, key=lambda x: len(per[x])) if per else None   # 열차가 가장 많은 서울 쪽 역을 기준으로(그 역에 안 서는 열차만 다른 역에서 더함)
            r = summ(join(per, top0, 'arrplandtime' if go else 'depplandtime')) if top0 else None
            k = f'{pa}-{pb}' if go else f'{pb}-{pa}'
            if not r: print(k, 'none'); continue
            top = top0; r['st'] = ST_EN.get(top, top); r['sts'] = {ST_EN.get(x, x): len(uniq(v)) for x, v in per.items() if v}
            out['r'][k] = r; print(k, r)
except Exception as e: print('추가 노선(안동·여수) 실패, 기존 노선만 저장:', type(e).__name__, str(e)[:200])
try:   # v294: 이번에 못 받은 구간은 전에 받은 값을 이어 씀(60일까지)
    prev = json.load(open('train.json', encoding='utf-8')); age = (datetime.datetime.strptime(out['date'], '%Y%m%d') - datetime.datetime.strptime(prev['date'], '%Y%m%d')).days
    if age <= 60:
        for k, v in prev['r'].items():
            if k not in out['r']: out['r'][k] = {'asof': f"{prev['date'][:4]}-{prev['date'][4:6]}-{prev['date'][6:]}", **v}; print('이전 값 유지', k)
except Exception as e: print('이전 값 없음', type(e).__name__)
json.dump(out, open('train.json', 'w'), ensure_ascii=False)
