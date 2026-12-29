import {readFileSync} from 'node:fs';
import {baza,U,K,KOD} from './baza.mjs';
const {jako}=await baza();let zle=0,n=0;
const ok=(t,w)=>{n++;if(!w){zle++;console.log('ŹLE:',t)}};
const odm=async(t,...a)=>{let r;try{r=await jako(...a)}catch(e){return ok(t,true)}ok(t,(r.affectedRows??0)===0&&r.rows.length===0)};
const ile=async(u,tab)=>{try{return (await jako(u,`select * from public.${tab}`)).rows.length}catch{return -1}};
const f=(u,naz,...a)=>jako(u,`select public.${naz}(${a.map((_,i)=>'$'+(i+1)).join()}) r`,a).then(x=>x.rows[0].r);
const nie=async(t,...a)=>{try{await f(...a);ok(t,false)}catch{ok(t,true)}};
const {ania,bartek,obcy,straznik}=U,kasa=(id,c,w='x',start=false)=>[{id,c,w,at:1,start}];
await nie('dodanie bez dołączenia',ania,'dodaj_badacza',K,'a',{name:'x'},[]);
ok('zły kod',await f(ania,'dolacz','zlykod12')===null);
for(const u of [ania,bartek])ok('dołącz',await f(u,'dolacz',KOD)===K);
await odm('niezalogowany dołącza',null,'select public.dolacz($1)',[KOD]);await odm('niezalogowany czyta',null,'select public.stan($1)',[K]);
await f(ania,'dodaj_badacza',K,'a',{name:'A',hp:9},kasa('a1',1000,'Na start',true));await f(ania,'dodaj_badacza',K,'a',{name:'A2'},[]);await f(bartek,'dodaj_badacza',K,'b',{name:'B'},[]);
await nie('przejęcie cudzego id',bartek,'dodaj_badacza',K,'a',{name:'zły'},[]);
ok('gracz widzi 1',await ile(ania,'badacze')===1);ok('Strażnik widzi 2',await ile(straznik,'badacze')===2);ok('obcy widzi 0',await ile(obcy,'badacze')===0);ok('niezalogowany nic',await ile(null,'badacze')<=0);
await f(ania,'zmien_karte',K,'a',{hp:5});await f(straznik,'zmien_karte',K,'a',{ch0:{S:50},mp:3});
{const s=(await f(straznik,'stan',K)).badacze.a;ok('łączenie pól',s.name==='A'&&s.hp===5&&s.mp===3&&s.ch0.S===50)}
await nie('cudza karta',ania,'zmien_karte',K,'b',{hp:1});await nie('obcy zmienia',obcy,'zmien_karte',K,'a',{hp:1});await nie('pole spoza listy',ania,'zmien_karte',K,'a',{stale:true});await nie('nie obiekt',ania,'zmien_karte',K,'a',JSON.stringify([1]));await nie('za duża karta',ania,'zmien_karte',K,'a',{zapiski:'x'.repeat(70000)});
await odm('gracz zmienia wprost',ania,`update public.badacze set karta='{}'`);await odm('gracz wstawia wprost',ania,`insert into public.badacze(kampania,id,karta) values($1,'c','{}')`,[K]);await odm('gracz usuwa',ania,`delete from public.badacze where id='a'`);
await odm('gracz daje sobie dostęp',ania,`insert into public.dostep values($1,'b',$2)`,[K,ania]);
/* sesja i kasa */
await f(straznik,'zapisz_wpis',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a'],note:'TAJNE',at:1});await f(straznik,'zapisz_wpis',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a','b'],note:'TAJNE2',at:1});
await f(ania,'dopisz_kase',K,'a',kasa('a2',-50));await f(ania,'dopisz_kase',K,'a',kasa('a2',-50));await nie('kasa cudzego',ania,'dopisz_kase',K,'b',kasa('b9',5));await nie('kasa obcego',obcy,'dopisz_kase',K,'a',kasa('o1',5));
{const s=await f(straznik,'stan',K);ok('kasa bez powtórek',Object.values(s.kasa).reduce((a,x)=>a+x.c,0)===950);ok('wpis trafia do sesji',s.kasa.a2.s==='s1');ok('sesja poprawiona',s.sesje.s1.present.length===2&&s.notatki['sesja/s1']==='TAJNE2')}
await f(straznik,'zapisz_wpis',K,'badacze','c',{name:'C',notes:'TAJNE3'});await f(straznik,'zapisz_wpis',K,'kasa','k1',{b:'a',s:'s1',c:150,w:'x',at:1});await f(straznik,'zapisz_wpis',K,'postepy','p1',{b:'a',s:'',t:'x',at:1});await f(straznik,'zapisz_wpis',K,'badacze','a',{name:'A',notes:'TAJNE4'});
{const s=await f(straznik,'stan',K);ok('notatka osobno',s.notatki['badacz/c']==='TAJNE3'&&!('notes' in s.badacze.c)&&!('notes' in s.badacze.a));
 for(const u of [ania,bartek,obcy]){const t=JSON.stringify(await f(u,'stan',K));ok('stan bez tajemnic',!t.includes('TAJNE')&&!t.includes('"C"')&&!t.includes('s1":{"no'))}
 ok('swoje postępy',Object.keys((await f(ania,'stan',K)).postepy).length===1&&!Object.keys((await f(bartek,'stan',K)).postepy).length)}
