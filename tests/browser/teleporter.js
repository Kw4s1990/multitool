// [55.185] Teleporter: odliczanie do ponownego użycia (z odpowiedzi component=jumpgate) zapisane dla księżyca i pokazane znaczkiem ⏳.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="112"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="moon"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="left"><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=overview"><span class="textlabel">p</span></a></li></ul></div>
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
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview'); await p.waitForTimeout(4000);
  const st = await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('ogc_gate_cd') || '{}'), k = '[1:100:5]m'; return { has: !!o[k], left: window.__App.Gate.left(k), badge: window.__App.Gate.badge(k) }; });
  t(hits >= 1, 'odczyt component=jumpgate na stronie księżyca (' + hits + ')');
  t(st.has && st.left > 1400000 && st.left <= 1500000, 'zapisany koniec odpoczynku ≈ 25 min ' + st.left);
  t(/ogc-gt/.test(st.badge) && /⏳2[45]:\d\d/.test(st.badge), 'znaczek ⏳ z odliczaniem ' + st.badge);
  t(await p.evaluate(() => window.__App.Gate.left('[9:9:9]m') === 0 && window.__App.Gate.badge('[9:9:9]m') === ''), 'brak odliczania = brak znaczka');
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();
