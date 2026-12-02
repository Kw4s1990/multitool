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
  const hdr = (p) => p.evaluate(() => { const pn = document.getElementById('customOgamePanelFull'), h = document.getElementById('ogc-header'), pr = pn.getBoundingClientRect(), hr = h.getBoundingClientRect(), chip = document.getElementById('ogc-sync-chip'), cr = chip.getBoundingClientRect();
    const kids = [...h.children].filter(k => getComputedStyle(k).display !== 'none'), vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 4 && r.height > 4 && r.left >= pr.left - 1 && r.right <= pr.right + 1; };
    const ver = h.querySelector('.ogc-t-ver'), bd = document.getElementById('ogc-env-badge'), tb = h.firstElementChild;
    return { w: Math.round(pr.width), h: hr.height, tops: kids.map(k => Math.round(k.getBoundingClientRect().top)), noWrap: getComputedStyle(h).flexWrap === 'nowrap', inside: kids.every(k => { const r = k.getBoundingClientRect(); return r.left >= pr.left - 1 && r.right <= pr.right + 1; }), scroll: h.scrollWidth <= h.clientWidth + 1, titleScroll: tb.scrollWidth <= tb.clientWidth + 1,
      chipW: cr.width, chipH: cr.height, chipTitle: chip.title, chipAria: chip.getAttribute('aria-label'), ver: vis(ver), verTxt: ver && ver.textContent, badge: vis(bd), badgeTxt: bd && bd.textContent, clock: vis(document.getElementById('ogc-server-time')), name: (h.querySelector('.ogc-t-name') || {}).scrollWidth <= (h.querySelector('.ogc-t-name') || {}).clientWidth + 1 }; });
  const chk = (H, n, badgeTxt) => { t(H.noWrap && H.h < 40 && Math.max(...H.tops) - Math.min(...H.tops) <= 8, n + ': belka w jednym rzędzie (h=' + H.h + ', top ' + H.tops + ')');
    t(H.chipW <= 30 && H.chipH <= 30 && /Synchronizacja/.test(H.chipTitle) && H.chipTitle === H.chipAria, n + ': sync = kropka ' + H.chipW + 'x' + H.chipH + ' z title = aria-label „' + H.chipTitle + '”');
    t(H.inside && H.scroll && H.titleScroll, n + ': nic nie wystaje ani nie jest ucięte (panel ' + H.w + ' px)');
    t(H.ver && H.verTxt === 'v' + version, n + ': wersja widoczna (' + H.verTxt + ')'); t(H.badge && badgeTxt.test(H.badgeTxt), n + ': znaczek widoczny (' + H.badgeTxt + ')'); t(H.clock && H.name, n + ': zegar widoczny, „MultiTool” bez ucięcia'); };
  // pulpit: Full 580 / 440, Mini 440 (domyślnie) / 420
  const cases = [['Full 580', null, '580px'], ['Full 440', null, '440px'], ['Mini 440', '1', null], ['Mini 420', '1', '420px'], ['Mini 340', '1', '340px']];
  const p = await mk({ viewport: { width: 1400, height: 1000 } });
  for (const [n, mini, w] of cases) {
    await p.goto(url); await p.evaluate(([mini, w]) => { if (mini) localStorage.setItem('ogame_panel_mini_view', 'true'); else localStorage.removeItem('ogame_panel_mini_view'); if (w) localStorage.setItem('ogame_panel_width', w); else localStorage.removeItem('ogame_panel_width'); }, [mini, w]);
    await p.reload(); await p.waitForTimeout(4000); const H = await hdr(p); chk(H, n, /PC/); await p.locator('#ogc-header').screenshot({ path: path.join(dir, 'belka-' + n.replace(' ', '-') + '.png') }); }
  // przełączanie Full <-> Mini przyciskiem nie psuje belki
  await p.evaluate(() => { localStorage.removeItem('ogame_panel_mini_view'); localStorage.removeItem('ogame_panel_width'); }); await p.reload(); await p.waitForTimeout(4000);
  await p.evaluate(() => { [...document.querySelectorAll('#ogc-header button')].find(b => /MINI/.test(b.innerText)).click(); }); await p.waitForTimeout(1200); let H = await hdr(p); chk(H, 'po przełączeniu na Mini (' + H.w + ' px)', /PC/);
  await p.evaluate(() => { [...document.querySelectorAll('#ogc-header button')].find(b => /FULL/.test(b.innerText)).click(); }); await p.waitForTimeout(1200); H = await hdr(p); chk(H, 'po powrocie na Full (' + H.w + ' px)', /PC/);
  // telefon (iPhone 12, dotyk) — znaczek „Telefon”
  const ph = await mk({ ...devices['iPhone 12'] }); await ph.goto(url); await ph.evaluate(() => localStorage.setItem('ogame_panel_full_x', '6px')); await ph.reload(); await ph.waitForTimeout(4500); H = await hdr(ph); chk(H, 'telefon', /Telefon/); await ph.locator('#ogc-header').screenshot({ path: path.join(dir, 'belka-telefon.png') });
  await ph.evaluate(() => { localStorage.setItem('ogame_panel_mini_view', 'true'); }); await ph.reload(); await ph.waitForTimeout(4500); H = await hdr(ph); chk(H, 'telefon, Mini', /Telefon/);
  console.log('zrzuty: ' + dir); console.log(bad ? '✖ błędów: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
