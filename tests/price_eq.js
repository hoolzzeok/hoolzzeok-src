/* v277 '누른 값 = 나온 값': 지도·추천 카드 금액(priceOf) = 눌러 들어간 결과 합계, 그리고 다른 계산에 지금 화면 여행의 입장료가 새지 않는지
   쓰는 법: NODE_PATH=$(npm root -g) node price_eq.js [건너뛰기 간격, 기본 5] */
const {chromium} = require('playwright');
const F = 'file:///home/claude/hoolzzeok_site/index.html', STEP = +process.argv[2] || 5;
const won = t => +(String(t).match(/[\d,]+/) || ['0'])[0].replace(/,/g, '');
(async () => {
  const b = await chromium.launch(); let ok = 0, bad = 0; const errs = [];
  const fail = m => { bad++; console.log('  X ' + m); };
  const c = await b.newContext({viewport: {width: 390, height: 844}, locale: 'ko-KR'}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
  /* 1·2) 추천 카드와 찜 목록의 금액 → 그곳을 고른 결과 합계 */
  await p.goto(F + '?ui=junior&from=seoul'); await p.waitForTimeout(600);
  const ids = await p.evaluate(() => PLACES.map(x => x.id).filter(x => x !== 'seoul' && x !== 'dokdo'));
  const pick = ids.filter((_, i) => i % STEP === 0); ['busan', 'wonju', 'jeju', 'yeosu', 'jeonju', 'gangneung'].forEach(x => { if (!pick.includes(x)) pick.push(x); });
  for (const nights of [1, 2]) {
    await p.evaluate(w => localStorage.setItem('hz-wish', JSON.stringify(w)), pick);
    await p.goto(`${F}?ui=junior&from=seoul&to=busan&nights=${nights}`); await p.waitForTimeout(1800);
    await p.evaluate(() => { const x = document.querySelector('[data-open="wish"], #qk-wish, [data-qk="wish"], [data-q="wish"]'); if (x) x.click(); }); await p.waitForTimeout(200);
    const shown = await p.evaluate(() => { const o = {}; document.querySelectorAll('#wish-list [data-go]').forEach(e => { const id = e.dataset.go, li = e.closest('li') || e, m = li.textContent.match(/([\d,]{5,})원/); if (id && m) o[id] = +m[1].replace(/,/g, ''); }); return o; });
    if (Object.keys(shown).length < pick.length - 2) fail(`찜 목록 금액을 못 읽음 ${Object.keys(shown).length}/${pick.length}`);
    for (const id of Object.keys(shown)) {
      await p.goto(`${F}?ui=junior&from=seoul&to=${id}&nights=${nights}`); await p.waitForTimeout(300);
      const tot = won(await p.evaluate(() => (document.querySelector('#t-total') || {}).textContent || ''));
      if (tot === shown[id]) ok++; else fail(`서울→${id} ${nights}박: 카드 ${shown[id]} / 결과 ${tot}`);
    }
  }
  await c.close();
  /* 3) 외국어 첫 화면(부산이 떠 있음)에서도 외국인 일정 금액이 그대로인지 */
  const c2 = await b.newContext({viewport: {width: 390, height: 844}}), q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto(F + '?lang=en'); await q.waitForTimeout(1500);
  const r = await q.evaluate(() => { const g = i => PLACES.find(x => x.id === i), out = [];
    for (const [a, z] of [['seoul', 'busan'], ['gimhae', 'busan'], ['seoul', 'gyeongju'], ['incheon', 'seoul']]) { const m = 'transit', k = PLAN_ROUTE, x = calcPlain(g(a), g(z), 2, m, 'standard', false, null); PLAN_ROUTE = null; const y = calcBudget(g(a), g(z), 2, m, 'standard', false, null); PLAN_ROUTE = k; out.push([a + z, x.total, y.total, x.act, !!PLAN_ROUTE]); } return out; });
  r.forEach(x => { if (x[1] === x[2] && x[3] === 0) ok++; else fail('새는 입장료 ' + x); });
  if (!r.some(x => x[4])) fail('점검 조건이 안 만들어짐(떠 있는 여행 없음)');
  await b.close();
  console.log(`카드=결과·새는 금액 없음: 맞음 ${ok} / 틀림 ${bad} / 오류 ${errs.length}`); if (errs.length) console.log(errs.slice(0, 3)); process.exit(bad || errs.length ? 1 : 0);
})();
