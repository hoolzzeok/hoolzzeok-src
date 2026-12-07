#!/usr/bin/env python3
"""v228 진단 2: 여객선 API 경로 찾기 + 전기차 재확인. 키는 가림."""
import os, json, datetime, urllib.request, urllib.parse, urllib.error
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
T = now.strftime('%Y%m%d'); Y = (now - datetime.timedelta(days=1)).strftime('%Y%m%d')
def call(path, **q):
    u = f'https://apis.data.go.kr/{path}?serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode(q)
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=30) as r:
            return r.status, r.read().decode('utf-8', 'replace')[:1200].replace(K, '***')
    except urllib.error.HTTPError as e: return e.code, e.read().decode('utf-8', 'replace')[:300].replace(K, '***')
    except Exception as e: return 0, repr(e)[:200].replace(K, '***')
bases = {'schd': ('B554035/oprt-schd-info-v2', {'rlvtYmd': T, 'psnshpNm': '섬사랑12호'}),
         'rt': ('B554035/oprt-rt-info-v3', {}),
         'stat': ('B554035/daily/route-pt-oprt-stts', {})}
suf = ['', '/', '/getOprtSchdInfo', '/getOprtSchdInfoV2', '/getOprtRtInfo', '/getOprtRtInfoV3', '/getRoutePtOprtStts', '/get-oprt-schd-info', '/get-oprt-schd-info-v2',
       '/get-oprt-rt-info', '/get-oprt-rt-info-v3', '/get-route-pt-oprt-stts', '/oprt-schd-info', '/oprt-rt-info', '/route-pt-oprt-stts', '/list', '/getList', '/info', '/search', '/v1', '/v2', '/v3']
out = {}
for k, (b, q) in bases.items():
    for s in suf:
        st, body = call(b + s, pageNo=1, numOfRows=3, dataType='JSON', **q)
        if 'NO_OPENAPI_SERVICE_ERROR' in body: continue
        out[k + ' ' + (s or '(none)')] = [st, body]
for k, p in [('ev_info', 'B552584/EvCharger/getChargerInfo'), ('ev_stat', 'B552584/EvCharger/getChargerStatus')]:
    out[k] = list(call(p, pageNo=1, numOfRows=10, zcode='42', dataType='JSON'))
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'ferry_diag.json'), 'w'), ensure_ascii=False, indent=1)
print('여객선 진단', {k: v[0] for k, v in out.items()})
