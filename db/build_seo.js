/* 훌쩍 검색용 경비 페이지 생성 (시험판)
   사용: NODE_PATH=$(npm root -g) node build_seo.js [사이트 폴더]   (build_www.py 실행 뒤에 돌리기)
   값은 사이트 계산기(index.html의 calcBudget)에서 그대로 가져옴. 손으로 쓴 숫자 없음. */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SRC = '/home/claude/hoolzzeok_site/index.html';
const SITE = 'https://www.hoolzzeok.com';
// v249: Cloudflare 경로 통계(12/11)에서 방문 7회 중 4회가 이 페이지로 바로 들어와서 늘림 — 출발 5 → 10곳, 도착 12 → 27곳(인기순), 출발마다 최대 20곳
const ORIGINS = ['seoul', 'busan', 'daegu', 'gwangju', 'daejeon', 'incheon', 'ulsan', 'suwon', 'cheongju', 'changwon'];
const DESTS = ['jeju', 'busan', 'gangneung', 'gyeongju', 'yeosu', 'sokcho', 'jeonju', 'seoul', 'tongyeong', 'chuncheon', 'andong', 'pohang', 'mokpo', 'geoje', 'suncheon', 'danyang', 'namhae', 'damyang', 'seogwipo', 'yangyang', 'pyeongchang', 'samcheok', 'gunsan', 'boryeong', 'taean', 'gapyeong', 'buyeo'];
const PER_ORIGIN = 20;
/* v285: 도착지별 경비 쪽(/gyeongbi/<도착지>/) — '부산 1박 2일 경비'처럼 출발지 없이 찾는 사람. 일정·볼 곳 자료가 모자란 곳은 아래 기준에서 자동으로 빠짐 */
const DPAGES = [...DESTS, 'daegu', 'daejeon', 'incheon', 'gwangju', 'ulsan', 'suwon', 'donghae', 'taebaek', 'yeongwol', 'jeongseon', 'jecheon', 'chungju', 'hongcheon', 'inje', 'wonju', 'ganghwa', 'pocheon', 'paju', 'yangpyeong', 'gongju', 'asan', 'buan', 'gochang', 'namwon', 'muju', 'iksan', 'hadong', 'gurye', 'boseong', 'wando', 'haenam', 'jindo', 'yeongdeok', 'uljin', 'yeongju', 'mungyeong', 'hapcheon', 'sancheong', 'sacheon', 'jinju', 'changwon', 'cheongju'];
const MODES = ['transit', 'car', 'flight', 'ferry'];
const MODE_KO = {transit: '버스·기차', car: '내 차', flight: '비행기', ferry: '배'};
const MODE_NOTE = {transit: '가장 싼 고속·시외버스 요금 기준', car: '기름값과 통행료를 두 명이 나눠 낸다고 본 값(혼자 타면 더 듭니다)', flight: '평일 운임에 유류할증료·공항이용료를 더한 값(특가표는 더 쌉니다)', ferry: '항구까지 버스비와 뱃삯'};
const STYLE_KO = {budget: '아껴서', standard: '보통', comfort: '넉넉하게'};
const STYLE_NOTE = {budget: '게스트하우스 도미토리, 점심 칼국수, 저녁 백반', standard: '모텔·여관 2인 1실, 점심 비빔밥, 저녁 삼겹살', comfort: '호텔 또는 펜션 2인 1실, 점심 삼계탕, 저녁 삼겹살과 냉면'};
const LODGE_KO = {dorm: '게스트하우스 도미토리', motel: '모텔·여관 (2인 1실을 반으로 나눔)', hotel: '호텔 (2인 1실을 반으로 나눔)', pension: '펜션 (2인 1실을 반으로 나눔)'};

