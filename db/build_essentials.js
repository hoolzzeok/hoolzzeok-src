/* v253 외국인 "처음 한국 여행 필수 안내" 페이지 (영어·일본어·번체·간체)
   사용: node build_essentials.js [사이트 폴더]   (build_guide.js 뒤: 사이트맵에 덧붙임)
   사실은 db/guide/essentials_facts.json(딥 리서치, 항목마다 출처 2곳 이상)에서 확인된 것만 씀.
   확인 못 한 숫자(철도 패스 가격, 1330 운영시간, 전자입국신고 중단설)는 쓰지 않고 공식 링크만.
   매달 다시 확인: facts의 recheck_monthly. 문구를 고치면 asof(기준일)도 고칠 것. */
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SITE = 'https://www.hoolzzeok.com';
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'essentials_facts.json'), 'utf8'));
const ASOF = F.asof;
const SRC = Object.fromEntries(F.items.map(it => [it.key, it.sources]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const HREFL = {en: 'en', ja: 'ja', 'zh-tw': 'zh-Hant-TW', 'zh-cn': 'zh-Hans'};
const LQ = lg => lg === 'zh-cn' ? 'zh' : lg;
// 섹션마다 쓰는 출처(공식 먼저)
const USE = {entry: ['keta', 'e_arrival'], move: ['transport_card', 'climate_card', 'rail_pass', 'money'], maps: ['maps'], sim: ['sim'], money: ['tax_refund', 'money'], help: ['emergency']};
const link = (h, t) => `<a href="${esc(h)}" rel="noopener" target="_blank">${esc(t)}</a>`;

const T = {
  en: {title: 'First trip to Korea: entry, transport cards, maps, SIM, money (checked ' + ASOF + ') | Hoolzzeok',
    h1: 'First trip to Korea: what to sort out before you go',
    lede: `The practical bits first-time visitors ask about, checked against official sources on ${ASOF}. Rules change, so follow the official links before you book.`,
    s: {
      entry: ['Entry: K-ETA and arrival card', [
        'Citizens of 22 countries and regions do not need a K-ETA for trips until 31 December 2027 (extended by the Ministry of Justice on 23 November 2026). They include the US, UK, Canada, Australia, New Zealand, Japan, Taiwan, Hong Kong, Macau, Singapore, Germany, France, Italy, Spain and the Netherlands.',
        'Everyone else who can enter without a visa applies for a K-ETA only on the official site, k-eta.go.kr (KRW 10,000, valid 3 years). Look-alike sites charge more.',
        'If you do not have a K-ETA, fill in the free e-Arrival Card at e-arrivalcard.go.kr, up to 3 days before you land. K-ETA holders skip the arrival card.',
        'If you need a visa, check with the Korean embassy in your country.']],
      move: ['Getting around: T-money and Seoul passes', [
        'Buy a T-money card (about KRW 3,000–5,000) at convenience stores or Seoul subway stations and top it up at station machines. It works on subways, buses and taxis.',
        'Many Seoul city buses no longer take cash, so get a card before your first bus.',
        'Staying in Seoul? The Climate Card short-term pass gives unlimited Seoul subway and bus rides: 1 day KRW 5,000, 2 days 8,000, 3 days 10,000, 5 days 15,000, 7 days 20,000 (plus the card). New ticket machines at Seoul stations take overseas Visa and Mastercard.',
        'KTX tickets are separate: buy them from KORAIL. Foreign visitors can also buy the KORAIL PASS for unlimited train days; check current prices on KORAIL.']],
      maps: ['Maps and directions', [
        'Use Naver Map (English, Japanese, Chinese) or KakaoMap (English) for walking, bus and subway directions.',
        'Google Maps: Korea conditionally approved map data use for Google in February 2026, but as of November 2026 walking and driving directions were not yet available. Check before relying on it.',
        'Searching in Korean works best. Our pages show the Korean name of each place so you can paste it.']],
      sim: ['Phone and data', [
        'Prepaid SIM cards are sold at Incheon Airport and at city convenience stores. Bring your passport for a physical SIM.',
        'Data-only eSIMs can be bought online before you fly. Most Korean travel apps need data.']],
      money: ['Money and tax refunds', [
        'Cards work in most shops and restaurants, but carry some cash for markets and small stalls. Foreign cards sometimes fail at small shops and on Korean apps.',
        'Tax refund: spend KRW 15,000 or more on one receipt at a Tax Free shop. Many shops refund on the spot for purchases under KRW 1,000,000 (up to KRW 5,000,000 per trip). Take the goods out of Korea within 3 months.']],
      help: ['If you need help', [
        'Police 112. Fire and ambulance 119.',
        'Korea Travel Helpline 1330 (Korea Tourism Organization): free help in English, Japanese, Chinese and more. From a foreign phone: +82-2-1330.']]},
    src: 'Sources', chk: d => `Checked ${d}. Rules can change: the official sites have the final word.`, cta: 'Now plan the trip and see the cost (3 taps)',
    rel: 'More for your trip', itin: 'Korea itineraries with costs', tr: 'Train and bus fares between cities', cost: 'Daily cost by city',
    foot: 'Hoolzzeok: Korea trip cost calculator. This page has no ads or commission links.'},
  ja: {title: '初めての韓国旅行：入国・交通カード・地図・SIM・お金（' + ASOF + '確認）| Hoolzzeok',
    h1: '初めての韓国旅行：出発前に準備すること',
    lede: `初めての人がよく迷う点を、${ASOF}に公式情報で確認しました。制度は変わるので、予約前に公式リンクも確認してください。`,
    s: {
      entry: ['入国：K-ETAと入国申告', [
        '日本を含む22の国・地域の人は、2027年12月31日までK-ETAが不要です（法務部が2026年11月23日に延長を発表）。',
        'それ以外のビザ免除の国の人は、公式サイト k-eta.go.kr だけで申請します（1万ウォン、3年有効）。高い手数料を取る似たサイトに注意。',
        'K-ETAがない人は、入国3日前から e-arrivalcard.go.kr で無料の電子入国申告ができます。K-ETAがある人は入国申告書が不要です。']],
      move: ['移動：T-moneyとソウルのパス', [
        'T-money（約3,000〜5,000ウォン）はコンビニやソウルの地下鉄駅で買い、駅の機械でチャージします。地下鉄・バス・タクシーで使えます。',
        'ソウルの市内バスは現金が使えない路線が多いので、最初のバスの前にカードを用意しましょう。',
        'ソウル滞在なら「気候同行カード」短期券でソウルの地下鉄・バスが乗り放題：1日5,000ウォン、2日8,000、3日10,000、5日15,000、7日20,000（別途カード代）。駅の新しい券売機は海外のVisa・Mastercardが使えます。',
        'KTXのきっぷは別にKORAILで買います。外国人向けの乗り放題「KORAIL PASS」もあります。料金はKORAILで確認を。']],
      maps: ['地図と道案内', [
        '徒歩・バス・地下鉄の案内はNAVER地図（英語・日本語・中国語）かカカオマップ（英語）が便利です。',
        'Googleマップ：2026年2月に地図データ利用が条件付きで認められましたが、2026年11月時点で徒歩・車の道案内はまだ使えませんでした。',
        '韓国語で検索するのが確実です。このサイトでは場所の韓国語名を表示しています。']],
      sim: ['スマホとデータ', [
        'プリペイドSIMは仁川空港や市内のコンビニで買えます。物理SIMはパスポートが必要です。',
        'データ専用eSIMは出発前にネットで買えます。韓国の旅行アプリはほとんどデータが必要です。']],
      money: ['お金と免税', [
        'カードはほとんどの店で使えますが、市場や屋台のために現金も少し持ちましょう。小さな店や韓国のアプリでは海外カードが通らないことがあります。',
        '免税（タックスリファンド）：Tax Free店で1枚のレシートが15,000ウォン以上。1回100万ウォン未満ならその場で免税する店が多いです（旅行全体で500万ウォンまで）。買った物は3か月以内に国外へ。']],
      help: ['困ったとき', [
        '警察112、消防・救急119。',
        '観光通訳案内1330（韓国観光公社）：日本語・英語・中国語などで無料。海外の電話から +82-2-1330。']]},
    src: '出典', chk: d => `${d}確認。制度は変わることがあるので、最終的には公式サイトで確認してください。`, cta: '旅行の計画と費用を見る（3タップ）',
    rel: '旅行に役立つページ', itin: '韓国旅行モデルコースと費用', tr: '都市間の列車・バス料金', cost: '都市別の1日費用',
    foot: 'Hoolzzeok：韓国旅行の費用計算。このページに広告や手数料リンクはありません。'},
  'zh-tw': {title: '第一次去韓國：入境、交通卡、地圖、SIM卡、錢（' + ASOF + '查證）| Hoolzzeok',
    h1: '第一次去韓國：出發前要準備的事',
    lede: `第一次去韓國最常問的實用資訊，${ASOF}用官方資料查證。規定會變，訂之前請再看官方連結。`,
    s: {
      entry: ['入境：K-ETA與入境申報', [
        '台灣、香港、澳門、日本、美國等22個國家和地區的旅客，到2027年12月31日前都不需要K-ETA（法務部2026年11月23日宣布延長）。',
        '其他免簽國家的旅客只在官方網站 k-eta.go.kr 申請（1萬韓元，有效3年）。小心收高額手續費的仿冒網站。',
        '沒有K-ETA的人，可在入境前3天內到 e-arrivalcard.go.kr 免費填寫電子入境卡。有K-ETA的人不用填入境卡。',
        '需要簽證的旅客，請向韓國駐當地使館確認。']],
      move: ['交通：T-money與首爾通票', [
        'T-money卡（約3,000～5,000韓元）在便利商店或首爾地鐵站買，在車站機器儲值。地鐵、公車、計程車都能用。',
        '首爾很多市區公車已不收現金，第一次搭公車前先準備好卡。',
        '住首爾的話，「氣候同行卡」短期票可無限搭首爾地鐵和公車：1天5,000韓元、2天8,000、3天10,000、5天15,000、7天20,000（另付卡費）。車站的新售票機可用海外Visa、Mastercard。',
        'KTX車票要另外在KORAIL買。外國旅客也可買無限次搭乘的KORAIL PASS，價格請看KORAIL官網。']],
      maps: ['地圖與導航', [
        '步行、公車、地鐵路線用NAVER地圖（英、日、中文）或KakaoMap（英文）最方便。',
        'Google地圖：韓國在2026年2月有條件同意提供地圖資料，但到2026年11月為止，步行和開車導航仍無法使用。',
        '用韓文搜尋最準。本站會列出地點的韓文名稱，方便直接貼上。']],
      sim: ['手機與網路', [
        '仁川機場和市區便利商店都買得到預付SIM卡，實體卡要帶護照。',
        '純上網eSIM可在出發前網購。韓國的旅遊App大多需要網路。']],
      money: ['錢與退稅', [
        '多數商店和餐廳可刷卡，但去市場、小攤販要帶一點現金。小店和韓國App有時刷不過海外卡。',
        '退稅：在Tax Free商店同一張收據滿15,000韓元。很多店對未滿100萬韓元的消費可當場退稅（整趟旅行最多500萬韓元）。商品要在3個月內帶出韓國。']],
      help: ['需要幫忙時', [
        '警察112，消防與救護119。',
        '觀光翻譯服務專線1330（韓國觀光公社）：免費，有中文、英文、日文等。用外國手機撥 +82-2-1330。']]},
    src: '資料來源', chk: d => `${d}查證。規定可能變動，請以官方網站為準。`, cta: '規劃行程、看費用（點3下）',
    rel: '其他實用頁面', itin: '韓國自由行行程與費用', tr: '城市間火車與巴士票價', cost: '各城市每日費用',
    foot: 'Hoolzzeok：韓國旅行費用計算。本頁沒有廣告或佣金連結。'}};
// 간체: 번체 문구를 OpenCC(twp→cn)로. 비자 줄은 본토 여행자에게 맞게
{ const CN = require('opencc-js').Converter({from: 'twp', to: 'cn'});
  const conv = v => typeof v === 'string' ? CN(v) : typeof v === 'function' ? (...a) => CN(String(v(...a))) : Array.isArray(v) ? v.map(conv) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
  const FIXCN = [['公車', '公交车'], ['公车', '公交车'], ['便利商店', '便利店'], ['儲值', '充值'], ['储值', '充值'], ['数据源', '来源']];
  const cn0 = CN; const CN2 = t => FIXCN.reduce((x, [a, b]) => x.split(a).join(b), cn0(t));
  const conv2 = v => typeof v === 'string' ? CN2(v) : typeof v === 'function' ? (...a) => CN2(String(v(...a))) : Array.isArray(v) ? v.map(conv2) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv2(x)])) : v;
  T['zh-cn'] = conv2(T['zh-tw']);
  T['zh-cn'].s.entry[1][3] = CN2('需要簽證的旅客，請向韓國駐華使館或簽證中心確認最新規定。');
}
const css = `:root{--ink:#12302E;--bg:#F8FAF9;--teal:#0B7A75;--line:#CFDCDA;--body:#46555A}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Segoe UI","Hiragino Sans","PingFang TC","PingFang SC","Noto Sans",system-ui,sans-serif}
header{border-bottom:2px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}h1{font-size:28px;line-height:1.35;margin:0 0 12px;text-wrap:balance}h2{font-size:21px;margin:32px 0 10px}p{margin:0 0 12px;color:var(--body)}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:8px}.src{font-size:14px;color:#5b6b6e}.src a,main a{color:var(--teal)}
.cta{display:inline-block;background:var(--teal);color:#fff!important;padding:13px 22px;border-radius:10px;text-decoration:none;font-weight:700;margin:10px 0}.note{font-size:14px;color:#5b6b6e}
footer{border-top:2px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5b6b6e}`;
const url = lg => `${SITE}/${lg}/korea-travel-essentials/`;
const urls = [];
for (const [lg, L] of Object.entries(T)) {
  const secs = Object.entries(L.s).map(([k, [h, items]]) => {
    const src = (USE[k] || []).flatMap(x => (SRC[x] || []).slice(0, 3)).slice(0, 5);
    return `<h2>${esc(h)}</h2><ul>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${src.length ? `<p class="src">${esc(L.src)}: ${src.map(s => link(s.url, s.name)).join(' · ')}</p>` : ''}`; }).join('\n');
  const body = `<h1>${esc(L.h1)}</h1><p>${esc(L.lede)}</p>
<p class="src">${link('https://www.k-eta.go.kr', 'k-eta.go.kr')} · ${link('https://www.e-arrivalcard.go.kr', 'e-arrivalcard.go.kr')} · ${link('https://www.korail.com', 'KORAIL')} · ${link('https://english.visitkorea.or.kr', 'VISITKOREA')}</p>
${secs}
<p><a class="cta" href="/?lang=${LQ(lg)}">${esc(L.cta)}</a></p>
<h2>${esc(L.rel)}</h2><p><a href="/${lg}/korea-itinerary/">${esc(L.itin)}</a> · <a href="/${lg}/korea-transport/">${esc(L.tr)}</a> · <a href="/${lg}/korea-travel-cost/">${esc(L.cost)}</a></p>
<p class="note">${esc(L.chk(ASOF))}</p>`;
  const alts = Object.keys(T).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en')}">`;
  const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: L.h1, url: url(lg), dateModified: ASOF, inLanguage: HREFL[lg]};
  const html = `<!doctype html>
<html lang="${HREFL[lg]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(L.title)}</title><meta name="description" content="${esc(L.lede)}"><link rel="canonical" href="${url(lg)}">${alts}
<meta property="og:type" content="article"><meta property="og:image" content="https://www.hoolzzeok.com/img/og-en.png?v=2"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="Hoolzzeok"><meta property="og:title" content="${esc(L.title)}"><meta property="og:description" content="${esc(L.lede)}">
<meta name="theme-color" content="#0B7A75"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${css}</style></head>
<body><header><a href="/${lg}/">Hoolzzeok</a></header><main>${body}</main><footer>${esc(L.foot)}</footer></body></html>`;
  const dir = path.join(OUT, lg, 'korea-travel-essentials'); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'index.html'), html); urls.push(url(lg));
  // 언어 첫 화면에 연결(맨 위 CTA 바로 아래)
  const hub = path.join(OUT, lg, 'index.html');
  if (fs.existsSync(hub)) { let h = fs.readFileSync(hub, 'utf8'); if (!h.includes('korea-travel-essentials')) { h = h.replace(/(<a class="cta" href="\/\?lang=[^"]*">[^<]*<\/a><\/p>)/, `$1\n<h2><a href="/${lg}/korea-travel-essentials/">${esc(L.h1)}</a></h2>`); fs.writeFileSync(hub, h); } }
}
const sm = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(sm, 'utf8');
s = s.replace(/<url><loc>[^<]*\/korea-travel-essentials\/<\/loc>[^\n]*\n/g, '');
s = s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${ASOF}</lastmod></url>`).join('\n') + '\n</urlset>');
fs.writeFileSync(sm, s);
console.log('essentials pages', urls.length);
