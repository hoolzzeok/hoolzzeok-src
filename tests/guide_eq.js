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
  const GA = ls('gyeongbi', 1);
  for (const d of GA.filter(x => x.includes('-')).filter((_, i) => i % STEP === 0)) { const t = rd('gyeongbi/' + d); if (!t) continue;
    const tb = [...t.matchAll(/<table>[\s\S]*?<\/table>/g)].map(m => m[0]).filter(x => /입장료/.test(x)), sum = x => [...x.match(/<tr class="sum">[\s\S]*?<\/tr>/)[0].matchAll(/<td>([\d,]+)<\/td>/g)].map(m => num(m[1]));
    if (tb.length !== 2) { chk(false, d + ' 표가 둘이 아님'); continue; }
    const heads = [...tb[0].matchAll(/<th scope="col">([^<]*)<\/th>/g)].map(m => m[1]), key = num((t.match(/1인 약 (\d+)만/) || [])[1]);
    for (const n of [1, 2]) { const q = un(t.match(new RegExp(`/(\\?from=[a-z-]+&amp;to=[a-z-]+&amp;nights=${n})"`))[1]), v = num((await open('ko-KR', q))[0]); chk(n === 1 ? sum(tb[0]).includes(v) && sum(tb[1]).length === 3 : sum(tb[1])[1] === v, `${d} ${n}박: 쪽 ${n === 1 ? sum(tb[0]) + ' ' + heads : sum(tb[1])[1]} / 계산기 ${v}`); }
    /* v291 당일치기 금액 = '당일치기로 계산하기'를 누른 결과(천 원 단위) */
    const dm = t.match(/당일 경비는[^<]*?1인 약 (?:(\d+)만)?\s*(?:(\d+)천)?\s*원/), dq = t.match(/\/(\?from=[a-z-]+&amp;to=[a-z-]+&amp;nights=0)"/); chk(!!dm === !!dq, d + ' 당일치기 버튼과 금액 짝');
    if (dm && dq) { const v = num((await open('ko-KR', un(dq[1])))[0]), w = (+dm[1] || 0) * 10000 + (+dm[2] || 0) * 1000; chk(Math.abs(v - w) <= 500, `${d} 당일: 쪽 ${w} / 계산기 ${v}`); } }
  /* 1-2 도착지별 쪽(v285): 출발지 표의 1박·2박 금액 = 그 출발지 버튼을 누른 결과, 현지 경비 = 합계 - 왕복 교통 */
  for (const [i, d] of GA.filter(x => !x.includes('-')).filter((_, i) => i % Math.max(3, Math.round(STEP / 2)) === 0).entries()) { const t = rd('gyeongbi/' + d); if (!t) continue;
    const rows = [...t.match(/<table class="org">[\s\S]*?<\/table>/)[0].matchAll(/<tr><th scope="row">([\s\S]*?)<\/th><td>([\d,]+)<\/td><td>([\d,]+)<\/td><td>([\d,]+)<\/td>/g)].map(m => [m[1], num(m[2]), num(m[3]), num(m[4])]), k = i % rows.length, R = rows[k];
    const q = un([...t.match(/<p class="links pick">[\s\S]*?<\/p>/)[0].matchAll(/href="\/(\?from=[^"]+)"/g)][k][1]), g = [...t.matchAll(/<tr class="sum">[\s\S]*?<\/tr>/g)].map(m => [...m[0].matchAll(/<td>([\d,]+)<\/td>/g)].map(x => num(x[1]))[1]);
    for (const n of [1, 2]) { const v = num((await open('ko-KR', q.replace(/nights=\d/, 'nights=' + n)))[0]); chk(v === R[n + 1] && Math.abs(R[n + 1] - R[1] - g[n - 1]) <= 1, `${d} ${q} ${n}박: 쪽 ${R[n + 1]} / 계산기 ${v} / 현지 ${g[n - 1]}`); } }
  /* 2 외국어 교통 쪽: 맨 위 '1박 2일' 칸 = 버튼을 누른 결과 */
  for (const [lg, loc, st] of [['en', 'en-US', 5], ['ja', 'ja-JP', 11], ['zh-tw', 'zh-TW', 11], ['zh-cn', 'zh-CN', 13], ['de', 'de-DE', 13], ['es', 'es-ES', 17], ['fr', 'fr-FR', 19]]) for (const d of ls(lg + '/korea-transport', st)) { const t = rd(`${lg}/korea-transport/${d}`); if (!t) continue;
    const li = [...t.match(/<ul class="key">[\s\S]*?<\/ul>/)[0].matchAll(/<li>[\s\S]*?<\/li>/g)].map(m => m[0]).pop(), a = num((li.match(/[\d.,\u202f\u00a0]+\s?€|\$[\d,]+|[\d,]+\s?[円元]/) || [''])[0]), q = un(t.match(/class="cta" href="\/(\?from=[^"]+)"/)[1]);
    const x = (await open(loc, q))[1].replace(/\s+/g, ' '), usd = [...x.matchAll(/(?:NT\$|\$|€)\s?[\d,]+|[\d,]+\s?[円元]/g)].map(m => num(m[0])); chk(a > 0 && usd.slice(0, 12).includes(a), `${lg} ${d}: 쪽 ${a} / 계산기 ${usd.slice(0, 6)}`); }
  /* 2-2 도시 쪽 '서울에서 다녀오는 값'(v302): 1박·2박 보통 금액 = 계산기 결과 */
  for (const [lg, loc] of [['en', 'en-US'], ['zh-tw', 'zh-TW']]) for (const d of ls(lg + '/korea-travel-cost', lg === 'en' ? 2 : 4)) { const t = rd(`${lg}/korea-travel-cost/${d}`), q = t && (t.match(/class="cta" href="\/(\?from=seoul[^"]+)"/) || [])[1]; if (!q) continue;
    const tb = [...t.matchAll(/<table>[\s\S]*?<\/table>/g)].map(m => m[0]).find(x => />1 night, 2.days<|>2天1夜</.test(x)); if (!tb) { chk(false, `${lg} ${d}: 서울에서 다녀오는 표 없음`); continue; }
    const R = [...tb.matchAll(/<tr><td>[\s\S]*?<\/tr>/g)].map(m => num(([...m[0].matchAll(/<small class="lc">([^<]*)<\/small>/g)][1] || [0, ''])[1]));
    for (const n of [1, 2]) { const x = (await open(loc, un(q).replace(/nights=\d/, 'nights=' + n)))[1], usd = [...x.matchAll(/(?:NT\$|\$)\s?[\d,]+/g)].map(m => num(m[0])); chk(R[n - 1] > 0 && usd.slice(0, 12).some(v => Math.abs(v - R[n - 1]) <= 1), `${lg} ${d} ${n}박: 쪽 ${R[n - 1]} / 계산기 ${usd.slice(0, 6)}`); } }
  /* 3 이달의 한국 */
  for (const [lg, loc] of [['en', 'en-US'], ['zh-tw', 'zh-TW']]) { const ym = ls(lg + '/korea-this-month', 1).pop(), t = ym && rd(`${lg}/korea-this-month/${ym}`); if (!t) continue;
    for (const m of t.matchAll(/→[^<]*?\$([\d,]+)[^<]*<\/p>[\s\S]{0,200}?href="\/(\?[^"]*to=[^"]+)"/g)) { const v = num((await open(loc, un(m[2])))[0]); chk(num(m[1]) === v, `이달의 한국 ${lg} ${m[2]}: 쪽 ${m[1]} / 계산기 ${v}`); } }
  /* 4 설 연휴 쪽(v286): 카드 금액 = 누르면 날짜가 채워진 계산기의 결과(약 ○만 ○천 원, 천 원 단위). 연휴가 시작되면 건너뜀 */
  { const t = rd('seollal'), man = s => { const m = s.match(/(?:(\d+)만)?\s*(?:(\d+)천)?\s*원/); return (+m[1] || 0) * 10000 + (+m[2] || 0) * 1000; }, today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    if (t) for (const m of [...t.matchAll(/<a href="\/(\?from=[^"]+go=([\d-]+))"[^>]*>[\s\S]*?<b>([^<]+)<\/b><span data-w>\D*?(\d[^<]+)<\/span>/g)].filter((_, i) => i % 3 === 0)) { if (m[2] < today) continue; const v = num((await open('ko-KR', un(m[1])))[0]); chk(Math.abs(v - man(m[4])) <= 500, `설 연휴 ${m[3]}: 쪽 ${m[4]} / 계산기 ${v}`); } }
  /* 5 벚꽃 쪽(v287): 한국어 목록과 영어 도시 칸의 금액 = 누르면 나오는 결과. 날짜가 지나면 건너뜀 */
  { const man = s => { const m = s.match(/(?:(\d+)만)?\s*(?:(\d+)천)?\s*원/); return (+m[1] || 0) * 10000 + (+m[2] || 0) * 1000; }, today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), k = rd('beotkkot'), e = rd('en/korea-cherry-blossom');
    if (k) for (const m of [...k.matchAll(/<a href="\/(\?from=[^"]+go=([\d-]+))"[^>]*><b>([^<]+)<[\s\S]*?<span data-w>약 ([^<]+)<\/span>/g)].filter((_, i) => i % 3 === 0)) { if (m[2] < today) continue; const v = num((await open('ko-KR', un(m[1])))[0]); chk(Math.abs(v - man(m[4])) <= 500, `벚꽃 ${m[3]}: 쪽 ${m[4]} / 계산기 ${v}`); }
    if (e) for (const m of [...e.matchAll(/<a href="\/(\?lang=en[^"]+go=([\d-]+))"[^>]*>[^<]*\(\$(\d+)\)<\/a>/g)].filter((_, i) => i % 3 === 0)) { if (m[2] < today) continue; const v = num((await open('en-US', un(m[1])))[0]); chk(Math.abs(v - +m[3]) <= 1, `벚꽃 영어 ${m[1]}: 쪽 ${m[3]} / 계산기 ${v}`); } }
  /* 6 황금연휴(v288)와 언제 가면 좋나: 줄에 적은 금액 = 누르면 나오는 결과 */
  { const man = s => { const m = s.match(/(?:(\d+)만)?\s*(?:(\d+)천)?\s*원/); return (+m[1] || 0) * 10000 + (+m[2] || 0) * 1000; }, today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), k = rd('yeonhyu'), e = rd('en/best-time-to-visit-korea');
    if (k) for (const m of [...k.matchAll(/<a href="\/(\?from=[^"]+go=([\d-]+))"[^>]*data-o=[^>]*><b>([^<]+)<[\s\S]*?<span data-w>약 ([^<]+)<\/span>/g)].filter((_, i) => i % 3 === 1)) { if (m[2] < today) continue; const v = num((await open('ko-KR', un(m[1])))[0]); chk(Math.abs(v - man(m[4])) <= 500, `황금연휴 ${m[3]}: 쪽 ${m[4]} / 계산기 ${v}`); }
    if (e) for (const m of [...e.matchAll(/<a href="\/(\?lang=en[^"]+go=([\d-]+))"><span><small>([^<]+)<\/small>\$(\d+)/g)].filter((_, i) => i % 3 === 0)) { const v = num((await open('en-US', un(m[1])))[0]); chk(Math.abs(v - +m[4]) <= 1, `언제 가면 좋나 ${m[3]}: 쪽 ${m[4]} / 계산기 ${v}`); } }
  /* 7 출발지 고르기(v289): 세 쪽에서 부산·광주를 고른 뒤 줄에 보이는 금액 = 누르면 나오는 결과 */
  { const man = s => { const m = s.match(/(?:(\d+)만)?\s*(?:(\d+)천)?\s*원/); return (+m[1] || 0) * 10000 + (+m[2] || 0) * 1000; }, today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), MT = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml'};
    /* 자동 갱신에서도 돌게 서버를 여기서 직접 켬(따로 켠 서버에 기대면 배포가 막힘) */
    const srv = require('http').createServer((r, w) => { let f = path.join(W, decodeURIComponent(r.url.split('?')[0])); if (f.endsWith(path.sep)) f = path.join(f, 'index.html'); if (!path.resolve(f).startsWith(path.resolve(W)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { w.writeHead(404); return w.end(); } w.writeHead(200, {'content-type': MT[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(w); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const H = `http://127.0.0.1:${srv.address().port}`, q = await b.newPage();
    for (const [u, org, k] of [['seollal', 'busan', 4], ['beotkkot', 'gwangju', 4], ['yeonhyu', 'daegu', 5]]) { if (!rd(u)) continue; await q.goto(`${H}/${u}/`); await q.click(`.opick button[data-org=${org}]`);
      const L = await q.evaluate(() => [...document.querySelectorAll('a[data-o]')].filter(a => !a.parentNode.hidden && a.querySelector('[data-w]')).map(a => [a.getAttribute('href').slice(1), a.querySelector('[data-w]').textContent]));
      for (const [h, t] of L.filter((_, i) => i % k === 1)) { if (h.match(/go=([\d-]+)/)[1] < today) continue; const v = num((await open('ko-KR', h))[0]); chk(h.includes('from=' + org) && Math.abs(v - man(t)) <= 500, `출발지 ${u} ${h}: 쪽 ${t} / 계산기 ${v}`); } } await q.close(); srv.close(); }
  await b.close(); console.log(`안내 쪽 = 계산기: 맞음 ${ok} / 틀림 ${bad}`); process.exit(bad ? 1 : 0);
})();
