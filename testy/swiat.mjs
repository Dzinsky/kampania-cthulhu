// Zdjęcia, Znajomości i Mapa: dwoje graczy i Strażnik na prawdziwych regułach bazy.
import http from 'node:http';import {readFile} from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import {baza,U,K,KOD} from './baza.mjs';
const {chromium}=createRequire(process.env.PW||import.meta.url)('playwright');
const {pg,jako}=await baza();let siec=true,awaria=false,puste=0,pelne=0,logow=0;
const root=new URL('../',import.meta.url),typ={css:'text/css',html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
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
const zdj=(p,n)=>process.env.ZDJ&&p.screenshot({path:`${process.env.ZDJ}/s-${n}.png`});
const az=async(f,t)=>{for(let i=0;i<60;i++){if(await f().catch(()=>false))return;await new Promise(r=>setTimeout(r,100))}assert.fail(t)};
const LINK=base+'gracz/#kampania='+KOD;
const loguj=async(g,l,p,nowy)=>{if(!nowy)await g.click('text=Mam już login');await g.fill('[name=login]',l);await g.fill('[name=pin]',p);if(nowy)await g.fill('[name=pin2]',nowy===true?p:nowy);await g.click('form .main')};
import {writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';
/* zdjęcie próbne: prawdziwy duży obraz z przeglądarki */
const PLIK=tmpdir()+'/probne-zdjecie.png';{const p=await okno();await p.setContent('<canvas width=1800 height=2400></canvas>');const d=await p.evaluate(()=>{const c=document.querySelector('canvas'),x=c.getContext('2d'),g=x.createLinearGradient(0,0,1800,2400);g.addColorStop(0,'#734');g.addColorStop(1,'#fc9');x.fillStyle=g;x.fillRect(0,0,1800,2400);x.fillStyle='#322';x.beginPath();x.arc(900,1000,500,0,7);x.fill();return c.toDataURL('image/png')});await writeFile(PLIK,Buffer.from(d.split(',')[1],'base64'));await p.context().close()}
const wybierz=async(p,sel)=>{const [f]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await f.setFiles(PLIK)};
const karta=(id,name,story)=>({id,name,player:'Gracz '+id,occ:'Farmer',age:30,ch:{S:50,KON:50,BC:50,ZR:50,WYG:50,INT:50,MOC:50,WYK:50},hp:10,hpM:10,san:50,luck:50,skills:[],items:'Koc',story,kor:true});
const gracz=async(l,pin,...k)=>{const g=await okno();await g.goto(LINK);await g.waitForSelector('[name=login]');await loguj(g,l,pin,true);await g.waitForSelector('text=Zaczynam');for(const q of k)await pg.query('insert into kampania.badacze(kampania,id,gracz,karta) select $1::uuid,$2,id,$3 from kampania.gracze where login=$4',[K,q.id,JSON.stringify(q),l]);await g.goto(base+'gracz/?x#karta');await g.reload();await g.waitForSelector('#k-hp');return g};
const g=await gracz('Ada','1234',karta('ada1','Ada Lis',{przydomek:'Szpilka',wyglad:'Ruda, piegi'})),h=await gracz('Ewa','5678',karta('ewa1','Ewa Tajna',{wyglad:'Wysoka, w za dużym płaszczu'}));
const s=await okno();await s.goto(base+'straznik/#druzyna');await s.fill('#log [name=e]','s@x.pl');await s.fill('#log [name=h]','dobre');await s.click('#log form button');await s.waitForSelector('.cards');
/* zdjęcie obok opisu postaci */
await g.click('nav >> text=Notatki');await zdj(g,'bez-zdjecia');await wybierz(g,'text=Dodaj zdjęcie');await g.waitForSelector('text=Zdjęcie zapisane');await g.waitForSelector('.wygl img[src^="data:image/jpeg"]');await zdj(g,'zdjecie');
{const n=(await pg.query('select length(dane) n from kampania.obrazy')).rows[0].n;assert.ok(n<260000&&n>3000,'rozmiar '+n)}
await g.click('.wygl .fot');await g.waitForSelector('.fotd img');await zdj(g,'duze');await g.click('.fotd');assert.equal(await g.locator('.fotd').count(),0);
await g.fill('[data-ki="story.wyglad"]','Ruda, piegi, czapka');await az(async()=>/czapka/.test((await pg.query("select karta#>>'{story,wyglad}' w from kampania.badacze where id='ada1'")).rows[0].w),'opis nie doszedł');
await s.reload();await s.click('.cards >> text=Ada Lis');await s.click('#zk-kto');await s.waitForSelector('.fotk img[src^="data:image/jpeg"]');await zdj(s,'zdjecie-s');
await g.click('[data-kk=fotoU]');await az(async()=>(await pg.query('select count(*)::int n from kampania.obrazy')).rows[0].n==0,'zdjęcie zostało');await g.click('#toast button');await g.waitForSelector('.wygl img[src^="data:image/jpeg"]');
/* Znajomości: badacze z ksywy i wyglądu, NPC w kategoriach Strażnika */
await h.click('#cz >> text=Znajomości');await h.waitForSelector('.os >> text=Szpilka');assert.ok(!/Ada|Lis/.test(await h.evaluate(()=>document.body.innerText+JSON.stringify(localStorage))));await g.click('#cz >> text=Znajomości');await g.click('.os >> text=Bez ksywy');await g.waitForSelector('text=w za dużym płaszczu');await g.fill('[data-zn="b:ewa1"]','Pożyczyła mi koc');await az(async()=>/koc/.test((await pg.query("select karta->>'notO' n from kampania.badacze where id='ada1'")).rows[0].n||''),'notatka nie doszła');assert.ok(!/Ewa|Tajna/.test(await g.evaluate(()=>document.body.innerText+JSON.stringify(localStorage))));
await s.waitForSelector('#znab >> text=Pożyczyła mi koc');await s.click('#o-pary');await s.fill('[data-wpis="pary|ada1_ewa1|g"]','Dworzec');await s.locator('#znab').evaluate(e=>e.scrollIntoView());await zdj(s,'para');await g.click('.osg');await g.click('.osg');await g.waitForSelector('text=Dworzec');
await s.click('#znab [data-a=para]');await g.waitForSelector('text=Nie znasz jeszcze nikogo');await s.click('#znab [data-a=para]');await g.waitForSelector('.os');
await s.evaluate(()=>location.hash='npc');await s.click('#o-npc');await s.fill('#nk','Tajny Kowalski');await s.click('.zwin-t >> text=Dodaj NPC');await s.waitForSelector('#dlag');await s.fill('[data-pole$="|kim"]','TAJKIM');await s.fill('[data-pole$="|kat"]','Hobo z Nowego Jorku');await s.fill('[data-pole$="|wyglad"]','Siwa broda');await s.fill('[data-pole$="|tajne"]','TAJNE');await s.click('[data-a=poznal]');await s.waitForSelector('[data-pole$=".g"]');assert.equal(await s.inputValue('[data-pole$=".d"]'),'');await s.fill('[data-pole$=".g"]','Bocznica w Hoboken');await s.fill('[data-pole$=".d"]','1921-09-02');await s.evaluate(()=>document.activeElement.blur());await s.click('[data-a=wygN]');await g.waitForSelector('text=Hobo z Nowego Jorku');assert.equal(await g.locator('.os').count(),2);await s.fill('[data-pole$="|ps"]','Dziadek');await g.click('.os >> text=Dziadek');await g.waitForSelector('text=2 września 1921, Bocznica w Hoboken');
await wybierz(s,'#dlag >> text=Dodaj zdjęcie');await g.waitForSelector('.oss img[src^="data:image/jpeg"]');await zdj(g,'npc');await s.locator('#dlag').evaluate(e=>e.scrollIntoView());await zdj(s,'npc-s');assert.ok(!/TAJ|Kowalski/.test(await g.evaluate(()=>document.body.innerText+JSON.stringify(localStorage))));assert.equal(await h.locator('.os').count(),1);await g.click('.osg[aria-expanded=true]');await zdj(g,'znajomi');
await s.evaluate(()=>location.hash='npc');await s.waitForSelector('.katn >> text=Hobo z Nowego Jorku');await zdj(s,'npc-lista');for(const p of [g,s])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
/* KONIEC */
assert.deepEqual(bl,[]);console.log('zdjęcia, znajomi, mapa: OK');await br.close();srv.close();process.exit(0);
