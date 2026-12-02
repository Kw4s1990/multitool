// [55.192] Mini-statystyki dnia w lewym menu: w miejscu kafelka OGLight, jego kafelek ukryty, dane z dzisiejszych ekspedycji.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="112"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="moon"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="left"><div id="links"><div class="ogl_miniStats"><h3>stary</h3></div></div><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=overview"><span class="textlabel">p</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  let hits = 0;
  await ctx.route('**/*', r => { const u = r.request().url(); if (/component=jumpgate/.test(u)) { hits++; return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ hasJumpGate: true, jumpgateAvailable: false, timestampCooldown: 1500 }) }); } return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const A = window.__App; A.Storage.set('ogc_expe_history', { a1: { ts: Math.floor(Date.now() / 1000) - 5, m: 2500000, c: 1200000, d: 300000, dm: 1500, result: 'res' }, a2: { ts: Math.floor(Date.now() / 1000) - 3600 * 48, m: 9e9, c: 0, d: 0, dm: 0, result: 'res' } }); A.MiniStats.render(); });
  await p.evaluate(() => { const ts = Math.floor(Date.now() / 1000) - 10; const mk = (id, n) => '<div class="msg" data-msg-id="' + id + '"><span class="rawMessageData" data-raw-messagetype="61" data-raw-timestamp="' + ts + '" data-raw-discoverytype="artifacts" data-raw-artifactsfound="' + n + '"></span></div>'; const h = document.createElement('div'); h.className = 'messagesHolder'; h.innerHTML = mk('9001', 7) + mk('9002', 5) + mk('9001', 7); document.body.appendChild(h); window.__App.Features.Passive.tallyArtifacts(); window.__App.Features.Passive.tallyArtifacts(); window.__App.MiniStats.render(); });
  t(await p.evaluate(() => /12/.test(document.querySelector('#ogc-mini .t.s').textContent) && Object.keys(JSON.parse(localStorage.getItem('ogc_expe_art') || '{}')).length === 2), 'artefakty z raportów formy życia: 7 + 5 = 12, bez dubli');
  const r = await p.evaluate(() => { const e = document.getElementById('ogc-mini'), og = document.querySelector('.ogl_miniStats'); return { has: !!e, tiles: e ? e.querySelectorAll('.t').length : 0, txt: e ? e.textContent : '', before: !!(e && e.nextElementSibling === og), ogHidden: og ? getComputedStyle(og).display : '', inLinks: !!(e && e.parentElement.id === 'links'), w: e ? Math.round(e.getBoundingClientRect().width) : 0, h: e ? Math.round(e.getBoundingClientRect().height) : 0 }; });
  t(r.has && r.tiles === 6 && r.inLinks, 'kafelek w #links, 6 pól');
  t(r.before && r.ogHidden === 'none', 'stoi w miejscu kafelka OGLight, jego kafelek ukryty');
  t(/2\.5M/.test(r.txt) && /1\.2M/.test(r.txt) && /300\.0k/.test(r.txt) && !/9\.0G/.test(r.txt), 'dane z dzisiejszych ekspedycji (bez wczorajszych) ' + r.txt);
  t(r.w === 164 && r.h > 100 && r.h < 140, 'rozmiar jak OGLight ' + r.w + 'x' + r.h);
  await p.evaluate(() => { window.__tab = ''; window.__App.Keys.expeTab = t => { window.__tab = t; }; document.getElementById('ogc-mini').click(); });
  t(await p.evaluate(() => window.__tab) === 'overview', 'klik w kafelek otwiera wyniki ekspedycji (Przegląd)');
  await p.evaluate(() => { localStorage.setItem('ogc_mini_on', '0'); window.__App.MiniStats.render(); });
  t(await p.evaluate(() => !document.getElementById('ogc-mini') && getComputedStyle(document.querySelector('.ogl_miniStats')).display !== 'none'), 'wyłączenie przywraca kafelek OGLight');
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();
