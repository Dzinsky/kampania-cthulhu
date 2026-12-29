import {baza,odcisk,plik,U,K,KOD} from './baza.mjs';
const {pg,jako,przed}=await baza();let zle=0,n=0;
const ok=(t,w)=>{n++;if(!w){zle++;console.log('ŹLE:',t)}};
const odm=async(t,...a)=>{let r;try{r=await jako(...a)}catch(e){return ok(t,true)}ok(t,(r.affectedRows??0)===0&&r.rows.length===0)};
const f=(u,naz,...a)=>jako(u,`select public.kampania_${naz}(${a.map((_,i)=>'$'+(i+1)).join()}) r`,a).then(x=>x.rows[0].r);
const nie=async(t,u,naz,...a)=>{try{await f(u,naz,...a);ok(t,false)}catch(e){ok(t,!/does not exist/.test(e.message)||console.log(t,e.message))}};
const {straznik,obcy}=U,G=null,ka='a'.repeat(64),kb='b'.repeat(64),kasa=(id,c,w='x',start=false)=>JSON.stringify([{id,c,w,at:1,start}]),P='[]';
/* gracz bez konta */
await nie('zły kod kampanii',G,'dodaj','zlykod12',ka,'a',{name:'A'},P);await nie('krótki klucz',G,'dodaj',KOD,'abc','a',{name:'A'},P);
await f(G,'dodaj',KOD,ka,'a',{name:'A',hp:9},kasa('a1',1000,'Na start',true));await f(G,'dodaj',KOD,ka,'a',{name:'A2'},P);await f(G,'dodaj',KOD,kb,'b',{name:'B'},P);
await f(G,'dodaj',ka,'d'.repeat(64),'d',{name:'D'},P);ok('nowa postać z klucza karty','d' in (await f(straznik,'stan',K)).badacze);await f(straznik,'usun',K,'badacze','d');
await nie('przejęcie cudzego id',G,'dodaj',KOD,'c'.repeat(64),'a',{name:'zły'},P);
{const r=await f(G,'karty',[ka],'');ok('swoja karta',Object.keys(r.karty).join()===ka&&r.karty[ka].karta.name==='A'&&r.karty[ka].kasa[0].c===1000);ok('bez zmian: pusto',!('karty' in await f(G,'karty',[ka],r.znak)));ok('zły klucz: nic',!Object.keys((await f(G,'karty',['x'],'')).karty).length);ok('obie',Object.keys((await f(G,'karty',[ka,kb],'')).karty).length===2)}
await f(G,'zmien',ka,{hp:5});await f(straznik,'zapisz',K,'badacze','a',{ch0:{S:50},mp:3,notes:'TAJNE1'});
{const s=(await f(straznik,'stan',K)).badacze.a;ok('łączenie pól',s.name==='A'&&s.hp===5&&s.mp===3&&s.ch0.S===50&&!('notes' in s))}
await nie('zły klucz zmienia',G,'zmien','c'.repeat(64),{hp:1});await nie('pole spoza listy',G,'zmien',ka,{stale:true});await nie('nie obiekt',G,'zmien',ka,'[1]');await nie('za duża karta',G,'zmien',ka,{zapiski:'x'.repeat(70000)});
/* sesja i kasa */
await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a'],note:'TAJNE2',at:1});await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a','b'],note:'TAJNE3',at:1});
await f(G,'kasa',ka,kasa('a2',-50,'x',true));await f(G,'kasa',ka,kasa('a2',-50));await nie('kasa bez klucza',G,'kasa','zly',kasa('o1',5));
{const s=await f(straznik,'stan',K);ok('kasa bez powtórek',Object.values(s.kasa).reduce((a,x)=>a+x.c,0)===950);ok('wpis trafia do sesji',s.kasa.a2.s==='s1'&&!s.kasa.a2.start);ok('sesja poprawiona',s.sesje.s1.present.length===2&&s.notatki['sesja/s1']==='TAJNE3'&&s.notatki['badacz/a']==='TAJNE1')}
await f(straznik,'zapisz',K,'badacze','c',{name:'C',notes:'TAJNE4'});await f(straznik,'zapisz',K,'kasa','k1',{b:'a',s:'s1',c:150,w:'x',at:1});await f(straznik,'zapisz',K,'postepy','p1',{b:'a',s:'',t:'x',at:1});
ok('gracz nie dostaje tajemnic',!JSON.stringify(await f(G,'karty',[ka,kb],'')).includes('TAJNE'));
for(const id of ['k1','a1'])await f(G,'kasa_usun',ka,id);await f(G,'kasa_usun',kb,'a2');ok('cudze wpisy zostają',Object.keys((await f(straznik,'stan',K)).kasa).length===3);await f(G,'kasa_usun',ka,'a2');ok('gracz wycofuje swój',!('a2' in (await f(straznik,'stan',K)).kasa));
ok('klucz dla Strażnika',await f(straznik,'klucz',K,'a')===ka&&/^[0-9a-f]{64}$/.test(await f(straznik,'klucz',K,'c')));
/* gracz i obcy użytkownik innej aplikacji nie wchodzą bokiem */
for(const u of [G,obcy]){for(const t of ['kampanie','badacze','kasa','postepy','sesje','notatki']){await odm('odczyt '+t,u,`select * from kampania.${t}`);await odm('usuwanie '+t,u,`delete from kampania.${t}`)}
 await odm('zmiana wprost',u,`update kampania.badacze set karta='{}'`);await odm('wstawienie wprost',u,`insert into kampania.badacze(kampania,id,karta) values($1,'z','{}')`,[K]);await odm('własna kampania',u,`insert into kampania.kampanie(nazwa,straznik,kod) values('x',$1,'12345678')`,[obcy]);
 await nie('zapis jak Strażnik',u,'zapisz',K,'badacze','a',{name:'z'});await odm('pomocnicza funkcja',u,`select kampania.dopisz($1,'a','[]',true)`,[K])}
