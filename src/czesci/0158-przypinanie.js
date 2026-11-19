    // ============================================================
    // [v54.879] PRZYPINANIE OKIEN — [v54.881] bez pinezki: każde okno modułu da się przeciągnąć w dowolne miejsce
    //   i zostaje tam na stałe — po odświeżeniu strony wraca w to samo miejsce (jeśli było otwarte)
    //   i nie zamyka się po kliknięciu obok. Ekspedycje, Strategie FŻ, Zwrot i Anomalie mają własne przypinanie (bez zmian).
    //   Klucze: ogc_win_<k> = { pin, l, t, open }. „Start” (lista braków) pominięty: buduje się od nowa i znika sam, gdy nic nie brakuje.
    // ============================================================
    App.WinPin = {
        W: [
            { k: 'strat', n: 'Strategie FŻ', sel: '#ogc-strat-popup', head: '#ogc-strat-header', drag: true, open: () => App.WinPin._click('ogc-strat-open-btn') },
            { k: 'expe', n: 'Ekspedycje', sel: '#ogc-expe-popup', head: '#ogc-expe-header', drag: true, open: () => { if (App.Features.TabView && App.Features.TabView.mode() === 'tab') return; if (App.UI.openExpePopup) App.UI.openExpePopup(); } },
            { k: 'colo', n: 'Kolonie', sel: '#ogc-colo-popup', head: '#ogc-colo-header', drag: true, open: () => App.WinPin._click('ogc-colo-btn-tb') },
            { k: 'moon', n: 'Księżyc', sel: '#ogc-moon-popup', head: '#ogc-moon-header', drag: true, open: () => App.WinPin._click('ogc-moon-btn-tb') },
            { k: 'acct', n: 'Analiza konta', sel: '#ogc-acct-popup', head: '#ogc-acct-header', drag: true, open: () => App.UI.openAccountPopup && App.UI.openAccountPopup() },
            { k: 'scrap', n: 'Flota jako złom', sel: '#ogc-scrap-popup', head: '#ogc-scrap-header', drag: true, open: () => App.UI.openScrapPopup && App.UI.openScrapPopup() },
            { k: 'data', n: 'Dane', sel: '#ogc-data-popup', head: '#ogc-data-header', drag: true, open: () => App.UI.openDataPopup && App.UI.openDataPopup() },
            { k: 'settings', n: 'Opcje', sel: '#ogc-settings-popup', head: null, drag: false, open: () => App.WinPin._click('ogc-settings-btn') }
        ],
        _click: function(id) { const b = document.getElementById(id); if (b) b.click(); },
        // [v54.952] Okno na wierzch: przy otwarciu i po kliknięciu. Wcześniej Analiza konta (z-index 9999999) zasłaniała
        //   Amortyzację / Anomalie (1000001) — po odświeżeniu strony nowo otwarte okno lądowało pod spodem.
        FRONT: '#ogc-amort, #ogc-anom',
        _z: 10000000,
        front: function(el) { if (!el) return; this._z = Math.min(this._z + 1, 2147483000); el.style.zIndex = String(this._z); },
        _frontSel: function() { return this.W.map(w => w.sel).concat(this.FRONT).join(', '); },
        get: function(k) { return Object.assign({ pin: true, l: '', t: '', open: false }, App.Storage.get('ogc_win_' + k, null) || {}); },
        set: function(k, o) { App.Storage.set('ogc_win_' + k, Object.assign(this.get(k), o)); },
        pinned: function() { return true; },   // [v54.881] każde okno zapamiętuje położenie (bez pinezki)
        _vis: function(el) { return !!el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'; },
        _head: function(w, el) { return (w.head && el.querySelector(w.head)) || el.firstElementChild; },
        // [v54.881] Bez pinezki: każde okno zapamiętuje położenie (po przeciągnięciu) i wraca po odświeżeniu, dopóki go nie zamkniesz.
        _decorate: function(w, el) {
            if (el.dataset.ogcPin) return; el.dataset.ogcPin = '1';
            const head = this._head(w, el); if (!head) return;
            if (!w.drag) { try { head.style.cursor = 'move'; App.UI.makeDraggable(el, head, { ignore: 'button, a, input, select, textarea, label' }); } catch (_) { /* bez przeciągania */ } }
            head.addEventListener('mousedown', () => { this._drag = w.k; });
        },
        _apply: function(w, el) {
            const s = this.get(w.k); if (!s.pin || !s.l || !s.t) return;
            const l = Math.max(0, Math.min(parseInt(s.l, 10) || 0, window.innerWidth - 60)), t = Math.max(0, Math.min(parseInt(s.t, 10) || 0, window.innerHeight - 40));
            el.style.transform = 'none'; el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
        },
        tick: function() {
            this.W.forEach(w => {
                const el = document.querySelector(w.sel); if (!el) return;
                this._decorate(w, el);
                const vis = this._vis(el), was = el.dataset.ogcPinVis === '1';
                if (vis && !was) { el.dataset.ogcPinVis = '1'; this.front(el); if (this.pinned(w.k)) { this._apply(w, el); this.set(w.k, { open: true }); } }
                else if (!vis && was) { el.dataset.ogcPinVis = ''; if (this.pinned(w.k) && !this._unloading) this.set(w.k, { open: false }); }
            });
        },
        setup: function() {
            try {
                document.addEventListener('mouseup', () => { const k = this._drag; this._drag = null; if (!k || !this.pinned(k)) return; const w = this.W.find(x => x.k === k), el = w && document.querySelector(w.sel); if (el) this.set(k, { l: el.style.left, t: el.style.top }); });
                window.addEventListener('beforeunload', () => { this._unloading = true; });
                document.addEventListener('mousedown', (e) => { const el = e.target && e.target.closest && e.target.closest(this._frontSel()); if (el) this.front(el); }, true);
                // Zwrot / Anomalie mają własne okna (poza W) — na wierzch, gdy się pojawią
                const seen = new WeakSet(); setInterval(() => { document.querySelectorAll(this.FRONT).forEach(el => { const v = this._vis(el); if (v && !seen.has(el)) { seen.add(el); this.front(el); } else if (!v) seen.delete(el); }); }, 300);
                this.tick(); setInterval(() => this.tick(), 600);
                // przypięte i otwarte przed odświeżeniem → otwórz ponownie (po zbudowaniu panelu)
                setTimeout(() => { this.W.forEach(w => { const s = this.get(w.k); if (!s.pin || !s.open) return; const el = document.querySelector(w.sel); if (el && this._vis(el)) return; try { w.open(); } catch (e) { App.Logger.error('WinPin.open ' + w.k, e); } }); this.tick(); }, 900);
            } catch (e) { App.Logger.error('WinPin.setup', e); }
        }
    };
