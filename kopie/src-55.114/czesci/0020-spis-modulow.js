    // ============================================================
    //   App.Checklist — [v54.661] zadania konfiguracyjne wymagające akcji użytkownika
    //   (BEZ odświeżania imperium — to i tak jest cykliczne, na żądanie).
    //   Każde zadanie: done() = czy gotowe, go() = przeniesienie w odpowiednie miejsce.
    // ============================================================
    App.Checklist = {
        _baseUrl: function() {
            return location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=';
        },
        _empireUrl: function() {
            return location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=standalone&component=empire';
        },
        // Zwraca tylko zadania ISTOTNE w bieżącym kontekście.
        tasks: function() {
            let list = [];
            // 1) Pojemność Dużego Transportera (potrzebna do „Wymagane DT")
            list.push({
                id: 'dt',
                label: 'Pojemność Dużego Transportera',
                hint: 'Wejdź w Stocznię i otwórz „?" przy Dużym Transporterze — wartość uzupełni się sama. Albo wpisz ręcznie (zębatka przy „Wymagane DT" lub tick w ustawieniach).',
                where: 'Stocznia',
                done: function() {
                    return localStorage.getItem('ogc_dt_cap_set') === '1'
                        || App.Storage.getBool('ogc_dt_cap_manual', false) || localStorage.getItem('ogc_dt_cap_manual') === '1';   // [55.023] setRaw zapisuje 'true'/'false'
                },
                go: function() {
                    if (!/component=shipyard/i.test(location.href)) location.href = App.Checklist._baseUrl() + 'shipyard';
                }
            });
            // 2-4) Pasywne dane gry potrzebne do kalkulacji (poziomy z DOM odpowiednich stron)
            let rl = App.Storage.get('ogc_research_levels', {});
            let rlKeys = Object.keys(rl);
            const BUILD_KEYS = ['m_mine','c_mine','d_synth','solar','fusion','m_store','c_store','d_store','robo','nanite','shipyard','lab','terra','silo','lunar_base','phalanx','jump_gate'];
            const RESEARCH_KEYS = ['energy_tech','laser_tech','ion_tech','hyper_tech','plasma_tech','comb_drive','imp_drive','hyper_drive','espionage','computer','armor','weapons','shields','irn','astro','expedition','gravity'];
            list.push({
                id: 'buildings',
                label: 'Poziomy budynków',
                hint: 'Otwórz Podgląd Imperium (zakładka „Budynki" / Imperium) — skrypt odczyta naraz poziomy budynków, badań i form życia ze wszystkich planet (pasywnie, bez żądań). To NIE zakładka „Surowce".',
                where: 'Budynki',
                done: function() { return rlKeys.some(k => BUILD_KEYS.includes(k)); },
                go: function() { if (!/component=empire/i.test(location.href)) location.href = App.Checklist._empireUrl(); }
            });
            list.push({
                id: 'research',
                label: 'Poziomy badań',
                hint: 'Wejdź w Podgląd Imperium — poziomy technologii (napędy, plazma, astrofizyka itd.) odczytane z wiersza „Suma".',
                where: 'Imperium',
                done: function() { return rlKeys.some(k => RESEARCH_KEYS.includes(k)); },
                go: function() { if (!/component=empire/i.test(location.href)) location.href = App.Checklist._empireUrl(); }
            });
            let lf = App.Storage.get('ogc_lf_buildings', null);
            list.push({
                id: 'lifeform',
                label: 'Formy życia (budynki)',
                hint: 'Wejdź w Podgląd Imperium — skrypt odczyta budynki i badania FŻ ze wszystkich planet (bonusy do kalkulacji).',
                where: 'Imperium',
                done: function() { return !!(lf && ((lf.buildings && Object.keys(lf.buildings).length > 0) || lf.activeLF > 0)); },
                go: function() { if (!/component=empire/i.test(location.href)) location.href = App.Checklist._empireUrl(); }
            });
            // 5) Odświeżenie danych Imperium (produkcja/surowce) — wejście na Podgląd Imperium.
            //   Bez tego produkcja bywa zaniżona (stan „NIGDY"), a paczki/ETA zawyżone.
            // [v54.814] FIX: done() sprawdzał WYŁĄCZNIE ogc_last_empire_fetch (znacznik ręcznego ⟳ / AJAX-fetch).
            //   Ten endpoint zwraca HTTP 405 od wersji gry 13.0.0-r12 (martwy poza samą stroną Imperium — patrz
            //   fetchEmpireResources) — więc to zadanie NIGDY by się nie odhaczyło, nawet gdyby user regularnie
            //   odwiedzał Podgląd Imperium i miał świeże, w pełni poprawne dane przez readEmpire() (ogc_empire_prod).
            //   Sprawdzamy teraz NOWSZY z obu znaczników — dokładnie jak w liczniku „od ostatniego odświeżenia".
            list.push({
                id: 'empireFetch',
                label: 'Odśwież dane Imperium (produkcja)',
                hint: 'Wejdź na Podgląd Imperium — skrypt sam odczyta aktualną produkcję i surowce ze wszystkich planet (pasywnie, bez żądań do serwera). Inaczej produkcja bywa zaniżona, a liczba paczek i ETA — zawyżone.',
                where: 'Podgląd Imperium',
                done: function() {
                    return Math.max(
                        App.Storage.get('ogc_last_empire_fetch', 0),
                        (App.Storage.get('ogc_empire_prod', null) || {}).ts || 0
                    ) > 0;
                },
                go: function() { if (!/component=empire/i.test(location.href)) location.href = App.Checklist._empireUrl(); else { App.Features.Passive.readEmpire(); App.UI.renderStats(); App.Checklist.updateButton(); } }
            });
            // 6) [v54.825] Statki stacjonujące — brak jest w Imperium, ale są w Flota → Wysyłka (per-planeta).
            //   Trzeba odwiedzić KAŻDĄ planetę osobno, żeby mieć kompletny obraz (jak przy odczycie surowców).
            list.push({
                id: 'fleetShips',
                label: 'Statki stacjonujące (per-planeta)',
                hint: 'Wejdź w Flota → Wysyłka na każdej planecie/księżycu — skrypt odczyta stacjonujące tam statki (pasywnie, z listy wyboru). Imperium tego nie pokazuje, więc to jedyne źródło dla „Sklep złomu" i sumy floty.',
                where: 'Flota → Wysyłka',
                done: function() { return Object.keys(App.Storage.get('ogc_fleet_by_planet', {})).length > 0; },
                go: function() { if (!/component=fleetdispatch/i.test(location.href)) location.href = App.Checklist._baseUrl() + 'fleetdispatch'; }
            });
            if ('Notification' in window) {
                let ieOn = App.Storage.get('ogc_reminders', []).some(r => r.toLowerCase().includes('import') && r.toLowerCase().includes('export'));
                if (ieOn && App.Storage.getBool('ogc_notif_enabled', true) && Notification.permission === 'default') {
                    list.push({
                        id: 'notif',
                        label: 'Zgoda na powiadomienia systemowe',
                        hint: 'Kliknij, aby zezwolić przeglądarce na powiadomienia o nieodebranej nagrodzie Import/Eksport.',
                        where: 'tutaj',
                        done: function() { return Notification.permission !== 'default'; },
                        go: function() { try { Notification.requestPermission().then(() => App.Checklist.updateButton()); } catch (e) {} }
                    });
                }
            }
            return list;
        },
        pending: function() { return this.tasks().filter(t => !t.done()); },
        // Pokaż/ukryj + miganie przycisku w belce wg liczby braków.
        updateButton: function() {
            let btn = document.getElementById('ogc-checklist-btn');
            if (!btn) return;
            let n = this.pending().length;
            let badge = btn.querySelector('.ogc-cl-badge');
            if (n > 0) {
                btn.style.display = '';
                btn.classList.add('ogc-checklist-alert');
                btn.title = 'Konfiguracja — brakuje pozycji: ' + n;
                if (badge) badge.textContent = n;
            } else {
                btn.classList.remove('ogc-checklist-alert');
                btn.style.display = 'none';
                let pop = App.State.ui.checklistPopup; if (pop) pop.style.display = 'none';
            }
        },
        open: function() {
            let pop = App.State.ui.checklistPopup; if (!pop) return;
            let tasks = this.tasks();
            let html = `<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                <span style="color:#fff; font-weight:700; font-size:12px;">📋 Checklista konfiguracji</span>
                <span id="ogc-checklist-close" style="cursor:pointer; color:#8298af; font-size:14px; line-height:1;">✕</span></div>`;
            if (tasks.length === 0 || tasks.every(t => t.done())) {
                html += `<div style="color:#63e0a1; font-size:11px;">✅ Wszystko ustawione — nic nie wymaga Twojej uwagi.</div>`;
            } else {
                html += `<div style="color:#8298af; font-size:10px; margin-bottom:8px;">Kliknij pozycję, aby przejść we właściwe miejsce.</div>`;
                tasks.forEach(t => {
                    let done = t.done();
                    html += `<div class="ogc-cl-item" data-id="${t.id}" style="border:1px solid ${done ? 'rgba(99,224,161,0.4)' : 'rgba(255,159,90,0.5)'}; background:${done ? 'rgba(99,224,161,0.08)' : 'rgba(255,159,90,0.08)'}; border-radius:4px; padding:7px 9px; margin-bottom:7px; ${done ? '' : 'cursor:pointer;'}">
                        <div style="display:flex; align-items:center; gap:7px;">
                            <span style="font-size:13px;">${done ? '✅' : '⬜'}</span>
                            <span style="font-weight:bold; font-size:11px; color:${done ? '#63e0a1' : '#ff9f5a'};">${t.label}</span>
                            ${done ? '' : `<span style="margin-left:auto; color:#ff9f5a; font-size:10px; font-weight:bold; white-space:nowrap;">➡ ${t.where}</span>`}
                        </div>
                        ${done ? '' : `<div style="color:#cfd6dd; font-size:10px; margin-top:4px; line-height:1.4;">${t.hint}</div>`}
                    </div>`;
                });
            }
            pop.innerHTML = html;
            pop.style.display = 'block';
            pop.style.maxHeight = (window.innerHeight - 24) + 'px';
            pop.style.overflowY = 'auto';
            let pw = pop.offsetWidth || 300, ph = pop.offsetHeight || 200;
            pop.style.left = Math.max(4, Math.round((window.innerWidth - pw) / 2)) + 'px';
            pop.style.top  = Math.max(4, Math.round((window.innerHeight - ph) / 2)) + 'px';
            let close = pop.querySelector('#ogc-checklist-close');
            if (close) close.onclick = () => { pop.style.display = 'none'; };
            pop.querySelectorAll('.ogc-cl-item').forEach(el => {
                let task = tasks.find(t => t.id === el.getAttribute('data-id'));
                if (task && !task.done()) el.onclick = () => { pop.style.display = 'none'; try { task.go(); } catch (e) {} };
            });
        }
    };


