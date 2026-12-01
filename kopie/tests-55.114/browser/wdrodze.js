// v54.904: surowce w drodze na planetę celu (lista zdarzeń gry) i zaraz po „Wyślij” — wiersz bez „Dowieź”, „surowce w drodze ✈”.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const ARR = Math.floor(Date.now() / 1000) + 1184;
const tip = '&lt;div class=&quot;htmlTooltip&quot;&gt;&lt;h1&gt;Informacje o flocie:&lt;/h1&gt;&lt;table class=&quot;fleetinfo&quot;&gt;&lt;tr&gt;&lt;td colspan=&quot;2&quot;&gt;Duży transporter:&lt;/td&gt;&lt;td class=&quot;value&quot;&gt;768&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;th colspan=&quot;3&quot;&gt;Dostawa:&lt;/th&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td colspan=&quot;2&quot;&gt;Metal:&lt;/td&gt;&lt;td class=&quot;value&quot;&gt;17.052.722&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td colspan=&quot;2&quot;&gt;Kryształ:&lt;/td&gt;&lt;td class=&quot;value&quot;&gt;15.037.118&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td colspan=&quot;2&quot;&gt;Deuter:&lt;/td&gt;&lt;td class=&quot;value&quot;&gt;7.316.136&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td colspan=&quot;2&quot;&gt;Pożywienie:&lt;/td&gt;&lt;td class=&quot;value&quot;&gt;0&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;&lt;/div&gt;';
const row = '<tr class="eventFleet" id="eventRow-431770" data-mission-type="3" data-return-flight="false" data-arrival-time="' + ARR + '"><td class="countDown"><span class="friendly textBeefy">19min.</span></td><td class="arrivalTime">09:58:21</td><td class="missionFleet"><img data-tooltip-title="Własna flota | Transport"></td>'
  + '<td class="originFleet"><figure class="planetIcon planet"></figure>Mysteryland</td><td class="coordsOrigin"><a>[5:125:8]</a></td><td class="detailsFleet"><span>768</span></td>'
  + '<td class="icon_movement"><span class="tooltip tooltipRight" data-tooltip-title="' + tip + '">&nbsp;</span></td><td class="destFleet"><figure class="planetIcon planet"></figure>Chivas</td><td class="destCoords"><a>[4:253:8]</a></td>'
  + '<td class="sendMail"><span class="reversal reversal_time" ref="179546"><a class="icon_link recallFleet" data-fleet-id="179546" data-tooltip-title="Zawróć:| 17.11.2026&lt;br&gt;09:36:37"></a></span></td></tr>';
