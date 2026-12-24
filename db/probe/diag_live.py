# 실제 사이트 확인(깃허브 자동 작업에서만 돎): 새 버전이 떴는지, 저장소 내부 폴더가 열리지 않는지. 상태 숫자와 맞음/틀림만 적음
import os, re, urllib.request, urllib.error
B = "https://www.hoolzzeok.com"
def get(p, head=False):
    r = urllib.request.Request(B + p, headers={"User-Agent": "hoolzzeok-check", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(r, timeout=30) as x: return x.status, x.read(), dict(x.headers)
    except urllib.error.HTTPError as e: return e.code, b"", {}
out = []
for p in ["/.git/HEAD", "/.git/config", "/.git/index", "/.git/packed-refs", "/.git/logs/HEAD", "/.github/workflows/refresh.yml", "/.assetsignore", "/README.md"]:
    s, b, _ = get(p); out.append(f"{p} {s} {len(b)}")
s, b, h = get("/"); t = b.decode("utf-8", "replace")
out.append(f"/ {s} NOTICE 12-31 {'privacy-2026-12-31' in t} HKD {'zh-hk' in t.lower()} fx {re.search(r'const FX = .{0,140}', t).group(0)[-60:] if 'const FX = ' in t else '-'}")
s, b, _ = get("/notice/privacy-2026-12-31/"); t = b.decode("utf-8", "replace"); out.append(f"notice {s} 안내일12-24 {'안내일 2026-12-24' in t} 근거 {'제28조의8' in t}")
s, b, _ = get("/privacy/"); t = b.decode("utf-8", "replace"); out.append(f"privacy {s} 12-31 {'2026-12-31' in t} 근거 {'제28조의8' in t}")
s, b, _ = get("/en/korea-transport/seoul-to-yeosu/"); out.append(f"yeosu {s} KTX {b'KTX' in b}")
print("\n".join(out)); d = os.environ.get("OUT_DIR")
if d: os.makedirs(d, exist_ok=True); open(os.path.join(d, "live.txt"), "w").write("\n".join(out) + "\n")
