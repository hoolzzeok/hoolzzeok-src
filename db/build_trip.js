/* v135 외국인 검색용 "한국 N일 일정과 경비" 페이지 (영어·일본어·번체)
   사용: NODE_PATH=$(npm root -g) node build_trip.js [사이트 폴더]   (build_seo.js 뒤에 돌리기: 사이트맵에 덧붙임)
   내용은 사이트의 "3번 탭" 결과 화면(?qt=)을 그대로 읽어 옴. 손으로 쓴 일정·숫자 없음. */
const OGI = k => `https://www.hoolzzeok.com/img/og-${({ja: 'ja', 'zh-tw': 'zt', 'zh-Hant-TW': 'zt', 'zh-cn': 'zh', 'zh-Hans': 'zh'})[k] || 'en'}.png?v=3`;   // v272: 언어별 공유 그림
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SRC = '/home/claude/hoolzzeok_site/index.html';
const SITE = 'https://www.hoolzzeok.com';

// 3일은 서울만(공항 이동 2일), 4·5·7일은 서울 + 부산 / 서울 + 경주
const PLANS = [
  {slug: '3-days-seoul', days: 3, style: 'food', city: ''},
  {slug: '4-days-seoul-busan', days: 4, style: 'food', city: 'busan'},
  {slug: '5-days-seoul-busan', days: 5, style: 'food', city: 'busan'},
  {slug: '7-days-seoul-busan', days: 7, style: 'food', city: 'busan'},
  {slug: '4-days-seoul-gyeongju', days: 4, style: 'culture', city: 'gyeongju'},
  {slug: '5-days-seoul-gyeongju', days: 5, style: 'culture', city: 'gyeongju'},
  {slug: '7-days-seoul-gyeongju', days: 7, style: 'culture', city: 'gyeongju'},
  // v136: 제주 (외국인 방문율 4위, 9.7%)
  {slug: '4-days-jeju', days: 4, style: 'nature', city: '', air: 'cju'},
  {slug: '5-days-jeju', days: 5, style: 'nature', city: '', air: 'cju'},
  {slug: '5-days-seoul-jeju', days: 5, style: 'nature', city: 'jeju'},
  {slug: '7-days-seoul-jeju', days: 7, style: 'nature', city: 'jeju'},
  {slug: '5-days-busan-jeju', days: 5, style: 'nature', city: 'jeju', air: 'pus'},
  // v249: 경비 페이지가 검색으로 들어오기 시작해 외국어도 늘림(12 → 22) — 서울만 4·5일, 서울+전주·강릉, 부산 도착(부산만·부산+경주)
  {slug: '4-days-seoul-jeonju', days: 4, style: 'culture', city: 'jeonju'},
  {slug: '5-days-seoul-jeonju', days: 5, style: 'culture', city: 'jeonju'},
  {slug: '4-days-seoul-gangneung', days: 4, style: 'sea', city: 'gangneung'},
  {slug: '5-days-seoul-gangneung', days: 5, style: 'sea', city: 'gangneung'},
  {slug: '3-days-busan', days: 3, style: 'sea', city: '', air: 'pus'},
  // v282: 한 도시만(계산기 '한 도시만' 선택과 같은 결과). 부산 단독은 대만 손님, 서울 단독은 첫 방문 검색용
  {slug: '4-days-busan', days: 4, style: 'food', city: 'only', air: 'pus'},
  {slug: '5-days-busan', days: 5, style: 'food', city: 'only', air: 'pus'},
  {slug: '4-days-seoul', days: 4, style: 'food', city: 'only'},
  {slug: '5-days-seoul', days: 5, style: 'food', city: 'only'},
  {slug: '4-days-busan-gyeongju', days: 4, style: 'culture', city: 'gyeongju', air: 'pus'},
  {slug: '5-days-busan-gyeongju', days: 5, style: 'culture', city: 'gyeongju', air: 'pus'},
];
const LANGS = {
  en: {q: 'en', html: 'en', loc: 'en-US', og: 'en_US', brand: 'Hoolzzeok',
    h1: t => `${t}: day-by-day plan and cost`,
    title: (t, c) => `${t} itinerary, about ${c} per person | Hoolzzeok`,
    desc: (t, c, p) => `${t}: ${/^land/.test(p) ? '' : 'arrive at Incheon, '}${p}. About ${c} per person, two sharing a room. Daily stops, meals and trains.`,
    path: {busan: 'then take the KTX to Busan', gyeongju: 'then take the KTX to Gyeongju', jeju: 'then fly to Jeju', cju: 'land at Jeju Airport', pus_jeju: 'land in Busan and fly to Jeju', pus_: 'land at Gimhae Airport and stay in Busan', pus_gyeongju: 'land in Busan, then go to Gyeongju', jeonju: 'then take the KTX to Jeonju', gangneung: 'then take the KTX to Gangneung', '': 'stay in Seoul'},
    intro: 'A ready-made plan for people who don\'t want to plan. No sign-up, no Korean phone number needed.',
    cost: 'Cost per person', costNote: 'Two people sharing a room, at average prices for each area. Motels in Korea are private rooms with their own bathroom. Food is lunch and dinner; breakfast is not included. Entrance fees are for one adult, from the Korea Tourism Organization, the Korea Heritage Service or the sight itself. Flights and shopping are not included. Prices are estimates.',
    level: 'Budget', total: 'Total', b: {budget: 'Budget', standard: 'Standard', comfort: 'Comfort'},
    bNote: {budget: 'Hostel dorm beds, simple meals', standard: 'Motel rooms, everyday restaurants', comfort: 'Hotels, nicer meals'},
    days: 'Day by day (standard budget)', cta: 'Change days, interests or budget',
    more: 'Other plans', all: 'All Korea itineraries', hubT: 'Korea itinerary for 3, 4, 5 or 7 days, with costs | Hoolzzeok', hubD: 'Day-by-day plans for Seoul, Busan, Jeju, Gyeongju, Jeonju and Gangneung with the cost per person. How many days you need and which second city to pick.', hubH: 'Korea itineraries with costs',
    hubP: 'Ready-made plans for Seoul, Busan, Gyeongju, Jeju, Jeonju and Gangneung. Costs are per person, two people sharing a room.',
    q1: (t, c) => `How much does ${t.replace(/^(\d+) days in/, 'a $1-day trip to')} cost?`,
    a1: (c, b, k, d) => `About ${c} per person on a standard budget (two people sharing a room), from ${b} on a budget to ${k} for comfort. Flights are not included; listed entrance fees are. Estimate as of ${d}.`,
    foot: 'Hoolzzeok: Korea trip cost calculator. Prices are estimates and may differ. No commission from links on this page.',
    upd: d => `Updated ${d}. Exchange rate: Seoul Money Brokerage base rate.`},
  ja: {q: 'ja', html: 'ja', loc: 'ja-JP', og: 'ja_JP', brand: 'Hoolzzeok',
    h1: t => `${t}：日ごとの予定と費用`,
    title: (t, c) => `${t}のモデルコースと費用（1人約${c}）| Hoolzzeok`,
    desc: (t, c, p) => `初めての韓国旅行向け${t}。${/空港|釜山に/.test(p) ? '' : '仁川に着いて'}${p}。2人1室で1人約${c}。日ごとの観光地・食事・列車・予約の順番まで。`,
    path: {busan: 'ソウルからKTXで釜山へ', gyeongju: 'ソウルからKTXで慶州へ', jeju: 'ソウルから飛行機で済州へ', cju: '済州空港に到着', pus_jeju: '釜山に着いて済州へ', pus_: '金海空港に着いて釜山に滞在', pus_gyeongju: '釜山に着いて慶州へ', jeonju: 'ソウルからKTXで全州へ', gangneung: 'ソウルからKTXで江陵へ', '': 'ソウルに滞在'},
    intro: '計画が面倒な人のための、そのまま使えるプランです。会員登録なし、韓国の電話番号も不要です。',
    cost: '1人あたりの費用', costNote: '2人1室の場合で、宿は地域の平均料金です。韓国のモーテルはバス・トイレ付きの個室の宿です。食事は昼食と夕食で、朝食は含みません。入場料は大人1人分で、韓国観光公社・国家遺産庁・各施設の案内にもとづきます。航空券・買い物は含みません。金額は目安です。',
    level: '予算', total: '合計', b: {budget: '節約', standard: '標準', comfort: 'ゆったり'},
    bNote: {budget: 'ゲストハウスの相部屋・手軽な食事', standard: 'モーテルの個室・一般の食堂', comfort: 'ホテル・良い食事'},
    days: '日ごとの予定（標準）', cta: '日数・好み・予算を変える',
    more: 'ほかのプラン', all: '韓国モデルコース一覧', hubT: '韓国旅行モデルコース：3・4・5・7日間の費用 | Hoolzzeok', hubD: 'ソウル・釜山・済州・慶州・全州・江陵の日ごとの日程と1人あたりの費用。何日あればいいか、2つ目の都市の選び方もまとめました。', hubH: '韓国旅行モデルコースと費用',
    hubP: 'ソウル・釜山・慶州・済州・全州・江陵のモデルコース。費用は2人1室の1人あたりです。',
    q1: t => `${t}の費用はいくら？`,
    a1: (c, b, k, d) => `標準の予算で1人約${c}（2人1室）。節約なら${b}、ゆったりなら${k}。航空券は含みません（入場料は情報がある所のみ含む）。${d}時点の見積もりです。`,
    foot: 'Hoolzzeok：韓国旅行の費用計算。金額は見積もりで、実際と異なる場合があります。このページのリンクから手数料は受け取っていません。',
    upd: d => `${d}更新。為替：ソウル外国為替仲介の基準レート。`},
  'zh-tw': {q: 'zh-tw', html: 'zh-Hant-TW', loc: 'zh-TW', og: 'zh_TW', brand: 'Hoolzzeok',
    h1: t => `${t}：每日行程與費用`,
    title: (t, c) => `${t}自由行行程與花費（每人約${c}）| Hoolzzeok`,
    desc: (t, c, p) => `第一次去韓國的${t}：${/直接|到釜山|抵達/.test(p) ? '' : '抵達仁川，'}${p}。兩人一間房每人約${c}。每天的景點、餐廳、火車和預訂順序。`,
    path: {busan: '再搭KTX到釜山', gyeongju: '再搭KTX到慶州', jeju: '再飛到濟州', cju: '直接飛到濟州', pus_jeju: '到釜山再飛濟州', pus_: '抵達金海機場，住在釜山', pus_gyeongju: '到釜山再去慶州', jeonju: '再搭KTX到全州', gangneung: '再搭KTX到江陵', '': '住在首爾'},
    intro: '給懶得排行程的人，直接照著走就好。不用註冊，也不需要韓國手機號碼。',
    cost: '每人費用', costNote: '兩人一間房，住宿以當地平均價計算。韓國的汽車旅館是有獨立衛浴的私人房間。餐費為午餐和晚餐，不含早餐。門票以成人1人計算，依據韓國觀光公社、國家遺產廳及各景點的公告價。不含機票和購物。金額為估算。',
    level: '預算', total: '合計', b: {budget: '經濟', standard: '標準', comfort: '舒適'},
    bNote: {budget: '青年旅館床位、簡單餐點', standard: '汽車旅館單間、一般餐廳', comfort: '飯店、更好的餐點'},
    days: '每日行程（標準預算）', cta: '改天數、喜好或預算',
    more: '其他行程', all: '全部韓國行程', hubT: '韓國自由行行程：3、4、5、7天怎麼排、多少錢 | Hoolzzeok', hubD: '首爾、釜山、濟州、慶州、全州、江陵的每日行程與每人花費。要安排幾天、第二座城市選哪裡，一次看。', hubH: '韓國自由行行程與費用',
    hubP: '首爾、釜山、慶州、濟州、全州、江陵的現成行程。費用為兩人一間房的每人金額。',
    q1: t => `${t}要花多少錢？`,
    a1: (c, b, k, d) => `標準預算每人約${c}（兩人一間房）；經濟約${b}，舒適約${k}。不含機票（有資訊的門票已計入）。${d}的估算。`,
    foot: 'Hoolzzeok：韓國旅行費用計算。金額為估算，可能與實際不同。本頁連結不收取佣金。',
    upd: d => `${d}更新。匯率：首爾外匯經紀公司基準匯率（新台幣為約略換算）。`},
};
const BP = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'busan_pass.json'), 'utf8')), KW = v => '₩' + v.toLocaleString('en-US');
/* 부산패스: 부산이 중심인 일정 쪽에만 */
const PASS = {
  en: {h: 'Do you need the Visit Busan Pass?', p: ['Not for this plan as it stands. Most of the stops are free.', `It starts to pay when you add paid sights. Busan X the SKY (${KW(BP.xsky)}) and the Songdo cable car (${KW(BP.songdo)}, round trip) cost ${KW(BP.xsky + BP.songdo)} at the door. The Big 3 pass is ${KW(BP.big3)}, covers both, and leaves one more small sight.`], l: [`Big 3: ${KW(BP.big3)} for 1 large and 2 small sights. Big 5: ${KW(BP.big5)} for 2 large and 3 small.`, `24 hours: ${KW(BP.h24)}. 48 hours: ${KW(BP.h48)}. Each sight once.`, 'For foreign visitors only. The Sky Capsule is not included.'], o: 'Official pass site', c: 'Checked', d: ': '},
  ja: {h: 'Visit Busan Passは必要？', p: ['このプランのままなら不要です。ほとんどの場所が無料です。', `有料の場所を足すと得になります。釜山エックス・ザ・スカイ（${KW(BP.xsky)}）と松島海上ケーブルカー往復（${KW(BP.songdo)}）は、窓口で合計${KW(BP.xsky + BP.songdo)}。BIG3は${KW(BP.big3)}で両方に入れて、小さな施設をもう1か所選べます。`], l: [`BIG3：${KW(BP.big3)}（大きな施設1＋小さな施設2）。BIG5：${KW(BP.big5)}（大2＋小3）。`, `24時間券：${KW(BP.h24)}。48時間券：${KW(BP.h48)}。1施設1回まで。`, '外国人専用です。スカイカプセルは含まれません。'], o: 'パスの公式サイト', c: '確認日', d: '：'},
  'zh-tw': {h: '需要買釜山通行證嗎？', p: ['照這個行程走不需要，大部分景點都免費。', `加上收費景點才划算。釜山X the SKY（${KW(BP.xsky)}）加松島海上纜車來回（${KW(BP.songdo)}），單買共${KW(BP.xsky + BP.songdo)}；BIG3只要${KW(BP.big3)}，兩個都能去，還能再選一個小景點。`], l: [`BIG3：${KW(BP.big3)}，大景點1個＋小景點2個。BIG5：${KW(BP.big5)}，大景點2個＋小景點3個。`, `24小時券：${KW(BP.h24)}。48小時券：${KW(BP.h48)}。每個景點限一次。`, '只限外國旅客購買。不含天空膠囊列車。'], o: '通行證官方網站', c: '查證日期', d: '：'}};
