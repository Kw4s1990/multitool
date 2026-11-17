// v54.899: skróty na Flocie — A cała flota, T zabierz wszystko, L / S ekspedycja DT / MT (cel 16, misja 15), bez wysyłania.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const ships = [['202', 400], ['203', 2000], ['219', 3], ['210', 50], ['218', 2], ['204', 100]];
const html = '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117;color:#ccc">'
  + '<span id="resources_metal" data-raw="10000000"></span><span id="resources_crystal" data-raw="0"></span><span id="resources_deuterium" data-raw="0"></span><div id="characterclass"><div class="sprite characterclass explorer"></div></div>'
  + '<script>var shipsOnPlanet = [{"id":203,"number":2000,"cargoCapacity":50000},{"id":202,"number":400,"cargoCapacity":10000},{"id":219,"number":3,"cargoCapacity":20000}];</script>'
  + '<div id="fleetdispatchcomponent"><div id="fleet1"><ul>' + ships.map(([id, n]) => '<li data-technology="' + id + '"><span class="amount" data-value="' + n + '">' + n + '</span><input type="text" value=""></li>').join('') + '</ul></div>'
  + '<a id="sendFleet" href="#" onclick="window.__sent=1;return false">Wyślij</a></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const urls = [];
  await ctx.route('**/*', r => { if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); urls.push(r.request().url()); return r.fulfill({ contentType: 'text/html', body: html }); });
  await ctx.addInitScript((script) => { localStorage.setItem('ogc_keys_on', 'true'); localStorage.setItem('ogc_top1', JSON.stringify({ ts: Date.now(), score: 150000000 })); localStorage.setItem('ogc_amort_speed', '8');
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  const vals = () => p.evaluate(() => Object.fromEntries(Array.from(document.querySelectorAll('li[data-technology]')).map(li => [li.getAttribute('data-technology'), li.querySelector('input').value])));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1800);
  await p.keyboard.press('a'); await p.waitForTimeout(150);
  const A = await vals(); t(A['203'] === '2000' && A['202'] === '400' && A['204'] === '100' && A['210'] === '50', 'A: cała flota · ' + JSON.stringify(A));
  await p.evaluate(() => document.querySelectorAll('li input').forEach(i => { i.value = ''; }));
  await p.keyboard.press('t'); await p.waitForTimeout(150);
  const T = await vals(); t(T['203'] === '200' && !T['202'], 'T: zabierz wszystko (10M / 50k = 200 DT) · ' + T['203']);
  urls.length = 0; await p.keyboard.press('l'); await p.waitForTimeout(2500);
  const L = await vals(), nav = urls.find(u => /mission=15/.test(u)) || '';
  const exp = Math.ceil(5e6 * 3 * 8 / 50000);   // Odkrywca, prędkość 8, gracz nr 1 > 100M → 120M / 50k
  t(/galaxy=1&system=100&position=16&type=1&mission=15/.test(nav), 'L: Flota z celem 1:100:16, misja Ekspedycja · ' + nav.replace(/^.*\?/, ''));
  t(L['203'] === String(Math.min(exp, 2000)) && L['218'] === '1' && L['210'] === '1' && L['219'] === '1' && !L['202'] && !L['204'], 'L: min(' + exp + ' potrzebnych, 2000 na planecie) DT + żniwiarz + sonda + Pionier · ' + JSON.stringify(L));
  await p.keyboard.press('s'); await p.waitForTimeout(400);
  const S = await vals(); t(S['202'] === '400' && !S['203'] && S['218'] === '1', 'S (na stronie z celem 16): MT — 400 z ' + Math.ceil(120e6 / 10000) + ' potrzebnych (za mało), DT wyczyszczone · ' + JSON.stringify(S));
  t(!(await p.evaluate(() => !!window.__sent)), 'skrypt nie kliknął Wyślij');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
