#!/usr/bin/env python3
"""v223: 한국석유공사 오피넷 오픈 API → 시도별·전국 평균 기름값(fuel.json).
키: 환경변수 OPINET_KEY (화면·파일에 쓰지 않음). 출처 표시 필수(석유공사), 수익 내기 전 석유공사 협의 필요(사용자에게 안내함).
진단: OUT_DIR 환경변수가 있으면 그 폴더에 fuel_diag.json(키 없이 응답 모양)도 남김."""
import os, sys, json, urllib.request, urllib.parse, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get('OPINET_KEY', '').strip()
if not KEY: print('오피넷 키 없음, 그대로'); sys.exit(0)
SHORT = {'서울': '서울', '부산': '부산', '대구': '대구', '인천': '인천', '광주': '광주', '대전': '대전', '울산': '울산', '세종': '세종', '경기': '경기',
         '강원': '강원', '충북': '충북', '충남': '충남', '전북': '전북', '전남': '전남', '경북': '경북', '경남': '경남', '제주': '제주',
         '충청북': '충북', '충청남': '충남', '전라북': '전북', '전북특': '전북', '전라남': '전남', '경상북': '경북', '경상남': '경남'}
def short(nm):
    nm = (nm or '').strip()
    return SHORT.get(nm[:3]) or SHORT.get(nm[:2])
def get(path, **q):
    q.update(out='json', certkey=KEY)
    u = f'https://www.opinet.co.kr/api/{path}?' + urllib.parse.urlencode(q)
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=30) as r:
        return json.loads(r.read().decode('utf-8', 'replace'))
def oil(j):
    o = (j.get('RESULT') or {}).get('OIL') or []
    return o if isinstance(o, list) else [o]
diag = {}
nat = {}
try:
    a = oil(get('avgAllPrice.do')); diag['all_sample'] = a[:6]
    for r in a:
        if r.get('PRODCD') in ('B027', 'D047'): nat[r['PRODCD']] = round(float(r['PRICE']), 2); diag['trade_dt'] = r.get('TRADE_DT')
except Exception as e: diag['all_err'] = repr(e).replace(KEY, '***')[:300]
sido = {}
try:
    s = oil(get('avgSidoPrice.do')); diag['sido_n'] = len(s); diag['sido_sample'] = s[:4]
    for r in s:
        p = short(r.get('SIDONM'))
        if p and r.get('PRODCD') in ('B027', 'D047'): sido.setdefault(p, {})[r['PRODCD']] = round(float(r['PRICE']), 2)
except Exception as e: diag['sido_err'] = repr(e).replace(KEY, '***')[:300]
if os.environ.get('OUT_DIR'):
    os.makedirs(os.environ['OUT_DIR'], exist_ok=True)
    diag.update(nat=nat, sido_got=sorted(sido)); json.dump(diag, open(os.path.join(os.environ['OUT_DIR'], 'fuel_diag.json'), 'w'), ensure_ascii=False, indent=1)
ok = nat.get('B027') and 1000 < nat['B027'] < 3500 and len([p for p in sido if sido[p].get('B027')]) >= 15
if not ok: print('실패: 기름값 응답이 이상함(전국', nat, ', 시도', len(sido), ')'); sys.exit(1)
td = str(diag.get('trade_dt') or '')
date = f'{td[:4]}-{td[4:6]}-{td[6:8]}' if len(td) >= 8 and td[:8].isdigit() else datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d')
out = {'date': date, 'src': '한국석유공사 오피넷', 'nat': nat, 'sido': sido}
json.dump(out, open(os.path.join(HERE, 'fuel.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('기름값', date, '전국 휘발유', nat.get('B027'), '경유', nat.get('D047'), '시도', len(sido))