/* v283 사진: 관광공사 공공누리 1유형(guide/photos.json). 맨 위 1~2장(도시별 대표) + 날마다 최대 3장, 같은 사진은 한 번만 */
const PHO = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photos.json'), 'utf8'));
const HERO = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photo_hero.json'), 'utf8'));
const PHT = {en: {c: 'Photos: Korea Tourism Organization (KOGL Type 1). They may show another season.', a: (n, c) => `${n}, ${c}`}, ja: {c: '写真：韓国観光公社（公共ヌリ第1類型）。別の季節の写真の場合があります。', a: (n, c) => `${c} ${n}`}, 'zh-tw': {c: '照片：韓國觀光公社（公共Nuri第1類型）。可能是其他季節拍的。', a: (n, c) => `${c}${n}`}, 'zh-cn': {c: '照片：韩国观光公社（公共Nuri第1类型）。可能是其他季节拍的。', a: (n, c) => `${c}${n}`}};
const pic = (k, alt, sizes, first) => { const h = PHO[k]; return `<img src="/${h.f400}" srcset="/${h.f400} 400w, /${h.f800} 800w" sizes="${sizes}" width="800" height="${h.h800}" alt="${esc(alt)}"${first ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (lg, slug) => `${SITE}/${lg}/korea-itinerary/${slug ? slug + '/' : ''}`;
const HREFL = {en: 'en', ja: 'ja', 'zh-tw': 'zh-Hant-TW'};
// v253: 간체 중국어(zh-cn) — 번체 문구를 OpenCC(tw→cn)로 바꿔 씀. 일정·금액은 사이트 zh(간체·위안화) 화면에서 읽음
{ let CN = null; try { CN = require('opencc-js').Converter({from: 'twp', to: 'cn'}); } catch (e) {}
  if (CN) { const src = LANGS['zh-tw'], conv = (v, k) => k === 'path' ? v : typeof v === 'string' ? CN(v) : typeof v === 'function' ? (...a) => CN(String(v(...a))) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([kk, x]) => [kk, conv(x)])) : v;
    const d = {}; for (const [k, v] of Object.entries(src)) d[k] = conv(v, k);
    Object.assign(d, {bNote: {budget: '青旅床位、简单餐食', standard: '汽车旅馆单间、普通餐厅', comfort: '酒店、更好的餐食'}, q: 'zh', html: 'zh-Hans', loc: 'zh-CN', og: 'zh_CN', upd: x => `${x}更新。汇率：首尔外汇经纪公司基准汇率。`});
    LANGS['zh-cn'] = d; HREFL['zh-cn'] = 'zh-Hans'; PASS['zh-cn'] = conv(PASS['zh-tw']); PASS['zh-cn'].l = PASS['zh-tw'].l.map(CN); PASS['zh-cn'].p = PASS['zh-tw'].p.map(CN); } }

(async () => {
  const b = await chromium.launch();
  const data = {};
  for (const lg of Object.keys(LANGS)) {
    const L = LANGS[lg];
    const ctx = await b.newContext({locale: L.loc, viewport: {width: 390, height: 844}});
    const p = await ctx.newPage();
    await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase/, r => r.fulfill({body: ''}));
    data[lg] = [];
    for (const pl of PLANS) {
      const one = {};
      for (const bud of ['budget', 'standard', 'comfort']) {
        const q = `${pl.days}.${pl.style}.${bud}.${pl.city || ''}${pl.air ? '.' + pl.air : ''}`;
        await p.goto(`file://${SRC}?qt=${q}&lang=${L.q}`); await p.waitForTimeout(700);
        const r = await p.evaluate(() => {
          const hq = window.HZ_QT ? window.HZ_QT() : {days: []};
          const T = s => (document.querySelector(s) || {}).textContent?.trim() || '';
          const days = [...document.querySelectorAll('#qt-body .qt-day')].map(sec => {
            const c = sec.cloneNode(true); const ap = c.querySelector('.qt-apt a'), apt = ap ? {h: ap.getAttribute('href').replace('https://www.hoolzzeok.com', ''), t: ap.textContent.trim()} : null; c.querySelectorAll('details, button, .qt-apt').forEach(x => x.remove());
            return {apt, move: sec.classList.contains('qt-move'), h: c.querySelector('h3').textContent.replace(/\s+/g, ' ').trim(),
              dn: (c.querySelector('.qt-dn') || {}).textContent || '', rest: (() => { const h = c.querySelector('h3').cloneNode(true); const d = h.querySelector('.qt-dn'); if (d) d.remove(); return h.textContent.replace(/\s+/g, ' ').trim(); })(),
              brief: [...c.querySelectorAll('.qt-brief li')].map(li => ({t: (li.querySelector('b') || {}).textContent || '', x: (e => { e.querySelectorAll('b.num, .qt-eat, .qt-kn').forEach(y => y.remove()); return e.textContent.replace(/\s+/g, ' ').trim(); })(li.cloneNode(true)), ko: (li.querySelector('.qt-eat [lang="ko"]') || {}).textContent || '', rom: ((li.querySelector('.qt-eat') || {}).textContent || '').replace((li.querySelector('.qt-eat [lang="ko"]') || {}).textContent || '', '').trim(), kn: (li.querySelector('.qt-kn') || {}).textContent || '', meal: li.classList.contains('meal')})),
              ps: [...c.querySelectorAll(':scope > p')].map(x => { const bb = x.querySelector('b'); const bt = bb ? bb.textContent.trim() : ''; return {b: bt, r: x.textContent.replace(bt, '').replace(/\s+/g, ' ').trim()}; }),
              tips: [...c.querySelectorAll('.qt-tips li')].map(x => x.textContent.trim())};
          });
          const book = [...document.querySelectorAll('#qt-body .qt-book li')].map(li => ({b: (li.querySelector('b') || {}).textContent || '', s: (li.querySelector('small') || {}).textContent || '', a: li.querySelector('a') ? {h: li.querySelector('a').href, t: li.querySelector('a').textContent} : null}));
          days.forEach((d, i) => { d.sp = hq.days[i] || null; });
          return {fn: [...document.querySelectorAll('.qt-sum p.qt-note')].map(e => e.textContent.trim()).filter(Boolean), hq: {base: hq.base, city: hq.city, nm: hq.nm}, title: T('#qt-title'), total: T('.qt-sum > b'), parts: [...document.querySelectorAll('.qt-parts li')].map(li => [li.querySelector('span').textContent, li.querySelector('b').textContent]),
            sumNote: T('.qt-sum .qt-note'), bookH: T('.qt-book h3'), book, bookNote: T('.qt-book .qt-note'), days};
        });
        one[bud] = r;
      }
      // v265: one.standard.days(일정 배열)가 pl.days(날 수)를 덮어써서 '앱에서 열기' 링크가 [object Object]가 됐음 → 날 수는 nd로 따로 둠
      data[lg].push({...pl, ...one.standard, nd: pl.days, totals: {budget: one.budget.total, standard: one.standard.total, comfort: one.comfort.total}, partsB: one.budget.parts, partsC: one.comfort.parts});
    }
    await ctx.close();
  }
  const fxDate = await (async () => { const p = await b.newPage(); await p.goto('file://' + SRC); await p.waitForTimeout(500); const d = await p.evaluate(() => FX.date); await p.close(); return d; })();
  await b.close();

  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260;--soft:#ECEEF8}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Segoe UI","Hiragino Sans","PingFang TC","Noto Sans",system-ui,sans-serif}
