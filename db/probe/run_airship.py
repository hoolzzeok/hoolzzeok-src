#!/usr/bin/env python3
"""v228 진단: 비행기·배 받기 두 개를 차례로 실행."""
import os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__))
for f in ('../air/fetch_air_tt.py', '../ship/fetch_ship_tt.py'):
    r = subprocess.run([sys.executable, os.path.join(H, f)], capture_output=True, text=True, timeout=3000)
    print(f, r.returncode, (r.stdout + r.stderr)[-600:])
