/* v306: 도시 사이 거리·통행료가 실제 자료와 같은지, 지방공항 운임·무료 버스가 맞는지 (node road306.js, 8765에 사이트) */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://127.0.0.1:8765/', {waitUntil: 'load'});
  const R = JSON.parse(fs.readFileSync(path.join(__dirname, '../db/road/road_raw.json')));
  const r = await p.evaluate(R => { const B = Object.fromEntries(PLACES.map(x => [x.id, x])), bad = []; let k = 0, n = 0, calc = 0, zero = 0, mx = 0;
    for (let i = 0; i < R.ids.length; i++) for (let j = i + 1; j < R.ids.length; j++, k++) { const o = B[R.ids[i]], d = B[R.ids[j]]; n++;
      if (roadKm(o, d) !== Math.max(1, Math.round(R.km[k])) || roadKm(d, o) !== roadKm(o, d)) bad.push(['거리', o.ko, d.ko, roadKm(o, d), R.km[k]]);
      const t = tollOf(o.id, d.id), c = TOLL_CALC, base = 900 + 44.3 * R.toll[k]; if (t == null || t !== tollOf(d.id, o.id)) bad.push(['통행료 없음', o.ko, d.ko]); if (c) calc++; if (t === 0) zero++;
      if (t === 0 && R.toll[k] >= 1.5) bad.push(['0원인데 유료도로', o.ko, d.ko, R.toll[k]]); if (t > 0) { mx = Math.max(mx, t); if (t > base * 2.6 + 400 || t < base * .85 - 100) bad.push(['통행료가 길이와 안 맞음', o.ko, d.ko, t, Math.round(base)]); }
      if (i % 9 === 0 && j % 7 === 0) { const x = HZ_CALC(o, d, 1, 'car', 'standard'); if (x.km !== roadKm(o, d) || !(x.transport >= 0)) bad.push(['계산', o.ko, d.ko, x.km, x.transport]); } }
    const air = {}; for (const id of FLIGHT_FEEDERS) { const f = flightOne(B[id], B.jeju); air[id] = f.fare; if (!(f.fare > 50000 && f.fare < 130000)) bad.push(['운임', id, f.fare]); }
    for (const id of BUS_FREE) { if (!B[id]) bad.push(['없는 곳', id]); else { const x = HZ_CALC(B.seoul, B[id], 1, 'transit', 'budget'); if (x.localInfo.routed ? x.localInfo.taxi === 0 && x.local !== 0 : x.local !== 0) bad.push(['무료인데 값 있음', id, x.local]); } }
    return {n, calc, zero, mx, bad: bad.slice(0, 12), nb: bad.length, air, sb: [roadKm(B.seoul, B.busan), tollOf('seoul', 'busan')], jj: roadKm(B.jeju, B.seogwipo)}; }, R);
  console.log(JSON.stringify(r)); await b.close(); process.exit(r.nb ? 1 : 0); })();
