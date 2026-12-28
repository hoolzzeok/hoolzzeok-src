/* v233 외국인 '이달의 한국(This month in Korea)' 월간 페이지 (영어·일본어·간체·번체)
   사용: NODE_PATH=$(npm root -g) node monthly/build_month.js [사이트 폴더]   (build_trip.js 뒤: 사이트맵에 덧붙임)
   자료: db/monthly/YYYY-MM.json 중 approved:true 이고 pub(공개일, 한국 날짜)이 지난 호만. 형식은 README.md
   경비는 사이트 계산기(calcBudget)에서 그대로: 서울 출발, 1박 2일, 보통, 2인 1실 1인 기준. 손으로 쓴 숫자 없음 */
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || '/home/claude/www.hoolzzeok.com';
const SRC = '/home/claude/hoolzzeok_site/index.html';
const SITE = 'https://www.hoolzzeok.com';
const DIR = process.env.MONTH_DIR || __dirname;
const DRAFT = process.env.MONTH_INCLUDE_DRAFT === '1';   // 승인 전 미리보기(임시 폴더에만 빌드할 것)
const TODAY = process.env.MONTH_TODAY || new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
let OCC = null; try { OCC = require('opencc-js').Converter({from: 'cn', to: 'twp'}); } catch (e) { OCC = null; }

const LANGS = {
  en: {q: 'en', src: 'en', html: 'en', og: 'en_US', hl: 'en', brand: 'Hoolzzeok', loc: 'en-US',
    h1: m => `This month in Korea: ${m}`, hubH: 'This month in Korea', hubP: 'Every month: festivals, food in season, what is trending and what to wear, each checked against two or more sources and linked to a trip cost.',
    k: {fest: 'Festival', food: 'In season', trend: 'Trending now', weather: 'Weather & what to wear', data: 'By the numbers', tip: 'Good to know'},
    cost: (o, d, c) => `${o} → ${d}, 1 night: about ${c} per person`, plan: 'Plan this trip', src: 'Sources', when: 'When',
    note: 'Facts are checked against two or more sources. Prices are estimates for two people sharing a motel room, from Seoul by bus or train, with lunch and dinner, including entry fees on our suggested route. Festival tickets are extra. No commission from links on this page.',
    foot: 'Hoolzzeok: Korea trip cost calculator. Prices are estimates and may differ.', cta: 'Plan Korea in 3 questions', all: 'All months', upd: d => `Published ${d}.`,
    md: (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'}), rng: (a, b) => `${a} – ${b}`},
  ja: {q: 'ja', src: 'ja', html: 'ja', og: 'ja_JP', hl: 'ja', brand: 'Hoolzzeok', loc: 'ja-JP',
    h1: m => `今月の韓国：${m}`, hubH: '今月の韓国', hubP: '毎月、祭り・旬の味・いま話題のこと・服装をまとめます。どれも2つ以上の出典で確かめ、旅の費用につなげています。',
    k: {fest: '祭り・イベント', food: '旬の味', trend: 'いま話題', weather: '天気と服装', data: 'データで見る', tip: '知っておきたい'},
    cost: (o, d, c) => `${o}→${d}、1泊2日：1人${c}`, plan: 'この旅を計画する', src: '出典', when: '期間',
    note: '内容は2つ以上の出典で確認しています。金額はソウルからバス・列車、モーテル2人1室、昼食・夕食込みの目安で、おすすめコースの入場料を含みます（祭りの参加費は別）。このページのリンクから手数料は受け取っていません。',
    foot: 'Hoolzzeok：韓国旅行の費用計算。金額は見積もりで、実際と異なる場合があります。', cta: '3つの質問で韓国旅行プラン', all: 'これまでの号', upd: d => `${d}公開`,
    md: (y, m, d) => `${m}月${d}日`, rng: (a, b) => `${a}〜${b}`},
  zh: {q: 'zh', src: 'zh', html: 'zh-Hans', og: 'zh_CN', hl: 'zh-Hans', brand: 'Hoolzzeok', loc: 'zh-CN',
    h1: m => `本月韩国：${m}`, hubH: '本月韩国', hubP: '每月整理节庆、当季美食、正在流行的事和穿着建议，每条都用两个以上来源核实，并连到旅费计算。',
    k: {fest: '节庆活动', food: '当季美食', trend: '正在流行', weather: '天气与穿着', data: '数据看点', tip: '实用提示'},
    cost: (o, d, c) => `${o}→${d}，2天1夜：每人${c}`, plan: '规划这趟旅行', src: '来源', when: '时间',
    note: '内容经两个以上来源核实。金额为从首尔坐巴士或火车、两人一间汽车旅馆、含午餐和晚餐的估算，含推荐路线的门票（节庆活动费用另计）。本页链接不收取佣金。',
    foot: 'Hoolzzeok：韩国旅行费用计算。金额为估算，可能与实际不同。', cta: '回答3个问题，规划韩国旅行', all: '往期', upd: d => `${d}发布`,
    md: (y, m, d) => `${m}月${d}日`, rng: (a, b) => `${a}至${b}`},
};
LANGS['zh-tw'] = Object.assign({}, LANGS.zh, {q: 'zh-tw', html: 'zh-Hant-TW', og: 'zh_TW', hl: 'zh-Hant', loc: 'zh-TW'});
const TW = s => (OCC ? OCC(String(s)) : String(s)).replace(/“/g, '「').replace(/”/g, '」');   // v280: 대만은 따옴표가 「 」
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DL = lg => lg === 'zh' ? 'zh-cn' : lg;   // v279: 간체도 다른 안내 쪽과 같은 /zh-cn/ 아래(첫 호 공개 전에 바꿈)
const url = (lg, ym) => `${SITE}/${DL(lg)}/korea-this-month/${ym ? ym + '/' : ''}`;
const txt = (o, lg) => { if (!o) return ''; const v = o[lg === 'zh-tw' ? 'zh' : lg] || o.en || ''; return lg === 'zh-tw' ? TW(v) : v; };

function editions(){
  return fs.readdirSync(DIR).filter(f => /^\d{4}-\d{2}\.json$/.test(f)).sort().map(f => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); } catch (e) { console.log('  월간 자료 읽기 실패', f, e.message); return null; } })
    .filter(e => e && (DRAFT || (e.approved === true && String(e.pub || '9999') <= TODAY)) && Array.isArray(e.items) && e.items.length);
}
function whenTxt(w, L){
  if (!w) return '';
  const p = String(w).split('~').map(x => x.trim()).filter(Boolean).map(x => x.split('-').map(Number));
  if (!p.length || p.some(a => a.length !== 3 || a.some(isNaN))) return String(w);
  const f = a => L.md(a[0], a[1], a[2]);
  return p.length === 1 || p[0].join() === p[1].join() ? f(p[0]) : L.rng(f(p[0]), f(p[1]));
}

