// v55.021: strona Imperium dorysowuje tabelę planet później — odczyt MT ma poczekać (W budowie, produkcja z Imperium).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const planet = (id, co, mine) => '<div class="planet" id="planet' + id + '"><div class="coords">[' + co + ']</div><div class="values supply groupsupply"><div class="1 even">' + mine + '</div><div class="2 odd">39</div><div class="3 even">44</div></div>'
  + '<div class="values station groupstation"><div class="14 odd">10</div></div><div class="values defence groupdefence"><div class="401 even">1.000<span class="active tooltipRight">500</span></div></div></div>';
const table = '<div class="planet" id="planet0"><div class="values supply groupsupply"><div class="tooltipRight 1 even" data-tooltip-title="Godzinne wydobycie: 7.913.520">x</div></div><div class="values research groupresearch"><div class="122 odd">25</div></div></div>'
  + planet(111, '5:104:8', '48(49)') + planet(222, '5:218:8', '48');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="5:104:8"><meta name="ogame-planet-type" content="planet"></head><body><div id="empire"></div>'
  + '<script>setTimeout(function(){ document.getElementById("empire").innerHTML = ' + JSON.stringify(table) + '; }, 1500);</script></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext();
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=standalone&component=empire'); await p.waitForTimeout(800);
  const early = await p.evaluate(() => window.__App.Features.Passive.readEmpire());
  await p.waitForTimeout(3500);
  const R = await p.evaluate(() => { const ip = JSON.parse(localStorage.getItem('ogc_in_production_v1') || '{}').items || {}, ep = JSON.parse(localStorage.getItem('ogc_empire_prod') || 'null');
    return { keys: Object.keys(ip).sort(), mine: ip['[5:104:8]|supplies|1'] && [ip['[5:104:8]|supplies|1'].fromLevel, ip['[5:104:8]|supplies|1'].toLevel], def: ip['[5:104:8]|defense|401'] && ip['[5:104:8]|defense|401'].count, prod: ep && ep.m }; });
  t(early === false, 'pusta tabela Imperium: odczyt nie udaje sukcesu (czeka)');
  t(R.mine && R.mine[0] === 48 && R.mine[1] === 49 && R.def === 500 && R.prod === 7913520, 'po dorysowaniu tabeli: W budowie — kopalnia 48→49 i 500 wyrzutni, produkcja z Imperium zapisana · ' + JSON.stringify(R));
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
