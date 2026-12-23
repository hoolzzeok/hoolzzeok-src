#!/usr/bin/env python3
"""v170 환율 자동 갱신: 서울외국환중개(smbs.biz) 기간별 매매기준율 자료(XML)에서 가장 최근 고시일 값을 받음.
- 달러(USD)·위안(CNH)은 매매기준율, 엔(100엔)·유로·대만달러는 같은 날 '재정된 매매기준율'
- 사이트 기준(2026-11-17 결정): 서울외국환중개 매매기준율 하나. 장중 시세·종가·환율 API는 안 씀
- 안전장치: 다섯 통화가 같은 고시일이어야 하고, 값이 정상 범위 안, 직전 값과 5% 넘게 다르면 그 통화는 이전 값 유지
결과: fx.json (OUT_DIR 이 있으면 그곳에도). 인증키 필요 없음."""
import os, re, json, time, urllib.request, datetime
from datetime import date
HERE = os.path.dirname(os.path.abspath(__file__))
OUTF = os.path.join(HERE, 'fx.json')
UA = {'User-Agent': 'Mozilla/5.0 (hoolzzeok fx; +https://www.hoolzzeok.com)', 'Referer': 'http://www.smbs.biz/ExRate/StdExRate.jsp'}
KST = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) + datetime.timedelta(hours=9)
end = KST.date(); start = end - datetime.timedelta(days=20)
CODES = {'usd': 'USD', 'cny': 'CNH', 'jpy100': 'JPY', 'eur': 'EUR', 'twd': 'TWD'}
RANGE = {'usd': (900, 2100), 'cny': (120, 320), 'jpy100': (500, 1500), 'eur': (1000, 2600), 'twd': (25, 70)}

def series(code):
    u = f'http://www.smbs.biz/ExRate/StdExRate_xml.jsp?arr_value={code}_{start:%Y-%m-%d}_{end:%Y-%m-%d}'
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30) as r: t = r.read().decode('euc-kr', 'replace')
            return [(datetime.datetime.strptime(l, '%y.%m.%d').date(), float(v)) for l, v in re.findall(r"<set[^>]*label='([0-9.]{8})'[^>]*value='([0-9.]+)'", t)]
        except Exception as e:
            err = e; time.sleep(3 + a * 3)
    raise err

old = json.load(open(OUTF, encoding='utf-8')) if os.path.exists(OUTF) else {}
got, dates, notes, tail, ser = {}, {}, [], {}, {}
for k, code in CODES.items():
    try:
        s = series(code)
    except Exception as e:
        notes.append(f'{k}: 받기 실패({str(e)[:60]})'); continue
    if not s: notes.append(f'{k}: 자료 없음'); continue
    tail[k] = [(d.isoformat(), v) for d, v in sorted(s)[-4:]]
    ser[k] = dict(s)
    d, v = max(s)
    lo, hi = RANGE[k]
    if not (lo <= v <= hi): notes.append(f'{k}: 범위 밖 {v}'); continue
    p = old.get(k)
    if p and abs(v - p) / p > 0.05: notes.append(f'{k}: 직전 {p} 대비 5% 넘게 달라 보류({v})'); continue
    got[k] = round(v, 2); dates[k] = d.isoformat()
    time.sleep(1)
# 재정된 매매기준율(엔·유로·대만달러)은 달러 고시보다 늦게 올라올 때가 있음 → 다섯 통화가 모두 있는 가장 최근 날짜로 맞춤
if len(ser) == len(CODES) and len(set(dates.values())) > 1:
    common = set.intersection(*[set(v) for v in ser.values()])
    if common:
        cd = max(common); ok = True
        for k in CODES:
            v = ser[k][cd]; p = old.get(k)
            if p and abs(v - p) / p > 0.05: ok = False
        if ok:
            notes.append('고시일이 달라 모두 있는 ' + cd.isoformat() + ' 값으로 맞춤')
            got = {k: round(ser[k][cd], 2) for k in CODES}; dates = {k: cd.isoformat() for k in CODES}
same = len(set(dates.values())) == 1 and len(got) == len(CODES)
new = dict(old)
if got and same:
    new.update(got); new['date'] = next(iter(dates.values()))
elif got:
    # 고시일이 서로 다르면 가장 최근 날짜에 맞는 통화만 바꾸지 않고 전체 보류(섞이지 않게)
    notes.append('고시일이 통화마다 달라 이번엔 바꾸지 않음: ' + json.dumps(dates))
# v272: 홍콩달러(재정된 매매기준율)는 따로 받음 — 없어도 다른 통화 갱신은 그대로. 같은 고시일 값만 쓰고, 범위 밖·5% 넘게 다르면 이전 값
try:
    hs = dict(series('HKD')); hd = date.fromisoformat(new['date']) if new.get('date') else None
    hv = hs.get(hd) if hd else None
    if hv is None: notes.append('hkd: 같은 고시일 값 없음, 이전 값 유지')
    elif not (100 <= hv <= 300): notes.append(f'hkd: 범위 밖 {hv}')
    elif old.get('hkd') and abs(hv - old['hkd']) / old['hkd'] > 0.05: notes.append(f'hkd: 직전 대비 5% 넘게 달라 보류({hv})')
    else: new['hkd'] = round(hv, 2)
except Exception as e: notes.append(f'hkd: 받기 실패({str(e)[:60]})')
new['src'] = '서울외국환중개 매매기준율'
new['checked'] = KST.strftime('%Y-%m-%d %H:%M')
if notes: new['notes'] = notes
else: new.pop('notes', None)
json.dump(new, open(OUTF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if os.environ.get('OUT_DIR'):
    os.makedirs(os.environ['OUT_DIR'], exist_ok=True)
    json.dump({'new': new, 'dates': dates, 'got': got, 'tail': tail}, open(os.path.join(os.environ['OUT_DIR'], 'fx_fetch.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('환율', new.get('date'), {k: new.get(k) for k in list(CODES) + ['hkd']}, '|', '; '.join(notes) or '이상 없음')
