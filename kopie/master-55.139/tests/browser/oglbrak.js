// [55.115] Odporność na brak / zmiany OGLight: strona BEZ elementów ogl_* (własne paski MT, hasOGL() === false)
// oraz ze sztucznym DOM OGLight (hasOGL() === true, body.ogc-pl-store). Bez błędów JS przez ok. 20 s.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const u = (n, s) => '<span class="ogl_unit"><span>' + n + '</span><span class="ogl_suffix">' + s + '</span></span>';
const mkPage = (withOgl) => '<!doctype html><html><head><meta charset="utf-8"><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="5:125:8"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="resourcesbar"></div>'
  + '<div id="planetbarcomponent"><div id="planetList" style="width:220px"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?cp=111"><img class="planetPic"><span class="planet-name">Baal</span><span class="planet-koords">[5:125:8]</span>'
  + (withOgl ? '<div class="ogl_available"><span class="ogl_metal">' + u('1.6', 'G') + '</span><span class="ogl_crystal">' + u('269.2', 'M') + '</span><span class="ogl_deut">' + u('482.8', 'M') + '</span></div>' : '') + '</a></div></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  for (const withOgl of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }), html = mkPage(withOgl);
    await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
    await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1');
        localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[5:125:8]': { m: 1.6e9, c: 2.692e8, d: 4.828e8, prodM: 1e6, cap: { m: 1.7e9, c: 1.0e9, d: 5.0e8 }, ts: Date.now() } })); }
      window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const tag = withOgl ? '[z OGL] ' : '[bez OGL] ';
    await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(20000);
    const r = await p.evaluate(() => ({ has: window.__App.Utils.hasOGL(), cls: document.body.classList.contains('ogc-pl-store'), store: document.querySelectorAll('#planet-111 a.planetlink .ogc-store .ogc-sb').length,
      oglBars: document.querySelectorAll('#planet-111 a.planetlink .ogl_available .ogc-sb').length, evt: !!document.querySelector('#eventContent.ogc-evt-own') }));
    if (!withOgl) { t(r.has === false, tag + 'hasOGL() === false'); t(!r.cls, tag + 'brak body.ogc-pl-store'); t(r.store === 3 && r.oglBars === 0, tag + 'lista planet: 3 własne paski pod nazwą · ' + JSON.stringify(r)); }
    else { t(r.has === true, tag + 'hasOGL() === true'); t(r.cls, tag + 'body.ogc-pl-store ustawione'); t(r.oglBars === 3 && r.store === 0, tag + 'paski pod liczbami OGL (3), bez wiersza MT · ' + JSON.stringify(r)); }
    t(!errs.length, tag + (errs.length ? 'BŁĘDY JS: ' + errs.join(' | ') : 'brak błędów JS (20 s)'));
    await ctx.close();
  }
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
