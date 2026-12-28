/* v286 설 연휴 안내. 한국어 /seollal/, 외국어 /{en,ja,zh-tw,zh-cn}/korea-lunar-new-year/
   사용: node build_seollal.js [사이트 폴더]   (build_daytrips.js 뒤, build_og_trip.js·build_nav.py 앞)
   - 사실은 guide/seollal_facts.json. 2027년에 아직 발표 안 된 것은 '2026년에는 …'으로만 적음(미리 단정하지 않음)
   - 예매 날짜가 나오면 facts.train.sale만 채우면 글이 바뀜. 연휴가 끝나면 '끝났어요, 다음 설은 …'으로 저절로 바뀌고 언어 첫 화면 링크도 빠짐
   - 한국어 금액은 계산기(2월, 2박 3일)와 같은 값 */
const fs = require('fs'), path = require('path'), {chromium} = require('playwright');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com', SITE = 'https://www.hoolzzeok.com', SRC = '/home/claude/hoolzzeok_site/index.html';
const J = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')), F = J('guide/seollal_facts.json'), PHO = J('guide/photos.json'), HERO = J('guide/photo_hero.json');
const TODAY = process.env.HZ_TODAY || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), OVER = TODAY > F.to, SALE = F.train.sale;
const HREFL = {en: 'en', ja: 'ja', 'zh-tw': 'zh-Hant-TW', 'zh-cn': 'zh-Hans'}, LQ = lg => lg === 'zh-cn' ? 'zh' : lg, SLUG = 'korea-lunar-new-year';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ko = s => esc(s).replace(/\[\[(.+?)\]\]/g, '<span lang="ko">$1</span>');   // [[휴무]] = 외국어 쪽에 일부러 넣는 한국어 낱말
const MD = {en: d => `${+d.slice(8, 10)} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+d.slice(5, 7) - 1]}`, ja: d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日`, 'zh-tw': d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日`, 'zh-cn': d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日`, ko: d => `${+d.slice(5, 7)}월 ${+d.slice(8, 10)}일`};
const FULL = {en: d => MD.en(d).replace(/^(\d+) (\w+)$/, `$1 $2 ${d.slice(0, 4)}`), ja: d => `${d.slice(0, 4)}年${MD.ja(d)}`, 'zh-tw': d => `${d.slice(0, 4)}年${MD.ja(d)}`, ko: d => `${d.slice(0, 4)}년 ${MD.ko(d)}`};
const won = n => n.toLocaleString('ko-KR') + '원', man = n => { const m = Math.floor(n / 10000), c = Math.round(n % 10000 / 1000); return c === 10 ? `${m + 1}만 원` : m && c ? `${m}만 ${c}천 원` : m ? `${m}만 원` : `${c}천 원`; };

(async () => {
  const DEST = ['gangneung', 'busan', 'gyeongju', 'jeonju', 'sokcho', 'yeosu', 'jeju', 'andong', 'tongyeong', 'chuncheon', 'suncheon', 'danyang'];
  const b = await chromium.launch(), p = await b.newPage({locale: 'ko-KR'}); await p.goto('file://' + SRC); await p.waitForTimeout(1200);
  const D = await p.evaluate(({DEST, go}) => { const by = x => PLACES.find(q => q.id === x), o = by('seoul'), keep = [TRIP_GO, TRAVEL_MONTH]; TRIP_GO = go; TRAVEL_MONTH = 1;
    const r = DEST.map(id => { const d = by(id), m = d.island ? 'flight' : 'transit', a = HZ_CALC(o, d, 2, m, 'standard'), c = d.island ? null : HZ_CALC(o, d, 2, 'car', 'standard'); return {id, ko: d.ko, m, t: a.total, car: c && c.total, toll: c && tollOf('seoul', id)}; }); [TRIP_GO, TRAVEL_MONTH] = keep;
    return {r, sl: DAY_L.seollal, c: Object.fromEntries(['seoul', 'busan', 'jeju'].map(k => [k, CLIMATE.st[k].t[1]]))}; }, {DEST, go: F.from});
  await b.close();
  if (!D.sl.includes(F.day) || !D.sl.includes(F.next)) throw new Error('설 날짜가 사이트 날짜표와 다름');

  const T = {
  en: {t: 'Lunar New Year in Korea 2027 (Seollal): what’s open, trains, dates | Hoolzzeok', h: 'Lunar New Year in Korea 2027: what’s open and how to get around',
    d: 'Seollal 2027 is Sunday 7 February, with a public holiday from 6 to 9 February. Which shops, palaces and museums are open, when train tickets go on sale, and what to expect each day.',
    l: 'Seollal, the Korean Lunar New Year, is on Sunday 7 February 2027. The public holiday runs from Saturday 6 to Tuesday 9 February. You can travel as usual, but many family-run shops close and trains fill up.',
    k: [['Holiday', '6–9 February', 'Saturday to Tuesday'], ['Quietest day', 'Sun 7 February', 'Seollal Day'], ['Trains, 5–9 February', SALE ? `Sale from ${MD.en(SALE.from)}` : 'On sale in January', SALE ? 'KORAIL' : 'dates not announced yet'], ['Back to normal', 'Wed 10 February', 'banks reopen']],
    dh: 'One day later than in China and Taiwan', dp: 'New Year’s Day is 6 February 2027 in China and Taiwan, but 7 February in Korea. The new moon falls at 23:56 in Beijing and Taipei. In Seoul it is already 00:56 the next day.',
    oh: 'What’s open during the holiday', on: 'Most places have not announced their 2027 hours yet. Where it says 2026, that is what happened last time.',
    o: [['Royal palaces in Seoul', 'Open', 'In 2026 entry was free on every day of the holiday. The 2027 notice is not out yet.'], ['National Museum of Korea, National Folk Museum', 'Closed on 7 February', 'Open on the other days.'], ['Department stores', 'Closed about 2 days', 'In 2026 most branches closed on Seollal Day and on the day before or after it.'], ['Large supermarkets', 'Depends on the branch', 'In 2026 some closed on Seollal Day. Others opened at 11:00.'], ['Traditional markets', 'Many stalls closed', 'In 2026 most buildings in Namdaemun Market closed for 4 to 6 days.'], ['Myeongdong, Hongdae, Seongsu', 'Mostly open', 'Chain stores, cosmetics shops and cafés stay open. Small family-run places often close.'], ['Convenience stores', 'Open', ''], ['Theme parks', 'Usually open', 'Check the hours on the official site.'], ['DMZ tour from Imjingak', 'Closed 7–9 February', 'It closes on Seollal Day, on Mondays and on weekday public holidays.'], ['Banks', 'Closed 6–9 February', 'ATMs keep working.'], ['Subway and city buses', 'Running every day', 'On the holiday timetable.']],
    th: 'Train tickets for 5 to 9 February', tp: 'KORAIL sells every train on these five days in a separate holiday sale, not in the normal one.', tn: SALE ? `The 2027 sale runs from ${MD.en(SALE.from)} to ${MD.en(SALE.to)}.` : `The 2027 sale will be in January. The exact dates were not announced as of ${FULL.en(F.asof)}.`,
    tl: ['For Seollal 2026 the sale ran on 19–21 January, for KORAIL members only. Leftover seats went on general sale on 21 January at 15:00.', 'The next holiday sale, for Chuseok in September 2026, was also for members only.', 'Signing up usually takes a Korean phone number. Most short-term visitors should plan on leftover seats, sold on the app, on the website and at stations after the sale.', 'The easy way: move between cities by Thursday 4 February, or from Wednesday 10 February.', 'Express buses and domestic flights are sold separately from trains.'],
    yh: 'Day by day', y: [['Fri 5', 'People leave the big cities after work. Avoid long trips in the evening.'], ['Sat 6', 'The holiday starts. Markets and small restaurants begin to close, so shop today.'], ['Sun 7', 'Seollal Day, the quietest day. Good for palaces and hanok villages. For meals, go to Myeongdong, Hongdae or a hotel.'], ['Mon 8', 'Shops start to reopen. Roads and trains back to Seoul are busy.'], ['Tue 9', 'Substitute holiday. More shops are open, but banks are still closed.'], ['Wed 10', 'Back to normal. The palaces will probably close for the day, as they did right after the 2026 holiday.']],
    qh: 'Good to know', q: ['On Naver Map, [[휴무]] (hyumu) means closed and [[정상영업]] (jeongsang yeongeop) means open as usual.', `February is cold. The average is ${D.c.seoul}°C in Seoul, ${D.c.busan}°C in Busan and ${D.c.jeju}°C in Jeju.`, 'Koreans greet each other with [[새해 복 많이 받으세요]] (saehae bok mani badeuseyo), “Have a lucky new year”.'],
    fh: 'Questions people ask', f: [['Is everything closed in Seoul during Lunar New Year?', 'No. Tourist areas, palaces, convenience stores and public transport keep going. Small restaurants, markets and department stores are the ones that close, mostly on Seollal Day.'], ['Is Lunar New Year 2027 on 6 or 7 February in Korea?', 'It is on 7 February in Korea. In China and Taiwan it is on 6 February.'], ['Can I go from Seoul to Busan during the holiday?', 'Yes, but trains on 5–9 February are sold in a separate sale in January and fill up fast. If your dates are flexible, travel by 4 February or from 10 February.']],
    src: 'Checked with', note: `Checked on ${FULL.en(F.asof)}. We update this page when the 2027 notices come out.`, over: 'The 2027 holiday is over. The next Seollal is 27 January 2028.', cta: 'Plan my trip in 3 taps', rel: 'More for your trip', r: [['korea-itinerary/', 'Korea itineraries'], ['day-trips-from-seoul/', 'Day trips from Seoul'], ['korea-travel-cost/', 'Daily costs by city'], ['korea-airport-transfer/', 'From the airport to the city']],
    foot: 'Hoolzzeok: Korea trip cost calculator. This page has no ads and no commission links.', home: 'Lunar New Year 2027: what’s open', cap: ['Gyeongbokgung Palace, Seoul', 'Changdeokgung Palace, Seoul'], cr: 'Photos: Korea Tourism Organization (KOGL Type 1). They may show another season.'},
  ja: {t: '韓国の旧正月2027（ソルラル）：営業するお店・列車のきっぷ・日程 | Hoolzzeok', h: '韓国の旧正月2027：営業するお店と移動のコツ',
    d: '2027年のソルラル（旧正月）は2月7日（日）、連休は2月6〜9日です。お店・古宮・博物館の営業、列車のきっぷの発売、日ごとの様子をまとめました。',
    l: '韓国の旧正月「ソルラル」は、2027年は2月7日（日）です。連休は2月6日（土）から9日（火）まで。旅行はふつうにできますが、個人のお店は休みが多く、列車は混みます。',
    k: [['連休', '2月6〜9日', '土曜から火曜'], ['いちばん静かな日', '2月7日（日）', 'ソルラル当日'], ['2月5〜9日の列車', SALE ? `${MD.ja(SALE.from)}発売` : '1月に発売', SALE ? 'KORAIL' : '日付は未発表'], ['ふだんに戻る日', '2月10日（水）', '銀行も営業']],
    dh: '中国・台湾より1日遅い旧正月', dp: '2027年の元日は、中国と台湾では2月6日、韓国では2月7日です。新月の時刻が北京と台北では23時56分、ソウルでは日付が変わった0時56分になるためです。',
    oh: '連休中に開いているところ', on: '2027年の営業時間は、まだ発表していないところがほとんどです。「2026年は」と書いたものは前回の様子です。',
    o: [['ソウルの古宮', '開いている', '2026年は連休中ずっと無料でした。2027年の案内はまだ出ていません。'], ['国立中央博物館・国立民俗博物館', '2月7日は休み', 'ほかの日は開いています。'], ['デパート', '2日ほど休み', '2026年は、ほとんどの店が当日と、その前日か翌日に休みました。'], ['大型スーパー', '店による', '2026年は当日に休む店と、11時から開ける店がありました。'], ['市場', '休む店が多い', '2026年の南大門市場は、多くの建物が4〜6日休みました。'], ['明洞・弘大・聖水', 'ほぼ営業', 'チェーン店、コスメ店、カフェは開いています。個人の小さな店は休みがちです。'], ['コンビニ', '開いている', ''], ['テーマパーク', 'ふつうは営業', '営業時間は公式サイトで確認してください。'], ['臨津閣発のDMZツアー', '2月7〜9日は休み', 'ソルラル当日、月曜、平日の祝日は休みです。'], ['銀行', '2月6〜9日は休み', 'ATMは使えます。'], ['地下鉄・市内バス', '毎日運行', '休日ダイヤです。']],
    th: '2月5〜9日の列車のきっぷ', tp: 'この5日間の列車はすべて、ふだんの発売ではなく、KORAILの連休用の発売で売り出されます。', tn: SALE ? `2027年の発売は${MD.ja(SALE.from)}から${MD.ja(SALE.to)}までです。` : `2027年分は1月に発売予定で、くわしい日付は${FULL.ja(F.asof)}の時点で未発表です。`,
    tl: ['2026年は1月19〜21日で、KORAIL会員だけが買えました。残った席は1月21日15時から一般に発売されました。', '2026年9月の秋夕（チュソク）の発売も会員だけでした。', '会員登録にはふつう韓国の電話番号が必要です。短い旅行の人は、発売のあとに残った席をアプリ・サイト・駅で買うのが現実的です。', '楽な方法：都市の移動は2月4日（木）までか、10日（水）からにする。', '高速バスと国内線は、列車とは別に売られています。'],
    yh: '日ごとの様子', y: [['5日（金）', '仕事のあと、多くの人が故郷へ向かいます。夕方からの長距離移動は避けましょう。'], ['6日（土）', '連休の初日。市場や小さな食堂が閉まり始めるので、買い物は今日のうちに。'], ['7日（日）', 'ソルラル当日で、いちばん静かな日。古宮や韓屋村がおすすめです。食事は明洞・弘大かホテルで。'], ['8日（月）', 'お店が少しずつ開きます。ソウルへ戻る道路と列車が混みます。'], ['9日（火）', '振替休日。開いている店は増えますが、銀行は休みです。'], ['10日（水）', 'ふだんどおりに戻ります。古宮は、2026年と同じなら連休明けのこの日に休みます。']],
    qh: '知っておくと便利', q: ['ネイバー地図の[[휴무]]は休み、[[정상영업]]は通常営業という意味です。', `2月は寒く、平均気温はソウル${D.c.seoul}℃、釜山${D.c.busan}℃、済州${D.c.jeju}℃です。`, '新年のあいさつは[[새해 복 많이 받으세요]]（セヘ ボク マニ パドゥセヨ）。'],
    fh: 'よくある質問', f: [['旧正月のソウルは、お店が全部閉まりますか？', 'いいえ。観光エリア、古宮、コンビニ、公共交通は動いています。休むのは個人の食堂、市場、デパートで、当日に集中します。'], ['2027年の韓国の旧正月は2月6日ですか、7日ですか？', '韓国は2月7日です。中国と台湾は2月6日です。'], ['連休中にソウルから釜山へ行けますか？', '行けますが、2月5〜9日の列車は1月に別に発売され、早く埋まります。日程を動かせるなら、2月4日までか10日からの移動が楽です。']],
    src: '確認先', note: `${FULL.ja(F.asof)}に確認。2027年の案内が出たら、このページを更新します。`, over: '2027年の連休は終わりました。次のソルラルは2028年1月27日です。', cta: '3タップで旅行を計画', rel: '旅行に役立つページ', r: [['korea-itinerary/', 'モデルコース'], ['day-trips-from-seoul/', 'ソウルから日帰り旅行'], ['korea-travel-cost/', '都市別の1日の費用'], ['korea-airport-transfer/', '空港から市内への行き方']],
    foot: 'Hoolzzeok：韓国旅行の費用計算サイト。このページに広告や手数料つきのリンクはありません。', home: '韓国の旧正月2027：営業するお店', cap: ['ソウル 景福宮', 'ソウル 昌徳宮'], cr: '写真：韓国観光公社（公共ヌリ第1類型）。別の季節の写真の場合があります。'},
  'zh-tw': {t: '2027韓國春節（2/6–2/9）：店家有開嗎？KTX怎麼買？ | Hoolzzeok', h: '2027韓國春節：店家有開嗎？車票怎麼買？',
    d: '2027年韓國春節是2月7日（日），連假2月6日到9日。整理商店、古宮、博物館開不開，KTX車票什麼時候賣，以及每天要注意的事。',
    l: '韓國的農曆新年叫「Seollal」，2027年是2月7日（日），連假從2月6日（六）到9日（二）。旅行照樣可以玩，只是很多小店會休息，火車也很擠。',
    k: [['連假', '2月6日～9日', '星期六到星期二'], ['最冷清的一天', '2月7日（日）', '春節當天'], ['2月5日～9日的火車', SALE ? `${MD['zh-tw'](SALE.from)}開賣` : '1月開賣', SALE ? 'KORAIL' : '日期還沒公布'], ['恢復正常', '2月10日（三）', '銀行開門']],
    dh: '韓國的初一比台灣晚一天', dp: '2027年大年初一，台灣和中國大陸是2月6日，韓國是2月7日。因為新月的時刻在台北是23:56，首爾已經是隔天0:56。台灣的春節連假是2月4日到10日，剛好包住韓國的連假。',
    oh: '連假期間哪些地方有開', on: '大部分地方還沒公布2027年的時間。寫「2026年」的，是上一次春節的情況。',
    o: [['首爾古宮', '有開', '2026年連假期間每天免費入場。2027年的公告還沒出來。'], ['國立中央博物館、國立民俗博物館', '2月7日休館', '其他天有開。'], ['百貨公司', '大約休2天', '2026年多數分店在春節當天，加上前一天或後一天休息。'], ['大型超市', '看分店', '2026年有些分店當天休息，有些從11:00開始營業。'], ['傳統市場', '很多攤位休息', '2026年南大門市場大部分商場休息4到6天。'], ['明洞、弘大、聖水', '大多有開', '連鎖店、美妝店、咖啡廳照常營業，個人小店常常休息。'], ['便利商店', '有開', ''], ['主題樂園', '通常有開', '請先看官網的營業時間。'], ['臨津閣出發的DMZ行程', '2月7日～9日休息', '春節當天、星期一和平日的國定假日都休息。'], ['銀行', '2月6日～9日休息', 'ATM可以使用。'], ['地鐵、市區公車', '每天行駛', '依假日時刻表。']],
    th: '2月5日到9日的火車票', tp: '這五天的所有列車，KORAIL會另外開賣，平常的訂票裡買不到。', tn: SALE ? `2027年的開賣日是${MD['zh-tw'](SALE.from)}到${MD['zh-tw'](SALE.to)}。` : `2027年預定在1月開賣，到${FULL['zh-tw'](F.asof)}還沒公布日期。`,
    tl: ['2026年是1月19日到21日，只有KORAIL會員能買。剩下的座位從1月21日15:00開放給所有人。', '2026年9月中秋連假的車票，也只有會員能買。', '加入會員通常要有韓國手機號碼。短期旅客比較實際的做法，是等開賣結束後，在App、網站或車站買剩下的座位。', '最輕鬆的方法：跨城市移動排在2月4日（四）以前，或2月10日（三）以後。', '高速巴士和國內線機票跟火車分開賣。'],
    yh: '每天的情況', y: [['2/5（五）', '下班後很多人返鄉，傍晚以後不要排長途移動。'], ['2/6（六）', '連假第一天。市場和小餐廳開始休息，要買的東西今天先買好。'], ['2/7（日）', '春節當天，最冷清。適合逛古宮和韓屋村，吃飯去明洞、弘大或飯店。'], ['2/8（一）', '商店陸續開門。回首爾的路和火車很擠。'], ['2/9（二）', '補假。開門的店變多，但銀行還沒開。'], ['2/10（三）', '恢復正常。照2026年的做法，古宮會在連假隔天休息一天。']],
    qh: '先知道比較方便', q: ['在Naver地圖上，[[휴무]]是休息，[[정상영업]]是照常營業。', `2月很冷，平均氣溫首爾${D.c.seoul}℃、釜山${D.c.busan}℃、濟州${D.c.jeju}℃。`, '韓文的新年快樂是[[새해 복 많이 받으세요]]（saehae bok mani badeuseyo）。'],
    fh: '常見問題', f: [['韓國過年時，首爾的店都關門嗎？', '不會。觀光區、古宮、便利商店和大眾運輸照常。會休息的是個人餐廳、市場和百貨公司，大多集中在春節當天。'], ['2027年韓國的初一是2月6日還是7日？', '韓國是2月7日。台灣和中國大陸是2月6日。'], ['連假期間可以從首爾去釜山嗎？', '可以，但2月5日到9日的火車票在1月另外開賣，很快就滿。日期可以調整的話，2月4日以前或10日以後移動比較輕鬆。']],
    src: '查證來源', note: `${FULL['zh-tw'](F.asof)}查證。2027年的公告出來後，我們會更新這一頁。`, over: '2027年的連假已經結束。下一次韓國春節是2028年1月27日。', cta: '點3下規劃旅行', rel: '其他實用資訊', r: [['korea-itinerary/', '韓國自由行行程'], ['day-trips-from-seoul/', '首爾近郊一日遊'], ['korea-travel-cost/', '各城市一天花費'], ['korea-airport-transfer/', '機場到市區怎麼去']],
    foot: 'Hoolzzeok：韓國旅行花費計算。這一頁沒有廣告，也沒有收佣金的連結。', home: '2027韓國春節：店家有開嗎？', cap: ['首爾景福宮', '首爾昌德宮'], cr: '照片：韓國觀光公社（公共Nuri第1類型）。可能是其他季節拍的。'}};
  { const CN = require('opencc-js').Converter({from: 'twp', to: 'cn'}), FIX = [['公车', '公交车'], ['计程车', '出租车'], ['巴士', '大巴'], ['国定假日', '法定假日'], ['连假', '假期'], ['点3下', '点3下'], ['补假', '调休假日'], ['美妆店', '美妆店'], ['手机号码', '手机号'], ['开卖', '开售'], ['百货公司', '百货商场'], ['饭店', '酒店'], ['官网', '官网'], ['App、', 'App、'], ['大众运输', '公共交通'], ['车票', '火车票'], ['火火车票', '火车票'], ['有开吗', '开门吗'], ['哪些地方有开', '哪些地方开门'], ['大多有开', '大多开门'], ['通常有开', '通常开门'], ['其他天有开', '其他天开门'], ['有开', '开门'], ['便利商店', '便利店'], ['观光区', '景区'], ['市区公交车', '市内公交'], ['依假日时刻表', '按节假日时刻表'], ['分开售', '分开卖'], ['韩文的', '韩语的'], ['假期隔天', '假期后第二天'], ['调休假日', '补休日'], ['查证', '核实'], ['「', '“'], ['」', '”'], ['（日）', '（周日）'], ['（一）', '（周一）'], ['（二）', '（周二）'], ['（三）', '（周三）'], ['（四）', '（周四）'], ['（五）', '（周五）'], ['（六）', '（周六）'], ['连锁店、美妆店', '连锁店、化妆品店']], c = t => FIX.reduce((x, [a, z]) => x.split(a).join(z), CN(t));
    const go = v => typeof v === 'string' ? c(v) : Array.isArray(v) ? v.map(go) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x)])) : v; T['zh-cn'] = go(T['zh-tw']);
    Object.assign(T['zh-cn'], {dh: '韩国的初一比中国晚一天', dp: '2027年大年初一，中国是2月6日，韩国是2月7日。因为新月的时刻在北京是23:56，首尔已经是第二天0:56。中国的春节假期是2月5日到13日，正好包含韩国的假期。'}); 
    T['zh-cn'].f[1][1] = '韩国是2月7日。中国是2月6日。'; }

  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Apple SD Gothic Neo","Segoe UI","Hiragino Sans","PingFang TC","PingFang SC","Noto Sans",system-ui,sans-serif;line-break:strict}:lang(ko) body{word-break:keep-all}
header{border-bottom:1px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}h1{font-size:28px;line-height:1.35;margin:0 0 12px;text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere}h2{font-size:21px;line-height:1.4;margin:40px 0 8px;text-wrap:balance}p{margin:0 0 12px;color:var(--body)}
ul{margin:0 0 12px;padding-left:22px;color:var(--body)}li{margin-bottom:7px}.src,.note{font-size:14px;color:#5D6672}.src a{color:#5D6672}main a{color:var(--teal)}
figure{margin:0;min-width:0}figure img{display:block;width:100%;height:auto;object-fit:cover;border-radius:12px;background:var(--line)}figcaption{font-size:14px;line-height:1.4;color:#5D6672;margin-top:4px}.hero{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0 6px}.hero img{aspect-ratio:4/3}@media(min-width:640px){.hero img{aspect-ratio:3/2}}
.key{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 8px;padding:0;list-style:none}.key li{margin:0;background:#fff;border-radius:16px;padding:13px 14px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.key span{display:block;font-size:14px;line-height:1.45;color:#5D6672}.key b{display:block;font-size:18px;line-height:1.35;color:var(--ink);margin:2px 0}.key small{display:block;font-size:13.5px;line-height:1.45;color:var(--body)}
.box{background:#fff;border-radius:16px;padding:16px 16px 4px;margin:18px 0 0;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.box h2{font-size:18px;margin:0 0 6px}.over{background:#191F28;color:#fff;border-radius:16px;padding:14px 16px;font-weight:700}
.op{list-style:none;margin:10px 0 12px;padding:0 16px;background:#fff;border-radius:16px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 4px 14px rgba(25,31,40,.05)}.op li{margin:0;padding:13px 0;border-bottom:1px solid #EDF0F4}.op li:last-child{border:0}.op b{display:block;color:var(--ink);line-height:1.45}.op em{font-style:normal;font-weight:700;color:var(--teal);font-size:16px}.op small{display:block;font-size:15px;line-height:1.55}
.dy{margin:8px 0 12px;display:grid;grid-template-columns:auto 1fr;gap:10px 16px}.dy dt{font-weight:700;color:var(--ink);white-space:nowrap}.dy dd{margin:0;color:var(--body)}.faq h3{font-size:17px;line-height:1.45;margin:20px 0 4px}
.cards{list-style:none;padding:0;margin:10px 0 8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}.cards li{margin:0}.cards a{display:block;text-decoration:none;color:var(--ink)}.cards img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:12px;background:var(--line);margin-bottom:6px}.cards b{display:block;font-size:17px;line-height:1.4}.cards span{display:block;font-size:15px;line-height:1.5;color:var(--body);font-variant-numeric:tabular-nums}@media(min-width:640px){.cards{grid-template-columns:repeat(3,minmax(0,1fr))}}
.links{display:flex;flex-wrap:wrap;gap:8px}.links a{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;background:#fff;border-radius:12px;box-shadow:0 1px 2px rgba(25,31,40,.05),0 3px 10px rgba(25,31,40,.05);text-decoration:none;font-size:16px;font-weight:600;line-height:1.35}
.cta{display:inline-block;background:var(--teal);color:#fff!important;padding:14px 22px;border-radius:14px;text-decoration:none;font-weight:700;margin:12px 0 4px;line-height:1.4}
footer{border-top:1px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;
  const HK = ['seoul|경복궁', 'seoul|창덕궁'], pic = (k, alt, first) => { const h = PHO[k]; if (!h) throw new Error('사진 없음 ' + k); return `<figure><img src="/${h.f400}" srcset="/${h.f400} 400w, /${h.f800} 800w" sizes="(max-width:760px) 50vw, 375px" width="800" height="${h.h800}" alt="${esc(alt)}"${first ? ' fetchpriority="high"' : ''}><figcaption>${esc(alt)}</figcaption></figure>`; };
  const key = a => `<ul class="key">${a.map(([x, y, z]) => `<li><span>${esc(x)}</span><b>${esc(y)}</b><small>${esc(z)}</small></li>`).join('')}</ul>`, op = a => `<ul class="op">${a.map(([n, s, x]) => `<li><b>${esc(n)}</b><em>${esc(s)}</em>${x ? `<small>${esc(x)}</small>` : ''}</li>`).join('')}</ul>`, dy = a => `<dl class="dy">${a.map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(y)}</dd>`).join('')}</dl>`, ul = a => `<ul>${a.map(x => `<li>${ko(x)}</li>`).join('')}</ul>`, faq = a => a.map(([q, x]) => `<h3>${esc(q)}</h3><p>${esc(x)}</p>`).join('');
  const src = (k, i, w) => `<p class="src">${esc(w)}: ${F.sources[k].filter(s => s[i]).map(s => `<a href="${esc(encodeURI(s[2]))}" rel="noopener" target="_blank">${esc(s[i])}</a>`).join(' · ')}</p>`;
  const url = l => `${SITE}/${l}/${SLUG}/`, alts = Object.keys(T).map(l => `<link rel="alternate" hreflang="${HREFL[l]}" href="${url(l)}">`).join('') + `<link rel="alternate" hreflang="ko" href="${SITE}/seollal/"><link rel="alternate" hreflang="x-default" href="${url('en')}">`;
  const shell = (hl, u, L, body, ogk, brand, home) => { const ld = {'@context': 'https://schema.org', '@graph': [{'@type': 'WebPage', name: L.h, url: u, dateModified: F.asof, inLanguage: hl}, {'@type': 'FAQPage', mainEntity: L.f.map(([q, a]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: a}}))}]};
    return `<!doctype html>
<html lang="${hl}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(L.t)}</title><meta name="description" content="${esc(L.d)}"><link rel="canonical" href="${u}">${alts}
<meta property="og:type" content="article"><meta property="og:image" content="${SITE}/img/og-${ogk}.png?v=3"><meta name="twitter:card" content="summary_large_image"><meta property="og:site_name" content="${brand}"><meta property="og:title" content="${esc(L.t)}"><meta property="og:description" content="${esc(L.d)}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${css}</style></head>
<body><header><a href="${home}">${brand}</a></header><main>${body}</main><footer>${esc(L.foot)}</footer></body></html>`; };
  const put = (dir, html) => { if (/undefined|NaN|\[object/.test(html)) throw new Error('빈 값이 들어감: ' + dir); fs.mkdirSync(path.join(OUT, dir), {recursive: true}); fs.writeFileSync(path.join(OUT, dir, 'index.html'), html); }, urls = [];

  for (const [lg, L] of Object.entries(T)) {
    const body = `<h1>${esc(L.h)}</h1>${OVER ? `<p class="over">${esc(L.over)}</p>` : ''}<p>${esc(L.l)}</p>${key(L.k)}
<div class="hero two">${HK.map((k, i) => pic(k, L.cap[i], false)).join('')}</div><p class="note">${esc(L.cr)}</p>
<div class="box"><h2>${esc(L.dh)}</h2><p>${esc(L.dp)}</p></div>
<h2>${esc(L.oh)}</h2><p>${esc(L.on)}</p>${op(L.o)}${src('open', 1, L.src)}
<p><a class="cta" href="/?lang=${LQ(lg)}">${esc(L.cta)}</a></p>
<h2>${esc(L.th)}</h2><p>${esc(L.tp)} <b>${esc(L.tn)}</b></p>${ul(L.tl)}${src('train', 1, L.src)}
<h2>${esc(L.yh)}</h2>${dy(L.y)}
<h2>${esc(L.qh)}</h2>${ul(L.q)}
<div class="faq"><h2>${esc(L.fh)}</h2>${faq(L.f)}</div>
<h2>${esc(L.rel)}</h2><p class="links">${L.r.map(([h, n]) => `<a href="/${lg}/${h}">${esc(n)}</a>`).join('')}</p>
${src('dates', 1, L.src)}<p class="note">${esc(L.note)}</p>`;
    const html = shell(HREFL[lg], url(lg), L, body, ({ja: 'ja', 'zh-tw': 'zt', 'zh-cn': 'zh'})[lg] || 'en', 'Hoolzzeok', `/${lg}/`), bare = html.replace(/<span lang="ko">.*?<\/span>/g, '');
    if (/[\uac00-\ud7a3]/.test(bare) || (lg === 'en' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(bare))) throw new Error('다른 언어 글자가 섞임: ' + lg);
    put(`${lg}/${SLUG}`, html); urls.push(url(lg));
  }

  /* 한국어: 설 연휴 여행 */
  const KO = {t: '2027 설 연휴 여행 경비: 기차표 예매, 통행료 면제, 문 여는 곳 | 훌쩍', h: '2027 설 연휴 여행: 경비, 기차표, 통행료', d: '2027년 설 연휴는 2월 6일(토)부터 9일(화)까지 4일. KTX 설 승차권 예매, 고속도로 통행료 면제 날짜, 고궁·백화점·마트 여는 날, 2박 3일 1인 경비.',
    f: [['2027년 설 연휴는 며칠부터 며칠까지인가요?', '2월 6일(토)부터 9일(화)까지 4일입니다. 설날은 2월 7일(일)이고, 일요일과 겹쳐 2월 9일(화)이 대체공휴일입니다.'], ['2027년 설 KTX 예매는 언제 하나요?', SALE ? `${MD.ko(SALE.from)}부터 ${MD.ko(SALE.to)}까지입니다. 대상은 2월 5일(금)부터 9일(화)까지 다니는 모든 열차입니다.` : `코레일은 2027년 1월 중이라고만 안내했고, ${FULL.ko(F.asof)} 현재 정확한 날짜는 나오지 않았습니다. 대상은 2월 5일(금)부터 9일(화)까지 다니는 모든 열차입니다.`], ['설 연휴 고속도로 통행료는 언제 무료인가요?', '법령에 따라 설 전날·당일·다음날인 2월 6일(토), 7일(일), 8일(월)이 무료입니다. 2월 9일(화)은 정부가 따로 정해야 하고 아직 발표되지 않았습니다.']],
    foot: '훌쩍, 얼마 들까? 여행 경비 계산기. 이 페이지에는 광고와 제휴 링크가 없습니다. 금액은 예상치입니다.'};
  const img = id => { const h = id === 'jeju' ? PHO['jeju|협재해수욕장'] : HERO[id] && PHO[HERO[id].k]; if (h) return h.f400; const f = path.join(OUT, 'gyeongbi', id, 'index.html'), m = fs.existsSync(f) && fs.readFileSync(f, 'utf8').match(/<ul class="see"><li><img src="\/([^"]+)"/); return m ? m[1] : ''; };
  const body = `<h1>${esc(KO.h)}</h1>${OVER ? '<p class="over">2027년 설 연휴는 끝났습니다. 다음 설은 2028년 1월 27일(목)입니다.</p>' : ''}<p>2027년 설날은 2월 7일 일요일이고, 대체공휴일까지 나흘을 쉽니다. 기차표와 통행료처럼 미리 알아야 할 것과 여행 경비를 모았습니다.</p>
${key([['설 연휴', '2월 6~9일', '토요일부터 화요일까지 4일'], ['설 기차표', SALE ? `${MD.ko(SALE.from)} 예매` : '1월 중 예매', SALE ? '2월 5~9일 열차' : '2월 5~9일 열차, 날짜는 미발표'], ['고속도로 통행료', '2월 6~8일 무료', '9일은 아직 미정'], ['설날 당일', '2월 7일 일요일', '국립중앙박물관은 쉬는 날']])}
<p><a class="cta" href="/">내 출발지로 경비 계산하기</a></p>
<h2>서울에서 2박 3일, 1인 얼마?</h2>
<p>2월 6일(토)에 떠나 8일(월)에 돌아오는 보통 여행입니다. 누르면 날짜가 채워진 계산기가 열리고, 출발지와 인원을 바꿀 수 있습니다.</p>
<ul class="cards">${D.r.map(x => `<li><a href="/?from=seoul&amp;to=${x.id}&amp;nights=2&amp;go=${F.from}">${img(x.id) ? `<img src="/${img(x.id)}" alt="" width="400" height="267" loading="lazy" decoding="async">` : ''}<b>${x.ko}</b><span>${x.m === 'flight' ? '비행기' : '버스·기차'} 약 ${man(x.t)}</span>${x.car ? `<span>내 차 약 ${man(x.car)}</span>` : ''}</a></li>`).join('')}</ul>
<p class="note">숙박비는 2월 평균이고, 연휴에는 더 비쌀 수 있습니다. 기차·버스·비행기는 평소 요금입니다. 내 차는 둘이 나눠 낸 기름값이고 통행료는 면제로 0원입니다. 사진: 한국관광공사(공공누리 1유형)</p>
<p class="links"><a href="/gyeongbi/">다른 도착지 경비 보기</a></p>
<h2>설 기차표 예매</h2>
<p>코레일은 <b>2월 5일(금)부터 9일(화)까지 다니는 모든 열차</b>를 명절 승차권으로 따로 팝니다. ${SALE ? `<b>예매는 ${MD.ko(SALE.from)}부터 ${MD.ko(SALE.to)}까지입니다.</b>` : `예매는 <b>2027년 1월 중</b>이고, ${FULL.ko(F.asof)} 현재 날짜는 발표되지 않았습니다.`}</p>
${ul(['예매 전에 코레일 회원 가입과 로그인을 미리 확인해 두세요. 가장 최근 명절인 2026년 추석에는 KTX와 SRT를 합친 통합 회원만 살 수 있었습니다.', '2026년 설에는 1월 7일에 일정을 발표하고, 19~21일 오전 7시부터 오후 1시까지 노선별로 날을 나눠 예매했습니다. 추석에는 이 기간이 5일로 늘었습니다.', '65세 이상, 등록 장애인, 국가유공자는 일반 예매보다 먼저 따로 예매했습니다. 추석에는 임산부도 들어갔습니다.', '남은 자리는 2026년 설의 경우 일반 예매가 끝난 1월 21일 오후 3시부터 팔았습니다.', '제때 결제하지 않은 표는 자동으로 취소됩니다.'])}${src('train', 0, '확인한 곳')}
<h2>고속도로 통행료</h2>
<p>설 전날, 당일, 다음날은 법령에 따라 통행료가 무료입니다. 2027년에는 <b>2월 6일(토) 0시부터 8일(월) 밤 12시까지</b>입니다. 2월 9일(화)은 정부가 따로 정해야 합니다. 2026년에는 하루를 더 늘려 4일 동안 무료였습니다.</p>
<p>훌쩍 계산기도 날짜를 넣으면 이 사흘의 통행료를 빼고 계산합니다. 지자체가 관리하는 유료도로는 다를 수 있습니다.</p>${src('toll', 0, '확인한 곳')}
<h2>연휴에 문 여는 곳</h2><p>2027년 일정은 아직 대부분 나오지 않았습니다. '2026년'이라고 적은 것은 지난 설의 모습입니다.</p>
${op([['경복궁·창덕궁·창경궁·덕수궁·종묘', '연휴에 문을 엽니다', '2026년에는 연휴 내내 무료였고, 연휴 다음 날 하루 쉬었습니다. 2027년 공지는 아직 없습니다.'], ['국립중앙박물관·국립민속박물관', '설날 당일(2월 7일) 휴관', '다른 날은 문을 엽니다.'], ['백화점', '이틀쯤 휴무', '2026년에는 대부분 설날과 그 앞날 또는 뒷날에 쉬었습니다.'], ['대형마트', '지점마다 다름', '2026년에는 설날에 쉬는 지점과 오전 11시에 여는 지점이 있었습니다.'], ['은행', '2월 6~9일 휴무', '2월 10일(수)부터 문을 엽니다.']])}${src('open', 0, '확인한 곳')}
<div class="faq"><h2>자주 묻는 질문</h2>${faq(KO.f)}</div>
${src('dates', 0, '날짜 확인')}<p class="note">${FULL.ko(F.asof)}에 확인했습니다. 새 발표가 나오면 고칩니다.</p>`;
  put('seollal', shell('ko', `${SITE}/seollal/`, KO, body, 'ko', '훌쩍', '/')); urls.push(`${SITE}/seollal/`);

  /* 길 내기: 연휴가 끝나면 빠짐(언어 첫 화면·목록 쪽은 빌드마다 새로 만들어지므로 넣지 않으면 됨) */
  if (!OVER) {
    const HOME = {...Object.fromEntries(Object.entries(T).map(([l, L]) => [l, [l, L.home]])), es: ['en', 'Año Nuevo lunar 2027 en Corea: qué abre (en inglés)'], fr: ['en', 'Nouvel an lunaire 2027 en Corée : ce qui est ouvert (en anglais)'], de: ['en', 'Mondneujahr 2027 in Korea: was offen ist (auf Englisch)']};
    const add = (f, re, to) => { if (!fs.existsSync(f)) return; const h = fs.readFileSync(f, 'utf8'); if (h.includes(SLUG) || h.includes('/seollal/')) return; const n = h.replace(re, to); if (n === h) throw new Error('링크 자리를 못 찾음: ' + f); fs.writeFileSync(f, n); };
    for (const [lg, [to, n]] of Object.entries(HOME)) add(path.join(OUT, lg, 'index.html'), /(<p class="links">)(<a href="\/[^"]*\/korea-travel-essentials\/">)/, `$1<a href="/${to}/${SLUG}/">${esc(n)}</a> $2`);
    add(path.join(OUT, 'gyeongbi', 'index.html'), /(<p><a class="cta" href="\/">[^<]*<\/a><\/p>)/, '$1<p class="links"><a href="/seollal/">2027 설 연휴: 기차표·통행료·경비</a></p>');
  }
  const smf = path.join(OUT, 'sitemap.xml'); let s = fs.readFileSync(smf, 'utf8').replace(/<url><loc>[^<]*\/(korea-lunar-new-year|seollal)\/<\/loc>[^\n]*\n/g, '');
  fs.writeFileSync(smf, s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${F.asof}</lastmod></url>`).join('\n') + '\n</urlset>'));
  console.log('seollal pages', urls.length, OVER ? '(연휴 끝)' : '', D.r.map(x => `${x.ko} ${x.t}/${x.car}`).join(' '));
})().catch(e => { console.error(e); process.exit(1); });
