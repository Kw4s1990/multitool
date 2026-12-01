// v54.859: kwadracik stanu na belce zamiast migania — brak animacji bez końca na stronie, kwadracik zmienia kolor wg stanu.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const page = (comp, cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="${comp}"><div id="left"><ul id="menuTable">${['overview', 'resources', 'research', 'shipyard', 'fleetdispatch', 'galaxy', 'empire'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>${comp}</h2></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('overview', '111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script)(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(5000);
  const st = () => p.evaluate(() => { const q = document.getElementById('ogc-state-sq'); return q ? (q.className || 'spokój') + ' — ' + q.title : 'BRAK'; });
  const s0 = await st();
  // stan „pilne”: wstawiamy wiersz z klasą jak gorące wydarzenie; „handel gotowy”: element ogc-trade-ready; potem sprzątamy
  await p.evaluate(() => { const d = document.createElement('div'); d.className = 'ogc-trade-ready'; d.id = 'tst-tr'; document.getElementById('customOgamePanelFull').appendChild(d); }); await p.waitForTimeout(2600); const s1 = await st();
  await p.evaluate(() => { const d = document.createElement('div'); d.className = 'ogc-evt-item ogc-hot'; d.id = 'tst-hot'; document.getElementById('customOgamePanelFull').appendChild(d); }); await p.waitForTimeout(2600); const s2 = await st();
  await p.evaluate(() => { ['tst-tr', 'tst-hot'].forEach(id => document.getElementById(id).remove()); }); await p.waitForTimeout(4500); /* kwadracik: co ≥2 s + takt silnika — 2,6 s bywało za mało */ const s3 = await st();
  // [v54.985] wroga flota w drodze (z zapisanych lotów) → alarm; po jej dolocie spokój
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('ogame_live_flights_v35') || '[]'); L.push({ uid: 'tst-h', themeKey: 'hostile', arrival: Math.floor(Date.now() / 1000) + 600, missionType: '1' }); localStorage.setItem('ogame_live_flights_v35', JSON.stringify(L)); }); await p.waitForTimeout(2600); const s4 = await st();
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('ogame_live_flights_v35') || '[]').filter(f => f.uid !== 'tst-h'); localStorage.setItem('ogame_live_flights_v35', JSON.stringify(L)); }); await p.waitForTimeout(2600);
  // animacje bez końca: z gorącymi wierszami, checklistą i paczką w sklepie nie może być żadnej (poza przesuwem tytułu po najechaniu)
  await p.evaluate(() => { const box = document.getElementById('customOgamePanelFull'); ['ogc-danger-row', 'ogc-evt-end', 'ogc-trade-ready', 'ogc-dt-hint', 'ogc-checklist-alert'].forEach(c => { const d = document.createElement('div'); d.className = c; d.textContent = c; box.appendChild(d); }); });
  await p.waitForTimeout(500);
  const inf = await p.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity).map(a => (a.animationName || '?') + '@' + ((a.effect.target && a.effect.target.className) || '')).slice(0, 5));
  console.log('stan na starcie:', s0); console.log('handel gotowy:', s1); console.log('gorące wydarzenie:', s2); console.log('po sprzątnięciu:', s3); console.log('wroga flota:', s4);
  console.log('animacje bez końca:', inf.length ? inf.join(' | ') : 'brak'); console.log('błędy:', JSON.stringify(errs.slice(0, 3)));
  const ok = s0 !== 'BRAK' && (/^warn/.test(s0) ? /^warn/.test(s1) : /^ok/.test(s1)) && /^alert/.test(s2) && !/^alert/.test(s3) && /^alert/.test(s4) && /wroga flota/.test(s4) && !inf.length && !errs.length;
  console.log(ok ? 'OK' : '✖ kwadracik stanu / animacje'); await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
