{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),W=window.DANE;
const CH={S:'Siła',KON:'Kondycja',BC:'Budowa Ciała',ZR:'Zręczność',WYG:'Wygląd',INT:'Inteligencja',MOC:'Moc',WYK:'Wykształcenie'},CK=Object.keys(CH);
const SET=[80,70,60,60,50,50,50,40],MIES=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const BASE={'Antropologia':1,'Archeologia':1,'Broń palna (karabin/strzelba)':25,'Broń palna (krótka)':20,'Charakteryzacja':5,'Elektryka':10,'Gadanina':5,'Historia':5,'Jeździectwo':5,'Język ojczysty':0,'Korzystanie z bibliotek':20,'Księgowość':5,'Mechanika':10,'Medycyna':1,'Nasłuchiwanie':20,'Nawigacja':10,'Obsługa ciężkiego sprzętu':1,'Okultyzm':5,'Perswazja':10,'Pierwsza pomoc':30,'Pilotowanie':1,'Sztuka przetrwania':10,'Nurkowanie':1,'Tresura zwierząt':5,'Pływanie':20,'Prawo':5,'Prowadzenie samochodu':20,'Psychoanaliza':1,'Psychologia':10,'Rzucanie':20,'Skakanie':20,'Spostrzegawczość':25,'Ślusarstwo':1,'Tropienie':10,'Ukrywanie':20,'Unik':0,'Urok osobisty':15,'Walka wręcz (bijatyka)':25,'Wiedza o naturze':10,'Wspinaczka':20,'Wycena':5,'Zastraszanie':15,'Zręczne palce':10};
/* Rzadsze odmiany broni: do wyboru, ale na karcie tylko wtedy, gdy ktoś da im punkty. */
const BRON={'Broń palna (karabin maszynowy)':10,'Broń palna (łuk)':15,'Broń palna (pistolet maszynowy)':15,'Walka wręcz (bicz)':5,'Walka wręcz (broń obuchowa)':10,'Walka wręcz (garota)':15,'Walka wręcz (miecz)':20,'Walka wręcz (topór/siekiera)':15,'Walka wręcz (włócznia)':20};
const CAT={'Język obcy':1,'Nauka':1,'Sztuka/Rzemiosło':5},SP={'Język obcy':'np. niemiecki','Nauka':'np. chemia','Sztuka/Rzemiosło':'np. śpiew'};
const GR={T:['Gadanina','Perswazja','Urok osobisty','Zastraszanie'],P:['Broń palna (krótka)','Broń palna (karabin/strzelba)',...Object.keys(BRON).filter(k=>k[0]=='B')],W:['Walka wręcz (bijatyka)',...Object.keys(BRON).filter(k=>k[0]=='W')]};
const STEPS=[['plec','Płeć'],['imie','Imię'],['wiek','Wiek'],['zawod','Zawód'],['cechy','Cechy'],['umiejetnosci','Umiejętności zawodowe'],['hobby','Hobby'],['ideologia','Ideologia'],['osoba','Ważna osoba'],['miejsce','Ważne miejsce'],['ekwipunek','Ekwipunek'],['rzecz','Przedmiot osobisty'],['leki','Fobie i manie'],['gotowe','Gotowe']];
const LOS={ideologia:['Ideologia','W co wierzy Twój badacz?'],osoba:['Ważna osoba','Kto jest najważniejszy dla Twojego badacza?'],miejsce:['Ważne miejsce','Dokąd wraca Twój badacz, choćby myślami?'],rzecz:['Przedmiot osobisty','Jaki drobiazg jest dla Twojego badacza ważny?']};
const num=n=>Number.isFinite(+n)?+n:0,rnd=n=>1+Math.floor(Math.random()*n);
const nowy=()=>({czas:W.czas,id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),plec:'',imie:'',nazwisko:'',player:'',ur:{},occ:'',prop:{imie:[],nazwisko:[],occ:[]},map:Array(8).fill(null),luck:(rnd(6)+rnd(6)+rnd(6))*5,slots:{},oz:{},oi:{},ex:[],ideologia:{},osoba:{},miejsce:{},rzecz:{},fobia:{},mania:{},eq:{},przyd:'',wyglad:'',ulica:'',skadr:''});
let d=nowy(),q='',qz='',stale=false,arm='',tt,spec={k:'',t:''},los='',wyn='',wzi=null,pod=false;
const KEY='badacz-v2',MK=KEY+'-baza',WS=window.WSPOLNA;
/* Zapis zawsze w przeglądarce, a u zalogowanego gracza także we wspólnej bazie, żeby niedokończona postać była na każdym urządzeniu.
   m: czyj to szkic, którą wersję z bazy zna to urządzenie i czy są niewysłane zmiany. */
