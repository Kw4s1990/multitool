// ==UserScript==
// @name         OGame - Live Monitor Zdarzeń PRO (100% Passive) Stable
// @namespace    http://tampermonkey.net/
// @version      55.114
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
// @grant        unsafeWindow
// @connect      forum.pl.ogame.gameforge.com
// @connect      update.greasyfork.org
// @license      MIT
// @run-at       document-end
// @downloadURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.user.js
// @updateURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.meta.js
// ==/UserScript==

(function() {
    'use strict';

    // [55.097] Jedna kopia na stronę: druga kopia (np. ten sam skrypt dodany dwa razy w menedżerze) budowała panel na nowo i ikony migały. Druga kopia kończy od razu i zostawia znacznik — pierwsza pokaże ostrzeżenie.
    try { const de = document.documentElement; if (de.getAttribute('data-ogc-mt-run')) { de.setAttribute('data-ogc-mt-dup', '1'); console.warn('[OGMonitor] druga kopia skryptu na tej stronie — pomijam'); return; } de.setAttribute('data-ogc-mt-run', '1'); } catch (_) { /* brak DOM */ }

    // Żelazne zabezpieczenie pobierania wersji natychmiast na starcie
    const SCRIPT_VERSION = (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script.version : '55.114';

    const App = {};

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

