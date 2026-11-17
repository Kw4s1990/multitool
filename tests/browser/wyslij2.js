// v54.913: dwa przyciski w „Dowieź” — Wyślij braki | Wyślij całość, zawsze oba. (bazowo: v54.901 klikalne „surowce są” / „Cel osiągnięty!” / wiersze podsumowania Celów → budynek na planecie celu albo wypełnienie wysyłki.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (comp, cp) => {
  const coords = cp === '222' ? '2:200:8' : '1:100:5';
  const tiles = comp === 'supplies' ? '<ul id="producers">' + [[1, 30], [2, 25], [3, 22]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:80px; margin:4px; background:#246"><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>'
    : comp === 'shipyard' ? '<ul id="technologies"><li class="technology" data-technology="219" style="display:inline-block; position:relative; width:80px; height:80px; background:#246"><span class="amount" data-value="380">380</span></li></ul>'
    : comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" class="amount" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\'; return false">Dalej</a><a id="sendFleet" href="#" onclick="window.__sent = true; return false">Wyślij</a>' : '';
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
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  const need = await p.evaluate(() => { const P = window.__App.Features.Passive, x = P.ipCostLevels('c_mine', 25, 30); localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'K', preset: 'c_mine', lF: 25, lT: 30, m: Math.round(x.m), c: Math.round(x.c), d: 0, planet: '[1:100:5]', roi: { type: 'mine', id: 2, p: '', to: 30 } }])); return { m: Math.round(x.m), c: Math.round(x.c) }; });
  const open = async () => { await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(900); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(200); };
  await open();
  const btns = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-tr .ogc-gp-fill')).map(b => b.textContent.trim())), old = await p.evaluate(() => /Wyślij surowce/.test(document.body.textContent));
  t(btns.join('|') === '📦 Wyślij braki|📦 Wyślij całość' && !old, 'dwa przyciski: ' + btns.join(' | '));
  const go = async (txt) => { await Promise.all([p.waitForNavigation(), p.evaluate((txt) => Array.from(document.querySelectorAll('.ogc-gp-tr .ogc-gp-fill')).find(b => b.textContent.indexOf(txt) >= 0).click(), txt)]); await p.waitForTimeout(1500);
    await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(1200); return p.evaluate(() => ({ m: +document.getElementById('metal').value, c: +document.getElementById('crystal').value })); };
  const br = await go('braki');
  t(br.m === need.m - 1e6 && br.c === need.c - 1e6, 'Wyślij braki: koszt − surowce planety (M ' + br.m + ', K ' + br.c + ')');
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500); await open();
  const al = await go('całość');
  t(al.m === need.m && al.c === need.c, 'Wyślij całość: pełny koszt celów (M ' + al.m + ', K ' + al.c + ')');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
