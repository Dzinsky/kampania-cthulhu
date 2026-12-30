-- Co gracz może zmieniać tylko w trakcie sesji, na której jest: zaznaczenia do rozwoju, ekwipunek,
-- a gotówkę dopiero wtedy, gdy Strażnik włączy to na tej sesji (zbiór „gotowka”).
-- Uruchom po 01_schemat.sql i 03_zbiory.sql. Skrypt nie zmienia tabel ani danych: podmienia cztery funkcje graczy i dodaje dwie nowe.
begin;
create function kampania.gra(k uuid, b text) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from kampania.sesje s where s.kampania = k and s.trwa and b = any(s.obecni)) $$;
create function kampania.gotowka(k uuid, b text) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from kampania.sesje s join kampania.zbiory z on z.kampania = s.kampania and z.rodzaj = 'gotowka' and z.id = s.id and z.dane->>'wl' = 'true'
  where s.kampania = k and s.trwa and b = any(s.obecni)) $$;
-- Zmienia samo zaznaczenie, więc gracz i Strażnik zaznaczający naraz nie nadpisują sobie listy.
create function kampania.z_zaznaczeniem(um jsonb, nazwa text, t boolean) returns jsonb language sql immutable set search_path = '' as
$$ select coalesce(jsonb_agg(case when s->>'n' = nazwa then s || jsonb_build_object('t', t) else s end order by i), '[]') from jsonb_array_elements(um) with ordinality x(s, i) $$;

-- „gra” i „got” przy karcie to jedyne, czego gracz dowiaduje się o sesji.
create or replace function public.kampania_karty(p_zeton text, p_znak text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); r jsonb; z text;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  select coalesce(jsonb_object_agg(b.id, jsonb_build_object('karta', b.karta, 'gra', kampania.gra(b.kampania, b.id), 'got', kampania.gotowka(b.kampania, b.id), 'kasa',
    (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'c', w.kwota, 'w', w.opis, 'at', w.kiedy, 'start', w.start) order by w.kiedy, w.id), '[]')
     from kampania.kasa w where w.kampania = b.kampania and w.badacz = b.id))), '{}')
  into r from kampania.badacze b where b.gracz = g.id;
  z := md5(r::text);
  return case when z = p_znak then jsonb_build_object('znak', z) else jsonb_build_object('znak', z, 'karty', r) end;
end $$;

-- Poprawki umiejętności od gracza nie ruszają zaznaczeń: te zmienia tylko kampania_zaznacz.
-- Ekwipunek przysłany poza sesją jest pomijany, a telefon zaraz potem wczytuje stan z bazy.
create or replace function public.kampania_zmien(p_zeton text, p_id text, p_zmiany jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if jsonb_typeof(p_zmiany) is distinct from 'object' then raise exception 'zły zapis'; end if;
  if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','ch','hp','hpM','san','luck','mov','db','bld','skills','items','story','zapiski')) then raise exception 'niedozwolone pole'; end if;
  if p_zmiany ? 'items' and not kampania.gra(g.kampania, p_id) then p_zmiany := p_zmiany - 'items'; end if;
  update kampania.badacze b set karta = b.karta || p_zmiany || case when jsonb_typeof(p_zmiany->'skills') = 'array' and jsonb_typeof(b.karta->'skills') = 'array' then jsonb_build_object('skills',
    (select coalesce(jsonb_agg(case when jsonb_typeof(s) = 'object' then s || jsonb_build_object('t', exists (select 1 from jsonb_array_elements(b.karta->'skills') o where o->>'n' = s->>'n' and o->>'t' = 'true')) else s end order by i), '[]')
     from jsonb_array_elements(p_zmiany->'skills') with ordinality x(s, i))) else '{}' end
    where b.id = p_id and b.gracz = g.id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;

-- Pieniądze: poza sesją i bez zgody Strażnika wpisy gracza są pomijane.
create or replace function public.kampania_kasa(p_zeton text, p_id text, p_wpisy jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if not exists (select 1 from kampania.badacze where id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  if kampania.gotowka(g.kampania, p_id) then perform kampania.dopisz(g.kampania, p_id, p_wpisy, false); end if;
end $$;
create or replace function public.kampania_kasa_usun(p_zeton text, p_id text, p_wpis text) returns void
language sql security definer set search_path = '' as $$
  delete from kampania.kasa w using kampania.badacze b, kampania.kto(p_zeton) g
  where b.gracz = g.id and b.id = p_id and w.kampania = b.kampania and w.badacz = b.id and w.id = p_wpis and w.gracza and not w.start and kampania.gotowka(b.kampania, b.id) $$;

-- Zwraca false, gdy sesja już nie trwa albo badacza na niej nie ma.
create function public.kampania_zaznacz(p_zeton text, p_id text, p_um text, p_t boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if p_um in ('Majętność', 'Mity Cthulhu') or not kampania.gra(g.kampania, p_id) then return false; end if;
  update kampania.badacze set karta = karta || jsonb_build_object('skills', kampania.z_zaznaczeniem(karta->'skills', p_um, coalesce(p_t, false)))
    where kampania = g.kampania and id = p_id and gracz = g.id and jsonb_typeof(karta->'skills') = 'array';
  return found;
end $$;
-- To samo dla Strażnika, bez warunku sesji.
create function public.kampania_zaznacz_s(p_kampania uuid, p_id text, p_um text, p_t boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  update kampania.badacze set karta = karta || jsonb_build_object('skills', kampania.z_zaznaczeniem(karta->'skills', p_um, coalesce(p_t, false)))
    where kampania = p_kampania and id = p_id and jsonb_typeof(karta->'skills') = 'array';
end $$;
revoke all on function kampania.gra(uuid, text), kampania.gotowka(uuid, text), kampania.z_zaznaczeniem(jsonb, text, boolean), public.kampania_zaznacz(text, text, text, boolean), public.kampania_zaznacz_s(uuid, text, text, boolean) from public, anon, authenticated;
grant execute on function public.kampania_zaznacz(text, text, text, boolean) to anon, authenticated;
grant execute on function public.kampania_zaznacz_s(uuid, text, text, boolean) to authenticated;
commit;
