-- Uruchom raz, gdy w Authentication > Users jest już konto Strażnika, a gracze jeszcze nie weszli.
-- Kampanię dostaje jedyne konto założone z e-mailem. Gdy jest ich zero albo kilka, skrypt niczego nie robi.
insert into public.kampanie (nazwa, straznik, kod)
select 'Kampania', (array_agg(id))[1], replace(gen_random_uuid()::text, '-', '')
from auth.users where email is not null and email <> ''
having count(*) = 1 and not exists (select 1 from public.kampanie);
select count(*) as kampanie from public.kampanie;
