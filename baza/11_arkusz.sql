-- Pusty arkusz postaci do druku, dwie strony jako obrazy. Skrypt tylko dodaje: tabelę i dwie funkcje do czytania.
-- Uruchom po 10_powrot_do_kreatora.sql. Obrazów nie ma w repozytorium, bo to skan z podręcznika. Wgrywa się je osobno:
-- insert into kampania.arkusz values ('<id kampanii>', 1, 'data:image/jpeg;base64,…'), ('<id kampanii>', 2, 'data:image/jpeg;base64,…');
begin;
create table kampania.arkusz (
  kampania uuid not null references kampania.kampanie(id) on delete cascade,
  strona int not null check (strona in (1, 2)),
  dane text not null check (length(dane) < 3000000 and dane ~ '^data:image/(jpeg|webp|png);base64,'),
  primary key (kampania, strona)
);
alter table kampania.arkusz enable row level security;
revoke all on kampania.arkusz from public, anon, authenticated;
-- Gracz z ważnym żetonem i Strażnik swojej kampanii. Nikt inny, także bez logowania.
create function public.kampania_arkusz(p_zeton text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  return (select jsonb_agg(dane order by strona) from kampania.arkusz where kampania = g.kampania);
end $$;
create function public.kampania_arkusz_s(p_kampania uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not kampania.jest_straznikiem(p_kampania) then raise exception 'brak dostępu'; end if;
  return (select jsonb_agg(dane order by strona) from kampania.arkusz where kampania = p_kampania);
end $$;
revoke all on function public.kampania_arkusz(text), public.kampania_arkusz_s(uuid) from public, anon, authenticated;
grant execute on function public.kampania_arkusz(text) to anon, authenticated;
grant execute on function public.kampania_arkusz_s(uuid) to authenticated;
commit;
