/* Wirtualna karta postaci gracza. Kreator oddaje jej gotową postać, a karta żyje dalej w trakcie sesji.
   Zapis jest zawsze w przeglądarce, a gdy jest wspólna baza (WSPOLNA), także tam. */
window.KARTA=({$,E,zl,num,rnd,rzut,toast,CH,PODST,rysujWszystko,poWejsciu})=>{
const KEY='karta-v1',W=window.WSPOLNA,CK=Object.keys(CH),ZAK=[['karta','Cechy'],['karta-um','Umiejętności'],['karta-wa','Walka'],['karta-rz','Ekwipunek'],['karta-no','Notatki']],CZE=[['karta','Karta'],['karta-zn','Znajomości'],['karta-ma','Mapa']];
const HI=[['wyglad','Wygląd'],['ulica','Początek życia w drodze'],['wiara','Ideologia'],['ktos','Ważna osoba'],['miejsce','Ważne miejsce'],['rzecz','Przedmiot osobisty'],['fobia','Fobia'],['mania','Mania']],ST=[['hp','Wytrzymałość'],['san','Poczytalność'],['luck','Szczęście']];
let K={akt:'',karty:{}},premia=0,szuk='',wszystkie=false,popr=false,pewne='',wiecej=false,czeka=false,F={},stanBazy='',ost=null,trwa=false,znow=false,schN='',nowyS=false,stO='',tz;
/* rzuty w aplikacji są dodatkiem dla gry bez kostek: domyślnie ukryte, włącza je kostka u góry, osobno na każdym urządzeniu */
const RK='karta-rzuty';let RZ=false;try{RZ=localStorage.getItem(RK)=='1'}catch(e){}
const kostka=u=>{const b=$('kostka');b.hidden=u;b.setAttribute('aria-pressed',RZ);b.setAttribute('aria-label',RZ?'Rzuty w aplikacji: włączone':'Rzuty w aplikacji: wyłączone')};
/* imię z ulicznym przydomkiem; przydomek leży w historii postaci, więc baza nie potrzebuje nowego pola */
const pelne=k=>{const p=(k.story?.przydomek||'').trim();return (k.name||'')+(p?` „${p}”`:'')};
const c=()=>K.karty[K.akt],uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const zapisz=()=>{try{localStorage.setItem(KEY,JSON.stringify(K));if($('note').textContent==NIE)$('note').textContent=''}catch(e){$('note').textContent=NIE}};
const NIE='Ta przeglądarka nie zapamięta karty. Skopiuj ją w zakładce Notatki, zanim zamkniesz stronę.';
const wczytaj=x=>{try{x=x||JSON.parse(localStorage.getItem(KEY))}catch(e){}if(x&&x.karty){K=x;if(!K.karty[K.akt])K.akt=Object.keys(K.karty)[0]||''}};
const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)&&document.activeElement.type!='checkbox';
const naKarcie=()=>/^karta/.test(location.hash.slice(1))||!location.hash.slice(1),odswiez=mus=>{if(!mus&&!naKarcie())return;typing()&&!mus?czeka=true:rysujWszystko()};
const umj=k=>(Array.isArray(k.skills)?k.skills:[]).filter(x=>x&&typeof x=='object'),kasa=x=>x.kasa.reduce((a,w)=>a+num(w.c),0);
/* zmiana pól karty: lista „zm” czeka na wysłanie do bazy */
function zmien(ch,x=c()){x.k={...x.k,...ch};if(x.w)x.zm={...x.zm,...ch};zapisz();pozniej()}
/* co wolno graczowi: w trakcie sesji, na której jest, a pieniądze dopiero za zgodą Strażnika; bez wspólnej bazy nie ma sesji, więc wolno zawsze */
const gw=x=>!W||x.gw!==false,PAPIER='Gotówka w kieszeni, policz banknoty';
const gra=x=>!W||!!x.gra,got=x=>!W||!!(x.gra&&x.got);
/* zaznaczenia do rozwoju wspólne ze Strażnikiem: „zt” czeka na wysłanie, każde osobno, żeby nie nadpisać jego zaznaczeń */
const zeZn=(l,zt)=>l.map(s=>s.n in zt?{...s,t:zt[s.n]}:s);
function zaznacz(n,t,x=c()){x.k={...x.k,skills:zeZn(umj(x.k),{[n]:t})};if(x.w)x.zt={...x.zt,[n]:t};zapisz();pozniej()}
const pozniej=()=>{if(baza()){clearTimeout(tz);tz=setTimeout(sync,500)}};

/* ---------- wspólna baza ---------- */
async function wyslij(x){
 if(!x.w){const k=x.k,ks=[...x.kasa];await W.dodaj(x.id,k,ks);x.w=true;x.zm=Object.fromEntries(Object.entries(x.k).filter(([p,v])=>k[p]!==v));x.kd=x.kasa.filter(w=>!ks.includes(w)).map(w=>w.id);x.ku=ks.filter(w=>!x.kasa.includes(w)).map(w=>w.id);zapisz()}
 /* ekwipunek osobno: x.ib to stan z bazy, od którego zaczął gracz, więc rzecz dostana w tej samej chwili nie zginie */
 if('items' in x.zm){const it=x.zm.items,ok=await W.rzeczy(x.id,it,x.ib??'');znak='';if(ok)x.ib=it;else if(gra(x))toast('Ekwipunek właśnie się zmienił. Zrób to jeszcze raz.');if(!ok||x.zm.items===it){const {items:_,...r}=x.zm;x.zm=r}}
 const {items:_,...zm}=x.zm;if(Object.keys(zm).length){await W.zmien(x.id,zm);x.zm=Object.fromEntries(Object.entries(x.zm).filter(([p,v])=>zm[p]!==v))}
 for(const [n,t] of Object.entries(x.zt||{})){if(!await W.zaznacz(x.id,n,t)){/* sesja już się skończyła: wraca stan z bazy */znak='';x.gra=false;toast('Sesja już nie trwa, więc zaznaczenie się nie zapisało.')}if(x.zt[n]===t)delete x.zt[n]}
 for(const [o,t] of Object.entries(x.zn||{})){await W.notatka(x.id,o,t);if(x.zn[o]===t)delete x.zn[o]}
 const kd=[...x.kd];if(kd.length){await W.kasa(x.id,x.kasa.filter(w=>kd.includes(w.id)));znak='';x.kd=x.kd.filter(i=>!kd.includes(i))}
 for(const i of [...x.ku]){await W.usun(x.id,i);znak='';x.ku=x.ku.filter(j=>j!=i)}
 zapisz()}
const czekaZmiana=()=>Object.values(K.karty).some(x=>!x.brak&&(!x.w||Object.keys(x.zm).length||Object.keys(x.zt||{}).length||Object.keys(x.zn||{}).length||x.kd.length||x.ku.length));
async function sync(){if(!baza())return;if(trwa){znow=true;return}trwa=true;let nowe=false;const byl=stanBazy,kto=W.login();
 try{for(const x of Object.values(K.karty))if(!x.brak)try{await wyslij(x)}catch(e){/* Strażnik usunął kartę */if(x.w&&/nie ma karty/.test(e?.message))x.brak=true;else throw e}
  const s=await W.karty(znak);
  if(s.blad)throw Error('brak sesji');
  if(baza()&&W.login()==kto){
   if(s.karty){nowe=true;for(const x of Object.values(K.karty))if(x.w&&!s.karty[x.id])x.brak=true;
    for(const id in s.karty){const b=s.karty[id];/* karta z innego telefonu */if(!K.karty[id])K.karty[id]={...pusta(id,{}),w:true};if(!K.akt)K.akt=id;
     const x=K.karty[id];x.brak=false;x.gra=!!b.gra;x.got=!!b.got;x.gw=b.gw!==false;x.zam=b.zam||[];x.zal=b.zal||[];x.zgl=b.zgl||{};x.foto=b.foto||'';x.os=b.osoby||[];x.ms=b.miejsca||[];if(Object.keys(x.zn||{}).length)b.karta.notO={...b.karta.notO,...x.zn};przy[id]={obok:b.obok||[],szuka:b.szuka||[]};if(!('items' in x.zm))x.ib=b.karta.items||'';x.k={...b.karta,...x.zm};if(Array.isArray(x.k.skills)){/* przy niewysłanych poprawkach umiejętności zaznaczenia i tak bierzemy z bazy */if(x.zm.skills){const zb=Object.fromEntries(umj(b.karta).map(s=>[s.n,!!s.t]));x.k.skills=umj(x.k).map(s=>({...s,t:!!zb[s.n]}))}if(Object.keys(x.zt||{}).length)x.k.skills=zeZn(umj(x.k),x.zt)}x.kasa=[...b.kasa.filter(w=>!x.ku.includes(w.id)&&!x.kd.includes(w.id)),...x.kasa.filter(w=>x.kd.includes(w.id))]}}
   if(nowe&&window.FOTO)FOTO.zostaw(new Set(Object.values(K.karty).flatMap(x=>[x.foto&&`badacz/${x.id}@${x.foto}`,...(x.os||[]).map(o=>o.f&&`${o.t=='b'?'badacz':'npc'}/${o.id}@${o.f}`)]).filter(Boolean)));znak=s.znak;zapisz();stanBazy=''}
 }catch(e){if(/brak sesji/.test(e?.message)){W.zapomnij();znak='';log.blad='Zaloguj się jeszcze raz. Jeśli Strażnik zmienił Ci PIN, wpisz nowy.';nowe=true}else stanBazy='Brak połączenia ze wspólną bazą. Zmiany są na tym telefonie i wyślą się później.'}
 if(!sluchaj){sluchaj=true;W.nasluch(sync)}trwa=false;if(nowe||byl!=stanBazy)odswiez(nowe&&!baza());if(znow){znow=false;pozniej()}}
