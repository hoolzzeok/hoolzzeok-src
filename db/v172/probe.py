#!/usr/bin/env python3
"""v172 준비: 새로 활용신청한 공공데이터 API의 주소·항목을 확인 (Actions diag 전용, 키는 환경변수, 결과에 키를 남기지 않음)"""
import os, re, json, urllib.request, urllib.parse
K = os.environ.get('DATA_KEY', '')
OUT = os.environ.get('OUT_DIR', os.path.dirname(os.path.abspath(__file__))); os.makedirs(OUT, exist_ok=True)
mask = lambda t: t.replace(K, '***').replace(urllib.parse.quote(K, safe=''), '***') if K else t
def get(u, n=200000):
    try:
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=40) as r: return mask(r.read(n).decode('utf-8', 'replace'))
    except Exception as e: return 'ERR ' + mask(str(e))[:300]
res = {}
for pid in ['15153650', '15012896', '15154921', '15013104']:
    h = get(f'https://www.data.go.kr/data/{pid}/openapi.do', 600000)
    urls = sorted(set(re.findall(r'https?://(?:apis?|api\.odcloud)\.data\.go\.kr/[A-Za-z0-9_/\-\.]+|https?://api\.odcloud\.kr/[A-Za-z0-9_/\-\.]+|https?://infuser\.odcloud\.kr/[^"\'\s<]+', h)))
    sw = ''
    m = re.search(r'swaggerJson\s*=\s*[`\'"]', h)
    if m: sw = h[m.end():m.end() + 30000]
    ctx = [h[max(0, x.start() - 200):x.start() + 400] for x in re.finditer(r'End\s*Point|요청주소|서비스URL|Base\s*URL|callBack|oas/docs', h)][:8]
    res[pid] = {'len': len(h), 'urls': urls[:40], 'swagger': sw, 'ctx': ctx}
# 표준데이터 공통 API 후보 직접 호출
for name, ep in [('park', 'tn_pubr_prkplce_info_api'), ('fest', 'tn_pubr_public_cultr_fstvl_api')]:
    for base in ['http://api.data.go.kr/openapi/', 'https://api.data.go.kr/openapi/']:
        r = get(f'{base}{ep}?serviceKey={K}&pageNo=1&numOfRows=3&type=json', 20000)
        res['try_' + name + '_' + base[:5]] = r[:3000]
        if r.startswith('{') and '"items"' in r: break
for u in [w for v in list(res.values()) if isinstance(v, dict) for w in v.get('urls', []) if 'apis.data.go.kr' in w][:12]:
    r = get(u + ('&' if '?' in u else '?') + f'serviceKey={K}&pageNo=1&numOfRows=3&type=json&resultType=json&_type=json', 20000)
    res['try_' + u] = r[:3000]
open(os.path.join(OUT, 'probe172.json'), 'w', encoding='utf-8').write(json.dumps(res, ensure_ascii=False, indent=1))
print('ok', {k: (v['len'] if isinstance(v, dict) else len(v)) for k, v in res.items()})
