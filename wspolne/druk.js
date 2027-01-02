/* Karta postaci do druku: wpisuje dane badacza na arkusz „1920” i oddaje dwie strony A4 (trzecią tylko, gdy coś się nie mieści).
   Pustego arkusza nie ma w repozytorium, bo to skan z podręcznika: leży we wspólnej bazie i dostają go tylko zalogowani.
   Wytrzymałość, Poczytalność, Szczęście i Punkty Magii zostają puste celowo, zaznacza się je ołówkiem.
   Współrzędne są w punktach strony 1075 × 1521. */
window.DRUK = (() => {
  const SZ = 1075, WY = 1521, S = 2, num = v => +v || 0, str = v => String(v ?? '').trim(), E = s => str(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const KOL = [[120, 247], [345, 472], [570, 696], [795, 921]], rz = r => 609 + r * 35.36, POL = 31;
  const STALE = [
    ['Antropologia', 'Archeologia', 'Broń palna (karabin/strzelba)', , 'Broń palna (krótka)', 'Charakteryzacja', 'Elektryka', 'Gadanina', 'Historia', 'Jeździectwo', , , , 'Język ojczysty', 'Korzystanie z bibliotek'],
    ['Księgowość', 'Majętność', 'Mechanika', 'Medycyna', 'Mity Cthulhu', 'Nasłuchiwanie', , , , 'Nawigacja', 'Obsługa ciężkiego sprzętu', 'Okultyzm', 'Perswazja', 'Pierwsza pomoc', 'Pilotowanie'],
    ['Pływanie', 'Prawo', 'Prowadzenie samochodu', 'Psychoanaliza', 'Psychologia', 'Rzucanie', 'Skakanie', 'Spostrzegawczość', , , , 'Sztuka przetrwania', 'Ślusarstwo', 'Tropienie', 'Ukrywanie'],
    ['Unik', 'Urok osobisty', 'Walka wręcz (bijatyka)', , , 'Wiedza o naturze', 'Wspinaczka', 'Wycena', 'Zastraszanie', 'Zręczne palce'],
  ];
  /* wolne miejsca: [początek nazwy, kolumna, wiersze]; ostatnie przyjmuje wszystko, co zostało */
  const WOLNE = [['Broń palna', 0, [3]], ['Język obcy', 0, [10, 11, 12]], ['Nauka', 1, [6, 7, 8]], ['Sztuka/Rzemiosło', 2, [8, 9, 10]], ['Walka wręcz', 3, [3, 4]], ['', 3, [10, 11, 12, 13, 14]]];
  const BAZA = { 'Broń palna (karabin maszynowy)': 10, 'Broń palna (łuk)': 15, 'Broń palna (pistolet maszynowy)': 15, 'Broń palna (karabin/strzelba)': 25, 'Broń palna (krótka)': 20, 'Rzucanie': 20, 'Walka wręcz (bicz)': 5, 'Walka wręcz (bijatyka)': 25, 'Walka wręcz (broń obuchowa)': 10, 'Walka wręcz (garota)': 15, 'Walka wręcz (miecz)': 20, 'Walka wręcz (topór/siekiera)': 15, 'Walka wręcz (włócznia)': 20 };
  const maly = t => str(t).toLowerCase(), duza = t => t && t[0].toUpperCase() + t.slice(1), jest = q => q && !/^[-–—]$/.test(q) ? q : '-';
  const sztuki = t => { const m = /^(\d{1,4})\s*[×x]\s+(.+)$/i.exec(t); return m && +m[1] ? [+m[1], m[2]] : [1, t]; };

  function miejsca(items, pomin) {
    const w = [{ n: '', l: [] }]; let m = w[0];
    for (const t of window.DANE.popraw(items).split('\n').map(str).filter(Boolean)) {
      const h = /^\[(.+)\]$/.exec(t)?.[1].trim();
      if (!h) { m.l.push(t); continue; }
      m = /^(przy sobie|plecak|schowek)$/i.test(h) ? w[0] : w.find(y => maly(y.n) === maly(h));
      if (!m) w.push(m = { n: h, l: [] });
    }
    return w.filter(x => !pomin.includes(maly(x.n)));
  }

  function rysuj(k, o, tla, foto) {
    const strony = [], reszta = [];
    const nowa = tlo => { const c = document.createElement('canvas'); c.width = SZ * S; c.height = WY * S; const x = c.getContext('2d'); x.scale(S, S); x.fillStyle = '#fff'; x.fillRect(0, 0, SZ, WY); if (tlo) x.drawImage(tlo, 0, 0, SZ, WY); x.fillStyle = '#14110e'; strony.push(c); return x; };
    let x = nowa(tla[0]);
    const kroj = (r, g = 600) => { x.font = `${g} ${r}px Barlow, "Segoe UI", Roboto, sans-serif`; };
    /* jeden wiersz, zmniejszany do szerokości pola */
    const pisz = (t, lx, y, sz, r = 16, wyr = 'left', g) => { t = str(t); if (!t) return; do kroj(r, g); while (x.measureText(t).width > sz && (r -= .5) > 7); while (x.measureText(t).width > sz && t.length > 2) t = t.replace(/…$/, '').slice(0, -1) + '…'; x.textAlign = wyr; x.fillText(t, wyr === 'center' ? lx + sz / 2 : lx, y); };
    /* za długie nazwy w dwóch drobnych wierszach zamiast jednego nieczytelnego */
    const dwa = (t, lx, y, sz, r = 16) => { t = str(t); kroj(11); const i = x.measureText(t).width > sz ? t.lastIndexOf(' ', Math.ceil(t.length * .6)) : -1; if (i < 1) return pisz(t, lx, y, sz, r); pisz(t.slice(0, i), lx, y - 11, sz, 11); pisz(t.slice(i + 1), lx, y, sz, 11); };
    /* okienko: cała wartość, połowa i jedna piąta */
    const okno = (v, lx, sz, lx2, sz2, y, r) => { v = num(v); pisz(v, lx, y + r * .36, sz, r, 'center', 700); pisz(Math.floor(v / 2), lx2, y - r * .17, sz2, r * .62, 'center'); pisz(Math.floor(v / 5), lx2, y + r * .7, sz2, r * .62, 'center'); };
    const lam = (t, sz) => { const w = []; for (const a of str(t).split(/\n+/)) { let l = ''; for (let s of a.split(/\s+/).filter(Boolean)) { while (x.measureText(s).width > sz) { let i = s.length - 1; while (i > 1 && x.measureText(s.slice(0, i)).width > sz) i--; if (l) { w.push(l); l = ''; } w.push(s.slice(0, i)); s = s.slice(i); } const q = l ? l + ' ' + s : s; if (l && x.measureText(q).width > sz) { w.push(l); l = s; } else l = q; } if (l) w.push(l); } return w; };

    /* ---- strona 1 ---- */
    const ps = str(k.story?.przydomek), ch = k.ch || {};
    dwa(str(k.name) + (ps ? ` „${ps}”` : ''), 187, 136, 120); pisz(k.player, 143, 165, 164); dwa(k.occ, 152, 194, 155);
    pisz(num(k.age) || '', 137, 223, 66); pisz(k.sex, 242, 223, 65, 14); dwa(k.bplace, 194, 279, 113);
    [['S', 'ZR', 'MOC'], ['KON', 'WYG', 'WYK'], ['BC', 'INT']].forEach((l, r) => l.forEach((c, i) => { const a = [393, 547, 710][i]; okno(ch[c], a, 45, a + 46, 38, 152 + 56 * r, 25); }));
    pisz(num(k.mov) || '', 711, 273, 49, 25, 'center', 700);
    if (foto) { const sk = Math.max(172 / foto.naturalWidth, 210 / foto.naturalHeight), w = 172 / sk, h = 210 / sk; x.drawImage(foto, (foto.naturalWidth - w) / 2, (foto.naturalHeight - h) / 2, w, h, 814.5, 84.5, 172, 210); }

    const um = (Array.isArray(k.skills) ? k.skills : []).filter(s => s && str(s.n)), uzyte = new Set();
    const wpisz = (s, c, r) => { uzyte.add(s); okno(s.v, KOL[c][1], POL, KOL[c][1] + POL, 26, rz(r), 17); if (s.t) { x.lineWidth = 2.6; x.strokeStyle = '#14110e'; x.beginPath(); x.moveTo(KOL[c][0] - 26, rz(r) - 1); x.lineTo(KOL[c][0] - 20, rz(r) + 5); x.lineTo(KOL[c][0] - 11, rz(r) - 9); x.stroke(); } };
    STALE.forEach((l, c) => l.forEach((n, r) => { const s = um.find(s => maly(s.n) === maly(n)); if (s) wpisz(s, c, r); }));
    for (const [n, c, wr] of WOLNE) {
      const l = um.filter(s => !uzyte.has(s) && maly(s.n).startsWith(maly(n))).sort((a, z) => num(z.v) - num(a.v));
      wr.forEach((r, i) => { const s = l[i]; if (!s) return; wpisz(s, c, r); const sp = /\((.+)\)\s*$/.exec(s.n)?.[1]; dwa(n && sp ? duza(sp) : s.n, KOL[c][0] + 1, rz(r) + 9, 113, 14); });
    }
    const brak = um.filter(s => !uzyte.has(s)); if (brak.length) reszta.push(['Umiejętności', brak.map(s => `${s.n} ${num(s.v)} (${Math.floor(num(s.v) / 2)}/${Math.floor(num(s.v) / 5)})${s.t ? ', do rozwoju' : ''}`).join('\n')]);

    const wart = n => { const s = um.find(s => maly(s.n) === maly(n)); return s ? num(s.v) : n === 'Unik' ? Math.floor(num(ch.ZR) / 2) : BAZA[n] ?? 0; };
    const trzy = (v, y) => [[234, 45, v], [291, 61, Math.floor(v / 2)], [363, 48, Math.floor(v / 5)]].forEach(([a, b, c]) => pisz(c, a, y, b, 16, 'center'));
    const pl = miejsca(k.items, o.pomin || []), BR = Object.fromEntries(Object.entries(window.DANE.bron).map(([n, s]) => [maly(n), s]));
    const bron = pl.flatMap(m => m.l).flatMap(t => { const p = sztuki(t)[1].split(' | ').map(str), s = p.length > 2 ? p.slice(1) : BR[maly(p[0])]?.split(' | '); if (!s) return [];
      /* obrażenia zależne od pocisku, „1K2 (kamyk)/1K3 (kamień)”, idą w osobnych wierszach */
      const wr = [...str(s[1]).matchAll(/([^/(]+)\(([^)]+)\)(?:\/|$)/g)]; return wr.length > 1 ? wr.map(m => [`${duza(p[0])}: ${m[2]}`, s[0], m[1].trim(), ...s.slice(2)]) : [[duza(p[0]), ...s]]; });
    trzy(wart('Walka wręcz (bijatyka)'), 1200);
    const ileB = bron.length > 8 ? 7 : 8;
    bron.slice(0, ileB).forEach(([n, u, ob, z, a, mg, zw], i) => { const y = 1226 + i * 26.1; dwa(n, 105, y, 117, 15); trzy(wart(u), y); pisz(ob, 424, y, 82, 15, 'center'); pisz(/^S\/5/.test(z || '') ? Math.floor(num(ch.S) / 5) + ' m' : jest(z), 521, y, 59, 15, 'center'); pisz(jest(a), 593, y, 52, 15, 'center'); pisz(jest(mg), 659, y, 66, 15, 'center'); pisz(jest(zw), 739, y, 53, 15, 'center'); });
    if (bron.length > ileB) { pisz('dalej na stronie 3', 105, 1226 + ileB * 26.1, 117, 13); reszta.push(['Broń', bron.slice(ileB).map(([n, u, ob, z, a, mg, zw]) => `${n}: ${wart(u)}%, obrażenia ${ob}, zasięg ${jest(z)}, ataki ${jest(a)}, amunicja ${jest(mg)}, zawodność ${jest(zw)}`).join('\n')]); }
    pisz(k.db || '0', 828, 1232, 146, 25, 'center', 700); pisz(num(k.bld), 828, 1316, 146, 25, 'center', 700); okno(wart('Unik'), 828, 108, 938, 36, 1392, 25);

    /* ---- strona 2 ---- */
    x = nowa(tla[1]); const st = k.story || {}, LIN = 26.2;
    /* cztery linie: duże pismo po wierszu na linię albo drobne po dwa; dłuższy tekst w całości na stronie 3 */
    const pole = (nag, t, lx, px, y, prawa, ile = 4) => {
      t = str(t); if (!t) return;
      for (const [r, g] of [[16, 1], [14, 1], [12, 2]]) {
        kroj(r); const w = [], sl = t.split(/\n+/).join(' ').split(/\s+/); let l = '';
        const sz = () => prawa - (w.length < g ? px : lx);
        for (const s of sl) { const q = l ? l + ' ' + s : s; if (l && x.measureText(q).width > sz()) { w.push(l); l = s; } else l = q; } w.push(l);
        const mie = ile * g - (g - 1), za = w.length > mie; if (za && g === 1) continue;
        if (za) { const ost = 'dalej na stronie 3'; w.length = mie; while (x.measureText(w[mie - 1] + '… ' + ost).width > prawa - lx) w[mie - 1] = w[mie - 1].replace(/\s*\S+$/, ''); w[mie - 1] += '… ' + ost; reszta.push([nag, t]); }
        w.forEach((v, i) => pisz(v, i < g ? px : lx, y - 3 + i * LIN / g, prawa - (i < g ? px : lx), r)); return;
      }
    };
    const rzecz = st.rzecz === window.DANE.niespodzianka ? '' : st.rzecz, fm = [['Fobia', st.fobia], ['Mania', st.mania]].filter(q => str(q[1])).map(q => `${q[0]}: ${str(q[1])}`).join('; ');
    pole('Opis postaci', [st.wyglad, st.ulica].map(str).filter(Boolean).join('\n'), 104, 210, 164, 527); pole('Ideologia i przekonania', st.wiara, 104, 283, 269, 527); pole('Ważne osoby', st.ktos, 104, 214, 373, 527);
    pole('Znaczące miejsca', st.miejsce, 104, 240, 478, 527); pole('Rzeczy osobiste', rzecz, 104, 234, 583, 527, 5); pole('Fobie i manie', fm, 549, 658, 373, 972);

    const ekw = pl.flatMap((m, i) => [...(i ? [`W schowku „${m.n}”:`] : []), ...m.l.filter(t => o.kasa || !i || !/^Pieniądze:/i.test(t)).map(t => { const [n, z] = sztuki(t), q = z.split(' | ')[0].trim(); return (i ? '   ' : '') + (n > 1 ? `${n} × ${q}` : duza(q)); })]);
    const mie = ekw.length > 26 ? 25 : 26; ekw.slice(0, mie).forEach((t, i) => pisz2(t, i)); function pisz2(t, i) { const a = i < 13 ? [105, 234] : [352, 237], w = /^ /.test(t) ? 12 : 0; pisz(t, a[0] + w, 797 + (i % 13) * 26.1, a[1] - w, 15); }
    if (ekw.length > 26) { pisz2('dalej na stronie 3', 25); reszta.push(['Ekwipunek', ekw.slice(25).map(str).join('\n')]); }
    pisz(o.kasa, 708, 823, 264);
    const RAM = [[484, 1212], [655, 1198], [825, 1212], [484, 1296], [825, 1296], [484, 1380], [655, 1395], [825, 1380]];
    (o.znajomi || []).slice(0, 8).forEach((z, i) => { const [a, b] = RAM[i]; pisz(z.n, a + 42, b + 3, 112, 13); pisz(z.gr, a + 42, b + 21, 112, 13); });

    /* ---- strona 3 i dalsze: tylko to, co się nie zmieściło, zawsze w całości ---- */
    if (reszta.length) {
      let y = WY; const start = () => { x = nowa(); pisz(`${str(k.name) || 'Badacz'}, ciąg dalszy`, 90, 110, 890, 24, 'left', 700); y = 150; };
      for (const [n, t] of reszta) { if (y > 1360) start(); y += 18; pisz(n, 90, y, 890, 19, 'left', 700); y += 25; kroj(16, 500); for (const l of lam(t, 890)) { if (y > 1430) start(); pisz(l, 90, y, 900, 16, 'left', 500); y += 22; kroj(16, 500); } y += 10; }
    }
    return strony;
  }

  /* Najprostszy PDF: jedna strona A4 to jeden obraz JPEG. */
  function pdf(urls) {
    const cz = [], poz = []; let dl = 0; const en = new TextEncoder(), daj = b => { b = typeof b === 'string' ? en.encode(b) : b; cz.push(b); dl += b.length; }, ob = (n, t) => { poz[n] = dl; daj(`${n} 0 obj\n${t}`); };
    const n = urls.length; daj('%PDF-1.4\n'); ob(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); ob(2, `<</Type/Pages/Count ${n}/Kids[${urls.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
    urls.forEach((u, i) => {
      const b = Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt()), a = 3 + i * 3, t = 'q 595.28 0 0 841.89 0 0 cm /O Do Q';
      ob(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</O ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>\nendobj\n`);
      ob(a + 1, `<</Length ${t.length}>>stream\n${t}\nendstream\nendobj\n`);
      ob(a + 2, `<</Type/XObject/Subtype/Image/Width ${SZ * S}/Height ${WY * S}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`); daj(b); daj('\nendstream\nendobj\n');
    });
    const x = dl; daj(`xref\n0 ${poz.length}\n0000000000 65535 f \n${poz.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${poz.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(cz, { type: 'application/pdf' });
  }

  const obraz = u => new Promise((ok, zle) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => zle(Error('obraz')); i.src = u; });
  let tla = null, trwa = false;
  const css = `#druk{position:fixed;inset:0;z-index:30;background:var(--bg,#c39868);overflow:auto;padding:0 12px 24px}#druk>div{position:sticky;top:0;background:inherit;display:flex;flex-wrap:wrap;gap:8px;padding:12px 0;max-width:900px;margin:auto}#druk>div *{flex:1}#druk img{display:block;width:100%;max-width:900px;margin:0 auto 14px;background:#fff}#druk a{min-height:44px;display:grid;place-items:center;border:2px solid var(--ink,#000);border-radius:5px;color:inherit;font-weight:600;text-decoration:none;padding:4px 10px}
@media print{@page{size:A4;margin:0}html,body{margin:0!important;padding:0!important;background:#fff!important}body.druk>*:not(#druk){display:none!important}body.druk #druk{position:static;padding:0;overflow:visible;background:none}body.druk #druk>div{display:none}body.druk #druk img{width:210mm;max-width:none;height:296.5mm;margin:0;break-after:page;break-inside:avoid}body.druk #druk img:last-child{break-after:auto}}`;

  /* o: { foto: adres obrazu, kasa: tekst, pomin: [schowki, których gracz nie widzi], znajomi: [{ n, gr }] } */
  async function otworz(k, o, toast) {
    if (trwa) return; trwa = true;
    try {
      toast('Przygotowuję kartę do druku…');
      if (!tla) { const d = await window.WSPOLNA.arkusz(); if (!Array.isArray(d) || d.length !== 2) throw Error('arkusz'); tla = await Promise.all(d.map(obraz)); }
      const [foto] = await Promise.all([o.foto ? obraz(o.foto).catch(() => null) : null, ...[500, 600, 700].map(g => document.fonts.load(`${g} 16px Barlow`, 'aąż').catch(() => {}))]);
      const urls = rysuj(k, o, tla, foto).map(c => { const u = c.toDataURL('image/jpeg', .86); c.width = c.height = 0; return u; }), plik = URL.createObjectURL(pdf(urls));
      if (!document.getElementById('druk-css')) { const s = document.createElement('style'); s.id = 'druk-css'; s.textContent = css; document.head.append(s); }
      const d = document.createElement('div'); d.id = 'druk'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Karta do druku');
      d.innerHTML = `<div><button type="button" class="main">Drukuj</button><a href="${plik}" download="Karta - ${E(str(k.name).replace(/[\\/:*?"<>|]/g, '') || 'badacz')}.pdf">Zapisz PDF</a><button type="button">Zamknij</button></div>${urls.map((u, i) => `<img src="${u}" alt="Strona ${i + 1}">`).join('')}`;
      const zam = () => { d.remove(); document.body.classList.remove('druk'); removeEventListener('keydown', kl); removeEventListener('hashchange', zam); setTimeout(() => URL.revokeObjectURL(plik), 60000); }, kl = e => { if (e.key === 'Escape') zam(); };
      const [dr, , za] = d.firstChild.children; dr.onclick = () => window.print(); za.onclick = zam; addEventListener('keydown', kl); addEventListener('hashchange', zam);
      d.addEventListener('click', e => e.stopPropagation()); document.body.append(d); document.body.classList.add('druk'); dr.focus(); document.getElementById('toast')?.setAttribute('hidden', '');
    } catch (e) { toast('Nie udało się przygotować karty do druku. Sprawdź połączenie i spróbuj jeszcze raz.'); } finally { trwa = false; }
  }
  return { otworz };
})();
