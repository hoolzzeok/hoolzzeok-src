#!/usr/bin/env python3
"""v277 사이트맵 수정일(lastmod)과 구조화 데이터 수정일(dateModified)을 '내용이 정말 바뀐 날'로 맞춤.
  쓰는 법: python3 sitemap_dates.py [사이트 폴더] [--today YYYY-MM-DD]   (모든 페이지를 만든 뒤, build_headers.py 전에)
  왜: 만들 때마다 모든 쪽을 '오늘'로 적으면 구글은 lastmod를 믿지 않고 무시함
      (구글 문서 'Build and submit a sitemap': 꾸준히, 확인할 수 있게 정확할 때만 씀. 본문·구조화 데이터·링크가 바뀌면 의미 있는 변경)
  어떻게: 쪽마다 본문 글(날짜·시각·숫자를 가린 것)의 지문과 숫자 합을 .github/seo/lastmod.json 에 보관.
      글이 바뀌었거나 숫자 합이 3% 넘게 달라졌을 때만 날짜를 올림. 환율·기름값이 하루에 조금씩 움직이는 것은 안 올림(쌓여서 3%를 넘으면 올림).
  .github 폴더는 .assetsignore 로 사이트에 안 올라감."""
import datetime, hashlib, html, json, os, re, sys

SITE = 'https://www.hoolzzeok.com'
TOL = 0.03

def main_text(h):
    m = re.search(r'<main\b.*?</main>', h, re.S)
    body = m.group(0) if m else re.sub(r'^.*?<body[^>]*>', '', h, flags=re.S)
    title = re.search(r'<title>(.*?)</title>', h, re.S)
    t = (title.group(1) if title else '') + ' | ' + body
    t = re.sub(r'<(script|style|svg|noscript|nav)\b.*?</\1>', ' ', t, flags=re.S)   # v279: 위치 표시(nav)는 내용이 아님
    t = html.unescape(re.sub(r'<[^>]+>', ' ', t))
    t = t.replace('\u00a0', ' ').replace('\u202f', ' ').replace('\u2009', ' ')
    # 날짜·시각은 뜻 있는 변경이 아님
    t = re.sub(r'\d{4}\s*[-./]\s*\d{1,2}\s*[-./]\s*\d{1,2}', ' ', t)
    t = re.sub(r'(\d{4}\s*[년年]\s*)?\d{1,2}\s*[월月]\s*\d{1,2}\s*[일日]', ' ', t)
    t = re.sub(r'\b\d{1,2}:\d{2}\b', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def sign(h):
    t = main_text(h)
    # 숫자 합: '21만 9천' 같은 한글 단위는 풀어서 더함
    total = 0.0
    for m in re.finditer(r'(?:(\d+)만)?\s*(?:(\d+)천)', t): total += int(m.group(1) or 0) * 10000 + int(m.group(2)) * 1000
    for m in re.finditer(r'(\d+)만(?!\s*\d+천)', t): total += int(m.group(1)) * 10000
    for m in re.finditer(r'\d[\d,]*(?:\.\d+)?(?![\d,]*[만천])', t):
        try: total += float(m.group(0).replace(',', ''))
        except ValueError: pass
    masked = re.sub(r'(?:\d[\d,]*(?:\.\d+)?\s*[만천]?\s*)+', '#', t)
    masked = re.sub(r'[\s·|]+', '', masked)   # 띄어쓰기·가운뎃점 같은 모양만 바뀐 것은 안 셈
    return hashlib.sha1(masked.encode()).hexdigest()[:16], round(total, 1)

def update(out, today, state, urls):
    """state를 고치고 {주소: 날짜}와 오늘 바뀐 주소를 돌려줌"""
    dates, changed = {}, []
    for u in urls:
        p = u[len(SITE):]
        f = os.path.join(out, p.lstrip('/'), 'index.html') if p.endswith('/') else os.path.join(out, p.lstrip('/'))
        if not os.path.exists(f): dates[u] = today; continue
        h, s = sign(open(f, encoding='utf-8').read())
        old = state.get(p)
        if old and old['h'] == h and abs(s - old['s']) <= TOL * max(1.0, abs(old['s'])): dates[u] = old['d']; continue
        state[p] = {'h': h, 's': s, 'd': today}; dates[u] = today; changed.append(p)
    return dates, changed

def main():
    a = sys.argv[1:]
    today = a[a.index('--today') + 1] if '--today' in a else (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date().isoformat()
    out = a[0] if a and not a[0].startswith('--') else '/home/claude/www.hoolzzeok.com'
    sm = os.path.join(out, 'sitemap.xml'); s = open(sm, encoding='utf-8').read()
    urls = re.findall(r'<loc>([^<]+)</loc>', s)
    sf = os.path.join(out, '.github', 'seo', 'lastmod.json')
    state = json.load(open(sf, encoding='utf-8')) if os.path.exists(sf) else {}
    dates, changed = update(out, today, state, urls)
    live = {u[len(SITE):] for u in urls}
    state = {k: v for k, v in state.items() if k in live}
    s = re.sub(r'<loc>([^<]+)</loc><lastmod>[^<]*</lastmod>', lambda m: f'<loc>{m.group(1)}</loc><lastmod>{dates[m.group(1)]}</lastmod>', s)
    open(sm, 'w', encoding='utf-8').write(s)
    n = 0
    for u in urls:   # 구조화 데이터의 수정일도 같은 날로
        p = u[len(SITE):]
        if p == '/': continue
        f = os.path.join(out, p.lstrip('/'), 'index.html') if p.endswith('/') else os.path.join(out, p.lstrip('/'))
        if not os.path.exists(f): continue
        t = open(f, encoding='utf-8').read(); t2 = re.sub(r'"dateModified":\s*"[^"]*"', f'"dateModified":"{dates[u]}"', t)
        if t2 != t: open(f, 'w', encoding='utf-8').write(t2); n += 1
    os.makedirs(os.path.dirname(sf), exist_ok=True)
    json.dump(state, open(sf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print(f'사이트맵 {len(urls)}쪽, 오늘 바뀐 쪽 {len(changed)}, 수정일 종류 {len(set(dates.values()))}, 구조화 수정일 고침 {n}')

if __name__ == '__main__': main()
