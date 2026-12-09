// 카톡·SNS 링크 미리보기 그림(1200×630). node gen.js → ../../../site/img/og-ko.png, og-en.png
const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1200, height: 630}});
  for (const l of ['ko', 'en']) { await p.goto('file://' + path.join(__dirname, `og_${l}.html`)); await p.waitForTimeout(400);
    await p.screenshot({path: path.join(__dirname, '..', '..', '..', 'site', 'img', `og-${l}.png`)}); }
  await b.close(); })();