await odm('gracz usuwa wpis Strażnika',ania,`delete from public.kasa where id='k1'`);await odm('gracz usuwa pieniądze na start',ania,`delete from public.kasa where id='a1'`);await odm('cudzy wpis',bartek,`delete from public.kasa where id='a2'`);ok('gracz wycofuje swój',(await jako(ania,`delete from public.kasa where id='a2'`)).affectedRows===1);
await odm('gracz zmienia kasę',ania,`update public.kasa set kwota=9999`);await odm('gracz dopisuje kasę wprost',ania,`insert into public.kasa(kampania,id,badacz,kwota,kiedy) values($1,'k3','a',9999,1)`,[K]);
for(const u of [ania,obcy,null])for(const t of ['notatki','sesje','kampanie','klucze','dostep'])ok('ukryte: '+t,await ile(u,t)<=0);
await nie('gracz pisze jak Strażnik',ania,'zapisz_wpis',K,'badacze','a',{name:'z'});await nie('gracz pisze postęp',ania,'zapisz_wpis',K,'postepy','p2',{b:'a',t:'x',at:1});
/* link do karty */
ok('klucz cudzej karty',await f(bartek,'klucz_karty',K,'a')===null);const kl=await f(ania,'klucz_karty',K,'a');ok('klucz',/^[0-9a-f]{64}$/.test(kl));ok('klucz karty Strażnika',/^[0-9a-f]{64}$/.test(await f(straznik,'klucz_karty',K,'c')));
ok('zły klucz',await f(obcy,'przejmij','x')===null);ok('przejęcie',(await f(obcy,'przejmij',kl)).id==='a');ok('drugi telefon widzi',await ile(obcy,'badacze')===1);ok('pierwszy dalej widzi',await ile(ania,'badacze')===1);await f(obcy,'zmien_karte',K,'a',{hp:4});
await odm('gracz przywłaszcza kampanię',ania,`update public.kampanie set straznik=$1`,[ania]);await odm('gracz zakłada kampanię',ania,`insert into public.kampanie(nazwa,straznik,kod) values('x',$1,'12345678')`,[ania]);await odm('gracz dopisuje się bez kodu',ania,`insert into public.uczestnicy(kampania,gracz) values($1,$2)`,[K,bartek]);
await f(ania,'usun_wpis',K,'badacze','a');ok('gracz nie usuwa karty funkcją',await ile(straznik,'badacze')===3);
await f(straznik,'usun_wpis',K,'badacze','a');{const s=await f(straznik,'stan',K);ok('kasa znika z postacią',!Object.keys(s.kasa).length);ok('gracz już nie widzi',!Object.keys((await f(ania,'stan',K)).badacze).length)}
ok('notatka znika z postacią',!((await f(straznik,'stan',K)).notatki)['badacz/a']);
/* zakładanie kampanii: tylko gdy jest dokładnie jedno konto z e-mailem */
{const {pg}=await baza();const s2=readFileSync(new URL('../baza/02_kampania.sql',import.meta.url),'utf8'),ile2=async()=>{await pg.exec(s2);return (await pg.query('select count(*)::int n from public.kampanie')).rows[0].n};
 await pg.exec('delete from public.kampanie');ok('kilka kont: nic',await ile2()===0);await pg.exec(`update auth.users set email=null where id<>'${straznik}'`);ok('jedno konto',await ile2()===1);ok('drugi raz nic',await ile2()===1)}
console.log(`reguły: ${n-zle}/${n}`);process.exit(zle?1:0);
