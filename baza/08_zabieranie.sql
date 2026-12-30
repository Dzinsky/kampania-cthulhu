-- Przeszukiwanie z zabieraniem: gracz bierze do plecaka tylko to, co Strażnik mu udostępnił (zbiór „przeszukanie”), i tylko w trwającej sesji.
-- Każde zabranie dopisuje się do pola w: {n = cały zapis przedmiotu, q = ile, m = schowek, z którego zniknął}. Widzi je tylko Strażnik i może cofnąć w Notesie.
-- Uruchom po 07_znajomosci_i_mapa.sql.
begin;
-- Pierwszy przedmiot o tej nazwie, którego starcza, z plecaka albo ze schowka. Bez wyniku, gdy go nie ma.
create or replace function kampania.wyjmij(items text, rzecz text, q int, out po text, out cale text, out skad text) language plpgsql immutable set search_path = '' as $$
declare o text[] := '{}'; x text; h text; m text[]; n int; z text; gdzie text := '';
begin
  foreach x in array string_to_array(replace(coalesce(items, ''), E'\r', ''), E'\n') loop
    x := btrim(x); continue when x = ''; h := substring(x from '^\[(.+)\]$');
    if h is not null then gdzie := btrim(h);
    elsif cale is null and x !~* '^Pieniądze:\s*\d' then
      m := regexp_match(x, '^(\d{1,4})\s*[×x]\s+(.+)$', 'i'); n := 1; z := x;
      if m is not null and m[1]::int > 0 then n := m[1]::int; z := m[2]; end if;
      if lower(btrim(split_part(z, ' | ', 1))) = lower(btrim(rzecz)) and n >= q then
        cale := z; skad := gdzie; n := n - q; continue when n = 0;
        x := case when n > 1 then n || ' × ' || z else upper(left(z, 1)) || substr(z, 2) end;
      end if;
    end if;
    o := array_append(o, x);
  end loop;
  po := array_to_string(o, E'\n');
end $$;

create or replace function public.kampania_wez(p_zeton text, p_id text, p_czyj text, p_rzecz text, p_ile int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g kampania.gracze := kampania.kto(p_zeton); q record; r record;
begin
  if g.id is null then raise exception 'brak sesji'; end if;
  if p_id = p_czyj or p_ile is null or p_ile not between 1 and 9999 or coalesce(btrim(p_rzecz), '') = '' then return '{"blad":"brak"}'; end if;
  perform 1 from kampania.badacze where kampania = g.kampania and id in (p_id, p_czyj) order by id for update;
  if not exists (select 1 from kampania.badacze where kampania = g.kampania and id = p_id and gracz = g.id) then raise exception 'nie ma karty'; end if;
  select z.id, z.dane into q from kampania.zbiory z join kampania.sesje s on s.kampania = z.kampania and s.id = z.dane->>'s' and s.trwa and p_id = any(s.obecni)
    where z.kampania = g.kampania and z.rodzaj = 'przeszukanie' and z.dane->>'kto' = p_id and z.dane->>'czyj' = p_czyj for update of z;
  if not found or not exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(q.dane->'l') = 'array' then q.dane->'l' else '[]' end) v where lower(btrim(v)) = lower(btrim(p_rzecz))) then return '{"blad":"koniec"}'; end if;
  select w.* into r from kampania.badacze b, kampania.wyjmij(b.karta->>'items', p_rzecz, p_ile) w where b.kampania = g.kampania and b.id = p_czyj;
  if r.cale is null then return '{"blad":"brak"}'; end if;
  update kampania.badacze set karta = karta || jsonb_build_object('items', r.po) where kampania = g.kampania and id = p_czyj;
  update kampania.badacze set karta = karta || jsonb_build_object('items', kampania.przeloz(karta->>'items', r.cale, p_ile)) where kampania = g.kampania and id = p_id;
  update kampania.zbiory set dane = dane || jsonb_build_object('w', case when jsonb_typeof(dane->'w') = 'array' then dane->'w' else '[]' end || jsonb_build_object('n', r.cale, 'q', p_ile, 'm', r.skad))
    where kampania = g.kampania and rodzaj = 'przeszukanie' and id = q.id;
  return '{"ok":true}';
end $$;
revoke all on function kampania.wyjmij(text, text, int), public.kampania_wez(text, text, text, text, int) from public, anon, authenticated;
grant execute on function public.kampania_wez(text, text, text, text, int) to anon, authenticated;
commit;
