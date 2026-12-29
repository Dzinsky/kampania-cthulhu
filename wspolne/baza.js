/* Połączenie obu aplikacji ze wspólną bazą. Bez adresu bazy (ustawienia.js) i wewnątrz Claude nic nie robi. */
if (window.BAZA?.url && window.supabase && !window.claude?.use) {
  const rola = document.currentScript.dataset.rola, P = 'kampania-' + rola;
  /* Osobna sesja dla każdej aplikacji, żeby Strażnik mógł obejrzeć aplikację gracza w tej samej przeglądarce. */
  const sb = supabase.createClient(BAZA.url, BAZA.klucz, { auth: { storageKey: P + '-sesja', detectSessionInUrl: false } });
  const rpc = async (n, a) => { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; };
  const pamiec = { get: k => { try { return localStorage.getItem(P + k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(P + k, v); } catch {} } };
  /* Zmiany na żywo, a gdy połączenie na żywo nie działa, odpytywanie co kilkanaście sekund. */
  const nasluch = (kampania, tabele, fn) => {
    let zywe = false, t, ost = 0;
    const wolaj = () => { clearTimeout(t); t = setTimeout(() => { ost = Date.now(); fn(); }, 250); };
    const k = sb.channel('kampania-' + kampania);
    for (const table of tabele) k.on('postgres_changes', { event: '*', schema: 'public', table, filter: 'kampania=eq.' + kampania }, wolaj);
    k.subscribe(s => { const byl = zywe; zywe = s === 'SUBSCRIBED'; if (zywe && !byl) wolaj(); });
    setInterval(() => { if (!document.hidden && Date.now() - ost > (zywe ? 120000 : BAZA.co || 15000)) wolaj(); }, BAZA.co || 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wolaj(); });
    addEventListener('online', wolaj);
  };
  const adres = new URL('../', location.href.split('#')[0]).href;

  if (rola === 'gracz') {
    /* Link od Strażnika niesie kod kampanii, link do karty jej klucz. Oba znikają z paska adresu. */
    const m = /^#(kampania|karta)=([A-Za-z0-9]+)$/.exec(location.hash);
    if (m) { pamiec.set('-' + m[1], m[2]); history.replaceState(null, '', location.pathname + location.search); }
    let id = pamiec.get('-id'), wejscie = null;
    const sesja = async () => {
      const { data } = await sb.auth.getSession();
      if (!data.session) { const { error } = await sb.auth.signInAnonymously(); if (error) throw error; }
    };
    const ustaw = k => { id = k; pamiec.set('-id', k); };
    window.WSPOLNA = {
      mozna: () => !!(id || pamiec.get('-kampania') || pamiec.get('-karta')),
      /* Zwraca id karty otwartej linkiem albo ''. Kod kampanii mógł się zmienić, dlatego jest sprawdzany raz po każdym wejściu. */
      wejdz: () => wejscie ||= (async () => {
        await sesja(); let karta = '';
        const klucz = pamiec.get('-karta'), kod = pamiec.get('-kampania');
        if (klucz) { const r = await rpc('przejmij', { p_klucz: klucz }); pamiec.set('-karta', ''); if (r) { ustaw(r.kampania); karta = r.id; } else if (!kod) throw Error('zły link'); }
        else if (kod) { const r = await rpc('dolacz', { p_kod: kod }); if (r) ustaw(r); else if (!id) throw Error('zły link'); }
        return karta;
      })().catch(e => { wejscie = null; throw e; }),
      stan: () => rpc('stan', { p_kampania: id }),
      dodaj: (b, karta, kasa) => rpc('dodaj_badacza', { p_kampania: id, p_id: b, p_karta: karta, p_kasa: kasa }),
      zmien: (b, zm) => rpc('zmien_karte', { p_kampania: id, p_id: b, p_zmiany: zm }),
      kasa: (b, w) => rpc('dopisz_kase', { p_kampania: id, p_id: b, p_wpisy: w }),
      usun: w => rpc('usun_wpis', { p_kampania: id, p_rodzaj: 'kasa', p_id: w }),
      klucz: b => rpc('klucz_karty', { p_kampania: id, p_id: b }),
      przejmij: k => rpc('przejmij', { p_klucz: k }),
      link: k => adres + 'gracz/#karta=' + k,
      nasluch: fn => nasluch(id, ['badacze', 'kasa'], fn),
    };
  } else {
    const R = ['badacze', 'kasa', 'postepy', 'sesje'], NOT = { badacze: ['badacz', 'notes'], sesje: ['sesja', 'note'] };
    let k = null, dane = null, kolej = Promise.resolve();
    const subs = [];
    /* Odczyty i zapisy idą po kolei, więc odczyt nigdy nie cofnie wcześniejszego zapisu. */
    const wKolejce = fn => { const p = kolej.then(fn); kolej = p.catch(() => {}); return p; };
    const wyslij = () => subs.forEach(s => s.next({ metadata: { fromCache: false }, docs: Object.entries(dane[s.r]).map(([id, d]) => ({ id, data: () => d })) }));
    const odswiez = () => wKolejce(async () => {
      const s = await rpc('stan', { p_kampania: k.id });
      for (const r in NOT) for (const i in s[r]) s[r][i][NOT[r][1]] = s.notatki[NOT[r][0] + '/' + i] || '';
      dane = s; wyslij();
    }).catch(e => subs.forEach(s => s.error?.(e)));
    const db = {
      doc: p => { const [r, id] = p.split('/'); return {
        set: d => wKolejce(async () => {
          const o = dane[r][id];
          /* Z karty wysyłamy tylko to, co się zmieniło: resztę mógł w tym czasie zmienić gracz. */
          const w = r === 'badacze' && o ? Object.fromEntries(Object.entries(d).filter(([x, v]) => JSON.stringify(v) !== JSON.stringify(o[x]))) : d;
          if (Object.keys(w).length) await rpc('zapisz_wpis', { p_kampania: k.id, p_rodzaj: r, p_id: id, d: w });
          dane[r][id] = d;
        }),
        delete: () => wKolejce(async () => { await rpc('usun_wpis', { p_kampania: k.id, p_rodzaj: r, p_id: id }); delete dane[r][id]; }),
      }; },
      collection: r => ({ onSnapshot(next, error) { subs.push({ r, next, error }); if (subs.length === R.length) odswiez(); } }),
    };
    const konto = async () => { const { data } = await sb.auth.getSession(); return data.session ? rpc('moja_kampania') : null; };
    const loguj = () => new Promise(ok => {
      const o = document.createElement('div'); o.id = 'log';
      o.style.cssText = 'position:fixed;inset:0;z-index:9;background:var(--bg);padding:24px 16px;overflow:auto';
      o.innerHTML = '<form class="new" style="margin:40px auto"><h1>Notes Strażnika</h1><label>E-mail<input type="email" name="e" autocomplete="username" required></label><label>Hasło<input type="password" name="h" autocomplete="current-password" required></label><button class="main">Zaloguj</button><p role="alert" class="neg"></p></form>';
      const f = o.firstChild, blad = t => { f.querySelector('p').textContent = t; f.querySelector('button').disabled = false; };
      f.addEventListener('submit', async e => {
        e.preventDefault(); e.stopPropagation(); f.querySelector('button').disabled = true;
        try {
          const { error } = await sb.auth.signInWithPassword({ email: f.elements.e.value.trim(), password: f.elements.h.value });
          if (error) return blad(error.status === 400 ? 'E-mail albo hasło się nie zgadza.' : 'Nie udało się połączyć. Spróbuj jeszcze raz.');
          const x = await konto(); if (!x) { await sb.auth.signOut(); return blad('To konto nie prowadzi kampanii.'); }
          o.remove(); ok(x);
        } catch { blad('Nie udało się połączyć. Spróbuj jeszcze raz.'); }
      });
      document.body.append(o); f.elements.e.focus();
    });
    window.claude = { ...window.claude, use: async n => {
      if (n !== 'db') return null;
      for (;;) { try { k = await konto() || await loguj(); break; } catch { document.getElementById('note').textContent = 'Nie mogę połączyć się z bazą. Próbuję dalej.'; await new Promise(r => setTimeout(r, 4000)); } }
      document.getElementById('note').textContent = '';
      setTimeout(() => nasluch(k.id, [...R, 'notatki'], odswiez), 0);
      return db;
    } };
    window.WSPOLNA = {
      linkGraczy: () => adres + 'gracz/#kampania=' + k.kod,
      linkKarty: async id => adres + 'gracz/#karta=' + await rpc('klucz_karty', { p_kampania: k.id, p_id: id }),
      wyloguj: async () => { await sb.auth.signOut(); location.reload(); },
    };
  }
}
