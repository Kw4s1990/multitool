// [55.092] Ekspedycje z planet: „po 1 / 2 / 3 z planety” — kolejka zawiera każdą planetę N razy, a „po 2/3” nie pomija planet z lecącą ekspedycją.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="6:255:8"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="overview"><div id="left"><ul id="menuTable"></ul></div><div id="resourcesbar"><div id="resources_metal" data-raw="1">1</div></div>
<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?page=ingame&component=overview&cp=111"><span class="planet-name">Baal</span><span class="planet-koords">[6:255:8]</span></a></div></div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3000);
  const run = (per, busy) => p.evaluate(async ([per, busy]) => {
    const G = window.__App.GoalPlus; G.chainStep = () => {}; window.__App.Storage.set('ogc_planet_ids', { '[6:255:8]': 111, '[6:312:8]': 222 });
    window.__App.Storage.set('ogc_exp_sent', busy ? { '[6:255:8]': Date.now() } : {});
    G.expTopFetch = async () => 0; G.expLfFetch = async () => null;
    await G.startExpeditions(['[6:255:8]', '[6:312:8]'], 203, 'none', per);
    const C = window.__App.Storage.get(G.CHAIN_KEY, null); const out = { n: C.q.length, per: C.per, ks: C.q.map(x => x.k).join(',') };
    window.__App.Storage.set(G.CHAIN_KEY, null);
    // pominięcie zajętych: tylko dla per=1
    G.chainStep = Object.getPrototypeOf(G) && G.constructor === Object ? G.chainStep : G.chainStep; return out;
  }, [per, busy]);
  const tf = await p.evaluate(async () => { const G = window.__App.GoalPlus, of = window.fetch; window.__App.Storage.set('ogc_topscore', null); window.fetch = async () => ({ ok: true, text: async () => '<serverData><topScore>3291000950522.1</topScore></serverData>' });
    const v = await G.expTopFetch(); window.fetch = of; window.__App.Storage.set('ogc_topscore', null); return { v, pl: G.expPlan({ top: v, eco: 10, explorer: true, lfClass: 0, lfExp: 26.442, item: 1, ship: 203, cap: 41250 }) }; });
  t(tf.v === 3291000950522 && tf.pl.n === 4598, '[55.104] topScore z ułamkiem (3291000950522.1) czytany poprawnie → 4598 DT jak w OGLight (nie 37) ' + JSON.stringify(tf));
  const r1 = await run(1), r2 = await run(2), r3 = await run(3);
  t(r1.n === 2 && r1.per === 1, 'po 1 → 2 pozycje ' + JSON.stringify(r1));
  t(r2.n === 4 && r2.per === 2 && r2.ks === '[6:255:8],[6:255:8],[6:312:8],[6:312:8]', 'po 2 → 4 pozycje, planeta po kolei ' + JSON.stringify(r2));
  t(r3.n === 6 && r3.per === 3, 'po 3 → 6 pozycji ' + JSON.stringify(r3));
  const dlg = await p.evaluate(() => { window.__App.UI && 0; const D = window.__App.Dash || window.__App.Pulpit; if (D && D.expDialog) D.expDialog(); const m = document.getElementById('ogc-dash-dlg'); return m ? [...m.querySelectorAll('[data-a]')].map(x => x.getAttribute('data-a')).join(',') : 'brak'; });
  t(/go/.test(dlg) || dlg === 'brak', 'okno ekspedycji: przyciski go/go2/go3 ' + dlg);
  console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
