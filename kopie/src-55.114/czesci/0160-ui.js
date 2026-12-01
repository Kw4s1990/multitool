    // ============================================================
    // UI — budowanie interfejsu, style CSS, eventy, dialogi
    //   injectStyles    — globalne style i animacje CSS
    //   updateEventBadge— pasek eventów/newsów/HOT (Dział 2 + Dział 3)
    //   renderStats     — panel celów z handlem, ETA, podświetleniem wymiany
    //   buildModals     — panel główny i wszystkie popupy
    //   setupGoalCalculator — kalkulator kosztów celów
    //   dialog          — modal z komunikatem/changelogiem
    // ============================================================

        App.UI = {
        // ── Wspólny helper pozycjonowania popupów ──────────────────────────
        // Centralizuje logikę pozycjonowania popupów + klamrowanie do
        // ekranu (z realnych wymiarów). Likwiduje powielony kod i błędy
        // "ucieczki za ekran". Opcje:
        //   anchor      – element kotwicy (przycisk) w trybie latającym
        //   placement   – 'below' | 'above' | 'at' (domyślnie 'at' z dx/dy)
        //   dx, dy, gap – przesunięcia względem kotwicy
        //   ogame       – 'center' (środek ekranu) | 'center-panel' (nad panelem)
        //   margin      – margines od krawędzi ekranu (domyślnie 8)
        //   fallbackW/H – wymiary gdy element jeszcze niezmierzony
        positionPopup: function(el, opts) {
            if (!el) return;
            opts = opts || {};
            if (el.style.display === 'none' || !el.style.display) el.style.display = opts.display || 'block';
            el.style.transform = 'none';
            let w = el.offsetWidth || opts.fallbackW || 260;
            let h = el.offsetHeight || opts.fallbackH || 300;
            let vw = window.innerWidth, vh = window.innerHeight;
            let m = (opts.margin == null) ? 8 : opts.margin;
            let x, y;
            // Panel zawsze latający (kotwica/anchor).
            let r = opts.anchor ? opts.anchor.getBoundingClientRect() : (opts.rect || { left: 0, top: 0, bottom: 0 });
            x = r.left + (opts.dx || 0);
            if (opts.placement === 'above')      y = r.top - h - (opts.gap == null ? 8 : opts.gap);
            else if (opts.placement === 'below') y = r.bottom + (opts.gap == null ? 10 : opts.gap);
            else                                  y = r.top + (opts.dy || 0);
            x = Math.max(m, Math.min(x, vw - w - m));
            y = Math.max(m, Math.min(y, vh - h - m));
            el.style.left = x + 'px';
            el.style.top = y + 'px';
        },
        // Ukrywa CAŁĄ sekcję flot (nagłówek "FLOTY" + body), nie tylko wiersze.
        // ogc_hide_fleet = pełne ukrycie; w przeciwnym razie body wg stanu zwinięcia.
        applyFleetVisibility: function() {
            let hide = App.Storage.getBool('ogc_hide_fleet', false);
            let collapsed = App.Storage.getBool('ogc_sec_fleet_collapsed', false);
            let fh = App.State.ui && App.State.ui.fleetHeader;
            let c = App.State.ui && App.State.ui.content;
            if (fh) fh.style.display = hide ? 'none' : '';
            if (c) c.style.display = hide ? 'none' : (collapsed ? 'none' : '');
        },
        // [v54.647] Podświetlenie przycisków toolbara wg stanu ich paneli: aktywny=jasny, nieaktywny=szary.
        // [v54.859] Kwadracik stanu na belce (zamiast migających elementów): jedno spojrzenie mówi, czy coś wymaga uwagi.
        syncStateSquare: function() {
            const sq = document.getElementById('ogc-state-sq'); if (!sq) return;
            const why = [], has = (sel) => !!document.querySelector(sel);
            // [v54.985] atak / wroga flota z zapisanych lotów (wcześniej szukało klasy .ogc-danger-row, której nic nie nadawało — kwadracik nie reagował)
            try { const now = Date.now() / 1000; if ((App.Storage.get('ogame_live_flights_v35', []) || []).some(f => f && f.themeKey === 'hostile' && f.arrival > now)) why.push('wroga flota w drodze'); } catch (_) {}
            if (has('.ogc-hot')) why.push('gorące wydarzenie');
            if (has('.ogc-evt-end')) why.push('wydarzenie kończy się dziś');
            const cl = document.getElementById('ogc-checklist-btn'), warn = !!(cl && cl.classList.contains('ogc-checklist-alert'));
            const ok = has('.ogc-trade-ready');
            const cls = why.length ? 'alert' : warn ? 'warn' : ok ? 'ok' : '';
            const t = why.length ? 'Uwaga: ' + why.join(', ') : warn ? 'Brakuje konfiguracji (📋)' : ok ? 'Handel gotowy' : 'Spokój — nic pilnego';
            if (sq.className !== cls) sq.className = cls; if (sq.title !== t) sq.title = t;
        },
        syncToolbar: function() {
            const isOpen = el => !!(el && el.style.display && el.style.display !== 'none');
            const cfgOpen = id => { let e = document.getElementById(id); return !!(e && e.style.display === 'block'); };
            const tbl = [
                { id: 'ogc-fleet-toolbar-btn', c: '#5b9dff', on: !App.Storage.getBool('ogc_hide_fleet', false) },
                { id: 'ogc-news-toolbar-btn',  c: '#f2c14e', on: !App.Storage.getBool('ogc_events_hidden', false) && isOpen(App.State.ui.eventBadge) },
                { id: 'ogc-stats-btn-tb',      c: '#ff9f5a', on: !!App.State.isStatsOpen },
                { id: 'ogc-goal-btn-tb',       c: '#ff9f5a', on: cfgOpen('ogc-goal-config') },
                { id: 'ogc-strat-open-btn',    c: '#a97bff', on: isOpen(App.State.ui.stratPopup) },
                { id: 'ogc-trade-btn-tb',      c: '#5b9dff', on: isOpen(App.State.ui.tradeCalcBox) },
                { id: 'ogc-colo-btn-tb',       c: '#63e0a1', on: isOpen(App.State.ui.coloPopup) },
                { id: 'ogc-moon-btn-tb',       c: '#cbdcf0', on: isOpen(App.State.ui.moonCalcPopup) },
                { id: 'ogc-settings-btn',      c: '#8298af', on: isOpen(App.State.ui.settingsPopup) },
                { id: 'ogc-expe-btn-tb',       c: '#5b9dff', on: !!(document.getElementById('ogc-expe-popup') && document.getElementById('ogc-expe-popup').style.display !== 'none') },
                { id: 'ogc-amort-btn-tb',      c: '#63e0a1', on: !!(App.Features.Amort && App.Features.Amort.isOpen()) },
                { id: 'ogc-anom-btn-tb',       c: '#e879f9', on: !!(App.Features.Anom && App.Features.Anom.isOpen()) },
                { id: 'ogc-map-btn-tb',        c: '#3fd8ea', on: !!(App.PlanetMap && App.PlanetMap.open()) },
                { id: 'ogc-rem-btn-tb',        c: '#ff9f5a', on: !!(App.GoalPlus && App.GoalPlus.remOpen()) },
                { id: 'ogc-chat-btn-tb',       c: '#8fe9f3', on: !!(document.getElementById('ogc-chat') && document.getElementById('ogc-chat').style.display === 'flex') },   // [55.025] czat (osobny skrypt)
                { id: 'ogc-layout-btn-tb',     c: '#cbdcf0', on: !!document.getElementById('ogc-layouts-pop') }   // [v54.997] Układy: podświetlenie przy otwartym okienku
            ];
            // [v54.855] Stan zakładki = klasa .is-on + kolor w --tab-c (wygląd w CSS paska, patrz Amort.injectCss).
            //   Inline-style zostawiamy dla motywu klasycznego, w którym arkusz paska nie obowiązuje.
            tbl.forEach(t => {
                let b = document.getElementById(t.id); if (!b) return;
                b.classList.toggle('is-on', !!t.on); b.style.setProperty('--tab-c', t.c);
                if (b.matches(':hover')) return; // nie nadpisuj przycisku pod kursorem (tick co 1s)
                b.style.borderColor = t.on ? t.c + '88' : t.c + '22';
                b.style.background  = t.on ? t.c + '22' : 'transparent';
                b.style.opacity     = t.on ? '1' : '0.4';
            });
        },
        // [v54.648] Panel jest DYNAMICZNY: wysokość auto rośnie z treścią aż do max-height (85vh),
        //   dopiero potem lista flot (content, flex + min-height:0) scrolluje. Nie wymuszamy sztywnej
        //   wysokości — inaczej otwierana sekcja chowała się pod inną zamiast rozpychać panel.
        //   minHeight: 0 gdy nic nie jest aktywne (panel zwija się do nagłówka+toolbara).
        syncPanelHeight: function() {
            let p = App.State.ui && App.State.ui.panel; if (!p) return;
            if (p.classList.contains('ogc-rolled-up')) return;
            const isOpen = el => !!(el && el.style.display && el.style.display !== 'none');
            let anyActive = !App.Storage.getBool('ogc_hide_fleet', false)
                || !!App.State.isStatsOpen
                || isOpen(App.State.ui.tradeCalcBox)
                || isOpen(App.State.ui.satCalcBox)
                || isOpen(App.State.ui.eventBadge);
            p.style.height = 'auto';
            p.style.minHeight = anyActive ? '100px' : '0px';
        },
        // [v54.646] Alias zachowany dla istniejących wywołań — deleguje do pełnego syncToolbar.
        syncFleetToolbarBtn: function() { App.UI.syncToolbar(); },
        // ── Wspólny mechanizm przeciągania popupów ─────────────────────────
        // Jeden drag dla wszystkich: reset transform, klamrowanie do ekranu,
        // opcjonalny zapis pozycji. opts: { ignore, persistX, persistY, onStart, onEnd }
        makeDraggable: function(el, handle, opts) {
            if (!el || !handle) return;
            opts = opts || {};
            let offX = 0, offY = 0, dragging = false;
            handle.addEventListener('mousedown', (e) => {
                if (opts.ignore && e.target.closest(opts.ignore)) { e.stopImmediatePropagation(); return; }
                dragging = true;
                let rect = el.getBoundingClientRect();
                el.style.transform = 'none';
                el.style.left = rect.left + 'px';
                el.style.top = rect.top + 'px';
                offX = e.clientX - rect.left;
                offY = e.clientY - rect.top;
                document.body.style.userSelect = 'none';
                if (opts.onStart) opts.onStart();
            });
            document.addEventListener('mousemove', (e) => {
                if (!dragging) return;
                let x = e.clientX - offX, y = e.clientY - offY;
                x = Math.max(0, Math.min(x, window.innerWidth - el.offsetWidth));
                y = Math.max(0, Math.min(y, window.innerHeight - el.offsetHeight));
                el.style.left = x + 'px';
                el.style.top = y + 'px';
            });
            document.addEventListener('mouseup', () => {
                if (!dragging) return;
                dragging = false;
                document.body.style.userSelect = '';
                if (opts.persistX) App.Storage.setRaw(opts.persistX, el.style.left);
                if (opts.persistY) App.Storage.setRaw(opts.persistY, el.style.top);
                if (opts.onEnd) opts.onEnd();
            });
            // [v54.992] Telefon / tablet: przeciąganie palcem (wcześniej tylko myszą — okien nie dało się przesunąć na telefonie).
            //   Stuknięcie bez przesunięcia (< 6 px) zostaje zwykłym kliknięciem; przesuwanie nie przewija przy tym strony.
            let tStart = null;
            handle.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) return; if (opts.ignore && e.target.closest(opts.ignore)) return;
                const t = e.touches[0], rect = el.getBoundingClientRect(); tStart = { x: t.clientX, y: t.clientY, l: rect.left, tp: rect.top, moved: false };
            }, { passive: true });
            document.addEventListener('touchmove', (e) => {
                if (!tStart || e.touches.length !== 1) return; const t = e.touches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y;
                if (!tStart.moved) { if (Math.abs(dx) + Math.abs(dy) < 6) return; tStart.moved = true; el.style.transform = 'none'; if (opts.onStart) opts.onStart(); }
                e.preventDefault();
                el.style.left = Math.max(0, Math.min(tStart.l + dx, window.innerWidth - el.offsetWidth)) + 'px';
                el.style.top = Math.max(0, Math.min(tStart.tp + dy, window.innerHeight - Math.min(el.offsetHeight, 60))) + 'px';
            }, { passive: false });
            const tEnd = () => { if (!tStart) return; const m = tStart.moved; tStart = null; if (!m) return;
                if (opts.persistX) App.Storage.setRaw(opts.persistX, el.style.left);
                if (opts.persistY) App.Storage.setRaw(opts.persistY, el.style.top);
                if (opts.onEnd) opts.onEnd(); };
            document.addEventListener('touchend', tEnd); document.addEventListener('touchcancel', tEnd);
        },
        injectStyles: function() {
            if (document.getElementById('ogc-main-styles')) return; // [v54.55] guard
            const style = document.createElement('style');
            style.id = 'ogc-main-styles';
            style.innerHTML = `
                /* ════════════════════════════════════════════════════════════════
                   OGame Live Monitor PRO v54.797 — Design System ("Nebula Command")
                   ════════════════════════════════════════════════════════════════ */
                :root {
                    --ogc-font: 'Inter','Segoe UI',system-ui,-apple-system,sans-serif;
                    --ogc-mono: 'JetBrains Mono','Fira Code','Consolas',monospace;
                    --ogc-fs-xs:10px; --ogc-fs-sm:11px; --ogc-fs-md:12px;
                    --ogc-r:7px; --ogc-r2:4px; --ogc-r3:10px;
                    --bg0:#060c16; --bg1:#0b1524; --bg2:#0f1c2e; --bg3:#13233a; --bg4:#1e3350;
                    --sep:rgba(96,170,224,0.14); --sep2:rgba(70,210,235,0.34);
                    --t0:#dce9f6; --t1:#8298af; --t2:#5d7188;
                    --acc:#3fd8ea; --met:#cfd6dd; --kry:#5b9dff; --deu:#63e0a1;
                    --warn:#ff9f5a; --danger:#ff6b7a; --ok:#63e0a1; --lf:#a97bff; --gold:#f2c14e;
                    --ogc-box-border:rgba(70,210,235,0.30); --ogc-box-bevel:rgba(130,225,245,0.08);
                    --ogc-glow:rgba(63,216,234,0.55);
                    --sec-h:36px; --sec-pad:0 12px; --sec-sep:var(--sep);
                }

                /* ── Panel shell ── */
                #customOgamePanelFull {
                    font-family:var(--ogc-font) !important;
                    font-size:var(--ogc-fs-sm) !important;
                    line-height:1.45 !important; letter-spacing:0.01em;
                    transition:opacity 0.5s ease; contain:layout style;
                    overflow:hidden !important; border-radius:var(--ogc-r3) !important;
                    color:var(--t0);
                    max-width:calc(100vw - 12px);
                }
                #ogc-bubble { contain:layout style; }
                #customOgamePanelFull * { box-sizing:border-box; }
                /* ── Holographic scanline (Nebula Command) ── */
                #customOgamePanelFull::before {
                    content:''; position:absolute; top:0; left:0; right:0; height:2px;
                    background:linear-gradient(90deg, transparent, var(--acc) 28%, var(--lf) 62%, transparent);
                    box-shadow:0 0 10px var(--ogc-glow); opacity:0.85; pointer-events:none; z-index:6;
                }
                #customOgamePanelFull ::-webkit-scrollbar { width:5px; height:5px; }
                #customOgamePanelFull ::-webkit-scrollbar-track { background:transparent; }
                #customOgamePanelFull ::-webkit-scrollbar-thumb { background:rgba(63,216,234,0.16); border-radius:3px; }
                #customOgamePanelFull ::-webkit-scrollbar-thumb:hover { background:var(--ogc-glow); }

                /* ── Toolbar ── */
                .ogc-toolbar {
                    display:flex; gap:4px; align-items:center;
                    justify-content:center; flex-wrap:wrap;
                    padding:6px 10px;
                    background:linear-gradient(180deg, rgba(11,21,36,0.55), rgba(6,12,22,0.65));
                    border-bottom:1px solid var(--sep2); flex-shrink:0;
                    box-shadow:inset 0 -1px 0 rgba(63,216,234,0.06);
                }

                /* ── Section rows — unified design ──
                   All collapsible headers: same height, padding, border-bottom.
                   Left 2px strip reveals on hover, colour set via CSS var per-section. */
                .ogc-section-header, .ogc-event-header,
                #ogc-fleet-header, #ogc-trade-header {
                    display:flex; align-items:center; justify-content:space-between;
                    height:var(--sec-h); padding:var(--sec-pad);
                    background:linear-gradient(90deg, rgba(255,255,255,0.025), rgba(255,255,255,0) 55%); border:none;
                    border-bottom:1px solid var(--sep);
                    cursor:pointer; user-select:none;
                    transition:background 0.1s; flex-shrink:0; position:relative;
                }
                .ogc-section-header::before, .ogc-event-header::before,
                #ogc-fleet-header::before, #ogc-trade-header::before {
                    content:''; position:absolute; left:0; top:7px; bottom:7px;
                    width:3px; border-radius:0 3px 3px 0;
                    background:var(--ogc-strip-color, var(--acc));
                    opacity:0.85; transition:opacity 0.15s, box-shadow 0.15s;
                }
                .ogc-section-header:hover, .ogc-event-header:hover,
                #ogc-fleet-header:hover, #ogc-trade-header:hover {
                    background:rgba(255,255,255,0.03) !important;
                }
                .ogc-section-header:hover::before, .ogc-event-header:hover::before,
                #ogc-fleet-header:hover::before, #ogc-trade-header:hover::before { opacity:1; box-shadow:0 0 7px var(--ogc-strip-color, var(--acc)); }

                /* Section label */
                .ogc-sec-label {
                    font-size:10px; font-weight:700; text-transform:uppercase;
                    letter-spacing:0.07em; display:flex; align-items:center; gap:8px; color:var(--t0);
                }
                .ogc-sec-icon { font-size:14px; line-height:1; opacity:0.9; }
                .ogc-sec-count { font-weight:400; font-size:9px; color:var(--t2); text-transform:none; letter-spacing:0; }
                .ogc-section-toggle {
                    font-size:7px; color:var(--t2); display:inline-block;
                    width:10px; text-align:center; flex-shrink:0; transition:color 0.12s;
                }
                .ogc-section-header:hover .ogc-section-toggle,
                .ogc-event-header:hover .ogc-section-toggle,
                #ogc-fleet-header:hover .ogc-section-toggle,
                #ogc-trade-header:hover .ogc-section-toggle { color:var(--acc); }
                .ogc-section-body { overflow:hidden; transition:max-height 0.22s ease, opacity 0.18s; }
                .ogc-section-body.collapsed { max-height:0 !important; opacity:0; pointer-events:none; }

                /* ── Event badge ── */
                #ogc-event-badge { display:none; flex-direction:column; border-bottom:1px solid var(--sep); }
                #ogc-event-badge .ogc-event-items {
                    padding:4px 8px 5px; display:flex; flex-direction:column; gap:2px;
                    background:rgba(0,0,0,0.12);
                }
                .ogc-evt-item { display:flex; align-items:center; gap:6px; padding:3px 7px; border-radius:5px; font-size:10px; }
                .ogc-evt-hot  { background:rgba(255,107,122,0.11); border:1px solid rgba(255,107,122,0.22); }
                .ogc-evt-news { background:rgba(91,157,255,0.08); border:1px solid rgba(91,157,255,0.18); }
                .ogc-evt-warn { background:rgba(255,159,90,0.11); border:1px solid rgba(255,159,90,0.28); }
                .ogc-evt-end  { background:rgba(255,107,122,0.22); border:1px solid rgba(255,107,122,0.6); }      /* [v54.859] bez migania (stałe podświetlenie) */
                .ogc-evt-chip { font-size:8px; font-weight:700; flex-shrink:0; padding:1px 5px; border-radius:3px; letter-spacing:0.04em; }
                .ogc-evt-hot  .ogc-evt-chip { background:rgba(255,107,122,0.3);  color:#ff6b7a; }
                .ogc-evt-warn .ogc-evt-chip { background:rgba(255,159,90,0.3); color:#ff9f5a; }
                .ogc-evt-end  .ogc-evt-chip { background:rgba(255,107,122,0.35); color:#ff6b7a; font-weight:800; }
                .ogc-evt-news .ogc-evt-chip { background:rgba(91,157,255,0.25); color:#5b9dff; }
                .ogc-evt-text { overflow:hidden; position:relative; white-space:nowrap; flex:1; min-width:0; }
                .ogc-evt-text .ogc-scroll-title { display:inline-block; white-space:nowrap; }
                .ogc-evt-x { color:var(--t2); font-size:10px; flex-shrink:0; margin-left:auto; cursor:pointer; transition:color 0.1s; }
                .ogc-evt-x:hover { color:var(--danger); }

                /* ── ETA bar ── */

                /* ── Sat / Trade containers ── */
                #ogc-sat-calc {
                    display:none; padding:8px 12px; font-size:11px; flex-shrink:0;
                    background:rgba(11,21,36,0.6); border-bottom:1px solid rgba(255,159,90,0.2);
                }
                #ogc-trade-calc {
                    display:none; font-size:10px; flex-shrink:0; font-family:inherit;
                    background:transparent; border-bottom:1px solid rgba(91,157,255,0.15);
                }

                /* ── Flight groups ── */
                .flight-group { box-sizing:border-box; }
                .flight-group + .flight-group { border-top:1px solid var(--sep); }
                .flight-group.drag-over-top    { box-shadow:0 -2px 0 0 var(--ok); z-index:10; position:relative; }
                .flight-group.drag-over-bottom { box-shadow:0  2px 0 0 var(--ok); z-index:10; position:relative; }
                .group-header {
                    cursor:grab !important;
                    border-left:2px solid;
                    background:rgba(0,0,0,0.18) !important;
                    border-bottom:1px solid var(--sep) !important;
                    font-weight:600; display:flex; justify-content:space-between;
                    align-items:center; user-select:none; font-size:10px;
                }
                .group-header:active { cursor:grabbing !important; }

                /* ── Goal items ── */
                .ogc-goal-item { transition:opacity 0.2s; box-sizing:border-box; border-left:2px solid rgba(255,159,90,0.5); }
                .ogc-goal-item.drag-over-top    { box-shadow:0 -2px 0 0 var(--warn) !important; z-index:10; position:relative; }
                .ogc-goal-item.drag-over-bottom { box-shadow:0  2px 0 0 var(--warn) !important; z-index:10; position:relative; }
                .ogc-goal-item:active { cursor:grabbing !important; }
                .ogc-goal-go { cursor:pointer; border-bottom:1px dotted rgba(63,216,234,0.6); }
                .ogc-goal-go:hover { color:#3fd8ea !important; }
                /* [v54.861] bloki Imperium Surowce — przeciąganie */
                .ogc-imp-block { position:relative; transition:opacity 0.2s; }
                .ogc-imp-block + .ogc-imp-block { border-top:1px solid rgba(255,255,255,0.05); }
                .ogc-imp-handle { position:absolute; top:6px; left:2px; z-index:3; font-size:11px; line-height:1; color:rgba(255,255,255,0.18); cursor:grab; user-select:none; padding:2px; touch-action:none; }
                .ogc-imp-block:hover .ogc-imp-handle { color:rgba(63,216,234,0.7); }
                .ogc-imp-block.drag-over-top    { box-shadow:0 -2px 0 0 #3fd8ea; z-index:10; }
                .ogc-imp-block.drag-over-bottom { box-shadow:0  2px 0 0 #3fd8ea; z-index:10; }
                /* [v54.574] Przyciski akcji celu — wspólny styl + hover (zastępuje inline onmouseover/out) */
                .ogc-goal-act-btn { cursor:pointer; background:transparent; border:none; opacity:0.35; transition:0.2s; padding:2px 3px; }
                .ogc-goal-act-btn:hover { opacity:1; }

                /* ── Utilities ── */
                .ogc-icon-btn { cursor:pointer; font-size:12px; vertical-align:middle; user-select:none; margin-left:5px; transition:transform 0.1s; }
                .ogc-icon-btn:hover { transform:scale(1.2); } .ogc-icon-btn:active { transform:scale(0.9); }
                .ogc-coord-link { color:var(--gold); text-decoration:none; font-weight:600; transition:color 0.15s; }
                .ogc-coord-link:hover { color:#f2c14e; }
                .ogc-copy-btn { cursor:pointer; font-size:9px; vertical-align:middle; margin-left:2px; opacity:0.3; transition:opacity 0.15s; user-select:none; }
                .ogc-copy-btn:hover { opacity:1; }
                /* [v54.570] Klasy komórek pełnego wiersza floty — zastępują powtarzany inline */
                .ogc-fleet-table { width:100%; border-collapse:collapse; font-size:11px; text-align:left; }
                /* [v54.571] Klasy wiersza MINI floty */
                .ogc-fleet-table-mini { width:100%; border-collapse:collapse; font-size:10px; text-align:left; background:rgba(0,0,0,0.2); }
                .ogc-scroll-title { display:block; overflow:hidden; white-space:nowrap; }
                .ogc-scroll-title.scrolling { animation:ogc-marquee var(--ogc-dur,8s) linear infinite; }

                /* ── Settings popup ── */
                #ogc-settings-popup { position:fixed; display:none; z-index:9999999; background:var(--bg0); border:1px solid var(--bg3); border-radius:var(--ogc-r3); padding:13px; box-shadow:0 10px 34px rgba(0,0,0,0.92); width:268px; max-width:calc(100vw - 16px); max-height:94vh; box-sizing:border-box; color:var(--t0); font-family:var(--ogc-font); font-size:var(--ogc-fs-xs); }
                /* [v54.694] Karty grup ustawień — styl jak sekcje popupu ekspedycji */
                .ogc-set-card { border:1px solid var(--bg3); border-radius:8px; background:#060c16; overflow:hidden; margin-bottom:10px; flex-shrink:0; }
                .ogc-set-card-hdr { display:flex; align-items:center; gap:7px; padding:7px 10px; background:rgba(255,255,255,0.022); border-bottom:1px solid var(--sep); }
                .ogc-set-card-hdr .i { font-size:12px; line-height:1; }
                .ogc-set-card-hdr .t { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em; color:#5d7188; flex:1; }
                .ogc-set-card-body { padding:3px 11px 5px; }
                .ogc-set-row { display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid var(--sep); gap:8px; }
                .ogc-set-card-body > .ogc-set-row:last-child { border-bottom:none; }
                .ogc-set-row:last-child { border-bottom:none; }
                .ogc-set-row label { flex:1; cursor:pointer; color:var(--t1); font-size:var(--ogc-fs-xs); }
                .ogc-set-row input[type=checkbox] { width:14px; height:14px; cursor:pointer; accent-color:var(--acc); flex-shrink:0; }
                .ogc-set-btn { cursor:pointer; padding:3px 8px; font-size:var(--ogc-fs-xs); border:1px solid var(--sep2); background:var(--bg3); color:var(--t1); border-radius:var(--ogc-r2); flex-shrink:0; transition:0.15s; font-family:var(--ogc-font); }
                .ogc-set-btn:hover { border-color:var(--acc); color:var(--acc); }
                .ogc-set-sublabel { font-size:9px; color:var(--t2); text-transform:uppercase; letter-spacing:.06em; margin:6px 0 6px; font-weight:700; }

                /* ── Animations ── */
                @keyframes ogc-row-blink { 0%,100%{background:rgba(255,107,122,0.18);} 50%{background:rgba(255,107,122,0.38);} }
                @keyframes ogc-evt-end-blink { 0%,100%{background:rgba(255,107,122,0.13); border-color:rgba(255,107,122,0.35);} 50%{background:rgba(255,107,122,0.28); border-color:rgba(255,107,122,0.7);} }
                @keyframes ogc-trade-pulse { 0%,100%{opacity:1;} 50%{opacity:0.3;} }
                @keyframes ogc-marquee { 0%{transform:translateX(0);} 100%{transform:translateX(var(--ogc-shift,-50%));} }
                @keyframes ogc-dt-hint-blink { 0%,100%{opacity:1;} 50%{opacity:0.2;} }
                .ogc-dt-hint { text-decoration:underline dotted; color:#ff9f5a; font-weight:bold; font-size:9px; margin-right:6px; white-space:nowrap; cursor:pointer; }
                @keyframes ogc-cl-pulse { 0%,100%{ background:rgba(255,159,90,0.22); box-shadow:0 0 0 rgba(255,159,90,0); } 50%{ background:rgba(255,159,90,0.6); box-shadow:0 0 8px rgba(255,159,90,0.85); } }
                .ogc-checklist-alert { background:rgba(255,159,90,0.35) !important; box-shadow:inset 0 0 0 1px #ff9f5a; border-color:#ff9f5a !important; color:#fff !important; }
                .ogc-trade-ready { text-shadow:0 0 6px rgba(99,224,161,0.45); }
                /* [v54.859] kwadracik stanu na belce zamiast migania: czerwony = pilne, pomarańczowy = brak konfiguracji, zielony = handel gotowy, szary = spokój */
                #ogc-state-sq { display:inline-block; width:8px; height:8px; border-radius:2px; background:#3a4350; margin:0 6px 0 2px; flex-shrink:0; vertical-align:middle; box-shadow:0 0 0 1px rgba(0,0,0,0.5); }
                #ogc-state-sq.alert { background:#ff6b7a; } #ogc-state-sq.warn { background:#ff9f5a; } #ogc-state-sq.ok { background:#63e0a1; }
                .ogc-strat-tab.active { filter:brightness(1.2); box-shadow:0 0 5px rgba(255,255,255,0.1); }

                /* ── Roll-up ── */
                #customOgamePanelFull.ogc-rolled-up > *:not(:first-child) { display:none !important; }   /* [v54.991] zwinięty = sam nagłówek (nazwa, zegar, FULL, —) */
            `;
            document.head.appendChild(style);
        },
        updateEventBadge: function(quiet) {
            let badge = App.State.ui.eventBadge || document.getElementById('ogc-event-badge');
            if (!badge) return;

            let hideForumEvents = App.Storage.getBool('ogc_hide_forum_events', false);
            let hideNews        = App.Storage.getBool('ogc_hide_news', false);

            let cached     = App.Storage.get('ogc_forum_events', null);
            let cachedNews = App.Storage.get('ogc_forum_news', null);

            if (!cached && (!cachedNews || cachedNews.items.length === 0)) { badge.style.display = 'none'; return; }

            let html = '';

            const _scrollHover = `(function(el){let s=el.classList.contains('ogc-scroll-title')?el:el.querySelector('.ogc-scroll-title');if(!s)return;let p=s.parentElement;if(!p)return;if(s.scrollWidth>p.clientWidth){p.style.textOverflow='clip';s.style.setProperty('--ogc-shift','-'+(s.scrollWidth-p.clientWidth+8)+'px');s.style.setProperty('--ogc-dur',(s.scrollWidth/30)+'s');s.classList.add('scrolling');}})(this)`;
            const _scrollLeave = `(function(el){let s=el.classList.contains('ogc-scroll-title')?el:el.querySelector('.ogc-scroll-title');if(s){s.classList.remove('scrolling');if(s.parentElement)s.parentElement.style.textOverflow='ellipsis';}})(this)`;

            // [v54.547] Chip-style event items
            const _mkEvt = (chipLabel, chipClass, title, link, isHot, dismissTitle = '') => {
                // [v54.841] FIX (bezpieczeństwo): title i link pochodzą z FORUM (tytuły wątków, tekst komórek tabeli
                //   tygodniowej) i trafiały do HTML przez szablon bez ucieczki. Komórka z zakodowanym `"><img onerror=…>`
                //   wyrywała się z atrybutu i WYKONYWAŁA kod w kontekście strony gry (potwierdzone testem). Teraz tekst jest
                //   escapowany, a link przepuszczany tylko jeśli to https do forum gameforge (inaczej brak onclick).
                const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                const okLink = (() => { try { const uo = new URL(String(link || '')); return uo.protocol === 'https:' && /^forum\.([a-z]{2}\.)?(ogame|origin\.ogame)\.gameforge\.com$/i.test(uo.hostname) && !/["'<>\\\s&;]/.test(uo.href) ? uo.href : ''; } catch (_) { return ''; } })();
                let isImportExport = title.toLowerCase().includes('import') && title.toLowerCase().includes('export');
                let bellHtml = '';
                if (isImportExport) {
                    let reminders = App.Storage.get('ogc_reminders', []);
                    let isReminderOn = reminders.includes(title);
                    bellHtml = `<span class="ogc-event-bell" data-title="${esc(title)}" style="cursor:pointer;font-size:11px;flex-shrink:0;transition:0.2s;filter:${isReminderOn?'drop-shadow(0 0 4px #f2c14e)':'grayscale(100%) opacity(0.4)'};" title="${isReminderOn?'WŁĄCZONE':'WYŁĄCZONE'}">${isReminderOn?'🔔':'🔕'}</span>`;
                }
                // Fix: single style attr (no duplicate), cursor always set
                let animStyle = isHot ? 'background:rgba(255,107,122,0.28);' : '';      // [v54.859] bez migania
                let dismissHtml = dismissTitle
                    ? `<span class="ogc-hot-dismiss ogc-evt-x" data-title="${esc(dismissTitle)}" onclick="event.stopPropagation();" title="Ukryj">✕</span>`
                    : '';
                // scroll: wrapper span has overflow, inner span is the scrollable title
                return `<div class="ogc-evt-item ${chipClass}${isHot ? ' ogc-hot' : ''}" style="cursor:pointer;${animStyle}" ${okLink ? `onclick="window.open('${okLink}','_blank', 'noopener')"` : ''} title="${esc(title)}">
                    ${bellHtml}
                    <span class="ogc-evt-chip">${chipLabel}</span>
                    <span class="ogc-evt-text" style="overflow:hidden;position:relative;"
                          onmouseenter="${_scrollHover}" onmouseleave="${_scrollLeave}"
                          ontouchstart="${_scrollHover}" ontouchend="${_scrollLeave}">
                        <span class="ogc-scroll-title">${esc(title)}</span>
                    </span>
                    ${dismissHtml}
                </div>`;
            };

            let nowBadge = Date.now();
            let dismissedHot = App.Storage.get('ogc_dismissed_hot', []);

            // [v54.837] Stan trwa/wkrótce liczymy TERAZ z pełnego harmonogramu (cached.all), a nie z listy
            //   zamrożonej w chwili pobrania z forum (odświeżanej co ~4 h) — event zaczynający się za godzinę
            //   przechodzi sam z wkrótce w trwa, a zakończony znika. Trwające: kończące się najwcześniej na górze;
            //   nadchodzące: tylko startujące w ciągu najbliższych 3 dni (wątek tygodniowy podaje cały tydzień
            //   naprzód — bez limitu pasek byłby zawalony), najbliższe pierwsze.
            const UPCOMING_HORIZON_MS = 3 * 86400000;
            let evOngoing = [], evUpcoming = [];
            if (cached && Array.isArray(cached.all)) {
                evOngoing  = cached.all.filter(ev => nowBadge >= ev.startTs && nowBadge <= ev.endTs).sort((x, y) => x.endTs - y.endTs);
                evUpcoming = cached.all.filter(ev => ev.startTs > nowBadge && ev.startTs - nowBadge <= UPCOMING_HORIZON_MS).sort((x, y) => x.startTs - y.startTs);
            } else if (cached) { evOngoing = cached.ongoing || []; evUpcoming = cached.upcoming || []; }

            // --- Dział 2: Nowości i Ogłoszenia ---
            if (!hideNews && cachedNews && cachedNews.items && cachedNews.items.length > 0) {
                cachedNews.items.forEach(news => {
                    if (news.endTs <= nowBadge) return;
                    if (dismissedHot.includes(news.title)) return;
                    if (news.isHot) {
                        html += _mkEvt('🔥 HOT', 'ogc-evt-hot', news.title, news.link, true, news.title);
                    } else {
                        html += _mkEvt('📰 NEWS', 'ogc-evt-news', news.title, news.link, false, news.title);
                    }
                });
            }

            // --- Dział 3: Eventy forum ---
            if (!hideForumEvents) {
                if (evOngoing.length > 0) {
                    let _sameDay = (a, b) => a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
                    evOngoing.forEach(ev => {
                        // [v54.581] "DZIŚ KONIEC" tylko gdy event kończy się DZIŚ kalendarzowo.
                        // Wcześniej: dowolny koniec w ciągu 24h — mylące, bo event kończący się
                        // jutro o 14:00 (np. Event Systemu Nagród) pokazywał "DZIŚ KONIEC".
                        // Dochodzi "JUTRO KONIEC" oraz godzina końca (gdy inna niż koniec dnia).
                        let endDate = new Date(ev.endTs), nowD = new Date(nowBadge), tomD = new Date(nowBadge + 86400000);
                        let hh = String(endDate.getHours()).padStart(2, '0'), mm = String(endDate.getMinutes()).padStart(2, '0');
                        let timeLabel = (hh === '23' && mm === '59') ? '' : ` ${hh}:${mm}`;
                        if (ev.endTs && _sameDay(endDate, nowD))      html += _mkEvt('⏰ DZIŚ KONIEC' + timeLabel,  'ogc-evt-end',  ev.title, ev.link, false);
                        else if (ev.endTs && _sameDay(endDate, tomD)) html += _mkEvt('🟠 JUTRO KONIEC' + timeLabel, 'ogc-evt-warn', ev.title, ev.link, false);
                        else                                          html += _mkEvt('🟢 TRWA',                    'ogc-evt-news', ev.title, ev.link, false);
                    });
                }
                if (evUpcoming.length > 0) {
                    evUpcoming.forEach(ev => {
                        let startDate = new Date(ev.startTs), nowDate = new Date(nowBadge);
                        let isToday = startDate.getDate()===nowDate.getDate() && startDate.getMonth()===nowDate.getMonth() && startDate.getFullYear()===nowDate.getFullYear();
                        let isTomorrow = ev.startTs && (ev.startTs - nowBadge < 86400000);
                        html += isToday   ? _mkEvt('⏳ DZISIAJ', 'ogc-evt-hot',  ev.title, ev.link, true)
                              : isTomorrow? _mkEvt('🟠 JUTRO',   'ogc-evt-warn', ev.title, ev.link, false)
                              :             _mkEvt('🟡 WKRÓTCE', 'ogc-evt-news', ev.title, ev.link, false);
                    });
                }
            }

            if (html !== '') {
                // Odczytujemy zapisany stan zwinięcia paska
                let isCollapsed = App.Storage.getBool('ogc_event_badge_collapsed', false);
                let toggleIcon = isCollapsed ? '▶' : '▼';
                // [v54.837] Wywołanie ciche (co minutę z garbageCollector): nie przebudowuj DOM, gdy lista się nie zmieniła.
                let _sig = html + '|' + isCollapsed + '|' + App.Storage.getBool('ogc_events_hidden', false);
                if (quiet && App.State._evtSig === _sig && badge.innerHTML) return;
                App.State._evtSig = _sig;

                // Liczenie widocznych elementów, żeby pokazać fajną liczbę w nawiasie
                let itemCount = 0;
                if (!hideNews && cachedNews && cachedNews.items) {
                    itemCount += cachedNews.items.filter(news => news.endTs > nowBadge && !dismissedHot.includes(news.title)).length;
                }
                if (!hideForumEvents) itemCount += evOngoing.length + evUpcoming.length;

                // Generowanie nagłówka (Wydarzenia i Newsy)
                let headerHtml = `
                    <div class="ogc-event-header" style="--ogc-strip-color:#f2c14e;">
                        <span class="ogc-sec-label" style="color:#8298af;">
                            <span class="ogc-sec-icon">📰</span>
                            Wydarzenia i Newsy
                            <span class="ogc-sec-count">(${itemCount})</span>
                        </span>
                        <span style="display:flex;align-items:center;gap:6px;">
                            <span class="ogc-section-toggle">${toggleIcon}</span>
                        </span>
                    </div>`;

                // Zawartość eventów (pusta, jeśli zwinięte)
                let contentHtml = isCollapsed ? '' : `<div class="ogc-event-items">${html}</div>`;

                badge.innerHTML = headerHtml + contentHtml;
                badge.style.display = 'flex';
                badge.style.flexDirection = 'column';

                // Respektuj ukrycie przez przycisk gazety
                if (App.Storage.getBool('ogc_events_hidden', false)) {
                    badge.style.display = 'none';
                }

                // Sync podświetlenia przycisku 🗞️ w toolbarze
                let nb = document.getElementById('ogc-news-toolbar-btn');
                if (nb) {
                    let isHid = App.Storage.getBool('ogc_events_hidden', false);
                    nb.style.borderColor = isHid ? 'rgba(242,193,78,0.15)' : 'rgba(242,193,78,0.55)';
                    nb.style.background  = isHid ? 'rgba(242,193,78,0.05)' : 'rgba(242,193,78,0.18)';
                    nb.style.opacity     = isHid ? '0.45' : '1';
                }

                // Obsługa kliknięcia w nagłówek (zapis i odświeżenie)
                try { if (App.Detach) App.Detach._decorateNodes(); } catch (_) { /* ⇱ dorysuje się przy następnym takcie */ }   // [v54.880]
                badge.querySelector('.ogc-event-header').onclick = (e) => {
                    e.stopPropagation();
                    App.Storage.setRaw('ogc_event_badge_collapsed', !isCollapsed);
                    App.UI.updateEventBadge();
                };

                badge.querySelectorAll('.ogc-event-bell').forEach(bellBtn => {
                    bellBtn.onclick = (e) => {
                        e.stopPropagation();
                        let title = bellBtn.getAttribute('data-title');
                        let reminders = App.Storage.get('ogc_reminders', []);
                        if (reminders.includes(title)) reminders = reminders.filter(t => t !== title);
                        else {
                            reminders.push(title);
                            // [v54.660] włączenie dzwonka = gest usera -> prosimy o zgodę na powiadomienia
                            try {
                                if (('Notification' in window) && Notification.permission === 'default'
                                    && App.Storage.getBool('ogc_notif_enabled', true)) {
                                    Notification.requestPermission();
                                }
                            } catch (e) {}
                        }
                        App.Storage.set('ogc_reminders', reminders);
                        App.UI.updateEventBadge();
                        if (App.Checklist) App.Checklist.updateButton();
                    };
                });
                badge.querySelectorAll('.ogc-hot-dismiss').forEach(btn => {
                    btn.onclick = (e) => {
                        e.stopPropagation();
                        let title = btn.getAttribute('data-title');
                        let dismissed = App.Storage.get('ogc_dismissed_hot', []);
                        if (!dismissed.includes(title)) dismissed.push(title);
                        App.Storage.set('ogc_dismissed_hot', dismissed);
                        App.UI.updateEventBadge();
                    };
                });
            } else { badge.style.display = 'none'; }
        },
        renderStratTables: function() {
            const stratData = {
                roctails: {
                    color: '#ff9f5a', headers: ["Slot", "Enklawa Medytacji", "Farma Kryształów", "Kuźnia Run", "Oriktorium", "Monument Skalny", "Centrum Badań Minerałów"],
                    rows: [
                        [1, 21, 22, '-', '-', '-', '-'], [2, 23, 23, '-', '-', '-', '-'], [3, 24, 25, '-', '-', '-', '-'], [4, 25, 26, '-', '-', '-', '-'], [5, 27, 27, '-', '-', '-', '-'], [6, 28, 29, '-', '-', '-', '-'],
                        [7, 43, 44, 5, '-', '-', '-'], [8, 45, 46, 7, '-', 1, '-'], [9, 47, 48, 8, '-', 1, '-'], [10, 48, 50, 8, '-', 2, '-'], [11, 50, 51, 8, '-', 2, '-'], [12, 51, 52, 8, '-', 2, '-'],
                        [13, 62, 64, 10, 8, 6, 2], [14, 64, 66, 12, 9, 7, 2], [15, 67, 69, 14, 10, 8, 3], [16, 70, 72, 14, 10, 9, 3], [17, 72, 75, 15, 11, 10, 4], [18, 75, 78, 16, 11, 10, 5]
                    ]
                },
                humans: {
                    color: '#5b9dff', headers: ["Slot", "Sektor Mieszkaniowy", "Farma Biosfery", "Akademia Nauk", "Centrum Neurokalibracji", "Magazyn Pożywienia", "Drapacz Chmur", "Laboratorium Biotechnologiczne"],
                    rows: [
                        [1, 22, 20, '-', '-', '-', '-', '-'], [2, 23, 22, '-', '-', '-', '-', '-'], [3, 23, 24, '-', '-', '-', '-', '-'], [4, 24, 25, '-', '-', '-', '-', '-'], [5, 27, 26, '-', '-', '-', '-', '-'], [6, 27, 28, '-', '-', '-', '-', '-'],
                        [7, 43, 43, 4, '-', 2, '-', 3], [8, 46, 44, 7, '-', 4, 2, 3], [9, 46, 46, 8, '-', 4, 4, 4], [10, 48, 47, 8, '-', 8, 4, 5], [11, 49, 48, 8, '-', 9, 4, 6], [12, 50, 49, 8, '-', 9, 4, 6],
                        [13, 61, 59, 11, 7, 17, 11, 14], [14, 63, 60, 12, 8, 25, 16, 16], [15, 66, 62, 13, 9, 26, 19, 19], [16, 69, 65, 13, 9, 31, 19, 20], [17, 71, 66, 14, 10, 38, 27, 23], [18, 74, 68, 15, 10, 42, 29, 27]
                    ]
                },
                kaeleshowie: {
                    color: '#3fd8ea', headers: ["Slot", "Refugium", "Kondensator Antymaterii", "Pawilony Poznania", "Forum Transcendencji", "Konwektor Antymaterii", "Akcelerator Metamorfozy", "Psioniczny Modulator"],
                    rows: [
                        [1, 20, 20, '-', '-', '-', '-', '-'], [2, 21, 22, '-', '-', '-', '-', '-'], [3, 23, 23, '-', '-', '-', '-', '-'], [4, 24, 24, '-', '-', '-', '-', '-'], [5, 25, 26, '-', '-', '-', '-', '-'], [6, 27, 27, '-', '-', '-', '-', '-'],
                        [7, 43, 45, 3, '-', '-', 1, '-'], [8, 44, 46, 6, '-', '-', 1, '-'], [9, 46, 48, 6, '-', 2, 3, 2], [10, 47, 49, 7, '-', 2, 3, 2], [11, 48, 50, 7, '-', 3, 4, 2], [12, 49, 51, 7, '-', 3, 4, 2],
                        [13, 60, 62, 10, 6, 13, 18, 6], [14, 62, 64, 11, 7, 15, 18, 7], [15, 65, 67, 11, 8, 15, 21, 7], [16, 67, 69, 12, 8, 19, 30, 9], [17, 69, 71, 13, 9, 19, 34, 11], [18, 72, 74, 13, 9, 22, 40, 11]
                    ]
                },
                mechs: {
                    color: '#a97bff', headers: ["Slot", "Linia Produkcyjna", "Fabryka Komórek Fuzyjnych", "Aktualizacja Sieci", "Centrum Kwantowe", "Linia Produkcyjna Mikrochipów", "Hala Montażowa"],
                    rows: [
                        [1, 17, 20, '-', '-', '-', '-'], [2, 19, 21, '-', '-', '-', '-'], [3, 20, 23, '-', '-', '-', '-'], [4, 21, 24, '-', '-', '-', '-'], [5, 23, 26, '-', '-', '-', '-'], [6, 24, 28, '-', '-', '-', '-'],
                        [7, 41, 49, 3, '-', 0, 1], [8, 43, 50, 5, '-', 1, 2], [9, 44, 52, 6, '-', 2, 2], [10, 45, 53, 7, '-', 2, 2], [11, 46, 54, 7, '-', 4, 4], [12, 47, 55, 7, '-', 4, 5],
                        [13, 59, 69, 10, 6, 12, 11], [14, 61, 71, 11, 7, 16, 13], [15, 64, 74, 11, 8, 21, 16], [16, 67, 77, 12, 8, 25, 18], [17, 69, 80, 13, 9, 25, 21], [18, 72, 83, 14, 9, 30, 22]
                    ]
                },
                builds: {
                    color: '#63e0a1', headers: ["Slot", "Max Zbieracz", "Zbieracz / Expy", "Max Lotnik", "Zbieracz / Lotnik", "Expy / Lotnik"],
                    rows: [
                        [1, "Technologia Katalizatora", "Technologia Katalizatora" , "System Odzyskiwania Ciepła", "System Odzyskiwania Ciepła", "System Odzyskiwania Ciepła"],
                        [2, "Wysokowydajne Ekstraktory", "Wysokowydajne Ekstraktory", "Napęd Plazmowy", "Wysokowydajne Ekstraktory", "Wysokowydajne Ekstraktory"],
                        [3, "Wysokoenergetyczne Systemy Pomp", "Wysokoenergetyczne Systemy Pomp", "Moduł Wydajności", "Moduł Wydajności", "Moduł Wydajności"],
                        [4, "Rozszerzanie Ładowni (Statki Cywilne)", "Telekinetyczna Wiązka Holownicza", "Rozszerzanie Ładowni (Statki Cywilne)", "Rozszerzanie Ładowni (Statki Cywilne)", "Telekinetyczna Wiązka Holownicza"],
                        [5, "Wydobywanie Magmowe", "Ulepszona Technologia Sensorów", "Remont Kapitalny (Lekki Myśliwiec)", "Wydobywanie Magmowe", "Ulepszona Technologia Sensorów"],
                        [6, "Zautomatyzowane Linie Wydobywcze", "Zautomatyzowane Linie Wydobywcze", "Neuromodalny Kompresor", "Zautomatyzowane Linie Wydobywcze", "Zautomatyzowane Linie Wydobywcze"],
                        [7, "Sondowanie Głębinowe", "Sondowanie Głębinowe", "Sondowanie Głębinowe", "Sondowanie Głębinowe", "Sondowanie Głębinowe"],
                        [8, "Ulepszone Technologie Wydobywcze", "Ulepszone Technologie Wydobywcze", "Eksperymentalna Technologia Recyklingu", "Eksperymentalna Technologia Recyklingu", "Eksperymentalna Technologia Recyklingu"],
                        [9, "Ulepszony Stellarator", "Ulepszony Stellarator", "Remont Kapitalny (Krążownik)", "Remont Kapitalny (Krążownik)", "Remont Kapitalny (Krążownik)"],
                        [10, "Hartowane Diamentowe Świdry Wiertnicze", "Hartowane Diamentowe Świdry Wiertnicze", "Krążownik Mk II", "Hartowane Diamentowe Świdry Wiertnicze", "Krążownik Mk II"],
                        [11, "Sejsmiczna Technologia Wydobycia", "Szósty Zmysł", "Ulepszona Technologia Laboratoryjna", "Ulepszona Technologia Laboratoryjna", "Szósty Zmysł"],
                        [12, "Psycho-Harmonizer", "Psycho-Harmonizer", "Remont Kapitalny (Okręt Wojenny)", "Psycho-Harmonizer", "Remont Kapitalny (Okręt Wojenny)"],
                        [13, "Sztuczna Inteligencja Zbiorowa", "Sztuczna Inteligencja Zbiorowa", "Sztuczna Inteligencja Zbiorowa", "Sztuczna Inteligencja Zbiorowa", "Sztuczna Inteligencja Zbiorowa"],
                        [14, "Przetaktowanie (Duży Transporter)", "Przetaktowanie (Duży Transporter)", "Remont Kapitalny (Pancernik)", "Remont Kapitalny (Pancernik)", "Remont Kapitalny (Pancernik)"],
                        [15, "Sensory Grawitacyjne", "Sensory Grawitacyjne", "Niszczyciel Mk II", "Niszczyciel Mk II", "Sensory Grawitacyjne"],
                        [16, "Obsydianowe Wzmocnienie Osłon", "Obsydianowe Wzmocnienie Osłon", "Pancernik Mk II", "Pancernik Mk II", "Pancernik Mk II"],
                        [17, "Roboty-Asystenci", "Roboty-Asystenci", "Roboty-Asystenci", "Roboty-Asystenci", "Roboty-Asystenci"],
                        [18, "Kolektorowe Wzmocnienie Rock'talów", "Wzmocnienie Odkrywcy Kaeleshów", "Wzmocnienie Generała Mechów", "Kolektorowe Wzmocnienie Rock'talów", "Wzmocnienie Odkrywcy Kaeleshów"]
                    ]
                }
            };

            const lfBuildingMap = {
                'Enklawa Medytacji': '12101', 'Farma Kryształów': '12102', 'Kuźnia Run': '12103', 'Oriktorium': '12104', 'Monument Skalny': '12107', 'Centrum Badań Minerałów': '12110',
                'Sektor Mieszkaniowy': '11101', 'Farma Biosfery': '11102', 'Akademia Nauk': '11104', 'Centrum Neurokalibracji': '11105', 'Magazyn Pożywienia': '11107', 'Drapacz Chmur': '11109', 'Laboratorium Biotechnologiczne': '11110',
                'Refugium': '14101', 'Kondensator Antymaterii': '14102', 'Pawilony Poznania': '14104', 'Forum Transcendencji': '14105', 'Konwektor Antymaterii': '14106', 'Akcelerator Metamorfozy': '14108', 'Psioniczny Modulator': '14110',
                'Linia Produkcyjna': '13101', 'Fabryka Komórek Fuzyjnych': '13102', 'Aktualizacja Sieci': '13104', 'Centrum Kwantowe': '13105', 'Linia Produkcyjna Mikrochipów': '13108', 'Hala Montażowa': '13109'
            };

            const renderTable = (id, data) => {
                let lfDataRaw = App.Storage.get('ogc_lf_buildings', {activeLF: 0, buildings: {}});
                let lfData = lfDataRaw.buildings;
                let hasData = lfDataRaw.activeLF > 0 || Object.keys(lfData).length > 0;
                let hideTooltips = App.Storage.getBool('ogc_hide_lf_tooltips', false);

                // [55.012] Badanie → rasa (11… Ludzie, 12… Rock'tal, 13… Mechy, 14… Kaeleshowie) po nazwie z listy nazw FŻ — kolory jak przyciski ras
                const LF_RACE_COL = { 1: '#5b9dff', 2: '#ff9f5a', 3: '#a97bff', 4: '#3fd8ea' };
                const _lfNameRace = (() => { const m = {}, N = App.Config.lfNames || {}, norm = x => String(x).toLowerCase().replace(/[^a-ząćęłńóśźż0-9]/g, '');
                    Object.keys(N).forEach(k => { if (/^1[1-4]2[0-9][0-9]$/.test(k)) m[norm(N[k])] = +k[1]; }); return { m: m, norm: norm }; })();
                const lfRaceColor = (name) => { const r = _lfNameRace.m[_lfNameRace.norm(name)]; return r ? LF_RACE_COL[r] : ''; };
                const getTooltip = (name) => {
                    if (hideTooltips || !App.Config.lfDescriptions || !App.Config.lfDescriptions[name]) return '';
                    let safeDesc = App.Config.lfDescriptions[name].replace(/"/g, '&quot;');
                    return `title="Nazwa: ${name}&#10;Opis: ${safeDesc}"`;
                };

                let t = `<table id="strat-tbl-${id}" class="ogc-strat-tbl" style="width:100%; border-collapse:collapse; text-align:center; display:none; font-size:10px; margin-top:10px;">`;
                t += `<tr style="background:${data.color}22; color:${data.color}; border-bottom:1px solid ${data.color};">`;

                t += data.headers.map(h => {
                    let mappedId = lfBuildingMap[h];
                    let lvlInfo = (hasData && mappedId) ? `<br><span style="color:#fff; font-size:9px; opacity:0.8;">(Poz: ${lfData[mappedId] || 0})</span>` : '';
                    let tooltip = getTooltip(h);
                    return `<th ${tooltip} style="padding:6px; ${tooltip ? 'cursor:help;' : ''}">${h}${lvlInfo}</th>`;
                }).join('');
                t += `</tr>`;

                let rowStatuses = [];
                let nextSlotFound = false;

                if (id !== 'builds') {
                    data.rows.forEach((r) => {
                        let isRowMet = true;
                        let hasReqs = false;

                        r.forEach((c, cIdx) => {
                            if (cIdx === 0) return;
                            let mappedId = lfBuildingMap[data.headers[cIdx]];
                            if (hasData && c !== '-' && mappedId) {
                                hasReqs = true;
                                let currLvl = lfData[mappedId] || 0;
                                let targetLvl = parseInt(c) || 0;
                                if (currLvl < targetLvl) isRowMet = false;
                            }
                        });

                        if (!hasData || !hasReqs) isRowMet = false;

                        if (isRowMet) rowStatuses.push('MET');
                        else if (!nextSlotFound) { rowStatuses.push('NEXT'); nextSlotFound = true; }
                        else rowStatuses.push('FUTURE');
                    });
                }

                data.rows.forEach((r, rIdx) => {
                    let slot = r[0];
                    let tierBg = slot <= 6 ? 'rgba(255,107,122,0.06)' : (slot <= 12 ? 'rgba(99,224,161,0.04)' : 'rgba(91,157,255,0.06)');
                    let status = id !== 'builds' ? rowStatuses[rIdx] : 'NONE';

                    if (status === 'NEXT') tierBg = 'rgba(255,159,90,0.15)';
                    else if (status === 'FUTURE') tierBg = 'rgba(100, 100, 100, 0.05)';

                    t += `<tr style="background:${tierBg}; border-bottom:1px solid rgba(255,255,255,0.02);">`;
                    r.forEach((c, cIdx) => {
                        if (cIdx === 0) {
                            let slotText = c;
                            if (status === 'MET') slotText = `${c} <span style="color:#63e0a1" title="${App.I18N.t('lfReqMet') || 'Zrobione'}">✔</span>`;
                            if (status === 'NEXT') slotText = `${c} <span style="color:#ff9f5a" title="${App.I18N.t('lfNext') || 'Następny cel'}">🎯</span>`;
                            let op = status === 'FUTURE' ? 'opacity:0.4;' : '';
                            t += `<td style="padding:5px; color:${data.color}; font-weight:bold; white-space:nowrap; border-right:1px solid rgba(255,255,255,0.02); ${op}">${slotText}</td>`;
                        } else {
                            let colColor = c === '-' ? '#1c3450' : '#8298af';
                            let fw = 'normal';
                            let bg = 'transparent';

                            let mappedId = lfBuildingMap[data.headers[cIdx]];
                            if (id !== 'builds' && hasData && c !== '-' && mappedId) {
                                let currLvl = lfData[mappedId] || 0;
                                let targetLvl = parseInt(c) || 0;
                                if (currLvl >= targetLvl) { colColor = '#63e0a1'; }
                                else if (status === 'NEXT') { colColor = '#ff9f5a'; fw = 'bold'; bg = 'rgba(255,159,90,0.1)'; }
                            }

                            let op = status === 'FUTURE' ? 'opacity:0.4;' : '';
                            let ttName = (id === 'builds') ? c : data.headers[cIdx];
                            let tooltip = (c !== '-') ? getTooltip(ttName) : '';

                            if (tooltip && id === 'builds') colColor = '#dce9f6';
                            if (id === 'builds' && c !== '-') { const rc = lfRaceColor(c); if (rc) { colColor = rc; bg = rc + '14'; } }   // [55.012] kolor rasy, z której pochodzi badanie

                            t += `<td ${tooltip} style="padding:5px; background:${bg}; color:${colColor}; font-weight:${fw}; border-right:1px solid rgba(255,255,255,0.02); ${tooltip ? 'cursor:help;' : ''} ${op}">${c}</td>`;
                        }
                    });
                    t += `</tr>`;
                });
                t += `</table>`;
                return t;
            };

            const renderTechTable = () => {
                const raceData = {
                    humans: {
                        b: ["Sektor Mieszkaniowy", "Farma Biosfery", "Centrum Badań", "Akademia Nauk", "Centrum Neurokalibracji", "Wysokoenergetyczne Wytapianie", "Magazyn Pożywienia", "Wydobywanie Fuzyjne", "Drapacz Chmur", "Laboratorium Biotechnologiczne", "Metropolis", "Osłona Planetarna"],
                        t: ["Międzygalaktyczni Posłańcy", "Wysokowydajne Ekstraktory", "Napędy Fuzyjne", "Generator Kamuflażu", "Orbitalna Kryjówka", "Badania SI", "Wysokowydajny Terraformer", "Ulepszone Technologie Wydobywcze", "Lekki Myśliwiec Mk II", "Krążownik Mk II", "Ulepszona Technologia Laboratoryjna", "Terraformer Plazmowy", "Mechanizmy Niskotemperaturowe", "Bombowiec Mk II", "Niszczyciel Mk II", "Pancernik Mk II", "Roboty-Asystenci", "Superkomputer"]
                    },
                    rocktal: {
                        b: ["Enklawa Medytacji", "Farma Kryształów", "Technologikum Run", "Kuźnia Run", "Oriktorium", "Magma", "Komory Zakłóceń", "Monument Skalny", "Rafineria Kryształów", "Syntezator Deuteru", "Centrum Badań Minerałów", "Fabryka Wydajnego Recyklingu"],
                        t: ["Baterie Wulkaniczne", "Akustyczne Sondowanie", "Wysokoenergetyczne Systemy Pomp", "Rozszerzanie Ładowni (Statki Cywilne)", "Wydobywanie Magmowe", "Elektrownie Geotermalne", "Sondowanie Głębinowe", "Wzmocnienie Kryształów Jonowych (Ciężki Myśliwiec)", "Ulepszony Stellarator", "Hartowane Diamentowe Świdry Wiertnicze", "Sejsmiczna Technologia Wydobycia", "Magmowy System Pomp", "Moduły Kryształów Jonowych", "Zoptymalizowana Konstrukcja Silosów", "Diamentowy Przekaźnik Energii", "Obsydianowe Wzmocnienie Osłon", "Osłony Runiczne", "Kolektorowe Wzmocnienie Rock'talów"]
                    },
                    mechs: {
                        b: ["Linia Produkcyjna", "Fabryka Komórek Fuzyjnych", "Centrum Badań Robotyki", "Aktualizacja Sieci", "Centrum Kwantowe", "Zautomatyzowane Centrum Montażowe", "Wysokowydajnościowy Transformator", "Linia Produkcyjna Mikrochipów", "Hala Montażowa", "Wysokowydajny Syntezator", "Masowa Produkcja Chipów", "Nano-Boty Naprawcze"],
                        t: ["Technologia Katalizatora", "Napęd Plazmowy", "Moduł Wydajności", "SI Depozytu", "Remont Kapitalny (Lekki Myśliwiec)", "Zautomatyzowane Linie Wydobywcze", "Ulepszona SI Drony", "Eksperymentalna Technologia Recyklingu", "Remont Kapitalny (Krążownik)", "Autopilot \"Slingshot\"", "Wysokotemperaturowe Nadprzewodniki", "Remont Kapitalny (Okręt Wojenny)", "Sztuczna Inteligencja Zbiorowa", "Remont Kapitalny (Pancernik)", "Remont Kapitalny (Bombowiec)", "Remont Kapitalny (Niszczyciel)", "Eksperymentalna Technologia Bojowa", "Wzmocnienie Generała Mechów"]
                    },
                    kaelesh: {
                        b: ["Refugium", "Kondensator Antymaterii", "Komnata Snów", "Pawilony Poznania", "Forum Transcendencji", "Konwektor Antymaterii", "Klonoratorium", "Akcelerator Metamorfozy", "Bio-Modyfikator", "Psioniczny Modulator", "Hala Fabrykacji Statków", "Supra-Refraktor"],
                        t: ["System Odzyskiwania Ciepła", "Technika Procesowa Siarczków", "Psioniczna Sieć", "Telekinetyczna Wiązka Holownicza", "Ulepszona Technologia Sensorów", "Neuromodalny Kompresor", "Neuro-Interfejs", "Superglobalna Sieć Analizy", "Przetaktowanie (Ciężki Myśliwiec)", "System Telekinetycznego Suwu", "Szósty Zmysł", "Psycho-Harmonizer", "Wydajna Inteligencja Zbiorowa", "Przetaktowanie (Duży Transporter)", "Sensory Grawitacyjne", "Przetaktowanie (Okręt Wojenny)", "Psioniczna Matryca Ochronna", "Wzmocnienie Odkrywcy Kaeleshów"]
                    }
                };

                const renderRaceContent = (id, bList, tList) => {
                    let bHtml = bList.map(item => `<div style="padding:6px; border-bottom:1px solid rgba(255,255,255,0.03); background:rgba(0,0,0,0.2); border-radius:3px;"><div style="color:#f2c14e; font-weight:bold; font-size:10px; margin-bottom:2px;">${item}</div><div style="color:#8298af; font-size:9px; line-height:1.3;">${App.Config.lfDescriptions[item] || 'Brak opisu'}</div></div>`).join('');
                    let tHtml = tList.map(item => `<div style="padding:6px; border-bottom:1px solid rgba(255,255,255,0.03); background:rgba(0,0,0,0.2); border-radius:3px;"><div style="color:#ff6b7a; font-weight:bold; font-size:10px; margin-bottom:2px;">${item}</div><div style="color:#8298af; font-size:9px; line-height:1.3;">${App.Config.lfDescriptions[item] || 'Brak opisu'}</div></div>`).join('');
                    return `<div id="ogc-dict-${id}" class="ogc-dict-content" style="display:none; max-height:450px; overflow-y:auto; padding-right:5px; text-align:left;">
                                <div style="color:#f2c14e; font-weight:bold; border-bottom:1px solid rgba(242,193,78,0.2); margin-bottom:6px; padding-bottom:3px; font-size:11px;">🏢 Budynki (12 Poziomów)</div>
                                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px;">${bHtml}</div>
                                <div style="color:#ff6b7a; font-weight:bold; border-bottom:1px solid rgba(255,107,122,0.2); margin-bottom:6px; padding-bottom:3px; font-size:11px;">🔬 Badania (18 Slotów)</div>
                                <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">${tHtml}</div>
                            </div>`;
                };

                let content = `
                    <style>
                        #ogc-dict-tab-h:checked ~ #ogc-dict-humans { display: block !important; }
                        #ogc-dict-tab-r:checked ~ #ogc-dict-rocktal { display: block !important; }
                        #ogc-dict-tab-m:checked ~ #ogc-dict-mechs { display: block !important; }
                        #ogc-dict-tab-k:checked ~ #ogc-dict-kaelesh { display: block !important; }
                        .ogc-dict-btn { cursor:pointer; padding:6px 10px; border-radius:3px; font-weight:bold; font-size:10px; border:1px solid #0f1c2e; background:#0b1524; color:#8298af; transition:0.2s; }
                        #ogc-dict-tab-h:checked ~ .ogc-dict-nav label[for="ogc-dict-tab-h"] { background:rgba(91,157,255,0.2); color:#5b9dff; border-color:#5b9dff; }
                        #ogc-dict-tab-r:checked ~ .ogc-dict-nav label[for="ogc-dict-tab-r"] { background:rgba(255,159,90,0.2); color:#ff9f5a; border-color:#ff9f5a; }
                        #ogc-dict-tab-m:checked ~ .ogc-dict-nav label[for="ogc-dict-tab-m"] { background:rgba(169,123,255,0.2); color:#a97bff; border-color:#a97bff; }
                        #ogc-dict-tab-k:checked ~ .ogc-dict-nav label[for="ogc-dict-tab-k"] { background:rgba(63,216,234,0.2); color:#3fd8ea; border-color:#3fd8ea; }
                    </style>
                    <div style="position:relative; width:100%;">
                        <input type="radio" id="ogc-dict-tab-h" name="ogc-dict-races" style="display:none;" checked>
                        <input type="radio" id="ogc-dict-tab-r" name="ogc-dict-races" style="display:none;">
                        <input type="radio" id="ogc-dict-tab-m" name="ogc-dict-races" style="display:none;">
                        <input type="radio" id="ogc-dict-tab-k" name="ogc-dict-races" style="display:none;">
                        <div class="ogc-dict-nav" style="display:flex; justify-content:center; gap:6px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid rgba(255,255,255,0.05);">
                            <label for="ogc-dict-tab-h" class="ogc-dict-btn">👩 Ludzie</label>
                            <label for="ogc-dict-tab-r" class="ogc-dict-btn">🪨 Rock'tal</label>
                            <label for="ogc-dict-tab-m" class="ogc-dict-btn">🤖 Mechy</label>
                            <label for="ogc-dict-tab-k" class="ogc-dict-btn">🩲 Kaeleshowie</label>
                        </div>
                        ${renderRaceContent('humans', raceData.humans.b, raceData.humans.t)}
                        ${renderRaceContent('rocktal', raceData.rocktal.b, raceData.rocktal.t)}
                        ${renderRaceContent('mechs', raceData.mechs.b, raceData.mechs.t)}
                        ${renderRaceContent('kaelesh', raceData.kaelesh.b, raceData.kaelesh.t)}
                    </div>
                `;

                return `<table id="strat-tbl-techs" class="ogc-strat-tbl" style="display:none; width:100%; margin-top:10px; text-align:center; background:rgba(255,107,122,0.05); border:1px solid rgba(255,107,122,0.2); border-radius:4px;">
                            <tr><td style="padding:10px;">${content}</td></tr>
                        </table>`;
            };

            return renderTable('roctails', stratData.roctails) +
                   renderTable('humans', stratData.humans) +
                   renderTable('kaeleshowie', stratData.kaeleshowie) +
                   renderTable('mechs', stratData.mechs) +
                   renderTable('builds', stratData.builds) +
                   renderTechTable();
        },
        buildModals: function() {
            const dialogBox = document.createElement('div');
            dialogBox.id = 'ogc-dialog-box';
            dialogBox.style.cssText = 'display:none; position:fixed; top:50%; left:50%; transform:translate(-50%, -50%); z-index:2147483647; pointer-events:auto; background:rgba(6,12,22,0.97); border:1px solid #ff6b7a; border-radius:4px; padding:15px; color:#cbdcf0; box-shadow:0 0 30px rgba(0,0,0,1); width:90vw; max-width:680px; max-height:85vh; text-align:center; font-family:Verdana; font-size:12px; backdrop-filter: blur(2px); box-sizing:border-box; display:none; flex-direction:column;';
            dialogBox.innerHTML = `
                <div id="ogc-dialog-title" style="font-weight:bold; color:#ff6b7a; margin-bottom:10px; font-size:14px; text-transform:uppercase; border-bottom:1px solid rgba(255,107,122,0.3); padding-bottom:5px;">Komunikat</div>
                <div id="ogc-dialog-msg" style="margin-bottom:20px; line-height:1.5; color:#dce9f6; overflow-y:auto; max-height:65vh; text-align:left; padding-right:4px;"></div>
                <div id="ogc-dialog-buttons" style="display:flex; justify-content:center; gap:10px; flex-shrink:0;"></div>
            `;
            document.body.appendChild(dialogBox);
            App.State.ui.dialogBox = dialogBox;

            const customCalendar = document.createElement('div');
            customCalendar.id = 'ogc-calendar-popup';
            customCalendar.style.cssText = 'position:fixed; display:none; z-index:9999999; background:#060c16; border:1px solid #0f1c2e; border-radius:4px; padding:10px; box-shadow:0 5px 15px rgba(0,0,0,0.9); width:200px; color:#8298af; font-family:Verdana; font-size:11px;';
            customCalendar.innerHTML = `
                <div style="display:flex; align-items:center; gap:9px; padding-bottom:10px; margin-bottom:11px; border-bottom:1px solid #060c16;">
                    <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #13233a;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">📅</div>
                    <span style="font-weight:700; color:#5b9dff; font-size:13px; letter-spacing:-0.2px;">Powrót floty</span>
                </div>
                <div style="border-radius:8px; border:1px solid #0b1524; background:#060c16; padding:8px; margin-bottom:10px; text-align:center;">
                    <div style="margin-bottom:5px; font-size:9px; color:#5d7188; font-weight:700; text-transform:uppercase; letter-spacing:0.06em;">Czas startu</div>
                    <input type="text" id="ogc-start-time" style="width:150px; background:#060c16; color:#8298af; border:1px solid #0b1524; text-align:center; border-radius:5px; outline:none; font-family:'JetBrains Mono',monospace; font-size:10px; padding:4px;">
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-weight:700;">
                    <span id="ogc-cal-prev" style="cursor:pointer; padding:3px 9px; background:#060c16; border:1px solid #0f1c2e; border-radius:5px; color:#8298af;">&lt;</span>
                    <span id="ogc-cal-month-year" style="color:#5b9dff; font-size:12px;">...</span>
                    <span id="ogc-cal-next" style="cursor:pointer; padding:3px 9px; background:#060c16; border:1px solid #0f1c2e; border-radius:5px; color:#8298af;">&gt;</span>
                </div>
                <div style="display:grid; grid-template-columns:repeat(7, 1fr); text-align:center; margin-bottom:4px; font-size:9px; color:#1c3450; font-weight:600;"><div>Pn</div><div>Wt</div><div>Śr</div><div>Cz</div><div>Pt</div><div>Sb</div><div>Nd</div></div>
                <div id="ogc-cal-grid" style="display:grid; grid-template-columns:repeat(7, 1fr); gap:3px; text-align:center; margin-bottom:12px;"></div>
                <div style="border-radius:8px; border:1px solid rgba(99,224,161,0.25); background:rgba(99,224,161,0.04); padding:9px; margin-bottom:11px; text-align:center;">
                    <div style="margin-bottom:6px; font-size:9px; color:#63e0a1; font-weight:700; text-transform:uppercase; letter-spacing:0.06em;">Czas powrotu</div>
                    <input type="number" id="ogc-hh" min="0" max="23" style="width:36px; background:#060c16; color:#63e0a1; border:1px solid #0b1524; text-align:center; border-radius:5px; outline:none; font-family:'JetBrains Mono',monospace; padding:4px;"> :
                    <input type="number" id="ogc-mm" min="0" max="59" style="width:36px; background:#060c16; color:#63e0a1; border:1px solid #0b1524; text-align:center; border-radius:5px; outline:none; font-family:'JetBrains Mono',monospace; padding:4px;"> :
                    <input type="number" id="ogc-ss" min="0" max="59" style="width:36px; background:#060c16; color:#63e0a1; border:1px solid #0b1524; text-align:center; border-radius:5px; outline:none; font-family:'JetBrains Mono',monospace; padding:4px;">
                </div>
                <div style="display:flex; gap:7px;">
                    <button id="ogc-cal-cancel" style="flex:1; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; padding:6px 0; cursor:pointer; font-size:11px; font-weight:600;">Anuluj</button>
                    <button id="ogc-cal-save" style="flex:1; background:rgba(99,224,161,0.12); color:#3fd8ea; border:1px solid rgba(99,224,161,0.4); border-radius:6px; padding:6px 0; cursor:pointer; font-weight:700; font-size:11px;">Zapisz</button>
                </div>
            `;
            document.body.appendChild(customCalendar);
            App.State.ui.customCalendar = customCalendar;

            const stratPopup = document.createElement('div');
            stratPopup.id = 'ogc-strat-popup';
            stratPopup.style.cssText = 'position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.98); border:1px solid #0b1524; border-radius:10px; padding:15px; box-shadow:0 12px 44px rgba(0,0,0,0.92); width:85vw; max-width:700px; max-height:90vh; min-width:min(400px, calc(100vw - 16px)); min-height:300px; box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px; flex-direction:column; resize:both; overflow:hidden;';

            let stratHtml = `
                <div id="ogc-strat-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:13px; border-bottom:1px solid #060c16; padding-bottom:11px; flex-shrink:0; cursor:move; user-select:none;">
                    <div style="display:flex; align-items:center; flex-wrap:wrap; gap:7px; padding-bottom:2px;">
                        <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #a97bff;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🧬</div>
                        <span style="font-weight:700; color:#a97bff; font-size:14px; letter-spacing:-0.2px; pointer-events:none; margin-right:6px;">${App.I18N.t('stratMainTitle').replace(/^\S+\s/, '')}</span>
                        <a href="https://forum.origin.ogame.gameforge.com/forum/thread/153-lifeforms-faq/" target="_blank" title="Tabele budowy krok po kroku (Forum Origin)" style="color:#8298af; font-size:9px; text-decoration:none; background:rgba(255,255,255,0.05); padding:3px 6px; border-radius:3px; border:1px solid rgba(255,255,255,0.1); transition:0.2s; white-space:nowrap;" onmouseover="this.style.color='#fff'; this.style.borderColor='#a97bff';" onmouseout="this.style.color='#8298af'; this.style.borderColor='rgba(255,255,255,0.1)';">🔗 Tabele (RiV)</a>
                        <a href="https://forum.pl.ogame.gameforge.com/forum/board/3-eventy/" target="_blank" title="Wybór badań dla klas - autor: AstralCodex" style="color:#8298af; font-size:9px; text-decoration:none; background:rgba(255,255,255,0.05); padding:3px 6px; border-radius:3px; border:1px solid rgba(255,255,255,0.1); transition:0.2s; white-space:nowrap;" onmouseover="this.style.color='#fff'; this.style.borderColor='#a97bff';" onmouseout="this.style.color='#8298af'; this.style.borderColor='rgba(255,255,255,0.1)';">🔗 Klasy (AstralCodex)</a>
                        <a href="https://forum.pl.ogame.gameforge.com/forum/thread/12475-formy-%C5%BCycia/?postID=64329" target="_blank" title="Opisy mechaniki FŻ (Forum PL / Ruda)" style="color:#8298af; font-size:9px; text-decoration:none; background:rgba(255,255,255,0.05); padding:3px 6px; border-radius:3px; border:1px solid rgba(255,255,255,0.1); transition:0.2s; white-space:nowrap;" onmouseover="this.style.color='#fff'; this.style.borderColor='#a97bff';" onmouseout="this.style.color='#8298af'; this.style.borderColor='rgba(255,255,255,0.1)';">🔗 FAQ (Ruda)</a>
                    </div>
                    <div style="display:flex; align-items:center; gap:5px;">
                        <button id="ogc-strat-pin" style="cursor:pointer; background:#060c16; border:1px solid #0b1524; color:#5d7188; border-radius:5px; padding:3px 8px; font-size:9px; white-space:nowrap; transition:0.2s;" title="Zablokuj pozycję okna na ekranie">${App.I18N.t('pin')}</button>
                        <span id="ogc-strat-close" style="cursor:pointer; color:#5d7188; font-size:16px; line-height:1; padding:2px 5px; border-radius:4px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                    </div>
                </div>
                <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; flex-shrink:0;">
                    <button class="ogc-strat-tab" data-target="roctails" data-color="#ff9f5a" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">🪨 Roctailowie</button>
                    <button class="ogc-strat-tab" data-target="humans" data-color="#5b9dff" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">👤 Ludzie</button>
                    <button class="ogc-strat-tab" data-target="mechs" data-color="#a97bff" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">🤖 Mechy</button>
                    <button class="ogc-strat-tab" data-target="kaeleshowie" data-color="#3fd8ea" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">🩲 Kaeleshowie</button>
                    <button class="ogc-strat-tab" data-target="builds" data-color="#63e0a1" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">🔬 Badania (Buildy)</button>
                    <button class="ogc-strat-tab" data-target="techs" data-color="#ff6b7a" style="cursor:pointer; padding:6px 13px; font-weight:600; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s;">📖 Opisy Badań i Budynków</button>
                </div>
                <div style="text-align:center; font-size:9px; color:#8298af; margin-top:8px; flex-shrink:0;">
                    <span style="color:#63e0a1;">✔ ${App.I18N.t('lfReqMet')}</span> &nbsp;|&nbsp; <span style="color:#ff9f5a; font-weight:bold;">🎯 ${App.I18N.t('lfNext')}</span>
                </div>
                <div id="ogc-strat-tables-container" style="overflow-y:auto; margin-top:10px; flex:1;">
                </div>
            `;
            stratPopup.innerHTML = stratHtml;
            document.body.appendChild(stratPopup);
            App.State.ui.stratPopup = stratPopup;

            let stratOffsetX = 0, stratOffsetY = 0;
            const stratHeader = document.getElementById('ogc-strat-header');
            const pinBtn = document.getElementById('ogc-strat-pin');
            let isPinned = App.Storage.getBool('ogc_strat_pinned', false);
            pinBtn.style.display = 'none';   // [v54.881] bez pinezki — położenie zawsze zapamiętane (App.WinPin otwiera ponownie po odświeżeniu)

            const updatePinUI = () => {
                if (isPinned) {
                    pinBtn.innerHTML = App.I18N.t('unpin'); pinBtn.style.color = '#63e0a1'; pinBtn.style.borderColor = '#63e0a1'; pinBtn.style.background = 'rgba(99,224,161,0.1)';
                } else {
                    pinBtn.innerHTML = App.I18N.t('pin'); pinBtn.style.color = '#8298af'; pinBtn.style.borderColor = '#5d7188'; pinBtn.style.background = '#0b1524';
                }
            };
            updatePinUI();

            pinBtn.addEventListener('mousedown', (e) => { e.stopPropagation(); });
            pinBtn.onclick = (e) => {
                e.stopPropagation(); isPinned = !isPinned; App.Storage.setRaw('ogc_strat_pinned', isPinned); updatePinUI();
                if (isPinned) { App.Storage.setRaw('ogc_strat_pos_x', stratPopup.style.left); App.Storage.setRaw('ogc_strat_pos_y', stratPopup.style.top); }
            };

            stratHeader.addEventListener('mousedown', (e) => {
                if (e.target.id === 'ogc-strat-close' || e.target.id === 'ogc-strat-pin') { e.stopImmediatePropagation(); return; }
                App.State.isStratDragging = true;
                // Zawsze zeruj transform przed odczytaniem pozycji
                let rect = stratPopup.getBoundingClientRect();
                stratPopup.style.transform = 'none';
                stratPopup.style.left = rect.left + 'px';
                stratPopup.style.top  = rect.top  + 'px';
                stratOffsetX = e.clientX - rect.left;
                stratOffsetY = e.clientY - rect.top;
                document.body.style.userSelect = 'none';
            });

            document.addEventListener('mousemove', (e) => {
                if (!App.State.isStratDragging) return;
                let newX = e.clientX - stratOffsetX, newY = e.clientY - stratOffsetY;
                let maxW = window.innerWidth - stratPopup.offsetWidth, maxH = window.innerHeight - stratPopup.offsetHeight;
                if (newX < 0) newX = 0; if (newY < 0) newY = 0; if (newX > maxW) newX = maxW; if (newY > maxH) newY = maxH;
                stratPopup.style.left = newX + 'px'; stratPopup.style.top = newY + 'px';
            });

            document.addEventListener('mouseup', () => {
                if (App.State.isStratDragging) {
                    App.State.isStratDragging = false; document.body.style.userSelect = '';
                    App.Storage.setRaw('ogc_strat_pos_x', stratPopup.style.left); App.Storage.setRaw('ogc_strat_pos_y', stratPopup.style.top);   // [v54.881] zawsze
                }
            });

            document.getElementById('ogc-strat-close').onclick = () => { stratPopup.style.display = 'none'; };

            stratPopup.addEventListener('click', (e) => {
                if (e.target.classList.contains('ogc-strat-tab')) {
                    let tab = e.target, stratTabs = stratPopup.querySelectorAll('.ogc-strat-tab');
                    stratTabs.forEach(t => { t.style.background = '#060c16'; t.style.color = '#8298af'; t.style.borderColor = '#0f1c2e'; t.classList.remove('active'); });
                    tab.style.background = tab.dataset.color + '22'; tab.style.color = tab.dataset.color; tab.style.borderColor = tab.dataset.color; tab.classList.add('active');
                    let stratTbls = stratPopup.querySelectorAll('.ogc-strat-tbl');
                    stratTbls.forEach(tbl => tbl.style.display = 'none');
                    let targetTbl = document.getElementById('strat-tbl-' + tab.dataset.target);
                    if (targetTbl) targetTbl.style.display = 'table';
                }
            });

            const incomePopup = document.createElement('div');
            incomePopup.id = 'ogc-income-popup';
            incomePopup.style.cssText = 'position:fixed; display:none; z-index:9999999; background:#060c16; border:1px solid #0b1524; border-radius:10px; padding:13px; box-shadow:0 10px 34px rgba(0,0,0,0.9); width:224px; max-width:calc(100vw - 16px); box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px;';
            incomePopup.innerHTML = `
                <div style="display:flex; align-items:center; gap:9px; padding-bottom:10px; margin-bottom:11px; border-bottom:1px solid #060c16;">
                    <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #63e0a1;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">💰</div>
                    <div>
                        <div style="font-size:12px; font-weight:700; color:#5b9dff; letter-spacing:-0.2px; line-height:1.2;">Zysk poboczny <span style="color:#5d7188; font-weight:400;">/ 24h</span></div>
                        <div style="color:#13233a; font-size:9px; margin-top:1px;">Uśrednione zyski z ekspedycji / farmy</div>
                    </div>
                </div>
                <div style="border-radius:8px; border:1px solid #0b1524; background:#060c16; overflow:hidden; margin-bottom:11px;">
                    <div style="display:flex; align-items:center; padding:6px 10px; border-bottom:1px solid rgba(255,255,255,0.04); gap:8px;">
                        <span style="width:3px; height:15px; border-radius:2px; background:#cbdcf0; flex-shrink:0;"></span>
                        <span style="color:#8298af; font-size:10px; flex:1;">Metal</span>
                        <input type="text" id="ogc-inc-m" style="width:108px; background:#060c16; color:#cbdcf0; border:1px solid #0b1524; text-align:right; border-radius:5px; outline:none; padding:3px 6px; font-family:'JetBrains Mono',monospace; font-size:10px;">
                    </div>
                    <div style="display:flex; align-items:center; padding:6px 10px; border-bottom:1px solid rgba(255,255,255,0.04); gap:8px;">
                        <span style="width:3px; height:15px; border-radius:2px; background:#3fd8ea; flex-shrink:0;"></span>
                        <span style="color:#8298af; font-size:10px; flex:1;">Kryształ</span>
                        <input type="text" id="ogc-inc-c" style="width:108px; background:#060c16; color:#3fd8ea; border:1px solid #0b1524; text-align:right; border-radius:5px; outline:none; padding:3px 6px; font-family:'JetBrains Mono',monospace; font-size:10px;">
                    </div>
                    <div style="display:flex; align-items:center; padding:6px 10px; gap:8px;">
                        <span style="width:3px; height:15px; border-radius:2px; background:#3fd8ea; flex-shrink:0;"></span>
                        <span style="color:#8298af; font-size:10px; flex:1;">Deuter</span>
                        <input type="text" id="ogc-inc-d" style="width:108px; background:#060c16; color:#3fd8ea; border:1px solid #0b1524; text-align:right; border-radius:5px; outline:none; padding:3px 6px; font-family:'JetBrains Mono',monospace; font-size:10px;">
                    </div>
                </div>
                <div style="display:flex; gap:7px;">
                    <button id="ogc-inc-cancel" style="flex:1; background:#060c16; color:#8298af; border:1px solid #0f1c2e; border-radius:6px; padding:6px 0; cursor:pointer; font-size:11px; font-weight:600; transition:0.15s;" onmouseover="this.style.borderColor='#13233a';this.style.color='#dce9f6'" onmouseout="this.style.borderColor='#0f1c2e';this.style.color='#8298af'">Anuluj</button>
                    <button id="ogc-inc-save" style="flex:1; background:rgba(99,224,161,0.12); color:#3fd8ea; border:1px solid rgba(99,224,161,0.4); border-radius:6px; padding:6px 0; cursor:pointer; font-weight:700; font-size:11px; transition:0.15s;" onmouseover="this.style.background='#63e0a1';this.style.color='#0b1524'" onmouseout="this.style.background='rgba(99,224,161,0.12)';this.style.color='#3fd8ea'">Zapisz</button>
                </div>
            `;
            document.body.appendChild(incomePopup);
            App.State.ui.incomePopup = incomePopup;

            const settingsPopup = document.createElement('div');
            settingsPopup.id = 'ogc-settings-popup';
            settingsPopup.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:11px;margin-bottom:11px;border-bottom:1px solid var(--bg3);">
                    <div style="display:flex;align-items:center;gap:9px;">
                        <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #13233a;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">⚙️</div>
                        <span style="font-weight:700;color:#5b9dff;font-size:13px;letter-spacing:-0.2px;">${App.I18N.t('settingsTitle').replace(/^\S+\s/, '')}</span>
                    </div>
                    <span id="ogc-settings-close" style="cursor:pointer;color:#5d7188;font-size:16px;line-height:1;padding:2px 6px;border-radius:4px;border:1px solid #0b1524;transition:0.2s;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                </div>

                <div style="display:flex;flex-direction:column;max-height:min(72vh,520px);overflow-y:auto;padding-right:6px;">

                    <div class="ogc-set-card">
                        <div class="ogc-set-card-hdr"><span class="i">👁️</span><span class="t">Widoczność interfejsu</span></div>
                        <div class="ogc-set-card-body">
                            <div class="ogc-set-row"><label for="ogc-set-hide-clock">${App.I18N.t('setHideC')}</label><input type="checkbox" id="ogc-set-hide-clock"></div>
                            <div class="ogc-set-row"><label for="ogc-set-autofade">${App.I18N.t('setFade')}</label><input type="checkbox" id="ogc-set-autofade"></div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-prod">${App.I18N.t('setHideP')}</label><input type="checkbox" id="ogc-set-hide-prod"></div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-fleet">${App.I18N.t('setHideF')}</label><input type="checkbox" id="ogc-set-hide-fleet"></div>
                            <div class="ogc-set-row"><label for="ogc-set-show-fleet-info">Pokaż statki i surowce we flotach</label><input type="checkbox" id="ogc-set-show-fleet-info"></div>
                            <div class="ogc-set-row"><label for="ogc-set-dash" title="Kafelki na górze zakładki Teraz: najbliższy lot, cele, najlepszy zwrot, ekspedycje dziś, surowce, punkty, wydarzenia; wroga flota jako czerwony pasek. Klik w kafelek otwiera to samo co przycisk. „Układ” — chowanie kafelków.">📊 Pulpit z kafelkami (zakładka Teraz)</label><input type="checkbox" id="ogc-set-dash"></div>
                            <div class="ogc-set-row"><label for="ogc-set-tb-groups" title="Belka podzielona na 4 zakładki: Teraz / Rozwój / Flota / Narzędzia — pod zakładką tylko jej przyciski. Wyłączone = stara belka ze wszystkimi ikonami naraz. Funkcje te same.">🗂 Belka w grupach (Teraz / Rozwój / Flota / Narzędzia)</label><input type="checkbox" id="ogc-set-tb-groups"></div>
                            <div class="ogc-set-row"><label for="ogc-set-planet-mt" title="Pod liczbą metalu / kryształu / deuteru na liście planet (OGLight albo gra) cienki pasek zapełnienia magazynu: żółty od 90 %, czerwony przy pełnym. W dymku stan, pojemność i za ile się zapełni.">📦 Magazyny na liście planet (OGL / gra)</label><input type="checkbox" id="ogc-set-planet-mt"></div>
                            <div class="ogc-set-sublabel">Po minimalizacji — pokaż</div>
                            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:6px;">
                                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11px;color:var(--t1);">
                                    <input type="radio" name="ogc-minimize-mode" id="ogc-min-bubble" value="bubble" style="accent-color:var(--acc);"> Bubble Button
                                </label>
                                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11px;color:var(--t1);">
                                    <input type="radio" name="ogc-minimize-mode" id="ogc-min-menu" value="menu" style="accent-color:var(--acc);"> Menu Button (lewy pasek)
                                </label>
                            </div>
                            <div id="ogc-bubble-size-row" class="ogc-set-row">
                                <label for="ogc-set-bubble-size">Rozmiar bubble (px)</label>
                                <input type="number" id="ogc-set-bubble-size" min="24" max="80" step="2" value="42" style="width:52px; background:var(--bg3); border:1px solid var(--sep2); color:var(--t0); border-radius:4px; padding:2px 5px; font-size:11px; text-align:center;">
                            </div>
                            <div class="ogc-set-sublabel">Okna Ekspedycji i Zwrotu (amortyzacji)</div>
                            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:6px;">
                                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11px;color:var(--t1);">
                                    <input type="radio" name="ogc-win-mode" id="ogc-win-game" value="game" style="accent-color:var(--acc);"> W grze (okno na stronie)
                                </label>
                                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:11px;color:var(--t1);" title="Otwiera okno w osobnej karcie przeglądarki, na całą szerokość — wygodniej na telefonie.">
                                    <input type="radio" name="ogc-win-mode" id="ogc-win-tab" value="tab" style="accent-color:var(--acc);"> W nowej zakładce (telefon)
                                </label>
                            </div>
                        </div>
                    </div>

                    <div class="ogc-set-card">
                        <div class="ogc-set-card-hdr"><span class="i">🛠️</span><span class="t">Mechanika i moduły</span></div>
                        <div class="ogc-set-card-body">
                            <div class="ogc-set-row"><label for="ogc-set-auto-queue">Auto-kolejkowanie celów (ETA)</label><input type="checkbox" id="ogc-set-auto-queue"></div>
                            <div class="ogc-set-row"><label for="ogc-set-dt-manual">Pojemność DT ręcznie</label><input type="checkbox" id="ogc-set-dt-manual"></div>
                            <div id="ogc-dt-cap-row" class="ogc-set-row" style="display:none;">
                                <label for="ogc-set-dt-cap">Pojemność 1 DT</label>
                                <input type="number" id="ogc-set-dt-cap" min="1" step="1000" value="25000" style="width:82px; background:var(--bg3); border:1px solid var(--sep2); color:var(--t0); border-radius:4px; padding:2px 5px; font-size:11px; text-align:center;">
                            </div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-lf">${App.I18N.t('setHideL')}</label><input type="checkbox" id="ogc-set-hide-lf"></div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-lf-tooltips">Ukryj dymki z opisem F. Życia</label><input type="checkbox" id="ogc-set-hide-lf-tooltips"></div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-news">Ukryj newsy (Dział 2)</label><input type="checkbox" id="ogc-set-hide-news"></div>
                            <div class="ogc-set-row"><label for="ogc-set-hide-forum-events">Ukryj eventy forum (Dział 3)</label><input type="checkbox" id="ogc-set-hide-forum-events"></div>
                        </div>
                    </div>

                    <div class="ogc-set-card">
                        <div class="ogc-set-card-hdr"><span class="i">🗄️</span><span class="t">Pamięć skryptu (diagnostyka)</span></div>
                        <div class="ogc-set-card-body" style="padding-bottom:10px;">
                            <div class="ogc-set-row"><label for="ogc-set-diag-rec" title="Gdy włączone: skrypt LOKALNIE zapisuje (nic nie jest wysyłane) strukturę odwiedzanych zakładek, kliknięcia w panelu, odświeżenia i zapytania skryptu, adresy żądań wysyłanych przez grę, zmiany kolejki i błędy. Potem klikasz Zapisz diagnostykę.">⏺ Nagrywaj diagnostykę (log + zrzuty zakładek)</label><input type="checkbox" id="ogc-set-diag-rec"></div>
                            <div id="ogc-diag-status" style="color:var(--t2);font-size:9px;line-height:1.4;margin:2px 0 8px;"></div>
                            <div style="color:var(--t2);font-size:9px;line-height:1.4;margin-bottom:6px;">Podgląd i edycja zapisanych poziomów: badania, budynki, FŻ per-planeta. Pokazuje, co skrypt faktycznie ma w pamięci.</div>
                            <button class="ogc-set-btn" id="ogc-set-data" style="width:100%; background:transparent; border:1px solid rgba(130,152,175,0.35); color:#5b9dff; font-size:11px; padding:7px 0; border-radius:5px; transition:0.2s;" onmouseover="this.style.background='rgba(130,152,175,0.1)';this.style.color='#fff'" onmouseout="this.style.background='transparent';this.style.color='#5b9dff'">🗄️ Otwórz podgląd danych</button>
                            <button class="ogc-set-btn" id="ogc-set-diag" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(130,152,175,0.35); color:#63e0a1; font-size:11px; padding:7px 0; border-radius:5px; transition:0.2s;" onmouseover="this.style.background='rgba(99,224,161,0.1)';this.style.color='#fff'" onmouseout="this.style.background='transparent';this.style.color='#63e0a1'" title="Zapisuje plik JSON z wersją skryptu, ostatnimi błędami i stanem — do wysłania przy zgłaszaniu problemu. Zawiera współrzędne bieżącej planety i stany surowców; tokeny są usuwane.">🩺 Zapisz diagnostykę (JSON)</button>
                            <button class="ogc-set-btn" id="ogc-set-diag-clear" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(130,152,175,0.25); color:#8298af; font-size:10px; padding:5px 0; border-radius:5px; transition:0.2s;" title="Usuwa zapisane nagranie (zrzuty stron, oś czasu, zapytania).">🧹 Wyczyść nagranie</button>
                            <button class="ogc-set-btn" id="ogc-set-diag-probe" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(130,152,175,0.25); color:#8298af; font-size:10px; padding:5px 0; border-radius:5px; transition:0.2s;" title="Jednorazowo pobiera (GET) dwa adresy, które sama gra odpytuje na swoich stronach: kolejkę produkcji i informacje Import/Export. Tylko na Twoje kliknięcie; odpowiedzi trafiają do pliku diagnostyki (do 60 KB każda, po oczyszczeniu).">🔬 Pobierz próbkę endpointów gry</button>
                            <div class="ogc-set-row" style="margin-top:6px"><label for="ogc-set-dev-api" title="Dla sprawdzania liczenia na żywym koncie: udostępnia w konsoli przeglądarki obiekt window.__MT (Zwrot, model, zapisy MT, Imperium). Tylko odczyt — nic nie zmienia. Domyślnie wyłączone.">🔧 Tryb diagnostyczny (window.__MT)</label><input type="checkbox" id="ogc-set-dev-api"></div>
                        </div>
                    </div>

                    <div class="ogc-set-card" id="ogc-set-lay-card">
                        <div class="ogc-set-card-hdr"><span class="i">🗔</span><span class="t">Układy okien i zmiany</span></div>
                        <div class="ogc-set-card-body" style="padding-bottom:10px;">
                            <div style="color:var(--t2);font-size:9px;line-height:1.4;margin-bottom:6px;">Układy: zapisz otwarte okna z miejscem i rozmiarem i przywracaj jednym kliknięciem. Zmiany: co nowego w tej wersji skryptu.</div>
                            <button class="ogc-set-btn" id="ogc-set-layouts" style="width:100%; background:transparent; border:1px solid rgba(130,152,175,0.35); color:#cbdcf0; font-size:11px; padding:7px 0; border-radius:5px;">🗔 Układy okien</button>
                            <button class="ogc-set-btn" id="ogc-set-changelog" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(99,224,161,0.35); color:#63e0a1; font-size:11px; padding:7px 0; border-radius:5px;">📜 Zmiany w tej wersji</button>
                        </div>
                    </div>

                    ${(App.Features.AccountExport && App.Features.AccountExport.cardHtml) ? App.Features.AccountExport.cardHtml() : ''}

                    <div class="ogc-set-card">
                        <div class="ogc-set-card-hdr"><span class="i">🎨</span><span class="t">Wygląd skryptu</span></div>
                        <div class="ogc-set-card-body">
                            <select id="ogc-set-theme-select" style="width:100%; background:#0b1524; color:#cbdcf0; border:1px solid var(--sep2); padding:7px; border-radius:5px; outline:none; cursor:pointer; font-size:11px; transition:0.2s; margin:4px 0;" onmouseover="this.style.borderColor='var(--acc)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.10)'">
                                <option value="modern">Nowoczesny (zalecany)</option>
                                <option value="classic">Klasyczny (natywny OGame, bez stylu)</option>
                            </select>
                        </div>
                    </div>

                    <div class="ogc-set-card">
                        <div class="ogc-set-card-hdr"><span class="i">💬</span><span class="t">Społeczność i aktualizacje</span></div>
                        <div class="ogc-set-card-body" style="padding-bottom:10px;">
                            <div style="display:flex; gap:6px; margin:6px 0;">
                                <button onclick="window.open('https://discord.gg/ogame', '_blank', 'noopener')" class="ogc-set-btn" style="flex:1; background:transparent; border:1px solid rgba(91,157,255,0.3); color:#5b9dff; font-weight:bold; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(91,157,255,0.1)'; this.style.borderColor='#5b9dff'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(91,157,255,0.3)'; this.style.color='#5b9dff'">Oficjalny DC</button>
                                <button onclick="window.open('https://discord.gg/A2uJgtDJ6P', '_blank', 'noopener')" class="ogc-set-btn" style="flex:1; background:transparent; border:1px solid rgba(91,157,255,0.3); color:#5b9dff; font-weight:bold; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(91,157,255,0.1)'; this.style.borderColor='#5b9dff'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(91,157,255,0.3)'; this.style.color='#5b9dff'">Encyklopedia</button>
                            </div>
                            <div style="display:flex; gap:6px; margin-bottom:6px;">
                                <button class="ogc-set-btn" id="ogc-btn-update" style="flex:1; background:transparent; border:1px solid rgba(91,157,255,0.3); color:#5b9dff; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(91,157,255,0.1)'; this.style.borderColor='#5b9dff'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(91,157,255,0.3)'; this.style.color='#5b9dff'">Sprawdź update</button>
                                <button class="ogc-set-btn" id="ogc-btn-changelog" style="flex:1; background:transparent; border:1px solid rgba(99,224,161,0.3); color:#63e0a1; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(99,224,161,0.1)'; this.style.borderColor='#63e0a1'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(99,224,161,0.3)'; this.style.color='#63e0a1'">Changelog</button>
                            </div>
                            <div style="display:flex; gap:6px; margin-bottom:6px;">
                                <button class="ogc-set-btn" id="ogc-set-export" style="flex:1; background:transparent; border:1px solid rgba(99,224,161,0.3); color:#63e0a1; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(99,224,161,0.1)'; this.style.borderColor='#63e0a1'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(99,224,161,0.3)'; this.style.color='#63e0a1'">⬇ Eksport ustawień</button>
                                <button class="ogc-set-btn" id="ogc-set-import" style="flex:1; background:transparent; border:1px solid rgba(169,123,255,0.35); color:#a97bff; font-size:11px; padding:6px 0; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(169,123,255,0.1)'; this.style.borderColor='#a97bff'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(169,123,255,0.35)'; this.style.color='#a97bff'">⬆ Import ustawień</button>
                            </div>
                            <input type="file" id="ogc-import-file" accept="application/json,.json" style="display:none;">
                            <button class="ogc-set-btn" id="ogc-set-hard-reset" style="width:100%; background:transparent; border:1px solid rgba(255,107,122,0.3); color:#ff6b7a; font-weight:bold; font-size:10px; padding:8px 0; letter-spacing:0.5px; border-radius:5px; transition:all 0.2s ease;" onmouseover="this.style.background='rgba(255,107,122,0.08)'; this.style.borderColor='#ff6b7a'; this.style.color='#fff'" onmouseout="this.style.background='transparent'; this.style.borderColor='rgba(255,107,122,0.3)'; this.style.color='#ff6b7a'">PRZYWRÓĆ USTAWIENIA DOMYŚLNE</button>
                        </div>
                    </div>
                </div>
            `;
            // [55.112] Ustawienia w zakładkach: karty przypisane wg nagłówka, widoczna tylko karta wybranej zakładki (wybór zapamiętany)
            try {
                const TABS = [['wyglad', '🎨 Wygląd', ['Widoczność interfejsu', 'Wygląd skryptu']], ['moduly', '🛠️ Moduły', ['Mechanika i moduły']], ['narz', '🧰 Narzędzia', ['Układy okien i zmiany', 'Eksport konta']], ['dane', '🗄️ Dane i pomoc', ['Pamięć skryptu (diagnostyka)', 'Społeczność i aktualizacje']]];
                const sc = settingsPopup.querySelector('div[style*="overflow-y:auto"]'), bar = document.createElement('div'); bar.id = 'ogc-set-tabs'; bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:0 0 9px;';
                const getT = () => { let v = ''; try { v = localStorage.getItem('ogc_set_tab') || ''; } catch (_) { /* brak storage */ } return TABS.some(x => x[0] === v) ? v : 'wyglad'; };
                const show = k => { try { localStorage.setItem('ogc_set_tab', k); } catch (_) { /* brak storage */ }
                    bar.querySelectorAll('button').forEach(b => { const on = b.dataset.st === k; b.style.background = on ? '#13233a' : 'transparent'; b.style.borderColor = on ? '#3f6ea3' : '#1d3550'; b.style.color = on ? '#fff' : '#9fb4ca'; });
                    sc.querySelectorAll(':scope > .ogc-set-card').forEach(c => { const h = c.querySelector('.ogc-set-card-hdr .t'), tb = TABS.find(x => h && x[2].indexOf(h.textContent.trim()) >= 0); c.style.display = (tb ? tb[0] : 'dane') === k ? '' : 'none'; }); };
                bar.innerHTML = TABS.map(x => '<button type="button" data-st="' + x[0] + '" style="cursor:pointer;padding:5px 8px;border-radius:6px;border:1px solid #1d3550;background:transparent;color:#9fb4ca;font:700 10px Arial,sans-serif">' + x[1] + '</button>').join('');
                bar.addEventListener('click', e => { const b = e.target.closest('button[data-st]'); if (b) show(b.dataset.st); });
                sc.parentNode.insertBefore(bar, sc); show(getT());
            } catch (e) { App.Logger.error('Settings.tabs', e); }
            document.body.appendChild(settingsPopup);
            App.State.ui.settingsPopup = settingsPopup;

            // [v54.661] Popup checklisty konfiguracji (wyśrodkowany, prosty)
            const checklistPopup = document.createElement('div');
            checklistPopup.id = 'ogc-checklist-popup';
            checklistPopup.style.cssText = "position:fixed; display:none; z-index:9999999; background:var(--bg2,#0b1524); border:1px solid var(--sep2,#0f1c2e); border-radius:6px; padding:12px; box-shadow:0 8px 32px rgba(0,0,0,0.95); width:300px; max-width:calc(100vw - 16px); color:var(--t0,#dce9f6); font-family:var(--ogc-font,'Inter','Segoe UI',sans-serif);";
            document.body.appendChild(checklistPopup);
            App.State.ui.checklistPopup = checklistPopup;

            // ── [v54.575] Kopia zapasowa konfiguracji (eksport/import) ──────────
            // Operuje WYŁĄCZNIE na kluczach należących do skryptu (whitelist), żeby
            // nie dotknąć stanu samej gry. Czysto lokalne: Blob (zapis) + FileReader
            // (odczyt). Ulotne cache (loty, recall, sat/update) są pomijane — i tak
            // się regenerują. Po imporcie strona jest przeładowywana.
            function ogcIsOwnedKey(key) {
                if (!key) return false;
                const skip = ['ogame_live_flights_v35', 'ogame_recall_timers', 'ogc_sat_prod_cache', 'ogc_update_available', 'ogc_last_update_check'];
                if (skip.indexOf(key) !== -1) return false;
                if (key.indexOf('ogc_') === 0) return true;
                if (key.indexOf('ogame_live_col_') === 0 || key.indexOf('ogame_mini_col_') === 0) return true;
                const ogameOwned = ['ogame_group_order', 'ogame_panel_full_x', 'ogame_panel_full_y', 'ogame_panel_height', 'ogame_panel_mini_view', 'ogame_panel_minimized', 'ogame_panel_rolled_up', 'ogame_panel_width', 'ogame_stats_open'];
                return ogameOwned.indexOf(key) !== -1;
            }
            function ogcExportConfig() {
                try {
                    let data = {};
                    for (let i = 0; i < localStorage.length; i++) {
                        let k = localStorage.key(i);
                        if (ogcIsOwnedKey(k)) data[k] = App.Storage.getPlain(k);   // [v54.849] zwykły JSON (przenośny między wersjami) także dla kluczy skompresowanych
                    }
                    let payload = { _type: 'ogc-multitool-config', _version: SCRIPT_VERSION, _exported: new Date().toISOString(), keys: data };
                    let blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                    let url = URL.createObjectURL(blob);
                    let stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
                    let a = document.createElement('a');
                    a.href = url; a.download = 'ogc-multitool-' + stamp + '.json';
                    document.body.appendChild(a); a.click();
                    setTimeout(() => { try { document.body.removeChild(a); } catch (_) {} URL.revokeObjectURL(url); }, 200);
                    App.Logger.info('Eksport konfiguracji: ' + Object.keys(data).length + ' kluczy');
                } catch (err) { App.Logger.error('export config', err); alert('Błąd eksportu: ' + err.message); }
            }
            function ogcImportConfig(file) {
                let reader = new FileReader();
                reader.onload = (ev) => {
                    try {
                        let payload = JSON.parse(ev.target.result);
                        if (!payload || payload._type !== 'ogc-multitool-config' || !payload.keys || typeof payload.keys !== 'object') {
                            alert('Nieprawidłowy plik — to nie jest kopia zapasowa MultiTool.'); return;
                        }
                        let applied = 0, skipped = 0;
                        Object.keys(payload.keys).forEach(k => {
                            if (ogcIsOwnedKey(k)) { localStorage.setItem(k, payload.keys[k]); applied++; }
                            else skipped++;
                        });
                        alert('Wczytano ' + applied + ' ustawień' + (skipped ? ' (pominięto ' + skipped + ' nieznanych kluczy)' : '') + '.\nStrona zostanie przeładowana.');
                        window.location.reload();
                    } catch (err) { App.Logger.error('import config', err); alert('Błąd wczytywania pliku: ' + err.message); }
                };
                reader.onerror = () => alert('Nie udało się odczytać pliku.');
                reader.readAsText(file);
            }
            let _importInput = document.getElementById('ogc-import-file');
            if (_importInput) _importInput.addEventListener('change', (e) => {
                let f = e.target.files && e.target.files[0];
                if (f) ogcImportConfig(f);
                e.target.value = ''; // pozwól wczytać ponownie ten sam plik
            });

            function openExpePopup(initTab) {
                let pop = document.getElementById('ogc-expe-popup');
                if (initTab && pop) pop.dataset.tab = initTab;
                if (!pop) {
                    pop = document.createElement('div');
                    pop.id = 'ogc-expe-popup';
                    pop.style.cssText = 'position:fixed; display:none; z-index:9999999; background:#0b1524; border:1px solid rgba(70,210,235,0.4); border-radius:16px; padding:18px; box-shadow:0 30px 80px rgba(0,0,0,0.75), 0 0 0 1px rgba(63,216,234,0.05); width:min(920px, calc(100vw - 16px)); max-height:94vh; overflow:auto; box-sizing:border-box; color:#aeb9c9; font-family:"Segoe UI",system-ui,-apple-system,sans-serif; font-size:12px;';
                    document.body.appendChild(pop);
                    pop.dataset.win = '1';
                    if (initTab) pop.dataset.tab = initTab;
                }
                const fmt = (n) => App.Utils.fmtNumber(Math.round(n || 0));
                const RES_LABEL = { nothing: ['nic', '#6b7a8d'], ressources: ['surowce', '#3fd8ea'], shipwrecks: ['flota', '#43c9a0'], darkmatter: ['antymateria', '#a97bff'], navigation: ['fast/late', '#5b9dff'], combatPirates: ['piraci', '#f2c14e'], combatAliens: ['obcy', '#63e0a1'], item: ['przedmioty', '#ff9f5a'], items: ['przedmioty', '#ff9f5a'], trader: ['handlarz', '#c9b7ff'], early: ['fast/late', '#5b9dff'], delay: ['fast/late', '#5b9dff'] };
                // [v54.678] Skróty statków wg słownika użytkownika.
                // [v54.726] Ikony statków ze sprite'ów CSS OGame (działamy na stronie gry → klasy dostępne).
                const SHIP_SPRITE = { '202': 'transporterSmall', '203': 'transporterLarge', '204': 'fighterLight', '205': 'fighterHeavy', '206': 'cruiser', '207': 'battleship', '208': 'colonyShip', '209': 'recycler', '210': 'espionageProbe', '211': 'bomber', '212': 'solarSatellite', '213': 'destroyer', '214': 'deathstar', '215': 'interceptor', '217': 'resbuggy', '218': 'reaper', '219': 'explorer' };
                const ogIcon = (cls, size) => { size = size || 16; let s = size / 48; return `<span style="display:inline-block;width:${size}px;height:${size}px;overflow:hidden;position:relative;vertical-align:middle;flex-shrink:0;"><span class="${cls}" style="position:absolute;top:0;left:0;transform:scale(${s});transform-origin:top left;"></span></span>`; };
                const shipIcon = (sid, size) => SHIP_SPRITE[sid] ? ogIcon('sprite sprite_small small ' + SHIP_SPRITE[sid], size) : '';
                const RES_ICON = { metal: 'metal', crystal: 'crystal', deut: 'deuterium', dm: 'darkmatter' };
                const resIcon = (k, size) => RES_ICON[k] ? ogIcon('resourceIcon ' + RES_ICON[k], size) : '';
                // Chipy floty (ikona + skrót + ilość, pełna nazwa w tooltipie), z mapy {sid:ilość}.

                const render = () => {
                    let winKey = pop.dataset.win;                 // '1' | '7' | 'month' | 'all'
                    let now = Math.floor(Date.now() / 1000);
                    // „Dziś" = bieżący dzień kalendarzowy (od północy), nie ostatnie 24h.
                    let startOfToday = (() => { let d = new Date(); d.setHours(0, 0, 0, 0); return Math.floor(d.getTime() / 1000); })();
                    // [v54.755] tryb „miesiąc": pop.dataset.exmonth = 'YYYY-MM' (domyślnie bieżący).
                    let exMonth = pop.dataset.exmonth || (() => { let d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
                    let monFrom = 0, monTo = Infinity;
                    if (winKey === 'month') {
                        let [my, mm] = exMonth.split('-').map(Number);
                        monFrom = Math.floor(new Date(my, mm - 1, 1, 0, 0, 0).getTime() / 1000);
                        monTo = Math.floor(new Date(my, mm, 1, 0, 0, 0).getTime() / 1000) - 1;
                    }
                    let from = winKey === 'all' ? 0 : (winKey === '1' ? startOfToday : (winKey === 'month' ? monFrom : (now - parseInt(winKey) * 86400)));
                    let st = winKey === 'month'
                        ? App.Features.Passive.expeStats(null, monFrom, monTo)
                        : App.Features.Passive.expeStats(winKey === 'all' ? null : parseInt(winKey), from);
                    let _toTs = winKey === 'month' ? monTo : now;
                    let hist = App.Storage.get('ogc_expe_history', {});
                    let auto = App.Storage.getBool('ogc_expe_autoincome', false);
                    let inc = App.Storage.get('ogc_custom_income', { m: 0, c: 0, d: 0 });

                    let arr = App.Features.Passive._dedupHist(hist).filter(e => e && (e.ts || 0) >= from && (e.ts || 0) <= _toTs).sort((a, b) => b.ts - a.ts);

                    // Agregacja floty całego okna (do boksu „Flota").
                    let winShips = {};
                    arr.forEach(e => { if (e.ships) Object.keys(e.ships).forEach(sid => { winShips[sid] = (winShips[sid] || 0) + e.ships[sid]; }); });

                    // [v54.690] Filtr historii — niezależny od głównego selektora okna.
                    // Przechowywany w pop.dataset.hist_quick / hist_df / hist_dt.
                    let histQuick = pop.dataset.hist_quick || 'all';
                    let histDf = pop.dataset.hist_df || '';   // 'RRRR-MM-DD' data od
                    let histDt = pop.dataset.hist_dt || '';   // 'RRRR-MM-DD' data do
                    let allHist = App.Features.Passive._dedupHist(hist).sort((a, b) => b.ts - a.ts);
                    let histArr = allHist.filter(e => {
                        if (!e || !e.ts) return false;
                        if (histQuick === '7')  return e.ts >= now - 7 * 86400;
                        if (histQuick === '30') return e.ts >= now - 30 * 86400;
                        if (histQuick === 'month') {
                            let d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0);
                            return e.ts >= Math.floor(d.getTime() / 1000);
                        }
                        if (histQuick === 'range') {
                            let df = histDf ? Math.floor(new Date(histDf + 'T00:00:00').getTime() / 1000) : 0;
                            let dt = histDt ? Math.floor(new Date(histDt + 'T23:59:59').getTime() / 1000) : now;
                            return e.ts >= df && e.ts <= dt;
                        }
                        return true; // 'all'
                    });

                    // Pojedynczy wiersz ekspedycji (godzina, koord., wynik, surowce, flota).

                    // [v54.677] Grupowanie PER DZIEŃ. Dziś rozwinięte (szczegóły), dni historyczne zwinięte
                    //   — pokazują tylko sumę surowców + statków, rozwijane kliknięciem (detale budowane leniwie).
                    const _dKey = (ts) => { let d = new Date(ts * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
                    const _dLbl = (ts) => { let d = new Date(ts * 1000); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
                    let _groups = {};
                    histArr.forEach(e => { let k = _dKey(e.ts); (_groups[k] = _groups[k] || []).push(e); });
                    let _dayKeys = Object.keys(_groups).sort((a, b) => b.localeCompare(a));
                    // [v54.680] Przelicznik złomu floty (jak w module złomowania) + helpery formatowania/MSU.
                    let scrapRate = App.Features.Passive.expeShipRate();   // [55.027] wartość znalezionej floty (% z ustawień ekspedycji)
                    const fmtFull = (n) => App.Utils.formatPretty(n || 0);
                    const shipMSU = (map) => { let v = 0; Object.keys(map || {}).forEach(sid => { let c = App.Config.costs[sid]; if (c) { let a = map[sid]; v += a * ((c.bM || 0) + (c.bC || 0) * 1.5 + (c.bD || 0) * 3); } }); return v; };

                    // Agregaty per dzień (surowce, AM, flota: ilość/mapa/MSU złomu) + najlepszy dzień (po MSU surowców).
                    let _dayAgg = {};
                    _dayKeys.forEach(dk => {
                        let a = { m: 0, c: 0, d: 0, dm: 0, shipN: 0, ships: {} };
                        _groups[dk].forEach(e => { a.m += e.m || 0; a.c += e.c || 0; a.d += e.d || 0; a.dm += e.dm || 0; if (e.ships) Object.keys(e.ships).forEach(sid => { a.shipN += e.ships[sid]; a.ships[sid] = (a.ships[sid] || 0) + e.ships[sid]; }); });
                        a.msu = a.m + a.c * 1.5 + a.d * 3;
                        a.fleetMSU = shipMSU(a.ships) * scrapRate;
                        _dayAgg[dk] = a;
                    });

                    // Detale dnia (wiersze + rozszerzone podsumowanie: pełne nazwy statków + MSU surowce/flota/razem).
                    // Po rozwinięciu dnia: ZYSKI DNIA w dwóch kolumnach (Surowce / Flota), pełne nazwy. Bez pojedynczych lotów.
                    const _buildDetail = (dk) => {
                        let a = _dayAgg[dk] || { m: 0, c: 0, d: 0, dm: 0, ships: {}, msu: 0, fleetMSU: 0 };
                        let resRows = [['Metal', a.m, '#94a3b4', 'metal'], ['Kryształ', a.c, '#4ca3e8', 'crystal'], ['Deuter', a.d, '#22c97a', 'deut']];
                        if (a.dm) resRows.push(['Antymateria', a.dm, '#b58cdb', 'dm']);
                        let resHtml = resRows.map(r => `<div style="display:flex; justify-content:space-between; gap:10px; align-items:center;"><span style="color:${r[2]}; display:inline-flex; align-items:center; gap:4px;">${resIcon(r[3], 14)}${r[0]}</span><span style="color:${r[2]}; font-family:monospace;">${fmtFull(r[1])}</span></div>`).join('');
                        let sids = Object.keys(a.ships).filter(sid => a.ships[sid] > 0).sort((x, y) => a.ships[y] - a.ships[x]);
                        let fleetHtml = sids.length
                            ? sids.map(sid => `<div style="display:flex; justify-content:space-between; gap:10px; align-items:center;"><span style="color:#bcccd8; display:inline-flex; align-items:center; gap:4px;">${shipIcon(sid, 15)}${(App.Config.costs[sid] && App.Config.costs[sid].name) || sid}</span><span style="color:#7ee0b8; font-family:monospace;">${fmtFull(a.ships[sid])}</span></div>`).join('')
                            : '<div style="color:#3a424e;">— brak</div>';
                        return `<div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; padding:8px 6px 6px;">
                            <div>
                                <div style="color:#86edfd; font-weight:bold; font-size:10px; border-bottom:1px solid rgba(134,237,253,0.25); padding-bottom:3px; margin-bottom:4px;">📦 Surowce</div>
                                <div style="font-size:10px; line-height:1.75;">${resHtml}<div style="display:flex; justify-content:space-between; gap:10px; border-top:1px solid rgba(255,255,255,0.08); margin-top:3px; padding-top:3px;"><span style="color:#9bd4c4;">MSU</span><span style="color:#9bd4c4; font-family:monospace;">${fmtFull(a.msu)}</span></div></div>
                            </div>
                            <div>
                                <div style="color:#1dd1a1; font-weight:bold; font-size:10px; border-bottom:1px solid rgba(29,209,161,0.25); padding-bottom:3px; margin-bottom:4px;">🚀 Flota</div>
                                <div style="font-size:10px; line-height:1.75;">${fleetHtml}<div style="display:flex; justify-content:space-between; gap:10px; border-top:1px solid rgba(255,255,255,0.08); margin-top:3px; padding-top:3px;"><span style="color:#9bd4c4;" title="Wartość znalezionej floty: ${Math.round(scrapRate * 100)}% kosztu (ustawienie w oknie Ekspedycji)">MSU (flota ${Math.round(scrapRate * 100)}%)</span><span style="color:#9bd4c4; font-family:monospace;">${fmtFull(a.fleetMSU)}</span></div></div>
                            </div>
                            <div style="grid-column:1/-1; display:flex; justify-content:space-between; align-items:center; border-top:1px dashed rgba(207,231,255,0.25); padding-top:6px; margin-top:1px;">
                                <span style="display:flex; align-items:center; gap:8px;">
                                    <span style="color:#cfe7ff; font-weight:bold; font-size:10px;">💎 Razem MSU (dzień)</span>
                                    <button class="ex-copy" data-day="${dk}" style="cursor:pointer; background:#1a2430; border:1px solid #2f5066; color:#9bd4c4; border-radius:3px; padding:2px 7px; font-size:9px;" title="Kopiuj podsumowanie dnia do schowka">📋 Kopiuj</button>
                                </span>
                                <span style="color:#cfe7ff; font-family:monospace; font-weight:bold;">${fmtFull(a.msu + a.fleetMSU)}</span>
                            </div>
                        </div>`;
                    };
                    let _bestDay = null, _bestMSU = 0;
                    _dayKeys.forEach(dk => { if (_dayAgg[dk].msu > _bestMSU) { _bestMSU = _dayAgg[dk].msu; _bestDay = dk; } });

                    // [v54.685] Tekst podsumowania dnia do schowka + awaryjne kopiowanie.
                    const _dayCopyText = (dk) => {
                        let a = _dayAgg[dk] || { m: 0, c: 0, d: 0, dm: 0, ships: {}, msu: 0, fleetMSU: 0 };
                        let items = _groups[dk] || [];
                        let L = [];
                        L.push(`📅 ${items[0] ? _dLbl(items[0].ts) : dk} — ${items.length} eksp.`);
                        L.push('📦 Surowce:');
                        L.push(`Metal: ${fmtFull(a.m)}`);
                        L.push(`Kryształ: ${fmtFull(a.c)}`);
                        L.push(`Deuter: ${fmtFull(a.d)}`);
                        if (a.dm) L.push(`Antymateria: ${fmtFull(a.dm)}`);
                        L.push(`MSU surowce: ${fmtFull(a.msu)}`);
                        let sids = Object.keys(a.ships).filter(s => a.ships[s] > 0).sort((x, y) => a.ships[y] - a.ships[x]);
                        if (sids.length) {
                            L.push('🚀 Flota:');
                            sids.forEach(sid => L.push(`${(App.Config.costs[sid] && App.Config.costs[sid].name) || sid}: ${fmtFull(a.ships[sid])}`));
                            L.push(`MSU flota (złom ${Math.round(scrapRate * 100)}%): ${fmtFull(a.fleetMSU)}`);
                        }
                        L.push(`💎 Razem MSU: ${fmtFull(a.msu + a.fleetMSU)}`);
                        return L.join('\n');
                    };
                    const _fallbackCopy = (t) => { try { let ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); } catch (e) { } };

                    // [v54.679] Stan zwinięcia zapamiętany (klucze 'm:RRRR-MM', 'd:RRRR-MM-DD'); domyślnie ZWINIĘTE.
                    let openState = App.Storage.get('ogc_expe_open', {});
                    const _isOpen = (key) => openState[key] === true;
                    const _setOpen = (key, v) => { if (v) openState[key] = true; else delete openState[key]; App.Storage.set('ogc_expe_open', openState); };


                    // Dni pogrupowane w miesiące (kolejność malejąca zachowana z _dayKeys).
                    let _monthOrder = [], _monthDays = {};
                    _dayKeys.forEach(dk => { let mk = dk.slice(0, 7); if (!_monthDays[mk]) { _monthDays[mk] = []; _monthOrder.push(mk); } _monthDays[mk].push(dk); });
                    let _monthAgg = {};
                    _monthOrder.forEach(mk => {
                        let a = { m: 0, c: 0, d: 0, dm: 0, shipN: 0, n: 0 };
                        _monthDays[mk].forEach(dk => { let da = _dayAgg[dk]; a.m += da.m; a.c += da.c; a.d += da.d; a.dm += da.dm; a.shipN += da.shipN; a.n += _groups[dk].length; });
                        a.msu = a.m + a.c * 1.5 + a.d * 3;
                        _monthAgg[mk] = a;
                    });

                    // Nagłówek + detale jednego dnia (detale leniwe, stan z openState).
                    const _dayHead = (dk) => {
                        let items = _groups[dk]; let a = _dayAgg[dk];
                        let open = _isOpen('d:' + dk);
                        let isBest = (dk === _bestDay && _bestMSU > 0 && _dayKeys.length > 1);
                        let headBg = isBest ? 'rgba(212,175,55,0.14)' : '#0e151e';
                        let headBorder = isBest ? 'rgba(212,175,55,0.65)' : 'rgba(82,125,203,0.18)';
                        let titleCol = isBest ? '#e8c662' : '#7fb0d8';
                        let _shipTip = Object.keys(a.ships || {}).filter(sid => a.ships[sid] > 0).sort((x, y) => a.ships[y] - a.ships[x]).map(sid => `${(App.Config.costs[sid] && App.Config.costs[sid].name) || sid}: ${fmtFull(a.ships[sid])}`).join('\n').replace(/"/g, '');
                        let head = `<div class="ex-day-head" data-day="${dk}" title="${isBest ? 'Najlepszy dzień (najwięcej MSU z surowców)' : ''}" style="cursor:pointer; display:grid; grid-template-columns:13px auto 1fr auto; gap:6px; align-items:center; padding:6px 5px; margin-top:3px; border-radius:3px; background:${headBg}; border:1px solid ${headBorder};">
                            <span class="ex-caret" style="color:${titleCol}; font-size:9px;">${open ? '▼' : '▶'}</span>
                            <span style="color:${titleCol}; font-weight:bold; font-size:10px; white-space:nowrap;">${isBest ? '🏆' : '📅'} ${_dLbl(items[0].ts)}</span>
                            <span style="color:#5a6675; font-size:9px; white-space:nowrap;">${items.length} eksp.${a.shipN ? ` · <span class="ex-fleet-tip" title="${_shipTip}" style="cursor:help; color:#7fb0d8;">🚀 ${fmt(a.shipN)}</span>` : ''}</span>
                            <span style="font-family:monospace; font-size:9px; text-align:right;"><span style="color:#94a3b4;">${fmt(a.m)}</span> · <span style="color:#4ca3e8;">${fmt(a.c)}</span> · <span style="color:#22c97a;">${fmt(a.d)}</span>${a.dm ? ' · <span style="color:#b58cdb;">' + fmt(a.dm) + '</span>' : ''} <span style="color:${isBest ? '#e8c662' : '#9bd4c4'};">${fmt(a.msu)}MSU</span></span>
                        </div>`;
                        let detail = `<div class="ex-day-detail" data-day="${dk}" data-built="${open ? '1' : '0'}" style="display:${open ? 'block' : 'none'}; padding:0 4px;">${open ? _buildDetail(dk) : ''}</div>`;
                        return head + detail;
                    };

                    // Miesiąc bieżący — dni bezpośrednio; miniony — folder (zwijany, leniwy).

                    // Styl przycisku szybkiego filtru historii
                    // Formatowanie daty do inputu (RRRR-MM-DD) — max dzisiejsza

                    // [v54.690] Układ 2-kolumnowy: lewa=treść, prawa=Rozkład wyników; Surowce+Flota obok siebie

                    const winBtn = (v, lbl) => `<span class="ex-win" data-win="${v}" style="flex:1; cursor:pointer; text-align:center; padding:7px 4px; border-radius:8px; font-size:12px; font-weight:600; transition:all 0.15s; ${pop.dataset.win === v ? 'color:#8fe9f3; background:rgba(63,216,234,0.12); border:1px solid rgba(70,210,235,0.4);' : 'color:#8298af; border:1px solid transparent;'}">${lbl}</span>`;

                    // [v54.792] Karta i KPI w stylu „Nebula" — spójny wygląd okna Ekspedycji.
                    const cardBox = (icon, title, body, right) => `<div style="background:#0f1c2e; border:1px solid rgba(96,170,224,0.14); border-radius:14px; padding:16px; margin-bottom:12px;">
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px;">
                            ${icon ? `<span style="font-size:13px;">${icon}</span>` : ''}
                            <span style="color:#8fe9f3; font-size:11px; font-weight:600; letter-spacing:1.2px; text-transform:uppercase;">${title}</span>
                            <span style="flex:1; height:1px; background:rgba(96,170,224,0.14);"></span>
                            ${right ? `<span style="color:#8298af; font-size:10px;">${right}</span>` : ''}
                        </div>
                        ${body}
                    </div>`;
                    const kpiCard = (label, value, sub, accent) => `<div style="background:#0f1c2e; border:1px solid rgba(96,170,224,0.14); border-radius:14px; padding:13px 15px; display:flex; flex-direction:column; gap:7px;">
                        <div style="display:flex; align-items:center; justify-content:space-between;">
                            <span style="font-size:10px; letter-spacing:0.8px; text-transform:uppercase; color:#8298af;">${label}</span>
                            <span style="width:8px; height:8px; border-radius:2px; background:${accent}; box-shadow:0 0 8px ${accent}88;"></span>
                        </div>
                        <span style="font-size:24px; font-weight:800; line-height:1; color:#dce9f6;">${value}</span>
                        ${sub ? `<span style="font-size:10px; color:#5d7188;">${sub}</span>` : ''}
                    </div>`;

                    // Wiersz z akcentem (kompaktowy — lewa kolumna jest węższa)

                    // Statki pionowo — kompaktowe

                    // Rozkład wyników — wąskie karty do bocznego panelu
                    // [v54.690] Rozkład jako poziome kompaktowe chipy (obok siebie)

                    // ─────────────────────────────────────────────────────────────
                    // [v54.701] ANALIZA — osobna zakładka: porównanie/nakładka dni,
                    //   rytm fal (cykle + prognoza), progres dzienny (nakładane krzywe).
                    //   100% pasywnie: liczone z ogc_expe_history (ts wyników).
                    // ─────────────────────────────────────────────────────────────
                    let tab = pop.dataset.tab || 'overview';
                    const _anDKey = ts => { let d = new Date(ts * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
                    const _anDLbl = ts => { let d = new Date(ts * 1000); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
                    const _anMidnight = ts => { let d = new Date(ts * 1000); d.setHours(0, 0, 0, 0); return Math.floor(d.getTime() / 1000); };
                    const _anMedian = a => { if (!a.length) return 0; let s = a.slice().sort((x, y) => x - y); let m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
                    const _anHMS = sec => { sec = Math.max(0, Math.round(sec)); let h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60; return (h ? h + 'h ' : '') + (m || h ? m + 'm ' : '') + s + 's'; };
                    const _AN_PAL = ['#4a90d5', '#22c97a', '#e0a030', '#b58cdb', '#ff6b6b', '#1dd1a1'];

                    const renderAnalysis = () => {
                        let allA = App.Features.Passive._dedupHist(hist).filter(e => e && e.ts).sort((a, b) => a.ts - b.ts);
                        if (!allA.length) return '<div style="padding:28px 14px;text-align:center;color:#3a5a72;font-size:11px;">Brak danych do analizy.<br>Otwórz raporty ekspedycji w grze, aby skrypt je zebrał.</div>';

                        let byDay = {};
                        allA.forEach(e => { let k = _anDKey(e.ts); (byDay[k] = byDay[k] || []).push(e); });
                        let dayKeys = Object.keys(byDay).sort((a, b) => b.localeCompare(a));

                        let selDays = (pop.dataset.an_days || '').split(',').filter(Boolean).filter(d => byDay[d]);
                        if (!selDays.length) selDays = dayKeys.slice(0, Math.min(3, dayKeys.length));

                        const aggDay = (dk) => {
                            let a = { n: 0, m: 0, c: 0, d: 0, dm: 0, ships: {}, byRes: {}, firstTs: 0, lastTs: 0 };
                            byDay[dk].forEach(e => {
                                a.n++; a.m += e.m || 0; a.c += e.c || 0; a.d += e.d || 0; a.dm += e.dm || 0;
                                if (e.ships) Object.keys(e.ships).forEach(s => a.ships[s] = (a.ships[s] || 0) + e.ships[s]);
                                a.byRes[e.result || '?'] = (a.byRes[e.result || '?'] || 0) + 1;
                                if (!a.firstTs || e.ts < a.firstTs) a.firstTs = e.ts; if (e.ts > a.lastTs) a.lastTs = e.ts;
                            });
                            a.resMSU = a.m + a.c * 1.5 + a.d * 3;
                            a.fleetMSU = shipMSU(a.ships) * scrapRate;
                            a.total = a.resMSU + a.fleetMSU;
                            return a;
                        };

                        let cmpDays = selDays.slice().sort((a, b) => b.localeCompare(a));
                        let aggs = {}; cmpDays.forEach(dk => aggs[dk] = aggDay(dk));
                        let colorOf = {}; cmpDays.forEach((dk, i) => colorOf[dk] = _AN_PAL[i % _AN_PAL.length]);

                        // ── selektor dni: pogrupowany po MIESIĄCACH (zwijane paczki) ──
                        const _MON_PL = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
                        let monthGroups = {};
                        dayKeys.forEach(dk => { let ym = dk.slice(0, 7); (monthGroups[ym] = monthGroups[ym] || []).push(dk); });
                        let monthOrder = Object.keys(monthGroups).sort((a, b) => b.localeCompare(a));
                        let openMonths = (pop.dataset.an_months || '').split(',').filter(Boolean);
                        if (!('an_months' in pop.dataset)) openMonths = monthOrder.slice(0, 1);   // domyślnie najnowszy miesiąc otwarty
                        let dayChecks = monthOrder.map(ym => {
                            let dks = monthGroups[ym], open = openMonths.includes(ym);
                            let mTot = 0, mN = 0; dks.forEach(dk => { let a = aggDay(dk); mTot += a.total; mN += a.n; });
                            let selIn = dks.filter(dk => selDays.includes(dk)).length;
                            let mm = ym.slice(5, 7), yy = ym.slice(0, 4);
                            let chips = dks.map(dk => {
                                let on = selDays.includes(dk), a = aggDay(dk);
                                return `<label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;background:${on ? 'rgba(63,216,234,0.12)' : 'rgba(255,255,255,0.03)'};border:1px solid ${on ? (colorOf[dk] || 'rgba(70,210,235,0.4)') : 'rgba(96,170,224,0.14)'};border-radius:8px;padding:5px 10px;font-size:11px;white-space:nowrap;">
                                    <input type="checkbox" class="an-day-cb" data-day="${dk}" ${on ? 'checked' : ''} style="cursor:pointer;accent-color:#3fd8ea;">
                                    <span style="color:${on ? '#dce9f6' : '#8298af'};font-weight:700;">${_anDLbl(a.lastTs)}</span>
                                    <span style="color:#5d7188;">${a.n}×</span>
                                </label>`;
                            }).join('');
                            return `<div style="width:100%;margin-bottom:6px;background:${open ? '#13233a' : 'rgba(255,255,255,0.02)'};border:1px solid rgba(96,170,224,0.14);border-radius:10px;overflow:hidden;">
                                <div class="an-month-hd" data-ym="${ym}" style="display:flex;align-items:center;gap:9px;cursor:pointer;padding:9px 12px;">
                                    <span style="color:${open ? '#3fd8ea' : '#8298af'};font-size:11px;width:10px;">${open ? '▾' : '▸'}</span>
                                    <span style="color:#dce9f6;font-weight:600;font-size:12px;">${_MON_PL[+mm - 1]} ${yy}</span>
                                    <span style="color:#8298af;font-size:10px;">${dks.length} dni · ${mN}× eksp</span>
                                    <span style="color:#8fe9f3;font-size:11px;font-weight:700;font-family:monospace;">${fmt(mTot)}</span>
                                    <span class="an-month-all" data-ym="${ym}" title="Zaznacz/odznacz cały miesiąc do porównania" style="margin-left:auto;font-size:11px;font-weight:600;border-radius:20px;padding:3px 10px;${selIn === dks.length ? 'color:#63e0a1;border:1px solid rgba(99,224,161,0.35);background:rgba(99,224,161,0.12);' : (selIn ? 'color:#f2c14e;border:1px solid rgba(242,193,78,0.3);background:rgba(242,193,78,0.1);' : 'color:#8298af;border:1px solid rgba(96,170,224,0.14);background:rgba(255,255,255,0.03);')}">${selIn === dks.length ? '✓ cały' : (selIn ? selIn + '/' + dks.length : 'zaznacz')}</span>
                                </div>
                                <div class="an-month-body" data-ym="${ym}" style="display:${open ? 'flex' : 'none'};flex-wrap:wrap;gap:6px;padding:0 12px 10px 32px;">${chips}</div>
                            </div>`;
                        }).join('');

                        // ── BLOK 1: porównanie dni (paski res/złom) — grupowane po miesiącach gdy dużo dni ──
                        let maxTotal = Math.max(1, ...cmpDays.map(dk => aggs[dk].total));
                        let cmpByMonth = {}; cmpDays.forEach(dk => { let ym = dk.slice(0, 7); (cmpByMonth[ym] = cmpByMonth[ym] || []).push(dk); });
                        let cmpMonths = Object.keys(cmpByMonth).sort((a, b) => b.localeCompare(a));
                        let groupCmp = cmpDays.length > 8 || cmpMonths.length > 1;
                        let openCmp = (pop.dataset.an_cmp || '').split(',').filter(Boolean);
                        const _dayBar = (dk) => {
                            let a = aggs[dk];
                            return `<div style="margin-bottom:9px;">
                                <div style="display:flex;justify-content:space-between;font-size:9px;margin-bottom:3px;">
                                    <span style="color:#bcd4ec;font-weight:700;"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${colorOf[dk]};margin-right:5px;"></span>${_anDLbl(a.lastTs)} <span style="color:#3a5a72;font-weight:400;">· ${a.n} eksp · ${a.n ? fmt(a.total / a.n) + '/eksp' : ''}</span></span>
                                    <span style="color:#cfe7ff;font-family:monospace;font-weight:700;">${fmt(a.total)}</span>
                                </div>
                                <div style="height:11px;border-radius:5px;background:#0a121c;overflow:hidden;display:flex;" title="Surowce ${fmt(a.resMSU)} + złom ${fmt(a.fleetMSU)}">
                                    <div style="width:${a.total ? Math.round(a.resMSU / maxTotal * 100) : 0}%;background:linear-gradient(90deg,#2b8ea0,#3fd8ea);"></div>
                                    <div style="width:${a.total ? Math.round(a.fleetMSU / maxTotal * 100) : 0}%;background:linear-gradient(90deg,#2e9d75,#63e0a1);"></div>
                                </div>
                            </div>`;
                        };
                        let cmpRows;
                        if (!cmpDays.length) {
                            cmpRows = '<div style="color:#3a5a72;font-size:9px;padding:6px;">Zaznacz dni powyżej.</div>';
                        } else if (!groupCmp) {
                            cmpRows = cmpDays.map(_dayBar).join('');
                        } else {
                            let mMax = Math.max(1, ...cmpMonths.map(ym => cmpByMonth[ym].reduce((s, dk) => s + aggs[dk].total, 0)));
                            cmpRows = cmpMonths.map(ym => {
                                let dks = cmpByMonth[ym], open = openCmp.includes(ym);
                                let mTot = 0, mN = 0, mRes = 0, mFleet = 0; dks.forEach(dk => { let a = aggs[dk]; mTot += a.total; mN += a.n; mRes += a.resMSU; mFleet += a.fleetMSU; });
                                let mm = ym.slice(5, 7), yy = ym.slice(0, 4);
                                return `<div style="margin-bottom:8px;">
                                    <div class="an-cmp-hd" data-ym="${ym}" style="cursor:pointer;">
                                        <div style="display:flex;justify-content:space-between;font-size:9.5px;margin-bottom:3px;align-items:center;">
                                            <span style="color:#cfe0f0;font-weight:700;"><span style="color:#6f9fc8;">${open ? '▾' : '▸'}</span> ${_MON_PL[+mm - 1]} ${yy} <span style="color:#3a5a72;font-weight:400;">· ${dks.length} dni · ${mN} eksp · ${fmt(mTot / dks.length)}/dzień</span></span>
                                            <span style="color:#cfe7ff;font-family:monospace;font-weight:800;">${fmt(mTot)}</span>
                                        </div>
                                        <div style="height:13px;border-radius:5px;background:#0a121c;overflow:hidden;display:flex;" title="Miesiąc: surowce ${fmt(mRes)} + złom ${fmt(mFleet)}">
                                            <div style="width:${Math.round(mRes / mMax * 100)}%;background:linear-gradient(90deg,#2b8ea0,#3fd8ea);"></div>
                                            <div style="width:${Math.round(mFleet / mMax * 100)}%;background:linear-gradient(90deg,#2e9d75,#63e0a1);"></div>
                                        </div>
                                    </div>
                                    <div class="an-cmp-body" data-ym="${ym}" style="display:${open ? 'block' : 'none'};padding:9px 0 2px 10px;border-left:1px solid #16283c;margin:7px 0 0 3px;">${dks.map(_dayBar).join('')}</div>
                                </div>`;
                            }).join('');
                        }

                        // rozkład typów wybranych dni (zsumowany)
                        let mergedRes = {}; cmpDays.forEach(dk => Object.keys(aggs[dk].byRes).forEach(r => mergedRes[r] = (mergedRes[r] || 0) + aggs[dk].byRes[r]));
                        let mergedN = Object.values(mergedRes).reduce((s, v) => s + v, 0) || 1;
                        let typeChips = Object.keys(mergedRes).filter(r => r && r !== '?').sort((a, b) => mergedRes[b] - mergedRes[a]).map(code => {
                            let rl = RES_LABEL[code] || [code, '#7a8694']; let cnt = mergedRes[code];
                            return `<span style="display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,0.03);border:1px solid rgba(96,170,224,0.14);border-radius:20px;padding:4px 10px;white-space:nowrap;">
                                <span style="width:7px;height:7px;border-radius:50%;background:${rl[1]};"></span>
                                <span style="color:#dce9f6;font-size:11px;font-weight:600;">${rl[0]}</span>
                                <span style="color:#dce9f6;font-family:monospace;font-size:11px;font-weight:800;">${cnt}</span>
                                <span style="color:#5d7188;font-size:9px;">${Math.round(cnt / mergedN * 100)}%</span>
                            </span>`;
                        }).join('');

                        // ── BLOK 2: rytm FAL (klastrowanie wg slotów) ──
                        //   Wyniki jednej fali wracają sekundy po sobie → nowa fala gdy odstęp > 20 min.
                        //   Liczba slotów ekspedycji ≈ rozmiar najpełniejszej fali. Cykl = odstęp start→start.
                        let flight = null;   // [v54.995] czas lotu ekspedycji nie jest nigdzie zapisywany (martwy odczyt ogc_expe_flight usunięty) — rytm fal liczony bez niego, jak dotąd
                        let flHasData = !!(flight && flight.oneWaySec);
                        let flOneWay = flHasData ? flight.oneWaySec : 0;
                        let holdH = flHasData ? (flight.holdH || 0) : 1;   // [v54.706] auto z ekranu wysyłki, bez ręcznego pola
                        let waveSrc = allA.slice().sort((a, b) => a.ts - b.ts);
                        let waves = [];
                        waveSrc.forEach(e => {
                            let last = waves[waves.length - 1];
                            if (!last || (e.ts - last.end) > 1200) waves.push({ start: e.ts, end: e.ts, count: 1 });
                            else { last.end = e.ts; last.count++; }
                        });
                        let waveGaps = [];
                        for (let i = 1; i < waves.length; i++) { let g = waves[i].start - waves[i - 1].start; if (g > 1200 && g < 18 * 3600) waveGaps.push(g); }
                        let cycleMed = _anMedian(waveGaps);
                        let cAvg = waveGaps.length ? Math.round(waveGaps.reduce((s, v) => s + v, 0) / waveGaps.length) : 0;
                        let cStd = waveGaps.length ? Math.round(Math.sqrt(waveGaps.reduce((s, v) => s + (v - cAvg) * (v - cAvg), 0) / waveGaps.length)) : 0;
                        let lastWave = waves.length ? waves[waves.length - 1] : null;
                        // [v54.706] Dokładny cykl aktywny = 2×lot + przetrzymanie (gdy znamy czas lotu z wysyłki).
                        let cycleTheo = (flHasData && flOneWay > 0) ? (2 * flOneWay + holdH * 3600) : 0;
                        let cyclePredict = cycleTheo || cycleMed;
                        // [v54.706] Dokładna kotwica: lecąca fala (z listy ruchu floty) — kiedy wraca cały zestaw slotów.
                        let _nr = App.Storage.get('ogc_expe_next_return', null);
                        let _srvNow = Math.floor(Date.now() / 1000) + (App.State.serverUnixOffset || 0);
                        let exactNext = (_nr && _nr.ts && _nr.ts > _srvNow) ? _nr : null;
                        let nextEta = exactNext ? exactNext.ts : ((lastWave && cyclePredict) ? lastWave.start + cyclePredict : 0);
                        let nextIn = exactNext ? (exactNext.ts - _srvNow) : (nextEta ? nextEta - Math.floor(Date.now() / 1000) : 0);
                        let reactGap = Math.max(0, cycleMed - cyclePredict); // zwłoka: ile zwlekasz z wysyłką po powrocie fali

                        const cyc = (lbl, val, col) => `<div style="flex:1;min-width:78px;text-align:center;background:#13233a;border:1px solid rgba(96,170,224,0.14);border-radius:11px;padding:11px 6px;">
                            <div style="color:${col || '#8fe9f3'};font-family:monospace;font-size:16px;font-weight:800;">${val}</div>
                            <div style="color:#8298af;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;margin-top:4px;">${lbl}</div>
                        </div>`;
                        let _spread = cStd > 0 ? ' <span style="color:#3a5a72;font-size:8px;">±' + _anHMS(cStd) + '</span>' : '';

                        let cycleBlock = waveGaps.length ? `
                            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px;">
                                ${cyc('≈ Czas 1 fali', _anHMS(cyclePredict) + (cycleTheo ? ' <span style=\"color:#22c97a;font-size:8px;\">✓</span>' : _spread), cycleTheo ? '#22c97a' : '#bcd4ec')}
                                ${cyc('Zwłoka po powrocie', reactGap > 30 ? _anHMS(reactGap) : '≈ od ręki', reactGap > 1800 ? '#e0a030' : '#22c97a')}
                            </div>
                            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:11px;padding:11px 13px;border-radius:11px;border:1px solid rgba(99,224,161,0.3);background:linear-gradient(90deg,rgba(99,224,161,0.12),rgba(99,224,161,0.03));">
                                <span style="color:#63e0a1;font-weight:800;">🚀 Możesz wysłać kolejną${exactNext ? '' : ' <span style=\"color:#5d7188;font-size:8px;\">±</span>'}</span>
                                <span style="margin-left:auto;color:#eafff5;font-family:monospace;font-weight:800;font-size:14px;">${nextEta ? (nextIn > 0 ? 'za ' + _anHMS(nextIn) : 'TERAZ — flota w domu') : '—'}</span>
                                ${nextEta ? `<span style="color:#3a7a5a;font-size:9px;font-family:monospace;">${nextIn > 0 ? 'przylot ' : 'od '}${new Date(nextEta * 1000).toLocaleTimeString().slice(0, 5)}</span>` : ''}
                                <span style="flex-basis:100%;color:#3a5a72;font-size:8px;line-height:1.4;">${exactNext
                                    ? 'powracająca fala ląduje o ' + new Date(exactNext.ts * 1000).toLocaleTimeString().slice(0, 5) + ' (odczyt z listy ruchu floty) — to moment między przylotem a odlotem: wtedy wysyłasz kolejną.'
                                    : 'szacowane z cyklu (' + _anHMS(cyclePredict) + (cStd > 0 ? ' ±' + _anHMS(cStd) : '') + ') od ostatniej fali — otwórz listę ruchu floty, by mieć dokładny przylot.'}</span>
                            </div>
                            <div style="color:#3a5a72;font-size:8px;line-height:1.4;margin-top:6px;">„Czas 1 fali" = od odlotu do powrotu pełnej fali${cycleTheo ? ' (2×lot + przetrzymanie, z ekranu wysyłki)' : ' (mediana z historii)'}. „Możesz wysłać" = kiedy powracająca fala ląduje = okno na odlot kolejnej.</div>
                            ` : '<div style="color:#3a5a72;font-size:9px;padding:8px;">Za mało fal w historii, by policzyć czas fali. Wyślij kilka fal ekspedycji i wróć tu.</div>';

                        // ── BLOK 3: progres dzienny (nakładane krzywe cumulative MSU vs pora doby) ──
                        const W = 300, H = 96, PADB = 14;
                        let monthColor = {}; cmpMonths.forEach((ym, i) => monthColor[ym] = _AN_PAL[i % _AN_PAL.length]);
                        let progBlock;
                        if (groupCmp) {
                            // jedna uśredniona krzywa na miesiąc (48 kubełków po pół godziny)
                            const NB = 48;
                            const monthCurve = (dks) => {
                                let acc = new Array(NB + 1).fill(0), cnt = dks.length || 1;
                                dks.forEach(dk => {
                                    let es = byDay[dk].slice().sort((a, b) => a.ts - b.ts); if (!es.length) return;
                                    let mid = _anMidnight(es[0].ts), idx = 0, cum = 0;
                                    for (let b = 0; b <= NB; b++) { let f = b / NB; while (idx < es.length && ((es[idx].ts - mid) / 86400) <= f) { let e = es[idx]; cum += (e.m || 0) + (e.c || 0) * 1.5 + (e.d || 0) * 3 + shipMSU(e.ships || {}) * scrapRate; idx++; } acc[b] += cum; }
                                });
                                return acc.map(v => v / cnt);
                            };
                            let mc = cmpMonths.map(ym => ({ ym, curve: monthCurve(cmpByMonth[ym]) }));
                            let maxCum = Math.max(1, ...mc.map(o => o.curve[o.curve.length - 1]));
                            let svgPaths = mc.map(o => {
                                let d = o.curve.map((v, b) => (b ? 'L' : 'M') + ((b / NB) * W).toFixed(1) + ' ' + (H - PADB - (v / maxCum) * (H - PADB - 4)).toFixed(1)).join(' ');
                                let ly = H - PADB - (o.curve[o.curve.length - 1] / maxCum) * (H - PADB - 4);
                                return `<path d="${d}" fill="none" stroke="${monthColor[o.ym]}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${W}" cy="${ly.toFixed(1)}" r="2.4" fill="${monthColor[o.ym]}"/>`;
                            }).join('');
                            let hourTicks = [0, 6, 12, 18, 24].map(h => { let x = (h / 24) * W; return `<line x1="${x}" y1="2" x2="${x}" y2="${H - PADB}" stroke="#0e1c2a" stroke-width="1"/><text x="${Math.min(x + 2, W - 12)}" y="${H - 3}" fill="#2a3a4a" font-size="7">${h}h</text>`; }).join('');
                            progBlock = `
                                <div style="color:#3a5a72;font-size:8px;margin-bottom:4px;">Średni dobowy narost MSU — 1 krzywa/miesiąc (średnia z dni miesiąca)</div>
                                <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#060b11;border:1px solid #0e1820;border-radius:7px;">${hourTicks}${svgPaths}</svg>
                                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:9px;">
                                    ${cmpMonths.map(ym => { let dks = cmpByMonth[ym]; let mm = ym.slice(5, 7), yy = ym.slice(0, 4); let avgDayTot = dks.reduce((s, dk) => s + aggs[dk].total, 0) / dks.length; return `<span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:9px;height:3px;border-radius:2px;background:${monthColor[ym]};"></span><span style="color:#9aacba;">${_MON_PL[+mm - 1]} ${yy}</span> <span style="color:#3a5a72;font-family:monospace;">ø ${fmt(avgDayTot)}/dzień</span></span>`; }).join('')}
                                </div>`;
                        } else {
                            let maxCum = 1;
                            let curves = cmpDays.map(dk => {
                                let es = byDay[dk].slice().sort((a, b) => a.ts - b.ts);
                                let mid = _anMidnight(es[0].ts), cum = 0, pts = [];
                                es.forEach(e => { cum += (e.m || 0) + (e.c || 0) * 1.5 + (e.d || 0) * 3 + shipMSU(e.ships || {}) * scrapRate; let x = ((e.ts - mid) / 86400) * W; pts.push([x, cum]); });
                                if (cum > maxCum) maxCum = cum;
                                return { dk, pts, total: cum };
                            });
                            let svgPaths = curves.map(cu => {
                                if (!cu.pts.length) return '';
                                let d = cu.pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + (H - PADB - (p[1] / maxCum) * (H - PADB - 4)).toFixed(1)).join(' ');
                                let last = cu.pts[cu.pts.length - 1];
                                return `<path d="${d}" fill="none" stroke="${colorOf[cu.dk]}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${last[0].toFixed(1)}" cy="${(H - PADB - (last[1] / maxCum) * (H - PADB - 4)).toFixed(1)}" r="2.2" fill="${colorOf[cu.dk]}"/>`;
                            }).join('');
                            let hourTicks = [0, 6, 12, 18, 24].map(h => { let x = (h / 24) * W; return `<line x1="${x}" y1="2" x2="${x}" y2="${H - PADB}" stroke="#0e1c2a" stroke-width="1"/><text x="${Math.min(x + 2, W - 12)}" y="${H - 3}" fill="#2a3a4a" font-size="7">${h}h</text>`; }).join('');
                            progBlock = `
                                <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#060b11;border:1px solid #0e1820;border-radius:7px;">${hourTicks}${svgPaths}</svg>
                                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;font-size:9px;">
                                    ${cmpDays.map(dk => { let a = aggs[dk]; let hrs = (a.lastTs - a.firstTs) / 3600 || 1; return `<span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:9px;height:3px;border-radius:2px;background:${colorOf[dk]};"></span><span style="color:#9aacba;">${_anDLbl(a.lastTs)}</span> <span style="color:#3a5a72;font-family:monospace;">${fmt(a.total / Math.max(1, hrs))}/h</span></span>`; }).join('')}
                                </div>`;
                        }

                        // ── konto: statystyki z całej historii ekspedycji ──
                        let totN = allA.length;
                        let totDays = dayKeys.length || 1;
                        let totMSU = 0; allA.forEach(e => totMSU += (e.m || 0) + (e.c || 0) * 1.5 + (e.d || 0) * 3 + shipMSU(e.ships || {}) * scrapRate);
                        let avgExpDay = totN / totDays;
                        let avgWaveDay = waves.length / totDays;
                        let avgMSUDay = totMSU / totDays;
                        let bestDk = null, bestVal = -1;
                        dayKeys.forEach(dk => { let a = aggDay(dk); if (a.total > bestVal) { bestVal = a.total; bestDk = dk; } });
                        let kontoBlock = `
                            <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                ${cyc('Eksp./dzień', String(Math.round(avgExpDay * 10) / 10))}
                                ${cyc('Fal/dzień', String(Math.round(avgWaveDay * 10) / 10), '#7ec8ff')}
                                ${cyc('MSU/dzień', fmt(avgMSUDay), '#22c97a')}
                                ${cyc('Dni', String(totDays), '#bcd4ec')}
                            </div>
                            <div style="margin-top:8px;display:flex;align-items:center;gap:8px;font-size:10px;padding:7px 10px;border-radius:7px;background:#0a121c;border:1px solid #152535;">
                                <span style="color:#80a8c8;font-weight:700;">🏆 Najlepszy dzień</span>
                                <span style="margin-left:auto;color:#cfe7ff;font-family:monospace;font-weight:800;">${bestDk ? _anDLbl(aggDay(bestDk).lastTs) + ' · ' + fmt(bestVal) + ' MSU' : '—'}</span>
                            </div>
                            <div style="margin-top:4px;display:flex;align-items:center;gap:8px;font-size:10px;padding:7px 10px;border-radius:7px;background:#0a121c;border:1px solid #152535;">
                                <span style="color:#80a8c8;font-weight:700;">∑ Łącznie</span>
                                <span style="margin-left:auto;color:#9fc0e8;font-family:monospace;font-weight:700;">${totN} eksp · ${fmt(totMSU)} MSU</span>
                            </div>`;

                        // ── BLOK: wyniki ekspedycji (rozkład + DM + znaleziona flota) z całej historii ──
                        let resCount = {}, dmTot = 0, fleetHits = 0, fleetFoundMSU = 0, bestFind = 0;
                        allA.forEach(e => {
                            resCount[e.result || '?'] = (resCount[e.result || '?'] || 0) + 1;
                            dmTot += e.dm || 0;
                            let one = (e.m || 0) + (e.c || 0) * 1.5 + (e.d || 0) * 3 + shipMSU(e.ships || {}) * scrapRate;
                            if (one > bestFind) bestFind = one;
                            let sm = shipMSU(e.ships || {});
                            if (sm > 0) { fleetHits++; fleetFoundMSU += sm * scrapRate; }
                        });
                        let resSorted = Object.entries(resCount).sort((a, b) => b[1] - a[1]);
                        let resMax = resSorted.length ? resSorted[0][1] : 1;
                        const _resCol = (r) => { let s = (r || '').toLowerCase(); if (s.includes('surow')) return '#7fb0e0'; if (s.includes('flot') || s.includes('stat')) return '#c98ae0'; if (s.includes('ciemn') || s.includes('materi') || s.includes('dm')) return '#e0b050'; if (s.includes('pust') || s.includes('nic')) return '#5a6b7a'; if (s.includes('opóźn') || s.includes('opozn')) return '#e07a5a'; if (s.includes('handl')) return '#5ec8c8'; if (s.includes('obc') || s.includes('strat')) return '#ff6b6b'; return '#7a8c9c'; };
                        let resRows = resSorted.map(([r, n]) => {
                            let pct = Math.round((n / totN) * 100);
                            return `<div style="display:flex;align-items:center;gap:7px;margin-bottom:3px;font-size:9px;">
                                <span style="width:96px;color:#9aacba;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0;">${r}</span>
                                <span style="flex:1;height:9px;background:#0a121c;border-radius:4px;overflow:hidden;"><span style="display:block;height:100%;width:${Math.round((n / resMax) * 100)}%;background:${_resCol(r)};"></span></span>
                                <span style="width:62px;text-align:right;color:#c0d0e0;font-family:monospace;flex-shrink:0;">${n} <span style="color:#3a5a72;">${pct}%</span></span>
                            </div>`;
                        }).join('');
                        let outcomeBlock = `
                            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
                                ${cyc('💠 DM łącznie', fmt(dmTot), '#e0b050')}
                                ${cyc('DM/dzień', fmt(Math.round(dmTot / totDays)), '#e0b050')}
                                ${cyc('🚀 Z flotą', (totN ? Math.round((fleetHits / totN) * 100) : 0) + '%', '#c98ae0')}
                                ${cyc('Flota (MSU · ' + Math.round(scrapRate * 100) + '%)', fmt(fleetFoundMSU), '#c98ae0')}
                            </div>
                            ${resRows || '<div style="color:#3a5a72;font-size:9px;">Brak danych o wynikach.</div>'}
                            <div style="margin-top:7px;display:flex;align-items:center;gap:8px;font-size:10px;padding:7px 10px;border-radius:7px;background:#0a121c;border:1px solid #152535;">
                                <span style="color:#80a8c8;font-weight:700;">⭐ Najlepszy łup (1 eksp.)</span>
                                <span style="margin-left:auto;color:#ffe08a;font-family:monospace;font-weight:800;">${fmt(Math.round(bestFind))} MSU</span>
                            </div>`;

                        // selektor zakresu (szybkie + kalendarz od–do)
                        let _todayIso = new Date().toISOString().slice(0, 10);
                        const _qChip = (q, lbl) => `<span class="an-q" data-q="${q}" style="cursor:pointer;padding:6px 14px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(255,255,255,0.03);border:1px solid rgba(96,170,224,0.14);color:#8298af;white-space:nowrap;">${lbl}</span>`;
                        let rangePicker = `
                            <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:12px;">
                                ${_qChip('7', '7 dni')} ${_qChip('30', '30 dni')} ${_qChip('all', 'Wszystko')}
                                <span style="flex:1;min-width:8px;"></span>
                                <input type="date" id="an-df" max="${_todayIso}" value="${pop.dataset.an_df || ''}" style="background:rgba(6,14,24,0.6);color:#dce9f6;border:1px solid rgba(96,170,224,0.14);border-radius:8px;padding:5px 10px;font-size:12px;">
                                <span style="color:#8298af;">→</span>
                                <input type="date" id="an-dt" max="${_todayIso}" value="${pop.dataset.an_dt || ''}" style="background:rgba(6,14,24,0.6);color:#dce9f6;border:1px solid rgba(96,170,224,0.14);border-radius:8px;padding:5px 10px;font-size:12px;">
                                <button id="an-range" style="cursor:pointer;background:linear-gradient(180deg,#8fe9f3,#3fd8ea);border:none;color:#04121b;border-radius:9px;padding:7px 15px;font-size:12px;font-weight:700;box-shadow:0 4px 16px rgba(63,216,234,0.28);">Zastosuj</button>
                            </div>`;

                        const card = (icon, title, body, sub) => `<div style="border-radius:14px;border:1px solid rgba(96,170,224,0.14);background:#0f1c2e;padding:16px;margin-bottom:12px;">
                            <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
                                <span style="font-size:13px;">${icon}</span>
                                <span style="color:#8fe9f3;font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;">${title}</span>
                                <span style="flex:1;height:1px;background:rgba(96,170,224,0.14);"></span>
                                ${sub ? `<span style="color:#8298af;font-size:10px;">${sub}</span>` : ''}
                            </div>
                            ${body}
                        </div>`;

                        return `
                            ${card('👤', 'Konto — ekspedycje', kontoBlock, totN + ' eksp')}
                            <div style="margin-bottom:9px;">
                                <div style="color:#3a5a78;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px;">Zakres / dni do analizy (nakładka)</div>
                                ${rangePicker}
                                <div style="display:flex;flex-wrap:wrap;gap:5px;max-height:220px;overflow:auto;">${dayChecks}</div>
                            </div>
                            ${card('⚖️', 'Porównanie dni', cmpRows + (typeChips ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.05);">${typeChips}</div>` : ''), cmpDays.length + ' dni')}
                            ${card('🌊', 'Fala — czas i odstęp', cycleBlock, waves.length + ' fal')}
                            ${card('🎲', 'Wyniki ekspedycji', outcomeBlock, totN + ' eksp')}
                            ${card('📈', 'Progres w ciągu doby', progBlock, 'MSU narastająco')}
                        `;
                    };
                    let analysisHtml = tab === 'analysis' ? renderAnalysis() : '';

                    // [v54.756] Wybór dni z paska (klik / przeciąganie) — filtruje widok do zaznaczonych dni.
                    const _dayKeyOf = (ts) => { let d = new Date(ts * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
                    const aggArr = (entries) => {
                        let s = { n: 0, m: 0, c: 0, d: 0, dm: 0, fM: 0, fC: 0, fD: 0, ships: {}, byResult: {}, days: {} };
                        let costs = App.Config.costs;
                        entries.forEach(e => {
                            s.n++; s.m += e.m || 0; s.c += e.c || 0; s.d += e.d || 0; s.dm += e.dm || 0;
                            if (e.ships) Object.keys(e.ships).forEach(sid => { let c = costs[sid]; s.ships[sid] = (s.ships[sid] || 0) + e.ships[sid]; if (c) { s.fM += e.ships[sid] * (c.bM || 0); s.fC += e.ships[sid] * (c.bC || 0); s.fD += e.ships[sid] * (c.bD || 0); } });
                            let dd = new Date(e.ts * 1000); s.days[dd.getFullYear() + '-' + (dd.getMonth() + 1) + '-' + dd.getDate()] = 1;
                            s.byResult[e.result || '?'] = (s.byResult[e.result || '?'] || 0) + 1;
                        });
                        s.dayCount = Object.keys(s.days).length || 0;
                        s.resMSU = s.m + s.c * 1.5 + s.d * 3; s.fleetMSU = s.fM + s.fC * 1.5 + s.fD * 3;
                        s.avgDay = { m: Math.round(s.m / (s.dayCount || 1)), c: Math.round(s.c / (s.dayCount || 1)), d: Math.round(s.d / (s.dayCount || 1)) };
                        s.avgExpoMSU = s.n ? Math.round(s.resMSU / s.n) : 0;
                        return s;
                    };
                    let selDays = (winKey === 'month' && pop.dataset.exseldays) ? pop.dataset.exseldays.split(',').filter(Boolean) : [];
                    let selSet = new Set(selDays);
                    let detailArr = arr;                 // domyślnie cały okres
                    if (selSet.size) { detailArr = arr.filter(e => selSet.has(_dayKeyOf(e.ts))); st = aggArr(detailArr); winShips = st.ships; }


                    // [v54.755] Blok statystyk: etykieta miesiąca, pasek dni, pierścień typów + siatka statków + tabela.
                    const _PLMON = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];
                    const _monLabel = (ym) => { let [y, m] = ym.split('-').map(Number); return _PLMON[m - 1] + ' ' + y; };
                    let dayBars = '';
                    if (winKey === 'month') {
                        let [my, mm] = exMonth.split('-').map(Number);
                        let daysIn = new Date(my, mm, 0).getDate();
                        let perDay = new Array(daysIn + 1).fill(0);
                        arr.forEach(e => { let d = new Date(e.ts * 1000); if (d.getFullYear() === my && d.getMonth() === mm - 1) perDay[d.getDate()]++; });
                        let maxD = Math.max(1, ...perDay);
                        let nowD = new Date();
                        let todayD = (nowD.getFullYear() === my && nowD.getMonth() === mm - 1) ? nowD.getDate() : -1;
                        let bars = '';
                        for (let dnum = 1; dnum <= daysIn; dnum++) {
                            let h = Math.round((perDay[dnum] / maxD) * 50);
                            let isToday = dnum === todayD;
                            let dk = my + '-' + String(mm).padStart(2, '0') + '-' + String(dnum).padStart(2, '0');
                            let isSel = selSet.has(dk);
                            let barCol = isSel ? '#6fc8e0' : (perDay[dnum] ? (isToday ? '#e0a020' : '#1db9a0') : '#10202c');
                            bars += `<div class="ex-day" data-day="${dk}" data-idx="${dnum}" title="${dnum}.${String(mm).padStart(2, '0')}: ${perDay[dnum]} eksp.${perDay[dnum] ? ' — kliknij/przeciągnij' : ''}" style="flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; gap:3px; cursor:pointer; padding-top:3px; border-radius:3px; ${isSel ? 'background:rgba(111,200,224,0.12);' : ''}">
                                <div style="width:100%; height:52px; display:flex; align-items:flex-end; pointer-events:none;"><div class="ex-bar" style="width:100%; height:${Math.max(3, h)}px; border-radius:2px 2px 0 0; background:${barCol}; ${isToday && !isSel ? 'box-shadow:0 0 0 1px #e0a020;' : ''}"></div></div>
                                <span style="font-size:9px; color:${isSel ? '#6fc8e0' : (isToday ? '#e0a020' : '#3a4a5a')}; pointer-events:none;">${dnum}</span></div>`;
                        }
                        dayBars = `<div style="margin-bottom:8px;">
                            <div id="ex-daybars" style="display:flex; gap:1px; padding:6px 4px; background:#060b11; border:1px solid #0e1820; border-radius:7px; align-items:flex-end; user-select:none; touch-action:none;">${bars}</div>
                            <div style="display:flex; align-items:center; gap:8px; margin-top:4px; padding:0 2px;">
                                <span style="color:#3a5a72; font-size:9px;">${selSet.size ? '✓ wybrano ' + selSet.size + ' dni — pierścień, tabela i statki liczą tylko te dni' : 'kliknij dzień lub przeciągnij po kilku, by zawęzić statystyki'}</span>
                                ${selSet.size ? '<span id="ex-day-clear" style="cursor:pointer; color:#6a8aa0; font-size:8px; border:1px solid #182838; border-radius:4px; padding:1px 7px;">wyczyść wybór</span>' : ''}
                            </div>
                        </div>`;
                    }
                    let donutBlock = (function () {
                        let total = st.n || 0;
                        if (!total) return '';
                        let cats = Object.keys(st.byResult).map(k => ({ k, n: st.byResult[k], lbl: (RES_LABEL[k] || [k, '#7a8694']) })).sort((a, b) => b.n - a.n);
                        let R = 54, Cx = 70, Cy = 70, sw = 18, circ = 2 * Math.PI * R, acc = 0;
                        let track = `<circle cx="${Cx}" cy="${Cy}" r="${R}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="${sw}"/>`;
                        let segs = cats.map(c => { let frac = c.n / total, len = frac * circ, dash = `${len} ${circ - len}`, off = -acc * circ; acc += frac; return `<circle cx="${Cx}" cy="${Cy}" r="${R}" fill="none" stroke="${c.lbl[1]}" stroke-width="${sw}" stroke-dasharray="${dash}" stroke-dashoffset="${off}" transform="rotate(-90 ${Cx} ${Cy})"/>`; }).join('');
                        let donutSvg = `<svg viewBox="0 0 140 140" style="width:140px;height:140px;flex-shrink:0;">${track}${segs}<text x="70" y="66" text-anchor="middle" fill="#dce9f6" font-size="26" font-weight="800">${total}</text><text x="70" y="82" text-anchor="middle" fill="#5d7188" font-size="9" font-weight="700" letter-spacing="1.2">EKSPEDYCJI</text></svg>`;
                        let legend = cats.map(c => `<div style="display:flex; align-items:center; gap:8px; font-size:12px; padding:1px 0;"><span style="width:10px;height:10px;border-radius:3px;background:${c.lbl[1]};flex-shrink:0;"></span><span style="color:#dce9f6; flex:1;">${c.lbl[0]}</span><b style="color:#dce9f6;">${c.n}</b><span style="color:#8298af; width:52px; text-align:right;">${(c.n / total * 100).toFixed(2)}%</span></div>`).join('');
                        let shipSids = Object.keys(st.ships || {}).filter(s => st.ships[s] > 0).sort((a, b) => st.ships[b] - st.ships[a]);
                        let shipGrid = shipSids.map(sid => { let nm = (App.Config.costs[sid] && App.Config.costs[sid].name) || sid; return `<div style="display:flex; align-items:center; gap:9px; background:#13233a; border:1px solid rgba(96,170,224,0.14); border-radius:9px; padding:6px 8px; box-sizing:border-box; overflow:hidden;"><div style="width:30px; height:30px; border-radius:7px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg,#16283f,#0c1a2b); border:1px solid rgba(96,170,224,0.14); flex-shrink:0;">${shipIcon(sid, 20)}</div><div style="display:flex; flex-direction:column; overflow:hidden;"><span style="color:#dce9f6; font-size:14px; font-weight:700; line-height:1.1;">${fmt(st.ships[sid])}</span><span style="color:#8298af; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${nm}</span></div></div>`; }).join('');
                        let dc = st.dayCount || 1, n = st.n || 1, msuTot = st.resMSU + (st.fleetMSU || 0) * scrapRate;
                        const cell = (v, col, strong) => `<td style="text-align:right; padding:8px 10px; color:${col || '#dce9f6'}; font-family:monospace; font-size:12px; ${strong ? 'font-weight:700;' : ''} border-top:1px solid rgba(96,170,224,0.14);">${v ? fmt(v) : '-'}</td>`;
                        const mcell = (v, strong) => `<td style="text-align:right; padding:8px 10px; color:#8fe9f3; font-family:monospace; font-size:12px; font-weight:${strong ? 800 : 700}; background:rgba(63,216,234,0.06); border-top:1px solid rgba(96,170,224,0.14);">${v ? fmt(v) : '-'}</td>`;
                        const rowLbl = (t, strong) => `<td style="color:#8298af; padding:8px 10px; font-size:12px; ${strong ? 'font-weight:600;' : ''} border-top:1px solid rgba(96,170,224,0.14);">${t}</td>`;
                        let table = `<table style="width:100%; border-collapse:collapse;">
                            <tr style="color:#8298af;"><th></th><th style="text-align:right;padding:0 10px 8px;">${resIcon('metal', 15)}</th><th style="text-align:right;padding:0 10px 8px;">${resIcon('crystal', 15)}</th><th style="text-align:right;padding:0 10px 8px;">${resIcon('deut', 15)}</th><th style="text-align:right;padding:0 10px 8px; color:#8fe9f3; font-size:10px; background:rgba(63,216,234,0.06);">MSU</th><th style="text-align:right;padding:0 10px 8px;">${resIcon('dm', 15)}</th></tr>
                            <tr>${rowLbl('Suma', true)}${cell(st.m, '#cfd6dd', true)}${cell(st.c, '#8fd6ff', true)}${cell(st.d, '#63e0a1', true)}${mcell(msuTot, true)}${cell(st.dm, '#a97bff', true)}</tr>
                            <tr>${rowLbl('Średnia / eksp.')}${cell(st.m / n, '#cfd6dd')}${cell(st.c / n, '#8fd6ff')}${cell(st.d / n, '#63e0a1')}${mcell(msuTot / n)}${cell(st.dm / n, '#a97bff')}</tr>
                            <tr>${rowLbl('ø dzień')}${cell(st.m / dc, '#cfd6dd')}${cell(st.c / dc, '#8fd6ff')}${cell(st.d / dc, '#63e0a1')}${mcell(msuTot / dc)}${cell(st.dm / dc, '#a97bff')}</tr></table>`;
                        let razemStrip = `<div style="margin-top:12px; display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:10px; background:linear-gradient(90deg,rgba(63,216,234,0.10),rgba(169,123,255,0.06)); border:1px solid rgba(96,170,224,0.14);">
                            <span style="font-size:15px;">💎</span>
                            <span style="color:#dce9f6; font-size:12px; font-weight:600;">Razem MSU</span>
                            <span style="color:#8298af; font-size:11px;">surowce ${fmt(st.resMSU)} + złom ${fmt((st.fleetMSU || 0) * scrapRate)}</span>
                            <span style="margin-left:auto; color:#f2c14e; font-family:monospace; font-size:17px; font-weight:800;">${fmt(msuTot)}</span>
                        </div>`;
                        return `
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; align-items:start;">
                                ${cardBox('📊', 'Rozkład wyników', `<div style="display:flex; gap:14px; align-items:center;">${donutSvg}<div style="flex:1; display:flex; flex-direction:column; gap:3px;">${legend}</div></div>`)}
                                ${cardBox('🚀', 'Złapana flota', `<div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">${shipGrid || '<div style="color:#5d7188;font-size:11px;grid-column:1/-1;">brak złapanej floty w tym okresie</div>'}</div>`, shipSids.length + ' typów')}
                            </div>
                            ${cardBox('📋', 'Przychód', table + razemStrip)}`;
                    })();

                    pop.innerHTML = `
                        <div style="height:3px; margin:-18px -18px 14px -18px; border-radius:16px 16px 0 0; background:linear-gradient(90deg,transparent,#3fd8ea,#a97bff,transparent);"></div>
                        <div id="ogc-expe-header" style="cursor:move; display:flex; align-items:center; gap:12px; margin-bottom:16px;">
                            <div style="width:40px; height:40px; border-radius:11px; background:linear-gradient(135deg,#16324c,#0c1c2f); border:1px solid rgba(70,210,235,0.4); display:flex; align-items:center; justify-content:center; font-size:19px; flex-shrink:0;">🚀</div>
                            <div style="flex:1;">
                                <div style="font-size:18px; font-weight:700; color:#dce9f6; letter-spacing:0.2px; line-height:1.15;">Ekspedycje</div>
                                <div style="color:#8298af; font-size:11px; margin-top:2px;">Statystyki i historia łupów</div>
                            </div>
                            <button id="ogc-expe-pin" style="cursor:pointer; display:flex; align-items:center; gap:6px; background:rgba(63,216,234,0.1); border:1px solid rgba(70,210,235,0.4); color:#8fe9f3; border-radius:9px; padding:7px 12px; font-size:12px; font-weight:600; white-space:nowrap;">${App.I18N.t('pin')}</button>
                            <span id="ogc-expe-close" style="cursor:pointer; width:32px; height:32px; display:flex; align-items:center; justify-content:center; color:#8298af; font-size:16px; line-height:1; border-radius:9px; background:rgba(255,255,255,0.04); border:1px solid rgba(96,170,224,0.14);" onmouseover="this.style.color='#dce9f6';this.style.borderColor='rgba(70,210,235,0.4)'" onmouseout="this.style.color='#8298af';this.style.borderColor='rgba(96,170,224,0.14)'">&times;</span>
                        </div>

                        <!-- Zakładki Przegląd / Analiza -->
                        <div style="display:flex; gap:6px; padding:5px; background:rgba(6,14,24,0.6); border:1px solid rgba(96,170,224,0.14); border-radius:13px; margin-bottom:12px;">
                            <span class="ex-tab" data-tab="overview" style="flex:1; display:flex; align-items:center; justify-content:center; gap:7px; padding:9px 0; border-radius:10px; cursor:pointer; font-size:13px; font-weight:600; transition:all 0.15s; ${tab === 'overview' ? 'color:#04121b; background:linear-gradient(180deg,#8fe9f3,#3fd8ea); box-shadow:0 4px 16px rgba(63,216,234,0.28);' : 'color:#8298af;'}">📊 Przegląd</span>
                            <span class="ex-tab" data-tab="analysis" style="flex:1; display:flex; align-items:center; justify-content:center; gap:7px; padding:9px 0; border-radius:10px; cursor:pointer; font-size:13px; font-weight:600; transition:all 0.15s; ${tab === 'analysis' ? 'color:#04121b; background:linear-gradient(180deg,#8fe9f3,#3fd8ea); box-shadow:0 4px 16px rgba(63,216,234,0.28);' : 'color:#8298af;'}">🔬 Analiza</span>
                        </div>

                        ${tab === 'overview' ? `
                        <!-- Selektor czasu + licznik -->
                        <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px;">
                            <div style="display:flex; flex:1; gap:4px; padding:4px; background:rgba(6,14,24,0.5); border:1px solid rgba(96,170,224,0.14); border-radius:10px;">
                                ${winBtn('1','Dzień')} ${winBtn('7','Tydzień')} ${winBtn('month','Miesiąc')} ${winBtn('all','Wszystko')}
                            </div>
                            <div style="padding:8px 13px; border-radius:9px; background:rgba(63,216,234,0.1); border:1px solid rgba(96,170,224,0.14); font-size:12px; color:#8fe9f3; font-weight:600; white-space:nowrap;">${st.n} eksp.${st.dayCount ? ` · ${st.dayCount}d` : ''}</div>
                        </div>
                        ${winKey === 'month' ? `<div style="display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:12px;">
                            <span class="ex-mon" data-mon="prev" style="cursor:pointer; color:#8fe9f3; font-size:16px; font-weight:800; padding:3px 12px; border:1px solid rgba(96,170,224,0.14); border-radius:8px; background:#13233a;">‹</span>
                            <span style="color:#dce9f6; font-size:13px; font-weight:700; letter-spacing:0.3px; min-width:130px; text-align:center;">${_monLabel(exMonth)}</span>
                            <span class="ex-mon" data-mon="next" style="cursor:pointer; color:#8fe9f3; font-size:16px; font-weight:800; padding:3px 12px; border:1px solid rgba(96,170,224,0.14); border-radius:8px; background:#13233a;">›</span>
                        </div>${dayBars}` : ''}
                        ${st.n ? `<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:12px;">
                            ${kpiCard('Ekspedycje', String(st.n), 'w wybranym okresie', '#3fd8ea')}
                            ${kpiCard('Razem MSU', fmt(st.resMSU + (st.fleetMSU||0)*scrapRate), 'surowce + złom', '#f2c14e')}
                            ${kpiCard('ø / dzień', fmt((st.resMSU + (st.fleetMSU||0)*scrapRate)/(st.dayCount||1)), 'MSU dziennie', '#63e0a1')}
                            ${kpiCard('Ciemna materia', fmt(st.dm), 'łącznie', '#a97bff')}
                        </div>` : ''}
                        ${donutBlock}
                        ${!st.n ? '<div style="padding:30px 14px; text-align:center; color:#5d7188; font-size:12px; line-height:1.6;">Brak ekspedycji w tym okresie.<br>Otwórz raporty ekspedycji w grze (Wiadomości → Ekspedycje), aby skrypt je zebrał.</div>' : ''}

                        <!-- ETA -->
                        ${st.n ? cardBox('📈', 'Średnia dzienna → ETA', `
                            <div style="display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
                                <div style="display:flex; gap:16px; align-items:center;">
                                    <span style="display:inline-flex; align-items:center; gap:6px;">${resIcon('metal',14)}<b style="color:#cfd6dd; font-family:monospace; font-size:13px;">${fmt(st.avgDay.m)}</b></span>
                                    <span style="display:inline-flex; align-items:center; gap:6px;">${resIcon('crystal',14)}<b style="color:#8fd6ff; font-family:monospace; font-size:13px;">${fmt(st.avgDay.c)}</b></span>
                                    <span style="display:inline-flex; align-items:center; gap:6px;">${resIcon('deut',14)}<b style="color:#63e0a1; font-family:monospace; font-size:13px;">${fmt(st.avgDay.d)}</b></span>
                                    <span style="color:#5d7188; font-size:10px;">/dzień</span>
                                </div>
                                ${st.dayCount < 2 ? `<span style="display:flex; align-items:center; gap:6px; font-size:11px; color:#f2c14e;">⚠ mało danych (${st.dayCount} dzień)</span>` : ''}
                                <div style="margin-left:auto; display:flex; align-items:center; gap:12px;">
                                    <label title="Ile % kosztu znalezionych statków wliczać do wyniku ekspedycji (jak „Ships found value” w OGLight). 0 = nie wliczaj floty, 100 = pełna wartość." style="display:flex; align-items:center; gap:6px; font-size:12px; color:#8298af;">🚀 flota znaleziona wlicza się w <input type="text" id="ex-shippct" value="${Math.round(App.Features.Passive.expeShipRate() * 100)}" style="width:42px; text-align:right; background:#0b1524; color:#dce9f6; border:1px solid rgba(96,170,224,0.3); border-radius:6px; padding:3px 5px; font-size:12px;">%</label>
                                    <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:12px; color:#8298af;"><input type="checkbox" id="ex-auto" ${auto ? 'checked' : ''} style="cursor:pointer; accent-color:#3fd8ea;"> auto</label>
                                    <button id="ex-apply" style="display:flex; align-items:center; gap:6px; padding:8px 16px; border-radius:10px; background:linear-gradient(180deg,#8fe9f3,#3fd8ea); color:#04121b; font-size:12px; font-weight:700; cursor:pointer; border:none; box-shadow:0 4px 16px rgba(63,216,234,0.28);">Wpisz do ETA</button>
                                </div>
                            </div>
                            <div style="margin-top:12px; padding-top:12px; border-top:1px solid rgba(96,170,224,0.14); display:flex; align-items:center; gap:8px; font-size:12px;">
                                <span style="color:#8298af;">Prognoza ETA</span>
                                <span style="margin-left:auto; font-weight:700; color:#8fe9f3; font-family:monospace;">${fmt(inc.m)} / ${fmt(inc.c)} / ${fmt(inc.d)}</span>
                                <span style="color:#5d7188; font-size:10px;">/ dzień</span>
                            </div>`, st.avgExpoMSU ? `śr/eksp: ${fmt(st.avgExpoMSU)} MSU` : '') : ''}

                        <!-- Footer: import / czyszczenie -->
                        <div style="display:flex; align-items:center; gap:10px; margin-top:4px;">
                            <span style="flex:1; color:#5d7188; font-size:10px;">pasywny odczyt — historia trzymana do ręcznego czyszczenia</span>
                            <button id="ex-import" style="display:flex; align-items:center; gap:6px; padding:7px 13px; border-radius:9px; background:rgba(255,255,255,0.03); border:1px solid rgba(96,170,224,0.14); color:#8298af; font-size:12px; font-weight:600; cursor:pointer;">📥 Import OGT</button>
                            <button id="ex-clear" data-confirm="0" style="display:flex; align-items:center; gap:6px; padding:7px 13px; border-radius:9px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,107,122,0.3); color:#ff6b7a; font-size:12px; font-weight:600; cursor:pointer;">🗑 wyczyść historię</button>
                        </div>
                        ` : analysisHtml}
                    `;

                    pop.querySelector('#ogc-expe-close').onclick = () => { if (App.Features.TabView && App.Features.TabView.isTabView()) { App.Features.TabView.closeTab(); return; } pop.style.display = 'none'; };
                    App.UI.makeDraggable(pop, pop.querySelector('#ogc-expe-header'), { ignore: '#ogc-expe-close, #ogc-expe-pin', persistX: 'ogc_expe_pos_x', persistY: 'ogc_expe_pos_y' });
                    // [v54.685] Przypięcie okna (jak w „strategie i buildy"): blokuje pozycję na ekranie między otwarciami.
                    let pinBtn = pop.querySelector('#ogc-expe-pin');
                    if (pinBtn) pinBtn.style.display = 'none';   // [v54.881] bez pinezki — położenie zawsze zapamiętane
                    if (pinBtn) {
                        let pinned = App.Storage.getBool('ogc_expe_pinned', false);
                        const updPin = () => {
                            if (pinned) { pinBtn.innerHTML = App.I18N.t('unpin'); pinBtn.style.color = '#63e0a1'; pinBtn.style.borderColor = 'rgba(99,224,161,0.5)'; pinBtn.style.background = 'rgba(99,224,161,0.12)'; }
                            else { pinBtn.innerHTML = App.I18N.t('pin'); pinBtn.style.color = '#8fe9f3'; pinBtn.style.borderColor = 'rgba(70,210,235,0.4)'; pinBtn.style.background = 'rgba(63,216,234,0.1)'; }
                        };
                        updPin();
                        pinBtn.addEventListener('mousedown', e => e.stopPropagation());
                        pinBtn.onclick = (e) => {
                            e.stopPropagation();
                            pinned = !pinned; App.Storage.setRaw('ogc_expe_pinned', pinned); updPin();
                            if (pinned) { App.Storage.setRaw('ogc_expe_pos_x', pop.style.left); App.Storage.setRaw('ogc_expe_pos_y', pop.style.top); }
                        };
                    }
                    pop.querySelectorAll('.ex-win').forEach(b => b.onclick = () => { pop.dataset.win = b.dataset.win; pop.dataset.exseldays = ''; render(); });
                    pop.querySelectorAll('.ex-mon').forEach(b => b.onclick = () => {
                        let cur = pop.dataset.exmonth || (() => { let d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
                        let [y, m] = cur.split('-').map(Number);
                        if (b.dataset.mon === 'prev') { m--; if (m < 1) { m = 12; y--; } } else { m++; if (m > 12) { m = 1; y++; } }
                        pop.dataset.exmonth = y + '-' + String(m).padStart(2, '0');
                        pop.dataset.exseldays = '';
                        render();
                    });
                    // [v54.701] Przełącznik zakładek Przegląd/Analiza + kontrolki analizy
                    pop.querySelectorAll('.ex-tab').forEach(b => b.onclick = () => { pop.dataset.tab = b.dataset.tab; render(); });
                    if (tab === 'analysis') {
                        pop.querySelectorAll('.an-day-cb').forEach(cb => cb.onchange = () => {
                            let checked = Array.from(pop.querySelectorAll('.an-day-cb:checked')).map(x => x.dataset.day);
                            pop.dataset.an_days = checked.join(',');
                            render();
                        });
                        // zwijanie/rozwijanie miesiąca
                        pop.querySelectorAll('.an-month-hd').forEach(hd => hd.onclick = (ev) => {
                            if (ev.target.classList.contains('an-month-all')) return;
                            let ym = hd.dataset.ym;
                            let open = (pop.dataset.an_months || '').split(',').filter(Boolean);
                            if (!('an_months' in pop.dataset)) { let all = Array.from(pop.querySelectorAll('.an-month-hd')).map(h => h.dataset.ym); open = all.slice(0, 1); }
                            open = open.includes(ym) ? open.filter(x => x !== ym) : open.concat(ym);
                            pop.dataset.an_months = open.join(',') || ' ';
                            render();
                        });
                        // zwijanie/rozwijanie miesiąca w „Porównaniu dni"
                        pop.querySelectorAll('.an-cmp-hd').forEach(hd => hd.onclick = () => {
                            let ym = hd.dataset.ym, open = (pop.dataset.an_cmp || '').split(',').filter(Boolean);
                            open = open.includes(ym) ? open.filter(x => x !== ym) : open.concat(ym);
                            pop.dataset.an_cmp = open.join(',') || ' ';
                            render();
                        });
                        // zaznacz/odznacz cały miesiąc
                        pop.querySelectorAll('.an-month-all').forEach(el => el.onclick = (ev) => {
                            ev.stopPropagation();
                            let ym = el.dataset.ym;
                            let days = Array.from(pop.querySelectorAll('.an-day-cb')).map(x => x.dataset.day);
                            let monthDays = days.filter(d => d.slice(0, 7) === ym);
                            let sel = (pop.dataset.an_days || '').split(',').filter(Boolean);
                            let allIn = monthDays.every(d => sel.includes(d));
                            if (allIn) sel = sel.filter(d => monthDays.indexOf(d) === -1); else monthDays.forEach(d => { if (sel.indexOf(d) === -1) sel.push(d); });
                            pop.dataset.an_days = sel.join(',');
                            render();
                        });
                        let hold = pop.querySelector('#an-hold');
                        if (hold) hold.onchange = () => { pop.dataset.an_hold = hold.value; render(); };
                        // wszystkie dni z historii (rosnąco po dacie), do selekcji zakresów
                        const _allDayKeys = (() => {
                            let h = App.Storage.get('ogc_expe_history', {});
                            let s = {};
                            App.Features.Passive._dedupHist(h).forEach(e => { if (e && e.ts) { let d = new Date(e.ts * 1000); s[d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')] = 1; } });
                            return Object.keys(s).sort((a, b) => b.localeCompare(a)); // desc
                        })();
                        pop.querySelectorAll('.an-q').forEach(b => b.onclick = () => {
                            let q = b.dataset.q;
                            let sel = q === 'all' ? _allDayKeys : _allDayKeys.slice(0, parseInt(q) || 7);
                            pop.dataset.an_days = sel.join(',');
                            pop.dataset.an_df = ''; pop.dataset.an_dt = '';
                            render();
                        });
                        let anRange = pop.querySelector('#an-range');
                        if (anRange) anRange.onclick = () => {
                            let df = pop.querySelector('#an-df'), dt = pop.querySelector('#an-dt');
                            let from = df && df.value ? df.value : '0000-00-00';
                            let to = dt && dt.value ? dt.value : '9999-99-99';
                            let lo = from <= to ? from : to, hi = from <= to ? to : from;
                            let sel = _allDayKeys.filter(d => d >= lo && d <= hi);
                            pop.dataset.an_days = sel.join(',');
                            pop.dataset.an_df = df ? df.value : ''; pop.dataset.an_dt = dt ? dt.value : '';
                            render();
                        };
                    }
                    // [v54.691] Sekcje Surowce/Flota/ETA są statyczne — brak obsługi klikania w nagłówki.
                    // [v54.690] Historia jako przycisk toggle
                    let histBtn = pop.querySelector('#ex-hist-btn');
                    let histWrap = pop.querySelector('#ogc-expe-hist-wrap');
                    if (histBtn && histWrap) {
                        histBtn.onclick = () => {
                            let nowOpen = histWrap.style.display !== 'none';
                            histWrap.style.display = nowOpen ? 'none' : 'block';
                            pop.dataset.hist_open = nowOpen ? '0' : '1';
                            let sp = histBtn.querySelector('span');
                            if (sp) sp.textContent = nowOpen ? '▸' : '▾';
                        };
                    }
                    // [v54.690] Filtry historii — szybkie przyciski okresu
                    pop.querySelectorAll('.ex-hq').forEach(b => {
                        b.onclick = () => {
                            pop.dataset.hist_quick = b.dataset.hq;
                            pop.dataset.hist_df = '';
                            pop.dataset.hist_dt = '';
                            render();
                        };
                    });
                    // [v54.690] Zakres dat — przycisk Szukaj
                    let _hfApply = pop.querySelector('#ex-hf-apply');
                    if (_hfApply) {
                        _hfApply.onclick = () => {
                            let _from = pop.querySelector('#ex-hf-from');
                            let _to   = pop.querySelector('#ex-hf-to');
                            pop.dataset.hist_quick = 'range';
                            pop.dataset.hist_df = _from ? _from.value : '';
                            pop.dataset.hist_dt = _to   ? _to.value   : '';
                            render();
                        };
                    }
                    // Enter w polach daty → triggeruje Szukaj
                    ['#ex-hf-from', '#ex-hf-to'].forEach(sel => {
                        let el = pop.querySelector(sel);
                        if (el) el.addEventListener('keydown', ev => { if (ev.key === 'Enter' && _hfApply) _hfApply.click(); });
                    });
                    let ap = pop.querySelector('#ex-apply');
                    if (ap) ap.onclick = () => {
                        // WYSIWYG: zapisz dokładnie to, co pokazuje pudełko (st.avgDay bieżącego widoku/wyboru)
                        let awin = (winKey === '1' || winKey === '7' || winKey === 'all') ? winKey : 'all';
                        App.Storage.setRaw('ogc_expe_income_win', awin);   // dla auto-przeliczeń w tle (1/7/all)
                        if (App.Features.Passive.setExpeIncome(st.avgDay, true)) { ap.textContent = '✓ Wpisano'; setTimeout(render, 700); }
                        else { ap.textContent = 'brak danych'; }
                    };
                    let au = pop.querySelector('#ex-auto');
                    if (au) au.onchange = (e) => {
                        let awin = (winKey === '1' || winKey === '7' || winKey === 'all') ? winKey : 'all';
                        App.Storage.setRaw('ogc_expe_autoincome', e.target.checked);
                        App.Storage.setRaw('ogc_expe_income_win', awin);
                        if (e.target.checked) App.Features.Passive.setExpeIncome(st.avgDay, true);
                        render();
                    };
                    let cl = pop.querySelector('#ex-clear');
                    if (cl) cl.onclick = () => {
                        if (cl.dataset.confirm === '1') {
                            App.Storage.set('ogc_expe_history', {});
                            App.Storage.set('ogc_expe_count', { day: App.Features.Passive._expeToday(), msgIds: {}, legKeys: {} });
                            App.Features.Passive._expeUpdateBadge(App.Features.Passive._expeLoad());
                            render();
                        } else {
                            cl.dataset.confirm = '1'; cl.textContent = 'Na pewno? kliknij ponownie';
                            setTimeout(() => { if (cl) { cl.dataset.confirm = '0'; cl.textContent = '🗑 Wyczyść'; } }, 3000);
                        }
                    };
                    // [v54.756] Pasek dni — klik pojedynczy lub przeciąganie (multi-select). Listenery na
                    //   kontenerze (#ex-daybars), który ginie przy re-renderze → brak kumulacji.
                    let daybars = pop.querySelector('#ex-daybars');
                    if (daybars) {
                        let allBars = Array.from(daybars.querySelectorAll('.ex-day'));
                        let idxOf = (el) => el ? (parseInt(el.dataset.idx) || -1) : -1;
                        let dragging = false, startIdx = -1, lastIdx = -1;
                        const hi = (lo, h) => allBars.forEach(b => { let i = idxOf(b); let inR = i >= lo && i <= h; b.style.background = inR ? 'rgba(111,200,224,0.18)' : ''; let bar = b.querySelector('.ex-bar'); if (bar) bar.style.outline = inR ? '1px solid #6fc8e0' : ''; });
                        const commit = () => { let lo = Math.min(startIdx, lastIdx), h = Math.max(startIdx, lastIdx); if (lo < 1) return; let sel = allBars.filter(b => { let i = idxOf(b); return i >= lo && i <= h; }).map(b => b.dataset.day); pop.dataset.exseldays = sel.join(','); render(); };
                        const barAt = (x, y) => { let el = document.elementFromPoint(x, y); return el ? el.closest('.ex-day') : null; };
                        daybars.addEventListener('mousedown', (e) => { let b = e.target.closest('.ex-day'); if (!b) return; e.preventDefault(); dragging = true; startIdx = lastIdx = idxOf(b); hi(startIdx, startIdx); });
                        daybars.addEventListener('mousemove', (e) => { if (!dragging) return; let b = e.target.closest('.ex-day'); if (b) { lastIdx = idxOf(b); hi(Math.min(startIdx, lastIdx), Math.max(startIdx, lastIdx)); } });
                        daybars.addEventListener('mouseup', () => { if (dragging) { dragging = false; commit(); } });
                        daybars.addEventListener('mouseleave', () => { if (dragging) { dragging = false; commit(); } });
                        daybars.addEventListener('touchstart', (e) => { let t = e.touches[0]; let b = barAt(t.clientX, t.clientY); if (b) { e.preventDefault(); dragging = true; startIdx = lastIdx = idxOf(b); hi(startIdx, startIdx); } }, { passive: false });
                        daybars.addEventListener('touchmove', (e) => { if (!dragging) return; let t = e.touches[0]; let b = barAt(t.clientX, t.clientY); if (b) { e.preventDefault(); lastIdx = idxOf(b); hi(Math.min(startIdx, lastIdx), Math.max(startIdx, lastIdx)); } }, { passive: false });
                        daybars.addEventListener('touchend', () => { if (dragging) { dragging = false; commit(); } });
                    }
                    let dayClr = pop.querySelector('#ex-day-clear');
                    if (dayClr) dayClr.onclick = () => { pop.dataset.exseldays = ''; render(); };
                    let impBtn = pop.querySelector('#ex-import');
                    if (impBtn) impBtn.onclick = () => {
                        let inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
                        inp.onchange = () => {
                            let f = inp.files && inp.files[0]; if (!f) return;
                            let rd = new FileReader();
                            rd.onload = () => {
                                try {
                                    let data = JSON.parse(rd.result);
                                    let accs = App.Features.Passive._ogtAccounts(data);
                                    if (!accs.length) { alert('W pliku nie znaleziono ekspedycji (format OGame Tracker?).'); return; }
                                    // dopasuj konto po serwerze z hosta (sNNN-lang); inaczej największe
                                    let mh = (location.host || '').match(/s(\d+)-(\w+)/);
                                    let sid = mh ? parseInt(mh[1]) : null;
                                    let pick = (sid && accs.find(a => a.serverId === sid)) || accs.slice().sort((a, b) => b.n - a.n)[0];
                                    let dts = pick.exp.map(e => e.date || 0).filter(Boolean);
                                    let dmin = dts.length ? new Date(Math.min.apply(null, dts)).toLocaleDateString() : '?';
                                    let dmax = dts.length ? new Date(Math.max.apply(null, dts)).toLocaleDateString() : '?';
                                    let others = accs.length > 1 ? ('\n\n(Plik zawiera ' + accs.length + ' kont z ekspedycjami — wybrano dopasowane do serwera/największe.)') : '';
                                    if (!confirm('Import z OGame Tracker:\n\nKonto: ' + pick.name + '  @ Uni ' + pick.serverId + ' [' + pick.lang + ']\nEkspedycji: ' + pick.n + '  (' + dmin + ' → ' + dmax + ')\n\nScalić z bieżącą historią? (bez duplikatów; istniejące wpisy zostają)' + others)) return;
                                    let r = App.Features.Passive.importOgtExpeditions(pick.exp);
                                    if (r.error === 'quota') { alert('❌ Za mało miejsca w pamięci przeglądarki (localStorage ~5MB) na całą historię (' + pick.n + ' eksp.).\n\nNic nie zapisano. Wyczyść inne dane skryptu lub zaimportuj mniejszy zakres (mogę dodać import „ostatnie N miesięcy").'); return; }
                                    if (r.error) { alert('Błąd zapisu: ' + r.error); return; }
                                    if (App.Storage.getBool('ogc_expe_autoincome', false)) App.Features.Passive.applyExpeIncome(false);
                                    App.Logger.info('Import OGT: +' + r.added + ' ekspedycji (pominięto ' + r.skipped + '), razem ' + r.total + '.');
                                    pop.dataset.exseldays = '';
                                    alert('✓ Zaimportowano ' + r.added + ' ekspedycji\nPominięto (już obecne): ' + r.skipped + '\nŁącznie w historii: ' + r.total);
                                    render();
                                } catch (e) { alert('Błąd importu: ' + (e && e.message ? e.message : e)); }
                            };
                            rd.readAsText(f);
                        };
                        inp.click();
                    };
                    let sc = pop.querySelector('#ex-shippct');   // [55.027] % wartości znalezionej floty
                    if (sc) sc.onchange = () => { let v = Math.max(0, Math.min(100, parseFloat(String(sc.value).replace(',', '.')) || 0)); App.Storage.setRaw('ogc_expe_ship_pct', String(v));
                        if (App.Storage.getBool('ogc_expe_autoincome', false)) { try { App.Features.Passive.applyExpeIncome(false); } catch (_) { /* przelicz */ } } render(); };
                    // [v54.679] Delegacja: foldery miesięcy + dni; detale leniwe; stan zwinięcia zapamiętany.
                    let histEl = pop.querySelector('#ogc-expe-hist');
                    if (histEl) histEl.onclick = (ev) => {
                        let cpEl = ev.target.closest('.ex-copy');
                        if (cpEl) {
                            ev.stopPropagation();
                            let txt = _dayCopyText(cpEl.getAttribute('data-day'));
                            let done = () => { cpEl.textContent = '✅ Skopiowano'; setTimeout(() => { cpEl.textContent = '📋 Kopiuj'; }, 1200); };
                            try {
                                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => { _fallbackCopy(txt); done(); });
                                else { _fallbackCopy(txt); done(); }
                            } catch (e) { _fallbackCopy(txt); done(); }
                            return;
                        }
                        let mh = ev.target.closest('.ex-month-head');
                        if (mh) {
                            let mk = mh.getAttribute('data-month');
                            let body = histEl.querySelector('.ex-month-body[data-month="' + mk + '"]');
                            let car = mh.querySelector('.ex-mcaret');
                            if (!body) return;
                            let show = body.style.display === 'none';
                            if (show && body.getAttribute('data-built') === '0') { body.innerHTML = (_monthDays[mk] || []).map(_dayHead).join(''); body.setAttribute('data-built', '1'); }
                            body.style.display = show ? 'block' : 'none';
                            if (car) car.textContent = show ? '▼' : '▶';
                            _setOpen('m:' + mk, show);
                            return;
                        }
                        let dh = ev.target.closest('.ex-day-head');
                        if (dh) {
                            let dk = dh.getAttribute('data-day');
                            let det = histEl.querySelector('.ex-day-detail[data-day="' + dk + '"]');
                            let car = dh.querySelector('.ex-caret');
                            if (!det) return;
                            let show = det.style.display === 'none';
                            if (show && det.getAttribute('data-built') === '0') { det.innerHTML = _buildDetail(dk); det.setAttribute('data-built', '1'); }
                            det.style.display = show ? 'block' : 'none';
                            if (car) car.textContent = show ? '▼' : '▶';
                            _setOpen('d:' + dk, show);
                        }
                    };
                };

                // odśwież z DOM (gdy otwarte na stronie wiadomości) i pokaż wyśrodkowane
                let _opening = pop.style.display !== 'block';
                if (initTab) { _opening = true; pop.dataset.tab = initTab; }
                if (_opening) pop.dataset.win = '1';   // [v54.683] po otwarciu okno zawsze „Dziś"
                App.Features.Passive.tallyExpeditionMessages();
                render();
                if (_opening) {
                    let _pinned = true;   // [v54.881] położenie zawsze zapamiętane
                    let _px = App.Storage.getRaw('ogc_expe_pos_x'), _py = App.Storage.getRaw('ogc_expe_pos_y');
                    if (_pinned && _px && _py) { pop.style.transform = 'none'; pop.style.left = _px; pop.style.top = _py; }
                    else { pop.style.transform = 'translate(-50%, -50%)'; pop.style.left = '50%'; pop.style.top = '50%'; }
                }
                pop.style.display = _opening ? 'block' : 'none';
            }
            // [v54.857] Tryb „nowa zakładka”: otwieramy okno w osobnej karcie (na stronie #ogc-view=expe pokazujemy normalnie).
            App.UI.openExpePopup = function(initTab) {
                const TV = App.Features.TabView;
                if (TV && TV.isTabView()) { const tw = document.getElementById('ogc-tabview-wait'); if (tw) tw.remove(); const p = document.getElementById('ogc-expe-popup'); if (p && p.style.display === 'block' && !initTab) return; }
                else if (TV && TV.redirect('expe')) return;
                return openExpePopup(initTab);
            };

            // [v54.704] Osobne okno ANALIZA KONTA — rozwój punktów z migawek (⟳, na żądanie).
            function openAccountPopup() {
                let pop = document.getElementById('ogc-acct-popup');
                if (!pop) {
                    pop = document.createElement('div');
                    pop.id = 'ogc-acct-popup';
                    pop.style.cssText = 'position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.98); border:1px solid #0b1524; border-radius:10px; padding:14px; box-shadow:0 12px 44px rgba(0,0,0,0.92); width:min(560px, calc(100vw - 16px)); max-height:94vh; overflow:auto; box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px;';
                    document.body.appendChild(pop);
                }
                const fmt = (n) => App.Utils.fmtNumber(Math.round(n || 0));
                const full = (n) => App.Utils.formatPretty(Math.round(n || 0));
                const _hms = sec => { sec = Math.max(0, Math.round(sec)); let h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? (h + 'h ' + m + 'm') : (m + 'm'); };
                const _dLbl = ts => { let d = new Date(ts); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); };

                const render = () => {
                    let log = App.Storage.get('ogc_points_log', []);
                    if (!Array.isArray(log)) log = [];
                    log = log.slice().sort((a, b) => a.ts - b.ts);
                    let lastSnap = App.Storage.get('ogc_last_points_snapshot', 0);
                    let sinceTxt = lastSnap ? _hms((Date.now() - lastSnap) / 1000) + ' temu' : 'brak';

                    // tempo/dzień: ostatni interwał + średnia całość
                    const perDay = (a, b) => { let dd = (b.ts - a.ts) / 86400000; return dd > 0.02 ? (b.total - a.total) / dd : 0; };
                    let lastRate = log.length >= 2 ? perDay(log[log.length - 2], log[log.length - 1]) : 0;
                    let avgRate = log.length >= 2 ? perDay(log[0], log[log.length - 1]) : 0;
                    let cur = log.length ? log[log.length - 1] : null;
                    let prev = log.length >= 2 ? log[log.length - 2] : null;
                    const dCur = (k) => (cur && prev) ? (cur[k] - prev[k]) : 0;

                    // wykres total
                    const W = 320, H = 110, PADB = 16, PADT = 6;
                    let chart = '';
                    if (log.length >= 2) {
                        let xs = log.map(e => e.ts), ys = log.map(e => e.total);
                        let x0 = xs[0], x1 = xs[xs.length - 1]; let dx = (x1 - x0) || 1;
                        let yMin = Math.min(...ys), yMax = Math.max(...ys); let dy = (yMax - yMin) || 1;
                        const px = t => ((t - x0) / dx) * (W - 8) + 4;
                        const py = v => (H - PADB) - ((v - yMin) / dy) * (H - PADB - PADT);
                        let d = log.map((e, i) => (i ? 'L' : 'M') + px(e.ts).toFixed(1) + ' ' + py(e.total).toFixed(1)).join(' ');
                        let area = d + ' L' + px(x1).toFixed(1) + ' ' + (H - PADB) + ' L' + px(x0).toFixed(1) + ' ' + (H - PADB) + ' Z';
                        let dots = log.map(e => `<circle cx="${px(e.ts).toFixed(1)}" cy="${py(e.total).toFixed(1)}" r="2" fill="#5b9dff"/>`).join('');
                        let xlbl = `<text x="4" y="${H - 3}" fill="#5d7188" font-size="7">${_dLbl(x0)}</text><text x="${W - 4}" y="${H - 3}" fill="#5d7188" font-size="7" text-anchor="end">${_dLbl(x1)}</text>`;
                        let ylbl = `<text x="4" y="${(py(yMax) + 3).toFixed(1)}" fill="#5d7188" font-size="7">${fmt(yMax)}</text>`;
                        chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:#060c16;border:1px solid #060c16;border-radius:7px;">
                            <path d="${area}" fill="rgba(91,157,255,0.12)"/>
                            <path d="${d}" fill="none" stroke="#5b9dff" stroke-width="1.6" stroke-linejoin="round"/>
                            ${dots}${xlbl}${ylbl}
                        </svg>`;
                    } else {
                        chart = `<div style="padding:24px 12px;text-align:center;color:#5d7188;font-size:10px;background:#060c16;border:1px solid #060c16;border-radius:7px;">Potrzeba co najmniej 2 migawek z różnych dni, by narysować rozwój.<br>Kliknij „⟳ Migawka punktów" dziś i jutro.</div>`;
                    }

                    const stat = (lbl, val, dlt, col) => `<div style="flex:1;min-width:88px;background:#060c16;border:1px solid #0b1524;border-radius:7px;padding:8px 9px;">
                        <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">${lbl}</div>
                        <div style="color:${col || '#5b9dff'};font-family:monospace;font-size:14px;font-weight:800;margin-top:2px;">${val}</div>
                        ${dlt !== null ? `<div style="font-size:9px;font-family:monospace;color:${dlt > 0 ? '#63e0a1' : dlt < 0 ? '#ff6b7a' : '#5d7188'};">${dlt > 0 ? '+' : ''}${fmt(dlt)} <span style="color:#5d7188;">/migawka</span></div>` : ''}
                    </div>`;

                    // lista ostatnich migawek z Δ/dzień

                    // [v54.714] — dodatkowe metryki Analizy konta
                    const perDayK = (a, b, k) => { let dd = (b.ts - a.ts) / 86400000; return dd > 0.02 ? ((b[k] || 0) - (a[k] || 0)) / dd : 0; };
                    let rEco = log.length >= 2 ? perDayK(log[log.length - 2], log[log.length - 1], 'eco') : 0;
                    let rRes = log.length >= 2 ? perDayK(log[log.length - 2], log[log.length - 1], 'res') : 0;
                    let rMil = log.length >= 2 ? perDayK(log[log.length - 2], log[log.length - 1], 'mil') : 0;
                    // tempo 7-dniowe (do prognoz) — fallback: średnia całość
                    let pace7 = (() => {
                        if (log.length < 2) return avgRate;
                        let last = log[log.length - 1], target = last.ts - 7 * 86400000;
                        let base = log.find(e => e.ts >= target) || log[0];
                        let p = perDay(base, last); return p || avgRate;
                    })();
                    const rankDelta = (k) => (cur && prev && cur[k] && prev[k]) ? (prev[k] - cur[k]) : 0; // >0 = awans
                    // rekordowy dzień (max Δ total/dzień między migawkami)
                    let recDay = 0, recDk = null;
                    for (let i = 1; i < log.length; i++) { let r = perDay(log[i - 1], log[i]); if (r > recDay) { recDay = r; recDk = log[i].ts; } }
                    // udział kategorii
                    let sumCat = cur ? ((cur.eco || 0) + (cur.res || 0) + (cur.mil || 0)) : 0; if (!sumCat) sumCat = 1;
                    let shEco = cur ? (cur.eco || 0) / sumCat : 0, shRes = cur ? (cur.res || 0) / sumCat : 0, shMil = cur ? (cur.mil || 0) / sumCat : 0;
                    // prognoza: następny okrągły próg + własny cel
                    const nextMs = (v) => { if (v <= 0) return 1e6; let mag = Math.pow(10, Math.floor(Math.log10(v))); let step = mag / 4; return Math.ceil((v + 1) / step) * step; };
                    let goalPts = App.Storage.get('ogc_points_goal', 0) || 0;
                    let ms = cur ? nextMs(cur.total) : 0;
                    const etaD = (t) => (cur && pace7 > 0 && t > cur.total) ? (t - cur.total) / pace7 : null;
                    const _days = (d) => { if (d == null) return '—'; if (d < 1) return _hms(d * 86400); let dd = Math.floor(d), hh = Math.round((d - dd) * 24); return dd + ' dni' + (hh ? ' ' + hh + 'h' : ''); };
                    let msEta = etaD(ms), goalEta = (goalPts > 0 && cur) ? etaD(goalPts) : null;
                    // ile brakuje do progu / celu
                    let msGap = (cur && ms > cur.total) ? (ms - cur.total) : 0;
                    let goalGap = (cur && goalPts > 0 && goalPts > cur.total) ? (goalPts - cur.total) : 0;
                    // cel(e) z kolejki CELE → punkty: 1 pkt / 1000 surowca (m+c+d), pełny koszt lF→lT
                    let _goals = App.Storage.get('ogc_goals', []); if (!Array.isArray(_goals)) _goals = [];
                    if (App.Features.Amort) _goals = _goals.filter(g => !App.Features.Amort.goalDone(g));   // [v54.860] osiągnięte cele nie liczą się do „kolejnego”
                    const _goalPtsOf = (g) => g ? Math.floor(((g.m || 0) + (g.c || 0) + (g.d || 0)) / 1000) : 0;
                    let nextGoal = _goals.length ? _goals[0] : null;
                    let nextGoalPts = _goalPtsOf(nextGoal);
                    let queuePts = _goals.reduce((s, g) => s + _goalPtsOf(g), 0);
                    let newTotalAfter = cur ? cur.total + nextGoalPts : 0;
                    // wpływ na ranking — wynik gracza nad Tobą (z migawki)
                    let aboveSc = (cur && cur.aboveScore) || 0;
                    let toRankUp = (aboveSc > 0 && cur && aboveSc > cur.total) ? (aboveSc - cur.total) : 0;
                    let overtakes = (aboveSc > 0 && newTotalAfter >= aboveSc);
                    let stillShort = (aboveSc > 0 && newTotalAfter < aboveSc) ? (aboveSc - newTotalAfter) : 0;
                    // koszt prognozy: pkt → surowiec (1pkt=1000 sur.) → MSU (3:2:1) → paczki metalu (1 paczka = dzienna prod. metalu, 60k AM)
                    // [v54.814] FIX: liczyło WYŁĄCZNIE z ogc_empire_prod.m (tooltip Imperium) — ten sam błąd co w
                    //   panelu Cele przed v54.807: ten tooltip NIE uwzględnia bonusu z Crawlerów. Bierzemy teraz
                    //   większą z dwóch wartości (suma per-planeta z Crawlerami vs tooltip Imperium bez nich) —
                    //   identyczna logika jak przy głównym liczniku produkcji.
                    let _ppProd = App.Storage.get('ogc_empire_prod', null);
                    let _empSplitM = (App.Storage.get('ogc_empire_split', null) || {}).planets || {};
                    let dailyMetal = Math.max(_empSplitM.prodM || 0, (_ppProd && _ppProd.m > 0) ? _ppProd.m : 0) * 24;
                    const _msuForPts = (pts) => Math.round(Math.max(0, pts) * 1000 * 1.5);
                    const _packsMetal = (pts) => dailyMetal > 0 ? Math.ceil((Math.max(0, pts) * 1000) / dailyMetal) : 0;
                    const _costLine = (gapPts) => {
                        if (!cur || gapPts <= 0) return '';
                        let packs = _packsMetal(gapPts);
                        return `<div style="font-size:9px;color:#8298af;margin-top:2px;">do wydania ≈ <b style="color:#3fd8ea;font-family:monospace;">${fmt(_msuForPts(gapPts))} MSU</b> surowca ${packs > 0 ? `· ≈ <b style="color:#f2c14e;font-family:monospace;">${fmt(packs)}📦</b> metalu <span style="color:#5d7188;">(${fmt(packs * 60000)} AM)</span>` : `<span style="color:#5d7188;">(odśwież produkcję w Podglądzie Imperium → policzę paczki)</span>`}</div>`;
                    };

                    const rankCell = (lbl, pos, dl, col) => `<div style="flex:1;min-width:64px;text-align:center;background:#060c16;border:1px solid #0b1524;border-radius:7px;padding:6px 4px;">
                        <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;">${lbl}</div>
                        <div style="color:${col};font-family:monospace;font-size:13px;font-weight:800;margin-top:2px;">${pos > 0 ? '#' + pos : '—'}</div>
                        ${dl !== 0 ? `<div style="font-size:8px;font-family:monospace;color:${dl > 0 ? '#63e0a1' : '#ff6b7a'};">${dl > 0 ? '▲' : '▼'}${Math.abs(dl)}</div>` : `<div style="font-size:8px;color:#5d7188;">—</div>`}
                    </div>`;
                    let rankRow = (cur && cur.rTot) ? `<div style="margin-bottom:10px;">
                        <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px;">Pozycja w rankingu <span style="color:#0f1c2e;">(▲ awans / ▼ spadek vs poprzednia migawka)</span></div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            ${rankCell('Ogólny', cur.rTot, rankDelta('rTot'), '#5b9dff')}
                            ${rankCell('Gospodarka', cur.rEco, rankDelta('rEco'), '#5b9dff')}
                            ${rankCell('Badania', cur.rRes, rankDelta('rRes'), '#a97bff')}
                            ${rankCell('Militarne', cur.rMil, rankDelta('rMil'), '#ff9f5a')}
                        </div></div>` : (cur ? `<div style="margin-bottom:10px;color:#5d7188;font-size:9px;padding:7px 9px;background:#060c16;border:1px solid #0b1524;border-radius:7px;">Pozycja w rankingu pojawi się po następnej migawce (⟳).</div>` : '');

                    const paceCell = (lbl, v, col) => `<div style="flex:1;min-width:80px;background:#060c16;border:1px solid #0b1524;border-radius:7px;padding:6px 9px;display:flex;justify-content:space-between;align-items:center;"><span style="color:#5d7188;font-size:9px;">${lbl}</span><span style="color:${v > 0 ? col : '#5d7188'};font-family:monospace;font-size:10px;font-weight:700;">${v > 0 ? '+' : ''}${fmt(v)}/d</span></div>`;
                    let paceRow = (cur && log.length >= 2) ? `<div style="margin-bottom:10px;">
                        <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px;">Tempo per kategoria (ostatni interwał)</div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            ${paceCell('Gospodarka', rEco, '#5b9dff')}${paceCell('Badania', rRes, '#a97bff')}${paceCell('Militarne', rMil, '#ff9f5a')}
                        </div></div>` : '';

                    let foreBlock = cur ? `<div style="margin-bottom:10px;border-radius:8px;border:1px solid rgba(91,157,255,0.28);background:rgba(91,157,255,0.06);padding:9px 11px;">
                        <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
                            <span style="color:#8298af;font-weight:800;font-size:11px;">🔮 Prognoza</span>
                            <span style="margin-left:auto;color:#5d7188;font-size:8px;">tempo 7-dniowe: ${pace7 > 0 ? '+' + fmt(pace7) + '/d' : 'brak (zrób 2+ migawki)'}</span>
                        </div>
                        <div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                            <div style="display:flex;align-items:center;gap:8px;font-size:11px;">
                                <span style="color:#8298af;">Następny próg <b style="color:#5b9dff;">${full(ms)}</b> <span style="color:#5d7188;">· brakuje <b style="color:#f2c14e;">${fmt(msGap)}</b></span></span>
                                <span style="margin-left:auto;color:#63e0a1;font-family:monospace;font-weight:800;">${msEta != null ? 'za ~' + _days(msEta) : '—'}</span>
                            </div>
                            ${_costLine(msGap)}
                        </div>
                        <div style="padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.05);">
                            <div style="display:flex;align-items:center;gap:6px;font-size:11px;flex-wrap:wrap;">
                                <span style="color:#8298af;">Cel</span>
                                <input type="text" id="ogc-acct-goal" value="${goalPts ? full(goalPts) : ''}" placeholder="np. 5G / 5kkk / 5.000.000.000" style="width:150px;background:#0b1524;color:#5b9dff;border:1px solid #0b1524;border-radius:5px;padding:3px 6px;font-size:10px;font-family:monospace;">
                                <button id="ogc-acct-goal-save" style="cursor:pointer;background:#13233a;border:1px solid #5b9dff;color:#5b9dff;border-radius:5px;padding:3px 10px;font-size:9px;font-weight:700;">💾 Zapisz</button>
                                ${goalPts > 0 && goalGap > 0 ? `<span style="color:#5d7188;font-size:10px;">brakuje <b style="color:#f2c14e;">${fmt(goalGap)}</b></span>` : ''}
                                <span style="margin-left:auto;color:#f2c14e;font-family:monospace;font-weight:800;">${goalPts > 0 ? (goalEta != null ? 'za ~' + _days(goalEta) : (cur.total >= goalPts ? '✓ osiągnięty' : '—')) : ''}</span>
                            </div>
                            ${goalPts > 0 ? _costLine(goalGap) : ''}
                        </div>
                        <div style="padding-top:7px;">
                            <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:4px;">🎯 Cel z kolejki CELE</div>
                            ${nextGoal ? `
                            <div style="display:flex;align-items:center;gap:8px;font-size:11px;">
                                <span style="color:#dce9f6;">${nextGoal.name || 'cel'}${(nextGoal.lT && nextGoal.lF && nextGoal.lT > nextGoal.lF) ? ` <span style="color:#5d7188;">(${nextGoal.lF}→${nextGoal.lT})</span>` : ''}</span>
                                <span style="margin-left:auto;color:#3fd8ea;font-family:monospace;font-weight:800;">+${fmt(nextGoalPts)} pkt</span>
                            </div>
                            <div style="font-size:10px;color:#8298af;margin-top:2px;">po wykonaniu suma ≈ <b style="color:#5b9dff;font-family:monospace;">${full(newTotalAfter)}</b>${_goals.length > 1 ? ` · cała kolejka (${_goals.length}): <b style="color:#3fd8ea;font-family:monospace;">+${fmt(queuePts)} pkt</b>` : ''}</div>
                            <div style="margin-top:5px;font-size:10px;line-height:1.5;padding:5px 8px;border-radius:6px;background:#060c16;border:1px solid #0b1524;">
                                ${aboveSc > 0
                                    ? `📈 Do awansu o 1 miejsce brakuje <b style="color:#f2c14e;font-family:monospace;">${fmt(toRankUp)}</b> pkt. ${overtakes ? '<span style="color:#3fd8ea;font-weight:700;">✓ ten cel wystarcza na awans</span> (#' + (cur.rTot || '?') + ' → #' + Math.max(1, (cur.rTot || 1) - 1) + ')' : 'Po tym celu wciąż brakuje <b style="color:#ff9f5a;font-family:monospace;">' + fmt(stillShort) + '</b> pkt do awansu.'}`
                                    : `📈 Wpływ na ranking policzę, gdy migawka pozna wynik gracza nad Tobą (zrób ⟳).`}
                            </div>` : `<div style="font-size:10px;color:#5d7188;">Brak celów w kolejce — dodaj cel w sekcji <b>CELE</b>, a policzę punkty i wpływ na ranking.</div>`}
                        </div>
                    </div>` : '';

                    let shareBlock = cur ? `<div style="margin-bottom:10px;border-radius:8px;border:1px solid #060c16;background:#060c16;padding:9px 11px;">
                        <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
                            <span style="color:#8298af;font-weight:800;font-size:11px;">📐 Udział kategorii</span>
                            <span style="margin-left:auto;color:#5d7188;font-size:8px;">rekord dnia: <b style="color:#5b9dff;">+${fmt(recDay)}/d</b>${recDk ? ' (' + _dLbl(recDk) + ')' : ''}</span>
                        </div>
                        <div style="display:flex;height:14px;border-radius:5px;overflow:hidden;border:1px solid #0b1524;">
                            <span style="width:${(shEco * 100).toFixed(1)}%;background:#5b9dff;"></span>
                            <span style="width:${(shRes * 100).toFixed(1)}%;background:#a97bff;"></span>
                            <span style="width:${(shMil * 100).toFixed(1)}%;background:#ff9f5a;"></span>
                        </div>
                        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:6px;font-size:9px;">
                            <span style="color:#5b9dff;">▮ Gospodarka ${Math.round(shEco * 100)}%</span>
                            <span style="color:#a97bff;">▮ Badania ${Math.round(shRes * 100)}%</span>
                            <span style="color:#ff9f5a;">▮ Militarne ${Math.round(shMil * 100)}%</span>
                        </div>
                    </div>` : '';

                    // [v54.715] Formy życia — budynki (highscore type 9) i badania (type 10)
                    let lfBdlt = dCur('lfB'), lfRdlt = dCur('lfR');
                    let lfBpd = log.length >= 2 ? perDayK(log[log.length - 2], log[log.length - 1], 'lfB') : 0;
                    let lfRpd = log.length >= 2 ? perDayK(log[log.length - 2], log[log.length - 1], 'lfR') : 0;
                    const lfCell = (lbl, pts, dl, rank, rdl, pd, col) => `<div style="flex:1;min-width:130px;background:#060c16;border:1px solid #0b1524;border-radius:7px;padding:8px 9px;">
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">${lbl}</span>
                            ${rank > 0 ? `<span style="margin-left:auto;color:#8298af;font-family:monospace;font-size:9px;">#${rank}${rdl !== 0 ? ` <span style="color:${rdl > 0 ? '#63e0a1' : '#ff6b7a'};">${rdl > 0 ? '▲' : '▼'}${Math.abs(rdl)}</span>` : ''}</span>` : ''}
                        </div>
                        <div style="color:${col};font-family:monospace;font-size:14px;font-weight:800;margin-top:2px;">${full(pts)}</div>
                        <div style="display:flex;gap:8px;font-size:9px;font-family:monospace;margin-top:1px;">
                            <span style="color:${dl > 0 ? '#63e0a1' : dl < 0 ? '#ff6b7a' : '#5d7188'};">${dl > 0 ? '+' : ''}${fmt(dl)}<span style="color:#5d7188;">/migawka</span></span>
                            ${pd ? `<span style="color:#5d7188;margin-left:auto;">${pd > 0 ? '+' : ''}${fmt(pd)}/d</span>` : ''}
                        </div>
                    </div>`;
                    let lfBlock = (cur && (cur.lfB || cur.lfR)) ? `<div style="margin-bottom:10px;">
                        <div style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;margin-bottom:5px;">🧬 Formy życia <span style="color:#0f1c2e;">(punkty · #ranking · tempo)</span></div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            ${lfCell('Budynki FŻ', cur.lfB || 0, lfBdlt, cur.rLfB || 0, rankDelta('rLfB'), lfBpd, '#3fd8ea')}
                            ${lfCell('Badania FŻ', cur.lfR || 0, lfRdlt, cur.rLfR || 0, rankDelta('rLfR'), lfRpd, '#f2c14e')}
                        </div></div>` : (cur ? `<div style="margin-bottom:10px;color:#5d7188;font-size:9px;padding:7px 9px;background:#060c16;border:1px solid #0b1524;border-radius:7px;">🧬 Formy życia: punkty pojawią się po następnej migawce (⟳).</div>` : '');

                    pop.innerHTML = `
                        <div id="ogc-acct-header" style="cursor:move; padding-bottom:11px; margin-bottom:11px; border-bottom:1px solid #060c16;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <div style="display:flex; align-items:center; gap:9px;">
                                    <div style="width:30px; height:30px; border-radius:7px; background:linear-gradient(135deg,#13233a,#0b1524); border:1px solid #13233a; display:flex; align-items:center; justify-content:center; font-size:15px;">📊</div>
                                    <div>
                                        <div style="font-size:13px; font-weight:700; color:#5b9dff; letter-spacing:-0.3px;">Analiza konta</div>
                                        <div style="color:#5d7188; font-size:9px; margin-top:2px;">Rozwój punktów z migawek (automatycznie)</div>
                                    </div>
                                </div>
                                <span id="ogc-acct-close" style="cursor:pointer; color:#5d7188; font-size:16px; line-height:1; padding:2px 6px; border-radius:5px; border:1px solid #0b1524;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                            </div>
                        </div>

                        ${rankRow}

                        <div style="display:flex; align-items:center; gap:9px; flex-wrap:wrap; margin-bottom:10px;">
                            <span id="ogc-acct-status" style="color:#3fd8ea; font-size:10px; font-weight:700;">📸 Migawka automatyczna</span>
                            <span style="color:#5d7188; font-size:9px;">ostatnia: ${sinceTxt}</span>
                            <span style="margin-left:auto; color:#5d7188; font-size:8px; max-width:230px; line-height:1.35;">Migawka punktów robi się sama przy otwarciu (throttle ~1h, highscore i tak odświeża się co godz.). Bez pobierania w tle.</span>
                        </div>

                        ${cur ? `
                        <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:9px;">
                            ${stat('Punkty (suma)', full(cur.total), dCur('total'), '#5b9dff')}
                            <div style="flex:1;min-width:120px;background:linear-gradient(135deg,rgba(99,224,161,0.12),rgba(99,224,161,0.03));border:1px solid rgba(99,224,161,0.3);border-radius:7px;padding:8px 9px;">
                                <div style="color:#63e0a1;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Tempo (ostatnio)</div>
                                <div style="color:#3fd8ea;font-family:monospace;font-size:16px;font-weight:800;margin-top:2px;">${lastRate > 0 ? '+' : ''}${fmt(lastRate)}<span style="color:#63e0a1;font-size:9px;"> pkt/dzień</span></div>
                                <div style="color:#63e0a1;font-size:8px;">śr. całość: ${avgRate > 0 ? '+' : ''}${fmt(avgRate)}/d</div>
                            </div>
                        </div>
                        <div style="display:flex; gap:7px; flex-wrap:wrap; margin-bottom:10px;">
                            ${stat('Gospodarka', full(cur.eco), dCur('eco'), '#5b9dff')}
                            ${stat('Badania', full(cur.res), dCur('res'), '#a97bff')}
                            ${stat('Militarne', full(cur.mil), dCur('mil'), '#ff9f5a')}
                        </div>` : `<div style="padding:18px 12px;text-align:center;color:#5d7188;font-size:11px;margin-bottom:10px;">Brak migawek. Kliknij „⟳ Migawka punktów", aby zacząć śledzić rozwój konta.</div>`}

                        ${lfBlock}
                        ${paceRow}
                        ${foreBlock}
                        ${shareBlock}
                        ${App.PointsSplit ? App.PointsSplit.html(cur) : ''}

                        <div style="margin-bottom:10px;">
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
                                <span style="color:#5d7188;font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;flex:1;">Rozwój punktów</span>
                                ${log.length ? `<span id="ogc-acct-reset" style="cursor:pointer;color:#ff6b7a;font-size:8px;border:1px solid #13233a;border-radius:4px;padding:1px 6px;" title="Wyczyść historię migawek">🗑 wyczyść</span>` : ''}
                            </div>
                            ${chart}
                        </div>
                    `;

                    pop.querySelector('#ogc-acct-close').onclick = () => { pop.style.display = 'none'; };
                    if (App.PointsSplit) App.PointsSplit.bind(pop, render);
                    App.UI.makeDraggable(pop, pop.querySelector('#ogc-acct-header'), { ignore: '#ogc-acct-close', persistX: 'ogc_acct_pos_x', persistY: 'ogc_acct_pos_y' });
                    let rst = pop.querySelector('#ogc-acct-reset');
                    if (rst) rst.onclick = () => {
                        if (rst.dataset.c === '1') { App.Storage.set('ogc_points_log', []); render(); }
                        else { rst.dataset.c = '1'; rst.textContent = 'na pewno?'; setTimeout(() => { if (rst) { rst.dataset.c = '0'; rst.textContent = '🗑 wyczyść'; } }, 2500); }
                    };
                    let goalIn = pop.querySelector('#ogc-acct-goal');
                    let goalSave = pop.querySelector('#ogc-acct-goal-save');
                    const _saveGoal = () => { if (!goalIn) return; App.Storage.set('ogc_points_goal', Math.max(0, App.Utils.parseInput(goalIn.value) || 0)); render(); };
                    if (goalSave) goalSave.onclick = _saveGoal;
                    if (goalIn) goalIn.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); _saveGoal(); } };
                };

                let opening = pop.style.display !== 'block';
                render();
                if (opening) {
                    pop.style.transform = 'translate(-50%, -50%)'; pop.style.left = '50%'; pop.style.top = '50%';
                    pop.style.display = 'block';
                    // Auto-migawka przy otwarciu (akcja usera = otwarcie okna). Throttle 55 min — highscore odświeża się co godz.
                    let _lastSnapTs = App.Storage.get('ogc_last_points_snapshot', 0);
                    if (Date.now() - _lastSnapTs > 55 * 60000 && !App.Features.Passive._pointsFetching) {
                        let sb = pop.querySelector('#ogc-acct-status');
                        if (sb) sb.textContent = '⟳ Odświeżam migawkę…';
                        App.Features.Passive.snapshotPoints().then(() => { render(); });
                    }
                } else pop.style.display = 'none';
            }
            App.UI.openAccountPopup = openAccountPopup;

            // [v54.731] Podgląd i edycja pamięci skryptu (diagnostyka FŻ).
            function openDataPopup() {
                let pop = App.State.ui.dataPopup;
                if (!pop) {
                    pop = document.createElement('div');
                    pop.id = 'ogc-data-popup';
                    pop.style.cssText = 'position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.97); border:1px solid #0f1c2e; border-radius:10px; padding:14px; box-shadow:0 12px 44px rgba(0,0,0,0.9); width:min(560px, calc(100vw - 16px)); max-height:90vh; overflow:auto; box-sizing:border-box; color:#5b9dff; font-family:Verdana; font-size:11px;';
                    document.body.appendChild(pop);
                    App.State.ui.dataPopup = pop;
                }
                const STORES = [
                    { k: 'ogc_research_levels', t: 'Badania/budynki konta (klucze lf_… = Formy Życia)', def: {} },
                    { k: 'ogc_lf_research', t: 'Aktywne badania FŻ — snapshot z listy Badań FŻ', def: {} },
                    { k: 'ogc_lf_buildings', t: 'Budynki FŻ (activeLF, buildings=MAX, byPlanet=per planeta)', def: { activeLF: 0, buildings: {}, byPlanet: {} } },
                    { k: 'ogc_planet_resources', t: 'Planety (surowce, produkcja, bld, lfb)', def: {} }
                ];
                const render = () => {
                    let pr = App.Storage.get('ogc_planet_resources', {});
                    let plKeys = Object.keys(pr).filter(k => !/m$/.test(k));
                    let withBld = plKeys.filter(k => pr[k].bld && Object.keys(pr[k].bld).length).length;
                    let rl = App.Storage.get('ogc_research_levels', {});
                    let lfInRl = Object.keys(rl).filter(k => k.indexOf('lf_') === 0).length;
                    let lfres = App.Storage.get('ogc_lf_research', {});
                    let lfb = App.Storage.get('ogc_lf_buildings', { buildings: {}, byPlanet: {} });
                    let bp = lfb.byPlanet ? Object.keys(lfb.byPlanet).length : 0;
                    const col = (n) => n ? '#3fd8ea' : '#ff6b7a';
                    let summary = `Planety: <b>${plKeys.length}</b> · z poziomami budynków: <b style="color:${col(withBld)}">${withBld}</b> · badania FŻ w koncie (lf_): <b style="color:${col(lfInRl)}">${lfInRl}</b> · snapshot badań FŻ: <b style="color:${col(Object.keys(lfres).length)}">${Object.keys(lfres).length}</b> · budynki FŻ per-planeta: <b style="color:${col(bp)}">${bp}</b>`;
                    let sections = STORES.map((s, i) => {
                        let json = JSON.stringify(App.Storage.get(s.k, s.def), null, 1);
                        return `<div style="margin-bottom:12px;">
                                <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span style="color:#5b9dff;font-size:10px;font-weight:700;flex:1;">${s.t}</span><span style="color:#5d7188;font-family:monospace;font-size:8px;">${s.k}</span></div>
                                <textarea id="ogc-data-ta-${i}" spellcheck="false" style="width:100%;height:120px;box-sizing:border-box;background:#060c16;color:#cbdcf0;border:1px solid #0b1524;border-radius:6px;padding:7px;font-family:monospace;font-size:10px;resize:vertical;">${json.replace(/</g, '&lt;')}</textarea>
                                <div style="display:flex;gap:6px;margin-top:4px;align-items:center;"><button class="ogc-data-save" data-i="${i}" data-k="${s.k}" style="cursor:pointer;background:rgba(63,216,234,0.12);border:1px solid rgba(63,216,234,0.4);color:#3fd8ea;border-radius:5px;padding:4px 10px;font-size:10px;font-weight:700;">💾 Zapisz</button><span class="ogc-data-msg" data-i="${i}" style="font-size:9px;color:#5d7188;"></span></div>
                            </div>`;
                    }).join('');
                    pop.innerHTML = `
                        <div id="ogc-data-header" style="cursor:move;display:flex;align-items:center;gap:9px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid #060c16;">
                            <span style="font-size:15px;">🗄️</span>
                            <div style="flex:1;"><div style="font-size:13px;font-weight:700;color:#5b9dff;">Pamięć skryptu</div><div style="color:#5d7188;font-size:9px;margin-top:2px;">Podgląd i edycja zapisanych danych</div></div>
                            <span id="ogc-data-reload" title="Przeładuj z pamięci" style="cursor:pointer;color:#5d7188;font-size:13px;padding:3px 7px;border:1px solid #0b1524;border-radius:5px;">↻</span>
                            <span id="ogc-data-close" style="cursor:pointer;color:#5d7188;font-size:16px;padding:2px 6px;border:1px solid #0b1524;border-radius:5px;">&times;</span>
                        </div>
                        <div style="background:#060c16;border:1px solid #0b1524;border-radius:7px;padding:8px;margin-bottom:12px;font-size:9px;line-height:1.7;">${summary}</div>
                        ${sections}
                        <div style="color:#5d7188;font-size:8px;line-height:1.5;margin-top:4px;">Edytuj JSON i kliknij Zapisz (zły JSON nie zostanie zapisany). Badania FŻ w „ogc_research_levels" mają prefiks <b>lf_</b> (np. lf_11202=18).</div>
                    `;
                    pop.querySelector('#ogc-data-close').onclick = () => { pop.style.display = 'none'; };
                    pop.querySelector('#ogc-data-reload').onclick = () => render();
                    App.UI.makeDraggable(pop, pop.querySelector('#ogc-data-header'), { ignore: '#ogc-data-close,#ogc-data-reload' });
                    pop.querySelectorAll('.ogc-data-save').forEach(btn => btn.onclick = () => {
                        let i = btn.getAttribute('data-i'), k = btn.getAttribute('data-k');
                        let ta = pop.querySelector('#ogc-data-ta-' + i), msg = pop.querySelector('.ogc-data-msg[data-i="' + i + '"]');
                        try { let parsed = JSON.parse(ta.value); App.Storage.set(k, parsed); if (msg) { msg.textContent = '✓ zapisano'; msg.style.color = '#3fd8ea'; } }
                        catch (e) { if (msg) { msg.textContent = '✗ błędny JSON: ' + e.message; msg.style.color = '#ff6b7a'; } }
                    });
                };
                let opening = pop.style.display !== 'block';
                render();
                if (opening) { pop.style.transform = 'translate(-50%,-50%)'; pop.style.left = '50%'; pop.style.top = '50%'; pop.style.display = 'block'; }
                else pop.style.display = 'none';
            }
            App.UI.openDataPopup = openDataPopup;


            function openScrapPopup() {
                let pop = document.getElementById('ogc-scrap-popup');
                if (!pop) {
                    pop = document.createElement('div');
                    pop.id = 'ogc-scrap-popup';
                    pop.style.cssText = 'position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.98); border:1px solid #0b1524; border-radius:10px; padding:14px; box-shadow:0 12px 44px rgba(0,0,0,0.92); width:min(440px, calc(100vw - 16px)); height:min(560px, 92vh); max-height:95vh; min-width:300px; min-height:240px; display:flex; flex-direction:column; overflow:hidden; resize:both; box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px;';
                    document.body.appendChild(pop);
                }
                const SHIP_IDS = ['202', '203', '204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '208', '209', '210'];
                let cfg = App.Storage.get('ogc_scrap', { enabled: false, rate: 0.81, exclude: {}, counts: {} });
                if (!cfg.exclude) cfg.exclude = {};
                if (!cfg.counts) cfg.counts = {};
                let fleet = App.Storage.get('ogc_fleet', { ships: {}, ts: 0 });
                let ships = App.Features.Passive.fleetTotalShips();   // [v54.675] stacjonarna + w locie
                const save = () => App.Storage.set('ogc_scrap', cfg);
                const fmt = (n) => App.Utils.formatPretty(n);

                const bind = () => {
                    pop.querySelector('#ogc-scrap-close').onclick = () => { pop.style.display = 'none'; };
                    App.UI.makeDraggable(pop, pop.querySelector('#ogc-scrap-header'), { ignore: '#ogc-scrap-close' });
                    pop.querySelector('#sc-enabled').onchange = (e) => { cfg.enabled = e.target.checked; save(); App.UI.renderStats(); };
                    pop.querySelector('#sc-rate').onchange = (e) => { let v = parseInt(e.target.value) || 81; v = Math.max(1, Math.min(100, v)); cfg.rate = v / 100; save(); render(); App.UI.renderStats(); };
                    let refr = pop.querySelector('#sc-refresh');
                    if (refr) refr.onclick = () => { refr.innerText = '⟳ Pobieram…'; let p = App.Features.Passive.fetchEmpireResources(true); if (p && p.then) p.then(() => { fleet = App.Storage.get('ogc_fleet', { ships: {}, ts: 0 }); ships = App.Features.Passive.fleetTotalShips(); render(); App.UI.renderStats(); }); else { render(); } };
                    pop.querySelectorAll('.sc-inc').forEach(c => c.onchange = (e) => { let id = e.target.dataset.id; if (e.target.checked) delete cfg.exclude[id]; else cfg.exclude[id] = true; save(); render(); App.UI.renderStats(); });
                    pop.querySelectorAll('.sc-cnt').forEach(i => i.onchange = (e) => { let id = e.target.dataset.id; let v = parseInt(e.target.value); if (isNaN(v) || v < 0) delete cfg.counts[id]; else cfg.counts[id] = v; save(); render(); App.UI.renderStats(); });
                    let clr = pop.querySelector('#sc-clear'); if (clr) clr.onclick = () => { cfg.counts = {}; save(); render(); App.UI.renderStats(); };
                };

                const render = () => {
                    let rows = '', tM = 0, tC = 0, tD = 0;
                    SHIP_IDS.forEach(sid => {
                        let cost = App.Config.costs[sid]; if (!cost) return;
                        let auto = ships[sid] || 0;
                        let n = (cfg.counts[sid] != null) ? cfg.counts[sid] : auto;
                        let inc = !cfg.exclude[sid];
                        if (inc && n > 0) { tM += (cost.bM || 0) * n; tC += (cost.bC || 0) * n; tD += (cost.bD || 0) * n; }
                        if (auto <= 0 && cfg.counts[sid] == null) return;
                        rows += `<div style="display:flex; align-items:center; gap:6px; margin-bottom:3px;">
                            <input type="checkbox" class="sc-inc" data-id="${sid}" ${inc ? 'checked' : ''} style="cursor:pointer;">
                            <span style="flex:1; color:${inc ? '#dce9f6' : '#5d7188'};">${cost.name}</span>
                            <input type="number" class="sc-cnt" data-id="${sid}" min="0" value="${n}" style="width:64px; background:#0b1524; color:#fff; border:1px solid #0b1524; text-align:right; border-radius:5px; padding:3px 5px;">
                        </div>`;
                    });
                    let rate = (typeof cfg.rate === 'number' && cfg.rate > 0) ? cfg.rate : 0.81;
                    let gM = Math.floor(tM * rate), gC = Math.floor(tC * rate), gD = Math.floor(tD * rate);
                    let msu = gM + gC * 1.5 + gD * 3;
                    pop.innerHTML = `
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:11px; border-bottom:1px solid #060c16; padding-bottom:11px; cursor:move;" id="ogc-scrap-header">
                            <div style="display:flex; align-items:center; gap:9px;">
                                <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #3fd8ea;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🛠️</div>
                                <span style="font-weight:700; color:#3fd8ea; font-size:13px; letter-spacing:-0.2px;">Flota jako złom <span style="color:#3fd8ea; font-weight:400;">→ do celu</span></span>
                            </div>
                            <span id="ogc-scrap-close" style="cursor:pointer; color:#5d7188; font-size:16px; line-height:1; padding:2px 5px; border-radius:4px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px; flex-wrap:wrap;">
                            <label style="display:flex; align-items:center; gap:5px; cursor:pointer;"><input type="checkbox" id="sc-enabled" ${cfg.enabled ? 'checked' : ''} style="cursor:pointer;"> <span style="color:#dce9f6;">Wlicz złom do celu</span></label>
                            <span style="flex:1;"></span>
                            <span style="color:#cbdcf0;">% odzysku:</span>
                            <input type="number" id="sc-rate" min="1" max="100" value="${Math.round(rate * 100)}" style="width:56px; background:#0b1524; color:#3fd8ea; border:1px solid #0b1524; text-align:right; border-radius:5px; padding:3px 5px;">
                        </div>
                        <div style="display:flex; gap:6px; margin-bottom:8px; align-items:center;">
                            <button id="sc-refresh" class="ogc-set-btn" style="flex:0 0 auto; border-color:rgba(99,224,161,0.4); color:#63e0a1;">⟳ Odśwież flotę z gry</button>
                            <span style="color:#5d7188; font-size:9px;">${fleet.ts ? ('stacj.: ' + new Date(fleet.ts).toLocaleString() + ' · loty: na żywo') : 'stacj.: brak — kliknij ⟳ · loty: na żywo'}</span>
                        </div>
                        <div style="flex:1 1 auto; min-height:0; overflow:auto; border-top:1px solid #0b1524; border-bottom:1px solid #0b1524; padding:6px 0; margin-bottom:8px;">
                            ${rows || '<div style="color:#8298af; text-align:center; padding:8px;">Brak floty w danych. Kliknij „⟳ Odśwież flotę z gry".</div>'}
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span id="sc-clear" style="color:#8298af; cursor:pointer; text-decoration:underline; font-size:9px;">Wyczyść nadpisania</span>
                            <span style="color:#dce9f6;">Złom: <b style="color:#8298af;">${fmt(gM)}</b> · <b style="color:#5b9dff;">${fmt(gC)}</b> · <b style="color:#63e0a1;">${fmt(gD)}</b> <span style="color:#3fd8ea;">(${Math.round(rate * 100)}%, ≈ ${fmt(Math.floor(msu))} MSU)</span></span>
                        </div>`;
                    bind();
                };

                render();
                pop.style.display = 'block';
                // [v54.700] Wyśrodkuj i przytnij do ekranu, by okno zawsze się mieściło (skalowanie).
                let _w = pop.offsetWidth, _h = pop.offsetHeight;
                pop.style.left = Math.max(8, Math.round((window.innerWidth - _w) / 2)) + 'px';
                pop.style.top  = Math.max(8, Math.round((window.innerHeight - _h) / 2)) + 'px';
            }
            App.UI.openScrapPopup = openScrapPopup;

            settingsPopup.addEventListener('click', (e) => {
                if (e.target.id === 'ogc-settings-close') { settingsPopup.style.display = 'none'; return; }
                if (e.target.id === 'ogc-set-scrap') { openScrapPopup(); return; }
                if (e.target.id === 'ogc-set-data') { App.UI.openDataPopup(); return; }
                if (e.target.id === 'ogc-set-diag') { App.Features.Diagnostics.export(); return; }
                if (e.target.id === 'ogc-set-diag-probe') { App.Features.Diagnostics.probe(e.target); return; }
                if (e.target.id === 'ogc-set-diag-clear') { if (confirm('Usunąć zapisane nagranie diagnostyczne (zrzuty stron, oś czasu, zapytania)?')) App.Features.Diagnostics.clear(); return; }
                if (e.target.id === 'ogc-set-export') { ogcExportConfig(); return; }
                if (e.target.id === 'ogc-set-import') { let inp = document.getElementById('ogc-import-file'); if (inp) inp.click(); return; }
                if (e.target.id === 'ogc-set-clear') {
                    App.Storage.set('ogc_planet_resources', {}); App.Features.Passive.rebuildEmpireTotals(); App.UI.renderStats();
                    let orig = e.target.innerText; e.target.innerText = App.I18N.t('sCleared'); e.target.style.color = '#63e0a1';
                    setTimeout(() => { e.target.innerText = orig; e.target.style.color = '#ff6b7a'; }, 1500);
                }
                if (e.target.id === 'ogc-btn-update' && e.target.innerText === 'Sprawdź aktualizacje') { App.Network.checkUpdate(true, e.target); }
                if (e.target.id === 'ogc-btn-changelog') { window.open('https://forum.origin.ogame.gameforge.com/forum/thread/490-ogame-live-event-monitor-pro/#post1244', '_blank', 'noopener'); }
                if (e.target.id === 'ogc-set-hard-reset') {
                    if (confirm('⚠️ UWAGA! To bezpowrotnie usunie absolutnie WSZYSTKIE dane skryptu:\n\n- Zapisane cele budowy\n- Twoje osobiste ustawienia\n- Cache surowców i flot\n- Zapisane pozycje i wymiary okien na ekranie\n\nCzy na pewno chcesz przywrócić skrypt do ustawień fabrycznych?')) {
                        let keys = [];
                        for (let i = 0; i < localStorage.length; i++) { let k = localStorage.key(i); if (k && (k.startsWith('ogc_') || k.startsWith('ogame_'))) keys.push(k); }
                        keys.forEach(k => localStorage.removeItem(k));
                        alert('Skrypt został zresetowany do ustawień fabrycznych. Strona zostanie teraz odświeżona.');
                        window.location.reload();
                    }
                }
            });

            const _settingsCheckboxMap = [
                { id: 'ogc-set-hide-fleet',       key: 'ogc_hide_fleet',        onToggle: () => { App.UI.applyFleetVisibility(); App.UI.syncFleetToolbarBtn(); App.Core.engine(true); } },
                { id: 'ogc-set-show-fleet-info',  key: 'ogc_show_fleet_info',   onToggle: () => App.Core.engine(true) },
                { id: 'ogc-set-dev-api',          key: 'ogc_dev_api',           onToggle: () => { if (App.DevApi) App.DevApi.apply(); } },   // [v55.000] tryb diagnostyczny
                { id: 'ogc-set-dash',             key: 'ogc_dash',              onToggle: () => { if (App.Dash) App.Dash.render(); } },   // [v54.989] pulpit
                { id: 'ogc-set-tb-groups',        key: 'ogc_tb_groups',         onToggle: () => { if (App.TbGroups) App.TbGroups.apply(); } },   // [v54.987] belka w grupach
                { id: 'ogc-set-planet-mt',        key: 'ogc_pl_store',          onToggle: () => { if (App.PlanetList) App.PlanetList.decorate(); } },   // [v54.943] paski magazynów na liście OGL / gry
                { id: 'ogc-set-hide-forum-events', key: 'ogc_hide_forum_events', onToggle: () => App.UI.updateEventBadge() },
                { id: 'ogc-set-hide-news',         key: 'ogc_hide_news',         onToggle: () => App.UI.updateEventBadge() },
                { id: 'ogc-set-auto-queue',        key: 'ogc_auto_queue',        onToggle: () => App.Core.engine(true) },
                { id: 'ogc-set-dt-manual',         key: 'ogc_dt_cap_manual',     onToggle: () => {
                    let manual = App.Storage.getBool('ogc_dt_cap_manual', false);
                    let row = document.getElementById('ogc-dt-cap-row');
                    if (row) row.style.display = manual ? 'flex' : 'none';
                    if (manual) {
                        // tryb ręczny: traktuj bieżącą wartość jako ustawioną (ukryj migającą podpowiedź)
                        localStorage.setItem('ogc_dt_cap_set', '1');
                        localStorage.removeItem('ogc_dt_cap_auto');
                    }
                    if (App.UI && typeof App.UI.renderStats === 'function') App.UI.renderStats();
                    App.Checklist.updateButton();
                } },
                { id: 'ogc-set-hide-clock',       key: 'ogc_hide_clock',         onToggle: () => { let span = document.getElementById('ogc-server-time'); if (span) span.style.display = App.Storage.getBool('ogc_hide_clock', false) ? 'none' : 'inline'; } },
                { id: 'ogc-set-autofade',         key: 'ogc_auto_opacity',       onToggle: () => { let panel = document.getElementById('ogc-panel'); if (panel && App.Storage.getBool('ogc_auto_opacity', true) === false) panel.style.opacity = '1'; } },
                { id: 'ogc-set-hide-prod',        key: 'ogc_hide_prod',          onToggle: () => App.UI.renderStats() },
                { id: 'ogc-set-hide-lf',          key: 'ogc_hide_lf',            onToggle: () => App.Core.engine(true) },
                { id: 'ogc-set-hide-lf-tooltips', key: 'ogc_hide_lf_tooltips',   onToggle: () => App.Core.engine(true) },
                { id: 'ogc-set-diag-rec',         key: 'ogc_diag_rec',           onToggle: () => App.Features.Diagnostics.onToggle() }
            ];
            _settingsCheckboxMap.forEach(({ id, key, onToggle }) => { let el = document.getElementById(id); if (!el) return; el.addEventListener('change', () => { App.Storage.setRaw(key, el.checked); if (onToggle) onToggle(); }); });

            const coloData = [
                {p:1, f:{base:'96 - 172', sci:'106 - 190', exp:'116 - 208', both:'127 - 227'}, t:'220 - 260', s:'60 - 66', b:'<span style="color:#5b9dff">Kryształ +40%</span>', bg:'#ff6b7a'},
                {p:2, f:{base:'104 - 176', sci:'115 - 194', exp:'126 - 213', both:'138 - 233'}, t:'170 - 210', s:'51 - 58', b:'<span style="color:#5b9dff">Kryształ +30%</span>', bg:'#ff6b7a'},
                {p:3, f:{base:'112 - 182', sci:'123 - 201', exp:'136 - 220', both:'148 - 241'}, t:'120 - 160', s:'43 - 50', b:'<span style="color:#5b9dff">Kryształ +20%</span>', bg:'#ff6b7a'},
                {p:4, f:{base:'118 - 208', sci:'130 - 229', exp:'143 - 252', both:'156 - 275'}, t:'70 - 110', s:'35 - 41', b:'-', bg:'#f2c14e'},
                {p:5, f:{base:'133 - 232', sci:'147 - 256', exp:'161 - 281', both:'176 - 307'}, t:'60 - 100', s:'33 - 40', b:'-', bg:'#f2c14e'},
                {p:6, f:{base:'146 - 242', sci:'161 - 267', exp:'177 - 293', both:'193 - 320'}, t:'50 - 90', s:'31 - 38', b:'<span style="color:#8298af">Metal +17%</span>', bg:'#63e0a1'},
                {p:7, f:{base:'152 - 248', sci:'168 - 273', exp:'184 - 300', both:'201 - 328'}, t:'40 - 80', s:'30 - 36', b:'<span style="color:#8298af">Metal +23%</span>', bg:'#63e0a1'},
                {p:8, f:{base:'156 - 252', sci:'172 - 278', exp:'189 - 305', both:'206 - 333'}, t:'30 - 70', s:'28 - 35', b:'<span style="color:#8298af">Metal +35%</span>', bg:'#63e0a1'},
                {p:9, f:{base:'150 - 246', sci:'165 - 271', exp:'182 - 298', both:'198 - 325'}, t:'20 - 60', s:'26 - 33', b:'<span style="color:#8298af">Metal +23%</span>', bg:'#63e0a1'},
                {p:10, f:{base:'142 - 232', sci:'157 - 256', exp:'172 - 281', both:'188 - 307'}, t:'10 - 50', s:'25 - 31', b:'<span style="color:#8298af">Metal +17%</span>', bg:'#63e0a1'},
                {p:11, f:{base:'136 - 210', sci:'150 - 232', exp:'165 - 254', both:'180 - 278'}, t:'0 - 40', s:'23 - 30', b:'-', bg:'#3fd8ea'},
                {p:12, f:{base:'125 - 186', sci:'138 - 205', exp:'151 - 225', both:'165 - 246'}, t:'-10 - 30', s:'21 - 28', b:'-', bg:'#3fd8ea'},
                {p:13, f:{base:'114 - 172', sci:'126 - 190', exp:'138 - 208', both:'151 - 227'}, t:'-50 - -30', s:'15 - 21', b:'-', bg:'#5b9dff'},
                {p:14, f:{base:'100 - 168', sci:'110 - 185', exp:'121 - 203', both:'132 - 222'}, t:'-90 - -70', s:'8 - 15', b:'-', bg:'#5b9dff'},
                {p:15, f:{base:'90 - 164', sci:'99 - 181', exp:'109 - 198', both:'119 - 217'}, t:'-130 - -110', s:'1 - 8', b:'-', bg:'#5b9dff'}
            ];

            const renderColoRows = (mode) => {
                // [v54.673] Opcjonalny bonus FŻ „Rozmiar planet" — mnoży liczbę pól (tick + % w nagłówku popupu).
                let _lfOn  = App.Storage.getBool('ogc_colo_lf_on', false);
                let _lfPct = parseFloat(String(App.Storage.getRaw('ogc_lf_planet_bonus', '0')).replace(',', '.')) || 0;
                let _mult  = (_lfOn && _lfPct > 0) ? (1 + _lfPct / 100) : 1;
                // [55.076] „Bonus do pól planety” z Ustawień serwera (np. +70) — stała liczba pól doliczana do obu końców zakresu PO mnożnikach klasy i FŻ (domyślnie 70, do zmiany w oknie)
                const _srv = (() => { const raw = App.Storage.getRaw('ogc_colo_srv_bonus', ''); const v = parseFloat(String(raw == null ? '' : raw).replace(',', '.')); return raw === '' || raw == null ? 70 : (isFinite(v) && v > 0 ? v : 0); })();
                const _applyLf = (rng) => {
                    if (_mult === 1 && !_srv) return rng;
                    let m = String(rng).match(/(\d+)\s*-\s*(\d+)/);
                    if (!m) return rng;
                    return Math.round(+m[1] * _mult + _srv) + ' - ' + Math.round(+m[2] * _mult + _srv);
                };
                return coloData.map(d => `
                    <tr style="border-bottom:1px solid rgba(255,255,255,0.03); background:rgba(255,255,255,0.01);">
                        <td style="background:${d.bg}; color:#fff; font-weight:bold; padding:4px;">${d.p}</td>
                        <td style="padding:4px; font-family:monospace; color:${(_mult === 1 && !_srv) ? '#dce9f6' : '#63e0a1'};">${_applyLf(d.f[mode])}</td>
                        <td style="padding:4px; font-family:monospace;">${d.t}</td>
                        <td style="padding:4px; font-family:monospace; color:#f2c14e;">${d.s}</td>
                        <td style="padding:4px; font-weight:bold; font-size:9px;">${d.b}</td>
                    </tr>
                `).join('');
            };

            const coloPopup = document.createElement('div');
            coloPopup.id = 'ogc-colo-popup';
            coloPopup.style.cssText = 'position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.98); border:1px solid #0b1524; border-radius:10px; padding:14px; box-shadow:0 12px 44px rgba(0,0,0,0.92); width:min(450px, calc(100vw - 16px)); max-height:90vh; overflow:auto; box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px;';
            coloPopup.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:11px; border-bottom:1px solid #060c16; padding-bottom:11px; cursor:move;" id="ogc-colo-header">
                    <div style="display:flex; align-items:center; gap:9px;">
                        <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#13233a,#0b1524);border:1px solid #63e0a1;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🪐</div>
                        <span style="font-weight:700; color:#63e0a1; font-size:14px; letter-spacing:-0.2px; pointer-events:none;">${App.I18N.t('coloTitle').replace(/^\S+\s/, '')}</span>
                        <a href="https://forum.pl.ogame.gameforge.com/forum/thread/71-faq-planety-kolonizacja/" target="_blank" title="Otwórz FAQ Kolonizacji na forum" style="color:#5d7188; font-size:9px; text-decoration:none; background:#060c16; padding:3px 7px; border-radius:5px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff'; this.style.borderColor='#63e0a1';" onmouseout="this.style.color='#5d7188'; this.style.borderColor='#0b1524';">🔗 Źródło</a>
                    </div>
                    <span id="ogc-colo-close" style="cursor:pointer; color:#5d7188; font-size:16px; line-height:1; padding:2px 5px; border-radius:4px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                </div>
                <div style="display:flex; gap:5px; justify-content:center; flex-wrap:wrap; margin-bottom:11px;">
                    <button class="ogc-colo-tab active" data-mode="base" style="cursor:pointer; padding:5px 10px; font-weight:600; background:rgba(99,224,161,0.2); color:#63e0a1; border:1px solid #63e0a1; border-radius:6px; transition:0.2s; font-size:10px;">Podstawowe</button>
                    <button class="ogc-colo-tab" data-mode="sci" style="cursor:pointer; padding:5px 10px; font-weight:600; background:#060c16; color:#5b9dff; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s; font-size:10px;">Naukowiec</button>
                    <button class="ogc-colo-tab" data-mode="exp" style="cursor:pointer; padding:5px 10px; font-weight:600; background:#060c16; color:#a97bff; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s; font-size:10px;">Odkrywca</button>
                    <button class="ogc-colo-tab" data-mode="both" style="cursor:pointer; padding:5px 10px; font-weight:600; background:#060c16; color:#ff9f5a; border:1px solid #0f1c2e; border-radius:6px; transition:0.2s; font-size:10px;">Nauk. + Odkr.</button>
                </div>
                <div style="display:flex; gap:8px; justify-content:center; align-items:center; margin-bottom:11px; font-size:10px; color:#8298af; flex-wrap:wrap;">
                    <label style="display:flex; align-items:center; gap:5px; cursor:pointer;" title="Mnoży liczbę pól przez aktualny bonus FŻ „Rozmiar planet" (zakładka Formy życia → Inne, wartość „Z bonusem")">
                        <input type="checkbox" id="ogc-colo-lf" style="cursor:pointer; accent-color:#63e0a1;"> 🌱 Z bonusem FŻ „Rozmiar planet"
                    </label>
                    <span style="display:flex; align-items:center; gap:3px;"><input type="number" id="ogc-colo-lf-pct" min="0" max="500" step="0.01" placeholder="np. 15.37" style="width:70px; background:#0b1524; color:#fff; border:1px solid #0b1524; border-radius:5px; text-align:right; padding:3px 5px; outline:none;"> %</span>
                    <span style="display:flex; align-items:center; gap:3px;" title="„Bonus do pól planety” z Ustawień serwera (stopka gry → Ustawienia serwera). Doliczany do liczby pól każdej planety. 0 = bez bonusu.">+ <input type="number" id="ogc-colo-srv" min="0" max="1000" step="1" placeholder="70" style="width:56px; background:#0b1524; color:#fff; border:1px solid #0b1524; border-radius:5px; text-align:right; padding:3px 5px; outline:none;"> pól serwera</span>
                </div>
                <table style="width:100%; border-collapse:collapse; text-align:center; font-size:10px; margin-bottom:8px;">
                    <thead>
                        <tr style="background:rgba(0,0,0,0.5); color:#cbdcf0;">
                            <th style="padding:5px;">Poz</th>
                            <th style="padding:5px;" id="ogc-colo-th">Pola (Podst.)</th>
                            <th style="padding:5px;">Temp Max (°C)</th>
                            <th style="padding:5px;">Satelity</th>
                            <th style="padding:5px;">Bonus</th>
                        </tr>
                    </thead>
                    <tbody id="ogc-colo-tbody">
                        ${renderColoRows('base')}
                    </tbody>
                </table>
            `;
            document.body.appendChild(coloPopup);
            App.State.ui.coloPopup = coloPopup;

            coloPopup.querySelectorAll('.ogc-colo-tab').forEach(tab => {
                tab.addEventListener('click', (e) => {
                    coloPopup.querySelectorAll('.ogc-colo-tab').forEach(t => { t.style.background = '#060c16'; t.style.borderColor = '#0f1c2e'; t.classList.remove('active'); });
                    let mode = e.target.getAttribute('data-mode');
                    let color = mode === 'base' ? '#63e0a1' : (mode === 'sci' ? '#5b9dff' : (mode === 'exp' ? '#a97bff' : '#ff9f5a'));
                    e.target.style.background = color + '33'; e.target.style.borderColor = color; e.target.classList.add('active');
                    let thText = 'Pola (Podst.)';
                    if(mode === 'sci') thText = 'Pola (+10.25%)'; if(mode === 'exp') thText = 'Pola (+21%)'; if(mode === 'both') thText = 'Pola (+32.25%)';
                    { const sv = parseFloat(String(App.Storage.getRaw('ogc_colo_srv_bonus', '') === '' ? 70 : App.Storage.getRaw('ogc_colo_srv_bonus', '')).replace(',', '.')) || 0; if (sv > 0) thText = thText.replace(/\)$/, ' + ' + sv + ')'); }
                    document.getElementById('ogc-colo-th').innerText = thText; document.getElementById('ogc-colo-th').style.color = color;
                    document.getElementById('ogc-colo-tbody').innerHTML = renderColoRows(mode);
                });
            });

            App.UI.makeDraggable(coloPopup, document.getElementById('ogc-colo-header'), { ignore: '#ogc-colo-close' });
            // [v54.673] Tick + pole % bonusu FŻ „Rozmiar planet" — przelicza liczbę pól.
            // [v54.675] Gdy pole puste, bierzemy bonus z już zapisanych danych FŻ (ogc_lf_bonuses_v2),
            //   więc tick działa bez ręcznego wpisywania (o ile wszedłeś kiedyś w zakładkę bonusów FŻ).
            (function () {
                let cb = document.getElementById('ogc-colo-lf');
                let pf = document.getElementById('ogc-colo-lf-pct');
                if (!cb || !pf) return;
                const _mode = () => { let a = coloPopup.querySelector('.ogc-colo-tab.active'); return a ? a.getAttribute('data-mode') : 'base'; };
                const _fromLfData = () => {
                    try {
                        let lfb = App.Storage.get('ogc_lf_bonuses_v2', {});
                        let inne = (lfb && lfb['Inne']) || [];
                        let row = inne.find(b => /rozmiar\s*planet/i.test(b.name || ''));
                        if (row && row.vals) {
                            let j = row.vals.join(' ');
                            let mm = j.match(/Z bonusem:\s*([\d.,]+)\s*%/i) || j.match(/([\d.,]+)\s*%/);
                            if (mm) { let p = parseFloat(mm[1].replace(/\s/g, '').replace(',', '.')); if (!isNaN(p)) return p; }
                        }
                    } catch (e) {}
                    return 0;
                };
                let init = parseFloat(String(App.Storage.getRaw('ogc_lf_planet_bonus', '') || '').replace(',', '.')) || 0;
                if (!init) { init = _fromLfData(); if (init) App.Storage.setRaw('ogc_lf_planet_bonus', String(init)); }
                cb.checked = App.Storage.getBool('ogc_colo_lf_on', false);
                if (init) pf.value = init;
                const apply = () => {
                    let v = parseFloat(String(pf.value).replace(',', '.'));
                    if (!v || isNaN(v)) { v = _fromLfData(); if (v) pf.value = v; }   // puste pole → spróbuj z danych FŻ
                    if (!v || isNaN(v)) v = 0;
                    App.Storage.setRaw('ogc_lf_planet_bonus', String(v));
                    App.Storage.setRaw('ogc_colo_lf_on', cb.checked);
                    // podpowiedź, gdy zaznaczono a brak bonusu
                    pf.placeholder = (cb.checked && !v) ? 'wejdź w FŻ → Inne' : 'np. 15.37';
                    let tb = document.getElementById('ogc-colo-tbody');
                    if (tb) tb.innerHTML = renderColoRows(_mode());
                };
                cb.addEventListener('change', apply);
                pf.addEventListener('input', apply);
                // [55.076] bonus pól serwera: zapis i przeliczenie tabeli + nagłówka (symuluje kliknięcie w aktywną zakładkę)
                const sf = document.getElementById('ogc-colo-srv');
                if (sf) { const raw = App.Storage.getRaw('ogc_colo_srv_bonus', ''); sf.value = (raw === '' || raw == null) ? 70 : raw;
                    sf.addEventListener('input', () => { const v = parseFloat(String(sf.value).replace(',', '.')); App.Storage.setRaw('ogc_colo_srv_bonus', String(isFinite(v) && v > 0 ? v : 0));
                        const a = coloPopup.querySelector('.ogc-colo-tab.active'); if (a) a.click(); }); }
            })();
            // [v54.55] ogc-colo-close obslugiwany przez _closeMap ponizej

            let cachedSettings = App.Storage.get('ogc_server_settings', null);
            let sDebris = cachedSettings ? cachedSettings.debrisFleet : 0.3;

            let shipsHtml = '';
            let shipKeys = ['204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '202', '203', '208', '209', '210'];
            shipKeys.forEach(k => {
                let cost = App.Config.costs[k];
                shipsHtml += `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; font-size:10px;">
                        <span class="mc-ship-label" data-id="${k}" style="color:#8298af; cursor:pointer; border-bottom:1px dashed #1c3450; transition:0.2s;" onmouseover="this.style.color='#f2c14e'" onmouseout="this.style.color='#8298af'" title="Kliknij, aby wpisać wymaganą ilość na 20% szansy">${cost.name}</span>
                        <input type="number" class="mc-ship-input" data-id="${k}" min="0" style="width:50px; background:#060c16; color:#fff; border:1px solid #0f1c2e; text-align:right; border-radius:2px; outline:none; padding:2px;">
                    </div>`;
            });

            let pctOptions = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
            let optsHtml = pctOptions.map(p => {
                let label = Math.round(p*100) + '%';
                if (p === 0.3) label += ' (Standard)';
                if (p === sDebris && cachedSettings) label = Math.round(p*100) + '% (Twój Serwer)';
                return `<option value="${p}" ${p === sDebris ? 'selected' : ''}>${label}</option>`;
            }).join('');

            if (!pctOptions.includes(sDebris)) optsHtml += `<option value="${sDebris}" selected>${Math.round(sDebris*100)}% (Twój Serwer)</option>`;

            const moonCalcPopup = document.createElement('div');
            moonCalcPopup.id = 'ogc-moon-popup';
            moonCalcPopup.style.cssText = `position:fixed; display:none; z-index:9999999; background:rgba(6,12,22,0.95); border:1px solid #cbdcf0; border-radius:4px; padding:15px; box-shadow:0 10px 40px rgba(0,0,0,0.95); width:min(400px, calc(100vw - 16px)); max-height:90vh; overflow:auto; box-sizing:border-box; color:#8298af; font-family:Verdana; font-size:11px; backdrop-filter:blur(5px);`;

            moonCalcPopup.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:11px; border-bottom:1px solid #060c16; padding-bottom:11px; cursor:move;" id="ogc-moon-header">
                    <div style="display:flex; align-items:center; gap:9px;">
                        <div style="width:28px;height:28px;border-radius:7px;background:linear-gradient(135deg,#0f1c2e,#060c16);border:1px solid #1c3450;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🌙</div>
                        <span style="font-weight:700; color:#dce9f6; font-size:14px; letter-spacing:-0.2px; pointer-events:none;">${App.I18N.t('moonTitle').replace(/^\S+\s/, '')} <span style="color:#5d7188; font-weight:400;">— Kalkulatory</span></span>
                        <a href="https://proxyforgame.com/pl/ogame/calc/moon.php" target="_blank" title="Kalkulator Księżyca na ProxyForGame" style="color:#5d7188; font-size:9px; text-decoration:none; background:#060c16; padding:3px 7px; border-radius:5px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff'; this.style.borderColor='#cbdcf0';" onmouseout="this.style.color='#5d7188'; this.style.borderColor='#0b1524';">🔗 Źródło</a>
                    </div>
                    <span id="ogc-moon-close" style="cursor:pointer; color:#5d7188; font-size:16px; line-height:1; padding:2px 5px; border-radius:4px; border:1px solid #0b1524; transition:0.2s;" onmouseover="this.style.color='#fff';this.style.borderColor='#13233a'" onmouseout="this.style.color='#5d7188';this.style.borderColor='#0b1524'">&times;</span>
                </div>
                <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(255,107,122,0.3); border-radius:3px; padding:8px; margin-bottom:12px;">
                    <div style="color:#ff6b7a; font-weight:bold; text-align:center; margin-bottom:8px;">💥 Niszczenie Księżyca</div>
                    <div style="display:flex; justify-content:space-around; margin-bottom:8px;">
                        <div style="text-align:center;"><div style="color:#8298af; font-size:9px;">Średnica (km)</div><input type="number" id="mc-size" value="8000" style="width:80px; background:#060c16; color:#ff9f5a; border:1px solid #0f1c2e; text-align:center; padding:3px; outline:none;"></div>
                        <div style="text-align:center;"><div style="color:#8298af; font-size:9px;">Ilość G. Śmierci</div><input type="number" id="mc-rips" value="1" style="width:80px; background:#060c16; color:#ff9f5a; border:1px solid #0f1c2e; text-align:center; padding:3px; outline:none;"></div>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:10px; border-top:1px solid #0b1524; padding-top:4px;">
                        <span>Szansa zniszczenia księżyca: <b id="mc-dest-chance" style="color:#63e0a1;">0%</b></span><span>Strata G.Ś.: <b id="mc-rip-chance" style="color:#ff6b7a;">0%</b></span>
                    </div>
                </div>
                <div style="background:rgba(0,0,0,0.3); border:1px solid rgba(91,157,255,0.3); border-radius:3px; padding:8px;">
                    <div style="color:#5b9dff; font-weight:bold; text-align:center; margin-bottom:4px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="display:flex; align-items:center; gap:6px;">🌕 Tworzenie Księżyca</span>
                        <select id="mc-debris-pct" style="background:#060c16; color:#5b9dff; border:1px solid #0f1c2e; outline:none; font-size:10px; padding:1px;">${optsHtml}</select>
                    </div>
                    <div style="text-align:center; font-size:9px; color:#8298af; margin-bottom:8px;">(Szare liczby to podpowiedzi. Kliknij nazwę statku, aby wpisać)</div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 15px; margin-bottom:8px;">${shipsHtml}</div>
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:10px; border-top:1px solid #0b1524; padding-top:6px;">
                        <span id="mc-clear" style="color:#8298af; cursor:pointer; text-decoration:underline;">Wyczyść wpisane</span><span>Szansa na księżyc: <b id="mc-create-chance">0%</b></span>
                    </div>
                </div>
            `;

            document.body.appendChild(moonCalcPopup);
            App.State.ui.moonCalcPopup = moonCalcPopup;

            App.UI.makeDraggable(moonCalcPopup, document.getElementById('ogc-moon-header'), { ignore: '#ogc-moon-close' });
            document.getElementById('ogc-moon-close').onclick = () => { moonCalcPopup.style.display = 'none'; };

            const updateMoonCalc = () => {
                let size = parseFloat(moonCalcPopup.querySelector('#mc-size').value) || 0; // [v54.55]
                let rips = parseFloat(moonCalcPopup.querySelector('#mc-rips').value) || 0;
                let destChance = 0, ripChance = 0;
                if (size > 0 && rips > 0) { destChance = (100 - Math.sqrt(size)) * Math.sqrt(rips); ripChance = Math.sqrt(size) / 2; }
                moonCalcPopup.querySelector('#mc-dest-chance').innerText = Math.max(0, Math.min(100, destChance)).toFixed(2) + '%';
                moonCalcPopup.querySelector('#mc-rip-chance').innerText = Math.max(0, Math.min(100, ripChance)).toFixed(2) + '%';

                let pct = parseFloat(moonCalcPopup.querySelector('#mc-debris-pct').value) || 0.3;
                let requiredValue = 2000000 / pct;
                let totalM = 0, totalC = 0;
                moonCalcPopup.querySelectorAll('.mc-ship-input').forEach(inp => {
                    let shipId = inp.dataset.id, cost = App.Config.costs[shipId];
                    if (cost) { let shipValue = cost.bM + cost.bC; inp.placeholder = Math.ceil(requiredValue / shipValue); }
                    let count = parseInt(inp.value) || 0;
                    if (cost && count > 0) { totalM += cost.bM * count; totalC += cost.bC * count; }
                });

                let debris = (totalM + totalC) * pct;
                let mChance = Math.floor(debris / 100000);
                let displayChance = Math.min(mChance, 20);
                let color = mChance >= 20 ? '#63e0a1' : '#ff9f5a';
                let suffix = mChance > 20 ? ' (Max)' : '';
                moonCalcPopup.querySelector('#mc-create-chance').innerHTML = `<span style="color:${color}">${displayChance}%${suffix}</span> <span style="font-size:9px;color:#8298af;">(Złom: ${App.Utils.formatPretty(debris)})</span>`; // [v54.55]
            };

            moonCalcPopup.querySelectorAll('.mc-ship-label').forEach(lbl => { // [v54.55]
                lbl.addEventListener('click', () => {
                    let shipId = lbl.getAttribute('data-id');
                    let pct = parseFloat(moonCalcPopup.querySelector('#mc-debris-pct').value) || 0.3;
                    let cost = App.Config.costs[shipId];
                    if (cost) {
                        let requiredValue = 2000000 / pct, shipValue = cost.bM + cost.bC, amount = Math.ceil(requiredValue / shipValue);
                        moonCalcPopup.querySelectorAll('.mc-ship-input').forEach(inp => inp.value = '');
                        moonCalcPopup.querySelector(`.mc-ship-input[data-id="${shipId}"]`).value = amount;
                        updateMoonCalc();
                    }
                });
            });

            // [v54.841] Ustawienia serwera (% pola zniszczeń) służą TYLKO temu kalkulatorowi, a to zapytanie do serwera gry
            //   wykonywało się przy KAŻDYM starcie strony (raz na dobę, gdy cache pusty/stary) — wbrew „100% pasywny".
            //   Teraz dopiero przy pierwszym otwarciu okna kalkulatora (moonBtn.onclick → _ogcLoadSettings), max raz na wczytanie strony.
            moonCalcPopup._ogcLoadSettings = () => {
                if (moonCalcPopup._ogcSettingsTried) return; moonCalcPopup._ogcSettingsTried = true;
                if (!cachedSettings || (Date.now() - cachedSettings.ts > 86400000)) {
                    App.Features.Diagnostics.fetch('serversettings', '/game/index.php?page=ajax&component=serversettings&ajax=1')
                        .then(r => r.text())
                        .then(html => {
                            let tempDiv = document.createElement('div'); tempDiv.innerHTML = html;
                            let iconEl = tempDiv.querySelector('.debris_fleet'), pct = 0;
                            if (iconEl && iconEl.nextElementSibling) { let m = (iconEl.nextElementSibling.innerText || '').match(/(\d+)%/); if (m) pct = parseInt(m[1]) / 100; }
                            else { let match = html.match(/(?:Flota na pole zniszcze|Fleet to debris)[^\d]*(\d+)%/i); if (match) pct = parseInt(match[1]) / 100; }
                            if (pct > 0) {
                                App.Storage.set('ogc_server_settings', { debrisFleet: pct, ts: Date.now() });
                                let sel = document.getElementById('mc-debris-pct');
                                if (sel) {
                                    let exists = Array.from(sel.options).some(o => parseFloat(o.value) === pct);
                                    if (!exists) { let opt = document.createElement('option'); opt.value = pct; opt.text = `${Math.round(pct*100)}% (Twój Serwer)`; sel.appendChild(opt); }
                                    else { Array.from(sel.options).forEach(o => { if (parseFloat(o.value) === pct && !o.text.includes('Serwer')) { o.text = `${Math.round(pct*100)}% (Twój Serwer)`; } }); }
                                    sel.value = pct.toString(); updateMoonCalc();
                                }
                            }
                        }).catch(() => {});
                }
            };

            moonCalcPopup.querySelector('#mc-size').addEventListener('input', updateMoonCalc); // [v54.55]
            moonCalcPopup.querySelector('#mc-rips').addEventListener('input', updateMoonCalc);
            moonCalcPopup.querySelector('#mc-debris-pct').addEventListener('change', updateMoonCalc);
            moonCalcPopup.querySelectorAll('.mc-ship-input').forEach(inp => inp.addEventListener('input', updateMoonCalc));
            moonCalcPopup.querySelector('#mc-clear').onclick = () => { moonCalcPopup.querySelectorAll('.mc-ship-input').forEach(i => i.value = ''); updateMoonCalc(); };
            updateMoonCalc();

            const _closeMap = {
            'ogc-settings-close': () => { if(App.State.ui.settingsPopup) App.State.ui.settingsPopup.style.display = 'none'; },
            'ogc-colo-close':     () => { if(App.State.ui.coloPopup) App.State.ui.coloPopup.style.display = 'none'; },
            'ogc-moon-close':     () => { if(App.State.ui.moonCalcPopup) App.State.ui.moonCalcPopup.style.display = 'none'; },
            'ogc-strat-close':    () => { if(App.State.ui.stratPopup) App.State.ui.stratPopup.style.display = 'none'; }
        };
        Object.keys(_closeMap).forEach(btnId => {
            let btn = document.getElementById(btnId);
            if (!btn) return;
            const closeAction = (e) => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); _closeMap[btnId](); };
            btn.addEventListener('mousedown', closeAction, true);
            btn.addEventListener('click',     closeAction, true);
            btn.addEventListener('touchend',  closeAction, { capture: true, passive: false });
            btn.onclick = (e) => { e.stopPropagation(); _closeMap[btnId](); };
        });
    }
};

Object.assign(App.UI, {
    buildPanel: function() {
            App.State.isMiniView = App.Storage.getBool('ogame_panel_mini_view');
            App.State.isStatsOpen = App.Storage.getBool('ogame_stats_open');
            App.State.isRolledUp = App.Storage.getBool('ogame_panel_rolled_up');

            const panel = document.createElement('div');
            panel.id = 'customOgamePanelFull';
            // [55.088] przy starcie strony panel był widać „surowy” (wszystkie ikony, bez zakładek), a zakładki, pulpit i przyciski dochodziły po 170–900 ms — wyglądało jak miganie/przebudowa przy każdym przeładowaniu.
            //   Panel jest niewidoczny, dopóki start się nie skończy (App._panelReveal ~450 ms); zabezpieczenie: po 1,5 s pokaże się w każdym razie.
            panel.style.visibility = 'hidden'; App._panelReveal = () => { panel.style.visibility = ''; }; setTimeout(() => { panel.style.visibility = ''; }, 1500);
            panel.style.position = 'absolute';
            panel.style.left = App.Storage.getRaw('ogame_panel_full_x', '50px');
            panel.style.top = App.Storage.getRaw('ogame_panel_full_y', '100px');
            panel.style.minWidth = App.State.isMiniView ? 'min(280px, calc(100vw - 12px))' : 'min(400px, calc(100vw - 12px))';
            panel.style.minHeight = '100px'; panel.style.maxHeight = '85vh';

            let savedW = App.Storage.getRaw('ogame_panel_width');
            panel.style.width = savedW ? ('min(' + savedW + ', calc(100vw - 12px))') : (App.State.isMiniView ? 'min(350px, calc(100vw - 12px))' : 'min(580px, calc(100vw - 12px))');
            // [v54.648] Wysokość zawsze auto (dynamiczna, rośnie z treścią do max-height); nie wymuszamy zapisanej wysokości.
            panel.style.height = 'auto';
            panel.style.backgroundColor = 'var(--bg1)';
            panel.style.border = '1px solid var(--ogc-box-border)';
            panel.style.color = 'var(--t0)';
            panel.style.zIndex = '999998';
            panel.style.fontFamily = "'Inter','Segoe UI',system-ui,sans-serif";
            panel.style.fontSize = '11px';
            panel.style.boxShadow = 'inset 0 1px 0 var(--ogc-box-bevel), 0 16px 48px rgba(0,0,0,0.9), 0 4px 12px rgba(0,0,0,0.6)';
            panel.style.borderRadius = '12px';
            panel.style.resize = 'both';
            panel.style.overflow = 'hidden';
            panel.style.display = 'flex';
            panel.style.flexDirection = 'column';

            const header = document.createElement('div');
            header.style.cssText = 'background:var(--bg2); padding:0 12px; height:40px; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--ogc-box-border); cursor:move; flex-shrink:0; user-select:none;';

            const createBtn = (icon, color, bg, title) => {
                let b = document.createElement('button'); b.innerHTML = icon; b.title = title;
                b.style.cssText = `cursor:pointer; padding:4px 7px; font-size:11px; border:1px solid ${color}33; background:${bg}; color:${color}; border-radius:5px; outline:none; position:relative; font-family:'Inter','Segoe UI',system-ui,sans-serif; font-weight:500; transition:background 0.15s,border-color 0.15s;`;
                b.onmouseover = () => { b.style.background = color + '22'; b.style.borderColor = color + '88'; };
                b.onmouseout  = () => { b.style.background = bg; b.style.borderColor = color + '33'; };
                return b;
            };

            const coloBtn = createBtn('🌍', '#63e0a1', 'rgba(99,224,161,0.15)', App.I18N.t('coloTitle'));
            coloBtn.id = 'ogc-colo-btn-tb';
            coloBtn.onclick = (e) => {
                e.stopPropagation();
                let cp = App.State.ui.coloPopup;
                if (!cp) return;
                if (cp.style.display !== 'none' && cp.style.display) {
                    cp.style.display = 'none';
                } else {
                    App.UI.positionPopup(cp, { anchor: coloBtn, placement: 'below', ogame: 'center', fallbackW: 240, fallbackH: 220 });
                }
            };

            const moonBtn = createBtn('🌙', '#cbdcf0', 'rgba(189,195,199,0.15)', App.I18N.t('moonTitle'));
            moonBtn.id = 'ogc-moon-btn-tb';
            moonBtn.onclick = (e) => {
                e.stopPropagation();
                let mp = App.State.ui.moonCalcPopup;
                if (!mp) return;
                if (mp.style.display !== 'none' && mp.style.display) {
                    mp.style.display = 'none';
                } else {
                    App.UI.positionPopup(mp, { anchor: moonBtn, placement: 'below', dx: -200, ogame: 'center', fallbackW: 220, fallbackH: 200 });
                    if (typeof mp._ogcLoadSettings === 'function') mp._ogcLoadSettings();   // [v54.841] dopiero na żądanie
                }
            };
            const statsBtn = createBtn('📊', '#ff9f5a', 'rgba(255,159,90,0.15)', App.I18N.t('statsTitle'));
            statsBtn.id = 'ogc-stats-btn-tb';
            // [v54.675] Przycisk belki: moduł Ekspedycji (licznik + zebrane surowce/flota + historia).
            const expeBtn = createBtn('🛰️', '#5b9dff', 'rgba(91,157,255,0.15)', 'Ekspedycje — zebrane surowce/flota, historia i podsumowanie');
            expeBtn.id = 'ogc-expe-btn-tb';
            expeBtn.onclick = (e) => { e.stopPropagation(); if (App.UI.openExpePopup) App.UI.openExpePopup(); };
            const goalBtn = createBtn('🎯', '#ff9f5a', 'rgba(255,159,90,0.15)', App.I18N.t('goalMainTitle'));
            goalBtn.id = 'ogc-goal-btn-tb';

            const stratBtn = createBtn('🧬', '#a97bff', 'rgba(169,123,255,0.15)', App.I18N.t('stratMainTitle'));
            stratBtn.id = 'ogc-strat-open-btn';
            stratBtn.onclick = (e) => {
                e.stopPropagation();
                let sp = App.State.ui.stratPopup;
                if (sp) {
                    if (sp.style.display === 'none') {
                        let container = document.getElementById('ogc-strat-tables-container');
                        if (container) container.innerHTML = App.UI.renderStratTables();
                        let lfData = App.Storage.get('ogc_lf_buildings', {activeLF: 0});
                        let targetTab = null;
                        if (lfData.activeLF === 1) targetTab = 'humans';
                        if (lfData.activeLF === 2) targetTab = 'roctails';
                        if (lfData.activeLF === 3) targetTab = 'mechs';
                        if (lfData.activeLF === 4) targetTab = 'kaeleshowie';
                        let tabBtn = null;
                        if (targetTab) tabBtn = sp.querySelector(`.ogc-strat-tab[data-target="${targetTab}"]`);
                        if (!tabBtn) tabBtn = sp.querySelector('.ogc-strat-tab.active') || sp.querySelector('.ogc-strat-tab');
                        if (tabBtn) tabBtn.click();
                        let isPinned = !!(App.Storage.getRaw('ogc_strat_pos_x') && App.Storage.getRaw('ogc_strat_pos_y'));   // [v54.881] zapamiętane położenie zawsze
                        if (!isPinned) {
                            sp.style.transform = 'translate(-50%, -50%)'; sp.style.left = '50%'; sp.style.top = '50%';
                        } else {
                            let px = App.Storage.getRaw('ogc_strat_pos_x'), py = App.Storage.getRaw('ogc_strat_pos_y');
                            if (px && py) { sp.style.transform = 'none'; sp.style.left = px; sp.style.top = py; }
                        }
                        sp.style.display = 'flex';
                        setTimeout(() => {
                            let rect = sp.getBoundingClientRect();
                            let maxW = window.innerWidth - rect.width, maxH = window.innerHeight - rect.height;
                            let nX = rect.left, nY = rect.top;
                            if(nX < 0) nX = 0; if(nY < 0) nY = 0;
                            if(nX > maxW) nX = Math.max(0, maxW);
                            if(nY > maxH) nY = Math.max(0, maxH);
                            if (isPinned || nX !== rect.left || nY !== rect.top) {
                                sp.style.transform = 'none'; sp.style.left = nX + 'px'; sp.style.top = nY + 'px';
                                if (isPinned) { App.Storage.setRaw('ogc_strat_pos_x', sp.style.left); App.Storage.setRaw('ogc_strat_pos_y', sp.style.top); }
                            }
                        }, 50);
                    } else { sp.style.display = 'none'; }
                }
            };


            const tradeBtn = createBtn('⚖️', '#5b9dff', 'rgba(91,157,255,0.15)', App.I18N.t('trTitle'));
            tradeBtn.id = 'ogc-trade-btn-tb';
            tradeBtn.onclick = (e) => {
                e.stopPropagation();
                // Automatyczne odwijanie okna
                if (panel.classList.contains('ogc-rolled-up')) {
                    App.State.isRolledUp = false;
                    App.Storage.setRaw('ogame_panel_rolled_up', false);
                    panel.classList.remove('ogc-rolled-up');
                    let c = App.State.ui.content; if(c) c.style.display = App.Storage.getBool('ogc_sec_fleet_collapsed', false) ? 'none' : 'block';
                    panel.style.minHeight = '100px'; panel.style.resize = 'both';
                }
                let tb = App.State.ui.tradeCalcBox;
                if (tb) {
                    let isVisible = tb.style.display !== 'none';
                    tb.style.display = isVisible ? 'none' : 'block';
                    // [v54.995] przy otwarciu: zapamiętane zwinięcie (wcześniej zawsze rozwinięte, a stan zapisywany na darmo)
                    if (!isVisible) {
                        let tradeBody = tb.querySelector('#ogc-trade-body');
                        let tradeToggle = tb.querySelector('#ogc-trade-toggle');
                        const col = App.Storage.getBool('ogc_sec_trade_collapsed', false);
                        if (tradeBody) tradeBody.classList.toggle('collapsed', col);
                        if (tradeToggle) tradeToggle.innerHTML = col ? '▶' : '▼';
                    }
                }
                App.UI.syncToolbar(); App.UI.syncPanelHeight();
            };

            // [v54.543] Toggle wewnętrzny treści handlu (nagłówek wewnątrz boxu)
            document.addEventListener('click', (e) => {
                let th = e.target.closest('#ogc-trade-header');
                if (!th) return;
                // Nie zwijaj jeśli klik w copy/clear
                if (e.target.closest('#tc-copy') || e.target.closest('#tc-clear')) return;
                e.stopPropagation();
                let tradeBody = document.getElementById('ogc-trade-body');
                let tradeToggle = document.getElementById('ogc-trade-toggle');
                if (!tradeBody) return;
                let isCollapsed = tradeBody.classList.contains('collapsed');
                if (isCollapsed) {
                    tradeBody.classList.remove('collapsed');
                    if (tradeToggle) tradeToggle.innerHTML = '▼';
                    App.Storage.setRaw('ogc_sec_trade_collapsed', 'false');
                } else {
                    tradeBody.classList.add('collapsed');
                    if (tradeToggle) tradeToggle.innerHTML = '▶';
                    App.Storage.setRaw('ogc_sec_trade_collapsed', 'true');
                }
            });

            const settingsBtn = createBtn('⚙️', '#8298af', 'rgba(130,152,175,0.1)', App.I18N.t('settingsTitle'));
            settingsBtn.id = 'ogc-settings-btn';

            settingsBtn.onclick = (e) => {
                e.stopPropagation();
                let sp = App.State.ui.settingsPopup;
                if (!sp) return;

                // Mechanizm wywoływania identyczny z działającym coloBtn
                if (sp.style.display === 'block') {
                    sp.style.display = 'none';
                    return;
                }

                document.getElementById('ogc-set-hide-fleet').checked = App.Storage.getBool('ogc_hide_fleet', false);
                document.getElementById('ogc-set-show-fleet-info').checked = App.Storage.getBool('ogc_show_fleet_info', true);
                { const pm = document.getElementById('ogc-set-planet-mt'); if (pm) pm.checked = App.Storage.getRaw('ogc_pl_store', 'true') !== 'false'; }
                { const ds = document.getElementById('ogc-set-dash'); if (ds) ds.checked = App.Storage.getRaw('ogc_dash', 'true') !== 'false'; }
                { const dv = document.getElementById('ogc-set-dev-api'); if (dv) dv.checked = App.Storage.getRaw('ogc_dev_api', 'false') === 'true'; }
                { const tg = document.getElementById('ogc-set-tb-groups'); if (tg) tg.checked = App.Storage.getRaw('ogc_tb_groups', 'true') !== 'false'; }
                document.getElementById('ogc-set-hide-clock').checked = App.Storage.getBool('ogc_hide_clock', false);
                document.getElementById('ogc-set-autofade').checked   = App.Storage.getBool('ogc_auto_opacity', true);
                document.getElementById('ogc-set-hide-prod').checked  = App.Storage.getBool('ogc_hide_prod', false);
                document.getElementById('ogc-set-hide-lf').checked    = App.Storage.getBool('ogc_hide_lf', false);
                document.getElementById('ogc-set-hide-lf-tooltips').checked = App.Storage.getBool('ogc_hide_lf_tooltips', false);
                document.getElementById('ogc-set-hide-forum-events').checked = App.Storage.getBool('ogc_hide_forum_events', false);
                document.getElementById('ogc-set-hide-news').checked          = App.Storage.getBool('ogc_hide_news', false);
                document.getElementById('ogc-set-auto-queue').checked         = App.Storage.getBool('ogc_auto_queue', false);
                try { App.Features.Diagnostics.refreshStatus(); } catch (eRs) {}   // [v54.846] stan nagrywania

                // [v54.660] Pojemność DT ręcznie
                let dtManual = App.Storage.getBool('ogc_dt_cap_manual', false);
                let dtManualCb = document.getElementById('ogc-set-dt-manual');
                let dtCapRow   = document.getElementById('ogc-dt-cap-row');
                let dtCapInp   = document.getElementById('ogc-set-dt-cap');
                if (dtManualCb) dtManualCb.checked = dtManual;
                if (dtCapRow)   dtCapRow.style.display = dtManual ? 'flex' : 'none';
                if (dtCapInp) {
                    dtCapInp.value = parseInt((localStorage.getItem('ogc_dt_cap') || '25000').replace(/[^0-9]/g, ''), 10) || 25000;
                    dtCapInp.oninput = () => {
                        let v = parseInt(String(dtCapInp.value).replace(/[^0-9]/g, ''), 10);
                        if (!v || v < 1) return;
                        localStorage.setItem('ogc_dt_cap', String(v));
                        localStorage.setItem('ogc_dt_cap_set', '1');
                        if (App.UI && typeof App.UI.renderStats === 'function') App.UI.renderStats();
                        App.Checklist.updateButton();
                    };
                }

                // [v54.857] Okna Ekspedycji i Zwrotu: w grze / w nowej zakładce
                {
                    const wm = App.Features.TabView.mode();
                    const wg = document.getElementById('ogc-win-game'), wt = document.getElementById('ogc-win-tab');
                    if (wg && wt) {
                        wg.checked = wm === 'game'; wt.checked = wm === 'tab';
                        wg.onchange = wt.onchange = (ev) => { if (ev.target.checked) App.Storage.setRaw(App.Features.TabView.KEY, ev.target.value); };
                    }
                }

                // ── Tryb minimalizacji ──
                let minMode    = App.Storage.getRaw('ogc_minimize_mode', 'bubble'); // 'bubble' | 'menu'
                let bubSizeRow = document.getElementById('ogc-bubble-size-row');
                let bubSizeInp = document.getElementById('ogc-set-bubble-size');

                document.getElementById('ogc-min-bubble').checked = (minMode === 'bubble');
                document.getElementById('ogc-min-menu').checked   = (minMode === 'menu');
                bubSizeRow.style.display = (minMode === 'bubble') ? 'flex' : 'none';
                bubSizeInp.value = App.Storage.getRaw('ogc_bubble_size', '42');

                document.querySelectorAll('input[name="ogc-minimize-mode"]').forEach(r => {
                    r.onchange = () => {
                        let val = r.value;
                        App.Storage.setRaw('ogc_minimize_mode', val);
                        bubSizeRow.style.display = (val === 'bubble') ? 'flex' : 'none';
                        App.Features.Launcher.applyMode();
                    };
                });
                bubSizeInp.oninput = () => {
                    let sz = Math.max(24, Math.min(80, parseInt(bubSizeInp.value) || 42));
                    App.Storage.setRaw('ogc_bubble_size', sz);
                    App.Features.Launcher.applyBubbleSize(sz);
                };

                let themeSelect = document.getElementById('ogc-set-theme-select');
                if (themeSelect) {
                    let _tv = App.Storage.getRaw('ogc_theme', 'modern');
                    if (_tv !== 'classic' && _tv !== 'modern') _tv = 'modern';
                    themeSelect.value = _tv;
                    themeSelect.onchange = (e) => window.applyOgcTheme(e.target.value);
                }

                let savedUpdate = App.Storage.getRaw('ogc_update_available');
                let updateBtn = document.getElementById('ogc-btn-update');
                if (updateBtn) {
                    if (savedUpdate && parseFloat(savedUpdate) > parseFloat(SCRIPT_VERSION)) {
                        updateBtn.innerText = '⬇️ Pobierz (' + savedUpdate + ')';
                        updateBtn.style.color = '#63e0a1'; updateBtn.style.borderColor = '#63e0a1'; updateBtn.style.background = 'rgba(99,224,161,0.1)';
                        updateBtn.onclick = () => window.open(App.Network._dlUrl(), '_blank', 'noopener');
                    } else {
                        updateBtn.innerText = 'Sprawdź aktualizacje';
                        updateBtn.style.color = '#5b9dff'; updateBtn.style.borderColor = '#5b9dff'; updateBtn.style.background = '#0b1524'; updateBtn.onclick = null;
                    }
                }

                // [v54.660] POZYCJONOWANIE — na środku ekranu, by nie zasłaniać UI gry.
                // W px (nie transform), bo drag popupów operuje na left/top.
                sp.style.display = 'block';
                sp.style.maxHeight = (window.innerHeight - 24) + 'px';
                sp.style.overflowY = 'auto';
                sp.style.transform = 'none';
                let spW = sp.offsetWidth || 248;
                let spH = sp.offsetHeight || 420;
                sp.style.left = Math.max(4, Math.round((window.innerWidth  - spW) / 2)) + 'px';
                sp.style.top  = Math.max(4, Math.round((window.innerHeight - spH) / 2)) + 'px';
            };

            const viewBtn = document.createElement('button'); viewBtn.innerText = App.State.isMiniView ? App.I18N.t('btnFull') : App.I18N.t('btnMini'); viewBtn.style.cssText = `cursor:pointer; padding:4px 6px; font-size:10px; font-weight:bold; border:1px solid #5b9dff; background-color:rgba(91,157,255,0.15); color:#a97bff; border-radius:3px; outline:none;`;

            header.style.justifyContent = 'center';

            const titleBox = document.createElement('div'); titleBox.style.pointerEvents = 'none'; titleBox.style.display = 'flex'; titleBox.style.alignItems = 'center';
            const title = document.createElement('span');
            title.innerHTML = `MultiTool <span style="color:#a97bff; font-size:10px; font-weight:600; margin-left:5px; opacity:0.85;">v${SCRIPT_VERSION}</span>${App.Env ? App.Env.badge() : ''}<span id="ogc-rec-dot" title="Nagrywanie diagnostyczne WŁĄCZONE (Ustawienia → Pamięć skryptu)" style="display:none; color:#ff4d4d; font-size:9px; margin-left:6px; font-weight:700;">● REC</span>`;
            title.style.cssText = 'color:#fff; font-weight:700; font-size:12px; letter-spacing:-0.01em;';
            title.style.marginLeft = '0';

            const serverTimeSpan = document.createElement('span');
            serverTimeSpan.id = 'ogc-server-time';
            serverTimeSpan.style.cssText = "color:#f2c14e; font-weight:500; font-size:11px; margin-left:10px; font-family:'JetBrains Mono','Fira Code','Consolas',monospace; background:rgba(242,193,78,0.1); border:1px solid rgba(242,193,78,0.2); border-radius:5px; padding:2px 7px;";
            serverTimeSpan.innerText = '--:--:--';
            serverTimeSpan.style.display = App.Storage.getBool('ogc_hide_clock', false) ? 'none' : 'inline';

            // [v54.615] Usunieto hostileBadge (alarm ataku) — zgodnosc z regulami toleracji.

            const eventBadge = document.createElement('div');
            eventBadge.id = 'ogc-event-badge';
            eventBadge.style.cssText = 'display:none;';
            App.State.ui.eventBadge = eventBadge;

            // Przycisk minimize — chowa panel do floating bubble
            const minimizeBtn = document.createElement('button');
            minimizeBtn.innerHTML = '—';
            minimizeBtn.title = 'Minimalizuj do przycisku';
            minimizeBtn.style.cssText = 'cursor:pointer; padding:2px 7px; font-size:13px; border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.05); color:#5d7188; border-radius:5px; outline:none; line-height:1; flex-shrink:0; transition:0.15s; font-family:inherit;';
            minimizeBtn.onmouseover = () => { minimizeBtn.style.color = '#fff'; minimizeBtn.style.borderColor = 'rgba(255,255,255,0.3)'; minimizeBtn.style.background = 'rgba(255,255,255,0.1)'; };
            minimizeBtn.onmouseout  = () => { minimizeBtn.style.color = '#5d7188'; minimizeBtn.style.borderColor = 'rgba(255,255,255,0.12)'; minimizeBtn.style.background = 'rgba(255,255,255,0.05)'; };

            titleBox.appendChild(title); titleBox.appendChild(serverTimeSpan);

            header.style.justifyContent = 'space-between';
            header.appendChild(titleBox);

            const headerRight = document.createElement('div');
            headerRight.id = 'ogc-header-right';
            headerRight.style.cssText = 'display:flex; align-items:center; gap:8px; flex-shrink:0;';

            // [v54.622] viewBtn i minimizeBtn zawsze widoczne (panel zawsze latajacy)
            viewBtn.style.display     = '';
            minimizeBtn.style.display = '';

            headerRight.appendChild(viewBtn);
            headerRight.appendChild(minimizeBtn);
            header.appendChild(headerRight);
            panel.appendChild(header);

            // ── Floating bubble (minimalizowany stan) ──────────────────────────
            const bubble = document.createElement('div');
            bubble.id = 'ogc-bubble';
            const savedBX = App.Storage.getRaw('ogc_bubble_x', null);
            const savedBY = App.Storage.getRaw('ogc_bubble_y', null);
            // Klamrujemy zapisaną pozycję do aktualnego viewportu
            const clampBX = savedBX ? Math.max(0, parseInt(savedBX)) + 'px' : '20px';
            const clampBY = savedBY ? Math.max(0, parseInt(savedBY)) + 'px' : '200px';
            bubble.style.cssText = `
                position:fixed;
                left:${clampBX};
                top:${clampBY};
                width:42px; height:42px;
                background:linear-gradient(135deg,#0b1524,#060c16);
                border:2px solid #5b9dff;
                border-radius:50%;
                display:none;
                align-items:center; justify-content:center;
                cursor:pointer;
                z-index:999999;
                box-shadow:0 2px 12px rgba(0,0,0,0.8);
                font-family:Verdana; font-size:10px; font-weight:bold;
                color:#8298af;
                user-select:none;
                transition: box-shadow 0.2s, border-color 0.2s;
            `;
            bubble.innerHTML = 'MT';
            bubble.title = 'Kliknij aby przywrócić panel';
            bubble.onmouseover = () => { bubble.style.borderColor = '#5b9dff'; bubble.style.boxShadow = '0 0 14px rgba(91,157,255,0.6)'; };
            bubble.onmouseout  = () => { bubble.style.borderColor = '#5b9dff'; bubble.style.boxShadow = '0 2px 12px rgba(0,0,0,0.8)'; };
            document.body.appendChild(bubble);
            App.State.ui.bubble = bubble;

            // Drag & drop dla bubble — mouse + touch
            let bDragging = false, bStartX, bStartY, bOrigX, bOrigY, bMoved = false;

            const bDragStart = (cx, cy) => {
                bDragging = true; bMoved = false;
                bStartX = cx; bStartY = cy;
                bOrigX = bubble.offsetLeft; bOrigY = bubble.offsetTop;
            };
            const bDragMove = (cx, cy) => {
                if (!bDragging) return;
                let dx = cx - bStartX, dy = cy - bStartY;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) bMoved = true;
                // [v54.55] clamp do window (bubble jest fixed)
                let nx = Math.max(0, Math.min(window.innerWidth - 44, bOrigX + dx));
                let ny = Math.max(0, Math.min(window.innerHeight - 44, bOrigY + dy));
                bubble.style.left = nx + 'px'; bubble.style.top = ny + 'px';
            };
            const bDragEnd = () => {
                if (!bDragging) return;
                bDragging = false;
                App.Storage.setRaw('ogc_bubble_x', bubble.style.left);
                App.Storage.setRaw('ogc_bubble_y', bubble.style.top);
                if (!bMoved) {
                    bubble.style.display = 'none';
                    panel.style.display = 'flex';
                    App.Storage.setRaw('ogame_panel_minimized', 'false');
                }
            };

            bubble.addEventListener('mousedown', (e) => { bDragStart(e.pageX, e.pageY); e.preventDefault(); });
            bubble.addEventListener('touchstart', (e) => { bDragStart(e.touches[0].pageX, e.touches[0].pageY); e.preventDefault(); }, { passive: false });
            document.addEventListener('mousemove', (e) => { bDragMove(e.pageX, e.pageY); });
            document.addEventListener('touchmove', (e) => { if (bDragging) { bDragMove(e.touches[0].pageX, e.touches[0].pageY); e.preventDefault(); } }, { passive: false });
            document.addEventListener('mouseup', bDragEnd);
            document.addEventListener('touchend', bDragEnd);

            // Logika minimize
            const minimizePanel = () => {
                let minMode    = App.Storage.getRaw('ogc_minimize_mode', 'bubble');
                if (minMode === 'menu') {
                    // W trybie menu — ukryj panel, zaktualizuj ikonę w menu
                    panel.style.display = 'none';
                    App.Storage.setRaw('ogame_panel_minimized', 'true');
                    let icon = document.getElementById('ogc-menu-icon');
                    if (icon) icon.style.color = '#5d7188';
                } else {
                    // Tryb bubble — klasyczne zachowanie
                    panel.style.display = 'none';
                    bubble.style.position = 'fixed';
                    bubble.style.display  = 'flex';
                    App.Storage.setRaw('ogame_panel_minimized', 'true');
                }
            };

            minimizeBtn.onclick = (e) => { e.stopPropagation(); minimizePanel(); };

            // Przywrócenie przy starcie jeśli był zminimalizowany
            if (App.Storage.getRaw('ogame_panel_minimized') === 'true') {
                let minMode    = App.Storage.getRaw('ogc_minimize_mode', 'bubble');
                if (minMode === 'menu') {
                    // W trybie menu panel jest ukryty — Launcher.setup go pokaże gdy trzeba
                    panel.style.display = 'none';
                } else {
                    panel.style.display = 'none';
                    bubble.style.display = 'flex';
                }
            }

            const toolbar = document.createElement('div');
            { const sq = document.createElement('i'); sq.id = 'ogc-state-sq'; sq.title = 'Spokój — nic pilnego'; toolbar.appendChild(sq); }      // [v54.859] kwadracik stanu
            // Przycisk Wydarzeń — toggle sekcji + link do forum
            const newsBtn = createBtn('🗞️', '#f2c14e', 'rgba(242,193,78,0.12)', 'Ukryj/pokaż: Wydarzenia i Newsy');
            newsBtn.id = 'ogc-news-toolbar-btn';
            newsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                let badge = document.getElementById('ogc-event-badge');
                // Użyj osobnego klucza dla widoczności całej sekcji
                let isHidden = App.Storage.getBool('ogc_events_hidden', false);
                let newHidden = !isHidden;
                App.Storage.setRaw('ogc_events_hidden', newHidden);
                if (badge) badge.style.display = newHidden ? 'none' : 'flex';
                // Sync podświetlenia
                newsBtn.style.borderColor = newHidden ? 'rgba(242,193,78,0.15)' : 'rgba(242,193,78,0.55)';
                newsBtn.style.background  = newHidden ? 'rgba(242,193,78,0.05)' : 'rgba(242,193,78,0.18)';
                newsBtn.style.opacity     = newHidden ? '0.45' : '1';
                App.UI.syncToolbar(); App.UI.syncPanelHeight();
            });

            toolbar.className = 'ogc-toolbar';
            toolbar.style.cssText = '';

            // [v54.646] Przycisk Floty — pokaż/ukryj sekcję listy flot
            const fleetBtn = createBtn('🚀', '#5b9dff', 'rgba(91,157,255,0.15)', 'Pokaż/ukryj: Floty');
            fleetBtn.id = 'ogc-fleet-toolbar-btn';
            fleetBtn.onmouseout = () => App.UI.syncFleetToolbarBtn();
            fleetBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // Odwiń panel, jeśli zwinięty do paska
                if (panel.classList.contains('ogc-rolled-up')) {
                    App.State.isRolledUp = false; App.Storage.setRaw('ogame_panel_rolled_up', false);
                    panel.classList.remove('ogc-rolled-up'); panel.style.minHeight = '100px'; panel.style.resize = 'both';
                }
                let newHidden = !App.Storage.getBool('ogc_hide_fleet', false);
                App.Storage.setRaw('ogc_hide_fleet', newHidden);
                if (!newHidden) App.Storage.setRaw('ogc_sec_fleet_collapsed', 'false'); // pokazując floty rozwiń body
                App.UI.applyFleetVisibility();
                let ftog = document.getElementById('ogc-fleet-toggle');
                if (ftog) ftog.innerHTML = App.Storage.getBool('ogc_sec_fleet_collapsed', false) ? '▶' : '▼';
                let cb = document.getElementById('ogc-set-hide-fleet'); if (cb) cb.checked = newHidden; // sync checkbox w ustawieniach
                App.UI.syncToolbar();
                App.UI.syncPanelHeight();
            });

            // [v54.661] Przycisk checklisty — miga pomarańczowo gdy brakuje danych, znika gdy wszystko gotowe
            const checklistBtn = createBtn('📋', '#ff9f5a', 'rgba(255,159,90,0.15)', 'Checklista konfiguracji');
            checklistBtn.id = 'ogc-checklist-btn';
            checklistBtn.style.display = 'none';
            checklistBtn.innerHTML = '📋<span class="ogc-cl-badge" style="position:absolute; top:-5px; right:-5px; background:#ff9f5a; color:#0b1524; font-size:8px; font-weight:bold; border-radius:8px; min-width:13px; height:13px; line-height:13px; text-align:center; padding:0 2px;"></span>';
            checklistBtn.onmouseout = () => {}; // nie resetuj migania przez syncToolbar
            checklistBtn.onclick = (e) => { e.stopPropagation(); App.Checklist.open(); };

            toolbar.appendChild(checklistBtn);
            toolbar.appendChild(fleetBtn);
            toolbar.appendChild(newsBtn);
            toolbar.appendChild(statsBtn); toolbar.appendChild(goalBtn); toolbar.appendChild(stratBtn);
            toolbar.appendChild(tradeBtn); toolbar.appendChild(coloBtn); toolbar.appendChild(moonBtn);
            toolbar.appendChild(expeBtn);
            toolbar.appendChild(settingsBtn);
            // [v54.647] Po zjechaniu kursora przywróć stan aktywny/szary (nie bazowy z createBtn)
            [fleetBtn, newsBtn, statsBtn, goalBtn, stratBtn, tradeBtn, coloBtn, moonBtn, settingsBtn]
                .forEach(b => { b.onmouseout = () => App.UI.syncToolbar(); });
            panel.appendChild(toolbar); panel.appendChild(eventBadge);
            App.Checklist.updateButton();

            // [v54.615] Usunieto etaBar (pasek odliczania nadlatujacego ataku) — zgodnosc z toleracja.

            const satCalcBox = document.createElement('div');
            satCalcBox.id = 'ogc-sat-calc';
            satCalcBox.style.cssText = 'display:none;';
            panel.appendChild(satCalcBox);
            App.State.ui.satCalcBox = satCalcBox;

            const tradeCalcBox = document.createElement('div');
            tradeCalcBox.id = 'ogc-trade-calc';
            tradeCalcBox.style.cssText = 'display:none; font-size:10px; flex-shrink:0; font-family:inherit;';
            tradeCalcBox.innerHTML = `
                <div class="ogc-section-header" id="ogc-trade-header" style="--ogc-strip-color:#5b9dff;">
                    <span class="ogc-sec-label" style="color:#5b9dff;">
                        <span class="ogc-sec-icon">⚖️</span> Handel 3:2:1
                    </span>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span id="tc-copy" style="cursor:pointer; color:#ff9f5a; font-size:9px; transition:0.2s;" title="Kopiuj tekst handlowy">📋 Kopiuj</span>
                        <span id="tc-clear" style="cursor:pointer; color:var(--t2,#5d7188); font-size:9px; text-decoration:underline;">${App.I18N.t('sClear')}</span>
                        <span class="ogc-section-toggle" id="ogc-trade-toggle">▼</span>
                    </div>
                </div>
                <div id="ogc-trade-body" class="ogc-section-body" style="max-height:400px;">
                <div style="padding:8px 10px;">
                <div style="display:flex; border:1px solid #0f1c2e; background:#060c16; padding:8px; border-radius:3px;">
                    <div style="flex:1; border-right:1px solid #0f1c2e; padding-right:8px;">
                        <div style="color:#ff9f5a; font-weight:bold; margin-bottom:6px; font-size:10px;">📤 ${App.I18N.t('trSell')}</div>
                        <div style="display:flex; align-items:center; margin-bottom:4px;"><span style="width:35px;color:#8298af;font-size:9px;">MET:</span><input id="tc-sm" type="text" style="width:100%; background:#060c16; color:#fff; border:1px solid #0b1524; text-align:right; font-family:monospace; font-size:10px; padding:3px; outline:none;" placeholder="0"></div>
                        <div style="display:flex; align-items:center; margin-bottom:4px;"><span style="width:35px;color:#5b9dff;font-size:9px;">KRY:</span><input id="tc-sc" type="text" style="width:100%; background:#060c16; color:#fff; border:1px solid #0b1524; text-align:right; font-family:monospace; font-size:10px; padding:3px; outline:none;" placeholder="0"></div>
                        <div style="display:flex; align-items:center;"><span style="width:35px;color:#63e0a1;font-size:9px;">DEU:</span><input id="tc-sd" type="text" style="width:100%; background:#060c16; color:#fff; border:1px solid #0b1524; text-align:right; font-family:monospace; font-size:10px; padding:3px; outline:none;" placeholder="0"></div>
                    </div>
                    <div style="flex:1; padding-left:8px;">
                        <div style="color:#63e0a1; font-weight:bold; margin-bottom:6px; font-size:10px;">📥 ${App.I18N.t('trBuy')}</div>
                        <div style="display:flex; gap:10px; margin-bottom:6px; font-size:9px;">
                            <label style="color:#8298af; cursor:pointer;"><input type="checkbox" id="tc-bm" value="m"> MET</label>
                            <label style="color:#5b9dff; cursor:pointer;"><input type="checkbox" id="tc-bc" value="c" checked> KRY</label>
                            <label style="color:#63e0a1; cursor:pointer;"><input type="checkbox" id="tc-bd" value="d" checked> DEU</label>
                        </div>
                        <div id="tc-mix-controls" style="margin-bottom:6px; overflow:hidden; box-sizing:border-box;">
                            <input type="range" id="tc-slider" min="0" max="100" value="50" style="width:100%; max-width:100%; box-sizing:border-box; cursor:ew-resize;">
                            <div id="tc-slider-label" style="font-size:9px; text-align:center; color:#8298af; margin-top:2px;">50% KRY / 50% DEU</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.02); padding:4px 6px; border-radius:2px; font-size:10px;">
                            <div id="tc-rm-box" style="display:none; color:#8298af; justify-content:space-between; margin-bottom:2px;"><span>MET:</span> <b id="tc-rm">0</b></div>
                            <div id="tc-rc-box" style="color:#5b9dff; display:flex; justify-content:space-between; margin-bottom:2px;"><span>KRY:</span> <b id="tc-rc">0</b></div>
                            <div id="tc-rd-box" style="color:#63e0a1; display:flex; justify-content:space-between;"><span>DEU:</span> <b id="tc-rd">0</b></div>
                        </div>
                    </div>
                </div>
                </div>
                </div>
            `;
            panel.appendChild(tradeCalcBox);
            App.State.ui.tradeCalcBox = tradeCalcBox;

            // [v54.547] Nagłówek sekcji Floty
            const fleetHeader = document.createElement('div');
            fleetHeader.id = 'ogc-fleet-header';
            fleetHeader.className = 'ogc-section-header';
            fleetHeader.style.cssText = '--ogc-strip-color:#5b9dff;';
            fleetHeader.innerHTML = `
                <span class="ogc-sec-label" style="color:#5b9dff;">
                    <span class="ogc-sec-icon">🚀</span> Floty
                    <span id="ogc-expe-count" style="margin-left:8px; font-size:9px; color:#5b9dff; font-weight:normal;" title="Ekspedycje dziś — z raportów (Wiadomości→Ekspedycje), zapasowo z wylotów floty. Reset o północy."></span>
                </span>
                <span class="ogc-section-toggle" id="ogc-fleet-toggle">▼</span>
            `;
            panel.appendChild(fleetHeader);

            const content = document.createElement('div');
            content.style.cssText = 'flex:1 1 auto; min-height:0; overflow-y:auto; background:transparent;';

            const statsContainer = document.createElement('div');
            statsContainer.id = 'ogc-stats-container';
            statsContainer.style.cssText = 'padding:0; font-size:11px; overflow-y:auto; display:' + (App.State.isStatsOpen ? 'block' : 'none');

            let buildOpts = `<option value="custom">-- ${App.Config.costs['custom'].name} --</option>`;
            buildOpts += `<optgroup label="🏗️ Budynki / Buildings">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'build') buildOpts += `<option value="${key}">${App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup><optgroup label="🔬 Badania / Researches">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'tech') buildOpts += `<option value="${key}">${App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup><optgroup label="🧬 Formy Życia (Budynki)">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'lf_build') buildOpts += `<option value="${key}">${(App.Config.lfNames && App.Config.lfNames[key]) || App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup><optgroup label="🧬 Formy Życia (Badania)">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'lf_tech') buildOpts += `<option value="${key}">${(App.Config.lfNames && App.Config.lfNames[key]) || App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup><optgroup label="🚀 Statki / Ships">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'ship') buildOpts += `<option value="${key}">${App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup><optgroup label="🛡️ Obrona / Defense">`;
            for (let key in App.Config.costs) if (App.Config.costs[key].type === 'defense') buildOpts += `<option value="${key}">${App.Config.costs[key].name}</option>`;
            buildOpts += `</optgroup>`;

            const goalConfig = document.createElement('div');
            goalConfig.id = 'ogc-goal-config';
            goalConfig.style.cssText = 'display:none; padding:8px 10px; border-bottom:1px solid rgba(255,159,90,0.3); background:rgba(255,159,90,0.05); font-family:inherit;';
            goalConfig.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <span style="color:#ff9f5a; font-weight:bold; font-size:10px; text-transform:uppercase;">🎯 Cel Budowy</span>
                </div>
                <div style="display:grid; grid-template-columns: 1fr 1.2fr; gap:4px; margin-bottom:4px; min-width:0;">
                    <input type="text" id="goal-search-input" placeholder="🔍 Szukaj..." style="width:100%; background:#060c16; color:#8298af; border:1px solid #0f1c2e; padding:4px; outline:none; border-radius:2px; font-size:10px; box-sizing:border-box;">
                    <select id="goal-preset" style="width:100%; background:#060c16; color:#ff9f5a; font-weight:bold; border:1px solid #0f1c2e; padding:4px; outline:none; border-radius:2px; font-size:10px; box-sizing:border-box; cursor:pointer;">
                        ${buildOpts}
                    </select>
                </div>
                <input type="text" id="goal-custom-name" placeholder="Nazwa własna / Planeta (opcjonalnie)" style="width:100%; background:#060c16; color:#fff; border:1px solid #0f1c2e; padding:4px; outline:none; border-radius:2px; font-size:10px; box-sizing:border-box; margin-bottom:4px;">
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:4px; margin-bottom:4px; background:rgba(0,0,0,0.2); border:1px solid #0f1c2e; padding:4px; border-radius:3px;" id="goal-level-box">
                    <div id="goal-from-wrap" style="display:flex; align-items:center; gap:2px; justify-content:center;">
                        <span id="goal-from-label" style="color:#8298af; font-size:9px; font-weight:bold;">Od:</span>
                        <input type="number" id="goal-lvl-from" value="1" min="0" style="width:100%; max-width:45px; background:#060c16; color:#8298af; border:1px solid #0f1c2e; padding:2px; outline:none; text-align:center; border-radius:2px; font-size:10px;">
                    </div>
                    <div id="goal-to-wrap" style="display:flex; align-items:center; gap:2px; justify-content:center;">
                        <span style="color:#8298af; font-size:9px; font-weight:bold;">Do:</span>
                        <input type="number" id="goal-lvl-to" value="2" min="1" style="width:100%; max-width:45px; background:#060c16; color:#8298af; border:1px solid #0f1c2e; padding:2px; outline:none; text-align:center; border-radius:2px; font-size:10px;">
                    </div>
                    <div id="goal-mult-wrap" style="display:flex; align-items:center; gap:2px; justify-content:center;">
                        <span style="color:#8298af; font-size:9px; font-weight:bold;">Pl(x):</span>
                        <input type="number" id="goal-multiplier" value="1" min="1" style="width:100%; max-width:40px; background:#060c16; color:#63e0a1; border:1px solid #0f1c2e; padding:2px; outline:none; text-align:center; border-radius:2px; font-size:10px;">
                    </div>
                </div>
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:4px; margin-bottom:4px;">
                    <div style="display:flex; align-items:center; background:#060c16; border:1px solid #0f1c2e; border-radius:2px; padding:2px 4px;">
                        <span style="color:#8298af; font-size:9px; font-weight:bold; margin-right:2px;">M:</span>
                        <input type="text" id="goal-target-m" value="0" style="width:100%; background:transparent; color:#8298af; border:none; text-align:right; outline:none; font-size:10px;">
                    </div>
                    <div style="display:flex; align-items:center; background:#060c16; border:1px solid #0f1c2e; border-radius:2px; padding:2px 4px;">
                        <span style="color:#5b9dff; font-size:9px; font-weight:bold; margin-right:2px;">K:</span>
                        <input type="text" id="goal-target-c" value="0" style="width:100%; background:transparent; color:#5b9dff; border:none; text-align:right; outline:none; font-size:10px;">
                    </div>
                    <div style="display:flex; align-items:center; background:#060c16; border:1px solid #0f1c2e; border-radius:2px; padding:2px 4px;">
                        <span style="color:#63e0a1; font-size:9px; font-weight:bold; margin-right:2px;">D:</span>
                        <input type="text" id="goal-target-d" value="0" style="width:100%; background:transparent; color:#63e0a1; border:none; text-align:right; outline:none; font-size:10px;">
                    </div>
                </div>
                <div id="goal-cost-preview" style="background:rgba(0,0,0,0.3); border:1px dashed #1c3450; border-radius:2px; padding:4px; margin-bottom:4px; font-size:9px; display:none;">
                    <div id="goal-cost-rows" style="max-height:50px; overflow-y:auto; margin-bottom:2px;"></div>
                    <div id="goal-cost-sum" style="border-top:1px dashed #0f1c2e; padding-top:2px;"></div>
                </div>
                <button id="goal-save-btn" style="width:100%; padding:4px; background:#0b1524; color:#ff9f5a; border:1px solid #ff9f5a; cursor:pointer; font-weight:bold; border-radius:2px; transition:0.2s; outline:none; font-size:10px;">➕ Dodaj Cel</button>
            `;

            const statsContent = document.createElement('div');
            statsContent.id = 'ogc-stats-content';
            statsContent.style.cssText = 'font-size:10px;';
            // [v54.880] Zapamiętaj obsługi zdarzeń sekcji statystyk — odpięte okna sekcji (App.Detach) dostają te same.
            App.UI._statsL = []; { const _a = statsContent.addEventListener.bind(statsContent); statsContent.addEventListener = (t, f, o) => { App.UI._statsL.push([t, f, o]); _a(t, f, o); }; }
            statsContent.addEventListener('click', (e) => {
                // [v54.674] Otwórz „Flota jako złom" — przed logiką nagłówków sekcji.
                const scrapBtn = e.target.closest('.ogc-open-scrap');
                if (scrapBtn) { e.stopPropagation(); if (App.UI.openScrapPopup) App.UI.openScrapPopup(); return; }
                // [v54.704] Przycisk ANALIZA (Imperium Surowce) → osobne okno Analiza konta (rozwój punktów).
                const anaBtn = e.target.closest('.ogc-open-expe-analiza');
                if (anaBtn) { e.stopPropagation(); if (App.UI.openAccountPopup) App.UI.openAccountPopup(); return; }
                // [v54.990] „+ Cel” (okno Ustaw cel) i „Strategie” (okno Strategii FŻ) w nagłówkach sekcji — przyciski Cele / FŻ na belce w grupach pokazują sekcje
                if (e.target.closest('.ogc-open-goalcfg')) { e.stopPropagation(); const cfg = document.getElementById('ogc-goal-config'); if (cfg) { cfg.style.display = cfg.style.display === 'block' ? 'none' : 'block'; if (cfg.style.display === 'block') cfg.scrollIntoView({ block: 'nearest' }); App.UI.syncToolbar(); } return; }
                if (e.target.closest('.ogc-open-strat')) { e.stopPropagation(); const sb = document.getElementById('ogc-strat-open-btn'); if (sb && sb.onclick) sb.onclick({ stopPropagation() {}, preventDefault() {}, target: sb }); return; }
                // [v54.548] LF category header — must check BEFORE ogc-section-header handler
                // because ogc-lf-cat-header also has class ogc-section-header
                const catHeader = e.target.closest('.ogc-lf-cat-header');
                if (catHeader) {
                    if (e.target.closest('span[onclick]')) return;
                    e.stopPropagation();
                    let cat = catHeader.getAttribute('data-cat');
                    let current = App.Storage.getBool('ogc_lf_cat_' + cat, true);
                    App.Storage.setRaw('ogc_lf_cat_' + cat, !current);
                    App.UI.renderStats();
                    return;
                }

                // [v54.543] Zwijanie sekcji Wydobycie i LF
                const secHeader = e.target.closest('.ogc-section-header');
                if (secHeader && !e.target.closest('span[onclick]')) {
                    e.stopPropagation();
                    let sec = secHeader.getAttribute('data-section');
                    let key = 'ogc_sec_' + sec + '_collapsed';
                    let isCollapsed = App.Storage.getBool(key, false);
                    App.Storage.setRaw(key, !isCollapsed);
                    // Toggle bez re-renderu — manipulacja DOM
                    let body = secHeader.nextElementSibling;
                    let toggle = secHeader.querySelector('.ogc-section-toggle');
                    if (body && body.classList.contains('ogc-section-body')) {
                        if (isCollapsed) {
                            body.classList.remove('collapsed');
                            if (toggle) toggle.innerHTML = '▼';
                        } else {
                            body.classList.add('collapsed');
                            if (toggle) toggle.innerHTML = '▶';
                        }
                    }
                    return;
                }
                const incBtn = e.target.closest('.ogc-inc-btn');
                if (incBtn) {
                    e.stopPropagation();
                    let savedInc = App.Storage.get('ogc_custom_income', {m:0,c:0,d:0});
                    document.getElementById('ogc-inc-m').value = savedInc.m ? App.Utils.formatPretty(savedInc.m) : '';
                    document.getElementById('ogc-inc-c').value = savedInc.c ? App.Utils.formatPretty(savedInc.c) : '';
                    document.getElementById('ogc-inc-d').value = savedInc.d ? App.Utils.formatPretty(savedInc.d) : '';
                    App.State.ui.incomePopup.style.display = 'block';
                    let popX = e.clientX + 15, popY = e.clientY - 15;
                    if (popX + 200 > window.innerWidth) popX = window.innerWidth - 215;
                    App.State.ui.incomePopup.style.left = popX + 'px'; App.State.ui.incomePopup.style.top = popY + 'px';
                    return;
                }

                // -> NOWE: Wywoływanie zębatki handlowej
                const ratioBtn = e.target.closest('.ogc-ratio-btn');
                if (ratioBtn) {
                    e.stopPropagation();
                    let popup = document.getElementById('ogc-ratio-popup');
                    if (!popup) {
                        popup = document.createElement('div');
                        popup.id = 'ogc-ratio-popup';
                        popup.style.cssText = 'position:fixed; display:none; z-index:9999999; background:#060c16; border:1px solid #0b1524; border-radius:10px; padding:13px; box-shadow:0 10px 34px rgba(0,0,0,0.9); width:244px; max-width:calc(100vw - 16px); box-sizing:border-box; color:#dce9f6; font-family:"Inter","Segoe UI",system-ui,sans-serif; font-size:11px;';
                        popup.innerHTML = `
                            <div style="background:#060c16; border:1px solid #0f1c2e; border-radius:3px; padding:6px; margin-bottom:8px; text-align:center;">
                                <div style="margin-bottom:4px; font-size:11px; color:#5b9dff; font-weight:bold;">Przelicznik handlowy</div>
                                <div style="font-size:9px; color:#8298af; margin-bottom:8px;">(Możesz używać kropki lub przecinka, np. 2,5)</div>
                                <div style="font-size:9px; color:#ff9f5a; margin-bottom:8px; text-align:left; padding:3px 4px; background:rgba(255,159,90,0.08); border-radius:2px;">
                                    ★ = surowiec bazowy (punkt odniesienia)
                                </div>
                                <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center;">
                                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                                        <input type="radio" name="ogc-rat-base" id="ogc-base-m" value="m" style="accent-color:#ff9f5a; cursor:pointer;">
                                        <span style="color:#ff9f5a; font-size:10px;" title="Ustaw MET jako bazę">★</span>
                                        <span style="color:#8298af; width:26px;">MET:</span>
                                    </label>
                                    <input type="text" id="ogc-rat-m" style="width:120px; background:#060c16; color:#8298af; border:1px solid #000; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                                <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center;">
                                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                                        <input type="radio" name="ogc-rat-base" id="ogc-base-c" value="c" style="accent-color:#ff9f5a; cursor:pointer;">
                                        <span style="color:#ff9f5a; font-size:10px;" title="Ustaw KRY jako bazę">★</span>
                                        <span style="color:#5b9dff; width:26px;">KRY:</span>
                                    </label>
                                    <input type="text" id="ogc-rat-c" style="width:120px; background:#060c16; color:#5b9dff; border:1px solid #000; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <label style="display:flex; align-items:center; gap:4px; cursor:pointer;">
                                        <input type="radio" name="ogc-rat-base" id="ogc-base-d" value="d" style="accent-color:#ff9f5a; cursor:pointer;">
                                        <span style="color:#ff9f5a; font-size:10px;" title="Ustaw DEU jako bazę">★</span>
                                        <span style="color:#63e0a1; width:26px;">DEU:</span>
                                    </label>
                                    <input type="text" id="ogc-rat-d" style="width:120px; background:#060c16; color:#63e0a1; border:1px solid #000; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                            </div>
                            <div style="background:#060c16; border:1px solid #13233a; border-radius:3px; padding:6px; margin-bottom:8px;">
                                <div style="font-size:10px; color:#ff9f5a; font-weight:bold; margin-bottom:6px; text-align:center;">🔒 Rezerwa FS (nie handluj tym)</div>
                                <div style="font-size:9px; color:#5d7188; margin-bottom:6px; text-align:center;">Surowce zarezerwowane np. na flotę<br>Obsługuje: 1k · 1kk · 1g · 1.5kk</div>
                                <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center;">
                                    <span style="color:#8298af; width:30px; text-align:left;">MET:</span>
                                    <input type="text" id="ogc-res-m" placeholder="0" style="width:130px; background:#060c16; color:#8298af; border:1px solid #13233a; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                                <div style="display:flex; justify-content:space-between; margin-bottom:4px; align-items:center;">
                                    <span style="color:#5b9dff; width:30px; text-align:left;">KRY:</span>
                                    <input type="text" id="ogc-res-c" placeholder="0" style="width:130px; background:#060c16; color:#5b9dff; border:1px solid #13233a; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    <span style="color:#63e0a1; width:30px; text-align:left;">DEU:</span>
                                    <input type="text" id="ogc-res-d" placeholder="0" style="width:130px; background:#060c16; color:#63e0a1; border:1px solid #13233a; text-align:right; border-radius:2px; outline:none; padding:3px; font-family:monospace;">
                                </div>
                            </div>
                            <div style="display:flex; justify-content:space-between;">
                                <button id="ogc-rat-cancel" style="background:#0f1c2e; color:#fff; border:1px solid #000; border-radius:3px; padding:4px 8px; cursor:pointer; font-size:10px;">Anuluj</button>
                                <button id="ogc-rat-save" style="background:#13233a; color:#63e0a1; border:1px solid #000; border-radius:3px; padding:4px 8px; cursor:pointer; font-weight:bold; font-size:10px;">Zapisz</button>
                            </div>
                        `;
                        document.body.appendChild(popup);

                        document.getElementById('ogc-rat-cancel').onclick = () => popup.style.display = 'none';
                        document.getElementById('ogc-rat-save').onclick = () => {
                            let parseRat = (val) => { let v = parseFloat((val||'').toString().replace(/,/g, '.')); return (isNaN(v) || v <= 0) ? 0 : v; };
                            let m = parseRat(document.getElementById('ogc-rat-m').value) || 3;
                            let c = parseRat(document.getElementById('ogc-rat-c').value) || 2;
                            let d = parseRat(document.getElementById('ogc-rat-d').value) || 1;
                            let base = document.querySelector('input[name="ogc-rat-base"]:checked')?.value || 'm';
                            App.Storage.set('ogc_trade_ratio', {m, c, d});
                            App.Storage.setRaw('ogc_trade_base', base);
                            // Rezerwa FS
                            let resM = App.Utils.parseInput(document.getElementById('ogc-res-m').value) || 0;
                            let resC = App.Utils.parseInput(document.getElementById('ogc-res-c').value) || 0;
                            let resD = App.Utils.parseInput(document.getElementById('ogc-res-d').value) || 0;
                            App.Storage.set('ogc_fs_reserve', {m: resM, c: resC, d: resD});
                            if (resM > 0) document.getElementById('ogc-res-m').value = App.Utils.formatPretty(resM);
                            if (resC > 0) document.getElementById('ogc-res-c').value = App.Utils.formatPretty(resC);
                            if (resD > 0) document.getElementById('ogc-res-d').value = App.Utils.formatPretty(resD);
                            popup.style.display = 'none';
                            App.UI.renderStats();
                        };

                        // Auto-format po wyjściu z pola rezerwy
                        ['ogc-res-m', 'ogc-res-c', 'ogc-res-d'].forEach(id => {
                            document.getElementById(id).addEventListener('blur', function() {
                                let v = App.Utils.parseInput(this.value);
                                this.value = v > 0 ? App.Utils.formatPretty(v) : '';
                            });
                        });
                    }

                    let saved = App.Storage.get('ogc_trade_ratio', {m:3, c:2, d:1});
                    document.getElementById('ogc-rat-m').value = saved.m;
                    document.getElementById('ogc-rat-c').value = saved.c;
                    document.getElementById('ogc-rat-d').value = saved.d;
                    let savedBase = App.Storage.getRaw('ogc_trade_base', 'm');
                    let baseRadio = document.getElementById('ogc-base-' + savedBase);
                    if (baseRadio) baseRadio.checked = true;
                    let savedRes = App.Storage.get('ogc_fs_reserve', {m:0, c:0, d:0});
                    document.getElementById('ogc-res-m').value = savedRes.m > 0 ? App.Utils.formatPretty(savedRes.m) : '';
                    document.getElementById('ogc-res-c').value = savedRes.c > 0 ? App.Utils.formatPretty(savedRes.c) : '';
                    document.getElementById('ogc-res-d').value = savedRes.d > 0 ? App.Utils.formatPretty(savedRes.d) : '';

                    App.UI.positionPopup(popup, {
                        anchor: ratioBtn, dx: 20, dy: -15,
                        ogame: 'center-panel', fallbackW: 262, fallbackH: 340
                    });
                    return;
                }

                const editGoalBtn = e.target.closest('.ogc-edit-goal-btn');
                if (editGoalBtn) {
                    e.stopPropagation(); let idx = parseInt(editGoalBtn.getAttribute('data-idx'));
                    let goals = App.Storage.get('ogc_goals', []);
                    if(idx >= 0 && idx < goals.length) {
                        let target = goals[idx];
                        document.getElementById('goal-preset').value = target.preset;
                        document.getElementById('goal-lvl-from').value = target.lF;
                        document.getElementById('goal-lvl-to').value = target.lT;
                        document.getElementById('goal-multiplier').value = target.multiplier || 1;
                        let match = target.name.match(/\[(.*?)\]/);
                        document.getElementById('goal-custom-name').value = match ? match[1] : '';

                        if (target.preset === 'custom') {
                            document.getElementById('goal-target-m').value = target.m;
                            document.getElementById('goal-target-c').value = target.c;
                            document.getElementById('goal-target-d').value = target.d;
                        }

                        let saveBtn = document.getElementById('goal-save-btn');
                        saveBtn.setAttribute('data-edit-idx', idx);
                        saveBtn.innerText = '💾 Zapisz Zmiany';
                        saveBtn.style.background = '#5b9dff'; saveBtn.style.borderColor = '#5b9dff'; saveBtn.style.color = '#5b9dff';
                        document.getElementById('ogc-goal-config').style.display = 'block';
                        let _gp = document.getElementById('goal-preset');
                        _gp.dataset.suppressFill = '1';   // [v54.705] nie nadpisuj zapisanych poziomów bieżącą planetą
                        _gp.dispatchEvent(new Event('change'));
                    }
                    return;
                }
                const goGoal = e.target.closest('.ogc-goal-go');      // [v54.868] klik w nazwę celu → karta z tym budynkiem / badaniem (na planecie celu z Zwrotu)
                if (goGoal) { e.stopPropagation(); const g = (App.Storage.get('ogc_goals', []) || [])[parseInt(goGoal.getAttribute('data-idx'), 10)]; if (g && App.GoalPlus) App.GoalPlus.goGoal(g); else if (g && App.Features.Amort) App.Features.Amort.goTo(App.Features.Amort.goalTarget(g)); return; }
                const delGoalBtn = e.target.closest('.ogc-del-goal-btn');
                if (delGoalBtn) {
                    e.stopPropagation(); let idx = parseInt(delGoalBtn.getAttribute('data-idx'));
                    let goals = App.Storage.get('ogc_goals', []);
                    if(idx >= 0 && idx < goals.length) { goals.splice(idx, 1); App.Storage.set('ogc_goals', goals); App.UI.renderStats(); }
                    return;
                }
                const buffsToggle = e.target.closest('.ogc-buffs-toggle');
                if (buffsToggle) {
                    e.stopPropagation();
                    App.Storage.set('ogc_buffs_open', !App.Storage.getBool('ogc_buffs_open', false));
                    App.UI.renderStats();
                    return;
                }
                const planChip = e.target.closest('.ogc-plan-chip');
                if (planChip) {
                    e.stopPropagation();
                    let pm = planChip.getAttribute('data-plan');
                    if (pm === 'wait' || pm === 'trade' || pm === 'packs') { App.Storage.setRaw('ogc_plan_mode', pm); App.UI.renderStats(); }
                    return;
                }
                const tradeToggle = e.target.closest('.ogc-trade-detail-toggle');
                if (tradeToggle) {
                    e.stopPropagation();
                    App.Storage.set('ogc_trade_detail_open', !App.Storage.getBool('ogc_trade_detail_open', false));
                    App.UI.renderStats();
                    return;
                }
                const collapseBtn = e.target.closest('.ogc-collapse-goal-btn');
                if (collapseBtn) {
                    e.stopPropagation();
                    let idx = parseInt(collapseBtn.getAttribute('data-idx'), 10), g = (App.Storage.get('ogc_goals', []) || [])[idx];
                    let collapsed = App.Storage.get('ogc_goals_collapsed', {}) || {}, ck = App.UI.goalKey(g);   // [v54.865] klucz = sam cel, nie numer pozycji
                    if (!ck) return;
                    collapsed[ck] = !collapsed[ck];
                    App.Storage.set('ogc_goals_collapsed', collapsed);
                    App.UI.renderStats();
                    return;
                }
                const btn = e.target.closest('[data-action]');
                if (!btn) return;
                const action = btn.dataset.action;
                if (action === 'toggle-planets') { App.Storage.setRaw('ogc_planets_collapsed', !App.Storage.getBool('ogc_planets_collapsed', false)); App.UI.renderStats(); }
                else if (action === 'clear-planets') { App.Storage.set('ogc_planet_resources', {}); App.Features.Passive.rebuildEmpireTotals(); App.UI.renderStats(); }
                else if (action === 'refresh-empire') {
                    if (App.Features.Passive._empireFetching) return;
                    App.State._empireRefreshing = true; App.UI.renderStats();
                    App.Features.Passive.fetchEmpireResources(true).finally(() => {
                        App.State._empireRefreshing = false;
                        App.UI.renderStats();
                        if (App.State._empireRefreshError) setTimeout(() => { App.State._empireRefreshError = false; App.UI.renderStats(); }, 7000);
                    });
                }
            });

            statsContent.addEventListener('dragstart', (e) => {
                const goalEl = e.target.closest('.ogc-goal-item'); if (!goalEl) return;
                // Blokuj drag gdy klikasz w przycisk (collapse, edit, delete)
                if (e.target.closest('button')) { e.preventDefault(); return; }
                App.State.isGoalDragging = true; App.State.draggedGoalElement = goalEl;
                e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', goalEl.dataset.goalIdx);
                setTimeout(() => { goalEl.style.opacity = '0.4'; }, 0);
            });
            statsContent.addEventListener('dragover', (e) => {
                e.preventDefault(); const targetGoal = e.target.closest('.ogc-goal-item');
                if (targetGoal && targetGoal !== App.State.draggedGoalElement) {
                    e.dataTransfer.dropEffect = 'move'; const bounding = targetGoal.getBoundingClientRect();
                    if (e.clientY - bounding.top > bounding.height / 2) { targetGoal.classList.add('drag-over-bottom'); targetGoal.classList.remove('drag-over-top'); }
                    else { targetGoal.classList.add('drag-over-top'); targetGoal.classList.remove('drag-over-bottom'); }
                }
            });
            statsContent.addEventListener('dragleave', (e) => { const targetGoal = e.target.closest('.ogc-goal-item'); if (targetGoal && targetGoal !== App.State.draggedGoalElement) { targetGoal.classList.remove('drag-over-top', 'drag-over-bottom'); } });
            statsContent.addEventListener('drop', (e) => {
                e.preventDefault(); const targetGoal = e.target.closest('.ogc-goal-item');
                if (targetGoal && targetGoal !== App.State.draggedGoalElement) {
                    targetGoal.classList.remove('drag-over-top', 'drag-over-bottom');
                    let insertAfter = e.clientY - targetGoal.getBoundingClientRect().top > targetGoal.getBoundingClientRect().height / 2;
                    let draggedIdx = parseInt(App.State.draggedGoalElement.dataset.goalIdx), targetIdx = parseInt(targetGoal.dataset.goalIdx);
                    let goals = App.Storage.get('ogc_goals', []);
                    if (draggedIdx >= 0 && draggedIdx < goals.length) {
                        let draggedItem = goals.splice(draggedIdx, 1)[0];
                        if (draggedIdx < targetIdx) targetIdx--;
                        goals.splice(insertAfter ? targetIdx + 1 : targetIdx, 0, draggedItem);
                        App.Storage.set('ogc_goals', goals); App.UI.renderStats();
                    }
                }
            });
            statsContent.addEventListener('dragend', (e) => {
                App.State.isGoalDragging = false;
                if (App.State.draggedGoalElement) App.State.draggedGoalElement.style.opacity = '1';
                App.State.draggedGoalElement = null;
                document.querySelectorAll('.ogc-goal-item').forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
            });

            // [v54.861] Przeciąganie bloków Imperium Surowce (mysz + długie przytrzymanie na dotyku), jak grupy lotów w zakładce Floty.
            {
                const marks = () => document.querySelectorAll('.ogc-imp-block').forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
                const mark = (el, y) => { marks(); const b = el.getBoundingClientRect(), after = y - b.top > b.height / 2; el.classList.add(after ? 'drag-over-bottom' : 'drag-over-top'); return after; };
                const move = (key, targetKey, after) => {
                    if (!key || !targetKey || key === targetKey) return;
                    const cur = Array.from(document.querySelectorAll('.ogc-imp-block')).map(el => el.dataset.impKey);
                    let order = App.Storage.get('ogc_imp_order', []); if (!Array.isArray(order)) order = [];
                    cur.forEach(k => { if (order.indexOf(k) < 0) order.push(k); }); ['sum', 'ip', 'buffs'].forEach(k => { if (order.indexOf(k) < 0) order.push(k); });
                    order.splice(order.indexOf(key), 1); order.splice(order.indexOf(targetKey) + (after ? 1 : 0), 0, key);
                    App.Storage.set('ogc_imp_order', order);
                };
                const done = () => { const d = App.State._impDrag; App.State._impDrag = null; marks(); if (d && d.el) d.el.style.opacity = '1'; App.UI.renderStats(); };
                statsContent.addEventListener('dragstart', (e) => {
                    const el = e.target.closest && e.target.closest('.ogc-imp-block'); if (!el) return;
                    if (e.target.closest('button, a, input, select, [data-action]')) { e.preventDefault(); return; }
                    App.State._impDrag = { el: el, key: el.dataset.impKey }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'imp:' + el.dataset.impKey);
                    setTimeout(() => { el.style.opacity = '0.4'; }, 0);
                });
                statsContent.addEventListener('dragover', (e) => { const d = App.State._impDrag; if (!d) return; const t = e.target.closest && e.target.closest('.ogc-imp-block'); if (t && t !== d.el) { e.preventDefault(); d.after = mark(t, e.clientY); d.over = t; } });
                statsContent.addEventListener('drop', (e) => { const d = App.State._impDrag; if (!d) return; e.preventDefault(); const t = e.target.closest && e.target.closest('.ogc-imp-block'); if (t && t !== d.el) move(d.key, t.dataset.impKey, mark(t, e.clientY)); });
                statsContent.addEventListener('dragend', () => { if (App.State._impDrag) done(); });
                statsContent.addEventListener('touchstart', (e) => {
                    if (e.touches.length !== 1) return; const h = e.target.closest && e.target.closest('.ogc-imp-block'); if (!h || e.target.closest('button, a, input, select, [data-action]')) return;
                    const t = e.touches[0]; App.State._impTouch = { el: h, key: h.dataset.impKey, x: t.clientX, y: t.clientY, readyAt: Date.now() + (e.target.closest('.ogc-imp-handle') ? 0 : 180), dragging: false, over: null };
                }, { passive: true });
                statsContent.addEventListener('touchmove', (e) => {
                    const d = App.State._impTouch; if (!d || e.touches.length !== 1) return; const t = e.touches[0], dx = t.clientX - d.x, dy = t.clientY - d.y;
                    if (!d.dragging) {
                        if (Date.now() < d.readyAt) { if (Math.abs(dx) > 8 || Math.abs(dy) > 8) App.State._impTouch = null; return; }
                        if (Math.abs(dy) > 6 && Math.abs(dy) >= Math.abs(dx)) { d.dragging = true; App.State._impDrag = { el: d.el, key: d.key }; d.el.style.opacity = '0.4'; } else return;
                    }
                    e.preventDefault(); const o = document.elementFromPoint(t.clientX, t.clientY), ob = o && o.closest ? o.closest('.ogc-imp-block') : null;
                    if (ob && ob !== d.el) { d.after = mark(ob, t.clientY); d.over = ob; } else { marks(); d.over = null; }
                }, { passive: false });
                const tEnd = () => { const d = App.State._impTouch; App.State._impTouch = null; if (!d || !d.dragging) return; if (d.over) move(d.key, d.over.dataset.impKey, d.after); done(); };
                statsContent.addEventListener('touchend', tEnd); statsContent.addEventListener('touchcancel', () => { const d = App.State._impTouch; App.State._impTouch = null; if (d && d.dragging) done(); });
            }

            statsContainer.appendChild(goalConfig); statsContainer.appendChild(statsContent);
            panel.appendChild(content); panel.appendChild(statsContainer);

            App.State.ui.panel = panel; App.State.ui.header = header; App.State.ui.content = content; App.State.ui.fleetHeader = fleetHeader;
            App.State.ui.statsContainer = statsContainer; App.State.ui.title = title; App.State.ui.serverTimeSpan = serverTimeSpan;

            if (App.State.isRolledUp) {
                panel.classList.add('ogc-rolled-up');
                content.style.display = 'none'; statsContainer.style.display = 'none';
                panel.style.minHeight = '0px'; panel.style.resize = 'none';
            }

            const oldPanel = document.getElementById('customOgamePanelFull');
            if (oldPanel) oldPanel.remove();
            document.body.appendChild(panel);

            // [v54.653] Klamp pozycji do viewportu — na wąskich ekranach (mobile) zapisane left/top
            //   mogłoby wypchnąć panel poza ekran (poziomy scroll, ucięta prawa krawędź). Po zmierzeniu
            //   korygujemy left/top tak, by panel zawsze był w całości widoczny.
            requestAnimationFrame(() => {
                try {
                    let r = panel.getBoundingClientRect();
                    let curX = parseFloat(panel.style.left) || 0, curY = parseFloat(panel.style.top) || 0;
                    let maxX = Math.max(6, window.innerWidth - r.width - 6);
                    let maxY = Math.max(6, window.innerHeight - 40); // zostaw widoczny choć nagłówek
                    let nx = Math.max(6, Math.min(curX, maxX));
                    let ny = Math.max(6, Math.min(curY, maxY));
                    if (nx !== curX) panel.style.left = nx + 'px';
                    if (ny !== curY) panel.style.top = ny + 'px';
                } catch (e) {}
            });

            // ResizeObserver — disconnect previous instance before creating new one
            if (App.State._resizeObs) { try { App.State._resizeObs.disconnect(); } catch(e) {} }
            App.State._resizeObs = new ResizeObserver(() => {
                if (!App.State.isRolledUp) {
                    App.Storage.setRaw('ogame_panel_width', panel.style.width);
                    App.Storage.setRaw('ogame_panel_height', panel.style.height);
                }
            });
            App.State._resizeObs.observe(panel);

            statsBtn.addEventListener('click', (e) => {
                e.stopPropagation();

                // Automatyczne odwijanie okna
                if (panel.classList.contains('ogc-rolled-up')) {
                    App.State.isRolledUp = false;
                    App.Storage.setRaw('ogame_panel_rolled_up', false);
                    panel.classList.remove('ogc-rolled-up');
                    let c = App.State.ui.content; if(c) c.style.display = App.Storage.getBool('ogc_sec_fleet_collapsed', false) ? 'none' : 'block';
                    panel.style.minHeight = '100px'; panel.style.resize = 'both';
                }

                App.State.isStatsOpen = statsContainer.style.display !== 'block';
                App.Storage.setRaw('ogame_stats_open', App.State.isStatsOpen);
                statsContainer.style.display = App.State.isStatsOpen ? 'block' : 'none';
                if (App.State.isStatsOpen) App.UI.renderStats();
                App.UI.syncToolbar(); App.UI.syncPanelHeight();
            });

            goalBtn.addEventListener('click', (e) => {
                e.stopPropagation();

                // Automatyczne odwijanie okna
                if (panel.classList.contains('ogc-rolled-up')) {
                    App.State.isRolledUp = false;
                    App.Storage.setRaw('ogame_panel_rolled_up', false);
                    panel.classList.remove('ogc-rolled-up');
                    let c = App.State.ui.content; if(c) c.style.display = App.Storage.getBool('ogc_sec_fleet_collapsed', false) ? 'none' : 'block';
                    panel.style.minHeight = '100px'; panel.style.resize = 'both';
                }

                let cfg = document.getElementById('ogc-goal-config');
                if (cfg) {
                    let isVisible = cfg.style.display === 'block'; cfg.style.display = isVisible ? 'none' : 'block';
                    let isStatsOpenNow = App.State.ui.statsContainer.style.display === 'block';
                    if (!isVisible && !isStatsOpenNow) statsBtn.click();
                    if (!isVisible) {
                        let saveBtn = document.getElementById('goal-save-btn');
                        saveBtn.removeAttribute('data-edit-idx'); saveBtn.innerText = '➕ Dodaj Cel';
                        saveBtn.style.background = '#0b1524'; saveBtn.style.borderColor = '#ff9f5a'; saveBtn.style.color = '#ff9f5a';
                        let nameInput = document.getElementById('goal-custom-name');
                        if (nameInput && nameInput.value.trim() === '') {
                            let metaName = document.querySelector('meta[name="ogame-planet-name"]');
                            if (metaName) nameInput.value = metaName.getAttribute('content') || '';
                        }
                    }
                }
                App.UI.syncToolbar(); App.UI.syncPanelHeight();
            });

            viewBtn.addEventListener('click', () => {
                App.State.isMiniView = !App.State.isMiniView; App.Storage.setRaw('ogame_panel_mini_view', App.State.isMiniView);
                panel.style.width = App.State.isMiniView ? '350px' : '580px'; panel.style.height = 'auto'; panel.style.minWidth = App.State.isMiniView ? '280px' : '400px';
                App.Storage.setRaw('ogame_panel_width', panel.style.width); App.Storage.setRaw('ogame_panel_height', 'auto');
                viewBtn.innerText = App.State.isMiniView ? App.I18N.t('btnFull') : App.I18N.t('btnMini');
                title.innerText = 'MultiTool';
                App.Core.engine(true);
            });

            document.addEventListener('keydown', (e) => {
                if (e.target.matches('input,textarea,select,[contenteditable]')) return;
                if (e.shiftKey && e.key === 'F') { let p = App.State.ui.panel; if (p) p.style.visibility = (p.style.visibility === 'hidden') ? 'visible' : 'hidden'; }
            });

            let _idleTimer = null;
            const floaters = [App.State.ui.panel, App.State.ui.bubble, App.State.ui.stratPopup, App.State.ui.incomePopup, App.State.ui.settingsPopup, App.State.ui.customCalendar, App.State.ui.dialogBox, App.State.ui.coloPopup, App.State.ui.moonCalcPopup];
            floaters.forEach(el => {
                if (!el) return;
                el.addEventListener('mouseenter', () => { clearTimeout(_idleTimer); floaters.forEach(f => { if (f) f.style.opacity = '1'; }); });
                el.addEventListener('mouseleave', () => {
                    if (!App.Storage.getBool('ogc_auto_opacity', true)) return;
                    _idleTimer = setTimeout(() => { if (!App.State.isDragging && !App.State.isStratDragging) { floaters.forEach(f => { if (f) f.style.opacity = '0.18'; }); } }, 5000);
                });
            });

            App.UI.setupDragAndDrop();
            App.UI.setupModalsEvents();
            App.UI.setupGoalCalculator();

            // [v54.543] Toggle sekcji Floty
            const _fleetToggleBtn = document.getElementById('ogc-fleet-toggle');
            const _fleetHeader = document.getElementById('ogc-fleet-header');
            if (_fleetHeader) {
                _fleetHeader.addEventListener('click', (e) => {
                    e.stopPropagation();
                    let isCollapsed = App.Storage.getBool('ogc_sec_fleet_collapsed', false);
                    App.Storage.setRaw('ogc_sec_fleet_collapsed', !isCollapsed);
                    content.style.display = isCollapsed ? '' : 'none';
                    if (_fleetToggleBtn) _fleetToggleBtn.innerHTML = isCollapsed ? '▼' : '▶';
                });
                // Przywróć stan przy starcie
                if (App.Storage.getBool('ogc_sec_fleet_collapsed', false)) {
                    content.style.display = 'none';
                    if (_fleetToggleBtn) _fleetToggleBtn.innerHTML = '▶';
                }
            }
            // [v54.566] Pełne ukrycie sekcji flot (nagłówek + body) wg ogc_hide_fleet
            App.UI.applyFleetVisibility();
            App.UI.syncToolbar();
            App.UI.syncPanelHeight();

            const tSellM = document.getElementById('tc-sm'), tSellC = document.getElementById('tc-sc'), tSellD = document.getElementById('tc-sd');
            const tBuyM = document.getElementById('tc-bm'), tBuyC = document.getElementById('tc-bc'), tBuyD = document.getElementById('tc-bd');
            const tSlider = document.getElementById('tc-slider');

            const updateTrade = () => {
                let m = App.Utils.parseInput(tSellM.value), c = App.Utils.parseInput(tSellC.value), d = App.Utils.parseInput(tSellD.value);
                let totalMU = m + (c * 1.5) + (d * 3);
                let chks = [tBuyM, tBuyC, tBuyD].filter(el => el.checked);
                if (chks.length > 2) { tBuyD.checked = false; chks = [tBuyM, tBuyC]; }
                document.getElementById('tc-rm-box').style.display = tBuyM.checked ? 'flex' : 'none';
                document.getElementById('tc-rc-box').style.display = tBuyC.checked ? 'flex' : 'none';
                document.getElementById('tc-rd-box').style.display = tBuyD.checked ? 'flex' : 'none';
                let rates = { 'tc-bm': 1, 'tc-bc': 1.5, 'tc-bd': 3 };

                if (chks.length === 0) {
                    document.getElementById('tc-mix-controls').style.display = 'none';
                    document.getElementById('tc-rm').innerText = '0'; document.getElementById('tc-rc').innerText = '0'; document.getElementById('tc-rd').innerText = '0';
                } else if (chks.length === 1) {
                    document.getElementById('tc-mix-controls').style.display = 'none';
                    let res = chks[0], amt = Math.floor(totalMU / rates[res.id]);
                    document.getElementById(res.id.replace('b', 'r')).innerText = App.Utils.formatPretty(amt);
                } else if (chks.length === 2) {
                    document.getElementById('tc-mix-controls').style.display = 'block';
                    let p1 = parseInt(tSlider.value), p2 = 100 - p1;
                    let id1 = chks[0].id, id2 = chks[1].id;
                    let n1 = id1==='tc-bm'?'MET':id1==='tc-bc'?'KRY':'DEU', n2 = id2==='tc-bm'?'MET':id2==='tc-bc'?'KRY':'DEU';
                    document.getElementById('tc-slider-label').innerText = `${p1}% ${n1} / ${p2}% ${n2}`;
                    let amt1 = Math.floor((totalMU * (p1/100)) / rates[id1]), amt2 = Math.floor((totalMU * (p2/100)) / rates[id2]);
                    document.getElementById(id1.replace('b', 'r')).innerText = App.Utils.formatPretty(amt1);
                    document.getElementById(id2.replace('b', 'r')).innerText = App.Utils.formatPretty(amt2);
                }
            };

            [tSellM, tSellC, tSellD, tBuyM, tBuyC, tBuyD, tSlider].forEach(el => el.addEventListener('input', updateTrade));
            document.getElementById('tc-clear').onclick = () => { tSellM.value = ''; tSellC.value = ''; tSellD.value = ''; updateTrade(); };

            document.getElementById('tc-copy').onclick = (e) => {
                let mS = App.Utils.parseInput(tSellM.value), cS = App.Utils.parseInput(tSellC.value), dS = App.Utils.parseInput(tSellD.value);
                let sellP = [];
                if(mS>0) sellP.push(App.Utils.formatPretty(mS) + " Metalu");
                if(cS>0) sellP.push(App.Utils.formatPretty(cS) + " Kryształu");
                if(dS>0) sellP.push(App.Utils.formatPretty(dS) + " Deuteru");

                let mB = tBuyM.checked ? parseInt(document.getElementById('tc-rm').innerText.replace(/\./g,'')) : 0;
                let cB = tBuyC.checked ? parseInt(document.getElementById('tc-rc').innerText.replace(/\./g,'')) : 0;
                let dB = tBuyD.checked ? parseInt(document.getElementById('tc-rd').innerText.replace(/\./g,'')) : 0;

                let buyP = [];
                if(mB>0) buyP.push(App.Utils.formatPretty(mB) + " Metalu");
                if(cB>0) buyP.push(App.Utils.formatPretty(cB) + " Kryształu");
                if(dB>0) buyP.push(App.Utils.formatPretty(dB) + " Deuteru");

                if(sellP.length === 0 || buyP.length === 0) return;
                let text = "Sprzedam " + sellP.join(" i ") + " za " + buyP.join(" i ");
                navigator.clipboard.writeText(text).then(() => {
                    let btn = document.getElementById('tc-copy'); let orig = btn.innerHTML;
                    btn.innerHTML = '✓ Skopiowano'; btn.style.color = '#63e0a1';
                    setTimeout(() => { btn.innerHTML = orig; btn.style.color = '#ff9f5a'; }, 1500);
                });
            };

            setTimeout(() => {
                let docWidth = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth);
                let docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
                let currentX = parseInt(panel.style.left) || 0, currentY = parseInt(panel.style.top) || 0;
                if (currentX + panel.offsetWidth > docWidth) panel.style.left = Math.max(0, docWidth - panel.offsetWidth) + 'px';
                if (currentY + panel.offsetHeight > docHeight) panel.style.top = Math.max(0, docHeight - panel.offsetHeight) + 'px';
            }, 1000);
        },
        dialog: function(msg, title = '⚠️ Informacja', borderColor = '#8298af') {
            const customDialogBox = App.State.ui.dialogBox; if (!customDialogBox) return;
            customDialogBox.removeAttribute('data-ogc-kind'); // domyślnie zwykły dialog (nie monit IE)
            document.getElementById('ogc-dialog-title').innerHTML = title; document.getElementById('ogc-dialog-title').style.color = borderColor;
            customDialogBox.style.borderColor = borderColor; document.getElementById('ogc-dialog-msg').innerHTML = msg;
            const btnContainer = document.getElementById('ogc-dialog-buttons'); btnContainer.innerHTML = '';
            let btnOK = document.createElement('button');
            btnOK.type = 'button'; // [v54.805] zapobiega ewentualnemu przechwyceniu jako submit, gdyby element trafił w kontekst <form> strony gry
            btnOK.innerText = 'ZROZUMIANO';
            btnOK.style.cssText = `background:#0b1524; color:${borderColor}; border:1px solid ${borderColor}; border-radius:3px; padding:6px 20px; cursor:pointer; font-weight:bold; font-size:11px; transition:0.2s; position:relative; z-index:2; pointer-events:auto;`;
            btnOK.onmouseover = () => btnOK.style.background = 'rgba(255,255,255,0.1)'; btnOK.onmouseout = () => btnOK.style.background = '#0b1524';
            const closeDialog = () => { customDialogBox.style.display = 'none'; document.removeEventListener('keydown', escHandler, true); };
            btnOK.onclick = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } closeDialog(); };
            // [v54.805] FIX: „ZROZUMIANO" bywał niereaktywny — najpewniej element strony gry z bardzo wysokim
            //   z-index nakładał się na okno i przechwytywał klik, zanim dotarł do przycisku. Naprawiono na kilku
            //   frontach naraz: (1) z-index okna i przycisku podniesiony do praktycznego maksimum CSS, żeby nic
            //   nie mogło się nad nim znaleźć, (2) explicit pointer-events:auto, (3) dodatkowa droga zamknięcia
            //   klawiszem Escape — działa nawet gdyby jakiś element nadal blokował klik myszą.
            customDialogBox.style.zIndex = '2147483647';
            const escHandler = (e) => { if (e.key === 'Escape' && customDialogBox.style.display !== 'none') { e.preventDefault(); closeDialog(); } };
            document.addEventListener('keydown', escHandler, true);
            btnContainer.appendChild(btnOK); customDialogBox.style.display = 'flex';
        },
        // ── [v54.660] Powiadomienia systemowe (Notification API) ──────────────
        notify: function(title, body, tag) {
            try {
                if (!('Notification' in window)) return;
                if (!App.Storage.getBool('ogc_notif_enabled', true)) return;
                if (Notification.permission === 'granted') {
                    new Notification(title, { body: body, tag: tag || 'ogc-ie' });
                }
                // requestPermission z timera bywa blokowane — robimy to przy włączeniu dzwonka (gest usera)
            } catch (e) { App.Logger.error('notify', e); }
        },
        setupDragAndDrop: function() {
            const { header, content, panel } = App.State.ui;
            const panelDragStart = (px, py) => {
                if (event && event.target && (event.target.tagName === 'BUTTON' || event.target.closest('button'))) return;
                App.State.isDragging = true;
                App.State.dragOffsetX = px - panel.offsetLeft;
                App.State.dragOffsetY = py - panel.offsetTop;
                App.State.clickStartX = px; App.State.clickStartY = py;
                document.body.style.userSelect = 'none';
            };
            const panelDragMove = (px, py) => {
                if (!App.State.isDragging) return;
                let newX = px - App.State.dragOffsetX, newY = py - App.State.dragOffsetY;
                let docW = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth);
                let docH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
                if (newX < 0) newX = 0; if (newY < 0) newY = 0;
                if (newX + panel.offsetWidth > docW) newX = docW - panel.offsetWidth;
                if (newY + panel.offsetHeight > docH) newY = docH - panel.offsetHeight;
                panel.style.left = newX + 'px'; panel.style.top = newY + 'px';
            };

            // [v54.992] zwiń / rozwiń panel — klik myszą albo stuknięcie palcem w nagłówek (bez przesunięcia)
            const rollToggle = () => {
                        App.State.isRolledUp = !App.State.isRolledUp;
                        App.Storage.setRaw('ogame_panel_rolled_up', App.State.isRolledUp);
                        if (App.State.isRolledUp) {
                            panel.classList.add('ogc-rolled-up');
                            content.style.display = 'none'; App.State.ui.statsContainer.style.display = 'none'; panel.style.minHeight = '0px'; panel.style.resize = 'none';
                        } else {
                            panel.classList.remove('ogc-rolled-up');
                            content.style.display = App.Storage.getBool('ogc_sec_fleet_collapsed', false) ? 'none' : 'block'; App.State.ui.statsContainer.style.display = App.State.isStatsOpen ? 'block' : 'none'; panel.style.minHeight = '100px'; panel.style.resize = 'both';
                        }
                    };
            header.addEventListener('mousedown', (e) => {
                if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
                panelDragStart(e.pageX, e.pageY);
            });
            header.addEventListener('touchstart', (e) => {
                if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
                panelDragStart(e.touches[0].pageX, e.touches[0].pageY);
                e.preventDefault();
            }, { passive: false });

            document.addEventListener('mousemove', (e) => { panelDragMove(e.pageX, e.pageY); });
            document.addEventListener('touchmove', (e) => {
                if (App.State.isDragging) { panelDragMove(e.touches[0].pageX, e.touches[0].pageY); e.preventDefault(); }
            }, { passive: false });

            document.addEventListener('mouseup', (e) => {
                if (App.State.isDragging) {
                    App.State.isDragging = false; document.body.style.userSelect = '';
                    let dragDist = Math.abs(e.pageX - App.State.clickStartX) + Math.abs(e.pageY - App.State.clickStartY);
                    if (dragDist < 5) rollToggle();
                    else { App.Storage.setRaw('ogame_panel_full_x', panel.style.left); App.Storage.setRaw('ogame_panel_full_y', panel.style.top); }
                }
            });
            document.addEventListener('touchend', (e) => {
                if (App.State.isDragging) {
                    App.State.isDragging = false; document.body.style.userSelect = '';
                    const ct = e.changedTouches && e.changedTouches[0]; if (ct && Math.abs(ct.pageX - App.State.clickStartX) + Math.abs(ct.pageY - App.State.clickStartY) < 6) { rollToggle(); return; }   // [v54.992] stuknięcie
                    App.Storage.setRaw('ogame_panel_full_x', panel.style.left);
                    App.Storage.setRaw('ogame_panel_full_y', panel.style.top);
                }
            });

            content.addEventListener('dragstart', (e) => { const groupEl = e.target.closest('.flight-group'); if (!groupEl) { e.preventDefault(); return; } App.State.isGroupDragging = true; App.State.draggedElement = groupEl; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', groupEl.dataset.groupKey); setTimeout(() => { groupEl.style.opacity = '0.4'; }, 0); });
            content.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; const targetGroup = e.target.closest('.flight-group'); if (targetGroup && targetGroup !== App.State.draggedElement) { const bounding = targetGroup.getBoundingClientRect(); if (e.clientY - bounding.top > bounding.height / 2) { targetGroup.classList.add('drag-over-bottom'); targetGroup.classList.remove('drag-over-top'); } else { targetGroup.classList.add('drag-over-top'); targetGroup.classList.remove('drag-over-bottom'); } } });
            content.addEventListener('dragleave', (e) => { const targetGroup = e.target.closest('.flight-group'); if (targetGroup && targetGroup !== App.State.draggedElement) targetGroup.classList.remove('drag-over-top', 'drag-over-bottom'); });
            content.addEventListener('drop', (e) => { e.preventDefault(); const targetGroup = e.target.closest('.flight-group'); if (targetGroup && targetGroup !== App.State.draggedElement) { targetGroup.classList.remove('drag-over-top', 'drag-over-bottom'); let insertAfter = e.clientY - targetGroup.getBoundingClientRect().top > targetGroup.getBoundingClientRect().height / 2, draggedKey = App.State.draggedElement.dataset.groupKey, targetKey = targetGroup.dataset.groupKey, savedOrder = App.Storage.get('ogame_group_order', []); let draggedIdx = savedOrder.indexOf(draggedKey); if (draggedIdx > -1) { savedOrder.splice(draggedIdx, 1); let targetIdx = savedOrder.indexOf(targetKey); savedOrder.splice(insertAfter ? targetIdx + 1 : targetIdx, 0, draggedKey); App.Storage.set('ogame_group_order', savedOrder); } } });
            content.addEventListener('dragend', (e) => { App.State.isGroupDragging = false; if (App.State.draggedElement) App.State.draggedElement.style.opacity = '1'; App.State.draggedElement = null; document.querySelectorAll('.flight-group').forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom')); App.Core.engine(true); });

            // ── Dotykowy drag&drop grup (mobile) ───────────────────────────────
            // HTML5 DnD nie działa na dotyku. Tu: długie przytrzymanie (~180ms) na
            // nagłówku grupy startuje przeciąganie; krótkie tknięcie nadal zwija/rozwija.
            const _clearDropMarks = () => content.querySelectorAll('.flight-group').forEach(el => el.classList.remove('drag-over-top', 'drag-over-bottom'));
            const _endTouchDrag = (committed) => {
                let td = App.State._touchDrag;
                _clearDropMarks();
                if (td && td.el) td.el.style.opacity = '1';
                let wasDragging = td && td.dragging;
                App.State._touchDrag = null;
                if (wasDragging) {
                    App.State.isGroupDragging = false;
                    App.State._groupDragEndedAt = Date.now(); // blokuje następujący po dotyku klik (zwijanie)
                    App.Core.engine(true);
                }
            };

            content.addEventListener('touchstart', (e) => {
                if (e.touches.length !== 1) return;
                const headerEl = e.target.closest('.group-header');
                if (!headerEl) return;
                if (e.target.closest('a, button, .ogc-copy-btn, .ogc-icon-btn, .ogame-recall-delete-btn, .ogame-recall-setup-btn')) return;
                const groupEl = headerEl.closest('.flight-group');
                if (!groupEl) return;
                const t = e.touches[0];
                App.State._touchDrag = { el: groupEl, key: groupEl.dataset.groupKey, startX: t.clientX, startY: t.clientY, readyAt: Date.now() + 180, dragging: false, over: null };
            }, { passive: true });

            content.addEventListener('touchmove', (e) => {
                let td = App.State._touchDrag;
                if (!td || e.touches.length !== 1) return;
                const t = e.touches[0];
                const dx = t.clientX - td.startX, dy = t.clientY - td.startY;

                if (!td.dragging) {
                    // Ruch przed upływem long-press = przewijanie → rezygnujemy z drag
                    if (Date.now() < td.readyAt) {
                        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) App.State._touchDrag = null;
                        return;
                    }
                    // Po long-press, wyraźnie pionowy ruch = start przeciągania
                    if (Math.abs(dy) > 6 && Math.abs(dy) >= Math.abs(dx)) {
                        td.dragging = true;
                        App.State.isGroupDragging = true;
                        td.el.style.opacity = '0.4';
                    } else {
                        return;
                    }
                }

                e.preventDefault(); // wstrzymaj przewijanie strony podczas przeciągania
                _clearDropMarks();
                let over = document.elementFromPoint(t.clientX, t.clientY);
                let overGroup = over && over.closest ? over.closest('.flight-group') : null;
                if (overGroup && overGroup !== td.el) {
                    const b = overGroup.getBoundingClientRect();
                    if (t.clientY - b.top > b.height / 2) overGroup.classList.add('drag-over-bottom');
                    else overGroup.classList.add('drag-over-top');
                    td.over = overGroup;
                } else { td.over = null; }
            }, { passive: false });

            content.addEventListener('touchend', (e) => {
                let td = App.State._touchDrag;
                if (td && td.dragging && td.over && td.over !== td.el) {
                    const b = td.over.getBoundingClientRect();
                    let y = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : b.top;
                    let insertAfter = y - b.top > b.height / 2;
                    let savedOrder = App.Storage.get('ogame_group_order', []);
                    let di = savedOrder.indexOf(td.key);
                    if (di > -1) {
                        savedOrder.splice(di, 1);
                        let ti = savedOrder.indexOf(td.over.dataset.groupKey);
                        savedOrder.splice(insertAfter ? ti + 1 : ti, 0, td.key);
                        App.Storage.set('ogame_group_order', savedOrder);
                    }
                    e.preventDefault();
                }
                _endTouchDrag();
            }, { passive: false });

            content.addEventListener('touchcancel', () => _endTouchDrag());
        },
        setupModalsEvents: function() {
            const buildCalendarGrid = () => {
                const grid = document.getElementById('ogc-cal-grid'); grid.innerHTML = '';
                const monthNames = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
                document.getElementById('ogc-cal-month-year').innerText = `${monthNames[App.State.renderMonth]} ${App.State.renderYear}`;
                let firstDay = new Date(App.State.renderYear, App.State.renderMonth, 1).getDay(), daysInMonth = new Date(App.State.renderYear, App.State.renderMonth + 1, 0).getDate();
                firstDay = firstDay === 0 ? 6 : firstDay - 1;
                for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement('div'));
                for (let day = 1; day <= daysInMonth; day++) {
                    let cell = document.createElement('div'); cell.innerText = day; cell.style.padding = '3px 0'; cell.style.cursor = 'pointer'; cell.style.borderRadius = '2px';
                    if (day === App.State.selectedDate.getDate() && App.State.renderMonth === App.State.selectedDate.getMonth() && App.State.renderYear === App.State.selectedDate.getFullYear()) { cell.style.backgroundColor = '#13233a'; cell.style.color = '#63e0a1'; cell.style.fontWeight = 'bold'; }
                    else { cell.style.backgroundColor = '#0b1524'; cell.onmouseover = () => cell.style.backgroundColor = '#0f1c2e'; cell.onmouseout = () => cell.style.backgroundColor = '#0b1524'; }
                    cell.onclick = () => { App.State.selectedDate.setFullYear(App.State.renderYear, App.State.renderMonth, day); buildCalendarGrid(); };
                    grid.appendChild(cell);
                }
            };

            document.getElementById('ogc-cal-prev').onclick = () => { App.State.renderMonth--; if(App.State.renderMonth<0) { App.State.renderMonth=11; App.State.renderYear--; } buildCalendarGrid(); };
            document.getElementById('ogc-cal-next').onclick = () => { App.State.renderMonth++; if(App.State.renderMonth>11) { App.State.renderMonth=0; App.State.renderYear++; } buildCalendarGrid(); };
            document.getElementById('ogc-cal-cancel').onclick = () => { App.State.ui.customCalendar.style.display = 'none'; };
            document.getElementById('ogc-inc-cancel').onclick = () => { App.State.ui.incomePopup.style.display = 'none'; };
            document.getElementById('ogc-inc-save').onclick = () => {
                let m = App.Utils.parseInput(document.getElementById('ogc-inc-m').value) || 0;
                let c = App.Utils.parseInput(document.getElementById('ogc-inc-c').value) || 0;
                let d = App.Utils.parseInput(document.getElementById('ogc-inc-d').value) || 0;
                App.Storage.set('ogc_custom_income', {m, c, d}); App.State.ui.incomePopup.style.display = 'none'; App.UI.renderStats();
            };

            ['ogc-inc-m', 'ogc-inc-c', 'ogc-inc-d'].forEach(id => {
                let el = document.getElementById(id);
                if (el) {
                    el.addEventListener('blur', () => { if (el.value.trim() !== '') { let parsed = App.Utils.parseInput(el.value); el.value = parsed > 0 ? App.Utils.formatPretty(parsed) : ''; } });
                    el.addEventListener('focus', () => { el.value = el.value.replace(/\./g, '').replace(/\s/g, ''); });
                }
            });
            const padInp = (id) => { let el = document.getElementById(id); el.onblur = () => { if(el.value.length === 1) el.value = '0' + el.value; }; };
            padInp('ogc-hh'); padInp('ogc-mm'); padInp('ogc-ss');

            document.getElementById('ogc-cal-save').onclick = () => {
                if (!App.State.activeModalState) return;
                let startStr = document.getElementById('ogc-start-time').value, startMatch = startStr.match(/(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/);
                if (!startMatch) return App.UI.dialog("BŁĄD: Zły format Czasu Startu! (DD.MM.RRRR GG:MM:SS)", "Błąd", "#ff6b7a");
                let validatedStartUnix = Math.floor(new Date(startMatch[3], startMatch[2]-1, startMatch[1], startMatch[4], startMatch[5], startMatch[6]).getTime() / 1000);
                if (isNaN(validatedStartUnix)) return App.UI.dialog("BŁĄD: Niepoprawna data startu.", "Błąd", "#ff6b7a");
                // Clamp godziny/minuty/sekundy (chroni przed wpisaniem np. 99:99)
                let hh = Math.min(23, Math.max(0, parseInt(document.getElementById('ogc-hh').value) || 0));
                let mm = Math.min(59, Math.max(0, parseInt(document.getElementById('ogc-mm').value) || 0));
                let ss = Math.min(59, Math.max(0, parseInt(document.getElementById('ogc-ss').value) || 0));
                document.getElementById('ogc-hh').value = String(hh).padStart(2,'0');
                document.getElementById('ogc-mm').value = String(mm).padStart(2,'0');
                document.getElementById('ogc-ss').value = String(ss).padStart(2,'0');
                App.State.selectedDate.setHours(hh, mm, ss, 0);
                let targetUnix = Math.floor(App.State.selectedDate.getTime() / 1000);
                let absoluteNow = Math.floor(Date.now() / 1000) + App.State.serverUnixOffset;
                let fArrival = App.State.activeModalState.fArrival;
                // Zawrocenie odpala sie w polowie miedzy startem a docelowym powrotem.
                let exactClickUnix = Math.floor((targetUnix + validatedStartUnix) / 2);
                // Granice realne: klik moze nastapic najwczesniej TERAZ, najpozniej tuz przed dolotem.
                let earliestReturn = (2 * absoluteNow) - validatedStartUnix; // gdy zawrocisz teraz
                let latestReturn   = (2 * fArrival)    - validatedStartUnix; // gdy zawrocisz tuz przed dolotem

                if (absoluteNow >= fArrival) {
                    return App.UI.dialog("Flota już doleciała do celu — nie można jej zawrócić.", "Za późno", "#ff6b7a");
                }
                if (exactClickUnix <= absoluteNow) {
                    return App.UI.dialog(
                        "Wybrany czas powrotu wypada w przeszłości lub jest zbyt wczesny.<br><br>" +
                        "Najwcześniejszy możliwy powrót (zawróć <b>teraz</b>):<br><b style='color:#3fd8ea; font-size:13px;'>" + App.Utils.formatDateAndClock(earliestReturn) + "</b>",
                        "⏱️ Za wcześnie", "#ff9f5a");
                }
                if (exactClickUnix >= fArrival) {
                    return App.UI.dialog(
                        "Wybrany czas powrotu jest zbyt późny (zawrócenie wypadłoby po dolocie floty).<br><br>" +
                        "Najpóźniejszy możliwy powrót:<br><b style='color:#3fd8ea; font-size:13px;'>" + App.Utils.formatDateAndClock(latestReturn) + "</b>",
                        "⏱️ Za późno", "#ff9f5a");
                }
                App.State.recallTargets[App.State.activeModalState.fUid] = { clickUnix: exactClickUnix, targetUnix: targetUnix };
                App.Storage.set('ogame_recall_timers', App.State.recallTargets);
                App.State.ui.customCalendar.style.display = 'none'; App.Core.engine(true);
            };

            document.addEventListener('mousedown', (e) => {
                if (App.State.ui.customCalendar.style.display === 'block' && !App.State.ui.customCalendar.contains(e.target) && !e.target.closest('.ogame-recall-setup-btn, [data-fs]')) App.State.ui.customCalendar.style.display = 'none';
                if (App.State.ui.settingsPopup && App.State.ui.settingsPopup.style.display === 'block' && !App.State.ui.settingsPopup.contains(e.target) && !e.target.closest('#ogc-settings-btn') && !(App.WinPin && App.WinPin.pinned('settings'))) App.State.ui.settingsPopup.style.display = 'none';
                if (App.State.ui.incomePopup && App.State.ui.incomePopup.style.display === 'block' && !App.State.ui.incomePopup.contains(e.target) && !e.target.closest('.ogc-inc-btn')) App.State.ui.incomePopup.style.display = 'none';

                // -> NOWE: Zamykanie zębatki handlu
                let ratioPopup = document.getElementById('ogc-ratio-popup');
                if (ratioPopup && ratioPopup.style.display === 'block' && !ratioPopup.contains(e.target) && !e.target.closest('.ogc-ratio-btn')) ratioPopup.style.display = 'none';
            });

            App.State.ui.content.addEventListener('click', (e) => {
                const copyBtn = e.target.closest('.ogc-copy-btn');
                if (copyBtn) {
                    e.stopPropagation(); e.preventDefault();
                    let coords = copyBtn.getAttribute('data-coords');
                    navigator.clipboard.writeText(coords).then(() => {
                        let orig = copyBtn.innerText;
                        copyBtn.innerText = '✓'; copyBtn.style.color = '#63e0a1'; copyBtn.style.opacity = '1';
                        setTimeout(() => { copyBtn.innerText = orig; copyBtn.style.color = ''; copyBtn.style.opacity = ''; }, 1200);
                    }).catch(() => {});
                    return;
                }
                const recallFleetBtn = e.target.closest('.ogc-recall-fleet');
                if (recallFleetBtn) {
                    e.stopPropagation(); e.preventDefault();
                    let rid = recallFleetBtn.getAttribute('data-recall-id');
                    let native = rid ? document.querySelector('a.recallFleet[data-fleet-id="' + rid + '"]') : null;
                    if (!native) { alert('Nie znaleziono floty do zawrócenia (mogła już dolecieć lub lista zdarzeń jest zwinięta).'); return; }
                    if (!confirm('Zawrócić tę flotę?')) return;
                    native.click(); // OGame wykona recall (z wlasnym tokenem i ew. potwierdzeniem)
                    return;
                }
                const copyFleetBtn = e.target.closest('.ogc-copy-fleet');
                if (copyFleetBtn) {
                    e.stopPropagation(); e.preventDefault();
                    let txt = (copyFleetBtn.getAttribute('data-copy') || '').replace(/&quot;/g, '"');
                    navigator.clipboard.writeText(txt).then(() => {
                        let orig = copyFleetBtn.innerHTML;
                        copyFleetBtn.innerHTML = '✓ skopiowano'; copyFleetBtn.style.color = '#63e0a1';
                        setTimeout(() => { copyFleetBtn.innerHTML = orig; copyFleetBtn.style.color = ''; }, 1200);
                    }).catch(() => {});
                    return;
                }
                const deleteRecallBtn = e.target.closest('.ogame-recall-delete-btn'); if (deleteRecallBtn) { e.stopPropagation(); let fUid = deleteRecallBtn.getAttribute('data-fuid'); if (App.State.recallTargets[fUid]) { delete App.State.recallTargets[fUid]; App.Storage.set('ogame_recall_timers', App.State.recallTargets); App.Core.engine(true); } return; }
                const headerEl = e.target.closest('.group-header'); if (headerEl && !e.target.closest('.ogc-icon-btn')) { if (App.State._groupDragEndedAt && Date.now() - App.State._groupDragEndedAt < 400) { App.State._groupDragEndedAt = 0; return; } let key = headerEl.getAttribute('data-key'), storageKey = App.State.isMiniView ? 'ogame_mini_col_' + key : 'ogame_live_col_' + key; App.Storage.setRaw(storageKey, !(App.Storage.getRaw(storageKey) === 'true')); App.Core.engine(true); return; }

                const gearBtn = e.target.closest('.ogame-recall-setup-btn');
                if (gearBtn) {
                    e.stopPropagation();
                    App.UI.openRecallCalc(gearBtn.getAttribute('data-fuid'), parseInt(gearBtn.getAttribute('data-fstart')), parseInt(gearBtn.getAttribute('data-farrival')), e.clientX, e.clientY);
                }
            });
            // [55.002] kalkulator zawracania (FS) jako osobna funkcja — otwierany też z listy zdarzeń MT, bez sekcji Floty w panelu
            //   (wcześniej ⚙ w liście przekazywał klik do panelu i nic się nie działo, gdy Floty były schowane)
            App.UI.openRecallCalc = (fUid, fStart, fArrival, cx, cy) => {
                if (!fStart || isNaN(fStart) || fStart <= 0) return App.UI.dialog("Błąd! Zwiń i rozwiń listę zdarzeń aby zczytać czasy.", "Brak Danych", "#ff9f5a");
                const calcPos = (rect, mX, mY) => { let popX = mX + 15, popY = mY - 15; if (popX + rect.width > window.innerWidth) popX = window.innerWidth - rect.width - 15; if (popY + rect.height > window.innerHeight) popY = window.innerHeight - rect.height - 15; popX = Math.max(8, popX); popY = Math.max(8, popY); return { x: popX, y: popY }; };
                App.State.activeModalState = { fUid: fUid, fStart: fStart, fArrival: fArrival };
                document.getElementById('ogc-start-time').value = App.Utils.formatDateAndClock(fStart);
                let absoluteNow = Math.floor(Date.now() / 1000) + App.State.serverUnixOffset;
                App.State.selectedDate = new Date((absoluteNow + 86400) * 1000);
                App.State.renderMonth = App.State.selectedDate.getMonth(); App.State.renderYear = App.State.selectedDate.getFullYear();
                document.getElementById('ogc-hh').value = '07'; document.getElementById('ogc-mm').value = '00'; document.getElementById('ogc-ss').value = '00';
                App.State.selectedDate.setHours(7, 0, 0, 0); buildCalendarGrid();
                App.State.ui.customCalendar.style.display = 'block';
                let pos = calcPos(App.State.ui.customCalendar.getBoundingClientRect(), cx || window.innerWidth / 2, cy || 120);
                App.State.ui.customCalendar.style.left = pos.x + 'px'; App.State.ui.customCalendar.style.top = pos.y + 'px';
            };
        },
        setupGoalCalculator: function() {
            let presetEl = document.getElementById('goal-preset'),
                lvlFromEl = document.getElementById('goal-lvl-from'), lvlToEl = document.getElementById('goal-lvl-to'),
                tM = document.getElementById('goal-target-m'), tC = document.getElementById('goal-target-c'), tD = document.getElementById('goal-target-d'),
                costPreview = document.getElementById('goal-cost-preview'), costRows = document.getElementById('goal-cost-rows'), costSum = document.getElementById('goal-cost-sum');
            const searchInput = document.getElementById('goal-search-input');

            searchInput.addEventListener('input', () => {
                const filter = App.Utils.removeDiacritics(searchInput.value.toLowerCase());
                const options = Array.from(presetEl.options);
                let firstMatch = null;
                options.forEach(opt => {
                    if (opt.value === 'custom') return;
                    let optText = App.Utils.removeDiacritics(opt.text.toLowerCase());
                    let matches = optText.includes(filter);
                    opt.style.display = matches ? '' : 'none';
                    if (matches && !firstMatch) firstMatch = opt;
                });
                if (firstMatch && filter.length > 0) { presetEl.value = firstMatch.value; presetEl.dispatchEvent(new Event('change')); }
            });

            const calcGoal = () => {
                let key = presetEl.value, fromWrap = document.getElementById('goal-from-wrap'), toWrap = document.getElementById('goal-to-wrap'), fromLabel = document.getElementById('goal-from-label'), multEl = document.getElementById('goal-multiplier');
                let mult = parseInt(multEl.value); if (isNaN(mult) || mult < 1) mult = 1;

                if (key === 'custom') {
                    tM.readOnly = false; tC.readOnly = false; tD.readOnly = false;
                    tM.style.opacity = '1'; tC.style.opacity = '1'; tD.style.opacity = '1';
                    document.getElementById('goal-level-box').style.opacity = '0.3';
                    lvlFromEl.disabled = true; lvlToEl.disabled = true;
                    fromWrap.style.display = 'flex'; toWrap.style.display = 'flex'; fromLabel.innerText = 'Od:';
                    // Podgląd na żywo: pokaż rozpoznane wartości (parseInput obsługuje 900k, 1.5M, 900.000).
                    let pm = App.Utils.parseInput(tM.value) || 0, pc = App.Utils.parseInput(tC.value) || 0, pd = App.Utils.parseInput(tD.value) || 0;
                    costPreview.style.display = 'block'; costRows.style.display = 'none';
                    costSum.innerHTML = `<div style="display:flex; justify-content:space-between; font-size:10px;"><span style="color:#ff9f5a;">Rozpoznano:</span><span style="color:#8298af; font-weight:bold;">${App.Utils.fmtNumber(pm)}</span><span style="color:#5b9dff; font-weight:bold;">${App.Utils.fmtNumber(pc)}</span><span style="color:#63e0a1; font-weight:bold;">${App.Utils.fmtNumber(pd)}</span></div>`;
                    return;
                }

                tM.readOnly = true; tC.readOnly = true; tD.readOnly = true;
                tM.style.opacity = '0.7'; tC.style.opacity = '0.7'; tD.style.opacity = '0.7';
                document.getElementById('goal-level-box').style.opacity = '1';
                lvlFromEl.disabled = false; lvlToEl.disabled = false;

                let cost = App.Config.costs[key];
                if (cost.type === 'ship' || cost.type === 'defense') {
                    toWrap.style.display = 'none'; fromLabel.innerText = 'Ilość:';
                    let amount = parseInt(lvlFromEl.value); if (isNaN(amount) || amount < 0) amount = 0;
                    let total = App.Utils.calcRangeCost(cost, 0, amount);
                    total.m *= mult; total.c *= mult; total.d *= mult;
                    tM.value = total.m; tC.value = total.c; tD.value = total.d;
                    costPreview.style.display = 'block'; costRows.style.display = 'none';
                    costSum.innerHTML = `<div style="display:flex; justify-content:space-between; font-size:10px;"><span style="color:#ff9f5a;">Suma (${amount} szt.${mult > 1 ? ' x' + mult : ''}):</span><span style="color:#8298af; font-weight:bold;">${App.Utils.fmtNumber(total.m)}</span><span style="color:#5b9dff; font-weight:bold;">${App.Utils.fmtNumber(total.c)}</span><span style="color:#63e0a1; font-weight:bold;">${App.Utils.fmtNumber(total.d)}</span></div>`;
                    return;
                }

                if (key === 'gravity') {
                    // Rozwój Grawitonów: "koszt" w katalogu to wymagana ENERGIA (bD × 3^(poz-1)).
                    // Auto-przeliczamy na satelity słoneczne z BIEŻĄCEJ planety → realny koszt K+D.
                    fromLabel.innerText = 'Od:'; toWrap.style.display = 'flex';
                    let gF = parseInt(lvlFromEl.value); if (isNaN(gF) || gF < 0) gF = 0;
                    let gT = parseInt(lvlToEl.value); if (isNaN(gT) || gT < 1) gT = 1;
                    if (gT <= gF) { gT = gF + 1; lvlToEl.value = gT; }
                    let energy = App.Utils.calcRangeCost(cost, gF, gT).d * mult;
                    let satInfo = App.Core.getCurrentSatProd(), perSat = satInfo.perSat || 0;
                    costPreview.style.display = 'block'; costRows.style.display = 'none';
                    if (perSat > 0) {
                        let sats = App.Core.satNeededFor(energy, perSat), cCost = sats * 2000, dCost = sats * 500;
                        tM.value = 0; tC.value = cCost; tD.value = dCost;
                        costSum.innerHTML = `<div style="font-size:9px; line-height:1.5;">`
                            + `<div style="display:flex; justify-content:space-between;"><span style="color:#f2c14e;">⚡ Energia (poz. ${gF}→${gT}${mult > 1 ? ' x' + mult : ''}):</span><span style="color:#f2c14e; font-weight:bold;">${App.Utils.formatPretty(energy)}</span></div>`
                            + `<div style="display:flex; justify-content:space-between;"><span style="color:#5b9dff;">🛰️ Satelity (${perSat} ⚡/szt):</span><span style="color:#5b9dff; font-weight:bold;">${App.Utils.formatPretty(sats)} szt.</span></div>`
                            + `<div style="display:flex; justify-content:space-between; border-top:1px dashed #0f1c2e; padding-top:2px; margin-top:2px;"><span style="color:#ff9f5a;">Koszt satelitów:</span><span><span style="color:#5b9dff; font-weight:bold;">${App.Utils.formatPretty(cCost)} K</span> <span style="color:#63e0a1; font-weight:bold;">${App.Utils.formatPretty(dCost)} D</span></span></div>`
                            + `</div>`;
                    } else {
                        tM.value = 0; tC.value = 0; tD.value = 0;
                        costSum.innerHTML = `<div style="color:#ff6b7a; font-size:9px;">⚠️ Brak danych o produkcji satelity z tej planety. Wejdź na planetę / stocznię, aby skrypt odczytał energię satelity, i wróć tutaj.</div><div style="color:#f2c14e; font-size:9px; margin-top:2px;">⚡ Wymagana energia: ${App.Utils.formatPretty(energy)}</div>`;
                    }
                    return;
                }

                fromLabel.innerText = 'Od:'; toWrap.style.display = 'flex';
                let lF = parseInt(lvlFromEl.value); if (isNaN(lF) || lF < 0) lF = 0;
                let lT = parseInt(lvlToEl.value); if (isNaN(lT) || lT < 1) lT = 1;
                if (lT <= lF) { lT = lF + 1; lvlToEl.value = lT; }

                let total = App.Utils.calcRangeCost(cost, lF, lT);

                // Zabezpieczenie — zakres > 10000 poziomów jest bez sensu i zamraża przeglądarkę
                if (!isFinite(total.m)) {
                    costPreview.style.display = 'block';
                    costRows.innerHTML = ''; costRows.style.display = 'none';
                    costSum.innerHTML = `<div style="color:#ff6b7a; font-size:10px;">⚠️ Zbyt duży zakres (max 10 000 poziomów)</div>`;
                    tM.value = 0; tC.value = 0; tD.value = 0;
                    return;
                }

                total.m *= mult; total.c *= mult; total.d *= mult;
                tM.value = total.m; tC.value = total.c; tD.value = total.d;
                let numLevels = lT - lF;

                costPreview.style.display = 'block';
                if (numLevels > 0 && numLevels <= 30) {
                    let rowsHtml = '';
                    for (let l = lF + 1; l <= lT; l++) {
                        let lc = App.Utils.calcLevelCost(cost, l);
                        rowsHtml += `<div style="display:flex; justify-content:space-between; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.03); font-size:9px;"><span style="color:#8298af; min-width:45px;">Poz. ${l}:</span><span style="color:#8298af;">${App.Utils.fmtNumber(lc.m * mult)}</span><span style="color:#5b9dff;">${App.Utils.fmtNumber(lc.c * mult)}</span><span style="color:#63e0a1;">${App.Utils.fmtNumber(lc.d * mult)}</span></div>`;
                    }
                    costRows.innerHTML = rowsHtml; costRows.style.display = 'block';
                } else { costRows.innerHTML = ''; costRows.style.display = 'none'; }

                costSum.innerHTML = `<div style="display:flex; justify-content:space-between; font-size:10px;"><span style="color:#ff9f5a;">Suma (${numLevels} poz.${mult > 1 ? ' x' + mult : ''}):</span><span style="color:#8298af; font-weight:bold;">${App.Utils.fmtNumber(total.m)}</span><span style="color:#5b9dff; font-weight:bold;">${App.Utils.fmtNumber(total.c)}</span><span style="color:#63e0a1; font-weight:bold;">${App.Utils.fmtNumber(total.d)}</span></div>`;
            };

            presetEl.addEventListener('change', (e) => {
                let key = e.target.value, cost = App.Config.costs[key];
                if (App.Features.Passive.readResearches) App.Features.Passive.readResearches();
                let storedRes = App.Storage.get('ogc_research_levels', {}), storedLF = App.Storage.get('ogc_lf_buildings', { buildings: {} }).buildings;

                // [v54.705] Przy edycji celu zachowaj zapisane poziomy — nie nadpisuj ich poziomem
                //   z bieżącej planety/księżyca. Flagę ustawia handler edycji tylko dla otwarcia edytora;
                //   ręczna zmiana presetu przez użytkownika nadal autouzupełnia.
                let suppressFill = presetEl.dataset.suppressFill === '1';
                if (suppressFill) delete presetEl.dataset.suppressFill;

                if (!suppressFill) {
                    if (cost && (cost.type === 'ship' || cost.type === 'defense')) {
                        lvlFromEl.value = 1;
                    } else if (cost && (cost.type === 'lf_build' || cost.type === 'lf_tech') && storedLF[key] !== undefined) {
                        lvlFromEl.value = storedLF[key]; lvlToEl.value = storedLF[key] + 1;
                        let origBg = lvlFromEl.style.background; lvlFromEl.style.background = 'rgba(99,224,161,0.3)'; lvlToEl.style.background = 'rgba(99,224,161,0.3)';
                        setTimeout(() => { lvlFromEl.style.background = origBg; lvlToEl.style.background = origBg; }, 500);
                    } else if (storedRes[key] !== undefined) {
                        lvlFromEl.value = storedRes[key]; lvlToEl.value = storedRes[key] + 1;
                        let origBg = lvlFromEl.style.background; lvlFromEl.style.background = 'rgba(99,224,161,0.3)'; lvlToEl.style.background = 'rgba(99,224,161,0.3)';
                        setTimeout(() => { lvlFromEl.style.background = origBg; lvlToEl.style.background = origBg; }, 500);
                    }
                }
                calcGoal();
            });

            lvlFromEl.addEventListener('input', calcGoal); lvlToEl.addEventListener('input', calcGoal);
            document.getElementById('goal-multiplier').addEventListener('input', calcGoal); calcGoal();

            // [v54.577] Tryb "wpisz ręcznie": rozpoznawaj liczby na żywo (900k, 1.5M, 900.000)
            // i sformatuj pole po opuszczeniu. W trybie presetu pola są readOnly, więc bez efektu.
            [tM, tC, tD].forEach(el => {
                el.addEventListener('input', () => { if (presetEl.value === 'custom') calcGoal(); });
                el.addEventListener('blur', () => {
                    if (presetEl.value === 'custom' && el.value.trim() !== '') {
                        let p = App.Utils.parseInput(el.value);
                        el.value = p > 0 ? App.Utils.formatPretty(p) : '0';
                        calcGoal();
                    }
                });
            });

            document.getElementById('goal-save-btn').onclick = (e) => {
                e.stopPropagation();
                let key = presetEl.value, mVal = App.Utils.parseInput(tM.value) || 0, cVal = App.Utils.parseInput(tC.value) || 0, dVal = App.Utils.parseInput(tD.value) || 0;
                if (key !== 'custom' && mVal === 0 && cVal === 0 && dVal === 0) { App.UI.dialog(App.I18N.t('gcZero'), '⚠️ Uwaga', '#ff9f5a'); return; }

                let goals = App.Storage.get('ogc_goals', []), mult = parseInt(document.getElementById('goal-multiplier').value) || 1;
                let customName = document.getElementById('goal-custom-name').value.trim(), baseName = App.Config.costs[key] ? App.Config.costs[key].name : App.Config.costs['custom'].name;
                let finalName = customName ? (baseName + ' [' + customName + ']') : baseName;
                let saveBtn = document.getElementById('goal-save-btn'), editIdx = saveBtn.getAttribute('data-edit-idx');

                if (key !== 'custom' && (!editIdx) && goals.some(g => g.preset === key && g.name === finalName)) { App.UI.dialog(App.I18N.t('gcExists'), App.I18N.t('gcExistsTitle'), '#ff9f5a'); return; }

                let newGoalObj = { m: mVal, c: cVal, d: dVal, preset: key, lF: parseInt(lvlFromEl.value) || 0, lT: parseInt(lvlToEl.value) || 1, multiplier: mult, name: finalName };
                if (key === 'gravity') {
                    let gEnergy = App.Utils.calcRangeCost(App.Config.costs['gravity'], newGoalObj.lF, newGoalObj.lT).d * mult;
                    let gSat = App.Core.getCurrentSatProd(), gPer = gSat.perSat || 0;
                    newGoalObj.grav = { energy: gEnergy, sats: App.Core.satNeededFor(gEnergy, gPer), perSat: gPer };
                }
                if (editIdx !== null && editIdx !== '') { goals[parseInt(editIdx)] = newGoalObj; } else { goals.push(newGoalObj); }
                App.Storage.set('ogc_goals', goals);

                document.getElementById('goal-search-input').value = ''; document.getElementById('goal-custom-name').value = '';
                presetEl.value = 'custom'; presetEl.dispatchEvent(new Event('change'));
                document.getElementById('ogc-goal-config').style.display = 'none';
                saveBtn.removeAttribute('data-edit-idx'); saveBtn.innerText = '➕ Dodaj Cel'; saveBtn.style.background = '#0b1524'; saveBtn.style.borderColor = '#ff9f5a'; saveBtn.style.color = '#ff9f5a';
                App.UI.renderStats();

                if (saveBtn) {
                    let origText = saveBtn.innerText; saveBtn.innerText = App.I18N.t('gcAdded'); saveBtn.style.background = '#13233a'; saveBtn.style.color = '#63e0a1';
                    setTimeout(() => { if (saveBtn) { saveBtn.innerText = origText; saveBtn.style.background = '#0b1524'; saveBtn.style.color = '#ff9f5a'; } }, 1500);
                }
            };
        },
                // [v54.865] Stały klucz celu (do pamięci „zwinięty”) — wcześniej numer pozycji, który przesuwał się po usunięciu / przeciągnięciu.
                goalKey: function(g) { return g ? 'g:' + [g.preset || '', g.name || '', g.lF, g.lT, g.multiplier || 1].join('|') : ''; },
                _statsRafPending: false,
                // [v54.793] THROTTLE panelu statystyk: renderStats koalescuje wiele wywołań w jednej klatce
                //   do JEDNEGO renderu (starty i handlery potrafiły przebudować cały panel 2–3× z rzędu).
                //   syncPanelHeight/syncToolbar zależą tylko od flag (nie od świeżego DOM), więc odroczenie
                //   renderu do requestAnimationFrame jest bezpieczne. Właściwa praca: _renderStatsImpl.
                renderStats: function() {
                    if (App.State._impDrag) return;   // [v54.861] nie przebudowuj panelu w trakcie przeciągania bloku (wyrenderuje się po upuszczeniu)
                    if (App.UI._statsRafPending) return;
                    App.UI._statsRafPending = true;
                    let raf = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame : function(fn) { return setTimeout(fn, 16); };
                    raf(function() {
                        App.UI._statsRafPending = false;
                        try { App.UI._renderStatsImpl(); } catch (e) { App.Logger.error('renderStats', e); }   // [v54.841] było App.Logger.log (nie istnieje) → błąd znikał bez śladu
                    });
                },
                _renderStatsImpl: function() {
            // [v54.55] parseOglUnit i getOGLightData przeniesione do App.Utils
            let oglM = App.Utils.getOGLightData('ogl_metal'),
                oglC = App.Utils.getOGLightData('ogl_crystal'),
                oglD = App.Utils.getOGLightData('ogl_deut');
            let totalM = 0, totalC = 0, totalD = 0, prodM = 0, prodC = 0, prodD = 0;
            let empSplit = App.Storage.get('ogc_empire_split'), hasEmpire = !!empSplit && empSplit.ts > 0;
            let displayTs = hasEmpire ? empSplit.ts : 0, isStale = displayTs > 0 && (Date.now() - displayTs > 3600000);
            let knownPlanets = Object.keys(App.Storage.get('ogc_planet_resources', {})).length;

            let warningHtml = (!hasEmpire) ? `<div style="padding:8px 12px; color:#f2c14e; border-left:2px solid rgba(242,193,78,0.5); background:rgba(242,193,78,0.06); font-size:10px; line-height:1.5;">${App.I18N.t('warnPass')}</div>`
                : (isStale ? `<div style="padding:8px 12px; color:#f2c14e; border-left:2px solid rgba(242,193,78,0.5); background:rgba(242,193,78,0.06); font-size:10px; line-height:1.5;">${App.I18N.t('warnStale')} <span style="color:rgba(255,255,255,0.25);">(${knownPlanets} obj.)</span></div>` : '');

            // [v54.603] Zrodlo glowne = wlasny snapshot imperium (empSplit, stacjonarne).
            //   OGL tylko jako fallback gdy brak wlasnych danych. WAZNE: recap OGL JUZ
            //   wlicza surowce w locie, wiec flightRes doliczamy TYLKO do wlasnego snapshotu,
            //   inaczej lot policzylby sie podwojnie (planety + lot + lot).
            let usedOwnEmpire = false;
            if (hasEmpire) {
                totalM = (empSplit.planets.m||0) + (empSplit.moons.m||0); totalC = (empSplit.planets.c||0) + (empSplit.moons.c||0); totalD = (empSplit.planets.d||0) + (empSplit.moons.d||0);
                prodM = empSplit.planets.prodM || 0; prodC = empSplit.planets.prodC || 0; prodD = empSplit.planets.prodD || 0;
                usedOwnEmpire = true;
            } else if (oglM && oglC && oglD) {
                totalM = oglM.current; totalC = oglC.current; totalD = oglD.current;
                prodM = Math.floor(oglM.prod24h / 24); prodC = Math.floor(oglC.prod24h / 24); prodD = Math.floor(oglD.prod24h / 24);
                warningHtml = '';
            }

            // [v54.673] Flota jako złom — odzysk (% kosztu wybranych statków) doliczany do bieżącej
            //   puli surowców celu. Dzięki temu spadają braki, ETA, paczki i „Co dalej?" naraz.
            //   Ilości z auto-odczytu (ogc_fleet via ⟳); użytkownik może wykluczyć statki / nadpisać ilość.
            let scrapInfo = null;
            try {
                let _sc = App.Storage.get('ogc_scrap', null);
                if (_sc && _sc.enabled) {
                    let rate = (typeof _sc.rate === 'number' && _sc.rate > 0 && _sc.rate <= 1) ? _sc.rate : 0.81;
                    let fleet = App.Storage.get('ogc_fleet', { ships: {}, ts: 0 });
                    let ships = App.Features.Passive.fleetTotalShips();   // [v54.675] stacjonarna + w locie
                    let excl = _sc.exclude || {}, ovr = _sc.counts || {};
                    let sM = 0, sC = 0, sD = 0;
                    Object.keys(ships).forEach(sid => {
                        if (excl[sid]) return;
                        let cost = App.Config.costs[sid]; if (!cost) return;
                        let n = (ovr[sid] != null) ? (parseInt(ovr[sid]) || 0) : (ships[sid] || 0);
                        if (n <= 0) return;
                        sM += (cost.bM || 0) * n; sC += (cost.bC || 0) * n; sD += (cost.bD || 0) * n;
                    });
                    sM = Math.floor(sM * rate); sC = Math.floor(sC * rate); sD = Math.floor(sD * rate);
                    if (sM > 0 || sC > 0 || sD > 0) {
                        totalM += sM; totalC += sC; totalD += sD;
                        scrapInfo = { m: sM, c: sC, d: sD, rate: rate, ts: fleet.ts || 0 };
                    }
                }
            } catch (eScrap) {}

            // [v54.669] Pasywna produkcja z Podglądu Imperium (ogc_empire_prod, godzinowa, total).
            //   [v54.807] FIX: v54.806 kazał TEJ wartości bezwarunkowo NADPISYWAĆ sumę per-planeta —
            //   ale ten konkretny tooltip Imperium ("Godzinne/Dzienne wydobycie") NIE uwzględnia bonusu
            //   z Crawlerów (potwierdzone: użytkownik ma Crawlery na wielu planetach, a Pakiet Metalu w
            //   Sklepie — który liczy realną, aktualną produkcję — pokazywał ~3600× więcej niż ten tooltip).
            //   Suma per-planeta (empSplit.planets.prodM, z resourcesBar każdej odwiedzonej planety) NATOMIAST
            //   uwzględnia Crawlery, ale bywa niekompletna (tylko planety realnie ostatnio odwiedzone).
            //   Żadne z dwóch źródeł osobno nie jest wiarygodne we wszystkich przypadkach, więc: bierzemy
            //   WIĘKSZĄ z dwóch wartości. Odczyt z Imperium (kompletny, ale bez Crawlerów) ratuje sytuację,
            //   gdy suma per-planeta jest niekompletna/zerowa; suma per-planeta (z Crawlerami, gdy świeża
            //   i kompletna) wygrywa, gdy jest większa niż „goły" odczyt z Imperium — czyli u Ciebie.
            try {
                let pp = App.Storage.get('ogc_empire_prod', null);
                if (pp && pp.ts && (Date.now() - pp.ts < 24 * 3600 * 1000)) {
                    if (pp.m > 0) prodM = Math.max(prodM, pp.m);
                    if (pp.c > 0) prodC = Math.max(prodC, pp.c);
                    // Deuter: tooltip Imperium podaje wartość BRUTTO (bez zużycia fuzji) — zostaw jako
                    // fallback tylko gdy nie mamy nic lepszego, nie jako "max" (mogłoby zawyżyć ponad realny netto).
                    if ((!prodD || prodD <= 0) && pp.d > 0) prodD = pp.d;
                }
            } catch (ePP) {}

            // [v54.855] Trzecie źródło: „Godzinne wydobycie" z Surowce → Ustawienia surowców (odczyty modułu Amortyzacja, ≤7 dni).
            //   Dokładna wartość gry NETTO (deuter po zużyciu fuzji, z pełzaczami i wszystkimi bonusami), per planeta.
            //   Suma tych planet jest dolnym oszacowaniem całości, więc tak jak wyżej bierzemy WIĘKSZĄ wartość.
            let _prodSrc = { m: '', c: '', d: '' };
            try {
                const rsAll = App.Storage.get('ogc_amort_rs', {}) || {}; let sm = 0, sc = 0, sd = 0, n = 0;
                Object.keys(rsAll).forEach(k => { const r = rsAll[k]; if (!r || !r.hourly || !r.ts || Date.now() - r.ts > 7 * 86400000) return; sm += r.hourly.m || 0; sc += r.hourly.c || 0; sd += r.hourly.d || 0; n++; });
                if (n) {
                    if (sm > prodM) { prodM = sm; _prodSrc.m = 'rs'; }
                    if (sc > prodC) { prodC = sc; _prodSrc.c = 'rs'; }
                    if (sd > prodD) { prodD = sd; _prodSrc.d = 'rs'; }
                }
            } catch (eRs) {}

            // [v54.669] Strażnik: jeśli któryś surowiec ma produkcję ≤0, snapshot jest niekompletny/nieświeży
            //   → ETA i liczba paczek byłyby zawyżone. Zamiast „Ponad 3 lata" pokaż jasne ostrzeżenie.
            if ((hasEmpire || (oglM && oglC && oglD)) && (prodM <= 0 || prodC <= 0 || prodD <= 0)) {
                warningHtml = `<div style="padding:8px 12px; color:#f2c14e; border-left:2px solid rgba(242,193,78,0.5); background:rgba(242,193,78,0.06); font-size:10px; line-height:1.5;">⚠ Brak produkcji: <b>${[prodM <= 0 ? 'metal' : '', prodC <= 0 ? 'kryształ' : '', prodD <= 0 ? 'deuter' : ''].filter(Boolean).join(', ')}</b> (odczyt: M ${App.Utils.formatPretty(Math.max(0, prodM))} · K ${App.Utils.formatPretty(Math.max(0, prodC))} · D ${App.Utils.formatPretty(Math.max(0, prodD))} /h). Kliknij zielony <b>⟳</b> przy „Imperium” albo wejdź w <b>Surowce → Ustawienia surowców</b> na planetach — to najdokładniejsze źródło. Bez tego ETA i liczba paczek są zawyżone.</div>`;
            }

            // Surowce w locie: doliczane tylko gdy bazujemy na WLASNYM snapshocie (planety).
            // Przy fallbacku na OGL nie doliczamy — OGL ma je juz w swoim recapie.
            let flightRes = usedOwnEmpire ? App.Features.Passive.sumFlightResources() : { m: 0, c: 0, d: 0 };
            totalM += flightRes.m; totalC += flightRes.c; totalD += flightRes.d;

            // [v54.711] Złom floty (scrapInfo) jest w totalM/C/D TYLKO dla puli CELE.
            //   Imperium / Planety / MSU KONTA muszą pokazywać realny surowiec — bez złomu.
            //   Dlatego do WYŚWIETLANIA tych trzech wierszy używamy dispM/C/D = total − złom.
            let _scM = scrapInfo ? (scrapInfo.m || 0) : 0;
            let _scC = scrapInfo ? (scrapInfo.c || 0) : 0;
            let _scD = scrapInfo ? (scrapInfo.d || 0) : 0;
            let dispM = totalM - _scM, dispC = totalC - _scC, dispD = totalD - _scD;

            let customInc = App.Storage.get('ogc_custom_income', {m:0, c:0, d:0});
            let cM_hr = (customInc.m || 0) / 24, cC_hr = (customInc.c || 0) / 24, cD_hr = (customInc.d || 0) / 24;

            let prodSumHtml = '';
            {
                // stacjonarne (planety + ksiezyce) = total minus to co w locie
                let statM = dispM - flightRes.m, statC = dispC - flightRes.c, statD = dispD - flightRes.d;
                let hasTotal = dispM > 0 || dispC > 0 || dispD > 0;
                let hasFlight = (flightRes.m + flightRes.c + flightRes.d) > 0;
                let refreshing = !!App.State._empireRefreshing;
                let rowCss = 'display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; padding-bottom:5px; border-bottom:1px solid rgba(255,255,255,0.05);';
                let lblBase = 'font-size:10px; text-transform:uppercase; letter-spacing:0.05em; font-weight:700;';
                let valsCss = 'display:flex; gap:8px; font-family:monospace; font-size:11px; font-weight:600;';
                const triple = (m, c, d, op) => `<span style="${valsCss}${op ? ' opacity:' + op + ';' : ''}"><span style="color:#8298af;">${App.Utils.fmtNumber(m)}</span><span style="color:#5b9dff;">${App.Utils.fmtNumber(c)}</span><span style="color:#63e0a1;">${App.Utils.fmtNumber(d)}</span></span>`;

                let planetyRow = hasTotal ? `<div style="${rowCss}"><span style="${lblBase} color:#8298af;">Planety:</span>${triple(statM, statC, statD)}</div>` : '';
                let flightRow = hasFlight ? `<div style="${rowCss}"><span style="${lblBase} color:#f2c14e;">↗ w locie:</span>${triple(flightRes.m, flightRes.c, flightRes.d, '0.85')}</div>` : '';
                // [v54.809] FIX: licznik śledził WYŁĄCZNIE ogc_last_empire_fetch (kliknięcie ⟳ / JSON-fetch),
                //   ignorując ogc_empire_prod.ts (zwykłe odwiedziny strony Podglądu Imperium — inny, pasywny
                //   mechanizm odświeżania, patrz readEmpire()). Efekt: user odświeżał wchodząc na Imperium,
                //   dane produkcji faktycznie się aktualizowały, a licznik obok wciąż pokazywał sprzed dni
                //   ("343g 24m temu"), bo nigdy nie kliknął akurat TEGO konkretnego przycisku ⟳. Licznik
                //   pokazuje teraz czas od NOWSZEGO z dwóch źródeł — każde z nich liczy się jako odświeżenie.
                let lastFetch = Math.max(
                    App.Storage.get('ogc_last_empire_fetch', 0),
                    (App.Storage.get('ogc_empire_prod', null) || {}).ts || 0
                );
                let refreshBtn = `<span data-action="refresh-empire" title="Odśwież surowce imperium (odczyt z bieżącej strony — jeśli jesteś na Podglądzie Imperium)" style="cursor:pointer; display:inline-flex; align-items:center; justify-content:center; margin-left:8px; width:18px; height:18px; font-size:11px; font-weight:700; color:${refreshing ? '#060c16' : '#63e0a1'}; background:${refreshing ? '#f2c14e' : 'rgba(99,224,161,0.16)'}; border:1px solid ${refreshing ? '#f2c14e' : 'rgba(99,224,161,0.55)'}; border-radius:5px; line-height:1; transition:0.15s;">${refreshing ? '⏳' : '⟳'}</span>`;
                // [v54.810] Widoczny komunikat, gdy ostatnie ⟳ nie dostało danych z serwera (zamiast cichej porażki).
                // [v54.811] Rozróżnij: 'nav' = trzeba wejść na Podgląd Imperium (endpoint AJAX martwy w 13.0.0-r12),
                //   true = inny błąd sieci/serwera podczas fetch.
                let refreshErrTxt = App.State._empireRefreshError === 'nav'
                    ? `<span style="margin-left:6px; font-size:8px; color:#f2c14e; font-weight:700;" title="Nie udało się pobrać danych w tle (eksport konta i strona Imperium) — wejdź na stronę Podgląd Imperium, dane zbiorą się same">⚠️ wejdź na Imperium</span>`
                    : (App.State._empireRefreshError ? `<span style="margin-left:6px; font-size:8px; color:#ff6b7a; font-weight:700;" title="Serwer gry nie zwrócił danych — spróbuj ponownie za chwilę">❌ błąd pobierania</span>` : '');
                // [v54.657] Licznik czasu od ostatniego pobrania danych imperium — OBOK ikony (tyka na żywo).
                let sinceInline = `<span class="ogc-since" data-since="${lastFetch}" title="Czas od ostatniego pobrania danych z serwera" style="margin-left:7px; font-size:8px; color:${lastFetch > 0 ? '#8298af' : '#ff9f5a'}; font-family:monospace; font-weight:600; letter-spacing:0.02em; white-space:nowrap;">${App.Utils.formatElapsed(lastFetch > 0 ? Math.floor((Date.now() - lastFetch) / 1000) : 0)}</span>${refreshErrTxt}`;
                const _cnt = hasEmpire && empSplit.nP != null ? `Suma: ${empSplit.nP} planet, ${empSplit.nM} księżyców` + (empSplit.skipped ? ` · pominięto ${empSplit.skipped} nieaktualnych (planet spoza listy)` : '') + (flightRes.m + flightRes.c + flightRes.d > 0 ? ' · + surowce w locie' : '') : '';
                let imperiumRow = hasTotal ? `<div style="display:flex; justify-content:space-between; align-items:center; margin:3px 0 6px; padding:2px 0 0;"><span style="${lblBase} color:#f2c14e; display:flex; align-items:center;">Imperium${refreshBtn}${sinceInline}</span><span title="${_cnt}" style="${valsCss} font-size:12px;"><span style="color:#cbdcf0;">${App.Utils.fmtNumber(dispM)}</span><span style="color:#5b9dff;">${App.Utils.fmtNumber(dispC)}</span><span style="color:#63e0a1;">${App.Utils.fmtNumber(dispD)}</span></span></div>` : '';

                // [v54.621] MSU calego konta (totale + lot) — przelicznik na sztywno 3:2:1
                //   (base metal: M×1 + K×1.5 + D×3). Niezalezny od kursu handlu z celow.
                let msuRow = '';
                if (hasTotal) {
                    let msuTotal = App.Utils.msu(dispM, dispC, dispD);   // [55.023] kurs z Handlu jak kafelek Imperium (było na sztywno 3:2:1)
                    msuRow = `<div style="${rowCss}"><span style="${lblBase} color:#3fd8ea;">MSU konta:</span><span style="font-family:monospace; font-size:12px; font-weight:700; color:#3fd8ea;">${App.Utils.fmtNumber(Math.round(msuTotal))} <span style="font-size:9px; opacity:0.6;">(${App.Utils.msuRate().txt})</span></span></div>`;
                }

                // Wydobycie — zawsze w tej samej belce (cala sekcja chowana ustawieniem ogc_hide_prod)
                let prodPart = `
                        <div style="${lblBase} color:#5d7188; margin:8px 0 5px;">📈 Wydobycie</div>
                        <div style="display:flex; justify-content:space-between; margin-bottom:2px;"><span style="color:var(--t2,#5d7188);">${App.I18N.t('pHour')}</span><span style="font-family:monospace;"><span style="color:#8298af;">${App.Utils.fmtNumber(prodM)}</span> <span style="color:rgba(255,255,255,0.15);">·</span> <span style="color:#5b9dff;">${App.Utils.fmtNumber(prodC)}</span> <span style="color:rgba(255,255,255,0.15);">·</span> <span style="color:#63e0a1;">${App.Utils.fmtNumber(prodD)}</span></span></div>
                        <div style="display:flex; justify-content:space-between;"><span style="color:var(--t2,#5d7188);">${App.I18N.t('pDay')}</span><span style="font-family:monospace;"><span style="color:#8298af;">${App.Utils.fmtNumber(prodM * 24)}</span> <span style="color:rgba(255,255,255,0.15);">·</span> <span style="color:#5b9dff;">${App.Utils.fmtNumber(prodC * 24)}</span> <span style="color:rgba(255,255,255,0.15);">·</span> <span style="color:#63e0a1;">${App.Utils.fmtNumber(prodD * 24)}</span></span></div>`;

                if (hasTotal || hasFlight) {
                    prodSumHtml = `
                    <div style="padding:8px 12px; font-size:10px; background:rgba(0,0,0,0.15);">
                        ${planetyRow}
                        ${flightRow}
                        ${imperiumRow}
                        ${msuRow}
                        ${prodPart}
                    </div>`;
                }
            }

            let goalsHtmlCombined = '', goals = App.Storage.get('ogc_goals', []);
            // [v54.869] Osiągnięte cele (poziom już jest albo budowa / badanie właśnie ruszyło) znikają same — z komunikatem. Wyłączane: Zwrot → Dane → Cele.
            if (App.Features.Amort && App.Storage.get('ogc_goal_autoremove', true) !== false && Array.isArray(goals) && goals.length) {
                const _bldG = g => { try { return !!(App.GoalPlus && App.GoalPlus.remaining && App.GoalPlus.remaining(g).building); } catch (_) { return false; } };   // [v54.911] ruszyła budowa ostatniego poziomu
                const doneG = goals.filter(g => App.Features.Amort.goalDone(g) || _bldG(g)), nB = doneG.filter(g => !App.Features.Amort.goalDone(g)).length;
                if (doneG.length) { goals = goals.filter(g => doneG.indexOf(g) < 0); App.Storage.set('ogc_goals', goals); App.Storage.set('ogc_goals_collapsed', App.Storage.get('ogc_goals_collapsed', {}) || {});
                    App.Features.Amort.toast('🎯 ' + (nB === doneG.length ? (doneG.length === 1 ? 'Budowa ruszyła — cel usunięty z listy: ' : 'Budowa ruszyła — cele usunięte z listy: ') : doneG.length === 1 ? 'Cel osiągnięty i usunięty z listy: ' : 'Cele osiągnięte i usunięte z listy: ') + doneG.map(g => String(g.name || 'cel').replace(/\s*\(Poz\.\s*\d+\s*→\s*\d+\)/, '')).join(', '), true); }
            }
            let sumTargetM = 0, sumTargetC = 0, sumTargetD = 0;
            // Czytamy rezerwę FS raz — używana w forEach i bloku handlu
            const fsResGlobal = App.Storage.get('ogc_fs_reserve', {m:0, c:0, d:0});

            // Dodajemy oryginalny indeks do każdego celu PRZED sortowaniem
            let goalsWithOrigIdx = goals.map((g, i) => ({ ...g, _origIdx: i }));

           // --- AUTO-KOLEJKOWANIE: sortowanie celów po ETA (od najszybszego) ---
            if (App.Storage.getBool('ogc_auto_queue', false) && goalsWithOrigIdx.length > 1) {
                let effProdM_sort = prodM + cM_hr, effProdC_sort = prodC + cC_hr, effProdD_sort = prodD + cD_hr;
                let sortM = Math.max(0, totalM - (fsResGlobal.m || 0));
                let sortC = Math.max(0, totalC - (fsResGlobal.c || 0));
                let sortD = Math.max(0, totalD - (fsResGlobal.d || 0));

                const calcEta = (t) => {
                    let reqM = Math.max(0, t.m - sortM), reqC = Math.max(0, t.c - sortC), reqD = Math.max(0, t.d - sortD);
                    let h = 0;
                    if (reqM > 0) h = Math.max(h, effProdM_sort > 0 ? reqM / effProdM_sort : Infinity);
                    if (reqC > 0) h = Math.max(h, effProdC_sort > 0 ? reqC / effProdC_sort : Infinity);
                    if (reqD > 0) h = Math.max(h, effProdD_sort > 0 ? reqD / effProdD_sort : Infinity);
                    return h;
                };

                goalsWithOrigIdx = goalsWithOrigIdx.slice().sort((a, b) => calcEta(a) - calcEta(b));
            }

            // Czytamy parametry handlu raz przed pętlą
            const _ratio = App.Storage.get('ogc_trade_ratio', {m:3, c:2, d:1});
            if (!_ratio.m || _ratio.m <= 0) _ratio.m = 3;
            if (!_ratio.c || _ratio.c <= 0) _ratio.c = 2;
            if (!_ratio.d || _ratio.d <= 0) _ratio.d = 1;
            const _tradeBase = App.Storage.getRaw('ogc_trade_base', 'm');
            const _bV = { m: _ratio.m, c: _ratio.c, d: _ratio.d };
            const _baseVal = _bV[_tradeBase] || _bV.m;
            const _mMult = _baseVal / _bV.m;
            const _cMult = _baseVal / _bV.c;
            const _dMult = _baseVal / _bV.d;

            let cumulativeSpentM = 0;
            let cumulativeSpentC = 0;
            let cumulativeSpentD = 0;
            // [v54.903] Cel przypisany do planety: surowce TEJ planety (z produkcją od odczytu, do magazynu), wspólne dla kolejnych celów tej planety.
            //   Wcześniej karta liczyła wspólną pulę konta — „surowce są / 100%”, gdy na planecie ich brakowało.
            const _plRes = App.Storage.get('ogc_planet_resources', {}) || {}, _plSpent = {}, _onPl = {};
            const _plOf = g => { const pl = App.GoalPlus ? App.GoalPlus.planetOf(g) : (g.planet || ''); if (!pl || !_plRes[pl]) return null; const r = App.PlanetList && App.PlanetList._res ? App.PlanetList._res(_plRes[pl]) : _plRes[pl]; return r ? { pl: pl, m: r.m || 0, c: r.c || 0, d: r.d || 0 } : null; };

            goalsWithOrigIdx.forEach((target, idx) => {
                // idx = pozycja wizualna (#1,#2...), target._origIdx = prawdziwy indeks w localStorage
                // [v54.860] Cel osiągnięty (poziom z Imperium / stron budynków i badań ≥ docelowy) — ✅, bez liczenia do sum i ETA.
                if (App.Features.Amort && App.Features.Amort.goalDone(target)) {
                    const _lv = App.Features.Amort.goalLevel(target), _nm = String(target.name || 'cel').replace(/\s*\(Poz\.\s*\d+\s*→\s*\d+\)/, '');
                    goalsHtmlCombined += `<div class="ogc-goal-item ogc-goal-done" data-goal-idx="${target._origIdx}" style="border-bottom:1px solid rgba(255,255,255,0.06); background:rgba(99,224,161,0.06); padding:7px 12px 7px 14px; position:relative; display:flex; align-items:center; gap:6px;">
                        <span style="color:#63e0a1; font-size:12px;">✅</span>
                        <span ${App.Features.Amort.goalTarget(target) ? `class="ogc-goal-go" data-idx="${target._origIdx}" ` : ''}style="color:var(--t0,#dce9f6); font-weight:600; font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; min-width:0;" title="Gra pokazuje już poziom ${_lv} — kliknij, by przejść do karty">${_nm.replace(/</g, '&lt;')} <span style="color:#63e0a1; font-weight:400; font-size:9px;">osiągnięty (poz. ${_lv})</span></span>
                        <button class="ogc-del-goal-btn ogc-goal-act-btn" data-idx="${target._origIdx}" style="font-size:9px; color:#63e0a1; border:1px solid rgba(99,224,161,0.5); border-radius:4px; padding:1px 6px;" title="Usuń osiągnięty cel">usuń</button>
                    </div>`;
                    return;
                }
                // [v54.910] Koszt POZOSTAŁY (bez poziomów zbudowanych i tego w budowie) — kopia celu tylko do tego wyliczenia, zapis bez zmian.
                const _rem = App.GoalPlus && App.GoalPlus.remaining ? App.GoalPlus.remaining(target) : null;
                if (_rem && (_rem.partial || _rem.building)) { target = Object.assign({}, target, { m: _rem.m, c: _rem.c, d: _rem.d, _bld: _rem.building }); }
                // Sumowanie całkowitych kosztów do połączonego ETA
                sumTargetM += target.m || 0;
                sumTargetC += target.c || 0;
                sumTargetD += target.d || 0;

                // Efektywne zasoby dla celu — z odjętą rezerwą FS ORAZ skumulowanymi kosztami poprzednich celów
                let effM = Math.max(0, totalM - (fsResGlobal.m || 0) - cumulativeSpentM);
                let effC = Math.max(0, totalC - (fsResGlobal.c || 0) - cumulativeSpentC);
                let effD = Math.max(0, totalD - (fsResGlobal.d || 0) - cumulativeSpentD);
                const _pr = _plOf(target);
                if (_pr) { const sp = _plSpent[_pr.pl] = _plSpent[_pr.pl] || { m: 0, c: 0, d: 0 };
                    const poolOk = effM >= (target.m || 0) && effC >= (target.c || 0) && effD >= (target.d || 0);
                    effM = Math.max(0, _pr.m - sp.m); effC = Math.max(0, _pr.c - sp.c); effD = Math.max(0, _pr.d - sp.d);
                    sp.m += target.m || 0; sp.c += target.c || 0; sp.d += target.d || 0;
                    const ib = App.GoalPlus && App.GoalPlus.inbound ? App.GoalPlus.inbound(_pr.pl) : null, ok0 = effM >= (target.m || 0) && effC >= (target.c || 0) && effD >= (target.d || 0);
                    _onPl[target._origIdx] = { ok: ok0, poolOk: poolOk, pl: _pr.pl, fly: !ok0 && ib && ib.n && effM + ib.m >= (target.m || 0) && effC + ib.c >= (target.c || 0) && effD + ib.d >= (target.d || 0) ? ib : null }; }

                cumulativeSpentM += target.m || 0;
                cumulativeSpentC += target.c || 0;
                cumulativeSpentD += target.d || 0;

                let reqM = Math.max(0, target.m - effM), reqC = Math.max(0, target.c - effC), reqD = Math.max(0, target.d - effD);
                let pctM = target.m > 0 ? Math.min(100, (effM / target.m) * 100).toFixed(1) : 100;
                let pctC = target.c > 0 ? Math.min(100, (effC / target.c) * 100).toFixed(1) : 100;
                let pctD = target.d > 0 ? Math.min(100, (effD / target.d) * 100).toFixed(1) : 100;


                // Obliczamy podświetlenie wymiany dla tego celu
                let tradeBase = _tradeBase;
                const mMult_bar = _mMult, cMult_bar = _cMult, dMult_bar = _dMult;


                let effProdM = prodM + cM_hr, effProdC = prodC + cC_hr, effProdD = prodD + cD_hr;

                // POPRAWKA: ETA uwzględnia czas potrzebny na wszystkie cele powyżej w kolejce
                let cumulativeReqM = Math.max(0, sumTargetM - (totalM - (fsResGlobal.m || 0)));
                let cumulativeReqC = Math.max(0, sumTargetC - (totalC - (fsResGlobal.c || 0)));
                let cumulativeReqD = Math.max(0, sumTargetD - (totalD - (fsResGlobal.d || 0)));

                let maxHours = 0;
                if (cumulativeReqM > 0) maxHours = Math.max(maxHours, effProdM > 0 ? cumulativeReqM / effProdM : Infinity);
                if (cumulativeReqC > 0) maxHours = Math.max(maxHours, effProdC > 0 ? cumulativeReqC / effProdC : Infinity);
                if (cumulativeReqD > 0) maxHours = Math.max(maxHours, effProdD > 0 ? cumulativeReqD / effProdD : Infinity);

                let trBarReadyM = false, trBarReadyC = false, trBarReadyD = false;

                // POPRAWKA: Używamy effM/effC/effD, aby podświetlenie wymiany (✓)
                // szanowało kolejkę i nie zapalało się dla Celu #2, jeśli surowce zjadł Cel #1
                let surplusM = Math.max(0, effM - (target.m || 0));
                let surplusC = Math.max(0, effC - (target.c || 0));
                let surplusD = Math.max(0, effD - (target.d || 0));
                let shortM = Math.max(0, (target.m || 0) - effM);
                let shortC = Math.max(0, (target.c || 0) - effC);
                let shortD = Math.max(0, (target.d || 0) - effD);

                // Przeliczamy braki na jednostki MU (według przelicznika handlowego)
                let shortMU_M = shortM > 0 ? shortM * mMult_bar : 0;
                let shortMU_C = shortC > 0 ? shortC * cMult_bar : 0;
                let shortMU_D = shortD > 0 ? shortD * dMult_bar : 0;
                let totalShortMU = shortMU_M + shortMU_C + shortMU_D;

                // Podświetlamy TYLKO wybrany surowiec bazowy (on jest sprzedawany)
                // i tylko jeśli jego nadwyżka MU pokrywa całkowity brak MU
                if (totalShortMU > 0) {
                    let surplusBaseMU =
                        tradeBase === 'm' ? (surplusM > 0 ? surplusM * mMult_bar : 0) :
                        tradeBase === 'c' ? (surplusC > 0 ? surplusC * cMult_bar : 0) :
                                            (surplusD > 0 ? surplusD * dMult_bar : 0);
                    if (surplusBaseMU >= totalShortMU) {
                        if (tradeBase === 'm') trBarReadyM = true;
                        else if (tradeBase === 'c') trBarReadyC = true;
                        else trBarReadyD = true;
                    }
                }



                let localEtaHtml = '';
                if (maxHours > 0 && maxHours !== Infinity) {
                    let daysNum = maxHours / 24;
                    let dateStr, daysStr;
                    if (daysNum > 999) { dateStr = "Ponad 3 lata"; daysStr = "> 999"; }
                    else {
                        let etaDate = new Date(Date.now() + maxHours * 3600 * 1000), pad = (n) => n < 10 ? '0'+n : n;
                        dateStr = `${pad(etaDate.getDate())}/${pad(etaDate.getMonth()+1)}/${etaDate.getFullYear()} ${pad(etaDate.getHours())}:${pad(etaDate.getMinutes())}`;
                        daysStr = daysNum.toFixed(1);
                    }
                    localEtaHtml = `<div style="padding-top:5px; border-top:1px solid rgba(255,159,90,0.15); margin-top:6px; font-size:9px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:#ff9f5a; font-weight:600; display:flex; align-items:center; gap:4px;">📅 ETA<span class="ogc-inc-btn" style="cursor:pointer; opacity:0.5; transition:0.2s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.5'" title="Exp / Farm">+⚙️</span></span>
                        <div style="text-align:right;"><span style="color:var(--t0,#dce9f6); font-family:monospace; font-weight:600;">${dateStr}</span><div style="color:var(--t2,#5d7188); font-size:8px; margin-top:1px;">za ${daysStr} dni</div></div>
                    </div>`;
                } else if (maxHours === Infinity) {
                    localEtaHtml = `<div style="padding-top:5px; border-top:1px solid rgba(255,107,122,0.15); margin-top:6px; font-size:9px; display:flex; justify-content:space-between; align-items:center;"><span class="ogc-inc-btn" style="cursor:pointer; font-size:10px; opacity:0.5; transition:0.2s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.5'">+⚙️</span><span style="color:var(--danger,#ff6b7a); font-weight:600;">${App.I18N.t('pEtaFail')}</span></div>`;
                } else if (reqM === 0 && reqC === 0 && reqD === 0) {
                    localEtaHtml = `<div style="padding-top:5px; border-top:1px solid rgba(99,224,161,0.15); margin-top:6px; font-size:9px; display:flex; justify-content:space-between; align-items:center;"><span class="ogc-inc-btn" style="cursor:pointer; font-size:10px; opacity:0.5; transition:0.2s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.5'">+⚙️</span><span ${App.Features.Amort && App.Features.Amort.goalTarget(target) ? `class="ogc-goal-go" data-idx="${target._origIdx}" title="Przejdź do budynku / badania na planecie celu" ` : ''}style="color:${target._bld ? '#f2c14e' : 'var(--ok,#63e0a1)'}; font-weight:600;">${target._bld ? '🏗️ W budowie' : App.I18N.t('pEtaDone')}</span></div>`;
                }

                let collapsed = App.Storage.get('ogc_goals_collapsed', {}) || {};
                let isCollapsed = !!collapsed[App.UI.goalKey(target)];   // [v54.865] po usunięciu / przeciągnięciu celu zwinięty zostaje TEN SAM cel

                // Mini pasek postępu dla widoku zwiniętego
                let hasMet = target.m > 0, hasKry = target.c > 0, hasDeu = target.d > 0;
                let miniRes = [];
                if (hasMet) miniRes.push({ color: '#8298af', pct: pctM, label: 'M' });
                if (hasKry) miniRes.push({ color: '#5b9dff', pct: pctC, label: 'K' });
                if (hasDeu) miniRes.push({ color: '#63e0a1', pct: pctD, label: 'D' });

                // Ogólny % postępu (średnia ważona lub bottleneck)
                let overallPct = maxHours === 0 ? 100 : (maxHours === Infinity ? 0 : Math.min(100, Math.round(
                    (miniRes.reduce((s, r) => s + parseFloat(r.pct), 0)) / miniRes.length
                )));

                const miniBar = (color, pct) => `<div style="flex:1; background:rgba(255,255,255,0.07); height:4px; border-radius:2px; overflow:hidden;"><div style="width:${pct}%; background:${color}; height:100%; border-radius:2px;"></div></div>`;

                let collapsedView = `
                    <div style="display:flex; align-items:center; gap:5px; padding-top:4px;">
                        ${miniRes.map(r => `
                            <div style="display:flex; align-items:center; gap:3px; flex:1; min-width:0;">
                                <span style="color:${r.color}; font-size:8px; font-weight:700; flex-shrink:0;">${r.label}</span>
                                ${miniBar(r.color, r.pct)}
                                <span style="color:${parseFloat(r.pct) >= 100 ? '#63e0a1' : 'rgba(255,255,255,0.25)'}; font-size:8px; width:26px; text-align:right; flex-shrink:0;">${r.pct}%</span>
                            </div>`).join('')}
                        <span style="color:#ff9f5a; font-size:9px; font-weight:700; flex-shrink:0; min-width:28px; text-align:right;">${overallPct}%</span>
                    </div>`;

                // ── Wyodrębnij "Poz. X→Y" z nazwy do podtytułu ──
                let goalDisplayName = target.name, goalSubtitle = '';
                const lvlMatch = target.name.match(/^(.*?)\s*\(Poz\.\s*([\d]+)\s*→\s*([\d]+)\)(.*)$/);
                if (lvlMatch) {
                    goalDisplayName = lvlMatch[1].trim() + (lvlMatch[4] ? ' ' + lvlMatch[4].trim() : '');
                    goalSubtitle = `Poz. ${lvlMatch[2]}→${lvlMatch[3]}`;
                } else if (target.lF !== undefined && target.lT !== undefined && target.lT > target.lF) {
                    goalSubtitle = `Poz. ${target.lF}→${target.lT}`;
                }

                // Dodanie mnożnika planet (np. x13) do podtytułu
                if (target.multiplier && target.multiplier > 1) {
                    let multHtml = `<span style="color:#63e0a1; font-weight:bold; margin-left:3px;" title="Ilość (np. liczba planet do rozbudowy)">x${target.multiplier}</span>`;
                    if (goalSubtitle) {
                        goalSubtitle += multHtml;
                    } else {
                        goalSubtitle = multHtml;
                    }
                }

                // [v54.578] Linia opisu dla celu "Rozwój Grawitonów" — energia + satelity
                let gravInfoHtml = '';
                if (target.grav) {
                    let g = target.grav;
                    let _n = g.sats, _d = _n % 10, _dd = _n % 100;
                    let satWord = _n === 1 ? 'satelita' : ((_d >= 2 && _d <= 4 && !(_dd >= 12 && _dd <= 14)) ? 'satelity' : 'satelitów');
                    gravInfoHtml = `<div style="margin-bottom:5px;">`
                        + `<div style="display:flex; align-items:center; gap:5px; margin-bottom:3px; flex-wrap:wrap;">`
                        +   `<span style="color:#5b9dff; font-size:9px; font-weight:600;">🛰️ Do wybudowania:</span>`
                        +   `<span style="color:#fff; font-weight:bold; font-size:11px; background:rgba(91,157,255,0.15); border:1px solid rgba(91,157,255,0.45); border-radius:3px; padding:1px 7px;">${App.Utils.formatPretty(g.sats)} ${satWord}</span>`
                        + `</div>`
                        + `<div style="font-size:8px; display:flex; flex-wrap:wrap; gap:3px 10px; align-items:center;">`
                        +   `<span style="color:#f2c14e;">⚡ ${App.Utils.formatPretty(g.energy)} energii</span>`
                        +   (g.perSat > 0 ? `<span style="color:#5d7188;">${g.perSat} ⚡/satelitę</span>` : '')
                        + `</div>`
                        + `</div>`;
                }

                // ── Koszty w jednej linii (skrócone: 4.5M, 820k) ──
                let costParts = [];
                if (target.m > 0) costParts.push(`<span style="color:#8298af;font-family:monospace;">${App.Utils.fmtNumber(target.m)} MET</span>`);
                if (target.c > 0) costParts.push(`<span style="color:#5b9dff;font-family:monospace;">${App.Utils.fmtNumber(target.c)} KRY</span>`);
                if (target.d > 0) costParts.push(`<span style="color:#63e0a1;font-family:monospace;">${App.Utils.fmtNumber(target.d)} DEU</span>`);
                let costLineHtml = costParts.join('<span style="color:rgba(255,255,255,0.15);margin:0 4px;">·</span>');

                // ── Dynamiczne segmenty (poziomy + mnożnik planet) ──
                let levelSteps = (target.lT && target.lF && target.lT > target.lF) ? (target.lT - target.lF) : 1;
                let planetMult = target.multiplier || 1;
                let totalSegments = levelSteps * planetMult;

                // Ile pełnych segmentów możemy zbudować za to, co aktualnie mamy w magazynach
                let affordableSteps = totalSegments;
                if (target.m > 0) affordableSteps = Math.min(affordableSteps, Math.floor(effM / (target.m / totalSegments)));
                if (target.c > 0) affordableSteps = Math.min(affordableSteps, Math.floor(effC / (target.c / totalSegments)));
                if (target.d > 0) affordableSteps = Math.min(affordableSteps, Math.floor(effD / (target.d / totalSegments)));
                affordableSteps = Math.max(0, affordableSteps);

                // Obliczamy udział procentowy zielonego i pomarańczowego paska
                let greenPct = (affordableSteps / totalSegments) * 100;
                let orangePct = Math.max(0, overallPct - greenPct);

                // Markery na ogólnym pasku dla wszystkich segmentów (zarówno od poziomów jak i planet)
                let markers_overall = '';
                if (totalSegments > 1) {
                    for (let i = 1; i < totalSegments; i++) {
                        let mPct = (i / totalSegments) * 100;
                        markers_overall += `<div style="position:absolute;left:${mPct}%;top:0;bottom:0;width:1px;background:rgba(255,255,255,0.4);z-index:2;"></div>`;
                    }
                }

                // ── Pasek ogólny (zielony = gotowe segmenty, pomarańczowy = postęp do kolejnego) ──
                let overallBar = `<div style="height:3px; background:rgba(255,255,255,0.07); border-radius:2px; overflow:hidden; margin-bottom:4px; position:relative; display:flex;">
                    ${markers_overall}
                    <div style="width:${greenPct}%; background:#63e0a1; height:100%; transition:width 0.5s;"></div>
                    <div style="width:${orangePct}%; background:linear-gradient(90deg,#ff9f5a,#ff9f5a); height:100%; transition:width 0.5s;"></div>
                </div>`;

                // ── Mini paski per zasób ──
                let miniBarRow = '';
                if (miniRes.length > 0) {
                    // [v54.55] Dodanie wyświetlania braków surowców przy mini-paskach
miniBarRow = `<div style="display:flex; gap:6px; margin-bottom:5px;">` +
    miniRes.map(r => {
        // Obliczamy ile brakuje (jeśli procent < 100)
        let targetVal = 0;
        // Znajdźmy surowiec w obiekcie target, żeby mieć wartość docelową
        if (r.label === 'M') targetVal = target.m;
        else if (r.label === 'K') targetVal = target.c;
        else if (r.label === 'D') targetVal = target.d;

        // Obliczamy brak: (100 - procent) / 100 * cel
        let missingVal = targetVal > 0 ? Math.max(0, targetVal - (targetVal * (parseFloat(r.pct) / 100))) : 0;
        let missingText = missingVal > 0 ? `<div style="font-size:7px; color:#8298af; margin-top:-2px;">${App.Utils.fmtNumber(missingVal)}</div>` : '';

        return `
        <div style="display:flex; align-items:center; gap:3px; flex:1; min-width:0;">
            <span style="color:${r.color}; font-size:8px; font-weight:700; flex-shrink:0; width:11px;">${r.label}</span>
            <div style="flex:1; height:4px; background:rgba(255,255,255,0.06); border-radius:2px; overflow:hidden;">
                <div style="width:${r.pct}%; height:100%; background:${r.color}; border-radius:2px;"></div>
            </div>
            <div style="text-align:right; flex-shrink:0; width:30px;">
                <div style="color:${parseFloat(r.pct)>=100?'#63e0a1':'#fff'}; font-size:8px; font-weight:600;">${r.pct}%</div>
                ${missingText}
            </div>
        </div>`;
    }).join('') +
`</div>`;
                }

               // ── Trade hint (jeśli gotowe) ──
                let tradeHintCard = (trBarReadyM || trBarReadyC || trBarReadyD)
                    ? `<div class="ogc-trade-ready" style="font-size:8px; color:#63e0a1; margin-bottom:4px; cursor:pointer;" onclick="let u=window.location.origin+window.location.pathname.replace(/index\\.php.*/,'')+'index.php?page=ingame&component=trader'; window.location.href=u;">⚖️ wymień aby zakończyć cel →</div>`
                    : '';

                let autoQueueBadge = App.Storage.getBool('ogc_auto_queue', false)
                    ? `<span style="display:inline-flex;align-items:center;justify-content:center;background:rgba(255,159,90,0.2);border:1px solid rgba(255,159,90,0.4);border-radius:3px;font-size:8px;padding:0 4px;margin-right:5px;color:#ff9f5a;flex-shrink:0;">#${idx+1}</span>`
                    : '';

                // --- OBLICZANIE DT (CAŁKOWITY KOSZT - KULOODPORNE) ---
                let rawCap = localStorage.getItem('ogc_dt_cap') || '25000';
                let dtCap = parseInt(String(rawCap).replace(/[^0-9]/g, ''), 10) || 25000;

                // [v54.843] FIX: formularz celu zapisuje koszty JUŻ PRZEMNOŻONE przez mnożnik (calcGoal: total.m *= mult),
                //   a poniżej mnożyłem je jeszcze raz — „Wymagane DT" było zawyżone dokładnie ×mnożnik (np. cel ×13 pokazywał
                //   13× za dużo transporterów). Reszta panelu (paski, ETA, handel) używa target.m jako sumy i jest spójna.
                // Pobieramy bazowe koszty i upewniamy się, że nie mają w sobie kropek od formatowania (unikamy błędu NaN)
                let cleanM = parseInt(String(target.m || 0).replace(/[^0-9]/g, ''), 10) || 0;
                let cleanC = parseInt(String(target.c || 0).replace(/[^0-9]/g, ''), 10) || 0;
                let cleanD = parseInt(String(target.d || 0).replace(/[^0-9]/g, ''), 10) || 0;

                // Sumujemy całkowity koszt i mnożymy (przydatne jeśli cel to np. kilkanaście sztuk statków)
                let sumTargetRes = cleanM + cleanC + cleanD;
                let dtNeeded = Math.ceil(sumTargetRes / dtCap);

                // [v54.660] Czy użytkownik wpisał własną pojemność? (flaga lub wartość != domyślne 25000)
                let dtIsSet = (localStorage.getItem('ogc_dt_cap_set') === '1')
                           || (localStorage.getItem('ogc_dt_cap') !== null && dtCap !== 25000);
                let dtHint = dtIsSet
                    ? ''
                    : `<span class="ogc-dt-hint ogc-dt-settings-btn" title="Kliknij, aby ustawić pojemność DT (lub otwórz w Stoczni detal „?" Dużego Transportera — uzupełni się sama)">wpisz pojemność ⮕</span>`;

                let dtRedBox = `
                    <div style="border: 1px solid rgba(255,255,255,0.08); background: rgba(0,0,0,0.18); border-radius: 3px; padding: 3px 8px; margin-top: 6px; display: flex; align-items: center; justify-content: space-between; font-size: 9px;" title="Ile Dużych Transporterów (przy ustawionej pojemności) zabierze surowce potrzebne na cały cel.">
                        <span style="color: #8298af;">🚚 Wymagane DT na cały cel: <b style="color: #dce9f6; font-size: 10px;">${dtNeeded > 0 ? dtNeeded.toLocaleString('pl-PL') : 0}</b></span>
                        <span style="display:flex; align-items:center;">${dtHint}<span class="ogc-dt-settings-btn" title="Kliknij, aby zmienić pojemność DT" style="cursor: pointer; font-size: 12px; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'">⚙️</span></span>
                    </div>`;

                // --- GŁÓWNY HTML ZAKŁADKI CELU ---
                goalsHtmlCombined += `
                    <div class="ogc-goal-item" draggable="true" data-goal-idx="${target._origIdx}" style="border-bottom:1px solid rgba(255,255,255,0.06); background:rgba(255,159,90,0.03); padding:8px 12px 8px 14px; position:relative; cursor:default;">
                        <div style="position:absolute; top:6px; right:6px; display:flex; gap:2px; z-index:2;">
                            <button class="ogc-collapse-goal-btn ogc-goal-act-btn" data-idx="${target._origIdx}" style="font-size:9px;line-height:1;color:var(--t1,#8298af);" title="${isCollapsed?'Rozwiń':'Zwiń'}">${isCollapsed?'▶':'▼'}</button>
                            <button class="ogc-edit-goal-btn ogc-goal-act-btn" data-idx="${target._origIdx}" style="font-size:11px;" title="Edytuj">✏️</button>
                            <button class="ogc-del-goal-btn ogc-goal-act-btn" data-idx="${target._origIdx}" style="font-size:10px;" title="Usuń">✕</button>
                        </div>
                        <div style="display:flex; align-items:center; gap:5px; padding-right:64px; margin-bottom:${isCollapsed?'4px':'6px'};">
                            <span class="ogc-drag-handle" style="color:rgba(255,255,255,0.12);font-size:11px;cursor:grab;flex-shrink:0;user-select:none;" title="Przeciągnij">⠿</span>
                            ${autoQueueBadge}
                            <span ${App.Features.Amort && App.Features.Amort.goalTarget(target) ? `class="ogc-goal-go" data-idx="${target._origIdx}" title="Przejdź do karty z tym celem${target.roi && target.roi.p ? ' (' + target.roi.p + ')' : ''}" ` : ''}style="color:var(--t0,#dce9f6);font-weight:600;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${goalDisplayName}</span>
                            ${goalSubtitle ? `<span style="color:var(--t2,#5d7188);font-size:9px;font-weight:400;flex-shrink:0;">${goalSubtitle}</span>` : ''}
                        </div>
                        ${(() => { try {   // [v54.872] data z Planu rozbudowy (📈 Zwrot → Plan)
                            const A = App.Features.Amort, ea = A && A.goalEta ? A.goalEta(target) : null; if (!ea) return '';
                            const now = Date.now(), sur = ea.a <= now + 60000 ? 'surowce są' : 'surowce ok. ' + A._when(ea.a);
                            const op = _onPl[target._origIdx], notHere = op && !op.ok && ea.a <= now + 60000;   // [v54.903] pula konta wystarcza, ale na planecie celu brakuje
                            const go = A.goalTarget(target) && ea.a <= now + 60000 && !notHere;   // [v54.901] „surowce są” → klik = przejście do budynku / badania
                            const txt = notHere ? (op.fly ? 'surowce w drodze ✈' + (op.fly.arr ? ' — przylot ' + new Date(op.fly.arr * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '') : 'surowce na koncie — dowieź na ' + op.pl) : sur;
                            return `<div ${go ? `class="ogc-goal-go" data-idx="${target._origIdx}" ` : ''}style="font-size:9px; color:${notHere ? (op.fly ? '#7fb4ff' : '#ff9f5a') : '#63e0a1'}; margin:-2px 0 5px 16px;" title="${go ? 'Surowce są na planecie celu — klik: przejdź do budynku / badania' : notHere ? 'Na planecie celu brakuje surowców — dowieź je (podsumowanie nad listą: 📦 Wyślij surowce)' : 'Z zakładki Plan w 📈 Zwrot (wspólna pula surowców konta, kolejki budowy)'}">📅 ${txt} · koniec ${A._when(ea.e)}</div>`;
                        } catch (_) { return ''; } })()}
                        ${isCollapsed ? collapsedView : `
                        <div style="font-size:9px; margin-bottom:6px; display:flex; flex-wrap:wrap; gap:4px 0;">${costLineHtml}</div>
                        ${gravInfoHtml}
                        ${overallBar}
                        ${miniBarRow}
                        ${tradeHintCard}
                        ${localEtaHtml}
                        ${dtRedBox}`}
                    </div>`;
            });

            // NOWY BLOK: Obliczanie i renderowanie ETA z handlem (dla pojedynczego celu oraz sumy celów)
            if (goalsWithOrigIdx.length > 0) {
                // [v54.55] Odejmujemy rezerwę FS od puli przy ETA sumy celów
                let totalReqM = Math.max(0, sumTargetM - Math.max(0, totalM - (fsResGlobal.m || 0)));
                let totalReqC = Math.max(0, sumTargetC - Math.max(0, totalC - (fsResGlobal.c || 0)));
                let totalReqD = Math.max(0, sumTargetD - Math.max(0, totalD - (fsResGlobal.d || 0)));

                let effProdM = prodM + cM_hr, effProdC = prodC + cC_hr, effProdD = prodD + cD_hr;
                let totalMaxHours = 0;

                if (totalReqM > 0) totalMaxHours = Math.max(totalMaxHours, effProdM > 0 ? totalReqM / effProdM : Infinity);
                if (totalReqC > 0) totalMaxHours = Math.max(totalMaxHours, effProdC > 0 ? totalReqC / effProdC : Infinity);
                if (totalReqD > 0) totalMaxHours = Math.max(totalMaxHours, effProdD > 0 ? totalReqD / effProdD : Infinity);

                // --- KALKULACJA HANDLOWA Z UŻYCIEM WŁASNEGO PRZELICZNIKA I BAZY ---
                let ratio = App.Storage.get('ogc_trade_ratio', {m:3, c:2, d:1});
                if (!ratio.m || ratio.m <= 0) ratio.m = 3;
                if (!ratio.c || ratio.c <= 0) ratio.c = 2;
                if (!ratio.d || ratio.d <= 0) ratio.d = 1;

                let tradeBase2 = App.Storage.getRaw('ogc_trade_base', 'm');
                const bV2 = { m: ratio.m, c: ratio.c, d: ratio.d };
                const baseVal2 = bV2[tradeBase2] || bV2.m;
                let mMult = baseVal2 / bV2.m;
                let cMult = baseVal2 / bV2.c;
                let dMult = baseVal2 / bV2.d;
                let ratioText = `${ratio.m}:${ratio.c}:${ratio.d}`;

                // Rezerwa FS — odejmowana od aktualnej puli przed liczeniem handlu
                let fsRes = fsResGlobal;
                let availM = Math.max(0, totalM - (fsRes.m || 0));
                let availC = Math.max(0, totalC - (fsRes.c || 0));
                let availD = Math.max(0, totalD - (fsRes.d || 0));
                let hasReserve = (fsRes.m > 0 || fsRes.c > 0 || fsRes.d > 0);

                let totalTargetMU = (sumTargetM * mMult) + (sumTargetC * cMult) + (sumTargetD * dMult);
                let totalCurrentMU = (availM * mMult) + (availC * cMult) + (availD * dMult);
                let prodMU = (effProdM * mMult) + (effProdC * cMult) + (effProdD * dMult);

                let missingMU = totalTargetMU - totalCurrentMU;
                let tradeMaxHours = 0;
                let tradeHtml = '';

                if (missingMU > 0 && prodMU > 0) {
                    tradeMaxHours = missingMU / prodMU;
                } else if (missingMU <= 0 && totalMaxHours > 0 && totalMaxHours !== Infinity) {
                    tradeMaxHours = 0; // Gotowe od razu!
                } else {
                    tradeMaxHours = Infinity;
                }

                if (totalMaxHours > 0 && totalMaxHours !== Infinity) {
                    let isFaster = tradeMaxHours < (totalMaxHours - 1);
                    let savedDays = ((totalMaxHours - tradeMaxHours) / 24).toFixed(1);

                    let tradeTopRight = '';
                    let tradeBottom = '';
                    let tradeSpeedup = ''; // Nowa zmienna dla podtytułu

                    if (isFaster && tradeMaxHours !== Infinity) {
                        let daysNum = tradeMaxHours / 24;
                        let tradeDateStr, tradeDaysStr;
                        if (daysNum > 999) {
                            tradeDateStr = "Ponad 3 lata";
                            tradeDaysStr = "> 999";
                        } else {
                            let tradeDate = new Date(Date.now() + tradeMaxHours * 3600 * 1000);
                            let pad = (n) => n < 10 ? '0'+n : n;
                            tradeDateStr = `${pad(tradeDate.getDate())}/${pad(tradeDate.getMonth()+1)}/${tradeDate.getFullYear()} ${pad(tradeDate.getHours())}:${pad(tradeDate.getMinutes())}`;
                            tradeDaysStr = daysNum.toFixed(1);
                        }

                        tradeTopRight = `
                            <div style="text-align:right;">
                                <span style="color:#5b9dff; font-family:monospace; font-weight:bold; font-size:11px;">${tradeDateStr}</span>
                                <div style="color:#8298af; font-size:9px;">za ${tradeDaysStr} dni</div>
                            </div>`;

                        // Wymień/Na: = AKTUALNE braki (z rezerwą), nie przyszły surplus ETA
                        // Dzięki temu rezerwa ma natychmiastowy i widoczny wpływ na liczby
                        let nowShortM = Math.max(0, sumTargetM - availM);
                        let nowShortC = Math.max(0, sumTargetC - availC);
                        let nowShortD = Math.max(0, sumTargetD - availD);
                        let nowSurpM  = Math.max(0, availM - sumTargetM);
                        let nowSurpC  = Math.max(0, availC - sumTargetC);
                        let nowSurpD  = Math.max(0, availD - sumTargetD);

                        // [v54.802] FIX: brak WŁASNY wybranego surowca bazowego (★).
                        //   shortLines poniżej celowo POMIJA bazę (tradeBase2 !== 'x'), bo zakłada,
                        //   że bazowy surowiec sprzedajemy więc nie może go "brakować". Ale gdy
                        //   użytkownik ma jako ★ ustawiony akurat surowiec, który dla TEGO celu jest
                        //   deficytowy (np. MET przy 17,9% postępu), jego brak nie pojawiał się NIGDZIE
                        //   w panelu handlu — mimo że to on realnie blokuje ukończenie celu.
                        let baseOwnShort = tradeBase2 === 'm' ? nowShortM : tradeBase2 === 'c' ? nowShortC : nowShortD;

                        // Ile surowca bazowego potrzeba sprzedać by pokryć braki pozostałych
                        let buyNeededMU =
                            (tradeBase2 !== 'm' ? nowShortM * mMult : 0) +
                            (tradeBase2 !== 'c' ? nowShortC * cMult : 0) +
                            (tradeBase2 !== 'd' ? nowShortD * dMult : 0);

                        // Nadwyżka surowca bazowego (co mamy ponad cel)
                        let baseSurplus =
                            tradeBase2 === 'm' ? nowSurpM :
                            tradeBase2 === 'c' ? nowSurpC : nowSurpD;
                        let baseSurplusMU = baseSurplus * (tradeBase2 === 'm' ? mMult : tradeBase2 === 'c' ? cMult : dMult);

                        // Ile faktycznie możemy sprzedać (min nadwyżki i potrzeby)
                        let sellMU = Math.min(baseSurplusMU, buyNeededMU);
                        let sellAmt =
                            tradeBase2 === 'm' ? sellMU / mMult :
                            tradeBase2 === 'c' ? sellMU / cMult : sellMU / dMult;

                        let readyBase = baseSurplusMU >= buyNeededMU && buyNeededMU > 0;

                        let sellName = tradeBase2 === 'm' ? 'MET' : tradeBase2 === 'c' ? 'KRY' : 'DEU';


                        let buyRowsHtml = '';
                        let reserveHtml = '';
                        if (hasReserve) {
                            let resParts = [];
                            if (fsRes.m > 0) resParts.push(`<span style="color:#8298af;">${App.Utils.formatPretty(fsRes.m)} MET</span>`);
                            if (fsRes.c > 0) resParts.push(`<span style="color:#5b9dff;">${App.Utils.formatPretty(fsRes.c)} KRY</span>`);
                            if (fsRes.d > 0) resParts.push(`<span style="color:#63e0a1;">${App.Utils.formatPretty(fsRes.d)} DEU</span>`);
                            reserveHtml = `<div style="font-size:9px; color:#5d7188; margin-top:3px;">🔒 Rezerwa FS: ${resParts.join(' · ')}</div>`;
                        }

                        if (readyBase) {
                            // ✓ Masz wystarczającą nadwyżkę — pokaż dokładnie ile wysłać i co dostaniesz
                            let receiveLines = '';
                            if (tradeBase2 !== 'm' && nowShortM > 0) receiveLines += `<div style="padding:2px 0 2px 8px; border-bottom:1px solid rgba(255,255,255,0.04); display:flex; justify-content:space-between;"><span style="color:#8298af;">→ MET</span><span style="color:#8298af; font-family:'JetBrains Mono','Consolas',monospace; font-weight:600;">${App.Utils.formatPretty(Math.ceil(nowShortM))}</span></div>`;
                            if (tradeBase2 !== 'c' && nowShortC > 0) receiveLines += `<div style="padding:2px 0 2px 8px; border-bottom:1px solid rgba(255,255,255,0.04); display:flex; justify-content:space-between;"><span style="color:#5b9dff;">→ KRY</span><span style="color:#5b9dff; font-family:'JetBrains Mono','Consolas',monospace; font-weight:600;">${App.Utils.formatPretty(Math.ceil(nowShortC))}</span></div>`;
                            if (tradeBase2 !== 'd' && nowShortD > 0) receiveLines += `<div style="padding:2px 0 2px 8px; border-bottom:1px solid rgba(255,255,255,0.04); display:flex; justify-content:space-between;"><span style="color:#63e0a1;">→ DEU</span><span style="color:#63e0a1; font-family:'JetBrains Mono','Consolas',monospace; font-weight:600;">${App.Utils.formatPretty(Math.ceil(nowShortD))}</span></div>`;

                            buyRowsHtml = `
                                <div style="padding:2px 0;">
                                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
                                        <span style="color:#63e0a1; font-weight:700; cursor:pointer;" class="ogc-trade-ready"
                                            onclick="let u=window.location.origin+window.location.pathname.replace(/index\\.php.*/,'')+'index.php?page=ingame&component=trader'; window.location.href=u;"
                                            title="Kliknij — przejdzie do handlarza">Wymień: ${App.Utils.formatPretty(Math.ceil(sellAmt))} ${sellName} ✓ →</span>
                                        <span style="color:#5d7188; font-size:9px;">nadwyżka: ${App.Utils.formatPretty(Math.round(baseSurplus))}</span>
                                    </div>
                                    ${receiveLines}
                                </div>`;
                        } else {
                            // ✗ Za mała nadwyżka — pokaż masz vs potrzeba dla bazy, brakuje dla reszty
                            let baseNeededAmt =
                                tradeBase2 === 'm' ? buyNeededMU / mMult :
                                tradeBase2 === 'c' ? buyNeededMU / cMult : buyNeededMU / dMult;

                            // --- KOD: Obliczanie paczek i kosztu w Antymaterii ---
                            // [v54.804] Ujednolicono paczki z produkcją EFEKTYWNĄ, bo dawna „czysta kopalnia" nie
                            //   uwzględniała Crawlerów i dawała absurdalnie zawyżone liczby paczek względem dni.
                            // [v54.807] Crawlery są już poprawnie wliczone w SAM prodM/C/D (max z odczytu per-planeta
                            //   i Imperium) — nie trzeba już sięgać po effProdM z tego powodu.
                            // [v54.808] FIX: effProdM = prodM + cM_hr, gdzie cM_hr to RĘCZNY szacunek dochodu
                            //   z EKSPEDYCJI (ogc_custom_income), używany słusznie w ETA (🐢 dni — realny czas
                            //   oczekiwania łącznie z ekspedycjami). Ale realny "Pakiet Metalu" w Sklepie daje
                            //   WYŁĄCZNIE dzienną produkcję EKONOMICZNĄ (kopalnie+Crawlery) — ekspedycje to
                            //   losowy łup z flot, nie "produkcja planet", i pakiet ich nie doda. Licząc paczki
                            //   z effProdM (z ekspedycjami) zaniżało to ich liczbę — user zgłosił: przy ~1,25G/dzień
                            //   z ekonomii i resztą z ekspedycji, 28 paczek dałoby tylko ~35G, nie 126,18G potrzeba.
                            //   Paczki liczą się teraz z prodM/C/D (czysta ekonomia, z Crawlerami, BEZ ekspedycji)
                            //   — dni (🐢/⏳) nadal z effProdM/C/D (z ekspedycjami) — to dwie różne, celowo odmienne miary.
                            let dailyProdBase = (tradeBase2 === 'm' ? prodM : tradeBase2 === 'c' ? prodC : prodD) * 24;
                            let missingToBuy = Math.max(0, baseNeededAmt - baseSurplus);

                            // Oblicz ile paczek każdego surowca potrzeba osobno
                            let dailyM = prodM * 24, dailyC = prodC * 24, dailyD = prodD * 24;
                            let packsNeededM = (tradeBase2 !== 'm' && nowShortM > 0 && dailyM > 0) ? Math.ceil(nowShortM / dailyM) : 0;
                            let packsNeededC = (tradeBase2 !== 'c' && nowShortC > 0 && dailyC > 0) ? Math.ceil(nowShortC / dailyC) : 0;
                            let packsNeededD = (tradeBase2 !== 'd' && nowShortD > 0 && dailyD > 0) ? Math.ceil(nowShortD / dailyD) : 0;
                            // Dla bazy — ile brakuje do pokrycia wymiany
                            let packsNeededBase = dailyProdBase > 0 && missingToBuy > 0 ? Math.ceil(missingToBuy / dailyProdBase) : 0;
                            // [v54.802] Dla bazy — ile paczek pokryje jej WŁASNY brak (cel), osobno od potrzeb handlu powyżej
                            let packsNeededBaseOwn = dailyProdBase > 0 && baseOwnShort > 0 ? Math.ceil(baseOwnShort / dailyProdBase) : 0;

                            const _shopBtn = (type, n, color, isBest) => {
                                if (n <= 0) return '';
                                let uuid = App.Features.Shop._shopUrls[type];
                                let url  = App.Features.Shop._shopUrl(uuid);
                                let costN = n * (type === 'metal' ? 60000 : type === 'crystal' ? 120000 : 180000);
                                let costP = Math.round(costN * 0.7);
                                let tip = `${n}x Pakiet ${type==='metal'?'Metalu':type==='crystal'?'Kryształu':'Deuterium'}\nNormalnie: ${App.Utils.formatPretty(costN)} AM\nPromocja -30%: ${App.Utils.formatPretty(costP)} AM\n\nKliknij → sklep`;
                                let bestStyle = isBest
                                    ? `--ogc-best-c:${color}; border-color:${color}bb; box-shadow:0 0 5px ${color}88, 0 0 10px ${color}44;`
                                    : '';
                                return `<span style="cursor:pointer; color:${color}; background:rgba(0,0,0,0.35); border:1px solid ${color}44; padding:1px 6px; border-radius:3px; font-weight:700; font-size:9px; white-space:nowrap; flex-shrink:0; margin-left:4px; transition:border-color 0.15s, box-shadow 0.15s; ${bestStyle}"
                                    title="${tip}${isBest ? '\n\n★ Najlepsza wartość za AM' : ''}"
                                    onmouseover="this.style.background='rgba(0,0,0,0.55)'; this.style.borderColor='${color}cc';"
                                    onmouseout="this.style.background='rgba(0,0,0,0.35)'; this.style.borderColor='${isBest ? color+'cc' : color+'44'}';"
                                    onclick="window.location.href='${url}'">📦 ${n}×${isBest ? ' ★' : ''}</span>`;
                            };

                            // ── Wyznacz najlepszą paczkę: wartość w MU (jedn. handlowe) za 1 AM ──
                            // 1 paczka kosztuje: MET=60k, KRY=120k, DEU=180k AM
                            // 1 paczka daje: dzienną produkcję EKONOMICZNĄ (kopalnie + Crawlery, BEZ ekspedycji) danego surowca — [v54.808]
                            // Wartość = surowiec * mnożnik handlowy / koszt_AM
                            const _packVal = (type) => {
                                let daily = type === 'metal' ? dailyM : type === 'crystal' ? dailyC : dailyD;
                                let mult  = type === 'metal' ? mMult  : type === 'crystal' ? cMult  : dMult;
                                let cost  = type === 'metal' ? 60000  : type === 'crystal' ? 120000 : 180000;
                                return daily * mult / cost;
                            };
                            let candidates = [];
                            if (packsNeededM > 0) candidates.push({ type: 'metal',   val: _packVal('metal')   });
                            if (packsNeededC > 0) candidates.push({ type: 'crystal', val: _packVal('crystal') });
                            if (packsNeededD > 0) candidates.push({ type: 'deuter',  val: _packVal('deuter')  });
                            if (packsNeededBase > 0) {
                                let btype = tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter';
                                if (!candidates.find(c => c.type === btype)) candidates.push({ type: btype, val: _packVal(btype) });
                            }
                            // [v54.802] Uwzględnij też WŁASNY brak bazy (baseOwnShort) w wyborze ★ najlepszej paczki —
                            //   wcześniej ten typ w ogóle nie wchodził do candidates, mimo że to często jedyna realna potrzeba.
                            if (packsNeededBaseOwn > 0) {
                                let btype = tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter';
                                if (!candidates.find(c => c.type === btype)) candidates.push({ type: btype, val: _packVal(btype) });
                            }
                            let bestType = candidates.length > 0
                                ? candidates.sort((a, b) => b.val - a.val)[0].type
                                : null;

                            let packagesHtml = _shopBtn(tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter', packsNeededBase, tradeBase2 === 'm' ? '#8298af' : tradeBase2 === 'c' ? '#5b9dff' : '#63e0a1', bestType === (tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter'));
                            // -----------------------------------------------------

                            // [v54.664] Wąskie gardło — surowiec o najdłuższym czasie zbierania.
                            // [v54.672] Czas liczony z produkcji EFEKTYWNEJ (kopalnie + ekspedycje/farma),
                            //   spójnie z „Czekać/Handel" i ETA. Wcześniej szło z samych kopalń → liczby się kłóciły
                            //   (np. 🐢 metalu 574d z kopalń, a cel z handlem 89d z ekspedycjami).
                            //   [v54.808] Liczba paczek NIE korzysta z produkcji efektywnej — wróciła do prodM/C/D
                            //   (czysta ekonomia, ale z Crawlerami dzięki v54.807). Dni (ETA/🐢) nadal liczą się
                            //   z produkcji efektywnej (poniżej) — to rozmyślnie dwie różne miary, patrz komentarz
                            //   przy dailyProdBase/dailyM/dailyC/dailyD wyżej.
                            let _effDM = effProdM * 24, _effDC = effProdC * 24, _effDD = effProdD * 24;
                            let _effDBase = tradeBase2 === 'm' ? _effDM : tradeBase2 === 'c' ? _effDC : _effDD;
                            let _etaBase = (missingToBuy > 0 && _effDBase > 0) ? missingToBuy / _effDBase : 0;
                            let _etaM    = (tradeBase2 !== 'm' && nowShortM > 0 && _effDM > 0) ? nowShortM / _effDM : 0;
                            let _etaC    = (tradeBase2 !== 'c' && nowShortC > 0 && _effDC > 0) ? nowShortC / _effDC : 0;
                            let _etaD    = (tradeBase2 !== 'd' && nowShortD > 0 && _effDD > 0) ? nowShortD / _effDD : 0;
                            // [v54.802] Czas zebrania WŁASNEGO braku bazy — bez tego było niepoliczalne/niewidoczne w ogóle
                            let _etaBaseOwn = (baseOwnShort > 0 && _effDBase > 0) ? baseOwnShort / _effDBase : 0;
                            let _etaList = [['base', _etaBase], ['m', _etaM], ['c', _etaC], ['d', _etaD], ['baseOwn', _etaBaseOwn]].filter(e => e[1] > 0);
                            let _slowKey = null;
                            if (_etaList.length >= 1) { _etaList.sort((a, b) => b[1] - a[1]); _slowKey = _etaList[0][0]; }

                            const _resNm   = (k) => k === 'm' ? 'MET' : k === 'c' ? 'KRY' : k === 'd' ? 'DEU' : sellName;
                            let _prodSrc = (customInc.m > 0 || customInc.c > 0 || customInc.d > 0) ? 'produkcji (kopalnie + ekspedycje/farma)' : 'własnej produkcji';
                            let _baseMult  = tradeBase2 === 'm' ? mMult : tradeBase2 === 'c' ? cMult : dMult;
                            const _etaOf   = (k) => k === 'base' ? _etaBase : k === 'm' ? _etaM : k === 'c' ? _etaC : k === 'd' ? _etaD : k === 'baseOwn' ? _etaBaseOwn : 0;
                            const _shortOf = (k) => k === 'm' ? nowShortM : k === 'c' ? nowShortC : k === 'd' ? nowShortD : missingToBuy;
                            const _multOf  = (k) => k === 'm' ? mMult : k === 'c' ? cMult : k === 'd' ? dMult : _baseMult;
                            const _dLabel  = (days) => days >= 1 ? '~' + Math.ceil(days) + 'd' : '<1d';
                            // Baza do oddania, by przez handel pokryć brak danego surowca: brak · multSurowca / multBazy.
                            const _baseTradeFor = (k) => (k !== 'base' && _baseMult > 0) ? (_shortOf(k) * _multOf(k) / _baseMult) : 0;
                            // [v54.802] Gdy sam surowiec bazowy (★) jest deficytowy dla celu, handlując NIM samym
                            //   niczego nie zyskasz. Sprawdź, czy nadwyżka jednego z pozostałych dwóch surowców
                            //   wystarczy, by (odwrotnym handlem) dokupić brakującą bazę — i podpowiedz to userowi.
                            const _altForBaseOwn = () => {
                                if (baseOwnShort <= 0 || _baseMult <= 0) return null;
                                let needMU = baseOwnShort * _baseMult;
                                let alts = [];
                                if (tradeBase2 !== 'm') alts.push({ name: 'MET', surplus: nowSurpM, mult: mMult });
                                if (tradeBase2 !== 'c') alts.push({ name: 'KRY', surplus: nowSurpC, mult: cMult });
                                if (tradeBase2 !== 'd') alts.push({ name: 'DEU', surplus: nowSurpD, mult: dMult });
                                alts.forEach(a => { a.surplusMU = a.surplus * a.mult; });
                                alts = alts.filter(a => a.surplusMU > 0).sort((a, b) => b.surplusMU - a.surplusMU);
                                if (alts.length === 0) return null;
                                let full = alts.find(a => a.surplusMU >= needMU);
                                let best = full || alts[0];
                                let neededAmt = needMU / best.mult;
                                return { name: best.name, surplus: best.surplus, neededAmt, covers: !!full };
                            };
                            // Tooltip per surowiec: czas zbierania (efektywny) + (dla kupowanych) ile bazy oddać przez handel.
                            const _tipFor = (k) => {
                                let e = _etaOf(k); if (e <= 0) return '';
                                let dl = _dLabel(e);
                                let head = (k === _slowKey) ? `Wąskie gardło — ${_resNm(k)}` : _resNm(k);
                                if (k === 'base') return `${head}: baza handlu, zbiera się ${dl} z ${_prodSrc}. Wymianą go nie zdobędziesz — trzeba je wyprodukować/uzbierać.`;
                                if (k === 'baseOwn') {
                                    let base = `${head}: to Twój wybrany surowiec bazowy (★) — sprzedając go samego nie zdobędziesz brakującej ilości. Zbiera się ${dl} z ${_prodSrc}.`;
                                    let alt = _altForBaseOwn();
                                    if (alt) {
                                        base += alt.covers
                                            ? `\n\n💡 Masz nadwyżkę ${App.Utils.formatPretty(Math.round(alt.surplus))} ${alt.name} — sprzedaj ~${App.Utils.formatPretty(Math.ceil(alt.neededAmt))} ${alt.name} u handlarza, by od razu dokupić brakujący ${sellName}. Ewentualnie zmień surowiec bazowy (⚙️) na ${alt.name}.`
                                            : `\n\n💡 Nadwyżka ${alt.name} (${App.Utils.formatPretty(Math.round(alt.surplus))}) pokryje część braku — resztę musisz wyprodukować.`;
                                    }
                                    return base;
                                }
                                let bt = _baseTradeFor(k);
                                return `${head}: zbiera się ${dl} z ${_prodSrc}.\nAby zdobyć brakujące ${App.Utils.formatPretty(Math.ceil(_shortOf(k)))} ${_resNm(k)} przez handel ${ratioText}: oddaj ~${App.Utils.formatPretty(Math.ceil(bt))} ${sellName}.`;
                            };
                            const _tipAttr = (k) => { let t = _tipFor(k); return t ? ` title="${t.replace(/"/g, '&quot;')}"` : ''; };
                            const _cursor  = (k) => _tipFor(k) ? 'cursor:help;' : '';
                            // Chip czasu zbierania: ⏳ dla każdego surowca, 🐢 (wyróżnione) dla wąskiego gardła.
                            // Tooltip dziedziczy z wiersza (title na <div>), więc hover gdziekolwiek pokaże wymianę.
                            const _etaTag = (key) => {
                                let e = _etaOf(key); if (e <= 0) return '';
                                if (key === _slowKey)
                                    return ` <span style="color:#ff9f5a; font-weight:700; font-size:8px; white-space:nowrap; margin-left:4px; padding:0 4px; border:1px solid rgba(255,159,90,0.5); border-radius:3px; background:rgba(255,159,90,0.14);">🐢 ${_dLabel(e)}</span>`;
                                return ` <span style="color:#5d7188; font-weight:600; font-size:8px; white-space:nowrap; margin-left:4px;">⏳ ${_dLabel(e)}</span>`;
                            };

                            // [v54.802] Wiersz WŁASNEGO braku surowca bazowego — realny blocker celu, wcześniej
                            //   nigdzie niepokazywany gdy ★ = akurat deficytowy surowiec (patrz komentarz przy baseOwnShort).
                            let baseOwnColor = tradeBase2 === 'm' ? '#8298af' : tradeBase2 === 'c' ? '#5b9dff' : '#63e0a1';
                            let baseOwnRow = baseOwnShort > 0
                                ? `<div${_tipAttr('baseOwn')} style="padding:3px 0; margin-bottom:2px; border-bottom:1px solid rgba(255,107,122,0.3); color:#ff6b7a; display:flex; justify-content:space-between; align-items:center; ${_cursor('baseOwn')}"><span>⚠ ${sellName} (bazowy) do celu brakuje: <b style="color:${baseOwnColor};">${App.Utils.formatPretty(Math.ceil(baseOwnShort))}</b>${_etaTag('baseOwn')}</span>${_shopBtn(tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter', packsNeededBaseOwn, baseOwnColor, bestType === (tradeBase2 === 'm' ? 'metal' : tradeBase2 === 'c' ? 'crystal' : 'deuter'))}</div>`
                                : '';
                            let baseRow = baseSurplus > 0
                                ? `<div${_tipAttr('base')} style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05); color:#ff9f5a; display:flex; justify-content:space-between; align-items:center; ${_cursor('base')}"><span>${sellName}  nadwyżka: <b>${App.Utils.formatPretty(Math.round(baseSurplus))}</b>  /  potrzeba na handel: <b>${App.Utils.formatPretty(Math.ceil(baseNeededAmt))}</b>${_etaTag('base')}</span>${packagesHtml}</div>`
                                : `<div${_tipAttr('base')} style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05); color:#ff9f5a; display:flex; justify-content:space-between; align-items:center; ${_cursor('base')}"><span>${sellName}  brak nadwyżki  /  potrzeba na handel: <b>${App.Utils.formatPretty(Math.ceil(baseNeededAmt))}</b>${_etaTag('base')}</span>${packagesHtml}</div>`;
                            let shortLines = '';
                            if (tradeBase2 !== 'm' && nowShortM > 0) shortLines += `<div${_tipAttr('m')} style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05); color:#8298af; display:flex; justify-content:space-between; align-items:center; ${_cursor('m')}"><span>MET brakuje: <span style="color:#8298af;">${App.Utils.formatPretty(Math.ceil(nowShortM))}</span>${_etaTag('m')}</span>${_shopBtn('metal',   packsNeededM, '#8298af', bestType === 'metal')}</div>`;
                            if (tradeBase2 !== 'c' && nowShortC > 0) shortLines += `<div${_tipAttr('c')} style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05); color:#8298af; display:flex; justify-content:space-between; align-items:center; ${_cursor('c')}"><span>KRY brakuje: <span style="color:#5b9dff;">${App.Utils.formatPretty(Math.ceil(nowShortC))}</span>${_etaTag('c')}</span>${_shopBtn('crystal', packsNeededC, '#5b9dff', bestType === 'crystal')}</div>`;
                            if (tradeBase2 !== 'd' && nowShortD > 0) shortLines += `<div${_tipAttr('d')} style="padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.05); color:#8298af; display:flex; justify-content:space-between; align-items:center; ${_cursor('d')}"><span>DEU brakuje: <span style="color:#63e0a1;">${App.Utils.formatPretty(Math.ceil(nowShortD))}</span>${_etaTag('d')}</span>${_shopBtn('deuter',  packsNeededD, '#63e0a1', bestType === 'deuter')}</div>`;
                            buyRowsHtml = baseOwnRow + baseRow + shortLines;
                        }

                        tradeBottom = `
                            <div style="border-top:1px solid rgba(91,157,255,0.2); padding-top:5px; margin-top:4px; font-size:9px;">
                                ${buyRowsHtml}
                                ${reserveHtml}
                            </div>`;

                        tradeSpeedup = `<div style="font-size:9px; color:#5b9dff; font-weight:normal; margin-top:2px; margin-left:18px;">(Szybciej o ${savedDays} dni!)</div>`;
                    } else {
                        tradeTopRight = `
                            <div style="text-align:right; font-size:9px; color:#8298af;">
                                Brak oszczędności czasu
                            </div>`;
                    }

                    let headerColor = isFaster ? '#5b9dff' : '#8298af';
                    let borderColor = isFaster ? 'rgba(91,157,255,0.4)' : 'rgba(255, 255, 255, 0.1)';
                    let bgColor = isFaster ? 'rgba(91,157,255,0.1)' : 'rgba(0, 0, 0, 0.2)';

                    let reserveTooltip = hasReserve
                        ? `\n\n🔒 Rezerwa FS odjęta od puli:\n  MET: ${App.Utils.formatPretty(fsRes.m||0)}  KRY: ${App.Utils.formatPretty(fsRes.c||0)}  DEU: ${App.Utils.formatPretty(fsRes.d||0)}\nHandel liczy tylko to co możesz oddać.`
                        : `\n\n💡 Możesz ustawić Rezerwę FS (⚙️)\nby chronić surowce przed wliczeniem do handlu.`;

                    let tooltipText = isFaster
                        ? `Jak to działa?\n\nETA bez handlu: za ${(totalMaxHours/24).toFixed(1)} dni\nETA z handlem: za ${(tradeMaxHours/24).toFixed(1)} dni\n\nW chwili ETA z handlem będziesz mieć nadwyżkę\njednych surowców i brak innych.\n"Wymień" → oddajesz nadwyżkę\n"Na:" → otrzymujesz brakujące\n\nHandel pozwala osiągnąć cel szybciej o ${savedDays} dni,\nale wymaga wykonania wymiany w odpowiednim momencie.${reserveTooltip}`
                        : `Handel ${ratioText} nie przyspiesza tego celu.\nProdukcja jest zbilansowana lub brakuje wszystkich surowców równomiernie.${reserveTooltip}`;

                    // [v54.843] Szczegóły handlu (surowiec bazowy ★, paczki, rezerwa) są domyślnie ZWINIĘTE — kluczowe liczby
                    //   są teraz w karcie „Plan celu" powyżej. Stan zapamiętany w ogc_trade_detail_open.
                    const _detailOpen = App.Storage.getBool('ogc_trade_detail_open', false);
                    // Nowa struktura HTML: Flex-column dla lewej strony
                    tradeHtml = `
                        <div style="padding:6px 10px; border-top:1px solid ${borderColor}; border-bottom:1px solid rgba(255,255,255,0.06); background:${bgColor}; font-size:10px; border-left:3px solid ${borderColor};">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                <div style="display:flex; flex-direction:column;">
                                    <div style="display:flex; align-items:center;">
                                        <span class="ogc-trade-detail-toggle" style="cursor:pointer; color:${headerColor}; margin-right:5px; font-size:10px; user-select:none;" title="Pokaż / ukryj szczegóły handlu (surowiec bazowy ★, paczki, rezerwa)">${_detailOpen ? '▾' : '▸'}</span><span class="ogc-trade-detail-toggle" style="cursor:pointer; color:${headerColor}; font-weight:600;">⚖️ Szczegóły handlu ${ratioText}</span>
                                        <span class="ogc-ratio-btn" style="cursor:pointer; margin-left:6px; font-size:11px; opacity:0.5; transition:0.2s;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.5'" title="Zmień przelicznik handlowy">⚙️</span>
                                        <span style="cursor:default; margin-left:4px; font-size:10px; color:rgba(255,255,255,0.2); border:1px solid rgba(255,255,255,0.15); border-radius:50%; width:14px; height:14px; display:inline-flex; align-items:center; justify-content:center; font-weight:bold; transition:0.2s; flex-shrink:0;" onmouseover="this.style.color='#5b9dff';this.style.borderColor='#5b9dff'" onmouseout="this.style.color='rgba(255,255,255,0.2)';this.style.borderColor='rgba(255,255,255,0.15)'" title="${tooltipText.replace(/"/g, '&quot;')}">?</span>
                                    </div>
                                    ${_detailOpen ? tradeSpeedup : ''}
                                </div>
                                ${_detailOpen ? tradeTopRight : ''}
                            </div>
                            ${_detailOpen ? tradeBottom : ''}
                        </div>`;

                    // [v54.843] „Plan celu" — jedna czytelna karta zamiast rozsianych wierszy: trzy kafelki (czekać / handel / paczki).
                    // [v54.844] Kafelki są WYBIERALNE (kliknięcie zapamiętuje wybór w ogc_plan_mode) i każdy ma własny plan:
                    //   czekać → ile czego zbierzesz do ETA; handel → transakcje u kupca krok po kroku + bilans;
                    //   paczki → ile dostaniesz (np. metalu) i jak go potem wymienić (taniej niż kupować brakujący surowiec).
                    //   Całą matematykę robi App.Utils.planGoal (czysta funkcja, przetestowana niezmiennikami); tu tylko widok.
                    //   Wszystkie trzy plany są w DOM (nieaktywne ukryte), a liczby mają data-* — do testów.
                    {
                        let _wD = (totalMaxHours === Infinity || totalMaxHours <= 0) ? null : totalMaxHours / 24;
                        let _trD = (tradeMaxHours === Infinity) ? null : tradeMaxHours / 24;
                        const _K = ['m', 'c', 'd'];
                        const _mu = { m: mMult, c: cMult, d: dMult };
                        const _nm = { m: 'MET', c: 'KRY', d: 'DEU' };
                        const _col = { m: '#8298af', c: '#5b9dff', d: '#63e0a1' };
                        const _packName = { m: 'Pakiet Metalu', c: 'Pakiet Kryształu', d: 'Pakiet Deuteru' };
                        const _incOn = (customInc.m > 0 || customInc.c > 0 || customInc.d > 0);
                        const pl = App.Utils.planGoal({
                            avail: { m: availM, c: availC, d: availD }, need: { m: sumTargetM, c: sumTargetC, d: sumTargetD },
                            eff: { m: effProdM, c: effProdC, d: effProdD }, eco: { m: prodM, c: prodC, d: prodD },
                            mu: _mu, base: tradeBase2, hoursWait: totalMaxHours
                        });
                        const _pad = (n) => n < 10 ? '0' + n : n;
                        const _lbl = (days) => days === null ? '—' : days > 999 ? '>999 dni' : days <= 0.001 ? 'od ręki' : days < 1 ? '~' + Math.max(1, Math.round(days * 24)) + ' godz.' : '~' + (days < 10 ? days.toFixed(1) : Math.round(days)) + ' dni';
                        const _when = (h) => { if (h === null || !isFinite(h)) return '—'; if (h <= 0.02) return 'teraz'; const d = new Date(Date.now() + h * 3600000); return h < 48 ? `${_pad(d.getDate())}/${_pad(d.getMonth() + 1)} ${_pad(d.getHours())}:${_pad(d.getMinutes())}` : `${_pad(d.getDate())}/${_pad(d.getMonth() + 1)}/${d.getFullYear()}`; };
                        const _f = (v) => App.Utils.fmtNumber(Math.max(0, v));
                        const _tag = (k) => `<span style="color:${_col[k]}; font-weight:700;">${_nm[k]}</span>`;
                        const _val = (k, v) => `<b style="color:${_col[k]};">${_f(v)} ${_nm[k]}</b>`;
                        const _shop = (k) => { const type = k === 'm' ? 'metal' : k === 'c' ? 'crystal' : 'deuter'; const url = App.Features.Shop._shopUrl(App.Features.Shop._shopUrls[type]); return `<span class="ogc-plan-shop" style="cursor:pointer; color:${_col[k]}; border:1px solid ${_col[k]}55; border-radius:3px; padding:0 5px; font-size:8px; white-space:nowrap;" title="Przejdź do Sklepu (${_packName[k]})" onclick="window.location.href='${url}'">Sklep →</span>`; };
                        const _am = (n) => `${_f(n)} AM <span style="color:#5d7188;">(−30%: ${_f(Math.round(n * 0.7))} AM)</span>`;
                        const _tradeBest = (_trD !== null && _wD !== null && _trD < _wD - (1 / 24));
                        const _saved = App.Storage.getRaw('ogc_plan_mode', '');
                        const _mode = ['wait', 'trade', 'packs'].includes(_saved) ? _saved : (_tradeBest ? 'trade' : 'wait');
                        const pk = pl.packs;
                        const _bestPk = pk.best === 'viaTrade' ? { n: pk.viaTrade.n, am: pk.viaTrade.am, tag: 'z wymianą' } : pk.best === 'direct' ? { n: pk.direct.packs, am: pk.direct.am, tag: 'bez wymiany' } : null;
                        const _packsUseless = pk.needed && pk.tradeEnough;     // sama wymiana wystarcza → paczki zbędne
                        const _chip = (plan, icon, label, big, sub, accent, star, extraAttr) => { const sel = _mode === plan; return `<div class="ogc-plan-chip${sel ? ' sel' : ''}" data-plan="${plan}" ${extraAttr || ''} title="Kliknij, aby zobaczyć plan: ${label}${star ? ' (najszybsza droga)' : ''}" style="flex:1; min-width:0; cursor:pointer; border:1px solid ${sel ? accent : 'rgba(255,255,255,0.08)'}; border-bottom:2px solid ${sel ? accent : 'rgba(255,255,255,0.08)'}; background:${sel ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.2)'}; ${sel ? 'box-shadow:0 0 6px ' + accent + '44;' : ''} border-radius:4px; padding:5px 3px; text-align:center;"><div style="color:${accent}; font-size:8px; font-weight:700; text-transform:uppercase; letter-spacing:0.3px; white-space:nowrap;">${icon} ${label}${star ? ' ★' : ''}</div><div style="color:#fff; font-size:12px; font-weight:700; margin:2px 0 1px; white-space:nowrap;">${big}</div><div style="color:#8298af; font-size:8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${sub}</div></div>`; };
                        const chipsHtml = `<div class="ogc-plan-chips" style="display:flex; gap:5px;">`
                            + _chip('wait', '⏳', 'Czekać', _lbl(_wD), _when(totalMaxHours === Infinity ? null : totalMaxHours), '#cbdcf0', !_tradeBest && _wD !== null, `data-days="${_wD === null ? '' : _wD.toFixed(3)}"`)
                            + _chip('trade', '⚖️', 'Handel ' + ratioText, _lbl(_trD), _trD !== null && _trD <= 0.001 ? 'wymiana u kupca' : _when(tradeMaxHours === Infinity ? null : tradeMaxHours), '#ff9f5a', _tradeBest, `data-days="${_trD === null ? '' : _trD.toFixed(3)}"`)
                            + _chip('packs', '📦', 'Paczki', _packsUseless ? 'zbędne' : (_bestPk ? _bestPk.n + ' szt.' : '—'), _packsUseless ? 'wymiana wystarczy' : (_bestPk ? _f(_bestPk.am) + ' AM · ' + _bestPk.tag : (pk.needed ? 'brak produkcji' : 'masz komplet')), '#63e0a1', false,
                                `data-packs="${_bestPk ? _bestPk.n : ''}" data-am="${_bestPk ? _bestPk.am : ''}" data-packs-direct="${pk.direct ? pk.direct.packs : ''}" data-am-direct="${pk.direct ? pk.direct.am : ''}" data-packs-trade="${pk.viaTrade ? pk.viaTrade.n : ''}" data-am-trade="${pk.viaTrade ? pk.viaTrade.am : ''}" data-packs-base="${pk.viaBase ? pk.viaBase.n : ''}" data-am-base="${pk.viaBase ? pk.viaBase.am : ''}"`)
                            + `</div>`;
                        // Wąskie gardło: surowiec, którego brak zbiera się najdłużej (z produkcji efektywnej).
                        let _bn = null;
                        _K.forEach(k => { if (pl.sh[k] > 0) { const e = k === 'm' ? effProdM : k === 'c' ? effProdC : effProdD; const h = e > 0 ? pl.sh[k] / e : Infinity; if (!_bn || h > _bn.h) _bn = { k, h }; } });
                        const bnHtml = _bn ? `<div style="margin-top:6px; color:#8298af; line-height:1.4;">🐢 Wąskie gardło: <b style="color:${_col[_bn.k]};">${_nm[_bn.k]}</b> — brakuje <b style="color:#dce9f6;">${App.Utils.fmtNumber(pl.sh[_bn.k])}</b> · ${_bn.h === Infinity ? 'brak produkcji' : _lbl(_bn.h / 24) + ' produkcji'}</div>` : '';
                        const _box = (accent, mode) => `class="ogc-plan-detail" data-mode="${mode}" style="margin-top:6px; padding:6px 8px; border:1px solid ${accent}55; border-left:3px solid ${accent}; border-radius:3px; background:rgba(0,0,0,0.18); line-height:1.5; display:${_mode === mode ? 'block' : 'none'};"`;
                        const _hd = 'color:#5d7188; font-size:8px; text-transform:uppercase; text-align:right;';
                        const _grid = 'display:grid; grid-template-columns:30px 1fr 1fr 1fr; gap:2px 6px; font-family:monospace; font-size:9px; align-items:baseline; margin-top:4px;';
                        const _stepTx = (t, n) => `<div>${n}) sprzedaj <b style="color:${_col[t.sell]};">${_f(Math.ceil(t.amt))} ${_nm[t.sell]}</b> <span style="color:#8298af;">→ dostaniesz</span> ${t.gets.map(g => _val(g.k, Math.floor(g.amt))).join(' + ')}</div>`;
                        const _balance = (tr0, labelNow) => {
                            const rows = _K.filter(k => tr0.after[k] !== undefined && ((k === 'm' ? availM : k === 'c' ? availC : availD) > 0 || (k === 'm' ? sumTargetM : k === 'c' ? sumTargetC : sumTargetD) > 0));
                            const av = (k) => k === 'm' ? availM : k === 'c' ? availC : availD, nd = (k) => k === 'm' ? sumTargetM : k === 'c' ? sumTargetC : sumTargetD;
                            return `<div style="${_grid}"><span></span><span style="${_hd}">${labelNow}</span><span style="${_hd}">po wymianie</span><span style="${_hd}">cel</span>`
                                + rows.map(k => `<span>${_tag(k)}</span><span style="text-align:right; color:#8298af;">${_f(av(k))}</span><span style="text-align:right; color:${nd(k) > 0 && tr0.after[k] >= nd(k) - 1 ? '#63e0a1' : '#dce9f6'};">${_f(tr0.after[k])}</span><span style="text-align:right; color:#8298af;">${nd(k) > 0 ? _f(nd(k)) : '—'}</span>`).join('') + `</div>`;
                        };
                        const _toTrader = `<span class="ogc-trade-ready" style="color:#63e0a1; font-weight:700; cursor:pointer;" onclick="let u=window.location.origin+window.location.pathname.replace(/index\\.php.*/,'')+'index.php?page=ingame&component=trader'; window.location.href=u;" title="Kliknij — przejdzie do handlarza">⚖️ Przejdź do kupca →</span>`;

                        // ── CZEKAĆ: ile czego zbierzesz ──
                        const waitDetail = (() => {
                            const w = pl.wait; let body;
                            if (!w) body = `<div style="color:#8298af;">Brak produkcji pozwalającej zebrać brakujące surowce (sprawdź dane ⟳ i dochód z ekspedycji ⚙️).</div>`;
                            else {
                                const rows = w.rows.filter(r => r.perDay > 0 || r.need > 0);
                                const left = w.rows.filter(r => r.left > Math.max(1e6, r.need * 0.01));
                                body = `<div style="color:#cbdcf0;">Poczekaj <b>${_lbl(w.hours / 24)}</b> (do <b>${_when(w.hours)}</b>) — zbierzesz:</div>`
                                    + `<div style="${_grid.replace('30px 1fr 1fr 1fr', '30px 1fr 1fr 1fr 1fr')}"><span></span><span style="${_hd}">dziennie</span><span style="${_hd}">zbierzesz</span><span style="${_hd}">razem</span><span style="${_hd}">cel</span>`
                                    + rows.map(r => `<span>${_tag(r.k)}</span><span style="text-align:right; color:#8298af;">+${_f(r.perDay)}</span><span style="text-align:right;">${r.got > 0 ? '+' + _f(r.got) : '—'}</span><span style="text-align:right; color:${r.need > 0 && r.total >= r.need - 1 ? '#63e0a1' : '#dce9f6'};">${_f(r.total)}</span><span style="text-align:right; color:#8298af;">${r.need > 0 ? _f(r.need) : '—'}</span>`).join('') + `</div>`
                                    + (left.length ? `<div style="margin-top:5px; color:#8298af;">Po zakupie celu zostanie: ${left.map(r => `<b style="color:${_col[r.k]};">+${_f(r.left)} ${_nm[r.k]}</b>`).join(' · ')}</div>` : '')
                                    + `<div style="margin-top:4px; color:#5d7188;">„Dziennie” = kopalnie + Crawlery${_incOn ? ' + ekspedycje/farma (Twój szacunek ⚙️)' : ''}.</div>`;
                            }
                            return `<div ${_box('#cbdcf0', 'wait')}>${body}</div>`;
                        })();

                        // ── HANDEL: transakcje u kupca krok po kroku ──
                        const tradeDetail = (() => {
                            const tr = pl.trade; let body = '', attrs = '';
                            if (!tr) body = `<div style="color:#8298af;">Nie brakuje żadnego surowca — wymiana niepotrzebna.</div>`;
                            else if (!tr.sells.length) body = `<div style="color:#8298af;">Handel nie pomoże: nie masz nadwyżki żadnego surowca, którego cel nie wymaga.</div>`;
                            else {
                                const sellAgg = {}; tr.txs.forEach(t => { sellAgg[t.sell] = (sellAgg[t.sell] || 0) + t.amt; });
                                attrs = ` data-sells="${Object.keys(sellAgg).map(k => k + ':' + Math.ceil(sellAgg[k])).join(',')}" data-buys="${_K.filter(k => pl.sh[k] > 0).map(k => k + ':' + Math.floor(pl.sh[k] * tr.cov)).join(',')}" data-cov="${tr.cov.toFixed(4)}"`;
                                const miss = _K.filter(k => pl.sh[k] > 0 && pl.sh[k] * (1 - tr.cov) > 1);
                                body = `<div style="color:#cbdcf0;">Wymiana u kupca (kurs ${ratioText}):</div>`
                                    + tr.txs.map((t, i) => _stepTx(t, i + 1)).join('')
                                    + _balance(tr, hasReserve ? 'masz (bez rez.)' : 'masz')
                                    + (tr.cov < 0.999 ? `<div style="margin-top:5px; color:#f2c14e;">Zostaje brak: ${miss.map(k => _val(k, pl.sh[k] * (1 - tr.cov))).join(' + ')} — dojedziesz ${_lbl(_trD)} (${_when(tradeMaxHours === Infinity ? null : tradeMaxHours)}) lub dokup paczki.</div>` : `<div style="margin-top:5px; color:#63e0a1;">Po wymianie masz komplet na cel.</div>`)
                                    + `<div style="margin-top:5px;">${_toTrader}</div>`;
                            }
                            return `<div ${_box('#ff9f5a', 'trade').replace('class="ogc-plan-detail"', 'class="ogc-plan-detail ogc-plan-recipe"')}${attrs}>${body}</div>`;
                        })();

                        // ── PACZKI: ile dostaniesz i jak wymienić ──
                        const packsDetail = (() => {
                            let body = '';
                            if (!pk.needed) body = `<div style="color:#8298af;">Nie potrzebujesz paczek — masz komplet surowców na ten cel.</div>`;
                            else {
                                const v = pk.viaTrade, d = pk.direct, starV = pk.best === 'viaTrade', starD = pk.best === 'direct';
                                if (_packsUseless) body += `<div style="color:#63e0a1; margin-bottom:5px;">Sama wymiana u kupca wystarcza do celu — paczki są zbędne (zob. „Handel”). Poniżej koszt, gdybyś mimo to chciał je kupić.</div>`;
                                if (v) {
                                    body += `<div style="border-left:2px solid #63e0a1; padding-left:6px; margin-bottom:6px;"><div><b style="color:#63e0a1;">${starV ? '★ ' : ''}Paczki + wymiana</b> — koszt ${_am(v.am)}</div>`
                                        + `<div>1) Kup <b style="color:${_col[v.k]};">${v.n}× ${_packName[v.k]}</b> <span style="color:#8298af;">→ dostaniesz</span> ${_val(v.k, v.get)} ${_shop(v.k)}</div>`
                                        + (v.trade ? v.trade.txs.map((t, i) => _stepTx(t, i + 2)).join('') + `<div style="margin-top:3px; color:#63e0a1;">Potem masz komplet na cel.</div><div style="margin-top:3px;">${_toTrader}</div>` : `<div style="color:#63e0a1;">Po zakupie masz komplet — wymiana niepotrzebna.</div>`)
                                        + `</div>`;
                                } else if (!pk.tradeEnough) body += `<div style="color:#8298af; margin-bottom:5px;">Brak produkcji, z której paczki mogłyby się policzyć (sprawdź dane ⟳).</div>`;
                                (pk.viaSingle || []).forEach((b, bi) => {
                                    body += `<div class="ogc-plan-viabase" data-k="${b.k}" data-n="${b.n}" data-am="${b.am}" style="border-left:2px solid #5b9dff; padding-left:6px; margin-bottom:6px;"><div><b style="color:#5b9dff;">${bi === 0 && (pk.viaSingle.length > 1) ? '★ ' : ''}Paczki ${_nm[b.k]} + jedna wymiana</b> <span style="color:#8298af;">(sprzedajesz tylko ${_nm[b.k]})</span> — koszt ${_am(b.am)}</div>`
                                        + `<div>1) Kup <b style="color:${_col[b.k]};">${b.n}× ${_packName[b.k]}</b> <span style="color:#8298af;">→ dostaniesz</span> ${_val(b.k, b.get)} ${_shop(b.k)}</div>`
                                        + `<div>2) sprzedaj <b style="color:${_col[b.k]};">${_f(Math.ceil(b.sell.amt))} ${_nm[b.k]}</b> <span style="color:#8298af;">→ dostaniesz</span> ${b.gets.map(g => _val(g.k, Math.floor(g.amt))).join(' + ')}</div>`
                                        + `<div style="margin-top:3px; color:#63e0a1;">Potem masz komplet na cel.</div>${bi === (pk.viaSingle.length - 1) ? `<div style="margin-top:3px;">${_toTrader}</div>` : ''}</div>`;
                                });
                                if (d) {
                                    body += `<div style="border-left:2px solid rgba(255,255,255,0.18); padding-left:6px;"><div><b style="color:#cbdcf0;">${starD ? '★ ' : ''}Bez wymiany</b> — koszt ${_am(d.am)}</div>`
                                        + d.lines.map(l => `<div>Kup <b style="color:${_col[l.k]};">${l.n}× ${_packName[l.k]}</b> <span style="color:#8298af;">→ dostaniesz</span> ${_val(l.k, l.get)} ${_shop(l.k)}</div>`).join('') + `</div>`;
                                }
                                if (v && d) body += `<div style="margin-top:5px; color:#8298af;">Tańsza droga oszczędza <b style="color:#dce9f6;">${_f(Math.abs(d.am - v.am))} AM</b>.</div>`;
                                body += `<div style="margin-top:4px; color:#5d7188;">1 paczka = doba produkcji ekonomicznej danego surowca (kopalnie + Crawlery, bez ekspedycji).</div>`;
                            }
                            return `<div ${_box('#63e0a1', 'packs')}>${body}</div>`;
                        })();

                        const flightSum = flightRes ? (flightRes.m + flightRes.c + flightRes.d) : 0;
                        const flightNote = flightSum > 0 ? `<div style="margin-top:5px; color:#5d7188; line-height:1.4;">ⓘ Liczone razem z surowcami w locie (wrócą z flotami).</div>` : '';
                        const _savedN = (_wD !== null && _trD !== null) ? (_wD - _trD) : 0;
                        let _note = (_savedN > 1)
                            ? `<div style="margin-top:5px; padding-top:4px; border-top:1px solid rgba(255,255,255,0.05); color:#8298af; line-height:1.45;">ⓘ Handel daje ten sam cel ~${Math.round(_savedN)} dni wcześniej niż czekanie — bez utraty surowców, tylko wymiana w odpowiednim momencie.</div>`
                            : '';
                        let _scrapLine = scrapInfo
                            ? `<div style="margin-bottom:5px; color:#3fd8ea; line-height:1.4; display:flex; align-items:center; gap:5px; flex-wrap:wrap;" title="Odzysk ${Math.round(scrapInfo.rate * 100)}% kosztu wybranych statków doliczony do dostępnych surowców (auto-odczyt floty przez ⟳).">🛠️ Złom floty doliczony: ${App.Utils.resIcon('metal', 13)}<b>+${App.Utils.formatPretty(scrapInfo.m)}</b> ${App.Utils.resIcon('crystal', 13)}<b>+${App.Utils.formatPretty(scrapInfo.c)}</b> ${App.Utils.resIcon('deuterium', 13)}<b>+${App.Utils.formatPretty(scrapInfo.d)}</b> <span style="color:#3fd8ea;">(${Math.round(scrapInfo.rate * 100)}%)</span></div>`
                            : '';
                        const planHtml = `<div class="ogc-plan" style="padding:8px 10px; border-bottom:1px solid rgba(255,255,255,0.06); background:rgba(255,255,255,0.02); font-size:10px;">
                            <div style="color:#8298af; font-weight:700; letter-spacing:0.4px; text-transform:uppercase; font-size:9px; margin-bottom:6px;" title="Co możesz zrobić, żeby dobić do celu. Kliknij kafelek, aby zobaczyć szczegółowy plan: ile czego zbierzesz, jak wymienić u kupca albo co kupić za Antymaterię.">🎯 Plan celu <span style="color:#5d7188; font-weight:400; text-transform:none; letter-spacing:0;">— kliknij kafelek</span></div>
                            ${_scrapLine}
                            ${chipsHtml}
                            ${bnHtml}
                            ${waitDetail}${tradeDetail}${packsDetail}
                            ${flightNote}
                            ${_note}
                        </div>`;
                        tradeHtml = planHtml + tradeHtml;
                    }
                }

                // Generowanie widoków ostatecznych
                if (goalsWithOrigIdx.length > 1) {
                    let pad = (n) => n < 10 ? '0'+n : n;
                    let displayHours = totalMaxHours;

                    if (displayHours > 0 && displayHours !== Infinity) {
                        let daysNum = displayHours / 24;
                        let dateStr, daysStr;
                        if (daysNum > 999) {
                            dateStr = "Ponad 3 lata";
                            daysStr = "> 999";
                        } else {
                            let etaDate = new Date(Date.now() + displayHours * 3600 * 1000);
                            dateStr = `${pad(etaDate.getDate())}/${pad(etaDate.getMonth()+1)}/${etaDate.getFullYear()} ${pad(etaDate.getHours())}:${pad(etaDate.getMinutes())}`;
                            daysStr = daysNum.toFixed(1);
                        }
                        goalsHtmlCombined += `
                            <div style="padding:6px 10px; border-top:1px solid rgba(169,123,255,0.3); border-bottom:1px solid rgba(169,123,255,0.2); background:rgba(169,123,255,0.07); display:flex; justify-content:space-between; align-items:center; gap:10px; border-left:3px solid rgba(169,123,255,0.6);">
                                <span style="color:#a97bff; font-weight:600; font-size:10px; flex-shrink:0;">Suma celów:</span>
                                <span style="display:flex; gap:8px; font-family:monospace; font-size:10px; font-weight:bold; flex:1; justify-content:center;">
                                    <span style="color:#8298af;">${App.Utils.fmtNumber(sumTargetM)}</span>
                                    <span style="color:#5b9dff;">${App.Utils.fmtNumber(sumTargetC)}</span>
                                    <span style="color:#63e0a1;">${App.Utils.fmtNumber(sumTargetD)}</span>
                                </span>
                                <div style="text-align:right; flex-shrink:0;">
                                    <span style="color:#a97bff; font-family:monospace; font-weight:bold; font-size:11px;">${dateStr}</span>
                                    <div style="color:rgba(255,255,255,0.3); font-size:9px;">za ${daysStr} dni</div>
                                </div>
                            </div>
                            ${tradeHtml}`;
                    } else if (displayHours === Infinity) {
                        goalsHtmlCombined += `<div style="padding:6px 10px; border:1px solid rgba(255,107,122,0.4); margin-bottom:12px; background:rgba(255,107,122,0.05); border-radius:4px; font-size:11px; text-align:center;"><span style="color:#ff6b7a; font-weight:bold;">Zbyt niskie wydobycie dla wszystkich celów!</span></div>`;
                    } else if (totalReqM === 0 && totalReqC === 0 && totalReqD === 0) {
                        goalsHtmlCombined += `<div style="padding:6px 10px; border:1px solid rgba(99,224,161,0.4); margin-bottom:12px; background:rgba(99,224,161,0.05); border-radius:4px; font-size:11px; text-align:center;"><span style="color:#63e0a1; font-weight:bold;">Wszystkie cele z listy zostały osiągnięte!</span></div>`;
                    }
                } else if (goalsWithOrigIdx.length === 1) {
                    goalsHtmlCombined += tradeHtml;
                }
            }

            let customHtml = '';
            if (customInc.m > 0 || customInc.c > 0 || customInc.d > 0) {
                customHtml = `<div style="display:flex; justify-content:space-between; font-size:9px; padding-bottom:4px; margin-top:4px;"><span style="color:#a97bff; font-weight:bold;">${App.I18N.t('pExp')}</span><span><span style="color:#8298af;">${App.Utils.fmtNumber(customInc.m)}</span> | <span style="color:#5b9dff;">${App.Utils.fmtNumber(customInc.c)}</span> | <span style="color:#63e0a1;">${App.Utils.fmtNumber(customInc.d)}</span></span></div>`;
            }

            let lfHtml = '';
            if (!App.Storage.getBool('ogc_hide_lf', false)) {
                let lf = App.Storage.get('ogc_lf_bonuses_v2', {});
                if (Object.keys(lf).length > 0) {
                    let _lfCollapsed = App.Storage.getBool('ogc_sec_lf_collapsed', false);
                    let _lfIcon = _lfCollapsed ? '▶' : '▼';
                    lfHtml += `<div>
                            <div class="ogc-section-header" data-section="lf" style="--ogc-strip-color:#a97bff;">
                                <span class="ogc-sec-label" style="color:#a97bff;">
                                    <span class="ogc-sec-icon">🧬</span>
                                    Formy Życia
                                    <span class="ogc-sec-count">(Bonus)</span>
                                </span>
                                <span class="ogc-open-strat" title="Strategie i buildy Form Życia" style="cursor:pointer; margin-left:auto; margin-right:8px; font-size:9px; font-weight:800; letter-spacing:0.5px; color:#a97bff; border:1px solid rgba(169,123,255,0.45); border-radius:5px; padding:2px 7px;">STRATEGIE</span>
                                <span class="ogc-section-toggle">${_lfIcon}</span>
                            </div>
                            <div class="ogc-section-body ${_lfCollapsed ? 'collapsed' : ''}" style="max-height:2000px;">
                            <div style="padding:4px 0 6px; display:flex; flex-direction:column; gap:2px;">`;

                    for (let cat in lf) {
                        let isCollapsed = App.Storage.getBool('ogc_lf_cat_' + cat, true), toggleIcon = isCollapsed ? '▶' : '▼';
                        // Per-category copy text
                        let catText = `🧬 ${cat}:\n`;
                        lf[cat].forEach(b => { catText += `- ${b.name}: ${b.vals.join(' | ')}\n`; });
                        let catCopyBtn = `<span onclick="event.stopPropagation();navigator.clipboard.writeText(decodeURIComponent('${encodeURIComponent(catText)}')).then(()=>{ let o=this.innerHTML; this.innerHTML='✓'; this.style.color='#63e0a1'; setTimeout(()=>{ this.innerHTML=o; this.style.color=''; },1200); })" style="cursor:pointer;font-size:10px;opacity:0.3;transition:0.2s;user-select:none;padding:0 3px;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.3'" title="Kopiuj ${cat}">📋</span>`;
                        lfHtml += `<div class="ogc-lf-cat-header ogc-section-header" data-cat="${cat}" style="--sec-h:28px; --ogc-strip-color:#a97bff;">
                            <span class="ogc-sec-label" style="color:#8298af; letter-spacing:0.04em;">
                                <span class="ogc-section-toggle" style="width:8px;">${toggleIcon}</span>
                                ${cat}
                            </span>
                            <span style="display:flex;align-items:center;gap:4px;">
                                ${catCopyBtn}
                                <span class="ogc-sec-count">(${lf[cat].length} bad.)</span>
                            </span>
                        </div>`;
                        if (!isCollapsed) {
                            lfHtml += `<div style="padding:4px 8px; border-left:2px solid #0f1c2e; margin-left:4px; margin-bottom:4px; background:rgba(255,255,255,0.01);">`;
                            lf[cat].forEach(b => {
                                let iH = b.icon ? `<span style="display:inline-flex; align-items:center; justify-content:center; margin-right:6px;">${b.icon}</span>` : '';
                                lfHtml += `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:9px; border-bottom:1px solid rgba(255,255,255,0.03); padding:3px 0;"><span style="color:#8298af; flex:1; min-width:0; white-space:normal; word-break:break-word; line-height:1.3;" title="${b.name}">${iH}${b.name}</span><span style="color:#63e0a1; font-weight:bold; text-align:right; flex-shrink:0; white-space:nowrap;">${b.vals.join(' <span style="color:#5d7188">|</span> ')}</span></div>`;
                            });
                            lfHtml += `</div>`;
                        }
                    }
                    lfHtml += `</div></div></div>`;
                }
            }

            // [v54.796] Kafel „W budowie" — punkty z aktualnych kolejek budowy (dołączany do sekcji Surowce).
            let inProdHtml = '';
            try { inProdHtml = App.Features.Passive.ipRenderBox({ showEmpty: !!prodSumHtml }); } catch (e) { inProdHtml = ''; }

            // [v54.845] Kafelek „Dopalacze" (z eksportu konta) — pod „W budowie".
            let buffsHtml = '';
            try { buffsHtml = App.Features.Passive.buffsRenderBox(); } catch (e) { buffsHtml = ''; App.Logger.error('buffsRenderBox', e); }

            // [v54.861] Bloki Imperium Surowce (podsumowanie, W budowie, Dopalacze) przeciągane jak grupy lotów — kolejność w ogc_imp_order.
            {
                const pad = (h) => `<div style="padding:8px 12px; font-size:10px; background:rgba(0,0,0,0.15);">${h}</div>`;
                const blocks = { sum: prodSumHtml, ip: inProdHtml ? pad(inProdHtml) : '', buffs: buffsHtml ? pad(buffsHtml) : '' };
                const TIT = { sum: 'Surowce i wydobycie', ip: 'W budowie', buffs: 'Dopalacze' };
                let order = App.Storage.get('ogc_imp_order', []); if (!Array.isArray(order)) order = [];
                order = order.filter(k => blocks[k] !== undefined); ['sum', 'ip', 'buffs'].forEach(k => { if (order.indexOf(k) < 0) order.push(k); });
                const shown = order.filter(k => blocks[k]);
                prodSumHtml = shown.map(k => `<div class="ogc-imp-block" draggable="true" data-imp-key="${k}"><span class="ogc-imp-handle" title="Przeciągnij „${TIT[k]}”, żeby zmienić kolejność (na telefonie: przytrzymaj i przesuń)">⠿</span>${blocks[k]}</div>`).join('');
            }

            let isCollapsedSur = App.Storage.getBool('ogc_sec_imperium_surowce_collapsed', false);
            let isCollapsedCele = App.Storage.getBool('ogc_sec_cele_collapsed', false);
            let toggleIconSur = isCollapsedSur ? '▶' : '▼';
            let toggleIconCele = isCollapsedCele ? '▶' : '▼';

            // Cala belka IMPERIUM SUROWCE chowana ustawieniem ogc_hide_prod
            let surowceHtml = (prodSumHtml && !App.Storage.getBool('ogc_hide_prod', false)) ? `
                <div>
                    <div class="ogc-section-header" data-section="imperium_surowce" style="--ogc-strip-color:#3fd8ea;">
                        <span class="ogc-sec-label" style="color:#3fd8ea;">
                            <span class="ogc-sec-icon">🪐</span> Imperium Surowce
                        </span>
                        <span class="ogc-open-expe-analiza" title="Analiza konta: rozwój punktów (pkt/dzień) z migawek na żądanie" style="cursor:pointer; margin-left:auto; margin-right:8px; font-size:9px; font-weight:800; letter-spacing:0.6px; color:#5b9dff; border:1px solid rgba(91,157,255,0.4); border-radius:5px; padding:2px 7px; background:rgba(91,157,255,0.12);" onmouseover="this.style.background='#5b9dff';this.style.color='#fff'" onmouseout="this.style.background='rgba(91,157,255,0.12)';this.style.color='#5b9dff'">📊 ANALIZA</span>
                        <span class="ogc-section-toggle">${toggleIconSur}</span>
                    </div>
                    <div class="ogc-section-body ${isCollapsedSur ? 'collapsed' : ''}" style="max-height:5000px;">
                        ${prodSumHtml}
                    </div>
                </div>
            ` : '';

            let celeHtml = `
                <div>
                    <div class="ogc-section-header" data-section="cele" style="--ogc-strip-color:#ff9f5a;">
                        <span class="ogc-sec-label" style="color:#ff9f5a;">
                            <span class="ogc-sec-icon">🎯</span> Cele
                        </span>
                        <span class="ogc-open-goalcfg" title="Ustaw nowy cel (kalkulator celu)" style="cursor:pointer; margin-left:auto; margin-right:8px; font-size:9px; font-weight:800; letter-spacing:0.5px; color:#ff9f5a; border:1px solid rgba(255,159,90,0.45); border-radius:5px; padding:2px 7px;">＋ CEL</span>
                        <span class="ogc-open-scrap" title="Flota jako złom → wlicz do celu" style="cursor:pointer; margin-left:0; margin-right:8px; font-size:12px; opacity:0.75;" onmouseover="this.style.opacity='1'" onmouseout="this.style.opacity='0.75'">🛠️</span>
                        <span class="ogc-section-toggle">${toggleIconCele}</span>
                    </div>
                    <div class="ogc-section-body ${isCollapsedCele ? 'collapsed' : ''}" style="max-height:5000px;">
                        ${goalsHtmlCombined}${warningHtml}${customHtml}${(String(goalsHtmlCombined) + String(warningHtml) + String(customHtml)).trim() ? '' : '<div class="ogc-goals-empty" style="padding:10px 12px; font-size:11px; color:#8fa3b8; line-height:1.5;">Brak celów. Kliknij <b style="color:#ff9f5a">+ CEL</b> powyżej albo 🎯 przy pozycji w Zwrocie.</div>'}
                    </div>
                </div>
            `;

            const _sc = document.getElementById('ogc-stats-content'); _sc.innerHTML = `${surowceHtml}${celeHtml}${lfHtml}`;
            if (App.GoalPlus) App.GoalPlus.decorateGoals(_sc);   // [v54.882] braki według planet + transport nad listą Celów
            if (App.Detach) App.Detach.afterStats(_sc);   // [v54.880] odpięte sekcje → do swoich okien
        },
    });

