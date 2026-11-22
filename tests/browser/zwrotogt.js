// v55.009: Zwrot jak OGame Tracker — pakiet zniżek (CBM / Megalit / centrum badań doliczane do kroku, gdy razem taniej) + własny przelicznik w oknie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const now = Date.now();
const rs = { '[1:100:5]': { lvl: { 1: 45, 2: 38, 3: 40 }, mine: { m: 600000, c: 300000, d: 150000 }, efree: 50000, ts: now - 60000, name: 'Alfa',
  rows: { 1: { lvl: 45, m: 600000 }, 2: { lvl: 38, c: 300000 }, 3: { lvl: 40, d: 150000 }, 122: { lvl: 15, m: 90000, c: 29700, d: 7425 }, 12106: { lvl: 10, m: 12000 }, 12111: { lvl: 0 }, 12108: { lvl: 0 } } } };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, rs]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1');
    localStorage.setItem('ogc_amort_rs', JSON.stringify(rs)); localStorage.setItem('ogc_trade_ratio', JSON.stringify({ m: 3, c: 2, d: 1 })); localStorage.setItem('ogc_amort_cfg', JSON.stringify({ expeOff: true })); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, rs]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const R = await p.evaluate(() => { const A = window.__App.Features.Amort, st = A.model(), o = A.opts(), P = st.planets['[1:100:5]'];
    const list = A.calc.rank(st, o), mm = list.find(x => x.key === 'mine|[1:100:5]|1');
    const solo = A.cost(mm, st), V = x => x.m * o.val.m + x.c * o.val.c + x.d * o.val.d;
    const after = A.calc.apply(st, mm, A);
    return { race: P.race, extra: mm.extra || [], costV: mm.costV, soloV: V(solo), mrcAfter: after.planets['[1:100:5]'].mrc, row: A._extraHtml(mm), lvlAfter: after.planets['[1:100:5]'].lvl['1'] }; });
  t(R.race === 2 && R.extra.some(x => x.id === '12111' && x.from === 0 && x.to > 0), 'kopalnia metalu 46 na Rock\'tal: pakiet z poziomami CBM · ' + JSON.stringify(R.extra));
  t(R.costV < R.soloV, 'pakiet tańszy niż sam poziom kopalni · ' + Math.round(R.costV) + ' < ' + Math.round(R.soloV));
  const mrcTo = (R.extra.find(x => x.id === '12111') || {}).to;
  t(R.mrcAfter === mrcTo && R.lvlAfter === 46, 'krok ustawia CBM i poziom kopalni w modelu · CBM ' + R.mrcAfter);
  t(/Centrum Badań Minerałów 0→/.test(R.row), 'wiersz rankingu pokazuje „+ CBM 0→n” · ' + R.row.replace(/<[^>]+>/g, ''));
  // ręczne sprawdzenie kosztu pakietu: kopalnia × (1 − 0,5%·CBM) + poziomy CBM (z Megalitem −1%/poz.) + poziomy Megalitu
  const M = await p.evaluate(() => { const A = window.__App.Features.Amort, U = window.__App.Utils, C = window.__App.Config.costs, st = A.model(), o = A.opts(), mm = A.calc.rank(st, o).find(x => x.key === 'mine|[1:100:5]|1');
    const ex = mm.extra || [], mrc = (ex.find(x => x.id === '12111') || {}).to || 0, meg = (ex.find(x => x.id === '12108') || {}).to || 0;
    const fl = Math.floor, mine = U.calcLevelCost(A._noCr(C.m_mine), 46), r = 1 - Math.min(0.5, 0.005 * mrc);
    const s = { m: fl(mine.m * r), c: fl(mine.c * r), d: fl(mine.d * r) };
    for (let k = 1; k <= mrc; k++) { const x = U.calcLevelCost(C['12111'], k), q = 1 - Math.min(0.5, 0.01 * meg); s.m += meg ? fl(x.m * q) : x.m; s.c += meg ? fl(x.c * q) : x.c; s.d += meg ? fl(x.d * q) : x.d; }
    for (let k = 1; k <= meg; k++) { const x = U.calcLevelCost(C['12108'], k); s.m += x.m; s.c += x.c; s.d += x.d; }
    return { got: mm.cost, exp: s, mrc: mrc, meg: meg }; });
  t(Math.abs(M.got.m - M.exp.m) <= 2 && Math.abs(M.got.c - M.exp.c) <= 2 && Math.abs(M.got.d - M.exp.d) <= 2, 'koszt pakietu policzony ręcznie się zgadza · ' + JSON.stringify(M));
  // własny przelicznik
  const K = await p.evaluate(() => { const A = window.__App.Features.Amort, out = {};
    out.trade = A.val(); const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')); cfg.rate = '2:1:1'; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg));
    out.own = A.val(); out.bad = A.parseRate('3:x:1'); out.ok = A.parseRate('3,5 : 2 : 1'); return out; });
  t(Math.abs(K.trade.c - 1.5) < 1e-9 && K.own.own && K.own.c === 2 && K.own.d === 2 && K.bad === null && K.ok && K.ok.m === 3.5, 'kurs: domyślnie z Handlu (3:2:1), własny 2:1:1 ma pierwszeństwo, błędny odrzucony · ' + JSON.stringify(K));
  await p.evaluate(() => { const A = window.__App.Features.Amort; A.tab = 'rank'; A.open(); }); await p.waitForTimeout(800);
  const U = await p.evaluate(() => { const i = document.querySelector('#am-rate'), sub = document.querySelector('#am-sub'); return { v: i && i.value, ph: i && i.placeholder, sub: sub && sub.textContent }; });
  t(U.v === '2:1:1' && U.ph === '3:2:1' && /własny kurs 2:1:1/.test(U.sub), 'okno Zwrotu: pole „Kurs” z wpisanym 2:1:1, podpowiedź z Handlu, podpis „własny kurs” · ' + JSON.stringify(U));
  await p.fill('#am-rate', ''); await p.dispatchEvent('#am-rate', 'change'); await p.waitForTimeout(500);
  const U2 = await p.evaluate(() => ({ cfg: JSON.parse(localStorage.getItem('ogc_amort_cfg')).rate, sub: document.querySelector('#am-sub').textContent }));
  t(U2.cfg == null && /kurs z modułu Handel/.test(U2.sub), 'wyczyszczenie pola → znów kurs z Handlu · ' + JSON.stringify(U2));
  await p.fill('#am-rate', '4:2:1'); await p.dispatchEvent('#am-rate', 'change'); await p.waitForTimeout(500);
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_amort_cfg')).rate === '4:2:1'), 'wpisanie 4:2:1 zapisuje kurs');
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
