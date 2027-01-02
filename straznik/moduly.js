/* Moduły Notesu Strażnika: baza (bohaterowie, NPC, potwory, ceny), nowa sesja z rozliczeniem gotówki, walka i sklep.
   index.html podaje swoje funkcje w `api`, a dostaje widoki, akcje przycisków (data-a) i formularze (data-f).
   Zbiory leżą w tabeli kampania.zbiory, której gracze nie widzą. W tym pliku nie ma treści kampanii. */
window.MODULY = {
  zbiory: ['npc', 'potwory', 'ceny', 'walki', 'bohaterowie', 'zakupy', 'kalendarz', 'mapa', 'watki', 'zalegle', 'ulubione', 'slownik', 'gotowka', 'przeszukanie', 'schowki', 'zgloszenia', 'pary', 'odkryte', 'lupy'],
  start(api) {
    const { S, all, num, zl, E, save, edit, add, drop, toast, draw, open, here, pelne, zwany, calosc, rany, progW, przelicz, maR, ranyG, pytaU, zPW, msc, zloz, szt, doloz, ileT, duza, reka, val, pole, day, me, route, uid, zwin } = api;
    const D = new Proxy({}, { get: (_, k) => api.D()[k], set: (_, k, v) => { api.D()[k] = v; return true; } });
    /* Wybory, które mają przetrwać przejście między widokami, ale nie muszą trafić do bazy. */
    const W = { sklad: null, kto: '', dzial: '', at: null, pw: '', san: '', otw: '', mies: '', dzien: '' };
    const idz = h => { location.hash = h; };
    const ustaw = (k, id, ch, wolno) => S[k].has(id) ? edit(k, id, ch, wolno) : save(k, id, ch, wolno);
    /* Kopie zrobione na scenariusz (pole przyg) mają własne karty, ale na listach bazy ich nie ma. */
    const poNazwie = k => all(k).filter(o => !o.przyg).sort((a, z) => String(a.n || '').localeCompare(z.n || '', 'pl'));
    /* imię gracza pod imieniem bohatera, tam gdzie widać, kto kogo zna */
    const zGr = (b, n = zwany(b)) => `<span>${E(n)}${(b.player || '').trim() ? `<small style="display:block;font-weight:500">${E(b.player)}</small>` : ''}</span>`;
    const badacze = () => all('badacze').sort((a, z) => String(a.name).localeCompare(z.name, 'pl'));
    /* W trakcie sesji wszystko dotyczy tylko osób przy stole. */
    const grajacy = () => { const s = open(), h = here(s); return badacze().filter(b => !s || h.includes(b.id)); };
    const guzik = (a, v, t, x = '') => `<button data-a="${a}" data-v="${E(v)}" ${x}>${t}</button>`;
    const wroc = (h, t) => `<button id="back" data-a="go" data-v="${E(h)}">${t || 'Wróć'}</button>`;
    const szukaj = ph => `<input id="szukaj" class="szukaj" data-d data-szukaj type="search" value="${E(D.szukaj)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off">`;

    /* ---------- kości ---------- */
    const k = n => 1 + Math.floor(Math.random() * n);
    /* „1K6+2”, „2K6+MO”, „-1”. Zwraca null, gdy w zapisie jest coś, czego nie da się policzyć. */
    function rzut(t, mo) {
      let s = String(t || '').replace(/\s/g, '').replace(/[−–]/g, '-').toUpperCase().replace(/D(?=\d)/g, 'K');
      const m = String(mo || '0').replace(/\s/g, '').replace(/[−–]/g, '-').toUpperCase().replace(/D(?=\d)/g, 'K');
      s = s.replace(/\+?½MO/g, () => { const h = Math.trunc((/^-/.test(m) ? +m || 0 : rzut(m) || 0) / 2); return (h < 0 ? '' : '+') + h; }).replace(/\+?MO/g, /^[+-]/.test(m) ? m : '+' + m);
      if (!s || !/^[+-]?(\d*K\d+|\d+)([+-](\d*K\d+|\d+))*$/.test(s)) return null;
      let suma = 0;
      for (const [, z, a] of s.matchAll(/([+-]?)(\d*K\d+|\d+)/g)) {
        const q = /^(\d*)K(\d+)$/.exec(a); let w = 0;
        if (q) { const ile = Math.min(50, +(q[1] || 1)), sc = +q[2]; if (!sc) return null; for (let i = 0; i < ile; i++) w += k(sc); } else w = +a;
        suma += z === '-' ? -w : w;
      }
      return Math.max(0, suma);
    }
    /* Obrażenia do pokazania: strzelby mają trzy wartości (blisko, średnio, daleko), a po kościach bywa dopisek, np. „+podpalenie”. */
    function obrazenia(o, mo) {
      const l = String(o || '').split('/').map(t => rzut((/^[\dKkMOmo½+\-−– ]*[\dO]/.exec(t.trim()) || [''])[0], mo));
      if (!o || l.some(x => x == null)) return '';
      /* Proca: „1K3 (kamyk)/1K4 (kamień)”, każdy wynik z nazwą swojego pocisku. */
      const op = String(o).split('/').map(t => /\(([^)]+)\)/.exec(t)?.[1]);
      if (l.length > 1 && op.every(Boolean)) return l.map((x, i) => `${E(op[i])} <b>${x}</b>`).join(', ');
      return l.length === 3 ? `blisko <b>${l[0]}</b>, średnio <b>${l[1]}</b>, daleko <b>${l[2]}</b>` : l.map(x => `<b>${x}</b>`).join(' albo ');
    }
    const stopien = (r, v) => r === 1 ? 'krytyczny sukces' : r === 100 || (v < 50 && r > 95) ? 'pech' : r <= Math.floor(v / 5) ? 'ekstremalny sukces' : r <= Math.floor(v / 2) ? 'trudny sukces' : r <= v ? 'zwykły sukces' : 'porażka';

    /* ---------- broń ---------- */
    /* Statystyki broni idą za nazwą po „ | ”: umiejętność | obrażenia | zasięg | ataki na rundę | magazynek | zawodność | amunicja (nazwa z cennika, kilka rodzajów po „/”). Tak samo czyta je karta gracza. */
    const POLA_B = ['Umiejętność', 'Obrażenia', 'Zasięg', 'Ataki na rundę', 'Magazynek', 'Zawodność', 'Amunicja'];
    const BAZOWE = { 'Broń palna (karabin/strzelba)': 25, 'Broń palna (krótka)': 20, 'Broń palna (karabin maszynowy)': 10, 'Broń palna (łuk)': 15, 'Broń palna (pistolet maszynowy)': 15, 'Rzucanie': 20, 'Elektryka': 10, 'Walka wręcz (bijatyka)': 25, 'Walka wręcz (bicz)': 5, 'Walka wręcz (broń obuchowa)': 10, 'Walka wręcz (garota)': 15, 'Walka wręcz (miecz)': 20, 'Walka wręcz (topór/siekiera)': 15, 'Walka wręcz (włócznia)': 20 };
    const naz = t => String(t || '').split(' | ')[0].trim(), polaB = b => String(b || '').split(' | ').map(x => x.trim());
    const opisB = b => { const [um, ob, za, at, mag, zaw, am] = polaB(b), j = x => x && x !== '-'; return [um, j(ob) && 'obrażenia ' + ob, j(za) && 'zasięg ' + za, j(at) && 'ataki: ' + at, j(mag) && 'magazynek ' + mag, j(zaw) && 'zawodność ' + zaw, j(am) && 'na: ' + am.split('/').join(' albo ')].filter(j).join(', '); };
    /* Broń ze sklepu na start ma statystyki w gracz/dane.js, reszta w cenniku. */
    function statB(n) {
      const q = n.toLowerCase(), d = window.DANE?.bron, w = Array.isArray(d) ? d.map(x => Array.isArray(x) ? x.join(' | ') : String(x)) : Object.entries(d || {}).map(([a, x]) => [a, ...(Array.isArray(x) ? x : [x])].join(' | '));
      const t = w.find(x => naz(x).toLowerCase() === q); return t ? t.slice(t.indexOf(' | ') + 3) : cennik().find(p => p.b && p.n.toLowerCase() === q)?.b || '';
    }
    const bronPoz = () => cennik().filter(p => p.b && (W.wsp || p.e !== 'w'));
    const szansa = (u, um) => { const b = u.r === 'badacze' && S.badacze.get(u.id), x = b && (b.skills || []).find(q => q.n === um); return x ? num(x.v) : b ? BAZOWE[um] || 0 : num(wzor(u)?.ataki?.[0]?.v) || BAZOWE[um] || 0; };
    const zB = (u, n, b) => { const [um, o, , , , zaw, am] = polaB(b); return { n, um, o: o === '-' ? '' : o, v: szansa(u, um), zaw: num(zaw), am: am && am !== '-' ? am : '' }; };
    const ileNaboi = (u, am) => { const l = am.toLowerCase().split('/').map(x => x.trim()); return (msc(S.badacze.get(u.id)?.items)[0]?.l || []).map(szt).reduce((s, [n, x]) => s + (l.includes(x.toLowerCase()) || l.includes(/\(([^()]+)\)$/.exec(x.toLowerCase())?.[1]) ? n : 0), 0); };
    const bronieB = u => [zB(u, 'Pięści i kopniaki', 'Walka wręcz (bijatyka) | 1K3+MO'), ...(msc(S.badacze.get(u.id)?.items)[0]?.l || []).map(t => { const x = szt(t)[1], n = naz(x), b = x.split(' | ').length > 2 ? x.slice(x.indexOf(' | ') + 3) : statB(n); return b && zB(u, n, b); }).filter(Boolean)];
    const wyborB = id => { const l = bronPoz(); return l.length ? `<select id="${id}" data-d aria-label="Broń z listy"><option value="">Wybierz broń z listy</option>${dzialy(l).map(g => `<optgroup label="${E(g)}">${l.filter(p => (p.k || 'Inne') === g).map(p => `<option value="${E(p.id)}" ${D[id] === p.id ? 'selected' : ''}>${E(p.n)} (${E(polaB(p.b)[1])})</option>`).join('')}</optgroup>`).join('')}</select>` : ''; };
    /* Długie listy z bazy są zwinięte w działy, szukanie rozwija je samo. */
    const grupy = (l, klucz, wier) => l.length <= 30 ? l.map(wier).join('') : [...new Set(l.map(klucz))].sort((a, z) => a.localeCompare(z, 'pl')).map(g => { const x = l.filter(o => klucz(o) === g); return `<div data-gr="${E(g)}"><button class="dzial" data-a="dzial" data-v="${E(g)}" aria-expanded="${W.dzial === g}"><span>${E(g)}</span><span class="soft">${x.length}</span></button><div data-tr>${x.map(wier).join('')}</div></div>`; }).join('');

    /* ---------- karty NPC i potworów ---------- */
    const CECHY = ['S', 'KON', 'BC', 'ZR', 'WYG', 'INT', 'MOC', 'WYK'];
    const wzorMO = o => { const s = num(o.S) + num(o.BC); if (!num(o.S) || !num(o.BC)) return ['', '']; if (s < 65) return ['-2', -2]; if (s < 85) return ['-1', -1]; if (s < 125) return ['0', 0]; if (s < 165) return ['+1K4', 1]; if (s < 205) return ['+1K6', 2]; const n = Math.floor((s - 205) / 80) + 2; return [`+${n}K6`, n + 1]; };
    const wzorPW = o => Math.floor((num(o.KON) + num(o.BC)) / 10);
    const moOf = o => String(o.mo || '').trim() || wzorMO(o)[0] || '0', pwOf = o => bezCiala(o) ? num(o.MOC) : num(o.pw) || wzorPW(o) || 10;
    /* Zgoda Pawła: kto nie ma ZR (duch), działa w kolejności MOC (inic: 'MOC'). Istota bez ciała nie ma Wytrzymałości, więc jej miejsce zajmuje MOC. */
    const cechaI = o => o?.inic === 'MOC' ? 'MOC' : 'ZR', bezCiala = o => cechaI(o) === 'MOC' && !num(o.pw) && !wzorPW(o);
    const TYPY = {
      npc: { lista: 'NPC', jeden: 'NPC', ph: 'Imię i nazwisko', dodaj: 'Dodaj NPC', pusto: 'Nie ma tu jeszcze nikogo.',
        opis: [['kim', 'Kim jest'], ['gdzie', 'Gdzie go spotkać']], teksty: [['wyglad', 'Wygląd i zachowanie'], ['cel', 'Czego chce'], ['tajne', 'Co ukrywa'], ['notatki', 'Notatki']] },
      potwory: { lista: 'Potwory', jeden: 'Potwór', ph: 'Nazwa potwora', dodaj: 'Dodaj potwora', pusto: 'Nie ma tu jeszcze żadnego potwora.',
        opis: [['kim', 'Rodzaj'], ['poczyt', 'Utrata Poczytalności, np. 1/1K6']], teksty: [['wyglad', 'Opis'], ['moce', 'Zdolności specjalne'], ['notatki', 'Notatki']] },
    };
    const STATUS = ['Żyje', 'Ranny', 'Zaginiony', 'Nie żyje'];
    /* Każde takie pole zapisuje się samo podczas pisania; ścieżka może wejść w listę, np. ataki.0.v */
    const poleB = (r, o, f, et, x = '') => `<label>${et}<input data-pole="${r}|${E(o.id)}|${f}" value="${E(f.split('.').reduce((a, q) => a?.[q], o))}" autocomplete="off" ${x}></label>`;
    const tekstB = (r, o, f, et) => `<label>${et}<textarea data-pole="${r}|${E(o.id)}|${f}">${E(f.split('.').reduce((a, q) => a?.[q], o))}</textarea></label>`;
    /* ---------- typy ludzi (npc z typ: true): zakresy od–do, z których losuje się osoby. zak = { S: { a, b } }, zum = [{ n, a, b }], szansa ataku od v do w ---------- */
    const PLCI = ['Mężczyzna', 'Kobieta', 'Obie'], ZAK = [...CECHY, 'poc'];
    const zakT = z => { const a = String(z?.a ?? '').trim(), b = String(z?.b ?? '').trim(); return a === '' && b === '' ? null : [Math.min(num(a || b), num(b || a)), Math.max(num(a || b), num(b || a))]; };
    const losZ = z => { const q = zakT(z); if (!q) return null; const kr = q[0] % 5 || q[1] % 5 ? 1 : 5; return q[0] + kr * Math.floor(Math.random() * ((q[1] - q[0]) / kr + 1)); };
    const zakN = z => { const q = zakT(z); return !q ? '–' : q[0] === q[1] ? q[0] : `${q[0]}–${q[1]}`; };
    const opisT0 = o => ['S', 'KON', 'BC', 'ZR'].map(c => `${c} ${zakN(o.zak?.[c])}`).join(', ');
    const grupaN = x => { const o = x.o || S[x.r].get(x.id); return x.r !== 'npc' ? o.kim || 'Inne' : o.typ ? 'Ludzie, losowani' : 'NPC'; };
    /* Jedna osoba z zakresów. Wytrzymałość, MO i Krzepa liczą się same z cech, Unik to połowa ZR, a Ruch wynika z porównania S i ZR z BC. */
    function osoba(t) {
      const o = { ataki: [], kim: t.n || '', status: 'Żyje', strona: t.strona || 'Przeciwnik', ileAtakow: t.ileAtakow || '1', pw: '', mo: '', krzepa: '', pancerz: t.pancerz || '', notatki: '', tajne: '' };
      for (const f of ['gdzie', 'wyglad', 'cel']) o[f] = t[f] || '';
      CECHY.forEach(c => { o[c] = String(losZ(t.zak?.[c]) ?? ''); });
      const [s, z, b] = [num(o.S), num(o.ZR), num(o.BC)]; o.ruch = String(s < b && z < b ? 7 : s > b && z > b ? 9 : 8); o.unik = String(Math.floor(z / 2)); o.pm = String(Math.floor(num(o.MOC) / 5)); o.poc = String(losZ(t.zak?.poc) ?? o.MOC);
      o.ataki = (t.ataki || []).filter(a => a.n || a.o).map(({ v, w, ...a }) => ({ ...a, v: String(losZ({ a: v, b: w }) ?? '') }));
      o.umiej = (t.zum || []).filter(u => u.n).map(u => `${u.n} ${losZ(u) ?? ''}`.trim()).join(', ');
      return o;
    }
    function imie(plec) { const p = plec === 'Obie' ? PLCI[k(2) - 1] : plec || PLCI[0], i = window.DANE?.imiona?.[p], z = window.DANE?.nazwiska; return i && z ? `${i[k(i.length) - 1]} ${z[k(z.length) - 1]}` : ''; }
    const zakP = (id, f, et, z) => `<div class="zak"><span>${E(et)}</span>${['a', 'b'].map((q, i) => `<input data-pole="npc|${E(id)}|${f}.${q}" value="${E(z?.[q])}" inputmode="numeric" maxlength="3" placeholder="${i ? 'do' : 'od'}" aria-label="${E(et)}, ${i ? 'do' : 'od'}" autocomplete="off">`).join('')}</div>`;
    function kartaTypu(o) {
      const id = o.id, n = 'inputmode="numeric" maxlength="3"';
      return `<section style="border:0"><p class="soft" style="margin-bottom:8px">Z tych zakresów losują się osoby, gdy dodajesz je do walki albo scenariusza.</p><div class="pola">${poleB('npc', o, 'n', 'Nazwa typu', 'maxlength="60"')}${poleB('npc', o, 'gdzie', 'Gdzie ich spotkać', 'maxlength="200"')}
        <label>Płeć<select data-pole="npc|${E(id)}|plec">${PLCI.map(s => `<option ${s === (o.plec || PLCI[0]) ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label>Po czyjej stronie walczy<select data-pole="npc|${E(id)}|strona">${['Przeciwnik', 'Sprzymierzeniec'].map(s => `<option ${s === (o.strona || 'Przeciwnik') ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div></section>
        <section><h2>Cechy, od i do</h2><div class="zaki">${ZAK.map(c => zakP(id, 'zak.' + c, c === 'poc' ? 'Pocz.' : c, o.zak?.[c])).join('')}</div><p class="soft">Wytrzymałość, MO, Unik i Ruch policzą się same. Pusta Poczytalność będzie równa MOC.</p></section>
        <section><h2>Umiejętności, od i do</h2>${(o.zum || []).map((u, i) => `<div class="zumr"><input data-pole="npc|${E(id)}|zum.${i}.n" value="${E(u.n)}" placeholder="Umiejętność" aria-label="Umiejętność" autocomplete="off">${['a', 'b'].map((q, j) => `<input data-pole="npc|${E(id)}|zum.${i}.${q}" value="${E(u[q])}" ${n} placeholder="${j ? 'do' : 'od'}" aria-label="${E(u.n || 'Umiejętność')}, ${j ? 'do' : 'od'}">`).join('')}${guzik('usunZum', `${id}|${i}`, '✕', `aria-label="Usuń: ${E(u.n || 'umiejętność')}"`)}</div>`).join('')}${guzik('nowaZum', id, 'Dodaj umiejętność')}</section>
        <section><h2>Ataki, szansa od i do</h2>${(o.ataki || []).map((a, i) => `<div class="zumr atakt"><input data-pole="npc|${E(id)}|ataki.${i}.n" value="${E(a.n)}" placeholder="Atak" aria-label="Nazwa ataku"><input data-pole="npc|${E(id)}|ataki.${i}.v" value="${E(a.v)}" ${n} placeholder="od" aria-label="Szansa od"><input data-pole="npc|${E(id)}|ataki.${i}.w" value="${E(a.w)}" ${n} placeholder="do" aria-label="Szansa do">${guzik('usunAtak', ['npc', id, i].join('|'), '✕', 'aria-label="Usuń atak"')}<input data-pole="npc|${E(id)}|ataki.${i}.o" value="${E(a.o)}" placeholder="Obrażenia, np. 1K6+MO" aria-label="Obrażenia"></div>`).join('')}
        ${guzik('nowyAtak', 'npc|' + id, 'Dodaj atak')}${bronPoz().length ? `<div class="rzad" style="margin-top:8px">${wyborB('brk')}${guzik('bronKarty', 'npc|' + id, 'Dodaj tę broń')}</div>` : ''}</section>
        <section><h2>Opis</h2><div class="pola">${[['wyglad', 'Wygląd i zachowanie'], ['cel', 'Czego chcą'], ['notatki', 'Notatki']].map(([f, t]) => tekstB('npc', o, f, t)).join('')}</div></section>
        <section class="row" style="justify-content:flex-start">${guzik('kopiaKarty', 'npc|' + id, 'Zrób kopię')}<button class="link neg" id="usunKarte" data-a="usunKarte" data-v="npc|${E(id)}">Usuń z bazy</button></section>`;
    }
    /* Formularz „ile sztuk” przy typie ludzi, na ekranie walki. */
    const ileOsob = (w, o) => W.dod === 'npc|' + o.id ? `<form class="ed" data-f="osoby" data-v="${E(w.id)}|${E(o.id)}">${pole('ilk', 'Ile osób', 'inputmode="numeric" maxlength="2"')}${pole('nzk', 'Własna nazwa zamiast imienia i nazwiska', 'maxlength="60"')}<button class="main">Losuj i dodaj</button></form>` : '';
    /* Generator (typy ludzi) i baza NPC to osobne miejsca. Z generatora można dodać ludzi do walki albo stworzyć konkretną osobę do bazy NPC. */
    const typy = () => poNazwie('npc').filter(o => o.typ), osoby = () => poNazwie('npc').filter(o => !o.typ);
    function generator() {
      return `<p>Typ człowieka ma zakresy cech, z których losują się osoby: do walki i scenariusza albo do Twojej bazy NPC.</p>
        ${typy().map(o => `<div class="wiersz"><div><a href="#npc-${E(o.id)}">${E(o.n || 'Bez nazwy')}</a><small>${E(opisT0(o))}</small></div>${guzik('nowyZG', o.id, 'Stwórz NPC', `aria-label="Stwórz NPC: ${E(o.n)}"`)}</div>`).join('') || '<p class="soft" style="margin-top:14px">Nie ma tu jeszcze żadnego typu.</p>'}
        <form class="pay" data-f="nowyTyp" style="grid-template-columns:1fr auto;margin-top:16px">${val('nt', 'Nowy typ, np. Listonosz', 'maxlength="60"')}<button>Dodaj typ</button></form>`;
    }
    /* Propozycja z generatora trafia do bazy dopiero po „Zapisz”. */
    /* „Zwykła osoba” (typ „-o”) ma tylko opis, bez statystyk: sklepikarz, kelnerka, stróż. */
    const ZAWODY = ['Sklepikarz', 'Sprzedaje gazety na rogu', 'Pracuje w jadłodajni', 'Prowadzi pralnię', 'Dozorca kamienicy', 'Motorniczy tramwaju', 'Szewc', 'Krawiectwo i poprawki', 'Handluje z wózka', 'Prowadzi lombard', 'Pracuje w piekarni', 'Wynajmuje pokoje', 'Biuro pośrednictwa pracy', 'Praca w dokach', 'Apteka na rogu', 'Fryzjer', 'Kancelista', 'Pracuje w szwalni', 'Rozwozi lód', 'Pucuje buty', 'Tragarz na dworcu', 'Pracuje w bibliotece', 'Woźnica', 'Skup złomu i butelek'];
    const WYGL = ['przygarbione plecy', 'krzaczaste brwi', 'okulary sklejone drutem', 'ręce czerwone od pracy', 'bardzo głośny śmiech', 'blizna na podbródku', 'zawsze ten sam kapelusz', 'złoty ząb', 'plamy atramentu na palcach', 'zapach cebuli i tytoniu', 'nienaganny kołnierzyk', 'utykanie na lewą nogę', 'za duży płaszcz', 'obcy akcent', 'zmęczone oczy', 'starannie ułożone włosy'];
    const SPOS = ['mówi szybko i dużo', 'liczy każdego centa', 'zagaduje o pogodę i baseball', 'nie patrzy w oczy', 'od razu przechodzi do rzeczy', 'chętnie narzeka na miasto', 'wypytuje, kto skąd przyjechał', 'nie ufa obcym, dopóki czegoś nie kupią', 'zna wszystkie plotki z ulicy', 'boi się policji', 'pomaga, ale pamięta długi', 'opowiada o rodzinie za oceanem', 'odpowiada półsłówkami', 'żartuje w każdej sytuacji'];
    const zL = l => l[k(l.length) - 1], opisana = () => ({ kim: zL(ZAWODY), wyglad: `Wiek: około ${15 + 5 * k(11)} lat. Rzuca się w oczy: ${zL(WYGL)}. Zachowanie: ${zL(SPOS)}.` });
    const typS = () => W.ostT && (W.ostT === '-o' || typy().some(o => o.id === W.ostT)) ? W.ostT : '-o', wSesjiN = () => W.cz === 's' && !!open();
    function losujP(id) { if (id === '-o') { const { kim, wyglad } = opisana(); W.prop = { t: id, o: { ataki: [], wyglad }, n: imie(PLCI[k(2) - 1]), k: kim, m: W.prop?.m }; W.ostT = id; D.pn0 = D.pk = D.pw0 = undefined; return; } const t = S.npc.get(id), m = W.prop?.m; W.prop = t ? { t: id, o: osoba(t), n: imie(t.plec), k: t.n || '', m } : null; if (t) W.ostT = id; D.pn0 = D.pk = undefined; }
    function propozycja() {
      const l = typy(); if (W.prop.t !== '-o' && !S.npc.get(W.prop.t)?.typ) losujP('-o'); const bs = W.prop.t === '-o'; if (bs) D.pw0 ??= W.prop.o.wyglad; const o = W.prop.o; D.pn0 ??= W.prop.n; D.pk ??= W.prop.k;
      return `<form class="ed" data-f="zapiszP" id="prop"><label>Kogo stworzyć<select id="ptyp"><option value="-o" ${bs ? 'selected' : ''}>Zwykła osoba, bez statystyk</option>${l.map(t => `<option value="${E(t.id)}" ${t.id === W.prop.t ? 'selected' : ''}>${E(t.n)}</option>`).join('')}</select></label>
        ${pole('pn0', 'Imię i nazwisko', 'maxlength="80"')}${pole('pk', 'Kim jest', 'maxlength="200"')}
        ${bs ? `<label>Wygląd i zachowanie<textarea id="pw0" data-d>${E(D.pw0)}</textarea></label>` : `<div class="blokp"><b>${CECHY.map(c => `${c} ${num(o[c])}`).join(', ')}</b><p>Wytrz. ${pwOf(o)}, Poczyt. ${num(o.poc)}, MO ${E(moOf(o))}, Ruch ${E(o.ruch)}, Unik ${E(o.unik)}</p>${o.umiej ? `<p>${E(o.umiej)}</p>` : ''}</div>`}
        <div class="two">${guzik('innyN', '', 'Inne nazwisko', 'type="button"')}${guzik('innyC', '', bs ? 'Inny opis' : 'Inne cechy', 'type="button"')}</div>${wSesjiN() ? `<label class="tick"><input type="checkbox" id="pzn" data-d ${(D.pzn ??= true) ? 'checked' : ''}>Poznali ją wszyscy przy stole</label>` : ''}${S.mapa.has(W.prop.m) ? `<p>Miejsce: <b>${E(S.mapa.get(W.prop.m).n)}</b></p>` : ''}<button class="main">Zapisz w bazie NPC</button>${guzik('nowyZG', '', 'Anuluj', 'type="button" class="link"')}</form>`;
    }
    /* Nastawienie osoby do każdego bohatera osobno: zna[id].r od -2 do 2. */
    const NAST = ['wrogie', 'niechętne', 'obojętne', 'przychylne', 'oddane'], nastaw = z => Math.max(-2, Math.min(2, num(z?.r))), nastS = z => NAST[nastaw(z) + 2];
    const znajomi = id => { const l = osoby().filter(o => o.zna?.[id]); const ja = S.badacze.get(id) || {}, para = b => [id, b.id].sort((a, z) => a < z ? -1 : 1).join('_'), in_ = badacze().filter(b => b.id !== id), zn = b => !S.pary.get(para(b))?.nie, p1 = (b, f, et, x) => `<label>${et}<input data-wpis="pary|${E(para(b))}|${f}" value="${E(S.pary.get(para(b))?.[f])}" autocomplete="off" ${x}></label>`;
      return (in_.length && window.WSPOLNA ? `<div class="blok" id="znab"><h2>Zna tych badaczy</h2><p class="soft">Widzi tylko ksywę, wygląd, zdjęcie i imię gracza.</p><div class="chipy">${in_.map(b => guzik('para', para(b), zGr(b), `aria-pressed="${zn(b)}"`)).join('')}</div>${in_.filter(zn).map(b => notG(ja, 'b:' + b.id) && `<p style="margin-top:8px"><b>${E(zwany(b))}</b></p>${notG(ja, 'b:' + b.id)}`).join('')}${in_.some(zn) ? zwin('pary', 'Kiedy i gdzie się poznali', in_.filter(zn).map(b => `<div class="nast"><b>${E(zwany(b))}</b><div class="dwap">${p1(b, 'g', 'Gdzie', 'maxlength="120"')}${p1(b, 'd', 'Kiedy (puste: od początku)', 'type="date"')}</div></div>`).join('')) : ''}</div>` : '')
        + (l.length ? `<div class="blok"><h2>Zna te osoby</h2>${l.map(o => `<div class="wiersz"><div><a href="#npc-${E(o.id)}">${E(o.n)}</a><small>${E([o.kim, 'nastawienie ' + nastS(o.zna[id]), o.zna[id].t].filter(Boolean).join(' · '))}</small>${notG(ja, 'n:' + o.id)}</div></div>`).join('')}</div>` : '')
        + (window.WSPOLNA ? (ms => `<div class="blok" id="znam"><h2>Zna te miejsca</h2>${ms.map(o => `<div class="wiersz"><div>${linkM(o.id)}${o.n === (miejsce(kluczM(o.id)).n || '') ? '' : `<small>Dla gracza: ${E(o.n)}</small>`}</div>${guzik('odkryj', o.id + '|' + id, '✕', `class="x" aria-label="Zabierz z mapy: ${E(o.n)}"`)}</div>`).join('') || '<p class="soft">Mapa gracza jest jeszcze pusta.</p>'}${wyborM('b-' + id, 'Dodaj miejsca na mapę gracza', 'odkryjB', id, k => S.odkryte.get(k)?.zna?.[id], '✓ Zna')}</div>`)(all('odkryte').filter(o => o.zna?.[id] && kluczM(o.id)).sort((a, z) => a.n.localeCompare(z.n, 'pl'))) : ''); };
    const znajacy = o => badacze().filter(b => o.zna?.[b.id]);
    /* Sześć imion naraz z list Pawła; dotknięcie „Zapisz” robi z imienia osobę w bazie. */
    const PLCI2 = () => PLCI.filter(p => window.DANE?.imiona?.[p]);
    const losujIm = () => { const p = PLCI2(), l = new Set(); for (let i = 0; i < 60 && l.size < 6; i++) l.add(imie(W.imP || p[l.size % p.length])); W.im = [...l].filter(Boolean); };
    const imiona = () => W.im ? `<div class="imiona"><div class="row"><h2 style="margin:0">Imiona</h2>${guzik('imiona', '', 'Schowaj', 'class="link"')}</div><div class="chipy">${['', ...PLCI2()].map(p => guzik('imP', p, p || 'Różne', `aria-pressed="${(W.imP || '') === p}"`)).join('')}${guzik('imL', '', 'Losuj inne', 'class="main"')}</div>${W.im.map((n, i) => `<div class="wiersz"><div>${E(n)}</div>${guzik('imZ', i, 'Zapisz', `aria-label="Zapisz w bazie NPC: ${E(n)}"`)}</div>`).join('')}</div>` : '';
    /* Kategorie są te same, które widzi gracz w Znajomościach. */
    const katN = (l, f) => { const k = o => (o.kat || '').trim(), m = new Map(); l.forEach(o => m.set(k(o), [...(m.get(k(o)) || []), o])); return [...m].sort(([a], [z]) => !a - !z || a.localeCompare(z, 'pl')).map(([n, x]) => `<div data-kat>${m.size > 1 || n ? `<h3 class="katn">${E(n || 'Bez kategorii')}</h3>` : ''}${x.map(f).join('')}</div>`).join(''); };
    function listaNpc() {
      const l = osoby();
      return `${W.prop ? propozycja() : `<div class="chipy">${guzik('nowyZG', typS(), 'Stwórz osobę', 'class="main" id="zgen"')}${W.im ? '' : guzik('imiona', '', 'Losuj imiona', 'id="losim"')}</div>${imiona()}${zwin('npc', 'Dodaj własną osobę', `<form class="pay" data-f="nowaKarta" data-r="npc" style="grid-template-columns:1fr auto">${val('nk', TYPY.npc.ph, 'maxlength="80"')}<button class="main">Dodaj NPC</button></form>`)}`}
        <div style="margin-top:18px">${l.length > 5 ? szukaj('Szukaj po nazwisku, miejscu albo bohaterze') : ''}</div>
        ${katN(l, o => { const z = znajacy(o).map(b => b.name + (nastaw(o.zna[b.id]) ? ` (${nastS(o.zna[b.id])})` : '')); return `<div class="wiersz" data-nz="${E([o.n, o.kim, o.gdzie, ...z].join(' '))}"><div><a href="#npc-${E(o.id)}">${E(o.n || 'Bez nazwy')}</a><small>${E([o.status && o.status !== 'Żyje' ? o.status : '', o.kim, o.gdzie].filter(Boolean).join(' · '))}</small>${z.length ? `<small>Poznali: ${E(z.join(', '))}</small>` : ''}${z.length && !(o.ps || '').trim() ? `<small>${imie1(o.n) ? 'Bez ksywy, gracze widzą: ' + E(imie1(o.n)) : '<b>Gracze nie widzą ksywy ani imienia</b>'}</small>` : ''}</div></div>`; }) || `<p class="soft">${TYPY.npc.pusto}</p>`}`;
    }
    function listaKart(r) {
      const T = TYPY[r], l = poNazwie(r);
      return `<form class="pay" data-f="nowaKarta" data-r="${r}" style="grid-template-columns:1fr auto">${val('nk', T.ph, 'maxlength="80"')}<button class="main">${T.dodaj}</button></form>
        ${l.length > 5 ? szukaj('Szukaj') : ''}
        ${grupy(l, o => o.kim || 'Inne', o => `<div class="wiersz" data-nz="${E([o.n, o.kim, o.gdzie].join(' '))}"><div><a href="#${r}-${E(o.id)}">${E(o.n || 'Bez nazwy')}</a><small>${E([o.kim, o.gdzie].filter(Boolean).join(' · '))}</small></div></div>`) || `<p class="soft" style="margin-top:14px">${T.pusto}</p>`}`;
    }
    /* Jedyne, co o osobie widzi gracz, którego postać ją zna: ksywa, wygląd, kategoria, zdjęcie oraz kiedy i gdzie się poznali. */
    /* Ta sama zasada co kampania.imie1 w bazie. */
    const imie1 = n => { const w = String(n || '').trim().split(/\s+/); return (/^(dr|doktor|prof|profesor|pan|pani|panna|mr|mrs|miss|ks|ksiądz|ojciec|brat|siostra|sierż|sierżant|kapitan|kpt|porucznik|major|pułkownik|inspektor|detektyw)\.?$/i.test(w[0]) ? w.length > 2 ? w[1] : '' : w[0]).replace(/^[„”"]+|[„”"]+$/g, ''); };
    const dlaGraczy = o => `<section id="dlag"><h2>Co widzą gracze</h2><p class="soft" style="margin-bottom:10px">Tylko te pola, kategorię i zdjęcie. Reszta karty jest dla Ciebie.</p><div class="pola">${poleB('npc', o, 'ps', 'Ksywa', 'maxlength="80" placeholder="' + E(imie1(o.n) ? 'Bez niej widzą: ' + imie1(o.n) : 'Bez ksywy') + '"')}${tekstB('npc', o, 'wygG', 'Wygląd')}</div><div class="chipy">${o.ps ? '' : guzik('psN', o.id, 'Użyj imienia i nazwiska')}${o.wygG || !o.wyglad ? '' : guzik('wygN', o.id, 'Skopiuj mój opis wyglądu')}</div>${fotoB('npc/' + o.id, o.n)}</section>`;
    const kiedyG = d => d ? napis(d, { day: 'numeric', month: 'long', year: 'numeric' }) : '', notG = (b, kl) => { const t = b.notO?.[kl]; return t ? `<p class="not notg"><b>Notatka gracza:</b> ${E(t)}</p>` : ''; };
    /* Przed pierwszą sesją znajomość nie ma daty: znają się od początku. */
    const poznaje = () => ({ d: all('sesje').length ? dzisG() : '', t: '' });
    /* Kto z bohaterów zna tę osobę: zna = { id badacza: { d: dzień w grze albo nic, g: gdzie, t: notatka Strażnika } } */
    const poznali = o => `<section><h2>Kto zna tę osobę</h2>${badacze().length ? `<div class="chipy">${badacze().map(b => guzik('poznal', `${o.id}|${b.id}`, zGr(b, b.name), `aria-pressed="${!!o.zna?.[b.id]}"`)).join('')}</div>` : '<p class="soft">Nie ma jeszcze bohaterów.</p>'}
        <div class="pola">${znajacy(o).map(b => `<div class="nast"><div class="row"><span>Nastawienie: <b class="n${nastaw(o.zna[b.id]) + 2}">${nastS(o.zna[b.id])}</b></span><span>${guzik('nast', `${o.id}|${b.id}|-1`, '−', `aria-label="${E(b.name)}: gorsze nastawienie" ${nastaw(o.zna[b.id]) < -1 ? 'disabled' : ''}`)} ${guzik('nast', `${o.id}|${b.id}|1`, '+', `aria-label="${E(b.name)}: lepsze nastawienie" ${nastaw(o.zna[b.id]) > 1 ? 'disabled' : ''}`)}</span></div>` + poleB('npc', o, `zna.${b.id}.t`, `${E(b.name)}<span class="soft" style="font-weight:500">, moja notatka</span>`, 'maxlength="300" placeholder="Co zaszło między nimi"') + `<div class="dwap">${poleB('npc', o, `zna.${b.id}.g`, 'Gdzie się poznali', 'maxlength="120"')}${poleB('npc', o, `zna.${b.id}.d`, 'Kiedy (puste: od początku)', 'type="date"')}</div>` + notG(b, 'n:' + o.id) + '</div>').join('')}</div></section>`;
    function karta(r, id) {
      const T = TYPY[r], o = S[r].has(id) && { ...S[r].get(id), id }; if (!o) return `<p>Tej karty już nie ma. <a href="#${r}" style="color:inherit">Wróć do listy</a></p>`;
      if (o.typ) return kartaTypu(o);
      const w = wzorMO(o), n = 'inputmode="numeric" maxlength="4"';
      const baz = r === 'npc' && !o.przyg, str = `<label>Po czyjej stronie walczy<select data-pole="npc|${E(id)}|strona">${['Przeciwnik', 'Sprzymierzeniec'].map(s => `<option ${s === (o.strona || 'Przeciwnik') ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`, stat = `<section><h2>Statystyki</h2><div class="chs">${CECHY.map(c => `<label>${c}<input data-pole="${r}|${E(id)}|${c}" value="${E(o[c])}" ${n}></label>`).join('')}</div>
        <div class="chs">${poleB(r, o, 'pw', 'Wytrz.', `${n} placeholder="${wzorPW(o) || ''}"`)}${poleB(r, o, 'mo', 'MO', `maxlength="8" placeholder="${w[0]}"`)}${poleB(r, o, 'krzepa', 'Krzepa', `${n} placeholder="${w[1]}"`)}${poleB(r, o, 'ruch', 'Ruch', 'maxlength="9"')}
        ${poleB(r, o, 'pancerz', 'Pancerz', n)}${poleB(r, o, 'unik', 'Unik', n)}${poleB(r, o, 'pm', 'Magia', n)}${r === 'npc' ? poleB(r, o, 'poc', 'Poczyt.', n) : ''}</div>
        <p class="soft">MO to modyfikator obrażeń. Puste pola Wytrzymałości, MO i Krzepy liczą się same z cech.</p>${r === 'potwory' ? `<label style="display:block;max-width:300px;margin-top:10px">Kolejność w walce według<select data-pole="potwory|${E(id)}|inic">${['ZR', 'MOC'].map(s => `<option ${s === cechaI(o) ? 'selected' : ''}>${s}</option>`).join('')}</select></label>` : ''}</section>
        <section><h2>Ataki</h2><p class="soft" style="margin-bottom:8px">Nazwa, szansa w procentach i obrażenia, na przykład 1K6+MO. W walce wybierasz atak i zaznaczasz, jak wyszedł rzut.</p>
        ${(o.ataki || []).map((a, i) => `<div class="atak"><input data-pole="${r}|${E(id)}|ataki.${i}.n" value="${E(a.n)}" placeholder="Atak" aria-label="Nazwa ataku"><input data-pole="${r}|${E(id)}|ataki.${i}.v" value="${E(a.v)}" placeholder="%" aria-label="Szansa" ${n}><input data-pole="${r}|${E(id)}|ataki.${i}.o" value="${E(a.o)}" placeholder="1K6+MO" aria-label="Obrażenia">${guzik('usunAtak', [r, id, i].join('|'), '✕', 'aria-label="Usuń atak"')}</div>`).join('')}
        ${guzik('nowyAtak', r + '|' + id, 'Dodaj atak')}${bronPoz().length ? `<div class="rzad" style="margin-top:8px">${wyborB('brk')}${guzik('bronKarty', r + '|' + id, 'Dodaj tę broń')}</div>` : ''}<div style="max-width:900px;margin-top:12px">${poleB(r, o, 'ileAtakow', 'Ataki na rundę', 'maxlength="60"')}</div></section>`;
      return `${r === 'potwory' && wSesjiN() ? strachP([id], 'k') : ''}<section style="border:0"><div class="pola">${poleB(r, o, 'n', T.ph, 'maxlength="80"')}${T.opis.map(([f, t]) => poleB(r, o, f, t, 'maxlength="200"')).join('')}${baz ? poleB('npc', o, 'kat', 'Kategoria, na przykład Hobo z Nowego Jorku', 'maxlength="60" list="katn"') + `<datalist id="katn">${[...new Set(['Hobo z Nowego Jorku', ...osoby().map(q => (q.kat || '').trim())])].filter(Boolean).map(q => `<option value="${E(q)}">`).join('')}</datalist>` : ''}
        ${r === 'npc' ? `${baz && all('mapa').length ? `<label>Miejsce z bazy<select data-pole="npc|${E(id)}|msc"><option value="">Żadne</option>${miejsca().filter(q => q.k[0] === 'w').map(q => `<option value="${E(q.id)}" ${q.id === o.msc ? 'selected' : ''}>${E(q.n)}</option>`).join('')}</select></label>` : ''}<label>Stan<select data-pole="npc|${E(id)}|status">${STATUS.map(s => `<option ${s === (o.status || 'Żyje') ? 'selected' : ''}>${s}</option>`).join('')}</select></label>${baz ? '' : str}` : ''}</div></section>
${baz ? dlaGraczy(o) + poznali(o) + przypiete('kto', x => x === o.id) + watkiO(t => (t.os || []).includes(o.id)) : stat}
        <section><h2>${baz ? 'Notatki' : 'Opis'}</h2><div class="pola">${baz ? '' : tekstB(r, o, 'umiej', 'Umiejętności')}${T.teksty.map(([f, t]) => tekstB(r, o, f, t)).join('')}</div></section>
        ${baz ? `<section><h2>Do walki i testów</h2><p>${CECHY.some(c => num(o[c])) || num(o.pw) || o.ataki?.length ? opisP(o) : 'Bez statystyk. Możesz je dodać, jeśli kiedyś będą potrzebne'}${o.umiej ? '. ' + E(o.umiej) : ''}</p>${zwin('stat', 'Statystyki i ataki', `<div class="pola">${str}${tekstB(r, o, 'umiej', 'Umiejętności')}</div>${stat}`)}</section>` : ''}
        <section class="row" style="justify-content:flex-start">${o.przyg && r === 'npc' ? guzik('doBazy', id, 'Zapisz w bazie NPC', 'class="main"') : ''}${guzik('kopiaKarty', r + '|' + id, 'Zrób kopię')}<button class="link neg" id="usunKarte" data-a="usunKarte" data-v="${r}|${E(id)}">${o.przyg ? (walka(o.przyg)?.stan === 'plan' ? 'Usuń ze scenariusza' : 'Usuń z walki') : 'Usuń z bazy'}</button></section>`;
    }

    /* ---------- tajne informacje o bohaterach ---------- */
    const tj = id => S.bohaterowie.get(id) || {};
    function doba(id) {
      const d = tj(id).doba, san = num(S.badacze.get(id)?.san); if (!d) return null;
      const strata = Math.max(0, num(d.v) - san), prog = Math.max(1, Math.ceil(num(d.v) / 5)); return { strata, prog, od: num(d.v), zle: strata >= prog };
    }
    const nowaDoba = id => { const b = S.badacze.get(id); if (b) ustaw('bohaterowie', id, { doba: { s: open()?.id || '', v: num(b.san) } }); };
    /* Tarcza Poczytalności, zasada Pawła: każda istota osobno. Wynik rzutu do wysokości tarczy nic nie zabiera, nadwyżka zabiera Poczytalność i o tyle zwiększa tarczę.
       Każda nowa sesja obniża wszystkie tarcze o 1, także nieobecnym. Krytyczny sukces daje +1 do stałej tarczy (st), która nie spada; stratę zmniejsza suma obu. tarcze = [{ i: id wzoru w potworach albo '', n: nazwa, t: tarcza, st: stała, h: [{ s: sesja, d: data, x: utrata }] }] */
    const maxR = t => { const c = String(t || '').replace(/\s/g, '').toUpperCase().replace(/D(?=\d)/g, 'K'); return /^(\d*K)?\d+([+-](\d*K)?\d+)*$/.test(c) ? [...c.matchAll(/([+-]?)(?:(\d*)K)?(\d+)/g)].reduce((a, [, z, i, n]) => a + (z === '-' ? (i == null ? -n : -(i || 1)) : (i == null ? 1 : +(i || 1)) * n), 0) : null; };
    /* Poziom testu Poczytalności. „1/1K8”: po lewej strata przy sukcesie, po prawej przy porażce. Zasada Pawła: trudny daje +1, a ekstremalny +2 do zwykłej tarczy, zanim odejmie się stratę; krytyczny nic nie zabiera i daje +1 do stałej; pech to maksimum. */
    const DODPP = { tr: { t: 1 }, ek: { t: 2 }, kr: { st: 1 } };
    const POZPP = [['kr', 'Krytyczny'], ['ek', 'Ekstremalny'], ['tr', 'Trudny'], ['zw', 'Zwykły'], ['po', 'Porażka'], ['pe', 'Pech']];
    /* { n } gdy strata jest znana bez rzutu, { rzut } gdy trzeba wpisać wynik. */
    function strataPP(p, poczyt) {
      const [a, b] = String(poczyt || '').split('/').map(x => x.trim()), suk = a || '', por = b ?? suk, st = /^\d+$/;
      if (p === 'kr') return { n: 0 };
      if (p === 'pe') return maxR(por) != null ? { n: maxR(por) } : { rzut: 'największa strata' };
      const t = p === 'po' ? por : suk; return st.test(t) ? { n: +t } : { rzut: t ? 'wynik ' + t : 'wynik rzutu' };
    }
    /* Pole wyniku i poziomy, wspólne dla walki i karty. Bez istoty z bazy albo bez poziomu wpisuje się sam wynik. */
    const poleP = (id, poczyt) => { const q = W.pp ? strataPP(W.pp, poczyt) : { rzut: 'wynik rzutu' }; return q.rzut ? `<input id="${id}" data-d value="${E(D[id])}" placeholder="${E(q.rzut)}" aria-label="Wynik rzutu na utratę Poczytalności" autocomplete="off" maxlength="12">` : `<b class="bezrz">Strata ${q.n}${DODPP[W.pp]?.t ? `, najpierw tarcza +${DODPP[W.pp].t}` : W.pp === 'kr' ? ', stała tarcza +1' : ''}</b>`; };
    const poziomyP = () => `<div class="chipy" style="flex-basis:100%">${POZPP.map(([k, t]) => guzik('pp', k, t, `type="button" aria-pressed="${W.pp === k}"`)).join('')}</div>`;
    function wynikPP(t, poczyt) { const q = W.pp ? strataPP(W.pp, poczyt) : { rzut: 1 }; return q.rzut ? rzut(t) : q.n; }
    const gatunek = id => { const o = S.potwory.get(id); if (!o) return null; const w = o.przyg && S.potwory.get(o.wzor); return w ? { i: o.wzor, n: w.n || '' } : o.przyg ? { i: o.wzor || id, n: o.rodz || String(o.n || '').replace(/\s+\d+$/, '') } : { i: id, n: o.n || '' }; };
    const poNazwieT = n => poNazwie('potwory').find(o => String(o.n || '').trim().toLowerCase() === n.toLowerCase());
    const tenSam = g => t => g.i ? t.i === g.i : !t.i && t.n.toLowerCase() === g.n.toLowerCase();
    const razem = t => (t?.h || []).reduce((a, x) => a + num(x.x), 0);
    const tar = t => t ? num(t.t ?? razem(t)) : 0, stala = t => num(t?.st), tarS = t => tar(t) + stala(t);
    const opisT = t => `${tar(t)}${stala(t) ? ` + ${stala(t)} stałej` : ''}`;
    /* n to wynik rzutu na utratę, g to rodzaj istoty (null: inna przyczyna, bez tarczy). Jedno „Cofnij” cofa Poczytalność i tarczę. */
    function przeraz(id, n, g, dod = {}) {
      const b = S.badacze.get(id), san = num(b.san), byl = tj(id).tarcze || [], l = structuredClone(byl), plus = num(dod.t), pS = num(dod.st); let t = g && l.find(tenSam(g));
      const T = tarS(t) + plus, x = Math.min(Math.max(0, n - T), san), zm = g && (x || plus || pS);
      if (zm) { if (!t) l.push(t = { ...g, t: 0, h: [] }); t.t = tar(t) + plus + x; t.st = stala(t) + pS; if (x) t.h.push({ s: open()?.id || '', d: day(), x }); }
      if (!x && !zm) return toast(T && n ? `${b.name}: wynik ${n}, ${g.n}, tarcza ${opisT(t)}. Bez utraty.` : `${b.name}: bez utraty Poczytalności.`);
      if (x) { if (!tj(id).doba) nowaDoba(id); edit('badacze', id, { san: san - x }); }
      if (zm) ustaw('bohaterowie', id, { tarcze: l });
      toast(`${b.name}: ${x ? 'Poczytalność −' + x : 'bez utraty Poczytalności'}${zm ? `. ${g.n}: tarcza ${opisT(t)}` : ''}${x >= 5 ? '. Co najmniej 5 naraz: test INT, udany oznacza obłęd chwilowy.' : ''}`, 'Cofnij', () => { if (x) edit('badacze', id, { san }); if (zm) ustaw('bohaterowie', id, { tarcze: byl }); Object.values(W.strzR || {}).forEach(o => delete o[id]); draw(); });
    }
    /* Panel przy istocie: jaki to rzut i kto ile traci. Istoty tego samego rodzaju mają jeden panel; otwarty jest jeden naraz (W.strz), a po zapisie otwiera się następny bohater. */
    const stratT = t => /^0?$/.test(t || '') ? 'bez straty' : 'strata ' + t;
    function strachP(ids, gdzie) {
      const l = []; for (const id of ids) { const g = gatunek(id), p = String(S.potwory.get(id)?.poczyt || '').trim(); if (g && /[1-9]/.test(p) && !l.some(x => tenSam(g)(x.g))) l.push({ g: { ...g, t: 0 }, id, p }); }
      return l.map(({ g, id, p }) => { const k = `${gdzie}|${id}`, otw = W.strz === k, [a, b] = p.split('/').map(x => x.trim());
        return `<div class="strach"><button data-a="strz" data-v="${E(k)}" aria-expanded="${otw}"><span>Rzut na Poczytalność: ${E(g.n)}</span><b>${E(p)}</b></button>${otw ? `<div class="strl"><p>Sukces: <b>${E(stratT(a))}</b>. Porażka: <b>${E(stratT(b ?? a))}</b>.</p>${grajacy().map(h => { const t = (tj(h.id).tarcze || []).find(tenSam(g)), o = W.strzB === h.id, w = W.strzR?.[k]?.[h.id];
          return `<button class="strb" data-a="strzB" data-v="${E(h.id)}" aria-expanded="${o}"><span>${w ? '✓ ' : ''}${E(h.name)}<small>${w ? E(w) : `rzut do ${num(h.san)}`}${tarS(t) ? `, tarcza ${opisT(t)}` : ''}</small></span><b>${num(h.san)}</b></button>${o ? `<form class="rzad" data-f="strachS" data-v="${E(k)}">${poziomyP()}${poleP('ss', p)}<button class="main">Zapisz</button></form>` : ''}`; }).join('') || '<p class="soft">Nie ma badaczy przy stole.</p>'}</div>` : ''}</div>`; }).join('');
    }
    /* Spadek na początku nowej sesji. Zwraca, czy coś spadło. */
    const spadek = () => all('bohaterowie').filter(o => (o.tarcze || []).some(tar)).map(o => ustaw('bohaterowie', o.id, { tarcze: o.tarcze.map(t => ({ ...t, t: Math.max(0, tar(t) - 1) })) })).length > 0;
    const kiedyT = x => `${S.sesje.get(x.s) ? 'sesja ' + num(S.sesje.get(x.s).no) : 'poza sesją'}: −${num(x.x)}`;
    const licznikT = (id, i, f, t, ile, n) => `<span class="ltar">${t} ${guzik('tarT', `${id}|${i}|-1|${f}`, '−', `aria-label="${t}, ${E(n)}, minus 1"`)}<b>${ile}</b>${guzik('tarT', `${id}|${i}|1|${f}`, '+', `aria-label="${t}, ${E(n)}, plus 1"`)}</span>`;
    const tarcza = (id, zwin) => `<h2>Tarcza Poczytalności</h2>
        ${(tj(id).tarcze || []).map((t, i) => `<div class="wiersz"><div><b>${E(t.n)}</b><small>${t.h.length ? `Stracone, ${t.h.map(kiedyT).join(', ')}` : 'Bez strat'}</small><div class="rzad" style="margin-top:6px">${licznikT(id, i, 't', 'Zwykła', tar(t), t.n)}${licznikT(id, i, 'st', 'Stała', stala(t), t.n)}</div></div>${guzik('usunT', `${id}|${i}`, '✕', `class="x" aria-label="Usuń tarczę: ${E(t.n)}"`)}</div>`).join('') || '<p class="soft">Jeszcze żadnej.</p>'}
        ${zwin('strata', 'Zapisz rzut na Poczytalność', `<p class="soft">Tarcza jest osobna dla każdej istoty i odejmuje się sama. Nowa sesja obniża zwykłą o 1, stała nie spada.</p><form class="rzad" data-f="strachK" data-b="${E(id)}" style="margin-top:12px">${val('tn', 'Przez kogo, np. Ghul', 'maxlength="60" list="istoty" style="flex:1 1 100%"')}${poziomyP()}${poleP('tx', poNazwieT((D.tn || '').trim())?.poczyt)}<button>Zapisz</button></form><datalist id="istoty">${poNazwie('potwory').map(o => `<option value="${E(o.n)}">`).join('')}</datalist>`)}`;
    /* Obrażenia z gotowym modyfikatorem zamiast skrótu MO: „1K3+MO” to przy zerowym samo „1K3”, a przy +1K4 „1K3+1K4”. */
    const zMO = (o, db) => {
      const m = String(db || '').replace(/−/g, '-').trim().replace(/^\+/, ''), minus = m[0] === '-', w = m.replace(/^-/, '');
      const polowa = /^\d+$/.test(w) ? String(Math.floor(+w / 2)) : `½(${w})`;
      return String(o || '').replace(/1\/2(?=\s*MO)/g, '½').replace(/\s*\+\s*(½?)\s*MO/g, (_, p) => { const x = p ? polowa : w; return !w || x === '0' ? '' : (minus ? '−' : '+') + x; });
    };
    /* Broń do przeglądu na karcie: to, co ma w plecaku, a na końcu pięści. */
    function bronK(id) {
      const u = { r: 'badacze', id }, j = x => x && x !== '-', [p, ...l] = bronieB(u);
      return [...l, p].map(b => {
        const [, , za, , mag] = polaB((msc(S.badacze.get(id)?.items)[0]?.l || []).map(t => szt(t)[1]).filter(x => naz(x) === b.n).map(x => x.split(' | ').length > 2 ? x.slice(x.indexOf(' | ') + 3) : statB(b.n))[0]);
        return { n: b.n, o: zMO(b.o, S.badacze.get(id)?.db), t: [`${b.v}% (${Math.floor(b.v / 2)}/${Math.floor(b.v / 5)})`, j(za) && 'zasięg ' + za, j(mag) && 'magazynek ' + mag, b.am && 'zapas naboi ' + ileNaboi(u, b.am)].filter(Boolean).join(', ') };
      });
    }
    function tajne(id, zwin) {
      const t = tj(id), d = doba(id);
      return `<div id="tajne"><p class="soft" style="margin-bottom:10px">Gracz tego nie widzi.</p>
        <div class="dwa"><div class="blok">${d ? `<div class="${d.zle ? 'alarm' : ''}"><p>Poczytalność od początku dnia: <b>${d.strata ? '−' + d.strata : 'bez strat'}</b> (z ${d.od}). ${d.zle ? '<b>Stracił co najmniej jedną piątą: możliwy obłęd bezterminowy.</b>' : `Próg jednej piątej to ${d.prog}.`}</p></div>` : '<p class="soft">Dzienne straty Poczytalności liczą się od początku sesji.</p>'}
        <div style="margin-top:14px">${tarcza(id, zwin)}</div></div>
        <div class="blok"><h2>Liczniki i informacje</h2>
        <ul>${(t.liczniki || []).map((l, i) => `<li><span>${E(l.n)}${num(l.m) ? `<small>najwyżej ${num(l.m)}</small>` : ''}</span>${guzik('licz', `${id}|${i}|-1`, '−', `aria-label="${E(l.n)}, minus 1"`)}<b style="font-size:20px;min-width:26px;text-align:center">${num(l.v)}</b>${guzik('licz', `${id}|${i}|1`, '+', `aria-label="${E(l.n)}, plus 1"`)}${guzik('usunLicz', `${id}|${i}`, '✕', `class="x" aria-label="Usuń licznik ${E(l.n)}"`)}</li>`).join('')}</ul>
        ${(t.wpisy || []).map((w, i) => `<div class="wiersz"><div><b>${E(w.n)}</b><small style="white-space:pre-wrap">${E(w.t)}</small></div>${guzik('usunWpis', `${id}|${i}`, '✕', `class="x" aria-label="Usuń: ${E(w.n)}"`)}</div>`).join('')}
        ${(t.liczniki || []).length + (t.wpisy || []).length ? '' : '<p class="soft">Jeszcze nic.</p>'}
        ${zwin('licznik', 'Nowy licznik', `<form class="pay" data-f="licznik" data-b="${E(id)}" style="grid-template-columns:1fr 80px">${val('ln', 'Nazwa, np. Dni bez snu', 'maxlength="60"')}${val('lv', 'Ile', 'inputmode="numeric" maxlength="3"')}<label class="tick" style="grid-column:1/-1"><input type="checkbox" id="lw" data-d ${D.lw ? 'checked' : ''}>Dodaj wszystkim badaczom</label><button style="grid-column:1/-1">Dodaj licznik</button></form>`)}
        ${zwin('info', 'Nowa informacja', `<form class="pay" data-f="wpisB" data-b="${E(id)}" style="grid-template-columns:1fr">${val('wn', 'Nazwa, np. Blizna', 'maxlength="80"')}${val('wt', 'Szczegóły', '')}<button>Dodaj informację</button></form>`)}</div></div></div>`;
    }
    /* Kategorie zamiast listy bohaterów: w każdej widać wszystkich badaczy obok siebie, także nieobecnych. W.taj = wybrana kategoria. */
    const TAJNE = [['tar', 'Tarcze Poczytalności'], ['lic', 'Liczniki'], ['inf', 'Informacje']];
    /* Tabela: wiersze to rzeczy, kolumny to badacze; klucz porównuje się bez wielkości liter. */
    function tabelaT(bs, rog, wiersze) {
      return `<div class="tabt"><table><thead><tr><th scope="col">${rog}</th>${bs.map(b => `<th scope="col"><a href="#b-${E(b.id)}">${E(String(b.name || '').split(' ')[0])}</a></th>`).join('')}</tr></thead><tbody>${wiersze.map(([n, kom]) => `<tr><th scope="row">${E(n)}</th>${bs.map(b => `<td>${kom(b) || '<span class="soft">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    function bohaterowie() {
      const bs = badacze(), k = W.taj || 'tar'; if (!bs.length) return '<p>Nie ma jeszcze badaczy.</p>';
      const nazwy = f => { const m = new Map(); bs.forEach(b => (tj(b.id)[f] || []).forEach(x => { const q = String(x.n || '').trim().toLowerCase(); if (!m.has(q)) m.set(q, x.n || 'Bez nazwy'); })); return [...m].sort((a, z) => a[1].localeCompare(z[1], 'pl')); };
      let h = '';
      if (k === 'tar') {
        const l = []; bs.forEach(b => (tj(b.id).tarcze || []).filter(tarS).forEach(t => { if (!l.some(g => tenSam(g)(t))) l.push(t); })); l.sort((a, z) => a.n.localeCompare(z.n, 'pl'));
        h = l.length ? `<p class="soft">Tyle punktów straty nic nie zabiera. „+1” to część stała, która nie spada.</p>${tabelaT(bs, 'Istota', l.map(g => [g.n, b => { const t = (tj(b.id).tarcze || []).find(tenSam(g)); return tarS(t) ? `<b>${tar(t)}</b>${stala(t) ? ` +${stala(t)}` : ''}` : ''; }]))}` : '<p>Nikt nie ma jeszcze tarczy. Pojawi się w tabeli, gdy ktoś straci Poczytalność przez jakąś istotę.</p>';
      } else if (k === 'lic') {
        const l = nazwy('liczniki'); h = l.length ? tabelaT(bs, 'Licznik', l.map(([q, n]) => [n, b => (tj(b.id).liczniki || []).map((x, i) => String(x.n || '').trim().toLowerCase() !== q ? '' : `<span class="lict">${guzik('licz', `${b.id}|${i}|1`, '+', `aria-label="${E(b.name)}, ${E(n)}, plus 1"`)}<b>${num(x.v)}${num(x.m) ? '/' + num(x.m) : ''}</b>${guzik('licz', `${b.id}|${i}|-1`, '−', `aria-label="${E(b.name)}, ${E(n)}, minus 1"`)}</span>`).join('')])) : '<p>Nie ma jeszcze liczników. Dodasz je na karcie badacza, w zakładce „Tajne”.</p>';
      } else {
        const l = nazwy('wpisy'); h = l.map(([q, n]) => `<section><h2>${E(n)}</h2>${bs.flatMap(b => (tj(b.id).wpisy || []).filter(x => String(x.n || '').trim().toLowerCase() === q).map(x => `<div class="wiersz"><div><a href="#b-${E(b.id)}">${E(b.name)}</a>${x.t ? `<small style="white-space:pre-wrap">${E(x.t)}</small>` : ''}</div></div>`)).join('')}</section>`).join('') || '<p>Nie ma jeszcze tajnych informacji. Dodasz je na karcie badacza, w zakładce „Tajne”.</p>';
      }
      return `<div class="chipy" role="group" aria-label="Kategoria">${TAJNE.map(([q, t]) => guzik('taj', q, t, `aria-pressed="${q === k}"`)).join('')}</div>${h}`;
    }

    /* ---------- sesja ---------- */
    function nowaSesja() {
      /* Na początek zaznaczeni są ci, którzy grali ostatnio, a przed pierwszą sesją wszyscy. */
      const ost = all('sesje').sort((a, z) => num(z.no) - num(a.no))[0], byli = ost ? here(ost) : [];
      W.sklad ||= new Set(badacze().filter(b => !byli.length || byli.includes(b.id)).map(b => b.id));
      return `<p>Zaznacz, kto dziś gra. Karty, walka i sklep pokażą tylko te postacie. Skład możesz zmienić w trakcie.</p>
        <div class="chipy" style="flex-direction:column;align-items:stretch;max-width:520px">${badacze().map(b => `<button id="h-${E(b.id)}" data-a="zazn" data-v="${E(b.id)}" aria-pressed="${W.sklad.has(b.id)}" style="text-align:left">${W.sklad.has(b.id) ? '✓ ' : ''}${E(pelne(b))}<small style="display:block;font-weight:500">${E(b.player || 'Bez gracza')}</small></button>`).join('') || '<p class="soft">Najpierw dodaj badaczy w Bazach.</p>'}</div>
        ${plany().length ? `<p style="margin-top:14px">Co gracie?</p><div class="chipy">${plany().map(w => guzik('gramy', w.id, (w.gra ? '✓ ' : '') + E(w.n || 'Bez nazwy'), `aria-pressed="${!!w.gra}"`)).join('')}</div>` : ''}
        <button id="zacznij" class="main" data-a="zacznij">Zacznij sesję</button>`;
    }
    const zakupyS = (s, b) => all('zakupy').filter(z => z.s === s && (!b || z.b === b)).sort((a, z) => num(a.at) - num(z.at));
    const suma = l => l.reduce((a, z) => a + num(z.c), 0);
    function wSesji(s) {
      const z = zakupyS(s.id).filter(z => S.badacze.has(z.b)), w = all('walki').filter(w => w.s === s.id && w.stan === 'koniec');
      return (z.length ? `<h3>Zakupy</h3><ul>${z.map(x => `<li><span>${E(ileT(num(x.ile) || 1, x.n))}<small>${E(S.badacze.get(x.b).name)}</small></span><b>${zl(num(x.c))}</b></li>`).join('')}</ul>` : '') + (w.length ? `<h3>Walki</h3><p>${w.map(x => `${E(x.n || 'Walka')} (rundy: ${num(x.runda)})`).join(', ')}</p>` : '');
    }
    /* ---------- koniec sesji i przygotowanie do następnej ----------
       Zbiór „zalegle”, wpis na postać: {s: id sesji, no, nagr przyznane nagrody, r rozwój, k gotówka}. 'ok' zrobione, 'odl' odłożone na „przed następną sesją”.
       Wpis „sesja” {s, ok} pamięta, że przygotowanie do tej sesji jest już za Wami. */
    const zal = id => S.zalegle.get(id) || {}, krokZ = (id, s) => zal(id).s === s.id ? zal(id) : {};
    const zapZ = (id, s, ch) => save('zalegle', id, { ...(krokZ(id, s).s ? krokZ(id, s) : { s: s.id, no: num(s.no), dl: zal(id).k === 'odl' ? [...(zal(id).dl || []), zal(id).s] : [] }), ...ch });
    const doRozw = b => (b.skills || []).map((x, i) => ({ x, i })).filter(({ x }) => x?.t && !/^(Majętność|Mity Cthulhu)$/.test(x.n));
    /* Gotówka odłożona przez kilka sesji: podpowiedź odejmuje niezapłacone zakupy ze wszystkich (dl). */
    const niezapl = (id, sid) => suma([...new Set([sid, ...(zal(id).dl || []), ...(zal(id).k === 'odl' ? [zal(id).s] : [])])].flatMap(x => zakupyS(x, id)).filter(z => !z.pob));
    const sanMax = b => 99 - num((b.skills || []).find(x => x?.n === 'Mity Cthulhu')?.v);
    /* Podpowiedzi przy pisaniu: do sześciu nazw, dotknięcie wpisuje całą. rodz: 'u' umiejętności, 'r' umiejętności postaci bez zaznaczonych, 'p' przedmioty z cennika. */
    const nazwyP = (rodz, id) => [...new Set(rodz === 'p' ? cennik().map(x => x.n) : rodz === 'r' ? (S.badacze.get(id)?.skills || []).filter(x => x?.n && !x.t).map(x => x.n) : [...all('badacze').flatMap(b => (b.skills || []).map(x => x?.n)), ...Object.keys(BAZOWE)].filter(Boolean))];
    const podpH = (pole, rodz, id) => { const q = (D[pole] || '').trim().toLowerCase(); if (!q) return ''; const l = nazwyP(rodz, id); if (l.some(n => n.toLowerCase() === q)) return '';
      return l.filter(n => n.toLowerCase().includes(q)).sort((a, z) => !a.toLowerCase().startsWith(q) - !z.toLowerCase().startsWith(q) || a.localeCompare(z, 'pl')).slice(0, 6).map(n => guzik('podp', pole + '|' + n, E(n), 'type="button"')).join(''); };
    const zPodp = (pole, rodz, id, ph) => `<input id="${pole}" data-d data-podp="${rodz}|${E(id)}" value="${E(D[pole])}" maxlength="120" autocomplete="off" placeholder="${ph}" aria-label="${ph}"><div class="podp" id="podp-${pole}">${podpH(pole, rodz, id)}</div>`;
    document.addEventListener('input', e => { const v = e.target.dataset?.podp; if (v == null) return; const [r, id] = roz(v); D[e.target.id] = e.target.value; document.getElementById('podp-' + e.target.id).innerHTML = podpH(e.target.id, r, id); });
    /* Rzuty są na stole: Paweł wpisuje, o ile urosła umiejętność. */
    /* „zgloszenia”: co gracz sam wpisał o zaległościach. Podpowiada wartości w tych samych polach, a zapis Strażnika jest zatwierdzeniem. */
    const zgl = (id, x) => { const g = S.zgloszenia.get(id), z = zal(id); return g && z[x] === 'odl' && g.s === z.s && g[x] || null; };
    const zglX = (id, x, odr) => { const g = S.zgloszenia.get(id); if (!g?.[x]) return null; const { [x]: _, ...r } = g; save('zgloszenia', id, { ...r, odr: [...(g.odr || []).filter(q => q !== x), ...(odr ? [x] : [])] }); return g; };
    const wpisZ = (pole, z) => D[pole] ?? (z == null ? '' : String(z));
    const zglH = (id, x) => zgl(id, x) ? '<p style="margin-bottom:10px"><b>Gracz to wpisał.</b> Sprawdź, popraw albo odrzuć.</p>' : '';
    const kwT = c => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
    const formRozw = (b, odl) => { const l = doRozw(b), zg = zgl(b.id, 'r'); return `${zglH(b.id, 'r')}${l.length ? `<form data-f="rozwoj" data-v="${E(b.id)}">${l.map(({ x, i }) => `<div class="gotowka"><label for="r-${E(b.id)}-${i}">${E(x.n)}<small class="soft" style="display:block;font-weight:500">Teraz ${num(x.v)}%</small></label><input id="r-${E(b.id)}-${i}" data-d value="${E(wpisZ('r-' + b.id + '-' + i, zg?.[x.n] || null))}" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="o ile"></div>`).join('')}
      <div class="chipy"><button class="main">${zg ? 'Zatwierdź' : 'Zapisz'} rozwój</button>${zg ? guzik('odrzuc', b.id + '|r', 'Odrzuć', 'type="button"') : ''}${odl ? guzik('odlozZ', b.id + '|r', 'Przed następną sesją', 'type="button"') : ''}</div></form>` : '<p class="soft">Żadna umiejętność nie jest zaznaczona.</p>'}
      <form class="dodr" data-f="dodajR" data-v="${E(b.id)}">${zPodp('nru', 'r', b.id, 'Dodaj inną umiejętność')}<button>Dodaj</button></form>`; };
    const formGot = (b, sid, odl) => { const z = niezapl(b.id, sid), zg = zgl(b.id, 'k'); return `${zglH(b.id, 'k')}<form data-f="gotowka" data-v="${E(b.id)}"><div class="gotowka" style="border:0;padding:0"><label for="g-${E(b.id)}">Ma przy sobie<small class="soft" style="display:block;font-weight:500">Na karcie ${zl(reka(b.id))}${z ? `, niezapłacone zakupy za ${zl(z)}` : ''}</small></label><input id="g-${E(b.id)}" data-d value="${E(wpisZ('g-' + b.id, zg && kwT(num(zg.c))))}" inputmode="decimal" autocomplete="off" placeholder="${zl(reka(b.id) - z).replace(' $', '')}"></div>
      <div class="chipy"><button class="main">${zg ? 'Zatwierdź' : 'Zapisz'} gotówkę</button>${zg ? guzik('odrzuc', b.id + '|k', 'Odrzuć', 'type="button"') : ''}${odl ? guzik('odlozZ', b.id + '|k', 'Przed następną sesją', 'type="button"') : ''}</div></form>`; };
    /* Nagroda: rodzaj, potem co i o ile. W.nag = {b: postać, k: rodzaj, x: wybrana cecha, punkty albo gotówka/przedmiot}. */
    const NAG = [['c', 'Cechy'], ['u', 'Umiejętności'], ['p', 'Punkty'], ['r', 'Przedmioty']], PUN = [['luck', 'Szczęście'], ['hp', 'Wytrzymałość'], ['san', 'Poczytalność']], RZE = [['kasa', 'Gotówka'], ['rzecz', 'Przedmiot']];
    function formNag(b, s) {
      const n = W.nag?.b === b.id ? W.nag : null, dane = krokZ(b.id, s).nagr || [], ch = (l, akt, a) => `<div class="chipy">${l.map(([k, t]) => guzik(a, k, t, `type="button" aria-pressed="${akt === k}"`)).join('')}</div>`;
      const lista = dane.map(t => `<p class="dana">✓ ${E(t)}</p>`).join(''); if (!n) return lista + guzik('nowaNag', b.id, dane.length ? 'Kolejna nagroda' : 'Nowa nagroda', 'class="nowan"');
      const teraz = n.k === 'c' && n.x ? num(b.ch?.[n.x]) : n.k === 'p' && n.x ? num(b[n.x]) : null;
      const ile = `<div class="ilen">${guzik('nagIle', '-1', '−', 'type="button" aria-label="Mniej"')}<input id="ni" data-d value="${E(D.ni)}" maxlength="4" autocomplete="off" placeholder="o ile" aria-label="O ile">${guzik('nagIle', '1', '+', 'type="button" aria-label="Więcej"')}${teraz == null ? '' : `<span class="soft">teraz ${teraz}</span>`}</div>`;
      const co = { c: () => ch(CECHY.map(c => [c, c]), n.x, 'nagX') + (n.x ? ile : ''), u: () => zPodp('nu', 'u', b.id, 'Szukaj umiejętności') + ile, p: () => ch(PUN, n.x, 'nagX') + (n.x ? ile : ''),
        r: () => ch(RZE, n.x, 'nagX') + (n.x === 'kasa' ? `<input id="nkw" data-d value="${E(D.nkw)}" inputmode="decimal" autocomplete="off" placeholder="Kwota, np. 1,50" aria-label="Kwota">` : n.x ? zPodp('nu', 'p', b.id, 'Nazwa przedmiotu') + `<label>Liczba sztuk<input id="nsz" data-d value="${E(D.nsz)}" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="1"></label>` : '') }[n.k];
      return `${lista}<form class="nagf" data-f="nagroda">${ch(NAG, n.k, 'nagK')}${co ? co() : ''}${co && (n.x || n.k === 'u') ? `<label class="tick"><input type="checkbox" id="nw" data-d ${D.nw ? 'checked' : ''}>Daj wszystkim obecnym</label>` : ''}<div class="chipy">${co && (n.x || n.k === 'u') ? '<button class="main">Zapisz nagrodę</button>' : ''}${guzik('nowaNag', '', 'Anuluj', 'type="button" class="link"')}</div></form>`;
    }
    const stanK = (b, s) => { const z = krokZ(b.id, s); return { n: (z.nagr || []).length, r: z.r || (doRozw(b).length ? '' : 'brak'), k: z.k }; };
    const gotowyK = (b, s) => { const q = stanK(b, s); return !!(q.n && q.r && q.k); };
    const SLOWO = { ok: '✓', odl: 'przed następną sesją', brak: 'nic nie zaznaczono' };
    function rozlicz() {
      const s = open(); if (!s) return '<p>Żadna sesja nie trwa.</p>';
      const l = grajacy(), otw = l.some(b => b.id === W.zakO) ? W.zakO : W.zakO === '-' ? '' : l.find(b => !gotowyK(b, s))?.id;
      const krok = (t, st, form, id) => `<div class="krokz"><h3>${t}${st ? ` <span class="soft">${SLOWO[st]}</span>` : ''}</h3>${!st ? form : st === 'odl' ? guzik('wrocZ', id, 'Zrób jednak teraz', 'class="link"') : ''}</div>`;
      const nt = grana(), txt = (nt?.nagr || '').trim();
      return `<section class="akt" id="nagrody"><h2>Nagrody</h2>${txt ? `<p class="not">${E(txt)}</p>` : `<p class="soft">${nt ? `Miejsce na nagrody i ich warianty jest na końcu <a href="#w-${E(nt.id)}" style="color:inherit">scenariusza</a>.` : 'Żaden scenariusz nie jest teraz grany.'}</p>`}</section>
        ${l.map(b => { const q = stanK(b, s), o = otw === b.id;
        return `<div class="blok zkon ${gotowyK(b, s) ? 'zrobione' : ''}" id="zak-${E(b.id)}"><button class="dzial" data-a="zakO" data-v="${E(b.id)}" aria-expanded="${o}"><span>${gotowyK(b, s) ? '✓ ' : ''}${E(zwany(b))}</span><small>Nagrody: ${q.n || 'czekają'}, gotówka: ${SLOWO[q.k] || 'czeka'}, rozwój: ${SLOWO[q.r] || 'czeka'}</small></button>${o ? `<div class="krokz">${formNag(b, s)}</div>` + krok('Gotówka', q.k, formGot(b, s.id, true), b.id + '|k') + krok('Rozwój', q.r === 'brak' ? '' : q.r, formRozw(b, true), b.id + '|r') : ''}</div>`; }).join('')}
        <button class="main" id="koniecs" data-a="koniecS">Zakończ sesję</button><p class="soft" style="margin-top:8px">Niezrobiony rozwój i gotówka wrócą w przygotowaniu do następnej sesji.</p>`;
    }
    /* Przygotowanie: odłożone sprawy, korekta wieku nowej postaci i urodziny, które minęły w świecie gry. */
    const wiekG = b => { const u = urodzony(b.born); if (!u) return 0; const [r, m, d] = dzisG().split('-').map(Number); return r - u[0] - (m < u[1] || m === u[1] && d < u[2] ? 1 : 0); };
    const mialaUr = b => num(b.age) > 0 && wiekG(b) > num(b.age) && wiekG(b) < 120;
    function sprawy(b, s) {
      const z = zal(b.id), st = z.s && z.s !== s?.id, n = wiekG(b), l = [];
      if (st && z.r === 'odl' && doRozw(b).length) l.push(['r', 'Rozwój po sesji ' + num(z.no), formRozw(b)]);
      if (st && z.k === 'odl') l.push(['k', 'Gotówka po sesji ' + num(z.no), formGot(b, z.s)]);
      if (mialaUr(b)) l.push(['u', `Urodziny: kończy ${n} ${latT(n)}`, `<p>Na karcie ma ${num(b.age)}. ${progW(n) > progW(b.age) ? 'Zaczyna też nową dekadę, więc potem pojawi się korekta cech.' : 'Cechy zostają bez zmian.'}</p>${guzik('urodz', b.id, `Zapisz ${n} ${latT(n)}`, 'class="main"')}`]);
      else if (num(b.age) && !b.kor) l.push(['w', b.wiekOd ? 'Korekta po urodzinach' : 'Korekta ze względu na wiek', `<p>${num(b.age)} ${latT(num(b.age))}. Cechy zmienisz na karcie, a reszta policzy się sama.</p>${guzik('korW', b.id, 'Otwórz kartę', 'class="main"')}`]);
      return l;
    }
    /* Na karcie bohatera: gotówka i rozwój odłożone po sesji, do nadrobienia także między sesjami. */
    const zaleglosci = id => { const b = S.badacze.get(id), l = b ? sprawy({ ...b, id }, open()).filter(([k]) => k === 'r' || k === 'k') : []; return l.length ? `<div class="blok" id="zaleg"><h2>Do nadrobienia</h2>${sprawyH(id, l)}</div>` : ''; };
    const zalT = id => { const n = { k: 'gotówka', r: 'rozwój' }, b = S.badacze.get(id), l = b ? sprawy({ ...b, id }, open()).map(q => q[0]).filter(k => n[k]) : [], z = l.filter(k => zgl(id, k)); return l.length ? z.length ? 'Do zatwierdzenia: ' + z.map(k => n[k]).join(', ') : 'Zaległe: ' + l.map(k => n[k]).join(', ') : ''; };
    const sprawyH = (id, q) => q.map(([k, t, f]) => { const v = id + '|' + k, o = W.spr === v; return `<button class="dzial" data-a="sprawa" data-v="${E(v)}" aria-expanded="${o}"><span>${E(t)}</span>${zgl(id, k) ? '<small>Do zatwierdzenia</small>' : ''}</button>${o ? `<div class="krokz">${f}</div>` : ''}`; }).join('');
    /* Zdjęcie postaci albo NPC; bez wspólnej bazy go nie ma. */
    const fotoB = (kl, opis) => { if (!window.WSPOLNA || !window.FOTO) return ''; const w = WSPOLNA.foto(kl); return `<div class="blok fotk"><h2>Zdjęcie</h2>${w ? FOTO.img(kl, w, 'Zdjęcie: ' + (opis || '')) : ''}<div class="chipy">${guzik('fotoD', kl, w ? 'Zmień zdjęcie' : 'Dodaj zdjęcie')}${w ? guzik('fotoU', kl, 'Usuń', 'class="link neg"') : ''}</div></div>`; };
    const zapF = async (kl, d, t, ...x) => { try { await WSPOLNA.zapiszFoto(kl, d); toast(t, ...x); draw(); } catch { toast('Nie udało się zapisać zdjęcia.'); } };
    const zaczete = s => zal('sesja').s === s.id;
    function przygS(s) {
      const l = grajacy().map(b => ({ b, q: sprawy(b, s) })).filter(x => x.q.length), ile = l.reduce((a, x) => a + x.q.length, 0), po = zaczete(s);
      if (po && !ile) return ''; if (po && !W.przyg) return `<button class="zwin" id="przyg" data-a="przyg">Zaległości: ${ile}</button>`;
      return `<section class="akt" id="przygot"><h2>${po ? 'Zaległości' : 'Przygotowanie'}</h2>${ile ? '' : '<p>Nikt nie ma zaległości.</p>'}${l.map(({ b, q }) => `<div class="blok"><h3>${E(zwany(b))}</h3>${sprawyH(b.id, q)}</div>`).join('')}
        ${po ? guzik('przyg', '', 'Schowaj') : guzik('gotoweP', s.id, ile ? 'Przejdź dalej, reszta później' : 'Przejdź do scenariusza', `id="gotowep" ${ile ? '' : 'class="main"'}`)}</section>`;
    }

    /* ---------- walka ---------- */
    const walka = id => S.walki.has(id) && { ...S.walki.get(id), id };
    const trwajaca = () => all('walki').filter(w => w.stan === 'trwa').sort((a, z) => num(z.at) - num(a.at))[0];
    const wzor = u => u.r && S[u.r]?.get(u.id);
    const nazwaU = u => u.r === 'badacze' ? (wzor(u) ? pelne(wzor(u)) : 'Usunięty badacz') : u.n;
    const cechaU = u => u.r === 'badacze' ? 'ZR' : cechaI(wzor(u)), duch = u => u.r !== 'badacze' && !!wzor(u) && bezCiala(wzor(u));
    const mocU = u => { const o = wzor(u); return u.r === 'badacze' ? num(o?.ch?.MOC) : duch(u) ? num(u.hp) : num(u.moc ?? o?.MOC); };
    const pwU = u => u.r === 'badacze' ? [num(wzor(u)?.hp), num(wzor(u)?.hpM)] : [num(u.hp), num(u.hpM)];
    /* Zasada Pawła: każdy rzuca na ZR. Kolejno decydują: poziom sukcesu, ZR, strona (gracz, sprzymierzeniec, przeciwnik), los.
       Rzuty są na stole: Paweł zaznacza poziom (u.poz), a rzut w aplikacji (u.rz) to opcja. Nic nie rzuca się samo.
       u.ini to ZR, u.los rozstrzyga pełny remis. Kto nie ma jeszcze poziomu, czeka na końcu. */
    const POZIOMY = ['pech', 'porażka', 'zwykły sukces', 'trudny sukces', 'ekstremalny sukces', 'krytyczny sukces'];
    const poziomI = u => u.poz != null ? +u.poz : num(u.rz) ? POZIOMY.indexOf(stopien(num(u.rz), num(u.ini))) : -1;
    const KROTKO = ['Pech', 'Porażka', 'Zwykły', 'Trudny', 'Ekstremalny', 'Krytyczny'];
    const progi = v => `${num(v)} / ${Math.floor(num(v) / 2)} / ${Math.floor(num(v) / 5)}`;
    const poziomy = (a, v, jest, kto) => `<div class="poziomy">${[5, 4, 3, 2, 1, 0].map(n => guzik(a, `${v}|${n}`, KROTKO[n], `aria-pressed="${jest === n}" aria-label="${E(kto)}: ${POZIOMY[n]}"`)).join('')}</div>`;
    /* Zaznaczanie inicjatywy przed pierwszą turą: lista stoi w miejscu, dopóki wszyscy nie mają poziomu. */
    const brak = u => dziala(u) && poziomI(u) < 0, faza = w => !w.szlo && w.ucz.some(brak);
    const swoj = u => u.str ? u.str === 's' : u.r === 'npc' && S.npc.get(u.id)?.strona === 'Sprzymierzeniec';
    const strona = u => u.r === 'badacze' ? 2 : swoj(u) ? 1 : 0;
    const kolej = w => (w.ucz || []).map((u, i) => ({ u, i })).sort((a, z) => poziomI(z.u) - poziomI(a.u) || num(z.u.ini) - num(a.u.ini) || strona(z.u) - strona(a.u) || num(z.u.los) - num(a.u.los) || a.i - z.i).map(x => x.u);
    /* Dopóki nikt nie zaczął działać, tura należy do pierwszego w kolejności. */
    const poRzutach = (w, ucz) => edit('walki', w.id, { ucz, ...(w.szlo && !w.swieza ? {} : { tura: kolej({ ...w, ucz }).find(dziala)?.k || '' }) });
    /* Gotowa broń palna daje kość premiową: druga kość dziesiątek, liczy się niższy wynik. u.bron: 'plan' czeka na początek następnej rundy, 'tak' już działa. */
    const premia = rz => { const j = rz % 10, w = t => t * 10 + j || 100; return Math.min(rz, w(k(10) - 1)); };
    const rzuc = u => { const rz = k(100); return { ...u, poz: null, rz: u.bron === 'tak' ? premia(rz) : rz }; };
    /* Przerzut za broń wyjętą w poprzedniej rundzie: zostaje lepszy wynik. */
    const wynikI = (u, n) => { if (!u.prz) return { ...n, info: '' }; const lepiej = poziomI(n) > poziomI(u); return { ...(lepiej ? n : u), prz: false, info: lepiej ? 'Przerzut za broń: lepiej.' : 'Przerzut za broń: zostaje stary wynik.' }; };
    const wyjeli = ucz => ucz.map(u => u.bron === 'plan' && dziala(u) ? { ...u, bron: 'tak', prz: true } : u.prz ? { ...u, prz: false } : u);
    const dziala = u => !u.poza && pwU(u)[0] > 0 && !(u.r === 'badacze' && (!wzor(u) || maR(wzor(u), 'n') || maR(wzor(u), 'u')));
    const zmienU = (id, kk, ch, wolno) => edit('walki', id, { ucz: walka(id).ucz.map(u => u.k === kk ? { ...u, ...ch } : u) }, wolno);
    const zrGracza = b => num(b.ch?.ZR) || 50;
    /* Przeciwnicy dostają numery, gdy jest ich kilku tego samego rodzaju. */
    function wystaw(r, id, ile, ucz) {
      const o = S[r].get(id); if (!o) return [];
      const juz = ucz.filter(u => u.r === r && u.id === id).length;
      return Array.from({ length: ile }, (_, i) => ({ k: uid(), r, id, n: (o.n || 'Bez nazwy') + (juz + ile > 1 ? ' ' + (juz + i + 1) : ''), ini: num(o[cechaI(o)]), los: Math.random(), hp: pwOf(o), hpM: pwOf(o) }));
    }
    /* ---------- scenariusze (walki, stan plan): akty, w nich wydarzenia, a przeciwnicy to kopie z własną kartą ----------
       w.akty = [{ id, n, o, wyd: [{ id, n, o, zr }] }], kopia ma pole wyd, gdy czeka na konkretne wydarzenie; bez niego jest pod ręką przez cały scenariusz. */
    const kopie = id => ['potwory', 'npc'].flatMap(r => all(r).filter(o => o.przyg === id).map(o => ({ r, id: o.id, ile: 0, o }))).sort((a, z) => String(a.o.n).localeCompare(String(z.o.n), 'pl', { numeric: true }));
    const grana = () => all('walki').find(w => w.stan === 'plan' && w.gra);
    /* Kto jest pod ręką: wybrani z bazy i wszystkie kopie ze scenariusza. */
    const skl = w => { const l = (w.sklad || []).filter(x => S[x.r]?.has(x.id)); return [...l, ...kopie(w.stan === 'plan' ? w.id : w.p || '-').filter(k => !l.some(x => x.r === k.r && x.id === k.id)).map(({ r, id, ile }) => ({ r, id, ile }))]; };
    const padl = id => !proba && all('walki').some(w => w.stan !== 'plan' && (w.ucz || []).some(u => u.id === id && num(u.hp) <= 0));
    const ileKogo = w => { const m = new Map(); skl(w).forEach(x => { const o = S[x.r].get(x.id), n = o.przyg ? S[x.r].get(o.wzor)?.n || o.n : o.n; m.set(n, (m.get(n) || 0) + (o.przyg ? 1 : num(x.ile))); }); return [...m].map(([n, i]) => `${i} × ${n}`).join(', '); };
    /* Lekkie różnice: cechy do 15% w górę lub w dół, a Wytrzymałość, MO, Krzepa i Unik idą za nimi. */
    function inna(o) {
      const n = structuredClone(o), los = v => Math.max(5, Math.round(v * (.85 + Math.random() * .3) / 5) * 5), mo = t => String(t ?? '').replace(/\s/g, '').toUpperCase().replace(/[DK]/, 'K').replace(/^\+/, '').replace(/^BRAK$/, '0');
      CECHY.forEach(c => { if (num(o[c]) >= 10) n[c] = String(los(num(o[c]))); });
      const st = wzorMO(o), no = wzorMO(n);
      if (num(o.pw) && wzorPW(o)) n.pw = String(Math.max(1, num(o.pw) + wzorPW(n) - wzorPW(o)));
      if (st[0] !== '' && mo(o.mo) === mo(st[0])) n.mo = no[0]; if (st[1] !== '' && String(o.krzepa ?? '') === String(st[1])) n.krzepa = String(no[1]);
      if (num(o.unik) && num(o.ZR) && Math.abs(num(o.unik) - num(o.ZR) / 2) <= 1) n.unik = String(Math.floor(num(n.ZR) / 2));
      n.ataki = (o.ataki || []).map(a => num(a.v) >= 15 && num(a.v) <= 90 ? { ...a, v: String(num(a.v) + 5 * (Math.floor(Math.random() * 3) - 1)) } : a);
      return n;
    }
    const STATY = [...CECHY, 'pw', 'mo', 'krzepa', 'unik', 'ataki'];
    /* Własna nazwa kopii nie zmienia jej rodzaju, więc rodzaj stoi obok. */
    const rodzajP = o => { const n = o.przyg ? S.potwory.get(o.wzor)?.n || S.npc.get(o.wzor)?.n || o.rodz || '' : ''; return n && !String(o.n || '').toLowerCase().startsWith(n.toLowerCase()) ? n : ''; };
    const cechyP = o => (rodzajP(o) ? rodzajP(o) + '. ' : '') + [...['S', 'KON', 'BC', 'ZR', ...(cechaI(o) === 'MOC' ? ['MOC'] : [])].filter(c => num(o[c])).map(c => `${c} ${num(o[c])}`), ...(bezCiala(o) ? [] : [`Wytrz. ${pwOf(o)}`, `MO ${moOf(o)}`])].join(', ');
    const atakiP = o => (o.ataki || []).filter(a => a.n || a.o).map(a => `${a.n || 'Atak'}${num(a.v) ? ` ${num(a.v)}%` : ''}${a.o ? ` (${a.o})` : ''}`).join(', ');
    const ileP = n => `${n} ${n === 1 ? 'przeciwnik' : 'przeciwników'}`;
    const wWyd = (w, e) => kopie(w.id).filter(k => (k.o.wyd || '') === e);
    const kopiaR = ({ r, id, o }) => `<div class="wiersz"><div><a href="#${r}-${E(id)}">${E(o.n || 'Bez nazwy')}</a><small>${E(cechyP(o))}${padl(id) ? '. Pokonany' : ''}</small></div>${S[r].has(o.wzor) ? guzik('losujK', `${r}|${id}`, 'Losuj', `aria-label="Losuj cechy od nowa: ${E(o.n)}"`) : ''}${guzik('usunK', `${r}|${id}`, '✕', `class="x" aria-label="Usuń ze scenariusza: ${E(o.n)}"`)}</div>`;
    /* Wybór z bazy jest otwarty tylko w jednym miejscu naraz: przy wydarzeniu albo przy przeciwnikach ogólnych. */
    function zBazy(w, e) {
      if (W.baz !== (e || '-')) return guzik('baz', e || '-', 'Dodaj przeciwników', 'style="margin-top:10px"');
      const baza = ['potwory', 'npc'].flatMap(r => poNazwie(r).map(o => ({ r, o })));
      return `<div class="zbazy"><div class="row"><h3 style="margin:0">Dodaj z bazy</h3>${guzik('baz', e || '-', 'Zamknij')}</div><label class="tick"><input type="checkbox" data-a="rowne" ${W.rowne ? '' : 'checked'}>Każda kopia trochę inna</label>${baza.length > 5 ? szukaj('Szukaj potwora albo NPC') : ''}
        ${grupy(baza, grupaN, ({ r, o }) => { const k = `${r}|${o.id}`, otw = W.dod === k; return `<div data-nz="${E(o.n + ' ' + (o.kim || ''))}"><div class="wiersz"><div>${E(o.n)}<small>${r === 'npc' && !o.typ ? 'NPC, ' : ''}${opisP(o)}</small></div>${guzik('dod', k, 'Dodaj', `aria-expanded="${otw}" aria-label="Dodaj do scenariusza: ${E(o.n)}"`)}</div>${otw ? `<form class="ed" data-f="kopie" data-v="${E(w.id)}|${E(k)}|${E(e)}">${pole('ilk', o.typ ? 'Ile osób' : 'Ile kopii', 'inputmode="numeric" maxlength="2"')}${r === 'potwory' && cechaI(o) === 'MOC' ? pole('mck', 'MOC', 'inputmode="numeric" maxlength="3"') : ''}${pole('nzk', o.typ ? 'Własna nazwa zamiast imienia i nazwiska' : 'Własna nazwa, nieobowiązkowa', 'maxlength="60"')}<button class="main">Dodaj</button></form>` : ''}</div>`; }) || '<p class="soft">Baza jest pusta. <a href="#baza" style="color:inherit">Otwórz bazy</a></p>'}</div>`;
    }
    const strzalki = (a, v, co) => `${guzik(a, v + '|-1', '↑', `class="x" aria-label="${co}: wyżej"`)}${guzik(a, v + '|1', '↓', `class="x" aria-label="${co}: niżej"`)}`;
    function scenariusz(w) {
      const l = wWyd(w, ''), st = (w.sklad || []).filter(x => S[x.r]?.has(x.id)), akty = w.akty || [];
      return `<div class="pola">${poleB('walki', w, 'n', 'Nazwa scenariusza', 'maxlength="80"')}</div><div class="chipy">${guzik('gramy', w.id, (w.gra ? '✓ ' : '') + 'Teraz gramy ten scenariusz', `aria-pressed="${!!w.gra}"`)}${guzik('podS', w.id, 'Podgląd', 'id="podgl"')}</div>
        <div class="pola" style="grid-template-columns:1fr">${tekstB('walki', w, 'notatki', 'Krótkie notatki do całości')}</div>
        ${akty.map((a, i) => `<section class="akt"><div class="row" style="flex-wrap:nowrap;align-items:end"><div style="flex:1">${poleB('walki', w, `akty.${i}.n`, `Akt ${i + 1}`, 'maxlength="80" placeholder="Nazwa aktu"')}</div><span class="strz">${strzalki('aktRuch', `${w.id}|${i}`, `Akt ${i + 1}`)}${guzik('usunAkt', `${w.id}|${i}`, '✕', `class="x" aria-label="Usuń akt ${i + 1}"`)}</span></div>
          <div style="margin-top:8px">${tekstB('walki', w, `akty.${i}.o`, 'Notatki do aktu')}</div>
          <h3>Wydarzenia</h3>${(a.wyd || []).map((e, j) => { const q = wWyd(w, e.id), otw = W.wyd === e.id, f = `akty.${i}.wyd.${j}`; return `<div class="wyd"><button class="tyt" data-a="wyd" data-v="${E(e.id)}" aria-expanded="${otw}"><span>${E(e.n || 'Bez nazwy')}</span>${q.length ? `<small>${ileP(q.length)}</small>` : ''}</button>${otw ? `<div class="sr">${poleB('walki', w, f + '.n', 'Co się dzieje', 'maxlength="120"')}${tekstB('walki', w, f + '.o', 'Notatki do wydarzenia')}
            <div class="pola"><div><b>Miejsce, nieobowiązkowe</b>${e.m && kluczM(e.m) ? `<div class="wiersz"><div>${linkM(e.m)}</div>${guzik('mscW', `${w.id}|${e.id}|`, '✕', 'class="x" aria-label="Usuń miejsce z wydarzenia"')}</div>` : ''}${wyborM('e-' + e.id, e.m && kluczM(e.m) ? 'Zmień miejsce' : 'Wybierz miejsce', 'mscW', `${w.id}|${e.id}`, k => k === e.m, '✓ Wybrane')}</div><label class="tick"><input type="checkbox" data-a="mgW" data-v="${E(w.id)}|${E(e.id)}" ${e.mg ? 'checked' : ''}><span>Dodaj graczom na mapę${e.mg && e.m && kluczM(e.m) ? `<small class="soft" style="display:block">Zobaczą nazwę „${E(odk(e.m).n)}”, gdy odhaczysz wydarzenie w sesji</small>` : ''}</span></label><label class="tick"><input type="checkbox" data-a="muW" data-v="${E(w.id)}|${E(e.id)}" ${e.mu ? 'checked' : ''}><span>Przycisk: dodaj graczom wszystkie ulubione miejsca${e.mu ? `<small class="soft" style="display:block">Pojawi się przy tym wydarzeniu w sesji. Teraz ulubionych: ${ulubL().length}</small>` : ''}</span></label><label>Osoba, nieobowiązkowa<select data-pole="walki|${E(w.id)}|${f}.kto">${opcjeO(e.kto)}</select></label></div>
            <h3>Przeciwnicy</h3>${q.map(kopiaR).join('') || '<p class="soft">Jeśli to ma być walka, przygotuj tu przeciwników.</p>'}${zBazy(w, e.id)}${lupyEd(e)}
            <div class="row" style="justify-content:flex-start">${strzalki('wydRuch', `${w.id}|${e.id}`, 'Wydarzenie')}${guzik('usunWydS', `${w.id}|${e.id}`, 'Usuń wydarzenie', 'class="link neg"')}</div></div>` : ''}</div>`; }).join('')}
          <form class="pay" data-f="noweWyd" data-v="${E(w.id)}|${i}" style="grid-template-columns:1fr auto">${val('nw' + i, 'Nowe wydarzenie', 'maxlength="120"')}<button>Dodaj</button></form></section>`).join('')}
        <section>${guzik('nowyAkt', w.id, akty.length ? 'Dodaj kolejny akt' : 'Dodaj akt', 'id="nowyakt"')}</section>
        <section><h2>Pod ręką przez cały czas</h2><p class="soft">Ci przeciwnicy nie należą do żadnego wydarzenia. W każdej walce dołączysz ich jednym dotknięciem.</p>${l.map(kopiaR).join('')}
        ${st.map(x => { const o = S[x.r].get(x.id), v = `${w.id}|${x.r}|${x.id}`; return `<div class="wiersz"><div>${num(x.ile)} × ${E(o.n)}<small>Prosto z bazy, wszyscy tacy sami</small></div>${guzik('osobne', v, 'Zrób osobne karty')}${guzik('bezP', v, '✕', `class="x" aria-label="Usuń ze scenariusza: ${E(o.n)}"`)}</div>`; }).join('')}${zBazy(w, '')}</section>
        <section><h2>Nagrody</h2><p class="soft">Zobaczysz je na końcu sesji. Wpisz też warianty, na przykład co dostają, gdy kogoś uratują.</p>${tekstB('walki', w, 'nagr', 'Nagrody na koniec')}</section>
        <section>${guzik('usunPrzyg', w.id, 'Usuń scenariusz', 'class="link neg"')}</section>`;
    }
    const plany = () => all('walki').filter(w => w.stan === 'plan').sort((a, z) => !!z.gra - !!a.gra || num(z.at) - num(a.at));
    const listaSc = () => `<form class="pay" data-f="scenariusz" style="grid-template-columns:1fr auto">${val('scn', 'Nazwa scenariusza', 'maxlength="80"')}<button class="main">Nowy scenariusz</button></form>
      ${plany().map(w => { const e = (w.akty || []).flatMap(a => a.wyd || []); return `<div class="wiersz"><div><a href="#w-${E(w.id)}">${E(w.n || 'Bez nazwy')}</a><small>${w.gra ? '<b>Teraz gramy.</b> ' : ''}${E([w.akty?.length && `akty: ${w.akty.length}`, e.length && `wydarzenia: ${e.length}${e.some(x => x.zr) ? ` (już było ${e.filter(x => x.zr).length})` : ''}`, ileKogo(w)].filter(Boolean).join(', ') || 'Jeszcze pusty')}</small></div></div>`; }).join('') || '<p class="soft" style="margin-top:14px">Scenariusz dzielisz na akty i wydarzenia. Do wydarzenia możesz przygotować przeciwników, a na sesji zaczniesz z nimi walkę jednym dotknięciem.</p>'}`;

    /* ---------- widok w sesji: grany scenariusz, a karty, walka i sklep są zawsze w pasku na dole ---------- */
    /* Mapa gracza: zbiór „odkryte”, klucz jak w staleM, wpis {n, o, r, x, y, zna: {badacz: {e: wydarzenie, które je dodało}}}. Gracz widzi tylko nazwę i opis stąd. */
    const odk = k => { const s = S.odkryte.get(k); if (s) return s; const m = miejsce(kluczM(k)) || {}; return { n: window.MAPA?.podp(m.n) || m.n || '', o: '', r: m.r || 'w', x: m.x ?? null, y: m.y ?? null, zna: {} }; };
    const odkryj = (k, ids, tak, e) => { const o = odk(k), q = { ...o.zna }; ids.forEach(i => tak ? q[i] ||= e ? { e } : {} : delete q[i]); save('odkryte', k, { ...o, zna: q }); };
    /* Odhaczone wydarzenie dodaje swoje miejsce obecnym, cofnięte zabiera tylko to, co samo dodało. */
    /* Wydarzenie z polem `mu`: jednym przyciskiem w sesji obecni poznają wszystkie aktualne ulubione miejsca. */
    const ulubL = () => (S.ulubione.get('mapa')?.l || []).filter(kluczM);
    const ulubW = e => { if (!e.mu) return ''; const l = ulubL(), trwa = proba || open(), ids = proba ? [] : grajacy().map(b => b.id), ma = ids.length && l.length && l.every(k => ids.every(i => odk(k).zna?.[i])), moje = !proba && l.some(k => Object.values(odk(k).zna || {}).some(z => z.e === e.id + '*')); return `<div class="chipy">${guzik('ulubG', e.id, ma ? '✓ Gracze mają na mapie ulubione miejsca' : `★ Dodaj graczom na mapę ulubione miejsca (${l.length})`, !trwa || ma || !l.length ? 'disabled' : '')}${trwa && moje ? guzik('ulubC', e.id, 'Cofnij', 'class="link"') : ''}</div>${trwa ? '' : '<p class="soft">Przycisk zadziała w trakcie sesji i doda miejsca obecnym postaciom.</p>'}`; };
    const odkryjW = (e, tak) => { if (!e.mg || !e.m || !kluczM(e.m)) return ''; const zna = odk(e.m).zna || {}; if (tak && !open()) return ' Miejsce nie trafiło na mapy, bo nie trwa sesja.'; const ids = tak ? grajacy().map(b => b.id).filter(i => !zna[i]) : Object.keys(zna).filter(i => zna[i].e === e.id); if (ids.length) odkryj(e.m, ids, tak, e.id); return tak && ids.length ? ` Na mapie graczy: ${odk(e.m).n}.` : ''; };
    const graczeM = k => { const s = staleM(k), o = odk(s), p = (f, t, tag) => `<label>${t}${tag ? `<textarea data-wpis="odkryte|${E(s)}|${f}" placeholder="Co wiedzą o tym miejscu">${E(o[f])}</textarea>` : `<input data-wpis="odkryte|${E(s)}|${f}" value="${E(o[f])}" maxlength="80" autocomplete="off">`}</label>`;
      return `<section id="gram"><h2>Dla graczy</h2><div class="pola" style="grid-template-columns:1fr">${p('o', 'Opis dla graczy', 1)}${p('n', 'Nazwa dla graczy')}</div>${badacze().length ? `<p style="margin-top:12px"><b>Kto zna to miejsce?</b> <span class="soft">Tylko te osoby widzą nazwę i opis${o.x == null ? ', na liście pod mapą, bo miejsce nie ma położenia' : ''}.</span></p><div class="chipy">${badacze().map(b => guzik('odkryj', s + '|' + b.id, zGr(b), `aria-pressed="${!!o.zna?.[b.id]}"`)).join('')}</div>` : ''}</section>`; };
    /* ---------- łupy przy wydarzeniu ----------
       Zbiór „lupy”, klucz to id wydarzenia: {l: [{id, n, o (opis, który zobaczy gracz), t (tylko dla Strażnika), q, dal: [{b, q}]}]}. Nazwa „4,60 $” to gotówka.
       Na karcie gracza przedmiot z opisem to „Nazwa | opis”; statystyki broni mają zawsze więcej kresek. */
    const lupyW = id => S.lupy.get(id)?.l || [], bezK = t => String(t || '').replace(/[[\]|]/g, '').replace(/\s+/g, ' ').trim(), kasaL = x => /^\d+([.,]\d{1,2})?\s*\$$/.test(bezK(x.n)) ? kwota(x.n) : 0;
    const zostalo = x => Math.max(0, (num(x.q) || 1) - (proba ? [] : x.dal || []).reduce((a, d) => a + num(d.q), 0));
    const maL = x => { const m = new Map(); (proba ? [] : x.dal || []).forEach(d => m.set(d.b, (m.get(d.b) || 0) + num(d.q))); return [...m].filter(([b]) => S.badacze.has(b)).map(([b, q]) => zwany(S.badacze.get(b)) + (q > 1 ? ` ×${q}` : '')).join(', '); };
    const lupySes = e => { const l = lupyW(e.id), g = grajacy(), kto = g.find(b => b.id === W.lupB) || (g.length === 1 ? g[0] : null); if (!l.length) return '';
      return `<div class="lupy"><h3>Łupy</h3>${g.length ? `<p class="soft">Wybierz, kto dostaje, potem naciskaj „Daj”.</p><div class="chipy" role="group" aria-label="Kto dostaje">${g.map(b => guzik('lupB', b.id, E(zwany(b)), `aria-pressed="${kto?.id === b.id}"`)).join('')}</div>` : '<p class="soft">Nie ma badaczy przy stole.</p>'}
        ${l.map(x => { const r = zostalo(x), ma = maL(x); return `<div class="wiersz ${r ? '' : 'wziety'}"><div>${E(x.n)}${num(x.q) > 1 && r ? ` <b>×${r}</b>` : ''}${x.o ? `<small>${E(x.o)}</small>` : ''}${x.t ? `<small class="tylko">Dla Ciebie: ${E(x.t)}</small>` : ''}${ma ? `<small><b>✓ ${E(ma)}</b></small>` : ''}</div>${guzik('lupD', `${e.id}|${x.id}`, r ? 'Daj' : 'Daj jeszcze', `aria-label="${r ? 'Daj' : 'Daj jeszcze'}: ${E(x.n)}"`)}</div>`; }).join('')}</div>`; };
    const lupyEd = e => { const l = lupyW(e.id); return zwin('lup' + e.id, `Łupy${l.length ? ` (${l.length})` : ''}`, `<h3>Łupy</h3><p class="soft">W sesji dasz je wybranemu bohaterowi jednym naciśnięciem. Gracz zobaczy nazwę i opis. Kwota, na przykład „4,60 $”, trafi do gotówki.</p>
        ${l.map((x, i) => `<div class="wiersz"><div>${E(x.n || 'Bez nazwy')}${num(x.q) > 1 ? ` <b>×${num(x.q)}</b>` : ''}${W.lupE !== x.id && x.o ? `<small>${E(x.o)}</small>` : ''}</div>${guzik('lupE', x.id, W.lupE === x.id ? 'Gotowe' : 'Popraw', `aria-label="${W.lupE === x.id ? 'Gotowe' : 'Popraw'}: ${E(x.n)}"`)}${guzik('lupU', `${e.id}|${x.id}`, '✕', `class="x" aria-label="Usuń z łupów: ${E(x.n)}"`)}</div>${W.lupE === x.id ? (o => `<div class="ed">${poleB('lupy', o, `l.${i}.n`, 'Nazwa', 'maxlength="120"')}${poleB('lupy', o, `l.${i}.q`, 'Liczba sztuk', 'inputmode="numeric" maxlength="4"')}${tekstB('lupy', o, `l.${i}.o`, 'Opis, który zobaczy gracz')}${tekstB('lupy', o, `l.${i}.t`, 'Tylko dla Ciebie')}</div>`)({ ...S.lupy.get(e.id), id: e.id }) : ''}`).join('')}
        <form class="pay" data-f="nowyL" data-v="${E(e.id)}" style="grid-template-columns:1fr auto">${val('nl' + e.id, 'Nowy przedmiot', 'maxlength="120"')}<button>Dodaj</button></form>`); };
    function naSesji(w, e, bez = '') {
      const q = wWyd(w, e.id), f = proba ? [] : all('walki').filter(x => x.wyd === e.id), tr = f.find(x => x.stan === 'trwa' || x.stan === 'start'), byla = f.some(x => x.stan === 'koniec');
      return `<div class="wyd ${e.zr ? 'zr' : ''}"><label class="tick"><input type="checkbox" data-a="zrob" data-v="${E(w.id)}|${E(e.id)}" ${e.zr ? 'checked' : ''}><span>${E(e.n || 'Bez nazwy')}</span></label>${e.zr && !tr ? '' : `<div class="sr">${gdzieKto(e, bez)}${ulubW(e)}${e.o ? `<p class="not">${E(e.o)}</p>` : ''}
        ${q.map(({ r, id, o }) => `<div class="wiersz"><div><a href="#${r}-${E(id)}">${E(o.n)}</a><small>${E(cechyP(o))}${num(o.pancerz) ? `, pancerz ${num(o.pancerz)}` : ''}${padl(id) ? '. Pokonany' : ''}</small>${atakiP(o) ? `<small>${E(atakiP(o))}</small>` : ''}</div></div>`).join('')}
        ${strachP(q.filter(x => x.r === 'potwory').map(x => x.id), 'e-' + e.id)}${lupySes(e)}
        ${tr ? guzik('go', 'w-' + tr.id, 'Wróć do walki', 'class="main"') : q.length ? guzik('walkaW', `${w.id}|${e.id}`, byla ? 'Rozpocznij walkę jeszcze raz' : 'Rozpocznij walkę', byla ? '' : 'class="main"') : ''}</div>`}</div>`;
    }
    /* ---------- przypinanie: wydarzenie ma pola m (miejsce) i kto (osoba z bazy NPC) ----------
       Gotowy punkt mapy zapisujemy po nazwie („p:Nazwa”), bo po poprawieniu opisu dostaje własny wpis i inny klucz. */
    const staleM = k => { if (!k) return ''; if (k[0] === 'p') return 'p:' + (miejsce(k)?.n || ''); const p = S.mapa.get(k.slice(1))?.p; return p ? 'p:' + p : k; };
    const kluczM = m => { if (!m) return ''; if (m[0] === 'w') return S.mapa.has(m.slice(1)) ? m : ''; const n = m.slice(2), o = all('mapa').find(o => o.p === n), i = o ? -1 : (window.MAPA?.punkty || []).findIndex(p => p[2] === n); return o ? 'w' + o.id : i < 0 ? '' : 'p' + i; };
    const opcjeM = m => `<option value="">Bez miejsca</option>${[['★ Ulubione', miejsca().filter(o => ulub(o.k))], ...RODZM().map(([r, t]) => [t, miejsca().filter(o => o.r === r && !ulub(o.k))])].filter(x => x[1].length).map(([t, l]) => `<optgroup label="${E(t)}">${l.map(o => `<option value="${E(staleM(o.k))}" ${m && kluczM(m) === o.k ? 'selected' : ''}>${E(o.n || 'Bez nazwy')}</option>`).join('')}</optgroup>`).join('')}`;
    const opcjeO = k => `<option value="">Bez osoby</option>${osoby().map(o => `<option value="${E(o.id)}" ${o.id === k ? 'selected' : ''}>${E(o.n || 'Bez nazwy')}</option>`).join('')}`;
    /* Wybór miejsca z listy: ulubione na górze, wyszukiwarka, filtr i gwiazdka przy każdym. Naciśnięcie wywołuje akcję ak z „v|klucz miejsca”. */
    const wyborM = (kl, napis_, ak, v, jest, stan) => { const ot = W.lm === kl, nz = o => window.MAPA?.podp(o.n) || o.n || 'Bez nazwy', w = o => `<div class="wiersz" data-nzm="${E([o.n, nz(o), o.adr].join(' '))}">${guzik('ulub', o.k, ulub(o.k) ? '★' : '☆', `class="gwz" aria-pressed="${ulub(o.k)}" aria-label="Ulubione: ${E(nz(o))}"`)}${guzik(ak, v + '|' + staleM(o.k), `<span>${E(nz(o))}</span><small>${jest(staleM(o.k)) ? stan : ''}</small>`, `class="wyb" aria-pressed="${!!jest(staleM(o.k))}"`)}</div>`;
      return `<div class="lm">${guzik('wyborM', kl, ot ? 'Zamknij listę miejsc' : napis_, `aria-expanded="${ot}"`)}${ot ? `<input id="szm" class="szukaj" data-d type="search" value="${E(D.szm)}" placeholder="Szukaj miejsca" aria-label="Szukaj miejsca" autocomplete="off"><div class="chipy">${guzik('lmU', '', '★ Tylko ulubione', `aria-pressed="${!!W.lmU}"`)}</div>${[['Ulubione', miejsca().filter(o => ulub(o.k))], ...(W.lmU ? [] : RODZM().map(([r, t]) => [t, miejsca().filter(o => o.r === r && !ulub(o.k))]))].map(([t, l]) => l.length ? `<div data-grm><h3>${t}</h3>${l.map(w).join('')}</div>` : W.lmU ? '<p class="soft">Nie masz jeszcze ulubionych miejsc.</p>' : '').join('')}<p class="soft" id="szm0" hidden>Nie ma takiego miejsca.</p>` : ''}</div>`; };
    const filtrM = () => { const p = document.getElementById('szm'); if (!p) return; const q = bezOg(p.value).trim(), l = [...document.querySelectorAll('[data-nzm]')]; l.forEach(e => { e.hidden = !!q && !bezOg(e.dataset.nzm).includes(q); }); document.querySelectorAll('[data-grm]').forEach(e => { e.hidden = !e.querySelector('[data-nzm]:not([hidden])'); }); document.getElementById('szm0').hidden = !l.length || l.some(e => !e.hidden); };
    const linkM = m => { const k = kluczM(m); return k ? `<a href="#m-${E(k)}" style="color:inherit">${E(miejsce(k).n || 'Bez nazwy')}</a>` : ''; };
    const linkO = id => S.npc.has(id) ? `<a href="#npc-${E(id)}" style="color:inherit">${E(S.npc.get(id).n || 'Bez nazwy')}</a>` : '';
    const gdzieKto = (e, bez) => { const l = [bez !== 'm' && linkM(e.m) && 'Miejsce: ' + linkM(e.m), bez !== 'kto' && linkO(e.kto) && 'Osoba: ' + linkO(e.kto)].filter(Boolean); return l.length ? `<p class="gdziek">${l.join('<br>')}</p>` : ''; };
    /* Na stronie miejsca albo osoby: w sesji wydarzenia z granego scenariusza do odhaczenia, poza sesją ze wszystkich scenariuszy. */
    function przypiete(f, pas) {
      const g = wSesjiN(), l = plany().filter(w => !g || w.gra).flatMap(w => (w.akty || []).flatMap(a => (a.wyd || []).filter(e => e[f] && pas(e[f])).map(e => ({ w, a, e })))).sort((x, y) => !!x.e.zr - !!y.e.zr);
      return l.length ? `<h2>Wydarzenia</h2>${l.map(({ w, a, e }) => g ? naSesji(w, e, f) : `<div class="wiersz"><div><a href="#w-${E(w.id)}">${E(e.n || 'Bez nazwy')}</a><small>${E([w.n, a.n].filter(Boolean).join(', '))}${e.zr ? '. Już było' : ''}</small></div></div>`).join('')}` : '';
    }

    /* ---------- wątki: otwarte sprawy na wiele sesji ----------
       Wpis {n, o, cel (scenariusz), zam, os: [id NPC], msc: [miejsca jak przy wydarzeniu], kro: [{id, n, o, od, by, sl}]}; by = wydarzyło się, sl = gracze usłyszeli, oba {s: numer sesji, d: dzień w grze}. */
    const watek = id => S.watki.has(id) ? { ...S.watki.get(id), id } : null, otwarteW = () => all('watki').filter(t => !t.zam).sort((a, z) => String(a.n || '').localeCompare(z.n || '', 'pl'));
    const liczW = t => { const k = t.kro || [], b = k.filter(x => x.by).length, u = k.filter(x => x.sl).length; return k.length ? `wydarzyło się ${b} z ${k.length}, usłyszeli ${u} z ${k.length}` : 'Jeszcze bez etapów'; };
    const wierszW = t => `<div class="wiersz"><div><a href="#t-${E(t.id)}">${E(t.n || 'Bez nazwy')}</a><small>${liczW(t)}</small></div></div>`;
    const watkiO = pas => { const l = otwarteW().filter(pas); return l.length ? `<h2>Wątki</h2>${l.map(wierszW).join('')}` : ''; };
    const kiedyW = x => typeof x === 'object' && x ? [num(x.s) && `sesja ${num(x.s)}`, x.d && napis(x.d, { day: 'numeric', month: 'long' })].filter(Boolean).join(', ') : '';
    function listaW() {
      const z = all('watki').filter(t => t.zam);
      return `<form class="pay" data-f="nowyW" style="grid-template-columns:1fr auto">${val('nwt', 'Nazwa wątku', 'maxlength="80"')}<button class="main">Nowy wątek</button></form>
        ${otwarteW().map(wierszW).join('') || '<p class="soft" style="margin-top:14px">Wątek to sprawa, która ciągnie się przez wiele sesji: plotki i zdarzenia, które z czasem doprowadzą do scenariusza.</p>'}
        ${z.length ? `<div data-gr="wat-z"><button class="dzial" data-a="dzial" data-v="wat-z">Zamknięte<span class="soft">${z.length}</span></button><div data-tr hidden>${z.map(wierszW).join('')}</div></div>` : ''}`;
    }
    function kartaW(t) {
      const kro = t.kro || [], v = E(t.id), cel = walka(t.cel)?.stan === 'plan' ? walka(t.cel) : null, os = (t.os || []).filter(id => S.npc.has(id)), ms = (t.msc || []).filter(kluczM);
      if (D.o_popr) return `<div class="pola" style="grid-template-columns:1fr">${poleB('watki', t, 'n', 'Nazwa', 'maxlength="80"')}${tekstB('watki', t, 'o', 'O co chodzi')}<label>Prowadzi do scenariusza<select data-pole="watki|${v}|cel"><option value="">Jeszcze nie wiadomo</option>${plany().map(w => `<option value="${E(w.id)}" ${w.id === t.cel ? 'selected' : ''}>${E(w.n || 'Bez nazwy')}</option>`).join('')}</select></label></div>
        <div class="chipy">${guzik('pokaz', 'popr', 'Gotowe', 'class="main"')}${guzik('zamW', t.id, t.zam ? 'Otwórz ponownie' : 'Zamknij wątek')}${guzik('usunW', t.id, 'Usuń', 'class="link neg"')}</div>`;
      return `${t.zam ? '<p><b>Wątek zamknięty</b></p>' : ''}${t.o ? `<p class="not">${E(t.o)}</p>` : ''}${cel ? `<p>Prowadzi do scenariusza: <a href="#w-${E(cel.id)}" style="color:inherit">${E(cel.n || 'Bez nazwy')}</a></p>` : ''}
        <div class="chipy">${guzik('pokaz', 'popr', 'Popraw wątek')}</div>
        <section><h2>Etapy i plotki</h2>${kro.map((k, i) => { const otw = W.kro === k.id, f = `kro.${i}`; return `<div class="wyd krok"><button class="tyt" data-a="krok" data-v="${E(k.id)}" aria-expanded="${otw}"><span>${E(k.n || 'Bez nazwy')}</span><small>${otw ? 'Schowaj' : 'Popraw'}</small></button><div class="sr">
          ${otw ? `${poleB('watki', t, f + '.n', 'Co się dzieje albo o czym się mówi', 'maxlength="160"')}${tekstB('watki', t, f + '.o', 'Szczegóły')}${poleB('watki', t, f + '.od', 'Od kogo to usłyszą', 'maxlength="120" list="odkogo"')}` : `${k.o ? `<p class="not">${E(k.o)}</p>` : ''}${k.od ? `<p>Od kogo: ${E(k.od)}</p>` : ''}`}
          <div class="chipy">${[['by', 'Wydarzyło się'], ['sl', 'Gracze usłyszeli']].map(([q, n]) => guzik('odhW', `${t.id}|${k.id}|${q}`, (k[q] ? '✓ ' : '') + n + (kiedyW(k[q]) ? `<small>${kiedyW(k[q])}</small>` : ''), `aria-pressed="${!!k[q]}"`)).join('')}</div>
          ${otw ? `<div class="row" style="justify-content:flex-start">${strzalki('krokRuch', `${t.id}|${i}`, 'Etap')}${guzik('usunKrok', `${t.id}|${i}`, 'Usuń etap', 'class="link neg"')}</div>` : ''}</div></div>`; }).join('')}
        <datalist id="odkogo">${osoby().map(o => `<option value="${E(o.n)}">`).join('')}</datalist>
        <form class="pay" data-f="nowyKrok" data-v="${v}" style="grid-template-columns:1fr auto">${val('nkr', 'Nowy etap albo plotka', 'maxlength="160"')}<button>Dodaj</button></form></section>
        <section><h2>Osoby i miejsca</h2>${os.map(id => `<div class="wiersz"><div>${linkO(id)}<small>${E(S.npc.get(id).kim)}</small></div>${guzik('odepnij', `${t.id}|os|${id}`, '✕', `class="x" aria-label="Odepnij: ${E(S.npc.get(id).n)}"`)}</div>`).join('')}${ms.map(m => `<div class="wiersz"><div>${linkM(m)}<small>Miejsce</small></div>${guzik('odepnij', `${t.id}|msc|${E(m)}`, '✕', `class="x" aria-label="Odepnij: ${E(miejsce(kluczM(m)).n)}"`)}</div>`).join('')}
        ${zwin('przyp', 'Przypnij osobę albo miejsce', `<form class="pay" data-f="przypnij" data-v="${v}" style="grid-template-columns:1fr"><label>Osoba<select id="p-os">${opcjeO()}</select></label><label>Miejsce<select id="p-msc">${opcjeM()}</select></label><button>Przypnij</button></form>`)}</section>`;
    }
    /* W sesji widać jedną część naraz: wstęp („w”) albo akt. w.akt pamięta wybraną; bez wyboru jest to wstęp, a gdy coś już się wydarzyło, pierwszy niezakończony akt. Reszta to lista pod spodem. */
    const zamA = a => !!a.zam || !!(a.wyd || []).length && a.wyd.every(e => e.zr);
    const terazA = w => { const l = w.akty || []; if (w.akt === 'w' && w.notatki || l.some(a => a.id === w.akt)) return w.akt; return w.notatki && !l.some(a => a.zam || (a.wyd || []).some(e => e.zr)) ? 'w' : (l.find(a => !zamA(a)) || l.at(-1))?.id || 'w'; };
    const nastA = (w, k) => { const l = w.akty || [], i = l.findIndex(a => a.id === k); return l.slice(i + 1).find(a => !zamA(a)) || l.slice(0, Math.max(0, i)).find(a => !zamA(a)); };
    function akty(w) {
      const l = w.akty || [], k = terazA(w), a = l.find(a => a.id === k), nz = x => x.n || `Akt ${l.indexOf(x) + 1}`, ile = x => { const e = x.wyd || []; return e.length ? `${e.filter(y => y.zr).length} z ${e.length}` : ''; }, n = nastA(w, k);
      const inne = [...(w.notatki && k !== 'w' ? [['w', 'Wstęp', '']] : []), ...l.filter(x => x.id !== k).map(x => [x.id, nz(x), zamA(x) ? 'zakończony' : ile(x)])];
      return `${a ? `<section class="akt" id="akt-teraz"><h2>${E(nz(a))}${ile(a) ? ` <small class="soft">${ile(a)}</small>` : ''}</h2>${a.o ? `<p class="not">${E(a.o)}</p>` : ''}${[...(a.wyd || [])].sort((x, y) => !!x.zr - !!y.zr).map(x => naSesji(w, x)).join('')}</section>` : w.notatki ? `<section class="akt" id="akt-teraz"><h2>Wstęp</h2><p class="not">${E(w.notatki)}</p></section>` : ''}
        ${n ? guzik('dalejA', `${w.id}|${k}|${n.id}`, `${a ? 'Zakończ akt i przejdź do: ' : 'Przejdź do: '}${E(nz(n))}`, `id="dalej-akt" style="margin-top:12px" ${!a || zamA(a) ? 'class="main"' : ''}`) : a && !zamA(a) ? guzik('dalejA', `${w.id}|${k}|`, 'Zakończ akt', 'id="dalej-akt" style="margin-top:12px"') : ''}
        ${inne.length ? `<section class="inneA"><h2>Pozostałe części</h2>${inne.map(([id, t, st]) => `<button data-a="akt" data-v="${E(w.id)}|${E(id)}" class="${st === 'zakończony' ? 'zam' : ''}"><span>${E(t)}</span><small>${st}</small></button>`).join('')}</section>` : ''}`;
    }
    /* ostatnie ruchy gotówki w tej sesji, tylko przy włączonym śledzeniu */
    const zmianyG = s => { const l = all('kasa').filter(x => x.s === s.id && S.badacze.has(x.b)).sort((a, z) => num(z.at) - num(a.at)); return zwin('zmg', `Ostatnie zmiany gotówki (${l.length})`, `<ul>${l.slice(0, 30).map(x => `<li><span>${E(zwany(S.badacze.get(x.b)))}<small>${[new Date(num(x.at)).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }), E(x.w)].filter(Boolean).join(', ')}</small></span><b class="${x.c < 0 ? 'neg' : ''}">${x.c > 0 ? '+' : ''}${zl(num(x.c))}</b></li>`).join('') || '<li class="soft">Jeszcze nic.</li>'}</ul>`); };
    /* Przeszukiwanie: jeden badacz widzi u siebie wybrane rzeczy drugiego. Pilnuje tego baza, a koniec sesji kończy podgląd. */
    const szP = t => { const m = t.match(/^(\d{1,4})\s*[×x]\s+(.+)$/i); return m && +m[1] ? [+m[1], m[2]] : [1, t]; }, zapP = (n, z) => n > 1 ? `${n} × ${z}` : duza(z), linP = t => String(t || '').split('\n').map(q => q.trim()).filter(Boolean), tenP = (t, z) => !/^\[.+\]$/.test(t) && szP(t)[1].toLowerCase() === z.toLowerCase();
    const wyjmijP = (t, z, q) => { const l = linP(t), i = l.findIndex(x => tenP(x, z) && szP(x)[0] >= q); if (i < 0) return null; const n = szP(l[i])[0] - q; l.splice(i, 1, ...(n ? [zapP(n, szP(l[i])[1])] : [])); return l.join('\n'); };
    const wlozP = (t, z, q, m) => { const l = linP(t), h = m ? l.findIndex(x => x.toLowerCase() === `[${m}]`.toLowerCase()) : -1, od = h + 1, kon = l.findIndex((x, i) => i >= od && /^\[.+\]$/.test(x)), i = l.findIndex((x, j) => j >= od && (kon < 0 || j < kon) && tenP(x, z)); i < 0 ? l.splice(od, 0, zapP(q, z)) : l.splice(i, 1, zapP(szP(l[i])[0] + q, szP(l[i])[1])); return l.join('\n'); };
    const przeA = s => all('przeszukanie').filter(p => p.s === s.id && S.badacze.has(p.kto) && S.badacze.has(p.czyj));
    const nazR = b => msc(b.items).map(m => [m.n, [...new Set(m.l.map(x => duza(szt(x)[1].split(' | ')[0].trim())))]]).filter(m => m[1].length);
    const przesz = s => { const a = przeA(s), g = grajacy(), p = W.prz ||= { czyj: '', kto: '', l: [] }, b = g.some(x => x.id === p.czyj) && S.badacze.get(p.czyj), im = i => E(zwany(S.badacze.get(i))), r = b ? nazR(b) : [], ile = r.flatMap(m => m[1]);
      const ch = (ak, w, l) => `<div class="chipy">${l.map(x => guzik(ak, x.id, E(zwany(x)), `type="button" aria-pressed="${w === x.id}"`)).join('')}</div>`;
      return zwin('przesz', `Przeszukiwanie${a.length ? ` (${a.length})` : ''}${(n => n ? `, zabrane: ${n}` : '')(a.reduce((q, x) => q + (x.w || []).length, 0))}`, `${a.map(x => `<div class="wiersz"><div><b>${im(x.kto)} ${(x.l || []).length ? 'może zabrać' : 'już nie przeszukuje'}: ${im(x.czyj)}</b><small>${E((x.l || []).join(', '))}</small></div><div class="row" style="flex-wrap:nowrap">${guzik('przZ', x.id, (x.l || []).length ? 'Zmień' : 'Wznów')}${(x.l || []).length ? guzik('przX', x.id, 'Zakończ') : ''}</div></div>${(x.w || []).map((w, i) => `<div class="wiersz wziete"><div>${im(x.kto)} ma teraz: ${w.q > 1 ? w.q + ' × ' : ''}${E(w.n.split(' | ')[0])}<small>Wzięte od: ${im(x.czyj)}${w.m ? ', ' + E(w.m) : ''}</small></div>${guzik('zwrocP', x.id + '|' + i, 'Cofnij')}</div>`).join('')}`).join('')}
        ${g.length < 2 ? '<p class="soft">Potrzeba co najmniej dwóch badaczy przy stole.</p>' : `<p style="margin-top:12px"><b>Kogo przeszukują?</b></p>${ch('przC', p.czyj, g)}${b ? `<p><b>Kto przeszukuje?</b></p>${ch('przK', p.kto, g.filter(x => x.id !== p.czyj))}<p><b>Co znajdzie?</b> <span class="soft">Bez pieniędzy.</span></p>${r.map(([n, l]) => `${n ? `<p class="soft">Schowek: ${E(n)}</p>` : ''}${l.map(x => `<label class="tick"><input type="checkbox" data-a="przP" data-v="${E(x)}" ${p.l.includes(x) ? 'checked' : ''}><span>${E(x)}</span></label>`).join('')}`).join('') || '<p class="soft">Nie ma żadnych przedmiotów.</p>'}<div class="chipy">${guzik('przW', '', ile.every(x => p.l.includes(x)) ? 'Odznacz wszystko' : 'Zaznacz wszystko')}${guzik('przU', '', 'Udostępnij', 'class="main"')}</div>` : ''}`}`); };
    /* Grany scenariusz na ekranie sesji; ten sam kod rysuje podgląd. */
    const ekranG = w => { const l = w ? wWyd(w, '') : []; return `<div class="chipy oboktab" role="group" aria-label="Co pokazać">${guzik('obok', 'a', 'Akty', `aria-pressed="${W.obok !== 'w'}"`)}${guzik('obok', 'w', `Wątki${otwarteW().length ? ` (${otwarteW().length})` : ''}`, `id="obokw" aria-pressed="${W.obok === 'w'}"`)}</div><div class="obok ${W.obok === 'w' ? 'wat' : ''}"><div class="oba">${w ? `${akty(w)}
        ${l.length ? `<section><h2>Pod ręką</h2><p>${l.map(({ r, id, o }) => `<a href="#${r}-${E(id)}" style="color:inherit">${E(o.n)}</a>${padl(id) ? ' (pokonany)' : ''}`).join(', ')}</p>${strachP(l.filter(x => x.r === 'potwory').map(x => x.id), 'r')}</section>` : ''}<p style="margin-top:14px"><a href="#w-${E(w.id)}" style="color:inherit">Popraw scenariusz</a></p>` : ''}</div><div class="obw"><section class="akt"><h2>Wątki</h2>${otwarteW().map(wierszW).join('') || '<p class="soft">Nie ma otwartych wątków.</p>'}<p style="margin-top:14px"><a href="#watki" style="color:inherit">Wszystkie wątki</a></p></section></div></div>`; };
    /* ---------- podgląd scenariusza poza sesją ----------
       Ten sam ekran co w sesji, ale na czystej kopii: postęp żyje tylko w W.podg, a akcje i formularze są podmienione, więc nic nie trafia do bazy. */
    let proba = false;
    const wPodg = id => { if (W.podg?.id !== id) W.podg = { id, akt: undefined, zr: [], zam: [] }; const w = walka(id), g = W.podg; return { ...w, akt: g.akt, akty: (w.akty || []).map(a => ({ ...a, zam: g.zam.includes(a.id), wyd: (a.wyd || []).map(e => ({ ...e, zr: g.zr.includes(e.id) })) })) }; };
    const PODGA = { akt: 'podA', dalejA: 'podD', zrob: 'podZ', walkaW: 'podW', obok: 'obok', strz: 'strz', strzB: 'strzB', pp: 'pp', lupB: 'lupB' };
    function podglad(w) {
      const v = wPodg(w.id); let h; proba = true; try { h = ekranG(v); } finally { proba = false; }
      h = h.replace(/data-a="(\w+)"/g, (_, a) => `data-a="${PODGA[a] || 'podN'}"`).replace(/data-f="\w+"/g, 'data-f="podN"');
      return `<div class="podg"><p><b>Podgląd.</b> Tak zobaczysz scenariusz w trakcie sesji. Możesz wszystko naciskać, nic się tu nie zapisuje.</p>${guzik('podO', w.id, 'Od początku')}</div>${v.notatki || v.akty.length ? '' : '<p class="soft">Scenariusz jest jeszcze pusty.</p>'}${h}${(w.nagr || '').trim() ? `<section><h2>Nagrody</h2><p class="soft">Pojawią się na końcu sesji.</p><p class="not">${E(w.nagr)}</p></section>` : ''}`;
    }
    function sesja() {
      const s = open(), tr = all('walki').filter(w => w.stan === 'trwa' || w.stan === 'start').sort((a, z) => num(z.at) - num(a.at)), g0 = grana(), wAkcie = g0 && (g0.akty || []).find(a => a.id === terazA(g0))?.wyd || [], trH = tr.filter(w => !s || W.obok === 'w' || !wAkcie.some(e => e.id === w.wyd)).map(w => `<div class="sess row"><span><b>${E(w.n || 'Walka')}</b> <span class="soft">${w.stan === 'trwa' ? 'runda ' + num(w.runda) : 'ustawianie'}</span></span>${guzik('go', 'w-' + w.id, 'Wróć do walki', 'class="main"')}</div>`).join('');
      if (!s) return `<p>Żadna sesja nie trwa. Gdy ją zaczniesz, znajdziesz tu grany scenariusz, karty graczy, walkę i sklep.</p><button id="start" class="main" data-a="nowa">Nowa sesja</button>${trH}<p style="margin-top:20px"><a href="#sesje" style="color:inherit">Poprzednie sesje</a></p>`;
      const w = grana(), pl = plany();
      return `<div class="sklad">${grajacy().map(b => `<a href="#b-${E(b.id)}"><b>${E(zwany(b))}</b>${calosc(b) ? `<span>${E(b.name)}</span>` : ''}<span class="soft">${E(b.player || 'Bez gracza')}</span><span>PW ${num(b.hp)}/${num(b.hpM)}</span><span>Poczyt. ${num(b.san)}</span>${rany(b).map(t => `<span class="neg">${t}</span>`).join('')}</a>`).join('')}</div><div class="chipy" style="margin:14px 0 0">${guzik('go', 'kalendarz', 'Kalendarz', 'id="kalend"')}</div>${window.WSPOLNA ? `<label class="tick" style="margin-top:10px"><input type="checkbox" id="gots" data-a="gotS" ${S.gotowka.get(s.id)?.wl ? 'checked' : ''}><span>Gotówka śledzona w aplikacji<small class="soft" style="display:block">Gracze sami zapisują wydatki i wpływy</small></span></label>${S.gotowka.get(s.id)?.wl ? zmianyG(s) : ''}${przesz(s)}` : ''}${trH}
        ${przygS(s)}${zaczete(s) ? `${pl.length ? `<label style="margin-top:14px">Grany scenariusz<select data-gram><option value="">Bez scenariusza</option>${pl.map(x => `<option value="${E(x.id)}" ${x.gra ? 'selected' : ''}>${E(x.n || 'Bez nazwy')}</option>`).join('')}</select></label>` : '<p style="margin-top:14px">Nie masz jeszcze scenariusza. <a href="#scenariusze" style="color:inherit">Przygotuj scenariusz</a></p>'}
        ${ekranG(w)}` : ''}
        <section><h2>Notatki z sesji ${num(s.no)}</h2><textarea id="n-${E(s.id)}" data-sn="${E(s.id)}" aria-label="Co się wydarzyło">${E(s.note)}</textarea>
        <div class="row" style="justify-content:flex-start;margin-top:12px">${guzik('rozlicz', '', 'Zakończ sesję', 'id="end"')}<a href="#mapa" style="color:inherit">Mapa Nowego Jorku</a><a href="#sesje" style="color:inherit">Poprzednie sesje</a></div></section>`;
    }
    const opisP = o => o.typ ? `losuje osoby: ${opisT0(o)}` : [bezCiala(o) ? `MOC ${num(o.MOC)}` : num(o.pw) || wzorPW(o) ? `Wytrz. ${pwOf(o)}` : 'bez statystyk, Wytrz. 10', num(o.ZR) && `ZR ${num(o.ZR)}`, num(o.pancerz) && `pancerz ${num(o.pancerz)}`].filter(Boolean).join(', ');
    function przygotuj(w) {
      const sk = skl(w), reszta = ['potwory', 'npc'].flatMap(r => poNazwie(r).filter(o => !sk.some(x => x.r === r && x.id === o.id)).map(o => ({ r, o })));
      return `<div class="pola">${poleB('walki', w, 'n', 'Nazwa walki', 'maxlength="80"')}</div>
        ${w.stan === 'start' ? `<section><h2>Kto walczy</h2><div class="chipy">${grajacy().map(b => `<button data-a="walczy" data-v="${E(w.id)}|${E(b.id)}" aria-pressed="${(w.gracze || []).includes(b.id)}">${(w.gracze || []).includes(b.id) ? '✓ ' : ''}${E(b.name)}</button>`).join('') || '<p class="soft">Nie ma badaczy przy stole.</p>'}</div></section>` : ''}
        <section><h2>Przeciwnicy pod ręką</h2><p class="soft">Liczba mówi, ilu zaczyna walkę. Reszta czeka i dołączysz ją jednym dotknięciem.</p>
        ${sk.map(x => { const o = S[x.r].get(x.id), v = `${w.id}|${x.r}|${x.id}|`; if (o.przyg) return `<div class="wiersz"><div><a href="#${x.r}-${E(x.id)}">${E(o.n)}</a><small>${E(cechyP(o))}${padl(x.id) ? '. Pokonany wcześniej' : ''}</small></div>${guzik('ileP', v + (num(x.ile) ? '-1' : '1'), num(x.ile) ? '✓ Walczy' : 'Czeka', `aria-pressed="${!!num(x.ile)}" class="here" style="width:auto" aria-label="${E(o.n)}: ${num(x.ile) ? 'walczy' : 'czeka'}"`)}${o.przyg === w.id ? guzik('usunK', `${x.r}|${x.id}`, '✕', `class="x" aria-label="Usuń z walki: ${E(o.n)}"`) : ''}</div>`; return `<div class="wiersz"><div>${E(o.n)}<small>${opisP(o)}</small></div>${guzik('ileP', v + '-1', '−', `aria-label="${E(o.n)}, minus 1"`)}<b class="ile">${num(x.ile)}</b>${guzik('ileP', v + '1', '+', `aria-label="${E(o.n)}, plus 1"`)}${guzik('bezP', v, '✕', `class="x" aria-label="Usuń z walki: ${E(o.n)}"`)}</div>`; }).join('') || '<p style="margin-top:8px">Dodaj kogoś z bazy poniżej.</p>'}${wSesjiN() ? strachP(sk.filter(x => x.r === 'potwory' && num(x.ile)).map(x => x.id), 'p') : ''}</section>
        <div class="row" style="justify-content:flex-start;margin-top:14px">${guzik('rusz', w.id, 'Rozpocznij walkę', 'class="main" id="rusz"')}${guzik('usunWalke', w.id, 'Porzuć', 'class="link neg"')}</div>
        <section><h2>Dodaj z bazy</h2>${reszta.length > 5 ? szukaj('Szukaj potwora albo NPC') : ''}${grupy(reszta, grupaN, ({ r, o }) => `<div class="wiersz" data-nz="${E(o.n + ' ' + (o.kim || ''))}"><div>${E(o.n)}<small>${r === 'npc' && !o.typ ? 'NPC, ' : ''}${opisP(o)}</small></div>${o.typ ? guzik('dod', 'npc|' + o.id, 'Dodaj', `aria-expanded="${W.dod === 'npc|' + o.id}" aria-label="Losuj: ${E(o.n)}"`) : guzik('ileP', `${w.id}|${r}|${o.id}|1`, 'Dodaj')}</div>${o.typ ? ileOsob(w, o) : ''}`) || '<p class="soft">Wszystko z bazy jest już na liście albo baza jest pusta. <a href="#baza" style="color:inherit">Otwórz bazę</a></p>'}</section>
        <section><h2>Notatki do sceny</h2><textarea data-pole="walki|${E(w.id)}|notatki" aria-label="Notatki do sceny">${E(w.notatki)}</textarea></section>`;
    }
    const UMW = /^(Unik|Walka wręcz|Broń palna|Rzucanie)/;
    /* ---------- przebieg ataku: atak, cel, obrona, obrażenia (kolejność ustalił Paweł) ---------- */
    const PALNA = /pistolet|rewolwer|karabin|strzelb|obrzyn|derringer|broń palna/i, PIESCI = 'Walka wręcz (bijatyka)';
    const umA = a => a.um || polaB(statB(a.n || ''))[0] || (PALNA.test(a.n) ? 'Broń palna' : '');
    /* Czym można się obronić: przed strzałem niczym, przed rzuconą rzeczą tylko unikiem. */
    const obrony = a => { const um = umA(a); return !um || /^Walka/.test(um) ? ['k', 'u'] : /^Rzucanie/.test(um) ? ['u'] : []; };
    const moU = u => { const o = wzor(u); return u.r === 'badacze' ? o?.db || '0' : o ? moOf(o) : '0'; };
    const wrecz = l => l.filter(a => obrony(a).includes('k'));
    /* Tylko to, co postać ma. Człowiek bez wpisanego ataku wręcz bije się pięściami. */
    function atakiU(u) {
      if (u.r === 'badacze') return bronieB(u);
      const l = (wzor(u)?.ataki || []).filter(a => a.n || a.o);
      return (u.r === 'potwory' ? l.length : wrecz(l).length) ? l : [...l, { n: 'Pięści i kopniaki', v: num(wzor(u)?.ataki?.[0]?.v) || BAZOWE[PIESCI], o: '1K3+MO', um: PIESCI }];
    }
    const wreczU = u => u.r === 'badacze' ? szansa(u, PIESCI) : num(wrecz(atakiU(u))[0]?.v) || BAZOWE[PIESCI];
    const unikU = u => num(u.r === 'badacze' ? wzor(u)?.skills?.find(x => x.n === 'Unik')?.v : wzor(u)?.unik) || Math.floor(num(u.ini) / 2);
    const wybrany = u => { const p = W.at; return p?.k !== u.k ? null : p.i === 'wl' ? { n: (D.wln || '').trim() || 'Atak niestandardowy', o: (D.wlo || '').trim(), v: num(D.wlv), um: p.palna ? 'Broń palna' : PIESCI } : atakiU(u)[p.i]; };
    const traciPW = (w, u) => { const p = W.at, kto = p.obr === 'k' ? p.kto : 'cel'; return kto === 'ja' ? u : kto === 'cel' ? w.ucz.find(x => x.k === p.cel) : null; };
    /* Czym zadano obrażenia: przy udanym kontrataku bije broń celu. */
    const czym = (w, u) => { const c = w.ucz.find(x => x.k === W.at.cel), t = traciPW(w, u); return !t ? [] : t === u ? wrecz(atakiU(c)).map(a => ({ a, u: c })) : [{ a: wybrany(u), u }]; };
    /* Przewaga liczebna: kto w tej rundzie bronił się już tyle razy, ile ma ataków, przed następnym atakiem wręcz ma gorzej (atakujący rzuca z kością premiową). Bóstw to nie dotyczy.
       u.ob = { r: runda, l: [ataki, przed którymi się bronił] }; bieżący atak się nie liczy. Przy losowej liczbie ataków (np. 1K6+2) przyjęta jest najmniejsza. */
    const obronil = (w, u, bez) => u.ob?.r === num(w.runda) ? u.ob.l.filter(x => x !== bez).length : 0;
    const ileAtk = u => { const t = String(wzor(u)?.ileAtakow || ''), m = /(\d+)\s*[kKdD]\s*\d+(?:\s*\+\s*(\d+))?/.exec(t); return Math.max(1, m ? num(m[1]) + num(m[2]) : num(/\d+/.exec(t)?.[0])); };
    const przewaga = (w, a, c) => obrony(a).includes('k') && !/^bóstwo/i.test(wzor(c)?.kim || '') && obronil(w, c, W.at?.nr) >= ileAtk(c);
    const zapiszOb = (w, kk, jest) => { const u = w.ucz.find(x => x.k === kk); if (!u) return; const l = (u.ob?.r === num(w.runda) ? u.ob.l : []).filter(x => x !== W.at.nr); zmienU(w.id, kk, { ob: { r: num(w.runda), l: jest ? [...l, W.at.nr] : l } }); };
    /* Atakujący duch traci zawsze 2K10, choćby sam zabierał więcej (Księga Strażnika, str. 333). */
    const kosciM = (a, kto) => kto === 'ja' ? '2K10' : a.o || '2K10';
    function przebieg(w, u, v) {
      const l = atakiU(u), p = W.at?.k === u.k ? W.at : null, a = p && wybrany(u), wcis = x => `aria-pressed="${!!x}"`;
      let h = `<div><h3>Atak</h3><div class="chipy">${l.map((x, i) => guzik('atak', `${v}|${i}`, `${E(x.n || 'Atak')}${x.moc ? '' : ` ${num(x.v)}%`}<small>${x.moc ? `test MOC ${mocU(u)}, strata ${E(x.o)}` : E(x.o)}${x.am ? `, naboje: ${ileNaboi(u, x.am)}` : ''}</small>`, wcis(p?.i === i))).join('')}${guzik('atak', v + '|wl', 'Atak niestandardowy', wcis(p?.i === 'wl'))}</div>`;
      if (!a) return h + '</div>';
      if (p.i === 'wl') h += `<div class="rzad wlasny">${val('wln', 'Nazwa, np. krzesło', 'maxlength="60"')}${val('wlo', 'Obrażenia, np. 1K6', 'maxlength="40"')}${val('wlv', 'Szansa %', 'inputmode="numeric" maxlength="3"')}${guzik('atPalna', '', 'To broń palna', wcis(p.palna))}</div>`;
      else if (a.moc) h += '<p class="soft">Przeciwstawny test MOC. Przegrany traci MOC na stałe.</p>';
      else h += `<p class="soft">Szansa ${progi(a.v)}${a.um ? `, ${E(a.um)}` : ''}.${a.zaw ? ` Zacina się przy wyniku ${a.zaw}${a.zaw < 100 ? ' i wyższym' : ''}.` : ''}</p>`;
      const inni = kolej(w).filter(x => x.k !== u.k && (dziala(x) || x.k === p.cel)), wr = inni.filter(x => !!strona(x) !== !!strona(u)), so = inni.filter(x => !!strona(x) === !!strona(u)), cel = inni.find(x => x.k === p.cel);
      const kto = q => q.map(x => guzik('cel', x.k, `${E(nazwaU(x))}<small>${a.moc ? (mocU(x) ? 'MOC ' + mocU(x) : 'bez MOC') : pwU(x).join('/')}${!a.moc && przewaga(w, a, x) ? ', kość premiowa' : ''}</small>`, `${wcis(x === cel)} class="${STR[strona(x)]}"`)).join(''), wid = inni.length <= 6 || !wr.length || p.so || so.includes(cel);
      h += `<h3>Kogo atakuje</h3><div class="chipy cele">${kto(wr)}${wid ? kto(so) : so.length ? guzik('sojusz', '', `Sojusznicy (${so.length})`) : ''}</div>`;
      if (!cel) return h + '</div>';
      if (a.moc) { const t = p.kto === 'ja' ? u : p.kto === 'cel' ? cel : null;
        return h + `<h3>Kto przegrał test MOC</h3><div class="chipy">${[['cel', cel], ['ja', u]].map(([q, x]) => guzik('traci', q, `${E(nazwaU(x))}<small>MOC ${progi(mocU(x))}</small>`, `${wcis(p.kto === q)} class="${STR[strona(x)]}"`)).join('')}</div>
        ${t ? `<h3>Utrata MOC: ${E(nazwaU(t))}</h3><form class="rzad" data-f="zadajM" data-v="${E(v)}"><input id="obr" data-d value="${E(D.obr)}" placeholder="wynik ${E(kosciM(a, p.kto))}" aria-label="Ile MOC traci" autocomplete="off"><button class="main">Zapisz</button></form>` : ''}
        <div class="rzad">${guzik('atRzutM', v, 'Rzuć testy w aplikacji', 'class="link"')}${t ? guzik('atObrM', v, `Rzuć ${E(kosciM(a, p.kto))}`, 'class="link"') : ''}</div>${p.wyn ? `<p class="wynik" role="status">${p.wyn}</p>` : ''}</div>`; }
      const ob = obrony(a);
      if (przewaga(w, a, cel)) h += `<p class="premia"><b>Atak z kością premiową.</b> ${E(nazwaU(cel))} w tej rundzie już się bronił${ileAtk(cel) > 1 ? ` (obrony: ${obronil(w, cel, p.nr)}, ataki na rundę: ${ileAtk(cel)})` : ''}.</p>`;
      if (ob.length) h += `<h3>Obrona: ${E(nazwaU(cel))}</h3><div class="chipy">${ob.includes('k') ? guzik('obrona', 'k', `Kontratak<small>${progi(wreczU(cel))}</small>`, wcis(p.obr === 'k')) : ''}${guzik('obrona', 'u', `Unik<small>${progi(unikU(cel))}</small>`, wcis(p.obr === 'u'))}</div>`;
      if (p.obr === 'k') h += `<h3>Kto traci PW</h3><div class="chipy">${[['cel', cel], ['ja', u]].map(([q, x]) => guzik('traci', q, E(nazwaU(x)), `${wcis(p.kto === q)} class="${STR[strona(x)]}"`)).join('')}</div>`;
      const t = traciPW(w, u), cz = czym(w, u).filter(x => x.a?.o), pan = t && t.r !== 'badacze' && num(wzor(t)?.pancerz);
      return h + `<h3>Obrażenia${t ? ': ' + E(nazwaU(t)) : ''}</h3>${cz.length ? `<p class="soft">${cz.map(x => `${E(x.a.n)}: ${E(x.a.o)}${/MO/i.test(x.a.o) ? `, MO ${E(moU(x.u))}` : ''}`).join('. ')}.${pan ? ` Pancerz ${pan} odejmie się sam.` : ''}</p>` : ''}
        <form class="rzad" data-f="zadaj" data-v="${E(v)}">${`<input id="obr" data-d value="${E(D.obr)}" placeholder="np. 4" aria-label="Ile obrażeń" autocomplete="off">`}<button class="main">Zadaj</button>${p.obr ? guzik('bezObr', '', 'Bez obrażeń', 'type="button"') : ''}${pan ? guzik('bezPan', v, 'Bez pancerza', 'type="button"') : ''}</form>
        <div class="rzad">${guzik('atRzut', v, 'Rzuć testy w aplikacji', 'class="link"')}${cz.map((x, i) => guzik('atObr', `${v}|${i}`, cz.length > 1 ? `Rzuć: ${E(x.a.n)}` : 'Rzuć obrażenia', 'class="link"')).join('')}</div>${p.wyn ? `<p class="wynik" role="status">${p.wyn}</p>` : ''}</div>`;
    }
    function inicjatywa(w, u, v) {
      return `<div class="inic"><div class="row"><span>${u.prz ? 'Przerzut z kością premiową' : `Inicjatywa, ${cechaU(u)} ${progi(u.ini)}`}</span>${guzik('iniR', v, 'Rzuć w aplikacji', `class="link" aria-label="Rzuć na inicjatywę: ${E(nazwaU(u))}"`)}</div>${poziomy('iniP', v, u.prz ? -1 : poziomI(u), 'Inicjatywa, ' + nazwaU(u))}</div>`;
    }
    const STR = ['wrog', 'sprzym', 'gracz'];
    const straszni = w => { const l = []; for (const x of w.ucz || []) { const g = x.r === 'potwory' && gatunek(x.id); if (g && !l.some(tenSam(g))) l.push(g); } return l; };
    /* Jeden rodzaj istoty w walce jest wybrany od razu; przy kilku trzeba wskazać. */
    const ktoreg = w => { const l = straszni(w); return D.sod || (l.length === 1 ? l[0].i : l.length ? '' : '-'); };
    const ktoStraszy = (w, u) => { const l = straszni(w), v = ktoreg(w); return l.length ? `<select id="sod" data-d aria-label="Przez kogo">${l.length > 1 ? `<option value="">Przez kogo?</option>` : ''}${l.map(g => { const t = (tj(u.id).tarcze || []).find(tenSam(g)); return `<option value="${E(g.i)}" ${v === g.i ? 'selected' : ''}>${E(g.n)}${tarS(t) ? ` (tarcza ${opisT(t)})` : ''}</option>`; }).join('')}<option value="-" ${v === '-' ? 'selected' : ''}>inna przyczyna</option></select>` : ''; };
    function wiersz(w, u) {
      const o = wzor(u), b = u.r === 'badacze', [hp, m] = pwU(u), otw = W.otw === u.k, v = w.id + '|' + u.k, d = b && doba(u.id);
      const znaki = [u.poza && 'poza walką', ...(b ? rany(o) : [hp <= 0 && 'pokonany', hp > 0 && u.ciezka && 'ciężka rana']), d?.zle && 'stracił 1/5 Poczytalności', obronil(w, u) && 'obrony w rundzie: ' + obronil(w, u), u.st].filter(Boolean);
      const szcz = !otw ? '' : `<div class="wiecej">
        ${w.stan === 'trwa' ? przebieg(w, u, v) : ''}
        ${b && o ? `<div class="rzad">${guzik('san', u.k, 'Rzut na Poczytalność', `aria-expanded="${W.san === u.k}"`)}</div>${W.san === u.k ? `<form class="rzad" data-f="strach" data-v="${E(v)}">${ktoStraszy(w, u)}${ktoreg(w) === '-' ? '' : poziomyP()}${poleP('sn', S.potwory.get(ktoreg(w))?.poczyt)}<button class="main">Zapisz</button></form>` : ''}<p>MO <b>${E(o.db || '0')}</b>. <a href="#b-${E(u.id)}" style="color:inherit">Otwórz kartę</a></p><p class="soft">${(o.skills || []).filter(x => UMW.test(x.n)).map(x => `${E(x.n)} ${num(x.v)}`).join(', ')}</p>` : ''}
        ${!b && o ? `<p>${rodzajP(o) ? `<b>${E(rodzajP(o))}</b>. ` : ''}${num(o.pancerz) ? `Pancerz <b>${num(o.pancerz)}</b>, ` : ''}${num(o.unik) ? `Unik <b>${num(o.unik)}</b>, ` : ''}${bezCiala(o) ? `MOC <b>${mocU(u)}</b>` : `MO <b>${E(moOf(o))}</b>${u.moc != null ? `, MOC <b>${mocU(u)}</b> (było ${num(o.MOC)})` : ''}`}${o.ruch ? `, Ruch <b>${E(o.ruch)}</b>` : ''}${o.poczyt ? `, utrata Poczytalności <b>${E(o.poczyt)}</b>` : ''}${o.ileAtakow ? `, ataki na rundę: <b>${E(o.ileAtakow)}</b>` : ''}</p>
          ${u.r === 'potwory' ? strachP([u.id], 'f') : ''}${o.umiej || o.moce ? `<p class="soft" style="white-space:pre-wrap">${E([o.umiej, o.moce].filter(Boolean).join('\n'))}</p>` : ''}<p><a href="#${u.r}-${E(u.id)}" style="color:inherit">Otwórz kartę</a></p>` : ''}
        <label>Uwagi<input data-ust="${E(v)}" value="${E(u.st)}" maxlength="80" placeholder="np. przewrócony, przyparty do ściany" autocomplete="off"></label>
        <div class="rzad"><label style="width:110px">${cechaU(u)}<input data-zr="${E(v)}" value="${num(u.ini)}" inputmode="numeric" maxlength="3" aria-label="${cechaU(u)}: ${E(nazwaU(u))}"></label>${guzik('bron', v, u.bron === 'plan' ? 'Broń palna: od następnej rundy' : 'Broń palna gotowa', `aria-pressed="${!!u.bron}" class="here" style="width:auto"`)}${b ? '' : guzik('stronaU', v, swoj(u) ? 'Zmień na wroga' : 'Zmień na sprzymierzeńca', 'data-strona')}${obronil(w, u) ? guzik('zerujOb', v, 'Wyzeruj obrony') : ''}${guzik('poza', v, u.poza ? 'Wraca do walki' : 'Poza walką')}${guzik('usunU', v, 'Usuń z listy', 'class="link neg"')}</div></div>`;
      const f = faza(w), teraz = !f && w.tura === u.k; return `<div class="ucz ${STR[strona(u)]} ${teraz ? 'teraz' : ''} ${dziala(u) ? '' : 'poza'}" id="u-${E(u.k)}"><div class="gora"><button class="zr" data-a="ini" data-v="${E(u.k)}" aria-expanded="${W.ini === u.k}" aria-pressed="${poziomI(u) >= 0 && !u.prz}" aria-label="${cechaU(u)} ${num(u.ini)}, ${E(nazwaU(u))}: zaznacz wynik rzutu">${num(u.ini)}${cechaU(u) === 'MOC' ? '<small>MOC</small>' : ''}<small>${u.prz ? 'przerzut?' : poziomI(u) >= 0 ? KROTKO[poziomI(u)] : 'rzut?'}</small></button><button class="kto" data-a="otw" data-v="${E(u.k)}" aria-expanded="${otw}">${E(nazwaU(u))}<small>${teraz ? 'Teraz działa. ' : ''}${poziomI(u) >= 0 && num(u.rz) ? `Rzut ${num(u.rz)}. ` : ''}${u.prz ? 'Przerzut z kością premiową, naciśnij ZR. ' : ''}${u.bron === 'tak' ? 'Broń gotowa, kość premiowa. ' : u.bron ? 'Wyjmuje broń. ' : ''}${u.info ? E(u.info) + ' ' : ''}${otw ? 'Zwiń' : 'Rozwiń'}</small></button><button class="pw ${hp <= m / 2 ? 'neg' : ''}" data-a="pw" data-v="${E(u.k)}" aria-expanded="${W.pw === u.k}" aria-label="${duch(u) ? 'MOC' : 'Punkty Wytrzymałości'}, ${E(nazwaU(u))}: ${hp} z ${m}, zmień">${hp}/${m}${duch(u) ? '<small>MOC</small>' : ''}</button></div>${W.pw === u.k ? `<form class="rzad zmpw" data-f="pw" data-v="${E(v)}">${b ? [['pwn', 'Wytrz.', 'Nowa liczba PW'], ['psn', 'Poczyt.', 'Nowa Poczytalność'], ['pln', 'Szczęście', 'Nowe Szczęście']].map(([p, t, a]) => `<label class="trzy">${t}<input id="${p}" data-d value="${E(D[p])}" inputmode="numeric" maxlength="3" aria-label="${a}"></label>`).join('') : `<input id="pwn" data-d value="${E(D.pwn)}" inputmode="numeric" maxlength="3" aria-label="Nowa liczba ${duch(u) ? 'MOC' : 'PW'}">`}<button class="main">Zapisz</button>${b ? (o ? ranyG({ ...o, id: u.id }) : '') : duch(u) ? '' : guzik('ciezka', v, 'Ciężka rana', `type="button" aria-pressed="${!!u.ciezka}"`)}</form>` : ''}${b && o ? `<div class="psz">${guzik('pw', u.k + '|psn', `Poczytalność <b>${num(o.san)}</b>`, `aria-label="Poczytalność, ${E(nazwaU(u))}: ${num(o.san)}, zmień"`)}${guzik('pw', u.k + '|pln', `Szczęście <b>${num(o.luck)}</b>`, `aria-label="Szczęście, ${E(nazwaU(u))}: ${num(o.luck)}, zmień"`)}</div>` : ''}<span class="znak str">${['Wróg', 'Sprzymierzeniec', 'Gracz'][strona(u)]}</span>${znaki.map(z => `<span class="znak">${E(z)}</span>`).join('')}${b && o ? pytaU({ ...o, id: u.id }) : ''}${W.ini === u.k ? inicjatywa(w, u, v) : ''}${szcz}</div>`;
    }
    function dolacz(w) {
      const sk = skl(w).filter(x => !S[x.r].get(x.id).przyg || !w.ucz.some(u => u.id === x.id)), inni = ['potwory', 'npc'].flatMap(r => poNazwie(r).filter(o => !sk.some(x => x.r === r && x.id === o.id)).map(o => ({ r, id: o.id })));
      const wier = (r, id) => { const o = { ...S[r].get(id), id }; return `<div class="wiersz" data-nz="${E(o.n + ' ' + (o.kim || ''))}"><div>${E(o.n)}<small>${opisP(o)}</small></div>${o.typ ? guzik('dod', 'npc|' + id, 'Dołącz', `aria-expanded="${W.dod === 'npc|' + id}" aria-label="Losuj: ${E(o.n)}"`) : guzik('dolP', `${w.id}|${r}|${id}`, 'Dołącz')}</div>${o.typ ? ileOsob(w, o) : ''}`; };
      const g = grajacy().filter(b => !w.ucz.some(u => u.r === 'badacze' && u.id === b.id));
      return `<section><h2>Dołącz do walki</h2>${g.map(b => `<div class="wiersz"><div>${E(b.name)}<small>Badacz</small></div>${guzik('dolP', `${w.id}|badacze|${b.id}`, 'Dołącz')}</div>`).join('')}
        ${sk.length ? `<h3>Pod ręką</h3>${sk.map(x => wier(x.r, x.id)).join('')}` : ''}${inni.length ? `<h3>Z bazy</h3>${inni.length > 5 ? szukaj('Szukaj potwora albo NPC') : ''}${grupy(inni, grupaN, x => wier(x.r, x.id))}` : ''}
        <h3>Spoza bazy</h3><form class="pay" data-f="spoza" data-w="${E(w.id)}" style="grid-template-columns:1fr 80px 80px">${val('sbn', 'Nazwa', 'maxlength="60"')}${val('sbp', 'Wytrz.', 'inputmode="numeric" maxlength="3"')}${val('sbz', 'ZR', 'inputmode="numeric" maxlength="3"')}<button style="grid-column:1/-1">Dołącz</button></form></section>`;
    }
    function toczy(w) {
      const f = faza(w), l = f ? w.ucz : kolej(w), t = l.find(u => u.k === w.tura), ile = w.ucz.filter(brak).length;
      return `<div class="pasek"><div><b>Runda ${num(w.runda)}</b><div class="soft">${f ? 'Inicjatywa, zostało: ' + ile : t ? 'Teraz: ' + E(nazwaU(t)) : 'Nikt nie działa'}</div></div><div class="rzad">${f ? guzik('zacznijR', w.id, 'Zacznij rundę', 'id="zacznijr"') : guzik('tura', w.id + '|-1', 'Poprzedni') + guzik('tura', w.id + '|1', 'Następny', 'class="main" id="nast"')}</div></div>
        ${f ? '<p class="soft" style="margin-top:6px">Naciśnij ZR przy postaci i zaznacz, jak wyszedł rzut.</p>' : ''}<div class="row" style="justify-content:flex-start">${ile ? guzik('rzuty', w.id, 'Rzuć w aplikacji za pozostałych', 'class="link" id="rzuty"') : guzik('odNowa', w.id, 'Inicjatywa od nowa', 'class="link"')}</div>
        <div class="lista-ucz">${l.map(u => wiersz(w, u)).join('')}</div>
        <div class="row" style="justify-content:flex-start;margin-top:16px">${guzik('dol', '', D.dol ? 'Ukryj dołączanie' : 'Dołącz kogoś', 'id="dol"')}${guzik('koniecW', w.id, 'Zakończ walkę', 'id="koniecw"')}</div>${D.dol ? dolacz(w) : ''}
        <section><h2>Notatki do sceny</h2><textarea data-pole="walki|${E(w.id)}|notatki" aria-label="Notatki do sceny">${E(w.notatki)}</textarea></section>`;
    }
    function listaWalk() {
      const l = all('walki').sort((a, z) => num(z.at) - num(a.at)), tr = l.filter(w => w.stan === 'trwa' || w.stan === 'start'), ko = l.filter(w => w.stan === 'koniec');
      return `${tr.map(w => `<div class="sess"><div class="row"><h2 style="margin:0">${E(w.n || 'Walka')}</h2><span class="soft">${w.stan === 'trwa' ? 'Runda ' + num(w.runda) : 'Ustawianie'}</span></div>${guzik('go', 'w-' + w.id, w.stan === 'trwa' ? 'Wróć do walki' : 'Dokończ ustawianie', 'class="main" style="margin-top:10px"')}</div>`).join('')}
        <section style="border:0"><button class="main" id="nowaw" data-a="nowaWalka">Nowa walka</button></section>
        ${ko.length ? `<section><h2>Zakończone</h2>${ko.slice(0, 20).map(w => `<div class="wiersz"><div>${E(w.n || 'Walka')}<small>Rundy: ${num(w.runda)}</small></div>${guzik('usunWalke', w.id, '✕', 'class="x" aria-label="Usuń walkę"')}</div>`).join('')}</section>` : ''}`;
    }
    function rana(w, u, ile, bez) {
      const o = wzor(u), pan = u.r === 'badacze' || bez ? 0 : num(o?.pancerz), d = Math.max(0, ile - pan), [hp, m] = pwU(u), n = Math.max(0, hp - d), g = u.r === 'badacze', byla = g ? maR(o, 'c') : u.ciezka, ciezka = byla || (d > 0 && d >= Math.ceil(m / 2));
      const byl = walka(w.id).ucz, st = g ? { hp, rany: o?.rany || {} } : null;
      /* Rana bohatera zostaje na jego karcie po walce. O śmierci bohatera decyduje tylko Strażnik. */
      if (g) edit('badacze', u.id, { hp: n, ...(ciezka && !byla ? { rany: { ...o?.rany, c: true } } : {}) }); else zmienU(w.id, u.k, { hp: n, ciezka });
      toast(`${nazwaU(u)}: −${d}${pan ? ` (${ile} minus pancerz ${pan})` : ''}${d >= m ? (g ? '. Jeden cios za całe zdrowie. Czy zabija, decydujesz Ty.' : '. Cios zabija na miejscu.') : !byla && ciezka ? '. Ciężka rana.' : ''}`, 'Cofnij', () => { if (g) edit('badacze', u.id, st); edit('walki', w.id, { ucz: byl }); draw(); });
    }

    /* ---------- cennik i sklep ---------- */
    /* Dopóki nic nie zmienisz, cennik bierze się z gracz/dane.js. Pierwsza zmiana zapisuje go w Twojej bazie. */
    /* „Stary derringer .25 z 5 nabojami” to na karcie derringer i osobno naboje. */
    const bezN = n => window.DANE?.popraw && !/^(Amunicja|Loftki)\b/i.test(n) ? window.DANE.popraw(n).split('\n')[0].trim() : n;
    function zDanych() {
      const s = window.DANE?.sklep; if (!s) return [];
      const p = []; s.dzialy.forEach(([dz, l]) => l.forEach(([n, c, o]) => p.push({ k: dz, n, c, o: o || '' })));
      (s.zycie?.lista || []).forEach(([n, c]) => { const m = /(\d+),(\d\d)/.exec(c); if (m) p.push({ k: 'Życie w mieście', n, c: +m[1] * 100 + +m[2], o: /–/.test(c) ? c : '', u: 1 }); });
      return p.map((x, i) => { const b = window.DANE.bron?.[bezN(x.n)]; return { id: 's' + i, ...x, ...(typeof b === 'string' ? { b } : {}) }; });
    }
    /* Wpis „podrecznik” to cennik wczytany prosto do bazy, bo w publicznym repozytorium nie może leżeć. */
    const cennik = () => S.ceny.get('lista')?.poz || [...zDanych(), ...(S.ceny.get('podrecznik')?.poz || [])];
    const zapiszC = poz => ustaw('ceny', 'lista', { poz });
    const procent = () => { const p = parseInt(D.proc); return p > 0 && p <= 1000 ? p : 100; };
    const cenaT = p => Math.round(num(p.c) * procent() / 100);
    const kwota = t => { t = String(t ?? '').trim().replace(/\s|\$/g, '').replace(',', '.'); return /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(t * 100) : null; };
    const naPole = c => zl(c).replace(/[^\d,]/g, '');
    const dzialy = l => [...new Set(l.map(p => p.k || 'Inne'))];
    const klient = () => { const g = grajacy(); if (!g.some(b => b.id === W.kto)) W.kto = ''; return W.kto; };
    const przW = () => `<div class="chipy">${guzik('wsp', '', (W.wsp ? '✓ ' : '') + 'Pokaż broń współczesną', `aria-pressed="${!!W.wsp}"`)}</div>`;
    const cenaS = (p, c) => (p.b || p.e === 'w') && !num(p.c) ? 'bez ceny' : zl(c);
    function polki(tryb, tylkoB) {
      const l = cennik().filter(p => (W.wsp || p.e !== 'w') && (!tylkoB || p.b)), dz = dzialy(l);
      return dz.map(q => `<div data-gr="${E(q)}"><button class="dzial" data-a="dzial" data-v="${E(q)}" aria-expanded="${W.dzial === q}"><span>${E(q)}</span><span class="soft">${l.filter(p => (p.k || 'Inne') === q).length}</span></button><div data-tr>${l.filter(p => (p.k || 'Inne') === q).map(p => `<div data-nz="${E(p.n)}"><div class="wiersz"><div>${E(p.n)}${p.b ? `<small>${E(opisB(p.b))}</small>` : ''}${p.o ? `<small>${E(p.o)}</small>` : ''}${tryb || !wKoszu(p.id) ? '' : `<small class="wk">W koszyku: ${wKoszu(p.id)}</small>`}</div>${tryb ? `<button data-a="poz" data-v="${E(p.id)}" aria-expanded="${D.poz === p.id}" aria-label="Zmień: ${E(p.n)}, ${cenaS(p, num(p.c))}">${cenaS(p, num(p.c))}</button>` : `<b class="cena">${cenaS(p, cenaT(p))}</b>${guzik(klient() ? 'doK' : 'poz', p.id, 'Dodaj', `class="main" aria-label="Dodaj: ${E(p.n)}"`)}`}</div>${D.poz === p.id && tryb ?
        `<form class="ed" data-f="cena">${pole('cn', 'Nazwa', 'maxlength="120"')}${pole('cc', 'Cena w dolarach', 'inputmode="decimal"')}${pole('ck', 'Dział', 'maxlength="60" list="dzialy"')}${pole('co', 'Uwaga', 'maxlength="200"')}${p.b ? POLA_B.map((t, i) => pole('cb' + i, t, 'maxlength="60"')).join('') : ''}<div class="two"><button type="button" data-a="usunC">Usuń</button><button class="main">Zapisz</button></div></form>` :
''}</div>`).join('')}</div></div>`).join('') + `<datalist id="dzialy">${dz.map(q => `<option value="${E(q)}">`).join('')}</datalist>`;
    }
    /* ---------- koszyk: osobny dla każdego gracza, przetrwa odświeżenie strony ---------- */
    try { W.kosz = JSON.parse(localStorage['straznik-kosz'] || '{}'); } catch { W.kosz = {}; }
    for (const id in W.kosz) W.kosz[id] = W.kosz[id].map(({ c0, ...x }) => c0 == null ? x : { ...x, c: c0 }); /* koszyk z wyzerowanymi cenami ze starszej wersji */
    const kosz = () => W.kosz[klient()] || [], ustawK = (id, l) => { l.length ? W.kosz[id] = l : delete W.kosz[id]; try { localStorage['straznik-kosz'] = JSON.stringify(W.kosz); } catch {} };
    const wKoszu = id => kosz().filter(x => x.id === id).reduce((a, x) => a + (parseInt(x.ile) || 0), 0);
    /* Wiersz zakupu: nazwa, liczba i cena jako tekst do poprawienia, obok to, co rzecz ma zachować po zmianie nazwy (statystyki, kaliber, naboje w zestawie). */
    function wierszK(p, c = cenaT(p)) {
      const a = naboje(p), l = a ? [] : (window.DANE?.popraw ? window.DANE.popraw(p.n) : p.n).split('\n');
      return { id: p.id, n: a ? a[1] : bezN(p.n), ile: String(a ? a[0] : 1), c: (p.b || p.e === 'w') && !num(p.c) ? '' : naPole(c), pk: a?.[0] || 0, am: a?.[1] || '', u: !!p.u, b: p.b || '', dod: l.slice(1) };
    }
    const kwotaK = x => { const c = kwota(x.c), i = parseInt(x.ile); return c == null || !(i > 0) ? null : x.pk ? Math.round(c * i / x.pk) : c * i; };
    const sumaK = l => l.reduce((a, x) => a + (kwotaK(x) || 0), 0);
    const ileR = l => `${l.length} ${l.length === 1 ? 'pozycja' : l.length % 10 > 1 && l.length % 10 < 5 && !(l.length % 100 > 11 && l.length % 100 < 15) ? 'pozycje' : 'pozycji'}`;
    /* Pieniądze są zwykle papierowe, więc sklep pobiera je z karty tylko po włączeniu przełącznika (W.pob, do odświeżenia strony). */
    const stanP = (id, s) => { if (!W.pob) return 'Pieniądze na karcie zostają bez zmian.'; if (!S.badacze.has(id)) return ''; const po = reka(id) - s; return po < 0 ? `<b class="neg">Brakuje ${zl(-po)}.</b> Na karcie ${zl(reka(id))}.` : `Na karcie ${zl(reka(id))}, zostanie ${zl(po)}.`; };
    const pokazP = (id, s) => { const q = document.getElementById('stanp'); if (q) q.innerHTML = stanP(id, s); };
    const sumaP = () => kwotaK({ ...W.poj, ile: D.ki, c: D.kc }) || 0;
    const tloO = '<div class="tlo" data-a="zamknijP" role="presentation"></div>';
    function oknoP() {
      const x = W.poj, g = grajacy(); if (!x) return '';
      return `${tloO}<form class="okno" role="dialog" aria-modal="true" aria-label="Dodaj: ${E(x.n)}" data-f="kupF"><h2>${E(x.n)}</h2>
        ${x.kosz ? `<p class="soft">Do koszyka: ${E(S.badacze.get(klient())?.name)}</p>` : `<div><p>Dla kogo?</p><div class="chipy" style="margin-bottom:0">${g.map(b => guzik('dla', b.id, E(b.name), `type="button" aria-pressed="${W.dla === b.id}"`)).join('') || '<span class="soft">Nie ma badaczy przy stole.</span>'}</div></div>`}
        <div class="two">${pole('kc', x.pk ? `Cena za ${x.pk} szt., $` : 'Cena za sztukę, $', 'inputmode="decimal"')}${pole('ki', x.pk ? 'Ile naboi' : 'Ile sztuk', 'inputmode="numeric" maxlength="4"')}</div>${pole('kn', 'Nazwa na karcie', 'maxlength="120"')}
        ${x.kosz ? '' : `<p class="soft" id="stanp" role="status">${stanP(W.dla, sumaP())}</p>`}
        <div class="two"><button type="button" data-a="zamknijP">Anuluj</button><button class="main">${x.kosz ? 'Do koszyka' : 'Dodaj'}</button></div>${x.id && !x.kosz ? '<button type="button" class="link" data-a="cenaNaStale">Zapisz tę cenę w cenniku</button>' : ''}</form>`;
    }
    function oknoK(kto) {
      const l = kosz(); if (!W.koniecK || !kto || !l.length) return '';
      return `${tloO}<form class="okno" role="dialog" aria-modal="true" aria-label="Podsumowanie zakupów" data-f="koszyk"><h2>Zakupy: ${E(S.badacze.get(kto).name)}</h2>
        <div class="rach"><span class="soft">Nazwa</span><span class="soft">Szt.</span><span class="soft">Cena, $</span><span></span>${l.map((x, i) => `<div><textarea rows="1" maxlength="120" data-ks="${i}|n" aria-label="Nazwa, pozycja ${i + 1}">${E(x.n)}</textarea>${x.pk ? `<small class="soft">cena za ${x.pk} szt.</small>` : ''}${x.dod.length ? `<small class="soft">w zestawie ${E(x.dod.join(', '))}</small>` : ''}</div><input data-ks="${i}|ile" value="${E(x.ile)}" inputmode="numeric" maxlength="4" aria-label="Sztuki, pozycja ${i + 1}"><input data-ks="${i}|c" value="${E(x.c)}" inputmode="decimal" maxlength="9" aria-label="Cena za sztukę, pozycja ${i + 1}">${guzik('zK', i, '✕', `type="button" class="x" aria-label="Usuń z koszyka: ${E(x.n)}"`)}`).join('')}</div>
        <p class="razem">Do zapłaty: <b id="sumak">${zl(sumaK(l))}</b><small id="stanp" role="status">${stanP(kto, sumaK(l))}</small></p>
        <div class="two"><button type="button" data-a="zamknijP">Wróć</button><button class="main">Zatwierdź</button></div></form>`;
    }
    function sklep() {
      const g = grajacy(), kto = klient(), s = open(), z = kto ? zakupyS(s?.id || '', kto) : [], l = kosz();
      return `<label class="tick"><input type="checkbox" data-a="pob" ${W.pob ? 'checked' : ''}>Pobieraj pieniądze</label><div class="chipy"><button data-a="klient" data-v="" aria-pressed="${!kto}">Pojedynczo</button>${g.map(b => `<button data-a="klient" data-v="${E(b.id)}" aria-pressed="${kto === b.id}">${E(b.name)}${W.kosz[b.id] ? ` (${W.kosz[b.id].length})` : ''}</button>`).join('')}</div>
        ${kto ? `<p>Na karcie: <b>${zl(reka(kto))}</b>. ${s ? 'Zakupy w tej sesji' : 'Zakupy poza sesją'}: <b>${zl(suma(z))}</b>.</p>` : ''}
        <p class="soft">${kto ? 'Po „Dodaj” poprawisz nazwę, liczbę i cenę. „Zakończ” pokaże cały koszyk.' : 'Po „Dodaj” wybierzesz cenę i gracza. Żeby zrobić większe zakupy, wybierz gracza powyżej.'} ${W.pob ? 'Zapłata zejdzie z gotówki na karcie.' : 'Gotówka na karcie się nie zmienia.'}</p>
        <div class="row" style="flex-wrap:nowrap;margin-top:12px"><div style="flex:1">${szukaj('Szukaj w cenniku')}</div><label style="width:120px">Ceny w %<input id="proc" data-d inputmode="numeric" maxlength="4" value="${E(D.proc ?? '100')}"></label></div>
        ${W.wsp || cennik().some(p => p.e === 'w') ? przW() : ''}${polki(false)}<section style="border:0"><h2>Spoza cennika</h2><form class="pay" data-f="spozaC" style="grid-template-columns:1fr 100px">${val('on', 'Nazwa', 'maxlength="120"')}${val('oc', 'Cena', 'inputmode="decimal"')}<label class="tick" style="grid-column:1/-1"><input type="checkbox" id="oz" data-d ${D.oz ? 'checked' : ''}>Zapisz też w cenniku</label><button class="main" style="grid-column:1/-1">${kto ? 'Dodaj do koszyka' : 'Dodaj'}</button></form></section>
        ${l.length ? `<div class="kosz"><span>Koszyk: ${ileR(l)}<b>${zl(sumaK(l))}</b></span>${guzik('koniecK', '', 'Zakończ', 'class="main" id="koniecK"')}</div>` : ''}${oknoP()}${oknoK(kto)}`;
    }
    const ceny = () => `<p class="soft">Dotknij ceny, żeby poprawić pozycję. Ten cennik widzisz tylko Ty, sklep na start w aplikacji gracza się nie zmienia.</p>${szukaj('Szukaj w cenniku')}${polki(true)}
      <section style="border:0"><h2>Nowa pozycja</h2><form class="new" data-f="nowaC">${pole('nn', 'Nazwa', 'maxlength="120"')}${pole('nc', 'Cena w dolarach', 'inputmode="decimal"')}${pole('nk2', 'Dział', 'maxlength="60" list="dzialy"')}<label class="tick"><input type="checkbox" id="nu" data-d ${D.nu ? 'checked' : ''}>Usługa: nie trafia do ekwipunku</label><button class="main">Dodaj do cennika</button></form></section>`;
    const bronie = () => `<p class="soft">Dotknij ceny, żeby zmienić broń albo jej statystyki. MO to modyfikator obrażeń. W sklepie dodasz ją graczowi i pokaże się w jego atakach w walce.</p>${szukaj('Szukaj broni')}${przW()}${polki(true, true)}
      <section style="border:0"><h2>Nowa broń</h2><form class="new" data-f="nowaB">${pole('nn', 'Nazwa', 'maxlength="120"')}${pole('nc', 'Cena w dolarach', 'inputmode="decimal"')}<button class="main">Dodaj broń</button></form></section>`;
    /* Kupno: przedmiot do plecaka i wpis w zakupach sesji. Pieniędzy na karcie nie rusza. */
    /* Paczka amunicji z cennika: [ile naboi, nazwa na karcie]. Trafia do ekwipunku na sztuki, cena zostaje za paczkę. */
    const naboje = p => { const [n, x] = szt(p.k === 'Amunicja' && !/^(Amunicja|Loftki)\b/i.test(p.n) ? 'Amunicja ' + p.n : p.n); return n > 1 && /^(Amunicja|Loftki)\b/i.test(x) ? [n, x] : null; };
    function sprzedaj(id, l, cofnij) {
      const b = S.badacze.get(id), czysc = t => String(t || '').replace(/[[\]|]/g, '').replace(/\s+/g, ' ').trim(); if (!b) { toast('Wybierz, dla kogo.'); return false; }
      for (const x of l) { const n = czysc(x.n), i = parseInt(x.ile); if (!n) { toast('Wpisz nazwę.'); return false; } if (!(i > 0)) { toast(`${n}: wpisz liczbę sztuk.`); return false; } if (kwota(x.c) == null) { toast(`${n}: wpisz cenę, np. 1,50.`); return false; } }
      const razem = sumaK(l), pob = W.pob && razem > 0; if (pob && razem > reka(id)) { toast(`${b.name}: brakuje ${zl(razem - reka(id))}.`); return false; }
      const byl = b.items || '', w = msc(byl), rzeczy = l.some(x => !x.u), wpisy = []; let po = byl;
      for (const x of l) {
        const n = czysc(x.n), ile = parseInt(x.ile);
        /* Naboje pod własną nazwą zachowują kaliber w nawiasie, broń dostaje statystyki za nazwą. */
        const nz = x.am && n.toLowerCase() !== x.am.toLowerCase() ? `${n} (${x.am})` : n;
        if (!x.u) { const [m, t] = szt(nz); doloz(w[0].l, m * ile, x.b && !window.DANE?.bron?.[t] ? t + ' | ' + x.b : t); x.dod.forEach(d => { const [m, t] = szt(d); doloz(w[0].l, m * ile, t); }); }
        wpisy.push(add('zakupy', { b: id, s: open()?.id || '', n: duza(nz), ile, c: kwotaK(x), ...(pob ? { pob: true } : {}) }));
      }
      if (rzeczy) { po = zloz(msc(zloz(w))); edit('badacze', id, { items: po }); }
      const wyd = pob && add('kasa', { b: id, s: open()?.id || '', c: -razem, w: 'Zakupy: ' + l.map(x => czysc(x.n)).join(', ').slice(0, 120) });
      toast(`${b.name}: ${l.length === 1 ? ileT(parseInt(l[0].ile), czysc(l[0].n)) : ileR(l)}, ${zl(razem)}${pob ? ' z karty' : ''}`, 'Cofnij', () => {
        const t = S.badacze.get(id); if (rzeczy && t && (t.items || '') !== po) return toast('Ekwipunek zdążył się zmienić. Popraw go na karcie.');
        if (rzeczy && t) edit('badacze', id, { items: byl }); wpisy.forEach(z => save('zakupy', z, null)); if (wyd) save('kasa', wyd, null); cofnij?.(); draw();
      });
      return true;
    }

    /* ---------- kalendarz w świecie gry ---------- */
    /* Wydarzenia to wpisy {d: '1921-09-01', t, o}. Wpis o id „dzis” pamięta, jaki dzień jest teraz w grze. */
    const dataT = (r, m, d) => new Date(Date.UTC(r, m - 1, d)).toISOString().slice(0, 10);
    const przesun = (d, n) => { const [r, m, q] = d.split('-').map(Number); return dataT(r, m, q + n); };
    const napis = (d, o) => new Date(d + 'T12:00Z').toLocaleDateString('pl', { timeZone: 'UTC', ...o });
    /* Zegar gry: dzień z kalendarza i pora dnia w tym samym wpisie „dzis” (p: 0–3). Po nocy zaczyna się następny dzień. */
    /* Zegar gry: data, dzień tygodnia i pełna godzina od 1 do 24, bez minut. 00 to godzina nieustalona, od niej zaczyna się każdy nowy dzień. */
    const godzG = () => Math.max(0, Math.min(24, parseInt(S.kalendarz.get('dzis')?.g) || 0));
    /* Rysunek księżyca widzianego z Nowego Jorku: rosnący świeci z prawej. W dniu fazy głównej tarcza jest równa, żeby dało się ją rozpoznać. */
    const ksRys = k => { const o = k.k < 0 ? k.o : [0, .5, 1, .5][k.k], x = Math.abs(1 - 2 * o) * 8; return `<svg class="ksz" viewBox="-9 -9 18 18" aria-hidden="true"><circle r="8"/><path d="M0-8A8 8 0 0 1 0 8A${x.toFixed(2)} 8 0 0 ${o < .5 ? 0 : 1} 0-8" ${k.r && k.k !== 3 || k.k === 1 ? '' : 'transform="scale(-1 1)"'}/></svg>`; };
    const ksOpis = k => k.k < 0 ? `Księżyc ${k.n}` : k.n[0].toUpperCase() + k.n.slice(1);
    const zegar = r => wGrze(r) ? `<div class="data"><a href="#kalendarz"><b>${napis(dzisG(), { day: 'numeric', month: 'long', year: 'numeric' })}</b><span>${napis(dzisG(), { weekday: 'long' })}</span><span class="ksn">${(k => ksRys(k) + (k.k < 0 ? 'Księżyc ' + k.n.split(',')[0] : ksOpis(k)))(window.CZAS.ksiezyc(dzisG()))}</span></a><select id="godz" data-godz aria-label="Godzina w grze">${Array.from({ length: 25 }, (_, h) => `<option value="${h}" ${h === godzG() ? 'selected' : ''}>${h || '00'}</option>`).join('')}</select></div>${guzik('nastDzien', '', 'Następny dzień', 'id="nastd"')}` : '';
    const dzisG = () => S.kalendarz.get('dzis')?.d || (c => dataT(c.rok, c.miesiac, c.dzien))(window.DANE?.czas || { rok: 1921, miesiac: 9, dzien: 1 });
    const wydarzenia = () => all('kalendarz').filter(w => w.id !== 'dzis').sort((a, z) => String(a.d).localeCompare(z.d) || num(a.at) - num(z.at));
    const wDniu = d => wydarzenia().filter(w => w.d === d);
    /* Oprócz wpisów Pawła kalendarz sam dodaje urodziny z kart, święta i historię z czas.js. Tych trzech nie ma w bazie. */
    const RODZ = [['m', 'Moje wpisy', 'moje'], ['u', 'Urodziny', 'ur'], ['s', 'Święta', 'sw'], ['n', 'Nowy Jork', 'hi ny'], ['k', 'Ameryka', 'hi am'], ['w', 'Świat', 'hi glob']], MSC = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
    const ukryte = () => { try { return JSON.parse(localStorage['kal-ukryte'] || '[]'); } catch (e) { return []; } };
    /* „5 maja 1890”, „5.05.1890” albo „1890-05-05” */
    function urodzony(t) {
      const x = String(t || '').toLowerCase(); let q = /(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})/.exec(x), m = q && MSC.indexOf(q[2]) + 1;
      if (m) return [+q[3], m, +q[1]];
      if ((q = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(x))) return [+q[3], +q[2], +q[1]];
      return (q = /(\d{4})-(\d\d)-(\d\d)/.exec(x)) ? [+q[1], +q[2], +q[3]] : null;
    }
    const latT = n => n === 1 ? 'rok' : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? 'lata' : 'lat';
    /* Wszystko, co przypada w miesiącu „1921-09”: k to rodzaj z RODZ, m to miejsce. */
    function wMiesiacu(m) {
      const [r, mm] = m.split('-').map(Number), C = window.CZAS, ost = new Date(Date.UTC(r, mm, 0)).getUTCDate();
      return [...badacze().flatMap(b => { const u = urodzony(b.born); return u && u[1] === mm && r > u[0] ? [{ k: 'u', d: dataT(r, mm, Math.min(u[2], ost)), n: 'Urodziny: ' + b.name, o: `Kończy ${r - u[0]} ${latT(r - u[0])}.`, b: b.id }] : []; }),
        ...(C ? C.swieta(r).filter(x => x.d.startsWith(m)).map(x => ({ ...x, k: 's' })) : []), ...(C ? C.historia.filter(x => x.d.startsWith(m)).map(x => ({ ...x, k: { n: 'n', u: 'k', s: 'w' }[x.g] })) : []),
        ...wydarzenia().filter(x => x.d.startsWith(m)).map(x => ({ k: 'm', d: x.d, n: x.t || 'Bez nazwy', o: String(x.o || '').slice(0, 140) }))].sort((a, z) => a.d.localeCompare(z.d) || RODZ.findIndex(q => q[0] === a.k) - RODZ.findIndex(q => q[0] === z.k));
    }
    const klasaK = k => RODZ.find(q => q[0] === k)[2];
    const wpisK = x => `<span class="co"><s class="kr ${klasaK(x.k)}"></s>${{ m: 'Mój wpis', u: 'Urodziny', s: x.w ? 'Święto, dzień wolny' : 'Święto' }[x.k] || 'Historia: ' + RODZ.find(q => q[0] === x.k)[1]}</span>${x.m ? `<b class="gdzie">${E(x.m)}</b>` : ''}<b>${E(x.n)}</b>${x.o ? `<span>${E(x.o)}</span>` : ''}`;
    function kalendarz() {
      const dz = dzisG(), w = W.dzien ||= dz, m = W.mies ||= w.slice(0, 7), [r, mm] = m.split('-').map(Number), ile = new Date(Date.UTC(r, mm, 0)).getUTCDate(), od = (new Date(Date.UTC(r, mm - 1, 1)).getUTCDay() + 6) % 7;
      const uk = ukryte(), wid = l => l.filter(x => !uk.includes(x.k)), wM = wid(wMiesiacu(m)), wd = wDniu(w), inne = wid(wMiesiacu(w.slice(0, 7))).filter(x => x.d === w && x.k !== 'm');
      const opis = l => { const n = f => l.filter(f), a = n(x => x.k === 'm').length, h = n(x => /[nkw]/.test(x.k)).length; return (a ? ', wydarzenia: ' + a : '') + n(x => x.k === 'u' || x.k === 's').map(x => ', ' + (x.k === 's' ? 'święto: ' : '') + x.n).join('') + (h ? ', historia: ' + h : ''); };
      const lista = Array.from({ length: num(W.ileM) || 1 }, (_, i) => dataT(r, mm + i, 1).slice(0, 7)), bez = badacze().filter(b => !urodzony(b.born));
      return `<p>Dziś w grze: <b>${napis(dz, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b></p><div class="chipy">${guzik('dzisPlus', '-1', 'Dzień wstecz')}${guzik('dzisPlus', '1', 'Następny dzień', 'class="main" id="nastdz"')}${w !== dz ? guzik('dzisUst', w, 'Ustaw na ' + napis(w, { day: 'numeric', month: 'long' }), 'id="ustdz"') : ''}</div>
        <div class="row" style="margin-top:14px;flex-wrap:nowrap">${guzik('mies', '-1', '‹', 'aria-label="Poprzedni miesiąc"')}<h2 style="margin:0;text-align:center">${napis(m + '-01', { month: 'long', year: 'numeric' })}</h2>${guzik('mies', '1', '›', 'aria-label="Następny miesiąc"')}</div>
        <div class="kal">${['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].map(x => `<span class="soft">${x}</span>`).join('')}${'<span></span>'.repeat(od)}${Array.from({ length: ile }, (_, i) => { const d = dataT(r, mm, i + 1), l = wM.filter(x => x.d === d), k = window.CZAS.ksiezyc(d);
          return `<button data-a="dzien" data-v="${d}" aria-pressed="${d === w}" class="${d === dz ? 'dzis' : ''}" aria-label="${E(napis(d, { day: 'numeric', month: 'long' }) + (d === dz ? ', dziś w grze' : '') + opis(l) + (k.k < 0 ? '' : ', księżyc: ' + k.n))}"><span class="dk">${i + 1}${ksRys(k)}</span>${k.k < 0 ? '' : `<em>${['nów', 'I kw.', 'pełnia', 'III kw.'][k.k]}</em>`}<i>${[...new Set(l.map(x => klasaK(x.k)))].map(k => `<s class="kr ${k}"></s>`).join('')}</i></button>`; }).join('')}</div>
        <div class="chipy filtr" role="group" aria-label="Co pokazywać">${RODZ.map(([k, t, kl]) => guzik('kalUkryj', k, `<s class="kr ${kl}"></s>${t}`, `aria-pressed="${!uk.includes(k)}"`)).join('')}</div>
        <section><h2>${napis(w, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><p class="ksn">${(k => `${ksRys(k)}<span>${ksOpis(k)}${k.k < 0 ? `, świeci ${Math.round(k.o * 100)}% tarczy` : `, dokładnie o ${k.g}`}</span>`)(window.CZAS.ksiezyc(w))}</p>${inne.map((x, i) => `<div class="zd ${klasaK(x.k)}">${wpisK(x)}${x.b ? `<a href="#b-${E(x.b)}">Karta postaci</a>` : guzik('doMoich', i, 'Dopisz do moich', 'class="link"')}</div>`).join('')}${wd.map(x => { const s = S.sesje.get(x.s); return `<div class="sess">${poleB('kalendarz', x, 't', 'Wydarzenie', 'maxlength="160"')}<div style="height:10px"></div>${tekstB('kalendarz', x, 'o', 'Szczegóły')}<div class="row" style="margin-top:8px"><label>Dzień<input type="date" data-dz="${E(x.id)}" value="${E(x.d)}"></label><span class="soft">${s ? 'Sesja ' + num(s.no) : ''}</span>${guzik('usunWyd', x.id, 'Usuń', 'class="link neg"')}</div></div>`; }).join('') || (inne.length ? '' : '<p class="soft">Tego dnia nic nie zapisano.</p>')}
        <form class="new" data-f="wydarzenie">${val('kt', 'Co się wydarzyło albo wydarzy', 'maxlength="160"')}<button class="main">Dodaj wydarzenie</button></form></section>
        <section id="lista-k">${lista.map((q, i) => { const l = i ? wid(wMiesiacu(q)) : wM; return `<h2>${i ? napis(q + '-01', { month: 'long', year: 'numeric' }) : 'W tym miesiącu'}</h2>${l.map(x => `<button class="zd wpis ${klasaK(x.k)}" data-a="dzienL" data-v="${x.d}"><span class="kiedy">${napis(x.d, { day: 'numeric', month: 'long' })}, ${napis(x.d, { weekday: 'long' })}</span>${wpisK(x)}</button>`).join('') || '<p class="soft">Nic tu nie ma.</p>'}`; }).join('')}${guzik('dalejK', '', 'Pokaż: ' + napis(dataT(r, mm + lista.length, 1), { month: 'long', year: 'numeric' }), 'id="dalejk" style="width:100%"')}</section>
        ${bez.length && !uk.includes('u') ? `<p class="soft">Bez pełnej daty urodzenia na karcie: ${bez.map(b => E(b.name)).join(', ')}.</p>` : ''}`;
    }

    /* ---------- mapa Nowego Jorku ---------- */
    /* Rysunek jest w wspolne/mapa.js, punkty z 1921 roku w punkty.js. Miejsca Pawła to wpisy {n, o, x, y} w zbiorze „mapa”, x i y to długość i szerokość geograficzna. */
    const M = { x: 500, y: 400, k: 0, wy: '', uk: [], tryb: '', gdzie: null, r: null };
    const miejsce = id => id[0] === 'w' ? S.mapa.get(id.slice(1)) : (p => p && { n: p[2], o: p[5], x: p[3], y: p[4], r: p[0] })(window.MAPA?.punkty[+id.slice(1)]);
    /* Baza miejsc korzysta z tego samego zbioru co mapa. Wpis: {n, r rodzaj, adr, o opis, mozna, kto, notatki, x, y, p}; p to nazwa gotowego punktu z mapa.js, który ten wpis zastępuje. Klucz „w…” to wpis z bazy, „p…” gotowy punkt. */
    const zajete = () => new Set(all('mapa').map(o => o.p).filter(Boolean)), RODZM = () => window.MAPA?.RODZ || [['w', 'Moje miejsca']];
    const miejsca = () => { const z = zajete(); return [...all('mapa').map(o => ({ ...o, k: 'w' + o.id, r: o.r || 'w' })), ...(window.MAPA?.punkty || []).map((p, i) => ({ k: 'p' + i, r: p[0], n: p[2], o: p[5] })).filter(o => !z.has(o.n))].sort((a, z) => String(a.n || '').localeCompare(z.n || '', 'pl')); };
    const tutaj = k => k[0] === 'w' ? osoby().filter(o => o.msc === k.slice(1)) : [];
    /* Ulubione: wpis `ulubione/mapa` {l}, klucze jak przy przypinaniu: „p:Nazwa” gotowego punktu albo „w…” własnego miejsca. */
    const ulK = k => k[0] === 'p' ? 'p:' + window.MAPA.punkty[+k.slice(1)]?.[2] : S.mapa.get(k.slice(1))?.p ? 'p:' + S.mapa.get(k.slice(1)).p : k;
    const ulub = k => (S.ulubione.get('mapa')?.l || []).includes(ulK(k)), gwiazdka = k => guzik('ulub', k, ulub(k) ? '★ Ulubione' : '☆ Dodaj do ulubionych', `aria-pressed="${ulub(k)}"`);
    const skrot = t => { t = String(t || ''); return t.length > 90 ? t.slice(0, 88).replace(/\s+\S*$/, '') + '…' : t; };
    const wierszM = o => `<div class="wiersz" data-nz="${E([o.n, o.adr, o.o, o.mozna, o.kto].join(' '))}"><div><a href="#m-${E(o.k)}">${E(window.MAPA?.podp(o.n) || o.n || 'Bez nazwy')}</a><small>${E(skrot(o.o))}</small></div></div>`;
    const grupaU = (g, l) => l.length ? `<div data-gr="${g}-ul" data-ul><button class="dzial" data-a="dzial" data-v="${g}-ul">★ Ulubione<span class="soft">${l.length}</span></button><div data-tr hidden>${l.join('')}</div></div>` : '';
    function listaM() {
      const l = miejsca();
      return `${szukaj('Szukaj miejsca, ulicy albo hasła')}${grupaU('mm', l.filter(o => ulub(o.k)).map(wierszM))}${RODZM().map(([k, t]) => [k, t, l.filter(o => o.r === k)]).filter(x => x[2].length).sort((a, z) => (z[0] === 'w') - (a[0] === 'w')).map(([k, t, q]) => `<div data-gr="mm-${k}"><button class="dzial" data-a="dzial" data-v="mm-${k}">${t}<span class="soft">${q.length}</span></button><div data-tr hidden>${q.map(wierszM).join('')}</div></div>`).join('')}
        ${zwin('noweM', 'Dodaj miejsce', `<form class="pay" data-f="noweM" style="grid-template-columns:1fr auto">${val('nm', 'Nazwa miejsca', 'maxlength="80"')}<button class="main">Dodaj</button></form>`)}<p style="margin-top:14px"><a href="#mapa" style="color:inherit">Otwórz mapę</a></p>`;
    }
    function kartaMsc(k) {
      const o = miejsce(k), w = k[0] === 'w'; if (!o || (!w && zajete().has(o.n))) return '<p>Tego miejsca już nie ma. <a href="#miejsca" style="color:inherit">Wróć do listy</a></p>';
      const x = { ...o, id: k.slice(1) }, l = tutaj(k), akap = (t, v) => v ? `${t ? `<h2>${t}</h2>` : ''}<p class="not">${E(v)}</p>` : '';
      if (w && D.o_popr) return `<div class="pola" style="grid-template-columns:1fr">${poleB('mapa', x, 'n', 'Nazwa', 'maxlength="80"')}<label>Rodzaj<select data-pole="mapa|${E(x.id)}|r">${RODZM().map(([q, t]) => `<option value="${q}" ${q === (o.r || 'w') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${poleB('mapa', x, 'adr', 'Adres i godziny', 'maxlength="200"')}${[['o', 'Opis'], ['mozna', 'Co tu można'], ['kto', 'Kogo tu spotkać'], ['notatki', 'Moje notatki']].map(([f, t]) => tekstB('mapa', x, f, t)).join('')}</div>${graczeM(k)}
        <div class="chipy">${guzik('pokaz', 'popr', 'Gotowe', 'class="main"')}${guzik('naMapie', k, o.x == null ? 'Zaznacz na mapie' : 'Przesuń na mapie')}${guzik('usunMiejsce', x.id, o.p ? 'Przywróć krótki opis' : 'Usuń', 'class="link neg"')}</div>`;
      return `<div class="msc">${o.adr ? `<p class="soft">${E(o.adr)}</p>` : ''}${akap('', o.o) || '<p class="soft">Bez opisu.</p>'}${graczeM(k)}${akap('Co tu można', o.mozna)}${akap('Kogo tu spotkać', o.kto)}
        ${l.length ? `<h2>Osoby z bazy NPC</h2>${l.map(q => `<div class="wiersz"><div><a href="#npc-${E(q.id)}">${E(q.n)}</a><small>${E(q.kim)}</small></div></div>`).join('')}` : ''}${akap('Moje notatki', o.notatki)}${przypiete('m', m => kluczM(m) === k)}${watkiO(t => (t.msc || []).some(m => kluczM(m) === k))}</div>
        <div class="chipy">${window.MAPA ? gwiazdka(k) : ''}${guzik('osobaTu', k, 'Stwórz tu osobę')}${guzik('popraw', k, 'Popraw opis')}${o.x == null ? '' : guzik('pokazM', k, 'Pokaż na mapie')}</div>`;
    }
    const znakM = k => `<svg class="zn r-${k}" viewBox="-9 ${k === 'w' ? -21 : -9} 18 ${k === 'w' ? 22 : 18}" aria-hidden="true">${window.MAPA.ZNAK[k]}</svg>`;
    function kartaM() {
      if (M.tryb) return `<p><b>${M.tryb === 'nowe' ? 'Dotknij mapy w miejscu, które chcesz zaznaczyć.' : 'Dotknij nowego położenia.'}</b></p>${guzik('mapaTryb', '', 'Anuluj')}`;
      if (M.gdzie) return `<form class="new" data-f="miejsce">${val('mn', 'Nazwa miejsca', 'maxlength="80"')}<textarea id="mo" data-d aria-label="Opis" placeholder="Opis, może zostać pusty">${E(D.mo)}</textarea><button class="main">Zapisz miejsce</button>${guzik('mapaTryb', '', 'Anuluj', 'type="button"')}</form>`;
      const o = M.wy && miejsce(M.wy); if (!o) return '<p class="soft">Dotknij punktu albo nazwy, żeby zobaczyć opis. Po przybliżeniu pojawia się więcej miejsc.</p>';
      const w = M.wy[0] === 'w';
      return `<h2 style="margin:0">${E(window.MAPA.podp(o.n))}</h2><p class="soft rodzM">${znakM(o.r || 'w')}${(RODZM().find(x => x[0] === (o.r || 'w')) || [])[1] || ''}</p><p class="not" style="margin:6px 0 0">${E(w ? skrot(o.o) : o.o)}</p><div class="chipy"><a class="przyc" href="#m-${E(M.wy)}">Otwórz opis</a>${gwiazdka(M.wy)}${w ? guzik('mapaTryb', 'przenies', 'Przenieś') + guzik('usunMiejsce', M.wy.slice(1), o.p ? 'Przywróć krótki opis' : 'Usuń', 'class="link neg"') : ''}</div>`;
    }
    const wierszP = ([id, n]) => `<div class="wiersz" data-nz="${E(n)}"><button class="link" data-a="mapaPokaz" data-v="${E(id)}" style="text-align:left">${E(n)}</button></div>`;
    function mapa() {
      if (!window.MAPA) return '<p>Nie udało się wczytać mapy. Odśwież stronę.</p>';
      const A = window.MAPA, znak = znakM, wszM = miejsca().filter(o => o.k[0] === 'p' || o.x != null);
      return `<div class="mapa ${M.duza ? 'duza' : ''} ${M.tryb ? 'celuj' : ''}">${A.rys(E)}<div class="mzoom"><button data-zoom="1.8" aria-label="Przybliż">+</button><button data-zoom="0.55" aria-label="Oddal">−</button>${guzik('mapaDuza', '', M.duza ? '✕' : '⛶', `aria-label="${M.duza ? 'Zamknij pełny ekran' : 'Pełny ekran'}"`)}</div><div class="mopis" id="mopis">${kartaM()}</div></div>
        ${M.tryb || M.gdzie ? '' : `<div class="chipy">${guzik('mapaTryb', 'nowe', 'Dodaj moje miejsce', 'class="main" id="nowem"')}</div>`}
        <div class="chipy filtr" role="group" aria-label="Co pokazywać">${guzik('mapaUl', '', '★ Tylko ulubione', `aria-pressed="${!!M.ul}"`)}${A.RODZ.map(([k, t]) => guzik('mapaUkryj', k, znak(k) + t, `aria-pressed="${!M.uk.includes(k)}"`)).join('')}</div>
        ${szukaj('Szukaj miejsca')}${grupaU('mapa', wszM.filter(o => ulub(o.k)).map(o => wierszP([o.k, A.podp(o.n) || 'Bez nazwy'])))}${A.RODZ.map(([k, t]) => [k, t, wszM.filter(o => o.r === k).map(o => [o.k, A.podp(o.n) || 'Bez nazwy'])]).filter(x => x[2].length).map(([k, t, l]) => `<div data-gr="mapa-${k}"><button class="dzial" data-a="dzial" data-v="mapa-${k}">${t}<span class="soft">${l.length}</span></button><div data-tr hidden>${l.map(wierszP).join('')}</div></div>`).join('')}
        <p class="soft" style="margin-top:16px">Mapa poglądowa, stan z 1921 roku. Brzegi są dzisiejsze i uproszczone, tory i punkty naniesione w przybliżeniu. Ulice mają dzisiejszy przebieg i nazwy z 1921 roku, bez tych, które wytyczono później. Dane: NYC Department of City Planning, Overture Maps, © autorzy OpenStreetMap.</p>`;
    }
    /* Opis pod mapą i podpisy zmieniają się bez rysowania całej strony. */
    const opisM = () => { const e = document.getElementById('mopis'); if (e) e.innerHTML = kartaM(); M.r?.podpisy(); };
    function podepnijM() {
      const svg = document.getElementById('mapa'); if (!svg) { M.duza = false; document.body.classList.remove('bezp'); return; } document.body.classList.toggle('bezp', !!M.duza); if (svg.dataset.ok) return; svg.dataset.ok = 1;
      const b = svg.getBoundingClientRect(); if (!M.k) { M.k = b.width > 700 ? 1.4 : 2.4; [M.x, M.y] = window.MAPA.xy(-73.985, 40.735); }
      document.querySelectorAll('[data-zoom]').forEach(g => { g.onclick = () => M.r.zoom(+g.dataset.zoom); });
      M.r = window.MAPA.ruch(svg, M, { E, moje: () => all('mapa').filter(o => o.x != null), ukryte: () => M.uk, wybrane: () => M.wy, ulubione: ulub, tylkoU: () => M.ul, stuk(id, [x, y]) {
        if (M.tryb === 'nowe') { M.tryb = ''; M.gdzie = [x, y]; return draw(); }
        if (M.tryb === 'przenies') { edit('mapa', M.wy.slice(1), { x, y }); M.tryb = ''; toast('Miejsce zaznaczone na mapie.'); return draw(); }
        if (M.gdzie) return; M.wy = id; opisM(); } });
    }

    /* ---------- widoki ---------- */
    /* Słowniczek: wpis `slownik/hobo` {h: [[słowo, dosłownie, znaczenie, pochodzenie]]}. Treść leży tylko w bazie. */
    const hasla = () => S.slownik.get('hobo')?.h || [];
    function slownik() {
      const gr = new Map(); hasla().forEach(x => { const l = x[0][0].toUpperCase(); gr.set(l, [...(gr.get(l) || []), x]); });
      const wpis = ([e, p, d, t]) => `<div class="slo" data-nz="${E([e, p, d].join(' '))}"><p><b>${E(e)}</b>${p ? ` <i>${E(p)}</i>` : ''}</p><p>${E(d).replace('(obraźl.)', '<small>obraźliwe</small>')}</p>${t ? `<p class="soft">${E(t)}</p>` : ''}</div>`;
      return gr.size ? `${szukaj('Szukaj po angielsku albo po polsku')}<p class="soft">Obok słowa jest jego dosłowne tłumaczenie, niżej znaczenie i pochodzenie.</p>${[...gr].map(([l, q]) => `<div data-gr="sl-${E(l)}"><button class="dzial" data-a="dzial" data-v="sl-${E(l)}">${E(l)}<span class="soft">${q.length}</span></button><div data-tr hidden>${q.map(wpis).join('')}</div></div>`).join('')}` : '<p class="soft">Słowniczek jest pusty.</p>';
    }
    const baza = () => `<div class="kafle">${[['druzyna', 'Bohaterowie', 'karty graczy', all('badacze').length], ['bohaterowie', 'Tajne o bohaterach', 'tarcze, liczniki, informacje', all('bohaterowie').reduce((a, t) => a + ['liczniki', 'wpisy'].reduce((c, f) => c + (t[f] || []).length, 0) + (t.tarcze || []).filter(tarS).length, 0)], ['npc', 'NPC', 'konkretne osoby i kto je zna', osoby().length], ['generator', 'Generator ludzi', 'typy do walki i na nowych NPC', typy().length], ['potwory', 'Potwory', 'statystyki i ataki', poNazwie('potwory').length], ['ceny', 'Przedmioty', 'cennik do sklepu', cennik().length], ['bronie', 'Broń', 'obrażenia, zasięg, ceny', bronPoz().length], ['kalendarz', 'Kalendarz', 'Twoje wpisy, święta i historia', wydarzenia().length], ['watki', 'Wątki', 'plotki i sprawy na wiele sesji', otwarteW().length], ['miejsca', 'Miejsca', 'opisy, adresy, co tu można', miejsca().length], ['mapa', 'Mapa', 'Nowy Jork w 1921, Twoje miejsca', all('mapa').length], ['slownik', 'Słowniczek hobo', 'gwara, tłumaczenie, znaczenie', hasla().length]].map(([h, t, o, n]) => `<a href="#${h}"><span class="m">${t}</span><b>${n}</b> <span class="soft">${o}</span></a>`).join('')}</div>`;
    /* Dwa widoki tych samych danych: poza sesją (bazy b, scenariusze c) i w sesji (s). Karta zostaje w tym widoku, z którego się ją otworzyło. */
    /* Po odświeżeniu strony karta wraca do tego samego widoku. */
    const pamCz = v => { try { return v ? sessionStorage.setItem('straznik-widok', v) : sessionStorage.getItem('straznik-widok'); } catch { return ''; } };
    const czescR = r => /^(sesj|rozlicz|nowa$|walk|sklep)/.test(r) ? 's' : r.startsWith('pod-') ? 'c' : r.startsWith('w-') ? (walka(r.slice(2))?.stan === 'plan' ? 'c' : 's') : r === 'scenariusze' ? 'c' : /^(baza|ceny|bronie|bohaterowie|potwory)$/.test(r) ? 'b' : W.cz || pamCz() || (open() ? 's' : 'b');
    /* „Wróć” z karty prowadzi tam, skąd się ją otworzyło: do sesji, walki albo scenariusza. */
    const skad = inaczej => /^(sesja|walka|(w|m|npc|t|pod)-.+)$/.test(W.pop || '') ? W.pop : inaczej;
    function widok(r) {
      if (r !== 'npc') W.prop = null;
      if (r === route()) { if (r !== W.tr) { W.pop = W.tr; W.tr = r; } const cz = czescR(r); if (cz !== W.cz) pamCz(W.cz = cz); }
      if (r !== 'sklep') { W.poj = null; W.koniecK = false; }
      const x = (t, h, hd = '') => ({ t, h, hd }), m = /^(npc|potwory|w|m|t|pod)-(.+)$/.exec(r);
      if (m?.[1] === 'm') { if (W.popr === m[2] && r === route()) { W.popr = ''; D.o_popr = true; } return x(miejsce(m[2])?.n || 'Miejsce', kartaMsc(m[2]), wroc(skad('miejsca'))); }
      if (m?.[1] === 't') { const t = watek(m[2]); return x(t?.n || 'Wątek', t ? kartaW(t) : '<p>Tego wątku już nie ma.</p>', wroc(skad('watki'))); }
      if (m?.[1] === 'pod') { const w = walka(m[2]); return w?.stan === 'plan' ? x(w.n || 'Scenariusz', podglad(w), wroc('w-' + w.id, 'Edycja')) : x('Podgląd', '<p>Tego scenariusza już nie ma. <a href="#scenariusze" style="color:inherit">Wróć do listy</a></p>'); }
      if (m?.[1] === 'w') { const w = walka(m[2]); if (!w) return x('Walka', '<p>Tej walki już nie ma. <a href="#walki" style="color:inherit">Wróć do listy</a></p>');
        if (w.stan === 'plan') return x('Scenariusz', scenariusz(w), wroc('scenariusze', 'Lista')); return x(w.n || 'Walka', w.stan === 'trwa' ? toczy(w) : w.stan === 'koniec' ? '<p>Ta walka się skończyła.</p>' : przygotuj(w), wroc('walki', 'Walki')); }
      if (m) return x(S[m[1]].get(m[2])?.n || TYPY[m[1]].jeden, karta(m[1], m[2]), wroc(skad(S.walki.has(S[m[1]].get(m[2])?.przyg) ? 'w-' + S[m[1]].get(m[2]).przyg : S[m[1]].get(m[2])?.typ ? 'generator' : m[1])));
      if (r === 'walka') { const w = trwajaca(); return w ? widok('w-' + w.id) : widok('walki'); }
      return { baza: () => x('Bazy', baza()), sesja: () => x(open() ? 'Sesja ' + num(open().no) : 'Sesja', sesja()), scenariusze: () => x('Scenariusze', listaSc()), watki: () => x('Wątki', listaW(), wroc(wSesjiN() ? 'sesja' : 'baza')), miejsca: () => x('Miejsca', listaM(), wroc(wSesjiN() ? 'sesja' : 'baza')), npc: () => x('NPC', listaNpc(), wroc(wSesjiN() ? 'sesja' : 'baza')), generator: () => x('Generator ludzi', generator(), wroc(wSesjiN() ? 'npc' : 'baza')), potwory: () => x('Potwory', listaKart('potwory'), wroc('baza')), bohaterowie: () => x('Tajne o bohaterach', bohaterowie(), wroc('baza')), ceny: () => x('Przedmioty', ceny(), wroc('baza')), bronie: () => x('Broń', bronie(), wroc('baza')),
        slownik: () => x('Słowniczek hobo', slownik(), wroc(wSesjiN() ? 'sesja' : 'baza')), kalendarz: () => x('Kalendarz', kalendarz(), W.cz === 's' && open() ? wroc('sesja') : ''), mapa: () => x('Nowy Jork, 1921', mapa(), wroc(W.cz === 's' && open() ? 'sesja' : 'baza')),
        nowa: () => open() ? x('Sesja trwa', '<p>Sesja już trwa. <a href="#sesja" style="color:inherit">Przejdź do sesji</a></p>') : x('Nowa sesja', nowaSesja(), wroc('sesja')), rozlicz: () => x('Koniec sesji', rozlicz(), wroc('sesja')), walki: () => x('Walka', listaWalk()), sklep: () => x('Sklep', sklep()) }[r]?.() || null;
    }
    /* Dolny pasek ma dwa zestawy: poza sesją bazy i przygotowania, w sesji tylko to, co potrzebne przy stole. */
    const PASEK = {
      poza: [['baza', 'Bazy', /./], ['scenariusze', 'Scenariusze', /^scenariusze$/], ['kalendarz', 'Kalendarz', /^kalendarz$/], ['sesja', 'Sesja', /^(sesj|nowa$|walk|w-)/]],
      sesja: [['sesja', 'Scenariusz', /./], ['druzyna', 'Karty', /^(druzyna|b-)/], ['walka', 'Walka', /^(walk|w-)/], ['sklep', 'Sklep', /^sklep/], ['npc', 'NPC', /^(npc|generator)/], ['miejsca', 'Miejsca', /^(miejsca|mapa|m-)/]],
    };
    const wGrze = r => czescR(r) === 's' && !!open();
    function pasek(r) {
      const l = PASEK[wGrze(r) ? 'sesja' : 'poza'], c = czescR(r), akt = !wGrze(r) && c === 'c' ? 1 : !wGrze(r) && c === 'b' ? (r === 'kalendarz' ? 2 : 0) : Math.max(0, l.findLastIndex(x => x[2].test(r)));
      return l.map(([h, t], i) => `<a href="#${h}" id="n${i + 1}" ${i === akt ? 'aria-current="page"' : ''}>${t}</a>`).join('');
    }
    /* Przełącznik widoku pokazuje się tylko podczas sesji, bo poza nią drugiego widoku nie potrzeba. */
    const przelacznik = r => { const s = open(), g = wGrze(r); return s ? `<a href="#baza" id="v-poza" ${g ? '' : 'aria-current="true"'}>Poza sesją</a><a href="#sesja" id="v-sesja" ${g ? 'aria-current="true"' : ''}>Sesja ${num(s.no)}</a>` : ''; };
    /* Szukanie i zwijanie działów bez rysowania od nowa, żeby nie gubić kursora. */
    const bezOg = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
    function po() {
      podepnijM(); filtrM();
      const q = bezOg(document.getElementById('szukaj')?.value).trim();
      document.querySelectorAll('[data-nz]').forEach(e => { e.hidden = !!q && !bezOg(e.dataset.nz).includes(q); });
      document.querySelectorAll('[data-gr]').forEach(e => { const w = e.querySelector('[data-tr]'); w.hidden = q ? false : W.dzial !== e.dataset.gr; e.hidden = !!q && ('ul' in e.dataset || ![...w.children].some(c => !c.hidden)); });
    }

    const roz = v => v.split('|');
    function otworzP(x) { const g = grajacy(); W.poj = x; W.dla = g.length === 1 ? g[0].id : ''; Object.assign(D, { kn: x.n, kc: x.c, ki: x.ile }); }
    const tejW = () => walka(route().slice(2)) || trwajaca();
    function zrobKopie(id, r, p, ile, wyd = '', nazwa = '', moc = 0) {
      const o = S[r].get(p), n = nazwa || o.n, nry = kopie(id).map(k => String(k.o.n)).filter(x => x === n || x.startsWith(n + ' ') && /^\d+$/.test(x.slice(n.length + 1))).map(x => num(x.slice(n.length + 1)) || 1), nr = Math.max(0, ...nry);
      if (o.typ) { const l = Array.from({ length: ile }, (_, i) => add(r, { ...osoba(o), n: nazwa ? n + (ile > 1 || nr ? ' ' + (nr + i + 1) : '') : [o.n, imie(o.plec)].filter(Boolean).join(' '), wzor: p, rodz: o.n, przyg: id, wyd })); toast(`Wylosowane: ${l.map(x => S[r].get(x).n).join(', ')}.`); return l; }
      for (let i = 1; i <= ile; i++) { const { id: _, at: __, ...k } = W.rowne || (r === 'npc' && ile === 1) ? structuredClone(o) : inna(o); add(r, { ...k, n: n + (ile > 1 || nr ? ' ' + (nr + i) : ''), wzor: p, rodz: o.n, przyg: id, wyd, ...(moc ? { MOC: String(moc), pm: String(Math.floor(moc / 5)) } : {}) }); }
      toast(`Dodane do scenariusza: ${ile} × ${n}${nazwa ? ` (${o.n})` : ''}.`);
    }
    /* Usunięcie aktu albo wydarzenia zabiera też jego przeciwników, „Cofnij” przywraca wszystko. */
    const lupyR = ids => ids.filter(i => S.lupy.has(i)).map(i => ['lupy', i, S.lupy.get(i)]);
    function usunZ(id, akty, wyd, t) {
      const byl = walka(id).akty, l = [...kopie(id).filter(k => wyd.includes(k.o.wyd)).map(({ r, id: k }) => [r, k, S[r].get(k)]), ...lupyR(wyd)]; l.forEach(([r, k]) => save(r, k, null)); edit('walki', id, { akty });
      toast(t, 'Cofnij', () => { l.forEach(([r, k, o]) => save(r, k, o)); edit('walki', id, { akty: byl }); draw(); });
    }
    const gram = id => all('walki').forEach(w => { if (!!w.gra !== (w.id === id)) edit('walki', w.id, { gra: w.id === id }); });
    /* Krok zrobiony: zaległy z poprzedniej sesji albo z tej, która się kończy. Po ostatnim kroku otwiera się następna postać. */
    const czyscN = () => { D.ni = D.nu = D.nkw = D.nsz = ''; D.nw = false; };
    const zrobZ = (id, s, x) => zal(id)[x] === 'odl' && zal(id).s !== s?.id ? edit('zalegle', id, { [x]: 'ok', ...(x === 'k' ? { dl: [] } : {}) }) : zapZ(id, s, { [x]: 'ok', ...(x === 'k' ? { dl: [] } : {}) });
    const poKroku = id => { W.spr = ''; const s = open(), b = S.badacze.get(id); if (route() === 'rozlicz') W.zakO = s && b && gotowyK({ ...b, id }, s) ? null : id; };
    const akcje = {
      /* sesja */
      nowa() { W.sklad = null; idz('nowa'); }, zazn(v) { W.sklad.has(v) ? W.sklad.delete(v) : W.sklad.add(v); },
      zacznij() {
        if (open()) return; const present = badacze().filter(b => W.sklad.has(b.id)).map(b => b.id); if (!present.length) return toast('Zaznacz co najmniej jedną postać.');
        const no = Math.max(0, ...all('sesje').map(s => num(s.no))) + 1; add('sesje', { no, date: day(), present, note: '', open: true }); present.forEach(nowaDoba); const sp = spadek(); W.sklad = null; idz('sesja'); toast(`Zaczęta sesja ${no}.${sp ? ' Tarcze Poczytalności wszystkich spadły o 1.' : ''}`);
      },
      here(v) { const s = open(), h = here(s); if (!s) return; if (!h.includes(v) && tj(v).doba?.s !== s.id) nowaDoba(v); edit('sesje', s.id, { present: h.includes(v) ? h.filter(x => x !== v) : [...h, v] }); },
      nieob() { D.nb = !D.nb; }, rozlicz() { W.zakO = W.nag = null; W.pewny = ''; idz('rozlicz'); },
      zakO(v) { W.zakO = document.querySelector(`#zak-${CSS.escape(v)} .dzial`)?.getAttribute('aria-expanded') === 'true' ? '-' : v; },
      nowaNag(v) { W.nag = v ? { b: v, k: '', x: '' } : null; czyscN(); }, nagK(k) { W.nag = { b: W.nag.b, k, x: '' }; czyscN(); }, nagX(x) { W.nag = { ...W.nag, x }; D.nu = ''; },
      nagIle(d) { const x = (parseInt(String(D.ni || '').replace(/[−–]/g, '-')) || 0) + +d; D.ni = x ? (x < 0 ? '−' : '+') + Math.abs(x) : ''; }, podp(v) { const i = v.indexOf('|'); D[v.slice(0, i)] = v.slice(i + 1); },
      odlozZ(v) { const [id, x] = roz(v), s = open(); if (!s) return; zapZ(id, s, { [x]: 'odl' }); poKroku(id); },
      fotoD(kl) { FOTO.wybierz().then(d => { if (d) { toast('Zapisuję zdjęcie…'); zapF(kl, d, 'Zdjęcie zapisane.'); } }, () => toast('Nie udało się odczytać tego pliku. Wybierz inne zdjęcie.')); },
      fotoU(kl) { const d = FOTO.dane(kl, WSPOLNA.foto(kl)); zapF(kl, null, 'Zdjęcie usunięte.', ...(d ? ['Cofnij', () => zapF(kl, d, 'Zdjęcie przywrócone.')] : [])); },
      wyborM(k) { W.lm = W.lm === k ? '' : k; W.lmU = false; D.szm = ''; }, lmU() { W.lmU = !W.lmU; }, odkryjB(v) { const [b, k] = roz(v); akcje.odkryj(k + '|' + b); },
      mscW(v) { const [id, e, m] = roz(v); edit('walki', id, { akty: walka(id).akty.map(a => ({ ...a, wyd: (a.wyd || []).map(x => x.id === e ? { ...x, m } : x) })) }); W.lm = ''; },
      muW(v) { const [id, e] = roz(v); edit('walki', id, { akty: walka(id).akty.map(a => ({ ...a, wyd: (a.wyd || []).map(x => x.id === e ? { ...x, mu: !x.mu } : x) })) }); },
      ulubG(id) { if (!open()) return; const ids = grajacy().map(b => b.id), l = ulubL(); l.forEach(k => { const nowi = ids.filter(i => !odk(k).zna?.[i]); if (nowi.length) odkryj(k, nowi, true, id + '*'); }); toast(`Na mapie graczy: ulubione miejsca (${l.length}).`, 'Cofnij', () => { akcje.ulubC(id); draw(); }); },
      ulubC(id) { all('odkryte').forEach(o => { const ids = Object.keys(o.zna || {}).filter(i => o.zna[i].e === id + '*'); if (ids.length) odkryj(o.id, ids, false); }); },
      mgW(v) { const [id, e] = roz(v); edit('walki', id, { akty: walka(id).akty.map(a => ({ ...a, wyd: (a.wyd || []).map(x => x.id === e ? { ...x, mg: !x.mg } : x) })) }); },
      odkryj(v) { const [k, b] = roz(v); odkryj(k, [b], !odk(k).zna?.[b]); },
      psN(id) { edit('npc', id, { ps: S.npc.get(id).n }); }, wygN(id) { edit('npc', id, { wygG: S.npc.get(id).wyglad }); toast('Skopiowane. Usuń to, czego gracze nie powinni wiedzieć.'); },
      para(k) { const o = S.pary.get(k) || {}; save('pary', k, { ...o, nie: !o.nie }); },
      odrzuc(v) { const [id, x] = roz(v), g = zglX(id, x, true); if (!g) return; Object.keys(D).filter(k => k === 'g-' + id || x === 'r' && k.startsWith('r-' + id + '-')).forEach(k => delete D[k]); W.spr = ''; toast('Odrzucone. Gracz może wpisać to jeszcze raz.', 'Cofnij', () => { save('zgloszenia', id, g); draw(); }); },
      wrocZ(v) { const [id, x] = roz(v), s = open(); if (!s) return; zapZ(id, s, { [x]: '' }); W.zakO = id; },
      koniecS() {
        const s = open(); if (!s) return; const l = grajacy(), bez = l.filter(b => !stanK(b, s).n);
        if (bez.length && W.pewny !== s.id) { W.pewny = s.id; return toast(`Bez nagrody: ${bez.map(zwany).join(', ')}. Naciśnij jeszcze raz, żeby mimo to zakończyć.`); }
        W.pewny = ''; for (const b of l) { const q = stanK(b, s); zapZ(b.id, s, { ...(q.r ? {} : { r: 'odl' }), /* śledzona w aplikacji jest już aktualna */ ...(q.k ? {} : { k: S.gotowka.get(s.id)?.wl && !niezapl(b.id, s.id) ? 'ok' : 'odl' }) }); }
        const n = l.reduce((a, b) => a + ['r', 'k'].filter(x => zal(b.id)[x] === 'odl').length, 0); edit('sesje', s.id, { open: false }); W.zakO = null; idz('sesje');
        toast(`Sesja zakończona.${n ? ` Na przed następną sesją zostało: ${n}.` : ''}`, 'Cofnij', () => { if (!open()) edit('sesje', s.id, { open: true }); draw(); });
      },
      /* przygotowanie do sesji */
      przyg() { W.przyg = !W.przyg; W.spr = ''; }, sprawa(v) { W.spr = W.spr === v ? '' : v; }, gotoweP(v) { save('zalegle', 'sesja', { s: v }); W.przyg = false; W.spr = ''; scrollTo(0, 0); },
      korW(id) { idz('b-' + id); draw(); D.zk = 'um'; D.o_cechy = true; },
      urodz(id) {
        const b = S.badacze.get(id), n = wiekG(b), byl = { age: b.age, kor: b.kor, wiekOd: b.wiekOd || 0 }; if (!mialaUr(b)) return;
        edit('badacze', id, { age: n, ...(b.kor && progW(n) > progW(b.age) ? { kor: false, wiekOd: num(b.age) } : {}) }); W.spr = ''; toast(`${zwany(b)}: ${n} ${latT(n)}.`, 'Cofnij', () => { edit('badacze', id, byl); draw(); });
      },
      /* karty */
      usunKarte(v) { const [r, id] = roz(v), p = S[r].get(id)?.przyg; idz(p ? skad('w-' + p) : S[r].get(id)?.typ ? 'generator' : r); drop(r, id, p ? 'Usunięte.' : 'Karta usunięta z bazy.'); },
      imiona() { if (W.im) W.im = null; else losujIm(); }, imL() { losujIm(); }, imP(p) { W.imP = p; losujIm(); },
      imZ(i) { const n = W.im[i], g = grajacy(), id = add('npc', { n, ...(wSesjiN() ? { zna: Object.fromEntries(g.map(b => [b.id, poznaje()])) } : {}) }); W.im = W.im.filter((_, j) => j !== +i); toast(`${n}: zapisane w bazie NPC.`, 'Otwórz', () => idz('npc-' + id)); },
      nowyZG(id) { if (!id) { W.prop = null; return; } if (id === '-') return idz('generator'); losujP(id); idz('npc'); },
      innyN() { D.pn0 = imie(W.prop?.t === '-o' ? 'Obie' : S.npc.get(W.prop?.t)?.plec); }, innyC() { if (W.prop?.t === '-o') { const { kim, wyglad } = opisana(); D.pk = kim; D.pw0 = wyglad; return; } const t = S.npc.get(W.prop?.t); if (t) W.prop.o = osoba(t); },
      nast(v) { const [id, b, d] = roz(v), z = structuredClone(S.npc.get(id).zna); z[b].r = Math.max(-2, Math.min(2, nastaw(z[b]) + +d)); edit('npc', id, { zna: z }); },
      poznal(v) { const [id, b] = roz(v), z = structuredClone(S.npc.get(id)?.zna || {}), byl = structuredClone(z), im = S.badacze.get(b)?.name || ''; if (z[b]) delete z[b]; else z[b] = poznaje(); edit('npc', id, { zna: z }); if (byl[b]?.t || byl[b]?.r) toast(`${im}: usunięte razem z nastawieniem i notatką.`, 'Cofnij', () => { edit('npc', id, { zna: byl }); draw(); }); },
      /* Osoba wylosowana do walki zostaje w bazie jako konkretny NPC. Karta z walki jest osobna i się nie zmienia. */
      doBazy(id) { const { przyg, wzor, wyd, rodz, id: _, at, ...o } = structuredClone(S.npc.get(id)), n = rodz && o.n.startsWith(rodz + ' ') ? o.n.slice(rodz.length + 1) : o.n; idz('npc-' + add('npc', { ...o, n, kim: o.kim || rodz || '' })); toast(`${n}: jest w bazie NPC.`); },
      kopiaKarty(v) { const [r, id] = roz(v), o = structuredClone(S[r].get(id)); idz(r + '-' + add(r, { ...o, n: (o.n || '') + ' (kopia)' })); toast('To jest kopia. Zmień nazwę i co trzeba.'); },
      nowyAtak(v) { const [r, id] = roz(v); edit(r, id, { ataki: [...(S[r].get(id).ataki || []), { n: '', v: '', o: '' }] }); },
      usunAtak(v) { const [r, id, i] = roz(v), o = S[r].get(id).ataki; edit(r, id, { ataki: o.filter((_, j) => j !== +i) }); toast('Atak usunięty.', 'Cofnij', () => { edit(r, id, { ataki: o }); draw(); }); },
      /* tajne informacje */
      /* Kolejny dzień w grze: data o jeden do przodu, a dzienne straty Poczytalności od nowa u obecnych i u tych, którzy grali wcześniej w tej sesji. */
      nastDzien() {
        const s = open(); if (!s) return; const o = S.kalendarz.get('dzis') || null, h = here(s), kto = badacze().filter(b => h.includes(b.id) || tj(b.id).doba?.s === s.id).map(b => [b.id, tj(b.id).doba || null]);
        akcje.dzisUst(przesun(dzisG(), 1)); kto.forEach(([id]) => nowaDoba(id));
        toast(`Nowy dzień: ${napis(dzisG(), { weekday: 'long', day: 'numeric', month: 'long' })}. Dzienne straty Poczytalności liczą się od nowa.`, 'Cofnij', () => { save('kalendarz', 'dzis', o); kto.forEach(([id, d]) => ustaw('bohaterowie', id, { doba: d })); W.dzien = W.mies = ''; draw(); });
      },
      taj(v) { W.taj = v; },
      licz(v) { const [id, i, d] = roz(v), l = structuredClone(tj(id).liczniki || []); if (!l[i]) return; l[i].v = Math.max(0, Math.min(num(l[i].m) || 999, num(l[i].v) + +d)); ustaw('bohaterowie', id, { liczniki: l }, 1); },
      strz(v) { W.strz = W.strz === v ? '' : v; W.strzR = {}; W.strzB = W.strz ? grajacy()[0]?.id || '' : ''; W.pp = D.ss = ''; }, strzB(v) { W.strzB = W.strzB === v ? '' : v; W.pp = D.ss = ''; },
      pp(v) { W.pp = W.pp === v ? '' : v; },
      tarT(v) { const [id, i, d, f] = roz(v), l = structuredClone(tj(id).tarcze || []), t = l[i]; if (!t) return; t[f] = Math.max(0, (f === 't' ? tar(t) : stala(t)) + +d); ustaw('bohaterowie', id, { tarcze: l }, 1); },
      usunT(v) { const [id, i] = roz(v), o = tj(id).tarcze || []; ustaw('bohaterowie', id, { tarcze: o.filter((_, j) => j !== +i) }); toast('Tarcza usunięta. Poczytalność na karcie bez zmian.', 'Cofnij', () => { ustaw('bohaterowie', id, { tarcze: o }); draw(); }); },
      usunLicz(v) { const [id, i] = roz(v), o = tj(id).liczniki || []; ustaw('bohaterowie', id, { liczniki: o.filter((_, j) => j !== +i) }); toast('Licznik usunięty.', 'Cofnij', () => { ustaw('bohaterowie', id, { liczniki: o }); draw(); }); },
      usunWpis(v) { const [id, i] = roz(v), o = tj(id).wpisy || []; ustaw('bohaterowie', id, { wpisy: o.filter((_, j) => j !== +i) }); toast('Informacja usunięta.', 'Cofnij', () => { ustaw('bohaterowie', id, { wpisy: o }); draw(); }); },
      /* walka */
      nowaWalka() { idz('w-' + add('walki', { stan: 'start', n: '', p: grana()?.id || '', sklad: [], gracze: grajacy().map(b => b.id), notatki: '' })); },
      gramy(id) { gram(walka(id).gra ? '' : id); },
      rowne() { W.rowne = !W.rowne; }, dod(v) { W.dod = W.dod === v ? '' : v; D.ilk = '1'; D.nzk = ''; D.mck = String(S[roz(v)[0]].get(roz(v)[1])?.MOC ?? ''); setTimeout(() => document.getElementById('ilk')?.select(), 0); },
      losujK(v) { const [r, id] = roz(v), o = S[r].get(id), wz = S[r].get(o.wzor), n = wz.typ ? osoba(wz) : inna(wz), ST = wz.typ ? [...STATY, 'umiej', 'poc', 'pm', 'ruch'] : STATY, byl = Object.fromEntries(ST.map(k => [k, o[k] ?? ''])); edit(r, id, Object.fromEntries(ST.map(k => [k, n[k] ?? '']))); toast(`${o.n}: nowe cechy.`, 'Cofnij', () => { edit(r, id, byl); draw(); }); },
      usunK(v) { const [r, id] = roz(v); drop(r, id, 'Usunięte.'); },
      nowaZum(id) { edit('npc', id, { zum: [...(S.npc.get(id).zum || []), { n: '', a: '', b: '' }] }); },
      usunZum(v) { const [id, i] = roz(v), l = S.npc.get(id).zum; edit('npc', id, { zum: l.filter((_, j) => j !== +i) }); toast('Umiejętność usunięta.', 'Cofnij', () => { edit('npc', id, { zum: l }); draw(); }); },
      osobne(v) { const [id, r, p] = roz(v), x = walka(id).sklad.find(x => x.r === r && x.id === p); zrobKopie(id, r, p, Math.max(1, num(x.ile))); akcje.bezP(v); },
      usunPrzyg(id) { const w = walka(id), l = [...kopie(id).map(({ r, id: k }) => [r, k, S[r].get(k)]), ...lupyR((w.akty || []).flatMap(a => (a.wyd || []).map(e => e.id)))]; idz('scenariusze'); l.forEach(([r, k]) => save(r, k, null)); save('walki', id, null); toast('Scenariusz usunięty razem z przeciwnikami.', 'Cofnij', () => { save('walki', id, w); l.forEach(([r, k, o]) => save(r, k, o)); draw(); }); },
      akt(v) { const [id, a] = roz(v), w = walka(id); edit('walki', id, { akt: a, akty: w.akty.map(x => x.id === a && x.zam ? { ...x, zam: false } : x) }); setTimeout(() => document.getElementById('akt-teraz')?.scrollIntoView({ block: 'start' }), 0); },
      dalejA(v) { const [id, k, n] = roz(v), w = walka(id), byl = { akt: w.akt || '', akty: w.akty }; edit('walki', id, { akt: n || k, akty: w.akty.map(x => x.id === k ? { ...x, zam: true } : x) }); if (k !== 'w') toast('Akt zakończony.', 'Cofnij', () => { edit('walki', id, byl); draw(); }); setTimeout(() => document.getElementById('akt-teraz')?.scrollIntoView({ block: 'start' }), 0); },
      obok(v) { W.obok = v; },
      lupB(id) { W.lupB = W.lupB === id ? '' : id; }, lupE(id) { W.lupE = W.lupE === id ? '' : id; },
      lupU(v) { const [e, i] = roz(v), byl = S.lupy.get(e), l = byl.l.filter(x => x.id !== i); save('lupy', e, l.length ? { ...byl, l } : null); toast('Usunięte z łupów.', 'Cofnij', () => { save('lupy', e, byl); draw(); }); },
      lupD(v) {
        const [e, i] = roz(v), x = lupyW(e).find(x => x.id === i), g = grajacy(), b = g.find(b => b.id === W.lupB) || (g.length === 1 ? g[0] : null); if (!x) return; if (!b) return toast('Najpierw wybierz, kto dostaje.');
        const n = bezK(x.n), o = bezK(x.o), c = kasaL(x), zap = f => { const r = S.lupy.get(e); if (r) save('lupy', e, { ...r, l: r.l.map(y => y.id === i ? { ...y, dal: f(y.dal || []) } : y) }); }; if (!n) return toast('Ten przedmiot nie ma nazwy.'); const q = c ? num(x.q) || 1 : 1, d = { b: b.id, q, k: uid() };
        const byl = S.badacze.get(b.id).items || ''; let w = null, po = byl;
        if (c) w = add('kasa', { b: b.id, s: open()?.id || '', c: c * q, w: 'Znalezione' });
        else { const m = msc(byl), wz = cennik().find(p => p.b && p.n.toLowerCase() === n.toLowerCase()), br = window.DANE?.bron?.[duza(n)] ? '' : wz?.b; doloz(m[0].l, 1, br ? `${n} | ${br}` : o ? `${n} | ${o}` : n); po = zloz(m); edit('badacze', b.id, { items: po }); }
        zap(l => [...l, d]); toast(`${zwany(b)} dostaje: ${c ? zl(c * q) : n}`, 'Cofnij', () => { if (w) save('kasa', w, null); else { if ((S.badacze.get(b.id)?.items || '') !== po) return toast('Ekwipunek zdążył się zmienić, nie cofam.'); edit('badacze', b.id, { items: byl }); } zap(l => l.filter(y => y.k !== d.k)); draw(); });
      },
      /* podgląd: zmienia wyłącznie W.podg */
      podS(id) { W.podg = null; W.obok = 'a'; W.strz = ''; idz('pod-' + id); }, podO() { W.podg = null; W.strz = ''; scrollTo(0, 0); },
      podA(v) { const a = roz(v)[1]; W.podg.akt = a; W.podg.zam = W.podg.zam.filter(x => x !== a); setTimeout(() => document.getElementById('akt-teraz')?.scrollIntoView({ block: 'start' }), 0); },
      podD(v) { const [, k, n] = roz(v); W.podg.akt = n || k; if (k !== 'w') W.podg.zam.push(k); setTimeout(() => document.getElementById('akt-teraz')?.scrollIntoView({ block: 'start' }), 0); },
      podZ(v) { const [id, e] = roz(v), g = W.podg, tu = terazA(wPodg(id)); if (tu !== 'w') g.akt = tu; g.zr = g.zr.includes(e) ? g.zr.filter(x => x !== e) : [...g.zr, e]; },
      podW(v) { const [id, e] = roz(v); toast(`W sesji zacznie się tu walka: ${wWyd(walka(id), e).map(k => k.o.n).join(', ')}.`); }, podN() { toast('To tylko podgląd, nic się nie zapisało.'); },
      krok(v) { W.kro = W.kro === v ? '' : v; },
      odhW(v) { const [id, k, f] = roz(v); edit('watki', id, { kro: watek(id).kro.map(x => x.id === k ? { ...x, [f]: x[f] ? '' : { s: num(open()?.no), d: dzisG() } } : x) }); },
      krokRuch(v) { const [id, i, d] = roz(v), l = [...watek(id).kro], j = +i + +d; if (!l[j]) return; [l[i], l[j]] = [l[j], l[i]]; edit('watki', id, { kro: l }); },
      usunKrok(v) { const [id, i] = roz(v), l = watek(id).kro; edit('watki', id, { kro: l.filter((_, j) => j !== +i) }); toast('Etap usunięty.', 'Cofnij', () => { edit('watki', id, { kro: l }); draw(); }); },
      odepnij(v) { const [id, f, x] = roz(v), l = watek(id)[f]; edit('watki', id, { [f]: l.filter(y => y !== x) }); toast('Odpięte.', 'Cofnij', () => { edit('watki', id, { [f]: l }); draw(); }); },
      zamW(id) { const z = !watek(id).zam; edit('watki', id, { zam: z }); toast(z ? 'Wątek zamknięty.' : 'Wątek znowu otwarty.'); },
      usunW(id) { idz('watki'); drop('watki', id, 'Wątek usunięty.'); },
      baz(v) { W.baz = W.baz === v ? '' : v; W.dod = ''; }, wyd(v) { W.wyd = W.wyd === v ? '' : v; W.baz = W.dod = ''; },
      nowyAkt(id) { const l = walka(id).akty || []; edit('walki', id, { akty: [...l, { id: uid(), n: '', o: '', wyd: [] }] }); },
      aktRuch(v) { const [id, i, d] = roz(v), l = [...walka(id).akty], j = +i + +d; if (!l[j]) return; [l[i], l[j]] = [l[j], l[i]]; edit('walki', id, { akty: l }); },
      /* Na skraju aktu wydarzenie przechodzi do sąsiedniego. */
      wydRuch(v) { const [id, e, d] = roz(v), l = structuredClone(walka(id).akty), i = l.findIndex(a => a.wyd.some(x => x.id === e)), a = l[i].wyd, j = a.findIndex(x => x.id === e), [x] = a.splice(j, 1), n = j + +d; if (n < 0 || n > a.length) { const o = l[i + +d]; if (!o) return; +d < 0 ? o.wyd.push(x) : o.wyd.unshift(x); } else a.splice(n, 0, x); edit('walki', id, { akty: l }); },
      usunWydS(v) { const [id, e] = roz(v); usunZ(id, walka(id).akty.map(a => ({ ...a, wyd: a.wyd.filter(x => x.id !== e) })), [e], 'Wydarzenie usunięte.'); },
      usunAkt(v) { const [id, i] = roz(v), l = walka(id).akty; usunZ(id, l.filter((_, j) => j !== +i), (l[i].wyd || []).map(e => e.id), 'Akt usunięty.'); },
      zrob(v) { const [id, e] = roz(v), byl = walka(id).akty, x = byl.flatMap(a => a.wyd || []).find(x => x.id === e); const map = odkryjW(x, !x.zr); if (!x.zr) toast(`Już było: ${x.n || 'wydarzenie'}.${map}`, 'Cofnij', () => { odkryjW(x, false); edit('walki', id, { akty: byl }); draw(); }); const tu = terazA(walka(id)); edit('walki', id, { ...(tu !== 'w' ? { akt: tu } : {}), akty: walka(id).akty.map(a => ({ ...a, wyd: (a.wyd || []).map(x => x.id === e ? { ...x, zr: !x.zr } : x) })) }); },
      walkaW(v) { const [id, k] = roz(v), w = walka(id), e = w.akty.flatMap(a => a.wyd || []).find(x => x.id === k); idz('w-' + add('walki', { stan: 'start', n: e.n || '', p: id, wyd: k, sklad: wWyd(w, k).map(({ r, id }) => ({ r, id, ile: padl(id) ? 0 : 1 })), gracze: grajacy().map(b => b.id), notatki: e.o || '' })); },
      walczy(v) { const [id, b] = roz(v), g = walka(id).gracze || []; edit('walki', id, { gracze: g.includes(b) ? g.filter(x => x !== b) : [...g, b] }); },
      ileP(v) { const [id, r, p, d] = roz(v), l = structuredClone(walka(id).sklad || []), x = l.find(x => x.r === r && x.id === p); if (x) x.ile = Math.max(0, Math.min(S[r].get(p)?.przyg ? 1 : 30, num(x.ile) + +d)); else l.push({ r, id: p, ile: 1 }); edit('walki', id, { sklad: l }); },
      bezP(v) { const [id, r, p] = roz(v); edit('walki', id, { sklad: walka(id).sklad.filter(x => !(x.r === r && x.id === p)) }); },
      rusz(id) {
        const w = walka(id), jest = grajacy().map(b => b.id), ucz = (w.gracze || []).filter(b => jest.includes(b)).map(b => ({ k: uid(), r: 'badacze', id: b, ini: zrGracza(S.badacze.get(b)), los: Math.random() }));
        for (const x of skl(w)) ucz.push(...wystaw(x.r, x.id, num(x.ile), ucz));
        if (!ucz.length) return toast('Wybierz, kto walczy.');
        const n = { ...w, stan: 'trwa', runda: 1, ucz }; edit('walki', id, { stan: 'trwa', runda: 1, szlo: false, swieza: false, ucz, tura: kolej(n).find(dziala)?.k || '', s: open()?.id || '' }); W.at = null; W.otw = W.ini = W.pw = W.san = ''; scrollTo(0, 0);
      },
      tura(v) {
        const [id, d] = roz(v), w = walka(id); let l = kolej(w), ucz = w.ucz, swieza = false; if (!l.some(dziala)) return toast('Nikt nie może teraz działać.');
        let i = l.findIndex(u => u.k === w.tura), r = num(w.runda); if (i < 0) i = +d > 0 ? -1 : l.length;
        for (let n = 0; n <= l.length; n++) {
          i += +d;
          if (i >= l.length) { i = 0; r++; ucz = wyjeli(ucz.map(u => u.info ? { ...u, info: '' } : u)); l = kolej({ ...w, ucz }); swieza = ucz.some(u => u.prz); }
          if (i < 0) { if (r <= 1) return toast('To początek walki.'); i = l.length - 1; r--; }
          if (dziala(l[i])) break;
        }
        W.at = null; edit('walki', id, { tura: l[i].k, runda: r, szlo: true, swieza, ...(ucz === w.ucz ? {} : { ucz }) }); setTimeout(() => document.getElementById('u-' + l[i].k)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0);
      },
      otw(v) { W.otw = W.otw === v ? '' : v; }, dol() { D.dol = !D.dol; },
      dolP(v) { const [id, r, p] = roz(v), w = walka(id), n = r === 'badacze' ? [{ k: uid(), r, id: p, ini: zrGracza(S.badacze.get(p)), los: Math.random() }] : wystaw(r, p, 1, w.ucz); edit('walki', id, { ucz: [...w.ucz, ...n] }); toast('Dołącza: ' + nazwaU(n[0])); },
      usunU(v) { const [id, kk] = roz(v), o = walka(id).ucz, t = walka(id).tura; if (t === kk && o.length > 1) akcje.tura(id + '|1'); edit('walki', id, { ucz: o.filter(u => u.k !== kk) }); toast('Usunięte z walki.', 'Cofnij', () => { edit('walki', id, { ucz: o, tura: t }); draw(); }); },
      bron(v) {
        const [id, kk] = roz(v), w = walka(id), u = w.ucz.find(u => u.k === kk), na = ch => w.ucz.map(x => x.k === kk ? { ...x, ...ch } : x);
        if (u.bron) return zmienU(id, kk, { bron: '', info: '', prz: false });
        if (w.szlo) { zmienU(id, kk, { bron: 'plan', info: '' }); return toast(`${nazwaU(u)}: przerzut z kością premiową na początku następnej rundy.`); }
        zmienU(id, kk, { bron: 'tak' }); toast(`${nazwaU(u)}: rzut na ZR z kością premiową.${poziomI(u) >= 0 ? ' Jeśli był bez niej, popraw poziom.' : ''}`);
      },
      stronaU(v) { const [id, kk] = roz(v), w = walka(id); poRzutach(w, w.ucz.map(u => u.k === kk ? { ...u, str: swoj(u) ? 'p' : 's' } : u)); },
      ini(v) { W.ini = W.ini === v ? '' : v; },
      iniP(v) { const [id, kk, n] = roz(v), w = walka(id); W.ini = ''; poRzutach(w, w.ucz.map(u => u.k === kk ? wynikI(u, { ...u, poz: !u.prz && u.poz === +n ? null : +n, rz: 0 }) : u)); },
      iniR(v) { const [id, kk] = roz(v), w = walka(id); let n; W.ini = ''; poRzutach(w, w.ucz.map(u => u.k === kk ? wynikI(u, n = rzuc(u)) : u)); toast(`${nazwaU(n)}: rzut ${n.rz}, ${POZIOMY[poziomI(n)]}.`); },
      rzuty(id) { const w = walka(id), byl = w.ucz, t = w.tura; poRzutach(w, byl.map(u => brak(u) ? rzuc(u) : u)); toast('Rzuty na inicjatywę gotowe.', 'Cofnij', () => { edit('walki', id, { ucz: byl, tura: t }); draw(); }); },
      odNowa(id) { const w = walka(id), { ucz, tura, szlo } = w; edit('walki', id, { szlo: false, ucz: ucz.map(u => ({ ...u, poz: null, rz: 0, prz: false, info: '' })) }); toast('Zaznacz inicjatywę od nowa.', 'Cofnij', () => { edit('walki', id, { ucz, tura, szlo }); draw(); }); },
      zacznijR(id) { const w = walka(id); edit('walki', id, { szlo: true, tura: kolej(w).find(dziala)?.k || '' }); },
      poza(v) { const [id, kk] = roz(v); zmienU(id, kk, { poza: !walka(id).ucz.find(u => u.k === kk).poza }); },
      pw(v) { const [kk, pole] = roz(v); W.pw = W.pw === kk && !pole ? '' : kk; const w = walka(route().slice(2)), u = w?.ucz.find(u => u.k === kk), o = u?.r === 'badacze' && wzor(u); D.pwn = u ? String(pwU(u)[0]) : ''; D.psn = o ? String(num(o.san)) : ''; D.pln = o ? String(num(o.luck)) : ''; setTimeout(() => { const i = document.getElementById(pole || 'pwn'); i?.focus(); i?.select(); }, 0); },
      ciezka(v) { const [id, kk] = roz(v); zmienU(id, kk, { ciezka: !walka(id).ucz.find(u => u.k === kk).ciezka }); },
      san(v) { W.san = W.san === v ? '' : v; W.pp = D.sn = D.sod = ''; setTimeout(() => document.getElementById('sn')?.focus(), 0); },
      atak(v) { const [, kk, i] = roz(v), n = i === 'wl' ? i : +i, p = W.at; W.at = p?.k === kk && p.i === n ? null : { nr: uid(), k: kk, i: n, cel: p?.k === kk ? p.cel : '', obr: '', kto: '' }; D.obr = ''; },
      atPalna() { if (W.at.obr) zapiszOb(tejW(), W.at.cel, false); Object.assign(W.at, { palna: !W.at.palna, obr: '', kto: '', wyn: '' }); }, sojusz() { W.at.so = true; },
      bezObr() { W.at = null; D.obr = ''; }, zerujOb(v) { const [id, kk] = roz(v); zmienU(id, kk, { ob: null }); },
      cel(v) { if (W.at.obr) zapiszOb(tejW(), W.at.cel, false); Object.assign(W.at, { cel: v, obr: '', kto: '', wyn: '' }); }, obrona(v) { zapiszOb(tejW(), W.at.cel, W.at.obr !== v); Object.assign(W.at, { obr: W.at.obr === v ? '' : v, kto: '', wyn: '' }); }, traci(v) { W.at.kto = v; W.at.wyn = ''; },
      zadaj(v, bez) {
        const [id, kk] = roz(v), w = walka(id), u = w.ucz.find(u => u.k === kk), t = traciPW(w, u), n = rzut(D.obr);
        if (!t) return toast('Wybierz, kto traci PW.'); if (n == null) return toast('Wpisz liczbę obrażeń.');
        D.obr = ''; W.at = null; rana(w, t, n, bez === true);
      },
      atRzutM(v) { const [id, kk] = roz(v), w = walka(id); W.at.wyn = [w.ucz.find(x => x.k === kk), w.ucz.find(x => x.k === W.at.cel)].map(x => { const r = k(100); return `${E(nazwaU(x))}: rzut <b>${r}</b>, <b>${stopien(r, mocU(x))}</b>.`; }).join(' '); },
      atObrM(v) { const [id, kk] = roz(v), u = walka(id).ucz.find(x => x.k === kk); D.obr = String(rzut(kosciM(wybrany(u), W.at.kto)) ?? ''); },
      bezPan(v) { akcje.zadaj(v, true); },
      atRzut(v) {
        const [id, kk] = roz(v), w = walka(id), u = w.ucz.find(u => u.k === kk), a = wybrany(u), c = w.ucz.find(x => x.k === W.at.cel), pr = przewaga(w, a, c), r = pr ? premia(k(100)) : k(100), ob = W.at.obr, r2 = k(100);
        W.at.wyn = `${E(nazwaU(u))}: rzut${pr ? ' z kością premiową' : ''} <b>${r}</b>, <b>${a.zaw && r >= a.zaw ? 'broń się zacięła' : stopien(r, num(a.v))}</b>.${ob ? ` ${E(nazwaU(c))}, ${ob === 'k' ? 'kontratak' : 'unik'}: rzut <b>${r2}</b>, <b>${stopien(r2, ob === 'k' ? wreczU(c) : unikU(c))}</b>.` : ''}`;
      },
      atObr(v) { const [id, kk, i] = roz(v), w = walka(id), x = czym(w, w.ucz.find(u => u.k === kk)).filter(x => x.a?.o)[+i], n = rzut(x.a.o, moU(x.u)), t = obrazenia(x.a.o, moU(x.u)); if (n != null) D.obr = String(Math.max(0, n)); else W.at.wyn = t ? `Obrażenia: ${t}.` : 'Tych obrażeń aplikacja nie umie rzucić, wpisz wynik z kostek.'; },
      koniecW(id) { edit('walki', id, { stan: 'koniec', s: open()?.id || walka(id).s || '' }); idz(walka(id).wyd && open() ? 'sesja' : 'walki'); toast('Walka zakończona.', 'Cofnij', () => { edit('walki', id, { stan: 'trwa' }); idz('w-' + id); draw(); }); },
      usunWalke(id) { const w = walka(id), l = kopie(id).map(({ r, id: k }) => [r, k, S[r].get(k)]); idz('walki'); l.forEach(([r, k]) => save(r, k, null)); save('walki', id, null); toast('Usunięte.', 'Cofnij', () => { save('walki', id, w); l.forEach(([r, k, o]) => save(r, k, o)); draw(); }); },
      /* mapa */
      mapaDuza() { M.duza = !M.duza; },
      mapaUl() { M.ul = !M.ul; }, ulub(v) { const k = ulK(v), l = S.ulubione.get('mapa')?.l || [], jest = l.includes(k); save('ulubione', 'mapa', { l: jest ? l.filter(x => x !== k) : [...l, k] }); toast(jest ? 'Usunięte z ulubionych.' : 'Dodane do ulubionych.'); },
      mapaUkryj(v) { M.uk = M.uk.includes(v) ? M.uk.filter(x => x !== v) : [...M.uk, v]; },
      mapaTryb(v) { M.tryb = v; M.gdzie = null; if (v === 'nowe') M.wy = ''; if (v) setTimeout(() => document.querySelector('.mapa')?.scrollIntoView({ block: 'nearest' }), 0); },
      mapaPokaz(id) { const o = miejsce(id); if (!o) return; M.wy = id; M.tryb = ''; M.gdzie = null; [M.x, M.y] = window.MAPA.xy(o.x, o.y); M.k = Math.max(M.k, 7); setTimeout(() => document.querySelector('.mapa')?.scrollIntoView({ block: 'start' }), 0); },
      usunMiejsce(id) { M.wy = ''; const p = S.mapa.get(id)?.p; if (route() !== 'mapa') idz('miejsca'); drop('mapa', id, p ? 'Przywrócony krótki opis.' : 'Miejsce usunięte.'); },
      popraw(k) { if (k[0] === 'p') { const o = miejsce(k); k = 'w' + add('mapa', { ...o, p: o.n }); idz('m-' + k); W.popr = k; } else D.o_popr = true; },
      pokazM(k) { idz('mapa'); akcje.mapaPokaz(k); }, naMapie(k) { M.wy = k; M.gdzie = null; idz('mapa'); akcje.mapaTryb('przenies'); },
      osobaTu(k) { let id = k.slice(1); const o = miejsce(k); if (k[0] === 'p') id = add('mapa', { ...o, p: o.n }); akcje.nowyZG(typS()); if (W.prop) W.prop.m = id; },
      /* kalendarz */
      dzien(v) { if (W.mies !== v.slice(0, 7)) W.ileM = 1; W.dzien = v; W.mies = v.slice(0, 7); }, dzienL(v) { akcje.dzien(v); setTimeout(() => document.querySelector('.kal')?.scrollIntoView({ block: 'start' }), 0); }, dalejK() { W.ileM = (num(W.ileM) || 1) + 1; },
      kalUkryj(v) { const u = ukryte(); localStorage['kal-ukryte'] = JSON.stringify(u.includes(v) ? u.filter(x => x !== v) : [...u, v]); },
      doMoich(v) { const u = ukryte(), x = wMiesiacu(W.dzien.slice(0, 7)).filter(q => q.d === W.dzien && q.k !== 'm' && !u.includes(q.k))[+v]; if (!x) return; const id = add('kalendarz', { d: x.d, t: x.n.slice(0, 160), o: [x.m, x.o].filter(Boolean).join('. '), s: open()?.id || '' }); toast('Dopisane do Twoich wpisów.', 'Cofnij', () => { save('kalendarz', id, null); draw(); }); },
      mies(v) { W.ileM = 1; const [r, m] = W.mies.split('-').map(Number); W.mies = dataT(r, m + +v, 1).slice(0, 7); },
      dzisUst(v) { ustaw('kalendarz', 'dzis', { d: v, g: 0 }); akcje.dzien(v); }, dzisPlus(v) { if (+v === 1 && open()) return akcje.nastDzien(); akcje.dzisUst(przesun(dzisG(), +v)); },
      usunWyd(id) { drop('kalendarz', id, 'Wydarzenie usunięte.'); },
      /* sklep i ceny */
      klient(v) { W.kto = v; }, dzial(v) { W.dzial = W.dzial === v ? '' : v; },
      zamknijP() { W.poj = null; W.koniecK = false; }, dla(v) { W.dla = v; }, koniecK() { W.koniecK = true; },
      /* zgoda na zmianę gotówki przez graczy dotyczy tylko tej sesji, więc następna znów zaczyna bez niej */
      przC(v) { W.prz = { czyj: v, kto: W.prz.kto === v ? '' : W.prz.kto, l: [] }; }, przK(v) { W.prz.kto = v; const s = open(), a = s && przeA(s).find(x => x.kto === v && x.czyj === W.prz.czyj); if (a && !W.prz.l.length) W.prz.l = [...a.l]; },
      przP(v) { const l = W.prz.l; W.prz.l = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; }, przW() { const l = nazR(S.badacze.get(W.prz.czyj)).flatMap(m => m[1]); W.prz.l = l.every(x => W.prz.l.includes(x)) ? [] : l; },
      przU() { const s = open(), p = W.prz, o = S.badacze.get(p.czyj); if (!s || !o) return; if (!p.kto) return toast('Wybierz, kto przeszukuje.'); if (!p.l.length) return toast('Zaznacz co najmniej jeden przedmiot.');
        /* stare zapisy ekwipunku porządkujemy, żeby baza znalazła rzeczy po nazwie */ const t = zloz(msc(o.items)); if (t !== (o.items || '')) edit('badacze', p.czyj, { items: t });
        save('przeszukanie', p.kto + '_' + p.czyj, { s: s.id, kto: p.kto, czyj: p.czyj, l: p.l, w: przeA(s).find(x => x.kto === p.kto && x.czyj === p.czyj)?.w || [] }); toast(`${zwany(S.badacze.get(p.kto))} może zabrać wybrane przedmioty: ${p.l.length}.`); W.prz = null; },
      przZ(v) { const x = S.przeszukanie.get(v); if (x) W.prz = { czyj: x.czyj, kto: x.kto, l: [...x.l] }; }, przX(v) { const x = S.przeszukanie.get(v); save('przeszukanie', v, x?.w?.length ? { ...x, l: [] } : null); toast('Przeszukiwanie zakończone.'); },
      /* Cofnięcie zabrania: przedmiot wraca tam, skąd zniknął. */
      zwrocP(v) {
        const [id, i] = roz(v), x = S.przeszukanie.get(id), w = x?.w?.[+i], a = w && S.badacze.get(x.kto), b = w && S.badacze.get(x.czyj); if (!a || !b) return; const po = wyjmijP(a.items, w.n, w.q);
        if (po == null) return toast(`${zwany(a)} nie ma już tego przedmiotu.`);
        edit('badacze', x.kto, { items: po }); edit('badacze', x.czyj, { items: wlozP(b.items, w.n, w.q, w.m) }); save('przeszukanie', id, { ...x, w: x.w.filter((_, j) => j !== +i) }); toast(`${zwany(b)} ma z powrotem: ${w.n.split(' | ')[0]}.`);
      },
      gotS() { const s = open(); if (s) ustaw('gotowka', s.id, { wl: !S.gotowka.get(s.id)?.wl }); },
      pob() { W.pob = !W.pob; },
      doK(v) { const p = cennik().find(p => p.id === v); if (p && klient()) otworzP({ ...wierszK(p), kosz: true }); },
      zK(v) { ustawK(klient(), kosz().filter((_, i) => i !== +v)); if (!kosz().length) W.koniecK = false; },
      poz(v) { const p = cennik().find(p => p.id === v); if (!p) return; if (route() === 'sklep') return otworzP(wierszK(p)); D.poz = D.poz === v ? '' : v; Object.assign(D, { cn: p.n, cc: naPole(p.c), ck: p.k, co: p.o }); if (p.b) polaB(p.b).forEach((x, i) => { D['cb' + i] = x; }); },
      wsp() { W.wsp = !W.wsp; },
      bronKarty(v) { const [r, id] = roz(v), p = cennik().find(p => p.id === D.brk), o = S[r].get(id); if (!p) return toast('Najpierw wybierz broń z listy.'); const [um, ob] = polaB(p.b); edit(r, id, { ataki: [...(o.ataki || []), { n: p.n, v: String(num(o.ataki?.[0]?.v) || BAZOWE[um] || ''), ...(o.typ ? { w: String(num(o.ataki?.[0]?.w) || BAZOWE[um] || ''), um } : {}), o: ob === '-' ? '' : ob }] }); D.brk = ''; toast('Dodana broń: ' + p.n + '. Sprawdź szansę trafienia.'); },
      cenaNaStale() { const c = kwota(D.kc); if (c == null) return toast('Wpisz cenę, np. 1,50.'); const o = cennik(); zapiszC(o.map(p => p.id === W.poj?.id ? { ...p, c } : p)); toast('Cena zapisana w cenniku.', 'Cofnij', () => { zapiszC(o); draw(); }); },
      usunC() { const o = cennik(); zapiszC(o.filter(p => p.id !== D.poz)); D.poz = ''; toast('Pozycja usunięta.', 'Cofnij', () => { zapiszC(o); draw(); }); },
    };
    const formularze = {
      zapiszP() { const n = (D.pn0 || '').trim(); if (!W.prop) return; if (!n) return toast('Wpisz imię i nazwisko.'); const id = add('npc', { ...W.prop.o, ...(W.prop.t === '-o' ? { wyglad: (D.pw0 || '').trim() } : {}), n, kim: (D.pk || '').trim(), ...(S.mapa.has(W.prop.m) ? { msc: W.prop.m } : {}), ...(wSesjiN() && D.pzn ? { zna: Object.fromEntries(grajacy().map(b => [b.id, poznaje()])) } : {}) }); W.prop = null; idz('npc-' + id); toast(`${n}: zapisane w bazie NPC.`); },
      nowyTyp() { const n = (D.nt || '').trim(); if (!n) return toast('Wpisz nazwę typu.'); D.nt = ''; idz('npc-' + add('npc', { typ: true, n, plec: PLCI[0], strona: 'Przeciwnik', zak: Object.fromEntries(ZAK.map(c => [c, c === 'poc' ? { a: '', b: '' } : { a: '40', b: '60' }])), zum: [], ataki: [{ n: 'Pięści i kopniaki', v: '25', w: '35', o: '1K3+MO', um: PIESCI }] })); },
      /* Wylosowane osoby należą do tej walki (przyg = id walki), więc nie zaśmiecają bazy ani scenariusza. */
      osoby(e) {
        const [id, p] = roz(e.target.dataset.v), n = num(D.ilk), w = walka(id); if (!(n >= 1 && n <= 30)) return toast('Wpisz liczbę od 1 do 30.'); W.dod = '';
        const l = zrobKopie(id, 'npc', p, n, '', (D.nzk || '').trim()), ch = { sklad: [...(w.sklad || []), ...l.map(x => ({ r: 'npc', id: x, ile: 1 }))] };
        if (w.stan === 'trwa') { ch.ucz = [...w.ucz]; l.forEach(x => ch.ucz.push(...wystaw('npc', x, 1, ch.ucz))); } edit('walki', id, ch);
      },
      nowaKarta(e) { const r = e.target.dataset.r, n = (D.nk || '').trim(); if (!n) return toast('Wpisz nazwę.'); idz(r + '-' + add(r, { n, ataki: [] })); },
      licznik(e) {
        const n = (D.ln || '').trim(), v = parseInt(D.lv); if (!n || !(v >= 0)) return toast('Wpisz nazwę i liczbę.');
        for (const id of D.lw ? all('badacze').map(b => b.id) : [e.target.dataset.b]) { const l = tj(id).liczniki || []; if (!l.some(x => x.n.toLowerCase() === n.toLowerCase())) ustaw('bohaterowie', id, { liczniki: [...l, { n, v, m: v }] }); }
        D.ln = D.lv = ''; D.lw = false;
      },
      wpisB(e) { const id = e.target.dataset.b, n = (D.wn || '').trim(); if (!n) return toast('Wpisz informację.'); ustaw('bohaterowie', id, { wpisy: [...(tj(id).wpisy || []), { n, t: (D.wt || '').trim() }] }); D.wn = D.wt = ''; },
      nagroda() {
        const n = W.nag, s = open(); if (!n || !s) return; const ids = D.nw ? grajacy().map(b => b.id) : [n.b], ni = String(D.ni || '').trim().replace(/[−–]/g, '-'), ile = /^[+-]?\d{1,3}$/.test(ni) ? parseInt(ni) : 0;
        const naz0 = (D.nu || '').replace(/[[\]|]/g, '').trim(), kw = kwota(D.nkw), szt0 = (D.nsz || '').trim() ? parseInt(D.nsz) : 1, gdy = (x, a, z) => Math.max(a, Math.min(z, x)), zn = (o, x) => `${o} → ${x}`;
        if ((n.k === 'u' || n.x === 'rzecz') && !naz0) return toast(n.k === 'u' ? 'Wybierz umiejętność.' : 'Wpisz przedmiot.'); if (n.k !== 'r' && !ile) return toast('Wpisz, o ile, np. 5 albo −5.'); if (n.x === 'kasa' && !kw) return toast('Wpisz kwotę, np. 1,50.'); if (n.x === 'rzecz' && !(szt0 > 0 && szt0 < 10000)) return toast('Wpisz liczbę sztuk.');
        const cof = [], op = []; for (const id of ids) {
          const b = S.badacze.get(id); if (!b) continue; let zm = {}, t = '', w = null;
          if (n.k === 'c') { const o = num(b.ch?.[n.x]), x = gdy(o + ile, 0, 99), c = { ...b, ch: { ...b.ch, [n.x]: x } }, p = b.kor && b.ch0 ? przelicz(c) : {}; zm = { ch: c.ch, ...p, ...(p.kor ? { wiekOd: b.wiekOd || 0 } : {}) }; t = `${n.x} ${zn(o, x)}`; }
          if (n.k === 'u') { const l = structuredClone(b.skills || []), q = l.find(x => x?.n?.toLowerCase() === naz0.toLowerCase()), o = q ? num(q.v) : BAZOWE[naz0] || 0, x = gdy(o + ile, 0, 999); q ? q.v = x : l.push({ n: naz0, v: x, s: o, t: false }); zm = { skills: l }; t = `${q?.n || naz0} ${zn(o, x)}`; }
          if (n.k === 'p') { const o = num(b[n.x]), x = gdy(o + ile, 0, n.x === 'hp' ? num(b.hpM) : n.x === 'san' ? sanMax(b) : 99); zm = n.x === 'hp' ? zPW(b, x) : { [n.x]: x }; t = `${PUN.find(p => p[0] === n.x)[1]} ${zn(o, x)}`; }
          if (n.x === 'kasa') { w = add('kasa', { b: id, s: s.id, c: kw, w: 'Nagroda' }); t = zl(kw); }
          if (n.x === 'rzecz') { const c = cennik().find(p => p.n.toLowerCase() === naz0.toLowerCase()), l = msc(b.items), [m, nz] = szt(c?.n || naz0); doloz(l[0].l, m * szt0, c?.b && !window.DANE?.bron?.[nz] ? nz + ' | ' + c.b : nz); zm = { items: zloz(l) }; t = ileT(m * szt0, nz); }
          const byl = Object.fromEntries(Object.keys(zm).map(k => [k, b[k] ?? (k === 'rany' ? {} : k === 'items' ? '' : null)])), z0 = S.zalegle.get(id) || null; if (Object.keys(zm).length) edit('badacze', id, zm);
          const pp = add('postepy', { b: id, s: s.id, t: 'Nagroda: ' + t }); zapZ(id, s, { nagr: [...(krokZ(id, s).nagr || []), t] }); op.push(`${zwany(b)}: ${t}`);
          cof.push(() => { if (Object.keys(byl).length) edit('badacze', id, byl); if (w) save('kasa', w, null); save('postepy', pp, null); save('zalegle', id, z0); });
        }
        W.zakO = n.b; W.nag = null; czyscN(); toast(op.length > 2 ? `Nagroda dla wszystkich obecnych (${op.length}).` : op.join('. '), 'Cofnij', () => { cof.forEach(f => f()); draw(); });
      },
      rozwoj(e) {
        const id = e.target.dataset.v, s = open(), b = S.badacze.get(id); if (!b || !s && zal(id).r !== 'odl') return; const l = doRozw(b), o = structuredClone(b.skills), txt = [], wys = [], kr = S.zalegle.get(id) || null;
        const zg = zgl(id, 'r'); for (const { x, i } of l) { const t = wpisZ(`r-${id}-${i}`, zg?.[x.n] || null).trim(); if (t && !/^\d{1,2}$/.test(t)) return toast(`${x.n}: wpisz, o ile rośnie, albo zostaw puste.`); o[i].t = false; if (+t) { o[i].v = num(x.v) + +t; txt.push(`${x.n}: ${num(x.v)} → ${o[i].v}`); if (num(x.v) < 90 && o[i].v >= 90) wys.push(x.n); } }
        edit('badacze', id, { skills: o }); const ses = zal(id).r === 'odl' ? zal(id).s : s.id, w = add('postepy', { b: id, s: ses, t: 'Rozwój: ' + (txt.join(', ') || 'bez zmian') });
        zrobZ(id, s, 'r'); const gr = zglX(id, 'r'); for (const { i } of l) delete D[`r-${id}-${i}`]; poKroku(id);
        toast(`${zwany(b)}: ${txt.join(', ') || 'bez zmian'}${wys.length ? `. ${wys.join(', ')} ma co najmniej 90%, należy się 2K6 Poczytalności` : ''}`, 'Cofnij', () => { edit('badacze', id, { skills: b.skills }); save('postepy', w, null); save('zalegle', id, kr); if (gr) save('zgloszenia', id, gr); draw(); });
      },
      dodajR(e) {
        const id = e.target.dataset.v, n = (D.nru || '').trim(), b = S.badacze.get(id); if (!b) return; if (!n) return toast('Wpisz umiejętność.'); if (/^(Majętność|Mity Cthulhu)$/i.test(n)) return toast('Ta umiejętność nie rozwija się rzutem.');
        const l = structuredClone(b.skills || []), q = l.find(x => x?.n?.toLowerCase() === n.toLowerCase()); q ? q.t = true : l.push({ n, v: BAZOWE[n] || 0, s: BAZOWE[n] || 0, t: true }); edit('badacze', id, { skills: l }); D.nru = ''; if (route() === 'rozlicz') W.zakO = id;
      },
      gotowka(e) {
        const id = e.target.dataset.v, s = open(), b = S.badacze.get(id); if (!b || !s && zal(id).k !== 'odl') return; const zg = zgl(id, 'k'), t = wpisZ('g-' + id, zg && kwT(num(zg.c))).trim(), c = t ? kwota(t) : reka(id), kr = S.zalegle.get(id) || null; if (c == null) return toast(`${zwany(b)}: wpisz kwotę, np. 1,50.`);
        const z = zal(id), zl0 = z.k === 'odl' && z.s !== s?.id, r = c - reka(id), w = r && add('kasa', { b: id, s: zl0 ? z.s : s.id, c: r, w: 'Rozliczenie po sesji ' + num(zl0 ? z.no : s.no) });
        zrobZ(id, s, 'k'); const gr = zglX(id, 'k'); delete D['g-' + id]; poKroku(id); toast(`${zwany(b)} ma ${zl(c)}.`, 'Cofnij', () => { if (w) save('kasa', w, null); save('zalegle', id, kr); if (gr) save('zgloszenia', id, gr); draw(); });
      },
      wydarzenie() { const t = (D.kt || '').trim(); if (!t) return toast('Wpisz, co się wydarzyło.'); add('kalendarz', { d: W.dzien, t, o: '', s: open()?.id || '' }); D.kt = ''; },
      nowyW() { const n = (D.nwt || '').trim(); if (!n) return toast('Wpisz nazwę wątku.'); D.nwt = ''; idz('t-' + add('watki', { n, o: '', cel: '', zam: false, os: [], msc: [], kro: [] })); },
      nowyKrok(e) { const id = e.target.dataset.v, n = (D.nkr || '').trim(), k = { id: uid(), n, o: '', od: '', by: '', sl: '' }; if (!n) return toast('Wpisz etap albo plotkę.'); D.nkr = ''; W.kro = k.id; edit('watki', id, { kro: [...(watek(id).kro || []), k] }); },
      przypnij(e) { const id = e.target.dataset.v, t = watek(id), o = document.getElementById('p-os').value, m = document.getElementById('p-msc').value; if (!o && !m) return toast('Wybierz osobę albo miejsce.'); edit('watki', id, { os: [...new Set([...(t.os || []), o].filter(Boolean))], msc: [...new Set([...(t.msc || []), m].filter(Boolean))] }); D.o_przyp = false; },
      noweM() { const n = (D.nm || '').trim(); if (!n) return toast('Wpisz nazwę miejsca.'); const k = 'w' + add('mapa', { n, o: '', r: 'w' }); W.popr = k; idz('m-' + k); },
      miejsce() { const n = (D.mn || '').trim(); if (!n) return toast('Wpisz nazwę miejsca.'); const [x, y] = M.gdzie; M.wy = 'w' + add('mapa', { n, o: (D.mo || '').trim(), r: 'w', x, y }); M.gdzie = null; D.mn = D.mo = ''; toast('Miejsce zapisane.'); },
      podN() { akcje.podN(); },
      nowyL(e) { const id = e.target.dataset.v, k = 'nl' + id, n = bezK(D[k]); if (!n) return toast('Wpisz nazwę przedmiotu.'); const [q, x] = szt(n); ustaw('lupy', id, { l: [...lupyW(id), { id: W.lupE = uid(), n: duza(x), o: '', t: '', q: String(q) }] }); D[k] = ''; },
      scenariusz() { const n = (D.scn || '').trim(); if (!n) return toast('Wpisz nazwę.'); D.scn = ''; idz('w-' + add('walki', { stan: 'plan', n, gra: !grana(), sklad: [], notatki: '', akty: [{ id: uid(), n: '', o: '', wyd: [] }] })); },
      kopie(e) { const [id, r, p, wyd] = roz(e.target.dataset.v), n = num(D.ilk); if (!(n >= 1 && n <= 30)) return toast('Wpisz liczbę od 1 do 30.'); const o = S[r].get(p), moc = r === 'potwory' && cechaI(o) === 'MOC' ? num(D.mck) : 0; if (cechaI(o) === 'MOC' && !(moc > 0)) return toast('Wpisz MOC.'); W.dod = ''; zrobKopie(id, r, p, n, wyd, (D.nzk || '').trim(), moc); },
      noweWyd(e) { const [id, i] = roz(e.target.dataset.v), n = (D['nw' + i] || '').trim(), l = structuredClone(walka(id).akty), x = { id: uid(), n, o: '' }; if (!n) return toast('Wpisz, co się wydarzy.'); l[i].wyd = [...(l[i].wyd || []), x]; D['nw' + i] = ''; W.wyd = x.id; W.baz = ''; edit('walki', id, { akty: l }); },
      zadaj(e) { akcje.zadaj(e.target.dataset.v); },
      zadajM(e) {
        const [id, kk] = roz(e.target.dataset.v), w = walka(id), t = w.ucz.find(x => x.k === (W.at.kto === 'ja' ? kk : W.at.cel)), n = rzut(D.obr), byl = mocU(t); if (n == null) return toast('Wpisz, ile MOC traci.');
        const ust = x => t.r === 'badacze' ? edit('badacze', t.id, { ch: { ...S.badacze.get(t.id).ch, MOC: x } }) : zmienU(id, t.k, duch(t) ? { hp: x } : { moc: x }), po = Math.max(0, byl - n);
        D.obr = ''; W.at = null; ust(po); toast(`${nazwaU(t)}: MOC z ${byl} na ${po}.`, 'Cofnij', () => { ust(byl); draw(); });
      },
      pw(e) {
        const [id, kk] = roz(e.target.dataset.v), byl = walka(id).ucz, u = byl.find(u => u.k === kk), [hp, m] = pwU(u), o = wzor(u), b = u.r === 'badacze' && o;
        /* Bohaterom w tym samym okienku zmienia się też Poczytalność i Szczęście, od razu na karcie. */
        const pola = [['pwn', 'hp', duch(u) ? 'MOC' : 'PW', hp, m], ...(b ? [['psn', 'san', 'Poczytalność', num(b.san), sanMax(b)], ['pln', 'luck', 'Szczęście', num(b.luck), 99]] : [])], zm = {}, op = [];
        for (const [p, f, et, st, max] of pola) { const t = (D[p] || '').trim(); if (!/^\d{1,3}$/.test(t)) return toast(`Wpisz liczbę: ${et}.`); const n = +t === st ? st : Math.min(max, +t); if (n !== st) { zm[f] = n; op.push(`${et} z ${st} na ${n}${+t > max ? ', czyli najwięcej, ile można' : ''}`); } }
        W.pw = ''; if (!op.length) return; const przed = b ? { ...Object.fromEntries(Object.keys(zm).map(f => [f, num(b[f])])), ...('hp' in zm ? { rany: b.rany || {} } : {}) } : null;
        if (b) edit('badacze', u.id, { ...zm, ...('hp' in zm ? zPW(b, zm.hp) : {}) }); else zmienU(id, kk, zm);
        toast(`${nazwaU(u)}: ${op.join(', ')}.`, 'Cofnij', () => { b ? edit('badacze', u.id, przed) : zmienU(id, kk, { hp }); draw(); });
      },
      strach(e) {
        const [id, kk] = roz(e.target.dataset.v), w = walka(id), u = w.ucz.find(u => u.k === kk), v = ktoreg(w); if (!v) return toast('Wybierz, przez kogo ją traci.'); if (v === '-') W.pp = '';
        const n = wynikPP(D.sn, S.potwory.get(v)?.poczyt), dod = DODPP[W.pp]; if (n == null) return toast('Wpisz wynik rzutu na utratę Poczytalności.');
        W.san = W.pp = D.sn = D.sod = ''; przeraz(u.id, n, straszni(w).find(g => g.i === v) || null, dod);
      },
      strachS(e) {
        const k = e.target.dataset.v, pid = k.slice(k.indexOf('|') + 1), h = W.strzB, n = wynikPP(D.ss, S.potwory.get(pid)?.poczyt), dod = DODPP[W.pp]; if (n == null) return toast('Wpisz wynik rzutu na utratę Poczytalności.');
        const byl = num(S.badacze.get(h).san), { i, n: im } = gatunek(pid); W.pp = D.ss = ''; przeraz(h, n, { i, n: im }, dod); const x = byl - num(S.badacze.get(h).san);
        ((W.strzR ||= {})[k] ||= {})[h] = x ? `strata ${x}` : 'bez straty'; W.strzB = grajacy().find(b => !W.strzR[k][b.id])?.id || '';
      },
      strachK(e) {
        const id = e.target.dataset.b, t = (D.tn || '').trim(); if (!t) return toast('Wpisz, przez kogo traci Poczytalność.');
        const o = poNazwieT(t), n = wynikPP(D.tx, o?.poczyt), dod = DODPP[W.pp]; if (n == null) return toast('Wpisz wynik rzutu na utratę Poczytalności.');
        W.pp = D.tn = D.tx = ''; przeraz(id, n, o ? { i: o.id, n: o.n } : { i: '', n: t }, dod);
      },
      spoza(e) { const id = e.target.dataset.w, n = (D.sbn || '').trim(), hp = parseInt(D.sbp); if (!n || !(hp > 0)) return toast('Wpisz nazwę i Wytrzymałość.'); edit('walki', id, { ucz: [...walka(id).ucz, { k: uid(), r: '', id: '', n, ini: num(parseInt(D.sbz)), los: Math.random(), hp, hpM: hp }] }); D.sbn = D.sbp = D.sbz = ''; },
      kupF() {
        if (W.poj?.kosz) {
          const { kosz: _, ...p } = W.poj, x = { ...p, n: (D.kn || '').trim(), ile: (D.ki || '').trim(), c: (D.kc || '').trim() }, id = klient(), l = [...kosz()], blad = !x.n ? 'Wpisz nazwę.' : !(parseInt(x.ile) > 0) ? 'Wpisz liczbę sztuk.' : kwota(x.c) == null ? 'Wpisz cenę, np. 1,50 albo 0.' : ''; if (blad) return toast(blad);
          const i = l.findIndex(q => q.id && q.id === x.id && q.n === x.n && q.c === x.c); i < 0 ? l.push(x) : l[i] = { ...l[i], ile: String(Math.min(9999, (parseInt(l[i].ile) || 0) + parseInt(x.ile))) };
          ustawK(id, l); W.poj = null; return;
        }
        if (W.poj && sprzedaj(W.dla, [{ ...W.poj, n: D.kn, ile: D.ki, c: D.kc }])) W.poj = null;
      },
      koszyk() { const id = klient(), l = kosz(); if (sprzedaj(id, l, () => ustawK(id, l))) { ustawK(id, []); W.koniecK = false; scrollTo(0, 0); } },
      cena() { const n = (D.cn || '').trim(), c = kwota(D.cc); if (!n || c == null) return toast('Wpisz nazwę i cenę, np. 1,50.'); zapiszC(cennik().map(p => p.id === D.poz ? { ...p, n, c, k: (D.ck || '').trim() || 'Inne', o: (D.co || '').trim(), ...(p.b ? { b: POLA_B.map((_, i) => String(D['cb' + i] || '').replace(/\|/g, '/').trim() || '-').join(' | ') } : {}) } : p)); D.poz = ''; toast('Zapisane w cenniku.'); },
      nowaC() { const n = (D.nn || '').trim(), c = kwota(D.nc), q = (D.nk2 || '').trim() || 'Inne'; if (!n || c == null) return toast('Wpisz nazwę i cenę, np. 1,50.'); zapiszC([...cennik(), { id: uid(), n, c, k: q, o: '', ...(D.nu ? { u: 1 } : {}) }]); D.nn = D.nc = ''; W.dzial = q; toast('Dodane do cennika: ' + n); },
      nowaB() { const n = (D.nn || '').replace(/\|/g, '').trim(), c = (D.nc || '').trim() ? kwota(D.nc) : 0; if (!n || c == null) return toast('Wpisz nazwę i cenę, np. 1,50.'); const id = uid(), k = 'Moja broń'; zapiszC([...cennik(), { id, n, c, k, o: '', b: 'Walka wręcz (bijatyka) | 1K6+MO | - | 1 | - | -' }]); D.nn = D.nc = ''; W.dzial = k; akcje.poz(id); toast('Dodana broń. Uzupełnij statystyki.'); },
      spozaC() { const n = (D.on || '').trim(), c = kwota(D.oc); if (!n || c == null) return toast('Wpisz nazwę i cenę, np. 1,50.'); const x = { ...wierszK({ id: '', n, c }, c), c: naPole(c) }, id = klient(); otworzP(id ? { ...x, kosz: true } : x); if (D.oz) zapiszC([...cennik(), { id: uid(), n, c, k: 'Inne', o: '' }]); D.on = D.oc = ''; D.oz = false; },
    };

    document.addEventListener('input', e => {
      if (W.poj && /^k[ci]$/.test(e.target.id)) { D[e.target.id] = e.target.value; if (!W.poj.kosz) pokazP(W.dla, sumaP()); return; }
      if (e.target.dataset.ks) { const [i, f] = roz(e.target.dataset.ks), l = kosz().map((x, j) => j === +i ? { ...x, [f]: e.target.value } : x); ustawK(klient(), l); const q = document.getElementById('sumak'); if (q) q.textContent = zl(sumaK(l)); pokazP(klient(), sumaK(l)); return; }
      const d = e.target.dataset, v = e.target.value;
      if ('szukaj' in d) return po();
      if (e.target.id === 'szm') return filtrM();
      if (d.wpis) { const [r, id, f] = roz(d.wpis); return save(r, id, { ...(r === 'odkryte' ? odk(id) : S[r].get(id)), [f]: v }, 1); }
      if (d.pole) {
        const [r, id, f] = roz(d.pole), o = S[r].get(id); if (!o) return; const s = f.split('.');
        if (s.length === 1) return edit(r, id, { [f]: v }, 1);
        const l = structuredClone(o[s[0]] || []), cel = s.slice(1, -1).reduce((a, q) => a?.[q], l); if (cel) { cel[s.at(-1)] = v; edit(r, id, { [s[0]]: l }, 1); }
      } else if (d.ust) { const [id, kk] = roz(d.ust); if (walka(id)) zmienU(id, kk, { st: v }, 1); }
    });
    /* ZR i mnożnik cen przestawiają listę dopiero po wpisaniu całej liczby. */
    document.addEventListener('change', e => {
      if (e.target.id === 'sod') return draw();
      if (e.target.id === 'ptyp') { losujP(e.target.value); return draw(); }
      const d = e.target.dataset;
      if (d.zr) {
        const [id, kk] = roz(d.zr), t = e.target.value.trim(), w = walka(id);
        if (w && /^\d{1,3}$/.test(t)) poRzutach(w, w.ucz.map(u => u.k === kk ? { ...u, ini: +t } : u));
        setTimeout(draw, 0);
      }
      if ('godz' in d) ustaw('kalendarz', 'dzis', { d: dzisG(), g: +e.target.value });
      if ('gram' in d) { gram(e.target.value); setTimeout(draw, 0); }
      if (d.dz && /^\d{4}-\d\d-\d\d$/.test(e.target.value)) { edit('kalendarz', d.dz, { d: e.target.value }); akcje.dzien(e.target.value); setTimeout(draw, 0); toast('Wydarzenie przeniesione.'); }
      if (e.target.id === 'proc') setTimeout(draw, 0);
    });
    /* Po usunięciu badacza znikają też jego tajne informacje i zakupy. */
    const usunieto = ids => { ids.forEach(i => ['bohaterowie', 'zalegle', 'schowki', 'zgloszenia'].forEach(r => S[r].has(i) && save(r, i, null))); all('zakupy').filter(z => ids.includes(z.b)).forEach(z => save('zakupy', z.id, null)); };
    return { fotoB, zaleglosci, zalT, widok, pasek, przelacznik, zegar, wGrze, skad, po, akcje, formularze, tajne, znajomi, doba, bronK, opisB, wSesji, usunieto };
  },
};
