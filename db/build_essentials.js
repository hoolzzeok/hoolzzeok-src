/* v253 외국인 "처음 한국 여행 필수 안내" 페이지 (영어·일본어·번체·간체)
   사용: node build_essentials.js [사이트 폴더]   (build_guide.js 뒤: 사이트맵에 덧붙임)
   사실은 db/guide/essentials_facts.json(딥 리서치, 항목마다 출처 2곳 이상)에서 확인된 것만 씀.
   확인 못 한 숫자(철도 패스 가격, 1330 운영시간)는 쓰지 않고 공식 링크만.
   매달 다시 확인: facts의 recheck_monthly. 문구를 고치면 asof(기준일)도 고칠 것. */
const OGI = k => `https://www.hoolzzeok.com/img/og-${({ja: 'ja', 'zh-tw': 'zt', 'zh-Hant-TW': 'zt', 'zh-cn': 'zh', 'zh-Hans': 'zh'})[k] || 'en'}.png?v=3`;   // v272: 언어별 공유 그림
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SITE = 'https://www.hoolzzeok.com';
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'essentials_facts.json'), 'utf8'));
const ASOF = F.asof;
/* v312: 전자입국신고서(e-Arrival Card) 누리집 점검. 공식 누리집 공지(2026-12-14 21:30 ~ 2027-01-25, 바뀔 수 있음)를 2027-01-02에 확인. 뉴스·블로그에는 처음 공지의 1월 6일로 남아 있음.
   EAC_END가 지나면 '다시 열렸는지 보고 안 되면 종이로'로 스스로 바뀜. 날짜가 바뀌면 db/guide/eac.json의 end·chk와 글 속 날짜를 고침 */
const EACJ = JSON.parse(fs.readFileSync(path.join(__dirname, 'guide', 'eac.json'), 'utf8')), EAC_END = EACJ.end, EAC_CHK = EACJ.chk, EAC_ON = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10) <= EAC_END;
const SRC = Object.fromEntries(F.items.map(it => [it.key, it.sources]));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nb = s => esc(s).replace(/e-arrivalcard\.go\.kr/g, '<span class="nb">$&</span>');   // 주소가 줄 가운데서 끊기지 않게
const HREFL = {en: 'en', ja: 'ja', es: 'es', fr: 'fr', de: 'de', 'zh-tw': 'zh-Hant-TW', 'zh-cn': 'zh-Hans'};
const LQ = lg => lg === 'zh-cn' ? 'zh' : /^(es|fr|de)$/.test(lg) ? 'en' : lg;
const IL = lg => /^(es|fr|de)$/.test(lg) ? 'en' : lg;   // 일정 페이지는 영어로
// 섹션마다 쓰는 출처(공식 먼저)
const USE = {entry: ['keta', 'e_arrival'], move: ['transport_card', 'climate_card', 'rail_pass', 'money'], maps: ['maps'], sim: ['sim'], money: ['tax_refund', 'money'], help: ['emergency']};
const link = (h, t) => `<a href="${esc(h)}" rel="noopener" target="_blank">${esc(t)}</a>`;

