    // ============================================================
    // CHANGELOG
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v54.899
    </h3>

    <strong style="color: #fff;">v54.899:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⌨️ Skróty na stronie Floty (jak w OGLight):</b> <b>A</b> — cała flota z planety, <b>T</b> — „📦 Zabierz wszystko” (wcześniej A), <b>L</b> — ekspedycja dużymi transporterami, <b>S</b> — ekspedycja małymi. L / S ustawiają cel: Twój układ, pozycja 16, misja Ekspedycja, i wpisują skład liczony jak w Cache Helper (gracz nr 1, klasa, FŻ, przedmioty, minimum progu) + 1 największy statek bojowy, 1 sonda, 1 Pionier. „Dalej” i „Wyślij” klikasz sam.</li>
    </ul>

    <strong style="color: #fff;">v54.898:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Zbiórka surowców na jedną planetę</b> (nad listą planet MT): klik „🎯 Zbiórka: wybierz cel”, potem klik planety albo księżyca = cel (żółta ramka). „📦 zbierz stąd” otwiera Flotę bieżącej planety z celem i misją Transport, wpisuje domyślny transporter (na wszystkie surowce, po limitach z ⚙ Floty) i po „Dalej” ładunek. Ten sam przycisk „🎯 Zbiórka →” jest na pasku na stronie Floty.</li>
        <li style="margin-bottom: 5px;"><b>➡ po kolei:</b> po Twoim „Wyślij” przejście na następną planetę z listy (z pominięciem celu) i wpisanie od nowa. Skrypt niczego nie wysyła sam — każde „Wyślij” klikasz Ty.</li>
    </ul>

    <strong style="color: #fff;">v54.897:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⌨️ Skróty a Galaktyka:</b> w Galaktyce strzałki znów zmieniają układ / galaktykę jak w grze (skróty Multitoola ich tam nie przejmują). Nad listą planet MT ikonka ⌨ — w dymku lista skrótów (gdy są włączone).</li>
    </ul>

    <strong style="color: #fff;">v54.896:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⭐ Tryb Pro</b> (Opcje): jednym kliknięciem włącza / wyłącza wszystkie dodatki naraz — listę planet MT, skróty klawiszowe, tabelę raportów szpiegowskich i Galaktykę plus. Każdy można potem przestawić osobno.</li>
        <li style="margin-bottom: 5px;"><b>⏱ Historia aktywności graczy</b> (Galaktyka plus): przy każdym obejrzeniu układu zapisuje się zegarek aktywności planet i księżyców; przy nazwie gracza „ostatnio aktywny … temu” (czerwony ≤ 15 min, żółty ≤ 1 g), w dymku ostatnie odczyty z godzinami i pozycjami. Tylko odczyt strony.</li>
    </ul>

    <strong style="color: #fff;">v54.895:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🕵️ Tabela raportów szpiegowskich MT</b> (Opcje, domyślnie wyłączone; Wiadomości → Szpieguj): wiek raportu (licznik), aktywność, współrzędne (🌙 księżyc), gracz ze statusem (ph / i / I…), łup, MT / DT na łup (liczby z gry), flota, obrona; sortowanie klikiem w nagłówek, suma łupu. Liczby MT / DT i ⚔ to zwykłe linki gry do Floty — gra sama wpisuje statki, „Wyślij” klikasz sam. Tabela OGLight jest wtedy ukryta.</li>
        <li style="margin-bottom: 5px;"><b>🌌 Galaktyka plus</b> (Opcje, domyślnie wyłączone): 👁 z wiekiem raportu przy planetach / księżycach szpiegowanych w ostatnich 24 g, wartość pól zniszczeń wprost w kolumnie PZ (żółte od 1M), pole zniszczeń pozycji 16 (metal / kryształ / deuter + Pioniery), przyciemnieni nieaktywni, ☆ przypinanie graczy (★ podświetla wszystkie ich planety). Tylko odczyt strony.</li>
    </ul>

    <strong style="color: #fff;">v54.894:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⌨️ Skróty klawiszowe</b> (Opcje → „Skróty klawiszowe”, domyślnie wyłączone): ← / → poprzednia / następna planeta na tej samej stronie gry (na księżycu — następny księżyc), ↑ księżyc tej planety, ↓ z powrotem na planetę, <b>A</b> na stronie Floty = „📦 Zabierz wszystko” domyślnym transporterem. Nie działają w polach tekstowych; zmiana planety to zwykły link gry.</li>
    </ul>

    <strong style="color: #fff;">v54.893:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🚚 Flota plus</b> (strona Flota, nad listą statków): „📦 Zabierz wszystko” — ile MT / DT / Pionierów potrzeba na wszystkie surowce planety (ładowność z danych strony gry); klik wpisuje statki, a po „Dalej” ładunek. Czerwona liczba = ile by trzeba, gdy statków jest za mało.</li>
        <li style="margin-bottom: 5px;"><b>⚙ Limity:</b> ile metalu / kryształu / deuteru i ile MT / DT / Pionierów zostaje na planecie; domyślny transporter (pierwszy na pasku). Skrypt niczego nie wysyła — „Dalej” i „Wyślij” klikasz sam.</li>
    </ul>

    <strong style="color: #fff;">v54.892:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Ciaśniejsza lista planet MT:</b> węższa (226 px), mniejsze odstępy, liczby bliżej nazwy, licznik wizyty w jednej linii z kolejkami — wiersz planety jest niższy, ➤ bliżej listy.</li>
    </ul>

    <strong style="color: #fff;">v54.891:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Wszystkie kolejki przy planecie:</b> 🏗️ budynki, 🌿 budynki FŻ, 🧬 badania FŻ, 🚀 stocznia — w jednej linii z czasem do najbliższego końca (licznik), w dymku każda kolejka z nazwą i czasem. Nad listą 🔬 badanie konta. Dane z ⟳ (kolejki wszystkich planet) i ze skrzynek budowy na Podglądzie.</li>
        <li style="margin-bottom: 5px;"><b>🌙 Surowce na księżycu:</b> suma pod ikoną księżyca, w dymku metal / kryształ / deuter; przy księżycu też jego budowa.</li>
        <li style="margin-bottom: 5px;"><b>Paski magazynów obok liczb</b> (pionowe, przy każdym surowcu) zamiast osobnego wiersza — lista jest niższa.</li>
    </ul>

    <strong style="color: #fff;">v54.890:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🌙 Większa ikona księżyca i większe cyfry</b> na liście planet MT (surowce, współrzędne, nazwy, liczniki wizyt, suma).</li>
    </ul>

    <strong style="color: #fff;">v54.889:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Magazyny działają:</b> pojemność magazynów z dymka surowców gry („Pojemność magazynu”) przy każdym wejściu na planetę / księżyc, a dla pozostałych — z poziomów magazynów odczytanych z Imperium.</li>
        <li style="margin-bottom: 5px;"><b>Bez mignięcia dwóch list:</b> lista MT pojawia się od razu przy starcie skryptu, lista gry / OGLight (i dodatki OGL obok niej) jest od razu ukryta.</li>
        <li style="margin-bottom: 5px;"><b>⟳ odśwież</b> nad listą: pobiera surowce, magazyny i kolejki wszystkich planet — to samo co ⟳ w panelu (eksport konta, kolejki budowy, strona Imperium). Jedno kliknięcie = jedno odświeżenie.</li>
        <li style="margin-bottom: 5px;"><b>➤ Floty:</b> tylko floty wracające (wcześniej każda flota liczyła się dwa razy — tam i z powrotem).</li>
    </ul>

    <strong style="color: #fff;">v54.888:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet w stylu MT</b> (Opcje → „Lista planet w stylu MT”): zamiast listy planet gry (także przerobionej przez OGLight) lista Multitoola — metal / kryształ / deuter każdej planety z paskami zapełnienia magazynów (żółty od 90%, czerwony pełny), budowa w toku, księżyc, floty w locie (➤), na dole suma surowców z produkcją na dobę i MSU.</li>
        <li style="margin-bottom: 5px;">Wyłączone (domyślnie) = styl gry / OGLight bez zmian. Lista gry zostaje w stronie, tylko ukryta — gra i OGLight dalej na niej działają. Klik w planetę lub księżyc to zwykły link gry. Surowce: z Imperium i odwiedzonych planet, doliczana produkcja od odczytu (nie ponad magazyn).</li>
        <li style="margin-bottom: 5px;"><b>⏱ Aktywność:</b> przy każdej planecie i księżycu czas od Twojej ostatniej wizyty (licznik odświeża się sam; zielony do 15 min, żółty do 1 godz.). Zapis przy każdym wejściu na planetę / księżyc.</li>
    </ul>

    <strong style="color: #fff;">v54.887:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Usunięte:</b> mini podsumowanie ekspedycji pod menu gry (z ⚙ i przesuwaniem) oraz „Wypełnij ekspedycję” / skład ekspedycji (v54.883–54.886). Zapisane ustawienia tych funkcji są czyszczone. Moduł 🛰️ Ekspedycje w panelu i lista Celów („+ cel”, braki, 📦 wypełnij wysyłkę) zostają bez zmian.</li>
    </ul>

    <strong style="color: #fff;">v54.886:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🧮 Skład ekspedycji liczony jak w Cache Helper</b> (wzór gry / OGLight): maksymalne znalezisko z progu punktów gracza nr 1 × klasa (Odkrywca ×3 × prędkość ekonomii, inni ×2) × bonus FŻ do ekspedycji × bonus FŻ klasy Odkrywca × aktywne przedmioty. Liczba DT = znalezisko / ładowność DT z gry, ale nie mniej niż minimum progu.</li>
        <li style="margin-bottom: 5px;"><b>Skąd dane — bez nowych zapytań do gry:</b> gracz nr 1 z migawki punktów (okno Statystyk), klasa z ikonki klasy, bonusy z Formy życia → Bonusy, przedmioty z paska na Podglądzie. W ⚙ można wpisać punkty gracza nr 1 ręcznie, a wartość ekspedycji jako liczbę albo procent (np. 80%).</li>
        <li style="margin-bottom: 5px;"><b>Pionier:</b> jeśli jest na planecie, leci 1 szt. (podwaja znalezisko); opcja „Bez Pioniera na planecie: połowa DT”. ⚙ pokazuje, z czego wyszedł wynik.</li>
    </ul>

    <strong style="color: #fff;">v54.885:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Wysyłanie ekspedycji</b> (jak w OGLight): na stronie Flota w mini podsumowaniu przycisk „🛰️ Wypełnij ekspedycję” — skrypt liczy duże transportery z wartości ekspedycji (ładowność z Opcji), dokłada 1 największy dozwolony statek i 1 sondę, ustawia cel: Twoja galaktyka, układ ± losowo, pozycja 16, misja Ekspedycja. „Dalej” i „Wyślij” klikasz <b>sam</b> — skrypt niczego nie wysyła.</li>
        <li style="margin-bottom: 5px;"><b>➡️ Następna planeta / księżyc:</b> po Twoim „Wyślij” (opcja) — przejście na następną pozycję z listy planet z gotowym wypełnieniem.</li>
        <li style="margin-bottom: 5px;"><b>⚙ Ustawienia ekspedycji w okienku:</b> zębatka w nagłówku mini podsumowania — wartość znalezionych statków (%), pomijanie strat i paliwa, wartość ekspedycji (puste = auto: największe znalezisko z 30 dni), losowy układ ±N, następna planeta, dozwolone największe statki. Usunięte z Opcji.</li>
        <li style="margin-bottom: 5px;"><b>📌 Mini podsumowanie przykleja się do strony:</b> po przesunięciu przewija się razem z grą (nie wisi nad innymi rzeczami); położenie pamiętane.</li>
    </ul>

    <strong style="color: #fff;">v54.884:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Mini podsumowanie — przesuwanie:</b> przeciągnij za nagłówek (myszą lub palcem) w dowolne miejsce — zostaje tam także po odświeżeniu; dwuklik nagłówka odstawia je pod menu gry.</li>
        <li style="margin-bottom: 5px;"><b>🛰️ Straty i paliwo:</b> statki stracone na ekspedycjach (czarne dziury, walki — z raportów gry) i paliwo zużyte na ekspedycje (odczytane z formularza wysyłki przy kliknięciu „Wyślij” na pozycję 16) są odejmowane od MSU dnia i widoczne w podsumowaniu (💥, ⛽).</li>
        <li style="margin-bottom: 5px;"><b>⚙️ Opcje → Ekspedycje</b> (jak w OGLight): wartość znalezionych statków w % (domyślnie stawka złomu), pomijanie strat i pomijanie paliwa.</li>
    </ul>

    <strong style="color: #fff;">v54.883:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Mini podsumowanie ekspedycji</b> w lewej kolumnie gry pod menu (jak w OGLight): metal, kryształ, deuter, antymateria, wartość znalezionych statków i MSU z danego dnia; ◀ ▶ zmienia dzień, klik w liczby otwiera moduł Ekspedycje. Ukryjesz je w Opcjach.</li>
    </ul>

    <strong style="color: #fff;">v54.882:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 „+ cel” na kafelkach gry</b> (Surowce, Stacja, Badania, Budynki i Badania FŻ, Stocznia, Obrona): wybierasz, do którego poziomu (1–4 naraz) albo ile sztuk dobudować — koszt i cel trafiają do Celów z przypisaną planetą; kafelek pokazuje „✔ cel”. Kilka poziomów to jeden cel (np. 28→31), który sam się odhacza.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele według planet:</b> nad listą Celów — ile brakuje surowców na każdej planecie do jej celów (i „Konto” dla badań).</li>
        <li style="margin-bottom: 5px;"><b>🚚 Podpowiedź transportu:</b> skąd dowieźć brakujące surowce (planeta z nadmiarem) i ile dużych transporterów; „📦 wypełnij wysyłkę” otwiera Flotę na planecie-dawcy z celem, misją Transport, statkami i ładunkiem. <b>Wysyłasz sam</b> — skrypt niczego nie klika (jak w OGLight).</li>
    </ul>

    <strong style="color: #fff;">v54.881:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪟 Okna bez pinezki — jak odpięte sekcje:</b> Zwrot, Anomalie, Ekspedycje, Strategie FŻ, Kolonie, Księżyc, Opcje, Analiza konta, Flota jako złom i Dane zawsze pamiętają położenie (i rozmiar, gdzie da się rozciągać). Okno otwarte zostaje otwarte także po odświeżeniu strony — w tym samym miejscu — dopóki go nie zamkniesz (przycisk na belce, ✕ albo Esc).</li>
    </ul>

    <strong style="color: #fff;">v54.880:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⇱ Odpinanie sekcji panelu</b> — Imperium surowce, Cele, Formy życia, Floty oraz Wydarzenia i newsy mają w nagłówku ⇱: sekcja przenosi się do osobnego okna, które przeciągasz w dowolne miejsce i rozciągasz uchwytem w rogu. Okno działa i odświeża się jak w panelu, zostaje na stałe (także po odświeżeniu strony, w tym samym miejscu i rozmiarze), a ⇲ w oknie przypina sekcję z powrotem do panelu.</li>
    </ul>

    <strong style="color: #fff;">v54.879:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📌 Przypinanie okien</b> — Kolonie, Księżyc, Opcje, Analiza konta, Flota jako złom i Dane mają 📌 w nagłówku: okno przeciągasz w dowolne miejsce, a przypięte zostaje tam na stałe — po odświeżeniu strony wraca otwarte w tym samym miejscu (jeśli było otwarte) i nie zamyka się po kliknięciu obok. Ekspedycje, Strategie FŻ, Zwrot i Anomalie mają własne 📌 jak dotąd.</li>
    </ul>

    <strong style="color: #fff;">v54.878:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki Zwrotu na kafelkach</b> (miejsce w rankingu na tej planecie) są teraz w prawym górnym rogu — w lewym zasłaniały przycisk ulepszenia.</li>
        <li style="margin-bottom: 5px;"><b>🟨 Ramka podświetlenia</b> po przejściu ze Zwrotu / Celów do kafelka obejmuje cały kafelek — wcześniej dolna część obrazka była poza ramką.</li>
    </ul>

    <strong style="color: #fff;">v54.877:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan — surowce w locie:</b> ładunek własnych flot (ekspedycje, transporty) trafia do puli w chwili przylotu — wcześniej Plan liczył tylko surowce leżące na planetach i księżycach, więc przy dużym ładunku w locie kroki niepotrzebnie czekały na surowce.</li>
        <li style="margin-bottom: 5px;"><b>📅 Plan — za drogie kroki pomijane:</b> gdy najlepszy krok z rankingu (np. Astrofizyka z nową planetą) nie mieści się w wybranym zakresie, Plan bierze kolejny zamiast kończyć się na kilku krokach; pominięte są wypisane pod listą.</li>
    </ul>

    <strong style="color: #fff;">v54.876:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot → Klasa — poprawka ekspedycji:</b> porównanie klas zostawiało ekspedycje bez zmian. Teraz przy zmianie na Odkrywcę znaleziska surowców rosną ×1,5 × prędkość ekonomii i dochodzą 2 sloty ekspedycji, a przy zmianie z Odkrywcy — odwrotnie (wcześniej Odkrywca wychodził za słabo, a Zbieracz zamiast Odkrywcy za dobrze). Domyślna liczba slotów u Odkrywcy obejmuje jego +2.</li>
    </ul>

    <strong style="color: #fff;">v54.875:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Okno Zwrotu (i 🌀 Anomalii) — rozciąganie i przypinanie:</b> uchwyt w prawym dolnym rogu zmienia rozmiar okna (myszą i palcem), rozmiar jest pamiętany. Przycisk 📌 w nagłówku przypina okno: zostaje w tym miejscu i rozmiarze i samo wraca po odświeżeniu strony.</li>
    </ul>

    <strong style="color: #fff;">v54.874:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⏱️ Plan — poprawne czasy:</b> odczyt z OGLight kasował zapisane poziomy fabryki robotów, nanitów i laboratorium (stąd np. Magma 21,9 h zamiast minut) — naprawione. Do tego Plan uczy się czasów z gry: gdy otworzysz w grze szczegóły budynku lub badania, odczytuje pokazany czas budowy (ze skróceniami z Form Życia, klasy, technokraty) i dopasowuje czasy na tej planecie. Czas bez takiej poprawki ma gwiazdkę *.</li>
        <li style="margin-bottom: 5px;"><b>📅 Plan — widok dnia:</b> wybierasz dzień (Dziś, wt, śr…), oś czasu pokazuje godziny 00–24 tego dnia (Dziś — najbliższe 24 h od bieżącej godziny, minione godziny znikają, odświeżane co 2 min), a lista — kroki, które się wtedy zaczynają. Nic już nie ucieka w bok.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Przycisk celu</b> zawsze obok nazwy kroku (długa nazwa skracana „…”, pełna w dymku).</li>
    </ul>

    <strong style="color: #fff;">v54.873:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan — tabela mieści się w oknie:</b> stałe kolumny liczb, długie nazwy kroków się zawijają, bez przewijania w bok.</li>
        <li style="margin-bottom: 5px;"><b>🏷️ Nazwy z gry — poprawka:</b> przy badaniach FŻ zamiast nazwy zapisywał się napis przycisku („Dodaj … do kolejki budowania”). Teraz czytana jest sama nazwa, a już zapisane nazwy i cele są poprawiane automatycznie.</li>
    </ul>

    <strong style="color: #fff;">v54.872:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan rozbudowy</b> — nowa zakładka „Plan” w 📈 Zwrot: kolejne kroki rozpisane w czasie. Dla każdego kroku: kiedy konto uzbiera surowce, kiedy zwolni się kolejka (to, co już się buduje, też się liczy), kiedy budowa się skończy. Oś czasu z paskiem dla każdej planety i badań, lista kroków po dniach, zakres 3–30 dni.</li>
        <li style="margin-bottom: 5px;"><b>📅 Daty przy celach:</b> cel dodany ze Zwrotu pokazuje w panelu „surowce ok. wt 06:10 · koniec czw 09:30” (z ostatniego Planu).</li>
        <li style="margin-bottom: 5px;"><b>⏱️ Czasy budowy wzorami gry:</b> budynki (roboty, nanity, niskie poziomy), badania (sieć laboratoriów), Formy Życia (dane czasu dla wszystkich 120 budynków i badań FŻ).</li>
        <li style="margin-bottom: 5px;"><b>📈 Koszty:</b> Enklawa Medytacji i Kondensator Antymaterii mnożnik ×1,20, Klonoratorium 5000 deuteru (potwierdzone drugim, niezależnym źródłem danych gry). Zakładki okna Zwrotu mieszczą się w jednym rzędzie.</li>
    </ul>

    <strong style="color: #fff;">v54.871:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>💰 Poprawka „MSU konta” ~2× za dużo:</b> suma Imperium liczyła także planety, których już nie masz (porzucone, przeniesione) — zostawały w pamięci na zawsze. Teraz liczą się tylko planety z aktualnej listy i ich księżyce; po odświeżeniu Imperium stare wpisy są usuwane. Dymek nad sumą pokazuje, ile planet i księżyców weszło do sumy.</li>
        <li style="margin-bottom: 5px;"><b>🌀 Dziennik misji anomalii:</b> nagrody ukończonych misji (metal, kryształ, deuter, lit, statki, artefakty, doświadczenie) i koszt odbioru w licie zapisują się same, gdy oglądasz misje w grze. Średni łup na dobę (7 / 30 dni / całość) trafia automatycznie do Zwrotu budynków anomalii — ręczne wartości nadal można włączyć.</li>
        <li style="margin-bottom: 5px;"><b>🌀 Wszystkie 7 budynków centrum kontroli</b> (doszły: laboratorium elektrolizy litu, centrum analizy anomalii, konwerter katalityczny), poziomy czytane z Podglądu imperium — dla wszystkich planet naraz.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — poprawki obliczeń:</b> premia pełzaczy ma limit 50% (jak w grze); zniżka centrum badań liczy tylko centrum aktywnej rasy planety (cofnięte z v54.870) i ma limit 50%; Megalit tylko na planecie Rock'tal; domyślne % Masowej Produkcji Chipów (0,4) i Wysokowydajnościowego Transformatora (0,3).</li>
    </ul>

    <strong style="color: #fff;">v54.870:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🌀 Nowy moduł Anomalie</b> (przycisk na belce): poziomy skanera anomalii i budynków centrum kontroli na każdej planecie, produkcja litu na dobę, premie do łupu z anomalii i zwrot kolejnych poziomów. Tu ustawiasz wartość litu i średni łup — i czy te budynki mają być w rankingu Zwrotu.</li>
        <li style="margin-bottom: 5px;"><b>🏷️ Nazwy prosto z gry:</b> nazwy budynków, badań, statków i obrony są czytane ze stron gry (w języku serwera) i używane wszędzie — w Zwrocie, Celach, „W budowie”, Handlu.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — poprawione koszty:</b> 48 pozycji Form Życia miało złe koszty bazowe albo mnożnik (m.in. Kuźnia Magmy, Kuźnia Run, Oriktorium, Fabryka Recyklingu i większość badań FŻ). Teraz zgodne z danymi gry.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot w wybranym surowcu:</b> nad rankingiem wybierzesz „zwrot w metalu / krysztale / deuterze” — liczy się przyrost tylko tego surowca.</li>
        <li style="margin-bottom: 5px;"><b>📈 Planety bez Ustawień surowców:</b> zamiast pomijać, Zwrot szacuje ich produkcję ze wzorów gry (poziomy kopalń z Imperium, temperatura, pozycja, prędkość uniwersum) — wiersze oznaczone ≈. Dokładny odczyt nadal po wejściu w Ustawienia surowców.</li>
        <li style="margin-bottom: 5px;"><b>📈 Megalit</b> obniża koszt budynków FŻ Rock'tal (−1% / poziom), gdy gra nie pokazuje już tej zniżki w Bonusach; zniżka centrów badań liczy wszystkie rasy na planecie.</li>
    </ul>

    <strong style="color: #fff;">v54.869:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⏳ Zwrot pamięta, co jest w budowie:</b> kopalnie, budynki i badania FŻ oraz plazma z „W budowie” liczą się jak zrobione — ranking proponuje kolejny poziom (przy wierszu ⏳), a nie ten, który już się buduje.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Osiągnięte cele znikają same:</b> cel jest osiągnięty, gdy poziom już jest albo budowa / badanie właśnie ruszyło (surowce wydane) — usuwa się z listy z krótkim komunikatem. Wyłączysz w Zwrot → Dane → Cele (wtedy zostaje z ✅ i przyciskiem „usuń”).</li>
    </ul>

    <strong style="color: #fff;">v54.868:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Klik w nazwę celu → karta gry:</b> cel dodany z Zwrotu przenosi na swoją planetę i kartę (kopalnie → Surowce, FŻ → Budynki / Badania FŻ, plazma → Badania), a budynek / badanie dostaje złotą ramkę. Cele dodane ręcznie otwierają właściwą kartę (Surowce, Stacja, Badania, Stocznia, Obrona, FŻ) na bieżącej planecie. Działa też na celach z ✅ „osiągnięty”.</li>
    </ul>

    <strong style="color: #fff;">v54.867:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki na stronach gry — co podnieść NA TEJ PLANECIE:</b> na Surowcach (kopalnie), Budynkach FŻ, Badaniach FŻ i Badaniach (plazma) kafelki dostają 🏆 1, 2, 3… (do 5) według zwrotu tylko wśród elementów otwartej planety na tej karcie. W dymku: zwrot w dniach i miejsce w całym koncie. Wcześniej znaczki pokazywały tylko czołówkę całego konta, więc na wielu planetach nie było żadnego.</li>
    </ul>

    <strong style="color: #fff;">v54.866:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — współrzędne jako link:</b> w Rankingu, Kolejnych krokach i Klasie kliknij współrzędne planety — przejdziesz na tę planetę, na kartę z danym elementem (kopalnie → Surowce, budynki FŻ → Budynki FŻ, badania FŻ → Badania FŻ, plazma → Badania), a sam budynek / badanie dostanie złotą ramkę i przewinie się do widoku.</li>
    </ul>

    <strong style="color: #fff;">v54.865:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Zwinięte cele zostają zwinięte</b> po usunięciu lub przeciągnięciu innego celu (wcześniej zwijał się cel, który wskoczył na tę pozycję).</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot:</b> odczyty planet, których już nie ma na liście planet (porzucone / przeniesione), nie wchodzą do rankingu.</li>
    </ul>

    <strong style="color: #fff;">v54.864:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet bez starych współrzędnych:</b> skrypt pamiętał planety porzucone / przeniesione (np. „masz 12 z 22 planet” przy 12 planetach). Teraz pasek planet gry i eksport konta zastępują listę — znikają współrzędne, których już nie masz (razem z ich księżycami). Ostrzeżenie w Zwrocie i linki „W budowie” liczą tylko obecne planety.</li>
    </ul>

    <strong style="color: #fff;">v54.863:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Ustawienia surowców — widoczny wynik odczytu:</b> po wejściu na stronę pojawia się komunikat „✔ zapisano rozkład produkcji [x:y:z] — masz X z Y planet (brakuje: …)” albo „✖ nie zapisano — powód” (np. brak miejsca w pamięci przeglądarki, brak tabeli, zerowa produkcja). Odczyt działa też przy adresie strony w wariancie page=resourceSettings.</li>
    </ul>

    <strong style="color: #fff;">v54.862:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot → Dane:</b> „Wzmacniacze badań FŻ” pokazują tylko budynki, które masz — nie trzeba nic wpisywać przy budynkach innych ras.</li>
        <li style="margin-bottom: 5px;"><b>📈 Ostrzeżenie o brakującym rozkładzie produkcji</b> wymienia planety z linkami prosto do ich Ustawień surowców.</li>
    </ul>

    <strong style="color: #fff;">v54.861:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot: zniżka Centrum Badań Minerałów liczona raz:</b> koszt kopalń dostawał −0,5%/poziom CBM planety ORAZ ten sam % z Bonusów FŻ (podwójnie — kopalnie wychodziły za tanio). Teraz liczy się poziom CBM tej planety (także ze strony Budynków FŻ / Imperium), a % z Bonusów FŻ tylko zapasowo, gdy poziomu nie znamy.</li>
        <li style="margin-bottom: 5px;"><b>⠿ Imperium Surowce — przeciąganie bloków:</b> podsumowanie surowców, „W budowie” i „Dopalacze” ustawisz w dowolnej kolejności, jak grupy lotów we Flotach (myszą za blok albo uchwyt ⠿; na telefonie przytrzymaj i przesuń). Kolejność jest zapamiętana.</li>
        <li style="margin-bottom: 5px;"><b>⚡ Dymek energii</b> mówi wprost, że koszt elektrowni/satelitów nie jest wliczony w zwrot.</li>
    </ul>

    <strong style="color: #fff;">v54.860:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 „cel” w Zwrocie:</b> przy kopalniach, budynkach i badaniach FŻ, wzmacniaczach i plazmie (Ranking i Kolejne kroki) — jeden klik dodaje następny poziom do Celów, z kosztem po redukcjach, jak w rankingu. Drugi raz się nie doda (✔ cel).</li>
        <li style="margin-bottom: 5px;"><b>✅ Cel sam się odhacza:</b> gdy Imperium albo strona budynków/badań pokaże, że poziom już jest — cel dostaje ✅ „osiągnięty”, nie liczy się do sum i ETA; usuwasz go jednym kliknięciem. Działa dla celów z Zwrotu i dla badań dodanych ręcznie.</li>
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki zwrotu na stronach gry:</b> na Surowcach, Badaniach, Budynkach FŻ i Badaniach FŻ kafelki z czołowej 10 rankingu Zwrotu dostają „🏆 1” / „#3” (dymek: ile dni zwrotu). Sam napis, nic nie klika; wyłączysz w Zwrot → Dane.</li>
        <li style="margin-bottom: 5px;"><b>🛠️ „W budowie” usuwa ukończone:</b> ⟳ (kolejka produkcji gry) usuwa teraz także ukończone budynki i badania, gdy kolejka tej planety jest pusta, a pusta skrzynka budowy na Podglądzie czyści bieżącą planetę. Wcześniej pozycje bez czasu zakończenia (np. czekające w kolejce) wisiały do kolejnej wizyty na stronie albo do 7 dni.</li>
    </ul>

    <strong style="color: #fff;">v54.859:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🟥 Kwadracik stanu na belce zamiast migania:</b> gorące wydarzenia, niebezpieczne wiersze, „dziś koniec”, checklista, handel i najlepsza paczka nie migają już bez końca (mniej pracy przeglądarki, zwłaszcza na tablecie). Mały kwadracik przy przyciskach mówi: czerwony — coś pilnego, pomarańczowy — brakuje konfiguracji, zielony — handel gotowy, szary — spokój. Po najechaniu widać, co dokładnie.</li>
    </ul>

    <strong style="color: #fff;">Najważniejsze zmiany od v54.824:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Czytelniejsze Cele:</b> karta „Plan celu” — kliknij Czekać / Handel / Paczki, żeby zobaczyć plan: ile czego zbierzesz, transakcje u kupca krok po kroku albo ile dostaniesz z paczek (np. metalu) i jak go wymienić. Poprawione też „Wymagane DT” dla celów z mnożnikiem.</li>
        <li style="margin-bottom: 5px;"><b>🔔 Naprawione przypomnienie Import/Eksport:</b> skrypt rozpoznaje nowy adres Kupca, a po odebraniu oferty („Wróć jutro”) przypomnienie nie wraca po godzinie. Linki „Przejdź do kupca” wskazują nowy adres.</li>
        <li style="margin-bottom: 5px;"><b>💾 Pamięć przeglądarki:</b> historia ekspedycji jest teraz bezstratnie kompresowana (ok. 10× mniej miejsca, pełna historia zostaje). Wcześniej zajmowała ~70% limitu, który dzielisz z grą i dodatkami; w Ustawieniach widać zajętość pamięci.</li>
        <li style="margin-bottom: 5px;"><b>🧪 Dopalacze z odliczaniem:</b> kafelek pod „W budowie” pokazuje aktywne dopalacze i sloty — najbliżej wygasające na górze, kolor rośnie z pilnością (dane z ostatniego ⟳).</li>
        <li style="margin-bottom: 5px;"><b>🛠️ „W budowie” odświeża się przyciskiem ⟳:</b> kolejki statków i obrony ze WSZYSTKICH planet i księżyców (czas do końca każdej partii, ukończone znikają, nieznana ilość = ×?) oraz czasy do końca budynków, FŻ i badań.</li>
        <li style="margin-bottom: 5px;"><b>🚀 Przycisk ⟳ czyta oficjalny eksport konta:</b> statki ze wszystkich planet i księżyców oraz produkcja z Crawlerami — tylko na Twoje kliknięcie.</li>
        <li style="margin-bottom: 5px;"><b>📅 Eventy z wątku tygodniowego forum:</b> stan „trwa / wkrótce / koniec” liczony na bieżąco, nadchodzące do 3 dni naprzód; teksty z forum są escapowane.</li>
        <li style="margin-bottom: 5px;"><b>🧬 Redukcja kosztów z Form Życia</b> w celach i „W budowie”, bonusy ekspedycyjne w Surowcach, a w dymku Antymaterii przelicznik paczek.</li>
        <li style="margin-bottom: 5px;"><b>🩺 Diagnostyka z nagrywaniem:</b> w Ustawieniach włącz ⏺ Nagrywaj, pograj po zakładkach, potem Zapisz diagnostykę — plik ma strukturę stron, zdarzenia, błędy i (po kliknięciu 🔬) próbki endpointów gry. Wszystko lokalnie.</li>
    </ul>

    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

