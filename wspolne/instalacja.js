/* Pasek „Zainstaluj aplikację”. Na Androidzie otwiera okno przeglądarki, na iPhonie pokazuje, co kliknąć. */
if (!window.claude?.use) {
  const wApce = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, KEY = 'instalacja-' + location.pathname;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  /* iPhone otwiera ikonę z adresem, który był na ekranie, i nie zna danych z Safari. Bez manifestu zostaje w nim kod z linku. */
  if (ios) document.querySelector('link[rel=manifest]')?.remove();
  window.NA_IOS = ios;
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') navigator.serviceWorker?.register('../sw.js').catch(() => {});
  let okno = null, schowane = false;
  try { schowane = !!sessionStorage.getItem(KEY); } catch {}
  const p = document.createElement('div'); p.id = 'inst'; p.hidden = true;
  p.style.cssText = 'max-width:1100px;margin:auto;padding:12px 16px 0';
  p.innerHTML = '<div style="background:var(--card);padding:10px 14px"><div style="display:flex;gap:8px;align-items:center"><button type="button" class="main" style="flex:1">Zainstaluj aplikację</button><button type="button" class="x" aria-label="Ukryj">✕</button></div><p hidden style="margin-top:8px"></p></div>';
  const [inst, zam] = p.querySelectorAll('button'), t = p.querySelector('p');
  const pokaz = () => { p.hidden = wApce || schowane; };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); okno = e; t.hidden = true; pokaz(); });
  addEventListener('appinstalled', () => { p.hidden = true; schowane = true; });
  zam.onclick = () => { p.hidden = schowane = true; try { sessionStorage.setItem(KEY, '1'); } catch {} };
  inst.onclick = async () => {
    if (okno) { const o = okno; okno = null; o.prompt(); await o.userChoice.catch(() => {}); return; }
    t.textContent = ios ? 'W Safari dotknij „Udostępnij” (kwadrat ze strzałką), potem „Do ekranu początkowego” i „Dodaj”.'
      : 'Otwórz tę stronę w Chrome, dotknij menu ⋮ w rogu i wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”. Jeśli aplikacja jest już zainstalowana, znajdziesz ją wśród ikon telefonu.';
    t.hidden = false;
  };
  document.querySelector('header').before(p); pokaz();
}
