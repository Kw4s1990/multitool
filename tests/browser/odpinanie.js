// v54.880: odpinanie sekcji panelu (⇱) do osobnych okien — Imperium surowce (przerysowywana sekcja) i Floty (przenoszone elementy),
//   kliknięcia w odpiętym oknie działają jak w panelu, okna wracają po odświeżeniu w to samo miejsce, ⇲ przypina z powrotem.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_empire_split')) localStorage.setItem('ogc_empire_split', JSON.stringify({ planets: { m: 1e9, c: 5e8, d: 2e8, prodM: 1e6, prodC: 5e5, prodD: 2e5 }, moons: { m: 0, c: 0, d: 0 }, ts: Date.now() }));
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(1500);
  const btns = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-detach-btn')).map(b => b.getAttribute('data-detach')));
  // odepnij Imperium i Floty
  await p.evaluate(() => { document.querySelector('.ogc-detach-btn[data-detach="imperium_surowce"]').click(); document.querySelector('.ogc-detach-btn[data-detach="floty"]').click(); }); await p.waitForTimeout(1500);
  const w1 = await p.evaluate(() => { const i = document.getElementById('ogc-detach-imperium_surowce'), f = document.getElementById('ogc-detach-floty');
    return { imp: !!i && /Imperium Surowce/i.test(i.textContent), impInPanel: !!document.querySelector('#ogc-stats-content [data-section="imperium_surowce"]'), flt: !!f && !!f.querySelector('#ogc-fleet-header'), fltInPanel: !!document.querySelector('#customOgamePanelFull #ogc-fleet-header') }; });
  // przesuń okno Imperium
  const hd = await p.evaluate(() => { const r = document.querySelector('#ogc-detach-imperium_surowce .ogc-detach-h span').getBoundingClientRect(); return { x: r.left + 5, y: r.top + 5 }; });
  await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(700, 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
  const pos1 = await p.evaluate(() => { const r = document.getElementById('ogc-detach-imperium_surowce').getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top) }; });
  // klik w odpiętym oknie (przycisk ANALIZA) działa jak w panelu, po przerysowaniu panelu sekcja dalej w oknie
  await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(200);
  await p.evaluate(() => { const a = document.querySelector('#ogc-detach-imperium_surowce .ogc-open-expe-analiza'); if (a) a.click(); }); await p.waitForTimeout(800);
  const acct = await p.evaluate(() => { const a = document.getElementById('ogc-acct-popup'); return !!a && getComputedStyle(a).display !== 'none'; });
  // odświeżenie: okna wracają w to samo miejsce
  await p.reload(); await p.waitForTimeout(5000);
  const w2 = await p.evaluate(() => { const i = document.getElementById('ogc-detach-imperium_surowce'), r = i && i.getBoundingClientRect(); return { imp: !!i && /Imperium Surowce/i.test(i.textContent), l: r && Math.round(r.left), t: r && Math.round(r.top), flt: !!document.querySelector('#ogc-detach-floty #ogc-fleet-header') }; });
  // [v54.994] w panelu ramka „wypięte — wróć”; nagłówek okna: 📌 + ⇤
  const ph = await p.evaluate(() => ({ n: document.querySelectorAll('#customOgamePanelFull .ogc-dt-ph').length, pin: !!document.querySelector('#ogc-detach-floty .ogc-dt-pin.ogc-wf-on'), dock: !!document.querySelector('#ogc-detach-floty .ogc-dt-dock') }));
  // Floty: odepnij 📌 → po przeładowaniu wraca do panelu; Imperium: ⇤ (wróć) z okna, Cele nie ruszane
  await p.evaluate(() => document.querySelector('#ogc-detach-floty .ogc-dt-pin').click()); await p.reload(); await p.waitForTimeout(5000);
  const w4 = await p.evaluate(() => ({ flt: !!document.getElementById('ogc-detach-floty'), imp: !!document.getElementById('ogc-detach-imperium_surowce') }));
  await p.evaluate(() => { document.querySelector('#ogc-detach-imperium_surowce .ogc-dt-dock').click(); }); await p.waitForTimeout(1500);
  const w3 = await p.evaluate(() => ({ win: document.querySelectorAll('.ogc-detach').length, impInPanel: !!document.querySelector('#ogc-stats-content [data-section="imperium_surowce"]'), fltInPanel: !!document.querySelector('#customOgamePanelFull #ogc-fleet-header') }));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(['imperium_surowce', 'cele', 'floty'].every(k => btns.includes(k)), 'przyciski ⇱ w nagłówkach: ' + JSON.stringify(btns));
  t(w1.imp && !w1.impInPanel && w1.flt && !w1.fltInPanel, 'odpięte: Imperium i Floty w osobnych oknach, nie w panelu ' + JSON.stringify(w1));
  t(acct, 'klik w odpiętym oknie działa jak w panelu (ANALIZA otwiera Analizę konta)');
  t(w2.imp && w2.flt && Math.abs(w2.l - pos1.l) <= 1 && Math.abs(w2.t - pos1.t) <= 1, 'po odświeżeniu okna wracają w to samo miejsce ' + JSON.stringify([pos1, w2]));
  t(ph.n === 2 && ph.pin && ph.dock, 'w panelu ramka „wypięte — Wróć do panelu” (2), w oknie 📌 (przypięte) i ⇤ · ' + JSON.stringify(ph));
  t(!w4.flt && w4.imp, 'odpięte 📌 Floty po przeładowaniu wracają do panelu, przypięte Imperium zostaje w oknie · ' + JSON.stringify(w4));
  t(w3.win === 0 && w3.impInPanel && w3.fltInPanel && !(await p.evaluate(() => document.querySelectorAll('.ogc-dt-ph').length)), '⇤ wraca do panelu (ramka znika) ' + JSON.stringify(w3));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
