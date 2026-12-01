"""v171: 진단으로 받은 관광공사 축제·카페·체험(v171.json)을 site/index.html 자료로 넣음.
   python3 apply_v171.py <v171.json>
   - FEST2 = {도착지: [[축제 이름, 시작 YYYY-MM-DD, 끝, 장소]]}  (오늘 이후 끝나는 것, 도착지당 6개)
   - CAFE  = {도착지: [[이름, 종류, 주소, 주차, 영업시간, 쉬는 날, 대표 메뉴, 위도, 경도]]}
   - ACTS 뒤에 관광공사 체험·레포츠(도착지당 최대 3곳, 이미 있는 이름과 겹치면 뺌) — 가격은 이용요금 글에서 첫 금액, 없으면 '현장 확인'"""
import json, re, sys, html
SITE = '/home/claude/hoolzzeok-src/site/index.html'
d = json.load(open(sys.argv[1], encoding='utf-8'))
s = open(SITE, encoding='utf-8').read()
def cl(t, n=80):
    t = html.unescape(re.sub(r'<br\s*/?>', ' ', str(t or ''), flags=re.I))
    t = re.sub(r'<[^>]+>', ' ', t); t = re.sub(r'\s+', ' ', t).strip()
    return t[:n]
ymd = lambda v: f'{v[:4]}-{v[4:6]}-{v[6:8]}' if re.fullmatch(r'\d{8}', v or '') else ''
today = d.get('_at', '')[:10]
# 축제
F = {}
for f in sorted(d.get('fest', []), key=lambda x: (x['start'], x['km'])):
    a, b = ymd(f['start']), ymd(f['end'])
    if not a or (b or a) < today: continue
    lst = F.setdefault(f['place'], [])
    if len(lst) >= 6 or any(x[0] == cl(f['title'], 60) for x in lst): continue
    lst.append([cl(f['title'], 60), a, b or a, cl(f['addr'], 40)])
# 카페
C = {}
for pid, lst in d.get('cafe', {}).items():
    out = []
    for x in lst:
        out.append([cl(x['title'], 40), x['kind'], cl(x['addr'], 60), cl(x.get('park'), 60), cl(x.get('use'), 60), cl(x.get('rest'), 40), cl(x.get('menu'), 50), round(x['lat'], 5), round(x['lon'], 5)])
    if out: C[pid] = out
# 체험
i = s.index('const ACTS = '); j = s.index('];', i) + 2
acts = json.loads(s[i + 13:j - 1])
acts = [a for a in acts if not (len(a) > 10 and a[10] == 'kto')]   # 다시 돌리면 예전 관광공사 몫은 지우고 새로
LAB = {'A02030100': '농촌·어촌 체험', 'A02030200': '전통 체험', 'A02030300': '산사 체험', 'A02030400': '이색 체험', 'A02030600': '이색 거리'}
nz = lambda t: re.sub(r'\([^)]*\)|[\s/·]', '', t)
def bg(t):
    z = nz(t); return {z[k:k + 2] for k in range(len(z) - 1)}
def same(a, b):
    A, B = bg(a), bg(b)
    return bool(A and B) and len(A & B) / min(len(A), len(B)) >= 0.6
def price(t):
    t = cl(t, 200)
    if not t: return '현장 확인', None
    if re.search(r'^\s*(무료|없음)', t) or re.fullmatch(r'.*무료\s*', t) and not re.search(r'\d{1,3}(,\d{3})+\s*원|\d+\s*원', t): return '무료', 0
    m = re.search(r'(\d{1,3}(?:,\d{3})+|\d{3,6})\s*원', t)
    if m: return cl(t, 60), int(m.group(1).replace(',', ''))
    return cl(t, 60), None
add = 0
SKIP = re.compile(r'캠핑|글램핑|생활관|워케이션|스테이|호텔|리조트$|모텔|캠프장|오토캠|야영|민박|펜션|체육센터|체육관|수련관|수련원|청소년|둑방|저수지|제$|휴양농원|주식회사|\(주\)|협동조합|조합|센터$|협회|연맹|사무소|경기옛길|길\]|길$|트레킹|등산로|공원$|생활체육|게이트볼|파크골프|축구장|야구장|풋살|족구')
def label(t, x):
    for k, r in (('패러글라이딩', r'패러|글라이딩|플라잉'), ('승마', r'승마|말타기|목장'), ('레일바이크', r'레일'), ('루지', r'루지'), ('짚라인', r'짚|집라인|zip'),
                 ('수상 레저', r'수상|카약|카누|래프팅|요트|서핑|보트|물레길|제트스키|패들'), ('공예', r'공방|공작소|공예|도예|도자|목공|가죽|향수|캔들|아트'), ('롤러·스케이트', r'롤러|스케이트|빙상')):
        if re.search(r, t, re.I): return k
    return '레포츠' if x['ct'] == '28' else LAB.get(x.get('cat3', ''), '체험')
for pid, lst in d.get('exp', {}).items():
    have = [a[3] for a in acts if a[0] == pid]
    for x in lst:
        t = cl(x['title'], 40)
        if SKIP.search(t) or any(same(t, h) for h in have): continue
        ptxt, pn = price((x.get('more') or '') + ' ' + (x.get('menu') or '') if re.search(r'\d\s*원|무료', (x.get('more') or '') + (x.get('menu') or '')) else '')
        kind = 'a' if x['ct'] == '28' else 't'
        lab = label(t, x)
        hours = cl(x.get('use'), 50) or '미기재'
        note = '; '.join(v for v in [('쉬는 날 ' + cl(x.get('rest'), 30)) if x.get('rest') else '', ('주차 ' + cl(x.get('park'), 30)) if x.get('park') else ''] if v) or None
        acts.append([pid, kind, lab, t, ptxt, hours, note, 'https://map.kakao.com/link/search/' + re.sub(r'\s+', '%20', t), today, pn, 'kto'])
        have.append(t); add += 1
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
s = s[:i] + 'const ACTS = ' + json.dumps(acts, ensure_ascii=False).replace('], [', '],\n  [') + ';' + s[j:]
s = re.sub(r'const CAFE = \{.*?\};\n', lambda m: 'const CAFE = ' + js(C) + ';\n', s, count=1, flags=re.S)
if 'const FEST2 = ' in s: s = re.sub(r'const FEST2 = \{.*?\};\n', lambda m: 'const FEST2 = ' + js(F) + ';\n', s, count=1, flags=re.S)
else: s = s.replace('const CAFE = ', '/* v171: 관광공사 축제(오늘 이후, 도착지 30km 안). [이름, 시작, 끝, 장소] */\nconst FEST2 = ' + js(F) + ';\nconst CAFE = ', 1)
open(SITE, 'w', encoding='utf-8').write(s)
print('축제 도착지', len(F), '축제', sum(map(len, F.values())), '| 카페 도착지', len(C), '카페', sum(map(len, C.values())), '| 체험 추가', add, '전체', len(acts))
