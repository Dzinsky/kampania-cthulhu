-- Uruchom raz po 01_schemat.sql. W miejsce słowa w apostrofach wpisz identyfikator konta Strażnika (Authentication > Users, „UID”).
insert into kampania.kampanie (nazwa, straznik, kod)
select 'Kampania', id, replace(gen_random_uuid()::text, '-', '') from auth.users
where id::text = 'KONTO' and not exists (select 1 from kampania.kampanie);
select count(*) as kampanie from kampania.kampanie;
