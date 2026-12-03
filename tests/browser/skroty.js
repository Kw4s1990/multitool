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
  await p.goto(URL1); await p.waitForTimeout(4500);
  t(await p.evaluate(() => !!document.getElementById('ogc-keys-bar') && document.querySelectorAll('#ogc-keys-bar button').length >= 1), 'przyciski na dole ekranu rysują się od razu po wczytaniu strony (bez zmiany ustawień)');
  const dlg = () => p.evaluate(() => { const m = document.getElementById('ogc-keys-dlg'); return m ? { rows: m.querySelectorAll('.kr').length, keys: Object.fromEntries([...m.querySelectorAll('button.k')].map(b => [b.getAttribute('data-ka'), b.textContent])) } : null; });
  t(await p.evaluate(() => !!document.getElementById('ogc-set-keys')), 'w Opcjach jest przycisk „Skróty klawiszowe”');
  await p.evaluate(() => document.getElementById('ogc-set-keys').click()); await p.waitForTimeout(300);
  let d = await dlg(); t(d && d.rows >= 25 && d.keys.mt_panel === 'Shift+F' && d.keys.mt_mini === '— brak —', 'okno skrótów: lista akcji, domyślnie Shift+F = pokaż/ukryj panel (' + (d && d.rows) + ' akcji)');
  // przypisanie Shift+M do Full/Mini
  await p.click('#ogc-keys-dlg button[data-ka="mt_mini"]'); await p.keyboard.press('Shift+KeyM'); await p.waitForTimeout(150);
  d = await dlg(); t(d.keys.mt_mini === 'Shift+M', 'przypisano Shift+M do „Full ↔ Mini” (' + d.keys.mt_mini + ')');
  t(await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_hotkeys')).mt_mini) === 'Shift+M', 'zapis w ogc_hotkeys');
  // konflikt: ten sam klawisz dla innej akcji zabiera go poprzedniej
  await p.click('#ogc-keys-dlg button[data-ka="mt_roll"]'); await p.keyboard.press('Shift+KeyM'); await p.waitForTimeout(150);
  d = await dlg(); t(d.keys.mt_roll === 'Shift+M' && d.keys.mt_mini === '— brak —', 'konflikt: Shift+M przeszło do „zwiń/rozwiń”, „Full ↔ Mini” bez klawisza');
  await p.click('#ogc-keys-dlg button[data-ka="mt_mini"]'); await p.keyboard.press('Shift+KeyK'); await p.waitForTimeout(150);
  await p.click('#ogc-keys-dlg button[data-ka="planet_next"]'); await p.keyboard.press('KeyN'); await p.waitForTimeout(150);
  await p.click('#ogc-keys-dlg button[data-ka="g_supplies"]'); await p.keyboard.press('Alt+KeyS'); await p.waitForTimeout(150);
  await p.click('#ogc-keys-dlg button[data-ka="mt_map"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  d = await dlg(); t(d && d.keys.mt_map === '— brak —', 'Esc podczas nagrywania anuluje (okno zostaje)');
  await p.click('#ogc-keys-dlg button[data-kx="g_supplies"]'); d = await dlg(); t(d.keys.g_supplies === '— brak —', '✕ czyści klawisz');
  await p.click('#ogc-keys-dlg button[data-ka="mt_map"]'); t(await p.evaluate(() => document.activeElement && document.activeElement.id === 'ogc-key-in' && document.activeElement.tagName === 'INPUT'), 'nagrywanie: pole tekstowe w fokusie (telefon dostaje klawiaturę ekranową)');
  await p.fill('#ogc-key-in', 'x'); await p.waitForTimeout(150); d = await dlg(); t(d && d.keys.mt_map === 'X', 'telefon: litera wpisana w pole przypisuje klawisz (' + (d && d.keys.mt_map) + ')');
  await p.click('#ogc-keys-dlg button[data-kx="mt_map"]');
  await p.click('#ogc-keys-dlg button[data-ka="g_supplies"]'); await p.keyboard.press('Alt+KeyS'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  t(await p.evaluate(() => !document.getElementById('ogc-keys-dlg')), 'Esc zamyka okno');
  // działanie
  const cls = () => p.evaluate(() => document.getElementById('customOgamePanelFull').classList.contains('ogc-mini'));
  await p.keyboard.press('Shift+KeyK'); await p.waitForTimeout(600); t(await cls(), 'Shift+K przełącza na Mini'); await p.keyboard.press('Shift+KeyK'); await p.waitForTimeout(600); t(!(await cls()), 'Shift+K wraca na Full');
  await p.keyboard.press('Shift+KeyF'); await p.waitForTimeout(150); t(await p.evaluate(() => document.getElementById('customOgamePanelFull').style.visibility) === 'hidden', 'Shift+F (domyślny) ukrywa panel'); await p.keyboard.press('Shift+KeyF'); await p.waitForTimeout(150);
  t(await p.evaluate(() => document.getElementById('customOgamePanelFull').style.visibility) === 'visible', 'Shift+F pokazuje panel');
  // [55.152] przyciski na ekranie
  const bar = () => p.evaluate(() => { const b = document.getElementById('ogc-keys-bar'); return b ? [...b.querySelectorAll('button')].map(x => x.getAttribute('data-kb') + '=' + x.querySelector('b').textContent) : null; });
  let bb = await bar(); t(bb && bb.includes('mt_mini=Shift+K') && bb.includes('planet_next=N') && !bb.some(x => /^mt_map=/.test(x)), 'na ekranie są przyciski tylko dla przypisanych klawiszy (' + (bb || []).join(', ') + ')');
  await p.click('#ogc-keys-bar button[data-kb="mt_mini"]'); await p.waitForTimeout(600); t(await cls(), 'klik w przycisk na ekranie robi to samo co klawisz (Mini)'); await p.click('#ogc-keys-bar button[data-kb="mt_mini"]'); await p.waitForTimeout(600);
  await p.evaluate(() => window.__App.Keys.open()); await p.click('#ogc-keys-dlg input[data-kbar]'); await p.waitForTimeout(150); t((await bar()) === null, 'wyłączenie „Pokaż przyciski na ekranie” chowa przyciski'); await p.click('#ogc-keys-dlg input[data-kbar]'); await p.waitForTimeout(150); t((await bar()) !== null, 'włączenie pokazuje je znowu'); await p.keyboard.press('Escape');
  const rawK = await p.evaluate(() => localStorage.getItem('ogc_hotkeys')); await p.evaluate(() => window.__App.Keys.reset()); { const r = await bar(); t(r && !r.some(x => /^__enter|^mt_mini=/.test(x)), 'po resecie zostają domyślne, bez Enter poza flotą (' + (r || []).join(',') + ')'); }
  await p.evaluate(() => { window.__sf = 0; const a = document.createElement('a'); a.id = 'sendFleet'; a.textContent = 'Wyślij'; a.style.cssText = 'display:block;width:40px;height:20px'; a.addEventListener('click', () => { window.__sf++; }); document.body.appendChild(a); });
  await p.evaluate(() => { history.pushState({}, '', '?page=ingame&component=fleetdispatch'); window.__App.Keys.bar(); });
  await p.click('#ogc-keys-bar button[data-kb="__enter"]'); t(await p.evaluate(() => window.__sf) === 1, 'przycisk Enter klika „Wyślij” / „Dalej” na stronie floty');
  { await p.click('#ogc-keys-bar button[data-kb="__lim"]'); await p.waitForTimeout(300); const o = await p.evaluate(() => !!document.getElementById('ogc-lim-dlg')); await p.evaluate(() => { const d = document.getElementById('ogc-lim-dlg'); if (d) d.remove(); }); t(o, '[55.260] przycisk „Limiter” na pasku strony floty otwiera okno limitów'); }
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'tmpin'; document.body.appendChild(i); i.focus(); });
  await p.keyboard.press('Enter'); t(await p.evaluate(() => window.__sf) === 2, 'klawisz Enter na stronie floty klika „Wyślij” (także z pola liczby)');
  await p.evaluate(() => { document.getElementById('tmpin').remove(); const b = document.querySelector('#ogc-keys-bar button'); b.focus(); });
  await p.keyboard.press('Enter'); t(await p.evaluate(() => window.__sf) === 3, 'Enter działa też z fokusem na przycisku paska skrótów (bez podwójnego kliku)');
  // [55.196] P = jak poprzednio wysłane, Q = DT na całą surowcę, checkbox „przycisk”
  await p.evaluate(() => { window.__sel = {}; window.fleetDispatcher = { shipsOnPlanet: [{ id: 203, number: 50 }, { id: 202, number: 30 }], shipsToSend: [{ id: 202, number: 12 }, { id: 203, number: 5 }], metalOnPlanet: 600000, crystalOnPlanet: 300000, deuteriumOnPlanet: 100000, fleetHelper: { shipsData: { 203: { cargoCapacity: 30000 } } }, selectShip(id, n) { window.__sel[id] = n; } }; });
  await p.click('#sendFleet'); await p.evaluate(() => { window.__sel = {}; }); await p.keyboard.press('KeyP');
  t(await p.evaluate(() => window.__sel[202] === 12 && window.__sel[203] === 5), 'P: wybiera statki jak w poprzednio wysłanej flocie (' + await p.evaluate(() => JSON.stringify(window.__sel)) + ')');
  t(await p.evaluate(() => { window.__App.Keys.markTarget(1, 2, 3, 1); const a = (document.getElementById('ogc-tgtmark-css') || {}).textContent || ''; window.__App.Keys.clearTarget(); return /\[1:2:3\]/.test(a) && /\.zl/.test(a) && !document.getElementById('ogc-tgtmark-css'); }), 'ramka celu floty: ustawiana i zdejmowana');
  t(await p.evaluate(() => { const K = window.__App.Keys, old = localStorage.getItem('ogame_live_flights_v35'); K.markTarget(1, 2, 3, 1); const a = !!document.getElementById('ogc-tgtmark-css'); localStorage.setItem('ogame_live_flights_v35', JSON.stringify([{ uid: 9, isOwn: true, isReturn: false, startTime: Math.floor(Date.now() / 1000), dest: 'Cel [1:2:3]' }])); K.markCss(); const b = !document.getElementById('ogc-tgtmark-css'); if (old === null) localStorage.removeItem('ogame_live_flights_v35'); else localStorage.setItem('ogame_live_flights_v35', old); K.clearTarget(); return a && b; }), 'ramka celu znika, gdy na liście lotów jest już lot na ten cel (wysyłka dowolną drogą)');
  await p.evaluate(() => { window.__sel = {}; }); await p.keyboard.press('KeyQ');
  t(await p.evaluate(() => window.__sel[203]) === 34, 'Q: 1 000 000 surowców / 30 000 = 34 DT (' + await p.evaluate(() => window.__sel[203]) + ')');
  // [55.248] pełne P (jak OGLight), dzielenie 2–9, kontekst klawiszy
  await p.evaluate(() => { const f = window.fleetDispatcher; f.currentPage = 'fleet1'; f.mission = 3; f.speedPercent = 50; f.cargoMetal = 1111; f.cargoCrystal = 222; f.cargoDeuterium = 33; f.targetPlanet = { galaxy: 1, system: 2, position: 3, type: 1 }; f.resetShips = () => { window.__rs = (window.__rs || 0) + 1; }; f.selectMission = (mm) => { window.__ms = mm; f.mission = mm; }; f.refresh = () => {}; f.shipsToSend = [{ id: 202, number: 7 }]; window.__sel = {}; });
  await p.click('#sendFleet'); await p.evaluate(() => { const f = window.fleetDispatcher; f.mission = 0; f.cargoMetal = 0; f.cargoCrystal = 0; f.cargoDeuterium = 0; f.targetPlanet = { galaxy: 9, system: 9, position: 9, type: 1 }; f.speedPercent = 100; window.__rs = 0; window.__sel = {}; }); await p.keyboard.press('KeyP');
  t(await p.evaluate(() => window.__rs === 1 && window.__sel[202] === 7 && window.__ms === 3 && window.fleetDispatcher.cargoMetal === 1111 && window.fleetDispatcher.cargoCrystal === 222 && window.fleetDispatcher.speedPercent === 50 && window.fleetDispatcher.targetPlanet.system === 2), 'P (pełne): zeruje statki, wybiera skład, misję, ładunek, prędkość i cel (' + await p.evaluate(() => JSON.stringify([window.__rs, window.__sel, window.__ms, window.fleetDispatcher.cargoMetal, window.fleetDispatcher.speedPercent, window.fleetDispatcher.targetPlanet])) + ')');
  await p.evaluate(() => { window.__App.Keys.set('f_split', '2-9'); window.__sel = {}; }); await p.keyboard.press('Digit3');
  t(await p.evaluate(() => window.__sel[203] === 17 && window.__sel[202] === 10), '2–9: cyfra 3 dzieli każdy statek na 3 części (zaokrąglenie w górę) ' + await p.evaluate(() => JSON.stringify(window.__sel)));
  await p.evaluate(() => { window.__App.Keys.set('x_prep_pf', 'F'); window.__App.Keys.set('mv_first', 'F'); window.__App.Keys.set('gal_reload', 'F'); });
  t(await p.evaluate(() => { const m = window.__App.Keys.map(); return m.x_prep_pf === 'F' && m.mv_first === 'F' && m.gal_reload === 'F'; }), 'ten sam klawisz w różnych kontekstach (flota / ruch / galaktyka) nie jest konfliktem');
  await p.evaluate(() => window.__App.Keys.bar()); bb = await bar(); t(bb && bb.includes('f_prev=P') && bb.includes('f_cargo=Q'), 'na stronie floty są przyciski P i Q');
  await p.evaluate(() => window.__App.Keys.setBtn('f_prev', false)); bb = await bar(); t(bb && !bb.includes('f_prev=P') && bb.includes('f_cargo=Q'), 'odznaczenie „przycisk” chowa tylko ten przycisk, klawisz działa dalej');
  await p.evaluate(() => { window.__sel = {}; }); await p.keyboard.press('KeyP'); t(await p.evaluate(() => window.__sel[202]) === 7, 'klawisz P działa mimo braku przycisku');
  await p.evaluate(() => window.__App.Keys.setBtn('f_prev', true)); await p.evaluate(() => window.__App.Keys.open()); t(await p.evaluate(() => document.querySelectorAll('#ogc-keys-dlg input[data-kbtn]').length) >= 25, 'w oknie skrótów przy każdej akcji jest pole „przycisk”'); await p.keyboard.press('Escape');
  await p.evaluate(() => { history.back(); }); await p.waitForTimeout(400); await p.evaluate(() => window.__App.Keys.bar());
  t((await bar()).every(x => !/^f_(prev|cargo)=/.test(x)), 'poza stroną floty przyciski P i Q się nie pokazują');
  await p.evaluate(() => document.getElementById('sendFleet').remove());
  await p.evaluate(raw => { localStorage.setItem('ogc_hotkeys', raw); window.__App.Keys._cache = null; window.__App.Keys.bar(); }, rawK);
  // pole tekstowe: klawisz nie działa
  await p.evaluate(() => { const i = document.createElement('input'); i.id = 'tmp-in'; document.body.appendChild(i); i.focus(); }); await p.keyboard.press('Shift+KeyK'); await p.waitForTimeout(500);
  t(!(await cls()), 'w polu tekstowym skrót nie działa'); await p.evaluate(() => document.getElementById('tmp-in').remove());
  // nawigacja
  await Promise.all([p.waitForURL(/component=supplies/, { timeout: 8000 }).then(() => true).catch(() => false).then(ok => t(ok, 'Alt+S → Surowce (adres z cp)')), p.keyboard.press('Alt+KeyS')]);
  await p.goto(URL1); await p.waitForTimeout(4000);
  await Promise.all([p.waitForURL(/cp=222/, { timeout: 8000 }).then(() => true).catch(() => false).then(ok => t(ok, 'N → następna planeta (cp=222)')), p.keyboard.press('KeyN')]);
  await p.goto(URL1); await p.waitForTimeout(4000);
  t(await p.evaluate(() => { try { return JSON.parse(localStorage.getItem('ogc_hotkeys')).planet_next === 'KeyN'.slice(3) && true; } catch (e) { return false; } }), 'skróty pamiętane po przeładowaniu');
  // cele: laser_tech do 5 (poziom 7 znany) + ion_tech do 9 (poziom 3)
  await p.evaluate(() => { localStorage.setItem('ogc_research_levels', JSON.stringify({ laser_tech: 7, ion_tech: 3 })); localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'Laser (Poz. 4 → 5)', preset: 'laser_tech', lF: 4, lT: 5 }, { name: 'Jon (Poz. 3 → 9)', preset: 'ion_tech', lF: 3, lT: 9 }])); });
  const rm = await p.evaluate(() => window.__App.Features.Amort.sweepGoals());
  const left = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_goals')).map(g => g.preset));
  t(rm === 1 && left.length === 1 && left[0] === 'ion_tech', 'sweepGoals usuwa osiągnięty cel, zostawia nieosiągnięty (' + rm + ', ' + left + ')');
  t(await p.evaluate(() => !!sessionStorage.getItem('ogc_login_refresh')), 'odświeżenie Imperium przy wejściu: znacznik sesji ustawiony');
  t(!errs.length, 'brak błędów JS ' + JSON.stringify(errs.slice(0, 2)));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
