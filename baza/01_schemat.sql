-- Kampania: wspólna baza aplikacji graczy i aplikacji Strażnika.
-- Może stać w tym samym projekcie Supabase co inna aplikacja: tabele są w osobnym schemacie „kampania”,
-- a w schemacie public przybywają tylko funkcje o nazwach kampania_*. Skrypt nie zmienia niczego, co już tam jest,
-- ani uprawnień i ustawień domyślnych. Całość cofa 99_usun.sql.
--
-- Strażnik loguje się e-mailem i hasłem, a jego dostępu pilnują reguły (RLS) na dole pliku.
-- Gracze nie mają kont. Wchodzą jako rola anon i mogą tylko wywołać funkcje, które wymagają tajnego kodu z linku.
begin;
create schema kampania;

create table kampania.kampanie (
  id uuid primary key default gen_random_uuid(),
  nazwa text not null,
  straznik uuid not null references auth.users(id),
  kod text not null unique check (length(kod) >= 8)
);
create table kampania.badacze (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  id text not null check (length(id) between 1 and 60),
  -- Tajny klucz z linku do karty. Kto go zna, prowadzi tę kartę, także na innym telefonie.
  klucz text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') check (length(klucz) = 64),
  karta jsonb not null check (jsonb_typeof(karta) = 'object' and length(karta::text) < 60000),
  primary key (kampania, id)
);
create table kampania.kasa (
  kampania uuid not null, id text not null check (length(id) between 1 and 60), badacz text not null, sesja text,
  kwota bigint not null check (kwota <> 0 and abs(kwota) < 1000000000),   -- w centach
  opis text not null default '' check (length(opis) <= 300), kiedy bigint not null,
  start boolean not null default false,          -- pieniądze na start
  gracza boolean not null default false,         -- wpis gracza, który może go wycofać
  primary key (kampania, id),
  foreign key (kampania, badacz) references kampania.badacze(kampania, id) on delete cascade
);
create index on kampania.kasa (kampania, badacz);
create table kampania.postepy (
  kampania uuid not null, id text not null, badacz text not null, sesja text,
  opis text not null, kiedy bigint not null,
  primary key (kampania, id),
  foreign key (kampania, badacz) references kampania.badacze(kampania, id) on delete cascade
);
create index on kampania.postepy (kampania, badacz);
create table kampania.sesje (
  kampania uuid not null references kampania.kampanie(id) on delete cascade, id text not null,
  nr int not null, data date not null, trwa boolean not null default false,
  obecni text[] not null default '{}', kiedy bigint not null,
  primary key (kampania, id)
);
-- Tajne notatki leżą osobno, żeby żadna funkcja dla graczy ich nie obejmowała.
create table kampania.notatki (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  rodzaj text not null check (rodzaj in ('badacz','sesja')), obiekt text not null,
  tekst text not null default '',
  primary key (kampania, rodzaj, obiekt)
);

/* ---------- gracze: funkcje na tajny kod ---------- */
create function kampania.dopisz(k uuid, b text, wpisy jsonb, na_start boolean) returns void
language sql set search_path = '' as $$
  insert into kampania.kasa (kampania, id, badacz, sesja, kwota, opis, kiedy, start, gracza)
  select k, x->>'id', b, (select s.id from kampania.sesje s where s.kampania = k and s.trwa order by s.nr desc limit 1),
    (x->>'c')::bigint, left(coalesce(x->>'w', ''), 300), (x->>'at')::bigint, na_start and coalesce((x->>'start')::boolean, false), true
  from jsonb_array_elements(coalesce(wpisy, '[]')) x
  on conflict do nothing $$;

