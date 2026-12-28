-- Uruchom raz, po pierwszym zalogowaniu Strażnika do aplikacji.
-- W miejsce ADRES wpisz e-mail Strażnika. Nie zapisuj go w repozytorium.
insert into public.kampanie (nazwa, straznik, kod)
select 'Kampania', id, encode(extensions.gen_random_bytes(8), 'hex') from auth.users where email = 'ADRES'
returning id, kod;
