// v54.901: klikalne „surowce są” / „Cel osiągnięty!” / wiersze podsumowania Celów → budynek na planecie celu albo wypełnienie wysyłki.
const { chromium } = require('playwright'); const fs = require('fs');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const page = (comp, cp) => {
  const coords = cp === '222' ? '2:200:8' : '1:100:5';
  const tiles = comp === 'supplies' ? '<ul id="producers">' + [[1, 30], [2, 25], [3, 22]].map(([id, l]) => `<li class="technology" data-technology="${id}" style="display:inline-block; position:relative; width:80px; height:80px; margin:4px; background:#246"><span class="level" data-value="${l}">${l}</span></li>`).join('') + '</ul>'
    : comp === 'shipyard' ? '<ul id="technologies"><li class="technology" data-technology="219" style="display:inline-block; position:relative; width:80px; height:80px; background:#246"><span class="amount" data-value="380">380</span></li></ul>'
    : comp === 'fleetdispatch' ? '<ul id="technologies"><li class="technology" data-technology="203"><input type="text" class="amount" value=""></li></ul><div id="fleet2" style="display:none"><input id="metal"><input id="crystal"><input id="deuterium"></div><a id="continueToFleet2" href="#" onclick="document.getElementById(\'fleet2\').style.display=\'block\'; return false">Dalej</a><a id="sendFleet" href="#" onclick="window.__sent = true; return false">Wyślij</a>' : '';
  return `<!doctype html><html><head><meta name="ogame-planet-id" content="${cp}"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="${coords}"><meta name="ogame-planet-type" content="planet"></head><body style="background:#111"><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=111"><span class="planet-koords">[1:100:5]</span></a></div><div class="smallplanet"><a class="planetlink" href="?cp=222"><span class="planet-koords">[2:200:8]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div>${tiles}</body></html>`; };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } }); const posts = [], navs = [];
  await ctx.route('**/*', r => { const u = new URL(r.request().url()); if (r.request().method() === 'POST') posts.push(u.pathname + u.search); if (r.request().resourceType() === 'document') navs.push(u.search);
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: page(u.searchParams.get('component') || 'overview', u.searchParams.get('cp') || '111') }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.addInitScript((script) => { window.GM_info = { script: { version: 't' } }; window.GM_xmlhttpRequest = () => ({ abort() {} });
    if (!localStorage.getItem('ogc_planet_ids')) { localStorage.setItem('ogc_planet_ids', JSON.stringify({ '[1:100:5]': '111', '[2:200:8]': '222' }));
      localStorage.setItem('ogc_planet_resources', JSON.stringify({ '[1:100:5]': { m: 1e6, c: 1e6, d: 0, name: 'Alfa' }, '[2:200:8]': { m: 5e9, c: 5e9, d: 1e9, name: 'Beta' } })); localStorage.setItem('ogc_dt_cap', '25000'); }
    document.addEventListener('DOMContentLoaded', () => new Function(script)()); }, script);
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const base = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=';
  let bad = 0; const t = (ok, m) => { console.log((ok ? '✔ ' : '✖ ') + m); if (!ok) bad++; };
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const P = window.__App.Features.Passive, mk = (pl, from, to) => { const x = P.ipCostLevels('c_mine', from, to); return { name: 'Kopalnia kryształu (Poz. ' + from + ' → ' + to + ')', preset: 'c_mine', lF: from, lT: to, m: Math.round(x.m), c: Math.round(x.c), d: Math.round(x.d || 0), planet: pl, roi: { type: 'mine', id: 2, p: '', to: to } }; };
    localStorage.setItem('ogc_goals', JSON.stringify([mk('[1:100:5]', 25, 30), mk('[2:200:8]', 20, 22)])); });
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(300);
  const rows = await p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-row')).map(r => r.dataset.act + ':' + r.textContent.replace(/\s+/g, ' ').trim()));
  const hl = await p.evaluate(() => { const G = window.__App.GoalPlus; G.selectP('[2:200:8]', 'card'); const c = [...document.querySelectorAll('.ogc-gp-card')]; return c.filter(x => x.classList.contains('ogc-gp-hl')).map(x => x.dataset.p); });
  await p.evaluate(async () => { for (let i = 0; i < 3 && window.__App.State.isStatsOpen; i++) { const b = document.getElementById(i ? 'ogc-stats-btn-tb' : 'ogc-goal-btn-tb') || document.getElementById('ogc-stats-btn-tb'); if (b) b.click(); await new Promise(r => setTimeout(r, 500)); } }); await p.waitForTimeout(800);
  const closed0 = await p.evaluate(() => !window.__App.State.isStatsOpen); await p.evaluate(() => window.__App.GoalPlus.selectP('[2:200:8]', 'card')); await p.waitForTimeout(2500);
  const reopen = await p.evaluate(() => ({ open: !!window.__App.State.isStatsOpen, hl: [...document.querySelectorAll('.ogc-gp-card.ogc-gp-hl')].filter(c => c.offsetParent !== null).map(c => c.dataset.p), cards: [...document.querySelectorAll('.ogc-gp-card')].map(c => c.dataset.p + (c.offsetParent !== null ? '+' : '-') + (c.classList.contains('ogc-gp-hl') ? 'H' : '')), sel: window.__App.GoalPlus._selP(), hid: (() => { const c = document.querySelector('.ogc-gp-card'); const o = []; for (let e = c; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || e.classList.contains('collapsed')) o.push((e.id || e.className || e.tagName).toString().slice(0, 40) + ':' + s.display); } return o; })(), tg: window.__App.TbGroups ? [window.__App.TbGroups.on(), window.__App.TbGroups.sub(), window.__App.TbGroups.cur()] : null }));
  t(closed0 && reopen.open && reopen.hl.join() === '[2:200:8]', '[55.102] 🎯 przy planecie przy zamkniętym panelu: otwiera Cele i podświetla cel ' + JSON.stringify({ closed0, reopen }));
  navs.length = 0; await p.evaluate(() => { document.querySelectorAll('.ogc-gp-row').forEach(r => r.click()); const b = document.querySelector('.ogc-gp-tr'); if (b) b.click(); }); await p.waitForTimeout(1200);
  t(navs.length === 0, '[55.101] klik w wiersz celu i pasek dowozu NIE przenosi (tylko przyciski) · ' + JSON.stringify(navs));
  t(hl.length === 1 && hl[0] === '[2:200:8]', '[55.098] wybór celu: ramka tylko na karcie wybranej planety ' + JSON.stringify(hl));
  t(rows.some(r => /^go:🪐 Beta/.test(r) && /surowce są/.test(r)) && rows.some(r => /^fill:🪐 Alfa/.test(r)), 'wiersze: Beta „surowce są” → przejście, Alfa z brakami i dowozem → wypełnij · ' + JSON.stringify(rows));
  { const r = await p.evaluate(() => { const row = Array.from(document.querySelectorAll('.ogc-gp-row')).find(x => x.dataset.act === 'go'), g = row && row.querySelector('.ogc-gp-go'), a = row && row.querySelector('.ogc-gp-fill[data-kind="all"]'); return { go: !!g, all: !!a, same: !!(g && a && g.parentElement === a.parentElement), n: a ? +a.dataset.n : 0, m: a ? +a.dataset.m : 0, to: a ? a.dataset.to : '' }; });
    t(r.go && r.all && r.same && r.n > 0 && r.m > 0, '[55.258] „Wyślij całość” obok „Przejdź do budowy”, także gdy surowców nie brakuje · ' + JSON.stringify(r)); }
  navs.length = 0; await Promise.all([p.waitForNavigation(), p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-row')).find(r => r.dataset.act === 'go').querySelector('.ogc-gp-go').click())]); await p.waitForTimeout(800);
  t(navs.some(u => /component=supplies/.test(u) && /cp=222/.test(u)), 'klik „surowce są” → Surowce na planecie celu (Beta, cp=222) · ' + navs.join(' '));
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(1200); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(300);
  navs.length = 0; await Promise.all([p.waitForNavigation(), p.evaluate(() => Array.from(document.querySelectorAll('.ogc-gp-row')).find(r => r.dataset.act === 'fill').closest('.ogc-gp-card').querySelector('.ogc-gp-fill:not(.ogc-gp-tr)').click())]); await p.waitForTimeout(800);
  t(navs.some(u => /component=fleetdispatch/.test(u) && /mission=3/.test(u) && /cp=222/.test(u)), 'klik wiersza z brakami → wypełnienie wysyłki z Bety na Alfę · ' + navs.join(' '));
  await p.goto(base + 'overview&cp=111'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const R = JSON.parse(localStorage.getItem('ogc_planet_resources')); Object.keys(R).forEach(k => { R[k].ts = Date.now(); }); localStorage.setItem('ogc_planet_resources', JSON.stringify(R)); window.__App.Features.Passive.rebuildEmpireTotals(); });
  await p.evaluate(() => { const b = document.getElementById('ogc-stats-btn-tb'); if (b && !window.__App.State.isStatsOpen) b.click(); }); await p.waitForTimeout(1200); await p.evaluate(() => window.__App.UI._renderStatsImpl()); await p.waitForTimeout(300);
  const card = await p.evaluate(() => { const el = Array.from(document.querySelectorAll('.ogc-goal-go')).find(x => /Surowce są|surowce są/.test(x.textContent)); return el ? el.textContent.trim() : ''; });
  const pc = await p.evaluate(() => { const c = i => { const el = document.querySelector('.ogc-goal-item[data-goal-idx="' + i + '"]'); return el ? el.textContent.replace(/\s+/g, ' ') : ''; }; return { a: c(0), b: c(1) }; });
  t(!/✅ Surowce są/.test(pc.a) && /M 1\.0%/.test(pc.a) && /✅ Surowce są/.test(pc.b), 'karta liczy surowce PLANETY celu: Alfa (pula konta wystarcza, planeta nie) bez „Surowce są”, Beta ✅ · A: ' + pc.a.slice(0, 160) + ' | B: ' + pc.b.slice(0, 120));
  t(/Surowce są|surowce są/.test(card), 'na karcie celu „Cel osiągnięty!” / „surowce są” klikalne · ' + card);
  if (card) { navs.length = 0; await Promise.all([p.waitForNavigation(), p.evaluate(() => Array.from(document.querySelectorAll('.ogc-goal-go')).find(x => /Surowce są|surowce są/.test(x.textContent)).click())]); await p.waitForTimeout(600);
    t(navs.some(u => /component=supplies/.test(u) && /cp=(111|222)/.test(u)), 'klik na karcie → Surowce na planecie celu · ' + navs.join(' ')); }
  t(!posts.length, 'bez POST do gry'); t(!errs.length, 'błędy: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(bad ? '✖ niezgodnych: ' + bad : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e.message); process.exit(1); });
