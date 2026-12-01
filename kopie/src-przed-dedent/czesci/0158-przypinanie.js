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
        // [v54.996] przywracanie okien omija reguły belki w grupach (jedna rzecz w zakładce, FŻ → sekcja) — wcześniej po przeładowaniu przypięte okna z jednej zakładki zamykały się nawzajem, a Strategie FŻ w ogóle nie wracały
        _click: function(id) { const b = document.getElementById(id); if (!b) return; const G = App.TbGroups; if (G) G._pass = true; try { b.click(); } finally { if (G) G._pass = false; } },
        // [v54.952] Okno na wierzch: przy otwarciu i po kliknięciu. Wcześniej Analiza konta (z-index 9999999) zasłaniała
        //   Amortyzację / Anomalie (1000001) — po odświeżeniu strony nowo otwarte okno lądowało pod spodem.
        FRONT: '#ogc-amort, #ogc-anom, #ogc-rem, #ogc-map, #ogc-chat',
        _z: 10000000,
        front: function(el) { if (!el) return; this._z = Math.min(this._z + 1, 2147483000); el.style.zIndex = String(this._z); },
        _frontSel: function() { return this.W.map(w => w.sel).concat(this.FRONT).join(', '); },
        get: function(k) { return Object.assign({ l: '', t: '', open: false }, App.Storage.get('ogc_win_' + k, null) || {}, { pin: true }); },   // [v54.996] bez pinezki — zawsze przypięte
        set: function(k, o) { App.Storage.set('ogc_win_' + k, Object.assign(this.get(k), o)); },
        pinned: function() { return true; },   // [v54.881] każde okno zapamiętuje położenie (bez pinezki)
        _vis: function(el) { return !!el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'; },
        _head: function(w, el) { return (w.head && el.querySelector(w.head)) || el.firstElementChild; },
        // [v54.881] Bez pinezki: każde okno zapamiętuje położenie (po przeciągnięciu) i wraca po odświeżeniu, dopóki go nie zamkniesz.
        // [v54.996] Bez migania: zapamiętane miejsce ustawiane W TEJ SAMEJ chwili, w której okno się pokazuje (obserwator zmian stylu
        //   działa przed narysowaniem klatki). Wcześniej okno pojawiało się na środku i dopiero przy kolejnym sprawdzeniu (do 0,6 s) skakało na swoje miejsce.
        _onShow: function(w, el) {
            const vis = this._vis(el), was = el.dataset.ogcPinVis === '1'; if (vis === was) return;
            if (vis) { el.dataset.ogcPinVis = '1'; this.front(el); if (this.pinned(w.k)) { this._apply(w, el); this.set(w.k, { open: true }); } }
            else { el.dataset.ogcPinVis = ''; if (this.pinned(w.k) && !this._unloading) this.set(w.k, { open: false }); }
        },
        _decorate: function(w, el) {
            if (el.dataset.ogcPin) return; el.dataset.ogcPin = '1';
            try { new MutationObserver(() => this._onShow(w, el)).observe(el, { attributes: true, attributeFilter: ['style', 'class'] }); } catch (_) { /* zostaje sprawdzanie co 0,6 s */ }
            const head = this._head(w, el); if (!head) return;
            if (!w.drag) { try { head.style.cursor = 'move'; App.UI.makeDraggable(el, head, { ignore: 'button, a, input, select, textarea, label' }); } catch (_) { /* bez przeciągania */ } }
            // [v54.996] na całym oknie (nie na nagłówku): część okien buduje nagłówek od nowa przy każdym odświeżeniu treści i nasłuch ginął
            el.addEventListener('mousedown', () => { this._drag = w.k; }); el.addEventListener('touchstart', () => { this._drag = w.k; }, { passive: true });
        },
        _apply: function(w, el) {
            const s = this.get(w.k); if (!s.pin || !s.l || !s.t) return;
            const l = Math.max(0, Math.min(parseInt(s.l, 10) || 0, window.innerWidth - 60)), t = Math.max(0, Math.min(parseInt(s.t, 10) || 0, window.innerHeight - 40));
            el.style.transform = 'none'; el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
        },
        tick: function() {
            this.W.forEach(w => {
                const el = document.querySelector(w.sel); if (!el) return;
                this._decorate(w, el); this._onShow(w, el);
            });
        },
        setup: function() {
            try {
                const saveDrag = () => { const k = this._drag; this._drag = null; if (!k || !this.pinned(k)) return; const w = this.W.find(x => x.k === k), el = w && document.querySelector(w.sel); if (el) this.set(k, { l: el.style.left, t: el.style.top }); };
                document.addEventListener('mouseup', saveDrag); document.addEventListener('touchend', saveDrag);   // [v54.992]
                window.addEventListener('beforeunload', () => { this._unloading = true; });
                document.addEventListener('mousedown', (e) => { const el = e.target && e.target.closest && e.target.closest(this._frontSel()); if (el) this.front(el); }, true);
                // Zwrot / Anomalie mają własne okna (poza W) — na wierzch, gdy się pojawią
                const seen = new WeakSet(); setInterval(() => { if (document.hidden) return; document.querySelectorAll(this.FRONT).forEach(el => { const v = this._vis(el); if (v && !seen.has(el)) { seen.add(el); this.front(el); } else if (!v) seen.delete(el); }); }, 300);
                this.tick(); setInterval(() => { if (!document.hidden) this.tick(); }, 600);   // [55.016] audyt: nie w tle
                try { new MutationObserver(ms => { if (ms.some(m => Array.prototype.some.call(m.addedNodes, n => n.nodeType === 1 && /-popup$/.test(n.id || '')))) this.tick(); }).observe(document.body, { childList: true }); } catch (_) { /* jak wyżej */ }   // [v54.996] nowe okno → od razu na swoje miejsce
                // przypięte i otwarte przed odświeżeniem → otwórz ponownie (po zbudowaniu panelu)
                setTimeout(() => { this.W.forEach(w => { const s = this.get(w.k); if (!s.pin || !s.open) return; const el = document.querySelector(w.sel); if (el && this._vis(el)) return; try { w.open(); } catch (e) { App.Logger.error('WinPin.open ' + w.k, e); } }); this.tick(); }, 900);
            } catch (e) { App.Logger.error('WinPin.setup', e); }
        }
    };

    // ============================================================
    // [v54.991] WSPÓLNA RAMKA OKIEN — etap 3 reorganizacji panelu. [v54.996] Pinezki usunięte: każde okno wraca po przeładowaniu w to samo miejsce (jak Cele), dopóki go nie zamkniesz ✕. Dawny opis:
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
            { k: 'amort', sel: '#ogc-amort', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'anom', sel: '#ogc-anom', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'rem', sel: '#ogc-rem', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'map', sel: '#ogc-map', close: '.am-head .am-x[title^="Zamknij"]' }
        ],
        pinned: function() { return true; },   // [v54.996] pinezki usunięte — każde okno wraca po przeładowaniu, dopóki go nie zamkniesz ✕
        css: '.ogc-wf-btn.ogc-wf-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-width:26px!important;height:26px!important;padding:0 5px!important;margin:0 0 0 4px!important;border-radius:6px!important;border:1px solid #1d3550!important;background:rgba(255,255,255,.03)!important;color:#9fb4ca!important;font:13px/1 Arial,sans-serif!important;cursor:pointer!important;opacity:1!important;flex-shrink:0!important;text-decoration:none!important}'
            + '.ogc-wf-btn.ogc-wf-btn:hover{background:rgba(255,255,255,.08)!important;color:#fff!important;border-color:#3f6ea3!important}'
            // [v54.992] Telefon / tablet (ekran dotykowy): większe pola do stuknięcia, nagłówki okien przesuwane palcem bez przewijania strony
            + ':is(#ogc-amort,#ogc-anom,#ogc-rem,#ogc-map) .am-head,.ogc-detach-h{touch-action:none}'
            // telefon / tablet (App.Env: dotyk albo wąskie okno) — html.ogc-mobile
            + 'html.ogc-mobile #customOgamePanelFull #ogc-tbg button{min-height:42px!important;font-size:13px!important}'
            + 'html.ogc-mobile #customOgamePanelFull .ogc-toolbar > button{min-height:46px!important}'
            + 'html.ogc-mobile .ogc-wf-btn.ogc-wf-btn{min-width:38px!important;height:38px!important;font-size:16px!important}'
            + 'html.ogc-mobile #ogc-dash .tile{min-height:80px}html.ogc-mobile #ogc-dash .tile .v{font-size:17px}html.ogc-mobile #ogc-dash .tile .s{font-size:10.5px}html.ogc-mobile #ogc-dash .foot button{padding:7px 11px;font-size:11px}'
            + 'html.ogc-mobile .ogc-detach-h{height:42px!important}html.ogc-mobile .ogc-detach-h button{padding:7px 11px!important}html.ogc-mobile .ogc-detach-r{width:28px!important;height:28px!important}',
        decorate: function(w, el) {
            const cl = el.querySelector(w.close); if (!cl) return;
            if (!cl.classList.contains('ogc-wf-btn')) { cl.classList.add('ogc-wf-btn', 'ogc-wf-x'); if (!cl.getAttribute('aria-label')) cl.setAttribute('aria-label', 'Zamknij'); }
            const old = cl.parentNode.querySelector(':scope > .ogc-wf-pin'); if (old) old.remove();   // [v54.996] bez 📌
        },
        tick: function() { this.W.forEach(w => { const el = document.querySelector(w.sel); if (el && App.WinPin._vis(el)) { try { this.decorate(w, el); } catch (e) { App.Logger.error('WinFrame.' + w.k, e); } } }); },
        setup: function() {
            try {
                if (!document.getElementById('ogc-wf-css')) { const st = document.createElement('style'); st.id = 'ogc-wf-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
                this.tick(); setInterval(() => { if (!document.hidden) this.tick(); }, 500);
            } catch (e) { App.Logger.error('WinFrame.setup', e); }
        }
    };

    // ============================================================
    // [v54.995] UKŁADY OKIEN — „🗔 Układy” w zakładce Narzędzia: zapisz otwarte okna (z miejscem i rozmiarem, także wypięte
    //   sekcje) pod nazwą, np. „Rano”, i przywróć jednym kliknięciem. Przywrócenie zamyka okna spoza układu.
    //   Klucz: ogc_layouts = [{ n, ts, w: [{ k, l, t, wd, h }], d: [{ k, l, t, wd, h }] }].
    // ============================================================
    App.Layouts = {
        KEY: 'ogc_layouts',
        WIN: function() {
            const F = App.Features, P = App.WinPin, op = {}; (P.W || []).forEach(w => { op[w.k] = w.open; });
            return App.WinFrame.W.map(w => ({ k: w.k, sel: w.sel, close: w.close,
                open: w.k === 'amort' ? () => F.Amort && F.Amort.open() : w.k === 'anom' ? () => F.Anom && F.Anom.open() : op[w.k] }));
        },
        list: function() { const a = App.Storage.get(this.KEY, []); return Array.isArray(a) ? a : []; },
        _box: function(el) { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), wd: Math.round(r.width), h: Math.round(r.height) }; },
        capture: function() {
            const w = [], d = [];
            this.WIN().forEach(x => { const el = document.querySelector(x.sel); if (el && App.WinPin._vis(el)) w.push(Object.assign({ k: x.k }, this._box(el))); });
            const D = App.Detach; if (D) D.S.forEach(s => { if (D.on(s.k) && D.win[s.k]) d.push(Object.assign({ k: s.k }, this._box(D.win[s.k].el))); });
            return { w: w, d: d };
        },
        save: function(name) {
            name = String(name || '').trim().slice(0, 30) || ('Układ ' + (this.list().length + 1)); const c = this.capture();
            const L = this.list().filter(x => x.n !== name); L.push({ n: name, ts: Date.now(), w: c.w, d: c.d }); App.Storage.set(this.KEY, L.slice(-12)); return c;
        },
        remove: function(i) { const L = this.list(); L.splice(i, 1); App.Storage.set(this.KEY, L); },
        _place: function(el, b, sizeToo) {
            const l = Math.max(0, Math.min(b.l, window.innerWidth - 80)), t = Math.max(0, Math.min(b.t, window.innerHeight - 40));
            el.style.transform = 'none'; el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
            if (sizeToo && b.wd > 0) { el.style.boxSizing = 'border-box'; el.style.width = Math.min(b.wd, window.innerWidth - 8) + 'px'; if (b.h > 0) { el.style.height = Math.min(b.h, window.innerHeight - 8) + 'px'; el.style.maxHeight = 'none'; } }
        },
        restore: function(i) {
            const L = this.list()[i]; if (!L) return; const want = {}; (L.w || []).forEach(x => { want[x.k] = x; });
            this.WIN().forEach(x => {
                const el = document.querySelector(x.sel), vis = !!(el && App.WinPin._vis(el)), b = want[x.k];
                if (vis && !b) { const c = el.querySelector(x.close); if (c) c.click(); return; }
                if (!b) return; if (!vis && x.open) { try { x.open(); } catch (e) { App.Logger.error('Layouts.open ' + x.k, e); } }
                setTimeout(() => { const e2 = document.querySelector(x.sel); if (!e2) return; this._place(e2, b, x.k === 'amort' || x.k === 'anom');
                    if (x.k === 'amort' || x.k === 'anom') { App.Storage.set('ogc_' + x.k + '_pos', { l: e2.style.left, t: e2.style.top }); App.Storage.set('ogc_' + x.k + '_size', { w: e2.offsetWidth, h: e2.offsetHeight }); }
                    else App.WinPin.set(x.k, { l: e2.style.left, t: e2.style.top }); }, 250);
            });
            const D = App.Detach; if (D) { const wd = {}; (L.d || []).forEach(x => { wd[x.k] = x; });
                D.S.forEach(s => { const b = wd[s.k];
                    if (!b) { if (D.on(s.k)) D.dock(s.k); return; }
                    if (!D.on(s.k)) D.detach(s.k); const w = D.win[s.k]; if (w) { this._place(w.el, b, true); D.set(s.k, { l: w.el.style.left, t: w.el.style.top, w: w.el.offsetWidth, h: w.el.offsetHeight }); } }); }
        },
        _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
        popHtml: function() {
            const L = this.list(), c = this.capture(), n = c.w.length + c.d.length;
            return '<div class="h">🗔 Układy okien</div>' + (L.length ? L.map((x, i) => '<div class="r"><button type="button" data-ly="' + i + '" title="Przywróć: ' + this._esc(x.n) + ' — ' + ((x.w || []).length + (x.d || []).length) + ' okien">' + this._esc(x.n) + ' <em>' + ((x.w || []).length + (x.d || []).length) + '</em></button><button type="button" class="x" data-lyx="' + i + '" aria-label="Usuń układ">✕</button></div>').join('') : '<div class="e">Brak zapisanych układów.</div>')
                + '<div class="s"><input type="text" id="ogc-ly-name" maxlength="30" placeholder="Nazwa, np. Rano" aria-label="Nazwa układu"><button type="button" data-lysave="1"' + (n ? '' : ' disabled') + '>Zapisz (' + n + ')</button></div>'
                + '<div class="e">Zapisuje otwarte okna i wypięte sekcje z ich miejscem i rozmiarem.</div>';
        },
        css: '#ogc-layouts-pop{position:fixed;z-index:2147483000;width:250px;padding:9px;border-radius:9px;background:#060c16;border:1px solid #2a4a72;box-shadow:0 12px 36px rgba(0,0,0,.8);font:11px Arial,sans-serif;color:#cbdcf0}'
            + '#ogc-layouts-pop .h{font-weight:700;color:#fff;margin-bottom:6px}#ogc-layouts-pop .r{display:flex;gap:4px;margin-bottom:4px}#ogc-layouts-pop button{all:unset;box-sizing:border-box;cursor:pointer;padding:7px 9px;border-radius:6px;border:1px solid #1d3550;background:#0b1524;color:#cbdcf0;font:11px Arial,sans-serif}'
            + '#ogc-layouts-pop .r button:first-child{flex:1}#ogc-layouts-pop em{font-style:normal;color:#8fa3b8;font-size:10px}#ogc-layouts-pop .x{color:#ff6b7a}#ogc-layouts-pop .s{display:flex;gap:4px;margin-top:6px}'
            + '#ogc-layouts-pop input{flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid #1d3550;background:#0b1524;color:#fff;font:11px Arial,sans-serif}#ogc-layouts-pop button[disabled]{opacity:.45;cursor:default}#ogc-layouts-pop .e{color:#8fa3b8;font-size:10px;margin-top:4px}',
        toggle: function(btn) {
            let p = document.getElementById('ogc-layouts-pop'); if (p) { p.remove(); return; }
            if (!document.getElementById('ogc-layouts-css')) { const st = document.createElement('style'); st.id = 'ogc-layouts-css'; st.textContent = this.css; document.head.appendChild(st); }
            p = document.createElement('div'); p.id = 'ogc-layouts-pop'; p.innerHTML = this.popHtml(); document.body.appendChild(p);
            const r = btn.getBoundingClientRect(); p.style.left = Math.max(4, Math.min(r.left, window.innerWidth - 258)) + 'px'; p.style.top = Math.min(r.bottom + 4, window.innerHeight - p.offsetHeight - 4) + 'px';
            p.addEventListener('mousedown', e => e.stopPropagation());
            p.addEventListener('click', e => { e.stopPropagation(); const t = e.target.closest('button'); if (!t) return;
                if (t.hasAttribute('data-lysave')) { this.save((p.querySelector('#ogc-ly-name') || {}).value); p.innerHTML = this.popHtml(); }
                else if (t.hasAttribute('data-lyx')) { this.remove(+t.getAttribute('data-lyx')); p.innerHTML = this.popHtml(); }
                else if (t.hasAttribute('data-ly')) { this.restore(+t.getAttribute('data-ly')); p.remove(); } });
            setTimeout(() => { const off = e => { if (!p.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { p.remove(); document.removeEventListener('mousedown', off, true); } }; document.addEventListener('mousedown', off, true); }, 0);
        }
    };

    // ============================================================
    // [v54.995] STRATEGIE FŻ + BONUSY w jednym oknie — zakładki „Strategie · Bonusy FŻ” w oknie Strategii.
    //   Bonusy = ta sama sekcja Formy życia co w panelu (kopia z tymi samymi kliknięciami — lista App.UI._statsL).
    // ============================================================
    App.StratTabs = {
        tick: function() {
            const pop = document.getElementById('ogc-strat-popup'); if (!pop || !App.WinPin._vis(pop)) return;
            let bar = pop.querySelector(':scope > .ogc-sb-tabs');
            if (!bar) { const hd = document.getElementById('ogc-strat-header'); if (!hd) return;
                bar = document.createElement('div'); bar.className = 'ogc-sb-tabs'; bar.setAttribute('role', 'tablist');
                bar.innerHTML = '<button type="button" data-sbt="strat" class="on">Strategie</button><button type="button" data-sbt="bon">Bonusy FŻ</button>';
                hd.parentNode.insertBefore(bar, hd.nextSibling);
                const box = document.createElement('div'); box.id = 'ogc-strat-bonus'; pop.appendChild(box);
                (App.UI._statsL || []).forEach(x => { try { box.addEventListener(x[0], x[1], x[2]); } catch (_) { /* jak w panelu */ } });
                bar.addEventListener('click', e => { const b = e.target.closest('[data-sbt]'); if (!b) return; e.stopPropagation(); this.show(pop, b.getAttribute('data-sbt')); });
                if (!document.getElementById('ogc-sb-css')) { const st = document.createElement('style'); st.id = 'ogc-sb-css';
                    st.textContent = '#ogc-strat-popup .ogc-sb-tabs{display:flex;gap:3px;margin:-4px 0 8px;border-bottom:1px solid #13233a}#ogc-strat-popup .ogc-sb-tabs button{all:unset;cursor:pointer;padding:8px 14px;font:700 10.5px Arial,sans-serif;text-transform:uppercase;color:#9fb4ca;border-bottom:2px solid transparent}'
                        + '#ogc-strat-popup .ogc-sb-tabs button.on{color:#fff;border-bottom-color:#a97bff;background:rgba(169,123,255,.08)}#ogc-strat-bonus{display:none;overflow:auto;flex:1;min-height:0}'
                        + '#ogc-strat-popup.ogc-sb-bon > :not(#ogc-strat-header):not(.ogc-sb-tabs):not(#ogc-strat-bonus):not(.ogc-wf-btn){display:none!important}#ogc-strat-popup.ogc-sb-bon > #ogc-strat-bonus{display:block}';
                    document.head.appendChild(st); } }
        },
        show: function(pop, t) {
            pop.classList.toggle('ogc-sb-bon', t === 'bon'); pop.querySelectorAll('.ogc-sb-tabs button').forEach(b => b.classList.toggle('on', b.getAttribute('data-sbt') === t));
            if (t !== 'bon') return; const box = document.getElementById('ogc-strat-bonus');
            let hd = document.querySelector('#ogc-stats-content .ogc-section-header[data-section="lf"]') || document.querySelector('.ogc-detach .ogc-section-header[data-section="lf"]');
            if (!hd) { try { App.UI.renderStats(); } catch (_) { /* panel */ } hd = document.querySelector('#ogc-stats-content .ogc-section-header[data-section="lf"]'); }
            if (!hd) { box.innerHTML = '<div style="padding:14px;color:#8fa3b8;font-size:11px">Brak odczytu bonusów Form życia — <a href="index.php?page=ingame&component=lfbonuses" style="color:#a97bff">otwórz Formy życia → Bonusy</a>.</div>'; return; }
            const cl = hd.parentElement.cloneNode(true); const b = cl.querySelector('.ogc-section-body'); if (b) b.classList.remove('collapsed');
            cl.querySelectorAll('.ogc-detach-btn, .ogc-open-strat').forEach(x => x.remove()); box.textContent = ''; box.appendChild(cl);
        },
        setup: function() { try { setInterval(() => { if (!document.hidden) this.tick(); }, 500); } catch (e) { App.Logger.error('StratTabs.setup', e); } }
    };
