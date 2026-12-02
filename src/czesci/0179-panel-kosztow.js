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
    css: '#technologydetails .ogl_costsWrapper{display:none!important}'
        + '#ogc-cp{margin:6px 0 0;padding:5px 6px 6px;border-radius:6px;background:linear-gradient(#0f1826,#0a111c);border:1px solid #1d3552;color:#dce9f6;font:10px Arial,sans-serif}'
        + '#ogc-cp.ov{position:absolute;box-sizing:border-box;margin:0;z-index:1000;box-shadow:0 5px 14px rgba(0,0,0,.55)}'
        + '#ogc-cp .h,#ogc-cp .r{display:grid;grid-template-columns:26px repeat(3,minmax(0,1fr));gap:3px;align-items:center}'
        + '#ogc-cp .h{margin-bottom:2px;color:#7f93aa;text-align:center;font-size:9px;line-height:11px}#ogc-cp .h b{font-weight:600;white-space:nowrap}'
        + '#ogc-cp .r{margin-top:2px}'
        + '#ogc-cp .ic{height:17px;display:flex;align-items:center;justify-content:center;font:700 9px Arial,sans-serif;color:#e6f1fb}#ogc-cp .ic .ri{display:inline-block;zoom:.5;flex:none}#ogc-cp .ic .ri i{display:block}'
        + '#ogc-cp .c{height:17px;border-radius:4px;background:#0a1220;border:1px solid #17304a;display:flex;align-items:center;justify-content:center;font:600 11px Arial,sans-serif;font-variant-numeric:tabular-nums;position:relative;overflow:hidden;white-space:nowrap}'
        + '#ogc-cp .c small{font-size:8px;margin-left:1px;opacity:.75}#ogc-cp .c.need{color:#f2b84a}#ogc-cp .c.have{color:#a9c6e8}#ogc-cp .c.miss{color:#ff6b7a;border-color:#5a2a33}#ogc-cp .c.ok{color:#63e0a1}'
        + '#ogc-cp .c i{position:absolute;left:0;bottom:0;height:2px;background:var(--c);opacity:.8}'
        + '#ogc-cp .f{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}#ogc-cp .f span{display:inline-flex;align-items:center;height:17px;padding:0 6px;border-radius:4px;background:#0a1220;border:1px solid #17304a;color:#9fb4c9;font-size:10px;white-space:nowrap}#ogc-cp .f b{color:#e6f1fb;font-weight:600;margin-left:3px}#ogc-cp .f .w{color:#ff9f5a;border-color:#5a3a22}#ogc-cp .f .g{color:#63e0a1}#ogc-cp .f .m{color:#ff6b7a;border-color:#5a2a33}',
    cell: function(cls, v, bar, color, sign) { const f = (sign || '') + this._f(v), m = /^([^\dA-Za-z]?[\d,]+)([a-zA-Z]*)$/.exec(f); return '<div class="c ' + cls + '" title="' + this._x(v) + '"' + (color ? ' style="--c:' + color + '"' : '') + '>' + (m ? m[1] + (m[2] ? '<small>' + m[2] + '</small>' : '') : f) + (bar != null ? '<i style="width:' + Math.max(0, Math.min(100, bar)) + '%"></i>' : '') + '</div>'; },
    render: function() {
        try {
            const box = document.querySelector('#technologydetails .costs'); let el = document.getElementById('ogc-cp');
            const wr = document.getElementById('technologydetails_wrapper'), ov = !!(wr && getComputedStyle(wr).overflow === 'hidden');   // [55.220] okno szczegółów w grze ma stałą wysokość z obcięciem (overflow:hidden) — panel w środku był niewidoczny; wtedy rysujemy go jako nakładkę pod oknem
            if (!this.on() || !box || (ov && !(wr.getBoundingClientRect().height > 0))) { if (el) el.remove(); return; }
            const items = [], amt = this._amount(); box.querySelectorAll('ul li.resource').forEach(li => { const k = ['metal', 'crystal', 'deuterium'].find(x => li.classList.contains(x)); if (!k) return; const v = parseFloat(li.getAttribute('data-value')); if (isFinite(v)) items.push({ k: k, v: v * amt }); });
            if (!items.length) { if (el) el.remove(); return; }
            if (!document.getElementById('ogc-cp-css')) { const st = document.createElement('style'); st.id = 'ogc-cp-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            const have = this._have(), inf = this._info(), lvl = document.querySelector('#technologydetails .information .level'), to = lvl && (lvl.getAttribute('data-value') || lvl.getAttribute('value') || (lvl.textContent || '').replace(/\D/g, '')), from = to ? (+to - 1) : '';
            const cost = { metal: 0, crystal: 0, deuterium: 0 }; items.forEach(i => { cost[i.k] += i.v; });
            const miss = {}; let hours = 0, noProd = false, small = []; this.RES.forEach(r => { const k = r[0]; miss[k] = Math.max(0, cost[k] - have[k]); if (miss[k] > 0) { const p = inf.prod[k]; if (p > 0) hours = Math.max(hours, miss[k] / p); else noProd = true; } if (inf.cap && cost[k] > inf.cap[k] && inf.cap[k] > 0) small.push(r[2]); });
            const sum = (o) => App.Utils.msu(o.metal, o.crystal, o.deuterium), msuMiss = sum(miss), msuCost = sum(cost);
            let h = '<div class="h"><span></span><b>' + (from !== '' ? 'Koszt ' + from + ' → ' + to : 'Koszt' + (amt > 1 ? ' × ' + amt : '')) + '</b><b>Masz</b><b>Po zakupie</b></div>';
            this.RES.forEach(r => { const k = r[0]; if (!(cost[k] > 0)) return; const left = have[k] - cost[k]; h += '<div class="r"><div class="ic" style="--c:' + r[3] + '" title="' + r[2] + '">' + r[1] + '</div>' + this.cell('need', cost[k]) + this.cell('have', have[k], Math.min(100, have[k] / cost[k] * 100), r[3]) + this.cell(left < 0 ? 'miss' : 'ok', left, null, null, left < 0 ? '−' : '+') + '</div>'; });
            h += '<div class="r msu"><div class="ic" title="Razem w MSU">MSU</div>' + this.cell('need', msuCost) + this.cell('have', sum(have)) + this.cell(msuMiss > 0 ? 'miss' : 'ok', msuMiss > 0 ? msuMiss : sum(have) - msuCost, null, null, msuMiss > 0 ? '−' : '+') + '</div>';
            h += '<div class="f">' + (msuMiss > 0 ? '<span class="m">Brakuje<b>' + this._f(msuMiss) + ' MSU</b></span>' + (hours > 0 && !noProd ? '<span>z produkcji<b>' + this._d(hours) + '</b></span>' : noProd ? '<span class="w">brak produkcji brakującego surowca</span>' : '') : '<span class="g">Wystarczy surowców ✔</span>') + (small.length ? '<span class="w">⚠ magazyn za mały: ' + small.join(', ') + '</span>' : '') + '</div>';
            if (!el) { el = document.createElement('div'); el.id = 'ogc-cp'; }
            if (ov) { const host = wr.parentElement; if (el.parentNode !== host) host.appendChild(el); el.classList.add('ov'); el.style.left = wr.offsetLeft + 'px'; el.style.top = (wr.offsetTop + wr.offsetHeight + 4) + 'px'; el.style.width = wr.offsetWidth + 'px'; }
            else { el.classList.remove('ov'); el.style.left = el.style.top = el.style.width = ''; if (el.parentNode !== box) box.appendChild(el); }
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
