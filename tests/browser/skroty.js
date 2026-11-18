// v54.931: skróty klawiszowe jak w OGL (I/O, A, R, 2–9, 0, Q, P, S/L/F, Enter) + pasek na telefonie + wyłącznik.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const PL = { 111: ['Alfa', '1:100:5', 3000000, 1000000, 500000], 222: ['Beta', '2:200:8', 2000000, 500000, 200000], 333: ['Gamma', '3:300:3', 100, 100, 100] };
const SH = { 202: 1000, 203: 2000, 210: 50, 215: 10, 219: 30 };
const page = (url) => { const u = new URL(url); if (/serverData\.xml/.test(u.pathname)) return null; const cp = u.searchParams.get('cp') || '111', comp = u.searchParams.get('component') || 'overview', P = PL[cp] || PL[111];
  const fleet = comp === 'fleetdispatch' ? '<div id="fleet1"><ul id="technologies">' + Object.keys(SH).map(id => '<li class="technology" data-technology="' + id + '"><span class="amount" data-value="' + SH[id] + '">' + SH[id] + '</span><input name="ship_' + id + '" value=""></li>').join('') + '</ul>'
    + '<a id="sendall" href="#" onclick="event.preventDefault();document.querySelectorAll(\'#technologies li\').forEach(l=>l.querySelector(\'input\').value=l.querySelector(\'.amount\').getAttribute(\'data-value\'))">all</a>'
    + '<button id="continueToFleet2" onclick="document.getElementById(\'fleet2\').style.display=\'block\'">Dalej</button></div>'
    + '<div id="fleet2" style="display:none"><input id="galaxy" value="' + (u.searchParams.get('galaxy') || '') + '"><input id="system" value="' + (u.searchParams.get('system') || '') + '"><input id="position" value="' + (u.searchParams.get('position') || '') + '">'
    + '<input id="metal"><input id="crystal"><input id="deuterium"><a id="allresources" href="#" onclick="event.preventDefault();document.getElementById(\'metal\').value=' + P[2] + ';document.getElementById(\'crystal\').value=' + P[3] + ';document.getElementById(\'deuterium\').value=' + (P[4] - 1000) + '">max</a>'
    + '<button id="sendFleet" onclick="location.href=location.href">Wyślij</button></div>' : '';
  return '<!doctype html><html><head><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-universe-speed" content="1"><meta name="ogame-planet-coordinates" content="' + P[1] + '"><meta name="ogame-planet-type" content="planet"></head><body id="' + comp + '" style="background:#111">'
    + '<div id="characterclass"><div class="sprite characterclass medium explorer"></div></div>'
    + '<div id="resources_metal" data-raw="' + P[2] + '"></div><div id="resources_crystal" data-raw="' + P[3] + '"></div><div id="resources_deuterium" data-raw="' + P[4] + '"></div>'
    + '<div id="planetbarcomponent"><div id="planetList">' + Object.keys(PL).map(id => '<div class="smallplanet' + (id === cp ? ' hightlightPlanet' : '') + '" id="planet-' + id + '"><a class="planetlink" href="index.php?page=ingame&component=overview&cp=' + id + '"><img class="planetPic"><span class="planet-name">' + PL[id][0] + '</span><span class="planet-koords">[' + PL[id][1] + ']</span></a></div>').join('') + '</div></div>'
    + '<div id="middle">' + fleet + '</div></body></html>'; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => { const url = r.request().url(); if (/serverData\.xml/.test(url)) return r.fulfill({ contentType: 'text/xml', body: '<serverData><topScore>70000000</topScore></serverData>' });
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(url) }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('ogc_planet_style_mt', 'true'); localStorage.setItem('ogc_dt_cap', '25000'); localStorage.setItem('ogc_keys_bar', 'false'); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const key = async (k, nav) => { await p.mouse.click(5, 900); if (nav) { await Promise.all([p.waitForNavigation({ timeout: 6000 }).catch(() => null), p.keyboard.press(k)]); await p.waitForTimeout(1800); } else { await p.keyboard.press(k); await p.waitForTimeout(250); } };
  const ships = () => p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#technologies li'), l => l.getAttribute('data-technology') + ':' + (l.querySelector('input').value || 0)).join(' '));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2000);
  await key('o', true); t(/component=overview&cp=222/.test(p.url()), 'O: następna planeta, ta sama strona · ' + p.url().replace(/^.*\?/, ''));
  await key('i', true); t(/cp=111/.test(p.url()), 'I: poprzednia planeta · ' + p.url().replace(/^.*\?/, ''));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1500);
  await key('a'); t(await ships() === '202:1000 203:2000 210:50 215:10 219:30', 'A: wszystkie statki · ' + await ships());
  await key('3'); t(await ships() === '202:334 203:667 210:17 215:4 219:10', '3: 1/3 statków · ' + await ships());
  await key('r'); t(await ships() === '202:666 203:1333 210:33 215:6 219:20', 'R: odwrócenie wyboru · ' + await ships());
  await key('0'); t(await ships() === '202:0 203:0 210:0 215:0 219:0', '0: wyzerowanie · ' + await ships());
  await key('q'); t(await ships() === '202:0 203:180 210:0 215:0 219:0', 'Q: DT na wszystkie surowce (4,5M / 25 000 = 180) · ' + await ships());
  await key('Enter'); t(await p.evaluate(() => document.getElementById('fleet2').style.display === 'block'), 'Enter: Dalej (krok 1 → 2)');
  await key('a'); const r1 = await p.evaluate(() => ['metal', 'crystal', 'deuterium'].map(i => document.getElementById(i).value).join('/'));
  t(r1 === '3000000/1000000/499000', 'A na kroku 2: maksimum surowców (przycisk gry) · ' + r1);
  await key('2'); const r2 = await p.evaluate(() => ['metal', 'crystal', 'deuterium'].map(i => document.getElementById(i).value).join('/'));
  t(r2 === '1500000/500000/250000', '2 na kroku 2: połowa surowców · ' + r2);
  await key('Enter'); t(await p.evaluate(() => document.getElementById('fleet2').style.display === 'block' && !window.__sentByScript), 'Enter na kroku 2 nic nie wysyła');
  // L: ekspedycja DT — TOP1 70M → próg 900 / 3,6M; Odkrywca ×3; prędkość 1 → 10,8M / 25 000 = 432 DT; +1 sonda, +1 Pionier, +1 Pancernik
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1500);
  await key('l', true); const ex = await ships();
  t(/galaxy=1&system=100&position=16&type=1&mission=15/.test(p.url()) && ex === '202:0 203:432 210:1 215:1 219:1', 'L: ekspedycja DT (pozycja 16, misja 15, 432 DT + sonda + Pionier + Pancernik) · ' + ex + ' · ' + p.url().replace(/^.*\?/, ''));
  await key('s', true); t(await ships() === '202:1000 203:0 210:1 215:1 219:1', 'S: ekspedycja MT (2160 potrzebnych, jest 1000 → wszystkie) · ' + await ships());
  await key('f', true); t(await ships() === '202:0 203:0 210:1 215:1 219:30', 'F: ekspedycja Pionierami (bez dodatkowego Pioniera) · ' + await ships());
  // P: powtórz ostatnią flotę
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111&galaxy=2&system=200&position=8&type=1&mission=4'); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('li[data-technology="203"] input').value = '77'; document.getElementById('continueToFleet2').click(); document.getElementById('metal').value = '1234'; });
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]); await p.waitForTimeout(1200);
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1500);
  await key('p', true); const rp = await ships(); await key('Enter'); await p.waitForTimeout(1200); const rm = await p.evaluate(() => document.getElementById('metal').value);
  t(/galaxy=2&system=200&position=8&type=1&mission=4/.test(p.url()) && rp === '202:0 203:77 210:0 215:0 219:0' && rm === '1234', 'P: powtórzenie ostatniej floty (cel, misja, statki, ładunek) · ' + rp + ' · metal ' + rm);
  // wyłącznik i pasek
  await p.evaluate(() => { localStorage.setItem('ogc_keys_on', 'false'); localStorage.setItem('ogc_keys_bar', 'true'); });
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1800);
  await key('a'); t(await ships() === '202:0 203:0 210:0 215:0 219:0', 'klawiatura wyłączona w Opcjach — A nic nie robi');
  const bar = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#ogc-keys [data-k]'), x => x.getAttribute('data-k')).join(','));
  t(bar === 'i,o,a,r,2,q,p,s,l,f,enter', 'pasek przycisków na Flocie (telefon) · ' + bar);
  await p.evaluate(() => document.querySelector('#ogc-keys [data-k="a"]').click()); await p.waitForTimeout(250);
  t(await ships() === '202:1000 203:2000 210:50 215:10 219:30', 'przycisk A z paska działa · ' + await ships());
  // v54.937: jeden przełącznik — tryb MT wyłączony: brak skrótów, paska i panelu Floty
  await p.evaluate(() => { localStorage.setItem('ogc_keys_on', 'true'); localStorage.setItem('ogc_planet_style_mt', 'false'); });
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(1800);
  await key('a'); const off = await p.evaluate(() => ({ bar: !!document.getElementById('ogc-keys'), box: !!document.getElementById('ogc-fleetbox') }));
  t(await ships() === '202:0 203:0 210:0 215:0 219:0' && !off.bar && !off.box, 'tryb MT wyłączony: skróty, pasek i panel Floty nie działają (zostaje OGL) · ' + JSON.stringify(off));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
