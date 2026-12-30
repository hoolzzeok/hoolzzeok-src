/* v249 외국인 검색용 "A to B 교통·요금" 페이지와 "하루 경비" 안내 (영어·일본어·번체)
   사용: NODE_PATH=$(npm root -g) node build_guide.js [사이트 폴더]   (build_trip.js 뒤에 돌리기: 사이트맵에 덧붙임)
   숫자는 모두 사이트 계산기·자료(TRAIN, BUS_REAL·BUS_TT, AIR_TT, calcBudget, FX)에서 그대로 읽음. 손으로 쓴 요금·시간 없음. */
const OGI = k => `https://www.hoolzzeok.com/img/og-${({ja: 'ja', 'zh-tw': 'zt', 'zh-Hant-TW': 'zt', 'zh-cn': 'zh', 'zh-Hans': 'zh'})[k] || 'en'}.png?v=3`;   // v272: 언어별 공유 그림
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SRC = '/home/claude/hoolzzeok_site/index.html';
const SITE = 'https://www.hoolzzeok.com';
// 외국인이 많이 오가는 구간(여행지 상위: 서울·부산·제주·경주·전주·강릉·속초·여수·안동)
/* v270: 제목엔 실제로 자료가 있는 교통만(제주·속초에 없는 KTX가 붙던 것 — GTM 12/23) */
/* v272: 안동·여수처럼 서울 쪽 역이 여럿이면 역 이름을 덧붙임(열차 많은 순) */
const STN = {en: {seoul: 'Seoul', cheongnyangni: 'Cheongnyangni', yongsan: 'Yongsan'}, ja: {seoul: 'ソウル駅', cheongnyangni: '清凉里駅', yongsan: '龍山駅'}, zt: {seoul: '首爾站', cheongnyangni: '清涼里站', yongsan: '龍山站'}};
const stList = (t, lg) => { if (!t || !t.sts) return ''; const ks = Object.keys(t.sts).sort((a, b) => t.sts[b] - t.sts[a]); if (ks.length === 1 && ks[0] === 'seoul') return ''; const m = STN[lg] || STN.en; return ks.map(k => m[k] || k).join(lg === 'ja' ? '・' : lg === 'zt' ? '、' : ', '); };
const ROUTE_EXTRA = require('./guide/route_extra.js'), CHK = JSON.parse(fs.readFileSync(path.join(__dirname, 'tago', 'fares_checked.json'), 'utf8'));   // v303 제주·경주 가는 법 보강, 확인한 버스 요금
const HUB_EXTRA = require('./guide/hub_extra.js');   // v302 목록 쪽(교통·하루 비용·일정)과 도시 쪽 보강
const CITY_EXTRA = require('./guide/city_extra.js');   // v297 입장료·음식값·방값 묶음
const CITY_FACTS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'city_facts.json'), 'utf8')); } catch (e) { return {}; } })();
const ROUTES = [['seoul', 'busan'], ['seoul', 'gyeongju'], ['seoul', 'jeonju'], ['seoul', 'gangneung'], ['busan', 'gyeongju'], ['seoul', 'jeju'], ['busan', 'jeju'], ['seoul', 'sokcho'], ['seoul', 'yeosu'], ['seoul', 'andong']];
const CITIES = ['seoul', 'busan', 'jeju', 'gyeongju', 'jeonju', 'gangneung', 'sokcho', 'yeosu'];
// v265: 표 칸은 원화 한 줄 + 내 나라 돈 작은 글씨 한 줄(휴대폰에서 '（約' 'NT$613）'처럼 끊기던 것)
const mcell = (t, tag = 'td') => { const m = String(t).match(/^(.*?)\s*[（(](.*)[）)]$/); return m ? `<${tag} class="n">${esc(m[1])}<small class="lc">${esc(m[2])}</small></${tag}>` : `<${tag} class="n">${esc(t)}</${tag}>`; };
/* v283 도시별 하루 경비 쪽 대표 사진 1장(관광공사 공공누리 1유형, guide/photos.json·photo_hero.json) */
const PHO = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photos.json'), 'utf8')), HERO = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'photo_hero.json'), 'utf8'));
const PHC = {en: 'Photo: Korea Tourism Organization (KOGL Type 1)', ja: '写真：韓国観光公社（公共ヌリ第1類型）', 'zh-tw': '照片：韓國觀光公社（公共Nuri第1類型）', 'zh-cn': '照片：韩国观光公社（公共Nuri第1类型）', es: 'Foto: Korea Tourism Organization (KOGL tipo 1)', fr: 'Photo : Korea Tourism Organization (KOGL type 1)', de: 'Foto: Korea Tourism Organization (KOGL Typ 1)'};
const cityPhoto = (lg, id, cn) => { const h = HERO[id]; if (!h || !PHO[h.k]) return ''; const p = PHO[h.k], nm = h.nm[lg] || h.nm.en, cap = /^zh/.test(lg) ? cn + nm : lg === 'ja' ? `${cn} ${nm}` : `${nm}, ${cn}`;
  return `<figure style="margin:18px 0 8px"><img src="/${p.f400}" srcset="/${p.f400} 400w, /${p.f800} 800w" sizes="(max-width:760px) 100vw, 728px" width="800" height="${p.h800}" alt="${esc(cap)}" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px"><figcaption class="note" style="margin-top:4px">${esc(cap)}${/^(ja|zh)/.test(lg) ? '。' : '. '}${esc(PHC[lg])}</figcaption></figure>`; };
/* v284 언어 첫 화면: 일정·도시 사진 카드. 일정 카드는 build_trip이 만든 모음 쪽 카드를 그대로 가져와 사진·금액이 늘 같음 */
const HN = {en: 'Per person for a full day at the Standard level: half a motel room, lunch, dinner and local transport. Flights not included.', ja: '丸1日の1人分（標準）：モーテル2人1室・昼食・夕食・現地交通。航空券は含みません。', 'zh-tw': '每人一整天的標準花費：兩人一間汽車旅館、午餐、晚餐與當地交通，不含機票。', 'zh-cn': '每人一整天的标准花费：两人一间汽车旅馆、午餐、晚餐与当地交通，不含机票。', es: 'Por persona y día completo, nivel estándar: media habitación de motel, comida, cena y transporte local. Vuelos no incluidos.', fr: 'Par personne pour une journée complète, niveau standard : une demi-chambre de motel, déjeuner, dîner et transports locaux. Vols non compris.', de: 'Pro Person für einen vollen Tag, Standard: halbes Motelzimmer, Mittag- und Abendessen, Nahverkehr. Ohne Flüge.'};
/* v291 수준마다 무엇이 들어 있나(계산식 그대로: lodgeFor·foodFor·LOCAL_RIDES) */
const INC = {
  en: ['What each level covers', ['a hostel dorm bed, knife-cut noodles for lunch, a kimchi stew set for dinner, buses and subway.', 'a private motel room for two, bibimbap for lunch, grilled pork belly for dinner, one coffee, buses and subway plus one short taxi ride.', 'a hotel room for two, ginseng chicken soup for lunch, pork belly and cold noodles for dinner, one latte, two bus or subway rides and three short taxi rides.'], 'Breakfast is not included. Motels in Korea are private rooms with their own bathroom and usually cost less than hotels.'],
  ja: ['予算ごとの中身', ['ゲストハウスの相部屋のベッド、昼はカルグクス、夜はキムチチゲ定食、移動はバスと地下鉄。', 'モーテルの個室（2人1室）、昼はビビンバ、夜はサムギョプサル、コーヒー1杯、バスと地下鉄に短いタクシー1回。', 'ホテル（2人1室）、昼は参鶏湯、夜はサムギョプサルと冷麺、ラテ1杯、バス・地下鉄2回と短いタクシー3回。'], '朝食は含みません。韓国のモーテルはバス・トイレ付きの個室の宿で、ふつうホテルより安く泊まれます。'],
  es: ['Qué incluye cada nivel', ['una cama en dormitorio de hostal, fideos kalguksu para comer, un menú de guiso de kimchi para cenar, autobuses y metro.', 'una habitación privada de motel para dos, bibimbap para comer, panceta a la parrilla para cenar, un café, autobuses y metro más un trayecto corto en taxi.', 'una habitación de hotel para dos, sopa de pollo con ginseng para comer, panceta y fideos fríos para cenar, un café con leche, dos viajes en autobús o metro y tres trayectos cortos en taxi.'], 'El desayuno no está incluido. Los moteles coreanos son habitaciones privadas con baño propio y suelen costar menos que los hoteles.'],
  fr: ['Ce que comprend chaque niveau', ['un lit en dortoir d’auberge, des nouilles kalguksu à midi, un menu ragoût de kimchi le soir, bus et métro.', 'une chambre de motel privée pour deux, un bibimbap à midi, de la poitrine de porc grillée le soir, un café, bus et métro plus un court trajet en taxi.', 'une chambre d’hôtel pour deux, une soupe de poulet au ginseng à midi, poitrine de porc et nouilles froides le soir, un latte, deux trajets en bus ou métro et trois courts trajets en taxi.'], 'Le petit-déjeuner n’est pas compris. Les motels coréens sont des chambres privées avec salle de bain, en général moins chères que les hôtels.'],
  de: ['Was jede Stufe enthält', ['ein Bett im Hostel-Schlafsaal, mittags Kalguksu-Nudeln, abends ein Kimchi-Eintopf-Menü, Bus und U-Bahn.', 'ein privates Motelzimmer für zwei, mittags Bibimbap, abends gegrillter Schweinebauch, ein Kaffee, Bus und U-Bahn plus eine kurze Taxifahrt.', 'ein Hotelzimmer für zwei, mittags Ginseng-Hühnersuppe, abends Schweinebauch und kalte Nudeln, ein Latte, zwei Fahrten mit Bus oder U-Bahn und drei kurze Taxifahrten.'], 'Frühstück ist nicht enthalten. Motels in Korea sind private Zimmer mit eigenem Bad und meist günstiger als Hotels.'],
  'zh-tw': ['三種預算包含什麼', ['青年旅館床位、午餐刀切麵、晚餐辛奇（泡菜）鍋套餐、公車與地鐵。', '兩人一間汽車旅館、午餐拌飯、晚餐烤五花肉、一杯咖啡、公車與地鐵加一趟短程計程車。', '兩人一間飯店、午餐蔘雞湯、晚餐烤五花肉與冷麵、一杯拿鐵、兩趟公車或地鐵加三趟短程計程車。'], '不含早餐。韓國的汽車旅館是有獨立衛浴的私人房間，通常比飯店便宜。'],
  'zh-cn': ['三种预算包含什么', ['青旅床位、午餐刀切面、晚餐泡菜锅套餐、公交和地铁。', '两人一间汽车旅馆、午餐拌饭、晚餐烤五花肉、一杯咖啡、公交和地铁加一趟短途出租车。', '两人一间酒店、午餐参鸡汤、晚餐烤五花肉和冷面、一杯拿铁、两趟公交或地铁加三趟短途出租车。'], '不含早餐。韩国的汽车旅馆是有独立卫浴的私人房间，通常比酒店便宜。']};
const incHtml = (lg, lvl) => { const [h, a, n] = INC[lg]; return `<h2>${esc(h)}</h2><ul>${['budget', 'standard', 'comfort'].map((k, i) => `<li><b>${esc(lvl[k])}</b>${/^(ja|zh)/.test(lg) ? '：' : lg === 'fr' ? ' : ' : ': '}${esc(a[i])}</li>`).join('')}</ul><p>${esc(n)}</p>`; };
/* v292 검색 결과에 보이는 제목·설명: 묻는 말 다음에 바로 답(금액·시간)이 오게. 글자 폭(한자·가나는 2칸) 제목 64, 설명 158 안쪽 */
const WID = t => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(c) ? 2 : 1), 0);
const SN = {
  en: {ct: (c, m) => `${c} trip cost: ${m} a day per person`, cd: (c, s, b, h) => `A day in ${c} costs ${s} per person: half a motel room, lunch, dinner, local transport. Hostel ${b}, hotel ${h}. Flights not included.`,
    ht: r => `How much does a day in Korea cost? About ${r}`, hd: l => `Per person, full day: ${l}. Half a motel room, lunch, dinner, local transport. Flights not included.`, rg: (a, b) => `$${a}–${b}`, cur: 'usd', st: 1,
    pre: (a, z) => `${a} to ${z}: `, low: (a, z) => `${a} to ${z}, one way: `, sep: ', ', sp: ' ', tail: m => ` A 1-night trip is ${m} per person with a room and meals.`},
  ja: {ct: (c, m) => `${c}旅行の費用：1日1人${m}`, cd: (c, s, b, h) => `${c}で過ごす1日の費用は1人${s}。モーテル2人1室・昼食・夕食・現地交通込みです。相部屋なら${b}、ホテルなら${h}。航空券は別。`,
    ht: r => `韓国旅行は1日いくら？1人約${r}`, hd: l => `丸1日の1人あたり：${l}。モーテル2人1室・昼食・夕食・現地交通込み。航空券は別です。`, rg: (a, b) => `${a}〜${b}円`, cur: 'jpy', st: 100,
    pre: (a, z) => `${a}から${z}への行き方：`, low: (a, z) => `${a}から${z}まで片道：`, sep: '、', sp: '', tail: m => `1泊2日は宿と食事込みで1人${m}。`},
  es: {ct: (c, m) => `Cuánto cuesta viajar a ${c}: ${m} al día`, cd: (c, s, b, h) => `Un día en ${c} cuesta ${s} por persona: media habitación de motel, dos comidas y transporte. Hostal ${b}, hotel ${h}. Sin vuelos.`,
    ht: r => `¿Cuánto cuesta un día en Corea? Unos ${r}`, hd: l => `Por persona y día completo: ${l}. Media habitación de motel, comida, cena y transporte local. Sin vuelos.`, rg: (a, b) => `${a}–${b} €`, cur: 'eur', st: 1,
    pre: (a, z) => `De ${a} a ${z}: `, low: (a, z) => `De ${a} a ${z}, solo ida: `, sep: ', ', sp: ' ', tail: m => ` Viaje de 1 noche: ${m} por persona con alojamiento y comidas.`},
  fr: {ct: (c, m) => `Budget pour ${c} : ${m} par jour`, cd: (c, s, b, h) => `Une journée à ${c} coûte ${s} par personne : demi-chambre de motel, deux repas, transports. Auberge ${b}, hôtel ${h}. Hors vols.`,
    ht: r => `Combien coûte une journée en Corée ? Environ ${r}`, hd: l => `Par personne, journée complète : ${l}. Demi-chambre de motel, deux repas et transports. Hors vols.`, rg: (a, b) => `${a}–${b} €`, cur: 'eur', st: 1,
    pre: (a, z) => `${a} – ${z} : `, low: (a, z) => `${a} – ${z}, aller simple : `, sep: ', ', sp: ' ', tail: m => ` Séjour d’une nuit : ${m} par personne, hébergement et repas compris.`},
  de: {ct: (c, m) => `Reisekosten ${c}: ${m} pro Tag`, cd: (c, s, b, h) => `Ein voller Tag in ${c} kostet ${s} pro Person: halbes Motelzimmer, Mittag- und Abendessen, Nahverkehr. Hostel ${b}, Hotel ${h}. Ohne Flüge.`,
    ht: r => `Was kostet ein Tag in Korea? Etwa ${r}`, hd: l => `Pro Person für einen vollen Tag: ${l}. Halbes Motelzimmer, Mittag- und Abendessen, Nahverkehr. Ohne Flüge.`, rg: (a, b) => `${a}–${b} €`, cur: 'eur', st: 1,
    pre: (a, z) => `${a} nach ${z}: `, low: (a, z) => `${a} nach ${z}, einfache Fahrt: `, sep: ', ', sp: ' ', tail: m => ` Reise mit 1 Nacht: ${m} pro Person inkl. Unterkunft und Essen.`},
  'zh-tw': {ct: (c, m) => `${c}自由行花費：每人每天${m}`, cd: (c, s, b, h) => `在${c}玩一整天，每人${s}：兩人一間汽車旅館、午餐、晚餐和當地交通。住青年旅館床位${b}，住飯店${h}。不含機票。`,
    ht: r => `韓國旅行一天要花多少？每人約${r}`, hd: l => `每人一整天的花費：${l}。含兩人一間汽車旅館、午餐、晚餐和當地交通，不含機票。`, rg: (a, b) => `NT$${a}～${b}`, cur: 'twd', st: 10,
    pre: (a, z) => `${a}到${z}怎麼去：`, low: (a, z) => `${a}到${z}單程：`, sep: '、', sp: '', tail: m => `兩天一夜含住宿和餐費，每人${m}。`},
  'zh-cn': {ct: (c, m) => `${c}自由行花费：每人每天${m}`, cd: (c, s, b, h) => `在${c}玩一整天，每人${s}：两人一间汽车旅馆、午餐、晚餐和当地交通。住青旅床位${b}，住酒店${h}。不含机票。`,
    ht: r => `韩国旅行一天要花多少？每人约${r}`, hd: l => `每人一整天的花费：${l}。含两人一间汽车旅馆、午餐、晚餐和当地交通，不含机票。`, rg: (a, b) => `${a}～${b}元`, cur: 'cny', st: 1,
    pre: (a, z) => `${a}到${z}怎么去：`, low: (a, z) => `${a}到${z}单程：`, sep: '、', sp: '', tail: m => `两天一夜含住宿和餐费，每人${m}。`}};