let sluchaj=false,znak='';
/* kto jest obok i co pozwolił zobaczyć Strażnik: tylko w pamięci, nigdy w zapisie telefonu */
const przy={},obok=x=>gra(x)&&przy[x.id]?.obok||[],szuka=x=>gra(x)&&przy[x.id]?.szuka||[];
let dajN='';

/* ---------- login i PIN ---------- */
const log={nowy:true,login:'',blad:'',trwa:false};
const BL={link:'Ten link nie działa. Poproś Strażnika o nowy.',login:'Login musi mieć od 2 do 30 znaków.',pin:'PIN to od 4 do 12 cyfr.',zajety:'Ten login jest już zajęty. Wybierz inny albo przejdź do „Mam już login”.',zle:'Login albo PIN się nie zgadza.',pelno:'W tej kampanii nie ma już miejsca na nowych graczy.'};
function wejscie(){$('ttl').textContent='Hobo 1921';$('krok').textContent='Zew Cthulhu';$('nv').innerHTML=$('cz').innerHTML='';
 if(!W.kod()){if(!$('v').querySelector('[data-kf=link]'))$('v').innerHTML='<form class="new" data-kf="link"><h2>Potrzebny jest link od Strażnika</h2><p>Znajdź go w wiadomości od osoby, która prowadzi grę, i otwórz. Wystarczy raz, potem ta aplikacja go pamięta.</p><label>Możesz też wkleić link tutaj<input name="link" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="main">Dalej</button><p class="soft">Prowadzisz grę? Zaloguj się w tej przeglądarce do <a href="../straznik/" style="color:inherit">Notesu Strażnika</a>, a ten ekran zniknie. Link dla graczy skopiujesz tam w zakładce Drużyna.</p></form>';return}
 const f=$('v').querySelector('form[data-kf=wejscie]');if(f&&f.dataset.nowy==String(log.nowy)){f.querySelector('.neg').textContent=log.blad;f.querySelector('.main').disabled=log.trwa;return}
 $('v').innerHTML=`<div class="two" style="max-width:520px"><button data-kk="tryb" data-k2="1" aria-pressed="${log.nowy}">Pierwszy raz</button><button data-kk="tryb" data-k2="" aria-pressed="${!log.nowy}">Mam już login</button></div>
 <form class="new" data-kf="wejscie" data-nowy="${log.nowy}"><p>${log.nowy?'Wymyśl login i PIN. Zapamiętaj je, bo wejdziesz nimi do swojej postaci na każdym telefonie.':'Wpisz swój login i PIN.'}</p>
 <label>Login<input name="login" maxlength="30" value="${E(log.login)}" autocomplete="username" autocapitalize="off" spellcheck="false"></label><label>PIN<input name="pin" type="password" inputmode="numeric" maxlength="12" placeholder="co najmniej 4 cyfry" autocomplete="${log.nowy?'new-password':'current-password'}"></label>
 ${log.nowy?'<label>Powtórz PIN<input name="pin2" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></label>':''}
 <button class="main">${log.nowy?'Zakładam':'Wchodzę'}</button><p class="neg" role="alert">${E(log.blad)}</p><p class="soft">Nie pamiętasz loginu albo PIN-u? Napisz do Strażnika.</p></form>`;$('v').querySelector('.main').disabled=log.trwa}
async function wchodzi(f){const l=f.elements.login.value.trim(),p=f.elements.pin.value;log.login=l;log.blad=l.length<2?BL.login:!/^\d{4,12}$/.test(p)?BL.pin:log.nowy&&p!=f.elements.pin2.value?'PIN-y nie są takie same.':'';if(log.blad)return wejscie();
 log.trwa=true;wejscie();let r;const byl=K.login;try{r=await W[log.nowy?'zaloz':'wejdz'](l,p)}catch(e){r={blad:'siec'}}log.trwa=false;
 if(r.blad){log.blad=r.blad=='blokada'?`Za dużo błędnych prób. Spróbuj za ${r.minuty} min albo poproś Strażnika o nowy PIN.`:BL[r.blad]||'Nie udało się połączyć. Spróbuj jeszcze raz.';return wejscie()}
 log.blad='';/* ktoś inny na tym samym telefonie: karty poprzedniej osoby znikają z niego, w bazie zostają */
 if(byl&&byl!=r.login){K={akt:'',karty:{}}}K.login=r.login;znak='';zapisz();$('v').innerHTML='<p>Wczytuję…</p>';await sync();await poWejsciu();wejdzie()}
const wejdzie=()=>{location.hash=c()?'karta':'';rysujWszystko()};
const baza=()=>!!(W?.kod()&&W.zalogowany());

/* ---------- karta z kodu i kod z karty ---------- */
const pusta=(id,k)=>({id,k,kasa:[],rzuty:[],zm:{},kd:[],ku:[],w:false,brak:false});
const str=(x,n)=>typeof x=='string'?x.slice(0,n):'',lim=(x,m)=>Math.max(-9,Math.min(m,Math.round(num(x))));
function zKodu(t){const m=/BADACZ1:([A-Za-z0-9+/=\s]+):KONIEC/.exec(t||'');if(!m)return null;
 try{const o=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(m[1].replace(/\s/g,'')),z=>z.charCodeAt()))),name=str(o.name,80).trim();if(!name||!Array.isArray(o.skills))return null;
  const ch=Object.fromEntries(CK.map(k=>[k,lim(o.ch?.[k],99)])),x=pusta(str(o.id,40)||uid(),{name,player:str(o.player,80),sex:str(o.sex,30),born:str(o.born,40),bplace:str(o.bplace,60),age:lim(o.age,120),occ:str(o.occ,80),ch,ch0:{...ch},kor:false,hp:lim(o.hp,99),hpM:lim(o.hpM??o.hp,99),san:lim(o.san,99),mp:lim(o.mp,99),mpM:lim(o.mpM??o.mp,99),luck:lim(o.luck,99),mov:lim(o.mov,20),db:str(o.db,8),bld:lim(o.bld,9),how:str(o.how,900),
   skills:o.skills.slice(0,150).filter(Array.isArray).map(([n,v,z,s,u])=>({n:str(n,90),v:lim(v,99),s:lim(s??v,99),t:!!u,z:!!z})).filter(s=>s.n),story:Object.fromEntries([['przydomek'],...HI].map(([k])=>[k,str(o.story?.[k],3000)])),items:str(o.items,3000),zapiski:str(o.zapiski,6000),stale:false});
  const g=lim(o.cash,1e9);if(g)x.kasa=[{id:uid(),c:g,w:o.gra?'Z kopii karty':'Na start',at:Date.now(),start:!o.gra}];return x}catch(e){return null}}
function kod(x){const k=x.k,b={id:x.id,gra:1,...Object.fromEntries(['name','player','sex','born','bplace','age','occ','ch','hp','hpM','san','mp','mpM','luck','mov','db','bld','how','story','items','zapiski'].map(p=>[p,k[p]])),skills:umj(k).map(s=>[s.n,s.v,s.z?1:0,s.s,s.t?1:0]),cash:gw(x)?kasa(x):0};
 return `Badacz: ${pelne(k)} (gra: ${k.player||'?'})\nWytrzymałość ${num(k.hp)} z ${num(k.hpM)}, Poczytalność ${num(k.san)}, Szczęście ${num(k.luck)}\n${gw(x)?`Pieniądze: ${zl(kasa(x))}\n`:''}\nKod karty:\nBADACZ1:${btoa(Array.from(new TextEncoder().encode(JSON.stringify(b)),z=>String.fromCharCode(z)).join(''))}:KONIEC`}

