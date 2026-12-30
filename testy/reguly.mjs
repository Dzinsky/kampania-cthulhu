import {baza,odcisk,plik,U,K,KOD} from './baza.mjs';
const {pg,jako,przed}=await baza();let zle=0,n=0;
const ok=(t,w)=>{n++;if(!w){zle++;console.log('ŹLE:',t)}};
const odm=async(t,...a)=>{let r;try{r=await jako(...a)}catch(e){return ok(t,true)}ok(t,(r.affectedRows??0)===0&&r.rows.length===0)};
const f=(u,naz,...a)=>jako(u,`select public.kampania_${naz}(${a.map((_,i)=>'$'+(i+1)).join()}) r`,a).then(x=>x.rows[0].r);
const nie=async(t,u,naz,...a)=>{try{await f(u,naz,...a);ok(t,false)}catch(e){ok(t,!/does not exist/.test(e.message)||console.log(t,e.message))}};
const {straznik,obcy}=U,G=null,z=c=>c.repeat(64),ta=z('a'),tb=z('b'),kasa=(id,c,w='x',start=false)=>JSON.stringify([{id,c,w,at:1,start}]),P='[]';
const blad=async(t,b,naz,...a)=>{const r=await f(G,naz,...a);ok(t+' '+JSON.stringify(r),r.blad===b)};
/* login i PIN */
await blad('zły link','link','zaloz','zlykod12','Ania','1234',ta);await blad('pusty login','login','zaloz',KOD,' ','1234',ta);await blad('krótki PIN','pin','zaloz',KOD,'Ania','123',ta);await blad('PIN z liter','pin','zaloz',KOD,'Ania','abcd',ta);await blad('zły żeton','zeton','zaloz',KOD,'Ania','1234','x');
ok('konto',(await f(G,'zaloz',KOD,' Ania ','1234',ta)).login==='Ania');ok('powtórka',(await f(G,'zaloz',KOD,'Ania','1234',ta)).login==='Ania');await blad('login zajęty','zajety','zaloz',KOD,'aNIA','9999',z('c'));ok('Bartek',(await f(G,'zaloz',KOD,'Bartek','5678',tb)).login==='Bartek');
{const p=(await pg.query('select pin,zeton from kampania.gracze g join kampania.telefony t on t.gracz=g.id')).rows;ok('PIN i żeton tylko jako skrót',p.every(x=>x.pin.startsWith('$2a$')&&![ta,tb].includes(x.zeton)))}
await blad('zły PIN','zle','wejdz',KOD,'Ania','0000',z('c'));await blad('nieznany login','zle','wejdz',KOD,'Nikt','0000',z('c'));await blad('zły link przy wejściu','link','wejdz','zlykod12','Ania','1234',z('c'));
ok('drugi telefon',(await f(G,'wejdz',KOD,'ania ','1234',z('c'))).login==='Ania');
for(let i=0;i<5;i++)await blad('próba '+i,'zle','wejdz',KOD,'Ania','000'+i,z('d'));await blad('blokada mimo dobrego PIN-u','blokada','wejdz',KOD,'Ania','1234',z('d'));ok('blokada nie wylogowuje','karty' in await f(G,'karty',ta,''));ok('inni wchodzą',(await f(G,'wejdz',KOD,'Bartek','5678',z('e'))).login==='Bartek');
await pg.exec(`update kampania.gracze set blokada=now()-interval '1 second'`);await blad('po blokadzie kolejny błąd','zle','wejdz',KOD,'Ania','0009',z('d'));{const r=await f(G,'wejdz',KOD,'Ania','1234',z('d'));ok('blokada rośnie',r.minuty>5&&r.minuty<=10)}
{const s=await f(straznik,'stan',K),id=Object.keys(s.gracze).find(i=>s.gracze[i]==='Ania');ok('Strażnik widzi loginy',Object.values(s.gracze).sort().join()==='Ania,Bartek'&&!JSON.stringify(s).includes('$2a$'));
 await odm('Strażnik nie czyta skrótu PIN-u',straznik,'select pin from kampania.gracze');await nie('obcy zmienia PIN',obcy,'pin',K,id,'1111');await nie('gracz zmienia PIN',G,'pin',K,id,'1111');await nie('zły nowy PIN',straznik,'pin',K,id,'1');
 await f(straznik,'pin',K,id,'4321');ok('nowy PIN wylogowuje',(await f(G,'karty',ta,'')).blad==='sesja');await blad('stary PIN','zle','wejdz',KOD,'Ania','1234',ta);ok('nowy PIN działa bez blokady',(await f(G,'wejdz',KOD,'Ania','4321',ta)).login==='Ania')}
