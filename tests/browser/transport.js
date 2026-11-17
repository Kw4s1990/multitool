// v54.909: wybór statku do transportu (DT / MT / Pionier / Sonda), ładowność z okienka Stoczni; (bazowo: v54.901 klikalne „surowce są” / „Cel osiągnięty!” / wiersze podsumowania Celów → budynek na planecie celu albo wypełnienie wysyłki.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (comp, cp) => {
  const coords = cp === '222' ? '2:200:8' : '1:100:5';
  const tiles = comp === 'supplies' ? '<ul id="producers">' + [[1, 30], [2, 25], [3, 22]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:80px; margin:4px; background:#246"><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>'
    : comp === 'shipyard' && cp === '999' ? '<div id="technologydetails" data-technology-id="219"><table><tr class="cargo_capacity"><td><span data-base-value="10000" data-value="15000">15.000</span></td></tr></table></div><div id="x2" data-technology-id="218"><table><tr class="cargo_capacity"><td><span data-base-value="10000" data-value="99999">x</span></td></tr></table></div><table><tr class="cargo_capacity"><td><span data-base-value="5000" data-value="7500">7.500</span></td></tr></table>'
    : comp === 'shipyard' ? '<ul id="technologies"><li class="technology" data-technology="219" style="display:inline-block; position:relative; width:80px; height:80px; background:#246"><span class="amount" data-value="380">380</span></li></ul>'
    : comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" class="amount" value=""></li><li class="technology" data-technology="219"><input type="text" class="amount" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\'; return false">Dalej</a><a id="sendFleet" href="#" onclick="window.__sent = true; return false">Wyślij</a>' : '';
  return `<!doctype html><html><head><meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="${coords}"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div><div class="smallplanet"><a class="planetlink" href="?cp=222"><span class="planet-koords">[2:200:8]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div>${tiles}</body></html>`; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); const posts = [], navs = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().method() === 'POST') posts.push(u.pathname + u.search); if (r.request().resourceType() === 'document') navs.push(u.search);
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_planet_ids')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' }));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } })); localStorage.setItem('ogc_dt_cap', '25000'); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const base = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=';
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto(base + 'shipyard&cp=999'); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__App.Core._dtLastScan = 0; window.__App.Core.scanDtCapacity(); });
  const caps = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_ship_caps') || '{}'));
  t(caps['219'] === 15000 && caps['202'] === 7500 && !caps['218'], 'ładowność z okienka Stoczni: Pionier 15000 (po id; Żniwiarz z tą samą bazą pominięty), MT 7500 · ' + JSON.stringify(caps));
  // okienko „Technika” (drzewo technologii) na zwykłej stronie — struktura jak w grze
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const dlg = (id, cls, base, val) => '<div class="ui-dialog"><div class="overlayDiv"><div id="technologytree"><nav><ul><li><a class="overlay" data-action="technologytree" href="index.php?page=ajax&component=technologytree&action=fetchTechnologyTree&tab=technologytree&technologyId=' + id + '&ajax=1">Wymagania</a></li></ul></nav><div class="content technologyinformation sprite_before sprite_large ' + cls + '"><table class="combat_unit_details"><tbody><tr class="speed"><td><span data-value="37200" data-base-value="12000">x</span></td></tr><tr class="cargo_capacity"><td><span data-value="' + val + '" data-base-value="' + base + '">x</span></td></tr></tbody></table></div></div></div></div>';
    document.body.insertAdjacentHTML('beforeend', dlg(219, 'explorer', 10000, 18000)); setTimeout(() => document.body.insertAdjacentHTML('beforeend', dlg(202, 'transporterSmall', 5000, 11524)), 700); setTimeout(() => document.body.insertAdjacentHTML('beforeend', dlg(210, 'espionageProbe', 0, 0)), 1400); });
  await p.waitForTimeout(2400);
  const caps2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_ship_caps') || '{}'));
  t(caps2['219'] === 18000 && caps2['202'] === 11524 && caps2['210'] === 0, 'okienko „Technika” na dowolnej stronie: Pionier 18.000, MT 11.524, Sonda 0 · ' + JSON.stringify(caps2));
  await p.evaluate(() => { const P = window.__App.Features.Passive, x = P.ipCostLevels('c_mine', 25, 30); localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'Kopalnia', preset: 'c_mine', lF: 25, lT: 30, m: Math.round(x.m), c: Math.round(x.c), d: 0, planet: '[1:100:5]', roi: { type: 'mine', id: 2, p: '', to: 30 } }])); });
  const open = async () => { await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(900); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(200); };
  await open();
  const s0 = await p.evaluate(() => ({ pick: (document.querySelector('.ogc-gp-sum .ogc-gp-ship') || {}).textContent, tr: (document.querySelector('.ogc-gp-tr') || {}).textContent }));
  t(/Transport: DT ⚙/.test(s0.pick) && /× Duży transp\./.test(s0.tr), 'domyślnie DT · ' + s0.pick);
  await p.evaluate(() => document.querySelector('.ogc-gp-sum [data-gpship="toggle"]').click()); await p.waitForTimeout(200);
  const opts = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-sum [data-gpship]')).map(x => x.textContent).join(','));
  const sonda = await p.evaluate(() => { const x = Array.from(document.querySelectorAll('.ogc-gp-sum .ogc-gp-ship span')).find(e => e.textContent === 'Sonda'); return x ? { click: x.hasAttribute('data-gpship'), tip: x.getAttribute('title') } : null; });
  t(/DT/.test(opts) && /MT/.test(opts) && /Pionier/.test(opts) && sonda && !sonda.click && /ładowność 0/.test(sonda.tip), '⚙ → DT, MT, Pionier; Sonda wyszarzona (ładowność 0) · ' + opts + ' · ' + (sonda && sonda.tip));
  await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-sum [data-gpship]')).find(x => x.textContent === 'Pionier').click()); await p.waitForTimeout(400);
  const s1 = await p.evaluate(() => { const tr = document.querySelector('.ogc-gp-tr'); const G = window.__App.GoalPlus.summary().find(x => x.tr); return { txt: tr.textContent, n: tr.dataset.n, ship: tr.dataset.ship, exp: Math.ceil((G.tr.amt.m + G.tr.amt.c + G.tr.amt.d) / 18000) }; });
  t(s1.ship === '219' && +s1.n === s1.exp && /× Pionier/.test(s1.txt), 'Pionier: liczba sztuk z ładowności 18000 z gry (' + s1.exp + ') · ' + s1.txt.replace(/\s+/g, ' ').slice(0, 120));
  await Promise.all([p.waitForNavigation(), p.evaluate(() => document.querySelector('.ogc-gp-tr').click())]); await p.waitForTimeout(1500);
  const f = await p.evaluate(() => ({ pf: document.querySelector('li[data-technology="219"] input').value, dt: document.querySelector('li[data-technology="203"] input').value }));
  t(+f.pf === s1.exp && !f.dt, 'wysyłka: wpisani Pionierzy (' + f.pf + '), DT puste');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
