// v295 스페인어·프랑스어·독일어 3문항 일정 전수 점검: node qt_lang3.js [es,fr,de] [q=빠르게] (300가지 × 3)
// 창 폭 넘침, 빈 값, 날 수, 화면 언어 표시, 남은 영어(코스 제목·설명·가는 법·메뉴·버튼)를 봄. 명소 이름은 영어가 맞음
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', 'site');
(async () => { const b = await chromium.launch(); let bad = [], n = 0;
  const packs = {}; for (const l of ['es', 'fr', 'de']) { global.window = {}; eval(fs.readFileSync(path.join(SITE, 'i18n', l + '.js'), 'utf8')); packs[l] = global.window.HZ_I18N; }
  const KEYS = l => new Set([...Object.keys(packs[l].t), ...Object.keys(packs[l].menu)].filter(k => (packs[l].t[k] || packs[l].menu[k]) !== k));
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? flat(v, p + k + '.') : [p + k]), base = flat({...packs.es, names: {}}).sort().join();
  for (const l of ['fr', 'de']) if (flat({...packs[l], names: {}}).sort().join() !== base) bad.push([l, '글 열쇠가 es와 다름']);
  const want = (process.argv[2] || 'es,fr,de').split(','), quick = process.argv[3] === 'q', TH = ['food', 'shop', 'history', 'nature', 'kpop', 'rest'];
  for (const lang of want) { const c = await b.newContext({viewport: {width: 360, height: 800}, locale: {es: 'es-ES', fr: 'fr-FR', de: 'de-DE'}[lang]});
    await c.route(/^https?:/, r => r.fulfill({body: ''})); let p, errs = [], K = KEYS(lang);
    const open = async () => { if (p) await p.close(); p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); }; await open();
    const keys = []; for (const d of quick ? [4] : [3, 4, 5, 6, 7]) for (const t of TH) for (const [a, cs] of [['icn', ['busan', 'jeju', 'gyeongju', 'jeonju', 'gangneung', 'only']], ['pus', ['gyeongju', 'jeju', 'only']], ['cju', ['']]]) for (const ct of cs)
      keys.push([`${d}.${t}+${TH[(TH.indexOf(t) + 1 + keys.length % 5) % 6]}.${['budget', 'standard', 'comfort'][keys.length % 3]}.${ct}.${a}.${['', '20270206', '20270501', '20271225'][keys.length % 4]}`, d]);
    for (const [k, d] of keys) { if (++n % 25 === 0) await open();
      for (let t = 0; t < 3; t++) try { await p.goto(`file://${SITE}/index.html?lang=${lang}&qt=${encodeURIComponent(k)}`, {timeout: 15000}); break; } catch (e) { await p.waitForTimeout(300); }
      try { await p.waitForSelector('.qt-sum > b', {timeout: 8000}); } catch (e) { bad.push([lang, k, '결과 안 나옴']); continue; }
      const o = await p.evaluate(() => { const Q = document.getElementById('qt'); Q.querySelectorAll('details').forEach(d => d.open = true); const o = [], w = document.createTreeWalker(Q, NodeFilter.SHOW_TEXT); let x; while (x = w.nextNode()) { const t = x.textContent.replace(/\s+/g, ' ').trim(); if (t && !x.parentElement.closest('[lang=ko],.rom,.qt-eat')) o.push(t); }
        return {o, w: Q.scrollWidth, bad: (Q.innerText.match(/NaN|undefined|null|\[object|\{c\}/g) || []).length, days: Q.querySelectorAll('.qt-day').length, hl: document.documentElement.lang}; });
      const left = o.o.filter(t => K.has(t.replace(/^, /, '')) || /\b(the|with|from|your|about|Forecast|Lunch|Dinner|Getting there|closed on)\b/i.test(t.replace(/The War Memorial of Korea/g, '')));
      if (o.w > 362 || o.bad || o.days !== d || o.hl !== lang || left.length) bad.push([lang, k, JSON.stringify({w: o.w, bad: o.bad, days: o.days, hl: o.hl, left: left.slice(0, 3)})]); }
    if (errs.length) bad.push([lang, 'errs', errs.slice(0, 3).join('; ')]); await c.close(); }
  console.log('checked', n, 'bad', bad.length); bad.slice(0, 20).forEach(x => console.log(x.join(' | '))); await b.close(); })();
