// v54.992: telefon (iPhone 12, dotyk) — zakładki, kafelki, ramka okien, przeciąganie okna palcem, zwijanie panelu stuknięciem.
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
  const { devices } = require('playwright'); const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 12'] });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('overview', '111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); const cdp = await ctx.newCDPSession(p);
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(5000);
  t(await p.evaluate(() => matchMedia('(pointer: coarse)').matches), 'emulacja telefonu: ekran dotykowy');
  t(await p.evaluate(() => (document.getElementById('ogc-env-badge') || {}).textContent === '📱 Telefon' && document.documentElement.classList.contains('ogc-mobile')), 'w nagłówku znaczek „📱 Telefon” (rozpoznanie jak w Cache Helperze)');
  const h = await p.evaluate(() => Math.round(document.querySelector('#ogc-tbg button').getBoundingClientRect().height)); t(h >= 42, 'zakładki większe pod palec (' + h + ' px)');
  await p.tap('#ogc-tbg button[data-g="rozwoj"]'); await p.waitForTimeout(300);
  t(await p.evaluate(() => document.querySelector('#ogc-tbg button.cur').getAttribute('data-g')) === 'rozwoj', 'stuknięcie w zakładkę Rozwój przełącza');
  await p.tap('#ogc-tbg button[data-g="teraz"]'); await p.waitForTimeout(300);
  await p.tap('#ogc-dash .tile[data-dk="zwrot"]'); await p.waitForTimeout(900);
  t(await p.evaluate(() => window.__App.Features.Amort.isOpen()), 'stuknięcie w kafelek Zwrot otwiera Zwrot');
  const wb = await p.evaluate(() => Math.round(document.querySelector('#ogc-amort .ogc-wf-x').getBoundingClientRect().height)); t(wb >= 38, '📌 / ✕ większe pod palec (' + wb + ' px)');
  await p.tap('#ogc-amort .ogc-wf-pin'); await p.waitForTimeout(300);
  t((await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_win_amort') || '{}').pin)) === false, 'stuknięcie w 📌 odpina okno');
  await p.tap('#ogc-amort .ogc-wf-pin'); await p.tap('#ogc-amort .ogc-wf-x'); await p.waitForTimeout(400);
  t(!(await p.evaluate(() => window.__App.Features.Amort.isOpen())), 'stuknięcie w ✕ zamyka okno');
  // przeciąganie okna palcem (Analiza konta)
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(900);
  const r0 = await p.evaluate(() => { const r = document.getElementById('ogc-acct-header').getBoundingClientRect(); const w = document.getElementById('ogc-acct-popup').getBoundingClientRect(); return { x: r.left + 40, y: r.top + 10, l: w.left, t: w.top }; });
  const tp = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await tp('touchStart', r0.x, r0.y); for (let i = 1; i <= 6; i++) await tp('touchMove', r0.x - i * 20, r0.y + i * 25); await tp('touchEnd'); await p.waitForTimeout(400);
  const r1 = await p.evaluate(() => { const w = document.getElementById('ogc-acct-popup').getBoundingClientRect(); return { l: w.left, t: w.top, saved: JSON.parse(localStorage.getItem('ogc_win_acct') || '{}') }; });
  t(Math.abs(r1.l - (r0.l - 120)) < 3 && Math.abs(r1.t - (r0.t + 150)) < 3 && /px$/.test(r1.saved.l || ''), 'okno przesuwane palcem (o −120 / +150 px) i pozycja zapamiętana · ' + JSON.stringify([r0, r1]));
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(300);
  // zwijanie panelu stuknięciem w nagłówek i rozwijanie
  const hd = await p.evaluate(() => { const r = document.getElementById('customOgamePanelFull').firstElementChild.getBoundingClientRect(); return { x: r.left + 50, y: r.top + r.height / 2 }; });
  await p.touchscreen.tap(hd.x, hd.y); await p.waitForTimeout(500); const ro = await p.evaluate(() => document.getElementById('customOgamePanelFull').classList.contains('ogc-rolled-up'));
  await p.touchscreen.tap(hd.x, hd.y); await p.waitForTimeout(500); const ro2 = await p.evaluate(() => document.getElementById('customOgamePanelFull').classList.contains('ogc-rolled-up'));
  t(ro && !ro2, 'stuknięcie w nagłówek zwija panel, drugie rozwija · ' + JSON.stringify([ro, ro2]));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
