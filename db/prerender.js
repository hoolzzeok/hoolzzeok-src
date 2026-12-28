/* v278 첫 방문 화면 미리 그리기 — build_www.py가 맨 끝에 부름. 쓰는 법: node prerender.js <사이트 폴더>
   한국어로 처음 온 사람에게 보이는 화면(머리글 + 인사 화면)을 실제로 그려서, 그 결과를 index.html의 같은 자리에 넣음.
   v279: 외국어로 처음 온 사람의 첫 화면(머리글 + 3문항 안내 + 계산 칸)도 말마다 그려 app/first-<말>-<지문>.js 로 둠 → 앞쪽 스크립트(GUARD)가 그 사람 것만 받아 덮어 보여 줌.
   프로그램이 준비되면 같은 자리를 다시 그리므로 결과 화면은 같음(tests/prerender.js가 비교). 안 되면 그대로 둠(예전처럼 동작). */
const fs = require('fs'), path = require('path'), http = require('http');
const OUT = process.argv[2], F = path.join(OUT, 'index.html');
(async () => {
  let chromium; try { ({chromium} = require('playwright')); } catch (e) { return console.log('미리 그리기 건너뜀: playwright 없음'); }
  const T = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8'};
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(OUT, p); if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': T[path.extname(f)] || 'application/octet-stream'}); r.end(fs.readFileSync(f)); });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(); let snap; const first = [];
  try {
    const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https:/, r => r.abort());
    await p.goto(`http://127.0.0.1:${s.address().port}/?intro=1&day=2027-01-12`); await p.waitForTimeout(1500);   // 장식 없는 평범한 날로
    if (errs.length) throw new Error(errs[0]);
    snap = await p.evaluate(() => { const h = document.querySelector('header.top').cloneNode(true), n = document.getElementById('senior').cloneNode(true);
      n.querySelectorAll('[data-ran]').forEach(e => e.removeAttribute('data-ran')); const t = h.querySelector('#ui-tip'); if (t) { t.hidden = true; t.textContent = ''; }
      return {h: h.outerHTML, s: n.outerHTML, txt: document.getElementById('senior').innerText.replace(/\s+/g, ' ')}; });
    /* v291 한국어 안내 줄(처리방침 등): 오늘 떠 있으면 같은 자리에 미리 넣음 */
    await p.goto(`http://127.0.0.1:${s.address().port}/?intro=1`); await p.waitForTimeout(900);
    snap.n = await p.evaluate(() => { const e = document.getElementById('hz-notice'); return e && !e.hidden ? {w: NOTICE_WIN.slice(0, 3).join('|'), h: e.innerHTML} : null; });
    await c.close();
    for (const [k, loc, l] of [['en', 'en-US', 'en'], ['eu', 'en-IE', 'en'], ['ja', 'ja-JP', 'ja'], ['zt', 'zh-TW', 'zh-tw'], ['hk', 'zh-HK', 'zh-hk'], ['zh', 'zh-CN', 'zh']]) {
      const c2 = await b.newContext({viewport: {width: 390, height: 844}, locale: loc}), p2 = await c2.newPage(), er = []; p2.on('pageerror', e => er.push(e.message)); await p2.route(/^https:/, r => r.abort());
      await p2.goto(`http://127.0.0.1:${s.address().port}/?lang=${l}&day=2027-01-12`); await p2.waitForTimeout(1500);
      const o = await p2.evaluate(() => { const j = document.getElementById('junior'), top = document.getElementById('top'), h = document.querySelector('header.top');
        if (j.hidden || document.documentElement.dataset.ui !== 'junior') return null;
        for (const r of [h, top]) { r.querySelectorAll('select').forEach(e => [...e.options].forEach(q => q.toggleAttribute('selected', q.selected))); r.querySelectorAll('input').forEach(e => { if (/checkbox|radio/.test(e.type)) e.toggleAttribute('checked', e.checked); else e.setAttribute('value', e.value); }); }
        const t = top.cloneNode(true), hh = h.cloneNode(true); hh.querySelectorAll('#ui-tip').forEach(e => { e.hidden = true; e.textContent = ''; }); t.querySelectorAll('.ac-list,details .mo-body').forEach(e => { e.innerHTML = ''; }); const hd = t.querySelector('#hz-day'); if (hd) hd.outerHTML = '<i data-day></i>';   // 공휴일 인사 자리(보여 줄 글은 g에 날짜별로)
       
        return {h: hh.outerHTML + '<div id="junior" data-stage="form" role="main">' + t.outerHTML + '</div>', l: document.documentElement.lang, t: document.title, n: null, x: t.innerText.replace(/\s+/g, ' ')}; });
      /* 맨 위 안내 줄(처리방침 등): 안내 기간이면 같이 담고, 보여 줄지는 그 사람 날짜로 정함 */
      await p2.goto(`http://127.0.0.1:${s.address().port}/?lang=${l}`); await p2.waitForTimeout(900);
      if (o) o.n = await p2.evaluate(() => { const e = document.getElementById('hz-notice'); return e && !e.hidden ? {a: NOTICE_WIN[0], b: NOTICE_WIN[1], k: NOTICE_WIN[2], h: e.outerHTML} : null; });
      /* v290 공휴일 인사: 앞으로 10일 안에 있으면 날짜별로 담음 → 늦게 튀어나와 화면이 밀리지 않게 */
      if (o) { const ds = await p2.evaluate(() => { const out = []; for (let i = 0; i < 10; i++) { const t = Date.parse(TODAY_KST + 'T00:00:00Z') + i * 864e5, y = new Date(t).getUTCFullYear();
          if (DAYS.some(([k, art, a, b, w]) => [y - 1, y, y + 1].some(yy => { const d = DAY_L[w] ? DAY_L[w].find(x => +x.slice(0, 4) === yy) : `${yy}-${w}`; if (!d) return false; const f = Math.round((t - Date.parse(d + 'T00:00:00Z')) / 864e5); return f >= -a && f <= b; }))) out.push(new Date(t).toISOString().slice(0, 10)); } return out; });
        for (const d of ds) { await p2.goto(`http://127.0.0.1:${s.address().port}/?lang=${l}&day=${d}`); await p2.waitForTimeout(700); const h = await p2.evaluate(() => { const e = document.getElementById('hz-day'); return e && !e.hidden ? e.outerHTML : ''; }); if (h) (o.g = o.g || {})[d] = h; } }
      if (er.length || !o || /[가-힣]/.test(o.x)) throw new Error('외국어 첫 화면 ' + k + ' ' + (er[0] || (o && o.x.slice(0, 120))));
      const js = 'HZ_FIRST(' + JSON.stringify({h: o.h.replace(/>\s+</g, '> <').replace(/(<a class="ktm-go"[^>]*?)href="https:\/\/www\.hoolzzeok\.com\//, '$1href="/').replace(/<a class="ktm-go"[^>]*>/, m => m.replace(/ (target|rel)="[^"]*"/g, '')), l: o.l, t: o.t, n: o.n, g: o.g}).replace(/<\/script/g, '<\\/script') + ');\n', n = `first-${k}-${require('crypto').createHash('sha256').update(js).digest('hex').slice(0, 10)}.js`;
      fs.writeFileSync(path.join(OUT, 'app', n), js); first.push(n); console.log(' ', n, js.length, o.x.slice(0, 60)); await c2.close();
    }
  } finally { await b.close(); s.close(); }
  if (!/시작/.test(snap.txt) || !/^<section/.test(snap.s)) throw new Error('인사 화면이 아님: ' + snap.txt.slice(0, 60));
  let x = fs.readFileSync(F, 'utf8');
  const cut = (open, close, neu) => { const i = x.indexOf(open); if (i < 0) throw new Error('자리 없음 ' + open); const j = x.indexOf(close, i) + close.length; x = x.slice(0, i) + neu + x.slice(j); };
  cut('<header class="top">', '</header>', snap.h);
  cut('<section class="senior" id="senior"', '</section>', snap.s);
  const one = (a, z) => { if (x.split(a).length !== 2) throw new Error('자리 ' + a); x = x.replace(a, () => z); };
  one('<div id="junior" data-stage="form" role="main">', '<div id="junior" data-stage="form" role="main" hidden>');
  x = x.replace(/<div class="bar" id="bar"(?![^>]*hidden)/, '$& hidden');
  if (snap.n) one('<p class="hz-notice" id="hz-notice" role="status" hidden></p>', `<p class="hz-notice" id="hz-notice" role="status" hidden>${snap.n.h}</p>`);
  if (!/<html lang="ko"[^>]*>/.test(x)) throw new Error('html 줄 없음');
  x = x.replace(/<html lang="ko"([^>]*)>/, `<html lang="ko" data-ui="senior"$1 data-first="${first.map(n => 'app/' + n).join(' ')}"${snap.n ? ` data-nt="${snap.n.w}"` : ''}>`);
  fs.writeFileSync(F, x); console.log('첫 화면 미리 그림:', snap.txt.slice(0, 80), '| HTML', Buffer.byteLength(x));
})().catch(e => { console.log('미리 그리기 건너뜀:', e.message); });
