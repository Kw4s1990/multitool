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
  t(await p.evaluate(() => (document.getElementById('ogc-env-badge') || {}).textContent === '💻 PC' && !document.documentElement.classList.contains('ogc-mobile')), 'na komputerze znaczek „💻 PC”');
  { const rows = await p.evaluate(async () => { const out = {}; for (const g of document.querySelectorAll('#ogc-tbg button')) { g.click(); await new Promise(r => setTimeout(r, 200)); const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar.ogc-tbg-on'), bs = Array.from(tb.children).filter(e => e.tagName === 'BUTTON' && e.offsetParent);
      out[g.getAttribute('data-g')] = { n: bs.length, rows: new Set(bs.map(e => { const r = e.getBoundingClientRect(); return Math.round((r.top + r.height / 2) / 12); })).size, cut: bs.filter(e => { const l = e.querySelector('.ogc-tab-lbl'); return l && l.scrollWidth > l.clientWidth + 1; }).map(e => e.textContent.trim()) }; }
      document.querySelector('#ogc-tbg button[data-g="teraz"]').click(); await new Promise(r => setTimeout(r, 200)); return out; });
    t(Object.values(rows).every(r => r.rows === 1 && !r.cut.length) && rows.narz.n >= 5, '[54.997] każda zakładka: przyciski w jednym rzędzie, podpisy nieucięte (Narzędzia 5 — Eksport przeniesiony do Opcji w 55.125) · ' + JSON.stringify(rows)); }
  t(s.tabs.join(',') === 'Teraz*,Rozwój,Flota,Narzędzia' && s.barBeforeTb, '4 zakładki nad przyciskami, domyślnie Teraz · ' + s.tabs.join(','));
  t(s.fleet && s.news && !s.amort && !s.expe && !s.trade && !s.set, 'Teraz: Floty + Wydarzenia, reszta schowana (Opcje tylko w Narzędziach) · ' + JSON.stringify(s));
  const sec = () => p.evaluate(() => { const d = el => !!(el && getComputedStyle(el).display !== 'none'); const tab = document.querySelector('#ogc-tbg button.cur');
    return { fleet: d(document.getElementById('ogc-fleet-header')), news: d(document.getElementById('ogc-event-badge')), stats: d(document.getElementById('ogc-stats-container')), hint: d(document.getElementById('ogc-tbg-hint')), bg: tab ? getComputedStyle(tab).backgroundColor : '' }; });
  await p.evaluate(() => { const c = document.getElementById('ogc-stats-container'); if (c) c.style.display = 'block'; window.__App.State.isStatsOpen = true; window.__App.TbGroups.apply(); });
  await p.waitForTimeout(300); let z = await sec();
  t(z.stats && !z.fleet && (await p.evaluate(() => document.querySelector('#ogc-tbg button.cur').getAttribute('data-g'))) === 'rozwoj', 'Stan rozwinięty przy zakładce Teraz → belka sama przechodzi na Rozwój (nic się nie chowa) · ' + JSON.stringify(z));
  await p.click('#ogc-tbg button[data-g="teraz"]'); await p.waitForTimeout(400); z = await sec();
  t(z.fleet && !z.stats && z.bg === 'rgb(19, 35, 58)', 'Teraz: w panelu Floty (i Wydarzenia), bez Imperium/Celów; wybrana zakładka podświetlona · ' + JSON.stringify(z));
  await p.click('#ogc-tbg button[data-g="rozwoj"]'); s = await vis();
  t(!s.fleet && s.amort && s.goal && !s.set, 'Rozwój: Zwrot, Cele, Stan, FŻ (bez Opcji) · ' + JSON.stringify(s));
  z = await sec(); t(!z.fleet && z.stats && !z.hint, 'Rozwój: w panelu Imperium surowce / Cele / FŻ, bez Flot · ' + JSON.stringify(z));
  await p.click('#ogc-amort-btn-tb'); await p.waitForTimeout(600);
  t(await p.evaluate(() => !!(window.__App.Features.Amort && window.__App.Features.Amort.isOpen())), 'przycisk w zakładce działa jak wcześniej (Zwrot się otwiera)');
  await p.click('#ogc-tbg button[data-g="flota"]'); await p.waitForTimeout(1300);
  t(await p.evaluate(() => document.querySelector('#ogc-tbg button[data-g="rozwoj"] i').className === 'open'), 'kropka na Rozwoju — Zwrot otwarty, choć widać Flotę');
  s = await vis(); t(s.expe && !s.amort && !s.set, 'Flota: Ekspedycje, Księżyc, Kolonie (bez Opcji)');
  z = await sec(); t(!z.fleet && !z.stats && z.hint && /Ekspe/.test(await p.evaluate(() => document.getElementById('ogc-tbg-hint').textContent)), 'Flota: pusty panel → podpowiedź z listą przycisków · ' + JSON.stringify(z));
  t(await p.evaluate(() => { const v = id => { const x = document.getElementById(id); return !!(x && getComputedStyle(x).display !== 'none'); }; return v('ogc-anom-btn-tb') && !v('ogc-moon-btn-tb') && !v('ogc-colo-btn-tb'); }), 'Flota: Ekspedycje + Anomalie (Księżyc i Kolonie w Narzędziach)');
  // jedna rzecz otwarta w zakładce: Ekspedycje → Anomalie zamyka Ekspedycje
  await p.click('#ogc-expe-btn-tb'); await p.waitForTimeout(500); const e1 = await p.evaluate(() => { const x = document.getElementById('ogc-expe-popup'); return !!(x && x.style.display !== 'none'); });
  await p.click('#ogc-anom-btn-tb'); await p.waitForTimeout(600);
  const e2 = await p.evaluate(() => ({ expe: (() => { const x = document.getElementById('ogc-expe-popup'); return !!(x && x.style.display !== 'none'); })(), anom: !!(window.__App.Features.Anom && window.__App.Features.Anom.isOpen()) }));
  t(e1 && !e2.expe && e2.anom, 'w zakładce otwarta jedna rzecz: otwarcie Anomalii zamyka Ekspedycje · ' + JSON.stringify([e1, e2]));
  await p.evaluate(() => document.getElementById('ogc-anom-btn-tb').click()); await p.waitForTimeout(300);
  await p.click('#ogc-tbg button[data-g="narz"]'); s = await vis(); t(s.trade && !s.expe && await p.evaluate(() => getComputedStyle(document.getElementById('ogc-moon-btn-tb')).display !== 'none'), 'Narzędzia: Handel, Księżyc, Kolonie, Start');
  t(s.set, '[55.002] ⚙ Opcje widoczne w Narzędziach');
  // Rozwój: Cele pokazuje tylko sekcję Cele, drugi klik zamyka; Stan → tylko Imperium; Zwrot zamyka sekcje
  await p.click('#ogc-tbg button[data-g="rozwoj"]'); await p.evaluate(() => { const c = document.getElementById('ogc-stats-container'); c.style.display = 'none'; window.__App.State.isStatsOpen = false; });
  const secs = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#ogc-stats-container .ogc-section-header[data-section]').forEach(h => { o[h.getAttribute('data-section')] = getComputedStyle(h.parentNode).display !== 'none' && getComputedStyle(h).display !== 'none'; }); o.open = getComputedStyle(document.getElementById('ogc-stats-container')).display !== 'none'; return o; });
  await p.evaluate(() => document.getElementById('ogc-goal-btn-tb').click()); await p.waitForTimeout(500); let q = await secs();
  t(q.open && q.cele && !q.imperium_surowce && !q.lf && await p.evaluate(() => !!document.querySelector('.ogc-section-header[data-section="cele"] .ogc-open-goalcfg')), 'Rozwój › Cele: tylko sekcja Cele (z przyciskiem „+ Cel”) · ' + JSON.stringify(q));
  await p.evaluate(() => document.getElementById('ogc-goal-btn-tb').click()); await p.waitForTimeout(400); q = await secs(); t(!q.open, 'Cele drugi raz → zamknięte · ' + JSON.stringify(q));
  await p.evaluate(() => document.getElementById('ogc-stats-btn-tb').click()); await p.waitForTimeout(500); q = await secs(); t(q.open && !q.cele, 'Stan: bez sekcji Cele (tylko Imperium surowce) · ' + JSON.stringify(q));
  if (!(await p.evaluate(() => window.__App.Features.Amort.isOpen()))) await p.evaluate(() => document.getElementById('ogc-amort-btn-tb').click()); await p.waitForTimeout(600); q = await secs();
  t(!q.open && await p.evaluate(() => window.__App.Features.Amort.isOpen()), 'Rozwój: otwarcie Zwrotu zamyka Stan (jedna rzecz naraz) · ' + JSON.stringify(q));
  await p.click('#ogc-tbg button[data-g="narz"]');
  await p.reload(); await p.waitForTimeout(4500); s = await vis();
  t(s.tabs.indexOf('Narzędzia*') >= 0, 'po przeładowaniu: zapamiętana zakładka');
  // [55.144] zwinięcie i rozwinięcie panelu nie zmienia zapamiętanej zakładki (wcześniej: skok na Rozwój/Imperium, gdy Stan był otwarty)
  await p.evaluate(() => { localStorage.setItem('ogc_tb_groups', 'true'); window.__App.TbGroups.apply(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const s = document.getElementById('ogc-stats-btn-tb'); if (s && !window.__App.State.isStatsOpen) s.click(); }); await p.waitForTimeout(600);
  await p.click('#ogc-tbg button[data-g="teraz"]'); await p.waitForTimeout(500);
  const rollClick = async () => { const h = await p.evaluate(() => { const r = window.__App.State.ui.header.getBoundingClientRect(); return { x: r.left + 12, y: r.top + r.height / 2 }; }); await p.mouse.click(h.x, h.y); await p.waitForTimeout(900); };
  const gr = () => p.evaluate(() => ({ g: localStorage.getItem('ogc_tb_group'), cur: document.getElementById('customOgamePanelFull').getAttribute('data-tbg-cur'), stats: !!window.__App.State.isStatsOpen, rolled: document.getElementById('customOgamePanelFull').classList.contains('ogc-rolled-up') }));
  const g0 = await gr(); await rollClick(); const g1 = await gr(); await rollClick(); const g2 = await gr();
  t(g0.cur === 'teraz' && g1.rolled && !g2.rolled && g2.cur === 'teraz' && g2.g === g0.g, 'zwiń i rozwiń panel: zakładka zostaje (Teraz), bez skoku na Rozwój · ' + JSON.stringify([g0, g1, g2]));
  await p.evaluate(() => { localStorage.setItem('ogc_tb_groups', 'false'); window.__App.TbGroups.apply(); }); s = await vis();
  t(!s.tabs.length && (await sec()).fleet && !(await p.evaluate(() => document.getElementById('customOgamePanelFull').hasAttribute('data-tbg-cur'))) && s.fleet && s.amort && s.expe && s.trade && s.set, 'wyłącznik w Opcjach: stara belka, wszystkie ikony widoczne · ' + JSON.stringify(s));
  t(await p.evaluate(() => !!document.getElementById('ogc-set-tb-groups')), 'w Opcjach jest przełącznik „Belka w grupach”');
  if (process.env.SHOT) { await p.evaluate(() => { localStorage.setItem('ogc_tb_groups', 'true'); localStorage.setItem('ogc_tb_group', 'rozwoj'); window.__App.TbGroups.apply(); }); await p.waitForTimeout(300);
    await p.locator('#customOgamePanelFull').screenshot({ path: process.env.SHOT, clip: undefined }); }
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  // [55.150] przeładowanie na zakładce Teraz: podpowiedź „wybierz przycisk powyżej” nie może się pojawić między przyciskami a kafelkami
  await ctx.addInitScript(() => { window.__hintSeen = 0; const chk = () => { const h = document.getElementById('ogc-tbg-hint'), pn = document.getElementById('customOgamePanelFull'); if (h && h.classList.contains('show') && pn && pn.getAttribute('data-tbg-cur') === 'teraz') window.__hintSeen++; };
    new MutationObserver(chk).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-tbg-cur'] }); setInterval(chk, 20); });
  await p.evaluate(() => { localStorage.removeItem('ogc_tb_groups'); localStorage.setItem('ogc_tb_group', 'teraz'); }); await p.reload(); await p.waitForTimeout(4500);
  const hs = await p.evaluate(() => ({ seen: window.__hintSeen, dash: !!document.getElementById('ogc-dash'), cur: document.getElementById('customOgamePanelFull').getAttribute('data-tbg-cur') }));
  t(hs.dash && hs.cur === 'teraz' && hs.seen === 0, 'Teraz po przeładowaniu: podpowiedź nie mignęła (' + JSON.stringify(hs) + ')');
  // okno startu: pulpit jeszcze nie istnieje (box usunięty), a belka się odświeża → podpowiedź nie może się pokazać (pulpit włączony)
  await p.evaluate(() => { localStorage.setItem('ogc_hide_fleet', 'true'); localStorage.setItem('ogc_events_hidden', 'true'); localStorage.setItem('ogc_hide_news', 'true'); }); await p.reload(); await p.waitForTimeout(4500);
  const hs2 = await p.evaluate(() => { const bx = document.getElementById('ogc-dash'); if (bx) bx.remove(); window.__App.TbGroups.apply(); const h = document.getElementById('ogc-tbg-hint'); return { show: !!(h && h.classList.contains('show')), vis: !!(h && h.offsetParent) }; });
  t(!hs2.show && !hs2.vis, 'Teraz, pulpit jeszcze nie zbudowany: podpowiedź ukryta (' + JSON.stringify(hs2) + ')');
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
