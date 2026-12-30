/* v302 외국어 목록 쪽(교통·하루 비용·일정)과 도시 쪽을 채우는 글·표. 요금·시간·방값은 build_guide가 사이트 자료에서 읽어 넘김.
   KTX 표 사는 법·취소 수수료·패스는 guide/transport_facts.json(출처·기준일). 문장 안 {{글|/주소/}} = 링크 */
const TF = require('./transport_facts.json');
const DUR = {en: (h, m) => h ? `${h}h${m ? ` ${m}m` : ''}` : `${m} min`, ja: (h, m) => (h ? `${h}時間` : '') + (m ? `${m}分` : ''), es: (h, m) => [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' '), fr: (h, m) => h ? `${h} h${m ? ' ' + String(m).padStart(2, '0') : ''}` : `${m} min`, de: (h, m) => [h && `${h} Std.`, m && `${m} Min.`].filter(Boolean).join(' '), 'zh-tw': (h, m) => (h ? `${h}小時` : '') + (m ? `${m}分鐘` : ''), 'zh-cn': (h, m) => (h ? `${h}小时` : '') + (m ? `${m}分钟` : '')};
const dur = (lg, t) => DUR[lg](Math.floor(t / 60), t % 60);
const P = TF.pass, R = TF.refund;

const TX = {
en: {
  T: p => [`KTX prices and tickets for visitors: Busan ${p} | Hoolzzeok`, `Fares and times for 20 routes, how to buy KTX tickets with a foreign card, what it costs to cancel, and when the KORAIL PASS pays off.`],
  ch: 'KTX, bus or plane?', ci: 'One way from Seoul:',
  cb: (d, k, b, x) => `Busan: KTX takes ${k} and the bus ${b}. KTX costs ${x} more.`, cj: (bf, kf, x) => `Jeonju: the bus costs ${bf} instead of ${kf} and takes ${x} longer. Take it if you want to save.`, cg: (a, b) => `Gangneung and Andong: KTX is faster and costs only ${a} and ${b} more than the bus.`, cs: n => `Sokcho: there is no KTX. ${n} buses a day leave from Dong Seoul Terminal.`, cz: 'Jeju: you need to fly. Flights from Seoul leave from Gimpo Airport.',
  bh: 'How do I buy KTX tickets as a visitor?',
  b: ['Use KORAIL’s site for foreign visitors ({{korail.com/global|https://www.korail.com/global/eng}}) or the Korail+ app. You can book as a guest with an email address and a number password. No Korean phone number is needed.', 'Tickets go on sale at 07:00 Korean time, two months before the travel day. Trains over {{Lunar New Year|SEOL}} and Chuseok are sold separately.', 'Visa, Mastercard and UnionPay cards issued abroad work. If yours is refused, try a card from another bank or buy at a station counter.', 'The old SRT trains from Suseo Station are now KTX trains, sold in the same place.'],
  rh: 'What does it cost to cancel a KTX ticket?', rt: ['When you cancel', 'Mon–Thu', 'Fri–Sun, holidays'], rr: ['2 days before or earlier', 'The day before', 'Travel day, up to 3 hours before', 'Less than 3 hours before', 'After the train leaves'], fr: 'Free', to: (a, b) => `${a}–${b}%`, rn: 'After the train leaves, you can only cancel at a station counter. Lunar New Year tickets cost 20–40% to cancel on the travel day.',
  ph: 'Is the KORAIL PASS worth it?', pp: (n, w) => `Usually not. The pass is only for foreign visitors. It gives unlimited rides on ${n} days that you choose within ${w} days.`, pt: ['Pass', 'Adult', 'Child 6–12'], pd: n => `${n} days`,
  p1: (a, x) => `A Seoul–Busan return costs ${a} with normal tickets, ${x} less than a 2-day pass.`, p2: a => `Seoul–Gyeongju–Busan–Seoul costs ${a}, also less than a 2-day pass.`, p3: (a, b) => `The pass pays off if you make a long day trip on each travel day. Seoul–Busan and Seoul–Yeosu returns cost ${a} in tickets, but ${b} with a 2-day pass.`, p4: 'You can reserve two seats a day. KORAIL’s pass page does not mention trains from Suseo Station, so ask first if you need them.',
  p5: 'Pass prices changed in December 2025, so older guides may show lower ones.',
  kh: 'Do children pay on KTX?', k: 'Children aged 6 to 12 pay half the adult fare. Children under 6 ride free on an adult’s lap.',
  src: 'Sources', chk: d => `Booking, cancelling and pass details checked on ${d}.`,
  // 하루 비용
  wh: 'How much does a whole trip cost?', wp: 'Per person at the standard level, two people sharing a room. It includes the room, lunch and dinner, transport inside Korea and entry fees on the route. Flights to Korea are not included.', wt: ['Trip', 'Per person'], wd: 'The days include arrival and departure.',
  ah: 'What to add to the daily price', at: ['Extra', 'One adult'], a: ['Incheon Airport to Seoul, all-stop train', 'Incheon Airport to Seoul, airport bus', 'KTX, Seoul to Busan, one way', 'Bus, Seoul to Jeonju, one way', 'Flight, Seoul to Jeju, one way', 'Gyeongbokgung Palace ticket'],
  sh: 'How much more does it cost to travel alone?', s: (a, b, c, d, e) => `You pay for the whole room. A standard day in Seoul goes from ${a} to ${b}, and in Busan from ${c} to ${d}. A hostel bed costs the same either way, about ${e} a night in Seoul.`,
  mh: 'When rooms cost more', mt: ['Motel room for two', 'Cheapest month', 'Priciest month'], mn: 'Average price per night, weekdays and weekends together (Yanolja Research, October 2025 to September 2026).',
  eh: 'Ways to spend less', e1: x => `A hostel bed saves about ${x} a night in Seoul compared with half a motel room.`, e2: x => `The bus from Seoul to Jeonju is ${x} cheaper than KTX.`, e3: (a, b) => `In Seoul a roll of gimbap costs about ${a}. A bowl of bibimbap costs about ${b}.`,
  // 일정
  nh: 'How many days do you need?', n: ['Our plans count the arrival and departure days, so 4 days means two full days.', '3 days: one full day. Stay in one city, Seoul or Busan.', '4 days: two full days. See one city well, or add a day in a second city.', '5 days: three full days. Two in the first city and one in the second is an easy pace.', '7 days: five full days. There is time for a day trip or two days in the second city.'], dh: n => `${n} days`,
  vh: 'Which second city?', vl: (t, f) => `KTX ${t}, ${f} one way`, va: f => `flight about ${f} one way`, vd: x => `A day there costs about ${x}.`,
  ds: {busan: 'Beaches, fish markets and hillside villages.', gyeongju: 'The old capital of the Silla kingdom, with royal tombs and temples.', jeonju: 'A large hanok village, and the home of bibimbap.', gangneung: 'East Sea beaches and a street of seaside cafés.', jeju: 'A volcanic island with coast walks and waterfalls. You need to fly.', yeosu: 'A southern port with small islands and a cable car over the sea.'},
  // 도시
  th: 'A trip from Seoul, per person', tn: ['1 night, 2\u00a0days', '2 nights, 3\u00a0days'], tp: by => `Two people sharing a room. It includes the round trip by ${({ktx: 'KTX', bus: 'bus', flight: 'plane'})[by]}, the room, lunch and dinner, local transport and entry fees on our suggested route.`, bus: 'bus', fl: 'flight', cl: c => `${c}: cost per day`, sep: ', '},
ja: {
  T: p => [`KTXの料金と切符の買い方：ソウル〜釜山 ${p} | Hoolzzeok`, '20区間の料金と所要時間、海外カードでのKTXの買い方、キャンセル料、KORAIL PASSが得になる場合をまとめました。'],
  ch: 'KTX・バス・飛行機、どれがいい？', ci: 'ソウルから片道で比べると：',
  cb: (d, k, b, x) => `釜山：KTXは${k}、バスは${b}。KTXのほうが${x}高いです。`, cj: (bf, kf, x) => `全州：バスは${bf}で、KTXの${kf}より安く、${x}長くかかります。節約するならバスです。`, cg: (a, b) => `江陵・安東：KTXのほうが速く、バスとの差は${a}と${b}だけです。`, cs: n => `束草：KTXはありません。東ソウルターミナルからバスが1日${n}便出ています。`, cz: '済州：飛行機で行きます。ソウルからは金浦空港発です。',
  bh: '外国人はKTXの切符をどう買う？',
  b: ['KORAILの外国人向けサイト（{{korail.com/global|https://www.korail.com/global/eng}}）かアプリ「Korail+」で買えます。会員にならなくても、メールアドレスと数字のパスワードで予約できます。韓国の電話番号はいりません。', '発売は乗車日の2か月前、韓国時間の朝7時からです。{{旧正月|SEOL}}と秋夕（チュソク）の列車は別に発売されます。', '海外発行のVisa、Mastercard、銀聯カードが使えます。使えないときは、別の銀行のカードを試すか、駅の窓口で買ってください。', '水西（スソ）駅発の旧SRTもKTXになり、同じ場所で買えます。'],
  rh: 'KTXのキャンセル料はいくら？', rt: ['キャンセルする時', '月〜木', '金〜日・祝日'], rr: ['2日前まで', '前日', '当日、出発3時間前まで', '出発3時間前を過ぎてから', '発車後'], fr: '無料', to: (a, b) => `${a}〜${b}%`, rn: '発車後のキャンセルは駅の窓口だけです。旧正月の切符は、当日のキャンセル料が20〜40%です。',
  ph: 'KORAIL PASSはお得？', pp: (n, w) => `多くの旅行では、切符を買うほうが安いです。パスは外国人旅行者専用で、${w}日の間に選んだ${n}日間、乗り放題になります。`, pt: ['パス', '大人', '子ども（6〜12歳）'], pd: n => `${n}日`,
  p1: (a, x) => `ソウル〜釜山の往復は切符で${a}。2日パスより${x}安いです。`, p2: a => `ソウル→慶州→釜山→ソウルは${a}で、これも2日パスより安くなります。`, p3: (a, b) => `乗る日ごとに遠くへ日帰りするなら、パスが得です。釜山と麗水へ1日ずつ往復すると、切符は${a}、2日パスは${b}です。`, p4: '座席は1日2回まで予約できます。水西駅発の列車に乗れるかはKORAILのパス案内に書かれていないので、必要なら先に確認してください。',
  p5: 'パスの料金は2025年12月に変わりました。古い案内には安い旧料金が載っていることがあります。',
  kh: '子どものKTX料金は？', k: '6〜12歳は大人の半額です。6歳未満は、大人のひざの上なら無料です。',
  src: '出典', chk: d => `買い方・キャンセル料・パスは${d}に確認。`,
  wh: '旅行全体ではいくらかかる？', wp: '標準の予算で、2人1室の1人分です。宿、昼食と夕食、韓国内の移動、コースの入場料が入っています。韓国までの航空券は別です。', wt: ['旅行', '1人あたり'], wd: '日数には到着日と帰国日も入っています。',
  ah: '1日の費用に足すもの', at: ['項目', '大人1人'], a: ['仁川空港→ソウル、各駅停車の列車', '仁川空港→ソウル、空港バス', 'KTX ソウル→釜山、片道', 'バス ソウル→全州、片道', '飛行機 ソウル→済州、片道', '景福宮の入場料'],
  sh: '1人旅だといくら増える？', s: (a, b, c, d, e) => `部屋代を1人で払います。標準の1日は、ソウルで${a}が${b}に、釜山で${c}が${d}になります。ゲストハウスの相部屋なら変わらず、ソウルで1泊約${e}です。`,
  mh: '宿が高い月・安い月', mt: ['モーテル（2人1室）', '安い月', '高い月'], mn: '1泊の平均料金で、平日と週末を合わせた値です（ヤノルジャリサーチ、2025年10月〜2026年9月）。',
  eh: '費用を抑える方法', e1: x => `ソウルでは、相部屋のベッドにするとモーテル2人1室より1泊約${x}安くなります。`, e2: x => `ソウルから全州へは、バスがKTXより${x}安いです。`, e3: (a, b) => `ソウルの食事は、キンパが約${a}、ビビンバが約${b}です。`,
  nh: '何日あればいい？', n: ['日数には到着日と帰国日が入っています。4日なら、丸1日使えるのは2日です。', '3日：丸1日。ソウルか釜山、1つの都市で過ごします。', '4日：丸2日。1つの都市をゆっくり見るか、2つ目の都市に1日使います。', '5日：丸3日。最初の都市に2日、2つ目の都市に1日で、無理のない日程です。', '7日：丸5日。日帰り旅行か、2つ目の都市に2日使う余裕があります。'], dh: n => `${n}日間`,
  vh: '2つ目の都市はどこがいい？', vl: (t, f) => `KTXで${t}、片道${f}`, va: f => `飛行機で片道約${f}`, vd: x => `1日の費用は約${x}。`,
  ds: {busan: '海水浴場、魚市場、坂の上の村がある港町。', gyeongju: '新羅の古都。王の古墳とお寺があります。', jeonju: '大きな韓屋村があり、ビビンバの本場です。', gangneung: '東海の海辺と、海沿いのカフェ通り。', jeju: '海岸の散歩道と滝がある火山の島。飛行機で行きます。', yeosu: '小さな島々と、海の上を渡るケーブルカーがある南の港町。'},
  th: 'ソウルからの旅行、1人あたり', tn: ['1泊2日', '2泊3日'], tp: by => `2人1室の場合です。${({ktx: 'KTX', bus: 'バス', flight: '飛行機'})[by]}の往復、宿、昼食と夕食、現地の交通、おすすめコースの入場料が入っています。`, bus: 'バス', fl: '飛行機', cl: c => `${c}の1日の費用`, sep: '、'},
'zh-tw': {
  T: p => [`KTX票價與買票方法：首爾到釜山${p} | Hoolzzeok`, '20條路線的票價和時間、用外國信用卡買KTX車票的方法、退票手續費，以及KORAIL PASS什麼時候划算。'],
  ch: 'KTX、巴士、飛機，怎麼選？', ci: '從首爾出發，單程比較：',
  cb: (d, k, b, x) => `釜山：KTX要${k}，巴士要${b}。KTX貴${x}。`, cj: (bf, kf, x) => `全州：巴士${bf}，KTX ${kf}，巴士多花${x}。想省錢就搭巴士。`, cg: (a, b) => `江陵、安東：KTX比較快，只比巴士貴${a}和${b}。`, cs: n => `束草：沒有KTX。東首爾客運站每天有${n}班巴士。`, cz: '濟州：要搭飛機。首爾的航班從金浦機場出發。',
  bh: '外國人怎麼買KTX車票？',
  b: ['可以用KORAIL的外國人網站（{{korail.com/global|https://www.korail.com/global/eng}}）或「Korail+」App。不用加入會員，用電子信箱和數字密碼就能訂票，也不需要韓國手機號碼。', '車票在搭車日的兩個月前、韓國時間早上7點開賣。{{韓國春節|SEOL}}和中秋的列車另外開賣。', '可以刷海外發行的Visa、Mastercard和銀聯卡。如果刷不過，換一張別家銀行的卡，或到車站窗口購買。', '從水西站出發的原SRT現在也是KTX，在同一個地方買票。'],
  rh: 'KTX退票要付多少手續費？', rt: ['退票時間', '週一～週四', '週五～週日、假日'], rr: ['2天前或更早', '前一天', '當天，發車3小時前', '發車前不到3小時', '發車後'], fr: '免費', to: (a, b) => `${a}～${b}%`, rn: '發車後只能到車站窗口退票。韓國春節的車票，當天退票要付20～40%。',
  ph: 'KORAIL PASS划算嗎？', pp: (n, w) => `大多數行程直接買車票比較便宜。這張通票只賣給外國旅客，在${w}天內任選${n}天，可以不限次數搭車。`, pt: ['通票', '成人', '兒童（6～12歲）'], pd: n => `${n}天`,
  p1: (a, x) => `首爾到釜山來回，買車票是${a}，比2天通票便宜${x}。`, p2: a => `首爾→慶州→釜山→首爾是${a}，也比2天通票便宜。`, p3: (a, b) => `如果搭車的每一天都當天來回遠地，通票才划算。釜山和麗水各來回一天，車票要${a}，2天通票是${b}。`, p4: '每天可以預訂兩個座位。KORAIL的通票說明沒有提到從水西站出發的列車，需要的話請先詢問。',
  p5: '通票價格在2025年12月調整過，舊文章可能還寫著較低的舊價。',
  kh: '小孩搭KTX要買票嗎？', k: '6～12歲是成人票的一半。未滿6歲坐在大人腿上免費。',
  src: '資料來源', chk: d => `買票、退票和通票內容於${d}查證。`,
  wh: '整趟旅行要花多少？', wp: '標準預算、兩人一間房的每人花費。包含住宿、午餐和晚餐、韓國境內交通，以及行程中的門票。不含到韓國的機票。', wt: ['行程', '每人'], wd: '天數包含抵達日和回程日。',
  ah: '每日花費以外要加的錢', at: ['項目', '成人1人'], a: ['仁川機場到首爾，機場鐵路普通列車', '仁川機場到首爾，機場巴士', 'KTX 首爾到釜山，單程', '巴士 首爾到全州，單程', '飛機 首爾到濟州，單程', '景福宮門票'],
  sh: '一個人旅行會多花多少？', s: (a, b, c, d, e) => `房費要自己全付。標準的一天，在首爾從${a}變成${b}，在釜山從${c}變成${d}。住青年旅館床位則不變，首爾一晚約${e}。`,
  mh: '哪個月住宿貴', mt: ['汽車旅館雙人房', '最便宜的月份', '最貴的月份'], mn: '每晚平均房價，平日和週末合計（Yanolja Research，2025年10月至2026年9月）。',
  eh: '省錢的方法', e1: x => `在首爾，住青年旅館床位比兩人分一間汽車旅館，每晚省約${x}。`, e2: x => `從首爾到全州，巴士比KTX便宜${x}。`, e3: (a, b) => `在首爾，一條海苔飯捲約${a}，一碗拌飯約${b}。`,
  nh: '要安排幾天？', n: ['天數包含抵達日和回程日，所以4天的行程，完整的遊玩日是2天。', '3天：1個完整的遊玩日。待在首爾或釜山一座城市。', '4天：2個完整的遊玩日。好好逛一座城市，或加一天去第二座城市。', '5天：3個完整的遊玩日。第一座城市2天、第二座城市1天，步調剛好。', '7天：5個完整的遊玩日。可以加一趟近郊一日遊，或在第二座城市待2天。'], dh: n => `${n}天`,
  vh: '第二座城市選哪裡？', vl: (t, f) => `KTX ${t}，單程${f}`, va: f => `飛機單程約${f}`, vd: x => `每天花費約${x}。`,
  ds: {busan: '有海灘、魚市場和山坡村落的港口城市。', gyeongju: '新羅古都，有王陵和古寺。', jeonju: '有大片韓屋村，也是拌飯的故鄉。', gangneung: '東海岸的海灘和海邊咖啡街。', jeju: '有海岸步道和瀑布的火山島，要搭飛機去。', yeosu: '有小島和海上纜車的南部港口城市。'},
  th: '從首爾出發的旅行花費，每人', tn: ['2天1夜', '3天2夜'], tp: by => `以兩人一間房計算。包含${({ktx: 'KTX', bus: '巴士', flight: '飛機'})[by]}來回、住宿、午餐和晚餐、當地交通，以及推薦行程的門票。`, bus: '巴士', fl: '飛機', cl: c => `${c}每日花費`, sep: '、'},
es: {
  T: p => [`Precios del KTX y billetes: Seúl–Busan ${p} | Hoolzzeok`, 'Precios y tiempos de 20 rutas, cómo comprar billetes de KTX con tarjeta extranjera, cuánto cuesta cancelar y cuándo compensa el KORAIL PASS.'],
  ch: '¿KTX, autobús o avión?', ci: 'Solo ida desde Seúl:',
  cb: (d, k, b, x) => `Busan: el KTX tarda ${k} y el autobús ${b}. El KTX cuesta ${x} más.`, cj: (bf, kf, x) => `Jeonju: el autobús cuesta ${bf} en vez de ${kf} y tarda ${x} más. Es la opción para ahorrar.`, cg: (a, b) => `Gangneung y Andong: el KTX es más rápido y solo cuesta ${a} y ${b} más que el autobús.`, cs: n => `Sokcho: no hay KTX. Salen ${n} autobuses al día de Dong Seoul Terminal.`, cz: 'Jeju: hay que ir en avión. Desde Seúl se sale del aeropuerto de Gimpo.',
  bh: '¿Cómo compro billetes de KTX si soy turista?',
  b: ['Usa la web de KORAIL para extranjeros ({{korail.com/global|https://www.korail.com/global/eng}}) o la app Korail+. Puedes reservar sin ser miembro, con un correo electrónico y una contraseña numérica. No hace falta un número de teléfono coreano.', 'Los billetes salen a la venta a las 07:00, hora de Corea, dos meses antes del viaje. Los trenes del {{Año Nuevo lunar|SEOL}} y de Chuseok se venden aparte.', 'Funcionan las tarjetas Visa, Mastercard y UnionPay emitidas fuera de Corea. Si la tuya falla, prueba con la de otro banco o compra en la taquilla de la estación.', 'Los antiguos trenes SRT de la estación Suseo ahora son KTX y se compran en el mismo sitio.'],
  rh: '¿Cuánto cuesta cancelar un billete de KTX?', rt: ['Cuándo cancelas', 'Lun–jue', 'Vie–dom y festivos'], rr: ['2 días antes o más', 'El día anterior', 'El mismo día, hasta 3 horas antes', 'Menos de 3 horas antes', 'Tras la salida del tren'], fr: 'Gratis', to: (a, b) => `${a}–${b} %`, rn: 'Tras la salida del tren solo se puede cancelar en la taquilla. En los billetes del Año Nuevo lunar, cancelar el mismo día cuesta un 20–40 %.',
  ph: '¿Compensa el KORAIL PASS?', pp: (n, w) => `Casi nunca. El pase es solo para visitantes extranjeros y da viajes ilimitados durante ${n} días que eliges dentro de un plazo de ${w} días.`, pt: ['Pase', 'Adulto', 'Niño 6–12'], pd: n => `${n} días`,
  p1: (a, x) => `Seúl–Busan ida y vuelta cuesta ${a} con billetes normales, ${x} menos que el pase de 2 días.`, p2: a => `Seúl–Gyeongju–Busan–Seúl cuesta ${a}, también menos que el pase de 2 días.`, p3: (a, b) => `El pase compensa si cada día de viaje haces una excursión larga. Ir y volver a Busan un día y a Yeosu otro cuesta ${a} en billetes y ${b} con el pase de 2 días.`, p4: 'Puedes reservar dos asientos al día. La página del pase no menciona los trenes de la estación Suseo: pregunta antes si los necesitas.',
  p5: 'Los precios del pase cambiaron en diciembre de 2025: las guías antiguas pueden mostrar precios más bajos.',
  kh: '¿Pagan los niños en el KTX?', k: 'De 6 a 12 años pagan la mitad. Los menores de 6 viajan gratis en el regazo de un adulto.',
  src: 'Fuentes', chk: d => `Compra, cancelación y pase comprobados el ${d}.`,
  wh: '¿Cuánto cuesta un viaje completo?', wp: 'Por persona, nivel estándar, dos personas en una habitación. Incluye alojamiento, comida y cena, transporte dentro de Corea y entradas de la ruta. No incluye los vuelos a Corea.', wt: ['Viaje', 'Por persona'], wd: 'Los días incluyen la llegada y la salida.',
  ah: 'Qué hay que sumar al precio diario', at: ['Extra', 'Un adulto'], a: ['Aeropuerto de Incheon a Seúl, tren con paradas', 'Aeropuerto de Incheon a Seúl, autobús', 'KTX Seúl–Busan, solo ida', 'Autobús Seúl–Jeonju, solo ida', 'Vuelo Seúl–Jeju, solo ida', 'Entrada al palacio Gyeongbokgung'],
  sh: '¿Cuánto más cuesta viajar solo?', s: (a, b, c, d, e) => `Pagas la habitación entera. Un día estándar en Seúl pasa de ${a} a ${b}, y en Busan de ${c} a ${d}. Una cama de hostal cuesta lo mismo, unos ${e} por noche en Seúl.`,
  mh: 'Cuándo sube el alojamiento', mt: ['Motel, habitación para dos', 'Mes más barato', 'Mes más caro'], mn: 'Precio medio por noche, entre semana y fines de semana juntos (Yanolja Research, de octubre de 2025 a septiembre de 2026).',
  eh: 'Cómo gastar menos', e1: x => `En Seúl, una cama de hostal ahorra unos ${x} por noche frente a media habitación de motel.`, e2: x => `De Seúl a Jeonju, el autobús cuesta ${x} menos que el KTX.`, e3: (a, b) => `En Seúl, un rollo de gimbap cuesta unos ${a} y un bibimbap, unos ${b}.`,
  ds: {}, th: 'Un viaje desde Seúl, por persona', tn: ['1 noche, 2\u00a0días', '2 noches, 3\u00a0días'], tp: by => `Dos personas en una habitación. Incluye ida y vuelta en ${({ktx: 'KTX', bus: 'autobús', flight: 'avión'})[by]}, alojamiento, comida y cena, transporte local y entradas de la ruta sugerida.`, bus: 'autobús', fl: 'avión', cl: c => `${c}: coste por día`, sep: ', '},
fr: {
  T: p => [`Prix du KTX et billets : Séoul–Busan ${p} | Hoolzzeok`, 'Prix et durées de 20 trajets, comment acheter un billet de KTX avec une carte étrangère, frais d’annulation et quand le KORAIL PASS est rentable.'],
  ch: 'KTX, bus ou avion ?', ci: 'Aller simple depuis Séoul :',
  cb: (d, k, b, x) => `Busan : ${k} en KTX, ${b} en bus. Le KTX coûte ${x} de plus.`, cj: (bf, kf, x) => `Jeonju : le bus coûte ${bf} au lieu de ${kf} et met ${x} de plus. C’est le bon choix pour économiser.`, cg: (a, b) => `Gangneung et Andong : le KTX est plus rapide et ne coûte que ${a} et ${b} de plus que le bus.`, cs: n => `Sokcho : pas de KTX. ${n} bus par jour partent de Dong Seoul Terminal.`, cz: 'Jeju : il faut prendre l’avion. Depuis Séoul, les vols partent de l’aéroport de Gimpo.',
  bh: 'Comment acheter un billet de KTX en tant que touriste ?',
  b: ['Utilisez le site de KORAIL pour les étrangers ({{korail.com/global|https://www.korail.com/global/eng}}) ou l’application Korail+. Vous pouvez réserver sans être membre, avec une adresse e-mail et un mot de passe à chiffres. Pas besoin de numéro de téléphone coréen.', 'La vente ouvre à 7 h, heure de Corée, deux mois avant le voyage. Les trains du {{Nouvel an lunaire|SEOL}} et de Chuseok sont vendus à part.', 'Les cartes Visa, Mastercard et UnionPay émises à l’étranger sont acceptées. En cas de refus, essayez la carte d’une autre banque ou achetez au guichet de la gare.', 'Les anciens trains SRT de la gare de Suseo sont maintenant des KTX, vendus au même endroit.'],
  rh: 'Combien coûte l’annulation d’un billet de KTX ?', rt: ['Moment de l’annulation', 'Lun–jeu', 'Ven–dim, jours fériés'], rr: ['2 jours avant ou plus tôt', 'La veille', 'Le jour même, jusqu’à 3 h avant', 'Moins de 3 h avant', 'Après le départ du train'], fr: 'Gratuit', to: (a, b) => `${a}–${b} %`, rn: 'Après le départ du train, l’annulation se fait seulement au guichet. Pour les billets du Nouvel an lunaire, annuler le jour même coûte 20 à 40 %.',
  ph: 'Le KORAIL PASS est-il rentable ?', pp: (n, w) => `Rarement. Le pass est réservé aux visiteurs étrangers et donne des trajets illimités pendant ${n} jours choisis sur une période de ${w} jours.`, pt: ['Pass', 'Adulte', 'Enfant 6–12 ans'], pd: n => `${n} jours`,
  p1: (a, x) => `Un aller-retour Séoul–Busan coûte ${a} avec des billets normaux, ${x} de moins que le pass 2 jours.`, p2: a => `Séoul–Gyeongju–Busan–Séoul coûte ${a}, là aussi moins que le pass 2 jours.`, p3: (a, b) => `Le pass est rentable si vous faites une longue excursion chaque jour de voyage. Aller et revenir de Busan un jour et de Yeosu un autre coûte ${a} en billets, contre ${b} avec le pass 2 jours.`, p4: 'Vous pouvez réserver deux places par jour. La page du pass ne parle pas des trains de la gare de Suseo : renseignez-vous avant si vous en avez besoin.',
  p5: 'Les prix du pass ont changé en décembre 2025 : les anciens guides peuvent afficher des prix plus bas.',
  kh: 'Les enfants paient-ils le KTX ?', k: 'De 6 à 12 ans, ils paient moitié prix. Les moins de 6 ans voyagent gratuitement sur les genoux d’un adulte.',
  src: 'Sources', chk: d => `Achat, annulation et pass vérifiés le ${d}.`,
  wh: 'Combien coûte un voyage complet ?', wp: 'Par personne, niveau standard, deux personnes par chambre. Comprend l’hébergement, le déjeuner et le dîner, les transports en Corée et les entrées du parcours. Les vols vers la Corée ne sont pas compris.', wt: ['Voyage', 'Par personne'], wd: 'Les jours d’arrivée et de départ sont comptés.',
  ah: 'Ce qu’il faut ajouter au prix par jour', at: ['Supplément', 'Un adulte'], a: ['Aéroport d’Incheon–Séoul, train omnibus', 'Aéroport d’Incheon–Séoul, bus', 'KTX Séoul–Busan, aller simple', 'Bus Séoul–Jeonju, aller simple', 'Vol Séoul–Jeju, aller simple', 'Entrée du palais Gyeongbokgung'],
  sh: 'Combien coûte en plus un voyage en solo ?', s: (a, b, c, d, e) => `Vous payez la chambre entière. Une journée standard à Séoul passe de ${a} à ${b}, et à Busan de ${c} à ${d}. Un lit en auberge coûte la même chose, environ ${e} la nuit à Séoul.`,
  mh: 'Quand les chambres coûtent plus cher', mt: ['Chambre de motel pour deux', 'Mois le moins cher', 'Mois le plus cher'], mn: 'Prix moyen par nuit, semaine et week-end confondus (Yanolja Research, d’octobre 2025 à septembre 2026).',
  eh: 'Comment dépenser moins', e1: x => `À Séoul, un lit en auberge fait économiser environ ${x} par nuit par rapport à une demi-chambre de motel.`, e2: x => `De Séoul à Jeonju, le bus coûte ${x} de moins que le KTX.`, e3: (a, b) => `À Séoul, un rouleau de gimbap coûte environ ${a} et un bibimbap environ ${b}.`,
  ds: {}, th: 'Un voyage depuis Séoul, par personne', tn: ['1 nuit, 2\u00a0jours', '2 nuits, 3\u00a0jours'], tp: by => `Deux personnes par chambre. Comprend l’aller-retour en ${({ktx: 'KTX', bus: 'bus', flight: 'avion'})[by]}, l’hébergement, le déjeuner et le dîner, les transports locaux et les entrées du parcours conseillé.`, bus: 'bus', fl: 'avion', cl: c => `${c} : coût par jour`, sep: ', '},
de: {
  T: p => [`KTX-Preise und Tickets: Seoul–Busan ${p} | Hoolzzeok`, 'Preise und Fahrzeiten für 20 Strecken, KTX-Tickets mit ausländischer Karte kaufen, Stornogebühren und wann sich der KORAIL PASS lohnt.'],
  ch: 'KTX, Bus oder Flugzeug?', ci: 'Einfache Fahrt ab Seoul:',
  cb: (d, k, b, x) => `Busan: ${k} mit dem KTX, ${b} mit dem Bus. Der KTX kostet ${x} mehr.`, cj: (bf, kf, x) => `Jeonju: Der Bus kostet ${bf} statt ${kf} und braucht ${x} länger. Gut zum Sparen.`, cg: (a, b) => `Gangneung und Andong: Der KTX ist schneller und kostet nur ${a} und ${b} mehr als der Bus.`, cs: n => `Sokcho: Es gibt keinen KTX. ${n} Busse am Tag fahren ab Dong Seoul Terminal.`, cz: 'Jeju: Man muss fliegen. Ab Seoul starten die Flüge am Flughafen Gimpo.',
  bh: 'Wie kaufe ich als Tourist KTX-Tickets?',
  b: ['Nutze die KORAIL-Seite für Ausländer ({{korail.com/global|https://www.korail.com/global/eng}}) oder die App Korail+. Du kannst als Gast buchen, mit E-Mail-Adresse und Zahlenpasswort. Eine koreanische Telefonnummer brauchst du nicht.', 'Der Verkauf startet um 7 Uhr koreanischer Zeit, zwei Monate vor dem Reisetag. Züge zum {{Mondneujahr|SEOL}} und zu Chuseok werden getrennt verkauft.', 'Visa, Mastercard und UnionPay aus dem Ausland funktionieren. Wird deine Karte abgelehnt, nimm die Karte einer anderen Bank oder kaufe am Schalter im Bahnhof.', 'Die früheren SRT-Züge ab Bahnhof Suseo heißen jetzt KTX und werden am selben Ort verkauft.'],
  rh: 'Was kostet es, ein KTX-Ticket zu stornieren?', rt: ['Zeitpunkt', 'Mo–Do', 'Fr–So, Feiertage'], rr: ['2 Tage vorher oder früher', 'Am Vortag', 'Am Reisetag, bis 3 Std. vorher', 'Weniger als 3 Std. vorher', 'Nach der Abfahrt'], fr: 'Kostenlos', to: (a, b) => `${a}–${b} %`, rn: 'Nach der Abfahrt geht das nur am Schalter. Tickets zum Mondneujahr kosten am Reisetag 20–40 % Stornogebühr.',
  ph: 'Lohnt sich der KORAIL PASS?', pp: (n, w) => `Meistens nicht. Den Pass gibt es nur für ausländische Besucher. Er gilt für beliebig viele Fahrten an ${n} Tagen, die du innerhalb von ${w} Tagen auswählst.`, pt: ['Pass', 'Erwachsene', 'Kinder 6–12'], pd: n => `${n} Tage`,
  p1: (a, x) => `Seoul–Busan hin und zurück kostet mit normalen Tickets ${a}, ${x} weniger als der 2-Tage-Pass.`, p2: a => `Seoul–Gyeongju–Busan–Seoul kostet ${a}, ebenfalls weniger als der 2-Tage-Pass.`, p3: (a, b) => `Der Pass lohnt sich, wenn du an jedem Reisetag einen weiten Tagesausflug machst. Busan und Yeosu, je hin und zurück, kosten ${a} mit Tickets und ${b} mit dem 2-Tage-Pass.`, p4: 'Du kannst zwei Sitzplätze am Tag reservieren. Die Pass-Seite nennt Züge ab Bahnhof Suseo nicht. Frag vorher nach, wenn du sie brauchst.',
  p5: 'Die Passpreise haben sich im Dezember 2025 geändert. Ältere Reiseführer nennen oft noch niedrigere Preise.',
  kh: 'Zahlen Kinder im KTX?', k: 'Kinder von 6 bis 12 zahlen die Hälfte. Kinder unter 6 fahren auf dem Schoß kostenlos mit.',
  src: 'Quellen', chk: d => `Kauf, Storno und Pass geprüft am ${d}.`,
  wh: 'Was kostet eine ganze Reise?', wp: 'Pro Person auf Standard-Niveau, zwei Personen im Zimmer. Enthalten sind Unterkunft, Mittag- und Abendessen, Transport in Korea und Eintritte der Route. Flüge nach Korea sind nicht enthalten.', wt: ['Reise', 'Pro Person'], wd: 'An- und Abreisetag sind mitgezählt.',
  ah: 'Was zum Tagespreis dazukommt', at: ['Extra', 'Ein Erwachsener'], a: ['Flughafen Incheon–Seoul, Zug mit allen Halten', 'Flughafen Incheon–Seoul, Bus', 'KTX Seoul–Busan, einfach', 'Bus Seoul–Jeonju, einfach', 'Flug Seoul–Jeju, einfach', 'Eintritt Gyeongbokgung-Palast'],
  sh: 'Wie viel teurer ist es allein?', s: (a, b, c, d, e) => `Du zahlst das ganze Zimmer. Ein Standardtag kostet in Seoul ${b} statt ${a}, in Busan ${d} statt ${c}. Ein Hostelbett kostet gleich viel, in Seoul etwa ${e} pro Nacht.`,
  mh: 'Wann Zimmer mehr kosten', mt: ['Motelzimmer für zwei', 'Günstigster Monat', 'Teuerster Monat'], mn: 'Durchschnitt pro Nacht, Wochentage und Wochenenden zusammen (Yanolja Research, Oktober 2025 bis September 2026).',
  eh: 'So gibst du weniger aus', e1: x => `Ein Hostelbett spart in Seoul etwa ${x} pro Nacht gegenüber einem halben Motelzimmer.`, e2: x => `Von Seoul nach Jeonju ist der Bus ${x} günstiger als der KTX.`, e3: (a, b) => `In Seoul kostet eine Rolle Gimbap etwa ${a} und eine Schüssel Bibimbap etwa ${b}.`,
  ds: {}, th: 'Eine Reise ab Seoul, pro Person', tn: ['1 Nacht, 2\u00a0Tage', '2 Nächte, 3\u00a0Tage'], tp: by => `Zwei Personen im Zimmer. Enthalten sind Hin- und Rückfahrt mit ${({ktx: 'dem KTX', bus: 'dem Bus', flight: 'dem Flugzeug'})[by]}, Unterkunft, Mittag- und Abendessen, Nahverkehr und Eintritte der empfohlenen Route.`, bus: 'Bus', fl: 'Flug', cl: c => `${c}: Kosten pro Tag`, sep: ', '}};

