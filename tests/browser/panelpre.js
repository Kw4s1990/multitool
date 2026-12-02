// [55.168] Panel planet po przeładowaniu: od pierwszej klatki z pamięci (etap „pre”), bez przebudowy, lista z gry ukryta od początku.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta'], ['333', '3:300:3', 'Gamma']];
const page = (cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<style>#planetList{position:absolute;left:calc(50% + 250px);top:120px;width:200px;min-height:100px}</style><body id="overview"><div id="left"><ul id="menuTable"><li><a class="menubutton" href="?page=ingame&component=overview"><span class="textlabel">o</span></a></li></ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>overview</h2></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page((/cp=(\d+)/.exec(r.request().url()) || [])[1] || '111') }) : r.fulfill({ status: 404, body: '' }));
  // rejestrator: od document-start zapisuje, kiedy pojawił się panel, czy lista z gry była już ukryta i ile razy panel został przebudowany
  await ctx.addInitScript(() => {
    const T = window.__T = { first: null, hiddenAtFirst: null, rows: 0, rebuilds: 0, t0: performance.now(), listVisibleBeforePanel: false };
    const chk = () => { const el = document.getElementById('ogc-pp'), pl = document.getElementById('planetList');
      if (pl && !el && getComputedStyle(pl).visibility !== 'hidden' && !T.listVisibleBeforePanel) { T.listVisibleBeforePanel = true; T.dbg = [document.documentElement.className, !!document.getElementById('ogc-pp-css'), getComputedStyle(pl).visibility, Math.round(performance.now())].join('|'); }
      if (el && T.first === null) { T.first = Math.round(performance.now() - T.t0); T.hiddenAtFirst = pl ? getComputedStyle(pl).visibility === 'hidden' : null; T.rows = el.querySelectorAll('.pn .r').length; { const c = el.querySelector('.r.cur'); T.cur = c ? c.getAttribute('data-co') : null; }
        new MutationObserver(ms => { ms.forEach(m => { if (m.type === 'childList' && m.target.id === 'ogc-pp') T.rebuilds++; }); }).observe(el, { childList: true }); } };
    const loop = () => { chk(); if (performance.now() - T.t0 < 4000) requestAnimationFrame(loop); }; requestAnimationFrame(loop);   // próbkowanie klatek: to, co faktycznie widać
  });
  await ctx.addInitScript(([script, version]) => {   // jak Tampermonkey @run-at document-start: skrypt startuje od razu
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    new Function(script.replace('const App = {};', 'const App = window.__App = {};'))();
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const URL1 = 'https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111';
  await p.goto(URL1); await p.waitForTimeout(1500);
  await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[3:300:3]': '333' })); localStorage.setItem('ogc_pp_mode', 'o'); });
  await p.reload(); await p.waitForTimeout(3500);   // pierwszy odczyt: panel buduje się i zapisuje do pamięci
  const saved = await p.evaluate(() => ({ h: !!localStorage.getItem('ogc_pp_html'), c: !!localStorage.getItem('ogc_pp_css') }));
  t(saved.h && saved.c, 'panel zapisuje do pamięci HTML i CSS (dla etapu „pre”)');
  await p.reload({ waitUntil: 'commit' }); await p.waitForTimeout(3500);
  const T = await p.evaluate(() => window.__T), d = await p.evaluate(() => { const el = document.getElementById('ogc-pp'); return { rows: el ? el.querySelectorAll('.pn .r').length : 0, wired: el && el.dataset.w, cls: el && el.className }; });
  console.log('   │ ' + JSON.stringify(T) + ' · ' + JSON.stringify(d));
  t(T.first !== null && T.rows === 3, 'po przeładowaniu panel jest od razu z 3 planetami (z pamięci)');
  t(T.hiddenAtFirst === true && !T.listVisibleBeforePanel, 'lista z gry nigdy nie była widoczna przed panelem');
  t(T.rebuilds <= 1, 'panel nie przebudowuje się na oczach (zamian korpusu: ' + T.rebuilds + ')');
  t(d.wired === '1' && d.rows === 3, 'panel dostaje obsługę kliknięć po starcie skryptu');
  { // zmiana planety: ramka bieżącej od razu na nowej (zapamiętany obraz dotyczy innej planety)
    await p.evaluate(() => { window.__T2 = null; });
    await p.goto(URL1.replace('cp=111', 'cp=222'), { waitUntil: 'commit' }); await p.waitForTimeout(700);
    const c = await p.evaluate(() => { const el = document.getElementById('ogc-pp'); const on = el && el.querySelector('.r.cur'); return on ? on.getAttribute('data-co') : null; });
    const T2 = await p.evaluate(() => window.__T);
    t(c === '[2:200:8]', 'zmiana planety: aktywna ramka na nowej planecie (' + c + ')');
    t(T2.cur === '[2:200:8]', 'zmiana planety: ramka na nowej planecie już w pierwszej klatce (' + T2.cur + ')'); }
  for (const w of [1100, 1700, 1250]) {   // zmiana rozmiaru okna: panel stoi tam, gdzie lista z gry (idzie za treścią gry)
    await p.setViewportSize({ width: w, height: 1000 }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ pl: Math.round(document.getElementById('planetList').getBoundingClientRect().left), pp: Math.round(document.getElementById('ogc-pp').getBoundingClientRect().left) }));
    t(Math.abs(r.pl - r.pp) <= 2, 'okno ' + w + ' px: panel przy liście z gry ' + JSON.stringify(r)); }
  await p.evaluate(() => localStorage.setItem('ogc_pp_mode', 'gra')); await p.reload(); await p.waitForTimeout(1500);
  const g = await p.evaluate(() => ({ pp: !!document.getElementById('ogc-pp'), vis: getComputedStyle(document.getElementById('planetList')).visibility }));
  t(!g.pp && g.vis !== 'hidden', 'tryb „gra”: bez panelu, lista z gry widoczna');
  t(errs.length === 0, 'bez błędów JS ' + JSON.stringify(errs));
  await b.close(); console.log(bad ? '✖ błędów: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });



