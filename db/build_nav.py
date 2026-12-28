#!/usr/bin/env python3
"""v279 안내 쪽 위치 표시(빵 부스러기)와 '첫 한국 여행 안내' 링크. build_all.sh에서 안내 쪽을 다 만든 뒤, sitemap_dates.py 전에.
- 맨 위: 홈 › 구분 (눌러서 위로 감). 검색용 구조화 데이터 BreadcrumbList도 같은 내용으로(Google 문서 'Breadcrumb': 이름·주소·순서)
- 맨 아래(외국어): 첫 한국 여행 안내로 가는 길 — 전에는 언어마다 홈 한 곳에만 있었음"""
import glob, html, json, os, re, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/www.hoolzzeok.com'; SITE = 'https://www.hoolzzeok.com'
L = {   # 홈, 일정, 교통, 하루 경비, 이달의 한국, 첫 여행 안내, 위치 표시 이름
    'en': ['Korea trip planner', 'Itineraries', 'Train & bus fares', 'Daily costs', 'Korea this month', 'First trip to Korea: what to sort out before you go', 'Where you are', 'From the airport to the city in Korea'],
    'ja': ['韓国旅行プランナー', 'モデルコース', '列車・バス料金', '1日の予算', '今月の韓国', '初めての韓国旅行：出発前に準備すること', '現在のページ', '韓国の空港から市内への行き方'],
    'zh-tw': ['韓國自由行規劃', '行程', '火車・巴士票價', '每日花費', '本月韓國', '第一次去韓國：出發前要準備的事', '目前位置', '韓國機場到市區怎麼去'],
    'zh-cn': ['韩国自由行规划', '行程', '火车・巴士票价', '每日花费', '本月韩国', '第一次去韩国：出发前要准备的事', '当前位置', '韩国机场到市区怎么去'],
    'es': ['Planificar un viaje a Corea', 'Itinerarios', 'Tren y autobús', 'Gasto diario', 'Corea este mes', 'Primer viaje a Corea: lo que conviene tener listo antes de salir', 'Dónde estás', 'Del aeropuerto a la ciudad en Corea'],
    'fr': ['Préparer un voyage en Corée', 'Itinéraires', 'Train et bus', 'Budget par jour', 'La Corée ce mois-ci', 'Premier voyage en Corée : ce qu’il faut régler avant de partir', 'Vous êtes ici', 'De l’aéroport à la ville en Corée'],
    'de': ['Koreareise planen', 'Reiserouten', 'Zug und Bus', 'Tagesbudget', 'Korea in diesem Monat', 'Erste Koreareise: was du vor der Abreise erledigen solltest', 'Sie sind hier', 'Vom Flughafen in die Stadt in Korea']}
