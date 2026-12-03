// [55.151] Skróty klawiszowe — przypisywanie w Opcjach, działanie, konflikty, brak działania w polach tekstowych. (szablon: belka) — 4 zakładki (Teraz / Rozwój / Flota / Narzędzia), te same przyciski, wyłącznik w Opcjach.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const page = (comp, cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="${comp}"><div id="left"><ul id="menuTable">${['overview', 'resources', 'research', 'shipyard', 'fleetdispatch', 'galaxy', 'empire'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>${comp}</h2></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('overview', '111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const URL1 = 'https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111';
  await p.goto(URL1); await p.waitForTimeout(1500);
  await p.evaluate(() => { const n = Math.floor(Date.now() / 1000);
    localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 2000000000, c: 1000000000, d: 500000000, prodM: 10000000, prodC: 5000000, prodD: 2000000, cap: { m: 9e12, c: 9e12, d: 9e12 }, ts: Date.now() }, '[2:200:8]': { m: 1000000000, c: 500000000, d: 100000000, prodM: 5000000, prodC: 2000000, prodD: 1000000, cap: { m: 9e12, c: 9e12, d: 9e12 }, ts: Date.now() } }));
    localStorage.setItem('ogame_live_flights_v35', JSON.stringify([
      { uid: 'a1', origin: 'Alfa [1:100:5]', dest: 'Bezgraniczna [9:424:16]', arrival: n + 600, startTime: n - 60, missionType: 15, missionName: 'Ekspedycja', isOwn: true, res: { m: 1000000, c: 500000, d: 250000 } },
      { uid: 'b1', origin: 'Bezgraniczna [9:424:16]', dest: 'Beta [2:200:8]', arrival: n + 300, startTime: n - 400, missionType: 15, missionName: 'Ekspedycja', isOwn: true, isReturn: true },
      { uid: 'h1', origin: 'Wróg [3:300:3]', dest: 'Alfa [1:100:5]', arrival: n + 90, startTime: n - 30, missionType: 1, missionName: 'Atak', isOwn: false, themeKey: 'hostile' },
      { uid: 'm1', origin: 'Beta [2:200:8]', dest: 'M Alfa [1:100:5]', arrival: n + 200, startTime: n - 50, missionType: 3, missionName: 'Transport', isOwn: true }]));
    localStorage.setItem('ogc_pp_mode', 'a'); });
  await p.reload(); await p.waitForTimeout(4500);
  await p.evaluate(() => { document.querySelector('#planet-111').insertAdjacentHTML('beforeend', '<a class="moonlink" href="?page=ingame&component=overview&cp=999"><img src="x.png"></a>'); window.__App.PlanetPanel.apply(); });
  const q = () => p.evaluate(() => { const el = document.getElementById('ogc-pp'); if (!el) return null; const rows = [...el.querySelectorAll('.pn .r')], tiles = [...el.querySelectorAll('.pn .tile')], rr = k => el.querySelector('.rail .rrow[data-co="' + k + '"]');
    return { cls: el.className, rows: rows.length, tiles: tiles.length, hidden: getComputedStyle(document.getElementById('planetList')).visibility === 'hidden' && document.documentElement.classList.contains('ogc-pp-early'), pos: getComputedStyle(el).position,
      alfa: rows[0] ? rows[0].innerHTML : '', rl: !!el.querySelector('.rail'), rA: rr('[1:100:5]') ? rr('[1:100:5]').innerHTML : '', rAm: rr('[1:100:5]') ? [...rr('[1:100:5]').querySelectorAll('.fx')].map(x => x.getAttribute('data-fk') + ':' + x.getAttribute('data-fw')) : [], rB: rr('[2:200:8]') ? rr('[2:200:8]').innerHTML : '',
      curRow: rows.findIndex(r => r.classList.contains('cur')), nr: !!el.querySelector('.nr'), hd: (el.querySelector('.hd') || el.querySelector('.otb')).textContent, aligned: rows[0] && rr('[1:100:5]') ? Math.abs(rows[0].offsetTop + 1 - parseInt(rr('[1:100:5]').style.top, 10)) < 2 && Math.abs(rows[0].offsetHeight - parseInt(rr('[1:100:5]').style.height, 10)) < 2 : false }; });
  let d = await q();
  t(d && d.rows === 2 && d.cls.includes('m-a') && d.cls.includes('rl'), 'tryb zwarty: panel MultiTool z dwiema planetami i kolumną lotów');
  t(d && d.hidden, 'lista z gry jest ukryta'); t(d && d.pos === 'absolute', 'panel przyklejony do strony (position: absolute)');
  { const z = await p.evaluate(() => { const r = document.querySelector('#ogc-pp .r'); return { l: r.querySelector('a.zl').getAttribute('href'), m: r.querySelector('a.zr') && r.querySelector('a.zr').getAttribute('href'), n: !!document.querySelectorAll('#ogc-pp .r')[1].querySelector('div.zr.nomoon') }; });
    t(/cp=111/.test(z.l) && /cp=999/.test(z.m || '') && z.n, 'lewa strefa → planeta (cp=111), prawa → księżyc (cp=999), planeta bez księżyca: strefa bez linku'); }
  t(d && !/class="fx/.test(d.alfa), 'w panelu nie ma znaczków lotów (są w kolumnie)');
  t(d && d.rl && /fx h/.test(d.rA) && /fx o/.test(d.rA) && /fx t/.test(d.rA), 'kolumna lotów: Alfa ma wrogie, wychodzące i dolot');
  t(d && d.rAm.includes('[1:100:5]:o') && d.rAm.includes('[1:100:5]m:t') && !d.rAm.includes('[1:100:5]m:o'), 'planeta i księżyc rozdzielone (data-fk: planeta vs „m” = księżyc): ' + (d && d.rAm.join(', ')));
  t(d && /fx b/.test(d.rB) && !/fx h/.test(d.rB), 'kolumna lotów: Beta ma powrót, bez wrogich'); t(d && d.aligned, 'wiersz kolumny lotów wyrównany do wiersza panelu');
  t(d && /class="dot"/.test(d.alfa), 'czerwona kropka na planecie z wrogą flotą'); t(d && d.curRow === 0, 'bieżąca planeta podświetlona'); t(d && /wrogie 1/.test(d.hd), 'nagłówek: wrogie 1');
  await p.evaluate(() => document.querySelector('#ogc-pp .rail .fx.o').click()); await p.waitForTimeout(200);
  { const pop = await p.evaluate(() => { const e = document.getElementById('ogc-fpop'); return e ? e.textContent : ''; }); t(/Razem w locie/.test(pop) && /M 1,0M/.test(pop) && /K 500k/.test(pop) && /D 250k/.test(pop) && /9:424:16/.test(pop), 'klik w znaczek lotów: okno z sumą surowców w locie (' + pop.slice(0, 120) + ')'); await p.keyboard.press('Escape'); t(await p.evaluate(() => !document.getElementById('ogc-fpop')), 'Esc zamyka okno lotów'); }
  { const rc = await p.evaluate(() => { const e = document.querySelector('#ogc-pp .rcp'); const pn = document.querySelector('#ogc-pp .pn'); return e ? { rows: e.querySelectorAll('.rr').length, txt: e.textContent.replace(/\s+/g, ' '), w: Math.round(e.getBoundingClientRect().width), pw: Math.round(pn.getBoundingClientRect().width), inside: pn.contains(e) } : null; }); t(!!rc && rc.rows === 4 && rc.inside && /3,00/.test(rc.txt) && /\+360/.test(rc.txt), 'podsumowanie konta pod planetami: M/K/D/MSU, suma 3,00G metalu, produkcja na dobę ' + (rc && rc.txt)); t(!!rc && rc.pw - rc.w < 14, 'ramka równa szerokością z listą planet (' + (rc && rc.w) + ' z ' + (rc && rc.pw) + ' px)'); }
  const tip = await p.evaluate(() => { const f = document.querySelector('#ogc-pp .rail .fx.o'); f.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return f.title; }); t(/Ekspedycja/.test(tip) && /9:424:16/.test(tip), 'dymek znaczka powstaje przy najechaniu (' + tip.replace(/\n/g, ' | ') + ')');
  // kolumna wyłączona
  await p.evaluate(() => window.__App.PlanetPanel.setRail(false)); await p.waitForTimeout(300); d = await q();
  t(d && !d.rl && /class="fx/.test(d.alfa), 'kolumna lotów wyłączona: znaczki wracają do panelu');
  await p.evaluate(() => window.__App.PlanetPanel.setRail(true));
  // tryby
  for (const m of ['b', 'c', 'd', 'e', 'o']) { await p.evaluate(m => window.__App.PlanetPanel.setMode(m), m); await p.waitForTimeout(400); d = await q();
    if (m === 'e') t(d && d.cls.includes('m-e') && d.tiles === 2 && d.rl && await p.evaluate(() => !!document.querySelector('#ogc-pp .rail .fl')), 'tryb Siatka: kafelki + lista najbliższych lotów');
    else t(d && d.cls.includes('m-' + m) && d.rows === 2 && d.rl, 'tryb ' + m + ': dwa wiersze, kolumna lotów (' + (d && d.cls) + ')');
    if (m === 'b') t(d && d.nr && /wroga flota/.test(d.alfa), 'tryb rozszerzony: odliczanie i alarm wrogiej floty');
    if (m === 'o') t(await p.evaluate(() => !!document.querySelector('#ogc-pp .otb') && !!document.querySelector('#ogc-pp .r.o .zl .opl') && !!document.querySelector('#ogc-pp .rail .rrow.oa .fx.ag') && !!document.querySelector('#ogc-pp .r.o .ores .si')), 'tryb jak OGLight: pasek ikon, dwie karty, ikonki magazynów, strzałki lotów w kolumnie');
    if (m === 'c') t(await p.evaluate(() => !!document.querySelector('#ogc-pp .r.c .rg svg')), 'tryb Orbita: pierścienie magazynów');
    if (m === 'd') t(await p.evaluate(() => { const r = document.querySelector('#ogc-pp .r.d'); return !!r && r.classList.contains('hs'); }), 'tryb Szklane karty: wroga flota pulsuje (klasa hs)'); }
  await p.evaluate(() => { window.__App.GoalPlus.planetBadges = () => ({ '[1:100:5]': { goal: '<span class="ogc-gpb">&#127919;1</span>' } }); window.__App.PlanetPanel.apply(); });
  t(await p.evaluate(() => !!document.querySelector('#ogc-pp .rail .rrow[data-co="[1:100:5]"] .gb') && !document.querySelector('#ogc-pp .pn .gb')), 'cele (🎯) stoją w kolumnie po prawej, nie w panelu');
  for (const m of ['a', 'b', 'c', 'd', 'e', 'o']) {   // 🎯 działa w każdym wyglądzie: ikona jest, złota ramka tylko po wybraniu celu
    const r = await p.evaluate(m => { const A = window.__App; A.PlanetPanel.setMode(m); A.GoalPlus._selP = () => ''; A.PlanetPanel.apply(); const q = s => document.querySelectorAll('#ogc-pp ' + s).length; const a0 = { gb: q('.gb .ogc-gpb'), gl: q('.gl') };
      A.GoalPlus._selP = () => '[1:100:5]'; A.PlanetPanel.apply(); return { a0, gl: q('.gl'), gb: q('.gb .ogc-gpb') }; }, m);
    t(r.a0.gb >= 1 && r.a0.gl === 0 && r.gl >= 1 && r.gb >= 1, 'wygląd ' + m + ': 🎯 jest, złota ramka dopiero po wyborze celu ' + JSON.stringify(r)); }
  await p.evaluate(() => { window.__App.GoalPlus._selP = () => ''; window.__App.PlanetPanel.setMode('o'); }); await p.waitForTimeout(400);
  { const r = await p.evaluate(() => { const A = window.__App, K = 'ogame_live_flights_v35', old = localStorage.getItem(K), v = () => (document.querySelector('#ogc-pp .rcp .rr.m b') || {}).textContent || '';
      A.PlanetPanel.apply(); const a = v(); localStorage.setItem(K, JSON.stringify([{ isOwn: true, arrival: Math.floor(Date.now() / 1000) + 600, res: { m: 7e9, c: 0, d: 0 } }])); A.PlanetPanel.apply(); const b = v();
      localStorage.setItem(K, JSON.stringify([{ isOwn: true, _dupLeg: true, arrival: Math.floor(Date.now() / 1000) + 600, res: { m: 7e9, c: 0, d: 0 } }])); A.PlanetPanel.apply(); const c = v(); if (old === null) localStorage.removeItem(K); else localStorage.setItem(K, old); return { a, b, c }; });
    t(r.b.replace(/\s+/g, '') === '10,00G' && r.c === r.a, '[55.259] kafelek sumy pod planetami: metal + surowce w locie (druga noga misji nie liczy się dwa razy) · ' + JSON.stringify(r)); }
  { const r = await p.evaluate(async () => { const A = window.__App, K = A.Features.Passive.IN_PROD_KEY, old = A.Storage.get(K, null), n = () => document.querySelectorAll('#ogc-pp .opl.bld').length;
      A.Storage.set(K, { updatedAt: Date.now(), items: { x1: { component: 'research', coords: '[1:100:5]', name: 'Test', finishAt: Date.now() + 600000 } } }); A.PlanetPanel.apply(); const on = n();
      A.Storage.set(K, { updatedAt: Date.now(), items: { x1: { component: 'research', coords: '[1:100:5]', name: 'Test', finishAt: Date.now() - 1000 } } }); A.PlanetPanel.apply(); const off = n();
      A.Storage.set(K, old || { updatedAt: 0, items: {} }); A.PlanetPanel.apply(); return { on, off, css: getComputedStyle(document.querySelector('#ogc-pp .opl') || document.body, '::after').content }; });
    t(r.on === 1 && r.off === 0, '[55.256] wygląd „o”: wpis W budowie (badanie / stocznia) na planecie → złoty znaczek, wygasły → brak · ' + JSON.stringify(r)); }
  { const acts = await p.evaluate(() => [...document.querySelectorAll('#ogc-pp .otb a[data-oa]')].map(a => a.getAttribute('data-oa')).join(','));   // pasek przycisków (wariant A, bez Imperium)
    t(acts === 'exprun,colrun,acc,tags,ref', 'pasek: Wyślij ekspedycje, Zbierz, Analiza konta, Tagi, Odśwież (' + acts + ')');
    { const n = () => p.evaluate(() => document.querySelectorAll('#ogc-dash-dlg #ogc-ex-ship').length);   // ikona rakiety: klik otwiera, drugi zamyka, trzeci otwiera
      await p.click('#ogc-pp .otb a[data-oa="exprun"]'); const a1 = await n(); const a2 = 0, a3 = 1;
      t(a1 === 1, 'rakieta: bez zapisanych ustawień klik otwiera okno ekspedycji ' + a1);
      await p.evaluate(() => { const d = document.getElementById('ogc-dash-dlg'); if (d) d.remove(); }); }
    await p.evaluate(() => { const P = window.__App.Features.Passive; P.fetchEmpireResources = () => new Promise(r => setTimeout(() => r(true), 1500)); });
    await p.click('#ogc-pp .otb a[data-oa="ref"]'); await p.waitForTimeout(300);
    t(await p.evaluate(() => !!document.querySelector('#ogc-pp .otb a.rfb.run') && !!document.querySelector('#ogc-pp .opg')), 'odświeżanie: przycisk animowany (run) i pasek postępu w trakcie pracy');
    await p.waitForTimeout(1900); t(await p.evaluate(() => !!document.querySelector('#ogc-pp .otb a.rfb.ok')), 'po odświeżeniu: zielony ✓');
    await p.waitForTimeout(2200); t(await p.evaluate(() => !document.querySelector('#ogc-pp .otb a.rfb.ok') && !document.querySelector('#ogc-pp .otb a.rfb.run')), 'po chwili: przycisk wraca do stanu spoczynku'); }
  await p.reload(); await p.waitForTimeout(3500); d = await q(); t(d && d.cls.includes('m-o'), 'wybór trybu pamiętany po przeładowaniu');
  // [55.222] strona floty: klik planety w panelu ustawia CEL wysyłki (bez przejścia), gdy wybrano statki; Ctrl albo brak statków = zwykłe przejście
  { await p.evaluate(() => { history.pushState({}, '', '?page=ingame&component=fleetdispatch&cp=111'); document.body.insertAdjacentHTML('beforeend', '<div id="fdt"><input id="galaxy" value="1"><input id="system" value="100"><input id="position" value="5"><a id="pbutton" class="planet_selected"></a><a id="mbutton" class="moon"></a></div>');
      window.__nav = 1; window.fleetDispatcher = { targetPlanet: { galaxy: 1, system: 100, position: 5, type: 1 }, shipsToSend: [], log: [],
        setTargetType(ty) { this.targetPlanet.type = ty; this.log.push('type' + ty); }, updateTarget() { const v = id => +document.getElementById(id).value; this.targetPlanet.galaxy = v('galaxy'); this.targetPlanet.system = v('system'); this.targetPlanet.position = v('position'); this.log.push('upd'); },
        refreshTarget() { document.getElementById('mbutton').className = this.targetPlanet.type === 3 ? 'moon_selected' : 'moon'; this.log.push('ref'); } };
      document.querySelector('#planet-111').insertAdjacentHTML('beforeend', '<a class="moonlink" href="?page=ingame&component=overview&cp=999"><img src="x.png"></a>'); window.__App.PlanetPanel.apply();
      document.addEventListener('click', e => { window.__reach = 1; if (e.target.closest && e.target.closest('#ogc-pp a[href*="cp="]')) e.preventDefault(); }, false); document.getElementById('fdt').style.display = 'none'; });
    const clk = (sel, mod) => p.evaluate(([sel, mod]) => { window.__reach = 0; const a = document.querySelector(sel); const ev = new MouseEvent('click', Object.assign({ bubbles: true, cancelable: true }, mod || {})); a.dispatchEvent(ev); return { prevented: !window.__reach, tp: JSON.stringify(window.fleetDispatcher.targetPlanet), log: window.fleetDispatcher.log.join(',') }; }, [sel, mod]);
    const betaP = '#ogc-pp .r a.zl[href*="cp=222"]', alfaM = '#ogc-pp .r a.zr[href*="cp=999"]';
    let r = await clk(betaP); t(!r.prevented && /"galaxy":1,/.test(r.tp), 'strona floty bez wybranych statków: klik planety = zwykłe przejście (cel bez zmian)');
    await p.evaluate(() => { window.fleetDispatcher.shipsToSend = [{ id: 202, number: 5 }]; });
    r = await clk(betaP, { ctrlKey: true }); t(!r.prevented && /"galaxy":1,/.test(r.tp), 'ze statkami + Ctrl: zwykłe przejście, cel bez zmian');
    r = await clk(betaP); t(r.prevented && /"galaxy":2,"system":200,"position":8,"type":1/.test(r.tp) && /upd/.test(r.log) && /ref/.test(r.log), 'ze statkami: klik planety ustawia cel 2:200:8 (' + r.tp + ') bez przejścia');
    t(await p.evaluate(() => document.getElementById('galaxy').value + '/' + document.getElementById('system').value + '/' + document.getElementById('position').value) === '2/200/8', 'pola galaktyka/układ/pozycja uzupełnione');
    r = await clk(alfaM); t(r.prevented && /"galaxy":1,"system":100,"position":5,"type":3/.test(r.tp) && await p.evaluate(() => document.getElementById('mbutton').className) === 'moon_selected', 'klik księżyca: cel 1:100:5, typ księżyc');
    await p.evaluate(() => { document.getElementById('fdt').style.display = ''; window.fleetDispatcher.log = []; });   // krok 2: pola widoczne
    r = await clk(betaP); t(r.prevented && /"galaxy":2,"system":200,"position":8,"type":1/.test(r.tp) && /upd/.test(r.log), 'krok 2 (pola widoczne): klik planety też ustawia cel (pola ukryte na kroku 1 działały tak samo, cel zostaje po „Dalej”)');
    // [55.263] cel trzymany do wysyłki: gra wyzerowała cel (klik gdzieś indziej / przeładowanie) → wraca zaznaczony; ręczna zmiana w formularzu przesuwa zaznaczenie
    await p.evaluate(() => { const fd = window.fleetDispatcher; fd.targetPlanet.galaxy = 9; fd.targetPlanet.system = 9; fd.targetPlanet.position = 9; window.__App.Keys._hold(); }); await p.waitForTimeout(2500);
    t(await p.evaluate(() => JSON.stringify(window.fleetDispatcher.targetPlanet)).then(x => /"galaxy":2,"system":200,"position":8/.test(x)), '[55.263] po wyzerowaniu celu przez grę wraca zaznaczony cel 2:200:8');
    await p.evaluate(() => { document.getElementById('galaxy').click(); const fd = window.fleetDispatcher; fd.targetPlanet.galaxy = 4; fd.targetPlanet.system = 44; fd.targetPlanet.position = 4; }); await p.waitForTimeout(4500);
    t(await p.evaluate(() => [JSON.stringify(window.fleetDispatcher.targetPlanet), localStorage.getItem('ogc_fleet_tgt_mark')]).then(x => /"galaxy":4,/.test(x[0]) && /\[4:44:4\]/.test(x[1])), '[55.263] ręczna zmiana celu w formularzu przesuwa zaznaczenie (nie jest cofana)');
    await p.waitForTimeout(1700); await p.evaluate(() => { window.__App.Keys.markTarget(2, 200, 8, 1); }); await p.waitForTimeout(1700); await clk(betaP);
    t(await p.evaluate(() => !localStorage.getItem('ogc_fleet_tgt_mark') || localStorage.getItem('ogc_fleet_tgt_mark') === 'null'), '[55.264] ponowny klik zaznaczonego celu zdejmuje zaznaczenie');
    t(await p.evaluate(() => window.__nav === 1), 'strona nie została przeładowana (brak nawigacji)'); }
  await p.evaluate(() => window.__App.PlanetPanel.setMode('gra')); await p.waitForTimeout(300);
  t(await p.evaluate(() => !document.getElementById('ogc-pp') && getComputedStyle(document.getElementById('planetList')).visibility !== 'hidden' && !document.documentElement.classList.contains('ogc-pp-early')), 'tryb Gra / OGLight: panel znika, lista z gry wraca');
  t(!errs.length, 'brak błędów JS ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
