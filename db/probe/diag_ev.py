#!/usr/bin/env python3
"""v228 진단: 전기차 충전소 API 등록 확인."""
import os, json, urllib.request, urllib.parse, urllib.error
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp'); out = {}
for k, p, z in [('info51', 'B552584/EvCharger/getChargerInfo', '51'), ('info11', 'B552584/EvCharger/getChargerInfo', '11'), ('stat', 'B552584/EvCharger/getChargerStatus', '51')]:
    u = f'https://apis.data.go.kr/{p}?serviceKey={urllib.parse.quote(K, safe="")}&pageNo=1&numOfRows=3&zcode={z}&dataType=JSON'
    try:
        with urllib.request.urlopen(u, timeout=40) as r: out[k] = [r.status, r.read().decode('utf-8', 'replace')[:900].replace(K, '***')]
    except urllib.error.HTTPError as e: out[k] = [e.code, e.read().decode('utf-8', 'replace')[:300].replace(K, '***')]
    except Exception as e: out[k] = [0, repr(e)[:200].replace(K, '***')]
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'ev_diag.json'), 'w'), ensure_ascii=False, indent=1)
print('전기차 진단', {k: v[0] for k, v in out.items()})
