/* v287 벚꽃 안내. 한국어 /beotkkot/, 외국어 /{en,ja,zh-tw,zh-cn}/korea-cherry-blossom/
   사용: node build_blossom.js [사이트 폴더]   (build_seollal.js 뒤, build_og_trip.js·build_nav.py 앞)
   - 사실은 guide/blossom_facts.json. 서울은 기상청 12년 기록(개화·만발)을 그림으로, '몇 해 가운데 몇 해'는 기록에서 직접 셈(손으로 적지 않음)
   - 2027년 예보·축제 날짜는 발표 전. facts.forecast / facts.festival.y2027 을 채우면 글이 바뀜. 4월 30일이 지나면 '끝났어요'로 바뀌고 링크도 빠짐
   - 금액은 계산기(4월, 날짜 넣은 1박 2일, 2명)와 같은 값 */
const fs = require('fs'), path = require('path'), {chromium} = require('playwright');
const {ORG, orgBox, oattr} = require('./guide/kit.js');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com', SITE = 'https://www.hoolzzeok.com', SRC = '/home/claude/hoolzzeok_site/index.html';
const J = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')), F = J('guide/blossom_facts.json'), FX = J('fx/fx.json'), PHO = J('guide/photos.json');
const TODAY = process.env.HZ_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), OVER = TODAY > F.to, FC = F.forecast, FE = F.festival;
const HREFL = {en: 'en', ja: 'ja', 'zh-tw': 'zh-Hant-TW', 'zh-cn': 'zh-Hans'}, LQ = lg => lg === 'zh-cn' ? 'zh' : lg, SLUG = 'korea-cherry-blossom';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), won = n => `₩${n.toLocaleString('en-US')}`;
const M = d => +d.slice(-5, -3), DD = d => +d.slice(-2), EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], cj = d => `${M(d)}月${DD(d)}日`;
const MD = {en: d => `${DD(d)} ${EN[M(d) - 1]}`, ja: cj, 'zh-tw': cj, 'zh-cn': cj, ko: d => `${M(d)}월 ${DD(d)}일`}, FULL = {en: d => `${MD.en(d)} ${d.slice(0, 4)}`, ja: d => `${d.slice(0, 4)}年${cj(d)}`, 'zh-tw': d => `${d.slice(0, 4)}年${cj(d)}`, 'zh-cn': d => `${d.slice(0, 4)}年${cj(d)}`, ko: d => `${d.slice(0, 4)}년 ${MD.ko(d)}`};
const cv = (lg, v) => ({en: () => `$${Math.round(v / FX.usd)}`, ja: () => `${(Math.round(v / FX.jpy100 * 10) * 10).toLocaleString('en-US')}円`, 'zh-tw': () => `NT$${Math.round(v / FX.twd).toLocaleString('en-US')}`, 'zh-cn': () => `${Math.round(v / FX.cny).toLocaleString('en-US')}元`})[lg]();
const man = n => { const m = Math.floor(n / 10000), c = Math.round(n % 10000 / 1000); return c === 10 ? `${m + 1}만 원` : m && c ? `${m}만 ${c}천 원` : m ? `${m}만 원` : `${c}천 원`; };
/* 1박 2일 날짜: 3–4 April / 4月3〜4日 */
const span1 = (lg, a) => { const z = new Date(Date.parse(a) + 864e5).toISOString().slice(0, 10), same = M(a) === M(z); return lg === 'en' ? (same ? `${DD(a)}–${MD.en(z)}` : `${MD.en(a)} – ${MD.en(z)}`) : lg === 'ja' ? (same ? `${M(a)}月${DD(a)}〜${DD(z)}日` : `${cj(a)}〜${cj(z)}`) : (same ? `${M(a)}月${DD(a)}日～${DD(z)}日` : `${cj(a)}～${cj(z)}`); };
/* 기록에서 센 것 */
const Y = Object.entries(F.seoul), firsts = Y.map(([, v]) => v[0]).sort(), fulls = Y.filter(([, v]) => v[1]).map(([, v]) => v[1]), S = {n: Y.length, y0: Y[0][0], y1: Y[Y.length - 1][0], lo: firsts[0], hi: firsts[firsts.length - 1], nf: fulls.length, in10: fulls.filter(d => d >= '04-01' && d <= '04-10').length, by1: firsts.filter(d => d <= '04-01').length, avg: F.seoul_avg[0]};
if (S.hi >= S.avg) throw new Error('"평년보다 늦게 핀 해가 없다"는 글이 기록과 다름');
const last = Y[Y.length - 1];

