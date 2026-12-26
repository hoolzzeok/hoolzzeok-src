#!/usr/bin/env python3
"""v233 '이달의 한국' 인스타그램 카드(1080×1350, 4:5) — 표지 + 칸마다 1장 + 마지막 안내 1장
쓰는 법: python3 monthly/make_cards.py monthly/2027-01.json 출력폴더 [en|ja|zh|zh-tw] [경비.json]
- 사진·사람 얼굴·남의 로고 없음(퍼블리시티권·상표). 브랜드 색·훌쩍요원만
- 경비.json(선택): build_month.js를 MONTH_CALC_OUT=경비.json 으로 돌려 나온 파일(계산기 값 그대로. 손으로 쓴 숫자 금지)
- 글꼴: Inter(영어) / Noto Sans CJK(일·중). 없으면 DejaVu"""
import re, json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1350
TEAL, CREAM, INK, MINT, SOFT = "#33409F", "#F3EDDC", "#1B2230", "#9BA8F5", "#ECEEF8"
HERE = os.path.dirname(os.path.abspath(__file__))

def font(weight, lang, size):
    cand = []
    if lang in ("ja", "zh", "zh-tw"):
        w = {"black": "Black", "bold": "Bold", "medium": "Medium"}[weight]
        cand.append(("/usr/share/fonts/opentype/noto/NotoSansCJK-%s.ttc" % w, {"ja": 0, "zh": 2, "zh-tw": 3}[lang]))
    w = {"black": "Inter-Black.otf", "bold": "Inter-Bold.otf", "medium": "Inter-Medium.otf"}[weight]
    cand += [("/usr/share/fonts/opentype/inter/" + w, 0), ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 0)]
    for f, i in cand:
        if os.path.exists(f):
            try: return ImageFont.truetype(f, size, index=i)
            except Exception: pass
    return ImageFont.load_default()

def wrap(d, text, f, maxw, cjk):
    lines, cur = [], ""
    # 한자·가나는 글자마다, 그 안의 영어 낱말·숫자·시각(10:00–18:00)은 통째로(가운데서 안 잘리게)
    units = re.findall(r"[「『（“‘(]?(?:[0-9]+[年月日]|[A-Za-z0-9$%.,:'’–−℃°+-]+ ?|.)", text, re.S) if cjk else text.split(" ")
    for u in units:
        t = (cur + u) if cjk else (cur + " " + u).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else:
            if cur: lines.append(cur.rstrip() if cjk else cur)
            cur = u
    if cur: lines.append(cur)
    # 줄 맨 앞에 오면 안 되는 문장부호는 앞줄로
    if cjk:
        for i in range(1, len(lines)):
            while lines[i] and lines[i][0] in "、。，．・：；！？」）":
                lines[i - 1] += lines[i][0]; lines[i] = lines[i][1:]
        # v269: 마지막 줄에 글자 하나만 남으면(예: '…韓國旅 / 行') 앞줄 끝 글자를 하나 내려 보냄
        if len(lines) >= 2 and len(lines[-1]) == 1 and len(lines[-2]) > 2:
            lines[-1] = lines[-2][-1] + lines[-1]; lines[-2] = lines[-2][:-1]
    return [l for l in lines if l]

