-- Kampania: wspólna baza aplikacji graczy i aplikacji Strażnika.
-- O tym, kto co widzi, decydują reguły (RLS) w tym pliku, nie kod aplikacji.

create table public.kampanie (
  id uuid primary key default gen_random_uuid(),
  nazwa text not null,
  straznik uuid not null references auth.users(id),
  kod text not null unique check (length(kod) >= 8)
);
create table public.uczestnicy (
  kampania uuid not null references public.kampanie(id) on delete cascade,
  gracz uuid not null references auth.users(id) on delete cascade,
  dolaczyl timestamptz not null default now(),
  primary key (kampania, gracz)
);
create table public.badacze (
  kampania uuid not null references public.kampanie(id) on delete cascade,
  id text not null check (length(id) between 1 and 60),
  karta jsonb not null check (jsonb_typeof(karta) = 'object' and length(karta::text) < 60000),
  zmieniono timestamptz not null default now(),
  primary key (kampania, id)
);
-- Kto prowadzi którego badacza. Jeden gracz może mieć kartę na kilku urządzeniach, każde to osobne konto.
create table public.dostep (
  kampania uuid not null, badacz text not null,
  gracz uuid not null references auth.users(id) on delete cascade,
  primary key (kampania, badacz, gracz),
  foreign key (kampania, badacz) references public.badacze(kampania, id) on delete cascade
);
create index on public.dostep (gracz);
-- Tajny klucz z linku do karty. Kto go zna, może otworzyć kartę na nowym telefonie.
create table public.klucze (
  kampania uuid not null, badacz text not null,
  klucz text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  primary key (kampania, badacz),
  foreign key (kampania, badacz) references public.badacze(kampania, id) on delete cascade
);
create table public.kasa (
  kampania uuid not null, id text not null, badacz text not null, sesja text,
  kwota bigint not null check (kwota <> 0 and abs(kwota) < 1000000000),   -- w centach
  opis text not null default '' check (length(opis) <= 300), kiedy bigint not null,
  start boolean not null default false,          -- wpis z pieniędzmi na start
  autor uuid default auth.uid(),
  primary key (kampania, id),
  foreign key (kampania, badacz) references public.badacze(kampania, id) on delete cascade
);
create table public.postepy (
  kampania uuid not null, id text not null, badacz text not null, sesja text,
  opis text not null, kiedy bigint not null,
  primary key (kampania, id),
  foreign key (kampania, badacz) references public.badacze(kampania, id) on delete cascade
);
create table public.sesje (
  kampania uuid not null references public.kampanie(id) on delete cascade, id text not null,
  nr int not null, data date not null, trwa boolean not null default false,
  obecni text[] not null default '{}', kiedy bigint not null,
  primary key (kampania, id)
);
-- Tajne notatki leżą osobno, żeby żadna reguła dla graczy ich nie obejmowała.
create table public.notatki (
  kampania uuid not null references public.kampanie(id) on delete cascade,
  rodzaj text not null check (rodzaj in ('badacz','sesja')), obiekt text not null,
  tekst text not null default '',
  primary key (kampania, rodzaj, obiekt)
);

create function public.jest_straznikiem(k uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.kampanie where id = k and straznik = (select auth.uid())) $$;
create function public.jest_uczestnikiem(k uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.uczestnicy where kampania = k and gracz = (select auth.uid())) $$;
create function public.moj_badacz(k uuid, b text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.dostep where kampania = k and badacz = b and gracz = (select auth.uid())) $$;

