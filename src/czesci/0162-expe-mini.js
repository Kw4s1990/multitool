    // ============================================================
    // [v54.883] EKSPEDYCJE — MINI PODSUMOWANIE DNIA (jak „miniStats” w OGLight): w lewej kolumnie gry, pod menu.
    //   Dzień (◀ ▶ zmienia), metal, kryształ, deuter, antymateria, wartość znalezionych statków i MSU surowców (3:2:1)
    //   z historii modułu 🛰️ Ekspedycje (raporty). Klik w liczby → okno Ekspedycji. Wyłączenie: Opcje → „Ukryj mini podsumowanie ekspedycji”.
    //   [v54.885] ⚙ w nagłówku: ustawienia statystyk i wysyłania; na stronie Flota przycisk „🛰️ Wypełnij ekspedycję” (App.ExpeSend).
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
                    const a = e.target.closest('[data-em]'); if (a) { e.preventDefault(); e.stopPropagation(); const v = a.getAttribute('data-em');
                        if (v === 'cfg') { this._cfg = !this._cfg; this.render(); return; }
                        if (v === 'send') { if (App.ExpeSend) App.ExpeSend.fill(); return; }
                        if (/^big:/.test(v)) { if (App.ExpeSend) App.ExpeSend.toggleBig(v.slice(4)); this.render(); return; }
                        this.off = Math.max(0, this.off + (v === 'prev' ? 1 : -1)); this.render(); return; }
                    if (e.target.closest('.ogc-em-grid')) { e.stopPropagation(); if (App.UI.openExpePopup) App.UI.openExpePopup(); }
                });
                this._drag(el);
                el.addEventListener('change', e => this._cfgChange(e));
            }
            this._place(el, links);
            return el;
        },
        // [v54.884] Przesuwanie: przeciągnij za nagłówek (myszą lub palcem) — okienko zostaje tam (także po odświeżeniu);
        //   dwuklik nagłówka = z powrotem pod menu gry.
        _place: function(el, links) {
            const pos = App.Storage.get(this.POS_KEY, null);
            if (pos && isFinite(pos.l) && isFinite(pos.t)) {
                // [v54.885] przyklejone do STRONY (position:absolute, współrzędne strony) — przewija się razem z grą, nie zasłania innych rzeczy
                if (el.parentNode !== document.body) document.body.appendChild(el);
                el.style.position = 'absolute'; el.style.zIndex = '9990'; el.style.width = (pos.w || 180) + 'px'; el.style.margin = '0';
                const w = pos.w || 180, maxL = Math.max(0, document.documentElement.scrollWidth - w);
                el.style.left = Math.max(0, Math.min(pos.l, maxL)) + 'px'; el.style.top = Math.max(0, pos.t) + 'px';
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
                const r = el.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, l: r.left + window.scrollX, t: r.top + window.scrollY, w: r.width, moved: false, id: e.pointerId };
            });
            el.addEventListener('dragstart', e => e.preventDefault());
            document.addEventListener('pointermove', e => {
                if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y;
                if (!st.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
                if (!st.moved) { st.moved = true; if (el.parentNode !== document.body) document.body.appendChild(el); el.style.position = 'absolute'; el.style.zIndex = '9990'; el.style.width = Math.round(st.w) + 'px'; el.style.margin = '0'; document.body.style.userSelect = 'none'; }
                e.preventDefault();
                el.style.left = Math.max(0, Math.min(st.l + dx, document.documentElement.scrollWidth - el.offsetWidth)) + 'px'; el.style.top = Math.max(0, st.t + dy) + 'px';
            }, { passive: false });
            const end = () => { if (!st) return; if (st.moved) { document.body.style.userSelect = ''; App.Storage.set(this.POS_KEY, { l: parseInt(el.style.left, 10) || 0, t: parseInt(el.style.top, 10) || 0, w: Math.round(st.w) }); } st = null; };
            document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
            el.addEventListener('dblclick', e => { if (!e.target.closest('.ogc-em-head') || e.target.closest('[data-em]')) return; App.Storage.set(this.POS_KEY, null); this.render(); });
        },
        // [v54.885] ⚙ Ustawienia ekspedycji w okienku: statystyki (jak w OGLight) i wysyłanie.
        _cfgHtml: function() {
            const S = App.ExpeSend, c = S ? S.cfg() : {}, k = S ? S.calc() : { warn: [] }, auto = k.max || 0, f = x => Math.round(x).toLocaleString('pl-PL'), row = (l, h) => '<div style="display:flex; align-items:center; gap:6px; margin-top:4px"><span style="flex:1">' + l + '</span>' + h + '</div>';
            const inp = (k, v, ph, w) => '<input type="text" inputmode="numeric" data-ec="' + k + '" value="' + (v != null && v !== '' ? v : '') + '" placeholder="' + ph + '" style="width:' + (w || 70) + 'px; background:#13233a; border:1px solid rgba(70,210,235,.35); color:#dce9f6; border-radius:4px; padding:1px 4px; text-align:right">';
            const cb = (k, on) => '<input type="checkbox" data-ec="' + k + '"' + (on ? ' checked' : '') + '>';
            const big = (S ? S.BIG : []).map(id => { const on = c.big.indexOf(id) >= 0, nm = (App.Utils.gameName && App.Utils.gameName(id)) || (App.Config.costs[id] || {}).name || id;
                return '<span data-em="big:' + id + '" title="' + nm + '" style="cursor:pointer; padding:0 4px; border-radius:4px; font-size:10px; border:1px solid ' + (on ? '#63e0a1' : 'rgba(130,152,175,.4)') + '; color:' + (on ? '#63e0a1' : '#5d7188') + '">' + nm.split(' ')[0] + '</span>'; }).join(' ');
            return '<div style="margin-top:7px; padding-top:6px; border-top:1px solid rgba(70,210,235,.25); font-size:10.5px">'
                + '<div style="color:#f2c14e; font-weight:700; font-size:10px; text-transform:uppercase">📊 Statystyki</div>'
                + row('Wartość znalezionych statków (%)', inp('pct', this.shipPct(), '81', 50)) + row('Pomijaj statki stracone', cb('ignL', App.Storage.getBool('ogc_expe_ign_lost', false))) + row('Pomijaj zużycie paliwa', cb('ignF', App.Storage.getBool('ogc_expe_ign_fuel', false)))
                + '<div style="color:#f2c14e; font-weight:700; font-size:10px; text-transform:uppercase; margin-top:7px">🛰️ Wysyłanie</div>'
                + row('Punkty gracza nr 1', inp('top', c.top, k.top && !c.top ? 'auto ' + this._short(k.top).join('') : 'wpisz', 80))
                + row('Wartość ekspedycji', inp('val', c.val, auto ? 'auto ' + this._short(auto).join('') : 'wpisz', 80))
                + row('Losowy układ ±', inp('rnd', c.rnd, '0', 40)) + row('Potem następna planeta / księżyc', cb('next', c.next)) + row('Bez Pioniera na planecie: połowa DT', cb('halfPf', c.halfPf))
                + '<div style="margin-top:4px">Największy statek (pierwszy dostępny):</div><div style="display:flex; flex-wrap:wrap; gap:3px; margin-top:3px">' + big + '</div>'
                + '<div style="margin-top:5px; color:#8298af; font-size:9.5px; line-height:1.4">' + (k.max > 0
                    ? (k.base ? 'Gracz nr 1: ' + f(k.top) + ' pkt (' + k.src + ') → maks. znalezisko <b style="color:#dce9f6">' + f(k.max) + '</b> (' + (k.cls === 'discoverer' ? 'Odkrywca ×3 × prędkość ' + k.eco : 'Zbieracz / Generał ×2') + '; FŻ ekspedycje +' + k.er + '%' + (k.cls === 'discoverer' ? ', FŻ Odkrywca +' + k.c3 + '%' : '') + '; przedmioty ' + (k.itSeen ? '+' + Math.round(k.items * 100) + '%' : '? — wejdź na Podgląd') + (k.lfSeen ? '' : '; bonusy FŻ nieodczytane — otwórz Formy życia → Bonusy') + ').'
                       : 'Maks. znalezisko ' + f(k.max) + ' (' + (k.custom ? 'wpisane' : k.src) + ').')
                      + '<br>Ładowność DT ' + f(k.cap) + ' → <b style="color:#63e0a1">' + f(k.n) + ' DT</b>' + (k.base ? ' (minimum progu ' + Math.ceil(k.base / 3) + ')' : '') + '; bez Pioniera ' + f(k.nNoPf) + '. Do tego, jeśli są: 1 Pionier, 1 sonda, 1 największy statek.'
                    : 'Nie znam punktów gracza nr 1 ani historii ekspedycji — wpisz punkty albo wartość.')
                + (k.warn.length ? '<br><span style="color:#f2c14e">' + k.warn.join(' ') + '</span>' : '') + '<br>Wartość: liczba albo procent (np. 80%) wyliczonej.</div></div>';
        },
        _cfgChange: function(e) {
            const t = e.target, k = t.getAttribute && t.getAttribute('data-ec'); if (!k) return; const S = App.ExpeSend;
            if (k === 'pct') { const v = Math.max(0, Math.min(100, parseInt(t.value, 10) || 0)); App.Storage.setRaw('ogc_expe_ship_pct', String(v)); }
            else if (k === 'ignL') App.Storage.setRaw('ogc_expe_ign_lost', !!t.checked);
            else if (k === 'ignF') App.Storage.setRaw('ogc_expe_ign_fuel', !!t.checked);
            else if (S) { const c = S.cfg(); if (k === 'val') { const tv = String(t.value).trim(); if (/^\d+\s*%$/.test(tv)) c.val = parseInt(tv, 10) + '%'; else { const v = parseInt(tv.replace(/\D/g, ''), 10); c.val = v > 0 ? v : null; } }
                else if (k === 'top') { const v = parseInt(String(t.value).replace(/\D/g, ''), 10); c.top = v > 0 ? v : null; }
                else if (k === 'halfPf') c.halfPf = !!t.checked; else if (k === 'rnd') c.rnd = Math.max(0, Math.min(50, parseInt(t.value, 10) || 0)); else if (k === 'next') c.next = !!t.checked; S.save(c); }
            this.render();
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
                    + '<span data-em="next" title="Następny dzień" style="cursor:pointer; color:' + (this.off ? '#8fe9f3' : '#3a4a5c') + '">▶</span>'
                    + '<span data-em="cfg" title="Ustawienia ekspedycji" style="cursor:pointer; color:' + (this._cfg ? '#f2c14e' : '#8298af') + '">⚙</span></div>'
                    + '<div class="ogc-em-grid" title="Otwórz moduł Ekspedycje" style="cursor:pointer; display:grid; grid-template-columns:1fr 1fr; gap:3px">'
                    + ic('metal', s.m, '#cbdcf0', 'Metal') + ic('crystal', s.c, '#5b9dff', 'Kryształ') + ic('deuterium', s.d, '#63e0a1', 'Deuter') + ic('darkmatter', s.dm, '#c084fc', 'Antymateria')
                    + ic('', s.ships, '#ff9f5a', 'Znalezione statki (' + Math.round((s.pct != null ? s.pct : 0.81) * 100) + '% wartości)')
                    + (s.lost ? ic('', -s.lost, '#ff6b7a', 'Stracone statki (MSU)') : '') + (s.fuel ? ic('', -s.fuel, '#f2c14e', 'Paliwo (deuter)') : '')
                    + ic('', s.msu, '#3fd8ea', 'MSU') + '</div>'
                    + '<div style="margin-top:4px; color:#5d7188; font-size:9.5px; text-align:center">ekspedycji: ' + s.n + '</div>'
                    + (App.ExpeSend && App.ExpeSend.onDispatch() ? '<div data-em="send" title="Wpisz statki, cel (pozycja 16) i misję Ekspedycja — Wyślij klikasz sam" style="cursor:pointer; margin-top:6px; text-align:center; padding:4px; border-radius:6px; border:1px solid #63e0a1; color:#63e0a1; background:rgba(99,224,161,.1); font-weight:700">🛰️ Wypełnij ekspedycję</div>' : '')
                    + (this._cfg ? this._cfgHtml() : '');
            } catch (e) { App.Logger.error('ExpeMini.render', e); }
        },
        setup: function() { try { this._fuelHook(); this.render(); setInterval(() => { if (!document.hidden && !this._cfg) this.render(); }, 30000); } catch (e) { App.Logger.error('ExpeMini.setup', e); } }
    };
