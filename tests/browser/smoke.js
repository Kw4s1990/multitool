// Test dymny: skrypt na udawanych stronach gry — panel się buduje, brak błędów JavaScript i błędów zgłaszanych przez logger skryptu ([OGMonitor]).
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
  const net = [];      // „100% pasywny”: zapytania skryptu do serwera gry (poza wczytaniem strony) — zapis do raportu, POST = błąd
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().resourceType() !== 'document' && /ogame\.gameforge\.com$/.test(u.hostname) && !/\.(js|css|png|jpg|gif|svg|woff2?)$/.test(u.pathname)) net.push(`${r.request().method()} ${u.pathname}${u.search.replace(/token=[^&]*/g, 'token=…').slice(0, 90)}`); if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); return r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }); });
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    try { localStorage.setItem('ogc_login_refresh_off', 'true'); } catch (e) {}   // [55.151] ten test sprawdza start PASYWNY; auto-odświeżenie Imperium po wejściu ma własny test
    window.__ogcErr = []; const ce = console.error.bind(console); console.error = (...a) => { if (String(a[0]).includes('[OGMonitor]')) window.__ogcErr.push(a.map(x => String((x && x.message) || x)).join(' ').slice(0, 200)); ce(...a); };
    document.addEventListener('DOMContentLoaded', () => { try { new Function(script)(); } catch (e) { window.__ogcErr.push('START: ' + e.message); } });
  }, [script, version]);
  let bad = 0;
  for (const comp of ['overview', 'fleetdispatch', 'galaxy', 'empire', 'resources']) {
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=${comp}&cp=111`); await p.waitForTimeout(5000);
    const r = await p.evaluate(() => ({ panel: !!document.getElementById('customOgamePanelFull'), ogc: document.querySelectorAll('[id^="ogc-"]').length, log: window.__ogcErr || [] }));
    const ok = r.panel && !errs.length && !r.log.length; if (!ok) bad++;
    console.log(`${ok ? '✔' : '✖'} ${comp}: panel ${r.panel ? 'jest' : 'BRAK'} · elementów ogc-*: ${r.ogc} · błędy JS: ${JSON.stringify(errs.slice(0, 2))} · logger: ${JSON.stringify(r.log.slice(0, 2))}`);
    await p.close();
  }
  const posts = net.filter(x => /^POST/.test(x));
  console.log(`zapytania do serwera gry poza wczytaniem strony: ${net.length}${net.length ? ' → ' + [...new Set(net)].slice(0, 8).join(' | ') : ''}`);
  if (posts.length) { bad++; console.log('✖ skrypt „pasywny” wysłał POST do gry:', posts.slice(0, 3).join(' | ')); }
  console.log(bad ? `✖ problemów: ${bad}` : 'OK: wszystkie strony bez błędów'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