const NIE='Ta przeglądarka nie zapamięta postaci. Dokończ ją bez zamykania strony.',BRAKP='Brak połączenia ze wspólną bazą. Postać jest na tym urządzeniu i wyśle się później.';
let m={},konf=null,wTrakcie=null,ts;
const czyt=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},pisz=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x));return true}catch(e){return false}};
/* samo wysyłanie zapisuje tylko stan m, żeby nie cofnąć postaci zmienionej w tym czasie w drugiej karcie przeglądarki */
const stan=()=>pisz(MK,m),lokalnie=()=>{const ok=pisz(KEY,d)&&stan();if(!ok)$('note').textContent=NIE;else if($('note').textContent==NIE)$('note').textContent=''};
const save=()=>{m.zm=true;lokalnie();if(karta.baza()){clearTimeout(ts);ts=setTimeout(szkic,1000)}};
/* czy gracz już coś wybrał: pusty szkic nigdy nie zastępuje zaczętej postaci */
const cos=x=>!!x&&(['plec','imie','nazwisko','occ','przyd','wyglad','ulica','skadr'].some(k=>x[k])||(x.map||[]).some(j=>j!=null)||['ur','oz','oi','eq','slots','ideologia','osoba','miejsce','rzecz','fobia','mania'].some(k=>Object.values(x[k]||{}).some(Boolean))||x.ex?.length>0||Object.values(x.prop||{}).some(l=>l?.length)||x.inne?.length>0);
const odrys=()=>{if(typing())stale=true;else draw()};
/* szkic z bazy na to urządzenie; to, co tu było, zostaje obok w kopii */
const wezZ=r=>{if(cos(d)&&d.id!=r.dane.id)pisz(KEY+'-kopia',d);przyjmij(r.dane);m={...m,wer:r.wersja,zm:false};lokalnie();odrys()};
const szkic=()=>wTrakcie||=(async()=>{clearTimeout(ts);
 try{const kto=WS.login().toLowerCase(),ja=()=>karta.baza()&&WS.login().toLowerCase()==kto;
  if(m.kto&&m.kto!=kto){/* na tym urządzeniu zalogował się ktoś inny: szkic poprzedniej osoby czeka na jej powrót */pisz(MK+'-'+m.kto,{d,m});const s=czyt(MK+'-'+kto);konf=null;d=nowy();m={};if(s?.d?.id){przyjmij(s.d);m=s.m}m.kto=kto;lokalnie()}
  m.kto=kto;stan();
  for(let i=0;i<4&&ja()&&!konf;i++){const r=await WS.szkic(m.wer||0);if(!ja()||r.blad)return;
   /* zapis doszedł, tylko odpowiedź zginęła */if(r.dane&&r.dane.zn&&r.dane.zn==m.zn)m.wer=r.wersja;
   else if(r.wersja!=(m.wer||0)&&r.dane){if(!m.zm&&(m.wer||!cos(d))||!cos(d)){wezZ(r);break}if(cos(r.dane)){konf=r;odrys();break}m.wer=r.wersja}
   else if(!r.dane)m.wer=r.wersja;
   if(!m.zm&&(m.wer||!cos(d)))break;if(!cos(d)&&(!m.wer||!karta.wyslane()))break;
   m.zn=Math.random().toString(36).slice(2);const t=JSON.stringify(d);stan();const o=await WS.zapiszSzkic({...d,zn:m.zn,...podS()},m.wer||0,m.kopia);if(!ja()||o.blad)return;
   if(o.wersja){m.wer=o.wersja;m.kopia=false;m.zm=JSON.stringify(d)!=t;stan();if(!m.zm)break}}
  if($('note').textContent==BRAKP)$('note').textContent=''
 }catch(e){if(m.zm&&!/^#karta/.test(location.hash))$('note').textContent=BRAKP}
})().finally(()=>{wTrakcie=null;if(obca)zObcej()});
/* ta sama postać zmieniona w drugiej karcie przeglądarki albo w zainstalowanej aplikacji, która dzieli z nią pamięć */
let obca=false;const zObcej=()=>{obca=false;zPamieci();if(cos(d)&&!m.zm){m.zm=true;clearTimeout(ts);ts=setTimeout(teraz,1000)}odrys()};
const opisS=x=>[[x.imie,x.nazwisko].filter(Boolean).join(' ')||'Bez imienia',x.occ].filter(Boolean).join(', ');
const dwa=()=>`<p>Na tym urządzeniu i na innym są dwie różne wersje niedokończonej postaci. Wybierz, którą kończysz.</p><div class="new"><h2>${E(opisS(d))}</h2><p class="soft">Z tego urządzenia</p><button class="main" data-a="ktora" data-k="ta">Kończę tę</button></div><div class="new"><h2>${E(opisS(konf.dane))}</h2><p class="soft">Z innego urządzenia, zapisana ${E(new Date(konf.kiedy).toLocaleString('pl-PL',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</p><button class="main" data-a="ktora" data-k="baza">Kończę tę</button></div>`;

/* wiek */
const dniM=(m,y)=>new Date(y||2000,m,0).getDate(),C=W.czas;
const urOk=()=>{const u=d.ur;return u.r>0&&u.m>=1&&u.m<=12&&u.d>=1&&u.d<=dniM(u.m,u.r)};
const poDniu=(u,c=C)=>u.m>c.miesiac||u.m==c.miesiac&&u.d>c.dzien;
const wiek=()=>urOk()?C.rok-d.ur.r-(poDniu(d.ur)?1:0):null;
const ustawWiek=a=>{const u=d.ur;if(!u.m)losDzien();u.r=C.rok-a-(poDniu(u)?1:0);if(u.d>dniM(u.m,u.r))u.d=dniM(u.m,u.r)};
const losDzien=()=>{const u=d.ur,a=wiek();u.m=rnd(12);u.d=rnd(dniM(u.m,u.r||2001));if(a!=null)u.r=C.rok-a-(poDniu(u)?1:0)};
/* cechy i statystyki pochodne */
const full=()=>d.map.every(j=>j!=null),st=()=>Object.fromEntries(CK.map((k,i)=>[k,d.map[i]==null?0:SET[d.map[i]]]));
const der=()=>derC(st()),derC=c=>{const s=num(c.S)+num(c.BC),t=s<65?['−2',-2]:s<85?['−1',-1]:s<125?['0',0]:s<165?['+1K4',1]:['+1K6',2];
 return{hp:Math.floor((c.KON+c.BC)/10),mp:Math.floor(c.MOC/5),san:c.MOC,mov:c.S<c.BC&&c.ZR<c.BC?7:c.S>c.BC&&c.ZR>c.BC?9:8,db:t[0],bld:t[1]}};
/* umiejętności */
const O=()=>W.zawody.find(o=>o.n==d.occ);
const opts=c=>c=='*'?[...Object.keys(BASE),...Object.keys(BRON),...Object.keys(CAT)].sort((a,b)=>a.localeCompare(b,'pl')):[c].flat().flatMap(x=>GR[x]||x);
const slotKey=i=>{const c=opts(O().c[i]),s=d.slots[i]||{},k=c.includes(s.k)?s.k:c.length==1?c[0]:'';return !k?'':k in CAT?`${k} (${(s.t||'').trim()||'do ustalenia'})`:k};
const occKeys=()=>O()?[...new Set([...O().f,...O().c.map((_,i)=>slotKey(i)).filter(Boolean)])]:[];
const base=k=>k=='Unik'?Math.floor(st().ZR/2):k=='Język ojczysty'?st().WYK:k in BASE?BASE[k]:k in BRON?BRON[k]:/^Nauka \(matematyka\)$/i.test(k)?10:CAT[k.split(' (')[0]]||1;
const naj=()=>O()?.a?.reduce((a,k)=>st()[k]>st()[a]?k:a);
const pool=w=>w=='oz'?(naj()?st().WYK*2+st()[naj()]*2:st().WYK*4):st().INT*2;
const left=w=>pool(w)-Object.values(d[w]).reduce((a,b)=>a+num(b),0),val=k=>base(k)+num(d.oz[k])+num(d.oi[k]);
const allKeys=()=>[...new Set([...Object.keys(BASE),...Object.keys(BRON),...occKeys(),...d.ex,...Object.keys(d.oi)])].sort((a,b)=>a.localeCompare(b,'pl'));
const prune=()=>{const k=occKeys();for(const x in d.oz)if(!k.includes(x))delete d.oz[x]};
const setP=(w,k,n)=>{n=Math.max(0,Math.min(Math.round(num(n)),num(d[w][k])+Math.max(0,left(w)),99-base(k)-num(d[w=='oz'?'oi':'oz'][k])));if(n>0)d[w][k]=n;else delete d[w][k]};

/* sklep: kwoty w centach, koszyk to nazwa rzeczy i liczba sztuk */
const SK=W.sklep,RZ=new Map(SK.dzialy.flatMap(x=>x[1]).map(r=>[r[0],r])),zl=c=>(c<0?'−':'')+Math.floor(Math.abs(c)/100)+','+String(Math.abs(c)%100).padStart(2,'0')+' $';
/* odmiany: klucz w koszyku to „Słownik: łacina”, a cenę daje rzecz sprzed dwukropka */
const odm=r=>Object.keys(d.eq).filter(k=>k.startsWith(r[0]+': ')),cena=k=>(RZ.get(k)||RZ.get(k.split(': ')[0]))[1];
const kosz=()=>[...RZ.values()].flatMap(r=>r[3]?odm(r).map(k=>[k,r[1]]):[r]).filter(r=>d.eq[r[0]]>0).map(r=>[...r.slice(0,2),d.eq[r[0]],r[2]]),zost=()=>SK.budzet-kosz().reduce((a,[,c,n])=>a+c*n,0),kiesz=()=>Math.max(0,zost());
const naDni=z=>{const [a,b]=SK.zycie.dzien.map(c=>Math.floor(z/c)).reverse();return !b?'Nie wystarczy nawet na jeden dzień':a?`To ${a}–${b} dni życia`:'To najwyżej 1 dzień życia'};
const poolE=()=>{const z=zost();return z<0?`Wydane o ${zl(-z)} za dużo. Oddaj coś.`:`Zostało ${zl(z)}\n${naDni(z)}`};
const ileW=l=>l.reduce((a,r)=>a+(r[3]?odm(r):[r[0]]).reduce((s,k)=>s+num(d.eq[k]),0),0),rzecz=([n,,s])=>(s>1?s+' × ':'')+n; /* opis ze sklepu nie trafia do nazwy, bo po nazwie karta zna statystyki */
const wiersz=(n,c,o)=>`<div class="sh" data-r="${E(n)}"><span>${E(n)}<small>${zl(c)}${o?`, ${E(o).replace(/^kontrabanda/,'<strong class="neg">kontrabanda</strong>')}`:''}</small></span><button data-a="kup" data-k="${E(n)}" data-n="-1" aria-label="${E(n)}, oddaj">−</button><b></b><button data-a="kup" data-k="${E(n)}" data-n="1" aria-label="${E(n)}, kup">+</button></div>`;
const zOdm=([n,c,,l])=>`<div class="od"><span>${E(n)}<small>${zl(c)}</small></span><select data-ods="${E(n)}" aria-label="${E(n)}, wybór">${opt(SK[l])}<option value="">inny, wpisz</option></select><input data-odt maxlength="30" placeholder="Jaki?" aria-label="${E(n)}, własny wybór" hidden><button data-a="odm" data-k="${E(n)}">Dodaj</button></div><div data-odl="${E(n)}"></div>`;
const sklepOdswiez=()=>{if(!$('pool'))return;const z=zost();document.querySelectorAll('[data-odl]').forEach(e=>{const l=odm(RZ.get(e.dataset.odl));if([...e.children].map(x=>x.dataset.r).join('|')!=l.join('|'))e.innerHTML=l.map(k=>wiersz(k,cena(k))).join('')});document.querySelectorAll('[data-a=odm]').forEach(b=>b.disabled=cena(b.dataset.k)>z);$('pool').textContent=poolE();document.querySelectorAll('.sh').forEach(e=>{const n=num(d.eq[e.dataset.r]);e.querySelector('b').textContent=n;e.classList.toggle('mam',n>0);const [m,p]=e.querySelectorAll('button');m.disabled=!n;p.disabled=cena(e.dataset.r)>z||n>=99});
 document.querySelectorAll('[data-dz]').forEach(e=>{const n=ileW(SK.dzialy[e.dataset.dz][1]);e.textContent=n?`w koszyku: ${n}`:''})};

/* losowanie z listy: k10 dla kategorii opisów, k100 dla imion, nazwisk i zawodów */
const lista=f=>f=='occ'?W.zawody.map(o=>o.n):f=='imie'?W.imiona[d.plec]||[]:f=='nazwisko'?(Array.isArray(W.nazwiska)?W.nazwiska:W.nazwiska[d.plec]||[]):['powod','fobia','mania'].includes(f)?W[f].map(x=>x[0]):W[f];
const K10=f=>f in LOS||f=='powod',kosc=f=>K10(f)?10:100;
const wez=(f,r)=>{if(f=='occ')return W.zawody.find(o=>o.nr==r)?.n;const l=lista(f);if(K10(f))return l[r-1];return l[Math.min(l.length,Math.ceil(r*l.length/kosc(f)))-1]};
/* Imię i nazwisko: trzy rzuty i wybór jednej z trzech propozycji. */
const ILE=f=>Math.min(3,new Set(lista(f)).size);
const dodaj=(f,r)=>{const x=wez(f,r);if(!x){wyn='';return toast(`Wynik ${r} to dodatkowy rzut. Rzuć jeszcze raz.`)}if(d.prop[f].length>=ILE(f))d.prop[f]=[];const p=d.prop[f];if(p.some(i=>i.x==x))return toast(`Wynik ${r}: ${x} już jest na liście. Rzuć jeszcze raz.`);p.push({r,x});wyn='';if(p.length>=ILE(f))los=''};
const trzyRzuty=f=>{const o=[];while(o.length<ILE(f)){const r=rnd(100),x=wez(f,r);if(x&&!o.some(i=>i.x==x))o.push({r,x})}return o};
/* Opis należy do kategorii: po zmianie kategorii czeka, aż gracz do niej wróci. */
const kat=(f,w)=>{if(f=='powod'){d.osoba={...d.osoba,p:w};return}const o=d[f];if(o.w==w)return;const ts={...o.ts};if(o.w)ts[o.w]=o.t||'';d[f]={...o,w,t:ts[w]||(o.w?'':o.t||''),ts}};
const wpisz=(f,r)=>{const x=wez(f,r);if(!x)return;kat(f,x);save();draw();toast(`Wynik ${r}: ${f=='powod'?powod(x):x}`)};
/* Rzut na ekranie: k100 to dwie kości dziesięciościenne, 00 i 0 razem dają 100. */
function rzut(n,rs,cb){const o=$('dice'),two=n==100,ks=rs.flatMap(r=>two?[String(Math.floor(r%100/10)*10).padStart(2,'0'),String(r%10)]:[String(r)]),w=two?2:1;
 o.classList.toggle('male',rs.length>1);o.innerHTML=rs.map(()=>`<div>${'<div class="die"><span></span></div>'.repeat(w)}<p role="status"></p></div>`).join('');o.hidden=false;const s=[...o.querySelectorAll('span')];
 const los=()=>s.forEach((x,i)=>x.textContent=two?(i%2?rnd(10)-1:String((rnd(10)-1)*10).padStart(2,'0')):rnd(n));
 const slow=!matchMedia('(prefers-reduced-motion: reduce)').matches;los();const t=slow&&setInterval(los,80);
 setTimeout(()=>{clearInterval(t);s.forEach((x,i)=>x.textContent=ks[i]);o.classList.add('stop');o.querySelectorAll('p').forEach((x,i)=>x.textContent=rs[i]);setTimeout(()=>{o.hidden=true;o.classList.remove('stop');cb()},rs.length>1?1600:1000)},slow?1100:0)}
let tc=0;
function toast(t,label,fn){clearTimeout(tt);tc=Date.now();const o=$('toast');o.hidden=false;o.textContent='';const s=document.createElement('span');s.textContent=t;o.append(s);if(fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{o.hidden=true;fn()};o.append(b)}tt=setTimeout(()=>o.hidden=true,fn?9000:4000)}

const opt=(l,s)=>l.map(x=>`<option ${x==s?'selected':''}>${E(x)}</option>`).join('');
const pick=(l,s,a)=>`<div class="pick">${l.map(x=>`<button data-a="${a}" data-k="${E(x)}" aria-pressed="${x==s}">${E(x)}</button>`).join('')}</div>`;
const panel=f=>{const p=d.prop[f],n=p&&ILE(f);return (los==f?`<div class="los"><button class="main" data-a="rzuc" data-k="${f}">${p?`Rzuć ${n} razy k100 tutaj`:`Rzuć k${kosc(f)} tutaj`}</button><p>${p?`albo rzuć własną kostką ${n} razy i wpisuj wyniki po kolei. Teraz wynik ${p.length%n+1} z ${n}:`:'albo rzuć własną kostką i wpisz wynik:'}</p><div class="row" style="flex-wrap:nowrap"><input id="wyn" inputmode="numeric" value="${E(wyn)}" placeholder="1–${kosc(f)}" aria-label="Wynik k${kosc(f)}"><button data-a="wynik" data-k="${f}">Użyj</button></div></div>`:`<button data-a="los" data-k="${f}">${!p?'Losowe':p.length>=n?'Wylosuj inne trzy':'Losowe, trzy do wyboru'}</button>`)
 +(p?.length?`<div class="trzy" id="p-${f}">${p.map(i=>`<button data-a="${f}" data-k="${E(i.x)}" aria-pressed="${i.x==d[f]}" ${p.length<n?'disabled':''}>${E(i.x)}<small>${i.r}</small></button>`).join('')}${Array.from({length:Math.max(0,n-p.length)},(_,i)=>`<button disabled class="pusty">Rzut ${p.length+i+1}</button>`).join('')}</div>${p.length<n?`<p>Wybierzesz, gdy będą wszystkie ${n} propozycje.</p>`:''}`:'')};
const skill=(w,k)=>{const i=E(k);return `<div class="sk"><span>${i.replace('/','/<wbr>')}</span><b>${val(k)}</b><button data-a="pt" data-w="${w}" data-k="${i}" data-n="-5" aria-label="${i}, minus 5">−</button><input data-p="${w}" data-k="${i}" inputmode="numeric" value="${num(d[w][k])||''}" placeholder="0" aria-label="${i}, dodane punkty"><button data-a="pt" data-w="${w}" data-k="${i}" data-n="5" aria-label="${i}, plus 5">+</button></div>`};
/* Specjalizacja: lista przykładów z pozycją „Własne”, która odsłania pole do wpisania. Rodzaje bez przykładów mają samo pole. */
const PRZ={...W.przyklady,'Język obcy':SK.jezyki};
const wlasna=(k,s)=>!PRZ[k]||!!s.wl||!!(s.t&&!PRZ[k].includes(s.t));
const jaka=(k,s,sel,inp,zajete)=>{const l=PRZ[k],w=wlasna(k,s);return (l?`<select ${sel} aria-label="${k}, specjalizacja">${w||s.t?'':`<option value="">Wybierz ${k=='Język obcy'?'język':'specjalizację'}</option>`}${l.map(t=>`<option value="${E(t)}" ${!w&&t==s.t?'selected':''} ${t!=s.t&&zajete.includes(`${k} (${t})`)?'disabled':''}>${E(t)}</option>`).join('')}<option value="*" ${w?'selected':''}>Własne</option></select>`:'')+(w?`<input ${inp} maxlength="40" value="${E(s.t)}" placeholder="${SP[k]}" aria-label="${k}, jaka?">`:'')};
const ustawSp=(i,t,wl)=>{const a=slotKey(i);d.slots[i]={k:d.slots[i]?.k||opts(O().c[i])[0],t:t.trim(),wl};const b=slotKey(i);if(a!=b&&d.oz[a]){d.oz[b]=num(d.oz[b])+d.oz[a];delete d.oz[a]}prune()};
const poolT=w=>{const l=left(w);return l<0?`Rozdano o ${-l} za dużo. Odejmij punkty.`:`Zostało ${l} z ${pool(w)} punktów`};
/* powód w formie zgodnej z płcią badacza */
const powod=p=>{const x=W.powod.find(x=>x[0]==p);return x?d.plec=='Kobieta'&&x[2]||x[0]:''};
const wybor=(f,w,etyk)=>`<div class="kat"><select data-kat="${f}" aria-label="${etyk}">${lista(f).includes(w)?'':'<option value="">Wybierz z listy</option>'}${lista(f).map((x,n)=>`<option value="${E(x)}" ${x==w?'selected':''}>${n+1}. ${E(napis(f,x))}</option>`).join('')}</select><button data-a="rzuc" data-k="${f}" aria-label="${etyk}, losuj">Losuj</button></div>${lista(f).length<10?`<p class="soft">Jeśli rzucasz własną k10, wynik powyżej ${lista(f).length} to ponowny rzut.</p>`:''}`;
/* Przedmiot osobisty: jedna z rzeczy badacza, własny pomysł albo niespodzianka od Strażnika. Rzecz usunięta z koszyka przestaje być wskazana. */
/* Ekwipunek na karcie: darmowe rzeczy i zakupy, amunicja w nabojach. */
const dobytek=()=>W.popraw([...SK.darmo,...kosz().map(rzecz)].join('\n')).split('\n');
const mam=()=>[...SK.darmo,...kosz().map(r=>r[0])],osob=()=>mam().includes(d.rzecz.m)?d.rzecz.m:'';
const RADA='Wybierz jeden z przedmiotów w ekwipunku albo wymyśl inny. Przedmiot spoza ekwipunku może mieć tylko wartość sentymentalną. W razie wątpliwości zapytaj Strażnika Tajemnic.',BEZ='Własny pomysł, spoza ekwipunku';
const niesp=()=>`<button class="niesp" data-a="niesp" aria-pressed="${!!d.rzecz.n}">Chcę niespodziankę od Strażnika Tajemnic</button>${d.rzecz.n?'<p id="nie">Nic nie musisz opisywać. Strażnik Tajemnic wybierze przedmiot, a Ty zobaczysz go na swojej karcie. Jeśli zmienisz zdanie, dotknij przycisku jeszcze raz.</p>':'<h3 class="et">Albo wybierz samodzielnie</h3>'}`;
/* pozycja z listy uzupełniona o trzy najwyższe umiejętności albo zawód badacza */
const top3=()=>trained().sort((a,b)=>val(b)-val(a)).slice(0,3).map(k=>`${k} ${val(k)}`).join(', ');
const napis=(f,x)=>{if(f=='powod')return powod(x);const i=f=='rzecz'?W.rzecz.indexOf(x):-1,z=i==0?top3():i==1?occN():'';return z?`${x}: ${z}`:x};
const zListy=()=>{const b=(k,t)=>`<button data-a="rz" data-k="${E(k)}" aria-pressed="${k==osob()}">${E(t)}</button>`;return `<h3 class="et">Który to przedmiot</h3><p class="card uwaga">${RADA}</p><div class="kat"><p class="wsk" id="wsk">${E(osob()||BEZ)}</p><button data-a="pod" aria-expanded="${pod}">${pod?'Zamknij':'Ekwipunek'}</button></div>${pod?`<div class="pod" id="pod"><p>Dotknij przedmiotu, który jest dla badacza ważny.</p><div class="pick">${b('',BEZ)}</div><h3 class="et">Masz od początku</h3><div class="pick">${SK.darmo.map(x=>b(x,x)).join('')}</div><h3 class="et">Kupione</h3>${kosz().length?`<div class="pick">${kosz().map(r=>b(r[0],rzecz(r))).join('')}</div>`:'<p>Nic.</p>'}<p style="margin-top:14px">W kieszeni: <b>${zl(kiesz())}</b></p></div>`:''}`};
/* Fobia i mania: lista z numerami k100, na końcu własna, na początku żadna. */
const WL='własna',lekN=f=>d[f].w==WL?(d[f].x||'').trim():d[f].w||'',lekO=f=>{const o=W[f].find(x=>x[0]==d[f].w);return o?(f=='fobia'?'Lęk ':'')+o[1]:''};
const lek=f=>{const {w,x,t}=d[f],n=f=='fobia'?'Fobia':'Mania',o=lekO(f);return `<section style="margin-top:22px"><h2>${n}</h2><p class="soft" style="margin-bottom:8px">${f=='fobia'?'Lęk, nad którym trudno zapanować.':'Przymus albo obsesja, której trudno się oprzeć.'}</p><div class="kat"><select data-kat="${f}" aria-label="${n}"><option value="">Bez ${f=='fobia'?'fobii':'manii'}</option>${W[f].map(([a,b],i)=>`<option value="${E(a)}" ${a==w?'selected':''}>${i+1}. ${E(a)} (${E(b)})</option>`).join('')}<option value="${WL}" ${w==WL?'selected':''}>Własna</option></select><button data-a="rzuc" data-k="${f}" aria-label="${n}, losuj">Losuj</button></div>${w==WL?`<input data-wl="${f}" maxlength="80" value="${E(x)}" placeholder="${f=='fobia'?'Czego się boi?':'Czemu nie może się oprzeć?'}" aria-label="${n}, własna" autocomplete="off" style="margin-top:8px">`:''}${o?`<p id="o-${f}" style="margin-top:10px"><b>${E(w)}.</b> ${E(o[0].toUpperCase()+o.slice(1))}.</p>`:''}${w?`<textarea class="opis" data-o="${f}" style="min-height:110px" aria-label="${n}, opis" placeholder="Skąd się wzięła i jak się objawia? Możesz zostawić puste">${E(t)}</textarea>`:''}</section>`};
const opis=f=>()=>{if(f=='rzecz'&&d.rzecz.n)return `<p class="lead">${LOS[f][1]}</p>${niesp()}`;const {w,t,p}=d[f],os=f=='osoba',pp=os&&W.powod.find(x=>x[0]==p);return `<p class="lead">${LOS[f][1]}</p>${f=='rzecz'?niesp():''}${os?'<h3 class="et">Kto to jest</h3>':''}${wybor(f,w,os?'Kto to jest':LOS[f][0]+', kategoria')}${os?`<h3 class="et">Dlaczego jest ważna</h3>${wybor('powod',p,'Dlaczego jest ważna')}<p class="soft">Nie każdy powód pasuje do każdej osoby. Możesz losować jeszcze raz albo wybrać.</p>`:''}${f=='rzecz'?zListy():''}${w?`<h2 id="kat">${E(napis(f,w))}</h2>`:''}${pp?`<p id="pow"><b>${E(powod(p))}</b></p>`:''}${w?`<p id="pyt">${E([W.pytania[f][W[f].indexOf(w)],pp&&pp[1]].filter(Boolean).join(' '))}</p><textarea class="opis" id="t-${f}" data-o="${f}" aria-labelledby="kat pyt" placeholder="Napisz kilka zdań">${E(t)}</textarea>`:`<p class="soft" style="margin-top:14px">Wybierz z listy albo wylosuj. Potem odpowiesz na krótkie pytanie.</p>`}`};
const zaw=()=>{const f=qz.trim().toLowerCase(),l=W.zawody.filter(o=>o.n.toLowerCase().includes(f));if(!l.length)return '<p style="margin-top:12px">Nie ma takiego zawodu na liście.</p>';
 return [...new Set(l.map(o=>o.d))].map(g=>`<details ${f||l.some(o=>o.d==g&&o.n==d.occ)?'open':''}><summary>${E(g)}</summary>${pick(l.filter(o=>o.d==g).map(o=>o.n),d.occ,'occ')}</details>`).join('')};
const brak='<p class="lead">Najpierw rozdaj cechy, bo od nich zależy liczba punktów.</p><button class="main" data-a="go" data-v="cechy">Przejdź do cech</button>';
const V={
plec:()=>`<p class="lead">Kim jest Twój badacz? Strona zapamięta postać w tej przeglądarce, więc możesz przerwać i wrócić.</p>${pick(Object.keys(W.imiona),d.plec,'plec')}`,
imie:()=>`<div class="f"><label>Imię<input id="imie" data-t maxlength="40" value="${E(d.imie)}" autocomplete="off"></label>${d.plec?panel('imie'):'<p>Żeby wylosować imię, <a href="#plec" style="color:inherit">wybierz najpierw płeć</a>.</p>'}
 <label style="margin-top:14px">Nazwisko<input id="nazwisko" data-t maxlength="40" value="${E(d.nazwisko)}" autocomplete="off"></label>${panel('nazwisko')}</div>`,
wiek(){const u=d.ur,a=wiek();return `<p class="lead">Podaj wiek albo datę urodzenia, a kreator policzy resztę. W grze jest ${C.dzien} ${MIES[C.miesiac-1]} ${C.rok}.</p><div class="f"><label>Wiek<input id="wiek" inputmode="numeric" value="${a??''}" placeholder="15–90"></label>
 <div><b>Data urodzenia</b><div class="data"><input id="ud" data-u="d" inputmode="numeric" value="${u.d||''}" placeholder="dzień" aria-label="Dzień"><select id="um" data-u="m" aria-label="Miesiąc"><option value="">miesiąc</option>${MIES.map((m,i)=>`<option value="${i+1}" ${u.m==i+1?'selected':''}>${m}</option>`).join('')}</select><input id="ur" data-u="r" inputmode="numeric" value="${u.r||''}" placeholder="rok" aria-label="Rok"></div></div>
 <button data-a="dzien">Wylosuj dzień urodzin</button><p id="wu" class="neg">${uwaga()}</p><label>Miejsce urodzenia<input id="skadr" data-t maxlength="60" value="${E(d.skadr)}" placeholder="np. miasto albo wieś i kraj" autocomplete="off"></label></div>`},
zawod:()=>`<p class="lead">Czym zajmował się badacz, zanim ruszył w drogę? Wylosuj trzy zawody i wybierz jeden z nich albo wybierz z całej listy.</p><div class="los3">${panel('occ')}</div>
 ${d.occ?`<p class="wyb">Wybrany zawód: <b>${E(d.occ)}</b></p>`:''}
 <h2 style="margin-top:22px">Wszystkie zawody</h2><input id="qz" value="${E(qz)}" placeholder="Szukaj zawodu" aria-label="Szukaj zawodu"><div id="zaw">${zaw()}</div>`,
cechy:()=>{const x=full()&&der(),kaf=j=>`<button class="kaf" data-kaf="${j}" aria-pressed="${wzi===j}">${SET[j]}</button>`;return `<p class="lead">Przeciągnij wartości na cechy. Możesz też dotknąć kafelka, a potem cechy.</p>
 <div class="roz"><div class="rz">${CK.map((k,i)=>`<div class="ce" data-row="${i}"><span>${CH[k]}</span><div class="gn">${d.map[i]==null?'':kaf(d.map[i])}</div></div>`).join('')}</div><div class="pula" data-pula aria-label="Wartości do rozdania">${SET.map((_,j)=>d.map.includes(j)?'':kaf(j)).join('')||'<p>Wszystko rozdane</p>'}</div></div>
 <div class="row" style="justify-content:flex-start;margin-top:14px"><button data-a="mix">Rozdaj losowo</button>${d.map.some(j=>j!=null)?'<button class="link" data-a="czysc">Zacznij od nowa</button>':''}</div>
 <h2 style="margin-top:24px">To liczy się samo</h2><div class="sum der">${[['Wytrzymałość',x&&x.hp],['Poczytalność',x&&x.san],['Szczęście',d.luck],['Ruch',x&&x.mov],['Modyfikator obrażeń',x&&x.db],['Krzepa',x&&x.bld]].map(([t,v])=>`<div>${t}<b>${v===false?'–':v}</b></div>`).join('')}</div><p class="soft">Szczęście kreator wylosował raz, 3k6 ×5. Zmiany związane z wiekiem wprowadzi Strażnik na pierwszej sesji.</p>`},
umiejetnosci(){const o=O();if(!o)return '<p class="lead">Najpierw wybierz zawód, bo od niego zależą umiejętności.</p><button class="main" data-a="go" data-v="zawod">Przejdź do zawodu</button>';if(!full())return brak;const n=naj();
 return `<p class="lead">${E(occN())}: ${pool('oz')} punktów, czyli Wykształcenie ${n&&n!='WYK'?`×2 i ${CH[n]} ×2${o.a.length>1?`. ${CH[n]} jest tu najkorzystniejsza`:''}`:'×4'}.</p>
 ${o.c.length?`<h2>Do wyboru</h2><div class="cols">${o.c.map((c,i)=>{const s=d.slots[i]||{},k=opts(c),ct=k.length==1?k[0]:s.k;return `<div class="slot"><select data-slot="${i}" aria-label="Umiejętność do wyboru ${i+1}">${k.length>1?'<option value="">Wybierz umiejętność</option>':''}${opt(k,slotKey(i)?ct:'')}</select>${ct in CAT?jaka(ct,s,`data-spw="${i}"`,`data-sp="${i}"`,occKeys()):''}</div>`}).join('')}</div>`:''}
 <div class="pool" id="pool">${poolT('oz')}</div>${occKeys().map(k=>skill('oz',k)).join('')}`},
hobby:()=>!full()?brak:`<p class="lead">To, czego badacz nauczył się poza pracą: Inteligencja ×2. Punkty dodasz do dowolnej umiejętności.</p><div class="pool" id="pool">${poolT('oi')}</div>
 <input id="q" value="${E(q)}" placeholder="Szukaj umiejętności" aria-label="Szukaj umiejętności"><div id="list">${hob()}</div>`,
ideologia:opis('ideologia'),osoba:opis('osoba'),miejsce:opis('miejsce'),rzecz:opis('rzecz'),leki:()=>`<p class="lead">Ten krok jest nieobowiązkowy. Możesz wybrać fobię, manię, obie albo pójść dalej.</p>${lek('fobia')}${lek('mania')}`,
ekwipunek:()=>d.gral?`<p class="lead">Ta postać już grała, więc zakupów na start nie da się zmienić. Aktualny ekwipunek i pieniądze są na karcie.</p>`:`<p class="lead">Masz ${zl(SK.budzet)} na zakupy. <b>Nie wydawaj wszystkiego.</b> To, co zostanie, będziesz mieć na życie: na nocleg i jedzenie. ${SK.darmo.length?'Za darmo dostajesz: '+E(SK.darmo.map(x=>x[0].toLowerCase()+x.slice(1)).join('; '))+'.':''}</p><div class="pool zyc"><span id="pool"></span><button type="button" popovertarget="koszty">Koszty życia</button></div>
 <div id="koszty" popover><h2>Koszty życia</h2><ul>${SK.zycie.lista.map(([n,c])=>`<li><span>${E(n)}</span><b>${E(c)}</b></li>`).join('')}</ul><p>Dzień życia kosztuje od <b>50 centów do 1 $</b>, zależnie od tego, gdzie śpisz i co jesz.</p><button type="button" class="main" popovertarget="koszty" popovertargetaction="hide">Zamknij</button></div>
 ${SK.dzialy.map(([t,l],i)=>`<details><summary>${E(t)}<small data-dz="${i}"></small></summary>${l.map(r=>r[3]?zOdm(r):wiersz(...r)).join('')}</details>`).join('')}`,
gotowe(){const w=warn(),c=st(),x=der(),ok=d.imie.trim()&&O()&&full();return `${d.od?`<section style="margin-bottom:22px"><h2>Co chcesz zmienić?</h2>${d.odt?'<p class="card uwaga">Ta karta powstała, zanim Kreator zaczął zapamiętywać wybory, więc są odtworzone z karty. Sprawdź podział punktów umiejętności.</p>':''}<div class="pick dwie">${STEPS.slice(0,-1).map(([k,t])=>`<button data-a="go" data-v="${k}">${t}</button>`).join('')}</div></section>`:''}<h2>${E(nazwa()||'Badacz bez imienia')}</h2><p>${E([d.plec,occN(),wiek()!=null&&`${wiek()} lat (ur. ${[uro(),d.skadr.trim()].filter(Boolean).join(', ')})`].filter(Boolean).join(', '))}</p>
 ${w.length?`<div class="card" style="margin:14px 0"><b>Do uzupełnienia</b><ul>${w.map(([t,s])=>`<li><span>${E(t)}</span><button class="link" data-a="go" data-v="${s}">Popraw</button></li>`).join('')}</ul></div>`:''}
 ${full()?`<div class="sum">${CK.map(k=>`<div>${k}<b>${c[k]}</b></div>`).join('')}</div><p>Wytrzymałość <b>${x.hp}</b>, Poczytalność <b>${x.san}</b>, Szczęście <b>${d.luck}</b>, Ruch <b>${x.mov}</b>, modyfikator obrażeń <b>${x.db}</b>, Krzepa <b>${x.bld}</b></p>
 <p style="margin-top:10px">${trained().map(k=>`${E(k)} <b>${val(k)}</b>`).join(', ')}</p>`:''}
 ${lekN('fobia')||lekN('mania')?`<p style="margin-top:10px">${E([lekN('fobia')&&'Fobia: '+lekN('fobia'),lekN('mania')&&'Mania: '+lekN('mania')].filter(Boolean).join(', '))}</p>`:''}<h2 style="margin-top:22px">Ekwipunek</h2><p>${E(dobytek().join('; '))}.</p><p style="margin-top:6px">W kieszeni: <b>${zl(kiesz())}</b></p>
 <div class="f" style="margin-top:20px"><label>Jak zwracają się do Ciebie inni hobo?<small class="pod-l">Po imieniu${d.imie.trim()?` (${E(d.imie.trim())})`:''} czy może masz uliczny przydomek?</small><input id="przyd" data-t maxlength="40" value="${E(d.przyd)}" placeholder="Zostaw puste, jeśli po imieniu" autocomplete="off"></label><label>Jak wyglądasz?<small class="pod-l">Co inni widzą, gdy siadasz przy ognisku? Możesz zostawić puste.</small><textarea id="wyglad" data-t>${E(d.wyglad)}</textarea></label><label>Jak zaczęło się życie w drodze?<textarea id="ulica" data-t placeholder="Możesz dopisać teraz albo opowiedzieć na sesji">${E(d.ulica)}</textarea></label><label>Kto nim gra<input id="player" data-t maxlength="80" value="${E(d.player)}" autocomplete="off"></label></div>
 ${ok?`<section style="margin-top:22px">${d.od?`<h2>Zatwierdź zmiany</h2><p class="lead">Zmieni się ta sama karta. To, co doszło na niej później, zostaje: notatki, znajomości, mapa, rozwój i ${d.gral?'ekwipunek z gotówką':'dodany ekwipunek'}.${w.length?' Możesz zatwierdzić, choć nie wszystko jest uzupełnione.':''}</p><button class="main" data-a="graj" style="width:100%;max-width:560px">${arm=='graj'?'Na pewno zmienić kartę?':'Zatwierdź ponownie'}</button></section>`:`<h2>Zacznij grać</h2><p class="lead">Postać zamieni się w wirtualną kartę: z rzutami, stanem, pieniędzmi i notatkami.${w.length?' Możesz zacząć, choć nie wszystko jest uzupełnione.':''}</p><button class="main" data-a="graj" style="width:100%;max-width:560px">${arm=='graj'?'Na pewno otworzyć kartę?':'Otwórz kartę postaci'}</button></section>`}
 ${karta.baza()||d.od?'':`<section><h2>Wyślij Strażnikowi</h2><p class="lead">Skopiuj całość i wklej w wiadomości do Strażnika. Korekty wieku i pakiety doda na pierwszej sesji.</p><button class="main" data-a="copy" style="width:100%;max-width:560px">Kopiuj postać</button><textarea id="out" readonly aria-label="Postać do wysłania" style="margin-top:12px;font-size:14px;max-width:560px">${E(out())}</textarea></section>`}`:''}
 <button class="link neg" data-a="reset">${d.od?arm=='1'?'Na pewno porzucić zmiany?':'Porzuć zmiany i wróć do karty':arm=='1'?'Na pewno skasować tę postać?':'Zacznij nową postać'}</button>`}};
/* Rodzaj umiejętności (np. Język obcy) ma plusik, który dodaje konkretną odmianę jako osobną umiejętność. */
const rodzaj=k=>{const o=spec.k==k;return `<div class="sk"><span>${E(k).replace('/','/<wbr>')}</span><button class="dod" data-a="dod" data-k="${E(k)}" aria-expanded="${o}" aria-label="${E(k)}, ${o?'zamknij':'dodaj'}">${o?'×':'+'}</button></div>${o?`<div class="nowa">${jaka(k,spec,'id="ss"','id="sx"',allKeys())}<button class="main" data-a="ex">Dodaj</button></div>`:''}`};
const hob=()=>[...allKeys(),...Object.keys(CAT)].sort((a,b)=>a.localeCompare(b,'pl')).filter(k=>k.toLowerCase().includes(q.toLowerCase())).map(k=>k in CAT?rodzaj(k):skill('oi',k)).join('');
const occN=()=>d.occ,nazwa=()=>`${d.imie.trim()} ${d.nazwisko.trim()}`.trim(),uro=()=>urOk()?`${d.ur.d} ${MIES[d.ur.m-1]} ${d.ur.r}`:'',trained=()=>allKeys().filter(k=>num(d.oz[k])+num(d.oi[k])>0);
const uwaga=()=>{const u=d.ur,a=wiek();return u.r&&u.m&&u.d&&!urOk()?'Nie ma takiej daty.':a!=null&&(a<15||a>90)?'Badacz musi mieć od 15 do 90 lat.':''};
const warn=()=>{const w=[];if(!d.plec)w.push(['Wybierz płeć.','plec']);if(!d.imie.trim())w.push(['Podaj imię.','imie']);if(!d.nazwisko.trim())w.push(['Podaj nazwisko.','imie']);if(wiek()==null||uwaga())w.push([uwaga()||'Podaj wiek i datę urodzenia.','wiek']);if(!d.skadr.trim())w.push(['Podaj miejsce urodzenia.','wiek']);
 if(!O())w.push(['Wybierz zawód.','zawod']);if(!full()){w.push(['Rozdaj wszystkie wartości cech.','cechy'])}else if(O()){if(O().c.some((_,i)=>!slotKey(i)))w.push(['Wybierz wszystkie umiejętności zawodowe.','umiejetnosci']);if(left('oz'))w.push(['Umiejętności zawodowe: '+poolT('oz').toLowerCase()+(left('oz')<0?'':'.'),'umiejetnosci'])}
 if(full()&&left('oi'))w.push(['Hobby: '+poolT('oi').toLowerCase()+(left('oi')<0?'':'.'),'hobby']);for(const f in LOS)if(!d[f].w)w.push([`Wybierz: ${LOS[f][0].toLowerCase()}.`,f]);else if(f=='osoba'&&!d.osoba.p)w.push(['Wybierz, dlaczego ta osoba jest ważna.',f]);else if(!(d[f].t||'').trim())w.push([`Opisz: ${LOS[f][0].toLowerCase()}.`,f]);if(zost()<0)w.push([poolE(),'ekwipunek']);return w};
const lekT=f=>lekN(f)?[lekN(f)+(lekO(f)?' ('+lekO(f)[0].toLowerCase()+lekO(f).slice(1)+')':''),(d[f].t||'').trim()].filter(Boolean).join('\n'):'';
function out(){const c=st(),w=warn(),op=f=>f=='rzecz'&&d[f].n?W.niespodzianka:[d[f].w&&napis(f,d[f].w),powod(d[f].p),f=='rzecz'&&d[f].w&&osob()&&`Przedmiot: ${osob()}`,(d[f].t||'').trim()].filter(Boolean).join('\n');
 const b={id:d.id,name:nazwa(),player:d.player.trim(),sex:d.plec,born:uro(),bplace:d.skadr.trim(),age:wiek()||0,occ:occN(),ch:c,...der(),luck:d.luck,skills:[...allKeys().filter(k=>!(k in BRON||d.ex.includes(k)&&!occKeys().includes(k))||num(d.oz[k])+num(d.oi[k])).map(k=>[k,val(k),num(d.oz[k])+num(d.oi[k])>0?1:0]),['Majętność',0,0]],story:{przydomek:(d.przyd||'').trim(),wyglad:(d.wyglad||'').trim(),ulica:d.ulica,wiara:op('ideologia'),ktos:op('osoba'),miejsce:op('miejsce'),rzecz:op('rzecz'),fobia:lekT('fobia'),mania:lekT('mania')},items:dobytek().join('\n'),cash:kiesz(),how:w.length?'Do uzupełnienia: '+w.map(y=>y[0]).join(' '):''};
 const code=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(b))));
 return `Badacz: ${b.name}${b.story.przydomek?` „${b.story.przydomek}”`:''} (gra: ${b.player||'?'})\n${[b.occ,b.age&&`${b.age} lat`,(b.born||b.bplace)&&`ur. ${[b.born,b.bplace].filter(Boolean).join(', ')}`].filter(Boolean).join(', ')}\n${CK.map(k=>k+' '+c[k]).join(', ')}\n${trained().map(k=>k+' '+val(k)).join(', ')}\nEkwipunek: ${dobytek().join('; ')}\nPieniądze: ${zl(kiesz())}\n\nKod karty:\nBADACZ1:${code}:KONIEC`}

