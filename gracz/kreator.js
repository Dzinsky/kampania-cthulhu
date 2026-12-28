{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const CH={S:'Siła',KON:'Kondycja',BC:'Budowa Ciała',ZR:'Zręczność',WYG:'Wygląd',INT:'Inteligencja',MOC:'Moc',WYK:'Wykształcenie'},CK=Object.keys(CH);
const SET=[80,70,60,60,50,50,50,40];
/* Wartości bazowe umiejętności */
const BASE={'Antropologia':1,'Archeologia':1,'Broń palna (karabin/strzelba)':25,'Broń palna (krótka)':20,'Charakteryzacja':5,'Elektryka':10,'Gadanina':5,'Historia':5,'Jeździectwo':5,'Język ojczysty':0,'Korzystanie z bibliotek':20,'Księgowość':5,'Majętność':0,'Mechanika':10,'Medycyna':1,'Nasłuchiwanie':20,'Nawigacja':10,'Obsługa ciężkiego sprzętu':1,'Okultyzm':5,'Perswazja':10,'Pierwsza pomoc':30,'Pilotowanie':1,'Pływanie':20,'Prawo':5,'Prowadzenie samochodu':20,'Psychoanaliza':1,'Psychologia':10,'Rzucanie':20,'Skakanie':20,'Spostrzegawczość':25,'Ślusarstwo':1,'Tropienie':10,'Ukrywanie':20,'Unik':0,'Urok osobisty':15,'Walka wręcz (bijatyka)':25,'Wiedza o naturze':10,'Wspinaczka':20,'Wycena':5,'Zastraszanie':15,'Zręczne palce':10};
const CAT={'Język obcy':1,'Nauka':1,'Sztuka/Rzemiosło':5,'Sztuka przetrwania':10},SP={'Język obcy':'np. niemiecki','Nauka':'np. chemia','Sztuka/Rzemiosło':'np. śpiew','Sztuka przetrwania':'np. miasto'};
const T=['Gadanina','Perswazja','Urok osobisty','Zastraszanie'],BP=['Broń palna (krótka)','Broń palna (karabin/strzelba)'],any='*',
 sz=x=>`Sztuka/Rzemiosło (${x})`,na=x=>`Nauka (${x})`,Z='Język obcy',P='Psychologia',SPO='Spostrzegawczość',HI='Historia',BI='Korzystanie z bibliotek',WW='Walka wręcz (bijatyka)';
/* n: nazwa, m: zakres Majętności, a: cechy do wyboru przy wzorze WYK×2 + cecha×2 (brak = WYK×4), f: stałe, c: do wyboru */
const OCC=[
{n:'Włóczęga',m:[0,5],a:['WYG','ZR','S'],f:['Wspinaczka','Skakanie','Nasłuchiwanie','Nawigacja','Ukrywanie'],c:[T,any,any]},
{n:'Antykwariusz',m:[30,70],f:['Wycena',HI,BI,SPO],c:[['Sztuka/Rzemiosło'],[Z],T,any]},
{n:'Dyletant',m:[50,99],a:['WYG'],f:['Jeździectwo'],c:[['Sztuka/Rzemiosło'],BP,[Z],T,any,any,any]},
{n:'Duchowny',m:[9,60],f:['Księgowość',HI,BI,'Nasłuchiwanie',P],c:[[Z],T,any]},
{n:'Dziennikarz',m:[9,30],f:[sz('fotografia'),HI,BI,'Język ojczysty',P],c:[T,any,any]},
{n:'Farmer',m:[9,30],a:['ZR','S'],f:[sz('uprawa roli'),'Prowadzenie samochodu','Mechanika','Wiedza o naturze','Obsługa ciężkiego sprzętu','Tropienie'],c:[T,any]},
{n:'Inżynier',m:[30,60],f:[sz('rysunek techniczny'),BI,'Mechanika','Obsługa ciężkiego sprzętu',na('inżynieria'),na('fizyka')],c:[any,any]},
{n:'Lekarz',m:[30,80],f:['Pierwsza pomoc','Język obcy (łacina)','Medycyna',P,na('biologia'),na('farmacja')],c:[any,any]},
{n:'Muzyk',m:[9,30],a:['ZR','MOC'],f:['Nasłuchiwanie',P],c:[['Sztuka/Rzemiosło'],T,any,any,any,any]},
{n:'Pisarz',m:[9,30],f:[sz('literatura'),HI,BI,'Język ojczysty',P],c:[['Wiedza o naturze','Okultyzm'],[Z],any]},
{n:'Prawnik',m:[30,80],f:['Księgowość','Prawo',BI,P],c:[T,T,any,any]},
{n:'Prywatny detektyw',m:[9,30],a:['ZR','S'],f:[sz('fotografia'),'Charakteryzacja','Prawo',BI,P,SPO],c:[T,any]},
{n:'Przestępca',m:[5,65],a:['ZR','S'],f:[P,SPO,'Ukrywanie'],c:[T,...Array(4).fill(['Wycena','Charakteryzacja',WW,...BP,'Ślusarstwo','Mechanika','Zręczne palce'])]},
{n:'Śledczy policyjny',m:[20,50],a:['ZR','S'],f:['Prawo','Nasłuchiwanie',P,SPO],c:[[sz('aktorstwo'),'Charakteryzacja'],BP,T,any]},
{n:'Wykładowca',m:[20,70],f:[BI,'Język ojczysty',P],c:[[Z],any,any,any,any]},
{n:'Żołnierz',m:[9,30],a:['ZR','S'],f:['Unik',WW,'Ukrywanie'],c:[['Wspinaczka','Pływanie'],BP,['Sztuka przetrwania'],...Array(2).fill(['Pierwsza pomoc','Mechanika',Z])]},
{n:'Własny zawód',own:1,m:[0,99],a:['WYK','ZR','S','WYG','MOC'],f:[],c:Array(8).fill(any)}];
const ST=[['ulica','Jak trafił na ulicę','Kim był wcześniej i co się stało?',3000],['wyglad','Wygląd','Co widać na pierwszy rzut oka?',800],['wiara','W co wierzy','Zasada, wiara albo przekonanie',800],['ktos','Ważna osoba','Kto i dlaczego?',800],['miejsce','Ważne miejsce','Gdzie wraca, choćby myślami?',800],['rzecz','Najcenniejsza rzecz','Czego nie odda za nic?',800],['cecha','Cecha charakteru','Jaki jest dla innych?',800],['dobytek','Co ma przy sobie','Drobiazgi, ubranie, narzędzia',800]];
const STEPS=[['osoba','Osoba'],['cechy','Cechy'],['zawod','Zawód'],['zainteresowania','Zainteresowania'],['ulica','Historia'],['gotowe','Gotowe']];
const nowy=()=>({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:'',player:'',age:30,mode:'rzut',st:{},luck:null,rolls:0,ded:{},edu:[],occ:'Włóczęga',own:'',fa:'',slots:{},oz:{},oi:{},ex:[],story:{}});
let d=nowy(),q='',stale=false,arm='',tt,spec={k:'Język obcy',t:''};
const KEY='badacz-v1';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(d));$('note').textContent=''}catch(e){$('note').textContent='Ta przeglądarka nie zapamięta postaci. Dokończ ją bez zamykania strony.'}};
const num=n=>Number.isFinite(+n)?+n:0,rnd=n=>1+Math.floor(Math.random()*n),r3=()=>(rnd(6)+rnd(6)+rnd(6))*5,r2=()=>(rnd(6)+rnd(6)+6)*5;
/* t: testy WYK, r: punkty do odjęcia, k: od czego, w: spadek Wyglądu, u: spadek Ruchu */
const band=a=>a<20?{t:0,r:5,k:['S','BC'],w:0,u:0,wyk:5}:a<40?{t:1,r:0,k:[],w:0,u:0}:a<50?{t:2,r:5,w:5,u:1}:a<60?{t:3,r:10,w:10,u:2}:a<70?{t:4,r:20,w:15,u:3}:a<80?{t:4,r:40,w:20,u:4}:{t:4,r:80,w:25,u:5};
const ageOk=()=>d.age>=15&&d.age<=89;
const B=()=>{const b=band(num(d.age));return{k:['S','KON','ZR'],...b}};
const full=()=>CK.every(k=>num(d.st[k])>0);
const fin=()=>{const b=B(),c={};CK.forEach(k=>c[k]=Math.max(0,num(d.st[k])-num(d.ded[k])));c.WYG=Math.max(0,c.WYG-b.w);c.WYK=Math.max(0,c.WYK-(b.wyk||0));for(const e of d.edu)c.WYK=Math.min(99,c.WYK+e.g);return c};
const der=()=>{const c=fin(),s=c.S+c.BC,t=s<65?['−2',-2]:s<85?['−1',-1]:s<125?['0',0]:s<165?['+1K4',1]:s<205?['+1K6',2]:s<285?['+2K6',3]:['+3K6',4];
 const m=(c.S<c.BC&&c.ZR<c.BC?7:c.S>c.BC&&c.ZR>c.BC?9:8)-B().u;return{hp:Math.floor((c.KON+c.BC)/10),mp:Math.floor(c.MOC/5),san:c.MOC,mov:m,db:t[0],bld:t[1]}};
