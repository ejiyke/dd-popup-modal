/* Double December popup modal behaviour */
(function () {
  // ---- CONFIG -------------------------------------------------------------
  var DESTINATION_URL = 'https://giftcard-three-ivory.vercel.app/';
  var SHOW_DELAY_MS   = 800;                // wait before opening
  var STORAGE_KEY     = 'dd-modal-dismissed';
  var REMEMBER        = 'never';           // 'session' | 'day' | 'never' (never = show on every load)
  // -------------------------------------------------------------------------

  var modal = document.getElementById('dd-modal');
  if (!modal) return;
  var dialog = modal.querySelector('.dd-dialog');
  var cta = modal.querySelector('[data-dd-cta]');
  var lastFocus = null;
  cta.setAttribute('href', DESTINATION_URL);
  document.querySelectorAll('[data-dd-link]').forEach(function (a) { a.setAttribute('href', DESTINATION_URL); });

  function store() { return REMEMBER === 'day' ? localStorage : sessionStorage; }
  function dismissed() {
    if (REMEMBER === 'never') return false;
    try {
      var v = store().getItem(STORAGE_KEY);
      if (!v) return false;
      return REMEMBER === 'session' || Date.now() - Number(v) < 864e5;
    } catch (e) { return false; }
  }
  function remember() {
    if (REMEMBER === 'never') return;
    try { store().setItem(STORAGE_KEY, String(Date.now())); } catch (e) {}
  }

  function open() {
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    cta.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }
  function close() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    remember();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    var f = dialog.querySelectorAll('a[href],button');
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  modal.addEventListener('click', function (e) {
    if (e.target.closest('[data-dd-close]')) close();
  });
  cta.addEventListener('click', remember);

  // The whole card routes to the offer page (close button and backdrop still close the modal)
  dialog.addEventListener('click', function (e) {
    if (e.target.closest('[data-dd-close]') || e.target.closest('[data-dd-cta]')) return;
    remember();
    window.location.href = DESTINATION_URL;
  });

  // Public hook, e.g. DoubleDecemberModal.open() from a button
  window.DoubleDecemberModal = { open: open, close: close };

  if (!dismissed()) setTimeout(open, SHOW_DELAY_MS);
})();