SEC = {'korea-itinerary': 1, 'korea-transport': 2, 'korea-travel-cost': 3, 'korea-this-month': 4}
DT = {'en': ['Day trips from Seoul', 'Day trips from Busan'], 'ja': ['ソウルから日帰り旅行', '釜山から日帰り旅行'], 'zh-tw': ['首爾近郊一日遊', '釜山近郊一日遊'], 'zh-cn': ['首尔近郊一日游', '釜山近郊一日游']}   # v285 build_daytrips.js
CSS = '<style>.crumb{font-size:15px;margin:-6px 0 14px;display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;color:#5D6672}.crumb a{color:#33409F;display:inline-flex;align-items:center;min-height:44px;text-decoration:none;font-weight:600}.crumb i{font-style:normal;opacity:.6}.crumb2{margin:26px 0 14px;display:flex;flex-wrap:wrap;gap:8px}.crumb2 a{color:#33409F;display:inline-flex;align-items:center;min-height:48px;padding:10px 16px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-weight:600;line-height:1.4}</style>'
e = lambda s: html.escape(s, quote=True)
n = m2 = nb = 0
# v285: 긴 안내 쪽에서 '계산하기'가 언제든 한눈에 보이게(본문 버튼이 안 보일 때만 아래에 나옴, db/guide_bar.js)
import hashlib
BAR = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'guide_bar.js'), encoding='utf-8').read(); open(f'{OUT}/guide.js', 'w', encoding='utf-8').write(BAR); BV = hashlib.sha1(BAR.encode()).hexdigest()[:8]
BCSS = '<style>#gobar{position:fixed;left:0;right:0;bottom:0;z-index:5;padding:10px max(16px,env(safe-area-inset-left)) calc(10px + env(safe-area-inset-bottom));background:rgba(247,248,250,.94);border-top:1px solid #DCE0E8}#gobar[hidden]{display:none}#gobar a{display:flex;align-items:center;justify-content:center;max-width:728px;min-height:52px;margin:0 auto;padding:10px 18px;background:#33409F;color:#fff;border-radius:14px;text-decoration:none;font-weight:700;font-size:17px;line-height:1.35;text-align:center}footer{padding-bottom:calc(96px + env(safe-area-inset-bottom))!important}html{scroll-behavior:smooth}#from{scroll-margin-top:16px}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}@media print{#gobar{display:none}}</style>'
def bar(t):
    global nb
    c = ('#from', '출발지 고르고 계산하기') if 'id="from"' in t else (lambda x: (x.group(1), re.sub(r'<[^>]+>', '', x.group(2)).strip()) if x else None)(re.search(r'<a class="cta" href="([^"]+)"[^>]*>(.*?)</a>', t, re.S))
    if c and 'id="gobar"' not in t: t = t.replace('</head>', BCSS + '</head>', 1).replace('</body>', f'<div id="gobar" hidden><a href="{c[0]}">{c[1]}</a></div><script src="/guide.js?v={BV}" defer></script></body>', 1); nb += 1
    return t
