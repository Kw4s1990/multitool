// v54.991: wspólna ramka okien — 📌 przypnij i ✕ zamknij w jednym miejscu i stylu; nieprzypięte okno nie wraca po przeładowaniu.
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
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const go = async () => { await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(5000); };
  await go();
  const fr = (sel) => p.evaluate((sel) => { const el = document.querySelector(sel); if (!el) return null; const pin = el.querySelector('.ogc-wf-pin'), x = el.querySelector('.ogc-wf-x');
    return { pin: !!pin, on: !!(pin && pin.classList.contains('ogc-wf-on')), x: !!x, order: !!(pin && x && pin.nextElementSibling === x), h: x ? Math.round(x.getBoundingClientRect().height) : 0, ph: pin ? Math.round(pin.getBoundingClientRect().height) : 0 }; }, sel);
  await p.evaluate(() => window.__App.Features.Amort.open()); await p.waitForTimeout(900);
  let a = await fr('#ogc-amort');
  t(a && a.pin && a.on && a.x && a.order && a.h === 26 && a.ph === 26, 'Zwrot: 📌 (przypięte) tuż przed ✕, oba w jednym rozmiarze · ' + JSON.stringify(a));
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(900);
  let c = await fr('#ogc-acct-popup'); t(c && c.pin && c.x && c.order, 'Analiza konta: ta sama ramka (📌 ✕) · ' + JSON.stringify(c));
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#ogc-amort .ogc-wf-pin').click()); await p.waitForTimeout(300); a = await fr('#ogc-amort');
  t(a && !a.on && (await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_win_amort') || '{}').pin)) === false, 'klik 📌 → odpięte (zapisane) · ' + JSON.stringify(a));
  await go(); t(!(await p.evaluate(() => window.__App.Features.Amort.isOpen())), 'nieprzypięty Zwrot nie otwiera się sam po przeładowaniu');
  await p.evaluate(() => window.__App.Features.Amort.open()); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelector('#ogc-amort .ogc-wf-pin').click()); await p.waitForTimeout(300);
  await go(); t(await p.evaluate(() => window.__App.Features.Amort.isOpen()), 'przypięty i otwarty Zwrot wraca po przeładowaniu (jak dotąd)');
  await p.evaluate(() => document.querySelector('#ogc-amort .ogc-wf-x').click()); await p.waitForTimeout(400);
  t(!(await p.evaluate(() => window.__App.Features.Amort.isOpen())), '✕ dalej zamyka okno');
  if (process.env.SHOT) { await p.evaluate(() => window.__App.Features.Amort.open()); await p.waitForTimeout(900); await p.locator('#ogc-amort .am-head').screenshot({ path: process.env.SHOT }); }
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
