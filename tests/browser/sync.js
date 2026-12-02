// [55.119] Synchronizacja między urządzeniami: sync ON/OFF w nagłówku (bez monitów, dopóki sam nie klikniesz), konto (załóż / zaloguj), szyfrowanie, scalanie, 15 min.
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
    window.GM_info = { script: { version: 't' } }; window.__gmv = {}; window.GM_getValue = (k, d) => (k in window.__gmv ? window.__gmv[k] : d); window.GM_setValue = (k, v) => { window.__gmv[k] = v; }; window.GM_deleteValue = k => { delete window.__gmv[k]; };
    window.GM_xmlhttpRequest = o => { if (!/\/s\/(new|get|put|del)$/.test(o.url)) return { abort() {} }; window.__srv(o.url.replace(/^https?:\/\/[^/]+/, ''), o.data).then(r => o.onload({ status: r.status, responseText: r.body })); return { abort() {} }; };
    document.addEventListener('DOMContentLoaded', () => new Function(window.__script)());
  });
  const p = await ctx.newPage(); await p.exposeFunction('__srv', async (path, data) => srv(path, data)); await p.addInitScript(s => { window.__script = s; }, script);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); return p;
};
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); };
  const A = await device(b), B = await device(b), URL = 'https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=1';
  await A.goto(URL); await A.waitForTimeout(2500);
  const chip = p => p.evaluate(() => { const c = document.getElementById('ogc-sync-chip'); return c ? c.textContent : null; });
  t((await chip(A)) === 'sync OFF', 'bez konta: w nagłówku „sync OFF”');
  t(!(await A.evaluate(() => !!document.getElementById('ogc-dash-dlg'))) && calls.length === 0, 'bez konta: żadnego okna ani zapytań do serwera, dopóki sam nie klikniesz');
  t(await A.evaluate(() => window.__App.Sync.EVERY === 900000), 'automatyczna synchronizacja co 15 minut');
  await ck(A, '#ogc-sync-chip'); await A.waitForSelector('#ogc-dash-dlg #ogc-sy-name'); t(true, 'klik w sync otwiera okienko logowania');
  await ck(A, '#ogc-dash-dlg [data-a="t-reg"]'); await A.fill('#ogc-sy-name', 'Kwas'); await A.fill('#ogc-sy-pass', 'krotkie'); await A.fill('#ogc-sy-pass2', 'krotkie'); await ck(A, '#ogc-dash-dlg [data-a="go"]');
  t(/10 znaków/.test(await A.textContent('#ogc-sy-err')) && DB.size === 0, 'za krótkie hasło: komunikat, konto nie powstaje');
  await A.evaluate(() => { localStorage.setItem('ogc_exp_per', '3'); localStorage.setItem('ogc_hide_clock', 'true'); });
  await A.fill('#ogc-sy-pass', 'bardzo-tajne-haslo'); await A.fill('#ogc-sy-pass2', 'bardzo-tajne-haslo'); await ck(A, '#ogc-dash-dlg [data-a="go"]');
  await A.waitForFunction(() => document.getElementById('ogc-sync-chip').textContent === 'sync ON', null, { timeout: 40000 }).catch(() => {});
  t(await A.evaluate(() => !localStorage.getItem('ogc_sync_acct') && !!window.__gmv.ogc_sync_acct && !!window.__App.Sync.acct()), '[55.135] klucz konta w pamięci skryptu (GM), nie w localStorage gry');
  t((await chip(A)) === 'sync ON' && DB.size === 1, 'założone konto: „sync ON”, na serwerze jeden blob');
  await A.waitForFunction(() => window.__App.Sync._last > 0, null, { timeout: 15000 }).catch(() => {}); await A.waitForTimeout(500);
  const row = [...DB.values()][0];
  t(row && !/ogc_exp_per|bardzo|Kwas/i.test(row.ct + row.iv) && !/ogc_exp_per/.test(Buffer.from(row.ct, 'base64').toString('latin1')), 'serwer widzi tylko szyfrogram (brak kluczy ani wartości jawnym tekstem)');
  // drugie urządzenie: złe hasło, potem dobre; serwer wygrywa przy pierwszej synchronizacji
  await B.goto(URL); await B.waitForTimeout(2500);
  await B.evaluate(() => { localStorage.setItem('ogc_exp_per', '1'); localStorage.setItem('ogc_auto_queue', 'true'); });
  await ck(B, '#ogc-sync-chip'); await B.fill('#ogc-sy-name', 'kwas'); await B.fill('#ogc-sy-pass', 'zle-haslo-zle-haslo'); await ck(B, '#ogc-dash-dlg [data-a="go"]');
  await B.waitForFunction(() => /błędne/.test((document.getElementById('ogc-sy-err') || {}).textContent || ''), null, { timeout: 40000 }).catch(() => {});
  t(/błędne/.test(await B.textContent('#ogc-sy-err')) && !(await B.evaluate(() => localStorage.getItem('ogc_sync_acct'))), 'złe hasło: komunikat, nie zalogowano');
  await B.fill('#ogc-sy-pass', 'bardzo-tajne-haslo'); await ck(B, '#ogc-dash-dlg [data-a="go"]');
  await B.waitForFunction(() => window.__App.Sync._last > 0 && localStorage.getItem('ogc_exp_per') === '3', null, { timeout: 45000 }).catch(() => {});
  const vb = await B.evaluate(() => ({ per: localStorage.getItem('ogc_exp_per'), hide: localStorage.getItem('ogc_hide_clock'), q: localStorage.getItem('ogc_auto_queue'), chip: document.getElementById('ogc-sync-chip').textContent }));
  t(vb.per === '3' && vb.hide === 'true' && vb.chip === 'sync ON', 'drugie urządzenie po zalogowaniu dostaje ustawienia z serwera · ' + JSON.stringify(vb));
  t(vb.q === 'true', 'ustawienie tylko lokalne (nowe dla serwera) zostaje i jest wysyłane');
  // zmiana na B → A (cykl ręczny)
  await B.evaluate(() => { localStorage.setItem('ogc_exp_per', '2'); return window.__App.Sync.cycle(true); }); await B.waitForTimeout(1500);
  await A.evaluate(() => window.__App.Sync.cycle(true)); await A.waitForTimeout(1500);
  const pa = await A.evaluate(() => ({ per: localStorage.getItem('ogc_exp_per'), q: localStorage.getItem('ogc_auto_queue') }));
  t(pa.per === '2' && pa.q === 'true', 'zmiana z B trafia do A po synchronizacji · ' + JSON.stringify(pa));
  // [55.146] przypomnienie „ZAWRÓĆ O”: ustawione na B trafia na A (także do pamięci panelu), usunięcie na A wraca do B
  const rclk = Math.floor(Date.now() / 1000) + 7200;
  await B.evaluate((c) => { const S = window.__App; S.State.recallTargets['777_O'] = { clickUnix: c, targetUnix: c + 600 }; S.Storage.set('ogame_recall_timers', S.State.recallTargets); return S.Sync.cycle(true); }, rclk); await B.waitForTimeout(1500);
  await A.evaluate(() => window.__App.Sync.cycle(true)); await A.waitForTimeout(1500);
  const ra = await A.evaluate(() => ({ ls: JSON.parse(localStorage.getItem('ogame_recall_timers') || '{}'), mem: window.__App.State.recallTargets }));
  t(ra.ls['777_O'] && ra.ls['777_O'].clickUnix === rclk && ra.ls['777_O'].targetUnix === rclk + 600 && ra.mem['777_O'] && ra.mem['777_O'].clickUnix === rclk, 'przypomnienie o zawróceniu floty z B trafia do A (Storage i pamięć panelu) · ' + JSON.stringify(ra));
  await A.evaluate(() => { const S = window.__App; delete S.State.recallTargets['777_O']; S.Storage.set('ogame_recall_timers', S.State.recallTargets); return S.Sync.cycle(true); }); await A.waitForTimeout(1500);
  await B.evaluate(() => window.__App.Sync.cycle(true)); await B.waitForTimeout(1500);
  const rb = await B.evaluate(() => ({ ls: JSON.parse(localStorage.getItem('ogame_recall_timers') || '{}'), mem: window.__App.State.recallTargets }));
  t(!rb.ls['777_O'] && !rb.mem['777_O'], 'usunięcie przypomnienia (✕) na A znika też na B · ' + JSON.stringify(rb));
  t(await A.evaluate(() => window.__App.Sync.CATS.some(c => c[0] === 'recall') && window.__App.Sync.catOf('ogame_recall_timers') === 'recall'), 'przypomnienia o zawróceniu mają własną grupę do wyłączenia w oknie synchronizacji');
  // wyłączenie
  await ck(A, '#ogc-sync-chip'); await A.waitForSelector('#ogc-dash-dlg [data-a="toggle"]'); await ck(A, '#ogc-dash-dlg [data-a="toggle"]'); await A.waitForTimeout(300);
  t((await chip(A)) === 'sync OFF', 'Wyłącz: „sync OFF” (konto zostaje)');
  await A.evaluate(() => { const s = window.__App.Sync, a = s.acct(); window.__gmv = {}; localStorage.setItem('ogc_sync_acct', JSON.stringify(a)); window.__mig = s.acct(); });
  t(await A.evaluate(() => !!window.__mig && !localStorage.getItem('ogc_sync_acct') && !!window.__gmv.ogc_sync_acct), '[55.135] konto ze starego localStorage przenosi się do pamięci skryptu');
  const errs = A.errs.concat(B.errs); console.log(errs.length ? 'BŁĘDY: ' + errs.join(' | ') : 'brak błędów JS'); if (errs.length) bad++;
  console.log(bad ? 'BŁĄD' : 'OK'); await b.close(); process.exit(bad ? 1 : 0);
})();