for f in sorted(glob.glob(f'{OUT}/gyeongbi/**/index.html', recursive=True) + glob.glob(f'{OUT}/seollal/index.html') + glob.glob(f'{OUT}/beotkkot/index.html') + glob.glob(f'{OUT}/yeonhyu/index.html') + [x for lg in L for x in glob.glob(f'{OUT}/{lg}/**/index.html', recursive=True)]):
    p = '/' + os.path.relpath(f, OUT)[:-len('index.html')]; seg = p.strip('/').split('/')
    t = open(f, encoding='utf-8').read()
    if 'http-equiv="refresh"' in t or 'class="crumb"' in t or '<main>' not in t: continue
    name = html.unescape(re.sub(r'<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', t, re.S).group(1))).strip()
    if seg[0] in ('gyeongbi', 'seollal', 'beotkkot', 'yeonhyu'): up = [('훌쩍 여행 경비 계산기', '/')] + ([('구간별 여행 경비', '/gyeongbi/')] if len(seg) > 1 or seg[0] != 'gyeongbi' else []); lab = '지금 위치'
    else:
        if len(seg) < 2: open(f, 'w', encoding='utf-8').write(bar(t)); continue
        X = L[seg[0]]; up = [(X[0], f'/{seg[0]}/')] + ([(X[SEC[seg[1]]], f'/{seg[0]}/{seg[1]}/')] if len(seg) > 2 and seg[1] in SEC else []); lab = X[6]
    for _, h in up: assert os.path.exists(f'{OUT}{h}index.html'), (p, h)
    nav = f'<nav class="crumb" aria-label="{e(lab)}">' + '<i aria-hidden="true">›</i>'.join(f'<a href="{h}">{e(x)}</a>' for x, h in up) + '</nav>\n'
    ld = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': x, 'item': SITE + h} for i, (x, h) in enumerate(up + [(name, p)])]}
    rb = '' if 'name="robots"' in t else '<meta name="robots" content="max-image-preview:large">'   # v283 검색 결과에 큰 사진을 써도 된다는 표시
    t = t.replace('<main>', '<main>' + nav, 1).replace('</head>', rb + '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('<', '\\u003c') + '</script>' + CSS + '</head>', 1)
    if seg[0] in L and seg[1] in ('korea-itinerary', 'korea-transport', 'korea-travel-cost', 'korea-this-month', 'korea-airport-transfer', 'day-trips-from-seoul', 'day-trips-from-busan', 'korea-lunar-new-year', 'korea-cherry-blossom', 'best-time-to-visit-korea') and '/korea-travel-essentials/' not in t:
        i = t.rindex('<p class="note">') if '<p class="note">' in t[t.index('<main>'):] else t.index('</main>')
        i = i if i > t.index('</main>') - 400 else t.index('</main>')
        t = t[:i] + f'<nav class="crumb2"><a href="/{seg[0]}/korea-travel-essentials/">{e(L[seg[0]][5])}</a>' + ('' if '/korea-airport-transfer/' in p + t else f'<a href="/{seg[0]}/korea-airport-transfer/">{e(L[seg[0]][7])}</a>') + ''.join(f'<a href="/{seg[0]}/day-trips-from-{c}/">{e(DT[seg[0]][j])}</a>' for j, c in enumerate(('seoul', 'busan')) if seg[0] in DT and seg[1] in ('korea-itinerary', 'korea-travel-cost') and len(seg) > 2 and c in seg[2].split('-') and f'/day-trips-from-{c}/' not in t) + '</nav>\n' + t[i:]; m2 += 1   # v281 공항에서 시내 가는 법도 같이
    t = bar(t)
    open(f, 'w', encoding='utf-8').write(t); n += 1
print('위치 표시', n, '첫 여행 안내 링크', m2, '아래 계산 줄', nb)
# 없는 주소로 들어온 사람에게: 빈 화면 대신 갈 곳을 보여 줌(wrangler.jsonc의 not_found_handling "404-page", 상태 코드는 404 그대로)
go = [('/gyeongbi/', '구간별 여행 경비', 'ko'), ('/en/', 'English', 'en'), ('/ja/', '日本語', 'ja'), ('/zh-tw/', '繁體中文', 'zh-Hant'), ('/zh-cn/', '简体中文', 'zh-Hans'), ('/es/', 'Español', 'es'), ('/fr/', 'Français', 'fr'), ('/de/', 'Deutsch', 'de')]
open(f'{OUT}/404.html', 'w', encoding='utf-8').write('<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>찾는 화면이 없어요 | 훌쩍</title><meta name="robots" content="noindex"><meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">'
    '<style>*{box-sizing:border-box}body{margin:0;background:#F7F8FA;color:#191F28;font:17px/1.65 -apple-system,"Apple SD Gothic Neo","Segoe UI","Noto Sans KR",system-ui,sans-serif;word-break:keep-all}main{max-width:560px;margin:0 auto;padding:56px max(16px,env(safe-area-inset-left)) 48px}img{display:block;width:88px;height:88px;border-radius:22px;margin:0 0 20px}h1{font-size:28px;line-height:1.35;margin:0 0 8px}p{margin:0 0 18px;color:#4A5260}.go{display:block;background:#33409F;color:#fff;padding:16px 22px;border-radius:14px;text-decoration:none;font-weight:700;text-align:center;font-size:18px}.go small{display:block;font-weight:400;font-size:14.5px;opacity:.9}ul{list-style:none;display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:18px 0 0}ul a{display:inline-flex;align-items:center;min-height:46px;padding:8px 15px;background:#fff;border-radius:12px;color:#33409F;text-decoration:none;font-weight:600;font-size:16px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05)}</style></head>\n'
    '<body><main><img src="/img/app-192.png" alt="" width="88" height="88"><h1>찾는 화면이 없어요</h1><p>주소가 바뀌었거나 잘못 적힌 것 같아요.<br><span lang="en">This page doesn’t exist. Start again below, or pick your language.</span></p><a class="go" href="/">훌쩍 처음 화면으로<small lang="en">Go to the trip cost calculator</small></a><ul>'
    + ''.join(f'<li><a href="{h}" lang="{l}">{x}</a></li>' for h, x, l in go) + '</ul></main></body></html>\n')
import shutil   # 사파리 등이 따로 찾는 아이콘(site/favicon.ico = app-192.png에서 한 번 만든 것)
shutil.copy('/home/claude/hoolzzeok_site/favicon.ico', f'{OUT}/favicon.ico')
