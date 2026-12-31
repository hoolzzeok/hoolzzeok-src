/* v307: 화면이 실제로 쓰는 명소 점(도시 가운데 + TOUR + HUB·HUB_ALT, 실행 때 더해지는 것까지)을 spots_pts.json으로 뽑음. node gen_pts.js <index.html> */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage({locale: 'ko-KR'}); await p.goto('file://' + path.resolve(process.argv[2])); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { const o = {}, f = v => Math.round(v * 1e5) / 1e5; for (const d of PLACES) { const L = [[f(d.lat), f(d.lon)]], add = (la, lo) => { if (!la || !lo) return; const x = [f(+la), f(+lo)]; if (!L.some(y => y[0] === x[0] && y[1] === x[1])) L.push(x); };
    Object.values(TOUR[d.id] || {}).forEach(v => add(v[6], v[5])); (((HUB[d.id] || [])[0]) || HUB_ALT[d.id] || []).forEach(h => add(h[3], h[2])); o[d.id] = L; } return o; });
  await b.close(); const n = Object.values(r).reduce((a, v) => a + v.length, 0); if (Object.keys(r).length < 160 || n < 1200) { console.log('실패: 점이 모자람', n); process.exit(1); }
  fs.writeFileSync(path.join(__dirname, 'spots_pts.json'), JSON.stringify(r) + '\n'); console.log('명소 점', Object.keys(r).length, '도시', n, '점'); })();
