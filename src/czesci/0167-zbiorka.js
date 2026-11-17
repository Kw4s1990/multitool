    // ============================================================
    // [v54.898] ZBIÓRKA SUROWCÓW NA JEDNĄ PLANETĘ (Tryb Pro — własne wykonanie, prowadzone; bez kodu OGLight):
    //   🎯 cel zbiórki wybierany nad listą planet MT (klik „🎯 Zbiórka” → klik planety / księżyca).
    //   „📦 zbierz stąd” (lista planet albo pasek na Flocie) = Flota bieżącej planety z celem, misją Transport,
    //   wpisanym domyślnym transporterem i — po „Dalej” — ładunkiem (limity z ⚙ Floty plus).
    //   „➡ po kolei”: po TWOIM „Wyślij” przejście na następną planetę z listy (z pominięciem celu) i wpisanie od nowa.
    //   Skrypt niczego nie wysyła sam. Dane: ogc_collect, ogc_collect_fill, ogc_collect_next.
    // ============================================================
    App.Collect = {
        KEY: 'ogc_collect', FILL_KEY: 'ogc_collect_fill', NEXT_KEY: 'ogc_collect_next',
        cfg: function() { const c = App.Storage.get(this.KEY, null) || {}; return { target: c.target || null, next: !!c.next }; },
        save: function(c) { App.Storage.set(this.KEY, c); },
        _meta: function(n) { const m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') : ''; },
        setTarget: function(t) { const c = this.cfg(); c.target = t; this.save(c); this.picking = false; if (App.PlanetList) App.PlanetList.render(); if (App.FleetPlus) App.FleetPlus.render(); },
        label: function(t) { return t ? (t.moon ? '🌙 ' : '') + (t.name || t.coords) + ' ' + t.coords : ''; },
        // Kolejność planet z listy gry (bez celu): [id]
        order: function() { const t = this.cfg().target; return Array.prototype.map.call(document.querySelectorAll('#planetList .smallplanet'), sp => (sp.id || '').replace(/\D/g, '')).filter(id => id && !(t && !t.moon && t.id === id)); },
        url: function(cp) {
            const t = this.cfg().target, m = t && /(\d+):(\d+):(\d+)/.exec(t.coords); if (!m) return null;
            return location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=fleetdispatch&cp=' + cp + '&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '&type=' + (t.moon ? 3 : 1) + '&mission=3';
        },
        _toast: function(t, ok) { if (App.Features.Amort && App.Features.Amort.toast) App.Features.Amort.toast(t, ok, 6000); },
        start: function(cp) {
            const t = this.cfg().target; if (!t) { this._toast('Najpierw wybierz cel zbiórki: 🎯 nad listą planet.', false); return; }
            cp = String(cp || this._meta('ogame-planet-id')); if (cp === String(t.id)) { this._toast('To jest cel zbiórki — przejdź na inną planetę.', false); return; }
            App.Storage.set(this.FILL_KEY, { ts: Date.now(), cp: cp }); location.href = this.url(cp);
        },
        // Strona Floty po „zbierz stąd”: domyślny transporter na wszystkie surowce (po limitach) + ładunek w kroku 2.
        fillTick: function() {
            const f = App.Storage.get(this.FILL_KEY, null); if (!f) return true;
            if (Date.now() - (f.ts || 0) > 5 * 60000 || String(f.cp) !== this._meta('ogame-planet-id')) { App.Storage.set(this.FILL_KEY, null); return true; }
            const F = App.FleetPlus; if (!F || !F.on()) return false;
            const P = F.plan(), id = P.cfg.ship, s = P.ships[id], n = Math.min(s.need, s.have), inp = document.querySelector('li[data-technology="' + id + '"] input');
            App.Storage.set(this.FILL_KEY, null); this._active = true;
            if (!(P.tot > 0)) { F._msg = 'Na tej planecie nie ma surowców do zabrania (po limitach).'; F.render(); return true; }
            if (!(n > 0) || !inp) { F._msg = '⚠️ Brak statków ' + F._nm(id) + ' na tej planecie.'; F.render(); return true; }
            F._set(inp, n); F._pending = { m: P.res.m, c: P.res.c, d: P.res.d, ts: Date.now() }; F._watchCargo();
            F._msg = '🎯 Zbiórka → ' + this.label(this.cfg().target) + ': wpisano ' + n + ' × ' + F._nm(id) + (s.have < s.need ? ' (za mało na wszystko)' : '') + '. „Dalej”, potem „Wyślij” klikasz sam.'; F.render();
            return true;
        },
        _sendHook: function() {
            document.addEventListener('click', e => {
                try { if (!this._active || !e.target.closest || !e.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) return;
                    const c = this.cfg(); if (!c.next) return; const cur = this._meta('ogame-planet-id'), L = this.order(), i = L.indexOf(cur);
                    const nx = i >= 0 ? L[i + 1] : L[0]; if (nx) App.Storage.set(this.NEXT_KEY, { ts: Date.now(), from: cur, cp: nx }); else this._toast('🎯 Zbiórka: to była ostatnia planeta z listy.', true);
                } catch (_) { /* tylko zapamiętanie */ }
            }, true);
        },
        _doNext: function() {
            const n = App.Storage.get(this.NEXT_KEY, null); if (!n) return false; App.Storage.set(this.NEXT_KEY, null);
            if (Date.now() - (n.ts || 0) > 60000 || this._meta('ogame-planet-id') !== String(n.from)) return false;
            this.start(n.cp); return true;
        },
        // Pasek nad listą planet MT (wołane przez App.PlanetList.render).
        headerHtml: function() {
            const c = this.cfg(), t = c.target;
            return '<div class="zb"><span class="zbt' + (this.picking ? ' on' : '') + '" data-zb="pick" title="Klik, potem klik planety / księżyca = cel zbiórki">🎯 ' + (this.picking ? 'wybierz cel…' : (t ? this.label(t) : 'Zbiórka: wybierz cel')) + '</span>'
                + (t ? '<span class="zbb" data-zb="here" title="Flota tej planety: cel, Transport, statki i ładunek wpisane — Wyślij klikasz sam">📦 zbierz stąd</span><span class="zbb' + (c.next ? ' on' : '') + '" data-zb="next" title="Po Twoim Wyślij: następna planeta z listy (z pominięciem celu)">➡ po kolei</span>' : '') + '</div>';
        },
        // Klik w liście planet MT w trybie wyboru celu / przyciski paska. true = obsłużone.
        onListClick: function(e) {
            const b = e.target.closest && e.target.closest('[data-zb]');
            if (b) { e.preventDefault(); e.stopPropagation(); const v = b.getAttribute('data-zb');
                if (v === 'pick') { this.picking = !this.picking; App.PlanetList.render(); }
                else if (v === 'here') this.start();
                else if (v === 'next') { const c = this.cfg(); c.next = !c.next; this.save(c); App.PlanetList.render(); }
                return true; }
            if (!this.picking) return false;
            const a = e.target.closest && e.target.closest('#ogc-planets a.pl, #ogc-planets a.mn'); if (!a) return false;
            e.preventDefault(); e.stopPropagation(); const row = a.closest('.row'), co = row && row.getAttribute('data-co'), moon = a.classList.contains('mn'), id = (/cp=(\d+)/.exec(a.getAttribute('href') || '') || [])[1];
            if (co && id) this.setTarget({ coords: co, moon: moon, id: id, name: row.getAttribute('data-nm') || '' });
            return true;
        },
        setup: function() {
            try { this._sendHook(); if (this._doNext()) return;
                if (/component=fleetdispatch/i.test(location.href) && App.Storage.get(this.FILL_KEY, null)) { if (!this.fillTick()) { const iv = setInterval(() => { if (this.fillTick()) clearInterval(iv); }, 400); setTimeout(() => clearInterval(iv), 20000); } }
            } catch (e) { App.Logger.error('Collect.setup', e); }
        }
    };
