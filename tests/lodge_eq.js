// v244: 계산 보기 숙소 식으로 다시 계산한 값 = 화면 숙소 금액(한 분)인지 점검. node lodge_eq.js (localhost:8765)
const {chromium} = require('playwright');
const won = t => { let v = 0; const m = /(\d+)만/.exec(t), k = /(\d+)천/.exec(t), r = /(\d+)백/.exec(t); if (m) v += +m[1] * 10000; if (k) v += +k[1] * 1000; if (r) v += +r[1] * 100; if (!m && !k && !r) { const n = /([\d,]+)\s*원/.exec(t); if (n) v = +n[1].replace(/,/g, ''); } return v; };
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}); const p = await c.newPage();
  await c.route(/fonts\.|unpkg|jsdelivr|supabase|kakao/, r => r.fulfill({body: ''}));
  let bad = 0, n = 0;
  for (const to of ['gangneung', 'busan', 'gyeongju', 'yeosu', 'jeju', 'jeonju', 'sokcho', 'tongyeong'])
    for (const [ppl, kids] of [[2, 0], [3, 0], [4, 2], [1, 0]])
      for (const go of ['', '&go=2026-12-19']) {
        await p.goto(`http://localhost:8765/?from=seoul&to=${to}&nights=2&people=${ppl}&kids=${kids}&ez=1&m=car&s=standard&th=p${go}`); await p.waitForTimeout(1200);
        const r = await p.evaluate(() => { const li = document.querySelector('.sc-list li.k-lodge'); if (!li) return null; return {f: (li.querySelector('.sc-f') || {}).textContent || '', v: (li.querySelector('.sc-v') || {}).textContent || ''}; });
        if (!r) continue; n++;
        const f = r.f.split(' — ')[0], rv = /방 (\d+)개 ÷ (\d+)명/.exec(f), rooms = rv ? +rv[1] : 1, ppl2 = rv ? +rv[2] : 1;
        const parts = [...f.matchAll(/((?:평일|금|토) )?약 ([\d만천백\s]+원)(?: × (\d+)박)?/g)];
        let sum = 0; parts.forEach(m => { sum += won(m[2]) * (m[3] ? +m[3] : 1); });
        { const tn = /÷ \d+명 × (\d+)박/.exec(f); if (tn && parts.length === 1) sum = won(parts[0][2]) * +tn[1]; }
        const exp = Math.round(sum * rooms / ppl2 / 1000) * 1000, got = won(r.v);
        if (process.env.V) console.log(to, ppl, kids, go, '|', f.slice(0, 110), '| exp', exp, 'got', got); if (!/침대/.test(f) && Math.abs(exp - got) >= 1000) { bad++; console.log('MISMATCH', to, ppl, kids, go, '|', f.slice(0, 120), '| exp', exp, 'got', got); }
      }
  console.log('checked', n, 'bad', bad); await b.close(); process.exit(bad ? 1 : 0);
})();
