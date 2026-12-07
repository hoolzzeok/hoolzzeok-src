#!/usr/bin/env python3
"""v228 진단: 새로 활용신청한 공항·여객선·전기차 API 응답 모양 확인. 키는 가림."""
import os, json, datetime, urllib.request, urllib.parse, urllib.error
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
T = now.strftime('%Y%m%d'); T1 = (now + datetime.timedelta(days=1)).strftime('%Y%m%d'); Y = (now - datetime.timedelta(days=1)).strftime('%Y%m%d')
def call(path, **q):
    u = f'https://apis.data.go.kr/{path}?serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode(q)
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=40) as r:
            return {'status': r.status, 'body': r.read().decode('utf-8', 'replace')[:1500].replace(K, '***')}
    except urllib.error.HTTPError as e:
        return {'status': e.code, 'body': e.read().decode('utf-8', 'replace')[:600].replace(K, '***')}
    except Exception as e:
        return {'err': repr(e).replace(K, '***')[:300]}
P = [
 ('air_kac', 'B551178/flight-schedule/dom', {'pageNo': 1, 'numOfRows': 5, 'type': 'json'}),
 ('air_kac2', 'B551178/flight-schedule/dom', {'pageNo': 1, 'numOfRows': 5, '_type': 'json', 'schDeptCityCode': 'GMP', 'schArrvCityCode': 'CJU'}),
 ('air_tago', '1613000/DmstcFlightNvgInfo/GetFlightOpratInfoList', {'depAirportId': 'NAARKSS', 'arrAirportId': 'NAARKPC', 'depPlandTime': T1, 'numOfRows': 5, 'pageNo': 1, '_type': 'json'}),
 ('ferry_rt', 'B554035/oprt-rt-info-v3', {'pageNo': 1, 'numOfRows': 5, 'dataType': 'JSON'}),
 ('ferry_schd', 'B554035/oprt-schd-info-v2', {'pageNo': 1, 'numOfRows': 5, 'dataType': 'JSON', 'rlvtYmd': T, 'psnshpNm': '섬사랑12호'}),
 ('ferry_schd_noname', 'B554035/oprt-schd-info-v2', {'pageNo': 1, 'numOfRows': 5, 'dataType': 'JSON', 'rlvtYmd': T}),
 ('ferry_stat', 'B554035/daily/route-pt-oprt-stts', {'pageNo': 1, 'numOfRows': 5, 'dataType': 'JSON'}),
 ('ferry_stat_d', 'B554035/daily/route-pt-oprt-stts', {'pageNo': 1, 'numOfRows': 5, 'dataType': 'JSON', 'rlvtYmd': Y}),
 ('ev_info', 'B552584/EvCharger/getChargerInfo', {'pageNo': 1, 'numOfRows': 10, 'zcode': '42', 'dataType': 'JSON'}),
]
out = {k: call(p, **q) for k, p, q in P}
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'new_api_diag.json'), 'w'), ensure_ascii=False, indent=1)
print('새 API 진단', {k: v.get('status', v.get('err', '')[:40]) for k, v in out.items()})
