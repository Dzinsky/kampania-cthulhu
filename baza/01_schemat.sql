-- Kampania: wspólna baza aplikacji graczy i aplikacji Strażnika.
-- Może stać w tym samym projekcie Supabase co inna aplikacja: tabele są w osobnym schemacie „kampania”,
-- a w schemacie public przybywają tylko funkcje o nazwach kampania_*. Skrypt nie zmienia niczego, co już tam jest,
-- ani uprawnień i ustawień domyślnych. Całość cofa 99_usun.sql.
--
-- Strażnik loguje się e-mailem i hasłem, a jego dostępu pilnują reguły (RLS) na dole pliku.
-- Gracze nie mają kont w Supabase. Mają login i PIN, które sprawdza ten skrypt. Działają jako rola anon
-- i mogą tylko wywołać funkcje niżej: do wejścia potrzebny jest kod ze wspólnego linku, login i PIN.
begin;
do $$ begin
  if to_regprocedure('extensions.crypt(text,text)') is null then raise exception 'Brak rozszerzenia pgcrypto w schemacie extensions.'; end if;
end $$;
create schema kampania;

create table kampania.kampanie (
  id uuid primary key default gen_random_uuid(),
  nazwa text not null,
  straznik uuid not null references auth.users(id),
  kod text not null unique check (length(kod) >= 8)
);
create table kampania.gracze (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  id uuid not null unique default gen_random_uuid(),
  login text not null check (length(login) between 2 and 30 and login = btrim(login) and login !~ '[[:cntrl:]]'),
  pin text not null,                             -- tylko skrót bcrypt
  proby int not null default 0,                  -- błędne PIN-y pod rząd
  blokada timestamptz,
  primary key (kampania, id)
);
create unique index on kampania.gracze (kampania, lower(login));
-- Zalogowane telefony. W bazie jest tylko skrót żetonu, sam żeton zna telefon.
create table kampania.telefony (
  zeton text primary key,
  gracz uuid not null references kampania.gracze(id) on delete cascade,
  od timestamptz not null default now()
);
create index on kampania.telefony (gracz);
create table kampania.badacze (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  id text not null check (length(id) between 1 and 60),
  gracz uuid references kampania.gracze(id) on delete set null,
  karta jsonb not null check (jsonb_typeof(karta) = 'object' and length(karta::text) < 60000),
  primary key (kampania, id)
);
create index on kampania.badacze (gracz);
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

/* ---------- gracze: login i PIN ---------- */
create function kampania.skrot(t text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create function kampania.kto(p_zeton text) returns kampania.gracze
language sql stable set search_path = '' as
$$ select g from kampania.gracze g join kampania.telefony t on t.gracz = g.id where t.zeton = kampania.skrot(p_zeton) $$;
create function kampania.zly_pin(p text) returns boolean language sql immutable set search_path = '' as
$$ select p is null or p !~ '^[0-9]{4,12}$' $$;

-- Pierwsze wejście. Żeton losuje telefon. Błędy wracają jako odpowiedź, a nie wyjątek.
create function public.kampania_zaloz(p_kod text, p_login text, p_pin text, p_zeton text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k uuid; g uuid; l text := btrim(coalesce(p_login, ''));
begin
  select id into k from kampania.kampanie where kod = p_kod;
  if k is null then return '{"blad":"link"}'; end if;
  if length(l) not between 2 and 30 or l ~ '[[:cntrl:]]' then return '{"blad":"login"}'; end if;
  if kampania.zly_pin(p_pin) then return '{"blad":"pin"}'; end if;
  if p_zeton is null or p_zeton !~ '^[0-9a-f]{64}$' then return '{"blad":"zeton"}'; end if;
  -- powtórzenie po zerwanym połączeniu
  if exists (select 1 from kampania.kto(p_zeton) x where lower(x.login) = lower(l)) then return jsonb_build_object('login', l); end if;
  if (select count(*) from kampania.gracze where kampania = k) >= 50 then return '{"blad":"pelno"}'; end if;
  insert into kampania.gracze (kampania, login, pin) values (k, l, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)))
    on conflict do nothing returning id into g;
  if g is null then return '{"blad":"zajety"}'; end if;
  insert into kampania.telefony (zeton, gracz) values (kampania.skrot(p_zeton), g);
  return jsonb_build_object('login', l);
end $$;

