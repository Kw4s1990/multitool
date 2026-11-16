    // ============================================================
    // [v54.885] EKSPEDYCJE — WYSYŁANIE (jak w OGLight): skrypt LICZY statki i WPISUJE je w formularz Floty,
    //   ustawia cel (bieżąca galaktyka, układ ± losowo, pozycja 16) i misję Ekspedycja. „Dalej” i „Wyślij” klikasz SAM.
    //   Po Twoim kliknięciu „Wyślij” (pozycja 16) — opcjonalnie przejście na następną planetę / księżyc z listy planet.
    //   Ustawienia: ⚙ w mini podsumowaniu ekspedycji. Dane: ogc_expe_send_cfg, ogc_expe_send_fill, ogc_expe_send_next.
    // ============================================================
    App.ExpeSend = {
        CFG_KEY: 'ogc_expe_send_cfg', FILL_KEY: 'ogc_expe_send_fill', NEXT_KEY: 'ogc_expe_send_next',
        BIG: ['218', '213', '211', '215', '207', '206', '219'],   // kolejność wg punktów struktury; Gwiazda Śmierci (214) celowo pominięta
        PROBE: '210', CARGO: '203',
        cfg: function() { const c = App.Storage.get(this.CFG_KEY, null) || {};
            return { val: c.val > 0 ? c.val : null, rnd: Math.max(0, parseInt(c.rnd, 10) || 0), next: !!c.next, big: Array.isArray(c.big) ? c.big.filter(x => this.BIG.indexOf(x) >= 0) : this.BIG.slice() }; },
        save: function(c) { App.Storage.set(this.CFG_KEY, c); },
        toggleBig: function(id) { const c = this.cfg(), i = c.big.indexOf(id); if (i >= 0) c.big.splice(i, 1); else { c.big.push(id); c.big.sort((a, b) => this.BIG.indexOf(a) - this.BIG.indexOf(b)); } this.save(c); },
        cap: function(id) { if (String(id) === this.CARGO) { const v = parseInt(String(localStorage.getItem('ogc_dt_cap') || '').replace(/\D/g, ''), 10); return v > 0 ? v : 25000; } return 0; },
        onDispatch: function() { return /component=fleetdispatch/i.test(location.href); },
        // Auto: największe pojedyncze znalezisko surowców z ostatnich 30 dni (m+k+d, w sztukach).
        autoValue: function() {
            const h = App.Storage.get('ogc_expe_history', {}) || {}, from = Date.now() - 30 * 86400000; let mx = 0;
            Object.keys(h).forEach(k => { const e = h[k]; if (!e) return; const ts = (+e.ts || 0) < 1e12 ? (+e.ts || 0) * 1000 : +e.ts; if (ts < from) return; const s = (+e.m || 0) + (+e.c || 0) + (+e.d || 0); if (s > mx) mx = s; });
            return mx;
        },
        value: function() { const c = this.cfg(); return c.val || this.autoValue(); },
        _avail: function(id) { const a = document.querySelector('li[data-technology="' + id + '"] .amount[data-value], li[data-technology="' + id + '"] [data-value]');
            return a ? (parseInt(a.getAttribute('data-value'), 10) || 0) : 0; },
        _meta: function(n) { const m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') : ''; },
        // Plan floty dla bieżącej planety (z liczb widocznych w formularzu Floty).
        plan: function() {
            const val = this.value(), c = this.cfg(), out = { ships: {}, warn: [] };
            if (!(val > 0)) { out.warn.push('Brak wartości ekspedycji — wpisz ją w ⚙ (albo poczekaj na raporty z ekspedycji).'); return out; }
            const need = Math.ceil(val / this.cap(this.CARGO)), have = this._avail(this.CARGO), n = Math.min(need, have);
            if (n > 0) out.ships[this.CARGO] = n;
            if (have < need) out.warn.push('Za mało dużych transporterów: ' + have + ' / ' + need + '.');
            const big = c.big.find(id => this._avail(id) > 0); if (big) out.ships[big] = 1;
            if (this._avail(this.PROBE) > 0) out.ships[this.PROBE] = 1;
            if (!Object.keys(out.ships).length) out.warn.push('Brak statków na tej planecie.');
            return out;
        },
        _toast: function(t, ok) { if (App.Features.Amort && App.Features.Amort.toast) App.Features.Amort.toast(t, ok, 7000); },
        // Klik „🛰️ Wypełnij ekspedycję”: zapamiętaj zlecenie i otwórz Flotę z celem (pozycja 16, misja 15) — potem wpisanie statków.
        fill: function() {
            const co = /(\d+):(\d+):(\d+)/.exec(this._meta('ogame-planet-coordinates') || ''); if (!co) { this._toast('Nie widzę współrzędnych bieżącej planety.', false); return; }
            const c = this.cfg(); let sys = +co[2]; if (c.rnd > 0) sys += Math.floor(Math.random() * (2 * c.rnd + 1)) - c.rnd; sys = Math.max(1, Math.min(499, sys));
            const cp = this._meta('ogame-planet-id');
            App.Storage.set(this.FILL_KEY, { ts: Date.now(), cp: cp });
            const base = location.origin + location.pathname.replace(/index\.php.*/, '');
            location.href = base + 'index.php?page=ingame&component=fleetdispatch' + (cp ? '&cp=' + cp : '') + '&galaxy=' + co[1] + '&system=' + sys + '&position=16&type=1&mission=15';
        },
        fillTick: function() {
            const f = App.Storage.get(this.FILL_KEY, null); if (!f) return true;
            if (Date.now() - (f.ts || 0) > 5 * 60000) { App.Storage.set(this.FILL_KEY, null); return true; }
            if (!document.querySelector('li[data-technology="' + this.CARGO + '"]')) return false;   // formularz jeszcze się nie załadował
            const p = this.plan(), set = App.GoalPlus && App.GoalPlus._setVal ? App.GoalPlus._setVal.bind(App.GoalPlus) : null;
            Object.keys(p.ships).forEach(id => { const inp = document.querySelector('li[data-technology="' + id + '"] input'); if (inp && set) set(inp, p.ships[id]); });
            App.Storage.set(this.FILL_KEY, null);
            const sum = Object.keys(p.ships).map(id => p.ships[id] + '× ' + ((App.Utils.gameName && App.Utils.gameName(id)) || (App.Config.costs[id] || {}).name || id)).join(', ');
            this._toast(p.warn.length ? '⚠️ ' + p.warn.join(' ') + (sum ? ' Wpisano: ' + sum + '.' : '') : '🛰️ Wpisano: ' + sum + '. Kliknij „Dalej” i „Wyślij”.', !p.warn.length);
            return true;
        },
        // Następna planeta / księżyc wg kolejności w liście planet (z pominięciem bieżącej).
        nextCp: function(cur) {
            const ids = []; document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const pid = (sp.id || '').replace(/\D/g, ''); if (pid) ids.push(pid);
                const ml = sp.querySelector('a.moonlink'); const mm = ml && /cp=(\d+)/.exec(ml.getAttribute('href') || ''); if (mm) ids.push(mm[1]); });
            const i = ids.indexOf(String(cur)); return ids.length > 1 && i >= 0 ? ids[(i + 1) % ids.length] : null;
        },
        _sendHook: function() {
            document.addEventListener('click', e => {
                try { if (!e.target.closest || !e.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) return;
                    const pos = document.querySelector('#position, input[name="position"]'); if (!pos || String(pos.value).trim() !== '16') return;
                    if (!this.cfg().next) return; const cur = this._meta('ogame-planet-id'), nx = this.nextCp(cur); if (!nx) return;
                    App.Storage.set(this.NEXT_KEY, { ts: Date.now(), from: cur, cp: nx });
                } catch (_) { /* tylko zapamiętanie */ }
            }, true);
        },
        // Po wysłaniu (gra przeładowuje stronę): przejście na następną planetę, od razu z wypełnieniem.
        _doNext: function() {
            const n = App.Storage.get(this.NEXT_KEY, null); if (!n) return false; App.Storage.set(this.NEXT_KEY, null);
            if (Date.now() - (n.ts || 0) > 60000 || this._meta('ogame-planet-id') !== String(n.from)) return false;
            App.Storage.set(this.FILL_KEY, { ts: Date.now(), cp: n.cp, next: true });
            const base = location.origin + location.pathname.replace(/index\.php.*/, '');
            location.href = base + 'index.php?page=ingame&component=fleetdispatch&cp=' + n.cp + '&expeNext=1'; return true;
        },
        setup: function() {
            try {
                this._sendHook(); if (this._doNext()) return;
                const f = App.Storage.get(this.FILL_KEY, null);
                if (f && f.next && this.onDispatch() && /expeNext=1/.test(location.href)) { App.Storage.set(this.FILL_KEY, null); this.fill(); return; }   // ustaw cel na nowej planecie
                if (f && this.onDispatch()) { if (!this.fillTick()) { const iv = setInterval(() => { if (this.fillTick()) clearInterval(iv); }, 400); setTimeout(() => clearInterval(iv), 20000); } }
            } catch (e) { App.Logger.error('ExpeSend.setup', e); }
        }
    };