/* ---------- rzuty ---------- */
const PR=[[0,'Zwykły rzut'],[1,'Kość premiowa'],[2,'Dwie kości premiowe'],[-1,'Kość karna'],[-2,'Dwie kości karne']];
const poziom=(r,v)=>r==1?'Krytyczny sukces':r==100||r>=96&&v<50?'Pech':r<=Math.floor(v/5)?'Ekstremalny sukces':r<=Math.floor(v/2)?'Trudny sukces':r<=v?'Sukces':'Porażka';
const udany=p=>/ukces/.test(p);
function k100(){const j=rnd(10)-1,w=Array.from({length:1+Math.abs(premia)},()=>(rnd(10)-1)*10+j||100);return[premia<0?Math.max(...w):Math.min(...w),w]}
function rzuc(n,v,um){const [r,w]=k100(),p=premia,x=c();rzut(100,[r],()=>{premia=0;ost={n,v,r,w,p,um,l:poziom(r,v)};x.rzuty=[{n,v,r,l:ost.l,at:Date.now()},...x.rzuty].slice(0,30);zapisz();rysujWszystko();$('wynik').querySelector('.main')?.focus({preventScroll:true})})}
function kosc(n){const r=rnd(n),x=c();rzut(n,[r],()=>{x.rzuty=[{n:'1K'+n,r,at:Date.now()},...x.rzuty].slice(0,30);zapisz();rysujWszystko();toast(`1K${n}: ${r}`)})}
const panel=()=>{let o=$('wynik');if(!o){o=document.createElement('div');o.id='wynik';o.setAttribute('role','status');document.body.append(o)}o.hidden=!ost;if(!ost)return o.innerHTML='';const s=ost,u=s.um&&udany(s.l)&&umj(c().k).find(x=>x.n==s.um);
 o.innerHTML=`<div class="row" style="flex-wrap:nowrap"><div><b>${E(s.n)}</b><p class="m ${udany(s.l)?'':'neg'}">${s.l}</p></div><div class="cash big">${s.r}</div></div><p class="soft">Próg ${s.v}, trudny ${Math.floor(s.v/2)}, ekstremalny ${Math.floor(s.v/5)}.${s.p?` ${PR.find(p=>p[0]==s.p)[1]}, wyniki: ${s.w.join(', ')}.`:''}</p><div class="row">${u&&gra(c())&&!u.t&&!/^(Majętność|Mity Cthulhu)$/.test(u.n)?'<button data-kk="uzyta">Zaznacz do rozwoju</button>':'<span></span>'}<button class="main" data-kk="zamknij">Gotowe</button></div>`};

