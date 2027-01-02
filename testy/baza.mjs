// Próbny Postgres z tymi samymi regułami co w Supabase i z tabelą innej aplikacji obok (records).
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const J=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)?JSON.stringify(x):x;
const wez=createRequire(process.env.MODS||import.meta.url),{PGlite}=wez('@electric-sql/pglite'),{pgcrypto}=wez('@electric-sql/pglite/contrib/pgcrypto');
export const plik=n=>readFileSync(new URL('../baza/'+n,import.meta.url),'utf8');
export const U={straznik:'00000000-0000-0000-0000-000000000001',obcy:'00000000-0000-0000-0000-000000000004'};
export const K='10000000-0000-0000-0000-000000000001',KOD='tajnykod1';
/* Wszystko, co mogłoby się zmienić w cudzej aplikacji: tabele, reguły, funkcje, uprawnienia, wyzwalacze, ustawienia domyślne. */
export const odcisk=async pg=>JSON.stringify([
 (await pg.query(`select nspname,nspacl::text from pg_namespace where nspname in ('public','auth')`)).rows,
 (await pg.query(`select c.relname,c.relacl::text,c.relrowsecurity,c.relkind from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in ('public','auth') order by 1`)).rows,
 (await pg.query(`select tablename,policyname,roles::text,cmd,qual,with_check from pg_policies where schemaname='public' order by 1,2`)).rows,
 (await pg.query(`select p.proname,p.proacl::text,p.prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname not like 'kampania\\_%' order by 1`)).rows,
 (await pg.query(`select tgname,tgenabled from pg_trigger where tgrelid='public.records'::regclass order by 1`)).rows,
 (await pg.query(`select defaclnamespace::text,defaclobjtype,defaclacl::text from pg_default_acl order by 1,2`)).rows,
 (await pg.query(`select schemaname,tablename from pg_publication_tables where schemaname<>'kampania' order by 1,2`)).rows]);
export async function baza(){const pg=new PGlite({extensions:{pgcrypto}});
 await pg.exec(`create schema extensions;create extension pgcrypto schema extensions;create role anon;create role authenticated;grant usage on schema extensions to anon,authenticated;create schema auth;create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
 grant usage on schema auth,public to anon,authenticated;create publication supabase_realtime;
 alter default privileges in schema public grant all on tables to anon,authenticated;alter default privileges in schema public grant all on functions to anon,authenticated;
 create table public.records(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid(),data jsonb,updated_at timestamptz default now());
 alter table public.records enable row level security;create policy "own records" on public.records for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
 create function public.records_touch() returns trigger language plpgsql as $$begin new.updated_at=now();return new;end$$;
 create trigger records_touch before update on public.records for each row execute function public.records_touch();alter publication supabase_realtime add table public.records;`);
 for(const id of Object.values(U))await pg.query('insert into auth.users values($1,$2)',[id,id+'@x']);
 await pg.query(`insert into public.records(user_id,data) values($1,'{"kawa":1}')`,[U.obcy]);
 const przed=await odcisk(pg);await pg.exec(plik('01_schemat.sql'));await pg.exec(plik('03_zbiory.sql'));await pg.exec(plik('04_szkice.sql'));await pg.exec(plik('05_karta_w_sesji.sql'));await pg.exec(plik('06_przekazywanie.sql'));await pg.exec(plik('07_znajomosci_i_mapa.sql'));await pg.exec(plik('08_zabieranie.sql'));await pg.exec(plik('09_dlugie_teksty.sql'));await pg.exec(plik('10_powrot_do_kreatora.sql'));await pg.exec(plik('11_arkusz.sql'));
 await pg.query('insert into kampania.kampanie values($1,$2,$3,$4)',[K,'Próba',U.straznik,KOD]);
 const jako=(uid,sql,p=[])=>pg.transaction(async t=>{await t.query(`select set_config('app.uid',$1,true)`,[uid||'']);await t.exec('set local role '+(uid?'authenticated':'anon'));return (await t.query(sql,p.map(J)))});
 return{pg,jako,przed}}