await f(G,'wejdz',KOD,'Ania','4321',z('c'));await f(G,'wyjdz',z('c'));ok('wylogowanie jednego telefonu',(await f(G,'karty',z('c'),'')).blad==='sesja'&&'karty' in await f(G,'karty',ta,''));
/* karty */
await nie('dodanie bez logowania',G,'dodaj',z('9'),'a',{name:'A'},P);
await f(G,'dodaj',ta,'a',{name:'A',hp:9},kasa('a1',1000,'Na start',true));await f(G,'dodaj',ta,'a',{name:'A2'},P);await f(G,'dodaj',tb,'b',{name:'B'},P);await nie('przejęcie cudzego id',G,'dodaj',tb,'a',{name:'zły'},P);
{const r=await f(G,'karty',ta,'');ok('swoja karta',Object.keys(r.karty).join()==='a'&&r.karty.a.karta.name==='A'&&r.karty.a.kasa[0].c===1000);ok('bez zmian: sam znak',!('karty' in await f(G,'karty',ta,r.znak)))}
await f(G,'zmien',ta,'a',{hp:5});await f(straznik,'zapisz',K,'badacze','a',{ch0:{S:50},mp:3,notes:'TAJNE1'});
{const s=await f(straznik,'stan',K),a=s.badacze.a;ok('łączenie pól',a.name==='A'&&a.hp===5&&a.mp===3&&a.ch0.S===50&&!('notes' in a)&&s.gracze[s.czyje.a]==='Ania')}
await nie('cudza karta',G,'zmien',tb,'a',{hp:1});await nie('bez sesji',G,'zmien',z('9'),'a',{hp:1});await nie('pole spoza listy',G,'zmien',ta,'a',{stale:true});await nie('nie obiekt',G,'zmien',ta,'a','[1]');await nie('za duża karta',G,'zmien',ta,'a',{zapiski:'x'.repeat(70000)});
/* sesja i kasa */
await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a'],note:'TAJNE2',at:1});await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a','b'],note:'TAJNE3',at:1});
/* zaznaczanie do rozwoju: tylko własna karta i tylko w trwającej sesji */
{const zn=async()=>(await f(straznik,'stan',K)).badacze.a.skills.filter(s=>s.t).map(s=>s.n).join();await f(straznik,'zapisz',K,'badacze','a',{skills:[{n:'Unik',v:40,t:false},{n:'Prawo',v:5,t:false},{n:'Majętność',v:0,t:false}]});
 ok('gracz wie, że gra',(await f(G,'karty',ta,'')).karty.a.gra===true);ok('zaznacza',await f(G,'zaznacz',ta,'a','Unik',true)===true&&await zn()==='Unik');await f(straznik,'zaznacz_s',K,'a','Prawo',true);ok('oba zaznaczenia',await zn()==='Unik,Prawo');
 ok('nie Majętność',await f(G,'zaznacz',ta,'a','Majętność',true)===false);ok('nie cudza karta',await f(G,'zaznacz',tb,'a','Unik',false)===false&&await zn()==='Unik,Prawo');await nie('gracz jak Strażnik',G,'zaznacz_s',K,'a','Unik',false);await nie('obcy zaznacza',obcy,'zaznacz_s',K,'a','Unik',false);await nie('zaznacza bez logowania',G,'zaznacz',z('9'),'a','Unik',false);
 await f(G,'zmien',ta,'a',{skills:[{n:'Unik',v:45,t:false},{n:'Prawo',v:5,t:true},{n:'Nowa',v:9,t:true}]});ok('poprawki nie ruszają zaznaczeń',await zn()==='Unik,Prawo'&&(await f(straznik,'stan',K)).badacze.a.skills[0].v===45);
 for(const p of [{open:false,present:['a','b']},{open:true,present:['b']}]){await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',at:1,...p});ok('poza sesją nie',await f(G,'zaznacz',ta,'a','Unik',false)===false&&(await f(G,'karty',ta,'')).karty.a.gra===false)}
 await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a','b'],note:'TAJNE3',at:1})}
{const il=async()=>(await f(G,'karty',ta,'')).karty.a;await f(G,'kasa',ta,'a',kasa('a9',-5));ok('gotówka bez zgody',!(await il()).kasa.some(w=>w.id==='a9')&&(await il()).got===false);await f(G,'zmien',ta,'a',{items:'Koc'});ok('ekwipunek w sesji',(await il()).karta.items==='Koc');
 await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:false,present:['a','b'],at:1});await f(straznik,'zbior_zapisz',K,'gotowka','s1',{wl:true});await f(G,'zmien',ta,'a',{items:'Nic',hp:4});await f(G,'kasa',ta,'a',kasa('a9',-5));{const a=await il();ok('po sesji nic',a.karta.items==='Koc'&&a.karta.hp===4&&!a.got&&!a.kasa.some(w=>w.id==='a9'))}await f(G,'zmien',ta,'a',{hp:5});
 await f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open:true,present:['a','b'],at:1});ok('gotówka za zgodą',(await il()).got===true)}
