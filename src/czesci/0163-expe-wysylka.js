    // ============================================================
    // [v54.885] EKSPEDYCJE — WYSYŁANIE (jak w OGLight): skrypt LICZY statki i WPISUJE je w formularz Floty,
    //   ustawia cel (bieżąca galaktyka, układ ± losowo, pozycja 16) i misję Ekspedycja. „Dalej” i „Wyślij” klikasz SAM.
    //   Po Twoim kliknięciu „Wyślij” (pozycja 16) — opcjonalnie przejście na następną planetę / księżyc z listy planet.
    //   Ustawienia: ⚙ w mini podsumowaniu ekspedycji. Dane: ogc_expe_send_cfg, ogc_expe_send_fill, ogc_expe_send_next.
    // ============================================================
    App.ExpeSend = {
        CFG_KEY: 'ogc_expe_send_cfg', FILL_KEY: 'ogc_expe_send_fill', NEXT_KEY: 'ogc_expe_send_next',
        BIG: ['218', '213', '211', '215', '207', '206'],   // kolejność wg punktów struktury; Gwiazda Śmierci (214) celowo pominięta
        PROBE: '210', CARGO: '203', PF: '219',
        cfg: function() { const c = App.Storage.get(this.CFG_KEY, null) || {};
            return { val: c.val > 0 || /^\d+%$/.test(String(c.val || '')) ? c.val : null, top: c.top > 0 ? c.top : null, halfPf: !!c.halfPf, rnd: Math.max(0, parseInt(c.rnd, 10) || 0), next: !!c.next, big: Array.isArray(c.big) ? c.big.filter(x => this.BIG.indexOf(x) >= 0) : this.BIG.slice() }; },
        save: function(c) { App.Storage.set(this.CFG_KEY, c); },
        toggleBig: function(id) { const c = this.cfg(), i = c.big.indexOf(id); if (i >= 0) c.big.splice(i, 1); else { c.big.push(id); c.big.sort((a, b) => this.BIG.indexOf(a) - this.BIG.indexOf(b)); } this.save(c); },
        cap: function(id) { if (String(id) === this.CARGO) { const v = parseInt(String(localStorage.getItem('ogc_dt_cap') || '').replace(/\D/g, ''), 10); return v > 0 ? v : 25000; } return 0; },
        onDispatch: function() { return /component=fleetdispatch/i.test(location.href); },
        // [v54.886] Maksymalne znalezisko jak w Cache Helper (kalkulator składu = wzór OGLight / gry):
        //   próg wg punktów gracza nr 1 → podstawa × (Odkrywca: 3 × prędkość ekonomii, inni: 2)
        //   × (1 + bonus klasy Odkrywca z FŻ) × (1 + bonus FŻ „surowce z ekspedycji”) × (1 + przedmioty).
        //   Liczba DT = max(ceil(znalezisko / ładowność), ceil(minimum progu / 3)). Bez Pioniera znalezisko jest o połowę mniejsze.
        TIERS: [[1e4, 10, 4e4], [1e5, 125, 5e5], [1e6, 300, 1.2e6], [5e6, 450, 1.8e6], [2.5e7, 600, 2.4e6], [5e7, 750, 3e6], [7.5e7, 900, 3.6e6], [1e8, 1050, 4.2e6], [Infinity, 1250, 5e6]],
        ITEM_BOOST: { '83e5d5b5e3e6ba16eb73edd6731a25ed1feff8a1': 0.1, 'f2f1bf68ded681adf6b45b24a8084b3861a5ce94': 0.15, 'd831a85f8f53defc3e51b7551401b21fb98c28ad': 0.2, 'fd38bf4fa0e07377c2a18556424eee14a6700654': 0.25, '7e05baae79bde905f5b2c89bb881d7ff04e8fa73': 0.3, '23c859c9f8b4ea7c562719ac829bfc9799250b33': 0.35, 'a5ab323cadd8c172957451f8ddd9950f1c101966': 0.4,
            '78c03b86bd4a77a1fd61c0541438f1d65f53f834': 0.3, '6c482898a61fa9ad20e9ce330975f07aa1f76520': 0.15, '335efdb763687e956dfe6a330ceddd32f174d753': 0.2, '75154767d49fc6867c9d7465a095371993377c88': 0.25, 'b9d9a0d57544363a4ac5531fa01f4b0b17256e24': 0.3, 'edd5cb7bfed46a64d4351fa6f4ef2076dc305e10': 0.35, '505fa6275e34b816d5059e26632dcaa8c18bde9a': 0.4,
            '586b20cfd60ef85c6670b62435ca2f44f1071bd8': 0.1, 'e4b33192361f45f4c61691844d0e8ec95fa5a231': 0.15, '03ece11ef535f5ef49b203ff50a0466fda5a76e2': 0.2, '0049d2538081bea1dc5264a2899a194fe79107f1': 0.25, '5e42748915b5cab0ca7fd8e58e842ae9abb12745': 0.3, '2466f93d624ef96ffcc9e36f8c953699f525a5eb': 0.35, '3876b353a7f99b28520a82df01cd86c31b4cbfe0': 0.4,
            'be998009fff22d7eea987cf974a25cacc06d330c': 0.1, '93eab867affae30157fc660899d9eac7d3b4f971': 0.15, '01c49a959ed989bd1b86abf0526f91ac0b716bfe': 0.2, '4cfd5bef27f891a1608b0d1e595cf8bf8cb144c0': 0.25, '9c069cb845b9225f9bb191f15d4f6abb0e7e144e': 0.3, '1b709fc34003e171528ec345430cbb2e3aa090e5': 0.35, 'b0f6477d68c9683170cb8d32be2df1177669c5a0': 0.4 },
        // Odczyty bez zapytań: klasa (ikonka klasy na każdej stronie), aktywne przedmioty (pasek na Podglądzie).
        _watch: function() {
            try { const sp = document.querySelector('#characterclass .sprite, #characterclass .characterclass');
                if (sp) { const k = sp.classList.contains('explorer') ? 'discoverer' : sp.classList.contains('miner') ? 'collector' : sp.classList.contains('warrior') ? 'general' : ''; if (k) App.Storage.setRaw('ogc_expe_cls', k); } } catch (_) { /* dodatek */ }
            try { const bar = document.getElementById('buffBar'); if (bar) App.Storage.set('ogc_expe_items', { ts: Date.now(), ids: Array.prototype.map.call(bar.querySelectorAll('[data-uuid]'), e => e.getAttribute('data-uuid')).filter(Boolean) }); } catch (_) { /* dodatek */ }
        },
        _cls: function() { const v = String(App.Storage.getRaw('ogc_expe_cls', '') || '').replace(/"/g, ''); if (v) return v;
            try { const rs = App.Storage.get('ogc_amort_rs', {}) || {}, votes = {}; Object.keys(rs).forEach(k => { const c = rs[k] && rs[k].cls; if (c) votes[c] = (votes[c] || 0) + 1; });
                return Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0] || ''; } catch (_) { return ''; } },
        // Wynik: { max, base, n (DT), nNoPf, top, src, cls, eco, er, c3, items, warn }
        calc: function() {
            const c = this.cfg(), out = { warn: [] }, t1 = App.Storage.get('ogc_top1', null);
            out.top = c.top || (t1 && t1.score > 0 ? t1.score : 0); out.src = c.top ? 'wpisane' : t1 && t1.score > 0 ? 'Ranking ' + new Date(t1.ts).toLocaleDateString('pl-PL') : '';
            out.cls = this._cls(); out.eco = (App.Features.Amort && App.Features.Amort.speed) ? App.Features.Amort.speed() : 1;
            const lft = App.Storage.get('ogc_amort_lft', null) || {}; out.er = (lft.totals && +lft.totals.er) || 0; out.c3 = out.cls === 'discoverer' ? ((lft.cls && +lft.cls.discoverer) || 0) : 0; out.lfSeen = !!lft.ts;
            const it = App.Storage.get('ogc_expe_items', null); out.itSeen = !!(it && Date.now() - (it.ts || 0) < 7 * 86400000);
            out.items = out.itSeen ? (it.ids || []).reduce((a, id) => a + (this.ITEM_BOOST[id] || 0), 0) : 0;
            const v = String(c.val == null ? '' : c.val).trim(), cap = this.cap(this.CARGO);
            if (!out.top && !/^\d+$/.test(v)) { const h = this.histMax(); if (h > 0) { out.max = h; out.base = 0; out.src = 'historia (brak punktów gracza nr 1)'; out.warn.push('Nie znam punktów gracza nr 1 — liczę z największego znaleziska z 30 dni. Otwórz okno Statystyk (⟳ migawka punktów) albo wpisz punkty w ⚙.'); } }
            else {
                const th = this.TIERS.find(x => x[0] >= out.top) || this.TIERS[this.TIERS.length - 1]; out.base = th[1];
                out.max = th[2] * (out.cls === 'discoverer' ? 3 * (out.eco > 0 ? out.eco : 1) : 2) * (1 + out.c3 / 100) * (1 + out.er / 100) * (1 + out.items);
                if (/^\d+\s*%$/.test(v)) out.max = Math.ceil(out.max * parseInt(v, 10) / 100); else if (/^\d+$/.test(v) && +v > 0) { out.max = +v; out.custom = true; }
                out.max = Math.round(out.max);
            }
            const ships = (mx) => Math.max(out.custom || !out.base ? 0 : Math.ceil(out.base / 3), cap > 0 ? Math.ceil(mx / cap) : 0);
            out.n = out.max > 0 ? ships(out.max) : 0; out.nNoPf = out.max > 0 ? ships(out.max / 2) : 0; out.cap = cap;
            return out;
        },
        // Zapas: największe pojedyncze znalezisko surowców z ostatnich 30 dni (m+k+d, w sztukach).
        histMax: function() {
            const h = App.Storage.get('ogc_expe_history', {}) || {}, from = Date.now() - 30 * 86400000; let mx = 0;
            Object.keys(h).forEach(k => { const e = h[k]; if (!e) return; const ts = (+e.ts || 0) < 1e12 ? (+e.ts || 0) * 1000 : +e.ts; if (ts < from) return; const s = (+e.m || 0) + (+e.c || 0) + (+e.d || 0); if (s > mx) mx = s; });
            return mx;
        },
        autoValue: function() { return this.calc().max || 0; },
        value: function() { return this.calc().max || 0; },
        _avail: function(id) { const a = document.querySelector('li[data-technology="' + id + '"] .amount[data-value], li[data-technology="' + id + '"] [data-value]');
            return a ? (parseInt(a.getAttribute('data-value'), 10) || 0) : 0; },
        _meta: function(n) { const m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') : ''; },
        // Plan floty dla bieżącej planety (z liczb widocznych w formularzu Floty).
        plan: function() {
            const k = this.calc(), c = this.cfg(), out = { ships: {}, warn: k.warn.slice(), calc: k };
            if (!(k.max > 0)) { out.warn.push('Brak wartości ekspedycji — wpisz ją w ⚙ (albo otwórz okno Statystyk, żeby poznać punkty gracza nr 1).'); return out; }
            const pf = this._avail(this.PF) > 0, need = !pf && c.halfPf ? k.nNoPf : k.n, have = this._avail(this.CARGO), n = Math.min(need, have);
            if (n > 0) out.ships[this.CARGO] = n;
            if (have < need) out.warn.push('Za mało dużych transporterów: ' + have + ' / ' + need + '.');
            const big = c.big.find(id => this._avail(id) > 0); if (big) out.ships[big] = 1;
            if (this._avail(this.PROBE) > 0) out.ships[this.PROBE] = 1;
            if (pf) out.ships[this.PF] = 1;   // Pionier podwaja znalezisko — 1 szt. wystarczy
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
                this._watch(); this._sendHook(); if (this._doNext()) return;
                const f = App.Storage.get(this.FILL_KEY, null);
                if (f && f.next && this.onDispatch() && /expeNext=1/.test(location.href)) { App.Storage.set(this.FILL_KEY, null); this.fill(); return; }   // ustaw cel na nowej planecie
                if (f && this.onDispatch()) { if (!this.fillTick()) { const iv = setInterval(() => { if (this.fillTick()) clearInterval(iv); }, 400); setTimeout(() => clearInterval(iv), 20000); } }
            } catch (e) { App.Logger.error('ExpeSend.setup', e); }
        }
    };