/* ---------- widoki ---------- */
const wybPr=()=>!RZ?'':`<div class="pr"><label class="soft" for="k-pr">Następny rzut</label><select id="k-pr">${PR.map(([v,t])=>`<option value="${v}" ${v==premia?'selected':''}>${t}</option>`).join('')}</select></div>`;
const pole=(k,t,v,x='')=>`<label>${t}<input data-ki="${k}" value="${E(v)}" ${x} autocomplete="off"></label>`,li='inputmode="numeric"';
/* rany zaznacza Strażnik, gracz je tylko widzi */
const rany=k=>{const r=k.rany||{},l=[r.c&&'Ciężka rana',r.u?'Umierający':(r.n||num(k.hp)<=0)&&'Nieprzytomny'].filter(Boolean);return l.length?`<p class="neg rany"><b>${l.join(', ')}</b></p>`:''};
const V={
karta(x){const k=x.k,ch=k.ch||{},za=!gra(x)&&x.zal||[];return `${za.length?zaleg(x,za):''}<div class="sta">${ST.map(([f,t])=>`<button data-kk="otwS" data-k2="${f}" aria-expanded="${stO==f}"><small>${t}</small><span><b id="k-${f}">${num(k[f])}</b>${f=='hp'?'/'+num(k.hpM):''}</span></button>`).join('')}</div>${rany(k)}${ST.filter(([f])=>f==stO).map(([f,t])=>`<div class="tr"><div class="row"><label for="k-w">${t}</label>${f=='hp'||!RZ?'':`<button class="link" data-kk="stat" data-k2="${f}">Rzuć</button>`}</div><div class="tr3"><button data-kk="pm" data-k2="${f},-1" aria-label="${t}, minus 1">−</button><input id="k-w" data-ki="${f}" ${li} value="${num(k[f])}"><button data-kk="pm" data-k2="${f},1" aria-label="${t}, plus 1">+</button></div></div>`).join('')}
 <section aria-label="Cechy" class="cechy">${popr?`<div class="chs">${CK.map(z=>pole('ch.'+z,z,num(ch[z]),li)).join('')}</div><div class="chs">${pole('hpM','Maks. Wytrz.',num(k.hpM),li)}${pole('mov','Ruch',num(k.mov),li)}${pole('db','Mod. obr.',k.db)}${pole('bld','Krzepa',num(k.bld),li)}</div>`
 :`${wybPr()}<div class="ce2">${CK.map(z=>`<${RZ?`button data-kk="cecha" data-k2="${z}"`:'div'}><span>${CH[z]}</span><b>${num(ch[z])}</b><small>${Math.floor(num(ch[z])/2)} / ${Math.floor(num(ch[z])/5)}</small></${RZ?'button':'div'}>`).join('')}</div><p>Ruch <b>${num(k.mov)}</b>, modyfikator obrażeń <b>${E(k.db||'0')}</b>, Krzepa <b>${num(k.bld)}</b></p>`}</section>
 ${!RZ?'':`<section><h2>Inne kości</h2><div class="kosci">${[3,4,6,8,10,20].map(n=>`<button data-kk="kosc" data-k2="${n}">1K${n}</button>`).join('')}</div></section>
 <section><h2>Ostatnie rzuty</h2><ul>${x.rzuty.slice(0,wiecej?30:5).map(r=>`<li><span>${E(r.n)}${r.l?`<small>${E(r.l=='Krytyczna porażka'?'Pech':r.l)}, próg ${num(r.v)}</small>`:''}</span><b>${num(r.r)}</b></li>`).join('')||'<li class="soft">Dotknij cechy albo umiejętności, żeby rzucić k100.</li>'}</ul>${x.rzuty.length>5?`<button class="link" data-kk="wiecej">${wiecej?'Pokaż mniej':'Pokaż więcej'}</button>`:''}</section>`}`},
'karta-um':x=>`${popr?'':wybPr()}<input id="k-szuk" value="${E(szuk)}" placeholder="Szukaj umiejętności" aria-label="Szukaj umiejętności"><p class="soft" style="margin-top:8px">${popr?'Popraw wartości albo dopisz umiejętność.':[RZ&&'Dotknij umiejętności, żeby rzucić.',gra(x)&&(W?'Trwa sesja: zaznacz':'Zaznacz')+' umiejętności do rozwoju.'].filter(Boolean).join(' ')}</p><ul id="k-um">${lista(x)}</ul>${popr?`<form class="pay" data-kf="um" style="grid-template-columns:1fr 70px auto"><input name="n" maxlength="90" placeholder="Umiejętność" aria-label="Umiejętność"><input name="v" ${li} placeholder="%" aria-label="Wartość"><button>Dodaj</button></form>`:`<button class="link" data-kk="wszystkie">${wszystkie?'Pokaż tylko rozwinięte':'Pokaż wszystkie umiejętności'}</button>`}`,
'karta-wa'(x){const k=x.k,{pod,sch}=uz(x),u=umie(k,'Unik');return `${wybPr()}<p style="margin:0 0 12px">Wytrzymałość <b>${num(k.hp)}</b> z ${num(k.hpM)}, modyfikator obrażeń <b>${E(k.db||'0')}</b>, Krzepa <b>${num(k.bld)}</b></p>${rany(k)}${pod.map((b,i)=>kartaB(b,RZ?i:null)).join('')}
 <div class="bron"><div class="row" style="flex-wrap:nowrap"><h3>Unik</h3><span class="pg">${prog(u)}</span></div>${RZ?'<div class="row at"><button class="main" data-kk="unik">Rzuć na Unik</button></div>':''}</div>${sch.length?`<section style="margin-top:20px"><h2>W schowkach</h2><p class="soft" style="margin-bottom:10px">Tej broni nie masz teraz pod ręką.</p>${sch.map(b=>kartaB(b)).join('')}</section>`:''}`},
'karta-rz'(x){const w=miejsca(x),g=przySobie(x,w),wS=kasa(x)-g;return `${gw(x)?`<div class="cash big ${g<0?'neg':''}">${zl(g)}</div>`:`<p class="papier">${PAPIER}</p>`}${wS&&gw(x)?`<p class="soft" id="wsch">Tyle masz w plecaku. W schowkach: ${zl(wS)}.</p>`:''}
 ${!got(x)?'':`<form class="pay" data-kf="kasa" style="grid-template-columns:1fr 1fr">${pola('dol','cen')}<div class="two"><button type="button" data-kk="plac" data-k2="-1">Wydaję</button><button type="button" class="main" data-kk="plac" data-k2="1">Dostaję</button></div></form>`}
 <section><h2>Ekwipunek</h2>${w[0].l.map(obok(x).length?pozDaj:pozycja).join('')||'<p class="soft">Nic przy sobie.</p>'}</section>
 ${!gra(x)?(w.length>1?`<section><h2>Schowki</h2>${w.slice(1).map(m=>m.zam?zamk(m):`<details><summary>${E(m.n)}<small>${wSrodku(m,x)}</small></summary>${m.z?`<div class="sh jed"><span>Pieniądze</span><b>${gw(x)?zl(m.z):'policz banknoty'}</b></div>`:''}${m.l.map(pozycja).join('')||(m.z?'':'<p class="soft">Pusty.</p>')}</details>`).join('')}</section>`:''):`<section><h2>Schowki</h2>${obce(x)}${w.length>1?w.slice(1).map(m=>m.zam?zamk(m):`<button class="schk" data-kk="otworz" data-k2="${E(m.n)}"><span>${E(m.n)}</span><small>${wSrodku(m,x)}</small></button>`).join(''):'<p class="soft" style="margin-bottom:10px">Nie musisz nosić wszystkiego przy sobie. Do schowka włożysz przedmioty i pieniądze.</p>'}${nowyS?`<form class="prz" data-kf="miejsce"><label>Nazwa schowka<input data-kd="ms" value="${E(F.ms)}" maxlength="60" placeholder="np. skrzynia w noclegowni"></label><button class="main">Dodaj</button></form>`:'<button class="szer" data-kk="nowyS">Dodaj schowek</button>'}</section>`}`},
'karta-sch'(x){const w=miejsca(x),m=w[otwarty(w)];return `<div class="row" style="flex-wrap:nowrap;margin-bottom:12px"><p>Dotknij przedmiotu, żeby go przełożyć.</p><button class="main" data-kk="wroc">Gotowe</button></div><div class="kols">${kolumna(w[0],gw(x)?przySobie(x,w):null,0)}${kolumna(m,gw(x)?m.z:null,1)}</div>
 ${!got(x)?'':`<form class="prz" data-kf="sch" style="margin-top:16px"><b>Przełóż pieniądze</b><div class="two">${pola('sd','sc')}<button type="button" data-kk="wloz" data-k2="-1">← Do plecaka</button><button type="button" data-kk="wloz" data-k2="1">Do schowka →</button></div></form>`}
 <button class="link neg" data-kk="usunM" style="margin-top:12px">Usuń schowek</button>`},
/* Znajomości: tylko to, co przysłała baza. Najpierw inni badacze, potem osoby w kategoriach Strażnika. */
'karta-zn'(x){const os=x.os||[],gr=[['Inni badacze',os.filter(o=>o.t=='b')],...[...new Set(os.filter(o=>o.t!='b').map(o=>o.kat))].sort((a,z)=>!a-!z||a.localeCompare(z,'pl')).map(q=>[q||'Pozostali',os.filter(o=>o.t!='b'&&o.kat==q)])].filter(q=>q[1].length);
 return gr.map(([n,l])=>`<section class="zna"><h2>${E(n)}</h2>${l.map(o=>osoba(x,o)).join('')}</section>`).join('')||'<p class="soft">Nie znasz jeszcze nikogo. Poznane osoby pojawią się tutaj same.</p>'},
/* Mapa: tylko miejsca odkryte przez tę postać, tak jak przysłała je baza. */
'karta-ma'(x){const l=x.ms||[];if(!window.MAPA)return '<p class="soft">Mapa wczyta się po połączeniu z internetem.</p>';
 return `<div class="mapa">${MAPA.rys(E)}<div class="mzoom"><button data-zo="1.8" aria-label="Przybliż">+</button><button data-zo="0.55" aria-label="Oddal">−</button></div><div class="mopis" id="mopis">${opisM(x)}</div></div>${l.length?`<div style="margin-top:14px">${l.map(o=>`<button class="msca" data-kk="mscP" data-k2="${E(o.k)}">${znakM(o)}<span>${E(o.n||'Bez nazwy')}${o.x==null?'<small>Nie wiesz dokładnie, gdzie to jest</small>':''}</span></button>`).join('')}</div>`:'<p class="soft" style="margin-top:14px">Nie znasz jeszcze żadnego miejsca. Odkryte miejsca pojawią się tutaj same.</p>'}<p class="soft" style="margin-top:16px;font-size:14px">Mapa poglądowa, stan z 1921 roku. Dane: NYC Department of City Planning, Overture Maps, © autorzy OpenStreetMap.</p>`},
'karta-no'(x){const k=x.k,s=k.story||{},inne=Object.values(K.karty),wb=baza();return `<label>Notatki z gry<textarea data-ki="zapiski" maxlength="6000" style="min-height:220px" placeholder="Tropy, imiona, długi…">${E(k.zapiski)}</textarea></label>
 <section><h2>Historia</h2><label style="margin-bottom:14px">Uliczny przydomek<input data-ki="story.przydomek" maxlength="40" value="${E(s.przydomek)}" placeholder="Może jeszcze go dostaniesz" autocomplete="off"></label>${wb&&!x.brak&&window.FOTO?wygl(x):''}${HI.filter(([p])=>p!='wyglad'||!wb||x.brak||!window.FOTO).map(([p,t])=>`<details><summary>${t}</summary>${p=='rzecz'&&s[p]==window.DANE.niespodzianka?'<p style="padding-bottom:10px">Czekasz na niespodziankę od Strażnika Tajemnic. Przedmiot pojawi się tutaj i w ekwipunku.</p></details>':`<textarea data-ki="story.${p}" maxlength="3000" aria-label="${t}" style="margin-bottom:14px">${E(s[p])}</textarea></details>`}`).join('')}</section>
 <section><h2>Karta</h2>${popr?`<div class="f" style="margin-bottom:12px">${pole('name','Imię i nazwisko',k.name,'maxlength="80"')}${pole('player','Kto nim gra',k.player,'maxlength="80"')}</div>`:''}<button data-kk="popr" class="szer ${popr?'main':''}">${popr?'Zakończ poprawianie':'Popraw kartę'}</button><p class="soft" style="margin:6px 0 16px">Do cech, umiejętności i danych, na przykład po korekcie wieku od Strażnika.</p>
 ${x.brak?'<p class="neg">Strażnik usunął tę kartę ze wspólnej bazy. Została tylko na tym telefonie.</p>':wb?`<p>${stanBazy?E(stanBazy):'Karta jest we wspólnej bazie i Strażnik widzi zmiany.'}</p>`
 :'<p>Karta jest zapisana tylko w tej przeglądarce. Strażnik zobaczy zmiany, gdy mu ją wyślesz. Ten sam tekst jest kopią zapasową.</p>'}
 <button data-kk="kopiuj" class="szer" style="margin-top:10px">Kopiuj kartę${wb?' jako tekst':''}</button><textarea id="k-kod" readonly hidden aria-label="Karta jako tekst"></textarea></section>
 <section><h2>Inne postacie</h2>${inne.length>1?`<ul>${inne.filter(y=>y!=x).map(y=>`<li><span>${E(pelne(y.k)||'Bez imienia')}</span><button data-kk="akt" data-k2="${E(y.id)}">Otwórz</button></li>`).join('')}</ul>`:''}<button data-kk="nowa" class="szer">Stwórz nową postać</button>
 <details style="margin-top:12px"><summary>Wczytaj kartę z tekstu</summary><form data-kf="kod" class="f" style="padding-bottom:14px"><textarea data-kd="kod" aria-label="Skopiowana karta" placeholder="Badacz: … BADACZ1:…">${E(F.kod)}</textarea><button>${pewne=='kod'?'Na pewno zastąpić tę kartę?':'Wczytaj'}</button></form></details>
 ${wb&&!x.brak?'':`<button class="link neg" data-kk="usun">${pewne=='usun'?'Na pewno usunąć tę kartę?':'Usuń tę kartę'}</button>`}<p><button class="link" data-a="wstep">Wstęp i informacje o hobo</button></p></section>${wb?`<section><h2>Konto</h2><p>Login: <b>${E(W.login())}</b>. Na innym telefonie otwórz ten sam link od Strażnika i wpisz login i PIN.</p><button data-kk="wyloguj" class="szer" style="margin-top:10px">${pewne=='wyloguj'?(czekaZmiana()?'Są niewysłane zmiany. Wylogować i je stracić?':'Na pewno wylogować?'):'Wyloguj'}</button></section>`:''}`}};
/* „3 × Puszka fasoli” to trzy sztuki; pierwsze karty miały „Znoszone ubrania, 2 komplety” */
const sztuki=t=>{const m=/^(\d{1,4})\s*[×x]\s+(.+)$/i.exec(t);return t=='Znoszone ubrania, 2 komplety'?[2,'znoszone ubrania']:m&&+m[1]?[+m[1],m[2]]:[1,t]},duza=t=>t[0].toUpperCase()+t.slice(1);
/* Ekwipunek to zwykły tekst: najpierw rzeczy przy sobie, a pod nazwą w nawiasie, np. „[Skrzynia]”, zawartość tego schowka.
   Wiersz „Pieniądze: 1,50 $” w schowku mówi, ile z całej kasy badacza tam leży. Reszta jest przy nim.
   Nazwa „[Schowek]” to dawny domyślny schowek: jego rzeczy wracają do plecaka, a nowe schowki tak się nie nazywają. */
