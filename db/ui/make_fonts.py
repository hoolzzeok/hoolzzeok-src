"""v167: Pretendard(SIL OFL 1.1) 동적 서브셋을 www/vendor/pretendard 로 복사.
한자·가나·전각 문자는 빼서(unicode-range) 일본어·중국어 화면은 각 나라 시스템 글꼴로 보이게 함.
사용: python3 make_fonts.py <npm pretendard package 폴더> <www 폴더>"""
import re, sys, shutil, pathlib
pkg, www = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
src = (pkg / "dist/web/variable/pretendardvariable-dynamic-subset.css").read_text()
EXCL = [(0x2E80, 0x312F), (0x3190, 0x31FF), (0x3300, 0x9FFF), (0xF900, 0xFAFF), (0xFE30, 0xFE4F), (0xFF00, 0xFFEF), (0x20000, 0x3FFFF)]  # 한글 자모(3130-318F)는 남김
def cut(a, b):
    out = [(a, b)]
    for x, y in EXCL:
        nxt = []
        for s, e in out:
            if e < x or s > y: nxt.append((s, e)); continue
            if s < x: nxt.append((s, x - 1))
            if e > y: nxt.append((y + 1, e))
        out = nxt
    return out
dst = www / "vendor/pretendard"; shutil.rmtree(dst, ignore_errors=True); dst.mkdir(parents=True)
rules, kept = [], 0
for m in re.finditer(r"@font-face\s*\{(.*?)\}", src, re.S):
    body = m.group(1)
    f = re.search(r"url\(\./woff2-dynamic-subset/([^)]+)\)", body).group(1)
    rng = re.search(r"unicode-range:\s*([^;]+);", body).group(1)
    parts = []
    for r in rng.split(","):
        r = r.strip()[2:]
        a, _, b = r.partition("-"); a = int(a, 16); b = int(b, 16) if b else a
        for s, e in cut(a, b): parts.append(f"U+{s:x}" + (f"-{e:x}" if e != s else ""))
    if not parts: continue
    shutil.copy(pkg / "dist/web/variable/woff2-dynamic-subset" / f, dst / f); kept += 1
    rules.append("@font-face{font-family:'Pretendard Variable';font-style:normal;font-display:swap;font-weight:45 920;"
                 f"src:url(/vendor/pretendard/{f}) format('woff2-variations');unicode-range:{','.join(parts)}}}")
head = "/* Pretendard v1.3.9 (c) 2021 Kil Hyung-jin, SIL Open Font License 1.1 — LICENSE.txt. CJK 한자·가나 범위 제외본 */\n"
(dst / "pretendard.css").write_text(head + "\n".join(rules) + "\n")
shutil.copy(pkg / "dist/LICENSE.txt", dst / "LICENSE.txt")
print("subsets kept", kept)
