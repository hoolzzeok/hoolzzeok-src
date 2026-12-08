# 훌쩍요원 2.0 SVG 생성기 (부품 조립식 → 모든 표정의 선 굵기·색 통일)
T, CR, INK, MI, SH = "#0B7A75", "#F3EDDC", "#1B2230", "#45C4B8", "#DDD1B4"
SW = 7
OUT = "/home/claude/meeting/character/"
ST = f'stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round"'

def ears(mode="normal"):
    L = "M64 54C42 56 26 84 28 120C29 136 32 148 38 156Q44 148 49 154Q55 146 60 148C61 122 63 96 68 70Z"
    rot = {"normal": 0, "perk": 10, "droop": -12}[mode]
    l = f'<path d="{L}" fill="{CR}" {ST} transform="rotate({-rot} 64 60)"/>'
    r = f'<g transform="translate(200 0) scale(-1 1)"><path d="{L}" fill="{CR}" {ST} transform="rotate({-rot} 64 60)"/></g>'
    return l + r

def body(cid):
    return (f'<g clip-path="url(#{cid})"><path d="M52 210C52 166 72 140 100 140C128 140 148 166 148 210Z" fill="{CR}" {ST}/>'
            f'<ellipse cx="100" cy="152" rx="34" ry="9" fill="{SH}"/>'
            f'<path d="M70 158Q100 174 130 158" fill="none" {ST}/>'
            f'<circle cx="100" cy="172" r="8" fill="{MI}" {ST.replace(str(SW), "5", 1)}/></g>')

HEAD = "M100 40C132 40 154 62 154 94Q157 106 151 116Q155 127 144 132Q144 140 136 140Q132 151 121 147Q111 157 100 151Q89 157 79 147Q68 151 64 140Q56 140 56 132Q45 127 49 116Q43 106 46 94C46 62 68 40 100 40Z"
def head():
    tuft_fill = "M88 52C84 32 96 18 112 16C104 24 104 30 108 36C114 28 126 24 134 30C124 32 118 40 118 54Z"
    tuft_line = "M88 46C86 30 97 18 112 16C104 24 104 30 108 36C114 28 126 24 134 30C125 32 119 38 117 46"
    return (f'<path d="{HEAD}" fill="{CR}" {ST}/>'
            f'<path d="{tuft_fill}" fill="{CR}"/><path d="{tuft_line}" fill="none" {ST}/>')

LENS_L = "M54 80H95V91C95 103 87 111 75 111C62 111 54 103 54 91Z"
LENS_R = "M105 80H146V91C146 103 138 111 125 111C112 111 105 103 105 91Z"
def glasses(tf="", glint=True, big=False):
    g = (f'<g transform="{tf}"><path d="{LENS_L}" fill="{INK}" {ST}/><path d="{LENS_R}" fill="{INK}" {ST}/>'
         f'<path d="M95 85H105" {ST}/>')
    if glint:
        w = 6 if big else 5
        g += (f'<path d="M62 97L72 86M114 97L124 86" stroke="{MI}" stroke-width="{w}" stroke-linecap="round"/>'
              f'<path d="M72 99L77 93M124 99L129 93" stroke="{MI}" stroke-width="3" stroke-linecap="round"/>')
    return g + "</g>"

NOSE = f'<path d="M88 119C88 112 112 112 112 119C112 126 105 130 100 130C95 130 88 126 88 119Z" fill="{INK}"/><ellipse cx="95" cy="117" rx="3.5" ry="2.2" fill="{CR}"/>'
MOUTH = {
 "smile": f'<path d="M100 130V134M88 133Q94 141 100 134Q106 141 112 133" fill="none" {ST.replace(str(SW),"6",1)}/>',
 "open":  f'<path d="M86 133Q100 133 114 133Q112 150 100 150Q88 150 86 133Z" fill="{INK}" {ST.replace(str(SW),"5",1)}/><path d="M93 145Q100 140 107 145Q104 149 100 149Q96 149 93 145Z" fill="{MI}"/>',
 "o":     f'<ellipse cx="104" cy="139" rx="5" ry="5.5" fill="{INK}"/>',
 "wavy":  f'<path d="M86 139Q93 134 100 139Q107 144 114 139" fill="none" {ST.replace(str(SW),"6",1)}/>',
 "calm":  f'<path d="M92 136Q100 142 108 136" fill="none" {ST.replace(str(SW),"6",1)}/>',
}

def paw(x, y, rot=0):
    return (f'<g transform="translate({x} {y}) rotate({rot})"><path d="M-14 3C-14 -9 -8 -15 0 -15C8 -15 14 -9 14 3C14 10 8 14 0 14C-8 14 -14 10 -14 3Z" fill="{CR}" {ST}/>'
            f'<path d="M-5 -14V-7M5 -14V-7" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/></g>')
def arm(d):  # 통 모양 팔: 잉크 굵은 선 위에 크림 선 → 테두리 7 유지
    return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="30" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{CR}" stroke-width="16" stroke-linecap="round"/>'
def spark(x, y, s=1, c=MI):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 -12Q2 -2 12 0Q2 2 0 12Q-2 2 -12 0Q-2 -2 0 -12Z" fill="{c}" stroke="{INK}" stroke-width="{3/s:.1f}" stroke-linejoin="round"/>'

