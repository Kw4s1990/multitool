// [55.179] Tagi planet w galaktyce (lewy klik → paleta, kolor kafelka, księżyc osobno, zapis), przypięci gracze, historia „Tagi” z filtrami, usuwanie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const row = (pos, name, player, moon, pid) => `<div class="galaxyRow ctContentRow"><div class="galaxyCell cellPosition">${pos}</div><div class="galaxyCell cellPlanet"><a><div class="microplanet"></div></a></div><div class="galaxyCell cellPlanetName"><span>${name}</span><div class="ogl_tagPicker"></div></div><div class="galaxyCell cellMoon">${moon ? '<a><div class="micromoon"></div></a>' : ''}</div><div class="galaxyCell"></div><div class="galaxyCell"></div><div class="galaxyCell cellPlayerName"><span class="playerName" rel="player${pid || 0}">${player}<div class="htmlTooltip">x</div></span></div><div class="galaxyCell cellAlliance"></div><div class="galaxyCell cellAction"></div></div>`;
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="galaxy"><div id="left"><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=galaxy"><span class="textlabel">g</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div>
<div id="galaxyHeader"><input id="galaxy_input" value="4"><input id="system_input" value="322"></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><div id="galaxyContent">${row(4, 'C 2', 'kulka', true, 101)}${row(5, 'GIEZU', 'Tadzio', false, 102)}${row(6, 'Hesoyam', 'Saturn', true, 103)}</div></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await ctx.route('**/api/*.xml*', r => { const u = r.request().url(); r.fulfill({ contentType: 'text/xml', body: /players/.test(u) ? '<players><player id="101" name="kulka"/><player id="102" name="Tadzio"/></players>' : /universe/.test(u) ? '<universe><planet id="9" player="101" name="a" coords="4:322:4"><moon id="90"/></planet><planet id="5" player="101" name="b" coords="7:257:3"/><planet id="7" player="101" name="c" coords="7:257:9"/><planet id="6" player="102" name="d" coords="1:1:1"/></universe>' : '<highscore timestamp="1796000000"><player position="12" id="101" score="1234567"/></highscore>' }); });
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=galaxy'); await p.waitForTimeout(4000);
  const R = n => `#galaxyContent .ctContentRow:nth-child(${n})`;
  t(await p.evaluate(() => document.querySelectorAll('#galaxyContent .ogc-tag').length) === 5, 'kółka tagów: 3 planety + 2 księżyce');
  const tags = () => p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_tags') || '{}'));
  await p.evaluate(sel => document.querySelector(sel + ' .cellPlanetName .ogc-tag').click(), R(1)); await p.waitForTimeout(200);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-tagpal button').length) === 13, 'lewy klik otwiera paletę: 12 kolorów + usuń');
  await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-c="red"]').click()); await p.waitForTimeout(250);
  let T = await tags(); t(T['[4:322:4]'] && T['[4:322:4]'].c === 'red' && T['[4:322:4]'].n === 'kulka', 'tag planety zapisany z nazwą gracza ' + JSON.stringify(T['[4:322:4]']));
  t(await p.evaluate(sel => document.querySelector(sel + ' .cellPlanetName').classList.contains('ogc-tint') && !document.querySelector(sel + ' .cellMoon').classList.contains('ogc-tint'), R(1)), 'kafelek planety zabarwiony, księżyc nie');
  await p.evaluate(sel => document.querySelector(sel + ' .cellMoon .ogc-tag').click(), R(1)); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-c="blue"]').click()); await p.waitForTimeout(250);
  T = await tags(); t(T['[4:322:4]m'] && T['[4:322:4]m'].c === 'blue', 'księżyc tagowany osobno');
  await p.evaluate(sel => document.querySelector(sel + ' .cellPlanetName .ogc-tag').click(), R(1)); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-c="red"]').click()); await p.waitForTimeout(250);
  T = await tags(); t(!T['[4:322:4]'], 'ten sam kolor ponownie = usunięcie tagu');
  await p.evaluate(sel => document.querySelector(sel + ' .cellPlanetName .ogc-tag').click(), R(2)); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-c="green"]').click());
  await p.evaluate(sel => document.querySelector(sel + ' .ogc-pin').click(), R(2)); await p.waitForTimeout(150); t(await p.evaluate(() => document.querySelectorAll('#ogc-tagpal.fp button.fi').length) === 9, 'paleta ikon przypięcia: 9 ikon'); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-f="heart"]').click()); await p.waitForTimeout(250);
  const pins = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_pins') || '{}')); t(!!pins.Tadzio && await p.evaluate(sel => document.querySelector(sel + ' .cellPlayerName').classList.contains('ogc-pinned'), R(2)), 'przypięty gracz: zapis i żółty pasek ' + JSON.stringify(Object.keys(pins)));
  t(pins.Tadzio && pins.Tadzio.f === 'heart' && await p.evaluate(sel => document.querySelector(sel + ' .ogc-pin').classList.contains('fl'), R(2)), 'wybrana ikona (serce) zapisana i widoczna na przycisku');
  // historia
  await p.evaluate(() => window.__App.GalTags.openList()); await p.waitForTimeout(250);
  t(await p.evaluate(() => getComputedStyle(document.getElementById('ogc-tags-dlg')).position === 'fixed' && getComputedStyle(document.querySelector('.ogc-tag')).width === '16px'), 'style tagów są wstrzyknięte (okno fixed, kółko 16 px) — regresja kolizji id stylu');
  t(await p.evaluate(() => document.querySelectorAll('#ogc-tags-list .tr').length) === 2, 'historia: 2 otagowane (księżyc 4:322:4 i planeta 5)');
  await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-col="green"]').click()); await p.waitForTimeout(150);
  t(await p.evaluate(() => [...document.querySelectorAll('#ogc-tags-list .tr a:not(.ib)')].map(a => a.textContent).join()) === '4:322:5', 'filtr koloru: tylko zielone');
  await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-col=""]').click()); await p.fill('#ogc-tags-dlg input[data-f="s1"]', '400'); await p.waitForTimeout(150);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-tags-list .tr').length) === 0, 'filtr zakresu układów (od 400): pusto');
  await p.fill('#ogc-tags-dlg input[data-f="s1"]', ''); await p.waitForTimeout(150);
  t(await p.evaluate(() => /component=galaxy&galaxy=4&system=322/.test(document.querySelector('#ogc-tags-list .tr a').href)), 'współrzędne prowadzą do układu');
  t(await p.evaluate(() => { const r = document.querySelector('#ogc-tags-list .tr'), a = [...r.querySelectorAll('a.ib')], sp = a[0]; return a.length === 2 && sp.getAttribute('data-spy') === '4:322:5:1' && /component=fleetdispatch&galaxy=4&system=322&position=5&type=1&mission=6/.test(sp.href) && /component=galaxy&galaxy=4&system=322&position=5/.test(a[1].href); }), 'szybkie akcje przy tagu: szpieguj (data-spy, zapasowy link do formularza floty) i pokaż w galaktyce');
  await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-tab="pins"]').click()); await p.waitForTimeout(150);
  t(await p.evaluate(() => /Tadzio/.test(document.getElementById('ogc-tags-list').textContent)), 'zakładka „Przypięci gracze”');
  await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-unpin]').click()); await p.waitForTimeout(150);
  t(Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_pins') || '{}'))).length === 0, 'odpięcie gracza z listy');
  await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-tab="tags"]').click()); await p.evaluate(() => document.querySelector('#ogc-tags-dlg [data-untag]').click()); await p.waitForTimeout(150);
  t(Object.keys(await tags()).length === 1, 'usunięcie tagu z historii');
  // karta gracza
  await p.evaluate(sel => document.querySelector(sel + ' .playerName').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })), R(1)); await p.waitForTimeout(900);
  const cd = await p.evaluate(() => { const c = document.getElementById('ogc-card'); return c ? { h: c.querySelector('h4').textContent, rows: c.querySelectorAll('.pr').length, st: c.querySelectorAll('.lf .sr').length, tot: c.querySelector('.lf .sr b').textContent, pcs: c.querySelectorAll('.pc i').length, link: c.querySelector('.pr a.c').getAttribute('href'), first: c.querySelector('.pr a.c').textContent, home: !!c.querySelector('.pr em svg') } : null; });
  t(cd && /kulka/.test(cd.h) && /12/.test(cd.h) && cd.rows === 3 && cd.pcs === 12, 'karta gracza po najechaniu: nazwa, miejsce, 3 planety z API, paleta 12 kolorów ' + JSON.stringify(cd));
  t(cd && /1 234 567/.test(cd.tot) && cd.st === 6 && /galaxy=4&system=322/.test(cd.link) && cd.first === '4:322:4' && cd.home, 'punkty z rankingu, data, odnośnik do układu, ikona domu przy planecie macierzystej');
  await p.evaluate(() => document.querySelector('#ogc-card [data-pc="red"]').click()); await p.waitForTimeout(200);
  t((await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_pcol') || '{}'))).kulka?.c === 'red', 'kolor gracza zapisany');
  await p.evaluate(() => document.querySelector('#ogc-card .pr .dt').click()); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-c="blue"]').click()); await p.waitForTimeout(300);
  t((await tags())['[4:322:4]']?.c === 'blue' && await p.evaluate(() => !!document.querySelector('#ogc-card .pr .dt.on')), 'kolor planety z karty gracza (zapis i odświeżenie karty)');
  await p.evaluate(() => document.querySelector('#ogc-card [data-a="note"]').click()); await p.waitForTimeout(150); await p.evaluate(() => { const ta = document.querySelector('#ogc-card textarea'); ta.value = 'farma co 2 dni'; ta.dispatchEvent(new Event('change', { bubbles: true })); });
  t((await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_notes') || '{}'))).kulka === 'farma co 2 dni', 'notatka o graczu zapisana');
  await p.evaluate(() => window.__App.GalCard.close(0)); await p.waitForTimeout(200);
  await p.reload(); await p.waitForTimeout(4000);
  t(await p.evaluate(sel => document.querySelector(sel + ' .cellMoon').classList.contains('ogc-tint'), R(1)), 'po przeładowaniu kolor księżyca nadal jest');
  t(errs.length === 0, 'bez błędów JS ' + JSON.stringify(errs));
  await b.close(); console.log(bad ? '✖ błędów: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
