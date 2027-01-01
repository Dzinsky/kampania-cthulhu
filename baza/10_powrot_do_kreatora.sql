-- Powrót gotowej postaci do Kreatora: baza pamięta wybory z tworzenia i pozwala graczowi zatwierdzić tę samą kartę jeszcze raz.
-- Uruchom po 09_dlugie_teksty.sql. Skrypt tylko dodaje: jedną tabelę w schemacie „kampania” i trzy funkcje.
begin;
create table kampania.kreator (
  kampania uuid not null, badacz text not null,
  wersja int not null default 1,
  dane jsonb not null check (jsonb_typeof(dane) = 'object' and length(dane::text) < 1000000),
  primary key (kampania, badacz),
  foreign key (kampania, badacz) references kampania.badacze(kampania, id) on delete cascade
);
alter table kampania.kreator enable row level security;
revoke all on kampania.kreator from public, anon, authenticated;
-- karty założone wcześniej: wybory ostatniej postaci są jeszcze przy szkicu gracza
insert into kampania.kreator (kampania, badacz, dane) select b.kampania, b.id, s.poprzedni
  from kampania.szkice s join kampania.badacze b on b.gracz = s.gracz and b.id = s.poprzedni->>'id';

-- Postać, która już grała: zakupów na start i gotówki Kreator wtedy nie rusza.
create function kampania.grala(k uuid, b text) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from kampania.sesje s where s.kampania = k and b = any(s.obecni))
  or exists (select 1 from kampania.kasa w where w.kampania = k and w.badacz = b and not w.start) $$;

-- Wybory z Kreatora dla własnej karty. Karty sprzed tej zmiany mogą mieć je jeszcze w ostatnim szkicu gracza.
create function public.kampania_kreator(p_zeton text, p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); r kampania.kreator; s jsonb;
begin
  if g.id is null then return '{"blad":"sesja"}'; end if;
  if not exists (select 1 from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  select * into r from kampania.kreator where kampania = g.kampania and badacz = p_id;
  s := r.dane;
  if s is null then
    select x.o into s from kampania.szkice z, lateral (values (1, z.dane), (2, z.poprzedni)) x(i, o)
      where z.gracz = g.id and x.o->>'id' = p_id and not x.o ? 'od' order by x.i limit 1;
  end if;
  return jsonb_build_object('wersja', coalesce(r.wersja, 0), 'szkic', s, 'grala', kampania.grala(g.kampania, p_id));
end $$;

-- Ponowne zatwierdzenie tej samej karty. Zmienia tylko podane pola, a p_kasa to różnica w pieniądzach na start, w centach.
-- Gdy wersja się nie zgadza, nic się nie dzieje, więc powtórzenie po zerwanym połączeniu niczego nie doliczy drugi raz.
create function public.kampania_zatwierdz(p_zeton text, p_id text, p_szkic jsonb, p_wersja int, p_zmiany jsonb, p_kasa bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); b kampania.badacze; w kampania.kasa; byla int;
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  select * into b from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id for update;
  if b.id is null then raise exception 'nie ma karty'; end if;
  if jsonb_typeof(p_zmiany) is distinct from 'object' or p_szkic->>'id' is distinct from p_id then raise exception 'zły zapis'; end if;
  if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','sex','born','bplace','age','occ','ch','ch0','kor','wiekOd','hp','hpM','san','mp','mpM','mov','db','bld','skills','items','story'))
    or (p_zmiany ? 'kor' and p_zmiany->'kor' <> 'false') then raise exception 'niedozwolone pole'; end if;
  select wersja into byla from kampania.kreator where kampania = g.kampania and badacz = p_id;
  if coalesce(byla, 0) <> p_wersja then return '{"inna":true}'; end if;
  if kampania.grala(g.kampania, p_id) then p_zmiany := p_zmiany - 'items'; p_kasa := 0; end if;
  update kampania.badacze set karta = b.karta || p_zmiany
    || case when p_zmiany ? 'items' then jsonb_build_object('items', kampania.scal(b.karta->>'items', p_zmiany->>'items', kampania.zamkniete(g.kampania, p_id))) else '{}' end
    || case when jsonb_typeof(p_zmiany->'skills') = 'array' and jsonb_typeof(b.karta->'skills') = 'array' then jsonb_build_object('skills',
    (select coalesce(jsonb_agg(case when jsonb_typeof(s) = 'object' then s || jsonb_build_object('t', exists (select 1 from jsonb_array_elements(b.karta->'skills') o where o->>'n' = s->>'n' and o->>'t' = 'true')) else s end order by i), '[]')
     from jsonb_array_elements(p_zmiany->'skills') with ordinality x(s, i))) else '{}' end
    where kampania = g.kampania and id = p_id;
  if coalesce(p_kasa, 0) <> 0 then
    select * into w from kampania.kasa where kampania = g.kampania and badacz = p_id and start order by kiedy limit 1;
    if coalesce(w.kwota, 0) + p_kasa < 0 or p_kasa > 100000 then raise exception 'zła kwota'; end if;
    if w.id is null then
      insert into kampania.kasa (kampania, id, badacz, kwota, opis, kiedy, start, gracza)
        values (g.kampania, gen_random_uuid()::text, p_id, p_kasa, 'Na start', (extract(epoch from now()) * 1000)::bigint, true, true);
    elsif w.kwota + p_kasa = 0 then delete from kampania.kasa where kampania = g.kampania and id = w.id;
    else update kampania.kasa set kwota = kwota + p_kasa where kampania = g.kampania and id = w.id; end if;
  end if;
  insert into kampania.kreator (kampania, badacz, dane) values (g.kampania, p_id, p_szkic)
    on conflict (kampania, badacz) do update set dane = excluded.dane, wersja = kampania.kreator.wersja + 1;
  return '{"ok":true}';
end $$;
revoke all on function kampania.grala(uuid, text), public.kampania_kreator(text, text), public.kampania_zatwierdz(text, text, jsonb, int, jsonb, bigint) from public, anon, authenticated;
grant execute on function public.kampania_kreator(text, text), public.kampania_zatwierdz(text, text, jsonb, int, jsonb, bigint) to anon, authenticated;
commit;
