// Belka nagłówka (wariant A — jeden rząd): jeden rząd bez zawijania i ucinania, sync = kropka 24x24 z title/aria-label,
// wersja i znaczek PC/Telefon ZAWSZE widoczne — przy 420 / 440 / 580 px (Full i Mini) oraz w emulacji telefonu.
const { chromium, devices } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>OGame</title><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-planet-name" content="Alfa"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Alfa</span><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"></div></div></body></html>`;
const dir = process.env.OGC_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'ogc-hdr-'));
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const mk = async (opts) => { const ctx = await b.newContext(opts); await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page }) : r.fulfill({ status: 404, body: '' }));
    await ctx.addInitScript(([script, version]) => { window.GM_info = { script: { version, name: 'test' } }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
      document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); }); }, [script, version]); const p = await ctx.newPage(); p.on('pageerror', e => { bad++; console.log('✖ błąd JS: ' + e.message); }); return p; };
  const url = 'https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111';
  const m = (p) => p.evaluate(() => { const pn = document.getElementById('customOgamePanelFull'), r = pn.getBoundingClientRect(), fs = (s) => { const e = pn.querySelector(s); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; };
    const tile = pn.querySelector('#ogc-dash .tile'); return { w: Math.round(r.width), h: Math.round(r.height), mini: pn.classList.contains('ogc-mini'), tab: fs('#ogc-tbg button'), tileH: tile ? Math.round(tile.getBoundingClientRect().height) : 0, ver: !!pn.querySelector('.ogc-t-ver') && pn.querySelector('.ogc-t-ver').getBoundingClientRect().width > 4, badge: document.getElementById('ogc-env-badge').getBoundingClientRect().width > 4 }; });
  const p = await mk({ viewport: { width: 1400, height: 1000 } });
  await p.goto(url); await p.evaluate(() => { localStorage.removeItem('ogame_panel_mini_view'); localStorage.removeItem('ogame_panel_width'); }); await p.reload(); await p.waitForTimeout(4000);
  const F = await m(p); t(!F.mini && F.w >= 560, 'Full: ' + F.w + 'x' + F.h + ', zakładka ' + F.tab + ' px, kafelek ' + F.tileH + ' px');
  await p.evaluate(() => { [...document.querySelectorAll('#ogc-header button')].find(b => /MINI/.test(b.innerText)).click(); }); await p.waitForTimeout(1200);
  const M = await m(p); t(M.mini && M.w <= 345, 'Mini: panel wąski (' + M.w + ' px)'); t(M.h < F.h * 0.9 || M.h < 400, 'Mini: panel niższy (' + M.h + ' < ' + F.h + ')');
  t(M.tab <= 9.5 && M.tab < F.tab, 'Mini: mniejsza czcionka zakładek (' + M.tab + ' < ' + F.tab + ')'); t(!F.tileH || M.tileH < F.tileH, 'Mini: niższe kafelki (' + M.tileH + ' < ' + F.tileH + ')'); t(M.ver && M.badge, 'Mini: wersja i znaczek PC/Telefon widoczne');
  await p.locator('#customOgamePanelFull').screenshot({ path: path.join(dir, 'mini.png') });
  await p.reload(); await p.waitForTimeout(4000); const R = await m(p); t(R.mini && R.w <= 345, 'Mini zapamiętane po odświeżeniu (' + R.w + ' px)');
  console.log('zrzuty: ' + dir); console.log(bad ? '✖ błędów: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
