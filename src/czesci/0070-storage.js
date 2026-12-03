// ============================================================
// STORAGE — wrapper localStorage z JSON parse/stringify
// ============================================================
// ============================================================
// LZ — [v54.849] bezstratna kompresja LZW na bajtach UTF-8: kody 9–16 bitów (CLEAR przy pełnym słowniku 65536) upakowane
//   po 15 bitów w znaku UTF-16 (wartość + 32 → zakres 32..32799: bez znaków sterujących i bez surogatów, więc bezpieczne
//   dla localStorage). Używane TYLKO przez App.Storage dla dużych kluczy (ogc_expe_history), z weryfikacją przed zapisem.
//   Szerokość kodu liczona symetrycznie po obu stronach: max(9, bitlen(największy możliwy kod)); dekoder jest o jeden wpis
//   „do tyłu", więc największy możliwy kod to dla niego nextCode, a dla kodera nextCode − 1 (plus przypadek KwKwK).
// ============================================================
App.Lz = {
    compress: function(str) {
        const bytes = new TextEncoder().encode(String(str)), n = bytes.length;
        const out = []; let chunk = [], buf = 0, cnt = 0;
        const bitlen = (x) => 32 - Math.clz32(x);
        const emit = (code, width) => {
            buf = (buf << width) | code; cnt += width;
            while (cnt >= 15) {
                cnt -= 15; chunk.push(((buf >>> cnt) & 0x7FFF) + 32); buf &= (1 << cnt) - 1;
                if (chunk.length >= 8192) { out.push(String.fromCharCode.apply(null, chunk)); chunk = []; }
            }
        };
        let next = 258; const dict = new Map();
        if (n > 0) {
            let w = bytes[0];
            for (let i = 1; i < n; i++) {
                const c = bytes[i], key = (w << 8) | c, hit = dict.get(key);
                if (hit !== undefined) { w = hit; continue; }
                emit(w, Math.max(9, bitlen(next - 1)));
                dict.set(key, next++);
                if (next === 65536) { emit(256, 16); dict.clear(); next = 258; }       // pełny słownik → CLEAR
                w = c;
            }
            emit(w, Math.max(9, bitlen(next - 1)));
        }
        emit(257, Math.max(9, bitlen(next)));                                            // EOF
        if (cnt > 0) chunk.push(((buf << (15 - cnt)) & 0x7FFF) + 32);
        if (chunk.length) out.push(String.fromCharCode.apply(null, chunk));
        return n + '~' + out.join('');                                                   // nagłówek: długość w bajtach
    },
    decompress: function(packed) {
        const sep = packed.indexOf('~'); if (sep < 1) throw new Error('lz: brak naglowka');
        const n = parseInt(packed.slice(0, sep), 10); if (!(n >= 0)) throw new Error('lz: zla dlugosc');
        const str = packed, total = str.length; let i = sep + 1, buf = 0, cnt = 0;
        const bitlen = (x) => 32 - Math.clz32(x);
        const read = (width) => {
            while (cnt < width) { if (i >= total) throw new Error('lz: koniec danych'); buf = (buf << 15) | (str.charCodeAt(i++) - 32); cnt += 15; }
            cnt -= width; const code = (buf >>> cnt) & ((1 << width) - 1); buf &= (1 << cnt) - 1; return code;
        };
        const out = new Uint8Array(n), prefix = new Int32Array(65536), suffix = new Uint8Array(65536), lens = new Uint32Array(65536);
        for (let k = 0; k < 256; k++) lens[k] = 1;
        let next = 258, prev = -1, pos = 0;
        for (;;) {
            const code = read(Math.max(9, bitlen(next)));
            if (code === 257) break;
            if (code === 256) { next = 258; prev = -1; continue; }
            let l, first;
            if (prev === -1) { if (code > 255) throw new Error('lz: zly kod startowy'); out[pos] = code; l = 1; first = code; pos += 1; }
            else if (code < next) {
                l = lens[code]; if (pos + l > n) throw new Error('lz: przepelnienie');
                let p = pos + l - 1, c = code; while (c >= 258) { out[p--] = suffix[c]; c = prefix[c]; } out[p] = c; first = c; pos += l;
            } else if (code === next) {
                const lp = lens[prev]; if (pos + lp + 1 > n) throw new Error('lz: przepelnienie');
                let p = pos + lp - 1, c = prev; while (c >= 258) { out[p--] = suffix[c]; c = prefix[c]; } out[p] = c; out[pos + lp] = c; first = c; l = lp + 1; pos += l;
            } else throw new Error('lz: kod poza slownikiem');
            if (prev !== -1) { prefix[next] = prev; suffix[next] = first; lens[next] = lens[prev] + 1; next++; }
            prev = code;
        }
        if (pos !== n) throw new Error('lz: dlugosc wyniku ' + pos + ' != ' + n);
        return new TextDecoder().decode(out);
    }
};

