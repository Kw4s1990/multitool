// [55.089] „W budowie”: budowa budynku Centrum kontrolnego (strona Orion) trafia do ogc_in_production_v1 (punkty, poziom, czas), a po zakończeniu znika.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const box = busy => `<div id="productionboxbuildingcomponent" class="productionboxbuilding"><div class="content-box-s"><div class="header"><h3>Budynki</h3></div><div class="content">${busy
  ? '<table class="construction active"><tbody><tr><th>Linia do Recyklingu Metalu</th></tr><tr class="data"><td class="desc ausbau">Ulepsz do <span class="level">Poziom 20</span></td></tr><tr class="data"><td class="desc timer"><time class="countdown buildingCountdown">54min. 17sek.</time></td></tr></tbody></table>'
  : '<table class="construction"><tbody><tr><td>Brak budynków w kolejce budowy.</td></tr></tbody></table>'}</div></div></div>`;
let busy = true;
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="6:255:8"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="orion"><div id="left"><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=overview"><span class="textlabel">overview</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Baal</span><span class="planet-koords">[6:255:8]</span></a></div></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt">${box(busy)}</div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=orion&tab=controlcenter&cp=111'); await p.waitForTimeout(4500);
  const read = () => p.evaluate(() => { const it = (JSON.parse(localStorage.getItem('ogc_in_production_v1') || 'null') || {}).items || {}; return Object.keys(it).map(k => ({ k, n: it[k].name, to: it[k].toLevel, pts: it[k].points, fin: it[k].finishAt > Date.now() })); });
  const r1 = await read();
  t(r1.length === 1 && /orion\|4003$/.test(r1[0].k) && r1[0].to === 20 && r1[0].pts > 0 && r1[0].fin, 'Orion: budowa Linii do Recyklingu Metalu → poz. 20 wpisana do „W budowie” ' + JSON.stringify(r1));
  busy = false; await p.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await p.reload(); await p.waitForTimeout(4500);
  t((await read()).length === 0, 'po zakończeniu budowy (pudełko puste) wpis znika');
  busy = true; await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(4500);
  const r3 = await read(); t(r3.length === 1 && /orion\|4003$/.test(r3[0].k) && r3[0].to === 20, 'Podgląd planety też jest czytany (pudełko Budynki) ' + JSON.stringify(r3));
  console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
