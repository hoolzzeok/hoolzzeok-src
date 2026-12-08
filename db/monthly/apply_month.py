#!/usr/bin/env python3
"""v233 외국인 '이달의 한국' — 승인되고 공개일이 지난 최신 호를 사이트의 `const KTM = ...;` 한 줄로 넣음(멱등).
쓰는 법: python3 monthly/apply_month.py site/index.html
월간 자료: db/monthly/YYYY-MM.json (형식은 README.md). MONTH_DIR·MONTH_TODAY 환경변수로 시험 가능."""
import json, os, re, sys, glob, datetime

def editions(d=None):
    d = d or os.environ.get("MONTH_DIR") or os.path.dirname(os.path.abspath(__file__))
    out = []
    for f in sorted(glob.glob(os.path.join(d, "[0-9][0-9][0-9][0-9]-[0-9][0-9].json"))):
        try: e = json.load(open(f, encoding="utf-8"))
        except Exception as x: print("  월간 자료 읽기 실패:", os.path.basename(f), x); continue
        out.append(e)
    return out

def today():
    t = os.environ.get("MONTH_TODAY")
    return t or (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).strftime("%Y-%m-%d")

def live(es):
    t = today()
    return [e for e in es if e.get("approved") is True and str(e.get("pub", "9999")) <= t and e.get("items")]

if __name__ == "__main__":
    p = sys.argv[1]
    s = open(p, encoding="utf-8").read()
    L = live(editions())
    k = None
    if L:
        e = max(L, key=lambda x: x["ym"])
        k = {"ym": e["ym"], "title": e.get("title", {}), "n": len(e["items"])}
    line = "const KTM = " + (json.dumps(k, ensure_ascii=False, separators=(",", ":")) if k else "null") + ";"
    s2, n = re.subn(r"^const KTM = .*;$", line, s, count=1, flags=re.M)
    if n != 1: sys.exit("실패: const KTM 줄을 못 찾음")
    if s2 != s: open(p, "w", encoding="utf-8").write(s2)
    print("이달의 한국:", k["ym"] if k else "없음(승인·공개된 호 없음)")
