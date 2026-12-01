    // ============================================================
    // [55.025] MOST DO SKRYPTU „Czat MT” (osobny skrypt w repozytorium ogame-mt-czat). MT sam nie łączy się z serwerem czatu.
    //   Gdy czat jest zainstalowany (html[data-mtczat="1"]): przycisk 💬 w Narzędziach (otwiera czat zdarzeniem mtczat:open).
    //   Na prośby czatu (zdarzenie mtczat:req, JSON) odpowiada mtczat:res: najlepszy krok Zwrotu do udostępnienia i dodanie kroku do Celów.
    // ============================================================
    App.ChatMost = {
        reply: function(id, ok, data) { document.dispatchEvent(new CustomEvent('mtczat:res', { detail: JSON.stringify({ id: id, ok: !!ok, data: data == null ? null : data }) })); },
        onReq: function(ev) {
            let q = null; try { q = JSON.parse(ev.detail); } catch (_) { return; } if (!q || !q.id) return;
            try {
                const A = App.Features.Amort, st = A.model(), o = A.opts(), list = A.calc.rank(st, o).filter(y => isFinite(y.days));
                if (q.type === 'goal') { const x = list[0]; this.reply(q.id, !!x, x ? { t: 'goal', key: x.key, name: A.name(x), p: x.p || '', from: x.from, to: x.to || x.from + 1, days: Math.round(x.days) } : null); return; }
                if (q.type === 'addGoal') { const x = list.find(y => y.key === q.key); if (x && A.addGoal) { A.addGoal(x); this.reply(q.id, true, true); } else this.reply(q.id, false, null); return; }
                this.reply(q.id, false, null);
            } catch (e) { this.reply(q.id, false, null); }
        },
        button: function() {
            if (document.documentElement.getAttribute('data-mtczat') !== '1') return false;
            const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb || document.getElementById('ogc-chat-btn-tb')) return !!tb;
            const b = document.createElement('button'); b.id = 'ogc-chat-btn-tb'; b.type = 'button'; b.title = 'Czat MT (osobny skrypt) — szyfrowany czat'; b.textContent = '💬'; b.style.cssText = 'cursor:pointer; position:relative; color:#8fe9f3;';
            b.addEventListener('click', e => { e.stopPropagation(); document.dispatchEvent(new CustomEvent('mtczat:open')); setTimeout(() => { try { App.UI.syncToolbar(); } catch (_) { /* pasek */ } }, 50); });
            const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Czat'; b.appendChild(s);
            const set = document.getElementById('ogc-settings-btn'); tb.insertBefore(b, set || null);
            try { if (App.TbGroups && App.TbGroups.apply) App.TbGroups.apply(); } catch (_) { /* grupy */ }
            return true;
        },
        setup: function() {
            document.documentElement.setAttribute('data-mt-most', '1');
            document.addEventListener('mtczat:req', e => this.onReq(e));
            if (!this.button()) { let n = 0; const iv = setInterval(() => { if (this.button() || ++n > 20) clearInterval(iv); }, 500); }   // czat ładuje się po MT
        }
    };
