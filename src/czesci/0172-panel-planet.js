// ============================================================
// [55.154] WŁASNY PANEL PLANET (zamiast listy z gry / OGLight) — do wyboru w Opcjach: „Panel planet”.
//   gra (domyślnie) = lista z gry albo OGLight, bez zmian. Wygląd MultiTool:
//     a = zwarty (wiersz: planeta, nazwa, surowce z paskami magazynu | księżyc) · b = rozszerzony (dwie linie: stany, ostrzeżenia, odliczanie)
//     o = jak OGLight (dwie ciemne karty w rzędzie: planeta z surowcami | księżyc z liczbami, pasek ikon u góry, strzałki lotów poza panelem — wygląd odtworzony własnym kodem)
//     c = Orbita (pierścienie magazynów wokół planety) · d = Szklane karty (rozmyte tło z obrazu planety) · e = Siatka (kafelki 3 w rzędzie, wszystkie planety bez przewijania)
//   [55.160] Wiersz = dwie strefy: lewa → planeta, prawa (księżyc, za pionową kreską) → księżyc.
//   [55.160] Loty w osobnej KOLUMNIE po prawej, poza panelem (Opcje: „Kolumna lotów”): znaczki z miniaturą ciała (planeta / księżyc), którego lot dotyczy;
//     → wychodzące (zielone), ← powrót (niebieskie), ! wrogie (czerwone), ◎ dolot własnej floty (żółte); w Siatce kolumna to lista najbliższych lotów. Bez kolumny znaczki stoją w panelu.
//   Panel rysuje się od razu z pamięci skryptu (ostatnia lista planet z gry), więc po przeładowaniu nic nie doskakuje.
//   Zapis: ogc_pp_mode = gra | a | b | c | d | e · ogc_pp_rail (kolumna lotów) · ogc_pp_cache (lista planet) · ogc_pp_top / ogc_pp_dx (położenie) · ogc_pp_collapsed.
// ============================================================
App.PlanetPanel = {
    MODE_KEY: 'ogc_pp_mode', RAIL_KEY: 'ogc_pp_rail', DX_KEY: 'ogc_pp_dx', CACHE_KEY: 'ogc_pp_cache', TOP_KEY: 'ogc_pp_top', COL_KEY: 'ogc_pp_collapsed',
    MODES: ['a', 'b', 'c', 'd', 'e', 'o'],
    mode: function() { const v = App.Storage.getRaw(this.MODE_KEY, 'o'); return this.MODES.indexOf(v) >= 0 || v === 'gra' ? v : 'o'; },   // [55.220] domyślnie 
    setMode: function(v) { App.Storage.setRaw(this.MODE_KEY, this.MODES.indexOf(v) >= 0 ? v : 'gra'); this.apply(); },
    railPref: function() { return App.Storage.getRaw(this.RAIL_KEY, 'true') !== 'false'; },
    setRail: function(v) { App.Storage.setRaw(this.RAIL_KEY, v ? 'true' : 'false'); this.apply(); },
    railOn: function() { return this.railPref() && document.documentElement.clientWidth >= 900; },   // na wąskim ekranie znaczki zostają w panelu
    _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    _f: function(v) { v = Math.max(0, +v || 0); return v >= 1e9 ? (v / 1e9).toFixed(1).replace('.', ',') + 'G' : v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); },
    _t: function(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = n => (n < 10 ? '0' : '') + n; return h ? h + ':' + p(m) + ':' + p(x) : m + ':' + p(x); },
    // lista planet: z gry (także przerobiona przez OGL), a gdy jej brak — z pamięci
    list: function() {
        let L = []; try { L = App.PlanetList.planets(); } catch (_) { L = []; }
        if (L.length) { try { const s = JSON.stringify(L); if (s !== this._lastCache) { this._lastCache = s; App.Storage.setRaw(this.CACHE_KEY, s); } } catch (_) { /* pełna pamięć */ } return L; }
        try { const c = JSON.parse(App.Storage.getRaw(this.CACHE_KEY, '[]')); if (Array.isArray(c)) return c; } catch (_) { /* uszkodzony zapis */ } return [];
    },
    // loty przypięte do ciał: „[g:s:p]” = planeta, „[g:s:p]m” = księżyc → { o:[], b:[], h:[], t:[] } (wychodzące, powrót, wrogie, dolot własnej floty)
    flightsBy: function() {
        const by = {}; let fl = []; try { fl = App.PlanetMap.flights(); } catch (_) { fl = []; } this._all = fl;
        const put = (k, kind, F) => { (by[k] = by[k] || { o: [], b: [], h: [], t: [] })[kind].push(F); };
        const own = {}; Object.keys(App.Storage.get('ogc_planet_ids', {}) || {}).forEach(k => { own[k.replace(/m$/, '')] = 1; });
        fl.forEach(F => { const ko = App.PlanetMap._key(F.o), kd = App.PlanetMap._key(F.d), po = ko + (F.oM ? 'm' : ''), pd = kd + (F.dM ? 'm' : '');
            if (F.hostile) { if (own[kd]) put(pd, 'h', F); return; }
            if (F.f.isReturn) { if (own[kd]) put(pd, 'b', F); return; }
            if (own[kd] && pd !== po) put(pd, 't', F);   // [55.286] lot z A do B (własne ciało) — znacznik na B; powrót / zawrócenie — na A (cel powrotu)
            else if (own[ko]) put(po, 'o', F); });
        Object.keys(by).forEach(k => ['o', 'b', 'h', 't'].forEach(w => by[k][w].sort((a, b) => a.left - b.left)));
        return by;
    },
    _ftxt: function(F) { const f = F.f, pm = App.PlanetMap; return (f.isReturn ? '↩ ' : '') + pm._mn(f) + ' ' + (F.oM ? 'M ' : '') + pm._key(F.o) + ' → ' + (F.dM ? 'M ' : '') + pm._key(F.d) + ' · ' + this._t(F.left); },
    // znaczek lotów: data-fk = ciało (np. „[1:100:5]m”), data-fw = rodzaj; dymek z listą lotów powstaje przy najechaniu (żeby odświeżanie liczników nie gasiło dymka)
    _chip: function(w, sym, arr, key, body) {
        if (!arr || !arr.length) return '';
        const dot = body && body.img ? '<img class="cd" src="' + this._esc(body.img) + '" alt="">' : '<i class="cd"></i>';
        return '<span class="fx ' + w + '" data-fk="' + this._esc(key) + '" data-fw="' + w + '">' + dot + sym + ' ' + arr.length + '</span>';
    },
    _chips: function(f, key, body) { return this._chip('h', '!', f.h, key, body) + this._chip('o', '→', f.o, key, body) + this._chip('b', '←', f.b, key, body) + this._chip('t', '◎', f.t, key, body); },
    // [55.161] strzałki lotów w stylu OGLight (tryb „o”): ➤ wychodzące (zielone), ➤ dolot (niebieskie), ◁ powrót (białe), ⚠ wrogie (czerwone); „☾” = lot księżyca
    _arrow: function(w, arr, key, moon) { if (!arr || !arr.length) return ''; const MC = (App.EventList && App.EventList.MC) || {}, cnt = {}; arr.forEach(x => { const m = String((x && x.f && (x.f.missionType != null ? x.f.missionType : x.f.mission)) || ''); if (MC[m]) cnt[m] = (cnt[m] || 0) + 1; }); const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], col = top ? ' style="color:rgba(' + MC[top] + ',' + (w === 'b' ? '.7' : '1') + ')"' : '';   // [55.281] kolor strzałki = kolor misji z listy zdarzeń (MC), nie kierunku
        return '<span class="fx ag ' + w + '"' + col + ' data-fk="' + this._esc(key) + '" data-fw="' + w + '">' + { o: '➤', t: '➤', b: '◁', h: '⚠' }[w] + arr.length + (moon ? '<i class="mn" title="Lot księżyca"></i>' : '') + '</span>'; },   // [55.207] księżyc jako mała kulka (☾ w 9 px wyglądał jak przycięte „C”)
    _arrows: function(f, key, moon) { return this._arrow('h', f.h, key, moon) + this._arrow('o', f.o, key, moon) + this._arrow('t', f.t, key, moon) + this._arrow('b', f.b, key, moon); },
    _fo: function(v) { v = Math.max(0, +v || 0); const u = v >= 1e9 ? ['G', 1e9] : v >= 1e6 ? ['M', 1e6] : v >= 1e3 ? ['k', 1e3] : ['', 1]; const n = u[1] === 1 ? String(Math.round(v)) : (v / u[1]).toFixed(1).replace('.', ','); return n + (u[0] ? '<small>' + u[0] + '</small>' : ''); },
    _tip: function(fk, fw) {
        const f = this._fb && this._fb[fk], arr = f && f[fw]; if (!arr || !arr.length) return '';
        return arr.slice(0, 8).map(F => this._ftxt(F)).join('\n') + (arr.length > 8 ? '\n… +' + (arr.length - 8) : '') + '\n(kliknij — surowce w locie)';
    },
    // [55.196] klik w znaczek lotów = okno z listą lotów i sumą surowców w locie (jak w OGLight)
    _fpop: function(chip) {
        const old = document.getElementById('ogc-fpop'); if (old) old.remove();
        const fk = chip.getAttribute('data-fk'), fw = chip.getAttribute('data-fw'), f = this._fb && this._fb[fk], arr = (f && f[fw]) || []; if (!arr.length) return;
        const pm = App.PlanetMap, S = { m: 0, c: 0, d: 0 }, ttl = { o: 'Loty wychodzące', t: 'Loty w drodze na planetę', b: 'Loty wracające', h: 'Wrogie loty' }[fw] || 'Loty';
        const rows = arr.map(F => { const r = F.f.res || {}; S.m += r.m || 0; S.c += r.c || 0; S.d += r.d || 0;
            return '<div class="fr"><div class="fh"><b>' + this._esc((F.f.isReturn ? '↩ ' : '') + pm._mn(F.f)) + '</b><span>' + this._t(F.left) + '</span></div><div class="fp">' + this._esc((F.oM ? 'M ' : '') + pm._key(F.o) + ' → ' + (F.dM ? 'M ' : '') + pm._key(F.d)) + (F.f.shipsTotal ? ' · ' + F.f.shipsTotal + ' szt.' : '') + '</div>'
                + '<div class="fq"><i class="m">M ' + this._f(r.m) + '</i><i class="c">K ' + this._f(r.c) + '</i><i class="d">D ' + this._f(r.d) + '</i></div></div>'; }).join('');
        if (!document.getElementById('ogc-fpop-css')) { const st = document.createElement('style'); st.id = 'ogc-fpop-css'; st.textContent = '#ogc-fpop{position:fixed;z-index:2147482500;width:300px;max-height:70vh;overflow:auto;background:#0f1824;border:1px solid #2a4a72;border-radius:10px;color:#dce9f6;font:12px Arial,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.65)}#ogc-fpop .ft{display:flex;justify-content:space-between;padding:8px 10px;background:#14233a;border-radius:10px 10px 0 0;font-weight:700}#ogc-fpop .ft a{cursor:pointer;color:#8fa3b8}#ogc-fpop .fr{padding:6px 10px;border-top:1px solid #1b2636}#ogc-fpop .fh{display:flex;justify-content:space-between;gap:8px}#ogc-fpop .fp{color:#8fa3b8;font-size:11px;margin:2px 0}#ogc-fpop .fq i{font-style:normal;margin-right:10px}#ogc-fpop .m{color:#8fb8e8}#ogc-fpop .c{color:#7ee0f0}#ogc-fpop .d{color:#7fe0a0}#ogc-fpop .fs{padding:8px 10px;border-top:2px solid #2a4a72;background:#122035;font-weight:700;border-radius:0 0 10px 10px}#ogc-fpop .fs i{font-style:normal;margin-right:10px}'; (document.head || document.documentElement).appendChild(st); }
        const el = document.createElement('div'); el.id = 'ogc-fpop'; const body = fk.replace(/m$/, '') + (/m$/.test(fk) ? ' (księżyc)' : '');
        el.innerHTML = '<div class="ft"><span>' + ttl + ' · ' + this._esc(body) + '</span><a data-x="1">✕</a></div>' + rows + '<div class="fs">Razem w locie: <i class="m">M ' + this._f(S.m) + '</i><i class="c">K ' + this._f(S.c) + '</i><i class="d">D ' + this._f(S.d) + '</i></div>';
        document.body.appendChild(el); const rc = chip.getBoundingClientRect(), w = 300, h = el.offsetHeight;
        el.style.left = Math.max(6, Math.min(innerWidth - w - 6, rc.right + 8)) + 'px'; el.style.top = Math.max(6, Math.min(innerHeight - h - 6, rc.top - 10)) + 'px';
        el.addEventListener('click', ev => { if (ev.target.closest('[data-x]')) el.remove(); });
        if (!this._fpopBound) { this._fpopBound = 1; document.addEventListener('mousedown', ev => { const p = document.getElementById('ogc-fpop'); if (p && !p.contains(ev.target) && !(ev.target.closest && ev.target.closest('.fx[data-fk]'))) p.remove(); }, true); document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const p = document.getElementById('ogc-fpop'); if (p) p.remove(); } }, true); }
    },
    // [55.199] podsumowanie konta pod planetami (jak ramka w OGLight): suma metalu / kryształu / deuteru na wszystkich planetach i księżycach, obok produkcja na dobę, na dole MSU konta
    _recap: function() {
        try {
            if (App.Storage.getRaw('ogc_pp_recap', '1') === '0') return '';
            const R = App.Storage.getMemo('ogc_planet_resources', {}) || {}, S = { m: 0, c: 0, d: 0 }, P ={ m: 0, c: 0, d: 0 }; let n = 0;
            Object.keys(R).forEach(k => { const r = R[k], v = App.PlanetList && App.PlanetList._res ? App.PlanetList._res(r) : null; if (!r || !v) return; n++; ['m', 'c', 'd'].forEach(x => { S[x] += +v[x] || 0; }); if (!(r.isMoon || /m$/.test(k))) { P.m += (+r.prodM || 0) * 24; P.c += (+r.prodC || 0) * 24; P.d += (+r.prodD || 0) * 24; } });
            // [55.259] + surowce w locie (własne floty, bez drugiej nogi tej samej misji, jeszcze nie dolecone) — jak „MSU konta” na pulpicie; wcześniej kafelek liczył tylko planety i księżyce
            try { const nowS = App.Dash && App.Dash._now ? App.Dash._now() : Date.now() / 1000; (App.Storage.get('ogame_live_flights_v35', []) || []).forEach(F => { if (!F || !F.isOwn || F._dupLeg || !(+F.arrival > nowS)) return; const x = F.res || {}; ['m', 'c', 'd'].forEach(k => { S[k] += +x[k] || 0; }); n++; }); } catch (_) { /* bez lotów */ }
            if (!n) return '';
            const fm = v => { v = Math.max(0, +v || 0); const u = v >= 1e12 ? ['T', 1e12] : v >= 1e9 ? ['G', 1e9] : v >= 1e6 ? ['M', 1e6] : v >= 1e3 ? ['k', 1e3] : ['', 1]; return (u[1] === 1 ? String(Math.round(v)) : (v / u[1]).toFixed(2).replace('.', ',')) + (u[0] ? '<small>' + u[0] + '</small>' : ''); };
            const IC = (App.MiniStats && App.MiniStats.IC) || {}, ms = (o) => App.Utils.msu(o.m, o.c, o.d), row = (k, ic, cls, s, p, tip) => '<div class="rr ' + cls + '" title="' + tip + '"><i>' + (ic || '') + '</i><b>' + fm(s) + '</b><span>+' + fm(p) + '</span></div>';
            return '<div class="rcp">' + row('m', '<span class="gi"></span>', 'm', S.m, P.m, 'Metal na wszystkich planetach i księżycach + w locie · produkcja na dobę') + row('c', '<span class="gi"></span>', 'c', S.c, P.c, 'Kryształ na wszystkich planetach i księżycach + w locie · produkcja na dobę') + row('d', '<span class="gi"></span>', 'd', S.d, P.d, 'Deuter na wszystkich planetach i księżycach + w locie · produkcja na dobę')
                + row('u', '<em>MSU</em>', 'u', ms(S), ms(P), 'MSU konta (kurs ' + App.Utils.msuRate().txt + ') · produkcja na dobę') + '</div>';
        } catch (_) { return ''; }
    },    _svFlush: function() { if (this._svT) { clearTimeout(this._svT); this._svT = 0; } if (this._sv && this._sv !== this._svW) { this._svW = this._sv; try { App.Storage.setRaw('ogc_pp_html', this._sv); } catch (_) { /* brak miejsca */ } } },
    _svFlushLater: function() {
        if (!this._svBound) { this._svBound = true; const f = () => this._svFlush(); window.addEventListener('pagehide', f); document.addEventListener('visibilitychange', () => { if (document.hidden) f(); }); }
        if (!this._svT) this._svT = setTimeout(() => { this._svT = 0; this._svFlush(); }, this._svW ? 20000 : 0);   // pierwszy zapis od razu
    },
    _bars: function(key) {
        const PL = App.PlanetList, out = {}; ['m', 'c', 'd'].forEach(k => { let s = null; try { s = PL._store(key, k, null, true); } catch (_) { s = null; } out[k] = s; }); return out;
    },
    _warn: function(S) {   // najbliższe zapełnienie magazynu (< 12 g) albo stan pełny
        const nm = { m: 'metal', c: 'kryształ', d: 'deuter' }; let best = null;
        ['m', 'c', 'd'].forEach(k => { const s = S[k]; if (!s || !(s.cap > 0)) return; let left = s.f >= 0.999 ? 0 : s.prod > 0 ? (s.cap - s.v) / s.prod : Infinity; if (left < 12 && (!best || left < best.left)) best = { k: k, left: left }; });
        if (!best) return ''; return best.left <= 0 ? nm[best.k] + ': magazyn pełny' : nm[best.k] + ' pełny za ' + (best.left >= 1 ? Math.floor(best.left) + 'g ' + Math.round((best.left % 1) * 60) + 'min' : Math.max(1, Math.round(best.left * 60)) + 'min');
    },
    // pierścień magazynów: trzy łuki (metal / kryształ / deuter), żółty od 90 %, czerwony przy pełnym; w środku obraz planety
    _ring: function(p, S, size, hostile) {
        const R = [20, 15, 10], cs = { m: '#a9b4c2', c: '#6fa8ff', d: '#4fd18f' }; let s = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 52 52">';
        ['m', 'c', 'd'].forEach((k, i) => { const r = R[i], L = 2 * Math.PI * r, f = S[k] ? Math.min(1, S[k].f) : 0, cc = f >= 0.999 ? '#ff5a5a' : f >= 0.9 ? '#f2c14e' : cs[k];
            s += '<circle cx="26" cy="26" r="' + r + '" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="3"/><circle cx="26" cy="26" r="' + r + '" fill="none" stroke="' + cc + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + (L * f * 0.98).toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 26 26)"/>'; });
        return '<span class="rg" style="width:' + size + 'px;height:' + size + 'px">' + s + '</svg>' + (p.img ? '<img class="pi" src="' + this._esc(p.img) + '" alt="">' : '<i class="pi"></i>') + (hostile ? '<span class="dot" title="Wroga flota leci na tę planetę"></span>' : '') + '</span>';
    },
    // [55.256] Planeta / księżyc „w budowie”: ikona z listy gry (budynki) ALBO wpis „W budowie” (badania, stocznia, obrona, FŻ) z czasem w przyszłości
    _ip: function(key) { try { const it = (App.Storage.getMemo(App.Features.Passive.IN_PROD_KEY, null) || {}).items || {}, now = Date.now(); return Object.keys(it).some(k => { const x = it[k]; return x && x.coords === key && (!x.finishAt || x.finishAt > now); }); } catch (_) { return false; } },
    _row: function(p, FB, mode, B, rail) {
        const key = p.coords, bp = !!p.build || this._ip(key), bm = !!(p.moon && (p.moon.build || this._ip(key + 'm'))), S = this._bars(key), E = { o: [], b: [], h: [], t: [] }, fb = FB[key] || E, fm = FB[key + 'm'] || E, hostile = fb.h.length > 0, hostileM = fm.h.length > 0;
        const cid = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '', mcp = p.moon && (String(p.moon.href || '').match(/[?&]cp=(\d+)/) || [])[1];
        const curM = !!(p.moon && (p.moon.cur || (cid && mcp === cid))), curP = !curM && !!(p.cur || (cid && String(p.id) === cid)), isCur = curP || curM;   // bieżąca: klasa z gry albo identyfikator z meta
        const col = { m: '#a9b4c2', c: '#6fa8ff', d: '#4fd18f' };
        const num = k => { const s = S[k]; if (!s) return '<div>—</div>'; const f = Math.min(1, s.f), cl = s.f >= 0.999 ? '#ff5a5a' : s.f >= 0.9 ? '#f2c14e' : col[k];
            return '<div>' + this._f(s.v) + '<i><u style="width:' + Math.round(f * 100) + '%;background:' + cl + '"></u></i></div>'; };
        const chP = this._chips(fb, key, { img: p.img }), chM = this._chips(fm, key + 'm', { img: p.moon && p.moon.img });
        const moon = p.moon ? '<span class="mo' + (curM ? ' on' : '') + (bm ? ' bld' : '') + '">' + (p.moon.img ? '<img src="' + this._esc(p.moon.img) + '" alt="">' : '') + (hostileM ? '<span class="dot" title="Wroga flota leci na księżyc"></span>' : '') + '</span>' : '<span class="mo none"></span>';
        // wiersz = dwie strefy: lewa (planeta, nazwa, surowce) → planeta, prawa (księżyc) → księżyc
        let selG = ''; try { selG = App.GoalPlus && App.GoalPlus._selP ? App.GoalPlus._selP() : ''; } catch (_) { selG = ''; }
        const hasGoal = !!(B && B[key] && B[key].goal) && selG === key, zl = inner => '<a class="zl' + (curP ? ' on' : '') + (hasGoal ? ' gl' : '') + '" href="' + this._esc(p.href) + '" title="' + this._esc(p.name + ' ' + key + ' — przejdź na planetę') + '">' + inner + '</a>';
        const zr = inner => p.moon ? '<a class="zr' + (curM ? ' on' : '') + '" href="' + this._esc(p.moon.href) + '" title="' + this._esc('Księżyc ' + p.name + ' ' + key + ' — przejdź na księżyc') + '">' + inner + '</a>' : '<div class="zr nomoon">' + inner + '</div>';
        const gb = !rail && B && B[key] && B[key].goal ? '<span class="gb">' + B[key].goal + '</span>' : '';   // [55.162] z kolumną lotów cele (🎯) stoją po prawej, jak lista to-do w OGLight
        const fi = (c) => rail ? '' : '<div class="fi">' + c + '</div>';   // bez kolumny lotów: znaczki w panelu
        const att = (fb.h[0] || fm.h[0]) ? '<div class="wn hs">wroga flota: za ' + this._t(Math.min(fb.h[0] ? fb.h[0].left : Infinity, fm.h[0] ? fm.h[0].left : Infinity)) + (fm.h[0] && !fb.h[0] ? ' (na księżyc)' : '') + '</div>' : '';
        const dn = '<div class="nm"><b>' + this._esc(p.name) + '</b><span>' + this._esc(key.replace(/[\[\]]/g, '')) + '</span>' + gb + fi(chP) + '</div>';
        const cur = (isCur ? ' cur' : '') + (hasGoal ? ' gl' : ''), dc = ' data-co="' + this._esc(key) + '"';
        const pl = '<span class="pl' + (curP ? ' on' : '') + (bp ? ' bld' : '') + '">' + (p.img ? '<img src="' + this._esc(p.img) + '" alt="">' : '') + (hostile ? '<span class="dot" title="Wroga flota leci na tę planetę"></span>' : '') + '</span>';
        if (mode === 'o') {
            const FR = App.Storage.get('ogc_planet_resources', {}) || {}, free = k => { const f = (FR[k] || {}).fields; return f && f[1] > 0 ? Math.max(0, f[1] - f[0]) : null; }, fp = free(key), fmo = free(key + 'm'), VS = this._visits(curP ? key : null, curM ? key + 'm' : null), act = (k, fr) => { const ts = VS[k], mn = ts ? Math.floor((Date.now() - ts) / 60000) : null; return mn != null && mn <= 60 ? '<em class="fr ' + (mn <= 15 ? 'g' : 'r') + '" title="Ostatnia wizyta: ' + mn + ' min temu' + (fr != null ? ' · wolnych pól: ' + fr : '') + '">' + mn + '</em>' : ''; }, SM = p.moon ? this._bars(key + 'm') : {};
            const oc = { m: '#dfe6ee', c: '#4fd1e8', d: '#3fd49a' }, gl = { m: '⬢', c: '◆', d: '●' }, nmk = { m: 'Metal', c: 'Kryształ', d: 'Deuter' }, big = k => { const s = S[k]; if (!s) return '<div style="color:' + oc[k] + '"><b class="si" title="' + nmk[k] + ': brak danych o magazynie">' + gl[k] + '</b>0</div>'; const f = Math.min(1, s.f), cl = s.f >= 0.999 ? '#ff5a5a' : s.f >= 0.9 ? '#f2c14e' : col[k], tp = App.PlanetList._tip(nmk[k], s); return '<div style="color:' + oc[k] + '"><b class="si" style="color:' + cl + '" title="' + this._esc(tp) + '">' + gl[k] + '</b>' + this._fo(s.v) + '<i><u style="width:' + Math.round(f * 100) + '%;background:' + cl + '"></u></i></div>'; };   // [55.162] ikonki magazynów: żółta od 90 %, czerwona przy pełnym (dymek: stan, pojemność, za ile pełny)
            const sm = k => { const s = SM[k]; if (!s || !(s.v > 0)) return '<div style="color:' + oc[k] + '">0</div>'; const f = Math.min(1, s.f), cl = s.f >= 0.999 ? '#ff5a5a' : s.f >= 0.9 ? '#f2c14e' : col[k]; return '<div style="color:' + oc[k] + '">' + this._fo(s.v) + '<i><u style="width:' + Math.round(f * 100) + '%;background:' + cl + '"></u></i></div>'; };   // księżyc: pasek dopiero, gdy jest tam ten surowiec
            const opl = '<span class="opl' + (curP ? ' on' : '') + (bp ? ' bld' : '') + '">' + (p.img ? '<img src="' + this._esc(p.img) + '" alt="">' : '') + act(key, fp) + (hostile ? '<span class="dot" title="Wroga flota leci na tę planetę"></span>' : '') + '</span>';
            const omo = p.moon ? '<span class="omo' + (curM ? ' on' : '') + (bm ? ' bld' : '') + '">' + (p.moon.img ? '<img src="' + this._esc(p.moon.img) + '" alt="">' : '') + act(key + 'm', fmo) + (App.Gate ? App.Gate.badge(key + 'm') : '') + (hostileM ? '<span class="dot" title="Wroga flota leci na księżyc"></span>' : '') + '</span><div class="ores sm">' + sm('m') + sm('c') + sm('d') + '</div>' : '';
            return '<div class="r o' + cur + '"' + dc + '>' + zl(opl + '<div class="onm"><b>' + this._esc(p.name) + '</b><span>' + this._esc(key.replace(/[\[\]]/g, '')) + '</span>' + gb + (rail ? '' : '<div class="fi">' + this._arrows(fb, key, false) + this._arrows(fm, key + 'm', true) + '</div>') + '</div><div class="ores">' + big('m') + big('c') + big('d') + '</div>') + zr(omo) + '</div>';
        }
        if (mode === 'a') return '<div class="r' + cur + '"' + dc + '>' + zl(pl + dn + '<div class="res">' + num('m') + num('c') + num('d') + '</div>') + zr(moon + (rail ? '' : '<div class="fb">' + chM + '</div>')) + '</div>';
        if (mode === 'c') return '<div class="r c' + cur + '"' + dc + '>' + zl(this._ring(p, S, 44, hostile) + dn) + zr(moon + (rail ? '' : '<div class="fb">' + chM + '</div>')) + '</div>';
        if (mode === 'd') return '<div class="r d' + cur + (hostile || hostileM ? ' hs' : '') + '"' + dc + '>' + (p.img ? '<span class="bgi" style="background-image:url(' + this._esc(p.img) + ')"></span>' : '') + zl(pl + '<div class="nm"><b>' + this._esc(p.name) + ' <span>' + this._esc(key.replace(/[\[\]]/g, '')) + '</span></b><div class="mc">' + ['m', 'c', 'd'].map(k => '<span style="color:' + col[k] + '">' + (S[k] ? this._f(S[k].v) : '—') + '</span>').join(' ') + '</div>' + (att || (this._warn(S) ? '<div class="wn">' + this._esc(this._warn(S)) + '</div>' : '')) + gb + fi(chP) + '</div>') + zr(moon + (rail ? '' : '<div class="fb">' + chM + '</div>')) + '</div>';
        // b: dwie linie
        const nlOf = f => { const n = [].concat(f.h, f.o, f.b, f.t).sort((a, b) => a.left - b.left)[0]; return n ? '<span class="nr' + (n.hostile ? ' hs' : '') + '">najbliższy ' + this._t(n.left) + '</span>' : ''; }, w = this._warn(S);
        const ln = k => S[k] ? this._f(S[k].v) : '—', wn = att || (w ? '<div class="wn">' + this._esc(w) + '</div>' : '');
        return '<div class="r b' + cur + '"' + dc + '>' + zl(pl + '<div class="nm"><b>' + this._esc(p.name) + ' <span>' + this._esc(key.replace(/[\[\]]/g, '')) + '</span></b><div class="mc">M ' + ln('m') + ' · K ' + ln('c') + ' · D ' + ln('d') + '</div>' + wn + gb + '</div>' + (rail ? '' : '<div class="rt"><div class="fb h">' + chP + '</div>' + nlOf(fb) + '</div>')) + zr(moon + (rail ? '' : '<div class="rt"><div class="fb h">' + chM + '</div>' + nlOf(fm) + '</div>')) + '</div>';
    },
    _tile: function(p, FB, B, rail) {
        const key = p.coords, S = this._bars(key), E = { o: [], b: [], h: [], t: [] }, fb = FB[key] || E, fm = FB[key + 'm'] || E, hostile = fb.h.length > 0, hostileM = fm.h.length > 0;
        const cid = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '', mcp = p.moon && (String(p.moon.href || '').match(/[?&]cp=(\d+)/) || [])[1];
        const curM = !!(p.moon && (p.moon.cur || (cid && mcp === cid))), curP = !curM && !!(p.cur || (cid && String(p.id) === cid));
        const moon = p.moon ? '<a class="tm' + (curM ? ' on' : '') + '" href="' + this._esc(p.moon.href) + '" title="' + this._esc('Księżyc ' + p.name + ' — przejdź na księżyc') + '">' + (p.moon.img ? '<img src="' + this._esc(p.moon.img) + '" alt="">' : '') + (hostileM ? '<span class="dot"></span>' : '') + '</a>' : '';
        const nin = fb.o.length + fb.b.length + fb.t.length + fm.o.length + fm.b.length + fm.t.length;
        let sg = ''; try { sg = App.GoalPlus && App.GoalPlus._selP ? App.GoalPlus._selP() : ''; } catch (_) { sg = ''; }
        const tgl = !!(B && B[key] && B[key].goal), tg = tgl ? '<span class="gb tgb">' + B[key].goal + '</span>' : '';   // 🎯 także w Siatce; złota ramka tylko dla wybranego celu
        return '<div class="tile' + (curP || curM ? ' cur' : '') + (tgl && sg === key ? ' gl' : '') + (hostile || hostileM ? ' hs' : '') + '" data-co="' + this._esc(key) + '"><a class="tz" href="' + this._esc(p.href) + '" title="' + this._esc(p.name + ' ' + key + ' — przejdź na planetę') + '">' + this._ring(p, S, 48, hostile) + '<span class="tn">' + this._esc(p.name) + '</span><span class="tc">' + this._esc(key.replace(/[\[\]]/g, '')) + '</span></a>' + moon + tg + (!rail && nin ? '<span class="fx o tcnt">' + nin + '</span>' : '') + '</div>';
    },
    // kolumna lotów: wiersze wyrównane do wierszy panelu (układy listowe) albo lista najbliższych lotów (Siatka)
    _railHtml: function(L, FB, mode, B) {
        const gbOf = key => B && B[key] && B[key].goal ? '<span class="gb">' + B[key].goal + '</span>' : '';
        if (mode === 'e') {
            const fl = (this._all || []).slice().sort((a, b) => (b.hostile ? 1 : 0) - (a.hostile ? 1 : 0) || a.left - b.left).slice(0, 14), pm = App.PlanetMap;
            return '<div class="rh">Najbliższe loty</div>' + (fl.length ? fl.map(F => { const w = F.hostile ? 'h' : F.f.isReturn ? 'b' : (F.x ? 'o' : 'o'), sym = { h: '!', b: '←', o: '→' }[w];
                return '<div class="fl' + (F.hostile ? ' hs' : '') + '"><span class="fx ' + w + '"><i class="cd"></i>' + sym + '</span><b title="' + this._esc(this._ftxt(F)) + '">' + this._esc(pm._mn(F.f) + ' → ' + (F.dM ? 'M ' : '') + pm._key(F.d)) + '</b><span class="tm2">' + this._t(F.left) + '</span></div>'; }).join('') : '<div class="fl nof">brak lotów</div>');
        }
        if (mode === 'o') return '<div class="rh"></div>' + L.map(p => { const key = p.coords, E = { o: [], b: [], h: [], t: [] }, fb = FB[key] || E, fm = FB[key + 'm'] || E, c = this._arrows(fb, key, false) + this._arrows(fm, key + 'm', true), g = gbOf(key); return '<div class="rrow oa' + (c || g ? ' has' : '') + '" data-co="' + this._esc(key) + '"><span class="ac">' + c + '</span>' + g + '</div>'; }).join('');
        const nlOf = f => { const n = [].concat(f.h, f.o, f.b, f.t).sort((a, b) => a.left - b.left)[0]; return n ? '<span class="nr' + (n.hostile ? ' hs' : '') + '">' + this._t(n.left) + '</span>' : ''; };
        return '<div class="rh">Loty</div>' + L.map(p => { const key = p.coords, E = { o: [], b: [], h: [], t: [] }, fb = FB[key] || E, fm = FB[key + 'm'] || E;
            const c = this._chips(fb, key, { img: p.img }) + this._chips(fm, key + 'm', { img: p.moon && p.moon.img }) + gbOf(key); if (!c) return '<div class="rrow" data-co="' + this._esc(key) + '"></div>';
            const nl = mode === 'b' ? nlOf({ h: fb.h.concat(fm.h), o: fb.o.concat(fm.o), b: fb.b.concat(fm.b), t: fb.t.concat(fm.t) }) : '';
            return '<div class="rrow has" data-co="' + this._esc(key) + '">' + c + nl + '</div>'; }).join('');
    },
    // [55.272] POMIAR NA ŻYWEJ STRONIE: panel dostawał ~90 zmian stylu na sekundę (_align przepisywał styl wierszy kolumny lotów co sekundę, mieszając odczyt i zapis układu) i był przebudowywany od zera (innerHTML) ~3 razy na sekundę przez odliczanie lotów —
    //   to budziło wszystkie obserwatory DOM skryptu i gubiło stuknięcia na telefonie. Teraz: zmiany nanoszone w miejscu (tylko różnice w tekście / atrybutach), a układ liczony raz (najpierw odczyty, potem tylko zmienione zapisy).
    _morph: function(el, html) {
        const t = document.createElement('div'); t.innerHTML = html;
        const same = (a, b) => { if (a.nodeType !== b.nodeType) return false; if (a.nodeType !== 1) return true; if (a.tagName !== b.tagName || a.childNodes.length !== b.childNodes.length) return false; for (let i = 0; i < a.childNodes.length; i++) if (!same(a.childNodes[i], b.childNodes[i])) return false; return true; };
        let ok = el.childNodes.length === t.childNodes.length; if (ok) for (let i = 0; i < el.childNodes.length && ok; i++) ok = same(el.childNodes[i], t.childNodes[i]);
        if (!ok) { el.innerHTML = html; return; }
        const sync = (a, b) => { if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
            const A = a.attributes, B = b.attributes; for (let i = A.length - 1; i >= 0; i--) { const nm = A[i].name; if (!b.hasAttribute(nm)) a.removeAttribute(nm); } for (let i = 0; i < B.length; i++) { if (a.getAttribute(B[i].name) !== B[i].value) a.setAttribute(B[i].name, B[i].value); }
            for (let i = 0; i < a.childNodes.length; i++) sync(a.childNodes[i], b.childNodes[i]); };
        for (let i = 0; i < el.childNodes.length; i++) sync(el.childNodes[i], t.childNodes[i]);
    },
    _align: function(el) {   // wiersze kolumny lotów = położenie i wysokość odpowiadających im wierszy panelu
        const pn = el.querySelector('.pn'), rl = el.querySelector('.rail'); if (!pn || !rl || el.classList.contains('m-e')) return;
        const rows = {}; pn.querySelectorAll('.r[data-co]').forEach(r => { rows[r.getAttribute('data-co')] = r; });
        let h = 0; const W = []; rl.querySelectorAll('.rrow').forEach(rr => { const r = rows[rr.getAttribute('data-co')]; if (!r) { W.push([rr, null]); return; } const ot = r.offsetTop, oh = r.offsetHeight; W.push([rr, (ot + 1) + 'px', oh + 'px']); h = Math.max(h, ot + oh); });   // najpierw wszystkie odczyty układu…
        W.forEach(w => { const s = w[0].style; if (w[1] === null) { if (s.display !== 'none') s.display = 'none'; return; } if (s.display) s.display = ''; if (s.top !== w[1]) s.top = w[1]; if (s.height !== w[2]) s.height = w[2]; });   // …potem tylko zmienione zapisy
        const mh = (h + 2) + 'px'; if (rl.style.minHeight !== mh) rl.style.minHeight = mh;
    },
    css: 'html.ogc-pp-early #planetList,body.ogc-pp-on #planetList{visibility:hidden!important;pointer-events:none!important}'
        + 'html.ogc-pp-early #countColonies,body.ogc-pp-on #countColonies{display:none!important}'   // [55.184] „17/17 Planety” z gry zbędne (licznik jest na belce panelu) — panel stoi na samej górze, jak z OGLight
        + '#ogc-pp{position:absolute;left:auto;right:6px;z-index:1000;display:flex;align-items:flex-start;gap:6px;color:#dce9f6;font:12px Arial,sans-serif}'
        + '#ogc-pp .pn{position:relative;box-sizing:border-box;width:304px;flex:none;background:rgba(9,17,29,.94);border:1px solid #1d3552;border-radius:10px;padding:4px}'
        + '#ogc-pp.rl.m-a .pn{width:252px}#ogc-pp.m-b .pn{width:352px}#ogc-pp.rl.m-b .pn{width:300px}#ogc-pp.m-c .pn{width:236px}#ogc-pp.m-d .pn{width:262px}#ogc-pp.m-e .pn{width:236px}#ogc-pp.m-c:not(.rl) .pn{width:290px}#ogc-pp.m-d:not(.rl) .pn{width:310px}#ogc-pp.m-e:not(.rl) .pn{width:236px}'
        + '#ogc-pp .hd{display:flex;align-items:center;gap:6px;padding:2px 6px 4px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#7f93aa;cursor:pointer}#ogc-pp .hd b{font-weight:700;color:#63e0a1}#ogc-pp .hd span{margin-left:auto}'
        + '#ogc-pp.col .r,#ogc-pp.col .gr,#ogc-pp.col .rail{display:none}'
        // wiersze (a, b, c, d)
        + '#ogc-pp .r{display:flex;align-items:stretch;gap:0;padding:0;border-radius:7px;position:relative;margin:1px 0}#ogc-pp .zl,#ogc-pp .zr{display:flex;align-items:center;gap:7px;padding:4px 5px;color:inherit;text-decoration:none;cursor:pointer;position:relative}#ogc-pp .zl{flex:1;min-width:0;border-radius:7px 0 0 7px}#ogc-pp .zr{gap:4px;padding-left:7px;border-left:1px solid #1d3552;border-radius:0 7px 7px 0;min-width:44px}#ogc-pp .zr.nomoon{cursor:default}#ogc-pp .r.b .zl,#ogc-pp .r.b .zr{align-items:flex-start}#ogc-pp .zl:hover,#ogc-pp a.zr:hover{background:#10203a}#ogc-pp a.zr:hover .mo{box-shadow:0 0 0 2px #6fa8ff}#ogc-pp .r.cur{background:#14304f;box-shadow:inset 0 0 0 1px #3fd8ea}'
        + '#ogc-pp .pl{position:relative;display:block;width:34px;height:34px;border-radius:50%;flex:none;background:#1b3350}#ogc-pp .pl img{width:100%;height:100%;border-radius:50%;display:block}#ogc-pp .pl.on{box-shadow:0 0 0 2px #3fd8ea}#ogc-pp .pl.bld::after,#ogc-pp .mo.bld::after,#ogc-pp .opl.bld::after,#ogc-pp .omo.bld::after{content:"";position:absolute;right:-1px;bottom:-1px;width:8px;height:8px;border-radius:50%;background:#f2c14e;border:1px solid #0b1524;z-index:2;pointer-events:none}'   // [55.256] znaczek budowy także w trybie „o” (.opl / .omo) — tam klasy bld były, ale bez stylu
        + '#ogc-pp .mo{position:relative;display:block;width:20px;height:20px;border-radius:50%;flex:none;background:#2a3444}#ogc-pp .mo img{width:100%;height:100%;border-radius:50%;display:block}#ogc-pp .mo.on{box-shadow:0 0 0 2px #3fd8ea}#ogc-pp .mo.none{background:transparent}'
        + '#ogc-pp .dot{position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:50%;background:#ff5a5a;border:1px solid #0b1524}'
        + '#ogc-pp .nm{flex:1;min-width:0;line-height:1.2}#ogc-pp .r.a .nm,#ogc-pp .m-a .r .nm{flex:0 0 86px}#ogc-pp .m-a .r .res{margin-left:2px}#ogc-pp .nm b{display:block;font-weight:500;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ogc-pp .nm b span,#ogc-pp .nm>span{font-size:10px;color:#7f93aa;font-weight:400}#ogc-pp .nm>span{display:block}'
        + '#ogc-pp .res{display:grid;gap:1px;font:10px/1.15 monospace;text-align:right;min-width:44px}#ogc-pp .res i{display:block;height:2px;border-radius:1px;background:#1b3350}#ogc-pp .res u{display:block;height:100%;border-radius:1px}'
        + '#ogc-pp .fb{display:flex;flex-direction:column;gap:2px;min-width:30px}#ogc-pp .fb.h{flex-direction:row;flex-wrap:wrap;justify-content:flex-end}#ogc-pp .fi{display:flex;flex-wrap:wrap;gap:3px;margin-top:2px}'
        + '#ogc-pp .fx{display:inline-flex;align-items:center;gap:3px;font:700 10px/1 Arial,sans-serif;padding:1px 5px 1px 3px;border-radius:9px;border:1px solid currentColor;background:rgba(10,18,32,.92);white-space:nowrap;cursor:help;text-decoration:none!important}#ogc-pp .fx .cd{width:10px;height:10px;border-radius:50%;display:inline-block;background:#8a8f98;object-fit:cover;flex:none}'
        + '#ogc-pp .fx.o{color:#63e0a1}#ogc-pp .fx.b{color:#6fa8ff}#ogc-pp .fx.t{color:#ffd24a}#ogc-pp .fx.h{color:#ff6b6b}'
        + '#ogc-pp .mc{font:10px monospace;color:#a9b4c2;margin-top:2px}#ogc-pp .wn{font-size:10px;color:#f2c14e;margin-top:1px}#ogc-pp .wn.hs{color:#ff6b6b}'
        + '#ogc-pp .rt{display:flex;flex-direction:column;align-items:flex-end;gap:3px}#ogc-pp .nr{font:10px monospace;color:#6fa8ff}#ogc-pp .nr.hs{color:#ff6b6b}'
        + '#ogc-pp .gb{display:inline-flex;gap:2px;margin-top:2px}#ogc-pp .gb .ogc-gpb{font-size:11px;padding:1px 5px}html.ogc-mobile #ogc-pp .gb .ogc-gpb{position:relative}html.ogc-mobile #ogc-pp .gb .ogc-gpb::after{content:"";position:absolute;inset:-14px -10px}'
        // o: jak OGLight
        + '#ogc-pp .m-o .pn,#ogc-pp.m-o .pn{background:rgba(8,12,20,.82);border-color:#232d3d;width:248px}#ogc-pp.m-o:not(.rl) .pn{width:312px}'
        + '#ogc-pp .otb{display:flex;align-items:center;gap:2px;padding:4px 6px;color:#8fa3b8}#ogc-pp .otb a{display:inline-flex;align-items:center;justify-content:center;width:30px;height:28px;border-radius:7px;color:#8fa3b8;border:1px solid transparent;cursor:pointer;position:relative}#ogc-pp .otb a:hover{background:#16212f;color:#e6f1fb}#ogc-pp .otb a svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}#ogc-pp .otb .sp1{width:1px;height:18px;background:#232d3d;margin:0 3px}#ogc-pp .otb .otc{margin-left:auto;margin-right:4px;font-size:11px;color:#9fb4c9;white-space:nowrap}#ogc-pp .otb a.rfb.run{color:#3fd8ea;border-color:#3fd8ea;background:#0d2a33}#ogc-pp .otb a.rfb.run svg{animation:ogcpp-sp 1s linear infinite}#ogc-pp .otb a.rfb.run:after{content:\"\";position:absolute;inset:-3px;border-radius:9px;border:1px solid #3fd8ea;animation:ogcpp-pl 1.2s ease-out infinite;pointer-events:none}#ogc-pp .otb a.rfb.ok{color:#3fd48a;border-color:#3fd48a}#ogc-pp .opg{height:2px;margin:0 8px 4px;background:#16212f;border-radius:1px;overflow:hidden}#ogc-pp .opg u{display:block;width:35%;height:100%;background:#3fd8ea;animation:ogcpp-sl 1.1s ease-in-out infinite}@keyframes ogcpp-sp{to{transform:rotate(360deg)}}@keyframes ogcpp-pl{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.35)}}@keyframes ogcpp-sl{0%{margin-left:-35%}100%{margin-left:100%}}'
        // telefon: większe pola dotyku w belce ikon, zawijanie w rzędy
        + 'html.ogc-mobile #ogc-pp .otb{display:grid;grid-template-columns:repeat(5,minmax(0,1fr)) auto;gap:3px;padding:6px;max-width:100%;box-sizing:border-box;align-items:center}   /* [55.269] telefon: 5 ikon w jednym rzędzie, równo na całą szerokość panelu (wcześniej zawijały się po 4) */html.ogc-mobile #ogc-pp .otb a{width:100%;min-width:0;height:44px;border-radius:10px;font-size:13px}html.ogc-mobile #ogc-pp .otb a svg{width:24px;height:24px}html.ogc-mobile #ogc-pp .otb .sp1{height:28px;margin:0 4px}html.ogc-mobile #ogc-pp .otb .otc{font-size:12px;min-height:44px;display:inline-flex;align-items:center;white-space:nowrap;margin:0 2px 0 4px}'
        + '#ogc-pp .r.o{margin:2px 0;gap:4px;height:50px}#ogc-pp .r.o .zl{background:linear-gradient(90deg,#1c2535,#131b29);border:1px solid #232d3d;border-radius:6px;padding:2px 6px 2px 2px;gap:5px}#ogc-pp .r.o .zr{background:linear-gradient(90deg,#161e2c,#101722);border:1px solid #232d3d;border-radius:6px;padding:2px 6px 2px 2px;gap:4px;width:auto;min-width:0;flex:none;box-sizing:border-box}#ogc-pp .r.o.cur{background:none;box-shadow:none}#ogc-pp .r.gl:not(.o){box-shadow:inset 0 0 0 1px #f2b84a;background:rgba(242,184,74,.10)}#ogc-pp .tile.gl{border-color:#f2b84a;box-shadow:0 0 0 1px rgba(242,184,74,.6)}#ogc-pp .tile .tgb{position:absolute;left:3px;top:3px;margin:0}#ogc-pp .r.o .zl.gl{border-color:#f2b84a;box-shadow:inset 0 0 0 1px rgba(242,184,74,.55)}#ogc-pp .r.o .zl.on,#ogc-pp .r.o .zr.on{border-color:#3fd8ea;box-shadow:inset 0 0 0 1px rgba(63,216,234,.5)}#ogc-pp .r.o .zl.on.gl{border-color:#f2b84a;box-shadow:inset 0 0 0 1px #f2b84a}'
        + '#ogc-pp .opl{position:relative;display:block;width:40px;height:40px;flex:none}#ogc-pp .opl img{width:100%;height:100%;border-radius:50%;display:block}#ogc-pp .opl.on{filter:drop-shadow(0 0 3px #3fd8ea)}#ogc-pp .omo{position:relative;display:block;width:26px;height:26px;flex:none}#ogc-pp .omo img{width:100%;height:100%;border-radius:50%;display:block}'
        + '#ogc-pp .fr{position:absolute;left:-1px;bottom:-2px;font:700 10px/1 Arial,sans-serif;font-style:normal;padding:1px 4px 1px 2px;border-radius:0 8px 0 4px;background:rgba(6,10,16,.92);text-shadow:0 0 2px #000}#ogc-pp .fr.g{color:#3fd49a}#ogc-pp .fr.r{color:#ff6b6b}'
        + '#ogc-pp .onm{flex:1;min-width:0;line-height:1.1}#ogc-pp .onm b{display:block;font:700 11px Arial,sans-serif;color:#a9c4ff;text-shadow:0 0 3px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ogc-pp .onm>span{display:block;font:700 12px Arial,sans-serif;color:#fff;text-shadow:0 0 3px #000}'
        + '#ogc-pp .r.o .ores{font:700 10px/11px Arial,sans-serif;min-width:54px;display:flex;flex-direction:column;justify-content:center;gap:1px}#ogc-pp .r.o .ores>div{position:relative;padding-left:10px}#ogc-pp .r.o .ores .si{position:absolute;left:0;top:1px;font-size:8px;font-weight:400;cursor:help}#ogc-pp .r.o .ores.sm>div{padding-left:0}#ogc-pp .r.o .ores small{font-size:8px;margin-left:1px;opacity:.9}#ogc-pp .r.o .ores.sm{min-width:20px;font-size:10px}#ogc-pp .r.o .ores i{display:block;height:3px;margin-top:1px;border-radius:2px;background:rgba(255,255,255,.09);overflow:hidden}#ogc-pp .r.o .ores u{display:block;height:100%;border-radius:2px}'
        + '#ogc-pp .fx.ag{border:0;background:none;padding:0;font:700 13px/1 Arial,sans-serif;gap:2px}#ogc-pp .fx.ag small{font-size:9px;margin-left:1px;opacity:.85}#ogc-pp .fx.ag .mn{display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:3px;background:radial-gradient(circle at 35% 35%,#e3e9f1,#8e9bb0);box-shadow:inset -2px -1px 0 rgba(10,16,28,.55);flex:none}#ogc-pp .fx.ag.o{color:#2ecc71}#ogc-pp .fx.ag.t{color:#6fa8ff}#ogc-pp .fx.ag.b{color:#dfe6ee}#ogc-pp .fx.ag.h{color:#ff5a5a}#ogc-pp .rrow.oa{flex-direction:row;flex-wrap:nowrap;align-items:center;gap:6px;border-left:0;padding-left:4px}#ogc-pp .rrow.oa .ac{display:flex;flex-direction:column;align-items:flex-start}#ogc-pp .rail .gb{margin-top:0}'
        // c: Orbita
        + '#ogc-pp .rg{position:relative;display:block;flex:none}#ogc-pp .rg svg{position:absolute;left:0;top:0}#ogc-pp .rg .pi{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:#1b3350}'
        + '#ogc-pp .r.c .zl,#ogc-pp .r.c .zr{padding-top:3px;padding-bottom:3px}'
        // d: Szklane karty
        + '#ogc-pp .r.d{overflow:hidden;border:1px solid #1d3552;margin:3px 0}#ogc-pp .r.d .bgi{position:absolute;inset:-14px;background-size:cover;background-position:center;filter:blur(14px) saturate(1.3);opacity:.5;pointer-events:none}#ogc-pp .r.d .zl,#ogc-pp .r.d .zr{background:transparent}#ogc-pp .r.d .zr{background:rgba(8,14,26,.5)}#ogc-pp .r.d .mc span{margin-right:5px}#ogc-pp .r.d .mc{font-size:12px}'
        + '#ogc-pp .r.d.hs{border-color:#ff5a5a;animation:ogcpp-pu 1.4s ease-in-out infinite}@keyframes ogcpp-pu{0%,100%{box-shadow:0 0 0 0 rgba(255,90,90,0)}50%{box-shadow:0 0 12px 1px rgba(255,90,90,.55)}}'
        // e: Siatka
        + '#ogc-pp .gr{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}#ogc-pp .tile{position:relative;text-align:center;border-radius:9px;background:#0f1b2e;border:1px solid #1b3350}#ogc-pp .tile.cur{border-color:#3fd8ea;background:#14304f}#ogc-pp .tile.hs{border-color:#ff5a5a;animation:ogcpp-pu 1.4s ease-in-out infinite}'
        + '#ogc-pp .tz{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px 4px;color:inherit;text-decoration:none}#ogc-pp .tz:hover{background:#10203a;border-radius:9px}#ogc-pp .tn{font-size:10px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ogc-pp .tc{font-size:9px;color:#7f93aa}'
        + '#ogc-pp .tm{position:absolute;right:3px;top:3px;width:15px;height:15px;border-radius:50%;background:#2a3444;display:block}#ogc-pp .tm img{width:100%;height:100%;border-radius:50%;display:block}#ogc-pp .tm.on{box-shadow:0 0 0 2px #3fd8ea}#ogc-pp .tm:hover{box-shadow:0 0 0 2px #6fa8ff}#ogc-pp .tcnt{position:absolute;left:3px;top:3px;padding:1px 4px}'
        // kolumna lotów
        + '#ogc-pp .rail{position:relative;width:158px;flex:none}#ogc-pp.m-e .rail{width:210px;background:rgba(9,17,29,.94);border:1px solid #1d3552;border-radius:10px;padding:4px}#ogc-pp .rh{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#7f93aa;height:20px;line-height:20px;padding-left:6px}'
        + '#ogc-pp .rrow{position:absolute;left:0;right:0;display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding-left:7px;border-left:2px dotted transparent;box-sizing:border-box;overflow:hidden}#ogc-pp .rrow.has{border-left-color:#1d3552}'
        + '#ogc-pp .fl{display:flex;align-items:center;gap:5px;padding:4px 6px;border-radius:7px;background:#0a1220;border:1px solid #1d3552;margin-bottom:3px;font-size:10px}#ogc-pp .fl.hs{border-color:#ff5a5a}#ogc-pp .fl b{font-weight:500;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:help}#ogc-pp .fl .tm2{font:10px monospace;color:#9fb4c9}#ogc-pp .fl.nof{color:#7f93aa}'
        + '#ogc-pp .rcp{margin:6px 0 2px;padding:6px 6px;border-radius:5px;background:linear-gradient(#293746,#212a36 8px,#171c25);border:1px solid #1d2b3b}#ogc-pp .rcp .rr{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:6px;height:24px;font-variant-numeric:tabular-nums}#ogc-pp .rcp .rr i{display:flex;width:28px;height:18px;color:var(--c)}#ogc-pp .rcp .rr i svg{width:18px;height:18px}#ogc-pp .rcp .rr b{text-align:right;font:700 12px Arial,sans-serif;color:var(--c)}#ogc-pp .rcp .rr span{min-width:58px;text-align:right;font:11px Arial,sans-serif;color:#7fa0c8}#ogc-pp .rcp small{font-size:9px;margin-left:1px;opacity:.8}body.ogc-pp-on #bannerskyscrapercomponent{position:relative}.rcp .rr .gi{display:block;width:28px;height:18px;background:center/28px auto no-repeat}.rcp .m .gi{background-image:url(https://gf2.geo.gfsrv.net/cdn1c/4230ff01e100a38a72dadfa7de0661.png)}.rcp .c .gi{background-image:url(https://gf1.geo.gfsrv.net/cdn65/596ba85baa74145390e04f7428d93e.png)}.rcp .d .gi{background-image:url(https://gf1.geo.gfsrv.net/cdnc0/7a7bf2b8edcd74ebafe31dfbae14aa.png)}#ogc-pp .rcp .m{--c:#a9b4c2}#ogc-pp .rcp .c{--c:#6fa8ff}#ogc-pp .rcp .d{--c:#4fd18f}#ogc-pp .rcp .u{--c:#e6f1fb}#ogc-pp .rcp .u i{font:700 11px Arial,sans-serif;align-items:center}#ogc-pp .rcp .u em{font-style:normal}#ogc-pp.col .rcp{display:none}'
        + '@media (max-width:900px){#ogc-pp .pn{width:260px!important}}',
    _top: function() { const v = parseInt(App.Storage.getRaw(this.TOP_KEY, ''), 10); return isFinite(v) && v > 0 ? v : 150; },
    // panel stoi tam, gdzie lista planet z gry (przy treści gry), a nie przy krawędzi okna; bez zapisu — tuż za prawą krawędzią treści gry
    _place: function() {
        const el = document.getElementById('ogc-pp'); if (!el) return; let dx = parseInt(App.Storage.getRaw(this.DX_KEY, ''), 10), cw = document.documentElement.clientWidth || window.innerWidth, mob = document.documentElement.classList.contains('ogc-mobile') || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches), left = isFinite(dx) && !mob ? cw / 2 + dx : NaN, live = false;   // [55.249] telefon: szerokość okna (clientWidth) rośnie razem z panelem wystającym w prawo, więc położenie „od środka okna” uciekało w prawo w pętli — na telefonie kotwica to prawa krawędź treści gry
        // [55.169] bieżące położenie ukrytej (visibility) listy z gry — ona układa się razem ze stroną, więc panel idzie za treścią gry przy zmianie rozmiaru okna i przewijaniu w poziomie
        try { const pl = document.getElementById('planetList'), rc = pl && pl.getBoundingClientRect(); if (rc && rc.width > 20 && rc.height > 40 && rc.left > 100 && rc.left < cw) { left = rc.left; live = true; } } catch (_) { /* brak listy */ }
        if (!isFinite(left)) { let r = 0; ['#contentWrapper', '#middle', '#inhalt', '#content'].forEach(s => { const e = document.querySelector(s); if (e) r = Math.max(r, e.getBoundingClientRect().right); }); if (r > 200) left = r + 14; }
        if (!isFinite(left)) { el.style.left = 'auto'; el.style.right = '6px'; return; }
        const w = el.offsetWidth || 300; left = Math.max(0, live || mob ? left : Math.min(left, cw - w - 6)) + (window.pageXOffset || 0); el.style.left = Math.round(left) + 'px'; el.style.right = 'auto';
    },
    _measure: function() {   // położenie od góry i od środka okna: tam, gdzie stała lista planet z gry (zapamiętane na kolejne wejścia)
        try { const pl = document.getElementById('planetList'); if (pl) { const r = pl.getBoundingClientRect(); const ty = r.top + (window.pageYOffset || 0); if (r.height > 40 && ty > 0 && ty < 600) App.Storage.setRaw(this.TOP_KEY, String(Math.round(ty))); if (r.width > 20 && r.left > 200 && r.left < window.innerWidth) App.Storage.setRaw(this.DX_KEY, String(Math.round(r.left - (document.documentElement.clientWidth || window.innerWidth) / 2))); } } catch (_) { /* brak listy */ }
    },
    render: function() {
        const mode = this.mode(); let el = document.getElementById('ogc-pp');
        // [55.252] telefon: panel przebudowywał się co sekundę (odliczania), więc przy dotyku / zbliżeniu cele (np. księżyc) znikały spod palca, a ekran „skakał” — przy dotyku (i 0,6 s po) oraz przy zbliżeniu odświeżamy najwyżej co 8 s
        if (el && el.dataset.h) { const vv = window.visualViewport; if (this._freeze && Date.now() < this._freeze) return; if (vv && vv.scale > 1.03 && this._rt && Date.now() - this._rt < 8000) return; }
        this._rt = Date.now();
        if (this._hold && Date.now() < this._hold && el && el.dataset.h && el.dataset.w === '1') { try { if (this.railOn()) this._align(el); } catch (_) { /* bez wyrównania */ } return; }   // [55.167] tuż po starcie zostaje gotowy obraz z pamięci (bez przebudowy na oczach)
        if (mode === 'gra') { if (el) el.remove(); document.body.classList.remove('ogc-pp-on'); document.documentElement.classList.remove('ogc-pp-early'); return; }
        { const st = document.getElementById('ogc-pp-css'); if (!st) { const n = document.createElement('style'); n.id = 'ogc-pp-css'; n.textContent = this.css; (document.head || document.documentElement).appendChild(n); } else if (st.textContent !== this.css) st.textContent = this.css;
            if (!this._cssSv) { this._cssSv = 1; try { if (App.Storage.getRaw('ogc_pp_css', '') !== this.css) App.Storage.setRaw('ogc_pp_css', this.css); } catch (_) { /* brak miejsca */ } } }   // CSS w pamięci: etap „pre” rysuje panel zanim ruszy reszta skryptu
        this._measure(); document.body.classList.add('ogc-pp-on'); document.documentElement.classList.add('ogc-pp-early');
        if (!el) { el = document.createElement('div'); el.id = 'ogc-pp'; document.body.appendChild(el); }
        if (el.dataset.w !== '1') { el.dataset.w = '1';
            el.addEventListener('pointerdown', () => { this._freeze = Date.now() + 3000; }, true); el.addEventListener('pointerup', () => { this._freeze = Date.now() + 700; }, true); el.addEventListener('pointercancel', () => { this._freeze = Date.now() + 300; }, true); el.addEventListener('click', () => { this._freeze = 0; }, true);
            el.addEventListener('click', ev => { const fx = ev.target.closest && ev.target.closest('.fx[data-fk]'); if (fx) { ev.preventDefault(); ev.stopPropagation(); this._fpop(fx); return; } const pk = ev.target.closest && ev.target.closest('a[href*="cp="]'); if (pk && this._fleetPick(pk, ev)) { ev.preventDefault(); ev.stopPropagation(); return; } const oa = ev.target.closest && ev.target.closest('[data-oa]'); if (oa) { ev.preventDefault(); this._oact(oa.getAttribute('data-oa')); return; } if (ev.target.closest && ev.target.closest('.gb')) { ev.preventDefault(); return; } if (ev.target.closest && ev.target.closest('.hd')) { const c = !el.classList.contains('col'); el.classList.toggle('col', c); App.Storage.setRaw(this.COL_KEY, c ? 'true' : 'false'); } });
            el.addEventListener('mouseover', ev => { const f = ev.target.closest && ev.target.closest('.fx[data-fk]'); if (f) f.title = this._tip(f.getAttribute('data-fk'), f.getAttribute('data-fw')); }); }
        const rail = this.railOn(), L = this.list(); let B = null; try { B = App.GoalPlus && App.GoalPlus.planetBadges ? App.GoalPlus.planetBadges() : null; } catch (_) { B = null; }
        const FB = this.flightsBy(); this._fb = FB;
        const nf = Object.keys(FB).reduce((a, k) => a + FB[k].o.length + FB[k].b.length + FB[k].t.length, 0), nh = Object.keys(FB).reduce((a, k) => a + FB[k].h.length, 0);
        const hd = '<div class="hd"><b>Planety</b> ' + L.length + (nh ? ' · <b style="color:#ff6b6b">wrogie ' + nh + '</b>' : '') + '<span>' + (nf ? 'loty ' + nf : '') + ' ▾</span></div>';
        const I = n => this._ico(n), rfc = this._rfCls(), nhs = nh ? ' · <b style="color:#ff6b6b" title="Wrogie floty">⚠' + nh + '</b>' : '';
        // [55.205] kolejność przycisków: wyślij ekspedycje · zbierz (jak kafelki pulpitu) · analiza konta · tagi · odśwież
        const tb = '<div class="otb"><a data-oa="exprun" title="Wyślij ekspedycje (jak kafelek na pulpicie; ustawienia pod ⚙ na kafelku)">' + I('exp') + '</a><a data-oa="colrun" title="Zbierz surowce na planetę docelową (jak kafelek na pulpicie)">' + I('col') + '</a><a data-oa="acc" title="Analiza konta">' + I('acc') + '</a><a data-oa="tags" title="Tagi planet (historia, przypięci gracze)">' + I('tag') + '</a>'
            + '<a data-oa="ref" class="rfb' + rfc + '" title="' + (rfc.indexOf('run') >= 0 ? 'Odświeżanie Imperium…' : 'Odśwież Imperium (stany, kolejki)') + '">' + I(rfc.indexOf('ok') >= 0 ? 'ok' : 'ref') + '</a><span class="otc" title="Planety: masz / możliwe (Astrofizyka)">' + (() => { try { const el = document.querySelector('#countColonies'), m = el ? String(el.textContent || '').replace(/\s/g, '').match(/(\d+)\/(\d+)/) : null, sv = App.Storage.get('ogc_amort_cols', null) || {}; return m ? m[1] + '/' + m[2] : (sv.max ? L.length + '/' + sv.max : String(L.length)); } catch (_) { return String(L.length); } })() + '</span></div>' + (rfc.indexOf('run') >= 0 ? '<div class="opg"><u></u></div>' : '');
        const body = mode === 'e' ? '<div class="gr">' + L.map(p => this._tile(p, FB, B, rail)).join('') + '</div>' : L.map(p => this._row(p, FB, mode, B, rail)).join('');
        let html = '<div class="pn">' + (mode === 'o' ? tb : hd) + body + this._recap() + '</div>' + (rail ? '<div class="rail">' + this._railHtml(L, FB, mode, B) + '</div>' : '');
        const cls = 'm-' + mode + (rail ? ' rl' : '') + (mode !== 'o' && App.Storage.getRaw(this.COL_KEY, 'false') === 'true' ? ' col' : '');   // [55.182] w trybie „o” brak przycisku zwijania → nigdy nie zwinięty
        if (this._boot) { const b = this._boot; this._boot = null; if (b.c === cls && b.h) html = b.h; else this._hold = 0; }   // pierwszy rysunek = zapamiętany panel (instant)
        if (el.className !== cls) el.className = cls; el.style.top = this._top() + 'px';
        if (el.dataset.h !== html) { el.dataset.h = html; this._morph(el, html); }
        this._place(); if (rail) this._align(el); try { this._banner(el); } catch (_) { /* baner zostaje */ }
        { const sg = cls + '\u0001' + (el.getAttribute('style') || '') + '\u0001' + this._ck() + '\u0001' + html;   // [55.215] tanie porównanie co sekundę; JSON.stringify i zapis tylko po zmianie
            if (sg !== this._sg && (!this._hold || Date.now() >= this._hold)) { this._sg = sg; const sv = JSON.stringify({ c: cls, h: html, s: el.getAttribute('style') || '', k: this._ck(), i: this._ids(L) }); if (sv !== this._sv) { this._sv = sv; this._svFlushLater(); } } }   // [55.253] zapis ~30 kB do localStorage co sekundę (synchroniczny dysk) mulił telefon — teraz najwyżej raz na 20 s + przy zamknięciu / ukryciu karty; pamięć dla etapu „pre” (HTML + styl położenia)
    },
    // [55.222] Na stronie floty, gdy są już wybrane statki: klik planety / księżyca w panelu ustawia CEL wysyłki (np. fleet save) zamiast przenosić na tę planetę. Ctrl / Shift / środkowy przycisk = zwykłe przejście.
    _fleetPick: function(a, ev) {
        try {
            if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.button) return false; if (!/component=fleetdispatch/i.test(location.search)) return false;
            const fd = App.GoalPlus && App.GoalPlus._fd(); if (!fd || !fd.targetPlanet || !(fd.shipsToSend || []).some(s => s.number > 0)) return false;
            const cp = (String(a.getAttribute('href') || '').match(/[?&]cp=(\d+)/) || [])[1]; if (!cp) return false;
            let co = null, ty = 1; (this.list() || []).forEach(p => { const mc = p.moon && (String(p.moon.href || '').match(/[?&]cp=(\d+)/) || [])[1]; if (String(p.id) === cp) { co = p.coords; ty = 1; } else if (mc === cp) { co = p.coords; ty = 3; } });
            const m = /(\d+):(\d+):(\d+)/.exec(String(co || '')); if (!m) return false;
            const g = +m[1], s = +m[2], ps = +m[3]; try { const mk = App.Storage.get(App.Keys.MARK_KEY, null); if (mk && mk.k === '[' + g + ':' + s + ':' + ps + ']' && mk.t === (ty === 3 ? 3 : 1) && Date.now() - (mk.ts || 0) > 1500) { App.Keys.clearTarget(); try { App.GoalPlus._note('🎯 Cel floty zdjęty'); } catch (_) { /* bez komunikatu */ } return true; } } catch (_) { /* bez zdejmowania */ }   // [55.264] ponowny klik w zaznaczony cel zdejmuje zaznaczenie   // [55.222] jak w grze: pola #galaxy/#system/#position → updateTarget() czyta je do targetPlanet; typ przez setTargetType; refreshTarget() odświeża przyciski i dystans
            [['galaxy', g], ['system', s], ['position', ps]].forEach(z => { const i = document.getElementById(z[0]); if (i) i.value = z[1]; });
            if (typeof fd.setTargetType === 'function') fd.setTargetType(ty, true); else fd.targetPlanet.type = ty;
            if (typeof fd.updateTarget === 'function') fd.updateTarget(); else { fd.targetPlanet.galaxy = g; fd.targetPlanet.system = s; fd.targetPlanet.position = ps; }
            fd.targetPlanet.type = ty; if (typeof fd.refreshTarget === 'function') fd.refreshTarget();
            try { App.Keys.markTarget(g, s, ps, ty); } catch (_) { /* bez ramki */ } try { App.GoalPlus._note('🎯 Cel floty: ' + co + (ty === 3 ? ' (księżyc)' : '')); } catch (_) { /* bez komunikatu */ }
            return true;
        } catch (e) { App.Logger.error('PlanetPanel.fleetPick', e); return false; }
    },    // [55.233] baner reklamowy chowa się pod szerokim panelem planet → przesuń go w prawo dokładnie o nakładkę (+8 px), a gdy panelu nie ma, wróć na miejsce
    _banner: function(el) {
        const b = document.getElementById('bannerskyscrapercomponent'); if (!b) return; const cur = parseFloat(b.style.left) || 0, r = b.getBoundingClientRect(); if (!(r.width > 0)) return;
        const pr = el && el.getBoundingClientRect(), nat = r.left - cur, need = pr && pr.width > 0 && pr.right > nat ? Math.round(pr.right + 8 - nat) : 0;
        if (Math.abs(need - cur) > 2) b.style.left = need + 'px';
    },
    _oact: function(a) {   // pasek ikon trybu „jak OGLight”
        try { if (a === 'map') { const b = document.getElementById('ogc-map-btn-tb'); if (b) b.click(); else if (App.PlanetMap) App.PlanetMap.show(); }
            else if (a === 'tags') { if (App.GalTags) App.GalTags.openList(); }
            else if (a === 'acc') { if (App.UI.openAccountPopup) App.UI.openAccountPopup(); }
            else if (a === 'expcfg') { const dl = document.getElementById('ogc-dash-dlg'); if (dl && dl.querySelector('#ogc-ex-ship')) dl.remove(); else if (App.Dash) App.Dash.expDialog(); }   // [55.175] drugi klik zamyka okno (przełącznik) — wcześniej otwierał to samo okno od nowa i wyglądało, że nic się nie dzieje
            else if (a === 'exprun') { if (App.Dash) App.Dash.expRun(); }
            else if (a === 'colrun') { if (App.Dash) App.Dash.colRun(); }
            else if (a === 'exps') { if (App.Dash) App.Dash._btn('ogc-expe-btn-tb'); }
            else if (a === 'emp') location.href = App.Checklist._empireUrl();
            else if (a === 'ref') { if (this._rf === 'run') return; const P = App.Features.Passive; this._rf = 'run'; this.apply();   // [55.174] animowany przycisk: kręci się, dopóki trwa odświeżanie, potem zielony błysk
                const done = () => { this._rf = 'ok'; try { App.UI.renderStats(); } catch (_) { /* odśw. */ } this.apply(); setTimeout(() => { this._rf = ''; this.apply(); }, 1800); };
                Promise.resolve(P.fetchEmpireResources(true)).then(done, done); }
            else if (a === 'keys') { if (App.Keys) App.Keys.open(); }
            else if (a === 'lim') { if (App.Limiters) App.Limiters.open(); }
            else if (a === 'col') { const el = document.getElementById('ogc-pp'), c = !el.classList.contains('col'); el.classList.toggle('col', c); App.Storage.setRaw(this.COL_KEY, c ? 'true' : 'false'); }
        } catch (e) { App.Logger.error('PlanetPanel.oact', e); }
    },
    // Lista z gry znika już przy starcie skryptu (klasa na <html> + style), a panel rysuje się od razu z pamięci — bez mrugania
    early: function() {
        try { if (this.mode() === 'gra') return;
            if (!document.getElementById('ogc-pp-css')) { const st = document.createElement('style'); st.id = 'ogc-pp-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            document.documentElement.classList.add('ogc-pp-early');
            try { const o = JSON.parse(App.Storage.getRaw('ogc_pp_html', '') || 'null'); if (o && o.h && o.c && o.k === this._ck()) { this._boot = o; this._hold = Date.now() + 1000; } } catch (_) { this._boot = null; }
            const go = () => this.apply(); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
        } catch (_) { /* start bez panelu */ }
    },
    _ids: function(L) { const o = {}; (L || []).forEach(p => { if (p.id) o[p.id] = [p.coords, 'p']; const mc = p.moon && (String(p.moon.href || '').match(/[?&]cp=(\d+)/) || [])[1]; if (mc) o[mc] = [p.coords, 'm']; }); return o; },   // id ciała → [współrzędne, p/m] dla etapu „pre”
    _ico: function(n) { const P = this._P || (this._P = {"map":"<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z\"/><path d=\"M9 4v14M15 6v14\"/>","acc":"<circle cx=\"7\" cy=\"7\" r=\"3\"/><path d=\"M4 20v-6M9 20v-6M14 20V10M19 20V6\"/>","exp":"<path d=\"M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9z\"/><circle cx=\"12\" cy=\"10\" r=\"1.6\"/><path d=\"M9 15l-3 4 4-1M15 15l3 4-4-1\"/>","sta":"<circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 4v5\"/>","ref":"<path d=\"M20 11a8 8 0 1 0-2.3 6.3\"/><path d=\"M20 4v7h-7\"/>","ok":"<path d=\"M5 12l5 5 9-10\"/>","key":"<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M7 10h.01M11 10h.01M15 10h.01M7 14h10\"/>","chv":"<path d=\"M6 9l6 6 6-6\"/>","col":"<path d=\"M5 4v7a7 7 0 0 0 14 0V4h-4v7a3 3 0 0 1-6 0V4z\"/><path d=\"M5 8h4M15 8h4\"/>","tag":"<path d=\"M3 12V4h8l9 9-8 8z\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.3\"/>","lim":"<path d=\"M4 7h10M18 7h2M4 17h2M10 17h10\"/><circle cx=\"16\" cy=\"7\" r=\"2\"/><circle cx=\"8\" cy=\"17\" r=\"2\"/>"}); return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>'; },
    _rfCls: function() { let busy = false; try { busy = !!(App.Features.Passive && App.Features.Passive._empireFetching); } catch (_) { busy = false; } return this._rf === 'ok' ? ' ok' : (this._rf === 'run' || busy) ? ' run' : ''; },   // stan przycisku odświeżania (także przy odświeżeniu automatycznym po zalogowaniu)
    _ck: function() { const g = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || ''; return g('ogame-planet-id') + ':' + g('ogame-planet-type'); },   // klucz bieżącego ciała (planeta / księżyc)
    // [55.164] licznik „ostatnia wizyta” jak w OGL: minuty od ostatniego pobytu na planecie / księżycu (zielony 0–15, czerwony 16–60, powyżej 60 min brak)
    _visits: function(kp, km) {
        let V = {}; try { V = App.Storage.get('ogc_pp_visit', {}) || {}; } catch (_) { V = {}; }
        const now = Date.now(); let ch = false;
        [kp, km].forEach(k => { if (k && (!V[k] || now - V[k] > 20000)) { V[k] = now; ch = true; } });
        if (ch) { Object.keys(V).forEach(k => { if (now - V[k] > 3 * 3600000) delete V[k]; }); try { App.Storage.set('ogc_pp_visit', V); } catch (_) { /* brak miejsca */ } }
        return V;
    },
    apply: function() { try { this.render(); } catch (e) { App.Logger.error('PlanetPanel.render', e); } },
    setup: function() {
        try {
            this.apply();
            setInterval(() => { if (document.hidden || this.mode() === 'gra') return; this.apply(); }, 1000);   // odliczanie (B, lista lotów) co sekundę; gdy nic się nie zmieniło, DOM nie jest ruszany
            document.addEventListener('change', ev => { const s = ev.target; if (!s) return; if (s.id === 'ogc-set-pp') this.setMode(s.value); else if (s.id === 'ogc-set-ppr') this.setRail(!!s.checked); }, true);
            window.addEventListener('resize', () => { if (this.mode() !== 'gra') this.apply(); });
            const pl = document.getElementById('planetList'); if (pl) { let pend = false; new MutationObserver(() => { if (this.mode() === 'gra' || pend) return; pend = true; setTimeout(() => { pend = false; this.apply(); }, 400); }).observe(pl, { childList: true, subtree: true }); }   // gra / OGL dorysowały listę → odśwież dane
        } catch (e) { App.Logger.error('PlanetPanel.setup', e); }
    }
};
App.PlanetPanel.early();