-- Wejście na dowolnym telefonie. Po piątym błędzie pod rząd blokada na 5 minut, a każdy następny błąd ją podwaja, do doby.
create function public.kampania_wejdz(p_kod text, p_login text, p_pin text, p_zeton text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k uuid; g kampania.gracze;
begin
  select id into k from kampania.kampanie where kod = p_kod;
  if k is null then return '{"blad":"link"}'; end if;
  if p_zeton is null or p_zeton !~ '^[0-9a-f]{64}$' then return '{"blad":"zeton"}'; end if;
  select * into g from kampania.gracze where kampania = k and lower(login) = lower(btrim(coalesce(p_login, ''))) for update;
  if g.id is null then return '{"blad":"zle"}'; end if;
  if g.blokada > now() then return jsonb_build_object('blad', 'blokada', 'minuty', ceil(extract(epoch from g.blokada - now()) / 60)); end if;
  if g.pin is distinct from extensions.crypt(coalesce(p_pin, ''), g.pin) then
    update kampania.gracze set proby = g.proby + 1,
      blokada = case when g.proby >= 4 then now() + least(interval '1 day', interval '5 minutes' * power(2, least(g.proby - 4, 10))) end where id = g.id;
    return '{"blad":"zle"}';
  end if;
  update kampania.gracze set proby = 0, blokada = null where id = g.id;
  insert into kampania.telefony (zeton, gracz) values (kampania.skrot(p_zeton), g.id) on conflict do nothing;
  return jsonb_build_object('login', g.login);
end $$;
create function public.kampania_wyjdz(p_zeton text) returns void
language sql security definer set search_path = '' as
$$ delete from kampania.telefony where zeton = kampania.skrot(p_zeton) $$;

/* ---------- gracze: własne karty ---------- */
create function kampania.dopisz(k uuid, b text, wpisy jsonb, na_start boolean) returns void
language sql set search_path = '' as $$
  insert into kampania.kasa (kampania, id, badacz, sesja, kwota, opis, kiedy, start, gracza)
  select k, x->>'id', b, (select s.id from kampania.sesje s where s.kampania = k and s.trwa order by s.nr desc limit 1),
    (x->>'c')::bigint, left(coalesce(x->>'w', ''), 300), (x->>'at')::bigint, na_start and coalesce((x->>'start')::boolean, false), true
  from jsonb_array_elements(coalesce(wpisy, '[]')) x
  on conflict do nothing $$;

-- Powtórzenie po zerwanym połączeniu niczego nie psuje.
create function public.kampania_dodaj(p_zeton text, p_id text, p_karta jsonb, p_kasa jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if exists (select 1 from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id) then return; end if;
  if (select count(*) from kampania.badacze where gracz = g.id) >= 20 then raise exception 'za dużo postaci'; end if;
  insert into kampania.badacze (kampania, id, gracz, karta) values (g.kampania, p_id, g.id, p_karta);
  perform kampania.dopisz(g.kampania, p_id, p_kasa, true);
end $$;

-- Zmienia tylko podane pola karty, więc gracz i Strażnik nie nadpisują sobie reszty.
create function public.kampania_zmien(p_zeton text, p_id text, p_zmiany jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if jsonb_typeof(p_zmiany) is distinct from 'object' then raise exception 'zły zapis'; end if;
  if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','ch','hp','hpM','san','luck','mov','db','bld','skills','items','story','zapiski')) then raise exception 'niedozwolone pole'; end if;
  update kampania.badacze set karta = karta || p_zmiany where id = p_id and gracz = g.id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;

create function public.kampania_kasa(p_zeton text, p_id text, p_wpisy jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if not exists (select 1 from kampania.badacze where id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  perform kampania.dopisz(g.kampania, p_id, p_wpisy, false);
end $$;
-- Gracz wycofuje tylko własny wpis, a pieniędzy na start nie rusza.
create function public.kampania_kasa_usun(p_zeton text, p_id text, p_wpis text) returns void
language sql security definer set search_path = '' as $$
  delete from kampania.kasa w using kampania.badacze b, kampania.kto(p_zeton) g
  where b.gracz = g.id and b.id = p_id and w.kampania = b.kampania and w.badacz = b.id and w.id = p_wpis and w.gracza and not w.start $$;

-- Karty zalogowanego gracza. Gdy nic się nie zmieniło od ostatniego znaku, wraca sam znak.
create function public.kampania_karty(p_zeton text, p_znak text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); r jsonb; z text;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  select coalesce(jsonb_object_agg(b.id, jsonb_build_object('karta', b.karta, 'kasa',
    (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'c', w.kwota, 'w', w.opis, 'at', w.kiedy, 'start', w.start) order by w.kiedy, w.id), '[]')
     from kampania.kasa w where w.kampania = b.kampania and w.badacz = b.id))), '{}')
  into r from kampania.badacze b where b.gracz = g.id;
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

-- Nowy PIN od Strażnika zdejmuje blokadę i wylogowuje telefony gracza.
create function public.kampania_pin(p_kampania uuid, p_gracz uuid, p_pin text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  if kampania.zly_pin(p_pin) then raise exception 'zły PIN'; end if;
  update kampania.gracze set pin = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), proby = 0, blokada = null where kampania = p_kampania and id = p_gracz;
  if not found then raise exception 'nie ma gracza'; end if;
  delete from kampania.telefony where gracz = p_gracz;
end $$;
-- Strażnik oddaje kartę graczowi albo ją odbiera (null).
create function public.kampania_oddaj(p_kampania uuid, p_id text, p_gracz uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  if p_gracz is not null and not exists (select 1 from kampania.gracze where kampania = p_kampania and id = p_gracz) then raise exception 'nie ma gracza'; end if;
  update kampania.badacze set gracz = p_gracz where kampania = p_kampania and id = p_id;
end $$;
-- Karty usuniętego gracza zostają u Strażnika.
create function public.kampania_usun_gracza(p_kampania uuid, p_gracz uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  delete from kampania.gracze where kampania = p_kampania and id = p_gracz;
end $$;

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
  'gracze', (select coalesce(jsonb_object_agg(id, login), '{}') from kampania.gracze where kampania = p_kampania),
  'czyje', (select coalesce(jsonb_object_agg(id, gracz) filter (where gracz is not null), '{}') from kampania.badacze where kampania = p_kampania),
  'badacze', (select coalesce(jsonb_object_agg(id, karta), '{}') from kampania.badacze where kampania = p_kampania),
  'kasa', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 'c', kwota, 'w', opis, 'at', kiedy, 'start', start)), '{}') from kampania.kasa where kampania = p_kampania),
  'postepy', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 't', opis, 'at', kiedy)), '{}') from kampania.postepy where kampania = p_kampania),
  'sesje', (select coalesce(jsonb_object_agg(id, jsonb_build_object('no', nr, 'date', data, 'open', trwa, 'present', to_jsonb(obecni), 'at', kiedy)), '{}') from kampania.sesje where kampania = p_kampania),
  'notatki', (select coalesce(jsonb_object_agg(rodzaj || '/' || obiekt, tekst), '{}') from kampania.notatki where kampania = p_kampania)) $$;

