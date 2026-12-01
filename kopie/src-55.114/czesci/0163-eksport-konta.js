    // ============================================================
    // [v54.922] EKSPORT KONTA — Ustawienia → „📋 Eksport konta”: gotowy tekst na Discord (markdown) albo forum (BBCode).
    //   Tylko dane już zapisane przez skrypt (nic nie jest pobierane ani wysyłane):
    //     • planety: ogc_planet_resources (Imperium / odwiedzone planety) — kopalnie, temperatura, produkcja,
    //     • punkty: ogc_points_log (migawka z Analizy konta),
    //     • badania: ogc_research_levels,
    //     • formy życia: ogc_amort_lft (Bonusy FŻ), ogc_planet_resources.lfb i ogc_amort_fresh.lft (poziomy).
    //   Tekst trafia do pola podglądu i do schowka po kliknięciu „Kopiuj”.
    // ============================================================
    App.Features.AccountExport = {
        CFG_KEY: 'ogc_export_cfg',
        SECTIONS: [['planets', 'Kopalnie'], ['prod', 'Produkcja na dobę'], ['points', 'Punkty i miejsca'], ['research', 'Badania (wszystkie)'], ['lf', 'Formy życia: wzmocnienia (bonusy %)'], ['lfdet', 'Formy życia: budynki i badania']],
        cfg: function() {
            const c = Object.assign({ fmt: 'discord' }, App.Storage.get(this.CFG_KEY, {}) || {}); c.sec = Object.assign({}, c.sec || {});
            this.SECTIONS.forEach(s => { if (c.sec[s[0]] == null) c.sec[s[0]] = s[0] !== 'lfdet'; }); return c;   // szczegóły FŻ są długie — domyślnie wyłączone
        },
        saveCfg: function(c) { App.Storage.set(this.CFG_KEY, c); },
        _n: function(v) { return Math.round(+v || 0).toLocaleString('pl-PL'); },
        _k: function(v) {
            v = +v || 0; const a = Math.abs(v);
            if (a >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' mld';
            if (a >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' mln';
            if (a >= 1e3) return (v / 1e3).toFixed(0) + ' tys.';
            return String(Math.round(v));
        },
        // Planety (bez księżyców) w kolejności z listy gry, potem reszta wg współrzędnych.
        planets: function() {
            const pr = App.Storage.get('ogc_planet_resources', {}) || {};
            const keys = Object.keys(pr).filter(k => /^\[\d+:\d+:\d+\]$/.test(k) && !(pr[k] || {}).isMoon);
            // [v54.923] Uzupełnianie z innych źródeł (jak w 📈 Zwrot): poziomy kopalń ze stron budowy (ogc_amort_fresh), temperatura z pamięci
            //   temperatur, nazwy z listy planet gry / Ustawień surowców. Planeta bez znanych kopalń nie zaniża średniej.
            const fr = App.Storage.get('ogc_amort_fresh', {}) || {}, tc = App.Storage.get('ogc_planet_temp_cache', {}) || {}, rs = App.Storage.get('ogc_amort_rs', {}) || {};
            let dom = []; try { dom = App.PlanetList && App.PlanetList.planets ? App.PlanetList.planets() : []; } catch (e) { dom = []; }
            const order = dom.map(p => p.coords), names = {}; dom.forEach(p => { if (p.name && p.name !== p.coords) names[p.coords] = p.name; });
            const num = k => k.replace(/\D+/g, ' ').trim().split(' ').map(x => ('000' + x).slice(-3)).join('');
            keys.sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); if (ia >= 0 || ib >= 0) return (ia < 0 ? 1e3 : ia) - (ib < 0 ? 1e3 : ib); return num(a) < num(b) ? -1 : 1; });
            return keys.map(k => {
                const r = pr[k] || {}, b = r.bld || {}, F = fr[k] || {}, R = rs[k] || {}, lv = id => { const v = F.mines && F.mines[id] != null ? F.mines[id] : (b[id] != null ? b[id] : (R.lvl || {})[id]); return parseInt(v, 10) || 0; };
                let T = r.temp != null ? Number(r.temp) : NaN; if (!isFinite(T)) { const t = tc[k]; T = Number(t && typeof t === 'object' ? (t.max != null ? t.max : t.temp) : t); }
                const m = lv('1'), c = lv('2'), d = lv('3');
                return { coords: k, name: names[k] || r.name || R.name || '', m: m, c: c, d: d, known: !!(m || c || d), temp: isFinite(T) ? Math.round(T) : null,
                    pm: (+r.prodM || 0) * 24, pc: (+r.prodC || 0) * 24, pd: (+r.prodD || 0) * 24, crawl: +r.crawlers || +F.crawl || 0,
                    lfb: Object.assign({}, r.lfb || {}, F.lfb || {}), lft: F.lft || {} };
            });
        },
        _pct: function(v) { v = +v || 0; return (v > 0 ? '+' : '') + (Math.round(v * 100) / 100).toString().replace('.', ',') + '%'; },
        _lfName: function(id) { return (App.Utils.gameName && App.Utils.gameName(id)) || (App.Config.lfNames && App.Config.lfNames[id]) || ((App.Config.costs && App.Config.costs[id] || {}).name || '').replace(/\s*\([LRMK]\)$/, '') || ('#' + id); },
        // [v54.923] [klucz w ogc_research_levels, id w grze, nazwa zapasowa] — nazwa z gry (zapamiętana ze stron), gdy jest.
        RESEARCH: [['energy_tech', 113, 'Energia'], ['laser_tech', 120, 'Laser'], ['ion_tech', 121, 'Jony'], ['hyper_tech', 114, 'Hiperprzestrzeń'], ['plasma_tech', 122, 'Plazma'], ['espionage', 106, 'Szpiegostwo'],
            ['computer', 108, 'Komputery'], ['astro', 124, 'Astrofizyka'], ['irn', 123, 'SMBI'], ['gravity', 199, 'Grawitony'], ['comb_drive', 115, 'Napęd spalinowy'], ['imp_drive', 117, 'Napęd impulsowy'],
            ['hyper_drive', 118, 'Napęd nadprzestrzenny'], ['weapons', 109, 'Bojowa'], ['shields', 110, 'Ochrona'], ['armor', 111, 'Opancerzenie'], ['expedition', 125, 'Ekspedycje']],
        _gn: function(id, fb) { return (App.Utils.gameName && App.Utils.gameName(id)) || fb; },
        build: function(fmt, sec) {
            const c = this.cfg(); fmt = fmt || c.fmt; sec = sec || c.sec;
            const bb = fmt === 'bbcode', B = s => bb ? '[b]' + s + '[/b]' : '**' + s + '**';
            const meta = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '';
            const who = [meta('ogame-player-name'), meta('ogame-universe-name') || (location.host.split('.')[0] || '')].filter(Boolean).join(' · ');
            const today = new Date().toLocaleDateString('pl-PL');
            const out = [B('Konto' + (who ? ' — ' + who : '')) + ' (' + today + ')'];
            const add = (title, lines) => { if (!lines.length) return; out.push(''); out.push(B(title)); if (bb) { out.push('[list]'); lines.forEach(l => out.push('[*]' + l)); out.push('[/list]'); } else lines.forEach(l => out.push(l)); };
            const pl = this.planets();
            const kn = pl.filter(p => p.known), avg = k => kn.length ? (kn.reduce((a, p) => a + p[k], 0) / kn.length).toFixed(1).replace('.', ',') : '0';
            // [v54.923] Tylko całe konto (bez rozbijania na planety).
            const sum = k => kn.reduce((a, p) => a + p[k], 0), crawl = pl.reduce((a, p) => a + p.crawl, 0);
            if (sec.planets) add('Kopalnie (' + kn.length + (kn.length < pl.length ? ' z ' + pl.length : '') + ' planet)', kn.length ? ['Średnio: Metal ' + avg('m') + ' · Kryształ ' + avg('c') + ' · Deuter ' + avg('d'),
                'Razem poziomów: Metal ' + sum('m') + ' · Kryształ ' + sum('c') + ' · Deuter ' + sum('d') + (crawl ? ' · pełzacze ' + this._n(crawl) : '')] : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
            if (sec.prod) {
                const t = pl.reduce((a, p) => { a.m += p.pm; a.c += p.pc; a.d += p.pd; return a; }, { m: 0, c: 0, d: 0 });
                const known = pl.filter(p => p.pm || p.pc || p.pd).length;
                add('Produkcja na dobę', known ? ['Metal ' + this._k(t.m) + ' · Kryształ ' + this._k(t.c) + ' · Deuter ' + this._k(t.d) + (known < pl.length ? ' (z ' + known + ' z ' + pl.length + ' planet)' : '')] : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
            }
            if (sec.points) {
                const log = App.Storage.get('ogc_points_log', []) || [], e = Array.isArray(log) && log.length ? log[log.length - 1] : null;
                const pt = (lbl, s, r) => lbl + ' ' + this._n(s) + (r ? ' (#' + this._n(r) + ')' : '');
                add('Punkty' + (e && e.day ? ' (' + e.day + ')' : ''), e ? [pt('Ogółem', e.total, e.rTot), pt('Ekonomia', e.eco, e.rEco), pt('Badania', e.res, e.rRes), pt('Wojsko', e.mil, e.rMil)].concat(e.lfB || e.lfR ? [pt('FŻ budynki', e.lfB, e.rLfB) + ' · ' + pt('FŻ badania', e.lfR, e.rLfR)] : []) : ['brak migawki — otwórz Analizę konta']);
            }
            if (sec.research) {
                const rl = App.Storage.get('ogc_research_levels', {}) || {};
                const items = this.RESEARCH.filter(x => rl[x[0]] != null).map(x => this._gn(x[1], x[2]) + ' ' + rl[x[0]]);
                const lines = []; for (let i = 0; i < items.length; i += 6) lines.push(items.slice(i, i + 6).join(' · '));
                add('Badania', lines.length ? lines : ['brak danych — otwórz stronę Badania']);
            }
            if (sec.lf) {
                const L = App.Storage.get('ogc_amort_lft', null) || {}, T = L.totals || {}, lines = [];
                const has = k => T[k] != null;
                if (has('m') || has('c') || has('d')) lines.push('Konto (suma z gry): Metal ' + this._pct(T.m) + ' · Kryształ ' + this._pct(T.c) + ' · Deuter ' + this._pct(T.d));
                if (has('er') || has('es')) lines.push('Ekspedycje: surowce ' + this._pct(T.er) + ' · statki ' + this._pct(T.es));
                const CL = { collector: 'Zbieracz', general: 'Generał', discoverer: 'Odkrywca' }, cl = Object.keys(L.cls || {}).filter(k => CL[k]).map(k => CL[k] + ' ' + this._pct(L.cls[k]));
                if (cl.length) lines.push('Klasy: ' + cl.join(' · '));
                add('Formy życia — wzmocnienia' + (L.ts ? ' (' + new Date(L.ts).toLocaleDateString('pl-PL') + ')' : ''), lines.length ? lines : ['brak danych — otwórz Formy życia → Bonusy']);
            }
            if (sec.lfdet) {
                // [v54.923] Całe konto: dla każdego budynku / badania FŻ średni i najwyższy poziom oraz na ilu planetach jest.
                const agg = key => { const A = {}; pl.forEach(p => Object.keys(p[key] || {}).forEach(id => { const v = +p[key][id] || 0; if (v <= 0) return; const a = A[id] = A[id] || { s: 0, n: 0, mx: 0 }; a.s += v; a.n++; a.mx = Math.max(a.mx, v); })); return A; };
                const fmtA = A => Object.keys(A).sort().map(id => { const a = A[id], av = Math.round(a.s / a.n * 10) / 10; return this._lfName(id) + ' — śr. ' + String(av).replace('.', ',') + (a.mx !== av ? ' · max ' + a.mx : '') + ' (' + a.n + ' pl.)'; });
                const Bl = fmtA(agg('lfb')), Rl = fmtA(agg('lft'));
                add('Formy życia — budynki', Bl.length ? Bl : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
                add('Formy życia — badania', Rl.length ? Rl : ['brak danych — otwórz Badania FŻ na planetach']);
            }
            out.push(''); out.push(bb ? '[size=9]OGame Multitool[/size]' : '-# OGame Multitool');
            return out.join('\n');
        },
        cardHtml: function() {
            const c = this.cfg();
            return '<div class="ogc-set-card" id="ogc-exp-card"><div class="ogc-set-card-hdr"><span class="i">📋</span><span class="t">Eksport konta</span></div><div class="ogc-set-card-body" style="padding-bottom:10px;">'
                + '<div style="color:var(--t2);font-size:9px;line-height:1.4;margin-bottom:6px;">Gotowy tekst o koncie do wklejenia na Discord lub forum — z danych, które skrypt już zebrał.</div>'
                + '<div class="ogc-set-row"><label for="ogc-exp-fmt">Format</label><select id="ogc-exp-fmt" style="background:var(--bg3);color:var(--t0);border:1px solid var(--sep2);border-radius:4px;padding:2px 4px;font-size:10px;">'
                + [['discord', 'Discord'], ['bbcode', 'Forum (BBCode)']].map(f => '<option value="' + f[0] + '"' + (c.fmt === f[0] ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></div>'
                + this.SECTIONS.map(s => '<div class="ogc-set-row"><label for="ogc-exp-s-' + s[0] + '">' + s[1] + '</label><input type="checkbox" class="ogc-exp-sec" data-s="' + s[0] + '" id="ogc-exp-s-' + s[0] + '"' + (c.sec[s[0]] ? ' checked' : '') + '></div>').join('')
                + '<button class="ogc-set-btn" id="ogc-exp-copy" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(99,224,161,0.35); color:#63e0a1; font-size:11px; padding:7px; border-radius:5px; cursor:pointer;">📋 Kopiuj do schowka</button>'
                + '<textarea id="ogc-exp-out" readonly style="display:none; width:100%; box-sizing:border-box; margin-top:6px; height:140px; background:#060c16; color:#cbdcf0; border:1px solid var(--sep2); border-radius:5px; font:10px/1.35 monospace; padding:5px; resize:vertical;"></textarea>'
                + '<div id="ogc-exp-st" style="color:var(--t2);font-size:9px;margin-top:4px;"></div></div></div>';
        },
        _copy: function(text, ta) {
            const done = ok => { const st = document.getElementById('ogc-exp-st'); if (st) st.textContent = ok ? '✔ Skopiowano (' + text.split('\n').length + ' linii) — wklej na Discord / forum.' : 'Zaznacz tekst w polu i skopiuj ręcznie.'; };
            const fallback = () => { let ok = false; try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch (e) { ok = false; } done(ok); };
            try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(() => done(true), fallback); return; } } catch (e) { /* niżej */ }
            fallback();
        },
        _bound: false,
        bind: function() {
            if (this._bound) return; this._bound = true;
            document.addEventListener('change', e => {
                const t = e.target; if (!t || !t.closest || !t.closest('#ogc-exp-card')) return;
                const c = this.cfg();
                if (t.id === 'ogc-exp-fmt') c.fmt = t.value === 'bbcode' ? 'bbcode' : 'discord';
                if (t.classList.contains('ogc-exp-sec')) c.sec[t.getAttribute('data-s')] = !!t.checked;
                this.saveCfg(c);
                const ta = document.getElementById('ogc-exp-out'); if (ta && ta.style.display !== 'none') ta.value = this.build();
            }, true);
            document.addEventListener('click', e => {
                const b = e.target && e.target.closest && e.target.closest('#ogc-exp-copy'); if (!b) return;
                try { const ta = document.getElementById('ogc-exp-out'), txt = this.build(); ta.value = txt; ta.style.display = ''; this._copy(txt, ta); }
                catch (err) { App.Logger.error('AccountExport.copy', err); }
            }, true);
        }
    };
    try { App.Features.AccountExport.bind(); } catch (eAx) { /* ignore */ }

