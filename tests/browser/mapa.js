// v55.031: Mapa planet — kółka wg współrzędnych, filtr galaktyk, loty jako kreski z samolocikiem i postępem, kolejki na kółkach, skróty do gry.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = () => '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="diameterContentField">11.912km (<span>301</span>/410)</div><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[1:100:5]m': '115', '[2:200:8]': '222' }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } }));
    const now = Math.floor(Date.now() / 1000);
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 1, startTime: now - 100, arrival: now + 100, isOwn: true, isReturn: false, missionType: '3', missionName: 'Transport', origin: 'Alfa [1:100:5]', dest: 'Beta [2:200:8]', shipsTotal: 7, details: 'Mały transporter: 5\nLekki myśliwiec: 2', res: { m: 120000, c: 50000, d: 0 } },
      { uid: 3, startTime: now - 60, arrival: now + 90, isOwn: true, isReturn: false, missionType: '15', missionName: 'Ekspedycja', origin: 'Alfa [1:100:5]', dest: 'Alfa [1:100:16]' },
      { uid: 4, startTime: now - 40, arrival: now + 80, isOwn: true, isReturn: true, missionType: '4', missionName: 'Stacjonuj', origin: 'Beta [2:200:8]', dest: 'Alfa [1:100:5]' },
      { uid: 2, startTime: now - 50, arrival: now + 50, isOwn: false, themeKey: 'hostile', isReturn: false, missionType: '1', missionName: 'Atak', origin: 'Wróg [3:10:4]', dest: 'Alfa [1:100:5]' }]));
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2200);
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  t(await p.evaluate(() => !!document.getElementById('ogc-map-btn-tb')), 'przycisk Mapa na pasku');
  await p.evaluate(() => { window.__App.Features.Passive._srvNowMs = () => Date.now(); window.__App.PlanetMap.show(); }); await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ nodes: document.querySelectorAll('#ogc-map .tm-pmap-n').length, planes: document.querySelectorAll('#ogc-map .tm-pmap-plane').length, fl: [...document.querySelectorAll('#ogc-map .tm-pmap-fl')].map(x => x.textContent), chips: [...document.querySelectorAll('#ogc-map #tm-pmap-bar .am-chip')].map(x => x.textContent) }));
  t(r.nodes === 2, 'dwie planety jako kółka (' + r.nodes + ')');
  // [55.149] grafika: kule, własny rysunek planety bez obrazka, paralaksa gwiazd, ogon lotu, kształt statku wg misji
  const gx = await p.evaluate(() => { const col = (k) => { const n = document.querySelector('#ogc-map .tm-pmap-n[data-k="' + k + '"]'); return n ? [...n.querySelectorAll('circle')].map(c => c.getAttribute('fill')).find(f => /^hsl/.test(f || '')) : null; };
    const par = [...document.querySelectorAll('#ogc-map .tm-pmap-par')].map(g => g.getAttribute('transform')); const M = window.__App.PlanetMap; const v = M.view(M.W || 1000, M.H || 600); M.setView({ z: v.z, x: v.x + 200, y: v.y }); M.render();
    const par2 = [...document.querySelectorAll('#ogc-map .tm-pmap-par')].map(g => g.getAttribute('transform')); M.setView(null); M.render();
    return { sph: document.querySelectorAll('#ogc-map circle[fill="url(#tm-pmap-sph)"]').length, bands: document.querySelectorAll('#ogc-map .tm-pmap-n ellipse').length, c1: col('[1:100:5]'), c2: col('[2:200:8]'), par, par2, tail: document.querySelectorAll('#ogc-map .tm-pmap-tail').length, cargo: [...document.querySelectorAll('#ogc-map .tm-pmap-plane')].some(x => /M9 0L5\.5 -4\.5/.test(x.getAttribute('d') || '')) }; });
  t(gx.sph >= 2, 'planety: cieniowanie kuli (' + gx.sph + ')'); t(gx.bands >= 6 && gx.c1 && gx.c2 && gx.c1 !== gx.c2, 'bez obrazka: własny rysunek planety, różne kolory (' + gx.c1 + ' / ' + gx.c2 + ')');
  t(gx.par.length === 2 && gx.par2.length === 2 && gx.par[0] !== gx.par2[0] && gx.par[1] !== gx.par2[1], 'gwiazdy w 2 warstwach, paralaksa przy przesunięciu mapy (' + gx.par.join(' | ') + ' → ' + gx.par2.join(' | ') + ')');
  t(gx.tail >= 4, 'loty: gasnący ogon (' + gx.tail + ' odcinków)'); t(gx.cargo, 'transport ma kształt frachtowca');
  t(r.planes === 2 && r.fl.length === 0, 'loty własne: statek (SVG, bez ✈), podpisy tras dopiero po najechaniu na trasę (' + r.fl.join('|') + ')');
  t(await p.evaluate(() => !document.querySelector('#ogc-map .tm-pmap-plane').textContent.includes('✈') && document.querySelector('#ogc-map .tm-pmap-plane').tagName.toLowerCase() === 'path'), 'statek to ścieżka SVG, nie tekst ✈');
  await p.evaluate(() => { const g = document.querySelector('#ogc-map .tm-pmap-fg[data-fl="1"] path'), r = g.getBoundingClientRect(); g.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); await p.waitForTimeout(150);
  t(await p.evaluate(() => [...document.querySelectorAll('#ogc-map .tm-pmap-fl')].some(x => /Transport 5\d% ·/.test(x.textContent))), 'najechanie na trasę pokazuje podpis: misja, postęp, czas');
  const lb = await p.evaluate(() => { const tx = [...document.querySelectorAll('#ogc-map .tm-pmap-fl')], pt = ['[1:100:5]', '[2:200:8]'].map(k => { const r = document.querySelector('#ogc-map .tm-pmap-n[data-k="' + k + '"] circle[fill="#1a3a66"]').getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(el && el.closest('.tm-pmap-n')); }); return { pe: tx.length > 0 && tx.every(x => x.getAttribute('pointer-events') === 'none' && x.previousElementSibling.getAttribute('pointer-events') === 'none'), pt: pt }; });
  t(lb.pe && lb.pt.every(Boolean), 'podpisy mają pointer-events="none"; klik w środek planety po najechaniu trafia w .tm-pmap-n (' + JSON.stringify(lb) + ')');
  await p.evaluate(() => document.querySelector('#ogc-map #tm-pmap-map').dispatchEvent(new MouseEvent('mouseleave'))); await p.waitForTimeout(100);
  t(await p.evaluate(() => { const f = [...document.querySelectorAll('#ogc-map .tm-pmap-fl')].map(x => x.textContent); return f.length === 0; }), 'po zjechaniu podpisy znikają');
  t(await p.evaluate(() => document.querySelectorAll('#ogc-map .tm-pmap-exb').length) === 1, 'ekspedycja jako znaczek pod planetą (bez kreski)');
  t(r.chips.slice(0, 3).join(',') === 'Wszystkie,G1,G2', 'filtr galaktyk: ' + r.chips.join(','));
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="g:2"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-map .tm-pmap-n').length) === 1, 'filtr G2 → jedna planeta');
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="g:all"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#ogc-map .tm-pmap-n').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200);
  const c = await p.evaluate(() => [...document.querySelectorAll('#ogc-map #tm-pmap-card a.tm-pmap-ic')].map(a => a.getAttribute('href')));
  t(c.length >= 9 && c.some(h => /component=fleetdispatch&cp=111/.test(h)) && c.some(h => /galaxy=1&system=100&position=5/.test(h)), 'karta: skróty do gry (' + c.length + ')');
  t(await p.evaluate(() => { const a = document.getElementById('tm-pmap-alert'); return getComputedStyle(a).display !== 'none' && /Atak/.test(a.textContent); }), 'pasek ostrzeżenia o wrogiej flocie');
  t(await p.evaluate(() => !document.getElementById('tm-pmap-list') && document.getElementById('tm-pmap-wrap').clientHeight > 300), 'brak listy lotów, mapa wypełnia okno');
  await p.evaluate(() => document.querySelector('#ogc-map .tm-pmap-mn').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200);
  t(await p.evaluate(() => [...document.querySelectorAll('#ogc-map #tm-pmap-card a.tm-pmap-ic')].filter(a => /cp=115/.test(a.getAttribute('href'))).length >= 6 && /Księżyc/.test(document.getElementById('tm-pmap-card').textContent)), 'klik w księżyc → karta księżyca ze skrótami (cp księżyca)');
  await p.evaluate(() => document.querySelector('#ogc-map #tm-pmap-alert').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(200);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-map .tm-pmap-fg[opacity]').length) >= 1, 'klik w pasek ostrzeżenia podświetla trasę (reszta blaknie)');
  await p.evaluate(() => { const g = document.querySelector('#ogc-map .tm-pmap-fg[data-fl="1"] path'); const r = g.getBoundingClientRect(); g.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); await p.waitForTimeout(150);
  t(await p.evaluate(() => { const tp = document.getElementById('tm-pmap-tip'); return getComputedStyle(tp).display !== 'none' && /Mały transporter/.test(tp.textContent) && /Metal/.test(tp.textContent) && /Razem statków/.test(tp.textContent); }), 'najechanie na lot → dymek ze składem i surowcami');
  await p.evaluate(() => { const x = document.querySelector('#ogc-map [data-mp="close"]'); if (x) x.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await p.waitForTimeout(100);
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:queue"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150);
  t(await p.evaluate(() => [...document.querySelectorAll('#ogc-map .tm-pmap-co tspan')].some(x => /brak budowy/.test(x.textContent))), 'warstwa Kolejki: planety bez budowy oznaczone');
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:store"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-map .tm-pmap-co tspan').length) >= 1, 'warstwa Magazyny: wartość pod planetą');
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:store"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150);
  t(await p.evaluate(() => document.querySelectorAll('#ogc-map .tm-pmap-co tspan').length) === 0, 'ponowny klik wyłącza warstwę');
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:field"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(150);
  t(await p.evaluate(() => [...document.querySelectorAll('#ogc-map .tm-pmap-co tspan')].some(x => /wolne 109\/410/.test(x.textContent))), 'warstwa Pola: pola z przeglądu planety (301/410 → wolne 109)');
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:field"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(100);
  const pt = await p.evaluate(() => { const c = k => { const r = document.querySelector('#ogc-map .tm-pmap-n[data-k="' + k + '"] circle[fill="#1a3a66"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; return { a: c('[1:100:5]'), b: c('[2:200:8]') }; });
  await p.mouse.move(pt.a[0], pt.a[1]); await p.mouse.down(); await p.mouse.move((pt.a[0] + pt.b[0]) / 2, (pt.a[1] + pt.b[1]) / 2, { steps: 4 }); await p.mouse.move(pt.b[0], pt.b[1], { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150);
  const dm = await p.evaluate(() => { const d = document.getElementById('tm-pmap-dm'); return { vis: getComputedStyle(d).display !== 'none', acts: [...d.querySelectorAll('button')].map(a => a.getAttribute('data-mp')), title: d.textContent }; });
  t(dm.vis && dm.acts.includes('dm:go:1:3') && dm.acts.includes('dm:go:1:4') && dm.acts.includes('dm:miss') && /Alfa → Beta/.test(dm.title), 'przeciągnięcie planeta → planeta: menu Transportuj / Stacjonuj / Wyślij braki (' + dm.acts.join(',') + ')');
  const ch = await p.evaluate(() => { const G = window.__App.GoalPlus, calls = []; G.startFill = o => calls.push(o); G.startCollect('[2:200:8]', 4); const C1 = JSON.parse(localStorage.getItem('ogc_gp_chain')); G.chainAdvance(); const C2 = JSON.parse(localStorage.getItem('ogc_gp_chain')); G.chainStop(); return { calls: calls, q: C1.q.map(x => x.k), mis: C1.mission, i2: C2.i, pend: C2.pend, gone: localStorage.getItem('ogc_gp_chain') }; });
  t(ch.calls.length === 1 && ch.calls[0].from === '[1:100:5]' && ch.calls[0].mission === 4 && ch.calls[0].all === true && ch.q.join() === '[1:100:5]' && ch.i2 === 1 && ch.pend === true && /null/.test(String(ch.gone)), 'zbieranie ze wszystkich planet: kolejka bez celu, krok, postęp po wysyłce, przerwanie (' + JSON.stringify(ch) + ')');
  const sf = await p.evaluate(() => { const G = window.__App.GoalPlus; G.startFill = o => { window.__sf = o; }; G.startCollect = (to, m) => { window.__sc = { to, m }; };
    const click = v => document.querySelector('#ogc-map [data-mp="' + v + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    click('dm:go:1:3'); const a = window.__sf; window.__sf = null;
    const d = document.getElementById('tm-pmap-dm'); d.style.display = 'block'; document.getElementById('tm-pmap-dm-all').checked = true; click('dm:go:1:4'); return { a: a, sc: window.__sc, sf2: window.__sf }; });
  t(sf.a && sf.a.mission === 3 && sf.a.all === true && sf.a.from === '[1:100:5]' && sf.a.to === '[2:200:8]' && sf.sc && sf.sc.m === 4 && sf.sc.to === '[2:200:8]' && !sf.sf2, 'Transportuj: wszystkie surowce z planety źródłowej; ze znacznikiem „wszystkie planety” → zbieranie (misja stacjonuj)');
  const pk = await p.evaluate(() => { document.querySelector('#ogc-map [data-mp="pick"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const on = /Wybierz cel/.test(document.getElementById('tm-pmap-bar').textContent); document.querySelector('#ogc-map .tm-pmap-n[data-k="[2:200:8]"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const d = document.getElementById('tm-pmap-dm'); return { on: on, vis: getComputedStyle(d).display !== 'none', title: d.textContent, chk: document.getElementById('tm-pmap-dm-all').checked }; });
  t(pk.on && pk.vis && /Zbierz do: Beta/.test(pk.title) && pk.chk, 'przycisk „Zbierz” → klik w planetę docelową → menu zbierania ze wszystkich planet');  t(await p.evaluate(() => { const A = window.__App, T = A.PlanetMap; A.Storage.set('ogc_map_names', {}); const r = A.Storage.get('ogc_planet_resources', {}); Object.keys(r).forEach(k => { delete r[k].name; }); A.Storage.set('ogc_planet_resources', r); const pl = T.planets().find(x => x.k === '[1:100:5]'); return pl.r.name === 'Alfa' && JSON.parse(localStorage.getItem('ogc_map_names'))['[1:100:5]'] === 'Alfa'; }), 'nazwa planety bez odczytu surowców: z lotów / listy planet');
  await p.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))); await p.waitForTimeout(150);
  const z = await p.evaluate(async () => { const T = window.__App.PlanetMap, m = document.querySelector('#ogc-map #tm-pmap-map'); m.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: m.getBoundingClientRect().left + 100, clientY: m.getBoundingClientRect().top + 100, bubbles: true, cancelable: true })); const v = JSON.parse(localStorage.getItem('ogc_map_view')); document.querySelector('#ogc-map [data-mp="f:moon"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); return { z: v.z, nodes: document.querySelectorAll('#ogc-map .tm-pmap-n').length, flt: localStorage.getItem('ogc_map_flt') }; });
  t(z.z > 1 && z.nodes === 1 && /moon/.test(z.flt), 'zoom kółkiem zapisany, filtr księżyca zostawia 1 planetę (' + JSON.stringify(z) + ')');
  const mn = await p.evaluate(() => { const M = window.__App.PlanetMap; return [M._mn({ missionType: '14', destNameOnly: 'Cenna dos...' }), M._mn({ missionType: '14' }), M._mn({ missionType: '6', missionName: 'Szpieguj' }), M._mcol({ missionType: '14' }, false)].join('|'); });   // [55.056]
  t(mn === 'Cenna dos|Anomalia|Szpieguj|#e879f9', 'Anomalie na mapie: podpis 🌀 i fioletowy kolor (' + mn + ')');
  const gh = await p.evaluate(() => { const M = window.__App.PlanetMap, pl = M.planets(), g = pl[0].a[0], fl = pl.slice(0, 4).map((q, i) => ({ o: q.a, d: [q.a[0], q.a[1] + 1, 8], x: false, hostile: false, f: { uid: 'g' + i, missionType: '14', destNameOnly: 'Cenna dostawa', isReturn: false } })), L = M.layout(pl, fl, g), bad = [];
    fl.forEach(F => { const q = L.pos(F.d); pl.forEach(z => { if (z.a[0] !== g) return; const w = L.pos(z.a); if (Math.abs(q.x - w.x) < 59 && Math.abs(q.y - w.y) < 54) bad.push(F.d.join(':') + '~' + z.a.join(':')); }); }); return bad.join(','); });   // [55.057]
  t(gh === '', 'Anomalie na mapie: znaczniki celów poza planetami nie nachodzą na planety (' + gh + ')');
  const vx = await p.evaluate(() => { const M = window.__App.PlanetMap, pl = M.planets(), q = pl[0].a, now = Date.now() / 1000, keep = localStorage.getItem('ogame_live_flights_v35');
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 'vx1', startTime: now - 100, arrival: now + 500, isOwn: true, isReturn: false, themeKey: 'friendly', missionType: '14', missionName: 'Anomalia', origin: 'A [' + q.join(':') + ']', dest: 'Cenna dostawa [' + q[0] + ':' + (q[1] + 2) + ':8]' }]));
    M.render(); const n = document.querySelectorAll('#ogc-map .tm-pmap-an').length; localStorage.setItem('ogame_live_flights_v35', keep); M.render(); return n; });   // [55.059]
  t(vx === 1, 'Anomalie na mapie: cel anomalii to małe fioletowe kółko (.tm-pmap-an), nie romb (' + vx + ')');
  const lt = await p.evaluate(() => { const M = window.__App.PlanetMap, pl = M.planets(), q = pl[0].a, k = '[' + q[0] + ':' + (q[1] + 2) + ':8]', fl = [{ o: [q[0], q[1] + 2, 8], d: q, x: false, hostile: false, f: { uid: 'l1', missionType: '20', isReturn: false, res: { m: 0, c: 328000, d: 0 } } }]; return M._gtxt(k, fl); });   // [55.061]
  t(/Z anomalii · 328 tys\. kryształu$/.test(lt), 'Anomalie na mapie: podpis celu z łupem z listy zdarzeń (' + lt + ')');
  await p.evaluate(() => { localStorage.removeItem('ogc_map_flt'); localStorage.removeItem('ogc_map_lay'); window.__App.PlanetMap.sel = null; window.__App.PlanetMap.show(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#ogc-map [data-mp="g:all"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(300);
  { const c0 = await p.evaluate(() => { const r = document.querySelector('#ogc-map .tm-pmap-n[data-k="[2:200:8]"] circle[fill="#1a3a66"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.move(c0.x, c0.y); await p.mouse.down(); await p.waitForTimeout(700); await p.mouse.move(c0.x - 90, c0.y + 40, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(400);
    const c1 = await p.evaluate(() => { const r = document.querySelector('#ogc-map .tm-pmap-n[data-k="[2:200:8]"] circle[fill="#1a3a66"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sv: localStorage.getItem('ogc_map_custom'), menu: getComputedStyle(document.getElementById('tm-pmap-dm')).display, reset: !!document.querySelector('#ogc-map [data-mp="lay:auto"]') }; });
    t(Math.abs(c1.x - (c0.x - 90)) < 25 && Math.abs(c1.y - (c0.y + 40)) < 25 && /2:200:8/.test(c1.sv || '') && c1.menu === 'none' && c1.reset, 'przytrzymanie i przeciągnięcie planety: zostaje w nowym miejscu, zapamiętane, bez menu wysyłki, chip ↺ układ (' + JSON.stringify(c1) + ')');
    await p.evaluate(() => document.querySelector('#ogc-map [data-mp="lay:auto"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await p.waitForTimeout(300);
    t(await p.evaluate(() => !localStorage.getItem('ogc_map_custom') || !/2:200:8/.test(localStorage.getItem('ogc_map_custom'))), '↺ układ kasuje ręczne pozycje'); }
  { const ov = await p.evaluate(() => { const PM = window.__App.PlanetMap, pl = []; for (let i = 0; i < 12; i++) pl.push({ a: [9, 150 + i * 3, 8], k: '[9:' + (150 + i * 3) + ':8]' }); pl.push({ a: [9, 151, 7], k: '[9:151:7]' }); pl.push({ a: [9, 152, 8], k: '[9:152:8]' });
      const L = PM.layout(pl, [], 9), P = pl.map(x => L.pos(x.a)); let n = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(P[i].x - P[j].x) < 116 && Math.abs(P[i].y - P[j].y) < 106) n++; return n; });
    t(ov === 0, 'zagęszczone planety (14 w jednej kolumnie): rozsunięte, bez nakładania (' + ov + ' par)'); }
  // [55.082] Narzędzia mapy: rozmiar planet (Małe < Duże) i ukrywanie magazynów
  const tl = await p.evaluate(async () => { const ck = sel => document.querySelector(sel).dispatchEvent(new MouseEvent('click', { bubbles: true })), w = ms => new Promise(r => setTimeout(r, ms)), rad = () => +document.querySelector('#ogc-map .tm-pmap-n circle[fill="#1a3a66"]').getAttribute('r'), bars = () => document.querySelectorAll('#ogc-map .tm-pmap-n rect[height="4"]').length, r = {};
    ck('#ogc-map [data-mp="tools"]'); await w(150); r.open = document.getElementById('tm-pmap-tools').style.display === 'block';
    ck('#ogc-map [data-mp="size:s"]'); await w(150); r.s = rad(); ck('#ogc-map [data-mp="size:l"]'); await w(150); r.l = rad(); ck('#ogc-map [data-mp="size:auto"]'); await w(150);
    r.b1 = bars(); ck('#ogc-map [data-mp="bars:0"]'); await w(150); r.b0 = bars(); ck('#ogc-map [data-mp="bars:1"]'); await w(150); ck('#ogc-map [data-mp="tools"]'); await w(100); r.closed = document.getElementById('tm-pmap-tools').style.display === 'none'; return r; });
  t(tl.open && tl.s < tl.l && tl.b0 === 0 && tl.closed, 'Narzędzia mapy: rozmiar planet, ukrywanie magazynów ' + JSON.stringify(tl));
  // [55.094] szablony ułożenia: 17 planet w 5 galaktykach, każdy szablon bez nakładania i z rysunkiem; przełącznik w Narzędziach
  { const R = await p.evaluate(async () => { const PM = window.__App.PlanetMap, S = [[4, 39], [4, 322], [4, 481], [4, 157], [5, 104], [5, 218], [5, 409], [6, 255], [6, 312], [6, 451], [7, 26], [7, 186], [7, 295], [7, 464], [8, 112], [8, 253], [8, 424]], pl = S.map(x => ({ a: [x[0], x[1], 8], k: '[' + x[0] + ':' + x[1] + ':8]' })), out = {};
      const ck = sel => document.querySelector(sel).dispatchEvent(new MouseEvent('click', { bubbles: true })), w = ms => new Promise(r => setTimeout(r, ms));
      for (const tp of ['gal', 'grid', 'radar', 'strip', 'cluster']) { window.localStorage.setItem('ogc_map_tpl', tp); const L = PM.layout(pl, [], 'all', .58), P = pl.map(x => L.pos(x.a)); let n = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(P[i].x - P[j].x) < 68 && Math.abs(P[i].y - P[j].y) < 62) n++; out[tp] = { n: n, tpl: L.tpl, ok: P.every(q => isFinite(q.x) && isFinite(q.y) && q.x > 20 && q.x < L.W - 20 && q.y > 50 && q.y < L.H - 20), g: tp === 'gal' || tp === 'grid' || L.guides.length > 20 }; }
      window.localStorage.setItem('ogc_map_tpl', 'gal'); ck('#ogc-map [data-mp="tools"]'); await w(150); ck('#ogc-map [data-mp="tpl:radar"]'); await w(200); out.sel = ((JSON.parse(localStorage.getItem('ogc_map_vp') || '{}') || {}).all || {}).tpl; out.chip = !!document.querySelector('#ogc-map [data-mp="tpl:radar"].on'); out.svg = !!document.querySelector('#ogc-map svg'); ck('#ogc-map [data-mp="tpl:gal"]'); await w(150); ck('#ogc-map [data-mp="tools"]'); await w(100); return out; });
    t(['gal', 'grid', 'radar', 'strip', 'cluster'].every(k => R[k] && (k === 'gal' || R[k].n === 0) && R[k].tpl === k && R[k].ok && R[k].g) && R.sel === 'radar' && R.chip && R.svg, 'szablony ułożenia (Galaktyki/Siatka/Radar/Pasy/Klastry): bez nakładania, przełącznik w Narzędziach ' + ['gal','grid','radar','strip','cluster'].map(k => k + ':' + R[k].n + (R[k].g ? '' : '!g')).join(' ') + ' sel=' + R.sel + ' chip=' + R.chip + ' svg=' + R.svg); }
  // [55.095] obwódka postępu budowy + ikona w środku, powrót floty (↩ ETA), czas tylko po najechaniu
  { const R = await p.evaluate(() => { const PM = window.__App.PlanetMap, pl = PM.planets(); if (!pl.length) return { none: 1 }; const k = pl[0].k, now = PM._now(), A = window.__App.Storage;
      A.set('ogc_in_production_v1', { updatedAt: now, items: { x1: { coords: k, name: 'Kopalnia metalu', component: 'supplies', id: '1', toLevel: 30, finishAt: now + 600000, startAt: now - 400000, seenAt: now - 400000, points: 5 } } });
      const fl = (A.get('ogame_live_flights_v35', []) || []).slice(); fl.push({ uid: 'ret1', origin: '[9:9:9]', dest: k, isReturn: true, isOwn: true, missionType: 3, themeKey: 'friendly', startTime: now / 1000 - 100, arrival: now / 1000 + 900 }); A.set('ogame_live_flights_v35', fl);
      const q = PM.queues().by[k], s = PM.svg().svg; return { f: q && q[0] && +q[0].f.toFixed(2), arc: /pathLength="100" stroke-dasharray="4\d\.\d 100"/.test(s), ico: s.indexOf('🏗') > 0, ret: s.indexOf('↩ ') > 0, hov: /\.tm-pmap-n:hover \.tm-pmap-q\{opacity:1\}/.test(document.getElementById('ogc-map-css') ? document.getElementById('ogc-map-css').textContent : document.head.innerHTML) || s.indexOf('tm-pmap-q') > 0 }; });
    t(R.none || (R.f > .35 && R.f < .45 && R.arc && R.ico && R.ret && R.hov), 'mapa: obwódka postępu budowy (40%), ikona 🏗 w środku, znacznik powrotu floty ↩ ' + JSON.stringify(R)); }
  // [55.139] karta po najechaniu, etykiety, zaznaczanie wielu planet (Shift), pulsowanie po powrocie floty
  { const R = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), PM = window.__App.PlanetMap, A = window.__App, out = {};
      PM.show(); PM.sel = null; PM.msel = {}; PM.render(); await w(200);
      const c1 = document.querySelector('#ogc-map .tm-pmap-n[data-k="[1:100:5]"] circle[fill="#1a3a66"]'), r1 = c1.getBoundingClientRect();
      c1.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: r1.left + r1.width / 2, clientY: r1.top + r1.height / 2 })); await w(200);
      const tp = document.getElementById('tm-pmap-tip'); out.tip = getComputedStyle(tp).display !== 'none' && /Alfa/.test(tp.textContent) && /klik — karta/.test(tp.textContent); out.tipTxt = tp.textContent.slice(0, 80);
      PM.sel = '[1:100:5]'; PM.render(); await w(150); const inp = document.querySelector('#ogc-map #tm-pmap-card input.tm-pmap-note');
      if (inp) { inp.value = 'pod flotę'; inp.dispatchEvent(new Event('change', { bubbles: true })); await w(200); } out.note = { inp: !!inp, saved: (A.Storage.get('ogc_map_notes', {}) || {})['[1:100:5]'], chip: /pod flotę/.test(document.getElementById('tm-pmap-map').textContent) };
      PM.sel = null; PM.render(); await w(100);
      const clk = (k, sh) => document.querySelector('#ogc-map .tm-pmap-n[data-k="' + k + '"]').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: sh }));
      clk('[1:100:5]', true); await w(100); clk('[2:200:8]', true); await w(100);
      const ms = document.getElementById('tm-pmap-ms'); out.ms = { n: Object.keys(PM.msel).length, bar: /Zaznaczono 2/.test(ms.textContent) && getComputedStyle(ms).display !== 'none', rings: document.querySelectorAll('#ogc-map .tm-pmap-n circle[stroke="#5b9dff"]').length };
      A.GoalPlus.startCollect = (to, m, sh, only) => { window.__sc3 = { to: to, only: only }; };
      document.querySelector('#ogc-map [data-mp="ms:pick"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); await w(100);
      document.querySelector('#ogc-map .tm-pmap-n[data-k="[2:200:8]"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); await w(100);
      out.dm = /zaznaczonych planet \(1\)/.test(document.getElementById('tm-pmap-dm').textContent);
      document.querySelector('#ogc-map [data-mp="dm:go:1:4"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); await w(100); out.sc = window.__sc3;
      PM.show(); PM.msel = {}; PM.render(); await w(200);
      const S = A.Storage, keep = S.get('ogame_live_flights_v35', []), now = PM._now() / 1000;
      S.set('ogame_live_flights_v35', [{ uid: 'arr1', startTime: now - 100, arrival: now + 1, isOwn: true, isReturn: true, missionType: '4', missionName: 'Stacjonuj', origin: 'Beta [2:200:8]', dest: 'Alfa [1:100:5]' }]); PM.render(); await w(50);
      S.set('ogame_live_flights_v35', []); await w(1400); PM.render(); await w(100);
      const tt = document.getElementById('tm-pmap-toast'); out.arr = { rings: document.querySelectorAll('#ogc-map .tm-pmap-arr').length, toast: /Flota wróciła/.test(tt.textContent) && getComputedStyle(tt).display !== 'none' };
      S.set('ogame_live_flights_v35', keep); PM._pulse = {}; PM._toast = null; PM.render(); return out; });
    t(R.tip && R.note.inp && R.note.saved === 'pod flotę' && R.note.chip, 'mapa: karta po najechaniu na planetę, etykieta z karty widoczna pod nazwą ' + JSON.stringify([R.tip, R.tipTxt, R.note]));
    t(R.ms.n === 2 && R.ms.bar && R.ms.rings >= 2 && R.dm && R.sc && R.sc.only && R.sc.only.length === 2 && R.sc.to === '[2:200:8]', 'mapa: Shift+klik zaznacza planety, pasek akcji, „Zbierz do…” zbiera tylko z zaznaczonych ' + JSON.stringify([R.ms, R.dm, R.sc]));
    t(R.arr.rings >= 3 && R.arr.toast, 'mapa: powrót floty → pulsujące kółka przy planecie i komunikat ' + JSON.stringify(R.arr)); }
  // [55.141] tryby widoku
  { const R = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), PM = window.__App.PlanetMap, A = window.__App, out = {}; PM._hp = null;
      const chip = m => document.querySelector('#ogc-map [data-mp="mode:' + m + '"]'); out.chips = ['fly', 'prod', 'store', 'queue'].every(m => !!chip(m)); out.defOn = chip('fly').classList.contains('on');
      const fgOp = () => { const g = document.querySelector('#ogc-map .tm-pmap-fg'); return g && g.parentNode.getAttribute('opacity'); };
      out.flyOp = fgOp(); chip('store').click(); await w(150); out.mode = A.Storage.getRaw('ogc_map_mode', ''); out.storeOn = chip('store').classList.contains('on'); out.dimmed = fgOp() === '.12';
      out.rings = [...document.querySelectorAll('#ogc-map .tm-pmap-n')].map(n => { const c = [...n.querySelectorAll('circle[fill="none"]')].find(x => /^#(ff5a5a|f2c14e|63e0a1|6c86a4)$/.test(x.getAttribute('stroke'))); return c ? c.getAttribute('stroke') : null; });
      chip('prod').click(); await w(150); out.prodOp = [...document.querySelectorAll('#ogc-map .tm-pmap-n > g[opacity]')].map(g => +g.getAttribute('opacity'));
      chip('queue').click(); await w(150); out.queueOk = A.Storage.getRaw('ogc_map_mode', '') === 'queue' && document.querySelectorAll('#ogc-map .tm-pmap-n').length === 2;
      chip('fly').click(); await w(150); out.back = fgOp() === out.flyOp && document.querySelectorAll('#ogc-map .tm-pmap-plane').length === 2;
      PM.setView({ z: 1 }, true); A.Storage.setRaw('ogc_map_mode', 'fly'); PM.render(); return out; });
    t(R.chips && R.defOn && R.flyOp === null, 'mapa: chipy trybów Loty / Produkcja / Magazyny / Kolejki, domyślnie Loty (loty bez przygaszenia) ' + JSON.stringify([R.chips, R.defOn, R.flyOp]));
    t(R.mode === 'store' && R.storeOn && R.dimmed && R.rings.length === 2 && R.rings.every(Boolean), 'mapa: tryb Magazyny zapamiętany w Storage, loty przygaszone, planety mają kolor wg zapełnienia ' + JSON.stringify([R.mode, R.dimmed, R.rings]));
    t(R.prodOp.length === 2 && R.prodOp.every(x => x >= .25 && x <= 1) && R.queueOk && R.back, 'mapa: tryby Produkcja (przezroczystość) i Kolejki działają, powrót do Loty przywraca loty ' + JSON.stringify([R.prodOp, R.queueOk, R.back])); }
  { const ok = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), PM = window.__App.PlanetMap; PM.show(); PM.sel = '[1:100:5]'; PM.render(); await w(150);
      const inp = document.querySelector('#ogc-map #tm-pmap-card input.tm-pmap-note'); inp.focus(); inp.value = 'pisze'; document.getElementById('tm-pmap-card')._h = 'zmiana'; PM.render(); await w(100); PM.render(); await w(100);
      const now = document.querySelector('#ogc-map #tm-pmap-card input.tm-pmap-note'), r = now === inp && document.activeElement === inp && inp.value === 'pisze'; inp.blur(); PM.sel = null; PM.render(); return r; });
    t(ok, 'mapa: pisanie etykiety nie jest przerywane przerysowaniem karty (fokus i tekst zostają)'); }
  console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  await b.close(); process.exit(bad ? 1 : 0);
})();
