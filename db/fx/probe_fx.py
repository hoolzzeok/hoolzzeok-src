#!/usr/bin/env python3
"""v170 진단: GitHub 서버에서 서울외국환중개(smbs.biz) 매매기준율 페이지를 읽을 수 있는지 확인.
페이지 앞부분과 통화 줄을 $OUT_DIR/fx_probe.json 으로 남김(인증키 없음)."""
import os, re, json, time, urllib.request, urllib.parse
OUT = os.environ.get('OUT_DIR', '.'); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (hoolzzeok fx check; +https://www.hoolzzeok.com)', 'Accept-Language': 'ko-KR,ko;q=0.9'}
day = time.strftime('%Y-%m-%d', time.gmtime(time.time() + 9 * 3600))
URLS = {
 'today': 'http://www.smbs.biz/ExRate/TodayExRate.jsp',
 'calc': 'http://www.smbs.biz/ExRatePop/ExRateCalc.jsp',
 'calc_post': ('http://www.smbs.biz/ExRatePop/ExRateCalc.jsp', {'StrSch_sDate': day.replace('-', '.'), 'tongwha_code': 'USD'}),
 'std_xml_usd': f'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=USD_{day}_{day}',
 'std_xml_eur': f'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=EUR_{day}_{day}',
 'std_page': 'http://www.smbs.biz/ExRate/StdExRate.jsp',
}
res = {'day': day, 'pages': {}}
for k, u in URLS.items():
    try:
        if isinstance(u, tuple):
            req = urllib.request.Request(u[0], data=urllib.parse.urlencode(u[1]).encode(), headers=UA)
        else:
            req = urllib.request.Request(u, headers=UA)
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read(); ct = r.headers.get('Content-Type', '')
        enc = 'euc-kr' if re.search(rb'euc-kr', raw[:3000], re.I) or 'euc-kr' in ct.lower() else 'utf-8'
        t = raw.decode(enc, 'replace')
        txt = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', re.sub(r'(?is)<(script|style).*?</\1>', ' ', t)))
        rows = re.findall(r'(미국|USD|유로|EUR|일본|JPY|위안|CNH|CNY|대만|TWD)[^0-9]{0,40}([0-9]{1,3}(?:,[0-9]{3})*\.[0-9]{2})', txt)
        res['pages'][k] = {'ok': True, 'len': len(raw), 'ct': ct, 'enc': enc, 'rows': rows[:30], 'head': txt[:1500], 'raw_head': t[:1500],
                           'forms': re.findall(r'(?is)<(?:input|select)[^>]*name="([^"]+)"', t)[:30], 'dates': re.findall(r'20\d\d[.\-]\d\d[.\-]\d\d', txt)[:10]}
    except Exception as e:
        res['pages'][k] = {'ok': False, 'err': str(e)[:200]}
    print(k, res['pages'][k].get('ok'), res['pages'][k].get('len'), res['pages'][k].get('rows', '')[:6] if res['pages'][k].get('ok') else res['pages'][k].get('err'))
    time.sleep(1)
json.dump(res, open(os.path.join(OUT, 'fx_probe.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
