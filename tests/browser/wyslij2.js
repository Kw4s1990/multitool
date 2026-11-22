// v54.913: dwa przyciski w „Dowieź” — Wyślij braki | Wyślij całość, zawsze oba. (bazowo: v54.901 klikalne „surowce są” / „Cel osiągnięty!” / wiersze podsumowania Celów → budynek na planecie celu albo wypełnienie wysyłki.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (comp, cp, fresh) => {
  const coords = cp === '222' ? '2:200:8' : '1:100:5';
  const tiles = comp === 'supplies' ? '<ul id="producers">' + [[1, 30], [2, 25], [3, 22]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:80px; margin:4px; background:#246"><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>'
    : comp === 'shipyard' ? '<ul id="technologies"><li class="technology" data-technology="219" style="display:inline-block; position:relative; width:80px; height:80px; background:#246"><span class="amount" data-value="380">380</span></li></ul>'
    : comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" class="amount" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\'; return false">Dalej</a><a id="sendFleet" href="#" onclick="window.__sent = true; return false">Wyślij</a>' : '';
  return `<!doctype html><html><head><meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="${coords}"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div><div class="smallplanet"><a class="planetlink" href="?cp=222"><span class="planet-koords">[2:200:8]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div>${tiles}${fresh ? '<span id="resources_metal" data-raw="' + fresh[0] + '"></span><span id="resources_crystal" data-raw="' + fresh[1] + '"></span><span id="resources_deuterium" data-raw="' + fresh[2] + '"></span>' : ''}</body></html>`; };
