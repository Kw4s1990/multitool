// Test wtyczki w Chromium: node extension/tools/build-ext.js --test && node extension/tests/ext-chrome.js
// Ładuje dist-ext/chrome-test (jak chrome + host 127.0.0.1) przez launchPersistentContext. HEADED=1 → okno widoczne.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const EXT = path.resolve(__dirname, '..', 'dist-ext', 'chrome-test');
if (!fs.existsSync(path.join(EXT, 'manifest.json'))) { console.error('✖ brak dist-ext/chrome-test — uruchom: node extension/tools/build-ext.js --test'); process.exit(1); }
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const page = (comp, cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="${comp}"><div id="left"><ul id="menuTable">${['overview', 'resources', 'research', 'shipyard', 'fleetdispatch', 'galaxy', 'empire'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>${comp}</h2></div></div></body></html>`;
let bad = 0; const ok = (c, m, extra = '') => { if (!c) bad++; console.log(`${c ? '✔' : '✖'} ${m}${extra ? ' · ' + extra : ''}`); };

(async () => {
  const srv = http.createServer((req, res) => { res.setHeader('X-Test', 'tak'); if (req.url === '/slow') return setTimeout(() => res.end('późno'), 3000); let b = ''; req.on('data', d => b += d); req.on('end', () => res.end(JSON.stringify({ m: req.method, body: b, url: req.url }))); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-ext-'));
  const ctx = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: !process.env.HEADED, viewport: { width: 1400, height: 1000 }, args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`] });
  await ctx.route('https://*.ogame.gameforge.com/**', r => { const u = new URL(r.request().url()); if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); return r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }); });
  // szpieg bezpieczeństwa wstrzyknięty PRZED skryptami strony: loguje zdarzenia, message, dispatchEvent i postMessage
  await ctx.addInitScript(() => {
    const log = window.__spy = []; const ser = (x) => { try { return JSON.stringify(x, (k, v) => (v instanceof MessagePort ? '[port]' : v instanceof Event ? { type: v.type, detail: v.detail, data: v.data } : v)); } catch (e) { return String(x); } };
    const rec = (src, e) => log.push(src + ':' + e.type + ':' + ser(e.detail) + ':' + ser(e.data));
    for (const t of [document, window]) for (const n of ['message', 'mt:hello', 'mt:data', 'mt:set', 'mt:xhr', 'mt:xhr-res', 'mt:core']) for (const cap of [true, false]) t.addEventListener(n, (e) => rec('pre-' + (t === window ? 'win' : 'doc'), e), cap);
    const d0 = EventTarget.prototype.dispatchEvent; EventTarget.prototype.dispatchEvent = function (e) { log.push('dispatch:' + ser(e)); return d0.call(this, e); };
    const p0 = window.postMessage; window.postMessage = function () { log.push('postMessage:' + ser(Array.from(arguments))); return p0.apply(this, arguments); };
    window.__spyAfter = []; // wypełniany przez test po załadowaniu
  });
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker', { timeout: 15000 }).catch(() => null);
  ok(!!sw, 'service worker wtyczki załadowany'); if (!sw) { await ctx.close(); srv.close(); process.exit(1); }
  const mf = await sw.evaluate(() => chrome.runtime.getManifest()); ok(/^\d+\.\d+/.test(mf.version), 'manifest w SW', 'wersja ' + mf.version);

  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fetchAccountInfo Error: HTTP 404/.test(m.text())) errs.push(m.text()); });
  const URL1 = 'https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111';
  await p.goto(URL1); await p.waitForSelector('#customOgamePanelFull', { timeout: 20000 }).catch(() => {});
  ok(await p.evaluate(() => !!document.getElementById('customOgamePanelFull')), 'panel #customOgamePanelFull się pojawia');
  const ext = await p.evaluate(() => window.__MT_EXT__ && { v: window.__MT_EXT__.version, b: window.__MT_EXT__.browser }); ok(!!ext, 'window.__MT_EXT__', JSON.stringify(ext));
  ok(await p.evaluate(() => typeof window.OGC_App !== 'undefined'), 'OGC_App widoczne na stronie');

  ok(await p.evaluate(() => !!window.__MT_TEST__), 'hak testowy GM_* dostępny (tylko w chrome-test)');
  // szpieg „PO”: podpięty po załadowaniu panelu
  await p.evaluate(() => { const L = window.__spyAfter; const ser = (x) => { try { return JSON.stringify(x); } catch (e) { return String(x); } }; for (const t of [document, window]) for (const n of ['message', 'mt:hello', 'mt:data', 'mt:set', 'mt:xhr', 'mt:xhr-res', 'mt:core']) t.addEventListener(n, (e) => L.push('post:' + e.type + ':' + ser(e.detail) + ':' + ser(e.data)), true); });
  const SECRET = 'SEKRET-123';
  await p.evaluate((S) => { window.__MT_TEST__.GM_setValue('testKey', { a: 1, b: 'zażółć' }); window.__MT_TEST__.GM_setValue('ogc_sync_acct', { aid: 7, wt: 'x', key: S }); }, SECRET);
  await p.waitForTimeout(900);
  const st = await sw.evaluate(() => chrome.storage.local.get('gm')); ok(st.gm && st.gm.testKey && st.gm.testKey.b === 'zażółć' && st.gm.ogc_sync_acct.key === SECRET, 'GM_setValue → chrome.storage.local (kontrola pozytywna: sekret w storage)', JSON.stringify(st.gm && st.gm.testKey));
  await p.reload(); await p.waitForSelector('#customOgamePanelFull', { timeout: 20000 }).catch(() => {});
  const back = await p.evaluate(() => window.__MT_TEST__ && window.__MT_TEST__.GM_getValue('testKey')); ok(back && back.a === 1, 'wartość wraca do GM_getValue po przeładowaniu', JSON.stringify(back));
  ok(await p.evaluate(() => !!document.getElementById('customOgamePanelFull')), 'panel po przeładowaniu');
  const sec2 = await p.evaluate(() => window.__MT_TEST__.GM_getValue('ogc_sync_acct')); ok(sec2 && sec2.key === SECRET, 'sekret odczytywalny przez GM_getValue po przeładowaniu');
  await p.evaluate(() => window.__MT_TEST__.GM_deleteValue('testKey')); await p.waitForTimeout(900);
  ok(!((await sw.evaluate(() => chrome.storage.local.get('gm'))).gm || {}).testKey, 'GM_deleteValue usuwa z storage');

  // xhr przez prawdziwe GM_xmlhttpRequest (strona → port → loader → SW → fetch)
  const xhr = (opts) => p.evaluate((opts) => new Promise(res => { window.__MT_TEST__.GM_xmlhttpRequest(Object.assign({}, opts, { onload: r => res({ status: r.status, text: r.responseText, hdr: r.responseHeaders }), onerror: r => res({ error: r.error }), ontimeout: () => res({ timeout: true }) })); }), opts);
  const r1 = await xhr({ method: 'POST', url: base + '/echo', data: 'dane ' + SECRET, headers: { 'Content-Type': 'text/plain' }, timeout: 5000 });
  ok(r1.status === 200 && JSON.parse(r1.text).body === 'dane ' + SECRET && /x-test: tak/i.test(r1.hdr), 'xhr POST przez service worker', r1.text || r1.error);
  const r2 = await xhr({ method: 'GET', url: base + '/slow', timeout: 500 }); ok(r2.timeout === true, 'xhr timeout');
  const r3 = await xhr({ method: 'GET', url: 'https://example.com/', timeout: 3000 }); ok(r3.error && /niedozwolony/.test(r3.error), 'xhr: host spoza whitelisty odrzucony', r3.error);
  const r4 = await xhr({ method: 'GET', url: 'http://localhost:1/', timeout: 3000 }); ok(r4.error && /niedozwolony/.test(r4.error), 'xhr: localhost (poza whitelistą) odrzucony');
  await p.evaluate((S) => window.__MT_TEST__.GM_setValue('ogc_sync_acct', { aid: 7, key: S, v: 2 }), SECRET); await p.waitForTimeout(500);

  // TEST BEZPIECZEŃSTWA: sekret nie może wystąpić w niczym, co widzi kod strony
  const pre = await p.evaluate(() => window.__spy), post = await p.evaluate(() => window.__spyAfter);
  ok(pre.some(x => /mt:hello|__mt/.test(x)), 'kontrola: szpieg „PRZED” widzi publiczny handshake', pre.filter(x => /mt|__mt/.test(x)).slice(0, 2).join(' | ').slice(0, 160));
  ok(!pre.some(x => x.includes(SECRET)) && !post.some(x => x.includes(SECRET)), 'SEKRET-123 nie występuje w zdarzeniach/message/dispatchEvent/postMessage (przed i po)', 'przed: ' + pre.length + ', po: ' + post.length + ' wpisów');
  ok(!pre.some(x => /mt:(data|set|xhr|xhr-res|core)/.test(x)), 'brak publicznych zdarzeń mt:data/set/xhr/core');
  const leakWin = await p.evaluate((S) => { const hits = []; for (const k of Object.getOwnPropertyNames(window)) { try { const v = window[k]; if (typeof v !== 'function' && JSON.stringify(v) && JSON.stringify(v).includes(S)) hits.push(k); } catch (e) {} } try { if (localStorage.getItem('ogc_sync_acct') || JSON.stringify(Object.entries(localStorage)).includes(S)) hits.push('localStorage'); } catch (e) {} return hits; }, SECRET);
  ok(!leakWin.length, 'sekretu nie ma w window.* ani localStorage strony', JSON.stringify(leakWin));

  // czcionki z paczki ładują się lokalnie (klasa mt-fonts + @font-face z chrome-extension://)
  ok(await p.evaluate(() => document.documentElement.classList.contains('mt-fonts')), 'klasa mt-fonts na <html>');
  const fontOk = await p.evaluate(async () => { await Promise.all(['MT Orbitron', 'MT JetBrains Mono', 'MT Rajdhani'].map(f => document.fonts.load('500 14px "' + f + '"', 'Ekspedycje zażółć'))); return ['MT Orbitron', 'MT JetBrains Mono', 'MT Rajdhani'].map(f => document.fonts.check('500 14px "' + f + '"', 'Ekspedycje')); });
  ok(fontOk.every(Boolean), 'własne czcionki załadowane z paczki', JSON.stringify(fontOk));
  ok(await p.evaluate(() => !!document.querySelector('#ogc-dash .tile .h svg.ic')), 'kafelki pulpitu mają własne ikony SVG');
  // migawka → odznaka na ikonie + panel boczny
  const real = await sw.evaluate(async () => { const s = (chrome.storage.session || chrome.storage.local); return (await s.get('snap')).snap; });
  ok(real && real.snap && real.snap.tiles && real.snap.tiles.floty && real.snap.ver, 'skrypt sam publikuje migawkę (App.Ext) do tła', JSON.stringify(real && real.snap && Object.keys(real.snap.tiles)));
  const badge = async () => ({ t: await sw.evaluate(() => chrome.action.getBadgeText({})), c: await sw.evaluate(() => chrome.action.getBadgeBackgroundColor({})) });
  await p.evaluate(() => window.__MT_TEST__.GM_setValue('__mt_snapshot', { t: Date.now(), ver: '1', planet: 'Alfa', tiles: { ekspe: { v: '+1 mln MSU', s: 'dziś · 2 wyniki', w: '', in: null }, floty: { v: '5:00', s: '3 w locie', w: '', in: 300 } }, hostile: { n: 2, in: 120, s: '[2:3:4]' }, slots: { e: [10, 12], f: [3, 38] } }));
  await p.waitForTimeout(700); let bd = await badge(); ok(bd.t === '!' && bd.c[0] > 200, 'odznaka: czerwony „!” przy wrogiej flocie', JSON.stringify(bd));
  const side = await ctx.newPage(); await side.goto(`chrome-extension://${new URL(sw.url()).host}/sidepanel/sidepanel.html`); await side.waitForTimeout(900);
  const sp = await side.evaluate(() => ({ alert: !document.getElementById('alert').hidden && /Wroga flota \(2\)/.test(document.getElementById('alert').textContent), tiles: document.querySelectorAll('.tile').length, svg: document.querySelectorAll('.tile .h svg').length, st: document.getElementById('status').textContent, f: document.fonts.check('500 12px "MT Orbitron"') }));
  ok(sp.alert && sp.tiles === 2 && sp.svg === 2 && /Na żywo/.test(sp.st), 'panel boczny: alert, kafelki z ikonami, „Na żywo”', JSON.stringify(sp));
  await p.evaluate(() => window.__MT_TEST__.GM_setValue('__mt_snapshot', { t: Date.now(), ver: '1', planet: 'Alfa', tiles: {}, hostile: null, slots: { e: [9, 12], f: [3, 38] } }));
  await p.waitForTimeout(700); bd = await badge(); ok(bd.t === '3', 'odznaka: liczba wolnych slotów ekspedycji', JSON.stringify(bd));
  ok(!(((await sw.evaluate(() => chrome.storage.local.get('gm'))).gm) || {}).__mt_snapshot, 'migawka nie trafia do magazynu GM');
  ok(await side.evaluate(() => document.getElementById('alert').hidden), 'panel boczny: alert znika po ustaniu zagrożenia'); await side.close();

  // popup
  const popup = await ctx.newPage(); await popup.goto(`chrome-extension://${new URL(sw.url()).host}/popup/popup.html`); await popup.waitForTimeout(500);
  ok(/wersja \d/.test(await popup.textContent('#ver')) && /Nie na stronie gry|Aktywna/.test(await popup.textContent('#state')), 'popup renderuje wersję i stan', await popup.textContent('#state')); await popup.close();

  ok(!errs.length, 'brak błędów konsoli/JS', JSON.stringify(errs.slice(0, 3)));
  await ctx.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad ? `✖ problemów: ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