header{border-bottom:1px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
figure{margin:0;min-width:0}figure img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;background:var(--soft)}figcaption{font-size:14px;line-height:1.4;color:#5D6672;margin-top:4px}.hero{display:grid;gap:10px;margin:4px 0 20px}.hero.two{grid-template-columns:1fr 1fr}.hero.two img{aspect-ratio:1}.ph{display:grid;grid-template-columns:1fr 1fr;gap:12px 10px;margin:10px 0 12px}.ph figure:only-child,.ph.n3 figure:first-child{grid-column:1/-1}@media(min-width:640px){.hero.two img{aspect-ratio:3/2}.ph.n3{grid-template-columns:repeat(3,1fr)}.ph.n3 figure:first-child{grid-column:auto}}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}
h1{font-size:28px;line-height:1.35;margin:0 0 12px;text-wrap:balance}h2{font-size:21px;margin:36px 0 10px}h3{font-size:18px;margin:22px 0 6px}p{margin:0 0 12px;color:var(--body)}
.wrap{overflow-x:auto;margin:8px 0 14px}table{border-collapse:collapse;width:100%;font-size:16px}th,td{border-bottom:1px solid var(--line);padding:9px 8px;text-align:left}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}th{color:var(--teal)}
.big{font-size:34px;font-weight:800;color:var(--ink);margin:4px 0}.cta{display:inline-block;background:var(--teal);color:#fff!important;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700;margin:10px 0}
.day{border-left:3px solid var(--line);padding:2px 0 2px 14px;margin:18px 0}.day ol{list-style:none;margin:6px 0 8px;padding:0}.day li{margin:3px 0}.day ol li{position:relative;padding-left:56px}.day b.t{position:absolute;left:0;color:var(--teal)}.meal{color:var(--body)}.kn{font-size:14px;color:var(--body);white-space:nowrap}.eat{display:block;font-size:14px;line-height:1.45}.dn{display:inline-block;background:var(--soft);color:var(--teal);border-radius:6px;padding:0 8px;margin-right:4px;font-size:15px}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:6px}.day li,figcaption{overflow-wrap:anywhere}.cards{list-style:none;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.cards li{margin:0}.cards a{display:block;text-decoration:none;color:var(--ink)}.cards img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;background:var(--soft);margin-bottom:6px}.cards b{display:block;font-size:16px;line-height:1.4}.cards span{font-size:15px;color:var(--body);font-variant-numeric:tabular-nums}@media(min-width:640px){.cards{grid-template-columns:repeat(3,minmax(0,1fr))}}.links a,main a{color:var(--teal)}p.links{display:flex;flex-wrap:wrap;gap:8px}p.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-size:16px;font-weight:600;line-height:1.35}small,.note{font-size:14px;color:#5D6672}
.tips{list-style:none;padding:0;font-size:15px}.book li{margin-bottom:10px}
footer{border-top:1px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;
  const alts = slug => Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l, slug)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en', slug)}">`;
  const shell = (L, title, desc, u, slug, body, ld) => `<!doctype html>
<html lang="${L.html}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${u}">${alts(slug)}
<meta property="og:type" content="article"><meta property="og:image" content="${OGI(L.html)}"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="${L.brand}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${u}"><meta property="og:locale" content="${L.og}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}<style>${css}</style></head>
<body><header><a href="/?lang=${L.q}">${L.brand}</a></header><main>${body.replace(/<p class="links">[\s\S]*?<\/p>/g, m => m.replace(/<\/a> · <a/g, '</a><a'))}</main><footer>${esc(L.foot)}</footer></body></html>`;

  const passHtml = P => `<h2>${esc(P.h)}</h2>${P.p.map(t => `<p>${esc(t)}</p>`).join('')}<ul>${P.l.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="links"><a href="${BP.official}" rel="noopener" target="_blank">${esc(P.o)}</a></p><p class="note">${esc(P.c + P.d + BP.asof)}. ${BP.sources.map(([n, u]) => `<a href="${esc(u)}" rel="noopener" target="_blank">${esc(n)}</a>`).join(' · ')}</p>\n`;
  const urls = [];
  for (const [lg, L] of Object.entries(LANGS)) {
    const dir0 = path.join(OUT, lg, 'korea-itinerary');
    fs.rmSync(dir0, {recursive: true, force: true}); fs.mkdirSync(dir0, {recursive: true});
    for (const x of data[lg]) {
      const u = url(lg, x.slug), t = x.title, c = x.totals.standard;
      const title = L.title(t, c), desc = L.desc(t, c, L.path[x.air === 'cju' ? 'cju' : x.air === 'pus' ? 'pus_' + (x.city === 'only' ? '' : x.city || '') : x.city === 'only' ? '' : x.city]);
      const costRows = ['budget', 'standard', 'comfort'].map(k => `<tr><td>${esc(L.b[k])}</td><td>${esc(L.bNote[k])}</td><td class="n"><b>${esc(x.totals[k])}</b></td></tr>`).join('');
      const parts = x.parts.map(([a, v]) => `<li>${esc(a)}: ${esc(v)}</li>`).join('');
      const book = `<h2>${esc(x.bookH)}</h2><ol class="book">${x.book.map(k => `<li><b>${esc(k.b)}</b><br><small>${esc(k.s)}</small>${k.a ? ` <a href="${esc(k.a.h)}" rel="noopener" target="_blank">${esc(k.a.t)}</a>` : ''}</li>`).join('')}</ol><p class="note">${esc(x.bookNote)}</p>`;
      const P = PHT[lg], used = new Set(), cs = [x.hq.base, x.hq.city].filter(k => k && HERO[k]);
      const heroK = cs.map(k => HERO[k].k); heroK.forEach(k => used.add(k));
      const hero = cs.length ? `<div class="hero${cs.length > 1 ? ' two' : ''}">${cs.map((k, i) => { const nm = HERO[k].nm[lg], c = x.hq.nm[k]; return `<figure>${pic(HERO[k].k, P.a(nm, c), cs.length > 1 ? '(max-width:760px) 50vw, 375px' : '(max-width:760px) 100vw, 728px', i === 0)}<figcaption>${esc(P.a(nm, c))}</figcaption></figure>`; }).join('')}</div>` : '';
      const phs = d => { if (!d.sp) return ''; const c = x.hq.nm[d.sp.pid] || ''; const pk = d.sp.s.filter(([ko]) => PHO[`${d.sp.pid}|${ko}`] && !used.has(`${d.sp.pid}|${ko}`)).slice(0, 3); pk.forEach(([ko]) => used.add(`${d.sp.pid}|${ko}`));
        return pk.length ? `<div class="ph${pk.length === 3 ? ' n3' : ''}">${pk.map(([ko, nm]) => `<figure>${pic(`${d.sp.pid}|${ko}`, c ? P.a(nm, c) : nm, '(max-width:639px) 46vw, 240px')}<figcaption>${esc(nm)}</figcaption></figure>`).join('')}</div>` : ''; };
      const days = x.days.map(d => `<section class="day"><h3>${d.dn ? `<span class="dn">${esc(d.dn)}</span> ` : ''}${esc(d.dn ? d.rest : d.h)}</h3>${phs(d)}${d.brief.length ? `<ol>${d.brief.map(s => `<li${s.meal ? ' class="meal"' : ''}><b class="t">${esc(s.t)}</b> ${esc(s.x)}${s.kn ? ` <small class="kn" lang="ko">${esc(s.kn)}</small>` : ''}${s.ko ? `<small class="eat"><span lang="ko">${esc(s.ko)}</span>${s.rom ? ' ' + esc(s.rom) : ''}</small>` : ''}</li>`).join('')}</ol>` : ''}${d.ps.map(s => `<p>${s.b ? `<b>${esc(s.b)}</b><br>` : ''}${esc(s.r)}</p>`).join('')}${d.apt ? `<p><a href="${esc(d.apt.h)}">${esc(d.apt.t)}</a></p>` : ''}${d.tips.length ? `<ul class="tips">${d.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}</section>`).join('');
      const qt = `/?qt=${x.nd}.${x.style}.standard.${x.city || ''}${x.air ? '.' + x.air : ''}&amp;lang=${L.q}`;
      const others = data[lg].filter(y => y.slug !== x.slug).map(y => `<a href="/${lg}/korea-itinerary/${y.slug}/">${esc(y.title)}</a>`).join(' · ');
      const faq = [[L.q1(t), L.a1(c, x.totals.budget, x.totals.comfort, fxDate)]];
      const ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))},
        {'@type': 'WebPage', name: L.h1(t), url: u, ...(heroK.length ? {primaryImageOfPage: {'@type': 'ImageObject', contentUrl: `${SITE}/${PHO[heroK[0]].f800}`, creditText: 'Korea Tourism Organization', creator: {'@type': 'Organization', name: 'Korea Tourism Organization'}, copyrightNotice: 'Korea Tourism Organization, KOGL Type 1', license: 'https://www.kogl.or.kr/info/licenseType1.do'}} : {}), dateModified: today, inLanguage: L.html, isPartOf: {'@type': 'WebSite', name: L.brand, url: SITE + '/'}}]};
      const body = `<h1>${esc(L.h1(t))}</h1>
<p>${esc(L.intro)}</p>
${hero}<h2>${esc(L.cost)}</h2>
<p class="big">${esc(c)}</p><ul>${parts}</ul>
<div class="wrap"><table><thead><tr><th>${esc(L.level)}</th><th></th><th class="n">${esc(L.total)}</th></tr></thead><tbody>${costRows}</tbody></table></div>
<p class="note">${esc(L.costNote)}</p>${(x.fn || []).length ? `<ul>${x.fn.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
<p><a class="cta" href="${qt}">${esc(L.cta)}</a></p>
${book}
<h2>${esc(L.days)}</h2>${days}${used.size ? `<p class="note">${esc(P.c)}</p>` : ''}
${x.air === 'pus' && x.city !== 'jeju' ? passHtml(PASS[lg]) : ''}<h2>${esc(faq[0][0])}</h2><p>${esc(faq[0][1])}</p>
<p><a class="cta" href="${qt}">${esc(L.cta)}</a></p>
<h2>${esc(L.more)}</h2><p class="links">${others}</p><p class="links"><a href="/${lg}/korea-itinerary/">${esc(L.all)}</a> · <a href="/${lg}/korea-transport/">${esc(({en: "Train & bus fares between cities", ja: "都市間の列車・バス料金", "zh-tw": "城市間火車・巴士票價", "zh-cn": "城市间火车・巴士票价"})[lg])}</a> · <a href="/${lg}/korea-travel-cost/">${esc(({en: "How much a day in Korea costs", ja: "韓国旅行は1日いくら？", "zh-tw": "韓國旅行一天要花多少？", "zh-cn": "韩国旅行一天要花多少？"})[lg])}</a></p>
<p class="note">${esc(L.upd(today))}</p>`;
      fs.mkdirSync(path.join(dir0, x.slug), {recursive: true});
      fs.writeFileSync(path.join(dir0, x.slug, 'index.html'), shell(L, title, desc, u, x.slug, body, ld));
      urls.push(u);
    }
    const nth = {}, hubK = y => { const c = y.hq.city || y.hq.base, P = (HERO[c] || {}).pool; if (!P) return null; nth[c] = (nth[c] ?? -1) + 1; return P[nth[c] % P.length]; };   // 모음 쪽: 같은 도시라도 다른 사진
    const hub = `<h1>${esc(L.hubH)}</h1><p>${esc(L.hubP)}</p><ul class="cards">${data[lg].map((y, i) => { const k = hubK(y); return `<li><a href="/${lg}/korea-itinerary/${y.slug}/">${k ? pic(k, '', '(max-width:639px) 46vw, 240px', i < 2).replace(' fetchpriority="high"', '') : ''}<b>${esc(y.title)}</b><span>${esc(y.totals.standard)}</span></a></li>`; }).join('')}</ul><p class="note">${esc(PHT[lg].c)}</p><p class="links"><a href="/${lg}/korea-transport/">${esc(({en: 'Train & bus fares between cities', ja: '都市間の列車・バス料金', 'zh-tw': '城市間火車・巴士票價', 'zh-cn': '城市间火车・巴士票价'})[lg])}</a> · <a href="/${lg}/korea-travel-cost/">${esc(({en: 'How much a day in Korea costs', ja: '韓国旅行は1日いくら？', 'zh-tw': '韓國旅行一天要花多少？', 'zh-cn': '韩国旅行一天要花多少？'})[lg])}</a></p><p><a class="cta" href="/?lang=${L.q}">${esc(L.cta)}</a></p>`;
    fs.writeFileSync(path.join(dir0, 'index.html'), shell(L, L.hubT, L.hubD || L.hubP, url(lg, ''), '', hub, null));
    urls.push(url(lg, ''));
  }
  // 사이트맵에 덧붙임
  const sm = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(sm, 'utf8');
  s = s.replace(/<url><loc>[^<]*\/korea-itinerary\/[^<]*<\/loc>[^\n]*\n/g, '');
  s = s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>');
  fs.writeFileSync(sm, s);
  console.log('trip pages', urls.length);
})();
