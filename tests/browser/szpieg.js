// v54.895: tabela raportów szpiegowskich MT — dane z rawMessageData, MT/DT z dymka gry, sortowanie, suma, ukrycie tabeli OGL, zapis ogc_spy_seen.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const shot = process.argv[3] || '';
const now = Math.floor(Date.now() / 1000);
const msg = (id, co, name, st, res, m, c, d, fleet, def, age, type, mt, dt) => '<div class="msg msgWithFilter" data-msg-id="' + id + '"><div class="rawMessageData" data-raw-playername="' + name + '" data-raw-coordinates="' + co + '" data-raw-timestamp="' + (now - age) + '" data-raw-activity="-1" data-raw-resources="' + res + '" data-raw-loot="75" data-raw-metal="' + m + '" data-raw-crystal="' + c + '" data-raw-deuterium="' + d + '" data-raw-fleetvalue="' + fleet + '" data-raw-defensevalue="' + def + '" data-raw-playerstatus="' + st.replace(/"/g, '&quot;') + '" data-raw-targetplanettype="' + type + '" data-raw-counterespionagechance="0"></div>'
  + '<div class="messageContentWrapper"><div class="resourcesTotal" data-tooltip-title="' + (mt ? ('Łup<br/><a href=&quot;x&amp;am202=' + mt + '&quot;>M</a><a href=&quot;x&amp;am203=' + dt + '&quot;>D</a>') : '') + '">Surowce</div></div></div>';
const html = '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117;color:#ccc"><div id="messagescomponent"><div class="ogl_spytable">OGL</div><div id="messages"><div class="messagesHolder">'
  + msg(1, '4:309:6', 'Quini95', '["honorableTarget"]', 12242046, 9763463, 1157833, 1320750, 1960000, 120000, 38, 1, 1113, 223)
  + msg(2, '4:310:10', 'monakol', '["longinactive"]', 2322549, 1567406, 546991, 208152, 0, 0, 196, 1, 212, 43)
  + msg(3, '4:309:3', 'Quini95', '["honorableTarget"]', 16594089, 13304541, 1692014, 1597534, 16847500, 1140000, 39, 3, 0, 0)
  + '<div class="msg" data-msg-id="9"><div class="rawMessageData" data-raw-expeditionresult="res"></div></div>'
  + '</div></div></div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 900, height: 500 }, deviceScaleFactor: shot ? 2 : 1 });
  await ctx.route('**/*', r => r.request().resourceType() !== 'document' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'text/html', body: html }));
  await ctx.addInitScript((script) => { localStorage.setItem('ogc_dt_cap', '41250'); window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s263-pl.ogame.gameforge.com/game/index.php?page=ingame&component=messages&tab=20'); await p.waitForTimeout(1800);
  t(await p.evaluate(() => !document.getElementById('ogc-spy')), 'domyślnie wyłączone');
  await p.evaluate(() => { localStorage.setItem('ogc_spy_mt', 'true'); window.__App.SpyTable.render(); });
  const a = await p.evaluate(() => { const rows = Array.from(document.querySelectorAll('#ogc-spy tr')).slice(1).map(r => Array.from(r.children).map(td => td.textContent.trim()));
    return { rows: rows, ogl: getComputedStyle(document.querySelector('.ogl_spytable')).display, links: Array.from(document.querySelectorAll('#ogc-spy a')).map(x => x.getAttribute('href')), seen: JSON.parse(localStorage.getItem('ogc_spy_seen') || '{}') }; });
  t(a.rows.length === 4 && a.rows[0][3].indexOf('4:309:3') === 0 && /🌙/.test(a.rows[0][3]) && a.rows[0][5] === '12.45M' && a.rows[1][5] === '9.18M' && a.rows[2][5] === '1.74M', 'wiersze wg łupu malejąco: 12.45M (księżyc 🌙), 9.18M, 1.74M · ' + a.rows.map(r => r[3] + ' ' + r[5]).join(' | '));
  t(a.rows[1][6] === '1113 / 223' && a.rows[2][6] === '212 / 43' && a.rows[0][6] === '1509 / 302', 'MT / DT: z dymka gry (1113/223, 212/43), bez dymka z ładowności (1509/302) · ' + a.rows.map(r => r[6]).join(', '));
  t(/ph/.test(a.rows[1][4]) && /I/.test(a.rows[2][4]), 'status gracza: ph, I');
  t(/23\.37M/.test(a.rows[3].join(' ')), 'suma łupu 23.37M · ' + a.rows[3].join(' '));
  t(a.ogl === 'none', 'tabela OGLight ukryta');
  t(a.links.some(h => /galaxy=4&system=309&position=6&type=1&mission=1&am202=1113$/.test(h)) && a.links.some(h => /position=3&type=3&mission=1$/.test(h)), 'linki gry do Floty (am202, księżyc type=3)');
  t(a.seen['4:309:3m'] > 0 && a.seen['4:309:6'] > 0, 'zapis ogc_spy_seen (planeta / księżyc)');
  await p.evaluate(() => { const h = Array.from(document.querySelectorAll('#ogc-spy th')).find(x => /flota/.test(x.textContent)); h.click(); });
  const s = await p.evaluate(() => Array.from(document.querySelectorAll('#ogc-spy tr')).slice(1, 4).map(r => r.children[7].textContent));
  t(s.join(',') === '16.85M,1.96M,0', 'sortowanie po flocie ' + s.join(','));
  if (shot) { const el = await p.$('#ogc-spy'); await el.screenshot({ path: shot }); }
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
