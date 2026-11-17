// v54.893: Flota plus — „Zabierz wszystko” (MT/DT/Pionier), limity, wpisanie ładunku w kroku 2, bez wysyłania.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117;color:#ccc">'
  + '<span id="resources_metal" data-raw="10000000"></span><span id="resources_crystal" data-raw="5000000"></span><span id="resources_deuterium" data-raw="2000000"></span>'
  + '<script>var shipsOnPlanet = [{"id":203,"number":300,"cargoCapacity":50000},{"id":202,"number":40,"cargoCapacity":10000},{"id":219,"number":5,"cargoCapacity":20000}];</script>'
  + '<div id="fleetdispatchcomponent"><div id="fleet1" style="width:660px"><ul id="technologies">'
  + [['202', 40], ['203', 300], ['219', 5]].map(([id, n]) => '<li data-technology="' + id + '"><span class="amount" data-value="' + n + '">' + n + '</span><input type="text" value=""></li>').join('') + '</ul><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\';return false">Dalej</a></div>'
  + '<div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"><a id="sendFleet" href="#" onclick="window.__sent=1;return false">Wyślij</a></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 760, height: 500 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() !== 'document' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'text/html', body: html }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(2200);
  const a = await p.evaluate(() => { const e = document.getElementById('ogc-fp'); return e ? { t: e.querySelector('.r').textContent, inFleet1: !!e.closest('#fleet1') } : null; });
  t(a && a.inFleet1 && /DT 300\/340/.test(a.t) && /MT 40\/1700/.test(a.t) && /Pionier 5\/850/.test(a.t) && a.t.indexOf('DT') < a.t.indexOf('MT'), 'pasek: 17M surowców → DT 300 z 340 potrzebnych (cargo 50k z danych strony), MT 40/1700, Pionier 5/850 · ' + (a && a.t.replace(/\s+/g, ' ')));
  // limity: zostaw 9M metalu i 100 DT → 8M → DT 160 z 160? (8M / 50k = 160; dostępne 300-100=200)
  await p.evaluate(() => { document.querySelector('#ogc-fp [data-fp="cfg"]').click(); });
  await p.evaluate(() => { const s = (k, v) => { const i = document.querySelector('#ogc-fp [data-fk="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }; s('keep.m', '9000000'); s('keepShips.203', '100'); });
  const lim = await p.evaluate(() => { const P = window.__App.FleetPlus.plan(); return { tot: P.tot, dt: P.ships['203'] }; });
  t(lim.tot === 8000000 && lim.dt.need === 160 && lim.dt.have === 200, 'limity: zostaw 9M metalu i 100 DT → 8M, 160 DT (dostępne 200) · ' + JSON.stringify(lim));
  await p.evaluate(() => document.querySelector('#ogc-fp [data-fp="all:203"]').click()); await p.waitForTimeout(100);
  const ships = await p.evaluate(() => document.querySelector('li[data-technology="203"] input').value);
  t(ships === '160', 'klik DT: wpisane 160 · ' + ships);
  if (shot) { const el = await p.$('#ogc-fp'); await el.screenshot({ path: shot }); }
  await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(900);
  const cargo = await p.evaluate(() => ({ m: document.getElementById('metal').value, c: document.getElementById('crystal').value, d: document.getElementById('deuterium').value, sent: !!window.__sent }));
  t(cargo.m === '1000000' && cargo.c === '5000000' && cargo.d === '2000000', 'krok 2: ładunek wpisany (metal 1M po limicie 9M, kryształ 5M, deuter 2M) · ' + JSON.stringify(cargo));
  t(!cargo.sent, 'skrypt nie kliknął „Wyślij”');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
