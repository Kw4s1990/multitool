// ============================================================
// [55.185] TELEPORTER (brama skokowa): odliczanie do ponownego użycia przy księżycu w panelu planet.
// Dane: ta sama odpowiedź, którą gra pobiera przy otwarciu teleportera (component=jumpgate, GET) — pole timestampCooldown
//   (sekundy do końca odpoczynku; ≤ 0 = gotowy; wartość > 1e9 traktujemy jak czas bezwzględny).
// Odczyt tylko na stronie KSIĘŻYCA z teleporterem: raz po wejściu i 3 s oraz 10 s po kliknięciu w oknie teleportera (po skoku).
// Zapis: ogc_gate_cd = { '[g:s:p]m': czas końca w ms według zegara SERWERA } (synchronizowane między urządzeniami).
// Uwaga: odpoczynek obowiązuje oba księżyce biorące udział w skoku, ale gra podaje go tylko dla księżyca, na którym jesteś.
// ============================================================
App.Gate = {
    KEY: 'ogc_gate_cd', _t: 0, _busy: false,
    all: function() { return App.Storage.get(this.KEY, null) || {}; },
    _srv: function() { return Date.now() + (App.State.serverOffsetMs || 0); },
    left: function(key) { const e = this.all()[key]; return e && e > this._srv() ? e - this._srv() : 0; },
    _fmt: function(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); },
    badge: function(key) { const l = this.left(key); return l ? '<span class="ogc-gt" data-gk="' + String(key).replace(/"/g, '') + '" title="Teleporter: do ponownego użycia">⏳' + this._fmt(l) + '</span>' : ''; },
    body: function() { const g = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '', c = g('ogame-planet-coordinates'); return /^\d+:\d+:\d+$/.test(c) && g('ogame-planet-type') === 'moon' ? '[' + c + ']m' : ''; },
    poll: async function() {
        const key = this.body(); if (!key || this._busy) return; this._busy = true;
        try {
            const r = await fetch(location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ajax&component=jumpgate&ajax=1&asJson=1', { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' } });
            const j = await r.json(); if (!j || !j.hasJumpGate) return;
            const t = Number(j.timestampCooldown), now = this._srv(), o = this.all(), prev = o[key] || 0;
            let end = 0; if (j.jumpgateAvailable === false && Number.isFinite(t)) end = t > 1e9 ? t * 1000 : now + Math.max(0, t) * 1000;
            if (end > now + 1000) { if (Math.abs(end - prev) > 2000) { o[key] = Math.round(end); App.Storage.set(this.KEY, o); } } else if (prev) { delete o[key]; App.Storage.set(this.KEY, o); }
            if (!document.querySelector('.ogc-gt[data-gk="' + key + '"]') && end > now) { try { App.PlanetPanel.render(); } catch (_) { /* brak panelu */ } }
        } catch (e) { /* brak odpowiedzi — bez odliczania */ } finally { this._busy = false; }
    },
    tick: function() {
        document.querySelectorAll('.ogc-gt[data-gk]').forEach(el => { const l = this.left(el.getAttribute('data-gk')); if (l) el.textContent = '⏳' + this._fmt(l); else el.remove(); });
    },
    setup: function() {
        try {
            if (!document.getElementById('ogc-gate-css')) { const st = document.createElement('style'); st.id = 'ogc-gate-css'; st.textContent = '.ogc-gt{position:absolute;left:-6px;right:-6px;bottom:-6px;text-align:center;font:700 9px/1 Arial,sans-serif;color:#f2b84a;background:rgba(6,10,16,.92);border-radius:4px;padding:1px 0;white-space:nowrap;pointer-events:none}'; (document.head || document.documentElement).appendChild(st); }
            if (this._t) return; this._t = setInterval(() => this.tick(), 1000);
            if (this.body()) {
                setTimeout(() => this.poll(), 1500);
                document.addEventListener('click', ev => { const t = ev.target; if (t && t.closest && t.closest('[id*="jumpgate" i],[class*="jumpgate" i],[id*="jumpGate"]')) { setTimeout(() => this.poll(), 3000); setTimeout(() => this.poll(), 10000); } }, true);
            }
        } catch (e) { App.Logger.error('Gate.setup', e); }
    }
};
