/* Zdjęcia postaci w obu aplikacjach. Klucz to „badacz/id” albo „npc/id”, a wersja zmienia się z każdym nowym zdjęciem.
   Zdjęcie z telefonu jest zmniejszane przed wysłaniem, a pobrane zostaje w pamięci przeglądarki, więc nie ściąga się drugi raz. */
window.FOTO = (() => {
  const mam = new Map(), leci = new Set(), P = 'kampania-foto', E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  const adres = k => new URL('foto/' + encodeURIComponent(k), location.href.split(/[?#]/)[0]).href, schowek = async () => { try { return await caches.open(P); } catch { return null; } };
  const pokaz = (k, d) => document.querySelectorAll('img[data-fot]').forEach(i => { if (i.dataset.fot === k) i.src = d; });
  const wloz = async (kl, w, d) => { const k = kl + '@' + w; mam.set(k, d); pokaz(k, d); try { await (await schowek())?.put(adres(k), new Response(d)); } catch {} };
  async function sciagnij(kl, w) {
    const k = kl + '@' + w; if (mam.has(k) || leci.has(k)) return; leci.add(k);
    try { const s = await (await schowek())?.match(adres(k)), d = s ? await s.text() : await F.skad?.(...kl.split('/')); if (d) s ? (mam.set(k, d), pokaz(k, d)) : await wloz(kl, w, d); } catch {} finally { leci.delete(k); }
  }
  const obraz = (plik, m, q) => new Promise((ok, zle) => {
    const u = URL.createObjectURL(plik), i = new Image(); i.onerror = () => { URL.revokeObjectURL(u); zle(Error('obraz')); };
    i.onload = () => { const s = Math.min(1, m / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', q)); };
    i.src = u;
  });
  const F = {
    skad: null, wloz,
    img: (kl, w, opis, x = '') => { if (!w) return ''; const k = kl + '@' + w; if (!mam.has(k)) setTimeout(() => sciagnij(kl, w), 0); return `<img class="fot" data-fot="${E(k)}" ${mam.has(k) ? `src="${mam.get(k)}"` : ''} alt="${E(opis)}" ${x}>`; },
    dane: (kl, w) => mam.get(kl + '@' + w),
    /* null, gdy nic nie wybrano; błąd, gdy pliku nie da się odczytać */
    wybierz: () => new Promise((ok, zle) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; document.body.append(i); const koniec = () => i.remove();
      i.addEventListener('cancel', () => { koniec(); ok(null); });
      i.addEventListener('change', async () => { const p = i.files[0]; koniec(); if (!p) return ok(null); try { for (const [m, q] of [[900, .82], [800, .7], [640, .65], [480, .6]]) { const d = await obraz(p, m, q); if (d.length < 260000) return ok(d); } zle(Error('rozmiar')); } catch (e) { zle(e); } }); i.click(); }),
    /* z telefonu znikają zdjęcia, których już nie wolno albo nie trzeba pokazywać */
    zostaw: async ks => { for (const k of mam.keys()) if (!ks.has(k)) mam.delete(k); try { const c = await schowek(), ok = new Set([...ks].map(adres)); for (const r of await c?.keys() || []) if (!ok.has(r.url)) await c.delete(r); } catch {} },
  };
  document.addEventListener('click', e => { const i = e.target.closest?.('img.fot'); if (!i?.src || i.closest('a,button,summary')) return; const o = document.createElement('div'); o.className = 'fotd'; o.tabIndex = -1; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Zdjęcie, dotknij, żeby zamknąć'); const g = document.createElement('img'); g.src = i.src; g.alt = i.alt; o.append(g); const zam = () => { o.remove(); removeEventListener('keydown', kl); }, kl = q => { if (q.key === 'Escape') zam(); }; o.onclick = zam; addEventListener('keydown', kl); document.body.append(o); o.focus(); });
  const st = document.createElement('style'); st.textContent = '.fot{display:block;object-fit:cover;background:var(--line);border-radius:5px;cursor:zoom-in}.fotd{position:fixed;inset:0;z-index:20;background:#000d;display:flex;align-items:center;justify-content:center;padding:12px;cursor:zoom-out;outline:0}.fotd img{max-width:100%;max-height:100%;object-fit:contain;border-radius:5px}.wygl{display:grid;grid-template-columns:112px 1fr;gap:12px;align-items:start}.wygl .fot,.wygl .bezf{width:112px;height:140px}.wygl .bezf{border-style:dashed;padding:6px;line-height:1.25}.wygl textarea{min-height:140px}.wygl .fotp{display:flex;justify-content:space-between}.wygl .fotp .link{font-size:15px;padding:6px 0;min-width:0}';
  document.head.append(st);
  return F;
})();
