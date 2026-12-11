"""v247: 처리방침 '쿠키 없이' 확인 — 실제 사이트와 Cloudflare 방문 통계가 쿠키를 심는지 본다(값은 저장하지 않고 이름만).
GitHub Actions에서 run-now 'diag:diag/cookie_check' 로 실행. 결과: OUT_DIR/cookie_check.json"""
import json, os, re, urllib.request, urllib.error
OUT = os.environ.get('OUT_DIR', '.')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
res = {}
def hit(url, method='GET', data=None, hdr=None):
    h = {'User-Agent': UA, 'Accept': '*/*'}
    h.update(hdr or {})
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        r = urllib.request.urlopen(req, timeout=30); st, hs, body = r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        st, hs, body = e.code, e.headers, e.read()
    except Exception as e:
        return {'error': str(e)[:200]}
    sc = hs.get_all('Set-Cookie') or []
    return {'status': st, 'set_cookie_names': [c.split('=', 1)[0].strip() for c in sc], 'set_cookie_attrs': [';'.join(x.strip().split('=')[0] for x in c.split(';')[1:]) for c in sc], 'bytes': len(body), '_body': body}
for u in ['https://www.hoolzzeok.com/', 'https://hoolzzeok.com/', 'https://www.hoolzzeok.com/s/', 'https://www.hoolzzeok.com/s/en/', 'https://www.hoolzzeok.com/privacy/']:
    r = hit(u, hdr={'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'ko-KR,ko;q=0.9'}); b = r.pop('_body', b''); res[u] = r
    if u.endswith('.com/') and 'www' in u:
        t = b.decode('utf-8', 'ignore')
        res['page_scripts'] = sorted(set(re.findall(r'<script[^>]+src="([^"]+)"', t)))[:30]
        res['page_beacon_mentions'] = [t[max(0, m.start() - 80):m.end() + 120] for m in re.finditer(r'cloudflareinsights|cf-beacon|cdn-cgi/rum', t)][:3]
        res['page_document_cookie_mentions'] = len(re.findall(r'document\.cookie', t))
bu = next((x for x in res.get('page_scripts', []) if 'cloudflareinsights' in x), 'https://static.cloudflareinsights.com/beacon.min.js'); res['beacon_url'] = bu
bj = hit(bu); body = bj.pop('_body', b''); res['beacon_js'] = bj
t = body.decode('utf-8', 'ignore')
res['beacon_js_cookie_mentions'] = [t[max(0, m.start() - 60):m.end() + 60] for m in re.finditer(r'cookie', t, re.I)][:10]
res['beacon_js_storage_mentions'] = len(re.findall(r'localStorage|sessionStorage', t))
rum2 = hit('https://www.hoolzzeok.com/cdn-cgi/rum', 'POST', b'{}', {'Content-Type': 'application/json', 'Origin': 'https://www.hoolzzeok.com'}); rum2.pop('_body', None); res['site_rum_post'] = rum2
rum = hit('https://cloudflareinsights.com/cdn-cgi/rum', 'POST', b'{}', {'Content-Type': 'application/json', 'Origin': 'https://www.hoolzzeok.com'}); rum.pop('_body', None); res['rum_post'] = rum
os.makedirs(OUT, exist_ok=True)
json.dump(res, open(os.path.join(OUT, 'cookie_check.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False)[:3000])
