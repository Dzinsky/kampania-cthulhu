// Droga postaci: kreator -> tekst -> aplikacja Strażnika, a potem kopia zapasowa.
import http from 'node:http';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const {chromium}=createRequire(process.env.PW||import.meta.url)('playwright');
const root=new URL('../',import.meta.url),typ={html:'text/html',js:'text/javascript'};
const srv=http.createServer(async(q,o)=>{let p=q.url.split('?')[0].slice(1);if(!p||p.endsWith('/'))p+='index.html';try{const b=await readFile(new URL(p,root));o.writeHead(200,{'content-type':typ[p.split('.').pop()]||'text/plain'});o.end(b)}catch{o.writeHead(404);o.end()}}).listen(0);
await new Promise(r=>srv.once('listening',r));const base=`http://127.0.0.1:${srv.address().port}/`;
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),bl=[];
const okno=async()=>{const c=await br.newContext({viewport:{width:360,height:780},hasTouch:true,acceptDownloads:true});await c.route(/googleapis|gstatic/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>bl.push(e.message));return p};
const g=await okno();await g.goto(base);await g.waitForURL('**/gracz/');
const dalej=async()=>{const k=await g.textContent('#krok');await g.click('nav >> text=Dalej');await g.waitForFunction(k=>document.getElementById('krok').textContent!=k,k)},czekaj=()=>g.waitForSelector('#dice',{state:'hidden'});
const zdj=n=>process.env.ZDJ&&g.screenshot({path:`${process.env.ZDJ}/${n}.png`});
assert.match(await g.textContent('header'),/1 września 1921.*Nowy Jork/);await zdj('wstep');await g.click('text=Zaczynam');await g.click('text=Kobieta');await dalej();await g.click('#wst');await g.click('text=Wracam do postaci');await g.waitForSelector('#imie');
await g.click('[data-a=los][data-k=imie]');await g.fill('#wyn','101');await g.click('[data-a=wynik]');assert.equal(await g.inputValue('#imie'),'');
const imie=async w=>{await g.fill('#wyn',w);await g.click('[data-a=wynik]')},tr=()=>g.$$eval('#p-imie button:not(.pusty)',b=>b.map(x=>x.firstChild.textContent));
await imie('00');await imie('100');assert.deepEqual(await tr(),['Winifred']);await imie('1');await imie('50');assert.deepEqual(await tr(),['Winifred','Adele','Irene']);assert.equal(await g.inputValue('#imie'),'');
await g.click('#p-imie >> text=Adele');assert.equal(await g.inputValue('#imie'),'Adele');await zdj('imie3');
await g.click('[data-a=los][data-k=imie]');await g.click('[data-a=rzuc]');await g.waitForTimeout(1600);await zdj('kosci3');const wyniki=await g.$$eval('#dice p',p=>p.map(x=>x.textContent));await czekaj();assert.equal(new Set(await tr()).size,3);assert.deepEqual(await g.$$eval('#p-imie small',b=>b.map(x=>x.textContent)),wyniki);
await g.click('#p-imie button');assert.equal(await g.inputValue('#imie'),(await tr())[0]);
await g.click('[data-a=los][data-k=nazwisko]');await zdj('imie');await g.click('[data-a=rzuc]');await g.waitForTimeout(1500);await zdj('kosc');const k6=await g.$$eval('.die',x=>x.map(y=>+y.textContent)),suma=await g.$$eval('#dice p',x=>x.map(y=>+y.textContent));assert.deepEqual([0,1,2].map(i=>(k6[2*i]+k6[2*i+1])||100),suma);await czekaj();
await g.click('#p-nazwisko button');assert.equal(await g.inputValue('#nazwisko'),await g.$eval('#p-nazwisko button',b=>b.firstChild.textContent));await zdj('oba');
await g.fill('#imie','Zofia');await g.fill('#nazwisko','<Ćma>');await dalej();
await g.fill('#wiek','45');const rok=+await g.inputValue('#ur');assert.ok(rok==1876||rok==1875);await g.fill('#ud','2');await g.selectOption('#um','9');await g.fill('#ur','1876');assert.equal(await g.inputValue('#wiek'),'44');await g.fill('#ud','1');assert.equal(await g.inputValue('#wiek'),'45');
await g.selectOption('#um','2');await g.fill('#ud','30');assert.match(await g.textContent('#wu'),/Nie ma/);await g.fill('#ud','3');await g.fill('#skadr','Łódź <PL>');await zdj('wiek');
/* zmiana miesiąca gry: urodziny latem, wiek zostaje */{const c=await g.evaluate(()=>localStorage.getItem('badacz-v2'));await g.evaluate(c=>{const o=JSON.parse(c);o.ur={d:10,m:7,r:1875};o.czas={rok:1921,miesiac:5,dzien:1};localStorage.setItem('badacz-v2',JSON.stringify(o))},c);await g.reload();assert.equal(await g.inputValue('#wiek'),'45');assert.equal(await g.inputValue('#ur'),'1876');await g.evaluate(c=>localStorage.setItem('badacz-v2',c),c);await g.reload()}
{const c=await g.evaluate(()=>localStorage.getItem('badacz-v2'));for(const usun of [true,false]){await g.evaluate(([c,u])=>{const o=JSON.parse(c);o.ur.r=u?1880:1876;if(u)delete o.czas;else o.czas={rok:1921,miesiac:5,dzien:1};localStorage.setItem('badacz-v2',JSON.stringify(o))},[c,usun]);await g.reload();assert.equal(await g.inputValue('#ur'),'1876');assert.equal(await g.inputValue('#wiek'),'45')}}
await dalej();
await g.evaluate(()=>{const k='badacz-v2',o=JSON.parse(localStorage.getItem(k));delete o.prop.occ;o.occ='Własny zawód';localStorage.setItem(k,JSON.stringify(o))});await g.reload();assert.match(await g.textContent('.los3'),/trzy do wyboru/); // zapis sprzed losowania trzech zawodów
await g.click('[data-a=los][data-k=occ]');for(const w of ['1','100','83','2'])await imie(w);const zw=()=>g.$$eval('#p-occ button:not(.pusty)',b=>b.map(x=>x.firstChild.textContent));assert.deepEqual(await zw(),['Farmer','Przywódca gangu']);assert.equal(await g.locator('#p-occ button:disabled').count(),3);await zdj('zawod2z3');await imie('99');assert.equal((await zw())[2],'Dżentelmen/dama');await zdj('zawod');
await g.click('[data-a=los][data-k=occ]');await g.click('[data-a=rzuc]');await g.waitForTimeout(200);await czekaj();assert.equal(new Set(await zw()).size,3);
{const zle=await g.evaluate(()=>{const z=DANE.zawody;return{kr:document.querySelectorAll('#zaw button').length,n:z.length,nr:new Set(z.map(o=>o.nr)).size,osiem:z.filter(o=>o.f.length+o.c.length!=8).map(o=>o.n)}});assert.deepEqual(zle,{kr:98,n:98,nr:98,osiem:[]})}
await g.fill('#qz','farm');await g.click('#zaw >> text="Farmer"');await dalej();
const cechy=()=>g.$$eval('[data-row]',x=>x.map(y=>+y.querySelector('.kaf')?.textContent||0));
// prawdziwy dotyk przez CDP, a nie zdarzenia udawane w stronie
const cdp=await g.context().newCDPSession(g),sr=async s=>{const b=await g.locator(s).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
const ciag=async(z,na,stop)=>{const a=await sr(z),b=await sr(na),t=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});await t('touchStart',a);for(let i=1;i<=8;i++)await t('touchMove',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8});if(stop)await zdj(stop);await t('touchEnd');await g.waitForTimeout(60)};
assert.deepEqual(await cechy(),Array(8).fill(0));
await ciag('[data-kaf="0"]','[data-row="3"]','ciagniecie');assert.equal((await cechy())[3],80);
await ciag('[data-kaf="7"]','[data-row="3"]');assert.equal((await cechy())[3],40);assert.equal(await g.locator('.pula .kaf').count(),7); // zajęte miejsce: stary kafelek wraca
await ciag('[data-kaf="0"]','[data-row="7"]');await ciag('[data-kaf="0"]','[data-row="3"]');{const c=await cechy();assert.equal(c[3],80);assert.equal(c[7],40)} // zamiana
await ciag('[data-kaf="7"]','[data-pula]');assert.equal((await cechy())[7],0);await ciag('[data-kaf="1"]','#krok');assert.equal(await g.locator('.pula .kaf').count(),7);
await g.tap('[data-kaf="1"]');await g.waitForSelector('[data-kaf="1"][aria-pressed=true]');await g.tap('[data-row="0"]');await g.waitForSelector('[data-row="0"] .kaf');assert.equal((await cechy())[0],70);
await g.click('[data-kaf="1"]');await g.click('[data-pula]',{position:{x:40,y:425}});assert.equal((await cechy())[0],0);await g.focus('[data-kaf="1"]');await g.keyboard.press('Enter');assert.equal(await g.getAttribute('[data-kaf="1"]','aria-pressed'),'true');await g.click('[data-row="0"]');assert.equal((await cechy())[0],70);
await g.evaluate(()=>location.hash='hobby');await g.waitForSelector('text=Najpierw rozdaj cechy');await g.click('text=Przejdź do cech');
for(const [j,i] of [[2,1],[3,2],[4,4],[5,5],[6,6],[7,7]])await ciag(`[data-kaf="${j}"]`,`[data-row="${i}"]`);
assert.deepEqual(await cechy(),[70,60,60,80,50,50,50,40]);assert.equal(await g.evaluate(()=>document.querySelectorAll('.duch').length),0);assert.doesNotMatch(await g.textContent('main'),/Magii/);
await zdj('cechy');await dalej();
assert.match(await g.textContent('.lead'),/Farmer: 240 punktów.*Zręczność ×2/);assert.doesNotMatch(await g.textContent('main'),/Majętność/);
const wybor=['Gadanina','Pływanie'];for(let i=0;i<2;i++)await g.selectOption(`[data-slot="${i}"]`,wybor[i]);
{const c0=await g.evaluate(()=>localStorage.getItem('badacz-v2'));await g.evaluate(()=>{const o=JSON.parse(localStorage.getItem('badacz-v2'));Object.assign(o,{occ:'Naukowiec',slots:{},oz:{}});localStorage.setItem('badacz-v2',JSON.stringify(o))});await g.reload();
const sl=await g.$$eval('[data-spw]',x=>x.filter(e=>/^Nauka/.test(e.ariaLabel)).map(e=>e.dataset.spw)),wyb=(i,k)=>g.selectOption(`[data-spw="${i}"]`,k),bz=k=>g.locator('.sk',{hasText:k}).locator('b').textContent();assert.equal(sl.length,3);assert.equal(await g.locator(`[data-sp="${sl[0]}"]`).count(),0);
await wyb(sl[0],'matematyka');assert.equal(await bz('matematyka'),'10');assert.ok(await g.locator(`[data-spw="${sl[1]}"] option[value=matematyka]`).isDisabled());
await g.fill('[data-p][data-k="Nauka (matematyka)"]','20');await wyb(sl[0],'botanika');assert.equal(await bz('botanika'),'21');
await wyb(sl[1],'*');await g.fill(`[data-sp="${sl[1]}"]`,'historia sztuki');await g.click('#krok');await g.waitForSelector('[data-p][data-k="Nauka (historia sztuki)"]');await zdj('nauka');await g.reload();assert.equal(await g.inputValue(`[data-sp="${sl[1]}"]`),'historia sztuki');await wyb(sl[1],'chemia');assert.equal(await g.locator(`[data-sp="${sl[1]}"]`).count(),0);
await g.evaluate(()=>location.hash='hobby');for(const [r,w,x] of [['Sztuka/Rzemiosło','gotowanie'],['Język obcy','łacina'],['Język obcy','polski'],['Język obcy','*','walijski']]){await g.click(`[data-a=dod][data-k="${r}"]`);if(w=='polski'){assert.ok(await g.locator('#ss option[value=łacina]').isDisabled());await zdj('jezyk')}await g.selectOption('#ss',w);if(x)await g.fill('#sx',x);await g.click('[data-a=ex]');await g.waitForSelector(`[data-p=oi][data-k="${r} (${x||w})"]`)}
await g.fill('[data-p=oi][data-k="Język obcy (walijski)"]','20');assert.equal(await g.locator('.sk',{hasText:'walijski'}).locator('b').textContent(),'21');await g.waitForTimeout(300);await zdj('jezyki');
{const t=await g.evaluate(()=>out());assert.match(t,/Język obcy \(walijski\) 21/);const k=JSON.parse(Buffer.from(t.match(/BADACZ1:(.+):KONIEC/)[1],'base64')).skills.map(x=>x[0]);assert.ok(k.includes('Język obcy (walijski)')&&!k.includes('Język obcy (łacina)'))}

assert.deepEqual(await g.$$eval('[data-a=dod]',x=>x.map(e=>e.dataset.k)),['Język obcy','Nauka','Sztuka/Rzemiosło']);
await g.evaluate(()=>{const o=JSON.parse(localStorage.getItem('badacz-v2'));o.oi={'Sztuka przetrwania (miasto)':15};o.ex=['Sztuka przetrwania (miasto)','Pilotowanie (łódź)'];localStorage.setItem('badacz-v2',JSON.stringify(o))});await g.reload();
assert.deepEqual(await g.locator('.sk',{hasText:/Pilotowanie|przetrwania/}).locator('b').allTextContents(),['1','25']);await g.locator('.sk',{hasText:'przetrwania'}).scrollIntoViewIfNeeded();await zdj('plus');
await g.evaluate(c=>{localStorage.setItem('badacz-v2',c);location.hash='umiejetnosci'},c0);await g.reload()}
const daj=async()=>{for(const k of await g.$$eval('[data-p]',a=>a.slice(0,8).map(x=>x.dataset.k)))await g.fill(`[data-p][data-k="${k}"]`,'35')};
await daj();assert.match(await g.textContent('#pool'),/Zostało 0 z 240/);await zdj('umiej');await dalej();await daj();assert.match(await g.textContent('#pool'),/Zostało 0 z 100/);await dalej();
const kat=t=>g.selectOption('[data-kat]',t),pytanie=()=>g.textContent('#pyt'),opisz=t=>g.fill('[data-o]',t);
assert.equal(await g.locator('[data-o]').count(),0);await zdj('ideologia0');await kat('Okultyzm');const p1=await pytanie();await opisz('Znaki na murach');await kat('Polityka');assert.notEqual(await pytanie(),p1);assert.equal(await g.inputValue('[data-o]'),'');await kat('Okultyzm');assert.equal(await g.inputValue('[data-o]'),'Znaki na murach');assert.equal(await g.textContent('#kat'),'Okultyzm');await zdj('ideologia');await dalej();
const kto=t=>g.selectOption('[data-kat=osoba]',t),pow=t=>g.selectOption('[data-kat=powod]',t);
assert.equal(await g.locator('[data-kat=osoba] option').count(),11);assert.doesNotMatch(await g.textContent('main'),/ponowny rzut/);assert.equal(await g.locator('[data-kat=powod] option').count(),11);
await kto('Dziecko');const po=await pytanie();await pow('Chcesz być od niej lepszy.');assert.equal(await g.textContent('#pow'),'Chcesz być od niej lepsza.');await zdj('powod');await pow('Uwielbiasz tę osobę.');const pu=await pytanie();assert.ok(pu.startsWith(po)&&pu.length>po.length+20);await kto('Mąż, żona albo ukochana osoba');assert.notEqual(await pytanie(),pu);assert.equal(await g.inputValue('[data-kat=powod]'),'Uwielbiasz tę osobę.');
await opisz('Rose <3');for(let i=0;i<2;i++){await g.click('[data-a=rzuc][data-k=powod]');await g.waitForTimeout(200);await czekaj()}assert.equal(await g.inputValue('[data-o]'),'Rose <3');assert.equal(await g.textContent('#kat'),'Mąż, żona albo ukochana osoba');await pow('Dręczy cię żal, że wtedy nie postąpiłeś inaczej.');await zdj('osoba');await dalej();
await g.click('[data-a=rzuc]');await g.waitForTimeout(200);await czekaj();assert.ok((await g.textContent('#kat')).length>3);await opisz('Stary młyn');await zdj('miejsce');await dalej();
{const w=r=>g.locator(`.sh[data-r="${r}"]`),kup=async(r,n=1)=>{for(;n--;)await w(r).first().locator('button').last().click()},dz=t=>g.click(`summary >> text=${t}`),pula=t=>g.textContent('#pool').then(x=>assert.match(x,t));
await pula(/Zostało 10,00 \$ z 10,00/);await zdj('sklep0');
await dz('Broń');await kup('Stary derringer .25 z 5 nabojami');await pula(/2,50/);assert.ok(await w('Bagnet').locator('button').last().isDisabled());await w('Stary derringer .25 z 5 nabojami').locator('button').first().click();await pula(/10,00 \$ z/);
await dz('Kosmetyki');await dz('Środki medyczne');await kup('Igła z nićmi');assert.deepEqual(await w('Igła z nićmi').locator('b').allTextContents(),['1','1']);
await dz('Ubrania');await kup('Ciepły płaszcz');await dz('Bagaż');await kup('Plecak');await dz('Książki');await zdj('ksiazki0');await g.click('[data-a=odm]');await g.selectOption('[data-ods]','');await g.fill('[data-odt]','<b> islandzki');await g.click('[data-a=odm]');assert.equal(await g.locator('[data-odl] .sh').count(),2);await zdj('ksiazki');await g.selectOption('[data-ods]','jidysz');await g.click('[data-a=odm]');await w('Słownik: jidysz').locator('button').first().click();assert.equal(await g.locator('[data-odl] .sh').count(),2);await pula(/Zostało 2,10 \$/);await dz('Jedzenie');await kup('Puszka fasoli',3);await pula(/Zostało 1,80 \$/);await zdj('sklep');
assert.equal(await g.evaluate(()=>{const c={};return DANE.sklep.dzialy.flatMap(x=>x[1]).filter(([n,z])=>n in c?c[n]!=z:(c[n]=z,0)).length}),0)}
await dalej();assert.match(await g.textContent('main'),/coś, co już masz, albo pamiątka bez wartości/);assert.equal(await g.locator('[data-kat=rzecz] option').count(),11);await kat('Kolekcja');
assert.equal(await g.locator('#pod').count(),0);await g.click('[data-a=pod]');{const o=await g.textContent('#pod');for(const x of ['Mydło','Ciepły płaszcz','3 × Puszka fasoli','W kieszeni: 1,80 $'])assert.ok(o.includes(x),x);assert.ok(!o.includes('Bagnet'))}await g.locator('#pod').scrollIntoViewIfNeeded();await zdj('podglad');
await g.click('[data-a=rz][data-k="Puszka fasoli"]');assert.equal(await g.locator('#pod').count(),0);assert.equal(await g.textContent('#wsk'),'Puszka fasoli');await opisz('Puszki po fasoli');await zdj('rzecz');await dalej();assert.match(await g.textContent('main'),/3 × Puszka fasoli.*W kieszeni: 1,80 \$/s);
await g.fill('#ulica','Straciła dom.');await g.fill('#player','Ania');assert.equal(await g.locator('.card li').count(),0);await zdj('gotowe');
assert.doesNotMatch((await g.inputValue('#out')).split('Kod')[0],/Magii|MAG/);await g.reload();
const kod=await g.inputValue('#out');assert.match(kod,/BADACZ1:.+:KONIEC/);
const s=await okno();await s.goto(base+'straznik/');const kasa=()=>s.textContent('.big');
await s.click('text=Dodaj badacza');await s.fill('#im',kod);await s.click('text=Wczytaj postać');await s.waitForSelector('.big');assert.equal(await kasa(),'1,80 $');assert.match(await s.inputValue('#items'),/Słownik: łacina\nSłownik: <b> islandzki/);assert.match(await s.inputValue('#items'),/Mydło\n[^]*Ciepły płaszcz\n[^]*3 × Puszka fasoli/);
const ponow=async()=>{await s.evaluate(()=>location.hash='nowy');await s.fill('#im',kod);await s.click('text=Wczytaj postać');await s.click('text=Zastąp istniejącą kartę');await s.waitForSelector('.big')};await ponow();assert.equal(await kasa(),'1,80 $');
await s.fill('#pc','1,80');await s.click('#p-1');await s.fill('#items','Tylko koc');await ponow();assert.equal(await kasa(),'0,00 $');assert.equal(await s.inputValue('#items'),'Tylko koc');assert.equal(await s.textContent('#ttl'),'Zofia <Ćma>');assert.match(await s.textContent('main'),/Kobieta, Farmer, 45 lat \(ur\. 3 lutego 1876, Łódź <PL>\)/);assert.match(await s.textContent('main'),/Mąż, żona albo ukochana osoba\nDręczy cię żal, że wtedy nie postąpiłaś inaczej\.\nRose <3/);assert.match(await s.textContent('main'),/Okultyzm\nZnaki na murach/);assert.match(await s.textContent('main'),/Rzecz osobistaKolekcja\nPrzedmiot: Puszka fasoli\nPuszki po fasoli/);assert.equal((await s.inputValue('#items')).includes('Kolekcja'),false);
const kon=+await s.inputValue('#c-KON'),hp=+await s.inputValue('#s-hp');await s.fill('#c-KON',String(kon-10));await s.click('#kor');assert.equal(+await s.inputValue('#s-hp'),hp-1);assert.match(await s.textContent('main'),/Korekty wieku wprowadzone/);
await s.fill('#pc','1,55');await s.click('#p1');await s.fill('#pc','0,30');await s.click('#p-1');assert.equal(await kasa(),'1,25 $');
await s.fill('#notes','tajne');await s.waitForTimeout(800);await s.reload();await s.waitForSelector('.big');assert.equal(await kasa(),'1,25 $');assert.equal(await s.inputValue('#notes'),'tajne');
assert.match(await s.textContent('main'),/Straciła dom/);
await s.click('#n2');const [d]=await Promise.all([s.waitForEvent('download'),s.click('#kz')]);const plik=await d.path();
const n=await okno();await n.goto(base+'straznik/#sesje');
const wczytaj=async f=>{const [c]=await Promise.all([n.waitForEvent('filechooser'),n.click('#kw')]);await c.setFiles(f)};
await wczytaj({name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"a":1}')});await n.waitForSelector('text=To nie jest plik');
await wczytaj(plik);await n.click('#toast button');await n.click('#n1');await n.click('text=Zofia');await n.waitForSelector('.big');assert.equal(await n.textContent('.big'),'1,25 $');
for(const p of [g,s,n])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(bl,[]);console.log('aplikacje: OK');await br.close();srv.close();
