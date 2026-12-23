#!/usr/bin/env python3
"""진단(v272): 안동·여수 KTX를 더한 fetch_train.py를 한 번 돌려 train.json·stations.json을 OUT_DIR에 남김 (키 값은 출력하지 않음)"""
import os, sys, json, shutil, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('OUT_DIR', HERE); os.makedirs(OUT, exist_ok=True)
os.chdir(HERE)
r = subprocess.run([sys.executable, 'fetch_train.py'], capture_output=True, text=True, timeout=1500)
log = (r.stdout[-4000:] + '\n' + r.stderr[-2000:]).replace(os.environ.get('DATA_KEY', '@@nokey@@'), '***')
open(os.path.join(OUT, 'train_fetch_log.txt'), 'w', encoding='utf-8').write(f'exit {r.returncode}\n' + log)
for f in ('train.json', 'stations.json'):
    if os.path.exists(f): shutil.copy(f, os.path.join(OUT, f))
print('exit', r.returncode, log[-800:])
