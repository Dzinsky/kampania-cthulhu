# Kampania Zew Cthulhu

- `gracz/`: aplikacja gracza. `kreator.js` tworzy postać, `karta.js` to wirtualna karta do gry: stan, rzuty k100, umiejętności, pieniądze, ekwipunek, notatki. Listy imion, nazwisk, zawodów i opisów, sklep z budżetem startowym oraz data w grze są w `gracz/dane.js`.
- `straznik/`: karty postaci, pieniądze, postępy i sesje. `moduly.js` i `moduly.css`: nowa sesja ze składem, walka i scenariusze, sklep, baza (tajne informacje o bohaterach, NPC, potwory, ceny, kalendarz gry). `moduly.js` musi się wczytać przed `wspolne/baza.js`.
- `wspolne/`: połączenie obu aplikacji ze wspólną bazą. Adres bazy i klucz publiczny wpisuje się w `ustawienia.js`. Dopóki są puste, dane zostają w przeglądarce, a postać przekazuje się tekstem. `supabase.js` to niezmieniona biblioteka supabase-js 2.121.0 (licencja MIT obok).
- `sw.js`, `wspolne/*.webmanifest`, `wspolne/instalacja.js`: instalacja obu aplikacji na telefonie. Pliki są zawsze najpierw pobierane z sieci, zapisane służą tylko bez zasięgu.
- Przed wysłaniem zmian uruchom `node testy/wersja.mjs`. Dopisuje do adresów plików skrót ich treści, dzięki czemu przeglądarki od razu biorą nową wersję.
- `baza/`: tabele i reguły dostępu dla Supabase. Mogą stać w projekcie z inną aplikacją: tabele są w schemacie `kampania`, a w `public` są tylko funkcje `kampania_*`. Najpierw `01_schemat.sql` i `03_zbiory.sql` (zbiory widoczne tylko dla Strażnika) i `04_szkice.sql` (niedokończone postacie z Kreatora), `05_karta_w_sesji.sql` (co gracz zmienia tylko w trakcie sesji), `06_przekazywanie.sql` (przekazywanie przedmiotów, przeszukiwanie, zamknięte schowki i zaległości po sesji), `07_znajomosci_i_mapa.sql` (zdjęcia, znajomi i odkryte miejsca), `08_zabieranie.sql` (zabieranie przy przeszukiwaniu), potem konto Strażnika (e-mail i hasło) i `02_kampania.sql`. `99_usun.sql` usuwa kampanię. Gracze nie mają kont w Supabase: wszyscy dostają jeden link, a wchodzą własnym loginem i PIN-em. W bazie jest tylko skrót PIN-u, po pięciu błędnych próbach pod rząd login się blokuje, a nowy PIN ustawia Strażnik w Notesie. Logowanie anonimowe w Supabase nie jest potrzebne.
- `testy/`: `npm install && npx playwright install chromium && npm test`.

Repozytorium jest publiczne, dlatego nie zapisujemy tu tajemnic kampanii, kopii danych, haseł ani adresów e-mail.
Aplikacje to zwykłe pliki HTML i JS, bez kroku budowania.
