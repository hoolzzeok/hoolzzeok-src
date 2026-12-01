"""v174: 해양수산부_해양관광포털_체험(공공데이터포털 15153650, 사용자 제공 CSV 2025-11-01) → ACTS에 더함
   - 시군구 이름으로 도착지에 붙임(광역시 구는 그 광역시로)
   - 요금: 요금이 하나면 그대로. 여러 개는 금액 칸의 쉼표가 빠져 붙어 있어(예: 1200010000) 1,000원 단위로 나뉘는 방법이 딱 하나일 때만 씀. 지수 표기(1.00E+13) 등은 '현장 확인'
   - 도착지당 6개까지(요금 있는 것 먼저)"""
import csv, io, json, re, os, itertools
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', '..', 'site', 'index.html')
t = open(os.path.join(HERE, 'marine_exp_20251101.csv'), 'rb').read().decode('cp949')
rows = list(csv.DictReader(io.StringIO(t)))
s = open(SITE, encoding='utf-8').read()
raw = s[s.find('const RAW = ['):]; raw = raw[:raw.find('];') + 1].replace('const RAW = ', ''); raw = re.sub(r'/\*.*?\*/', '', raw, flags=re.S); raw = re.sub(r',\s*\]$', ']', raw.strip())
R = json.loads(raw); BYKO = {re.sub(r'\(.*\)', '', r[1]): r[0] for r in R}
METRO = {'서울': 'seoul', '부산': 'busan', '대구': 'daegu', '인천': 'incheon', '광주': 'gwangju', '대전': 'daejeon', '울산': 'ulsan'}
SPECIAL = {('경남', '고성군'): 'goseong-gn', ('강원', '고성군'): 'goseong-gw'}
def place(sd, sg):
    if (sd, sg) in SPECIAL: return SPECIAL[(sd, sg)]
    k = re.sub(r'(시|군|구)$', '', sg)
    if k in BYKO and not (sg.endswith('구') and sd in METRO): return BYKO[k]
    if sd in METRO: return METRO[sd]
    return None
def splits(numstr, n):
    out = []
    for cuts in itertools.combinations(range(1, len(numstr)), n - 1):
        parts = [numstr[a:b] for a, b in zip((0,) + cuts, cuts + (len(numstr),))]
        if any(p[0] == '0' for p in parts): continue
        v = [int(p) for p in parts]
        if all(1000 <= x <= 500000 and x % 500 == 0 for x in v): out.append(v)
    return out
def prices(names, amt):
    names = [x.strip() for x in names.split(',')] if names else []
    amt = amt.strip()
    if not amt or not re.fullmatch(r'\d+', amt): return None
    if len(names) <= 1:
        v = int(amt); return [(names[0] if names and not re.fullmatch(r'1|1인', names[0]) else '1인', v)] if 0 <= v <= 500000 else None
    sp = splits(amt, len(names))
    return list(zip(names, sp[0])) if len(sp) == 1 else None
cl = lambda x, n: re.sub(r'\s+', ' ', x or '').strip()[:n]
i = s.index('const ACTS = '); j = s.index('];', i) + 2
acts = [a for a in json.loads(s[i + 13:j - 1]) if not (len(a) > 10 and a[10] == 'sea')]
nz = lambda t: re.sub(r'\([^)]*\)|[\s/·,]', '', t)
def bg(t):
    z = nz(t); return {z[k:k + 2] for k in range(len(z) - 1)}
def same(a, b):
    A, B = bg(a), bg(b); return bool(A and B) and len(A & B) / min(len(A), len(B)) >= 0.7
cand = {}
stat = {'rows': len(rows), 'noplace': 0, 'priced': 0, 'pricebad': 0}
for x in rows:
    pid = place(x['상위지역코드명'], x['하위지역코드명'])
    if not pid: stat['noplace'] += 1; continue
    pr = prices(x['요금정보명리스트'], x['요금정보금액리스트'])
    if x['요금정보금액리스트'] and not pr: stat['pricebad'] += 1
    if pr: stat['priced'] += 1
    mon = x['이용월코드'].strip()
    ms = sorted({int(m) for m in mon.split(',') if m.strip().isdigit()}) if mon else []
    mtxt = '' if not ms or len(ms) == 12 else (f'{ms[0]}~{ms[-1]}월' if ms == list(range(ms[0], ms[-1] + 1)) else ','.join(map(str, ms)) + '월')
    ptxt = ', '.join(f'{n} {v:,}원' for n, v in pr) if pr else '현장 확인'
    note = '; '.join(v for v in [('운영 ' + mtxt) if mtxt else '', '주차 가능' if x['주차장여부'] == 'Y' else '', ('준비물 ' + cl(x['체험준비정보'], 30)) if x['체험준비정보'] and not re.search(r'없음|문의', x['체험준비정보']) else ''] if v) or None
    url = x['홈페이지URL'].strip()
    url = url if re.match(r'https?://[^\s"<>]+$', url) else 'https://map.kakao.com/link/search/' + re.sub(r'\s+', '%20', cl(x['마을서비스명리스트'] or x['제목'], 30) + ' 어촌체험')
    title = cl(x['제목'], 40)
    cand.setdefault(pid, []).append([pid, 't', x['하위콘텐츠카테고리명'] or '어촌체험', title, ptxt, cl(x['운영시간정보'], 40) or '마을에 문의', note, url, '2025-11-01', pr[0][1] if pr else None, 'sea', ms])
add = 0
for pid, lst in cand.items():
    have = [a[3] for a in acts if a[0] == pid]; kept = []
    for a in sorted(lst, key=lambda a: (a[9] is None, a[3])):
        if any(same(a[3], h) for h in have): continue
        kept.append(a); have.append(a[3])
        if len(kept) >= 6: break
    acts += kept; add += len(kept)
s = s[:i] + 'const ACTS = ' + json.dumps(acts, ensure_ascii=False).replace('], [', '],\n  [') + ';' + s[j:]
open(SITE, 'w', encoding='utf-8').write(s)
print(stat, '도착지', len(cand), '더함', add, '전체 체험', len(acts), '가격 있는 새 체험', sum(1 for a in acts if len(a) > 10 and a[10] == 'sea' and a[9] is not None))
