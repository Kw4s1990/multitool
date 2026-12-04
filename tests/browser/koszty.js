// [55.199] Panel kosztów i braków w oknie szczegółów budowy: koszt, stan planety, brak / zostaje, MSU, czas z produkcji, magazyn, statki × liczba.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="112"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="left"><div id="links"><div class="ogl_miniStats"><h3>stary</h3></div></div><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=overview"><span class="textlabel">p</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><div id="technologydetails_wrapper"><div id="technologydetails_content"><div id="technologydetails"><div class="content"><div class="information"><span class="level" value="45"></span></div><div class="costs"><ul><li class="resource metal icon insufficient" data-value="2000000">2Mln</li><li class="resource crystal icon" data-value="500000">500k</li><li class="resource deuterium icon" data-value="400000">400k</li></ul></div><input id="build_amount" value="1"></div></div></div></div></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1500000, c: 900000, d: 400000, prodM: 100000, prodC: 50000, prodD: 20000, cap: { m: 1800000, c: 5000000, d: 5000000 }, ts: Date.now() } })); new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=supplies'); await p.waitForTimeout(2500);
  const txt = () => p.evaluate(() => { const e = document.getElementById('ogc-cp'); return e ? e.textContent.replace(/\s+/g, ' ') : ''; });
  let x = await txt(); t(/^45\s?44\s?45/.test(x), 'panel pod kosztami: nagłówek kolumn „45 · 44 → 45” + globus (' + x.slice(0, 60) + ')');
  t(await p.evaluate(() => document.querySelectorAll('#ogc-cp .r').length) === 4, 'wiersze: metal, kryształ, deuter i MSU');
  t(/−500k/.test(x) && await p.evaluate(() => document.querySelectorAll('#ogc-cp .c.ok svg').length) === 2, 'brak metalu −500k, kryształ i deuter: ✓ (' + x + ')');
  t(await p.evaluate(() => !!document.querySelector('#ogc-cp .c.miss') && !!document.querySelector('#ogc-cp .c.ok')), 'braki czerwone, zapas zielony');
