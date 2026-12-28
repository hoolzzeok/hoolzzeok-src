/* v283 외국어 일정 쪽(/{en,ja,zh-tw,zh-cn}/korea-itinerary/<일정>/)마다 공유 미리보기 그림(1200x630 JPG).
   LINE·Threads·WhatsApp에 링크를 붙이면 그 도시 사진과 "釜山4天3夜"가 보이게. 금액은 넣지 않음(환율로 매일 바뀌면 매일 다시 그려야 함).
   제목·사진은 build_trip.js가 만든 쪽에서 읽음. 글과 사진이 같으면 다시 안 그림(파일 이름에 해시). 실패해도 빌드는 계속(언어별 기본 그림 유지)
   사용: node build_og_trip.js [사이트 폴더]   (build_trip.js 바로 뒤) */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com', SITE = 'https://www.hoolzzeok.com', IMG = path.join(OUT, 'og', 't'), VER = 'v1';
const CR = {en: 'Photo: Korea Tourism Organization', ja: '写真：韓国観光公社', 'zh-tw': '照片：韓國觀光公社', 'zh-cn': '照片：韩国观光公社'};
const FONT = {en: '"Pretendard Variable",sans-serif', ja: '"Pretendard Variable","Noto Sans CJK JP",sans-serif', 'zh-tw': '"Pretendard Variable","Noto Sans CJK TC",sans-serif', 'zh-cn': '"Pretendard Variable","Noto Sans CJK SC",sans-serif'};
const HL = {en: 'en', ja: 'ja', 'zh-tw': 'zh-Hant-TW', 'zh-cn': 'zh-Hans'};
let CSS = ''; try { CSS = fs.readFileSync(path.join(OUT, 'vendor/pretendard/pretendard.css'), 'utf8').replace(/url\(\/vendor\//g, `url(file://${OUT}/vendor/`); } catch (e) {}
const card = j => `<!doctype html><html lang="${HL[j.lg]}"><head><meta charset="utf-8"><style>${CSS}</style><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;display:flex;background:#161B22;color:#fff;font-family:${FONT[j.lg]};letter-spacing:-.01em;-webkit-font-smoothing:antialiased;word-break:${j.lg === 'en' ? 'normal' : 'keep-all'}}
.l{width:560px;padding:56px 40px 52px 60px;display:flex;flex-direction:column}.b{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:800;letter-spacing:-.04em}.b img{width:52px;height:52px;border-radius:13px}
h1{margin-top:auto;font-size:${j.lg !== 'en' && !/[＋+から ]/.test(j.t) && j.t.length > 6 ? Math.floor(456 / j.t.length) : j.t.length > (j.lg === 'en' ? 22 : 11) ? 60 : 72}px;line-height:1.16;font-weight:800;text-wrap:balance}p{margin-top:18px;font-size:33px;line-height:1.35;font-weight:600;color:#C9D0E8}
.f{margin-top:auto;font-size:26px;font-weight:700;color:#9BA8F5}.r{flex:1;display:flex;gap:6px;position:relative}.r div{flex:1;background:#222 center/cover}.c{position:absolute;left:0;bottom:0;padding:7px 14px;background:rgba(22,27,34,.72);font-size:18px}
</style></head><body><div class="l"><div class="b"><img src="file://${OUT}/img/app-192.png" alt="">Hoolzzeok</div><h1>${j.t.replace('から', 'から<wbr>')}</h1><p>${j.s}</p><div class="f">hoolzzeok.com</div></div><div class="r">${j.ph.map(x => `<div style="background-image:url(file://${OUT}${x})"></div>`).join('')}<span class="c">${CR[j.lg]}</span></div></body></html>`;
(async () => {
  let chromium; try { ({chromium} = require('playwright')); } catch (e) { console.log('og-trip: playwright 없음 → 기본 그림 유지'); return; }
  const jobs = [];
  for (const lg of Object.keys(CR)) { const d = path.join(OUT, lg, 'korea-itinerary'); if (!fs.existsSync(d)) continue;
    for (const slug of [...fs.readdirSync(d), ...['day-trips-from-seoul', 'day-trips-from-busan', 'korea-lunar-new-year', 'korea-cherry-blossom', 'best-time-to-visit-korea'].map(x => '../' + x)]) { const f = path.join(d, slug, 'index.html'); if (!fs.existsSync(f)) continue; const h = fs.readFileSync(f, 'utf8');
      const h1 = (h.match(/<h1>([^<]+)<\/h1>/) || [])[1], hero = (h.match(/<div class="hero[^>]*>[\s\S]*?<\/div>/) || [''])[0], ph = [...hero.matchAll(/srcset="[^"]*?, (\/img\/g\/[^ ]+) 800w"/g)].map(m => m[1]); if (!h1 || !ph.length) continue;
      const m = h1.match(/^(.+?)(?:: |：)(.+)$/) || h1.match(/^(.+？)(.+)$/); const j = {lg, slug, f, t: m ? m[1] : h1, s: m ? m[2][0].toUpperCase() + m[2].slice(1) : '', ph}; j.name = `${lg}-${slug.replace('../', '')}-${crypto.createHash('sha1').update(JSON.stringify([VER, j.t, j.s, ph])).digest('hex').slice(0, 8)}.jpg`; jobs.push(j); } }
  if (!jobs.length) { console.log('og-trip: 일정 쪽 없음'); return; }
  fs.mkdirSync(IMG, {recursive: true}); const todo = jobs.filter(j => !fs.existsSync(path.join(IMG, j.name)));
  if (todo.length) { const b = await chromium.launch(); try { const p = await b.newPage({viewport: {width: 1200, height: 630}}); const tmp = path.join(os.tmpdir(), 'hz_og_trip.html');
    for (const j of todo) { fs.writeFileSync(tmp, card(j)); await p.goto('file://' + tmp, {waitUntil: 'load'}); await p.evaluate(() => document.fonts.ready); await p.screenshot({path: path.join(IMG, j.name), type: 'jpeg', quality: 78}); } } finally { await b.close(); } }
  for (const j of jobs) { if (!fs.existsSync(path.join(IMG, j.name))) continue; const h = fs.readFileSync(j.f, 'utf8');
    const k = h.replace(/<meta property="og:image" content="[^"]*">(?:<meta property="og:image:(?:width|height|alt)" content="[^"]*">)*/, `<meta property="og:image" content="${SITE}/og/t/${j.name}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${j.t}">`); if (k !== h) fs.writeFileSync(j.f, k); }
  const want = new Set(jobs.map(j => j.name)); let gone = 0; for (const n of fs.readdirSync(IMG)) if (!want.has(n)) { fs.unlinkSync(path.join(IMG, n)); gone++; }
  console.log(`og-trip: 일정 ${jobs.length}쪽, 새로 그림 ${todo.length}, 지움 ${gone}`);
})().catch(e => { console.log('og-trip: 실패 → 기본 그림 유지 (' + e.message + ')'); });
