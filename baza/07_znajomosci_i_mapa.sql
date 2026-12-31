-- Zdjęcia, Znajomości i Mapa w aplikacji gracza. Uruchom po 06_przekazywanie.sql.
-- Nowa tabela trzyma same zdjęcia. Kto kogo i co zna, zapisuje Notes w zbiorach:
--   npc.zna = {badacz: {d dzień, g gdzie}}, ps, wygG i kat to jedyne pola osoby, które widzi gracz;
--   „pary” (id = dwa id badaczy złączone „_”, mniejsze pierwsze): nie = nie znają się, d, g;
--   „odkryte” (id = klucz miejsca): n, o, r, x, y, zna = {badacz: ...}; opisów Strażnika ze zbioru „mapa” gracz nie dostaje.
begin;
create table kampania.obrazy (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  rodzaj text not null check (rodzaj in ('badacz', 'npc')),
  id text not null check (length(id) between 1 and 60),
  wersja text not null,
  dane text not null check (length(dane) < 400000 and dane ~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$'),
  primary key (kampania, rodzaj, id)
);
alter table kampania.obrazy enable row level security;
revoke all on kampania.obrazy from public, anon, authenticated;

-- Samo imię, bez nazwiska; tytuł przed imieniem się pomija, a „pan Kowalski” nie ma imienia wcale.
create or replace function kampania.imie1(t text) returns text language sql immutable set search_path = '' as
$$ select btrim(case when w[1] ~* '^(dr|doktor|prof|profesor|pan|pani|panna|mr|mrs|miss|ks|ksiądz|ojciec|brat|siostra|sierż|sierżant|kapitan|kpt|porucznik|major|pułkownik|inspektor|detektyw)[.]?$' then case when cardinality(w) > 2 then w[2] else '' end else coalesce(w[1], '') end, '„”"') from (select regexp_split_to_array(btrim(coalesce(t, '')), '\s+') w) q $$;

-- Inni gracze znają badacza z ksywy, bez niej z samego imienia, a bez obu z początku opisu wyglądu. Nigdy z nazwiska ani loginu.
create or replace function kampania.imie(karta jsonb) returns text language sql immutable set search_path = '' as
$$ select coalesce(nullif(btrim(karta#>>'{story,przydomek}'), ''), nullif(kampania.imie1(karta->>'name'), ''), 'Bez ksywy' || coalesce(' (' || nullif(btrim(left(btrim(karta#>>'{story,wyglad}'), 40)), '') || ')', '')) $$;

create function kampania.znajomi(k uuid, b text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(q.w order by q.t, q.kat, q.n, q.id), '[]') from (
    select 'b' t, '' kat, coalesce(nullif(btrim(o.karta#>>'{story,przydomek}'), ''), kampania.imie1(o.karta->>'name')) n, o.id, jsonb_build_object('t', 'b', 'id', o.id, 'n', coalesce(nullif(btrim(o.karta#>>'{story,przydomek}'), ''), kampania.imie1(o.karta->>'name')), 'w', coalesce(o.karta#>>'{story,wyglad}', ''), 'gr', coalesce(btrim(o.karta->>'player'), ''),
      'f', f.wersja, 'd', coalesce(p.dane->>'d', ''), 'g', coalesce(p.dane->>'g', '')) w
    from kampania.badacze o left join kampania.obrazy f on f.kampania = k and f.rodzaj = 'badacz' and f.id = o.id
      left join kampania.zbiory p on p.kampania = k and p.rodzaj = 'pary' and p.id = least(o.id collate "C", b collate "C") || '_' || greatest(o.id collate "C", b collate "C")
    where o.kampania = k and o.id <> b and coalesce(p.dane->>'nie', '') <> 'true'
    union all
    select 'n', coalesce(btrim(z.dane->>'kat'), ''), coalesce(nullif(btrim(z.dane->>'ps'), ''), kampania.imie1(z.dane->>'n')), z.id, jsonb_build_object('t', 'n', 'id', z.id, 'n', coalesce(nullif(btrim(z.dane->>'ps'), ''), kampania.imie1(z.dane->>'n')), 'w', coalesce(z.dane->>'wygG', ''), 'kat', coalesce(btrim(z.dane->>'kat'), ''),
      'f', f.wersja, 'd', coalesce(z.dane#>>array['zna', b, 'd'], ''), 'g', coalesce(z.dane#>>array['zna', b, 'g'], ''))
    from kampania.zbiory z left join kampania.obrazy f on f.kampania = k and f.rodzaj = 'npc' and f.id = z.id
    where z.kampania = k and z.rodzaj = 'npc' and jsonb_typeof(z.dane#>array['zna', b]) = 'object' and not z.dane ? 'przyg' and coalesce(z.dane->>'typ', '') <> 'true') q $$;

-- Położenie i rodzaj bierzemy z miejsca Strażnika, gdy ma własny wpis, a nazwę i opis tylko z wpisu dla graczy.
create function kampania.odkryte(k uuid, b text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('k', o.id, 'n', coalesce(o.dane->>'n', ''), 'o', coalesce(o.dane->>'o', ''), 'r', coalesce(m.dane->>'r', o.dane->>'r', 'w'),
    'x', coalesce(m.dane->'x', o.dane->'x'), 'y', coalesce(m.dane->'y', o.dane->'y')) order by o.dane->>'n', o.id), '[]')
  from kampania.zbiory o left join lateral (select z.dane from kampania.zbiory z where z.kampania = k and z.rodzaj = 'mapa' and (o.id like 'w%' and z.id = substr(o.id, 2) or o.id like 'p:%' and z.dane->>'p' = substr(o.id, 3)) order by z.id limit 1) m on true
  where o.kampania = k and o.rodzaj = 'odkryte' and jsonb_typeof(o.dane#>array['zna', b]) = 'object' and (o.id like 'p:%' or m.dane is not null) $$;

create function kampania.dodatki(k uuid, b text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('foto', (select wersja from kampania.obrazy where kampania = k and rodzaj = 'badacz' and id = b), 'osoby', kampania.znajomi(k, b), 'miejsca', kampania.odkryte(k, b)) $$;

-- Jak w 06, z dodanymi zdjęciem, znajomymi i miejscami.
create or replace function public.kampania_karty(p_zeton text, p_znak text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); r jsonb; z text;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  select coalesce(jsonb_object_agg(b.id, jsonb_build_object('karta', case when cardinality(b.zam) = 0 then b.karta else b.karta || jsonb_build_object('items', b.widok) end,
    'gra', b.gra, 'got', b.got, 'gw', b.gw, 'zam', b.zam, 'zal', case when b.gra then '{}' else b.zal end,
    'zgl', (select jsonb_build_object('k', y.dane->'k', 'r', y.dane->'r', 'odr', y.dane->'odr') from kampania.zbiory y join kampania.zbiory q on q.kampania = y.kampania and q.rodzaj = 'zalegle' and q.id = y.id and q.dane->>'s' = y.dane->>'s'
      where y.kampania = b.kampania and y.rodzaj = 'zgloszenia' and y.id = b.id),
    'kasa', case when not b.gw then '[]' when b.centy > 0 then jsonb_build_array(jsonb_build_object('id', 'suma', 'c', (select coalesce(sum(w.kwota), 0) from kampania.kasa w where w.kampania = b.kampania and w.badacz = b.id) - b.centy, 'w', '', 'at', 0, 'start', true)) else
    (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'c', w.kwota, 'w', w.opis, 'at', w.kiedy, 'start', w.start) order by w.kiedy, w.id), '[]')
     from kampania.kasa w where w.kampania = b.kampania and w.badacz = b.id) end,
    'obok', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'imie', kampania.imie(o.karta)) order by kampania.imie(o.karta), o.id), '[]')
     from kampania.sesje s join kampania.badacze o on o.kampania = s.kampania and o.id = any(s.obecni) and o.id <> b.id
     where s.kampania = b.kampania and s.trwa and b.id = any(s.obecni)),
    'szuka', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'imie', kampania.imie(o.karta), 'l',
        (select coalesce(jsonb_agg(jsonb_build_array(p.ile, p.nazwa) order by p.nr), '[]') from kampania.spis(o.karta->>'items') p
         where jsonb_typeof(q.dane->'l') = 'array' and exists (select 1 from jsonb_array_elements_text(q.dane->'l') v where lower(v) = lower(p.nazwa)))) order by q.id), '[]')
     from kampania.sesje s join kampania.zbiory q on q.kampania = s.kampania and q.rodzaj = 'przeszukanie' and q.dane->>'s' = s.id and q.dane->>'kto' = b.id
       join kampania.badacze o on o.kampania = s.kampania and o.id = q.dane->>'czyj' and o.id <> b.id
     where s.kampania = b.kampania and s.trwa and b.id = any(s.obecni) and q.dane->'l' <> '[]')) || kampania.dodatki(b.kampania, b.id)), '{}')
  into r from (select a.*, c.*, p.widok, p.centy, case when c.gra then c.got else not 'k' = any(c.zal) end gw from kampania.badacze a
    cross join lateral (select kampania.gra(a.kampania, a.id) gra, kampania.gotowka(a.kampania, a.id) got, kampania.zamkniete(a.kampania, a.id) zam, kampania.zaleglosci(a.kampania, a.id, a.karta) zal) c
    cross join lateral kampania.podziel(a.karta->>'items', c.zam) p where a.gracz = g.id) b;
  z := md5(r::text);
  return case when z = p_znak then jsonb_build_object('znak', z) else jsonb_build_object('znak', z, 'karty', r) end;