t(await p.evaluate(() => { const c = document.querySelector('#ogc-cp .c.miss'); return !!c && /^\d+$/.test(c.getAttribute('data-copy') || ''); }), 'brak ma data-copy (klik kopiuje ilość)');
  t(/MSU[^]*5g 0min/.test(x), 'czas z produkcji: brak 500k przy 100k/h = 5g ('  + x.slice(-40) + ')');
  t(/magazyn za mały: Metal/.test(x), 'ostrzeżenie: magazyn metalu 1,8M < koszt 2M');
  await p.evaluate(() => { const w = document.createElement('div'); w.className = 'ogl_costsWrapper'; w.textContent = 'OGL'; document.querySelector('#technologydetails .costs').appendChild(w); window.__App.CostPanel.render(); });
  t(await p.evaluate(() => !document.getElementById('ogc-cp') && getComputedStyle(document.querySelector('.ogl_costsWrapper')).display !== 'none'), 'gdy działa OGLight: nasz panel ustępuje, panel OGL widoczny (bez dubli)');
  await p.evaluate(() => { document.querySelector('.ogl_costsWrapper').remove(); window.__App.CostPanel.render(); });
  await p.evaluate(() => { const i = document.getElementById('build_amount'); i.value = '2'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(300);
  x = await txt(); t(/−2,50M/.test(x), 'liczba w polu zmienia koszt (×2: brak 2,50M) ' + x.slice(0, 90));
  await p.evaluate(() => { document.getElementById('technologydetails_content').innerHTML = '<div id="technologydetails"><div class="content"><div class="costs"><ul><li class="resource metal" data-value="100">100</li></ul></div></div></div>'; }); await p.waitForTimeout(400);
  t(await p.evaluate(() => !!document.querySelector('#technologydetails #ogc-cp') && document.querySelector('#ogc-cp').nextElementSibling.classList.contains('costs')), 'po wybraniu innej pozycji panel odtwarza się w nowych kosztach');
  await p.evaluate(() => { localStorage.setItem('ogc_costpanel', '0'); window.__App.CostPanel.render(); });
  t(await p.evaluate(() => !document.getElementById('ogc-cp')), 'wyłączenie (ogc_costpanel = 0) usuwa panel');
  await p.evaluate(() => { localStorage.setItem('ogc_costpanel', '1'); document.getElementById('technologydetails_content').innerHTML = '<div id="technologydetails" data-technology-id="2"><div class="sprite sprite_large"></div><div class="content"><div class="information"><span class="level" data-value="40"></span></div><div class="costs"><ul><li class="resource metal" data-value="1000000">1M</li><li class="resource crystal" data-value="500000">500k</li></ul><ul class="narrow"><li class="build_duration"><span class="value">4g 50sek. (-0%)</span></li></ul></div></div></div>'; window.__App.CostPanel.render(); });
  const lv = await p.evaluate(() => ({ bar: [...document.querySelectorAll('.ogc-act i')].map(i => i.getAttribute('data-a')).join(','), h: document.querySelector('#ogc-cp .h').textContent.replace(/\s+/g, ' ') }));
  t(/prev,reset,next/.test(lv.bar) && /^\s*40\s*39\s*40/.test(lv.h), 'pasek przycisków: poprzedni / zerowanie / następny; nagłówek 40 · 39 → 40 (' + lv.bar + ' | ' + lv.h + ')');
  await p.evaluate(() => { document.querySelector('.ogc-act i[data-a="next"]').click(); });
  const l2 = await p.evaluate(() => ({ h: document.querySelector('#ogc-cp .h').textContent.replace(/\s+/g, ' '), v: [...document.querySelectorAll('#ogc-cp .r')[0].querySelectorAll('.c')].map(c => c.getAttribute('title')) }));
  t(/^\s*41\s*39\s*41/.test(l2.h) && parseInt(l2.v[1].replace(/\s/g, ''), 10) > parseInt(l2.v[0].replace(/\s/g, ''), 10) && parseInt(l2.v[0].replace(/\s/g, ''), 10) > 1000000, 'następny poziom: koszt poziomu 41 i suma 40+41 rosną (' + l2.h + ' ' + l2.v.join('/') + ')');
  t(await p.evaluate(() => { const f = document.querySelector('#ogc-cp .f').textContent; return /\(-0%\)/.test(f) && !/4g 50sek/.test(f); }), 'czas budowy przeliczany dla wyższego poziomu (bez data-value)');
  await p.evaluate(() => { document.querySelector('.ogc-act i[data-a="reset"]').click(); });
  t(await p.evaluate(() => /^\s*40\s*39\s*40/.test(document.querySelector('#ogc-cp .h').textContent.replace(/\s+/g, ' '))), 'zerowanie wraca do poziomu 40');
  await p.evaluate(() => { const d = document.getElementById('technologydetails'); d.style.position = 'relative'; const w = document.createElement('div'); w.className = 'build-it_wrap'; w.style.cssText = 'position:absolute;left:230px;top:0;width:120px;height:400px'; d.appendChild(w); window.__App.CostPanel.render(); });
  const fw = await p.evaluate(() => { const e = document.getElementById('ogc-cp'), r = e.getBoundingClientRect(), w = document.querySelector('.build-it_wrap').getBoundingClientRect(); return { w: Math.round(r.width), over: r.right > w.left + 0.5, ow: e.style.width }; });
  t(fw.w < 262 && fw.w >= 200 && !fw.over, 'panel zwęża się, gdy obok stoi przycisk budowy (' + JSON.stringify(fw) + ')');
  { const r = await p.evaluate(() => { const CP = window.__App.CostPanel; const keep = CP._cur; const sh = (() => { CP._cur = { id: '219', key: '219', to: 1, T: 1, off: 0, amt: 1, units: true, lvlSel: false }; CP.act('list'); const q = document.getElementById('ogc-goal-pop'); const r = !!q && q.querySelector('.ogc-gp-in').placeholder === 'ile?'; if (q) q.remove(); return r; })(); CP._cur = { id: '401', key: '401', to: 1, T: 1, off: 0, amt: 1, units: true, lvlSel: false }; CP.act('list'); const pop = document.getElementById('ogc-goal-pop'); const o = { ship: sh, pop: !!pop, opts: pop ? [...pop.querySelectorAll('.ogc-gp-opt')].map(x => x.textContent).join(',') : '', ph: pop && pop.querySelector('.ogc-gp-in') ? pop.querySelector('.ogc-gp-in').placeholder : '' }; if (pop) pop.remove(); CP._cur = keep; return o; });
    t(r.ship && r.pop && r.opts === '+10,+50,+100' && r.ph === 'ile?', '[55.275] karta obrony: Dodaj do Celów pyta o liczbę sztuk (' + JSON.stringify(r) + ')'); }
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();