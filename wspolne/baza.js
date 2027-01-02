/* Połączenie obu aplikacji ze wspólną bazą. Bez adresu bazy (ustawienia.js) i wewnątrz Claude nic nie robi. */
if (window.BAZA?.url && window.supabase && !window.claude?.use) {
  const rola = document.currentScript.dataset.rola, P = 'kampania-' + rola;
  /* Osobny zapis logowania, żeby Strażnik mógł obejrzeć aplikację gracza w tej samej przeglądarce. */
  const sb = supabase.createClient(BAZA.url, BAZA.klucz, { auth: { storageKey: P + '-sesja', detectSessionInUrl: false } });
  const rpc = async (n, a) => { const { data, error } = await sb.rpc(n, a); if (error) throw error; return data; };
  const pamiec = { get: k => { try { return localStorage.getItem(P + k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(P + k, v); } catch {} } };
  /* Zmiany na żywo, a gdy połączenie na żywo nie działa, odpytywanie co kilkanaście sekund. */
  const nasluch = (kampania, tabele, fn) => {
    let zywe = false, t, ost = 0;
    const wolaj = () => { clearTimeout(t); t = setTimeout(() => { ost = Date.now(); fn(); }, 250); };
    const k = sb.channel('kampania-' + kampania);
    for (const table of tabele) k.on('postgres_changes', { event: '*', schema: 'kampania', table, filter: 'kampania=eq.' + kampania }, wolaj);
    k.subscribe(s => { const byl = zywe; zywe = s === 'SUBSCRIBED'; if (zywe && !byl) wolaj(); });
    setInterval(() => { if (!document.hidden && Date.now() - ost > (zywe ? 30000 : BAZA.co || 15000)) wolaj(); }, BAZA.co || 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wolaj(); });
    addEventListener('online', wolaj);
  };
  const adres = new URL('../', location.href.split('#')[0]).href;

  if (rola === 'gracz') {
    /* Wspólny link od Strażnika niesie kod kampanii, który znika z paska adresu. Gracz wchodzi loginem i PIN-em,
       a telefon pamięta potem tylko losowy żeton. PIN nie jest nigdzie zapisywany. */
    const m = /^#kampania=([A-Za-z0-9]+)$/.exec(location.hash);
    const kodZ = t => /[#?&](?:kampania|k)=([A-Za-z0-9]+)/.exec(t)?.[1] || '';
    if (m) { pamiec.set('-kod', m[1]); history.replaceState(null, '', location.pathname); }
    else if (kodZ(location.search)) pamiec.set('-kod', kodZ(location.search));
    /* iPhone: ikona na ekranie zapamiętuje adres, więc kod musi w nim zostać. */
    if (window.NA_IOS && pamiec.get('-kod')) history.replaceState(null, '', location.pathname + '?k=' + pamiec.get('-kod') + location.hash);
    const z = () => pamiec.get('-zeton');
    let nowy = '';
    const wejdz = async (co, login, pin) => {
      /* Ten sam żeton przy powtórce, żeby zerwane połączenie nie zajęło loginu na zawsze. */
      nowy ||= Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join('');
      const r = await rpc('kampania_' + co, { p_kod: pamiec.get('-kod'), p_login: login, p_pin: pin, p_zeton: nowy });
      if (r.login) { pamiec.set('-zeton', nowy); pamiec.set('-login', r.login); nowy = ''; }
      return r;
    };
    if (window.FOTO) FOTO.skad = (r, i) => rpc('kampania_obraz', { p_zeton: z(), p_rodzaj: r, p_id: i });
    window.WSPOLNA = {
      kod: () => !!pamiec.get('-kod'), zLinku: t => { const k = kodZ(t); if (k) pamiec.set('-kod', k); return !!k; }, zalogowany: () => !!z(), login: () => pamiec.get('-login'),
      zaloz: (l, p) => wejdz('zaloz', l, p), wejdz: (l, p) => wejdz('wejdz', l, p),
      zapomnij: () => pamiec.set('-zeton', ''),
      wyjdz: async () => { const t = z(); pamiec.set('-zeton', ''); pamiec.set('-login', ''); await rpc('kampania_wyjdz', { p_zeton: t }); },
      szkic: w => rpc('kampania_szkic', { p_zeton: z(), p_wersja: w }),
      zapiszSzkic: (d, w, kopia) => rpc('kampania_szkic_zapisz', { p_zeton: z(), p_dane: d, p_wersja: w, p_kopia: !!kopia }),
      kreator: id => rpc('kampania_kreator', { p_zeton: z(), p_id: id }),
      zatwierdz: (id, szkic, w, zm, kasa) => rpc('kampania_zatwierdz', { p_zeton: z(), p_id: id, p_szkic: szkic, p_wersja: w, p_zmiany: zm, p_kasa: kasa }),
      arkusz: () => rpc('kampania_arkusz', { p_zeton: z() }),
      obraz: (id, d) => rpc('kampania_obraz_zapisz', { p_zeton: z(), p_id: id, p_dane: d }),
      notatka: (id, o, t) => rpc('kampania_notatka', { p_zeton: z(), p_id: id, p_o: o, p_t: t }),
      karty: znak => rpc('kampania_karty', { p_zeton: z(), p_znak: znak }),
      dodaj: (id, karta, kasa) => rpc('kampania_dodaj', { p_zeton: z(), p_id: id, p_karta: karta, p_kasa: kasa }),
      zmien: (id, zm) => rpc('kampania_zmien', { p_zeton: z(), p_id: id, p_zmiany: zm }),
      rzeczy: (id, items, byly) => rpc('kampania_rzeczy', { p_zeton: z(), p_id: id, p_items: items, p_byly: byly }),
      nadrob: (id, co, dane) => rpc('kampania_nadrob', { p_zeton: z(), p_id: id, p_co: co, p_dane: dane }),
      wez: (id, czyj, rzecz, ile) => rpc('kampania_wez', { p_zeton: z(), p_id: id, p_czyj: czyj, p_rzecz: rzecz, p_ile: ile }),
      daj: (id, komu, rzecz, ile) => rpc('kampania_daj', { p_zeton: z(), p_id: id, p_komu: komu, p_rzecz: rzecz, p_ile: ile }),
      zaznacz: (id, um, t) => rpc('kampania_zaznacz', { p_zeton: z(), p_id: id, p_um: um, p_t: t }),
      kasa: (id, w) => rpc('kampania_kasa', { p_zeton: z(), p_id: id, p_wpisy: w }),
      usun: (id, w) => rpc('kampania_kasa_usun', { p_zeton: z(), p_id: id, p_wpis: w }),
      nasluch: fn => {
        setInterval(() => { if (!document.hidden) fn(); }, BAZA.co || 6000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
        addEventListener('online', fn);
      },
    };
  } else {
    /* Z to zbiory Strażnika z jednej tabeli `zbiory`, czytane i zapisywane całymi wpisami. */
    const Z = window.MODULY?.zbiory || [], R = ['badacze', 'kasa', 'postepy', 'sesje', ...Z], NOT = { badacze: ['badacz', 'notes'], sesje: ['sesja', 'note'] };
    let k = null, dane = null, kolej = Promise.resolve();
    const subs = [];
    /* Odczyty i zapisy idą po kolei, więc odczyt nigdy nie cofnie wcześniejszego zapisu. */
    const wKolejce = fn => { const p = kolej.then(fn); kolej = p.catch(() => {}); return p; };
    const wyslij = () => subs.forEach(s => s.next({ metadata: { fromCache: false }, docs: Object.entries(dane[s.r]).map(([id, d]) => ({ id, data: () => d })) }));
    const odswiez = () => wKolejce(async () => {
      /* podgląd zaczętych postaci jest dodatkiem: jego błąd nie zatrzymuje reszty */
      const [s, z, szk, obr] = await Promise.all([rpc('kampania_stan', { p_kampania: k.id }), rpc('kampania_zbiory', { p_kampania: k.id }), rpc('kampania_szkice', { p_kampania: k.id }).catch(() => null), rpc('kampania_obrazy_s', { p_kampania: k.id }).catch(() => null)]);
      s.obrazy = obr || dane?.obrazy || {};
      s.szkice = szk || dane?.szkice || {};
      for (const r of Z) s[r] = z[r] || {};
      for (const r in NOT) for (const i in s[r]) s[r][i][NOT[r][1]] = s.notatki[NOT[r][0] + '/' + i] || '';
      dane = s; wyslij();
    }).catch(e => subs.forEach(s => s.error?.(e)));
    const db = {
      doc: p => { const [r, id] = p.split('/'); return {
        set: d => wKolejce(async () => {
          if (Z.includes(r)) { await rpc('kampania_zbior_zapisz', { p_kampania: k.id, p_rodzaj: r, p_id: id, d }); dane[r][id] = d; return; }
          const o = dane[r][id];
          /* Z karty wysyłamy tylko to, co się zmieniło: resztę mógł w tym czasie zmienić gracz. */
          const w = r === 'badacze' && o ? Object.fromEntries(Object.entries(d).filter(([x, v]) => JSON.stringify(v) !== JSON.stringify(o[x]))) : d;
          if (Object.keys(w).length) await rpc('kampania_zapisz', { p_kampania: k.id, p_rodzaj: r, p_id: id, d: w });
          dane[r][id] = d;
        }),
        delete: () => wKolejce(async () => { await rpc(Z.includes(r) ? 'kampania_zbior_usun' : 'kampania_usun', { p_kampania: k.id, p_rodzaj: r, p_id: id }); delete dane[r][id]; }),
      }; },
      collection: r => ({ onSnapshot(next, error) { subs.push({ r, next, error }); if (subs.length === R.length) odswiez(); } }),
    };
    const konto = async () => { const { data } = await sb.auth.getSession(); return data.session ? rpc('kampania_moja') : null; };
    const loguj = () => new Promise(ok => {
      const o = document.createElement('div'); o.id = 'log';
      o.style.cssText = 'position:fixed;inset:0;z-index:9;background:var(--bg);padding:8px 16px;overflow:auto';
      o.innerHTML = '<form class="new" style="margin:40px auto"><h1>Notes Strażnika</h1><label>E-mail<input type="email" name="e" autocomplete="username" required></label><label>Hasło<input type="password" name="h" autocomplete="current-password" required></label><button class="main">Zaloguj</button><p role="alert" class="neg"></p></form>';
      const f = o.querySelector('form'), blad = t => { f.querySelector('p').textContent = t; f.querySelector('button').disabled = false; };
      f.addEventListener('submit', async e => {
        e.preventDefault(); e.stopPropagation(); f.querySelector('button').disabled = true;
        try {
          const { error } = await sb.auth.signInWithPassword({ email: f.elements.e.value.trim(), password: f.elements.h.value });
          if (error) return blad(error.status === 400 ? 'E-mail albo hasło się nie zgadza.' : 'Nie udało się połączyć. Spróbuj jeszcze raz.');
          const x = await konto(); if (!x) { await sb.auth.signOut(); return blad('To konto nie prowadzi kampanii.'); }
          if (inst) document.querySelector('header').before(inst);
          o.remove(); ok(x);
        } catch { blad('Nie udało się połączyć. Spróbuj jeszcze raz.'); }
      });
      const inst = document.getElementById('inst'); if (inst) o.prepend(inst);
      document.body.append(o); f.elements.e.focus();
    });
    window.claude = { ...window.claude, use: async n => {
      if (n !== 'db') return null;
      for (;;) { try { k = await konto() || await loguj(); break; } catch { document.getElementById('note').textContent = 'Nie mogę połączyć się z bazą. Próbuję dalej.'; await new Promise(r => setTimeout(r, 4000)); } }
      document.getElementById('note').textContent = '';
      /* Strażnik otwiera aplikację gracza w tej samej przeglądarce bez szukania linku. */
      try { localStorage.setItem('kampania-gracz-kod', k.kod); } catch {}
      if (window.FOTO) FOTO.skad = (r, i) => rpc('kampania_obraz_s', { p_kampania: k.id, p_rodzaj: r, p_id: i });
      setTimeout(() => nasluch(k.id, ['badacze', 'kasa', 'postepy', 'sesje', 'notatki', 'gracze', 'zbiory', 'szkice'], odswiez), 0);
      return db;
    } };
    window.WSPOLNA = {
      linkGraczy: () => adres + 'gracz/#kampania=' + k.kod,
gracze: () => Object.entries(dane?.gracze || {}).map(([id, login]) => ({ id, login })).sort((a, z) => a.login.localeCompare(z.login, 'pl')),
      szkice: () => Object.entries(dane?.szkice || {}).map(([g, x]) => ({ ...x, login: dane.gracze[g] || '' })).filter(x => Array.isArray(x.pod?.pola)).sort((a, z) => a.login.localeCompare(z.login, 'pl')),
      czyja: b => dane?.czyje?.[b] || '',
      foto: kl => dane?.obrazy?.[kl] || '',
      zapiszFoto: async (kl, d) => { const [r, i] = kl.split('/'), w = await rpc('kampania_obraz_zapisz_s', { p_kampania: k.id, p_rodzaj: r, p_id: i, p_dane: d }); if (w) { await FOTO.wloz(kl, w, d); dane.obrazy[kl] = w; } else delete dane.obrazy[kl]; },
      arkusz: () => rpc('kampania_arkusz_s', { p_kampania: k.id }),
      pin: (g, pin) => rpc('kampania_pin', { p_kampania: k.id, p_gracz: g, p_pin: pin }),
      usunGracza: g => rpc('kampania_usun_gracza', { p_kampania: k.id, p_gracz: g }).then(odswiez),
      oddaj: (b, g) => rpc('kampania_oddaj', { p_kampania: k.id, p_id: b, p_gracz: g || null }).then(odswiez),
      /* zaznaczenie do rozwoju idzie osobno, żeby nie nadpisać tego, co w tej chwili zaznacza gracz */
      zaznacz: (b, um, t) => wKolejce(() => rpc('kampania_zaznacz_s', { p_kampania: k.id, p_id: b, p_um: um, p_t: t })).finally(odswiez),
      wyloguj: async () => { await sb.auth.signOut(); location.reload(); },
    };
  }
}
