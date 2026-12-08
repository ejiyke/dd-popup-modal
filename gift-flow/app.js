/* Gift-or-self purchase flow: front-end prototype (payment is simulated) */
(function () {
  var PLANS = [
    { id: 'starter',  name: 'Starter Plan',  price: 3000, perks: ['10 quote requests', 'Double your leads', 'Connect faster'] },
    { id: 'standard', name: 'Standard Plan', price: 5000, perks: ['20 quote requests', 'More leads, more visibility'] },
    { id: 'pro',      name: 'Pro Plan',      price: 8000, perks: ['50 quote requests', 'Expand your reach', 'Priority exposure'] }
  ];
  var KEY = 'cn-gift-flow-demo';

  function $(id) { return document.getElementById(id); }
  function naira(n) { return '₦' + n.toLocaleString('en-NG'); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function plan() { return PLANS.filter(function (p) { return p.id === $('plan').value; })[0]; }
  function makeCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var g = 0; g < 2; g++) {
      out += g ? '-' : '';
      for (var i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    }
    return 'DD-' + out;
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  var state = { who: 'self', email: '', last: null };

  /* ---------- plan picker ---------- */
  PLANS.forEach(function (p) {
    var o = document.createElement('option');
    o.value = p.id; o.textContent = p.name + ' · ' + naira(p.price);
    if (p.id === 'standard') o.selected = true;
    $('plan').appendChild(o);
  });
  function renderPlan() {
    var p = plan();
    $('sum-total').textContent = naira(p.price);
    var ul = $('plan-perks'); ul.textContent = '';
    p.perks.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  }
  $('plan').addEventListener('change', renderPlan);

  /* ---------- views and steps ---------- */
  function showView(name) {
    $('view-buy').hidden = name !== 'buy';
    $('view-dash').hidden = name !== 'dash';
    $('nav-buy').classList.toggle('on', name === 'buy');
    $('nav-dash').classList.toggle('on', name === 'dash');
    if (name === 'dash') renderDash();
    window.scrollTo(0, 0);
  }
  function showStep(id, n) {
    ['step-1', 'step-2', 'step-3-self', 'step-3-other'].forEach(function (s) {
      $(s).classList.toggle('is-active', s === id);
    });
    document.querySelectorAll('#steps li').forEach(function (li) {
      var s = +li.getAttribute('data-s');
      li.classList.toggle('is-active', s === n);
      li.classList.toggle('is-done', s < n);
    });
    var h = $(id).querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  function refreshCount() {
    var c = load().length;
    $('dash-count').hidden = !c; $('dash-count').textContent = c;
  }

  /* ---------- step 1 ---------- */
  document.querySelectorAll('input[name=for]').forEach(function (r) {
    r.addEventListener('change', function () {
      state.who = r.value;
      $('recipient').hidden = state.who !== 'other';
    });
  });
  $('step-1').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('r-email').value.trim();
    var bad = state.who === 'other' && email && !validEmail(email);
    $('r-err').hidden = !bad; $('r-email').classList.toggle('invalid', !!bad);
    if (bad) { $('r-email').focus(); return; }
    state.email = state.who === 'other' ? email : '';
    $('pay-sub').textContent = state.who === 'self'
      ? 'This card will be added to your dashboard.'
      : 'After payment you can share the gift by link, code or email.';
    $('pay-total').textContent = naira(plan().price);
    showStep('step-2', 2);
  });
  $('back-1').addEventListener('click', function () { showStep('step-1', 1); });

  /* ---------- step 2: simulated payment ---------- */
  $('pay-btn').addEventListener('click', function () {
    var btn = $('pay-btn'); btn.disabled = true; btn.textContent = 'Processing…';
    setTimeout(function () {
      btn.disabled = false; btn.textContent = 'Pay now';
      var p = plan(), code = makeCode();
      var item = {
        id: Date.now(), plan: p.name, price: p.price, who: state.who,
        code: code, email: state.email, link: location.origin + '/gift/' + code,
        sent: false, date: new Date().toISOString()
      };
      var list = load(); list.unshift(item); save(list); refreshCount();
      state.last = item;
      if (item.who === 'self') {
        $('done-self-card').textContent = '';
        $('done-self-card').appendChild(cardEl(item));
        showStep('step-3-self', 3);
      } else {
        $('g-link').textContent = item.link;
        $('g-code').textContent = item.code;
        $('email-row').hidden = !item.email;
        $('g-email').textContent = item.email;
        $('send-email').disabled = false; $('send-email').textContent = 'Send';
        $('copy-status').textContent = '';
        showStep('step-3-other', 3);
      }
    }, 900);
  });

  /* ---------- step 3 (gift) actions ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = $(b.getAttribute('data-copy')).textContent;
      var done = function () { $('copy-status').textContent = 'Copied to clipboard.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
      else done();
    });
  });
  $('send-email').addEventListener('click', function () {
    var list = load();
    list.forEach(function (i) { if (state.last && i.id === state.last.id) i.sent = true; });
    save(list);
    $('send-email').textContent = 'Sent ✓'; $('send-email').disabled = true;
    $('copy-status').textContent = 'Gift emailed to ' + state.last.email + ' (simulated).';
  });

  /* ---------- dashboard ---------- */
  function cardEl(item) {
    var gift = item.who === 'other';
    var d = document.createElement('article'); d.className = 'gc' + (gift ? ' gift' : '');
    var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = gift ? 'Gift · not redeemed' : 'Yours';
    var h = document.createElement('h3'); h.textContent = item.plan;
    var a = document.createElement('div'); a.className = 'amt'; a.textContent = naira(item.price);
    var m = document.createElement('div'); m.className = 'meta';
    m.textContent = gift
      ? (item.email ? 'For ' + item.email + (item.sent ? ' · emailed' : '') : 'No email added')
      : 'Active · added ' + new Date(item.date).toLocaleDateString('en-NG');
    d.appendChild(tag); d.appendChild(h); d.appendChild(a); d.appendChild(m);
    if (gift) { var c = document.createElement('div'); c.className = 'code'; c.textContent = 'Code ' + item.code; d.appendChild(c); }
    return d;
  }
  function renderDash() {
    var list = load(), box = $('cards'); box.textContent = '';
    list.forEach(function (i) { box.appendChild(cardEl(i)); });
    $('empty').hidden = list.length > 0;
    $('reset').hidden = list.length === 0;
  }
  $('reset').addEventListener('click', function () { save([]); refreshCount(); renderDash(); });

  /* ---------- navigation ---------- */
  function restart() { state.who = 'self'; document.querySelector('input[name=for][value=self]').checked = true; $('recipient').hidden = true; $('r-email').value = ''; $('r-err').hidden = true; showView('buy'); showStep('step-1', 1); }
  $('nav-buy').addEventListener('click', restart);
  $('nav-dash').addEventListener('click', function () { showView('dash'); });
  ['go-dash-self', 'go-dash-other'].forEach(function (id) { $(id).addEventListener('click', function () { showView('dash'); }); });
  ['buy-again-self', 'buy-again-other'].forEach(function (id) { $(id).addEventListener('click', restart); });

  renderPlan(); refreshCount(); showView('buy');
})();
