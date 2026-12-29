# Kampania Zew Cthulhu

- `gracz/`: Kreator badacza. Gracz tworzy postać i kopiuje gotowy tekst dla Strażnika. Listy imion, nazwisk, zawodów i opisów, sklep z budżetem startowym oraz data w grze są w `gracz/dane.js`.
- `straznik/`: karty postaci, pieniądze, postępy i sesje. Dane są w przeglądarce Strażnika, kopia zapasowa w pliku.
- `baza/`: przygotowane tabele i reguły dostępu dla Supabase. Jeszcze niepodłączone.
- `testy/`: `npm install && npx playwright install chromium && npm test`.

Repozytorium może być publiczne, dlatego nie zapisujemy tu tajemnic kampanii, kopii danych, haseł ani adresów e-mail.
Aplikacje to zwykłe pliki HTML i JS, bez kroku budowania.
