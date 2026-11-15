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
    ['lfb|' + A1 + '|12106']: { c: { m: fl(10000 * 1.5 ** 10 * 11), c: fl(8000 * 1.5 ** 10 * 11), d: fl(4000 * 1.5 ** 10 * 11) }, g: 1200 }
  };
  let bad = 0;
  Object.keys(exp).forEach(k => { const e = exp[k], r = R[k]; const v = (c) => c.m + c.c * 1.5 + c.d * 3, days = Math.round(v(e.c) / (e.g * 24) * 100) / 100;
    const ok = r && r.c.m === e.c.m && r.c.c === e.c.c && r.c.d === e.c.d && Math.abs(r.g - e.g) < 0.02 && Math.abs(r.d - days) < 0.02; if (!ok) bad++;
    console.log(`${ok ? '✔' : '✖'} ${k}: koszt ${r ? JSON.stringify(r.c) : '—'} (ręcznie ${JSON.stringify(e.c)}) · +${r && r.g}/h (ręcznie ${e.g.toFixed(2)}) · zwrot ${r && r.d} d (ręcznie ${days})`); });
  // CBM ze strony Budynków FŻ (świeższe niż odczyt Ustawień surowców): Alfa 10 → 20 = −10%
  await p.evaluate((A1) => { localStorage.setItem('ogc_amort_fresh', JSON.stringify({ [A1]: { lfb: { 12111: 20 }, lfbTs: Date.now() } })); }, A1);
  const R2 = await run(), m2 = R2['mine|' + A1 + '|1'], e2 = fl(fl(60 * 1.5 ** 30) * 0.9);
  console.log(`${m2 && m2.c.m === e2 ? '✔' : '✖'} CBM 20 ze strony Budynków FŻ: metal ${m2 && m2.c.m} (ręcznie ${e2})`); if (!(m2 && m2.c.m === e2)) bad++;
  // v54.862: Dane → wzmacniacze tylko posiadane (tu: brak), ostrzeżenie o brakującym rozkładzie z linkami do Ustawień surowców
  const D = await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[3:300:9]': '333', '[3:300:9]m': '334' }));
    const A = window.__App.Features.Amort, st = A.model(); return { data: A.renderData(st), warn: A._warnHtml(st) }; });
  const ampOk = /Nie masz żadnego budynku wzmacniającego/.test(D.data) && !/class="am-amp"/.test(D.data);
  const warnOk = /Brak rozkładu produkcji dla 1 planet/.test(D.warn) && /component=resourcesettings&amp;cp=333|component=resourcesettings&cp=333/.test(D.warn) && !/334/.test(D.warn);
  const gone = await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111' })); return Object.keys(window.__App.Features.Amort.model().planets); });
  const goneOk = JSON.stringify(gone) === JSON.stringify(['[1:100:5]']); console.log(`${goneOk ? '✔' : '✖'} planeta spoza listy planet poza rankingiem: ${JSON.stringify(gone)}`); if (!goneOk) bad++;
  console.log(`${ampOk ? '✔' : '✖'} wzmacniacze: tylko posiadane · ${warnOk ? '✔' : '✖'} ostrzeżenie z linkiem do Ustawień surowców planety [3:300:9]`); if (!ampOk) bad++; if (!warnOk) bad++;
  console.log('błędy:', JSON.stringify(errs.slice(0, 3))); if (errs.length) bad++;
  console.log(bad ? `✖ niezgodnych: ${bad}` : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
