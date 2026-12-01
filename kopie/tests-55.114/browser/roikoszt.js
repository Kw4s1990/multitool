// v54.861: dokładność Zwrotu — koszty, przyrosty i dni zwrotu liczone ręcznie wzorami gry; zniżka Centrum Badań Minerałów liczona raz.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const now = Date.now();
const rs = { '[1:100:5]': { lvl: { 1: 30, 2: 25, 3: 22 }, mine: { m: 60000, c: 30000, d: 15000 }, efree: 5000, ts: now - 60000, name: 'Alfa',
  rows: { 1: { lvl: 30, m: 60000 }, 2: { lvl: 25, c: 30000 }, 3: { lvl: 22, d: 15000 }, 122: { lvl: 15, m: 9000, c: 2970, d: 742.5 }, 12106: { lvl: 10, m: 12000 }, 12111: { lvl: 10 } } },
  '[2:200:8]': { lvl: { 1: 30, 2: 25, 3: 22 }, mine: { m: 60000, c: 30000, d: 15000 }, efree: 5000, ts: now - 60000, name: 'Beta', rows: { 122: { lvl: 15, m: 9000, c: 2970, d: 742.5 } } } };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, rs]) => {
    localStorage.setItem('ogc_amort_rs', JSON.stringify(rs)); localStorage.setItem('ogc_trade_ratio', JSON.stringify({ m: 3, c: 2, d: 1 })); localStorage.setItem('ogc_amort_cfg', JSON.stringify({ expeOff: true }));
    localStorage.setItem('ogc_cost_reduction', JSON.stringify({ 1: 5, 2: 5, 3: 5 }));   // Bonusy FŻ: −5% (= CBM 10 z Alfy) — nie może się doliczyć drugi raz
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, rs]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const run = () => p.evaluate(() => { const A = window.__App.Features.Amort, st = A.model(), o = A.opts(), out = {};
    A.calc.rank(st, o).forEach(x => { out[x.key] = { c: x.cost, g: Math.round(x.gainH * 100) / 100, d: Math.round(x.days * 100) / 100 }; }); return out; });
  const R = await run();
  const g = (L) => L * Math.pow(1.1, L), fl = Math.floor, A1 = '[1:100:5]', B1 = '[2:200:8]';
  const exp = {   // ręcznie: koszt gry × zniżka, przyrost = baza × (g(L+1)/g(L) − 1) × K × wartość (3:2:1 → M 1, K 1,5, D 3)
    ['mine|' + A1 + '|1']: { c: { m: fl(fl(60 * 1.5 ** 30) * 0.95), c: fl(fl(15 * 1.5 ** 30) * 0.95), d: 0 }, g: 60000 * (g(31) / g(30) - 1) * 1.35 },
    ['mine|' + A1 + '|2']: { c: { m: fl(fl(48 * 1.6 ** 25) * 0.95), c: fl(fl(24 * 1.6 ** 25) * 0.95), d: 0 }, g: 30000 * (g(26) / g(25) - 1) * 1.099 * 1.5 },
    ['mine|' + A1 + '|3']: { c: { m: fl(fl(225 * 1.5 ** 22) * 0.95), c: fl(fl(75 * 1.5 ** 22) * 0.95), d: 0 }, g: 15000 * (g(23) / g(22) - 1) * 1.0495 * 3 },
    ['mine|' + B1 + '|1']: { c: { m: fl(fl(60 * 1.5 ** 30) * 0.95), c: fl(fl(15 * 1.5 ** 30) * 0.95), d: 0 }, g: 60000 * (g(31) / g(30) - 1) * 1.15 },   // Beta: bez CBM w odczycie → zapasowo −5% z Bonusów FŻ
    ['plasma||122']: { c: { m: 2000 * 2 ** 15, c: 4000 * 2 ** 15, d: 1000 * 2 ** 15 }, g: 2 * (60000 * 0.01 + 30000 * 0.0066 * 1.5 + 15000 * 0.0033 * 3) },
    ['lfb|' + A1 + '|12106']: { c: { m: fl(10000 * 1.4 ** 10 * 11), c: fl(8000 * 1.4 ** 10 * 11), d: fl(1000 * 1.4 ** 10 * 11) }, g: 1200 }   // 54.870: Kuźnia Magmy 10000/8000/1000 × 1,4
  };
  let bad = 0;
  Object.keys(exp).forEach(k => { const e = exp[k], r = R[k]; const v = (c) => c.m + c.c * 1.5 + c.d * 3, days = Math.round(v(e.c) / (e.g * 24) * 100) / 100;
    const ok = r && r.c.m === e.c.m && r.c.c === e.c.c && r.c.d === e.c.d && Math.abs(r.g - e.g) < 0.02 && Math.abs(r.d - days) < 0.02; if (!ok) bad++;
    console.log(`${ok ? '✔' : '✖'} ${k}: koszt ${r ? JSON.stringify(r.c) : '—'} (ręcznie ${JSON.stringify(e.c)}) · +${r && r.g}/h (ręcznie ${e.g.toFixed(2)}) · zwrot ${r && r.d} d (ręcznie ${days})`); });
  // CBM ze strony Budynków FŻ (świeższe niż odczyt Ustawień surowców): Alfa 10 → 20 = −10%
  await p.evaluate((A1) => { localStorage.setItem('ogc_amort_fresh', JSON.stringify({ [A1]: { lfb: { 12111: 20 }, lfbTs: Date.now() } })); }, A1);
  const R2 = await run(), m2 = R2['mine|' + A1 + '|1'], e2 = fl(fl(60 * 1.5 ** 30) * 0.9);
  console.log(`${m2 && m2.c.m === e2 ? '✔' : '✖'} CBM 20 ze strony Budynków FŻ: metal ${m2 && m2.c.m} (ręcznie ${e2})`); if (!(m2 && m2.c.m === e2)) bad++;
  // 54.870: Megalit 10 (fresh) → −10% budynków FŻ Rock'tal; zwrot tylko w deuterze; planeta szacowana ze wzorów; anomalie; nazwy z gry
  const N = await p.evaluate((A1) => {
    const A = window.__App.Features.Amort, U = window.__App.Utils, out = {};
    localStorage.setItem('ogc_amort_fresh', JSON.stringify({ [A1]: { lfb: { 12108: 10 }, lfbTs: Date.now(), anom: { 45: 5, 4003: 2 }, anomTs: Date.now() } }));
    let st = A.model(); const mg = A.calc.rank(st, A.opts()).find(x => x.key === 'lfb|' + A1 + '|12106'); out.meg = mg && mg.cost;
    const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')); cfg.target = 'd'; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg));
    const rd = A.calc.rank(A.model(), A.opts()); out.dMetal = (rd.find(x => x.key === 'mine|' + A1 + '|1') || {}).gainH; out.dDeut = (rd.find(x => x.key === 'mine|' + A1 + '|3') || {}).gainH;
    cfg.target = 'all'; cfg.anom = { on: true, li: 2, loot: { m: 1e6 } }; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg));
    localStorage.setItem('ogc_amort_speed', '4');
    const ra = A.calc.rank(A.model(), A.opts()); const sc = ra.find(x => x.type === 'anom' && x.id === '45'), rm = ra.find(x => x.type === 'anom' && x.id === '4003');
    out.sc = sc && { c: sc.cost, g: sc.gainH }; out.rm = rm && { c: rm.cost, g: rm.gainH };
    // planeta bez Ustawień surowców: kopalnie z Imperium, temp 40, pozycja 8 → szacunek
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ [A1]: '111', '[4:40:8]': '444' }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[4:40:8]': { bld: { 1: 20, 2: 18, 3: 15 }, temp: 40, lfb: {} } }));
    st = A.model(); const P = st.planets['[4:40:8]']; out.est = P && { est: P.est, base: P.base }; out.warn = A._warnHtml(st);
    localStorage.removeItem('ogc_planet_resources'); cfg.anom = { on: false }; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); localStorage.removeItem('ogc_amort_fresh');
    // nazwy z gry: aria-label elementów [data-technology]
    const ul = document.createElement('ul'); ul.innerHTML = '<li data-technology="12106" aria-label="Kuźnia magmy"></li><li data-technology="1" aria-label="Kopalnia metalu X"></li>'; document.body.appendChild(ul);
    U.captureGameNames(document); ul.remove();
    out.nm = [A.name({ type: 'lfb', id: '12106' }), A.name({ type: 'mine', id: '1' }), window.__App.Config.costs.m_mine.name];
    localStorage.removeItem('ogc_game_names');
    // moduł Anomalie: przycisk na belce i okno
    out.btn = !!document.getElementById('ogc-anom-btn-tb');
    return out; }, A1);
  const g4 = (L) => L * Math.pow(1.1, L);
  const megOk = N.meg && N.meg.m === fl(fl(10000 * 1.4 ** 10 * 11) * 0.9) && N.meg.d === fl(fl(1000 * 1.4 ** 10 * 11) * 0.9);
  console.log(`${megOk ? '✔' : '✖'} Megalit 10: Kuźnia Magmy ${JSON.stringify(N.meg)}`); if (!megOk) bad++;
  const dOk = N.dMetal === 0 && N.dDeut > 0; console.log(`${dOk ? '✔' : '✖'} zwrot w deuterze: metal +${N.dMetal}/h, deuter +${N.dDeut && N.dDeut.toFixed(1)}/h`); if (!dOk) bad++;
  const scG = 15.36 * 4 * (g4(6) - g4(5)) * 2, rmG = 0.002 * 1e6 / 24;
  const anOk = N.sc && N.sc.c.m === fl(90 * 1.5 ** 5) && Math.abs(N.sc.g - scG) < 0.01 && N.rm && N.rm.c.m === fl(112500 * 1.5 ** 2) && Math.abs(N.rm.g - rmG) < 0.01;
  console.log(`${anOk ? '✔' : '✖'} anomalie: skaner ${JSON.stringify(N.sc)} (ręcznie +${scG.toFixed(2)}/h), recykling metalu ${JSON.stringify(N.rm)} (ręcznie +${rmG.toFixed(2)}/h)`); if (!anOk) bad++;
  const eB = N.est && N.est.base, estOk = N.est && N.est.est && Math.abs(eB.m - 30 * g4(20) * 4 * 1.35) < 0.01 && Math.abs(eB.c - 20 * g4(18) * 4) < 0.01 && Math.abs(eB.d - 10 * g4(15) * (1.44 - 0.16) * 4) < 0.01 && /Szacunek ze wzorów gry dla 1 planet/.test(N.warn);
  console.log(`${estOk ? '✔' : '✖'} planeta szacowana [4:40:8]: ${JSON.stringify(N.est)}`); if (!estOk) bad++;
  const nmOk = N.nm[0] === 'Kuźnia magmy' && N.nm[1] === 'Kopalnia metalu X' && N.nm[2] === 'Kopalnia metalu X';
  console.log(`${nmOk ? '✔' : '✖'} nazwy z gry: ${JSON.stringify(N.nm)}`); if (!nmOk) bad++;
  console.log(`${N.btn ? '✔' : '✖'} przycisk 🌀 Anomalie na belce`); if (!N.btn) bad++;
  const W = await p.evaluate((A1) => { localStorage.setItem('ogc_amort_fresh', JSON.stringify({ [A1]: { anom: { 45: 5, 4003: 2 }, anomTs: Date.now() } }));
    const cfg = JSON.parse(localStorage.getItem('ogc_amort_cfg')); cfg.anom = { on: false, li: 2, loot: { m: 1e6 } }; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg));
    document.getElementById('ogc-anom-btn-tb').click(); const el = document.getElementById('ogc-anom'), t = el ? el.textContent : '';
    const r = { open: !!el && el.style.display === 'flex', rows: el ? el.querySelectorAll('#an-body table')[2].querySelectorAll('tr').length - 1 : 0, lit: /Razem/.test(t) };
    window.__App.Features.Anom.close(); localStorage.removeItem('ogc_amort_fresh'); cfg.anom = { on: false }; localStorage.setItem('ogc_amort_cfg', JSON.stringify(cfg)); return r; }, A1);
  const wOk = W.open && W.rows === 2 && W.lit; console.log(`${wOk ? '✔' : '✖'} okno Anomalie: ${JSON.stringify(W)}`); if (!wOk) bad++;
  // v54.862: Dane → wzmacniacze tylko posiadane (tu: brak), ostrzeżenie o brakującym rozkładzie z linkami do Ustawień surowców
  const D = await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[3:300:9]': '333', '[3:300:9]m': '334' }));
    const A = window.__App.Features.Amort, st = A.model(); return { data: A.renderData(st), warn: A._warnHtml(st) }; });
  const ampOk = /Nie masz żadnego budynku wzmacniającego/.test(D.data) && !/class="am-amp"/.test(D.data);
  const warnOk = /Brak rozkładu produkcji dla 1 planet/.test(D.warn) && /component=resourcesettings&amp;cp=333|component=resourcesettings&cp=333/.test(D.warn) && !/334/.test(D.warn);
  // 54.869: w budowie — kopalnia metalu Alfy 30→31 i plazma 15→16: ranking liczy od 31 / 16 (znak ⏳), cel 30→31 z Zwrotu jest osiągnięty
  const B = await p.evaluate(() => { localStorage.setItem('ogc_in_production_v1', JSON.stringify({ updatedAt: Date.now(), items: { a: { coords: '[1:100:5]', component: 'supplies', id: '1', fromLevel: 30, toLevel: 31 }, b: { coords: '[konto]', component: 'research', id: '122', fromLevel: 15, toLevel: 16 } } }));
    const A = window.__App.Features.Amort, st = A.model(), r = A.calc.rank(st, A.opts()), m = r.find(x => x.key === 'mine|[1:100:5]|1'), pl = r.find(x => x.type === 'plasma');
    A._gdc = null; const done = A.goalDone({ roi: { type: 'mine', p: '[1:100:5]', id: '1', to: 31 }, lT: 31 }), notYet = A.goalDone({ roi: { type: 'mine', p: '[1:100:5]', id: '1', to: 32 }, lT: 32 });
    return { mFrom: m && m.from, plFrom: pl && pl.from, bl: st.building, done, notYet }; });
  const bOk = B.mFrom === 31 && B.plFrom === 16 && B.bl['mine|[1:100:5]|1'] === 31 && B.bl['plasma||122'] === 16 && B.done === true && B.notYet === false;
  console.log(`${bOk ? '✔' : '✖'} w budowie: metal od ${B.mFrom}, plazma od ${B.plFrom}, znaczniki ${JSON.stringify(B.bl)}, cel 30→31 osiągnięty: ${B.done}, 31→32: ${B.notYet}`); if (!bOk) bad++;
  // 54.869: automatyczne usuwanie: cel z Zwrotu (metal 30→31, budowa ruszyła) znika z listy z komunikatem; cel 31→32 zostaje
  const AR = await p.evaluate(async () => { localStorage.setItem('ogc_goals', JSON.stringify([{ m: 1, c: 1, d: 0, preset: 'm_mine', lF: 30, lT: 31, multiplier: 1, name: 'Kopalnia Metalu (Poz. 30→31) [1:100:5]', roi: { key: 'mine|[1:100:5]|1|31', type: 'mine', p: '[1:100:5]', id: '1', to: 31 } }, { m: 1, c: 1, d: 0, preset: 'm_mine', lF: 31, lT: 32, multiplier: 1, name: 'Kopalnia Metalu (Poz. 31→32) [1:100:5]', roi: { key: 'mine|[1:100:5]|1|32', type: 'mine', p: '[1:100:5]', id: '1', to: 32 } }]));
    window.__App.Features.Amort._gdc = null; window.__App.UI._renderStatsImpl(); await new Promise(r => setTimeout(r, 300));
    return { goals: JSON.parse(localStorage.getItem('ogc_goals')).map(g => g.lT), toast: Array.from(document.querySelectorAll('.ogc-rs-toast')).map(e => e.textContent).join(' | ') }; });
  const arOk = JSON.stringify(AR.goals) === '[32]' && /Cel osiągnięty i usunięty z listy: Kopalnia Metalu \[1:100:5\]/.test(AR.toast);
  console.log(`${arOk ? '✔' : '✖'} auto-usuwanie celu: zostały ${JSON.stringify(AR.goals)} · komunikat: ${AR.toast}`); if (!arOk) bad++;
  await p.evaluate(() => localStorage.removeItem('ogc_in_production_v1'));
  const gone = await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111' })); return Object.keys(window.__App.Features.Amort.model().planets); });
  const goneOk = JSON.stringify(gone) === JSON.stringify(['[1:100:5]']); console.log(`${goneOk ? '✔' : '✖'} planeta spoza listy planet poza rankingiem: ${JSON.stringify(gone)}`); if (!goneOk) bad++;
  console.log(`${ampOk ? '✔' : '✖'} wzmacniacze: tylko posiadane · ${warnOk ? '✔' : '✖'} ostrzeżenie z linkiem do Ustawień surowców planety [3:300:9]`); if (!ampOk) bad++; if (!warnOk) bad++;
  // 54.876: Klasa — ekspedycje przy zmianie na / z Odkrywcy: surowce × / ÷ (1,5 × prędkość), sloty ± 2; kopalnie: Zbieracz +25%
  const K = await p.evaluate(() => { const A = window.__App.Features.Amort, C = A.calc, v = { m: 1, c: 1, d: 1 };
    const mk = (cls) => { const st = A.model(); st.cls = cls; st.speed = 4; st.expe = { n: 10, resBase: { m: 1e6, c: 0, d: 0 }, shipBase: { m: 2e5, c: 0, d: 0 }, bR: 0, bS: 0, slots0: 5, slots: 5 }; return st; };
    const c = mk('collector'), d = C.scenario(c, 'discoverer', {}), x = mk('discoverer'), y = C.scenario(x, 'collector', {});
    return { c: C.expeValue(c, v), d: C.expeValue(d, v), x: C.expeValue(x, v), y: C.expeValue(y, v), mc: C.prod(c, 'm'), my: C.prod(y, 'm'), mx: C.prod(x, 'm'), base: Object.values(x.planets).reduce((a, P) => a + P.base.m, 0) }; });
  const kOk = Math.abs(K.d - (1e6 * 6 + 2e5) * 7 / 5) < 1 && Math.abs(K.y - (1e6 / 6 + 2e5) * 3 / 5) < 1 && Math.abs(K.c - 1.2e6) < 1 && Math.abs((K.my - K.mx) - K.base * 0.25) < 1;
  console.log(`${kOk ? '✔' : '✖'} Klasa: ekspedycje Zbieracz→Odkrywca ${Math.round(K.c)}→${Math.round(K.d)}, Odkrywca→Zbieracz ${Math.round(K.x)}→${Math.round(K.y)}, kopalnie Zbieracza +${Math.round(K.my - K.mx)} (25% bazy ${Math.round(K.base * 0.25)})`); if (!kOk) bad++;
  // 54.997: Kolektorowe Wzmocnienie Rock'talów (12218) — +0,2% / poziom do bonusów Zbieracza: kopalnie 25% × 1,002, pełzacze × (1 + 0,5 · 1,002) / 1,5
  const CE = await p.evaluate(() => { const A = window.__App.Features.Amort, now = Date.now(), A1 = '[1:100:5]';
    const rs2 = { [A1]: { lvl: { 1: 30, 2: 25, 3: 22 }, mine: { m: 60000, c: 30000, d: 15000 }, efree: 5000, ts: now - 60000, name: 'Alfa', cls: 'collector', clsId: '1004', crawl: { n: 100, max: 100 },
      rows: { 1: { lvl: 30, m: 60000 }, 2: { lvl: 25, c: 30000 }, 3: { lvl: 22, d: 15000 }, 12106: { lvl: 1, m: 1200 }, 1004: { m: 15000, c: 7500, d: 3750 }, 217: { lvl: 100, m: 2700, c: 1350, d: 675 } } } };
    localStorage.setItem('ogc_amort_rs', JSON.stringify(rs2)); localStorage.setItem('ogc_planet_ids', JSON.stringify({ [A1]: '111' }));
    localStorage.setItem('ogc_amort_lft', JSON.stringify({ byPlanet: {}, totals: {}, cls: { collector: 0 }, ts: now - 1000 }));
    localStorage.setItem('ogc_amort_fresh', JSON.stringify({ [A1]: { lft0: { 12218: 1 }, lftTs: now } }));
    const x = A.calc.rank(A.model(), A.opts()).find(r => r.key === 'tech|' + A1 + '|12218');
    rs2[A1].cls = ''; delete rs2[A1].clsId; localStorage.setItem('ogc_amort_rs', JSON.stringify(rs2));
    const none = !A.calc.rank(A.model(), A.opts()).some(r => r.key === 'tech|' + A1 + '|12218');
    ['ogc_amort_lft', 'ogc_amort_fresh'].forEach(k => localStorage.removeItem(k));
    return { g: x && x.gainH, c: x && x.cost, txt: x && A.explain(x), none: none }; });
  const ceG = (60000 + 30000 * 1.5 + 15000 * 3) * (0.25 * 0.002 + 0.045 * (1.501 / 1.5 - 1));
  const ceOk = CE.g != null && Math.abs(CE.g - ceG) < 0.01 && CE.c.m === 300000 && CE.c.c === 180000 && CE.c.d === 120000 && /Zbieracz/.test(CE.txt) && CE.none;
  console.log(`${ceOk ? '✔' : '✖'} 12218 Kolektorowe Wzmocnienie: +${CE.g && CE.g.toFixed(2)}/h (ręcznie ${ceG.toFixed(2)}), koszt ${JSON.stringify(CE.c)}, bez klasy Zbieracz — brak w rankingu: ${CE.none}`); if (!ceOk) bad++;
  // 55.000: Wzmocnienie Odkrywcy Kaeleshów (14218) — +0,2% / poziom znalezisk surowców i statków z ekspedycji (jak OGameNexus), tylko Odkrywca
  const DE = await p.evaluate(() => { const A = window.__App.Features.Amort, C = A.calc, A1 = '[1:100:5]', fresh = { [A1]: { lft0: { 14218: 1 }, lftTs: Date.now() } };
    const mk = (cls) => { const st = A.model(); st.cls = cls; st.etech = []; st.expe = { n: 10, resBase: { m: 1e6, c: 0, d: 0 }, shipBase: { m: 0, c: 0, d: 0 }, bR: 0, bS: 0, slots0: 5, slots: 5 }; C.discEnh(st, fresh, A); return st; };
    const x = C.rank(mk('discoverer'), A.opts()).find(r => r.key === 'etech|' + A1 + '|14218'), none = !C.rank(mk('collector'), A.opts()).some(r => r.key === 'etech|' + A1 + '|14218');
    return { g: x && x.gainH, c: x && x.cost, txt: x && A.explain(x), none: none }; });
  const deOk = DE.g != null && Math.abs(DE.g - 1e6 * 0.002 / 24) < 0.01 && DE.c.m === 300000 && DE.c.c === 180000 && DE.c.d === 120000 && /Odkrywca/.test(DE.txt) && DE.none;
  console.log(`${deOk ? '✔' : '✖'} 14218 Wzmocnienie Odkrywcy: +${DE.g && DE.g.toFixed(3)}/h (ręcznie ${(1e6 * 0.002 / 24).toFixed(3)}), koszt ${JSON.stringify(DE.c)}, bez klasy Odkrywca — brak: ${DE.none}`); if (!deOk) bad++;
  console.log('błędy:', JSON.stringify(errs.slice(0, 3))); if (errs.length) bad++;
  console.log(bad ? `✖ niezgodnych: ${bad}` : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