(async () => {
  const EDS = editions();
  for (const lg of [...Object.keys(LANGS), 'zh-cn']) fs.rmSync(path.join(OUT, lg, 'korea-this-month'), {recursive: true, force: true});
  const sm = path.join(OUT, 'sitemap.xml');
  if (fs.existsSync(sm)) fs.writeFileSync(sm, fs.readFileSync(sm, 'utf8').replace(/<url><loc>[^<]*\/korea-this-month\/[^<]*<\/loc>[^\n]*\n/g, ''));
  if (!EDS.length) { console.log('이달의 한국 페이지 0 (승인·공개된 호 없음)'); return; }

  // 도착지 이름·경비는 사이트 계산기에서
  const dests = [...new Set(EDS.flatMap(e => e.items.map(i => i.dest).filter(Boolean)))];
  const b = await chromium.launch(); const calc = {};
  // v280: 경비 = '계획하기'를 눌렀을 때 나오는 1인 합계(추천 일정의 입장료·이동 거리 포함). 전에는 입장료를 뺀 값이라 누르면 금액이 달랐음(부산 $144 → $164)
  const won = {}; { const ctx = await b.newContext({locale: 'ko-KR'}), p = await ctx.newPage(); await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase|kakao/, r => r.fulfill({body: ''}));
    for (const id of dests) { if (id === 'seoul') continue; await p.goto(`file://${SRC}?from=seoul&to=${id}&nights=1&people=2`); await p.waitForTimeout(900);
      const t = await p.evaluate(() => (document.querySelector('#t-total') || {}).textContent || ''), v = +(t.match(/[\d,]+/) || ['0'])[0].replace(/,/g, ''); if (v < 30000) throw new Error('이달의 한국: 경비를 못 읽음 ' + id + ' ' + t); won[id] = v; }
    await ctx.close(); }
  for (const [lg, L] of Object.entries(LANGS)) {
    const ctx = await b.newContext({locale: L.loc}); const p = await ctx.newPage();
    await p.route(/fonts\.|cdn\.jsdelivr|unpkg|supabase|kakao/, r => r.fulfill({body: ''}));
    await p.goto(`file://${SRC}?lang=${L.q}&intro=0`); await p.waitForTimeout(900);
    calc[lg] = await p.evaluate(([ds, won]) => {
      const by = id => PLACES.find(x => x.id === id), o = by('seoul'), lk = document.documentElement.lang.startsWith('zh') ? 'zh' : document.documentElement.lang.slice(0, 2), L = T[lk] || T.en, out = {};
      out._seoul = L.name(o);
      for (const id of ds) { const d = by(id); if (!d) { out[id] = null; continue; }
        let c = null, mode = null;
        if (id !== 'seoul') { mode = ['transit', 'flight', 'ferry'].find(m => { try { return modeAvailable(o, d, m); } catch (e) { return false; } });
          if (mode && won[id]) c = L.easy(won[id]); }
        out[id] = {name: L.name(d), cost: c, mode}; }
      return out;
    }, [dests, won]);
    await ctx.close();
  }
  await b.close();
  if (process.env.MONTH_CALC_OUT) fs.writeFileSync(process.env.MONTH_CALC_OUT, JSON.stringify(Object.fromEntries(Object.entries(calc).map(([l, c]) => [l, l === 'zh-tw' ? JSON.parse(TW(JSON.stringify(c))) : c]))));   // 인스타 카드(make_cards.py)가 같은 경비를 씀

  const css = `:root{--ink:#191F28;--bg:#F7F8FA;--teal:#33409F;--line:#DCE0E8;--body:#4A5260;--soft:#ECEEF8}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 -apple-system,"Segoe UI","Hiragino Sans","PingFang SC","PingFang TC","Noto Sans",system-ui,sans-serif}
header{border-bottom:2px solid var(--line);padding:14px max(16px,env(safe-area-inset-left))}header a{color:var(--teal);font-weight:800;text-decoration:none;font-size:20px}
main{max-width:760px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-left)) 64px}
h1{font-size:29px;line-height:1.3;margin:0 0 10px;text-wrap:balance}p{margin:0 0 12px;color:var(--body)}
.it{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 18px 14px;margin:16px 0}
.it .k{display:inline-block;background:var(--soft);color:var(--teal);border-radius:999px;padding:2px 12px;font-size:14px;font-weight:700;margin-bottom:6px}
.it h2{font-size:21px;line-height:1.35;margin:2px 0 6px}.it .w{font-size:15px;color:var(--teal);font-weight:700;margin:0 0 8px}
.cost{font-weight:700;color:var(--ink);margin:10px 0 4px}.go{display:inline-block;background:var(--teal);color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:700;margin:4px 0 6px}
.src{font-size:13.5px;color:#5D6672;margin:8px 0 0}.src a{color:#5D6672}
.cta{display:inline-block;background:var(--teal);color:#fff;padding:13px 22px;border-radius:10px;text-decoration:none;font-weight:700;margin:14px 0}
.note{font-size:14px;color:#5D6672}ul{padding-left:22px}li{margin-bottom:6px}main a{color:var(--teal)}
footer{border-top:2px solid var(--line);padding:18px max(16px,env(safe-area-inset-left));font-size:14px;color:#5D6672}`;
  const alts = ym => Object.entries(LANGS).map(([l, L]) => `<link rel="alternate" hreflang="${L.hl}" href="${url(l, ym)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en', ym)}">`;
  const shell = (L, title, desc, u, ym, body, ld) => `<!doctype html>
<html lang="${L.html}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${u}">${alts(ym)}
<meta property="og:type" content="article"><meta property="og:site_name" content="${L.brand}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${u}"><meta property="og:locale" content="${L.og}">
<meta name="theme-color" content="#F7F8FA"><link rel="icon" href="/favicon.svg" type="image/svg+xml">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}<style>${css}</style></head>
<body><header><a href="/?lang=${L.q}">${L.brand}</a></header><main>${body}</main><footer>${esc(L.foot)}</footer></body></html>`;

  const urls = [];
  for (const [lg, L] of Object.entries(LANGS)) {
    const C = calc[lg], dir0 = path.join(OUT, DL(lg), 'korea-this-month');
    fs.mkdirSync(dir0, {recursive: true});
    for (const e of EDS) {
      const mt = txt(e.title, lg) || e.ym, h1 = L.h1(mt), lede = txt(e.lede, lg), u = url(lg, e.ym);
      const items = e.items.map(i => {
        const dd = i.dest && C[i.dest], cost = dd && dd.cost ? `<p class="cost">${esc((lg === 'zh-tw' ? TW : String)(L.cost(C._seoul, dd.name, dd.cost)))}</p>` : '';
        const plan = i.dest && dd ? (i.dest === 'seoul' ? `/?lang=${L.q}` : `/?lang=${L.q}&amp;from=seoul&amp;to=${encodeURIComponent(i.dest)}&amp;nights=1&amp;people=2`) : '';
        // v269: 외국어 페이지에서 출처 이름이 한글이면(예: 'VisitKorea 축제 안내') 사이트 주소로 보여 줌
        const srcName = (n, h) => /[\uac00-\ud7a3]/.test(n) ? (() => { try { return new URL(h).hostname.replace(/^www\./, ''); } catch (e) { return n; } })() : n;
        const src = (i.src || []).filter(x => x && x[1]).map(([n, h]) => `<a href="${esc(h)}" rel="noopener nofollow" target="_blank">${esc(srcName(n, h))}</a>`).join(' · ');
        return `<section class="it"><span class="k">${esc(L.k[i.k] || L.k.trend)}</span><h2>${esc(txt(i.t, lg))}</h2>${i.when ? `<p class="w">${esc(L.when)}: ${esc(whenTxt(i.when, L))}</p>` : ''}<p>${esc(txt(i.d, lg))}</p>${cost}${plan ? `<a class="go" href="${plan}">${esc(L.plan)}</a>` : ''}${src ? `<p class="src">${esc(L.src)}: ${src}</p>` : ''}</section>`;
      }).join('\n');
      const others = EDS.filter(x => x.ym !== e.ym).map(x => `<a href="/${DL(lg)}/korea-this-month/${x.ym}/">${esc(txt(x.title, lg) || x.ym)}</a>`).join(' · ');
      const ld = {'@context': 'https://schema.org', '@type': 'Article', headline: h1, datePublished: e.pub, dateModified: e.pub, inLanguage: L.html, url: u,
        publisher: {'@type': 'Organization', name: L.brand, url: SITE + '/'}, isPartOf: {'@type': 'WebSite', name: L.brand, url: SITE + '/'}};
      const body = `<h1>${esc(h1)}</h1>${lede ? `<p>${esc(lede)}</p>` : ''}\n${items}\n<p class="note">${esc(L.note)}</p><p><a class="cta" href="/?lang=${L.q}">${esc(L.cta)}</a></p>${others ? `<p>${esc(L.all)}: ${others}</p>` : ''}<p class="note">${esc(L.upd(e.pub))}</p>`;
      fs.mkdirSync(path.join(dir0, e.ym), {recursive: true});
      const Z = lg === 'zh-tw' ? TW : String;   // 번체: 고정 문구까지 통째로 변환(주소·영문은 그대로)
      fs.writeFileSync(path.join(dir0, e.ym, 'index.html'), Z(shell(L, `${h1} | ${L.brand}`, lede || L.hubP, u, e.ym, body, ld)));
      urls.push(u);
    }
    const hub = `<h1>${esc(L.hubH)}</h1><p>${esc(L.hubP)}</p><ul>${[...EDS].reverse().map(x => `<li><a href="/${DL(lg)}/korea-this-month/${x.ym}/">${esc(L.h1(txt(x.title, lg) || x.ym))}</a></li>`).join('')}</ul><p><a class="cta" href="/?lang=${L.q}">${esc(L.cta)}</a></p>`;
    fs.writeFileSync(path.join(dir0, 'index.html'), (lg === 'zh-tw' ? TW : String)(shell(L, `${L.hubH} | ${L.brand}`, L.hubP, url(lg, ''), '', hub, null)));
    urls.push(url(lg, ''));
  }
  if (fs.existsSync(sm)) { let s = fs.readFileSync(sm, 'utf8'); s = s.replace('</urlset>', urls.map(u => `<url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n') + '\n</urlset>'); fs.writeFileSync(sm, s); }
  console.log('이달의 한국 페이지', urls.length, '(호:', EDS.map(e => e.ym).join(','), ')', OCC ? '' : '— opencc 없음: 번체는 간체 그대로');
})();
