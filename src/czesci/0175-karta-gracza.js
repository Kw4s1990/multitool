// ============================================================
// [55.180] KARTA GRACZA W GALAKTYCE (jak w OGLight): najedź na nick → nazwa i miejsce, kolor gracza, punkty z rankingu, lista planet z kolorami tagów i odnośnikami.
//   Dane: publiczne API gry (players.xml, universe.xml, highscore.xml) — pobierane raz na godzinę i trzymane w IndexedDB (universe.xml ma kilka MB).
//   Zapis u nas: ogc_gal_pcol = { nick: { c, t } } (kolor gracza), ogc_gal_notes = { nick: tekst } — oba w synchronizacji.
// ============================================================
App.GalCard = {
    DB: 'ogc_api', TTL: 3600000, PC_KEY: 'ogc_gal_pcol', NOTE_KEY: 'ogc_gal_notes', _p: null, _hide: 0, _show: 0, _cur: '',
    HS: [['tot', 0, 'crown', 'Razem', '#f2b84a'], ['eco', 1, 'dia', 'Ekonomia', '#4fc3f7'], ['res', 2, 'flask', 'Badania', '#5fd08a'], ['lf', 8, 'dna', 'Formy życia', '#e072c8'], ['mil', 3, 'rocket', 'Wojsko', '#ff6b6b']],   // [55.184] 5. = kolor kategorii
    ICO: {
        crown: '<path d="M3 18h18M4 8l4 4 4-7 4 7 4-4-2 10H6z"/>', dia: '<path d="M6 4h12l4 6-10 11L2 10z"/><path d="M2 10h20"/>', flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
        dna: '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12"/><path d="M8 8h8M8 16h8"/>', rocket: '<path d="M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9z"/><circle cx="12" cy="10" r="1.6"/><path d="M9 15l-3 4 4-1M15 15l3 4-4-1"/>',
        clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>', edit: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>', user: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 7-6s7 2 7 6M19 6v6M16 9h6"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', stat: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>', go: '<path d="M4 12h15M13 6l6 6-6 6"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>', moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>', home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>'
    },
    _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    _svg: function(n) { return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (this.ICO[n] || '') + '</svg>'; },
    // ── dane z API (cache w IndexedDB) ──
    _idb: function() { return new Promise((res, rej) => { const r = indexedDB.open(this.DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    _get: async function(k) { try { const db = await this._idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (_) { return null; } },
    _set: async function(k, v) { try { const db = await this._idb(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => res(); }); } catch (_) { /* brak IndexedDB */ } },
    data: function() { return this._p || (this._p = this._load()); },
    _load: async function() { const c = await this._get('d'); if (c && Date.now() - c.t < this.TTL && c.v === 3) return c; const f = await this._fetch(); if (f) { await this._set('d', f); return f; } this._p = null; return c; },
    _fetch: async function() {
        try {
            const X = async u => new DOMParser().parseFromString(await (await fetch(location.origin + u, { credentials: 'omit' })).text(), 'text/xml'), d = { v: 3, t: Date.now(), names: {}, st: {}, al: {}, at: {}, planets: {}, hs: {}, hts: 0 };
            const [pl, uni, ali] = await Promise.all([X('/api/players.xml'), X('/api/universe.xml'), X('/api/alliances.xml').catch(() => null)]);   // [55.244] sojusze: tag przy graczu (alliances.xml)
            if (ali) ali.querySelectorAll('alliance').forEach(a => { const t = a.getAttribute('tag'); if (t) d.at[a.getAttribute('id')] = t; });
            pl.querySelectorAll('player').forEach(p => { d.names[p.getAttribute('id')] = p.getAttribute('name'); const st = p.getAttribute('status'); if (st) d.st[p.getAttribute('id')] = st; const al = p.getAttribute('alliance'); if (al) d.al[p.getAttribute('id')] = al; });
            uni.querySelectorAll('planet').forEach(p => { const o = p.getAttribute('player'), m = /^(\d+):(\d+):(\d+)$/.exec(p.getAttribute('coords') || ''); if (o && m) (d.planets[o] = d.planets[o] || []).push([+m[1], +m[2], +m[3], p.querySelector('moon') ? 1 : 0, +p.getAttribute('id') || 0]); });
            for (const h of this.HS) { const x = await X('/api/highscore.xml?category=1&type=' + h[1]); d.hs[h[0]] = {}; x.querySelectorAll('player').forEach(p => { d.hs[h[0]][p.getAttribute('id')] = [+p.getAttribute('score') || 0, +p.getAttribute('position') || 0]; }); if (!d.hts) d.hts = +(x.documentElement.getAttribute('timestamp') || 0); }
            return Object.keys(d.names).length ? d : null;
        } catch (_) { return null; }
    },
    // ── karta ──
    css: '#ogc-card{position:fixed;z-index:2147482500;width:380px;max-height:calc(100vh - 16px);background:linear-gradient(#10161f,#0b1018);border:1px solid #2a3c4f;border-radius:12px;padding:12px 14px;color:#cfe0f0;font:12px Arial,sans-serif;box-shadow:0 8px 40px rgba(0,0,0,.75);display:flex;flex-direction:column;gap:10px}'
        + '#ogc-card h4{margin:0;align-self:center;padding:5px 18px;border-radius:16px;background:#141c27;border:1px solid #1f2d3b;font-size:15px;font-weight:400;color:#3fd8ea}#ogc-card h4 small{color:#7f93aa;font-size:12px}'
        + '#ogc-card .pc{display:flex;justify-content:center;gap:7px}#ogc-card .pc i{display:block;width:16px;height:16px;border-radius:50%;cursor:pointer;border:2px solid transparent;background:repeating-linear-gradient(135deg,var(--c) 0 3px,color-mix(in srgb,var(--c) 70%,#000) 3px 6px)}#ogc-card .pc i:hover,#ogc-card .pc i.on{border-color:#fff}'
        + '#ogc-card .cols{display:flex;gap:12px;min-height:0}#ogc-card .lf{width:150px;flex:none;display:flex;flex-direction:column;gap:5px}#ogc-card .ib{display:flex;gap:4px}#ogc-card .ib a,#ogc-card .ib b{flex:1;display:flex;align-items:center;justify-content:center;height:28px;border-radius:4px;background:#1a2330;color:#8fb4d8;cursor:pointer;border:1px solid #243246;text-decoration:none}#ogc-card .ib a:hover,#ogc-card .ib b:hover{color:#3fd8ea;border-color:#3fd8ea}'
        + '#ogc-card .sr{display:flex;align-items:center;gap:6px;height:26px;box-sizing:border-box;padding:0 8px 0 6px;border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--k,#8fb4d8) 16%,#141c27),#141c27);border-left:3px solid var(--k,#243246);color:var(--k,#8fb4d8)}#ogc-card .sr svg{flex:none}#ogc-card .sr b{flex:1;text-align:center;font-weight:400;color:var(--k,#8fb4d8);font-variant-numeric:tabular-nums}#ogc-card .sr.z{--k:#6f8399}'
        + '#ogc-card textarea{box-sizing:border-box;width:100%;height:70px;resize:none;background:#0c1118;border:1px solid #243246;color:#e6f1fb;font:12px Arial,sans-serif;padding:5px;outline:none}'
        + '#ogc-card .rt{flex:1;min-width:0;overflow-y:auto;max-height:300px;display:flex;flex-direction:column;gap:3px;padding-right:2px}#ogc-card .pr{display:flex;align-items:center;gap:5px;padding:2px 4px 2px 6px;background:linear-gradient(90deg,#1a2330,#121a24);border-radius:3px;border-left:3px solid transparent;border-left-color:var(--g,transparent)}'
        + '#ogc-card .pr em{font-style:normal;color:#6f8399;width:16px;text-align:center}#ogc-card .pr a.c{flex:1;color:#cfe0f0;text-decoration:none;font:13px monospace;padding:3px 6px;background:#10161f;border:1px solid #243246;border-radius:3px}#ogc-card .pr a.c:hover{border-color:#3fd8ea;color:#3fd8ea}'
        + '#ogc-card .pr a.g,#ogc-card .pr b.m{display:flex;width:26px;height:24px;align-items:center;justify-content:center;border-radius:3px;background:#1a2330;color:#6f8399;border:1px solid #243246;cursor:pointer;text-decoration:none}#ogc-card .pr b.m.has{color:#cfe0f0}#ogc-card .pr b.m.on{color:var(--c);border-color:var(--c)}#ogc-card .pr a.g:hover,#ogc-card .pr b.m:hover{color:#3fd8ea}'
        + '#ogc-card .pr .dt{width:14px;height:14px;border-radius:50%;cursor:pointer;flex:none;border:2px solid #4a5a6c;background:repeating-linear-gradient(135deg,#2a3340 0 3px,#3a4656 3px 6px)}#ogc-card .pr .dt.on{border-color:var(--c);background:repeating-linear-gradient(135deg,var(--c) 0 3px,color-mix(in srgb,var(--c) 70%,#000) 3px 6px)}'
        + '#ogc-card .ld{text-align:center;color:#6f8399;padding:20px}#ogc-card .src{color:#5f7a93;font-size:10px;text-align:right}',
    _link: function(g, s) { return location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=galaxy&galaxy=' + g + '&system=' + s; },
    pcol: function() { return App.Storage.get(this.PC_KEY, null) || {}; },
    notes: function() { return App.Storage.get(this.NOTE_KEY, null) || {}; },
    // [55.183] nick w rankingu (Statystyki): id z „actionsForUser_<id>” w wierszu, nazwa z .playername
    _hs: function(sp) { const tr = sp.closest('tr'), a = tr && tr.querySelector('a.tooltipRel[rel^="actionsForUser_"]'); return a ? { id: (a.getAttribute('rel') || '').replace('actionsForUser_', ''), row: tr, name: (sp.textContent || '').replace(/\s+/g, ' ').trim() } : null; },
    open: function(sp) {
        if (!sp) return; const hs = sp.closest('#ranks') ? this._hs(sp) : null; const id = hs ? hs.id : (sp.getAttribute('rel') || '').replace('player', ''); if (!id) return; clearTimeout(this._hide);
        let c = document.getElementById('ogc-card'); if (c && this._cur === id) return; this._cur = id; this._row = hs ? hs.row : sp.closest('.ctContentRow');
        if (!document.getElementById('ogc-card-css')) { const st = document.createElement('style'); st.id = 'ogc-card-css'; st.textContent = this.css; document.head.appendChild(st); }
        if (!c) { c = document.createElement('div'); c.id = 'ogc-card'; document.body.appendChild(c); c.addEventListener('mouseenter', () => clearTimeout(this._hide)); c.addEventListener('mouseleave', () => this.close(250)); c.addEventListener('click', ev => this._click(ev)); c.addEventListener('change', ev => this._change(ev)); }
        const name = (hs ? hs.name : App.GalTags._pname(sp.closest('.cellPlayerName'))) || ''; this._name = name; this._sp = sp;
        c.innerHTML = '<div class="ld">Wczytuję dane z API gry…</div>'; this._place(c, sp);
        this.data().then(d => { if (this._cur !== id) return; this._draw(c, id, d, name); this._place(c, sp); });
    },
    _place: function(c, sp) { const r = sp.getBoundingClientRect(), w = c.offsetWidth || 380, h = c.offsetHeight || 200; let x = r.right + 12; if (x + w > window.innerWidth - 8) x = Math.max(8, r.left - w - 12); c.style.left = x + 'px'; c.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, r.top - 50)) + 'px'; },
    close: function(delay) { clearTimeout(this._hide); this._hide = setTimeout(() => { if (document.getElementById('ogc-tagpal')) return; const c = document.getElementById('ogc-card'); if (c) c.remove(); this._cur = ''; }, delay || 0); },
    _draw: function(c, id, d, name) {
        if (!d) { c.innerHTML = '<div class="ld">Brak danych z API (spróbuj później).</div>'; return; }
        const T = App.GalTags.all(), pc = (this.pcol()[name] || {}).c || '', note = this.notes()[name] || '', n = d.names[id] || name, pos = d.hs.tot && d.hs.tot[id] ? d.hs.tot[id][1] : 0;
        const P = (d.planets[id] || []).slice().sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]), home = P.reduce((m, p) => (!m || p[4] < m[4]) ? p : m, null), GC = ['#4a6ff0', '#2fbf6a', '#f2b84a'];
        const fmt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), date = d.hts ? new Date(d.hts * 1000) : new Date(d.t), ds = ('0' + date.getDate()).slice(-2) + '.' + ('0' + (date.getMonth() + 1)).slice(-2) + '.' + date.getFullYear();
        let gi = -1, last = '';
        const rows = P.map((p, i) => { const sys = p[0] + ':' + p[1]; if (sys !== last) { gi++; last = sys; } const nx = P[i + 1], pv = P[i - 1], grp = (nx && nx[0] === p[0] && nx[1] === p[1]) || (pv && pv[0] === p[0] && pv[1] === p[1]);
            const k = '[' + p[0] + ':' + p[1] + ':' + p[2] + ']', t = T[k], tm = T[k + 'm'], hx = t && App.GalTags.hex(t.c), hm = tm && App.GalTags.hex(tm.c);
            return '<div class="pr"' + (grp ? ' style="--g:' + GC[gi % 3] + '"' : '') + '><em>' + (home && home === p ? this._svg('home') : (i + 1)) + '</em><a class="c" href="' + this._link(p[0], p[1]) + '" title="Przejdź do układu">' + p[0] + ':' + p[1] + ':' + p[2] + '</a><a class="g" href="' + this._link(p[0], p[1]) + '" title="Galaktyka">' + this._svg('globe') + '</a>'
                + '<b class="m' + (p[3] ? ' has' : '') + (hm ? ' on' : '') + '" data-pk="' + k + 'm" data-has="' + p[3] + '" title="' + (p[3] ? 'Księżyc — kolor tagu' : 'Brak księżyca') + '"' + (hm ? ' style="--c:' + hm + '"' : '') + '>' + this._svg('moon') + '</b><i class="dt' + (hx ? ' on' : '') + '" data-pk="' + k + '" title="Kolor tagu planety"' + (hx ? ' style="--c:' + hx + '"' : '') + '></i></div>'; }).join('');
        const left = this.HS.map(h => { const v = d.hs[h[0]] && d.hs[h[0]][id]; return '<div class="sr' + (v && v[0] ? '' : ' z') + '" style="--k:' + h[4] + '" title="' + h[3] + '">' + this._svg(h[2]) + '<b>' + (v ? fmt(v[0]) : '0') + '</b></div>'; }).join('');
        c.innerHTML = '<h4>' + this._e(n) + (pos ? ' <small>#' + pos + '</small>' : '') + '</h4><div class="pc">' + App.GalTags.COLORS.map(x => '<i data-pc="' + x[0] + '" class="' + (pc === x[0] ? 'on' : '') + '" style="--c:' + x[1] + '" title="Kolor gracza: ' + x[0] + '"></i>').join('') + '</div>'
            + '<div class="cols"><div class="lf"><div class="ib"><b data-a="note" title="Notatka">' + this._svg('edit') + '</b><b data-a="buddy" title="Dodaj do znajomych">' + this._svg('user') + '</b><b data-a="chat" title="Wiadomość">' + this._svg('chat') + '</b><b data-a="ign" title="Ignoruj gracza (gra zapyta o potwierdzenie)">' + this._svg('ban') + '</b><a href="' + location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=highscore&searchRelId=' + id + '" title="Statystyki gracza">' + this._svg('stat') + '</a><a href="' + (P[0] ? this._link(P[0][0], P[0][1]) : '#') + '" title="Pierwsza planeta w galaktyce">' + this._svg('go') + '</a></div>'
            + (note !== '' || this._noteOpen ? '<textarea data-note="1" placeholder="Notatka o graczu…">' + this._e(note) + '</textarea>' : '') + left + '<div class="sr z" title="Dane rankingu z dnia">' + this._svg('clock') + '<b>' + ds + '</b></div></div><div class="rt">' + (rows || '<div class="ld">Brak planet w API.</div>') + '</div></div><div class="src">dane: publiczne API gry</div>';
    },
    _click: function(ev) {
        const t = ev.target, q = s => t.closest && t.closest(s), c = document.getElementById('ogc-card'); let b;
        if ((b = q('[data-pc]'))) { const o = this.pcol(), v = b.getAttribute('data-pc'); if (o[this._name] && o[this._name].c === v) delete o[this._name]; else o[this._name] = { c: v, t: Date.now() }; App.Storage.set(this.PC_KEY, o); App.GalTags.decorate(); this._redraw(); }
        else if ((b = q('[data-pk]'))) { const k = b.getAttribute('data-pk'); if (/m$/.test(k) && b.getAttribute('data-has') !== '1') return; App.GalTags.paletteAt(b, k, this._name, () => this._redraw()); }
        else if ((b = q('[data-a]'))) { const a = b.getAttribute('data-a'), r = this._row;
            if (a === 'note') { this._noteOpen = !this._noteOpen; this._redraw(); const ta = c && c.querySelector('textarea'); if (ta) ta.focus(); }
            else if (a === 'buddy') { const l = r && r.querySelector('.buddyrequest, .icon_user'); if (l) (l.closest('a') || l).click(); }
            else if (a === 'ign') { const l = r && r.querySelector('.ignoreUser, .icon_ignore, .ignore, [class*="ignore"]'); if (l) (l.closest('a') || l).click(); }
            else if (a === 'chat') { const l = r && r.querySelector('.icon_chat'); if (l) (l.closest('a') || l).click(); } }
    },
    _change: function(ev) { const t = ev.target; if (t && t.getAttribute && t.getAttribute('data-note')) { const o = this.notes(); if (t.value.trim()) o[this._name] = t.value.trim(); else delete o[this._name]; App.Storage.set(this.NOTE_KEY, o); } },
    _redraw: function() { const c = document.getElementById('ogc-card'); if (c && this._p) this.data().then(d => { if (document.getElementById('ogc-card')) { this._draw(c, this._cur, d, this._name); } }); },
    setup: function() {
        try {
            if (!document.getElementById('galaxyContent') && !document.getElementById('ranks')) return;
            const SEL = '#galaxyContent .playerName, #ranks .playername';
            document.addEventListener('mouseover', ev => { const sp = ev.target && ev.target.closest && ev.target.closest(SEL); if (!sp) return; clearTimeout(this._hide); clearTimeout(this._show); this._show = setTimeout(() => this.open(sp), 220); }, true);
            document.addEventListener('mouseout', ev => { const sp = ev.target && ev.target.closest && ev.target.closest(SEL); if (!sp) return; clearTimeout(this._show); this.close(300); }, true);
        } catch (e) { App.Logger.error('GalCard.setup', e); }
    }
};
