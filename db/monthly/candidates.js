/* v233 '이달의 한국' 초안용 후보 뽑기 — 사이트가 이미 가진 자료에서만(축제·제철 먹거리·기후 평년값)
   사용: NODE_PATH=$(npm root -g) node monthly/candidates.js 2027-01  → JSON(표준출력)
   '지금 뜨는 것'은 여기서 안 나옴: 뉴스·공식 발표를 2~3곳 확인해서 사람이(Claude) 채움 */
const {chromium} = require('playwright');
const SRC = '/home/claude/hoolzzeok_site/index.html';
const ym = process.argv[2]; if (!/^\d{4}-\d{2}$/.test(ym || '')) { console.error('사용: node candidates.js YYYY-MM'); process.exit(2); }
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase|kakao/, r => r.fulfill({body: ''}));
  await p.goto(`file://${SRC}?lang=en&intro=0`); await p.waitForTimeout(800);
  const r = await p.evaluate(ym => {
    const [Y, M] = ym.split('-').map(Number), a = `${ym}-01`, z = `${ym}-${String(new Date(Date.UTC(Y, M, 0)).getUTCDate()).padStart(2, '0')}`;
    const by = id => PLACES.find(x => x.id === id), nm = id => { const d = by(id); return d ? {id, ko: d.ko, en: T.en.name(d)} : {id}; };
    const hit = (s, e) => s && e && s <= z && e >= a;
    const fests = [];
    (typeof FESTS !== 'undefined' ? FESTS : []).forEach(f => { if (hit(f.start, f.end)) fests.push({src: 'FESTS', ...nm(f.place), name: f.ko, nameEn: f.en, start: f.start, end: f.end}); });
    if (typeof FESTY !== 'undefined') Object.entries(FESTY).forEach(([pid, L]) => L.forEach(x => { const s = `${x[3]}-${x[1]}`, e = `${x[3]}-${x[2]}`; if (hit(s, e)) fests.push({src: 'FESTY', ...nm(pid), name: x[0], start: s, end: e, where: x[4]}); }));
    if (typeof FEST2 !== 'undefined') Object.entries(FEST2).forEach(([pid, L]) => L.forEach(x => { if (hit(x[1], x[2]) && !(x[1] < '2026-01-01' && x[2] >= '2026-12-31')) fests.push({src: 'FEST2(TourAPI)', ...nm(pid), name: x[0], start: x[1], end: x[2], where: x[3]}); }));
    const food = (typeof SEASON !== 'undefined' ? SEASON : []).filter(s => s[2].includes(M)).map(s => ({ko: s[0], en: s[1], places: s[3].map(nm)}));
    const cl = typeof CLIMATE !== 'undefined' ? {src: CLIMATE.src, url: CLIMATE.url, nat: {t: CLIMATE.nat.t[M - 1], p: CLIMATE.nat.p[M - 1]}, st: Object.fromEntries(Object.entries(CLIMATE.st || {}).slice(0, 40).map(([k, v]) => [k, {t: v.t ? v.t[M - 1] : null, p: v.p ? v.p[M - 1] : null}]))} : null;
    return {ym, fests, food, climate: cl, note: '축제는 공식 누리집·관광공사 등 2곳 이상으로 날짜 다시 확인. FEST2는 사이트 자료 그대로(갱신 시점 확인)'};
  }, ym);
  await b.close();
  console.log(JSON.stringify(r, null, 1));
})();
