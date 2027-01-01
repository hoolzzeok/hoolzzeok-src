#!/usr/bin/env python3
"""v228: 한국해양교통안전공단 연안여객선 운항 스케줄 → (1) '내일' 배 시간표 ship_tt.json (2) 지난날 기상 통제 기록 ship_hist.json.
항로: 사이트 FERRY에 있는 포항·묵호 ↔ 울릉, 목포·완도·진도 ↔ 제주.
운항구분(nvg_se_nm): 정상·증선·증회 = 다님, 통제 = 기상 등으로 통제(통제사유 cntrl_rsn_nm), 비운 = 처음부터 안 다님(선박검사·휴항 등) → 시간표·통계에서 뺌.
기록은 하루가 다 끝난 날(어제까지)만, 없으면 최근 31일을 거슬러 채움. 키: DATA_KEY. 출처: 한국해양교통안전공단(이용허락범위 제한 없음)."""
import os, sys, json, time, datetime, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__)); K = os.environ.get('DATA_KEY', '').strip()
if not K: print('키 없음, 그대로'); sys.exit(0)
KST = datetime.timezone(datetime.timedelta(hours=9)); now = datetime.datetime.now(KST); today = now.date()
ROUTE = {'포항-울릉': ('pohang', 'ulleung'), '묵호-울릉': ('donghae', 'ulleung'), '목포-제주': ('mokpo', 'jeju'), '제주-완도': ('wando', 'jeju'), '진도-제주': ('jindo', 'jeju')}
def page(day, p):
    u = 'https://apis.data.go.kr/B554035/oprt-schd-info-v2/get-oprt-schd-info-v2?' + f'serviceKey={urllib.parse.quote(K, safe="")}&' + urllib.parse.urlencode({'pageNo': p, 'numOfRows': 100, 'dataType': 'JSON', 'rlvtYmd': day.strftime('%Y%m%d')})
    err = None
    for a in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'hoolzzeok-refresh'}), timeout=60) as r: j = json.loads(r.read().decode('utf-8', 'replace'))
            h = j['response']['header']
            if h.get('resultCode') == '153': return [], 0   # NOT_FOUND_DATA(마지막 페이지 다음)
            if h.get('resultCode') not in ('200', '00'): raise RuntimeError(f"{h.get('resultCode')} {h.get('resultMsg')}")
            b = j['response']['body']; it = (b.get('items') or {}).get('item') or []
            return (it if isinstance(it, list) else [it]), int(b.get('totalCount') or 0)
        except Exception as e: err = repr(e).replace(K, '***')[:160]; time.sleep(2 + 3 * a)
    raise RuntimeError(err)
def day_rows(day):
    rows, tot = page(day, 1); p = 1
    while len(rows) < tot and p < 20:
        p += 1; it, _ = page(day, p)
        if not it: break
        rows += it
    if tot and len(rows) < tot * 0.95: raise RuntimeError(f'{day} 덜 받음 {len(rows)}/{tot}')
    return rows
def ours(rows):
    out = []
    for r in rows:
        rt = ROUTE.get((r.get('lcns_seawy_nm') or '').strip())
        if not rt: continue
        port, isl = rt; o = (r.get('oport_nm') or '')
        a, b = (isl, port) if ('울릉' in o or '제주' in o) else (port, isl)
        t = str(r.get('sail_tm') or '').strip().zfill(4)
        if not (t.isdigit() and t[:2] < '24' and t[2:] < '60'): continue
        out.append((a, b, t, (r.get('psnshp_nm') or '').strip(), (r.get('nvg_se_nm') or '').strip(), (r.get('cntrl_rsn_nm') or '').strip()))
    return out
# (1) 내일 시간표
day1 = today + datetime.timedelta(days=1)
tm = None
for k in range(3):   # v311: 서버가 연결을 끊으면 쉬었다가 두 번 더
    try: tm = ours(day_rows(day1)); break
    except Exception as e:
        if k == 2: print('실패: 배 시간표', e); sys.exit(1)
        time.sleep(40 * (k + 1))
tt = {}
for a, b, t, ship, se, why in tm:
    if se == '비운': continue
    tt.setdefault(f'{a}>{b}', set()).add((t, ship, '통제' if se == '통제' else '', why if se == '통제' else ''))
tt = {k: sorted(v) for k, v in tt.items()}
# (2) 지난날 통제 기록(하루 단위로 쌓음)
hp = os.path.join(HERE, 'ship_hist.json')
hist = json.load(open(hp, encoding='utf-8')) if os.path.exists(hp) else {}
need = [today - datetime.timedelta(days=i) for i in range(1, 32) if (today - datetime.timedelta(days=i)).strftime('%Y%m%d') not in hist]   # 최근 31일만(처음 한 번 약 15분, 그 뒤엔 하루씩)
got = 0; herr = []
for dd in need:
    try: rows = ours(day_rows(dd))
    except Exception as e: herr.append(str(e)[:80]); continue
    rec = {}
    for a, b, t, ship, se, why in rows:
        if se == '비운': continue
        k = '>'.join(sorted([a, b])); c = rec.setdefault(k, [0, 0]); c[0] += 1
        if se == '통제': c[1] += 1
    hist[dd.strftime('%Y%m%d')] = rec; got += 1
hist = {k: hist[k] for k in sorted(hist)[-120:]}
json.dump(hist, open(hp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({'date': now.strftime('%Y-%m-%d'), 'day': str(day1), 'at': now.strftime('%H:%M'), 'r': tt}, open(os.path.join(HERE, 'ship_tt.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if os.environ.get('OUT_DIR'):
    import shutil; os.makedirs(os.environ['OUT_DIR'], exist_ok=True)
    for f in ('ship_tt.json', 'ship_hist.json'): shutil.copy(os.path.join(HERE, f), os.path.join(os.environ['OUT_DIR'], f))
print('배 시간표', day1, '방향', len(tt), '편', sum(len(v) for v in tt.values()), '| 통제 기록 새로', got, '일, 모두', len(hist), '일', ('오류 ' + str(len(herr))) if herr else '')