/* Podgląd zaczętej postaci dla Strażnika: krok i to, co gracz już wypełnił. */
function podglad(){const c=st(),op=f=>f=='rzecz'&&d[f].n?'Czeka na niespodziankę':[d[f].w&&napis(f,d[f].w),powod(d[f].p),f=='rzecz'&&d[f].w&&osob(),(d[f].t||'').trim()].filter(Boolean).join('\n'),i=Math.max(0,STEPS.findIndex(s=>s[0]==d.krok));
 return{nazwa:nazwa(),krok:i+1,z:STEPS.length,tytul:STEPS[i][1],pola:[['Płeć',d.plec],['Przydomek',(d.przyd||'').trim()],['Wiek',wiek()!=null?`${wiek()} lat`:''],['Urodzenie',[uro(),d.skadr.trim()].filter(Boolean).join(', ')],['Zawód',d.occ],['Cechy',CK.filter(k=>c[k]).map(k=>k+' '+c[k]).join(', ')],['Umiejętności',trained().map(k=>k+' '+val(k)).join(', ')],...Object.keys(LOS).map(f=>[LOS[f][0],op(f)]),['Zakupy',Object.values(d.eq).some(Boolean)?dobytek().join('; ')+`. Zostaje ${zl(kiesz())}`:''],['Fobia',lekT('fobia')],['Mania',lekT('mania')],['Wygląd',(d.wyglad||'').trim()],['Życie w drodze',(d.ulica||'').trim()]].filter(x=>x[1])}}

