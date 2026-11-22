// v55.025: most MT ↔ osobny skrypt „Czat MT” (repozytorium ogame-mt-czat): przycisk 💬 w Narzędziach tylko gdy czat jest zainstalowany,
//   odpowiedzi na prośby czatu (mtczat:req → mtczat:res), MT sam nie łączy się z serwerem czatu (brak @connect do workers.dev / *).
const { chromium } = require('playwright'); const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8'), script = src.replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="4:39:8"><meta name="ogame-planet-type" content="planet"></head><body><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); }; const errs = [];
  const page = async (withChat) => { const ctx = await b.newContext();
    await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
    await ctx.addInitScript(([script, withChat]) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
      document.addEventListener('DOMContentLoaded', () => { new Function(script)(); if (withChat) setTimeout(() => { document.documentElement.setAttribute('data-mtczat', '1'); document.addEventListener('mtczat:open', () => { window.__opened = (window.__opened || 0) + 1; }); }, 300); }); }, [script, withChat]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2200); return p; };
  t(!/@connect\s+(workers\.dev|\*)/.test(src), 'MT bez @connect do serwera czatu (workers.dev / *)');
  const P0 = await page(false), P1 = await page(true);
  t(!(await P0.evaluate(() => !!document.getElementById('ogc-chat-btn-tb'))) && (await P0.evaluate(() => document.documentElement.getAttribute('data-mt-most'))) === '1', 'bez czatu: brak przycisku 💬, most gotowy (data-mt-most)');
  const r = await P1.evaluate(() => { document.getElementById('ogc-chat-btn-tb').click(); return window.__opened || 0; });
  t(r === 1, 'z czatem: przycisk 💬 w Narzędziach otwiera czat (mtczat:open)');
  const res = await P1.evaluate(() => new Promise(ok => { const on = e => { document.removeEventListener('mtczat:res', on); ok(JSON.parse(e.detail)); }; document.addEventListener('mtczat:res', on); document.dispatchEvent(new CustomEvent('mtczat:req', { detail: JSON.stringify({ id: 'q1', type: 'goal' }) })); }));
  t(res && res.id === 'q1' && 'ok' in res, 'odpowiedź na prośbę czatu (mtczat:req → mtczat:res) · ' + JSON.stringify(res));
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
