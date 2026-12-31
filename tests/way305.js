// v305: 버스·기차 요금에 어림값이 없는지. 모든 본토 지역 쌍에서 ①교통비 = 구간 실제 요금 합의 왕복 ②버스 요금은 BUS_REAL·전철 규칙·시내버스 기본요금 가운데 하나 ③오가는 값이 같음 ④요금이 없으면 고를 수 없음
const {chromium} = require('playwright');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase/, r => r.fulfill({body: ''}));
  await p.goto(process.argv[2] || 'file:///home/claude/hoolzzeok_site/index.html'); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { let n = 0, none = 0; const bad = [], P = PLACES.filter(x => !x.island), B = Object.fromEntries(PLACES.map(x => [x.id, x]));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const o = P[i], d = P[j], w = busWay(o, d), v = busWay(d, o), ok = modeAvailable(o, d, 'transit'); n++;
      if (!w) { none++; if (ok !== !!ktxRoute(o, d)) bad.push(['고를 수 있음', o.ko, d.ko]); continue; }
      if (!ok || w.f !== v.f) bad.push(['오감 다름', o.ko, d.ko]);
      if (w.legs[0].a !== o.id || w.legs[w.legs.length - 1].b !== d.id || w.legs.some((l, k) => k && w.legs[k - 1].b !== l.a) || w.legs.reduce((a, l) => a + l.f, 0) !== w.f) bad.push(['이음', o.ko, d.ko]);
      w.legs.forEach(l => { const f = busReal(B[l.a], B[l.b]), real = l.k === 'b' ? f === l.f : l.k === 'm' ? METRO_IDS.has(l.a) && METRO_IDS.has(l.b) && metroFare(roadKm(B[l.a], B[l.b])) === l.f : !!CITY_PAIR[[l.a, l.b].sort().join('|')]; if (!real) bad.push(['요금', l.a, l.b, l.f]); });
      if ((i + j) % 9 === 0) { const c = calcPlain(o, d, 1, 'transit', 'standard', false, null), t = c.busUp ? null : Math.round(2 * w.f / 1000) * 1000; if (t != null && c.transport !== t) bad.push(['교통비', o.ko, d.ko, c.transport, t]); } }
    return {n, none, bad: bad.slice(0, 8), nb: bad.length}; });
  const s = require('fs').readFileSync('/home/claude/hoolzzeok_site/index.html', 'utf8'); if (/busFare\(|BUS\.perKm/.test(s)) { r.nb++; r.bad.push('어림 공식이 남아 있음'); }
  console.log(`버스·기차 ${r.n}쌍, 요금 없어 못 고름 ${r.none}, 틀림 ${r.nb}`, JSON.stringify(r.bad)); await b.close(); process.exit(r.nb ? 1 : 0); })();
