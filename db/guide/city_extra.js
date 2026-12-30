/* v297 도시별 하루 경비 쪽(외국어 7개)에 넣는 세 묶음: 입장료 · 음식값 · 달마다 다른 방값
   입장료: guide/city_fees.json + 사이트 SPOT_FEE(계산기와 같은 값) / 음식값: FOOD_PRICE(한국소비자원 참가격, 2026-09) / 방값: LODGE(야놀자리서치 2026 3분기 보고서의 지역별 월평균) */
const fs = require('fs'), path = require('path');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'city_fees.json'), 'utf8'));
const DISH = [[7, '김밥'], [4, '자장면'], [2, '김치찌개백반'], [6, '칼국수'], [1, '비빔밥'], [0, '냉면'], [5, '삼계탕'], [3, '삼겹살 200g']];   // 값 순서는 FOOD_PRICE와 같음
const X = {
  en: {f: c => `Entrance fees in ${c}`, fp: 'One adult, at the ticket office. Booking sites sometimes sell the same ticket for less.', fr: 'Free to enter', pl: 'Place', pr: 'Price',
    m: c => `What meals cost in ${c}`, mp: r => `Average restaurant prices in ${r}, Korea Consumer Agency, September 2026.`, d: ['Gimbap (seaweed rice roll)', 'Jajangmyeon (black bean noodles)', 'Kimchi stew with rice and sides', 'Kalguksu (knife-cut noodle soup)', 'Bibimbap', 'Naengmyeon (cold noodles)', 'Samgyetang (ginseng chicken soup)', 'Grilled pork belly, 200 g'],
    r: 'When rooms cost more', rm: 'Motel room for two', rh: 'Hotel room for two', rl: 'Cheapest month', rx: 'Priciest month', rp: r => `Average price per night in ${r}, weekdays and weekends together (Yanolja Research, October 2025 to September 2026).`, wk: ' Friday and Saturday nights cost more.', mo: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    n: {pal: 'Wearing hanbok gets you into the palaces free. So does being 18 or under, or 65 or over: bring your passport. Gyeongbokgung and Jongmyo close on Tuesdays, the other palaces on Mondays.', jeju: 'Seongsan Ilchulbong closes on the first Monday of the month, and Manjanggul on the first Wednesday.'},
    rg: {경북: 'North Gyeongsang', 전북: 'North Jeolla', 전남: 'South Jeolla', 강원: 'Gangwon', 경북권: 'the Daegu and North Gyeongsang area', 전라권: 'the Jeolla region'}, s: ', ', e: '.'},
  ja: {f: c => `${c}の入場料`, fp: '大人1人、窓口の料金です。予約サイトで同じチケットが安いこともあります。', fr: '入場無料', pl: '場所', pr: '料金',
    m: c => `${c}の食事の値段`, mp: r => `${r}の飲食店の平均価格（韓国消費者院、2026年9月）。`, d: ['キンパ（のり巻き）', 'ジャージャー麺', 'キムチチゲ定食', 'カルグクス（手打ちうどん）', 'ビビンバ', '冷麺', '参鶏湯（サムゲタン）', 'サムギョプサル 200g'],
    r: '宿が高い月・安い月', rm: 'モーテル（2人1室）', rh: 'ホテル（2人1室）', rl: '安い月', rx: '高い月', rp: r => `${r}の1泊の平均料金で、平日と週末を合わせた値です（ヤノルジャリサーチ、2025年10月〜2026年9月）。`, wk: '金曜と土曜の夜はもっと高くなります。', mo: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + '月'),
    n: {pal: '韓服を着ると宮殿は無料です。18歳以下と65歳以上の外国人も無料なので、パスポートをお持ちください。景福宮と宗廟は火曜日、ほかの宮殿は月曜日が休みです。', jeju: '城山日出峰は毎月第1月曜日、万丈窟は毎月第1水曜日が休みです。'},
    rg: {경북: '慶尚北道', 전북: '全羅北道', 전남: '全羅南道', 강원: '江原道', 경북권: '大邱・慶尚北道', 전라권: '全羅道'}, s: '、', e: '。'},
  'zh-cn': {f: c => `${c}景点门票`, fp: '成人1人，现场售票价。订票网站上同样的票有时更便宜。', fr: '免费景点', pl: '景点', pr: '票价',
    m: c => `在${c}吃饭要多少钱`, mp: r => `${r}餐厅平均价格（韩国消费者院，2026年9月）。`, d: ['紫菜包饭', '炸酱面', '泡菜锅套餐', '刀切面', '拌饭', '冷面', '参鸡汤', '烤五花肉 200克'],
    r: '哪个月住宿贵', rm: '汽车旅馆双人房', rh: '酒店双人房', rl: '最便宜的月份', rx: '最贵的月份', rp: r => `${r}每晚平均房价，平日和周末合计（Yanolja Research，2025年10月至2026年9月）。`, wk: '周五、周六晚上更贵。', mo: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + '月'),
    n: {pal: '穿韩服可以免费进宫殿。18岁以下和65岁以上的外国人也免费，请带护照。景福宫和宗庙周二休息，其他宫殿周一休息。', jeju: '城山日出峰每月第一个周一休息，万丈窟每月第一个周三休息。'},
    rg: {경북: '庆尚北道', 전북: '全罗北道', 전남: '全罗南道', 강원: '江原道', 경북권: '大邱和庆尚北道', 전라권: '全罗道'}, s: '、', e: '。'},
  'zh-tw': {f: c => `${c}景點門票`, fp: '成人1人，現場售票價。訂票網站上同樣的票有時更便宜。', fr: '免費景點', pl: '景點', pr: '票價',
    m: c => `在${c}吃飯要多少錢`, mp: r => `${r}餐廳平均價格（韓國消費者院，2026年9月）。`, d: ['海苔飯捲', '炸醬麵', '泡菜鍋套餐', '刀切麵', '拌飯', '冷麵', '蔘雞湯', '烤五花肉 200公克'],
    r: '哪個月住宿貴', rm: '汽車旅館雙人房', rh: '飯店雙人房', rl: '最便宜的月份', rx: '最貴的月份', rp: r => `${r}每晚平均房價，平日和週末合計（Yanolja Research，2025年10月至2026年9月）。`, wk: '週五、週六晚上更貴。', mo: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + '月'),
    n: {pal: '穿韓服可以免費進宮殿。18歲以下和65歲以上的外國人也免費，請帶護照。景福宮和宗廟週二休息，其他宮殿週一休息。', jeju: '城山日出峰每月第一個週一休息，萬丈窟每月第一個週三休息。'},
    rg: {경북: '慶尚北道', 전북: '全羅北道', 전남: '全羅南道', 강원: '江原道', 경북권: '大邱和慶尚北道', 전라권: '全羅道'}, s: '、', e: '。'},
  es: {f: c => `Entradas en ${c}`, fp: 'Un adulto, en taquilla. A veces la misma entrada sale más barata en webs de reservas.', fr: 'Entrada gratuita', pl: 'Lugar', pr: 'Precio',
    m: c => `Cuánto cuesta comer en ${c}`, mp: r => `Precio medio en restaurantes de ${r}, Agencia de Consumo de Corea, septiembre de 2026.`, d: ['Gimbap (rollo de arroz y alga)', 'Jajangmyeon (fideos con salsa de judía negra)', 'Guiso de kimchi con arroz y guarniciones', 'Kalguksu (sopa de fideos cortados a cuchillo)', 'Bibimbap', 'Naengmyeon (fideos fríos)', 'Samgyetang (sopa de pollo con ginseng)', 'Panceta a la parrilla, 200 g'],
    r: 'Cuándo sube el alojamiento', rm: 'Habitación de motel para dos', rh: 'Habitación de hotel para dos', rl: 'Mes más barato', rx: 'Mes más caro', rp: r => `Precio medio por noche en ${r}, entre semana y fines de semana juntos (Yanolja Research, de octubre de 2025 a septiembre de 2026).`, wk: ' Las noches de viernes y sábado cuestan más.', mo: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    n: {pal: 'Con hanbok se entra gratis en los palacios. También con 18 años o menos, o 65 o más: lleva el pasaporte. Gyeongbokgung y Jongmyo cierran los martes; los demás palacios, los lunes.', jeju: 'Seongsan Ilchulbong cierra el primer lunes del mes y Manjanggul, el primer miércoles.'},
    rg: {경북: 'Gyeongsang del Norte', 전북: 'Jeolla del Norte', 전남: 'Jeolla del Sur', 강원: 'Gangwon', 경북권: 'Daegu y Gyeongsang del Norte', 전라권: 'la región de Jeolla'}, s: ', ', e: '.'},
  fr: {f: c => `Tarifs d’entrée : ${c}`, fp: 'Un adulte, au guichet. Le même billet est parfois moins cher sur les sites de réservation.', fr: 'Entrée gratuite', pl: 'Lieu', pr: 'Prix',
    m: c => `Prix des repas : ${c}`, mp: r => `Prix moyen au restaurant (${r}), Agence coréenne de la consommation, septembre 2026.`, d: ['Gimbap (rouleau de riz aux algues)', 'Jajangmyeon (nouilles à la sauce de haricots noirs)', 'Ragoût de kimchi, riz et accompagnements', 'Kalguksu (soupe de nouilles coupées au couteau)', 'Bibimbap', 'Naengmyeon (nouilles froides)', 'Samgyetang (soupe de poulet au ginseng)', 'Poitrine de porc grillée, 200 g'],
    r: 'Quand les chambres coûtent plus cher', rm: 'Chambre de motel pour deux', rh: 'Chambre d’hôtel pour deux', rl: 'Mois le moins cher', rx: 'Mois le plus cher', rp: r => `Prix moyen par nuit (${r}), semaine et week-end confondus (Yanolja Research, d’octobre 2025 à septembre 2026).`, wk: ' Les nuits de vendredi et samedi coûtent plus cher.', mo: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    n: {pal: 'En hanbok, l’entrée des palais est gratuite. Elle l’est aussi jusqu’à 18 ans et à partir de 65 ans : apportez votre passeport. Gyeongbokgung et Jongmyo ferment le mardi, les autres palais le lundi.', jeju: 'Seongsan Ilchulbong ferme le premier lundi du mois, Manjanggul le premier mercredi.'},
    rg: {경북: 'Gyeongsang du Nord', 전북: 'Jeolla du Nord', 전남: 'Jeolla du Sud', 강원: 'Gangwon', 경북권: 'Daegu et Gyeongsang du Nord', 전라권: 'région de Jeolla'}, s: ', ', e: '.'},
  de: {f: c => `Eintrittspreise in ${c}`, fp: 'Ein Erwachsener, an der Kasse. Auf Buchungsseiten ist dasselbe Ticket manchmal günstiger.', fr: 'Eintritt frei', pl: 'Ort', pr: 'Preis',
    m: c => `Was Essen in ${c} kostet`, mp: r => `Durchschnittspreise in Restaurants (${r}), Koreanische Verbraucherbehörde, September 2026.`, d: ['Gimbap (Reisrolle mit Seetang)', 'Jajangmyeon (Nudeln mit schwarzer Bohnensoße)', 'Kimchi-Eintopf mit Reis und Beilagen', 'Kalguksu (Suppe mit handgeschnittenen Nudeln)', 'Bibimbap', 'Naengmyeon (kalte Nudeln)', 'Samgyetang (Ginseng-Hühnersuppe)', 'Gegrillter Schweinebauch, 200 g'],
    r: 'Wann Zimmer mehr kosten', rm: 'Motelzimmer für zwei', rh: 'Hotelzimmer für zwei', rl: 'Günstigster Monat', rx: 'Teuerster Monat', rp: r => `Durchschnitt pro Nacht (${r}), Wochentage und Wochenenden zusammen (Yanolja Research, Oktober 2025 bis September 2026).`, wk: ' Freitag- und Samstagnächte kosten mehr.', mo: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    n: {pal: 'Im Hanbok ist der Eintritt in die Paläste frei. Das gilt auch bis 18 und ab 65 Jahren: Reisepass mitbringen. Gyeongbokgung und Jongmyo sind dienstags geschlossen, die anderen Paläste montags.', jeju: 'Seongsan Ilchulbong ist am ersten Montag im Monat geschlossen, Manjanggul am ersten Mittwoch.'},
    rg: {경북: 'Nord-Gyeongsang', 전북: 'Nord-Jeolla', 전남: 'Süd-Jeolla', 강원: 'Gangwon', 경북권: 'Daegu und Nord-Gyeongsang', 전라권: 'Region Jeolla'}, s: ', ', e: '.'}};
