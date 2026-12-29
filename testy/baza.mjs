// Próbny Postgres z tymi samymi regułami co w Supabase.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const J=x=>x!==null&&typeof x==='object'?JSON.stringify(x):x;
const {PGlite}=createRequire(process.env.MODS||import.meta.url)('@electric-sql/pglite');
export const U={straznik:'00000000-0000-0000-0000-000000000001',ania:'00000000-0000-0000-0000-000000000002',bartek:'00000000-0000-0000-0000-000000000003',obcy:'00000000-0000-0000-0000-000000000004'};
export const K='10000000-0000-0000-0000-000000000001',KOD='tajnykod1';
export async function baza(){const pg=new PGlite();
 await pg.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
 grant usage on schema auth,public to anon,authenticated;create publication supabase_realtime;
 alter default privileges in schema public grant all on tables to anon,authenticated;`);
 await pg.exec(readFileSync(new URL('../baza/01_schemat.sql',import.meta.url),'utf8'));
 for(const id of Object.values(U))await pg.query('insert into auth.users values($1,$2)',[id,id+'@x']);
 await pg.query('insert into public.kampanie values($1,$2,$3,$4)',[K,'Próba',U.straznik,KOD]);
 const jako=(uid,sql,p=[])=>pg.transaction(async t=>{await t.query(`select set_config('app.uid',$1,true)`,[uid||'']);await t.exec('set local role '+(uid?'authenticated':'anon'));return (await t.query(sql,p.map(J)))});
 return{pg,jako}}
