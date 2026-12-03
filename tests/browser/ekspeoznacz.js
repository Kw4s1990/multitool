// [55.204] Ramki wyników ekspedycji w wiadomościach (wariant A): kafelek, poziom z rekordu, zwijanie oryginału, wyłączniki.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const page = () => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="112"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="messages"><div id="left"><div id="links"><ul id="menuTable"><li><a class="menubutton" href="#"><span class="textlabel">p</span></a></li></ul></div></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div></div><div id="planetList"></div><div id="content"><div id="middle"><div id="inhalt"></div></div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page() }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=messages'); await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const A = window.__App; A.Storage.set('ogc_expe_history', { h1: { ts: 1, m: 100000000, c: 0, d: 0, dm: 0, result: 'res' } });
    const ts = Math.floor(Date.now() / 1000), mk = (id, res, tech, result) => '<div class="msg" data-msg-id="' + id + '"><div class="msgHead"><div class="msgTitle">Wynik [1:1:16]</div></div><div class="msgContent">ORYGINAŁ ' + id + '</div><span class="rawMessageData" data-raw-messagetype="41" data-raw-timestamp="' + ts + '" data-raw-expeditionresult="' + result + '" data-raw-resourcesgained=\'' + JSON.stringify(res) + '\' data-raw-technologiesgained=\'' + JSON.stringify(tech) + '\'></span></div>';
    const h = document.createElement('div'); h.className = 'messagesHolder'; h.innerHTML = mk('1', { metal: 95000000 }, {}, 'res') + mk('2', { metal: 40000000 }, {}, 'res') + mk('3', {}, {}, 'Nothing') + mk('4', { metal: 5000000 }, {}, 'res') + mk('5', { darkMatter: 3882 }, {}, 'dm') + mk('6', {}, { 202: { amount: 6 }, 203: { amount: 11 } }, 'ships') + mk('7', {}, {}, 'combatPirates'); document.getElementById('content').appendChild(h); A.ExpeMark.run();
  });
  const r = await p.evaluate(() => [...document.querySelectorAll('.msg')].map(m => ({ card: !!m.querySelector('.ogc-ec .chip'), badge: (m.querySelector('.ogc-em') || {}).textContent || '', col: (m.querySelector('.ogc-ec .chip') || document.body).getAttribute('style') || '', lit: m.querySelectorAll('.ogc-ec .sig i.on').length, txt: (m.querySelector('.ogc-ec .val') || {}).textContent || '', hidden: getComputedStyle(m.querySelector('.msgContent')).display })));
  t(r.every(x => x.card && x.hidden === 'none'), 'każdy raport ma kafelek, oryginał zwinięty');
  t(/blisko maks\. · 95%/.test(r[0].badge) && /#f2b84a/i.test(r[0].col) && r[0].lit === 3, 'złoty poziom 95 %: ' + r[0].badge + ' ' + r[0].col + ' ' + r[0].lit);
  t(r[1].badge === '' && r[1].lit === 1, 'wynik 42 % rekordu: bez znaczka, jeden słupek [' + r[1].badge + '] ' + r[1].lit);
  t(r[2].txt === 'Nic nie znaleziono' && r[2].lit === 0, 'brak łupu: opis wyniku, bez słupków ' + r[2].txt);
  t(r[3].badge === '' && r[3].lit === 0, 'słaby wynik 5 % bez znaczka ' + JSON.stringify(r[3]));
  t(/3\s?882/.test(r[4].txt), 'antymateria jako liczba ' + r[4].txt);
  t(await p.evaluate(() => { const m = document.querySelectorAll('.msg')[5]; return m.querySelectorAll('.ogc-ec .sh technology-icon').length === 2 && m.querySelector('.ogc-ec technology-icon[transportersmall]') && m.querySelector('.ogc-ec technology-icon[transporterlarge]') && /Σ\s?17/.test(m.querySelector('.ogc-ec .sum').textContent) && m.querySelectorAll('.ogc-ec .chip.sm .resourceIcon').length >= 2 && !/Metal|Kryształ/.test(m.querySelector('.ogc-ec').textContent); }), 'statki: ikonki z liczbą, suma 17, wartość w surowcach, bez nazw');
  t(await p.evaluate(() => document.querySelectorAll('.msg')[0].querySelectorAll('.ogc-ec .resourceIcon.metal').length === 1 && !document.querySelectorAll('.msg')[0].querySelector('.ogc-ec .ico')), 'surowce: ikona z gry zamiast litery');
  t(await p.evaluate(() => { const m = document.querySelectorAll('.msg')[6]; return /Piraci/.test(m.querySelector('.ogc-ec .val').textContent) && !!m.querySelector('.ogc-ec .ico svg'); }), 'walka z piratami: ikona mieczy i nazwa po polsku, bez surowej nazwy typu');
  t(await p.evaluate(() => document.querySelectorAll('.msg')[0].querySelectorAll('.ogc-ec .hex svg polygon').length === 6 && document.querySelectorAll('.msg')[0].querySelectorAll('.ogc-ec .hex svg polygon[fill=currentColor]').length === 6), 'sześciokąt poziomu: 95 % rekordu = wszystkie 6 trójkątów wypełnione');
  await p.evaluate(() => document.querySelector('.ogc-ec .tg').click());
  t(await p.evaluate(() => getComputedStyle(document.querySelector('.msg .msgContent')).display !== 'none' && document.querySelector('.ogc-ec .tg').textContent.indexOf('Zwiń') >= 0), '„Rozwiń” pokazuje oryginalną treść');
  await p.evaluate(() => { window.__App.ExpeMark.run(); });
  t(await p.evaluate(() => document.querySelectorAll('.msg')[0].classList.contains('ogc-ec-open') && document.querySelectorAll('.ogc-ec').length === 7), 'ponowny przebieg nie dubluje kafelków i zachowuje rozwinięcie');
  await p.evaluate(() => { localStorage.setItem('ogc_expe_card', '0'); window.__App.ExpeMark.run(); });
  t(await p.evaluate(() => !document.querySelector('.ogc-ec') && !!document.querySelector('.ogc-em') && getComputedStyle(document.querySelectorAll('.msg .msgContent')[1]).display !== 'none'), 'ogc_expe_card = 0: bez kafelka, oryginał widoczny, znaczek zostaje');
  await p.evaluate(() => { const res = { winner: 'none', loot: { resources: [] }, debris: { resources: [{ resource: 'metal', total: 9000, recycled: 0, remaining: 9000 }, { resource: 'crystal', total: 8600, recycled: 0, remaining: 8600 }], totalRequiredShips: [{ technologyId: 219, amount: 3 }] }, totalValueOfUnitsLost: [{ side: 'defender', value: 0 }, { side: 'attacker', value: 176000 }], moonCreation: { chance: 4 } };
    const h = document.querySelector('.messagesHolder'); h.id = 'warh'; h.insertAdjacentHTML('beforeend', '<div class="msg" data-msg-id="w1"><div class="msgHead"></div><div class="msgContent">TEKST GRY</div><div class="ogame-tracker-msg__content">TRACKER</div><span class="rawMessageData" data-raw-messagetype="25" data-raw-result=\'' + JSON.stringify(res) + '\'></span></div>'); window.__App.ExpeMark.run(); window.__App.ExpeMark.run(); });
  if (0) console.log(JSON.stringify(await p.evaluate(() => { const m = document.querySelector('#warh .msg'), b = m.querySelectorAll('.ogc-bt'); return { n: b.length, ic: b[0] && b[0].querySelectorAll('.resourceIcon').length, tx: b[0] && b[0].textContent.replace(/\s+/g, ' '), expl: !!(b[0] && b[0].querySelector('technology-icon[explorer]')), trk: getComputedStyle(m.querySelector('.ogame-tracker-msg__content')).display, mc: getComputedStyle(m.querySelector('.msgContent')).display }; })));
  t(await p.evaluate(() => { const m = document.querySelector('.msg[data-msg-id="w1"]'); const b = m.querySelectorAll('.ogc-bt'); return b.length === 1 && b[0].querySelectorAll('.resourceIcon').length === 2 && /9\s?000/.test(b[0].textContent) && /8\s?600/.test(b[0].textContent) && !!b[0].querySelector('technology-icon[explorer]') && /176\s?000/.test(b[0].textContent) && /Remis/.test(b[0].textContent) && /4%/.test(b[0].textContent) && getComputedStyle(m.querySelector('.ogame-tracker-msg__content')).display === 'none' && getComputedStyle(m.querySelector('.msgContent')).display !== 'none'; }), 'raport wojenny: pasek z polem zniszczeń, Pionierami, stratami, wynikiem; pasek Trackera ukryty, tekst gry zostaje, bez dubli');
  t(errs.length === 0, 'brak błędów strony ' + errs.join('|'));
  await b.close(); console.log(bad ? 'FAIL' : 'OK'); process.exit(bad ? 1 : 0);
})();