-- Gracz dołącza kodem od Strażnika. Zwraca id kampanii albo null.
create function public.dolacz(p_kod text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare k uuid;
begin
  if (select auth.uid()) is null then return null; end if;
  select id into k from public.kampanie where kod = p_kod;
  if k is not null then
    insert into public.uczestnicy (kampania, gracz) values (k, (select auth.uid())) on conflict do nothing;
  end if;
  return k;
end $$;

-- Gracz dodaje postać. Powtórzenie po zerwanym połączeniu niczego nie psuje.
create function public.dodaj_badacza(p_kampania uuid, p_id text, p_karta jsonb, p_kasa jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.jest_uczestnikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  if public.moj_badacz(p_kampania, p_id) then return; end if;
  if (select count(*) from public.dostep where kampania = p_kampania and gracz = (select auth.uid())) >= 20 then raise exception 'za dużo postaci'; end if;
  insert into public.badacze (kampania, id, karta) values (p_kampania, p_id, p_karta);
  insert into public.dostep values (p_kampania, p_id, (select auth.uid()));
  insert into public.klucze (kampania, badacz) values (p_kampania, p_id);
  perform public.dopisz_kase(p_kampania, p_id, p_kasa);
end $$;

-- Zmienia tylko podane pola karty, więc gracz i Strażnik nie nadpisują sobie reszty.
create function public.zmien_karte(p_kampania uuid, p_id text, p_zmiany jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_zmiany) is distinct from 'object' then raise exception 'zły zapis'; end if;
  if not public.jest_straznikiem(p_kampania) then
    if not public.moj_badacz(p_kampania, p_id) then raise exception 'brak dostępu'; end if;
    if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','ch','hp','hpM','san','luck','mov','db','bld','skills','items','story','zapiski')) then raise exception 'niedozwolone pole'; end if;
  end if;
  update public.badacze set karta = karta || p_zmiany where kampania = p_kampania and id = p_id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;

create function public.dopisz_kase(p_kampania uuid, p_id text, p_wpisy jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.moj_badacz(p_kampania, p_id) or public.jest_straznikiem(p_kampania)) then raise exception 'brak dostępu'; end if;
  insert into public.kasa (kampania, id, badacz, sesja, kwota, opis, kiedy, start)
  select p_kampania, left(x->>'id', 60), p_id,
    (select s.id from public.sesje s where s.kampania = p_kampania and s.trwa order by s.nr desc limit 1),
    (x->>'c')::bigint, left(coalesce(x->>'w', ''), 300), (x->>'at')::bigint, coalesce((x->>'start')::boolean, false)
  from jsonb_array_elements(coalesce(p_wpisy, '[]')) x
  on conflict do nothing;
end $$;

-- Klucz do linku, który otwiera kartę na innym urządzeniu.
create function public.klucz_karty(p_kampania uuid, p_id text) returns text
language sql stable security definer set search_path = '' as
$$ select klucz from public.klucze where kampania = p_kampania and badacz = p_id and (public.moj_badacz(p_kampania, p_id) or public.jest_straznikiem(p_kampania)) $$;
create function public.przejmij(p_klucz text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare z public.klucze;
begin
  if (select auth.uid()) is null then return null; end if;
  select * into z from public.klucze where klucz = p_klucz;
  if z.badacz is null then return null; end if;
  insert into public.uczestnicy (kampania, gracz) values (z.kampania, (select auth.uid())) on conflict do nothing;
  insert into public.dostep values (z.kampania, z.badacz, (select auth.uid())) on conflict do nothing;
  return jsonb_build_object('kampania', z.kampania, 'id', z.badacz);
end $$;

-- Zapis z aplikacji Strażnika. Działa z jego uprawnieniami, więc pilnują go reguły niżej.
create function public.zapisz_wpis(p_kampania uuid, p_rodzaj text, p_id text, d jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if not public.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  if p_rodzaj = 'badacze' then
    insert into public.badacze (kampania, id, karta) values (p_kampania, p_id, d - 'notes')
      on conflict (kampania, id) do update set karta = public.badacze.karta || excluded.karta;
    insert into public.klucze (kampania, badacz) values (p_kampania, p_id) on conflict do nothing;
  elsif p_rodzaj = 'kasa' then
    insert into public.kasa (kampania, id, badacz, sesja, kwota, opis, kiedy, start)
      values (p_kampania, p_id, d->>'b', nullif(d->>'s', ''), (d->>'c')::bigint, left(coalesce(d->>'w', ''), 300), (d->>'at')::bigint, coalesce((d->>'start')::boolean, false))
      on conflict (kampania, id) do update set kwota = excluded.kwota, opis = excluded.opis, sesja = excluded.sesja;
  elsif p_rodzaj = 'postepy' then
    insert into public.postepy values (p_kampania, p_id, d->>'b', nullif(d->>'s', ''), d->>'t', (d->>'at')::bigint)
      on conflict (kampania, id) do update set opis = excluded.opis;
  elsif p_rodzaj = 'sesje' then
    insert into public.sesje values (p_kampania, p_id, (d->>'no')::int, (d->>'date')::date, coalesce((d->>'open')::boolean, false),
      array(select jsonb_array_elements_text(coalesce(d->'present', '[]'))), (d->>'at')::bigint)
      on conflict (kampania, id) do update set nr = excluded.nr, data = excluded.data, trwa = excluded.trwa, obecni = excluded.obecni;
  else raise exception 'nieznany rodzaj'; end if;
  if p_rodzaj in ('badacze', 'sesje') and d ? (case p_rodzaj when 'badacze' then 'notes' else 'note' end) then
    insert into public.notatki values (p_kampania, case p_rodzaj when 'badacze' then 'badacz' else 'sesja' end, p_id, coalesce(d->>(case p_rodzaj when 'badacze' then 'notes' else 'note' end), ''))
      on conflict (kampania, rodzaj, obiekt) do update set tekst = excluded.tekst;
  end if;
end $$;

create function public.moja_kampania() returns jsonb
language sql stable set search_path = '' as
$$ select jsonb_build_object('id', id, 'kod', kod) from public.kampanie where straznik = (select auth.uid()) limit 1 $$;
create function public.usun_wpis(p_kampania uuid, p_rodzaj text, p_id text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_rodzaj not in ('badacze', 'kasa', 'postepy', 'sesje') then raise exception 'nieznany rodzaj'; end if;
  execute format('delete from public.%I where kampania = $1 and id = $2', p_rodzaj) using p_kampania, p_id;
  delete from public.notatki where kampania = p_kampania and obiekt = p_id and rodzaj = case p_rodzaj when 'badacze' then 'badacz' when 'sesje' then 'sesja' end;
end $$;

-- Wszystko, co wolno zobaczyć temu, kto pyta. Reguły odsiewają resztę.
create function public.stan(p_kampania uuid) returns jsonb
language sql stable set search_path = '' as $$
select jsonb_build_object(
  'badacze', (select coalesce(jsonb_object_agg(id, karta), '{}') from public.badacze where kampania = p_kampania),
  'kasa', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 'c', kwota, 'w', opis, 'at', kiedy, 'start', start)), '{}') from public.kasa where kampania = p_kampania),
  'postepy', (select coalesce(jsonb_object_agg(id, jsonb_build_object('b', badacz, 's', coalesce(sesja, ''), 't', opis, 'at', kiedy)), '{}') from public.postepy where kampania = p_kampania),
  'sesje', (select coalesce(jsonb_object_agg(id, jsonb_build_object('no', nr, 'date', data, 'open', trwa, 'present', to_jsonb(obecni), 'at', kiedy)), '{}') from public.sesje where kampania = p_kampania),
  'notatki', (select coalesce(jsonb_object_agg(rodzaj || '/' || obiekt, tekst), '{}') from public.notatki where kampania = p_kampania)) $$;

create function public.oznacz_zmiane() returns trigger language plpgsql set search_path = '' as
$$ begin new.zmieniono = now(); return new; end $$;
create trigger badacze_zmiana before update on public.badacze for each row execute function public.oznacz_zmiane();

alter table public.kampanie enable row level security;
alter table public.uczestnicy enable row level security;
alter table public.badacze enable row level security;
alter table public.dostep enable row level security;
alter table public.klucze enable row level security;
alter table public.kasa enable row level security;
alter table public.postepy enable row level security;
alter table public.sesje enable row level security;
alter table public.notatki enable row level security;

revoke all on public.kampanie, public.uczestnicy, public.badacze, public.dostep, public.klucze, public.kasa, public.postepy, public.sesje, public.notatki from anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.jest_straznikiem(uuid), public.jest_uczestnikiem(uuid), public.moj_badacz(uuid, text), public.dolacz(text),
  public.dodaj_badacza(uuid, text, jsonb, jsonb), public.zmien_karte(uuid, text, jsonb), public.dopisz_kase(uuid, text, jsonb), public.klucz_karty(uuid, text), public.przejmij(text),
  public.zapisz_wpis(uuid, text, text, jsonb), public.usun_wpis(uuid, text, text), public.moja_kampania(), public.stan(uuid) to authenticated;
-- Kampanii nie da się założyć z aplikacji: robi to skrypt 02_kampania.sql.
grant select on public.kampanie to authenticated;
grant select, delete on public.uczestnicy to authenticated;
grant select, insert, update, delete on public.badacze, public.klucze, public.kasa, public.postepy, public.sesje, public.notatki to authenticated;

create policy kampanie_odczyt on public.kampanie for select to authenticated using (straznik = (select auth.uid()));
create policy uczestnicy_odczyt on public.uczestnicy for select to authenticated using (gracz = (select auth.uid()) or public.jest_straznikiem(kampania));
create policy uczestnicy_usun on public.uczestnicy for delete to authenticated using (public.jest_straznikiem(kampania));

create policy badacze_straznik on public.badacze for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
-- Gracz zapisuje kartę tylko przez funkcje dodaj_badacza i zmien_karte.
create policy badacze_gracz_odczyt on public.badacze for select to authenticated using (public.moj_badacz(kampania, id));
create policy klucze_straznik on public.klucze for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));

create policy kasa_straznik on public.kasa for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy kasa_gracz on public.kasa for select to authenticated using (public.moj_badacz(kampania, badacz));
-- Gracz może wycofać tylko własny wpis.
create policy kasa_gracz_usun on public.kasa for delete to authenticated using (autor = (select auth.uid()) and not start and public.moj_badacz(kampania, badacz));
create policy postepy_straznik on public.postepy for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy postepy_gracz on public.postepy for select to authenticated using (public.moj_badacz(kampania, badacz));
create policy sesje_straznik on public.sesje for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy notatki_straznik on public.notatki for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));

-- Zmiany docierają na żywo do otwartych aplikacji. Reguły wyżej działają też tutaj.
alter publication supabase_realtime add table public.badacze, public.kasa, public.postepy, public.sesje, public.notatki;
