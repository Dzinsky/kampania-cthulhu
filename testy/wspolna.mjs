// Wspólna baza: dwoje graczy i Strażnik na prawdziwych regułach. Udajemy tylko serwer Supabase, bez zmian na żywo (aplikacje odpytują bazę).
import http from 'node:http';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import {baza,U,K,KOD} from './baza.mjs';
const {chromium}=createRequire(process.env.PW||import.meta.url)('playwright');
const {pg,jako}=await baza();let siec=true,awaria=false,puste=0,pelne=0,logow=0;
const root=new URL('../',import.meta.url),typ={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),czas=()=>Math.floor(Date.now()/1000)+3600;
const sesja=id=>({access_token:`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:id,role:'authenticated',exp:czas()})}.x`,token_type:'bearer',expires_in:3600,expires_at:czas(),refresh_token:id,user:{id,aud:'authenticated',role:'authenticated'}});
const srv=http.createServer(async(q,o)=>{const p=q.url.split('?')[0],hd={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'},daj=(n,x)=>{o.writeHead(n,hd);o.end(JSON.stringify(x))};
 if(q.method=='OPTIONS')return daj(200,{});let t='';for await(const c of q)t+=c;const d=t?JSON.parse(t):{};
 if(awaria&&/^\/(auth|rest)/.test(p))return daj(503,{message:'awaria'});
 if(p=='/auth/v1/token')return q.url.includes('password')?d.password=='dobre'?daj(200,sesja(d.email[0]=='s'?U.straznik:U.obcy)):daj(400,{error_code:'invalid_credentials',msg:'x'}):daj(200,sesja(d.refresh_token));
 if(p.startsWith('/auth/v1/signup'))logow++;if(p=='/auth/v1/logout')return daj(200,{});
 if(p.startsWith('/rest/v1/rpc/')){const k=Object.keys(d);let u=null;try{u=JSON.parse(Buffer.from(q.headers.authorization.split('.')[1],'base64url')).sub}catch{}
  try{const w=(await jako(u,`select public.${p.slice(13).replace(/\W/g,'')}(${k.map((x,i)=>`${x.replace(/\W/g,'')}=>$${i+1}`).join()}) r`,k.map(x=>d[x]))).rows[0].r;if(p.endsWith('_karty'))'karty' in w?pelne++:puste++;return daj(200,w)}catch(e){return daj(400,{message:e.message})}}
 if(siec===false)return q.socket.destroy();let f=p.slice(1);if(!f||f.endsWith('/'))f+='index.html';if(f=='wspolne/ustawienia.js'){o.writeHead(200,{'content-type':'text/javascript'});return o.end('window.BAZA={url:location.origin,klucz:"pub",co:700}')}
 try{const b=await readFile(new URL(f,root));o.writeHead(200,{'content-type':typ[f.split('.').pop()]||'text/plain'});o.end(b)}catch{o.writeHead(404);o.end()}}).listen(0);
await new Promise(r=>srv.once('listening',r));const base=`http://127.0.0.1:${srv.address().port}/`;
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),bl=[];
const okno=async()=>{const c=await br.newContext({viewport:{width:360,height:780},hasTouch:true});await c.route(/googleapis|gstatic/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>bl.push(e.message));return p};
const zdj=(p,n)=>process.env.ZDJ&&p.screenshot({path:`${process.env.ZDJ}/w-${n}.png`});
const az=async(f,t)=>{for(let i=0;i<60;i++){if(await f().catch(()=>false))return;await new Promise(r=>setTimeout(r,100))}assert.fail(t)};
const LINK=base+'gracz/#kampania='+KOD;
const loguj=async(g,l,p,nowy)=>{if(!nowy)await g.click('text=Mam już login');await g.fill('[name=login]',l);await g.fill('[name=pin]',p);if(nowy)await g.fill('[name=pin2]',nowy===true?p:nowy);await g.click('form .main')};
const gracz=async(id,imie,pin)=>{const g=await okno();await g.goto(LINK);await g.waitForSelector('[name=login]');assert.ok(!g.url().includes(KOD));assert.equal(await g.locator('text=Zaczynam').count(),0);
 if(imie=='Ada'){await zdj(g,'wejscie');await loguj(g,'Ada','12',true);await g.waitForSelector('text=PIN to od 4');await loguj(g,'Ada','1234','1235');await g.waitForSelector('text=nie są takie same')}else{await loguj(g,'ada','9999',true);await g.waitForSelector('text=już zajęty')}
 await loguj(g,imie,pin,true);await g.waitForSelector('text=Zaczynam');
 await g.evaluate(([id,imie])=>localStorage.setItem('badacz-v2',JSON.stringify({wst:1,id,imie,nazwisko:'Lis',plec:'Kobieta',player:'Gracz '+imie,occ:'Farmer',map:[0,1,2,3,4,5,6,7],ur:{d:1,m:1,r:1890},luck:50})),[id,imie]);await g.goto(base+'gracz/?x#gotowe');await g.click('[data-a=graj]');await g.click('[data-a=graj]');await g.waitForSelector('#k-hp');return g};
