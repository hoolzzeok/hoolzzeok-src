#!/usr/bin/env python3
"""v225 진단: 지금 DATA_KEY로 TAGO 고속버스·시외버스 시간표가 받아지는지(서울경부→부산, 동서울→강릉 내일). 키는 파일에 안 씀."""
import os, json, datetime, urllib.request, urllib.parse
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
D = (datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))) + datetime.timedelta(days=1)).strftime('%Y%m%d')
def call(svc, op, **p):
    u = f"https://apis.data.go.kr/1613000/{svc}/{op}?serviceKey={urllib.parse.quote(K, safe='')}&_type=json&numOfRows=100&" + urllib.parse.urlencode(p)
    with urllib.request.urlopen(u, timeout=30) as r: d = json.loads(r.read().decode())
    h = d['response']['header']; it = (d['response']['body'].get('items') or {})
    it = it.get('item', []) if isinstance(it, dict) else []
    return h, (it if isinstance(it, list) else [it])
out = {'date': D}
for name, svc, op, a, b in [('exp_seoul_busan', 'ExpBusInfo', 'GetStrtpntAlocFndExpbusInfo', 'NAEK010', 'NAEK700'),
                            ('sub_dongseoul_gangneung', 'SuburbsBusInfo', 'GetStrtpntAlocFndSuberbsBusInfo', 'NAI0511601', 'NAI2551901')]:
    try:
        p = {'depTerminalId': a, 'depPlandTime': D}
        if b: p['arrTerminalId'] = b
        h, it = call(svc, op, **p); out[name] = {'header': h, 'n': len(it), 'sample': it[:3]}
    except Exception as e: out[name] = {'err': repr(e).replace(K, '***')[:300]}
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'bus_diag.json'), 'w'), ensure_ascii=False, indent=1)
print('버스 진단', {k: (v.get('n'), v.get('header', {}).get('resultCode'), v.get('err', '')[:80]) for k, v in out.items() if isinstance(v, dict)})
