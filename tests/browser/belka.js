// v54.987: belka w grupach — 4 zakładki (Teraz / Rozwój / Flota / Narzędzia), te same przyciski, wyłącznik w Opcjach.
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
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(4500);
  const vis = () => p.evaluate(() => { const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); const v = id => { const x = document.getElementById(id); return !!(x && getComputedStyle(x).display !== 'none'); };
    return { tabs: Array.from(document.querySelectorAll('#ogc-tbg button')).map(x => x.textContent.trim() + (x.classList.contains('cur') ? '*' : '')), barBeforeTb: !!(tb && tb.previousElementSibling && tb.previousElementSibling.id === 'ogc-tbg'),
      fleet: v('ogc-fleet-toolbar-btn'), news: v('ogc-news-toolbar-btn'), amort: v('ogc-amort-btn-tb'), goal: v('ogc-goal-btn-tb'), expe: v('ogc-expe-btn-tb'), trade: v('ogc-trade-btn-tb'), set: v('ogc-settings-btn'), n: tb ? tb.querySelectorAll(':scope > button').length : 0 }; });
  let s = await vis();
  t(s.tabs.join(',') === 'Teraz*,Rozwój,Flota,Narzędzia' && s.barBeforeTb, '4 zakładki nad przyciskami, domyślnie Teraz · ' + s.tabs.join(','));
  t(s.fleet && s.news && !s.amort && !s.expe && !s.trade && s.set, 'Teraz: Floty + Wydarzenia (+ Opcje zawsze), reszta schowana · ' + JSON.stringify(s));
  const sec = () => p.evaluate(() => { const d = el => !!(el && getComputedStyle(el).display !== 'none'); const tab = document.querySelector('#ogc-tbg button.cur');
    return { fleet: d(document.getElementById('ogc-fleet-header')), news: d(document.getElementById('ogc-event-badge')), stats: d(document.getElementById('ogc-stats-container')), hint: d(document.getElementById('ogc-tbg-hint')), bg: tab ? getComputedStyle(tab).backgroundColor : '' }; });
  await p.evaluate(() => { const c = document.getElementById('ogc-stats-container'); if (c) c.style.display = 'block'; window.__App.State.isStatsOpen = true; window.__App.TbGroups.apply(); });
  await p.waitForTimeout(300); let z = await sec();
  t(z.stats && !z.fleet && (await p.evaluate(() => document.querySelector('#ogc-tbg button.cur').getAttribute('data-g'))) === 'rozwoj', 'Stan rozwinięty przy zakładce Teraz → belka sama przechodzi na Rozwój (nic się nie chowa) · ' + JSON.stringify(z));
  await p.click('#ogc-tbg button[data-g="teraz"]'); await p.waitForTimeout(400); z = await sec();
  t(z.fleet && !z.stats && z.bg === 'rgb(19, 35, 58)', 'Teraz: w panelu Floty (i Wydarzenia), bez Imperium/Celów; wybrana zakładka podświetlona · ' + JSON.stringify(z));
  await p.click('#ogc-tbg button[data-g="rozwoj"]'); s = await vis();
  t(!s.fleet && s.amort && s.goal && s.set, 'Rozwój: Zwrot, Cele, Stan, FŻ · ' + JSON.stringify(s));
  z = await sec(); t(!z.fleet && z.stats && !z.hint, 'Rozwój: w panelu Imperium surowce / Cele / FŻ, bez Flot · ' + JSON.stringify(z));
  await p.click('#ogc-amort-btn-tb'); await p.waitForTimeout(600);
  t(await p.evaluate(() => !!(window.__App.Features.Amort && window.__App.Features.Amort.isOpen())), 'przycisk w zakładce działa jak wcześniej (Zwrot się otwiera)');
  await p.click('#ogc-tbg button[data-g="flota"]'); await p.waitForTimeout(1300);
  t(await p.evaluate(() => document.querySelector('#ogc-tbg button[data-g="rozwoj"] i').className === 'open'), 'kropka na Rozwoju — Zwrot otwarty, choć widać Flotę');
  s = await vis(); t(s.expe && !s.amort, 'Flota: Ekspedycje, Księżyc, Kolonie');
  z = await sec(); t(!z.fleet && !z.stats && z.hint && /Ekspe/.test(await p.evaluate(() => document.getElementById('ogc-tbg-hint').textContent)), 'Flota: pusty panel → podpowiedź z listą przycisków · ' + JSON.stringify(z));
  await p.click('#ogc-tbg button[data-g="narz"]'); s = await vis(); t(s.trade && !s.expe, 'Narzędzia: Handel, Anomalie, Start');
  await p.reload(); await p.waitForTimeout(4500); s = await vis();
  t(s.tabs.indexOf('Narzędzia*') >= 0, 'po przeładowaniu: zapamiętana zakładka');
  await p.evaluate(() => { localStorage.setItem('ogc_tb_groups', 'false'); window.__App.TbGroups.apply(); }); s = await vis();
  t(!s.tabs.length && (await sec()).fleet && !(await p.evaluate(() => document.getElementById('customOgamePanelFull').hasAttribute('data-tbg-cur'))) && s.fleet && s.amort && s.expe && s.trade && s.set, 'wyłącznik w Opcjach: stara belka, wszystkie ikony widoczne · ' + JSON.stringify(s));
  t(await p.evaluate(() => !!document.getElementById('ogc-set-tb-groups')), 'w Opcjach jest przełącznik „Belka w grupach”');
  if (process.env.SHOT) { await p.evaluate(() => { localStorage.setItem('ogc_tb_groups', 'true'); localStorage.setItem('ogc_tb_group', 'rozwoj'); window.__App.TbGroups.apply(); }); await p.waitForTimeout(300);
    await p.locator('#customOgamePanelFull').screenshot({ path: process.env.SHOT, clip: undefined }); }
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
