#!/usr/bin/env python3
"""v228 진단 3: 여객선 항로(울릉·제주) 찾기, 스케줄을 배 이름 없이·항로로 받을 수 있는지, 통계 파라미터. 비행기 페이지 크기."""
import os, json, datetime, urllib.request, urllib.parse, urllib.error
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
T = now.strftime('%Y%m%d'); Y = (now - datetime.timedelta(days=1)).strftime('%Y%m%d'); M = (now - datetime.timedelta(days=30)).strftime('%Y%m%d')
def call(path, **q):
    u = f'https://apis.data.go.kr/{path}?serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode(q)
    for a in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=60) as r:
                return r.status, r.read().decode('utf-8', 'replace').replace(K, '***')
        except urllib.error.HTTPError as e: return e.code, e.read().decode('utf-8', 'replace')[:300].replace(K, '***')
        except Exception as e: err = repr(e)[:200].replace(K, '***')
    return 0, err
def items(body):
    try:
        j = json.loads(body); b = j['response']['body']; it = (b.get('items') or {}).get('item') or []
        return (it if isinstance(it, list) else [it]), {k: v for k, v in b.items() if k != 'items'}
    except Exception: return [], {'raw': body[:300]}
out = {}
# 1) 항로 전체
rts = []
for p in range(1, 15):
    st, b = call('B554035/oprt-rt-info-v3/get-oprt-rt-info-v3', pageNo=p, numOfRows=100, dataType='JSON')
    it, meta = items(b); rts += it
    if len(it) < 100: break
out['rt_total'] = len(rts)
out['rt_hit'] = [r for r in rts if any(w in (r.get('nvg_seawy_nm') or '') for w in ('울릉', '제주', '포항', '묵호', '후포', '강릉', '완도', '목포', '진도', '여수', '녹동', '삼천포', '부산', '사동', '저동', '도동'))][:60]
# 2) 스케줄: 배 이름 없이 / 빈 이름
for k, q in [('schd_noname', {'rlvtYmd': T}), ('schd_blank', {'rlvtYmd': T, 'psnshpNm': ''})]:
    st, b = call('B554035/oprt-schd-info-v2/get-oprt-schd-info-v2', pageNo=1, numOfRows=50, dataType='JSON', **q)
    it, meta = items(b); out[k] = [st, meta, len(it), sorted({(x.get('psnshp_nm'), x.get('lcns_seawy_nm')) for x in it})[:40]]
# 3) 통계: 파라미터 없이 / 날짜
for k, q in [('stat_plain', {}), ('stat_ymd', {'rlvtYmd': Y}), ('stat_range', {'bgngYmd': M, 'endYmd': Y}), ('stat_oprt', {'oprtYmd': Y})]:
    st, b = call('B554035/daily/route-pt-oprt-stts/get-route-pt-oprt-stts', pageNo=1, numOfRows=5, dataType='JSON', **q)
    it, meta = items(b); out[k] = [st, meta, it[:3]]
# 4) 비행기: 김포→제주 전체 건수, 인천 국내선
for k, q in [('air_gmp_cju', {'schDeptCityCode': 'GMP', 'schArrvCityCode': 'CJU'}), ('air_icn_cju', {'schDeptCityCode': 'ICN', 'schArrvCityCode': 'CJU'}), ('air_kpo_cju', {'schDeptCityCode': 'KPO', 'schArrvCityCode': 'CJU'})]:
    st, b = call('B551178/flight-schedule/dom', pageNo=1, numOfRows=3, _type='json', **q)
    it, meta = items(b); out[k] = [st, meta, it[:2]]
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'ferry_diag2.json'), 'w'), ensure_ascii=False, indent=1)
print('진단3', {k: (v if isinstance(v, int) else (v[0] if isinstance(v, list) and v and isinstance(v[0], int) else len(v))) for k, v in out.items()})