-- Kod kampanii z linku albo klucz karty, którą gracz już ma w tej kampanii.
-- Klucz karty losuje telefon gracza, więc powtórzenie po zerwanym połączeniu niczego nie psuje.
create function public.kampania_dodaj(p_kod text, p_klucz text, p_id text, p_karta jsonb, p_kasa jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  if exists (select 1 from kampania.badacze where klucz = p_klucz) then return; end if;
  select coalesce((select id from kampania.kampanie where kod = p_kod), (select kampania from kampania.badacze where klucz = p_kod)) into k;
  if k is null then raise exception 'zły link'; end if;
  if p_klucz !~ '^[0-9a-f]{64}$' then raise exception 'zły klucz'; end if;
  if (select count(*) from kampania.badacze where kampania = k) >= 100 then raise exception 'za dużo postaci'; end if;
  insert into kampania.badacze (kampania, id, klucz, karta) values (k, p_id, p_klucz, p_karta);
  perform kampania.dopisz(k, p_id, p_kasa, true);
end $$;

-- Zmienia tylko podane pola karty, więc gracz i Strażnik nie nadpisują sobie reszty.
create function public.kampania_zmien(p_klucz text, p_zmiany jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_zmiany) is distinct from 'object' then raise exception 'zły zapis'; end if;
  if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','ch','hp','hpM','san','luck','mov','db','bld','skills','items','story','zapiski')) then raise exception 'niedozwolone pole'; end if;
  update kampania.badacze set karta = karta || p_zmiany where klucz = p_klucz;
  if not found then raise exception 'nie ma karty'; end if;
end $$;

create function public.kampania_kasa(p_klucz text, p_wpisy jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare b kampania.badacze;
begin
  select * into b from kampania.badacze where klucz = p_klucz;
  if b.id is null then raise exception 'nie ma karty'; end if;
  perform kampania.dopisz(b.kampania, b.id, p_wpisy, false);
end $$;
-- Gracz wycofuje tylko własny wpis, a pieniędzy na start nie rusza.
create function public.kampania_kasa_usun(p_klucz text, p_id text) returns void
language sql security definer set search_path = '' as $$
  delete from kampania.kasa w using kampania.badacze b
  where b.klucz = p_klucz and w.kampania = b.kampania and w.badacz = b.id and w.id = p_id and w.gracza and not w.start $$;

-- Karty, do których telefon ma klucze. Gdy nic się nie zmieniło od ostatniego znaku, odpowiedź jest pusta.
create function public.kampania_karty(p_klucze text[], p_znak text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; z text;
begin
  select coalesce(jsonb_object_agg(b.klucz, jsonb_build_object('id', b.id, 'karta', b.karta, 'kasa',
    (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'c', w.kwota, 'w', w.opis, 'at', w.kiedy, 'start', w.start) order by w.kiedy, w.id), '[]')
     from kampania.kasa w where w.kampania = b.kampania and w.badacz = b.id))), '{}')
  into r from kampania.badacze b where b.klucz = any(p_klucze[1:50]);
  z := md5(r::text);
  return case when z = p_znak then jsonb_build_object('znak', z) else jsonb_build_object('znak', z, 'karty', r) end;
end $$;

/* ---------- Strażnik: działa z własnymi uprawnieniami, pilnują go reguły niżej ---------- */
create function kampania.jest_straznikiem(k uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from kampania.kampanie where id = k and straznik = (select auth.uid())) $$;

create function public.kampania_moja() returns jsonb
language sql stable set search_path = '' as
$$ select jsonb_build_object('id', id, 'kod', kod) from kampania.kampanie where straznik = (select auth.uid()) limit 1 $$;

create function public.kampania_klucz(p_kampania uuid, p_id text) returns text
language sql stable set search_path = '' as
$$ select klucz from kampania.badacze where kampania = p_kampania and id = p_id $$;