/* Kafelki cech: przeciąganie palcem lub myszą, a dla klawiatury i czytników dotknięcie kafelka i cechy. */
const poloz=(j,i)=>{const o=d.map.indexOf(j);if(i==null){if(o>=0)d.map[o]=null}else if(o!=i){if(o>=0)d.map[o]=d.map[i];d.map[i]=j}wzi=null;save();draw()};
let cg=null,dot=null;
const cel=(x,y)=>{const e=document.elementFromPoint(x,y);return e?.closest('[data-row]')||e?.closest('[data-pula]')};
const koniec=()=>{cg?.g?.remove();cg?.b.classList.remove('wz');document.querySelectorAll('.nad').forEach(e=>e.classList.remove('nad'));cg=null};
document.addEventListener('pointerdown',e=>{dot=e.button?null:{id:e.pointerId,t:e.target,x:e.clientX,y:e.clientY};const b=e.target.closest('[data-kaf]');if(!b||e.button||cg)return;cg={b,id:e.pointerId,j:+b.dataset.kaf,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId)});
document.addEventListener('pointermove',e=>{if(!cg||e.pointerId!=cg.id)return;if(!cg.g){if(Math.hypot(e.clientX-cg.x,e.clientY-cg.y)<7)return;cg.g=cg.b.cloneNode(true);cg.g.classList.add('duch');cg.g.removeAttribute('data-kaf');document.body.append(cg.g);cg.b.classList.add('wz')}
 cg.g.style.transform=`translate(${e.clientX}px,${e.clientY}px) translate(-50%,-70%) scale(1.15)`;if(e.clientY<50)scrollBy(0,-9);else if(e.clientY>innerHeight-90)scrollBy(0,9);
 const c=cel(e.clientX,e.clientY);document.querySelectorAll('.nad').forEach(x=>x!=c&&x.classList.remove('nad'));c?.classList.add('nad')});
