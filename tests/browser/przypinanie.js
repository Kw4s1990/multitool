// v54.879: przypinanie okien modułów — 📌 w nagłówku, przeciąganie, okno wraca po odświeżeniu w to samo miejsce, Opcje przypięte nie zamykają się po kliknięciu obok.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3000);
  const st = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { vis: getComputedStyle(e).display !== 'none', l: Math.round(r.left), t: Math.round(r.top), pin: true }; }, sel);
  // Kolonie: otwórz, przeciągnij za nagłówek, przypnij
  await p.evaluate(() => document.getElementById('ogc-colo-btn-tb').click()); await p.waitForTimeout(900);
  const c0 = await st('#ogc-colo-popup');
  const hd = await p.evaluate(() => { const r = document.getElementById('ogc-colo-header').getBoundingClientRect(); return { x: r.left + 20, y: r.top + 8 }; });
  await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(120, 140, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
  const c1 = await st('#ogc-colo-popup');
  // Opcje: otwórz, przypnij, kliknij obok → zostaje
  await p.evaluate(() => document.getElementById('ogc-settings-btn').click()); await p.waitForTimeout(900);
  const s0 = await st('#ogc-settings-popup');
  await p.mouse.click(1350, 900); await p.waitForTimeout(300); const s1 = await st('#ogc-settings-popup');
  // odświeżenie
  await p.reload(); await p.waitForTimeout(4000);
  const c2 = await st('#ogc-colo-popup'), s2 = await st('#ogc-settings-popup');
  // zamknięcie przypiętego okna → po odświeżeniu nie wraca (ale pozycja zostaje przy ponownym otwarciu)
  await p.evaluate(() => { const x = document.getElementById('ogc-colo-close'); if (x) x.click(); }); await p.waitForTimeout(800);
  await p.reload(); await p.waitForTimeout(4000); const c3 = await st('#ogc-colo-popup');
  await p.evaluate(() => document.getElementById('ogc-colo-btn-tb').click()); await p.waitForTimeout(900); const c4 = await st('#ogc-colo-popup');
  // 54.881: Ekspedycje — bez pinezki, położenie zapamiętane, otwarte wracają po odświeżeniu
  await p.evaluate(() => window.__App.UI.openExpePopup()); await p.waitForTimeout(900);
  const eh = await p.evaluate(() => { const r = document.getElementById('ogc-expe-header').getBoundingClientRect(); return { x: r.left + 30, y: r.top + 8 }; });
  await p.mouse.move(eh.x, eh.y); await p.mouse.down(); await p.mouse.move(300, 90, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
  const e1 = await st('#ogc-expe-popup'); const epin = await p.evaluate(() => { const b = document.getElementById('ogc-expe-pin'); return !b || b.style.display === 'none'; });
  await p.reload(); await p.waitForTimeout(4500); const e2 = await st('#ogc-expe-popup');
  const all = await p.evaluate(async () => { const W = window.__App.WinPin, out = {}; for (const w of W.W) { try { w.open(); } catch (e) { out[w.k] = 'błąd ' + e.message; continue; } await new Promise(r => setTimeout(r, 900));
      const el = document.querySelector(w.sel); out[w.k] = !el ? 'brak okna' : (!el.querySelector('.ogc-winpin') ? 'ok' : 'źle'); } return out; });
  console.log('wszystkie okna:', JSON.stringify(all));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(c0 && c0.vis && c0.pin, 'Kolonie: okno otwarte ' + JSON.stringify(c0));
  t(c1 && Math.abs(c1.l - c2.l) <= 1 && Math.abs(c1.t - c2.t) <= 1 && c2.vis, 'Kolonie (bez pinezki): po odświeżeniu wraca otwarte w to samo miejsce ' + JSON.stringify([c1, c2]));
  t(s0 && s0.vis && s1.vis, 'Opcje: kliknięcie obok ich nie zamyka (zamykasz przyciskiem)');
  t(s2 && s2.vis, 'Opcje: wracają po odświeżeniu');
  t(c3 && !c3.vis && c4.vis && Math.abs(c4.l - c1.l) <= 1 && Math.abs(c4.t - c1.t) <= 1, 'zamknięte okno: nie wraca samo, ale otwiera się w zapamiętanym miejscu ' + JSON.stringify([c3, c4]));
  t(epin && e2 && e2.vis && Math.abs(e2.l - e1.l) <= 1 && Math.abs(e2.t - e1.t) <= 1, 'Ekspedycje: bez pinezki, po odświeżeniu wracają w to samo miejsce ' + JSON.stringify([e1, e2]));
  t(Object.values(all).every(v => v === 'ok'), 'wszystkie okna otwierają się, bez pinezki');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
