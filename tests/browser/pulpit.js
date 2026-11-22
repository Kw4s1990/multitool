// v54.989: pulpit z kafelkami w zakładce Teraz — skróty na żywo, klik = to samo co przycisk, Układ, alarm wrogiej floty, wyłącznik.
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
    if (!sessionStorage.getItem('seed')) { sessionStorage.setItem('seed', '1'); const now = Math.floor(Date.now() / 1000);
      localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 'a', arrival: now + 214, missionType: '3', missionName: 'Transport', isReturn: true, dest: 'Alfa [1:100:5]', themeKey: 'friendly', isOwn: true, res: { m: 1e9, c: 0, d: 0 } },
        { uid: 'b', arrival: now + 1861, missionType: '15', missionName: 'Ekspedycja', dest: '[1:100:16]', themeKey: 'friendly', isOwn: true }, { uid: 'c', arrival: now + 1400, missionName: 'Atak', dest: 'Beta [2:200:8]', themeKey: 'hostile', res: { m: 9e8, c: 0, d: 0 } }]));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 2e9, c: 3e8, d: 5e8, ts: Date.now(), cap: { m: 2e9, c: 1e9, d: 1e9 } } }));
      localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' })); localStorage.setItem('ogc_events_hidden', 'true');
      const ms = Date.now(); localStorage.setItem('ogc_forum_events', JSON.stringify({ all: [{ title: 'Relokacje', startTs: ms - 864e5, endTs: ms + 20 * 36e5 + 6e4 }, { title: 'Sklep z artefaktami', startTs: ms - 864e5, endTs: ms + 5 * 864e5 }, { title: 'Wyprzedaż', startTs: ms + 864e5, endTs: ms + 3 * 864e5 }] }));
      localStorage.setItem('ogc_points_log', JSON.stringify([{ ts: Date.now() - 864e5, total: 97e6, rTot: 214 }, { ts: Date.now(), total: 98.8e6, rTot: 212 }])); }
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(5000);
  const st = () => p.evaluate(() => { const d = document.getElementById('ogc-dash'); if (!d) return null; const T = {}; d.querySelectorAll('.tile').forEach(x => { T[x.getAttribute('data-dk')] = x.querySelector('.v').textContent + ' | ' + x.querySelector('.s').textContent; });
    return { vis: getComputedStyle(d).display !== 'none', T, alert: (d.querySelector('.alert') || {}).textContent || '', afterTb: !!(d.previousElementSibling && /ogc-toolbar|ogc-tbg-hint/.test(d.previousElementSibling.className + ' ' + d.previousElementSibling.id)) }; });
  let s = await st();
  t(s && s.vis && s.afterTb && Object.keys(s.T).length === 8 && s.T.budowa, 'pulpit w zakładce Teraz, pod przyciskami, 8 kafelków (z W budowie) · ' + JSON.stringify(s && Object.keys(s.T)));
  t(/^3:[0-3]\d \| 2 w locie · Transport \(powrót\) → Alfa/.test(s.T.floty || ''), 'Floty: odliczanie do najbliższego lotu, liczba w locie (bez wrogich) · ' + s.T.floty);
  t(/Wroga flota → Beta \[2:200:8\].*za 2\d:\d\d/.test(s.alert), 'wroga flota: czerwony pasek nad kafelkami · ' + s.alert);
  t(/^4,95 mld MSU \| M 3,0 mld · K 300,0 mln · D 500,0 mln · w locie 1,0 mld MSU · pełne magazyny: 1/.test(s.T.imperium || ''), 'Imperium: MSU wg kursu 3:2:1 (M + K×1,5 + D×3), M/K/D, pełne magazyny · ' + s.T.imperium);
  // [v54.999] + surowce w locie: własne floty jeszcze w drodze; bez wrogich, bez drugiej nogi tej samej misji, bez już doleconych
  const fly = await p.evaluate(() => { const now = Date.now() / 1000, keep = localStorage.getItem('ogame_live_flights_v35');
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 'x1', arrival: now + 600, isOwn: true, res: { m: 1e9, c: 0, d: 0 } }, { uid: 'x2', arrival: now + 900, isOwn: true, _dupLeg: true, res: { m: 5e8, c: 0, d: 0 } },
      { uid: 'x3', arrival: now - 60, isOwn: true, res: { m: 7e8, c: 0, d: 0 } }, { uid: 'x4', arrival: now + 300, isOwn: false, themeKey: 'hostile', res: { m: 9e8, c: 0, d: 0 } }]));
    const D = window.__App.Dash; D._c = {}; const im = D.data().imperium; localStorage.setItem('ogame_live_flights_v35', keep); D._c = {}; return im.v + ' | ' + im.s; });
  t(/^4,95 mld MSU \| M 3,0 mld · K 300,0 mln · D 500,0 mln · w locie 1,0 mld MSU · pełne magazyny: 1/.test(fly), 'Imperium + surowce w locie (tylko własne, w drodze, jedna noga misji) · ' + fly);
  // [v55.000] stan TERAZ: zapis sprzed godziny + produkcja/h (do pojemności magazynu) — jak sekcja Stan
  const nowT = await p.evaluate(() => { const kr = localStorage.getItem('ogc_planet_resources'), kf = localStorage.getItem('ogame_live_flights_v35');
    localStorage.setItem('ogame_live_flights_v35', '[]');
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e9, c: 0, d: 0, prodM: 1e8, ts: Date.now() - 3600000, cap: { m: 5e9, c: 1e9, d: 1e9 } } }));
    const D = window.__App.Dash; D._c = {}; const im = D.data().imperium; localStorage.setItem('ogc_planet_resources', kr); localStorage.setItem('ogame_live_flights_v35', kf); D._c = {}; return im.v + ' | ' + im.s; });
  // [55.001] Ekspedycje dziś = „Razem MSU” z okna Ekspedycji: surowce M + K×1,5 + D×3 + złom floty × 81% (wcześniej zwykła suma M+K+D)
  const ex = await p.evaluate(() => { const kh = localStorage.getItem('ogc_expe_history'), ts = Math.floor(Date.now() / 1000) - 60;
    localStorage.setItem('ogc_expe_history', JSON.stringify({ a: { ts: ts, coords: '[1:100:16]', result: 'res', m: 1e9, c: 2e8, d: 1e8 }, b: { ts: ts + 5, coords: '[1:100:16]', result: 'ships', ships: { 203: 100000 } } }));
    const D = window.__App.Dash; D._c = {}; const t = D.data().ekspe; if (kh == null) localStorage.removeItem('ogc_expe_history'); else localStorage.setItem('ogc_expe_history', kh); D._c = {}; return t.v + ' | ' + t.s; });
  t(/^\+2,8 mld MSU \| dziś · 2 wynik/.test(ex), 'Ekspedycje dziś w MSU jak okno: 1 mld + 0,2×1,5 + 0,1×3 = 1,6 mld + złom 100k DT (6000 M + 6000 K → 1,5 mld MSU × 81%) = 2,8 mld MSU · ' + ex);
  // [v55.000] tryb diagnostyczny: window.__MT tylko po włączeniu, tylko odczyt; wyłączenie usuwa
  const dev = await p.evaluate(() => { const D = window.__App.DevApi, out = { before: typeof window.__MT };
    localStorage.setItem('ogc_dev_api', 'true'); D.apply(); out.on = typeof window.__MT; out.fns = window.__MT ? ['zwrot', 'model', 'store', 'imperium'].every(k => typeof window.__MT[k] === 'function') : false;
    out.imp = window.__MT && window.__MT.imperium() && window.__MT.imperium().v; out.zw = window.__MT && Array.isArray(window.__MT.zwrot(5)); out.bad = window.__MT && window.__MT.store('password');
    localStorage.setItem('ogc_dev_api', 'false'); D.apply(); out.after = typeof window.__MT; return out; });
  t(dev.before === 'undefined' && dev.on === 'object' && dev.fns && /MSU/.test(dev.imp || '') && dev.zw && dev.bad === null && dev.after === 'undefined', 'tryb diagnostyczny: window.__MT po włączeniu (Zwrot, model, zapisy MT, Imperium), wyłączenie usuwa · ' + JSON.stringify(dev));
  t(/^1,10 mld MSU \| M 1,1 mld/.test(nowT), 'Imperium: stan teraz = zapis + produkcja od zapisu (1 mld + 100 mln/h × 1 h) · ' + nowT);
  t(/^za 20g \d+min \| Relokacje · trwa 2 · wkrótce 1/.test(s.T.wydarz || ''), 'Wydarzenia z zapisanego harmonogramu (sekcja zwinięta): najszybciej kończące się · ' + s.T.wydarz);
  t(await p.evaluate(() => getComputedStyle(document.querySelector('#ogc-dash .tile[data-dk="wydarz"] .v')).color) === 'rgb(242, 193, 78)', 'Wydarzenia: kończy się w ciągu doby → żółte');
  t(/^#212 \| 98,8 mln pkt · \+1,8 mln\/d/.test(s.T.punkty || ''), 'Punkty: miejsce, suma, tempo na dobę · ' + s.T.punkty);
  const sec1 = s.T.floty; await p.waitForTimeout(1300); s = await st(); t(s.T.floty !== sec1, 'odliczanie idzie co sekundę');
  await p.click('#ogc-dash .tile[data-dk="zwrot"]'); await p.waitForTimeout(700);
  t(await p.evaluate(() => window.__App.Features.Amort.isOpen()), 'klik w Zwrot otwiera Zwrot (jak przycisk)');
  t(await p.evaluate(() => document.querySelector('#ogc-dash .tile[data-dk="zwrot"]').classList.contains('on')), 'kafelek otwartego Zwrotu wyróżniony');
  await p.click('#ogc-dash .tile[data-dk="zwrot"]'); await p.waitForTimeout(600);
  t(await p.evaluate(() => !window.__App.Features.Amort.isOpen()), 'drugi klik w Zwrot zamyka Zwrot');
  await p.click('#ogc-dash .tile[data-dk="punkty"]'); await p.waitForTimeout(600);
  t(await p.evaluate(() => { const x = document.getElementById('ogc-acct-popup'); return !!(x && x.style.display === 'block'); }), 'klik w Punkty otwiera Analizę konta');
  await p.evaluate(() => { document.getElementById('ogc-acct-popup').style.display = 'none'; });
  await p.click('#ogc-dash [data-dlay]'); await p.click('#ogc-dash [data-dt="wydarz"]'); await p.click('#ogc-dash [data-dlay]');
  s = await st(); t(!s.T.wydarz && Object.keys(s.T).length === 7, 'Układ: kafelek Wydarzenia schowany');
  await p.reload(); await p.waitForTimeout(4500); s = await st(); t(s && !s.T.wydarz, 'po przeładowaniu układ zapamiętany');
  await p.click('#ogc-tbg button[data-g="rozwoj"]'); await p.waitForTimeout(300); s = await st(); t(s && !s.vis, 'w zakładce Rozwój pulpitu nie widać');
  await p.click('#ogc-tbg button[data-g="teraz"]');
  await p.evaluate(() => { const pn = document.getElementById('customOgamePanelFull'); pn.classList.add('ogc-rolled-up'); });
  t(await p.evaluate(() => { const pn = document.getElementById('customOgamePanelFull'); return Array.from(pn.children).filter(x => getComputedStyle(x).display !== 'none').length === 1 && getComputedStyle(pn.firstElementChild).display !== 'none'; }), 'panel zwinięty do paska: widać tylko nagłówek (bez zakładek, przycisków i pulpitu)');
  await p.evaluate(() => { document.getElementById('customOgamePanelFull').classList.remove('ogc-rolled-up'); });
  // klik w nagłówek: zwija do samego nagłówka; drugi klik przywraca poprzedni stan (zakładka Rozwój + otwarty Stan)
  await p.click('#ogc-tbg button[data-g="rozwoj"]'); await p.evaluate(() => { if (!window.__App.State.isStatsOpen) document.getElementById('ogc-stats-btn-tb').click(); }); await p.waitForTimeout(400);
  const hdr = await p.evaluate(() => { const r = document.getElementById('customOgamePanelFull').firstElementChild.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; });
  const clickHdr = async () => { await p.mouse.move(hdr.x, hdr.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(400); };
  await clickHdr(); const r1 = await p.evaluate(() => ({ rolled: document.getElementById('customOgamePanelFull').classList.contains('ogc-rolled-up'), vis: Array.from(document.getElementById('customOgamePanelFull').children).filter(x => getComputedStyle(x).display !== 'none').length }));
  await clickHdr(); const r2 = await p.evaluate(() => ({ rolled: document.getElementById('customOgamePanelFull').classList.contains('ogc-rolled-up'), stats: getComputedStyle(document.getElementById('ogc-stats-container')).display !== 'none', tab: document.querySelector('#ogc-tbg button.cur').getAttribute('data-g') }));
  t(r1.rolled && r1.vis === 1 && !r2.rolled && r2.stats && r2.tab === 'rozwoj', 'klik w nagłówek: sam nagłówek; drugi klik: wraca poprzedni panel (Rozwój, Stan otwarty) · ' + JSON.stringify([r1, r2]));
  await p.evaluate(() => { localStorage.setItem('ogc_dash', 'false'); window.__App.Dash.render(); });
  t(await p.evaluate(() => !document.getElementById('ogc-dash') && !!document.getElementById('ogc-set-dash')), 'wyłącznik w Opcjach: pulpit znika');
  if (process.env.SHOT) { await p.evaluate(() => { localStorage.setItem('ogc_dash', 'true'); localStorage.setItem('ogc_dash_hidden', '[]'); window.__App.Dash.render(); }); await p.waitForTimeout(400); await p.locator('#customOgamePanelFull').screenshot({ path: process.env.SHOT }); }
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
