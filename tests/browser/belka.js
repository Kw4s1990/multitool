// v54.929: belka MT na liście planet — 📦 Zbierz, 🔗 planeta↔księżyc, 🏛 podsumowanie konta, ⚙ Opcje, ⟳ Odśwież.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const PL = { 111: ['Alfa', '1:100:5', 3000000, 1000000, 500000], 222: ['Beta', '2:200:8', 2000000, 500000, 200000], 333: ['Gamma', '3:300:3', 100, 100, 100] };
const page = (url) => { const u = new URL(url), cp = u.searchParams.get('cp') || '111', comp = u.searchParams.get('component') || 'overview', P = PL[cp] || PL[111];
  const fleet = comp === 'fleetdispatch' ? '<div id="fleet1"><ul><li data-technology="203"><input name="am203" value=""></li></ul><button id="continueToFleet2" onclick="document.getElementById(\'fleet2\').style.display=\'block\'">Dalej</button></div>'
    + '<div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"><a id="allresources" href="#" onclick="event.preventDefault();document.getElementById(\'metal\').value=' + P[2] + ';document.getElementById(\'crystal\').value=' + P[3] + ';document.getElementById(\'deuterium\').value=' + (P[4] - 1000) + '">max</a>'
    + '<button id="sendFleet" onclick="window.__sent=(window.__sent||0)+1;location.href=location.href">Wyślij</button></div>' : '';
  return '<!doctype html><html><head><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="' + P[1] + '"><meta name="ogame-planet-type" content="planet"></head><body id="' + comp + '" style="background:#111">'
    + '<div id="resources_metal" data-raw="' + P[2] + '"></div><div id="resources_crystal" data-raw="' + P[3] + '"></div><div id="resources_deuterium" data-raw="' + P[4] + '"></div>'
    + '<div id="planetbarcomponent"><div id="planetList">' + Object.keys(PL).map(id => '<div class="smallplanet' + (id === cp ? ' hightlightPlanet' : '') + '" id="planet-' + id + '"><a class="planetlink" href="index.php?page=ingame&component=overview&cp=' + id + '"><img class="planetPic"><span class="planet-name">' + PL[id][0] + '</span><span class="planet-koords">[' + PL[id][1] + ']</span></a>' + (id !== '333' ? '<a class="moonlink" href="index.php?page=ingame&component=overview&cp=' + (+id + 40) + '"><img class="icon-moon"></a>' : '') + '</div>').join('') + '</div></div>'
    + '<div id="middle">' + fleet + '</div></body></html>'; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(r.request().url()) }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('ogc_planet_style_mt', 'true'); localStorage.setItem('ogc_dt_cap', '25000');
    localStorage.setItem('ogc_points_log', JSON.stringify([{ day: '2026-11-17', total: 73144956, rTot: 207, eco: 43908069, rEco: 205, res: 6402440, rRes: 217, mil: 7548955, rMil: 207, lfB: 12155336, rLfB: 183, lfR: 7246602, rLfR: 168 }]));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { name: 'Alfa', bld: { 1: 40, 2: 31, 3: 33, 14: 10, 22: 12 }, def: { 401: 500, 406: 20 }, fields: [250, 300], temp: 40, prodM: 200000, prodC: 50000, prodD: 30000 }, '[2:200:8]': { name: 'Beta', bld: { 1: 39, 2: 31, 3: 33 }, def: { 401: 300 }, temp: -10, prodM: 190000, prodC: 48000, prodD: 35000 }, '[1:100:5]m': { name: 'Moon', isMoon: true, bld: { 41: 8, 42: 6 } } }));
    localStorage.setItem('ogc_fleet_by_planet', JSON.stringify({ '[1:100:5]': { 203: 1500, 210: 50 }, '[2:200:8]': { 203: 800 }, '[1:100:5]m': { 214: 1 } })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const tb = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#ogc-planets .tb .tbb'), x => x.textContent));
  t(tb.join('|') === '📦Zbierz|🔗Księżyc|🏛Konto|⚙Opcje|⟳Odśwież', 'belka: 5 przycisków · ' + tb.join('|'));
  // v54.930: ⚙ Opcje = mini okienko belki: statek (wspólny z „Dowieź”), misja, opcje zbierania, link do wszystkich ustawień
  await p.evaluate(() => document.querySelector('#ogc-planets [data-tb="settings"]').click()); await p.waitForTimeout(300);
  const o1 = await p.evaluate(() => { const o = document.querySelector('#ogc-planets .clb.opt'); return o ? { ships: Array.prototype.map.call(o.querySelectorAll('[data-cl^="ship:"], .ch.off'), x => x.textContent).join(','), on: (o.querySelector('.chs .ch.on') || {}).textContent, mis: Array.prototype.map.call(o.querySelectorAll('[data-cl^="mis:"]'), x => x.textContent + (x.classList.contains('on') ? '*' : '')).join(',') } : null; });
  t(o1 && o1.ships === 'DT,MT,Pionier,Sonda,Recykler' && o1.on === 'DT' && o1.mis === 'Transportuj*,Stacjonuj', '⚙ Opcje: mini okienko — statki (z Recyklerem i Sondą), misja · ' + JSON.stringify(o1));
  await p.evaluate(() => { document.querySelector('#ogc-planets [data-cl="ship:209"]').click(); }); await p.waitForTimeout(150);
  await p.evaluate(() => { document.querySelector('#ogc-planets [data-cl="mis:4"]').click(); }); await p.waitForTimeout(150);
  const o2 = await p.evaluate(() => ({ ship: localStorage.getItem('ogc_gp_ship'), mis: JSON.parse(localStorage.getItem('ogc_collect_cfg') || '{}').mission, on: Array.prototype.map.call(document.querySelectorAll('#ogc-planets .clb.opt .ch.on'), x => x.textContent).join(',') }));
  t(/209/.test(o2.ship) && o2.mis === 4 && o2.on === 'Recykler,Stacjonuj,styl MT,Klawiatura wł.,Pasek na Flocie: auto', 'wybór Recykler + Stacjonuj zapisany (statek wspólny z Celami) · ' + JSON.stringify(o2));
  await p.evaluate(() => document.querySelector('#ogc-planets [data-cl="allset"]').click()); await p.waitForTimeout(700);
  t(await p.evaluate(() => { const s = document.getElementById('ogc-settings-popup'); return !!s && getComputedStyle(s).display !== 'none' && !document.querySelector('#ogc-planets .clb.opt'); }), '„Wszystkie ustawienia” otwiera Ustawienia Multitoola, okienko belki się zamyka');
  await p.evaluate(() => { const c = document.getElementById('ogc-settings-close'); if (c) c.click(); document.querySelector('#ogc-planets [data-tb="account"]').click(); }); await p.waitForTimeout(400);
  const a1 = await p.evaluate(() => { const el = document.getElementById('ogc-acc'); return el ? { cards: Array.prototype.map.call(el.querySelectorAll('.card'), c => c.textContent).join(' | '), bars: el.querySelectorAll('.bars div').length, chips: el.querySelector('.chips') ? el.querySelector('.chips').textContent : '' } : null; });
  t(a1 && /Ogółem73\.1M#207/.test(a1.cards) && /FŻ badania7\.2M#168/.test(a1.cards) && a1.bars === 4 && /Metal śr\. 39\.5/.test(a1.chips), '🏛 Konto → Imperium: punkty z miejscami, udział kategorii, średnie kopalnie · ' + JSON.stringify(a1).slice(0, 220));
  await p.evaluate(() => document.querySelector('#ogc-acc [data-at="prod"]').click()); await p.waitForTimeout(200);
  const a2 = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#ogc-acc tr'), r => r.textContent.replace(/\s+/g, ' ')).join(' / '));
  t(/\[1:100:5\]Alfa250\/30040403133/.test(a2.replace(/ /g, '')) && /Razem/.test(a2), 'Produkcja: tabela planet (pola, T°C, kopalnie, produkcja) · ' + a2.slice(0, 160));
  await p.evaluate(() => document.querySelector('#ogc-acc [data-at="ps"]').click()); await p.waitForTimeout(200);
  const a3 = await p.evaluate(() => ({ th: Array.prototype.map.call(document.querySelectorAll('#ogc-acc th'), x => x.textContent).join(','), sum: (document.querySelector('#ogc-acc tr.sum') || {}).textContent }));
  t(a3.th === 'Planeta,DT,Sonda' && /2\s?300/.test(a3.sum.replace(/ /g, ' ')), 'Planety: statki (tylko kolumny z danymi, suma) · ' + JSON.stringify(a3));
  await p.evaluate(() => document.querySelector('#ogc-acc [data-at="mb"]').click()); await p.waitForTimeout(200);
  const a4 = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#ogc-acc tr'), r => r.textContent.replace(/\s+/g, ' ')).join(' / '));
  t(/Baza/.test(a4) && /Falanga/.test(a4) && /\[1:100:5\] Alfa/.test(a4) && !/Beta/.test(a4), 'Księżyce: budynki (tylko planety z księżycem) · ' + a4);
  await p.evaluate(() => document.querySelector('#ogc-acc .x').click());
  t(await p.evaluate(() => !document.getElementById('ogc-acc')), 'zamknięcie okna Konto');
  // 🔗 planeta → księżyc: Flota planety, cel = jej księżyc (type=3), tylko planety z księżycem, od bieżącej
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.querySelector('#ogc-planets [data-pl="link"]').click())]); await p.waitForTimeout(1500);
  const l1 = await p.evaluate(() => ({ u: location.href, st: JSON.parse(localStorage.getItem('ogc_collect')), bar: (document.querySelector('#ogc-planets .clb.run') || {}).textContent || '', on: !!document.querySelector('#ogc-planets [data-pl="link"].on') }));
  t(/component=fleetdispatch&cp=111&galaxy=1&system=100&position=5&type=3&mission=4/.test(l1.u) && l1.st.queue.map(q => q.cp + '>' + q.tgt.coords + (q.tgt.moon ? 'm' : '')).join(',') === '111>[1:100:5]m,222>[2:200:8]m' && /🔗/.test(l1.bar) && l1.on && l1.st.ship === '209', '🔗 planeta → księżyc (misja Stacjonuj, Recykler): kolejka planet z księżycem, cel = własny księżyc · ' + l1.u.replace(/^.*\?/, ''));
  await p.evaluate(() => document.querySelector('#ogc-planets [data-cl="stop"]').click()); await p.waitForTimeout(200);
  t(await p.evaluate(() => !localStorage.getItem('ogc_collect') || localStorage.getItem('ogc_collect') === 'null'), '✖ koniec przerywa przenoszenie');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
