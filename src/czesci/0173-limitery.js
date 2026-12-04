// ============================================================
// [55.178] LIMITERY (jak „Limiters settings” w OGLight): ile zostawić na planecie / księżycu przy wysyłaniu floty.
//   Zapis: ogc_limiters = { planet: { m, c, d, f, s: { idStatku: ilość } }, moon: { … } }; przełączniki na stronie floty: ogc_lim_res / ogc_lim_ships.
//   Po włączeniu przełącznika „Zaznacz wszystko” (statki / surowce) zostawia limit: ilość = dostępne − limit (surowce dodatkowo ograniczone ładownością przez grę).
// ============================================================
App.Limiters = {
    KEY: 'ogc_limiters', RES_KEY: 'ogc_lim_res', SH_KEY: 'ogc_lim_ships',
    SHIPS: [[202, 'MT'], [203, 'DT'], [204, 'Lekki myśliwiec'], [205, 'Ciężki myśliwiec'], [206, 'Krążownik'], [207, 'Okręt wojenny'], [208, 'Statek kolonizacyjny'], [209, 'Recykler'], [210, 'Sonda szpiegowska'], [211, 'Bombowiec'], [213, 'Niszczyciel'], [214, 'Gwiazda Śmierci'], [215, 'Pancernik'], [218, 'Rozpruwacz'], [219, 'Pionier']],
    RES: [['m', 'Metal'], ['c', 'Kryształ'], ['d', 'Deuter'], ['f', 'Jedzenie']],
    get: function() { const v = App.Storage.get(this.KEY, null) || {}; return { planet: v.planet || { s: {} }, moon: v.moon || { s: {} } }; },
    _type: function() { return (document.querySelector('meta[name="ogame-planet-type"]') || {}).content === 'moon' ? 'moon' : 'planet'; },
    _n: function(v) { return Math.max(0, parseInt(String(v == null ? '' : v).replace(/\D/g, ''), 10) || 0); },
    on: function(k) { return App.Storage.get(k, null) !== false; },   // [55.265] domyślnie włączone (limity są zerowe, dopóki ich nie ustawisz); wyłączenie w oknie Limiter
    // ── zastosowanie na stronie floty ──
    _fire: function(i) { ['input', 'keyup', 'change'].forEach(t => i.dispatchEvent(new Event(t, { bubbles: true }))); },
    // [55.266] paliwo: z deuteru do zostawienia odejmujemy zużycie floty (gra: fd.getConsumption(), albo liczba z „Zużycie Deuteru” w odprawie) — limit liczy się od tego, co zostaje PO zatankowaniu
    fuel: function(fd) { try { if (fd && typeof fd.getConsumption === 'function') { const c = +fd.getConsumption(); if (c >= 0) return Math.floor(c); } const e = document.getElementById('consumption'); return e ? this._n(String(e.textContent || '').split('(')[0]) : 0; } catch (_) { return 0; } },
    // [55.268] „Ignoruj jedzenie” (to samo ustawienie co w Zbierz › ustawienia): po zaznaczeniu zdejmuje jedzenie z ładunku, a gdy jest zaznaczone, „wszystkie surowce” też go nie ładuje
    nofood: function() { try { return !!(App.Dash.colCfg() || {}).nofood; } catch (_) { return false; } },
    dropFood: function() { try { const fd = App.GoalPlus && App.GoalPlus._fd ? App.GoalPlus._fd() : null; const i = document.getElementById('food'); if (i && this._n(i.value) > 0) { i.value = ''; this._fire(i); } if (fd && +fd.cargoFood > 0) { fd.cargoFood = 0; if (typeof fd.refresh === 'function') fd.refresh(); } } catch (_) { /* bez zdjęcia jedzenia */ } },
    clampShips: function() {
        const L = (this.get()[this._type()] || {}).s || {};
        document.querySelectorAll('#fleet1 li[data-technology]').forEach(li => { const lim = this._n(L[li.getAttribute('data-technology')]); if (!lim) return; const a = li.querySelector('.amount'), i = li.querySelector('input'); if (!a || !i) return;
            const have = +a.getAttribute('data-value') || 0, cur = this._n(i.value), mx = Math.max(0, have - lim); if (cur > mx) { i.value = mx ? String(mx) : ''; this._fire(i); } });
    },
    clampRes: function() {
        const L = this.get()[this._type()] || {}, map = { m: ['metal', 'metal'], c: ['crystal', 'crystal'], d: ['deuterium', 'deuterium'], f: ['food', 'food'] }, fuel = this.fuel(App.GoalPlus && App.GoalPlus._fd ? App.GoalPlus._fd() : null);
        Object.keys(map).forEach(k => { const lim = this._n(L[k]); if (!lim) return; const i = document.getElementById(map[k][0]), h = document.getElementById('resources_' + map[k][1]); if (!i || !h) return;
            const have = Math.floor(+h.getAttribute('data-raw') || 0), cur = this._n(i.value), mx = Math.max(0, have - lim - (k === 'd' ? fuel : 0)); if (cur > mx) { i.value = mx ? String(mx) : ''; this._fire(i); } });
    },
    // ── okno ustawień ──
    css: '#ogc-lim-dlg{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,14,.62);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif}'
        + '#ogc-lim-dlg .lb{width:min(560px,calc(100vw - 16px));max-height:calc(100vh - 30px);display:flex;flex-direction:column;background:linear-gradient(#10161f,#0b1018);border:1px solid #2a3c4f;border-radius:10px;color:#dce9f6;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.7)}'
        + '#ogc-lim-dlg .lh{padding:14px 18px 10px;text-align:center;font-size:16px;color:#7fa6cf;border-bottom:1px solid #1b2636;position:relative}#ogc-lim-dlg .lh span{display:block;margin-top:5px;font-size:11px;color:#6f8399}#ogc-lim-dlg .lh button{position:absolute;right:10px;top:8px;background:none;border:0;color:#8fa3b8;font-size:18px;cursor:pointer}'
        + '#ogc-lim-dlg .ll{overflow-y:auto;padding:10px 14px}#ogc-lim-dlg table{width:100%;border-collapse:separate;border-spacing:0 3px}#ogc-lim-dlg th{font-weight:700;font-size:13px;color:#cdd9e6;background:linear-gradient(#1b2938,#121c27);padding:7px 4px;text-align:center}'
        + '#ogc-lim-dlg td.n{width:46%;padding:0 10px;font-size:12px;color:#cdd9e6;background:linear-gradient(90deg,#1a2330,#121a24)}#ogc-lim-dlg td input{box-sizing:border-box;width:100%;background:#0c1118;border:1px solid #1f2d3b;color:#e6f1fb;padding:6px 8px;font:13px Arial,sans-serif;text-align:right;outline:none}#ogc-lim-dlg td input:focus{border-color:#3fd8ea}#ogc-lim-dlg tr.sep td{height:10px;background:none}'
        + '#ogc-lim-dlg .lf{display:flex;gap:8px;padding:8px 14px;border-top:1px solid #1b2636;justify-content:flex-end}#ogc-lim-dlg .lf button{cursor:pointer;font:12px Arial,sans-serif;color:#cbdcf0;background:#10203a;border:1px solid #1b3350;border-radius:6px;padding:5px 14px}#ogc-lim-dlg .lf button.on{background:#1a4a7a;border-color:#3fd8ea}',
    open: function() {
        let m = document.getElementById('ogc-lim-dlg'); if (m) { m.remove(); return; }
        if (!document.getElementById('ogc-lim-css')) { const st = document.createElement('style'); st.id = 'ogc-lim-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const v = this.get(), cell = (t, k, val) => '<td><input type="text" inputmode="numeric" data-lt="' + t + '" data-lk="' + k + '" value="' + (val ? String(val).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '0') + '"></td>';
        const rows = this.RES.map(r => '<tr><td class="n">' + r[1] + '</td>' + cell('planet', r[0], v.planet[r[0]]) + cell('moon', r[0], v.moon[r[0]]) + '</tr>').join('')
            + '<tr class="sep"><td colspan="3"></td></tr>' + this.SHIPS.map(s => '<tr><td class="n">' + s[1] + '</td>' + cell('planet', 's' + s[0], (v.planet.s || {})[s[0]]) + cell('moon', 's' + s[0], (v.moon.s || {})[s[0]]) + '</tr>').join('');
        m = document.createElement('div'); m.id = 'ogc-lim-dlg';
        m.innerHTML = '<div class="lb" role="dialog" aria-label="Limity"><div class="lh">Limity (ile zostawić)<span>„Zaznacz wszystko” (przycisk gry, skrót A, Zbierz) zostawia tyle na planecie / księżycu</span><span class="lt"><label><input type="checkbox" data-lr="1"' + (this.on(this.RES_KEY) ? ' checked' : '') + '> Limit zasobów</label> <label><input type="checkbox" data-lh="1"' + (this.on(this.SH_KEY) ? ' checked' : '') + '> Limit statków</label></span><button type="button" data-lx="1" aria-label="Zamknij">✕</button></div><div class="ll"><table><tr><th></th><th>🪐 planeta</th><th>🌙 księżyc</th></tr>' + rows + '</table></div><div class="lf"><button type="button" data-lz="1">Wyzeruj</button><button type="button" class="on" data-ls="1">Zapisz</button></div></div>';
        document.body.appendChild(m);
        m.addEventListener('click', ev => { const t = ev.target; if (t === m || (t.closest && t.closest('[data-lx]'))) { m.remove(); return; }
            if (t.closest && t.closest('[data-lz]')) { m.querySelectorAll('input').forEach(i => { i.value = '0'; }); return; }
            if (t.closest && t.closest('[data-ls]')) { this._save(m); m.remove(); } });
        m.addEventListener('change', ev => { const t = ev.target; if (t.hasAttribute && t.hasAttribute('data-lr')) App.Storage.set(this.RES_KEY, !!t.checked); else if (t.hasAttribute && t.hasAttribute('data-lh')) App.Storage.set(this.SH_KEY, !!t.checked); });
        m.addEventListener('input', ev => { const i = ev.target; if (i && i.tagName === 'INPUT') { const n = this._n(i.value); i.value = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); } });
        m.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); m.remove(); } }, true);
    },
    _save: function(m) {
        const o = { planet: { s: {} }, moon: { s: {} } };
        m.querySelectorAll('input[data-lt]').forEach(i => { const t = i.getAttribute('data-lt'), k = i.getAttribute('data-lk'), n = this._n(i.value); if (!n) return; if (k.charAt(0) === 's') o[t].s[k.slice(1)] = n; else o[t][k] = n; });
        App.Storage.set(this.KEY, o);
    },
    // ── przełączniki na stronie floty ──
    box: function() {
        if (!/component=fleetdispatch/.test(location.search)) return;
        const brf = document.querySelector('#fleet2 #briefing') || (document.getElementById('consumption') && document.getElementById('consumption').closest('ul')), host = brf || document.getElementById('inhalt') || document.getElementById('middle'); if (!host) return;
        const f1 = document.querySelector('#fleet1 #civilships') || document.getElementById('fleet1');   // [55.279] Limit statków na stronie wyboru statków (krok 1), reszta w odprawie (krok 2)
        if (f1 && !document.getElementById('ogc-lim-box1')) { this._mk('ogc-lim-box1', f1, lb => lb('data-lh', this.on(this.SH_KEY), 'Limit statków'), true); }
        let b = document.getElementById('ogc-lim-box'); if (b) { if (brf && b.parentNode !== brf.parentNode && b.parentNode !== brf) (brf.tagName === 'UL' ? brf.parentNode : brf).appendChild(b); return; }
        if (!document.getElementById('ogc-lim-box-css')) { const st = document.createElement('style'); st.id = 'ogc-lim-box-css'; st.textContent = '#ogc-lim-box1{position:relative!important;left:-84px;top:16px}.ogc-lim-b{box-sizing:border-box;width:100%;clear:both;float:none;position:static;margin:8px 0 2px;display:flex;flex-wrap:nowrap;gap:6px;align-items:stretch;font:12px Arial,sans-serif}.ogc-lim-b label{flex:1 1 auto;min-width:0;white-space:nowrap;box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;gap:5px;padding:8px 4px;border-radius:8px;cursor:pointer;font-weight:700;line-height:1.15;color:#ffd9d9;background:rgba(150,30,30,.35);border:1px solid #8c2b2b;user-select:none;-webkit-tap-highlight-color:transparent}.ogc-lim-b label:before{content:"OFF";font-size:9px;font-weight:700;padding:2px 4px;border-radius:4px;background:#8c2b2b;color:#fff}.ogc-lim-b label.on{color:#d9ffe6;background:rgba(30,140,80,.35);border-color:#2fae6a;box-shadow:0 0 8px rgba(47,174,106,.35)}.ogc-lim-b label.on:before{content:"ON";background:#2fae6a}.ogc-lim-b label input{position:absolute;opacity:0;pointer-events:none;width:0;height:0}.ogc-lim-b button{flex:0 0 44px;cursor:pointer;color:#cbdcf0;background:#10203a;border:1px solid #1b3350;border-radius:8px;font:18px Arial,sans-serif;padding:0}';  /* [55.273] przyciski ON (zielone) / OFF (czerwone) zamiast pól wyboru */ document.head.appendChild(st); }
        this._mk('ogc-lim-box', brf && brf.tagName === 'UL' ? brf.parentNode : host, lb => lb('data-lr', this.on(this.RES_KEY), 'Limit zasobów') + lb('data-lf', this.nofood(), 'Ignoruj jedzenie'));   // [55.266] w odprawie (krok 2), pod listą celu / zużycia
    },
    _mk: function(id, parent, inner, small) {
        const b = document.createElement('div'); b.id = id; b.className = 'ogc-lim-b';
        const lb = (a, on, txt) => '<label class="' + (on ? 'on' : '') + '"><input type="checkbox" ' + a + '="1"' + (on ? ' checked' : '') + '>' + txt + '</label>';
        b.innerHTML = inner(lb) + '<button type="button" data-lo="1" title="Ustawienia limitów" aria-label="Ustawienia limitów">⚙</button>';
        parent.appendChild(b);
        b.addEventListener('change', ev => { const t = ev.target; try { t.closest('label').classList.toggle('on', !!t.checked); } catch (_) { /* bez zmiany koloru */ } if (t.hasAttribute('data-lr')) App.Storage.set(this.RES_KEY, !!t.checked); else if (t.hasAttribute('data-lh')) App.Storage.set(this.SH_KEY, !!t.checked); else if (t.hasAttribute('data-lf')) { const c = App.Storage.get(App.Dash.COL_KEY, null) || {}; c.nofood = !!t.checked; App.Storage.set(App.Dash.COL_KEY, c); if (t.checked) this.dropFood(); } });
        b.addEventListener('click', ev => { if (ev.target.closest('[data-lo]')) this.open(); });
    },    // [55.261] przycisk „Limiter” na belce MultiToola (zakładka Flota) — okno limitów z każdej strony
    button: function() {
        const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb || document.getElementById('ogc-lim-btn-tb')) return;
        const b = document.createElement('button'); b.id = 'ogc-lim-btn-tb'; b.type = 'button'; b.title = 'Limiter — ile zostawić na planecie / księżycu przy wysyłaniu floty (statki, surowce)'; b.textContent = '⚖'; b.style.cssText = 'cursor:pointer; position:relative; color:#5b9dff;';
        b.addEventListener('click', ev => { ev.stopPropagation(); this.open(); }); const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Limiter'; b.appendChild(s);
        tb.insertBefore(b, document.getElementById('ogc-settings-btn') || null);
    },
    setup: function() {
        try {
            this.button(); setTimeout(() => this.button(), 1500);
            document.addEventListener('click', ev => { const t = ev.target; if (!t || !t.closest) return;
                if (t.closest('#sendall') && this.on(this.SH_KEY)) setTimeout(() => this.clampShips(), 0);
                else if (t.closest('#allresources, [id^="selectMax"]')) setTimeout(() => { if (this.on(this.RES_KEY)) this.clampRes(); if (this.nofood()) this.dropFood(); }, 0); }, true);
            this.box(); setTimeout(() => this.box(), 1500); setInterval(() => { try { this.box(); } catch (_) { /* bez przełączników */ } }, 2500);
        } catch (e) { App.Logger.error('Limiters.setup', e); }
    }
};
