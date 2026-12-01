    // ============================================================
    // [v55.000] TRYB DIAGNOSTYCZNY — ⚙ Opcje → „🔧 Tryb diagnostyczny (window.__MT)”, domyślnie wyłączony.
    //   Gdy włączony, stronie gry udostępniany jest obiekt window.__MT (konsola przeglądarki) do sprawdzania liczenia na żywym koncie:
    //     __MT.version          — wersja skryptu
    //     __MT.zwrot(n)         — n najlepszych pozycji rankingu Zwrotu: typ, element, planeta, poziom, koszt, przyrost / h, dni
    //     __MT.model()          — model Zwrotu (planety: baza kopalń, mnożniki, pełzacze; badania FŻ; plazma)
    //     __MT.store(klucz)     — odczyt zapisu MT z localStorage (np. 'ogc_planet_resources')
    //     __MT.imperium()       — dane kafelka Imperium (MSU konta z lotami)
    //   Tylko odczyt: funkcje zwracają kopie danych, nic nie zmieniają w skrypcie ani w grze. Wyłączenie usuwa window.__MT.
    // ============================================================
    App.DevApi = {
        KEY: 'ogc_dev_api',
        on: function() { return App.Storage.getRaw(this.KEY, 'false') === 'true'; },
        _w: function() { return (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window; },
        _copy: function(o) { try { return JSON.parse(JSON.stringify(o)); } catch (_) { return null; } },
        api: function() {
            const me = this;
            return {
                version: (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '',
                zwrot: function(n) { const A = App.Features.Amort; if (!A || !A.model) return []; const st = A.model();
                    return me._copy(A.calc.rank(st, A.opts()).filter(x => isFinite(x.days)).slice(0, n > 0 ? n : 20).map(x => ({ typ: x.type, element: A.name(x), planeta: x.p || 'konto', poziom: x.from + '→' + (x.to || x.from + 1), koszt: x.cost, kosztWartosc: Math.round(x.costV), zaGodzine: Math.round(x.gainH * 100) / 100, dni: Math.round(x.days * 10) / 10 }))); },
                model: function() { const A = App.Features.Amort; return A && A.model ? me._copy(A.model()) : null; },
                store: function(k) { return /^ogc_|^ogame_live_/.test(String(k)) ? me._copy(App.Storage.get(String(k), null)) : null; },
                imperium: function() { if (!App.Dash || !App.Dash.data) return null; App.Dash._c = {}; return me._copy(App.Dash.data().imperium); }
            };
        },
        apply: function() {
            const w = this._w();
            try { if (this.on()) w.__MT = this.api(); else if (w.__MT) delete w.__MT; } catch (e) { App.Logger.error('DevApi.apply', e); }
        },
        setup: function() { this.apply(); }
    };
