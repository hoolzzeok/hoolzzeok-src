// v267: 앱 아이콘(홈 화면·애플)을 브랜드 색(쪽빛 #33409F)으로 다시 그림. node make_icons.js
// 원본: og/hz2_base.svg(삽살 얼굴, 동그라미 바탕). 일반 아이콘은 꽉 차게, maskable은 안전 영역(80%) 안에
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const BG = '#33409F'; const svg = fs.readFileSync(path.join(__dirname, 'og', 'hz2_base.svg'), 'utf8');
const OUT = path.join(__dirname, '..', '..', 'site', 'img');
const jobs = [['app-192.png', 192, 1], ['app-512.png', 512, 1], ['apple-touch-180.png', 180, 1], ['icon-512.png', 512, 1], ['app-maskable-192.png', 192, .8], ['app-maskable-512.png', 512, .8], ['../../db/brand/hoolzzeok_app_icon_512.png', 512, 1], ['../../db/brand/hoolzzeok_insta_profile_1080.png', 1080, .92]];  // 마지막 둘: 인스타 프로필·앱 아이콘 원본
(async () => { const b = await chromium.launch();
  for (const [f, n, k] of jobs) { const p = await b.newPage({viewport: {width: n, height: n}});
    await p.setContent(`<html><body style="margin:0;background:${BG};display:grid;place-items:center;width:${n}px;height:${n}px">${svg.replace('<svg', `<svg width="${Math.round(n * k)}" height="${Math.round(n * k)}"`)}</body></html>`);
    await p.waitForTimeout(150); await p.screenshot({path: path.join(OUT, f), omitBackground: false}); await p.close(); console.log(f); }
  await b.close(); })();
