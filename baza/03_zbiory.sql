-- Zbiory Strażnika: NPC, potwory, cennik, scenariusze i walki, tajne informacje o badaczach, zakupy.
-- Uruchom po 01_schemat.sql. Skrypt tylko dodaje: jedną tabelę w schemacie „kampania” i trzy funkcje public.kampania_zbior*.
-- Nie zmienia istniejących tabel, funkcji ani danych. Gracze (rola anon) nie mają do niczego stąd dostępu.
-- `rodzaj` jest dowolnym krótkim słowem, więc nowy zbiór w aplikacji nie wymaga zmiany bazy.
begin;
create table kampania.zbiory (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  rodzaj text not null check (rodzaj ~ '^[a-z]{2,20}$'),
  id text not null check (length(id) between 1 and 60),
  dane jsonb not null check (jsonb_typeof(dane) = 'object' and length(dane::text) < 200000),
  primary key (kampania, rodzaj, id)
);
alter table kampania.zbiory enable row level security;
create policy straznik on kampania.zbiory for all to authenticated using (kampania.jest_straznikiem(kampania)) with check (kampania.jest_straznikiem(kampania));
revoke all on kampania.zbiory from public, anon, authenticated;
grant select, insert, update, delete on kampania.zbiory to authenticated;

-- Funkcje działają z uprawnieniami wołającego, więc pilnuje ich reguła wyżej.
create function public.kampania_zbiory(p_kampania uuid) returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(rodzaj, wpisy), '{}') from
    (select rodzaj, jsonb_object_agg(id, dane) wpisy from kampania.zbiory where kampania = p_kampania group by rodzaj) x $$;
create function public.kampania_zbior_zapisz(p_kampania uuid, p_rodzaj text, p_id text, d jsonb) returns void
language sql set search_path = '' as $$
  insert into kampania.zbiory (kampania, rodzaj, id, dane) values (p_kampania, p_rodzaj, p_id, d)
  on conflict (kampania, rodzaj, id) do update set dane = excluded.dane $$;
create function public.kampania_zbior_usun(p_kampania uuid, p_rodzaj text, p_id text) returns void
language sql set search_path = '' as $$
  delete from kampania.zbiory where kampania = p_kampania and rodzaj = p_rodzaj and id = p_id $$;
revoke all on function public.kampania_zbiory(uuid), public.kampania_zbior_zapisz(uuid, text, text, jsonb), public.kampania_zbior_usun(uuid, text, text) from public, anon, authenticated;
grant execute on function public.kampania_zbiory(uuid), public.kampania_zbior_zapisz(uuid, text, text, jsonb), public.kampania_zbior_usun(uuid, text, text) to authenticated;

alter publication supabase_realtime add table kampania.zbiory;
commit;
