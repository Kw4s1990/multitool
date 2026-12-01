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
  t(a && !a.pin && a.x && a.h === 26, 'Zwrot: bez pinezki, ✕ w jednym stylu · ' + JSON.stringify(a));
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(900);
  let c = await fr('#ogc-acct-popup'); t(c && !c.pin && c.x, 'Analiza konta: ta sama ramka (✕, bez 📌) · ' + JSON.stringify(c));
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(300);
  await go(); t(await p.evaluate(() => window.__App.Features.Amort.isOpen()), 'otwarty Zwrot wraca po przeładowaniu (jak Cele — zawsze)');
  await p.evaluate(() => document.querySelector('#ogc-amort .ogc-wf-x').click()); await p.waitForTimeout(400);
  t(!(await p.evaluate(() => window.__App.Features.Amort.isOpen())), '✕ dalej zamyka okno');
  await go(); t(!(await p.evaluate(() => window.__App.Features.Amort.isOpen())), 'zamknięty ✕ nie wraca po przeładowaniu');
  // [v54.996] bez migania: okno z zapamiętanym miejscem już w PIERWSZEJ klatce jest na swoim miejscu (nie na środku)
  await p.evaluate(() => { localStorage.setItem('ogc_win_settings', JSON.stringify({ l: '300px', t: '200px', open: false })); localStorage.setItem('ogc_win_acct', JSON.stringify({ l: '700px', t: '150px', open: false })); });
  await go();
  const f1 = await p.evaluate(() => new Promise(res => { document.getElementById('ogc-settings-btn').click(); requestAnimationFrame(() => { const r = document.getElementById('ogc-settings-popup').getBoundingClientRect(); res({ l: Math.round(r.left), t: Math.round(r.top) }); }); }));
  await p.evaluate(() => document.getElementById('ogc-settings-btn').click());
  const f2 = await p.evaluate(() => new Promise(res => { window.__App.UI.openAccountPopup(); requestAnimationFrame(() => { const r = document.getElementById('ogc-acct-popup').getBoundingClientRect(); res({ l: Math.round(r.left), t: Math.round(r.top) }); }); }));
  t(f1.l === 300 && f1.t === 200 && f2.l === 700 && f2.t === 150, 'bez migania: Opcje i Analiza konta od pierwszej klatki na zapamiętanym miejscu (nie na środku) · ' + JSON.stringify([f1, f2]));
  await p.evaluate(() => window.__App.UI.openAccountPopup());
  // [v54.996] przypięte okna z jednej zakładki (Księżyc + Kolonie w Narzędziach) i Strategie FŻ wracają po przeładowaniu — wszystkie
  await p.evaluate(() => { const W = window.__App.WinPin; ['moon', 'colo', 'strat'].forEach(k => W.W.find(w => w.k === k).open()); }); await p.waitForTimeout(1500);
  const o1 = await p.evaluate(() => ['ogc-moon-popup', 'ogc-colo-popup', 'ogc-strat-popup'].map(id => { const e = document.getElementById(id); return !!(e && getComputedStyle(e).display !== 'none'); }));
  await go(); await p.waitForTimeout(1500);
  const o2 = await p.evaluate(() => ['ogc-moon-popup', 'ogc-colo-popup', 'ogc-strat-popup'].map(id => { const e = document.getElementById(id); return !!(e && getComputedStyle(e).display !== 'none'); }));
  t(o1.every(Boolean) && o2.every(Boolean), 'otwarte Księżyc, Kolonie i Strategie FŻ wracają po przeładowaniu (wszystkie trzy) · ' + JSON.stringify([o1, o2]));
  if (process.env.SHOT) { await p.evaluate(() => window.__App.Features.Amort.open()); await p.waitForTimeout(900); await p.locator('#ogc-amort .am-head').screenshot({ path: process.env.SHOT }); }
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
