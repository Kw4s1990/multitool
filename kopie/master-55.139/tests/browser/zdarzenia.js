// v54.936: lista zdarzeń w stylu MT — siatka, kolory misji, przygaszone powroty, 🔔 przypomnienie o przylocie, wyłącznik w ⚙.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const now = Math.floor(Date.now() / 1000);
const TT = (() => { const r = (a, b) => '\n    <tr>\n      <td colspan="2">' + a + '</td>\n      <td class="value">' + b + '</td>\n    </tr>';
  return ('<div class="htmlTooltip">\n<h1>Informacje o flocie:</h1>\n<table class="fleetinfo">\n<tr><th colspan="3">Statki:</th></tr>' + r('Duży transporter:', '360') + '\n<tr><td colspan="3">&nbsp;</td></tr>\n<tr><th colspan="3">Dostawa:</th></tr>' + r('Metal:', '12.000.000') + r('Kryształ:', '6.000.000') + r('Deuter:', '2.690.000') + r('Pożywienie:', '0') + '\n</table>\n</div>\n').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); })();
const row = (id, mt, back, arr, o, oc, n, d, dc) => '<tr class="eventFleet" id="eventRow-' + id + '" data-mission-type="' + mt + '" data-return-flight="' + back + '" data-arrival-time="' + arr + '"><td class="countDown"><span class="friendly">' + (arr - now) + 's</span></td><td class="arrivalTime">07:04:53 Czas</td><td class="missionFleet"><img alt=""></td><td class="originFleet"><figure class="planetIcon planet"></figure>' + o + '</td><td class="coordsOrigin"><a href="index.php?page=ingame&component=galaxy&galaxy=5&system=75">[' + oc + ']</a></td><td class="detailsFleet"><span>' + n + '</span></td><td class="icon_movement"><span data-tooltip-title="' + TT + '">&nbsp;</span></td><td class="destFleet">' + d + '</td><td class="destCoords"><a href="#">[' + dc + ']</a></td><td class="sendMail"><span class="reversal"><a class="icon_link recallFleet" data-fleet-id="' + id + '">↩</a></span></td><td class="sendProbe"></td><td class="sendMail"></td></tr>';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>td{font-size:11px;font-family:Verdana,Arial,sans-serif}#eventContent{background:url(data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7) repeat-y 5px 0}#customOgamePanelFull,#ogc-planets{display:none!important}#eventContent td.icon_movement span{background-image:linear-gradient(#fff,#fff)}#eventContent td.icon_movement_reserve{background-image:linear-gradient(#aaa,#aaa)}figure.planetIcon.moon{background-image:linear-gradient(#ccc,#ccc);width:14px;height:14px}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="5:75:8"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111">'
  + '<div id="planetList"><div class="smallplanet hightlightPlanet" id="planet-111"><a class="planetlink" href="?cp=111"><span class="planet-name">Altheris</span><span class="planet-koords">[5:75:8]</span></a></div></div>'
  + '<div id="eventboxContent" style="width:640px;margin:20px"><div id="eventHeader" style="height:24px;text-align:center"><h2 style="margin:0;font-size:13px">Zdarzenia</h2></div><table id="eventContent"><tbody>'
  + row(1, 3, 'false', now + 3, 'Altheris', '5:75:8', '841', 'Mysteryland', '5:125:8') + row(2, 3, 'true', now + 900, 'Helion', '5:250:8', '840', 'Mysteryland', '5:125:8').replace('<figure class="planetIcon planet"></figure>Helion', '<figure class="planetIcon moon"></figure>Helion').replace('<figure class="planetIcon planet"></figure>Helion', '<figure class="planetIcon moon"></figure>Helion')
  + row(3, 15, 'false', now + 5000, 'Mysteryland', '5:125:8', '840212', 'Bezgraniczny kosmos', '5:125:16') + row(5, 1, 'false', now + 7000, 'Wróg', '4:10:4', '120', 'Chivas', '4:253:8')
  + '</tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('ogc_planet_style_mt', 'true'); localStorage.setItem('ogc_evt_view', 'game');
      localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: '9_A', isOwn: true, isReturn: false, missionType: '15', missionName: 'Ekspedycja', themeKey: 'expedition', res: { m: 1990000, c: 1330000, d: 662930 }, arrival: Math.floor(Date.now() / 1000) + 3000, coordsOnly: '[5:125:16]', ships: { 203: 840212 } }])); } window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(1500);
  const st = await p.evaluate(() => { const r = id => document.getElementById('eventRow-' + id), cs = el => getComputedStyle(el);
    return { body: document.body.classList.contains('ogc-evt-mt'), grid: cs(r(1)).display, bl3: cs(r(1)).borderLeftColor, bl15: cs(r(3)).borderLeftColor, bl1: cs(r(5)).borderLeftColor, cnt: cs(r(1).querySelector('.detailsFleet')).color,
      back: cs(r(2).querySelector('.originFleet')).opacity, bells: document.querySelectorAll('#eventboxContent .ogc-bell').length, oneLine: Math.round(r(1).getBoundingClientRect().height), dbg: [cs(r(1)).borderLeftColor, cs(r(1)).getPropertyValue('--mc'), cs(r(1).querySelector('.detailsFleet')).color, cs(r(1).querySelector('.originFleet')).height] }; });
  t(st.body && st.grid === 'grid' && st.oneLine < 30, 'wiersze jako zwarta siatka w jednej linii · ' + JSON.stringify({ grid: st.grid, h: st.oneLine }));
  t(st.bl3 === 'rgb(99, 224, 161)' && st.bl15 === 'rgb(91, 157, 255)' && st.bl1 === 'rgb(255, 107, 122)' && st.cnt === 'rgb(99, 224, 161)', 'kolory misji: transport zielony, ekspedycja niebieska, atak czerwony; liczba statków w kolorze misji');
  const rc = await p.evaluate(() => { const a = document.querySelector('#eventRow-1 .recallFleet'), r = a.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { vis: r.width > 0, hit: !!(h && a.contains(h)), two: getComputedStyle(document.querySelectorAll('#eventRow-1 td.sendMail')[1]).display }; });
  t(rc.vis && rc.hit && rc.two === 'none', 'przycisk zawrócenia widoczny i klikalny (druga, pusta komórka sendMail ukryta) · ' + JSON.stringify(rc));
  const ar = await p.evaluate(() => { const sp = document.querySelector('#eventRow-1 td.icon_movement span'), r = sp.getBoundingClientRect(); return { w: Math.round(r.width), img: getComputedStyle(sp).backgroundImage !== 'none' }; });
  t(ar.w === 16 && ar.img, 'strzałka lotu z gry widoczna (obrazek gry zachowany, 16 px) · ' + JSON.stringify(ar));
  const bar = await p.evaluate(() => { const a = document.getElementById('eventRow-1').getBoundingClientRect(), b = document.getElementById('eventRow-2').getBoundingClientRect(); return { gap: Math.round(b.top - a.bottom), style: getComputedStyle(document.getElementById('eventRow-2')).borderLeftStyle }; });
  t(bar.gap === 0 && bar.style === 'solid', 'pasek misji ciągły: wiersze bez odstępu, powroty też linią ciągłą · ' + JSON.stringify(bar));
  t(st.back === '0.5' && st.bells === 4, 'powrót przygaszony, 🔔 przy każdym wierszu · ' + JSON.stringify({ back: st.back, bells: st.bells }));
  if (process.env.SHOT) await p.locator('#eventboxContent').screenshot({ path: process.env.SHOT });
  await p.evaluate(() => document.querySelector('#eventRow-1 .ogc-bell').click()); await p.waitForTimeout(200);
  const on = await p.evaluate(() => ({ cls: document.querySelector('#eventRow-1 .ogc-bell').classList.contains('on'), st: JSON.parse(localStorage.getItem('ogc_evt_bell') || '{}') }));
  t(on.cls && on.st['1'] && /Mysteryland \[5:125:8\]/.test(on.st['1'].to), '🔔 włączone dla floty (zapis celu i czasu) · ' + JSON.stringify(on.st));
  await p.waitForTimeout(4000);
  const due = await p.evaluate(() => ({ txt: document.body.innerText, st: JSON.parse(localStorage.getItem('ogc_evt_bell') || '{}') }));
  t(/🔔 Flota doleciała: Mysteryland \[5:125:8\]/.test(due.txt) && !due.st['1'], 'przy przylocie: komunikat „🔔 Flota doleciała…”, przypomnienie usunięte');
  // v54.940: przełącznik 📋 Lista MT / 🎮 Gra w okienku „Zdarzenia”
  const tb = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('#ogc-evt-tabs [data-ev]'), x => x.textContent + (x.classList.contains('on') ? '*' : '')).join('|'));
  t(tb === '📋 Lista MT|🎮 Gra*', 'przełącznik nad listą zdarzeń · ' + tb);
  t(await p.evaluate(() => !!document.querySelector('#eventHeader #ogc-evt-tabs.inhead')), 'przyciski w pasku tytułu „Zdarzenia”');
  await p.evaluate(() => { document.getElementById('eventRow-1').setAttribute('data-arrival-time', String(Math.floor(Date.now() / 1000) + 600)); /* [v54.969] lot 1 już doleciał (test dzwonka) — gra by go usunęła; tu dalej lecący */ document.getElementById('eventRow-1').insertAdjacentHTML('beforeend', '<td class="sendProbe"><a href="index.php?page=ingame&component=galaxy&galaxy=5&system=125&position=8&planetType=1&doScan=1"><span class="icon icon_eye"></span></a></td>'); window.__App.State.ui.content.style.display = 'none'; document.querySelector('#ogc-evt-tabs [data-ev="mt"]').click(); }); await p.waitForTimeout(1300);   // panel MT zminimalizowany
  const mv = await p.evaluate(() => { const h = document.getElementById('ogc-evt-mtlist'), rows = h.querySelectorAll('tr.ogc-mtrow'), gs = h.querySelectorAll('tr.ogc-mtgrp'), r0 = rows[0];
    return { g: Array.prototype.map.call(gs, x => x.querySelector('.gn').textContent).join(' | '), n: rows.length, grid: r0 ? getComputedStyle(r0).display : '', h: r0 ? Math.round(r0.getBoundingClientRect().height) : 0, bell: !!h.querySelector('.ogc-bell'), spy: h.querySelectorAll('td.ogc-sp a[href*="doScan=1"]').length, spyCut: Array.prototype.some.call(rows, r => r.scrollWidth > r.clientWidth + 1),
      panel: !!window.__App.State.ui.content.closest('#customOgamePanelFull'), tbl: getComputedStyle(document.getElementById('eventContent')).display, saved: localStorage.getItem('ogc_evt_view'), glast: gs[0] ? gs[0].querySelector('.gl').textContent : '' }; });
  t(mv.n === 4 && mv.grid === 'grid' && mv.h < 30 && !mv.bell && mv.spy === 1 && !mv.spyCut && /DO CELU|POWRÓT/.test(mv.g) && /ostatnia/.test(mv.glast) && mv.panel && mv.tbl === 'none' && mv.saved === 'mt', '📋 Lista MT w stylu gry: grupy misji z „ostatnia…”, lot w jednej linii, [55.009] 👁 Szpieguj z linku gry zamiast 🔔, nic nie wystaje; panel nietknięty · ' + JSON.stringify({ g: mv.g, n: mv.n, h: mv.h, spy: mv.spy, bell: mv.bell, cut: mv.spyCut }));
  const cl = await p.evaluate(async () => { const h = document.getElementById('ogc-evt-mtlist'), n0 = h.querySelectorAll('tr.ogc-mtrow').length; h.querySelector('tr.ogc-mtgrp').click(); await new Promise(r => setTimeout(r, 100)); const n1 = h.querySelectorAll('tr.ogc-mtrow').length; h.querySelector('tr.ogc-mtgrp').click(); await new Promise(r => setTimeout(r, 100)); return [n0, n1, h.querySelectorAll('tr.ogc-mtrow').length]; });
  const fit = await p.evaluate(() => { const h = document.getElementById('ogc-evt-mtlist'), R = h.getBoundingClientRect(); return Array.prototype.every.call(h.querySelectorAll('tr.ogc-mtrow td, tr.ogc-mtgrp td'), td => { const r = td.getBoundingClientRect(); return r.width === 0 || r.right <= R.right + 1; }); });
  const rr = await p.evaluate(() => { const td = document.querySelector('#ogc-evt-mtlist tr.ogc-mtrow td.ogc-res'); return td ? { t: td.textContent, fits: td.scrollWidth <= td.clientWidth + 1 } : null; });
  t(rr && /20\.7M/.test(rr.t) && rr.fits, 'ładunek z dymka gry (12M + 6M + 2,69M = 20.7M) mieści się w kolumnie · ' + JSON.stringify(rr));
  // v54.998: duże liczby i długie odliczanie mieszczą się w kolumnach (na telefonie „105 276” → „05 276”, „49min. 41sek” bez kropki)
  const big = await p.evaluate(() => { const E = window.__App.EventList, h = document.getElementById('ogc-evt-mtlist'), out = { cells: [] };
    out.fmt = [E._leftS(49 * 60 + 41), E._leftS(23 * 3600 + 59 * 60 + 59), E._leftS(2 * 86400 + 3 * 3600 + 15 * 60), E._ships(105276), E._ships(1105276), E._ships(250000000)];
    h.querySelectorAll('tr.ogc-mtrow').forEach(tr => { const cd = tr.querySelector('td.countDown span'), sh = tr.querySelector('td.detailsFleet span');
      cd.textContent = E._leftS(23 * 3600 + 59 * 60 + 59); sh.textContent = E._ships(999999); });
    h.querySelectorAll('tr.ogc-mtrow').forEach(tr => { const cd = tr.querySelector('td.countDown'), sh = tr.querySelector('td.detailsFleet'), sp = sh.querySelector('span');
      out.cells.push({ cd: cd.scrollWidth <= cd.clientWidth + 1, sh: sp.getBoundingClientRect().left >= sh.getBoundingClientRect().left - 0.5 && sp.getBoundingClientRect().right <= sh.getBoundingClientRect().right + 0.5 }); });
    return out; });
  t(JSON.stringify(big.fmt.map(s => s.replace(/[  ]/g, ' '))) === JSON.stringify(['49m 41s', '23g 59m 59s', '2d 3g 15m', '105 276', '1,11 mln', '250 mln']) && big.cells.length && big.cells.every(c => c.cd && c.sh),
    'krótkie odliczanie („49m 41s”, „23g 59m 59s”) i liczba statków (999 999 / „1,11 mln”) mieszczą się w kolumnach · ' + JSON.stringify(big));
  // [55.002] ⚙ w liście MT otwiera kalkulator zawrócenia wprost (bez sekcji Floty w panelu); ustawione zawrócenie = pasek pod misją, ✕ usuwa
  const fsr = await p.evaluate(async () => { const A = window.__App, h = document.getElementById('ogc-evt-mtlist'), EV = A.EventList, n0 = Math.floor(Date.now() / 1000), orig = EV._gameFlights;
    EV._gameFlights = () => [{ uid: 'fsu1', missionType: '4', isOwn: true, isReturn: false, arrival: n0 + 3000, startTime: n0 - 600, origin: 'Altheris [5:75:8]', dest: 'Mysteryland [5:125:8]', shipsTotal: 10, res: {} }];
    h._sig = null; EV.renderMT(h); const g = h.querySelector('[data-fs]'); if (!g) { EV._gameFlights = orig; return { gear: false }; }
    const cal = A.State.ui.customCalendar; cal.style.display = 'none'; const panel = document.getElementById('customOgamePanelFull'); if (panel) panel.style.display = 'none';
    g.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: 300, clientY: 200 })); await new Promise(r => setTimeout(r, 100));
    const opened = cal.style.display === 'block'; cal.style.display = 'none'; if (panel) panel.style.display = '';
    const uid = g.getAttribute('data-fs'), now = Math.floor(Date.now() / 1000) + (A.State.serverUnixOffset || 0); A.State.recallTargets[uid] = { clickUnix: now + 3600, targetUnix: now + 7200 };
    const ev = A.EventList; h._sig = null; ev.renderMT(h); const bar = h.querySelector('tr.ogc-mtrecall'), txt = bar ? bar.textContent : '';
    const x = h.querySelector('[data-recdel]'); if (x) x.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 50));
    const res = { gear: true, opened, bar: !!bar, txt: txt.slice(0, 80), gone: !h.querySelector('tr.ogc-mtrecall') && !A.State.recallTargets[uid] }; EV._gameFlights = orig; h._sig = null; EV.renderMT(h); return res; });
  t(fsr.gear && fsr.opened && fsr.bar && /ZAWRÓĆ O/.test(fsr.txt) && /🛬/.test(fsr.txt) && fsr.gone, '⚙ otwiera kalkulator przy schowanym panelu; pasek „ZAWRÓĆ O … 🛬 …” pod misją; ✕ usuwa · ' + JSON.stringify(fsr));
  const ic = await p.evaluate(() => { const rows = Array.from(document.querySelectorAll('#ogc-evt-mtlist tr.ogc-mtrow')); return rows.map(r => ({ n: r.querySelector('td.originFleet').textContent, fig: !!r.querySelector('td.originFleet i.ogc-fig'), mv: (r.querySelector('td.ogc-dir i.ogc-mv') || {}).style ? r.querySelector('td.ogc-dir i.ogc-mv').style.backgroundImage : '' })); });
  t(ic.some(x => x.n === 'Helion' && x.fig) && ic.filter(x => x.n !== 'Helion').every(x => !x.fig) && ic.every(x => /gradient/.test(x.mv)), 'oryginalne ikony gry: księżyc przy księżycu (planeta bez ikony), strzałka lotu z gry · ' + JSON.stringify(ic));
  const tipT = await p.evaluate(() => { const c = document.querySelector('#ogc-evt-mtlist tr.ogc-mtrow td.detailsFleet[data-ogc-tip*="Duży"]'); if (!c) return null; c.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); const tp = document.getElementById('ogc-evt-tip');
    const a = c.closest('tr').querySelector('td.coordsOrigin a.ogc-gal'), d = c.closest('tr').querySelector('td.destCoords a.ogc-gal'); return { vis: tp && tp.style.display === 'block', txt: tp ? tp.textContent : '', oa: a ? a.getAttribute('href') : '', da: d ? d.getAttribute('href') : '' }; });
  t(tipT && tipT.vis && /Duży transporter360/.test(tipT.txt) && /Metal12/.test(tipT.txt.replace(/[\s\u00a0]/g, '')) && (tipT.txt.match(/Metal/g) || []).length === 1, 'dymek floty w liście MT: skład statków i ładunek (raz) · ' + (tipT && tipT.txt));
  t(tipT && /component=galaxy&galaxy=5&system=75/.test(tipT.oa) && /component=galaxy&galaxy=5&system=125&position=8/.test(tipT.da), 'współrzędne klikalne — link do Galaktyki (z gry albo zbudowany) · ' + JSON.stringify([tipT && tipT.oa, tipT && tipT.da]));
  t(fit, 'wszystkie kolumny i „ostatnia” mieszczą się w okienku (nic nie wystaje za prawą krawędź)');
  // [55.003] lista MT wewnątrz ramki gry: 10 px marginesu z obu stron (jak #eventContent gry), czcionka 10 px
  const fr = await p.evaluate(() => { const b = document.getElementById('eventboxContent').getBoundingClientRect(), row = document.querySelector('#ogc-evt-mtlist tr.ogc-mtrow'), l = row.getBoundingClientRect();
    return { left: Math.round(l.left - b.left), right: Math.round(b.right - l.right), bottom: Math.round(b.bottom - l.bottom), mb: getComputedStyle(document.getElementById('ogc-evt-mtlist')).marginBottom, g0: (() => { const g = document.querySelector('#ogc-evt-mtlist tr.ogc-mtgrp'); return g ? getComputedStyle(g).marginTop : ''; })(), fs: row ? getComputedStyle(row).fontSize : '' }; });
  { const fz = await p.evaluate(() => { const rows = [...document.querySelectorAll('#ogc-evt-mtlist tr.ogc-mtrow')], cut = []; rows.forEach(r => ['arrivalTime', 'coordsOrigin', 'destCoords', 'countDown'].forEach(k => { const e = r.querySelector('td.' + k); if (e && e.scrollWidth > e.clientWidth + 1) cut.push(k + ':' + e.textContent.trim()); }));
      const r0 = rows[0], fs = k => getComputedStyle(r0.querySelector('td.' + k)).fontSize; return { cut, time: fs('arrivalTime'), co: fs('coordsOrigin'), name: fs('originFleet') }; });
    t(!fz.cut.length && fz.time === '9px' && fz.co === '9px' && fz.name === '10px', '[55.007] przy czcionce gry (11 px Verdana): godzina i współrzędne 9 px, reszta 10 px, nic nieucięte · ' + JSON.stringify(fz)); }
  t(fr.mb === '0px' && fr.g0 === '0px', '[55.005] bez przerw u góry i u dołu: margines listy na dole ' + fr.mb + ', pierwszej grupy u góry ' + fr.g0);
  { const bg = await p.evaluate(() => { const l = document.getElementById('ogc-evt-mtlist'); return { img: l.style.backgroundImage.indexOf('url(') === 0, rep: l.style.backgroundRepeat, pos: l.style.backgroundPosition }; });
    t(bg.img && bg.rep === 'repeat-y' && bg.pos === '5px 0px', '[55.006] boki ramki: lista MT ma tło środka ramki z #eventContent (repeat-y, 5px 0) · ' + JSON.stringify(bg)); }
  t(fr.left >= 9 && fr.right >= 9 && fr.fs === '10px', '[55.006] wiersze MT w ramce gry (od krawędzi ' + fr.left + ' / ' + fr.right + ' px, jak wiersze gry), czcionka ' + fr.fs);
  // [55.004] lista MT bez przerw między grupami (jak lista gry) i z ciemnym tłem komórek
  const gp = await p.evaluate(() => { const h = document.getElementById('ogc-evt-mtlist'), gs = [...h.querySelectorAll('tr.ogc-mtgrp')], out = { gaps: [] };
    gs.slice(1).forEach(g => { const prev = g.previousElementSibling; if (prev) out.gaps.push(Math.round(g.getBoundingClientRect().top - prev.getBoundingClientRect().bottom)); });
    const td = h.querySelector('tr.ogc-mtrow>td'); out.bg = td ? getComputedStyle(td).backgroundColor : ''; return out; });
  t(gp.gaps.length && gp.gaps.every(g => g <= 1) && /rgba\(20, 31, 46/.test(gp.bg), 'lista MT: grupy bez przerwy (≤ 1 px), ciemne tło komórek · ' + JSON.stringify(gp));
  if (process.env.SHOT_MT) await p.locator('#eventboxContent').screenshot({ path: process.env.SHOT_MT });
  t(cl[1] < cl[0] && cl[2] === cl[0], 'klik w nagłówek grupy zwija / rozwija · ' + JSON.stringify(cl));
  if (process.env.SHOT2) await p.locator('#eventboxContent').screenshot({ path: process.env.SHOT2 });
  // [55.023] lista MT nie przerysowuje się w kółko (wcześniej ~20 razy / 3 s, także w tle)
  const loops = await p.evaluate(async () => { const E = window.__App.EventList || window.__App.Features.EventList, o = E.mtHtml.bind(E); let n = 0; E.mtHtml = function() { n++; return o.apply(this, arguments); }; await new Promise(r => setTimeout(r, 3000)); E.mtHtml = o; return n; });
  t(loops <= 4, '[55.023] lista MT: bez pętli przerysowań (' + loops + ' w 3 s)');
  // [55.017] przy 📋 Liście MT odczyt lotów bierze tylko wiersze gry — wcześniej wiersze MT (te same klasy) dublowały W locie / Imperium / MSU
  const fx = await p.evaluate(() => { const S = window.__App.Features.Sync, P = window.__App.Features.Passive; S.doSync(); const a = P.sumFlightResources(), fl = JSON.parse(localStorage.getItem('ogame_live_flights_v35') || '[]');
    return { n: fl.length, mt: document.querySelectorAll('#ogc-evt-mtlist tr.ogc-mtrow').length, game: document.querySelectorAll('#eventContent tr.eventFleet').length, sum: a.m + a.c + a.d }; });
  t(fx.mt > 0 && fx.n === fx.game, '[55.017] W locie: przy Liście MT każdy lot raz (zapis ' + fx.n + ' = wierszy gry ' + fx.game + ', wierszy MT ' + fx.mt + ') · suma ' + fx.sum);
  await p.evaluate(() => document.querySelector('#ogc-evt-tabs [data-ev="game"]').click()); await p.waitForTimeout(300);
  const dup = await p.evaluate(async () => { const F = JSON.parse(localStorage.getItem('ogame_live_flights_v35') || '[]'); localStorage.setItem('ogame_live_flights_v35', JSON.stringify(F.concat(F.map(f => Object.assign({}, f, { uid: f.uid + 'x', themeKey: 'friendly' }))))); await new Promise(r => setTimeout(r, 1300));
    return document.querySelectorAll('#ogc-evt-mtlist tr.ogc-mtrow').length; });
  t(dup === 4, '📋 Lista MT z wierszy gry: zdublowane loty w zapisie MT nie zawyżają listy · ' + dup);
  const gv = await p.evaluate(() => ({ back: getComputedStyle(document.getElementById('ogc-evt-mtlist')).display === 'none', tbl: getComputedStyle(document.getElementById('eventContent')).display }));
  t(gv.back && gv.tbl !== 'none', '🎮 Gra: lista gry wraca, lista MT schowana · ' + JSON.stringify(gv));
  await p.evaluate(() => { localStorage.setItem('ogc_evt_view', 'mt'); window.__App.EventList.applyView(); localStorage.setItem('ogc_evt_mt', 'false'); window.__App.EventList.applyView(); });
  const ov = await p.evaluate(() => ({ tabs: !!document.getElementById('ogc-evt-tabs'), back: !document.getElementById('ogc-evt-mtlist'), tbl: getComputedStyle(document.getElementById('eventContent')).display }));
  t(!ov.tabs && ov.back && ov.tbl !== 'none', 'lista zdarzeń „jak w grze”: bez przełącznika, wszystko jak w grze · ' + JSON.stringify(ov));
  await p.evaluate(() => localStorage.setItem('ogc_evt_mt', 'true'));
  await p.evaluate(() => { localStorage.setItem('ogc_evt_mt', 'false'); window.__App.EventList.apply(); });
  t(await p.evaluate(() => !document.body.classList.contains('ogc-evt-mt') && getComputedStyle(document.getElementById('eventRow-1')).display !== 'grid'), 'wyłącznik: „jak w grze” przywraca zwykłą listę');
  await p.evaluate(() => { localStorage.setItem('ogc_evt_mt', 'true'); localStorage.setItem('ogc_planet_style_mt', 'false'); window.__App.EventList.apply(); });
  t(await p.evaluate(() => document.body.classList.contains('ogc-evt-mt')), 'lista zdarzeń działa niezależnie (bez trybu MT)');
  // v54.944: z OGL na stronie lista gry zostaje w stylu OGL (bez naszej siatki i 🔔), nasz styl tylko w 📋 Lista MT
  await p.waitForTimeout(1200);   // [55.115] hasOGL() ma cache 1 s
  const og = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'ogl_topbar'; document.body.appendChild(d); localStorage.setItem('ogc_evt_mt', 'true'); window.__App.EventList.apply();
    return { own: document.getElementById('eventContent').classList.contains('ogc-evt-own'), grid: getComputedStyle(document.getElementById('eventRow-1')).display, bells: document.querySelectorAll('#eventContent .ogc-bell').length }; });
  t(!og.own && og.grid !== 'grid' && og.bells === 0, 'z OGL: lista gry bez naszego stylu i dzwonków (OGL ma swoje) · ' + JSON.stringify(og));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
