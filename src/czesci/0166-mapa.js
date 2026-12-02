// ============================================================
// [55.031] MAPA PLANET — graficzna mapa imperium (okno #ogc-map, przycisk „Mapa” w zakładce Teraz)
//   • planety = kółka ułożone wg współrzędnych; filtr: wszystkie galaktyki albo jedna
//   • loty = kreski źródło → cel z samolocikiem i postępem (informacja o locie tylko na kresce)
//   • kółko pokazuje tylko to, co się buduje / bada na planecie (🏗 / 🔬 z czasem) i cele 🎯
//   • klik w planetę = karta: surowce, kolejki, skróty do gry (Podgląd, Surowce, Badania, Stocznia, Flota, Galaktyka…)
// ============================================================
App.PlanetMap = {
    el: null, sel: null, _iv: null,
    _esc: function(s) { return App.GoalPlus._esc(s); },
    _xyz: function(s) { return App.GoalPlus._xyz(s); },
    // [55.032] kolor misji = paleta listy zdarzeń MT (App.EventList.MC), jak na liście floty; wroga czerwona
    // [55.056] Anomalie (Projekt Orion): misja typu 14 („Inna misja” w liście zdarzeń) — podpis „🌀 nazwa misji”, kolor fioletowy jak kafelek Anomalie
    _mn: function(f, d) { const An = App.Features.Anom, full = (co, fb) => { try { return An && An.fullName ? An.fullName(co, fb) : fb; } catch (_) { return fb; } };   // [55.066] pełne nazwy anomalii z MSA (lista zdarzeń je ucina)
        if (String(f.missionType) === '20') { const m = /\[\d+:\d+:\d+\]/.exec(String(f.origin || '')), nm = m ? full(m[0], '') : ''; return nm ? 'Z anomalii: ' + nm : 'Z anomalii'; }
        if (String(f.missionType) === '14') { const n = String(f.destNameOnly || '').replace(/(\.{3}|…)$/, '').trim(); return full(f.coordsOnly, n) || 'Anomalia'; } return f.missionName || (d != null ? d : 'misja ' + f.missionType); },
    // [55.060] cel anomalii: małe fioletowe kółko (bez wiru) + podpis z nazwą misji i łupem z listy zdarzeń (np. „328 tys. kryształu”)
    _lootTxt: function(r) { if (!r) return ''; const nm = { c: 'kryształu', m: 'metalu', d: 'deuteru' }; return ['c', 'm', 'd'].filter(k => +r[k] > 0).map(k => this._k(r[k]).replace(/ tys$/, ' tys.') + ' ' + nm[k]).join(', '); },
    _gtxt: function(k, fl) {
        const names = [], loot = { m: 0, c: 0, d: 0 };
        (fl || []).forEach(F => { if (F.x && !F.hostile) return; const ko = this._key(F.o), kd = this._key(F.d); if (ko !== k && kd !== k) return; const f = F.f;
            const n = (String(f.missionType) === '6' ? '👁 ' : '') + (f.isReturn ? '↩ ' : '') + this._mn(f); if (names.indexOf(n) < 0) names.push(n);
            if (String(f.missionType) === '20' && ko === k && f.res) ['m', 'c', 'd'].forEach(r => { loot[r] += +f.res[r] || 0; }); });
        const lt = this._lootTxt(loot); return k + ' ' + names.join(' · ') + (lt ? ' · ' + lt : '');
    },
    // [55.149] Kształt statku zależny od misji: atak = grot, transport/stacjonowanie = frachtowiec, szpiegowanie = oko, kolonizacja = flaga, recykling = romb, reszta (ekspedycja…) = myśliwiec
    _ship: function(mt, hostile, col) {
        mt = String(mt); const c = ' class="tm-pmap-plane" fill="' + col + '"';
        if (hostile || mt === '1' || mt === '2' || mt === '9') return '<path' + c + ' d="M10 0L-7 -6L-3.5 0L-7 6Z"/><path d="M-4 0L-14 0" stroke="' + col + '" stroke-width="2" stroke-linecap="round" opacity=".5"/>';
        if (mt === '3' || mt === '4' || mt === '5') return '<path' + c + ' d="M9 0L5.5 -4.5H-8V4.5H5.5Z"/><path d="M-3 -4.5V4.5" stroke="#03070f" stroke-width="1" opacity=".6"/>';
        if (mt === '6') return '<ellipse class="tm-pmap-plane" rx="8" ry="4.6" fill="none" stroke="' + col + '" stroke-width="1.8"/><circle' + c + ' r="2.4"/>';
        if (mt === '7') return '<path' + c + ' d="M-5 -8H-3.3V8H-5Z"/><path' + c + ' d="M-3.3 -7L8 -3.2L-3.3 0.6Z"/>';
        if (mt === '8') return '<path' + c + ' d="M9 0L0 -6L-9 0L0 6Z"/>';
        return '<path' + c + ' d="M8.8 0L3.2 -2.4L-0.8 -2.8L-4.8 -6.4L-6.4 -6.4L-4.8 -2L-7.2 -1.6L-8 -3.2L-9.6 -3.2L-8.8 0L-9.6 3.2L-8 3.2L-7.2 1.6L-4.8 2L-6.4 6.4L-4.8 6.4L-0.8 2.8L3.2 2.4Z"/>';
    },
    _mcol: function(f, hostile) { if (!hostile && /^(14|20)$/.test(String(f.missionType))) return '#e879f9'; const rgb = String(((App.EventList && App.EventList.MC) || {})[String(f.missionType)] || '63,216,234').split(',').map(x => +x); if (hostile) return '#ff5a5a'; const h = '#' + rgb.map(x => ('0' + Math.max(0, Math.min(255, x | 0)).toString(16)).slice(-2)).join(''); return h; },
    _key: function(a) { return '[' + a[0] + ':' + a[1] + ':' + a[2] + ']'; },
    _rnd: function(a) { const x = Math.sin(a[0] * 127.1 + a[1] * 311.7 + a[2] * 74.7) * 43758.5453; return x - Math.floor(x); },
    _t: function(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? h + 'g ' + m + 'm' : m ? m + 'm ' + x + 's' : x + 's'; },
    _k: function(v) { v = +v || 0; return v >= 1e9 ? (v / 1e9).toFixed(2) + ' mld' : v >= 1e6 ? (v / 1e6).toFixed(1) + ' mln' : v >= 1e3 ? Math.round(v / 1e3) + ' tys' : String(Math.round(v)); },
    _now: function() { const P = App.Features.Passive; return P && P._srvNowMs ? P._srvNowMs() : Date.now(); },
    gal: function() { const v = App.Storage.getRaw('ogc_map_gal', 'all'); return v === 'all' ? 'all' : (+v || 'all'); },
    // ── dane ──
    planets: function() {
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, res = App.Storage.get('ogc_planet_resources', {}) || {}, out = [];
        const nm = this.names();
        Object.keys(ids).forEach(k => { if (/m$/.test(k)) return; const a = this._xyz(k); if (!a) return; const r = Object.assign({}, res[k] || {}); if (!r.name && nm[k]) r.name = nm[k];
            out.push({ k: k, a: a, id: ids[k], moon: ids[k + 'm'] || '', r: r, rm: res[k + 'm'] || {}, own: true }); });
        return out;
    },
    // nazwy planet: z odczytu surowców, a gdy go brak — z listy planet w grze (#planetList) i z lotów („Nazwa [x:y:z]”); zapamiętane w ogc_map_names
    names: function() {
        const sv = App.Storage.get('ogc_map_names', null) || {}, nm = Object.assign({}, sv); let ch = false; const kk = c => { const a = this._xyz(c); return a ? this._key(a) : ''; }, put = (c, n) => { n = String(n || '').trim(); const k = kk(c); if (n && k && nm[k] !== n) { nm[k] = n; ch = true; } };
        try { document.querySelectorAll('#planetList .smallplanet').forEach(el => { const kk = el.querySelector('.planet-koords'), n = el.querySelector('.planet-name'); if (kk && n) put(kk.textContent, n.textContent); }); } catch (_) { /* brak listy */ }
        const own = {}; Object.keys(App.Storage.get('ogc_planet_ids', {}) || {}).forEach(k => { own[k.replace(/m$/, '')] = 1; });
        (App.Storage.get('ogame_live_flights_v35', []) || []).forEach(f => { if (!f || f.dMoon) return; [f.origin, f.dest].forEach(t => { const m = /^(.*?)\s*(\[\d+:\d+:\d+\])\s*$/.exec(String(t || '')); if (m && m[1] && own[kk(m[2])] && !nm[kk(m[2])]) put(m[2], m[1]); }); });
        if (ch) { try { App.Storage.set('ogc_map_names', nm); } catch (_) { /* pełny magazyn */ } } return nm;
    },
    queues: function() {   // coords (bez „m”) → [{ t:'🏗'|'🔬'|'🚀', txt, left }]; badania konta osobno
        const st = App.Storage.get('ogc_in_production_v1', null) || {}, it = st.items || {}, srv = this._now(), by = {}, acct = [];
        Object.keys(it).forEach(i => { const x = it[i]; if (!x || !(x.finishAt > srv)) return;
            const left = (x.finishAt - srv) / 1000, nm = (x.name || '') + (x.toLevel ? ' ' + x.toLevel : x.count ? ' ×' + x.count : '');
            const c = x.coords && /\[\d+:\d+:\d+\]/.test(x.coords) ? x.coords.replace(/m$/, '') : '';
            const st0 = x.startAt || x.seenAt || 0, tot = x.finishAt - st0, e = { t: x.count ? '🚀' : x.toLevel && /badan|tech|research/i.test(x.name || '') ? '🔬' : '🏗', txt: nm, left: left, moon: /m$/.test(x.coords || ''), f: tot > 0 ? Math.max(.02, Math.min(1, 1 - (x.finishAt - srv) / tot)) : .02 };   // [55.095] f = postęp (0–1) do obwódki planety
            if (c) (by[c] = by[c] || []).push(e); else acct.push(Object.assign(e, { t: '🔬' })); });
        return { by: by, acct: acct };
    },
    flights: function() {
        const srv = this._now() / 1000, out = [], own = {}; Object.keys(App.Storage.get('ogc_planet_ids', {}) || {}).forEach(k => { own[k.replace(/m$/, '')] = 1; });
        (App.Storage.get('ogame_live_flights_v35', []) || []).forEach(f => { if (!f || f._dupLeg || !(f.arrival > srv)) return;
            const o = this._xyz(f.origin), d = this._xyz(f.dest); if (!o || !d) return;
            const known = f.startTime > 0, tot = f.arrival - f.startTime; let p = known && tot > 0 ? Math.min(1, Math.max(0, (srv - f.startTime) / tot)) : 0;
            if (!known) { let fs = null; try { fs = App.GoalPlus.flightSec(this._key(o), this._key(d)); } catch (_) { /* brak czasów */ } p = fs && fs.s > 0 ? Math.min(.95, Math.max(.05, 1 - (f.arrival - srv) / fs.s)) : .5; }   // [55.033] powrót (zwłaszcza zawrócona flota) nie ma czasu startu — położenie samolociku tylko szacunkowe (bez %)
            const mo = x => /^\s*M\s+\S/.test(String(x || ''));   // [55.032] księżyc: pole z gry albo przedrostek „M ” w nazwie (starsze zapisy nie mają oMoon)
            out.push({ f: f, o: o, d: d, x: String(f.missionType) === '15' || d[2] === 16 || (f.isReturn && o[2] === 16), oM: f.oMoon != null ? !!f.oMoon : mo(f.origin), dM: f.dMoon != null ? !!f.dMoon : mo(f.dest), p: p, est: !known, left: f.arrival - srv, hostile: !own[this._key(o)] && String(f.missionType) !== '15' && (f.isOwn === false || f.themeKey === 'hostile') }); });
        return out;
    },
    // ── układ ──
    // [55.128] Ułożenie planet (do 260 iteracji rozsuwania, kilka rozmiarów) liczyło się co sekundę — na prawdziwych danych ok. 270 ms przy każdym odświeżeniu mapy.
    //   Wynik zależy tylko od planet, widoku, rozmiaru, szablonu, ręcznych pozycji i celów lotów poza planetami — pamiętam go, dopóki to się nie zmieni.
    layout: function(pl, fl, gal, sc) { sc = sc || 1;
        let key; try { const gk = {}; (fl || []).forEach(F => { if (F.x && !F.hostile) return; [F.o, F.d].forEach(c => { const k = this._key(c); if (!pl.some(q => q.k === k)) gk[k] = 1; }); });
            key = JSON.stringify([pl.map(p => [p.k, p.a]), gal, this._H, sc, this.tpl(), this.size(), (App.Storage.get('ogc_map_custom', {}) || {})[this._cuKey(gal)] || 0, (App.GoalPlus._cp() || {}).coords || '', Object.keys(gk).sort().map(k => this._gtxt(k, fl))]); } catch (_) { key = null; }
        const C = this._lc || (this._lc = {}); if (key && C[key]) return Object.assign({}, C[key], { rows: [] });
        const v = this._layout0(pl, fl, gal, sc); if (key) { if (Object.keys(C).length > 14) this._lc = {}; (this._lc)[key] = v; } return Object.assign({}, v, { rows: [] }); },
    _layout0: function(pl, fl, gal, sc) { sc = sc || 1;   // [55.082] sc = skala miejsca zajmowanego przez planetę (rozmiar planet)
        // [55.031] oś pionowa: numer układu 1–499 (rozrzut po całej wysokości, górny pas zostaje wolny na łuki lotów); oś pozioma: kolumna galaktyki, w niej pozycja 1–15
        const tpl = this.tpl(), gs = this.gals(pl), W = 1000, H = this._H || 640, cw = (W - 100) / Math.max(1, gs.length), ok = a => gal === 'all' ? gs.indexOf(a[0]) >= 0 : a[0] === gal, lane = {};
        // [55.047] oś układów skalowana do planet na mapie (zamiast sztywnego 1–499): od najmniejszego do największego numeru układu + zapas, żeby nie marnować miejsca u góry/dołu
        const ss = pl.filter(p => ok(p.a)).map(p => p.a[1]), mn = ss.length ? Math.min.apply(null, ss) : 1, mx = ss.length ? Math.max.apply(null, ss) : 499, pad = Math.max(6, Math.round((mx - mn) * .05));
        let slo = Math.max(1, mn - pad), shi = Math.min(499, mx + pad); if (shi - slo < 30) { const mid = (slo + shi) / 2; slo = Math.max(1, Math.round(mid - 15)); shi = Math.min(499, slo + 30); slo = Math.max(1, shi - 30); }
        const top0 = Math.max(100, Math.min(175, H * .25)), sysY = s => top0 + (Math.max(slo, Math.min(shi, s)) - slo) / Math.max(1, shi - slo) * (H - top0 - 140);
        // planety w jednej kolumnie (np. wszystkie na pozycji 8) rozsuwam na boki wg kolejności układów, żeby kreski lotów miały wolne przejścia
        gs.forEach(g => pl.filter(p => p.a[0] === g && ok(p.a)).sort((p, q) => p.a[1] - q.a[1]).forEach((p, i) => { lane[this._key(p.a)] = i; }));
        const raw = a => { const f = (Math.max(1, Math.min(16, a[2])) - 1) / 15, cwid = gal === 'all' ? cw : W - 100, base = gal === 'all' ? 62 + Math.max(0, gs.indexOf(a[0])) * cw : 62, ln = lane[this._key(a)],
                off = ln == null ? 0 : [-2, 1, -1, 2, 0][ln % 5] * Math.min(cwid * .2, 52) + (this._rnd(a) - .5) * Math.min(cwid * .05, 12);
            return { x: base + cwid * (.5 + (f - .5) * .3) + off, y: sysY(a[1]) }; };
        // [55.032] rozsuwanie: każda planeta zajmuje prostokąt (kółko + nazwa + współrzędne + wartość warstwy) — nachodzące na siebie odpycham, najpierw w bok (w obrębie kolumny galaktyki), potem w pionie
        const CU = (App.Storage.get('ogc_map_custom', {}) || {})[this._cuKey(gal)] || {};   // [55.048] ręczne pozycje (przytrzymaj planetę i przeciągnij), osobno dla widoku „Wszystkie” i każdej galaktyki
        const TX = tpl === 'gal' ? null : this.tplXY(tpl, pl.filter(p => ok(p.a)), gs, gal, W, H, Math.round(118 * sc), Math.round(108 * sc));   // [55.094] szablon ułożenia (siatka / radar / pasy / klastry)
        const P = pl.filter(p => ok(p.a)).map(p => { const q = (TX && TX.out[this._key(p.a)]) || raw(p.a), gi = Math.max(0, gs.indexOf(p.a[0])), x0 = gal === 'all' ? 62 + gi * cw : 62, wd = gal === 'all' ? cw : W - 100; const cp = CU[this._key(p.a)]; return { k: this._key(p.a), x: cp ? cp[0] * W : q.x, y: cp ? cp[1] * H : q.y, fix: !!cp, lo: TX ? 60 : x0 + 52, hi: TX ? W - 60 : x0 + wd - 52 }; }), FW = Math.round(118 * sc), FH = Math.round(108 * sc), y0 = TX ? 90 : sysY(slo) - 30, y1 = TX ? H - 60 : sysY(shi) + 12;
        for (let it = 0; it < 260; it++) { let mv = false; const forceY = it > 90;   // [55.047] gdy w bok się nie da (kolumna ciasna) — rozsuwam w pionie, większe pola planet
            for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, ox = FW - Math.abs(dx), oy = FH - Math.abs(dy); if (ox <= 0 || oy <= 0 || (a.fix && b.fix)) continue; mv = true; const ma = a.fix ? 0 : b.fix ? 2 : 1, mb = b.fix ? 0 : a.fix ? 2 : 1;
                if (!forceY && ox / FW <= oy / FH * 1.7) { const s = dx > 0 ? 1 : dx < 0 ? -1 : (i % 2 ? 1 : -1), d = ox / 2 + .5; a.x -= s * d * ma; b.x += s * d * mb; } else { const s = dy > 0 ? 1 : dy < 0 ? -1 : 1, d = oy / 2 + .5; a.y -= s * d * ma; b.y += s * d * mb; } }
            P.forEach(p => { if (p.fix) return; p.x = Math.max(p.lo, Math.min(p.hi, p.x)); p.y = Math.max(y0, Math.min(y1, p.y)); }); if (!mv) break; }
        {   // [55.047] ostatni krok: co nadal się nakłada — szukam najbliższego wolnego miejsca (siatka co 14 px, rosnący promień), reszta zostaje na swoim
            const hit = (p, q) => Math.abs(p.x - q.x) < FW - 2 && Math.abs(p.y - q.y) < FH - 2, done = P.filter(p => p.fix), offs = this._offs(22, 22, 14);
            P.filter(p => !p.fix).sort((u, v) => u.y - v.y || u.x - v.x).forEach(p => { if (done.some(q => hit(p, q))) { const bx = p.x, by = p.y;
                    for (let o = 0; o < offs.length; o++) { const c = { x: Math.max(p.lo, Math.min(p.hi, bx + offs[o][0])), y: Math.max(y0, Math.min(y1, by + offs[o][1])) }; if (!done.some(q => hit(c, q))) { p.x = c.x; p.y = c.y; break; } } }
                done.push(p); }); }
        let ov = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(P[i].x - P[j].x) < FW - 2 && Math.abs(P[i].y - P[j].y) < FH - 2) ov++;   // [55.082] ile par planet nadal się nakłada
        const rel = {}; P.forEach(p => { rel[p.k] = { x: p.x, y: p.y }; });
        const gb = {};
        {   // [55.057] cele lotów poza moimi planetami (anomalie, szpiegowanie…): znacznik z podpisem dostaje wolne miejsce — nie nachodzi na planety ani na inne znaczniki; kreski lotów kończą się przy nim
            //   [55.060] większy zapas wokół, szukanie w całym obszarze mapy (nie tylko między osiami układów) — także przy małym oknie
            const gh = {}; (fl || []).forEach(F => { if (F.x && !F.hostile) return; [F.o, F.d].forEach(c => { const k = this._key(c); if (rel[k] || !ok(c) || pl.some(q => q.k === k)) return; gh[k] = c; }); });
            const gk = Object.keys(gh); if (gk.length) {
                const hit = (r, o) => !(r[2] < o[0] || r[0] > o[2] || r[3] < o[1] || r[1] > o[3]), box = P.map(q => [q.x - FW / 2 - 4, q.y - FH / 2 - 4, q.x + FW / 2 + 4, q.y + FH / 2 + 4]), offs = this._offs(40, 30, 12);
                gk.sort((u, v) => raw(gh[u]).y - raw(gh[v]).y).forEach(k => { const w = 26 + this._gtxt(k, fl).length * 5.6, q0 = raw(gh[k]); let ch = null;
                    for (let o = 0; o < offs.length && !ch; o++) { const x = Math.max(18, Math.min(W - w - 10, q0.x + offs[o][0])), y = Math.max(26, Math.min(H - 26, q0.y + offs[o][1])), r = [x - 14, y - 15, x + w, y + 15]; if (!box.some(z => hit(r, z))) ch = { x: x, y: y, r: r }; }
                    if (!ch) ch = { x: q0.x, y: q0.y, r: [q0.x - 14, q0.y - 15, q0.x + w, q0.y + 15] }; rel[k] = { x: ch.x, y: ch.y }; gb[k] = ch.r; box.push(ch.r); }); } }
        const pos = a => rel[this._key(a)] || raw(a);
        return { tpl: tpl, guides: TX ? TX.guides : '', ov: ov, sc: sc, W: W, H: H, pos: pos, gb: gb, rows: [], sysY: sysY, slo: slo, shi: shi, cw: cw, band: H - 44 };
    },
    // [55.082] rozmiar planet (Narzędzia mapy): Auto = największy, przy którym planety się nie nakładają; Małe / Średnie / Duże = stały. Magazyny (paski pod planetą) do ukrycia.
    // [55.094] szablony ułożenia planet: Galaktyki (kolumny, jak dawniej) / Siatka / Radar / Pasy układów / Klastry
    _vp: function(k) { const o = App.Storage.get('ogc_map_vp', {}) || {}, v = o[String(this.gal())]; return v && v[k] != null ? v[k] : null; },   // [55.095] rozmiar i szablon pamiętane osobno dla widoku (Wszystkie / G4 / G5…)
    _setVp: function(k, val) { const o = App.Storage.get('ogc_map_vp', {}) || {}, g = String(this.gal()); o[g] = o[g] || {}; o[g][k] = val; App.Storage.set('ogc_map_vp', o); },
    tpl: function() { const v = this._vp('tpl') || App.Storage.getRaw('ogc_map_tpl', 'gal'); return /^(gal|grid|radar|strip|cluster)$/.test(v) ? v : 'gal'; },
    _cuKey: function(gal) { const t = this.tpl(); return t === 'gal' ? String(gal) : t + ':' + gal; },   // ręczne pozycje osobno dla każdego szablonu
    tplXY: function(tpl, S, gs, gal, W, H, FW, FH) {
        const out = {}; let guides = ''; const n = S.length; if (!n) return { out: out, guides: guides };
        const srt = S.slice().sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1]), gt = (x, y, t) => '<text x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" fill="#5fb4ff" font-size="16">' + t + '</text>';
        if (tpl === 'grid') {
            const cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * (W - 100) / (H - 190))))), rows = Math.ceil(n / cols), cw = (W - 100) / cols, rh = (H - 190) / rows;
            srt.forEach((p, i) => { out[p.k] = { x: 50 + (i % cols + .5) * cw, y: 120 + (Math.floor(i / cols) + .5) * rh }; });
        } else if (tpl === 'radar') {
            const cur = (App.GoalPlus._cp() || {}).coords || '', c = S.find(p => p.k === cur) || srt[0], cx = W / 2, cy = H / 2 + 15; out[c.k] = { x: cx, y: cy };
            const oth = srt.filter(p => p !== c).sort((p, q) => (Math.abs(p.a[0] - c.a[0]) * 1000 + Math.abs(p.a[1] - c.a[1])) - (Math.abs(q.a[0] - c.a[0]) * 1000 + Math.abs(q.a[1] - c.a[1]))), caps = [5, 9, 14, 20, 28]; let i = 0, ring = 0;
            while (i < oth.length) { const cap = caps[Math.min(ring, caps.length - 1)], grp = oth.slice(i, i + cap), a = Math.min(440, 150 + ring * 130), b = Math.min(235, a * .62); guides += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + a + '" ry="' + b.toFixed(0) + '" fill="none" stroke="#2f5684" stroke-opacity=".35" stroke-dasharray="3 6"/>';
                grp.forEach((p, j) => { const t = j / grp.length * Math.PI * 2 - Math.PI / 2 + ring * .5; out[p.k] = { x: cx + Math.cos(t) * a, y: cy + Math.sin(t) * b }; }); i += cap; ring++; }
        } else if (tpl === 'strip') {
            const rows = gal === 'all' ? gs : [gal], rh = rows.length > 1 ? (H - 240) / (rows.length - 1) : 0;
            rows.forEach((g, gi) => { const y = rows.length > 1 ? 130 + gi * rh : H / 2, row = srt.filter(p => p.a[0] === g).map(p => ({ p: p, x: 90 + (Math.max(1, Math.min(499, p.a[1])) - 1) / 498 * (W - 180) })).sort((u, v) => u.x - v.x), gp = FW * .96;
                for (let i = 1; i < row.length; i++) row[i].x = Math.max(row[i].x, row[i - 1].x + gp); const over = row.length ? row[row.length - 1].x - (W - 70) : 0; if (over > 0) for (let i = row.length - 1; i >= 0; i--) row[i].x -= over + (row.length - 1 - i) * 0; for (let i = row.length - 2; i >= 0; i--) row[i].x = Math.min(row[i].x, row[i + 1].x - gp);
                row.forEach(o => { out[o.p.k] = { x: Math.max(60, o.x), y: y }; }); guides += '<line x1="56" y1="' + y.toFixed(0) + '" x2="' + (W - 30) + '" y2="' + y.toFixed(0) + '" stroke="#2f5684" stroke-opacity=".4"/>' + gt(8, y + 5, 'G' + g); });
        } else {
            const gl = gs.filter(g => srt.some(p => p.a[0] === g)), m = gl.length, cols = Math.ceil(Math.sqrt(m * 1.6)), rows = Math.ceil(m / cols), cw = (W - 80) / cols, ch = (H - 190) / rows;
            gl.forEach((g, gi) => { const mem = srt.filter(p => p.a[0] === g), k = mem.length, cx = 40 + (gi % cols + .5) * cw, cy = 125 + (Math.floor(gi / cols) + .5) * ch, r = k < 2 ? 0 : Math.max(FW * .58, k * FW / (2 * Math.PI));
                mem.forEach((p, j) => { const t = j / k * Math.PI * 2 - Math.PI / 2; out[p.k] = { x: cx + Math.cos(t) * r, y: cy + Math.sin(t) * r * .8 }; });
                guides += '<ellipse cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" rx="' + (r + FW * .55).toFixed(0) + '" ry="' + (r * .8 + FH * .52).toFixed(0) + '" fill="none" stroke="#2f5684" stroke-opacity=".4" stroke-dasharray="3 6"/>' + gt(cx - 14, cy - r * .8 - FH * .52 - 6, 'G' + g); });
        }
        return { out: out, guides: guides };
    },
    size: function() { const v = this._vp('size') || App.Storage.getRaw('ogc_map_size', 'auto'); return /^(auto|s|l)$/.test(v) ? v : 'auto'; },   // [55.084] bez „Średnie” (stare m = auto)
    bars: function() { return App.Storage.getRaw('ogc_map_bars', 'true') !== 'false'; },
    layoutA: function(pl, fl, gal) { const m = this.size(), cap = { s: .7, l: 1.25, auto: 1 }[m] || 1;   // wybrany rozmiar to GÓRNA granica — gdy się nie mieści, schodzimy niżej (bez nakładania)
        let L = null; for (const sc of [1.25, 1.1, 1, .88, .76, .7, .66, .58]) { if (sc > cap + .001) continue; L = this.layout(pl, fl, gal, sc); if (!L.ov) break; } return L; },
    toolsRender: function(body) {
        const d = body.querySelector('#tm-pmap-tools'); if (!d) return; if (!this._tools) { d.style.display = 'none'; return; }
        const sz = this.size(), tp = this.tpl(), tc = (k, t) => '<span class="am-chip' + (tp === k ? ' on' : '') + '" data-mp="tpl:' + k + '">' + t + '</span>', ch = (k, t) => '<span class="am-chip' + (sz === k ? ' on' : '') + '" data-mp="size:' + k + '">' + t + '</span>';
        const h = '<div class="tm-pmap-lh">🛠 Narzędzia mapy</div><div style="margin:4px 0 3px;color:#8298af">Szablon ułożenia</div><div style="display:flex;gap:4px;flex-wrap:wrap">' + tc('gal', 'Galaktyki') + tc('grid', 'Siatka') + tc('radar', 'Radar') + tc('strip', 'Pasy') + tc('cluster', 'Klastry') + '</div><div style="margin:9px 0 3px;color:#8298af">Rozmiar planet</div><div style="display:flex;gap:4px;flex-wrap:wrap">' + ch('auto', 'Auto') + ch('s', 'Małe') + ch('l', 'Duże') + '</div>'
            + '<div style="margin:9px 0 3px;color:#8298af">Magazyny pod planetami</div><div style="display:flex;gap:4px"><span class="am-chip' + (this.bars() ? ' on' : '') + '" data-mp="bars:1">Pokaż</span><span class="am-chip' + (this.bars() ? '' : ' on') + '" data-mp="bars:0">Ukryj</span></div>'
            + '<div style="margin:9px 0 3px;color:#8298af">Podgląd galaktyki (dane z API gry)</div><div style="display:flex;gap:4px"><span class="am-chip' + (App.GalMap && App.GalMap.enabled() ? ' on' : '') + '" data-mp="galopt:1" title="Dodaje na pasku chip „Galaktyka”: układ z animowanymi orbitami, nawigacja po galaktykach i układach, szpiegowanie">Włącz</span><span class="am-chip' + (App.GalMap && App.GalMap.enabled() ? '' : ' on') + '" data-mp="galopt:0">Wyłącz (domyślnie)</span></div>'
            + '<div style="margin-top:9px;font-size:10px;color:#8298af;line-height:1.5">Auto: średni rozmiar, zmniejszany tylko gdy planety by się nakładały. Małe: zawsze małe. Duże: największe, jakie się mieszczą bez nakładania. Szablon: Galaktyki = kolumny wg galaktyki, Siatka = równe kafelki, Radar = aktualna planeta w środku i orbity wg odległości, Pasy = pas na galaktykę (oś układów), Klastry = wyspa na galaktykę. Szablon i rozmiar są pamiętane osobno dla widoku (Wszystkie / G4 / G5…), a ręczne przesunięcia planet — osobno dla każdego szablonu.</div>';
        if (d._h !== h) { d._h = h; d.innerHTML = h; } d.style.display = 'block'; },
    // [55.149] Gdy nie ma obrazka planety z gry: własny rysunek kuli (kolor i pasy z hasha współrzędnych — ta sama planeta zawsze wygląda tak samo)
    _fallbackPlanet: function(k, R) {
        let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
        const hue = h % 360, sat = 38 + (h >> 9) % 22, c0 = 'hsl(' + hue + ' ' + sat + '% 40%)', c1 = 'hsl(' + ((hue + 24) % 360) + ' ' + (sat + 8) + '% 30%)', c2 = 'hsl(' + ((hue + 340) % 360) + ' ' + sat + '% 52%)', tilt = ((h >> 4) % 50) - 25;
        return '<circle r="' + R + '" fill="' + c0 + '"/><g clip-path="url(#tm-pmap-clip)" transform="rotate(' + tilt + ')"><ellipse cx="0" cy="' + (-R * .42).toFixed(1) + '" rx="' + (R * 1.3).toFixed(1) + '" ry="' + (R * .16).toFixed(1) + '" fill="' + c2 + '" opacity=".55"/><ellipse cx="0" cy="' + (R * .02).toFixed(1) + '" rx="' + (R * 1.3).toFixed(1) + '" ry="' + (R * .24).toFixed(1) + '" fill="' + c1 + '" opacity=".75"/><ellipse cx="0" cy="' + (R * .5).toFixed(1) + '" rx="' + (R * 1.3).toFixed(1) + '" ry="' + (R * .14).toFixed(1) + '" fill="' + c2 + '" opacity=".45"/></g>';
    },
    imgs: function() {   // obrazki planet z listy planet gry (zapamiętane, żeby mapa miała je też na innych stronach)
        const M = App.Storage.get('ogc_planet_img', {}) || {}; let ch = false;
        try { document.querySelectorAll('#planetList .smallplanet').forEach(sp => { const id = (sp.id || '').replace('planet-', ''), pi = sp.querySelector('img.planetPic'), mi = sp.querySelector('img.icon-moon');
            if (id && pi && pi.src && M[id] !== pi.src) { M[id] = pi.src; ch = true; }
            const ml = sp.querySelector('a.moonlink'), mid = ml ? (ml.getAttribute('href') || '').replace(/.*cp=(\d+).*/, '$1') : ''; if (mid && mi && mi.src && M[mid] !== mi.src) { M[mid] = mi.src; ch = true; } }); } catch (_) { /* lista planet */ }
        if (ch) App.Storage.set('ogc_planet_img', M); return M;
    },
    // widok (zoom + przesunięcie) i filtry pamiętane w localStorage
    view: function(W, H) { const v = this._v || (this._v = App.Storage.get('ogc_map_view', null) || {}); return { z: Math.max(1, Math.min(6, +v.z || 1)), x: v.x != null && isFinite(+v.x) ? +v.x : W / 2, y: v.y != null && isFinite(+v.y) ? +v.y : H / 2 }; },
    setView: function(v, save) { this._v = v; if (save) App.Storage.set('ogc_map_view', v); },
    flt: function() { return App.Storage.get('ogc_map_flt', null) || {}; },
    store: function(k) {   // [{v,cap,f,prod}|null] dla M/K/D — z modułu listy planet (te same liczby co paski przy planetach)
        const PL = App.PlanetList; if (!PL || !PL._store) return [null, null, null]; return ['m', 'c', 'd'].map(r => { try { return PL._store(k, r, null, true); } catch (_) { return null; } });
    },
    _hh: function(h) { return h >= 24 ? Math.floor(h / 24) + 'd ' + Math.floor(h % 24) + 'g' : Math.floor(h) + 'g ' + Math.round((h % 1) * 60) + 'm'; },
    gals: function(pl) { const s = {}; pl.forEach(p => { s[p.a[0]] = 1; }); return Object.keys(s).map(Number).sort((a, b) => a - b); },
    _focus: function() {   // [55.036] przygaszanie bez przerysowania SVG (nie dotyka stanu zaznaczenia lotu — wtedy rządzi render)
        const root = this.el && this.el.querySelector('#tm-pmap-map'); if (!root || this.hl != null) return; const hp = this._hp || null, rel = {}, fo = {};
        this.flights().forEach(F => { const o = this._key(F.o), d = this._key(F.d); fo[String(F.f.uid)] = (o === hp || d === hp); if (hp && (o === hp || d === hp)) { rel[o] = 1; rel[d] = 1; } }); if (hp) rel[hp] = 1;
        root.querySelectorAll('.tm-pmap-n').forEach(n => { n.style.opacity = hp && !rel[n.getAttribute('data-k')] ? '.3' : '1'; });
        root.querySelectorAll('.tm-pmap-fg').forEach(g => { g.style.opacity = hp && !fo[g.getAttribute('data-fl')] ? '.18' : '1'; });
        root.querySelectorAll('.tm-pmap-exb').forEach(g => { g.style.opacity = hp && g.getAttribute('data-k') !== hp ? '.18' : '1'; });
    },
    // [55.035] animowane tło: fazy liczone z zegara (ujemne opóźnienia), więc odświeżanie mapy co 1 s nie zrywa animacji; wyłączane przy „ogranicz ruch”
    _bgAnim: function(L) {
        const t = Date.now() / 1000, ph = d => '-' + (t % d).toFixed(2) + 's', rnd = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1; let s = '<g class="tm-pmap-bga" pointer-events="none">';
        for (let i = 0; i < 70; i++) { const d = [3, 4.5, 2.2, 5.5][i % 4]; s += '<circle cx="' + (rnd(i * 2 + 1) * L.W).toFixed(0) + '" cy="' + (rnd(i * 2 + 2) * L.H).toFixed(0) + '" r="' + (.7 + rnd(i + 300) * 1.1).toFixed(1) + '" fill="#cfe6ff" style="animation:tm-pmap-tw ' + d + 's ease-in-out infinite;animation-delay:' + ph(d) + '"/>'; }
        for (let i = 0; i < 4; i++) { const x = (rnd(i + 900) * .9 + .05) * L.W, y = (rnd(i + 950) * .8 + .05) * L.H, d = 6 + i * 1.7; s += '<g transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ')" style="animation:tm-pmap-tw ' + d + 's ease-in-out infinite;animation-delay:' + ph(d) + '"><circle r="2.4" fill="#fff"/><path d="M-9 0H9M0 -9V9" stroke="#9fd0ff" stroke-width=".7"/></g>'; }
        [[.2, 80, 9], [.58, 120, 6], [.82, 100, 11]].forEach((a, i) => { const r = a[2], p = [[-r, -.3 * r], [-.2 * r, -r], [.8 * r, -.6 * r], [r, .4 * r], [.1 * r, r], [-.8 * r, .6 * r]].map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), sp = 24 + i * 11;
            s += '<g transform="translate(' + (L.W + 80) + ' ' + (L.H * a[0]).toFixed(0) + ')"><g style="animation:tm-pmap-drift ' + a[1] + 's linear infinite;animation-delay:' + ph(a[1]) + '"><g class="tm-pmap-rock" style="animation:tm-pmap-spin ' + sp + 's linear infinite;animation-delay:' + ph(sp) + '"><polygon points="' + p + '" fill="#4a5568" stroke="#8a97ab" stroke-width=".8" opacity=".75"/><circle cx="' + (r * .15).toFixed(1) + '" cy="' + (r * .1).toFixed(1) + '" r="' + (r * .22).toFixed(1) + '" fill="#2f3a4c" opacity=".8"/></g></g></g>'; });
        s += '<g style="animation:tm-pmap-com 26s linear infinite;animation-delay:' + ph(26) + '"><g transform="rotate(24)"><path d="M0 0L-130 0" stroke="#9fe8ff" stroke-width="6" stroke-linecap="round" opacity=".16"/><path d="M0 0L-100 0" stroke="#cfffff" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle r="4" fill="#fff"/></g></g>';
        [[.15, .1, 14, 3], [.7, .04, 19, 11]].forEach(a => { s += '<g transform="translate(' + (L.W * a[0]).toFixed(0) + ' ' + (L.H * a[1]).toFixed(0) + ')"><g style="animation:tm-pmap-shoot ' + a[2] + 's linear infinite;animation-delay:' + ph(a[2] + a[3]) + '"><path d="M0 0L-40 -20" stroke="#fff" stroke-width="1.4" opacity=".7"/><circle r="1.8" fill="#fff"/></g></g>'; });
        return s + '</g>';
    },
    // ── rysowanie ──
    svg: function() {
        const pl = this.planets(), gal = this.gal(), fl = this.flights(), Q = this.queues(), L = this.layoutA(pl, fl, gal), e = this._esc.bind(this);
        this._arrWatch(fl, pl);
        const gs = this.gals(pl), inG = a => gal === 'all' ? gs.indexOf(a[0]) >= 0 : a[0] === gal, xs = pl.filter(p => inG(p.a)).map(p => L.pos(p.a)); let gap = 1e9; xs.forEach((q, i) => { for (let j = 0; j < i; j++) { const d = Math.hypot(q.x - xs[j].x, q.y - xs[j].y); if (d > 0.5) gap = Math.min(gap, d); } }); const R = Math.max(9, Math.round(Math.max(13, Math.min(24, Math.round(gap / 2.6))) * L.sc)), names = gap >= 80, cur = (App.GoalPlus._cp() || {}).coords || '';
        const goals = App.GoalPlus._goals(), gcount = {}; goals.forEach(g => { const p = App.GoalPlus.planetOf(g); if (p) gcount[p.replace(/m$/, '')] = (gcount[p.replace(/m$/, '')] || 0) + 1; });
        const V = this.view(L.W, L.H), flt = this.flt(), md = this.mode(); let bestP = 0; if (md === 'prod') pl.forEach(p => { if (inG(p.a)) bestP = Math.max(bestP, this._pv(this.store(p.k))); });
        let s = '<svg viewBox="' + (V.x - L.W / 2 / V.z).toFixed(1) + ' ' + (V.y - L.H / 2 / V.z).toFixed(1) + ' ' + (L.W / V.z).toFixed(1) + ' ' + (L.H / V.z).toFixed(1) + '" preserveAspectRatio="xMidYMid meet" id="ogc-map-svg"><defs><filter id="tm-pmap-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><linearGradient id="tm-pmap-xg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5cd6"/><stop offset="1" stop-color="#d9c8ff"/></linearGradient><linearGradient id="tm-pmap-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a97bff" stop-opacity="0"/><stop offset="1" stop-color="#a97bff" stop-opacity=".2"/></linearGradient><radialGradient id="tm-pmap-bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#10213d"/><stop offset="1" stop-color="#03070f"/></radialGradient>'
            + '<marker id="tm-pmap-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs><radialGradient id="tm-pmap-core"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#7fb2ff" stop-opacity="0"/></radialGradient><radialGradient id="tm-pmap-sph" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".74" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient><radialGradient id="tm-pmap-halo"><stop offset="0" stop-color="#3fd8ea" stop-opacity=".35"/><stop offset="1" stop-color="#3fd8ea" stop-opacity="0"/></radialGradient><radialGradient id="tm-pmap-neb"><stop offset="0" stop-color="#7a5cd6" stop-opacity=".30"/><stop offset=".55" stop-color="#2f6fb5" stop-opacity=".14"/><stop offset="1" stop-color="#2f6fb5" stop-opacity="0"/></radialGradient><rect width="' + L.W + '" height="' + L.H + '" fill="url(#tm-pmap-bg)"/><ellipse cx="' + Math.round(L.W * .5) + '" cy="' + Math.round(L.H * .38) + '" rx="260" ry="110" fill="url(#tm-pmap-neb)" class="tm-pmap-bga" style="animation:tm-pmap-neb 13s ease-in-out infinite;animation-delay:-' + (Date.now() / 1000 % 13).toFixed(2) + 's" transform="rotate(-18 ' + Math.round(L.W * .5) + ' ' + Math.round(L.H * .38) + ')"/><ellipse cx="' + Math.round(L.W * .78) + '" cy="' + Math.round(L.H * .78) + '" rx="200" ry="90" fill="url(#tm-pmap-neb)" class="tm-pmap-bga" style="animation:tm-pmap-neb 17s ease-in-out infinite;animation-delay:-' + (Date.now() / 1000 % 17).toFixed(2) + 's"/>';   // [55.035] mgławice „oddychają”
        const gx = Math.round(L.W * .5), gy = Math.round(L.H * .36); s += '<g transform="translate(' + gx + ' ' + gy + ') rotate(-24)">'; for (let i = 0; i < 7; i++) s += '<ellipse rx="' + (190 - i * 24) + '" ry="' + (62 - i * 8) + '" fill="' + (i % 2 ? '#c9a8ff' : '#7fb2ff') + '" opacity="' + (0.05 + i * 0.025).toFixed(3) + '" transform="rotate(' + (i * 6) + ')"/>'; s += '<circle r="34" fill="url(#tm-pmap-core)"/></g>';
        const px = (V.x - L.W / 2), py = (V.y - L.H / 2); s += '<g class="tm-pmap-par" data-f=".6" transform="translate(' + (px * .4).toFixed(1) + ' ' + (py * .4).toFixed(1) + ')">'; for (let i = 0; i < 16; i++) { const x = (Math.sin(i * 91.7) * 4375.5 % 1 + 1) % 1 * L.W, y = (Math.sin(i * 17.3) * 9123.1 % 1 + 1) % 1 * L.H; s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="7" fill="#8fc8ff" opacity=".13"/><circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="1.7" fill="#fff"/>'; } s += '</g>';
        s += this._bgAnim(L);   // [55.035] migające gwiazdki, kometa, asteroidy, spadające gwiazdy (pod planetami i lotami)
        s += '<g class="tm-pmap-par" data-f=".85" transform="translate(' + (px * .15).toFixed(1) + ' ' + (py * .15).toFixed(1) + ')">'; for (let i = 0; i < 140; i++) { const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 1.16 - .08, y = (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1 * 1.16 - .08; s += '<circle cx="' + (x * L.W).toFixed(0) + '" cy="' + (y * L.H).toFixed(0) + '" r="' + (0.4 + (i % 3) * 0.4) + '" fill="#9fc4e8" opacity="' + (0.25 + (i % 4) * 0.15) + '"/>'; }
        if (L.tpl === 'cluster') gs.forEach(g => { const pp = pl.filter(p => p.a[0] === g && inG(p.a)).map(p => L.pos(p.a)); if (!pp.length) return; const cx = pp.reduce((u, q) => u + q.x, 0) / pp.length, cy = pp.reduce((u, q) => u + q.y, 0) / pp.length, rx = Math.max.apply(null, pp.map(q => Math.abs(q.x - cx))) + R * 2.5, ry = Math.max.apply(null, pp.map(q => Math.abs(q.y - cy))) + R * 2.3;
            const allp = pl.filter(p => inG(p.a)).map(p => L.pos(p.a)), cand = [[cx, cy - ry - 6, 'middle'], [cx, cy + ry + 16, 'middle'], [cx - rx - 6, cy + 5, 'end'], [cx + rx + 6, cy + 5, 'start']].filter(c => c[0] > 24 && c[0] < L.W - 30 && c[1] > 16 && c[1] < L.band - 6), sc0 = c => Math.min.apply(null, allp.map(q => Math.hypot(c[0] - q.x, (c[1] - 5 - q.y) * 1.2))), lb = cand.sort((u, v) => sc0(v) - sc0(u))[0] || [cx, cy - ry - 6, 'middle'];   // [55.097] podpis G w miejscu najdalszym od planet
            s += '<ellipse cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" rx="' + rx.toFixed(0) + '" ry="' + ry.toFixed(0) + '" fill="none" stroke="#2f5684" stroke-opacity=".4" stroke-dasharray="3 6"/><text x="' + lb[0].toFixed(0) + '" y="' + lb[1].toFixed(0) + '" text-anchor="' + lb[2] + '" fill="#5fb4ff" font-size="16">G' + g + '</text>'; });   // [55.095] podpis i obrys z faktycznych pozycji (nie nachodzi na planety)
        else if (L.tpl && L.tpl !== 'gal') s += L.guides; else (() => { const rg = L.shi - L.slo, st = [1, 2, 5, 10, 20, 25, 50, 100].find(x => rg / x <= 7) || 100, a = []; for (let v = Math.ceil(L.slo / st) * st; v <= L.shi; v += st) a.push(v); return a; })().forEach(r => { const y = L.sysY(r); s += '<line x1="56" y1="' + y.toFixed(1) + '" x2="' + (L.W - 8) + '" y2="' + y.toFixed(1) + '" stroke="#2f5684" stroke-opacity=".14" stroke-dasharray="2 6"/><text x="48" y="' + (y + 4).toFixed(1) + '" text-anchor="end" fill="#6c86a4" font-size="12">' + r + '</text>'; });
        if (!L.tpl || L.tpl === 'gal') s += '<text x="10" y="162" fill="#6c86a4" font-size="11">układ</text>';
        const IM = this.imgs(); s = s.replace('</defs>', '<clipPath id="tm-pmap-clip"><circle r="' + R + '"/></clipPath><clipPath id="tm-pmap-clip2"><circle r="' + Math.round(R * .45) + '"/></clipPath></defs>');
        if (gal === 'all' && (!L.tpl || L.tpl === 'gal')) gs.forEach((g, gi) => { const x = 62 + (gi / gs.length) * (L.W - 100); s += '<line x1="' + x + '" y1="60" x2="' + x + '" y2="' + (L.H - 30) + '" stroke="#2f5684" stroke-opacity=".32" stroke-dasharray="3 5"/><text x="' + (x + 6) + '" y="52" fill="#5fb4ff" font-size="16">G' + g + '</text>'; });
        // loty: kreski + samolocik + opis (cała informacja o locie tylko tu)
        // [55.035] podświetlenie: najechana planeta (_hp) → jej loty i planety po drugiej stronie, reszta przygasa; kropka z osi czasu (_tl) / zaznaczony lot (hl) → ten lot i jego dwie planety
        const hp = this._hp || null, hu = this.hl != null ? String(this.hl) : (this._tl != null ? String(this._tl) : null), rel = {}, focus = !!(hp || hu != null); if (hp) rel[hp] = 1;
        fl.forEach(F => { if ((hp && (this._key(F.o) === hp || this._key(F.d) === hp)) || (hu != null && String(F.f.uid) === hu)) { rel[this._key(F.o)] = 1; rel[this._key(F.d)] = 1; } });
        const ghost = {}, ghostM = {}, ghostA = {}, labels = [], fromK = {}, hostTo = {}, expBy = {}; let hidden = 0; fl.forEach(F => { if (F.x) (expBy[this._key(F.o)] = expBy[this._key(F.o)] || []).push(F); else fromK[this._key(F.o)] = F; if (F.hostile) hostTo[this._key(F.d)] = 1; });
        const show = p => (!flt.moon || p.moon) && (!flt.exp || expBy[p.k]) && (!flt.fleet || fromK[p.k]), hid = {};
        // łuk między planetami: z kilku kandydatów (wybrzuszenie w lewo / prawo / w górę, różna wysokość) wybieram ten, który omija planety i wcześniejsze łuki (wolne miejsce)
        const occ = [], vis = () => pl.filter(p => inG(p.a) && !hid[p.k]).map(p => L.pos(p.a));
        const arc = (a, b) => { const P = vis().filter(q => Math.hypot(q.x - a.x, q.y - a.y) > R * 1.5 && Math.hypot(q.x - b.x, q.y - b.y) > R * 1.5), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len; let best = null;
            [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].forEach(k => { const d = k === 0 ? 24 : Math.sign(k) * (24 + Math.abs(k) * 26), c = { x: mx + nx * d * 2, y: my + ny * d * 2 }, u0 = Math.hypot(c.x - a.x, c.y - a.y) || 1, u2 = Math.hypot(c.x - b.x, c.y - b.y) || 1,
                    p0 = { x: a.x + (c.x - a.x) / u0 * (R + 5), y: a.y + (c.y - a.y) / u0 * (R + 5) }, p2 = { x: b.x + (c.x - b.x) / u2 * (R + 5), y: b.y + (c.y - b.y) / u2 * (R + 5) }, S = []; let cost = Math.abs(d) * .06 + (c.y > my ? 3 : 0);
                for (let i = 1; i < 18; i++) { const t = i / 18, q = { x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p2.x, y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p2.y }; S.push(q);
                    P.forEach(o => { if (Math.hypot(q.x - o.x, q.y - o.y) < R + 8) cost += 100; }); occ.forEach(o => { if (Math.hypot(q.x - o.x, q.y - o.y) < 9) cost += 7; }); if (q.x < 58 || q.x > L.W - 8 || q.y < 16 || q.y > L.band - 56) cost += 60; }
                if (!best || cost < best.cost) best = { cost: cost, c: c, p0: p0, p2: p2, S: S }; });
            const c = best.c, p0 = best.p0, p2 = best.p2; best.S.forEach(q => occ.push(q));
            const pt = t => ({ x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p2.x, y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p2.y }), tg = t => ({ x: 2 * (1 - t) * (c.x - p0.x) + 2 * t * (p2.x - c.x), y: 2 * (1 - t) * (c.y - p0.y) + 2 * t * (p2.y - c.y) });
            return { d: 'M' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) + ' Q' + c.x.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1), pt: pt, tg: tg, p0: p0, c: c, p2: p2 }; };
        const arcSeg = (A, t0, t1) => { const n = 10, o = []; for (let i = 0; i <= n; i++) { const q = A.pt(t0 + (t1 - t0) * i / n); o.push(q.x.toFixed(1) + ' ' + q.y.toFixed(1)); } return 'M' + o.join(' L'); }, arcPart = (A, t) => { const n = 24, o = []; for (let i = 0; i <= n; i++) { const q = A.pt(t * i / n); o.push(q.x.toFixed(1) + ' ' + q.y.toFixed(1)); } return 'M' + o.join(' L'); }; pl.forEach(p => { if (!show(p)) hid[p.k] = 1; });
        const s0 = s.length; fl.forEach(F => { if (F.x && !F.hostile) return; if (hid[this._key(F.o)] || hid[this._key(F.d)]) { hidden++; return; } if (!inG(F.o) && !inG(F.d)) { hidden++; return; } if (!(inG(F.o) && inG(F.d))) { hidden++; return; }
            const mpos = (c, isM) => { const q = L.pos(c), pp = isM ? pl.find(x => x.k === this._key(c) && x.moon) : null; return pp ? { x: q.x + Math.round(R * .9), y: q.y - Math.round(R * .85) } : q; };   // lot z / na księżyc kończy się przy znaczku księżyca
            const rv = !!F.f.isReturn, a = rv ? mpos(F.d, F.dM) : mpos(F.o, F.oM), b = rv ? mpos(F.o, F.oM) : mpos(F.d, F.dM), f = F.f,   /* [55.034] powrót: wiersz gry ma start i cel „po staremu”, lot idzie z celu do startu */ ret = !!f.isReturn, col = this._mcol(f, F.hostile);
            [F.o, F.d].forEach(c => { const k = this._key(c); if (!pl.some(p => p.k === k)) { ghost[k] = c; { const an = /^(14|20)$/.test(String(f.missionType)); ghostA[k] = ghostA[k] === undefined ? an : ghostA[k] && an; } (ghostM[k] = ghostM[k] || []).push((String(f.missionType) === '6' ? '👁 ' : '') + (f.isReturn ? '↩ ' : '') + this._mn(f)); } });   // [55.032] cel poza moimi planetami: podpis z nazwą misji (np. 👁 Szpieguj) przy znaczniku
            const A = arc(a, b), pp = A.pt(F.p), tg = A.tg(F.p), ang = Math.atan2(tg.y, tg.x) * 180 / Math.PI, tail = [[.22, .15, 2], [.16, .3, 2.6], [.1, .5, 3.4], [.05, .75, 4.2]].map(z => { const t0 = Math.max(0, F.p - z[0]), t1 = Math.max(0, F.p - z[0] + .08 + z[0] * .2); return t1 > t0 ? '<path class="tm-pmap-tail" d="' + arcSeg(A, t0, Math.min(F.p, t1 + .06)) + '" fill="none" stroke="' + col + '" stroke-opacity="' + z[1] + '" stroke-width="' + z[2] + '" stroke-linecap="round"/>' : ''; }).join('');
            const dim = (hu != null && String(f.uid) !== hu) || (hp && this._key(F.o) !== hp && this._key(F.d) !== hp), on = hu != null && String(f.uid) === hu, age = this._seenAge(f.uid), nw = age < 1800 ? ' tm-pmap-new' : '', nwSt = nw ? ';animation-delay:-' + (age / 1000).toFixed(2) + 's' : '', fd = '-' + ((Date.now() % 1000) / 1000).toFixed(2) + 's';
            s += '<g class="tm-pmap-fg' + nw + '" data-fl="' + e(String(f.uid)) + '" style="cursor:pointer' + nwSt + '"' + (dim ? ' opacity=".18"' : '') + '><path d="' + A.d + '" fill="none" stroke="transparent" stroke-width="14" pointer-events="stroke"/>'
                + (on ? '<path d="' + A.d + '" fill="none" stroke="#fff" stroke-width="10" stroke-opacity=".18"/>' : '') + '<path d="' + A.d + '" fill="none" stroke="' + col + '" stroke-width="7" stroke-opacity=".14"/><path d="' + A.d + '" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-opacity=".55"' + (ret ? ' stroke-dasharray="5 4"' : '') + ' marker-end="url(#tm-pmap-ar)"/>'
                + '<path d="' + arcPart(A, F.p) + '" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-opacity=".5"/>' + tail + '<path class="tm-pmap-flow" d="' + arcPart(A, F.p) + '" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 12" style="animation-delay:' + fd + '"/>'
                + '<g transform="translate(' + pp.x.toFixed(1) + ' ' + pp.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')">' + this._ship(f.missionType, F.hostile, col) + '</g></g>';   // [55.040] statek zamiast samolociku
            labels.push({ uid: String(f.uid), A: A, col: col, dim: dim, ab: ret ? '↩' : '→',   /* [55.041] sama ikonka kierunku: → leci, ↩ wraca (misję niesie kolor) */ txt: (ret ? '↩ ' : '') + this._mn(f) + (F.est ? '' : ' ' + Math.round(F.p * 100) + '%') + ' · ' + this._t(F.left) }); });
        // ekspedycje: pionowe trasy planeta → pas „Ekspedycje” szukają wolnego przejścia (odgięcie w bok, gdy na drodze stoi planeta lub inna trasa); przy samolociku tylko mały licznik czasu, reszta po kliknięciu (karta planety)
        const BY = L.band, xtaken = [], PV = vis(), pd = o => 'M' + o.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L'); let ex0 = '', ex1 = '';
        const poly = (pts, t) => { const Ls = [], tot = pts.slice(1).reduce((a, q, k) => { const l = Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]); Ls.push(l); return a + l; }, 0), w = tot * Math.max(0, Math.min(1, t)), out = [pts[0]]; let acc = 0, end = pts[0], ang = 90;
            for (let k = 0; k < Ls.length; k++) { ang = Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]) * 180 / Math.PI; if (acc + Ls[k] >= w) { const f = Ls[k] ? (w - acc) / Ls[k] : 0; end = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; out.push(end); return { d: pd(out), end: end, ang: ang }; } acc += Ls[k]; out.push(pts[k + 1]); end = pts[k + 1]; }
            return { d: pd(out), end: end, ang: ang }; };
        Object.keys(expBy).sort((a, b) => L.pos(this._xyz(a) || [0, 0, 0]).x - L.pos(this._xyz(b) || [0, 0, 0]).x).forEach(k => { const p = pl.find(q => q.k === k); if (!p || !inG(p.a) || hid[k]) return;
            const q = L.pos(p.a), ex = expBy[k].slice().sort((x, y) => x.left - y.left).slice(0, 3), n = ex.length, y0 = q.y + R + 36; let sh = 0;
            for (const c of [0, -22, 22, -44, 44, -66, 66]) { const bad = PV.some(o => o.y > q.y + R && Math.abs(o.x - (q.x + c)) < R + 9 + (n - 1) * 5) || xtaken.some(t => Math.abs(t - (q.x + c)) < 12 + (n - 1) * 10); if (!bad) { sh = c; break; } } xtaken.push(q.x + sh);
            let g = '<g class="tm-pmap-exb" data-k="' + e(k) + '" style="cursor:pointer"' + ((hu != null ? !ex.some(F => String(F.f.uid) === hu) : (hp && hp !== k)) ? ' opacity=".18"' : '') + '>';
            ex.forEach((F, j) => { const dx = (j - (n - 1) / 2) * 9, xs = q.x + dx * .4, xe = q.x + sh + dx, ret = !!F.f.isReturn, sp = String(F.f.missionType) !== '15', pts = [[xs, y0], [xs, y0 + 10], [xe, y0 + 22], [xe, BY]], pr = poly(ret ? pts.slice().reverse() : pts, F.p);
                ex0 += '<path d="' + pd(pts) + '" fill="none" stroke="#a97bff" stroke-opacity=".16"/>';
                g += '<g data-fl="' + e(String(F.f.uid)) + '"><path d="' + pd(pts) + '" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"/><path d="' + pr.d + '" fill="none" stroke="' + (ret ? '#8fa8d0' : sp ? this._mcol(F.f, false) : 'url(#tm-pmap-xg)') + '" stroke-width="2.4" stroke-linecap="round"' + (ret ? ' stroke-dasharray="4 3"' : '') + ' filter="url(#tm-pmap-glow)"/>'
                    + '<g transform="translate(' + pr.end[0].toFixed(1) + ' ' + pr.end[1].toFixed(1) + ') rotate(' + pr.ang.toFixed(1) + ')"><path d="M-8 0L-14 0" stroke="' + (ret ? '#b9c8e6' : '#e6dbff') + '" stroke-width="2" stroke-linecap="round" opacity=".5"/><path class="tm-pmap-xplane" d="M6.8 0L2.5 -1.9L-0.6 -2.2L-3.7 -5L-5 -5L-3.7 -1.6L-5.6 -1.2L-6.2 -2.5L-7.4 -2.5L-6.8 0L-7.4 2.5L-6.2 2.5L-5.6 1.2L-3.7 1.6L-5 5L-3.7 5L-0.6 2.2L2.5 1.9Z" fill="' + (ret ? '#b9c8e6' : '#e6dbff') + '"/></g>'
                    + '<text class="tm-pmap-xt" x="' + (pr.end[0] + 9).toFixed(1) + '" y="' + (pr.end[1] + 3).toFixed(1) + '" fill="' + (ret ? '#b9c8e6' : '#d9c8ff') + '">' + e((sp ? (String(F.f.missionType) === '6' ? '👁 ' : this._mn(F.f, '') + ' ') : '') + this._t(F.left)) + '</text></g>'; });   // [55.033] misja inna niż ekspedycja na poz. 16 (np. Szpieguj) — w pasie „Ekspedycje”, kolor misji + ikona
            ex1 += g + '</g>'; });
        if (ex0) s += '<rect x="56" y="' + (BY - 40) + '" width="' + (L.W - 64) + '" height="54" rx="10" fill="url(#tm-pmap-band)"/><line x1="56" y1="' + BY + '" x2="' + (L.W - 8) + '" y2="' + BY + '" stroke="#a97bff" stroke-opacity=".75" stroke-width="1.5" filter="url(#tm-pmap-glow)"/><text x="62" y="' + (BY + 22) + '" fill="#b48cff" font-size="12">◆ Ekspedycje · poz. 16</text>' + ex0 + ex1;
        if (md !== 'fly') s = s.slice(0, s0) + '<g opacity=".12" pointer-events="none">' + s.slice(s0) + '</g>';   // [55.141] tryb inny niż Loty: trasy i ekspedycje mocno przygaszone
        // podgląd zwózki: po kliknięciu planety z brakami — złota kreska od dawcy z opisem (surowce, statki, czas lotu)
        try { const S = this.sel ? App.GoalPlus.summary().find(g => g.p === this.sel && g.tr) : null, fk = S ? S.tr.from.replace(/m$/, '') : '', fa = this._xyz(fk), ta = S ? this._xyz(S.p) : null;
            if (S && fa && ta && inG(fa) && inG(ta) && fk !== S.p) { const a = L.pos(fa), b = L.pos(ta), fs = App.GoalPlus.flightSec(S.tr.from, S.p), am = ['m', 'c', 'd'].filter(r => S.tr.amt[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + this._k(S.tr.amt[r])).join(' · ');
                const A = arc(a, b); s += '<path d="' + A.d + '" fill="none" stroke="#f2c14e" stroke-width="6" stroke-opacity=".18"/><path d="' + A.d + '" fill="none" stroke="#f2c14e" stroke-width="2.2" stroke-dasharray="8 5" marker-end="url(#tm-pmap-ar)"/>';
                labels.push({ A: A, col: '#f2c14e', txt: '🚚 ' + am + ' · ' + S.tr.ships + '× ' + (S.tr.shipName || 'DT') + (fs ? ' · lot ' + this._t(fs.s) + (fs.est ? ' ~' : '') : '') }); } } catch (_) { /* brak celów */ }
        const retTo = {}; fl.forEach(F => { if (F.f.isReturn && !F.hostile && !F.dM) { const k = this._key(F.d); if (retTo[k] == null || F.left < retTo[k]) retTo[k] = F.left; } });   // [55.095] powrót floty: najbliższe ETA przy planecie docelowej
        // planety
        const PU = {}, NT = App.Storage.get('ogc_map_notes', {}) || {}; { const nP = Date.now(); Object.keys(this._pulse || {}).forEach(k => { if (nP - this._pulse[k].t < 9000) PU[k] = this._pulse[k]; }); }
        pl.filter(p => inG(p.a) && !hid[p.k]).forEach(p => { const st = this.store(p.k), q = L.pos(p.a), qs = Q.by[p.k] || [], gc = gcount[p.k] || 0, sel = this.sel === p.k, on = cur === p.k, LY = this._modeLy(md, p, st, qs, bestP) || this.layer(p, st, qs), po = this._modeOp(md, st, qs, bestP);
            const stc = (hostTo[p.k] ? '#ff5a5a' : LY ? LY.col : st.some(x => x && x.f >= .999) ? '#ff8a3a' : qs.length ? '#f2c14e' : '#3fd8ea'), KC = { '🏗': '#f2c14e', '🔬': '#6fa8ff', '🚀': '#4fd18f' }, q0 = qs.length ? qs.slice().sort((a, b) => a.left - b.left)[0] : null, rt = retTo[p.k], ri = Math.round(R * .66), IC = { '🏗': '<path d="M11.414 10l-7.383 7.418a2.091 2.091 0 0 0 0 2.967a2.11 2.11 0 0 0 2.976 0l7.407 -7.385"/><path d="M18.121 15.293l2.586 -2.586a1 1 0 0 0 0 -1.414l-7.586 -7.586a1 1 0 0 0 -1.414 0l-2.586 2.586a1 1 0 0 0 0 1.414l7.586 7.586a1 1 0 0 0 1.414 0z"/>', '🔬': '<path d="M9 3l6 0"/><path d="M10 9l4 0"/><path d="M10 3v6l-4 11a.7 .7 0 0 0 .5 1h11a.7 .7 0 0 0 .5 -1l-4 -11v-6"/>', '🚀': '<path d="M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3"/><path d="M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3"/><path d="M15 9m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>' }, rtx = rt != null ? '↩ ' + this._t(rt) : '', rw = rtx.length * 6 + 14;
            const prog = (q0 ? '<circle r="' + R + '" fill="none" stroke="#07101f" stroke-opacity=".55" stroke-width="5"/><circle r="' + R + '" fill="none" stroke="' + KC[q0.t] + '" stroke-width="4.5" stroke-linecap="round" pathLength="100" stroke-dasharray="' + (q0.f * 100).toFixed(1) + ' 100" transform="rotate(-90)"/><circle r="' + ri + '" fill="#07101f" fill-opacity=".9" stroke="' + KC[q0.t] + '" stroke-width="1.2"/><g pointer-events="none" fill="none" stroke="' + KC[q0.t] + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" transform="scale(' + (ri * 1.25 / 24).toFixed(3) + ') translate(-12 -12)">' + IC[q0.t] + '</g>' + (qs.length > 1 ? '<circle cx="' + Math.round(R * .78) + '" cy="' + Math.round(R * .78) + '" r="7" fill="' + KC[q0.t] + '"/><text x="' + Math.round(R * .78) + '" y="' + (Math.round(R * .78) + 3.5) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#07101f" pointer-events="none">' + qs.length + '</text>' : '') : '')
                + (rt != null ? '<circle r="' + (R + 4) + '" fill="none" stroke="#7ff2ff" stroke-width="2.5" stroke-dasharray="7 4" opacity=".95"/><g pointer-events="none" transform="translate(0 ' + -(R + 15) + ')"><rect x="' + -(rw / 2) + '" y="-8" width="' + rw + '" height="16" rx="8" fill="#06202b" stroke="#7ff2ff"/><text y="4" text-anchor="middle" font-size="10" font-weight="700" fill="#aef6ff">' + e(rtx) + '</text></g>' : '');
            s += '<g class="tm-pmap-n" data-k="' + e(p.k) + '"' + (focus && !rel[p.k] ? ' opacity=".3"' : '') + ' transform="translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')">'
                + (on ? '<circle r="' + (R + 5) + '" fill="none" stroke="#63e0a1" stroke-width="1.5" stroke-dasharray="3 3"/>' : '')
                + (sel ? '<circle r="' + (R + 6) + '" fill="none" stroke="#fff" stroke-width="1.5"/>' : '')
                + (this.msel && this.msel[p.k] ? '<circle r="' + (R + 10) + '" fill="none" stroke="#5b9dff" stroke-width="3"/><g transform="translate(' + Math.round(R * .8) + ' ' + -Math.round(R * 1.05) + ')" pointer-events="none"><circle r="8" fill="#5b9dff"/><path d="M-4 0.5L-1 3.5L4.5 -3" fill="none" stroke="#07101f" stroke-width="2" stroke-linecap="round"/></g>' : '')
                + (PU[p.k] ? [0, 1, 2].map(i => '<circle class="tm-pmap-arr" r="' + (R + 3) + '" fill="none" stroke="#63e0a1" stroke-width="2.5" style="animation-delay:-' + ((((Date.now() - PU[p.k].t) + i * 600) % 1800) / 1000).toFixed(2) + 's"/>').join('') : '')
                + '<g opacity="' + po + '"><circle r="' + Math.round(R * 1.95) + '" fill="' + stc + '" opacity=".05"/><circle r="' + Math.round(R * 1.55) + '" fill="' + stc + '" opacity=".08"/><circle r="' + Math.round(R * 1.25) + '" fill="' + stc + '" opacity=".14"/><circle r="' + R + '" fill="#1a3a66"/>' + (IM[p.id] ? '<image href="' + e(IM[p.id]) + '" x="' + -R + '" y="' + -R + '" width="' + 2 * R + '" height="' + 2 * R + '" clip-path="url(#tm-pmap-clip)"/>' : this._fallbackPlanet(p.k, R)) + '<circle r="' + R + '" fill="url(#tm-pmap-sph)" pointer-events="none"/>' + this._modeTint(md, LY, R) + '</g>'
                + '<circle r="' + R + '" fill="none" stroke="' + stc + '" stroke-width="' + (hostTo[p.k] ? 3 : LY ? 4 : 2) + '"/>'
                + (hostTo[p.k] ? '<circle class="tm-pmap-pulse" r="' + (R + 3) + '" fill="none" stroke="#ff5a5a" style="animation-delay:-' + ((Date.now() % 1400) / 1000).toFixed(2) + 's"/>' : st.some(x => x && x.f >= .999) ? '<circle class="tm-pmap-blink" r="' + (R + 3) + '" fill="none" stroke="#ff8a3a" stroke-width="3" style="animation-delay:-' + ((Date.now() % 2400) / 1000).toFixed(2) + 's"/>' : '')
               
                + prog + (!this.bars() ? '' : st.map((x, i) => { if (!x) return ''; const w = (2 * R - 4) / 3, bx = -R + i * (w + 2), cl = x.f >= .999 ? '#ff5a5a' : x.f >= (App.PlanetList.WARN || .9) ? '#f2c14e' : ['#a9b4c2', '#6fa8ff', '#4fd18f'][i];
                    return '<rect x="' + bx.toFixed(1) + '" y="' + (R + 5) + '" width="' + w.toFixed(1) + '" height="4" rx="2" fill="#0b1524" stroke="#1b3355" stroke-width=".5"/><rect x="' + bx.toFixed(1) + '" y="' + (R + 5) + '" width="' + (w * Math.min(1, x.f)).toFixed(1) + '" height="4" rx="2" fill="' + cl + '"/>'; }).join(''))
                + (p.moon ? '<g class="tm-pmap-mn" data-k="' + e(p.k) + '" style="cursor:pointer" transform="translate(' + Math.round(R * .9) + ' ' + -Math.round(R * .85) + ')"><title>🌙 Księżyc — kliknij, żeby otworzyć jego kartę</title><circle r="' + (Math.round(R * .45) + 6) + '" fill="transparent"/>' + (sel && this.tab === 'moon' ? '<circle r="' + (Math.round(R * .45) + 4) + '" fill="none" stroke="#fff" stroke-width="1.5"/>' : '') + '<circle r="' + (Math.round(R * .45) + 1) + '" fill="#0b1524"/>' + (IM[p.moon] ? '<image href="' + e(IM[p.moon]) + '" x="' + -Math.round(R * .45) + '" y="' + -Math.round(R * .45) + '" width="' + 2 * Math.round(R * .45) + '" height="' + 2 * Math.round(R * .45) + '" clip-path="url(#tm-pmap-clip2)"/>' : '<circle r="4.5" fill="#cbd6e4"/>') + '</g>' : '')
                + (gc ? '<text x="' + (-R - 11) + '" y="' + (R + 2) + '" font-size="12">🎯</text>' : '') + (fromK[p.k] ? '<text x="' + (-R - 11) + '" y="-' + (R - 8) + '" font-size="14">✈</text>' : '')
                + (function() { const nm = p.r.name || p.k.replace(/[\[\]]/g, ''), fs = Math.max(6.5, Math.min(12, (gap < 1e8 ? gap * 1.6 : 90) / (nm.length * .58)) * Math.min(1, .7 + .3 * L.sc)); return '<text class="tm-pmap-name" x="0" y="' + (R + 19) + '" text-anchor="middle" style="font-size:' + fs.toFixed(1) + 'px">' + e(p.r.name || 'Planeta') + '</text><text class="tm-pmap-co" x="0" y="' + (R + 30) + '" text-anchor="middle">' + e(p.k.replace(/[\[\]]/g, '')) + (LY ? ' · <tspan fill="' + LY.col + '" font-weight="700">' + e(LY.txt) + '</tspan>' : '') + '</text>'; })()
                + (NT[p.k] ? (function() { const nt = String(NT[p.k]), w = Math.round(nt.length * 5.8 + 14); return '<g pointer-events="none"><rect x="' + -w / 2 + '" y="' + (R + 35) + '" width="' + w + '" height="15" rx="7.5" fill="#3a2c0c" stroke="#f2c14e" stroke-opacity=".8"/><text x="0" y="' + (R + 46) + '" text-anchor="middle" font-size="10" fill="#f2c14e">' + e(nt) + '</text></g>'; })() : '')
                + (q0 ? '<text class="tm-pmap-q" opacity="' + (this._hp === p.k ? 1 : 0) + '" x="0" y="' + -(R + (rt != null ? 30 : 10)) + '" text-anchor="middle" fill="' + KC[q0.t] + '">' + q0.t + ' ' + e(this._t(q0.left)) + (qs.length > 1 ? ' +' + (qs.length - 1) : '') + '</text>' : '') + '</g>'; });   // [55.095] czas tylko po najechaniu (obwódka pokazuje postęp)
        Object.keys(ghost).forEach(k => { const c = ghost[k]; if (!inG(c)) return; const q = L.pos(c); s += '<g transform="translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')">' + (ghostA[k] ? '<circle class="tm-pmap-an" r="6" fill="#2a0a45" stroke="#e879f9" stroke-width="1.8"/><circle r="1.8" fill="#e879f9"/>' : '<rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#0b1524" stroke="#f2c14e" stroke-width="1.6"/>') + '<title>' + e(k + ' — ' + (ghostM[k] || []).join(', ')) + '</title><text x="11" y="3.5" fill="' + (ghostA[k] ? '#e879f9' : '#f2c14e') + '" font-size="10" style="paint-order:stroke;stroke:#050b14;stroke-width:3px">' + e(this._gtxt(k, fl)) + '</text></g>'; });
        // opisy lotów: poziome, z tłem; szukam wolnego miejsca wzdłuż kreski, żeby nie nachodziły na siebie ani na planety
        const taken = pl.filter(p => inG(p.a)).map(p => { const q = L.pos(p.a); return [q.x - R - 6, q.y - R - 18, q.x + R + 6, q.y + R + 14]; });
        Object.keys(ghost).forEach(k => { if (inG(ghost[k])) { const q = L.pos(ghost[k]); taken.push(L.gb && L.gb[k] ? L.gb[k] : [q.x - 10, q.y - 10, q.x + 10, q.y + 10]); } });
        const hit = (r, o) => !(r[2] < o[0] || r[0] > o[2] || r[3] < o[1] || r[1] > o[3]), TS = [.5, .38, .62, .27, .73, .18, .82, .1, .9, .44, .56, .33, .67, .22, .78];
        labels.forEach(lb => { const full = lb.uid == null || lb.uid === this._hov || lb.uid === this.hl || lb.uid === this._tl, T = full ? lb.txt : lb.ab; if (!full) return;   // [55.042] pigułka tylko po najechaniu na trasę (lub zaznaczeniu); [55.040] mini pigułka z literą misji (T, S, E…); pełny podpis dopiero po najechaniu na trasę (lub po zaznaczeniu)
            const w = T.length * (full ? 7 : 9) + 14; let best = null;
            for (let i = 0; i < TS.length * 3 && !best; i++) { const t = TS[i % TS.length], sh = Math.floor(i / TS.length) * 22 * (i % 2 ? 1 : -1), q = lb.A.pt(t), cx = Math.max(w / 2 + 58, Math.min(L.W - w / 2 - 6, q.x)), cy = q.y + sh, r = [cx - w / 2, cy - 10, cx + w / 2, cy + 10];
                if (!taken.some(o => hit(r, o))) best = { r: r, cx: cx, cy: cy }; }
            if (!best) { const q = lb.A.pt(.5), cx = Math.max(w / 2 + 58, Math.min(L.W - w / 2 - 6, q.x)), cy = q.y; best = { r: [cx - w / 2, cy - 10, cx + w / 2, cy + 10], cx: cx, cy: cy }; }
            taken.push(best.r); s += '<rect pointer-events="none" x="' + best.r[0].toFixed(1) + '" y="' + best.r[1].toFixed(1) + '" width="' + w + '" height="20" rx="10" fill="#050b16" fill-opacity="' + (lb.dim ? '.3' : '.92') + '" stroke="' + lb.col + '" stroke-width="1.2" stroke-opacity="' + (lb.dim ? '.25' : '1') + '"/><text class="tm-pmap-fl" pointer-events="none" opacity="' + (lb.dim ? '.25' : '1') + '" x="' + best.cx.toFixed(1) + '" y="' + (best.cy + 4.5).toFixed(1) + '" text-anchor="middle" fill="' + lb.col + '">' + e(T) + '</text>'; });
        if (!pl.length) s += '<text x="500" y="300" text-anchor="middle" fill="#8298af" font-size="15">Brak znanych planet — odśwież listę planet (⟳).</text>';
        const pts = {}; pl.forEach(p => { if (inG(p.a) && !hid[p.k]) { const q = L.pos(p.a); pts[p.k] = { x: q.x, y: q.y }; } });
        this._seenInit = true; return { svg: s + '</svg>', hidden: hidden, Q: Q, n: fl.length, nx: fl.filter(F => F.x && !F.hostile).length, nh: fl.filter(F => F.hostile).length, pts: pts, V: V, W: L.W, H: L.H };
    },
    // [55.042] statki stojące na planecie / księżycu (z ogc_fleet_by_planet, uzupełniane przy wejściu na flotę/stocznię)
    shipsHtml: function(key) {
        const N = { 202: 'MT', 203: 'DT', 204: 'LM', 205: 'CM', 206: 'Kr', 207: 'OW', 208: 'Kol', 209: 'Rec', 210: 'Sonda', 211: 'Bomb', 212: 'Sat', 213: 'Nisz', 214: 'GŚ', 215: 'Panc', 217: 'Crawler', 218: 'Rozpr', 219: 'Pion' };
        const FB = App.Storage.get('ogc_fleet_by_planet', {}) || {}, m = FB[key]; if (!m) return '<div class="tm-pmap-row"><span>🚀 Statki</span><b style="color:#8298af">brak danych</b></div>';
        const ids = Object.keys(m).filter(i => m[i] > 0 && N[i]); if (!ids.length) return '<div class="tm-pmap-row"><span>🚀 Statki</span><b style="color:#8298af">brak</b></div>';
        return '<div class="tm-pmap-ships"><span>🚀 Statki:</span> ' + ids.map(i => '<i title="' + N[i] + '">' + N[i] + ' <b>' + this._k(m[i]) + '</b></i>').join('') + '</div>';
    },
    // [55.042] ✕/↩ dla zaznaczonego lotu: zawróć (natywny link „Zawróć” z listy zdarzeń) po potwierdzeniu
    recall: function(uid) {
        const F = this.flights().find(x => String(x.f.uid) === String(uid)); if (!F || F.f.isReturn || !F.f.recallId) { App.GoalPlus._note('Tego lotu nie da się zawrócić'); return; }
        const a = document.querySelector('a.recallFleet[data-fleet-id="' + F.f.recallId + '"]');
        if (!a) { App.GoalPlus._note('Rozwiń listę zdarzeń w grze (pasek „Zdarzenia”) i spróbuj ponownie — link „Zawróć” nie jest jeszcze w stronie.'); return; }
        if (!confirm('Zawrócić lot „' + this._mn(F.f, 'flota') + '” (' + this._key(F.o) + ' → ' + this._key(F.d) + ')?')) return;
        a.click(); this.hl = null; setTimeout(() => this.render(), 600);
    },
    // [55.042] 🛟 Ratuj flotę: po wybraniu planety zapasowej startuje wysyłka WSZYSTKICH statków + surowców (Dalej/Wyślij klikasz sam)
    saveFleet: function(from, to) {
        if (!confirm('🛟 Uratować flotę z ' + from + ' → ' + to + '?\n\nZostaną wybrane wszystkie statki i maksymalny ładunek (misja: Stacjonuj). Na formularzu floty sam klikasz „Dalej” i „Wyślij”.')) return;
        this.pick = false; this.close(); try { App.GoalPlus.startFill({ from: from, to: to, mission: 4, all: true, allShips: true }); } catch (err) { App.Logger.error('PlanetMap.save', err); }
    },
    card: function() {
        const p = this.planets().find(x => x.k === this.sel); if (!p) return ''; const e = this._esc.bind(this), Q = this.queues(), qs = (Q.by[p.k] || []).filter(x => !x.moon);
        const tabs = p.moon ? '<div class="tm-pmap-tabs"><span class="am-chip' + (this.tab === 'moon' ? '' : ' on') + '" data-mp="tab:planet">🪐 Planeta</span><span class="am-chip' + (this.tab === 'moon' ? ' on' : '') + '" data-mp="tab:moon">🌙 Księżyc</span></div>' : '';
        if (this.tab === 'moon' && p.moon) return this.cardMoon(p, tabs);
        const L = App.GoalPlus._live ? App.GoalPlus._live(p.r) : p.r, base = 'index.php?page=ingame&component=', cp = p.id ? '&cp=' + p.id : '', a = p.a;
        const ic = [['overview', '👁', 'Podgląd'], ['supplies', '⛏', 'Surowce'], ['lfbuildings', '🧬', 'Forma życia'], ['research', '🔬', 'Badania'], ['facilities', '🏭', 'Stacja'], ['shipyard', '🚀', 'Stocznia'], ['defenses', '🛡', 'Obrona'], ['fleetdispatch', '✈', 'Flota']]
            .map(x => '<a class="tm-pmap-ic" href="' + base + x[0] + cp + '" title="' + x[2] + '">' + x[1] + '<small>' + x[2] + '</small></a>').join('')
            + '<a class="tm-pmap-ic" href="' + base + 'galaxy' + cp + '&galaxy=' + a[0] + '&system=' + a[1] + '&position=' + a[2] + '" title="Galaktyka">🌌<small>Galaktyka</small></a>'
            + '<a class="tm-pmap-ic" href="' + base + 'fleetdispatch' + cp + '&galaxy=' + a[0] + '&system=' + a[1] + '&position=16&type=1&mission=15" title="Formularz floty z celem 16 i misją Ekspedycja">🚀<small>Ekspedycja</small></a>';
        const moon = p.moon ? '<div class="tm-pmap-row"><span>🌙 Księżyc</span><b><a href="' + base + 'overview&cp=' + p.moon + '">podgląd</a> · <a href="' + base + 'fleetdispatch&cp=' + p.moon + '">flota</a> · <a href="' + base + 'facilities&cp=' + p.moon + '&opengate=1">teleporter</a></b></div>' : '';
        const IM = this.imgs(), mine = this.flights().filter(F => this._key(F.o) === p.k).sort((x, y) => x.left - y.left);
        const fls = mine.slice(0, 8).map(F => '<div class="tm-pmap-row"><span>' + (F.x ? '🚀' : '✈') + ' ' + e((F.f.isReturn ? '↩ ' : '') + this._mn(F.f, 'Lot') + (F.est ? '' : ' ' + Math.round(F.p * 100) + '%')) + '</span><b style="color:#f2c14e">' + this._t(F.left) + '</b></div>').join('');
        return '<div class="tm-pmap-ct">' + (IM[p.id] ? '<img src="' + e(IM[p.id]) + '" width="44" height="44" alt="">' : '') + '<div><b>' + e(p.r.name || 'Planeta') + '</b><br><span>' + e(p.k) + '</span></div><button type="button" class="am-x" data-mp="close">✕</button></div>'
            + tabs + fls + this.noteRow(p)
            + (qs.length ? qs.map(x => '<div class="tm-pmap-row"><span>' + x.t + ' ' + e(x.txt) + '</span><b style="color:#f2c14e">' + this._t(x.left) + '</b></div>').join('') : '')
            + this.extra(p) + this.shipsHtml(p.k)
            + '<div class="tm-pmap-sep"></div><div class="tm-pmap-row"><span>⛏ Metal</span><b>' + this._k(L.m) + '</b></div><div class="tm-pmap-row"><span>💎 Kryształ</span><b>' + this._k(L.c) + '</b></div><div class="tm-pmap-row"><span>🧪 Deuter</span><b>' + this._k(L.d) + '</b></div>'
            + '<div class="tm-pmap-ics">' + ic + '</div>'
            + '<div class="tm-pmap-btns"><a class="tm-pmap-go" href="' + base + 'overview' + cp + '">➜ Przejdź do planety</a><button type="button" class="am-chip on" data-mp="fill">🚚 Dowieź braki</button></div>';
    },
    cardMoon: function(p, tabs) {   // karta księżyca: jego surowce, kolejki, skróty (z cp księżyca), falanga i teleporter
        const e = this._esc.bind(this), IM = this.imgs(), qs = (this.queues().by[p.k] || []).filter(x => x.moon), base = 'index.php?page=ingame&component=', cp = '&cp=' + p.moon, a = p.a; let L = null;
        try { L = p.rm && p.rm.m != null && App.GoalPlus._live ? App.GoalPlus._live(p.rm) : (p.rm && p.rm.m != null ? p.rm : null); } catch (_) { L = null; }
        const ic = [['overview', '👁', 'Podgląd'], ['facilities', '🏭', 'Stacja'], ['shipyard', '🚀', 'Stocznia'], ['defenses', '🛡', 'Obrona'], ['fleetdispatch', '✈', 'Flota']]
            .map(x => '<a class="tm-pmap-ic" href="' + base + x[0] + cp + '" title="' + x[2] + '">' + x[1] + '<small>' + x[2] + '</small></a>').join('')
            + '<a class="tm-pmap-ic" href="' + base + 'galaxy' + cp + '&galaxy=' + a[0] + '&system=' + a[1] + '&position=' + a[2] + '" title="Falanga czujników (widok galaktyki z księżyca)">📡<small>Falanga</small></a>'
            + '<a class="tm-pmap-ic" href="' + base + 'facilities' + cp + '&opengate=1" title="Teleporter">🌀<small>Teleporter</small></a>';
        return '<div class="tm-pmap-ct">' + (IM[p.moon] ? '<img src="' + e(IM[p.moon]) + '" width="44" height="44" alt="">' : '<span style="font-size:30px">🌙</span>') + '<div><b>Księżyc · ' + e(p.r.name || 'Planeta') + '</b><br><span>' + e(p.k) + '</span></div><button type="button" class="am-x" data-mp="close">✕</button></div>'
            + tabs + qs.map(x => '<div class="tm-pmap-row"><span>' + x.t + ' ' + e(x.txt) + '</span><b style="color:#f2c14e">' + this._t(x.left) + '</b></div>').join('') + this.shipsHtml(p.k + 'm')
            + '<div class="tm-pmap-sep"></div>' + (L ? '<div class="tm-pmap-row"><span>⛏ Metal</span><b>' + this._k(L.m) + '</b></div><div class="tm-pmap-row"><span>💎 Kryształ</span><b>' + this._k(L.c) + '</b></div><div class="tm-pmap-row"><span>🧪 Deuter</span><b>' + this._k(L.d) + '</b></div>' : '<div class="tm-pmap-row"><span>Surowce</span><b style="color:#8298af">brak danych — wejdź na księżyc</b></div>')
            + '<div class="tm-pmap-ics">' + ic + '</div><div class="tm-pmap-btns"><a class="tm-pmap-go" href="' + base + 'overview' + cp + '">➜ Przejdź na księżyc</a></div>';
    },
    // pasek ostrzeżenia o wrogiej flocie nad mapą (klik = pokaż trasę i planetę celu)
    renderSide: function(body) {
        const e = this._esc.bind(this), pl = this.planets(), nm = c => { const k = this._key(c), p = pl.find(x => x.k === k); return p && p.r.name ? p.r.name : k.replace(/[\[\]]/g, ''); };
        const fl = this.flights().sort((a, b) => (b.hostile ? 1 : 0) - (a.hostile ? 1 : 0) || a.left - b.left), host = fl.filter(F => F.hostile);
        const al = body.querySelector('#tm-pmap-alert');
        if (host.length) { const F = host[0]; al.style.display = 'block'; const t = '⚠ ' + this._mn(F.f, 'Wroga flota') + ' → ' + nm(F.d) + ' · za ' + this._t(F.left) + (host.length > 1 ? ' (+' + (host.length - 1) + ' więcej)' : '') + ' · klik = pokaż';
            const h = '<span>' + e(t) + '</span> <span class="am-chip on" data-mp="save" data-k="' + e(this._key(F.d)) + '" title="Wyślij wszystkie statki z zagrożonej planety na inną (sam klikasz Dalej/Wyślij)" style="margin-left:10px">🛟 Ratuj flotę</span>';
            if (al._h !== h) { al._h = h; al.innerHTML = h; } } else { al.style.display = 'none'; al._h = ''; }
        const ac = body.querySelector('#tm-pmap-act'), HF = this.hl != null ? fl.find(F => String(F.f.uid) === String(this.hl)) : null;   // pasek akcji zaznaczonego lotu
        if (ac) { if (HF) { const h = '<span>' + e((HF.f.isReturn ? '↩ ' : '') + this._mn(HF.f, 'Lot')) + ' · ' + e(nm(HF.o)) + ' → ' + e(nm(HF.d)) + '</span>' + (!HF.f.isReturn && HF.f.isOwn !== false && !HF.hostile && HF.f.recallId ? '<button type="button" class="am-chip on" data-mp="recall:' + e(String(HF.f.uid)) + '">↩ Zawróć</button>' : '') + '<button type="button" class="am-chip" data-mp="unhl">✕</button>'; ac.style.display = 'flex'; if (ac._h !== h) { ac._h = h; ac.innerHTML = h; } } else { ac.style.display = 'none'; ac._h = ''; } }
    },
    // warstwy mapy: koloruje obwódkę planety i dopisuje wartość pod kółkiem (magazyny / kolejki budowy / wolne pola)
    lay: function() { return App.Storage.get('ogc_map_lay', null) || ''; },
    // [55.141] tryby widoku mapy: fly = Loty (jak dawniej), prod = przezroczystość ∝ produkcji, store = kolor wg zapełnienia magazynu, queue = postęp kolejki budowy
    mode: function() { const v = App.Storage.getRaw('ogc_map_mode', 'fly'); return /^(fly|prod|store|queue)$/.test(v) ? v : 'fly'; },
    _pv: function(st) { const W = [1, 1.5, 3]; return (st || []).reduce((a, x, i) => a + (x && x.prod > 0 ? x.prod * W[i] : 0), 0); },   // wartość produkcji/h (M:K:D = 1:1,5:3)
    _modeLy: function(md, p, st, qs, best) {
        if (md === 'prod') { const v = this._pv(st); return v > 0 ? { col: '#63e0a1', txt: '+' + this._k(v) + '/h' } : { col: '#6c86a4', txt: 'brak danych' }; }
        if (md === 'store') { if (!st.some(Boolean)) return { col: '#6c86a4', txt: 'brak danych' }; const mx = Math.max.apply(null, st.map(x => x ? x.f : 0)); return { col: mx > .85 ? '#ff5a5a' : mx >= .65 ? '#f2c14e' : '#63e0a1', txt: Math.round(mx * 100) + '%' }; }
        if (md === 'queue') { const q0 = (qs || []).slice().sort((a, b) => a.left - b.left)[0]; return q0 ? { col: { '🏗': '#f2c14e', '🔬': '#6fa8ff', '🚀': '#4fd18f' }[q0.t] || '#f2c14e', txt: Math.round(q0.f * 100) + '% · ' + this._t(q0.left) } : { col: '#6c86a4', txt: 'brak kolejki' }; }
        return null; },
    _modeOp: function(md, st, qs, best) { if (md === 'prod') return (best > 0 ? .25 + .75 * Math.min(1, this._pv(st) / best) : .25).toFixed(2); if (md === 'queue') return qs && qs.length ? '1' : '.4'; return '1'; },
    _modeTint: function(md, LY, R) { return md === 'store' && LY ? '<circle r="' + R + '" fill="' + LY.col + '" fill-opacity=".5"/>' : ''; },
    layer: function(p, st, qs) {
        const m = this.lay(); if (!m) return null;
        if (m === 'store') { if (!st.some(Boolean)) return { col: '#6c86a4', txt: 'brak danych' };
            const mx = Math.max.apply(null, st.map(x => x ? x.f : 0)), soon = st.map(x => x && x.f < .999 && x.prod > 0 ? (x.cap - x.v) / x.prod : null).filter(h => h != null).sort((a, b) => a - b)[0];
            return mx >= .999 ? { col: '#ff5a5a', txt: 'pełny!' } : { col: mx >= .9 ? '#ff8a3a' : mx >= .75 ? '#f2c14e' : '#63e0a1', txt: soon != null ? this._hh(soon) : Math.round(mx * 100) + '%' }; }
        if (m === 'queue') { const b = (qs || []).filter(x => !x.moon && x.t === '🏗'); if (!b.length) return { col: '#ff5a5a', txt: 'brak budowy' };
            const mx = Math.max.apply(null, b.map(x => x.left)); return { col: mx < 3600 ? '#f2c14e' : '#63e0a1', txt: this._t(mx) }; }
        if (m === 'field') { const f = p.r && p.r.fields; if (!f || !f[1]) return { col: '#6c86a4', txt: 'brak danych' }; const fr = f[1] - f[0]; return { col: fr <= 3 ? '#ff5a5a' : fr <= 10 ? '#f2c14e' : '#63e0a1', txt: 'wolne ' + fr + '/' + f[1] }; }
        return null;
    },
    helpHtml: function() {
        const MC = (App.EventList && App.EventList.MC) || {}, sw = (t, n) => '<span style="display:inline-block;width:22px;height:3px;border-radius:2px;background:rgb(' + (MC[t] || '63,216,234') + ');vertical-align:middle;margin-right:6px"></span>' + n;
        const li = x => '<li>' + x + '</li>';
        return '<div class="tm-pmap-hh"><b>Mapa planet — instrukcja i legenda</b><button type="button" class="am-x tm-pmap-hx">✕</button></div><div class="tm-pmap-hb">'
            + '<h4>Jak używać</h4><ul>'
            + li('<b>Klik w planetę</b> (albo prawy klik) — karta: surowce, kolejki, skróty do gry. <b>🌙</b> przy planecie otwiera kartę księżyca.')
            + li('<b>Najedź na planetę</b> — podświetlają się jej loty i planety po drugiej stronie, reszta przygasa (z podpisami tras).')
            + li('<b>Najedź na trasę lotu</b> — podpis (misja, postęp, czas) i dymek ze składem floty i surowcami. <b>Klik w trasę</b> — podświetlenie, <b>Esc</b> — zdejmuje.')
            + li('<b>Przeciągnij planetę na planetę</b> (albo <b>🧲 Zbierz</b> i klik w cel) — menu: 🚚 Transportuj / 🏠 Stacjonuj (planeta lub księżyc) / 📦 Wyślij braki. Wybierasz też statek (DT / MT / Pionier / Recykler).')
            + li('<b>Zbierz ze wszystkich planet</b> — skrypt prowadzi przez kolejne planety: otwiera formularz floty z dobraną liczbą statków i pełnym ładunkiem; „Dalej” i „Wyślij” klikasz sam. Pasek u góry: Pomiń ▶ / ✕ Przerwij.')
            + li('<b>Zaznaczony lot</b> (klik w trasę) — na dole pasek <b>↩ Zawróć</b> (z potwierdzeniem; wymaga rozwiniętej listy zdarzeń w grze). <b>🛟 Ratuj flotę</b> na pasku ostrzeżenia o wrogiej flocie: wybierasz planetę zapasową, skrypt zaznacza wszystkie statki i ładunek — „Dalej” i „Wyślij” klikasz sam.')
            + li('Karta planety pokazuje <b>statki na planecie</b> i skrót <b>🚀 Ekspedycja</b>; licznik u góry = zajęte/wszystkie sloty floty i ekspedycji (z paska gry).')
            + li('<b>Własne ułożenie</b> — przytrzymaj planetę ok. pół sekundy i przeciągnij w nowe miejsce (zapamiętane osobno dla widoku „Wszystkie” i każdej galaktyki); <b>↺ układ</b> wraca do automatycznego.')
            + li('<b>Karta po najechaniu</b> na planetę — produkcja na godzinę, magazyny (za ile się zapełnią) i kolejka budowy. <b>🏷 Etykieta</b> (do 20 znaków) wpisujesz w karcie po kliknięciu planety — widać ją pod nazwą.')
            + li('<b>Shift+klik</b> w planetę albo <b>Shift+przeciągnięcie</b> po tle — zaznaczanie wielu planet; na dole pasek <b>🧲 Zbierz / transport do…</b> (tylko z zaznaczonych) i <b>Wyczyść</b>; <b>Esc</b> odznacza.')
            + li('<b>Zielone pulsujące kółka</b> przy planecie i komunikat w rogu — właśnie wróciła flota (albo dotarł lot na Twoją planetę).')
            + li('<b>Widok</b> — kółko myszy = zoom, przeciąganie tła = przesuwanie (zapamiętywane). Filtry: galaktyki, 🌙 tylko z księżycem, 🚀 z ekspedycją, ✈ z lotem.')
            + li('<b>Tryby widoku</b> (chipy Loty / Produkcja / Magazyny / Kolejki) — <b>Produkcja</b>: im mniej produkuje planeta (wartość M:K:D = 1:1,5:3 na godzinę), tym bardziej przezroczysta, podpis „+…/h”; <b>Magazyny</b>: kolor planety wg zapełnienia najpełniejszego magazynu (zielony &lt; 65%, bursztynowy 65–85%, czerwony &gt; 85%); <b>Kolejki</b>: postęp budowy na obwódce, planety bez kolejki przygaszone; w trybach innych niż Loty trasy są mocno przygaszone. Wybór jest zapamiętany.')
            + li('<b>Warstwy</b> pod planetami: 📦 czas do pełnych magazynów · 🔨 kolejki budowy (czerwone = brak) · 🧱 wolne pola zabudowy.')
            + '</ul><h4>Legenda</h4><ul class="tm-pmap-hl">'
            + li(sw(3, 'Transport') + ' &nbsp; ' + sw(4, 'Stacjonuj') + ' &nbsp; ' + sw(5, 'Zatrzymaj'))
            + li(sw(1, 'Atak') + ' &nbsp; ' + sw(6, 'Szpieguj') + ' &nbsp; ' + sw(8, 'Recykling') + ' &nbsp; ' + sw(15, 'Ekspedycja'))
            + li('<b>Mała pigułka</b> na trasie: <b>→</b> leci do celu, <b>↩</b> wraca. Misję pokazuje kolor trasy (jak na liście zdarzeń MT). Najedź na trasę, żeby zobaczyć pełny podpis z nazwą misji, postępem i czasem. Kierunek lotu pokazuje statek.')
            + li('<span style="color:#ff5a5a">▬</span> wroga flota (czerwona obwódka planety celu, pasek ostrzeżenia u góry)')
            + li('<b>- - -</b> przerywana kreska = powrót floty · ✈ samolocik = aktualna pozycja · płynące kropki = przebyta część trasy')
            + li('<span style="color:#f2c14e">◆</span> romb ze współrzędnymi = cel poza Twoimi planetami (np. 👁 Szpieguj)')
            + li('Lot z/na księżyc kończy się przy znaczku księżyca, nie przy planecie.')
            + li('Pionowe kreski w dół do pasa „Ekspedycje” (pozycja 16) — wylot z postępem, powrót przerywany; pigułka = liczba · najbliższy czas. Inne misje na pozycję 16 (np. 👁 Szpieguj) też lecą tą drogą, w kolorze misji.')
            + li('Pierścień pulsuje przy planecie atakowanej, migotanie = magazyn pełny.')
            + '</ul></div>';
    },
    // menu po przeciągnięciu planeta → planeta: gotowe linki do wysyłki floty (cel i misja wypełnione w formularzu gry)
    dropMenu: function(k0, k1, ev) {
        const pl = this.planets(), a = k0 ? pl.find(x => x.k === k0) : null, b = pl.find(x => x.k === k1), dm = this.el.querySelector('#tm-pmap-dm'), wr = this.el.querySelector('#tm-pmap-wrap'); if ((k0 && !a) || !b || !dm) return;
        const e = this._esc.bind(this), nm = x => x.r.name || x.k; this._dm = { a: k0, b: k1, only: !k0 && this._dmOnly && this._dmOnly.length ? this._dmOnly : null }; this._dmOnly = null;
        const row = (ty, lab) => '<div class="tm-pmap-dr"><span>' + lab + '</span><button type="button" class="tm-pmap-dl" data-mp="dm:go:' + ty + ':3">🚚 Transportuj</button><button type="button" class="tm-pmap-dl" data-mp="dm:go:' + ty + ':4">🏠 Stacjonuj</button></div>';
        dm.innerHTML = '<div class="tm-pmap-tt" style="color:#7fd8ff">' + (a ? '✈ ' + e(nm(a)) + ' → ' + e(nm(b)) : '🧲 Zbierz do: ' + e(nm(b))) + '</div>' + row(1, '🪐 ' + e(b.k)) + (b.moon ? row(3, '🌙 Księżyc') : '')
            + '<div class="tm-pmap-dr"><span>📦 Braki celów</span><button type="button" class="tm-pmap-dl" data-mp="dm:miss">Wyślij braki</button></div>'
            + '<div class="tm-pmap-dr"><span>🚀 Statek</span><select id="tm-pmap-dm-ship" style="background:#0a1830;color:#dce9f6;border:1px solid #2f6fb5;border-radius:6px;padding:1px 4px">' + [['203', 'Duży transporter (DT)'], ['202', 'Mały transporter (MT)'], ['219', 'Pionier'], ['209', 'Recykler']].map(s => '<option value="' + s[0] + '"' + (String(App.Storage.get('ogc_map_ship', '') || App.GoalPlus.ship()[0]) === s[0] ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select></div>'
            + '<label class="tm-pmap-dc"><input type="checkbox" id="tm-pmap-dm-all"' + (a ? '' : ' checked disabled') + '>' + (this._dm.only ? ' Zbierz z zaznaczonych planet (' + this._dm.only.filter(x => x !== k1).length + ')' : ' Zbierz ze wszystkich planet (' + (pl.length - 1) + ')') + '</label>'
            + '<div class="tm-pmap-dh">Statki dobrane pod zawartość planety, ładunek maks. (jak OGLight „collect”). Otworzy formularz floty — „Dalej” i „Wyślij” klikasz sam' + (a ? '' : '; po wysyłce przejdzie do kolejnej planety') + '.</div>';
        const r = wr.getBoundingClientRect(); dm.style.display = 'block'; dm.style.left = Math.max(4, Math.min(r.width - dm.offsetWidth - 4, ev.clientX - r.left + 8)) + 'px'; dm.style.top = Math.max(4, Math.min(r.height - dm.offsetHeight - 4, ev.clientY - r.top + 8)) + 'px';
    },
    // [55.032] pola zabudowy w tle: planety bez zapisanych pól (np. inna przeglądarka, brak importu Imperium) — pobieram ich przegląd (GET, po kolei) i czytam #diameterContentField; potem wracam na bieżącą planetę (GET z cp= zmienia planetę w grze)
    ensureFields: async function() {
        if (this._fetchingFields) return; const miss = this.planets().filter(p => p.id && !(p.r.fields && p.r.fields[1] > 0)); if (!miss.length) return;
        const last = parseInt(App.Storage.getRaw('ogc_map_fields_try', '0'), 10) || 0; if (Date.now() - last < 30 * 60000) return; App.Storage.setRaw('ogc_map_fields_try', String(Date.now()));
        this._fetchingFields = true; const base = location.origin + location.pathname.replace(/index\.php.*/, ''), cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content; let any = false;
        try { for (const p of miss) { try { const r = await fetch(base + 'index.php?page=ingame&component=overview&cp=' + encodeURIComponent(p.id), { credentials: 'same-origin' }); if (!r.ok) continue;
                    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), m = /(\d+)\s*\/\s*(\d+)/.exec((d.getElementById('diameterContentField') || {}).textContent || ''); if (!m || !(+m[2] > 0)) continue;
                    const R = App.Storage.get('ogc_planet_resources', {}) || {}; R[p.k] = Object.assign({}, R[p.k] || {}, { fields: [+m[1], +m[2]] }); App.Storage.set('ogc_planet_resources', R); any = true; } catch (_) { /* następna */ }
                await new Promise(res => setTimeout(res, 250)); }
            if (cur) await fetch(base + 'index.php?page=ingame&component=overview&cp=' + encodeURIComponent(cur), { credentials: 'same-origin' }); } catch (_) { /* brak sieci */ }
        this._fetchingFields = false; if (any && this.open()) this.render();
    },
    // wiek lotu na mapie (ms) do animacji „nowy lot”; loty widoczne już przy otwarciu okna nie błyskają
    _seenAge: function(uid) { const S = this._seen || (this._seen = {}), k = String(uid); if (!(k in S)) S[k] = this._seenInit ? Date.now() : 0; return Date.now() - S[k]; },
    // [55.139] dymek po najechaniu na planetę: produkcja na godzinę, magazyny (kiedy się zapełnią), kolejka, etykieta
    ptipHtml: function(k) {
        const p = this.planets().find(x => x.k === k); if (!p) return '';
        const e = this._esc.bind(this), st = this.store(k), qs = (this.queues().by[k] || []).filter(x => !x.moon).sort((a, b) => a.left - b.left), NM = [['M', 'Metal'], ['K', 'Kryształ'], ['D', 'Deuter']], WARN = (App.PlanetList && App.PlanetList.WARN) || .9;
        const prod = st.map((x, i) => x && x.prod > 0 ? NM[i][0] + ' +' + this._k(x.prod) : '').filter(Boolean).join(' · ');
        const bars = st.map((x, i) => { if (!x) return ''; const cl = x.f >= .999 ? '#ff5a5a' : x.f >= WARN ? '#f2c14e' : '#4fd18f', full = x.f >= .999 ? 'pełny' : x.prod > 0 ? this._hh((x.cap - x.v) / x.prod) : '';
            return '<div class="tm-pmap-row" style="align-items:center;gap:8px"><span style="width:62px">' + NM[i][1] + '</span><span style="flex:1;height:6px;border-radius:3px;background:#1b2d49;display:block"><span style="display:block;height:6px;border-radius:3px;width:' + Math.round(Math.min(1, x.f) * 100) + '%;background:' + cl + '"></span></span><b style="min-width:46px;text-align:right;color:' + cl + '">' + e(full) + '</b></div>'; }).join('');
        const note = (App.Storage.get('ogc_map_notes', {}) || {})[k];
        return '<div class="tm-pmap-tt" style="color:#7fd8ff">' + e(p.r.name || 'Planeta') + ' <span style="color:#8298af;font-weight:400">' + e(k) + '</span></div>' + (note ? '<div style="color:#f2c14e">🏷 ' + e(note) + '</div>' : '')
            + (prod ? '<div class="tm-pmap-row"><span>⛏ Produkcja / h</span><b style="color:#63e0a1">' + e(prod) + '</b></div>' : '') + bars
            + qs.slice(0, 3).map(x => '<div class="tm-pmap-row"><span>' + x.t + ' ' + e(x.txt) + '</span><b style="color:#f2c14e">' + this._t(x.left) + '</b></div>').join('')
            + '<div style="margin-top:4px;font-size:10px;color:#6f8aa8">klik — karta · Shift+klik — zaznacz</div>';
    },
    // [55.139] etykieta planety (pole w karcie)
    noteRow: function(p) { const n = (App.Storage.get('ogc_map_notes', {}) || {})[p.k] || ''; return '<div class="tm-pmap-row"><span>🏷 Etykieta</span><input type="text" class="tm-pmap-note" data-note="' + this._esc(p.k) + '" maxlength="20" placeholder="np. pod flotę" value="' + this._esc(n) + '"></div>'; },
    // [55.139] flota, która była na mapie w poprzednim rysowaniu, a teraz jej nie ma i jej czas dobiegł końca = dotarła / wróciła → pulsujące kółka przy planecie + komunikat
    _arrWatch: function(fl, pl) {
        const srv = this._now() / 1000, prev = this._fl0, ok = this._fl0t && Date.now() - this._fl0t < 15000, own = {}, cur = {}; pl.forEach(p => { own[p.k] = 1; });
        fl.forEach(F => { cur[String(F.f.uid)] = { arrival: F.f.arrival, d: this._key(F.d), ret: !!F.f.isReturn, hostile: !!F.hostile, f: F.f }; }); this._fl0 = cur; this._fl0t = Date.now();
        if (!prev || !ok) return; this._pulse = this._pulse || {};
        Object.keys(prev).forEach(u => { const o = prev[u]; if (cur[u] || o.hostile || !own[o.d] || o.arrival > srv + 1.6) return;
            this._pulse[o.d] = { t: Date.now() }; const e = this._esc.bind(this), pp = pl.find(x => x.k === o.d), loot = this._lootTxt(o.f.res); let SL = null; try { SL = App.Dash && App.Dash.slots ? App.Dash.slots() : null; } catch (_) { /* brak slotów */ }
            this._toast = { t: Date.now(), html: '<b style="color:#63e0a1">' + (o.ret ? '↩ Flota wróciła' : '✈ Flota dotarła') + ': ' + e(pp && pp.r.name || o.d) + '</b><br>' + e(this._mn(o.f, 'Lot')) + (loot ? ' · ładunek ' + e(loot) : '') + (SL && SL.e ? ' · sloty ekspedycji ' + SL.e[0] + '/' + SL.e[1] : '') }; });
    },
    toastRender: function(body) { const tt = body.querySelector('#tm-pmap-toast'); if (!tt) return; const T = this._toast; if (T && Date.now() - T.t < 9000) { if (tt._h !== T.html) { tt._h = T.html; tt.innerHTML = T.html; } tt.style.display = 'block'; } else tt.style.display = 'none'; },
    // [55.139] pasek akcji dla zaznaczonych planet (Shift+klik / Shift+przeciągnięcie)
    msRender: function(body) { const ms = body.querySelector('#tm-pmap-ms'); if (!ms) return; const ks = Object.keys(this.msel || {}); if (!ks.length) { ms.style.display = 'none'; ms._h = ''; return; }
        const h = '<b>Zaznaczono ' + ks.length + '</b><button type="button" class="am-chip on" data-mp="ms:pick">🧲 Zbierz / transport do…</button><button type="button" class="am-chip" data-mp="ms:clear">Wyczyść</button><small>Esc — odznacz</small>'; if (ms._h !== h) { ms._h = h; ms.innerHTML = h; } ms.style.display = 'flex'; },
    // dymek po najechaniu na trasę lotu: misja, trasa, czas, skład floty i surowce
    tipHtml: function(uid) {
        if (String(uid).indexOf('P:') === 0) return this.ptipHtml(String(uid).slice(2));
        const F = this.flights().find(x => String(x.f.uid) === uid); if (!F) return '';
        const e = this._esc.bind(this), f = F.f, pl = this.planets(), nm = c => { const k = this._key(c), p = pl.find(x => x.k === k); return p && p.r.name ? p.r.name : k.replace(/[\[\]]/g, ''); };
        const x = !!F.x, col = this._mcol(f, F.hostile), r = f.res || {};
        const ic = m => m ? '🌙 ' : '🪐 ';   // [55.045] ikonka: księżyc / planeta przy każdym końcu trasy
        const ships = String(f.details || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => { const i = s.lastIndexOf(':'); return i > 0 ? '<div class="tm-pmap-row"><span>' + e(s.slice(0, i).trim()) + '</span><b>' + e(s.slice(i + 1).trim()) + '</b></div>' : '<div class="tm-pmap-row"><span>' + e(s) + '</span></div>'; }).join('');
        const res = (r.m || r.c || r.d) ? '<div class="tm-pmap-sep"></div><div class="tm-pmap-row"><span>⛏ Metal</span><b>' + this._k(r.m || 0) + '</b></div><div class="tm-pmap-row"><span>💎 Kryształ</span><b>' + this._k(r.c || 0) + '</b></div><div class="tm-pmap-row"><span>🧪 Deuter</span><b>' + this._k(r.d || 0) + '</b></div>' : '<div class="tm-pmap-sep"></div><div class="tm-pmap-row"><span>Ładunek</span><b style="color:#8298af">brak danych / pusty</b></div>';
        return '<div class="tm-pmap-tt" style="color:' + col + '">' + (F.hostile ? '⚠ ' : x ? '🚀 ' : '✈ ') + (f.isReturn ? '↩ ' : '') + e(this._mn(f, 'Lot')) + (F.est ? '' : ' · ' + Math.round(F.p * 100) + '%') + '</div>'
            + '<div class="tm-pmap-row"><span>' + ic(F.oM) + e(nm(F.o)) + (x ? '' : ' → ' + ic(F.dM) + e(nm(F.d))) + '</span><b style="color:#f2c14e">' + this._t(F.left) + '</b></div>'
            + '<div class="tm-pmap-sep"></div>' + (ships || '<div class="tm-pmap-row"><span>Statki</span><b style="color:#8298af">' + (f.shipsTotal ? f.shipsTotal + ' szt.' : 'brak danych') + '</b></div>') + (f.shipsTotal && ships ? '<div class="tm-pmap-row"><span>Razem statków</span><b>' + f.shipsTotal + '</b></div>' : '') + res;
    },
    // [55.065] siatka przesunięć szukania wolnego miejsca — stała, liczona raz (wcześniej od nowa przy każdym rysowaniu mapy)
    _offs: function(nx, ny, st) { const k = nx + '_' + ny + '_' + st; this._oc = this._oc || {}; if (!this._oc[k]) { const o = []; for (let dy = -ny; dy <= ny; dy++) for (let dx = -nx; dx <= nx; dx++) o.push([dx * st, dy * st]); o.sort((u, v) => (u[0] * u[0] + u[1] * u[1]) - (v[0] * v[0] + v[1] * v[1])); this._oc[k] = o; } return this._oc[k]; },
    tipShow: function(uid, ev) {
        const tip = this.el && this.el.querySelector('#tm-pmap-tip'), wrap = this.el && this.el.querySelector('#tm-pmap-wrap'); if (!tip) return;
        if (uid != null) this._tipUid = uid; if (this._tipUid == null) return;
        const nw = Date.now(), c0 = this._tipC; let h; if (c0 && c0.u === this._tipUid && nw - c0.t < 800) h = c0.h; else { h = this.tipHtml(this._tipUid); this._tipC = { u: this._tipUid, h: h, t: nw }; }   // [55.065] ruch myszy nie przelicza dymku częściej niż co 0,8 s
        if (!h) { tip.style.display = 'none'; return; } if (tip._h !== h) { tip._h = h; tip.innerHTML = h; } tip.style.display = 'block';
        if (ev) { const r = wrap.getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight; let x = ev.clientX - r.left + 16, y = ev.clientY - r.top + 16; if (x + w > r.width - 4) x = ev.clientX - r.left - w - 16; if (y + hh > r.height - 4) y = ev.clientY - r.top - hh - 16; tip.style.left = Math.max(4, x) + 'px'; tip.style.top = Math.max(4, y) + 'px'; }
    },
    extra: function(p) {   // czas do pełnego magazynu + braki do celów i plan zwózki
        const e = this._esc.bind(this), st = this.store(p.k), NM = ['Metal', 'Kryształ', 'Deuter']; let out = '';
        const full = st.map((x, i) => x && x.f >= .999 ? NM[i] : '').filter(Boolean), soon = st.map((x, i) => x && x.f < .999 && x.prod > 0 ? { n: NM[i], h: (x.cap - x.v) / x.prod } : null).filter(Boolean).sort((a, b) => a.h - b.h)[0];
        if (full.length) out += '<div class="tm-pmap-row"><span>⏱ Magazyn</span><b style="color:#ff5a5a">pełny: ' + e(full.join(', ')) + '</b></div>'; else if (soon) out += '<div class="tm-pmap-row"><span>⏱ Pełny za</span><b style="color:' + (soon.h < 24 ? '#f2c14e' : '#dce9f6') + '">' + e(soon.n) + ' · ' + this._hh(soon.h) + '</b></div>';
        try { const G = App.GoalPlus.summary().find(g => g.p === p.k); if (G && G.n) { const ms = ['m', 'c', 'd'].filter(r => G.miss[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + this._k(G.miss[r])).join(' · ');
            out += '<div class="tm-pmap-row"><span>🎯 Cele (' + G.n + ')</span><b style="color:' + (ms ? '#ff9f5a' : '#63e0a1') + '">' + (ms ? 'brakuje ' + e(ms) : 'starczy') + '</b></div>';
            if (G.tr) out += '<div class="tm-pmap-row"><span>🚚 Dowóz</span><b style="color:#f2c14e">' + G.tr.ships + '× ' + e(G.tr.shipName || 'DT') + ' z ' + e((App.GoalPlus._planetName(G.tr.from) || G.tr.from)) + '</b></div>'; } } catch (_) { /* brak celów */ }
        return out;
    },
    render: function() {
        if (!this.el) return; const body = this.el.querySelector('#tm-pmap-body'); if (!body) return;
        if (App.GalMap) { if (App.GalMap.active()) { App.GalMap.render(body); return; } App.GalMap.leave(body); }   // [55.195] widok galaktyki (opcja w Narzędziach mapy)
        if (this._down && Date.now() - this._down < 3000) { this._pend = true; return; }   // [55.038] przy wciśniętym przycisku myszy nie podmieniam SVG — inaczej klik (mousedown→mouseup) trafiał w już usunięty element i ginął
        { const w0 = body.querySelector('#tm-pmap-wrap'), cw0 = w0.clientWidth, ch0 = w0.clientHeight; if (cw0 > 100 && ch0 > 100) this._H = Math.max(480, Math.min(1200, Math.round(1000 * ch0 / cw0))); }   // mapa wypełnia całe okno
        const r = this.svg(), pl = this.planets(), gal = this.gal(), gs = this.gals(pl);
        const chips = '<span class="am-chip' + (gal === 'all' ? ' on' : '') + '" data-mp="g:all">Wszystkie</span>' + gs.map(g => '<span class="am-chip' + (gal === g ? ' on' : '') + '" data-mp="g:' + g + '">G' + g + '</span>').join('');
        const fl2 = this.flt(), fc = (k, t, ti) => '<span class="am-chip' + (fl2[k] ? ' on' : '') + '" data-mp="f:' + k + '" title="' + ti + '">' + t + '</span>';
        const lay = this.lay(), lc = (k, t, ti) => '<span class="am-chip' + (lay === k ? ' on' : '') + '" data-mp="lay:' + k + '" title="' + ti + '">' + t + '</span>';
        const chips2 = '<span style="width:8px"></span>' + fc('moon', '🌙', 'Tylko planety z księżycem') + fc('exp', '🚀', 'Tylko planety z ekspedycją') + fc('fleet', '✈', 'Tylko planety z lotem floty') + '<span style="width:8px"></span><span class="am-chip' + (this.pick ? ' on' : '') + '" data-mp="pick" title="Zbierz surowce ze wszystkich planet: kliknij, potem wybierz planetę docelową">' + (this.pick === 'save' ? '🛟 Wybierz planetę zapasową…' : this.pick ? '🧲 Wybierz cel…' : '🧲 Zbierz') + '</span><span class="am-chip" data-mp="exp" title="Wyślij ekspedycje z wybranych planet (skład liczony automatycznie)">🚀 Ekspedycje</span>' + (App.GalMap && App.GalMap.enabled() ? '<span class="am-chip' + (App.GalMap.active() ? ' on' : '') + '" data-mp="gal:on" title="Podgląd galaktyki: układ z orbitami, nawigacja po galaktykach i układach, szpiegowanie (dane z API gry)">🌌 Galaktyka</span>' : '') + '<span style="width:8px"></span>' + lc('store', '📦', 'Warstwa: magazyny (czas do pełnego)') + lc('queue', '🔨', 'Warstwa: kolejki budowy (brak = czerwono)') + lc('field', '🧱', 'Warstwa: wolne pola zabudowy (uzupełnia się po wejściu na przegląd planety)') + (Object.keys(((App.Storage.get('ogc_map_custom', {}) || {})[String(gal)]) || {}).length ? '<span class="am-chip" data-mp="lay:auto" title="Wróć do automatycznego ułożenia planet (kasuje ręczne pozycje tego widoku)">↺ układ</span>' : '') + '<span class="am-chip" data-mp="zoom:reset" title="Zoom: kółko myszy, przesuwanie: przeciągnięcie. Kliknij, żeby wrócić">' + (r.V.z > 1 ? '🔍 ×' + r.V.z.toFixed(1) + ' ⟲' : '🔍') + '</span><span class="am-chip' + (this._tools ? ' on' : '') + '" data-mp="tools" title="Narzędzia mapy: rozmiar planet, magazyny">🛠</span>';
        const SL = App.Dash && App.Dash.slots ? App.Dash.slots() : App.Storage.get('ogc_slots', null);   // [55.042] [55.075] na żywo, gdy odczyt starszy niż 90 s — sloty floty/ekspedycji odczytane z paska #slots gry
        const acct = r.Q.acct.length ? '<span class="tm-pmap-acct">🔬 ' + r.Q.acct.map(x => this._esc(x.txt) + ' ' + this._t(x.left)).join(' · ') + '</span>' : '';
        const mdc = (k, t, ti) => '<span class="am-chip' + (this.mode() === k ? ' on' : '') + '" data-mp="mode:' + k + '" title="' + ti + '">' + t + '</span>', mchips = '<span style="width:8px"></span>' + mdc('fly', 'Loty', 'Widok: loty i ekspedycje') + mdc('prod', 'Produkcja', 'Widok: przezroczystość planety ∝ produkcji na godzinę (najlepsza = pełna)') + mdc('store', 'Magazyny', 'Widok: kolor wg zapełnienia magazynu (zielony < 65%, bursztynowy 65–85%, czerwony > 85%)') + mdc('queue', 'Kolejki', 'Widok: postęp budowy (loty przygaszone)');
        body.querySelector('#tm-pmap-bar').innerHTML = chips + mchips + chips2 + acct + '<span class="tm-pmap-leg">✈ ' + (SL && SL.f ? SL.f[0] + '/' + SL.f[1] : r.n) + ' lotów · ' + (SL && SL.e ? SL.e[0] + '/' + SL.e[1] : r.nx) + ' ekspedycji' + (r.nh ? ' · ' + r.nh + ' wrogich' : '') + (r.hidden ? ' (' + r.hidden + ' poza widokiem)' : '') + '</span>';
        body.querySelector('#tm-pmap-map').innerHTML = r.svg; this._syncAnim(body.querySelector('#tm-pmap-map')); this.msRender(body); this.toastRender(body); this._lastN = r.n; this.el.classList.remove('tm-lite');   // [55.132] tryb oszczędny wycofany — po przyspieszeniu rysowania (55.130) animacje tła mają działać zawsze
         this.toolsRender(body); this.renderSide(body); if (this._tipUid != null) this.tipShow();
        const cd = body.querySelector('#tm-pmap-card'), wrap = body.querySelector('#tm-pmap-wrap'), h = this.card(), pt = r.pts[this.sel]; const typing = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('tm-pmap-note') && cd.contains(document.activeElement);   // [55.143] karta przerysowuje się co sekundę (czasy) — w trakcie pisania etykiety nie wolno jej podmieniać, bo pole traci fokus i znaki
        if (!typing && cd._h !== h) { cd._h = h; cd.innerHTML = h; }
        if (!h || !pt) { cd.style.display = 'none'; return; } cd.style.display = 'block';
        const ww = wrap.clientWidth, wh = wrap.clientHeight, cw = cd.offsetWidth, ch = cd.offsetHeight, V = r.V, px = (pt.x - (V.x - r.W / 2 / V.z)) / (r.W / V.z) * ww, py = (pt.y - (V.y - r.H / 2 / V.z)) / (r.H / V.z) * wh;
        cd.style.left = Math.max(4, Math.min(ww - cw - 4, px > ww * .55 ? px - cw - 34 : px + 34)) + 'px'; cd.style.top = Math.max(4, Math.min(wh - ch - 4, py - 40)) + 'px';
    },
    // [55.126] SVG jest podmieniany co sekundę — animacje tła (mruganie gwiazd, mgławica, kometa, obrót) wracałyby do zera i „mrugały”; ustawiam im czas od otwarcia okna
    _syncAnim: function(map) {
        try { if (!map.getAnimations) return; const T = performance.now() - (this._t0 || performance.now()), NAMES = { 'tm-pmap-tw': 1, 'tm-pmap-neb': 1, 'tm-pmap-com': 1, 'tm-pmap-shoot': 1, 'tm-pmap-drift': 1, 'tm-pmap-spin': 1 };
            map.getAnimations({ subtree: true }).forEach(a => { if (NAMES[a.animationName]) { try { a.effect.updateTiming({ delay: 0 }); } catch (_) { /* bez zmiany opóźnienia */ } a.currentTime = T; } });   // [55.133] opóźnienie (faza z zegara) zerowane — inaczej czas T był dodawany do fazy i animacje skakały co sekundę
        } catch (_) { /* animacje opcjonalne */ }
    },
    open: function() { return !!(this.el && this.el.style.display === 'flex'); },
    build: function() {
        if (this.el) return this.el; const A = App.Features.Amort; A.injectCss(); this.css();
        const el = document.createElement('div'); el.id = 'ogc-map'; el.style.width = 'min(1300px, calc(100vw - 16px))';
        el.innerHTML = '<div class="am-head"><span>🪐 Mapa planet</span><small>Teraz</small><button type="button" class="am-x" id="tm-pmap-hbtn" title="Instrukcja i legenda" style="font-weight:700">?</button><button type="button" class="am-x am-close" title="Zamknij (Esc)" >✕</button></div><div class="am-body" id="tm-pmap-body"><div id="tm-pmap-alert" data-mp="alert" style="display:none"></div><div id="tm-pmap-bar" class="am-chips"></div><div id="tm-pmap-wrap"><div id="tm-pmap-map"></div><div id="tm-pmap-card"></div><div id="tm-pmap-tools"></div><div id="tm-pmap-tip"></div><div id="tm-pmap-toast"></div><div id="tm-pmap-ms"></div><div id="tm-pmap-rb"></div><div id="tm-pmap-act" style="display:none"></div><svg id="tm-pmap-drag"><line stroke="#3fd8ea" stroke-width="2.5" stroke-dasharray="7 5" stroke-linecap="round"/></svg><div id="tm-pmap-dm"></div></div></div><div id="tm-pmap-help" style="display:none"></div>'; el.style.height = 'min(800px, calc(100vh - 90px))';
        document.body.appendChild(el); this.el = el;
        try { const wr = el.querySelector('#tm-pmap-wrap'); if (wr && window.ResizeObserver) { let lw = 0, lh = 0, tm = 0; new ResizeObserver(() => { const w = wr.clientWidth, h = wr.clientHeight; if (Math.abs(w - lw) < 3 && Math.abs(h - lh) < 3) return; lw = w; lh = h; clearTimeout(tm); tm = setTimeout(() => { if (this.open()) this.render(); }, 60); }).observe(wr); } } catch (_) { /* rozmiar */ } el.querySelector('.am-close').addEventListener('click', () => this.close()); try { A._winSetup(el, 'map'); } catch (_) { /* rozmiar */ }
        document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && this.open()) { const dm = this.el.querySelector('#tm-pmap-dm'); if (dm && dm.style.display === 'block') dm.style.display = 'none'; else if (this.hl != null) { this.hl = null; this.render(); } else if (this.msel && Object.keys(this.msel).length) { this.msel = {}; this.render(); } else this.close(); } });
        try { App.UI.makeDraggable(el, el.querySelector('.am-head'), { ignore: '.am-x', onEnd: () => A._winSave(el, 'map') }); } catch (_) { /* przesuwanie */ }
        el.addEventListener('click', ev => {
            if (this._moved) { this._moved = false; return; }
            { const hp = el.querySelector('#tm-pmap-help'), hb = ev.target.closest && ev.target.closest('#tm-pmap-hbtn');   // [55.032] „?” — instrukcja i legenda
                if (hb) { if (hp.style.display === 'block') hp.style.display = 'none'; else { hp.innerHTML = this.helpHtml(); hp.style.display = 'block'; } return; }
                if (hp && hp.style.display === 'block' && !(ev.target.closest && ev.target.closest('#tm-pmap-help'))) hp.style.display = 'none'; else if (ev.target.closest && ev.target.closest('#tm-pmap-help .tm-pmap-hx')) { hp.style.display = 'none'; return; } }
            { const dm = el.querySelector('#tm-pmap-dm'); if (dm && dm.style.display === 'block' && !(ev.target.closest && ev.target.closest('#tm-pmap-dm'))) dm.style.display = 'none'; }
            const T = ev.target.closest ? ev.target : null, mn = T && T.closest('.tm-pmap-mn'); if (mn) { this.sel = mn.getAttribute('data-k'); this.tab = 'moon'; this.render(); return; }
            { const sp = T && T.closest('.tm-pmap-n'); if (sp && ev.shiftKey) { this.msel = this.msel || {}; const k = sp.getAttribute('data-k'); if (this.msel[k]) delete this.msel[k]; else this.msel[k] = 1; this.render(); return; } }   // [55.139] Shift+klik: zaznaczanie wielu planet
            const fg = T && T.closest('.tm-pmap-fg'); if (fg) { const u = fg.getAttribute('data-fl'); this.hl = this.hl === u ? null : u; this.render(); return; }
            const pk = this.pick && T && T.closest('.tm-pmap-n'); if (pk && this.pick === 'save') { const k = pk.getAttribute('data-k'); if (k === this._saveFrom) return; this.saveFleet(this._saveFrom, k); return; }
            if (pk) { this.pick = false; const k = pk.getAttribute('data-k'); this.render(); this.dropMenu(null, k, ev); return; }   // „🧲 Zbierz”: klik w planetę docelową
            const n = T && T.closest('.tm-pmap-n, .tm-pmap-exb'); if (n) { this.sel = n.getAttribute('data-k'); this.tab = 'planet'; this.render(); return; }
            const b = T && T.closest('[data-mp]'); if (!b) return; const v = b.getAttribute('data-mp');
            if (App.GalMap && App.GalMap.active() && !/^gal(opt)?:/.test(v)) { try { App.GalMap.click('gal:off'); } catch (eg) { App.Logger.error('GalMap.off', eg); } }   // [55.197] każdy inny przycisk paska wychodzi z widoku galaktyki (wcześniej nie dało się go wyłączyć)
            if (v === 'gal:on' && App.GalMap && App.GalMap.active()) { App.GalMap.click('gal:off'); this.render(); }   // drugi klik w „Galaktyka” = wyłącz
            else if (/^gal(opt)?:/.test(v)) { try { App.GalMap.click(v, b); } catch (eg) { App.Logger.error('GalMap.click', eg); } this.render(); }   // [55.195] widok galaktyki
            else if (v === 'tab:planet' || v === 'tab:moon') { this.tab = v.slice(4); this.render(); }
            else if (v === 'alert') { const F = this.flights().filter(x => x.hostile).sort((a, b) => a.left - b.left)[0]; if (F) { this.hl = String(F.f.uid); const k = this._key(F.d); if (this.planets().some(p => p.k === k)) { this.sel = k; this.tab = 'planet'; } } this.render(); }
            else if (v === 'pick') { this._dmOnly = null; this.pick = this.pick ? false : true; this.render(); }
            else if (v === 'ms:pick') { this._dmOnly = Object.keys(this.msel || {}); this.pick = true; this.render(); }
            else if (v === 'ms:clear') { this.msel = {}; this._dmOnly = null; this.pick = false; this.render(); }
            else if (v === 'exp') App.Dash.expRun();   // [55.201] jak kafelek „Wyślij ekspedycje”: rusza od razu wg ustawień (okno ustawień tylko za pierwszym razem)
            else if (v === 'save') { this._saveFrom = b.getAttribute('data-k'); this.pick = 'save'; this.render(); }
            else if (v === 'unhl') { this.hl = null; this.render(); }
            else if (v.indexOf('recall:') === 0) this.recall(v.slice(7));
            else if (v === 'dm:miss' && this._dm) { const dm = el.querySelector('#tm-pmap-dm'); if (dm) dm.style.display = 'none'; try { App.GoalPlus.sendMissing(this._dm.b, null); } catch (_) { /* brak celów */ } }
            else if (v.indexOf('dm:go:') === 0 && this._dm) { const q = v.split(':'), ty = q[2], mis = +q[3], G = App.GoalPlus, to = this._dm.b + (ty === '3' ? 'm' : ''), all = el.querySelector('#tm-pmap-dm-all'), dm = el.querySelector('#tm-pmap-dm'), shs = el.querySelector('#tm-pmap-dm-ship'), sh = shs ? +shs.value : G.ship()[0]; if (shs) App.Storage.set('ogc_map_ship', sh); if (dm) dm.style.display = 'none'; this.close();   // wybór opcji → mapa się zamyka (przechodzimy do formularza floty)
                try { if (!this._dm.a || (all && all.checked)) G.startCollect(to, mis, sh, this._dm.only); else G.startFill({ from: this._dm.a, to: to, mission: mis, all: true, ship: sh }); } catch (err) { App.Logger.error('PlanetMap.dm', err); } }
            else if (v.indexOf('mode:') === 0) { App.Storage.setRaw('ogc_map_mode', v.slice(5)); this.render(); }
            else if (v === 'lay:auto') { const all = App.Storage.get('ogc_map_custom', {}) || {}; delete all[this._cuKey(this.gal())]; App.Storage.set('ogc_map_custom', all); this.render(); }
            else if (v.indexOf('lay:') === 0) { App.Storage.set('ogc_map_lay', this.lay() === v.slice(4) ? '' : v.slice(4)); this.render(); if (this.lay() === 'field') this.ensureFields(); }
            else if (v === 'tools') { this._tools = !this._tools; this.render(); }
            else if (v.indexOf('tpl:') === 0) { this._setVp('tpl', v.slice(4)); this.render(); }
            else if (v.indexOf('size:') === 0) { this._setVp('size', v.slice(5)); this.render(); }
            else if (v.indexOf('bars:') === 0) { App.Storage.setRaw('ogc_map_bars', v.slice(5) === '1' ? 'true' : 'false'); this.render(); }
            else if (v.indexOf('f:') === 0) { const f = this.flt(); f[v.slice(2)] = !f[v.slice(2)]; App.Storage.set('ogc_map_flt', f); this.render(); }
            else if (v === 'zoom:reset') { this.setView({ z: 1 }, true); this.render(); }
            else if (v.indexOf('g:') === 0) { App.Storage.setRaw('ogc_map_gal', v.slice(2)); this.render(); }
            else if (v === 'close') { this.sel = null; this.render(); }
            else if (v === 'fill' && this.sel) { try { App.GoalPlus.sendMissing(this.sel, null); } catch (_) { /* brak */ } } });
        el.addEventListener('change', ev => { const x = ev.target; if (!x || !x.classList || !x.classList.contains('tm-pmap-note')) return; const all = App.Storage.get('ogc_map_notes', {}) || {}, k = x.getAttribute('data-note'), v = String(x.value || '').trim().slice(0, 20); if (v) all[k] = v; else delete all[k]; App.Storage.set('ogc_map_notes', all); this.render(); });   // [55.139] własna etykieta planety
        el.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('tm-pmap-note')) ev.target.blur(); });
        // zoom kółkiem, przesuwanie przeciągnięciem, prawy przycisk na planecie = karta akcji
        const map = el.querySelector('#tm-pmap-map'), cv = () => { const r = map.getBoundingClientRect(), W = 1000, H = this._H || 640, V = this.view(W, H); return { r: r, W: W, H: H, V: V }; };
        map.addEventListener('wheel', ev => { ev.preventDefault(); const c = cv(), nz = Math.max(1, Math.min(6, c.V.z * (ev.deltaY < 0 ? 1.2 : 1 / 1.2))), fx = (ev.clientX - c.r.left) / c.r.width, fy = (ev.clientY - c.r.top) / c.r.height,
                sx = c.V.x - c.W / 2 / c.V.z + fx * c.W / c.V.z, sy = c.V.y - c.H / 2 / c.V.z + fy * c.H / c.V.z, nx = sx - (fx - .5) * c.W / nz, ny = sy - (fy - .5) * c.H / nz;
            this.setView(nz <= 1 ? { z: 1 } : { z: nz, x: Math.max(c.W / 2 / nz, Math.min(c.W - c.W / 2 / nz, nx)), y: Math.max(c.H / 2 / nz, Math.min(c.H - c.H / 2 / nz, ny)) }, true); this.render(); }, { passive: false });
        // przeciągnięcie planeta → planeta = menu wysyłki floty (transport / stacjonuj)
        map.addEventListener('mousedown', ev => { const n = ev.button === 0 && ev.target.closest && ev.target.closest('.tm-pmap-n'); if (!n || ev.target.closest('.tm-pmap-mn')) return;
            const k0 = n.getAttribute('data-k'), a0 = this.planets().find(x => x.k === k0), cc = n.querySelector('circle[fill="#1a3a66"]') || n; if (!a0 || !a0.id) return;
            const wr = el.querySelector('#tm-pmap-wrap'), dr = el.querySelector('#tm-pmap-drag'), ln = dr.firstChild, c0 = cc.getBoundingClientRect(), sx = c0.left + c0.width / 2, sy = c0.top + c0.height / 2; let on = false, hold = false;
            // [55.048] przytrzymaj planetę (~0,5 s) i przeciągnij = własne ustawienie na mapie (zapamiętane); zwykłe przeciągnięcie = menu wysyłki
            const tmH = setTimeout(() => { if (!on) { hold = true; this._moved = true; n.style.cursor = 'grabbing'; n.style.opacity = '.85'; } }, 480);
            const mv = e2 => { if (hold) { this._down = Date.now(); const c = cv(), dx = (e2.clientX - sx) * (c.W / c.V.z) / c.r.width, dy = (e2.clientY - sy) * (c.H / c.V.z) / c.r.height; n.setAttribute('transform', 'translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')'); return; } if (!on && Math.hypot(e2.clientX - ev.clientX, e2.clientY - ev.clientY) > 7) clearTimeout(tmH);
                if (!on && Math.hypot(e2.clientX - ev.clientX, e2.clientY - ev.clientY) < 7) return; on = true; this._moved = true; const r = wr.getBoundingClientRect(); dr.style.display = 'block';
                ln.setAttribute('x1', sx - r.left); ln.setAttribute('y1', sy - r.top); ln.setAttribute('x2', e2.clientX - r.left); ln.setAttribute('y2', e2.clientY - r.top); };
            const up = e2 => { clearTimeout(tmH); document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); dr.style.display = 'none';
                if (hold) { const c = cv(), fx = (e2.clientX - c.r.left) / c.r.width, fy = (e2.clientY - c.r.top) / c.r.height, X = (c.V.x == null ? c.W / 2 : c.V.x) - c.W / 2 / c.V.z + fx * c.W / c.V.z, Y = (c.V.y == null ? c.H / 2 : c.V.y) - c.H / 2 / c.V.z + fy * c.H / c.V.z, all = App.Storage.get('ogc_map_custom', {}) || {}, g = this._cuKey(this.gal());
                    all[g] = all[g] || {}; all[g][k0] = [Math.max(.03, Math.min(.97, X / c.W)), Math.max(.03, Math.min(.97, Y / c.H))]; App.Storage.set('ogc_map_custom', all); n.removeAttribute('transform'); n.style.opacity = ''; setTimeout(() => { this._moved = false; this._down = 0; this.render(); }, 0); return; }
                if (!on) return; setTimeout(() => { this._moved = false; }, 0);
                const t = document.elementFromPoint(e2.clientX, e2.clientY), tn = t && t.closest && t.closest('.tm-pmap-n'); if (tn && tn.getAttribute('data-k') !== k0) this.dropMenu(k0, tn.getAttribute('data-k'), e2); };
            document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
        map.addEventListener('mousedown', ev => { if (ev.button !== 0 || !ev.shiftKey || (ev.target.closest && ev.target.closest('.tm-pmap-n'))) return; ev.preventDefault();   // [55.139] prostokąt zaznaczenia
            const wr = el.querySelector('#tm-pmap-wrap'), rb = el.querySelector('#tm-pmap-rb'), r0 = wr.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY; let on = false;
            const mv = e2 => { if (!on && Math.hypot(e2.clientX - x0, e2.clientY - y0) < 5) return; on = true; this._moved = true; rb.style.display = 'block'; rb.style.left = (Math.min(x0, e2.clientX) - r0.left) + 'px'; rb.style.top = (Math.min(y0, e2.clientY) - r0.top) + 'px'; rb.style.width = Math.abs(e2.clientX - x0) + 'px'; rb.style.height = Math.abs(e2.clientY - y0) + 'px'; };
            const up = e2 => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); rb.style.display = 'none'; if (!on) return; const L = Math.min(x0, e2.clientX), Rt = Math.max(x0, e2.clientX), T0 = Math.min(y0, e2.clientY), B = Math.max(y0, e2.clientY); this.msel = this.msel || {};
                map.querySelectorAll('.tm-pmap-n').forEach(n => { const c = n.querySelector('circle[fill="#1a3a66"]') || n, b = c.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2; if (cx >= L && cx <= Rt && cy >= T0 && cy <= B) this.msel[n.getAttribute('data-k')] = 1; }); setTimeout(() => { this._moved = false; this.render(); }, 0); };
            document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
        map.addEventListener('mousedown', ev => { if (ev.button !== 0 || ev.shiftKey || (ev.target.closest && ev.target.closest('.tm-pmap-n')) || this.view(1000, this._H || 640).z <= 1) return; const c = cv(); let x0 = ev.clientX, y0 = ev.clientY, moved = false;
            const mv = e2 => { const dx = e2.clientX - x0, dy = e2.clientY - y0; if (!moved && Math.hypot(dx, dy) < 4) return; moved = true; this._moved = true; x0 = e2.clientX; y0 = e2.clientY; const V = this.view(c.W, c.H);
                this.setView({ z: V.z, x: Math.max(c.W / 2 / V.z, Math.min(c.W - c.W / 2 / V.z, V.x - dx * (c.W / V.z) / c.r.width)), y: Math.max(c.H / 2 / V.z, Math.min(c.H - c.H / 2 / V.z, V.y - dy * (c.H / V.z) / c.r.height)) }, false); this.render(); };
            const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if (moved) { this.setView(this._v, true); setTimeout(() => { this._moved = false; }, 0); } };
            document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); });
        el.addEventListener('mousedown', () => { this._down = Date.now(); }, true);
        document.addEventListener('mouseup', () => { setTimeout(() => { this._down = 0; if (this._pend) { this._pend = false; if (this.open()) this.render(); } }, 0); }, true);
        const hovP = k => { if (this._hp === k) return; this._hp = k; try { map.querySelectorAll('.tm-pmap-n').forEach(g => { const q = g.querySelector('.tm-pmap-q'); if (q) q.setAttribute('opacity', g.getAttribute('data-k') === k ? '1' : '0'); }); } catch (_) { /* bez licznika */ }   // [55.095] licznik czasu pokazywany od razu w DOM, a przy przerysowaniu co 1 s zostaje (bez migania)
            this._focus(); clearTimeout(this._hpT); this._hpT = setTimeout(() => { if (this.open()) this.render(); }, 260); };   // [55.035] najechanie na planetę podświetla jej trasy; [55.036] płynnie: przygaszanie od razu w DOM (CSS transition), pełne przerysowanie (podpisy tras) dopiero po 260 ms spokoju — szybkie przejeżdżanie kursorem nie mruga
        map.addEventListener('mouseover', ev => { const n = ev.target.closest && ev.target.closest('.tm-pmap-n'); hovP(n ? n.getAttribute('data-k') : null); });
        map.addEventListener('mouseleave', () => hovP(null));
        const hov = u => { if (this._hov !== u) { this._hov = u; this.render(); } };   // podpis trasy (np. „Stacjonuj 26% · 4m”) pojawia się po najechaniu
        map.addEventListener('mousemove', ev => { const g = ev.target.closest && ev.target.closest('[data-fl]'), pn = !g && !ev.buttons && !this._moved && ev.target.closest && ev.target.closest('.tm-pmap-n');
            if (pn) { hov(null); this.tipShow('P:' + pn.getAttribute('data-k'), ev); return; }   // [55.139] karta planety po najechaniu
            if (!g) { this._tipUid = null; const t = el.querySelector('#tm-pmap-tip'); if (t) t.style.display = 'none'; hov(null); return; } hov(g.getAttribute('data-fl')); this.tipShow(g.getAttribute('data-fl'), ev); });
        map.addEventListener('mouseleave', () => { this._tipUid = null; const t = el.querySelector('#tm-pmap-tip'); if (t) t.style.display = 'none'; hov(null); });
        map.addEventListener('contextmenu', ev => { const n = ev.target.closest && ev.target.closest('.tm-pmap-n'); if (!n) return; ev.preventDefault(); this.sel = n.getAttribute('data-k'); this.render(); });
        return el;
    },
    show: function() {
        const A = App.Features.Amort; this._seenInit = false; this._seen = {}; this.build(); this.el.style.display = 'flex'; A._winOpen('map', true);
        if (!A._winRestore(this.el, 'map')) { const w = this.el.offsetWidth || 860; this.el.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.el.style.top = '60px'; }
        this._t0 = performance.now(); this.render(); this.render();   // [55.124] rysunek dopiero po przywróceniu rozmiaru okna; [55.126] drugi raz, bo pasek filtrów zmienia wysokość mapy — inaczej skok po ~1 s
        try { if (this.lay() === 'field') this.ensureFields(); } catch (_) { /* brak pól */ }
        clearInterval(this._iv); this._rend = 0; this._iv = setInterval(() => { if (this.open() && !document.hidden) { const gap = Math.max(1000, (this._rt || 0) * 4); if (Date.now() - this._rend >= gap - 60) { const t0 = performance.now(); this.render(); this._rt = performance.now() - t0; this._rend = Date.now(); } } else if (!this.open()) clearInterval(this._iv); }, 1000);   // [55.127] przy wielu lotach przerysowanie co 2 s; gdy samo rysowanie trwa długo (np. 600 ms) — rzadziej, tak by zajmowało najwyżej ~1/4 czasu
        try { App.UI.syncToolbar(); } catch (_) { /* pasek */ }
    },
    close: function() { try { App.Features.Amort._winOpen('map', false); } catch (_) { /* stan */ } clearInterval(this._iv); if (this.el) this.el.style.display = 'none'; try { App.UI.syncToolbar(); } catch (_) { /* pasek */ } },
    toggle: function() { this.open() ? this.close() : this.show(); },
    css: function() {
        if (document.getElementById('ogc-map-css')) return; const st = document.createElement('style'); st.id = 'ogc-map-css';
        st.textContent = '#ogc-map #tm-pmap-body{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden} #ogc-map #tm-pmap-wrap{flex:1;min-width:0;min-height:260px} #ogc-map #tm-pmap-map{position:absolute;inset:0} #ogc-map #tm-pmap-tip{display:none;position:absolute;z-index:6;pointer-events:none;min-width:190px;max-width:260px;background:rgba(6,14,30,.97);border:1px solid #3fd8ea;border-radius:10px;box-shadow:0 0 18px rgba(63,216,234,.3);padding:8px 11px;color:#cbdcf0;font-size:12px;line-height:1.5} @keyframes tm-pmap-dash{to{stroke-dashoffset:-14}} @keyframes tm-pmap-pulse{0%{stroke-opacity:.9;stroke-width:2}70%,100%{stroke-opacity:0;stroke-width:10}} @keyframes tm-pmap-blink{0%,100%{stroke-opacity:.9}50%{stroke-opacity:.2}} @keyframes tm-pmap-new{0%{opacity:0}100%{opacity:1}}'
            + '#ogc-map .tm-pmap-flow{animation:tm-pmap-dash 1s linear infinite;pointer-events:none} #ogc-map .tm-pmap-pulse{animation:tm-pmap-pulse 1.4s ease-out infinite;pointer-events:none} #ogc-map .tm-pmap-blink{animation:tm-pmap-blink 2.4s ease-in-out infinite;pointer-events:none} #ogc-map .tm-pmap-new{animation:tm-pmap-new 1.8s ease-out 1} @keyframes tm-pmap-tw{0%,100%{opacity:.12}50%{opacity:1}} @keyframes tm-pmap-neb{0%,100%{opacity:.55}50%{opacity:1}} @keyframes tm-pmap-com{0%{transform:translate(-160px,40px)}15%{transform:translate(1180px,600px)}100%{transform:translate(1180px,600px)}} @keyframes tm-pmap-shoot{0%{transform:translate(0,0);opacity:1}8%{transform:translate(220px,110px);opacity:0}100%{transform:translate(220px,110px);opacity:0}} @keyframes tm-pmap-drift{to{transform:translateX(-1300px)}} @keyframes tm-pmap-spin{to{transform:rotate(360deg)}} #ogc-map .tm-pmap-rock{transform-box:fill-box;transform-origin:center} #ogc-map .tm-pmap-n,#ogc-map .tm-pmap-fg,#ogc-map .tm-pmap-exb{transition:opacity .25s ease}'
            + ' #tm-pmap-tl{position:relative;flex:none;height:60px;margin-top:6px;border:1px solid #1c3450;border-radius:8px;background:#0a1830;overflow:hidden} #tm-pmap-tl .tl-b{position:absolute;left:3%;right:1%;top:28px;height:1px;background:#2f6fb5} #tm-pmap-tl .tl-k{position:absolute;top:46px;font-size:10px;color:#6f8aa8;transform:translateX(-50%);white-space:nowrap} #tm-pmap-tl .tl-k:before{content:"";position:absolute;left:50%;top:-8px;height:5px;border-left:1px solid #2f6fb5} #tm-pmap-tl .tl-d{position:absolute;top:24px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;cursor:pointer;box-shadow:0 0 0 2px rgba(10,24,48,.9)} #tm-pmap-tl .tl-d.on{box-shadow:0 0 0 2px #fff} #tm-pmap-tl .tl-x{position:absolute;top:35px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:#a97bff;cursor:pointer} #tm-pmap-tl .tl-x.r{background:transparent;border:1.5px solid #8fa8d0;width:4px;height:4px} #tm-pmap-tl .tl-x.on{box-shadow:0 0 0 2px #fff} #tm-pmap-tl .tl-l{position:absolute;font-size:10px;color:#cbdcf0;transform:translateX(-50%);white-space:nowrap;pointer-events:none} #tm-pmap-tl .tl-n{position:absolute;left:6px;top:3px;font-size:10px;color:#7fd8ff}'
            + ' @media (prefers-reduced-motion:reduce){#ogc-map .tm-pmap-bga,#ogc-map .tm-pmap-bga *,#ogc-map .tm-pmap-flow,#ogc-map .tm-pmap-pulse,#ogc-map .tm-pmap-blink,#ogc-map .tm-pmap-new,#ogc-map .tm-pmap-vx *{animation:none}}'
            + '#ogc-map #tm-pmap-ms{display:none;position:absolute;left:50%;bottom:10px;transform:translateX(-50%);align-items:center;gap:8px;padding:6px 12px;border-radius:12px;background:#10213d;border:1px solid #5b9dff;color:#dce9f6;font-size:12px;z-index:6;white-space:nowrap} #ogc-map #tm-pmap-ms small{color:#8298af;font-size:10px} #ogc-map #tm-pmap-toast{display:none;position:absolute;left:12px;bottom:12px;max-width:340px;padding:7px 11px;border-radius:8px;background:#10321f;border:1px solid #63e0a1;color:#cdeedd;font-size:12px;line-height:1.45;z-index:6;pointer-events:none} #ogc-map #tm-pmap-rb{display:none;position:absolute;z-index:6;pointer-events:none;border:1.5px dashed #5b9dff;background:rgba(91,157,255,.08);border-radius:6px} @keyframes tm-pmap-arr{0%{transform:scale(.7);opacity:.9}100%{transform:scale(2.4);opacity:0}} #ogc-map .tm-pmap-arr{transform-box:fill-box;transform-origin:center;animation:tm-pmap-arr 1.8s ease-out infinite;pointer-events:none} #ogc-map input.tm-pmap-note{width:130px;background:#0a1830;color:#f2c14e;border:1px solid #2f6fb5;border-radius:6px;padding:1px 6px;font:12px Arial,sans-serif} @media (prefers-reduced-motion:reduce){#ogc-map .tm-pmap-arr{animation:none}}'
            + '#ogc-map .tm-pmap-lay{font:700 10px Arial,sans-serif;paint-order:stroke;stroke:#03070f;stroke-width:3px} #ogc-map #tm-pmap-drag{display:none;position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4} #ogc-map .tm-pmap-n{user-select:none}'
            + '#ogc-map #tm-pmap-dm{display:none;position:absolute;z-index:7;width:250px;background:rgba(6,14,30,.98);border:1px solid #3fd8ea;border-radius:10px;box-shadow:0 0 22px rgba(63,216,234,.35);padding:9px 11px;color:#cbdcf0;font-size:12px} #ogc-map .tm-pmap-dr{display:flex;align-items:center;gap:6px;margin:6px 0} #ogc-map .tm-pmap-dr span{flex:1;color:#9fb6cf} #ogc-map .tm-pmap-dc{display:flex;gap:6px;align-items:center;margin:8px 0 2px;color:#dce9f6;cursor:pointer} #ogc-map button.tm-pmap-dl{cursor:pointer;font:700 12px Arial,sans-serif;padding:4px 8px;border:1px solid #2f6fb5;border-radius:7px;background:rgba(47,111,181,.18);color:#dce9f6} #ogc-map button.tm-pmap-dl:hover{border-color:#3fd8ea;background:rgba(63,216,234,.15)} #ogc-map a.tm-pmap-dl{padding:4px 8px;border:1px solid #2f6fb5;border-radius:7px;background:rgba(47,111,181,.18);color:#dce9f6;text-decoration:none;font-weight:700} #ogc-map a.tm-pmap-dl:hover{border-color:#3fd8ea;background:rgba(63,216,234,.15)} #ogc-map .tm-pmap-dh{font-size:10px;color:#8298af;margin-top:4px}'
            + '#ogc-map .tm-pmap-tt{font-weight:700;font-size:13px;margin-bottom:2px}'
            + '#ogc-map #tm-pmap-alert{margin:0 0 6px;padding:6px 14px;border-radius:14px;background:#3a1218;border:1px solid #ff5a5a;color:#ff9a9a;font-weight:700;font-size:12px;cursor:pointer;text-align:center} #ogc-map #tm-pmap-alert:hover{background:#4d1a22}'
            + '#ogc-map .tm-pmap-lh{font-weight:700;color:#7fd8ff;font-size:12px;margin:2px 2px 6px} #ogc-map .tm-pmap-li{padding:5px 7px;margin-bottom:4px;border:1px solid #1b3355;border-radius:6px;background:#0b1524;cursor:pointer} #ogc-map .tm-pmap-li:hover{border-color:#3fd8ea} #ogc-map .tm-pmap-li.on{border-color:#fff;background:#10243f} #ogc-map .tm-pmap-li.host{border-color:#ff5a5a;background:#2a0f15}'
            + '#ogc-map .tm-pmap-lt{display:flex;justify-content:space-between;gap:6px} #ogc-map .tm-pmap-lt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap} #ogc-map .tm-pmap-lt b{color:#f2c14e;flex:none} #ogc-map .tm-pmap-lb{height:3px;background:#13233a;border-radius:2px;margin-top:4px} #ogc-map .tm-pmap-lb i{display:block;height:3px;border-radius:2px}'
            + '#ogc-map .tm-pmap-lx{padding:6px;text-align:center;color:#b48cff;cursor:pointer;border:1px dashed #4a3a80;border-radius:6px;margin:4px 0} #ogc-map .tm-pmap-ln{color:#8298af;padding:4px} #ogc-map .tm-pmap-tabs{display:flex;gap:6px;margin:2px 0 8px} #ogc-map .tm-pmap-tabs .am-chip{font-size:11px;padding:3px 11px}'
            + '#ogc-map{flex-direction:column} #ogc-map #tm-pmap-map svg{width:100%;height:100%;display:block;border-radius:8px;border:1px solid #13233a;background:#03070f} #ogc-map .tm-pmap-n{cursor:pointer} #ogc-map .tm-pmap-n:hover circle:first-of-type{stroke:#fff}'
            + '#ogc-map .tm-pmap-co{font:9px Arial,sans-serif;fill:#8fb4dd;paint-order:stroke;stroke:#03070f;stroke-width:3px} #ogc-map .tm-pmap-name{font:10px Arial,sans-serif;fill:#cbdcf0;paint-order:stroke;stroke:#03070f;stroke-width:3px} #ogc-map .tm-pmap-q{font:700 10px Arial,sans-serif;paint-order:stroke;stroke:#03070f;stroke-width:3px;pointer-events:none}'
            + '#ogc-map .tm-pmap-fl{font:700 12px Arial,sans-serif} #ogc-map .tm-pmap-plane,#ogc-map .tm-pmap-xplane{paint-order:stroke;stroke:#03070f;stroke-width:2px} #ogc-map .tm-pmap-xt{font:700 9px Arial,sans-serif;paint-order:stroke;stroke:#03070f;stroke-width:3px} #ogc-map .tm-pmap-exb:hover path{stroke-opacity:1}'
            + '#ogc-map .tm-pmap-leg,#ogc-map .tm-pmap-acct{margin-left:auto;color:#8298af;font-size:10px} #ogc-map .tm-pmap-leg{color:#e8f4ff;font-size:13px;font-weight:700;padding:3px 12px;border:1px solid #3fd8ea;border-radius:999px;background:rgba(63,216,234,.14);box-shadow:0 0 10px rgba(63,216,234,.3);white-space:nowrap} #ogc-map .tm-pmap-acct{margin-left:8px;color:#f2c14e}'
            + '#ogc-map .tm-pmap-ships{margin:6px 0;font-size:11px;color:#8298af;line-height:1.7} #ogc-map .tm-pmap-ships i{font-style:normal;display:inline-block;margin:0 6px 0 0;padding:0 6px;border-radius:8px;background:rgba(63,216,234,.1);color:#cfe7f7} #ogc-map .tm-pmap-ships b{color:#fff}'
            + '#ogc-map #tm-pmap-act{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:6;gap:10px;align-items:center;padding:6px 12px;border:1px solid #3fd8ea;border-radius:999px;background:rgba(5,11,22,.94);color:#e8f4ff;font-size:12px;box-shadow:0 0 14px rgba(63,216,234,.3)} #ogc-map #tm-pmap-alert .am-chip{display:inline-block}'
            + '#tm-pmap-help{position:absolute;z-index:30;top:48px;right:14px;width:min(560px,calc(100% - 28px));max-height:calc(100% - 64px);overflow:auto;background:#0a1830;border:1px solid #2f6fb5;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.6);color:#cbdcf0;font:12px/1.5 Arial,sans-serif} #tm-pmap-help .tm-pmap-hh{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #1c3450;color:#7fd8ff;position:sticky;top:0;background:#0a1830} #tm-pmap-help .tm-pmap-hb{padding:4px 14px 12px} #tm-pmap-help h4{margin:10px 0 4px;color:#63e0a1;font-size:12px} #tm-pmap-help ul{margin:0;padding-left:16px} #tm-pmap-help li{margin:3px 0}'
            + '#ogc-map .am-head small{margin-right:auto} #ogc-map .am-head .am-x{margin-left:0} #ogc-map .am-head .am-close{order:99}'   // [55.032] „✕” na prawym końcu belki (za 📌 i innymi przyciskami)
            + '#ogc-map{border:1px solid #2f6fb5 !important;box-shadow:0 0 0 1px #0b1a33,0 0 26px rgba(63,140,255,.35),inset 0 0 44px rgba(20,60,140,.22)} #ogc-map .am-chip.on{box-shadow:0 0 10px rgba(63,216,234,.45)}'
            + '#ogc-map .am-head{height:50px;background:linear-gradient(180deg,#10284a,#0a1830);border-bottom:1px solid #2f6fb5} #ogc-map .am-head > span:first-child{font-size:20px;color:#7fd8ff;text-shadow:0 0 14px rgba(63,180,255,.75)} #ogc-map .am-head small{font-size:13px;color:#8fb4dd} #ogc-map .am-close{background:#0d2a52;border-color:#3f8cff;color:#cfe6ff;font-size:15px;padding:3px 11px} #ogc-map .am-chip{font-size:13px;padding:5px 15px;border-radius:16px;border:1px solid #2f6fb5;background:rgba(13,42,82,.6);color:#cfe6ff} #ogc-map .am-chip.on{border-color:#3fd8ea;color:#fff}'
            + '#ogc-map::after{content:"";position:absolute;inset:3px;border:1px solid rgba(63,140,255,.35);border-radius:10px;pointer-events:none}'
            + '#ogc-map .tm-pmap-ct b{color:#4fd8ff;font-size:17px;text-shadow:0 0 10px rgba(63,216,234,.5)} #ogc-map #tm-pmap-wrap{position:relative} #ogc-map #tm-pmap-card{display:none;position:absolute;z-index:5;width:262px;background:rgba(6,14,30,.96);border:1px solid #3fd8ea;border-radius:10px;box-shadow:0 0 22px rgba(63,216,234,.3);padding:10px 12px;color:#cbdcf0;font-size:12px;line-height:1.6}'
            + '#ogc-map .tm-pmap-ct{display:flex;gap:10px;align-items:center;font-size:15px;margin-bottom:6px} #ogc-map .tm-pmap-ct img{border-radius:50%} #ogc-map .tm-pmap-ct span{color:#8298af;font-size:12px} #ogc-map .tm-pmap-ct .am-x{margin-left:auto;align-self:flex-start}'
            + '#ogc-map .tm-pmap-row{display:flex;justify-content:space-between;gap:8px;padding:2px 0} #ogc-map .tm-pmap-row span{color:#9fb6cf} #ogc-map .tm-pmap-row b{font-weight:700;color:#dce9f6} #ogc-map .tm-pmap-sep{border-top:1px solid #1b3355;margin:6px 0}'
            + '#ogc-map .tm-pmap-ics{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px} #ogc-map a.tm-pmap-ic{display:flex;flex-direction:column;align-items:center;min-width:44px;padding:3px 4px;border:1px solid #2a4a72;border-radius:7px;font-size:15px;text-decoration:none;color:#dce9f6} #ogc-map a.tm-pmap-ic small{font-size:8px;color:#8298af} #ogc-map a.tm-pmap-ic:hover{border-color:#3fd8ea;background:rgba(63,216,234,.1);text-decoration:none}'
            + '#ogc-map .tm-pmap-btns{display:flex;gap:6px;margin-top:8px;align-items:center} #ogc-map a.tm-pmap-go{flex:1;text-align:center;padding:6px;border:1px solid #2f6fb5;border-radius:7px;background:rgba(47,111,181,.18);font-weight:700;text-decoration:none}'
            + '#ogc-map #tm-pmap-tools{display:none;position:absolute;right:10px;top:10px;z-index:7;width:210px;padding:10px 12px;background:rgba(6,14,30,.97);border:1px solid #3fd8ea;border-radius:10px;box-shadow:0 0 18px rgba(63,216,234,.3);color:#cbdcf0;font-size:12px}';
        document.head.appendChild(st);
    },
    button: function() {
        const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb || document.getElementById('ogc-map-btn-tb')) return;
        const b = document.createElement('button'); b.id = 'ogc-map-btn-tb'; b.type = 'button'; b.title = 'Mapa planet — loty, budowy, skróty'; b.textContent = '🪐'; b.style.cssText = 'cursor:pointer; position:relative; color:#3fd8ea;';
        b.addEventListener('click', ev => { ev.stopPropagation(); this.toggle(); }); const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Mapa'; b.appendChild(s);
        tb.insertBefore(b, document.getElementById('ogc-settings-btn') || null);
    },
    setup: function() { try { (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window).TMPlanetMap = this; } catch (_) { /* konsola strony */ } try { this.button(); if (App.Storage.getRaw('ogc_map_open', 'false') === 'true') setTimeout(() => this.show(), 700); } catch (e) { App.Logger.error('PlanetMap.setup', e); } }
};