const O=()=>OCC.find(o=>o.n==d.occ)||OCC[0];
const opts=c=>c==any?[...Object.keys(BASE),...Object.keys(CAT)].filter(k=>k!='Majętność').sort((a,b)=>a.localeCompare(b,'pl')):c;
const slotKey=i=>{const c=opts(O().c[i]),s=d.slots[i]||{},k=c.includes(s.k)?s.k:c.length==1?c[0]:'';return !k?'':k in CAT?`${k} (${(s.t||'').trim()||'do ustalenia'})`:k};
const occKeys=()=>[...new Set([...O().f,...O().c.map((_,i)=>slotKey(i)).filter(Boolean),'Majętność'])];
const base=k=>k=='Unik'?Math.floor(fin().ZR/2):k=='Język ojczysty'?fin().WYK:k in BASE?BASE[k]:CAT[k.split(' (')[0]]||1;
const fa=()=>O().a?.includes(d.fa)?d.fa:O().a?.[0];
const pool=w=>w=='oz'?(O().a?fin().WYK*2+fin()[fa()]*2:fin().WYK*4):fin().INT*2;
const used=w=>Object.values(d[w]).reduce((a,b)=>a+num(b),0),left=w=>pool(w)-used(w);
const val=k=>base(k)+num(d.oz[k])+num(d.oi[k]);
const allKeys=()=>[...new Set([...Object.keys(BASE),...occKeys(),...d.ex,...Object.keys(d.oi)])].sort((a,b)=>a.localeCompare(b,'pl'));
const prune=()=>{const k=occKeys();for(const x in d.oz)if(!k.includes(x))delete d.oz[x]};
const setP=(w,k,n)=>{n=Math.max(0,Math.min(Math.round(num(n)),num(d[w][k])+Math.max(0,left(w)),99-base(k)-num(d[w=='oz'?'oi':'oz'][k])));if(n>0)d[w][k]=n;else delete d[w][k]};

