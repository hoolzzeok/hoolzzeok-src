/* v278 첫 화면 나누기·미리 그리기 점검. 쓰는 법: NODE_PATH=$(npm root -g) node prerender.js [사이트 폴더]
   1) 파일마다 2MB 아래인지, 구글처럼 앞 2MB만 받아도 화면이 끝까지 나오는지, 로봇에게 한국어로 보이는지
   2) 미리 그린 판과 안 그린 판이 프로그램 실행 뒤 똑같은지(언어·모드·링크·다시 온 사람)
   3) 자바스크립트를 끈 상태에서 인사 화면이 보이는지
   5)·6) 밥집·나머지 자료가 늦게 와도 금액이 같고, 온 뒤 화면이 처음부터 받은 것과 같은지(한국어 결과·외국인 3문항)
   7) 외국어로 처음 온 사람에게 그 말로 미리 그린 화면이 보이고 진짜 화면과 같은지
   4) 준비되기 전에 누른 버튼·언어가 이어지는지, 파일을 못 받았을 때 안내가 나오는지 */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2] || '/home/claude/www.hoolzzeok.com', LIM = 2 * 1024 * 1024 - 1500;
const SRC = fs.readFileSync('/home/claude/hoolzzeok_site/index.html', 'utf8');
const T = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml'};
let mode = {}, bad = 0, ok = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('  X ' + m); } };
const A = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const piece = (s, a, z) => { const i = s.indexOf(a), j = s.indexOf(z, i) + z.length; return s.slice(i, j); };
const B = A.replace(piece(A, '<header class="top">', '</header>'), () => piece(SRC, '<header class="top">', '</header>')).replace(piece(A, '<section class="senior', '</section>'), () => piece(SRC, '<section class="senior" id="senior"', '</section>')).replace('role="main" hidden>', 'role="main">').replace(' data-ui="senior">', '>');
const LATE = ['more', 'food'].map(k => A.match(new RegExp(`data-${k}="([^"]+)"`))[1]);
const E = A.replace(/ data-(food|more)="[^"]+"/g, '').replace('<script defer src="app/place', () => LATE.map(f => `<script defer src="${f}"></script>`).join('') + '<script defer src="app/place');   // 밥집 자료를 처음부터 같이 받는 판(비교용)
const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!fs.existsSync(f) || (mode.fail && /\/app\/main/.test(p))) { r.writeHead(404); return r.end(); }
  let b = p === '/index.html' && mode.plain ? Buffer.from(B) : p === '/index.html' && mode.eager ? Buffer.from(E) : fs.readFileSync(f); if (/\.(html|js)$/.test(f)) b = b.subarray(0, LIM);
  const go = () => { r.writeHead(200, {'content-type': T[path.extname(f)] || 'application/octet-stream'}); r.end(b); }; if (mode.food && /food-/.test(p)) setTimeout(go, mode.food); else if (mode.food && /more-/.test(p)) setTimeout(go, mode.food / 2); else if (mode.nofirst && /first-/.test(p)) { r.writeHead(404); r.end(); } else if (mode.slow && /\/app\/(?!first)/.test(p)) setTimeout(go, mode.slow); else go(); }).listen(8793);
