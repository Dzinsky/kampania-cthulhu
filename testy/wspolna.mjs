// Wspólna baza: dwoje graczy i Strażnik na prawdziwych regułach. Udajemy tylko serwer Supabase, bez zmian na żywo (aplikacje odpytują bazę).
import http from 'node:http';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import {baza,U,K,KOD} from './baza.mjs';
const {chromium}=createRequire(process.env.PW||import.meta.url)('playwright');
const {pg,jako}=await baza();let ludzie=0,awaria=false;
const root=new URL('../',import.meta.url),typ={html:'text/html',js:'text/javascript'};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),czas=()=>Math.floor(Date.now()/1000)+3600;
const sesja=id=>({access_token:`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:id,role:'authenticated',exp:czas()})}.x`,token_type:'bearer',expires_in:3600,expires_at:czas(),refresh_token:id,user:{id,aud:'authenticated',role:'authenticated'}});
const srv=http.createServer(async(q,o)=>{const p=q.url.split('?')[0],hd={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'},daj=(n,x)=>{o.writeHead(n,hd);o.end(JSON.stringify(x))};
 if(q.method=='OPTIONS')return daj(200,{});let t='';for await(const c of q)t+=c;const d=t?JSON.parse(t):{};
 if(awaria&&/^\/(auth|rest)/.test(p))return daj(503,{message:'awaria'});
 if(p=='/auth/v1/signup'){const id=`00000000-0000-0000-0001-${String(++ludzie).padStart(12,'0')}`;await pg.query('insert into auth.users values($1,null)',[id]);return daj(200,sesja(id))}
 if(p=='/auth/v1/token')return q.url.includes('password')?d.password=='dobre'?daj(200,sesja(d.email[0]=='s'?U.straznik:U.obcy)):daj(400,{error_code:'invalid_credentials',msg:'x'}):daj(200,sesja(d.refresh_token));
 if(p=='/auth/v1/logout')return daj(200,{});
 if(p.startsWith('/rest/v1/rpc/')){const k=Object.keys(d);let u=null;try{u=JSON.parse(Buffer.from(q.headers.authorization.split('.')[1],'base64url')).sub}catch{}
  try{return daj(200,(await jako(u,`select public.${p.slice(13).replace(/\W/g,'')}(${k.map((x,i)=>`${x.replace(/\W/g,'')}=>$${i+1}`).join()}) r`,k.map(x=>d[x]))).rows[0].r)}catch(e){return daj(400,{message:e.message})}}
 let f=p.slice(1);if(!f||f.endsWith('/'))f+='index.html';if(f=='wspolne/ustawienia.js'){o.writeHead(200,{'content-type':'text/javascript'});return o.end('window.BAZA={url:location.origin,klucz:"pub",co:700}')}
 try{const b=await readFile(new URL(f,root));o.writeHead(200,{'content-type':typ[f.split('.').pop()]||'text/plain'});o.end(b)}catch{o.writeHead(404);o.end()}}).listen(0);
await new Promise(r=>srv.once('listening',r));const base=`http://127.0.0.1:${srv.address().port}/`;
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),bl=[];
const okno=async()=>{const c=await br.newContext({viewport:{width:360,height:780},hasTouch:true});await c.route(/googleapis|gstatic/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>bl.push(e.message));return p};
const zdj=(p,n)=>process.env.ZDJ&&p.screenshot({path:`${process.env.ZDJ}/w-${n}.png`});
const az=async(f,t)=>{for(let i=0;i<60;i++){if(await f().catch(()=>false))return;await new Promise(r=>setTimeout(r,100))}assert.fail(t)};
const gracz=async(id,imie)=>{const g=await okno();await g.goto(base+'gracz/#kampania='+KOD);await g.waitForSelector('text=Zaczynam');assert.ok(!g.url().includes(KOD));
 await g.evaluate(([id,imie])=>localStorage.setItem('badacz-v2',JSON.stringify({wst:1,id,imie,nazwisko:'Lis',plec:'Kobieta',player:'Gracz '+imie,occ:'Farmer',map:[0,1,2,3,4,5,6,7],ur:{d:1,m:1,r:1890},luck:50})),[id,imie]);await g.goto(base+'gracz/?x#gotowe');await g.click('[data-a=graj]');await g.click('[data-a=graj]');await g.waitForSelector('#k-hp');return g};
