#!/usr/bin/env python3
"""진단: TAGO 열차 시각 형식 확인 (키 값은 출력하지 않음). 결과 OUT_DIR/train_diag.json"""
import os, sys, json, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..'))
OUT = os.environ.get('OUT_DIR', HERE); os.makedirs(OUT, exist_ok=True)
os.chdir(HERE)
res = {}
try:
    import runpy; g = runpy.run_path(os.path.join(HERE, 'fetch_train.py'), run_name='diag_noexec') if False else None
    src = open('fetch_train.py', encoding='utf8').read(); i = src.find('today = ')
    ns = {}; exec(compile(src[:i], 'fetch_train_head', 'exec'), ns)
    it = ns['get'](depPlaceId=ns['ST']['seoul'], arrPlaceId=ns['ST']['busan'], depPlandTime='20261216')
    res['n'] = len(it); res['sample'] = [{k: i[k] for k in ('depplandtime', 'arrplandtime', 'traingradename', 'adultcharge') if k in i} for i in it[:6]]
    res['odd'] = sorted({(type(i.get('depplandtime')).__name__, len(str(i.get('depplandtime'))), len(str(i.get('arrplandtime')))) for i in it})
    exec(compile(src, 'fetch_train_full', 'exec'), {'__name__': '__main__'}); res['full'] = 'ok'
except Exception: res['err'] = traceback.format_exc()[-1500:]
json.dump(res, open(os.path.join(OUT, 'train_diag.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False)[:1200])