for(const [naz,...a] of [['stan',K],['klucz',K,'a'],['moja'],['usun',K,'badacze','a']])await nie('gracz: '+naz,G,naz,...a);
ok('obcy: pusto',!Object.keys((await f(obcy,'stan',K)).badacze).length&&await f(obcy,'klucz',K,'a')===null&&await f(obcy,'moja')==null);await f(obcy,'usun',K,'badacze','a');ok('obcy nie usuwa','a' in (await f(straznik,'stan',K)).badacze);
await f(straznik,'usun',K,'badacze','a');{const s=await f(straznik,'stan',K);ok('postać znika z kasą i notatką',!('a' in s.badacze)&&!Object.keys(s.kasa).length&&!('badacz/a' in s.notatki));ok('gracz widzi brak',!Object.keys((await f(G,'karty',[ka],'')).karty).length)}
for(let i=0;i<98;i++)await f(G,'dodaj',KOD,i.toString(16).padStart(64,'0'),'m'+i,{name:'x'},P);await nie('limit postaci',G,'dodaj',KOD,'f'.repeat(64),'mm',{name:'x'},P);
/* aplikacja obok */
ok('Kawa bez zmian po 01',await odcisk(pg)===przed);ok('gracz nie widzi records',await jako(G,'select * from public.records').then(r=>!r.rows.length));await odm('gracz nie pisze do records',G,`insert into public.records(user_id,data) values($1,'{}')`,[obcy]);
ok('Kawa działa',(await jako(obcy,`update public.records set data='{"kawa":2}'`)).affectedRows===1);
{const s2=plik('02_kampania.sql'),ile=async()=>(await pg.query('select count(*)::int n from kampania.kampanie')).rows[0].n;await pg.exec('delete from kampania.kampanie');await pg.exec(s2);ok('bez konta nic',await ile()===0);await pg.exec(s2.replace('KONTO',straznik));ok('kampania',await ile()===1);await pg.exec(s2.replace('KONTO',straznik));ok('tylko raz',await ile()===1)}
await pg.exec(plik('99_usun.sql'));ok('Kawa bez zmian po 99',await odcisk(pg)===przed);ok('nic nie zostało',(await pg.query(`select count(*)::int n from pg_proc where proname like 'kampania\\_%'`)).rows[0].n===0);
console.log(`reguły: ${n-zle}/${n}`);process.exit(zle?1:0);