const rollAll=()=>{CK.forEach(k=>d.st[k]=['BC','INT','WYK'].includes(k)?r2():r3());d.ded={};d.edu=[];d.rolls++;luck()};
const luck=()=>{d.luck=num(d.age)<20?Math.max(r3(),r3()):r3()};
const eduRoll=()=>{d.edu=[];for(let i=0;i<B().t;i++){const c=fin().WYK,r=rnd(100);d.edu.push({r,g:r>c?Math.min(rnd(10),99-c):0})}};
const spread=(w,ks,n)=>{for(let i=0;left(w)>0&&i<400;i++){const k=ks[rnd(ks.length)-1];if(val(k)<75)setP(w,k,num(d[w][k])+Math.min(5,left(w)))}};
const auto=()=>{rollAll();d.mode='rzut';const b=B();let r=b.r;while(r>0){const k=b.k.filter(k=>num(d.st[k])-num(d.ded[k])>5);if(!k.length)break;const x=k[rnd(k.length)-1];d.ded[x]=num(d.ded[x])+5;r-=5}eduRoll();
 d.oz={};d.oi={};O().c.forEach((c,i)=>{const h=occKeys();if(slotKey(i)&&!slotKey(i).includes('do ustalenia'))return;const o=opts(c).filter(k=>!h.includes(k)&&(c!=any||!(k in CAT)));const k=(d.slots[i]||{}).k||(o.length?o[rnd(o.length)-1]:opts(c)[0]);d.slots[i]={k,t:k in CAT?(d.slots[i]?.t||{'Język obcy':'niemiecki','Nauka':'chemia','Sztuka/Rzemiosło':'śpiew','Sztuka przetrwania':'miasto'}[k]):''}});
 if(O().m[0])setP('oz','Majętność',O().m[0]);spread('oz',occKeys().filter(k=>k!='Majętność'),0);
 const i=allKeys().filter(k=>k!='Majętność').sort(()=>Math.random()-.5).slice(0,6);spread('oi',i,0)};