/* 주말이 비싸다는 말은 제주만 뺌: 2026-12 표본에서 제주 모텔은 토요일과 화요일 값이 같았음(site/index.html v116 주석)
   v: {fee, food, lodge, notes} = 사이트에서 읽은 값(build_guide가 넘김) */
module.exports = ({lg, id, cn, v, money, mcell, esc, tw}) => {
  const L = X[lg], C = J.cities[id], r1 = n => Math.round(n / 1000) * 1000, r100 = n => Math.round(n / 100) * 100;
  if (!L || !C) throw new Error('도시 묶음 자료 없음 ' + lg + ' ' + id);
  const nm = x => lg === 'ja' ? x[2] : lg === 'zh-cn' ? x[3] : lg === 'zh-tw' ? tw(x[3]) : x[1], kn = t => ` <small lang="ko" class="lc">${esc(t.replace(/^한국도로공사\//, '').replace('아쿠아플라넷/', '아쿠아플라넷 ').replace(/경포대 · /, '').replace(/\s*\(.*?\)/, ''))}</small>`;
  const fee = x => { const f = x[4] != null ? x[4] : v.fee[x[0]]; if (typeof f !== 'number' || f <= 0) throw new Error(`입장료 값 없음 ${id} ${x[0]}`); return f; };
  C.free.forEach(x => { if (v.fee[x[0]] !== 0) throw new Error(`무료가 아님 ${id} ${x[0]} ${v.fee[x[0]]}`); });
  const rows = [...C.paid].sort((a, b) => fee(a) - fee(b)).map(x => `<tr><td>${esc(nm(x))}${kn(x[0])}</td>${mcell(money(fee(x)))}</tr>`).join('');
  const notes = C.notes.map(k => k === 'wed' || k === 'mus' ? v.notes[k][lg] : L.n[k]).filter(Boolean);
  const own = {서울: 1, 부산: 1, 제주: 1}, rg = k => own[k] ? cn : L.rg[k], pick = a => { const mn = Math.min(...a), mx = Math.max(...a); return [[a.indexOf(mn), mn], [a.indexOf(mx), mx]]; };
  const cell = ([m, p]) => `<td class="n">${esc(L.mo[m])}<small class="lc">${esc(money(r1(p)).replace(/\s*[（(].*$/, ''))}</small></td>`;
  const rl = [['rm', v.motel], ['rh', v.hotel]].map(([k, a]) => { const [x, y] = pick(a); return `<tr><td>${esc(L[k])}</td>${cell(x)}${cell(y)}</tr>`; }).join('');
  const sep = L.s;
  return {
    fees: `<h2>${esc(L.f(cn))}</h2><p>${esc(L.fp)}</p><div class="wrap"><table><thead><tr><th>${esc(L.pl)}</th><th class="n">${esc(L.pr)}</th></tr></thead><tbody>${rows}</tbody></table></div><p><b>${esc(L.fr)}</b>${/^(ja|zh)/.test(lg) ? '：' : lg === 'fr' ? '\u00a0: ' : ': '}${C.free.map(x => esc(nm(x))).join(sep)}${L.e}</p>${notes.length ? `<ul>${notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`,
    food: `<h2>${esc(L.m(cn))}</h2><div class="wrap"><table><tbody>${DISH.map(([i, ko], k) => `<tr><td>${esc(L.d[k])} <small lang="ko" class="lc">${esc(ko)}</small></td>${mcell(money(r100(v.food[i])))}</tr>`).join('')}</tbody></table></div><p class="note">${esc(L.mp(rg(v.prov)))}</p>`,
    rooms: `<h2>${esc(L.r)}</h2><div class="wrap"><table><thead><tr><th></th><th class="n">${esc(L.rl)}</th><th class="n">${esc(L.rx)}</th></tr></thead><tbody>${rl}</tbody></table></div><p class="note">${esc(L.rp(rg(v.lreg)) + (id === 'jeju' ? '' : L.wk))}</p>`};
};
module.exports.X = X;   // v302: 목록 쪽(hub_extra.js)이 달 이름·궁 안내를 같이 씀
