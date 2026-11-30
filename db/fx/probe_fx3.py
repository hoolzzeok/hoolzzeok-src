#!/usr/bin/env python3
"""v170 진단 3: 환율계산기(searchDate)·기간별 XML의 실제 숫자가 어디 있는지."""
import os, re, json, urllib.request, urllib.parse, time
OUT = os.environ.get('OUT_DIR', '.'); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (hoolzzeok fx check; +https://www.hoolzzeok.com)', 'Referer': 'http://www.smbs.biz/ExRatePop/ExRateCalc.jsp'}
def get(u, data=None):
    req = urllib.request.Request(u, data=urllib.parse.urlencode(data).encode() if data else None, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r: return r.read().decode('euc-kr', 'replace')
res = {}
for k, u, d in [('calc_get', 'http://www.smbs.biz/ExRatePop/ExRateCalc.jsp?searchDate=20261127', None),
                ('calc_post', 'http://www.smbs.biz/ExRatePop/ExRateCalc.jsp', {'searchDate': '20261127', 'StrSch_Year': '2026', 'StrSch_Month': '11', 'StrSch_Day': '27'})]:
    t = get(u, d)
    body = re.sub(r'(?is)<script.*?</script>', ' ', t)
    res[k] = {'options': re.findall(r'(?is)<option[^>]*value="([^"]*)"[^>]*>([^<]{0,40})', t)[:80],
              'hidden': re.findall(r'(?is)<input[^>]*type="hidden"[^>]*>', t)[:40],
              'decs': re.findall(r'[0-9][0-9,]{0,6}\.[0-9]{2,5}', body)[:80],
              'tds': [re.sub(r'\s+', ' ', x).strip() for x in re.findall(r'(?is)<td[^>]*>(.*?)</td>', body)][:120],
              'jsdecs': re.findall(r'[A-Z]{3}[^0-9\n]{0,30}([0-9]{1,4}\.[0-9]{2,5})', t)[:40]}
    time.sleep(1)
for k, u in [('xml', 'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=USD_2026-11-01_2026-11-30'),
             ('xml_b', 'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value=USD_20261101_20261130')]:
    t = get(u); res[k] = {'len': len(t), 'sets': re.findall(r"<set[^>]*>", t)[:40], 'tail': t[-1500:]}
    time.sleep(1)
json.dump(res, open(os.path.join(OUT, 'fx_probe3.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok')
