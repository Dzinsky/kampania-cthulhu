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
  gracz uuid references auth.users(id) on delete set null,
  status text not null default 'przyjety' check (status in ('oddany','przyjety')),
  karta jsonb not null check (jsonb_typeof(karta) = 'object' and length(karta::text) < 60000),
  zmieniono timestamptz not null default now(),
  primary key (kampania, id)
);
create index on public.badacze (gracz);
create table public.kasa (
  kampania uuid not null, id text not null, badacz text not null, sesja text,
  kwota bigint not null check (kwota <> 0),   -- w setnych częściach, bez zaokrągleń
  opis text not null default '', kiedy bigint not null,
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
$$ select exists (select 1 from public.badacze where kampania = k and id = b and gracz = (select auth.uid())) $$;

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

create function public.oznacz_zmiane() returns trigger language plpgsql set search_path = '' as
$$ begin new.zmieniono = now(); return new; end $$;
create trigger badacze_zmiana before update on public.badacze for each row execute function public.oznacz_zmiane();

alter table public.kampanie enable row level security;
alter table public.uczestnicy enable row level security;
alter table public.badacze enable row level security;
alter table public.kasa enable row level security;
alter table public.postepy enable row level security;
alter table public.sesje enable row level security;
alter table public.notatki enable row level security;

revoke all on public.kampanie, public.uczestnicy, public.badacze, public.kasa, public.postepy, public.sesje, public.notatki from anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.jest_straznikiem(uuid), public.jest_uczestnikiem(uuid), public.moj_badacz(uuid, text), public.dolacz(text) to authenticated;
-- Kampanii nie da się założyć z aplikacji: robi to skrypt 02_kampania.sql.
grant select on public.kampanie to authenticated;
grant select, delete on public.uczestnicy to authenticated;
grant select, insert, update, delete on public.badacze, public.kasa, public.postepy, public.sesje, public.notatki to authenticated;

create policy kampanie_odczyt on public.kampanie for select to authenticated using (straznik = (select auth.uid()));
create policy uczestnicy_odczyt on public.uczestnicy for select to authenticated using (gracz = (select auth.uid()) or public.jest_straznikiem(kampania));
create policy uczestnicy_usun on public.uczestnicy for delete to authenticated using (public.jest_straznikiem(kampania));

create policy badacze_straznik on public.badacze for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy badacze_gracz_odczyt on public.badacze for select to authenticated using (gracz = (select auth.uid()));
create policy badacze_gracz_nowy on public.badacze for insert to authenticated with check (gracz = (select auth.uid()) and status = 'oddany' and public.jest_uczestnikiem(kampania));
-- Gracz poprawia postać tylko do chwili, gdy Strażnik ją przyjmie.
create policy badacze_gracz_zmiana on public.badacze for update to authenticated using (gracz = (select auth.uid()) and status = 'oddany') with check (gracz = (select auth.uid()) and status = 'oddany' and public.jest_uczestnikiem(kampania));

create policy kasa_straznik on public.kasa for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy kasa_gracz on public.kasa for select to authenticated using (public.moj_badacz(kampania, badacz));
create policy postepy_straznik on public.postepy for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy postepy_gracz on public.postepy for select to authenticated using (public.moj_badacz(kampania, badacz));
create policy sesje_straznik on public.sesje for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));
create policy notatki_straznik on public.notatki for all to authenticated using (public.jest_straznikiem(kampania)) with check (public.jest_straznikiem(kampania));

-- Zmiany docierają na żywo do otwartej aplikacji Strażnika.
alter publication supabase_realtime add table public.badacze, public.kasa, public.postepy, public.sesje, public.notatki;
