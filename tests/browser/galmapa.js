// [55.199] Mapa planet › widok galaktyki (wariant C: pas + tabela): opcja domyślnie wyłączona, chip, układ z API, nawigacja, karta i akcje.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = () => '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="diameterContentField">11.912km (<span>301</span>/410)</div><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  const XML = { '/api/players.xml': '<players><player id="1" name="Tadzio" status="i" alliance="77"/><player id="2" name="Fragen"/><player id="900" name="Tester"/></players>',
    '/api/alliances.xml': '<alliances><alliance id="77" name="ZaDarmo" tag="ZaDarmo"/></alliances>',
    '/api/universe.xml': '<universe><planet id="111" player="900" coords="1:100:5"><moon id="115"/></planet><planet id="301" player="1" coords="1:100:3"><moon id="302"/></planet><planet id="303" player="2" coords="1:100:9"/><planet id="304" player="2" coords="1:101:4"/><planet id="305" player="1" coords="2:50:7"/></universe>' };
  let spied = 0;
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (/\/api\/highscore\.xml/.test(u.pathname)) return r.fulfill({ contentType: 'text/xml', body: '<highscore timestamp="1796000000"><player id="1" position="7" score="12345"/><player id="2" position="3" score="99999"/></highscore>' });
    if (XML[u.pathname]) return r.fulfill({ contentType: 'text/xml', body: XML[u.pathname] }); return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[1:100:5]m': '115', '[2:200:8]': '222' }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } }));
    const now = Math.floor(Date.now() / 1000);
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 1, startTime: now - 100, arrival: now + 100, isOwn: true, isReturn: false, missionType: '3', missionName: 'Transport', origin: 'Alfa [1:100:5]', dest: 'Beta [2:200:8]', shipsTotal: 7, details: 'Mały transporter: 5\nLekki myśliwiec: 2', res: { m: 120000, c: 50000, d: 0 } },
      { uid: 3, startTime: now - 60, arrival: now + 90, isOwn: true, isReturn: false, missionType: '15', missionName: 'Ekspedycja', origin: 'Alfa [1:100:5]', dest: 'Alfa [1:100:16]' },
      { uid: 4, startTime: now - 40, arrival: now + 80, isOwn: true, isReturn: true, missionType: '4', missionName: 'Stacjonuj', origin: 'Beta [2:200:8]', dest: 'Alfa [1:100:5]' },
      { uid: 2, startTime: now - 50, arrival: now + 50, isOwn: false, themeKey: 'hostile', isReturn: false, missionType: '1', missionName: 'Atak', origin: 'Wróg [3:10:4]', dest: 'Alfa [1:100:5]' }]));
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2200);
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.evaluate(() => { window.__App.Features.Passive._srvNowMs = () => Date.now(); window.__App.PlanetMap.show(); window.__App.GalTags.spy = (g, s, pp, ty) => { window.__spy = [g, s, pp, ty].join(':'); }; }); await p.waitForTimeout(500);
  t(await p.evaluate(() => !document.querySelector('[data-mp="gal:on"]') && !window.__App.GalMap.enabled()), 'domyślnie wyłączone: brak chipa „Galaktyka”');
  await p.evaluate(() => { window.__App.PlanetMap._tools = true; window.__App.PlanetMap.render(); }); await p.waitForTimeout(200);
  t(await p.evaluate(() => !!document.querySelector('[data-mp="galopt:1"]')), 'opcja „Podgląd galaktyki” w Narzędziach mapy');
  await p.evaluate(() => document.querySelector('[data-mp="galopt:1"]').click()); await p.waitForTimeout(300);
  t(await p.evaluate(() => localStorage.getItem('ogc_map_galview') === 'true' && !!document.querySelector('[data-mp="gal:on"]')), 'włączenie zapisuje ustawienie i dodaje chip');
  await p.evaluate(() => document.querySelector('[data-mp="gal:on"]').click()); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => ({ view: !!document.querySelector('#tm-pmap-wrap.ogc-galview #tm-pmap-gal'), nodes: document.querySelectorAll('#tm-pmap-gal .gm-strip .gm-it').length, rows: document.querySelectorAll('#tm-pmap-gal .gm-row').length, orbits: document.querySelectorAll('#tm-pmap-gal .gm-strip .gm-pl').length, mapHidden: getComputedStyle(document.getElementById('tm-pmap-map')).display, g: document.querySelector('[data-gm-in="g"]').value, s: document.querySelector('[data-gm-in="s"]').value, txt: document.querySelector('#tm-pmap-gal .gm-row.on').textContent }));
  t(r.view && r.mapHidden === 'none', 'widok galaktyki zastępuje mapę');
  t(r.g === '1' && r.s === '100' && r.nodes === 0 && r.rows === 3 && r.orbits === 0, 'układ 1:100 z API: 3 wiersze tabeli, bez pasa z planetami (usunięty w 55.201) ' + JSON.stringify([r.g, r.s, r.nodes, r.rows, r.orbits]));
  t(await p.evaluate(() => !document.querySelector('#tm-pmap-gal .gm-sun') && getComputedStyle(document.querySelector('#tm-pmap-gal .gm-strip')).display === 'none'), 'pas ze słońcem usunięty');
  t(/Twoja planeta|Alfa/.test(r.txt), 'domyślnie wybrana własna planeta ' + r.txt.slice(0, 40));
  await p.evaluate(() => document.querySelector('#tm-pmap-gal .gm-row[data-p="3"]').click()); await p.waitForTimeout(300);
  const c3 = await p.evaluate(() => { const e = document.querySelector('#tm-pmap-gal .gm-row.on'); return e.textContent + e.innerHTML; });
  t(/Tadzio/.test(c3) && /nieaktywny/.test(c3) && /#7/.test(c3) && /12 345/.test(c3) && /księżyc/.test(c3) && /gm-al[^>]*>ZaDarmo</.test(c3), 'wiersz gracza: nick, sojusz, status, ranking, księżyc ' + c3.slice(0, 120));
  await p.evaluate(() => document.querySelector('#tm-pmap-gal .gm-row[data-p="3"] [data-gm="spy"]').click()); await p.evaluate(() => document.querySelector('#tm-pmap-gal .gm-row[data-p="3"] [data-gm="spy3"]').click());
  t(await p.evaluate(() => window.__spy) === '1:100:3:3', 'szpiegowanie planety i księżyca przez funkcję listy tagów ' + await p.evaluate(() => window.__spy));
  await p.evaluate(() => document.querySelector('#tm-pmap-gal .gm-row[data-p="3"] [data-gm="pin"]').click()); await p.waitForTimeout(150);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-tagpal.fp button.fi').length) === 9, 'przypięcie otwiera paletę ikon'); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-f="bolt"]').click()); await p.waitForTimeout(1500);
  t(await p.evaluate(() => (JSON.parse(localStorage.getItem('ogc_gal_pins') || '{}').Tadzio || {}).f) === 'bolt' && await p.evaluate(() => /gm-dt/.test(document.querySelector('#tm-pmap-gal .gm-row[data-p="3"]').innerHTML)), 'ikona przypięcia zapisana i widoczna na liście');
  await p.evaluate(() => document.querySelector('[data-mp="gal:s+"]').click()); await p.waitForTimeout(500);
  const n2 = await p.evaluate(() => ({ s: document.querySelector('[data-gm-in="s"]').value, rows: document.querySelectorAll('#tm-pmap-gal .gm-row').length, pos: JSON.parse(localStorage.getItem('ogc_map_galpos')) }));
  t(n2.s === '101' && n2.rows === 1 && n2.pos.s === 101, 'następny układ: 1:101 (1 planeta) i zapis pozycji ' + JSON.stringify(n2));
  await p.evaluate(() => document.querySelector('[data-mp="gal:g+"]').click()); await p.waitForTimeout(400);
  t(await p.evaluate(() => document.querySelector('[data-gm-in="g"]').value) === '2', 'następna galaktyka');
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); t(await p.evaluate(() => document.querySelector('[data-gm-in="s"]').value) === '100', 'strzałka ← = poprzedni układ');
  await p.evaluate(() => { const i = document.querySelector('[data-gm-in="s"]'); i.value = '50'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(400);
  t(await p.evaluate(() => document.querySelectorAll('#tm-pmap-gal .gm-row').length) === 1 && /Tadzio|Fragen/.test(await p.evaluate(() => document.querySelector('#tm-pmap-gal .gm-row.on').textContent)), 'skok przez pole numeru: 2:50 ma planetę');
  await p.evaluate(() => document.querySelector('[data-mp="gal:home"]').click()); await p.waitForTimeout(300);
  t(await p.evaluate(() => document.querySelector('[data-gm-in="g"]').value + ':' + document.querySelector('[data-gm-in="s"]').value) === '1:100', '⌂ Moja wraca do układu aktualnej planety');
  await p.evaluate(() => { document.getElementById('tm-pmap-bar').innerHTML = '<span class="am-chip" data-mp="gal:on">Galaktyka</span>'; window.__App.PlanetMap.render(); }); await p.waitForTimeout(300);
  t(await p.evaluate(() => !!document.querySelector('#tm-pmap-bar [data-mp="gal:off"]')), 'pasek widoku galaktyki wraca, gdy mapa nadpisze go zwykłym paskiem');
  await p.evaluate(() => { document.getElementById('tm-pmap-bar').innerHTML = '<span class="am-chip" data-mp="gal:on">Galaktyka</span>'; document.querySelector('[data-mp="gal:on"]').click(); }); await p.waitForTimeout(400);
  t(await p.evaluate(() => !document.getElementById('tm-pmap-gal') || !document.querySelector('#tm-pmap-wrap.ogc-galview')), 'klik w chip Galaktyka przy aktywnym widoku wyłącza go');
  await p.evaluate(() => { window.__App.GalMap.act = true; window.__App.PlanetMap.render(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-mp="gal:off"]').click()); await p.waitForTimeout(400);
  t(await p.evaluate(() => !document.querySelector('#tm-pmap-wrap.ogc-galview') && document.querySelectorAll('#ogc-map .tm-pmap-n').length === 2), 'powrót do mapy planet');
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'brak błędów JS'); process.exit(bad ? 1 : 0);
})();