end $$;

create function kampania.zapisz_obraz(k uuid, r text, i text, d text) returns text language plpgsql set search_path = '' as $$
begin
  if d is null then delete from kampania.obrazy where kampania = k and rodzaj = r and id = i; return null; end if;
  insert into kampania.obrazy values (k, r, i, left(md5(d), 12), d) on conflict (kampania, rodzaj, id) do update set wersja = excluded.wersja, dane = excluded.dane;
  return left(md5(d), 12);
end $$;
-- Gracz: zdjęcie własnej postaci (null usuwa) i podgląd zdjęć tych, których zna.
create function public.kampania_obraz_zapisz(p_zeton text, p_id text, p_dane text) returns text
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if not exists (select 1 from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  return kampania.zapisz_obraz(g.kampania, 'badacz', p_id, p_dane);
end $$;
create function public.kampania_obraz(p_zeton text, p_rodzaj text, p_id text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if not exists (select 1 from kampania.badacze b where b.kampania = g.kampania and b.gracz = g.id and (p_rodzaj = 'badacz' and b.id = p_id
    or kampania.znajomi(g.kampania, b.id) @> jsonb_build_array(jsonb_build_object('t', case p_rodzaj when 'npc' then 'n' else 'b' end, 'id', p_id)))) then return null; end if;
  return (select dane from kampania.obrazy where kampania = g.kampania and rodzaj = p_rodzaj and id = p_id);
end $$;
-- Notatka gracza o osobie: na jego karcie, każda osobno, żeby dwa telefony nie nadpisały sobie całości.
create function public.kampania_notatka(p_zeton text, p_id text, p_o text, p_t text) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if p_o !~ '^[bn]:.{1,60}$' or length(p_t) > 3000 then raise exception 'zły zapis'; end if;
  update kampania.badacze b set karta = b.karta || jsonb_build_object('notO', case when coalesce(btrim(p_t), '') = '' then x.n - p_o else x.n || jsonb_build_object(p_o, p_t) end)
    from (select id, case when jsonb_typeof(karta->'notO') = 'object' then karta->'notO' else '{}' end n from kampania.badacze where kampania = g.kampania) x
    where b.kampania = g.kampania and b.id = p_id and b.gracz = g.id and x.id = b.id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;
-- Strażnik: spis wersji, jedno zdjęcie i zapis.
create function public.kampania_obrazy_s(p_kampania uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  return (select coalesce(jsonb_object_agg(rodzaj || '/' || id, wersja), '{}') from kampania.obrazy where kampania = p_kampania);
end $$;
create function public.kampania_obraz_s(p_kampania uuid, p_rodzaj text, p_id text) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  return (select dane from kampania.obrazy where kampania = p_kampania and rodzaj = p_rodzaj and id = p_id);
end $$;
create function public.kampania_obraz_zapisz_s(p_kampania uuid, p_rodzaj text, p_id text, p_dane text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  return kampania.zapisz_obraz(p_kampania, p_rodzaj, p_id, p_dane);
end $$;
revoke all on function kampania.imie1(text), kampania.znajomi(uuid, text), kampania.odkryte(uuid, text), kampania.dodatki(uuid, text), kampania.zapisz_obraz(uuid, text, text, text), public.kampania_obraz_zapisz(text, text, text), public.kampania_obraz(text, text, text), public.kampania_notatka(text, text, text, text),
  public.kampania_obrazy_s(uuid), public.kampania_obraz_s(uuid, text, text), public.kampania_obraz_zapisz_s(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.kampania_obraz_zapisz(text, text, text), public.kampania_obraz(text, text, text), public.kampania_notatka(text, text, text, text) to anon, authenticated;
grant execute on function public.kampania_obrazy_s(uuid), public.kampania_obraz_s(uuid, text, text), public.kampania_obraz_zapisz_s(uuid, text, text, text) to authenticated;
commit;