App.Storage = {
    // [v54.849] PRZEZROCZYSTA KOMPRESJA dużych kluczy (COMPRESS_KEYS). Powód: localStorage to ~5 mln znaków na domenę dzieloną z grą
    //   i dodatkami, a historia ekspedycji (ogc_expe_history) sama zajmowała ~3,6 mln (u użytkownika pamięć sięgnęła 92%).
    //   Format: '~lz1~' + App.Lz (LZW, ok. 9% oryginału). Wartości poniżej COMPRESS_MIN i wszystkie pozostałe klucze zostają zwykłym
    //   JSON-em. Zapis jest WERYFIKOWANY (dekompresja == oryginał) przed użyciem, a stary zwykły JSON dalej się odczytuje.
    LZ_MARK: '~lz1~',
    COMPRESS_KEYS: { 'ogc_expe_history': 1 },
    COMPRESS_MIN: 100000,
    _lzCache: {},
    _unpack: function(val) { return App.Lz.decompress(val.slice(this.LZ_MARK.length)); },
    _pack: function(json) {
        try {
            const p = this.LZ_MARK + App.Lz.compress(json);
            if (p.length >= json.length * 0.9) return null;                               // brak sensownego zysku
            if (App.Lz.decompress(p.slice(this.LZ_MARK.length)) !== json) return null;   // weryfikacja bezstratności
            return p;
        } catch (e) { return null; }
    },
    get: function(key, defaultValue) {
        try {
            let val = localStorage.getItem(key);
            if (val === null) return defaultValue;
            if (val.indexOf(this.LZ_MARK) === 0) {
                const c = this._lzCache[key]; let json;
                if (c && c.raw === val) json = c.json; else { json = this._unpack(val); this._lzCache[key] = { raw: val, json: json }; }
                return JSON.parse(json);
            }
            return JSON.parse(val);
        } catch(e) { return defaultValue; }
    },
    // [55.253] Odczyt TYLKO DO ODCZYTU z pamięcią podręczną: ten sam tekst w localStorage → ten sam, już sparsowany obiekt (bez
    //   JSON.parse przy każdym wywołaniu). Dla odświeżeń co sekundę (lista planet, pulpit, panel planet) — na telefonie parsowanie 20 kB
    //   ~120 razy na sekundę było głównym obciążeniem. Zwracanego obiektu NIE wolno zmieniać (do zapisu użyj get).
    _memo: {},
    getMemo: function(key, defaultValue) {
        try {
            const val = localStorage.getItem(key); if (val === null) return defaultValue;
            const c = this._memo[key]; if (c && c.raw === val) return c.val;
            const v = this.get(key, defaultValue); this._memo[key] = { raw: val, val: v }; return v;
        } catch (e) { return defaultValue; }
    },
    set: function(key, value) {
        if (key === 'ogc_in_production_v1') { try { const D = App.Features && App.Features.Diagnostics; if (D && D._on) D.ipWrite(value); } catch (_) {} }   // [v54.849] detektor: kto i kiedy usuwa pozycje „W budowie"
        let json = JSON.stringify(value);
        if (this.COMPRESS_KEYS[key] && json.length > this.COMPRESS_MIN) {
            const p = this._pack(json);
            if (p !== null) { localStorage.setItem(key, p); this._lzCache[key] = { raw: p, json: json }; return; }
        }
        localStorage.setItem(key, json);
        if (this._lzCache[key]) delete this._lzCache[key];
    },
    // Zwykły JSON (tekst) wartości — także dla kluczy skompresowanych. Używane przez eksport konfiguracji (plik ma być przenośny).
    getPlain: function(key) {
        const v = localStorage.getItem(key);
        if (v !== null && v.indexOf(this.LZ_MARK) === 0) { try { return this._unpack(v); } catch (e) { return v; } }
        return v;
    },
    // Jednorazowe „odchudzenie" już zapisanych, jeszcze nieskompresowanych wartości (zapis jest krótszy od poprzedniego,
    //   więc nie może przekroczyć limitu). Ruszamy tylko poprawny JSON i tylko gdy weryfikacja się powiedzie.
    compactAll: function() {
        const res = [];
        Object.keys(this.COMPRESS_KEYS).forEach(k => {
            try {
                const raw = localStorage.getItem(k);
                if (raw === null || raw.length < this.COMPRESS_MIN || raw.indexOf(this.LZ_MARK) === 0) return;
                JSON.parse(raw);
                const t0 = Date.now(), p = this._pack(raw);
                if (!p) return;
                localStorage.setItem(k, p); this._lzCache[k] = { raw: p, json: raw };
                res.push({ k: k, przed: raw.length, po: p.length, ms: Date.now() - t0 });
            } catch (e) { App.Logger.error('compactAll ' + k, e); }
        });
        return res;
    },
    getBool: function(key, defaultValue = false) { let val = localStorage.getItem(key); if (val === 'true') return true; if (val === 'false') return false; return defaultValue; },
    getRaw: function(key, defaultValue) { return localStorage.getItem(key) || defaultValue; },
    setRaw: function(key, value) { localStorage.setItem(key, value); },

    // ── Wersjonowanie schematu + migracje ──────────────────────────────
    // Rama do bezpiecznych, przyrostowych migracji kluczy między wersjami.
    // Uruchamiana raz na starcie; bez zdefiniowanych migracji tylko ustawia
    // baseline. Dodając migrację: zwiększ SCHEMA_VERSION i dopisz blok if (cur < N).
    SCHEMA_VERSION: 4,
    migrate: function() {
        try {
            let cur = parseInt(localStorage.getItem('ogc_schema_version') || '0', 10) || 0;
            if (cur >= this.SCHEMA_VERSION) return;
            // [v54.851] v2: sprzątanie kluczy po usuniętym kodzie (ścieżka „stary JSON" i nieużywany log paliwa ekspedycji).
            if (cur < 2) { ['ogc_empire_ajax_dead_until', 'ogc_expe_deut_log', 'ogc_deut_by_mission', 'ogc_expe_deut_per'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            // [v54.947] v3: sprzątanie po usuniętym trybie MT (lista planet MT, belka, zbieranie, konto, skróty, panel Floty).
            if (cur < 3) { ['ogc_collect', 'ogc_collect_cfg', 'ogc_keep', 'ogc_keys_on', 'ogc_keys_bar', 'ogc_keys_fill', 'ogc_last_fleet', 'ogc_expe_chain', 'ogc_expe_cfg', 'ogc_server_top', 'ogc_acc_tab', 'ogc_fleetbox_keep_open', 'ogc_planet_style_mt', 'ogc_pl_queues', 'ogc_planet_visits'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            // [v54.985] v4: martwe klucze (zapisywane, nigdy nieczytane): stary tryb panelu i znacznik skanu Wymiany przedmiotów.
            if (cur < 4) { ['ogc_panel_pos', 'ogc_launcher_mode', 'ogc_ie_last_scan'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            localStorage.setItem('ogc_schema_version', String(this.SCHEMA_VERSION));
            App.Logger.info('Storage schema baseline v' + this.SCHEMA_VERSION);
        } catch (e) { App.Logger.error('storage.migrate', e); }
    }
};

