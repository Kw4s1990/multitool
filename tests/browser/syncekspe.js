// Synchronizacja ekspedycji TYLKO z bieżącego dnia (App.Sync.expMerge): scalanie po id, pełniejszy rekord, odcięcie wczorajszych, osobne konteksty host|gracz.
const { chromium } = require('playwright'); const fs = require('fs'), crypto = require('crypto');
const script = fs.readFileSync(process.argv[2], 'utf8').replace('const App = {};', 'const App = window.__App = {};');
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="1"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="1:100:5"><meta name="ogame-planet-type" content="planet"></head><body><div id="planetList"><div class="smallplanet"><a class="planetlink" href="?cp=1"><span class="planet-koords">[1:100:5]</span></a></div></div><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
// serwer udający Workera (w pamięci), wspólny dla dwóch „urządzeń”
const DB = new Map(), calls = []; const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const srv = (path, bodyS) => {
  const b = JSON.parse(bodyS), a = path.slice(3); calls.push(a); const row = DB.get(b.aid), R = (status, j) => ({ status, body: JSON.stringify(j) });
  if (a === 'new') { if (row) return R(409, { error: 'konto o tej nazwie już istnieje' }); DB.set(b.aid, { wh: sha(b.wt), iv: b.iv, ct: b.ct, rev: 1 }); return R(200, { ok: true, rev: 1 }); }
  if (!row) return R(404, { error: 'nazwa albo hasło są błędne' });
  if (row.wh !== sha(b.wt)) return R(403, { error: 'nazwa albo hasło są błędne' });
  if (a === 'get') return R(200, { ok: true, iv: row.iv, ct: row.ct, rev: row.rev });
  if (a === 'put') { if (b.base !== row.rev) return R(409, { error: 'nowsza', rev: row.rev }); row.iv = b.iv; row.ct = b.ct; row.rev++; return R(200, { ok: true, rev: row.rev }); }
  if (a === 'del') { DB.delete(b.aid); return R(200, { ok: true }); }
  return R(404, {});
};
const ck = (p, sel) => p.waitForSelector(sel).then(() => p.evaluate(s => document.querySelector(s).click(), sel));   // klik programowy: układ panelu się zmienia, a testujemy logikę, nie trafianie myszą
const device = async b => {
  const ctx = await b.newContext({ viewport: { width: 1400, height: 950 } });
  await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
  await ctx.addInitScript(() => {
    window.GM_info = { script: { version: 't' } };
    window.GM_xmlhttpRequest = o => { if (!/\/s\/(new|get|put|del)$/.test(o.url)) return { abort() {} }; window.__srv(o.url.replace(/^https?:\/\/[^/]+/, ''), o.data).then(r => o.onload({ status: r.status, responseText: r.body })); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => new Function(window.__script)());
  });
  const p = await ctx.newPage(); await p.exposeFunction('__srv', async (path, data) => srv(path, data)); await p.addInitScript(s => { window.__script = s; }, script);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p;
};
const URL1 = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=1', URL2 = 'https://s2-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=1';
const PASS = 'bardzo-tajne-haslo';
// zapis historii i licznika do localStorage (JSON.stringify); dayOffset = dzień licznika względem dziś
const seed = (p, hist, msgIds, dayOffset) => p.evaluate(([h, ids, off]) => {
  const d = new Date(); d.setDate(d.getDate() + off);
  const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  localStorage.setItem('ogc_expe_history', JSON.stringify(h)); const m = {}; ids.forEach(i => { m[i] = 1; });
  localStorage.setItem('ogc_expe_count', JSON.stringify({ day: day, msgIds: m, legKeys: {} }));
}, [hist, msgIds, dayOffset || 0]);
const tsOf = (p, off, hh) => p.evaluate(([o, h]) => { const d = new Date(); d.setDate(d.getDate() + o); d.setHours(h, 0, 0, 0); return Math.floor(d / 1000); }, [off, hh]);
const rec = (ts, extra) => Object.assign({ ts, coords: '1:100:16', result: 'Znaleziono surowce', m: 1000, c: 500, d: 0, dm: 0, ships: { '202': 5 }, lost: {} }, extra || {});
const state = p => p.evaluate(() => { const S = window.__App.Sync, P = window.__App.Features.Passive, h = window.__App.Storage.get('ogc_expe_history', {}), c = JSON.parse(localStorage.getItem('ogc_expe_count') || 'null'), day = P._expeToday();
  return { all: Object.keys(h).sort(), today: Object.keys(h).filter(id => S._dayOf(h[id].ts) === day).sort(), ids: c ? Object.keys(c.msgIds).sort() : [], day: c && c.day, h }; });
