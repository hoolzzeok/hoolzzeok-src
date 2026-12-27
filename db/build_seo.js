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
const MODES = ['transit', 'car', 'flight', 'ferry'];
const MODE_KO = {transit: '버스·기차', car: '내 차', flight: '비행기', ferry: '배'};
const MODE_NOTE = {transit: '가장 싼 고속·시외버스 요금 기준', car: '기름값과 통행료를 두 명이 나눠 낸다고 본 값(혼자 타면 더 듭니다)', flight: '공항까지 버스비와 가장 싼 평일 요금', ferry: '항구까지 버스비와 뱃삯'};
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
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + SRC); await p.waitForTimeout(1500);
  /* v284: 큰 도시는 외국어 일정 쪽에 쓰는 관광공사 사진(guide/photos.json)으로 볼 곳을 4곳까지 채움. 소개는 관광공사 글(courses/spots.json) 첫 문장 */
  const PH = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photos.json'), 'utf8')), SP = JSON.parse(fs.readFileSync(path.join(__dirname, 'courses', 'spots.json'), 'utf8'));
  const SEE_X = {}; for (const [c, ns] of Object.entries({seoul: ['창덕궁', '청계천'], busan: ['태종대'], jeju: ['성산일출봉'], gyeongju: ['첨성대'], jeonju: ['오목대'], gangneung: ['오죽헌', '강릉중앙시장']})) SEE_X[c] = ns.map(n => { const p = PH[c + '|' + n], o = SP[c + '|' + n]; return p && o && o.overview ? {n, t: (o.overview.replace(/\s+/g, ' ').match(/^.*?다\.(?=\s|$)/) || [''])[0], img: p.f400} : null; }).filter(x => x && x.t);
  const data = await p.evaluate(({ORIGINS, DESTS, PER_ORIGIN, MODES, SEE_X}) => {
    const by = id => PLACES.find(x => x.id === id);
    const out = [];
    const month = (TRAVEL_MONTH ?? KST_MONTH) + 1;
    /* v284: 도착지에서 볼 곳 — 사진(관광공사 공공누리 1유형) 있는 대표 명소 최대 4곳 + 많이 찾는 곳 이름 + 꼭 먹어 볼 것. 입장료는 관광공사 자료(SPOT_FEE)에 있는 것만 */
    const nz = t => String(t).replace(/\(.*?\)|[·,\/\s]/g, '');
    const seeOf = id => { const rows = Object.entries((typeof TOUR !== 'undefined' && TOUR[id]) || {}).filter(([, v]) => v[3]).slice(0, 4).map(([n, v]) => ({n, t: n === '광장시장' ? '빈대떡과 육회 같은 먹거리로 이름난 전통시장이다.' : v[2], img: v[3], fee: ((typeof SPOT_FEE !== 'undefined' && SPOT_FEE[id]) || {})[n]}));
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
        if (typeof roadKm === 'function' && roadKm(o, d) < 60) continue;   // 너무 가까운 곳(예: 수원→서울)은 1박 여행 페이지로 안 만듦
        const modes = MODES.filter(m => modeAvailable(o, d, m));
        if (!modes.length) continue;
        const rows = {};
        for (const m of modes) {
          rows[m] = {};
          for (const s of STYLES) { const r = HZ_CALC(o, d, 1, m, s); rows[m][s] = {transport: r.transport, lodging: r.lodging, food: r.food, local: r.local, act: r.act, fees: (r.planFees || []).filter(f => f[1] > 0), total: r.total, est: r.est, via: r.via, busIsReal: r.busIsReal, busUp: r.busUp || 0, ktx: !!r.ktx, km: r.km, lodgeKind: r.lodge.kind, lunch: r.foodInfo.lunch, dinner: r.foodInfo.dinner, coffee: r.foodInfo.coffee, rides: r.localInfo}; }
        }
        const n2 = {}; for (const m of modes) { n2[m] = {}; for (const s of STYLES) { const r = HZ_CALC(o, d, 2, m, s); n2[m][s] = {total: r.total, lodging: r.lodging, food: r.food, local: r.local, act: r.act, transport: r.transport}; } }   // v254: 2박 3일 · v280: HZ_CALC = 계산기에서 열면 나오는 금액(추천 일정의 동선·입장료 포함). 전에는 빼고 계산해 최대 4만 5천 원 달랐음(서울→원주)
        out.push({see: seeOf(did), o: oid, oko: o.ko, d: did, dko: d.ko, prov: d.prov, modes, rows, n2, half: HALF.has(did), month, train: (typeof TRAIN !== 'undefined' && TRAIN.r && TRAIN.r[oid + '-' + did]) || null, trainDate: (typeof TRAIN !== 'undefined' && TRAIN.date) || '',
          tt: modes.includes('transit') ? [[o, d], [d, o]].map(([a, z]) => { const t = busTT(a.id, z.id); if (!t) return null; const f = busReal(a, z) ?? busReal(z, a), bt = f != null ? busTyp(a, z, f) : null; const day = t.trips.filter(v => !v.g.includes('심야')); if (!day.length) return null;
            return {from: t.from, to: t.to, exp: t.exp, n: t.n, night: t.night, first: t.first, last: t.last, min: t.min, day: t.day, fare: f, fareUp: bt && bt.up ? bt.fare : 0, grades: [...new Set(day.map(v => v.g).filter(Boolean))], times: t.trips.map(v => v.t)}; }) : [null, null]});
        n++;
      }
    }
    return out;
  }, {ORIGINS, DESTS, PER_ORIGIN, MODES, SEE_X});
  await b.close();

  /* v277: 표의 항목을 더한 값과 합계가 다르면 만들지 않고 멈춤(부산 7쪽에 입장료 1만 9천 원이 섞여 나갔던 것) */
  for (const x of data) for (const [k, R] of [['1박', x.rows], ['2박', x.n2]]) for (const m of x.modes) for (const s of Object.keys(R[m])) { const r = R[m][s], sum = r.transport + r.lodging + r.food + r.local + r.act; if (Math.abs(sum - r.total) > 1) { console.error(`표 합계가 안 맞음: ${x.o}-${x.d} ${k} ${m} ${s} 항목 합 ${sum} / 합계 ${r.total}`); process.exit(1); } }
  const today = new Date(Date.now() + 9 * 3600 * 1000);
  const dateKo = `${today.getUTCFullYear()}년 ${today.getUTCMonth() + 1}월 ${today.getUTCDate()}일`;
  const dateIso = today.toISOString().slice(0, 10);

  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260;--fur:#F3EDDC}
