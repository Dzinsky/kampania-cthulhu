-- Usuwa całą kampanię razem z postaciami i notatkami. Nie da się tego cofnąć. Innych aplikacji w tym projekcie nie dotyka.
begin;
drop function public.kampania_zaloz(text, text, text, text), public.kampania_wejdz(text, text, text, text), public.kampania_wyjdz(text), public.kampania_dodaj(text, text, jsonb, jsonb), public.kampania_zmien(text, text, jsonb), public.kampania_kasa(text, text, jsonb), public.kampania_kasa_usun(text, text, text), public.kampania_karty(text, text),
  public.kampania_moja(), public.kampania_pin(uuid, uuid, text), public.kampania_oddaj(uuid, text, uuid), public.kampania_usun_gracza(uuid, uuid), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid);
drop function if exists public.kampania_zbiory(uuid), public.kampania_zbior_zapisz(uuid, text, text, jsonb), public.kampania_zbior_usun(uuid, text, text);
drop function if exists public.kampania_szkic(text, int), public.kampania_szkic_zapisz(text, jsonb, int, boolean), public.kampania_szkice(uuid);
drop function if exists public.kampania_zaznacz(text, text, text, boolean), public.kampania_zaznacz_s(uuid, text, text, boolean);
drop function if exists public.kampania_rzeczy(text, text, text, text), public.kampania_daj(text, text, text, text, int), public.kampania_nadrob(text, text, text, jsonb);
drop function if exists public.kampania_wez(text, text, text, text, int);
drop function if exists public.kampania_obraz_zapisz(text, text, text), public.kampania_obraz(text, text, text), public.kampania_notatka(text, text, text, text), public.kampania_obrazy_s(uuid), public.kampania_obraz_s(uuid, text, text), public.kampania_obraz_zapisz_s(uuid, text, text, text);
drop function if exists public.kampania_kreator(text, text), public.kampania_zatwierdz(text, text, jsonb, int, jsonb, bigint);
drop function if exists public.kampania_arkusz(text), public.kampania_arkusz_s(uuid);
drop schema kampania cascade;
commit;
