/* v278 첫 방문 화면 미리 그리기 — build_www.py가 맨 끝에 부름. 쓰는 법: node prerender.js <사이트 폴더>
   한국어로 처음 온 사람에게 보이는 화면(머리글 + 인사 화면)을 실제로 그려서, 그 결과를 index.html의 같은 자리에 넣음.
   프로그램이 준비되면 같은 자리를 다시 그리므로 결과 화면은 같음(tests/prerender.js가 비교). 안 되면 그대로 둠(예전처럼 동작). */
const fs = require('fs'), path = require('path'), http = require('http');
const OUT = process.argv[2], F = path.join(OUT, 'index.html');
(async () => {
  let chromium; try { ({chromium} = require('playwright')); } catch (e) { return console.log('미리 그리기 건너뜀: playwright 없음'); }
  const T = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8'};
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(OUT, p); if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': T[path.extname(f)] || 'application/octet-stream'}); r.end(fs.readFileSync(f)); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(); let snap;
  try {
    const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https:/, r => r.abort());
    await p.goto(`http://127.0.0.1:${s.address().port}/?intro=1&day=2027-01-12`); await p.waitForTimeout(1500);   // 장식 없는 평범한 날로
    if (errs.length) throw new Error(errs[0]);
    snap = await p.evaluate(() => { const h = document.querySelector('header.top').cloneNode(true), n = document.getElementById('senior').cloneNode(true);
      n.querySelectorAll('[data-ran]').forEach(e => e.removeAttribute('data-ran')); const t = h.querySelector('#ui-tip'); if (t) { t.hidden = true; t.textContent = ''; }
      return {h: h.outerHTML, s: n.outerHTML, txt: document.getElementById('senior').innerText.replace(/\s+/g, ' ')}; });
  } finally { await b.close(); s.close(); }
  if (!/시작/.test(snap.txt) || !/^<section/.test(snap.s)) throw new Error('인사 화면이 아님: ' + snap.txt.slice(0, 60));
  let x = fs.readFileSync(F, 'utf8');
  const cut = (open, close, neu) => { const i = x.indexOf(open); if (i < 0) throw new Error('자리 없음 ' + open); const j = x.indexOf(close, i) + close.length; x = x.slice(0, i) + neu + x.slice(j); };
  cut('<header class="top">', '</header>', snap.h);
  cut('<section class="senior" id="senior"', '</section>', snap.s);
  const one = (a, z) => { if (x.split(a).length !== 2) throw new Error('자리 ' + a); x = x.replace(a, () => z); };
  one('<div id="junior" data-stage="form" role="main">', '<div id="junior" data-stage="form" role="main" hidden>');
  x = x.replace(/<div class="bar" id="bar"(?![^>]*hidden)/, '$& hidden');
  if (!/<html lang="ko"[^>]*>/.test(x)) throw new Error('html 줄 없음');
  x = x.replace(/<html lang="ko"([^>]*)>/, '<html lang="ko" data-ui="senior"$1>');
  fs.writeFileSync(F, x); console.log('첫 화면 미리 그림:', snap.txt.slice(0, 80), '| HTML', Buffer.byteLength(x));
})().catch(e => { console.log('미리 그리기 건너뜀:', e.message); });
