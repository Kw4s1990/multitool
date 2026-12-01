// v55.064–55.067: audyt — walidacja hosta forum, klucz powrotu ekspedycji, kasowanie planet po dwóch odczytach, ikony SVG, pełne nazwy anomalii.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const page = (cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="left"><ul id="menuTable">${['overview', 'resources', 'galaxy'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>overview</h2></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.__gm = []; window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' };
    window.GM_xmlhttpRequest = (o) => { window.__gm.push({ url: o.url, timeout: o.timeout }); setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(4500);

  // 1) host forum
  { const r = await p.evaluate(async () => { const A = window.__App, out = {}; const badUrls = ['https://forum.evilgameforge.com/x', 'http://forum.pl.ogame.gameforge.com/x', 'https://inny-host/x', 'https://forum.pl.ogame.gameforge.com.evil.com/x', 'nie-url'];
      for (const u of badUrls) { window.__gm.length = 0; const res = await A.Network._fetchAsync(u); out[u] = { n: window.__gm.length, txt: res && res.responseText }; }
      window.__gm.length = 0; const res = await A.Network._fetchAsync('https://forum.pl.ogame.gameforge.com/x'); out.ok = { n: window.__gm.length, to: (window.__gm[0] || {}).timeout, url: (window.__gm[0] || {}).url, txt: res && res.responseText }; return out; });
    const badOk = Object.keys(r).filter(k => k !== 'ok').every(k => r[k].n === 0 && r[k].txt === '');
    t(badOk, '[55.064] _fetchAsync: obcy host / http / nie-URL → pusta odpowiedź, bez GM_xmlhttpRequest · ' + JSON.stringify(r));
    t(r.ok.n === 1 && r.ok.to === 20000 && r.ok.url === 'https://forum.pl.ogame.gameforge.com/x', '[55.064] _fetchAsync: forum gry → GM_xmlhttpRequest z timeout 20000'); }

  // 2) klucz ekspedycji
  { const arr = Math.floor(Date.now() / 1000) + 3600;
    const row = (id, n) => `<tr class="eventFleet" id="eventRow-${id}" data-mission-type="15" data-return-flight="1" data-arrival-time="${arr + id % 10}"><td class="countDown"><span class="friendly">1h</span></td><td class="arrivalTime">07:04:53</td><td class="missionFleet"><img alt=""></td><td class="originFleet">Eksp</td><td class="coordsOrigin"><a>[1:100:16]</a></td><td class="detailsFleet"><span>${n}</span></td><td class="icon_movement"><span>&nbsp;</span></td><td class="destFleet">Alfa</td><td class="destCoords"><a>[1:100:5]</a></td><td class="sendMail"></td></tr>`;
    const keys = await p.evaluate((h) => { document.querySelector('#eventContent tbody').innerHTML = h; window.__App.Features.Sync.doSync(); const f = window.__App.Storage.get('ogame_live_flights_v35', []); return f.map(x => [x.missionType, x.isReturn, x._expKey]); }, row(7001, 50) + row(7002, 50));
    const ks = keys.map(k => k[2]);
    t(keys.length === 2 && ks.includes('15R_7001') && ks.includes('15R_7002') && ks[0] !== ks[1], '[55.065] dwa powroty ekspedycji z tą samą liczbą statków → różne klucze 15R_<id> · ' + JSON.stringify(keys)); }

  // 3) kasowanie planet po dwóch odczytach
  { const r = await p.evaluate(() => { const A = window.__App, P = A.Features.Passive; const full = { '[1:100:5]': '111', '[2:200:8]': '222', '[3:3:3]': '333' };
      A.Storage.set('ogc_planet_ids', full); A.State._goneSig = ''; P.readPlanetIdMap(); const a = Object.keys(A.Storage.get('ogc_planet_ids', {})).sort(); P.readPlanetIdMap(); const c = Object.keys(A.Storage.get('ogc_planet_ids', {})).sort(); return { a, c }; });
    t(r.a.length === 3 && r.a.includes('[3:3:3]'), '[55.065] pierwszy odczyt paska bez znanej planety: dane zostają · ' + JSON.stringify(r.a));
    t(r.c.length === 2 && !r.c.includes('[3:3:3]'), '[55.065] drugi identyczny odczyt: nieistniejąca planeta skasowana · ' + JSON.stringify(r.c)); }

  // 4) ikony
  { await p.evaluate(() => { const A = window.__App; let d = document.getElementById('ogc-dash'); if (!d) { d = document.createElement('div'); d.id = 'ogc-dash'; document.body.appendChild(d); }
      d.innerHTML = '<span id="ic1">⚖ Waga</span><span id="ic2">☃ nieznany</span>'; A.Icons.sweep(d); });
    const r1 = await p.evaluate(() => ({ s: !!document.querySelector('#ic1 .ogc-ic'), tx: document.getElementById('ic2').textContent, sv: !!document.querySelector('#ic2 .ogc-ic') }));
    t(r1.s && !r1.sv && /☃/.test(r1.tx), '[55.064] ⚖ → SVG .ogc-ic, znak spoza mapy zostaje tekstem · ' + JSON.stringify(r1));
    const noPath = await p.evaluate(() => { const I = window.__App.Icons; const save = I.P; const key = Object.keys(I.MAP).find(k => I.MAP[k] === 'scroll'); I.P = Object.assign({}, save); delete I.P.scroll; const d = document.getElementById('ogc-dash'); const s = document.createElement('span'); s.id = 'ic3'; s.textContent = key + ' tekst'; d.appendChild(s); I.sweep(s); const r = { sv: !!s.querySelector('.ogc-ic'), tx: s.textContent }; I.P = save; return r; });
    t(!noPath.sv && /tekst/.test(noPath.tx) && noPath.tx.length > 6, '[55.064] znak z mapy bez ścieżki SVG zostaje tekstem · ' + JSON.stringify(noPath));
    const sync = await p.evaluate(() => new Promise(res => { const d = document.getElementById('ogc-dash'); const s = document.createElement('span'); s.id = 'ic4'; s.textContent = '🚀 start'; d.appendChild(s);
      // obserwator woła callback w mikrozadaniu po mutacji — sprawdzamy tuż po nim (setTimeout 0), znacznie przed 120 ms
      const t0 = performance.now(); setTimeout(() => res({ ok: !!document.querySelector('#ic4 .ogc-ic'), ms: Math.round(performance.now() - t0) }), 0); }));
    t(sync.ok, '[55.063] emoji dodane do #ogc-dash zamieniane w callbacku obserwatora (bez 120 ms) · ' + JSON.stringify(sync)); }

  // 5) pełne nazwy anomalii
  { const r = await p.evaluate(() => { const A = window.__App, An = A.Features.Anom, PM = A.PlanetMap;
      const card = document.createElement('div'); card.className = 'anomalyMission'; card.innerHTML = '<span class="missionNameText">  Średnie   sąsiedztwo   gwiazd </span><span class="nodeCoords">[1:1:1]</span><span class="nodeCoords">[6:309:4]</span>'; document.body.appendChild(card);
      const n = An.scanNames(document), full = An.fullName('[6:309:4]', 'x'), unk = An.fullName('[9:9:9]', 'fb');
      return { n, full, unk, m14: PM._mn({ missionType: '14', coordsOnly: '[6:309:4]', destNameOnly: 'Średnie s...' }), m14u: PM._mn({ missionType: '14', coordsOnly: '[9:9:9]', destNameOnly: 'Cenna dos…' }), m20: PM._mn({ missionType: '20', origin: 'Anomalia [6:309:4]' }), m20u: PM._mn({ missionType: '20', origin: 'x [9:9:9]' }) }; });
    const nm = 'Średnie sąsiedztwo gwiazd';
    t(r.n === 1 && r.full === nm && r.unk === 'fb', '[55.066] scanNames/fullName: pełna nazwa z karty (ostatnie .nodeCoords), nieznane → fallback · ' + JSON.stringify([r.n, r.full, r.unk]));
    t(r.m14 === nm && r.m14u === 'Cenna dos', '[55.066] PlanetMap._mn misja 14: pełna nazwa, bez wpisu ucięta nazwa bez „…” · ' + JSON.stringify([r.m14, r.m14u]));
    t(r.m20 === 'Z anomalii: ' + nm && r.m20u === 'Z anomalii', '[55.066] PlanetMap._mn misja 20: „Z anomalii: <nazwa>” / bez nazwy „Z anomalii” · ' + JSON.stringify([r.m20, r.m20u])); }

  // [55.076] Kolonizacja: bonus pól serwera (+70 domyślnie) doliczany do zakresu po mnożnikach; 0 = zakresy podstawowe; nagłówek pokazuje bonus
  const colo = await p.evaluate(() => { const pop = document.getElementById('ogc-colo-popup'); if (!pop) return { noPopup: true }; const first = () => pop.querySelector('#ogc-colo-tbody tr td:nth-child(2)').textContent.trim(), th = () => pop.querySelector('#ogc-colo-th').textContent.trim(), r = {};
    localStorage.removeItem('ogc_colo_srv_bonus'); localStorage.setItem('ogc_colo_lf_on', 'false'); pop.querySelector('.ogc-colo-tab[data-mode="exp"]').click(); r.def = first(); r.thDef = th();
    const sf = pop.querySelector('#ogc-colo-srv'); sf.value = '30'; sf.dispatchEvent(new Event('input', { bubbles: true })); r.s30 = first();
    sf.value = '0'; sf.dispatchEvent(new Event('input', { bubbles: true })); r.s0 = first(); r.th0 = th(); localStorage.removeItem('ogc_colo_srv_bonus'); pop.querySelector('.ogc-colo-tab[data-mode="base"]').click(); return r; });
  t(!colo.noPopup && colo.def === '186 - 278' && colo.s30 === '146 - 238' && colo.s0 === '116 - 208' && /\+ 70/.test(colo.thDef) && !/\+ \d/.test(colo.th0), 'Kolonizacja: Odkrywca poz. 1 = 116-208 + 70 → 186-278, +30 → 146-238, 0 → 116-208 ' + JSON.stringify(colo));
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
