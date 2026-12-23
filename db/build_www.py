"""훌쩍 정식판(자체 도메인) 빌드: Claude 페이지용 index.html을 독립 웹페이지로 감싸고 img/와 기본 파일을 만든다.
Claude 전용 기능(AI 요원 질문, Claude 음성, 음성 입력, 후기 DB)은 window.claude가 없으면 자동으로 숨거나 기기 기능으로 바뀐다."""
import os, re, shutil, sys
SRC = '/home/claude/hoolzzeok_site'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/hoolzzeok_www'
SITE = 'https://www.hoolzzeok.com'
os.makedirs(OUT, exist_ok=True)
body = open(f'{SRC}/index.html', encoding='utf-8').read()
body = body.replace('<title>훌쩍</title>\n', '').replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
for key in [k for k in (os.environ.get('TOURAPI_KEY', '')[:16], os.environ.get('DATA_KEY', '')[:16]) if k] + ['serviceKey=']:   # 키는 파일에 적지 않고 환경변수에서만 비교
    assert key not in body, f'secret-like text found: {key}'
desc = '출발지와 도착지만 넣으면 교통·숙박·식비까지 국내여행 1인 경비가 바로 나와요. 쉽게 모드·외국어 지원.'   # 2026-12-07: 네이버 권장 80자 이내
head = f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>훌쩍 | 국내여행 경비 계산기</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{SITE}/">
<link rel="alternate" hreflang="en" href="{SITE}/en/">
<link rel="alternate" hreflang="ja" href="{SITE}/ja/">
<link rel="alternate" hreflang="es" href="{SITE}/es/">
<link rel="alternate" hreflang="fr" href="{SITE}/fr/">
<link rel="alternate" hreflang="de" href="{SITE}/de/">
<link rel="alternate" hreflang="zh-Hant-TW" href="{SITE}/zh-tw/">
<link rel="alternate" hreflang="zh-Hans" href="{SITE}/zh-cn/">
<link rel="alternate" hreflang="ko" href="{SITE}/">
<link rel="alternate" hreflang="x-default" href="{SITE}/en/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="훌쩍">
<meta property="og:title" content="훌쩍 | 국내여행, 얼마 들까?">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}/">
<meta property="og:locale" content="ko_KR">
<meta property="og:image" content="{SITE}/img/og-ko.png?v=3">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="훌쩍 — 여행 경비, 딸깍. 출발·도착만 고르면 교통·숙박·식비가 바로 나와요">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}/img/og-ko.png?v=3">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/img/apple-touch-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="훌쩍">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#F2F4F6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E1013" media="(prefers-color-scheme: dark)">
<meta name="naver-site-verification" content="d8f46a25f8edebbe20448fe0b5b4d7b45c6ebd60" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebApplication","name":"훌쩍","alternateName":"Hoolzzeok","url":"{SITE}/","applicationCategory":"TravelApplication","operatingSystem":"Web","inLanguage":["ko","en","ja","zh"],"description":"{desc}","offers":{{"@type":"Offer","price":"0","priceCurrency":"KRW"}}}}</script>
<style>:root{{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0;font:14px system-ui,sans-serif}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
</head>
<body>
'''
import json as _j
_sc = _j.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'supa_config.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'supa_config.json')) else {'on': False, 'url': '', 'key': ''}
assert 'service_role' not in _j.dumps(_sc), 'service_role key must never go in the site'
def _kjs():
    """카카오 JavaScript 키(공개용). 환경변수 KAKAO_JS_KEY가 우선. 없으면 이미 배포된 사이트에 들어 있던 값을 그대로 씀
    → GitHub Secrets에만 넣어도 Claude가 손으로 빌드할 때 키가 빠지지 않음"""
    k = os.environ.get('KAKAO_JS_KEY', '').strip()
    if k: return k
    try:
        import re as _re
        m = _re.search(r'"kjs": "([0-9a-f]{20,40})"', open(os.path.join(OUT, 'index.html'), encoding='utf8').read())
        return m.group(1) if m else ''
    except Exception:
        return ''
head = head.replace('<body>', '<body>\n<script>window.HZ_SUPA=' + _j.dumps({'on': bool(_sc.get('on')), 'url': _sc.get('url', ''), 'key': _sc.get('key', ''), 'providers': _sc.get('providers', ['google']), 'fb': bool(_sc.get('feedback')), 'hp': bool(_sc.get('helpful')), 'ph': bool(_sc.get('photos')), 'ct': bool(_sc.get('count')), 'wr': bool(_sc.get('wrong')), 'kjs': _kjs()}) + ';</script>', 1)
open(f'{OUT}/index.html', 'w', encoding='utf-8').write(head + body + '\n<nav class="sfoot" aria-label="더 보기"><div class="sfoot-row sfoot-app" hidden><button type="button" id="pwa-add">홈 화면에 앱으로 추가</button></div><div class="sfoot-row sfoot-gb"><a href="/gyeongbi/">구간별 경비 보기 (서울→부산 등)</a></div><div class="sfoot-row"><a href="/en/" lang="en">English</a><a href="/ja/" lang="ja">日本語</a><a href="/zh-tw/" lang="zh-Hant">繁體中文</a><a href="/zh-cn/" lang="zh-Hans">简体中文</a><a href="/es/" lang="es">Español</a><a href="/fr/" lang="fr">Français</a><a href="/de/" lang="de">Deutsch</a></div><div class="sfoot-row"><a href="/en/korea-travel-essentials/" lang="en">First trip to Korea</a><a href="/en/korea-itinerary/" lang="en">Korea itineraries</a><a href="/en/korea-transport/" lang="en">Train &amp; bus fares</a></div><div class="sfoot-row sfoot-legal"><a href="/privacy/">개인정보 처리방침</a><a href="/terms/">이용약관</a><a href="/privacy/en/">Privacy</a></div><p class="sfoot-mail"><span class="sfoot-ko">문의 </span><a href="mailto:help@hoolzzeok.com">help@hoolzzeok.com</a></p></nav>\n</body>\n</html>\n')
# v113: 지자체 누리집 끼워 넣기 화면 (검색 노출 안 함, 로그인·후기 끔)
os.makedirs(f'{OUT}/embed', exist_ok=True)
eh = head.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/">\n<meta name="robots" content="noindex">')
eh = re.sub(r'<script>window.HZ_SUPA=.*?</script>', '<script>window.HZ_SUPA={"on":false};window.HZ_EMBED=1;</script>', eh, flags=re.S)
eh = eh.replace('<title>훌쩍 | 국내여행 경비 계산기</title>', '<title>여행 경비 계산기 | 훌쩍</title>')
open(f'{OUT}/embed/index.html', 'w', encoding='utf-8').write(eh + body.replace('src="img/', 'src="/img/').replace('"img/', '"/img/') + '\n</body>\n</html>\n')
# v242: 보낸 링크(/s/)로 연 횟수를 방문 통계(경로별)로 볼 수 있게 같은 화면을 /s/에도 둠(검색 노출 안 함)
os.makedirs(f'{OUT}/s', exist_ok=True)
sh = head.replace(f'<link rel="canonical" href="{SITE}/">', f'<link rel="canonical" href="{SITE}/">\n<meta name="robots" content="noindex">')
open(f'{OUT}/s/index.html', 'w', encoding='utf-8').write(sh + body.replace('src="img/', 'src="/img/').replace('"img/', '"/img/') + '\n</body>\n</html>\n')
# v244: 외국어로 보낸 링크는 /s/en/ — 미리보기 카드가 영어로 뜨게(화면 언어는 주소의 lang으로)
import re as _re
se = _re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Hoolzzeok | What will your Korea trip cost?">', sh)
se = _re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Pick where you start and where you go. Transport, stays and meals are added up for you. Free, no sign-up.">', se)
se = _re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="Hoolzzeok: Korea trip costs at a glance">', se)
se = se.replace('og-ko.png?v=3', 'og-en.png?v=3').replace('og-ko.png', 'og-en.png').replace('<meta property="og:locale" content="ko_KR">', '<meta property="og:locale" content="en_US">')
os.makedirs(f'{OUT}/s/en', exist_ok=True)
open(f'{OUT}/s/en/index.html', 'w', encoding='utf-8').write(se + body.replace('src="img/', 'src="/img/').replace('"img/', '"/img/') + '\n</body>\n</html>\n')
# v272: 일본어·번체·간체로 보낸 링크도 그 말로 된 미리보기 카드(그림 og-ja/zt/zh)
for _k, _loc, _t, _d, _a in [('ja', 'ja_JP', 'Hoolzzeok | 韓国旅行の費用、ひと目で', '出発地と行き先を選ぶだけで、交通・宿・食事をまとめて計算。無料・登録不要。', 'Hoolzzeok：韓国旅行の費用をひと目で'),
                             ('zt', 'zh_TW', 'Hoolzzeok | 韓國旅行花費，一眼看懂', '選好出發地和目的地，交通、住宿、餐費一次算好。免費、免註冊。', 'Hoolzzeok：韓國旅行花費一眼看懂'),
                             ('zh', 'zh_CN', 'Hoolzzeok | 韩国旅行花费，一目了然', '选好出发地和目的地，交通、住宿、餐费一次算好。免费、无需注册。', 'Hoolzzeok：韩国旅行花费一目了然')]:
    sx = _re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{_t}">', se)
    sx = _re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{_d}">', sx)
    sx = _re.sub(r'<meta property="og:image:alt" content="[^"]*">', f'<meta property="og:image:alt" content="{_a}">', sx)
    sx = sx.replace('og-en.png', f'og-{_k}.png').replace('<meta property="og:locale" content="en_US">', f'<meta property="og:locale" content="{_loc}">')
    os.makedirs(f'{OUT}/s/{_k}', exist_ok=True)
    open(f'{OUT}/s/{_k}/index.html', 'w', encoding='utf-8').write(sx + body.replace('src="img/', 'src="/img/').replace('"img/', '"/img/') + '\n</body>\n</html>\n')
open(f'{OUT}/llms.txt', 'w', encoding='utf-8').write(f'''# 훌쩍 (Hoolzzeok)

> 국내여행 1인 예상 경비 계산기. 출발지·도착지·박수·인원·이동 수단으로 교통·숙박·식비·현지 교통·체험·기념품을 계산한다. 버스 요금은 국토교통부 TAGO 실제 요금, 식비는 한국소비자원 참가격, 날씨는 기상청 평년값, 반값여행은 한국관광공사 공식 안내 기준. 금액은 예상치다.

## 구간별 1박 2일 경비
- [전체 목록]({SITE}/gyeongbi/): 서울·부산·대구 등 10개 도시 출발 구간별, 교통 방법별·여행 스타일별 1인 경비

## 계산기
- [훌쩍 계산기]({SITE}/): 주소 형식 {SITE}/?from=seoul&to=gangneung&nights=1&people=2

## For international visitors (English, 日本語, 繁體中文, 简体中文, Español, Français, Deutsch)
Free Korea trip cost planner. No sign-up, no Korean phone number. Costs shown in USD/EUR, JPY, TWD or CNY, from Korea's public transport (TAGO, Korail) and tourism data. Prices are estimates.
- [Korea trip planner (English)]({SITE}/en/): itineraries, transport fares, daily costs
- [Korea itineraries with day-by-day cost]({SITE}/en/korea-itinerary/): 3 to 7 days, Seoul, Busan, Gyeongju, Jeonju, Gangneung, Jeju
- [Train and bus fares between Korean cities]({SITE}/en/korea-transport/): KTX and express bus fares, times, trains per day
- [How much a day in Korea costs, by city]({SITE}/en/korea-travel-cost/): Seoul, Busan, Jeju, Gyeongju, Jeonju, Gangneung, Sokcho, Yeosu
- [First trip to Korea: entry, transport cards, maps, SIM, money]({SITE}/en/korea-travel-essentials/): checked against official sources, with dates
- [日本語]({SITE}/ja/) · [繁體中文]({SITE}/zh-tw/) · [简体中文]({SITE}/zh-cn/) · [Español]({SITE}/es/) · [Français]({SITE}/fr/) · [Deutsch]({SITE}/de/)
- In-app: {SITE}/?lang=en (also ja, zh, zh-tw)
''')
if os.path.isdir(f'{OUT}/img'): shutil.rmtree(f'{OUT}/img')
shutil.copytree(f'{SRC}/img', f'{OUT}/img')
m = re.search(r'<svg class="logo-mark"[^>]*>(.*?)</svg>', body, re.S)
fav = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' + (m.group(1).replace('var(--accent)', '#33409F') if m else '<circle cx="100" cy="100" r="98" fill="#33409F"/>') + '</svg>'
open(f'{OUT}/favicon.svg', 'w', encoding='utf-8').write(fav)
# v261: 홈 화면 앱(PWA). 주소창 없이 전체 화면으로 열림
_man = {"id": "/", "name": "훌쩍 · 국내여행 경비 계산", "short_name": "훌쩍", "description": "출발·도착만 고르면 교통·숙박·식비가 바로 나와요",
        "lang": "ko", "dir": "ltr", "start_url": "/", "scope": "/", "display": "standalone", "orientation": "portrait",
        "background_color": "#F2F4F6", "theme_color": "#F2F4F6", "categories": ["travel"],
        "icons": [{"src": "/img/app-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                  {"src": "/img/app-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                  {"src": "/img/app-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
                  {"src": "/img/app-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
open(f'{OUT}/manifest.webmanifest', 'w', encoding='utf-8').write(_j.dumps(_man, ensure_ascii=False, indent=1))
open(f'{OUT}/robots.txt', 'w').write(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
open(f'{OUT}/sitemap.xml', 'w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>{SITE}/</loc><lastmod>{__import__('datetime').datetime.now(__import__('datetime').timezone.utc).date().isoformat()}</lastmod></url>\n</urlset>\n')
open(f'{OUT}/_headers', 'w').write('/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/embed/*\n  ! X-Frame-Options\n  Content-Security-Policy: frame-ancestors *\n/embed/\n  ! X-Frame-Options\n  Content-Security-Policy: frame-ancestors *\n')
open(f'{OUT}/README.md', 'w', encoding='utf-8').write('# 훌쩍 (hoolzzeok.com)\n\n국내여행 1인 경비 계산 사이트. 정적 파일만 있으며 Cloudflare Pages가 이 저장소를 그대로 배포합니다.\n\n- index.html: 사이트 전체 (데이터 포함)\n- img/: 관광공사 사진 (공공누리 1유형, 출처 표시)\n- 빌드 명령 없음, 출력 폴더는 저장소 최상위(/)\n')
print('built', OUT, os.path.getsize(f'{OUT}/index.html'), len(os.listdir(f'{OUT}/img')), 'imgs')
