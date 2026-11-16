    // ============================================================
    // [v54.883] EKSPEDYCJE — MINI PODSUMOWANIE DNIA (jak „miniStats” w OGLight): w lewej kolumnie gry, pod menu.
    //   Dzień (◀ ▶ zmienia), metal, kryształ, deuter, antymateria, wartość znalezionych statków i MSU surowców (3:2:1)
    //   z historii modułu 🛰️ Ekspedycje (raporty). Klik w liczby → okno Ekspedycji. Wyłączenie: Opcje → „Ukryj mini podsumowanie ekspedycji”.
    // ============================================================
    App.ExpeMini = {
        off: 0,   // 0 = dziś, 1 = wczoraj…
        KEY: 'ogc_hide_expe_mini', POS_KEY: 'ogc_expe_mini_pos',   // [v54.884] położenie po przeciągnięciu (null = pod menu gry)
        _short: function(v) { const a = Math.abs(v); if (a >= 1e9) return [(v / 1e9).toFixed(1), 'G']; if (a >= 1e6) return [(v / 1e6).toFixed(1), 'M']; if (a >= 1e3) return [(v / 1e3).toFixed(1), 'k']; return [String(Math.round(v)), '']; },
        _day: function() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - this.off); return d; },
        // [v54.884] Opcje (Opcje → Ekspedycje): wartość znalezionych statków w % (domyślnie stawka złomu z Celów), pomijanie strat i paliwa.
        shipPct: function() { const raw = App.Storage.getRaw('ogc_expe_ship_pct', ''); if (raw !== '' && raw != null && isFinite(+raw)) return Math.max(0, Math.min(100, +raw));
            const sc = App.Storage.get('ogc_scrap', {}) || {}; return Math.round(((typeof sc.rate === 'number' && sc.rate > 0 && sc.rate <= 1) ? sc.rate : 0.81) * 100); },
        _dKey: function(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
        stats: function() {
            const d = this._day(), from = Math.floor(d.getTime() / 1000), to = from + 86400 - 1, P = App.Features.Passive;
            const s = P && P.expeStats ? P.expeStats(null, from, to) : null; if (!s) return null;
            const pct = this.shipPct() / 100, ignL = App.Storage.getBool('ogc_expe_ign_lost', false), ignF = App.Storage.getBool('ogc_expe_ign_fuel', false);
            const ships = (s.fleetMSU || 0) * pct, lost = ignL ? 0 : (s.lM || 0) + (s.lC || 0) * 1.5 + (s.lD || 0) * 3, fuel = ignF ? 0 : ((App.Storage.get('ogc_expe_fuel', {}) || {})[this._dKey(d)] || 0);
            return { n: s.n, m: s.m, c: s.c, d: s.d, dm: s.dm, ships: ships, lost: lost, fuel: fuel, msu: (s.resMSU || 0) + ships - lost - fuel * 3, pct: pct, ignL: ignL, ignF: ignF };
        },
        // [v54.884] Paliwo ekspedycji: przy wysyłce floty na pozycję 16 (klik „Wyślij” — Twój albo innego skryptu) czytamy zużycie pokazane przez grę w formularzu.
        _fuelHook: function() {
            if (!/component=fleetdispatch/i.test(location.href)) return;
            document.addEventListener('click', e => {
                try { if (!e.target.closest || !e.target.closest('#sendFleet, #continueToFleet3, .send_fleet, [data-action="send"]')) return;
                    const pos = document.querySelector('#position, input[name="position"]'); if (!pos || String(pos.value).trim() !== '16') return;
                    const ce = document.querySelector('#consumption, .consumption, [id*="consumption"]'); if (!ce) return;
                    const v = parseInt(String(ce.textContent || '').replace(/[^\d]/g, ''), 10); if (!(v > 0)) return;
                    const all = App.Storage.get('ogc_expe_fuel', {}) || {}, k = this._dKey(new Date()); all[k] = (all[k] || 0) + v;
                    Object.keys(all).sort().slice(0, -60).forEach(x => { delete all[x]; }); App.Storage.set('ogc_expe_fuel', all);
                } catch (_) { /* tylko odczyt */ }
            }, true);
        },
        _host: function() {
            const links = document.getElementById('links') || (document.getElementById('menuTable') || {}).parentElement; if (!links) return null;
            let el = document.getElementById('ogc-expe-mini');
            if (!el) {
                el = document.createElement('div'); el.id = 'ogc-expe-mini';
                el.style.cssText = 'margin:8px 0 0; padding:7px 8px 8px; border-radius:8px; background:linear-gradient(180deg,#0f1c2e,#0b1524); border:1px solid rgba(70,210,235,.30); color:#cbdcf0; font:11px/1.35 Arial,sans-serif; width:auto; box-sizing:border-box;';
                el.addEventListener('click', e => {
                    const a = e.target.closest('[data-em]'); if (a) { e.preventDefault(); e.stopPropagation(); const v = a.getAttribute('data-em'); this.off = Math.max(0, this.off + (v === 'prev' ? 1 : -1)); this.render(); return; }
                    if (e.target.closest('.ogc-em-grid')) { e.stopPropagation(); if (App.UI.openExpePopup) App.UI.openExpePopup(); }
                });
                this._drag(el);
            }
            this._place(el, links);
            return el;
        },
        // [v54.884] Przesuwanie: przeciągnij za nagłówek (myszą lub palcem) — okienko zostaje tam (także po odświeżeniu);
        //   dwuklik nagłówka = z powrotem pod menu gry.
        _place: function(el, links) {
            const pos = App.Storage.get(this.POS_KEY, null);
            if (pos && isFinite(pos.l) && isFinite(pos.t)) {
                if (el.parentNode !== document.body) document.body.appendChild(el);
                el.style.position = 'fixed'; el.style.zIndex = '99990'; el.style.width = (pos.w || 180) + 'px'; el.style.margin = '0';
                const w = pos.w || 180, h = el.offsetHeight || 140;   // szerokość z zapisu (przed ustawieniem fixed element w body ma szerokość strony)
                el.style.left = Math.max(0, Math.min(pos.l, window.innerWidth - w)) + 'px'; el.style.top = Math.max(0, Math.min(pos.t, window.innerHeight - h)) + 'px';
            } else {
                el.style.position = ''; el.style.zIndex = ''; el.style.left = ''; el.style.top = ''; el.style.width = 'auto'; el.style.margin = '8px 0 0';
                if (el.parentNode !== links) { const ogl = links.querySelector('.ogl_miniStats'); (ogl && ogl.parentNode === links) ? ogl.after(el) : links.appendChild(el); }
            }
        },
        _drag: function(el) {
            let st = null;
            el.addEventListener('pointerdown', e => {
                const h = e.target.closest('.ogc-em-head'); if (!h || e.target.closest('[data-em]')) return;
                e.preventDefault();   // bez zaznaczania tekstu i natywnego przeciągania przeglądarki (przerywało przesuwanie)
                const r = el.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, w: r.width, moved: false, id: e.pointerId };
            });
            el.addEventListener('dragstart', e => e.preventDefault());
            document.addEventListener('pointermove', e => {
                if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
                if (!st.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
                if (!st.moved) { st.moved = true; if (el.parentNode !== document.body) document.body.appendChild(el); el.style.position = 'fixed'; el.style.zIndex = '99990'; el.style.width = Math.round(st.w) + 'px'; el.style.margin = '0'; document.body.style.userSelect = 'none'; }
                e.preventDefault();
                el.style.left = Math.max(0, Math.min(st.l + dx, window.innerWidth - el.offsetWidth)) + 'px'; el.style.top = Math.max(0, Math.min(st.t + dy, window.innerHeight - el.offsetHeight)) + 'px';
            }, { passive: false });
            const end = () => { if (!st) return; if (st.moved) { document.body.style.userSelect = ''; App.Storage.set(this.POS_KEY, { l: parseInt(el.style.left, 10) || 0, t: parseInt(el.style.top, 10) || 0, w: Math.round(st.w) }); } st = null; };
            document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
            el.addEventListener('dblclick', e => { if (!e.target.closest('.ogc-em-head') || e.target.closest('[data-em]')) return; App.Storage.set(this.POS_KEY, null); this.render(); });
        },
        render: function() {
            try {
                const old = document.getElementById('ogc-expe-mini');
                if (App.Storage.getBool(this.KEY, false)) { if (old) old.remove(); return; }
                const el = this._host(); if (!el) return;
                const s = this.stats() || { n: 0, m: 0, c: 0, d: 0, dm: 0, ships: 0, msu: 0 }, d = this._day();
                const lbl = d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }), rel = this.off === 0 ? 'Dziś' : this.off === 1 ? 'Wczoraj' : this.off + ' dni temu';
                const ic = (k, v, col, tt) => { const [n, u] = this._short(v); const icon = k ? (App.Utils.resIcon ? App.Utils.resIcon(k, 14) : '') : '';
                    return '<div title="' + tt + ': ' + Math.round(v).toLocaleString('pl-PL') + '" style="display:flex; align-items:center; gap:4px; padding:3px 5px; border-radius:5px; background:rgba(255,255,255,.04)">' + (icon || '<span style="font-size:11px">' + (tt === 'MSU' ? '∑' : /^Stracone/.test(tt) ? '💥' : /^Paliwo/.test(tt) ? '⛽' : '🚀') + '</span>')
                        + '<span style="margin-left:auto; color:' + col + '; font-weight:700; font-family:monospace">' + n + '<span style="opacity:.7; font-weight:400">' + u + '</span></span></div>'; };
                el.innerHTML = '<div class="ogc-em-head" title="Przeciągnij, żeby przesunąć · dwuklik = z powrotem pod menu" style="display:flex; align-items:center; gap:6px; margin-bottom:5px; cursor:move; touch-action:none; user-select:none; -webkit-user-select:none"><span data-em="prev" title="Poprzedni dzień" style="cursor:pointer; color:#8fe9f3">◀</span>'
                    + '<span style="flex:1; text-align:center; color:' + (this.off ? '#f2c14e' : '#dce9f6') + '; font-weight:700; font-size:11px; white-space:nowrap" title="' + rel + ' — ekspedycje, podsumowanie dnia (Multitool)">' + lbl + '</span>'
                    + '<span data-em="next" title="Następny dzień" style="cursor:pointer; color:' + (this.off ? '#8fe9f3' : '#3a4a5c') + '">▶</span></div>'
                    + '<div class="ogc-em-grid" title="Otwórz moduł Ekspedycje" style="cursor:pointer; display:grid; grid-template-columns:1fr 1fr; gap:3px">'
                    + ic('metal', s.m, '#cbdcf0', 'Metal') + ic('crystal', s.c, '#5b9dff', 'Kryształ') + ic('deuterium', s.d, '#63e0a1', 'Deuter') + ic('darkmatter', s.dm, '#c084fc', 'Antymateria')
                    + ic('', s.ships, '#ff9f5a', 'Znalezione statki (' + Math.round((s.pct != null ? s.pct : 0.81) * 100) + '% wartości)')
                    + (s.lost ? ic('', -s.lost, '#ff6b7a', 'Stracone statki (MSU)') : '') + (s.fuel ? ic('', -s.fuel, '#f2c14e', 'Paliwo (deuter)') : '')
                    + ic('', s.msu, '#3fd8ea', 'MSU') + '</div>'
                    + '<div style="margin-top:4px; color:#5d7188; font-size:9.5px; text-align:center">ekspedycji: ' + s.n + '</div>';
            } catch (e) { App.Logger.error('ExpeMini.render', e); }
        },
        setup: function() { try { this._fuelHook(); this.render(); setInterval(() => { if (!document.hidden) this.render(); }, 30000); } catch (e) { App.Logger.error('ExpeMini.setup', e); } }
    };