const FRESH = { '111': [3e6, 2e6, 0] };   // [55.009] stan planety celu w chwili kliknięcia (inny niż zapisany 1 mln)
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); const posts = [], navs = [], fetches = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().method() === 'POST') posts.push(u.pathname + u.search); if (r.request().resourceType() === 'document') navs.push(u.search);
    if (r.request().resourceType() === 'fetch' && u.searchParams.get('component') === 'resourcesettings') { fetches.push(u.searchParams.get('cp')); return r.fulfill({ contentType: 'text/html', body: page('resourcesettings', u.searchParams.get('cp'), FRESH[u.searchParams.get('cp')]) }); }
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_planet_ids')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' }));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } })); localStorage.setItem('ogc_dt_cap', '25000'); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const base = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=';
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  const need = await p.evaluate(() => { const P = window.__App.Features.Passive, x = P.ipCostLevels('c_mine', 25, 30); localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'K', preset: 'c_mine', lF: 25, lT: 30, m: Math.round(x.m), c: Math.round(x.c), d: 0, planet: '[1:100:5]', roi: { type: 'mine', id: 2, p: '', to: 30 } }])); return { m: Math.round(x.m), c: Math.round(x.c) }; });
  const open = async () => { await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(900); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(200); };
  await open();
  const btns = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-tr .ogc-gp-fill')).map(b => b.textContent.trim())), old = await p.evaluate(() => /Wyślij surowce/.test(document.body.textContent));
  t(btns.join('|') === '📦 Wyślij braki|📦 Wyślij całość' && !old, 'dwa przyciski: ' + btns.join(' | '));
  const go = async (txt) => { await Promise.all([p.waitForNavigation(), p.evaluate((txt) => Array.from(document.querySelectorAll('.ogc-gp-tr .ogc-gp-fill')).find(b => b.textContent.indexOf(txt) >= 0).click(), txt)]); await p.waitForTimeout(1500);
    await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(1200); return p.evaluate(() => ({ m: +document.getElementById('metal').value, c: +document.getElementById('crystal').value })); };
  const br = await go('braki');
  t(fetches.indexOf('111') >= 0 && br.m === need.m - 3e6 && br.c === need.c - 2e6, '[55.009] Wyślij braki: świeży odczyt planety celu (3 mln / 2 mln zamiast zapisanego 1 mln) → koszt − to, co ma teraz (M ' + br.m + ', K ' + br.c + ') · odczyty: ' + JSON.stringify(fetches));
  // wysyłka → „wysłane przed chwilą”; odczyt listy zdarzeń bez tego lotu NIE kasuje zapisu (wcześniej wracał „Dowieź” → dubel)
  await p.evaluate(() => document.getElementById('sendFleet').click()); await p.waitForTimeout(300);
  const dup = await p.evaluate(() => { localStorage.setItem('ogc_flights_sync_ts', String(Date.now() + 5000)); const G = window.__App.GoalPlus || window.__App.Features.GoalPlus; const S = G.summary().find(x => x.p === '[1:100:5]'); return { miss: S.miss, tr: !!S.tr, inb: S.inb && S.inb.pending, sent: JSON.parse(localStorage.getItem('ogc_gp_sent') || '[]').length }; });
  t(dup.sent === 1 && dup.inb && !dup.tr && dup.miss.m === 0 && dup.miss.c === 0, '[55.009] po „Wyślij” cel nie dubluje się: wysłane liczone jako w drodze mimo odczytu listy zdarzeń bez lotu · ' + JSON.stringify(dup));
  // [55.019] flota zawrócona / doleciała: lista odczytana ≥ 60 s po wysyłce bez lotu → „wysłane przed chwilą” znika; ✕ usuwa ręcznie
  const zw = await p.evaluate(() => { const G = window.__App.GoalPlus, S = JSON.parse(localStorage.getItem('ogc_gp_sent') || '[]'), keep = localStorage.getItem('ogc_flights_sync_ts');
    localStorage.setItem('ogc_flights_sync_ts', String(S[0].ts + 61000)); const late = G.inbound('[1:100:5]');
    localStorage.setItem('ogc_flights_sync_ts', keep); const early = G.inbound('[1:100:5]'); return { late: late.n, early: early.n }; });
  t(zw.late === 0 && zw.early === 1, '[55.019] zawrócona flota: po odczycie listy ≥ 60 s po wysyłce bez lotu „w drodze” znika (wcześniej wisiało 30 min) · ' + JSON.stringify(zw));
  const none = await p.evaluate(async () => { const G = window.__App.GoalPlus || window.__App.Features.GoalPlus; return G.sendMissing('[1:100:5]', null); });
  t(none === 'none', '[55.009] drugi klik „Wyślij braki”: nic nie brakuje → bez ponownej wysyłki · ' + none);
  await p.evaluate(() => localStorage.removeItem('ogc_gp_sent'));
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500); await open();
  const al = await go('całość');
  t(al.m === need.m && al.c === need.c, 'Wyślij całość: pełny koszt celów (M ' + al.m + ', K ' + al.c + ')');
  // [55.018] stan „na teraz”: odczyt sprzed 103 s + produkcja → brak 0 (było: brak = produkcja z 103 s); starszy stan z OGLight nie nadpisuje nowszego
  const L = await p.evaluate(() => { const G = window.__App.GoalPlus, pr = JSON.parse(localStorage.getItem('ogc_planet_resources'));
    const S0 = G.summary().find(x => x.p === '[1:100:5]'), need = S0.need;
    pr['[1:100:5]'] = Object.assign(pr['[1:100:5]'], { m: need.m - 7913520 * 103 / 3600, c: need.c - 1343285 * 103 / 3600, d: 0, prodM: 7913520, prodC: 1343285, prodD: 1323963, ts: Date.now() - 103000, cap: { m: 1e12, c: 1e12, d: 1e12 } });
    localStorage.setItem('ogc_planet_resources', JSON.stringify(pr)); localStorage.removeItem('ogc_gp_sent'); localStorage.setItem('ogame_live_flights_v35', '[]');
    const S1 = G.summary().find(x => x.p === '[1:100:5]');
    const fresh = Date.now(); pr['[1:100:5]'].ts = fresh; pr['[1:100:5]'].m = 123456789; localStorage.setItem('ogc_planet_resources', JSON.stringify(pr));
    window.ogl = { db: { myPlanets: { 111: { metal: 1, crystal: 1, deut: 1, lastRefresh: new Date(fresh - 600000) } } }, account: { planets: [{ id: 111, coords: '1:100:5' }] } };
    window.__App.Features.Passive.readFromOGLight(); const after = JSON.parse(localStorage.getItem('ogc_planet_resources'))['[1:100:5]'];
    return { miss: S1.miss, m: after.m, ts: after.ts === fresh }; });
  t(L.miss.m < 2 && L.miss.c < 2 && L.m === 123456789 && L.ts, '[55.018] Cele: produkcja od odczytu doliczona (brak 0 zamiast 103 s produkcji), starszy stan OGLight nie nadpisuje nowszego · ' + JSON.stringify(L));
  // [55.020] reszta 137 s produkcji, flota doleci za 10 min → planeta ją wyprodukuje: bez braku i bez „Dowieź”; reszta 2 h → nadal brak
  const AR = await p.evaluate(() => { const G = window.__App.GoalPlus, pr = JSON.parse(localStorage.getItem('ogc_planet_resources')), now = Date.now();
    const need = G.summary().find(x => x.p === '[1:100:5]').need, res = { m: 8667926 * 137 / 3600, c: 1312608 * 137 / 3600 };
    pr['[1:100:5]'] = Object.assign(pr['[1:100:5]'], { m: 0, c: 0, d: 0, prodM: 8667926, prodC: 1312608, prodD: 0, ts: now });
    localStorage.setItem('ogc_planet_resources', JSON.stringify(pr)); localStorage.removeItem('ogc_gp_sent'); window.ogl = null;
    const fl = sec => localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ isOwn: true, isReturn: false, missionType: '3', coordsOnly: '[1:100:5]', arrival: Math.floor(now / 1000) + sec, res: { m: need.m - res.m, c: need.c - res.c, d: need.d } }]));
    fl(600); const a = G.summary().find(x => x.p === '[1:100:5]'); fl(30); const b = G.summary().find(x => x.p === '[1:100:5]');
    localStorage.setItem('ogame_live_flights_v35', '[]'); return { a: { m: Math.round(a.miss.m), tr: !!a.tr }, b: { m: Math.round(b.miss.m), tr: !!b.tr } }; });
  t(AR.a.m === 0 && !AR.a.tr && AR.b.m > 100000 && AR.b.tr, '[55.020] reszta pokryta produkcją do przylotu (10 min) → bez braku; przylot za 30 s → brak zostaje · ' + JSON.stringify(AR));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
