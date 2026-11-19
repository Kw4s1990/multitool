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
            head.addEventListener('mousedown', () => { this._drag = w.k; }); head.addEventListener('touchstart', () => { this._drag = w.k; }, { passive: true });   // [v54.992] palcem też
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
                const saveDrag = () => { const k = this._drag; this._drag = null; if (!k || !this.pinned(k)) return; const w = this.W.find(x => x.k === k), el = w && document.querySelector(w.sel); if (el) this.set(k, { l: el.style.left, t: el.style.top }); };
                document.addEventListener('mouseup', saveDrag); document.addEventListener('touchend', saveDrag);   // [v54.992]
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

    // ============================================================
    // [v54.991] WSPÓLNA RAMKA OKIEN — etap 3 reorganizacji panelu. W prawym rogu nagłówka każdego okna te same przyciski:
    //   📌 przypnij (żółta = przypięte: okno pamięta miejsce i otwiera się samo po przeładowaniu strony; szara = otwiera się
    //   na środku i nie wraca po przeładowaniu) oraz ✕ zamknij (dotychczasowy przycisk okna, tylko w jednym stylu).
    //   Domyślnie wszystkie okna przypięte — jak dotąd. Własne przyciski narzędzi (⟳ w Zwrocie itd.) zostają przed nimi.
    // ============================================================
    App.WinFrame = {
        W: [
            { k: 'strat', sel: '#ogc-strat-popup', close: '#ogc-strat-close' }, { k: 'expe', sel: '#ogc-expe-popup', close: '#ogc-expe-close' },
            { k: 'colo', sel: '#ogc-colo-popup', close: '#ogc-colo-close' }, { k: 'moon', sel: '#ogc-moon-popup', close: '#ogc-moon-close' },
            { k: 'acct', sel: '#ogc-acct-popup', close: '#ogc-acct-close' }, { k: 'scrap', sel: '#ogc-scrap-popup', close: '#ogc-scrap-close' },
            { k: 'data', sel: '#ogc-data-popup', close: '#ogc-data-close' },
            { k: 'amort', sel: '#ogc-amort', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'anom', sel: '#ogc-anom', close: '.am-head .am-x[title^="Zamknij"]' }
        ],
        pinned: function(k) { return App.WinPin.get(k).pin !== false; },
        css: '.ogc-wf-btn.ogc-wf-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-width:26px!important;height:26px!important;padding:0 5px!important;margin:0 0 0 4px!important;border-radius:6px!important;border:1px solid #1d3550!important;background:rgba(255,255,255,.03)!important;color:#9fb4ca!important;font:13px/1 Arial,sans-serif!important;cursor:pointer!important;opacity:1!important;flex-shrink:0!important;text-decoration:none!important}'
            + '.ogc-wf-btn.ogc-wf-btn:hover{background:rgba(255,255,255,.08)!important;color:#fff!important;border-color:#3f6ea3!important}'
            + '.ogc-wf-pin.ogc-wf-on{color:#f2c14e!important;border-color:#5a4a20!important}.ogc-wf-pin:not(.ogc-wf-on){filter:grayscale(1);opacity:.65!important}'
            // [v54.992] Telefon / tablet (ekran dotykowy): większe pola do stuknięcia, nagłówki okien przesuwane palcem bez przewijania strony
            + ':is(#ogc-amort,#ogc-anom) .am-head,.ogc-detach-h{touch-action:none}'
            // telefon / tablet (App.Env: dotyk albo wąskie okno) — html.ogc-mobile
            + 'html.ogc-mobile #customOgamePanelFull #ogc-tbg button{min-height:42px!important;font-size:13px!important}'
            + 'html.ogc-mobile #customOgamePanelFull .ogc-toolbar > button{min-height:46px!important}'
            + 'html.ogc-mobile .ogc-wf-btn.ogc-wf-btn{min-width:38px!important;height:38px!important;font-size:16px!important}'
            + 'html.ogc-mobile #ogc-dash .tile{min-height:80px}html.ogc-mobile #ogc-dash .tile .v{font-size:17px}html.ogc-mobile #ogc-dash .tile .s{font-size:10.5px}html.ogc-mobile #ogc-dash .foot button{padding:7px 11px;font-size:11px}'
            + 'html.ogc-mobile .ogc-detach-h{height:42px!important}html.ogc-mobile .ogc-detach-h button{padding:7px 11px!important}html.ogc-mobile .ogc-detach-r{width:28px!important;height:28px!important}',
        _pinTitle: function(on) { return on ? 'Przypięte — okno pamięta miejsce i otwiera się samo po przeładowaniu strony. Kliknij, żeby odpiąć.' : 'Nieprzypięte — po przeładowaniu strony okno się nie otworzy. Kliknij, żeby przypiąć.'; },
        decorate: function(w, el) {
            const cl = el.querySelector(w.close); if (!cl) return;
            if (!cl.classList.contains('ogc-wf-btn')) { cl.classList.add('ogc-wf-btn', 'ogc-wf-x'); if (!cl.getAttribute('aria-label')) cl.setAttribute('aria-label', 'Zamknij'); }
            let pin = cl.parentNode.querySelector(':scope > .ogc-wf-pin');
            if (!pin) {
                pin = document.createElement('button'); pin.type = 'button'; pin.className = 'ogc-wf-btn ogc-wf-pin'; pin.textContent = '📌'; pin.setAttribute('data-wf', w.k);
                pin.addEventListener('mousedown', e => e.stopPropagation());
                pin.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); const on = !this.pinned(w.k); App.WinPin.set(w.k, { pin: on, open: on && App.WinPin._vis(el) }); this.decorate(w, el); });
                cl.parentNode.insertBefore(pin, cl);
            }
            const on = this.pinned(w.k); if (pin.classList.contains('ogc-wf-on') !== on) { pin.classList.toggle('ogc-wf-on', on); pin.title = this._pinTitle(on); pin.setAttribute('aria-pressed', String(on)); pin.setAttribute('aria-label', on ? 'Odepnij okno' : 'Przypnij okno'); }
        },
        tick: function() { this.W.forEach(w => { const el = document.querySelector(w.sel); if (el && App.WinPin._vis(el)) { try { this.decorate(w, el); } catch (e) { App.Logger.error('WinFrame.' + w.k, e); } } }); },
        setup: function() {
            try {
                if (!document.getElementById('ogc-wf-css')) { const st = document.createElement('style'); st.id = 'ogc-wf-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
                this.tick(); setInterval(() => { if (!document.hidden) this.tick(); }, 500);
            } catch (e) { App.Logger.error('WinFrame.setup', e); }
        }
    };
