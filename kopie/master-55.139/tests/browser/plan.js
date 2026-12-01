// v54.872: Plan rozbudowy — czasy budowy wzorami gry, czekanie na surowce i kolejki, daty przy celach, zakładka Plan.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-universe-speed" content="4"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const now = Date.now();
const rs = { '[1:100:5]': { lvl: { 1: 30, 2: 25, 3: 22 }, mine: { m: 60000, c: 30000, d: 15000 }, efree: 1e9, ts: now - 60000, name: 'Alfa', rows: { 1: { lvl: 30, m: 60000 }, 2: { lvl: 25, c: 30000 }, 3: { lvl: 22, d: 15000 }, 122: { lvl: 15, m: 9000, c: 2970, d: 742.5 } } },
  '[2:200:8]': { lvl: { 1: 28, 2: 24, 3: 20 }, mine: { m: 50000, c: 25000, d: 12000 }, efree: 1e9, ts: now - 60000, name: 'Beta', rows: { 122: { lvl: 15, m: 7500, c: 1650, d: 396 } } } };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, rs, now]) => {
    const S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    S('ogc_amort_rs', rs); S('ogc_trade_ratio', { m: 3, c: 2, d: 1 }); S('ogc_amort_cfg', { expeOff: true }); S('ogc_planet_ids', { '[1:100:5]': '111', '[2:200:8]': '222' });
    S('ogc_planet_resources', { '[1:100:5]': { m: 0, c: 0, d: 0, bld: { 14: 10, 15: 2, 31: 12 }, ts: now }, '[2:200:8]': { m: 0, c: 0, d: 0, bld: { 14: 8, 15: 0, 31: 10 }, ts: now } });
    S('ogc_research_levels', { irn: 1, plasma_tech: 15 }); S('ogc_empire_split', { planets: { m: 0, c: 0, d: 0 }, moons: { m: 0, c: 0, d: 0 }, ts: now });
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, rs, now]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const R = await p.evaluate(() => {
    const A = window.__App.Features.Amort, out = {}, x = (o) => Object.assign({ p: '[1:100:5]', from: 30, cost: { m: 1e6, c: 5e5, d: 0 } }, o);
    out.sp = A.speed(); out.lab = A._labNet();
    out.hMine = A.stepHours(x({ type: 'mine', id: '1' }), 4, 22).h;            // 1,5e6 / (2500 · 11 · 4 · 4)
    out.hLow = A.stepHours(x({ type: 'mine', id: '1', from: 2 }), 4, 22).h;    // poziom 3: × 2/(7−2)
    out.hRes = A.stepHours(x({ type: 'plasma', id: '122', p: '' }), 4, 22).h;  // 1,5e6 / (1000 · 23 · 4)
    out.hLft = A.stepHours(x({ type: 'tech', id: '11202', from: 9 }), 4, 22).h; // 10 · baza · mnożnik^10 / 4 / 3600
    out.lft = window.__App.Config.lfTime['11202'];
    // plan bez zapasu surowców: pierwszy krok czeka na surowce; kolejka planety zajęta 5 h
    const P = window.__App.Features.Passive; localStorage.setItem('ogc_in_production_v1', JSON.stringify({ updatedAt: Date.now(), items: { a: { coords: '[2:200:8]', component: 'supplies', id: '4', fromLevel: 1, toLevel: 2, finishAt: P._srvNowMs() + 5 * 3.6e6 } } }));
    const st = A.model(), o = A.opts(), pl = A.plan(st, o, { days: 30, n: 8, queues: true });
    out.n = pl.length; out.first = pl[0] && { key: pl[0].key, ta: pl[0].tAfford, ts: pl[0].tStart, te: pl[0].tEnd, h: pl[0].hours, cost: pl[0].cost };
    out.rate = { m: A.calc.prod(st, 'm'), c: A.calc.prod(st, 'c'), d: A.calc.prod(st, 'd') };
    out.mono = pl.every((s, i) => i === 0 || s.tAfford >= pl[i - 1].tAfford - 1e-9);
    out.queueOk = pl.filter(s => s.q === 'b|[2:200:8]').every(s => s.tStart >= 5 - 1e-6);
    out.qSeq = Object.values(pl.reduce((m, s) => { (m[s.q] = m[s.q] || []).push(s); return m; }, {})).every(L => L.every((s, i) => i === 0 || s.tStart >= L[i - 1].tEnd - 1e-6));
    const s0 = pl[0], g = { roi: { type: s0.type, p: s0.p || '', id: s0.id, to: s0.to || s0.from + 1 } }; out.eta = A.goalEta(g);
    // zakładka Plan
    A._planDay = Math.floor((Date.now() + pl[0].tStart * 3.6e6 - new Date().setHours(0, 0, 0, 0)) / 864e5);   // dzień pierwszego kroku
    A.open(); A.tab = 'plan'; A.render(); const body = document.querySelector('#am-body');
    out.chips = body.querySelectorAll('[data-plan-day]').length; out.hours = (body.textContent.match(/\d\d:00/g) || []).length >= 8;
    A._planDay = 0; A.render(); { const lab = Array.from(document.querySelectorAll('#am-body .am-sec')).find(x => /najbliższe 24 h/.test(x.textContent)); const m = lab && lab.textContent.match(/(\d\d):00/);
      out.roll = !!m && +m[1] === new Date().getHours(); }
    A._planDay = Math.floor((Date.now() + pl[0].tStart * 3.6e6 - new Date().setHours(0, 0, 0, 0)) / 864e5); A.render();   // z powrotem dzień pierwszego kroku
    // 54.877: surowce w locie trafiają do puli w chwili przylotu
    { const P2 = window.__App.Features.Passive, arr = Math.round(P2._srvNowMs() / 1000) + 7200;
      localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 'x', isOwn: true, isReturn: true, arrival: arr, res: { m: 1e9, c: 1e9, d: 1e9 } }, { uid: 'y', isOwn: true, isReturn: true, arrival: arr - 999999, res: { m: 5e9, c: 0, d: 0 } }]));
      const pf = A.plan(A.model(), A.opts(), { days: 30, n: 3, queues: false });
      out.fly = { ta: pf[0] && pf[0].tAfford, sum: pf.flight };
      localStorage.removeItem('ogame_live_flights_v35'); }
    // 54.874: czas z gry (szczegóły badania FŻ) → poprawka dla planety, średnia dla innych planet
    const box = document.createElement('div'); box.innerHTML = '<div id="technologydetails" data-technology-id="12203"><div class="costs"><p>Wymagane do ulepszenia na poziom 8:</p></div><ul><li class="build_duration"><time class="value" datetime="PT3H26M39S">3g 26min. 39sek.</time></li></ul></div>';
    document.body.appendChild(box); out.capt = A.captureDuration(document); box.remove();
    const xq = (p) => ({ type: 'tech', id: '12203', p: p, from: 7, to: 8, cost: { m: 1, c: 1, d: 0 } });
    out.tf = JSON.parse(localStorage.getItem('ogc_time_factor') || '{}'); out.hA = A.stepHours(xq('[1:100:5]'), 4, 22); out.hB = A.stepHours(xq('[2:200:8]'), 4, 22);
    out.rawA = A.rawHours(xq('[1:100:5]'), 4, 22).h; out.dur = A._parseDur({ getAttribute: () => '', textContent: '1t 2d 3g 4min. 5sek.' });
    out.ui = { tab: !!document.querySelector('.am-tab[data-t="plan"]'), kpi: /Kroków w planie/.test(body.textContent), lanes: /Oś czasu/.test(body.textContent), rows: body.querySelectorAll('table tr').length };
    // 54.873: nazwy — etykieta przycisku nie jest nazwą; stare „Dodaj X do kolejki budowania” czyszczone; tabela bez przewijania w poziomie
    const U = window.__App.Utils, ul = document.createElement('div');
    ul.innerHTML = '<li data-technology="11202" aria-label="Wysokowydajne Ekstraktory i bardzo długa nazwa badania do zawijania"><button data-technology="11202" aria-label="Dodaj Wysokowydajne Ekstraktory do kolejki budowania"></button></li>';
    document.body.appendChild(ul); U.captureGameNames(document); ul.remove();
    out.nmLi = U.gameName('11202'); localStorage.setItem('ogc_game_names', JSON.stringify({ '3': 'Dodaj Ekstraktor deuteru do kolejki budowania' })); out.nmOld = U.gameName('3');
    U.applyGameNames(); out.nmCfg = window.__App.Config.costs.d_synth.name;
    const el = document.getElementById('ogc-amort'); el.style.width = '640px'; A.render(); const bd = document.querySelector('#am-body');
    out.ovf = { sw: bd.scrollWidth, cw: bd.clientWidth };
    return out; });
  if (shot) { await p.evaluate(() => { const el = document.getElementById('ogc-amort'); el.style.left = '10px'; el.style.top = '10px'; el.style.maxHeight = 'none'; });
    const el = await p.$('#ogc-amort'); await el.screenshot({ path: shot }); }
  let bad = 0; const t = (ok, msg) => { console.log((ok ? '✔ ' : '✖ ') + msg); if (!ok) bad++; }, near = (a, e) => Math.abs(a - e) < 1e-6 * Math.max(1, e);
  t(R.sp === 4 && R.lab === 22, 'prędkość 4 i sieć laboratoriów IRN 1 → 12 + 10 = ' + R.lab);
  t(near(R.hMine, 1.5e6 / (2500 * 11 * 4 * 4)), 'czas kopalni ' + R.hMine.toFixed(3) + ' h');
  t(near(R.hLow, 1.5e6 / (2500 * 11 * 4 * 4) * 2 / 5), 'czas niskiego poziomu (×2/5) ' + R.hLow.toFixed(3) + ' h');
  t(near(R.hRes, 1.5e6 / (1000 * 23 * 4)), 'czas badania ' + R.hRes.toFixed(3) + ' h');
  t(R.lft && near(R.hLft, 10 * R.lft[0] * Math.pow(R.lft[1], 10) / 4 / 3600), 'czas badania FŻ ' + R.hLft.toFixed(3) + ' h ' + JSON.stringify(R.lft));
  const f = R.first, need = f ? Math.max(f.cost.m / R.rate.m, f.cost.c / R.rate.c, f.cost.d > 0 ? f.cost.d / R.rate.d : 0) : 0;
  t(R.n > 0 && f && Math.abs(f.ta - need) < 0.01 && near(f.te, f.ts + f.h), 'pierwszy krok czeka na surowce: ' + (f && f.ta.toFixed(2)) + ' h (ręcznie ' + need.toFixed(2) + ' h), kroków ' + R.n);
  t(R.mono && R.queueOk && R.qSeq, 'kolejność: surowce rosnąco, zajęta kolejka (5 h) przesuwa start, kroki w kolejce jeden po drugim');
  t(R.eta && R.eta.e > R.eta.s && R.eta.s >= R.eta.a, 'data dla celu zapisana ' + JSON.stringify(R.eta && { a: new Date(R.eta.a).toISOString() }));
  t(R.ui.tab && R.ui.kpi && R.ui.lanes && R.ui.rows >= 2, 'zakładka Plan ' + JSON.stringify(R.ui));
  t(R.fly && Math.abs(R.fly.ta - 2) < 0.01 && R.fly.sum.m === 1e9, 'surowce w locie: pierwszy krok po przylocie floty (2 h) zamiast ' + (R.first && R.first.ta.toFixed(2)) + ' h z samej produkcji · ' + JSON.stringify(R.fly));
  t(R.roll, 'Dziś: oś od bieżącej godziny (okno 24 h)');
  t(R.chips >= 1 && R.hours, 'wybór dnia: ' + R.chips + ' dni, oś 00:00–21:00');
  t(R.capt && R.tf['lft|[1:100:5]'] && Math.abs(R.hA.h - 12399 / 3600) < 0.002 && R.hA.game && Math.abs(R.hB.h - 12399 / 3600) < 0.002 && R.dur === 604800 + 2 * 86400 + 3 * 3600 + 4 * 60 + 5, 'czas z gry: 3 g 26 min 39 s → ' + (R.hA && R.hA.h.toFixed(4)) + ' h (wzór ' + (R.rawA && R.rawA.toFixed(2)) + ' h), inna planeta ' + (R.hB && R.hB.h.toFixed(4)) + ' h');
  t(R.nmLi.startsWith('Wysokowydajne Ekstraktory i bardzo') && R.nmOld === 'Ekstraktor deuteru' && R.nmCfg === 'Ekstraktor deuteru', 'nazwy z gry: bez etykiet przycisków ' + JSON.stringify([R.nmOld, R.nmCfg]));
  t(R.ovf.sw <= R.ovf.cw + 1, 'okno 640 px: bez przewijania w poziomie ' + JSON.stringify(R.ovf));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
