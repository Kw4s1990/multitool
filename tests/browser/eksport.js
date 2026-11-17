// v54.922: Eksport konta w Ustawieniach — tekst na Discord / forum (BBCode) z zapisanych danych, wybór sekcji, kopiowanie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe-name" content="Uni"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList">'
  + '<div class="smallplanet" id="planet-222"><a class="planetlink" href="?cp=222"><span class="planet-name">Beta</span><span class="planet-koords">[2:200:8]</span></a></div>'
  + '<div class="smallplanet hightlightPlanet" id="planet-111"><a class="planetlink" href="?cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { name: 'Alfa', bld: { 1: 40, 2: 33, 3: 38 }, temp: 67, prodM: 100000, prodC: 50000, prodD: 20000, crawlers: 900 }, '[2:200:8]': { name: 'Beta', bld: { 1: 41, 2: 34, 3: 39 }, temp: -20, prodM: 110000, prodC: 55000, prodD: 30000 }, '[1:100:5]m': { name: 'Moon', isMoon: true, bld: {} } }));
      localStorage.setItem('ogc_points_log', JSON.stringify([{ day: '2026-11-17', total: 123456789, rTot: 45, eco: 80000000, rEco: 30, res: 30000000, rRes: 50, mil: 13456789, rMil: 120 }]));
      localStorage.setItem('ogc_research_levels', JSON.stringify({ plasma_tech: 20, astro: 23, energy_tech: 18 })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3000);
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.evaluate(() => document.getElementById('ogc-settings-btn').click()); await p.waitForTimeout(900);
  const card = await p.evaluate(() => !!document.querySelector('#ogc-settings-popup #ogc-exp-card #ogc-exp-copy'));
  t(card, 'karta „Eksport konta” w Ustawieniach');
  await p.evaluate(() => document.getElementById('ogc-exp-copy').click()); await p.waitForTimeout(400);
  const d = await p.evaluate(() => ({ v: document.getElementById('ogc-exp-out').value, vis: document.getElementById('ogc-exp-out').style.display !== 'none', st: document.getElementById('ogc-exp-st').textContent }));
  const lines = d.v.split('\n'), ia = lines.findIndex(l => l.includes('Alfa')), ib = lines.findIndex(l => l.includes('Beta'));
  t(d.vis && /^\*\*Konto — Tester · Uni\*\*/.test(d.v) && /\*\*Planety \(2\)\*\*/.test(d.v) && ib >= 0 && ib < ia && !/Moon/.test(d.v), 'Discord: nagłówek, 2 planety bez księżyca, kolejność z listy gry · ' + lines.slice(0, 5).join(' | '));
  t(/`\[1:100:5\]` Alfa — kopalnie M 40 · K 33 · D 38 · 67°C/.test(d.v), 'wiersz planety: kopalnie i temperatura');
  t(/Metal 5,0 mln · Kryształ 2,5 mln · Deuter 1,2 mln/.test(d.v), 'produkcja na dobę (suma × 24) · ' + (d.v.match(/Metal [^\n]*/) || [''])[0]);
  t(/Ogółem 123\s?456\s?789 \(#45\)/.test(d.v.replace(/ /g, ' ')) && /Plazma 20 · Astrofizyka 23 · Energia 18/.test(d.v), 'punkty z miejscem i badania');
  t(/Zwrot — 10 najlepszych kroków/.test(d.v) && d.st.length > 0, 'sekcja Zwrot i komunikat o kopiowaniu · ' + d.st);
  await p.evaluate(() => { const s = document.getElementById('ogc-exp-fmt'); s.value = 'bbcode'; s.dispatchEvent(new Event('change', { bubbles: true }));
    const c = document.getElementById('ogc-exp-s-steps'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(200);
  const bb = await p.evaluate(() => ({ v: document.getElementById('ogc-exp-out').value, cfg: JSON.parse(localStorage.getItem('ogc_export_cfg')) }));
  t(/^\[b\]Konto/.test(bb.v) && /\[list\]\n\[\*\]\[2:200:8\] Beta/.test(bb.v) && /\[\/list\]/.test(bb.v) && !/Zwrot/.test(bb.v) && bb.cfg.fmt === 'bbcode' && bb.cfg.sec.steps === false, 'BBCode, wyłączona sekcja znika, wybór zapamiętany');
  t(/1\. Kopalnia \S+ \d+→\d+ `\[/.test(d.v) && !/undefined|NaN/.test(d.v), 'kroki Zwrotu z poziomami „z→do” i planetą · ' + (d.v.match(/1\. [^\n]*/) || [''])[0]);
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
