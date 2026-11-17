    // ============================================================
    // [v54.895] GALAKTYKA PLUS (Tryb Pro, etap 4 — własne wykonanie w stylu MT, bez kodu OGLight). Tylko odczyt strony:
    //   • 👁 przy planecie / księżycu szpiegowanym w ostatnich 24 g (z raportów — ogc_spy_seen), z wiekiem raportu;
    //   • pola zniszczeń: suma surowców wprost w kolumnie PZ (żółte od 1M), pozycja 16: metal / kryształ / deuter + Pioniery;
    //   • nieaktywni (i / I) przyciemnieni; ☆ przypinanie graczy (★ = przypięty, wiersz podświetlony) — ogc_pinned_players.
    //   Włączenie: Opcje → „Galaktyka plus”. Dodatki OGLight w kolumnie PZ i pod pozycją 16 są wtedy chowane (żeby nie było dubli).
    // ============================================================
    App.GalaxyPlus = {
        KEY: 'ogc_gal_mt', PIN_KEY: 'ogc_pinned_players', ACT_KEY: 'ogc_activity_log', DF_WARN: 1e6,
        // [v54.896] Historia aktywności: przy każdym obejrzeniu układu zapis zegarka aktywności (gwiazdka = ≤15 min, liczba = minuty, brak = >60 min)
        //   dla każdej planety / księżyca gracza → „ostatnio aktywny … temu” przy nazwie gracza. ogc_activity_log { pid: { n, last, obs: [[ts, min, 'g:s:p']] } }.
        _actMin: function(cell) { const a = cell && cell.querySelector('.activity'); if (!a) return null; if (a.classList.contains('minute15')) return 0; const v = parseInt(String(a.textContent).replace(/\D/g, ''), 10); return v > 0 ? v : (a.classList.contains('showMinutes') ? 15 : null); },
        _logAct: function(pid, name, co, min) {
            const L = this._act || (this._act = App.Storage.get(this.ACT_KEY, {}) || {}), e = L[pid] || (L[pid] = { n: name, last: 0, obs: [] }), now = Date.now(); e.n = name || e.n;
            if (min != null) { const t = now - min * 60000; if (t > e.last) e.last = t; }
            const prev = e.obs[e.obs.length - 1]; if (!prev || now - prev[0] > 60000 || prev[2] !== co) { e.obs.push([now, min == null ? -1 : min, co]); if (e.obs.length > 60) e.obs.splice(0, e.obs.length - 60); }
            this._actDirty = true; return e;
        },
        _saveAct: function() { if (!this._actDirty) return; this._actDirty = false; const L = this._act || {}, ids = Object.keys(L);
            if (ids.length > 600) ids.sort((a, b) => (L[a].last || 0) - (L[b].last || 0)).slice(0, ids.length - 600).forEach(k => delete L[k]); App.Storage.set(this.ACT_KEY, L); },
        on: function() { return App.Storage.getBool(this.KEY, false); },
        _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.floor(v)); },
        _num: function(t) { return parseInt(String(t || '').replace(/[^\d]/g, ''), 10) || 0; },
        _ago: function(ts) { const m = Math.max(0, Math.floor((Date.now() - ts) / 60000)); return m >= 60 ? Math.floor(m / 60) + 'g' : m + 'm'; },
        // Pole zniszczeń z ukrytego dymka gry: [metal, kryształ, deuter], potrzebne recyklery / Pioniery.
        debris: function(tip) {
            if (!tip) return null; const v = Array.prototype.map.call(tip.querySelectorAll('.debris-content'), li => this._num(li.textContent)); if (!v.length) return null;
            const rc = tip.querySelector('.debris-recyclers'); return { m: v[0] || 0, c: v[1] || 0, d: v[2] || 0, sum: (v[0] || 0) + (v[1] || 0) + (v[2] || 0), need: rc ? this._num(rc.textContent) : 0, needTxt: rc ? rc.textContent.trim() : '' };
        },
        apply: function() {
            const root = document.getElementById('galaxyContent'); if (!root) return;
            this._busy = true;
            try {
                root.querySelectorAll('.ogc-gx').forEach(x => x.remove()); root.querySelectorAll('.ogc-gx-row').forEach(x => x.classList.remove('ogc-gx-row', 'ogc-gx-inact', 'ogc-gx-pin'));
                if (!this.on()) { document.body.classList.remove('ogc-gx-mt'); return; }
                document.body.classList.add('ogc-gx-mt'); this._css();
                const g = (document.getElementById('galaxy_input') || {}).value, s = (document.getElementById('system_input') || {}).value; if (!g || !s) return;
                const seen = App.Storage.get('ogc_spy_seen', {}) || {}, pins = App.Storage.get(this.PIN_KEY, {}) || {}, day = Date.now() - 86400000;
                root.querySelectorAll('.galaxyRow.ctContentRow').forEach(row => {
                    const pos = this._num((row.querySelector('.cellPosition') || {}).textContent); if (!pos) return; const co = g + ':' + s + ':' + pos;
                    row.classList.add('ogc-gx-row');
                    [['', '.cellPlanet'], ['m', '.cellMoon']].forEach(([suf, sel]) => { const ts = seen[co + suf], cell = row.querySelector(sel);
                        if (ts && ts > day && cell && cell.children.length) cell.insertAdjacentHTML('beforeend', '<span class="ogc-gx ogc-gx-spy" title="Raport szpiegowski ' + this._ago(ts) + ' temu">👁' + this._ago(ts) + '</span>'); });
                    const dc = row.querySelector('.cellDebris'), df = this.debris(row.querySelector('[id^="debris"].htmlTooltip, #debris' + pos));
                    if (dc && df && df.sum > 0) dc.insertAdjacentHTML('beforeend', '<span class="ogc-gx ogc-gx-df' + (df.sum >= this.DF_WARN ? ' big' : '') + '" title="Metal ' + this._f(df.m) + ', kryształ ' + this._f(df.c) + ', deuter ' + this._f(df.d) + (df.needTxt ? ' — ' + df.needTxt : '') + '">' + this._f(df.sum) + '</span>');
                    const pn = row.querySelector('.cellPlayerName .playerName[rel^="player"], .cellPlayerName [rel^="player"]');
                    if (pn) { const pid = String(pn.getAttribute('rel')).replace(/\D/g, ''), nm = (pn.childNodes[0] && pn.childNodes[0].textContent || '').trim();
                        const mins = [this._actMin(row.querySelector('.cellPlanet')), this._actMin(row.querySelector('.cellMoon'))].filter(x => x != null);
                        const ae = this._logAct(pid, nm, co, mins.length ? Math.min.apply(null, mins) : null);
                        if (ae.last) { const ago = Math.floor((Date.now() - ae.last) / 60000), tip = 'Ostatnia znana aktywność: ' + new Date(ae.last).toLocaleString('pl-PL') + '\nOdczyty (najnowsze): ' + ae.obs.slice(-6).reverse().map(o => new Date(o[0]).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) + ' ' + (o[1] < 0 ? '>60m' : o[1] === 0 ? '*' : o[1] + 'm') + ' [' + o[2] + ']').join(', ');
                            pn.parentNode.insertAdjacentHTML('beforeend', '<span class="ogc-gx ogc-gx-act" title="' + tip.replace(/"/g, '') + '" style="color:' + (ago <= 15 ? '#ff6b6b' : ago <= 60 ? '#f2c14e' : '#7d8b99') + '">⏱' + (ago < 60 ? ago + 'm' : ago < 1440 ? Math.floor(ago / 60) + 'g' : Math.floor(ago / 1440) + 'd') + '</span>'); }
                        if (/status_abbr_(longinactive|inactive)/.test(pn.className)) row.classList.add('ogc-gx-inact');
                        if (pins[pid]) row.classList.add('ogc-gx-pin');
                        pn.parentNode.insertAdjacentHTML('beforeend', '<span class="ogc-gx ogc-gx-star" data-pid="' + pid + '" data-pname="' + nm.replace(/"/g, '') + '" title="' + (pins[pid] ? 'Odepnij gracza' : 'Przypnij gracza (podświetlenie w Galaktyce)') + '">' + (pins[pid] ? '★' : '☆') + '</span>'); }
                });
                this._saveAct();
                const d16 = this.debris(document.getElementById('debris16')), box = document.getElementById('expeditionDebrisSlotDebrisContainer');
                if (d16 && box && d16.sum > 0) box.insertAdjacentHTML('beforeend', '<div class="ogc-gx ogc-gx-d16">PZ 16: <b class="m">' + this._f(d16.m) + '</b> <b class="c">' + this._f(d16.c) + '</b> <b class="d">' + this._f(d16.d) + '</b> · ' + (d16.needTxt || '') + '</div>');
            } catch (e) { App.Logger.error('GalaxyPlus.apply', e); }
            finally { setTimeout(() => { this._busy = false; }, 0); }
        },
        _css: function() {
            if (document.getElementById('ogc-gx-css')) return; const st = document.createElement('style'); st.id = 'ogc-gx-css';
            st.textContent = 'body.ogc-gx-mt #galaxyContent .cellDebris .ogl_addedElement,body.ogc-gx-mt #galaxyContent .ogl_expeditionRow{display:none!important}'
                + '.ogc-gx-spy{font:600 9px Arial;color:#63e0a1;margin-left:2px;vertical-align:top}.ogc-gx-df{display:block;font:600 10px monospace;color:#8fe9f3;text-align:center}.ogc-gx-df.big{color:#f2c14e}'
                + '.ogc-gx-row.ogc-gx-inact .cellPlanetName,.ogc-gx-row.ogc-gx-inact .cellPlayerName{opacity:.55}.ogc-gx-row.ogc-gx-pin{box-shadow:inset 3px 0 0 #f2c14e;background:rgba(242,193,78,.07)}'
                + '.ogc-gx-act{font:600 9.5px monospace;margin-left:4px}.ogc-gx-star{cursor:pointer;color:#f2c14e;margin-left:4px;font-size:12px}.ogc-gx-d16{font:600 11px Arial;color:#cbdcf0;margin-top:4px}.ogc-gx-d16 .m{color:#c9d3df}.ogc-gx-d16 .c{color:#7fb4ff}.ogc-gx-d16 .d{color:#63e0a1}';
            document.head.appendChild(st);
        },
        togglePin: function(pid, name) { const P = App.Storage.get(this.PIN_KEY, {}) || {}; if (P[pid]) delete P[pid]; else P[pid] = { name: name || '', ts: Date.now() }; App.Storage.set(this.PIN_KEY, P); this.apply(); },
        setup: function() {
            try { if (!/component=galaxy/i.test(location.href)) return;
                document.addEventListener('click', e => { const st = e.target.closest && e.target.closest('.ogc-gx-star'); if (!st) return; e.preventDefault(); e.stopPropagation(); this.togglePin(st.getAttribute('data-pid'), st.getAttribute('data-pname')); }, true);
                const root = document.getElementById('galaxyContent') || document.body;
                new MutationObserver(App.Utils.debounce(() => { if (!this._busy) this.apply(); }, 250)).observe(root, { childList: true, subtree: true });
                this.apply();
            } catch (e) { App.Logger.error('GalaxyPlus.setup', e); }
        }
    };
