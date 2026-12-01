// v54.943: lista planet zostaje z OGL / gry — Multitool dokłada paski zapełnienia magazynów (żółty ≥90 %, czerwony pełny), dymek, wyłącznik.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const u = (n, s) => '<span class="ogl_unit"><span>' + n + '</span><span class="ogl_suffix">' + s + '</span></span>';
const ogl = (id, nm, co, m, c, d) => '<div class="smallplanet" id="planet-' + id + '"><a class="planetlink" href="?cp=' + id + '"><img class="planetPic"><span class="planet-name">' + nm + '</span><span class="planet-koords"><span class="ogl_hidden">[</span>' + co + '<span class="ogl_hidden">]</span></span>'
  + '<div class="ogl_available"><span class="ogl_metal">' + u(m[0], m[1]) + '</span><span class="ogl_crystal">' + u(c[0], c[1]) + '</span><span class="ogl_deut">' + u(d[0], d[1]) + '</span></div></a>'
  + '<a class="moonlink" href="?cp=' + (id + 50) + '"><img class="icon-moon"><div class="ogl_available"><span class="ogl_metal">' + u('0', '') + '</span><span class="ogl_crystal">' + u('0', '') + '</span><span class="ogl_deut">' + u('98', '') + '</span></div></a></div>';
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="5:125:8"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="resources_metal" data-raw="1600000000">1.600.000.000</div><div id="resources_crystal" data-raw="269200000">269.200.000</div><div id="resources_deuterium" data-raw="482800000">482.800.000</div>'
  + '<div id="planetbarcomponent"><div id="planetList" style="width:220px"><div class="ogl_topbar"><i>conversion_path</i></div>'
  + ogl(111, 'Mysteryland', '5:125:8', ['1.6', 'G'], ['269.2', 'M'], ['482.8', 'M']) + ogl(222, 'Chivas', '4:253:8', ['61.5', 'M'], ['21.1', 'M'], ['7.2', 'M'])
  + ogl(444, 'Bez danych', '6:123:8', ['5.1', 'M'], ['837.7', 'k'], ['768.1', 'k']) + '<div class="smallplanet" id="planet-333"><a class="planetlink" href="?cp=333"><span class="planet-name">Gra</span><span class="planet-koords">[6:121:8]</span></a></div>'
  + '</div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1');
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[5:125:8]': { m: 1.6e9, c: 2.692e8, d: 4.828e8, prodM: 1e6, cap: { m: 1.7e9, c: 1.0e9, d: 5.0e8 }, ts: Date.now() }, '[4:253:8]': { m: 61.5e6, c: 21.1e6, d: 7.2e6, prodC: 50000, bld: { 22: 10, 23: 7, 24: 9 }, ts: Date.now() }, '[4:253:8]m': { isMoon: true, bld: { 22: 1, 23: 1, 24: 1 } }, '[6:121:8]': { m: 5e5, c: 9e5, d: 1e5, bld: { 22: 1, 23: 1, 24: 1 }, ts: Date.now() } })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => { const bar = (sel) => { const e = document.querySelector(sel + ' > .ogc-sb'); return e ? { w: e.querySelector('b').style.width, cl: e.className.replace('ogc-sb', '').trim() } : null; };
    return { mt: !!document.getElementById('ogc-planets'), top: !!document.querySelector('#planetList > .ogl_topbar'), m1: bar('#planet-111 a.planetlink .ogl_metal'), d1: bar('#planet-111 a.planetlink .ogl_deut'), c1: bar('#planet-111 a.planetlink .ogl_crystal'),
      m2: bar('#planet-222 a.planetlink .ogl_metal'), tip: (document.querySelector('#planet-111 a.planetlink .ogl_metal') || {}).title, moon: bar('#planet-222 a.moonlink .ogl_deut'), game: (document.querySelector('#planet-333 .ogc-store') || {}).outerHTML || '' }; });
  const hh = await p.evaluate(() => ({ cls: document.body.classList.contains('ogc-pl-store'), css: [...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(r => /#planetList \.smallplanet/.test(r.selectorText || '') && /48px/.test(r.cssText)); } catch (e) { return false; } }) }));
  t(hh.cls && hh.css, 'wiersze planet OGL wyższe (48 px), żeby liczby z paskami się mieściły');
  // [55.002] znaczek na księżycu ze statkami (ogc_fleet_by_planet, klucz „[g:s:p]m”)
  const mf = await p.evaluate(async () => { const keep = localStorage.getItem('ogc_fleet_by_planet');
    localStorage.setItem('ogc_fleet_by_planet', JSON.stringify({ '[5:125:8]m': { 203: 1500, 210: 2 }, '[5:125:8]': { 203: 9 } }));
    window.__App.PlanetList.decorate(); await new Promise(r => setTimeout(r, 50));
    const ms = [...document.querySelectorAll('#planetList a.moonlink')].map(a => { const b = a.querySelector('.ogc-moonfleet'); return b ? b.textContent + '|' + b.title.split('\n').length : '-'; });
    if (keep == null) localStorage.removeItem('ogc_fleet_by_planet'); else localStorage.setItem('ogc_fleet_by_planet', keep); window.__App.PlanetList.decorate(); return ms; });
  t(mf.filter(x => x !== '-').length === 1 && mf.some(x => /^1\.5k\|3$/.test(x)), 'księżyc ze statkami: znaczek „1.5k”, w dymku 2 typy; inne księżyce bez znaczka · ' + JSON.stringify(mf));
  t(!r.mt && r.top, 'lista planet OGL zostaje (bez listy MT, pasek OGL nietknięty)');
  t(r.m1 && r.m1.w === '94%' && r.m1.cl === 'warn' && r.d1 && r.d1.w === '97%' && r.d1.cl === 'warn' && r.c1 && r.c1.w === '27%' && r.c1.cl === '', 'paski pod liczbami OGL: metal 1,6G / 1,7G = 94 % (żółty), deuter 97 %, kryształ 27 % · ' + JSON.stringify([r.m1, r.c1, r.d1]));
  t(r.m2 && r.m2.cl === 'full' && r.m2.w === '100%', 'pojemność z poziomu magazynu (Imperium): Chivas metal pełny (czerwony) · ' + JSON.stringify(r.m2));
  t(/Metal: 1,60 mld \/ 1,70 mld \(94%\) · pełny za 4d [34]g/.test(r.tip || ''), 'dymek: stan / pojemność / za ile pełny · ' + r.tip);
  t(r.moon && r.moon.w === '0%', 'księżyc: pasek z liczby OGL (98 deuteru) i magazynów księżyca · ' + JSON.stringify(r.moon));
  const nd = await p.evaluate(() => { const e = document.querySelector('#planet-444 a.planetlink .ogl_metal'); return { bar: !!e.querySelector('.ogc-sb.none'), tip: e.title }; });
  t(await p.evaluate(() => !document.querySelector('#planet-222 a.moonlink .ogl_metal .ogc-sb, #planet-222 a.moonlink .ogl_crystal .ogc-sb') && !!document.querySelector('#planet-222 a.moonlink .ogl_deut .ogc-sb')), 'księżyc: pasek tylko przy surowcu, który tam jest (deuter 98), przy zerach bez paska');
  t(await p.evaluate(() => !document.querySelector('#planet-444 a.moonlink .ogc-sb, #planet-111 a.moonlink .ogc-sb')), 'księżyc bez znanej pojemności: bez paska (bez kropek)');
  t(nd.bar && /Podgląd imperium/.test(nd.tip), 'planeta bez pojemności: szary pasek z podpowiedzią (Podgląd imperium) · ' + nd.tip);
  await p.evaluate(() => { const s = document.querySelector('#planet-111 a.planetlink .ogl_metal'); for (let i = 0; i < 6; i++) setTimeout(() => { s.innerHTML = '<span class="ogl_unit"><span>1.6</span><span class="ogl_suffix">G</span></span>'; }, i * 150); }); await p.waitForTimeout(1500);
  t(await p.evaluate(() => !!document.querySelector('#planet-111 a.planetlink .ogl_metal > .ogc-sb')), 'OGL przerysowuje liczby co chwilę → pasek i tak wraca (nie czeka na ciszę)');
  t(/ogc-store/.test(r.game) && (r.game.match(/ogc-sb/g) || []).length === 3, 'planeta bez OGL: trzy paski pod nazwą');
  if (process.env.SHOT) await p.locator('#planetList').screenshot({ path: process.env.SHOT });
  // [v54.986] przy OGL pasek liczony z NASZEGO stanu i wydobycia — liczba OGL go nie zmienia; nowy zapis stanu (np. po wejściu na planetę) już tak
  await p.evaluate(() => { document.querySelector('#planet-111 a.planetlink .ogl_metal').innerHTML = '<span class="ogl_unit"><span>1.7</span><span class="ogl_suffix">G</span></span>'; }); await p.waitForTimeout(800);
  const own1 = await p.evaluate(() => { const e = document.querySelector('#planet-111 a.planetlink .ogl_metal > .ogc-sb'); return e ? e.className + ' ' + e.querySelector('b').style.width : ''; });
  await p.evaluate(() => { const R = JSON.parse(localStorage.getItem('ogc_planet_resources')); R['[5:125:8]'].m = 1.7e9; R['[5:125:8]'].ts = Date.now(); localStorage.setItem('ogc_planet_resources', JSON.stringify(R)); }); await p.waitForTimeout(2600);
  t(/warn 94%/.test(own1) && await p.evaluate(() => { const e = document.querySelector('#planet-111 a.planetlink .ogl_metal > .ogc-sb'); return !!e && e.classList.contains('full'); }), 'z OGL: pasek z naszego wydobycia (liczba OGL 1,7G go nie zmienia: ' + own1 + '), nowy zapis stanu 1,7G → pełny');
  await p.evaluate(() => { localStorage.setItem('ogc_pl_store', 'false'); window.__App.PlanetList.decorate(); });
  t(await p.evaluate(() => !document.querySelector('.ogc-sb, .ogc-store')), 'wyłącznik w Opcjach usuwa paski');
  // v54.946: wejście na planetę uzupełnia zapis (nie gubi poziomów budynków / pojemności z Imperium)
  const keep = await p.evaluate(() => { const R = JSON.parse(localStorage.getItem('ogc_planet_resources')); R['[5:125:8]'].bld = { 22: 12, 23: 9 }; R['[5:125:8]'].name = 'Mysteryland'; localStorage.setItem('ogc_planet_resources', JSON.stringify(R));
    try { window.__App.Features.Passive.readCurrentPlanetResources(); } catch (e) { return 'ERR ' + e.message; } const r = JSON.parse(localStorage.getItem('ogc_planet_resources'))['[5:125:8]']; return { bld: r.bld, cap: !!r.cap, name: r.name, m: r.m }; });
  t(keep && keep.bld && keep.bld['22'] === 12 && keep.cap && keep.name === 'Mysteryland', 'odczyt surowców planety nie kasuje poziomów magazynów, pojemności i nazwy · ' + JSON.stringify(keep));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
