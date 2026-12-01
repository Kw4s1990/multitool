// [55.113] Zwrot: kolejka kroków liczona porcjami — żadne zablokowanie wątku nie dłuższe niż ~400 ms, a wynik rośnie krok po kroku.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const N = 12, co = i => `[${1 + i}:100:5]`;
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="1"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList">' + Array.from({ length: N }, (_, i) => `<div class="smallplanet"><a class="planetlink" href="?cp=${i + 1}"><span class="planet-koords">${co(i)}</span></a></div>`).join('') + '</div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const now = Date.now(), rs = {};
for (let i = 0; i < N; i++) rs[co(i)] = { lvl: { 1: 40 + i, 2: 35 + i, 3: 38 }, mine: { m: 600000, c: 300000, d: 150000 }, efree: 50000, ts: now - 60000, name: 'P' + i,
  rows: { 1: { lvl: 40 + i, m: 600000 }, 2: { lvl: 35 + i, c: 300000 }, 3: { lvl: 38, d: 150000 }, 122: { lvl: 15, m: 90000, c: 29700, d: 7425 }, 12106: { lvl: 10, m: 12000 }, 12111: { lvl: 0 }, 12108: { lvl: 0 } } };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, rs]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('ogc_amort_rs', JSON.stringify(rs)); localStorage.setItem('ogc_trade_ratio', JSON.stringify({ m: 3, c: 2, d: 1 })); localStorage.setItem('ogc_amort_cfg', JSON.stringify({ expeOff: true, autoRefresh: false })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask' }); } catch (_) { /* brak */ }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, rs]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=1'); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__lt.length = 0; const A = window.__App.Features.Amort; A.open(); A.tab = 'rank'; A.render(); });
  const seen = []; for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); seen.push(await p.evaluate(() => document.querySelectorAll('#am-body table tr.am-row').length)); if (i > 4 && seen[i] === seen[i - 1] && seen[i] > 0 && seen[i - 1] === seen[i - 2] && seen[i - 2] === seen[i - 3]) break; }
  const lt = await p.evaluate(() => window.__lt.slice()), mx = Math.max(0, ...lt), fin = seen[seen.length - 1];
  console.log('długie zadania (ms):', JSON.stringify(lt), '· wiersze w czasie:', seen.join(','));
  t(fin > 20, 'kolejka policzona (' + fin + ' wierszy)');
  t(mx < 500, 'najdłuższe zablokowanie wątku ' + mx + ' ms (<500)');
  t(seen.some(n => n > 0 && n < fin), 'kolejka rośnie na bieżąco (częściowe wyniki widoczne)');
  // 2) model() zwraca przy każdym wywołaniu nieco inny łup z anomalii (jak na żywym koncie) — kolejka MUSI się dokończyć, nie liczyć w kółko
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=1'); await p.waitForTimeout(2500);
  await p.evaluate(() => { const A = window.__App.Features.Amort, om = A.model.bind(A); A.model = () => { const s = om(); s.anomCfg = Object.assign({}, s.anomCfg || {}, { loot: { m: 119942169 + Math.random() * 3000, c: 16826893 - Math.random() * 300 } }); return s; }; A.open(); A.tab = 'rank'; A.render(); });
  let seen2 = []; for (let i = 0; i < 50; i++) { await p.waitForTimeout(250); seen2.push(await p.evaluate(() => document.querySelectorAll('#am-body table tr.am-row').length)); if (seen2.length > 5 && seen2[seen2.length - 1] === seen2[seen2.length - 2] && seen2[seen2.length - 1] > 20 && seen2[seen2.length - 2] === seen2[seen2.length - 3]) break; }
  const hint2 = await p.evaluate(() => /liczę/.test(((document.querySelector('#am-body .am-sec-t') || {}).textContent) || ''));
  t(seen2[seen2.length - 1] > 20 && !hint2, '[55.116] z dryfującym łupem anomalii kolejka się dokończyła (' + seen2[seen2.length - 1] + ' wierszy, bez „liczę…”) · ' + seen2.join(','));
  console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
