#!/usr/bin/env python3
"""v228 진단 4: 비행기 날짜 조건(schDate)·최대 줄 수, 여객선 내일 운항표·울릉/제주 항로 이름·상태 값 종류."""
import os, json, datetime, urllib.request, urllib.parse, urllib.error, collections
K = os.environ.get('DATA_KEY', '').strip(); OUT = os.environ.get('OUT_DIR', '/tmp')
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
T = now.strftime('%Y%m%d'); T1 = (now + datetime.timedelta(days=1)).strftime('%Y%m%d'); Y = (now - datetime.timedelta(days=1)).strftime('%Y%m%d')
def call(path, **q):
    u = f'https://apis.data.go.kr/{path}?serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode(q)
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=60) as r:
            return r.status, r.read().decode('utf-8', 'replace').replace(K, '***')
    except urllib.error.HTTPError as e: return e.code, e.read().decode('utf-8', 'replace')[:300].replace(K, '***')
    except Exception as e: return 0, repr(e)[:200].replace(K, '***')
def items(body):
    try:
        j = json.loads(body); b = j['response']['body']; it = (b.get('items') or {}).get('item') or []
        return (it if isinstance(it, list) else [it]), {k: v for k, v in b.items() if k != 'items'}
    except Exception: return [], {'raw': body[:200]}
out = {}
for k, q in [('gmp_cju_date', {'schDeptCityCode': 'GMP', 'schArrvCityCode': 'CJU', 'schDate': T1}), ('gmp_cju_nodate', {'schDeptCityCode': 'GMP', 'schArrvCityCode': 'CJU'}),
             ('gmp_cju_1000', {'schDeptCityCode': 'GMP', 'schArrvCityCode': 'CJU', 'schDate': T1, 'numOfRows': 1000})]:
    q.setdefault('numOfRows', 100)
    st, b = call('B551178/flight-schedule/dom', pageNo=1, type='json', **q)
    it, meta = items(b)
    out[k] = [st, meta, len(it), sorted({(x.get('domesticStdate', '')[:10], x.get('domesticEddate', '')[:10], x.get('arrivalcityCode')) for x in it})[:12], it[:1]]
for day, key in [(T, 'today'), (T1, 'tomorrow'), (Y, 'yesterday')]:
    allit = []
    for p in range(1, 12):
        st, b = call('B554035/oprt-schd-info-v2/get-oprt-schd-info-v2', pageNo=p, numOfRows=100, dataType='JSON', rlvtYmd=day)
        it, meta = items(b); allit += it
        if len(it) < 100: break
    out['ferry_' + key] = {'n': len(allit), 'meta': meta,
        'se': collections.Counter(x.get('nvg_se_nm') for x in allit).most_common(), 'stts': collections.Counter(x.get('nvg_stts_nm') for x in allit).most_common(),
        'cntrl': collections.Counter(x.get('cntrl_rsn_nm') for x in allit).most_common(8), 'nnavi': collections.Counter(x.get('nnavi_rsn_nm') for x in allit).most_common(8),
        'our': [[x.get('sail_tm'), x.get('psnshp_nm'), x.get('oport_nm'), x.get('dest_nm'), x.get('lcns_seawy_nm'), x.get('nvg_se_nm'), x.get('nvg_stts_nm'), x.get('cntrl_rsn_nm'), x.get('nnavi_rsn_nm'), x.get('cnls_etc_rsn')]
                for x in allit if any(w in (x.get('lcns_seawy_nm') or '') + (x.get('oport_nm') or '') + (x.get('dest_nm') or '') for w in ('울릉', '도동', '사동', '저동', '제주', '독도'))]}
os.makedirs(OUT, exist_ok=True); json.dump(out, open(os.path.join(OUT, 'new4.json'), 'w'), ensure_ascii=False, indent=1)
print('진단4 끝')
