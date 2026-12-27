// v264: 경비 페이지(/gyeongbi/<출발>-<도착>/)마다 공유 미리보기 그림(1200x630)을 만든다.
// 카톡·블로그에 링크를 붙이면 "서울 → 부산 · 1박 2일 1인 약 19만 3천 원"이 그림으로 보이게.
// - 숫자는 각 페이지의 큰 글씨(build_seo.js가 쓴 것)에서 읽는다 → 계산은 한 곳(build_seo)만.
// - 글이 같으면 다시 그리지 않는다(파일 이름에 글의 해시). 안 쓰는 옛 그림은 지운다.
// - 실패해도 사이트 빌드는 멈추지 않는다(기본 그림 og-ko.png 그대로).
// - v284: 오른쪽에 도착지 사진(관광공사 공공누리 1유형, guide/og_photo/<도착지>.jpg). 사진이 들어가 PNG는 너무 커서 JPG로. 사진 없는 곳(평창·군산)은 글만
// 쓰는 법: node build_og.js <사이트 폴더>
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const OUT = process.argv[2] || "/home/claude/www.hoolzzeok.com";
const SITE = "https://www.hoolzzeok.com";
// 그림은 img/ 밖(og/r/)에 둔다: build_www.py가 매번 img/를 지우고 다시 복사하므로, 그 안에 두면 매번 다시 그려져 저장소가 커짐
const DIR = path.join(OUT, "gyeongbi"), IMG = path.join(OUT, "og", "r");
// v278: 제목 모양이 구간마다 달라져서(시간표가 있으면 시간표 먼저) 제목 대신 본문의 큰 글씨에서 읽음 → 제주 같은 섬 구간도 그림이 생김
const pick = (h, re) => (h.match(re) || [])[1];
const read = h => { const r = {from: pick(h, /<h1>(.+?)에서 /), to: pick(h, /<h1>.+?에서 (.+?) <span/), n1: pick(h, /<h2>1박 2일 경비: 1인 약 ([^<]+)<\/h2>/), n2: pick(h, /<h2>2박 3일이면: 1인 약 ([^<]+)<\/h2>/)}; const by = pick(h, /<span>1박 2일 경비 \(([^)]+)\)<\/span>/); if (by && by !== "버스·기차") r.by = by; return r.from && r.to && r.n1 && r.n2 ? r : null; };
// v285: 도착지별 쪽(/gyeongbi/<도착지>/)은 '○○ 1박 2일'과 '서울 출발' 금액
const readD = h => { const r = {d: pick(h, /<h1>(.+?) 1박 2일 /), from: pick(h, /<li><span>([^<]+?)에서 가면<\/span>/), n1: pick(h, /에서 가면<\/span><b>1인 ([^<]+)<\/b>/), n2: pick(h, /<span>2박 3일이면<\/span><b>1인 ([^<]+)<\/b>/), by: pick(h, /에서 가면<\/span><b>[^<]+<\/b><small>1박 2일, (.+?) 왕복 포함/)}; return r.d && r.from && r.n1 && r.n2 ? r : null; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
let FONT_CSS = "";
try { FONT_CSS = fs.readFileSync(path.join(OUT, "vendor/pretendard/pretendard.css"), "utf8").replace(/url\(\/vendor\//g, `url(file://${OUT}/vendor/`); } catch (e) {}
const ym = (() => { const d = new Date(Date.now() + 9 * 3600e3); return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`; })();

const PHD = path.join(__dirname, "guide", "og_photo");
const FOCUS = {geoje: "30%", yangyang: "30%", jeonju: "50%"};   // 가로로 자를 때 남길 곳
function card(r) {
  const ph = r.ph ? `<div class="ph" style="background-image:url(file://${path.join(PHD, r.ph)});background-position:${FOCUS[r.ph.replace(".jpg", "")] || "50%"} center"><span>사진: 한국관광공사</span></div>` : "";
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<style>${FONT_CSS}</style>
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px}
body{font-family:"Pretendard Variable",Pretendard,"Noto Sans CJK KR",sans-serif;background:#161B22;color:#fff;padding:64px 72px;display:flex;flex-direction:column;letter-spacing:-.02em;-webkit-font-smoothing:antialiased}
.top{display:flex;align-items:center;gap:16px;font-size:30px;font-weight:800;letter-spacing:-.05em}
.top img{width:56px;height:56px;border-radius:14px}
.route{margin-top:44px;font-size:64px;font-weight:800;line-height:1.1;letter-spacing:-.035em}
.route i{font-style:normal;color:#9BA8F5;padding:0 14px}
.lbl{margin-top:30px;font-size:30px;font-weight:600;opacity:.72}
.big{font-size:104px;font-weight:800;letter-spacing:-.045em;line-height:1.05;margin-top:4px}
.sub{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;font-size:28px;font-weight:600}
.sub b{font-weight:800}
.sub span{opacity:.62;font-size:24px}
.ph{position:absolute;right:0;top:0;bottom:0;width:440px;background-size:cover}.ph span{position:absolute;left:0;bottom:12px;padding:6px 12px;background:rgba(22,27,34,.72);font-size:17px;font-weight:600}
.has .sub{flex-direction:column;align-items:flex-start;gap:8px}.has .sub span{font-size:22px}
.bar{position:absolute;left:0;right:0;bottom:0;height:12px;background:linear-gradient(90deg,#7FB2FF 0 30%,#FFBE7A 30% 52%,#B9A6FF 52% 70%,#5DD3C6 70% 86%,#F5A3C7 86%)}
</style></head><body${ph ? ' class="has"' : ''}>${ph}
<div class="top"><img src="file://${OUT}/img/app-192.png" alt="">훌쩍</div>
<div class="route">${r.d ? esc(r.d) + ' 1박 2일' : `${esc(r.from)}<i>→</i>${esc(r.to)}`}</div>
<div class="lbl">${r.d ? esc(r.from) + ' 출발 · 1인 예상 경비' : '1박 2일 · 1인 예상 경비'}</div>
<div class="big">약 ${esc(r.n1)}</div>
<div class="sub"><div>2박 3일이면 <b>약 ${esc(r.n2)}</b></div><span>${esc(r.by || "버스·기차")}, 보통 여행 기준 · ${ym} · hoolzzeok.com</span></div>
<div class="bar"></div>
</body></html>`;
}

(async () => {
  if (!fs.existsSync(DIR)) { console.log("og: 경비 페이지 없음, 건너뜀"); return; }
  let chromium;
  try { ({chromium} = require("playwright")); } catch (e) { console.log("og: playwright 없음 → 기본 그림 유지"); return; }
  fs.mkdirSync(IMG, {recursive: true});
  const jobs = [];
  for (const slug of fs.readdirSync(DIR)) {
    const f = path.join(DIR, slug, "index.html");
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, "utf8");
    const r = slug.includes('-') ? read(html) : readD(html);
    if (!r) { console.error('og: 못 읽은 쪽 ' + slug); continue; }
    const to = slug.includes("-") ? slug.split("-").slice(1).join("-") : slug; if (fs.existsSync(path.join(PHD, to + ".jpg"))) r.ph = to + ".jpg";
    const h = crypto.createHash("sha1").update(JSON.stringify(r) + ym + "v5").digest("hex").slice(0, 10);
    jobs.push({slug, f, html, r, name: `${slug}-${h}.jpg`});
  }
  const want = new Set(jobs.map(j => j.name));
  const todo = jobs.filter(j => !fs.existsSync(path.join(IMG, j.name)));
  let made = 0;
  if (todo.length) {
    const b = await chromium.launch();
    try {
      const p = await b.newPage({viewport: {width: 1200, height: 630}, deviceScaleFactor: 1});
      const tmp = path.join(require("os").tmpdir(), "hz_og.html");
      for (const j of todo) {
        fs.writeFileSync(tmp, card(j.r));
        await p.goto("file://" + tmp, {waitUntil: "load"});
        await p.evaluate(() => document.fonts.ready);
        await p.screenshot({path: path.join(IMG, j.name), type: "jpeg", quality: 70});
        made++;
      }
    } finally { await b.close(); }
  }
  // 페이지의 og:image·twitter:image를 그 페이지 그림으로
  let set = 0;
  for (const j of jobs) {
    if (!fs.existsSync(path.join(IMG, j.name))) continue;
    const url = `${SITE}/og/r/${j.name}`;
    const alt = `${j.r.d ? j.r.d + ' 여행, ' + j.r.from + ' 출발' : j.r.from + ' → ' + j.r.to} 1박 2일 1인 약 ${j.r.n1}, 2박 3일 약 ${j.r.n2}`;
    let out = j.html.replace(/\n?<meta property="og:image:(?:width|height|alt)" content="[^"]*">/g, "")
      .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${url}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="${esc(alt)}">`)
      .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${url}">`);
    if (out !== j.html) { fs.writeFileSync(j.f, out); set++; }
  }
  // 안 쓰는 옛 그림 지우기
  let gone = 0;
  for (const n of fs.readdirSync(IMG)) if (/\.(png|jpg)$/.test(n) && !want.has(n)) { fs.unlinkSync(path.join(IMG, n)); gone++; }
  console.log(`og: 경비 페이지 ${jobs.length}개, 새로 그림 ${made}, 연결 ${set}, 지움 ${gone}`);
})().catch(e => { console.log("og: 실패 → 기본 그림 유지 (" + e.message + ")"); process.exitCode = 0; });
