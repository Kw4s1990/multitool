// ============================================================
// [55.119] SYNCHRONIZACJA MIĘDZY URZĄDZENIAMI. Własne konto (nazwa + hasło synchronizacji, to NIE hasło do gry).
//   Z nazwy i hasła powstaje w przeglądarce (PBKDF2): klucz szyfrujący, identyfikator konta i token zapisu. Serwer trzyma tylko zaszyfrowany blob.
//   Synchronizowane są ustawienia, cele, ustawienia ekspedycji i Zwrotu (lista EXACT / RE). Nie: loty, historia, położenia okien.
//   Automatycznie co 15 minut (+ po załadowaniu strony i przy powrocie do karty po >15 min), ręcznie przyciskiem „Synchronizuj teraz”.
//   Scalanie osobno dla każdego klucza: wygrywa nowszy zapis; nowe urządzenie z danymi na serwerze najpierw pobiera, dopiero potem wysyła.
//   Ekspedycje: tylko z BIEŻĄCEGO dnia (wyniki z ogc_expe_history + licznik dnia ogc_expe_count). Scalanie po identyfikatorze wiadomości: brakujące rekordy są dodawane, różniące się zastępuje pełniejszy.
//   Dane są rozdzielone na serwer gry i gracza (localStorage każdego serwera gry jest osobny).
// ============================================================
App.Sync = {
    SRV: 'https://mt-czat.wujekkwas.workers.dev',
    ACCT_KEY: 'ogc_sync_acct', META_KEY: 'ogc_sync_meta', ITER: 600000, EVERY: 900000, TICK: 60000, VALUE_MAX: 300000,
    EXACT: ['ogc_goals', 'ogc_trade_ratio', 'ogc_trade_base', 'ogc_exp_per', 'ogc_exp_planets', 'ogc_exp_ship', 'ogc_exp_escort', 'ogc_amort_cfg', 'ogc_plan_cfg', 'ogc_time_factor', 'ogc_tb_groups', 'ogc_tb_sub', 'ogc_dash', 'ogc_dash_hidden', 'ogc_pl_store',
        'ogc_evt_mt', 'ogc_evt_bell', 'ogc_evt_view', 'ogc_evt_mt_col', 'ogc_export_cfg', 'ogc_show_fleet_info', 'ogc_auto_queue', 'ogc_dt_cap_manual', 'ogc_auto_opacity', 'ogc_map_ship', 'ogc_map_notes', 'ogc_map_mode', 'ogc_hotkeys', 'ogc_hotkeys_bar', 'ogc_hotkeys_btn', 'ogc_pp_mode', 'ogc_pp_rail', 'ogc_gp_ship', 'ogc_tr_dur', 'ogc_tr_remind', 'ogame_recall_timers', 'ogc_gal_tags', 'ogc_gal_pins', 'ogc_gal_pcol', 'ogc_gal_notes', 'ogc_col_cfg', 'ogc_limiters', 'ogc_lim_res', 'ogc_lim_ships', 'ogc_gate_cd', 'ogc_map_galview', 'ogc_mini_on',
        'ogc_ext_style', 'ogc_theme', 'ogc_expe_autoincome', 'ogc_expe_income_win', 'ogc_expe_ship_pct', 'ogc_goal_autoremove', 'ogc_plan_mode', 'ogc_fs_reserve', 'ogc_hs_near', 'ogc_amort_speed'],   // [55.184] kolejne ustawienia z okna Opcje (nie synchronizujemy rzeczy zależnych od urządzenia: Full/Mini, bąbelek, położenia okien)   // [55.179] tagi, przypięci, Zbierz, limity; [55.146] ogame_recall_timers = przypomnienia „ZAWRÓĆ O” (uid lotu = numer floty z gry, czas = sekundy serwera, więc ważne na każdym urządzeniu)
    RE: /^ogc_hide_/,
    CATS_KEY: 'ogc_sync_cats',   // tylko lokalnie: które grupy danych są synchronizowane na tym urządzeniu
    CATS: [['panel', 'Ustawienia i wygląd panelu'], ['goals', 'Cele i plan'], ['exp', 'Ustawienia ekspedycji'], ['trade', 'Kurs handlu i Zwrot'], ['recall', 'Przypomnienia o zawróceniu floty'], ['tags', 'Tagi planet i przypięci gracze'], ['expe', 'Ekspedycje z dzisiaj']],
    catOf: function(k) {
        if (/^ogc_(goals|plan_cfg|amort_cfg|time_factor)$/.test(k)) return 'goals';
        if (/^ogc_(exp_per|exp_planets|exp_ship|exp_escort|auto_queue|dt_cap_manual|expe_autoincome|expe_income_win|expe_ship_pct)$/.test(k)) return 'exp';
        if (/^ogc_(trade_ratio|trade_base|tr_dur|tr_remind)$/.test(k)) return 'trade';
        if (k === 'ogame_recall_timers') return 'recall';
        if (/^ogc_gal_(tags|pins|pcol|notes)$/.test(k)) return 'tags';
        return 'panel';
    },
    catOn: function(c) { const o = App.Storage.get(this.CATS_KEY, null); return !(o && o[c] === false); },
    state: 'off', msg: '', _busy: false, _last: 0, _off: 0, _fails: 0, _retryAt: 0, _again: false,
    _now: function() { return Date.now() + (this._off || 0); },   // czas „serwera” (poprawka na rozjechany zegar urządzenia, z odpowiedzi get)
    // [55.135] Klucz AES i token zapisu trzymam w pamięci skryptu (GM_setValue), NIE w localStorage gry — localStorage jest dostępny dla każdego kodu na stronie (gra, reklamy, inne skrypty).
    //   Stare konto z localStorage przenosi się samo przy pierwszym odczycie. Bez GM_* (np. testy) zostaje localStorage.
    _gm: function() { return typeof GM_getValue === 'function' && typeof GM_setValue === 'function'; },
    _acctOk: function(a) { return !!(a && typeof a === 'object' && a.aid && a.wt && a.k); },
    acct: function() {
        let a = null;
        if (this._gm()) { try { const r = GM_getValue(this.ACCT_KEY, ''); a = r ? JSON.parse(r) : null; } catch (_) { a = null; } }
        if (this._acctOk(a)) return a;
        a = App.Storage.get(this.ACCT_KEY, null); if (!this._acctOk(a)) return null;
        if (this._gm()) this._acctSet(a);   // migracja ze starej wersji
        return a;
    },
    _acctSet: function(a) {
        try { if (this._gm()) { if (a) GM_setValue(this.ACCT_KEY, JSON.stringify(a)); else if (typeof GM_deleteValue === 'function') GM_deleteValue(this.ACCT_KEY); else GM_setValue(this.ACCT_KEY, ''); localStorage.removeItem(this.ACCT_KEY); return; } } catch (_) { /* wracam do localStorage */ }
        if (a) App.Storage.set(this.ACCT_KEY, a); else localStorage.removeItem(this.ACCT_KEY);
    },
    // meta (skróty wartości, wersja) jest per serwer gry, a konto wspólne dla wszystkich serwerów — meta z innego konta odrzucam
    meta: function() { const m = App.Storage.get(this.META_KEY, null), a = this.acct(); return m && typeof m === 'object' && !(m.aid && a && m.aid !== a.aid) ? m : { init: false, h: {}, t: {}, rev: 0, last: 0 }; },
    _ctx: function() { const p = (document.querySelector('meta[name="ogame-player-id"]') || {}).content || '0'; return location.host + '|' + p; },
    keys: function() { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (this.EXACT.indexOf(k) >= 0 || this.RE.test(k)) && this.catOn(this.catOf(k))) out.push(k); } return out; },
    _hash: function(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ':' + (h >>> 0).toString(36); },
    _hex: function(u8) { return Array.from(u8).map(b => b.toString(16).padStart(2, '0')).join(''); },
    _b64: function(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); },
    _unb64: function(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
    req: function(path, body) {
        return new Promise((ok, no) => {
            try { GM_xmlhttpRequest({ method: 'POST', url: this.SRV + path, data: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, timeout: 25000,
                onload: r => { let j = {}; try { j = JSON.parse(r.responseText) || {}; } catch (_) { /* odpowiedź nie jest JSON-em */ } ok({ status: r.status, j: j }); },
                onerror: () => no(new Error('Brak połączenia z serwerem synchronizacji')), ontimeout: () => no(new Error('Serwer synchronizacji nie odpowiada')) }); }
            catch (e) { no(new Error('Brak połączenia z serwerem synchronizacji')); }
        });
    },
    // nazwa + hasło → { aid, wt, k } (k = klucz AES, base64); hasło nigdzie nie jest zapisywane
    derive: async function(name, pass) {
        const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
        const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: this.ITER, salt: enc.encode('mtsync1|' + name) }, base, 768));
        return { aid: this._hex(bits.subarray(0, 32)), wt: this._hex(bits.subarray(32, 64)), k: this._b64(bits.subarray(64, 96)) };
    },
    _key: function(a) { return crypto.subtle.importKey('raw', this._unb64(a.k), 'AES-GCM', false, ['encrypt', 'decrypt']); },
    seal: async function(a, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, await this._key(a), new TextEncoder().encode(JSON.stringify(obj)))); return { iv: this._b64(iv), ct: this._b64(ct) }; },
    open: async function(a, r) { try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this._unb64(r.iv) }, await this._key(a), this._unb64(r.ct)))); } catch (_) { throw new Error('Nie da się odszyfrować danych (zmienione hasło?)'); } },
    // zmiany lokalne od ostatniej synchronizacji: nowy hash wartości → nowy znacznik czasu
    detect: function(m) {
        const now = this._now(), cur = {}; let changed = false;
        this.keys().forEach(k => { const v = localStorage.getItem(k); if (v === null || v.length > this.VALUE_MAX) return; cur[k] = v; const h = this._hash(v); if (m.h[k] !== h) { m.h[k] = h; m.t[k] = now; changed = true; } });
        Object.keys(m.h).forEach(k => { if (this.catOn(this.catOf(k)) && !(k in cur) && localStorage.getItem(k) === null && m.h[k] !== '-') { m.h[k] = '-'; m.t[k] = now; changed = true; } });   // klucz usunięty lokalnie
        return { cur: cur, changed: changed };
    },
    // scala dane serwera (R) z lokalnymi; zwraca { out: nowa zawartość tego kontekstu, applied: ile kluczy przyszło z serwera }
    merge: function(m, R, cur, first) {
        const out = {}, all = {}, nowT = this._now(); let applied = 0;
        const okKey = k => this.EXACT.indexOf(k) >= 0 || this.RE.test(k);   // z serwera przyjmujemy tylko klucze z listy synchronizowanych
        Object.keys(R).forEach(k => { if (okKey(k)) all[k] = 1; }); Object.keys(cur).forEach(k => { all[k] = 1; }); Object.keys(m.h).forEach(k => { all[k] = 1; });
        Object.keys(all).forEach(k => {
            if (!this.catOn(this.catOf(k))) { if (R[k] && okKey(k)) out[k] = R[k]; return; }   // wyłączona grupa: nie ruszam ani lokalnych, ani zdalnych wartości
            let r = R[k]; if (r && !(Number.isFinite(r.t) && (r.v === null || typeof r.v === 'string'))) r = null;   // uszkodzony wpis z serwera
            if (r && r.t > nowT + 600000) r = { t: nowT, v: r.v };   // znacznik „z przyszłości” (rozjechany zegar) — ogranicz
            const lv = k in cur ? cur[k] : null;
            if (lv === null && localStorage.getItem(k) !== null) { if (r) out[k] = r; return; }   // lokalna wartość zbyt duża na synchronizację — nie ruszamy jej ani wpisu z serwera
            const lt = first && r ? 0 : (m.t[k] || 0);   // pierwsza synchronizacja urządzenia: serwer wygrywa tam, gdzie ma dane
            if (r && r.t > lt) {
                if (localStorage.getItem(k) !== lv) { out[k] = lv !== null ? { t: lt || nowT, v: lv } : r; return; }   // klucz zmieniony w trakcie cyklu — zostaje lokalna wersja, wymiana przy następnym
                let ok = true;
                if (r.v === null) { if (lv !== null) { try { localStorage.removeItem(k); applied++; } catch (_) { ok = false; } } }
                else if (lv !== r.v) { try { localStorage.setItem(k, r.v); applied++; } catch (_) { ok = false; } }
                if (ok) { m.h[k] = r.v === null ? '-' : this._hash(r.v); m.t[k] = r.t; out[k] = r; } else out[k] = lv !== null ? { t: lt || nowT, v: lv } : r;   // brak miejsca: meta nie udaje, że wartość przyjęto
            } else if (lv !== null) out[k] = { t: lt || nowT, v: lv };
            else if (m.h[k] === '-' || (r && r.v === null)) out[k] = { t: lt || (r && r.t) || nowT, v: null };
        });
        Object.keys(out).forEach(k => { if (out[k].v === null && out[k].t < nowT - 90 * 86400000) delete out[k]; });   // stare znaczniki usunięcia
        return { out: out, applied: applied };
    },
    // ── ekspedycje z bieżącego dnia ──
    _score: function(r) { r = r || {}; return (r.result ? 1 : 0) + ((+r.m || 0) + (+r.c || 0) + (+r.d || 0) + (+r.dm || 0) > 0 ? 1 : 0) + Object.keys(r.ships || {}).length + Object.keys(r.lost || {}).length; },
    _dayOf: function(ts) { const d = new Date(ts * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    // R = zdalna sekcja { day, h: {id: rekord}, c: [id…] } (może być pusta / ze starego dnia); zapisuje lokalnie to, czego brakuje albo co się różni, zwraca scaloną sekcję
    expMerge: function(R) {
        const P = App.Features.Passive; if (!P || !P._expeToday || !this.catOn('expe')) return { out: R || null, applied: 0 };
        const today = P._expeToday(), hist = App.Storage.get('ogc_expe_history', {}) || {}, ec = P._expeLoad(), rh = R && R.day === today && R.h && typeof R.h === 'object' ? R.h : {}, rc = R && R.day === today && Array.isArray(R.c) ? R.c : [];
        const h = {}; let added = 0, upd = 0, hChanged = false;
        Object.keys(hist).forEach(id => { const r = hist[id]; if (r && r.ts && this._dayOf(r.ts) === today) h[id] = r; });
        Object.keys(rh).forEach(id => { const r = rh[id]; if (!r || !r.ts || this._dayOf(r.ts) !== today) return;
            if (!h[id]) { h[id] = r; hist[id] = r; added++; hChanged = true; }
            else if (JSON.stringify(h[id]) !== JSON.stringify(r) && (this._score(r) > this._score(h[id]) || (this._score(r) === this._score(h[id]) && JSON.stringify(r) > JSON.stringify(h[id])))) { h[id] = r; hist[id] = r; upd++; hChanged = true; } });
        const ids = {}, other = id => hist[id] && hist[id].ts && this._dayOf(hist[id].ts) !== today; Object.keys(ec.msgIds || {}).forEach(id => { if (!other(id)) ids[id] = 1; }); let cAdded = 0; rc.forEach(id => { if (!ids[id] && !other(id)) { ids[id] = 1; ec.msgIds[id] = 1; cAdded++; } });   // identyfikatory wyników z innego dnia nie wchodzą do licznika dnia
        Object.keys(h).forEach(id => { if (!ids[id]) { ids[id] = 1; ec.msgIds[id] = 1; cAdded++; } });   // każdy dzisiejszy wynik liczy się też do „ekspedycji dziś”
        try { if (hChanged) { App.Storage.set('ogc_expe_history', hist); try { P._pruneExpeHistory(); } catch (_) { /* limit okna */ } }
            if (cAdded || ec.day !== (App.Storage.get('ogc_expe_count', null) || {}).day) App.Storage.set('ogc_expe_count', ec);
            if (hChanged || cAdded) P._expeUpdateBadge(ec); } catch (e) { App.Logger.error('Sync.expMerge', e); }
        const hs = {}; Object.keys(h).sort().forEach(id => { hs[id] = h[id]; });
        return { out: { day: today, h: hs, c: Object.keys(ids).sort() }, applied: added + upd };
    },
    // jeden cykl: pobierz → scal → wyślij (przy 409 powtarza)
    cycle: async function(force) {
        const a = this.acct(); if (!a) return; if (this._busy) { if (force) this._again = true; return; } this._busy = true; this._setState('busy');
        const alive = () => { const c = this.acct(); return !!c && c.aid === a.aid; };   // wylogowanie w trakcie cyklu przerywa zapis
        try {
            for (let n = 0; n < 4; n++) {
                const m = this.meta(), d = this.detect(m), g = await this.req('/s/get', { aid: a.aid, wt: a.wt });
                if (!alive()) return;
                if (g.status === 403 || g.status === 404) { this._retryAt = Date.now() + 6 * 3600000; throw new Error('Konto nie istnieje albo hasło zostało zmienione — wyloguj się i zaloguj ponownie'); }
                if (g.status !== 200) throw new Error(g.j.error || 'Błąd serwera (' + g.status + ')');
                if (g.j.now > 0) this._off = g.j.now - Date.now();
                const blob = await this.open(a, g.j), ctx = this._ctx(), all = blob && blob.ctx && typeof blob.ctx === 'object' ? blob.ctx : {};
                const first = !m.init, res = this.merge(m, all[ctx] || {}, d.cur, first); all[ctx] = res.out;
                const oldEx = blob.exp && blob.exp[ctx] || null, ex = this.expMerge(oldEx), expAll = blob.exp && typeof blob.exp === 'object' ? blob.exp : {}; expAll[ctx] = ex.out; res.applied += ex.applied;
                const cut = this._dayOf((Date.now() - 3 * 86400000) / 1000); Object.keys(expAll).forEach(c => { if (c !== ctx && (!expAll[c] || !(expAll[c].day >= cut))) delete expAll[c]; });   // stare sekcje ekspedycji z innych kontekstów
                this._saveMeta(m);   // wartości przyjęte z serwera są od razu „znane” — po nieudanym zapisie nie wrócą jako lokalna edycja
                const same = JSON.stringify(res.out) === JSON.stringify(blob.ctx && blob.ctx[ctx] || {}) && JSON.stringify(ex.out) === JSON.stringify(oldEx);
                if (same && !force && g.j.rev === m.rev) { m.init = true; m.last = Date.now(); this._saveMeta(m); this._last = m.last; this._fails = 0; this._retryAt = 0; this._ok(res.applied); return; }
                const sl = await this.seal(a, { v: 1, ctx: all, exp: expAll }); if (sl.ct.length > 1200000) throw new Error('Za dużo danych do synchronizacji (' + Math.round(sl.ct.length / 1024) + ' KB)');
                const p = await this.req('/s/put', { aid: a.aid, wt: a.wt, base: g.j.rev, iv: sl.iv, ct: sl.ct }); if (!alive()) return;
                if (p.status === 409) continue;
                if (p.status !== 200) throw new Error(p.j.error || 'Błąd zapisu (' + p.status + ')');
                m.init = true; m.rev = p.j.rev; m.last = Date.now(); this._saveMeta(m); this._last = m.last; this._fails = 0; this._retryAt = 0; this._ok(res.applied); return;
            }
            throw new Error('Nie udało się scalić zmian (konflikt) — spróbuj ponownie');
        } catch (e) { this.msg = String(e && e.message || e); this._fails++; if (!this._retryAt || this._retryAt < Date.now()) this._retryAt = Date.now() + Math.min(3600000, 60000 * Math.pow(2, Math.min(this._fails, 6) - 1)); this._setState('err'); }   // kolejne próby z coraz dłuższą przerwą
        finally { this._busy = false; this._refresh(); if (this._again) { this._again = false; setTimeout(() => this.cycle(true), 100); } }
    },
    _saveMeta: function(m) { try { const a = this.acct(); if (a) m.aid = a.aid; App.Storage.set(this.META_KEY, m); } catch (_) { /* brak miejsca */ } },
    // [55.146] przypomnienia o zawróceniu floty żyją też w pamięci (App.State.recallTargets) — po przyjęciu zmian z innego urządzenia czytam je znów z Storage i odświeżam listy; inaczej ten stan (i jego zapis po kliknięciu ✕ / ustawieniu nowego) nadpisałby to, co przyszło
    _reload: function() { try { const r = App.Storage.get('ogame_recall_timers', {}); App.State.recallTargets = r && typeof r === 'object' ? r : {}; if (App.Core && App.Core.engine) App.Core.engine(true); } catch (_) { /* odświeżenie opcjonalne */ }
        try { const A = App.Features.Amort; if (A && A.sweepGoals && A.sweepGoals()) App.UI.renderStats(); } catch (_) { /* [55.151] cele osiągnięte na tym urządzeniu */ } },
    _ok: function(applied) { this.msg = ''; this._setState('on'); if (applied > 0) { this._reload(); this._notice('🔄 Zsynchronizowano ' + applied + ' zmian z innego urządzenia (ustawienia, przypomnienia o zawróceniu floty, ekspedycje z dzisiaj). Odśwież stronę, żeby wszystkie zadziałały.'); } },
    _notice: function(t) { try { if (App.GoalPlus && App.GoalPlus._note) App.GoalPlus._note(t); } catch (_) { /* komunikat */ } },
    _setState: function(s) { this.state = s; this._refresh(); },
    // ── przycisk „sync ON / OFF” w nagłówku panelu, tuż za zegarem serwera ──
    chip: function() {
        let c = document.getElementById('ogc-sync-chip'), ck = document.getElementById('ogc-server-time'); if (!ck || !ck.parentNode) return null;
        if (!c) { c = document.createElement('button'); c.type = 'button'; c.id = 'ogc-sync-chip'; c.style.cssText = 'appearance:none;-webkit-appearance:none;outline:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;box-sizing:border-box;padding:0;margin:0;font-size:0;line-height:0;overflow:hidden;border-radius:6px;border:1px solid;white-space:nowrap;flex-shrink:0;pointer-events:auto;';   // [belka A] kropka (::before w 0147-wyglad.js); tekst zostaje w DOM, ale niewidoczny
            c.addEventListener('click', e => { e.stopPropagation(); this.dialog(); }); ck.parentNode.insertBefore(c, ck.nextSibling); }
        return c;
    },
    _refresh: function() {
        const c = this.chip(); if (!c) return; const a = this.acct(), on = !!a && App.Storage.getBool('ogc_sync_on', true), s = !a || !on ? 'off' : this.state === 'err' ? 'err' : 'on';
        const col = s === 'on' ? '#63e0a1' : s === 'err' ? '#ffb454' : '#8298af';
        c.textContent = s === 'on' ? 'sync ON' : s === 'err' ? 'sync ⚠' : 'sync OFF'; c.style.color = col; c.style.borderColor = col + '66'; c.style.background = col + '1a'; c.dataset.s = s; c.style.setProperty('--sy', col);
        c.title = s === 'off' ? 'Synchronizacja wyłączona — klik: logowanie' : s === 'err' ? 'Synchronizacja: błąd' + (this.msg ? ' (' + this.msg + ')' : '') + ' — klik: logowanie' : 'Synchronizacja włączona' + (this._last ? ' · ostatnia ' + new Date(this._last).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '') + ' — klik: logowanie'; c.setAttribute('aria-label', c.title);
        const d = document.getElementById('ogc-sync-info'); if (d) d.innerHTML = this._info(); const q = document.getElementById('ogc-sync-cats'); if (q) q.innerHTML = this._catsHtml();
    },
    _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); },
    _catsHtml: function() {
        const a = this.acct(), on = !!a && App.Storage.getBool('ogc_sync_on', true), good = on && this.state !== 'err' && this.state !== 'busy' && this._last > 0;
        return this.CATS.map(c => { const en = this.catOn(c[0]);
            return '<label style="display:flex;align-items:center;gap:6px;padding:3px 0;cursor:pointer"><input type="checkbox" data-a="cat" data-c="' + c[0] + '"' + (en ? ' checked' : '') + '><span style="flex:1' + (en ? '' : ';color:#8298af') + '">' + c[1] + '</span>'
                + (!en ? '<span style="color:#8298af">wył.</span>' : good ? '<b style="color:#63e0a1">OK</b>' : this.state === 'err' && on ? '<b style="color:#ffb454">⚠</b>' : '<span style="color:#8298af">…</span>') + '</label>'; }).join('');
    },
    // [55.130] krótka informacja o danych (RODO) — zwinięta, żeby okno zostało małe
    _rodo: function() {
        // [55.133] rozszerzone o odpowiedzi: algorytmy, logi/IP i lokalizacja, informacja z art. 13 RODO, weryfikowalność kodu
        const h = t => '<div style="margin:7px 0 2px;color:#cbdcf0;font-weight:600">' + t + '</div>';
        return '<details style="margin-top:10px;font-size:11px;color:#9fb4ca;line-height:1.5"><summary style="cursor:pointer;color:#cbdcf0">Dane i prywatność (RODO)</summary>'
            + '<div style="margin-top:4px;max-height:260px;overflow:auto;padding-right:4px">'
            + h('Administrator i kontakt') + 'Autor skryptu — Wujek Kwas. Kontakt: wiadomość do autora na stronie skryptu w Greasy Fork (greasyfork.org/scripts/581640). Nie wyznaczono inspektora ochrony danych.'
            + h('Cel i podstawa') + 'Synchronizacja Twoich ustawień, celów i dzisiejszych ekspedycji między Twoimi urządzeniami. Podstawa: Twoja zgoda (art. 6 ust. 1 lit. a) — założenie konta i włączenie synchronizacji; możesz ją cofnąć w każdej chwili („Usuń konto”), bez wpływu na wcześniejsze przetwarzanie. Podanie danych jest dobrowolne, bez nich skrypt działa lokalnie.'
            + h('Jakie dane trafiają na serwer') + 'Tylko: identyfikator konta (256 bitów wyprowadzone z nazwy i hasła — to nie jest nazwa ani hasło), skrót SHA-256 tokenu zapisu, zaszyfrowany blok danych z wektorem IV, numer wersji i znaczniki czasu (ostatniej zmiany i ostatniego użycia). Klucz szyfrujący i token zapisu są przechowywane w pamięci skryptu w Twojej przeglądarce (nie w danych strony gry). Serwer nie zna nazwy konta, hasła synchronizacji, hasła do gry, e-maila ani jawnej treści danych. Nie ma identyfikatora gracza ani serwera gry poza zaszyfrowanym blokiem.'
            + h('Szyfrowanie i hasło (odporność na wyciek bazy)') + 'Wszystko dzieje się w Twojej przeglądarce (Web Crypto). Z nazwy i hasła: PBKDF2-HMAC-SHA256, 600 000 iteracji, sól „mtsync1|nazwa” (osobna dla każdej nazwy konta, więc brak wspólnych tablic dla wielu kont); wynik 768 bitów dzieli się na identyfikator konta, token zapisu i klucz szyfrujący. Dane: AES-256-GCM (szyfrowanie z uwierzytelnieniem), losowy 96-bitowy IV przy każdym zapisie. Nie używam Argon2id ani scrypt — przeglądarki nie mają ich w Web Crypto, a własna implementacja w JS byłaby wolniejsza i mniej sprawdzona. Po wycieku bazy odgadnięcie hasła wymaga ataku offline kosztownego dla każdej próby, ale jego powodzenie zależy od siły hasła — użyj długiego, unikalnego hasła (najlepiej kilku słów). Hasła nie da się odzyskać: jego utrata oznacza utratę dostępu do danych.'
            + h('Cloudflare, logi IP, lokalizacja') + 'Serwer działa na Cloudflare Workers (Cloudflare, Inc. — podmiot przetwarzający / hosting). Skrypt serwera nie zapisuje adresów IP w bazie; adres jest używany wyłącznie w pamięci do ograniczania liczby prób (limit nadużyć) i nie trafia do bazy (zostaje w pamięci serwera tylko na czas okna limitu, ok. 10 minut). Cloudflare jako operator sieci może jednak przetwarzać adres IP i prowadzić własne techniczne logi — ich zakresu i okresu przechowywania nie ustawiam i nie mam do nich dostępu (zob. polityka Cloudflare). Nie gwarantuję, że przetwarzanie odbywa się wyłącznie w EOG: Cloudflare obsługuje ruch w sieci globalnej, a transfery poza EOG opiera na mechanizmach z RODO (m.in. EU–US Data Privacy Framework i standardowe klauzule umowne). Dane nie są sprzedawane ani udostępniane nikomu poza tym dostawcą.'
            + h('Czas przechowywania') + 'Do usunięcia konta przyciskiem „Usuń konto” (kasuje rekord z serwera od razu) albo do automatycznego usunięcia konta nieużywanego przez 400 dni (czyszczenie odbywa się przy kolejnych zapisach innych kont, więc może nastąpić z opóźnieniem).'
            + h('Twoje prawa') + 'Dostęp, sprostowanie, usunięcie, ograniczenie przetwarzania, przenoszenie, cofnięcie zgody oraz skarga do Prezesa UODO (uodo.gov.pl). Ponieważ serwer nie wie, kim jesteś, a treść jest zaszyfrowana, prawa realizujesz samodzielnie: dane masz na swoich urządzeniach, a usunięcie z serwera robi „Usuń konto” (art. 11 RODO). Nie stosuję profilowania ani zautomatyzowanych decyzji.'
            + h('Czy kod można zweryfikować') + 'Cały kod szyfrowania i synchronizacji po stronie przeglądarki jest jawny w skrypcie (Greasy Fork, plik jest czytelnym tekstem — sekcja „SYNCHRONIZACJA MIĘDZY URZĄDZENIAMI”), więc można sprawdzić, że na serwer wysyłane są tylko wymienione wyżej pola i szyfrogram. Synchronizacja wysyła dane wyłącznie na adres mt-czat.wujekkwas.workers.dev; nagłówek skryptu (@connect) zezwala na połączenia tylko z trzema domenami: tym adresem, forum OGame i serwerem aktualizacji Greasy Fork.'
            + '</div></details>';
    },
    _info: function() {
        const a = this.acct(), on = App.Storage.getBool('ogc_sync_on', true);
        return 'Konto: <b>' + this._e(a ? a.name : '') + '</b> · ' + (!on ? 'wyłączona' : this.state === 'err' ? '<span style="color:#ffb454">błąd: ' + this._e(this.msg) + '</span>' : this.state === 'busy' ? 'synchronizuję…' : this._last ? 'ostatnia synchronizacja ' + new Date(this._last).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : 'czeka na pierwszą synchronizację');
    },
    // ── okienko: logowanie / zakładanie konta albo stan konta ──
    dialog: function(tab) {
        const D = App.Dash; if (!D || !D._modal) return; const a = this.acct(), e = this._e.bind(this), me = this, narrow = el => { if (el) el.style.width = 'min(440px,94vw)'; return el; };
        if (a) {
            const on = App.Storage.getBool('ogc_sync_on', true);
            D._modal('<span class="b x" data-a="x">✕</span><h4>🔄 Synchronizacja <span style="font-size:12px;color:' + (on ? '#63e0a1' : '#8298af') + '">' + (on ? 'ON' : 'OFF') + '</span></h4><div id="ogc-sync-info" style="margin:6px 0 10px">' + this._info() + '</div>'
                + '<div id="ogc-sync-cats" style="margin-bottom:10px">' + this._catsHtml() + '</div>'
                + '<div class="row"><span class="b on" data-a="now">Synchronizuj teraz</span><span class="b" data-a="toggle">' + (on ? 'Wyłącz' : 'Włącz') + '</span><span class="b" data-a="out">Wyloguj</span><span class="b" data-a="del" style="border-color:#ff5a5a;color:#ff9a9a">Usuń konto</span></div>' + this._rodo()
                ,
                (act, m, b) => { if (act === 'cat') { const o = App.Storage.get(me.CATS_KEY, null) || {}, c = b.getAttribute('data-c'); o[c] = !!b.checked; App.Storage.set(me.CATS_KEY, o); me._refresh(); if (b.checked) me.cycle(true); } else if (act === 'now') { me.cycle(true); } else if (act === 'toggle') { App.Storage.setRaw('ogc_sync_on', on ? 'false' : 'true'); me._refresh(); m.remove(); me.dialog(); if (!on) me.cycle(); }
                    else if (act === 'out') { me._acctSet(null); localStorage.removeItem(me.META_KEY); me.state = 'off'; me._refresh(); m.remove(); }
                    else if (act === 'del') { if (!confirm('Usunąć konto synchronizacji z serwera? Dane na tym urządzeniu zostaną. Tej operacji nie da się cofnąć.')) return; me.req('/s/del', { aid: a.aid, wt: a.wt }).then(r => { if (r.status !== 200) throw new Error(r.j.error || 'Błąd serwera'); me._acctSet(null); localStorage.removeItem(me.META_KEY); me.state = 'off'; me._refresh(); m.remove(); }).catch(er => { const i = document.getElementById('ogc-sync-info'); if (i) i.textContent = 'Nie udało się usunąć konta: ' + er.message; }); } });
            narrow(document.getElementById('ogc-dash-dlg'));
            return;
        }
        const reg = tab === 'reg', inp = 'width:100%;box-sizing:border-box;margin:2px 0 8px;padding:5px 8px;border-radius:6px;border:1px solid #2f6fb5;background:#0a1830;color:#dce9f6;font:13px Arial,sans-serif';
        const m = D._modal('<span class="b x" data-a="x">✕</span><h4>🔄 Synchronizacja między urządzeniami <span style="font-size:12px;color:#8298af">OFF</span></h4>'
            + '<div class="row"><span class="b' + (reg ? '' : ' on') + '" data-a="t-login">Zaloguj</span><span class="b' + (reg ? ' on' : '') + '" data-a="t-reg">Załóż konto</span></div>'
            + '<label style="cursor:default">Nazwa konta<input id="ogc-sy-name" type="text" autocomplete="username" maxlength="24" placeholder="np. kwas" style="' + inp + '"></label>'
            + '<label style="cursor:default">Hasło synchronizacji (min. 10 znaków)<input id="ogc-sy-pass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" style="' + inp + '"></label>'
            + (reg ? '<label style="cursor:default">Powtórz hasło<input id="ogc-sy-pass2" type="password" autocomplete="new-password" style="' + inp + '"></label>' : '')
            + '<div id="ogc-sy-err" style="color:#ff9a9a;min-height:16px;margin-bottom:6px" role="alert"></div><div class="row"><span class="b on" data-a="go">' + (reg ? 'Załóż konto' : 'Zaloguj') + '</span></div>' + this._rodo()
            + '<small>To nie jest hasło do gry — nigdy nie wpisuj tu hasła do OGame. Dane są szyfrowane nim w tej przeglądarce, serwer ich nie czyta. Hasła nie da się odzyskać, więc zapisz je.</small>',
            (act, mm) => { if (act === 't-login' || act === 't-reg') { mm.remove(); me.dialog(act === 't-reg' ? 'reg' : 'login'); } else if (act === 'go') me._submit(mm, reg); });
        m.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); this._submit(m, reg); } });
        narrow(m);
        setTimeout(() => { const n = document.getElementById('ogc-sy-name'); if (n) n.focus(); }, 30);
    },
    _submit: async function(m, reg) {
        const q = id => (m.querySelector('#' + id) || {}).value || '', er = t => { const x = m.querySelector('#ogc-sy-err'); if (x) x.textContent = t; }, go = m.querySelector('[data-a="go"]');
        const name = q('ogc-sy-name').trim().toLowerCase(), pass = q('ogc-sy-pass');
        if (name.length < 3 || name.length > 24) return er('Nazwa musi mieć od 3 do 24 znaków.');
        if (pass.length < 10) return er('Hasło musi mieć co najmniej 10 znaków.');
        if (reg && pass !== q('ogc-sy-pass2')) return er('Hasła nie są takie same.');
        if (this._working) return; this._working = true; if (go) go.textContent = 'Chwileczkę…'; er('');
        try {
            const k = await this.derive(name, pass), a = { name: name, aid: k.aid, wt: k.wt, k: k.k };
            if (reg) { const m0 = this.meta(), d = this.detect(m0), ctx = {}; ctx[this._ctx()] = Object.keys(d.cur).reduce((o, x) => { o[x] = { t: m0.t[x] || Date.now(), v: d.cur[x] }; return o; }, {});
                const sl = await this.seal(a, { v: 1, ctx: ctx }), r = await this.req('/s/new', { aid: a.aid, wt: a.wt, iv: sl.iv, ct: sl.ct });
                if (r.status === 409) throw new Error('Konto o takiej nazwie i haśle już istnieje — zaloguj się.'); if (r.status !== 200) throw new Error(r.j.error || 'Błąd serwera (' + r.status + ')');
                this._saveMeta({ init: true, h: m0.h, t: m0.t, rev: r.j.rev, last: Date.now() }); }
            else { const r = await this.req('/s/get', { aid: a.aid, wt: a.wt }); if (r.status === 403 || r.status === 404) throw new Error('Nazwa albo hasło są błędne.'); if (r.status !== 200) throw new Error(r.j.error || 'Błąd serwera (' + r.status + ')'); await this.open(a, r.j); localStorage.removeItem(this.META_KEY); }
            this._acctSet(a); App.Storage.setRaw('ogc_sync_on', 'true'); m.remove(); this._setState('on'); this.cycle(true);
        } catch (e) { er(String(e && e.message || e)); if (go) go.textContent = reg ? 'Załóż konto' : 'Zaloguj'; }
        finally { this._working = false; }
    },
    tick: function() {
        const a = this.acct(); if (!a || !App.Storage.getBool('ogc_sync_on', true) || document.hidden || this._busy) return;
        if (Date.now() < this._retryAt) return;
        if (Date.now() - (this._last || 0) >= this.EVERY) this.cycle();
    },
    setup: function() {
        const go = () => { if (this.chip()) { this._refresh(); return true; } return false; };
        if (!go()) { let n = 0; const iv = setInterval(() => { if (go() || ++n > 30) clearInterval(iv); }, 500); }
        const m = this.meta(); this._last = m.last || 0;
        setTimeout(() => { if (this.acct() && App.Storage.getBool('ogc_sync_on', true)) this.cycle(); }, 4000);
        setInterval(() => { try { this.tick(); } catch (e) { App.Logger.error('Sync.tick', e); } }, this.TICK);
        setInterval(() => { try { if (this.acct() && !this._busy) { const m = this.meta(), d = this.detect(m); if (d.changed) this._saveMeta(m); } } catch (e) { /* lokalny odczyt zmian */ } }, 10000);   // znacznik czasu blisko chwili edycji, nie dopiero przy synchronizacji (bez sieci)
        document.addEventListener('visibilitychange', () => { if (!document.hidden && this.acct() && App.Storage.getBool('ogc_sync_on', true) && Date.now() - (this._last || 0) >= this.EVERY) this.cycle(); });
    }
};