(async () => {
  const U = 'http://localhost:8793/';
  for (const f of ['index.html', ...fs.readdirSync(path.join(ROOT, 'app')).map(x => 'app/' + x), 's/index.html', 'embed/index.html']) chk(fs.statSync(path.join(ROOT, f)).size < 1.95 * 1024 * 1024, '2MB에 가까움: ' + f);
  const b = await chromium.launch();
  const open = async (o = {}, q = '', ls = {}, wait = 'load') => { const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR', ...o}); const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.route(/^https:/, r => r.abort()); if (Object.keys(ls).length) await p.addInitScript(l => { for (const k in l) if (!localStorage.getItem(k)) localStorage.setItem(k, l[k]); }, ls); await p.goto(U + q, {waitUntil: wait}); return p; };
  /* 1 로봇 */
  { const p = await open({locale: 'en-US', userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'}, ''); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({t: document.title, l: document.documentElement.lang, n: document.body.innerText.length, x: document.body.innerText})); chk(/국내여행/.test(r.t) && r.l === 'ko' && /어디에서 출발/.test(r.x) && /무료 계산기/.test(r.x) && r.n > 200 && !p.errs.length, '로봇 화면 ' + JSON.stringify([r.t, r.l, r.n, p.errs[0]])); await p.context().close(); }
  /* 2 같은지 */
  const last = JSON.stringify({q: 'from=seoul&to=busan&nights=1&people=2&ez=1&m=transit&s=standard&th=0', o: 'seoul', d: 'busan', n: 1, t: Date.now()});
  const S = [['처음(한국어)', {}, '?intro=1'], ['첫 질문', {}, ''], ['직접 모드', {}, '', {'hz-ui': 'junior'}], ['영어', {locale: 'en-US'}, ''], ['영어 쉽게', {locale: 'en-US'}, '?intro=1', {'hz-ui': 'senior'}], ['일본어 쉽게', {locale: 'ja-JP'}, '?intro=1', {'hz-ui': 'senior'}], ['번체', {locale: 'zh-TW'}, ''], ['결과 링크', {}, '?from=seoul&to=yeosu&nights=1&people=2&ez=1&m=transit&s=standard&th=0'], ['직접 링크', {}, '?ui=junior&from=seoul&to=jeju&nights=2'], ['다시 온 사람', {}, '', {'hz-last': last}], ['어두운 화면', {colorScheme: 'dark'}, '?intro=1'], ['넓은 화면', {viewport: {width: 1280, height: 900}}, '?intro=1']];
  const norm = p => p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script').forEach(e => e.remove()); { const i = c.querySelector('#sr-intro'); if (i && i.hidden) i.innerHTML = ''; const n = c.querySelector('#senior'); if (n && n.hidden) n.innerHTML = '', n.className = 'senior', n.removeAttribute('data-z'); }   /* 숨은 칸 속은 안 봄 */ return {html: c.innerHTML.replace(/ (style|class|hidden|aria-busy)=""/g, '').replace(/\s+/g, ' '), txt: document.body.innerText, root: document.documentElement.className + '|' + document.documentElement.dataset.ui + '|' + document.title}; });
  for (const [n, o, q, ls] of S) { const R = []; for (const plain of [false, true]) { mode = {plain}; const p = await open(o, q, ls); await p.waitForTimeout(2200); R.push(await norm(p)); chk(!p.errs.length, n + ' 오류 ' + p.errs[0]); await p.context().close(); }
    { let i = 0; while (i < R[0].txt.length && R[0].txt[i] === R[1].txt[i]) i++; chk(R[0].txt === R[1].txt && R[0].root === R[1].root, `${n}: 보이는 글이 다름 ${R[0].root} / ${R[1].root} …${JSON.stringify(R[0].txt.slice(i - 40, i + 60))} ⟷ ${JSON.stringify(R[1].txt.slice(i - 40, i + 60))}`); }
    if (R[0].html !== R[1].html) { let i = 0; while (R[0].html[i] === R[1].html[i]) i++; chk(false, `${n}: 안쪽이 다름 …${R[0].html.slice(i - 60, i + 60)} ⟷ ${R[1].html.slice(i - 60, i + 60)}`); } else ok++; }
  mode = {};
  /* 3 자바스크립트 없음 */
  { const p = await open({javaScriptEnabled: false}); const x = await p.innerText('body'); chk(/안녕하세요! 훌쩍요원이에요/.test(x) && /시작해요/.test(x), '자바스크립트 없이 안 보임 ' + x.replace(/\s+/g, ' ')); await p.context().close(); }
  /* 4 먼저 누르기 */
  mode = {slow: 1500};
  { const p = await open({}, '?utm_source=x'); await p.evaluate(() => 1).catch(() => 0); await p.context().close(); }
  { const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}), p = await c.newPage(); await c.addInitScript(() => Object.defineProperty(navigator, 'webdriver', {get: () => false})); await p.route(/^https:/, r => r.abort()); await p.goto(U, {waitUntil: 'commit'});
    await p.waitForSelector('#si-go', {state: 'visible', timeout: 1400}); await p.click('#si-go'); chk(await p.evaluate(() => document.getElementById('si-go').classList.contains('hz-busy') && !window.HZ_ON), '먼저 누른 표시가 없음'); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); await p.waitForTimeout(500);
    chk(/어디에서 출발/.test(await p.innerText('#sr-say')) && await p.isHidden('#sr-intro'), '먼저 누른 시작이 안 이어짐'); await c.close(); }
  { const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}), p = await c.newPage(); await c.addInitScript(() => Object.defineProperty(navigator, 'webdriver', {get: () => false})); await p.route(/^https:/, r => r.abort()); await p.goto(U, {waitUntil: 'commit'});
    await p.waitForSelector('#lang-sel', {timeout: 1400}); await p.selectOption('#lang-sel', 'ja'); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); await p.waitForTimeout(600); chk((await p.evaluate(() => document.documentElement.lang)) === 'ja', '먼저 고른 언어가 안 이어짐'); await c.close(); }
  /* 5 밥집 자료가 늦게 와도: 금액 그대로, 오고 나면 처음부터 같이 받은 화면과 같음 */
  for (const [n, q0] of [['받은 링크', 's/?from=seoul&to=sokcho&nights=1&people=2&ez=1&m=transit&s=standard&th=best'], ['쉽게 결과', 'from=seoul&to=yeosu&nights=1&people=2&ez=1&m=transit&s=standard&th=0'], ['쉽게 일정', 'from=seoul&to=busan&nights=2&people=2&ez=1&m=transit&s=standard&th=best'], ['쉽게 제주', 'from=busan&to=jeju&nights=2&people=4&ez=1&m=flight&s=saving&th=p'], ['직접 결과', 'ui=junior&from=seoul&to=jeonju&nights=1'], ['영어 결과', 'lang=en&ui=junior&from=seoul&to=gyeongju&nights=1'], ['영어 쉽게', 'lang=en&from=seoul&to=busan&nights=1&people=2&ez=1&m=transit&s=standard&th=best']]) {
    const q = q0.replace('s/?', ''); mode = {food: 2500}; const p = await open({}, (q0 === q ? '?' : 's/?') + q, {}, 'commit'); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); await p.waitForTimeout(500);
    const g = pg => pg.evaluate(() => { const v = document.getElementById('senior').hidden ? 'junior' : 'senior', c = document.getElementById(v).cloneNode(true); c.querySelectorAll('[style]').forEach(e => e.removeAttribute('style')); const i = c.querySelector('#sr-intro'); if (i) i.innerHTML = '';
      return {on: Object.keys(GOOD).length + Object.keys(ACC).length, tot: (document.getElementById(v).innerText.match(/[\d,.]+(만|천)?\s*[\d,]*천?\s*원|\$[\d,]+/g) || []).slice(0, 3).join('/'), html: c.innerHTML.replace(/ (class|hidden)=""/g, '').replace(/\s+/g, ' ')}; });
    const a = await g(p); await p.waitForFunction(() => Object.keys(GOOD).length > 0 && Object.keys(ACC).length > 0, null, {timeout: 9000}); await p.waitForTimeout(700); const z = await g(p); chk(a.on === 0 && a.tot === z.tot && a.tot, `${n}: 밥집 자료 전후 금액 ${a.tot} → ${z.tot}`); chk(!p.errs.length, n + ' 오류 ' + p.errs[0]); await p.context().close();
    mode = {eager: true}; const r = await open({}, '?' + q); await r.waitForTimeout(2200); const y = await g(r); await r.context().close();
    if (y.html !== z.html) { let i = 0; while (y.html[i] === z.html[i]) i++; chk(false, `${n}: 늦게 받은 화면이 다름 …${z.html.slice(i - 80, i + 80)} ⟷ ${y.html.slice(i - 80, i + 80)}`); } else ok++;
  }
  /* 6 외국인 3문항 결과를 자료가 오기 전에 열어도, 오고 나면 처음부터 받은 화면과 같음 */
  for (const [lg, loc] of [['en', 'en-US'], ['zh-tw', 'zh-TW']]) { const R = []; for (const m of [{food: 2500}, {eager: true}]) { mode = m; const p = await open({locale: loc}, `?lang=${lg}&qt=5.history+food.standard.busan`, {}, 'commit'); await p.waitForFunction(() => window.HZ_ON && Object.keys(GOOD).length > 0, null, {timeout: 12000}); await p.waitForTimeout(700); R.push(await p.innerHTML('#qt-body')); chk(!p.errs.length, '3문항 오류 ' + p.errs[0]); await p.context().close(); } chk(R[0] === R[1] && R[0].length > 3000, lg + ' 3문항 결과가 늦게 받은 화면과 다름'); }
  /* 7 외국어 첫 화면: 프로그램이 오기 전에 그 말·그 돈으로 보이고, 걷힌 뒤 화면과 글이 같고, 먼저 누른 버튼이 이어지고, 볼 필요 없는 사람에겐 안 나옴 */
  const early = async (o, q, ls, m = {slow: 1800}) => { mode = m; const c = await b.newContext({viewport: {width: 390, height: 844}, ...o}), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await c.addInitScript(() => Object.defineProperty(navigator, 'webdriver', {get: () => false})); if (ls) await c.addInitScript(l => { for (const k in l) localStorage.setItem(k, l[k]); }, ls); await p.route(/^https:/, r => r.abort()); await p.goto(U + q, {waitUntil: 'commit'}); await p.waitForTimeout(1100); return p; };
  for (const [n, o, q, cur, lg] of [['영어', {locale: 'en-US'}, '', /\$\d/, 'en'], ['영어 링크', {locale: 'ko-KR'}, '?lang=en&utm_source=x', /\$\d|€\d/, 'en'], ['유로', {locale: 'de-DE'}, '', /€\d/, 'en'], ['일본어', {locale: 'ja-JP'}, '?lang=ja', /\d円/, 'ja'], ['대만', {locale: 'zh-TW'}, '', /NT\$\d/, 'zh-Hant-TW'], ['홍콩', {locale: 'zh-HK'}, '', /HK\$\d/, 'zh-Hant-TW'], ['간체', {locale: 'zh-CN'}, '?lang=zh', /\d元/, 'zh-Hans']]) {
    const p = await early(o, q), a = await p.evaluate(() => { const e = document.getElementById('hz-pre'), v = r => r.innerText.replace(/\s+/g, ' ').trim(); return e && !window.HZ_ON ? {t: v(e.querySelector('#junior')), h: v(e.querySelector('header')), v: [...e.querySelectorAll('#origin,#dest')].map(i => i.value).join('/'), l: document.documentElement.lang, k: [...document.body.children].filter(c => c.id !== 'hz-pre' && c.offsetParent !== null).length} : null; });
    chk(a && cur.test(a.t) && a.l === lg && !/[가-힣]/.test(a.t) && !a.k, `${n} 미리 그린 화면 ${JSON.stringify(a).slice(0, 300)}`);
    if (a) { await p.click('#hz-pre #qt-go'); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); chk(await p.isVisible('#qt') && !(await p.$('#hz-pre')), n + ' 먼저 누른 3문항이 안 이어짐');
      await p.click('#qt-close'); await p.waitForTimeout(500); const z = await p.evaluate(() => { const v = r => r.innerText.replace(/\s+/g, ' ').trim(), t = document.getElementById('top').cloneNode(true); document.body.appendChild(t); t.querySelectorAll('#hz-day').forEach(e => e.remove()); const o = {t: v(t), h: v(document.querySelector('header.top')), v: [...document.querySelectorAll('#top #origin,#top #dest')].slice(0, 2).map(i => i.value).join('/'), c: document.documentElement.className}; t.remove(); return o; });
      chk(z.t === a.t && z.h === a.h && z.v === a.v && !/hz-(pre|wait)/.test(z.c), `${n} 걷힌 뒤 글이 다름 ${JSON.stringify([a, z]).slice(0, 900)}`); }
    chk(!p.errs.length, n + ' 오류 ' + p.errs[0]); await p.context().close(); }
  for (const [n, o, q, ls] of [['쉽게 쓰던 외국인', {locale: 'en-US'}, '', {'hz-ui': 'senior'}], ['다시 온 외국인', {locale: 'en-US'}, '', {'hz-last': last}], ['결과 링크 외국인', {locale: 'en-US'}, '?lang=en&from=seoul&to=busan', null], ['3문항 링크', {locale: 'en-US'}, '?qt=5.history.standard', null], ['한국어를 고른 사람', {locale: 'en-US'}, '', {'hz-lang': 'ko'}], ['?lang=ko', {locale: 'en-US'}, '?lang=ko', null]]) { const p = await early(o, q, ls); chk(!(await p.$('#hz-pre')), n + '에게 첫 화면이 나옴'); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); chk(!p.errs.length, n + ' 오류 ' + p.errs[0]); await p.context().close(); }
  { const p = await early({locale: 'en-US'}, '', null, {slow: 1500, nofirst: true}); await p.waitForFunction(() => window.HZ_ON, null, {timeout: 9000}); await p.waitForTimeout(300); chk(await p.isVisible('#qt-go') && !p.errs.length, '미리 그린 파일이 없을 때 ' + p.errs[0]); await p.context().close(); }
  mode = {fail: true};
  { const p = await open(); await p.waitForTimeout(1500); chk(await p.isVisible('#hz-fail').catch(() => false), '못 받았을 때 안내가 없음'); await p.context().close(); }
  await b.close(); s.close(); console.log(`첫 화면 나누기·미리 그리기: 맞음 ${ok} / 틀림 ${bad}`); process.exit(bad ? 1 : 0);
})();
