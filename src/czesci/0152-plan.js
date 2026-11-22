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
        // Czas kroku w godzinach (wzór gry × poprawka nauczona z czasów pokazanych przez grę) + czy przybliżony (≈).
        stepHours: function(x, sp, labNet) {
            const r = this.rawHours(x, sp, labNet); if (!(r.h > 0)) return r;
            const k = this.timeFactor(this._tfCat(x.type), x.p); return k ? { h: r.h * k.f, approx: false, game: true } : r;
        },
        rawHours: function(x, sp, labNet) {
            sp = sp || 1; const L = (x.to || x.from + 1), c = x.cost || { m: 0, c: 0, d: 0 }, mc = (c.m || 0) + (c.c || 0);
            const fac = () => { const b = this._bld(x.p), r = parseInt(b['14'], 10) || 0, n = parseInt(b['15'], 10) || 0; return (1 + r) * Math.pow(2, n); };
            if (x.type === 'mine' || x.type === 'anom') { let h = mc / (2500 * fac() * sp); if (L - 1 < 5) h *= 2 / (7 - (L - 1)); return { h: h, approx: x.type === 'anom' }; }
            // [55.023] Astrofizyka: czas badania tylko z kosztu samej Astrofizyki (x.cost zawiera też zabudowę nowej planety z astroCost().total)
            if (x.type === 'astro') { const a = x.to > x.from ? App.Utils.calcRangeCost(App.Config.costs.astro, x.from, x.to) : { m: 0, c: 0 }; return { h: ((a.m || 0) + (a.c || 0)) / (1000 * (1 + (labNet || 0)) * sp), approx: !labNet }; }
            if (x.type === 'plasma') return { h: mc / (1000 * (1 + (labNet || 0)) * sp), approx: !labNet };
            const T = (App.Config.lfTime || {})[x.id];
            if ((x.type === 'lfb' || x.type === 'amp') && T) return { h: L * T[0] * Math.pow(T[1], L) / (fac() * sp) / 3600, approx: false };
            if ((x.type === 'tech' || x.type === 'etech') && T) return { h: L * T[0] * Math.pow(T[1], L) / sp / 3600, approx: false };
            return { h: 0, approx: true };
        },
        // ── [v54.874] Czasy z gry: szczegóły budynku / badania pokazują czas budowy (z wszystkimi skróceniami: Bonusy FŻ, klasa,
        //   technokrata). Porównujemy go z wzorem i zapamiętujemy poprawkę na planetę i rodzaj kolejki: b (budynki), lfb, lft, r (badania).
        TF_KEY: 'ogc_time_factor',
        _tfCat: function(t) { return t === 'mine' || t === 'anom' ? 'b' : (t === 'lfb' || t === 'amp') ? 'lfb' : (t === 'tech' || t === 'etech') ? 'lft' : (t === 'plasma' || t === 'astro') ? 'r' : ''; },
        timeFactor: function(cat, p) {
            if (!cat) return null; const all = App.Storage.get(this.TF_KEY, {}) || {}, own = all[cat === 'r' ? 'r' : cat + '|' + p]; if (own && own.f > 0) return own;
            const xs = Object.keys(all).filter(k => k.indexOf(cat + '|') === 0 && all[k].f > 0).map(k => all[k].f); if (!xs.length) return null;   // inna planeta, ta sama kolejka
            return { f: xs.reduce((a, b) => a + b, 0) / xs.length, avg: true };
        },
        _parseDur: function(el) {
            if (!el) return 0; const iso = el.getAttribute && (el.getAttribute('datetime') || ''), m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(iso);
            if (m && iso.length > 1) return ((+m[1] || 0) * 604800 + (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0));
            const t = String(el.textContent || '').toLowerCase().replace(/ /g, ' '); let sec = 0, hit = false;
            t.replace(/(\d+)\s*(tyg|t|w|d|g|h|min|m|sek|s)\b\.?/g, (_, n, u) => { hit = true; sec += (+n) * ({ tyg: 604800, t: 604800, w: 604800, d: 86400, g: 3600, h: 3600, min: 60, m: 60, sek: 1, s: 1 }[u] || 0); return ''; });
            return hit ? sec : 0;
        },
        captureDuration: function(doc) {
            try {
                doc = doc || document; const box = doc.querySelector('#technologydetails'); if (!box) return false;
                const id = String(box.getAttribute('data-technology-id') || ''); if (!/^\d{1,5}$/.test(id)) return false;
                const durEl = box.querySelector('.build_duration time, .build_duration .value, .build_duration'), sec = this._parseDur(durEl); if (!(sec > 0)) return false;
                const li = doc.querySelector('li[data-technology="' + id + '"]'); if (li && li.querySelector('.targetlevel[data-value]')) return false;   // w budowie — nie wiadomo, którego poziomu dotyczy czas
                const tx = String(((box.querySelector('.costs p, .costs') || {}).textContent) || ''), mL = tx.match(/(?:poziom\w*|level|stufe|niveau|nivel)\D{0,6}(\d{1,3})/i);
                let L = mL ? +mL[1] : NaN; if (!(L > 0)) { const lv = box.querySelector('.level[data-value]') || (li && li.querySelector('.level[data-value]')); L = lv ? (parseInt(lv.getAttribute('data-value'), 10) || 0) + 1 : NaN; }
                if (!(L > 0)) return false;
                const type = /^[123]$/.test(id) ? 'mine' : /^1[1-4]1\d\d$/.test(id) ? 'lfb' : /^1[1-4]2\d\d$/.test(id) ? 'tech' : (+id >= 100 && +id < 200) ? 'plasma' : (+id < 100 ? 'mine' : ''); if (!type) return false;
                const key = /^1[1-4][12]\d\d$/.test(id) ? id : (App.Features.Passive._ipIdToKey || {})[id], cfg = key && App.Config.costs[key]; if (!cfg) return false;
                const cp = this._curPlanet(doc); if (!cp || cp.moon) return false;
                const x = { type: type, id: id, p: cp.coords, from: L - 1, to: L, cost: App.Utils.calcLevelCost(cfg, L) }, raw = this.rawHours(x, this.speed(), this._labNet()).h; if (!(raw > 0)) return false;
                const f = sec / 3600 / raw; if (!(f > 0.02 && f < 3)) return false;
                const cat = this._tfCat(type), all = App.Storage.get(this.TF_KEY, {}) || {}, k = cat === 'r' ? 'r' : cat + '|' + cp.coords;
                if (all[k] && Math.abs(all[k].f - f) < 1e-4) return true;
                all[k] = { f: Math.round(f * 10000) / 10000, id: id, L: L, sec: sec, ts: Date.now() }; App.Storage.set(this.TF_KEY, all); this._stepsCache = null; return true;
            } catch (e) { App.Logger.error('Amort.captureDuration', e); return false; }
        },
        planSetup: function() {
            if (!/component=(supplies|facilities|research|lfbuildings|lfresearch)\b/i.test(location.href)) return;
            const go = App.Utils.debounce(() => this.captureDuration(document), 500);
            go(); new MutationObserver(go).observe(document.body, { childList: true, subtree: true });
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
        // [v54.877] Przyloty własnych flot z surowcami → [{ t: godzin od teraz, a: {m,c,d} }] (te same loty co „w locie” w panelu).
        _flightArrivals: function() {
            const fl = App.Storage.get('ogame_live_flights_v35', []) || [], P = App.Features.Passive, now = P && P._srvNowMs ? P._srvNowMs() : Date.now(), out = [];
            if (Array.isArray(fl)) fl.forEach(f => { if (!f || !f.isOwn || f._dupLeg || !f.res) return; const ms = (f.arrival || 0) * 1000; if (!(ms > now)) return;
                const a = { m: f.res.m || 0, c: f.res.c || 0, d: f.res.d || 0 }; if (a.m + a.c + a.d <= 0) return; out.push({ t: (ms - now) / 3.6e6, a: a }); });
            return out.sort((x, y) => x.t - y.t);
        },
        // Symulacja planu. Czas w godzinach od teraz.
        plan: function(st, o, cfg) {
            cfg = cfg || this.planCfg(); const C = this.calc, sp = this.speed(), labNet = this._labNet(), H = (cfg.days || 7) * 24, N = cfg.n || 20;
            const busy = cfg.queues ? this._busyQueues() : {}, qFree = Object.assign({}, busy), R = ['m', 'c', 'd'];
            let cur = st, P = this._poolNow(st), tp = 0, rate = { m: C.prod(st, 'm'), c: C.prod(st, 'c'), d: C.prod(st, 'd') };
            const ev = [], out = [];   // ev: { t, d:{m,c,d} } — wzrost produkcji po ukończeniu kroku; { t, a:{m,c,d} } — surowce z przylatującej floty
            // [v54.877] Surowce w locie (własne floty, bez zdublowanych nóg) trafiają do puli w chwili przylotu.
            const fl = this._flightArrivals(); fl.forEach(f => ev.push(f)); out.flight = fl.reduce((a, f) => { R.forEach(r => { a[r] += f.a[r]; }); return a; }, { m: 0, c: 0, d: 0 });
            const advance = (t) => {   // przesuń pulę do czasu t (z wydarzeniami po drodze)
                ev.sort((a, b) => a.t - b.t);
                while (ev.length && ev[0].t <= t) { const e = ev.shift(); R.forEach(r => { P[r] += rate[r] * (e.t - tp) + ((e.a && e.a[r]) || 0); rate[r] += (e.d && e.d[r]) || 0; }); tp = e.t; }
                R.forEach(r => { P[r] += rate[r] * (t - tp); }); tp = t;
            };
            const affordAt = (cost) => {   // najwcześniejszy czas ≥ tp, gdy P ≥ koszt
                const P0 = Object.assign({}, P), r0 = Object.assign({}, rate); let t = tp; const evs = ev.slice().sort((a, b) => a.t - b.t);
                for (let i = 0; i <= evs.length; i++) {
                    const tEnd = i < evs.length ? evs[i].t : Infinity; let need = 0;
                    R.forEach(r => { const lack = (cost[r] || 0) - P0[r]; if (lack > 0) need = Math.max(need, r0[r] > 0 ? lack / r0[r] : Infinity); });
                    if (t + need <= tEnd) return t + need;
                    R.forEach(r => { P0[r] += r0[r] * (tEnd - t) + ((evs[i].a && evs[i].a[r]) || 0); r0[r] += (evs[i].d && evs[i].d[r]) || 0; }); t = tEnd;
                }
                return Infinity;
            };
            for (let i = 0; i < N; i++) {
                const list = C.rank(cur, o).filter(x => isFinite(x.days) && x.type !== 'crawl'); if (!list.length) break;
                // [v54.877] najlepszy krok, który da się opłacić w zakresie planu (za drogie — np. Astrofizyka — są pomijane, zamiast kończyć plan)
                let x = null, ta = Infinity; for (let j = 0; j < Math.min(list.length, 25); j++) { const t2 = affordAt(list[j].cost); if (isFinite(t2) && t2 <= H) { x = list[j]; ta = t2; break; } if (!out.skipped) out.skipped = {}; out.skipped[list[j].key] = list[j]; }
                if (!x) break;
                advance(ta); R.forEach(r => { P[r] -= x.cost[r] || 0; });
                const q = this._queueOf(x), ts = Math.max(ta, q ? (qFree[q] || 0) : ta), du = this.stepHours(x, sp, labNet), te = ts + du.h;
                if (q) qFree[q] = te;
                const after = C.apply(cur, x, o.A), d = {}; R.forEach(r => { d[r] = C.prod(after, r) - C.prod(cur, r); });
                ev.push({ t: te, d: d }); cur = after;
                out.push(Object.assign({}, x, { tAfford: ta, tStart: ts, tEnd: te, hours: du.h, approx: du.approx, game: !!du.game, q: q, waitQ: ts - ta }));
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
            // [v54.874] otwarta zakładka Plan odświeża się sama co 2 min — oś „Dziś” przesuwa się z czasem
            if (!this._planTick) this._planTick = setInterval(() => { try { if (this.isOpen() && this.tab === 'plan' && !document.hidden) this.render(); else if (!this.isOpen()) { clearInterval(this._planTick); this._planTick = null; } } catch (_) {} }, 120000);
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
            // ── [v54.874] wybór dnia: oś czasu pokazuje JEDEN dzień (00–24), lista — kroki zaczynające się tego dnia
            const t0 = new Date(); t0.setHours(0, 0, 0, 0); const t0ms = t0.getTime(), dayOf = tRel => Math.floor((now + tRel * 3.6e6 - t0ms) / 864e5);
            const lastDay = Math.max(0, Math.min(cfg.days, Math.max.apply(null, pl.map(x => dayOf(x.tEnd))))), dSel = Math.max(0, Math.min(lastDay, this._planDay || 0)); this._planDay = dSel;
            const cnt = d => pl.filter(x => dayOf(x.tStart) === d).length;
            h += '<div class="am-chips" style="margin:0 0 10px; flex-wrap:wrap">' + Array.from({ length: lastDay + 1 }, (_, d) => '<span class="am-chip' + (d === dSel ? ' on' : '') + '" data-plan-day="' + d + '">' + e(this._dayLbl(t0ms + d * 864e5).replace('Dziś · ', 'Dziś ')) + (cnt(d) ? ' · <b>' + cnt(d) + '</b>' : '') + '</span>').join('') + '</div>';
            // ── oś czasu (jeden dzień)
            // [v54.874] Dziś = okno przesuwne: od pełnej bieżącej godziny przez 24 h (przeszłość się „zwija”); inne dni 00–24
            const nowD = new Date(now), hFrac = nowD.getMinutes() / 60 + nowD.getSeconds() / 3600, dS = dSel === 0 ? -hFrac : (t0ms + dSel * 864e5 - now) / 3.6e6, dE = dS + 24, h0 = dSel === 0 ? nowD.getHours() : 0, pct = t => Math.max(0, Math.min(100, (t - dS) / 24 * 100)), vis = (a, b2) => b2 > dS && a < dE;
            const col = { mine: '#8298af', lfb: '#a97bff', amp: '#f2c14e', tech: '#3fd8ea', etech: '#5b9dff', plasma: '#63e0a1', astro: '#5b9dff', anom: '#e879f9' };
            const bar = (a, b2, bg, txt, tt) => vis(a, b2) ? '<div title="' + e(tt) + '" style="position:absolute; top:2px; height:12px; left:' + pct(a) + '%; width:' + Math.max(0.6, pct(b2) - pct(a)) + '%; border-radius:3px; font-size:8.5px; line-height:12px; font-weight:700; padding:0 3px; white-space:nowrap; overflow:hidden; box-sizing:border-box; ' + bg + '">' + e(txt) + '</div>' : '';
            const laneName = k => { if (k === 'r') return 'Badania <small style="color:#5d7188">konto</small>'; const m = /^[bl]\|(.*)$/.exec(k); if (!m) return 'inne';
                const p = m[1], nm = (st.planets[p] && st.planets[p].name) || ''; return e(nm || p) + ' <small style="color:#5d7188">' + e(p.replace(/[[\]]/g, '')) + (k[0] === 'l' ? ' · badania FŻ' : '') + '</small>'; };
            const lanes = [], laneOf = {}; pl.forEach(x => { const k = x.q || ('x|' + x.key); if (!laneOf[k]) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } laneOf[k].items.push(x); });
            Object.keys(pl.busy || {}).forEach(k => { if (!laneOf[k] && pl.busy[k] > 0) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } });
            const dayLanes = lanes.filter(L => (pl.busy[L.k] > 0 && vis(0, pl.busy[L.k])) || L.items.some((x, i) => vis(i ? L.items[i - 1].tEnd : (pl.busy[L.k] || 0), x.tEnd)));
            const showAll = !!this._planAll, shown = showAll ? dayLanes : dayLanes.slice(0, 10);
            h += '<div class="am-sec"><div class="am-sec-t">Oś czasu — ' + (dSel === 0 ? 'najbliższe 24 h' : e(this._dayLbl(t0ms + dSel * 864e5))) + '</div>';
            if (!dayLanes.length) h += '<div class="am-hint">Tego dnia nic się nie buduje ani nie czeka w kolejce.</div>';
            else {
                h += '<div style="display:grid; grid-template-columns:130px 1fr; gap:3px 8px; align-items:center"><div></div><div style="display:grid; grid-template-columns:repeat(8,1fr); color:#5d7188; font-size:9px; border-bottom:1px solid rgba(96,170,224,.14)">'
                   + Array.from({ length: 8 }, (_, i) => '<div style="border-left:1px dashed rgba(96,170,224,.14); padding-left:3px">' + String((h0 + i * 3) % 24).padStart(2, '0') + ':00</div>').join('') + '</div>';
                shown.forEach(L => {
                    let bars = ''; const bz = (pl.busy || {})[L.k] || 0;
                    if (bz > 0) bars += bar(0, bz, 'background:repeating-linear-gradient(45deg,rgba(130,152,175,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(130,152,175,.6); color:#cbdcf0', 'w budowie', 'W budowie — do ' + this._when(now + bz * 3.6e6));
                    L.items.forEach((x, i) => {
                        const prevEnd = i ? L.items[i - 1].tEnd : bz;
                        if (x.tStart - prevEnd > 0.05) bars += bar(prevEnd, x.tStart, 'background:repeating-linear-gradient(45deg,rgba(242,193,78,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(242,193,78,.6); color:#f2c14e', '⏳ surowce', 'Kolejka czeka na surowce do ' + this._when(now + x.tStart * 3.6e6));
                        bars += bar(x.tStart, x.tEnd, 'background:' + (col[x.type] || '#8298af') + '; color:#060c16', this.name(x) + ' ' + (x.to || x.from + 1),
                            this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1) + ' · start ' + this._when(now + x.tStart * 3.6e6) + ' · koniec ' + this._when(now + x.tEnd * 3.6e6) + (x.approx ? ' (czas ≈)' : ''));
                    });
                    h += '<div style="color:#dce9f6; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + laneName(L.k) + '</div><div style="position:relative; height:16px; background:repeating-linear-gradient(90deg,transparent 0,transparent calc(12.5% - 1px),rgba(96,170,224,.1) calc(12.5% - 1px),rgba(96,170,224,.1) 12.5%)">'
                       + (dSel === 0 ? '<div style="position:absolute; top:0; bottom:0; left:' + pct(0) + '%; border-left:2px solid #ff6b7a"></div>' : '') + bars + '</div>';
                });
                if (dayLanes.length > 10) h += '<div></div><div class="am-hint"><a href="#" data-plan-all="1">' + (showAll ? 'zwiń ▴' : 'pokaż wszystkie (' + dayLanes.length + ') ▾') + '</a></div>';
                h += '</div>';
            }
            h += '<div class="am-hint" style="margin-top:6px">' + (dSel === 0 ? 'Dziś: od bieżącej godziny przez 24 h — minione godziny znikają z osi.' : 'Godziny 00–24 wybranego dnia.') + ' Kolory jak w rankingu; żółte kreski = kolejka czeka na surowce; szare = to, co już się buduje' + (dSel === 0 ? '; czerwona linia = teraz' : '') + '. Najedź na pasek, by zobaczyć godziny.</div></div>';
            // ── kroki wybranego dnia
            this._goalItems = [];
            const dayItems = pl.filter(x => dayOf(x.tStart) === dSel).sort((a, b) => a.tStart - b.tStart);
            h += '<div class="am-sec"><div class="am-sec-t">Kroki — ' + e(this._dayLbl(t0ms + dSel * 864e5)) + '</div>';
            if (!dayItems.length) h += '<div class="am-hint">Tego dnia nie zaczyna się żaden krok.</div>';
            else h += '<table style="table-layout:fixed; width:100%"><colgroup><col style="width:40px"><col style="width:74px"><col><col style="width:68px"><col style="width:58px"><col style="width:62px"><col style="width:46px"><col style="width:62px"><col style="width:38px"></colgroup>'
                + '<tr><th>Start</th><th></th><th>Krok</th><th>Planeta</th><th class="num">Koszt</th><th class="num">Surowce</th><th class="num">Czas</th><th class="num">Gotowe</th><th class="num">Zwrot</th></tr>'
                + dayItems.map(x => {
                    const nm = this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1), ready = x.tAfford < 0.02 ? '<span style="color:#63e0a1">już są</span>' : '<span style="color:#f2c14e">' + this._when(now + x.tAfford * 3.6e6) + '</span>';
                    // [v54.874] nazwa w jednej linii (skrót …, pełna w dymku), przycisk celu zawsze obok
                    return '<tr><td class="num">' + this._hm(now + x.tStart * 3.6e6) + '</td><td style="overflow:hidden">' + this._kindChip(x) + '</td>'
                        + '<td><div style="display:flex; align-items:center; gap:4px; min-width:0"><span title="' + e(nm) + '" style="color:#dce9f6; flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">' + e(nm) + '</span><span style="flex:0 0 auto">' + this._goalBtn(x) + '</span></div></td>'
                        + '<td style="overflow:hidden; text-overflow:ellipsis">' + this._pcell(x) + '</td><td class="num">' + this.fmt(x.costV) + '</td><td class="num">' + ready + '</td>'
                        + '<td class="num" title="' + (x.game ? 'Czas wg wzoru z poprawką z czasu pokazanego przez grę' : x.approx ? 'Czas przybliżony' : 'Czas wg wzoru gry — otwórz w grze szczegóły podobnego budynku / badania na tej planecie, żeby uwzględnić skrócenia') + '">' + (x.approx ? '≈ ' : '') + this._dur(x.hours) + (x.game ? '' : '*') + '</td>'
                        + '<td class="num">' + this._when(now + x.tEnd * 3.6e6) + '</td><td class="num" style="color:' + this.dayColor(x.days) + '; font-weight:700">' + this.fmtDays(x.days) + '</td></tr>'; }).join('') + '</table>';
            const tf = App.Storage.get(this.TF_KEY, {}) || {}, nTf = Object.keys(tf).length;
            const skp = Object.values(pl.skipped || {}).filter(x => !pl.some(y => y.key === x.key)).slice(0, 4);
            if (skp.length) h += '<div class="am-hint" style="margin-bottom:6px">Pominięte, bo nie uzbierasz na nie w ' + cfg.days + ' dni: ' + skp.map(x => this._esc(this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1)) + ' (' + this.fmt(x.costV) + ')').join(', ') + '. Wydłuż zakres, żeby je zaplanować.</div>';
            h += '<div class="am-hint" style="margin-top:6px">Kolejność jak w „Kolejnych krokach”. „Surowce” = kiedy konto uzbiera koszt: surowce na planetach i księżycach teraz + bieżąca produkcja + surowce w locie w chwili przylotu floty' + (pl.flight && (pl.flight.m + pl.flight.c + pl.flight.d) > 0 ? ' (w locie: M ' + this.fmt(pl.flight.m) + ' · K ' + this.fmt(pl.flight.c) + ' · D ' + this.fmt(pl.flight.d) + ')' : '') + ' — wspólna pula wszystkich planet, zakładamy transporty; produkcja rośnie po każdym ukończonym kroku. '
               + '„Czas” wzorami gry (roboty, nanity, ' + (pl.labNet ? 'sieć laboratoriów: ' + pl.labNet + ' poz.' : 'laboratoria — brak odczytu, odśwież Imperium') + ', prędkość ' + pl.speed + '×). '
               + '<b>*</b> = jeszcze bez poprawki z gry: otwórz w grze szczegóły dowolnego budynku / badania (kliknij jego ikonę) — skrypt odczyta czas pokazany przez grę (z Bonusami FŻ, klasą, technokratą) i dopasuje czasy na tej planecie'
               + (nTf ? ' (poprawek: ' + nTf + ')' : '') + '. Klik w planetę = karta budynku.</div></div>';
            return h;
        }
    });
