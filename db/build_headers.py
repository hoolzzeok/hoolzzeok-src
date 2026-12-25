#!/usr/bin/env python3
"""v142 보안 헤더 + 외부 라이브러리 사본. build_all.sh 맨 끝에서 실행(모든 페이지가 만들어진 뒤).
- vendor/ 사본을 사이트에 복사(supabase-js MIT, SheetJS CE Apache-2.0, 라이선스 파일 함께)
- 페이지 안 스크립트(<script> 본문)의 sha256을 모아 CSP에 넣음 → 그 밖의 스크립트는 실행 안 됨
- Cloudflare Web Analytics(켜면 자동 삽입)도 허용"""
import base64, glob, hashlib, os, re, shutil, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/www.hoolzzeok.com'
SB = 'https://ppymgfvjtrtcatedhfxu.supabase.co'
os.makedirs(f'{OUT}/vendor', exist_ok=True)
for f in glob.glob('/home/claude/hoolzzeok_db/vendor/*'): shutil.copy(f, f'{OUT}/vendor/')
# v279: 안내·경비 쪽에서 계산기로 넘어갈 때 기다리지 않게 — 화면을 움직이거나 만진 사람만, 데이터 절약·느린 통신이 아니면 계산기 파일을 미리 받아 둠(/pre.js)
_ix = open(f'{OUT}/index.html', encoding='utf-8').read()
_app = re.findall(r'<script defer src="(app/[^"]+)"', _ix); _first = {k: u for u, k in re.findall(r'(app/first-([a-z]+)-[0-9a-f]+\.js)', _ix)}
assert len(_app) == 3, _app
open(f'{OUT}/pre.js', 'w', encoding='utf-8').write('(function(){var c=navigator.connection||{};if(c.saveData||/2g|3g/.test(c.effectiveType||"")||!window.fetch)return;var F=' + repr(_first).replace("'", '"') + ',L=document.documentElement.lang,k={"zh-Hant-TW":"zt","zh-Hans":"zh",ja:"ja",ko:""}[L],U=' + repr(_app).replace("'", '"')
    + ',on=0;if(k===undefined)k="en";if(F[k])U.unshift(F[k]);function go(){if(on)return;on=1;["scroll","pointerdown","touchstart"].forEach(function(e){removeEventListener(e,go)});(window.requestIdleCallback||setTimeout)(function(){U.forEach(function(u){try{fetch("/"+u,{priority:"low"}).catch(function(){})}catch(x){}})})}["scroll","pointerdown","touchstart"].forEach(function(e){addEventListener(e,go,{passive:true})})})();\n')
_n = 0
for f in glob.glob(f'{OUT}/**/*.html', recursive=True):
    r = os.path.relpath(f, OUT)
    if r == 'index.html' or r.split('/')[0] in ('s', 'embed', 'privacy', 'terms', 'notice'): continue
    t = open(f, encoding='utf-8').read()
    if 'http-equiv="refresh"' in t or 'src="/pre.js"' in t or '</body>' not in t or not re.search(r'href="(?:https://www\.hoolzzeok\.com)?/\?', t): continue
    i = t.rindex('</body>'); open(f, 'w', encoding='utf-8').write(t[:i] + '<script async src="/pre.js"></script>\n' + t[i:]); _n += 1
print('pre.js 넣은 쪽', _n)
hashes = set()
for f in glob.glob(f'{OUT}/**/*.html', recursive=True):
    for m in re.finditer(r'<script([^>]*)>(.*?)</script>', open(f, encoding='utf-8').read(), re.S):
        a, body = m.group(1), m.group(2)
        if 'src=' in a or 'ld+json' in a: continue
        hashes.add("'sha256-" + base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode() + "'")
CF = 'https://static.cloudflareinsights.com'
KAKAO_SDK = 'https://t1.kakaocdn.net'   # v217 카카오톡 공유(공식 JS SDK, SRI 고정 버전). 키가 없으면 불러오지 않음
def csp(frame):
    return '; '.join([
        "default-src 'self'",
        "script-src 'self' " + ' '.join(sorted(hashes)) + f" {CF} {KAKAO_SDK}",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        f"img-src 'self' data: blob: {SB}",
        f"connect-src 'self' {SB} {SB.replace('https', 'wss')} https://cloudflareinsights.com https://sharer.kakao.com https://kapi.kakao.com",
        "object-src 'none'", "base-uri 'self'", "form-action 'self'", f"frame-ancestors {frame}", "upgrade-insecure-requests"])
common = ('  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n'
          '  Strict-Transport-Security: max-age=31536000\n'
          '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n')
H = ('/img/*\n  Cache-Control: public, max-age=31536000, immutable\n'
     '/vendor/*\n  Cache-Control: public, max-age=31536000, immutable\n'
     '/app/*\n  Cache-Control: public, max-age=31536000, immutable\n'
     '/*\n' + common + '  X-Frame-Options: SAMEORIGIN\n  Content-Security-Policy: ' + csp("'self'") + '\n')
# 퍼가기(/embed)는 다른 사이트 안에 넣을 수 있게: 앞 규칙의 두 헤더를 먼저 떼고(파일 순서대로 적용), 다음 블록에서 새로 붙임
for path in ('/embed/*', '/embed/'):
    H += f'{path}\n  ! X-Frame-Options\n  ! Content-Security-Policy\n'
for path in ('/embed/*', '/embed/'):
    H += f'{path}\n  Content-Security-Policy: ' + csp('*') + '\n'
assert max(len(l) for l in H.split('\n')) < 2000   # Cloudflare: 한 줄 2,000자 제한
open(f'{OUT}/_headers', 'w').write(H)
print('headers: inline scripts', len(hashes), 'bytes', len(H))