function toast(t,label,fn){clearTimeout(tt);const o=$('toast');o.hidden=false;o.textContent='';const s=document.createElement('span');s.textContent=t;o.append(s);if(fn){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{o.hidden=true;fn()};o.append(b)}tt=setTimeout(()=>o.hidden=true,fn?9000:4000)}
const undo=(t,fn)=>{const o=structuredClone(d);fn();toast(t,'Cofnij',()=>{d=o;save();draw()})};

const opt=(l,s)=>l.map(x=>`<option ${x==s?'selected':''}>${E(x)}</option>`).join('');
const skill=(w,k)=>{const i=E(k);return `<div class="sk"><span>${i}</span><b data-val="${i}">${val(k)}</b><button data-a="pt" data-w="${w}" data-k="${i}" data-n="-5" aria-label="${i}, minus 5">−</button><input data-p="${w}" data-k="${i}" inputmode="numeric" value="${num(d[w][k])||''}" placeholder="0" aria-label="${i}, dodane punkty"><button data-a="pt" data-w="${w}" data-k="${i}" data-n="5" aria-label="${i}, plus 5">+</button></div>`};
const poolT=w=>{const l=left(w);return l<0?`Rozdano o ${-l} za dużo. Odejmij punkty.`:`Zostało ${l} z ${pool(w)} punktów`};
const need='<p class="lead">Najpierw potrzebne są cechy, bo od nich zależy liczba punktów.</p><button class="main" data-a="go" data-v="cechy">Przejdź do cech</button>';
const V={
osoba:()=>`<p class="lead">Stwórz badacza, który żyje na ulicy. Zajmie to kilka minut, a strona zapamięta postać w tej przeglądarce. Na końcu wyślesz ją Strażnikowi.</p><div class="f"><label>Imię badacza<input id="name" data-t maxlength="80" value="${E(d.name)}" autocomplete="off"></label><label>Kto nim gra<input id="player" data-t maxlength="80" value="${E(d.player)}" autocomplete="off"></label><label>Wiek (15 do 89 lat)<input id="age" inputmode="numeric" value="${E(d.age)}"></label>
 <label>Zawód, zanim trafił na ulicę<select id="occ">${opt(OCC.map(o=>o.n),d.occ)}</select></label>${O().own?`<label>Nazwa zawodu<input id="own" data-t maxlength="80" value="${E(d.own)}"></label>`:''}</div>
 <section style="margin-top:26px"><h2>Szybka postać</h2><p class="lead">Wchodzisz do gry w ostatniej chwili? Kreator rzuci cechy i sam rozda punkty. Wszystko potem zmienisz.</p><button data-a="auto">Wylosuj resztę za mnie</button></section>`,
cechy(){const b=B(),m=d.mode,s=CK.reduce((a,k)=>a+num(d.st[k]),0),dd=b.k.reduce((a,k)=>a+num(d.ded[k]),0);
 return `<div class="f"><label>Skąd wziąć cechy<select id="mode"><option value="rzut" ${m=='rzut'?'selected':''}>Rzuty kośćmi</option><option value="zestaw" ${m=='zestaw'?'selected':''}>Gotowy zestaw liczb do rozdania</option><option value="punkty" ${m=='punkty'?'selected':''}>460 punktów do rozdania</option><option value="wlasne" ${m=='wlasne'?'selected':''}>Wpiszę rzuty zrobione przy stole</option></select></label></div>
 ${m=='rzut'?`<div class="row" style="justify-content:flex-start;margin-top:14px"><button class="main" data-a="roll">${d.rolls?'Rzuć wszystko jeszcze raz':'Rzuć kośćmi'}</button><span class="soft">${d.rolls?`Losowano: ${d.rolls}. `:''}Strażnik zobaczy liczbę losowań.</span></div>`:m=='punkty'?`<p id="sum" style="margin-top:12px">Rozdane: <b>${s}</b> z 460. Każda cecha od 15 do 90.</p>`:''}
 <div class="ch">${CK.map((k,i)=>`<label>${CH[k]} (${k})${m=='zestaw'?`<select data-set="${k}">${SET.map((v,j)=>`<option value="${j}" ${(d.map||[])[i]==j?'selected':''}>${v}</option>`).join('')}</select>`:`<input data-c="${k}" inputmode="numeric" ${m=='rzut'?'readonly':''} value="${num(d.st[k])||''}" placeholder="–">`}<small>${full()&&fin()[k]!=num(d.st[k])?'z wiekiem: '+fin()[k]:''}</small></label>`).join('')}
 <label>Szczęście<input id="luck" inputmode="numeric" ${m=='wlasne'?'':'readonly'} value="${d.luck??''}" placeholder="–"><small></small></label></div>
 ${m!='wlasne'&&m!='rzut'?`<button data-a="luck">${d.luck==null?'Rzuć na Szczęście':'Rzuć Szczęście ponownie'}</button>`:''}
 ${full()?`<section style="margin-top:22px"><h2>Wiek: ${E(d.age)}</h2>${b.r?`<p>Odejmij łącznie <b>${b.r}</b> punktów. ${dd==b.r?'Gotowe.':`Zostało ${b.r-dd}.`}</p>${b.k.map(k=>`<div class="step"><span>${CH[k]}</span><button data-a="ded" data-k="${k}" data-n="-5" aria-label="${CH[k]}, odejmij mniej">−</button><b style="text-align:center">${num(d.ded[k])?'−'+d.ded[k]:0}</b><button data-a="ded" data-k="${k}" data-n="5" aria-label="${CH[k]}, odejmij więcej">+</button></div>`).join('')}`:''}
 ${b.w||b.wyk?`<p class="lead">Już uwzględnione: ${[b.w&&`Wygląd −${b.w}`,b.u&&`Ruch −${b.u}`,b.wyk&&`Wykształcenie −${b.wyk}, a z dwóch rzutów na Szczęście liczy się lepszy`].filter(Boolean).join(', ')}.</p>`:''}
 ${b.t?(d.edu.length?`<p>Testy Wykształcenia: ${d.edu.map(e=>`rzut ${e.r}, ${e.g?'+'+e.g:'bez zmian'}`).join('; ')}.</p>`:`<button class="main" data-a="edu">Rzuć ${b.t==1?'test':'testy ('+b.t+')'} Wykształcenia</button>`):''}</section>${sumH()}`:''}`},
zawod(){if(!full())return need;const o=O();return `<p class="lead">${E(o.own?d.own||'Własny zawód':o.n)}. ${o.own?'Osiem umiejętności ustal ze Strażnikiem.':`W podręczniku Majętność tego zawodu to ${o.m[0]}–${o.m[1]}, ale o jej znaczeniu na ulicy decyduje Strażnik.`}</p>
 ${o.a?.length>1?`<label class="f">Punkty liczone z Wykształcenia ×2 oraz<select id="fa">${o.a.map(k=>`<option value="${k}" ${k==fa()?'selected':''}>${CH[k]} ×2</option>`).join('')}</select></label>`:''}
 ${o.c.length?`<section style="margin-top:18px"><h2>Do wyboru</h2><div class="cols">${o.c.map((c,i)=>{const s=d.slots[i]||{},k=opts(c),e=slotKey(i),ct=(k.length==1?k[0]:s.k);return `<div class="slot"><select data-slot="${i}" aria-label="Umiejętność do wyboru ${i+1}">${k.length>1?'<option value="">Wybierz umiejętność</option>':''}${opt(k,e?ct:'')}</select>${ct in CAT?`<input data-sp="${i}" maxlength="40" value="${E(s.t)}" placeholder="${SP[ct]}" aria-label="${ct}, jaka?">`:''}</div>`}).join('')}</div></section>`:''}
 <div class="pool" id="pool">${poolT('oz')}</div>${occKeys().map(k=>skill('oz',k)).join('')}`},
zainteresowania(){if(!full())return need;const l=allKeys().filter(k=>k.toLowerCase().includes(q.toLowerCase()));return `<p class="lead">To, czego badacz nauczył się poza pracą. Punkty dodasz do dowolnej umiejętności.</p><div class="pool" id="pool">${poolT('oi')}</div>
 <input id="q" value="${E(q)}" placeholder="Szukaj umiejętności" aria-label="Szukaj umiejętności"><div id="list">${l.map(k=>skill('oi',k)).join('')}</div>
 <section style="margin-top:22px"><h2>Dodaj własną odmianę</h2><div class="f"><select id="sk" aria-label="Rodzaj">${opt(Object.keys(CAT),spec.k)}</select><input id="sx" maxlength="40" value="${E(spec.t)}" placeholder="${SP[spec.k]}" aria-label="Jaka?"><button data-a="ex">Dodaj do listy</button></div></section>`},
ulica:()=>`<p class="lead">Najważniejsze jest pierwsze pytanie. Resztę możesz zostawić na później.</p><div class="f">${ST.map(([k,t,p,m])=>`<label>${t}<textarea data-s="${k}" id="s-${k}" maxlength="${m}" placeholder="${p}" style="min-height:${k=='ulica'?170:80}px">${E(d.story[k])}</textarea></label>`).join('')}</div>`,
gotowe(){const w=warn(),ok=full()&&d.name.trim();return `<h2>${E(d.name||'Badacz bez imienia')}</h2><p>${E(occN())}, ${E(d.age)} lat. Gra: ${E(d.player||'?')}</p>
 ${w.length?`<div class="card" style="margin:14px 0"><b>Do sprawdzenia</b><ul>${w.map(([t,s])=>`<li><span>${E(t)}</span><button class="link" data-a="go" data-v="${s}">Popraw</button></li>`).join('')}</ul></div>`:''}
 ${full()?`<div class="sum">${CK.map(k=>`<div>${k}<b>${fin()[k]}</b><small>${Math.floor(fin()[k]/2)} / ${Math.floor(fin()[k]/5)}</small></div>`).join('')}</div>${sumH()}<p>${trained().map(k=>`${E(k)} <b>${val(k)}</b>`).join(', ')}</p>`:''}
 ${ok?`<section style="margin-top:22px"><h2>Wyślij Strażnikowi</h2><p class="lead">Skopiuj całość i wklej w wiadomości do Strażnika. Kod na końcu pozwoli mu wczytać kartę.</p><button class="main" data-a="copy" style="width:100%;max-width:560px">Kopiuj postać</button><textarea id="out" readonly aria-label="Postać do wysłania" style="margin-top:12px;font-size:14px;max-width:560px">${E(out())}</textarea></section>`:''}
 <button class="link neg" data-a="reset">${arm?'Na pewno skasować tę postać?':'Zacznij nową postać'}</button>`}};
