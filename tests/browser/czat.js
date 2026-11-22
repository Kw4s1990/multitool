// v55.025: Czat MT (osobny skrypt czat/OGame_MT_Czat.user.js) — kilku graczy przez PRAWDZIWY kod serwera (tools/czat-worker/worker.js, SQLite w pamięci).
//   Alfa ma MultiTool (most: 💬 w Narzędziach, „+ do Celów”), pozostali tylko czat. Szyfrowanie, lista osób, prywatne, udostępnianie, dymek, inny kod = inny pokój.
//   Użycie: node tests/browser/czat.js czat/OGame_MT_Czat.user.js OGame_Live_Monitor_PRO.user.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { DatabaseSync } = require('node:sqlite');
const czat = fs.readFileSync(process.argv[2], 'utf8'), mt = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8').replace('const App = {};', 'const App = window.__App = {};') : '';
const html = '<!doctype html><html><head><meta name="ogame-planet-id" content="111"><meta name="ogame-player-id" content="900"><meta name="ogame-planet-coordinates" content="4:39:8"><meta name="ogame-planet-name" content="Gorgon"><meta name="ogame-planet-type" content="planet"></head><body><div id="eventboxContent"><table id="eventContent"><tbody></tbody></table></div></body></html>';
const fakeSql = () => { const db = new DatabaseSync(':memory:'); return { exec(q, ...p) { let rows = []; if (p.length === 0 && q.trim().replace(/;\s*$/, '').includes(';')) db.exec(q); else { const st = db.prepare(q); rows = /^\s*(SELECT|INSERT[\s\S]*RETURNING)/i.test(q) ? st.all(...p) : (st.run(...p), []); } rows = rows.map(r => ({ ...r })); return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() }; } }; };
(async () => {
  const W = await import(pathToFileURL(path.join(__dirname, '..', '..', 'tools', 'czat-worker', 'worker.js')).href);
  let shift = 0; const rooms = new Map(), stored = [];
  const env = { CHAT: { idFromName: n => ({ name: n }), get: id => { if (!rooms.has(id.name)) { const r = new W.ChatRoom({ storage: { sql: fakeSql() } }, {}); r.now = () => Date.now() + shift; rooms.set(id.name, r); } const r = rooms.get(id.name); return { fetch: q => r.fetch(q) }; } } };
  const b = await chromium.launch(); let bad = 0; const t = (ok, m) => { if (!ok) bad++; console.log((ok ? '✔ ' : '✖ ') + m); }; const errs = [];
  const user = async (nick, code, withMT) => {
    const ctx = await b.newContext();
    await ctx.route('**/*', r => r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: html }) : r.fulfill({ status: 404, body: '' }));
    await ctx.exposeFunction('__chatFetch', async (url, data) => { if (/\/send$/.test(url)) stored.push(data); const res = await W.default.fetch(new Request(url, { method: 'POST', body: data, headers: { 'Content-Type': 'application/json' } }), env); return { status: res.status, text: await res.text() }; });
    await ctx.addInitScript(([czat, mt, nick, code]) => {
      localStorage.setItem('mtczat_cfg', JSON.stringify({ server: 'https://mt-czat.test.workers.dev', code: code, nick: nick }));
      window.GM_info = { script: { version: 't' } };
      window.GM_xmlhttpRequest = o => { if (!/workers\.dev/.test(o.url)) return { abort() {} }; window.__chatFetch(o.url, o.data).then(r => o.onload({ status: r.status, responseText: r.text })).catch(() => o.onerror && o.onerror()); return { abort() {} }; };
      document.addEventListener('DOMContentLoaded', () => { if (mt) new Function(mt)(); setTimeout(() => new Function(czat)(), 50); }); }, [czat, withMT ? mt : '', nick, code]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(nick + ': ' + e.message));
    await p.goto('https://s1-pl.ogame.gameforge.com/game/index.php?page=ingame&component=overview&cp=111'); await p.waitForTimeout(1800); return p;
  };
  const C_ = 'window.__MtCzat.Chat';
  const A = await user('Alfa', 'TEST-KOD-1234', true), B = await user('Beta', 'TEST-KOD-1234', false), C = await user('Gamma', 'TEST-KOD-1234', false), D = await user('Obcy', 'INNY-KOD-9999', false);
  const poll = p => p.evaluate(() => window.__MtCzat.Chat.poll());
  for (const p of [A, B, C, D]) await poll(p);
  await A.evaluate(() => window.__MtCzat.Chat.open()); await A.waitForTimeout(400);
  await A.fill('#ch-text', 'Cześć, lecą 3 floty'); await A.press('#ch-text', 'Enter'); await A.waitForTimeout(600);
  await A.click('#ogc-chat [data-chshare="coords"]'); await A.waitForTimeout(600);
  await poll(B); await poll(C); await poll(D);
  const vb = await B.evaluate(() => window.__MtCzat.Chat.msgs.map(m => m.p));
  t(vb.length === 2 && vb[0].text === 'Cześć, lecą 3 floty' && vb[1].t === 'coords' && vb[1].c === '[4:39:8]', 'Beta odczytuje wiadomość i udostępnione współrzędne Alfy · ' + JSON.stringify(vb));
  t(stored.length >= 2 && stored.every(s => !/Cze|4:39:8|Alfa/.test(s)), 'serwer dostaje tylko szyfrogram (bez treści, współrzędnych i nicku)');
  t(await D.evaluate(() => window.__MtCzat.Chat.msgs.length) === 0, 'inny kod czatu = inny pokój (Obcy nic nie widzi)');
  const fab = await B.evaluate(() => { const f = document.getElementById('ogc-chat-fab'), p = document.getElementById('ogc-chat-pop'); return { fab: !!f, n: f && (f.querySelector('.ogc-chat-n') || {}).textContent, pop: p ? p.textContent : '' }; });
  t(fab.fab && fab.n === '2' && /Alfa:/.test(fab.pop) && /4:39:8/.test(fab.pop), 'bez MultiToola: pływający dymek 💬 z licznikiem 2 i podgląd „Alfa: 📍 [4:39:8]” · ' + JSON.stringify(fab));
  const mtBtn = await A.evaluate(() => !!document.getElementById('ogc-chat-btn-tb') && document.documentElement.getAttribute('data-mt-most') === '1');
  t(mtBtn && !(await B.evaluate(() => !!document.getElementById('ogc-chat-btn-tb'))), 'z MultiToolem: przycisk 💬 w Narzędziach (Alfa); bez MT go nie ma (Beta)');
  await A.evaluate(() => { window.__MtCzat.Chat.close(); document.getElementById('ogc-chat-btn-tb').click(); }); await A.waitForTimeout(300);
  t(await A.evaluate(() => window.__MtCzat.Chat.isOpen()), 'przycisk 💬 w Narzędziach MT otwiera czat (zdarzenie mtczat:open)');
  await B.click('#ogc-chat-pop'); await B.waitForTimeout(300);
  t(await B.evaluate(() => window.__MtCzat.Chat.isOpen() && window.__MtCzat.Chat.unread() === 0 && !document.getElementById('ogc-chat-fab') && !document.getElementById('ogc-chat-pop')), 'klik w podgląd otwiera czat, zeruje licznik, dymek chowa się');
  // prywatna: Beta → Alfa (Gamma nie widzi)
  const aUid = await A.evaluate(() => window.__MtCzat.Chat.uid());
  await B.click('#ogc-chat .ch-p[data-chto="' + aUid + '"]'); await B.fill('#ch-text', 'tylko do Ciebie'); await B.press('#ch-text', 'Enter'); await B.waitForTimeout(600);
  await poll(A); await poll(C);
  const pa = await A.evaluate(() => window.__MtCzat.Chat.msgs.filter(m => m.to).map(m => m.p.text)), pc = await C.evaluate(() => window.__MtCzat.Chat.msgs.filter(m => m.to).length);
  t(pa.join() === 'tylko do Ciebie' && pc === 0, 'wiadomość prywatna: Alfa ją ma, Gamma nie · ' + JSON.stringify([pa, pc]));
  await A.evaluate(() => window.__MtCzat.Chat.render(true));
  t(/prywatnie/.test(await A.evaluate(() => document.querySelector('#ogc-chat .ch-list').textContent)), 'u Alfy oznaczona „prywatnie”');
  // obecność: Gamma milknie (2 min) → czerwona, reszta zielona
  shift = 130000; await poll(B); await poll(A);
  await A.evaluate(() => window.__MtCzat.Chat.render(true));
  const side = await A.evaluate(() => Array.from(document.querySelectorAll('#ogc-chat .ch-p')).map(p => [p.textContent.trim(), p.querySelector('.ch-dot').classList.contains('on')]));
  const g = side.find(x => /Gamma/.test(x[0])), be = side.find(x => /Beta/.test(x[0]));
  t(side.length === 3 && be && be[1] === true && g && g[1] === false && /2 min/.test(g[0]), 'lista z boku: Beta ● zielona (online), Gamma ● czerwona „2 min” (offline), bez obcego pokoju · ' + JSON.stringify(side));
  t(/Podłączeni · 2 \/ 3/.test(await A.evaluate(() => document.querySelector('#ogc-chat .ch-side h4').textContent)), 'nagłówek listy: Podłączeni · 2 / 3');
  // udostępniony cel i flota; „+ do Celów” tylko z MultiToolem
  await A.evaluate(() => window.__MtCzat.Chat.send({ t: 'goal', key: 'mine|[4:39:8]|1', name: 'Kopalnia metalu', p: '[4:39:8]', from: 48, to: 49, days: 967 }));
  await A.evaluate(() => window.__MtCzat.Chat.send({ t: 'fleet', hostile: true, c: '[4:322:8]', arr: Math.floor(Date.now() / 1000) + 600, ships: 3 }));
  await poll(B); await B.evaluate(() => window.__MtCzat.Chat.render(true)); await A.evaluate(() => window.__MtCzat.Chat.render(true));
  const bl = await B.evaluate(() => document.querySelector('#ogc-chat .ch-list').innerHTML), al = await A.evaluate(() => document.querySelector('#ogc-chat .ch-list').innerHTML);
  t(/ch-g/.test(bl) && /ch-h/.test(bl) && /Wroga flota/.test(bl) && /component=galaxy&amp;galaxy=4&amp;system=322&amp;position=8/.test(bl), 'karty: 🎯 cel, ⚠ wroga flota, linki do Galaktyki');
  t(al.indexOf('+ do Celów') >= 0 && bl.indexOf('+ do Celów') < 0, '„+ do Celów” tylko z MultiToolem (Alfa tak, Beta bez MT nie)');
  const br = await A.evaluate(() => new Promise(res => { const on = e => { document.removeEventListener('mtczat:res', on); res(JSON.parse(e.detail)); }; document.addEventListener('mtczat:res', on); document.dispatchEvent(new CustomEvent('mtczat:req', { detail: JSON.stringify({ id: 'x1', type: 'goal' }) })); }));
  t(br && br.id === 'x1' && 'ok' in br, 'most MT odpowiada na prośbę czatu (mtczat:req → mtczat:res) · ' + JSON.stringify(br));
  // bezpieczeństwo: tekst z HTML nie wstrzykuje znaczników
  await A.evaluate(() => window.__MtCzat.Chat.send({ t: 'text', text: '<img src=x onerror="window.__xss=1">' })); await poll(B); await B.evaluate(() => window.__MtCzat.Chat.render(true)); await B.waitForTimeout(300);
  t(!(await B.evaluate(() => window.__xss)) && !(await B.evaluate(() => !!document.querySelector('#ogc-chat .ch-list img'))), 'treść wiadomości escapowana (bez wstrzyknięcia HTML)');
  // ustawienia: bez konfiguracji formularz, walidacja adresu
  const E = await user('Nowy', '', false); await E.evaluate(() => { localStorage.setItem('mtczat_cfg', '{}'); window.__MtCzat.Chat.open(); }); await E.waitForTimeout(300);
  await E.fill('#ch-server', 'http://zly'); await E.fill('#ch-code', 'ABCD-EFGH'); await E.fill('#ch-nick', 'X'); await E.click('[data-chsave]'); await E.waitForTimeout(200);
  t(/https:\/\//.test(await E.evaluate(() => document.querySelector('#ogc-chat .ch-set').textContent)), 'ustawienia: bez konfiguracji formularz, zły adres odrzucony (wymagane https://)');
  void C_;
  t(!errs.length, 'bez błędów JS · ' + errs.join(' | '));
  await b.close(); console.log(bad ? 'BŁĘDY: ' + bad : 'OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('✖', e && e.stack || e); process.exit(1); });