/* 간체는 번체에서 바꿈(대만 말 → 대륙 말) */
{ const CN = require('opencc-js').Converter({from: 'twp', to: 'cn'}), FIX = [['首尔到', '首尔到'], ['客运站', '客运站'], ['划算', '划算'], ['搭飞机', '坐飞机'], ['搭巴士', '坐大巴'], ['搭车', '乘车'], ['搭KTX', '坐KTX'], ['巴士', '大巴'], ['机场大巴', '机场大巴'], ['计程车', '出租车'], ['手机号码', '手机号'], ['电子信箱', '邮箱'], ['电子邮箱', '邮箱'], ['加入会员', '注册会员'], ['开卖', '开售'], ['车票', '车票'], ['假日', '节假日'], ['节节假日', '节假日'], ['饭店', '酒店'], ['行程', '行程'], ['查证', '核实'], ['划过', '划过'], ['「', '“'], ['」', '”'], ['步调', '节奏'], ['近郊一日游', '周边一日游'], ['海苔饭卷', '紫菜包饭'], ['青年旅馆', '青年旅舍'], ['韩国境内', '韩国国内'], ['星期', '周'], ['划卡', '刷卡'], ['旅客', '游客'], ['抵达日和回程日', '抵达日和返程日'], ['来回', '往返'], ['海外发行', '境外发行'], ['2天1夜', '2天1晚'], ['3天2夜', '3天2晚'], ['汽车旅馆双人房', '汽车旅馆双人间']];
  const c = t => FIX.reduce((x, [a, z]) => x.split(a).join(z), CN(t)), go = v => typeof v === 'string' ? c(v) : typeof v === 'function' ? (...a) => { const r = v(...a); return typeof r === 'string' ? c(r) : go(r); } : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x)])) : v;
  TX['zh-cn'] = go(TX['zh-tw']); }