TX = {
 "en": {"brand": "This month in Korea", "sub": lambda n: f"{n} things worth knowing before you go", "k": {"fest": "FESTIVAL", "food": "IN SEASON", "trend": "TRENDING NOW", "weather": "WEATHER & WHAT TO WEAR", "data": "BY THE NUMBERS", "tip": "GOOD TO KNOW"},
        "when": "When", "cost": lambda d, c: f"Seoul → {d}, 1 night: about {c} / person", "plan": "Costs and a quick plan: hoolzzeok.com", "end1": "Plan Korea in 3 questions", "end2": "No sign-up · No Korean phone number · Costs in your currency", "src": "Facts checked against 2+ sources. Prices are estimates.", "ai": ""},
 "ja": {"brand": "今月の韓国", "sub": lambda n: f"行く前に知っておきたい{n}つのこと", "k": {"fest": "祭り・イベント", "food": "旬の味", "trend": "いま話題", "weather": "天気と服装", "data": "データで見る", "tip": "知っておきたい"},
        "when": "期間", "cost": lambda d, c: f"ソウル→{d}、1泊2日：1人{c}", "plan": "費用とかんたん旅程：hoolzzeok.com", "end1": "3つの質問で韓国旅行プラン", "end2": "会員登録なし・韓国の電話番号なし・費用はあなたの通貨で", "src": "2つ以上の出典で確認。金額は目安です。", "ai": ""},
 "zh": {"brand": "本月韩国", "sub": lambda n: f"出发前值得知道的{n}件事", "k": {"fest": "节庆活动", "food": "当季美食", "trend": "正在流行", "weather": "天气与穿着", "data": "数据看点", "tip": "实用提示"},
        "when": "时间", "cost": lambda d, c: f"首尔→{d}，2天1夜：每人{c}", "plan": "费用和快速行程：hoolzzeok.com", "end1": "回答3个问题，规划韩国旅行", "end2": "无需注册·无需韩国手机号·用你的货币算费用", "src": "经两个以上来源核实。金额为估算。", "ai": ""},
}

