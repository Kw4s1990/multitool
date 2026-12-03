// ==UserScript==
// @name         OGame - Live Monitor Zdarzeń PRO (100% Passive) Stable
// @namespace    http://tampermonkey.net/
// @version      55.263
// @description  100% pasywny — Monitor zdarzeń, kalkulator celów, FŻ i handel 3:2:1
// @author        Wujek Kwas
// @note         Supports only Polish language in-game / Działa tylko z polskim językiem gry.
// @contribution  Sirius & Ruda (OGame.pl Board) - Lifeform build strategies
// @contribution  proxyforgame.com - Game formulas and data
// @contribution  AstralCodex - Lifeform playstyle tech choices
// @contribution  OGame Origin Board - Lifeform step-by-step progression tables
// @contribution  OGLight - Seamless data integration
// @match        https://*.ogame.gameforge.com/game/*
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        unsafeWindow
// @connect      forum.pl.ogame.gameforge.com
// @connect      update.greasyfork.org
// @connect      mt-czat.wujekkwas.workers.dev
// @license      MIT
// @run-at       document-start
// @downloadURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.user.js
// @updateURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.meta.js
// ==/UserScript==

(function() {
'use strict';
/*@pre*/(function () {   // [55.174] etap „pre” — od pierwszej klatki (document-start): lista z gry znika, a panel planet rysuje się z pamięci
    const go = () => {
        try {
            const ls = window.localStorage, mode = ls.getItem('ogc_pp_mode') || 'o'; if (mode === 'gra') return;
            const de = document.documentElement, css = ls.getItem('ogc_pp_css'); let o = null; try { o = JSON.parse(ls.getItem('ogc_pp_html') || 'null'); } catch (_) { o = null; }
            if (!css || !o || !o.h || !o.c || o.c.indexOf('m-' + mode) !== 0) return;
            de.classList.add('ogc-pp-early');
            if (!document.getElementById('ogc-pp-css')) { const st = document.createElement('style'); st.id = 'ogc-pp-css'; st.textContent = css; (document.head || de).appendChild(st); }
            const fx = el => {   // klik w planetę / księżyc = adres z cp=ID → aktywna ramka przesuwa się na nowe ciało już w pierwszej klatce
                try { const m = /[?&]cp=(\d+)/.exec(location.search), w = m && o.i && o.i[m[1]]; if (!w) return;
                    el.querySelectorAll('.cur').forEach(x => x.classList.remove('cur')); el.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
                    el.querySelectorAll('.r[data-co="' + w[0] + '"], .tile[data-co="' + w[0] + '"]').forEach(x => { x.classList.add('cur'); x.querySelectorAll(w[1] === 'm' ? '.zr, .omo, .mo, .tm' : '.zl, .opl, .pl').forEach(y => y.classList.add('on')); });
                } catch (_) { /* bez przesunięcia ramki */ } };
            const al = el => { try { const pn = el.querySelector('.pn'), rl = el.querySelector('.rail'); if (!pn || !rl || el.classList.contains('m-e')) return; const rows = {}; pn.querySelectorAll('.r[data-co]').forEach(r => { rows[r.getAttribute('data-co')] = r; }); let h = 0;   // [55.189] kolumna lotów (strzałki) wyrównana do wierszy już w pierwszej klatce — wcześniej po przeładowaniu strzałki leżały stłoczone u góry, dopóki nie ruszył cały skrypt
                rl.querySelectorAll('.rrow').forEach(rr => { const r = rows[rr.getAttribute('data-co')]; if (!r) { rr.style.display = 'none'; return; } rr.style.display = ''; rr.style.top = (r.offsetTop + 1) + 'px'; rr.style.height = r.offsetHeight + 'px'; h = Math.max(h, r.offsetTop + r.offsetHeight); }); rl.style.minHeight = (h + 2) + 'px'; } catch (_) { /* bez wyrównania */ } };
            const mk = () => { if (document.getElementById('ogc-pp')) return true; if (!document.body) return false;
                const el = document.createElement('div'); el.id = 'ogc-pp'; el.className = o.c; if (o.s) el.setAttribute('style', o.s); el.dataset.h = o.h; el.innerHTML = o.h; document.body.appendChild(el); fx(el); al(el); document.body.classList.add('ogc-pp-on'); return true; };
            if (!mk()) { const mo = new MutationObserver(() => { if (mk()) mo.disconnect(); }); mo.observe(de, { childList: true, subtree: true }); }
        } catch (_) { /* start bez wstępnego rysunku */ }
    };
    if (document.documentElement) go(); else { const mo0 = new MutationObserver(() => { if (document.documentElement) { mo0.disconnect(); go(); } }); mo0.observe(document, { childList: true }); }
})();/*@endpre*/
// [55.174] @run-at document-start: reszta skryptu rusza po zbudowaniu DOM (jak dawne document-end), a etap „pre” powyżej działa od razu
function __ogcMain() {
// [55.138] Tampermonkey uruchamia skrypt w piaskownicy, w której KAŻDE odwołanie do globalnej nazwy (Math, Object, JSON, Date…) idzie przez Proxy — w gorących pętlach
//   (rysowanie mapy, układ planet) to ~20× wolniej (mapa: 600 ms zamiast 20 ms). Lokalne aliasy przesłaniają Proxy; to te same obiekty, więc nic się nie zmienia poza szybkością.
const Math = window.Math, Object = window.Object, Array = window.Array, JSON = window.JSON, Date = window.Date, String = window.String, Number = window.Number, Set = window.Set, Map = window.Map,
    Promise = window.Promise, RegExp = window.RegExp, Error = window.Error, parseInt = window.parseInt, parseFloat = window.parseFloat, isFinite = window.isFinite, isNaN = window.isNaN, document = window.document, performance = window.performance;

// [55.097] Jedna kopia na stronę: druga kopia (np. ten sam skrypt dodany dwa razy w menedżerze) budowała panel na nowo i ikony migały. Druga kopia kończy od razu i zostawia znacznik — pierwsza pokaże ostrzeżenie.
try { const de = document.documentElement; if (de.getAttribute('data-ogc-mt-run')) { de.setAttribute('data-ogc-mt-dup', '1'); console.warn('[OGMonitor] druga kopia skryptu na tej stronie — pomijam'); return; } de.setAttribute('data-ogc-mt-run', '1'); } catch (_) { /* brak DOM */ }

// Żelazne zabezpieczenie pobierania wersji natychmiast na starcie
const SCRIPT_VERSION = (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script.version : '55.263';

const App = {};

// [55.263] Telefon: „muszę klikać po kilka razy". iOS gubi stuknięcie, gdy między dotknięciem a puszczeniem wątek jest zajęty albo DOM się zmienia —
//   a nasze zegary (pulpit, belka, lista planet, wydarzenia, panel planet… co 0,3–2 s) przebudowywały DOM także pod palcem. Teraz zegary 0,25–3 s
//   pomijają przebieg, dopóki palec / mysz jest wciśnięta (najdłużej 1,5 s) i 0,45 s po puszczeniu; po tym czasie nadrabiają od razu.
const __ogcSI = window.setInterval.bind(window);
App.Touch = { until: 0, busy: function() { return Date.now() < this.until; } };
try { const dn = () => { App.Touch.until = Date.now() + 1500; }, up = () => { App.Touch.until = Date.now() + 450; };
    ['touchstart', 'pointerdown', 'mousedown'].forEach(t => document.addEventListener(t, dn, { capture: true, passive: true }));
    ['touchend', 'touchcancel', 'pointerup', 'pointercancel', 'mouseup'].forEach(t => document.addEventListener(t, up, { capture: true, passive: true })); } catch (_) { /* bez bramki dotyku */ }
const setInterval = (fn, ms, ...a) => __ogcSI(typeof fn === 'function' && ms >= 250 && ms <= 3000 ? function() { if (App.Touch.busy()) return; return fn.apply(this, arguments); } : fn, ms, ...a);

// ── Lekki logger (odporność) ───────────────────────────────────────────
// Błędy parserów DOM nie mogą wywalać całego panelu — logujemy i degradujemy
// łagodnie. Verbose (info) domyślnie wyłączone; włącz: localStorage ogc_debug=1
App.Logger = {
    _p: '[OGMonitor]',
    // [v54.845] Bufor ostatnich 40 błędów/ostrzeżeń — trafia do pliku diagnostyki (App.Features.Diagnostics), żeby
    //   zgłoszenie problemu nie wymagało otwierania konsoli.
    _buf: [],
    _push: function(lvl, label, e) {
        try {
            this._buf.push({ t: new Date().toISOString(), lvl: lvl, label: String(label).slice(0, 80),
                msg: String((e && e.message) || e || '').slice(0, 300), stack: (e && e.stack) ? String(e.stack).split('\n').slice(0, 3).join(' | ').slice(0, 300) : '' });
            if (this._buf.length > 40) this._buf.shift();
            try { if (App.Features && App.Features.Diagnostics) App.Features.Diagnostics.log('err', { l: String(label).slice(0, 60), m: String((e && e.message) || e || '').slice(0, 160) }); } catch (_) {}   // [v54.846]
        } catch (_) {}
    },
    error: function(label, e) { this._push('error', label, e); try { console.error(this._p, label, e); } catch (_) {} },
    warn:  function(label, e) { this._push('warn', label, e); try { console.warn(this._p, label, e); } catch (_) {} },
    info:  function() { try { if (localStorage.getItem('ogc_debug') === '1') console.log(this._p, ...arguments); } catch (_) {} },
};