const T = {
  en: {title: 'First trip to Korea: K-ETA, T-money, maps, SIM and cash | Hoolzzeok',
   md: 'Who needs a K-ETA, which transport card and map app to use, SIM or eSIM, and how much cash to carry. Checked against official sources on ' + ASOF + '.',
    h1: 'First trip to Korea: what to sort out before you go',
    lede: `The practical bits first-time visitors ask about, checked against official sources on ${ASOF}. Rules change, so follow the official links before you book.`,
    s: {
      entry: ['Entry: K-ETA and arrival card', [
        'Citizens of 22 countries and regions do not need a K-ETA for trips until 31 December 2027 (extended by the Ministry of Justice on 23 November 2026). They include the US, UK, Canada, Australia, New Zealand, Japan, Taiwan, Hong Kong, Macau, Singapore, Germany, France, Italy, Spain and the Netherlands.',
        'Everyone else who can enter without a visa applies for a K-ETA only on the official site, k-eta.go.kr (KRW 10,000, valid 3 years). Look-alike sites charge more.',
        EAC_ON ? 'If you do not have a K-ETA, fill in a paper arrival card on the plane or at the airport or port. The online e-Arrival Card is closed until 25 January 2027. K-ETA holders skip the arrival card.' : 'If you do not have a K-ETA, fill in the free e-Arrival Card at e-arrivalcard.go.kr, up to 3 days before you land. The site was closed until 25 January 2027: if it still does not open, fill in a paper card on the plane or on arrival. K-ETA holders skip the arrival card.',
        'If you need a visa, check with the Korean embassy in your country.']],
      move: ['Getting around: T-money and Seoul passes', [
        'Buy a T-money card (about KRW 3,000–5,000) at convenience stores or Seoul subway stations and top it up at station machines. It works on subways, buses and taxis.',
        'Many Seoul city buses no longer take cash, so get a card before your first bus.',
        'Staying in Seoul? The Climate Card short-term pass gives unlimited Seoul subway and bus rides: 1 day KRW 5,000, 2 days 8,000, 3 days 10,000, 5 days 15,000, 7 days 20,000 (plus the card). New ticket machines at Seoul stations take overseas Visa and Mastercard.',
        'KTX tickets are separate: buy them from KORAIL. Foreign visitors can also buy the KORAIL PASS for unlimited train days; check current prices on KORAIL.']],
      maps: ['Maps and directions', [
        'Use Naver Map (English, Japanese, Chinese) or KakaoMap (English) for walking, bus and subway directions.',
        'Google Maps: in February 2026, Korea conditionally approved Google’s use of its map data, but as of November 2026 walking and driving directions were not yet available. Check before relying on it.',
        'Searching in Korean works best. Our pages show the Korean name of each place so you can paste it.']],
      sim: ['Phone and data', [
        'Prepaid SIM cards are sold at Incheon Airport and at city convenience stores. Bring your passport for a physical SIM.',
        'Data-only eSIMs can be bought online before you fly. Most Korean travel apps need data.']],
      money: ['Money and tax refunds', [
        'Cards work in most shops and restaurants, but carry some cash for markets and small stalls. Foreign cards sometimes fail at small shops and on Korean apps.',
        'Tax refund: spend KRW 15,000 or more on one receipt at a Tax Free shop. Many shops refund on the spot for purchases under KRW 1,000,000 (up to KRW 5,000,000 per trip). Take the goods out of Korea within 3 months.']],
      help: ['If you need help', [
        'Police 112. Fire and ambulance 119.',
        'Korea Travel Hotline 1330 (Korea Tourism Organization): free help in English, Japanese, Chinese and more. From a foreign phone: +82-2-1330.']]},
    src: 'Sources', chk: d => `Checked ${d}. Rules can change: the official sites have the final word.`, cta: 'Now plan the trip and see the cost (3 questions)',
    rel: 'More for your trip', itin: 'Korea itineraries with costs', tr: 'Train and bus fares between cities', cost: 'Daily cost by city',
    foot: 'Hoolzzeok: Korea trip cost calculator. This page has no ads or commission links.'},
  ja: {title: '初めての韓国旅行：入国・交通カード・地図・SIM・お金 | Hoolzzeok',
   md: '入国に必要なもの、交通カードと地図アプリの選び方、SIMとeSIM、現金はいくら持つか。' + ASOF + 'に公式情報で確認しました。',
    h1: '初めての韓国旅行：出発前に準備すること',
    lede: `初めての人がよく迷う点を、${ASOF}に公式情報で確認しました。制度は変わるので、予約前に公式リンクも確認してください。`,
    s: {
      entry: ['入国：K-ETAと入国申告', [
        '日本を含む22の国・地域の人は、2027年12月31日までK-ETAが不要です（法務部が2026年11月23日に延長を発表）。',
        'それ以外のビザ免除の国の人は、公式サイト k-eta.go.kr だけで申請します（1万ウォン、3年有効）。高い手数料を取る似たサイトに注意。',
        EAC_ON ? 'K-ETAがない人は、機内か到着した空港・港で紙の入国申告書を書きます。電子入国申告（e-Arrival Card）のサイトは2027年1月25日まで停止中です。K-ETAがある人は入国申告書が不要です。' : 'K-ETAがない人は、入国3日前から e-arrivalcard.go.kr で無料の電子入国申告ができます。サイトは2027年1月25日まで停止していました。まだ開かないときは、機内か到着後に紙の申告書を書いてください。K-ETAがある人は入国申告書が不要です。']],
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
    src: '出典', chk: d => `${d}確認。制度は変わることがあるので、最終的には公式サイトで確認してください。`, cta: '旅行の計画と費用を見る（質問は3つ）',
    rel: '旅行に役立つページ', itin: '韓国旅行モデルコースと費用', tr: '都市間の列車・バス料金', cost: '都市別の1日費用',
    foot: 'Hoolzzeok：韓国旅行の費用計算。このページに広告や手数料リンクはありません。'},
  es: {title: 'Primer viaje a Corea: K-ETA, T-money, mapas, SIM y dinero | Hoolzzeok',
   md: 'Quién necesita la K-ETA, qué tarjeta de transporte y qué mapas usar, SIM o eSIM y cuánto efectivo llevar. Comprobado con fuentes oficiales el ' + ASOF + '.',
    h1: 'Primer viaje a Corea: lo que conviene tener listo antes de salir',
    lede: `Lo práctico que más preguntan quienes viajan a Corea por primera vez, comprobado con fuentes oficiales el ${ASOF}. Las normas cambian: revisa los enlaces oficiales antes de reservar.`,
    s: {
      entry: ['Entrada: K-ETA y tarjeta de llegada', [
        'Los ciudadanos de 22 países y regiones no necesitan K-ETA para viajes hasta el 31 de diciembre de 2027 (prórroga anunciada por el Ministerio de Justicia el 23 de noviembre de 2026). Entre ellos están España, Estados Unidos, Canadá, el Reino Unido, Francia, Alemania, Italia, los Países Bajos, Australia, Nueva Zelanda y Japón.',
        'El resto de viajeros que pueden entrar sin visado solicitan la K-ETA solo en la web oficial, k-eta.go.kr (10.000 wones, válida 3 años). Hay webs parecidas que cobran más.',
        EAC_ON ? 'Si no tienes K-ETA, rellena la tarjeta de llegada en papel, en el avión o en el aeropuerto o puerto. La tarjeta electrónica (e-Arrival Card) está cerrada hasta el 25 de enero de 2027. Con K-ETA no hace falta tarjeta de llegada.' : 'Si no tienes K-ETA, rellena gratis la tarjeta de llegada electrónica (e-Arrival Card) en e-arrivalcard.go.kr hasta 3 días antes de aterrizar. La web estuvo cerrada hasta el 25 de enero de 2027: si todavía no se abre, rellena la de papel en el avión o al llegar. Con K-ETA no hace falta tarjeta de llegada.',
        'Si necesitas visado, consulta con la embajada de Corea en tu país.']],
      move: ['Moverse: T-money y pases de Seúl', [
        'Compra una tarjeta T-money (unos 3.000–5.000 wones) en tiendas de conveniencia o estaciones del metro de Seúl y recárgala en las máquinas de la estación. Sirve para metro, autobús y taxi.',
        'Muchos autobuses urbanos de Seúl ya no aceptan efectivo: ten la tarjeta antes de tu primer autobús.',
        '¿Te quedas en Seúl? El pase corto Climate Card da viajes ilimitados en metro y autobús de Seúl: 1 día 5.000 wones, 2 días 8.000, 3 días 10.000, 5 días 15.000, 7 días 20.000 (más la tarjeta). Las máquinas nuevas de las estaciones aceptan Visa y Mastercard extranjeras.',
        'Los billetes de KTX van aparte: cómpralos en KORAIL. Los visitantes extranjeros también pueden comprar el KORAIL PASS para viajar en tren sin límite; consulta los precios actuales en KORAIL.']],
      maps: ['Mapas y cómo llegar', [
        'Para rutas a pie, en autobús y en metro, usa Naver Map (inglés, japonés y chino) o KakaoMap (inglés).',
        'Google Maps: Corea aprobó con condiciones el uso de sus datos cartográficos por Google en febrero de 2026, pero en noviembre de 2026 las rutas a pie y en coche aún no estaban disponibles. Compruébalo antes de depender de él.',
        'Buscar en coreano funciona mejor. Nuestras páginas muestran el nombre coreano de cada lugar para que puedas copiarlo.']],
      sim: ['Teléfono y datos', [
        'Las tarjetas SIM prepago se venden en el aeropuerto de Incheon y en tiendas de conveniencia de la ciudad. Para una SIM física lleva tu pasaporte.',
        'Las eSIM solo de datos se pueden comprar por internet antes de viajar. Casi todas las apps de viaje coreanas necesitan datos.']],
      money: ['Dinero y devolución de impuestos', [
        'Se paga con tarjeta en casi todas las tiendas y restaurantes, pero lleva algo de efectivo para mercados y puestos pequeños. Las tarjetas extranjeras a veces fallan en tiendas pequeñas y en apps coreanas.',
        'Devolución del IVA (tax refund): gasta 15.000 wones o más en un mismo tique en una tienda Tax Free. Muchas tiendas lo devuelven al momento en compras de menos de 1.000.000 de wones (hasta 5.000.000 por viaje). Saca los productos de Corea en un plazo de 3 meses.']],
      help: ['Si necesitas ayuda', [
        'Policía 112. Bomberos y ambulancia 119.',
        'Línea de ayuda al viajero 1330 (Organización de Turismo de Corea): ayuda gratuita en inglés, japonés, chino y otros idiomas. Desde un teléfono extranjero: +82-2-1330.']]},
    src: 'Fuentes', chk: d => `Revisado el ${d}. Las normas pueden cambiar: lo que dicen las webs oficiales es lo que vale.`, cta: 'Planifica el viaje y mira el coste: 3 preguntas',
    rel: 'Más para tu viaje', itin: 'Itinerarios por Corea (en inglés)', tr: 'Precios de tren y autobús entre ciudades', cost: 'Coste diario por ciudad',
    foot: 'Hoolzzeok: calculadora del coste de un viaje a Corea. Esta página no tiene anuncios ni enlaces con comisión.'},
  fr: {title: 'Premier voyage en Corée : K-ETA, T-money, SIM, argent | Hoolzzeok',
   md: 'Qui a besoin de la K-ETA, quelle carte de transport et quel plan utiliser, SIM ou eSIM, combien d’espèces prévoir. Vérifié à la source officielle le ' + ASOF + '.',
    h1: 'Premier voyage en Corée : ce qu’il faut régler avant de partir',
    lede: `Les questions pratiques des voyageurs qui découvrent la Corée, vérifiées auprès de sources officielles le ${ASOF}. Les règles changent : consultez les liens officiels avant de réserver.`,
    s: {
      entry: ['Entrée : K-ETA et carte d’arrivée', [
        'Les ressortissants de 22 pays et territoires n’ont pas besoin de K-ETA pour les voyages jusqu’au 31 décembre 2027 (prolongation annoncée par le ministère de la Justice le 23 novembre 2026). Parmi eux : la France, la Belgique, l’Allemagne, l’Italie, l’Espagne, les Pays-Bas, le Royaume-Uni, le Canada, les États-Unis, l’Australie et le Japon.',
        'Les autres voyageurs exemptés de visa demandent la K-ETA uniquement sur le site officiel, k-eta.go.kr (10 000 wons, valable 3 ans). Des sites qui lui ressemblent facturent plus cher.',
        EAC_ON ? 'Sans K-ETA, remplissez la carte d’arrivée papier, dans l’avion ou à l’aéroport ou au port. La carte électronique (e-Arrival Card) est fermée jusqu’au 25 janvier 2027. Avec une K-ETA, pas de carte d’arrivée.' : 'Sans K-ETA, remplissez gratuitement la carte d’arrivée électronique (e-Arrival Card) sur e-arrivalcard.go.kr, jusqu’à 3 jours avant l’atterrissage. Le site était fermé jusqu’au 25 janvier 2027 : s’il ne s’ouvre toujours pas, remplissez la carte papier dans l’avion ou à l’arrivée. Avec une K-ETA, pas de carte d’arrivée.',
        'Si vous avez besoin d’un visa, renseignez-vous auprès de l’ambassade de Corée de votre pays.']],
      move: ['Se déplacer : T-money et pass de Séoul', [
        'Achetez une carte T-money (environ 3 000 à 5 000 wons) dans une supérette ou une station du métro de Séoul, et rechargez-la aux bornes des stations. Elle marche dans le métro, les bus et les taxis.',
        'Beaucoup de bus urbains de Séoul n’acceptent plus les espèces : ayez votre carte avant le premier bus.',
        'Vous restez à Séoul ? Le pass court Climate Card donne des trajets illimités en métro et en bus à Séoul : 1 jour 5 000 wons, 2 jours 8 000, 3 jours 10 000, 5 jours 15 000, 7 jours 20 000 (plus la carte). Les nouvelles bornes des stations acceptent les cartes Visa et Mastercard étrangères.',
        'Les billets de KTX s’achètent à part, auprès de KORAIL. Les visiteurs étrangers peuvent aussi acheter le KORAIL PASS pour voyager en train sans limite ; vérifiez les prix actuels sur KORAIL.']],
      maps: ['Cartes et itinéraires', [
        'Pour les trajets à pied, en bus et en métro, utilisez Naver Map (anglais, japonais, chinois) ou KakaoMap (anglais).',
        'Google Maps : la Corée a autorisé sous conditions l’utilisation de ses données cartographiques par Google en février 2026, mais en novembre 2026 les itinéraires à pied et en voiture n’étaient pas encore disponibles. Vérifiez avant de compter dessus.',
        'Chercher en coréen marche le mieux. Nos pages indiquent le nom coréen de chaque lieu pour que vous puissiez le copier.']],
      sim: ['Téléphone et données', [
        'Des cartes SIM prépayées sont vendues à l’aéroport d’Incheon et dans les supérettes en ville. Pour une SIM physique, prenez votre passeport.',
        'Les eSIM « données seules » s’achètent en ligne avant le départ. La plupart des applis de voyage coréennes ont besoin de données.']],
      money: ['Argent et détaxe', [
        'La carte bancaire passe dans la plupart des magasins et restaurants, mais gardez un peu d’espèces pour les marchés et les petits stands. Les cartes étrangères sont parfois refusées dans les petites boutiques et les applis coréennes.',
        'Détaxe (tax refund) : dépensez au moins 15 000 wons sur un même ticket dans un magasin Tax Free. Beaucoup de magasins remboursent sur place pour les achats de moins de 1 000 000 de wons (jusqu’à 5 000 000 par voyage). Sortez les articles de Corée dans les 3 mois.']],
      help: ['En cas de besoin', [
        'Police 112. Pompiers et ambulance 119.',
        'Ligne d’aide aux voyageurs 1330 (Office national du tourisme coréen) : aide gratuite en anglais, japonais, chinois et d’autres langues. Depuis un téléphone étranger : +82-2-1330.']]},
    src: 'Sources', chk: d => `Vérifié le ${d}. Les règles peuvent changer : les sites officiels font foi.`, cta: 'Préparer le voyage et voir le coût : 3 questions',
    rel: 'Pour aller plus loin', itin: 'Itinéraires en Corée (en anglais)', tr: 'Prix du train et du bus entre les villes', cost: 'Coût par jour selon la ville',
    foot: 'Hoolzzeok : calculateur du coût d’un voyage en Corée. Cette page ne contient ni publicité ni lien commissionné.'},
  de: {title: 'Erste Koreareise: K-ETA, T-money, Karten-Apps, SIM, Geld | Hoolzzeok',
   md: 'Wer eine K-ETA braucht, welche Verkehrskarte und Karten-App passt, SIM oder eSIM und wie viel Bargeld. Mit offiziellen Quellen geprüft am ' + ASOF + '.',
    h1: 'Erste Koreareise: was du vor der Abreise erledigen solltest',
    lede: `Die praktischen Fragen von Erstbesuchern, am ${ASOF} anhand offizieller Quellen geprüft. Regeln ändern sich – sieh vor der Buchung in die offiziellen Links.`,
    s: {
      entry: ['Einreise: K-ETA und Einreisekarte', [
        'Staatsangehörige von 22 Ländern und Regionen brauchen für Reisen bis 31. Dezember 2027 keine K-ETA (Verlängerung vom Justizministerium am 23. November 2026 bekanntgegeben). Dazu gehören Deutschland, Österreich, die Niederlande, Belgien, Frankreich, Italien, Spanien, das Vereinigte Königreich, die USA, Kanada, Australien und Japan.',
        'Alle anderen, die visumfrei einreisen dürfen, beantragen die K-ETA nur auf der offiziellen Seite k-eta.go.kr (10.000 Won, 3 Jahre gültig). Ähnlich aussehende Seiten verlangen mehr.',
        EAC_ON ? 'Ohne K-ETA füllst du die Einreisekarte auf Papier aus, im Flugzeug oder am Flughafen oder Hafen. Die elektronische Karte (e-Arrival Card) ist bis 25. Januar 2027 abgeschaltet. Mit K-ETA brauchst du keine Einreisekarte.' : 'Ohne K-ETA füllst du die kostenlose elektronische Einreisekarte (e-Arrival Card) auf e-arrivalcard.go.kr aus, bis zu 3 Tage vor der Landung. Die Seite war bis 25. Januar 2027 abgeschaltet: Falls sie noch nicht öffnet, füll die Papierkarte im Flugzeug oder bei der Ankunft aus. Mit K-ETA brauchst du keine Einreisekarte.',
        'Wenn du ein Visum brauchst, frag bei der koreanischen Botschaft in deinem Land nach.']],
      move: ['Unterwegs: T-money und Seoul-Pässe', [
        'Kauf eine T-money-Karte (ca. 3.000–5.000 Won) im Convenience Store oder an einer Seouler U-Bahn-Station und lade sie an den Automaten der Station auf. Sie gilt in U-Bahn, Bus und Taxi.',
        'Viele Stadtbusse in Seoul nehmen kein Bargeld mehr – besorg dir die Karte vor der ersten Busfahrt.',
        'Du bleibst in Seoul? Der Kurzzeitpass Climate Card bietet unbegrenzte Fahrten mit U-Bahn und Bus in Seoul: 1 Tag 5.000 Won, 2 Tage 8.000, 3 Tage 10.000, 5 Tage 15.000, 7 Tage 20.000 (plus Karte). Die neuen Automaten in den Stationen nehmen ausländische Visa- und Mastercard-Karten.',
        'KTX-Tickets kaufst du separat bei KORAIL. Ausländische Besucher können außerdem den KORAIL PASS für unbegrenzte Zugfahrten kaufen; aktuelle Preise bei KORAIL prüfen.']],
      maps: ['Karten und Wege', [
        'Für Fußwege, Bus und U-Bahn nimm Naver Map (Englisch, Japanisch, Chinesisch) oder KakaoMap (Englisch).',
        'Google Maps: Korea hat im Februar 2026 die Nutzung seiner Kartendaten durch Google unter Auflagen erlaubt, aber im November 2026 gab es noch keine Fußgänger- und Autonavigation. Vorher prüfen.',
        'Suchen auf Koreanisch funktioniert am besten. Unsere Seiten zeigen den koreanischen Namen jedes Orts zum Kopieren.']],
      sim: ['Handy und Daten', [
        'Prepaid-SIM-Karten gibt es am Flughafen Incheon und in Convenience Stores in der Stadt. Für eine physische SIM brauchst du deinen Reisepass.',
        'Reine Daten-eSIMs kannst du vor der Reise online kaufen. Die meisten koreanischen Reise-Apps brauchen mobile Daten.']],
      money: ['Geld und Steuererstattung', [
        'Karten gehen in den meisten Geschäften und Restaurants, aber nimm etwas Bargeld für Märkte und kleine Stände mit. Ausländische Karten scheitern manchmal in kleinen Läden und in koreanischen Apps.',
        'Steuererstattung (Tax Refund): Gib in einem Tax-Free-Geschäft mindestens 15.000 Won auf einem Beleg aus. Viele Geschäfte erstatten bei Einkäufen unter 1.000.000 Won sofort (bis 5.000.000 Won pro Reise). Die Waren innerhalb von 3 Monaten ausführen.']],
      help: ['Wenn du Hilfe brauchst', [
        'Polizei 112. Feuerwehr und Rettungsdienst 119.',
        'Reise-Hotline 1330 (Korea Tourism Organization): kostenlose Hilfe auf Englisch, Japanisch, Chinesisch und weiteren Sprachen. Von einem ausländischen Telefon: +82-2-1330.']]},
    src: 'Quellen', chk: d => `Geprüft am ${d}. Regeln können sich ändern – maßgeblich sind die offiziellen Seiten.`, cta: 'Reise planen und Kosten sehen: 3 Fragen',
    rel: 'Mehr für deine Reise', itin: 'Reiserouten für Korea (auf Englisch)', tr: 'Zug- und Buspreise zwischen Städten', cost: 'Tageskosten nach Stadt',
    foot: 'Hoolzzeok: Reisekostenrechner für Korea. Diese Seite enthält keine Werbung und keine Provisionslinks.'},
  'zh-tw': {title: '第一次去韓國：入境、交通卡、地圖、SIM卡、換錢 | Hoolzzeok',
   md: '入境要準備什麼、交通卡和地圖App怎麼選、SIM卡還是eSIM、要帶多少現金。' + ASOF + '用官方資料查證。',
    h1: '第一次去韓國：出發前要準備的事',
    lede: `第一次去韓國最常問的實用資訊，${ASOF}用官方資料查證。規定會變，訂之前請再看官方連結。`,
    s: {
      entry: ['入境：K-ETA與入境申報', [
        '台灣、香港、澳門、日本、美國等22個國家和地區的旅客，到2027年12月31日前都不需要K-ETA（法務部2026年11月23日宣布延長）。',
        '其他免簽國家的旅客只在官方網站 k-eta.go.kr 申請（1萬韓元，有效3年）。小心收高額手續費的仿冒網站。',
        EAC_ON ? '沒有K-ETA的人，請在飛機上或抵達機場、港口後填寫紙本入境卡。電子入境卡（e-Arrival Card）網站到2027年1月25日為止暫停使用。有K-ETA的人不用填入境卡。' : '沒有K-ETA的人，可在入境前3天內到 e-arrivalcard.go.kr 免費填寫電子入境卡。該網站在2027年1月25日前暫停使用，如果仍打不開，請在飛機上或抵達後填寫紙本入境卡。有K-ETA的人不用填入境卡。',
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
    src: '資料來源', chk: d => `${d}查證。規定可能變動，請以官方網站為準。`, cta: '規劃行程、看費用（回答3個問題）',
    rel: '其他實用頁面', itin: '韓國自由行行程與費用', tr: '城市間火車與巴士票價', cost: '各城市每日費用',
    foot: 'Hoolzzeok：韓國旅行費用計算。本頁沒有廣告或佣金連結。'}};
// 간체: 번체 문구를 OpenCC(twp→cn)로. 비자 줄은 본토 여행자에게 맞게
{ const CN = require('opencc-js').Converter({from: 'twp', to: 'cn'});
  const conv = v => typeof v === 'string' ? CN(v) : typeof v === 'function' ? (...a) => CN(String(v(...a))) : Array.isArray(v) ? v.map(conv) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v;
  const FIXCN = [['公車', '公交车'], ['公车', '公交车'], ['便利商店', '便利店'], ['儲值', '充值'], ['储值', '充值'], ['数据源', '来源'], ['纸本', '纸质']];
  const cn0 = CN; const CN2 = t => FIXCN.reduce((x, [a, b]) => x.split(a).join(b), cn0(t));
  const conv2 = v => typeof v === 'string' ? CN2(v) : typeof v === 'function' ? (...a) => CN2(String(v(...a))) : Array.isArray(v) ? v.map(conv2) : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv2(x)])) : v;
  T['zh-cn'] = conv2(T['zh-tw']);
  T['zh-cn'].s.entry[1][3] = CN2('需要簽證的旅客，請向韓國駐華使館或簽證中心確認最新規定。');
}
const EAC = EACJ.t;   // [큰 글, 할 일, 알아 둘 것, 공지 이름, 제목, 설명]
const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Segoe UI","Hiragino Sans","PingFang TC","PingFang SC","Noto Sans",system-ui,sans-serif}
header{border-bottom:2px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}h1{font-size:28px;line-height:1.35;margin:0 0 12px;text-wrap:balance}h2{font-size:21px;margin:32px 0 10px}p{margin:0 0 12px;color:var(--body)}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:8px}.src{font-size:14px;color:#5D6672}.src a,main a{color:var(--teal)}
.nb{white-space:nowrap}.now{background:#fff;border:2px solid var(--teal);border-radius:14px;padding:18px 20px 8px;margin:18px 0 22px}.now h2{margin:0 0 8px;font-size:20px;line-height:1.4;text-wrap:balance}.now p{color:var(--ink)}.now .src{color:#5D6672}
.cta{display:inline-block;background:var(--teal);color:#fff!important;padding:13px 22px;border-radius:10px;text-decoration:none;font-weight:700;margin:10px 0}.note{font-size:14px;color:#5D6672}
footer{border-top:2px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;
const url = lg => `${SITE}/${lg}/korea-travel-essentials/`;
const urls = [];
if (EAC_ON) for (const [lg, L] of Object.entries(T)) { L.title = EAC[lg][4]; L.md = EAC[lg][5]; }
for (const [lg, L] of Object.entries(T)) {
  const A = EAC[lg], box = EAC_ON ? `<section class="now" id="arrival-card"><h2>${esc(A[0])}</h2><p>${nb(A[1])}</p><p>${esc(A[2])}</p><p class="src">${link('https://www.e-arrivalcard.go.kr', A[3])} · ${EAC_CHK}</p></section>` : '';
  const secs = Object.entries(L.s).map(([k, [h, items]]) => {
    const src = (USE[k] || []).flatMap(x => (SRC[x] || []).slice(0, 3)).slice(0, 5);
    return `<h2>${esc(h)}</h2><ul>${items.map(t => `<li>${nb(t)}</li>`).join('')}</ul>${src.length ? `<p class="src">${esc(L.src)}: ${src.map(s => link(s.url, s.name)).join(' · ')}</p>` : ''}`; }).join('\n');
  const body = `<h1>${esc(L.h1)}</h1>${box}<p>${esc(L.lede)}</p>
<p class="src">${link('https://www.k-eta.go.kr', 'k-eta.go.kr')} · ${link('https://www.e-arrivalcard.go.kr', 'e-arrivalcard.go.kr')} · ${link('https://www.korail.com', 'KORAIL')} · ${link('https://english.visitkorea.or.kr', 'VISITKOREA')}</p>
${secs}
<p><a class="cta" href="/?lang=${lg === 'zh-cn' ? 'zh' : lg}&amp;qt=new">${esc(L.cta)}</a></p>
<h2>${esc(L.rel)}</h2><p><a href="/${IL(lg)}/korea-itinerary/">${esc(L.itin)}</a> · <a href="/${lg}/korea-transport/">${esc(L.tr)}</a> · <a href="/${lg}/korea-travel-cost/">${esc(L.cost)}</a></p>
<p class="note">${esc(L.chk(ASOF))}</p>`;
  const alts = Object.keys(T).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en')}">`;
  const ld = {'@context': 'https://schema.org', '@type': 'WebPage', name: L.h1, url: url(lg), dateModified: EAC_CHK, inLanguage: HREFL[lg]};
  const html = `<!doctype html>
<html lang="${HREFL[lg]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(L.title)}</title><meta name="description" content="${esc(L.md)}"><link rel="canonical" href="${url(lg)}">${alts}
<meta property="og:type" content="article"><meta property="og:image" content="${OGI(lg)}"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="Hoolzzeok"><meta property="og:title" content="${esc(L.title)}"><meta property="og:description" content="${esc(L.md)}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${css}</style></head>
<body><header><a href="/${lg}/">Hoolzzeok</a></header><main>${body}</main><footer>${esc(L.foot)}</footer></body></html>`;
  const dir = path.join(OUT, lg, 'korea-travel-essentials'); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'index.html'), html); urls.push(url(lg));
  // 언어 첫 화면에 연결(맨 위 CTA 바로 아래)
  const hub = path.join(OUT, lg, 'index.html');
  if (fs.existsSync(hub)) { let h = fs.readFileSync(hub, 'utf8'); if (!h.includes('korea-travel-essentials')) { h = h.replace(/(<a class="cta" href="\/\?lang=[^"]*">[^<]*<\/a><\/p>)/, `$1\n<p class="links"><a href="/${lg}/korea-travel-essentials/">${esc(L.h1)}</a></p>${EAC_ON ? `\n<p class="links"><a href="/${lg}/korea-travel-essentials/#arrival-card">${esc(A[0])}</a></p>` : ''}`); fs.writeFileSync(hub, h); } }
}
const sm = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(sm, 'utf8');
s = s.replace(/<url><loc>[^<]*\/korea-travel-essentials\/<\/loc>[^\n]*\n/g, '');
s = s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${EAC_CHK}</lastmod></url>`).join('\n') + '\n</urlset>');
fs.writeFileSync(sm, s);
console.log('essentials pages', urls.length);
