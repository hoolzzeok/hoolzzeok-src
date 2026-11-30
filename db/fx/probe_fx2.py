#!/usr/bin/env python3
"""v170 진단 2: smbs.biz 페이지 안의 스크립트가 환율을 어디서 불러오는지 찾고, 그 주소를 직접 호출해 봄."""
import os, re, json, time, urllib.request, urllib.parse
OUT = os.environ.get('OUT_DIR', '.'); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (hoolzzeok fx check; +https://www.hoolzzeok.com)', 'Accept-Language': 'ko-KR,ko;q=0.9'}
def get(u, data=None, ref=None):
    h = dict(UA)
    if ref: h['Referer'] = ref
    req = urllib.request.Request(u, data=urllib.parse.urlencode(data).encode() if data else None, headers=h)
    with urllib.request.urlopen(req, timeout=30) as r: raw = r.read()
    return raw.decode('euc-kr', 'replace')
res = {}
for k, u in [('today', 'http://www.smbs.biz/ExRate/TodayExRate.jsp'), ('calc', 'http://www.smbs.biz/ExRatePop/ExRateCalc.jsp')]:
    t = get(u)
    scripts = re.findall(r'(?is)<script[^>]*>(.*?)</script>', t)
    js = '\n'.join(s for s in scripts if re.search(r'ajax|\.jsp|xml|json|url', s, re.I))
    res[k] = {'jsp': sorted(set(re.findall(r'["\']([^"\']*\.jsp[^"\']*)["\']', t)))[:60], 'js': js[:6000],
              'srcs': re.findall(r'<script[^>]+src="([^"]+)"', t)[:20],
              'nums': re.findall(r'[0-9]{1,3},[0-9]{3}\.[0-9]{2}', t)[:20], 'tail': re.sub(r'\s+', ' ', t[-3000:])}
    time.sleep(1)
for k, u in [('xml_usd', 'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=USD_2026-11-27_2026-11-30'),
             ('xml_usd2', 'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=USD_2026-11-01_2026-11-30')]:
    try: res[k] = get(u, ref='http://www.smbs.biz/ExRate/StdExRate.jsp')[:2500]
    except Exception as e: res[k] = 'ERR ' + str(e)[:100]
    time.sleep(1)
json.dump(res, open(os.path.join(OUT, 'fx_probe2.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print({k: (len(v) if isinstance(v, str) else len(v['jsp'])) for k, v in res.items()})
