// v54.995: Układy okien (zapisz / przywróć), Eksport w Narzędziach, kwadracik → Teraz, Strategie + Bonusy FŻ w jednym oknie, Handel pamięta zwinięcie.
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
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page('overview', '111') }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(([script, version]) => {
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script.replace('const App = {};', 'const App = window.__App = {};'))(); });
  }, [script, version]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(5000);
  const vis = id => p.evaluate(id => { const x = document.getElementById(id); return !!(x && getComputedStyle(x).display !== 'none'); }, id);
  await p.click('#ogc-tbg button[data-g="narz"]'); await p.waitForTimeout(300);
  t(!(await p.evaluate(() => !!document.getElementById('ogc-export-btn-tb'))) && !(await p.evaluate(() => !!document.getElementById('ogc-layout-btn-tb') || !!document.getElementById('ogc-changelog-btn-tb'))), '[55.125] Narzędzia: 📋 Eksport, 🗔 Układy i 📜 Zmiany zniknęły z paska (są w Opcjach)');
  await p.evaluate(() => document.getElementById('ogc-settings-btn').click()); await p.waitForTimeout(700); await p.evaluate(() => { const b = document.querySelector('#ogc-set-tabs button[data-st="narz"]'); if (b) b.click(); }); await p.waitForTimeout(300);
  t(await p.evaluate(() => { const sp = document.getElementById('ogc-settings-popup'), c = document.getElementById('ogc-exp-card'); return !!(sp && getComputedStyle(sp).display !== 'none' && c); }), 'Opcje → Narzędzia: jest karta Eksportu konta');
  await p.evaluate(() => document.getElementById('ogc-settings-btn').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('ogc-state-sq').click()); await p.waitForTimeout(300);
  t(await p.evaluate(() => document.querySelector('#ogc-tbg button.cur').getAttribute('data-g')) === 'teraz', 'klik w kwadracik stanu → zakładka Teraz');
  // Układ: Zwrot + Analiza konta w ustalonych miejscach → zapisz „Rano” → zamknij → przywróć
  await p.evaluate(() => { window.__App.Features.Amort.open(); window.__App.UI.openAccountPopup(); }); await p.waitForTimeout(900);
  await p.evaluate(() => { const a = document.getElementById('ogc-amort'), c = document.getElementById('ogc-acct-popup'); a.style.transform = c.style.transform = 'none'; a.style.left = '40px'; a.style.top = '60px'; c.style.left = '820px'; c.style.top = '90px'; });
  await p.evaluate(() => { const sp = document.getElementById('ogc-settings-popup'); if (!sp || getComputedStyle(sp).display === 'none') document.getElementById('ogc-settings-btn').click(); }); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('ogc-set-layouts').click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { document.getElementById('ogc-ly-name').value = 'Rano'; document.querySelector('#ogc-layouts-pop [data-lysave]').click(); }); await p.waitForTimeout(200);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('ogc_layouts') || '[]'));
  t(saved.length === 1 && saved[0].n === 'Rano' && saved[0].w.some(x => x.k === 'amort' && x.l === 40) && saved[0].w.some(x => x.k === 'acct' && x.l === 820), 'Układ „Rano” zapisany (Zwrot i Analiza konta z miejscem) · ' + JSON.stringify(saved.map(x => [x.n, x.w.map(y => y.k + '@' + y.l)])));
  await p.evaluate(() => { document.querySelector('#ogc-amort .ogc-wf-x').click(); window.__App.UI.openAccountPopup(); window.__App.Features.Anom.open(); }); await p.waitForTimeout(600);
  await p.evaluate(() => { const pop = document.getElementById('ogc-layouts-pop'); if (pop) pop.remove(); const sp = document.getElementById('ogc-settings-popup'); if (!sp || getComputedStyle(sp).display === 'none') document.getElementById('ogc-settings-btn').click(); }); await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById('ogc-set-layouts').click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#ogc-layouts-pop [data-ly="0"]').click()); await p.waitForTimeout(1200);
  const r = await p.evaluate(() => { const a = document.getElementById('ogc-amort'), c = document.getElementById('ogc-acct-popup'); return { amort: window.__App.Features.Amort.isOpen(), al: Math.round(a.getBoundingClientRect().left), acct: c.style.display === 'block', cl: Math.round(c.getBoundingClientRect().left), anom: window.__App.Features.Anom.isOpen() }; });
  t(r.amort && r.acct && Math.abs(r.al - 40) <= 2 && Math.abs(r.cl - 820) <= 2 && !r.anom, 'przywrócenie „Rano”: Zwrot i Analiza otwarte na swoich miejscach, Anomalie (spoza układu) zamknięte · ' + JSON.stringify(r));
  await p.evaluate(() => { document.querySelector('#ogc-amort .ogc-wf-x').click(); window.__App.UI.openAccountPopup(); }); await p.waitForTimeout(400);
  // Strategie + Bonusy FŻ
  await p.evaluate(() => { const sb = document.getElementById('ogc-strat-open-btn'); sb.onclick({ stopPropagation() {}, preventDefault() {}, target: sb }); }); await p.waitForTimeout(1000);
  const s1 = await p.evaluate(() => Array.from(document.querySelectorAll('#ogc-strat-popup .ogc-sb-tabs button')).map(x => x.textContent));
  await p.evaluate(() => document.querySelector('#ogc-strat-popup [data-sbt="bon"]').click()); await p.waitForTimeout(400);
  const s2 = await p.evaluate(() => ({ bon: getComputedStyle(document.getElementById('ogc-strat-bonus')).display !== 'none', tbl: getComputedStyle(document.getElementById('ogc-strat-tables-container')).display !== 'none', txt: document.getElementById('ogc-strat-bonus').textContent.slice(0, 60) }));
  await p.evaluate(() => document.querySelector('#ogc-strat-popup [data-sbt="strat"]').click()); await p.waitForTimeout(300);
  const s3 = await p.evaluate(() => getComputedStyle(document.getElementById('ogc-strat-tables-container')).display !== 'none');
  t(s1.join(',') === 'Strategie,Bonusy FŻ' && s2.bon && !s2.tbl && s3, 'okno Strategii: zakładki Strategie · Bonusy FŻ, przełączanie · ' + JSON.stringify([s1, s2, s3]));
  // [55.012] Badania (Buildy): komórki w kolorze rasy badania
  const bc = await p.evaluate(() => { const td = Array.from(document.querySelectorAll('#ogc-strat-tables-container td')); const col = n => { const x = td.find(e => e.textContent.trim() === n); return x ? getComputedStyle(x).color : null; };
    return { kat: col('Technologia Katalizatora'), mag: col('Wydobywanie Magmowe'), pk: col('Remont Kapitalny (Krążownik)'), sz: col('Szósty Zmysł') }; });
  t(bc.kat === 'rgb(169, 123, 255)' && bc.mag === 'rgb(255, 159, 90)' && bc.pk === 'rgb(169, 123, 255)' && bc.sz === 'rgb(63, 216, 234)', '[55.012] Buildy FŻ: kolor rasy (Ludzie / Rocktal / Mechy / Kaeleshowie) · ' + JSON.stringify(bc));
  await p.evaluate(() => document.getElementById('ogc-strat-close').click());
  // Handel pamięta zwinięcie
  await p.evaluate(() => document.getElementById('ogc-trade-btn-tb').click()); await p.waitForTimeout(400);
  await p.evaluate(() => document.getElementById('ogc-trade-header').click()); await p.waitForTimeout(200);
  await p.evaluate(() => document.getElementById('ogc-trade-btn-tb').click()); await p.waitForTimeout(200);
  await p.evaluate(() => document.getElementById('ogc-trade-btn-tb').click()); await p.waitForTimeout(400);
  t(await p.evaluate(() => document.getElementById('ogc-trade-body').classList.contains('collapsed')), 'Handel: zwinięcie zapamiętane po zamknięciu i otwarciu');
  t(!errs.length, 'bez błędów JS · ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