def svg(name, title, inner, cid):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-labelledby="{cid}-t">'
            f'<title id="{cid}-t">{title}</title>'
            f'<defs><clipPath id="{cid}"><circle cx="100" cy="100" r="96"/></clipPath></defs>'
            f'<circle cx="100" cy="100" r="96" fill="{T}"/>{inner}</svg>')

def face(glass="on", mouth="smile", tilt=0, ear="normal", extra_face=""):
    g = ""
    if glass == "on": g = glasses()
    elif glass == "big": g = glasses(big=True)
    elif glass == "slid":  # 미안: 안경이 코까지 흘러내림 + 걱정 눈
        g = (f'<path d="M62 70L82 62M138 70L118 62" fill="none" {ST.replace(str(SW),"6",1)}/>'
             f'<circle cx="75" cy="82" r="6.5" fill="{INK}"/><circle cx="125" cy="82" r="6.5" fill="{INK}"/>'
             f'<circle cx="77" cy="80" r="2" fill="{CR}"/><circle cx="127" cy="80" r="2" fill="{CR}"/>'
             + glasses("translate(0 14) rotate(-6 100 96)", glint=False))
    elif glass == "up":   # 쉬는 중: 안경을 머리 위로 + 감은 눈
        g = (glasses("translate(100 58) scale(.78) translate(-100 -95)", glint=True)
             + f'<path d="M62 94Q75 104 88 94M112 94Q125 104 138 94" fill="none" {ST}/>')
    return (f'<g transform="rotate({tilt} 100 150)">{ears(ear)}{head()}{g}{NOSE}{MOUTH[mouth]}{extra_face}</g>')

P = {}
P["base"] = ("훌쩍요원 — 기본", lambda c: body(c) + face())
P["hello"] = ("훌쩍요원 — 반가워요(손 흔들기)", lambda c: body(c) + face(tilt=-4, ear="perk", mouth="open")
    + arm("M138 176C156 160 164 132 166 112") + paw(166, 98, 14)
    + f'<path d="M180 78Q189 90 186 104M178 62Q194 74 195 94" fill="none" stroke="{MI}" stroke-width="5" stroke-linecap="round"/>')
P["thinking"] = ("훌쩍요원 — 계산하고 있어요", lambda c: body(c) + face(tilt=6, mouth="o",
    extra_face=f'<path d="M58 70Q70 58 86 66" fill="none" {ST.replace(str(SW),"6",1)}/>')
    + arm("M136 182C140 168 134 158 126 152") + paw(124, 150, -20)
    + f'<g><rect x="132" y="14" width="58" height="34" rx="17" fill="{CR}" {ST}/><path d="M146 46L140 58L158 47" fill="{CR}" {ST}/><rect x="140" y="40" width="20" height="5" fill="{CR}"/>'
      f'<circle cx="149" cy="31" r="5" fill="{T}"/><circle cx="161" cy="31" r="5" fill="{T}"/><circle cx="173" cy="31" r="5" fill="{MI}"/></g>')
P["tada"] = ("훌쩍요원 — 짜잔, 결과가 나왔어요", lambda c: body(c)
    + arm("M70 172C48 156 36 120 36 96") + arm("M130 172C152 156 164 120 164 96")
    + face(glass="big", mouth="open", ear="perk") + paw(36, 82, -12) + paw(164, 82, 12)
    + spark(24, 30, 1.1) + spark(178, 28, .9, CR) + spark(100, 6, .7) + spark(188, 150, .7, CR) + spark(12, 150, .7))
P["point"] = ("훌쩍요원 — 여기를 보세요(안내)", lambda c: body(c) + face(tilt=5)
    + arm("M134 176C152 166 164 150 172 136") + paw(176, 128, 60)
    + f'<path d="M190 104L198 98M192 122H200M188 140L196 146" stroke="{MI}" stroke-width="5" stroke-linecap="round"/>')
P["sorry"] = ("훌쩍요원 — 미안해요(찾지 못했어요)", lambda c: body(c) + face(glass="slid", mouth="wavy", ear="droop")
    + paw(86, 178, -8) + paw(114, 178, 8)
    + f'<path d="M156 52C156 52 146 66 146 72A10 10 0 0 0 166 72C166 66 156 52 156 52Z" fill="{MI}" {ST.replace(str(SW),"5",1)}/>')
P["rest"] = ("훌쩍요원 — 쉬는 중", lambda c: body(c) + face(glass="up", mouth="calm", tilt=-6, ear="droop")
    + paw(80, 182, 0) + paw(120, 182, 0)
    + f'<text x="150" y="58" font-family="sans-serif" font-weight="900" font-size="26" fill="{CR}" stroke="{INK}" stroke-width="4" paint-order="stroke">Z</text>'
      f'<text x="172" y="36" font-family="sans-serif" font-weight="900" font-size="18" fill="{MI}" stroke="{INK}" stroke-width="3.5" paint-order="stroke">z</text>')

for k, (title, fn) in P.items():
    cid = f"hz2-{k}"
    open(OUT + f"hz2_{k}.svg", "w").write(svg(k, title, fn(cid), cid))
print("ok", list(P))