const g=await gracz('ada1','Ada'),h=await gracz('ewa1','Ewa');
const s=await okno();await s.goto(base+'straznik/');const log=async(e,p)=>{await s.fill('#log [name=e]',e);await s.fill('#log [name=h]',p);await s.click('#log button')};
await log('s@x.pl','zle');await s.waitForSelector('text=hasło się nie zgadza');await zdj(s,'logowanie');await log('o@x.pl','dobre');await s.waitForSelector('text=nie prowadzi kampanii');await log('s@x.pl','dobre');
await s.click('text=Ada Lis');await s.waitForSelector('#s-hp');assert.equal(await s.textContent('.big'),'10,00 $');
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
/* drugi telefon z linku, ten sam gracz po utracie konta */
await g.click('nav >> text=Notatki');await zdj(g,'notatki');await g.evaluate(()=>{navigator.clipboard.writeText=t=>(window.skop=t,Promise.resolve())});await g.click('[data-kk=link]');const link=await g.evaluate(()=>window.skop);const g2=await okno();await g2.goto(link);await g2.waitForSelector('#k-hp');assert.equal(await g2.textContent('#ttl'),'Ada Lis');await g2.click('[aria-label="Szczęście, minus 1"]');await az(async()=>await s.inputValue('#s-luck')=='48','drugi telefon');
await g2.evaluate(()=>{const o=localStorage['karta-v1'],k=localStorage['kampania-gracz-id'];localStorage.clear();localStorage['karta-v1']=o;localStorage['kampania-gracz-id']=k});await g2.reload();await g2.waitForSelector('#k-hp');await g2.click('[aria-label="Szczęście, minus 1"]');await az(async()=>await s.inputValue('#s-luck')=='47','odzyskany dostęp');
/* link od Strażnika, sesja, usunięcie karty */
await s.evaluate(()=>{navigator.clipboard.writeText=t=>(window.skop=t,Promise.resolve())});await s.click('#lk');await az(async()=>await s.evaluate(()=>window.skop)==link,'link Strażnika');
await s.click('#back');await s.click('#start');await s.click('#h-ada1');await s.waitForTimeout(500);await g.click('nav >> text=Rzeczy');await g.fill('[data-kd=kw]','0,25');await g.click('text=Wydaję');await s.click('#n2');await az(async()=>/Ada Lis.*−0,25/s.test(await s.textContent('main')),'wydatek w sesji');await s.fill('textarea','Co było');await s.waitForTimeout(900);await s.reload();await s.waitForSelector('textarea');assert.equal(await s.inputValue('textarea'),'Co było');await zdj(s,'sesja');
await s.evaluate(()=>location.hash='nowy');await s.waitForSelector('#lg');await zdj(s,'link');
await s.evaluate(()=>location.hash='b-ada1');await s.waitForSelector('#notes');assert.equal(await s.inputValue('#notes'),'TAJNE');await s.click('#del');await s.click('#del');await g.click('nav >> text=Notatki');await g.waitForSelector('text=Strażnik usunął tę kartę');await az(async()=>!(await s.textContent('main')).includes('Ada Lis'),'usunięta wróciła');assert.match(await s.textContent('main'),/Ewa Lis/);
const z=await okno();await z.goto(base+'gracz/#kampania=zlykod123');await z.waitForSelector('text=Zaczynam');
for(const p of [g,h,s])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(bl,[]);console.log('wspólna baza: OK');await br.close();srv.close();process.exit(0);
