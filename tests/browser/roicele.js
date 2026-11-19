// v54.860: 🎯 „cel” w Zwrocie, cele same się odhaczają, znaczki zwrotu na stronach gry, „W budowie” usuwa ukończone (pusta skrzynka budowy).
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8'), version = (/@version\s+(\S+)/.exec(script) || [])[1];
const PL = [['111', '1:100:5', 'Alfa'], ['222', '2:200:8', 'Beta']];
const tiles = (comp) => comp !== 'supplies' ? '' : '<ul id="technologies">' + [[1, 30], [2, 25], [3, 22], [4, 28]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:60px; margin:4px"><span class="icon" style="position:absolute; left:0; top:0; width:80px; height:80px; background:#246"></span><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>';
const idleBox = (comp) => comp !== 'overview' ? '' : '<div id="productionboxbuildingcomponent"><table class="construction active"><tr><td class="idle">Nie budujesz obecnie żadnych budynków.</td></tr></table></div>'
  + '<div id="productionboxresearchcomponent"><table class="construction active"><tr><td>Plazma</td><td><time class="countdown buildingCountdown" data-end="' + (Math.floor(Date.now() / 1000) + 9000) + '">2h</time><a onclick="cancelresearch(122, 1, \'x\')">x</a></td></tr></table></div>';
const page = (comp, cp) => `<!doctype html><html><head><title>OGame</title>
<meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-player-name" content="Tester"><meta name="ogame-universe" content="s259-pl.ogame.gameforge.com">
<meta name="ogame-universe-speed" content="8"><meta name="ogame-universe-speed-fleet-peaceful" content="8"><meta name="ogame-planet-coordinates" content="${PL.find(p => p[0] === cp)[1]}"><meta name="ogame-planet-type" content="planet"><meta name="ogame-timestamp" content="${Math.floor(Date.now() / 1000)}"></head>
<body id="${comp}"><div id="left"><ul id="menuTable">${['overview', 'supplies', 'research', 'shipyard', 'fleetdispatch', 'galaxy', 'empire'].map(c => `<li><a class="menubutton" href="?page=ingame&component=${c}"><span class="textlabel">${c}</span></a></li>`).join('')}</ul></div>
<div id="resourcesbar"><div id="resources_metal" data-raw="1500000">1.500.000</div><div id="resources_crystal" data-raw="900000">900.000</div><div id="resources_deuterium" data-raw="400000">400.000</div><div id="resources_energy" data-raw="5000">5.000</div><div id="resources_darkmatter" data-raw="12000">12.000</div></div>
<div id="planetList">${PL.map(([id, c, n]) => `<div class="smallplanet" id="planet-${id}"><a class="planetlink" href="?page=ingame&component=overview&cp=${id}"><span class="planet-name">${n}</span><span class="planet-koords">[${c}]</span></a></div>`).join('')}</div>
<div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div><div id="middle"><div id="inhalt"><h2>${comp}</h2>${tiles(comp)}${idleBox(comp)}</div></div></body></html>`;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 1000 } }); const net = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().resourceType() !== 'document' && /ogame\.gameforge\.com$/.test(u.hostname)) net.push(r.request().method() + ' ' + (u.searchParams.get('component') || u.pathname));
    if (r.request().resourceType() !== 'document') return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }); });
  const now = Date.now();
  const seed = {
    ogc_amort_rs: { '[1:100:5]': { lvl: { 1: 30, 2: 25, 3: 22 }, mine: { m: 60000, c: 30000, d: 15000 }, rows: { 122: { lvl: 15, m: 9000, c: 3000, d: 1000 } }, efree: 500, ts: now - 86400000, name: 'Alfa' },
                    '[2:200:8]': { lvl: { 1: 34, 2: 28, 3: 24 }, mine: { m: 80000, c: 40000, d: 20000 }, rows: { 122: { lvl: 15, m: 12000, c: 4000, d: 1300 } }, efree: 500, ts: now - 86400000, name: 'Beta' } },
    ogc_goal_autoremove: false,      // 54.869: w tej części testu osiągnięte cele zostają z ✅ (automatyczne usuwanie — osobno na końcu)
    ogc_buffs: { items: [{ name: 'Brązowy Metal Booster', rarity: 'common', end: Math.floor(now / 1000) + 86400 * 5 }] },
    ogc_planet_ids: { '[1:100:5]': '111', '[2:200:8]': '222' }, ogc_research_levels: { plasma_tech: 15, astro: 9 },
    ogc_goals: [{ m: 1, c: 1, d: 1, preset: 'plasma_tech', lF: 14, lT: 15, multiplier: 1, name: 'Technologia Plazmowa (Poz. 14→15)' }, { m: 5, c: 5, d: 5, preset: 'astro', lF: 9, lT: 10, multiplier: 1, name: 'Astrofizyka (Poz. 9→10)' }],
    ogc_in_production_v1: { updatedAt: now, items: {
      '[1:100:5]|supplies|1': { coords: '[1:100:5]', component: 'supplies', id: '1', kind: 'building', fromLevel: 30, toLevel: 31, count: 0, m: 1, c: 1, d: 0, points: 1, name: 'Kopalnia metalu', seenAt: now - 3600000 },
      '[2:200:8]|supplies|2': { coords: '[2:200:8]', component: 'supplies', id: '2', kind: 'building', fromLevel: 28, toLevel: 29, count: 0, m: 1, c: 1, d: 0, points: 1, name: 'Kopalnia kryształu', seenAt: now - 3600000 },
      '[konto]|research|122': { coords: '[konto]', component: 'research', id: '122', kind: 'tech', fromLevel: 15, toLevel: 16, count: 0, m: 1, c: 1, d: 1, points: 1, name: 'Technologia Plazmowa', seenAt: now - 3600000 } } }
  };
  await ctx.addInitScript(([script, version, seed]) => {
    if (!sessionStorage.getItem('seeded')) { Object.keys(seed).forEach(k => localStorage.setItem(k, JSON.stringify(seed[k]))); sessionStorage.setItem('seeded', '1'); }
    window.GM_info = { script: { version, name: 'test' }, scriptHandler: 'Tampermonkey' }; window.GM_xmlhttpRequest = (o) => { setTimeout(() => o.onerror && o.onerror({ status: 0 }), 10); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => { new Function(script)(); });
  }, [script, version, seed]);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const LS = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
  // 1) Podgląd z pustą skrzynką budynków → kopalnia na Alfie znika; Beta (inna planeta) i badanie (skrzynka badań aktywna) zostają
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(4000);
  const ip = Object.keys(((await LS('ogc_in_production_v1')) || {}).items || {}).sort();
  console.log('W budowie po Podglądzie:', JSON.stringify(ip));
  const ipOk = JSON.stringify(ip) === JSON.stringify(['[2:200:8]|supplies|2', '[konto]|research|122']);
  // 1b) Imperium Surowce: bloki przeciągane myszą (jak grupy lotów) — kolejność zapamiętana
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b) b.click(); }); await p.waitForTimeout(1200);
  const blk0 = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-imp-block')).map(e => e.dataset.impKey));
  if (blk0.length >= 2) await p.dragAndDrop(`.ogc-imp-block[data-imp-key="${blk0[blk0.length - 1]}"]`, `.ogc-imp-block[data-imp-key="${blk0[0]}"]`, { targetPosition: { x: 40, y: 3 } });
  await p.waitForTimeout(900);
  const blk1 = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-imp-block')).map(e => e.dataset.impKey)), ord = await LS('ogc_imp_order');
  console.log('bloki Imperium Surowce:', JSON.stringify(blk0), '→ po przeciągnięciu:', JSON.stringify(blk1), '· zapis:', JSON.stringify(ord));
  const dndOk = blk0.length >= 2 && blk1[0] === blk0[blk0.length - 1] && blk1.length === blk0.length && Array.isArray(ord) && ord.indexOf(blk1[0]) < ord.indexOf(blk1[1]);
  // 1c) dotyk: przytrzymanie uchwytu ⠿ i przesunięcie w dół (jak na telefonie) — wraca poprzednia kolejność
  const tch = await p.evaluate(async () => {
    const bl = Array.from(document.querySelectorAll('.ogc-imp-block')); if (bl.length < 2) return 'mało bloków';
    const a = bl[0], z = bl[bl.length - 1], h = a.querySelector('.ogc-imp-handle'), ra = h.getBoundingClientRect(), rz = z.getBoundingClientRect();
    const T = (el, x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    const fire = (el, type, x, y) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [T(el, x, y)], changedTouches: [T(el, x, y)] }));
    const sl = (ms) => new Promise(r => setTimeout(r, ms));
    fire(h, 'touchstart', ra.left + 3, ra.top + 3); await sl(50);
    fire(h, 'touchmove', ra.left + 3, ra.top + 20); await sl(30);
    fire(h, 'touchmove', rz.left + 40, rz.bottom - 2); await sl(30);
    fire(h, 'touchend', rz.left + 40, rz.bottom - 2); await sl(400);
    return Array.from(document.querySelectorAll('.ogc-imp-block')).map(e => e.dataset.impKey);
  });
  console.log('po przeciągnięciu dotykiem:', JSON.stringify(tch));
  const touchOk = Array.isArray(tch) && tch[tch.length - 1] === blk1[0];
  // 2) Cele: plazma 14→15 przy plazmie 15 (a 15→16 w budowie, więc poz. 16) = osiągnięty (✅), Astrofizyka 9→10 przy 9 — nie
  await p.evaluate(() => { const g = document.getElementById('ogc-goal-btn-tb'); if (g) g.click(); }); await p.waitForTimeout(1500);
  const done1 = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-goal-done')).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  const open1 = await p.evaluate(() => document.querySelectorAll('.ogc-goal-item:not(.ogc-goal-done)').length);
  console.log('cele osiągnięte:', JSON.stringify(done1), '· pozostałe:', open1);
  const doneOk = done1.length === 1 && /Technologia Plazmowa/.test(done1[0]) && /osiągnięty \(poz\. 16\)/.test(done1[0]) && open1 >= 1;
  // 2b) zwiń Astrofizykę (2. cel), usuń osiągniętą plazmę (1. cel) → Astrofizyka nadal zwinięta (klucz = cel, nie numer pozycji)
  await p.evaluate(() => { const it = Array.from(document.querySelectorAll('.ogc-goal-item')).find(e => /Astrofizyka/.test(e.textContent)); it.querySelector('.ogc-collapse-goal-btn').click(); }); await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('.ogc-goal-done .ogc-del-goal-btn').click()); await p.waitForTimeout(800);
  const col = await p.evaluate(() => { const it = Array.from(document.querySelectorAll('.ogc-goal-item')).find(e => /Astrofizyka/.test(e.textContent)); return it ? it.querySelector('.ogc-collapse-goal-btn').textContent.trim() : '?'; });
  const goalsAfterDel = await LS('ogc_goals'); console.log('po usunięciu plazmy: celów', goalsAfterDel.length, '· Astrofizyka zwinięta:', col === '▶');
  const colOk = goalsAfterDel.length === 1 && col === '▶';
  // 3) Zwrot → 🎯 cel przy pierwszym wierszu rankingu; drugi raz się nie doda
  await p.evaluate(() => document.getElementById('ogc-amort-btn-tb').click()); await p.waitForTimeout(1500);
  await p.evaluate(() => { const t = document.querySelector('#ogc-amort .am-tab[data-t="rank"]'); if (t) t.click(); }); await p.waitForTimeout(800);
  const nBtn = await p.evaluate(() => document.querySelectorAll('#ogc-amort tr .am-goalbtn[data-goal]').length);
  const firstRow = await p.evaluate(() => { const r = document.querySelector('#ogc-amort tr.am-row'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; });
  await p.evaluate(() => document.querySelector('#ogc-amort .am-goalbtn[data-goal]').click()); await p.waitForTimeout(800);
  const after = await p.evaluate(() => ({ on: document.querySelectorAll('#ogc-amort tr .am-goalbtn.on').length, tab: (document.querySelector('#ogc-amort .am-tab.active') || {}).textContent }));
  const goals = await LS('ogc_goals'), g = goals[goals.length - 1];
  console.log('przyciski 🎯:', nBtn, '· 1. wiersz:', firstRow.slice(0, 80), '· nowy cel:', JSON.stringify(g), '· po kliknięciu:', JSON.stringify(after));
  const goalOk = nBtn > 3 && goals.length === 2 && g.roi && g.lT === g.lF + 1 && (g.m + g.c + g.d) > 0 && /\(Poz\. \d+→\d+\)/.test(g.name) && after.on === 1 && /Ranking/i.test(after.tab || '');
  // [v54.993] boczny panel: klik w 2. wiersz Rankingu → panel z jego nazwą, dalej zakładka Ranking; Kolejne kroki → panel kroku
  const r2 = await p.evaluate(() => { const r = Array.from(document.querySelectorAll('#ogc-amort tr.am-row')).slice(1).find(x => x.querySelector('.am-goalbtn')); const nm = r.children[2].firstChild.textContent.trim(); r.children[3].dispatchEvent(new MouseEvent('click', { bubbles: true })); return nm; }); await p.waitForTimeout(500);
  const side = await p.evaluate(() => ({ n: (document.querySelector('#ogc-amort .am-rk-side .n') || {}).textContent || '', tab: (document.querySelector('#ogc-amort .am-tab.active') || {}).textContent, sel: document.querySelectorAll('#ogc-amort tr.am-row.sel').length, act: Array.from(document.querySelectorAll('#ogc-amort .am-rk-side .act > *')).map(x => x.textContent), mini: document.querySelectorAll('#ogc-amort tr.am-row .am-goalbtn').length }));
  console.log('panel boczny:', r2, JSON.stringify(side));
  const sideOk = side.n.indexOf(r2) === 0 && /Ranking/i.test(side.tab || '') && side.sel === 1 && side.act.some(t => /Dodaj do Celów|W Celach/.test(t)) && side.act.some(t => /Zależności/.test(t)) && side.mini > 3;
  await p.evaluate(() => document.querySelector('#ogc-amort .am-tab[data-t="steps"]').click()); await p.waitForTimeout(800);
  await p.evaluate(() => { const r = document.querySelectorAll('#ogc-amort tr.am-row[data-si]')[2]; if (r) r.children[3].dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await p.waitForTimeout(500);
  const sst = await p.evaluate(() => ({ t: (document.querySelector('#ogc-amort .am-rk-side .t') || {}).textContent, tab: (document.querySelector('#ogc-amort .am-tab.active') || {}).textContent, side: (document.querySelector('#ogc-amort .am-rk-side') || {}).textContent || '' }));
  if (process.env.SHOT) await p.locator('#ogc-amort').screenshot({ path: process.env.SHOT });
  await p.evaluate(() => document.querySelector('#ogc-amort .am-tab[data-t="rank"]').click()); await p.waitForTimeout(500);
  const fit = await p.evaluate(() => { const ds = Array.from(document.querySelectorAll('#ogc-amort #am-body div[style*="overflow:auto"]')); return ds.every(d => d.scrollWidth <= d.clientWidth + 2); });
  console.log('panel kroku:', JSON.stringify(sst), '· mieści się bez przewijania w bok:', fit);
  const stepOk = sst.t === 'Krok 3' && /Kolejne kroki/i.test(sst.tab || '') && /Suma kosztów/.test(sst.side) && fit;
  // 4) Strona Surowce na Alfie: znaczki przy kafelkach z czołowej 10 (tylko kopalnie 1–3, nie elektrownia)
  // 54.866: współrzędne w wierszu to link — klik w 1. wiersz (Ekstraktor Deuteru, [1:100:5]) → Surowce tej planety, element wyróżniony ramką
  const plink = await p.evaluate(() => { const a = document.querySelector('#ogc-amort tr.am-row a.am-plink'); return a ? { href: a.getAttribute('href'), fid: a.getAttribute('data-fid'), t: a.textContent } : null; });
  console.log('link współrzędnych:', JSON.stringify(plink));
  await Promise.all([p.waitForNavigation(), p.evaluate(() => document.querySelector('#ogc-amort tr.am-row a.am-plink').click())]); await p.waitForTimeout(4500);
  const foc = await p.evaluate(() => ({ url: location.search, focus: Array.from(document.querySelectorAll('li.ogc-amort-focus')).map(li => li.getAttribute('data-technology')), outline: (() => { const li = document.querySelector('li[data-technology="3"]'), fr = document.querySelector('.ogc-amort-focus-frame'); if (!li || !fr) return '';
      const a = fr.getBoundingClientRect(), all = [li].concat(Array.from(li.querySelectorAll('*'))).filter(e => !e.classList.contains('ogc-roi-badge')).map(e => e.getBoundingClientRect()).filter(q => q.width > 1 && q.height > 1);
      return all.every(q => q.left >= a.left - 0.5 && q.top >= a.top - 0.5 && q.right <= a.right + 0.5 && q.bottom <= a.bottom + 0.5) ? 'solid-cover' : 'partial'; })() }));
  console.log('po kliknięciu:', JSON.stringify(foc));
  const linkOk = plink && /component=supplies&cp=111/.test(plink.href) && plink.fid === '3' && plink.t === '[1:100:5]' && /component=supplies&cp=111/.test(foc.url) && foc.focus.join(',') === '3' && foc.outline === 'solid-cover';   // 54.878: ramka obejmuje cały kafelek
  const badges = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-roi-badge')).map(b => b.closest('li').getAttribute('data-technology') + ':' + b.textContent + ' [' + b.title.slice(0, 40) + ']'));
  console.log('znaczki na Surowcach (Alfa):', JSON.stringify(badges));
  // 54.867: kolejność tylko wśród kopalń TEJ planety: deuter (15 d) 🏆 1, kryształ (62 d) 2, metal (70 d) 3
  // 54.878: znaczki w prawym górnym rogu kafelka (lewy zasłaniał przycisk ulepszenia gry)
  const right = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-roi-badge')).every(b => b.style.right === '1px' && !b.style.left));
  const badgeOk = right && JSON.stringify(badges.map(x => x.split(' [')[0]).sort()) === JSON.stringify(['1:3', '2:2', '3:🏆 1']) && badges.every(x => /\[Na tej planecie: miejsce \d/.test(x));
  // 5) Cel z Zwrotu się odhacza, gdy poziom wzrośnie (świeży poziom z Imperium / strony)
  if (g && g.roi) await p.evaluate((r) => { const f = JSON.parse(localStorage.getItem('ogc_amort_fresh') || '{}'); const c = f[r.p] = f[r.p] || {};
    if (r.type === 'mine') { c.mines = Object.assign({}, c.mines, { [r.id]: r.to }); c.minesTs = Date.now(); } else if (r.type === 'plasma') { const rl = JSON.parse(localStorage.getItem('ogc_research_levels')); rl.plasma_tech = r.to; localStorage.setItem('ogc_research_levels', JSON.stringify(rl)); }
    localStorage.setItem('ogc_amort_fresh', JSON.stringify(f)); }, g.roi);
  await p.goto('https://s259-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(3500);
  await p.evaluate(() => { const b = document.getElementById('ogc-goal-btn-tb'); if (b) b.click(); }); await p.waitForTimeout(1500);
  const done2 = await p.evaluate(() => document.querySelectorAll('.ogc-goal-done').length);
  console.log('cele osiągnięte po wzroście poziomu:', done2, `(${g && g.roi && g.roi.type})`);
  const done2Ok = done2 === 1;
  // 54.868: klik w nazwę celu z Zwrotu → karta z tym elementem na planecie celu (ramka); ręczny cel (Astrofizyka) też ma link
  const goals2 = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-goal-go')).map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)));
  await Promise.all([p.waitForNavigation(), p.evaluate(() => Array.from(document.querySelectorAll('.ogc-goal-go')).find(e => /Ekstraktor/.test(e.textContent)).click())]); await p.waitForTimeout(3000);
  const go2 = await p.evaluate(() => ({ url: location.search, focus: Array.from(document.querySelectorAll('li.ogc-amort-focus')).map(li => li.getAttribute('data-technology')) }));
  console.log('cele z linkiem:', JSON.stringify(goals2), '· po kliknięciu celu:', JSON.stringify(go2));
  const goGoalOk = goals2.length === 2 && /component=supplies&cp=111/.test(go2.url) && go2.focus.join(',') === '3';
  const posts = net.filter(x => /^POST/.test(x)); console.log('zapytania do gry:', JSON.stringify([...new Set(net)].slice(0, 6)), '· błędy:', JSON.stringify(errs.slice(0, 3)));
  const ok = ipOk && dndOk && touchOk && colOk && linkOk && doneOk && goalOk && badgeOk && done2Ok && goGoalOk && !posts.length && !errs.length;
  if (!sideOk || !stepOk) console.log('✖ panel boczny Zwrotu', sideOk, stepOk);
  console.log(ok && sideOk && stepOk ? 'OK' : `✖ (W budowie ${ipOk}, przeciąganie ${dndOk}, dotyk ${touchOk}, zwinięcie ${colOk}, link ${linkOk}, odhaczanie ${doneOk}, 🎯 ${goalOk}, znaczki ${badgeOk}, odhaczanie po wzroście ${done2Ok}, klik celu ${goGoalOk})`); await b.close(); process.exit(ok && sideOk && stepOk ? 0 : 1);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
