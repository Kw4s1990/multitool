// v54.883: mini podsumowanie ekspedycji pod menu gry — dziś / wczoraj (◀ ▶), M/K/D/AM/statki/MSU, ukrywanie w Opcjach.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117"><div id="links" style="width:170px; padding:8px"><ul id="menuTable" style="list-style:none; margin:0; padding:0"><li style="height:24px; background:#1a2430; margin-bottom:3px; color:#bbb; padding-left:6px">Podgląd</li><li style="height:24px; background:#1a2430; color:#bbb; padding-left:6px">Surowce</li></ul></div><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 700 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { const now = Math.floor(Date.now() / 1000), y = now - 86400;
    localStorage.setItem('ogc_expe_history', JSON.stringify({ 9000001: { ts: now - 60, coords: '[1:100:16]', result: 'res', m: 196900000, c: 0, d: 0 }, 9000002: { ts: now - 120, coords: '[1:101:16]', result: 'res', m: 0, c: 192800000, d: 0 },
      9000003: { ts: now - 180, coords: '[1:102:16]', result: 'res', m: 0, c: 0, d: 28700000 }, 9000004: { ts: now - 240, coords: '[1:103:16]', result: 'dm', dm: 2800 }, 9000005: { ts: y, coords: '[1:104:16]', result: 'res', m: 5e6 } }));
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const today = await p.evaluate(() => { const e = document.getElementById('ogc-expe-mini'); return e ? { t: e.textContent, inLinks: !!e.closest('#links') } : null; });
  if (shot) { await p.evaluate(() => { const pn = document.getElementById('customOgamePanelFull'); if (pn) pn.style.display = 'none'; document.querySelectorAll('[id^=ogc-]').forEach(x => { if (!x.closest('#links') && x.id !== 'ogc-expe-mini') x.style.visibility = 'hidden'; }); }); const el = await p.$('#links'); await el.screenshot({ path: shot }); }
  await p.evaluate(() => document.querySelector('#ogc-expe-mini [data-em="prev"]').click()); await p.waitForTimeout(150);
  const yest = await p.evaluate(() => document.getElementById('ogc-expe-mini').textContent);
  await p.evaluate(() => { localStorage.setItem('ogc_hide_expe_mini', 'true'); window.__App.ExpeMini.render(); });
  const hidden = await p.evaluate(() => !document.getElementById('ogc-expe-mini'));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(today && today.inLinks && /196\.9M/.test(today.t) && /192\.8M/.test(today.t) && /28\.7M/.test(today.t) && /2\.8k/.test(today.t) && /572\.2M/.test(today.t) && /ekspedycji: 4/.test(today.t), 'dziś pod menu: M 196.9M, K 192.8M, D 28.7M, AM 2.8k, MSU 572.2M (3:2:1) · ' + (today && today.t.replace(/\s+/g, ' ')));
  t(/15 listopada|listopada/.test(yest) && /5\.0M/.test(yest) && /ekspedycji: 1/.test(yest), '◀ wczoraj: ' + yest.replace(/\s+/g, ' '));
  t(hidden, 'ukryte ustawieniem w Opcjach');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
