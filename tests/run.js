#!/usr/bin/env node
// Uruchamia testy skryptu. Użycie:
//   node tests/run.js              — budowanie, składnia, ESLint, test dymny w przeglądarce (Playwright/Chromium)
//   node tests/run.js --szybko     — bez przeglądarki
//   OGC_SRC=inny.user.js node tests/run.js — testuje wskazany plik zamiast zbudowanego
//   OGC_ESLINT=ścieżka/do/eslint   — gdy ESLint nie jest zainstalowany w repo (npm install)
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..'), SRC = path.resolve(process.env.OGC_SRC || path.join(ROOT, 'OGame_Live_Monitor_PRO.user.js'));
const quick = process.argv.includes('--szybko'), only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
// [nazwa, plik | 'build' | 'lint' | null, argumenty, kryteria (wszystkie muszą pasować), limit czasu w s]
const TESTS = [
    ['zbudowany plik = części src/czesci', 'build', [], [], 30],
    ['składnia', null, ['--check', SRC], [], 30],
    ['analiza statyczna (ESLint: 0 błędów)', 'lint', [], [/^0 błędów/m], 120],
    ['start na 5 stronach gry: panel, bez błędów, pasywny (bez POST do gry)', 'browser/smoke.js', [SRC], [/OK: wszystkie strony bez błędów/], 200],
    ['kwadracik stanu na belce, bez animacji bez końca', 'browser/kwadracik.js', [SRC], [/^OK$/m], 90],
    ['Zwrot: dokładność kosztów, przyrostów i dni zwrotu (wzory gry, zniżka CBM raz)', 'browser/roikoszt.js', [SRC], [/^OK$/m], 60],
    ['Zwrot jak OGame Tracker: pakiet zniżek CBM/Megalit/centrum badań, własny kurs w oknie', 'browser/zwrotogt.js', [SRC], [/^OK$/m], 60],
    ['Imperium dorysowane później: W budowie, produkcja z Imperium', 'browser/imperium.js', [SRC], [/^OK$/m], 60],
    ['Synchronizacja: sync ON/OFF na belce, konto (załóż / zaloguj), scalanie, 15 min, szyfrowanie', 'browser/sync.js', [SRC], [/^OK$/m], 180],
    ['Synchronizacja ekspedycji: tylko bieżący dzień, brakujące i różniące się dopisują się, osobne serwery gry', 'browser/syncekspe.js', [SRC], [/^OK$/m], 180],
    ['Układy okien, Eksport w Narzędziach, kwadracik → Teraz, Strategie + Bonusy FŻ, Handel pamięta zwinięcie', 'browser/uklady.js', [SRC], [/^OK$/m], 90],
    ['Telefon (iPhone, dotyk): zakładki, kafelki, ramka okien, przeciąganie palcem, zwijanie', 'browser/telefon.js', [SRC], [/^OK$/m], 90],
    ['Wspólna ramka okien: 📌 przypnij / ✕ zamknij, nieprzypięte nie wraca', 'browser/ramka.js', [SRC], [/^OK$/m], 90],
    ['Pulpit z kafelkami w zakładce Teraz: skróty, klik, Układ, wroga flota, wyłącznik', 'browser/pulpit.js', [SRC], [/^OK$/m], 60],
    ['Belka w grupach: 4 zakładki, te same przyciski, wyłącznik', 'browser/belka.js', [SRC], [/^OK$/m], 60],
    ['Panel planet MultiTool: tryb zwarty / rozszerzony / gra, znaczki lotów przy księżycu, wrogie, pamięć wyboru', 'browser/panelplanet.js', [SRC], [/^OK$/m], 90],
    ['Panel planet po przeładowaniu: od pierwszej klatki z pamięci, lista z gry ukryta, bez przebudowy', 'browser/panelpre.js', [SRC], [/^OK$/m], 90],
    ['Tagi planet w galaktyce, przypięci gracze, historia Tagi', 'browser/tagi.js', [SRC], [/^OK$/m], 90],
    ['Teleporter: odliczanie do ponownego użycia przy księżycu', 'browser/teleporter.js', [SRC], [/^OK$/m], 90],
    ['Mini-statystyki dnia w lewym menu (jak OGLight)', 'browser/ministat.js', [SRC], [/^OK$/m], 90],
    ['Ramki wyników ekspedycji w wiadomościach', 'browser/ekspeoznacz.js', [SRC], [/^OK$/m], 90],
    ['Panel kosztów i braków w oknie budowy', 'browser/koszty.js', [SRC], [/^OK$/m], 60],
    ['Statystyki: 📌 i karta gracza po najechaniu na nick w rankingu', 'browser/statystyki.js', [SRC], [/^OK$/m], 90],
    ['Zbierz z ⚙, okno skrótów jak OGL, akcje floty i galaktyki, Limity', 'browser/zbierz.js', [SRC], [/^OK$/m], 90],
    ['Skróty klawiszowe: przypisywanie w Opcjach, konflikty, działanie, nawigacja, nie działają w polach tekstowych', 'browser/skroty.js', [SRC], [/^OK$/m], 90],
    ['Tryb Mini: węższy, niższy, mniejsze czcionki, wersja i znaczek widoczne, pamięta wybór', 'browser/mini.js', [SRC], [/^OK$/m], 90],
    ['Belka nagłówka (jeden rząd): wersja i znaczek PC/Telefon widoczne przy 420/440/580 px, Mini i telefon, sync = kropka', 'browser/naglowek.js', [SRC], [/^OK$/m], 90],
    ['W budowie: budynek Centrum kontrolnego (Orion) liczony i znikający po zakończeniu', 'browser/orion.js', [SRC], [/^OK$/m], 60],
    ['Ekspedycje z planet: po 1 / 2 / 3 z planety (kolejka)', 'browser/expo.js', [SRC], [/^OK$/m], 60],
    ['Analiza konta: Rozkład punktów (Konto / Planety / Flota)', 'browser/rozklad.js', [SRC], [/^OK$/m], 60],
    ['Zwrot nie blokuje wątku: kolejka kroków liczona porcjami i rośnie wiersz po wierszu', 'browser/amortblok.js', [SRC], [/^OK$/m], 90],
    ['Odporność na brak OGLight: lista planet bez ogl_* (własne paski), hasOGL() false / true, bez błędów JS', 'browser/oglbrak.js', [SRC], [/^OK$/m], 90],
    ['Magazyny na liście planet OGL / gry: paski, dymek, wyłącznik', 'browser/magazyny.js', [SRC], [/^OK$/m], 60],
    ['Lista zdarzeń w stylu MT: siatka, kolory misji, powroty, 🔔, wyłącznik', 'browser/zdarzenia.js', [SRC], [/^OK$/m], 60],
    ['Eksport konta w Ustawieniach: Discord / BBCode, sekcje, kopiowanie', 'browser/eksport.js', [SRC], [/^OK$/m], 60],
    ['Dowieź: Wyślij braki | Wyślij całość', 'browser/wyslij2.js', [SRC], [/^OK$/m], 90],
    ['Cele w budowie: opłacone, tylko pozostałe poziomy, bez dowozu', 'browser/wbudowie.js', [SRC], [/^OK$/m], 90],
    ['Mapa planet: kółka, filtr galaktyk, loty z samolocikiem, skróty', 'browser/mapa.js', [SRC], [/brak błędów JS/], 60],
    ['Mapa planet › widok galaktyki z API (opcja)', 'browser/galmapa.js', [SRC], [/brak błędów JS/], 90],
  ['Transport: wybór statku (DT/MT/Pionier/Sonda), ładowność z gry', 'browser/transport.js', [SRC], [/^OK$/m], 90],
    ['Cele: surowce w drodze (lista zdarzeń i zaraz po Wyślij), bez ponownego Dowieź', 'browser/wdrodze.js', [SRC], [/^OK$/m], 90],
    ['Cele: klikalne surowce są / cel osiągnięty / wiersze podsumowania', 'browser/celeklik.js', [SRC], [/^OK$/m], 90],
    ['Cele plus: + cel na kafelkach, braki według planet, transport, wypełnienie wysyłki bez wysyłania', 'browser/celeplus.js', [SRC], [/^OK$/m], 120],
    ['Odpinanie sekcji panelu: ⇱ do okna, kliknięcia, powrót po odświeżeniu, ⇲ do panelu', 'browser/odpinanie.js', [SRC], [/^OK$/m], 120],
    ['Przypinanie okien: 📌, przeciąganie, powrót po odświeżeniu, Opcje nie zamykają się', 'browser/przypinanie.js', [SRC], [/^OK$/m], 120],
    ['Okno Zwrotu: rozciąganie, 📌 przypnij, powrót po odświeżeniu', 'browser/amortokno.js', [SRC], [/^OK$/m], 60],
    ['Plan rozbudowy: czasy budowy, surowce i kolejki, daty przy celach', 'browser/plan.js', [SRC], [/^OK$/m], 60],
    ['Anomalie: dziennik misji, łup dla Zwrotu, suma Imperium, limit pełzaczy', 'browser/anomalie.js', [SRC], [/^OK$/m], 60],
    ['Audyt 55.064–55.067: host forum, klucz powrotu ekspedycji, kasowanie planet po 2 odczytach, ikony SVG, pełne nazwy anomalii', 'browser/audyt.js', [SRC], [/^OK$/m], 60],
    ['Ustawienia surowców: zapis odczytu i komunikat (także przy braku miejsca)', 'browser/rstoast.js', [SRC], [/^OK$/m], 60],
    ['Zwrot: 🎯 cel, cele same się odhaczają, znaczki na stronach, „W budowie” usuwa ukończone', 'browser/roicele.js', [SRC], [/^OK$/m], 120],
];
if (process.env.OGC_SRC) TESTS.splice(0, 1);
function run([name, file, args, checks, limit]) {
    return new Promise((resolve) => {
        const t0 = Date.now();
        if (file === 'lint') {
            // ESLint przez Node (bin/eslint.js) — .bin/eslint to skrypt powłoki, którego spawn nie uruchomi na Windows (ENOENT)
            const bin = process.env.OGC_ESLINT || path.join(ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js');
            if (!fs.existsSync(bin)) return resolve({ name, ok: true, skipped: 'brak ESLint (npm install albo OGC_ESLINT=ścieżka)', failed: [], out: '' });
            const q = spawn(process.execPath, [bin, '--no-eslintrc', '-c', path.join(__dirname, 'eslint.json'), '-f', 'json', SRC], { cwd: ROOT }); let js = '';
            q.stdout.on('data', (d) => { js += d; });
            q.on('close', () => { let out; try { const r = JSON.parse(js)[0]; out = `${r.errorCount} błędów, ${r.warningCount} ostrzeżeń\n` + r.messages.map((m) => `${m.line}:${m.column} ${m.message} [${m.ruleId}]`).join('\n'); } catch (e) { out = 'błąd ESLint: ' + js.slice(0, 300); }
                const failed = checks.filter((re) => !re.test(out)); resolve({ name, ok: !failed.length, code: 0, failed, out, s: ((Date.now() - t0) / 1000).toFixed(1) }); });
            return;
        }
        const cmd = file === 'build' ? [path.join(ROOT, 'tools', 'zbuduj.js'), '--sprawdz'] : file ? [path.join(__dirname, file), ...args] : args;
        const p = spawn(process.execPath, cmd, { cwd: ROOT });
        let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
        const timer = setTimeout(() => { out += `\n⏱ przekroczony limit ${limit} s`; p.kill('SIGKILL'); }, limit * 1000);
        p.on('close', (code) => { clearTimeout(timer); const failed = checks.filter((re) => !re.test(out)); resolve({ name, ok: code === 0 && !failed.length, code, failed, out, s: ((Date.now() - t0) / 1000).toFixed(1) }); });
    });
}
(async () => {
    const list = TESTS.filter(([n, f]) => (!quick || !f || f === 'build' || f === 'lint' || f.startsWith('unit/')) && (!only.length || only.some((o) => n.includes(o) || String(f).includes(o))));
    console.log(`Testy: ${list.length} · plik: ${path.relative(ROOT, SRC) || SRC} · wersja ${(/@version\s+(\S+)/.exec(fs.readFileSync(SRC, 'utf8')) || [])[1]}`);
    let bad = 0;
    for (const t of list) {
        const r = await run(t);
        console.log(`${r.skipped ? '–' : r.ok ? '✔' : '✖'} ${r.name} (${r.skipped ? 'pominięto: ' + r.skipped : r.s + ' s'})`);
        if (!r.ok) { bad++; console.log(`   kod wyjścia ${r.code}${r.failed.length ? ' · nie spełnione: ' + r.failed.map(String).join(', ') : ''}`); console.log(r.out.split('\n').slice(-15).map((l) => '   │ ' + l.slice(0, 220)).join('\n')); }
    }
    console.log(bad ? `\n✖ Nie przeszło: ${bad} z ${list.length}` : `\n✔ Wszystko przeszło (${list.length})`);
    process.exit(bad ? 1 : 0);
})();