document.addEventListener('pointerup',e=>{const o=dot;dot=null;if(cg&&e.pointerId!=cg.id)return;if(cg?.g){const {j}=cg,c=cel(e.clientX,e.clientY);koniec();if(c)poloz(j,'row' in c.dataset?+c.dataset.row:null);return}koniec();
 if(o?.id==e.pointerId&&Math.hypot(e.clientX-o.x,e.clientY-o.y)<10)dotkniecie(o.t)});
document.addEventListener('pointercancel',()=>{dot=null;koniec()});
/* Po przeciągnięciu Chrome na Androidzie potrafi pominąć click, dlatego dotknięcie liczy się z pointerup, a click tylko z klawiatury. */
document.addEventListener('click',e=>{if(e.detail===0)dotkniecie(e.target)});
function dotkniecie(t){const k=t.closest('[data-kaf]'),w=t.closest('[data-row]');
 if(wzi!=null&&w)return poloz(wzi,+w.dataset.row);if(k){const j=+k.dataset.kaf;wzi=wzi===j?null:j;draw();document.querySelector(`[data-kaf="${j}"]`)?.focus({preventScroll:true})}else if(wzi!=null&&t.closest('[data-pula]'))poloz(wzi,null)}
/* Wstęp otwiera stronę, dopóki gracz nie naciśnie „Zaczynam”. Potem jest pod przyciskiem u góry. */
let skad='';
/* ostatni oglądany krok, także z innego urządzenia */
const krok=()=>STEPS.some(s=>s[0]==d.krok)?d.krok:'plec';
const route=()=>{const h=location.hash.slice(1);return h=='wstep'||STEPS.some(s=>s[0]==h)?h:karta.jest()?/^karta/.test(h)?h:'karta':d.wst?krok():'wstep'};
/* Powrót gotowej postaci do Kreatora. Szkic ma wtedy pole „od”: wybory z chwili zatwierdzenia. Ponowne zatwierdzenie dolicza do karty
   tylko różnicę między „od” a nowymi wyborami, więc wszystko, co zmieniło się na karcie później, zostaje. „inne” to odłożone szkice innych postaci. */
