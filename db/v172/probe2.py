#!/usr/bin/env python3
"""v172 준비 2: 휴게음식점(/info)·주차장 표준데이터 호출 확인 (Actions diag 전용, 키는 결과에 안 남김)"""
import os, re, json, urllib.request, urllib.parse
K = os.environ.get('DATA_KEY', '')
OUT = os.environ.get('OUT_DIR', os.path.dirname(os.path.abspath(__file__))); os.makedirs(OUT, exist_ok=True)
mask = lambda t: t.replace(K, '***').replace(urllib.parse.quote(K, safe=''), '***') if K else t
def get(u, n=300000):
    try:
        req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=40) as r: return mask(r.read(n).decode('utf-8', 'replace'))
    except urllib.error.HTTPError as e:
        try: body = e.read(3000).decode('utf-8', 'replace')
        except Exception: body = ''
        return 'ERR ' + str(e.code) + ' ' + mask(body)[:1500]
    except Exception as e: return 'ERR ' + mask(str(e))[:300]
q = lambda d: urllib.parse.urlencode(d, safe='[]:')
res = {}
for keyform in ['raw', 'enc']:
    kk = K if keyform == 'raw' else urllib.parse.quote(K, safe='')
    base = 'https://apis.data.go.kr/1741000/rest_cafes/info?serviceKey=' + kk + '&'
    res['cafe_total_' + keyform] = get(base + q({'pageNo': 1, 'numOfRows': 3, 'returnType': 'json'}), 20000)[:4000]
    res['cafe_gn_' + keyform] = get(base + q({'pageNo': 1, 'numOfRows': 5, 'returnType': 'json', 'cond[ROAD_NM_ADDR::LIKE]': '강릉시', 'cond[SALS_STTS_CD::EQ]': '01'}), 40000)[:9000]
    for b in ['http://api.data.go.kr/openapi/tn_pubr_prkplce_info_api?', 'https://api.data.go.kr/openapi/tn_pubr_prkplce_info_api?', 'https://apis.data.go.kr/B553881/Parking/PrkSttusInfo?']:
        res['park_' + keyform + '_' + b[:40]] = get(b + 'serviceKey=' + kk + '&' + q({'pageNo': 1, 'numOfRows': 3, 'type': 'json'}), 20000)[:3000]
h = get('https://www.data.go.kr/data/15012896/openapi.do', 800000)
res['park_page_ctx'] = [h[max(0, m.start() - 300):m.start() + 300] for m in re.finditer(r'prkplce|tn_pubr|swagger|End ?Point', h)][:10]
h = get('https://www.data.go.kr/data/15153650/fileData.do', 800000)
res['marine_page_ctx'] = [h[max(0, m.start() - 200):m.start() + 300] for m in re.finditer(r'openapi\.do|apis\.data\.go\.kr|fileDownload|atchFileId', h)][:10]
open(os.path.join(OUT, 'probe172b.json'), 'w', encoding='utf-8').write(json.dumps(res, ensure_ascii=False, indent=1))
print('ok')
