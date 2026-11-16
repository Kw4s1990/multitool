// v54.871: dziennik misji anomalii (karta misji + okno odbioru), łup na dobę dla Zwrotu, suma Imperium bez planet spoza listy, limit pełzaczy 50%.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    localStorage.setItem('ogc_trade_ratio', JSON.stringify({ m: 3, c: 2, d: 1 })); localStorage.setItem('ogc_amort_cfg', JSON.stringify({ expeOff: true }));
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  const R = await p.evaluate(() => {
    const App = window.__App, An = App.Features.Anom, out = {};
    const line = (cls, name, amt, extra) => '<div class="rewardLine"><span class="' + cls + '"></span><span class="rewardName">' + name + '</span><span class="rewardAmount" data-tooltip-title="' + amt + '">' + amt + '</span>' + (extra || '') + '</div>';
    const box = document.createElement('div');
    box.innerHTML = '<div class="anomalyMission" data-space-object-id="501"><div class="possibleRewardsList">' + line('metal', 'Metal', '9.999.999') + '</div><div class="rewardsCell">'
      + line('metal', 'Metal', '1.200.000') + line('crystal', 'Kryształ', '600.000') + line('deuterium', 'Deuter', '300.000') + line('', 'Lekki myśliwiec', '10', '<technology-icon fighterlight></technology-icon>')
      + line('lithium', 'Lit', '5.000') + '</div><span class="rewardCostsValue" title="2.000">2.000</span></div>'
      + '<div class="orionCollectRewards" data-space-object-id="502">' + line('metal', 'Metal', '800.000') + line('', 'Artefakty', '3', '<span class="artefact"></span>') + '</div>';
    document.body.appendChild(box); out.n1 = An.scanLog(document); out.n2 = An.scanLog(document);   // drugi raz: bez zmian
    const log = JSON.parse(localStorage.getItem('ogc_anom_log')); out.m501 = log['501']; out.m502 = log['502'];
    const s = An.logStats(30); out.stats = { n: s.n, m: s.m, c: s.c, li: s.li, art: s.art, cost: s.cost, days: s.days, shipV: Math.round(s.shipV) };
    // łup dla Zwrotu: z dziennika, z poprawką na posiadane budynki (4003 poz. 10 → baza / 1,02)
    localStorage.setItem('ogc_amort_fresh', JSON.stringify({ '[1:100:5]': { anom: { 4003: 10 }, anomTs: Date.now() } })); localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111' }));
    out.eff = An.effCfg().loot.m; const c = JSON.parse(localStorage.getItem('ogc_amort_cfg')); c.anom = { manual: true, loot: { m: 7 } }; localStorage.setItem('ogc_amort_cfg', JSON.stringify(c)); out.man = An.effCfg().loot.m;
    // okno modułu: dziennik widoczny
    An.open(); out.win = /Dziennik misji/.test(An.el.textContent) && /Misji: 2/.test(An.el.textContent); An.close();
    // suma Imperium: planeta spoza listy planet nie wchodzi
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[1:100:5]m': '112' }));
    App.Features.Passive.rebuildEmpireTotals({ '[1:100:5]': { m: 100, c: 10, d: 1, ts: 5 }, '[1:100:5]m': { m: 50, c: 0, d: 0, ts: 5 }, '[9:9:9]': { m: 1000, c: 1000, d: 1000, ts: 5 } });
    out.split = JSON.parse(localStorage.getItem('ogc_empire_split'));
    // limit pełzaczy 50%
    const C = App.Features.Amort.calc; out.crawl = C.crawlT({ crawlMul: 1 }, { crawl: { n: 5000, max: 6000, pc: { m: 0.0003 } } }, 'm');
    return out; });
  let bad = 0; const t = (ok, msg) => { console.log((ok ? '✔ ' : '✖ ') + msg); if (!ok) bad++; };
  t(R.n1 === 2 && R.n2 === 0, 'dziennik: 2 misje zapisane, ponowny odczyt bez duplikatów (' + R.n1 + '/' + R.n2 + ')');
  t(R.m501 && R.m501.m === 1200000 && R.m501.c === 600000 && R.m501.d === 300000 && R.m501.li === 5000 && R.m501.ships['204'] === 10 && R.m501.cost === 2000, 'karta misji: tylko zdobyte nagrody (bez „możliwych”) ' + JSON.stringify(R.m501));
  t(R.m502 && R.m502.m === 800000 && R.m502.art === 3, 'okno odbioru nagród ' + JSON.stringify(R.m502));
  t(R.stats.n === 2 && R.stats.m === 2000000 && R.stats.days === 1 && R.stats.shipV === Math.round(10 * (3000 + 1000 * 1.5) * 0.81), 'statystyki ' + JSON.stringify(R.stats));
  t(Math.abs(R.eff - 2000000 / 1.02) < 1 && R.man === 7, 'łup dla Zwrotu: z dziennika ' + Math.round(R.eff) + ' (2 mln / 1,02), ręcznie ' + R.man);
  t(R.win, 'okno Anomalie pokazuje dziennik');
  t(R.split.planets.m === 150 && R.split.nP === 1 && R.split.nM === 1 && R.split.skipped === 1, 'suma Imperium bez planety spoza listy: ' + JSON.stringify(R.split));
  t(Math.abs(R.crawl - 0.5) < 1e-9, 'pełzacze: limit 50% (' + R.crawl + ')');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
