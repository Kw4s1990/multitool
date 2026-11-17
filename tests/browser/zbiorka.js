// v54.898: zbiórka surowców — cel wybierany nad listą planet MT, „zbierz stąd”, statki + ładunek, „po kolei” po Twoim Wyślij; nic nie wysyła samo.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const CO = { 111: '1:100:5', 222: '1:200:7', 333: '2:50:8', 112: '1:100:5' };
const sp = (id, nm, moon) => '<div class="smallplanet' + '" id="planet-' + id + '"><a class="planetlink" href="index.php?page=ingame&component=overview&cp=' + id + '"><img class="planetPic" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><span class="planet-name">' + nm + '</span><span class="planet-koords">[' + CO[id] + ']</span></a>' + (moon ? '<a class="moonlink" href="index.php?page=ingame&component=overview&cp=' + moon + '"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>' : '') + '</div>';
const page = (cp, fleet) => '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="' + CO[cp] + '"><meta name="ogame-planet-type" content="' + (cp === '112' ? 'moon' : 'planet') + '"></head><body style="background:#0d1117;color:#ccc">'
  + '<span id="resources_metal" data-raw="5000000"></span><span id="resources_crystal" data-raw="2000000"></span><span id="resources_deuterium" data-raw="1000000"></span>'
  + '<div id="rechts" style="position:absolute;left:700px;top:10px"><div id="planetbarcomponent"><div id="planetList">' + sp(111, 'Alfa', 112) + sp(222, 'Beta', 0) + sp(333, 'Gamma', 0) + '</div></div></div>'
  + (fleet ? '<script>var shipsOnPlanet = [{"id":203,"number":300,"cargoCapacity":50000}];</script><div id="fleetdispatchcomponent"><div id="fleet1" style="width:640px"><ul><li data-technology="203"><span class="amount" data-value="300">300</span><input type="text" value=""></li><li data-technology="202"><span class="amount" data-value="0">0</span><input type="text"></li></ul><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\';return false">Dalej</a></div>'
    + '<div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"><a id="sendFleet" href="#" onclick="window.__sent=1;return false">Wyślij</a></div></div>' : '')
  + '</body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1000, height: 600 }, deviceScaleFactor: shot ? 2 : 1 }); const urls = [];
  await ctx.route('**/*', r => { if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); const u = r.request().url(); urls.push(u);
    const cp = (/cp=(\d+)/.exec(u) || [])[1] || '111'; return r.fulfill({ contentType: 'text/html', body: page(cp, /fleetdispatch/.test(u)) }); });
  await ctx.addInitScript((script) => { localStorage.setItem('ogc_planet_style_mt', 'true'); window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(1800);
  const h0 = await p.evaluate(() => (document.querySelector('#ogc-planets .zb') || {}).textContent);
  t(/Zbiórka: wybierz cel/.test(h0), 'nad listą: 🎯 Zbiórka: wybierz cel');
  urls.length = 0;
  await p.evaluate(() => document.querySelector('#ogc-planets [data-zb="pick"]').click()); await p.waitForTimeout(100);
  await p.evaluate(() => document.querySelector('#ogc-planets .row[data-co="[2:50:8]"] a.pl').click()); await p.waitForTimeout(300);
  const tg = await p.evaluate(() => ({ c: JSON.parse(localStorage.getItem('ogc_collect') || '{}'), mark: !!document.querySelector('#ogc-planets .row[data-co="[2:50:8]"] a.pl.zbT'), h: document.querySelector('#ogc-planets .zb').textContent }));
  t(tg.c.target && tg.c.target.id === '333' && !tg.c.target.moon && tg.mark && /Gamma \[2:50:8\]/.test(tg.h) && !urls.length, 'wybór celu klikiem planety (bez przejścia na nią): Gamma [2:50:8], podświetlona · ' + tg.h);
  await p.evaluate(() => document.querySelector('#ogc-planets [data-zb="next"]').click());
  urls.length = 0; await p.evaluate(() => document.querySelector('#ogc-planets [data-zb="here"]').click()); await p.waitForTimeout(2500);
  const nav = urls.find(u => /fleetdispatch/.test(u)) || '';
  t(/cp=111&galaxy=2&system=50&position=8&type=1&mission=3/.test(nav), 'zbierz stąd → Flota z celem, Transport · ' + nav.replace(/^.*\?/, ''));
  const f1 = await p.evaluate(() => ({ dt: document.querySelector('li[data-technology="203"] input').value, msg: (document.querySelector('#ogc-fp') || {}).textContent || '' }));
  t(f1.dt === '160' && /Zbiórka → Gamma/.test(f1.msg), 'wpisane 160 DT (8M / 50k) · ' + f1.dt);
  if (shot) { const el = await p.$('#ogc-fp'); await el.screenshot({ path: shot }); }
  await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(900);
  const cg = await p.evaluate(() => [document.getElementById('metal').value, document.getElementById('crystal').value, document.getElementById('deuterium').value, !!window.__sent]);
  t(cg[0] === '5000000' && cg[1] === '2000000' && cg[2] === '1000000' && !cg[3], 'ładunek wpisany, nic nie wysłane · ' + cg.join(','));
  urls.length = 0; await p.evaluate(() => document.getElementById('sendFleet').click()); await p.reload(); await p.waitForTimeout(4000);
  const seq = urls.map(u => (/cp=(\d+)/.exec(u) || [])[1] + (/mission=3/.test(u) ? '+m3' : '')).join(' → ');
  const f2 = await p.evaluate(() => document.querySelector('li[data-technology="203"] input').value);
  t(/222\+m3/.test(seq) && f2 === '160', 'po Twoim Wyślij: następna planeta 222 z celem i wpisanymi statkami · ' + seq);
  // cel na księżycu
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=222'); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('#ogc-planets [data-zb="pick"]').click(); }); await p.waitForTimeout(100);
  await p.evaluate(() => document.querySelector('#ogc-planets .row[data-co="[1:100:5]"] a.mn').click()); await p.waitForTimeout(200);
  const mt = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('ogc_collect')); return c.target; });
  urls.length = 0; await p.evaluate(() => document.querySelector('#ogc-planets [data-zb="here"]').click()); await p.waitForTimeout(1500);
  t(mt.moon && mt.id === '112' && urls.some(u => /cp=222&galaxy=1&system=100&position=5&type=3&mission=3/.test(u)), 'cel na księżycu → type=3 · ' + JSON.stringify(mt));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
