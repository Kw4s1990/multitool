// v54.888: lista planet w stylu MT (makieta B) — zamiast listy gry / OGLight, przełącznik w Opcjach.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const sp = (id, nm, co, cur, moon, build) => '<div class="smallplanet' + (cur ? ' hightlightPlanet' : '') + '" id="planet-' + id + '"><a class="planetlink" href="index.php?page=ingame&component=overview&cp=' + id + '"><img class="planetPic" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="48"><span class="planet-name">' + nm + '</span><span class="planet-koords">[' + co + ']</span></a>' + (build ? '<a class="constructionIcon"><span class="icon_wrench"></span></a>' : '') + (moon ? '<a class="moonlink" href="index.php?page=ingame&component=overview&cp=' + moon + '"><img class="icon-moon" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>' : '') + '<div class="ogl_planetStats">OGL</div></div>';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117"><div id="rechts" style="position:absolute;left:20px;top:10px"><div class="ogl_side"><div><div class="ogl_topMenu" style="display:flex"><span class="material-icons">⇄</span><span class="material-icons">🏛</span><span class="material-icons">🌐</span><span class="material-icons">📌</span><span class="material-icons">⚙</span><span class="material-icons">♥</span><span class="material-icons">⟳</span></div></div></div><div id="planetbarcomponent"><div id="planetList"><div class="ogl_topbar" style="display:flex"><i class="material-icons" onclick="window.__oglm=1">⇄</i><i class="material-icons">🏛</i><i class="material-icons">📊</i><i class="material-icons">📌</i><i class="material-icons">⚙</i><i class="material-icons">♥</i><i class="material-icons">⟳</i></div>'
  + sp(111, 'Mysteryland', '1:100:5', 1, 112, 1) + sp(222, 'Altheris', '1:200:7', 0, 0, 0) + sp(333, 'Helion', '2:50:8', 0, 0, 0) + '</div></div></div>'
  + '<div id="metal_box" data-tooltip-title="Metal|&lt;table&gt;&lt;tr&gt;&lt;th&gt;Dostępne:&lt;/th&gt;&lt;td&gt;&lt;span&gt;1.000.000&lt;/span&gt;&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;th&gt;Pojemność magazynu&lt;/th&gt;&lt;td&gt;&lt;span&gt;1.200.000&lt;/span&gt;&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;th&gt;Aktualna produkcja:&lt;/th&gt;&lt;td&gt;&lt;span class=&quot;undermark&quot;&gt;+100.000&lt;/span&gt;&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;"></div><div id="eventboxContent"><table id="eventContent"><tbody><tr class="eventFleet" id="eventRow-10" data-return-flight="false"><td class="coordsOrigin">[1:100:5]</td></tr><tr class="eventFleet" id="eventRow-11" data-return-flight="true"><td class="coordsOrigin">[1:100:5]</td></tr><tr class="eventFleet" id="eventRow-20" data-return-flight="false"><td class="coordsOrigin">[1:100:5]</td></tr><tr class="eventFleet" id="eventRow-31" data-return-flight="true"><td class="coordsOrigin">[1:100:5]</td></tr></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 700, height: 600 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() !== 'document' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'text/html', body: html }));
  await ctx.addInitScript((script) => { const now = Date.now();
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[1:100:5]m': '112', '[1:200:7]': '222', '[2:50:8]': '333' }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({
      '[1:100:5]': { m: 1000000, c: 500000, d: 100000, prodM: 100000, prodC: 0, prodD: 0, ts: now - 3600000, bld: { 22: 10, 23: 10, 24: 10 } },
      '[1:100:5]m': { m: 5000, c: 0, d: 0, ts: now, isMoon: true },
      '[1:200:7]': { m: 77300000, c: 49800000, d: 4400000, ts: now, bld: { 22: 18, 23: 16, 24: 8 } } }));
    if (!sessionStorage.getItem('v')) { sessionStorage.setItem('v', '1'); localStorage.setItem('ogc_planet_visits', JSON.stringify({ '[1:200:7]': now - 3 * 3600000 - 5 * 60000, '[1:100:5]m': now - 30 * 60000 })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2000);
  const off = await p.evaluate(() => ({ ours: !!document.getElementById('ogc-planets'), game: getComputedStyle(document.getElementById('planetList')).display }));
  t(!off.ours && off.game !== 'none', 'domyślnie wyłączone: lista gry / OGL bez zmian');
  await p.evaluate(() => { localStorage.setItem('ogc_planet_style_mt', 'true'); window.__App.PlanetList.render(); });
  const on = await p.evaluate(() => { const e = document.getElementById('ogc-planets'), A = window.__App.PlanetList, cap10 = A._cap(10);
    return { game: getComputedStyle(document.getElementById('planetList')).display, n: e.querySelectorAll('a.pl').length, txt: e.textContent, hrefs: Array.from(e.querySelectorAll('a')).map(a => a.getAttribute('href')),
      cur: e.querySelector('a.pl.cur b').textContent, full: e.querySelectorAll('.full').length, warn: e.querySelectorAll('.warn').length, cap10: cap10, ev: (e.querySelector('.ev') || {}).textContent, bld: !!e.querySelector('.qc'), afterHost: e.previousElementSibling && e.previousElementSibling.id }; });
  t(on.game === 'none' && on.n === 3 && on.afterHost === 'planetList', 'włączone: lista gry (z dodatkami OGL) ukryta, nasza z 3 planetami w jej miejscu');
  t(on.hrefs.indexOf('index.php?page=ingame&component=overview&cp=112') >= 0 && on.hrefs.indexOf('index.php?page=ingame&component=overview&cp=222') >= 0, 'linki gry do planet i księżyca');
  t(/1\.1M/.test(on.txt) && on.cur === 'Mysteryland', 'metal 1.0M + 1h × 100k/h = 1.1M; bieżąca planeta podświetlona · cap(10)=' + on.cap10);
  t(on.full >= 1, 'pełny magazyn na czerwono (Altheris: deuter 4.4M > magazyn poz. 8) · full=' + on.full + ' warn=' + on.warn);
  t(on.ev === '2➤◀1' && on.bld, 'floty: 2➤ lecą (wylot), ◀1 wraca (powrót bez wylotu; powrót sparowany z wylotem pominięty) i budowa 🏗️ · ' + on.ev);
  t(/otwórz/.test(on.txt), 'planeta bez odczytu: podpowiedź „otwórz Imperium”');
  t(/MSU/.test(on.txt) && /\+2\.4M/.test(on.txt), 'suma + produkcja/dobę (100k/h × 24 = 2.4M)');
  const C = await p.evaluate(() => { const R = JSON.parse(localStorage.getItem('ogc_planet_resources')); return { cap: R['[1:100:5]'].cap, warn: document.querySelector('#ogc-planets a.pl.cur .m').className, hd: document.querySelector('#ogc-planets .rf').textContent }; });
  t(C.cap && C.cap.m === 1200000 && /warn/.test(C.warn) && /odśwież/.test(C.hd), 'magazyn z dymka gry: 1.2M → metal 1.1M = 92% (żółty); przycisk ⟳ odśwież · ' + JSON.stringify(C));
  const F = await p.evaluate(async () => { const P = window.__App.Features.Passive; let calls = 0; P.fetchEmpireResources = async (f) => { calls++; return f === true; };
    document.querySelector('#ogc-planets [data-pl="refresh"]').click(); await new Promise(r => setTimeout(r, 300)); return { calls: calls, txt: document.querySelector('#ogc-planets .hd').textContent }; });
  t(F.calls === 1 && /✔/.test(F.txt), '⟳ odśwież: jedno kliknięcie = jedno pobranie (to samo co ⟳ w panelu) · ' + F.txt);
  const Qd = await p.evaluate(() => { const A = window.__App.PlanetList, now = Math.floor(Date.now() / 1000);
    A.saveQueues({ planets: [{ coords: '[1:200:7]', moon: false, queues: { buildings: [{ name: 'Kopalnia metalu', end: now + 2 * 3600 + 14 * 60 + 30 }], lfbuildings: [], lfresearch: [{ name: 'Psycho-Harmonizer', end: now + 4 * 3600 + 49 * 60 + 30 }], shipyard: [{ name: 'a', end: now + 600 }, { name: 'b', end: now + 1830 }], mech: [] } },
      { coords: '[1:100:5]', moon: true, queues: { buildings: [{ name: 'Baza księżycowa', end: now + 18 * 60 + 30 }], lfbuildings: [], lfresearch: [], shipyard: [], mech: [] } }], hasResearch: true, research: [{ name: 'Technologia plazmowa', end: now + 2 * 86400 + 11 * 3600 + 100 }] });
    A.render(); const e = document.getElementById('ogc-planets'), rows = e.querySelectorAll('.row');
    return { lts: Array.from(rows[1].querySelectorAll('.lt')).map(x => x.className).join(','), alt: rows[1].querySelector('.qs').textContent, at: rows[1].querySelector('.qc').getAttribute('title'), mqt: rows[0].querySelector('.mn .qc').getAttribute('title'), moon: rows[0].querySelector('.mn').textContent, rs: (e.querySelector('.rsch') || {}).textContent, vb: e.querySelectorAll('.vb i').length, mt: rows[0].querySelector('.mn').getAttribute('title') }; });
  t(Qd.lts === 'lt lt-b,lt lt-lr,lt lt-s' && /30m/.test(Qd.alt) && /Budynek: Kopalnia metalu — 2g 14m/.test(Qd.at) && /Badanie FŻ: Psycho-Harmonizer — 4g 49m/.test(Qd.at), 'kolejki jako światełka (budynek, badanie FŻ, stocznia) + najbliższy koniec; w dymku każda z czasem · ' + Qd.lts + ' ' + Qd.alt);
  t(/🏗️/.test(Qd.moon) && /18m/.test(Qd.mqt) && /5\.0k/.test(Qd.moon) && /metal 5\.0k/.test(Qd.mt), 'księżyc: surowce (5.0k, dymek z rozbiciem) i budowa · ' + Qd.moon);
  t(/Technologia plazmowa/.test(Qd.rs) && /2d 11g/.test(Qd.rs), 'badanie konta nad listą · ' + Qd.rs);
  t(Qd.vb >= 6, 'paski magazynów obok liczb · ' + Qd.vb);
  const V = await p.evaluate(() => Array.from(document.querySelectorAll('#ogc-planets [data-vk]')).map(x => x.getAttribute('data-vk') + '=⏱' + x.getAttribute('data-ago')));
  t(V.indexOf('[1:100:5]=⏱0m') >= 0 && V.indexOf('[1:200:7]=⏱3g 05m') >= 0 && V.indexOf('[1:100:5]m=⏱30m') >= 0 && V.indexOf('[2:50:8]=⏱—') >= 0, 'aktywność: bieżąca 0m, 3g 05m, księżyc 30m, nieodwiedzona — · ' + V.join(', '));
  if (shot) { const el = await p.$('#ogc-planets'); await el.screenshot({ path: shot }); }
  // 54.912: surowce w locie w sumie
  const fly = await p.evaluate(() => { const before = document.querySelector('#ogc-planets .tot').textContent;
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: '1_O', isOwn: true, isReturn: false, missionType: '3', arrival: Math.floor(Date.now() / 1000) + 600, coordsOnly: '[1:200:7]', res: { m: 2000000, c: 1000000, d: 0 } }, { uid: '1_R', isOwn: true, isReturn: true, _dupLeg: true, missionType: '3', arrival: Math.floor(Date.now() / 1000) + 1200, coordsOnly: '[1:100:5]', res: { m: 2000000, c: 1000000, d: 0 } }]));
    window.__App.PlanetList.render(); return { before: before, after: document.querySelector('#ogc-planets .tot').textContent }; });
  t(/✈ W locie\s*2\.0M 1\.0M 0/.test(fly.after) && /Metal\s*78\.4M/.test(fly.after) && /MSU\s*170\.9M/.test(fly.after) && /MSU\s*167\.4M/.test(fly.before) && fly.after.indexOf('W locie') > fly.after.indexOf('Deuter') && fly.after.indexOf('W locie') < fly.after.indexOf('MSU'), 'suma: M/K/D planety, „✈ W locie” pod nimi, MSU całość (+2.0M + 1.0M×1.5) · ' + fly.after.replace(/\s+/g, ' ').slice(0, 140));
  // 54.914: przeniesienie planety (to samo id, nowe współrzędne) → dane i cele przepisane; odśwież czyści porzucone
  const mg = await p.evaluate(() => { const P = window.__App.Features.Passive;
    localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'X', planet: '[1:200:7]', roi: { type: 'mine', id: 1, p: '[1:200:7]', to: 5 } }]));
    localStorage.setItem('ogc_planet_visits', JSON.stringify({ '[1:200:7]': 123, '[9:9:9]': 1 }));
    localStorage.setItem('ogc_amort_lft', JSON.stringify({ ts: 1, byPlanet: { '[1:100:5]': { a: 1 }, '[7:7:7]': { a: 2 } } })); localStorage.setItem('ogc_cudze', JSON.stringify({ '[4:4:4]': 1, '[5:5:5]': 2 }));
    document.querySelector('#planet-222 .planet-koords').textContent = '[3:333:3]'; P.readPlanetIdMap();
    const R = JSON.parse(localStorage.getItem('ogc_planet_resources')), G = JSON.parse(localStorage.getItem('ogc_goals'))[0], V = JSON.parse(localStorage.getItem('ogc_planet_visits')), I = JSON.parse(localStorage.getItem('ogc_planet_ids'));
    return { res: !!R['[3:333:3]'] && !R['[1:200:7]'], goal: G.planet + ' ' + G.roi.p, vis: V['[3:333:3]'], ids: I['[3:333:3]'] === '222' && !I['[1:200:7]'], pr: P.prunePlanets(), vis2: JSON.parse(localStorage.getItem('ogc_planet_visits')), lft: Object.keys(JSON.parse(localStorage.getItem('ogc_amort_lft')).byPlanet).join(','), cudze: localStorage.getItem('ogc_cudze') }; });
  t(mg.res && mg.goal === '[3:333:3] [3:333:3]' && mg.vis === 123 && mg.ids && !mg.vis2['[9:9:9]'] && mg.lft === '[1:100:5]' && /4:4:4/.test(mg.cudze), 'przeniesiona planeta: surowce, cel, wizyty pod nowymi współrzędnymi; porzucone usunięte same (także w zapisach zagnieżdżonych, np. Zwrot), zapisy o cudzych planetach nietknięte · ' + JSON.stringify(mg));
  const mf = await p.evaluate(() => { localStorage.setItem('ogc_fleet_by_planet', JSON.stringify({ '[1:100:5]m': { 203: 120, 219: 5, 218: 40, 212: 10 } })); window.__App.PlanetList.render(); const x = document.querySelector('#ogc-planets .mn .mfl'); return x ? { t: x.textContent, tip: x.getAttribute('title') } : null; });
  t(mf && mf.t === '🚀 165' && /120 × /.test(mf.tip) && !/^10 × /m.test(mf.tip), 'flota na księżycu: 🚀 165 (bez satelitów), skład w dymku · ' + JSON.stringify(mf));
  const om = await p.evaluate(() => { const m = document.querySelector('.ogl_topbar'); const inPanel = !!m.closest('#ogc-planets .oglm'), vis = getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 0; m.querySelector('i').click();
    const top = !!(m.compareDocumentPosition(document.querySelector('#ogc-planets .rf')) & Node.DOCUMENT_POSITION_FOLLOWING); return { inPanel: inPanel, vis: vis, click: window.__oglm === 1, top: top, decoy: document.querySelector('.ogl_side').parentNode.id }; });
  t(om.inPanel && om.vis && om.click && om.top && om.decoy === 'rechts', 'v54.921: pasek OGL (.ogl_topbar z #planetList) w naszym panelu nad „odśwież”, widoczny i klikalny; inne elementy OGL nietknięte · ' + JSON.stringify(om));
  await p.evaluate(() => { localStorage.setItem('ogc_planet_style_mt', 'false'); window.__App.PlanetList.render(); });
  const back = await p.evaluate(() => ({ ours: !!document.getElementById('ogc-planets'), game: getComputedStyle(document.getElementById('planetList')).display, menu: document.querySelector('#planetList').firstElementChild.className }));
  t(!back.ours && back.game !== 'none' && back.menu === 'ogl_topbar', 'wyłączenie przywraca listę gry / OGL i menu OGL na swoje miejsce');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
