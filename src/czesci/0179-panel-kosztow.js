// ============================================================
// [55.199] PANEL KOSZTÓW I BRAKÓW w oknie szczegółów budowy (jak w OGLight, ale własny i bez OGLight): koszt kolejnego poziomu (statków: × liczba w polu),
//   ile masz na bieżącej planecie, ile brakuje (czerwone) albo zostanie (zielone), razem w MSU, czas do uzbierania z produkcji i ostrzeżenie o za małym magazynie.
//   Działa wszędzie, gdzie gra pokazuje okno szczegółów (#technologydetails): surowce, budynki, badania, formy życia (także nowe budynki i Centrum Badań), stocznia, obrona.
//   Koszty bierze z listy kosztów gry (data-value), więc obejmuje też nowe pozycje. Wyłączenie: localStorage ogc_costpanel = 0.
// ============================================================
App.CostPanel = {
    KEY: 'ogc_costpanel', _t: 0,
    on: function() { return App.Storage.getRaw(this.KEY, '1') !== '0'; },
    RES: [['metal', 'M', 'Metal', '#a9b4c2', 'metal'], ['crystal', 'K', 'Kryształ', '#6fa8ff', 'crystal'], ['deuterium', 'D', 'Deuter', '#4fd18f', 'deuterium']],
    _f: function(v) { v = Math.abs(+v || 0); const u = v >= 1e12 ? ['T', 1e12] : v >= 1e9 ? ['G', 1e9] : v >= 1e6 ? ['M', 1e6] : v >= 1e3 ? ['k', 1e3] : ['', 1]; return u[1] === 1 ? String(Math.round(v)) : (v / u[1]).toFixed(v / u[1] >= 100 ? 0 : 2).replace('.', ',') + u[0]; },
    _x: function(v) { return String(Math.round(Math.abs(+v || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    _d: function(h) { if (!isFinite(h)) return '—'; const s = Math.max(0, Math.round(h * 3600)), d = Math.floor(s / 86400), g = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? d + 'd ' + g + 'g' : g ? g + 'g ' + m + 'min' : m + 'min'; },
    _have: function() {
        const g = id => { const n = document.getElementById(id); return n ? (+n.getAttribute('data-raw') || +String((n.textContent || '').replace(/[^\d]/g, '')) || 0) : 0; };
        return { metal: g('resources_metal'), crystal: g('resources_crystal'), deuterium: g('resources_deuterium') };
    },
    _planet: function() { const m = /(\d+):(\d+):(\d+)/.exec(((document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content) || ''), mo = (((document.querySelector('meta[name="ogame-planet-type"]') || {}).content) || '') === 'moon'; return m ? '[' + m[1] + ':' + m[2] + ':' + m[3] + ']' + (mo ? 'm' : '') : ''; },
    _info: function() {   // produkcja na godzinę i pojemność magazynów bieżącej planety (z zapisu skryptu)
        const R = App.Storage.getMemo('ogc_planet_resources', {}) || {}, r = R[this._planet()] || {}, out = { prod: { metal: +r.prodM || 0, crystal: +r.prodC || 0, deuterium: +r.prodD || 0 }, cap: null };
        if (r.cap && (+r.cap.m > 0 || +r.cap.c > 0 || +r.cap.d > 0)) out.cap = { metal: +r.cap.m || 0, crystal: +r.cap.c || 0, deuterium: +r.cap.d || 0 };
        return out;
    },
    _amount: function() { const i = document.querySelector('#technologydetails #build_amount, #technologydetails input[name="amount"], #build_amount'); const v = i ? parseInt(String(i.value).replace(/\D/g, ''), 10) : 0; return v > 0 ? v : 1; },
    css: '#technologydetails .information:has(#ogc-cp) .costs,#technologydetails .information:has(#ogc-cp) ul.narrow{display:none!important}'
        + '#technologydetails .ogc-act{position:absolute;z-index:5;left:6px;bottom:5px;width:176px;box-sizing:border-box;padding:5px 6px;border-radius:16px;background:linear-gradient(#293746,#212a36 8px,#171c24);display:flex;justify-content:space-evenly;align-items:center;gap:4px;box-shadow:0 0 10px #000}#technologydetails .ogc-act i{flex:1;height:20px;display:flex;align-items:center;justify-content:center;color:#ccc;cursor:pointer}#technologydetails .ogc-act i:hover{color:#fff}#technologydetails .ogc-act i.off{opacity:.3;cursor:default}#technologydetails .ogc-act i.on{color:#ff9f5a}#technologydetails .ogc-act svg{width:17px;height:17px}#ogc-cp .c.ok svg{display:block}#ogc-cp{box-sizing:border-box;width:262px;max-width:100%;margin:2px 0 0;padding:4px 5px;border-radius:6px;background:linear-gradient(#0f1826,#0a111c);border:1px solid #1d3552;color:#dce9f6;font:11px Arial,sans-serif}'
        + '#ogc-cp.ov{position:absolute;box-sizing:border-box;margin:0;z-index:1000;box-shadow:0 5px 14px rgba(0,0,0,.55)}'
        + '#ogc-cp .h,#ogc-cp .r{display:grid;grid-template-columns:30px repeat(3,minmax(0,1fr));gap:2px;align-items:center}'
        + '#ogc-cp .h{margin-bottom:3px}#ogc-cp .hc{height:15px;border-radius:4px;background:#222c3a;color:#9aa7b6;display:flex;align-items:center;justify-content:center;gap:3px;font:700 11px Arial,sans-serif;white-space:nowrap}#ogc-cp .hc svg{width:13px;height:13px}'
        + '#ogc-cp .r{margin-top:2px}'
        + '#ogc-cp .ic{height:18px;display:flex;align-items:center;justify-content:center;font:700 11px Arial,sans-serif;color:#e6f1fb}#ogc-cp .ic .ri{display:inline-block;zoom:.55;flex:none}#ogc-cp .ic .ri i{display:block}'
        + '#ogc-cp .c{height:18px;border-radius:4px;background:#161f2c;display:flex;align-items:center;justify-content:center;font:600 12px Arial,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '#ogc-cp .c small{font-size:9px;margin-left:1px;opacity:.8}#ogc-cp .c.need{color:#f2b84a}#ogc-cp .c.have{color:#a9c6e8}#ogc-cp .c.miss{color:#ff6b7a;cursor:pointer}#ogc-cp .c.miss:hover{background:rgba(255,107,122,.16);border-radius:4px;box-shadow:0 0 0 1px rgba(255,107,122,.45)}#ogc-cp .c.ok{color:#63e0a1}'
        + '#ogc-cp .f{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}#ogc-cp .f span{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 8px;border-radius:4px;background:#161f2c;color:#cfdbe8;font:600 11px Arial,sans-serif;white-space:nowrap}#ogc-cp .f svg{width:13px;height:13px;flex:none;color:#9aa7b6}#ogc-cp .f .w{color:#ff9f5a}#ogc-cp .f .m{color:#ff6b7a}#ogc-cp .f .g{color:#63e0a1}',

    SV: { arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>', globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>', time: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></svg>', bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>', clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>', check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M5 12l5 5 9-10"/></svg>',
        tree: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 7v5M12 12L5 17M12 12l7 5"/></svg>', prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>', next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>', reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>', list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>' },
    _dd: function(s) { s = Math.max(0, Math.round(s)); const d = Math.floor(s / 86400), g = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), c = s % 60; return (d ? d + 'd ' : '') + (g ? g + 'g ' : '') + (m ? m + 'min. ' : '') + (!d ? c + 'sek.' : '').trim(); },
    // [55.235] pasek przycisków na obrazku karty (jak OGLight): drzewo technologii · poprzedni / zerowanie / następny poziom docelowy · dodaj do Celów
    bar: function() {
        const sp = document.querySelector('#technologydetails .sprite_large') || document.querySelector('#technologydetails .sprite'), C = this._cur; let ab = document.querySelector('#technologydetails .ogc-act');
        if (!sp || !C || !this.on()) { if (ab) ab.remove(); return; }
        const tree = !!document.querySelector('#technologydetails button.technology_tree'), GP = App.GoalPlus, cp = GP && GP._cp ? GP._cp() : null, pl = cp && C.key && !GP._account(C.id) ? cp.coords + (cp.moon ? 'm' : '') : '', on = !!(C.key && GP.has(C.id, pl));
        const B = (a, ic, ttl, cls) => '<i data-a="' + a + '" class="' + (cls || '') + '" title="' + ttl + '">' + this.SV[ic] + '</i>';
        const html = (tree ? B('tree', 'tree', 'Wymagania (drzewo technologii)') : '') + (C.lvlSel ? B('prev', 'prev', 'Niższy poziom docelowy', C.off > 0 ? '' : 'off') + B('reset', 'reset', 'Wróć do następnego poziomu', C.off > 0 ? '' : 'off') + B('next', 'next', 'Wyższy poziom docelowy') : '') + (C.key ? B('list', 'list', on ? 'Już w Celach — kliknij, żeby dodać ponownie' : (C.units ? 'Dodaj do Celów (ile sztuk?)' : 'Dodaj do Celów (poziom docelowy ' + C.T + ')'), on ? 'on' : '') : '');
        if (!ab) { if (getComputedStyle(sp).position === 'static') sp.style.position = 'relative'; ab = document.createElement('div'); ab.className = 'ogc-act'; sp.appendChild(ab);
            ab.addEventListener('click', ev => { const i = ev.target.closest('i[data-a]'); if (!i || i.classList.contains('off')) return; ev.preventDefault(); ev.stopPropagation(); this.act(i.getAttribute('data-a')); }); }
        else if (ab.parentNode !== sp) sp.appendChild(ab);
        if (ab.dataset.h !== html) { ab.dataset.h = html; ab.innerHTML = html; }
    },
    act: function(a) {
        const C = this._cur; if (!C) return; const GP = App.GoalPlus;
        if (a === 'tree') { const b = document.querySelector('#technologydetails button.technology_tree'); if (b) b.click(); return; }
        if (a === 'prev') { this._sel.off = Math.max(0, this._sel.off - 1); this.render(); return; }
        if (a === 'next') { this._sel.off = Math.min(499, this._sel.off + 1); this.render(); return; }
        if (a === 'reset') { this._sel.off = 0; this.render(); return; }
        if (a === 'list' && C.key) { const cp = GP._cp(); if (!cp) return; const pl = cp.coords + (cp.moon ? 'm' : '');
            // [55.275] statki / obrona = jednostki: pytamy „ile sztuk?” (jak przy kafelku), zamiast dodawać poziom albo 1 szt.
            if (C.units) { try { const li = document.querySelector('li[data-technology="' + C.id + '"]') || document.querySelector('#technologydetails'); GP.popover(li, C.id, C.key, pl); } catch (e) { App.Logger.error('CostPanel.units', e); } return; } try { const ok = GP.add({ id: C.id, key: C.key, from: C.to - 1, to: C.T, units: C.units ? C.amt : 0, coords: pl }); if (ok !== false) GP._toast('➕ Dodano do Celów: ' + (C.units ? C.amt + ' szt.' : 'do poz. ' + C.T)); } catch (e) { App.Logger.error('CostPanel.list', e); } this.bar(); try { GP.decorateTiles(); } catch (_) { /* kafelki */ } }
    },
    cell: function(cls, v, bar, color, sign) { const f = (sign || '') + this._f(v), m = /^([^\dA-Za-z]?[\d,]+)([a-zA-Z]*)$/.exec(f); return '<div class="c ' + cls + '" title="' + this._x(v) + (cls === 'miss' ? ' — kliknij, by skopiować brakującą ilość' : '') + '"' + (cls === 'miss' ? ' data-copy="' + Math.ceil(Math.abs(v)) + '"' : '') + (color ? ' style="--c:' + color + '"' : '') + '>' + (m ? m[1] + (m[2] ? '<small>' + m[2] + '</small>' : '') : f) + (bar != null ? '<i style="width:' + Math.max(0, Math.min(100, bar)) + '%"></i>' : '') + '</div>'; },
    render: function() {
        try {
            const box = document.querySelector('#technologydetails .costs'); let el = document.getElementById('ogc-cp');
            const wr = document.getElementById('technologydetails_wrapper'), ov = false;   // [55.220] okno szczegółów w grze ma stałą wysokość z obcięciem (overflow:hidden) — panel w środku był niewidoczny; wtedy rysujemy go jako nakładkę pod oknem
            if (!this.on() || !box || document.querySelector('#technologydetails .ogl_costsWrapper, #technologydetails .ogl_actions')) { if (el) el.remove(); const ab = document.querySelector('#technologydetails .ogc-act'); if (ab) ab.remove(); return; }   // [55.235] gdy działa OGLight, zostaje jego panel i przyciski (bez dubli)
            const items = [], amt = this._amount(); box.querySelectorAll('ul li.resource').forEach(li => { const k = ['metal', 'crystal', 'deuterium'].find(x => li.classList.contains(x)); if (!k) return; const v = parseFloat(li.getAttribute('data-value')); if (isFinite(v)) items.push({ k: k, v: v * amt }); });
            if (!items.length) { if (el) el.remove(); return; }
            if (!document.getElementById('ogc-cp-css')) { const st = document.createElement('style'); st.id = 'ogc-cp-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            const have = this._have(), inf = this._info(), lvl = document.querySelector('#technologydetails .information .level'), to = lvl && (lvl.getAttribute('data-value') || lvl.getAttribute('value') || (lvl.textContent || '').replace(/\D/g, '')), from = to ? (+to - 1) : '';
            const cost0 = { metal: 0, crystal: 0, deuterium: 0 }; items.forEach(i => { cost0[i.k] += i.v; });
            // [55.235] wybór poziomu docelowego strzałkami (jak OGLight): kolumna 1 = koszt poziomu docelowego, kolumna 2 = suma od obecnego poziomu, kolumna 3 = stan po zakupie
            const GP = App.GoalPlus, tid = (document.getElementById('technologydetails') || {}).getAttribute ? document.getElementById('technologydetails').getAttribute('data-technology-id') : '', key = GP && tid ? GP._key(tid) : null, units = !!key && GP._isUnits(key), lvlSel = !!key && !units && amt === 1 && from !== '' && +to >= 1;
            if (!this._sel || this._sel.id !== tid || this._sel.to !== to) this._sel = { id: tid, to: to, off: 0 }; const off = lvlSel ? this._sel.off : 0;
            let c1 = cost0, cost = cost0, T = +to, scale = 1;
            if (amt > 1) { c1 = {}; this.RES.forEach(r => { c1[r[0]] = cost0[r[0]] / amt; }); }
            else if (lvlSel && off > 0) { try { T = +to + off; const B = GP.cost(key, +to - 1, +to), S = GP.cost(key, T - 1, T), C = GP.cost(key, +to - 1, T), q = { metal: 'm', crystal: 'c', deuterium: 'd' }; let ok = false; c1 = {}; cost = {}; this.RES.forEach(r => { const k = r[0], b0 = B[q[k]] || 0; if (b0 > 0) { ok = true; c1[k] = cost0[k] * (S[q[k]] || 0) / b0; cost[k] = cost0[k] * (C[q[k]] || 0) / b0; } else { c1[k] = 0; cost[k] = 0; } }); if (!ok) { c1 = cost = cost0; T = +to; } else scale = ((B.m || 0) + (B.c || 0)) > 0 ? ((S.m || 0) + (S.c || 0)) / ((B.m || 0) + (B.c || 0)) : 1; } catch (_) { c1 = cost = cost0; T = +to; } }
            const miss = {}; let hours = 0, noProd = false, small = []; this.RES.forEach(r => { const k = r[0]; miss[k] = Math.max(0, cost[k] - have[k]); if (miss[k] > 0) { const p = inf.prod[k]; if (p > 0) hours = Math.max(hours, miss[k] / p); else noProd = true; } if (inf.cap && cost[k] > inf.cap[k] && inf.cap[k] > 0) small.push(r[2]); });
            const sum = (o) => App.Utils.msu(o.metal, o.crystal, o.deuterium), msuMiss = sum(miss), msuCost = sum(cost);
            const SV = this.SV;
            const hd2 = amt > 1 ? ['×1', '×' + amt] : from !== '' ? [String(T), from + ' ' + SV.arrow + ' ' + T] : ['1', '1'];
            let h = '<div class="h"><span></span><span class="hc">' + hd2[0] + '</span><span class="hc">' + hd2[1] + '</span><span class="hc" title="Ile brakuje na tej planecie (✓ = wystarczy)">' + SV.globe + '</span></div>';
            this.RES.forEach(r => { const k = r[0]; if (!(cost[k] > 0)) return; const left = have[k] - cost[k]; h += '<div class="r"><div class="ic" title="' + r[2] + '"><span class="ri"><i class="resourceIcon ' + r[0] + '"></i></span></div>' + this.cell('have', c1[k]) + this.cell('need', cost[k]) + (left < 0 ? this.cell('miss', left, null, null, '−') : '<div class="c ok" title="Wystarczy (zostaje ' + this._x(left) + ')">' + SV.check + '</div>') + '</div>'; });
            h += '<div class="r msu"><div class="ic" title="Razem w MSU">MSU</div>' + this.cell('have', sum(c1)) + this.cell('need', msuCost) + '<div></div></div>';
            const gt = sel => { const e = document.querySelector('#technologydetails ' + sel + ' .value, #technologydetails ' + sel); return e ? String(e.textContent || '').replace(/\s+/g, ' ').replace(/^[^:]*:\s*/, '').trim() : ''; };
            const dv = document.querySelector('#technologydetails li.build_duration .value'), dtx = gt('li.build_duration'); let ds = dv ? parseFloat(dv.getAttribute('data-value')) : NaN;
            if (!isFinite(ds) && dtx) { const mu = { d: 86400, g: 3600, min: 60, sek: 1 }; let tot = 0, hit = false; dtx.replace(/\([^)]*\)/g, '').replace(/(\d+)\s*(d|g|min|sek)/g, (_, n, u) => { tot += +n * mu[u]; hit = true; return ''; }); if (hit) ds = tot; }   // [55.243] gdy gra nie daje data-value czasu, czytamy go z tekstu (np. „4g 50sek.”) — wcześniej przy wyższym poziomie docelowym czas zostawał z poziomu bieżącego
            const dsuf = (/\([^)]*\)\s*$/.exec(dtx) || [''])[0];
            const dur = off > 0 && isFinite(ds) ? (this._dd(ds * scale) + (dsuf ? ' ' + dsuf : '')) : dtx, en = off > 0 ? '' : gt('li.additional_energy_consumption'), until = msuMiss > 0 ? (hours > 0 && !noProd ? this._d(hours) : 'nie wiadomo') : 'teraz';
            h += '<div class="f">' + (dur ? '<span title="Czas budowy' + (off > 0 ? ' poziomu ' + T : '') + '">' + SV.time + dur + '</span>' : '') + (en ? '<span class="' + (/^[-−]/.test(en) ? 'm' : 'g') + '" title="Zmiana zapotrzebowania na energię">' + SV.bolt + en + '</span>' : '') + '<span class="' + (msuMiss > 0 ? '' : 'g') + '" title="' + (msuMiss > 0 ? 'Brakuje ' + this._f(msuMiss) + ' MSU — czas uzbierania z produkcji tej planety' : 'Surowców wystarczy') + '">' + SV.clock + until + '</span>' + (small.length ? '<span class="w">⚠ magazyn za mały: ' + small.join(', ') + '</span>' : '') + '</div>';
            this._cur = { id: tid, key: key, to: +to, T: T, off: off, amt: amt, units: units, lvlSel: lvlSel };
            if (!el) { el = document.createElement('div'); el.id = 'ogc-cp'; el.addEventListener('click', ev => { const c = ev.target.closest && ev.target.closest('.c.miss[data-copy]'); if (c) { ev.preventDefault(); ev.stopPropagation(); this.copy(c.getAttribute('data-copy')); } }); }   // [55.242] klik w brak = kopiuje brakującą ilość do schowka
            { const host = box.parentElement || box; if (el.parentNode !== host || el.nextElementSibling !== box) host.insertBefore(el, box); }   // [55.233] w oryginalnej karcie, w miejscu kosztów gry (jak OGLight): reszta listy gry (czas, energia, wymagania) jest ukryta, bo panel ma to samo
            if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
            this.fit(el); this.bar();
        } catch (e) { App.Logger.error('CostPanel.render', e); }
    },
    // [55.237] panel ma 262 px, ale tam, gdzie obok stoi przycisk budowy / pole liczby statków / „Wystartuj z AM” (formy życia, Orion, stocznia), zwęża się do wolnego miejsca (min. 200 px), żeby niczego nie zasłaniać
    fit: function(el) {
        try { el.style.width = ''; const er = el.getBoundingClientRect(); if (!(er.width > 0)) return; let lim = Infinity;
            document.querySelectorAll('#technologydetails .build-it_wrap, #technologydetails .build_amount, #technologydetails .shipyardSelection, #technologydetails button.downgrade').forEach(o => { const r = o.getBoundingClientRect(); if (r.width > 0 && r.left > er.left + 40 && r.left < er.right + 4 && r.top < er.bottom && r.bottom > er.top) lim = Math.min(lim, r.left); });
            if (lim < Infinity) el.style.width = Math.max(200, Math.min(262, Math.floor(lim - er.left - 6))) + 'px';
        } catch (_) { /* zostaje 262 px */ }
    },
    copy: function(n) {
        const ok = () => { try { App.GoalPlus._toast('📋 Skopiowano brakującą ilość: ' + n); } catch (_) { /* brak toasta */ } };
        const fb = () => { try { const t = document.createElement('textarea'); t.value = n; t.style.cssText = 'position:fixed;left:-999px;top:0'; document.body.appendChild(t); t.select(); const r = document.execCommand('copy'); t.remove(); if (r) ok(); } catch (_) { /* brak schowka */ } };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(n).then(ok, fb); else fb(); } catch (_) { fb(); }
    },
    kick: function() { if (this._t) return; this._t = setTimeout(() => { this._t = 0; this.render(); }, 60); },
    setup: function() {
        try {
            if (!this.on()) return; this.kick();
            const mo = new MutationObserver(ms => { if (ms.every(m => m.target && m.target.closest && m.target.closest('#ogc-cp, .ogc-act'))) return; if (this._busy) return; this._busy = true; try { this.render(); } finally { this._busy = false; } });   // [55.241] render od razu w mikrozadaniu (przed malowaniem) — gra odświeżając kartę kasuje panel, a 60 ms opóźnienia dawało mrugnięcie oryginalnych kosztów
            const w = document.getElementById('technologydetails_wrapper') || document.getElementById('content') || document.body; mo.observe(w, { childList: true, subtree: true });
            document.addEventListener('input', ev => { if (ev.target && ev.target.id === 'build_amount') this.kick(); }, true);
            setInterval(() => { if (document.getElementById('ogc-cp') || document.querySelector('#technologydetails .costs')) this.render(); }, 5000);   // stan surowców rośnie w czasie
        } catch (e) { App.Logger.error('CostPanel.setup', e); }
    }
};
