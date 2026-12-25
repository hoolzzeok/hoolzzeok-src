/* v278 첫 화면 나누기 — build_www.py가 부름.
   왜: 구글은 HTML·JS 파일마다 앞 2MB만 읽음(Google 'Googlebot' 문서, 2026-03-31 블로그). 한 파일 4.1MB라 스크립트가 중간에 잘려
       구글에게는 글자 98자짜리 빈 화면이었음. 파일마다 한도가 따로라서 자료·코드를 나누면 끝까지 읽음.
   쓰는 법: node split_app.js <본문 html> <사이트 폴더>  → <사이트>/app/*.js 를 쓰고, 표준출력에 {"html": …, "files": […]} JSON
   - 자료(한 줄짜리 상수)만 앞 파일로 옮김. 다른 값을 참조하는 줄은 코드에 그대로 둠(빈 환경에서 실제로 돌려 확인)
   - 파일 이름에 내용 지문 → 바뀐 파일만 다시 받음. Claude 안의 한 파일짜리 버전(site/index.html)은 그대로 */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const LIMIT = 1.9 * 1024 * 1024;
const [src, OUT] = process.argv.slice(2);
let html = fs.readFileSync(src, 'utf8');
const DAY = new Set('BUS_TT BUS_REAL BUS_TYP FUEL FX FX_TWD FX_HKD SHIP_TT AIR_TT WX SPOT_CROWD KR_HOL MONTHLY TOLL CROWD'.split(' '));   // 날마다 바뀌는 자료
const FOOD = new Set('GOOD CAFE CENTURY MENU_TR'.split(' '));   // 결과 화면에서만 씀 → 첫 화면 뒤에 받음(HZ_FOOD)
const MORE = new Set('ODII CAMP WALK ACC RLTE TREST PET SPOT_PARK FESTY FEST2 EV_ST'.split(' '));   // v279: 이것도 결과 화면에서만 씀(HZ_MORE)
/* 가장 큰 스크립트 = 프로그램 본체 */
let best = null; for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) if (!best || m[1].length > best[1].length) best = m;
const lines = best[1].split('\n'), take = {day: [], food: [], more: [], place: []}, keep = [];
const pure = l => { try { vm.runInNewContext('"use strict";(function(){' + l + '\n})()', Object.create(null), {timeout: 3000}); return true; } catch (e) { return false; } };
for (const l of lines) {
  const k = l.match(/^const ([A-Z][A-Z0-9_]*) = [\[{"0-9]/);
  if (k && /;\s*(\/\/.*|\/\*.*\*\/)?\s*$/.test(l) && (DAY.has(k[1]) || FOOD.has(k[1]) || MORE.has(k[1]) || l.length > 1500) && pure(l)) { if (FOOD.has(k[1]) || MORE.has(k[1])) { take[FOOD.has(k[1]) ? 'food' : 'more'].push(l); keep.push(`const ${k[1]} = {};`); } else (DAY.has(k[1]) ? take.day : take.place).push(l); }
  else keep.push(l);
}
let es = null; try { es = require('esbuild'); } catch (e) {}
const slim = (code, loader) => { if (!es) return code; return es.transformSync(code, {loader, minify: true, charset: 'utf8', legalComments: 'none', target: loader === 'js' ? 'es2020' : undefined}).code; };
const app = path.join(OUT, 'app'); fs.mkdirSync(app, {recursive: true});
/* 바로 전 판의 파일은 남겨 둠(배포 순간에 열고 있던 사람용), 그 앞 것은 지움 */
const prev = new Set(); { let h = ''; try { h = require('child_process').execFileSync('git', ['-C', OUT, 'show', 'HEAD:index.html'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26}); } catch (e) { try { h = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'); } catch (x) {} }   // v279: '바로 전 판' = 배포된 판(HEAD). 올리기 전에 여러 번 만들어도 배포된 판의 파일이 남게
  for (const m of h.matchAll(/app\/((?:first-)?[a-z]+-[0-9a-f]+\.(?:js|css))/g)) prev.add(m[1]); }
const files = [], put = (name, code, ext) => { const n = `${name}-${crypto.createHash('sha256').update(code).digest('hex').slice(0, 10)}.${ext}`; const b = Buffer.from(code); if (b.length > LIMIT) { console.error(`실패: ${n} ${b.length}바이트 — 2MB 한도`); process.exit(1); } fs.writeFileSync(path.join(app, n), b); files.push(n); return n; };
const abs = s => s.replace(/src="img\//g, 'src="/img/').replace(/"img\//g, '"/img/');
if (take.more.length !== MORE.size) { console.error('실패: 나중에 받을 자료 줄을 못 찾음 ' + take.more.map(l => l.slice(6, 20))); process.exit(1); }
if (take.food.length !== FOOD.size) { console.error('실패: 밥집 자료 줄을 못 찾음 ' + take.food.length); process.exit(1); }
for (const g of ['place', 'day']) put(g, abs(take[g].join('\n')) + '\n', 'js');
put('food', '(function(){' + take.food.join('\n') + '\nvar d={GOOD,CAFE,CENTURY,MENU_TR};if(window.HZ_FOOD)window.HZ_FOOD(d);else window.HZ_FOOD_D=d})();\n', 'js');
put('more', '(function(){' + abs(take.more.join('\n')) + `\nvar d={${[...MORE]}};if(window.HZ_MORE)window.HZ_MORE(d);else window.HZ_MORE_D=d})();\n`, 'js');
put('main', 'window.HZ_RST&&HZ_RST();' + slim(abs(keep.join('\n')), 'js'), 'js');
for (const f of fs.readdirSync(app)) if (!files.includes(f) && !prev.has(f)) fs.unlinkSync(path.join(app, f));
html = html.slice(0, best.index) + html.slice(best.index + best[0].length);
/* 화면 꾸밈도 줄바꿈·설명을 뺌(HTML 안에 그대로 둠 → 첫 화면이 바로 그려짐) */
html = html.replace(/<style>([\s\S]*?)<\/style>/g, (m, c) => c.length > 20000 ? '<style>' + slim(c, 'css').trim() + '</style>' : m);
process.stdout.write(JSON.stringify({html, files, n: {place: take.place.length, food: take.food.length, more: take.more.length, day: take.day.length}}));
