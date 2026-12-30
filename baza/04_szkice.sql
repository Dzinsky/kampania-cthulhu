-- Niedokończone postacie z Kreatora: jeden szkic na gracza, dostępny na każdym telefonie po zalogowaniu.
-- Uruchom po 01_schemat.sql. Skrypt tylko dodaje: jedną tabelę w schemacie „kampania” i trzy funkcje public.kampania_szkic*.
-- Nie zmienia istniejących tabel, funkcji ani danych.
begin;
create table kampania.szkice (
  gracz uuid primary key references kampania.gracze(id) on delete cascade,
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  wersja int not null default 1,
  dane jsonb not null check (jsonb_typeof(dane) = 'object' and length(dane::text) < 60000),
  poprzedni jsonb,                               -- ostatnia zastąpiona postać, na wypadek pomyłki
  kiedy timestamptz not null default now()
);
-- Strażnik tylko czyta szkice swojej kampanii. Gracze mają wyłącznie dwie funkcje niżej.
alter table kampania.szkice enable row level security;
create policy straznik on kampania.szkice for select to authenticated using (kampania.jest_straznikiem(kampania));
revoke all on kampania.szkice from public, anon, authenticated;
grant select (gracz, kampania, wersja, dane, kiedy) on kampania.szkice to authenticated;

-- Szkic zalogowanego gracza. Gdy telefon ma już tę wersję, wraca sam jej numer.
create function public.kampania_szkic(p_zeton text, p_wersja int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); s kampania.szkice;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  select * into s from kampania.szkice where gracz = g.id;
  if s.gracz is null then return '{"wersja":0}'; end if;
  return jsonb_build_object('wersja', s.wersja) || case when s.wersja = p_wersja then '{}' else jsonb_build_object('dane', s.dane, 'kiedy', s.kiedy) end;
end $$;

-- Zapis udaje się tylko wtedy, gdy telefon zna ostatnią wersję, więc dwa urządzenia nie nadpiszą się po cichu.
create function public.kampania_szkic_zapisz(p_zeton text, p_dane jsonb, p_wersja int, p_kopia boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); w int;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  if p_wersja = 0 then
    insert into kampania.szkice (gracz, kampania, dane) values (g.id, g.kampania, p_dane) on conflict do nothing returning wersja into w;
  else
    update kampania.szkice s set dane = p_dane, wersja = s.wersja + 1, kiedy = now(),
      poprzedni = case when p_kopia or s.dane->>'id' is distinct from p_dane->>'id' then s.dane else s.poprzedni end
      where s.gracz = g.id and s.wersja = p_wersja returning s.wersja into w;
  end if;
  return case when w is null then '{"inna":true}' else jsonb_build_object('wersja', w) end;
end $$;

-- Podgląd dla Strażnika: tylko postacie, w których gracz już coś wybrał (pole „pod” układa Kreator).
create function public.kampania_szkice(p_kampania uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(gracz, jsonb_build_object('pod', dane->'pod', 'kiedy', kiedy)), '{}') from kampania.szkice
  where kampania = p_kampania and jsonb_typeof(dane->'pod') = 'object' $$;
revoke all on function public.kampania_szkic(text, int), public.kampania_szkic_zapisz(text, jsonb, int, boolean), public.kampania_szkice(uuid) from public, anon, authenticated;
grant execute on function public.kampania_szkic(text, int), public.kampania_szkic_zapisz(text, jsonb, int, boolean) to anon, authenticated;
grant execute on function public.kampania_szkice(uuid) to authenticated;

alter publication supabase_realtime add table kampania.szkice;
commit;
