// v54.894: skróty klawiszowe — ← → planety (ta sama strona), ↑ ↓ księżyc, wyłączone domyślnie, nie w polach tekstowych.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const sp = (id, co, moon) => '<div class="smallplanet" id="planet-' + id + '"><a class="planetlink" href="?cp=' + id + '"><span class="planet-name">P' + id + '</span><span class="planet-koords">[' + co + ']</span></a>' + (moon ? '<a class="moonlink" href="index.php?page=ingame&component=overview&cp=' + moon + '">m</a>' : '') + '</div>';
const page = (cp, moon) => '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="' + (moon ? 'moon' : 'planet') + '"></head><body><input id="txt"><div id="planetList">' + sp(111, '1:100:5', 112) + sp(222, '1:200:7', 0) + sp(333, '2:50:8', 334) + '</div></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const urls = [];
  await ctx.route('**/*', r => { if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); const u = r.request().url(); urls.push(u); const cp = (/cp=(\d+)/.exec(u) || [])[1] || '111';
    return r.fulfill({ contentType: 'text/html', body: page(cp, cp === '112' || cp === '334') }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  const go = async (k) => { urls.length = 0; await p.keyboard.press(k); await p.waitForTimeout(1500); return urls.map(u => (/component=(\w+)/.exec(u) || [])[1] + ':' + (/cp=(\d+)/.exec(u) || [])[1]).join(','); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=supplies&cp=111'); await p.waitForTimeout(1500);
  t((await go('ArrowRight')) === '', 'domyślnie wyłączone');
  await p.evaluate(() => localStorage.setItem('ogc_keys_on', 'true'));
  t((await go('ArrowRight')) === 'supplies:222', '→ następna planeta, ta sama strona (Surowce)');
  t((await go('ArrowLeft')) === 'supplies:111', '← poprzednia');
  t((await go('ArrowLeft')) === 'supplies:333', '← z pierwszej → ostatnia (w kółko)');
  t((await go('ArrowUp')) === 'supplies:334', '↑ księżyc tej planety');
  t((await go('ArrowRight')) === 'supplies:112', '→ na księżycu: następny księżyc (z 334 → 112)');
  t((await go('ArrowRight')) === 'supplies:334', '→ z 112: planeta 222 bez księżyca pominięta → 334');
  t((await go('ArrowDown')) === 'supplies:333', '↓ z księżyca na planetę');
  await p.focus('#txt'); t((await go('ArrowRight')) === '', 'w polu tekstowym nie działa');
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=galaxy&cp=111'); await p.waitForTimeout(1500);
  t((await go('ArrowRight')) === '', 'w Galaktyce strzałki zostają dla gry (zmiana układu)');
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
