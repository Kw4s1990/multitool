// ==UserScript==
// @name         OGame - Czat MT (szyfrowany)
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Szyfrowany end-to-end czat graczy OGame z tym samym kodem czatu. Działa sam albo razem z MultiToolem (udostępnianie celów ze Zwrotu i lotów).
// @author       Wujek Kwas
// @match        https://*.ogame.gameforge.com/game/*
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      workers.dev
// @run-at       document-end
// ==/UserScript==
// Serwer: własny darmowy Cloudflare Worker — tools/czat-worker/README.md w repozytorium MultiToola. Serwer widzi tylko zaszyfrowany tekst.
(function() {
    'use strict';
    // Minimalne zaplecze (zapis, okno) — skrypt nie zależy od MultiToola; z MT rozmawia przez zdarzenia na stronie (mtczat:req / mtczat:res / mtczat:open).
    const App = window.__MtCzat = {};
    App.Storage = {
        get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
        set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* pełna pamięć */ } },
        getRaw: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } },
        setRaw: (k, v) => { try { localStorage.setItem(k, String(v)); } catch (_) { /* pełna pamięć */ } },
        getBool: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : (v === 'true' || v === '1'); } catch (_) { return d; } }
    };
    App.State = { serverUnixOffset: (() => { const m = document.querySelector('meta[name="ogame-timestamp"]'); const ts = m ? parseInt(m.getAttribute('content'), 10) : 0; return ts > 0 ? ts - Date.now() / 1000 : 0; })() };
    App.Logger = { error: (w, e) => { try { console.warn('[Czat MT] ' + w, e); } catch (_) { /* konsola */ } } };
    App.Win = {
        drag: function(el, h) {
            let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
            h.addEventListener('mousedown', e => { if (e.target.closest('.am-x')) return; on = true; sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; e.preventDefault(); });
            document.addEventListener('mousemove', e => { if (!on) return; el.style.left = Math.max(0, Math.min(window.innerWidth - 60, ox + e.clientX - sx)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 30, oy + e.clientY - sy)) + 'px'; });
            document.addEventListener('mouseup', () => { if (!on) return; on = false; App.Storage.set('mtczat_pos', { l: el.style.left, t: el.style.top }); });
        },
        restore: function(el) { const p = App.Storage.get('mtczat_pos', null); if (p && p.l && p.t) { el.style.left = Math.max(0, Math.min(parseInt(p.l, 10) || 0, window.innerWidth - 80)) + 'px'; el.style.top = Math.max(0, Math.min(parseInt(p.t, 10) || 0, window.innerHeight - 40)) + 'px'; return true; } return false; }
    };
    // ============================================================
    // [55.025] CZAT MT — wewnętrzny czat osób z tym samym kodem czatu.
    //   Szyfrowanie end-to-end w przeglądarce (WebCrypto): klucz AES-GCM z kodu (PBKDF2), pokój = SHA-256 kodu — serwer (własny
    //   Cloudflare Worker, tools/czat-worker) widzi tylko zaszyfrowany tekst i nie zna kodu. Połączenie GM_xmlhttpRequest (nie przez stronę gry,
    //   nic nie trafia do Gameforge). Odpytywanie: okno otwarte co 4 s, zamknięte co 20 s, karta w tle co 60 s.
    //   Okno: wiadomości + lista osób z boku (● zielony online, ● czerwony offline + ile temu), prywatne wiadomości (klik w osobę),
    //   udostępnianie: 📍 współrzędne planety, 🚀 flota (z listy zdarzeń), 🎯 cel ze Zwrotu (z „+ do Celów”).
    // ============================================================
    App.Chat = {
        CFG_KEY: 'mtczat_cfg', UID_KEY: 'mtczat_uid', CACHE_KEY: 'mtczat_cache', ONLINE_MS: 60000,
        msgs: [], peers: [], since: 0, to: null, _nickC: {}, _busy: false, _typingAt: 0, el: null,
        cfg: function() { return App.Storage.get(this.CFG_KEY, {}) || {}; },
        setCfg: function(p) { const c = Object.assign(this.cfg(), p); App.Storage.set(this.CFG_KEY, c); return c; },
        uid: function() { let u = App.Storage.getRaw(this.UID_KEY, ''); if (!/^[A-Za-z0-9_-]{8,40}$/.test(u || '')) { const a = new Uint8Array(12); crypto.getRandomValues(a); u = Array.from(a, b => b.toString(16).padStart(2, '0')).join(''); App.Storage.setRaw(this.UID_KEY, u); } return u; },
        ready: function() { const c = this.cfg(); return !!(c.server && c.code && c.nick); },
        _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); },
        // ── szyfrowanie ──
        _b64: function(buf) { let s = ''; new Uint8Array(buf).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); },
        _unb64: function(s) { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; },
        keys: async function() {
            const code = String(this.cfg().code || '').trim(); if (!code) throw new Error('brak kodu czatu');
            if (this._k && this._k.code === code) return this._k;
            const enc = new TextEncoder(), h = await crypto.subtle.digest('SHA-256', enc.encode('mt-czat|' + code));
            const room = Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('');
            const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
            const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode('mt-czat-v1'), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            this._k = { code: code, room: room, key: key }; return this._k;
        },
        enc: async function(obj) { const k = await this.keys(), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k.key, new TextEncoder().encode(JSON.stringify(obj))); return { iv: this._b64(iv), ct: this._b64(ct) }; },
        dec: async function(x) { try { const k = await this.keys(); const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this._unb64(x.iv) }, k.key, this._unb64(x.ct)); return JSON.parse(new TextDecoder().decode(pt)); } catch (_) { return null; } },
        // ── sieć (poza stroną gry) ──
        req: function(path, body) {
            const base = String(this.cfg().server || '').replace(/\/+$/, '');
            return new Promise((res, rej) => {
                if (!/^https:\/\//.test(base)) { rej(new Error('adres serwera musi zaczynać się od https://')); return; }
                try {
                    GM_xmlhttpRequest({ method: 'POST', url: base + path, headers: { 'Content-Type': 'application/json' }, data: JSON.stringify(body), timeout: 15000,
                        onload: r => { let j = null; try { j = JSON.parse(r.responseText); } catch (_) { /* nie JSON */ } if (r.status >= 200 && r.status < 300 && j) res(j); else rej(new Error((j && j.error) || ('HTTP ' + r.status))); },
                        onerror: () => rej(new Error('brak połączenia z serwerem')), ontimeout: () => rej(new Error('serwer nie odpowiada')) });
                } catch (e) { rej(e); }
            });
        },
        _nickEnc: async function() { const c = this.cfg(); if (!this._nickE || this._nickE.n !== c.nick || this._nickE.code !== c.code) this._nickE = { n: c.nick, code: c.code, v: await this.enc({ n: c.nick }) }; return this._nickE.v; },
        poll: async function() {
            if (this._busy || !this.ready()) return; this._busy = true;
            try {
                const k = await this.keys(), nick = await this._nickEnc(), typing = Date.now() - this._typingAt < 6000;
                const r = await this.req('/r/' + k.room + '/poll', { uid: this.uid(), nick: nick, since: this.since, typing: typing });
                this.err = ''; this.srvSkew = (r.now || Date.now()) - Date.now();
                const fresh = [], first = !this._polledOnce;
                for (const m of (r.msgs || [])) { if (this.msgs.some(x => x.id === m.id)) continue; const p = await this.dec(m); if (!p) continue; const it = { id: m.id, ts: m.ts, uid: m.uid, to: m.to || null, p: p }; this.msgs.push(it); if (m.ts > this.since) this.since = m.ts; if (!first && m.uid !== this.uid()) fresh.push(it); }
                this._polledOnce = true; this._newMsgs = fresh;
                this.msgs.sort((a, b) => a.ts - b.ts); if (this.msgs.length > 300) this.msgs = this.msgs.slice(-300);
                const peers = [];
                for (const p of (r.peers || [])) { const key = p.nick && p.nick.ct; let n = this._nickC[key]; if (n === undefined) { const d = await this.dec(p.nick || {}); n = this._nickC[key] = d && d.n ? String(d.n).slice(0, 24) : '?'; } peers.push({ uid: p.uid, nick: n, last: p.last, typing: !!p.typing }); }
                this.peers = peers; this._saveCache();
            } catch (e) { this.err = e.message || String(e); }
            finally { this._busy = false; this.render(); this.badge(); if (this._newMsgs && this._newMsgs.length && !this.isOpen()) this.popup(this._newMsgs[this._newMsgs.length - 1]); this._newMsgs = null; }
        },
        send: async function(payload) {
            if (!this.ready()) return false;
            try {
                const k = await this.keys(), nick = await this._nickEnc(), e = await this.enc(payload);
                const r = await this.req('/r/' + k.room + '/send', { uid: this.uid(), nick: nick, to: this.to, iv: e.iv, ct: e.ct });
                if (r && r.msg && !this.msgs.some(x => x.id === r.msg.id)) { this.msgs.push({ id: r.msg.id, ts: r.msg.ts, uid: this.uid(), to: this.to, p: payload }); if (r.msg.ts > this.since) this.since = r.msg.ts; }
                this.markRead(); this._saveCache(); this.render(); return true;
            } catch (e) { this.err = e.message || String(e); this.render(); return false; }
        },
        _saveCache: function() { try { const k = this._k; if (!k) return; App.Storage.set(this.CACHE_KEY, { room: k.room, since: this.since, msgs: this.msgs.slice(-150) }); } catch (_) { /* pełna pamięć */ } },
        _loadCache: async function() { try { const k = await this.keys(), c = App.Storage.get(this.CACHE_KEY, null); if (c && c.room === k.room) { this.msgs = c.msgs || []; this.since = c.since || 0; } else { this.msgs = []; this.since = 0; } } catch (_) { this.msgs = []; this.since = 0; } },
        // ── nieprzeczytane ──
        unread: function() { const lr = +(this.cfg().lastRead || 0), me = this.uid(); return this.msgs.filter(m => m.uid !== me && m.ts > lr && (!m.to || m.to === me)).length; },
        markRead: function() { const last = this.msgs.length ? this.msgs[this.msgs.length - 1].ts : 0; if (last > +(this.cfg().lastRead || 0)) this.setCfg({ lastRead: last }); },
        // [55.025] Pływający dymek 💬 (włączany w ustawieniach czatu) + dymek z podglądem nowej wiadomości, gdy czat zamknięty
        fab: function() {
            const want = this.cfg().fab !== false && !this.isOpen(); let f = document.getElementById('ogc-chat-fab');
            if (!want) { if (f) f.remove(); return; }
            if (!f) { f = document.createElement('div'); f.id = 'ogc-chat-fab'; f.title = 'Czat MT'; f.textContent = '💬'; f.addEventListener('click', () => this.open()); document.body.appendChild(f); }
            let s = f.querySelector('.ogc-chat-n'); const n = this.unread(); if (!n) { if (s) s.remove(); } else { if (!s) { s = document.createElement('span'); s.className = 'ogc-chat-n'; f.appendChild(s); } s.textContent = n > 99 ? '99+' : String(n); }
        },
        popup: function(m) {
            if (!m || App.Storage.getBool('mtczat_nopop', false)) return; const p = m.p || {}, e = this._e.bind(this);
            const what = p.t === 'coords' ? '📍 ' + (p.c || '') : p.t === 'fleet' ? (p.hostile ? '⚠ wroga flota → ' : '🚀 flota → ') + (p.c || '') : p.t === 'goal' ? '🎯 ' + (p.name || '') + ' ' + (p.from || '') + '→' + (p.to || '') : String(p.text || '');
            let el = document.getElementById('ogc-chat-pop'); if (!el) { el = document.createElement('div'); el.id = 'ogc-chat-pop'; el.addEventListener('click', () => { el.remove(); this.open(); }); document.body.appendChild(el); }
            el.innerHTML = '<b>' + e(this.nickOf(m.uid)) + (m.to ? ' <span style="color:#f2c14e">(prywatnie)</span>' : '') + ':</b> ' + e(what.length > 120 ? what.slice(0, 117) + '…' : what) + '<small>kliknij, aby odpisać</small>';
            clearTimeout(this._popT); this._popT = setTimeout(() => { const x = document.getElementById('ogc-chat-pop'); if (x) x.remove(); }, 8000);
        },
        badge: function() { this.fab(); const b = document.getElementById('ogc-chat-btn-tb'); if (!b) return; let s = b.querySelector('.ogc-chat-n'); const n = this.isOpen() ? 0 : this.unread(); if (!n) { if (s) s.remove(); return; } if (!s) { s = document.createElement('span'); s.className = 'ogc-chat-n'; b.appendChild(s); } s.textContent = n > 99 ? '99+' : String(n); },
        // ── udostępnianie ──
        shareCoords: function() { const m = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || ''; const c = m('ogame-planet-coordinates'); if (!c) return null; return { t: 'coords', c: '[' + c + ']', n: m('ogame-planet-name'), moon: m('ogame-planet-type') === 'moon' }; },
        shareFleet: function() {
            const now = Date.now() / 1000 + (App.State.serverUnixOffset || 0), F = (App.Storage.get('ogame_live_flights_v35', []) || []).filter(f => f && f.arrival > now && !f._dupLeg).sort((a, b) => a.arrival - b.arrival);
            const f = F.find(x => x.themeKey === 'hostile') || F[0]; if (!f) return null;
            return { t: 'fleet', hostile: f.themeKey === 'hostile', mission: f.missionName || '', from: f.origin || '', to: f.dest || '', c: f.coordsOnly || '', arr: f.arrival, ships: f.shipsTotal || 0 };
        },
        // MultiTool (jeśli zainstalowany) odpowiada przez zdarzenia na stronie: cel ze Zwrotu i dodanie do Celów
        hasMT: function() { return document.documentElement.getAttribute('data-mt-most') === '1'; },
        bridge: function(type, extra) {
            return new Promise(res => {
                if (!this.hasMT()) { res(null); return; }
                const id = Math.random().toString(36).slice(2);
                const on = ev => { let d = null; try { d = JSON.parse(ev.detail); } catch (_) { return; } if (!d || d.id !== id) return; document.removeEventListener('mtczat:res', on); clearTimeout(tm); res(d.ok ? d.data : null); };
                const tm = setTimeout(() => { document.removeEventListener('mtczat:res', on); res(null); }, 3000);
                document.addEventListener('mtczat:res', on);
                document.dispatchEvent(new CustomEvent('mtczat:req', { detail: JSON.stringify(Object.assign({ id: id, type: type }, extra || {})) }));
            });
        },
        _gal: function(c) { const m = /\[(\d+):(\d+):(\d+)\]/.exec(c || ''); if (!m) return this._e(c); const base = location.origin + location.pathname.replace(/index\.php.*/, ''); return '<a href="' + this._e(base + 'index.php?page=ingame&component=galaxy&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3]) + '">' + this._e(c) + '</a>'; },
        _hm: function(ts) { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
        _ago: function(ms) { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? 'teraz' : s < 3600 ? Math.round(s / 60) + ' min' : s < 86400 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' d'; },
        nickOf: function(uid) { if (uid === this.uid()) return 'Ty'; const p = this.peers.find(x => x.uid === uid); return p ? p.nick : '?'; },
        _msgHtml: function(m) {
            const me = m.uid === this.uid(), p = m.p || {}, e = this._e.bind(this);
            let body = '';
            if (p.t === 'coords') body = '<div class="ch-card ch-c">📍 ' + this._gal(p.c) + (p.moon ? ' (księżyc)' : '') + (p.n ? ' · ' + e(p.n) : '') + '</div>';
            else if (p.t === 'fleet') body = '<div class="ch-card ' + (p.hostile ? 'ch-h' : 'ch-c') + '">' + (p.hostile ? '⚠ Wroga flota' : '🚀 ' + e(p.mission || 'Flota')) + ' → ' + this._gal(p.c) + ' · przylot ' + e(this._hm((p.arr - (App.State.serverUnixOffset || 0)) * 1000)) + (p.ships ? ' · statków ' + e(p.ships) : '') + '</div>';
            else if (p.t === 'goal') body = '<div class="ch-card ch-g">🎯 ' + e(p.name) + ' ' + e(p.from) + '→' + e(p.to) + (p.p ? ' · ' + this._gal(p.p) : '') + (p.days ? ' · zwrot ' + e(p.days) + ' d' : '') + (this.hasMT() ? ' · <span class="ch-add" data-chgoal="' + e(m.id) + '">+ do Celów</span>' : '') + '</div>';
            else body = '<div class="ch-txt">' + e(p.text || '') + '</div>';
            const priv = m.to ? ' <span class="ch-priv">prywatnie' + (me ? ' do ' + e(this.nickOf(m.to)) : '') + '</span>' : '';
            const kind = p.t === 'coords' ? ' · udostępnił współrzędne' : p.t === 'fleet' ? ' · udostępnił flotę' : p.t === 'goal' ? ' · udostępnił cel' : '';
            return '<div class="ch-m' + (me ? ' me' : '') + '"><div class="ch-meta">' + e(me ? 'Ty' : this.nickOf(m.uid)) + ' · ' + e(this._hm(m.ts)) + kind + priv + '</div>' + body + '</div>';
        },
        // ── okno ──
        css: '#ogc-chat{position:fixed;z-index:100050;display:none;flex-direction:column;width:620px;max-width:96vw;height:480px;max-height:86vh;--bg0:#060c16;--bg1:#0b1524;--bg2:#0f1c2e;--bg3:#13233a;--sep:rgba(96,170,224,0.14);--sep2:rgba(70,210,235,0.34);--t0:#dce9f6;--t1:#8298af;--t2:#5d7188;--acc:#3fd8ea;background:var(--bg1);border:1px solid var(--sep2);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.6);font-family:Arial,sans-serif;overflow:hidden;resize:both}'
            + '#ogc-chat .am-head{display:flex;align-items:center;gap:8px;height:38px;padding:0 10px 0 12px;background:var(--bg2);border-bottom:1px solid rgba(70,210,235,.3);color:var(--t0);font-weight:700;font-size:12px;cursor:move;user-select:none;flex-shrink:0}#ogc-chat .am-head small{color:var(--t2);font-weight:500;font-size:10px}'
            + '#ogc-chat .am-x{cursor:pointer;border:1px solid var(--sep2);background:rgba(255,255,255,.04);color:var(--t1);border-radius:5px;padding:2px 8px;font-size:12px}#ogc-chat .am-x:hover{color:#fff;border-color:var(--acc)}'
            + '#ogc-chat .ch-wrap{display:grid;grid-template-columns:minmax(0,1fr) 150px;flex:1;min-height:0}'
            + '#ogc-chat .ch-main{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--sep)}'
            + '#ogc-chat .ch-list{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:9px;font-size:12px}'
            + '#ogc-chat .ch-m{max-width:88%}#ogc-chat .ch-m.me{align-self:flex-end;text-align:right}#ogc-chat .ch-meta{font-size:10px;color:var(--t2);margin-bottom:2px}'
            + '#ogc-chat .ch-txt{display:inline-block;text-align:left;background:var(--bg3);color:var(--t0);border-radius:6px;padding:5px 9px;white-space:pre-wrap;word-break:break-word}'
            + '#ogc-chat .ch-m.me .ch-txt{background:rgba(91,157,255,.18);color:#cfe1ff}'
            + '#ogc-chat .ch-card{display:inline-block;text-align:left;border-radius:6px;padding:5px 9px;border:1px solid}#ogc-chat .ch-c{border-color:rgba(63,216,234,.4);background:rgba(63,216,234,.08);color:#bff3fa}'
            + '#ogc-chat .ch-h{border-color:rgba(255,107,122,.5);background:rgba(255,107,122,.1);color:#ff9aa5}#ogc-chat .ch-g{border-color:rgba(169,123,255,.5);background:rgba(169,123,255,.1);color:#d6c4ff}'
            + '#ogc-chat .ch-card a{color:inherit;text-decoration:underline}#ogc-chat .ch-add{cursor:pointer;text-decoration:underline}#ogc-chat .ch-priv{color:#f2c14e}'
            + '#ogc-chat .ch-in{display:flex;gap:5px;align-items:center;padding:7px 9px;border-top:1px solid var(--sep)}#ogc-chat .ch-in input{flex:1;min-width:0;background:var(--bg0);color:var(--t0);border:1px solid var(--sep2);border-radius:5px;padding:5px 8px;font-size:12px}'
            + '#ogc-chat .ch-b{cursor:pointer;border:1px solid var(--sep2);background:rgba(255,255,255,.04);color:var(--t1);border-radius:5px;padding:4px 7px;font-size:12px}#ogc-chat .ch-b:hover{color:#fff;border-color:var(--acc)}'
            + '#ogc-chat .ch-side{padding:9px 10px;overflow:auto;background:var(--bg1);font-size:11px}#ogc-chat .ch-side h4{margin:0 0 7px;font-size:10px;color:var(--t1);font-weight:600}'
            + '#ogc-chat .ch-p{display:flex;align-items:center;gap:6px;padding:3px 4px;border-radius:4px;cursor:pointer;color:var(--t0)}#ogc-chat .ch-p:hover,#ogc-chat .ch-p.sel{background:var(--bg3)}#ogc-chat .ch-p.off{color:var(--t1)}'
            + '#ogc-chat .ch-dot{width:9px;height:9px;border-radius:50%;flex:0 0 auto;background:#ff6b7a}#ogc-chat .ch-dot.on{background:#63e0a1}#ogc-chat .ch-p small{margin-left:auto;color:var(--t2);font-size:10px}'
            + '#ogc-chat .ch-to{font-size:10px;color:#f2c14e;padding:4px 10px 0}#ogc-chat .ch-err{font-size:10px;color:#ff6b7a;padding:4px 10px 0}'
            + '#ogc-chat .ch-set{padding:12px;display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--t0)}#ogc-chat .ch-set input{background:var(--bg0);color:var(--t0);border:1px solid var(--sep2);border-radius:5px;padding:5px 8px;font-size:12px}#ogc-chat .ch-set small{color:var(--t2)}'
            + '#ogc-chat .ch-lock{font-size:10px;color:#63e0a1;border:1px solid rgba(99,224,161,.4);border-radius:4px;padding:1px 6px;font-weight:500}'
            + '#ogc-chat-fab{position:fixed;right:16px;bottom:16px;z-index:100040;width:44px;height:44px;border-radius:50%;background:#0f1c2e;border:1px solid rgba(70,210,235,.55);display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.5)}#ogc-chat-fab:hover{border-color:#3fd8ea}'
            + '#ogc-chat-pop{position:fixed;right:16px;bottom:68px;z-index:100041;max-width:270px;background:#0f1c2e;border:1px solid rgba(70,210,235,.55);border-radius:10px;padding:7px 10px;color:#dce9f6;font:12px/1.4 Arial,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.5)}#ogc-chat-pop small{display:block;color:#5d7188;font-size:10px;margin-top:2px}'
            + '.ogc-chat-n{position:absolute;top:-4px;right:-4px;min-width:15px;height:15px;padding:0 3px;border-radius:8px;background:#ff6b7a;color:#fff;font:700 9px/15px Arial,sans-serif;text-align:center}'
            + '@media (max-width:560px){#ogc-chat .ch-wrap{grid-template-columns:minmax(0,1fr) 34px}#ogc-chat .ch-side h4,#ogc-chat .ch-p span:not(.ch-dot),#ogc-chat .ch-p small{display:none}}',
        isOpen: function() { return !!(this.el && this.el.style.display === 'flex'); },
        build: function() {
            if (this.el) return this.el;
            if (!document.getElementById('ogc-chat-css')) { const s = document.createElement('style'); s.id = 'ogc-chat-css'; s.textContent = this.css; document.head.appendChild(s); }
            const el = document.createElement('div'); el.id = 'ogc-chat';
            el.innerHTML = '<div class="am-head"><span>💬 Czat</span><span class="ch-lock" title="Szyfrowanie end-to-end: serwer widzi tylko zaszyfrowany tekst">🔒 szyfrowany</span><small class="ch-code"></small>'
                + '<button type="button" class="am-x ch-gear" title="Ustawienia czatu" style="margin-left:auto">⚙</button><button type="button" class="am-x am-close" title="Zamknij (Esc)" style="margin-left:4px">✕</button></div><div class="ch-body" style="display:flex;flex-direction:column;flex:1;min-height:0"></div>';
            document.body.appendChild(el); this.el = el;
            el.querySelector('.am-close').addEventListener('click', () => this.close());
            el.querySelector('.ch-gear').addEventListener('click', () => { this._set = !this._set; this.render(true); });
            el.addEventListener('click', e => this.onClick(e));
            el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ch-text') { e.preventDefault(); this.sendText(); } });
            el.addEventListener('input', e => { if (e.target.id === 'ch-text') this._typingAt = Date.now(); });
            document.addEventListener('keydown', e => { if (e.key === 'Escape' && this.isOpen()) this.close(); });
            App.Win.drag(el, el.querySelector('.am-head'));
            return el;
        },
        open: function() {
            this.build(); this.el.style.display = 'flex'; this.markRead(); this.render(true); this.badge(); this.schedule(true); const pp = document.getElementById('ogc-chat-pop'); if (pp) pp.remove();
            App.Storage.setRaw('mtczat_open', 'true'); const restored = App.Win.restore(this.el);
            if (!restored) { const w = this.el.offsetWidth || 620, h = this.el.offsetHeight || 480; this.el.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.el.style.top = Math.max(6, Math.round((window.innerHeight - h) / 3)) + 'px'; }
            this.state();
        },
        close: function() { if (this.el) this.el.style.display = 'none'; this.fab(); App.Storage.setRaw('mtczat_open', 'false'); this.state(); this.schedule(); },
        state: function() { const b = document.getElementById('ogc-chat-btn-tb'); if (b) b.classList.toggle('is-on', this.isOpen()); },
        toggle: function() { this.isOpen() ? this.close() : this.open(); },
        render: function(force) {
            if (!this.el || !this.isOpen()) return; const body = this.el.querySelector('.ch-body'), c = this.cfg(), e = this._e.bind(this);
            this.el.querySelector('.ch-code').textContent = c.code ? 'kod: ' + String(c.code).slice(0, 4) + '••••' : '';
            if (this._set || !this.ready()) {
                if (!force && body.querySelector('.ch-set')) return;
                body.innerHTML = '<div class="ch-set"><b>Ustawienia czatu</b>'
                    + '<label>Adres serwera<br><input id="ch-server" type="text" placeholder="https://mt-czat.twoja-nazwa.workers.dev" value="' + e(c.server || '') + '" style="width:100%"></label>'
                    + '<label>Kod czatu (ten sam u wszystkich w pokoju)<br><input id="ch-code" type="text" value="' + e(c.code || '') + '" style="width:70%"> <span class="ch-b" data-chgen="1">losuj</span></label>'
                    + '<label>Twój nick<br><input id="ch-nick" type="text" maxlength="24" value="' + e(c.nick || '') + '"></label>'
                    + '<label><input id="ch-fab" type="checkbox"' + (c.fab !== false ? ' checked' : '') + '> pływający dymek 💬 na ekranie (licznik + podgląd nowych wiadomości)</label>'
                    + '<div><span class="ch-b" data-chsave="1">Zapisz i połącz</span></div>'
                    + '<small>Wiadomości są szyfrowane kodem w Twojej przeglądarce — serwer go nie zna. Kto ma kod, czyta pokój; zmień kod, jeśli wyciekł. Serwer: tools/czat-worker (instrukcja w README).</small>'
                    + (this.err ? '<div class="ch-err">' + e(this.err) + '</div>' : '') + '</div>';
                return;
            }
            const me = this.uid(), now = Date.now() + (this.srvSkew || 0), list = this.msgs.filter(m => !m.to || m.to === me || m.uid === me);
            const peers = this.peers.slice().sort((a, b) => (b.last > now - this.ONLINE_MS) - (a.last > now - this.ONLINE_MS) || b.last - a.last);
            const onN = peers.filter(p => p.last > now - this.ONLINE_MS).length;
            const sideH = '<h4>Podłączeni · ' + onN + ' / ' + peers.length + '</h4>' + peers.map(p => { const on = p.last > now - this.ONLINE_MS;
                return '<div class="ch-p' + (on ? '' : ' off') + (this.to === p.uid ? ' sel' : '') + '" data-chto="' + e(p.uid) + '" title="' + e(p.uid === me ? 'To Ty' : 'Kliknij: wiadomość prywatna do ' + p.nick) + '"><span class="ch-dot' + (on ? ' on' : '') + '"></span><span>' + e(p.nick) + (p.uid === me ? ' (Ty)' : '') + '</span><small>' + (p.typing && p.uid !== me ? 'pisze…' : on ? '' : e(this._ago(now - p.last))) + '</small></div>'; }).join('');
            const listH = list.length ? list.map(m => this._msgHtml(m)).join('') : '<div class="ch-meta">Brak wiadomości — napisz pierwszą.</div>';
            const sig = listH + '|' + sideH + '|' + this.to + '|' + this.err;
            if (!force && sig === this._sig) return; this._sig = sig;
            const L = body.querySelector('.ch-list'), atEnd = !L || L.scrollTop + L.clientHeight >= L.scrollHeight - 30, txt = (body.querySelector('#ch-text') || {}).value || '';
            if (!body.querySelector('.ch-wrap') || force) {
                body.innerHTML = '<div class="ch-wrap"><div class="ch-main"><div class="ch-list"></div><div class="ch-to"></div><div class="ch-err"></div>'
                    + '<div class="ch-in"><span class="ch-b" data-chshare="coords" title="Udostępnij współrzędne tej planety">📍</span><span class="ch-b" data-chshare="fleet" title="Udostępnij flotę (najbliższa wroga, inaczej najbliższa Twoja)">🚀</span><span class="ch-b" data-chshare="goal" title="Udostępnij najlepszy krok Zwrotu">🎯</span>'
                    + '<input id="ch-text" type="text" maxlength="1000" placeholder="Napisz wiadomość…" autocomplete="off"><span class="ch-b" data-chsend="1" title="Wyślij (Enter)">➤</span></div></div><div class="ch-side"></div></div>';
                const inp = body.querySelector('#ch-text'); if (inp) inp.value = txt;
            }
            body.querySelector('.ch-list').innerHTML = listH; body.querySelector('.ch-side').innerHTML = sideH;
            body.querySelector('.ch-to').innerHTML = this.to ? 'Do: <b>' + e(this.nickOf(this.to)) + '</b> (prywatnie) <span class="ch-b" data-chto="">✕ do wszystkich</span>' : '';
            body.querySelector('.ch-err').textContent = this.err ? '⚠ ' + this.err : '';
            const L2 = body.querySelector('.ch-list'); if (atEnd) L2.scrollTop = L2.scrollHeight;
        },
        sendText: function() { const i = this.el && this.el.querySelector('#ch-text'), v = i ? String(i.value || '').trim() : ''; if (!v) return; i.value = ''; this._typingAt = 0; this.send({ t: 'text', text: v.slice(0, 1000) }); },
        onClick: function(e) {
            const t = e.target;
            if (t.closest('[data-chsend]')) { this.sendText(); return; }
            const sh = t.closest('[data-chshare]'); if (sh) { const k = sh.getAttribute('data-chshare'), done = p => { if (p) this.send(p); else { this.err = k === 'fleet' ? 'brak lotów na liście zdarzeń (MultiTool)' : k === 'goal' ? 'cel ze Zwrotu wymaga MultiToola' : 'brak współrzędnych'; this.render(true); } }; if (k === 'goal') this.bridge('goal').then(done); else done(k === 'coords' ? this.shareCoords() : this.shareFleet()); return; }
            const to = t.closest('[data-chto]'); if (to) { const u = to.getAttribute('data-chto'); this.to = u && u !== this.uid() && this.to !== u ? u : null; this.render(true); const i = this.el.querySelector('#ch-text'); if (i) i.focus(); return; }
            const g = t.closest('[data-chgoal]'); if (g) { const m = this.msgs.find(x => String(x.id) === g.getAttribute('data-chgoal')); if (!m || !this.hasMT()) { g.textContent = 'wymaga MultiToola'; return; } this.bridge('addGoal', { key: m.p.key }).then(ok => { g.textContent = ok ? '✔ w Celach' : 'brak tego kroku u Ciebie'; }); return; }
            if (t.closest('[data-chgen]')) { const a = new Uint8Array(9); crypto.getRandomValues(a); const s = Array.from(a, b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join(''); const i = this.el.querySelector('#ch-code'); if (i) i.value = s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8); return; }
            if (t.closest('[data-chsave]')) {
                const v = id => String((this.el.querySelector(id) || {}).value || '').trim(), server = v('#ch-server'), code = v('#ch-code'), nick = v('#ch-nick').slice(0, 24);
                if (!/^https:\/\//.test(server)) { this.err = 'adres serwera musi zaczynać się od https://'; this.render(true); return; }
                if (code.length < 8) { this.err = 'kod czatu: co najmniej 8 znaków (użyj „losuj”)'; this.render(true); return; }
                if (!nick) { this.err = 'wpisz nick'; this.render(true); return; }
                const old = this.cfg(), fab = !!(this.el.querySelector('#ch-fab') || {}).checked; this.setCfg({ server: server, code: code, nick: nick, fab: fab }); if (old.code !== code) { this._k = null; this.msgs = []; this.since = 0; this.peers = []; this.setCfg({ lastRead: 0 }); }
                this.err = ''; this._set = false; this._loadCache().then(() => { this.render(true); this.poll(); });
            }
        },
        // ── odpytywanie ──
        schedule: function(now) {
            clearTimeout(this._t); if (!this.ready()) return;
            const ms = document.hidden ? 60000 : this.isOpen() ? 4000 : 20000;
            this._t = setTimeout(() => { this.poll().then(() => this.schedule()); }, now ? 50 : ms);
        },
        setup: function() {
            try {
                if (!document.getElementById('ogc-chat-css')) { const st = document.createElement('style'); st.id = 'ogc-chat-css'; st.textContent = this.css; document.head.appendChild(st); }
                document.documentElement.setAttribute('data-mtczat', '1');   // MultiTool pokaże 💬 w Narzędziach
                document.addEventListener('mtczat:open', () => this.toggle());
                try { if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('💬 Czat MT', () => this.toggle()); } catch (_) { /* menu menedżera skryptów */ }
                this.fab();
                if (this.ready()) this._loadCache().then(() => { this.badge(); this.schedule(true); });
                document.addEventListener('visibilitychange', () => { if (!document.hidden && this.ready()) this.schedule(true); });
                if (App.Storage.getRaw('mtczat_open', 'false') === 'true') setTimeout(() => this.open(), 400);
            } catch (e) { App.Logger.error('Chat.setup', e); }
        }
    };
    App.Chat.setup();
})();
