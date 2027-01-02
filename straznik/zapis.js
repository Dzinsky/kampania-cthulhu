/* Zapis kampanii w tej przeglądarce. Ma ten sam kształt co baza w Claude (doc, collection, onSnapshot),
   więc aplikacja nie wie, skąd bierze dane. Później w tym miejscu stanie Supabase. */
if (!window.claude?.use) {
  const KEY = 'kampania-v1', subs = [];
  const read = () => { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : {}; };
  const fire = () => subs.forEach(f => f());
  /* Odczyt i zapis razem, żeby dwie otwarte karty nie nadpisały sobie danych. */
  const change = fn => { const s = read(); fn(s); localStorage.setItem(KEY, JSON.stringify(s)); fire(); };
  addEventListener('storage', e => { if (e.key === KEY) fire(); });
  const db = {
    doc: p => ({
      set: async d => change(s => { s[p] = d; }),
      delete: async () => change(s => { delete s[p]; }),
    }),
    collection: k => ({
      onSnapshot(next, error) {
        const f = () => {
          try {
            const s = read();
            next({ metadata: { fromCache: false }, docs: Object.keys(s).filter(p => p.startsWith(k + '/')).map(p => ({ id: p.slice(k.length + 1), data: () => s[p] })) });
          } catch (e) { error?.(e); }
        };
        subs.push(f); setTimeout(f, 0);
      },
    }),
  };
  let ok = true;
  try { localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); } catch { ok = false; }
  window.claude = { use: async n => (n === 'db' && ok ? db : null) };
  if (ok) navigator.storage?.persist?.().catch(() => {});
  /* Kopia zapasowa: cała kampania w jednym pliku. */
  window.kopia = {
    zapisz() {
      const d = new Date(), n = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ kampania: 1, dane: read() })], { type: 'application/json' }));
      a.download = `kampania-${n}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    /* Zwraca liczbę postaci albo null, gdy to nie jest kopia kampanii. */
    sprawdz(t) {
      try {
        const o = JSON.parse(t), d = o.dane;
        if (o.kampania !== 1 || !d || typeof d !== 'object' || Array.isArray(d)) return null;
        for (const [p, x] of Object.entries(d)) if (!/^(badacze|kasa|postepy|sesje|npc|potwory|ceny|walki|bohaterowie|zakupy|kalendarz|mapa|watki|zalegle|ulubione|slownik|gotowka|przeszukanie|schowki|zgloszenia|pary|lupy)\/[A-Za-z0-9_-]+$|^odkryte\/[^/]{1,60}$/.test(p) || !x || typeof x !== 'object' || Array.isArray(x)) return null;
        return { dane: d, ile: Object.keys(d).filter(p => p.startsWith('badacze/')).length };
      } catch { return null; }
    },
    wczytaj(d) { const old = read(); localStorage.setItem(KEY, JSON.stringify(d)); fire(); return old; },
  };
}