const won = n => n.toLocaleString('ko-KR') + '원';
function man(n) { // 147000 -> 14만 7천 원
  const m = Math.floor(n / 10000), c = Math.round((n % 10000) / 1000);
  if (c === 10) return (m + 1) + '만 원';
  return (m ? m + '만' : '') + (c ? (m ? ' ' : '') + c + '천' : '') + ' 원';
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({locale: 'ko-KR'});
  await p.goto('file://' + SRC); await p.waitForTimeout(1500);
  /* v284: 큰 도시는 외국어 일정 쪽에 쓰는 관광공사 사진(guide/photos.json)으로 볼 곳을 4곳까지 채움. 소개는 관광공사 글(courses/spots.json) 첫 문장 */
  const PH = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photos.json'), 'utf8')), SP = JSON.parse(fs.readFileSync(path.join(__dirname, 'courses', 'spots.json'), 'utf8'));
  const SEE_X = {}; for (const [c, ns] of Object.entries({seoul: ['창덕궁', '청계천'], busan: ['태종대'], jeju: ['성산일출봉'], gyeongju: ['첨성대'], jeonju: ['오목대'], gangneung: ['오죽헌', '강릉중앙시장']})) SEE_X[c] = ns.map(n => { const p = PH[c + '|' + n], o = SP[c + '|' + n]; return p && o && o.overview ? {n, t: (o.overview.replace(/\s+/g, ' ').match(/^.*?다\.(?=\s|$)/) || [''])[0], img: p.f400} : null; }).filter(x => x && x.t);
  const {data, dst} = await p.evaluate(({ORIGINS, DESTS, PER_ORIGIN, MODES, SEE_X, DPAGES}) => {
    const by = id => PLACES.find(x => x.id === id);
    const out = [];
    const month = (TRAVEL_MONTH ?? KST_MONTH) + 1;
    /* v284: 도착지에서 볼 곳 — 사진(관광공사 공공누리 1유형) 있는 대표 명소 최대 4곳 + 많이 찾는 곳 이름 + 꼭 먹어 볼 것. 입장료는 관광공사 자료(SPOT_FEE)에 있는 것만 */
    const nz = t => String(t).replace(/\(.*?\)|[·,\/\s]/g, '');
    const nowFee = (id, n, v) => v == null ? v : feeAdj(id, n, v, null, TRAVEL_MONTH ?? KST_MONTH);   // v298: 달마다 다른 곳은 일정 표와 같은 달 값
    const seeOf = id => { const rows = Object.entries((typeof TOUR !== 'undefined' && TOUR[id]) || {}).filter(([, v]) => v[3]).slice(0, 4).map(([n, v]) => ({n, t: n === '광장시장' ? '빈대떡과 육회 같은 먹거리로 이름난 전통시장이다.' : v[2], img: v[3], fee: nowFee(id, n, ((typeof SPOT_FEE !== 'undefined' && SPOT_FEE[id]) || {})[n])}));
      for (const e of SEE_X[id] || []) if (rows.length < 4 && !rows.some(r => nz(r.n).includes(nz(e.n)))) rows.push({...e, fee: (Object.entries({...((typeof SPOT_FEE !== 'undefined' && id === 'jeju' && SPOT_FEE.seogwipo) || {}), ...((typeof SPOT_FEE !== 'undefined' && SPOT_FEE[id]) || {})}).find(([k]) => nz(k) === nz(e.n)) || [])[1]});
      const all = [...Object.entries((typeof TOUR !== 'undefined' && TOUR[id]) || {}).filter(([, v]) => !v[3]).map(([n]) => n), ...((typeof COURSES !== 'undefined' && COURSES[id]) || []).flatMap(c => c.stops.filter(s => s.k === 'spot').map(s => s.ko)), ...(((typeof HUB !== 'undefined' && HUB[id]) || [])[0] || (typeof HUB_ALT !== 'undefined' && HUB_ALT[id]) || []).map(h => h[0])]
        .filter(n => !/시네마|CGV|메가박스|경기장|야구장|체육관|영화관|아레나|공사중|휴관|폐관|개관예정|축제|페스티벌|박람회|엑스포|도매시장|호텔|리조트/.test(n)).map(n => n.replace(/^한국도로공사\//, '').replace(/\/.*$/, '').trim());
      const more = []; for (const n of all) { const k = nz(n); if (!k || rows.some(r => nz(r.n).includes(k) || k.includes(nz(r.n))) || more.some(m => nz(m).includes(k) || k.includes(nz(m)))) continue; more.push(n); }
      return {rows, more: more.slice(0, 8), eat: ((typeof INFO !== 'undefined' && INFO[id] && INFO[id].musts) || []).slice(0, 3).map(m => m[0])}; };
    for (const oid of ORIGINS) {
      let n = 0;
      for (const did of DESTS) {
        if (n >= PER_ORIGIN) break;
        const o = by(oid), d = by(did); if (!o || !d || oid === did) continue;
        if (estKm(o, d) < 60) continue;   // 너무 가까운 곳(예: 수원→서울)은 1박 여행 페이지로 안 만듦
        const modes = MODES.filter(m => modeAvailable(o, d, m));
        if (!modes.length) continue;
        const rows = {};
        for (const m of modes) {
          rows[m] = {};
          for (const s of STYLES) { const r = HZ_CALC(o, d, 1, m, s); rows[m][s] = {transport: r.transport, lodging: r.lodging, food: r.food, local: r.local, act: r.act, fees: (r.planFees || []).filter(f => f[1] > 0), total: r.total, est: r.est, airLow: !!(r.airLow || r.airSale), via: r.via, busIsReal: r.busIsReal, busUp: r.busUp || 0, way: r.way ? {f: r.way.f, legs: r.way.legs.map(l => ({f: l.f, k: l.k, st: l.k === 'm' ? METRO.st[l.a] + '에서 ' + METRO.st[l.b] + '까지 ' : '', ako: by(l.a).ko.replace(/\(.*\)/, ''), bko: by(l.b).ko.replace(/\(.*\)/, '')}))} : null, ktx: !!r.ktx, km: r.km, lodgeKind: r.lodge.kind, lunch: r.foodInfo.lunch, dinner: r.foodInfo.dinner, coffee: r.foodInfo.coffee, rides: r.localInfo}; }
        }
        const n2 = {}; for (const m of modes) { n2[m] = {}; for (const s of STYLES) { const r = HZ_CALC(o, d, 2, m, s); n2[m][s] = {total: r.total, lodging: r.lodging, food: r.food, local: r.local, act: r.act, transport: r.transport}; } }   // v254: 2박 3일 · v280: HZ_CALC = 계산기에서 열면 나오는 금액(추천 일정의 동선·입장료 포함). 전에는 빼고 계산해 최대 4만 5천 원 달랐음(서울→원주)
        const d0 = {}; for (const m of modes) { const r = HZ_CALC(o, d, 0, m, 'standard'); d0[m] = {total: r.total, transport: r.transport, food: r.food, local: r.local, act: r.act}; }   // v291 당일치기
        out.push({d0, see: seeOf(did), o: oid, oko: o.ko, d: did, dko: d.ko, prov: d.prov, modes, rows, n2, half: HALF.has(did), month, train: ktxRoute(o, d), trainB: ktxRoute(d, o), trainDate: (typeof TRAIN !== 'undefined' && TRAIN.date) || '',
          tt: modes.includes('transit') ? [[o, d], [d, o]].map(([a, z]) => { const t = busTT(a.id, z.id); if (!t) return null; const f = busReal(a, z) ?? busReal(z, a), bt = f != null ? busTyp(a, z, f) : null; const day = t.trips.filter(v => !v.g.includes('심야')); if (!day.length) return null;
            return {from: t.from, to: t.to, exp: t.exp, n: t.n, night: t.night, first: t.first, last: t.last, min: t.min, day: t.day, fare: f, fareUp: bt && bt.up ? bt.fare : 0, grades: [...new Set(day.map(v => v.g).filter(Boolean))], times: t.trips.map(v => v.t)}; }) : [null, null]});
        n++;
      }
    }
    /* v285 도착지별 */
    const dst = [];
    for (const did of new Set(DPAGES)) { const d = by(did); if (!d) { console.log('없는 곳 ' + did); continue; }
      const org = [], gnd = {}; let first = null;
      for (const oid of ORIGINS) { const o = by(oid); if (oid === did || estKm(o, d) < 60) continue;
        const m = ['transit', 'flight', 'ferry'].find(x => modeAvailable(o, d, x)); if (!m) continue;
        const a = HZ_CALC(o, d, 1, m, 'standard'), z = HZ_CALC(o, d, 2, m, 'standard'); first = first || [o, m];
        const g = [a.total - a.transport, z.total - z.transport].join(); if (gnd.k && gnd.k !== g) throw new Error(`현지 경비가 출발지마다 다름: ${oid}-${did} ${gnd.k} / ${g}`); gnd.k = g;
        org.push({o: oid, oko: o.ko, m, tr: a.transport, t1: a.total, t2: z.total, est: m === 'transit' ? !a.busIsReal && !a.ktx : !!a.est}); }
      if (!first) continue;
      const lv = {}; for (const n of [1, 2]) { lv[n] = {}; for (const s of STYLES) { const r = HZ_CALC(first[0], d, n, first[1], s); lv[n][s] = {lodging: r.lodging, food: r.food, local: r.local, act: r.act, sum: r.total - r.transport, lunch: r.foodInfo.lunch, dinner: r.foodInfo.dinner}; } }
      const fees = Object.fromEntries((HZ_CALC(first[0], d, 2, first[1], 'standard').planFees || []).map(f => [nz(f[0]), f[1]]));
      const sf = Object.fromEntries(Object.entries((typeof SPOT_FEE !== 'undefined' && SPOT_FEE[did]) || {}).map(([k, v]) => [nz(k), v]));
      const plan = n => HZ_DAYS(first[0], d, n, first[1]).map(l => l.filter(x => ['am', 'pm', 'night'].includes(x.slot) && x.t).map(x => ({s: x.s, t: x.t, rest: x.sub || '', fee: fees[nz(x.key || x.t)] ?? sf[nz(x.key || x.t)]})));
      const eat = []; for (const x of HZ_DAYS(first[0], d, 2, first[1]).flat()) { const m = String(x.sub).match(/^착한가격 밥집: (.+?), (.+ [\d,]+원)$/); if (m && !eat.some(e => e[0] === m[1])) eat.push([m[1].replace(/ \(고기\)$/, ''), m[2]]); }
      const p1 = plan(1), p2 = plan(2), see = seeOf(did); if (p1.flat().length < 4 || see.rows.length + see.more.length < 3) continue;
      dst.push({d: did, dko: d.ko, prov: d.prov, see, org, lv, p1, p2, eat, half: HALF.has(did), month}); }
    return {data: out, dst};
  }, {ORIGINS, DESTS, PER_ORIGIN, MODES, SEE_X, DPAGES});
  await b.close();

  /* v277: 표의 항목을 더한 값과 합계가 다르면 만들지 않고 멈춤(부산 7쪽에 입장료 1만 9천 원이 섞여 나갔던 것) */
  for (const x of data) for (const [k, R] of [['1박', x.rows], ['2박', x.n2]]) for (const m of x.modes) for (const s of Object.keys(R[m])) { const r = R[m][s], sum = r.transport + r.lodging + r.food + r.local + r.act; if (Math.abs(sum - r.total) > 1) { console.error(`표 합계가 안 맞음: ${x.o}-${x.d} ${k} ${m} ${s} 항목 합 ${sum} / 합계 ${r.total}`); process.exit(1); } }
  const today = new Date(Date.now() + 9 * 3600 * 1000);
  const dateKo = `${today.getUTCFullYear()}년 ${today.getUTCMonth() + 1}월 ${today.getUTCDate()}일`;
  const dateIso = today.toISOString().slice(0, 10);

  /* v294: 시간표가 없는 구간 쪽은 구글에만 색인을 빼고 사이트맵에서도 뺌(guide/google_low.json). 네이버는 그대로 */
  const LOW = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'guide/google_low.json'), 'utf8')).low);
  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260;--fur:#F3EDDC}
