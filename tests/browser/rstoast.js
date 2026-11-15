// v54.863: Ustawienia surowców — odczyt zapisuje się (komunikat „zapisano… masz X z Y”), a gdy się nie uda — komunikat z powodem (np. brak miejsca w pamięci).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const row = (id, name, m, c, d, e) => `<tr class="${id} alt"><td class="label">${name}</td><td></td><td class="undermark">${m}</td><td class="undermark">${c}</td><td>${d}</td><td>${e}</td><td><select><option>100%</option></select></td></tr>`;
const page = (cp, url) => `<!doctype html><html><head><meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-planet-name" content="${PL.find(p => p[0] === cp)[2]}"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body><div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=resourcesettings&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="inhalt"><table class="listOfResourceSettingsPerPlanet">
${row(0, 'Wydobycie podstawowe', '405', '150', '0', '0')}${row(1, 'Kopalnia metalu (Poziom 39)', '649.881', '0', '0', '-15.885')}${row(2, 'Kopalnia kryształu (Poziom 31)', '0', '119.004', '0', '-5.890')}${row(3, 'Ekstraktor deuteru (Poziom 33)', '0', '0', '94.730', '-15.174')}
${row(12106, 'Magma (Poziom 12)', '155.971', '0', '0', '-1.490')}${row(122, 'Technologia plazmowa (Poziom 16)', '103.980', '12.566', '5.001', '0')}
<tr class="summary summaryHourly"><td>Godzinne wydobycie:</td><td></td><td>1.000.000</td><td>221.693</td><td>168.252</td><td>19.640/102.877</td></tr></table></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('cp') || '111') }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' } }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[9:9:9]': '999', '[9:9:9]m': '998', '[1:100:5]m': '112' })); sessionStorage.setItem('seeded', '1'); }   // stare współrzędne (porzucona planeta) + księżyc istniejącej
    if (sessionStorage.getItem('fill')) { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'ogc_amort_rs') { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return orig.call(this, k, v); }; }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const toast = () => p.evaluate(() => Array.from(document.querySelectorAll('.ogc-rs-toast')).map(e => e.textContent).join(' | '));
  // 1) adres w wariancie page=resourceSettings, planeta Alfa → zapis + komunikat
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=resourceSettings&cp=111'); await p.waitForTimeout(6800);
  const t1 = await toast(), rs1 = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_amort_rs') || '{}'));
  const a = rs1['[1:100:5]']; console.log('komunikat 1:', t1); console.log('zapis Alfa:', a ? JSON.stringify({ lvl: a.lvl, mine: a.mine }) : 'BRAK');
  const ids = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ogc_planet_ids') || '{}')).sort()); console.log('lista planet po wejściu:', JSON.stringify(ids));
  const idsOk = JSON.stringify(ids) === JSON.stringify(['[1:100:5]', '[1:100:5]m', '[2:200:8]']);
  const ok1 = idsOk && a && a.mine.m === 649881 && a.mine.c === 119004 && a.mine.d === 94730 && a.lvl['1'] === 39 && /✔ Zwrot: zapisano rozkład produkcji \[1:100:5\] — masz 1 z 2 planet \(brakuje: \[2:200:8\]\)/.test(t1);
  // 2) Beta przy pełnej pamięci → komunikat z powodem
  await p.evaluate(() => sessionStorage.setItem('fill', '1'));
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=resourcesettings&cp=222'); await p.waitForTimeout(6800);
  const t2 = await toast(); console.log('komunikat 2:', t2);
  const ok2 = /✖ Zwrot: nie zapisano rozkładu produkcji tej planety — brak miejsca w pamięci przeglądarki/.test(t2);
  console.log('błędy:', JSON.stringify(errs.slice(0, 3)));
  const ok = ok1 && ok2 && !errs.length; console.log(ok ? 'OK' : `✖ (lista planet ${idsOk}, zapis ${ok1}, brak miejsca ${ok2})`); await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
