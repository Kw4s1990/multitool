// [55.178] Zbierz z ⚙ (statek, misja, cel domyślny, celownik), okno skrótów w stylu OGL z akcjami floty / galaktyki, Limity (okno + przełączniki na stronie floty).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const fleet = `<div id="fleet1"><ul><li data-technology="203"><span class="amount" data-value="100">100</span><input type="text" name="transporterLarge" value=""></li><li data-technology="202"><span class="amount" data-value="40">40</span><input type="text" name="transporterSmall" value="10"></li></ul><a id="sendall">all</a><a id="resetall">0</a></div>
<div id="fleet2"><input id="metal" type="text" value=""><input id="deuterium" type="text" value=""><a id="allresources">all</a></div>
<script>document.getElementById('sendall').addEventListener('click',function(){document.querySelector('li[data-technology="203"] input').value='100';document.querySelector('li[data-technology="202"] input').value='40';});document.getElementById('allresources').addEventListener('click',function(){document.getElementById('metal').value='5000000';document.getElementById('deuterium').value='350000';});</script>`;
const page = (comp, cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="${comp}"><div id="left"><ul id="menuTable">${['overview', 'resources', 'fleetdispatch', 'galaxy'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="galaxyHeader"><span class="galaxy_icons next" onclick="window.__g=(window.__g||[]).concat('next-sys'); /* submitOnKey('ArrowRight') */"></span><span class="galaxy_icons prev" onclick="window.__g=(window.__g||[]).concat('prev-sys'); /* submitOnKey('ArrowLeft') */"></span></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>${comp}</h2>${comp === 'fleetdispatch' ? fleet : ''}</div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page((/component=(\w+)/.exec(r.request().url()) || [])[1] || 'overview', (/cp=(\d+)/.exec(r.request().url()) || [])[1] || '111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const U = (c, cp) => 'https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=' + c + '&cp=' + cp;
  await p.goto(U('overview', '111')); await p.waitForTimeout(1500);
  await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[2:200:8]m': '2222' })); localStorage.removeItem('ogc_col_cfg'); localStorage.removeItem('ogc_gp_chain'); });
  await p.reload(); await p.waitForTimeout(4000);
  // 1) kafelek Zbierz: ząbek, ustawienia
  t(await p.evaluate(() => !!document.querySelector('#ogc-dash [data-dk="a_colcfg"]')), 'kafelek Zbierz ma ⚙');
  await p.evaluate(() => document.querySelector('#ogc-dash [data-dk="a_colcfg"]').click()); await p.waitForTimeout(300);
  const dd = await p.evaluate(() => { const m = document.getElementById('ogc-dash-dlg'); return m ? { ship: [...m.querySelectorAll('#ogc-cs-ship option')].map(o => o.value).join(','), mis: [...m.querySelectorAll('#ogc-cs-mis option')].map(o => o.value).join(','), to: [...m.querySelectorAll('#ogc-cs-to option')].map(o => o.value).join(',') } : null; });
  t(dd && dd.ship === '203,202,219,209' && dd.mis === '3,4' && dd.to === ',[1:100:5],[2:200:8],[2:200:8]m', 'okno ⚙: statki DT/MT/Pionier/Recykler, misja transport/stacjonuj, planety i księżyce (' + JSON.stringify(dd) + ')');
  await p.selectOption('#ogc-cs-ship', '209'); await p.selectOption('#ogc-cs-mis', '4'); await p.selectOption('#ogc-cs-to', '[2:200:8]m'); await p.evaluate(() => document.querySelector('#ogc-dash-dlg [data-a="save"]').click()); await p.waitForTimeout(1300);
  const tile = await p.evaluate(() => (document.querySelector('#ogc-dash [data-dk="a_col"] .s') || {}).textContent);
  t(/Beta/.test(tile) && /🌙/.test(tile) && /Recykler/.test(tile) && /stacjonuj/.test(tile), 'kafelek pokazuje cel, statek i misję: ' + tile);
  // 2) z celem: jeden klik → łańcuch zbierania od razu
  await p.evaluate(() => document.querySelector('#ogc-dash [data-dk="a_col"]').click()); await p.waitForTimeout(1500);
  const ch = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gp_chain') || 'null'));
  t(ch && ch.to === '[2:200:8]m' && ch.mission === 4 && ch.ship === 209, 'jeden klik z celem startuje zbieranie (cel, misja, statek) ' + JSON.stringify(ch && { to: ch.to, m: ch.mission, s: ch.ship }));
  // 3) bez celu: klik → celownik → wybór planety startuje od razu
  await p.goto(U('overview', '111')); await p.waitForTimeout(3500);
  await p.evaluate(() => { localStorage.removeItem('ogc_gp_chain'); const c = JSON.parse(localStorage.getItem('ogc_col_cfg')); c.target = ''; localStorage.setItem('ogc_col_cfg', JSON.stringify(c)); }); await p.reload(); await p.waitForTimeout(3500);
  await p.evaluate(() => document.querySelector('#ogc-dash [data-dk="a_col"]').click()); await p.waitForTimeout(300);
  t(await p.evaluate(() => !!document.getElementById('ogc-pick-bar')), 'bez celu klik pokazuje celownik');
  await p.evaluate(() => document.querySelector('#planetList #planet-222 a.planetlink').click()); await p.waitForTimeout(1500);
  const ch2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gp_chain') || 'null'));
  t(ch2 && ch2.to === '[2:200:8]' && ch2.mission === 4, 'wybór planety celownikiem startuje zbieranie bez dodatkowych pytań ' + JSON.stringify(ch2 && { to: ch2.to, m: ch2.mission }));
  // 3b) [55.200] celownik także w naszym panelu planet (lista z gry ukryta)
  await p.goto(U('overview', '111')); await p.waitForTimeout(3500);
  await p.evaluate(() => { localStorage.removeItem('ogc_gp_chain'); window.__App.PlanetPanel.setMode('a'); }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__App.Dash.collectPick()); await p.waitForTimeout(200);
  t(await p.evaluate(() => !!document.querySelector('#ogc-pp .r[data-co="[2:200:8]"]')), 'nasz panel planet ma wiersz planety do wyboru');
  await p.evaluate(() => document.querySelector('#ogc-pp .r[data-co="[2:200:8]"] a, #ogc-pp .r[data-co="[2:200:8]"]').click()); await p.waitForTimeout(1500);
  const ch3 = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gp_chain') || 'null'));
  t(ch3 && ch3.to === '[2:200:8]', 'wybór celownikiem w naszym panelu planet startuje zbieranie (bez przejścia na planetę) ' + JSON.stringify(ch3 && { to: ch3.to }));
  // 3c) [55.200] to samo z ustawień (przycisk celownika): zapisuje cel domyślny zamiast przechodzić na planetę
  await p.goto(U('overview', '111')); await p.waitForTimeout(3500);
  await p.evaluate(() => { window.__App.PlanetPanel.setMode('a'); localStorage.setItem('ogc_col_cfg', JSON.stringify({ ship: 203, mission: 3, target: '' })); }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__App.Dash.collectPick(true)); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#ogc-pp .r[data-co="[2:200:8]"] a, #ogc-pp .r[data-co="[2:200:8]"]').click()); await p.waitForTimeout(800);
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_col_cfg')).target) === '[2:200:8]' && /component=overview/.test(await p.evaluate(() => location.search)), 'celownik z ustawień zapisuje planetę docelową (bez przejścia na nią)');
  // 3d) [55.200] kolejność pakowania ładunku: domyślnie jak w grze (deuter, kryształ, metal), wybrana w ustawieniach Zbierz
  await p.evaluate(() => { window.__App.Dash.colDialog(); }); await p.waitForTimeout(300);
  t(await p.evaluate(() => { const s = document.getElementById('ogc-cs-prio'); return !!s && s.options.length === 6 && s.value === 'dcm'; }), 'ustawienia Zbierz: wybór kolejności pakowania (6 opcji, domyślnie deuter → kryształ → metal)');
  await p.evaluate(() => { document.getElementById('ogc-cs-prio').value = 'mdc'; document.querySelector('#ogc-dash-modal [data-a="save"], [data-a="save"]').click(); }); await p.waitForTimeout(300);
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_col_cfg')).prio) === 'mdc', 'wybrana kolejność zapisuje się (metal → deuter → kryształ)');
  const ord = await p.evaluate(() => { const o = []; const fd = { cargoMetal: 5, cargoCrystal: 5, cargoDeuterium: 5, selectMaxAll() { o.push('all'); }, selectMaxMetal() { o.push('m'); }, selectMaxCrystal() { o.push('c'); }, selectMaxDeuterium() { o.push('d'); } }; window.__App.GoalPlus._maxAll(fd); return o.join(''); });
  t(ord === 'mdc', 'pakowanie woła metal → deuter → kryształ (' + ord + ')');
  const pl = await p.evaluate(() => window.__App.GoalPlus.planFill({ m: 1e9, c: 1e9, d: 1e9, all: true }, { metal: 100, crystal: 100, deuterium: 100, cap: 50, avail: 2, prio: 'dmc' }));
  t(pl.d === 100 && pl.m === 0 && pl.c === 0, 'przycinanie do pojemności też wg kolejności (deuter pierwszy) ' + JSON.stringify(pl));
  // 4) okno skrótów w stylu OGL i akcje
  await p.goto(U('overview', '111')); await p.waitForTimeout(3500);
  await p.evaluate(() => window.__App.Keys.open()); await p.waitForTimeout(300);
  const kd = await p.evaluate(() => { const m = document.getElementById('ogc-keys-dlg'); const l = m.querySelector('.kl'); return { rows: m.querySelectorAll('.kr').length, cols: getComputedStyle(l).gridTemplateColumns.split(' ').length, white: getComputedStyle(m.querySelector('.kr .k')).backgroundColor, ids: [...m.querySelectorAll('button.k')].map(x => x.getAttribute('data-ka')) }; });
  t(kd.rows >= 40 && kd.cols === 2 && (kd.white === 'rgb(138, 144, 153)' || kd.white === 'rgb(255, 255, 255)'), 'okno skrótów: dwie kolumny, jasne pola klawiszy, ' + kd.rows + ' akcji');
  t(['o_enter', 'f_all', 'f_invert', 'x_dt', 'q_collect', 'q_save', 'gal_sn', 'gal_reload', 'gal_disc', 'pp_cycle'].every(i => kd.ids.includes(i)), 'są nowe akcje: Enter, zaznacz/odwróć, ekspedycje, zbieranie, fleetsave, galaktyka');
  await p.evaluate(() => window.__App.Keys.close());
  await p.evaluate(() => window.__App.Keys.list().find(a => a[0] === 'gal_sn')[4]()); await p.evaluate(() => window.__App.Keys.list().find(a => a[0] === 'gal_sp')[4]());
  t((await p.evaluate(() => window.__g)).join() === 'next-sys,prev-sys', 'akcje galaktyki klikają strzałki układów');
  { const r = await p.evaluate(() => { const A = window.__App, G = A.GoalPlus, L = A.Limiters, sv = [localStorage.getItem(L.KEY), localStorage.getItem(L.RES_KEY), localStorage.getItem(L.SH_KEY)];
      const run = (on) => { A.Storage.set(L.KEY, { planet: { m: 100000, s: { 203: 30 } }, moon: { s: {} } }); A.Storage.set(L.RES_KEY, on); A.Storage.set(L.SH_KEY, on); let sel = 0; const fd = { shipsOnPlanet: [{ id: 203, number: 100 }], fleetHelper: { shipsData: { 203: { cargoCapacity: 5000 } } }, metalOnPlanet: 1000000, crystalOnPlanet: 500000, deuteriumOnPlanet: 0, cargoMetal: 0, cargoCrystal: 0, cargoDeuterium: 0, shipsToSend: [], selectShip(id, n) { sel = n; this.shipsToSend = [{ id: id, number: n }]; }, selectMaxAll() { this.cargoMetal = this.metalOnPlanet; this.cargoCrystal = this.crystalOnPlanet; }, refresh() {} };
        G.fillViaGame({ ship: 203, all: true, to: '[2:200:8]', m: 1e9, c: 1e9, d: 1e9, n: 0 }, fd); return { sel: sel, m: fd.cargoMetal, c: fd.cargoCrystal }; };
      const on = run(true), off = run(false); ['KEY', 'RES_KEY', 'SH_KEY'].forEach((k, i) => { if (sv[i] === null) localStorage.removeItem(L[k]); else localStorage.setItem(L[k], sv[i]); }); return { on: on, off: off }; });
    t(r.on.m === 900000 && r.on.c === 500000 && r.on.sel === 70 && r.off.m === 1000000 && r.off.sel === 100, '[55.262] Zbierz respektuje limity (zostaw 100 000 metalu i 30 statków; wyłączone = bez limitu) · ' + JSON.stringify(r)); }
  { const r = await p.evaluate(() => { const A = window.__App, L = A.Limiters, G = A.GoalPlus; const fd = { getConsumption: () => 47, deuteriumOnPlanet: 1000, cargoMetal: 0, cargoCrystal: 0, cargoDeuterium: 1000, refresh() {} }; const sv = localStorage.getItem(L.KEY); A.Storage.set(L.KEY, { planet: { d: 100, s: {} }, moon: { s: {} } }); A.Storage.set(L.RES_KEY, true); G._limClamp(fd, G._limFor(203)); if (sv === null) localStorage.removeItem(L.KEY); else localStorage.setItem(L.KEY, sv); return fd.cargoDeuterium; });
    t(r === 853, '[55.266] limit deuteru odlicza paliwo (1000 − 100 − 47) · ' + r); }
  { const r = await p.evaluate(() => { const K = window.__App.Keys; localStorage.removeItem('ogc_gp_chain'); localStorage.removeItem('ogc_fill_dispatch'); window.__App.Storage.set('ogc_col_cfg', { ship: 203, mission: 4, target: '' }); const sel = []; const mk = o => Object.assign({ currentPage: 'fleet2', mission: 0, orders: { 3: true, 4: true }, selectMission(m) { sel.push(m); this.mission = m; }, refresh() {} }, o); K._dmDone = false; const a = K._defMission(mk()); K._dmDone = false; const b = K._defMission(mk({ mission: 3 })); K._dmDone = false; const c = K._defMission(mk({ orders: { 3: true } })); K._dmDone = false; const d = K._defMission(mk({ currentPage: 'fleet1' })); return { a: a, b: b, c: c, d: d, sel: sel }; });
    t(r.a === true && r.b === false && r.c === false && r.d === false && r.sel.join() === '4', '[55.267] misja domyślna z ustawień Zbierz (Stacjonuj) tylko gdy nic nie wybrano i gra ją dopuszcza · ' + JSON.stringify(r)); }
  { await p.goto(U('fleetdispatch', '111')); await p.waitForTimeout(3500); const r = await p.evaluate(() => { const A = window.__App; A.Storage.set(A.Dash.COL_KEY, { ship: 203, mission: 3, target: '', nofood: false }); let i = document.getElementById('food'); if (!i) { i = document.createElement('input'); i.id = 'food'; document.getElementById('fleet2').appendChild(i); } i.value = '500'; const b = document.querySelector('#ogc-lim-box [data-lf]'); if (!b) return { box: false }; b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); return { box: true, food: i.value, cfg: !!(A.Dash.colCfg() || {}).nofood }; });
    t(r.box && r.food === '' && r.cfg, '[55.268] Ignoruj jedzenie w odprawie: zaznaczenie zdejmuje załadowane jedzenie i zapisuje ustawienie · ' + JSON.stringify(r)); }
  // 5) limity
  await p.evaluate(() => window.__App.Limiters.open()); await p.waitForTimeout(200);
  const ld = await p.evaluate(() => ({ rows: document.querySelectorAll('#ogc-lim-dlg tr').length, inputs: document.querySelectorAll('#ogc-lim-dlg input[data-lt]').length }));
  t(ld.inputs === 2 * (4 + 15), 'okno limitów: 4 surowce + 15 statków × planeta / księżyc (' + ld.inputs + ' pól)');
  await p.evaluate(() => { const set = (t, k, v) => { const i = document.querySelector('#ogc-lim-dlg input[data-lt="' + t + '"][data-lk="' + k + '"]'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('planet', 'm', '100000'); set('planet', 's203', '30'); set('planet', 's202', '15'); document.querySelector('#ogc-lim-dlg [data-ls]').click(); });
  const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_limiters')));
  t(sv.planet.m === 100000 && sv.planet.s['203'] === 30 && sv.planet.s['202'] === 15, 'limity zapisane ' + JSON.stringify(sv.planet));
  await p.goto(U('fleetdispatch', '111')); await p.waitForTimeout(4000);
  t(await p.evaluate(() => !!document.getElementById('ogc-lim-box')), 'na stronie floty są przełączniki limitów');
  t(await p.evaluate(() => document.querySelector('#ogc-lim-box1 [data-lh]').checked && document.querySelector('#ogc-lim-box [data-lr]').checked && !document.querySelector('#ogc-lim-box [data-lh]')), '[55.279] Limit statków w kroku 1 (#fleet1), zasoby i jedzenie w kroku 2; domyślnie włączone');
  await p.evaluate(() => document.getElementById('sendall').click()); await p.waitForTimeout(200);
  t(await p.evaluate(() => [...document.querySelectorAll('#fleet1 li input')].map(i => i.value).join()) === '70,25', 'Limit statków: „zaznacz wszystkie” zostawia limit (DT 100−30, MT 40−15)');
  await p.evaluate(() => document.getElementById('allresources').click()); await p.waitForTimeout(200);
  t(await p.evaluate(() => document.getElementById('metal').value + '/' + document.getElementById('deuterium').value) === '1400000/350000', 'Limit zasobów: metal 1,5 mln − 100 tys.; deuter bez limitu');
  await p.evaluate(() => { document.querySelector('#fleet1 li[data-technology="203"] input').value = '30'; window.__App.Keys.list().find(a => a[0] === 'f_invert')[4](); });
  t(await p.evaluate(() => document.querySelector('#fleet1 li[data-technology="203"] input').value) === '70', 'akcja „odwróć zaznaczenie”: 30 → 70');
  // 3e) [55.207] pamięć zbierania: planety już zebrane (do 3 h) są pomijane po ponownym starcie
  await p.goto(U('overview', '111')); await p.waitForTimeout(3000);
  await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[3:300:3]': '111' })); localStorage.removeItem('ogc_gp_chain'); localStorage.setItem('ogc_col_done', JSON.stringify({ to: '[2:200:8]', done: ['[1:100:5]'], ts: Date.now() })); });
  await p.reload(); await p.waitForTimeout(3000);
  await p.evaluate(() => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222', '[3:300:3]': '111' })); localStorage.setItem('ogc_col_done', JSON.stringify({ to: '[2:200:8]', done: ['[1:100:5]'], ts: Date.now() })); window.__App.GoalPlus._note = () => {}; try { window.__App.GoalPlus.startCollect('[2:200:8]', 3, 203); } catch (e) {} }); await p.waitForTimeout(1500);
  const cm = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gp_chain') || 'null'));
  t(cm && cm.q.length === 2 && cm.q[0].k === '[1:100:5]' && !cm.resumed, '[55.281] Zbierz zawsze zaczyna od pierwszej planety (bez pamięci poprzedniego przebiegu) ' + JSON.stringify(cm && { q: cm.q.map(x => x.k), r: cm.resumed }));
  // 3f) [55.207] ręczne przejście na planetę z kolejki (skrót „następna planeta”): postęp ustawia się na niej, kolejka nie ginie
  await p.evaluate(() => { localStorage.removeItem('ogc_fill_dispatch'); localStorage.setItem('ogc_gp_chain', JSON.stringify({ ts: Date.now(), to: '[2:200:8]', mission: 3, ship: 203, q: [{ k: '[9:9:9]', ok: 1 }, { k: '[1:100:5]' }], i: 0, pend: false })); });
  await p.goto(U('fleetdispatch', '111')); await p.waitForTimeout(2500);
  const cf = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_gp_chain') || 'null'));
  t(cf && cf.i === 0 && cf.q.length === 2, '[55.214] po ręcznym przejściu na planetę z kolejki postęp kolejki zostaje na swoim kroku (i = ' + (cf && cf.i) + ')');
  t(await p.evaluate(() => /galaxy=2&system=200&position=8/.test(location.search)), '[55.214] strona floty przeładowana z celem zbierania w adresie');
  // 3g) [55.217] „Pomiń” na ręcznie wybranej planecie (nie jest bieżącym krokiem) = pominięta w tym cyklu, kolejka zostaje na swoim kroku i nie wraca do niej
  const sk = await p.evaluate(() => { localStorage.removeItem('ogc_fill_dispatch'); localStorage.setItem('ogc_gp_chain', JSON.stringify({ ts: Date.now(), to: '[2:200:8]', mission: 3, ship: 203, q: [{ k: '[9:9:9]' }, { k: '[1:100:5]' }], i: 0, pend: false })); window.__App.GoalPlus.chainAdvance(); return JSON.parse(localStorage.getItem('ogc_gp_chain')); });
  t(sk && sk.q.length === 1 && sk.q[0].k === '[9:9:9]' && sk.i === 0 && sk.sks.indexOf('[1:100:5]') >= 0, '[55.281] Pomiń na ręcznej planecie usuwa ją z kolejki (1/2 → 1/1) i nie wraca ' + JSON.stringify(sk && { i: sk.i, q: sk.q }));
  const sk2 = await p.evaluate(() => { localStorage.setItem('ogc_gp_chain', JSON.stringify({ ts: Date.now(), to: '[2:200:8]', mission: 3, ship: 203, q: [{ k: '[1:100:5]' }, { k: '[9:9:9]' }], i: 0, pend: false })); window.__App.GoalPlus.chainAdvance(); return JSON.parse(localStorage.getItem('ogc_gp_chain')); });
  t(sk2 && sk2.q.length === 1 && sk2.i === 0 && sk2.sks.length === 1, '[55.281] Pomiń na bieżącym kroku usuwa planetę z kolejki i zostaje na tym samym numerze');
  t(errs.length === 0, 'bez błędów JS ' + JSON.stringify(errs));
  await b.close(); console.log(bad ? '✖ błędów: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });

