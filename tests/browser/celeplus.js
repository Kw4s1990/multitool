// v54.882: Cele plus — „+ cel” na kafelkach (poziomy / sztuki), braki według planet, podpowiedź transportu, wypełnienie wysyłki (bez wysyłania).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (comp, cp) => {
  const coords = cp === '222' ? '2:200:8' : '1:100:5';
  const tiles = comp === 'supplies' ? '<ul id="producers">' + [[1, 30], [2, 25], [3, 22]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:80px; margin:4px; background:#246"><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>'
    : comp === 'shipyard' ? '<ul id="technologies"><li class="technology" data-technology="219" style="display:inline-block; position:relative; width:80px; height:80px; background:#246"><span class="amount" data-value="380">380</span></li></ul>'
    : comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" class="amount" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\'; return false">Dalej</a><a id="sendFleet" href="#" onclick="window.__sent = true; return false">Wyślij</a>' : '';
  return `<!doctype html><html><head><meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="${coords}"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div><div class="smallplanet"><a class="planetlink" href="?cp=222"><span class="planet-koords">[2:200:8]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div>${tiles}</body></html>`; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); const posts = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().method() === 'POST') posts.push(u.pathname + u.search);
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_planet_ids')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' }));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } })); localStorage.setItem('ogc_dt_cap', '25000'); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const base = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=';
  await p.goto(base + 'supplies&cp=111'); await p.waitForTimeout(2500);
  const t0 = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-goal-add')).map(x => x.closest('li').getAttribute('data-technology') + ':' + x.textContent));
  await p.evaluate(() => document.querySelector('li[data-technology="2"] .ogc-goal-add').click()); await p.waitForTimeout(200);
  await p.evaluate(() => { document.querySelector('#ogc-goal-pop .ogc-gp-opt[data-n="3"]').click(); }); const costTxt = await p.evaluate(() => document.querySelector('#ogc-goal-pop .ogc-gp-cost').textContent);
  await p.evaluate(() => document.querySelector('#ogc-goal-pop .ogc-gp-add').click()); await p.waitForTimeout(600);
  const g = await p.evaluate(() => { const gl = JSON.parse(localStorage.getItem('ogc_goals') || '[]'), x = gl[gl.length - 1], P = window.__App.Features.Passive, exp = P.ipCostLevels('c_mine', 25, 28);
    return { g: x, exp: exp, tile: document.querySelector('li[data-technology="2"] .ogc-goal-add').textContent }; });
  // podsumowanie braków + transport (Celów nad listą)
  const sum = await p.evaluate(() => { window.__App.UI._renderStatsImpl(); const s = window.__App.GoalPlus.summary(); return { s: s, html: (document.querySelector('.ogc-gp-sum') || {}).textContent || '' }; });
  // Stocznia: +50 sztuk
  await p.goto(base + 'shipyard&cp=111'); await p.waitForTimeout(2200);
  await p.evaluate(() => document.querySelector('li[data-technology="219"] .ogc-goal-add').click()); await p.waitForTimeout(150);
  await p.evaluate(() => { document.querySelector('#ogc-goal-pop .ogc-gp-opt[data-n="50"]').click(); document.querySelector('#ogc-goal-pop .ogc-gp-add').click(); }); await p.waitForTimeout(400);
  const sh = await p.evaluate(() => { const gl = JSON.parse(localStorage.getItem('ogc_goals') || '[]'); return gl[gl.length - 1]; });
  // wypełnij wysyłkę
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(2200);
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(1200);
  const A2 = await p.evaluate(() => window.__App.GoalPlus.summary().find(x => x.p === '[1:100:5]'));   // po dodaniu Pioniera
  await Promise.all([p.waitForNavigation(), p.evaluate(() => document.querySelector('.ogc-gp-fill').click())]); await p.waitForTimeout(1500);
  const url = await p.evaluate(() => location.search), ships = await p.evaluate(() => document.querySelector('li[data-technology="203"] input').value);
  await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(1500);
  const res = await p.evaluate(() => ({ m: document.getElementById('metal').value, c: document.getElementById('crystal').value, d: document.getElementById('deuterium').value, sent: !!window.__sent }));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(t0.length === 3 && t0.every(x => /\+ cel/.test(x)), '„+ cel” na kafelkach Surowców ' + JSON.stringify(t0));
  t(g.g && g.g.lF === 25 && g.g.lT === 28 && g.g.planet === '[1:100:5]' && g.g.roi && g.g.roi.type === 'mine' && g.g.roi.to === 28 && g.g.m === Math.round(g.exp.m) && g.g.c === Math.round(g.exp.c) && g.tile === '✔ cel', 'cel 25→28 (3 poziomy) z kosztem jak w Celach, kafelek ✔ ' + JSON.stringify({ lF: g.g && g.g.lF, lT: g.g && g.g.lT, m: g.g && g.g.m, exp: g.exp }) + ' · ' + costTxt);
  const A = sum.s.find(x => x.p === '[1:100:5]');
  t(A && A.miss.m > 0 && A.tr && A.tr.from === '[2:200:8]' && A.tr.ships === Math.ceil((A.tr.amt.m + A.tr.amt.c + A.tr.amt.d) / 25000) && /brak:/.test(sum.html) && /Dowieź/.test(sum.html), 'braki planety i podpowiedź transportu z Bety ' + JSON.stringify(A && { miss: A.miss, tr: A.tr }));
  t(sh && /×50/.test(sh.name) && sh.m === 50 * 8000 && sh.c === 50 * 15000, 'Stocznia: cel Pionier ×50 ' + JSON.stringify(sh && { name: sh.name, m: sh.m, c: sh.c }));
  t(/component=fleetdispatch/.test(url) && /cp=222/.test(url) && /galaxy=1&system=100&position=5/.test(url) && /mission=3/.test(url), 'wysyłka otwarta na Becie z celem i misją Transport ' + url);
  t(+ships === A2.tr.ships && +res.m === A2.tr.amt.m && +res.c === A2.tr.amt.c && +res.d === A2.tr.amt.d && A2.tr.amt.d === 400000, 'wpisane: statki ' + ships + ', ładunek ' + JSON.stringify(res));
  t(!res.sent && !posts.length, 'skrypt niczego nie wysłał (Wyślij nie kliknięty, bez POST)');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
