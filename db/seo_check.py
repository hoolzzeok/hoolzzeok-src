# v263 검색 노출 점검: python3 tests/seo.py <사이트 폴더> — 사이트맵 쪽마다 제목·설명·canonical·hreflang 짝·JSON-LD 확인
import os,re,json,html,collections,sys
ROOT=sys.argv[1]; SITE='https://www.hoolzzeok.com'
sm=open(f'{ROOT}/sitemap.xml').read()
locs=re.findall(r'<loc>([^<]+)</loc>',sm)
def path_of(u):
    p=u.replace(SITE,'')
    if p.endswith('/'): p+='index.html'
    return ROOT+p
issues=collections.defaultdict(list); titles=collections.defaultdict(list); descs=collections.defaultdict(list)
pages={}
for u in locs:
    f=path_of(u)
    if not os.path.exists(f): issues['sitemap URL has no file'].append(u); continue
    s=open(f,encoding='utf-8').read(); pages[u]=s
    t=re.search(r'<title>(.*?)</title>',s,re.S); d=re.search(r'<meta name="description" content="([^"]*)"',s)
    c=re.search(r'<link rel="canonical" href="([^"]+)"',s)
    if not t: issues['no title'].append(u)
    else:
        tt=html.unescape(t.group(1)).strip(); titles[tt].append(u)
        if len(tt)>70: issues['title > 70 chars'].append(f'{len(tt)} {u}')
    if not d: issues['no description'].append(u)
    else:
        dd=html.unescape(d.group(1)).strip(); descs[dd].append(u)
        if len(dd)<50: issues['description < 50 chars'].append(f'{len(dd)} {u}')
        if len(dd)>160: issues['description > 160 chars'].append(f'{len(dd)} {u}')
    if not c: issues['no canonical'].append(u)
    elif c.group(1)!=u: issues['canonical != sitemap URL'].append(f'{u} -> {c.group(1)}')
    if re.search(r'<meta name="robots" content="[^"]*noindex',s): issues['noindex page in sitemap'].append(u)
    if not re.search(r'<h1[\s>]',s) and u!=SITE+'/': issues['no h1'].append(u)
    # v270: 기차가 없는 구간(제주·속초) 제목에 KTX가 붙으면 안 됨
    if t and 'KTX' in t.group(1) and re.search(r'/korea-transport/[^/]*(jeju|sokcho)',u): issues['KTX in title of a route with no train'].append(u)
    # v265: 템플릿 값이 비어 링크·글자에 [object Object]·undefined·NaN이 찍힌 경우
    bad=re.findall(r'(?:href="[^"]*|>[^<]*)(?:\[object |undefined|NaN\b)',re.sub(r'<script.*?</script>','',s,flags=re.S))
    if bad: issues['broken template value ([object/undefined/NaN)'].append(f'{len(bad)} {u}')
    for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):
        try: json.loads(j)
        except Exception as e: issues['JSON-LD parse error'].append(f'{u} {e}')
    # hreflang reciprocity
    for lang,href in re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"',s):
        if href==u: continue
        if href.startswith(SITE):
            tf=path_of(href.split('?')[0])
            if not os.path.exists(tf): issues['hreflang target missing'].append(f'{u} -> {href}')
            else:
                ts=open(tf,encoding='utf-8').read()
                if u not in ts: issues['hreflang not reciprocal'].append(f'{u} <- {href}')
for k,v in titles.items():
    if len(v)>1: issues['duplicate title'].append(f'{len(v)}x "{k[:60]}" e.g. {v[0]}')
for k,v in descs.items():
    if len(v)>1: issues['duplicate description'].append(f'{len(v)}x e.g. {v[0]} | {v[1]}')
# v277: 숫자 맞는지 — 목록 금액 = 눌러 들어간 쪽 금액, 표 항목 합 = 합계, 사이트맵 수정일이 전부 같은 날이 아닌지
def plain(h): return re.sub(r'(\|\s*)+','|',re.sub(r'<[^>]+>','|',re.sub(r'<(script|style)\b.*?</\1>','',h,flags=re.S))).replace('\u00a0',' ')
def man(t):
    m=re.search(r'(?:(\d+)만)?\s*(?:(\d+)천)?\s*원',t); return int(m.group(1) or 0)*10000+int(m.group(2) or 0)*1000 if m else None
hub=pages.get(SITE+'/gyeongbi/','').replace('\u00a0',' ')
for rid,txt in re.findall(r'<a href="/gyeongbi/([a-z-]+)/">[^<]*</a>, (.*?)</li>',hub):
    pg=pages.get(f'{SITE}/gyeongbi/{rid}/'); 
    if not pg: continue
    h2=re.search(r'<h2>1박 2일 경비: 1인 약 ([^<]*)</h2>',pg.replace('\u00a0',' ')); v=man(re.sub(r'<[^>]+>','',txt).split('1인 약')[-1]); w=man(h2.group(1)) if h2 else None
    if v is None or v!=w: issues['list price != page price'].append(f'{rid} {v} / {w}')
for u,h in pages.items():   # v278: 표가 세로형(위 = 방법, 줄 = 항목). 교통·숙박·식비·현지 교통을 더한 값 = 합계
    if '/gyeongbi/' not in u or u.endswith('/gyeongbi/'): continue
    nt=0; city='-' not in u.split('/gyeongbi/')[1]   # v285 도착지 쪽(/gyeongbi/busan/)은 표 모양이 다름: 숙박·식비·현지 교통·입장료를 더한 값 = 1박 2일, 표 1개
    for t in re.findall(r'<table>.*?</table>',h,re.S):
        rows={re.sub(r'<[^>]+>','',a).strip():[int(re.sub(r'\D','',x) or 0) for x in re.findall(r'<td>(.*?)</td>',b,re.S)] for a,b in re.findall(r'<tr[^>]*><th scope="row">(.*?)</th>(.*?)</tr>',t,re.S)}
        if city and '1박 2일' in rows and '식비' in rows: rows={('합계' if k=='1박 2일' else k):v for k,v in rows.items() if k!='2박 3일'}
        if '합계' in rows and '식비' in rows:
            nt+=1; parts=[v for k,v in rows.items() if k!='합계']
            for c,tot in enumerate(rows['합계']):
                if abs(sum(p[c] for p in parts)-tot)>1: issues['table rows do not add up'].append(f'{u} 칸{c+1} {sum(p[c] for p in parts)} / {tot}')
    if nt!=(1 if city else 2): issues['cost tables missing'].append(f'{u} {nt}')
for lg in ('en','ja','zh-tw','zh-cn'):
    h=pages.get(f'{SITE}/{lg}/korea-itinerary/','')
    for href,price in re.findall(r'<a href="(/[a-z-]+/korea-itinerary/[^"]+/)">[^<]*</a>[^<\d]*([^<]*)<',h):
        pg=pages.get(SITE+href)
        if pg and price.strip() and re.sub(r'[^\d,]','',price) not in plain(pg): issues['list price != page price'].append(f'{href} {price}')
lm=collections.Counter(re.findall(r'<lastmod>([^<]*)',sm))
if len(locs)>50 and len(lm)<2: issues['every sitemap lastmod is the same day'].append(str(lm))
print('sitemap URLs',len(locs),'pages read',len(pages))
for k,v in sorted(issues.items(),key=lambda x:-len(x[1])):
    print(f'## {k}: {len(v)}')
    for x in v[:5]: print('   ',x)
