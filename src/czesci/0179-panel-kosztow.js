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
        const R = App.Storage.get('ogc_planet_resources', {}) || {}, r = R[this._planet()] || {}, out = { prod: { metal: +r.prodM || 0, crystal: +r.prodC || 0, deuterium: +r.prodD || 0 }, cap: null };
        if (r.cap && (+r.cap.m > 0 || +r.cap.c > 0 || +r.cap.d > 0)) out.cap = { metal: +r.cap.m || 0, crystal: +r.cap.c || 0, deuterium: +r.cap.d || 0 };
        return out;
    },
    _amount: function() { const i = document.querySelector('#technologydetails #build_amount, #technologydetails input[name="amount"], #build_amount'); const v = i ? parseInt(String(i.value).replace(/\D/g, ''), 10) : 0; return v > 0 ? v : 1; },
    css: '#technologydetails .ogl_costsWrapper{display:none!important}#technologydetails .information:has(#ogc-cp) .costs,#technologydetails .information:has(#ogc-cp) ul.narrow{display:none!important}'
        + '#ogc-cp{box-sizing:border-box;width:262px;max-width:100%;margin:2px 0 0;padding:4px 5px;border-radius:6px;background:linear-gradient(#0f1826,#0a111c);border:1px solid #1d3552;color:#dce9f6;font:11px Arial,sans-serif}'
        + '#ogc-cp.ov{position:absolute;box-sizing:border-box;margin:0;z-index:1000;box-shadow:0 5px 14px rgba(0,0,0,.55)}'
        + '#ogc-cp .h,#ogc-cp .r{display:grid;grid-template-columns:30px repeat(3,minmax(0,1fr));gap:2px;align-items:center}'
        + '#ogc-cp .h{margin-bottom:3px}#ogc-cp .hc{height:15px;border-radius:4px;background:#222c3a;color:#9aa7b6;display:flex;align-items:center;justify-content:center;gap:3px;font:700 11px Arial,sans-serif;white-space:nowrap}#ogc-cp .hc svg{width:13px;height:13px}'
        + '#ogc-cp .r{margin-top:2px}'
        + '#ogc-cp .ic{height:18px;display:flex;align-items:center;justify-content:center;font:700 11px Arial,sans-serif;color:#e6f1fb}#ogc-cp .ic .ri{display:inline-block;zoom:.55;flex:none}#ogc-cp .ic .ri i{display:block}'
        + '#ogc-cp .c{height:18px;border-radius:4px;background:#161f2c;display:flex;align-items:center;justify-content:center;font:600 12px Arial,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}'
        + '#ogc-cp .c small{font-size:9px;margin-left:1px;opacity:.8}#ogc-cp .c.need{color:#f2b84a}#ogc-cp .c.have{color:#a9c6e8}#ogc-cp .c.miss{color:#ff6b7a}#ogc-cp .c.ok{color:#63e0a1}'
        + '#ogc-cp .f{display:flex;flex-wrap:wrap;gap:3px;margin-top:4px}#ogc-cp .f span{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 8px;border-radius:4px;background:#161f2c;color:#cfdbe8;font:600 11px Arial,sans-serif;white-space:nowrap}#ogc-cp .f svg{width:13px;height:13px;flex:none;color:#9aa7b6}#ogc-cp .f .w{color:#ff9f5a}#ogc-cp .f .m{color:#ff6b7a}#ogc-cp .f .g{color:#63e0a1}',

    cell: function(cls, v, bar, color, sign) { const f = (sign || '') + this._f(v), m = /^([^\dA-Za-z]?[\d,]+)([a-zA-Z]*)$/.exec(f); return '<div class="c ' + cls + '" title="' + this._x(v) + '"' + (color ? ' style="--c:' + color + '"' : '') + '>' + (m ? m[1] + (m[2] ? '<small>' + m[2] + '</small>' : '') : f) + (bar != null ? '<i style="width:' + Math.max(0, Math.min(100, bar)) + '%"></i>' : '') + '</div>'; },
    render: function() {
        try {
            const box = document.querySelector('#technologydetails .costs'); let el = document.getElementById('ogc-cp');
            const wr = document.getElementById('technologydetails_wrapper'), ov = false;   // [55.220] okno szczegółów w grze ma stałą wysokość z obcięciem (overflow:hidden) — panel w środku był niewidoczny; wtedy rysujemy go jako nakładkę pod oknem
            if (!this.on() || !box || (ov && !(wr.getBoundingClientRect().height > 0))) { if (el) el.remove(); return; }
            const items = [], amt = this._amount(); box.querySelectorAll('ul li.resource').forEach(li => { const k = ['metal', 'crystal', 'deuterium'].find(x => li.classList.contains(x)); if (!k) return; const v = parseFloat(li.getAttribute('data-value')); if (isFinite(v)) items.push({ k: k, v: v * amt }); });
            if (!items.length) { if (el) el.remove(); return; }
            if (!document.getElementById('ogc-cp-css')) { const st = document.createElement('style'); st.id = 'ogc-cp-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            const have = this._have(), inf = this._info(), lvl = document.querySelector('#technologydetails .information .level'), to = lvl && (lvl.getAttribute('data-value') || lvl.getAttribute('value') || (lvl.textContent || '').replace(/\D/g, '')), from = to ? (+to - 1) : '';
            const cost = { metal: 0, crystal: 0, deuterium: 0 }; items.forEach(i => { cost[i.k] += i.v; });
            const miss = {}; let hours = 0, noProd = false, small = []; this.RES.forEach(r => { const k = r[0]; miss[k] = Math.max(0, cost[k] - have[k]); if (miss[k] > 0) { const p = inf.prod[k]; if (p > 0) hours = Math.max(hours, miss[k] / p); else noProd = true; } if (inf.cap && cost[k] > inf.cap[k] && inf.cap[k] > 0) small.push(r[2]); });
            const sum = (o) => App.Utils.msu(o.metal, o.crystal, o.deuterium), msuMiss = sum(miss), msuCost = sum(cost);
            const SV = { arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>', globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>', time: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></svg>', bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>', clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>' };
            const hd2 = amt > 1 ? ['×1', '×' + amt] : from !== '' ? [String(to), from + ' ' + SV.arrow + ' ' + to] : ['1', '1'], unit = {}; this.RES.forEach(r => { unit[r[0]] = cost[r[0]] / amt; });
            const c1 = amt > 1 ? unit : cost;
            let h = '<div class="h"><span></span><span class="hc">' + hd2[0] + '</span><span class="hc">' + hd2[1] + '</span><span class="hc" title="Po zakupie na tej planecie">' + SV.globe + '</span></div>';
            this.RES.forEach(r => { const k = r[0]; if (!(cost[k] > 0)) return; const left = have[k] - cost[k]; h += '<div class="r"><div class="ic" title="' + r[2] + '"><span class="ri"><i class="resourceIcon ' + r[0] + '"></i></span></div>' + this.cell('have', c1[k]) + this.cell('need', cost[k]) + this.cell(left < 0 ? 'miss' : 'ok', left, null, null, left < 0 ? '−' : '+') + '</div>'; });
            const u1 = sum(c1);
            h += '<div class="r msu"><div class="ic" title="Razem w MSU">MSU</div>' + this.cell('have', u1) + this.cell('need', msuCost) + '<div></div></div>';
            const gt = sel => { const e = document.querySelector('#technologydetails ' + sel + ' .value, #technologydetails ' + sel); return e ? String(e.textContent || '').replace(/\s+/g, ' ').replace(/^[^:]*:\s*/, '').trim() : ''; };
            const dur = gt('li.build_duration'), en = gt('li.additional_energy_consumption'), until = msuMiss > 0 ? (hours > 0 && !noProd ? this._d(hours) : 'nie wiadomo') : 'teraz';
            h += '<div class="f">' + (dur ? '<span title="Czas budowy">' + SV.time + dur + '</span>' : '') + (en ? '<span class="' + (/^[-−]/.test(en) ? 'm' : 'g') + '" title="Zmiana zapotrzebowania na energię">' + SV.bolt + en + '</span>' : '') + '<span class="' + (msuMiss > 0 ? '' : 'g') + '" title="' + (msuMiss > 0 ? 'Brakuje ' + this._f(msuMiss) + ' MSU — czas uzbierania z produkcji tej planety' : 'Surowców wystarczy') + '">' + SV.clock + until + '</span>' + (small.length ? '<span class="w">⚠ magazyn za mały: ' + small.join(', ') + '</span>' : '') + '</div>';
            if (!el) { el = document.createElement('div'); el.id = 'ogc-cp'; }
            { const host = box.parentElement || box; if (el.parentNode !== host || el.nextElementSibling !== box) host.insertBefore(el, box); }   // [55.233] w oryginalnej karcie, w miejscu kosztów gry (jak OGLight): reszta listy gry (czas, energia, wymagania) jest ukryta, bo panel ma to samo
            if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
        } catch (e) { App.Logger.error('CostPanel.render', e); }
    },
    kick: function() { if (this._t) return; this._t = setTimeout(() => { this._t = 0; this.render(); }, 60); },
    setup: function() {
        try {
            if (!this.on()) return; this.kick();
            const mo = new MutationObserver(ms => { if (ms.every(m => m.target && m.target.closest && m.target.closest('#ogc-cp'))) return; this.kick(); });
            const w = document.getElementById('technologydetails_wrapper') || document.getElementById('content') || document.body; mo.observe(w, { childList: true, subtree: true });
            document.addEventListener('input', ev => { if (ev.target && ev.target.id === 'build_amount') this.kick(); }, true);
            setInterval(() => { if (document.getElementById('ogc-cp') || document.querySelector('#technologydetails .costs')) this.render(); }, 5000);   // stan surowców rośnie w czasie
        } catch (e) { App.Logger.error('CostPanel.setup', e); }
    }
};
