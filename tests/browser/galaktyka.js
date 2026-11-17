// v54.895: Galaktyka plus — 👁 szpiegowane, PZ w kolumnie i poz. 16, nieaktywni, ☆ przypinanie; dodatki OGL w PZ ukryte.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const row = (pos, o) => '<div class="galaxyRow ctContentRow" id="galaxyRow' + pos + '"><div class="galaxyCell cellPosition">' + pos + '</div>'
  + '<div class="galaxyCell cellPlanet">' + (o.planet ? '<a><div class="microplanet" data-planet-id="1">' + (o.act === '*' ? '<div class="activity minute15"></div>' : o.act ? '<div class="activity showMinutes">' + o.act + '</div>' : '') + '</div></a>' : '') + '</div><div class="galaxyCell cellPlanetName"><span>' + (o.pname || '') + '</span></div>'
  + '<div class="galaxyCell cellMoon">' + (o.moon ? '<a><div class="micromoon"></div></a>' : '') + '</div>'
  + '<div class="galaxyCell cellDebris">' + (o.df ? '<a><div class="microdebris"><div id="debris' + pos + '" style="display:none" class="htmlTooltip galaxyTooltip"><ul class="ListLinks"><li class="debris-content">Metal: ' + o.df[0] + '</li><li class="debris-content">Kryształ: ' + o.df[1] + '</li><li class="debris-content">Deuter: ' + o.df[2] + '</li><li class="debris-recyclers">Potrzebne recyklery: ' + o.df[3] + '</li></ul></div><div class="ogl_addedElement">OGLDF</div></div></a>' : '') + '</div>'
  + '<div class="galaxyCell cellPlayerName">' + (o.player ? '<span class="playerName tooltipRel status_abbr_' + o.st + '" rel="player' + o.pid + '">' + o.player + '<div id="player' + o.pid + '" style="display:none" class="htmlTooltip">x</div></span>' : '') + '</div><div class="galaxyCell cellAction"></div></div>';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117;color:#ccc"><div id="inhalt"><input id="galaxy_input" value="4"><input id="system_input" value="309"><div id="galaxyContent"><div class="galaxyTable">'
  + row(3, { planet: 1, act: '*', pname: 'Kolonia', df: ['0', '6.000', '0', 1], player: 'Quini95', st: 'honorableTarget', pid: 107165 })
  + row(8, { planet: 1, act: '23', pname: 'JORVAX', moon: 1, df: ['1.200.000', '300.000', '0', 75], player: 'Andbuk', st: 'longinactive', pid: 100139 })
  + row(10, { planet: 1, pname: 'Rudkowa', moon: 1, player: 'Quini95', st: 'honorableTarget', pid: 107165 })
  + '<div class="expeditionDebrisSlotBoxRow"><div class="expeditionDebrisSlotBox" id="galaxyRow16"><div id="expeditionDebrisSlotDebrisContainer"><div id="expeditionDebris"><div id="debris16" style="display:none" class="htmlTooltip galaxyTooltip"><ul class="ListLinks"><li class="debris-content">Metal: 95.700</li><li class="debris-content">Kryształ: 42.100</li><li class="debris-content">Deuter: 2.400</li><li class="debris-recyclers">Potrzebne Pioniery: 9</li></ul></div></div></div><div class="ogl_expeditionRow">OGL16</div></div></div>'
  + '</div></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 760, height: 360 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() !== 'document' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'text/html', body: html }));
  await ctx.addInitScript((script) => { const n = Date.now(); localStorage.setItem('ogc_spy_seen', JSON.stringify({ '4:309:3': n - 5 * 60000, '4:309:10m': n - 2 * 3600000, '4:309:8': n - 3 * 86400000 }));
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s263-pl.ogame.gameforge.com/game/index.php?page=ingame&component=galaxy&galaxy=4&system=309'); await p.waitForTimeout(1800);
  t(await p.evaluate(() => !document.querySelector('.ogc-gx')), 'domyślnie wyłączone');
  await p.evaluate(() => { localStorage.setItem('ogc_gal_mt', 'true'); window.__App.GalaxyPlus.apply(); });
  const a = await p.evaluate(() => { const R = n => document.getElementById('galaxyRow' + n), tx = (n, s) => { const e = R(n).querySelector(s); return e ? e.textContent : ''; };
    return { spy3: tx(3, '.cellPlanet .ogc-gx-spy'), spy10m: tx(10, '.cellMoon .ogc-gx-spy'), spy8: tx(8, '.ogc-gx-spy'), df3: tx(3, '.ogc-gx-df'), df8: tx(8, '.ogc-gx-df'), big8: !!R(8).querySelector('.ogc-gx-df.big'),
      inact8: R(8).classList.contains('ogc-gx-inact'), inact3: R(3).classList.contains('ogc-gx-inact'), d16: (document.querySelector('.ogc-gx-d16') || {}).textContent,
      oglDf: getComputedStyle(document.querySelector('.cellDebris .ogl_addedElement')).display, ogl16: getComputedStyle(document.querySelector('.ogl_expeditionRow')).display }; });
  t(/👁5m/.test(a.spy3) && /👁2g/.test(a.spy10m) && a.spy8 === '', '👁 planeta 5m, księżyc 2g, starsze niż 24 g bez znaczka · ' + [a.spy3, a.spy10m, a.spy8].join('|'));
  t(a.df3 === '6.0k' && a.df8 === '1.50M' && a.big8, 'PZ: 6.0k, 1.50M (żółte ≥1M)');
  t(a.inact8 && !a.inact3, 'nieaktywny (I) przyciemniony');
  t(/95\.7k/.test(a.d16) && /42\.1k/.test(a.d16) && /Pioniery: 9/.test(a.d16), 'poz. 16: ' + a.d16);
  t(a.oglDf === 'none' && a.ogl16 === 'none', 'dodatki OGL w PZ i poz. 16 ukryte');
  const act = await p.evaluate(() => ({ a3: (document.querySelector('#galaxyRow3 .ogc-gx-act') || {}).textContent, a8: (document.querySelector('#galaxyRow8 .ogc-gx-act') || {}).textContent, a10: (document.querySelector('#galaxyRow10 .ogc-gx-act') || {}).textContent,
    log: JSON.parse(localStorage.getItem('ogc_activity_log') || '{}') }));
  t(act.a3 === '⏱0m' && act.a8 === '⏱23m' && act.a10 === '⏱0m' && act.log['100139'] && act.log['100139'].obs.length === 1 && act.log['107165'].obs.length === 2, 'historia aktywności: * → 0m (też na innej planecie gracza), 23 → 23m, zapis odczytów · ' + [act.a3, act.a8, act.a10].join(' '));
  await p.evaluate(() => document.querySelector('#galaxyRow3 .ogc-gx-star').click()); await p.waitForTimeout(100);
  const pin = await p.evaluate(() => ({ p: JSON.parse(localStorage.getItem('ogc_pinned_players') || '{}'), r3: document.getElementById('galaxyRow3').classList.contains('ogc-gx-pin'), r10: document.getElementById('galaxyRow10').classList.contains('ogc-gx-pin'), r8: document.getElementById('galaxyRow8').classList.contains('ogc-gx-pin'), star: document.querySelector('#galaxyRow10 .ogc-gx-star').textContent }));
  t(pin.p['107165'] && pin.p['107165'].name === 'Quini95' && pin.r3 && pin.r10 && !pin.r8 && pin.star === '★', '☆ przypięcie gracza: wszystkie jego planety podświetlone ★');
  if (shot) { const el = await p.$('#galaxyContent'); await el.screenshot({ path: shot }); }
  await p.evaluate(() => { const t = document.querySelector('.galaxyTable'); t.insertAdjacentHTML('beforeend', '<div class="galaxyRow ctContentRow" id="galaxyRow12"><div class="galaxyCell cellPosition">12</div><div class="galaxyCell cellDebris"></div></div>'); }); await p.waitForTimeout(600);
  const again = await p.evaluate(() => document.querySelectorAll('#galaxyRow3 .ogc-gx-df').length);
  t(again === 1, 'po zmianie treści (AJAX) bez dubli · ' + again);
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
