// v55.009: braki do „Wyślij braki” liczone ze stanu TERAZ (zapis + produkcja od zapisu), nie z ostatniego zapisu.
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
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('overview', '111', false) }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1');
      localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[5:125:8]': '111', '[4:253:8]': '222' }));
      const h10 = Date.now() - 10 * 3600 * 1000;
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[5:125:8]': { m: 9e8, c: 9e8, d: 9e8, name: 'Mysteryland', ts: Date.now() }, '[4:253:8]': { m: 1e6, c: 1e6, d: 1e6, name: 'Chivas', prodM: 1e6, prodC: 0, prodD: 0, ts: h10 } }));
      localStorage.setItem('ogc_dt_cap', '50000');
      localStorage.setItem('ogc_goals', JSON.stringify([{ name: 'Cel', preset: 'c_mine', lF: 1, lT: 2, m: 18052722, c: 16037118, d: 8316136, planet: '[4:253:8]', roi: { type: 'mine', id: 2, p: '', to: 2 } }])); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s187-hu.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const S = window.__App.GoalPlus.summary(); const g = S.find(x => x.p === '[4:253:8]'); return g ? { miss: g.miss, have: g.have } : null; });
  // cel potrzebuje M 18 052 722; na Chivas: zapis 1 000 000 + 10 h × 1 000 000 = 11 000 000 → braki 7 052 722
  t(r && Math.abs(r.have.m - 11000000) < 5000 && Math.abs(r.miss.m - (18052722 - 11000000)) < 5000, 'braki z zapasem teraz (zapis + 10 h produkcji): M ' + (r && r.miss.m) + ', zapas ' + (r && r.have.m));
  t(!errs.length, 'bez błędów · ' + errs.slice(0, 2).join(' | '));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
