// v54.932: Flota — „Potrzebne statki”, limity „zostaw na planecie” (per planeta), ekspedycje: losowy układ ±N i po kolei przez planety (sloty, Esc).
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
    + '<div id="slots"><div class="fleft"><span>Floty:</span> 3/12</div><div class="fleft"><span>Ekspedycje:</span> ' + (cp === '333' ? 5 : 1) + '/5</div></div>'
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
  const F = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=';
  await p.goto(F + '111'); await p.waitForTimeout(1800);
  const fb = await p.evaluate(() => { const el = document.getElementById('ogc-fleetbox'); return el ? { txt: el.textContent, before: el.nextElementSibling && el.nextElementSibling.id } : null; });
  t(fb && /DT 180/.test(fb.txt) && /MT 900/.test(fb.txt) && /Pionier 450/.test(fb.txt) && /Recykler 225/.test(fb.txt) && fb.before === 'technologies', 'panel Floty: potrzebne statki na 4,5 mln (DT 180 · MT 900 · Pionier 450 · Recykler 225) · ' + (fb && fb.txt.slice(0, 90)));
  await p.evaluate(() => document.querySelector('#ogc-fleetbox [data-fb="need:202"]').click()); await p.waitForTimeout(200);
  t(/202:900/.test(await ships()), 'klik „MT 900” ustawia 900 MT · ' + await ships());
  await p.evaluate(() => document.querySelector('#ogc-fleetbox [data-fb="toggle"]').click()); await p.waitForTimeout(300);
  await p.evaluate(() => { const set = (k, v) => { const i = document.querySelector('#ogc-fleetbox [data-fbk="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }; set('s:203', '500'); set('s:210', '49'); set('r:2', '100000'); });
  const kp = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_keep'))); t(kp['111'] && kp['111'].ships['203'] === 500 && kp['111'].ships['210'] === 49 && kp['111'].res[2] === 100000 && !kp['222'], 'limity zapisane osobno dla planety (cp 111) · ' + JSON.stringify(kp));
  await key('0'); await key('a'); t(await ships() === '202:1000 203:1500 210:1 215:10 219:30', 'A z limitem: DT 2000 − 500, sondy 50 − 49 · ' + await ships());
  await key('Enter'); await key('a'); await p.waitForTimeout(400); const rs = await p.evaluate(() => ['metal', 'crystal', 'deuterium'].map(i => document.getElementById(i).value).join('/'));
  t(rs === '3000000/1000000/400000', 'A na kroku 2: maksimum surowców przycięte do limitu deuteru (500k − 100k) · ' + rs);
  // losowy układ ±5
  await p.evaluate(() => localStorage.setItem('ogc_expe_cfg', JSON.stringify({ range: 5, chain: true })));
  await p.goto(F + '111'); await p.waitForTimeout(1500);
  await key('l', true); const u1 = new URL(p.url()), sys = +u1.searchParams.get('system');
  t(sys >= 95 && sys <= 105 && sys !== 100 && u1.searchParams.get('position') === '16' && u1.searchParams.get('mission') === '15', 'L: układ losowy w ±5 (nie bieżący), pozycja 16 · system ' + sys);
  t(/203:432 210:1 215:1 219:1/.test(await ships()), 'L: 432 DT + sonda + Pancernik + Pionier (sondy po limicie: 1) · ' + await ships());
  // po kolei: Wyślij na Alfie → Flota Bety i od razu ekspedycja
  await p.evaluate(() => document.getElementById('continueToFleet2').click());
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]);
  await p.waitForURL(/cp=222.*mission=15/, { timeout: 9000 }).catch(() => null); await p.waitForTimeout(1500);
  const u2 = p.url(), ch2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_expe_chain')));
  t(/cp=222/.test(u2) && /position=16/.test(u2) && /mission=15/.test(u2) && /203:432/.test(await ships()) && ch2 && ch2.from === '222' && ch2.first === '111', 'po Wyślij: Flota Bety i od razu ekspedycja DT · ' + u2.replace(/^.*\?/, ''));
  // Gamma ma 5/5 slotów → koniec
  await p.evaluate(() => document.getElementById('continueToFleet2').click());
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]);
  await p.waitForURL(/cp=333/, { timeout: 9000 }).catch(() => null); await p.waitForTimeout(2500);
  const s3 = await p.evaluate(() => ({ u: location.href, ch: localStorage.getItem('ogc_expe_chain'), sh: Array.prototype.map.call(document.querySelectorAll('#technologies li input'), i => i.value || 0).join(',') }));
  t(/cp=333/.test(s3.u) && !/mission=15/.test(s3.u) && (s3.ch === null || s3.ch === 'null') && /^0(,0)*$/.test(s3.sh), 'Gamma: sloty ekspedycji 5/5 → koniec, nic nie wypełnione · ' + s3.u.replace(/^.*\?/, ''));
  // Esc zatrzymuje
  await p.evaluate(() => localStorage.setItem('ogc_expe_chain', JSON.stringify({ ship: 203, first: '111', from: '111', ts: Date.now() })));
  await key('Escape'); t(await p.evaluate(() => localStorage.getItem('ogc_expe_chain') === 'null' || !localStorage.getItem('ogc_expe_chain')), 'Esc zatrzymuje ekspedycje po kolei');
  // ⚙ Opcje: pola ekspedycji
  await p.evaluate(() => { localStorage.setItem('ogc_expe_cfg', JSON.stringify({ range: 0, chain: false })); });
  await p.goto(F + '111'); await p.waitForTimeout(1500);
  await key('l', true); t(+new URL(p.url()).searchParams.get('system') === 100 && !(await p.evaluate(() => localStorage.getItem('ogc_expe_chain') && localStorage.getItem('ogc_expe_chain') !== 'null')), 'zasięg 0 i bez „po kolei”: bieżący układ, bez łańcucha');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
