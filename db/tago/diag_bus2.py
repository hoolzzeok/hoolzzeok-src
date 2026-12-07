#!/usr/bin/env python3
"""v225 진단 2: TAGO 버스 시간표가 며칠 뒤까지·몇 줄까지 나오는지."""
import os, json, datetime, urllib.request, urllib.parse
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
def call(svc, op, dep, arr, D, n):
    u = f"https://apis.data.go.kr/1613000/{svc}/{op}?serviceKey={urllib.parse.quote(K, safe='')}&_type=json&numOfRows={n}&pageNo=1&" + urllib.parse.urlencode({'depTerminalId': dep, 'arrTerminalId': arr, 'depPlandTime': D})
    try:
        with urllib.request.urlopen(u, timeout=30) as r: raw = r.read().decode('utf-8', 'replace')
        d = json.loads(raw); b = d['response']['body']; it = b.get('items') or {}
        it = it.get('item', []) if isinstance(it, dict) else []
        it = it if isinstance(it, list) else [it]
        return {'code': d['response']['header'].get('resultCode'), 'total': b.get('totalCount'), 'n': len(it), 'first': it[0].get('depPlandTime') if it else None}
    except Exception as e: return {'err': repr(e).replace(K, '***')[:200]}
out = {}
for k in range(0, 9):
    D = (now + datetime.timedelta(days=k)).strftime('%Y%m%d')
    out[D] = {'exp100': call('ExpBusInfo', 'GetStrtpntAlocFndExpbusInfo', 'NAEK010', 'NAEK700', D, 100),
              'exp500': call('ExpBusInfo', 'GetStrtpntAlocFndExpbusInfo', 'NAEK010', 'NAEK700', D, 500),
              'sub100': call('SuburbsBusInfo', 'GetStrtpntAlocFndSuberbsBusInfo', 'NAI0511601', 'NAI2551901', D, 100)}
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'bus_diag2.json'), 'w'), ensure_ascii=False, indent=1)
print('진단2', {k: (v['exp100'].get('n'), v['exp500'].get('n'), v['sub100'].get('n')) for k, v in out.items()})