const zTym=(o,f)=>{const s=d;d=o;try{return f()}finally{d=s}},przyj=o=>{const s=d;try{przyjmij(JSON.parse(JSON.stringify(o)));return d}finally{d=s}};
const czysty=o=>{const {od,inne,gral,ow,odt,pod,zn,...r}=o;return JSON.parse(JSON.stringify(r))},sam=({inne,...x})=>x;
const podS=()=>{const w=[d,...(d.inne||[])].find(x=>!x.od&&cos(sam(x)));return w?{pod:zTym(w,podglad)}:{}};
const przelacz=o=>{const r=[d,...(d.inne||[])].map(sam).filter(x=>x.id!=o.id&&cos(x));d=przyj(sam(o));if(r.length)d.inne=r};
/* po zatwierdzeniu albo porzuceniu zmian wraca odłożony szkic nowej postaci */
const nastepny=()=>{const l=d.inne||[],n=l.find(x=>!x.od),r=l.filter(x=>x!=n);d=n?przyj(n):{...nowy(),player:d.player,wst:1};if(r.length)d.inne=r};
const naKarcie=o=>zTym(o,()=>({...karta.zKodu(out()),cash:kiesz()}));
const POLE={ideologia:'wiara',osoba:'ktos',miejsce:'miejsce',rzecz:'rzecz',fobia:'fobia',mania:'mania'};
/* opis z karty z powrotem na wybory; czego nie ma na liście, zostaje w treści */
const zOpisu=(f,t)=>{t=(t||'').trim();if(f=='rzecz'&&t==W.niespodzianka)return{n:true};const l=t.split('\n'),o={};if(!t)return o;
 if(f in LOS){const w=W[f].find(x=>l[0]==x||l[0]==napis(f,x)||l[0].startsWith(x+': '));if(w){o.w=w;l.shift();if(f=='osoba'){const p=W.powod.find(x=>x[0]==l[0]||x[2]&&x[2]==l[0]);if(p){o.p=p[0];l.shift()}}const m=f=='rzecz'&&/^Przedmiot: (.+)$/.exec(l[0]||'');if(m){o.m=m[1];l.shift()}}}
 else{const w=W[f].find(x=>l[0]==x[0]||l[0].startsWith(x[0]+' ('));o.w=w?w[0]:WL;if(!w)o.x=l[0];l.shift()}
 o.t=l.join('\n');return o};
const zNazwy=(o,n)=>{const [i,...r]=(n||'').trim().split(/\s+/);o.imie=i||'';o.nazwisko=r.join(' ')};
/* teksty poprawione już na karcie wchodzą do Kreatora w nowym brzmieniu */
const zKarty=(o,k,b)=>zTym(o,()=>{const s=k.story||{},z=b.story||{};if(k.name!=b.name)zNazwy(d,k.name);if(k.player!=b.player)d.player=k.player||'';for(const [p,q] of [['przyd','przydomek'],['wyglad','wyglad'],['ulica','ulica']])if((s[q]||'')!=(z[q]||''))d[p]=s[q]||'';for(const f in POLE)if((s[POLE[f]]||'')!=(z[POLE[f]]||''))d[f]=zOpisu(f,s[POLE[f]]);return d});
const ILEX=/^(\d{1,4})\s*[×x]\s+(.+)$/i,liczE=l=>{const m=new Map();for(const t of l){const x=ILEX.exec(t),n=x?x[2]:t;m.set(n,(m.get(n)||0)+(x?+x[1]:1))}return m};
/* karta bez zapamiętanych wyborów: odtwarzamy je z tego, co na niej jest */
const odtworz=(id,k)=>zTym(nowy(),()=>{Object.assign(d,{id,plec:k.sex||'',player:k.player||'',skadr:k.bplace||'',luck:num(k.luck),wst:1});zNazwy(d,k.name);const s=k.story||{};d.przyd=s.przydomek||'';d.wyglad=s.wyglad||'';d.ulica=s.ulica||'';
 const u=/^(\d+) (\S+) (\d{4})$/.exec(k.born||'');if(u&&MIES.includes(u[2]))d.ur={d:+u[1],m:MIES.indexOf(u[2])+1,r:+u[3]};if(W.zawody.some(o=>o.n==k.occ))d.occ=k.occ;
 CK.forEach((c,i)=>{const j=SET.findIndex((v,j)=>v==num((k.kor?k.ch0:k.ch)?.[c])&&!d.map.includes(j));d.map[i]=j<0?null:j});
 const pk=new Map(),spc=n=>/^(Język obcy|Nauka|Sztuka\/Rzemiosło) \((.+)\)$/.exec(n);for(const x of k.skills||[]){const p=num(x.s)-base(x.n);if(p>0&&(x.n in BASE||x.n in BRON||spc(x.n)))pk.set(x.n,p)}
 if(O()){const wol=new Set([...pk.keys()].filter(n=>!O().f.includes(n)));O().c.map((c,i)=>[i,opts(c)]).sort((a,b)=>a[1].length-b[1].length).forEach(([i,l])=>{const n=[...wol].filter(n=>l.includes(n)||l.includes(spc(n)?.[1])).sort((a,b)=>pk.get(b)-pk.get(a))[0];if(!n)return;wol.delete(n);const m=l.includes(n)?null:spc(n);d.slots[i]=m?{k:m[1],t:m[2]}:{k:n,t:''}});
  for(const n of occKeys()){const p=Math.min(pk.get(n)||0,Math.max(0,left('oz')));if(p>0){d.oz[n]=p;pk.set(n,pk.get(n)-p)}}}
 for(const [n,p] of pk){if(p<=0)continue;const q=Math.min(p,Math.max(0,left('oi')));if(q>0){d.oi[n]=q;if(spc(n)&&!occKeys().includes(n))d.ex.push(n)}}
 const ma=liczE(W.popraw(k.items||'').split('\n').filter(t=>t&&t[0]!='['));const tow=[...RZ.values()].flatMap(r=>r[3]?[...ma.keys()].filter(n=>n.startsWith(r[0]+': ')):[r[0]]).map(n=>[n,liczE(W.popraw(n).split('\n'))]).sort((a,b)=>b[1].size-a[1].size);
 for(const [n,l] of tow)for(let i=0;i<99&&[...l].every(([x,q])=>(ma.get(x)||0)>=q);i++){if(cena(n)>zost())break;for(const [x,q] of l)ma.set(x,ma.get(x)-q);d.eq[n]=num(d.eq[n])+1}
 for(const f in POLE)d[f]=zOpisu(f,s[POLE[f]]);return d});
