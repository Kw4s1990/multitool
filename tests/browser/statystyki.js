// [55.183] Statystyki (ranking graczy): 📌 przy nicku, kolor gracza, karta gracza po najechaniu na nick (jak w galaktyce).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const tr = (pos, id, name) => `<tr id="position${id}"><td class="position">${pos}</td><td class="movement"></td><td class="name"><div class="highscoreNameFieldWrapper"><div class="highscoreNameAndTitleHolder"><div class="highscoreNameHolder"><a class="dark_highlight_tablet" href="#"><span class="playername">${name}</span></a></div></div></div></td><td class="sendmsg"><div class="sendmsg_content"><a class="tooltipRel icon" rel="actionsForUser_${id}"><span class="icon icon_info"></span></a><div id="actionsForUser_${id}"><div class="tooltipRow"><a class="actionBtn"><span class="icon icon_chat"></span></a></div><div class="tooltipRow"><a class="overlay actionBtn"><span class="icon icon_user"></span></a></div></div></div></td><td class="score">1</td></tr>`;
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="highscore"><div id="left"><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=highscore"><span class="textlabel">s</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="contentWrapper"><div id="inhalt"><table id="ranks"><tbody>${tr(101, 101, 'kulka')}${tr(102, 102, 'Tadzio')}</tbody></table></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await ctx.route('**/api/*.xml*', r => { const u = r.request().url(); r.fulfill({ contentType: 'text/xml', body: /players/.test(u) ? '<players><player id="101" name="kulka"/><player id="102" name="Tadzio"/></players>' : /universe/.test(u) ? '<universe><planet id="9" player="101" name="a" coords="4:322:4"/><planet id="6" player="102" name="d" coords="1:1:1"/></universe>' : '<highscore timestamp="1796000000"><player position="12" id="101" score="1234567"/></highscore>' }); });
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=highscore'); await p.waitForTimeout(4000);
  t(await p.evaluate(() => document.querySelectorAll('#ranks .ogc-pin').length) === 2, '📌 przy każdym nicku w rankingu');
  await p.evaluate(() => document.querySelector('#ranks tr:nth-child(2) .ogc-pin').click()); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('#ogc-tagpal button[data-f="star"]').click()); await p.waitForTimeout(250);
  const pins = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gal_pins') || '{}'));
  t(!!pins.Tadzio && await p.evaluate(() => document.querySelector('#ranks tr:nth-child(2) td.name').classList.contains('ogc-pinned')), 'przypięcie w rankingu: zapis i pasek');
  await p.evaluate(() => document.querySelector('#ranks tr:nth-child(1) .playername').dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))); await p.waitForTimeout(900);
  const cd = await p.evaluate(() => { const c = document.getElementById('ogc-card'); return c ? { h: c.querySelector('h4').textContent, rows: c.querySelectorAll('.pr').length, pcs: c.querySelectorAll('.pc i').length } : null; });
  t(cd && /kulka/.test(cd.h) && /12/.test(cd.h) && cd.rows === 1 && cd.pcs === 12, 'karta gracza po najechaniu na nick w rankingu ' + JSON.stringify(cd));
  await p.evaluate(() => document.querySelector('#ogc-card [data-pc="red"]').click()); await p.waitForTimeout(300);
  t(await p.evaluate(() => document.querySelector('#ranks tr:nth-child(1) td.name').classList.contains('ogc-ptint')), 'kolor gracza podświetla nick w rankingu');
  await p.evaluate(() => { document.querySelector('#ranks tbody').insertAdjacentHTML('beforeend', '<tr id="position103"><td class="position">103</td><td class="movement"></td><td class="name"><div class="highscoreNameHolder"><span class="playername">Nowy</span></div></td><td class="sendmsg"></td><td class="score">1</td></tr>'); }); await p.waitForTimeout(400);
  t(await p.evaluate(() => document.querySelectorAll('#ranks .ogc-pin').length) === 3, 'nowe wiersze (kolejna strona rankingu) też dostają 📌');
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();