(async () => {
  const KOD = [['changwon', '진해(창원)', '2027-04-03'], ['gyeongju', '경주', '2027-04-03'], ['busan', '부산', '2027-04-03'], ['daegu', '대구', '2027-04-03'], ['hadong', '하동', '2027-04-03'], ['jeju', '제주', '2027-03-27'], ['gangneung', '강릉', '2027-04-10'], ['jecheon', '제천', '2027-04-10'], ['gumi', '구미', '2027-04-17']];
  const FOR = ['jeju', 'busan', 'changwon', 'gyeongju', 'daegu', 'gangneung'];
  const b = await chromium.launch(), p = await b.newPage({locale: 'ko-KR'}); await p.goto('file://' + SRC); await p.waitForTimeout(1200);
  const D = await p.evaluate(({A, B, OR}) => { const by = x => PLACES.find(q => q.id === x), o = by('seoul'), keep = [TRIP_GO, TRAVEL_MONTH], r = {ko: {}, f: {}};
    const c = (id, go, f) => { TRIP_GO = go; TRAVEL_MONTH = +go.slice(5, 7) - 1; const d = by(id); return HZ_CALC(f ? by(f) : o, d, 1, d.island ? 'flight' : 'transit', 'standard').total; };
    for (const [id, , go] of A) r.ko[id] = OR.map(f => f === id ? null : c(id, go, f)); for (const [id, go] of B) r.f[id] = c(id, go); [TRIP_GO, TRAVEL_MONTH] = keep; r.t = Object.fromEntries(['seoul', 'busan'].map(k => [k, [CLIMATE.st[k].t[2], CLIMATE.st[k].t[3]]])); r.ktx = TRAIN.r['seoul-busan'].min; return r; }, {A: KOD, B: FOR.map(id => [id, F.cities[id].go]), OR: ORG.map(x => x[0])});
  await b.close();

  /* 서울 12년 그림: 막대 = 첫 꽃(개화)부터 활짝 핀 날(만발)까지 */
  const chart = (lg, X) => { const day = d => (M(d) - 3) * 31 + DD(d), x0 = 42, x1 = 262, a = day('03-22'), z = day('04-14'), x = d => +(x0 + (day(d) - a) / (z - a) * (x1 - x0)).toFixed(1), top = 46, h = 25, sh = d => lg === 'en' ? `${DD(d)} ${EN[M(d) - 1].slice(0, 3)}` : `${M(d)}/${DD(d)}`;
    const rg = v => !v[1] ? sh(v[0]) : lg === 'en' && M(v[0]) === M(v[1]) ? `${DD(v[0])}–${sh(v[1])}` : `${sh(v[0])}–${sh(v[1])}`, H = top + Y.length * h + 8;
    return `<figure class="ch"><svg viewBox="0 0 358 ${H}" role="img" aria-label="${esc(X.alt)}">${['03-25', '04-01', '04-08'].map(d => `<line x1="${x(d)}" y1="36" x2="${x(d)}" y2="${H - 4}" class="${d === S.avg ? 'av' : 'gr'}"/><text x="${x(d)}" y="30" text-anchor="middle" class="tk">${sh(d)}</text>`).join('')}<text x="${x(S.avg)}" y="13" text-anchor="middle" class="avt">${esc(X.avg)}</text>${Y.map(([y, v], i) => { const cy = top + i * h + 9; return `<text x="0" y="${cy + 5}" class="yr">${y}</text>${v[1] ? `<rect x="${x(v[0])}" y="${cy - 5}" width="${(x(v[1]) - x(v[0])).toFixed(1)}" height="10" class="br"/><circle cx="${x(v[1])}" cy="${cy}" r="6" class="fu"/>` : ''}<circle cx="${x(v[0])}" cy="${cy}" r="5" class="fi"/><text x="358" y="${cy + 5}" text-anchor="end" class="dt">${rg(v)}</text>`; }).join('')}</svg><figcaption><span class="lg"><i class="a"></i>${esc(X.first)}</span><span class="lg"><i class="b"></i>${esc(X.full)}</span><span>${esc(X.def)}</span></figcaption></figure>`; };

  const T = {
  en: {t: 'Korea cherry blossom 2027: 12 years of Seoul bloom dates | Hoolzzeok', h: 'Cherry blossom in Korea 2027: when to come and where to go',
    d: `Seoul has bloomed before the official ${MD.en(S.avg)} date every year since ${S.y0}. See the ${S.n}-year chart, where to go each week, and trip costs per person.`,
    l: 'Cherry trees in the south start to bloom in the last days of March, and Seoul follows a week or more later. For the best odds, start in Busan around 30 March and finish in Seoul in the first week of April.',
    k: [['Busan and Jinhae', 'From 28 March', 'usual first bloom'], ['Seoul', '1–10 April', `full bloom in ${S.in10} of ${S.nf} years`], ['2027 forecast', FC ? 'Out now' : 'Late February', FC ? `published ${MD.en(FC.date)}` : 'not published yet'], ['If you come later', 'Mid to late April', 'double cherry blossoms in Gyeongju']],
    ch: `Seoul: ${S.n} years of real dates`, cp: `The official average for Seoul is ${MD.en(S.avg)}, and many guides quote it. But the trees have opened before that date in every year since ${S.y0}. In ${last[0]} the first flowers opened on ${MD.en(last[1][0])}.`, cp2: `The day of full bloom fell between 1 and 10 April in ${S.in10} of the ${S.nf} years from ${S.y0} to ${Y[S.nf - 1][0]}. In the other ${S.nf - S.in10} it came on 29 and 30 March.`,
    cx: {alt: `Chart of first bloom and full bloom dates in Seoul, ${S.y0} to ${S.y1}`, avg: 'official average', first: 'First bloom', full: 'Full bloom', def: 'Full bloom means at least 80% of the flowers on a tree are open.'},
    wh: 'Which week are you coming?', w: [['22–28 March', 'Jeju first, then Busan at the end of the week.'], ['29 March – 4 April', `Busan, Jinhae, Gyeongju and Daegu. Seoul’s trees had already started to bloom by 1 April in ${S.by1} of ${S.n} years.`], ['5–11 April', 'Seoul and Gangneung. In the south, petals are falling.'], ['12–18 April', 'Chuncheon and other cooler places. In central Seoul most trees are past their best.'], ['19–25 April', 'Double cherry blossoms at Bulguksa Temple in Gyeongju. In 2026 they were at their best around 18 April.']],
    oh: 'City by city', on: 'Dates are the usual first bloom. Full bloom usually follows within a week. Costs are per person for two people sharing: transport from Seoul, a room, meals and entry fees.', us: 'Usually', y25: '2025:', fc: '2027 forecast', cost: (w, c, d) => `${d}: ${w} (${c})`, plan: 'See this trip',
    n: {jeju: ['Jeju (Seogwipo)', 'These dates are for Seogwipo in the south. In Jeju City, go to Jeonnong-ro.'], busan: ['Busan', 'Dalmaji-gil above Haeundae Beach, and the Oncheoncheon stream.'], changwon: ['Jinhae (Changwon)', 'Yeojwacheon stream and Gyeonghwa Station. Korea’s biggest blossom festival is here.'], gyeongju: ['Gyeongju', 'Bomun Lake and Bulguksa Temple.'], daegu: ['Daegu', 'Palgongsan, on the edge of the city.'], gangneung: ['Gangneung', 'Around Gyeongpo Lake, close to the beach.'], seoul: ['Seoul', 'Yeouido by the Han River, and Seokchon Lake.']}, seoulL: 'What a day in Seoul costs',
    jh: 'Jinhae Gunhangje festival', j: [FE.y2027 ? `In 2027 it runs from ${MD.en(FE.y2027[0])} to ${MD.en(FE.y2027[1])}.` : `The 2027 dates are not announced yet. In 2026 it ran from ${MD.en(FE.y2026[0])} to ${MD.en(FE.y2026[1])}, and in 2025 from ${MD.en(FE.y2025[0])} to ${MD.en(FE.y2025[1])}.`, 'Jinhae has no KTX station. Take the KTX to Changwonjungang, then a local bus.', 'From Busan, intercity buses take 1 to 2 hours, depending on the terminal and traffic.', 'Rooms in Jinhae sell out early. It is easier to stay in Busan or Changwon.'],
    qh: 'Good to know', q: [`March is still cold: the average is ${D.t.seoul[0]}°C in Seoul and ${D.t.busan[0]}°C in Busan. April is ${D.t.seoul[1]}°C and ${D.t.busan[1]}°C. Bring a jacket.`, 'Rain and wind can end the blossoms within days, so keep one free day.', 'If you book before the forecast, choose rooms you can cancel.'],
    f: [['When will cherry blossoms bloom in Seoul in 2027?', `${FC ? `The forecast is ${MD.en(FC.cities.seoul || S.avg)}.` : 'There is no official 2027 forecast yet.'} From ${S.y0} to ${S.y1} the first flowers opened between ${MD.en(S.lo)} and ${MD.en(S.hi)}. Full bloom usually came between 1 and 10 April.`], ['Should I visit Busan or Seoul first?', 'Busan first. Blossoms open there a week or more before Seoul, so you can follow them north by KTX.'], ['Is mid-April too late for cherry blossoms in Korea?', 'For regular cherry trees in Seoul and Busan, usually yes. Double cherry trees open later: Bulguksa Temple in Gyeongju is best from mid-April.']], fh: 'Questions people ask',
    src: 'Sources', note: `Checked on ${FULL.en(F.asof)}. We update this page when the 2027 forecast and festival dates come out. Exchange rate: ${FX.date}.`, over: 'The 2027 season is over. These dates still help you plan for next spring.', cta: 'Plan my trip: 3 questions', rel: 'More for your trip', r: [['best-time-to-visit-korea/', 'Best time to visit Korea'], ['korea-itinerary/7-days-seoul-busan/', '7 days: Seoul and Busan'], ['day-trips-from-busan/', 'Day trips from Busan'], ['korea-travel-cost/', 'Daily costs by city'], ['korea-travel-essentials/', 'Before you fly']],
    foot: 'Hoolzzeok: Korea trip cost calculator. Prices are estimates. This page has no ads and no affiliate links.', home: 'Cherry blossom 2027: dates by city', cap: ['Double cherry trees at Geumosan, Gumi', 'Icheon Ceramics Village'], cr: 'Photos: Korea Tourism Organization (KOGL Type 1).'},
  ja: {t: '韓国の桜2027：ソウル12年の開花記録と都市別の見ごろ | Hoolzzeok', h: '韓国の桜2027：いつ、どこへ行く？',
    d: `ソウルの桜は${S.y0}年から毎年、平年の${MD.ja(S.avg)}より早く咲いています。${S.n}年分の開花・満開日の図、週ごとの行き先、釜山・鎮海・慶州・済州の旅費の目安。`,
    l: '南の地方は3月の終わりに咲き始め、ソウルは1週間以上あとです。見られる可能性がいちばん高いのは、3月30日ごろに釜山へ入り、4月の第1週にソウルで締めくくる回り方です。',
    k: [['釜山・鎮海', '3月28日ごろから', '平年の開花'], ['ソウル', '4月1〜10日', `${S.nf}年のうち${S.in10}年はこの期間に満開`], ['2027年の開花予想', FC ? '発表済み' : '2月下旬', FC ? `${MD.ja(FC.date)}発表` : 'まだ発表前'], ['もっと遅い旅行なら', '4月中旬〜下旬', '慶州の八重桜']],
    ch: `ソウル：${S.n}年分の実際の日付`, cp: `ソウルの平年の開花日は${MD.ja(S.avg)}で、多くの案内がこの日付を使っています。でも${S.y0}年からは毎年、それより早く咲きました。${last[0]}年の開花は${MD.ja(last[1][0])}です。`, cp2: `${S.y0}〜${Y[S.nf - 1][0]}年の${S.nf}年のうち${S.in10}年は、4月1〜10日に満開になりました。残りの${S.nf - S.in10}年は3月29日と30日です。`,
    cx: {alt: `ソウルの桜の開花日と満開日（${S.y0}〜${S.y1}年）`, avg: '平年', first: '開花', full: '満開', def: '満開は、1本の木の花が80％以上咲いた日です。'},
    wh: 'どの週に行きますか？', w: [['3月22〜28日', 'まず済州、週の終わりごろに釜山。'], ['3月29日〜4月4日', `釜山、鎮海、慶州、大邱。ソウルも${S.n}年のうち${S.by1}年は、4月1日までに咲き始めました。`], ['4月5〜11日', 'ソウルと江陵。南の地方は散り始めます。'], ['4月12〜18日', '春川など涼しい地方。ソウルの中心部は見ごろを過ぎた木が多くなります。'], ['4月19〜25日', '慶州・仏国寺の八重桜。2026年は4月18日ごろが見ごろでした。']],
    oh: '都市別の見ごろ', on: '日付は平年の開花日です。満開はたいてい1週間以内です。旅費は2人で1部屋に泊まるときの1人分で、ソウルからの交通費、宿泊、食事、入場料を含みます。', us: '平年', y25: '2025年：', fc: '2027年の予想', cost: (w, c, d) => `${d}：${w}（${c}）`, plan: 'この旅行を見る',
    n: {jeju: ['済州（西帰浦）', '日付は南部の西帰浦のものです。済州市なら典農路へ。'], busan: ['釜山', '海雲台の丘の道タルマジギルと、温泉川（オンチョンチョン）沿い。'], changwon: ['鎮海（昌原）', '余佐川と慶和駅。韓国でいちばん大きい桜祭りの会場です。'], gyeongju: ['慶州', '普門湖と仏国寺。'], daegu: ['大邱', '市の外れにある八公山。'], gangneung: ['江陵', '海に近い鏡浦湖のまわり。'], seoul: ['ソウル', '漢江沿いの汝矣島と、石村湖。']}, seoulL: 'ソウルの1日の費用',
    jh: '鎮海軍港祭', j: [FE.y2027 ? `2027年は${MD.ja(FE.y2027[0])}から${MD.ja(FE.y2027[1])}までです。` : `2027年の日程はまだ発表されていません。2026年は${MD.ja(FE.y2026[0])}〜${MD.ja(FE.y2026[1])}、2025年は${MD.ja(FE.y2025[0])}〜${MD.ja(FE.y2025[1])}でした。`, '鎮海にKTXの駅はありません。昌原中央駅までKTXで行き、市内バスに乗ります。', '釜山からは市外バスで1〜2時間です。ターミナルと道路の混み具合で変わります。', '鎮海の宿は早く埋まるので、釜山か昌原に泊まるほうが楽です。'],
    qh: '知っておくと便利', q: [`3月はまだ寒く、平均気温はソウル${D.t.seoul[0]}℃、釜山${D.t.busan[0]}℃です。4月はソウル${D.t.seoul[1]}℃、釜山${D.t.busan[1]}℃。上着を持って行きましょう。`, '雨や風で数日で散ることがあります。予定のない日を1日残しておくと安心です。', '予想が出る前に予約するなら、キャンセルできる宿を選びましょう。'],
    f: [['2027年、ソウルの桜はいつ咲きますか？', `${FC ? `予想は${MD.ja(FC.cities.seoul || S.avg)}です。` : '2027年の予想はまだ出ていません。'}${S.y0}〜${S.y1}年の開花日は${MD.ja(S.lo)}から${MD.ja(S.hi)}の間でした。満開は4月1〜10日が多いです。`], ['釜山とソウル、どちらを先に回るのがいいですか？', '釜山が先です。ソウルより1週間以上早く咲くので、KTXで北へ追いかけられます。'], ['4月中旬でも韓国の桜は見られますか？', 'ソウルや釜山のふつうの桜は、たいてい終わっています。八重桜はもっと遅く、慶州の仏国寺は4月中旬からが見ごろです。']], fh: 'よくある質問',
    src: '出典', note: `${FULL.ja(F.asof)}に確認。2027年の開花予想と祭りの日程が出たら、このページを更新します。為替は${FX.date}の基準レートです。`, over: '2027年の桜は終わりました。来年の計画にも使える記録です。', cta: '3つの質問で旅行を計画', rel: '旅行に役立つページ', r: [['best-time-to-visit-korea/', '韓国旅行のベストシーズン'], ['korea-itinerary/7-days-seoul-busan/', 'ソウルと釜山 7日間'], ['day-trips-from-busan/', '釜山から日帰り旅行'], ['korea-travel-cost/', '都市別の1日の費用'], ['korea-travel-essentials/', '出発前の準備']],
    foot: 'Hoolzzeok：韓国旅行の費用計算サイト。金額は目安です。このページに広告はなく、リンクから手数料も受け取っていません。', home: '韓国の桜2027：都市別の見ごろ', cap: ['亀尾 金烏山の八重桜', '利川陶芸村の桜'], cr: '写真：韓国観光公社（公共ヌリ第1類型）'},
  'zh-tw': {t: '2027韓國櫻花：首爾12年花期紀錄，釜山、鎮海花期與旅費 | Hoolzzeok', h: '2027韓國櫻花：什麼時候去、去哪裡看？',
    d: `首爾從${S.y0}年起，每年都比官方平均的${cj(S.avg)}早開。${S.n}年的開花日和盛開日一張圖看懂，再看每週去哪裡，還有釜山、鎮海、慶州、濟州的每人旅費估算。`,
    l: '南部在3月底開花，首爾要再晚一週以上。想看到櫻花，機會最大的走法是3月30日前後先到釜山，4月第一週再到首爾。',
    k: [['釜山、鎮海', '3月28日起', '歷年平均開花日'], ['首爾', '4月1日～10日', `${S.nf}年中有${S.in10}年在這段期間盛開`], ['2027年花期預測', FC ? '已公布' : '2月下旬', FC ? `${cj(FC.date)}公布` : '還沒公布'], ['晚一點才去', '4月中下旬', '慶州的八重櫻']],
    ch: `首爾：${S.n}年的真實日期`, cp: `首爾的官方平均開花日是${cj(S.avg)}，很多攻略都寫這一天。但從${S.y0}年起，每年都比這天早開。${last[0]}年是${cj(last[1][0])}開花。`, cp2: `${S.y0}到${Y[S.nf - 1][0]}年這${S.nf}年中，有${S.in10}年在4月1日到10日之間盛開。另外${S.nf - S.in10}年是3月29日和30日。`,
    cx: {alt: `首爾櫻花開花日與盛開日（${S.y0}～${S.y1}年）`, avg: '官方平均', first: '開花', full: '盛開', def: '盛開是指一棵樹有80%以上的花開了。'},
    wh: '你哪一週去？', w: [['3/22～3/28', '先去濟州，週末再到釜山。'], ['3/29～4/4', `釜山、鎮海、慶州、大邱。首爾在${S.n}年中有${S.by1}年，4月1日（含當天）以前就開花了。`], ['4/5～4/11', '首爾和江陵。南部開始落花。'], ['4/12～4/18', '春川等比較涼的地方。首爾市中心大多已過最佳時間。'], ['4/19～4/25', '慶州佛國寺的八重櫻。2026年大約在4月18日最美。']],
    oh: '各城市花期', on: '日期是歷年平均開花日，通常一週內就會盛開。旅費是兩人同住一間房時每人的金額，包含從首爾出發的交通、住宿、餐費和門票。', us: '平均', y25: '2025年：', fc: '2027年預測', cost: (w, c, d) => `${d}：${w}（${c}）`, plan: '看這趟旅行',
    n: {jeju: ['濟州（西歸浦）', '日期是南部西歸浦的紀錄。在濟州市可以去典農路。'], busan: ['釜山', '海雲台的迎月路，還有溫泉川。'], changwon: ['鎮海（昌原）', '余佐川和慶和站。韓國最大的櫻花慶典在這裡。'], gyeongju: ['慶州', '普門湖和佛國寺。'], daegu: ['大邱', '市區邊緣的八公山。'], gangneung: ['江陵', '靠近海邊的鏡浦湖周邊。'], seoul: ['首爾', '漢江旁的汝矣島，還有石村湖。']}, seoulL: '首爾一天花多少',
    jh: '鎮海軍港節', j: [FE.y2027 ? `2027年是${cj(FE.y2027[0])}到${cj(FE.y2027[1])}。` : `2027年的日期還沒公布。2026年是${cj(FE.y2026[0])}到${cj(FE.y2026[1])}，2025年是${cj(FE.y2025[0])}到${cj(FE.y2025[1])}。`, '鎮海沒有KTX車站。先搭KTX到昌原中央站，再轉市區公車。', '從釜山搭市外巴士要1到2小時，要看在哪個客運站搭車，還有路況。', '鎮海的房間很快就滿，住在釜山或昌原比較容易。'],
    qh: '出發前先知道', q: [`3月還很冷，平均氣溫首爾${D.t.seoul[0]}℃、釜山${D.t.busan[0]}℃。4月首爾${D.t.seoul[1]}℃、釜山${D.t.busan[1]}℃。請帶外套。`, '下雨或颳風，櫻花幾天就會落光，最好留一天彈性時間。', '預測公布前就要訂房的話，請選可以取消的房間。'],
    f: [['2027年首爾櫻花什麼時候開？', `${FC ? `預測是${cj(FC.cities.seoul || S.avg)}。` : '2027年的預測還沒公布。'}${S.y0}到${S.y1}年的開花日都在${cj(S.lo)}到${cj(S.hi)}之間，盛開大多在4月1日到10日。`], ['先去釜山還是先去首爾？', '先去釜山。釜山比首爾早開一週以上，可以搭KTX一路往北追櫻花。'], ['4月中旬去還看得到櫻花嗎？', '首爾和釜山的一般櫻花大多已經結束。八重櫻比較晚開，慶州佛國寺從4月中旬開始最美。']], fh: '常見問題',
    src: '資料來源', note: `${FULL['zh-tw'](F.asof)}查證。2027年的花期預測和慶典日期公布後，我們會更新這一頁。匯率為${FX.date}。`, over: '2027年的櫻花季已經結束。這些紀錄也可以拿來規劃明年春天。', cta: '回答3個問題，規劃旅行', rel: '其他實用資訊', r: [['best-time-to-visit-korea/', '韓國幾月去最好'], ['korea-itinerary/7-days-seoul-busan/', '首爾＋釜山7天行程'], ['day-trips-from-busan/', '釜山近郊一日遊'], ['korea-travel-cost/', '各城市一天花費'], ['korea-travel-essentials/', '出發前要準備的事']],
    foot: 'Hoolzzeok：韓國旅行花費計算。金額為估算。這一頁沒有廣告，也沒有收佣金的連結。', home: '2027韓國櫻花：各城市花期', cap: ['龜尾金烏山的八重櫻', '利川陶藝村的櫻花'], cr: '照片：韓國觀光公社（公共Nuri第1類型）'}};
  { const CN = require('opencc-js').Converter({from: 'twp', to: 'cn'}), FIX = [['数据源', '资料来源'], ['庆典日期', '节庆日期'], ['公车', '公交车'], ['市区公交车', '市内公交'], ['市外巴士', '长途大巴'], ['转运站', '客运站'], ['查证', '核实'], ['攻略', '攻略'], ['旅费', '花费'], ['八重樱', '重瓣樱花'], ['订房', '订酒店'], ['落光', '落完'], ['点3下', '点3下'], ['庆典', '节'], ['军港节', '军港节'], ['樱花节', '樱花节'], ['纪录', '记录'], ['搭KTX', '坐KTX'], ['釜山搭', '釜山坐']], c = t => FIX.reduce((x, [a, z]) => x.split(a).join(z), CN(t));
    const go = v => typeof v === 'string' ? c(v) : Array.isArray(v) ? v.map(go) : typeof v === 'function' ? (...a) => c(v(...a)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x)])) : v; T['zh-cn'] = go(T['zh-tw']); }

  const css = fs.readFileSync(path.join(__dirname, 'guide/page.css'), 'utf8').trim() + `
.ch{background:#fff;border-radius:16px;padding:16px 14px 12px;margin:12px 0;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.ch svg{display:block;width:100%;max-width:520px;height:auto;margin:0 auto;overflow:visible}.ch text{font-family:inherit;font-variant-numeric:tabular-nums}.ch .yr{font-size:14px;font-weight:700;fill:#191F28}.ch .dt{font-size:13px;fill:#4A5260}.ch .tk{font-size:12.5px;fill:#5D6672}.ch .avt{font-size:12.5px;font-weight:700;fill:#33409F}.ch .gr{stroke:#E3E7EE}.ch .av{stroke:#33409F;stroke-width:1.5;stroke-dasharray:4 4}.ch .br{fill:#F4C3D0}.ch .fi{fill:#fff;stroke:#C2476B;stroke-width:2.5}.ch .fu{fill:#C2476B}.ch figcaption{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:10px;font-size:14px}.lg{display:inline-flex;align-items:center;gap:6px;color:#191F28;font-weight:600}.lg i{width:12px;height:12px;border-radius:50%;box-sizing:border-box}.lg .a{border:2.5px solid #C2476B}.lg .b{background:#C2476B}
.dy.wk{grid-template-columns:1fr;gap:0}.dy.wk dd{margin:0 0 12px}@media(min-width:560px){.dy.wk{grid-template-columns:auto 1fr;gap:10px 20px}.dy.wk dd{margin:0}}
.op a{display:inline-flex;align-items:center;min-height:44px;font-size:16px;font-weight:600;line-height:1.45}.op em+em{margin-left:10px;color:#4A5260;font-weight:500}`;
  const HK = ['gumi|금오산 도립공원', 'icheon|이천도자예술마을 (예스파크)'], pic = (k, alt) => { const h = PHO[k]; if (!h) throw new Error('사진 없음 ' + k); return `<figure><img src="/${h.f400}" srcset="/${h.f400} 400w, /${h.f800} 800w" sizes="(max-width:760px) 50vw, 375px" width="800" height="${h.h800}" alt="${esc(alt)}"><figcaption>${esc(alt)}</figcaption></figure>`; };
  const key = a => `<ul class="key">${a.map(([x, y, z]) => `<li><span>${esc(x)}</span><b>${esc(y)}</b><small>${esc(z)}</small></li>`).join('')}</ul>`, dy = a => `<dl class="dy">${a.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join('')}</dl>`, ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, faq = a => a.map(([q, x]) => `<h3>${esc(q)}</h3><p>${esc(x)}</p>`).join('');
  const src = (k, i, w) => `<p class="src">${esc(w)}: ${F.sources[k].filter(s => s[i]).map(s => `<a href="${esc(encodeURI(s[2]))}" rel="noopener" target="_blank">${esc(s[i])}</a>`).join(' · ')}</p>`;
  const url = l => `${SITE}/${l}/${SLUG}/`, alts = Object.keys(T).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l)}">`).join('') + `<link rel="alternate" hreflang="ko" href="${SITE}/beotkkot/"><link rel="alternate" hreflang="x-default" href="${url('en')}">`;
  const shell = (hl, u, L, body, ogk, brand, home) => { const ld = {'@context': 'https://schema.org', '@graph': [{'@type': 'WebPage', name: L.h, url: u, dateModified: F.asof, inLanguage: hl}, {'@type': 'FAQPage', mainEntity: L.f.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))}]};
    return `<!doctype html>
<html lang="${hl}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(L.t)}</title><meta name="description" content="${esc(L.d)}"><link rel="canonical" href="${u}">${alts}
<meta property="og:type" content="article"><meta property="og:image" content="${SITE}/img/og-${ogk}.png?v=3"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(L.t)}"><meta property="og:description" content="${esc(L.d)}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${css}</style></head>
<body><header><a href="${home}">${brand}</a></header><main>${body}</main><footer>${esc(L.foot)}</footer></body></html>`; };
  const put = (dir, html) => { if (/undefined|NaN|\[object|null/.test(html)) throw new Error('빈 값이 들어감: ' + dir); fs.mkdirSync(path.join(OUT, dir), {recursive: true}); fs.writeFileSync(path.join(OUT, dir, 'index.html'), html); }, urls = [];

  for (const [lg, L] of Object.entries(T)) {
    const city = id => { const c = F.cities[id], [n, x] = L.n[id], md = MD[lg], w = D.f[id], fc = FC && FC.cities[id]; return `<li><b>${esc(n)}</b>${fc || c.avg ? `<em>${esc(fc ? L.fc : L.us)} ${esc(md(fc || c.avg))}</em>` : ''}${c.y25 ? `<em>${esc(L.y25)} ${esc(md(c.y25))}</em>` : ''}<small>${esc(x)}</small>${id === 'seoul' ? `<a href="/${lg}/korea-travel-cost/seoul/">${esc(L.seoulL)}</a>` : `<a href="/?lang=${LQ(lg)}&amp;from=seoul&amp;to=${id}&amp;nights=1&amp;people=2&amp;go=${c.go}" aria-label="${esc(`${n}: ${L.plan}`)}">${esc(L.cost(won(Math.round(w / 1000) * 1000), cv(lg, w), span1(lg, c.go)))}</a>`}</li>`; };
    const body = `<h1>${esc(L.h)}</h1>${OVER ? `<p class="over">${esc(L.over)}</p>` : ''}<p>${esc(L.l)}</p>${key(L.k)}
<div class="hero two">${HK.map((k, i) => pic(k, L.cap[i])).join('')}</div><p class="note">${esc(L.cr)}</p>
<h2>${esc(L.ch)}</h2><p>${esc(L.cp)}</p>${chart(lg, L.cx)}<p>${esc(L.cp2)}</p>${src('seoul', 1, L.src)}
<h2>${esc(L.wh)}</h2>${dy(L.w).replace('class="dy"', 'class="dy wk"')}
<p><a class="cta" href="/?lang=${LQ(lg)}&amp;qt=new&amp;go=2027-04-03">${esc(L.cta)}</a></p>
<h2>${esc(L.oh)}</h2><p>${esc(L.on)}</p><ul class="op">${['jeju', 'busan', 'changwon', 'gyeongju', 'daegu', 'gangneung', 'seoul'].map(city).join('')}</ul>${src('cities', 1, L.src)}
<h2>${esc(L.jh)}</h2>${ul(L.j)}${src('jinhae', 1, L.src)}
<h2>${esc(L.qh)}</h2>${ul(L.q)}
<div class="faq"><h2>${esc(L.fh)}</h2>${faq(L.f)}</div>${src('double', 1, L.src)}
<h2>${esc(L.rel)}</h2><p class="links">${L.r.map(([h, n]) => `<a href="/${lg}/${h}">${esc(n)}</a>`).join('')}</p>
<p class="note">${esc(L.note)}</p>`;
    const html = shell(HREFL[lg], url(lg), L, body, ({ja: 'ja', 'zh-tw': 'zt', 'zh-cn': 'zh'})[lg] || 'en', 'Hoolzzeok', `/${lg}/`);
    if (/[\uac00-\ud7a3]/.test(html) || (lg === 'en' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(html))) throw new Error('다른 언어 글자가 섞임: ' + lg);
    put(`${lg}/${SLUG}`, html); urls.push(url(lg));
  }

  /* 한국어: 벚꽃 여행 */
  const KO = {t: '2027 벚꽃 개화 시기: 서울 12년 기록과 여행 경비 | 훌쩍', h: '2027 벚꽃 여행: 언제 피고, 얼마 들까?', d: `서울 벚꽃은 최근 ${S.n}년 동안 모두 평년(4월 8일)보다 일찍 피었습니다. 기상청 기록 그림, 주말별로 갈 곳, 진해·경주·부산·제주 1박 2일 1인 경비.`,
    cx: {alt: `서울 벚꽃 개화일과 만발일(${S.y0}~${S.y1}년)`, avg: '평년', first: '개화', full: '만발(활짝 핀 날)', def: '만발은 한 나무의 꽃이 80% 이상 핀 날입니다.'},
    f: [['2027년 서울 벚꽃은 언제 피나요?', `${FC ? `예보는 ${MD.ko(FC.cities.seoul || S.avg)}입니다.` : '2027년 예보는 아직 나오지 않았습니다.'} ${S.y0}~${S.y1}년 개화일은 ${MD.ko(S.lo)}과 ${MD.ko(S.hi)} 사이였고, 활짝 핀 날은 ${S.nf}년 가운데 ${S.in10}년이 4월 1~10일이었습니다.`], ['2027년 진해군항제는 언제인가요?', FE.y2027 ? `${MD.ko(FE.y2027[0])}부터 ${MD.ko(FE.y2027[1])}까지입니다.` : `아직 발표되지 않았습니다. 2026년에는 ${MD.ko(FE.y2026[0])}부터 ${MD.ko(FE.y2026[1])}까지, 2025년에는 ${MD.ko(FE.y2025[0])}부터 ${MD.ko(FE.y2025[1])}까지 열렸습니다.`], ['4월 중순에도 벚꽃을 볼 수 있나요?', '일반 벚꽃은 중부 산간과 강원 쪽에 늦게까지 남고, 경주 불국사 겹벚꽃은 4월 중순 이후에 핍니다. 2026년에는 4월 18일쯤 절정이었습니다.']],
    foot: '훌쩍, 얼마 들까? 여행 경비 계산기. 이 페이지에는 광고와 제휴 링크가 없습니다. 금액은 예상치입니다.'};
  const wk = [['2027-03-27', '3월 27~28일 주말'], ['2027-04-03', '4월 3~4일 주말'], ['2027-04-10', '4월 10~11일 주말'], ['2027-04-17', '4월 17~18일 주말']];
  const WHERE = {jeju: '전농로, 서귀포', changwon: '여좌천, 경화역', gyeongju: '보문호, 불국사', busan: '달맞이길, 온천천', daegu: '팔공산', hadong: '쌍계사 십리벚꽃길', gangneung: '경포호', jecheon: '청풍호', gumi: '금오산 겹벚꽃'};
  const card = ([id, n, go]) => `<li><a href="/?from=seoul&amp;to=${id}&amp;nights=1&amp;go=${go}"${oattr(ORG.map(([o], j) => o === id ? [o, '-'] : [o, id, n, `약 ${man(D.ko[id][j])}`]))}><b>${n}<small>${WHERE[id]} · ${id === 'jeju' ? '비행기' : '버스·기차'}</small></b><span data-w>약 ${man(D.ko[id][0])}</span></a></li>`;
  const kbody = `<h1>${esc(KO.h)}</h1>${OVER ? '<p class="over">2027년 벚꽃 철은 끝났습니다. 기록은 내년 계획에도 쓸 수 있습니다.</p>' : ''}<p>남쪽은 3월 말, 서울은 그보다 1주일 넘게 뒤에 핍니다. ${FC ? '2027년 예보가 나왔습니다.' : '예보는 보통 2월 하순에 나오고, 2027년 것은 아직입니다. 그 전에 숙소를 잡는다면 아래 기록을 기준으로 삼아 보세요.'}</p>
${key([['부산·진해', '3월 28일쯤부터', '평년 개화일'], ['서울', '4월 1~10일', `${S.nf}년 중 ${S.in10}년이 이때 만발`], ['2027년 예보', FC ? '발표됨' : '2월 하순', FC ? MD.ko(FC.date) : '아직 발표 전'], ['겹벚꽃', '4월 중순 이후', '경주 불국사']])}
<div class="hero two">${pic(HK[0], '구미 금오산 겹벚꽃')}${pic(HK[1], '이천 예스파크 벚꽃')}</div><p class="note">사진: 한국관광공사(공공누리 1유형)</p>
<h2>서울 벚꽃, ${S.n}년 기록</h2><p>서울의 평년 개화일은 ${MD.ko(S.avg)}입니다. 그런데 ${S.y0}년부터 ${S.y1}년까지 <b>${S.n}년 모두 그보다 일찍</b> 피었습니다. ${last[0]}년에는 ${MD.ko(last[1][0])}에 피었습니다.</p>${chart('ko', KO.cx)}<p>활짝 핀 날은 ${S.nf}년 가운데 ${S.in10}년이 4월 1~10일이었고, 나머지 ${S.nf - S.in10}년은 3월 29일과 30일이었습니다. 4월 1일까지 피기 시작한 해는 ${S.n}년 중 ${S.by1}년입니다.</p>${src('seoul', 0, '확인한 곳')}
${orgBox}
<h2>어느 주말에, 어디로?</h2><p><span data-from>서울</span>에서 떠나는 1박 2일, 1인 경비입니다. 누르면 날짜가 채워진 계산기가 열리고, 출발지와 인원을 바꿀 수 있습니다.</p>
${wk.map(([d, n]) => { const a = KOD.filter(x => x[2] === d); return a.length ? `<h3 class="wk">${n}</h3><ul class="go">${a.map(card).join('')}</ul>` : ''; }).join('')}
<p class="note">숙박비는 평균이고, 벚꽃 주말에는 더 비쌀 수 있습니다. 꽃은 해마다 며칠씩 다르게 핍니다.</p>
<h2>도시별 개화일</h2>${dy([['제주(서귀포)', '평년 3월 24일, 2025년 3월 27일'], ['부산', '평년 3월 28일, 2025년 3월 28일'], ['진해·창원', '평년 3월 29일, 2025년 3월 27일(창원)'], ['대구', '평년 3월 29일, 2025년 3월 26일'], ['강릉', '평년 4월 4일, 2025년 4월 1일'], ['서울', '평년 4월 8일, 2025년 4월 4일'], ['춘천', '평년 4월 11일, 2025년 4월 8일']])}<p>활짝 피는 날은 보통 개화하고 1주일 안에 옵니다.</p>${src('cities', 0, '확인한 곳')}
<h2>진해군항제</h2>${ul([FE.y2027 ? `2027년에는 ${MD.ko(FE.y2027[0])}부터 ${MD.ko(FE.y2027[1])}까지 열립니다.` : `2027년 날짜는 아직 발표되지 않았습니다. 2026년에는 1월 22일에 발표했고, ${MD.ko(FE.y2026[0])}부터 ${MD.ko(FE.y2026[1])}까지 열렸습니다.`, '진해에는 KTX역이 없습니다. 창원중앙역에서 시내버스로 갈아탑니다.', '축제 때는 진해 숙소가 빨리 찹니다. 부산이나 창원에서 묵는 방법도 있습니다.'])}${src('jinhae', 0, '확인한 곳')}
<div class="faq"><h2>자주 묻는 질문</h2>${faq(KO.f)}</div>${src('double', 0, '겹벚꽃 확인')}<p class="links"><a href="/yeonhyu/">2027 황금연휴</a><a href="/gyeongbi/">다른 도착지 경비 보기</a></p><p class="note">${FULL.ko(F.asof)}에 확인했습니다. 예보와 축제 날짜가 나오면 고칩니다.</p>`;
  put('beotkkot', shell('ko', `${SITE}/beotkkot/`, KO, kbody, 'ko', '훌쩍', '/')); urls.push(`${SITE}/beotkkot/`);

  if (!OVER) {
    const HOME = {...Object.fromEntries(Object.entries(T).map(([l, L]) => [l, [l, L.home]])), es: ['en', 'Cerezos en flor 2027: fechas por ciudad (en inglés)'], fr: ['en', 'Cerisiers en fleurs 2027 : dates par ville (en anglais)'], de: ['en', 'Kirschblüte 2027: Termine nach Stadt (auf Englisch)']};
    const add = (f, re, to, mark) => { if (!fs.existsSync(f)) return; const h = fs.readFileSync(f, 'utf8'); if (h.includes(mark)) return; const n = h.replace(re, to); if (n === h) throw new Error('링크 자리를 못 찾음: ' + f); fs.writeFileSync(f, n); };
    for (const [lg, [to, n]] of Object.entries(HOME)) add(path.join(OUT, lg, 'index.html'), /<p class="links">/, `<p class="links"><a href="/${to}/${SLUG}/">${esc(n)}</a> `, SLUG);
    add(path.join(OUT, 'gyeongbi', 'index.html'), /(<p><a class="cta" href="\/">[^<]*<\/a><\/p>)(<p class="links">)?/, (m, a, l) => `${a}<p class="links"><a href="/beotkkot/">2027 벚꽃: 개화 시기·경비</a>${l ? ' ' : '</p>'}`, '/beotkkot/');
  }
  const smf = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(smf, 'utf8').replace(/<url><loc>[^<]*\/(korea-cherry-blossom|beotkkot)\/<\/loc>[^\n]*\n/g, '');
  fs.writeFileSync(smf, s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${F.asof}</lastmod></url>`).join('\n') + '\n</urlset>'));
  console.log('blossom pages', urls.length, OVER ? '(철 끝)' : '', JSON.stringify(S), Object.entries(D.f).map(([k, v]) => k + ' ' + v).join(' '));
})().catch(e => { console.error(e); process.exit(1); });
