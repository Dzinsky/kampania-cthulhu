# Kampania Zew Cthulhu

- `gracz/`: aplikacja gracza. `kreator.js` tworzy postać, `karta.js` to wirtualna karta do gry: stan, rzuty k100, umiejętności, pieniądze, ekwipunek, notatki. Listy imion, nazwisk, zawodów i opisów, sklep z budżetem startowym oraz data w grze są w `gracz/dane.js`.
- `straznik/`: karty postaci, pieniądze, postępy i sesje.
- `wspolne/`: połączenie obu aplikacji ze wspólną bazą. Adres bazy i klucz publiczny wpisuje się w `ustawienia.js`. Dopóki są puste, dane zostają w przeglądarce, a postać przekazuje się tekstem. `supabase.js` to niezmieniona biblioteka supabase-js 2.121.0 (licencja MIT obok).
- `baza/`: tabele i reguły dostępu dla Supabase. Mogą stać w projekcie z inną aplikacją: tabele są w schemacie `kampania`, a w `public` są tylko funkcje `kampania_*`. Najpierw `01_schemat.sql`, potem konto Strażnika (e-mail i hasło) i `02_kampania.sql`. `99_usun.sql` usuwa kampanię. Gracze nie mają kont: wchodzą linkiem, a link do karty otwiera ją na innym telefonie. Logowanie anonimowe w Supabase nie jest potrzebne.
- `testy/`: `npm install && npx playwright install chromium && npm test`.

Repozytorium jest publiczne, dlatego nie zapisujemy tu tajemnic kampanii, kopii danych, haseł ani adresów e-mail.
Aplikacje to zwykłe pliki HTML i JS, bez kroku budowania.