const gdy=(x,a,b)=>Math.max(a,Math.min(b,x));
/* zmiana ekwipunku o różnicę w zakupach: reszta tekstu i schowki zostają */
const ekwR=(t,b,n)=>{const l=W.popraw(t||'').split('\n').filter(Boolean),p=liczE(b.split('\n')),q=liczE(n.split('\n'));let zm=false;for(const x of new Set([...p.keys(),...q.keys()])){let r=(q.get(x)||0)-(p.get(x)||0);if(!r)continue;zm=true;for(let i=0;i<l.length&&r;i++){const m=ILEX.exec(l[i]);if((m?m[2]:l[i]).toLowerCase()!=x.toLowerCase())continue;const c=(m?+m[1]:1)+r;r=Math.min(0,c);if(c>0)l[i]=(c>1||/^(Amunicja|Loftki)/i.test(x)?c+' × ':'')+x;else l.splice(i--,1)}if(r>0){const h=l.findIndex(y=>/^\[.+\]$/.test(y));l.splice(h<0?l.length:h,0,(r>1?r+' × ':'')+x)}}return zm?l.join('\n'):null};
/* k to karta teraz, b wybory z zatwierdzenia, n nowe wybory: wynik to pola karty do zmiany i różnica w gotówce na start */
function roznica(k,b,n,gral){const z={},r=(x,y,t)=>num(y)?num(x)+num(t)-num(y):num(t);for(const p of ['name','player','sex','born','bplace','occ'])if(n[p]!=b[p])z[p]=n[p];if(n.age!=b.age)z.age=gdy(r(k.age,b.age,n.age),0,120);
 const odN='age' in z&&k.kor;if(odN||CK.some(c=>n.ch[c]!=b.ch[c])){const o=k.ch0||k.ch;z.ch={};z.ch0={};for(const c of CK){if(odN){/* inny wiek: korekta wieku od początku, rozwój zostaje */z.ch[c]=gdy(n.ch[c]+num(k.ch[c])-num(o[c]),1,99);z.ch0[c]=z.ch[c]}else{z.ch[c]=n.ch[c]==b.ch[c]?num(k.ch[c]):gdy(r(k.ch[c],b.ch[c],n.ch[c]),1,99);z.ch0[c]=n.ch[c]==b.ch[c]?num(o[c]):gdy(r(o[c],b.ch[c],n.ch[c]),1,99)}}
  const x=derC(k.ch),y=derC(z.ch);z.hpM=Math.max(1,num(k.hpM)+y.hp-x.hp);z.hp=gdy(num(k.hp)+z.hpM-num(k.hpM),Math.min(1,num(k.hp)),z.hpM);z.mpM=Math.max(0,num(k.mpM)+y.mp-x.mp);z.mp=gdy(num(k.mp)+y.mp-x.mp,0,z.mpM);z.san=gdy(num(k.san)+y.san-x.san,0,99);z.mov=odN?y.mov:Math.max(1,num(k.mov)+y.mov-x.mov);if(y.db!=x.db){z.db=y.db;z.bld=y.bld}}
 if(odN){z.kor=false;z.wiekOd=0}
 const B=new Map(b.skills.map(s=>[s.n,s])),N=new Map(n.skills.map(s=>[s.n,s])),um=[];for(const s of k.skills||[]){const x=B.get(s.n),y=N.get(s.n);N.delete(s.n);if(!x||y&&x.v==y.v&&x.s==y.s&&x.z==y.z)um.push(s);else if(y)um.push({...s,v:gdy(num(s.v)+y.v-x.v,0,99),s:gdy(num(s.s)+y.s-x.s,0,99),z:x.z==y.z?s.z:y.z});else if(num(s.v)>x.v){const c=base(s.n);um.push({...s,v:gdy(c+num(s.v)-x.v,0,99),s:c,z:false})}}
 for(const [p,s] of N)if(!B.has(p)||B.get(p).v!=s.v)um.push(s);if(JSON.stringify(um)!=JSON.stringify(k.skills||[]))z.skills=um;
 const h=Object.keys(n.story).filter(p=>n.story[p]!=b.story[p]);if(h.length)z.story={...k.story,...Object.fromEntries(h.map(p=>[p,n.story[p]]))};
 if(gral)return[z,0];const e=ekwR(k.items,b.items,n.items);if(e!=null)z.items=e;return[z,n.cash-b.cash]}
let zajete=false;
/* z karty do Kreatora: zaczęta wcześniej poprawka tej postaci czeka tam, gdzie gracz ją przerwał */
async function wKreatorze(){const x=karta.akt();if(!x||zajete)return;const w=[d,...(d.inne||[])].find(o=>o.id==x.id&&o.od);
 if(w){if(w!=d)przelacz(w)}else{let r={szkic:x.szk,wersja:0,grala:x.kasa.some(w=>!w.start)};if(karta.baza()&&!x.brak){zajete=true;try{await karta.swieze(x.id);r=await WS.kreator(x.id);if(r.blad)throw r}catch(e){return toast('Brak połączenia ze wspólną bazą. Spróbuj za chwilę.')}finally{zajete=false}}
  const k=karta.akt().k;if(karta.akt().id!=x.id)return;let o=r.szkic?przyj(r.szkic):odtworz(x.id,k);if(r.szkic)o=przyj(zKarty(o,k,naKarcie(o)));przelacz({...o,id:x.id,od:czysty({...o,id:x.id}),gral:!!r.grala,ow:r.wersja||0,...(r.szkic?{}:{odt:1})})}
 d.krok='gotowe';save();location.hash='gotowe';draw()}
/* ponowne zatwierdzenie: najpierw świeża karta z bazy, potem sama różnica */
async function ponow(){if(zajete)return;zajete=true;try{const id=d.id;let x=await karta.swieze(id);if(!x)return toast('Tej karty nie ma już na tym urządzeniu.');
  if(karta.baza()&&!x.brak){const r=await WS.kreator(id);if(r.blad)throw r;if(r.szkic&&(r.wersja||0)!=d.ow){d.od=czysty(przyj(r.szkic));d.ow=r.wersja;save()}d.gral=!!r.grala;const [z,g]=roznica(x.k,naKarcie(d.od),naKarcie(d),d.gral);const o=await WS.zatwierdz(id,czysty(d),d.ow,z,g);if(!o?.ok)throw o;karta.ustaw(id,{},0);await karta.swieze(id).catch(()=>{})}
  else{const [z,g]=roznica(x.k,naKarcie(d.od),naKarcie(d),d.gral);karta.ustaw(id,z,g,czysty(d))}
  nastepny();save();location.hash='karta';draw();toast('Karta zmieniona.')}catch(e){toast(/zła kwota/.test(e?.message)?'Na karcie nie ma już tylu pieniędzy. Oddaj coś w kroku Ekwipunek.':'Nie udało się zapisać. Zmiany czekają w Kreatorze, spróbuj za chwilę.')}finally{zajete=false}}
const wstep=()=>{const w=W.wstep;return `<div class="wstep">${w.tekst.map(t=>`<p>${E(t)}</p>`).join('')}<h2>${E(w.zacheta)}</h2><ul>${w.pytania.map(t=>`<li>${E(t)}</li>`).join('')}</ul><p>${E(w.koniec)}</p><h2>Jeśli chcesz wiedzieć więcej</h2>${w.wiecej.map(x=>`<details><summary>${E(x.tytul)}</summary>${x.tekst.map(t=>Array.isArray(t)?`<p><b>${E(t[0])}.</b> ${E(t[1])}</p>`:`<p>${E(t)}</p>`).join('')}${x.lista?`<ul>${x.lista.map(t=>`<li>${E(t)}</li>`).join('')}</ul>`:''}</details>`).join('')}</div>`};
function draw(){stale=false;const r=route(),i=STEPS.findIndex(s=>s[0]==r),y=scrollY,a=document.activeElement,f=a?.dataset?.a&&['a','k','n','i'].filter(k=>a.dataset[k]).map(k=>`[data-${k}="${CSS.escape(a.dataset[k])}"]`).join('');
 const we=karta.wejscie();document.body.classList.toggle('we',we);if(we)return;const nk=/^karta/.test(r);$('wst').hidden=nk||r=='wstep';$('dok').hidden=nk||!karta.jest();$('pas').parentNode.hidden=nk;document.body.classList.toggle('nk',nk);if(nk){const g=document.activeElement?.dataset,z=g?.kk&&`[data-kk="${CSS.escape(g.kk)}"]`+(g.k2?`[data-k2="${CSS.escape(g.k2)}"]`:'');karta.rysuj(r);scrollTo(0,y);if(z)document.querySelector(z)?.focus({preventScroll:true});return}karta.schowaj();if(r=='wstep'){$('ttl').textContent='Hobo 1921';$('krok').textContent=`${W.wstep.miejsce}, ${C.dzien} ${MIES[C.miesiac-1]} ${C.rok}`;$('pas').style.width=0;$('v').innerHTML=wstep();$('nv').innerHTML=`<button class="main" data-a="zacznij">${d.wst?'Wracam do postaci':'Zaczynam'}</button>`;return}
 if(konf){$('ttl').textContent='Którą postać kończysz?';$('krok').textContent='Hobo 1921';$('pas').style.width=0;$('v').innerHTML=dwa();$('nv').innerHTML='';return}d.krok=r;$('ttl').textContent=STEPS[i][1];$('krok').textContent=d.od?'Zmiana postaci':`Krok ${i+1} z ${STEPS.length}`;$('pas').style.width=(i+1)/STEPS.length*100+'%';
 $('v').innerHTML=V[r]();if(r=='ekwipunek')sklepOdswiez();
 $('nv').innerHTML=(i?`<button data-a="go" data-v="${STEPS[i-1][0]}">Wstecz</button>`:'')+(d.od&&i<STEPS.length-1?`<button data-a="go" data-v="gotowe">Gotowe</button>`:'')+(i<STEPS.length-1?`<button class="main" data-a="go" data-v="${STEPS[i+1][0]}">Dalej</button>`:'');
 scrollTo(0,y);if(f)document.querySelector(f)?.focus({preventScroll:true})}