/* przedmioty między badaczami, zamknięte schowki, przeszukiwanie i zaległości */
{const kA=async()=>(await f(G,'karty',ta,'')).karty.a,ses=(open,present)=>f(straznik,'zapisz',K,'sesje','s1',{no:1,date:'2026-12-28',open,present,at:1}),it=async i=>(await f(straznik,'stan',K)).badacze[i].items,ust=(i,items)=>f(straznik,'zapisz',K,'badacze',i,{items});
 await ust('a','Koc\n100 × Amunicja .25\nNóż | Walka | 1K4\n[Skrzynia]\nPieniądze: 1,50 $\nTAJLIST\n[Buda]\nLina');await ust('b','Koc\nTAJB\n[Buda]\nTAJB2');
 {const a=await kA();ok('kto obok',a.obok.length===1&&a.obok[0].id==='b'&&Object.keys(a.obok[0]).sort().join()==='id,imie'&&a.obok[0].imie==='B'&&!JSON.stringify(a).includes('TAJB'))}
 ok('daje część',(await f(G,'daj',ta,'a','b','Amunicja .25',30)).ok&&(await it('a')).includes('70 × Amunicja .25')&&(await it('b'))==='Koc\nTAJB\n30 × Amunicja .25\n[Buda]\nTAJB2');
 ok('dokłada do takich samych',(await f(G,'daj',ta,'a','b','Koc',1)).ok&&(await it('b')).startsWith('2 × Koc')&&!(await it('a')).includes('Koc'));
 ok('ze statystykami',(await f(G,'daj',ta,'a','b','Nóż | Walka | 1K4',1)).ok&&(await it('b')).includes('Nóż | Walka | 1K4'));
 for(const [o,...x] of [['za dużo','a','b','Amunicja .25',71],['ze schowka','a','b','Lina',1],['sobie','a','a','Amunicja .25',1],['ujemnie','a','b','Amunicja .25',-5],['czego nie ma','a','b','Złoto',1]])ok('nie da: '+o,(await f(G,'daj',ta,...x)).blad==='brak');
 await nie('nie weźmie od innego',G,'daj',ta,'b','a','TAJB',1);ok('komu spoza sesji',(await f(G,'daj',ta,'a','c','Amunicja .25',1)).blad==='sesja');
 /* schowek zamknięty */
 const sch=(l)=>f(straznik,'zbior_zapisz',K,'schowki','a',{l});await f(straznik,'zbior_zapisz',K,'gotowka','s1',{wl:true});const suma=l=>l.reduce((a,w)=>a+w.c,0),przed=suma((await kA()).kasa);await sch(['skrzynia']);
 {const a=await kA();ok('zamknięty: sama nazwa',a.karta.items==='70 × Amunicja .25\n[Skrzynia]\n[Buda]\nLina'&&!JSON.stringify(a).includes('TAJLIST')&&a.zam.join()==='skrzynia');ok('zamknięty: bez pieniędzy',suma(a.kasa)===przed-150)}
 const pelny='[Skrzynia]\nPieniądze: 1,50 $\nTAJLIST';
 ok('zapis nie kasuje ukrytego',await f(G,'rzeczy',ta,'a','70 × Amunicja .25\nLina\n[Skrzynia]\n[Buda]','70 × Amunicja .25\n[Skrzynia]\n[Buda]\nLina')===true&&(await it('a'))==='70 × Amunicja .25\nLina\n'+pelny+'\n[Buda]');
 ok('usunięcie nazwy nie kasuje ukrytego',await f(G,'rzeczy',ta,'a','Lina','70 × Amunicja .25\nLina\n[Skrzynia]\n[Buda]')===true&&(await it('a'))==='Lina\n'+pelny);
 ok('do zamkniętego nie włoży',await f(G,'rzeczy',ta,'a','[Skrzynia]\nLina','Lina\n[Skrzynia]')===false);ok('nieaktualny ekwipunek',await f(G,'rzeczy',ta,'a','X','Y')===false);
 await f(G,'zmien',ta,'a',{items:'Lina\nKamień'});ok('stara aplikacja nie kasuje ukrytego',(await it('a'))==='Lina\nKamień\n'+pelny);
 ok('daje przy zamkniętym',(await f(G,'daj',ta,'a','b','Kamień',1)).ok&&(await it('a'))==='Lina\n'+pelny);await sch([]);ok('otwarty znowu widać',(await kA()).karta.items==='Lina\n'+pelny);
 /* przeszukiwanie */
 const prz=(ch={})=>f(straznik,'zbior_zapisz',K,'przeszukanie','a_b',{s:'s1',kto:'a',czyj:'b',l:['Koc','TAJB2','Nóż','Nie ma'],...ch});await prz();
 {const a=await kA();ok('widzi zaznaczone',JSON.stringify(a.szuka.map(x=>x.l))==='[[[2,"Koc"],[1,"Nóż"],[1,"TAJB2"]]]');ok('reszty nie widzi',!/TAJB"|Amunicja|1K4/.test(JSON.stringify(a.szuka)));ok('właściciel nie wie',!(await f(G,'karty',tb,'')).karty.b.szuka.length)}
 await prz({s:'inna'});ok('tylko ta sesja',!(await kA()).szuka.length);await prz();await ses(true,['b']);{const a=await kA();ok('nieobecny nic nie widzi',!a.szuka.length&&!a.obok.length)}
 await ses(false,['a','b']);{const a=await kA();ok('po sesji koniec',!a.szuka.length&&!a.obok.length)}ok('po sesji nie da',(await f(G,'daj',ta,'a','b','Lina',1)).blad==='sesja'&&await f(G,'rzeczy',ta,'a','','Lina\n'+pelny)===false);await f(straznik,'zbior_usun',K,'przeszukanie','a_b');
 /* gotówka i zaległości */
 const zal=d=>f(straznik,'zbior_zapisz',K,'zalegle','a',{s:'s1',...d});await zal({k:'ok',r:'ok'});{const a=await kA();ok('aktualna kwota po sesji',a.gw&&a.kasa.length>0&&!a.zal.length)}
 ok('nie zaległe, nie zgłosi',await f(G,'nadrob',ta,'a','k',{c:5})===false);await zal({k:'odl',r:'odl'});{const a=await kA();ok('odłożona: bez kwoty',!a.gw&&!a.kasa.length&&a.zal.join()==='k,r')}
 const st0=JSON.stringify((await f(straznik,'stan',K)).badacze.a);ok('zgłasza gotówkę',await f(G,'nadrob',ta,'a','k',{c:1250})===true);ok('zgłasza rozwój',await f(G,'nadrob',ta,'a','r',{Unik:7,Obca:50,Prawo:'zły'})===true);
 {const a=await kA();ok('zgłoszenie widać',a.zgl.k.c===1250&&JSON.stringify(a.zgl.r)==='{"Unik":7}');ok('karta bez zmian',JSON.stringify((await f(straznik,'stan',K)).badacze.a)===st0)}
 for(const x of [{c:-1},{c:'1.5'},{},[]])ok('zła kwota '+JSON.stringify(x),await f(G,'nadrob',ta,'a','k',x)===false);ok('zły rodzaj',await f(G,'nadrob',ta,'a','x',{c:1})===false&&await f(G,'nadrob',ta,'a',null,{c:1})===false);await nie('zgłasza za innego',G,'nadrob',tb,'a','k',{c:1});await nie('zgłasza bez logowania',G,'nadrob',z('9'),'a','k',{c:1});
 await f(straznik,'zbior_zapisz',K,'zgloszenia','a',{s:'s1',r:{Unik:7},odr:['k']});ok('odrzucone wraca',(await kA()).zgl.odr.join()==='k');await f(G,'nadrob',ta,'a','k',{c:3});{const a=await kA();ok('poprawione',!a.zgl.odr.length&&a.zgl.k.c===3&&a.zgl.r.Unik===7)}
 await zal({k:'odl',s:'s2'});ok('stare zgłoszenie nieważne',(await kA()).zgl==null);
 await ses(true,['a','b']);ok('w sesji nie zgłasza',await f(G,'nadrob',ta,'a','k',{c:5})===false);{const a=await kA();ok('w sesji bez zaległości',!a.zal.length&&a.gw)}await f(straznik,'zbior_zapisz',K,'gotowka','s1',{wl:false});{const a=await kA();ok('papierowe: bez kwoty',!a.gw&&!a.kasa.length)}
 await f(straznik,'zbior_zapisz',K,'gotowka','s1',{wl:true});for(const [r,i] of [['zalegle','a'],['zgloszenia','a'],['schowki','a']])await f(straznik,'zbior_usun',K,r,i)}
/* zdjęcia, znajomi i odkryte miejsca */
for(const [n,w] of [['Jan Kowalski','Jan'],['dr Jan Kowalski','Jan'],['Dr. Kowalski',''],['Pani Kowalska',''],['  Jan  ','Jan'],['„Jan” Nowak','Jan'],['','']])ok('samo imię '+n,(await pg.query('select kampania.imie1($1) i',[n])).rows[0].i===w);
{const kA=async()=>(await f(G,'karty',ta,'')).karty.a,JPG='data:image/jpeg;base64,'+'QUJD'.repeat(50),npc=(id,d)=>f(straznik,'zbior_zapisz',K,'npc',id,d);
 const w=await f(G,'obraz_zapisz',ta,'a',JPG);ok('zdjęcie własne',w.length===12&&(await kA()).foto===w&&await f(G,'obraz',ta,'badacz','a')===JPG&&(await f(straznik,'obrazy_s',K))['badacz/a']===w&&await f(straznik,'obraz_s',K,'badacz','a')===JPG);
 for(const d of ['x','data:image/svg+xml;base64,QUJD','data:image/jpeg;base64,"><script>','data:image/jpeg;base64,'+'A'.repeat(400000)])await nie('złe zdjęcie',G,'obraz_zapisz',ta,'a',d);
 await nie('zdjęcie cudzej karty',G,'obraz_zapisz',tb,'a',JPG);await nie('gracz jak Strażnik',G,'obraz_zapisz_s',K,'npc','n1',JPG);await nie('obcy czyta zdjęcia',obcy,'obraz_s',K,'badacz','a');await nie('obcy czyta spis',obcy,'obrazy_s',K);await nie('obcy zapisuje zdjęcie',obcy,'obraz_zapisz_s',K,'npc','n1',JPG);await nie('zdjęcie bez logowania',G,'obraz',z('9'),'badacz','a');
 await f(straznik,'zapisz',K,'badacze','b',{name:'TAJNAZWISKO',player:'TAJGRACZ',story:{przydomek:'Śledź',wyglad:'Rudy i chudy',ktos:'TAJKTOS'}});
 await npc('n1',{n:'TAJPRAWDZIWE',ps:'Jednooki',wygG:'Opaska na oku',wyglad:'TAJOPIS',tajne:'TAJNE',notatki:'TAJNOT',kim:'TAJKIM',kat:'Hobo',zna:{a:{d:'1921-09-02',g:'Bowery',t:'TAJSKAD',r:2},b:{d:'1921-09-09',g:'TAJB'}}});await npc('n2',{n:'TAJ2',ps:'TAJOBCY',zna:{b:{d:''}}});await npc('n3',{n:'TAJ3',ps:'TAJKOPIA',przyg:'p',zna:{a:{}}});await npc('n4',{n:'TAJ4',ps:'TAJTYP',typ:true,zna:{a:{}}});await f(straznik,'obraz_zapisz_s',K,'npc','n1',JPG);await f(straznik,'obraz_zapisz_s',K,'npc','n2',JPG);
 {const o=(await kA()).osoby;ok('znajomi',o.length===2&&o[0].t==='b'&&o[0].n==='Śledź'&&o[0].w==='Rudy i chudy'&&o[0].d===''&&o[1].n==='Jednooki'&&o[1].w==='Opaska na oku'&&o[1].kat==='Hobo'&&o[1].d==='1921-09-02'&&o[1].g==='Bowery'&&o[1].f===w);ok('znajomi bez tajemnic',!JSON.stringify({...await kA(),karta:0}).includes('TAJ')&&Object.keys(o[0]).sort().join()==='d,f,g,id,n,t,w')}
 ok('zdjęcie znajomego',await f(G,'obraz',ta,'npc','n1')===JPG);ok('nie zdjęcie obcego',await f(G,'obraz',ta,'npc','n2')===null&&await f(G,'obraz',tb,'npc','n2')===JPG);ok('zdjęcie badacza',await f(G,'obraz',tb,'badacz','a')===JPG);
 await f(straznik,'zbior_zapisz',K,'pary','a_b',{nie:true});ok('badacze się nie znają',(await kA()).osoby.length===1&&!(await f(G,'karty',tb,'')).karty.b.osoby.some(o=>o.t==='b')&&await f(G,'obraz',tb,'badacz','a')===null);await f(straznik,'zbior_zapisz',K,'pary','a_b',{d:'1921-09-03',g:'Port'});ok('gdzie się poznali',(await kA()).osoby[0].g==='Port'&&(await kA()).osoby[0].d==='1921-09-03');
 await f(G,'notatka',ta,'a','n:n1','Winien mi dolara');await f(G,'notatka',ta,'a','b:b','Lubi kawę');ok('notatki o osobach',JSON.stringify((await f(straznik,'stan',K)).badacze.a.notO)==='{"b:b":"Lubi kawę","n:n1":"Winien mi dolara"}'&&!JSON.stringify(await f(G,'karty',tb,'')).includes('Lubi kawę'));await f(G,'notatka',ta,'a','b:b',' ');ok('pusta notatka znika',Object.keys((await kA()).karta.notO).join()==='n:n1');await nie('notatka na cudzej karcie',G,'notatka',tb,'a','n:n1','x');await nie('zły klucz notatki',G,'notatka',ta,'a','x','x');
 const odk=(id,d)=>f(straznik,'zbior_zapisz',K,'odkryte',id,d);ok('na start bez miejsc',!(await kA()).miejsca.length);await f(straznik,'zbior_zapisz',K,'mapa','m1',{n:'TAJNAZWA',o:'TAJOPIS',notatki:'TAJ',r:'h',x:-73.9,y:40.7});await odk('wm1',{n:'Buda',o:'Stoi krzywo',x:1,y:1,zna:{a:{}}});await odk('p:Bowery',{n:'Bowery',o:'',r:'h',x:-73.99,y:40.72,zna:{a:{},b:{}}});await odk('wm2',{n:'TAJUSUNIETE',zna:{a:{}}});await odk('p:TAJINNE',{n:'TAJINNE',zna:{b:{}}});
 {const m=(await kA()).miejsca;ok('odkryte miejsca',m.length===2&&m[0].n==='Bowery'&&m[0].x===-73.99&&m[1].n==='Buda'&&m[1].o==='Stoi krzywo'&&m[1].x===-73.9&&m[1].r==='h');ok('miejsca bez tajemnic',!JSON.stringify(m).includes('TAJ'))}
 await f(G,'obraz_zapisz',ta,'a',null);ok('zdjęcie usunięte',(await kA()).foto===null);for(const [r,l] of [['npc',['n1','n2','n3','n4']],['mapa',['m1']],['odkryte',['wm1','wm2','p:Bowery','p:TAJINNE']],['pary',['a_b']]])for(const i of l)await f(straznik,'zbior_usun',K,r,i);await f(straznik,'zapisz',K,'badacze','b',{name:'B',player:'',story:{}});await f(G,'notatka',ta,'a','n:n1','')}
for(const u of [G,obcy])await odm('tabela zdjęć',u,'select * from kampania.obrazy');
for(const q of [`select kampania.znajomi($1,'a')`,`select kampania.zapisz_obraz($1,'npc','x',null)`,`select kampania.podziel('x','{}')`,`select * from kampania.spis('x')`,`select kampania.zamkniete($1,'a')`])await odm('pomocnicze 06',G,q,q.includes('$1')?[K]:[]);
await f(G,'kasa',ta,'a',kasa('a2',-50,'x',true));await f(G,'kasa',ta,'a',kasa('a2',-50));await nie('kasa cudzej karty',G,'kasa',tb,'a',kasa('o1',5));
{const s=await f(straznik,'stan',K);ok('kasa bez powtórek',Object.values(s.kasa).reduce((a,x)=>a+x.c,0)===950);ok('wpis trafia do sesji',s.kasa.a2.s==='s1'&&!s.kasa.a2.start);ok('sesja poprawiona',s.sesje.s1.present.length===2&&s.notatki['sesja/s1']==='TAJNE3'&&s.notatki['badacz/a']==='TAJNE1')}
await f(straznik,'zapisz',K,'badacze','c',{name:'C',notes:'TAJNE4'});await f(straznik,'zapisz',K,'kasa','k1',{b:'a',s:'s1',c:150,w:'x',at:1});await f(straznik,'zapisz',K,'postepy','p1',{b:'a',s:'',t:'x',at:1});
{const t=JSON.stringify(await f(G,'karty',ta,'')).replace(/"(obok|osoby)":\[[^\]]*\]/g,'');ok('gracz nie dostaje tajemnic',!t.includes('TAJNE')&&!t.includes('"C"')&&!t.includes('"B"'))}
for(const id of ['k1','a1'])await f(G,'kasa_usun',ta,'a',id);await f(G,'kasa_usun',tb,'a','a2');ok('cudze wpisy zostają',Object.keys((await f(straznik,'stan',K)).kasa).length===3);await f(G,'kasa_usun',ta,'a','a2');ok('gracz wycofuje swój',!('a2' in (await f(straznik,'stan',K)).kasa));
/* Strażnik oddaje kartę graczowi */
{const s=await f(straznik,'stan',K),bid=Object.keys(s.gracze).find(i=>s.gracze[i]==='Bartek');await nie('obcy oddaje kartę',obcy,'oddaj',K,'c',bid);await nie('gracz oddaje kartę',G,'oddaj',K,'c',bid);await nie('nieznany gracz',straznik,'oddaj',K,'c',obcy);await f(straznik,'oddaj',K,'c',bid);ok('oddana karta',Object.keys((await f(G,'karty',tb,'')).karty).join()==='b,c');
 await nie('obcy usuwa gracza',obcy,'usun_gracza',K,bid);await f(straznik,'usun_gracza',K,bid);ok('gracz usunięty',(await f(G,'karty',tb,'')).blad==='sesja'&&'b' in (await f(straznik,'stan',K)).badacze)}
/* gracz i obcy użytkownik innej aplikacji nie wchodzą bokiem */
for(const u of [G,obcy]){for(const t of ['kampanie','gracze','telefony','badacze','kasa','postepy','sesje','notatki']){await odm('odczyt '+t,u,`select * from kampania.${t}`);await odm('usuwanie '+t,u,`delete from kampania.${t}`)}await odm('loginy',u,'select login from kampania.gracze');
 await odm('zmiana wprost',u,`update kampania.badacze set karta='{}'`);await odm('wstawienie wprost',u,`insert into kampania.badacze(kampania,id,karta) values($1,'z','{}')`,[K]);await odm('własna kampania',u,`insert into kampania.kampanie(nazwa,straznik,kod) values('x',$1,'12345678')`,[obcy]);
 await nie('zapis jak Strażnik',u,'zapisz',K,'badacze','a',{name:'z'});await odm('pomocnicza dopisz',u,`select kampania.dopisz($1,'a','[]',true)`,[K]);await odm('pomocnicza kto',u,`select kampania.kto($1)`,[ta])}
for(const [naz,...a] of [['stan',K],['moja'],['usun',K,'badacze','a']])await nie('gracz: '+naz,G,naz,...a);
ok('obcy: pusto',(s=>!Object.keys(s.badacze).length&&!Object.keys(s.gracze).length)(await f(obcy,'stan',K))&&await f(obcy,'moja')==null);await f(obcy,'usun',K,'badacze','a');ok('obcy nie usuwa','a' in (await f(straznik,'stan',K)).badacze);
await f(straznik,'usun',K,'badacze','a');{const s=await f(straznik,'stan',K);ok('postać znika z kasą i notatką',!('a' in s.badacze)&&!Object.keys(s.kasa).length&&!('badacz/a' in s.notatki));ok('gracz widzi brak',!Object.keys((await f(G,'karty',ta,'')).karty).length)}
for(let i=0;i<20;i++)await f(G,'dodaj',ta,'m'+i,{name:'x'},P);await nie('limit postaci',G,'dodaj',ta,'mm',{name:'x'},P);
await pg.query(`insert into kampania.gracze(kampania,login,pin) select $1,'g'||i,'x' from generate_series(1,49) i`,[K]);await blad('limit graczy','pelno','zaloz',KOD,'Nowy','1234',z('f'));
await f(straznik,'zbior_usun',K,'gotowka','s1');
/* zbiory Strażnika: NPC, potwory, ceny, walki */
await f(straznik,'zbior_zapisz',K,'npc','n1',{n:'TAJNY'});await f(straznik,'zbior_zapisz',K,'npc','n1',{n:'TAJNY2'});await f(straznik,'zbior_zapisz',K,'potwory','n1',{n:'P'});
ok('zbiory: zapis i odczyt',JSON.stringify(await f(straznik,'zbiory',K))===JSON.stringify({npc:{n1:{n:'TAJNY2'}},potwory:{n1:{n:'P'}}}));
for(const u of [G,obcy]){await odm('odczyt zbiorów',u,'select * from kampania.zbiory');await odm('usuwanie zbiorów',u,'delete from kampania.zbiory');await odm('wstawienie do zbiorów',u,`insert into kampania.zbiory values($1,'npc','z','{}')`,[K]);await nie('zapis zbioru',u,'zbior_zapisz',K,'npc','n1',{n:'zły'})}
await nie('gracz czyta zbiory',G,'zbiory',K);await nie('gracz usuwa zbiór',G,'zbior_usun',K,'npc','n1');ok('obcy: puste zbiory',JSON.stringify(await f(obcy,'zbiory',K))==='{}');await f(obcy,'zbior_usun',K,'npc','n1');
ok('zbiory nietknięte',(await f(straznik,'zbiory',K)).npc.n1.n==='TAJNY2');await nie('zły rodzaj',straznik,'zbior_zapisz',K,'X-1','a',{});await nie('zbiór nie obiekt',straznik,'zbior_zapisz',K,'npc','a','[1]');
await f(straznik,'zbior_usun',K,'npc','n1');ok('usunięty wpis',!('npc' in await f(straznik,'zbiory',K)));
/* aplikacja obok */
ok('Kawa bez zmian po 01',await odcisk(pg)===przed);ok('gracz nie widzi records',await jako(G,'select * from public.records').then(r=>!r.rows.length));await odm('gracz nie pisze do records',G,`insert into public.records(user_id,data) values($1,'{}')`,[obcy]);
ok('Kawa działa',(await jako(obcy,`update public.records set data='{"kawa":2}'`)).affectedRows===1);
{const s2=plik('02_kampania.sql'),ile=async()=>(await pg.query('select count(*)::int n from kampania.kampanie')).rows[0].n;await pg.exec('delete from kampania.kampanie');await pg.exec(s2);ok('bez konta nic',await ile()===0);await pg.exec(s2.replace('KONTO',straznik));ok('kampania',await ile()===1);await pg.exec(s2.replace('KONTO',straznik));ok('tylko raz',await ile()===1)}
await pg.exec(plik('99_usun.sql'));ok('Kawa bez zmian po 99',await odcisk(pg)===przed);ok('nic nie zostało',(await pg.query(`select count(*)::int n from pg_proc where proname like 'kampania\\_%'`)).rows[0].n===0);
console.log(`reguły: ${n-zle}/${n}`);process.exit(zle?1:0);
