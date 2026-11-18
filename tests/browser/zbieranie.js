// v54.927: własne zbieranie surowców (📦 Zbierz) — wybór celu na liście MT, Flota każdej planety po kolei (statki + maksimum surowców), przejście po wysłaniu, podsumowanie.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const PL = { 111: ['Alfa', '1:100:5', 3000000, 1000000, 500000], 222: ['Beta', '2:200:8', 2000000, 500000, 200000], 333: ['Gamma', '3:300:3', 100, 100, 100] };
const page = (url) => { const u = new URL(url), cp = u.searchParams.get('cp') || '111', comp = u.searchParams.get('component') || 'overview', P = PL[cp] || PL[111];
  const fleet = comp === 'fleetdispatch' ? '<div id="fleet1"><ul><li data-technology="203"><input name="am203" value=""></li></ul><button id="continueToFleet2" onclick="document.getElementById(\'fleet2\').style.display=\'block\'">Dalej</button></div>'
    + '<div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"><a id="allresources" href="#" onclick="event.preventDefault();if(localStorage.getItem(\'t_noall\'))return;document.getElementById(\'metal\').value=' + P[2] + ';document.getElementById(\'crystal\').value=' + P[3] + ';document.getElementById(\'deuterium\').value=' + (P[4] - 1000) + '">max</a>'
    + '<span id="consumption">17.659</span><button id="sendFleet" onclick="window.__sent=(window.__sent||0)+1;location.href=location.href">Wyślij</button></div>' : '';
  return '<!doctype html><html><head><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="' + P[1] + '"><meta name="ogame-planet-type" content="planet"></head><body id="' + comp + '" style="background:#111">'
    + '<div id="resources_metal" data-raw="' + P[2] + '"></div><div id="resources_crystal" data-raw="' + P[3] + '"></div><div id="resources_deuterium" data-raw="' + P[4] + '"></div>'
    + '<div id="planetbarcomponent"><div id="planetList">' + Object.keys(PL).map(id => '<div class="smallplanet' + (id === cp ? ' hightlightPlanet' : '') + '" id="planet-' + id + '"><a class="planetlink" href="index.php?page=ingame&component=overview&cp=' + id + '"><img class="planetPic"><span class="planet-name">' + PL[id][0] + '</span><span class="planet-koords">[' + PL[id][1] + ']</span></a></div>').join('') + '</div></div>'
    + '<div id="middle">' + fleet + '</div></body></html>'; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(r.request().url()) }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript((script) => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('ogc_planet_style_mt', 'true'); localStorage.setItem('ogc_dt_cap', '25000'); }
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#ogc-planets [data-pl="collect"]').click()); await p.waitForTimeout(300);
  const pk = await p.evaluate(() => ({ bar: (document.querySelector('#ogc-planets .clb.pick') || {}).textContent || '', glow: document.body.classList.contains('ogc-collect-pick') }));
  t(/docelową/.test(pk.bar) && pk.glow, 'tryb wyboru celu: pasek i podświetlenie · ' + pk.bar.slice(0, 60));
  const tg = await p.evaluate(() => { const a = Array.prototype.find.call(document.querySelectorAll('#ogc-planets a.pl'), x => /cp=333/.test(x.getAttribute('href'))); const r = a.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 10 }; });
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.mouse.click(tg.x, tg.y)]); await p.waitForTimeout(1800);
  const u1 = p.url(), s1 = await p.evaluate(() => ({ st: JSON.parse(localStorage.getItem('ogc_collect')), ships: document.querySelector('input[name="am203"]').value, bar: (document.querySelector('#ogc-planets .clb.run') || {}).textContent || '' }));
  t(/component=fleetdispatch/.test(u1) && /cp=111/.test(u1) && /galaxy=3&system=300&position=3&type=1&mission=3/.test(u1) && s1.st.queue.map(q => q.cp).join(',') === '111,222', 'cel Gamma → Flota bieżącej planety (Alfa) z celem i Transportem; kolejka Alfa, Beta · ' + u1.replace(/^.*\?/, ''));
  t(s1.ships === '180', 'statki: DT na wszystkie surowce (4,5M / 25 000 = 180) · ' + s1.ships);
  t(/1 \/ 2/.test(s1.bar) && /Alfa/.test(s1.bar), 'pasek postępu w panelu · ' + s1.bar.slice(0, 80));
  const st1 = await p.evaluate(() => document.getElementById('fleet2').style.display !== 'block');
  t(st1, 'krok 1: statki ustawione, skrypt sam nie przechodzi dalej');
  await p.mouse.click(5, 900); await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  const r1 = await p.evaluate(() => ({ v: ['metal', 'crystal', 'deuterium'].map(i => document.getElementById(i).value).join('/'), step2: document.getElementById('fleet2').style.display === 'block' }));
  t(r1.step2 && r1.v === '3000000/1000000/499000', 'Enter → krok 2, skrypt ładuje maksimum surowców (deuter na paliwo) — zostaje Wyślij (Enter) · ' + JSON.stringify(r1));
  const ent = await p.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; });
  t(ent === false, 'Enter na kroku 2 nie jest przechwytywany przez skrypt (zostaje dla gry)');
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]);
  await p.waitForURL(/cp=222/, { timeout: 6000 }).catch(() => null); await p.waitForTimeout(1800);
  const s2 = await p.evaluate(() => ({ u: location.href, st: JSON.parse(localStorage.getItem('ogc_collect')), sent: JSON.parse(localStorage.getItem('ogc_gp_sent') || '[]'), ships: (document.querySelector('input[name="am203"]') || {}).value }));
  t(/cp=222/.test(s2.u) && s2.st && s2.st.i === 1 && s2.st.sent.length === 1 && s2.st.sent[0].m === 3000000 && s2.sent.length === 1 && s2.sent[0].to === '[3:300:3]', 'po Wyślij: przejście na Betę, ładunek zapisany (w drodze do celu) · ' + JSON.stringify({ i: s2.st && s2.st.i, sent: s2.sent.length }));
  t(s2.ships === '108', 'Beta: 2,7M / 25 000 → 108 DT · ' + s2.ships);
  await p.mouse.click(5, 900); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); const b2 = await p.evaluate(() => document.getElementById('metal').value);
  t(b2 === '2000000', 'Beta: Enter → krok 2 z załadowanymi surowcami · metal ' + b2);
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]); await p.waitForTimeout(2500);
  const s3 = await p.evaluate(() => ({ st: localStorage.getItem('ogc_collect'), sent: JSON.parse(localStorage.getItem('ogc_gp_sent') || '[]').length, bar: !!document.querySelector('#ogc-planets .clb') }));
  t((s3.st === null || s3.st === 'null') && s3.sent === 2 && !s3.bar, 'koniec kolejki: zbieranie zakończone, 2 ładunki w drodze, pasek znika · ' + JSON.stringify(s3));
  // pomijanie małych planet + koniec ręczny
  await p.evaluate(() => { localStorage.setItem('ogc_collect_cfg', JSON.stringify({ moons: false, min: 1 })); });
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=222'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#ogc-planets [data-pl="collect"]').click()); await p.waitForTimeout(300);
  const ta = await p.evaluate(() => { const a = Array.prototype.find.call(document.querySelectorAll('#ogc-planets a.pl'), x => /cp=111/.test(x.getAttribute('href'))); const r = a.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 10 }; });
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.mouse.click(ta.x, ta.y)]); await p.waitForTimeout(1500);
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_collect')).queue.map(x => x.cp).join(','));
  t(q === '222,333', 'kolejka od bieżącej planety (Beta), bez celu · ' + q);
  await p.mouse.click(5, 900); await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.evaluate(() => document.getElementById('sendFleet').click())]);
  await p.waitForTimeout(4500);
  const s4 = await p.evaluate(() => ({ u: location.href, st: localStorage.getItem('ogc_collect') }));
  t((s4.st === null || s4.st === 'null'), 'Gamma (300 surowców < 1 mln) pominięta → zbieranie zakończone · ' + s4.u.replace(/^.*\?/, ''));
  // v54.934: przycisk gry „Wszystkie surowce” nic nie wpisuje → ponowienia, potem skrypt wpisuje sam (ładowność statków, deuter − zużycie)
  await p.evaluate(() => { localStorage.setItem('t_noall', '1'); localStorage.setItem('ogc_collect_cfg', JSON.stringify({ moons: false, min: 0 })); });
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#ogc-planets [data-pl="collect"]').click()); await p.waitForTimeout(300);
  const tq = await p.evaluate(() => { const a = Array.prototype.find.call(document.querySelectorAll('#ogc-planets a.pl'), x => /cp=333/.test(x.getAttribute('href'))); const r = a.getBoundingClientRect(); return { x: r.left + 20, y: r.top + 10 }; });
  await Promise.all([p.waitForNavigation({ timeout: 5000 }).catch(() => null), p.mouse.click(tq.x, tq.y)]); await p.waitForTimeout(1800);
  await p.mouse.click(5, 900); await p.keyboard.press('Enter'); await p.waitForTimeout(5500);
  const mf = await p.evaluate(() => ['metal', 'crystal', 'deuterium'].map(i => document.getElementById(i).value).join('/'));
  t(mf === '3000000/1000000/482341', 'gdy „Wszystkie surowce” nie działa: skrypt wpisuje sam (deuter 500 000 − 17 659 zużycia) · ' + mf);
  await p.evaluate(() => { localStorage.removeItem('t_noall'); localStorage.setItem('ogc_collect', 'null'); });
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