*{box-sizing:border-box}body{margin:0;word-break:keep-all;overflow-wrap:anywhere;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}
header{border-bottom:1px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}
h1{font-size:27px;line-height:1.35;letter-spacing:-.02em;text-wrap:balance;margin:0 0 12px}h2{font-size:21px;margin:36px 0 10px}p{margin:0 0 12px;color:var(--body)}
.wrap{overflow-x:auto;margin:8px 0 14px;background:#fff;border-radius:16px;padding:4px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}table{border-collapse:collapse;width:100%;font-size:16px;font-variant-numeric:tabular-nums}th,td{border-bottom:1px solid #EDF0F4;padding:11px 4px;text-align:right;font-weight:400}th:first-child,td:first-child{text-align:left;color:var(--body);padding-right:8px}thead th{color:var(--ink);font-weight:700}th:first-child{white-space:nowrap}thead .note{font-weight:400}tbody tr:last-child>*{border-bottom:0}tr.sum>*{font-weight:800!important;color:var(--ink)!important}td small{display:block;font-size:14px;line-height:1.45}
.key{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 8px;padding:0;list-style:none}.key li{margin:0;background:#fff;border-radius:16px;padding:13px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.key span{display:block;font-size:14px;color:#5D6672}.key b{display:block;font-size:19px;line-height:1.35;color:var(--ink)}.key small{display:block;line-height:1.45}.key li:last-child:nth-child(odd){grid-column:1/-1}
.nb{white-space:nowrap}details.tt{background:#fff;border-radius:16px;padding:0 14px;margin:0 0 10px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}details.tt summary{cursor:pointer;padding:13px 0;font-weight:700;min-height:48px}.hr{display:grid;grid-template-columns:52px 1fr;gap:2px 8px;margin:0 0 14px;font-variant-numeric:tabular-nums}.hr dt{font-weight:700}.hr dd{margin:0;color:var(--body)}.see{list-style:none;padding:0;margin:8px 0 10px;display:grid;gap:14px}.see li{display:flex;gap:14px;margin:0;align-items:flex-start}.see img{flex:none;width:124px;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:12px;background:var(--line)}.see div{min-width:0}.see b{display:block;color:var(--ink);font-size:17px;line-height:1.4}.see em{font-style:normal;font-size:15px;color:var(--teal);font-weight:600}.see p{margin:2px 0 0;font-size:15px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.nx{background:#fff;border-radius:16px;padding:14px;margin:8px 0 10px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.nx b{display:block;font-size:16px;color:var(--teal);margin-bottom:4px}.nx dl{margin:0}.nx div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px;padding:6px 0}.nx dt{color:var(--body);font-size:16px}.nx dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}.nx dd small{font-weight:600;color:var(--teal);margin-right:4px}
.cta{display:inline-block;background:var(--teal);color:#fff;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700;margin:6px 0 4px}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:6px}.links a{color:var(--teal)}p.links{display:flex;flex-wrap:wrap;gap:8px}p.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-size:16px;font-weight:600}small,.note{font-size:14px;color:#5D6672}
footer{border-top:1px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;

  const shell = (title, desc, url, body, ld) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:image" content="https://www.hoolzzeok.com/img/og-ko.png?v=3"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="훌쩍"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="ko_KR">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>` : ""}<style>${css}</style></head>
<body><header><a href="/">훌쩍</a></header><main>${body.replace(/<p class="links">[\s\S]*?<\/p>/g, m => m.replace(/<\/a> · <a/g, '</a><a'))}</main><footer>훌쩍, 얼마 들까? 여행 경비 계산기. 이 페이지에는 광고와 제휴 링크가 없습니다. 금액은 예상치이고 실제와 다를 수 있습니다.</footer></body></html>`;

  const pageUrl = x => `${SITE}/gyeongbi/${x.o}-${x.d}/`;
  const primOf = x => x.modes.includes('transit') ? 'transit' : x.modes.includes('flight') ? 'flight' : x.modes.slice().sort((a, b) => x.rows[a].standard.total - x.rows[b].standard.total)[0];   // 제목·목록이 같은 이동 방법을 쓰게 한 곳에서 정함
  fs.rmSync(path.join(OUT, 'gyeongbi'), {recursive: true, force: true});

  /* v281: KTX가 다니지만 아직 시간표 자료를 못 받은 구간(train/fetch_train.py EXTRA). 자료가 들어오면 이 줄 대신 시간표가 나옴 */
  const KTX_ALSO = new Set([...fs.readFileSync(path.join(__dirname, 'train', 'fetch_train.py'), 'utf8').matchAll(/\('(seoul|busan)', '([a-z]+)', \[/g)].map(m => [m[1], m[2]].sort().join('-')));
  const seeHtml = x => { const S = x.see; if (!S || !(S.rows.length || S.more.length)) return '';
    const fee = f => f === 0 ? '입장료 없음' : f > 0 ? `입장료 ${won(f)}` : '';
    return `<h2>${x.dko}에서 볼 곳</h2>
${S.rows.length ? `<ul class="see">${S.rows.map(r => `<li><img src="/${r.img}" alt="${esc(x.dko + ' ' + r.n.replace(/\s*\(.*?\)/g, ''))}" width="400" height="300" loading="lazy" decoding="async"><div><b>${esc(r.n.replace(/\s*\((유네스코|야경)[^)]*\)/g, ''))}</b>${fee(r.fee) ? `<em>${fee(r.fee)}</em>` : ''}<p>${esc(r.t)}</p></div></li>`).join('')}</ul>` : ''}
${S.more.length ? `<p>${S.rows.length ? '이 밖에 가 볼 곳' : '가 볼 곳'}: ${S.more.map(esc).join(', ')}</p>` : ''}
${S.eat.length ? `<p>놓치지 말 것: ${S.eat.map(esc).join(', ')}</p>` : ''}
<p class="note">${S.rows.length ? '사진·소개·' : ''}${S.rows.some(r => fee(r.fee)) ? '입장료·' : ''}명소 자료: 한국관광공사${S.rows.length ? '(사진은 공공누리 1유형, 다른 계절일 수 있음)' : ''}. 여는 날과 요금은 가기 전에 확인하세요.</p>
`; };
  for (const x of data) {
    const prim = primOf(x);
    const std = x.rows[prim].standard;
    const mNote = m => { const r = x.rows[m].standard; if (m !== 'transit') return MODE_NOTE[m]; if (r.ktx) return 'KTX 기본 운임 기준';
      if (r.busUp > 0) return `대부분 다니는 우등 버스 요금 기준(가장 싼 일반은 하루 ${r.busUp}편뿐, 최근 운행표로 확인)`; if (r.busUp < 0) return `우등 버스 어림값 기준(가장 싼 일반은 하루 ${-r.busUp}편뿐이라, 실제 8개 구간의 비율로 계산)`; return MODE_NOTE[m]; };
    /* 2026-12-07: 실제 검색어가 "부산에서 여수(까지) 거리", "대구에서 부산"처럼 '거리·가는 법' 위주(서치콘솔 28일, 클릭 0) → 제목·설명·첫 칸을 거리·가는 법 먼저 */
    const km = std.km, carH = km / 80, hmX = m => { const H = Math.floor(m / 60), M = m % 60; return (H ? H + '시간' : '') + (M ? (H ? ' ' : '') + M + '분' : ''); }, hm = h => { const t = Math.round(h * 60 / 10) * 10, H = Math.floor(t / 60), M = t % 60; return (H ? H + '시간' : '') + (M ? (H ? ' ' : '') + M + '분' : ''); };
    const road = x.modes.includes('car'), tr = x.train, trBody = tr ? `하루 ${tr.n}편(첫차 ${tr.first}, 막차 ${tr.last}), 보통 ${hm(tr.min / 60)}, 어른 편도 ${won(tr.fare)}` : '', trTxt = tr ? 'KTX ' + trBody : '';
    const trDay = x.trainDate ? `${+x.trainDate.slice(4, 6)}월 ${+x.trainDate.slice(6, 8)}일` : '';
    const [go, back] = x.tt, tt = go || back, mdKo = v => { const m = String(v || '').match(/(\d{4})-(\d\d)-(\d\d)/); return m ? `${+m[2]}월 ${+m[3]}일` : ''; };
    const title = go ? `${x.oko}에서 ${x.dko} ${tr ? 'KTX·' : ''}버스 시간표·요금${road ? `, 거리 ${km}km` : ''}, 1박 2일 경비 1인 ${man(std.total)} | 훌쩍` : road ? `${x.oko}에서 ${x.dko} 거리 약 ${km}km·가는 법, 1박 2일 1인 약 ${man(std.total)}·2박 3일 약 ${man(x.n2[prim].standard.total)} | 훌쩍` : `${x.oko}에서 ${x.dko} 가는 법(${x.modes.map(m => MODE_KO[m]).join('·')}), 1박 2일 1인 약 ${man(std.total)}·2박 3일 약 ${man(x.n2[prim].standard.total)} | 훌쩍`;   // 섬(제주 등)은 도로 거리가 없어서 빼기
    const cheapestTxt = x.modes.length > 1 ? `${MODE_KO[prim]} 기준 금액이고, 다른 이동 방법도 아래 표에 비교했습니다.` : `이동 방법은 ${MODE_KO[prim]} 하나입니다.`;
    const howShort = x.modes.map(m => `${MODE_KO[m]} 왕복 1인 ${won(x.rows[m].standard.transport)}`).join(', ');
    // v267: 검색 결과 설명은 휴대폰에서 한글 80~100자 정도만 보여서 핵심만(첫차·막차·이동별 왕복은 본문에). 예전 185~210자
    const desc = `${road ? `${x.oko}에서 ${x.dko}까지 약 ${km}km, 차로 약 ${hm(carH)}.` : `${x.oko}에서 ${x.dko} 가는 법(${x.modes.map(m => MODE_KO[m]).join('·')}).`}${tr ? ` KTX 하루 ${tr.n}편·약 ${hm(tr.min / 60)}·편도 ${won(tr.fare)}.` : ''}${go ? ` 버스 하루 ${go.n}편, 첫차 ${go.first}·막차 ${go.last}${go.fare != null ? `, 편도 ${won(go.fare)}부터` : ''}.` : ''} 1박 2일 1인 약 ${man(std.total)}, 2박 3일 약 ${man(x.n2[prim].standard.total)}.`;
    const howRows = [...(road ? [`<li><b>거리</b>: 약 ${km}km (지도상 직선 거리에 1.2를 곱한 추정. 실제 길은 경로에 따라 다름)</li>`] : []),
      ...(tr ? [`<li><b>KTX</b>: ${trBody} (${trDay} 운행표 기준, 국토교통부 열차정보)</li>`] : KTX_ALSO.has([x.o, x.d].sort().join('-')) ? [`<li><b>KTX</b>: 이 구간에는 KTX도 다닙니다. 시간과 요금은 <a href="https://www.korail.com/" target="_blank" rel="noopener">코레일</a>에서 확인하세요.</li>`] : []),
      ...x.modes.map(m => { const r = x.rows[m].standard; return `<li><b>${MODE_KO[m]}</b>: 왕복 1인 ${won(r.transport)}${m === 'car' ? `, 막히지 않으면 편도 약 ${hm(carH)}` : ''}. ${mNote(m)}</li>`; })];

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
<script src="/gyeongbi/next.js?v=1" defer></script>` : '';
    const sameOrigin = data.filter(y => y.o === x.o && y.d !== x.d).map(y => `<a href="/gyeongbi/${y.o}-${y.d}/">${y.oko}에서 ${y.dko}</a>`).join(' · ');
    const sameDest = data.filter(y => y.d === x.d && y.o !== x.o).map(y => `<a href="/gyeongbi/${y.o}-${y.d}/">${y.oko}에서 ${y.dko}</a>`).join(' · ');

    const busNote = x.modes.includes('transit') ? (x.rows.transit.standard.busIsReal ? '버스 요금은 실제 요금표 값입니다.' : '이 구간의 버스 요금은 거리로 추정한 값이라 실제와 20% 안팎 차이가 날 수 있습니다.') : '';
    const flightNote = x.modes.includes('flight') ? (x.rows.flight.standard.est ? '항공 요금은 같은 노선 자료가 없어 비슷한 노선 값으로 추정했습니다.' : '항공 요금은 가장 싼 평일 요금입니다.') : '';
    const lk = std.lodgeKind;
    /* v113: 자주 묻는 질문 — AI·검색이 그대로 인용할 수 있게 숫자·기준·기준일을 한 문장에 */
    const cheap = x.modes.map(m => ({m, v: x.rows[m].budget.total})).sort((a, b) => a.v - b.v)[0];
    const faq = [
      [`${x.oko}에서 ${x.dko} 1박 2일 여행 경비는 1인 얼마인가요?`, `${MODE_KO[prim]}로 가는 보통 여행 기준 1인 약 ${man(std.total)}입니다(왕복 교통 ${won(std.transport)}, 숙박 ${won(std.lodging)}, 식비 ${won(std.food)}, 현지 교통 ${won(std.local)}${std.act ? `, 추천 일정의 입장료 ${won(std.act)}` : ''}). ${dateKo} 기준 훌쩍 계산값이며 기념품은 빠져 있습니다.`],
      [`${x.oko}에서 ${x.dko} 2박 3일 여행 경비는 1인 얼마인가요?`, `${MODE_KO[prim]}로 가는 보통 여행 기준 1인 약 ${man(x.n2[prim].standard.total)}입니다(왕복 교통 ${won(x.n2[prim].standard.transport)}, 숙박 2박 ${won(x.n2[prim].standard.lodging)}, 식비 ${won(x.n2[prim].standard.food)}, 현지 교통 ${won(x.n2[prim].standard.local)}${x.n2[prim].standard.act ? `, 추천 일정의 입장료 ${won(x.n2[prim].standard.act)}` : ''}). ${dateKo} 기준 훌쩍 계산값입니다.`],
      [`${x.oko}에서 ${x.dko}까지 가장 싸게 가면 얼마인가요?`, `${MODE_KO[cheap.m]}로 가고 게스트하우스 도미토리에 묵으며 아껴 쓰면 1인 약 ${man(cheap.v)}입니다(${dateKo} 기준 예상치).`],
      ...(road ? [[`${x.oko}에서 ${x.dko}까지 거리는 얼마인가요?`, `도로 거리는 약 ${km}km로 봅니다(지도상 직선 거리 × 1.2 추정). 차로 막히지 않으면 편도 약 ${hm(carH)} 걸립니다(평균 시속 80km로 잡은 예상).${tr ? ` KTX는 보통 ${hm(tr.min / 60)} 걸립니다(${trDay} 운행표 기준).` : ''}`]] : []),
      [`${x.oko}에서 ${x.dko} 가는 방법은 무엇이 있나요?`, `${x.modes.map(m => `${MODE_KO[m]}(왕복 1인 ${won(x.rows[m].standard.transport)})`).join(', ')}${x.modes.length > 1 ? '가 있습니다' : '로 갑니다'}.${tr ? ` KTX는 하루 ${tr.n}편 다닙니다.` : ''} ${dateKo} 기준 훌쩍 계산값입니다.`],
      ...(go ? [[`${x.oko}에서 ${x.dko} 가는 버스 첫차와 막차는 몇 시인가요?`, `${mdKo(go.day)} 운행표로 첫차 ${go.first}, 막차 ${go.last}입니다(${go.from}에서 출발, 하루 ${go.n}편${go.night ? `, 심야 ${go.night}편 포함` : ''}). ${go.fare != null ? `편도 요금은 가장 싼 등급이 ${won(go.fare)}입니다. ` : ''}날짜에 따라 달라지니 예매 전에 확인하세요.`]] : []),
      [`${x.dko} 숙박비는 1인 얼마로 잡나요?`, `보통 여행은 ${LODGE_KO[std.lodgeKind] || '모텔·여관'} 기준 1박 1인 ${won(std.lodging)}입니다. ${x.month ? x.month + '월 ' : ''}지역 평균값이라 연휴·큰 행사 주간에는 더 비쌀 수 있습니다.`]
    ];
    const faqHtml = `<h2>자주 묻는 질문</h2>${faq.map(([q, a]) => `<h3 style="font-size:17px;margin:18px 0 6px">${esc(q)}</h3><p>${esc(a)}</p>`).join('')}`;
    const ld = {"@context": "https://schema.org", "@graph": [
      {"@type": "FAQPage", "mainEntity": faq.map(([q, a]) => ({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}))},
      {"@type": "WebPage", "name": `${x.oko}에서 ${x.dko} 1박 2일·2박 3일 경비`, "url": pageUrl(x), "dateModified": dateIso, "inLanguage": "ko", "isPartOf": {"@type": "WebSite", "name": "훌쩍", "url": SITE + "/"}}
    ]};
    const stdLodge = x.rows[prim].standard;
    const localTxt = L => L.kind === 'car' ? `도착한 뒤 차로 돌아다니는 기름값${L.routed ? `(추천 일정 동선 약 ${L.km}km)` : ''}` : L.routed ? `추천 일정 동선 약 ${L.km}km. ${[L.bus && `버스 ${L.bus}번`, L.taxi && `택시 ${L.taxi}번(둘이 나눔)`, L.walk && `가까운 ${L.walk}구간은 걷기`].filter(Boolean).join(', ')}` : `하루 버스 ${L.bus}번, 택시 ${L.taxi}번을 2일 치로 계산`;
    const fl = x.modes.includes('flight') && x.rows.flight.standard;
    const keys = [[`1박 2일 경비 (${MODE_KO[prim]})`, `1인 ${man(std.total)}`, std.act ? '교통·숙박·식비·입장료 합계' : '교통·숙박·식비 합계'],
      ...(tr ? [['KTX', hm(tr.min / 60), `편도 ${won(tr.fare)}, 하루 ${tr.n}편`]] : []),
      ...(go ? [[go.exp ? '고속버스' : '시외버스', go.min ? hmX(go.min) : `하루 ${go.n}편`, `${go.fareUp > go.fare ? `우등 편도 약 ${won(go.fareUp)}, ` : go.fare != null ? `편도 ${won(go.fare)}부터, ` : ''}하루 ${go.n}편`]] : []),
      ...(fl && !road ? [['비행기 왕복', won(fl.transport), '공항까지 버스비 포함, 가장 싼 평일']] : []),
      ...(road ? [['거리', `약 ${km}km`, `차로 약 ${hm(carH)}`]] : [])].slice(0, 4);
    const body = `
<h1>${x.oko}에서 ${x.dko} <span class="nb">가는 법과</span> <span class="nb">1박 2일 경비</span></h1>
<ul class="key">${keys.map(([a, b, c]) => `<li><span>${a}</span><b>${b}</b>${c ? `<small>${c}</small>` : ''}</li>`).join('')}</ul>
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=1">내 조건으로 계산하기</a></p>
${ttHtml}
<h2>거리와 가는 법</h2>
<ul>${howRows.join('')}</ul>
${road ? '<p class="note">차 시간은 위 거리를 평균 시속 80km로 나눈 예상값이라 길이 막히면 더 걸립니다.</p>' : ''}
${seeHtml(x)}<h2>1박 2일 경비: 1인 약 ${man(std.total)}</h2>
<p>${x.oko}에서 ${x.dko}까지 1박 2일 여행을 혼자 쓸 돈으로 계산했습니다. 교통, 숙박, 식비, 현지 교통${std.act ? ', 추천 일정의 입장료' : ''}를 더한 보통 여행 기준이고, ${cheapestTxt}${road ? ` 거리는 약 ${std.km}km(추정)입니다.` : ''}</p>
<h2>교통 방법별 합계 (보통 여행)</h2>
${modeTable}
<ul>${x.modes.map(m => `<li>${MODE_KO[m]}: ${mNote(m)}</li>`).join('')}</ul>
<h2>쓰는 정도에 따라 얼마나 달라지나</h2>
<p>${MODE_KO[prim]}로 갈 때 기준입니다. 오가는 교통비는 같고 숙소, 식사, 현지 교통이 달라집니다.</p>
${styleTable}
<h2>2박 3일이면: 1인 약 ${man(n2.standard.total)}</h2>
<p>${MODE_KO[prim]}로 가서 2박 하는 경우입니다. 오가는 교통비는 같고 숙박·식사·현지 교통이 하루만큼 늘어납니다.</p>
${n2Table}
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=2">2박 3일로 계산기에서 열기</a></p>
<h2>보통 여행의 계산 내역</h2>
<ul>
<li>숙박 1박 ${won(stdLodge.lodging)}: ${LODGE_KO[lk]}. ${x.month ? x.month + '월 요금 기준입니다.' : ''}</li>
<li>식비 ${won(stdLodge.food)}: 점심 2번(${won(stdLodge.lunch)}씩), 저녁 1번(${won(stdLodge.dinner)}), 커피 2잔(약 ${won(Math.round(stdLodge.coffee / 100) * 100)}씩). 아침은 뺐습니다.</li>
<li>현지 교통 ${won(stdLodge.local)}: ${localTxt(stdLodge.rides)}.</li>
<li>입장료 ${won(stdLodge.act)}: ${stdLodge.fees.length ? `추천 일정에 든 ${stdLodge.fees.map(f => `${esc(f[0].replace(/\s*\(.*?\)/g, ''))} ${won(f[1])}`).join(', ')}(한국관광공사 자료)` : '추천 일정에서 확인된 입장료는 없습니다'}. 기념품은 넣지 않았습니다.</li>
<li>계산기에서 열면 같은 금액이 나오고, 날짜·인원·숙소·일정을 바꾸면 바로 다시 계산합니다.</li>
</ul>
<p class="note">${[busNote, flightNote].filter(Boolean).join(' ')} 식비는 한국소비자원 참가격 시·도별 외식비 기준입니다. ${dateKo} 기준으로 계산했습니다.</p>
${x.half ? `<p>${x.dko}은 인구감소지역 반값여행(지역사랑 휴가지원) 대상일 수 있는 지역입니다. 신청 기간과 환급 조건이 있으니 앱에서 확인하세요.</p>` : ''}
${faqHtml}
<p><a class="cta" href="/?from=${x.o}&amp;to=${x.d}&amp;nights=1">이 구간을 계산기에서 열기</a></p>
<h2>다른 구간 보기</h2>
<p class="links">${sameOrigin}</p>
${sameDest ? `<p class="links">${sameDest}</p>` : ''}
<p class="links"><a href="/gyeongbi/">전체 목록</a></p>`;
    const dir = path.join(OUT, 'gyeongbi', `${x.o}-${x.d}`);
    fs.mkdirSync(dir, {recursive: true});
    fs.writeFileSync(path.join(dir, 'index.html'), shell(title, desc, pageUrl(x), body, ld));
  }

  /* 목록 페이지 — v277: 가장 싼 방법(대개 둘이 나눠 낸 차) 금액만 말없이 보여 줘서 200곳 중 197곳이 눌러 들어간 금액과 달랐음 → 상세 제목과 같은 방법·같은 금액 */
  const byO = {}; data.forEach(x => (byO[x.oko] = byO[x.oko] || []).push(x));
  const hub = Object.entries(byO).map(([k, arr]) => `<h2>${k}에서 출발</h2><ul class="links">${arr.map(x => `<li><a href="/gyeongbi/${x.o}-${x.d}/">${x.oko}에서 ${x.dko} 1박 2일</a>, ${MODE_KO[primOf(x)]}로 <span style="white-space:nowrap">1인 약 ${man(x.rows[primOf(x)].standard.total)}</span></li>`).join('')}</ul>`).join('');
  fs.copyFileSync(path.join(__dirname, 'gyeongbi_next.js'), path.join(OUT, 'gyeongbi', 'next.js'));   // v281 다음 버스(지금 시각 기준)
  fs.writeFileSync(path.join(OUT, 'gyeongbi', 'index.html'), shell('국내 여행 1박 2일 경비 모아보기 | 훌쩍', '출발지와 도착지별 1박 2일 1인 여행 경비. 교통, 숙박, 식비, 현지 교통, 추천 일정의 입장료를 더해 계산했습니다.', SITE + '/gyeongbi/',
    `<h1>국내 여행 1박 2일 경비</h1><p>출발지와 도착지를 고르면 1인 기준 보통 여행 경비가 나옵니다. 아래는 많이 찾는 구간이고, 금액은 적어 둔 이동 방법으로 갈 때입니다. 차나 비행기로 가면 얼마인지는 각 페이지의 표에서 비교할 수 있습니다. 다른 구간은 <a href="/" style="color:var(--teal)">계산기</a>에서 직접 넣어 보세요.</p>${hub}`));

  /* 사이트맵 */
  const urls = [SITE + '/', SITE + '/gyeongbi/', ...data.map(pageUrl)];
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc><lastmod>${dateIso}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  console.log('pages', data.length, 'urls', urls.length);
})();