const sumH=()=>{const x=der();return `<div class="sum der">${[['Wytrzymałość',x.hp],['Poczytalność',x.san],['Punkty Magii',x.mp],['Ruch',x.mov],['Mod. obrażeń',x.db],['Krzepa',x.bld],['Szczęście',d.luck??'–']].map(([t,v])=>`<div>${t}<b>${v}</b></div>`).join('')}</div>`};
const occN=()=>O().own?d.own||'Własny zawód':d.occ,trained=()=>allKeys().filter(k=>num(d.oz[k])+num(d.oi[k])>0);
const warn=()=>{const w=[],b=B();if(!d.name.trim())w.push(['Brakuje imienia.','osoba']);if(!ageOk())w.push(['Wiek musi być od 15 do 89 lat.','osoba']);if(!full()){w.push(['Brakuje cech.','cechy']);return w}
 const s=CK.reduce((a,k)=>a+num(d.st[k]),0);if(d.mode=='punkty'&&(s!=460||CK.some(k=>d.st[k]<15||d.st[k]>90)))w.push([`Suma cech to ${s}, a powinna być 460, każda od 15 do 90.`,'cechy']);
 if(d.luck==null)w.push(['Brakuje rzutu na Szczęście.','cechy']);if(b.k.reduce((a,k)=>a+num(d.ded[k]),0)!=b.r)w.push(['Odejmij punkty za wiek.','cechy']);if(d.edu.length!=b.t)w.push(['Brakuje testu Wykształcenia.','cechy']);
 if(O().c.some((_,i)=>!slotKey(i)))w.push(['Wybierz wszystkie umiejętności zawodowe.','zawod']);if(left('oz'))w.push(['Punkty zawodowe: '+poolT('oz').toLowerCase()+(left('oz')<0?'':'.'),'zawod']);if(left('oi'))w.push(['Zainteresowania: '+poolT('oi').toLowerCase()+(left('oi')<0?'':'.'),'zainteresowania']);if(!(d.story.ulica||'').trim())w.push(['Napisz, jak badacz trafił na ulicę.','ulica']);return w};
