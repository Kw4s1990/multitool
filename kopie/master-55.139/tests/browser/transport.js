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
  await Promise.all([p.waitForNavigation(), p.evaluate(() => document.querySelector('.ogc-gp-tr .ogc-gp-fill').click())]); await p.waitForTimeout(2800);
  const f = await p.evaluate(() => ({ pf: document.querySelector('li[data-technology="219"] input').value, dt: document.querySelector('li[data-technology="203"] input').value }));
  t(+f.pf === s1.exp && !f.dt, 'wysyłka: wpisani Pionierzy (' + f.pf + '), DT puste');
  // [55.026] obiekt gry (jak OGLight): selectShip + cargo* + refresh, ładowność z gry, dawca ogranicza ładunek
  const calls = await (async () => {
    const q = await ctx.newPage(); await q.addInitScript(() => { window.fleetDispatcher = { metalOnPlanet: 300000, crystalOnPlanet: 5e6, deuteriumOnPlanet: 0, shipsOnPlanet: [{ id: 203, number: 100 }, { id: 202, number: 4 }], shipsToSend: [], cargoMetal: 0, cargoCrystal: 0, cargoDeuterium: 0, log: [],
      fleetHelper: { shipsData: { 203: { cargoCapacity: 50000 }, 202: { baseCargoCapacity: 5000 } } }, selectShip(id, n) { this.log.push('sel ' + id + ' ' + n); this.shipsToSend = n > 0 ? [{ id: id, number: n }] : []; }, refresh() { this.log.push('refresh'); } };
      localStorage.setItem('ogc_fill_dispatch', JSON.stringify({ ts: Date.now(), to: '[1:100:5]', m: 500000, c: 400000, d: 100000, n: 99, ship: '203' })); });
    await q.goto(base + 'fleetdispatch&cp=222'); await q.waitForTimeout(1800);
    const r = await q.evaluate(() => { const d = window.fleetDispatcher; return { log: d.log, m: d.cargoMetal, c: d.cargoCrystal, d: d.cargoDeuterium, key: localStorage.getItem('ogc_fill_dispatch') }; }); await q.close(); return r; })();
  t(calls.log.join('|') === 'sel 203 14|refresh' && calls.m === 300000 && calls.c === 400000 && calls.d === 0, 'obiekt gry: ładunek ≤ zasobom dawcy (M 300k, K 400k, D 0), 14 × DT z ładowności 50k z gry · ' + JSON.stringify(calls));
  // [55.032] „zbierz wszystko” z OGLight na stronie: selectShip bez efektu, dopóki OGL nie zbuduje interfejsu → ponawianie; ładunek maks. przez selectMaxAll
  const oglc = await (async () => {
    const q = await ctx.newPage(); await q.addInitScript(() => { const t0 = Date.now(); window.fleetDispatcher = { metalOnPlanet: 3e6, crystalOnPlanet: 5e5, deuteriumOnPlanet: 6e5, shipsOnPlanet: [{ id: 203, number: 3000 }], shipsToSend: [], cargoMetal: 0, cargoCrystal: 0, cargoDeuterium: 0, log: [],
      fleetHelper: { shipsData: { 203: { baseCargoCapacity: 162177 } } }, selectShip(id, n) { if (Date.now() - t0 < 1800) { this.log.push('noop'); return; } this.log.push('sel ' + id + ' ' + n); this.shipsToSend = n > 0 ? [{ id: +id, number: n }] : []; }, selectMaxAll() { this.log.push('max'); this.cargoMetal = 3e6; this.cargoCrystal = 5e5; this.cargoDeuterium = 5e5; }, refresh() {} };
      localStorage.setItem('ogc_fill_dispatch', JSON.stringify({ ts: Date.now(), to: '[1:100:5]', m: 1e15, c: 1e15, d: 1e15, n: 0, ship: '203', all: true, mission: 3 })); });
    await q.goto(base + 'fleetdispatch&cp=222'); await q.waitForTimeout(4500);
    const r = await q.evaluate(() => { const d = window.fleetDispatcher; return { sel: JSON.stringify(d.shipsToSend), noops: d.log.filter(x => x === 'noop').length, max: d.log.includes('max'), cargo: d.cargoMetal, key: localStorage.getItem('ogc_fill_dispatch') }; }); await q.close(); return r; })();
  t(oglc.sel === '[{"id":203,"number":26}]' && oglc.noops >= 1 && oglc.max && oglc.cargo === 3e6 && /null/.test(String(oglc.key)), 'OGL zbierz wszystko: ponawia, aż OGL przyjmie statki (26 × DT = ceil(4,1 mln / 162 177)), potem ładunek maks. · ' + JSON.stringify(oglc));
  // [55.028] ⏰ przypominajka zwózki: czas lotu zapamiętany z lotu Transport, godzina = cel − najdłuższy lot − zapas 5 min
  const rem = await p.evaluate(async () => { const G = window.__App.GoalPlus, now = Math.floor(Date.now() / 1000); localStorage.removeItem('ogc_tr_remind');
    G.recordDurations([{ isOwn: true, isReturn: false, missionType: '3', startTime: now - 100, arrival: now - 100 + 4380, origin: 'Beta [2:200:8]', dest: 'Alfa [1:100:5]' }]);
    const at = new Date(Date.now() + 5 * 3600000), hm = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0');
    const ok = G.remSet('[1:100:5]', hm), P = G.remindPlan(), sec = P.far && P.far.s, html = G.remindHtml();
    const diffMin = Math.round((P.rem.at - P.sendAt) / 60000);
    window.__App.UI.notify = () => {}; G.remTick(); const before = !!document.getElementById('ogc-gp-rem-banner');
    const r = JSON.parse(localStorage.getItem('ogc_tr_remind')); r.at = Date.now() + 60000; localStorage.setItem('ogc_tr_remind', JSON.stringify(r)); G.remTick(); const after = !!document.getElementById('ogc-gp-rem-banner');
    const still = (G.remTick(), !!document.getElementById('ogc-gp-rem-banner')); document.getElementById('ogc-gp-rem-ok').click(); const gone = !document.getElementById('ogc-gp-rem-banner'); G.remTick(); const stay = !document.getElementById('ogc-gp-rem-banner');
    const est = G.flightSec('[3:300:3]', '[1:100:5]'); localStorage.removeItem('ogc_tr_remind'); localStorage.removeItem('ogc_tr_dur'); const b = document.getElementById('ogc-gp-rem-banner'); if (b) b.remove();
    return { ok, sec, diffMin, before, after, fired: r.fired, still, gone, stay, htmlHas: /wyślij najpóźniej/.test(html), est: !!(est && est.est) }; });
  t(rem.ok && rem.sec === 4380 && rem.diffMin === 78 && rem.htmlHas && !rem.before && rem.after && rem.est && rem.still && rem.gone && rem.stay, 'przypominajka zwózki: lot 73 min + zapas 5 min = 78 min przed celem, brak alarmu przed czasem, alarm po czasie (baner wisi do OK, po OK znika i nie wraca), szacunek dla planety bez lotu · ' + JSON.stringify(rem));  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  const fm = await p.evaluate(async () => { localStorage.removeItem('ogc_tr_remind'); const btn = document.getElementById('ogc-rem-btn-tb'); if (!btn) return { has: false, btn: false }; btn.click(); await new Promise(r => setTimeout(r, 500)); const has = !!document.getElementById('ogc-gprem-to'); const tm = document.getElementById('ogc-gprem-time'); if (!tm) return { has }; tm.value = '23:59';
    document.querySelector('[data-gprem="set"]').click(); await new Promise(r => setTimeout(r, 600)); const set = (document.querySelector('#ogc-rem .ogc-gp-rem') || {}).textContent || '', inGoals = !!document.querySelector('#ogc-stats-container .ogc-gp-rem');
    const off = document.querySelector('[data-gprem="off"]'); if (off) off.click(); await new Promise(r => setTimeout(r, 600)); return { has, set: set.slice(0, 120), back: !!document.getElementById('ogc-gprem-time'), inGoals, flota: (document.getElementById('ogc-tbg') || document.body).innerHTML.includes('Flota') }; });
  t(fm.has && /Zwózka na 23:59/.test(fm.set || '') && fm.back && !fm.inGoals, 'przycisk ⏰ Przypom. otwiera okno: ustaw → wiersz z godziną, anuluj → formularz wraca, w Celach już go nie ma · ' + JSON.stringify(fm));  // [55.028] Dowieź: dawca = planeta/księżyc, na którym jesteś (gdy ma czym pokryć brak), a nie „najlepsza z dostępnych”
  const here = await p.evaluate(() => { const G = window.__App.GoalPlus, pr = JSON.parse(localStorage.getItem('ogc_planet_resources')), ids = JSON.parse(localStorage.getItem('ogc_planet_ids')), mt = document.querySelector('meta[name="ogame-planet-coordinates"]'), mp = document.querySelector('meta[name="ogame-planet-type"]'), old = [mt.content, mp.content];
    pr['[3:300:3]'] = { m: 3e8, c: 3e8, d: 1e8, name: 'Gamma' }; pr['[3:300:3]m'] = { m: 2e8, c: 2e8, d: 5e7, name: 'Księżyc' }; ids['[3:300:3]'] = '333'; ids['[3:300:3]m'] = '334'; localStorage.setItem('ogc_planet_resources', JSON.stringify(pr)); localStorage.setItem('ogc_planet_ids', JSON.stringify(ids));
    const from = () => { const g = G.summary().find(x => x.tr); return g && g.tr.from; }, base = from(); mt.content = '3:300:3'; mp.content = 'planet'; const onG = from(); mp.content = 'moon'; const onM = from(); mt.content = old[0]; mp.content = old[1]; return { base, onG, onM }; });
  t(here.base === '[2:200:8]' && here.onG === '[3:300:3]' && here.onM === '[3:300:3]m', 'Dowieź bierze z planety/księżyca, na którym jesteś (bez tego: najlepsza dostępna) · ' + JSON.stringify(here));  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
