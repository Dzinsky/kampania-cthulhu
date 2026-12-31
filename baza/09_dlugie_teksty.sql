-- Teksty bez limitu w codziennym pisaniu. Milion znaków (około 400 stron) to tylko bezpiecznik bazy przed zapchaniem.
-- Uruchom po 08_zabieranie.sql. Luzuje ograniczenia, danych nie zmienia.
begin;
alter table kampania.badacze drop constraint badacze_karta_check, add constraint badacze_karta_check check (jsonb_typeof(karta) = 'object' and length(karta::text) < 1000000);
alter table kampania.szkice drop constraint szkice_dane_check, add constraint szkice_dane_check check (jsonb_typeof(dane) = 'object' and length(dane::text) < 1000000);
alter table kampania.zbiory drop constraint zbiory_dane_check, add constraint zbiory_dane_check check (jsonb_typeof(dane) = 'object' and length(dane::text) < 1000000);
create or replace function public.kampania_notatka(p_zeton text, p_id text, p_o text, p_t text) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if p_o !~ '^[bn]:.{1,60}$' then raise exception 'zły zapis'; end if;
  update kampania.badacze b set karta = b.karta || jsonb_build_object('notO', case when coalesce(btrim(p_t), '') = '' then x.n - p_o else x.n || jsonb_build_object(p_o, p_t) end)
    from (select id, case when jsonb_typeof(karta->'notO') = 'object' then karta->'notO' else '{}' end n from kampania.badacze where kampania = g.kampania) x
    where b.kampania = g.kampania and b.id = p_id and b.gracz = g.id and x.id = b.id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;
commit;
