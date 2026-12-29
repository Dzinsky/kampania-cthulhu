-- Usuwa całą kampanię razem z postaciami i notatkami. Nie da się tego cofnąć. Innych aplikacji w tym projekcie nie dotyka.
begin;
drop function public.kampania_dodaj(text, text, text, jsonb, jsonb), public.kampania_zmien(text, jsonb), public.kampania_kasa(text, jsonb), public.kampania_kasa_usun(text, text), public.kampania_karty(text[], text),
  public.kampania_moja(), public.kampania_klucz(uuid, text), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid);
drop schema kampania cascade;
commit;