const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
const karta=window.KARTA({$,E,zl,num,rnd,rzut,toast,CH,PODST:{...BASE,...BRON},rysujWszystko:()=>draw(),poWejsciu:()=>szkic()});
const A={ktora(b){const r=konf;konf=null;if(b.dataset.k=='ta')m={...m,wer:r.wersja,kopia:true};else{pisz(KEY+'-kopia',d);przyjmij(r.dane);m={...m,wer:r.wersja,zm:false};lokalnie();draw();return}save();draw()},go:b=>{d.krok=b.dataset.v;if(cos(d))save();location.hash=b.dataset.v},wstep(){skad=route();location.hash='wstep'},dok(){location.hash='karta'},graj(){if(arm!='graj'){arm='graj';return}arm='';if(d.od)return ponow();if(!karta.zacznij(out(),czysty(d)))return toast('Nie udało się założyć karty.');nastepny();save();location.hash='karta';toast(karta.baza()?'Karta gotowa. Strażnik zobaczy ją u siebie.':'Karta gotowa. Jest zapisana w tej przeglądarce.')},zacznij(){d.wst=1;save();location.hash=skad||krok()},plec(b){if(d.plec!=b.dataset.k)d.prop={...d.prop,imie:[],nazwisko:[]};d.plec=b.dataset.k},imie(b){d.imie=b.dataset.k},nazwisko(b){d.nazwisko=b.dataset.k},occ(b){if(d.occ!=b.dataset.k){d.occ=b.dataset.k;d.slots={};d.oz={}}},
  czysc(){d.map=Array(8).fill(null);wzi=null},mix(){wzi=null;d.map=SET.map((_,x)=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])},dzien:losDzien,
 los(b){los=b.dataset.k;wyn=''},rzuc(b){const f=b.dataset.k;if(d.prop[f]){const t=trzyRzuty(f);return rzut(100,t.map(i=>i.r),()=>{d.prop[f]=t;los='';save();draw()})}/* wynik bez pozycji na liście to ponowny rzut, więc losujemy od razu spośród pozycji */const r=rnd(Math.min(kosc(f),lista(f).length));rzut(kosc(f),[r],()=>wpisz(f,r))},
 wynik(b){const f=b.dataset.k,s=wyn.trim(),r=s=='00'&&kosc(f)==100?100:/^\d+$/.test(s)?+s:0;if(r<1||r>kosc(f))return toast(`Wpisz wynik od 1 do ${kosc(f)}.`);d.prop[f]?dodaj(f,r):wpisz(f,r)},
 pt(b){const {w,k,n}=b.dataset;setP(w,k,num(d[w][k])+ +n)},
 kup(b){const {k,n}=b.dataset,s=num(d.eq[k])+ +n;if(s<0||n>0&&(s>99||cena(k)>zost()))return;if(s)d.eq[k]=s;else delete d.eq[k];save();sklepOdswiez()},
 odm(b){const p=b.parentNode,t=(p.querySelector('select').value||p.querySelector('input').value).trim().replace(/\s+/g,' ');if(!t)return toast('Wpisz, jaki.');const k=b.dataset.k+': '+t;if(num(d.eq[k]))return toast('To już masz w koszyku.');A.kup({dataset:{k,n:1}});p.querySelector('input').value=''},
 niesp(){d.rzecz={...d.rzecz,n:!d.rzecz.n};pod=false},pod(){pod=!pod},rz(b){d.rzecz={...d.rzecz,m:b.dataset.k};pod=false},
 dod(b){const k=b.dataset.k;spec={k:spec.k==k?'':k,t:''}},
 ex(){const t=spec.t.trim();if(!t)return toast(wlasna(spec.k,spec)?'Wpisz, jaka to odmiana.':'Wybierz odmianę z listy.');const k=`${spec.k} (${t})`;if(!d.ex.includes(k))d.ex.push(k);spec={k:'',t:''};q='';toast(`Dodane: ${k}. Teraz rozdaj punkty.`);setTimeout(()=>document.querySelector(`[data-p=oi][data-k="${CSS.escape(k)}"]`)?.scrollIntoView({block:'center'}))},
 kreator(){wKreatorze()},nowaP(){if(d.od){const n=(d.inne||[]).find(x=>!x.od);przelacz(n||{...nowy(),player:d.player,wst:1})}location.hash='plec'},reset(){if(arm!='1'){arm='1';return}arm='';const o=d;if(d.od){nastepny();location.hash='karta';toast('Karta została bez zmian.','Cofnij',()=>{d=o;save();location.hash='gotowe';draw()});return}d={...nowy(),player:o.player,wst:1,...(o.inne?{inne:o.inne}:{})};location.hash='plec';toast('Zaczynasz od nowa.','Cofnij',()=>{d=o;save();draw()})},
 copy(){const t=$('out'),bad=()=>{t.focus();t.select();toast('Zaznaczyłem tekst. Skopiuj go z menu telefonu.')};try{navigator.clipboard.writeText(t.value).then(()=>toast('Skopiowane. Wklej w wiadomości do Strażnika.'),bad)}catch(e){bad()}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!$('dice').hidden)return;const a=b.dataset.a;if(!['reset','graj'].includes(a))arm='';A[a](b);if(['copy','go','wstep','dok','ktora','zacznij','rzuc','kup','odm','kreator'].includes(a))return;save();draw();if(a=='los')$('wyn')?.scrollIntoView({block:'nearest'})});
document.addEventListener('input',e=>{const t=e.target,s=t.dataset;
 if('t' in s){d[t.id]=t.value;if($('out'))$('out').value=out()}
 else if(s.wl)d[s.wl]={...d[s.wl],x:t.value};
 else if(s.o)d[s.o]={...d[s.o],t:t.value};
 else if(t.id=='wyn'){wyn=t.value;return}
 else if(t.id=='wiek'){const a=parseInt(t.value);if(a>=15&&a<=90){ustawWiek(a);$('ud').value=d.ur.d;$('um').value=d.ur.m;$('ur').value=d.ur.r;$('wu').textContent=''}else $('wu').textContent=t.value.length>1?'Badacz musi mieć od 15 do 90 lat.':''}
 else if(s.u){d.ur[s.u]=parseInt(t.value)||0;const rok=d.ur.r>=1000;$('wiek').value=rok?wiek()??'':'';$('wu').textContent=rok?uwaga():''}
 else if(s.p){setP(s.p,s.k,parseInt(t.value));const n=num(d[s.p][s.k]);if(t.value&&num(t.value)!=n)t.value=n||'';$('pool').textContent=poolT(s.p);t.parentNode.querySelector('b').textContent=val(s.k)}
 else if(t.id=='q'){q=t.value;$('list').innerHTML=hob();return}
 else if(t.id=='qz'){qz=t.value;$('zaw').innerHTML=zaw();return}
 else if(t.id=='sx'){spec.t=t.value;return}else return;save()});
document.addEventListener('change',e=>{const t=e.target,s=t.dataset;
 if(s.ods){const i=t.parentNode.querySelector('input');i.hidden=!!t.value;if(!t.value)i.focus();return}
 if(t.id=='ss')spec={k:spec.k,t:t.value=='*'?'':t.value,wl:t.value=='*'};
 else if(s.spw)ustawSp(s.spw,t.value=='*'?'':t.value,t.value=='*');
 else if(s.kat)kat(s.kat,t.value);
 else if(s.slot){d.slots[s.slot]={k:t.value,t:''};prune()}
 else if(s.sp)ustawSp(s.sp,t.value,true);
 else return;save();if(s.sp){stale=true;return}draw();if(t.value=='*')document.querySelector(s.spw?`[data-sp="${s.spw}"]`:'#sx')?.focus()});
document.addEventListener('focusout',()=>setTimeout(()=>{if(stale&&!typing())draw()},250));
addEventListener('hashchange',()=>{koniec();wzi=null;arm='';los='';pod=false;/* komunikat pokazany razem z przejściem zostaje */if(Date.now()-tc>300)$('toast').hidden=true;draw();scrollTo(0,0)});
const przyjmij=o=>{const n=nowy();o={...o};delete o.pod;delete o.zn;/* starszy zapis może nie mieć wszystkich losowań */d={...n,...o,prop:{...n.prop,...o.prop}};/* zmieniła się data gry: wiek zostaje, przesuwa się rok urodzenia (najstarsze zapisy są z 1.10.1925) */const z=o.czas||{rok:1925,miesiac:10,dzien:1};d.czas=C;if(urOk())ustawWiek(z.rok-d.ur.r-(poDniu(d.ur,z)?1:0));/* zawód, którego nie ma już na liście */d.prop.occ=d.prop.occ.filter(i=>lista('occ').includes(i.x));if(d.occ&&!O()){d.occ='';d.slots={};d.oz={}}for(const f in LOS)if(d[f].w&&!W[f].includes(d[f].w))d[f]={...d[f],w:''};for(const f of ['fobia','mania'])if(d[f].w&&d[f].w!=WL&&!lista(f).includes(d[f].w))d[f]={};if(d.osoba.p&&!powod(d.osoba.p))d.osoba={...d.osoba,p:''};/* te dwie umiejętności miały kiedyś odmiany: punkty przechodzą na zwykłą nazwę */const stara=/^(Pilotowanie|Sztuka przetrwania) \(.*/;for(const w of ['oz','oi']){const m={};for(const k in d[w]){const n=k.replace(stara,'$1');m[n]=num(m[n])+num(d[w][k])}d[w]=m}d.ex=d.ex.filter(k=>!stara.test(k));if(O())prune()};
const zPamieci=()=>{const o=czyt(KEY);if(o?.id)przyjmij(o);m=czyt(MK)||{zm:cos(d)}};
const teraz=()=>{if(karta.baza()&&!konf)szkic()};
const start=x=>{if(x?.d?.id){przyjmij(x.d);m=czyt(MK)||{}}else zPamieci();karta.start(x?.karty);draw();if(WS){teraz();setInterval(()=>{if(m.zm&&!document.hidden)teraz()},15000);addEventListener('online',teraz);document.addEventListener('visibilitychange',teraz);addEventListener('storage',e=>{if(e.key==KEY)wTrakcie?obca=true:zPamieci();else if(e.key==MK&&!wTrakcie)zPamieci();else return;if(!wTrakcie)odrys()})}};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({d,karty:karta.migawka()}));hot?.ready?hot.ready(start):start(hot?.data);
}