const g=await gracz('ada1','Ada','1234'),h=await gracz('ewa1','Ewa','5678');
const s=await okno();await s.goto(base+'straznik/');const log=async(e,p)=>{await s.fill('#log [name=e]',e);await s.fill('#log [name=h]',p);await s.click('#log form button')};
await log('s@x.pl','zle');await s.waitForSelector('text=hasło się nie zgadza');await zdj(s,'logowanie');await log('o@x.pl','dobre');await s.waitForSelector('text=nie prowadzi kampanii');await log('s@x.pl','dobre');
await s.waitForSelector('text=login: Ada');await s.click('text=Ada Lis');await s.waitForSelector('#s-hp');assert.equal(await s.textContent('.big'),'10,00 $');
/* gracz -> Strażnik */
const hp=+await g.inputValue('#k-hp');await g.click('[aria-label="Wytrzymałość, minus 1"]');await az(async()=>+await s.inputValue('#s-hp')==hp-1,'hp nie doszło');
await g.click('nav >> text=Rzeczy');await g.fill('[data-kd=kw]','2');await g.fill('[data-kd=co]','Nocleg');await g.click('text=Wydaję');await az(async()=>await s.textContent('.big')=='8,00 $','pieniądze nie doszły');
await g.click('nav >> text=Notatki');await g.fill('[data-ki=zapiski]','Ktoś mnie śledzi');await s.waitForSelector('text=Ktoś mnie śledzi');await zdj(s,'notes');
/* Strażnik -> gracz, a zmiana gracza w trakcie nie ginie */
await s.fill('#notes','TAJNE');await s.click('#m-san');await g.click('nav >> text=Karta');await g.click('[aria-label="Wytrzymałość, minus 1"]');const san=+await s.inputValue('#s-san');await az(async()=>+await g.inputValue('#k-san')==san,'Poczytalność nie doszła');await az(async()=>+await s.inputValue('#s-hp')==hp-2,'zmiana gracza zginęła');
await s.fill('#pc','1,25');await s.fill('#pw','Dniówka');await s.click('#p1');await g.click('nav >> text=Rzeczy');await az(async()=>await g.textContent('.big')=='9,25 $','wypłata nie doszła');
assert.ok(!(await g.evaluate(()=>JSON.stringify(localStorage))).includes('TAJNE'));assert.ok(!(await h.evaluate(()=>JSON.stringify(localStorage))).includes('Ada'));
/* cofnięcie wydatku już zapisanego w bazie */
await g.fill('[data-kd=kw]','1');await g.click('text=Wydaję');await az(async()=>await s.textContent('.big')=='8,25 $','wydatek');await g.click('#toast button');await az(async()=>await s.textContent('.big')=='9,25 $','cofnięcie');
/* bez zasięgu, z zamknięciem strony */
awaria=true;await g.click('nav >> text=Karta');await g.click('[aria-label="Szczęście, minus 1"]');await g.waitForSelector('text=Brak połączenia');await zdj(g,'brak');await g.reload();await g.waitForSelector('#k-luck');assert.equal(await g.inputValue('#k-luck'),'49');awaria=false;await az(async()=>await s.inputValue('#s-luck')=='49','po powrocie sieci');await az(async()=>!(await g.textContent('main')).includes('Brak połączenia'),'komunikat został');
/* drugi telefon: ten sam link, login i PIN */
await g.click('nav >> text=Notatki');await g.locator('[data-kk=wyloguj]').scrollIntoViewIfNeeded();await zdj(g,'notatki');const g2=await okno();await g2.goto(LINK);await loguj(g2,'Ada','0000');await g2.waitForSelector('text=się nie zgadza');await loguj(g2,'ada','1234');await g2.waitForSelector('#k-hp');assert.equal(await g2.textContent('#ttl'),'Ada Lis');await g2.click('[aria-label="Szczęście, minus 1"]');await az(async()=>await s.inputValue('#s-luck')=='48','drugi telefon');
assert.ok(!(await g2.evaluate(()=>JSON.stringify(localStorage))).includes('1234'));
/* nowy PIN od Strażnika wylogowuje, a niewysłane zmiany czekają */
await s.click('#back');await s.click('text=Nowy PIN');await s.fill('#pn','777');await s.click('text=Ustaw');await s.waitForSelector('text=PIN to od 4');await s.fill('#pn','7777');await s.locator('#ug').scrollIntoViewIfNeeded();await zdj(s,'pin');await s.click('text=Ustaw');await s.waitForSelector('text=Nowy PIN ustawiony');
await g2.waitForSelector('text=Zaloguj się jeszcze raz');await zdj(g2,'ponownie');await loguj(g2,'Ada','1234');await g2.waitForSelector('text=się nie zgadza');await loguj(g2,'Ada','7777');await g2.waitForSelector('#k-hp');await g2.click('[aria-label="Szczęście, minus 1"]');
await g.waitForSelector('text=Zaloguj się jeszcze raz');await loguj(g,'Ada','7777');await g.waitForSelector('#k-hp');await az(async()=>await g.inputValue('#k-luck')=='47','po nowym PIN-ie');
/* wylogowanie i inna osoba na tym samym telefonie */
await g2.click('nav >> text=Notatki');await g2.click('[data-kk=wyloguj]');await g2.click('[data-kk=wyloguj]');await g2.waitForSelector('[name=login]');assert.ok(!(await g2.evaluate(()=>localStorage['karta-v1'])).includes('Ada Lis'));await loguj(g2,'Ewa','5678');await g2.waitForSelector('#k-hp');assert.equal(await g2.textContent('#ttl'),'Ewa Lis');
/* karta przekazana innemu graczowi i z powrotem */
await s.click('text=Ewa Lis');await s.selectOption('#czyja',{label:'Ada'});
await az(async()=>{await g.click('nav >> text=Notatki');return await g.locator('[data-kk=akt]').count()==1},'oddana karta');await s.selectOption('#czyja',{label:'Ewa'});await s.evaluate(()=>location.hash='b-ada1');await s.waitForSelector('#s-hp');assert.equal(await s.$eval('#czyja',x=>x.selectedOptions[0].textContent),'Ada');await s.click('#npk');await s.fill('#pn','8888');await s.locator('#npk').scrollIntoViewIfNeeded();await zdj(s,'pin-karta');await s.click('text=Ustaw');await s.waitForSelector('text=Nowy PIN ustawiony');await g.waitForSelector('text=Zaloguj się jeszcze raz');await loguj(g,'Ada','8888');await g.waitForSelector('#k-hp');
await s.click('#back');await s.click('#start');await s.click('#h-ada1');await s.waitForTimeout(500);await g.click('nav >> text=Rzeczy');await g.fill('[data-kd=kw]','0,25');await g.click('text=Wydaję');await s.click('#n2');await az(async()=>/Ada Lis.*−0,25/s.test(await s.textContent('main')),'wydatek w sesji');await s.fill('textarea','Co było');await s.waitForTimeout(900);await s.reload();await s.waitForSelector('textarea');assert.equal(await s.inputValue('textarea'),'Co było');await zdj(s,'sesja');
await s.evaluate(()=>location.hash='nowy');await s.waitForSelector('#lg');await zdj(s,'link');
await s.evaluate(()=>location.hash='b-ada1');await s.waitForSelector('#notes');assert.equal(await s.inputValue('#notes'),'TAJNE');await s.click('#del');await s.click('#del');await g.click('nav >> text=Notatki');await g.waitForSelector('text=Strażnik usunął tę kartę');await az(async()=>!(await s.textContent('main')).includes('Ada Lis'),'usunięta wróciła');assert.match(await s.textContent('main'),/Ewa Lis/);
const z=await okno();await z.goto(base+'gracz/#kampania=zlykod123');await loguj(z,'Zenek','1234',true);await z.waitForSelector('text=Ten link nie działa');
for(const p of [g,h,s])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
/* instalacja: Chrome uznaje obie strony za aplikacje, bez zasięgu otwierają się z zapisu, a nowa wersja przychodzi od razu */
for(const n of ['gracz','straznik']){const i=await okno();const cdp=await i.context().newCDPSession(i);await i.goto(base+n+'/');await i.waitForSelector('#inst button');const er=(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors;assert.deepEqual(er.filter(e=>e.errorId!='in-incognito'),[],JSON.stringify(er));const mf=JSON.parse((await cdp.send('Page.getAppManifest')).data);assert.equal(mf.name,n=='gracz'?'Karta badacza':'Notes Strażnika');await i.click('#inst .main');await i.waitForSelector('text=menu ⋮');await zdj(i,'inst-'+n);
 await i.evaluate(()=>navigator.serviceWorker.ready);await i.reload();await i.waitForTimeout(300);siec=false;await i.reload();await i.waitForSelector('h1');assert.ok((await i.textContent('body')).length>50);siec=true}
{const i=await okno();await i.goto(base+'gracz/');await i.fill('[name=link]','bzdura');await i.click('text=Dalej');await i.fill('[name=link]',LINK);await i.click('text=Dalej');await i.waitForSelector('[name=pin]')}
{const c=await br.newContext({viewport:{width:390,height:780},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'});await c.route(/googleapis|gstatic/,r=>r.abort());const i=await c.newPage();await i.goto(LINK);await i.waitForSelector('[name=pin]');assert.ok(i.url().endsWith('?k='+KOD));assert.equal(await i.locator('link[rel=manifest]').count(),0);await i.click('#inst .main');await i.waitForSelector('text=Do ekranu początkowego');const j=await (await br.newContext()).newPage();await j.goto(i.url());await j.waitForSelector('[name=pin]')}
{const i=await s.context().newPage();await i.goto(base+'gracz/');await i.waitForSelector('[name=pin]');await i.close()}/* Strażnik wchodzi zwykłym adresem */
{const i=await okno();await i.goto(LINK);await loguj(i,'Ewa','5678');await i.waitForSelector('#k-hp');for(const u of ['gracz/','gracz/index.html','']){const j=await i.context().newPage();await j.goto(base+u);await j.waitForSelector('#k-hp');await j.close()}await i.click('nav >> text=Notatki');await i.click('[data-kk=wyloguj]');await i.click('[data-kk=wyloguj]');await i.goto(base+'gracz/');await i.waitForSelector('[name=pin]')}/* raz otwarty link wystarcza, także po wylogowaniu */
{const i=await okno();await i.goto(base+'gracz/');await i.waitForSelector('[name=link]');await zdj(i,'bez-linku')}
assert.equal(logow,0);assert.equal((await pg.query('select count(*)::int n from auth.users')).rows[0].n,2);assert.ok(puste>pelne);
assert.deepEqual(bl,[]);console.log('wspólna baza: OK');await br.close();srv.close();process.exit(0);