const cityCard = (lg, id, cn, price) => { const h = HERO[id], p = h && PHO[h.k]; return `<li><a href="/${lg}/korea-travel-cost/${id}/">${p ? `<img src="/${p.f400}" srcset="/${p.f400} 400w, /${p.f800} 800w" sizes="(max-width:639px) 46vw, 180px" width="800" height="${p.h800}" alt="" loading="lazy" decoding="async">` : ''}<b>${esc(cn)}</b><span>${esc(price)}</span></a></li>`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* v293 버스 타는 곳·시간표(외국어 구간 쪽). 터미널 이름·지하철역은 한국관광공사 버스 안내(VisitKorea)와 다른 안내 두세 곳에서 확인. 모르는 터미널이면 한국어 이름만 보임 */
const TERM = {
  '서울경부': {ko: '서울고속버스터미널 경부선', st: 'x', en: 'Seoul Express Bus Terminal (Gyeongbu Line)', ja: 'ソウル高速バスターミナル（京釜線）', es: 'Seoul Express Bus Terminal (línea Gyeongbu)', fr: 'Seoul Express Bus Terminal (ligne Gyeongbu)', de: 'Seoul Express Bus Terminal (Gyeongbu-Linie)', 'zh-tw': '首爾高速巴士客運站（京釜線）'},
  '센트럴시티(서울)': {ko: '센트럴시티터미널 호남선', st: 'x', en: 'Central City Terminal (Honam Line)', ja: 'セントラルシティターミナル（湖南線）', es: 'Central City Terminal (línea Honam)', fr: 'Central City Terminal (ligne Honam)', de: 'Central City Terminal (Honam-Linie)', 'zh-tw': 'Central City客運站（湖南線）'},
  '동서울': {ko: '동서울종합터미널', st: 'g', en: 'Dong Seoul Bus Terminal', ja: '東ソウル総合ターミナル', es: 'Dong Seoul Bus Terminal', fr: 'Dong Seoul Bus Terminal', de: 'Dong Seoul Bus Terminal', 'zh-tw': '東首爾綜合客運站'},
  '부산': {ko: '부산종합버스터미널', st: 'n', en: 'Busan Central Bus Terminal', ja: '釜山総合バスターミナル', es: 'Busan Central Bus Terminal', fr: 'Busan Central Bus Terminal', de: 'Busan Central Bus Terminal', 'zh-tw': '釜山綜合巴士客運站'},
  '경주': {ko: '경주고속버스터미널', en: 'Gyeongju Express Bus Terminal', ja: '慶州高速バスターミナル', 'zh-tw': '慶州高速巴士客運站'},
  '경주시외': {ko: '경주시외버스터미널', en: 'Gyeongju Intercity Bus Terminal', ja: '慶州市外バスターミナル', 'zh-tw': '慶州市外巴士客運站'},
  '전주': {ko: '전주고속버스터미널', en: 'Jeonju Express Bus Terminal', ja: '全州高速バスターミナル', 'zh-tw': '全州高速巴士客運站'},
  '강릉': {ko: '강릉고속버스터미널', en: 'Gangneung Express Bus Terminal', ja: '江陵高速バスターミナル', 'zh-tw': '江陵高速巴士客運站'},
  '속초고속': {ko: '속초고속버스터미널', en: 'Sokcho Express Bus Terminal', ja: '束草高速バスターミナル', 'zh-tw': '束草高速巴士客運站'},
  '속초': {ko: '속초시외버스터미널', en: 'Sokcho Intercity Bus Terminal', ja: '束草市外バスターミナル', 'zh-tw': '束草市外巴士客運站'},
  '여수': {ko: '여수종합버스터미널', en: 'Yeosu Bus Terminal', ja: '麗水総合バスターミナル', 'zh-tw': '麗水綜合巴士客運站'},
  '안동': {ko: '안동터미널', en: 'Andong Bus Terminal', ja: '安東ターミナル', 'zh-tw': '安東客運站'}};
const BTX = {
  en: {x: 'Express Bus Terminal Station, subway lines 3, 7 and 9', g: 'Gangbyeon Station, subway line 2', n: 'Nopo Station, Busan metro line 1',
    h: 'Where the bus leaves and when', fl: 'First and last bus', nx: 'Next buses (Korea time {t})', l: 'in {m} min', w: 'leaving now', z: 'No more today. First one tomorrow {t}',
    on: 'Get on at', off: 'Get off at', all: n => `All ${n} departure times`, nt: n => `, ${n} of them overnight`, note: d => `Timetable for ${d}, Korea's transport ministry (TAGO). First and last leave out overnight buses. Times change by day, so check again when you buy.`,
    also: {h: 'Another option: Seoul Express Bus Terminal', p: (n, nt, f, l, m) => `${n} buses a day${nt ? `, ${nt} of them overnight` : ''}. First ${f}, last ${l} (overnight buses not counted), about ${m}.`, f: (u, p, g, k) => `One way: deluxe ${u}, premium ${p}${g ? `, and ${k} standard buses a day at ${g}` : ''}.`},
    buy: 'Official booking site', bn: 'The site has English, Japanese and Chinese. If your card is refused there, buy at the terminal with a card or cash.', sep: ' · '},
  ja: {x: '地下鉄3・7・9号線 高速ターミナル駅', g: '地下鉄2号線 江辺（カンビョン）駅', n: '釜山地下鉄1号線 老圃（ノポ）駅',
    h: 'バスの乗り場と時刻', fl: '始発と最終', nx: '次のバス（韓国時間 {t}）', l: 'あと{m}分', w: 'まもなく発車', z: '本日は終了。明日の始発 {t}',
    on: '乗る場所', off: '降りる場所', all: n => `全${n}便の時刻を見る`, nt: n => `（うち深夜${n}便）`, note: d => `${d}の時刻表（韓国国土交通部TAGO）。始発・最終は深夜便を除いた時刻です。曜日や日によって変わるので、購入時にもう一度ご確認ください。`,
    also: {h: 'ソウル高速バスターミナル発着のバス', p: (n, nt, f, l, m) => `1日${n}便${nt ? `（うち深夜${nt}便）` : ''}。始発${f}、最終${l}（深夜便を除く）、所要約${m}。`, f: (u, p, g, k) => `片道：優等${u}、プレミアム${p}${g ? `、一般${g}（1日${k}便）` : ''}。`},
    buy: '公式予約サイト', bn: 'サイトは日本語・英語・中国語に対応。カードが使えないときは、ターミナルの窓口でカードか現金で買えます。', sep: '・'},
  es: {x: 'estación Express Bus Terminal, líneas 3, 7 y 9 de metro', g: 'estación Gangbyeon, línea 2 de metro', n: 'estación Nopo, línea 1 del metro de Busan',
    h: 'De dónde sale el autobús y a qué hora', fl: 'Primer y último autobús', nx: 'Próximos autobuses (hora de Corea {t})', l: 'en {m} min', w: 'sale ahora', z: 'Hoy ya no hay más. Mañana, el primero a las {t}',
    on: 'Subir en', off: 'Bajar en', all: n => `Ver los ${n} horarios de salida`, nt: n => `, ${n} nocturnos`, note: d => `Horario del ${d}, Ministerio de Transporte de Corea (TAGO). El primero y el último no incluyen los nocturnos. Los horarios cambian según el día: compruébalos al comprar.`,
    also: {h: 'Otra opción: Seoul Express Bus Terminal', p: (n, nt, f, l, m) => `${n} autobuses al día${nt ? `, ${nt} nocturnos` : ''}. Primero ${f}, último ${l} (sin contar los nocturnos), unas ${m}.`, f: (u, p, g, k) => `Solo ida: deluxe ${u}, premium ${p}${g ? ` y ${k} normales al día por ${g}` : ''}.`},
    buy: 'Web oficial de reservas', bn: 'La web está en inglés, japonés y chino. Si no acepta tu tarjeta, compra en la terminal con tarjeta o en efectivo.', sep: ' · '},
  fr: {x: 'station Express Bus Terminal, lignes 3, 7 et 9 du métro', g: 'station Gangbyeon, ligne 2 du métro', n: 'station Nopo, ligne 1 du métro de Busan',
    h: 'D’où part le bus et à quelle heure', fl: 'Premier et dernier bus', nx: 'Prochains bus (heure de Corée {t})', l: 'dans {m} min', w: 'départ maintenant', z: 'Plus de bus aujourd’hui. Demain, premier à {t}',
    on: 'Départ', off: 'Arrivée', all: n => `Voir les ${n} horaires de départ`, nt: n => `, dont ${n} de nuit`, note: d => `Horaires du ${d}, ministère coréen des Transports (TAGO). Le premier et le dernier ne comptent pas les bus de nuit. Les horaires changent selon le jour : vérifiez au moment d’acheter.`,
    also: {h: 'Autre possibilité : Seoul Express Bus Terminal', p: (n, nt, f, l, m) => `${n} bus par jour${nt ? `, dont ${nt} de nuit` : ''}. Premier ${f}, dernier ${l} (hors bus de nuit), environ ${m}.`, f: (u, p, g, k) => `Aller simple : deluxe ${u}, premium ${p}${g ? ` et ${k} bus normaux par jour à ${g}` : ''}.`},
    buy: 'Site officiel de réservation', bn: 'Le site existe en anglais, japonais et chinois. Si votre carte est refusée, achetez au terminal, par carte ou en espèces.', sep: ' · '},
  de: {x: 'Station Express Bus Terminal, U-Bahn-Linien 3, 7 und 9', g: 'Station Gangbyeon, U-Bahn-Linie 2', n: 'Station Nopo, U-Bahn-Linie 1 in Busan',
    h: 'Wo und wann der Bus abfährt', fl: 'Erster und letzter Bus', nx: 'Nächste Busse (Uhrzeit in Korea {t})', l: 'in {m} Min.', w: 'fährt jetzt ab', z: 'Heute keiner mehr. Morgen der erste um {t}',
    on: 'Einsteigen', off: 'Aussteigen', all: n => `Alle ${n} Abfahrtszeiten`, nt: n => `, davon ${n} nachts`, note: d => `Fahrplan für den ${d}, koreanisches Verkehrsministerium (TAGO). Erster und letzter Bus ohne Nachtbusse. Die Zeiten ändern sich je nach Tag, bitte beim Kauf noch einmal prüfen.`,
    also: {h: 'Andere Möglichkeit: Seoul Express Bus Terminal', p: (n, nt, f, l, m) => `${n} Busse am Tag${nt ? `, davon ${nt} nachts` : ''}. Erster ${f}, letzter ${l} (ohne Nachtbusse), ca. ${m.replace(/\.$/, '')}.`, f: (u, p, g, k) => `Einfach: Deluxe ${u}, Premium ${p}${g ? `, dazu ${k} Normalbusse am Tag für ${g}` : ''}.`},
    buy: 'Offizielle Buchungsseite', bn: 'Die Seite gibt es auf Englisch, Japanisch und Chinesisch. Wird Ihre Karte abgelehnt, kaufen Sie am Terminal mit Karte oder bar.', sep: ' · '},
  'zh-tw': {x: '地鐵3、7、9號線 高速巴士客運站', g: '地鐵2號線 江邊站', n: '釜山地鐵1號線 老圃站',
    h: '在哪裡搭車、幾點發車', fl: '首班車與末班車', nx: '接下來的班次（韓國時間 {t}）', l: '{m}分鐘後', w: '即將發車', z: '今天已收班，明天首班 {t}',
    on: '上車地點', off: '下車地點', all: n => `查看全部${n}班發車時間`, nt: n => `（含深夜${n}班）`, note: d => `${d}的時刻表（韓國國土交通部TAGO）。首末班不含深夜班次。班次每天可能不同，購票時請再確認。`,
    also: {h: '也可以在首爾高速巴士客運站搭車', p: (n, nt, f, l, m) => `每天${n}班${nt ? `（含深夜${nt}班）` : ''}。首班${f}，末班${l}（不含深夜），約${m}。`, f: (u, p, g, k) => `單程：優等${u}，頭等${p}${g ? `，一般${g}（每天${k}班）` : ''}。`},
    buy: '官方訂票網站', bn: '網站有中文、英文和日文。如果信用卡刷不過，可以到客運站窗口刷卡或付現購票。', sep: '・'}};
/* v295 서울고속버스터미널(경부선) ↔ 강릉·속초고속: 위 표(동서울)와 다른 터미널이라 따로 보여 줌. bus_tt.json 의 x(TAGO, fetch_bus_tt.py) */
const BX = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'tago', 'bus_tt.json'), 'utf8')).x || {}; } catch (e) { return {}; } })();
const bx2 = (lg, X, k, tm) => { const v = BX[k]; if (!v || !v.t.length) return ''; const A = X.also, day = v.t.filter(t => !/심야/.test(t[1])), one = g => (day.find(t => t[1] === g) || [])[2] || 0, H = Math.floor(v.min / 60), M = v.min % 60;
  const dur = {en: `${H}h ${M}m`, ja: `${H}時間${M}分`, es: `${H} h ${M} min`, fr: `${H} h ${String(M).padStart(2, '0')}`, de: `${H} Std. ${M} Min.`, 'zh-tw': `${H}小時${M}分鐘`, 'zh-cn': `${H}小时${M}分钟`}[lg], nm = z => tm(z === '속초' ? '속초고속' : z), g = one('고속') || one('일반');
  return `<h2>${esc(A.h)}</h2>
<p>${esc(A.p(v.t.length, v.t.length - day.length, day[0][0], day[day.length - 1][0], dur))}${/^(ja|zh)/.test(lg) ? '' : ' '}${esc(A.f(W0(one('우등')), W0(one('프리미엄')), g ? W0(g) : '', day.filter(t => t[2] === g).length))}</p>
<dl class="trm"><div><dt>${esc(X.on)}</dt><dd>${nm(v.dep)}</dd></div><div><dt>${esc(X.off)}</dt><dd>${nm(v.arr)}</dd></div></dl>
<details class="tt"><summary>${esc(X.all(v.t.length))}</summary><div class="tm">${v.t.map(t => `<span>${t[0]}</span>`).join(' ')}</div></details>
<p class="note">${esc(X.note(v.day))}</p>
<p class="links"><a href="https://www.kobus.co.kr/" target="_blank" rel="noopener">${esc(X.buy)} (KOBUS)</a></p>`; };
const ttFor = (lg, g, an, zn, key) => { const t = g.tt; if (!t || !t.times.length) return ''; const X = BTX[lg]; if (!X) return '';
  const tm = k => { const v = TERM[k]; if (!v) return esc(k); const nm = v[lg] || v.en; return `<b>${esc(nm)}</b><span lang="ko">${esc(v.ko)}</span>${v.st ? `<small>${esc(X[v.st])}</small>` : ''}`; };
  return `<h2>${esc(X.h)}</h2>
<div class="nx" data-n="${esc(X.nx)}" data-l="${esc(X.l)}" data-w="${esc(X.w)}" data-z="${esc(X.z)}"><b>${esc(X.fl)}</b><dl><div><dt>${esc(an)} → ${esc(zn)}</dt><dd>${t.first} · ${t.last}</dd></div></dl></div>
<dl class="trm"><div><dt>${esc(X.on)}</dt><dd>${tm(t.from)}</dd></div><div><dt>${esc(X.off)}</dt><dd>${tm(t.to)}</dd></div></dl>
<details class="tt"><summary>${esc(X.all(t.n) + (t.night ? X.nt(t.night) : ''))}</summary><div class="tm">${t.times.map(v => `<span>${v}</span>`).join(' ')}</div></details>
<p class="note">${esc(X.note(t.day))}</p>
<p class="links"><a href="${t.exp ? 'https://www.kobus.co.kr/' : 'https://txbus.t-money.co.kr/'}" target="_blank" rel="noopener">${esc(X.buy)}${t.exp ? ' (KOBUS)' : ' (T-money)'}</a></p>
<p class="note">${esc(X.bn)}</p>
${bx2(lg, X, key, tm)}<script src="/gyeongbi/next.js?v=2" defer></script>`; };
/* v293 울산·여수 비행기는 '싼 표' 값이라 설명을 따로(flightOne의 low) */
const W0 = v => '₩' + Math.round(v).toLocaleString('en-US');
const FLL = {
  en: v => `Flight: about ${W0(v)} round trip per person at the low fares on booking sites, fuel surcharge and airport fees included. Other dates and times can cost more than double. Getting to and from the airports is extra.`,
  ja: v => `飛行機：予約サイトの安い運賃で往復1人約${W0(v)}（燃油サーチャージ・空港使用料込み）。日時によっては2倍以上になります。空港までの移動は別です。`,
  es: v => `Avión: unos ${W0(v)} ida y vuelta por persona con las tarifas bajas de las webs de reserva, con recargo de combustible y tasas incluidos. En otras fechas y horas puede costar más del doble. El traslado al aeropuerto va aparte.`,
  fr: v => `Avion : environ ${W0(v)} aller-retour par personne aux tarifs bas des sites de réservation, surcharge carburant et taxes d’aéroport comprises. À d’autres dates ou heures, le prix peut plus que doubler. Les trajets vers l’aéroport sont en plus.`,
  de: v => `Flug: ca. ${W0(v)} hin und zurück pro Person zu günstigen Tarifen auf Buchungsseiten, inklusive Treibstoffzuschlag und Flughafengebühren. An anderen Tagen und Uhrzeiten kann es mehr als das Doppelte kosten. Die Fahrt zum Flughafen kommt dazu.`,
  'zh-tw': v => `飛機：以訂票網站上的低價票計算，來回每人約${W0(v)}（含燃油附加費與機場使用費）。其他日期和時段可能貴一倍以上。往返機場的交通費另計。`,
  'zh-cn': v => `飞机：按订票网站上的低价票计算，往返每人约${W0(v)}（含燃油附加费与机场使用费）。其他日期和时段可能贵一倍以上。往返机场的交通费另计。`};