*{box-sizing:border-box}body{margin:0;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}
header{border-bottom:1px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}
h1{font-size:27px;line-height:1.35;letter-spacing:-.02em;text-wrap:balance;margin:0 0 12px}h2{font-size:21px;margin:36px 0 10px}p{margin:0 0 12px;color:var(--body)}
.wrap{overflow-x:auto;margin:8px 0 14px;background:#fff;border-radius:16px;padding:4px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}table{border-collapse:collapse;width:100%;font-size:16px;font-variant-numeric:tabular-nums}th,td{border-bottom:1px solid #EDF0F4;padding:11px 4px;text-align:right;font-weight:400}th:first-child,td:first-child{text-align:left;color:var(--body);padding-right:8px}thead th{color:var(--ink);font-weight:700}th:first-child{white-space:nowrap}thead .note{font-weight:400}tbody tr:last-child>*{border-bottom:0}tr.sum>*{font-weight:800!important;color:var(--ink)!important}td small{display:block;font-size:14px;line-height:1.45}
.key{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 8px;padding:0;list-style:none}.key li{margin:0;background:#fff;border-radius:16px;padding:13px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.key span{display:block;font-size:14px;color:#5D6672}.key b{display:block;font-size:19px;line-height:1.35;color:var(--ink)}.key small{display:block;line-height:1.45}.key li:last-child:nth-child(odd){grid-column:1/-1}
.nb{white-space:nowrap}details.tt{background:#fff;border-radius:16px;padding:0 14px;margin:0 0 10px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}details.tt summary{cursor:pointer;padding:13px 0;font-weight:700;min-height:48px}.hr{display:grid;grid-template-columns:52px 1fr;gap:2px 8px;margin:0 0 14px;font-variant-numeric:tabular-nums}.hr dt{font-weight:700}.hr dd{margin:0;color:var(--body)}.see{list-style:none;padding:0;margin:8px 0 10px;display:grid;gap:14px}.see li{display:flex;gap:14px;margin:0;align-items:flex-start}.see img{flex:none;width:124px;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:var(--line)}.see div{min-width:0}.see b{display:block;color:var(--ink);font-size:17px;line-height:1.4}.see em{font-style:normal;font-size:15px;color:var(--teal);font-weight:600}.see p{margin:2px 0 0;font-size:15px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.pick a:not(:last-child){background:var(--teal)!important;color:#fff!important}.sum td{white-space:nowrap}.org th small{display:block}.dp{margin:0 0 6px}.dp h3{font-size:17px;margin:14px 0 4px}.dp .hr{grid-template-columns:52px 1fr;margin:0 0 8px;gap:6px 8px}.dp dd b{color:var(--ink)}.dp dd em{font-style:normal;color:var(--teal);font-size:15px;font-weight:600}td a,th a{color:var(--teal);font-weight:700}.cards{list-style:none;padding:0;margin:4px 0 8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.cards li{margin:0}.cards a{display:block;text-decoration:none;color:var(--ink)}.cards img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;background:var(--line);margin-bottom:6px}.cards b{display:block;font-size:17px;line-height:1.4}.cards span{font-size:15px;color:var(--body);font-variant-numeric:tabular-nums}@media(min-width:640px){.cards{grid-template-columns:repeat(4,minmax(0,1fr))}}.nx{background:#fff;border-radius:16px;padding:14px;margin:8px 0 10px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.nx b{display:block;font-size:16px;color:var(--teal);margin-bottom:4px}.nx dl{margin:0}.nx div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;padding:6px 0}.nx dt{color:var(--body);font-size:16px}.nx dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}.nx dd small{font-weight:600;color:var(--teal);margin-right:4px}
.cta{display:inline-block;background:var(--teal);color:#fff;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700;margin:6px 0 4px}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:6px}.links a{color:var(--teal)}p.links{display:flex;flex-wrap:wrap;gap:8px}p.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-size:16px;font-weight:600}small,.note{font-size:14px;color:#5D6672}
footer{border-top:1px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;

  const shell = (title, desc, url, body, ld) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${LOW.has(url.split('/').at(-2)) ? '<meta name="googlebot" content="noindex">' : ''}<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:image" content="https://www.hoolzzeok.com/img/og-ko.png?v=3"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="훌쩍"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="ko_KR">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}<style>${css}</style></head>
<body><header><a href="/">훌쩍</a></header><main>${body.replace(/<p class="links">[\s\S]*?<\/p>/g, m => m.replace(/<\/a> · <a/g, '</a><a'))}</main><footer>훌쩍, 얼마 들까? 여행 경비 계산기. 이 페이지에는 광고와 제휴 링크가 없습니다. 금액은 예상치이고 실제와 다를 수 있습니다.</footer></body></html>`;

  const pageUrl = x => `${SITE}/gyeongbi/${x.o}-${x.d}/`;
  const primOf = x => x.modes.includes('transit') ? 'transit' : x.modes.includes('flight') ? 'flight' : x.modes.slice().sort((a, b) => x.rows[a].standard.total - x.rows[b].standard.total)[0];   // 제목·목록이 같은 이동 방법을 쓰게 한 곳에서 정함
  fs.rmSync(path.join(OUT, 'gyeongbi'), {recursive: true, force: true});

  /* v281: KTX가 다니지만 아직 시간표 자료를 못 받은 구간(train/fetch_train.py EXTRA). 자료가 들어오면 이 줄 대신 시간표가 나옴 */
  const KTX_ALSO = new Set([...fs.readFileSync(path.join(__dirname, 'train', 'fetch_train.py'), 'utf8').matchAll(/\('(seoul|busan)', '([a-z]+)', \[/g)].map(m => [m[1], m[2]].sort().join('-')));
  /* v304 시간표로 확인한 버스(정부 자료에 없는 구간): 타는 곳·편수·걸리는 시간·요금 */
  const CHK = JSON.parse(fs.readFileSync(path.join(__dirname, 'tago', 'fares_checked.json'), 'utf8')).r;
  try {   // v305: 정부 자료를 전국으로 넓혀 모은 것(bus_all.json)이 있으면 그 값
    for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, 'tago', 'bus_all.json'), 'utf8')).r)) { if (CHK[k] && CHK[k].fare < v[0]) continue; const [a, b] = k.split('|'), nm = t => /터미널|정류|시외/.test(t) ? t : t.replace(/\(.*?\)/g, '') + '터미널'; CHK[k] = {fare: v[0], up: v[1] > v[0] ? v[1] : 0, n: v[2], min: v[3], t: {[a]: nm(v[4]), [b]: nm(v[5])}, day: v[6]}; }
  } catch (e) {}
  const BX = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'tago', 'bus_tt.json'), 'utf8')).x || {}; } catch (e) { return {}; } })(), BXN = {'서울경부': '서울고속버스터미널 경부선', '강릉': '강릉고속버스터미널', '속초': '속초고속버스터미널'};
  const KO_ST = {seoul: '서울역', yongsan: '용산역', cheongnyangni: '청량리역', daejeon: '대전역', daegu: '동대구역', ulsan: '울산역', gwangju: '광주송정역', mokpo: '목포역', suncheon: '순천역', pohang: '포항역', busan: '부산역', yeosu: '여수엑스포역', andong: '안동역', gyeongju: '경주역', jeonju: '전주역', gangneung: '강릉역'};
  const SUSEO = new Set(['daejeon', 'daegu', 'ulsan', 'busan', 'gyeongju', 'gwangju', 'mokpo', 'suncheon', 'yeosu', 'jeonju', 'pohang']);   // 수서역에서도 KTX(옛 SRT)가 다니는 곳
  const DST = new Set(dst.map(x => x.d)), rt = new Set(data.map(x => x.o + '-' + x.d));
  const seeHtml = x => { const S = x.see; if (!S || !(S.rows.length || S.more.length)) return '';
    const fee = (f, n) => f === 0 ? '입장료 없음' : f > 0 ? `${INC[n] ? INC[n] + ' ' : '입장료 '}${won(f)}` : '';
    if (x.o && DST.has(x.d)) return `<h2>${x.dko}에서 볼 곳</h2>
${S.rows.length ? `<ul class="cards">${S.rows.map(r => `<li><img src="/${r.img}" alt="" width="400" height="300" loading="lazy" decoding="async"><b>${esc(r.n.replace(/\s*\((유네스코|야경)[^)]*\)/g, ''))}</b>${fee(r.fee) ? `<span>${fee(r.fee, r.n)}</span>` : ''}</li>`).join('')}</ul>` : ''}
${S.more.length ? `<p>${S.rows.length ? '이 밖에' : '가 볼 곳'}: ${S.more.slice(0, 5).map(esc).join(', ')}</p>` : ''}${S.eat.length ? `
<p>놓치지 말 것: ${S.eat.map(esc).join(', ')}</p>` : ''}
<p class="links"><a href="/gyeongbi/${x.d}/">${x.dko} 날짜별 일정과 명소 소개</a></p>
<p class="note">${S.rows.length ? '사진·' : ''}명소 자료: 한국관광공사${S.rows.length ? '(사진은 공공누리 1유형, 다른 계절일 수 있음)' : ''}.${S.rows.some(r => fee(r.fee)) ? ' 입장료: 한국관광공사·국가유산청·명소 안내.' : ''} 여는 날과 요금은 가기 전에 확인하세요.</p>
`;
    return `<h2>${x.dko}에서 볼 곳</h2>
${S.rows.length ? `<ul class="see">${S.rows.map(r => `<li><img src="/${r.img}" alt="${esc(x.dko + ' ' + r.n.replace(/\s*\(.*?\)/g, ''))}" width="400" height="300" loading="lazy" decoding="async"><div><b>${esc(r.n.replace(/\s*\((유네스코|야경)[^)]*\)/g, ''))}</b>${fee(r.fee) ? `<em>${fee(r.fee, r.n)}</em>` : ''}<p>${esc(r.t)}</p></div></li>`).join('')}</ul>` : ''}
${S.more.length ? `<p>${S.rows.length ? '이 밖에 가 볼 곳' : '가 볼 곳'}: ${S.more.map(esc).join(', ')}</p>` : ''}
${S.eat.length ? `<p>놓치지 말 것: ${S.eat.map(esc).join(', ')}</p>` : ''}
<p class="note">${S.rows.length ? '사진·소개·' : ''}명소 자료: 한국관광공사${S.rows.length ? '(사진은 공공누리 1유형, 다른 계절일 수 있음)' : ''}.${S.rows.some(r => fee(r.fee)) ? ' 입장료: 한국관광공사·국가유산청·명소 안내.' : ''} 여는 날과 요금은 가기 전에 확인하세요.</p>${x.o && DST.has(x.d) ? `
<p class="links"><a href="/gyeongbi/${x.d}/">${x.dko} 추천 일정과 출발지별 경비</a></p>` : ''}
`; };
  /* v305 어림값 없이: 바로 가는 요금을 모르면 갈아타는 실제 요금을 하나씩 적음 */
  /* v306 실제 도로로 막히지 않을 때 걸리는 분(road/road_raw.json, 오픈스트리트맵 + OSRM) */
  const RD = JSON.parse(fs.readFileSync(path.join(__dirname, 'road', 'road_raw.json'), 'utf8')), RDI = Object.fromEntries(RD.ids.map((v, i) => [v, i])), carMin = (a, b) => { let i = RDI[a], j = RDI[b]; if (i == null || j == null || i === j) return 0; if (i > j) [i, j] = [j, i]; return RD.min[i * RD.ids.length - i * (i + 1) / 2 + j - i - 1]; };
  const INC = {'외도 보타니아': '입장료와 배', '한산도 제승당': '왕복 배', '사성암': '마을버스'};   // v308 입장료가 아니라 배·마을버스 값이 든 곳
  const WK = {b: '버스', m: '전철', u: '시내버스'}, ro = t => { const c = t.charCodeAt(t.length - 1) - 44032, j = c >= 0 ? c % 28 : 0; return t + (j && j !== 8 ? '으로' : '로'); };
  const wayTxt = w => { const L = w.legs; if (L.length === 1) return L[0].k === 'm' ? `수도권 전철로 ${L[0].st}편도 ${won(L[0].f)}(교통카드)입니다. 광역버스나 급행열차는 요금이 다릅니다.` : `시내버스 편도 ${won(L[0].f)}(교통카드 기본요금)입니다.`;
    const via = L.slice(0, -1).map(l => l.bko); return `바로 가는 버스의 요금은 확인하지 못했습니다. ${via.join(', ')}에서 갈아타면 편도 ${won(w.f)}입니다(${L.map(l => `${l.ako}~${l.bko} ${WK[l.k]} ${won(l.f)}`).join(' + ')}). 갈아타는 시간은 예매 사이트에서 맞춰 보세요.`; };
  for (const x of data) {
    const prim = primOf(x);
    const std = x.rows[prim].standard;
    const mNote = m => { const r = x.rows[m].standard; if (m !== 'transit') return (m === 'flight' && r.airLow ? '예매 사이트의 싼 표 값(유류할증료·공항이용료 포함). 날짜에 따라 두 배 넘게 비쌀 수 있습니다' : MODE_NOTE[m]) + (m === 'flight' && r.via ? '. 가까운 공항까지 버스비 포함' : ''); if (r.ktx) return 'KTX 기본 운임 기준';
      if (r.busUp > 0) return `대부분 다니는 우등 버스 요금 기준(가장 싼 일반은 하루 ${r.busUp}편뿐, 최근 운행표로 확인)`; if (r.busUp < 0) return `우등 버스 어림값 기준(가장 싼 일반은 하루 ${-r.busUp}편뿐이라, 실제 8개 구간의 비율로 계산)`; if (r.way) return wayTxt(r.way, x); return MODE_NOTE[m]; };
    /* 2026-12-07: 실제 검색어가 "부산에서 여수(까지) 거리", "대구에서 부산"처럼 '거리·가는 법' 위주(서치콘솔 28일, 클릭 0) → 제목·설명·첫 칸을 거리·가는 법 먼저 */
    const km = std.km, carH = (carMin(x.o, x.d) || km / 80 * 60) / 60, hmX = m => { const H = Math.floor(m / 60), M = m % 60; return (H ? H + '시간' : '') + (M ? (H ? ' ' : '') + M + '분' : ''); }, hm = h => { const t = Math.round(h * 60 / 10) * 10, H = Math.floor(t / 60), M = t % 60; return (H ? H + '시간' : '') + (M ? (H ? ' ' : '') + M + '분' : ''); };
    const road = x.modes.includes('car'), tr = x.train, trB = x.trainB, trSrc = tr && tr.src === 'korail' ? '코레일 평일 시간표(2026년 11월 1일부터)와 운임표(9월 1일부터)' : `${x.trainDate ? `${+x.trainDate.slice(4, 6)}월 ${+x.trainDate.slice(6, 8)}일` : ''} 운행표, 국토교통부 열차정보`, stn = (id, t) => id === 'seoul' && t && t.st ? KO_ST[t.st] : KO_ST[id] || '';
    const bc = x.modes.includes('transit') && x.rows.transit.standard.busIsReal && !x.rows.transit.standard.way && !x.tt[0] && !x.tt[1] ? CHK[[x.o, x.d].sort().join('|')] : null, bcT = bc && bc.t || {};
    const bcTxt = bc ? `${bcT[x.o] ? bcT[x.o] + '에서 ' : ''}${bcT[x.d] ? bcT[x.d] + '로 ' : x.dko + '까지 '}바로 가는 버스가 ${bc.n ? `하루 ${bc.n}편${bc.n > 3 ? '쯤' : '뿐'}${bc.min ? '이고' : '입니다'}` : bc.min ? '있고' : '있습니다'}${bc.min ? ` ${hmX(Math.round(bc.min / 5) * 5)}쯤 걸립니다` : ''}. 요금은 편도 ${won(bc.fare)}${bc.up ? `, 우등 ${won(bc.up)}` : ''}입니다.` : '';
    const [go, back] = x.tt, tt = go || back, mdKo = v => { const m = String(v || '').match(/(\d{4})-(\d\d)-(\d\d)/); return m ? `${+m[2]}월 ${+m[3]}일` : ''; };
    const m10 = v => `${Math.round(v / 10000)}만 원`;   // v292: 제목은 휴대폰에서 두 줄(한글 30자쯤)까지만 보여서 짧게
    const title = go ? `${x.oko}에서 ${x.dko} ${tr ? 'KTX·' : ''}버스 시간표·요금${road && !tr ? `, 거리 ${km}km` : ''}, 1박 2일 경비 | 훌쩍` : road ? `${x.oko}에서 ${x.dko} 거리 ${km}km, 가는 법과 1박 2일 경비 ${m10(std.total)} | 훌쩍` : `${x.oko}에서 ${x.dko} 가는 법(${x.modes.map(m => MODE_KO[m]).join('·')}), 1박 2일 경비 ${m10(std.total)} | 훌쩍`;   // 섬(제주 등)은 도로 거리가 없어서 빼기
    // v267: 검색 결과 설명은 휴대폰에서 한글 80~100자 정도만 보여서 핵심만(첫차·막차·이동별 왕복은 본문에). 예전 185~210자
    const desc = `${x.oko}에서 ${x.dko}까지 ${[tr && `KTX 약 ${hm(tr.min / 60)}·편도 ${won(tr.fare)}`, go && `버스 하루 ${go.n}편(첫차 ${go.first}, 막차 ${go.last})${go.fare != null ? `·편도 ${won(go.fare)}부터` : ''}`, bc && `버스 ${bc.n ? `하루 ${bc.n}편·` : ''}편도 ${won(bc.fare)}${bc.min ? `·약 ${hmX(Math.round(bc.min / 5) * 5)}` : ''}`, !tr && !go && !road && x.modes.map(m => MODE_KO[m]).join('·') + '로 갑니다', road && !tr && `거리 약 ${km}km, 차로 약 ${hm(carH)}`].filter(Boolean).join('. ')}. 1박 2일 1인 약 ${man(std.total)}, 2박 3일 약 ${man(x.n2[prim].standard.total)}.`;
    const howRows = [...(road ? [`<li><b>거리</b>: 약 ${km}km (시청·군청 사이를 가장 빠른 길로 잰 실제 도로 거리. 자료: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> 기여자)</li>`] : []),
      ...(tr ? [] : KTX_ALSO.has([x.o, x.d].sort().join('-')) ? [`<li><b>KTX</b>: 이 구간에는 KTX도 다닙니다. 시간과 요금은 <a href="https://www.korail.com/" target="_blank" rel="noopener">코레일</a>에서 확인하세요.</li>`] : []),
      ...x.modes.map(m => { const r = x.rows[m].standard; return `<li><b>${MODE_KO[m]}</b>: 왕복 1인 ${won(r.transport)}${m === 'car' ? `, 막히지 않으면 편도 약 ${hm(carH)}` : ''}. ${m === 'transit' && bc ? `${bcTxt} ${bc.day ? `국토교통부 ${mdKo(bc.day)} 운행표로` : '12월에 터미널 시간표로'} 확인했습니다. 편수와 시간은 바뀔 수 있으니 <a href="https://txbus.t-money.co.kr/" target="_blank" rel="noopener">시외버스 예매</a>에서 확인하세요.` : mNote(m)}</li>`; })];

    const T = (cols, rows) => `<div class="wrap"><table><thead><tr><th scope="col"><span class="note">1인, 원</span></th>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, v, sum]) => `<tr${sum ? ' class="sum"' : ''}><th scope="row">${h}</th>${v.map(y => `<td>${typeof y === 'number' ? y.toLocaleString('ko-KR') : y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const S3 = ['budget', 'standard', 'comfort'], mR = k => x.modes.map(m => x.rows[m].standard[k]), n2 = x.n2[prim];
    const modeTable = T(x.modes.map(m => MODE_KO[m]), [['왕복 교통', mR('transport')], ['숙박 1박', mR('lodging')], ['식비', mR('food')], ['현지 교통', mR('local')], ['입장료', mR('act')], ['합계', mR('total'), 1]]);
    const styleTable = T(S3.map(k => STYLE_KO[k]), [['잠자리', ['<small>게스트하우스 도미토리</small>', '<small>모텔·여관 2인 1실</small>', '<small>호텔·펜션 2인 1실</small>']], ['식사', ['<small>칼국수, 백반</small>', '<small>비빔밥, 삼겹살</small>', '<small>삼계탕, 삼겹살과 냉면</small>']], ['1박 2일', S3.map(k => x.rows[prim][k].total), 1], ['2박 3일', S3.map(k => n2[k].total), 1]]);
    const n2Table = T(S3.map(k => STYLE_KO[k]), [['왕복 교통', S3.map(k => n2[k].transport)], ['숙박 2박', S3.map(k => n2[k].lodging)], ['식비', S3.map(k => n2[k].food)], ['현지 교통', S3.map(k => n2[k].local)], ['입장료', S3.map(k => n2[k].act)], ['합계', S3.map(k => n2[k].total), 1]]);
    /* v278 버스 시간표: "대전에서 서울"로 찾아온 손님이 먼저 궁금한 것. 국토교통부 TAGO 운행표(사이트 계산기와 같은 자료) */
    const fareTxt = t => t.fare == null ? '요금 자료 없음' : t.fareUp > t.fare ? `${won(t.fare)}<small>우등 약 ${won(t.fareUp)}</small>` : won(t.fare);
    const ttCols = [go && `${x.dko} 가는 편`, back && `${x.oko} 오는 편`].filter(Boolean), ttV = f => [go, back].filter(Boolean).map(f);
    const byHour = t => { const h = {}; [...t.times].sort().forEach(v => (h[v.slice(0, 2)] = h[v.slice(0, 2)] || []).push(v.slice(3))); return `<dl class="hr">${Object.keys(h).sort().map(k => `<dt>${+k}시</dt><dd>${h[k].map(m => m + '분').join(' ')}</dd>`).join('')}</dl>`; };
    const ttHtml = tt ? `<h2>${tt.exp ? '고속' : '시외'}버스 시간과 요금</h2>
<div class="nx"><b>첫차와 막차</b><dl>${ttV(t => t).map((t, i) => `<div><dt>${ttCols[i]}</dt><dd>${t.first} · ${t.last}</dd></div>`).join('')}</dl></div>
<div class="wrap"><table><thead><tr><th scope="col"><span class="note">${mdKo(tt.day)} 운행표</span></th>${ttCols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>
<tr><th scope="row">타는 곳</th>${ttV(t => `<td>${esc(t.from)}</td>`).join('')}</tr><tr><th scope="row">내리는 곳</th>${ttV(t => `<td>${esc(t.to)}</td>`).join('')}</tr><tr><th scope="row">하루 편수</th>${ttV(t => `<td>${t.n}편${t.night ? `<small>심야 ${t.night}편 포함</small>` : ''}</td>`).join('')}</tr><tr><th scope="row">첫차</th>${ttV(t => `<td>${t.first}</td>`).join('')}</tr><tr><th scope="row">막차</th>${ttV(t => `<td>${t.last}</td>`).join('')}</tr>${ttV(t => t.min).some(Boolean) ? `<tr><th scope="row">걸리는 시간</th>${ttV(t => `<td>${t.min ? '약 ' + hmX(t.min) : '-'}</td>`).join('')}</tr>` : ''}<tr><th scope="row">편도 요금</th>${ttV(t => `<td>${fareTxt(t)}</td>`).join('')}</tr></tbody></table></div>
${[go && [`${x.dko} 가는 편`, go], back && [`${x.oko} 오는 편`, back]].filter(Boolean).map(([n, t]) => `<details class="tt"><summary>${n} 시간 모두 보기 (${t.n}편)</summary>${byHour(t)}</details>`).join('')}
<p class="note">국토교통부 버스 운행정보(TAGO) 기준이고, 요금은 가장 싼 등급 어른 값입니다. 첫차·막차는 심야를 뺀 시간입니다. 요일과 날짜에 따라 달라지니 예매 화면에서 한 번 더 확인하세요.</p>
<p class="links"><a href="${tt.exp ? 'https://www.kobus.co.kr/' : 'https://txbus.t-money.co.kr/'}" target="_blank" rel="noopener">${tt.exp ? '고속버스 통합예매' : '시외버스 통합예매'}(공식)에서 표 확인</a></p>
<script src="/gyeongbi/next.js?v=2" defer></script>` : '';
    /* v295 서울고속버스터미널(경부선) ↔ 강릉·속초고속: 위 표는 동서울 기준이라 따로. bus_tt.json 의 x(TAGO) */
    const bx = [BX[`${x.o}>${x.d}`], BX[`${x.d}>${x.o}`]], bxs = bx.filter(Boolean), dayT = v => v.t.filter(t => !/심야/.test(t[1])), gf = (v, g) => (dayT(v).find(t => t[1] === g) || [])[2];
    const bxCols = [bx[0] && `${x.dko} 가는 편`, bx[1] && `${x.oko} 오는 편`].filter(Boolean), bxV = f => bxs.map(v => `<td>${f(v)}</td>`).join('');
    const bxHtml = bxs.length ? `<h2>서울고속버스터미널에서 타는 버스</h2>
<div class="wrap"><table><thead><tr><th scope="col"><span class="note">${mdKo(bxs[0].day)} 운행표</span></th>${bxCols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>
<tr><th scope="row">타는 곳</th>${bxV(v => BXN[v.dep] || esc(v.dep))}</tr><tr><th scope="row">내리는 곳</th>${bxV(v => BXN[v.arr] || esc(v.arr))}</tr><tr><th scope="row">하루 편수</th>${bxV(v => `${v.t.length}편${v.t.length > dayT(v).length ? `<small>심야 ${v.t.length - dayT(v).length}편 포함</small>` : ''}`)}</tr><tr><th scope="row">첫차</th>${bxV(v => dayT(v)[0][0])}</tr><tr><th scope="row">막차</th>${bxV(v => dayT(v).slice(-1)[0][0])}</tr><tr><th scope="row">걸리는 시간</th>${bxV(v => '약 ' + hmX(v.min))}</tr><tr><th scope="row">편도 요금</th>${bxV(v => `우등 ${won(gf(v, '우등'))}<small>프리미엄 ${won(gf(v, '프리미엄'))}</small>${gf(v, '고속') ? `<small>일반 ${won(gf(v, '고속'))}(하루 ${dayT(v).filter(t => t[1] === '고속').length}편)</small>` : ''}`)}</tr></tbody></table></div>
${bxs.map((v, i) => `<details class="tt"><summary>${bxCols[i]} 시간 모두 보기 (${v.t.length}편)</summary>${byHour({times: v.t.map(t => t[0])})}</details>`).join('')}
<p class="note">국토교통부 버스 운행정보(TAGO) 기준. 첫차·막차는 심야를 뺀 시간입니다. 표는 <a href="https://www.kobus.co.kr/" target="_blank" rel="noopener">고속버스 통합예매</a>에서 확인하세요.</p>` : '';
    const sameOrigin = data.filter(y => y.o === x.o && y.d !== x.d).map(y => `<a href="/gyeongbi/${y.o}-${y.d}/">${y.oko}에서 ${y.dko}</a>`).join(' · ');
    const sameDest = data.filter(y => y.d === x.d && y.o !== x.o).map(y => `<a href="/gyeongbi/${y.o}-${y.d}/">${y.oko}에서 ${y.dko}</a>`).join(' · ');

    const busNote = x.modes.includes('transit') ? (x.rows.transit.standard.ktx ? '' : x.rows.transit.standard.way ? '교통 요금은 확인한 실제 요금을 더한 값입니다.' : '버스 요금은 실제 요금표 값입니다.') : '';
    const flightNote = x.modes.includes('flight') ? (x.rows.flight.standard.est ? '항공 요금은 대한항공 국내선 운임표(2026년 9월)의 평일 운임에 유류할증료와 공항이용료를 더한 값입니다. 특가표는 더 싸고 주말·연휴는 더 비쌉니다.' : x.rows.flight.standard.airLow ? '항공 요금은 예매 사이트의 싼 표 값입니다(유류할증료·공항이용료 포함). 날짜와 시간에 따라 두 배 넘게 비쌀 수 있습니다.' : '항공 요금은 평일 운임에 유류할증료와 공항이용료를 더한 값입니다. 특가표는 더 싸고 주말·연휴는 더 비쌉니다.') : '';
    const lk = std.lodgeKind;
    /* v291 이 구간에서만 나오는 답 두 가지: 몇 명이면 차가 더 싼지, 당일치기가 되는지 */
    const carTot = road ? x.rows.car.standard.transport * 2 : 0, busOne = x.modes.includes('transit') ? x.rows.transit.standard.transport : 0, k1 = v => Math.round(v / 1000) * 1000;
    const even = carTot && busOne ? [1, 2, 3, 4, 5].find(n => carTot / n < busOne) : 0;
    const vsHtml = carTot && busOne ? `<h2>${even === 1 ? '혼자 가도 차가 더 쌉니다' : even ? `${even}명부터는 차가 더 쌉니다` : '4명이 함께 가도 버스가 더 쌉니다'}</h2>
${T([MODE_KO.transit, '내 차'], [1, 2, 3, 4].map(n => [`${n}명`, [busOne, k1(carTot / n)], n === even]))}
<p class="note">왕복 교통비를 한 사람 몫으로 나눈 값입니다. 차는 한 대 기름값과 통행료 약 ${won(k1(carTot))}을 나눠 냅니다. 주차비는 빠져 있습니다.</p>
` : '';
    const mm = t => +t.slice(0, 2) * 60 + +t.slice(3), hh = v => `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`, d0 = x.d0[prim];
    const dayCost = d0 && prim !== 'flight' && prim !== 'ferry' ? `<p>당일 경비는 ${MODE_KO[prim]}로 갈 때 1인 약 ${man(d0.total)}입니다(왕복 교통 ${won(d0.transport)}, 점심·저녁과 커피 ${won(d0.food)}, 현지 교통 ${won(d0.local)}${d0.act ? `, 입장료 ${won(d0.act)}` : ''}).</p>
<p class="links"><a href="/?from=${x.o}&amp;to=${x.d}&amp;nights=0">당일치기로 계산하기</a></p>
` : '';
    const dayHtml = (() => {
      if (go && back && go.min && back.min) { const arr = mm(go.first) + go.min, stay = mm(back.last) - arr, S = hmX(Math.max(0, Math.floor(stay / 10) * 10));
        const v = stay >= 480 ? ['당일치기도 됩니다', ''] : stay >= 300 ? ['당일치기는 서둘러야 합니다', ''] : ['당일치기는 어렵습니다', ' 하루 묵는 편이 낫습니다.'];
        return `<h2>${v[0]}</h2>
<p>버스 첫차(${go.first})를 타면 ${hh(arr)}쯤 도착하고, ${x.dko}에서 돌아오는 막차는 ${back.last}${back.night ? `(그 뒤로 심야버스 ${back.night}편)` : ''}입니다. ${stay > 0 ? `${x.dko}에 길어야 ${S}쯤 머물 수 있습니다.` : '첫차로 가도 그날 막차를 탈 수 없습니다.'}${v[1]}${tr ? ` KTX는 편도 ${hm(tr.min / 60)}라 시간이 더 넉넉합니다.` : ''}</p>
${stay >= 300 ? dayCost : ''}`; }
      if (!road) return '';
      const rt2 = carH * 2, v = rt2 <= 4 ? '차로 당일치기할 만합니다' : rt2 <= 6 ? '당일치기는 빠듯합니다' : '당일치기는 무리입니다';
      return `<h2>${v}</h2>
<p>차로 오가는 데만 약 ${hm(rt2)} 걸립니다. ${rt2 <= 6 ? `아침 8시에 떠나 저녁 9시에 돌아온다면 ${x.dko}에 약 ${hm(13 - rt2)} 머물 수 있습니다.` : '하루 묵는 편이 낫습니다.'} 길이 막히면 더 걸립니다.</p>
${rt2 <= 6 ? dayCost : ''}`; })();
    /* v113: 자주 묻는 질문 — AI·검색이 그대로 인용할 수 있게 숫자·기준·기준일을 한 문장에 */
    const cheap = x.modes.map(m => ({m, v: x.rows[m].budget.total})).sort((a, b) => a.v - b.v)[0];
    const faq = [
      [`${x.oko}에서 ${x.dko} 1박 2일 여행 경비는 1인 얼마인가요?`, `${MODE_KO[prim]}로 가는 보통 여행 기준 1인 약 ${man(std.total)}입니다(왕복 교통 ${won(std.transport)}, 숙박 ${won(std.lodging)}, 식비 ${won(std.food)}, 현지 교통 ${won(std.local)}${std.act ? `, 추천 일정의 입장료 ${won(std.act)}` : ''}). 2박 3일이면 약 ${man(x.n2[prim].standard.total)}입니다. ${dateKo} 기준 훌쩍 계산값이며 기념품은 빠져 있습니다.`],
      ...(tr ? [[`${x.oko}에서 ${x.dko}까지 KTX는 얼마이고 얼마나 걸리나요?`, `어른 일반실 편도 ${won(tr.fare)}이고 보통 ${hmX(tr.min)} 걸립니다. ${stn(x.o, tr)}에서 평일 하루 ${tr.n}편이 떠나고 첫차는 ${tr.first}, 막차는 ${tr.last < '03:00' ? '다음 날 ' : ''}${tr.last}입니다.`]] : []),
      ...(go ? [[`${x.oko}에서 ${x.dko} 가는 버스 첫차와 막차는 몇 시인가요?`, `${mdKo(go.day)} 운행표로 첫차 ${go.first}, 막차 ${go.last}입니다(${go.from}에서 출발, 하루 ${go.n}편${go.night ? `, 심야 ${go.night}편 포함` : ''}). ${go.fare != null ? `편도 요금은 가장 싼 등급이 ${won(go.fare)}입니다. ` : ''}날짜에 따라 달라지니 예매 전에 확인하세요.`]] : bc ? [[`${x.oko}에서 ${x.dko} 가는 버스는 얼마이고 얼마나 걸리나요?`, `${bcTxt} ${bc.day ? `국토교통부 ${mdKo(bc.day)} 운행표로` : '12월에 터미널 시간표로'} 확인한 값이니 예매 전에 다시 확인하세요.`]] : road ? [[`${x.oko}에서 ${x.dko}까지 거리는 얼마인가요?`, `도로 거리는 약 ${km}km로 봅니다(지도상 직선 거리 × 1.2 추정). 차로 막히지 않으면 편도 약 ${hm(carH)} 걸립니다(평균 시속 80km로 잡은 예상).${tr ? ` KTX는 보통 ${hm(tr.min / 60)} 걸립니다.` : ''}`]] : []),
      [`${x.oko}에서 ${x.dko}까지 가장 싸게 가면 얼마인가요?`, `${MODE_KO[cheap.m]}로 가고 게스트하우스 도미토리에 묵으며 아껴 쓰면 1박 2일에 1인 약 ${man(cheap.v)}입니다(${dateKo} 기준 예상치).`]
    ];
    const faqHtml = `<h2>자주 묻는 질문</h2>${faq.map(([q, a]) => `<h3 style="font-size:17px;margin:18px 0 6px">${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
    const ld = {"@context": "https://schema.org", "@graph": [
      {"@type": "FAQPage", "mainEntity": faq.map(([q, a]) => ({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}))},
      {"@type": "WebPage", "name": `${x.oko}에서 ${x.dko} 1박 2일·2박 3일 경비`, "url": pageUrl(x), "dateModified": dateIso, "inLanguage": "ko", "isPartOf": {"@type": "WebSite", "name": "훌쩍", "url": SITE + "/"}}
    ]};
    const stdLodge = x.rows[prim].standard;
    /* v294 KTX 시간표와 버스 견주기: 검색으로 가장 많이 들어오는 '대전에서 서울' 쪽에 KTX가 빠져 있었음 */
    const ktxHtml = tr ? (() => { const cs = [[`${x.dko} 가는 편`, tr, x.o, x.d], ...(trB ? [[`${x.oko} 오는 편`, trB, x.d, x.o]] : [])], row = (h, f) => `<tr><th scope="row">${h}</th>${cs.map(c => `<td>${f(c)}</td>`).join('')}</tr>`;
      const bm = go && go.min, bf = go && go.fare != null ? go.fare : null, dm = bm ? bm - tr.min : 0, df = bf != null ? tr.fare - bf : 0, sru = [x.o, x.d].includes('seoul') && SUSEO.has(x.o === 'seoul' ? x.d : x.o);
      return `<h2>KTX 시간과 요금</h2>
${dm > 0 && df > 0 ? `<p>KTX가 버스보다 약 ${hm(dm / 60)} 빠르고, 편도 ${won(df)} 더 비쌉니다(버스는 가장 싼 등급).</p>` : ''}
<div class="wrap"><table><thead><tr><th scope="col"><span class="note">어른 일반실</span></th>${cs.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>
${row('타는 곳', c => stn(c[2], c[1]))}${row('내리는 곳', c => stn(c[3], c[1]))}${row('하루 편수', c => c[1].n + '편')}${row('첫차', c => c[1].first)}${row('막차', c => (c[1].last < '03:00' ? '다음 날 ' : '') + c[1].last)}${row('걸리는 시간', c => '보통 ' + hmX(c[1].min))}${row('편도 요금', c => won(c[1].fare))}</tbody></table></div>
<p class="note">${trSrc} 기준입니다. 평일(수요일) 편수라 주말과는 다릅니다. 요금은 가장 많은 열차의 값이고, 지나가는 길에 따라 조금 싼 열차도 있습니다.${sru ? ' 수서역에서 타고 내리는 KTX도 있는데 위 편수에는 넣지 않았습니다.' : ''}</p>
<p class="links"><a href="https://www.korail.com/" target="_blank" rel="noopener">코레일(공식)에서 표 확인</a></p>
`; })() : '';
    const localTxt = L => L.kind === 'car' ? `도착한 뒤 차로 돌아다니는 기름값${L.routed ? `(추천 일정 동선 약 ${L.km}km)` : ''}` : L.routed ? `추천 일정 동선 약 ${L.km}km. ${[L.bus && `버스 ${L.bus}번`, L.taxi && `택시 ${L.taxi}번(둘이 나눔)`, L.walk && `가까운 ${L.walk}구간은 걷기`].filter(Boolean).join(', ')}` : `하루 버스 ${L.bus}번, 택시 ${L.taxi}번을 2일 치로 계산`;
    const fl = x.modes.includes('flight') && x.rows.flight.standard;
    const keys = [[`1박 2일 경비 (${MODE_KO[prim]})`, `1인 ${man(std.total)}`, std.act ? '교통·숙박·식비·입장료 합계' : '교통·숙박·식비 합계'],
      ...(tr ? [['KTX', hm(tr.min / 60), `편도 ${won(tr.fare)}, 하루 ${tr.n}편`]] : []),
      ...(go ? [[go.exp ? '고속버스' : '시외버스', go.min ? hmX(go.min) : `하루 ${go.n}편`, `${go.fareUp > go.fare ? `우등 편도 약 ${won(go.fareUp)}, ` : go.fare != null ? `편도 ${won(go.fare)}부터, ` : ''}하루 ${go.n}편`]] : []),
      ...(fl && !road ? [['비행기 왕복', won(fl.transport), `${fl.airLow ? '예매 사이트의 싼 표' : '평일'}, 유류할증료·공항이용료 포함${fl.via ? ', 공항까지 버스비 포함' : ''}`]] : []),
      ...(road ? [['거리', `약 ${km}km`, `차로 약 ${hm(carH)}`]] : [])].slice(0, 4);
    const body = `
<h1>${x.oko}에서 ${x.dko} <span class="nb">가는 법과</span> <span class="nb">1박 2일 경비</span></h1>
<ul class="key">${keys.map(([a, b, c]) => `<li><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ''}</li>`).join('')}</ul>
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=1">내 조건으로 계산하기</a></p>
${ktxHtml}${ttHtml}${bxHtml}
<h2>거리와 가는 법</h2>
<ul>${howRows.join('')}</ul>
${road ? '<p class="note">차 시간은 위 거리를 평균 시속 80km로 나눈 예상값이라 길이 막히면 더 걸립니다.</p>' : ''}
${vsHtml}${dayHtml}<h2>1박 2일 경비: 1인 약 ${man(std.total)}</h2>
<p>${MODE_KO[prim]}로 가는 보통 여행의 한 사람 몫입니다.${x.modes.length > 1 ? ' 다른 방법과 나란히 볼 수 있습니다.' : ''}</p>
${modeTable}
<h2>쓰는 정도에 따라 얼마나 달라지나</h2>
<p>${MODE_KO[prim]}로 갈 때 기준입니다. 오가는 교통비는 같고 숙소, 식사, 현지 교통이 달라집니다.</p>
${styleTable}
<h2>2박 3일이면: 1인 약 ${man(n2.standard.total)}</h2>
<p>${MODE_KO[prim]}로 가서 2박 하는 경우입니다. 오가는 교통비는 같고 숙박·식사·현지 교통이 하루만큼 늘어납니다.</p>
${n2Table}
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=2">2박 3일로 계산기에서 열기</a></p>
<details class="tt"><summary>1박 2일 금액을 이렇게 계산했습니다</summary>
<ul>
<li>숙박 1박 ${won(stdLodge.lodging)}: ${LODGE_KO[lk]}. ${x.month ? x.month + '월 요금 기준입니다.' : ''}</li>
<li>식비 ${won(stdLodge.food)}: 점심 2번(${won(stdLodge.lunch)}씩), 저녁 1번(${won(stdLodge.dinner)}), 커피 2잔(약 ${won(Math.round(stdLodge.coffee / 100) * 100)}씩). 아침은 뺐습니다.</li>
<li>현지 교통 ${won(stdLodge.local)}: ${localTxt(stdLodge.rides)}.</li>
<li>입장료 ${won(stdLodge.act)}: ${stdLodge.fees.length ? `추천 일정에 든 ${stdLodge.fees.map(f => `${esc(f[0].replace(/\s*\(.*?\)/g, ''))} ${won(f[1])}`).join(', ')}(한국관광공사·명소 안내)` : '추천 일정에서 확인된 입장료는 없습니다'}. 기념품은 넣지 않았습니다.</li>
</ul></details>
<p class="note">${[busNote, flightNote].filter(Boolean).join(' ')} 식비는 한국소비자원 참가격 시·도별 외식비 기준입니다. ${dateKo} 기준으로 계산했습니다.</p>
${x.half ? `<p>${x.dko}은 인구감소지역 반값여행(지역사랑 휴가지원) 대상일 수 있는 지역입니다. 신청 기간과 환급 조건이 있으니 앱에서 확인하세요.</p>` : ''}
${seeHtml(x)}${faqHtml}
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=1">이 구간을 계산기에서 열기</a></p>
<h2>다른 구간 보기</h2>
<p class="links">${sameOrigin}</p>
${sameDest ? `<p class="links">${sameDest}</p>` : ''}
<p class="links"><a href="/gyeongbi/">전체 목록</a></p>`;
    const dir = path.join(OUT, 'gyeongbi', `${x.o}-${x.d}`);
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, 'index.html'), shell(title, desc, pageUrl(x), body, ld));
  }

  /* v285 도착지별 경비 쪽 */
  const DN = ['첫째 날', '둘째 날', '셋째 날'];
  for (const x of dst) {
    const g1 = x.lv[1], g2 = x.lv[2], f = x.org[0], url = `${SITE}/gyeongbi/${x.d}/`, all = x.org.every(o => o.m === x.org[0].m), cheap = x.org.slice().sort((a, b) => a.t1 - b.t1)[0], fee1 = (v, n) => v === 0 ? '입장료 없음' : v > 0 ? `${INC[n] ? INC[n] + ' ' : '입장료 '}${won(v)}` : '';
    const S3 = ['budget', 'standard', 'comfort'], td = v => `<td>${v.toLocaleString('ko-KR')}</td>`, thr = c => c.map(t => `<th scope="col">${t}</th>`).join('');
    const orgT = `<div class="wrap"><table class="org"><thead><tr><th scope="col"><span class="note">1인, 원</span></th>${thr(['왕복 교통', '1박 2일', '2박 3일'])}</tr></thead><tbody>${x.org.map(o => `<tr><th scope="row"><a href="${rt.has(o.o + '-' + x.d) ? `/gyeongbi/${o.o}-${x.d}/` : `/?from=${o.o}&amp;to=${x.d}&amp;nights=1`}">${o.oko}</a>${all ? '' : `<small>${MODE_KO[o.m]}</small>`}</th>${td(o.tr)}${td(o.t1)}${td(o.t2)}</tr>`).join('')}</tbody></table></div>`;
    const gT = `<div class="wrap"><table><thead><tr><th scope="col"><span class="note">1인, 원</span></th>${thr(S3.map(k => STYLE_KO[k]))}</tr></thead><tbody>${[['숙박 1박', 'lodging'], ['식비', 'food'], ['현지 교통', 'local'], ...(g1.standard.act ? [['입장료', 'act']] : [])].map(([n, k]) => `<tr><th scope="row">${n}</th>${S3.map(s => td(g1[s][k])).join('')}</tr>`).join('')}<tr class="sum"><th scope="row">1박 2일</th>${S3.map(s => td(g1[s].sum)).join('')}</tr><tr class="sum"><th scope="row">2박 3일</th>${S3.map(s => td(g2[s].sum)).join('')}</tr></tbody></table></div>`;
    const row = l => l.map(p => `<dt>${p.s}</dt><dd><b>${esc(p.t.replace(/\s*\(유네스코[^)]*\)/g, ''))}</b>${fee1(p.fee) ? ` <em>${fee1(p.fee, p.t)}</em>` : ''}${p.rest ? ` <small>${esc(p.rest)}</small>` : ''}</dd>`).join('');
    const had = new Set(x.p1.flat().map(p => p.t)), extra = x.p2.flat().filter(p => !had.has(p.t));
    const planH = `<h2>${x.dko} 추천 일정</h2><div class="dp">${x.p1.map((l, i) => `<h3>${DN[i]}</h3><dl class="hr">${row(l)}</dl>`).join('')}${extra.length ? `<h3>하루 더 있으면(2박 3일)</h3><dl class="hr">${row(extra)}</dl>` : ''}</div>
<p class="note">도착지 명소를 훌쩍 계산기가 하루에 두세 곳씩 나눈 것입니다. 위 금액의 입장료와 현지 교통은 이 일정 기준이고, 계산기에서 일정을 바꾸면 금액도 바뀝니다.</p>`;
    const eatH = x.eat.length >= 2 ? `<h2>부담 없이 먹을 곳</h2><ul>${x.eat.slice(0, 5).map(([n, m]) => `<li><b>${esc(n)}</b>: ${esc(m)}</li>`).join('')}</ul><p class="note">행정안전부 착한가격업소 현황 자료입니다. 지자체가 값이 싼 곳으로 지정한 업소이고 맛 평가는 아닙니다. 가격과 영업일은 가기 전에 확인하세요.</p>` : '';
    const by = m => m === 'transit' ? '버스·기차' : MODE_KO[m];
    const title = `${x.dko} 1박 2일 경비 1인 약 ${Math.round(f.t1 / 10000)}만 원, 2박 3일·추천 일정 | 훌쩍`;
    const desc = `${x.dko}에서 쓰는 돈은 1박 2일 1인 약 ${man(g1.standard.sum)}, 2박 3일 약 ${man(g2.standard.sum)}. ${f.oko}에서 ${by(f.m)}로 가면 교통비까지 약 ${man(f.t1)}. 출발지 ${x.org.length}곳 비교와 추천 일정.`;
    const faq = [
      [`${x.dko} 1박 2일 여행 경비는 1인 얼마인가요?`, `${x.dko}에서 쓰는 돈은 보통 여행 기준 1인 약 ${man(g1.standard.sum)}입니다(숙박 ${won(g1.standard.lodging)}, 식비 ${won(g1.standard.food)}, 현지 교통 ${won(g1.standard.local)}${g1.standard.act ? `, 추천 일정의 입장료 ${won(g1.standard.act)}` : ''}). 여기에 오가는 교통비를 더하면 ${f.oko}에서 ${by(f.m)}로 갈 때 약 ${man(f.t1)}입니다. ${dateKo} 기준 훌쩍 계산값이며 기념품은 빠져 있습니다.`],
      [`${x.dko} 2박 3일이면 얼마인가요?`, `${x.dko}에서 쓰는 돈은 1인 약 ${man(g2.standard.sum)}, ${f.oko}에서 ${by(f.m)}로 가면 교통비까지 약 ${man(f.t2)}입니다(${dateKo} 기준, 2인 1실).`],
      [`둘이 가면 모두 얼마인가요?`, `1인 금액은 두 명이 방 하나를 나눠 쓰는 값이라, 둘이 가면 두 배입니다. ${f.oko}에서 ${by(f.m)}로 1박 2일이면 둘이 약 ${man(f.t1 * 2)}입니다.`],
      [`${x.dko} 여행을 가장 아끼면 얼마인가요?`, `게스트하우스 도미토리에 묵고 칼국수·백반으로 먹으면 ${x.dko}에서 쓰는 돈은 1박 2일 1인 약 ${man(g1.budget.sum)}입니다(교통비 별도).`]];
    const ld = {"@context": "https://schema.org", "@graph": [{"@type": "FAQPage", "mainEntity": faq.map(([q, a]) => ({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}))}, {"@type": "WebPage", "name": `${x.dko} 1박 2일 여행 경비와 추천 일정`, "url": url, "dateModified": dateIso, "inLanguage": "ko", "about": {"@type": "Place", "name": x.dko}, "isPartOf": {"@type": "WebSite", "name": "훌쩍", "url": SITE + "/"}}]};
    const near = [...dst.filter(o => o.d !== x.d && o.prov === x.prov), ...dst.filter(o => o.d !== x.d && o.prov !== x.prov)].slice(0, 14);
    const body = `
<h1>${x.dko} 1박 2일 <span class="nb">여행 경비와 일정</span></h1>
<ul class="key"><li><span>${x.dko}에서 쓰는 돈</span><b>1인 ${man(g1.standard.sum)}</b><small>1박 2일, 숙박·식비·현지 교통${g1.standard.act ? '·입장료' : ''}</small></li><li><span>${f.oko}에서 가면</span><b>1인 ${man(f.t1)}</b><small>1박 2일, ${by(f.m)} 왕복 포함</small></li><li><span>2박 3일이면</span><b>1인 ${man(f.t2)}</b><small>${f.oko}에서, 교통비 포함</small></li><li><span>아껴 쓰면</span><b>1인 ${man(g1.budget.sum)}</b><small>1박 2일, 교통비 빼고</small></li></ul>
<h2 id="from">어디서 출발하세요?</h2>
<p class="links pick">${x.org.map(o => `<a href="/?from=${o.o}&amp;to=${x.d}&amp;nights=1">${o.oko}</a>`).join('')}<a href="/">다른 곳</a></p>
<p class="note">누르면 날짜·인원·숙소를 바꿔 가며 계산할 수 있습니다.</p>
<h2>출발지별 ${x.dko} 여행 경비</h2>
${orgT}
<p class="note">보통 여행(모텔·여관 2인 1실) 기준 1인 금액입니다. ${all && x.org[0].m === 'transit' ? '모두 버스·기차 요금 기준이고, ' : x.org.some(o => o.m === 'flight') ? '비행기는 가장 싼 평일 요금에 공항까지 버스비를 더한 값이고, ' : ''}${x.org.some(o => o.est) ? '일부 비행기 값은 대한항공 국내선 운임표(2026년 9월)의 평일 운임입니다. ' : ''}가장 적게 드는 곳은 ${cheap.oko} 출발(약 ${man(cheap.t1)})입니다.</p>
<h2>${x.dko}에서 쓰는 돈: 1인 약 ${man(g1.standard.sum)}</h2>
${gT}
<p class="note">교통비를 뺀 금액입니다. 식비는 한국소비자원 참가격 시·도별 외식비, 숙박은 ${x.month}월 지역 평균 기준입니다. 아침과 기념품은 뺐습니다. ${dateKo} 기준으로 계산했습니다.</p>
${planH}
${seeHtml({...x, o: ''})}${eatH}
${x.half ? `<p>${x.dko}은 인구감소지역 반값여행(지역사랑 휴가지원) 대상일 수 있는 지역입니다. 신청 기간과 환급 조건이 있으니 앱에서 확인하세요.</p>` : ''}
<h2>자주 묻는 질문</h2>${faq.map(([q, a]) => `<h3 style="font-size:17px;margin:18px 0 6px">${esc(q)}</h3><p>${esc(a)}</p>`).join('')}
<p><a class="cta" href="/?from=${f.o}&amp;to=${x.d}&amp;nights=1">${f.oko}에서 ${x.dko}, 계산기에서 열기</a></p>
<h2>다른 곳 여행 경비</h2>
<p class="links">${near.map(o => `<a href="/gyeongbi/${o.d}/">${o.dko}</a>`).join('')}<a href="/gyeongbi/">전체 목록</a></p>`;
    const dir = path.join(OUT, 'gyeongbi', x.d); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'index.html'), shell(title, desc, url, body, ld));
  }

  /* 목록 페이지 — v277: 가장 싼 방법(대개 둘이 나눠 낸 차) 금액만 말없이 보여 줘서 200곳 중 197곳이 눌러 들어간 금액과 달랐음 → 상세 제목과 같은 방법·같은 금액 */
  const byO = {}; data.forEach(x => (byO[x.oko] = byO[x.oko] || []).push(x));
  const cardX = dst.filter(x => x.see.rows.length).slice(0, 24), restX = dst.filter(x => !cardX.includes(x));
  const HERO = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photo_hero.json'), 'utf8')), hp = x => { const h = x.d === 'jeju' ? PH['jeju|협재해수욕장'] : HERO[x.d] && PH[HERO[x.d].k]; return h ? h.f400 : x.see.rows[0].img; };
  const hub = `<ul class="cards">${cardX.map((x, i) => `<li><a href="/gyeongbi/${x.d}/"><img src="/${hp(x)}" alt="" width="400" height="267"${i < 4 ? '' : ' loading="lazy"'} decoding="async"><b>${x.dko}</b><span>${x.org[0].o === 'seoul' ? '' : x.org[0].oko + '에서 '}1인 약 ${man(x.org[0].t1)}</span></a></li>`).join('')}</ul>
<p class="note">서울에서 출발하는 1박 2일, 1인 금액입니다(제주·서귀포는 비행기, 나머지는 버스·기차). 사진: 한국관광공사(공공누리 1유형)</p>
<h2>다른 도착지</h2><p class="links">${restX.map(x => `<a href="/gyeongbi/${x.d}/">${x.dko}</a>`).join('')}</p>
<h2>출발지에서 찾기</h2>` + Object.entries(byO).map(([k, arr]) => `<details class="tt"><summary>${k}에서 출발 (${arr.length}곳)</summary><ul class="links">${arr.map(x => `<li><a href="/gyeongbi/${x.o}-${x.d}/">${x.oko}에서 ${x.dko} 1박 2일</a>, ${MODE_KO[primOf(x)]}로 <span style="white-space:nowrap">1인 약 ${man(x.rows[primOf(x)].standard.total)}</span></li>`).join('')}</ul></details>`).join('');
  fs.copyFileSync(path.join(__dirname, 'gyeongbi_next.js'), path.join(OUT, 'gyeongbi', 'next.js'));   // v281 다음 버스(지금 시각 기준)
  fs.writeFileSync(path.join(OUT, 'gyeongbi', 'index.html'), shell('국내 여행 1박 2일 경비 모아보기 | 훌쩍', '출발지와 도착지별 1박 2일 1인 여행 경비. 교통, 숙박, 식비, 현지 교통, 추천 일정의 입장료를 더해 계산했습니다.', SITE + '/gyeongbi/',
    `<h1>국내 여행 1박 2일 경비</h1><p>가고 싶은 곳을 누르면 출발지별 경비와 추천 일정이 나옵니다. 교통, 숙박, 식비, 현지 교통, 입장료를 더한 1인 금액입니다.</p><p><a class="cta" href="/">내 조건으로 계산하기</a></p>${hub}`));

  /* 사이트맵 */
  const urls = [SITE + '/', SITE + '/gyeongbi/', ...dst.map(x => `${SITE}/gyeongbi/${x.d}/`), ...data.filter(x => !LOW.has(`${x.o}-${x.d}`)).map(pageUrl)];
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc><lastmod>${dateIso}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  console.log('pages', data.length, '도착지', dst.length, 'urls', urls.length);
})();