function out(){const x=der(),c=fin(),w=warn();const how={rzut:`rzuty w kreatorze, losowano: ${d.rolls}`,zestaw:'gotowy zestaw',punkty:'460 punktów',wlasne:'wpisane ręcznie'}[d.mode];
 const b={id:d.id,name:d.name.trim(),player:d.player.trim(),age:num(d.age),occ:occN(),ch:c,...x,luck:num(d.luck),skills:allKeys().map(k=>[k,val(k),num(d.oz[k])+num(d.oi[k])>0?1:0]),story:d.story,how:`Cechy: ${how}.`+(w.length?' Do sprawdzenia: '+w.map(y=>y[0]).join(' '):'')};
 const code=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(b))));
 return `Badacz: ${b.name} (gra: ${b.player||'?'})\n${b.occ}, ${b.age} lat\n${CK.map(k=>k+' '+c[k]).join(', ')}\n${trained().map(k=>k+' '+val(k)).join(', ')}\n\nKod karty:\nBADACZ1:${code}:KONIEC`}
const route=()=>STEPS.some(s=>s[0]==location.hash.slice(1))?location.hash.slice(1):'osoba';
function draw(){stale=false;const r=route(),i=STEPS.findIndex(s=>s[0]==r),y=scrollY,a=document.activeElement,f=a?.dataset?.a&&`[data-a="${a.dataset.a}"]`+(a.dataset.k?`[data-k="${CSS.escape(a.dataset.k)}"]`:'')+(a.dataset.n?`[data-n="${a.dataset.n}"]`:'');
 const sl=document.querySelector('.steps')?.scrollLeft||0;
 $('v').innerHTML=`<div class="steps">${STEPS.map(s=>`<a href="#${s[0]}" ${s[0]==r?'aria-current="step"':''}>${s[1]}</a>`).join('')}</div>`+V[r]();
 $('nv').innerHTML=(i?`<button data-a="go" data-v="${STEPS[i-1][0]}">Wstecz</button>`:'')+(i<5?`<button class="main" data-a="go" data-v="${STEPS[i+1][0]}">Dalej: ${STEPS[i+1][1]}</button>`:'');
 const st=document.querySelector('.steps'),cu=st.querySelector('[aria-current]');st.scrollLeft=sl;if(cu.offsetLeft<sl||cu.offsetLeft+cu.offsetWidth>sl+st.clientWidth)st.scrollLeft=cu.offsetLeft-st.offsetLeft-20;
 scrollTo(0,y);if(f)document.querySelector(f)?.focus({preventScroll:true})}
