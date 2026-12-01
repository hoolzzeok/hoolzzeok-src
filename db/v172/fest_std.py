"""v172: 문화체육관광부 '전국문화축제표준데이터'(공공데이터포털 15013104, 사용자 제공 xls 2026-12-01) → FEST2에 더함.
   python3 fest_std.py <xls>   (xls가 없으면 저장해 둔 fest_std.json으로)
   도착지 좌표에서 30km 안, 오늘 이후 끝나는 축제만. 관광공사 행사(이미 FEST2)와 이름이 겹치면 하나만."""
import json, re, sys, math, os, datetime, html
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html'); SAVE = os.path.join(HERE, 'fest_std.json')
if len(sys.argv) > 1:
    import pandas as pd
    df = pd.read_excel(sys.argv[1], header=None); h0 = next(i for i in range(5) if str(df.iloc[i, 0]) == '축제명'); hd = [str(x) for x in df.iloc[h0]]
    rows = [dict(zip(hd, ['' if (isinstance(v, float) and math.isnan(v)) else str(v) for v in r])) for r in df.iloc[h0 + 1:].values.tolist()]
    keep = ['축제명', '개최장소', '축제시작일자', '축제종료일자', '축제내용', '홈페이지주소', '소재지도로명주소', '소재지지번주소', '위도', '경도', '데이터기준일자', '제공기관명']
    rows = [{k: r.get(k, '') for k in keep} for r in rows]
    json.dump(rows, open(SAVE, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
rows = json.load(open(SAVE, encoding='utf-8'))
s = open(SITE, encoding='utf-8').read()
raw = s[s.find('const RAW = ['):]; raw = raw[:raw.find('];') + 1].replace('const RAW = ', ''); raw = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); raw = re.sub(r',\s*\]$', ']', raw.strip())
PL = [(r[0], float(r[4]), float(r[5])) for r in json.loads(raw)]
def km(a, b, c, d):
    p = math.pi / 180; x = (d - b) * p * math.cos((a + c) / 2 * p); y = (c - a) * p; return 6371 * math.hypot(x, y)
today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date().isoformat()
d10 = lambda v: (str(v)[:10] if re.match(r'\d{4}-\d{2}-\d{2}', str(v)) else '')
cl = lambda t, n: re.sub(r'\s+', ' ', html.unescape(str(t or ''))).strip()[:n]
F = json.loads(re.search(r'const FEST2 = (\{.*?\});\n', s, re.S).group(1))
F = {k: [x for x in v if len(x) < 6 or x[5] != 'std'] for k, v in F.items()}   # 다시 돌리면 예전 표준데이터 몫은 지우고
nz = lambda t: re.sub(r'\s|\(.*?\)|제?\d+회|\d{4}|축제$', '', t)[:8]
add = skip = 0
for r in sorted(rows, key=lambda r: d10(r['축제시작일자'])):
    a, b = d10(r['축제시작일자']), d10(r['축제종료일자']) or d10(r['축제시작일자'])
    if not a or b < today: skip += 1; continue
    try: la, lo = float(r['위도']), float(r['경도'])
    except Exception: skip += 1; continue
    if not (33 < la < 39 and 124 < lo < 132): skip += 1; continue
    best = min(PL, key=lambda p: km(la, lo, p[1], p[2]))
    if km(la, lo, best[1], best[2]) > 30: skip += 1; continue
    lst = F.setdefault(best[0], [])
    t = cl(r['축제명'], 60)
    if any(nz(x[0]) == nz(t) for x in lst): continue
    url = r['홈페이지주소'].strip()
    url = url if re.match(r'https?://[^\s"<>]+$', url) else ''
    lst.append([t, a, b, cl(r['개최장소'], 40), url, 'std'])
    add += 1
for k in F: F[k] = sorted(F[k], key=lambda x: x[1])[:12]
js = json.dumps(F, ensure_ascii=False, separators=(',', ':'))
s = re.sub(r'const FEST2 = \{.*?\};\n', lambda m: 'const FEST2 = ' + js + ';\n', s, count=1, flags=re.S)
open(SITE, 'w', encoding='utf-8').write(s)
print('표준데이터', len(rows), '더함', add, '뺌(지남·멀리·좌표없음)', skip, '도착지', len(F), '축제 합계', sum(map(len, F.values())))
# 매년 열리는 축제: 2025~2026년에 열린 것을 '작년 이맘때' 자료로 (FESTY = {도착지: [[이름, 시작 MM-DD, 끝 MM-DD, 연도, 장소, 홈페이지]]})
s = open(SITE, encoding='utf-8').read()
Y = {}
for r in sorted(rows, key=lambda r: d10(r['축제시작일자']), reverse=True):
    a, b = d10(r['축제시작일자']), d10(r['축제종료일자']) or d10(r['축제시작일자'])
    if not a or a[:4] not in ('2025', '2026') or b < a or (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days > 45: continue
    try: la, lo = float(r['위도']), float(r['경도'])
    except Exception: continue
    if not (33 < la < 39 and 124 < lo < 132): continue
    best = min(PL, key=lambda p: km(la, lo, p[1], p[2]))
    if km(la, lo, best[1], best[2]) > 30: continue
    lst = Y.setdefault(best[0], []); t = cl(r['축제명'], 60)
    if any(nz(x[0]) == nz(t) for x in lst): continue      # 같은 축제는 가장 최근 해 것만
    url = r['홈페이지주소'].strip(); url = url if re.match(r'https?://[^\s"<>]+$', url) else ''
    lst.append([t, a[5:], b[5:], int(a[:4]), cl(r['개최장소'], 40), url])
for k in Y: Y[k].sort(key=lambda x: x[1])
js = json.dumps(Y, ensure_ascii=False, separators=(',', ':'))
if 'const FESTY = ' in s: s = re.sub(r'const FESTY = \{.*?\};\n', lambda m: 'const FESTY = ' + js + ';\n', s, count=1, flags=re.S)
else: s = s.replace('const FEST2 = ', '/* v172: 매년 열리는 축제의 최근 일정(문화체육관광부 전국문화축제 표준데이터). 다음 해 날짜를 고르면 "작년 이맘때"로 알려 줌. [이름, 시작 MM-DD, 끝 MM-DD, 연도, 장소, 홈페이지] */\nconst FESTY = ' + js + ';\nconst FEST2 = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('작년 이맘때 자료: 도착지', len(Y), '축제', sum(map(len, Y.values())), '글자', len(js))
