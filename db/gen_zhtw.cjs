// v133: 간체(zh) 글자를 대만식 번체로 바꾸는 작은 사전을 만들어 index.html 의 `const ZHTW = ...;` 줄에 넣음(멱등).
// 사이트에 실제로 있는 글자·문구만 넣어 크기를 줄임. OpenCC(cn→tw, Apache-2.0) 결과에 대만에서 쓰는 말 몇 개를 덧붙임.
const OpenCC = require('opencc-js'); const fs = require('fs');
const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const LINE = /^const ZHTW = .*;.*$/m; if (!LINE.test(s)) { console.error('ZHTW line missing'); process.exit(1); }
const body = s.replace(LINE, '');
const conv = OpenCC.Converter({from: 'cn', to: 'tw'});
// 대만 화면에서 더 자연스러운 말(서비스 문구에만 해당) + 잘못 바뀌는 것 되돌리기
const FIX = [/* v312 */ ['紙質入境卡', '紙本入境卡'], /* v280 */ ['降水概率', '降雨機率'], ['概率', '機率'], ['預訂渠道', '預訂管道'], ['都支持', '都支援'], ['應用預訂', 'App預訂'], ['保存在這臺設備', '儲存在這台裝置'], ['這臺設備', '這台裝置'], ['添加到主屏幕', '加入主畫面'], ['打車軟件', '叫車App'], ['出租車', '計程車'], ['粗麵', '粗面'], ['衚衕', '巷弄'], ['人民幣', '新台幣'], ['網卡', '網路卡'], ['公交車', '公車'], ['公交', '公車'], ['鏈接', '連結'], ['便利店', '便利商店'], ['視頻', '影片'], ['信息', '資訊'], ['默認', '預設'], ['在線', '線上'], ['質量', '品質'], ['善良价格店', '善良價格店'], ['扶余', '扶餘'], ['甯越', '寧越'], ['註銷賬號', '刪除帳號'], ['退出登錄', '登出'], ['賬號', '帳號'], ['賬戶', '帳戶'], ['登錄', '登入'], ['發佈', '發布'], ['打車', '搭計程車'], ['短信', '簡訊'], ['軟件', '軟體'], ['網絡', '網路'], ['激活', '啟用'], ['用戶', '使用者'], ['屏幕', '螢幕'], ['打印', '列印'], ['設置', '設定'], ['搜索', '搜尋'], ['點擊', '點選'], ['二維碼', 'QR碼'], ['充電寶', '行動電源'],
  /* v270 카피 교정(12/23): 대만에서 안 쓰는 대륙 말 */ ['酒店', '飯店'], ['青旅', '青年旅館'], ['充值', '儲值'], ['值機', '報到'], ['谷歌', 'Google'], ['小票', '收據'], ['藥店', '藥局'], ['哪兒', '哪裡'], ['黏貼到', '貼到'], ['粘貼到', '貼到'], ['黏貼', '貼上'], ['粘貼', '貼上'], ['數據', '資料'], ['性價比', 'CP值'], ['方便麵', '泡麵'], ['奶酪', '起司'], ['蹦極', '高空彈跳'], ['高速費', '通行費'], ['大巴', '遊覽車'], ['長途巴士', '客運'], ['寄存', '寄放'], ['衛生間', '廁所'], ['打包', '外帶']];   // v141 대만식 낱말
// v270: 한국 지명의 '里'(리, 마을)는 그대로 — OpenCC가 '裡'로 바꿔 '月汀裡海邊·廣安裡海水浴場'이 되던 것
const riFix = t => t.replace(/裡(?=海|村|港|洞|市場)/g, '里');
const tw = r => riFix(FIX.reduce((t, [a, b]) => t.split(a).join(b), conv(r)));
const chars = new Set(body.match(/[㐀-鿿]/g)); const runs = new Set(body.match(/[㐀-鿿]+/g));
const cm = {}; for (const c of chars) { const t = conv(c); if (t !== c && t.length === 1) cm[c] = t; }
const cw = r => [...r].map(c => cm[c] || c).join('');
const p = {}; for (const r of runs) { if (r.length < 2) continue; const t = tw(r); if (t !== cw(r)) p[r] = t; }
p['出租车'] = '計程車';
// v243: 잘못 바뀌던 것(카피 12/10): 咸德→鹹德, 联系方式→聯繫方式, 刀切面·喜面 덜 바뀜
for (const [a, b] of [['联系方式', '聯絡方式'], ['咸德', '咸德'], ['刀切面', '刀切麵'], ['喜面', '喜麵']]) if (body.includes(a)) p[a] = b;
for (const k of Object.keys(p)) p[k] = p[k].replace(/聯繫方式/g, '聯絡方式').replace(/鹹德/g, '咸德');   // 더 긴 문장 조각이 먼저 잡혀도 같게   // 문장 조각이 이어 붙을 때도 바뀌게
const m = Math.max(2, ...Object.keys(p).map(k => k.length));
const json = JSON.stringify({c: Object.entries(cm).map(([a, b]) => a + b).join(''), p, m});
s = s.replace(LINE, () => `const ZHTW = ${json};   // gen_zhtw.cjs 가 간체→번체(대만) 사전으로 채움. 손으로 고치지 말 것`);
fs.writeFileSync(f, s);
console.log('zhtw chars', Object.keys(cm).length, 'phrases', Object.keys(p).length, 'bytes', json.length);
