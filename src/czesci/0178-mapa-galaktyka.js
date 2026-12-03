// ============================================================
// [55.195] MAPA PLANET › WIDOK GALAKTYKI (opcja, domyślnie wyłączona). [55.199] Nowy wygląd (wariant C): pas z animowanymi planetami w kolejności od słońca + tabela jak w galaktyce gry
//   (pozycja, grafika planety i księżyca, gracz ze statusem, ranking w 5 kategoriach, szpieguj / księżyc / tag / przypnij). Grafiki planet: losowo z Twojej listy planet, a gdy ich brak — rysunek zastępczy.
//   Dane: publiczne API gry (App.GalCard.data: universe / players / highscore), więc bez zapytań do gry.
//   Włączanie: Mapa planet › 🛠 Narzędzia › „Podgląd galaktyki”; wtedy na pasku pojawia się chip „🌌 Galaktyka”. Zapis: ogc_map_galview ('true'), ogc_map_galpos { g, s }.
// ============================================================
App.GalMap = {
    OPT: 'ogc_map_galview', POS: 'ogc_map_galpos', act: false, sel: null, _d: null, _loading: false,
    _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    enabled: function() { return App.Storage.getRaw(this.OPT, 'false') === 'true'; },
    active: function() { return this.act && this.enabled(); },
    setEnabled: function(v) { App.Storage.setRaw(this.OPT, v ? 'true' : 'false'); if (!v) this.act = false; },
    pos: function() {
        const o = App.Storage.get(this.POS, null); if (o && o.g > 0 && o.s > 0) return { g: +o.g, s: +o.s };
        const m = /(\d+):(\d+):(\d+)/.exec(((document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content) || ''); return m ? { g: +m[1], s: +m[2] } : { g: 1, s: 1 };
    },
    home: function() { const m = /(\d+):(\d+):(\d+)/.exec(((document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content) || ''); return m ? { g: +m[1], s: +m[2] } : { g: 1, s: 1 }; },
    go: function(g, s) {
        const ix = this._d && this._ix(this._d), gm = ix ? Math.max(ix.gmax, 1) : 9;
        g = Math.max(1, Math.min(gm, g | 0 || 1)); s = Math.max(1, Math.min(499, s | 0 || 1)); App.Storage.set(this.POS, { g: g, s: s }); this.sel = null; this.PM().render();
    },
    nav: function(dg, ds) { const p = this.pos(); this.go(p.g + dg, p.s + ds); },
    PM: function() { return App.PlanetMap; },
    // indeks układów: g*1000+s → [{ p, o (id gracza), m (księżyc) }]
    _ix: function(d) {
        if (d._ix) return d._ix; const ix = { sys: {}, gmax: 1 };
        Object.keys(d.planets || {}).forEach(id => { d.planets[id].forEach(p => { const k = p[0] * 1000 + p[1]; (ix.sys[k] = ix.sys[k] || []).push({ p: p[2], o: id, m: p[3] }); if (p[0] > ix.gmax) ix.gmax = p[0]; }); });
        Object.keys(ix.sys).forEach(k => ix.sys[k].sort((a, b) => a.p - b.p)); d._ix = ix; return ix;
    },
    _rnd: function(n) { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); },
    _load: function() {
        if (this._loading || this._d) return; this._loading = true;
        App.GalCard.data().then(d => { this._d = d || false; this._loading = false; try { if (this.PM().open()) this.PM().render(); } catch (_) { /* okno zamknięte */ } }).catch(() => { this._d = false; this._loading = false; });
    },
    css: function() {
        if (document.getElementById('ogc-gm-css')) return; const st = document.createElement('style'); st.id = 'ogc-gm-css';
        st.textContent = '#ogc-map .ogc-galview>#tm-pmap-map,#ogc-map .ogc-galview>#tm-pmap-card,#ogc-map .ogc-galview>#tm-pmap-tools,#ogc-map .ogc-galview>#tm-pmap-tip,#ogc-map .ogc-galview>#tm-pmap-ms,#ogc-map .ogc-galview>#tm-pmap-act{display:none!important}'
            + '#tm-pmap-gal{display:none;position:absolute;inset:0;overflow:auto;padding:10px;color:#cbdcf0;font:12px Arial,sans-serif}.ogc-galview>#tm-pmap-gal{display:block}'
            // grafika planety: obrazek z gry albo kulka zastępcza
            + '#tm-pmap-gal .gm-pl{--h:30;position:relative;display:block;width:var(--s,40px);height:var(--s,40px);flex:none;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 34% 30%,hsl(var(--h) 70% 72%),hsl(var(--h) 60% 42%) 55%,hsl(var(--h) 55% 16%));box-shadow:0 0 12px hsl(var(--h) 80% 50%/.22)}'
            + '#tm-pmap-gal .gm-pl.im{background:none;border-radius:0;overflow:visible;box-shadow:none}#tm-pmap-gal .gm-pl img{width:100%;height:100%;display:block;object-fit:contain;filter:drop-shadow(0 0 6px rgba(80,160,255,.25))}'
            + '#tm-pmap-gal .gm-pl:not(.im)::before{content:"";position:absolute;inset:-20% -60%;background:repeating-linear-gradient(100deg,transparent 0 9px,hsl(var(--h) 50% 24%/.45) 9px 14px,transparent 14px 25px,hsl(var(--h) 80% 70%/.18) 25px 28px);animation:gmspin 14s linear infinite;mix-blend-mode:soft-light}'
            + '#tm-pmap-gal .gm-pl:not(.im)::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 70% 70%,rgba(0,0,12,.65),transparent 62%)}'
            + '#tm-pmap-gal .gm-pl.own{outline:2px solid #3fd8ea;outline-offset:2px;border-radius:50%}'
            + '#tm-pmap-gal .gm-mn{width:14px;height:14px;flex:none;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e9edf3,#8e96a3 60%,#3b414c);box-shadow:0 0 8px rgba(255,255,255,.15)}#tm-pmap-gal .gm-mn.im{background:none;border-radius:0;box-shadow:none}#tm-pmap-gal .gm-mn img{width:100%;height:100%;display:block}'
            + '@keyframes gmspin{to{transform:translateX(-25px)}}@keyframes gmin{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}@keyframes gmbob{50%{transform:translate(-50%,-56%)}}'
            + '@media (prefers-reduced-motion:reduce){#tm-pmap-gal .gm-pl::before,#tm-pmap-gal .gm-row,#tm-pmap-gal .gm-it{animation:none!important}}'
            // pas ze słońcem
            + '#tm-pmap-gal .gm-strip{position:relative;height:150px;margin-bottom:10px;border-radius:12px;background:radial-gradient(ellipse at 50% 120%,#17263b,#080e18 70%);overflow:hidden;border:1px solid #1b2a3d}'
            + '#tm-pmap-gal .gm-sun{position:absolute;left:-60px;top:50%;width:140px;height:140px;margin-top:-70px;border-radius:50%;background:radial-gradient(circle,#ffe9a8 0,#f2b84a 35%,rgba(242,184,74,0) 70%);opacity:.85}'
            + '#tm-pmap-gal .gm-orb{position:absolute;left:0;right:0;top:50%;height:1px;background:linear-gradient(90deg,transparent,#233752 12%,#233752 88%,transparent)}'
            + '#tm-pmap-gal .gm-it{position:absolute;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;cursor:pointer;animation:gmbob 6s ease-in-out infinite}'
            + '#tm-pmap-gal .gm-it i{font:normal 10px monospace;color:#7f93aa;position:absolute;top:calc(100% + 4px)}#tm-pmap-gal .gm-it.on .gm-pl{outline:2px solid #3fd8ea;outline-offset:3px;border-radius:50%}'
            // tabela
            + '#tm-pmap-gal .gm-tbl{display:flex;flex-direction:column;gap:3px}'
            + '#tm-pmap-gal .gm-row{display:grid;grid-template-columns:24px 46px 18px minmax(110px,1.3fr) minmax(0,1.6fr) auto;align-items:center;gap:10px;padding:4px 10px 4px 8px;min-height:50px;border-radius:8px;background:linear-gradient(90deg,#121d2c,#0e1724);border:1px solid transparent;cursor:pointer;animation:gmin .35s both}'
            + '#tm-pmap-gal .gm-row:hover{border-color:#2a4466}#tm-pmap-gal .gm-row.on{border-color:#3fd8ea;background:linear-gradient(90deg,#14283a,#0e1b2b)}'
            + '#tm-pmap-gal .gm-row em{font:600 12px monospace;color:#7f93aa;text-align:right;font-style:normal}'
            + '#tm-pmap-gal .gm-who{display:flex;flex-direction:column;min-width:0}#tm-pmap-gal .gm-who b{font-weight:500;color:#e6f1fb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tm-pmap-gal .gm-who small{color:#7f93aa;font-size:11px}'
            + '#tm-pmap-gal .gm-st{display:inline-block;font-size:10px;padding:0 6px;margin-left:6px;border-radius:9px;background:rgba(160,170,185,.18);color:#a7b2c0;vertical-align:1px;font-weight:400}#tm-pmap-gal .gm-st.v{background:rgba(120,170,255,.18);color:#8fb4ff}'
            + '#tm-pmap-gal .gm-al{display:inline-block;margin-left:6px;padding:0 6px;border-radius:9px;background:rgba(63,216,234,.13);border:1px solid rgba(63,216,234,.3);color:#7fd8ea;font:600 10px Arial,sans-serif;vertical-align:1px}#tm-pmap-gal .gm-dt{display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:6px}'
            + '#tm-pmap-gal .gm-rk{display:flex;gap:5px;flex-wrap:wrap}#tm-pmap-gal .gm-rk span{font-size:11px;padding:1px 7px;border-radius:5px;background:#0a1120;border-left:3px solid var(--k);color:var(--k);font-variant-numeric:tabular-nums}'
            + '#tm-pmap-gal .gm-bt{display:flex;gap:4px}#tm-pmap-gal .gm-bt button{width:30px;height:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:#1a2330;border:1px solid #243246;color:#8fb4d8;cursor:pointer}#tm-pmap-gal .gm-bt button:hover{color:#3fd8ea;border-color:#3fd8ea}'
            + '#tm-pmap-gal .gm-tx{color:#8fd14a;min-height:18px;margin-top:6px}#tm-pmap-gal .gm-ms{color:#7f93aa;padding:30px 10px;text-align:center}#tm-pmap-gal .gm-src{color:#5f7a93;font-size:10px;margin-top:8px}'
            + '@media (max-width:640px){#tm-pmap-gal .gm-row{grid-template-columns:22px 40px 16px minmax(0,1fr) auto}#tm-pmap-gal .gm-rk{display:none}}'
            + '#tm-pmap-bar .ogc-gm-in{width:46px;box-sizing:border-box;background:#0c1118;border:1px solid #1f2d3b;color:#e6f1fb;padding:2px 4px;font:12px Arial,sans-serif;text-align:center;border-radius:4px}';
        document.head.appendChild(st);
    },
    _col: function(id, name) {
        const pc = (App.GalCard.pcol()[name] || {}).c, hx = pc && App.GalTags.hex(pc); return hx || 'hsl(' + ((+id * 47) % 360) + ' 55% 56%)';
    },
    // grafiki planet z listy planet gracza (po położeniu 1–15 dobieramy najbliższą); brak próbek → rysunek zastępczy
    _pool: function() {
        if (this._pl && Date.now() - this._pl.t < 30000) return this._pl; const pl = { t: Date.now(), p: [], m: [] };
        try { (App.PlanetPanel.list() || []).forEach(x => { const pos = +(/\d+:\d+:(\d+)/.exec(x.coords || '') || [])[1] || 0; if (x.img) pl.p.push({ pos: pos, img: x.img, co: x.coords }); if (x.moon && x.moon.img) pl.m.push({ pos: pos, img: x.moon.img }); }); } catch (_) { /* brak listy */ }
        this._pl = pl; return pl;
    },
    _pick: function(arr, pos, seed) { if (!arr.length) return ''; return arr[Math.floor(this._rnd(seed) * arr.length) % arr.length].img; },   // [55.199] losowo z grafik Twoich planet (stały los dla danej planety, więc obraz nie skacze)
    _hue: function(p) { return p <= 3 ? [24, 38, 12][p - 1] : p <= 6 ? [95, 120, 80][p - 4] : p <= 9 ? [150, 170, 200][p - 7] : p <= 12 ? [205, 190, 215][p - 10] : [265, 300, 250][p - 13]; },
    _plHtml: function(it, P, size, own) {
        const pool = this._pool(), mine = own && pool.p.find(x => x.co === '[' + P.g + ':' + P.s + ':' + it.p + ']'), img = (mine && mine.img) || this._pick(pool.p, it.p, +it.o * 7 + it.p + P.s);
        return '<span class="gm-pl' + (img ? ' im' : '') + (own ? ' own' : '') + '" style="--h:' + this._hue(it.p) + ';--s:' + size + 'px">' + (img ? '<img src="' + this._e(img) + '" alt="">' : '') + '</span>';
    },
    _mnHtml: function(it, P) { if (!it.m) return '<span></span>'; const img = this._pick(this._pool().m, it.p, +it.o * 5 + it.p); return '<span class="gm-mn' + (img ? ' im' : '') + '" title="Księżyc">' + (img ? '<img src="' + this._e(img) + '" alt="">' : '') + '</span>'; },
    // pasek filtrów mapy podczas widoku galaktyki
    barHtml: function() {
        const p = this.pos(), ch = (v, t, ti) => '<span class="am-chip" data-mp="' + v + '" title="' + ti + '">' + t + '</span>', inp = (k, v) => '<input type="text" inputmode="numeric" class="ogc-gm-in" data-gm-in="' + k + '" value="' + v + '">';
        return ch('gal:off', '← Mapa planet', 'Wróć do mapy planet') + '<span style="width:10px"></span><span style="color:#8298af">Galaktyka</span>' + ch('gal:g-', '‹', 'Poprzednia galaktyka (Shift+←)') + inp('g', p.g) + ch('gal:g+', '›', 'Następna galaktyka (Shift+→)')
            + '<span style="width:8px"></span><span style="color:#8298af">Układ</span>' + ch('gal:s-', '‹', 'Poprzedni układ (←, kółko myszy)') + inp('s', p.s) + ch('gal:s+', '›', 'Następny układ (→, kółko myszy)') + '<span style="width:8px"></span>' + ch('gal:home', '⌂ Moja', 'Układ aktualnej planety');
    },
    render: function(body) {
        const wrap = body.querySelector('#tm-pmap-wrap'); if (!wrap) return; this.css(); wrap.classList.add('ogc-galview');
        const bar = body.querySelector('#tm-pmap-bar'), bh = this.barHtml(); if (bar && ((bar._h !== bh || !bar.querySelector('[data-mp="gal:off"]')) && !(document.activeElement && bar.contains(document.activeElement) && document.activeElement.classList.contains('ogc-gm-in')))) { bar._h = bh; bar.innerHTML = bh; }
        if (bar && !bar._gm) { bar._gm = 1; bar.addEventListener('change', ev => { const i = ev.target; if (!i || !i.getAttribute || !i.getAttribute('data-gm-in')) return; const p = this.pos(), v = parseInt(i.value, 10) || 0; if (i.getAttribute('data-gm-in') === 'g') this.go(v, p.s); else this.go(p.g, v); }); bar.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('ogc-gm-in')) ev.target.blur(); }); }
        let gv = wrap.querySelector('#tm-pmap-gal');
        if (!gv) { gv = document.createElement('div'); gv.id = 'tm-pmap-gal'; gv.innerHTML = '<div class="gm-strip" style="display:none"></div><div class="gm-tbl"></div><div class="gm-tx" aria-live="polite"></div><div class="gm-src"></div>'; wrap.appendChild(gv); this._bind(gv); }
        this._load(); const d = this._d, tb = gv.querySelector('.gm-tbl'), st = gv.querySelector('.gm-strip');
        if (d === null || d === undefined) { if (gv._h !== 'ld') { gv._h = 'ld'; st.style.display = 'none'; tb.innerHTML = '<div class="gm-ms">Wczytuję dane z API gry…</div>'; } return; }
        if (!d) { if (gv._h !== 'er') { gv._h = 'er'; st.style.display = 'none'; tb.innerHTML = '<div class="gm-ms">Brak danych z API gry (spróbuj później).</div>'; } return; }
        const ix = this._ix(d), P = this.pos(), items = ix.sys[P.g * 1000 + P.s] || [];
        if (!this.sel || !items.some(i => i.p === this.sel)) this.sel = (items.find(i => this._own()[this._key(P, i.p)]) || items[0] || {}).p || null;
        this._draw(gv, d, P, items);
    },
    leave: function(body) { const w = body && body.querySelector('#tm-pmap-wrap'); if (w && w.classList.contains('ogc-galview')) w.classList.remove('ogc-galview'); },
    _key: function(P, p) { return '[' + P.g + ':' + P.s + ':' + p + ']'; },
    _own: function() { const o = {}; try { this.PM().planets().forEach(p => { o[p.k] = p; }); } catch (_) { /* brak planet */ } return o; },
    // pas + tabela; HTML porównywany, żeby odświeżanie mapy nie przerysowywało i nie restartowało animacji
    _draw: function(gv, d, P, items) {
        const T = App.GalTags.all(), Pn = App.GalTags.pins(), own = this._own(), fmt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), ico = n => App.GalCard._svg(n), e = s => this._e(s), pool = this._pool();
        const st = it => { const s = (d.st && d.st[it.o]) || ''; return /[vV]/.test(s) ? '<span class="gm-st v">urlop</span>' : /I/.test(s) ? '<span class="gm-st">długo nieaktywny</span>' : /i/.test(s) ? '<span class="gm-st">nieaktywny</span>' : /b/.test(s) ? '<span class="gm-st">zbanowany</span>' : ''; };
        const strip = '';   // [55.201] pas z planetami usunięty na prośbę — zostaje sama tabela
        const rows = items.map((it, n) => { const key = this._key(P, it.p), o = own[key], name = d.names[it.o] || '', tg = T[key], hx = tg && App.GalTags.hex(tg.c), pn = Pn[name], pf = pn ? App.GalTags.flag(pn.f || 'pin') : null;
            const rk = o ? '' : App.GalCard.HS.map(h => { const v = d.hs[h[0]] && d.hs[h[0]][it.o]; return '<span style="--k:' + h[4] + '" title="' + e(h[3] + (v ? ' · ' + fmt(v[0]) + ' pkt' : '')) + '">' + (h[3] === 'Razem' ? '' : e(h[3].slice(0, 3)) + ' ') + '#' + (v && v[1] ? v[1] : '—') + '</span>'; }).join('');
            const bt = o ? '<button type="button" data-gm="open" title="Przejdź do tej planety">' + ico('home') + '</button>' : '<button type="button" data-gm="spy" title="Szpieguj planetę: wysyła sondy (liczba z ustawień gry)">' + ico('eye') + '</button>' + (it.m ? '<button type="button" data-gm="spy3" title="Szpieguj księżyc">' + ico('moon') + '</button>' : '') + '<button type="button" data-gm="tag" title="Kolor tagu planety"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg></button><button type="button" data-gm="pin" data-n="' + e(name) + '" title="Przypnij gracza (wybierz ikonę)">' + App.GalTags.PIN_SVG.replace('<svg ', '<svg width="15" height="15" ') + '</button>';
            return '<div class="gm-row' + (this.sel === it.p ? ' on' : '') + '" data-p="' + it.p + '" style="animation-delay:' + (n * 28) + 'ms"><em>' + it.p + '</em>' + this._plHtml(it, P, 40, !!o) + this._mnHtml(it, P) + '<div class="gm-who"><b>' + (o ? e(o.name || 'Twoja planeta') : e(name)) + (d.al && d.al[it.o] && d.at && d.at[d.al[it.o]] ? '<span class="gm-al" title="Sojusz">' + e(d.at[d.al[it.o]]) + '</span>' : '') + st(it) + (hx ? '<i class="gm-dt" style="background:' + hx + '" title="Tag"></i>' : '') + (pf ? '<i class="gm-dt" style="background:' + pf[1] + '" title="' + e(pf[2]) + '"></i>' : '') + '</b><small>' + key + (it.m ? ' · księżyc' : '') + '</small></div><div class="gm-rk">' + rk + '</div><div class="gm-bt">' + bt + '<button type="button" data-gm="gal" title="Pokaż w galaktyce gry">' + ico('globe') + '</button></div></div>'; }).join('') || '<div class="gm-ms">Pusty układ — brak planet w API.</div>';
        const html = strip + '\u0001' + rows + '\u0001' + pool.p.length; if (gv._side !== html) { gv._side = html; gv.querySelector('.gm-strip').innerHTML = strip; gv.querySelector('.gm-tbl').innerHTML = rows; }
        const dt = d.hts ? new Date(d.hts * 1000) : new Date(d.t), ds = ('0' + dt.getDate()).slice(-2) + '.' + ('0' + (dt.getMonth() + 1)).slice(-2) + '.' + dt.getFullYear(), sr = 'Dane: publiczne API gry · układ ' + P.g + ':' + P.s + ' · ' + items.length + ' planet · ranking z ' + ds + ' · nowe planety mogą być widoczne dopiero następnego dnia' + (pool.p.length ? '' : ' · grafiki planet: zastępcze (brak próbek z listy planet)');
        if (gv._sr !== sr) { gv._sr = sr; gv.querySelector('.gm-src').textContent = sr; }
    },
    _toast: function(gv, t) { const x = gv.querySelector('.gm-tx'); if (!x) return; x.textContent = t; clearTimeout(this._tt); this._tt = setTimeout(() => { x.textContent = ''; }, 3500); },
    _bind: function(gv) {
        gv.addEventListener('click', ev => {
            const t = ev.target, b = t.closest && t.closest('[data-gm]');
            if (!b) { const n = t.closest && t.closest('.gm-it, .gm-row'); if (n) { this.sel = +n.getAttribute('data-p'); gv._side = ''; this.PM().render(); } return; }
            const a = b.getAttribute('data-gm'), P = this.pos(), row = b.closest('.gm-row'), p = row ? +row.getAttribute('data-p') : this.sel; if (!p) return; const key = this._key(P, p);
            if (row && this.sel !== p) { this.sel = p; gv._side = ''; }
            if (a === 'spy' || a === 'spy3') { App.GalTags.spy(P.g, P.s, p, a === 'spy3' ? 3 : 1); this._toast(gv, 'Szpieguję ' + key + (a === 'spy3' ? ' (księżyc)' : '') + '…'); }
            else if (a === 'tag') { const nm = ((this._d && this._d.names) || {})[(((this._d && this._ix(this._d).sys[P.g * 1000 + P.s]) || []).find(i => i.p === p) || {}).o] || ''; App.GalTags.paletteAt(b, key, nm, () => { gv._side = ''; this.PM().render(); }); }
            else if (a === 'pin') { App.GalTags.flagPal(b); }
            else if (a === 'gal') { location.href = App.GalCard._link(P.g, P.s); }
            else if (a === 'open') { const o = this._own()[key], ids = App.Storage.get('ogc_planet_ids', {}) || {}, cp = o && (o.id || ids[key]); if (cp) location.href = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=overview&cp=' + cp; } });
        let wt = 0; gv.addEventListener('wheel', ev => { if (!ev.target.closest || !ev.target.closest('.gm-strip')) return; ev.preventDefault(); const now = Date.now(); if (now - wt < 120) return; wt = now; this.nav(0, ev.deltaY > 0 ? 1 : -1); }, { passive: false });
    },
    // kliknięcia chipów z paska mapy (data-mp="gal:…" / "galopt:…")
    click: function(v) {
        if (v === 'gal:on') { if (!this.enabled()) return; this.act = true; this._load(); }
        else if (v === 'gal:off') { this.act = false; }
        else if (v === 'gal:g-') this.nav(-1, 0); else if (v === 'gal:g+') this.nav(1, 0); else if (v === 'gal:s-') this.nav(0, -1); else if (v === 'gal:s+') this.nav(0, 1);
        else if (v === 'gal:home') { const h = this.home(); this.go(h.g, h.s); }
        else if (v === 'galopt:1' || v === 'galopt:0') this.setEnabled(v === 'galopt:1');
    },
    setup: function() {
        try { document.addEventListener('keydown', ev => { if (!this.active() || !this.PM().open() || ev.ctrlKey || ev.altKey || ev.metaKey) return; const t = ev.target; if (t && t.matches && t.matches('input,textarea,select,[contenteditable]')) return;
            if (ev.key === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); this.nav(ev.shiftKey ? -1 : 0, ev.shiftKey ? 0 : -1); } else if (ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); this.nav(ev.shiftKey ? 1 : 0, ev.shiftKey ? 0 : 1); } }, true); } catch (e) { App.Logger.error('GalMap.setup', e); }
    }
};