const typing=()=>/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
const ageReset=()=>{d.ded={};d.edu=[]};
const setMap=()=>{d.map=d.map||[2,3,4,5,6,1,0,7];CK.forEach((k,i)=>d.st[k]=SET[d.map[i]])};
const A={go:b=>{location.hash=b.dataset.v},roll(){d.rolls?undo('Nowe rzuty.',()=>{const n=d.rolls;rollAll();d.rolls=n+1}):rollAll()},luck,edu:eduRoll,
 ded(b){const k=b.dataset.k,n=+b.dataset.n,s=B().k.reduce((a,x)=>a+num(d.ded[x]),0);if(n>0&&(s>=B().r||num(d.st[k])-num(d.ded[k])<=5))return;d.ded[k]=Math.max(0,num(d.ded[k])+n)},
 pt(b){const {w,k,n}=b.dataset;setP(w,k,num(d[w][k])+ +n)},
 ex(){const t=spec.t.trim();if(!t)return toast('Wpisz, jaka to odmiana.');const k=`${spec.k} (${t})`;if(!d.ex.includes(k))d.ex.push(k);spec.t='';q=k;toast('Dodane. Teraz rozdaj punkty.');scrollTo(0,0)},
 auto(){if(!ageOk())return toast('Podaj wiek od 15 do 89 lat.');undo('Postać wylosowana.',auto);location.hash='gotowe'},
 reset(){if(!arm){arm='1';return}arm='';undo('Zaczynasz od nowa.',()=>{const p=d.player;d=nowy();d.player=p});location.hash='osoba'},
 copy(){const t=$('out'),bad=()=>{t.focus();t.select();toast('Zaznaczyłem tekst. Skopiuj go z menu telefonu.')};try{navigator.clipboard.writeText(t.value).then(()=>toast('Skopiowane. Wklej w wiadomości do Strażnika.'),bad)}catch(e){bad()}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a!='reset')arm='';A[a](b);if(a=='copy'||a=='go')return;save();draw()});
