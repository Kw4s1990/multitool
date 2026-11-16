    // ============================================================
    // [v54.883] EKSPEDYCJE — MINI PODSUMOWANIE DNIA (jak „miniStats” w OGLight): w lewej kolumnie gry, pod menu.
    //   Dzień (◀ ▶ zmienia), metal, kryształ, deuter, antymateria, wartość znalezionych statków i MSU surowców (3:2:1)
    //   z historii modułu 🛰️ Ekspedycje (raporty). Klik w liczby → okno Ekspedycji. Wyłączenie: Opcje → „Ukryj mini podsumowanie ekspedycji”.
    // ============================================================
    App.ExpeMini = {
        off: 0,   // 0 = dziś, 1 = wczoraj…
        KEY: 'ogc_hide_expe_mini',
        _short: function(v) { const a = Math.abs(v); if (a >= 1e9) return [(v / 1e9).toFixed(1), 'G']; if (a >= 1e6) return [(v / 1e6).toFixed(1), 'M']; if (a >= 1e3) return [(v / 1e3).toFixed(1), 'k']; return [String(Math.round(v)), '']; },
        _day: function() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - this.off); return d; },
        stats: function() {
            const d = this._day(), from = Math.floor(d.getTime() / 1000), to = from + 86400 - 1, P = App.Features.Passive;
            const s = P && P.expeStats ? P.expeStats(null, from, to) : null; if (!s) return null;
            const sc = App.Storage.get('ogc_scrap', {}) || {}, rate = (typeof sc.rate === 'number' && sc.rate > 0 && sc.rate <= 1) ? sc.rate : 0.81;
            return { n: s.n, m: s.m, c: s.c, d: s.d, dm: s.dm, ships: (s.fleetMSU || 0) * rate, msu: s.resMSU || 0 };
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
                const ogl = links.querySelector('.ogl_miniStats'); (ogl && ogl.parentNode === links) ? ogl.after(el) : links.appendChild(el);
            }
            return el;
        },
        render: function() {
            try {
                const old = document.getElementById('ogc-expe-mini');
                if (App.Storage.getBool(this.KEY, false)) { if (old) old.remove(); return; }
                const el = this._host(); if (!el) return;
                const s = this.stats() || { n: 0, m: 0, c: 0, d: 0, dm: 0, ships: 0, msu: 0 }, d = this._day();
                const lbl = d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }), rel = this.off === 0 ? 'Dziś' : this.off === 1 ? 'Wczoraj' : this.off + ' dni temu';
                const ic = (k, v, col, tt) => { const [n, u] = this._short(v); const icon = k ? (App.Utils.resIcon ? App.Utils.resIcon(k, 14) : '') : '';
                    return '<div title="' + tt + ': ' + Math.round(v).toLocaleString('pl-PL') + '" style="display:flex; align-items:center; gap:4px; padding:3px 5px; border-radius:5px; background:rgba(255,255,255,.04)">' + (icon || '<span style="font-size:11px">' + (tt === 'MSU' ? '∑' : '🚀') + '</span>')
                        + '<span style="margin-left:auto; color:' + col + '; font-weight:700; font-family:monospace">' + n + '<span style="opacity:.7; font-weight:400">' + u + '</span></span></div>'; };
                el.innerHTML = '<div style="display:flex; align-items:center; gap:6px; margin-bottom:5px"><span data-em="prev" title="Poprzedni dzień" style="cursor:pointer; color:#8fe9f3">◀</span>'
                    + '<span style="flex:1; text-align:center; color:' + (this.off ? '#f2c14e' : '#dce9f6') + '; font-weight:700; font-size:11px; white-space:nowrap" title="' + rel + ' — ekspedycje, podsumowanie dnia (Multitool)">' + lbl + '</span>'
                    + '<span data-em="next" title="Następny dzień" style="cursor:pointer; color:' + (this.off ? '#8fe9f3' : '#3a4a5c') + '">▶</span></div>'
                    + '<div class="ogc-em-grid" title="Otwórz moduł Ekspedycje" style="cursor:pointer; display:grid; grid-template-columns:1fr 1fr; gap:3px">'
                    + ic('metal', s.m, '#cbdcf0', 'Metal') + ic('crystal', s.c, '#5b9dff', 'Kryształ') + ic('deuterium', s.d, '#63e0a1', 'Deuter') + ic('darkmatter', s.dm, '#c084fc', 'Antymateria')
                    + ic('', s.ships, '#ff9f5a', 'Statki (wartość po stawce złomu)') + ic('', s.msu, '#3fd8ea', 'MSU') + '</div>'
                    + '<div style="margin-top:4px; color:#5d7188; font-size:9.5px; text-align:center">ekspedycji: ' + s.n + '</div>';
            } catch (e) { App.Logger.error('ExpeMini.render', e); }
        },
        setup: function() { try { this.render(); setInterval(() => { if (!document.hidden) this.render(); }, 30000); } catch (e) { App.Logger.error('ExpeMini.setup', e); } }
    };
