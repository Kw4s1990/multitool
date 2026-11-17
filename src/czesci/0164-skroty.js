    // ============================================================
    // [v54.894] SKRÓTY KLAWISZOWE (Tryb Pro, etap 5 — własne wykonanie): ← / → poprzednia / następna planeta (ta sama strona gry),
    //   ↑ / ↓ księżyc / planeta, na stronie Floty: A = cała flota, T = „📦 Zabierz wszystko”, L / S = ekspedycja DT / MT (App.ExpeKeys).
    //   Nie działa w polach tekstowych ani w Galaktyce (tam strzałki należą do gry). Włączenie: Opcje → „Skróty klawiszowe”. Zmiana planety = zwykły link gry.
    // ============================================================
    App.Keys = {
        KEY: 'ogc_keys_on',
        on: function() { return App.Storage.getBool(this.KEY, false); },
        // Kolejność pozycji z listy planet gry (działa też, gdy lista jest ukryta przez styl MT): [{ id, moonId }]
        list: function() {
            return Array.prototype.map.call(document.querySelectorAll('#planetList .smallplanet'), sp => {
                const ml = sp.querySelector('a.moonlink'), mm = ml && /cp=(\d+)/.exec(ml.getAttribute('href') || '');
                return { id: (sp.id || '').replace(/\D/g, ''), moonId: mm ? mm[1] : null };
            }).filter(x => x.id);
        },
        // Docelowe cp dla klawisza; null = brak ruchu.
        target: function(key, curId, isMoon) {
            const L = this.list(), i = L.findIndex(x => x.id === String(curId) || x.moonId === String(curId)); if (i < 0 || !L.length) return null;
            if (key === 'ArrowLeft' || key === 'ArrowRight') { const d = key === 'ArrowRight' ? 1 : -1;
                for (let n = 1; n <= L.length; n++) { const t = L[(i + d * n + L.length * n) % L.length]; if (!isMoon) return t.id; if (t.moonId) return t.moonId; }   // na księżycu: następny KSIĘŻYC
                return null; }
            if (key === 'ArrowUp') return L[i].moonId && !isMoon ? L[i].moonId : null;
            if (key === 'ArrowDown') return isMoon ? L[i].id : null;
            return null;
        },
        // A: wszystkie statki z planety wpisane w formularz (jak „zaznacz całą flotę”).
        allShips: function() { const F = App.FleetPlus; document.querySelectorAll('li[data-technology]').forEach(li => { const a = li.querySelector('.amount[data-value]'), i = li.querySelector('input'), n = a ? parseInt(a.getAttribute('data-value'), 10) || 0 : 0; if (i && n > 0 && F) F._set(i, n); }); },
        url: function(cp) { const u = new URL(location.href); u.searchParams.set('cp', cp); ['galaxy', 'system', 'position', 'type', 'mission'].forEach(k => u.searchParams.delete(k)); return u.toString(); },
        setup: function() {
            document.addEventListener('keydown', e => {
                try { if (!this.on() || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
                    const t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
                    const k = String(e.key || '').toLowerCase(), fleet = App.FleetPlus && App.FleetPlus.on();
                    if (fleet && k === 'a') { e.preventDefault(); this.allShips(); return; }   // [v54.899] cała flota
                    if (fleet && k === 't') { const b = document.querySelector('#ogc-fp .ogc-fp-b.def:not(.off)'); if (b) { e.preventDefault(); b.click(); } return; }   // zabierz wszystko
                    if (fleet && (k === 'l' || k === 's') && App.ExpeKeys) { e.preventDefault(); App.ExpeKeys.start(k === 'l' ? '203' : '202'); return; }   // ekspedycja DT / MT
                    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
                    if (/component=galaxy/i.test(location.href)) return;   // [v54.897] w Galaktyce strzałki zmieniają układ / galaktykę (gra) — nie przejmujemy
                    const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content, moon = ((document.querySelector('meta[name="ogame-planet-type"]') || {}).content || '') === 'moon';
                    const cp = this.target(e.key, cur, moon); if (!cp || cp === cur) return; e.preventDefault(); location.href = this.url(cp);
                } catch (err) { App.Logger.error('Keys', err); }
            });
        }
    };