create function public.kampania_zapisz(p_kampania uuid, p_rodzaj text, p_id text, d jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  if p_rodzaj = 'badacze' then
    insert into kampania.badacze (kampania, id, karta) values (p_kampania, p_id, d - 'notes')
      on conflict (kampania, id) do update set karta = kampania.badacze.karta || excluded.karta;
  elsif p_rodzaj = 'kasa' then
    insert into kampania.kasa (kampania, id, badacz, sesja, kwota, opis, kiedy, start)
      values (p_kampania, p_id, d->>'b', nullif(d->>'s', ''), (d->>'c')::bigint, left(coalesce(d->>'w', ''), 300), (d->>'at')::bigint, coalesce((d->>'start')::boolean, false))
      on conflict (kampania, id) do update set kwota = excluded.kwota, opis = excluded.opis, sesja = excluded.sesja;
  elsif p_rodzaj = 'postepy' then
    insert into kampania.postepy values (p_kampania, p_id, d->>'b', nullif(d->>'s', ''), d->>'t', (d->>'at')::bigint)
      on conflict (kampania, id) do update set opis = excluded.opis;
  elsif p_rodzaj = 'sesje' then
    insert into kampania.sesje values (p_kampania, p_id, (d->>'no')::int, (d->>'date')::date, coalesce((d->>'open')::boolean, false),
      array(select jsonb_array_elements_text(coalesce(d->'present', '[]'))), (d->>'at')::bigint)
      on conflict (kampania, id) do update set nr = excluded.nr, data = excluded.data, trwa = excluded.trwa, obecni = excluded.obecni;
  else raise exception 'nieznany rodzaj'; end if;
  if p_rodzaj in ('badacze', 'sesje') and d ? (case p_rodzaj when 'badacze' then 'notes' else 'note' end) then
    insert into kampania.notatki values (p_kampania, case p_rodzaj when 'badacze' then 'badacz' else 'sesja' end, p_id, coalesce(d->>(case p_rodzaj when 'badacze' then 'notes' else 'note' end), ''))
      on conflict (kampania, rodzaj, obiekt) do update set tekst = excluded.tekst;
  end if;
end $$;

create function public.kampania_usun(p_kampania uuid, p_rodzaj text, p_id text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_rodzaj not in ('badacze', 'kasa', 'postepy', 'sesje') then raise exception 'nieznany rodzaj'; end if;
  execute format('delete from kampania.%I where kampania = $1 and id = $2', p_rodzaj) using p_kampania, p_id;
  delete from kampania.notatki where kampania = p_kampania and obiekt = p_id and rodzaj = case p_rodzaj when 'badacze' then 'badacz' when 'sesje' then 'sesja' end;
end $$;

create function public.kampania_stan(p_kampania uuid) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'badacze', (select coalesce(jsonb_object_agg(id, karta), '{}') from kampania.badacze where kampania = p_kampania),
  'kasa', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 'c', kwota, 'w', opis, 'at', kiedy, 'start', start)), '{}') from kampania.kasa where kampania = p_kampania),
  'postepy', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 't', opis, 'at', kiedy)), '{}') from kampania.postepy where kampania = p_kampania),
  'sesje', (select coalesce(jsonb_object_agg(id, jsonb_build_object('no', nr, 'date', data, 'open', trwa, 'present', to_jsonb(obecni), 'at', kiedy)), '{}') from kampania.sesje where kampania = p_kampania),
  'notatki', (select coalesce(jsonb_object_agg(rodzaj || '/' || obiekt, tekst), '{}') from kampania.notatki where kampania = p_kampania)) $$;

/* ---------- uprawnienia: tylko obiekty kampanii, wymienione z nazwy ---------- */
alter table kampania.kampanie enable row level security;
alter table kampania.badacze enable row level security;
alter table kampania.kasa enable row level security;
alter table kampania.postepy enable row level security;
alter table kampania.sesje enable row level security;
alter table kampania.notatki enable row level security;
create policy straznik on kampania.kampanie for select to authenticated using (straznik = (select auth.uid()));
create policy straznik on kampania.badacze for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.kasa for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.postepy for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.sesje for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.notatki for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));

revoke all on all tables in schema kampania from public, anon, authenticated;
revoke all on all functions in schema kampania from public, anon, authenticated;
grant usage on schema kampania to authenticated;
grant select on kampania.kampanie to authenticated;
grant select, insert, update, delete on kampania.badacze, kampania.kasa, kampania.postepy, kampania.sesje, kampania.notatki to authenticated;
grant execute on function kampania.jest_straznikiem(uuid) to authenticated;

revoke all on function public.kampania_dodaj(text, text, text, jsonb, jsonb), public.kampania_zmien(text, jsonb), public.kampania_kasa(text, jsonb), public.kampania_kasa_usun(text, text), public.kampania_karty(text[], text),
  public.kampania_moja(), public.kampania_klucz(uuid, text), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid) from public, anon, authenticated;
grant execute on function public.kampania_dodaj(text, text, text, jsonb, jsonb), public.kampania_zmien(text, jsonb), public.kampania_kasa(text, jsonb), public.kampania_kasa_usun(text, text), public.kampania_karty(text[], text) to anon, authenticated;
grant execute on function public.kampania_moja(), public.kampania_klucz(uuid, text), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid) to authenticated;

-- Zmiany docierają na żywo do otwartego Notesu. Publikacja tylko dostaje nowe tabele, dotychczasowe zostają.
alter publication supabase_realtime add table kampania.badacze, kampania.kasa, kampania.postepy, kampania.sesje, kampania.notatki;
commit;
