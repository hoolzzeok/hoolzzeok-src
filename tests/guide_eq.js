/* v280 '안내 쪽 금액 = 버튼을 누르면 나오는 금액' (한국어 경비 쪽, 외국어 교통 쪽, 이달의 한국, 외국어 일정 쪽)
   쓰는 법: NODE_PATH=$(npm root -g) node guide_eq.js [사이트 폴더] [건너뛰기 간격, 기본 9] */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const W = process.argv[2] || '/home/claude/www.hoolzzeok.com', STEP = +process.argv[3] || 9, F = 'file:///home/claude/hoolzzeok_site/index.html';
const rd = u => { const f = path.join(W, u, 'index.html'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; }, un = s => s.replace(/&amp;/g, '&'), num = s => +String(s).replace(/[^\d]/g, '');
const ls = (d, k) => fs.existsSync(path.join(W, d)) ? fs.readdirSync(path.join(W, d)).filter(x => x !== 'index.html' && fs.statSync(path.join(W, d, x)).isDirectory()).filter((_, i) => i % k === 0) : [];
(async () => {
  const b = await chromium.launch(); let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('  X ' + m); } };
  const open = async (loc, q) => { const c = await b.newContext({viewport: {width: 390, height: 844}, locale: loc}), p = await c.newPage(); await p.route(/^https:/, r => r.abort()); await p.goto(F + q); await p.waitForTimeout(700); const t = await p.evaluate(() => [(document.querySelector('#t-total') || {}).textContent || '', document.body.innerText]); await c.close(); return t; };
  /* 1 한국어: 표의 합계(보통) = 결과 합계, 1박·2박 */
  for (const d of ls('gyeongbi', STEP)) { const t = rd('gyeongbi/' + d); if (!t) continue;
    const tb = [...t.matchAll(/<table>[\s\S]*?<\/table>/g)].map(m => m[0]).filter(x => /입장료/.test(x)), sum = x => [...x.match(/<tr class="sum">[\s\S]*?<\/tr>/)[0].matchAll(/<td>([\d,]+)<\/td>/g)].map(m => num(m[1]));
    if (tb.length !== 2) { chk(false, d + ' 표가 둘이 아님'); continue; }
    const heads = [...tb[0].matchAll(/<th scope="col">([^<]*)<\/th>/g)].map(m => m[1]), key = num((t.match(/1인 약 (\d+)만/) || [])[1]);
    for (const n of [1, 2]) { const q = un(t.match(new RegExp(`/(\\?from=[a-z-]+&amp;to=[a-z-]+&amp;nights=${n})"`))[1]), v = num((await open('ko-KR', q))[0]); chk(n === 1 ? sum(tb[0]).includes(v) && sum(tb[1]).length === 3 : sum(tb[1])[1] === v, `${d} ${n}박: 쪽 ${n === 1 ? sum(tb[0]) + ' ' + heads : sum(tb[1])[1]} / 계산기 ${v}`); } }
  /* 2 외국어 교통 쪽: 맨 위 '1박 2일' 칸 = 버튼을 누른 결과 */
  for (const [lg, loc, st] of [['en', 'en-US', 5], ['ja', 'ja-JP', 11], ['zh-tw', 'zh-TW', 11], ['zh-cn', 'zh-CN', 13], ['de', 'de-DE', 13], ['es', 'es-ES', 17], ['fr', 'fr-FR', 19]]) for (const d of ls(lg + '/korea-transport', st)) { const t = rd(`${lg}/korea-transport/${d}`); if (!t) continue;
    const li = [...t.match(/<ul class="key">[\s\S]*?<\/ul>/)[0].matchAll(/<li>[\s\S]*?<\/li>/g)].map(m => m[0]).pop(), a = num((li.match(/[\d.,\u202f\u00a0]+\s?€|\$[\d,]+|[\d,]+\s?[円元]/) || [''])[0]), q = un(t.match(/class="cta" href="\/(\?from=[^"]+)"/)[1]);
    const x = (await open(loc, q))[1].replace(/\s+/g, ' '), usd = [...x.matchAll(/(?:NT\$|\$|€)\s?[\d,]+|[\d,]+\s?[円元]/g)].map(m => num(m[0])); chk(a > 0 && usd.slice(0, 12).includes(a), `${lg} ${d}: 쪽 ${a} / 계산기 ${usd.slice(0, 6)}`); }
  /* 3 이달의 한국 */
  for (const [lg, loc] of [['en', 'en-US'], ['zh-tw', 'zh-TW']]) { const ym = ls(lg + '/korea-this-month', 1).pop(), t = ym && rd(`${lg}/korea-this-month/${ym}`); if (!t) continue;
    for (const m of t.matchAll(/→[^<]*?\$([\d,]+)[^<]*<\/p>[\s\S]{0,200}?href="\/(\?[^"]*to=[^"]+)"/g)) { const v = num((await open(loc, un(m[2])))[0]); chk(num(m[1]) === v, `이달의 한국 ${lg} ${m[2]}: 쪽 ${m[1]} / 계산기 ${v}`); } }
  await b.close(); console.log(`안내 쪽 = 계산기: 맞음 ${ok} / 틀림 ${bad}`); process.exit(bad ? 1 : 0);
})();