/* ---------- uprawnienia: tylko obiekty kampanii, wymienione z nazwy ---------- */
alter table kampania.kampanie enable row level security;
alter table kampania.gracze enable row level security;
alter table kampania.telefony enable row level security;
alter table kampania.badacze enable row level security;
alter table kampania.kasa enable row level security;
alter table kampania.postepy enable row level security;
alter table kampania.sesje enable row level security;
alter table kampania.notatki enable row level security;
create policy straznik on kampania.kampanie for select to authenticated using (straznik = (select auth.uid()));
create policy straznik on kampania.gracze for select to authenticated using (kampania.jest_straznikiem(kampania));
-- Tabela telefony nie ma żadnej reguły, więc nikt jej nie czyta wprost.
create policy straznik on kampania.badacze for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.kasa for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.postepy for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.sesje for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
create policy straznik on kampania.notatki for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));

revoke all on all tables in schema kampania from public, anon, authenticated;
revoke all on all functions in schema kampania from public, anon, authenticated;
grant usage on schema kampania to authenticated;
grant select on kampania.kampanie to authenticated;
grant select (kampania, id, login) on kampania.gracze to authenticated;   -- bez skrótu PIN-u
grant select, insert, update, delete on kampania.badacze, kampania.kasa, kampania.postepy, kampania.sesje, kampania.notatki to authenticated;
grant execute on function kampania.jest_straznikiem(uuid) to authenticated;

revoke all on function public.kampania_zaloz(text, text, text, text), public.kampania_wejdz(text, text, text, text), public.kampania_wyjdz(text), public.kampania_dodaj(text, text, jsonb, jsonb), public.kampania_zmien(text, text, jsonb), public.kampania_kasa(text, text, jsonb), public.kampania_kasa_usun(text, text, text), public.kampania_karty(text, text),
  public.kampania_moja(), public.kampania_pin(uuid, uuid, text), public.kampania_oddaj(uuid, text, uuid), public.kampania_usun_gracza(uuid, uuid), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid) from public, anon, authenticated;
grant execute on function public.kampania_zaloz(text, text, text, text), public.kampania_wejdz(text, text, text, text), public.kampania_wyjdz(text), public.kampania_dodaj(text, text, jsonb, jsonb), public.kampania_zmien(text, text, jsonb), public.kampania_kasa(text, text, jsonb), public.kampania_kasa_usun(text, text, text), public.kampania_karty(text, text) to anon, authenticated;
grant execute on function public.kampania_moja(), public.kampania_pin(uuid, uuid, text), public.kampania_oddaj(uuid, text, uuid), public.kampania_usun_gracza(uuid, uuid), public.kampania_zapisz(uuid, text, text, jsonb), public.kampania_usun(uuid, text, text), public.kampania_stan(uuid) to authenticated;

-- Zmiany docierają na żywo do otwartego Notesu. Publikacja tylko dostaje nowe tabele, dotychczasowe zostają.
alter publication supabase_realtime add table kampania.gracze, kampania.badacze, kampania.kasa, kampania.postepy, kampania.sesje, kampania.notatki;
commit;
