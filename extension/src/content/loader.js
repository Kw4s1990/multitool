// MultiTool — loader (świat ISOLATED, document_start).
// Czyta chrome.storage.local["gm"], nawiązuje z main.js (świat MAIN) prywatny MessageChannel i dalej
// całą wymianę (dane GM, set/delete, xhr) prowadzi wyłącznie przez ten port. Na document/window nie wysyła niczego
// poza samym handshake'em (komunikat z portem, bez danych).
(function () {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const TAG = 'mt-handshake-v1';

  let loaded = null;          // obiekt GM-storage po wczytaniu
  let port = null;            // port1 potwierdzonego kanału (ack od main.js)
  const trying = [];          // porty prób handshake'u (do ack)
  const pending = new Map();  // key -> {op:'set',value} | {op:'delete'}
  let timer = 0;

  const out = (obj) => { if (port) port.postMessage(JSON.stringify(obj)); };
  const pushData = () => { if (port && loaded) out({ t: 'data', gm: loaded }); };

  function handshake() {
    if (port) return;   // jedno połączenie na dokument
    const ch = new MessageChannel(), p = ch.port1;
    p.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      if (!m) return;
      if (!port && m.t === 'ack') { port = p; trying.length = 0; pushData(); return; }
      if (p !== port) return;
      onMessage(m);
    };
    trying.push(p);
    window.postMessage({ __mt: TAG }, location.origin, [ch.port2]);
  }
  document.addEventListener('mt:hello', handshake);   // main.js wystartował później niż loader
  handshake();                                         // main.js już nasłuchuje (był pierwszy)

  try {
    const done = (r) => { loaded = (r && r.gm && typeof r.gm === 'object') ? r.gm : {}; pushData(); };
    const p = api.storage.local.get('gm');
    if (p && typeof p.then === 'function') p.then(done, () => done(null));
    else api.storage.local.get('gm', done);
  } catch (_) { loaded = {}; pushData(); }

  async function flush() {
    timer = 0;
    const ops = Array.from(pending.entries()); pending.clear();
    if (!ops.length) return;
    try {
      const r = await api.storage.local.get('gm');
      const gm = (r && r.gm && typeof r.gm === 'object') ? r.gm : {};
      for (const [k, o] of ops) { if (o.op === 'delete') delete gm[k]; else gm[k] = o.value; }
      await api.storage.local.set({ gm });
    } catch (e) { console.warn('[MultiTool] zapis storage nieudany', e); }
  }
  const schedule = () => { if (!timer) timer = setTimeout(flush, 300); };
  const flushNow = () => { clearTimeout(timer); flush(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
  addEventListener('pagehide', flushNow);


  // Własne czcionki z paczki (ładowane lokalnie, bez sieci). Klasa mt-fonts włącza je w stylach panelu.
  try {
    const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
    const EXT = 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
    const ff = (fam, file, range) => '@font-face{font-family:"' + fam + '";font-weight:500;font-style:normal;font-display:swap;src:url("' + api.runtime.getURL('fonts/' + file) + '") format("woff2");unicode-range:' + range + '}';
    const css = ff('MT Orbitron', 'orbitron-latin-500-normal.woff2', LAT)
      + ff('MT JetBrains Mono', 'jetbrains-mono-latin-500-normal.woff2', LAT) + ff('MT JetBrains Mono', 'jetbrains-mono-latin-ext-500-normal.woff2', EXT)
      + ff('MT Rajdhani', 'rajdhani-latin-500-normal.woff2', LAT) + ff('MT Rajdhani', 'rajdhani-latin-ext-500-normal.woff2', EXT);
    const st = document.createElement('style'); st.id = 'mt-fonts-css'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    document.documentElement.classList.add('mt-fonts');
  } catch (_) { /* bez czcionek — panel użyje czcionek systemowych */ }
  // xhr: main -> loader -> background (z ponawianiem po uśpieniu SW) -> main
  async function relay(id, opts) {
    let res = null;
    for (let i = 0; i < 4; i++) {
      try {
        res = await api.runtime.sendMessage({ type: 'mt-xhr', opts });
        if (res) break;
      } catch (err) {
        res = { error: String((err && err.message) || err) };
      }
      await new Promise((r) => setTimeout(r, 250 * (i + 1)));
    }
    out({ t: 'xhr-res', id, res: res || { error: 'brak odpowiedzi z tła' } });
  }
  function onMessage(m) {
    if ((m.t === 'set' || m.t === 'delete') && typeof m.key === 'string') {
      pending.set(m.key, m.t === 'delete' ? { op: 'delete' } : { op: 'set', value: m.value });
      schedule();
    } else if (m.t === 'xhr' && typeof m.id === 'number' && m.opts) relay(m.id, m.opts);
    else if (m.t === 'snap' && m.snap && typeof m.snap === 'object') { try { const r = api.runtime.sendMessage({ type: 'mt-snap', snap: m.snap }); if (r && r.catch) r.catch(() => {}); } catch (_) {} }
  }
})();
