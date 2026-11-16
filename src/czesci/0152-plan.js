    // ============================================================
    // [v54.872] PLAN ROZBUDOWY — zakładka „Plan” w 📈 Zwrot: „Kolejne kroki” rozpisane w czasie.
    //   Dla każdego kroku: kiedy konto uzbiera koszt (wspólna pula surowców konta + produkcja, rosnąca po każdym ukończonym kroku),
    //   kiedy zwolni się kolejka (budynki planety / badania FŻ planety / badania konta, z „W budowie”), kiedy budowa się skończy.
    //   Czasy budowy wzorami gry:
    //     • budynki:      godziny = (M + K) / (2500 · (1 + roboty) · 2^nanity · prędkość), poziomy 1–5 × 2 / (7 − (poziom − 1)),
    //     • badania:      godziny = (M + K) / (1000 · (1 + laboratoria w sieci) · prędkość) — sieć = IRN + 1 najlepszych laboratoriów,
    //     • Formy Życia:  sekundy = poziom · baza · mnożnik^poziom / prędkość (budynki FŻ ÷ (1 + roboty) · 2^nanity) — App.Config.lfTime.
    //   Bez skróceń czasu z Bonusów FŻ, technokraty i klasy (czasy są górnym oszacowaniem). Nic nie jest wysyłane do gry.
    // ============================================================
    Object.assign(App.Features.Amort, {
        PLAN_KEY: 'ogc_plan_cfg', PLAN_ETA_KEY: 'ogc_plan_eta',
        planCfg: function() { return Object.assign({ days: 7, n: 20, queues: true }, App.Storage.get(this.PLAN_KEY, {}) || {}); },
        _bld: function(p) { const r = (App.Storage.get('ogc_planet_resources', {}) || {})[p] || {}; return r.bld || {}; },
        _labNet: function() {
            const pr = App.Storage.get('ogc_planet_resources', {}) || {}, irn = parseInt((App.Storage.get('ogc_research_levels', {}) || {}).irn, 10) || 0;
            const labs = Object.keys(pr).filter(k => !/m$/.test(k)).map(k => parseInt(((pr[k] || {}).bld || {})['31'], 10) || 0).filter(x => x > 0).sort((a, b) => b - a);
            return labs.slice(0, irn + 1).reduce((a, b) => a + b, 0);
        },
        // Czas kroku w godzinach + czy przybliżony (≈).
        stepHours: function(x, sp, labNet) {
            sp = sp || 1; const L = (x.to || x.from + 1), c = x.cost || { m: 0, c: 0, d: 0 }, mc = (c.m || 0) + (c.c || 0);
            const fac = () => { const b = this._bld(x.p), r = parseInt(b['14'], 10) || 0, n = parseInt(b['15'], 10) || 0; return (1 + r) * Math.pow(2, n); };
            if (x.type === 'mine' || x.type === 'anom') { let h = mc / (2500 * fac() * sp); if (L - 1 < 5) h *= 2 / (7 - (L - 1)); return { h: h, approx: x.type === 'anom' }; }
            if (x.type === 'plasma' || x.type === 'astro') return { h: mc / (1000 * (1 + (labNet || 0)) * sp), approx: !labNet };
            const T = (App.Config.lfTime || {})[x.id];
            if ((x.type === 'lfb' || x.type === 'amp') && T) return { h: L * T[0] * Math.pow(T[1], L) / (fac() * sp) / 3600, approx: false };
            if ((x.type === 'tech' || x.type === 'etech') && T) return { h: L * T[0] * Math.pow(T[1], L) / sp / 3600, approx: false };
            return { h: 0, approx: true };
        },
        _queueOf: function(x) {
            if (x.type === 'mine' || x.type === 'lfb' || x.type === 'amp' || x.type === 'anom') return 'b|' + x.p;
            if (x.type === 'tech' || x.type === 'etech') return 'l|' + x.p;
            if (x.type === 'plasma' || x.type === 'astro') return 'r';
            return '';
        },
        // Kolejki zajęte teraz („W budowie” z czasem końca) → { klucz: godzin do zwolnienia }
        _busyQueues: function() {
            const ip = ((App.Storage.get('ogc_in_production_v1', null) || {}).items) || {}, P = App.Features.Passive, now = P && P._srvNowMs ? P._srvNowMs() : Date.now(), q = {};
            Object.keys(ip).forEach(k => { const it = ip[k]; if (!it || !(it.finishAt > now)) return; const comp = String(it.component || ''); let key = '';
                if (/^(supplies|facilities|lfbuildings)$/.test(comp)) key = 'b|' + it.coords; else if (comp === 'lfresearch') key = 'l|' + it.coords; else if (comp === 'research') key = 'r';
                if (key) q[key] = Math.max(q[key] || 0, (it.finishAt - now) / 3.6e6); });
            return q;
        },
        // Surowce konta teraz (planety + księżyce, z produkcją od chwili odczytu).
        _poolNow: function(st) {
            const sp = App.Storage.get('ogc_empire_split', null) || {}, pl = sp.planets || {}, mo = sp.moons || {}, h = sp.ts ? Math.max(0, (Date.now() - sp.ts) / 3.6e6) : 0;
            const C = this.calc; return { m: (pl.m || 0) + (mo.m || 0) + C.prod(st, 'm') * h, c: (pl.c || 0) + (mo.c || 0) + C.prod(st, 'c') * h, d: (pl.d || 0) + (mo.d || 0) + C.prod(st, 'd') * h };
        },
        // Symulacja planu. Czas w godzinach od teraz.
        plan: function(st, o, cfg) {
            cfg = cfg || this.planCfg(); const C = this.calc, sp = this.speed(), labNet = this._labNet(), H = (cfg.days || 7) * 24, N = cfg.n || 20;
            const busy = cfg.queues ? this._busyQueues() : {}, qFree = Object.assign({}, busy), R = ['m', 'c', 'd'];
            let cur = st, P = this._poolNow(st), tp = 0, rate = { m: C.prod(st, 'm'), c: C.prod(st, 'c'), d: C.prod(st, 'd') };
            const ev = [], out = [];   // ev: { t, d:{m,c,d} } — wzrost produkcji po ukończeniu kroku
            const advance = (t) => {   // przesuń pulę do czasu t (z wydarzeniami po drodze)
                ev.sort((a, b) => a.t - b.t);
                while (ev.length && ev[0].t <= t) { const e = ev.shift(); R.forEach(r => { P[r] += rate[r] * (e.t - tp); rate[r] += e.d[r]; }); tp = e.t; }
                R.forEach(r => { P[r] += rate[r] * (t - tp); }); tp = t;
            };
            const affordAt = (cost) => {   // najwcześniejszy czas ≥ tp, gdy P ≥ koszt
                const P0 = Object.assign({}, P), r0 = Object.assign({}, rate); let t = tp; const evs = ev.slice().sort((a, b) => a.t - b.t);
                for (let i = 0; i <= evs.length; i++) {
                    const tEnd = i < evs.length ? evs[i].t : Infinity; let need = 0;
                    R.forEach(r => { const lack = (cost[r] || 0) - P0[r]; if (lack > 0) need = Math.max(need, r0[r] > 0 ? lack / r0[r] : Infinity); });
                    if (t + need <= tEnd) return t + need;
                    R.forEach(r => { P0[r] += r0[r] * (tEnd - t); r0[r] += evs[i].d[r]; }); t = tEnd;
                }
                return Infinity;
            };
            for (let i = 0; i < N; i++) {
                const list = C.rank(cur, o).filter(x => isFinite(x.days) && x.type !== 'crawl'); if (!list.length) break;
                const x = list[0], ta = affordAt(x.cost); if (!isFinite(ta) || ta > H) break;
                advance(ta); R.forEach(r => { P[r] -= x.cost[r] || 0; });
                const q = this._queueOf(x), ts = Math.max(ta, q ? (qFree[q] || 0) : ta), du = this.stepHours(x, sp, labNet), te = ts + du.h;
                if (q) qFree[q] = te;
                const after = C.apply(cur, x, o.A), d = {}; R.forEach(r => { d[r] = C.prod(after, r) - C.prod(cur, r); });
                ev.push({ t: te, d: d }); cur = after;
                out.push(Object.assign({}, x, { tAfford: ta, tStart: ts, tEnd: te, hours: du.h, approx: du.approx, q: q, waitQ: ts - ta }));
            }
            out.busy = busy; out.labNet = labNet; out.speed = sp;
            // daty do Celów: klucz typ|planeta|id|poziom → czasy (ms)
            try { const now = Date.now(), eta = {}; out.forEach(s => { eta[[s.type, s.p || '', s.id, s.to || s.from + 1].join('|')] = { a: now + s.tAfford * 3.6e6, s: now + s.tStart * 3.6e6, e: now + s.tEnd * 3.6e6 }; });
                  App.Storage.set(this.PLAN_ETA_KEY, { ts: now, eta: eta }); } catch (_) {}
            return out;
        },
        // Data celu z ostatniego planu (≤ 24 h) albo null.
        goalEta: function(g) {
            const r = g && g.roi; if (!r) return null; const s = App.Storage.get(this.PLAN_ETA_KEY, null); if (!s || !s.eta || Date.now() - s.ts > 864e5) return null;
            return s.eta[[r.type, r.p || '', r.id, r.to].join('|')] || null;
        },
        _dayLbl: function(ms) { const d = new Date(ms), t = new Date(); const same = (a, b) => a.toDateString() === b.toDateString();
            const wd = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'][d.getDay()], dm = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
            return (same(d, t) ? 'Dziś · ' : '') + wd + ' ' + dm; },
        _hm: function(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
        _when: function(ms) { const d = new Date(ms), t = new Date(); if (d.toDateString() === t.toDateString()) return this._hm(ms);
            return ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'][d.getDay()] + ' ' + this._hm(ms); },
        _dur: function(h) { if (!(h > 0)) return '—'; if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min'; if (h < 48) return (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h'; return (Math.round(h / 24 * 10) / 10).toString().replace('.', ',') + ' d'; },
        renderPlan: function(st, o) {
            const cfg = this.planCfg(), e = this._esc.bind(this), now = Date.now(), pl = this.plan(st, o, cfg), H = cfg.days * 24;
            const sel = (id, v, opts) => '<select id="' + id + '">' + opts.map(x => '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
            let h = this._warnHtml(st);
            const cost = pl.reduce((a, x) => a + x.costV, 0), gain = pl.reduce((a, x) => a + x.gainH * 24, 0), end = pl.length ? Math.max.apply(null, pl.map(x => x.tEnd)) : 0;
            const kpi = (l, v, c) => '<div style="background:#13233a; border:1px solid rgba(96,170,224,.14); border-radius:6px; padding:6px 8px"><div style="font-size:9px; color:#5d7188; text-transform:uppercase; letter-spacing:.05em">' + l + '</div><b style="display:block; color:' + (c || '#dce9f6') + '; font-size:13px">' + v + '</b></div>';
            h += '<div class="am-sec"><div class="am-sec-t">Plan rozbudowy</div><div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center">'
               + '<span>Zakres: ' + sel('am-plan-days', cfg.days, [[3, '3 dni'], [7, '7 dni'], [14, '14 dni'], [30, '30 dni']]) + '</span>'
               + '<span>Kroków: ' + sel('am-plan-n', cfg.n, [[10, '10'], [20, '20'], [40, '40']]) + '</span>'
               + '<label style="display:flex; gap:5px; align-items:center; cursor:pointer"><input type="checkbox" id="am-plan-q"' + (cfg.queues ? ' checked' : '') + '> licz kolejki budowy i badań</label></div>'
               + '<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-top:8px">' + kpi('Kroków w planie', pl.length) + kpi('Koszt razem', this.fmt(cost)) + kpi('Przyrost produkcji', '+' + this.fmt(gain) + ' / dobę', '#63e0a1')
               + kpi('Koniec planu', pl.length ? this._dayLbl(now + end * 3.6e6).replace('Dziś · ', '') + ' · ' + this._hm(now + end * 3.6e6) : '—') + '</div></div>';
            if (!pl.length) return h + '<div class="am-sec"><div class="am-hint">Brak kroków w tym zakresie — przy obecnej produkcji najtańszy krok z rankingu nie uzbiera się w ' + cfg.days + ' dni. Wydłuż zakres.</div></div>';
            // ── oś czasu
            const lanes = [], laneOf = {}; pl.forEach(x => { const k = x.q || ('x|' + x.key); if (!laneOf[k]) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } laneOf[k].items.push(x); });
            Object.keys(pl.busy || {}).forEach(k => { if (!laneOf[k] && pl.busy[k] > 0) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } });
            const span = Math.max(24, Math.min(H, Math.max.apply(null, pl.map(x => x.tEnd)) || 24)), dayN = Math.max(1, Math.ceil(span / 24)), pct = t => Math.max(0, Math.min(100, t / (dayN * 24) * 100));
            const col = { mine: '#8298af', lfb: '#a97bff', amp: '#f2c14e', tech: '#3fd8ea', etech: '#5b9dff', plasma: '#63e0a1', astro: '#5b9dff', anom: '#e879f9' };
            const bar = (l, w, bg, txt, tt) => '<div title="' + e(tt) + '" style="position:absolute; top:2px; height:12px; left:' + l + '%; width:' + Math.max(0.6, w) + '%; border-radius:3px; font-size:8.5px; line-height:12px; font-weight:700; padding:0 3px; white-space:nowrap; overflow:hidden; box-sizing:border-box; ' + bg + '">' + e(txt) + '</div>';
            const laneName = k => { if (k === 'r') return 'Badania <small style="color:#5d7188">konto</small>'; const m = /^[bl]\|(.*)$/.exec(k); if (!m) return 'inne';
                const p = m[1], nm = (st.planets[p] && st.planets[p].name) || ''; return e(nm || p) + ' <small style="color:#5d7188">' + e(p.replace(/[[\]]/g, '')) + (k[0] === 'l' ? ' · badania FŻ' : '') + '</small>'; };
            const showAll = !!this._planAll, shown = showAll ? lanes : lanes.slice(0, 8);
            const t0 = new Date(); t0.setHours(0, 0, 0, 0); const off = (Date.now() - t0.getTime()) / 3.6e6;   // przesunięcie: siatka dni od północy
            h += '<div class="am-sec"><div class="am-sec-t">Oś czasu — kolejki</div><div style="display:grid; grid-template-columns:130px 1fr; gap:3px 8px; align-items:center">'
               + '<div></div><div style="display:grid; grid-template-columns:repeat(' + dayN + ',1fr); color:#5d7188; font-size:9px; border-bottom:1px solid rgba(96,170,224,.14)">'
               + Array.from({ length: dayN }, (_, i) => '<div style="border-left:1px dashed rgba(96,170,224,.14); padding-left:3px">' + e(this._dayLbl(t0.getTime() + i * 864e5).replace('Dziś · ', '')) + '</div>').join('') + '</div>';
            shown.forEach(L => {
                let bars = ''; const b = (pl.busy || {})[L.k];
                if (b > 0) bars += bar(pct(off), pct(off + b) - pct(off), 'background:repeating-linear-gradient(45deg,rgba(130,152,175,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(130,152,175,.6); color:#cbdcf0', 'trwa', 'W budowie — do ' + this._when(now + b * 3.6e6));
                L.items.forEach(x => {
                    if (x.waitQ > 0.05 || x.tStart > x.tAfford + 0.05) { /* czeka na kolejkę */ }
                    const prevEnd = L.items.indexOf(x) > 0 ? L.items[L.items.indexOf(x) - 1].tEnd : ((pl.busy || {})[L.k] || 0);
                    if (x.tStart - prevEnd > 0.05) bars += bar(pct(off + prevEnd), pct(off + x.tStart) - pct(off + prevEnd), 'background:repeating-linear-gradient(45deg,rgba(242,193,78,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(242,193,78,.6); color:#f2c14e', '⏳', 'Kolejka czeka na surowce do ' + this._when(now + x.tStart * 3.6e6));
                    bars += bar(pct(off + x.tStart), pct(off + x.tEnd) - pct(off + x.tStart), 'background:' + (col[x.type] || '#8298af') + '; color:#060c16', this.name(x) + ' ' + (x.to || x.from + 1),
                        this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1) + ' · start ' + this._when(now + x.tStart * 3.6e6) + ' · koniec ' + this._when(now + x.tEnd * 3.6e6) + (x.approx ? ' (czas ≈)' : ''));
                });
                h += '<div style="color:#dce9f6; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + laneName(L.k) + '</div><div style="position:relative; height:16px; background:repeating-linear-gradient(90deg,transparent 0,transparent calc(100%/' + dayN + ' - 1px),rgba(96,170,224,.1) calc(100%/' + dayN + ' - 1px),rgba(96,170,224,.1) calc(100%/' + dayN + '))">'
                   + '<div style="position:absolute; top:0; bottom:0; left:' + pct(off) + '%; border-left:2px solid #ff6b7a"></div>' + bars + '</div>';
            });
            if (lanes.length > 8) h += '<div></div><div class="am-hint"><a href="#" data-plan-all="1">' + (showAll ? 'zwiń ▴' : 'pokaż wszystkie (' + lanes.length + ') ▾') + '</a></div>';
            h += '</div><div class="am-hint" style="margin-top:6px">Kolory jak w rankingu; żółte kreski = kolejka czeka na surowce; szare kreski = to, co już się buduje. Czerwona linia = teraz. Najedź na pasek, by zobaczyć godziny.</div></div>';
            // ── kroki po dniach
            this._goalItems = [];
            h += '<div class="am-sec"><div class="am-sec-t">Kroki po kolei</div>'; let day = '';
            // [v54.873] tabela mieści się w oknie: stałe szerokości kolumn liczbowych, nazwa kroku się zawija
            const th = '<table style="table-layout:fixed; width:100%"><colgroup><col style="width:40px"><col style="width:74px"><col><col style="width:68px"><col style="width:60px"><col style="width:62px"><col style="width:46px"><col style="width:62px"><col style="width:40px"></colgroup>'
                     + '<tr><th>Start</th><th></th><th>Krok</th><th>Planeta</th><th class="num">Koszt</th><th class="num">Surowce</th><th class="num">Czas</th><th class="num">Gotowe</th><th class="num">Zwrot</th></tr>';
            pl.slice().sort((a, b) => a.tStart - b.tStart).forEach(x => {
                const ms = now + x.tStart * 3.6e6, dl = this._dayLbl(ms);
                if (dl !== day) { h += (day ? '</table>' : '') + '<div style="color:#f2c14e; font-weight:700; font-size:10px; margin:8px 0 4px; text-transform:uppercase; letter-spacing:.06em">' + e(dl) + '</div>' + th; day = dl; }
                const ready = x.tAfford < 0.02 ? '<span style="color:#63e0a1">już są</span>' : '<span style="color:#f2c14e">' + this._when(now + x.tAfford * 3.6e6) + '</span>';
                h += '<tr><td class="num">' + this._hm(ms) + '</td><td style="overflow:hidden">' + this._kindChip(x) + '</td><td style="color:#dce9f6; white-space:normal; word-break:break-word">' + e(this.name(x)) + ' ' + x.from + '→' + (x.to || x.from + 1) + this._goalBtn(x) + '</td><td style="overflow:hidden; text-overflow:ellipsis">' + this._pcell(x) + '</td>'
                   + '<td class="num">' + this.fmt(x.costV) + '</td><td class="num">' + ready + '</td><td class="num">' + (x.approx ? '≈ ' : '') + this._dur(x.hours) + '</td><td class="num">' + this._when(now + x.tEnd * 3.6e6) + '</td>'
                   + '<td class="num" style="color:' + this.dayColor(x.days) + '; font-weight:700">' + this.fmtDays(x.days) + '</td></tr>';
            });
            h += '</table><div class="am-hint" style="margin-top:6px">Kolejność jak w „Kolejnych krokach”. „Surowce” = kiedy konto uzbiera koszt z bieżącej produkcji (wspólna pula wszystkich planet — zakładamy transporty; produkcja rośnie po każdym ukończonym kroku). „Czas” wzorami gry'
               + ' (roboty, nanity, ' + (pl.labNet ? 'sieć laboratoriów: ' + pl.labNet + ' poz.' : 'laboratoria — brak odczytu, odśwież Imperium') + ', prędkość ' + pl.speed + '×), bez skróceń z Bonusów FŻ, technokraty i klasy — w grze może być krócej. Klik w planetę = karta budynku.</div></div>';
            return h;
        }
    });