/* v294 코레일 시간표로 채운 구간의 기준일 문장, 수서역 안내 */
const SUSEO = new Set(['busan', 'gyeongju', 'jeonju', 'yeosu']);
const KRT = {en: ' KORAIL weekday timetable, in effect since 1 Nov 2026.', ja: 'KORAILの平日ダイヤ（2026年11月1日から）。', es: ' Horario de días laborables de KORAIL, en vigor desde el 1 de noviembre de 2026.', fr: ' Horaires de semaine de KORAIL, en vigueur depuis le 1er novembre 2026.', de: ' KORAIL-Fahrplan für Werktage, gültig seit November 2026.', 'zh-tw': 'KORAIL平日時刻表（2026年11月1日起）。', 'zh-cn': 'KORAIL平日时刻表（2026年11月1日起）。'};
const SRT = {en: 'KTX trains also run from Suseo Station in southeast Seoul (the former SRT). They are not in the count above.', ja: 'ソウル南東部の水西（スソ）駅を発着するKTX（旧SRT）もあります。上の本数には入っていません。', es: 'También hay KTX desde la estación Suseo, en el sureste de Seúl (los antiguos SRT). No están en el total de arriba.', fr: 'Des KTX partent aussi de la gare de Suseo, au sud-est de Séoul (les anciens SRT). Ils ne sont pas comptés ci-dessus.', de: 'KTX-Züge fahren auch ab Bahnhof Suseo im Südosten Seouls (früher SRT). Sie sind oben nicht mitgezählt.', 'zh-tw': '首爾東南部的水西站也有KTX（原SRT），未計入上面的班次。', 'zh-cn': '首尔东南部的水西站也有KTX（原SRT），未计入上面的班次。'};
const HREFL = {en: 'en', ja: 'ja', es: 'es', fr: 'fr', de: 'de', 'zh-tw': 'zh-Hant-TW'};
let ZTW = null; try { const c = require('opencc-js').Converter({from: 'cn', to: 'tw'}); ZTW = t => c(t).replace(/裡(?=海|村|港|洞|市場)/g, '里'); } catch (e) {}   // v270: 지명 '里' 유지
// v252: IndexNow(빙·네이버·얀덱스에 새 페이지 바로 알리기) 확인 파일. 공개용 값(비밀 아님): 사이트에 그대로 걸려야 함
const INDEXNOW_KEY = 'b3f1c7a9e24d4c6e8a0f5d2b9c7e1a46';

