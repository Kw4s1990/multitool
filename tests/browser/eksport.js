// v54.922: Eksport konta w Ustawieniach — tekst na Discord / forum (BBCode) z zapisanych danych, wybór sekcji, kopiowanie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe-name" content="Uni"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList">'
  + '<div class="smallplanet" id="planet-222"><a class="planetlink" href="?cp=222"><span class="planet-name">Beta</span><span class="planet-koords">[2:200:8]</span></a></div>'
  + '<div class="smallplanet hightlightPlanet" id="planet-111"><a class="planetlink" href="?cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div><div class="smallplanet" id="planet-333"><a class="planetlink" href="?cp=333"><span class="planet-name">Gamma</span><span class="planet-koords">[3:300:3]</span></a></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { name: 'Alfa', bld: { 1: 40, 2: 33, 3: 38 }, temp: 67, prodM: 100000, prodC: 50000, prodD: 20000, crawlers: 900, lfb: { 11101: 40, 11106: 12 } }, '[2:200:8]': { name: '', bld: {}, prodM: 110000, prodC: 55000, prodD: 30000 }, '[3:300:3]': { name: '', bld: {} }, '[1:100:5]m': { name: 'Moon', isMoon: true, bld: {} } }));
      localStorage.setItem('ogc_points_log', JSON.stringify([{ day: '2026-11-17', total: 123456789, rTot: 45, eco: 80000000, rEco: 30, res: 30000000, rRes: 50, mil: 13456789, rMil: 120 }]));
      localStorage.setItem('ogc_research_levels', JSON.stringify({ plasma_tech: 20, astro: 23, energy_tech: 18, weapons: 22, shields: 21, armor: 23, irn: 9 }));
      localStorage.setItem('ogc_amort_lft', JSON.stringify({ ts: Date.now(), totals: { m: 12.34, c: 10.5, d: 8, er: 4.2, es: 1.1 }, cls: { collector: 9.5 }, ph: { m: { '[1:100:5]': 6.2 }, c: { '[1:100:5]': 5 }, d: { '[1:100:5]': 4 } }, byPlanet: {} }));
      localStorage.setItem('ogc_amort_fresh', JSON.stringify({ '[1:100:5]': { lft: { 11202: 15, 11203: 0 } }, '[2:200:8]': { mines: { 1: 41, 2: 34, 3: 39 } } }));
      localStorage.setItem('ogc_planet_temp_cache', JSON.stringify({ '[2:200:8]': -20 })); }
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
  t(d.vis && /^\*\*Konto — Tester · Uni\*\*/.test(d.v) && /\*\*Planety \(3\) — kopalnie średnio M 40,5 · K 33,5 · D 38,5\*\*/.test(d.v) && ib >= 0 && ib < ia && !/Moon/.test(d.v) && /`\[2:200:8\]` Beta — kopalnie M 41 · K 34 · D 39 · -20°C\n/.test(d.v) && /`\[3:300:3\]` Gamma — kopalnie: brak danych/.test(d.v), 'Discord: nagłówek, 3 planety bez księżyca, kolejność z listy gry, nazwa z listy gry, kopalnie ze stron budowy, temperatura z pamięci, planeta bez danych nie zaniża średniej · ' + lines.slice(0, 5).join(' | '));
  t(/`\[1:100:5\]` Alfa — kopalnie M 40 · K 33 · D 38 · 67°C/.test(d.v), 'wiersz planety: kopalnie i temperatura');
  t(/Metal 5,0 mln · Kryształ 2,5 mln · Deuter 1,2 mln/.test(d.v), 'produkcja na dobę (suma × 24) · ' + (d.v.match(/Metal [^\n]*/) || [''])[0]);
  t(/Ogółem 123\s?456\s?789 \(#45\)/.test(d.v.replace(/ /g, ' ')), 'punkty z miejscem');
  t(!/Zwrot|→/.test(d.v) && d.st.length > 0, 'bez kroków Zwrotu; komunikat o kopiowaniu · ' + d.st);
  t(/Plazma 20/.test(d.v) && /Energia 18 · Plazma 20 · Astrofizyka 23 · SMBI 9 · Bojowa 22 · Ochrona 21\nOpancerzenie 23/.test(d.v), 'wszystkie znane badania');
  t(/\*\*Formy życia — wzmocnienia[^\n]*\*\*\nKonto \(suma z gry\): Metal \+12,34% · Kryształ \+10,5% · Deuter \+8%\nEkspedycje: surowce \+4,2% · statki \+1,1%\nKlasy: Zbieracz \+9,5%\n`\[1:100:5\]` Alfa — M \+6,2% · K \+5% · D \+4%/.test(d.v), 'FŻ: suma konta, ekspedycje, klasa, planeta · ' + (d.v.split('Formy życia')[1] || '').slice(0, 200).replace(/\n/g, ' | '));
  t(!/budynki i badania/.test(d.v), 'szczegóły FŻ domyślnie wyłączone');
  await p.evaluate(() => { const c = document.getElementById('ogc-exp-s-lfdet'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(200);
  const det = await p.evaluate(() => document.getElementById('ogc-exp-out').value);
  t(/\*\*Formy życia — budynki i badania\*\*\n`\[1:100:5\]` Alfa — budynki: \S[^\n]* 40, \S[^\n]* 12; badania: \S[^\n]* 15$/m.test(det) && !/ 0(,|$)/m.test(det.split('budynki i badania')[1] || ''), 'szczegóły FŻ: budynki i badania planety (bez poziomów 0) · ' + ((det.split('budynki i badania**')[1] || '').split('\n')[1] || ''));
  await p.evaluate(() => { const s = document.getElementById('ogc-exp-fmt'); s.value = 'bbcode'; s.dispatchEvent(new Event('change', { bubbles: true }));
    const c = document.getElementById('ogc-exp-s-lf'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(200);
  const bb = await p.evaluate(() => ({ v: document.getElementById('ogc-exp-out').value, cfg: JSON.parse(localStorage.getItem('ogc_export_cfg')) }));
  t(/^\[b\]Konto/.test(bb.v) && /\[list\]\n\[\*\]\[2:200:8\] Beta — kopalnie M 41/.test(bb.v) && /\[\/list\]/.test(bb.v) && !/wzmocnienia/.test(bb.v) && bb.cfg.fmt === 'bbcode' && bb.cfg.sec.lf === false, 'BBCode, wyłączona sekcja znika, wybór zapamiętany');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
