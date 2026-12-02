// ============================================================
// [55.148] Publikacja stanu do wtyczki (odznaka na ikonie + panel boczny przeglądarki).
//   Działa TYLKO gdy skrypt uruchomiła wtyczka (window.__MT_EXT__) — w Tampermonkey nic nie robi i niczego nie zapisuje.
//   Migawka = te same dane co kafelki pulpitu (zero zapytań do gry); idzie prywatnym kanałem wtyczki (klucz __mt_snapshot).
// ============================================================
App.Ext = {
    KEYS: ['floty', 'cele', 'zwrot', 'ekspe', 'anom', 'imperium', 'punkty', 'wydarz', 'budowa'],
    _sig: '', _last: 0,
    snapshot: function() {
        const D = App.Dash.data(), now = App.Dash._now(), s = { t: Date.now(), tiles: {}, ver: SCRIPT_VERSION, st: App.Storage.getRaw('ogc_ext_style', 'default') };
        this.KEYS.forEach(k => { const d = D[k]; if (d) s.tiles[k] = { v: String(d.v == null ? '' : d.v).slice(0, 40), s: String(d.s || '').slice(0, 160), w: d.warn || '', in: d.arr ? Math.max(0, Math.round(d.arr - now)) : null }; });
        s.hostile = D.hostile ? { n: D.hostile.n, in: Math.max(0, Math.round(D.hostile.arr - now)), s: String(D.hostile.s || '').slice(0, 80) } : null;
        const SL = App.Dash.slots(); if (SL && SL.e) s.slots = { e: SL.e, f: SL.f || null };
        try { s.planet = String((document.querySelector('meta[name="ogame-planet-name"]') || {}).content || ''); } catch (_) { s.planet = ''; }
        return s;
    },
    publish: function() {
        if (!window.__MT_EXT__ || typeof GM_setValue !== 'function') return;
        const s = this.snapshot(), c = JSON.parse(JSON.stringify(s)); c.t = 0; c.hostile && (c.hostile.in = 0); Object.keys(c.tiles).forEach(k => { c.tiles[k].in = null; });
        const sig = JSON.stringify(c), n = Date.now();
        if (sig === this._sig && n - this._last < 15000) return;   // bez zmian — tylko puls co 15 s
        this._sig = sig; this._last = n; GM_setValue('__mt_snapshot', s);
    },
    setup: function() {
        if (!window.__MT_EXT__) return;
        const run = () => { try { this.publish(); } catch (e) { App.Logger.error('Ext.publish', e); } };
        document.addEventListener('change', ev => { const s = ev.target; if (s && s.id === 'ogc-set-extst') { App.Storage.setRaw('ogc_ext_style', s.value === 'ogi' ? 'ogi' : 'default'); run(); } }, true);   // [55.175] styl popupu i panelu bocznego
        run(); setInterval(run, 3000); document.addEventListener('visibilitychange', run);
    }
};