def main():
    ed = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]; lang = sys.argv[3] if len(sys.argv) > 3 else "en"
    costs = json.load(open(sys.argv[4], encoding="utf-8")) if len(sys.argv) > 4 else {}
    base = "zh" if lang == "zh-tw" else lang; X = TX[base]; cjk = base in ("ja", "zh")
    tw = (lambda s: s)
    if lang == "zh-tw":
        try:
            import subprocess
            tw = lambda s: subprocess.run(["node", "-e", "const o=require('opencc-js').Converter({from:'cn',to:'twp'});process.stdout.write(o(require('fs').readFileSync(0,'utf8')))"], input=s, capture_output=True, text=True, env=dict(os.environ, NODE_PATH=subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip())).stdout or s
        except Exception: pass
    if lang == "zh-tw": _tw = tw; tw = lambda s: _tw(s).replace("“", "「").replace("”", "」")   # v280: 대만은 따옴표가 「 」
    T = lambda o: tw((o or {}).get(base) or (o or {}).get("en") or "")
    MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    def when(w):
        try:
            ps = [tuple(map(int, x.strip().split("-"))) for x in str(w).split("~") if x.strip()]
            f = (lambda a: f"{MON[a[1] - 1]} {a[2]}") if base == "en" else (lambda a: f"{a[1]}月{a[2]}日")
            if len(ps) == 1 or ps[0] == ps[1]: return f(ps[0])
            return f"{f(ps[0])} – {f(ps[1])}" if base == "en" else f"{f(ps[0])}{'〜' if base == 'ja' else '至'}{f(ps[1])}"
        except Exception: return str(w)
    os.makedirs(out, exist_ok=True)
    logo = None
    for p in (os.path.join(HERE, "..", "brand", "hoolzzeok_app_icon_512.png"),):
        if os.path.exists(p): logo = Image.open(p).convert("RGBA")
    items = ed["items"]; n = len(items); title = T(ed.get("title")) or ed["ym"]
    files = []

    def foot(d, im, i, inset=0):
        d.text((72 + inset, H - 96 - inset), "hoolzzeok.com", font=font("bold", "en", 34), fill=TEAL)
        if i is not None:
            s = f"{i}/{n}"; f = font("bold", "en", 34); d.text((W - 72 - d.textlength(s, font=f), H - 96), s, font=f, fill="#6B7A7D")
        if logo is not None:
            lg = logo.resize((64, 64)); im.paste(lg, (W - 72 - 64 - inset, 64 + inset), lg)

    # 표지
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.rounded_rectangle((56, 56, W - 56, H - 56), radius=48, outline=TEAL, width=6)
    m = ed["ym"].split("-")
    big = font("black", "en", 300); d.text((96, 230), str(int(m[1])).zfill(2), font=big, fill=TEAL)
    d.text((104, 560), m[0], font=font("black", "en", 96), fill=INK)
    y = 720
    for l in wrap(d, tw(X["brand"]), font("black", lang if cjk else "en", 88), W - 200, cjk): d.text((100, y), l, font=font("black", lang if cjk else "en", 88), fill=INK); y += 104
    y += 16
    for l in wrap(d, title, font("bold", lang if cjk else "en", 52), W - 200, cjk): d.text((100, y), l, font=font("bold", lang if cjk else "en", 52), fill=TEAL); y += 66
    y += 10
    for l in wrap(d, tw(X["sub"](n)), font("medium", lang if cjk else "en", 40), W - 200, cjk): d.text((100, y), l, font=font("medium", lang if cjk else "en", 40), fill="#46555A"); y += 54
    foot(d, im, None, inset=40); f0 = os.path.join(out, "00_cover.png"); im.save(f0); files.append(f0)

    # 칸
    for i, it in enumerate(items, 1):
        im = Image.new("RGB", (W, H), "#FFFFFF"); d = ImageDraw.Draw(im)
        d.rectangle((0, 0, W, 250), fill=TEAL)
        lab = tw(X["k"].get(it.get("k"), X["k"]["trend"]))
        fl = font("black", lang if cjk else "en", 40); d.text((72, 96), lab, font=fl, fill=CREAM)
        d.text((72, 160), title, font=font("bold", lang if cjk else "en", 34), fill=MINT)
        y = 310; ft = font("black", lang if cjk else "en", 72 if not cjk else 68)
        for l in wrap(d, T(it.get("t")), ft, W - 144, cjk)[:4]: d.text((72, y), l, font=ft, fill=INK); y += 88
        if it.get("when"):
            y += 8; fw = font("bold", lang if cjk else "en", 36); d.text((72, y), f"{tw(X['when'])}: {when(it['when'])}", font=fw, fill=TEAL); y += 60
        y += 18; fd = font("medium", lang if cjk else "en", 42)
        for l in wrap(d, T(it.get("d")), fd, W - 144, cjk)[:8]: d.text((72, y), l, font=fd, fill="#3A4A4F"); y += 60
        cc = (costs.get(lang) or {}).get(it.get("dest") or "") or {}
        if cc.get("cost") and it.get("dest") != "seoul":
            y = max(y + 36, 1080); fc = font("bold", lang if cjk else "en", 36); s = tw(X["cost"](cc.get("name") or it["dest"], cc["cost"]))
            tw_ = d.textlength(s, font=fc); d.rounded_rectangle((72, y, 72 + min(W - 144, tw_ + 48), y + 72), radius=36, fill=SOFT); d.text((96, y + 15), s, font=fc, fill=TEAL)
        foot(d, im, i); f = os.path.join(out, f"{i:02d}.png"); im.save(f); files.append(f)

    # 마지막
    im = Image.new("RGB", (W, H), TEAL); d = ImageDraw.Draw(im)
    if logo is not None: lg = logo.resize((220, 220)); im.paste(lg, ((W - 220) // 2, 260), lg)
    y = 560; fe = font("black", lang if cjk else "en", 76)
    for l in wrap(d, tw(X["end1"]), fe, W - 160, cjk): d.text(((W - d.textlength(l, font=fe)) / 2, y), l, font=fe, fill=CREAM); y += 92
    y += 20; fs = font("medium", lang if cjk else "en", 38)
    for l in wrap(d, tw(X["end2"]), fs, W - 200, cjk): d.text(((W - d.textlength(l, font=fs)) / 2, y), l, font=fs, fill=SOFT); y += 52
    fu = font("black", "en", 56); u = "hoolzzeok.com"; d.text(((W - d.textlength(u, font=fu)) / 2, y + 60), u, font=fu, fill=MINT)
    fn = font("medium", lang if cjk else "en", 28); s = tw(X["src"]); d.text(((W - d.textlength(s, font=fn)) / 2, H - 110), s, font=fn, fill=SOFT)
    f = os.path.join(out, f"{n + 1:02d}_end.png"); im.save(f); files.append(f)
    print("카드", len(files), "장 →", out)

if __name__ == "__main__":
    main()
