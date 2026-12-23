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
print('sitemap URLs',len(locs),'pages read',len(pages))
for k,v in sorted(issues.items(),key=lambda x:-len(x[1])):
    print(f'## {k}: {len(v)}')
    for x in v[:5]: print('   ',x)
