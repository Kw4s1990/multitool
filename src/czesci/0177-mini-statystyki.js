// ============================================================
// [55.192] MINI-STATYSTYKI W LEWYM MENU (dzisiejsze ekspedycje) — w tym samym miejscu i rozmiarze co „miniStats” z OGLight
//   (pod przyciskami menu, w #links, więc przewija się razem ze stroną); wygląd jak panel planet. Gdy jest OGLight, jego kafelek chowamy.
//   Dane: wyniki ekspedycji z dzisiejszej doby (App.Features.Passive.expeStats). Wyłącznik: localStorage ogc_mini_on = '0'.
// ============================================================
App.MiniStats = {
    KEY: 'ogc_mini_on',
    on: function() { return App.Storage.getRaw(this.KEY, '1') !== '0'; },
    IC: {
        m: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 16l3-8 5-3 6 4 2 7-5 4H8z"/><path d="M7 8l5 4 6-4M12 12v9"/></svg>',
        c: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l6 6-6 12L6 9z"/><path d="M6 9h12M12 3v18"/></svg>',
        d: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8 9.5a5 5 0 0 1 5-2.2"/></svg>',
        a: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8 12c2-3 6-3 8 0M8 14c2 2 6 2 8 0"/></svg>',
        s: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/></svg>',   // artefakty
        r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 5v8l-8 5-8-5V8z"/><path d="M12 3v18M4 8l8 5 8-5"/></svg>'
    },
    _f: function(v) { v = Math.max(0, +v || 0); const u = v >= 1e9 ? ['G', 1e9] : v >= 1e6 ? ['M', 1e6] : v >= 1e3 ? ['k', 1e3] : ['', 1]; return (u[1] === 1 ? String(Math.round(v)) : (v / u[1]).toFixed(1)) + (u[0] ? '<small>' + u[0] + '</small>' : ''); },
    data: function() {
        const P = App.Features && App.Features.Passive; if (!P || !P.expeStats) return null;
        const d0 = new Date(); d0.setHours(0, 0, 0, 0); const s = P.expeStats(null, Math.floor(d0.getTime() / 1000)), rate = P.expeShipRate ? P.expeShipRate() : 1, fl = (s.fleetMSU || 0) * rate;
        return { n: s.n, m: s.m, c: s.c, d: s.d, dm: s.dm, art: s.art || 0, fl: fl, msu: (s.resMSU || 0) + fl };
    },
    html: function() {
        const D = this.data(), z = { n: 0, m: 0, c: 0, d: 0, dm: 0, art: 0, fl: 0, msu: 0 }, x = D || z, I = this.IC;
        const t = (k, cls, v, tip, txt) => '<div class="t ' + cls + '" title="' + tip + '"><i>' + (k ? I[k] : '') + '</i><b>' + (txt || this._f(v)) + '</b></div>';
        return '<h3>' + new Date().toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) + '</h3><div class="g">'
            + t('m', 'm', x.m, 'Metal z ekspedycji dziś') + t('c', 'c', x.c, 'Kryształ z ekspedycji dziś') + t('d', 'd', x.d, 'Deuter z ekspedycji dziś')
            + t('a', 'a', x.dm, 'Antymateria z ekspedycji dziś') + t('r', 's', x.art, 'Artefakty z ekspedycji dziś (raporty formy życia)') + t('', 'u', x.msu, 'Razem dziś w MSU (surowce + znalezione statki), ' + x.n + ' ekspedycji', '<em>MSU</em>' + this._f(x.msu)) + '</div>';
    },
    css: '#ogc-mini{cursor:pointer;box-sizing:border-box;width:164px;margin:10px 0 0 4px;padding:2px;border-radius:8px;background:linear-gradient(#141c28,#0d131c);border:1px solid #223247;color:#dce9f6;font-family:Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35)}'
        + '#ogc-mini:hover{border-color:#3fd8ea}#ogc-mini h3{margin:0;padding:6px 5px 5px;font:700 11px Arial,sans-serif;text-align:center;color:#7fa6cf;letter-spacing:.2px}'
        + '#ogc-mini .g{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:2px}'
        + '#ogc-mini .t{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;height:40px;border-radius:6px;background:#0a1220;border:1px solid #1d3552;min-width:0}'
        + '#ogc-mini .t i{display:block;width:16px;height:16px;color:var(--c)}#ogc-mini .t i svg{width:16px;height:16px;display:block}'
        + '#ogc-mini .t b{font:600 11px Arial,sans-serif;color:var(--c);line-height:12px;white-space:nowrap}#ogc-mini .t b small{font-size:9px;margin-left:1px;opacity:.8}'
        + '#ogc-mini .m{--c:#a9b4c2}#ogc-mini .c{--c:#6fa8ff}#ogc-mini .d{--c:#4fd18f}#ogc-mini .a{--c:#b08cff}#ogc-mini .s{--c:#f2b84a}#ogc-mini .u{--c:#e6f1fb;justify-content:center}#ogc-mini .u b{display:block;text-align:center}#ogc-mini .u em{display:block;font:700 10px Arial,sans-serif;line-height:11px;font-style:normal;color:#dce9f6}'
        + '.ogl_miniStats{display:none!important}',
    render: function() {
        try {
            const host = document.getElementById('links'); let el = document.getElementById('ogc-mini');
            if (!host || !this.on()) { if (el) el.remove(); const st0 = document.getElementById('ogc-mini-css'); if (st0) st0.remove(); return; }
            if (!document.getElementById('ogc-mini-css')) { const st = document.createElement('style'); st.id = 'ogc-mini-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            if (!el) { el = document.createElement('div'); el.id = 'ogc-mini'; el.title = 'Klik: wyniki ekspedycji'; el.addEventListener('click', () => { try { if (App.Keys) App.Keys.expeTab('overview'); } catch (er) { App.Logger.error('MiniStats.click', er); } }); }   // [55.198] klik w kafelek = okno z wynikami ekspedycji
            const og = host.querySelector('.ogl_miniStats'), h = this.html();
            if (og) { if (og.previousElementSibling !== el) og.parentNode.insertBefore(el, og); } else if (el.parentNode !== host || host.lastElementChild !== el) host.appendChild(el);
            if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
            try {   // [55.201] kafelek przyklejony do menu: odstęp od ostatniego przycisku menu max 4 px (wcześniej ~39 px przez dekorację na dole menu)
                let low = 0; el.style.marginTop = ''; host.querySelectorAll('li').forEach(n => { if (n.closest('#ogc-mini') || n.closest('.ogl_miniStats')) return; const r = n.getBoundingClientRect(); if (r.height > 0 && r.bottom > low) low = r.bottom; });   // najniższy przycisk menu (także OGame Tracker, spoza #menuTable)
                if (low) { const gap = el.getBoundingClientRect().top - low, mt = parseFloat(getComputedStyle(el).marginTop) || 0; if (gap < 120) el.style.marginTop = Math.round(mt - (gap - 4)) + 'px'; }
            } catch (_) { /* zostaje domyślny odstęp */ }
            { const ref = host.querySelector('#toolLinksWrapper, #menuTable'), w = ref ? Math.round(ref.getBoundingClientRect().width) : 0; if (w >= 120) { el.style.width = w + 'px'; el.style.marginLeft = '0'; } else { el.style.width = ''; el.style.marginLeft = ''; } }   // [55.199] równo z przyciskami menu nad kafelkiem (wcześniej stałe 164 px z odsunięciem)
        } catch (e) { App.Logger.error('MiniStats.render', e); }
    },
    setup: function() {
        try {
            this.render(); setInterval(() => this.render(), 30000);
            const host = document.getElementById('links'); if (!host) return; let pend = false;
            new MutationObserver(() => { if (pend) return; pend = true; setTimeout(() => { pend = false; this.render(); }, 150); }).observe(host, { childList: true });   // OGLight dorysowuje swój kafelek później
        } catch (e) { App.Logger.error('MiniStats.setup', e); }
    }
};