const retRow = '<tr class="eventFleet" id="eventRow-431771" data-mission-type="3" data-return-flight="true" data-arrival-time="' + (ARR + 1200) + '"><td class="countDown"><span class="friendly">17min.</span></td><td class="missionFleet"><img data-tooltip-title="Własna flota | Transport (R)"></td><td class="originFleet">Mysteryland</td><td class="coordsOrigin"><a>[5:125:8]</a></td><td class="detailsFleet"><span>768</span></td><td class="icon_movement"><span class="tooltip" data-tooltip-title="Statki: 768">&nbsp;</span></td><td class="destFleet">Chivas</td><td class="destCoords"><a>[4:253:8]</a></td><td class="sendMail"></td></tr>';
const page = (comp, cp, ev) => { const co = cp === '222' ? '4:253:8' : '5:125:8';
  return '<!doctype html><html><head><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="' + co + '"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?cp=111"><span class="planet-koords">[5:125:8]</span></a></div><div class="smallplanet" id="planet-222"><a class="planetlink" href="?cp=222"><span class="planet-koords">[4:253:8]</span></a><div class="ogl_planetStats" style="width:150px;height:40px">OGL</div></div></div>'
    + '<div id="eventboxContent"><table id="eventContent"><tbody>' + (ev === 'ret' ? retRow : ev ? row : '') + '</tbody></table></div>'
    + (comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\';return false">Dalej</a><a id="sendFleet" href="#" onclick="return false">Wyślij</a>' : '') + '</body></html>'; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); let EV = false;
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111', EV) }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_planet_ids')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[5:125:8]': '111', '[4:253:8]': '222' }));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[5:125:8]': { m: 9e8, c: 9e8, d: 9e8, name: 'Mysteryland' }, '[4:253:8]': { m: 1e6, c: 1e6, d: 1e6, name: 'Chivas' } })); localStorage.setItem('ogc_dt_cap', '50000');
      localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'Cel', preset: 'c_mine', lF: 1, lT: 2, m: 18052722, c: 16037118, d: 8316136, planet: '[4:253:8]', roi: { type: 'mine', id: 2, p: '', to: 2 } }])); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  const base = 'https://s187-hu.ogame.gameforge.com/game/index.php?page=ingame&component=';
  const sum = async () => { await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(900); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(200);
    return p.evaluate(() => ({ txt: ((document.querySelector('.ogc-gp-sum') || {}).textContent || '').replace(/\s+/g, ' '), fill: !!document.querySelector('.ogc-gp-sum .ogc-gp-fill') })); };
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  await p.waitForTimeout(800); const b0 = await p.evaluate(() => { const x = document.querySelector('#planet-222 .ogc-gpb-box'); return x ? { t: x.textContent, col: x.querySelector('.ogc-gpb').style.color, tip: x.querySelector('.ogc-gpb').getAttribute('title') } : null; });
  t(b0 && b0.t === '🎯1' && /255, 159, 90|ff9f5a/.test(b0.col) && /Cel/.test(b0.tip) && !(await p.evaluate(() => !!document.querySelector('#planet-111 .ogc-gpb-box'))), 'znaczek przy planecie Chivas: 🎯1 (pomarańczowy — brak), Mysteryland bez znaczka · ' + JSON.stringify(b0));
  const og = await p.evaluate(() => { const sp = document.getElementById('planet-222'), x = sp.querySelector('.ogc-gpb-box'), a = sp.getBoundingClientRect(), b = x.getBoundingClientRect(); return { cls: document.getElementById('planetList').classList.contains('ogc-gpb-ogl'), right: Math.round(a.right), left: Math.round(b.left), bottom: Math.round(a.bottom - b.bottom) }; });
  t(og.cls && og.left >= og.right && og.bottom >= 0 && og.bottom < 12, 'z OGL: znaczki za prawą krawędzią wiersza (obok księżyca), przy dole · ' + JSON.stringify(og));
  const s0 = await sum(); t(/Dowóz/.test(s0.txt) && s0.fill, 'przed wysyłką: „Dowieź” + „Wyślij surowce” · ' + s0.txt.slice(0, 120));
  const tot = await p.evaluate(() => { const x = document.querySelector('.ogc-gp-sum .ogc-gp-tot'); return x ? x.textContent.replace(/\s+/g, ' ') : ''; });
  t(/✔ starczy na wszystkie cele/.test(tot) && /18,1 mln \/ 901,0 mln/.test(tot) && /8,3 mln \/ 901,0 mln/.test(tot) && (await p.evaluate(() => document.querySelectorAll('.ogc-gp-tot .ogc-gp-tr2').length)) === 3 && (await p.evaluate(() => document.querySelector('.ogc-gp-tot .ogc-gp-tr2 i b').style.width)) === '2%', 'obok Transportu: wszystkie cele — wymagane / posiadane na koncie · ' + tot);
  if (process.env.SHOT) await p.locator('.ogc-gp-sum').screenshot({ path: process.env.SHOT });
  // 1) zaraz po Twoim „Wyślij” (lista zdarzeń jeszcze bez lotu)
  await p.evaluate(() => document.querySelector('.ogc-gp-sum .ogc-gp-fill:not(.ogc-gp-tr)').click()); await p.waitForTimeout(2500);
  await p.evaluate(() => document.getElementById('continueToFleet2').click()); await p.waitForTimeout(1200);
  await p.evaluate(() => document.getElementById('sendFleet').click()); await p.waitForTimeout(200);
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  const s1 = await sum(); t(/surowce w drodze ✈/.test(s1.txt) && !s1.fill && /wysłane przed chwilą/.test(s1.txt), 'zaraz po „Wyślij”: „surowce w drodze ✈”, bez przycisku · ' + s1.txt.slice(0, 200));
  // 2) lot na liście zdarzeń gry (Twój wiersz) — liczony z ładunku, bez podwójnego liczenia zapisu „wysłane”
  EV = true; await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(2500);
  const fl = await p.evaluate(() => (JSON.parse(localStorage.getItem('ogame_live_flights_v35') || '[]')).map(f => f.coordsOnly + ' ' + f.missionType + ' ' + JSON.stringify(f.res)));
  const s2 = await sum(); t(/✈ w drodze: M 17\.052\.722 · K 15\.037\.118 · D 7\.316\.136/.test(s2.txt) && /surowce w drodze ✈/.test(s2.txt) && !s2.fill && /przylot/.test(s2.txt), 'z listy zdarzeń: ładunek z dymka floty, przylot · ' + s2.txt.slice(0, 220) + ' · ' + JSON.stringify(fl));
  // 3) transport doleciał — na liście zdarzeń tylko noga powrotna (do Mysteryland): „w drodze” na Chivas znika (także zapis „wysłane przed chwilą”)
  const keepSent = await p.evaluate(() => localStorage.getItem('ogc_gp_sent'));
  EV = 'ret'; await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(2500);
  await p.evaluate((k) => { localStorage.setItem('ogc_gp_sent', k); }, keepSent);
  const ib3 = await p.evaluate(() => window.__App.GoalPlus.inbound('[4:253:8]'));
  t(!ib3.n, 'po dolocie (tylko powrót na liście): brak „w drodze” na Chivas, zapis „wysłane przed chwilą” pominięty · ' + JSON.stringify(ib3));
  EV = true; await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(2500);
  await p.evaluate(() => window.__App.GoalPlus.decoratePlanetList());
  const b2 = await p.evaluate(() => { const x = document.querySelector('#planet-222 .ogc-gpb-box'); return x ? { t: x.textContent, tip: Array.from(x.querySelectorAll('.ogc-gpb')).map(e => e.getAttribute('title')).join(' | ') } : null; });
  // [v54.962] przy liście planet MT ✈ z ładunkiem pokazuje licznik lotów karty (dymek: misja, skąd, przylot, ładunek); bez listy MT — znaczek Celów jak dotąd
  const fl2 = await p.evaluate(() => { const x = document.querySelector('#planet-222 .ogc-fls .ogc-fl.n'); return x ? { t: x.textContent, tip: x.title } : null; });
  const mtList = await p.evaluate(() => document.body.classList.contains('ogc-pl-mt'));
  t(mtList ? (b2 && b2.t === '🎯1' && fl2 && /1/.test(fl2.t) && /M 17[\s\u00a0.]052[\s\u00a0.]722/.test(fl2.tip) && /\d\d:\d\d/.test(fl2.tip))
    : (b2 && b2.t === '🎯1' && !/Transport w drodze/.test(b2.tip)), 'znaczek po wysyłce: tylko 🎯1 (✈ przy planetach usunięty) · ' + JSON.stringify({ b2, fl2, mtList }));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