module.exports = ({lg, esc, won, money, mcell, nm, city, route, air, L7, seol}) => {
  const X = TX[lg], cj = /^(ja|zh)/.test(lg), D = t => dur(lg, t), r1 = n => Math.round(n / 1000) * 1000, r100 = n => Math.round(n / 100) * 100;
  if (!X) throw new Error('목록 쪽 글 없음 ' + lg);
  const inl = t => esc(t).replace(/\{\{(.+?)\|(.+?)\}\}/g, (m, a, u) => u === 'SEOL' ? `<a href="${seol}">${a}</a>` : `<a href="${u}"${/^https/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`), bare = t => t.replace(/\{\{(.+?)\|.+?\}\}/g, '$1');
  const ul = a => `<ul>${a.filter(Boolean).map(t => `<li>${inl(t)}</li>`).join('')}</ul>`, h2 = t => `<h2>${esc(t)}</h2>`, jn = a => a.filter(Boolean).map(bare).join(cj ? '' : ' ');
  const tbl = (hd, rows) => `<div class="wrap"><table><thead><tr>${hd.map((h, i) => `<th${i ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.join('')}</tr>`).join('')}</tbody></table></div>`, td = t => `<td>${t}</td>`, tn = (t, s) => `<td class="n">${esc(t)}${s ? `<small class="lc">${esc(s)}</small>` : ''}</td>`;
  const rt = z => { const g = route('seoul', z) || {}; return {kf: g.train ? g.train.fare : 0, kt: g.train ? g.train.min : 0, bf: g.bus ? (g.bus.up ? g.bus.fare : g.bus.cheap) : 0, bt: g.bus && g.bus.info ? g.bus.info.min : 0, bn: g.bus && g.bus.info ? g.bus.info.n : 0}; };
  const bu = rt('busan'), je = rt('jeonju'), ga = rt('gangneung'), an = rt('andong'), so = rt('sokcho'), ye = rt('yeosu'), gy = rt('gyeongju'), bg = (route('busan', 'gyeongju') || {}).train, faq = [];
  const q = (h, a) => { faq.push([h, a]); return h2(h); };
  return {
    title: () => X.T(won(bu.kf)), dur: D,
    /* 교통 목록 쪽 */
    transport: () => {
      const c = [bu.kt && bu.bt && bu.kf > bu.bf && X.cb(0, D(bu.kt), D(bu.bt), won(bu.kf - bu.bf)), je.kf > je.bf && je.bt > je.kt && X.cj(won(je.bf), won(je.kf), D(je.bt - je.kt)), ga.kf > ga.bf && an.kf > an.bf && X.cg(won(ga.kf - ga.bf), won(an.kf - an.bf)), so.bn && X.cs(so.bn), X.cz];
      const p2 = P.adult[0], rb = bu.kf * 2, tri = gy.kf && bg ? gy.kf + bg.fare + bu.kf : 0, two = bu.kf * 2 + ye.kf * 2;
      const pl = [rb < p2 && X.p1(won(rb), won(p2 - rb)), tri && tri < p2 && X.p2(won(tri)), ye.kf && two > p2 && X.p3(won(two), won(p2)), X.p4, X.p5];
      const f = (a, v) => typeof v === 'object' ? X.to(v[0], v[1]) : v === 0 ? X.fr : v === R.min ? won(v) : `${v}%`.replace('%', /^(es|fr|de)$/.test(lg) ? ' %' : '%');
      const rows = ['d2', 'd1', 'h3', 'last', 'after'].map((k, i) => [td(esc(X.rr[i])), tn(f(k, R.weekday[k])), tn(f(k, R.weekend[k]))]);
      const pp = X.pp(cj ? `${P.days[0]}${lg === 'ja' ? '〜' : '～'}${P.days[3]}` : `${P.days[0]}–${P.days[3]}`, P.window);
      const html = `${h2(X.ch)}<p>${esc(X.ci)}</p>${ul(c)}
${q(X.bh, jn(X.b))}${ul(X.b)}
${q(X.rh, ['weekday', 'weekend'].map((w, j) => `${X.rt[j + 1]}${cj ? '：' : ': '}${['d2', 'd1', 'h3', 'last'].map((k, i) => `${X.rr[i]} ${f(k, R[w][k])}`).join(X.sep)}${cj ? '。' : '.'}`).join(cj ? '' : ' '))}${tbl(X.rt, rows)}<p>${esc(X.rn)}</p>
${q(X.ph, jn([pp, ...pl]))}<p>${esc(pp)}</p>${tbl(X.pt, P.days.map((n, i) => [td(esc(X.pd(n))), mcell(money(P.adult[i])), mcell(money(P.child[i]))]))}${ul(pl)}
${q(X.kh, X.k)}<p>${esc(X.k)}</p>`;
      return {html, faq, src: `<p class="note">${esc(X.chk(L7(TF.asof)))} ${esc(X.src)}${cj ? '：' : lg === 'fr' ? '\u00a0: ' : ': '}${TF.sources.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(cj ? '、' : ', ')}</p>`}; },
    /* 하루 비용 목록 쪽. trips = [[제목, 금액, 주소]] */
    cost: trips => {
      const S = city('seoul'), B = city('busan'), solo = c => c.r.standard.day + r1(c.r.standard.lodging), pal = S.x.fee['경복궁'], fl = (route('seoul', 'jeju') || {}).fl;
      if (!pal || !fl) throw new Error('하루 비용 쪽: 경복궁 입장료나 제주 항공료 없음');
      const st = X.s(money(S.r.standard.day), money(solo(S)), money(B.r.standard.day), money(solo(B)), money(r1(S.r.budget.lodging)));
      const add = [air.allstop.t1, air.bus.lo, bu.kf, je.bf, r100(fl), pal], links = [`/${lg}/korea-airport-transfer/`, `/${lg}/korea-airport-transfer/`, `/${lg}/korea-transport/seoul-to-busan/`, `/${lg}/korea-transport/seoul-to-jeonju/`, `/${lg}/korea-transport/seoul-to-jeju/`, `/${lg}/korea-travel-cost/seoul/`];
      const mon = m => L7.mo[m], mm = ['seoul', 'busan', 'gangneung', 'jeju'].map(id => { const c = city(id), a = c.x.motel, mn = Math.min(...a), mx = Math.max(...a); return [td(esc(nm(id, c.en))), tn(mon(a.indexOf(mn)), won(r1(mn))), tn(mon(a.indexOf(mx)), won(r1(mx)))]; });
      const dorm = r1(S.r.standard.lodging) - r1(S.r.budget.lodging), eat = [dorm > 0 && X.e1(won(dorm)), je.kf > je.bf && X.e2(won(je.kf - je.bf)), X.e3(won(r100(S.x.food[7])), won(r100(S.x.food[1]))), L7.pal, L7.mus];
      const html = `${q(X.wh, `${X.wp}${cj ? '' : ' '}${trips.map(t => `${t[0]} ${t[1]}`).join(X.sep)}${cj ? '。' : '.'}`)}<p>${esc(X.wp)}</p>${tbl(X.wt, trips.map(t => [td(`<a href="${t[2]}">${esc(t[0])}</a>`), tn(t[1])]))}<p class="note">${esc(X.wd)}</p>
${h2(X.ah)}${tbl(X.at, add.map((v, i) => [td(`<a href="${links[i]}">${esc(X.a[i])}</a>`), mcell((i === 4 ? '~' : '') + money(v))]))}
${q(X.sh, st)}<p>${esc(st)}</p>
${h2(X.mh)}${tbl(X.mt, mm)}<p class="note">${esc(X.mn)}</p>
${h2(X.eh)}${ul(eat)}`;
      return {html, faq}; },
    /* 일정 목록 쪽(영·일·번체·간체): 며칠이 필요한지, 두 번째 도시 고르기 */
    itin: () => { const ids = ['busan', 'gyeongju', 'jeonju', 'gangneung', 'jeju'];
      const line = id => { const c = city(id), g = rt(id), f = (route('seoul', id) || {}).fl, how = g.kf ? X.vl(D(g.kt), won(g.kf)) : X.va(won(r100(f)));
        return `<li><b>${esc(nm(id, c.en))}</b>${cj ? '（' : ' ('}${esc(how)}${cj ? '）' : ')'}${cj ? '' : ' '}${esc(X.ds[id])}${cj ? '' : ' '}<a href="/${lg}/korea-travel-cost/${id}/">${esc(X.vd(money(c.r.standard.day)))}</a></li>`; };
      return {need: `${q(X.nh, jn(X.n))}${ul(X.n)}`, second: `${h2(X.vh)}<ul>${ids.map(line).join('')}</ul>`, dh: X.dh, faq}; },
    /* 도시 쪽: 서울에서 다녀오는 값, 가는 법 한 줄 */
    trip: (c, lvl) => c.trip ? `<h2>${esc(X.th)}</h2>${tbl(['', lvl.budget, lvl.standard, lvl.comfort], [0, 1].map(i => [td(esc(X.tn[i])), ...['budget', 'standard', 'comfort'].map(k => mcell(money(c.trip[i][k])))]))}<p>${esc(X.tp(c.trip.by))}</p>` : '',
    go: g => [g.train && `KTX ${D(g.train.min)}, ${won(g.train.fare)}`, g.bus && `${X.bus}${g.bus.info ? ' ' + D(g.bus.info.min) : ''}, ${won(g.bus.up ? g.bus.fare : g.bus.cheap)}`, !g.train && !g.bus && g.fl && `${X.fl} ~${won(r100(g.fl))}`].filter(Boolean).join(cj ? '；' : '; ').replace(/, /g, X.sep),
    ds: id => X.ds[id] || '', cl: X.cl};
};
module.exports.TX = TX;
