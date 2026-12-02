// MultiTool — skrypt świata MAIN (document_start): shim GM_* + rdzeń (userscript) w JEDNYM domknięciu.
// Transport danych z loaderem wyłącznie przez prywatny MessageChannel (port trzymany w domknięciu);
// po publicznym sygnale hello (bez danych) loader przesyła port w komunikacie 'message', który tu jest przechwytywany
// w fazie capture i zatrzymywany (stopImmediatePropagation), więc skrypty strony go nie zobaczą.
(function () {
  'use strict';
  const BUILD = /*@build*/ { version: 'dev', browser: 'dev', script: { name: 'MultiTool', version: 'dev' } } /*@end*/;
  const TAG = 'mt-handshake-v1';
  if (window.__MT_EXT__) return;   // wtyczka już załadowana w tej ramce
  try { Object.defineProperty(window, '__MT_EXT__', { value: Object.freeze({ version: BUILD.version, browser: BUILD.browser }), configurable: false }); }
  catch (_) { window.__MT_EXT__ = { version: BUILD.version, browser: BUILD.browser }; }

  /*@pre*//*@endpre*/

  // referencje do wbudowanych funkcji zapamiętane przed skryptami strony
  const J = { parse: JSON.parse, stringify: JSON.stringify };
  const addL = window.addEventListener.bind(window), docAddL = document.addEventListener.bind(document);
  const dispatch = document.dispatchEvent.bind(document);
  const MkEvent = Event;

  let port = null, cache = null, domReady = false, started = false;
  const out = (obj) => { if (port) port.postMessage(J.stringify(obj)); };
  const clone = (v) => (v === undefined ? undefined : J.parse(J.stringify(v)));

  function GM_getValue(key, def) { return (cache && Object.prototype.hasOwnProperty.call(cache, key)) ? clone(cache[key]) : def; }
  function GM_setValue(key, value) {
    if (value === undefined) return GM_deleteValue(key);
    key = String(key); const v = clone(value);
    if (key === '__mt_snapshot') { out({ t: 'snap', snap: v }); return; }   // migawka stanu dla odznaki i panelu bocznego — nie trafia do magazynu GM
    if (cache) cache[key] = v;
    out({ t: 'set', key, value: v });
  }
  function GM_deleteValue(key) { key = String(key); if (cache) delete cache[key]; out({ t: 'delete', key }); }

  const reqs = new Map(); let seq = 0;
  function GM_xmlhttpRequest(d) {
    d = d || {}; const id = ++seq; let aborted = false;
    reqs.set(id, d);
    out({ t: 'xhr', id, opts: { method: d.method || 'GET', url: String(d.url), data: d.data == null ? undefined : String(d.data), headers: d.headers || {}, timeout: d.timeout || 0 } });
    return { abort() { if (aborted || !reqs.has(id)) return; aborted = true; reqs.delete(id); try { d.onabort && d.onabort({}); } catch (_) {} } };
  }
  function onXhrRes(m) {
    const d = reqs.get(m.id); if (!d) return; reqs.delete(m.id);
    const x = m.res || {};
    try {
      if (x.timeout) { d.ontimeout && d.ontimeout({ status: 0, responseText: '' }); }
      else if (x.error) { d.onerror && d.onerror({ status: 0, statusText: '', responseText: '', error: x.error }); }
      else {
        const t = x.responseText || '';
        d.onload && d.onload({ status: x.status, statusText: x.statusText || '', responseText: t, response: t, responseHeaders: x.responseHeaders || '', finalUrl: x.finalUrl || d.url, readyState: 4 });
      }
    } catch (err) { console.error('[MultiTool] błąd w callbacku xhr', err); }
  }

  const GM_info = { script: Object.assign({ name: 'MultiTool', version: BUILD.version }, BUILD.script), scriptHandler: 'MultiTool', version: BUILD.version };
  /*@testhook*/

  // rdzeń = userscript bez nagłówka; parametry = nazwy zmiennych dostępnych dla skryptu
  const CORE = /*@core*/ function (GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_xmlhttpRequest, unsafeWindow) {} /*@endcore*/;

  // start rdzenia: dane od loadera + dokument gotowy (semantyka @run-at document-end)
  function tryStart() {
    if (started || !cache || !domReady) return; started = true;
    try { CORE(GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_xmlhttpRequest, window); }
    catch (err) { console.error('[MultiTool] start rdzenia nieudany', err); }
  }
  if (document.readyState !== 'loading') domReady = true; else docAddL('DOMContentLoaded', () => { domReady = true; tryStart(); }, { once: true });

  function onPortMessage(e) {
    let m; try { m = J.parse(e.data); } catch (_) { return; }
    if (!m) return;
    if (m.t === 'data' && !cache && m.gm && typeof m.gm === 'object') { cache = m.gm; tryStart(); }
    else if (m.t === 'xhr-res') onXhrRes(m);
  }

  // przechwycenie handshake'u (capture na window, przed wszystkimi skryptami strony)
  addL('message', function (e) {
    const d = e.data;
    if (!d || d.__mt !== TAG) return;
    e.stopImmediatePropagation();
    if (port || !e.ports || !e.ports[0]) return;   // pierwszy handshake wygrywa
    port = e.ports[0];
    port.onmessage = onPortMessage;
    out({ t: 'ack' });
  }, true);
  dispatch(new MkEvent('mt:hello'));   // publiczny sygnał bez danych; loader odpowie handshake'em
})();
