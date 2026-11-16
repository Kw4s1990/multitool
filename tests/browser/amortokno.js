// v54.875: okno Zwrotu (i Anomalii) — rozciąganie uchwytem w rogu, 📌 przypnij: pozycja i rozmiar zostają, okno wraca po odświeżeniu strony.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_amort_cfg')) localStorage.setItem('ogc_amort_cfg', JSON.stringify({ expeOff: true, autoRefresh: false }));
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const url = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111';
  await p.goto(url); await p.waitForTimeout(2500);
  await p.evaluate(() => window.__App.Features.Amort.open()); await p.waitForTimeout(300);
  const box = () => p.evaluate((id) => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), vis: e.style.display === 'flex' }; }, 'ogc-amort');
  // najpierw przesuń okno w lewy górny obszar (za nagłówek), żeby było miejsce na rozciągnięcie
  { const hh0 = await p.evaluate(() => { const r = document.querySelector('#ogc-amort .am-head span').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; });
    await p.mouse.move(hh0.x, hh0.y); await p.mouse.down(); await p.mouse.move(150, 30, { steps: 6 }); await p.mouse.up();
    await p.evaluate(() => { const e = document.getElementById('ogc-amort'); e.style.height = '600px'; e.style.maxHeight = 'none'; }); }
  const b0 = await box();
  // rozciągnij uchwytem (mysz)
  const hd = await p.evaluate(() => { const r = document.querySelector('#ogc-amort .am-rsz').getBoundingClientRect(); return { x: r.left + 8, y: r.top + 8 }; });
  await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(hd.x + 200, hd.y + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
  const b1 = await box();
  // przesuń za nagłówek, przypnij
  const hh = await p.evaluate(() => { const r = document.querySelector('#ogc-amort .am-head span').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; });
  await p.mouse.move(hh.x, hh.y); await p.mouse.down(); await p.mouse.move(hh.x + 60, hh.y + 30, { steps: 5 }); await p.mouse.up();
  await p.evaluate(() => document.querySelector('#ogc-amort .am-pin').click()); const b2 = await box();
  const pinOn = await p.evaluate(() => document.querySelector('#ogc-amort .am-pin').classList.contains('on'));
  // Anomalie: przypnij też
  await p.evaluate(() => { window.__App.Features.Anom.open(); document.querySelector('#ogc-anom .am-pin').click(); });
  // odśwież stronę → oba okna wracają, Zwrot w tym samym miejscu i rozmiarze
  await p.reload(); await p.waitForTimeout(4500);
  const b3 = await box(); const anomVis = await p.evaluate(() => { const e = document.getElementById('ogc-anom'); return !!e && e.style.display === 'flex'; });
  // odepnij → po odświeżeniu nie wraca, ale rozmiar zostaje przy otwarciu
  await p.evaluate(() => document.querySelector('#ogc-amort .am-pin').click()); await p.reload(); await p.waitForTimeout(4000);
  const gone = await p.evaluate(() => { const e = document.getElementById('ogc-amort'); return !e || e.style.display !== 'flex'; });
  await p.evaluate(() => window.__App.Features.Amort.open()); const b4 = await box();
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(b1.w - b0.w > 150 && b1.h - b0.h > 80, 'rozciąganie: ' + JSON.stringify([b0.w, b0.h]) + ' → ' + JSON.stringify([b1.w, b1.h]));
  t(pinOn, 'przycisk 📌 włączony');
  t(b3.vis && Math.abs(b3.l - b2.l) <= 1 && Math.abs(b3.t - b2.t) <= 1 && Math.abs(b3.w - b2.w) <= 1 && Math.abs(b3.h - b2.h) <= 1, 'po odświeżeniu: okno wróciło w to samo miejsce i rozmiar ' + JSON.stringify(b3) + ' (było ' + JSON.stringify(b2) + ')');
  t(anomVis, 'przypięte okno Anomalii też wróciło');
  t(gone && Math.abs(b4.w - b2.w) <= 1 && Math.abs(b4.h - b2.h) <= 1, 'odpięte: nie wraca samo, rozmiar zapamiętany ' + JSON.stringify(b4));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