/* v295 스페인어·프랑스어·독일어 첫 쪽의 일정 카드: 그 말로 된 3문항 결과에서 제목·금액을 읽음(버튼을 누르면 나오는 화면과 같은 값) */
const QCARD = {'4-days-seoul': '4.food.standard.only', '5-days-seoul-busan': '5.food.standard.busan', '4-days-busan': '4.food.standard.only.pus', '5-days-seoul-gyeongju': '5.history.standard.gyeongju', '5-days-jeju': '5.nature.standard..cju', '7-days-seoul-busan': '7.food.standard.busan'}, QC = {};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase/, r => r.fulfill({body: ''}));
  await p.goto('file://' + SRC); await p.waitForTimeout(1500);
  const D = await p.evaluate(({ROUTES, CITIES}) => {
    const by = id => PLACES.find(x => x.id === id);
    const busInfo = (a, b) => { const r = typeof BUS_TT !== 'undefined' && BUS_TT.r[a + '>' + b]; if (!r) return null; const t = String(r[3] || ''); let n = 0, mn = 1e9;
      for (let i = 0; i + 7 <= t.length; i += 7) { n++; mn = Math.min(mn, parseInt(t.slice(i + 5, i + 7), 36)); } return n ? {n, min: mn, from: r[0], to: r[1]} : null; };
    const airInfo = (a, b) => { if (typeof AIR_TT === 'undefined' || !AIR_TT.r) return null; const ks = Object.keys(AIR_TT.r).filter(k => { const [x, y] = k.split('>'); return x === a && y === b; }); if (!ks.length) return null; const r = AIR_TT.r[ks[0]], t = String(r[3] || ''), hh = x => x.slice(0, 2) + ':' + x.slice(2); let n = 0, mn = 1e9, a0 = '9999', b0 = '0000'; for (let i = 0; i + 7 <= t.length; i += 7) { const h = t.slice(i, i + 4); n++; mn = Math.min(mn, parseInt(t.slice(i + 5, i + 7), 36)); if (h < a0) a0 = h; if (h > b0) b0 = h; } return n && mn > 20 && mn < 180 ? {n, min: mn, first: hh(a0), last: hh(b0)} : null; };
    const routes = ROUTES.map(([a, z]) => {
      const o = by(a), d = by(z); if (!o || !d) return null;
      const dir = (x, y) => { const tr = ktxRoute(x, y), br = busReal(x, y), bt = br != null ? busTyp(x, y, br) : null;
        const tv = typeof BUS_TT !== 'undefined' ? ttOf(BUS_TT, x.id, y.id) : null;   // v293: 타는 곳·시간표
        return {tt: tv && {from: tv.from, to: tv.to, exp: tv.exp, n: tv.n, night: tv.night, first: tv.first, last: tv.last, day: tv.day, times: tv.trips.map(v => v.t).sort()}, train: tr, air: airInfo(x.id, y.id), bus: br != null ? {cheap: br, fare: bt.fare, up: bt.up, ok: !!bt.ok, info: busInfo(x.id, y.id)} : null}; };
      const fl = modeAvailable(o, d, 'flight') ? calcPlain(o, d, 1, 'flight', 'standard', false, null) : null;
      const tm = modeAvailable(o, d, 'transit') ? 'transit' : 'flight', std = HZ_CALC(o, d, 1, tm, 'standard'), bk = HZ_CALC(d, o, 1, tm, 'standard');   // v280: 버튼을 누르면 나오는 금액과 같게, 돌아오는 방향은 그 방향대로
      return {a, z, aen: o.en || o.ko, zen: d.en || d.ko, aja: (typeof placeNm === 'function' ? placeNm(a, o.ko, 'ja') : '') , km: roadKm(o, d), go: dir(o, d), back: dir(d, o),
        flight: fl ? {rt: fl.transport, low: !!(fl.airLow || fl.airSale)} : null, island: !modeAvailable(o, d, 'car'), ferry: modeAvailable(o, d, 'ferry'), trip: {total: std.total, back: bk.total, by: std.ktx ? 'ktx' : modeAvailable(o, d, 'transit') ? 'bus' : 'flight'}};
    }).filter(Boolean);
    const cities = CITIES.map(id => { const d = by(id), o = by(id === 'seoul' ? 'busan' : 'seoul'); const m = modeAvailable(o, d, 'transit') ? 'transit' : 'flight';
      const r = {}; for (const s of ['budget', 'standard', 'comfort']) { const c = calcPlain(o, d, 1, m, s, false, null); const c3 = calcPlain(o, d, 3, m, s, false, null), k = v => Math.round(v / 1000) * 1000, f = k(c.foodInfo.lunch + c.foodInfo.dinner + c.foodInfo.coffee), l = k(c.local / 2), g = k(c.lodging);   // v291: 하루 = 꽉 찬 하루(점심·저녁·커피). 전에는 1박 2일 식비 ÷ 2라 저녁이 반만 들어갔음
        r[s] = {lodging: g, food: f, local: l, day: g + f + l, t4: c3.lodging + c3.food + c3.local, kind: c.lodge.kind}; }
      const inf = (typeof INFO !== 'undefined' && INFO[id]) || null;
      const sp = inf ? inf.spots.slice(0, 6).map(x => ({ko: x[0].replace(/\s*\(.*?\)/g, ''), en: x[1], ja: placeNm(id, x[0], 'ja'), zh: placeNm(id, x[0], 'zh')})) : [];
      const lreg = LODGE_REGION[d.prov], nt = k => { const o = {}; for (const [a, b] of [['en', 'en'], ['ja', 'ja'], ['zh-cn', 'zh'], ['es', 'es'], ['fr', 'fr'], ['de', 'de']]) o[a] = FEE_NOTE[k][b](); return o; };   // v297
      const x = {fee: SPOT_FEE[id] || {}, food: FOOD_PRICE[d.prov], prov: d.prov, lreg, motel: LODGE.motel[lreg], hotel: LODGE.hotel[lreg], notes: {wed: nt('wed'), mus: nt('museum')}};
      const so = by('seoul'), tripOf = n => Object.fromEntries(['budget', 'standard', 'comfort'].map(s => { const q = HZ_CALC(so, d, n, m, s); return [s, q.total]; })), sk = id !== 'seoul' && ['budget', 'standard', 'comfort'].map(s => HZ_CALC(so, d, 1, m, s)).map(q => q.ktx ? 'ktx' : m === 'transit' ? 'bus' : 'flight');   // v302: 서울에서 1박·2박
      const trip = id === 'seoul' ? null : {0: tripOf(1), 1: tripOf(2), by: sk[1], all: sk};
      return {id, x, trip, en: d.en || d.ko, ko: d.ko, r, desc: inf ? inf.desc : null, spots: sp, musts: inf ? inf.musts.slice(0, 3).map(x => [x[1], x[0].replace(/\s*\(.*?\)/g, '')]) : [], note: inf && inf.note ? inf.note.en : ''}; });
    const cnt = k => { const r = typeof AIR_TT !== 'undefined' && AIR_TT.r[k]; return r ? Math.floor(String(r[3] || '').length / 7) : 0; };
    return {icn: {to: cnt('incheon>jeju'), from: cnt('jeju>incheon')}, sale: airSaleOf(by('seoul'), by('jeju')), routes, cities, fx: {usd: FX.usd, eur: FX.eur, jpy100: FX.jpy100, cny: FX.cny, twd: typeof FX_TWD !== 'undefined' ? FX_TWD : null, date: FX.date}, trainDate: TRAIN.date, busDate: (typeof BUS_TT !== 'undefined' && BUS_TT.date) || ''};
  }, {ROUTES, CITIES});
  for (const [lg, loc] of [['es', 'es-ES'], ['fr', 'fr-FR'], ['de', 'de-DE']]) { QC[lg] = {};
    const c = await b.newContext({locale: loc}), q = await c.newPage(); await q.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase/, r => r.fulfill({body: ''}));
    for (const [k, v] of Object.entries(QCARD)) { await q.goto(`file://${SRC}?qt=${v}&lang=${lg}`); await q.waitForSelector('.qt-sum > b', {timeout: 20000});
      QC[lg][k] = await q.evaluate(() => [document.getElementById('qt-title').textContent.trim(), document.querySelector('.qt-sum > b').textContent.trim()]); }
    if (Object.values(QC[lg]).some(x => !/€/.test(x[1])) || / days in /.test(QC[lg]['4-days-seoul'][0])) throw new Error('일정 카드가 그 말로 안 나옴 ' + lg + ' ' + JSON.stringify(QC[lg]));
    await c.close(); }
  await b.close();

  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  const td = D.trainDate ? `${D.trainDate.slice(0, 4)}-${D.trainDate.slice(4, 6)}-${D.trainDate.slice(6, 8)}` : '';
  const NM = {ja: {seoul: 'ソウル', busan: '釜山', gyeongju: '慶州', jeonju: '全州', gangneung: '江陵', jeju: '済州', sokcho: '束草', yeosu: '麗水', andong: '安東'},
              'zh-tw': {seoul: '首爾', busan: '釜山', gyeongju: '慶州', jeonju: '全州', gangneung: '江陵', jeju: '濟州', sokcho: '束草', yeosu: '麗水', andong: '安東'}};
  const krw = v => '₩' + Math.round(v).toLocaleString('en-US');
  const hm = m => m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
  const L = {
    en: {sb: ['bus', 'flight'], nm: (id, en) => en, money: v => `${krw(v)} (about $${Math.round(v / D.fx.usd).toLocaleString('en-US')})`, hm,
      h1: (a, z) => `${a} to ${z}: how to get there and what it costs`,
      ktx: (t, d) => `KTX: ${t.n} trains a day (first ${t.first}, last ${t.last}), about ${hm(t.min)}, adult one way ${krw(t.fare)}. Timetable for ${d} (Korea's transport ministry TAGO).${stList(t, 'en') ? ` Seoul-side stations: ${stList(t, 'en')}.` : ''}`,
      ktxCut: 'KTX fares fell about 10% on 1 Sep 2026, when KTX and SRT merged (Seoul–Busan: ₩59,800 → ₩54,400). Older blog posts may still show the old price.',
      bus: (x) => `Express/intercity bus: ${x.up ? (x.ok ? `most buses are deluxe, ${krw(x.fare)} one way (the cheapest standard bus at ${krw(x.cheap)} runs only ${x.up} a day)` : `deluxe about ${krw(x.fare)} one way (estimate; the cheapest standard bus at ${krw(x.cheap)} runs only ${x.up} a day)`) : `from ${krw(x.cheap)} one way`}${x.info ? `, ${x.info.n} buses a day, about ${hm(x.info.min)}` : ''}.`,
      fl: v => `Flight: about ${krw(v)} round trip per person on a weekday, fuel surcharge and airport fees included. Sale tickets can be cheaper; weekends and holidays cost more. Getting to and from the airports is extra.`, flI: a => ` About ${a.n} flights a day (first ${a.first}, last ${a.last}), ${hm(a.min)}.`,
      dist: km => `Road distance about ${km} km (estimate).`,
      island: 'Jeju is an island, so you fly (or take a ferry).',
      tripH: 'A 1-night trip, per person', tripP: (tot, by) => `About ${tot} per person for 1 night and 2 days on a standard budget (two people sharing a motel room): round-trip ${({ktx: 'KTX', bus: 'bus', flight: 'flight'})[by]}, stay, meals, local transport and entry fees on our suggested route.`, bookF: 'Flights: book on the airline sites or a flight search site. Weekend and holiday fares rise, so book early.',
      book: 'Tickets: KTX on Korail, express buses at the terminal or on the bus company sites. Book early for weekends and holidays.', bookB: 'Tickets: express buses at the terminal or on the bus company sites. Book early for weekends and holidays.',
      cta: 'See the full cost', ctaS: 'See a 3-day Seoul plan with costs', more: 'Other routes', hub: 'Korea transport: train and bus prices between cities', hubP: 'KTX and bus fares, travel times and trip costs for popular routes. Numbers come from Korea\'s official transport data and are updated automatically.',
      costH: 'How much does a day in Korea cost?',
      costP: 'Per person for a full day, two people sharing a room: stay, lunch, dinner and local transport. Flights, intercity transport and entrance fees are not included.',
      lvl: {budget: 'Budget', standard: 'Standard', comfort: 'Comfort'}, city: 'City', note: 'Estimates from regional averages (Yanolja Research lodging, Korea Consumer Agency meal prices). Prices on your day can differ.',
      fx: d => `Exchange rate: Seoul Money Brokerage base rate, ${d}.`, upd: d => `Updated ${d}.`, home: 'Hoolzzeok', all: 'All routes', itin: 'Ready-made Korea itineraries',
      foot: 'Hoolzzeok: Korea trip cost calculator. Prices are estimates. No commission from links on this page.',
      cH: c => `How much does a trip to ${c} cost?`,
      cP: c => `Per person per day in ${c}, two people sharing a room. Flights, intercity transport and entrance fees are not included.`,
      rows: {stay: 'Stay (shared room)', food: 'Lunch and dinner', local: 'Local transport', day: 'Per day'},
      cGo: 'Getting there', cSee: 'Top sights', cEat: 'Try', cItin: 'Itineraries with this city', cNote: 'Good to know', cAll: 'Daily cost in other cities',
      hT: 'Korea trip planner: costs, transport and itineraries | Hoolzzeok', hH: 'Plan a Korea trip: what it costs, how to get around, what to see',
      hD: 'What a Korea trip costs per person, KTX and bus fares, and day-by-day plans for Seoul, Busan and Jeju. Free, no sign-up, in your own currency.',
      hP: 'Free, no sign-up, no Korean phone number. Costs in your currency, from Korea\'s public transport and tourism data.',
      hApp: 'Plan my trip: 3 questions', hMonth: 'This month in Korea'},
    ja: {sb: ['バス', '飛行機'], nm: (id, en) => NM.ja[id] || en, money: v => `${krw(v)}（約${(Math.round(v / D.fx.jpy100 * 10) * 10).toLocaleString('ja-JP')}円）`, hm: m => m < 60 ? `約${m}分` : `約${Math.floor(m / 60)}時間${m % 60 ? m % 60 + '分' : ''}`,
      h1: (a, z) => `${a}から${z}への行き方と費用`,
      ktx: (t, d) => `KTX：1日${t.n}本（始発${t.first}、最終${t.last}）、所要約${t.min < 60 ? `${t.min}分` : `${Math.floor(t.min / 60)}時間${t.min % 60 ? t.min % 60 + '分' : ''}`}、大人片道${krw(t.fare)}。${d}の時刻表（国土交通部TAGO）。${stList(t, 'ja') ? `ソウル側の駅：${stList(t, 'ja')}。` : ''}`,
      ktxCut: '2026年9月1日のKTX・SRT統合で、KTXの運賃は平均約10%下がりました（ソウル〜釜山：59,800ウォン→54,400ウォン）。古いブログの料金は旧料金のことがあります。',
      bus: (x) => `高速・市外バス：${x.up ? (x.ok ? `大半が優等で片道${krw(x.fare)}（最安の一般${krw(x.cheap)}は1日${x.up}便のみ）` : `優等の目安 片道約${krw(x.fare)}（最安の一般${krw(x.cheap)}は1日${x.up}便のみ）`) : `片道${krw(x.cheap)}から`}${x.info ? `、1日${x.info.n}便、所要約${Math.floor(x.info.min / 60)}時間${x.info.min % 60 ? x.info.min % 60 + '分' : ''}` : ''}。`,
      fl: v => `飛行機：平日の往復で1人約${krw(v)}（燃油サーチャージ・空港使用料込み）。セールならもっと安く、週末・連休は高くなります。空港までの移動は別です。`, flI: a => `1日約${a.n}便（始発${a.first}、最終${a.last}）、所要約${Math.floor(a.min / 60)}時間${a.min % 60 ? a.min % 60 + '分' : ''}。`,
      dist: km => `道路距離 約${km}km（推定）。`, island: '済州は島なので飛行機（または船）で行きます。',
      tripH: '1泊2日の1人あたり費用', tripP: (tot, by) => `標準の予算（モーテル2人1室）で1泊2日1人約${tot}（往復${({ktx: 'KTX', bus: 'バス', flight: '飛行機'})[by]}・宿泊・食事・現地交通・おすすめコースの入場料込み）。`, bookF: '航空券：航空会社のサイトか航空券検索サイトで。週末・連休は高くなるので早めに。',
      book: 'きっぷ：KTXはKorail、高速バスはターミナルまたはバス会社のサイトで。週末・連休は早めに予約を。', bookB: 'きっぷ：高速バスはターミナルまたはバス会社のサイトで。週末・連休は早めに予約を。',
      cta: 'この旅の費用を全部見る', ctaS: 'ソウル3日間の日程と費用を見る', more: 'ほかの区間', hub: '韓国の交通：都市間の列車・バス料金', hubP: '人気区間のKTX・バス運賃と所要時間、旅行費用。数字は韓国の公式交通データから自動で更新しています。',
      costH: '韓国旅行は1日いくら？',
      costP: '2人1室で、丸1日の1人あたり：宿泊・昼食・夕食・現地交通。航空券・都市間の移動・入場料は含みません。',
      lvl: {budget: '節約', standard: '標準', comfort: 'ゆったり'}, city: '都市', note: '地域平均（ヤノルジャリサーチの宿泊、韓国消費者院の外食価格）からの目安です。当日の値段とは違うことがあります。',
      fx: d => `為替：ソウル外国為替仲介の基準レート（${d}）。`, upd: d => `${d}更新。`, home: 'Hoolzzeok', all: '全区間', itin: '韓国旅行モデルコース',
      foot: 'Hoolzzeok：韓国旅行の費用計算。金額は目安です。このページのリンクから手数料は受け取っていません。',
      cH: c => `${c}旅行はいくらかかる？`,
      cP: c => `${c}で2人1室の場合の1人1日あたり。航空券・都市間の移動・入場料は含みません。`,
      rows: {stay: '宿泊（2人1室）', food: '昼食と夕食', local: '現地交通', day: '1日あたり'},
      cGo: '行き方', cSee: '主な観光地', cEat: '食べたいもの', cItin: 'この都市を含むモデルコース', cNote: '知っておくこと', cAll: 'ほかの都市の1日費用',
      hT: '韓国旅行プランナー：費用・交通・モデルコース | Hoolzzeok', hH: '韓国旅行の計画：いくらかかるか、どう移動するか、どこへ行くか',
      hD: '韓国旅行の1人あたりの費用、KTXとバスの料金、ソウル・釜山・済州の日ごとのモデルコース。無料・登録不要、日本円で表示します。',
      hP: '無料・登録不要・韓国の電話番号不要。韓国の公共交通・観光データをもとに、日本円で費用を表示します。',
      hApp: '3つの質問で旅行を計画', hMonth: '今月の韓国'},
    es: {sb: ['autobús', 'avión'], nm: (id, en) => ({seoul: 'Seúl'})[id] || en, money: v => `${krw(v)} (unos ${Math.round(v / D.fx.eur).toLocaleString('es-ES')} € / ${Math.round(v / D.fx.usd).toLocaleString('es-ES')} US$)`, hm: m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`,
      h1: (a, z) => `De ${a} a ${z}: cómo llegar y cuánto cuesta`,
      ktx: (t, d) => `KTX: ${t.n} trenes al día (primero ${t.first}, último ${t.last}), unas ${t.min < 60 ? `${t.min} min` : `${Math.floor(t.min / 60)} h ${String(t.min % 60).padStart(2, '0')} min`}, adulto solo ida ${krw(t.fare)}. Horario del ${d} (TAGO, Ministerio de Transporte de Corea).${stList(t, 'en') ? ` Estaciones en Seúl: ${stList(t, 'en')}.` : ''}`,
      ktxCut: 'Las tarifas del KTX bajaron en torno a un 10 % el 1 de septiembre de 2026, al unirse KTX y SRT (Seúl–Busan: 59.800 → 54.400 wones). Los blogs antiguos pueden mostrar el precio anterior.',
      bus: (x) => `Autobús exprés/interurbano: ${x.up ? (x.ok ? `la mayoría son de clase superior (deluxe), ${krw(x.fare)} solo ida (el normal más barato, ${krw(x.cheap)}, sale solo ${x.up} veces al día)` : `clase superior unos ${krw(x.fare)} solo ida (estimación; el normal más barato, ${krw(x.cheap)}, sale solo ${x.up} veces al día)`) : `desde ${krw(x.cheap)} solo ida`}${x.info ? `, ${x.info.n} autobuses al día, unas ${Math.floor(x.info.min / 60)} h ${String(x.info.min % 60).padStart(2, '0')} min` : ''}.`,
      fl: v => `Avión: unos ${krw(v)} ida y vuelta por persona entre semana, con recargo de combustible y tasas incluidos. En oferta puede salir más barato; los fines de semana y festivos cuesta más. El traslado al aeropuerto va aparte.`, flI: a => ` Unos ${a.n} vuelos al día (primero ${a.first}, último ${a.last}), ${Math.floor(a.min / 60)} h ${String(a.min % 60).padStart(2, '0')} min.`,
      dist: km => `Distancia por carretera: unos ${km} km (estimación).`,
      island: 'Jeju es una isla: se llega en avión (o en ferry).',
      tripH: 'Un viaje de 1 noche, por persona', tripP: (tot, by) => `Unos ${tot} por persona por 1 noche y 2 días con presupuesto estándar (dos personas en una habitación de motel): ${({ktx: 'KTX', bus: 'autobús', flight: 'avión'})[by]} de ida y vuelta, alojamiento, comidas, transporte local y las entradas de la ruta sugerida.`, bookF: 'Vuelos: en las webs de las aerolíneas o en un buscador de vuelos. Los fines de semana y festivos suben de precio: reserva con tiempo.',
      book: 'Billetes: el KTX en KORAIL; los autobuses exprés en la terminal o en las webs de las compañías. Reserva con tiempo para fines de semana y festivos.', bookB: 'Billetes: los autobuses exprés en la terminal o en las webs de las compañías. Reserva con tiempo para fines de semana y festivos.',
      cta: 'Ver el coste completo (en inglés)', ctaS: 'Ver un plan de 3 días en Seúl con costes', cta5: c => `Ver un plan de 5 días en Seúl y ${c} con costes`, more: 'Otras rutas', hub: 'Transporte en Corea: precios de tren y autobús entre ciudades', hubP: 'Tarifas de KTX y autobús, tiempos y coste del viaje en las rutas más populares. Datos oficiales de transporte de Corea, actualizados automáticamente.',
      costH: '¿Cuánto cuesta un día en Corea?',
      costP: 'Por persona y día completo, dos personas en una habitación: alojamiento, comida, cena y transporte local. No incluye vuelos, entradas ni transporte entre ciudades.',
      lvl: {budget: 'Económico', standard: 'Estándar', comfort: 'Cómodo'}, city: 'Ciudad', note: 'Estimaciones con medias regionales (alojamiento de Yanolja Research, precios de comidas de la Agencia del Consumidor de Corea). El precio de tu día puede variar.',
      fx: d => `Tipo de cambio: tipo base de Seoul Money Brokerage, ${d}.`, upd: d => `Actualizado el ${d}.`, home: 'Hoolzzeok', all: 'Todas las rutas', itin: 'Itinerarios por Corea (en inglés)',
      foot: 'Hoolzzeok: calculadora del coste de un viaje a Corea. Los precios son estimaciones. Los enlaces de esta página no generan comisiones.',
      cH: c => `¿Cuánto cuesta un viaje a ${c}?`,
      cP: c => `Por persona y día en ${c}, dos personas en una habitación. No incluye vuelos, entradas ni transporte entre ciudades.`,
      rows: {stay: 'Alojamiento (habitación compartida)', food: 'Comida y cena', local: 'Transporte local', day: 'Por día'},
      cGo: 'Cómo llegar', cSee: 'Qué ver', cEat: 'Qué probar', cItin: 'Itinerarios con esta ciudad (en inglés)', cNote: 'Conviene saber', cAll: 'Coste diario en otras ciudades',
      hT: 'Planificador de viajes a Corea: costes, transporte e itinerarios | Hoolzzeok', hH: 'Planifica un viaje a Corea: cuánto cuesta, cómo moverte y qué ver',
      hD: 'Cuánto cuesta un viaje a Corea por persona, precios de KTX y autobús e itinerarios día a día por Seúl, Busan y Jeju. Gratis, sin registro y en euros.',
      hP: 'Gratis, sin registro y sin número de teléfono coreano. Costes en euros y dólares, con datos públicos de transporte y turismo de Corea.',
      hApp: 'Planificar mi viaje: 3 preguntas', hPlan: 'Planes listos con el coste por persona', hAll: 'Más itinerarios (en inglés)', hMonth: 'Este mes en Corea (en inglés)',
      desc8: {seoul: 'La capital de Corea: palacios de la dinastía Joseon, callejones de casas hanok, mercados y vistas nocturnas en una sola ciudad.', busan: 'Una ciudad portuaria de playas, mercados de pescado y barrios en las laderas.', jeju: 'El centro del norte de Jeju, con el aeropuerto: aquí empiezan la mayoría de los viajes.', gyeongju: 'Capital del reino de Silla durante mil años. Toda la ciudad es un museo al aire libre.', jeonju: 'La ciudad principal de Jeonbuk, famosa por su barrio de casas hanok y su comida.', gangneung: 'Playas del mar del Este, una calle del café y el milenario festival Danoje.'}},
    fr: {sb: ['bus', 'avion'], nm: (id, en) => ({seoul: 'Séoul'})[id] || en, money: v => `${krw(v)} (environ ${Math.round(v / D.fx.eur).toLocaleString('fr-FR')} €)`, hm: m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`,
      h1: (a, z) => `De ${a} à ${z} : comment y aller et combien ça coûte`,
      ktx: (t, d) => `KTX : ${t.n} trains par jour (premier ${t.first}, dernier ${t.last}), environ ${t.min < 60 ? `${t.min} min` : `${Math.floor(t.min / 60)} h ${String(t.min % 60).padStart(2, '0')}`}, aller simple adulte ${krw(t.fare)}. Horaires du ${d} (TAGO, ministère coréen des Transports).${stList(t, 'en') ? ` Gares à Séoul : ${stList(t, 'en')}.` : ''}`,
      ktxCut: 'Les tarifs du KTX ont baissé d’environ 10 % le 1er septembre 2026, avec la fusion KTX‑SRT (Séoul–Busan : 59 800 → 54 400 wons). Les anciens blogs peuvent afficher l’ancien prix.',
      bus: (x) => `Bus express/interurbain : ${x.up ? (x.ok ? `la plupart sont de classe supérieure (deluxe), ${krw(x.fare)} l’aller simple (le bus normal le moins cher, ${krw(x.cheap)}, ne circule que ${x.up} fois par jour)` : `classe supérieure environ ${krw(x.fare)} l’aller simple (estimation ; le bus normal le moins cher, ${krw(x.cheap)}, ne circule que ${x.up} fois par jour)`) : `à partir de ${krw(x.cheap)} l’aller simple`}${x.info ? `, ${x.info.n} bus par jour, environ ${Math.floor(x.info.min / 60)} h ${String(x.info.min % 60).padStart(2, '0')}` : ''}.`,
      fl: v => `Avion : environ ${krw(v)} aller-retour par personne en semaine, surcharge carburant et taxes d’aéroport comprises. Moins cher en promotion, plus cher le week-end et les jours fériés. Les trajets vers l’aéroport sont en plus.`, flI: a => ` Environ ${a.n} vols par jour (premier ${a.first}, dernier ${a.last}), ${Math.floor(a.min / 60)} h ${String(a.min % 60).padStart(2, '0')}.`,
      dist: km => `Distance par la route : environ ${km} km (estimation).`,
      island: 'Jeju est une île : on y va en avion (ou en ferry).',
      tripH: 'Un séjour d’une nuit, par personne', tripP: (tot, by) => `Environ ${tot} par personne pour 1 nuit et 2 jours avec un budget standard (deux personnes par chambre de motel) : ${({ktx: 'KTX', bus: 'bus', flight: 'avion'})[by]} aller-retour, hébergement, repas, transports locaux et entrées de l’itinéraire proposé.`, bookF: 'Vols : sur les sites des compagnies ou un comparateur. Les week-ends et jours fériés sont plus chers : réservez tôt.',
      book: 'Billets : le KTX sur KORAIL, les bus express à la gare routière ou sur les sites des compagnies. Réservez tôt pour les week-ends et jours fériés.', bookB: 'Billets : les bus express à la gare routière ou sur les sites des compagnies. Réservez tôt pour les week-ends et jours fériés.',
      cta: 'Voir le coût complet (en anglais)', ctaS: 'Voir un programme de 3 jours à Séoul avec les coûts', cta5: c => `Voir un programme de 5 jours à Séoul et ${c} avec les coûts`, more: 'Autres trajets', hub: 'Transports en Corée : prix du train et du bus entre les villes', hubP: 'Tarifs KTX et bus, durées et coût du séjour pour les trajets les plus courants. Données officielles de transport coréennes, mises à jour automatiquement.',
      costH: 'Combien coûte une journée en Corée ?',
      costP: 'Par personne pour une journée complète, deux personnes par chambre : hébergement, déjeuner, dîner et transports locaux. Vols, trajets entre villes et entrées des sites non compris.',
      lvl: {budget: 'Petit budget', standard: 'Standard', comfort: 'Confort'}, city: 'Ville', note: 'Estimations à partir de moyennes régionales (hébergement : Yanolja Research ; repas : Agence coréenne de la consommation). Le prix le jour J peut varier.',
      fx: d => `Taux de change : taux de référence de Seoul Money Brokerage, ${d}.`, upd: d => `Mis à jour le ${d}.`, home: 'Hoolzzeok', all: 'Tous les trajets', itin: 'Itinéraires en Corée (en anglais)',
      foot: 'Hoolzzeok : calculateur du coût d’un voyage en Corée. Les prix sont des estimations. Aucune commission sur les liens de cette page.',
      cH: c => `Combien coûte un voyage à ${c} ?`,
      cP: c => `Par personne et par jour à ${c}, deux personnes par chambre. Vols, trajets entre villes et entrées des sites non compris.`,
      rows: {stay: 'Hébergement (chambre partagée)', food: 'Déjeuner et dîner', local: 'Transports locaux', day: 'Par jour'},
      cGo: 'Comment y aller', cSee: 'À voir', cEat: 'À goûter', cItin: 'Itinéraires avec cette ville (en anglais)', cNote: 'Bon à savoir', cAll: 'Coût par jour dans les autres villes',
      hT: 'Préparer un voyage en Corée : budget, transports et itinéraires | Hoolzzeok', hH: 'Préparer un voyage en Corée : combien ça coûte, comment se déplacer, quoi voir',
      hD: 'Le coût d’un voyage en Corée par personne, les prix du KTX et des bus, et des itinéraires jour par jour (Séoul, Busan, Jeju). Gratuit, sans inscription.',
      hP: 'Gratuit, sans inscription ni numéro de téléphone coréen. Coûts en euros, à partir des données publiques coréennes de transport et de tourisme.',
      hApp: 'Préparer mon voyage : 3 questions', hPlan: 'Programmes prêts, avec le coût par personne', hAll: 'Plus d’itinéraires (en anglais)', hMonth: 'Ce mois-ci en Corée (en anglais)',
      desc8: {seoul: 'La capitale de la Corée : palais de la dynastie Joseon, ruelles de maisons hanok, marchés et vues nocturnes réunis dans une seule ville.', busan: 'Une ville portuaire de plages, de marchés aux poissons et de villages à flanc de colline.', jeju: 'Le centre du nord de Jeju, avec l’aéroport : la plupart des séjours commencent ici.', gyeongju: 'Capitale du royaume de Silla pendant mille ans. Toute la ville est un musée à ciel ouvert.', jeonju: 'La grande ville du Jeonbuk, connue pour son village de maisons hanok et sa cuisine.', gangneung: 'Les plages de la mer de l’Est, une rue des cafés et le festival Danoje, vieux de mille ans.'}},
    de: {sb: ['Bus', 'Flug'], nm: (id, en) => en, money: v => `${krw(v)} (ca. ${Math.round(v / D.fx.eur).toLocaleString('de-DE')} €)`, hm: m => m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std.${m % 60 ? ` ${m % 60} Min.` : ''}`,
      h1: (a, z) => `Von ${a} nach ${z}: Anreise und Kosten`,
      ktx: (t, d) => `KTX: ${t.n} Züge pro Tag (erster ${t.first}, letzter ${t.last}), ca. ${t.min < 60 ? `${t.min} Min.` : `${Math.floor(t.min / 60)} Std. ${String(t.min % 60).padStart(2, '0')} Min.`}, Erwachsene einfach ${krw(t.fare)}. Fahrplan vom ${d} (TAGO, koreanisches Verkehrsministerium).${stList(t, 'en') ? ` Bahnhöfe in Seoul: ${stList(t, 'en')}.` : ''}`,
      ktxCut: 'Seit dem 1. September 2026 (Fusion von KTX und SRT) sind die KTX-Preise um rund 10 % gesunken (Seoul–Busan: 59.800 → 54.400 Won). Ältere Blogs zeigen oft noch den alten Preis.',
      bus: (x) => `Express-/Überlandbus: ${x.up ? (x.ok ? `die meisten Busse sind Komfortklasse (Deluxe), ${krw(x.fare)} einfach (der günstigste Normalbus für ${krw(x.cheap)} fährt nur ${x.up}-mal am Tag)` : `Komfortklasse ca. ${krw(x.fare)} einfach (Schätzung; der günstigste Normalbus für ${krw(x.cheap)} fährt nur ${x.up}-mal am Tag)`) : `ab ${krw(x.cheap)} einfach`}${x.info ? `, ${x.info.n} Busse pro Tag, ca. ${Math.floor(x.info.min / 60)} Std. ${String(x.info.min % 60).padStart(2, '0')} Min.` : ''}.`,
      fl: v => `Flug: ca. ${krw(v)} hin und zurück pro Person an Wochentagen, inklusive Treibstoffzuschlag und Flughafengebühren. Im Angebot oft günstiger, an Wochenenden und Feiertagen teurer. Die Fahrt zum Flughafen kommt dazu.`, flI: a => ` Etwa ${a.n} Flüge pro Tag (erster ${a.first}, letzter ${a.last}), ${Math.floor(a.min / 60)} Std. ${String(a.min % 60).padStart(2, '0')} Min.`,
      dist: km => `Straßenentfernung ca. ${km} km (Schätzung).`,
      island: 'Jeju ist eine Insel: Man fliegt hin (oder nimmt die Fähre).',
      tripH: 'Eine Reise mit 1 Übernachtung, pro Person', tripP: (tot, by) => `Ca. ${tot} pro Person für 1 Nacht und 2 Tage mit Standardbudget (zwei Personen im Motelzimmer): ${({ktx: 'KTX', bus: 'Bus', flight: 'Flug'})[by]} hin und zurück, Unterkunft, Essen, Nahverkehr und Eintritte der vorgeschlagenen Route.`, bookF: 'Flüge: auf den Seiten der Airlines oder in einer Flugsuche buchen. Wochenenden und Feiertage sind teurer – früh buchen.',
      book: 'Tickets: KTX bei KORAIL, Expressbusse am Busbahnhof oder auf den Seiten der Busunternehmen. Für Wochenenden und Feiertage früh buchen.', bookB: 'Tickets: Expressbusse am Busbahnhof oder auf den Seiten der Busunternehmen. Für Wochenenden und Feiertage früh buchen.',
      cta: 'Gesamtkosten ansehen (auf Englisch)', ctaS: '3-Tage-Plan für Seoul mit Kosten ansehen', cta5: c => `5-Tage-Plan für Seoul und ${c} mit Kosten ansehen`, more: 'Weitere Strecken', hub: 'Verkehr in Korea: Zug- und Buspreise zwischen Städten', hubP: 'KTX- und Buspreise, Fahrzeiten und Reisekosten für beliebte Strecken. Aus offiziellen koreanischen Verkehrsdaten, automatisch aktualisiert.',
      costH: 'Was kostet ein Tag in Korea?',
      costP: 'Pro Person für einen vollen Tag, zwei Personen im Zimmer: Unterkunft, Mittag- und Abendessen und Nahverkehr. Flüge, Fahrten zwischen Städten und Eintritte nicht enthalten.',
      lvl: {budget: 'Sparsam', standard: 'Standard', comfort: 'Komfort'}, city: 'Stadt', note: 'Schätzungen aus regionalen Durchschnittswerten (Unterkunft: Yanolja Research; Essen: koreanische Verbraucherbehörde). Am Reisetag können die Preise abweichen.',
      fx: d => `Wechselkurs: Referenzkurs von Seoul Money Brokerage, ${d}.`, upd: d => `Aktualisiert am ${d}.`, home: 'Hoolzzeok', all: 'Alle Strecken', itin: 'Reiserouten für Korea (auf Englisch)',
      foot: 'Hoolzzeok: Reisekostenrechner für Korea. Die Preise sind Schätzungen. Keine Provision für Links auf dieser Seite.',
      cH: c => `Was kostet eine Reise nach ${c}?`,
      cP: c => `Pro Person und Tag in ${c}, zwei Personen im Zimmer. Flüge, Fahrten zwischen Städten und Eintritte nicht enthalten.`,
      rows: {stay: 'Unterkunft (Doppelzimmer geteilt)', food: 'Mittag- und Abendessen', local: 'Nahverkehr', day: 'Pro Tag'},
      cGo: 'Anreise', cSee: 'Sehenswürdigkeiten', cEat: 'Probieren', cItin: 'Reiserouten mit dieser Stadt (auf Englisch)', cNote: 'Gut zu wissen', cAll: 'Tageskosten in anderen Städten',
      hT: 'Koreareise planen: Kosten, Verkehr und Reiserouten | Hoolzzeok', hH: 'Koreareise planen: was sie kostet, wie man reist, was man sieht',
      hD: 'Was eine Koreareise pro Person kostet, Preise für KTX und Bus und Tagespläne für Seoul, Busan und Jeju. Kostenlos, ohne Anmeldung, in Euro.',
      hP: 'Kostenlos, ohne Anmeldung und ohne koreanische Telefonnummer. Kosten in Euro, aus öffentlichen koreanischen Verkehrs- und Tourismusdaten.',
      hApp: 'Reise planen: 3 Fragen', hPlan: 'Fertige Pläne mit Kosten pro Person', hAll: 'Mehr Reiserouten (auf Englisch)', hMonth: 'Diesen Monat in Korea (auf Englisch)',
      desc8: {seoul: 'Koreas Hauptstadt: Paläste der Joseon-Dynastie, Gassen mit Hanok-Häusern, Märkte und Nachtpanoramen in einer Stadt.', busan: 'Eine Hafenstadt mit Stränden, Fischmärkten und Hangdörfern.', jeju: 'Das Zentrum im Norden von Jeju mit dem Flughafen – hier beginnen die meisten Reisen.', gyeongju: 'Tausend Jahre lang Hauptstadt des Silla-Reichs. Die ganze Stadt ist ein Freilichtmuseum.', jeonju: 'Die größte Stadt von Jeonbuk, bekannt für ihr Hanok-Dorf und ihre Küche.', gangneung: 'Strände am Ostmeer, eine Kaffeestraße und das tausendjährige Danoje-Fest.'}},
    'zh-tw': {sb: ['巴士', '飛機'], nm: (id, en) => NM['zh-tw'][id] || en, money: v => `${krw(v)}（約NT$${Math.round(v / D.fx.twd).toLocaleString('en-US')}）`, hm: m => m < 60 ? `約${m}分鐘` : `約${Math.floor(m / 60)}小時${m % 60 ? m % 60 + '分' : ''}`,
      h1: (a, z) => `${a}到${z}怎麼去、要花多少`,
      ktx: (t, d) => `KTX：每天${t.n}班（首班${t.first}、末班${t.last}），約${t.min < 60 ? `${t.min}分鐘` : `${Math.floor(t.min / 60)}小時${t.min % 60 ? t.min % 60 + '分' : ''}`}，成人單程${krw(t.fare)}。${d}時刻表（國土交通部TAGO）。${stList(t, 'zt') ? `首爾端車站：${stList(t, 'zt')}。` : ''}`,
      ktxCut: '2026年9月1日KTX與SRT合併後，KTX票價平均調降約10%（首爾～釜山：59,800韓元→54,400韓元）。舊文章的票價可能已過時。',
      bus: (x) => `高速／市外巴士：${x.up ? (x.ok ? `多數班次為優等，單程${krw(x.fare)}（最便宜的一般${krw(x.cheap)}每天只有${x.up}班）` : `優等估算單程約${krw(x.fare)}（最便宜的一般${krw(x.cheap)}每天只有${x.up}班）`) : `單程${krw(x.cheap)}起`}${x.info ? `，每天${x.info.n}班，約${Math.floor(x.info.min / 60)}小時${x.info.min % 60 ? x.info.min % 60 + '分' : ''}` : ''}。`,
      fl: v => `飛機：平日來回每人約${krw(v)}（含燃油附加費與機場使用費）。特價時更便宜，週末和連假較貴。往返機場的交通費另計。`, flI: a => `每天約${a.n}班（首班${a.first}、末班${a.last}），約${Math.floor(a.min / 60)}小時${a.min % 60 ? a.min % 60 + '分' : ''}。`,
      dist: km => `道路距離約${km}公里（估算）。`, island: '濟州是島嶼，要搭飛機（或船）。',
      tripH: '兩天一夜每人費用', tripP: (tot, by) => `標準預算（兩人一間汽車旅館），兩天一夜每人約${tot}（來回${({ktx: 'KTX', bus: '巴士', flight: '飛機'})[by]}、住宿、餐費、當地交通與推薦路線的門票）。`, bookF: '機票：在航空公司網站或機票比價網站購買。週末和連假會變貴，請提早訂。',
      book: '車票：KTX在Korail購買，高速巴士在客運站或巴士公司網站購買。週末和連假請提早訂。', bookB: '車票：高速巴士在客運站或巴士公司網站購買。週末和連假請提早訂。',
      cta: '看這趟旅行的完整花費', ctaS: '看首爾3天行程與花費', more: '其他路線', hub: '韓國交通：城市間火車與巴士票價', hubP: '熱門路線的KTX與巴士票價、時間和旅行費用。數字來自韓國官方交通資料並自動更新。',
      costH: '韓國旅行一天要花多少？',
      costP: '兩人一間房，每人一整天：住宿、午餐、晚餐與當地交通。不含機票、城市間交通和門票。',
      lvl: {budget: '經濟', standard: '標準', comfort: '舒適'}, city: '城市', note: '依地區平均（Yanolja Research住宿、韓國消費者院外食價格）估算，當天價格可能不同。',
      fx: d => `匯率：首爾外匯經紀公司基準匯率（${d}，新台幣為約略換算）。`, upd: d => `${d}更新。`, home: 'Hoolzzeok', all: '全部路線', itin: '韓國自由行行程',
      foot: 'Hoolzzeok：韓國旅行費用計算。金額為估算。本頁連結不收取佣金。',
      cH: c => `${c}自由行要花多少錢？`,
      cP: c => `在${c}兩人一間房時，每人每天的費用。不含機票、城市間交通和門票。`,
      rows: {stay: '住宿（兩人一間）', food: '午餐和晚餐', local: '當地交通', day: '每天'},
      cGo: '怎麼去', cSee: '主要景點', cEat: '必吃', cItin: '包含這座城市的行程', cNote: '小提醒', cAll: '其他城市每日費用',
      hT: '韓國自由行規劃：花費、交通與行程 | Hoolzzeok', hH: '規劃韓國自由行：要花多少、怎麼移動、去哪裡',
      hD: '韓國自由行每人要花多少、KTX和巴士票價、首爾、釜山、濟州每天的行程。免費、不用註冊，用新台幣顯示。',
      hP: '免費、不用註冊、不需要韓國手機號碼。依韓國公共交通與觀光資料，用新台幣顯示費用。',
      hApp: '回答3個問題，規劃旅行', hMonth: '本月韓國'}};
  // v253: 간체 중국어 — 번체 문구를 OpenCC(tw→cn)로, 돈은 위안화
  { let CN = null; try { CN = require('opencc-js').Converter({from: 'twp', to: 'cn'}); } catch (e) {}
    if (CN) { const CNF = t => t.replace(/连假/g, '节假日'); const conv = v => typeof v === 'string' ? CNF(CN(v)) : typeof v === 'function' ? (...a) => CNF(CN(String(v(...a)))) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
      const d = {}; for (const [k, v] of Object.entries(L['zh-tw'])) d[k] = conv(v);
      Object.assign(d, {money: v => `${krw(v)}（约${Math.round(v / D.fx.cny).toLocaleString('en-US')}元）`, fx: x => `汇率：首尔外汇经纪公司基准汇率（${x}）。`,
        hD: '韩国自由行每人要花多少、KTX和巴士票价、首尔、釜山、济州每天的行程。免费、不用注册，用人民币显示。',
        hP: '免费、不用注册、不需要韩国手机号码。依据韩国公共交通与旅游数据，用人民币显示费用。'});
      L['zh-cn'] = d; HREFL['zh-cn'] = 'zh-Hans';
      BTX['zh-cn'] = conv(BTX['zh-tw']); for (const v of Object.values(TERM)) v['zh-cn'] = conv(v['zh-tw']); } }
  const LQ = lg => lg === 'zh-cn' ? 'zh' : /^(es|fr|de)$/.test(lg) ? 'en' : lg;
  const QQ = lg => lg === 'zh-cn' ? 'zh' : lg;   // v295: 3문항 일정(?qt=)은 스페인어·프랑스어·독일어도 됨(site/i18n). 계산기(?from=)는 아직 영어
  const IL = lg => /^(es|fr|de)$/.test(lg) ? 'en' : lg;   // v254: 일정 페이지는 앱이 이 언어를 몰라 영어로 연결
  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Segoe UI","Hiragino Sans","PingFang TC","Noto Sans",system-ui,sans-serif}
header{border-bottom:1px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}h1{font-size:28px;line-height:1.35;margin:0 0 12px;text-wrap:balance}h2{font-size:21px;margin:32px 0 10px}p{margin:0 0 12px;color:var(--body)}
td small[lang=ko]{display:block;margin-top:2px;font-size:14px;color:var(--body);word-break:keep-all}ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:8px}.wrap{overflow-x:auto;margin:8px 0 14px}table{border-collapse:collapse;width:100%;font-size:16px}th,td{border-bottom:1px solid var(--line);padding:9px 8px;text-align:left}@media(max-width:420px){table{font-size:14.5px}th,td{padding:8px 5px}.n small.lc{white-space:normal;text-wrap:balance}}td.n,th.n{white-space:nowrap}.n small.lc{display:block;font-size:13px;color:var(--body);font-weight:400}th:first-child,td:first-child{padding-left:0}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}th{color:var(--teal)}
.key{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 8px;padding:0;list-style:none}.key li{margin:0;background:#fff;border-radius:16px;padding:13px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.key li:last-child:nth-child(odd){grid-column:1/-1}.key span{display:block;font-size:14px;color:#5D6672}.key b{display:block;font-size:19px;line-height:1.35;color:var(--ink)}.key small{display:block;font-size:13.5px;line-height:1.45}
.cta{display:inline-block;background:var(--teal);color:#fff!important;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700;margin:10px 0}.links a,main a{color:var(--teal)}
p.links{display:flex;flex-wrap:wrap;gap:8px}p.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-size:16px;font-weight:600;line-height:1.35}h2 a{text-decoration:none}.cards{list-style:none;padding:0;margin:4px 0 8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.cards li{margin:0}.cards a{display:block;text-decoration:none;color:var(--ink)}.cards img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;background:var(--line);margin-bottom:6px}.cards b{display:block;font-size:16px;line-height:1.4}.cards span{font-size:15px;color:var(--body);font-variant-numeric:tabular-nums}@media(min-width:640px){.cards{grid-template-columns:repeat(4,minmax(0,1fr))}.cards.c3{grid-template-columns:repeat(3,minmax(0,1fr))}}h1{word-break:keep-all;overflow-wrap:anywhere}.note{font-size:14px;color:#5D6672}
.nx,.trm,details.tt{background:#fff;border-radius:16px;margin:0 0 10px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.nx{padding:14px}.nx>b{display:block;font-size:16px;color:var(--teal);margin-bottom:4px}.nx dl{margin:0}.nx div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 12px}.nx dt{color:var(--body);font-size:16px}.nx dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}.nx dd small{font-weight:600;color:var(--teal);margin-right:4px}.trm{padding:4px 14px}.trm div{padding:10px 0}.trm div+div{border-top:1px solid var(--line)}.trm dt{font-size:14px;color:#5D6672}.trm dd{margin:0}.trm b,.trm span,.trm small{display:block;line-height:1.5}.trm span,.trm small{font-size:15px;color:var(--body)}details.tt{padding:0 14px}details.tt summary{cursor:pointer;padding:13px 0;font-weight:700;min-height:48px}.tm{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:4px 8px;padding-bottom:14px;color:var(--body);font-size:16px;font-variant-numeric:tabular-nums}
footer{border-top:1px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;
  const url = (lg, rest) => `${SITE}/${lg}/${rest}`;
  const alts = rest => Object.keys(L).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l, rest)}">`).join('') + (rest === '' ? `<link rel="alternate" hreflang="ko" href="${SITE}/">` : '') + `<link rel="alternate" hreflang="x-default" href="${url('en', rest)}">`;
  const shell = (lg, title, desc, rest, body, ld) => `<!doctype html>
<html lang="${HREFL[lg]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url(lg, rest)}">${alts(rest)}
<meta property="og:type" content="article"><meta property="og:image" content="${OGI(lg)}"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="Hoolzzeok"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}<style>${css}</style></head>
<body><header><a href="${/^(es|fr|de)$/.test(lg) ? `/${lg}/` : `/?lang=${LQ(lg)}`}">Hoolzzeok</a></header><main>${body.replace(/<p class="links">[\s\S]*?<\/p>/g, m => m.replace(/<\/a> · <a/g, '</a><a'))}</main><footer>${esc(L[lg].foot)}</footer></body></html>`;
  const urls = [];
  /* v278 답 먼저: 걸리는 시간·요금(내 나라 돈도)·편수를 맨 위 칸으로 */
  const K = {en: {ow: 'one way', d: n => `${n} a day`, bus: 'Express bus', fly: 'Flight', rt: 'weekday round trip, fees included', rl: 'low fare round trip, fees included', tr: '1-night trip', pp: 'per person, stay and meals included'},
    ja: {ow: '片道', d: n => `1日${n}本`, bus: '高速バス', fly: '飛行機', rt: '平日往復、燃油・空港使用料込み', rl: '安い運賃の往復、燃油・空港使用料込み', tr: '1泊2日の費用', pp: '1人、宿泊・食事込み'},
    es: {ow: 'solo ida', d: n => `${n} al día`, bus: 'Autobús exprés', fly: 'Avión', rt: 'ida y vuelta entre semana, tasas incluidas', rl: 'ida y vuelta en tarifa baja, tasas incluidas', tr: 'Viaje de 1 noche', pp: 'por persona, con alojamiento y comidas'},
    fr: {ow: 'aller simple', d: n => `${n} par jour`, bus: 'Bus express', fly: 'Avion', rt: 'aller-retour en semaine, taxes comprises', rl: 'aller-retour au tarif bas, taxes comprises', tr: 'Voyage 1 nuit', pp: 'par personne, hébergement et repas compris'},
    de: {ow: 'einfache Fahrt', d: n => `${n} pro Tag`, bus: 'Expressbus', fly: 'Flug', rt: 'hin und zurück, wochentags, inkl. Gebühren', rl: 'hin und zurück, günstiger Tarif, inkl. Gebühren', tr: 'Reise mit 1 Nacht', pp: 'pro Person, inkl. Unterkunft und Essen'},
    'zh-tw': {ow: '單程', d: n => `每天${n}班`, bus: '高速巴士', fly: '飛機', rt: '平日來回，含燃油與機場費', rl: '低價票來回，含燃油與機場費', tr: '兩天一夜花費', pp: '每人，含住宿和餐費'},
    'zh-cn': {ow: '单程', d: n => `每天${n}班`, bus: '高速巴士', fly: '飞机', rt: '平日往返，含燃油与机场费', rl: '低价票往返，含燃油与机场费', tr: '两天一夜花费', pp: '每人，含住宿和餐费'}};
  const card3 = (a, b, c) => `<li><span>${esc(a)}</span><b>${esc(b)}</b><small>${esc(c)}</small></li>`;
  const two = t => { const m = String(t).match(/^(.*?)\s*[（(](.*)[）)]$/); return m ? [m[1], m[2]] : [t, '']; };
  for (const r of D.routes) for (const [x, y, g] of [[r.a, r.z, r.go], [r.z, r.a, r.back]]) { const c = CHK.r[[x, y].sort().join('|')]; if (c && g.bus && !g.bus.info) { g.bus.info = {n: c.n, min: c.min}; g.chk = c; } }   // v303
  const RT = (a, z) => { const r = D.routes.find(r => r.a === a && r.z === z); return r ? {...r.go, fl: r.flight ? r.flight.rt / 2 : 0} : null; }, APF = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'airport_facts.json'), 'utf8')).icn, APA = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'airport_facts.json'), 'utf8')), termH = (lg, k) => { const v = TERM[k]; if (!v) throw new Error('터미널 이름 없음 ' + k); return `<b>${esc(v[lg] || v.en)}</b><span lang="ko">${esc(v.ko)}</span>${v.st ? `<small>${esc(BTX[lg][v.st])}</small>` : ''}`; };
  for (const c of D.cities) if (c.trip && new Set(c.trip.all).size > 1) throw new Error('수준마다 타는 것이 다름: ' + c.id + ' ' + c.trip.all);
  for (const [lg, T] of Object.entries(L)) {
    const CX = CITY_EXTRA.X[lg], HX = HUB_EXTRA({lg, esc, won: krw, money: T.money, mcell, nm: T.nm, city: id => D.cities.find(c => c.id === id), route: RT, air: APF, seol: `/${IL(lg)}/korea-lunar-new-year/`, L7: Object.assign(d => d, {mo: CX.mo, pal: CX.n.pal, mus: (m => m[lg] || (ZTW ? ZTW(m['zh-cn']).replace(/臺/g, '台') : ''))(D.cities.find(c => c.id === 'seoul').x.notes.mus)})}), faqLd = a => ({'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.map(([q, x]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: x}}))});
    const itF = path.join(OUT, IL(lg), 'korea-itinerary', 'index.html'), itH = fs.existsSync(itF) ? fs.readFileSync(itF, 'utf8') : '';
    const trips = Object.keys(QCARD).filter(k => /^(4-days-seoul|5-days-seoul-busan|5-days-jeju|7-days-seoul-busan)$/.test(k)).map(k => { if (QC[lg]) return [...QC[lg][k], `/?qt=${QCARD[k]}&amp;lang=${lg}`]; const m = itH.match(new RegExp(`<li><a href="(/${lg}/korea-itinerary/${k}/)">.*?<b>(.*?)</b><span>(.*?)</span>`)); if (!m) throw new Error('일정 카드 없음 ' + lg + ' ' + k); return [m[2].replace(/&amp;/g, '&'), m[3], m[1]]; });
    const base = path.join(OUT, lg, 'korea-transport'); fs.rmSync(base, {recursive: true, force: true}); fs.mkdirSync(base, {recursive: true});
    const list = [];
    const ITIN = fs.existsSync(path.join(OUT, IL(lg), 'korea-itinerary')) ? fs.readdirSync(path.join(OUT, IL(lg), 'korea-itinerary')).filter(x => /^\d+-days-/.test(x) && !/noindex/.test(fs.readFileSync(path.join(OUT, IL(lg), 'korea-itinerary', x, 'index.html'), 'utf8'))) : [];
    const itT = x => { try { const h = fs.readFileSync(path.join(OUT, IL(lg), 'korea-itinerary', x, 'index.html'), 'utf8').match(/<h1[^>]*>([^<]+)<\/h1>/); return h ? h[1].replace(/&amp;/g, '&') : x.replace(/-/g, ' '); } catch (e) { return x.replace(/-/g, ' '); } };
    for (const r of D.routes) for (const [x, y, g] of [[r.a, r.z, r.go], [r.z, r.a, r.back]]) {
      const an = T.nm(x, x === r.a ? r.aen : r.zen), zn = T.nm(y, y === r.a ? r.aen : r.zen), slug = `${x}-to-${y}`, rest = `korea-transport/${slug}/`;
      const lines = [];
      if (g.train) { lines.push(g.train.src === 'korail' ? T.ktx(g.train, '@@').replace(/[^.。]*@@[^.。]*[.。]/, KRT[lg]) : T.ktx(g.train, td)); if (SUSEO.has(x === 'seoul' ? y : x) && [x, y].includes('seoul')) lines.push(SRT[lg]); }
      if (g.bus) { lines.push(T.bus(g.bus)); }
      if (r.flight) { lines.push((r.flight.low ? FLL[lg](r.flight.rt) : T.fl(r.flight.rt)) + (g.air ? T.flI(g.air) : '')); }
      if (!lines.length) continue;
      const tot = T.money(x === r.a ? r.trip.total : r.trip.back);
      /* v292: '서울에서 부산: KTX 2시간 40분 ₩54,400, 버스 ₩29,100'처럼 답이 제목에 보이게. 길면 첫 방법만 */
      const Q = SN[lg], hmL = T.hm || hm, bf = g.bus && krw(g.bus.up ? g.bus.fare : g.bus.cheap), cap = t => /^(en|es|fr|de)$/.test(lg) ? t[0].toUpperCase() + t.slice(1) : t;
      const seg = [g.train && ['KTX', g.train.min, krw(g.train.fare), T.money(g.train.fare)], g.bus && [T.sb[0], g.bus.info && g.bus.info.min, bf, g.train ? bf : T.money(g.bus.up ? g.bus.fare : g.bus.cheap)], !g.train && !g.bus && r.flight && [T.sb[1], g.air && g.air.min, '~' + krw(r.flight.rt / 2), '~' + T.money(r.flight.rt / 2)]].filter(Boolean);
      const tp = seg.map((x, i) => [x[0], !i && x[1] ? hmL(x[1]) : '', x[2]].filter(Boolean).join(' ')), tt = n => Q.pre(an, zn) + tp.slice(0, n).join(Q.sep) + ' | Hoolzzeok';
      const title = WID(tt(2)) <= 64 ? tt(2) : tt(1);
      const stop = Q.sp ? '.' : '。', dl = Q.low(an, zn) + seg.map((x, i) => (i ? cap(x[0]) : x[0]) + ' ' + [x[1] ? hmL(x[1]) : '', x[3]].filter(Boolean).join(Q.sep)).join(stop + Q.sp) + stop, dt = dl + Q.tail(two(tot)[1].split(' / ')[0]);
      const desc = WID(dt) <= 160 ? dt : dl;
      const RX = ROUTE_EXTRA({lg, x, y, an, zn, esc, won: krw, dur: HX.dur, A: APA, icnN: y === 'jeju' ? D.icn.to : 0, sale: D.sale, ktx: g.train, chk: g.chk && g.chk.term ? g.chk : null, chkAsof: CHK.asof, term: k => termH(lg, k), apUrl: `/${lg}/korea-airport-transfer/`});
      const qt = `/?from=${x}&to=${y}&nights=1&people=2&ez=1&m=${r.island ? 'flight' : 'transit'}&s=standard&th=p&lang=${LQ(lg)}`;
      const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: T.h1(an, zn), url: url(lg, rest), dateModified: today, inLanguage: HREFL[lg]};
      list.push({slug, an, zn, kf: g.train ? g.train.fare : 0, bf: g.bus ? (g.bus.up ? g.bus.fare : g.bus.cheap) : 0, ff: r.flight ? r.flight.rt / 2 : 0, kt: g.train ? g.train.min : 0, bt: g.bus && g.bus.info && g.bus.info.min < 1e8 ? g.bus.info.min : 0, ft: g.air ? g.air.min : 0});
      const k = K[lg], sep = /ja|zh/.test(lg) ? '、' : ', ', cards = [];
      if (g.train) cards.push(card3('KTX', (T.hm || hm)(g.train.min), `${k.ow} ${T.money(g.train.fare)}${sep}${k.d(g.train.n)}`));
      if (g.bus) cards.push(card3(k.bus, g.bus.info && g.bus.info.min < 1e8 && g.bus.info.min > 0 ? (T.hm || hm)(g.bus.info.min) : krw(g.bus.up ? g.bus.fare : g.bus.cheap), `${k.ow} ${T.money(g.bus.up ? g.bus.fare : g.bus.cheap)}${g.bus.info ? sep + k.d(g.bus.info.n) : ''}`));
      if (r.flight && g.air) cards.push(card3(k.fly, (T.hm || hm)(g.air.min), `${r.flight.low ? k.rl : k.rt} ${T.money(r.flight.rt)}${sep}${k.d(g.air.n)}`));
      else if (r.flight) { const [w, f] = two(T.money(r.flight.rt)); cards.push(card3(k.fly, w, [f, r.flight.low ? k.rl : k.rt].filter(Boolean).join(sep))); }
      { const [w, f] = two(tot); cards.push(card3(k.tr, w, [f, k.pp].filter(Boolean).join(sep))); }
      const body = `<h1>${esc(T.h1(an, zn))}</h1>
<ul class="key">${cards.join('')}</ul>
<p><a class="cta" href="${esc(qt)}">${esc(T.cta)}</a></p>
<ul>${lines.map(t => `<li>${esc(t)}</li>`).join('')}${r.island ? `<li>${esc(RX.ferry || T.island)}</li>` : `<li>${esc(T.dist(r.km))}</li>`}</ul>
<p>${esc(r.island ? T.bookF : (r.go && r.go.train) || !T.bookB ? T.book : T.bookB)}</p>${g.train && T.ktxCut ? `<p class="note">${esc(T.ktxCut)}</p>` : ''}
${RX.mid}
${ttFor(lg, g, an, zn, `${x}>${y}`)}
${cityPhoto(lg, y, zn)}
<h2>${esc(T.tripH)}</h2><p>${esc(T.tripP(tot, r.trip.by))}</p>
${(z => z.length ? `<h2>${esc(T.cItin)}</h2><p class="links">${z.map(i => `<a href="/${IL(lg)}/korea-itinerary/${i}/">${esc(itT(i))}</a>`).join(' · ')}</p>` : '')(ITIN.filter(i => { const c = i.split('-').slice(2); return c.includes(y) && (y !== 'seoul' || c.includes(x) || x === 'sokcho' || x === 'yeosu' || x === 'andong'); }).slice(0, 4))}
<h2>${esc(T.more)}</h2><p class="links">@@MORE@@</p>
<p class="links"><a href="/${lg}/korea-transport/">${esc(T.all)}</a> · <a href="/${lg}/korea-travel-cost/${CITIES.includes(y) ? y + '/' : ''}">${esc(CITIES.includes(y) ? HX.cl(zn) : T.costH)}</a> · <a href="/${IL(lg)}/korea-itinerary/">${esc(T.itin)}</a></p>
<p class="note">${esc(T.fx(D.fx.date))} ${esc(T.upd(today))}</p>`;
      list[list.length - 1].body = body; list[list.length - 1].title = title; list[list.length - 1].desc = desc; list[list.length - 1].ld = ld; list[list.length - 1].rest = rest;
    }
    for (const it of list) {
      const more = list.filter(o => o.slug !== it.slug).map(o => `<a href="/${lg}/korea-transport/${o.slug}/">${esc(o.an)} → ${esc(o.zn)}</a>`).join(' · ');
      fs.mkdirSync(path.join(base, it.slug), {recursive: true});
      fs.writeFileSync(path.join(base, it.slug, 'index.html'), shell(lg, it.title, it.desc, it.rest, it.body.replace('@@MORE@@', more), it.ld));
      urls.push(url(lg, it.rest));
    }
    const TH = HX.transport(), [hT, hDe] = HX.title();
    const hub = `<h1>${esc(T.hub)}</h1><p>${esc(T.hubP)}</p><p><a class="cta" href="/?lang=${QQ(lg)}&amp;qt=new">${esc(T.hApp)}</a></p><div class="wrap"><table><thead><tr><th style="font-weight:400;color:var(--body)">${esc(K[lg].ow)}</th>${['KTX', T.sb[0][0].toUpperCase() + T.sb[0].slice(1), T.sb[1][0].toUpperCase() + T.sb[1].slice(1)].map(h => `<th class="n">${esc(h)}</th>`).join('')}</tr></thead><tbody>${list.map(o => `<tr><td><a href="/${lg}/korea-transport/${o.slug}/">${esc(o.an)} → ${esc(o.zn)}</a></td>${[[o.kf, o.kt], [o.bf, o.bt], [o.ff, o.ft]].map(([v, t], i) => `<td class="n">${v ? (i === 2 ? '~' : '') + krw(v) : '–'}${v && t ? `<small class="lc">${esc(HX.dur(t))}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${T.ktxCut ? `<p class="note">${esc(T.ktxCut)}</p>` : ''}
${TH.html}
<p class="links"><a href="/${lg}/korea-travel-cost/">${esc(T.costH)}</a> · <a href="/${IL(lg)}/korea-itinerary/">${esc(T.itin)}</a></p>
${TH.src}<p class="note">${esc(T.upd(today))}</p>`;
    fs.writeFileSync(path.join(base, 'index.html'), shell(lg, hT, hDe, 'korea-transport/', hub, faqLd(TH.faq))); urls.push(url(lg, 'korea-transport/'));
    // 하루 경비
    const cdir = path.join(OUT, lg, 'korea-travel-cost'); fs.rmSync(cdir, {recursive: true, force: true}); fs.mkdirSync(cdir, {recursive: true});
    const rows = D.cities.map(c => `<tr><td>${esc(T.nm(c.id, c.en))}</td>${['budget', 'standard', 'comfort'].map(k => mcell(T.money(c.r[k].day))).join('')}</tr>`).join('');
    const faq = {'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{'@type': 'Question', name: T.costH, acceptedAnswer: {'@type': 'Answer', text: `${T.costP} ${D.cities.map(c => `${T.nm(c.id, c.en)}: ${T.money(c.r.standard.day)}`).join(', ')}.`}}]};
    const CO = HX.cost(trips); faq.mainEntity.push(...faqLd(CO.faq).mainEntity);
    const Q0 = SN[lg], days = D.cities.map(c => c.r.standard.day), cv = (v, f) => (f(v / (Q0.cur === 'jpy' ? D.fx.jpy100 / 100 : D.fx[Q0.cur]) / Q0.st) * Q0.st).toLocaleString('en-US');
    const hubT = Q0.ht(Q0.rg(cv(Math.min(...days), Math.floor), cv(Math.max(...days), Math.ceil))), hubD = Q0.hd(['seoul', 'busan', 'jeju', 'gyeongju'].map(id => D.cities.find(c => c.id === id)).filter(Boolean).map(c => `${T.nm(c.id, c.en)} ${krw(c.r.standard.day)}`).join(Q0.sep));
    const cbody = `<h1>${esc(T.costH)}</h1><p>${esc(T.costP)}</p>
<div class="wrap"><table><thead><tr><th>${esc(T.city)}</th>${['budget', 'standard', 'comfort'].map(k => `<th class="n">${esc(T.lvl[k])}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
<p class="note">${esc(T.note)}</p>
${incHtml(lg, T.lvl)}
<p><a class="cta" href="/?lang=${QQ(lg)}&amp;qt=new">${esc(T.hApp)}</a></p>
${CO.html}
<p class="links"><a href="/${lg}/korea-transport/">${esc(T.hub)}</a> · <a href="/${IL(lg)}/korea-itinerary/">${esc(T.itin)}</a></p>
<p class="note">${esc(T.fx(D.fx.date))} ${esc(T.upd(today))}</p>`;
    fs.writeFileSync(path.join(cdir, 'index.html'), shell(lg, hubT + ' | Hoolzzeok', hubD, 'korea-travel-cost/', cbody, faq)); urls.push(url(lg, 'korea-travel-cost/'));
    // v252: 도시별 경비 페이지(외국인이 'busan trip cost'처럼 찾는 말) — 숫자는 위와 같은 calcBudget
    const r1k = v => Math.round(v / 1000) * 1000;
    const twc = t => lg === 'zh-tw' && ZTW ? ZTW(t) : t;
    for (const c of D.cities) {
      const cn = T.nm(c.id, c.en), rest = `korea-travel-cost/${c.id}/`;
      const row = (k, f) => `<tr><td>${esc(T.rows[k])}</td>${['budget', 'standard', 'comfort'].map(x => mcell(T.money(f(c.r[x])))).join('')}</tr>`;
      const tbl = `<div class="wrap"><table><thead><tr><th></th>${['budget', 'standard', 'comfort'].map(k => `<th class="n">${esc(T.lvl[k])}</th>`).join('')}</tr></thead><tbody>${row('stay', x => r1k(x.lodging))}${row('food', x => x.food)}${row('local', x => x.local)}<tr><th>${esc(T.rows.day)}</th>${['budget', 'standard', 'comfort'].map(x => mcell(T.money(c.r[x].day), 'th')).join('')}</tr></tbody></table></div>`;
      const rts = D.routes.filter(r => r.z === c.id || r.a === c.id).slice(0, 3).map(r => { const [x, y] = r.z === c.id ? [r.a, r.z] : [r.z, r.a]; const g = r.z === c.id ? r.go : r.back; return `<li><a href="/${lg}/korea-transport/${x}-to-${y}/">${esc(T.nm(x, x === r.a ? r.aen : r.zen))} → ${esc(cn)}</a>${/^(ja|zh)/.test(lg) ? '：' : lg === 'fr' ? '\u00a0: ' : ': '}${esc(HX.go({...g, fl: r.flight ? r.flight.rt / 2 : 0}))}</li>`; });
      const desc = T.desc8 ? T.desc8[c.id] : (c.desc && (lg === 'en' ? c.desc.en : lg === 'ja' ? c.desc.ja : c.desc.zh)) || HX.ds(c.id);
      const kn = t => ` <small lang="ko" style="font-size:14px;white-space:nowrap">${esc(t)}</small>`;   // v291: 지도에 붙여 넣거나 보여 줄 한국어 이름
      const spots = c.spots.map(x => [(lg === 'en' || T.desc8) ? x.en : lg === 'ja' ? x.ja : twc(x.zh), x.ko]).filter(x => x[0]);
      const its = ITIN.filter(x => x.split('-').slice(2).includes(c.id)).slice(0, 4);
      const qp = /^(es|fr|de)$/.test(lg) && {busan: 'food', jeju: 'nature', gyeongju: 'history', jeonju: 'history', gangneung: 'nature'}[c.id];   // v295: 이 도시들은 그 말로 된 5일 일정으로
      const qt = c.id === 'seoul' ? `/?qt=3.food.standard&lang=${QQ(lg)}` : qp ? `/?qt=5.${qp}.standard.${c.id}&lang=${lg}` : `/?from=seoul&to=${c.id}&nights=1&people=2&ez=1&s=standard&th=p&lang=${LQ(lg)}`;   // v279: 서울 하루 경비를 보던 사람을 '부산→서울'로 보내던 것 → 서울 3일 일정
      /* v272: 부산처럼 확인한 실용 정보(패스·공항 교통·지하철·현금)가 있는 도시는 표 아래에 한 묶음 — guide/city_facts.json(출처·기준일 포함) */
      const CF = (CITY_FACTS[c.id] || {})[lg];
      /* v273·v291: 3박 4일 총액 = 계산기의 3박 4일 값(방 3밤, 점심 4번·저녁 3번, 시내 교통 4일). 번체는 참고 항공권(CF.air, 대만달러)까지 */
      const gnd = x => c.r[x].t4;   // 계산기 3박 4일 값 그대로(점심 4·저녁 3)
      const r100 = v => (Math.round(v / 100) * 100).toLocaleString('en-US'), lv3 = ['budget', 'standard', 'comfort'];
      const TOT = {
        'zh-tw': () => `4天3夜總共要多少？（每人，兩人一間房）${lv3.map(x => `${T.lvl[x]}約NT$${r100(gnd(x) / D.fx.twd + CF.air[0])}～${r100(gnd(x) / D.fx.twd + CF.air[1])}`).join('、')}。含台灣來回機票約NT$${CF.air[0].toLocaleString('en-US')}～${CF.air[1].toLocaleString('en-US')}（參考），不含購物、門票和機場交通。`,
        'zh-cn': () => `4天3晚总共要多少？（每人，两人一间房，不含机票）${lv3.map(x => `${T.lvl[x]}${T.money(gnd(x))}`).join('、')}。不含购物、门票和机场交通。`,
        en: () => `Total for 4 days, 3 nights (per person, two sharing a room, no flights): ${lv3.map(x => `${T.lvl[x].toLowerCase()} ${T.money(gnd(x))}`).join(', ')}. Shopping, admissions and the airport transfer are extra.`,
        ja: () => `3泊4日の合計（1人分、2人1室、航空券は別）：${lv3.map(x => `${T.lvl[x]} ${T.money(gnd(x))}`).join('、')}。買い物・入場料・空港からの移動は別です。`};
      const cfH = CF ? `<h2>${esc(CF.h)}</h2><ul>${[...(TOT[lg] ? [TOT[lg]()] : []), ...CF.li].map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">${esc(CF.src)}</p>` : '';
      const tw = t => (ZTW ? ZTW(t) : t).replace(/臺/g, '台').replace(/后苑/g, '後苑');
      const EX = CITY_EXTRA({lg, id: c.id, cn, money: T.money, mcell, esc, tw, v: {...c.x, notes: Object.fromEntries(Object.entries(c.x.notes).map(([k, o]) => [k, {...o, 'zh-tw': tw(o['zh-cn'])}]))}});   // v297
      const body = `<h1>${esc(T.cH(cn))}</h1>${desc ? `<p>${esc(twc(desc))}</p>` : ''}<p>${esc(T.cP(cn))}</p>${tbl}<p class="note">${esc(T.note)}</p>
${incHtml(lg, T.lvl)}
${cityPhoto(lg, c.id, cn)}
<p><a class="cta" href="${esc(qt)}">${esc(c.id === 'seoul' ? T.ctaS : qp ? T.cta5(T.nm(c.id, c.en)) : T.cta)}</a></p>
${EX.fees}
${EX.food}
${EX.rooms}
${cfH}
${HX.trip(c, T.lvl)}
${rts.length ? `<h2>${esc(T.cGo)}</h2><ul>${rts.join('')}</ul>` : ''}
${spots.length ? `<h2>${esc(T.cSee)}</h2><ul>${spots.map(x => `<li>${esc(x[0])}${kn(x[1])}</li>`).join('')}</ul>` : ''}
${lg === 'en' && c.musts.length ? `<h2>${esc(T.cEat)}</h2><ul>${c.musts.map(x => `<li>${esc(x[0])}${kn(x[1])}</li>`).join('')}</ul>` : ''}
${lg === 'en' && c.note ? `<h2>${esc(T.cNote)}</h2><p>${esc(c.note)}</p>` : ''}
${its.length ? `<h2>${esc(T.cItin)}</h2><p class="links">${its.map(x => `<a href="/${IL(lg)}/korea-itinerary/${x}/">${esc(itT(x))}</a>`).join(' · ')}</p>` : ''}
<h2>${esc(T.cAll)}</h2><p class="links">${D.cities.filter(o => o.id !== c.id).map(o => `<a href="/${lg}/korea-travel-cost/${o.id}/">${esc(T.nm(o.id, o.en))}</a>`).join(' · ')}</p>
<p class="note">${esc(T.fx(D.fx.date))} ${esc(T.upd(today))}</p>`;
      const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: T.cH(cn), url: url(lg, rest), dateModified: today, inLanguage: HREFL[lg], about: {'@type': 'City', name: c.en}};
      fs.mkdirSync(path.join(cdir, c.id), {recursive: true});
      fs.writeFileSync(path.join(cdir, c.id, 'index.html'), shell(lg, Q0.ct(cn, two(T.money(c.r.standard.day))[1].split(' / ')[0]) + ' | Hoolzzeok', Q0.cd(cn, T.money(c.r.standard.day), krw(c.r.budget.day), krw(c.r.comfort.day)), rest, body, ld)); urls.push(url(lg, rest));
    }
    // 도시 링크를 하루 경비 표에 연결
    { const f = path.join(cdir, 'index.html'); let h = fs.readFileSync(f, 'utf8'); for (const c of D.cities) h = h.replace(`<tr><td>${esc(T.nm(c.id, c.en))}</td>`, `<tr><td><a href="/${lg}/korea-travel-cost/${c.id}/">${esc(T.nm(c.id, c.en))}</a></td>`); fs.writeFileSync(f, h); }
    /* v302: 일정 목록 쪽(build_trip이 만든 카드)을 날수로 묶고, 며칠이 필요한지·두 번째 도시 고르기를 붙임 */
    if (IL(lg) === lg && itH && !itH.includes('"ItemList"')) { const IT = HX.itin(), m = itH.match(/<ul class="cards">([\s\S]*?)<\/ul>/); if (!m) throw new Error('일정 목록 쪽 카드 없음 ' + lg);
      const li = m[1].match(/<li>[\s\S]*?<\/li>/g), by = {}; for (const x of li) { const n = +x.match(/korea-itinerary\/(\d+)-days/)[1]; (by[n] = by[n] || []).push(x); }
      const ld = {'@context': 'https://schema.org', '@graph': [{'@type': 'ItemList', itemListElement: li.map((x, i) => ({'@type': 'ListItem', position: i + 1, url: SITE + x.match(/href="([^"]+)"/)[1], name: x.match(/<b>(.*?)<\/b>/)[1].replace(/&amp;/g, '&')}))}, {'@type': 'FAQPage', mainEntity: faqLd(IT.faq).mainEntity}]};
      const grp = Object.keys(by).sort((a, z) => a - z).map(n => `<h2>${esc(IT.dh(n))}</h2><ul class="cards">${by[n].join('')}</ul>`).join('\n');
      let h = itH.replace(m[0], () => `${IT.need}\n${grp}\n${IT.second}`); h = h.replace('<style>', () => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>`);
      fs.writeFileSync(itF, h); }
    // v252: 언어 첫 화면 /en/ /ja/ /zh-tw/ (전에는 404)
    const hasMonth = fs.existsSync(path.join(OUT, IL(lg), 'korea-this-month'));
    const top = D.routes.slice(0, 6).map(r => `<a href="/${lg}/korea-transport/${r.a}-to-${r.z}/">${esc(T.nm(r.a, r.aen))} → ${esc(T.nm(r.z, r.zen))}</a>`).join(' · ');
    const inPar = t => (t.match(/[(（]([^)）]+)[)）]/) || [0, t])[1];   // '₩104,000 (about $72)' → 'about $72' (일정 카드처럼 자기 돈으로)
    const itHub = path.join(OUT, IL(lg), 'korea-itinerary', 'index.html'), itSrc = fs.existsSync(itHub) ? fs.readFileSync(itHub, 'utf8') : '';
    const itCards = Object.keys(QCARD).map(x => { const m = (itSrc.match(new RegExp(`<li><a href="/${IL(lg)}/korea-itinerary/${x}/">.*?</li>`)) || [''])[0], q = QC[lg] && QC[lg][x];
      return m && q ? m.replace(/<a href="[^"]*">/, `<a href="/?qt=${QCARD[x]}&amp;lang=${lg}">`).replace(/<b>.*?<\/b><span>.*?<\/span>/, `<b>${esc(q[0])}</b><span>${esc(q[1])}</span>`) : m; }).filter(Boolean);
    if (itSrc && itCards.length < 6) throw new Error(`언어 첫 화면 일정 카드가 모자람: ${lg} ${itCards.length}`);
    const hbody = `<h1>${esc(T.hH)}</h1><p>${esc(T.hP)}</p><p><a class="cta" href="/?lang=${QQ(lg)}&amp;qt=new">${esc(T.hApp)}</a></p>
<h2>${QC[lg] ? esc(T.hPlan) : `<a href="/${IL(lg)}/korea-itinerary/">${esc(T.itin)}</a>`}</h2>${itCards.length ? `<ul class="cards c3">${itCards.join('')}</ul>` : ''}${QC[lg] ? `<p class="links"><a href="/${IL(lg)}/korea-itinerary/">${esc(T.hAll)}</a></p>` : ''}
<h2><a href="/${lg}/korea-travel-cost/">${esc(T.costH)}</a></h2><ul class="cards">${D.cities.map(o => cityCard(lg, o.id, T.nm(o.id, o.en), inPar(T.money(o.r.standard.day)))).join('')}</ul>
<p class="note">${esc(HN[lg])}${/^(ja|zh)/.test(lg) ? '' : ' '}${esc(PHC[lg])}</p>
<h2><a href="/${lg}/korea-transport/">${esc(T.hub)}</a></h2><p class="links">${top}</p>
${hasMonth ? `<h2><a href="/${IL(lg)}/korea-this-month/">${esc(T.hMonth)}</a></h2>` : ''}
<p class="note">${esc(T.upd(today))}</p>`;
    fs.writeFileSync(path.join(OUT, lg, 'index.html'), shell(lg, T.hT, T.hD, '', hbody, {'@context': 'https://schema.org', '@type': 'WebSite', name: 'Hoolzzeok', url: url(lg, ''), inLanguage: HREFL[lg]})); urls.push(url(lg, ''));
  }
  const sm = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(sm, 'utf8');
  s = s.replace(/<url><loc>[^<]*\/(korea-transport|korea-travel-cost)\/[^<]*<\/loc>[^\n]*\n/g, '').replace(/<url><loc>https:\/\/www\.hoolzzeok\.com\/(en|ja|zh-tw|zh-cn|es|fr|de)\/<\/loc>[^\n]*\n/g, '');
  s = s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>');
  fs.writeFileSync(sm, s);
  fs.writeFileSync(path.join(OUT, INDEXNOW_KEY + '.txt'), INDEXNOW_KEY); fs.writeFileSync(path.join(OUT, 'indexnow.txt'), INDEXNOW_KEY);   // 뒤의 것은 공개 저장소의 알림 작업(.github/workflows/indexnow.yml)이 읽음
  /* v293: AI 답변이 바로 읽을 수 있게 llms.txt에 숫자 요약(쪽에 나온 값 그대로, 기준일·쪽 주소와 함께). build_www.py가 매번 새로 쓰므로 여기서 덧붙임 */
  const lf = path.join(OUT, 'llms.txt');
  if (fs.existsSync(lf)) { const E = L.en, base = fs.readFileSync(lf, 'utf8').replace(/\n## Quick facts[\s\S]*$/, '\n'), usd = v => `${krw(v)} (about $${Math.round(v / D.fx.usd)})`, A = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide/airport_facts.json'), 'utf8')), I = A.icn;
    const ci = D.cities.map(c => `- [${c.en}](${url('en', `korea-travel-cost/${c.id}/`)}): hostel level ${usd(c.r.budget.day)}, standard ${usd(c.r.standard.day)}, hotel level ${usd(c.r.comfort.day)}`);
    const rt = D.routes.map(r => { const g = r.go, p = [];
      if (g.train) p.push(`KTX ${hm(g.train.min)}, ${usd(g.train.fare)} one way, ${g.train.n} a day`);
      if (g.bus) p.push(`bus ${g.bus.info ? hm(g.bus.info.min) + ', ' : ''}${usd(g.bus.up ? g.bus.fare : g.bus.cheap)} one way${g.bus.info ? `, ${g.bus.info.n} a day` : ''}${g.tt && TERM[g.tt.from] ? `, from ${TERM[g.tt.from].en}` : ''}`);
      if (r.flight) p.push(`flight ${g.air ? hm(g.air.min) + ', ' : ''}about ${usd(r.flight.rt)} ${r.flight.low ? 'round trip at low booking-site fares' : 'weekday round trip'}, fees included`);
      return p.length ? `- [${r.aen} to ${r.zen}](${url('en', `korea-transport/${r.a}-to-${r.z}/`)}): ${p.join('; ')}` : ''; }).filter(Boolean);
    fs.writeFileSync(lf, base.trimEnd() + `

## Quick facts (updated ${today}; estimates in Korean won, US dollars at the ${D.fx.date} base rate)
### One full day per person, flights not included
Two people sharing a room, lunch, dinner and local transport. Standard means a motel room.
${ci.join('\n')}

### Getting between cities
${rt.join('\n')}

### Incheon Airport to Seoul (fares checked ${A.asof})
- [All options](${url('en', 'korea-airport-transfer/')}): airport railroad all-stop train to Seoul Station ${usd(I.allstop.t1)} from Terminal 1 and ${usd(I.allstop.t2)} from Terminal 2; express train ${usd(I.express.fare)}, ${I.express.m1} to ${I.express.m2} minutes; airport bus ${krw(I.bus.lo)} to ${krw(I.bus.hi)}
`); }
  console.log('guide pages', urls.length);
})();
