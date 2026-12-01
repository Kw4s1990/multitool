// v55.009: Zwrot jak OGame Tracker — pakiet zniżek (CBM / Megalit / centrum badań doliczane do kroku, gdy razem taniej) + własny przelicznik w oknie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const now = Date.now();
const rs = { '[1:100:5]': { lvl: { 1: 45, 2: 38, 3: 40 }, mine: { m: 600000, c: 300000, d: 150000 }, efree: 50000, ts: now - 60000, name: 'Alfa',
  rows: { 1: { lvl: 45, m: 600000 }, 2: { lvl: 38, c: 300000 }, 3: { lvl: 40, d: 150000 }, 122: { lvl: 15, m: 90000, c: 29700, d: 7425 }, 1000: { lvl: 0, m: 240000, c: 0, d: 0 }, 1001: { lvl: 0, m: 60000, c: 30000, d: 15000 }, 1003: { lvl: 0, m: 12000, c: 6000, d: 3000 }, 12106: { lvl: 10, m: 12000 }, 12111: { lvl: 0 }, 12108: { lvl: 0 } } } };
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
    out.own = A.val(); out.bad = A.parseRate('3:x:1'); out.ok = A.parseRate('3,5 : 2 : 1'); out.sp = A.parseRate('3 2 1'); out.s = A.parseRate('3s2s1'); return out; });
  t(Math.abs(K.trade.c - 1.5) < 1e-9 && K.own.own && K.own.c === 2 && K.own.d === 2 && K.bad === null && K.ok && K.ok.m === 3.5 && K.sp && K.sp.c === 2 && K.s === null, 'kurs: domyślnie z Handlu (3:2:1), własny 2:1:1 ma pierwszeństwo, błędny odrzucony · ' + JSON.stringify(K));
  await p.evaluate(() => { const A = window.__App.Features.Amort; A.tab = 'rank'; A.open(); }); await p.waitForTimeout(800);
  const U = await p.evaluate(() => { const i = document.querySelector('#am-rate'), sub = document.querySelector('#am-sub'), eq = document.querySelector('.am-rate-eq'); return { v: i && i.value, ph: i && i.placeholder, sub: sub && sub.textContent, eq: eq && eq.textContent }; });
  t(U.eq === '1 K = 2 M · 1 D = 2 M' && U.v === '2:1:1' && U.ph === '3:2:1' && /własny kurs 2:1:1/.test(U.sub), 'okno Zwrotu: pole „Kurs” z wpisanym 2:1:1, podpowiedź z Handlu, podpis „własny kurs” · ' + JSON.stringify(U));
  await p.fill('#am-rate', ''); await p.dispatchEvent('#am-rate', 'change'); await p.waitForTimeout(500);
  const U2 = await p.evaluate(() => ({ cfg: JSON.parse(localStorage.getItem('ogc_amort_cfg')).rate, sub: document.querySelector('#am-sub').textContent }));
  t(U2.cfg == null && /kurs z modułu Handel/.test(U2.sub), 'wyczyszczenie pola → znów kurs z Handlu · ' + JSON.stringify(U2));
  await p.fill('#am-rate', '4:2:1'); await p.dispatchEvent('#am-rate', 'change'); await p.waitForTimeout(500);
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_amort_cfg')).rate === '4:2:1'), 'wpisanie 4:2:1 zapisuje kurs');
  // [55.011] gotowe kursy: lista z podglądem, wybór 3:2:1 = jak OGT (1 K = 1,5 M · 1 D = 3 M)
  const PR = await p.evaluate(() => { const s = document.querySelector('#am-rate-pre'); return { sel: s && s.value, opts: s ? Array.from(s.options).map(o => o.textContent) : [] }; });
  await p.selectOption('#am-rate-pre', '3:2:1'); await p.waitForTimeout(500);
  const PR2 = await p.evaluate(() => ({ rate: JSON.parse(localStorage.getItem('ogc_amort_cfg')).rate, eq: document.querySelector('.am-rate-eq').textContent, v: window.__App.Features.Amort.val() }));
  t(PR.sel === '4:2:1' && PR.opts[0] === 'z Handlu' && PR.opts.some(o => /^3:2:1 — 1 K = 1,5 M · 1 D = 3 M · jak OGT/.test(o)) && PR2.rate === '3:2:1' && PR2.eq === '1 K = 1,5 M · 1 D = 3 M' && PR2.v.c === 1.5 && PR2.v.d === 3, '[55.011] lista gotowych kursów z podglądem; 3:2:1 = jak OGT · ' + JSON.stringify({ PR, PR2: { rate: PR2.rate, eq: PR2.eq } }));
  // [55.010] bez przedmiotów: dopalacz metalu +40% (wiersz 1000) odjęty od mnożnika — przyrost kopalni metalu mniejszy, kryształu bez zmian
  const NI = await p.evaluate(() => { const A = window.__App.Features.Amort, g = () => { const st = A.model(), l = A.calc.rank(st, A.opts()); return { m: l.find(x => x.key === 'mine|[1:100:5]|1').gainH, c: l.find(x => x.key === 'mine|[1:100:5]|2').gainH, it: st.planets['[1:100:5]'].item.m }; };
    const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')), def = g(); cfg.noItems = false; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); const a = g();
    cfg.noItems = true; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); const b = g(); cfg.noOffi = true; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); const o = g(); const off = A.model().planets['[1:100:5]'].offi;
    A.render(); const sub2 = document.querySelector('#am-sub').textContent, cb2 = document.querySelector('#am-nooffi').checked; delete cfg.noOffi; delete cfg.noItems; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); A.render(); const sub = document.querySelector('#am-sub').textContent, cb = document.querySelector('#am-noitems'); return { def: def, a: a, b: b, o: o, off: off, sub: sub, sub2: sub2, cb: !!(cb && cb.checked), cb2: cb2 }; });
  t(Math.abs(NI.a.it - 0.4) < 1e-9 && NI.b.m < NI.a.m && Math.abs(NI.a.m / NI.b.m - 1) > 0.05 && Math.abs(NI.b.c - NI.a.c) < 1e-6 && /bez przedmiotów/.test(NI.sub2), '[55.010] „bez przedmiotów”: dopalacz +40% metalu pominięty (przyrost metalu ' + Math.round(NI.a.m) + ' → ' + Math.round(NI.b.m) + ' /h, kryształ bez zmian), przełącznik zaznaczony, podpis · ' + NI.sub);
  t(Math.abs(NI.def.m - NI.a.m) < 1e-6, '[55.011] domyślnie jak OGT: z przedmiotami (OGT liczy aktywne dopalacze) · ' + Math.round(NI.def.m));
  t(Math.abs(NI.off.m - 0.12) < 1e-9 && Math.abs(NI.off.c - 0.12) < 1e-9 && NI.o.m < NI.b.m && NI.o.c < NI.b.c && NI.cb2 && /bez oficerów/.test(NI.sub2), '[55.010] „bez oficerów”: geolog 10% + sztab 2% pominięte (metal ' + Math.round(NI.b.m) + ' → ' + Math.round(NI.o.m) + ' /h) · ' + NI.sub2);
  // [55.013] „stać Cię?”: ✔ póki starczy surowców (po kolei), potem jeden ✖ i dalej bez znaczków
  await p.evaluate(() => { localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 1e6 } })); const A = window.__App.Features.Amort; const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')); delete cfg.rankNow; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); A.tab = 'rank'; A.render(); }); await p.waitForTimeout(2500);
  const AF = await p.evaluate(() => Array.from(document.querySelectorAll('#am-body tr.am-row')).map(r => { const b = r.querySelector('.am-aff'); return b ? b.getAttribute('data-aff') : '-'; }));
  const iNo = AF.indexOf('no');
  t(AF[0] === 'ok' && iNo > 0 && AF.slice(0, iNo).every(x => x === 'ok') && AF.slice(iNo + 1).every(x => x === '-'), '[55.013] stać Cię: ✔ ×' + iNo + ' po kolei, potem ✖, dalej bez znaczków · ' + AF.slice(0, iNo + 3).join(','));
  // [55.014] zapas = wiersz IMPERIUM (snapshot Imperium + w locie): więcej surowców → dalej ✔/🚚
  await p.evaluate(() => { localStorage.setItem('ogc_empire_split', JSON.stringify({ ts: Date.now(), planets: { m: 1e6, c: 1e6, d: 1e6 }, moons: { m: 0, c: 0, d: 0 } })); localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ isOwn: true, isReturn: true, missionType: '3', arrival: Math.floor(Date.now() / 1000) + 3600, coordsOnly: '[1:100:5]', res: { m: 1e9, c: 1e9, d: 1e9 } }])); window.__App.Features.Amort.render(); }); await p.waitForTimeout(800);
  const AF3 = await p.evaluate(() => Array.from(document.querySelectorAll('#am-body tr.am-row')).map(r => { const b = r.querySelector('.am-aff'); return b ? b.getAttribute('data-aff') : '-'; }));
  t(AF3.slice(0, iNo).every(x => x === 'ok') && AF3[iNo] === 'tr', '[55.014] zapas jak IMPERIUM (Imperium + w locie): ✔ ×' + iNo + ', potem 🚚 zamiast ✖ · ' + AF3.slice(0, iNo + 3).join(','));
  await p.evaluate(() => { localStorage.removeItem('ogame_live_flights_v35'); localStorage.removeItem('ogc_empire_split'); window.__App.Features.Amort.render(); });
  // [55.015] z wymianą: brak kryształu pokryty nadwyżką metalu po kursie → ⇄; kurs wymiany ustawialny
  const TXT = await p.evaluate(async () => { const A = window.__App.Features.Amort, rows = () => Array.from(document.querySelectorAll('#am-body tr.am-row')).map(r => { const b = r.querySelector('.am-aff'); return b ? b.getAttribute('data-aff') : '-'; });
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 5e9, c: 0, d: 0 } })); A.render(); await new Promise(r => setTimeout(r, 300)); const off = rows();
    const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')); cfg.affTrade = true; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); A.render(); await new Promise(r => setTimeout(r, 300)); const on = rows();
    const tip = (document.querySelector('#am-body .am-aff[data-aff="tx"]') || {}).title || '';
    cfg.affRate = '1:1:1'; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); A.render(); await new Promise(r => setTimeout(r, 300)); const tip2 = (document.querySelector('#am-body .am-aff[data-aff="tx"]') || {}).title || '';
    const ui = { cb: document.querySelector('#am-afftr').checked, rate: document.querySelector('#am-affrate').value };
    delete cfg.affTrade; delete cfg.affRate; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 1e6 } })); A.render();
    return { off: off.slice(0, 3), on: on.slice(0, 3), tip: tip, tip2: tip2, ui: ui }; });
  t(TXT.off[0] === 'no' && TXT.on[0] === 'tx' && /wymień M .* → /.test(TXT.tip) && /kurs 1:1:1/.test(TXT.tip2) && TXT.ui.cb && TXT.ui.rate === '1:1:1', '[55.015] „stać z wymianą”: sam metal → bez wymiany ✖, z wymianą ⇄ (dymek: co wymienić), własny kurs wymiany · ' + JSON.stringify(TXT).slice(0, 260));
  await p.evaluate(() => { const A = window.__App.Features.Amort; A.tab = 'steps'; A.render(); }); await p.waitForTimeout(2000);
  const AF2 = await p.evaluate(() => Array.from(document.querySelectorAll('#am-body tr.am-row .am-aff')).map(b => b.getAttribute('data-aff')).join(','));
  t(/^(ok,)+no$/.test(AF2), '[55.013] Kolejne kroki: te same znaczki · ' + AF2);
  // [55.024] zwijane podsumowanie wymiany pod listą: łącznie co na co, zostaje, na krok; pamięta rozwinięcie
  const TS = await p.evaluate(async () => { const A = window.__App.Features.Amort, cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg'));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 5e9, c: 0, d: 0 } })); cfg.affTrade = true; delete cfg.rankNow; delete cfg.txOpen; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg));
    A.tab = 'rank'; A.render(); await new Promise(r => setTimeout(r, 2500)); A.render();
    const d = document.querySelector('#am-body details.am-tx'); if (!d) return null;
    const r = { open0: d.open, sum: d.querySelector('summary').textContent, body: d.textContent, copy: !!d.querySelector('[data-txcopy]'), trader: !!d.querySelector('a[href*="traderOverview"]') };
    d.open = true; await new Promise(r2 => setTimeout(r2, 200)); r.saved = JSON.parse(localStorage.getItem('ogc_amort_cfg')).txOpen; A.render(); const d2 = document.querySelector('#am-body details.am-tx'); r.reopen = d2 ? d2.open : 'brak:' + document.querySelector('#am-body').textContent.slice(0, 160); r.cfgAfter = JSON.parse(localStorage.getItem('ogc_amort_cfg')).txOpen;
    A.tab = 'steps'; A.render(); await new Promise(r2 => setTimeout(r2, 1500)); r.steps = !!document.querySelector('#am-body details.am-tx');
    const c2 = JSON.parse(localStorage.getItem('ogc_amort_cfg')); delete c2.affTrade; delete c2.txOpen; localStorage.setItem('ogc_amort_cfg', JSON.stringify(c2)); localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 1e6 } })); A.tab = 'rank'; A.render();
    return r; });
  t(TS && !TS.open0 && /⇄ Wymiana dla krok/.test(TS.sum) && /M .* → K /.test(TS.sum) && /zostanie w Imperium/.test(TS.body) && /Na krok/.test(TS.body) && TS.copy && TS.trader && TS.saved === true && TS.reopen && TS.steps,
    '[55.024] podsumowanie wymiany: domyślnie zwinięte (jedna linia), rozwinięte pokazuje zostanie / na krok / Handlarz / kopiuj, pamięta rozwinięcie, też w Kolejnych krokach · ' + JSON.stringify(TS && { sum: TS.sum.slice(0, 120), saved: TS.saved, reopen: TS.reopen, cfgAfter: TS.cfgAfter, steps: TS.steps }));
  // [55.012] Ranking = kolejka jak OGT (po zbudowaniu poprzednich), przełącznik „od stanu obecnego”; wpływ kroku na dalsze w panelu
  await p.evaluate(() => { const A = window.__App.Features.Amort; A.tab = 'rank'; A.render(); }); await p.waitForTimeout(2500);
  const Q = await p.evaluate(() => { const A = window.__App.Features.Amort, rows = Array.from(document.querySelectorAll('#am-body tr.am-row')), st = A.model(), o = A.opts(), seq = A.calc.steps(st, o, 5);
    return { title: (document.querySelector('#am-body .am-sec-t') && Array.from(document.querySelectorAll('#am-body .am-sec-t')).map(x => x.textContent).join(' | ')), keys: rows.slice(0, 5).map(r => r.getAttribute('data-key')), seq: seq.map(x => x.key), side: (document.querySelector('.am-rk-side') || {}).textContent || '' }; });
  t(/Kolejka zwrotu/.test(Q.title) && Q.keys.join() === Q.seq.join() && /Wpływ na dalsze kroki/.test(Q.side), '[55.012] Ranking domyślnie = kolejka (te same kroki co „Kolejne kroki”), panel: wpływ na dalsze · ' + JSON.stringify(Q.keys));
  await p.check('#am-ranknow'); await p.waitForTimeout(800);
  const Q2 = await p.evaluate(() => ({ title: Array.from(document.querySelectorAll('#am-body .am-sec-t')).map(x => x.textContent).join(' | '), cfg: JSON.parse(localStorage.getItem('ogc_amort_cfg')).rankNow }));
  t(/Ranking zwrotu/.test(Q2.title) && Q2.cfg === true, '[55.012] „od stanu obecnego” → dawny ranking, zapamiętane');
  await p.evaluate(() => { const A = window.__App.Features.Amort; A.tab = 'steps'; A.render(); }); await p.waitForTimeout(2500);
  const Q3 = await p.evaluate(() => (document.querySelector('.am-rk-side') || {}).textContent || '');
  t(/Krok 1/.test(Q3) && /Wpływ na dalsze kroki/.test(Q3) && /Następny w kolejce/.test(Q3), '[55.012] Kolejne kroki: panel kroku z wpływem na dalsze i następnym krokiem · ' + Q3.slice(0, 160));
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
