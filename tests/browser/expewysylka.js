// v54.885: wysyłanie ekspedycji (wpisanie statków, cel poz. 16, misja 15; następna planeta po „Wyślij”), ⚙ w mini podsumowaniu, przyklejenie do strony.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (cp, co) => '<!doctype html><html><head><meta charset="utf-8"><style>#customOgamePanelFull{display:none!important}</style><meta name="ogame-planet-id" content="' + cp + '"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="' + co + '"><meta name="ogame-planet-type" content="planet"></head><body style="background:#0d1117; height:3000px"><div id="links" style="width:170px; padding:8px"><ul id="menuTable"><li>Podgląd</li></ul></div>'
  + '<div id="planetList"><div class="smallplanet" id="planet-111"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a><a class="moonlink" href="?page=ingame&cp=112">m</a></div><div class="smallplanet" id="planet-222"><a class="planetlink" href="?cp=222"><span class="planet-koords">[1:200:7]</span></a></div></div>'
  + '<ul id="ships">' + [['203', 50], ['218', 0], ['213', 2], ['210', 5], ['202', 9]].map(([id, n]) => '<li data-technology="' + id + '"><span class="amount" data-value="' + n + '">' + n + '</span><input type="text" value=""></li>').join('') + '</ul>'
  + '<input id="position" value="16"><a id="sendFleet" href="#" onclick="return false">Wyślij</a></body></html>';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 700 } }); const urls = [];
  await ctx.route('**/*', r => { if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' }); const u = r.request().url(); urls.push(u);
    const cp = (/cp=(\d+)/.exec(u) || [])[1] || '111'; return r.fulfill({ contentType: 'text/html', body: page(cp, cp === '222' ? '1:200:7' : cp === '112' ? '1:100:5' : '1:100:5') }); });
  await ctx.addInitScript((script) => { const now = Math.floor(Date.now() / 1000);
    if (!localStorage.getItem('ogc_expe_history')) localStorage.setItem('ogc_expe_history', JSON.stringify({ 9000001: { ts: now - 60, result: 'res', m: 1200000, c: 0, d: 0 }, 9000002: { ts: now - 40 * 86400, result: 'res', m: 9e9 } }));
    localStorage.setItem('ogc_dt_cap', '100000');
    window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} }); document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=fleetdispatch&cp=111'); await p.waitForTimeout(2200);
  // ⚙ → ustawienia w okienku
  await p.evaluate(() => document.querySelector('#ogc-expe-mini [data-em="cfg"]').click()); await p.waitForTimeout(150);
  const cfg = await p.evaluate(() => { const e = document.getElementById('ogc-expe-mini'); return { t: e.textContent, n: e.querySelectorAll('[data-ec]').length, auto: window.__App.ExpeSend.autoValue() }; });
  t(cfg.n === 8 && /Wartość ekspedycji/.test(cfg.t) && /Pomijaj zużycie paliwa/.test(cfg.t) && cfg.auto === 1200000, '⚙: 8 pól, auto = 1.2M (starsze niż 30 dni pominięte) · auto=' + cfg.auto);
  await p.evaluate(() => { const set = (k, v) => { const i = document.querySelector('#ogc-expe-mini [data-ec="' + k + '"]'); if (i.type === 'checkbox') i.checked = v; else i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); };
    set('next', true); set('ignL', true); });
  const c1 = await p.evaluate(() => ({ c: window.__App.ExpeSend.cfg(), ign: localStorage.getItem('ogc_expe_ign_lost') }));
  t(c1.c.next === true && /true/.test(c1.ign), 'zapis ustawień: następna planeta, pomijaj straty');
  // Wypełnij ekspedycję
  urls.length = 0; await p.evaluate(() => document.querySelector('#ogc-expe-mini [data-em="send"]').click()); await p.waitForTimeout(2800);
  const nav = urls.find(u => /mission=15/.test(u)) || '';
  const f = await p.evaluate(() => { const v = id => document.querySelector('li[data-technology="' + id + '"] input').value; return { lc: v('203'), rip: v('218'), dest: v('213'), probe: v('210'), sc: v('202') }; });
  t(/galaxy=1/.test(nav) && /system=100/.test(nav) && /position=16/.test(nav) && /cp=111/.test(nav), 'cel: 1:100:16, misja 15 · ' + nav.replace(/^.*\?/, ''));
  t(f.lc === '12' && f.rip === '' && f.dest === '1' && f.probe === '1' && f.sc === '', 'wpisane: 12 DT (1.2M / 100k), niszczyciel (żniwiarza brak), 1 sonda · ' + JSON.stringify(f));
  // Wyślij (klikasz sam) → następna pozycja: księżyc 112, z wypełnieniem
  urls.length = 0; await p.evaluate(() => document.getElementById('sendFleet').click()); await p.reload(); await p.waitForTimeout(4500);
  const seq = urls.map(u => (/cp=(\d+)/.exec(u) || [])[1] + (/mission=15/.test(u) ? '+m15' : '')).join(' → ');
  t(/112\+m15/.test(seq), 'po „Wyślij”: przejście na następną pozycję (księżyc 112) z celem ekspedycji · ' + seq);
  t(!/sendFleet-clicked/.test(seq), 'skrypt nie klika „Wyślij”');
  // 54.886: skład jak w Cache Helper — próg wg gracza nr 1, Odkrywca ×3×prędkość, FŻ, przedmioty; min. progu; Pionier
  const K = await p.evaluate(() => { const A = window.__App, S = A.ExpeSend;
    localStorage.setItem('ogc_top1', JSON.stringify({ ts: Date.now(), score: 150000000 })); localStorage.setItem('ogc_expe_cls', 'discoverer'); localStorage.setItem('ogc_amort_speed', '8');
    localStorage.setItem('ogc_amort_lft', JSON.stringify({ ts: Date.now(), totals: { er: 10 }, cls: { discoverer: 20 } }));
    localStorage.setItem('ogc_expe_items', JSON.stringify({ ts: Date.now(), ids: ['83e5d5b5e3e6ba16eb73edd6731a25ed1feff8a1'] }));
    const c = S.cfg(); c.val = null; S.save(c); const a = S.calc();
    localStorage.setItem('ogc_expe_cls', 'collector'); localStorage.setItem('ogc_top1', JSON.stringify({ ts: Date.now(), score: 50000 })); localStorage.setItem('ogc_dt_cap', '1000000'); const b = S.calc();
    c.val = '50%'; S.save(c); localStorage.setItem('ogc_expe_cls', 'discoverer'); localStorage.setItem('ogc_top1', JSON.stringify({ ts: Date.now(), score: 150000000 })); localStorage.setItem('ogc_dt_cap', '100000'); const d = S.calc();
    c.val = null; S.save(c); return { a: a, b: b, d: d }; });
  const exA = Math.round(5e6 * 3 * 8 * 1.2 * 1.1 * 1.1);
  t(K.a.max === exA && K.a.n === Math.ceil(exA / 100000) && K.a.nNoPf === Math.ceil(exA / 2 / 100000), 'Odkrywca, gracz nr 1 150M, prędkość 8, FŻ +10%, klasa +20%, przedmiot +10% → ' + K.a.max + ' (= ' + exA + '), ' + K.a.n + ' DT, bez Pioniera ' + K.a.nNoPf);
  t(K.b.max === Math.round(5e5 * 2 * 1.1 * 1.1) && K.b.n === Math.ceil(125 / 3), 'Zbieracz, gracz nr 1 50k → ' + K.b.max + ' (FŻ +10%, przedmiot +10%); ładowność 1M, ale minimum progu 125/3 → ' + K.b.n + ' DT');
  t(K.d.max === Math.ceil(exA / 2), 'wartość „50%” → połowa wyliczonej: ' + K.d.max);
  // przyklejenie do strony: po przeciągnięciu i przewinięciu okienko jedzie ze stroną
  await p.evaluate(() => window.scrollTo(0, 0));
  const hd = await p.evaluate(() => { const r = document.querySelector('#ogc-expe-mini .ogc-em-head span:nth-child(2)').getBoundingClientRect(); return { x: r.left + 20, y: r.top + 5 }; });
  await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(700, 300, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(200);
  const a = await p.evaluate(() => { const e = document.getElementById('ogc-expe-mini'); return { pos: getComputedStyle(e).position, top: e.getBoundingClientRect().top }; });
  await p.evaluate(() => window.scrollTo(0, 200)); await p.waitForTimeout(100);
  const a2 = await p.evaluate(() => document.getElementById('ogc-expe-mini').getBoundingClientRect().top);
  t(a.pos === 'absolute' && Math.abs((a.top - a2) - 200) <= 1, 'przyklejone do strony: przewinięcie o 200 px przesuwa okienko · ' + JSON.stringify([a, a2]));
  t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
