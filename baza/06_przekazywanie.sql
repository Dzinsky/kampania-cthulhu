-- Rzeczy między badaczami w trakcie sesji: gracz oddaje swoją rzecz innemu, a Strażnik pokazuje jednemu badaczowi
-- wybrane rzeczy drugiego (zbiór „przeszukanie”: s = sesja, kto = patrzący, czyj = właściciel, l = nazwy rzeczy).
-- Schowki zamknięte przez Strażnika (zbiór „schowki”: id = badacz, l = nazwy): gracz widzi samą nazwę, zawartość nie wychodzi z bazy.
-- Kwotę gracz widzi, gdy jest aktualna: poza sesją, jeśli Strażnik jej nie odłożył (zbiór „zalegle”), a na sesji, jeśli jest śledzona.
-- Zaległą gotówkę i rozwój gracz może wpisać sam, ale to tylko zgłoszenie (zbiór „zgloszenia”): kartę zmienia dopiero Strażnik.
-- Uruchom po 05_karta_w_sesji.sql. Skrypt nie zmienia tabel ani danych: podmienia kampania_karty i kampania_zmien i dodaje trzy funkcje graczy.
begin;
create function kampania.imie(karta jsonb) returns text language sql immutable set search_path = '' as
$$ select coalesce(nullif(btrim(karta#>>'{story,przydomek}'), ''), nullif(split_part(btrim(karta->>'name'), ' ', 1), ''), 'Bez imienia') $$;
-- Rzeczy z ekwipunku, z plecaka i schowków, bez nazw schowków, pieniędzy i statystyk broni.
create function kampania.spis(items text) returns table (nr bigint, ile int, nazwa text) language sql immutable set search_path = '' as $$
  select i, case when m is null or m[1]::int = 0 then 1 else m[1]::int end, btrim(split_part(case when m is null or m[1]::int = 0 then w else m[2] end, ' | ', 1))
  from (select i, btrim(x) w, regexp_match(btrim(x), '^(\d{1,4})\s*[×x]\s+(.+)$', 'i') m from regexp_split_to_table(coalesce(items, ''), '\n') with ordinality t(x, i)) q
  where w <> '' and w !~ '^\[.+\]$' and w !~* '^Pieniądze:\s*\d' $$;
-- Dodaje sztuki rzeczy do plecaka albo je zabiera (q < 0). Null, gdy nie ma tylu, ile trzeba zabrać.
create function kampania.przeloz(items text, rzecz text, q int) returns text language plpgsql immutable set search_path = '' as $$
declare o text[] := '{}'; x text; h text; m text[]; n int; z text; plecak boolean := true; gotowe boolean := false;
  nowa text := case when q > 1 then q || ' × ' || rzecz else upper(left(rzecz, 1)) || substr(rzecz, 2) end;
begin
  foreach x in array string_to_array(replace(coalesce(items, ''), E'\r', ''), E'\n') loop
    x := btrim(x); continue when x = ''; h := substring(x from '^\[(.+)\]$');
    if h is not null then
      plecak := lower(btrim(h)) in ('przy sobie', 'plecak', 'schowek');
      if not plecak and q > 0 and not gotowe then o := array_append(o, nowa); gotowe := true; end if;
    elsif plecak and not gotowe then
      m := regexp_match(x, '^(\d{1,4})\s*[×x]\s+(.+)$', 'i'); n := 1; z := x;
      if m is not null and m[1]::int > 0 then n := m[1]::int; z := m[2]; end if;
      if lower(z) = lower(rzecz) then
        gotowe := true; n := n + q;
        if n < 0 then return null; end if;
        continue when n = 0;
        x := case when n > 1 then n || ' × ' || z else upper(left(z, 1)) || substr(z, 2) end;
      end if;
    end if;
    o := array_append(o, x);
  end loop;
  if not gotowe then
    if q < 0 then return null; end if;
    o := array_append(o, nowa);
  end if;
  return array_to_string(o, E'\n');
end $$;

create function kampania.zamkniete(k uuid, b text) returns text[] language sql stable set search_path = '' as
$$ select coalesce(array_agg(lower(btrim(v))), '{}') from kampania.zbiory z, jsonb_array_elements_text(case when jsonb_typeof(z.dane->'l') = 'array' then z.dane->'l' else '[]' end) v
  where z.kampania = k and z.rodzaj = 'schowki' and z.id = b $$;
-- Dzieli ekwipunek na to, co gracz widzi, i zawartość zamkniętych schowków; centy = pieniądze w zamkniętych.
create function kampania.podziel(items text, zam text[], out widok text, out reszta jsonb, out centy bigint) language plpgsql immutable set search_path = '' as $$
declare o text[] := '{}'; x text; h text; k text := ''; m text[];
begin
  reszta := '{}'; centy := 0; widok := coalesce(items, '');
  if cardinality(zam) = 0 then return; end if;
  foreach x in array string_to_array(widok, E'\n') loop
    h := btrim(substring(btrim(x, E' \r\t') from '^\[(.+)\]$'));
    if h is not null then
      k := case when lower(h) = any(zam) then lower(h) else '' end;
      if k <> '' and not reszta ? k then reszta := reszta || jsonb_build_object(k, jsonb_build_object('n', h, 'l', '[]'::jsonb)); end if;
    elsif k <> '' then
      if btrim(x, E' \r\t') <> '' then
        reszta := jsonb_set(reszta, array[k, 'l'], reszta#>array[k, 'l'] || to_jsonb(btrim(x, E' \r\t')));
        m := regexp_match(btrim(x, E' \r\t'), '^Pieniądze:\s*(\d{1,7})(?:[,.](\d{2}))?\s*\$?$', 'i');
        if m is not null then centy := centy + m[1]::bigint * 100 + coalesce(m[2], '0')::int; end if;
      end if;
      continue;
    end if;
    o := array_append(o, x);
  end loop;
  widok := array_to_string(o, E'\n');
end $$;
-- Ekwipunek przysłany przez gracza z dołożoną na miejsce zawartością zamkniętych schowków.
create function kampania.scal(stare text, nowe text, zam text[]) returns text language plpgsql immutable set search_path = '' as $$
declare r jsonb; o text[] := '{}'; x text; h text; k text;
begin
  if cardinality(zam) = 0 then return coalesce(nowe, ''); end if;
  r := (kampania.podziel(stare, zam)).reszta;
  foreach x in array string_to_array((kampania.podziel(nowe, zam)).widok, E'\n') loop
    o := array_append(o, x); h := lower(btrim(substring(btrim(x, E' \r\t') from '^\[(.+)\]$')));
    if h is not null and r ? h then o := o || array(select jsonb_array_elements_text(r#>array[h, 'l'])); r := r - h; end if;
  end loop;
  for k in select jsonb_object_keys(r) loop o := o || ('[' || (r#>>array[k, 'n']) || ']') || array(select jsonb_array_elements_text(r#>array[k, 'l'])); end loop;
  return array_to_string(o, E'\n');
end $$;
-- Co zostało po sesji: k = gotówka, r = rozwój. Tak samo liczy to Notes.
create function kampania.zaleglosci(k uuid, b text, karta jsonb) returns text[] language sql stable set search_path = '' as $$
  select coalesce((select array_remove(array[case when z.dane->>'k' = 'odl' then 'k' end, case when z.dane->>'r' = 'odl' and exists
    (select 1 from jsonb_array_elements(case when jsonb_typeof(karta->'skills') = 'array' then karta->'skills' else '[]' end) s where s->>'t' = 'true' and s->>'n' not in ('Majętność', 'Mity Cthulhu')) then 'r' end], null)
   from kampania.zbiory z where z.kampania = k and z.rodzaj = 'zalegle' and z.id = b), '{}') $$;

-- „obok”: komu można coś dać, same imiona. „szuka”: tylko rzeczy udostępnione przez Strażnika. Właściciel nic o tym nie dostaje.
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
    'szuka', (select coalesce(jsonb_agg(jsonb_build_object('imie', kampania.imie(o.karta), 'l',
        (select coalesce(jsonb_agg(jsonb_build_array(p.ile, p.nazwa) order by p.nr), '[]') from kampania.spis(o.karta->>'items') p
         where jsonb_typeof(q.dane->'l') = 'array' and exists (select 1 from jsonb_array_elements_text(q.dane->'l') v where lower(v) = lower(p.nazwa)))) order by q.id), '[]')
     from kampania.sesje s join kampania.zbiory q on q.kampania = s.kampania and q.rodzaj = 'przeszukanie' and q.dane->>'s' = s.id and q.dane->>'kto' = b.id
       join kampania.badacze o on o.kampania = s.kampania and o.id = q.dane->>'czyj' and o.id <> b.id
     where s.kampania = b.kampania and s.trwa and b.id = any(s.obecni)))), '{}')
  into r from (select a.*, c.*, p.widok, p.centy, case when c.gra then c.got else not 'k' = any(c.zal) end gw from kampania.badacze a
    cross join lateral (select kampania.gra(a.kampania, a.id) gra, kampania.gotowka(a.kampania, a.id) got, kampania.zamkniete(a.kampania, a.id) zam, kampania.zaleglosci(a.kampania, a.id, a.karta) zal) c
    cross join lateral kampania.podziel(a.karta->>'items', c.zam) p where a.gracz = g.id) b;
  z := md5(r::text);
  return case when z = p_znak then jsonb_build_object('znak', z) else jsonb_build_object('znak', z, 'karty', r) end;
end $$;

-- Jak w 05, ale ekwipunek od gracza nie rusza zawartości zamkniętych schowków.
create or replace function public.kampania_zmien(p_zeton text, p_id text, p_zmiany jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton);
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if jsonb_typeof(p_zmiany) is distinct from 'object' then raise exception 'zły zapis'; end if;
  if exists (select 1 from jsonb_object_keys(p_zmiany) k where k not in ('name','player','ch','hp','hpM','san','luck','mov','db','bld','skills','items','story','zapiski')) then raise exception 'niedozwolone pole'; end if;
  if p_zmiany ? 'items' and not kampania.gra(g.kampania, p_id) then p_zmiany := p_zmiany - 'items'; end if;
  update kampania.badacze b set karta = b.karta || p_zmiany
    || case when p_zmiany ? 'items' then jsonb_build_object('items', kampania.scal(b.karta->>'items', p_zmiany->>'items', kampania.zamkniete(b.kampania, b.id))) else '{}' end
    || case when jsonb_typeof(p_zmiany->'skills') = 'array' and jsonb_typeof(b.karta->'skills') = 'array' then jsonb_build_object('skills',
    (select coalesce(jsonb_agg(case when jsonb_typeof(s) = 'object' then s || jsonb_build_object('t', exists (select 1 from jsonb_array_elements(b.karta->'skills') o where o->>'n' = s->>'n' and o->>'t' = 'true')) else s end order by i), '[]')
     from jsonb_array_elements(p_zmiany->'skills') with ordinality x(s, i))) else '{}' end
    where b.id = p_id and b.gracz = g.id;
  if not found then raise exception 'nie ma karty'; end if;
end $$;

-- Zapis ekwipunku udaje się tylko wtedy, gdy telefon znał ostatni stan, więc nie skasuje rzeczy dostanej przed chwilą.
create function public.kampania_rzeczy(p_zeton text, p_id text, p_items text, p_byly text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); zam text[];
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if not exists (select 1 from kampania.badacze where id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  if not kampania.gra(g.kampania, p_id) then return false; end if;
  zam := kampania.zamkniete(g.kampania, p_id);
  -- do zamkniętego schowka nic się nie włoży
  if (kampania.podziel(p_items, zam)).widok <> coalesce(p_items, '') then return false; end if;
  update kampania.badacze set karta = karta || jsonb_build_object('items', kampania.scal(karta->>'items', p_items, zam))
    where id = p_id and gracz = g.id and (kampania.podziel(karta->>'items', zam)).widok in (coalesce(p_byly, ''), coalesce(p_items, ''));
  return found;
end $$;

-- Gracz oddaje rzecz z plecaka obecnemu badaczowi. W drugą stronę się nie da.
create function public.kampania_daj(p_zeton text, p_id text, p_komu text, p_rzecz text, p_ile int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); moje text; po text;
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if p_id = p_komu or p_ile is null or p_ile not between 1 and 9999 or coalesce(btrim(p_rzecz), '') = '' then return '{"blad":"brak"}'; end if;
  if not kampania.gra(g.kampania, p_id) or not kampania.gra(g.kampania, p_komu) then return '{"blad":"sesja"}'; end if;
  perform 1 from kampania.badacze where kampania = g.kampania and id in (p_id, p_komu) order by id for update;
  select karta->>'items' into moje from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id;
  if not found then raise exception 'nie ma karty'; end if;
  po := kampania.przeloz(moje, btrim(p_rzecz), -p_ile);
  if po is null then return '{"blad":"brak"}'; end if;
  update kampania.badacze set karta = karta || jsonb_build_object('items', po) where kampania = g.kampania and id = p_id;
  update kampania.badacze set karta = karta || jsonb_build_object('items', kampania.przeloz(karta->>'items', btrim(p_rzecz), p_ile)) where kampania = g.kampania and id = p_komu;
  return '{"ok":true}';
end $$;
-- k: {"c": centy przy sobie}, r: {umiejętność: o ile wzrosła}; tylko to, co naprawdę zaległe, i tylko poza sesją.
create function public.kampania_nadrob(p_zeton text, p_id text, p_co text, p_dane jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); b kampania.badacze; ses text; w jsonb;
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  select * into b from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id for update;
  if not found then raise exception 'nie ma karty'; end if;
  if kampania.gra(g.kampania, p_id) or not coalesce(p_co = any(kampania.zaleglosci(g.kampania, p_id, b.karta)), false) or jsonb_typeof(p_dane) is distinct from 'object' then return false; end if;
  if p_co = 'k' then
    if coalesce(p_dane->>'c', '') !~ '^\d{1,9}$' then return false; end if;
    w := jsonb_build_object('c', (p_dane->>'c')::int);
  else
    select coalesce(jsonb_object_agg(s->>'n', (p_dane->>(s->>'n'))::int), '{}') into w from jsonb_array_elements(b.karta->'skills') s
      where s->>'t' = 'true' and s->>'n' not in ('Majętność', 'Mity Cthulhu') and p_dane->>(s->>'n') ~ '^\d{1,2}$';
  end if;
  select dane->>'s' into ses from kampania.zbiory where kampania = g.kampania and rodzaj = 'zalegle' and id = p_id;
  insert into kampania.zbiory as t (kampania, rodzaj, id, dane) values (g.kampania, 'zgloszenia', p_id, jsonb_build_object('s', ses, p_co, w))
    on conflict (kampania, rodzaj, id) do update set dane = case when t.dane->>'s' = ses
      then t.dane || jsonb_build_object(p_co, w, 'odr', (select coalesce(jsonb_agg(v), '[]') from jsonb_array_elements(case when jsonb_typeof(t.dane->'odr') = 'array' then t.dane->'odr' else '[]' end) v where v <> to_jsonb(p_co)))
      else excluded.dane end;
  return true;
end $$;
revoke all on function kampania.zamkniete(uuid, text), kampania.podziel(text, text[]), kampania.scal(text, text, text[]), kampania.zaleglosci(uuid, text, jsonb), kampania.imie(jsonb), kampania.spis(text), kampania.przeloz(text, text, int), public.kampania_rzeczy(text, text, text, text), public.kampania_daj(text, text, text, text, int), public.kampania_nadrob(text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.kampania_rzeczy(text, text, text, text), public.kampania_daj(text, text, text, text, int), public.kampania_nadrob(text, text, text, jsonb) to anon, authenticated;
commit;