const login = async (p, name, reg) => { await ck(p, '#ogc-sync-chip'); await p.waitForSelector('#ogc-dash-dlg #ogc-sy-name');
  if (reg) await ck(p, '#ogc-dash-dlg [data-a="t-reg"]'); await p.fill('#ogc-sy-name', name); await p.fill('#ogc-sy-pass', PASS); if (reg) await p.fill('#ogc-sy-pass2', PASS); await ck(p, '#ogc-dash-dlg [data-a="go"]');
  await p.waitForFunction(() => document.getElementById('ogc-sync-chip').textContent === 'sync ON' && window.__App.Sync._last > 0, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500); };
const cyc = async p => { await p.waitForFunction(() => !window.__App.Sync._busy, null, { timeout: 60000 }); await p.evaluate(() => window.__App.Sync.cycle(true)); await p.waitForFunction(() => !window.__App.Sync._busy, null, { timeout: 60000 }); await p.waitForTimeout(400); };
const withAcct = async (b, url, acct) => { const p = await device(b); await p.goto(url); await p.waitForTimeout(2000); await p.evaluate(a => localStorage.setItem('ogc_sync_acct', a), acct); await p.reload(); await p.waitForTimeout(2500); return p; };
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); }; const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const A = await device(b), B = await device(b);
  await A.goto(URL1); await A.waitForTimeout(2500); await B.goto(URL1); await B.waitForTimeout(2500);
  await login(A, 'Ekspe', true); await login(B, 'ekspe', false);
  t(await A.evaluate(() => !!window.__App.Sync.acct()) && await B.evaluate(() => !!window.__App.Sync.acct()), 'oba urządzenia zalogowane do tego samego konta');
  const acct = await A.evaluate(() => localStorage.getItem('ogc_sync_acct'));
  // ── scenariusz 1 ──
  const tA = await tsOf(A, 0, 1), yA = await tsOf(A, -1, 12);
  const r1 = rec(tA + 100), r2 = rec(tA + 200, { m: 0, c: 0, d: 7, result: 'Znaleziono DM' }), r3 = rec(tA + 300), ry = rec(yA), rb = rec(tA + 400, { coords: '1:100:17' });
  await seed(A, { '1001': r1, '1002': r2, '1003': r3, '1004': ry }, ['1001', '1002', '1003'], 0);
  await seed(B, { '1001': r1, '1005': rb }, ['1001', '1005'], 0);
  await cyc(A); await cyc(B); await cyc(A);
  const sA = await state(A), sB = await state(B);
  t(eq(sA.today, ['1001', '1002', '1003', '1005']) && eq(sB.today, ['1001', '1002', '1003', '1005']), 'sc.1: oba urządzenia mają 4 dzisiejsze wyniki · A=' + sA.today + ' B=' + sB.today);
  t(!sB.all.includes('1004') && sA.all.includes('1004'), 'sc.1: wczorajszy wynik nie przechodzi do B (i zostaje u A)');
  t(eq(sB.ids, ['1001', '1002', '1003', '1005']) && eq(sA.ids, ['1001', '1002', '1003', '1005']), 'sc.1: licznik ogc_expe_count.msgIds zgadza się z liczbą dzisiejszych (B=' + sB.ids + ', A=' + sA.ids + ')');
  t(eq(sB.h['1002'], r2) && eq(sA.h['1005'], rb), 'sc.1: rekordy przeniesione bez zmian');
  // ── scenariusz 2 ──
  const full = rec(tA + 500, { lost: { '204': 3 } }), lite = rec(tA + 500); delete lite.lost;
  await seed(A, { '1006': lite }, ['1006'], 0); await seed(B, { '1006': full }, ['1006'], 0);
  await cyc(B); await cyc(A); await cyc(B);
  const a2 = await state(A), b2 = await state(B);
  t(a2.h['1006'] && a2.h['1006'].lost && a2.h['1006'].lost['204'] === 3 && b2.h['1006'] && b2.h['1006'].lost && b2.h['1006'].lost['204'] === 3, 'sc.2: różniący się rekord — obie strony mają wersję pełniejszą (z lost) · A=' + JSON.stringify(a2.h['1006']) + ' B=' + JSON.stringify(b2.h['1006']));
  await seed(A, { '1007': full }, ['1007'], 0); await seed(B, { '1007': lite }, ['1007'], 0);
  await cyc(A); await cyc(B); await cyc(A);
  const b2b = await state(B), a2b = await state(A);
  t(b2b.h['1007'] && b2b.h['1007'].lost && b2b.h['1007'].lost['204'] === 3 && a2b.h['1007'] && a2b.h['1007'].lost && a2b.h['1007'].lost['204'] === 3, 'sc.2: wariant odwrotny — uboższy lokalny zastąpiony pełniejszym, pełny nie jest psuty');
  // ── scenariusz 3: zmiana dnia ──
  // C „żyje” jeszcze wczoraj (podmieniony _expeToday) i wysyła serwerowi sekcję z day = wczoraj
  const C = await withAcct(b, URL1, acct), yC = await tsOf(C, -1, 12);
  await C.evaluate(() => { const P = window.__App.Features.Passive, d = new Date(); d.setDate(d.getDate() - 1); const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); P._expeToday = () => y; });
  await seed(C, { '1008': rec(yC + 10), '1009': rec(yC + 20) }, ['1008', '1009'], -1);
  await cyc(C);
  const sC = await state(C); t(eq(sC.today, ['1008', '1009']), 'sc.3: urządzenie sprzed zmiany dnia traktuje swoje 2 wyniki jako „dzisiejsze” i wysyła sekcję z wczoraj');
  // D to normalne urządzenie (prawdziwy dziś); nie ma nic lokalnie, serwer ma sekcję z wczoraj
  const D = await withAcct(b, URL1, acct); await cyc(D); const sD = await state(D);
  t(sD.all.length === 0 && sD.today.length === 0 && sD.ids.length === 0, 'sc.3: serwerowa sekcja z wczoraj nie jest wciągana jako dzisiejsza · D=' + JSON.stringify(sD.all) + ' ids=' + sD.ids);
  // A przestawione na „po północy”: licznik z wczoraj, brak dzisiejszych w historii (ts na wczoraj)
  await seed(A, { '1001': rec(yA + 1), '1002': rec(yA + 2) }, ['1001', '1002'], -1); await cyc(A);
  const sA3 = await state(A);
  t(!sA3.all.includes('1008') && !sA3.all.includes('1009') && sA3.today.length === 0, 'sc.3: A po zmianie dnia (ts i licznik z wczoraj) nie dostaje wczorajszej sekcji z serwera jako dzisiejszej · A=' + sA3.all);
  t(sA3.day === (await A.evaluate(() => window.__App.Features.Passive._expeToday())) && sA3.ids.length === 0, 'sc.3: licznik A przestawiony na dzisiejszy dzień i wyzerowany (dzisiejszych brak)');
  // ── scenariusz 4: osobne konteksty host|gracz ──
  await seed(A, { '1001': r1, '1002': r2 }, ['1001', '1002'], 0); await cyc(A);
  const E = await withAcct(b, URL2, acct);
  const ctxE = await E.evaluate(() => window.__App.Sync._ctx()), ctxA = await A.evaluate(() => window.__App.Sync._ctx());
  await cyc(E); const sE = await state(E);
  t(ctxE !== ctxA && ctxE.startsWith('s2-pl') && sE.all.length === 0 && sE.ids.length === 0, 'sc.4: urządzenie na s2 z tym samym kontem nie dostaje ekspedycji z s1 · ctx=' + ctxE);
  const tE = await tsOf(E, 0, 3); await seed(E, { '1010': rec(tE + 50) }, ['1010'], 0); await cyc(E); await cyc(A);
  const sA4 = await state(A), sE2 = await state(E);
  t(!sA4.all.includes('1010') && eq(sE2.today, ['1010']), 'sc.4: ekspedycja z s2 nie przechodzi do s1, a s2 zachowuje własną');
  const errs = [A, B, C, D, E].reduce((x, p) => x.concat(p.errs), []); console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
