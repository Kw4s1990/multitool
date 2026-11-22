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
  const gets = [];
  const rsPage = (cp) => { const co = cp === '111' ? '5:104:8' : '5:218:8';
    return '<html><head><meta name="ogame-planet-coordinates" content="' + co + '"><meta name="ogame-planet-type" content="planet"><meta name="ogame-planet-name" content="P' + cp + '"></head><body><table class="listOfResourceSettingsPerPlanet">'
      + '<tr class="1"><td>Kopalnia metalu (Poziom 48)</td><td></td><td>1886015</td><td>0</td><td>0</td><td>-1</td></tr><tr class="1000"><td>Przedmioty</td><td></td><td>754406</td><td>0</td><td>0</td><td>0</td></tr>'
      + '<tr class="summary summaryHourly"><td>Godzinne</td><td>2640421</td><td>0</td><td>0</td><td>26.768/324.191</td></tr></table></body></html>'; };
  await ctx.route('**/*', r => { const u = new URL(r.request().url()), c = u.searchParams.get('component');
    if (r.request().resourceType() === 'document') return r.fulfill({ contentType: 'text/html', body: html });
    gets.push(r.request().method() + ' ' + c + ' ' + (u.searchParams.get('cp') || ''));
    if (c === 'resourcesettings') return r.fulfill({ contentType: 'text/html', body: rsPage(u.searchParams.get('cp')) });
    if (c === 'overview' || c === 'lfbonuses') return r.fulfill({ contentType: 'text/html', body: '<html><body></body></html>' });
    return r.fulfill({ status: 404, body: '' }); });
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
  // [55.022] ⟳ w tle: kolejki wszystkich planet (productionqueue, GET) → budynki, FŻ, badania FŻ i badania w „W budowie”
  const PQ = await p.evaluate(() => { const P = window.__App.Features.Passive; localStorage.setItem('ogc_in_production_v1', JSON.stringify({ updatedAt: 0, items: {} }));
    localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[4:39:8]': { bld: { 1: 48 }, lfb: { 12106: 23 } } })); localStorage.setItem('ogc_research_levels', JSON.stringify({ plasma_tech: 25 }));
    const now = Math.floor(Date.now() / 1000), prod = (nm, lv, end) => '<div class="production"><span class="productionName">' + nm + ' <span class="productionLevel">(' + lv + ')</span></span>' + (end ? '<time class="countdown" data-end="' + end + '"></time>' : '') + '</div>';
    const q = (title, items) => '<div class="singleQueueWithTitle"><div class="boxTitle">' + title + '</div>' + items + '</div>';
    const blk = (co, nm, inner) => '<div class="planetQueues"><span class="planetName">' + nm + '</span><span class="planetCoods">[' + co + ']</span>' + inner + '</div>';
    const html = '<div class="planetProduction">' + blk('4:39:8', 'Gorgon', q('Budynki', prod('Kopalnia metalu', 49, now + 3000)) + q('Budynek form życia', prod('Magma', 24, now + 500) + prod('Magma', 25, 0)) + q('Rozwój form życia', prod('Sondowanie Głębinowe', 14, now + 900)))
      + blk('4:157:8', 'Ilos', q('Budynki', '')) + blk('4:322:8', 'Junon', q('Budynki', '')) + '</div><div class="planetQueues research">' + prod('Technologia plazmowa', 26, now + 8000) + '</div>';
    const pq = P.parseProductionQueue(html); pq.ts = Date.now(); window.__App.State._pq = pq; P.applyProductionQueue();
    const ip = JSON.parse(localStorage.getItem('ogc_in_production_v1')).items, g = k => ip[k] ? [ip[k].fromLevel, ip[k].toLevel, ip[k].points > 0, !!ip[k].finishAt] : null;
    return { mine: g('[4:39:8]|supplies|1'), magma: g('[4:39:8]|lfbuildings|12106'), lft: Object.keys(ip).filter(k => /lfresearch/.test(k)).map(g)[0] || null, plasma: g('[konto]|research|122'), keys: Object.keys(ip) }; });
  t(JSON.stringify(PQ.mine) === '[48,49,true,true]' && JSON.stringify(PQ.magma) === '[23,25,true,true]' && PQ.lft && PQ.lft[0] === 14 && PQ.lft[1] === 15 && JSON.stringify(PQ.plasma) === '[25,26,true,true]', '[55.022] ⟳ w tle: z kolejek gry — kopalnia 48→49, Magma 23→25 (2 poziomy w kolejce), badanie FŻ 14→15, plazma 25→26 · ' + JSON.stringify(PQ));
  // [55.022] ⟳ → Ustawienia surowców wszystkich planet w tle (GET), Bonusy FŻ, powrót na bieżącą planetę
  const RS = await p.evaluate(async () => { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[5:104:8]': '111', '[5:218:8]': '222', '[5:104:8]m': '999' })); localStorage.removeItem('ogc_amort_rs');
    const n = await window.__App.Features.Amort.refreshAllRs(); const rs = JSON.parse(localStorage.getItem('ogc_amort_rs') || '{}');
    const again = await window.__App.Features.Amort.refreshAllRs();
    return { n: n, again: again, keys: Object.keys(rs).sort(), mine: rs['[5:104:8]'] && rs['[5:104:8]'].mine.m, items: rs['[5:104:8]'] && rs['[5:104:8]'].rows['1000'] && rs['[5:104:8]'].rows['1000'].m, name: rs['[5:218:8]'] && rs['[5:218:8]'].name }; });
  const rsGets = gets.filter(g => /resourcesettings|lfbonuses|overview/.test(g));
  t(RS.n >= 2 && RS.keys.join() === '[5:104:8],[5:218:8]' && RS.mine === 1886015 && RS.items === 754406 && RS.name === 'P222' && RS.again === 0 && rsGets.every(g => /^GET /.test(g)) && rsGets.indexOf('GET overview 111') > rsGets.lastIndexOf('GET resourcesettings 222'),
    '[55.022] ⟳: Ustawienia surowców obu planet pobrane w tle (GET), księżyc pominięty, świeże nie pobierane drugi raz, powrót na planetę 111 · ' + JSON.stringify({ RS, rsGets }));
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})();
