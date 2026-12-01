// v54.951: Analiza konta → „Rozkład punktów” (Konto / Planety / Flota) — pomysł z InfoCompte, dane z rankingu + Imperium + floty.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="5:125:8"><meta name="ogame-planet-type" content="planet"></head><body><div id="eventboxContent"></div></body></html>';
const now = Date.now();
const R = { '[5:125:8]': { name: 'Mysteryland', bld: { '1': 40, '2': 30, '3': 30, '4': 20, '14': 10, '22': 10 }, lfb: { '11101': 40 }, def: { '401': 1000 }, sats: 0, crawlers: 100, ts: now },
  '[5:125:8]m': { name: 'Księżyc', bld: { '41': 8, '42': 5 }, def: {}, ts: now, isMoon: true },
  '[5:75:8]': { name: 'Altheris', bld: { '1': 35, '2': 28 }, def: {}, ts: now } };
const LOG = [{ ts: now, day: 'x', total: 98000000, eco: 60000000, res: 14000000, mil: 24000000, rTot: 212, lfB: 6000000, lfR: 4000000 }];
const NEAR = { ts: now, s: 98000000, lo: 39200000, hi: 137200000, sc: [99000000, 98500000, 97000000, 90000000, 80000000, 70000000, 60000000] };
const FL = [{ isOwn: true, arrival: Math.floor(now / 1000) + 600, details: 'Duży transporter: 100\nSonda szpiegowska: 1' }];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, R, LOG, NEAR, FL]) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1');
      localStorage.setItem('ogc_planet_resources', JSON.stringify(R)); localStorage.setItem('ogc_points_log', JSON.stringify(LOG)); localStorage.setItem('ogc_hs_near', JSON.stringify(NEAR));
      localStorage.setItem('ogc_fleet', JSON.stringify({ ships: { '203': 1000, '202': 500 }, ts: Date.now() })); localStorage.setItem('ogame_live_flights_v35', JSON.stringify(FL));
      localStorage.setItem('ogc_in_production_v1', JSON.stringify({ items: { a: { points: 2500000, seenAt: Date.now() } } })); localStorage.setItem('ogc_last_points_snapshot', String(Date.now())); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, R, LOG, NEAR, FL]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2000);
  const D = await p.evaluate(() => { const D = window.__App.PointsSplit.compute(); return { v: D.v, sum: D.sum, indes: D.indes, ip: D.ip, lose: D.lose, gain: D.gain, fl: D.fleet.rows.map(r => [r.id, r.home, r.air, r.n]), fpts: D.fleet.pts, pl: D.planets.map(x => [x.c, x.moon, Math.round(x.t)]) }; });
  const sumV = Object.values(D.v).reduce((a, x) => a + x, 0);
  t(Math.abs(sumV - 98000000) < 2 && D.v.res === 14000000 && D.v.lfb === 6000000 && D.v.lfr === 4000000, 'Konto: badania i FŻ z rankingu, kategorie sumują się do sumy z rankingu · ' + JSON.stringify(D.v));
  // kopalnia metalu 40 poz.: Σ (60+15)·1,5^(k−1) / 1000
  let mm = 0; for (let k = 1; k <= 40; k++) mm += Math.floor(60 * 1.5 ** (k - 1)) + Math.floor(15 * 1.5 ** (k - 1));
  t(D.v.mines > mm / 1000 && D.v.moon > 0 && D.v.def === 2000, 'kopalnie z poziomów (koszt ÷ 1000), budynki księżyca osobno, obrona 1000 wyrzutni = 2000 pkt · ' + Math.round(D.v.mines) + ' / ' + Math.round(D.v.moon));
  t(D.indes === 98000000 - D.v.ships - D.v.def, 'niezniszczalne = suma − statki − obrona');
  // [55.002] odczyt obrony z tekstu tabeli Imperium (ogc_empire_bld) gubił cyfry — dokładne dane JSON (ogc_planet_resources) mają pierwszeństwo
  const D2 = await p.evaluate(() => { localStorage.setItem('ogc_empire_bld', JSON.stringify({ '[5:125:8]': { bld: {}, lfb: {}, def: { 401: 200 }, ts: Date.now() }, '[5:75:8]': { bld: {}, lfb: {}, def: { 401: 50 }, ts: Date.now() } }));
    const v = window.__App.PointsSplit.compute().v.def; localStorage.removeItem('ogc_empire_bld'); return v; });
  // [55.002] tabela Planety w kolejności panelu planet gry (zapamiętanej), nie wg sumy
  const ordr = await p.evaluate(() => { localStorage.setItem('ogc_planet_order', JSON.stringify(['[5:75:8]', '[5:125:8]'])); const PS = window.__App.PointsSplit, h = PS._plHtml(PS.compute());
    return [h.indexOf('[5:75:8]'), h.indexOf('[5:125:8]')]; });
  t(ordr[0] >= 0 && ordr[1] > ordr[0], 'Planety w kolejności panelu gry: Altheris (mniej punktów) przed Mysteryland · ' + JSON.stringify(ordr));
  // [55.003] sortowanie po kolumnie (klik w nagłówek), drugi klik odwraca, „Koord.” = kolejność z gry
  const so = await p.evaluate(() => { const PS = window.__App.PointsSplit, D = PS.compute(), at = () => { const h = PS._plHtml(D); return h.indexOf('[5:125:8]') < h.indexOf('[5:75:8]') ? 'M' : 'A'; };
    const out = { game: at() };
    localStorage.setItem('ogc_ps_sort', JSON.stringify({ k: 't', dir: 'desc' })); out.sumDesc = at(); out.arrow = /Suma ▼/.test(PS._plHtml(D));
    localStorage.setItem('ogc_ps_sort', JSON.stringify({ k: 't', dir: 'asc' })); out.sumAsc = at();
    localStorage.setItem('ogc_ps_sort', JSON.stringify({ k: 'def', dir: 'desc' })); out.defDesc = at();
    localStorage.setItem('ogc_ps_sort', JSON.stringify({ k: 'game', dir: 'desc' })); out.back = at(); localStorage.removeItem('ogc_ps_sort'); return out; });
  t(so.game === 'A' && so.sumDesc === 'M' && so.arrow && so.sumAsc === 'A' && so.defDesc === 'M' && so.back === 'A', 'sortowanie: Suma ▼ (Mysteryland pierwsza), Suma ▲ odwraca, Obrona, „Koord.” wraca do kolejności gry · ' + JSON.stringify(so));
  t(D2 === 2100, 'obrona: JSON Imperium (1000 wyrzutni) wygrywa z błędnym odczytem tabeli (200); planeta bez JSON-a bierze odczyt tabeli (50 → 100 pkt) · ' + D2);
  t(D.lose && D.lose.d < 0 && D.gain && D.gain.d === 2 && D.gain.to === 210, 'miejsca: po utracie floty spadek, po kolejkach (+2,5M) +2 miejsca (#212 → #210) · ' + JSON.stringify([D.lose, D.gain]));
  const dt = D.fl.find(r => r[0] === '203');
  t(dt && dt[1] === 1000 && dt[2] === 100 && dt[3] === 1100 && D.fl.some(r => r[0] === '217' && r[3] === 100), 'Flota: na planetach + w locie (DT 1000 + 100), pełzacze z Imperium · ' + JSON.stringify(D.fl));
  t(D.pl.length === 2 && D.pl.find(x => x[0] === '[5:125:8]')[1] === true, 'Planety: planeta razem z księżycem · ' + JSON.stringify(D.pl));
  // okno Analizy konta: sekcja, przełączniki, zwijanie
  await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(300);
  const st = async () => p.evaluate(() => { const b = document.querySelector('#ogc-acct-popup #ogc-ps'); return b ? { on: (b.querySelector('.tabs .on') || {}).textContent, rows: b.querySelectorAll('.r').length, pie: b.querySelectorAll('.ogc-ps-pie circle').length, g: b.querySelectorAll('.g').length, txt: b.textContent } : null; });
  let s = await st();
  t(s && s.on === 'Konto' && s.rows === 9 && s.pie >= 8 && /Niezniszczalne/.test(s.txt) && /#212 → #210/.test(s.txt), 'okno Analiza konta: sekcja Rozkład punktów — tabela, wykres, Niezniszczalne, W budowie · ' + (s && s.txt.slice(0, 120)));
  await p.click('#ogc-ps [data-ps-view="pl"]'); s = await st();
  t(s && s.on === 'Planety' && s.g === 3 && /Mysteryland/.test(s.txt) && /\+ księżyc/.test(s.txt), 'przełącznik → Planety (tabela, księżyc dołączony)');
  await p.click('#ogc-ps [data-ps-view="fl"]'); s = await st();
  t(s && s.on === 'Flota' && /W locie/.test(s.txt) && /Policzone z floty/.test(s.txt), 'przełącznik → Flota (na planetach / w locie / punkty)');
  await p.evaluate(() => { localStorage.setItem('ogc_in_production_v1', JSON.stringify({ items: { a: { points: 2500000, seenAt: Date.now() }, '[5:125:8]|supplies|1': { component: 'supplies', id: '1', coords: '[5:125:8]', name: 'Kopalnia metalu', fromLevel: 40, toLevel: 41, points: 21250000, seenAt: Date.now(), finishAt: Date.now() + 3600000 } } })); });
  await p.click('#ogc-ps [data-ps-view="bud"]'); s = await st();
  t(s && s.on === 'W budowie' && /Kopalnia metalu/.test(s.txt) && /40→41/.test(s.txt) && /Mysteryland/.test(s.txt) && /Razem w kolejkach/.test(s.txt), '[55.022] zakładka W budowie: lista kolejek (planeta, element, poziomy, punkty, koniec) · ' + (s && s.txt.slice(0, 160)));
  await p.click('#ogc-ps [data-ps-view="fl"]');
  const w = await p.evaluate(() => { const b = document.querySelector('#ogc-acct-popup'); return b.scrollWidth <= b.clientWidth + 1; });
  t(w, 'mieści się w oknie (bez poziomego przewijania okna)');
  if (process.env.SHOT) { for (const v of ['acc', 'pl', 'fl']) { await p.click('#ogc-ps [data-ps-view="' + v + '"]'); await p.locator('#ogc-ps').screenshot({ path: process.env.SHOT.replace('.png', '-' + v + '.png') }); } }
  await p.click('#ogc-ps .hd b'); s = await st();
  t(s && s.rows === 0 && s.g === 0, 'zwijanie sekcji (pamięta stan)');
  await p.reload(); await p.waitForTimeout(1500); await p.evaluate(() => window.__App.UI.openAccountPopup()); await p.waitForTimeout(300);
  s = await st(); t(s && s.g === 0 && s.on === 'Flota', 'po przeładowaniu: zwinięta, zapamiętany widok Flota');
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
