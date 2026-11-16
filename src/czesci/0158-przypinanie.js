    // ============================================================
    // [v54.879] PRZYPINANIE OKIEN — 📌 w nagłówku każdego okna modułu: okno da się przeciągnąć w dowolne miejsce,
    //   a przypięte zostaje tam na stałe — po odświeżeniu strony wraca w to samo miejsce (jeśli było otwarte)
    //   i nie zamyka się po kliknięciu obok. Ekspedycje, Strategie FŻ, Zwrot i Anomalie mają własne przypinanie (bez zmian).
    //   Klucze: ogc_win_<k> = { pin, l, t, open }. „Start” (lista braków) pominięty: buduje się od nowa i znika sam, gdy nic nie brakuje.
    // ============================================================
    App.WinPin = {
        W: [
            { k: 'colo', n: 'Kolonie', sel: '#ogc-colo-popup', head: '#ogc-colo-header', drag: true, open: () => App.WinPin._click('ogc-colo-btn-tb') },
            { k: 'moon', n: 'Księżyc', sel: '#ogc-moon-popup', head: '#ogc-moon-header', drag: true, open: () => App.WinPin._click('ogc-moon-btn-tb') },
            { k: 'acct', n: 'Analiza konta', sel: '#ogc-acct-popup', head: '#ogc-acct-header', drag: true, open: () => App.UI.openAccountPopup && App.UI.openAccountPopup() },
            { k: 'scrap', n: 'Flota jako złom', sel: '#ogc-scrap-popup', head: '#ogc-scrap-header', drag: true, open: () => App.UI.openScrapPopup && App.UI.openScrapPopup() },
            { k: 'data', n: 'Dane', sel: '#ogc-data-popup', head: '#ogc-data-header', drag: true, open: () => App.UI.openDataPopup && App.UI.openDataPopup() },
            { k: 'settings', n: 'Opcje', sel: '#ogc-settings-popup', head: null, drag: false, open: () => App.WinPin._click('ogc-settings-btn') }
        ],
        _click: function(id) { const b = document.getElementById(id); if (b) b.click(); },
        get: function(k) { return Object.assign({ pin: false, l: '', t: '', open: false }, App.Storage.get('ogc_win_' + k, null) || {}); },
        set: function(k, o) { App.Storage.set('ogc_win_' + k, Object.assign(this.get(k), o)); },
        pinned: function(k) { return !!this.get(k).pin; },
        _vis: function(el) { return !!el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'; },
        _head: function(w, el) { return (w.head && el.querySelector(w.head)) || el.firstElementChild; },
        _decorate: function(w, el) {
            if (el.dataset.ogcPin) return; el.dataset.ogcPin = '1';
            const head = this._head(w, el); if (!head) return;
            const b = document.createElement('button'); b.type = 'button'; b.className = 'ogc-winpin';
            b.style.cssText = 'cursor:pointer; margin:0 6px; padding:1px 6px; border-radius:5px; font-size:12px; line-height:16px; border:1px solid rgba(70,210,235,.4); background:rgba(63,216,234,.08); color:#8fe9f3; flex:0 0 auto;';
            const upd = () => { const on = this.pinned(w.k); b.textContent = on ? '📍' : '📌'; b.title = on ? 'Odepnij okno' : 'Przypnij okno: zostaje w tym miejscu, wraca po odświeżeniu strony i nie zamyka się po kliknięciu obok';
                b.style.color = on ? '#63e0a1' : '#8fe9f3'; b.style.borderColor = on ? 'rgba(99,224,161,.55)' : 'rgba(70,210,235,.4)'; b.style.background = on ? 'rgba(99,224,161,.12)' : 'rgba(63,216,234,.08)'; };
            b.addEventListener('mousedown', e => e.stopPropagation());
            b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); const on = !this.pinned(w.k); const r = el.getBoundingClientRect();
                this.set(w.k, { pin: on, l: Math.round(r.left) + 'px', t: Math.round(r.top) + 'px', open: true }); if (on) { el.style.transform = 'none'; el.style.left = Math.round(r.left) + 'px'; el.style.top = Math.round(r.top) + 'px'; } upd(); });
            const last = head.lastElementChild; if (last && /BUTTON|SPAN|DIV/.test(last.tagName) && last !== head.firstElementChild) head.insertBefore(b, last); else head.appendChild(b);
            upd();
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
                if (vis && !was) { el.dataset.ogcPinVis = '1'; if (this.pinned(w.k)) { this._apply(w, el); this.set(w.k, { open: true }); } }
                else if (!vis && was) { el.dataset.ogcPinVis = ''; if (this.pinned(w.k) && !this._unloading) this.set(w.k, { open: false }); }
            });
        },
        setup: function() {
            try {
                document.addEventListener('mouseup', () => { const k = this._drag; this._drag = null; if (!k || !this.pinned(k)) return; const w = this.W.find(x => x.k === k), el = w && document.querySelector(w.sel); if (el) this.set(k, { l: el.style.left, t: el.style.top }); });
                window.addEventListener('beforeunload', () => { this._unloading = true; });
                this.tick(); setInterval(() => this.tick(), 600);
                // przypięte i otwarte przed odświeżeniem → otwórz ponownie (po zbudowaniu panelu)
                setTimeout(() => { this.W.forEach(w => { const s = this.get(w.k); if (!s.pin || !s.open) return; const el = document.querySelector(w.sel); if (el && this._vis(el)) return; try { w.open(); } catch (e) { App.Logger.error('WinPin.open ' + w.k, e); } }); this.tick(); }, 900);
            } catch (e) { App.Logger.error('WinPin.setup', e); }
        }
    };