document.addEventListener('input',e=>{const t=e.target,s=t.dataset;
 if('t' in s)d[t.id]=t.value;else if(s.s)d.story[s.s]=t.value;
 else if(t.id=='age'){const o=JSON.stringify(band(num(d.age)));d.age=parseInt(t.value)||'';if(JSON.stringify(band(num(d.age)))!=o)ageReset()}
 else if(t.id=='luck')d.luck=t.value?Math.min(99,num(parseInt(t.value))):null;
 else if(s.c){d.st[s.c]=Math.min(99,num(parseInt(t.value)));ageReset();stale=true;if($('sum'))$('sum').querySelector('b').textContent=CK.reduce((a,k)=>a+num(d.st[k]),0)}
 else if(s.p){setP(s.p,s.k,parseInt(t.value));const n=num(d[s.p][s.k]);if(t.value&&num(t.value)!=n)t.value=n||'';$('pool').textContent=poolT(s.p);t.parentNode.querySelector('b').textContent=val(s.k)}
 else if(t.id=='q'){q=t.value;$('list').innerHTML=allKeys().filter(k=>k.toLowerCase().includes(q.toLowerCase())).map(k=>skill('oi',k)).join('')}
 else if(t.id=='sx')spec.t=t.value;else return;save()});
document.addEventListener('change',e=>{const t=e.target,s=t.dataset;
 if(t.id=='occ'){d.occ=t.value;d.slots={};d.oz={}}
 else if(t.id=='mode'){d.mode=t.value;ageReset();if(d.mode=='zestaw')setMap();else if(d.mode!='wlasne')d.st={}}
 else if(t.id=='fa')d.fa=t.value;else if(t.id=='sk')spec.k=t.value;
 else if(s.set){const i=CK.indexOf(s.set),j=+t.value,o=d.map.indexOf(j);[d.map[i],d.map[o]]=[d.map[o],d.map[i]];setMap();ageReset()}
 else if(s.slot){d.slots[s.slot]={k:t.value,t:''};prune()}
 else if(s.sp){const a=slotKey(s.sp);d.slots[s.sp]={k:d.slots[s.sp]?.k||opts(O().c[s.sp])[0],t:t.value.trim()};const b=slotKey(s.sp);if(a!=b&&d.oz[a]){d.oz[b]=num(d.oz[b])+d.oz[a];delete d.oz[a]}prune()}
 else return;save();s.sp?stale=true:draw()});
document.addEventListener('focusout',()=>setTimeout(()=>{if(stale&&!typing())draw()},250));
addEventListener('hashchange',()=>{arm='';draw();scrollTo(0,0)});
const start=x=>{let o=x?.d;try{o=o||JSON.parse(localStorage.getItem(KEY))}catch(e){}if(o?.id)d={...nowy(),...o};draw()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({d}));hot?.ready?hot.ready(start):start(hot?.data);
}
