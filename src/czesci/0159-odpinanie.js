    // ============================================================
    // [v54.880] ODPINANIE SEKCJI PANELU — ⇱ w nagłówku sekcji (Imperium surowce, Cele, Formy życia, Floty, Wydarzenia) przenosi ją
    //   do osobnego okna: przeciągasz je w dowolne miejsce, rozciągasz uchwytem w rogu, a okno zostaje tam na stałe (także po
    //   odświeżeniu strony). ⇲ w oknie przypina sekcję z powrotem do panelu.
    //   • Imperium / Cele / FŻ: panel przerysowuje je co chwilę — po każdym przerysowaniu blok sekcji trafia do swojego okna,
    //     a okno ma te same obsługi kliknięć co panel (lista App.UI._statsL).
    //   • Floty / Wydarzenia: przenoszone są same elementy panelu (aktualizują się jak dotąd), na ich miejscu zostaje znacznik.
    //   Klucze: ogc_detach_<k> = { on, l, t, w, h }.
    // ============================================================
    App.Detach = {
        S: [
            { k: 'imperium_surowce', n: '🪐 Imperium surowce', type: 'stats' },
            { k: 'cele', n: '🎯 Cele', type: 'stats' },
            { k: 'lf', n: '🧬 Formy życia', type: 'stats' },
            { k: 'floty', n: '🚀 Floty', type: 'nodes', nodes: () => [document.getElementById('ogc-fleet-header'), App.State.ui.content], head: () => document.getElementById('ogc-fleet-header') },
            { k: 'wydarzenia', n: '📰 Wydarzenia i newsy', type: 'nodes', nodes: () => [App.State.ui.eventBadge], head: () => App.State.ui.eventBadge && App.State.ui.eventBadge.querySelector('.ogc-event-header') }
        ],
        win: {},
        get: function(k) { return Object.assign({ on: false, pin: true, l: '', t: '', w: 0, h: 0 }, App.Storage.get('ogc_detach_' + k, null) || {}); },
        set: function(k, o) { App.Storage.set('ogc_detach_' + k, Object.assign(this.get(k), o)); },
        on: function(k) { return !!this.get(k).on; },
        def: function(k) { return this.S.find(s => s.k === k); },
        _btn: function(k) { return '<span class="ogc-detach-btn" data-detach="' + k + '" title="Odepnij do osobnego okna (przeciągniesz je w dowolne miejsce, zostanie tam na stałe)" style="cursor:pointer; margin:0 6px; padding:0 5px; border-radius:4px; border:1px solid rgba(70,210,235,.35); color:#8fe9f3; font-size:11px; line-height:15px;">⇱</span>'; },
        _ensureCss: function() {
            if (document.getElementById('ogc-detach-css')) return; const st = document.createElement('style'); st.id = 'ogc-detach-css';
            st.textContent = '.ogc-detach{position:fixed; z-index:1000000; display:flex; flex-direction:column; min-width:240px; min-height:90px; background:var(--bg0,#060c16); border:1px solid rgba(70,210,235,.30); border-radius:10px; box-shadow:0 16px 48px rgba(0,0,0,.85); color:var(--t1,#8298af); font:11px/1.45 "Inter","Segoe UI",system-ui,sans-serif; overflow:hidden; box-sizing:border-box;}'
                + '.ogc-detach-h{display:flex; align-items:center; gap:6px; height:32px; padding:0 8px 0 10px; background:var(--bg2,#0f1c2e); border-bottom:1px solid rgba(70,210,235,.3); color:#dce9f6; font-weight:700; font-size:12px; cursor:move; user-select:none; flex-shrink:0;}'
                + '.ogc-detach-h button{margin-left:auto; cursor:pointer; border:1px solid rgba(70,210,235,.34); background:rgba(255,255,255,.04); color:#8fe9f3; border-radius:5px; padding:1px 7px; font-size:12px;}'
                + '.ogc-detach-b{flex:1 1 auto; overflow:auto; padding:6px; min-height:0;}'
                + '.ogc-detach-r{position:absolute; right:0; bottom:0; width:16px; height:16px; cursor:nwse-resize; touch-action:none; background:linear-gradient(135deg,transparent 50%,rgba(70,210,235,.55) 50%,rgba(70,210,235,.55) 60%,transparent 60%,transparent 70%,rgba(70,210,235,.55) 70%,rgba(70,210,235,.55) 80%,transparent 80%);}';
            document.head.appendChild(st);
        },
        _makeWin: function(d) {
            if (this.win[d.k]) return this.win[d.k];
            this._ensureCss();
            const s = this.get(d.k), el = document.createElement('div'); el.className = 'ogc-detach'; el.id = 'ogc-detach-' + d.k;
            el.innerHTML = '<div class="ogc-detach-h"><span>' + d.n + '</span><button type="button" class="ogc-wf-btn ogc-wf-pin ogc-dt-pin" style="margin-left:auto" aria-label="Przypnij okno">📌</button><button type="button" class="ogc-wf-btn ogc-dt-dock" title="Wróć do panelu" aria-label="Wróć do panelu">⇤</button></div><div class="ogc-detach-b"></div><div class="ogc-detach-r" title="Przeciągnij, żeby zmienić rozmiar"></div>';
            const w0 = s.w > 0 ? s.w : 360, h0 = s.h > 0 ? s.h : 0;
            el.style.width = Math.min(w0, window.innerWidth - 8) + 'px'; if (h0) el.style.height = Math.min(h0, window.innerHeight - 8) + 'px'; else el.style.maxHeight = '80vh';
            const l = s.l ? parseInt(s.l, 10) : Math.max(8, window.innerWidth - w0 - 30 - 40 * Object.keys(this.win).length), t = s.t ? parseInt(s.t, 10) : 80 + 30 * Object.keys(this.win).length;
            el.style.left = Math.max(0, Math.min(l, window.innerWidth - 80)) + 'px'; el.style.top = Math.max(0, Math.min(t, window.innerHeight - 40)) + 'px';
            document.body.appendChild(el);
            const head = el.querySelector('.ogc-detach-h'), body = el.querySelector('.ogc-detach-b'), rs = el.querySelector('.ogc-detach-r');
            // [v54.994] wspólna ramka: 📌 przypięte = zostaje wypięte po przeładowaniu strony; odpięte = po przeładowaniu wraca do panelu. ⇤ = wróć do panelu teraz.
            head.querySelector('.ogc-dt-dock').addEventListener('click', (e) => { e.stopPropagation(); this.dock(d.k); });
            const pinB = head.querySelector('.ogc-dt-pin'), pinSync = () => { const on = this.get(d.k).pin !== false; pinB.classList.toggle('ogc-wf-on', on); pinB.title = on ? 'Przypięte — po przeładowaniu strony sekcja zostaje w tym oknie. Kliknij, żeby odpiąć.' : 'Nieprzypięte — po przeładowaniu strony sekcja wróci do panelu. Kliknij, żeby przypiąć.'; };
            pinB.addEventListener('click', (e) => { e.stopPropagation(); this.set(d.k, { pin: this.get(d.k).pin === false }); pinSync(); }); pinSync();
            head.querySelectorAll('button').forEach(b => { b.addEventListener('mousedown', e => e.stopPropagation()); b.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); });
            try { App.UI.makeDraggable(el, head, { ignore: 'button', onEnd: () => this.set(d.k, { l: el.style.left, t: el.style.top }) }); } catch (_) { /* bez przeciągania */ }
            let st = null;
            rs.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const r = el.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }; try { rs.setPointerCapture(e.pointerId); } catch (_) { /* starsze */ } });
            rs.addEventListener('pointermove', e => { if (!st) return; el.style.width = Math.max(240, Math.min(window.innerWidth - el.offsetLeft - 4, st.w + e.clientX - st.x)) + 'px';
                el.style.height = Math.max(90, Math.min(window.innerHeight - el.offsetTop - 4, st.h + e.clientY - st.y)) + 'px'; el.style.maxHeight = 'none'; });
            const end = () => { if (!st) return; st = null; this.set(d.k, { w: el.offsetWidth, h: el.offsetHeight }); };
            rs.addEventListener('pointerup', end); rs.addEventListener('pointercancel', end);
            if (d.type === 'stats') (App.UI._statsL || []).forEach(x => { try { body.addEventListener(x[0], x[1], x[2]); } catch (_) { /* obsługa panelu */ } });   // te same kliknięcia co w panelu
            this.win[d.k] = { el: el, body: body };
            return this.win[d.k];
        },
        detach: function(k) {
            const d = this.def(k); if (!d) return; this.set(k, { on: true });
            const w = this._makeWin(d);
            if (d.type === 'nodes') {
                const ns = d.nodes().filter(Boolean); if (!ns.length) return;
                if (!d.ph) { d.ph = document.createComment('ogc-detach-' + k); ns[0].parentNode.insertBefore(d.ph, ns[0]); }
                if (!d.phEl) { const t = document.createElement('div'); t.innerHTML = this._phHtml(d); d.phEl = t.firstChild; } if (d.ph.parentNode && d.phEl.parentNode !== d.ph.parentNode) d.ph.parentNode.insertBefore(d.phEl, d.ph);
                ns.forEach(n => { w.body.appendChild(n); if (n === App.State.ui.content || n === App.State.ui.eventBadge) n.style.display = ''; });
                this._decorateNodes();
            } else { try { App.UI.renderStats(); } catch (_) { /* przerysuje się sam */ } }
        },
        dock: function(k) {
            const d = this.def(k); if (!d) return; this.set(k, { on: false });
            const w = this.win[k];
            if (d.type === 'nodes' && d.ph && d.ph.parentNode) { d.nodes().filter(Boolean).forEach(n => d.ph.parentNode.insertBefore(n, d.ph)); }
            if (d.phEl && d.phEl.parentNode) d.phEl.remove();
            if (w) { w.el.remove(); delete this.win[k]; }
            this._decorateNodes(); try { App.UI.renderStats(); } catch (_) { /* przerysuje się sam */ }
        },
        // Po każdym przerysowaniu sekcji statystyk (koniec _renderStatsImpl): odpięte bloki → do okien, przyciski ⇱ w nagłówkach.
        afterStats: function(sc) {
            try {
                this.S.filter(d => d.type === 'stats').forEach(d => {
                    const hd = sc.querySelector('.ogc-section-header[data-section="' + d.k + '"]'); if (!hd) return;
                    if (!this.on(d.k)) { if (!hd.querySelector('.ogc-detach-btn')) { const tg = hd.querySelector('.ogc-section-toggle'); tg ? tg.insertAdjacentHTML('beforebegin', this._btn(d.k)) : hd.insertAdjacentHTML('beforeend', this._btn(d.k)); } return; }
                    const w = this._makeWin(d), wrap = hd.parentElement, top = w.body.scrollTop;
                    wrap.insertAdjacentHTML('beforebegin', this._phHtml(d));   // [v54.994] w panelu zostaje ramka „wypięte — wróć”
                    w.body.textContent = ''; w.body.appendChild(wrap); w.body.scrollTop = top;
                    const bd = wrap.querySelector('.ogc-section-body'); if (bd) bd.classList.remove('collapsed');   // w oknie zawsze rozwinięta
                });
            } catch (e) { App.Logger.error('Detach.afterStats', e); }
        },
        _phHtml: function(d) { return '<div class="ogc-dt-ph" data-dtph="' + d.k + '" style="display:flex; align-items:center; gap:8px; margin:4px 6px; padding:7px 10px; border:1px dashed #2a3b52; border-radius:7px; font-size:10px; color:#9fb4ca">' + d.n + ' — wypięte do okna<button type="button" data-dtback="' + d.k + '" style="margin-left:auto; cursor:pointer; padding:3px 9px; border-radius:6px; border:1px solid #2a4a72; background:transparent; color:#9fc4e8; font-size:10px">Wróć do panelu</button></div>'; },
        _decorateNodes: function() {
            this.S.filter(d => d.type === 'nodes').forEach(d => { const h = d.head && d.head(); if (!h) return; const b = h.querySelector('.ogc-detach-btn');
                if (this.on(d.k)) { if (b) b.remove(); } else if (!b) { const span = document.createElement('span'); span.innerHTML = this._btn(d.k); const tg = h.querySelector('.ogc-section-toggle'); if (tg && tg.parentElement) tg.parentElement.insertBefore(span.firstChild, tg); else h.appendChild(span.firstChild); } });
        },
        tick: function() {
            const anyStats = this.S.some(d => d.type === 'stats' && this.on(d.k));
            if (anyStats && !App.State.isStatsOpen) { try { App.UI.renderStats(); } catch (_) { /* panel */ } }   // statystyki zamknięte w panelu — okna dalej żyją
            if (this.on('floty') && App.State.ui.content && App.State.ui.content.style.display === 'none' && !App.Storage.getBool('ogc_sec_fleet_collapsed', false)) App.State.ui.content.style.display = 'block';   // panel zwinięty
            if (this.on('wydarzenia') && App.State.ui.eventBadge && App.State.ui.eventBadge.style.display === 'none' && !App.Storage.getBool('ogc_events_hidden', false)) App.State.ui.eventBadge.style.display = '';
            this._decorateNodes();
        },
        setup: function() {
            try {
                // ⇱ / klik w przycisk — przed obsługą zwijania nagłówka sekcji
                document.addEventListener('click', (e) => { const bk = e.target.closest && e.target.closest('[data-dtback]'); if (bk) { e.stopPropagation(); e.preventDefault(); this.dock(bk.getAttribute('data-dtback')); } }, true);
                document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.ogc-detach-btn'); if (!b) return; e.stopPropagation(); e.preventDefault(); this.detach(b.getAttribute('data-detach')); }, true);
                this.S.forEach(d => { const g = this.get(d.k); if (g.on && g.pin === false) this.set(d.k, { on: false }); else if (g.on) this.detach(d.k); });   // [v54.994] nieprzypięte wracają do panelu
                this._decorateNodes(); setInterval(() => this.tick(), 2000);
            } catch (e) { App.Logger.error('Detach.setup', e); }
        }
    };