const PIEN=/^Pieniądze:\s*(\d{1,7})(?:[,.](\d{2}))?\s*\$?$/i;
const miejsca=x=>{const w=[{n:'',z:0,l:[]}];let m=w[0];for(const t of window.DANE.popraw(x.k.items).split('\n').map(t=>t.trim()).filter(Boolean)){const h=/^\[(.+)\]$/.exec(t)?.[1].trim();if(!h){const g=m!=w[0]&&PIEN.exec(t);if(g)m.z+=+g[1]*100+ +(g[2]||0);else m.l.push(t);continue}const q=h.toLowerCase();m=/^(przy sobie|plecak|schowek)$/.test(q)?w[0]:w.find(y=>y.n.toLowerCase()==q);if(!m)w.push(m={n:h,z:0,l:[],zam:!!W&&(x.zam||[]).includes(q)})}return w};
/* schowek zamknięty przez Strażnika: widać samą nazwę, zawartości telefon nie dostaje */
const zamk=m=>`<div class="schk zam"><span>${E(m.n)}</span><small>zamknięty</small></div>`;
const uloz=(w,x)=>zmien({items:w.flatMap((m,i)=>!i?m.l:[`[${m.n}]`,...(m.z?['Pieniądze: '+zl(m.z)]:[]),...m.l]).join('\n')},x),ileCzego=(n,z)=>n>1?`${n} × ${z}`:duza(z),bezN=t=>String(t||'').replace(/[[\]]/g,'').trim();
const przySobie=(x,w)=>kasa(x)-w.reduce((a,m)=>a+m.z,0);
/* dolary i centy z dwóch pól; null, gdy wpisano coś innego */
const kwota=(a,b)=>{a=(a||'').trim();b=(b||'').trim();return/^\d{0,7}$/.test(a)&&/^\d{0,2}$/.test(b)?+a*100+ +b:null},zla=g=>g==null?'Wpisz same cyfry, centy od 0 do 99.':'Wpisz dolary albo centy.';
const pola=(a,b)=>`<label>Dolary<input data-kd="${a}" value="${E(F[a])}" inputmode="numeric" maxlength="7" placeholder="0"></label><label>Centy<input data-kd="${b}" value="${E(F[b])}" inputmode="numeric" maxlength="2" placeholder="0"></label>`;
/* dokłada sztuki do takiej samej pozycji albo dopisuje nową */
const doloz=(l,t,q)=>{const [n,z]=sztuki(t),e=l.findIndex(y=>sztuki(y)[1].toLowerCase()==z.toLowerCase());if(e<0)return l.push(q==n?t:ileCzego(q,z));const [a,b]=sztuki(l[e]);l[e]=ileCzego(a+q,b)};
const wSrodku=(m,x)=>[m.l.length&&m.l.reduce((a,t)=>a+sztuki(t)[0],0)+' szt.',m.z&&(gw(x)?zl(m.z):'pieniądze')].filter(Boolean).join(', ')||'pusty';
/* Broń: statystyki stoją w ekwipunku po nazwie, oddzielone „ | ”, albo są w DANE.bron. */
const nm=z=>z.split(' | ')[0].trim(),BRN=Object.fromEntries(Object.entries(window.DANE.bron).map(([n,s])=>[n.toLowerCase(),s]));
const bron=(t,k)=>{const z=sztuki(t)[1],p=z.split(' | ').map(q=>q.trim()),s=p.length>2?p.slice(1):BRN[p[0].toLowerCase()]?.split(' | ');return s&&broni(duza(p[0]),s,k)};
const broni=(n,[u,o,z,a,m,j,am],k)=>{const ok=q=>q&&!/^[-–—]$/.test(q)?q:'';return{n,u,v:umie(k,u),o:obraz(ok(o),k.db),z:/^S\/5/.test(z||'')?Math.floor(num(k.ch?.S)/5)+' m':ok(z),a:ok(a),m:ok(m),j:ok(j),am:ok(am)}};
/* Umiejętność spoza karty ma wartość podstawową. */
const umie=(k,u)=>{const s=umj(k).find(q=>String(q.n).toLowerCase()==u.toLowerCase());return s?num(s.v):u=='Unik'?Math.floor(num(k.ch?.ZR)/2):PODST[u]??0};
const obraz=(o,db)=>{const m=String(db||'').replace(/−/g,'-').trim();return o.replace(/1\/2(?=\s*MO)/g,'½').replace(/\s*\+\s*(½?)\s*MO/g,(_,p)=>!m||/^[+-]?0?$/.test(m)?'':(m[0]=='-'?'−':'+')+(p?`½(${m.replace(/^[+-]/,'')})`:m.replace(/^[+-]/,'')))};
/* „1K8+1K4” albo „4K6/2K6/1K6” (kolejne zasięgi): z każdego wariantu suma kości i liczb. */
const kosci=o=>o.split('/').map(t=>t.trim()).filter(t=>/^\d+K\d+/.test(t));
const licz=t=>{let s=0;t=t.replace(/(½?)\([^)]*\)/g,(q,p)=>p?q:'');const w=[];for(const [,zn,p,a,b,l] of t.matchAll(/([+−-]?)\s*(½?)\(?(?:(\d+)K(\d+)|(\d+))\)?/g)){let q=0;if(b)for(let i=0;i<Math.min(20,+a);i++){const r=rnd(+b);w.push(r);q+=r}else q=+l;if(p)q=Math.floor(q/2);s+=/[−-]/.test(zn)?-q:q}return [Math.max(0,s),w]};
const uz=x=>{const k=x.k,m=miejsca(x),naboi=a=>m[0].l.reduce((s,t)=>{const [n,z]=sztuki(t);const q=nm(z).toLowerCase(),y=a.toLowerCase();/* także pod własną nazwą: „Stare naboje (Amunicja .25)” */return q==y||q.endsWith('('+y+')')?s+n:s},0),wsz=(l,g)=>l.map(t=>{const b=bron(t,k);return b&&{...b,ile:sztuki(t)[0],g,nb:b.am&&b.am.split('/').map(a=>a.trim()).map(a=>[a,naboi(a)])}}).filter(Boolean);return{pod:[...wsz(m[0].l),broni('Bez broni',['Walka wręcz (bijatyka)','1K3+MO','wręcz','1'],k)],sch:m.slice(1).flatMap(q=>wsz(q.l,q.n))}};
const prog=v=>`<b>${v}</b> <small>${Math.floor(v/2)} / ${Math.floor(v/5)}</small>`;
const kartaB=(b,i)=>`<div class="bron"><div class="row" style="flex-wrap:nowrap"><h3>${E(b.n)}${b.ile>1?' ×'+b.ile:''}</h3><span class="pg">${prog(b.v)}</span></div><p class="soft">${E(b.u)}${b.g?`. Leży w: ${E(b.g)}`:''}</p><dl>${[['Obrażenia',b.o],['Zasięg',b.z],['Ataki',b.a],['Magazynek',b.m],['Zawodność',b.j],...(b.nb||[]).map(([a,q])=>[a,q+' szt.'])].filter(q=>q[1]).map(([t,w])=>`<div><dt>${t}</dt><dd>${E(w.replace(/\)\//g,') / '))}</dd></div>`).join('')}</dl>${i==null?'':`${/\([^)\d]+\)\//.test(b.o)?'<p style="margin-top:8px">Po trafieniu wybierz, czym strzelasz:</p>':''}<div class="row at"><button class="main" data-kk="atak" data-k2="${i}">Atak</button>${kosci(b.o).map((t,j)=>`<button data-kk="obr" data-k2="${i},${j}">${E((q=>q?duza(q[2])+': '+q[1]:'Rzuć '+t)(/^(.*\S) \(([^)\d]+)\)$/.exec(t)))}</button>`).join('')}</div>`}</div>`;
/* Przedmioty dodaje i usuwa tylko Strażnik w Notesie. */
const pozycja=t=>{const [n,z]=sztuki(t);return `<div class="sh jed"><span>${E(duza(nm(z)))}</span><b>${n>1?'×'+n:''}</b></div>`};
/* Przenoszenie: plecak po lewej, otwarty schowek po prawej. Dotknięcie rzeczy przekłada jedną sztukę na drugą stronę. */
const otwarty=w=>w.findIndex((m,i)=>i&&m.n==schN&&!m.zam);
let ileP='';
/* Przekazywanie: „Daj” przy rzeczy otwiera wybór osoby. Zabrać komuś się nie da. */
const pozDaj=t=>{const [n,nz]=sztuki(t),o=dajN==nz;return `<div class="sh jed daj"><span>${E(duza(nm(nz)))}</span><b>${n>1?'×'+n:''}</b><button class="link" data-kk="dajO" data-k2="${E(nz)}" aria-expanded="${o}" aria-label="${E(duza(nm(nz)))}, ${o?'zamknij':'daj komuś'}">${o?'Zamknij':'Daj'}</button></div>${o?`<form class="prz dajf" data-kf="daj"><b>Komu?</b><div class="kom">${obok(c()).map(p=>`<button type="button" data-kk="dajK" data-k2="${E(p.id)}" aria-pressed="${F.dk==p.id}">${E(p.imie)}</button>`).join('')}</div>${n>1?`<label>Ile z ${n}<input data-kd="di" value="${E(F.di)}" inputmode="numeric" maxlength="4" autocomplete="off"></label>`:''}<button class="main">Przekaż</button></form>`:''}`};
const cicho=async()=>{for(let i=0;i<40&&(trwa||czekaZmiana()&&!stanBazy);i++)trwa?await new Promise(r=>setTimeout(r,100)):await sync()};
async function daj(f){const x=c(),nz=dajN,p=obok(x).find(p=>p.id==F.dk),t=miejsca(x)[0].l.find(t=>sztuki(t)[1]==nz);if(!t){dajN='';return}const n=sztuki(t)[0],q=n>1?/^\d{1,4}$/.test((F.di||'').trim())?+F.di:0:1;
 if(!p)return toast('Wybierz, komu to dajesz.');if(!q||q>n)return toast(`Wpisz liczbę od 1 do ${n}.`);f.querySelector('.main').disabled=true;
 /* baza szuka rzeczy po nazwie, więc najpierw dostaje aktualny, uporządkowany ekwipunek */
 const w=miejsca(x),po=x.k.items;uloz(w,x);if(x.k.items===po){const {items:_,...r}=x.zm;x.zm=r}
 let r;try{await cicho();r=stanBazy?null:await W.daj(x.id,p.id,nz,q)}catch(e){r=null}znak='';dajN='';F.dk=F.di='';toast(r?.ok?`${p.imie} dostaje: ${q>1?q+' × ':''}${duza(nm(nz))}`:r?.blad=='sesja'?'Tej osoby nie ma już na sesji.':r?'Tej rzeczy już tu nie ma.':'Brak połączenia. Sprawdź ekwipunek, zanim spróbujesz jeszcze raz.');sync();rysujWszystko()}
/* Zaległości po sesji: gracz wpisuje je sam, ale karta zmienia się dopiero po zatwierdzeniu przez Strażnika. */
/* wygląd i zdjęcie obok siebie: to samo widzą inni gracze w Znajomościach */
const wygl=x=>`<div style="margin-bottom:14px"><b>Wygląd</b><div class="wygl"><div>${x.foto?FOTO.img('badacz/'+x.id,x.foto,'Zdjęcie postaci')+'<div class="fotp"><button class="link" data-kk="fotoD">Zmień</button><button class="link" data-kk="fotoU">Usuń</button></div>':'<button class="bezf" data-kk="fotoD">Dodaj zdjęcie</button>'}</div><textarea data-ki="story.wyglad" maxlength="3000" aria-label="Wygląd" placeholder="Jak wygląda Twoja postać?">${E(x.k.story?.wyglad)}</textarea></div></div>`;
async function foto(x,d){try{const v=await W.obraz(x.id,d);if(v)await FOTO.wloz('badacz/'+x.id,v,d);x.foto=v||'';znak='';zapisz();return true}catch(e){toast('Nie udało się zapisać zdjęcia. Sprawdź połączenie.')}}
const SM={k:0},znakM=o=>`<svg class="zn r-${E(o.r)}" viewBox="-9 ${o.r=='w'?-21:-9} 18 ${o.r=='w'?22:18}" aria-hidden="true">${MAPA.ZNAK[o.r]||MAPA.ZNAK.w}</svg>`,opisM=x=>{const o=(x.ms||[]).find(o=>o.k==SM.wy);return o?`<h2>${E(o.n||'Bez nazwy')}</h2><p style="white-space:pre-line">${E(o.o)||'<span class="soft">Bez opisu.</span>'}</p>`:''};
let MR=null;
function podepnijM(x){const svg=$('mapa');MR=null;if(!svg)return;const l=(x.ms||[]).filter(o=>o.x!=null).map(o=>({...o,n:o.n||'Bez nazwy',r:MAPA.ZNAK[o.r]?o.r:'w'}));
 if(!SM.k){const p=l.map(o=>MAPA.xy(o.x,o.y)),os=i=>p.map(q=>q[i]),a=Math.min(...os(0)),b=Math.max(...os(0)),d=Math.min(...os(1)),e=Math.max(...os(1));if(p.length){SM.x=(a+b)/2;SM.y=(d+e)/2;SM.k=Math.min(7,Math.max(1,600/Math.max(b-a,e-d,1)))}else{[SM.x,SM.y]=MAPA.xy(-73.985,40.735);SM.k=2.4}}
 MR=MAPA.ruch(svg,SM,{E,gracz:true,moje:()=>l,ukryte:()=>[],wybrane:()=>SM.wy,ulubione:()=>false,tylkoU:()=>false,stuk(id){SM.wy=id;$('mopis').innerHTML=opisM(x);MR.podpisy()}})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-zo]');if(b)MR?.zoom(+b.dataset.zo)});
let osO='';
const dataG=d=>{const t=new Date(d+'T12:00Z');return d&&!isNaN(t)?t.toLocaleDateString('pl',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):''};
const osoba=(x,o)=>{const kl=o.t+':'+o.id,ot=osO==kl,im=o.n||'Bez ksywy',f=window.FOTO&&o.f?FOTO.img((o.t=='b'?'badacz/':'npc/')+o.id,o.f,'Zdjęcie: '+im):'',kg=[dataG(o.d),o.g].filter(Boolean).join(', '),nt=x.k.notO?.[kl]||'';
 return `<div class="os"><button class="osg" data-kk="osO" data-k2="${E(kl)}" aria-expanded="${ot}">${ot?'':f||'<i aria-hidden="true"></i>'}<span><b>${E(im)}</b>${ot?'':`<small>${E(o.w||'')}</small>`}</span></button>${ot?`<div class="oss"><div class="${f?'wygl':''}">${f}<p class="opis2">${E(o.w)||'<span class="soft">Bez opisu wyglądu.</span>'}</p></div>${kg?`<p><b>Kiedy i gdzie się poznaliście:</b> ${E(kg)}</p>`:''}<label>Moje notatki<textarea data-zn="${E(kl)}" maxlength="3000" placeholder="Co warto pamiętać o tej osobie?">${E(nt)}</textarea></label></div>`:nt?`<p class="ntk">${E(nt)}</p>`:''}</div>`};
let nadO='';
const doRozw=x=>umj(x.k).filter(s=>s.t&&!/^(Majętność|Mity Cthulhu)$/.test(s.n)),NAD={k:'Stan gotówki',r:'Rozwój umiejętności'};
const zaleg=(x,za)=>`<section class="zaleg"><h2>Zaległe po sesji</h2>${za.map(q=>{const w=x.zgl?.[q],o=nadO==q,wp=w&&(q=='k'?zl(num(w.c)):Object.entries(w).filter(e=>e[1]).map(([n,v])=>`${n} +${v}`).join(', ')||'bez zmian');
 return `<div class="row"><span><b>${NAD[q]}</b><small>${w?`${E(wp)}. Czeka na zatwierdzenie`:(x.zgl?.odr||[]).includes(q)?'Strażnik prosi o poprawkę':'Do uzupełnienia'}</small></span><button data-kk="nadO" data-k2="${q}" aria-expanded="${o}">${o?'Zamknij':w?'Popraw':'Wpisz'}</button></div>${o?`<form class="prz" data-kf="nad"><b>${q=='k'?'Ile masz przy sobie?':'O ile wzrosły?'}</b>${q=='k'?`<div class="two">${pola('nd','nc')}</div>`:doRozw(x).map(s=>`<label class="ros"><span>${E(s.n)}<small>Teraz ${num(s.v)}%</small></span><input data-kd="nr|${E(s.n)}" value="${E(F['nr|'+s.n])}" inputmode="numeric" maxlength="2" placeholder="0" autocomplete="off"></label>`).join('')}<button class="main">Wyślij do Strażnika</button></form>`:''}`}).join('')}</section>`;
async function nadrob(f){const x=c(),q=nadO;let d;if(q=='k'){const g=kwota(F.nd,F.nc);if(g==null||!((F.nd||'')+(F.nc||'')).trim())return toast(g==null?zla(g):'Wpisz kwotę. Jeśli nic nie masz, wpisz 0.');d={c:g}}
 else{d={};for(const s of doRozw(x)){const t=(F['nr|'+s.n]||'').trim();if(!/^\d{0,2}$/.test(t))return toast(`${s.n}: wpisz samą liczbę.`);d[s.n]=+t}}
 const b=f.querySelector('.main');b.disabled=true;let ok;try{ok=await W.nadrob(x.id,q,d)}catch(e){b.disabled=false;return toast('Brak połączenia. Spróbuj jeszcze raz.')}
 nadO='';znak='';toast(ok?'Wysłane. Karta zmieni się po zatwierdzeniu.':'To nie jest już zaległe.');await sync();rysujWszystko()}
const obce=x=>szuka(x).map(o=>`<details class="obce"><summary>Przeszukujesz: ${E(o.imie)}<small>${o.l.reduce((a,q)=>a+q[0],0)} szt.</small></summary>${o.l.map(([n,z])=>`<div class="sh jed"><span>${E(duza(z))}</span><b>${n>1?'×'+n:''}</b></div>`).join('')||'<p class="soft" style="padding-bottom:10px">Nic tu nie ma.</p>'}</details>`).join('');
const kolumna=(m,z,d)=>`<div class="kol"><h3>${E(m.n||'Plecak')}</h3>${z==null?'':`<p class="kz">${zl(z)}</p>`}${m.l.map((t,i)=>{const [n,nz]=sztuki(t);if(ileP==d+','+nz)return `<form class="ile" data-kf="ile"><b>${E(duza(nm(nz)))}</b><label>Ile z ${n}<input data-kd="il" value="${E(F.il)}" inputmode="numeric" maxlength="4" autocomplete="off"></label><button class="main" data-k2="${d},${i}">Przełóż</button></form>`;return `<button data-kk="prze" data-k2="${d},${i}" aria-label="${E(duza(nm(nz)))}, przełóż do ${d?'plecaka':'schowka'}">${d?'<i>←</i>':''}<span>${E(duza(nm(nz)))}${n>1?` <b>×${n}</b>`:''}</span>${d?'':'<i>→</i>'}</button>`}).join('')||'<p class="soft">Pusto</p>'}</div>`;
const lista=x=>{const q=szuk.trim().toLowerCase(),l=umj(x.k).map((s,i)=>[s,i]).filter(([s])=>q?String(s.n).toLowerCase().includes(q):popr||wszystkie||s.z!==false||gra(x)&&s.t||num(s.v)>num(s.s)).sort((a,z)=>String(a[0].n).localeCompare(z[0].n,'pl'));
 return l.map(([s,i])=>popr?`<li><span>${E(s.n)}</span><input data-ki="um.${i}" ${li} value="${num(s.v)}" aria-label="${E(s.n)}" style="width:74px;text-align:center"><button class="x" data-kk="usunUm" data-k2="${i}" aria-label="${E(s.n)}, usuń">✕</button></li>`
 :`<li>${!gra(x)?'':`<input type="checkbox" class="zn" data-kt="${i}" ${s.t?'checked':''} ${/^(Majętność|Mity Cthulhu)$/.test(s.n)?'disabled':''} aria-label="${E(s.n)}, do rozwoju">`}<${RZ?`button data-kk="um" data-k2="${i}"`:'div'} class="um"><span>${E(s.n)}<small>${Math.floor(num(s.v)/2)} / ${Math.floor(num(s.v)/5)}</small></span><b>${num(s.v)}</b></${RZ?'button':'div'}></li>`).join('')||'<li class="soft">Nie ma takiej umiejętności na karcie.</li>'};
const cz0=r=>r=='karta-zn'||r=='karta-ma';
function rysuj(r){czeka=false;kostka(false);if(!V[r]||cz0(r)&&!baza())r='karta';const cz=CZE.some(q=>q[0]==r)&&r!='karta'?r:'karta';document.body.classList.toggle('czs',cz!='karta');if(r=='karta-sch'&&(!gra(c())||otwarty(miejsca(c()))<0)){r='karta-rz';history.replaceState(null,'','#karta-rz')}const x=c(),k=x.k;$('ttl').textContent=pelne(k)||'Badacz';$('krok').textContent=[k.occ,num(k.age)?`${num(k.age)} lat`:''].filter(Boolean).join(', ');
 $('nv').innerHTML=baza()?CZE.map(([h,t])=>`<a href="#${h}" ${h==cz?'aria-current="page"':''}>${t}</a>`).join(''):'';if(cz!='karta'){$('krok').textContent=pelne(k)||'Badacz';$('ttl').textContent=CZE.find(q=>q[0]==cz)[1]}
 $('v').innerHTML=(stanBazy&&r!='karta-no'?`<p class="soft" style="margin-bottom:10px">${E(stanBazy)}</p>`:'')+V[r](x);$('cz').innerHTML=cz=='karta'?ZAK.map(([h,t])=>`<a href="#${h}" ${h==(r=='karta-sch'?'karta-rz':r)?'aria-current="page"':''}>${t}</a>`).join(''):'';panel();podepnijM(x)}

/* ---------- działania ---------- */
const kopiuj=(t,ok,pole)=>{const bad=()=>{if(pole){pole.hidden=false;pole.value=t;pole.focus();pole.select();toast('Zaznaczyłem tekst. Skopiuj go z menu telefonu.')}else toast(t)};try{navigator.clipboard.writeText(t).then(()=>toast(ok),bad)}catch(e){bad()}};
const gr=(f,v)=>Math.max(0,Math.min(f=='hp'?num(c().k.hpM)||99:99,v));
const A={
 /* stan: dotknięcie wartości otwiera pod nią zmianę i rzut */
 rzuty(){RZ=!RZ;premia=0;ost=null;try{localStorage.setItem(RK,RZ?'1':'')}catch(e){}toast(RZ?'Rzuty w aplikacji włączone. Dotknij cechy albo umiejętności, żeby rzucić.':'Rzuty w aplikacji wyłączone.')},
 otwS(f){stO=stO==f?'':f},
 pm(v){const [f,n]=v.split(',');zmien({[f]:gr(f,num(c().k[f])+ +n)})},
 stat:f=>rzuc(ST.find(s=>s[0]==f)[1],num(c().k[f])),cecha:z=>rzuc(CH[z],num(c().k.ch?.[z])),um(i){const s=umj(c().k)[i];rzuc(s.n,num(s.v),s.n)},kosc:n=>kosc(+n),
 atak(i){const b=uz(c()).pod[i];if(b)rzuc(b.n+', atak',b.v,b.u)},unik(){rzuc('Unik',umie(c().k,'Unik'),'Unik')},
 obr(v){const [i,j]=v.split(',').map(Number),b=uz(c()).pod[i],t=b&&kosci(b.o)[j];if(!t)return;const [s,w]=licz(t),x=c(),n=b.n+', obrażenia';rzut(Math.max(...[...t.matchAll(/K(\d+)/g)].map(q=>+q[1])),w,()=>{x.rzuty=[{n,r:s,at:Date.now()},...x.rzuty].slice(0,30);zapisz();rysujWszystko();toast(`${n} (${t}): ${s}`)})},
 zamknij(){ost=null},uzyta(){const n=ost.um;zaznacz(n,true);ost=null;toast('Zaznaczone do rozwoju: '+n)},
 wiecej(){wiecej=!wiecej},wszystkie(){wszystkie=!wszystkie},popr(){popr=!popr;if(popr)toast('Teraz cechy i umiejętności na karcie możesz poprawić.')},
 plac(z){const g=kwota(F.dol,F.cen);if(!g)return toast(zla(g));const x=c(),w={id:uid(),c:g*z,w:'',at:Date.now()};x.kasa=[...x.kasa,w];if(x.w)x.kd=[...x.kd,w.id];F.dol=F.cen='';zapisz();pozniej();
  toast(`${z<0?'Wydane':'Dostane'}: ${zl(g)}`,'Cofnij',()=>{x.kasa=x.kasa.filter(y=>y.id!=w.id);if(x.w){/* wpis mógł już trafić do bazy, więc usuwamy go i tam */x.kd=x.kd.filter(i=>i!=w.id);x.ku=[...x.ku,w.id]}zapisz();pozniej();rysujWszystko()})},
 mscP(k){SM.wy=k;const o=c().ms.find(o=>o.k==k);if(o&&o.x!=null){[SM.x,SM.y]=MAPA.xy(o.x,o.y);SM.k=Math.max(SM.k,7)}setTimeout(()=>document.querySelector('.mapa')?.scrollIntoView({block:'center'}),0)},
 osO(k){osO=osO==k?'':k},
 fotoD(){const x=c();FOTO.wybierz().then(async d=>{if(d){toast('Zapisuję zdjęcie…');if(await foto(x,d))toast('Zdjęcie zapisane.');rysujWszystko()}},()=>toast('Nie udało się odczytać tego pliku. Wybierz inne zdjęcie.'));return false},
 async fotoU(){const x=c(),d=FOTO.dane('badacz/'+x.id,x.foto);if(await foto(x,null)){toast('Zdjęcie usunięte.',...(d?['Cofnij',async()=>{await foto(x,d);rysujWszystko()}]:[]));rysujWszystko()}},
 nadO(q){if(nadO==q){nadO='';return}nadO=q;const w=c().zgl?.[q];if(w&&q=='k'){F.nd=String(Math.floor(w.c/100));F.nc=String(w.c%100).padStart(2,'0')}else if(w)for(const n in w)F['nr|'+n]=String(w[n])},
 dajO(n){dajN=dajN==n?'':n;F.dk=F.di='';if(obok(c()).length==1)F.dk=obok(c())[0].id},dajK(i){F.dk=i},
 nowyS(){nowyS=!nowyS},otworz(n){schN=n;ileP='';F.sd=F.sc='';location.hash='karta-sch'},wroc(){location.hash='karta-rz'},
 prze(v,ile){const [d,i]=v.split(',').map(Number),w=miejsca(c()),p=otwarty(w);if(p<0)return;const z=w[d?p:0].l,t=z[i];if(t==null)return;const [n,nz]=sztuki(t);/* przy większej liczbie, np. naboi, pytamy, ile przełożyć */if(n>10&&!ile){ileP=d+','+nz;F.il=String(n);return}ileP='';const q=ile||1;if(n>q)z[i]=ileCzego(n-q,nz);else z.splice(i,1);doloz(w[d?0:p].l,t,Math.min(n,q));uloz(w)},
 /* zawartość usuniętego schowka wraca do badacza */
 usunM(){const x=c(),w=miejsca(x),p=otwarty(w),m=w[p],przed=x.k.items;if(!m)return;w.splice(p,1);m.l.forEach(t=>doloz(w[0].l,t,sztuki(t)[0]));uloz(w);location.hash='karta-rz';const po=x.k.items;toast(`Schowek usunięty.${m.l.length||m.z?' Wszystko z niego jest w plecaku.':''}`,'Cofnij',()=>{if(x.k.items!==po)return toast('Ekwipunek już się zmienił. Dodaj schowek jeszcze raz.');zmien({items:przed},x);rysujWszystko()})},
 wloz(o){o=+o;const x=c(),w=miejsca(x),m=w[otwarty(w)],g=kwota(F.sd,F.sc);if(!m)return;if(!g)return toast(zla(g));const ma=o>0?przySobie(x,w):m.z;if(g>ma)return toast(`${o>0?'W plecaku masz':'W tym schowku jest'} tylko ${zl(Math.max(0,ma))}.`);m.z+=g*o;F.sd=F.sc='';uloz(w);toast(`${o>0?'Włożone do':'Wyjęte ze'} schowka: ${zl(g)}`)},
 usunUm(i){const x=c(),l=umj(x.k),s=l[i];zmien({skills:l.filter((_,j)=>j!=i)});toast('Usunięte: '+s.n,'Cofnij',()=>{zmien({skills:[...umj(x.k),s]},x);rysujWszystko()})},
 tryb(n){log.login=document.querySelector('[name=login]')?.value||log.login;log.nowy=!!n;log.blad='';$('v').innerHTML=''},wyloguj(){if(pewne!='wyloguj'){pewne='wyloguj';return}pewne='';W.wyjdz().catch(()=>{});K={akt:'',karty:{}};window.FOTO?.zostaw(new Set());znak='';stanBazy='';log.nowy=false;log.login='';zapisz();location.hash='';toast('Wylogowano. Postać zostaje we wspólnej bazie.')},kopiuj(){kopiuj(kod(c()),'Karta skopiowana.',$('k-kod'));return false},
 akt(i){K.akt=i;zapisz();location.hash='karta'},nowa(){location.hash='plec'},
 usun(){if(pewne!='usun'){pewne='usun';return}pewne='';const o=K,{[K.akt]:_,...r}=K.karty;K={...K,akt:Object.keys(r)[0]||'',karty:r};zapisz();location.hash=K.akt?'karta':'plec';toast('Karta usunięta.','Cofnij',()=>{K=o;zapisz();location.hash='karta';rysujWszystko()})}};
const FO={nad(f){nadrob(f);return false},daj(f){daj(f);return false},link(f){if(!W.zLinku(f.elements.link.value))toast('To nie jest link od Strażnika.');else $('v').innerHTML='';rysujWszystko();return false},wejscie(f){wchodzi(f);return false},kasa(){toast('Wybierz: wydaję czy dostaję.')},ile(f){const b=f.querySelector('button'),n=+/z (\d+)/.exec(f.textContent)[1],q=/^\d{1,4}$/.test((F.il||'').trim())?+F.il:0;if(!q||q>n)return toast(`Wpisz liczbę od 1 do ${n}.`);A.prze(b.dataset.k2,q)},sch(){toast('Wybierz: do plecaka czy do schowka.')},miejsce(){const w=miejsca(c()),jest=n=>w.some(m=>(m.n||'plecak').toLowerCase()==n.toLowerCase());let n=bezN(F.ms);if(/^(|schowek|przy sobie)$/i.test(n)){let i=1;while(jest('Schowek '+i))i++;n='Schowek '+i}if(jest(n))return toast('Taki schowek już jest.');w.push({n,z:0,l:[]});nowyS=false;uloz(w);schN=n;location.hash='karta-sch';F.ms=''},
 um(f){const n=f.elements.n.value.trim(),v=parseInt(f.elements.v.value);if(!n||!(v>=0&&v<=99))return toast('Podaj nazwę i wartość od 0 do 99.');zmien({skills:[...umj(c().k),{n,v,s:v,t:false,z:true}]})},
 kod(){const x=zKodu(F.kod);if(!x)return toast('Nie widzę tu całej karty. Skopiuj tekst od słowa „Badacz” do „KONIEC”.');if(K.karty[x.id]&&!K.karty[x.id].brak){if(K.karty[x.id].w)return toast('Ta karta już tu jest, w najnowszej wersji.');if(pewne!='kod'){pewne='kod';return}}pewne='';if(K.karty[x.id]?.brak)x.id=uid();wez(x);F={};location.hash='karta'}};
const wez=x=>{K.karty={...K.karty,[x.id]:x};K.akt=x.id;zapisz();pozniej()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-kk]');if(!b||!$('dice').hidden)return;const a=b.dataset.kk;if(!['usun','wyloguj'].includes(a))pewne='';if(!['uzyta','zamknij'].includes(a))ost=null;if(A[a](b.dataset.k2)!==false)rysujWszystko()});
document.addEventListener('submit',e=>{const f=e.target.dataset.kf;if(!f)return;e.preventDefault();if(FO[f](e.target)===false)return;document.activeElement?.blur();rysujWszystko()});
document.addEventListener('input',e=>{const t=e.target,s=t.dataset;if(t.id=='k-szuk'){szuk=t.value;$('k-um').innerHTML=lista(c());return}if(s.kd){F[s.kd]=t.value;return}if(s.zn){const x=c();x.k={...x.k,notO:{...x.k.notO,[s.zn]:t.value}};x.zn={...x.zn,[s.zn]:t.value};zapisz();pozniej();return}if(!s.ki)return;
 const [p,q]=s.ki.split('.'),k=c().k,n=parseInt(t.value),l=n>=0&&n<=99;
 if(p=='story'){zmien({story:{...k.story,[q]:t.value}});$('ttl').textContent=pelne(c().k)||'Badacz'}else if(p=='ch')l&&zmien({ch:{...k.ch,[q]:n}});else if(p=='um')l&&zmien({skills:umj(k).map((x,i)=>i==q?{...x,v:n}:x)});
 else if(/^(zapiski|name|player)$/.test(p))zmien({[p]:t.value});else if(p=='db')zmien({db:t.value.trim().slice(0,8)});else if(p=='bld'){const b=parseInt(t.value.replace('−','-'));if(b>=-9&&b<=9)zmien({bld:b})}
 else if(l){const v=ST.some(x=>x[0]==p)?gr(p,n):n;if(v!=n)t.value=v;zmien({[p]:v});if($('k-'+p))$('k-'+p).textContent=v}});
document.addEventListener('change',e=>{const t=e.target;if(t.id=='k-pr')premia=+t.value;else if(t.dataset.kt)zaznacz(umj(c().k)[t.dataset.kt].n,t.checked)});
document.addEventListener('focusout',()=>setTimeout(()=>{if(czeka&&!typing()&&naKarcie())rysujWszystko()},250));
addEventListener('storage',e=>{if(e.key==KEY){wczytaj();if(!c())location.hash='plec';odswiez()}});
addEventListener('hashchange',()=>{ost=null;pewne='';nowyS=false;dajN=nadO=osO='';SM.k=0;SM.wy='';wiecej=false;szuk='';panel()});
return{jest:()=>!!c(),rysuj,schowaj(){$('cz').innerHTML='';document.body.classList.remove('czs');ost=null;kostka(true);panel()},start(x){wczytaj(x);log.nowy=!W?.login();log.login=W?.login()||'';if(baza())sync()},/* wspólna baza jest, ale nikt się nie zalogował */wejscie(){if(!W||W.kod()&&W.zalogowany())return false;ost=null;kostka(true);panel();wejscie();return true},migawka:()=>K,/* czy każda karta jest już we wspólnej bazie */wyslane:()=>Object.values(K.karty).every(x=>x.w||x.brak),/* gotowa postać z kreatora staje się kartą */
 zacznij(t){const x=zKodu(t);if(!x)return false;x.k.how='';if(baza()&&!x.k.player)x.k.player=W.login();wez(x);if(baza()){clearTimeout(tz);sync()}return true},baza}};
