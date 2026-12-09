/* V2 "Showcase": site chrome (top bar, header, search, menu, cart, footer) and page code.
   Data and logic come from ../assets/e/engine.js (window.E4). */
(function () {
  'use strict';
  var E = window.E4, esc = E.esc, money = E.money;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PAGE = document.body.getAttribute('data-page');
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(pointer: fine)').matches;
  var HOVER = matchMedia('(hover: hover)').matches;
  var LOGO = '../assets/logo-crop.png';
  /* the logo colour tokens live in the shared ../assets/e/site.css. V2 does not load that file (its other rules would
     clash), so read just the --logo-* tokens from it and put them on :root before the page is shown */
  var tokens = (window.fetch ? fetch('../assets/e/site.css').then(function (r) { return r.ok ? r.text() : ''; }) : Promise.resolve(''))
    .then(function (t) { (t.match(/--logo-[a-z0-9-]+\s*:\s*[^;}]+/g) || []).forEach(function (d) { var i = d.indexOf(':'); document.documentElement.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); }); })
    .catch(function () {});
  var COL = 'https://cdn.shopify.com/s/files/1/0676/8918/5437/collections/';
  var DISCORD = 'https://elite4tradingcards.com/pages/tournament-sign-up';
  var MAPS = 'https://www.google.com/maps/search/?api=1&query=Elite+4+Trading+Cards+5321+William+Flinn+Hwy+Suite+2+Gibsonia+PA+15044';
  var TEL = 'tel:+14124993525', PHONE = '412-499-3525', EMAIL = 'e4tradingcards@gmail.com';
  var LIVE = 'https://elite4tradingcards.com';

  var I = {
    search: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.5"/><rect x="3" y="3" width="18" height="18" rx="6"/><path d="M7 18c1.2-2.2 3-3.2 5-3.2s3.8 1 5 3.2"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
    dots: '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="3" cy="3" r="1.8"/><circle cx="11" cy="3" r="1.8"/><circle cx="3" cy="11" r="1.8"/><circle cx="11" cy="11" r="1.8"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>',
    left: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>',
    right: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9zm0 0c2-4 6-4 6-1.5S15 9 12 9z"/></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    ask: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
    hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/></svg>'
  };

  /* ---------- links ---------- */
  var L = {
    shop: function (s) { return E.url.href(s || {}, 'shop.html'); },
    product: function (h) { return 'product.html?h=' + encodeURIComponent(h); }
  };
  var typeName = function (t) { return t === 'Graded' ? 'Graded cards' : t; };
  var lowerType = function (t) { return ({ Singles: 'singles', Sealed: 'sealed', Graded: 'graded', Tabletop: 'tabletop', Supplies: 'supplies', Collectibles: 'collectibles', 'Event tickets': 'event ticket' })[t] || String(t).toLowerCase(); };

  /* ---------- game colours for event tags (small chips only) ---------- */
  var GC = { PKM: ['#FFCB05', '#1D2A6B'], MTG: ['#F26A1B', '#fff'], OP: ['#D7263D', '#fff'], LOR: ['#C9A24B', '#1A1406'], RB: ['#3FD8EC', '#05202A'], UA: ['#E8336F', '#fff'], YGH: ['#7B2CF5', '#fff'], YGO: ['#7B2CF5', '#fff'], GDM: ['#5B7BD5', '#fff'], GDMA: ['#5B7BD5', '#fff'], DGM: ['#2C8BE0', '#fff'], DB: ['#F28C28', '#1A0E02'], NS: ['#6E7BA8', '#fff'], MAL: ['#7A5C3E', '#fff'], E4: ['#4163E5', '#fff'], CYP: ['#E8E23A', '#1A1A05'], EC: ['#3FAE6A', '#fff'], OVP: ['#B23A3A', '#fff'], GA: ['#9A7B3F', '#fff'], WS: ['#C04E8A', '#fff'], WH: ['#8C1D1D', '#fff'], PW: ['#4BB3E6', '#06202E'], FB: ['#A8323E', '#fff'], FNB: ['#A8323E', '#fff'], MZ: ['#5C8A3A', '#fff'], BT: ['#6B7A3A', '#fff'] };
  var gcol = function (t) { return GC[t] || ['#4163E5', '#fff']; };

  /* ---------- small helpers ---------- */
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var dObj = function (iso) { return new Date(iso + 'T12:00:00'); };
  var dShort = function (iso) { var d = dObj(iso); return (d.getMonth() + 1) + '/' + d.getDate(); };
  var dLong = function (iso) { var d = dObj(iso); return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); };
  var weekStart = function (iso) { var d = dObj(iso), back = (d.getDay() + 6) % 7; return E.addDays(iso, -back); };
  var mark = function (text, q) {
    var toks = E.fold(q).split(/\s+/).filter(function (w) { return w.length > 1; });
    if (!toks.length) return esc(text);
    var f = E.fold(text), out = '', i = 0, hits = [];
    if (f.length !== text.length) return esc(text);
    toks.forEach(function (w) { var k = f.indexOf(w); while (k > -1) { hits.push([k, k + w.length]); k = f.indexOf(w, k + w.length); } });
    if (!hits.length) return esc(text);
    hits.sort(function (a, b) { return a[0] - b[0]; });
    hits.forEach(function (h) { if (h[0] < i) return; out += esc(text.slice(i, h[0])) + '<mark>' + esc(text.slice(h[0], h[1])) + '</mark>'; i = h[1]; });
    return out + esc(text.slice(i));
  };
  var debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };

  /* =========================================================
     CHROME
     ========================================================= */
  function todaysEvents() { var t = E.todayISO(); return E.events(t, t); }
  function nextEvent() {
    var now = E.nowISO();
    return E.events(E.todayISO(), E.addDays(E.todayISO(), 21)).filter(function (e) { return e.start > now; })[0];
  }
  var navKey = function (t) { return ({ Singles: 'singles', Sealed: 'sealed', Graded: 'graded' })[t]; };
  function activeNav() {
    var u = E.url.read();
    if (PAGE === 'home' || PAGE === 'events' || PAGE === 'sell') return PAGE;
    if (PAGE === 'shop') return (!u.q && u.type && u.type.length === 1 && navKey(u.type[0])) || 'shop';
    if (PAGE === 'product') { var p = E.get(new URLSearchParams(location.search).get('h')); return p ? (navKey(p.type) || 'shop') : ''; }
    return '';
  }

  function renderChrome() {
    var h = E.hours(), act = activeNav();
    var nav = [['home', 'index.html', 'Home'], ['shop', 'shop.html', 'Shop all'], ['singles', L.shop({ type: ['Singles'] }), 'Singles'], ['sealed', L.shop({ type: ['Sealed'] }), 'Sealed'], ['graded', L.shop({ type: ['Graded'] }), 'Graded'], ['events', 'events.html', 'Events'], ['sell', 'sell.html', 'Sell your collection']];
    var top = '<a class="skip" href="#main">Skip to content</a>' +
      '<div class="hwrap" id="hwrap"><header class="hdr">' +
      '<div class="hrow">' +
      '<button class="menu" id="menuBtn" type="button" aria-expanded="false" aria-controls="menuPanel">' + I.dots + '<span>Menu</span></button>' +
      '<a class="logo" href="index.html" aria-label="Elite 4 Trading Cards, home"><img src="' + LOGO + '" alt="" width="52" height="48"><span>Elite 4<small>Trading Cards</small></span></a><span class="mock" aria-hidden="true">Mockup V2</span>' +
      '<div class="sbox" id="sbox"><form action="shop.html" role="search" id="sform">' + I.search +
      '<label class="sr" for="sq">Search the shop</label><input id="sq" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search cards, boxes, games" role="combobox" aria-expanded="false" aria-controls="sres" aria-autocomplete="list">' +
      '<button class="clr" type="button" id="sclr" aria-label="Clear search" hidden>' + I.x + '</button><button class="go" type="submit" aria-label="Search">' + I.search + '</button></form>' +
      '<div class="sres" id="sres" role="listbox" aria-label="Search suggestions" hidden></div></div>' +
      '<div class="tools"><a class="disc" href="' + DISCORD + '" target="_blank" rel="noopener">' + I.chat + '<span>Discord</span></a>' +
      '<button class="acc" type="button" data-mock="Log in opens the store\'s Shopify customer accounts on the live site.">' + I.user + '<span>Log in</span></button>' +
      '<button class="cartb" type="button" id="cartBtn" aria-controls="cartPanel" aria-expanded="false">' + I.bag + '<span>Cart</span><b class="n" id="cartN" hidden>0</b><span class="sr" id="cartSr"></span></button></div>' +
      '</div>' +
      '<nav class="nrow" aria-label="Main">' + nav.map(function (n) { return '<a href="' + n[1] + '"' + (act === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '</a>'; }).join('') +
      '<span class="sp"></span><a class="hstat' + (h.open ? ' open' : '') + '" href="visit.html"><i aria-hidden="true"></i>' + esc(h.open ? 'Open today until ' + h.closesAt : h.text) + '</a></nav>' +
      '</header></div>';
    $('#chrome').outerHTML = top;

    var counts = E.countBy('game'), tcount = E.countBy('type');
    var menu = '<div class="scrim" id="scrim"></div>' +
      '<aside class="panel l" id="menuPanel" aria-label="Shop menu" aria-hidden="true" inert>' +
      '<div class="ph"><b>Shop the case</b><button class="x" type="button" data-close aria-label="Close menu">' + I.x + '</button></div>' +
      '<div class="pb"><div class="mquick">' +
      '<a href="shop.html"><b>Shop all</b><span>' + E.all.length.toLocaleString() + '</span></a>' +
      ['Singles', 'Sealed', 'Graded', 'Tabletop', 'Supplies', 'Event tickets'].filter(function (t) { return tcount[t]; }).map(function (t) { return '<a href="' + L.shop({ type: [t] }) + '"><b>' + esc(typeName(t)) + '</b><span>' + tcount[t] + '</span></a>'; }).join('') +
      '</div>' +
      E.GROUPS.map(function (g) {
        var li = g[1].filter(function (x) { return counts[x]; });
        return li.length ? '<h3>' + esc(g[0]) + '</h3><ul class="mlist">' + li.map(function (x) { return '<li><a href="' + L.shop({ game: [x] }) + '">' + esc(E.gameName(x)) + '<span>' + counts[x] + '</span></a></li>'; }).join('') + '</ul>' : '';
      }).join('') +
      '</div><div class="mfoot"><a href="events.html">Events</a><a href="sell.html">Sell your collection</a><a href="visit.html">Visit and contact</a><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></div></aside>' +
      '<aside class="panel r" id="cartPanel" aria-label="Cart" aria-hidden="true" inert>' +
      '<div class="ph"><b>Cart<span id="cartCount"></span></b><button class="x" type="button" data-close aria-label="Close cart">' + I.x + '</button></div>' +
      '<div class="pb" id="cartBody"></div><div class="cfoot" id="cartFoot"></div></aside>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
      '<button class="reward" id="reward" type="button" aria-expanded="false" aria-controls="rpop" aria-label="Rewards">' + I.gift + '<span>Rewards</span></button>' +
      '<div class="rpop" id="rpop" role="dialog" aria-label="Rewards" hidden><button class="x" type="button" aria-label="Close">' + I.x + '</button><b>Rewards</b><p>On the live store this button opens the shop\'s rewards panel. It stays here so the layout leaves room for it.</p></div>' ;
    document.body.insertAdjacentHTML('beforeend', menu);

    var foot = '<footer class="foot">' +
      '<div class="fhead wrap"><div class="fsign"><h2>Deals and store news by email</h2><form id="signup" novalidate><label class="sr" for="em">Email address</label><input id="em" type="email" placeholder="Email address" autocomplete="email"><button class="btn" type="submit">Subscribe</button></form></div>' +
      '<div class="fvisit"><b>5321 William Flinn Hwy, Suite 2, Gibsonia, PA 15044</b><span>Mon to Tue 10:30 AM to 5:30 PM. Wed to Sun 10:30 AM to 6:30 PM.</span><span><a href="' + TEL + '">' + PHONE + '</a> or <a href="mailto:' + EMAIL + '">' + EMAIL + '</a></span></div></div>' +
      '<div class="fcols wrap">' +
      '<div><h3>Shop</h3><ul><li><a href="shop.html">Shop all</a></li><li><a href="' + L.shop({ type: ['Singles'] }) + '">Single cards</a></li><li><a href="' + L.shop({ type: ['Sealed'] }) + '">Sealed</a></li><li><a href="' + L.shop({ type: ['Graded'] }) + '">Graded cards</a></li><li><a href="' + L.shop({ type: ['Tabletop'] }) + '">Tabletop</a></li><li><a href="' + L.shop({ type: ['Supplies'] }) + '">TCG supplies</a></li></ul></div>' +
      '<div><h3>Play</h3><ul><li><a href="events.html">Events</a></li><li><a href="events.html?view=list">Event calendar</a></li><li><a href="' + L.shop({ type: ['Event tickets'] }) + '">Event tickets</a></li><li><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></li></ul></div>' +
      '<div><h3>Help</h3><ul><li><a href="visit.html">Visit and contact</a></li><li><a href="sell.html">Sell your collection</a></li><li><a href="' + LIVE + '/policies/shipping-policy" target="_blank" rel="noopener">Shipping policy</a></li><li><a href="' + LIVE + '/policies/refund-policy" target="_blank" rel="noopener">Refund policy</a></li></ul></div>' +
      '</div><div class="fname wrap" aria-hidden="true"><img src="' + LOGO + '" alt="" width="64" height="59" loading="lazy"><span>Elite 4 Trading Cards</span></div>' +
      '<div class="fine wrap"><span>© 2026 Elite 4 Trading Cards</span><span>Order online for pickup in Gibsonia or shipping.</span></div></footer>';
    $('#foot').outerHTML = foot;
  }
  /* ---------- overlays: one open at a time, focus trap, Esc ---------- */
  var openPanel = null, lastFocus = null;
  function focusables(el) { return $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', el).filter(function (x) { return x.offsetParent !== null; }); }
  function open(panel, opener) {
    if (openPanel) close(true);
    lastFocus = opener || document.activeElement;
    openPanel = panel;
    panel.classList.add('on'); panel.removeAttribute('inert'); panel.setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('on'); document.body.classList.add('lock');
    var b = panel.id === 'menuPanel' ? $('#menuBtn') : $('#cartBtn'); if (b) b.setAttribute('aria-expanded', 'true');
    setTimeout(function () { var f = $('[data-close]', panel); if (f) f.focus(); }, 30);
  }
  function close(silent) {
    if (!openPanel) return;
    var p = openPanel; openPanel = null;
    p.classList.remove('on'); p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('on'); document.body.classList.remove('lock');
    $$('#menuBtn,#cartBtn').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (!silent && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  function trap(e) {
    if (!openPanel || e.key !== 'Tab') return;
    var f = focusables(openPanel); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }

  /* ---------- toast ---------- */
  var toastT;
  function toast(o) {
    var t = $('#toast');
    t.innerHTML = (o.img ? '<img src="' + o.img + '" alt="" width="44" height="44">' : '') + '<span class="tm"><b>' + esc(o.title) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</span>' + (o.act ? '<button type="button">' + esc(o.act) + '</button>' : '');
    if (o.act) $('button', t).onclick = function () { hideToast(); o.fn(); };
    t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(hideToast, o.ms || 3400);
  }
  function hideToast() { $('#toast').classList.remove('on'); }

  /* ---------- cart ---------- */
  function cartBadge(pop) {
    var n = E.cart.count(), b = $('#cartN');
    b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
    $('#cartSr').textContent = n ? ', ' + plural(n, 'item') : ', empty';
    if (pop && !RM) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
  function lineHTML(l, big) {
    var p = E.get(l.h); if (!p) return '';
    var max = E.cart.max(l.h), w = big ? 110 : 76, o = E.parse(p);
    var meta = p.type === 'Graded' ? (p.grader + ' ' + p.grade + ' graded') : (E.gameName(p.game) + ' ' + lowerType(p.type));
    return '<li class="ci" data-h="' + esc(p.h) + '"><a class="im" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true"><img src="' + E.img(p.imgs[0], E.size(w)) + '" alt="" width="' + w + '" height="' + w + '" loading="lazy"></a>' +
      '<div><a class="nm" href="' + L.product(p.h) + '">' + esc(p.title) + '</a><div class="meta">' + esc(meta) + (o.condition ? ', ' + esc(o.condition) : '') + '</div>' +
      '<div class="qrow"><span class="qty" role="group" aria-label="Quantity for ' + esc(E.short(p)) + '"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span aria-live="polite">' + l.q + '</span><button type="button" data-q="1" aria-label="Increase quantity"' + (l.q >= max ? ' disabled' : '') + '>+</button></span>' +
      '<button class="rm" type="button" data-rm>Remove</button>' + (max === 1 ? '<span class="cap">One of one</span>' : '') + '</div></div>' +
      '<div class="pr">' + money(p.price * l.q) + (l.q > 1 ? '<small>' + money(p.price) + ' each</small>' : '') + '</div></li>';
  }
  function emptyCartHTML() {
    return '<div class="cempty">' + I.bag + '<b>Your cart is empty</b><p>Find something for league night, or browse what came in this week.</p>' +
      '<a class="btn" href="shop.html">Shop all</a><div class="chips">' + popularChips() + '</div></div>';
  }
  function renderCartDrawer() {
    var lines = E.cart.get(), n = E.cart.count();
    $('#cartCount').textContent = n ? ' (' + n + ')' : '';
    $('#cartBody').innerHTML = lines.length ? '<ul class="citems">' + lines.map(function (l) { return lineHTML(l, false); }).join('') + '</ul>' : emptyCartHTML();
    $('#cartFoot').innerHTML = lines.length ? '<div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>Taxes and shipping calculated at checkout. Pickup in Gibsonia is usually ready in 24 hours.</small>' +
      '<button class="btn block" type="button" data-checkout>Check out</button><a class="btn line block" href="cart.html">View cart</a><p class="note" id="coNote" hidden>Mockup: checkout goes to Shopify on the real site.</p>' : '';
    $('#cartFoot').hidden = !lines.length;
  }
  function cartLineClicks(root) {
    root.addEventListener('click', function (e) {
      var li = e.target.closest('.ci'); if (!li) return;
      var h = li.getAttribute('data-h');
      var q = e.target.closest('[data-q]');
      if (q) { var keep = q.getAttribute('data-q'); E.cart.set(h, E.cart.qty(h) + (+keep)); var again = $('.ci[data-h="' + CSS.escape(h) + '"] [data-q="' + keep + '"]', root); if (again && !again.disabled) again.focus(); return; }
      if (e.target.closest('[data-rm]')) { var p = E.get(h), qn = E.cart.qty(h); E.cart.remove(h); toast({ title: 'Removed from cart', sub: E.short(p), act: 'Undo', fn: function () { E.cart.add(h, qn); } }); }
    });
  }
  function addToCart(h, q, btn) {
    if (btn) { if (btn.dataset.busy) return; btn.dataset.busy = 1; setTimeout(function () { delete btn.dataset.busy; }, 900); }
    var p = E.get(h), r = E.cart.add(h, q || 1);
    if (r && r.capped) { toast({ title: 'Already in your cart', sub: 'Graded cards are one of one.', act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } }); return; }
    if (btn && btn.classList.contains('add')) {
      btn.classList.add('ok'); btn.textContent = 'Added';
      setTimeout(function () { btn.classList.remove('ok'); if (p.type === 'Graded') { btn.textContent = 'In cart'; btn.disabled = true; } else btn.textContent = 'Add to cart'; }, 1400);
    }
    /* physical add: the 3D case drops the box into its bag; anywhere else the photo drops into the header bag */
    var land = function () {
      cartBadge(true);
      var cb = $('#cartBtn'); if (cb && !RM) { cb.classList.remove('dip'); void cb.offsetWidth; cb.classList.add('dip'); }
      toast({ img: E.img(p.imgs[0], E.size(44)), title: 'Added to cart', sub: E.short(p), act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } });
    };
    var ms = window.V2 && window.V2.onAdd && btn && (btn.id === 'addMain' || btn.id === 'addBar') ? window.V2.onAdd(btn) : 0;
    if (ms) { setTimeout(land, ms); return; }
    var pc = btn && btn.closest('.pc'), im = pc ? $('.im img', pc) : (btn && (btn.id === 'addMain' || btn.id === 'addBar') ? $('#mimg') : null);
    if (im && window.E4M && !RM && $('#cartBtn')) { window.E4M.fly(im.currentSrc || im.src, im, $('#cartBtn'), { lift: -90, endScale: 0.14, spin: -6, ms: 680 }).then(land); return; }
    land();
  }

  /* ---------- product card: the item on a small lit shelf, with a hanging price tag ---------- */
  function cardMeta(p) {
    var x = E.parse(p);
    if (p.type === 'Graded') return x.set || E.gameName(p.game);
    if (x.kind === 'single') return x.set || E.gameName(p.game) + ' single';
    if (x.kind === 'sealed') return E.gameName(p.game) + (x.format ? ', ' + x.format.toLowerCase() : ' sealed');
    return E.gameName(p.game) + ' ' + lowerType(p.type);
  }
  function card(p, o) {
    o = o || {};
    var x = E.parse(p), w = E.size(o.w || 240), slab = p.type === 'Graded';
    var bd = [];
    if (slab) bd.push('<span class="g">' + esc(p.grader + ' ' + p.grade) + '</span>');
    if (x.lang === 'Japanese') bd.push('<span>Japanese</span>');
    if (x.presale) bd.push('<span>Presale</span>');
    if (p.compare > p.price) bd.push('<span class="sale">Sale</span>');
    var flip = p.type === 'Singles' && !!p.imgs[1]; /* singles turn over to their back photo: hover, or a long press on touch */
    var two = !flip && p.imgs[1] && !slab && HOVER; /* second photo only shows on hover, so touch screens skip it */
    var inCart = slab && E.cart.qty(p.h) > 0;
    return '<article class="pc' + (slab ? ' gr' : '') + (two ? ' dual' : '') + (flip ? ' flip' : '') + '"><a class="im" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true">' + (flip ? '<span class="fl">' : '') +
      '<img class="a" src="' + E.img(p.imgs[0], w) + '" alt="" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async" width="240" height="240">' +
      (two || flip ? '<img class="b" src="' + E.img(p.imgs[1], w) + '" alt="" loading="lazy" decoding="async" width="240" height="240">' : '') + (flip ? '</span>' : '') + '</a>' +
      (bd.length ? '<div class="bd">' + bd.join('') + '</div>' : '') +
      '<div class="tx"><span class="meta">' + esc(cardMeta(p)) + '</span><a class="tt" href="' + L.product(p.h) + '" title="' + esc(p.title) + '">' + (o.q ? mark(p.title, o.q) : esc(p.title)) + '</a>' +
      '<div class="buyrow"><span class="tag">' + money(p.price) + (p.compare > p.price ? '<s><span class="sr">was </span>' + money(p.compare) + '</s>' : '') + '</span>' +
      '<button class="add" type="button" data-add="' + esc(p.h) + '"' + (inCart ? ' disabled' : '') + ' aria-label="' + (inCart ? 'In your cart: ' : 'Add to cart: ') + esc(E.short(p)) + '">' + (inCart ? 'In cart' : 'Add to cart') + '</button></div></div></article>';
  }
  function popularChips() { return ['Pokémon', 'One Piece', 'Magic', 'Lorcana'].map(function (g) { return '<a class="pill" href="' + L.shop({ game: [g] }) + '">' + esc(E.gameName(g)) + '</a>'; }).join(''); }
  /* ---------- search ---------- */
  function recent() { try { return JSON.parse(localStorage.getItem('e4recent')) || []; } catch (e) { return []; } }
  function saveRecent(q) {
    q = (q || '').trim(); if (q.length < 2) return;
    var r = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q);
    try { localStorage.setItem('e4recent', JSON.stringify(r.slice(0, 5))); } catch (e) {}
  }
  function initSearch() {
    var input = $('#sq'), box = $('#sres'), form = $('#sform'), clr = $('#sclr'), sel = -1;
    var u = E.url.read(); if (PAGE === 'shop' && u.q) { input.value = u.q; clr.hidden = false; }
    var popular = ['Pokémon', 'One Piece', 'Magic', 'Lorcana'];
    var opts = function () { return $$('[role=option]', box); };
    var show = function (html) { box.innerHTML = html; box.hidden = false; input.setAttribute('aria-expanded', 'true'); sel = -1; input.removeAttribute('aria-activedescendant'); };
    var hide = function () { box.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1; input.removeAttribute('aria-activedescendant'); };
    var chipsPop = function () { return '<div class="chips" role="group" aria-label="Popular games">' + popular.map(function (g, i) { return '<a role="option" id="so-p' + i + '" href="' + L.shop({ game: [g] }) + '">' + esc(E.gameName(g)) + '</a>'; }).join('') + '</div>'; };
    function render() {
      var q = input.value.trim(); clr.hidden = !input.value;
      if (q.length < 2) {
        var r = recent();
        show((r.length ? '<div class="row"><h4>Recent searches</h4><button type="button" id="recClr">Clear</button></div><div class="rec" role="group" aria-label="Recent searches">' + r.map(function (x, i) { return '<a role="option" id="so-r' + i + '" href="' + L.shop({ q: x }) + '" data-q="' + esc(x) + '">' + I.hist + esc(x) + '</a>'; }).join('') + '</div>' : '') + '<h4>Popular games</h4>' + chipsPop());
        var rc = $('#recClr'); if (rc) rc.onclick = function (e) { e.stopPropagation(); try { localStorage.removeItem('e4recent'); } catch (x) {} render(); input.focus(); };
        return;
      }
      var res = E.search(q);
      if (!res.length) {
        show('<div class="none"><b>No results for “' + esc(q) + '”</b><p>Check the spelling, try a set name or card number, or pick a game.</p></div><h4>Popular games</h4>' + chipsPop() + '<a class="all" role="option" id="so-clr" href="#" data-clear>Clear search</a>');
        return;
      }
      var gc = {}, tc = {};
      res.forEach(function (p) { gc[p.game] = (gc[p.game] || 0) + 1; tc[p.type] = (tc[p.type] || 0) + 1; });
      var g = Object.keys(gc).sort(function (a, b) { return gc[b] - gc[a]; }).slice(0, 3), t = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 3);
      var chips = g.map(function (x, i) { return '<a role="option" id="so-g' + i + '" href="' + L.shop({ q: q, game: [x] }) + '">' + esc(E.gameName(x)) + '<span>' + gc[x] + '</span></a>'; }).concat(t.map(function (x, i) { return '<a role="option" id="so-t' + i + '" href="' + L.shop({ q: q, type: [x] }) + '">' + esc(typeName(x)) + '<span>' + tc[x] + '</span></a>'; }));
      show('<h4>Narrow it down</h4><div class="chips" role="group" aria-label="Games and types">' + chips.join('') + '</div><h4>Products</h4><div role="group" aria-label="Products">' +
        res.slice(0, 6).map(function (p, i) { var x = E.parse(p); return '<a class="hit" role="option" id="so-h' + i + '" href="' + L.product(p.h) + '"><img src="' + E.img(p.imgs[0], E.size(52)) + '" alt="" width="52" height="52" loading="lazy"><span class="t"><span>' + mark(p.title, q) + '</span><small>' + esc(p.type === 'Graded' ? p.grader + ' ' + p.grade + ' graded' : E.gameName(p.game) + ' ' + lowerType(p.type)) + (x.number ? ', #' + esc(x.number) : '') + '</small></span><b>' + money(p.price) + '</b></a>'; }).join('') +
        '</div><a class="all" role="option" id="so-all" href="' + L.shop({ q: q }) + '"><span>See all ' + res.length.toLocaleString() + ' results</span></a>');
    }
    input.addEventListener('input', debounce(render, 70));
    input.addEventListener('focus', render);
    input.addEventListener('keydown', function (e) {
      var o = opts();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (box.hidden) render();
        o = opts(); if (!o.length) return;
        e.preventDefault();
        sel = e.key === 'ArrowDown' ? (sel + 1) % o.length : (sel <= 0 ? o.length - 1 : sel - 1);
        o.forEach(function (x, i) { x.setAttribute('aria-selected', i === sel); });
        input.setAttribute('aria-activedescendant', o[sel].id);
        o[sel].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && sel > -1 && o[sel]) {
        e.preventDefault(); o[sel].click();
      } else if (e.key === 'Escape') {
        if (!box.hidden) { e.stopPropagation(); hide(); }
        else if (input.value) { input.value = ''; clr.hidden = true; }
      }
    });
    box.addEventListener('mousedown', function (e) { if (e.target.closest('a,button')) e.preventDefault(); });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      if (a.hasAttribute('data-clear')) { e.preventDefault(); input.value = ''; render(); input.focus(); return; }
      saveRecent(a.getAttribute('data-q') || input.value);
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) { input.focus(); render(); return; }
      saveRecent(q); hide();
      if (PAGE === 'shop' && window.__shopSearch) window.__shopSearch(q);
      else location.href = L.shop({ q: q });
    });
    clr.addEventListener('click', function () { input.value = ''; clr.hidden = true; input.focus(); render(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('#sbox')) hide(); });
    input.addEventListener('blur', function () { setTimeout(function () { if (!$('#sbox').contains(document.activeElement)) hide(); }, 120); });
  }

  /* ---------- wire chrome ---------- */
  function initChrome() {
    renderChrome();
    $('#menuBtn').onclick = function () { open($('#menuPanel'), this); };
    $('#cartBtn').onclick = function () { renderCartDrawer(); open($('#cartPanel'), this); };
    $('#scrim').onclick = function () { close(); };
    $$('[data-close]').forEach(function (b) { b.onclick = function () { close(); }; });
    document.addEventListener('keydown', function (e) {
      trap(e);
      if (e.key === 'Escape') {
        if (openPanel) close();
        else if (!$('#rpop').hidden) { $('#rpop').hidden = true; $('#reward').setAttribute('aria-expanded', 'false'); $('#reward').focus(); }
      }
    });
    cartLineClicks($('#cartBody'));
    $('#cartFoot').addEventListener('click', function (e) { if (e.target.closest('[data-checkout]')) $('#coNote').hidden = false; });
    document.addEventListener('e4:cart', function () {
      cartBadge();
      if (openPanel && openPanel.id === 'cartPanel') renderCartDrawer();
      $$('.pc.gr [data-add]').forEach(function (b) { var inC = E.cart.qty(b.getAttribute('data-add')) > 0; if (!b.classList.contains('ok')) { b.disabled = inC; b.textContent = inC ? 'In cart' : 'Add to cart'; } });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (b) { e.preventDefault(); addToCart(b.getAttribute('data-add'), 1, b); return; }
      var m = e.target.closest('[data-mock]');
      if (m) { e.preventDefault(); toast({ title: 'Mockup', sub: m.getAttribute('data-mock'), ms: 4200 }); }
    });
    var rw = $('#reward'), rp = $('#rpop');
    rw.onclick = function () { rp.hidden = !rp.hidden; rw.setAttribute('aria-expanded', !rp.hidden); if (!rp.hidden) $('.x', rp).focus(); };
    $('.x', rp).onclick = function () { rp.hidden = true; rw.setAttribute('aria-expanded', 'false'); rw.focus(); };
    $('#signup').addEventListener('submit', function (e) {
      e.preventDefault(); var v = $('#em').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { $('#em').setAttribute('aria-invalid', 'true'); $('#em').focus(); toast({ title: 'Check your email address', sub: 'It should look like name@example.com.' }); return; }
      this.outerHTML = '<p class="ok" role="status">Thanks, you\'re on the list. Mockup: nothing was sent.</p>';
    });
    initSearch(); cartBadge();
    var setStick = function () { var hw = $('#hwrap'); if (hw) { var hh = Math.round(hw.getBoundingClientRect().height); document.documentElement.style.setProperty('--stick', (hh + 16) + 'px'); document.documentElement.style.setProperty('--hh', hh + 'px'); } };
    setStick(); addEventListener('resize', debounce(setStick, 100));
  }

  /* =========================================================
     PAGES
     ========================================================= */
  var pages = {};

  function crumbs(list) {
    return '<nav aria-label="Breadcrumb"><ol class="crumbs">' + list.map(function (c, i) { return '<li>' + (i < list.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>') + '</li>'; }).join('') + '</ol></nav>';
  }

  /* rows: horizontal shelves with scroll buttons */
  function initRows() {
    $$('.srow').forEach(function (sec) {
      var tr = $('.track', sec), b = $$('.sb', sec);
      if (!tr || b.length < 2) return;
      var sync = function () { b[0].disabled = tr.scrollLeft < 8; b[1].disabled = tr.scrollLeft + tr.clientWidth > tr.scrollWidth - 8; };
      b.forEach(function (x) { x.onclick = function () { tr.scrollBy({ left: +x.getAttribute('data-dir') * tr.clientWidth * 0.85, behavior: RM ? 'auto' : 'smooth' }); }; });
      tr.addEventListener('scroll', debounce(sync, 60), { passive: true });
      addEventListener('resize', debounce(sync, 120));
      sync();
    });
  }

  /* ---------------- HOME: the glass case ---------------- */
  var CUT = {
    dri_box: ['destined-rivals-booster-box-sv10-destined-rivals-dri', 0.73, 1],
    pre_etb: ['prismatic-evolutions-elite-trainer-box-sv-prismatic-evolutions-pre-1', 1.05, 0.8],
    meg_pc: ['mega-evolution-pokemon-center-elite-trainer-box-exclusive-mega-lucario-me01-mega-evolution-meg-1', 1.057, 0.8],
    mcx_upc: ['mega-charizard-x-ex-ultra-premium-collection-miscellaneous-cards-products-mcap', 1.418, 0.7],
    abyss: ['abyss-eye-booster-box-m5-abyss-eye-m5', 0.853, 0.9],
    op_her: ['gift-collection-one-piece-heroines-set-one-piece-promotion-cards-op-pr', 0.943, 0.95],
    lor_hyp: ['disney-lorcana-hyperia-city-booster-box-hyperia-city-14', 1.15, 0.78],
    mtg_ava: ['avatar-the-last-airbender-play-booster-display-avatar-the-last-airbender-tla', 1.138, 0.8],
    rb_rad: ['radiance-booster-display-radiance-rad', 0.759, 1],
    sw_hw: ['homeworlds-carbonite-edition-booster-display-homeworlds-hmw', 0.678, 1],
    ua_jjk: ['jujutsu-kaisen-booster-box-ue03bt-jujutsu-kaisen-ue03bt', 0.796, 0.95]
  };
  /* one sealed cutout per game for the aisle, the shop header case and graded posters: [file, source width, aspect] */
  var GCUT = {
    'Pokémon': ['po_etb', 839, 1.049], 'Warhammer 40k': ['w40k', 529, 0.775], 'Magic': ['mtg_ava', 956, 1.138], 'Japanese Pokémon': ['abyss', 852, 0.852],
    'One Piece': ['op_her', 940, 0.944], 'Malediction': ['mal', 549, 1.111], 'Lorcana': ['lor_hyp', 891, 1.15], 'StarCraft': ['sc', 575, 0.817],
    'Star Wars': ['sw_hw', 678, 0.678], 'Warhammer AoS': ['aos', 375, 0.688], 'Union Arena': ['ua_jjk', 771, 0.796], 'BattleTech': ['bt', 1200, 1.281],
    'Yu-Gi-Oh!': ['ygo', 990, 1.073], 'Grand Archive': ['ga', 998, 1.459], 'Riftbound': ['rb_rad', 752, 0.76], 'Gundam': ['gun', 674, 0.675]
  };
  /* widest a cutout may be drawn (CSS px) and stay sharp on this screen; zoom covers any extra scale-up */
  var cutMax = function (w, zoom) { return Math.floor(w / Math.max(1, devicePixelRatio || 1) / (zoom || 1)); };
  /* the front of one game's glass case: back wall, top light, glass shelf, the box */
  function gcaseBox(g, zoom) {
    var c = GCUT[g];
    return '<span class="gc-box"><span class="gc-led" aria-hidden="true"></span>' +
      '<img src="../assets/hero/' + c[0] + '.webp" alt="" width="' + Math.round(c[2] * 300) + '" height="300" loading="lazy" decoding="async" style="--mw:' + cutMax(c[1], zoom) + 'px">' +
      '<span class="gc-shelf" aria-hidden="true"></span></span>';
  }

  /* product poster: the item's own photo as a backlit navy and violet print behind the case.
     Graded slabs are never blown up: they get their game's sealed cutout and logo instead. */
  var GLOGO = {
    'Pokémon': 'pokemon-logo-png_c057f478-01d0-40b2-8948-2be5509a6cac.webp?v=1749671501', 'Japanese Pokémon': 'pokemon-logo-png_c057f478-01d0-40b2-8948-2be5509a6cac.webp?v=1749671501',
    'One Piece': 'One-Piece-Logo.png?v=1764127748', 'Lorcana': '800px-Disney_Lorcana_TCG_Logo_transparent.png?v=1749828004', 'Magic': 'Magic-The-Gathering-Logo-1993.png?v=1749672860'
  };
  /* gradient map: shadows navy, midtones violet, a thin cyan highlight, and white photo backgrounds back to navy */
  var DUO = '<svg class="pst-defs" width="0" height="0" focusable="false"><filter id="e4duo" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>' +
    '<feFuncR type="table" tableValues=".020 .055 .110 .188 .282 .392 .490 .580 .510 .392 .420 .043"/><feFuncG type="table" tableValues=".051 .047 .051 .055 .063 .063 .063 .063 .118 .353 .875 .094"/><feFuncB type="table" tableValues=".184 .275 .384 .510 .647 .784 .902 .976 .941 .922 .953 .275"/>' +
    '</feComponentTransfer></filter></svg>';
  function buildPoster(p, slab, main) {
    var c = GCUT[p.game], art;
    if (slab) {
      art = (c ? '<img class="pst-cut" src="../assets/hero/' + c[0] + '.webp" alt="" decoding="async">' : '') +
        (GLOGO[p.game] ? '<img class="pst-logo" src="https://cdn.shopify.com/s/files/1/0676/8918/5437/collections/' + GLOGO[p.game] + '&width=600" alt="" decoding="async">' : '');
    } else {
      art = main ? '<img class="pst-img" src="' + E.img(main, 600) + '" alt="" decoding="async">' : '';
    }
    $('#main').insertAdjacentHTML('afterbegin', '<div class="poster' + (slab ? ' slab' : '') + '" id="poster" aria-hidden="true">' + DUO + art + '<b class="pst-t">' + esc(E.gameName(p.game)) + '</b></div>');
    document.body.classList.add('has-poster');
    var ps = $('#poster');
    var size = function () {
      var pdp = $('.pdp'), stage = $('#cvStage'), buy = $('#buy'); if (!pdp || !stage || !buy) return;
      var hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 126;
      var top = $('#main').getBoundingClientRect().top;
      /* the case view (with its thumbnail shelf) is sticky, so measure where it sits at rest, not where it is now */
      var cv = $('#cview'), stBottom = pdp.getBoundingClientRect().top + parseFloat(getComputedStyle(pdp).paddingTop) + (cv ? cv.offsetHeight : stage.offsetHeight);
      var bottom = innerWidth > 1100 ? Math.max(stBottom, buy.getBoundingClientRect().bottom) + Math.min(150, Math.max(96, innerWidth * 0.08)) : stBottom + 36;
      ps.style.height = Math.round(bottom - top + hh) + 'px';
    };
    size();
    addEventListener('resize', debounce(size, 120));
    addEventListener('load', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  }

  /* the aisle: wide screens walk forward through the cases as you scroll (CSS scroll timeline where supported,
     else this sets --p); phones and reduced motion get a grid of lit cases */
  function initAisle(LV) {
    var sec = $('#aisle'); if (!sec) return;
    var cases = $$('.gc', sec), idx = $$('.ai-idx li', sec);
    var flyMQ = matchMedia('(min-width: 1000px) and (min-height: 620px)');
    var CSSDRIVE = false; /* JS drives --p so the walk can hold at each pair of cases */
    var raf = 0, io = null, fly = false;
    var prog = function () { var r = sec.getBoundingClientRect(), span = r.height - innerHeight, p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) * (LV - 1) : 0, l = Math.floor(p), f = Math.min(1, Math.max(0, (p - l - 0.3) / 0.4)); return l >= LV - 1 ? LV - 1 : l + f * f * (3 - 2 * f); };
    function paint() {
      raf = 0;
      var p = prog(), cur = Math.min(LV - 1, Math.ceil(p - 0.28));
      if (!CSSDRIVE) sec.style.setProperty('--p', p.toFixed(4));
      cases.forEach(function (c, i) { var l = Math.floor(i / 2); c.classList.toggle('gone', p - l > 0.28 || l - p > 4.2); });
      idx.forEach(function (li) { li.classList.toggle('on', Math.floor(+li.getAttribute('data-i') / 2) === cur); });
    }
    var goLevel = function (l, smooth) { var r = sec.getBoundingClientRect(), span = r.height - innerHeight; scrollTo({ top: Math.round(scrollY + r.top + span * (l / Math.max(1, LV - 1))), behavior: smooth ? 'smooth' : 'instant' }); };
    /* tall screens (1920, 2560) get bigger cases so the aisle fills its stage */
    var scaleK = function () { var v = $('.ai-view', sec), vw = v && v.clientWidth > 300 ? v.clientWidth : 920; sec.style.setProperty('--k', Math.max(1, Math.min(1.55, innerHeight / 900, vw / 1180)).toFixed(3)); };
    function setMode() {
      fly = flyMQ.matches && !RM;
      var lead = $('.ai-copy>p', sec); lead.textContent = lead.textContent.replace(/ (Scroll to walk past them, or pick a case|Pick a case to shop that game)\.$/, fly ? ' Scroll to walk past them, or pick a case.' : ' Pick a case to shop that game.');
      sec.classList.toggle('fly', fly);
      sec.classList.toggle('css', fly && CSSDRIVE);
      scaleK();
      if (modeFns) modeFns.forEach(function (f) { f(); });
      if (io) { io.disconnect(); io = null; }
      if (fly) { cases.forEach(function (c) { c.classList.remove('lit'); }); paint(); return; }
      sec.style.removeProperty('--p');
      cases.forEach(function (c) { c.classList.remove('gone'); });
      if (RM || !('IntersectionObserver' in window)) { cases.forEach(function (c) { c.classList.add('lit'); }); return; }
      /* each case lifts and lights as it reaches the middle of the screen */
      io = new IntersectionObserver(function (en) { en.forEach(function (e) { e.target.classList.toggle('lit', e.isIntersecting); }); }, { rootMargin: '-35% 0px -35% 0px' });
      cases.forEach(function (c) { io.observe(c); });
    }
    cases.forEach(function (c, i) {
      c.addEventListener('focus', function () { if (fly && Math.abs(prog() - Math.floor(i / 2)) > 0.15) goLevel(Math.floor(i / 2)); });
      c.addEventListener('keydown', function (e) {
        var k = e.key, n = (k === 'ArrowRight' || k === 'ArrowDown') ? i + 1 : (k === 'ArrowLeft' || k === 'ArrowUp') ? i - 1 : k === 'Home' ? 0 : k === 'End' ? cases.length - 1 : null;
        if (n === null) return;
        e.preventDefault();
        n = Math.max(0, Math.min(cases.length - 1, n));
        cases[n].focus({ preventScroll: true });
        if (fly && Math.abs(prog() - Math.floor(n / 2)) > 0.15) goLevel(Math.floor(n / 2));
      });
    });
    idx.forEach(function (li) { li.addEventListener('click', function () { goLevel(Math.floor(+li.getAttribute('data-i') / 2), true); }); });
    var modeFns = [];
    sec.__go = function (l) { if (fly && Math.abs(prog() - l) > 0.15) goLevel(l); };
    sec.__onMode = function (fn) { modeFns.push(fn); };
    addEventListener('scroll', function () { if (fly && !raf) raf = requestAnimationFrame(paint); }, { passive: true });
    addEventListener('resize', function () { scaleK(); if (fly && !raf) raf = requestAnimationFrame(paint); });
    scaleK();
    if (flyMQ.addEventListener) flyMQ.addEventListener('change', setMode);
    setMode();
  }

  pages.home = function () {
    var seen = {};
    var take = function (p) { seen[p.h] = 1; seen[E.lineKey(p)] = 1; };
    var small = {}; (window.V2SMALL || []).forEach(function (h) { small[h] = 1; });
    var fresh = function (p) { return !seen[p.h] && !seen[E.lineKey(p)] && !small[p.h]; };

    /* hero case: three glass shelves, one game each, real cut-outs */
    var SH = [
      { g: 'Pokémon', games: ['Pokémon', 'Japanese Pokémon'], cut: ['dri_box', 'pre_etb', 'meg_pc', 'mcx_upc', 'abyss'] },
      { g: 'One Piece', games: ['One Piece'], cut: ['op_her'], fill: 2 },
      { g: 'Lorcana', games: ['Lorcana'], cut: ['lor_hyp'], fill: 2 }
    ];
    /* store photos with a SAMPLE watermark: keep them off the hero shelves */
    var NOHERO = ['one-piece-premium-card-collection-flame-flame-fruit-coliseum-edition'];
    var sealedOf = function (games) { return E.all.filter(function (p) { return games.indexOf(p.game) > -1 && p.type === 'Sealed'; }); };
    var itemHTML = function (p, src, ar, scale, cutout, eager) {
      var lab = E.short(p) + ', ' + money(p.price);
      return '<a class="it' + (cutout ? '' : ' ph') + '" href="' + L.product(p.h) + '" style="--ar:' + ar.toFixed(3) + ';--s:' + scale + '" aria-label="' + esc(lab) + '">' +
        '<span class="obj"><img class="p" src="' + src + '" alt="" width="' + Math.round(ar * 380) + '" height="380"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"><img class="r" src="' + src + '" alt="" aria-hidden="true" width="' + Math.round(ar * 380) + '" height="380"' + (eager ? '' : ' loading="lazy"') + ' decoding="async"></span>' +
        '<span class="pt" aria-hidden="true"><small>' + esc(E.short(p)) + '</small><b>' + money(p.price) + '</b></span></a>';
    };
    $('#shelves').innerHTML = SH.map(function (s, si) {
      var items = s.cut.map(function (k) { var d = CUT[k], p = E.get(d[0]); if (!p) return ''; take(p); return itemHTML(p, '../assets/hero/' + k + '.webp', d[1], d[2], true, true); }).join('');
      if (s.fill) {
        E.distinct(E.sort(sealedOf(s.games).filter(fresh).filter(function (p) { return NOHERO.indexOf(p.h) < 0; }), 'high'), s.fill).forEach(function (p) { take(p); items += itemHTML(p, E.img(p.imgs[0], E.size(200)), 1, 0.92, false, true); });
      }
      var n = sealedOf(s.games).length;
      return '<div class="shelf" data-n="' + si + '"><div class="slab" aria-hidden="true"></div><div class="items">' + items + '</div>' +
        '<a class="plate" href="' + L.shop({ game: s.games, type: ['Sealed'] }) + '">' + esc(s.g) + '<span>' + n + ' sealed</span></a></div>';
    }).join('');
    var h = E.hours();
    $('#caseNote').innerHTML = '<i class="' + (h.open ? 'on' : '') + '" aria-hidden="true"></i>' + esc(h.open ? 'Open today until ' + h.closesAt + '.' : h.text + '.') + ' Pickup is usually ready in 24 hours.';

    /* light sweep follows the scroll (no loop) */
    var cab = $('#cabinet'), hero = $('#case');
    if (!RM && cab) {
      var raf = 0, sweep = function () {
        raf = 0;
        var r = hero.getBoundingClientRect(), pr = Math.min(1, Math.max(0, (-r.top + innerHeight * 0.15) / (r.height + innerHeight * 0.3)));
        cab.style.setProperty('--sw', (pr * 420 - 120).toFixed(1) + '%');
      };
      addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(sweep); }, { passive: true });
      sweep();
    }

    /* the shelves below: rows with scroll buttons */
    /* take one from each game in turn so one game does not fill the row */
    var mix = function (list) { var by = {}, order = []; list.forEach(function (p) { if (!by[p.game]) { by[p.game] = []; order.push(p.game); } by[p.game].push(p); }); var out = [], i = 0, more = true; while (more) { more = false; order.forEach(function (g) { if (by[g][i]) { out.push(by[g][i]); more = true; } }); i++; } return out; };
    var ROWS = [
      { id: 'pk', t: 'Pokémon shelf', sub: 'Booster boxes, Elite Trainer Boxes and Japanese sets.', list: E.sort(sealedOf(['Pokémon', 'Japanese Pokémon']), 'new'), all: L.shop({ game: ['Pokémon', 'Japanese Pokémon'], type: ['Sealed'] }), lab: 'Shop sealed Pokémon' },
      { id: 'op', cls: 'tn', t: 'One Piece shelf', sub: 'Boxes, starter decks and singles for Thursday league.', list: E.sort(E.all.filter(function (p) { return p.game === 'One Piece'; }), 'new'), all: L.shop({ game: ['One Piece'] }), lab: 'Shop One Piece' },
      { id: 'sg', t: 'Singles case', sub: 'Raw singles, highest price first.', list: E.sort(E.all.filter(function (p) { return p.type === 'Singles'; }), 'high'), all: L.shop({ type: ['Singles'] }), lab: 'Shop singles' },
      { id: 'gr', cls: 'dk', t: 'Graded case', sub: 'PSA, CGC, TAG and BGS slabs, highest price first.', list: E.sort(E.all.filter(function (p) { return p.type === 'Graded'; }), 'high'), all: L.shop({ type: ['Graded'] }), lab: 'Shop graded' },
      { id: 'tt', t: 'Tabletop shelf', sub: 'Warhammer, Malediction, StarCraft, BattleTech and more.', list: mix(E.sort(E.all.filter(function (p) { return p.type === 'Tabletop'; }), 'new')), all: L.shop({ type: ['Tabletop'] }), lab: 'Shop tabletop' }
    ];
    /* One Piece league night: say it only if the calendar has it */
    var opEv = E.events(E.todayISO(), E.addDays(E.todayISO(), 13), 'OP')[0];
    ROWS[1].sub = opEv ? 'Boxes, starter decks and singles. Next One Piece night: ' + DOW[dObj(opEv.day).getDay()] + ' ' + opEv.time + '.' : 'Boxes, starter decks and singles.';
    $('#rows').innerHTML = ROWS.map(function (r) {
      var picks = E.distinct(r.list.filter(fresh), 12);
      picks.forEach(take);
      return '<section class="srow' + (r.cls ? ' ' + r.cls : '') + '" aria-labelledby="h-' + r.id + '"><div class="rhead wrap"><div><h2 id="h-' + r.id + '">' + esc(r.t) + '</h2><p>' + esc(r.sub) + '</p></div>' +
        '<div class="rtools"><a class="more" href="' + r.all + '">' + esc(r.lab) + '<span>' + r.list.length + '</span></a><button class="sb" type="button" data-dir="-1" aria-label="Scroll ' + esc(r.t) + ' left" disabled>' + I.left + '</button><button class="sb" type="button" data-dir="1" aria-label="Scroll ' + esc(r.t) + ' right">' + I.right + '</button></div></div>' +
        '<div class="track" tabindex="-1"><div class="rail">' + picks.map(function (p) { return card(p, { w: 240 }); }).join('') + '</div></div></section>';
    }).join('');
    initRows();

    /* the aisle: one lit glass case per game, Pokémon first, then by live count */
    var gc = E.countBy('game');
    var aisle = Object.keys(gc).filter(function (g) { return GCUT[g]; }).sort(function (a, b) { return (b === 'Pokémon') - (a === 'Pokémon') || gc[b] - gc[a]; }).slice(0, 12);
    var rest = Object.keys(gc).filter(function (g) { return aisle.indexOf(g) < 0; }).sort(function (a, b) { return (a === 'Other') - (b === 'Other') || gc[b] - gc[a]; });
    var LV = Math.ceil(aisle.length / 2);
    var aisleHTML = '<section class="aisle" id="aisle" aria-labelledby="h-aisle" style="--lv:' + LV + '"><div class="ai-pin"><div class="ai-in wrap">' +
      '<div class="ai-copy"><h2 id="h-aisle">Walk the aisle</h2><p>The ' + aisle.length + ' games we carry the most, one glass case each. Scroll to walk past them, or pick a case.</p>' +
      '<ol class="ai-idx" aria-hidden="true">' + aisle.map(function (g, i) { return '<li data-i="' + i + '"><span>' + esc(E.gameName(g)) + '</span><b>' + gc[g] + '</b></li>'; }).join('') + '</ol>' +
      '<a class="ai-skip" href="#h-more">Skip the aisle</a></div>' +
      '<div class="ai-view"><div class="ai-world"><div class="ai-floor" aria-hidden="true"></div><div class="ai-end" aria-hidden="true"></div>' +
      aisle.map(function (g, i) {
        return '<a class="gc" href="' + L.shop({ game: [g] }) + '" data-game="' + esc(g) + '" data-i="' + i + '" style="--l:' + Math.floor(i / 2) + ';--s:' + (i % 2 ? 1 : -1) + '">' + gcaseBox(g, 1.3) +
          '<span class="gc-plate"><b>' + esc(E.gameName(g)) + '</b><span>' + gc[g] + ' in stock</span></span></a>';
      }).join('') + '</div></div></div></div></section>' +
      '<section class="more-g wrap" aria-labelledby="h-more"><h2 id="h-more" tabindex="-1">More games on the shelves</h2><div class="chips">' +
      rest.map(function (g) { return '<a class="pill" href="' + L.shop({ game: [g] }) + '">' + esc(E.gameName(g)) + '<span>' + gc[g] + '</span></a>'; }).join('') + '</div></section>';
    var firstRow = $('#rows .srow');
    if (firstRow) firstRow.insertAdjacentHTML('afterend', aisleHTML); else $('#rows').insertAdjacentHTML('afterbegin', aisleHTML);
    initAisle(LV);

    /* at the counter: next events from the shop calendar */
    var now = E.nowISO(), up = E.events(E.todayISO(), E.addDays(E.todayISO(), 10)).filter(function (e) { return e.start >= now.slice(0, 16) || (e.day === E.todayISO() && (e.endMin > e.min ? e.endMin : 1440) > (+now.slice(11, 13) * 60 + +now.slice(14, 16))); }).slice(0, 5);
    marquee($('#mq'));
    $('#counterEv').innerHTML = up.length ? up.map(function (e) {
      var c = gcol(e.tag), isT = e.day === E.todayISO();
      return '<li style="--g:' + c[0] + '"><time datetime="' + e.start + '"><b>' + (isT ? 'Today' : DOW[dObj(e.day).getDay()]) + '</b>' + esc(e.time) + '</time><span><b>' + esc(e.title) + '</b><small><i class="gd" aria-hidden="true"></i>' + esc(e.game) + '</small></span></li>';
    }).join('') : '<li class="none">No events on the calendar this week.</li>';
    $('#openb').className = 'openb' + (h.open ? '' : ' c');
    $('#openb').innerHTML = '<i></i>' + esc(h.text);
    $('#hoursDl').innerHTML = h.table.map(function (r) { return '<div' + (r[2] ? ' class="on"' : '') + '><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  };
  /* the marquee: coming events as lit cards in date order; each opens its sign-up link */
  function marquee(el) {
    if (!el) return;
    var now = E.nowISO().slice(0, 16), up = E.events(E.todayISO(), E.addDays(E.todayISO(), 21)).filter(function (e) { return e.start >= now; }).slice(0, 12);
    if (!up.length) { el.hidden = true; return; }
    var item = function (e, dup) {
      var c = gcol(e.tag), m = (e.note.match(/https?:\/\/(?:www\.)?melee\.gg\S*/i) || [])[0], d = dObj(e.day), isT = e.day === E.todayISO();
      var when = (isT ? 'Today' : DOW[d.getDay()] + ' ' + (d.getMonth() + 1) + '/' + d.getDate()) + ', ' + e.time;
      var href = m ? m.replace(/[).,]+$/, '') : 'events.html?view=list';
      return '<li style="--g:' + c[0] + '"><a href="' + esc(href) + '"' + (m ? ' target="_blank" rel="noopener"' : '') + (dup ? ' tabindex="-1"' : '') + '><time datetime="' + e.start + '">' + esc(when) + '</time><b>' + esc(e.title) + '</b><span>' + esc(e.game) + (m ? ' · Sign up on melee.gg' : '') + '</span></a></li>';
    };
    var one = up.map(function (e) { return item(e, false); }).join(''), two = up.map(function (e) { return item(e, true); }).join('');
    el.innerHTML = '<div class="mq-track" style="--n:' + up.length + '"><ul class="mq-list">' + one + '</ul><ul class="mq-list" aria-hidden="true">' + two + '</ul></div>';
  }
  /* ---------------- SHOP ---------------- */
  pages.shop = function () {
    var PER = 24, st = E.url.read(), sheet = $('#filters');
    var isOpen = { game: true, type: true, grader: true, price: true }, showAllGames = false;
    var mq = matchMedia('(max-width:900px)');
    $('#sortD').innerHTML = E.SORTS.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('');
    function title(s) {
      if (s.q) return 'Results for “' + s.q + '”';
      var g = s.game || [], t = s.type || [], r = s.grader || [];
      if (t.length === 1 && t[0] === 'Graded' && r.length === 1 && !g.length) return r[0] + ' graded cards';
      if (g.length === 1 && t.length === 1) return E.gameName(g[0]) + ' ' + lowerType(t[0]);
      if (g.length === 1 && !t.length) return E.gameName(g[0]);
      if (t.length === 1 && !g.length) return typeName(t[0]);
      if (g.length > 1 && t.length === 1) return typeName(t[0]) + ': ' + g.map(E.gameName).join(', ');
      return 'Shop all';
    }
    function groupHTML(key, label, vals, counts) {
      var sel = st[key] || [], items = vals, more = '';
      if (key === 'game' && !showAllGames && vals.length > 9) {
        items = vals.slice(0, 8);
        sel.forEach(function (v) { if (items.indexOf(v) < 0) items.push(v); });
        more = '<button type="button" class="moreb" data-more>Show all ' + vals.length + ' games</button>';
      }
      return '<div class="fg"><button type="button" aria-expanded="' + isOpen[key] + '" aria-controls="fg-' + key + '" data-tog="' + key + '">' + label + '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4"/></svg></button><ul id="fg-' + key + '"' + (isOpen[key] ? '' : ' hidden') + '>' +
        items.map(function (v) {
          var val = Array.isArray(v) ? v[0] : v, lab = Array.isArray(v) ? v[1] : (key === 'game' ? E.gameName(v) : key === 'type' ? typeName(v) : v);
          var c = counts[val] || 0, on = sel.indexOf(val) > -1, dis = !c && !on;
          return '<li><label' + (dis ? ' class="dis"' : '') + '><input type="checkbox" data-k="' + key + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span>' + esc(lab) + '</span><small>' + c + '</small></label></li>';
        }).join('') + '</ul>' + more + '</div>';
    }
    function render(push) {
      var r = E.filter(st), f = r.facets, n = r.list.length, pages = Math.max(1, Math.ceil(n / PER));
      if (st.page > pages) st.page = pages;
      var T = title(st);
      document.title = T + ' | Elite 4 Trading Cards (mockup V2)';
      var base = [['Home', 'index.html'], ['Shop all', 'shop.html']];
      if (T !== 'Shop all') base.push([T, '#']);
      /* one game picked: the header becomes the front of that game's case from the home aisle */
      var oneG = !st.q && (st.game || []).length === 1 && GCUT[st.game[0]] ? st.game[0] : '';
      $('#band').parentNode.classList.toggle('gcase', !!oneG);
      $('#band').innerHTML = '<div class="btxt">' + crumbs(base) + '<h1>' + esc(T) + '</h1><p>' + (st.q ? n.toLocaleString() + ' ' + (n === 1 ? 'product matches' : 'products match') + ' your search.' : n.toLocaleString() + ' in stock.') + ' Order online for pickup in Gibsonia or shipping.</p></div>' +
        (oneG ? '<div class="bcase" aria-hidden="true">' + gcaseBox(oneG) + '</div>' : '');
      var gameVals = Object.keys(E.countBy('game')).sort(function (a, b) { return (f.game[b] || 0) - (f.game[a] || 0) || a.localeCompare(b); });
      var body = groupHTML('type', 'Type', E.TYPES.filter(function (t) { return f.type[t] || (st.type || []).indexOf(t) > -1; }), f.type) +
        groupHTML('game', 'Game', gameVals.filter(function (g) { return f.game[g] || (st.game || []).indexOf(g) > -1; }), f.game) +
        (f.showGrader ? groupHTML('grader', 'Grader', E.GRADERS, f.grader) : '') +
        groupHTML('price', 'Price', E.PRICES.map(function (p) { return [p[0], p[1]]; }), f.price);
      var sortM = '<div class="fg mob"' + (mq.matches ? '' : ' hidden') + '><label class="flab" for="sortM">Sort by</label><select id="sortM" class="sel">' + E.SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (st.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>';
      $('#fbody').innerHTML = sortM + body;
      $('#sheetN').textContent = 'Show ' + n.toLocaleString() + ' ' + (n === 1 ? 'result' : 'results');
      /* applied pills, shown once */
      var pills = [];
      if (st.q) pills.push(['q', st.q, 'Search: ' + st.q]);
      ['type', 'game', 'grader', 'price'].forEach(function (k) { (st[k] || []).forEach(function (v) { var lab = k === 'price' ? (E.PRICES.filter(function (p) { return p[0] === v; })[0] || [0, v])[1] : k === 'game' ? E.gameName(v) : k === 'type' ? typeName(v) : v; pills.push([k, v, lab]); }); });
      $('#applied').innerHTML = pills.map(function (p) { return '<button type="button" data-rm-k="' + p[0] + '" data-rm-v="' + esc(p[1]) + '" aria-label="Remove ' + esc(p[2]) + '">' + esc(p[2]) + I.x + '</button>'; }).join('') + (pills.length > 1 ? '<button type="button" class="clear" data-clearall>Clear all</button>' : '');
      $('#fcount').textContent = pills.length ? pills.length : '';
      $('#cnt').innerHTML = n ? 'Showing <b>' + ((st.page - 1) * PER + 1) + '</b> to <b>' + Math.min(n, st.page * PER) + '</b> of <b>' + n.toLocaleString() + '</b>' : '<b>0</b> products';
      $('#sortD').value = st.sort;
      var grid = $('#grid');
      if (!n) {
        var last = pills[pills.length - 1];
        grid.className = '';
        grid.innerHTML = '<div class="empty"><b>' + (st.q && pills.length === 1 ? 'No results for “' + esc(st.q) + '”' : 'No products match') + '</b><p>' + (pills.length > 1 ? 'Try removing a filter. ' : '') + 'Check the spelling, or start from a game below.</p><div class="acts">' +
          (last && pills.length > 1 ? '<button class="btn" type="button" data-rm-k="' + last[0] + '" data-rm-v="' + esc(last[1]) + '">Remove “' + esc(last[2]) + '”</button>' : '') +
          '<button class="btn' + (pills.length > 1 ? ' line' : '') + '" type="button" data-clearall>Clear all</button></div><div class="chips">' + popularChips() + '</div></div>';
        $('#pager').innerHTML = ''; $('#showing').textContent = '';
      } else {
        grid.className = 'grid';
        grid.innerHTML = r.list.slice((st.page - 1) * PER, st.page * PER).map(function (p, i) { return card(p, { w: 260, eager: i < 8, q: st.q }); }).join('');
        var ph = '';
        if (pages > 1) {
          var a = function (pg, lab, cur, aria) { var hh = E.url.href(Object.assign({}, st, { page: pg }), 'shop.html'); return cur ? '<span aria-current="page">' + lab + '</span>' : '<a href="' + hh + '" data-page="' + pg + '"' + (aria ? ' aria-label="' + aria + '"' : '') + '>' + lab + '</a>'; };
          ph += st.page > 1 ? a(st.page - 1, '‹', false, 'Previous page') : '<span class="dis" aria-hidden="true">‹</span>';
          var nums = [1, st.page - 1, st.page, st.page + 1, pages].filter(function (x, i, arr) { return x >= 1 && x <= pages && arr.indexOf(x) === i; }).sort(function (x, y) { return x - y; });
          nums.forEach(function (x, i) { if (i && x - nums[i - 1] > 1) ph += '<span aria-hidden="true">…</span>'; ph += a(x, x, x === st.page, 'Page ' + x); });
          ph += st.page < pages ? a(st.page + 1, '›', false, 'Next page') : '<span class="dis" aria-hidden="true">›</span>';
        }
        $('#pager').innerHTML = ph;
        $('#showing').textContent = pages > 1 ? 'Page ' + st.page + ' of ' + pages : '';
      }
      if (push) E.url.write(st, push === 'replace');
      var act = (!st.q && st.type && st.type.length === 1 && ({ Singles: 'Singles', Sealed: 'Sealed', Graded: 'Graded' })[st.type[0]]) || 'Shop all';
      $$('.nrow a').forEach(function (a) { if (a.textContent === act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
    function toTop() { var stick = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--stick'), 10) || 150; var y = $('#results').getBoundingClientRect().top + scrollY - stick; if (scrollY > y) scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); }
    function dropGraderIfHidden() { if (st.grader && !E.filter(st).facets.showGrader) delete st.grader; }
    sheet.addEventListener('change', function (e) {
      var c = e.target;
      if (c.id === 'sortM') { st.sort = c.value; st.page = 1; render(true); return; }
      var k = c.getAttribute('data-k'); if (!k) return;
      var arr = (st[k] || []).slice(), i = arr.indexOf(c.value);
      if (c.checked && i < 0) arr.push(c.value); if (!c.checked && i > -1) arr.splice(i, 1);
      if (arr.length) st[k] = arr; else delete st[k];
      dropGraderIfHidden();
      st.page = 1; render(true);
      var again = $('input[data-k="' + k + '"][value="' + CSS.escape(c.value) + '"]', sheet); if (again) again.focus();
    });
    sheet.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tog]');
      if (t) { var k = t.getAttribute('data-tog'); isOpen[k] = !isOpen[k]; t.setAttribute('aria-expanded', isOpen[k]); $('#fg-' + k).hidden = !isOpen[k]; return; }
      if (e.target.closest('[data-more]')) { showAllGames = true; render(); var fi = $('#fg-game input:not([disabled])'); if (fi) fi.focus(); }
    });
    $('#sortD').addEventListener('change', function () { st.sort = this.value; st.page = 1; render(true); });
    document.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm-k]');
      if (rm) { var k = rm.getAttribute('data-rm-k'), v = rm.getAttribute('data-rm-v'); if (k === 'q') { delete st.q; $('#sq').value = ''; } else { st[k] = (st[k] || []).filter(function (x) { return x !== v; }); if (!st[k].length) delete st[k]; } dropGraderIfHidden(); st.page = 1; render(true); var f1 = $('#applied button') || $('#sortD'); f1.focus(); return; }
      if (e.target.closest('[data-clearall]')) { st = { sort: st.sort, page: 1 }; $('#sq').value = ''; render(true); $('#sortD').focus(); return; }
      var pg = e.target.closest('[data-page]');
      if (pg && pg.closest('#pager')) { e.preventDefault(); st.page = +pg.getAttribute('data-page'); render(true); toTop(); }
    });
    window.__shopSearch = function (q) { st = { q: q, sort: st.sort, page: 1 }; render(true); toTop(); };
    addEventListener('popstate', function () { st = E.url.read(); $('#sq').value = st.q || ''; render(); });
    /* phone sheet */
    var sb = $('#fopen');
    var setSheet = function (on) { sheet.classList.toggle('on', on); document.body.classList.toggle('lock', on); sb.setAttribute('aria-expanded', on); if (on) { sheet.removeAttribute('inert'); $('#fclose').focus(); } else { if (mq.matches) sheet.setAttribute('inert', ''); sb.focus(); } };
    sb.onclick = function () { setSheet(true); };
    $('#fclose').onclick = function () { setSheet(false); };
    $('#sheetN').onclick = function () { setSheet(false); toTop(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('on')) setSheet(false); });
    var syncMq = function () { if (mq.matches && !sheet.classList.contains('on')) sheet.setAttribute('inert', ''); else sheet.removeAttribute('inert'); if (!mq.matches && sheet.classList.contains('on')) { sheet.classList.remove('on'); document.body.classList.remove('lock'); } var m = $('#fbody .mob'); if (m) m.hidden = !mq.matches; };
    mq.addEventListener('change', syncMq);
    render(); syncMq();
  };

  /* ---------------- PRODUCT: the case view ---------------- */
  pages.product = function () {
    var h = new URLSearchParams(location.search).get('h'), p = E.get(h);
    var root = $('#pmain');
    if (!p) {
      document.title = 'Product not found | Elite 4 Trading Cards (mockup V2)';
      $('#band').innerHTML = crumbs([['Home', 'index.html'], ['Shop all', 'shop.html'], ['Not found', '#']]) + '<h1>Product not found</h1><p>This item may have sold, or the link is old.</p>';
      root.innerHTML = '<div class="wrap"><div class="nf"><div class="nfcase" aria-hidden="true"><span></span></div><h2>That spot in the case is empty</h2><p>Search the shop or start from a game.</p><form action="shop.html" role="search"><label class="sr" for="nfq">Search the shop</label><input id="nfq" name="q" type="search" placeholder="Search cards, boxes, games"><button class="btn" type="submit">Search</button></form><div class="chips">' + popularChips() + '</div></div></div>';
      return;
    }
    var x = E.parse(p), slab = p.type === 'Graded', imgs = p.imgs.length ? p.imgs : [''], idx = 0;
    document.title = p.title + ' | Elite 4 Trading Cards (mockup V2)';
    var sh = E.short(p);
    $('#band').innerHTML = crumbs([['Home', 'index.html'], [E.gameName(p.game), L.shop({ game: [p.game] })], [typeName(p.type), L.shop({ game: [p.game], type: [p.type] })], [sh.length > 48 ? sh.slice(0, 46) + '…' : sh, '#']]);
    var specs = [];
    if (x.kind === 'single') { if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.condition) specs.push(['Condition', x.condition]); }
    if (x.kind === 'graded') { specs.push(['Grader', p.grader]); specs.push(['Grade', p.grade]); if (x.name) specs.push(['Card', x.name]); if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.cert) specs.push(['Cert number', x.cert]); }
    if (x.kind === 'sealed') { if (x.format) specs.push(['Format', x.format]); if (x.code) specs.push(['Set code', x.code]); }
    if (x.lang) specs.push(['Language', x.lang]);
    specs.push(['Game', E.gameName(p.game)]);
    if (p.vendor && !/^Elite 4/i.test(p.vendor)) specs.push(['Publisher', p.vendor]);
    var body = E.plainBody(p).replace(/^Product Details\s*/i, '');
    if (E.fold(body).replace(/[^a-z0-9]/g, '') === E.fold(p.title).replace(/[^a-z0-9]/g, '')) body = '';
    var kick = '<a href="' + L.shop({ game: [p.game] }) + '">' + esc(E.gameName(p.game)) + '</a><a href="' + L.shop({ type: [p.type] }) + '">' + esc(typeName(p.type)) + '</a>' + (slab ? '<span class="g">' + esc(p.grader + ' ' + p.grade) + '</span>' : '') + (x.presale ? '<span>Presale</span>' : '') + (x.lang === 'Japanese' ? '<span>Japanese</span>' : '');
    var inCart = E.cart.qty(p.h);
    var rel = E.related(p, 8);
    var mw = function () { var s = $('#cvStage'); return s ? Math.min(560, s.clientWidth * 0.78) : Math.min(560, innerWidth * 0.8); };
    root.innerHTML = '<div class="wrap"><div class="pdp">' +
      /* signature: the case view */
      '<div class="cview' + (slab ? ' slabbed' : '') + (imgs.length > 1 ? '' : ' one') + '" id="cview">' +
      '<div class="cv-stage" id="cvStage"><div class="led" aria-hidden="true"></div>' +
      '<div class="cv-obj" id="cvObj" tabindex="0" role="button" aria-label="' + esc(FINE ? 'Zoom into photo' : 'Open photo full screen') + (imgs.length > 1 ? '. Arrow keys change photos.' : '') + '"><div class="tilt" id="cvTilt"><img class="m" id="mimg" src="' + E.img(imgs[0], E.size(mw())) + '" alt="' + esc(p.title) + '" width="560" height="560" fetchpriority="high"><img class="r" id="rimg" src="' + E.img(imgs[0], E.size(mw())) + '" alt="" aria-hidden="true" width="560" height="560"></div><div class="lens" id="lens" aria-hidden="true"></div></div>' +
      '<div class="cv-slab" aria-hidden="true"></div>' +
      (imgs.length > 1 ? '<button class="gn p" type="button" aria-label="Previous photo" data-step="-1">' + I.left + '</button><button class="gn n" type="button" aria-label="Next photo" data-step="1">' + I.right + '</button>' : '') +
      '<div class="cv-bar"><span class="cnt" id="gcnt" aria-live="polite">' + (imgs.length > 1 ? 'Photo 1 of ' + imgs.length : '') + '</span><span class="hint">' + (FINE ? 'Move to tilt. Click to zoom.' : 'Tap for full screen.') + '</span><button type="button" class="fs" id="fsBtn">' + I.zoom + 'Full screen</button></div>' +
      '<div class="sweep" aria-hidden="true"></div></div>' +
      (imgs.length > 1 ? '<div class="cv-lower" role="group" aria-label="Product photos"><div class="minis">' + imgs.map(function (im, i) { return '<button type="button" data-i="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + imgs.length + '" aria-current="' + (i === 0) + '"><img src="' + E.img(im, E.size(84)) + '" alt="" width="84" height="84"><img class="r" src="' + E.img(im, E.size(84)) + '" alt="" aria-hidden="true" width="84" height="84"></button>'; }).join('') + '</div><div class="lslab" aria-hidden="true"></div></div>' : '') +
      '</div>' +
      '<div class="info"><div class="kick">' + kick + '</div><h1>' + esc(p.title) + '</h1>' +
      '<div class="price"><b>' + money(p.price) + '</b>' + (p.compare > p.price ? '<s><span class="sr">was </span>' + money(p.compare) + '</s><span class="sale">Sale</span>' : '') + '</div>' +
      '<p class="stock"><i aria-hidden="true"></i>In stock</p>' +
      '<div class="buy" id="buy">' + (slab ? '' : '<span class="qty" role="group" aria-label="Quantity"><button type="button" id="qm" aria-label="Decrease quantity" disabled>−</button><input id="qv" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Quantity"><button type="button" id="qp" aria-label="Increase quantity">+</button></span>') +
      '<button class="btn" type="button" id="addMain"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button></div>' +
      (slab ? '<p class="onlyone">Graded cards are one of one, so the quantity is 1.' + (inCart ? ' <a class="link" href="cart.html">View cart</a>' : '') + '</p>' : '') +
      '<p class="spay">Pay in full or in installments with <b>Shop Pay</b> at checkout.</p>' +
      '<div class="pickup">' + I.store + '<div><b>Pickup available at Gibsonia</b><span>Usually ready in 24 hours. 5321 William Flinn Hwy, Suite 2.</span></div><a class="link" href="' + MAPS + '" target="_blank" rel="noopener">Directions</a></div>' +
      '<div class="ask"><a href="visit.html?ask=' + encodeURIComponent(p.title) + '#form">' + I.ask + 'Ask a question</a><button type="button" id="share">' + I.share + 'Copy link</button></div>' +
      '<dl class="specs">' + specs.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (body ? '<div class="desc"><h2>Description</h2><div class="body" id="dbody">' + esc(body) + '</div><button class="tog link" type="button" id="dtog" hidden>Read more</button></div>' : '') +
      '</div></div></div>' +
      (rel.length ? '<section class="srow" aria-labelledby="rel"><div class="rhead wrap"><div><h2 id="rel">You may also like</h2><p>More from the same shelf.</p></div><div class="rtools"><a class="more" href="' + L.shop({ game: [p.game], type: [p.type] }) + '">See more like this</a><button class="sb" type="button" data-dir="-1" aria-label="Scroll left" disabled>' + I.left + '</button><button class="sb" type="button" data-dir="1" aria-label="Scroll right">' + I.right + '</button></div></div><div class="track" tabindex="-1"><div class="rail">' + rel.map(function (q) { return card(q, { w: 240 }); }).join('') + '</div></div></section>' : '') +
      '<div class="sbar" id="sbar" aria-hidden="true"><div class="in wrap"><img src="' + E.img(imgs[0], E.size(52)) + '" alt="" width="52" height="52"><div class="t"><b>' + esc(p.title) + '</b><span>' + money(p.price) + '</span></div><button class="btn" type="button" id="addBar" tabindex="-1"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button></div></div>' +
      '<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden><div class="bar"><span id="lbc"></span><button class="x" type="button" id="lbx" aria-label="Close photo viewer">' + I.x + '</button></div><div class="stagez" id="lbs"><img id="lbi" alt=""></div><p class="hint">' + (FINE ? 'Scroll or press + and − to zoom. Drag to move. Arrow keys change photos.' : 'Pinch to zoom, drag to move, swipe to change photos.') + '</p></div>';

    buildPoster(p, slab, imgs[0]);

    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.title, image: imgs.filter(Boolean).map(function (i) { return E.img(i, 1200); }), offers: { '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock' } });
    document.head.appendChild(ld);
    initRows();

    /* case view: tilt on hover, click for a zoom lens, thumbnails on the lower shelf */
    var mimg = $('#mimg'), rimg = $('#rimg'), obj = $('#cvObj'), tilt = $('#cvTilt'), lens = $('#lens'), stage = $('#cvStage'), zooming = false;
    /* never draw the photo wider than its source allows on this screen (keeps it sharp on 2x and 3x) */
    var capImg = function () { if (!mimg.naturalWidth) return; var c = 'min(100%,' + Math.floor(mimg.naturalWidth / Math.max(1, devicePixelRatio || 1)) + 'px)'; mimg.style.maxWidth = c; rimg.style.maxWidth = c; };
    mimg.addEventListener('load', capImg); capImg();
    var setZoom = function (on) { zooming = on; stage.classList.toggle('zoom', on); if (!on) stage.classList.remove('lensing'); };
    var setImg = function (i) {
      idx = (i + imgs.length) % imgs.length;
      var src = E.img(imgs[idx], E.size(mw()));
      mimg.src = src; rimg.src = src;
      $$('.minis button').forEach(function (b, j) { b.setAttribute('aria-current', j === idx); });
      if (imgs.length > 1) $('#gcnt').textContent = 'Photo ' + (idx + 1) + ' of ' + imgs.length;
      lens.style.backgroundImage = ''; setZoom(false);
    };
    $$('.minis button').forEach(function (b) { b.onclick = function () { setImg(+b.getAttribute('data-i')); }; });
    stage.addEventListener('click', function (e) { var s = e.target.closest('[data-step]'); if (s) { e.stopPropagation(); setImg(idx + (+s.getAttribute('data-step'))); } });
    $('#fsBtn').onclick = function () { openLb(); };
    function moveLens(e) {
      var r = mimg.getBoundingClientRect(), xx = (e.clientX - r.left) / r.width, yy = (e.clientY - r.top) / r.height;
      if (xx < 0 || xx > 1 || yy < 0 || yy > 1) { stage.classList.remove('lensing'); return; }
      if (!lens.style.backgroundImage) lens.style.backgroundImage = 'url("' + E.img(imgs[idx], 1800) + '")';
      lens.style.backgroundSize = (r.width * 2.6) + 'px ' + (r.height * 2.6) + 'px';
      lens.style.backgroundPosition = (xx * 100) + '% ' + (yy * 100) + '%';
      var o = obj.getBoundingClientRect();
      lens.style.transform = 'translate(' + (e.clientX - o.left - 90) + 'px,' + (e.clientY - o.top - 90) + 'px)';
      stage.classList.add('lensing');
    }
    obj.addEventListener('click', function (e) {
      if (!FINE) { openLb(); return; }
      setZoom(!zooming); tilt.style.transform = '';
      if (zooming) moveLens(e);
    });
    obj.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setImg(idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setImg(idx + 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(); }
      else if (e.key === 'Escape' && zooming) { e.stopPropagation(); setZoom(false); }
    });
    if (FINE) {
      var raf = 0, last = null;
      stage.addEventListener('pointermove', function (e) {
        last = e;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          if (zooming) { moveLens(last); return; }
          if (RM) return;
          var r = stage.getBoundingClientRect(), xx = (last.clientX - r.left) / r.width - 0.5, yy = (last.clientY - r.top) / r.height - 0.5;
          tilt.style.transform = 'rotateY(' + (xx * 16).toFixed(2) + 'deg) rotateX(' + (-yy * 8).toFixed(2) + 'deg)';
          stage.style.setProperty('--gx', ((xx + 0.5) * 100).toFixed(0) + '%');
        });
      });
      stage.addEventListener('pointerleave', function () { tilt.style.transform = ''; setZoom(false); });
    }
    var sx = null; obj.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    obj.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40 && imgs.length > 1) { setImg(idx + (dx < 0 ? 1 : -1)); obj.dataset.swiped = 1; setTimeout(function () { delete obj.dataset.swiped; }, 300); } });
    obj.addEventListener('click', function (e) { if (obj.dataset.swiped) e.stopImmediatePropagation(); }, true);

    /* full-screen viewer with zoom + pan */
    var lb = $('#lb'), lbi = $('#lbi'), lbs = $('#lbs'), z = 1, tx = 0, ty = 0;
    var apply = function () { lbi.style.setProperty('--z', z); lbi.style.setProperty('--tx', tx + 'px'); lbi.style.setProperty('--ty', ty + 'px'); };
    var lbSet = function (i) { idx = (i + imgs.length) % imgs.length; lbi.src = E.img(imgs[idx], 2048); lbi.alt = p.title + ', photo ' + (idx + 1); $('#lbc').textContent = 'Photo ' + (idx + 1) + ' of ' + imgs.length; z = 1; tx = ty = 0; apply(); };
    var lbOpener;
    function openLb() { lbOpener = document.activeElement; setZoom(false); lbSet(idx); lb.hidden = false; document.body.classList.add('lock'); $('#lbx').focus(); }
    function closeLb() { lb.hidden = true; document.body.classList.remove('lock'); setImg(idx); (lbOpener && lbOpener !== document.body && document.contains(lbOpener) ? lbOpener : obj).focus(); }
    $('#lbx').onclick = closeLb;
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); closeLb(); }
      else if (e.key === 'ArrowRight') lbSet(idx + 1); else if (e.key === 'ArrowLeft') lbSet(idx - 1);
      else if (e.key === '+' || e.key === '=') { z = Math.min(4, z + 0.5); apply(); } else if (e.key === '-') { z = Math.max(1, z - 0.5); if (z === 1) tx = ty = 0; apply(); }
      else if (e.key === 'Tab') { e.preventDefault(); $('#lbx').focus(); }
    });
    lbs.addEventListener('wheel', function (e) { e.preventDefault(); z = Math.min(4, Math.max(1, z - e.deltaY * 0.0025)); if (z === 1) tx = ty = 0; apply(); }, { passive: false });
    var pts = {}, startD = 0, startZ = 1, lastP = null, swipeX = null;
    lbs.addEventListener('pointerdown', function (e) { lbs.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(pts); if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; startD = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; startZ = z; } lastP = [e.clientX, e.clientY]; swipeX = e.clientX; });
    lbs.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var k = Object.keys(pts);
      if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; z = Math.min(4, Math.max(1, startZ * Math.hypot(a[0] - b[0], a[1] - b[1]) / startD)); apply(); }
      else if (z > 1 && lastP) { tx += (e.clientX - lastP[0]) / z; ty += (e.clientY - lastP[1]) / z; lastP = [e.clientX, e.clientY]; apply(); }
    });
    var up = function (e) { var k = Object.keys(pts).length; delete pts[e.pointerId]; if (k === 1 && z === 1 && swipeX !== null && Math.abs(e.clientX - swipeX) > 60 && imgs.length > 1) lbSet(idx + (e.clientX < swipeX ? 1 : -1)); if (!Object.keys(pts).length) { lastP = null; swipeX = null; } };
    lbs.addEventListener('pointerup', up); lbs.addEventListener('pointercancel', up);
    lbs.addEventListener('dblclick', function () { z = z > 1 ? 1 : 2.5; tx = ty = 0; apply(); });

    /* quantity + add */
    var qv = $('#qv'), qm = $('#qm'), qp = $('#qp');
    var qget = function () { return qv ? Math.max(1, Math.min(99, parseInt(qv.value, 10) || 1)) : 1; };
    var qsync = function () { if (!qv) return; qv.value = qget(); qm.disabled = qget() <= 1; qp.disabled = qget() >= 99; };
    if (qv) { qm.onclick = function () { qv.value = qget() - 1; qsync(); }; qp.onclick = function () { qv.value = qget() + 1; qsync(); }; qv.addEventListener('change', qsync); }
    var syncSlab = function () {
      if (!slab) return;
      var c = E.cart.qty(p.h) > 0;
      [$('#addMain'), $('#addBar')].forEach(function (b) { b.disabled = c; b.textContent = c ? 'In your cart' : 'Add to cart'; });
      var oo = $('.onlyone'), a = $('a', oo);
      if (c && !a) oo.insertAdjacentHTML('beforeend', ' <a class="link" href="cart.html">View cart</a>');
      if (!c && a) a.remove();
    };
    $('#addMain').onclick = function () { addToCart(p.h, qget(), this); syncSlab(); };
    $('#addBar').onclick = function () { addToCart(p.h, qget(), this); syncSlab(); };
    document.addEventListener('e4:cart', syncSlab);
    $('#share').onclick = function () { var u = location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast({ title: 'Link copied' }); }, function () { toast({ title: 'Copy this link', sub: u, ms: 6000 }); }); };
    var db = $('#dbody'), dt = $('#dtog');
    if (db && db.scrollHeight > 240) { db.classList.add('clip'); dt.hidden = false; dt.setAttribute('aria-expanded', 'false'); dt.onclick = function () { var c = db.classList.toggle('clip'); dt.textContent = c ? 'Read more' : 'Show less'; dt.setAttribute('aria-expanded', !c); }; }
    /* sticky add-to-cart bar */
    var bar = $('#sbar'), buy = $('#buy');
    new IntersectionObserver(function (en) {
      var past = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
      bar.classList.toggle('on', past); bar.setAttribute('aria-hidden', !past); $('#addBar').tabIndex = past ? 0 : -1;
      document.body.classList.toggle('has-bar', past);
    }, { threshold: 0 }).observe(buy);
  };
  /* ---------------- CART PAGE ---------------- */
  pages.cart = function () {
    var root = $('#cartPage');
    function render() {
      var lines = E.cart.get(), n = E.cart.count();
      $('#band').innerHTML = crumbs([['Home', 'index.html'], ['Cart', '#']]) + '<h1>Your cart</h1><p>' + (n ? plural(n, 'item') + ' in your cart.' : 'Nothing here yet.') + '</p>';
      if (!lines.length) { root.innerHTML = '<div class="empty">' + emptyCartHTML() + '</div>'; return; }
      var focusH = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ci') ? [document.activeElement.closest('.ci').getAttribute('data-h'), document.activeElement.getAttribute('data-q')] : null;
      root.innerHTML = '<div class="cartp"><div><ul class="citems" id="clines">' + lines.map(function (l) { return lineHTML(l, true); }).join('') + '</ul><p class="keep"><a class="more" href="shop.html">Keep shopping</a></p></div>' +
        '<aside class="summary" aria-label="Order summary"><div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>' + plural(n, 'item') + '. Taxes and shipping calculated at checkout.</small>' +
        '<button class="btn block" type="button" id="co">Check out</button><p class="mn" id="coN" hidden>Mockup: checkout goes to Shopify on the real site. Nothing was charged.</p>' +
        '<div class="pick">' + I.store + '<span><b>Pickup in Gibsonia</b><br>Usually ready in 24 hours. Choose pickup at checkout.</span></div></aside></div>';
      $('#co').onclick = function () { $('#coN').hidden = false; };
      if (focusH && focusH[1]) { var b = $('.ci[data-h="' + CSS.escape(focusH[0]) + '"] [data-q="' + focusH[1] + '"]', root); if (b && !b.disabled) b.focus(); }
    }
    cartLineClicks(root);
    document.addEventListener('e4:cart', render);
    render();
  };

  /* ---------------- EVENTS ---------------- */
  pages.events = function () {
    marquee($('#mq'));
    var u = new URLSearchParams(location.search), today = E.todayISO(), now = E.nowISO();
    var nowMin = +now.slice(11, 13) * 60 + +now.slice(14, 16);
    var st = { view: u.get('view') || (matchMedia('(max-width:900px)').matches ? 'list' : 'week'), ws: u.get('week') || weekStart(today), g: (u.get('game') || '').split(',').filter(Boolean) };
    var minWs = weekStart(E.addDays(today, -7)), maxDay = E.addDays(today, 63);
    var all = E.events(minWs, E.addDays(today, 90));
    var tn = E.events(today, today);
    var next = tn.filter(function (e) { return (e.endMin > e.min ? e.endMin : 24 * 60) > nowMin; });
    var lead = next[0] || all.filter(function (e) { return e.start > now; })[0];
    var leadT = lead && E.ticketFor(lead);
    var special = all.filter(function (e) { return e.day >= today && /release|prerelease|pre-rift|cup|celebration|skirmish|treasure|championship|challenge|anniversary|party|meet/i.test(e.title); }).slice(0, 4);
    function rowHTML(e) {
      var c = gcol(e.tag), tk = E.ticketFor(e);
      return '<li class="erow" style="--g:' + c[0] + '"><time>' + esc(DOW[dObj(e.day).getDay()]) + ' ' + dShort(e.day) + '<small>' + esc(e.time) + '</small></time><div><b>' + esc(e.title) + '</b><span><i class="gd" aria-hidden="true"></i>' + esc(e.game) + (e.note ? '. ' + esc(e.note.slice(0, 110)) + (e.note.length > 110 ? '…' : '') : '') + '</span></div><div class="acts">' + (tk ? '<a class="tix" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + '<button type="button" data-ics="' + all.indexOf(e) + '">Add to calendar</button></div></li>';
    }
    function cardHTML(e) {
      var c = gcol(e.tag), tk = E.ticketFor(e);
      return '<div class="ecard" style="--g:' + c[0] + '"><time>' + esc(e.time) + '</time><b>' + esc(e.title) + '</b><span class="eg"><i class="gd" aria-hidden="true"></i>' + esc(e.game) + '</span><div class="row">' + (tk ? '<a href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + '<button type="button" data-ics="' + all.indexOf(e) + '" aria-label="Add ' + esc(e.title) + ' on ' + esc(dLong(e.day)) + ' to calendar">Add to calendar</button></div></div>';
    }
    $('#evtop').innerHTML = '<div class="tonight">' + (lead ? '<small>' + (lead.day === today ? 'Tonight at the shop' : 'Next at the shop') + '</small><h2>' + esc(lead.game + ': ' + lead.title) + '</h2><p class="when">' + esc(dLong(lead.day)) + ', ' + esc(lead.time) + (lead.endTime ? ' to ' + esc(lead.endTime) : '') + '</p>' + (lead.note ? '<p class="when">' + esc(lead.note) + '</p>' : '') +
      (lead.day === today && next.length > 1 ? '<ul>' + next.slice(1).map(function (e) { return '<li>' + esc(e.time) + ', ' + esc(e.game + ': ' + e.title) + '</li>'; }).join('') + '</ul>' : '') : '<h2>No events coming up</h2>') +
      '<div class="acts"><a class="btn" href="' + DISCORD + '" target="_blank" rel="noopener">Sign up on Discord</a>' + (lead ? '<button class="btn ghost" type="button" data-ics="' + all.indexOf(lead) + '">Add to calendar</button>' : '') + (leadT ? '<a class="btn light" href="' + L.product(leadT.h) + '">Ticket ' + money(leadT.price) + '</a>' : '') + '</div></div>' +
      '<div class="card2 spec"><h2>Release events and tournaments</h2><p>Special events from the shop calendar. Weekly leagues are in the calendar below.</p><ul class="elist flat">' +
      (special.length ? special.map(rowHTML).join('') : '<li class="none">Nothing special on the calendar yet.</li>') + '</ul></div>';
    function render(push) {
      var range = st.view === 'week' ? [st.ws, E.addDays(st.ws, 6)] : [st.ws, E.addDays(st.ws, 27)];
      var inG = function (e) { return !st.g.length || st.g.indexOf(E.tagName(e.tag)) > -1; };
      var win = all.filter(function (e) { return e.day >= range[0] && e.day <= range[1]; });
      var cnt = {}, tagOf = {}; win.forEach(function (e) { var n = E.tagName(e.tag); cnt[n] = (cnt[n] || 0) + 1; tagOf[n] = tagOf[n] || e.tag; });
      var tags = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; });
      st.g.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
      $('#gchips').innerHTML = '<button type="button" data-g="" aria-pressed="' + !st.g.length + '">All games <small>' + win.length + '</small></button>' + tags.map(function (t) { return '<button type="button" data-g="' + esc(t) + '" aria-pressed="' + (st.g.indexOf(t) > -1) + '" style="--g:' + gcol(tagOf[t])[0] + '"><i></i>' + esc(t) + ' <small>' + (cnt[t] || 0) + '</small></button>'; }).join('');
      $$('#seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === st.view); });
      var fmt = function (iso) { return dObj(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
      $('#wlab').textContent = fmt(range[0]) + ' to ' + fmt(range[1]);
      $('#wprev').disabled = range[0] <= minWs;
      $('#wnext').disabled = range[1] >= maxDay;
      $('#wtoday').disabled = st.ws === weekStart(today);
      var shown = win.filter(inG), out = '';
      if (st.view === 'week') {
        for (var k = 0; k < 7; k++) {
          var d = E.addDays(st.ws, k), evs = shown.filter(function (e) { return e.day === d; });
          out += '<div class="d' + (d === today ? ' today' : '') + (d < today ? ' past' : '') + '"><h3>' + (d === today ? 'Today' : DOW[dObj(d).getDay()]) + '<small>' + dShort(d) + '</small></h3>' + (evs.length ? evs.map(cardHTML).join('') : '<p class="none">' + (st.g.length ? 'Nothing for this game.' : 'No events. Shop open.') + '</p>') + '</div>';
        }
        $('#cal').className = 'wk'; $('#cal').innerHTML = out;
      } else {
        var days = {}; shown.forEach(function (e) { (days[e.day] = days[e.day] || []).push(e); });
        var ks = Object.keys(days).sort();
        $('#cal').className = 'elist';
        $('#cal').innerHTML = ks.length ? ks.map(function (d) { return '<section><h3>' + (d === today ? 'Today, ' : '') + esc(dLong(d)) + '<small>' + plural(days[d].length, 'event') + '</small></h3><ul>' + days[d].map(rowHTML).join('') + '</ul></section>'; }).join('') : '<div class="empty"><b>No events match</b><p>Try another game or week.</p><div class="acts"><button class="btn" type="button" data-g="">Show all games</button></div></div>';
      }
      if (push) { var q = new URLSearchParams(); if (st.view !== (matchMedia('(max-width:900px)').matches ? 'list' : 'week')) q.set('view', st.view); if (st.ws !== weekStart(today)) q.set('week', st.ws); if (st.g.length) q.set('game', st.g.join(',')); history.replaceState(null, '', 'events.html' + (q.toString() ? '?' + q : '')); }
    }
    document.addEventListener('click', function (e) {
      var ic = e.target.closest('[data-ics]'); if (ic) { var ev = all[+ic.getAttribute('data-ics')]; if (ev) { E.ics(ev); toast({ title: 'Calendar file downloaded', sub: 'Open it to add ' + ev.title + ' to your calendar.' }); } return; }
      var g = e.target.closest('[data-g]'); if (g && (g.closest('#gchips') || g.closest('#cal'))) { var t = g.getAttribute('data-g'); if (!t) st.g = []; else { var i = st.g.indexOf(t); if (i > -1) st.g.splice(i, 1); else st.g.push(t); } render(true); var f = $('#gchips [data-g="' + CSS.escape(t) + '"]'); if (f) f.focus(); return; }
      var v = e.target.closest('#seg button'); if (v) { st.view = v.getAttribute('data-v'); render(true); }
    });
    $('#wprev').onclick = function () { st.ws = E.addDays(st.ws, st.view === 'week' ? -7 : -28); if (st.ws < minWs) st.ws = minWs; render(true); };
    $('#wnext').onclick = function () { st.ws = E.addDays(st.ws, st.view === 'week' ? 7 : 28); render(true); };
    $('#wtoday').onclick = function () { st.ws = weekStart(today); render(true); };
    render();
  };

  /* ---------------- forms ---------------- */
  function validateForm(f, done) {
    f.setAttribute('novalidate', '');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      $$('[data-req]', f).forEach(function (inp) {
        var wrap = inp.closest('label'), err = $('.err', wrap), v = inp.value.trim(), msg = '';
        if (!v) msg = inp.getAttribute('data-req');
        else if (inp.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = 'Enter an email like name@example.com.';
        wrap.classList.toggle('bad', !!msg); err.textContent = msg; inp.setAttribute('aria-invalid', !!msg);
        if (msg && !bad) bad = inp;
      });
      if (bad) { bad.focus(); return; }
      done();
    });
  }

  /* ---------------- SELL ---------------- */
  pages.sell = function () {
    var f = $('#sellForm'), file = $('#csv'), drop = $('#drop'), ok = $('#fileok');
    var take = function (fl) {
      if (!fl) return;
      ok.hidden = false;
      if (!/\.csv$/i.test(fl.name)) { ok.className = 'fileok bad'; ok.innerHTML = '<span>That file isn\'t a CSV. Export a .csv from TCGplayer or Collectr.</span>'; return; }
      var r = new FileReader();
      r.onload = function () { var rows = String(r.result).split(/\r?\n/).filter(function (l) { return l.trim(); }); var n = Math.max(0, rows.length - 1); ok.className = 'fileok'; ok.innerHTML = '<span>' + esc(fl.name) + ', ' + plural(n, 'row') + '</span><button type="button" class="rm" id="unfile">Remove</button>'; $('#unfile').onclick = function () { file.value = ''; ok.hidden = true; file.focus(); $('#bc').classList.remove('has-file'); }; if (window.V2sellFile) window.V2sellFile(fl.name, n); };
      r.readAsText(fl.slice(0, 2e6));
    };
    file.addEventListener('change', function () { take(file.files[0]); });
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); if (t === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); }); });
    /* the buy counter: what the seller ticks is set down on the glass */
    var bc = $('#bc'), cap = $('#bcCap'), names = { singles: 'singles', sealed: 'sealed product', graded: 'graded cards' };
    var touched = false;
    var sync = function () {
      var on = touched ? $$('#skind input').filter(function (i) { return i.checked; }).map(function (i) { return i.value; }) : ['singles', 'sealed', 'graded'];
      $$('.bc-zone', bc).forEach(function (z) { z.classList.toggle('on', on.indexOf(z.getAttribute('data-z')) > -1); });
      var list = on.map(function (k) { return names[k]; });
      if (!touched) { cap.textContent = 'What we buy, set on the counter. Tick yours in the form below.'; return; }
      cap.textContent = list.length ? 'On the counter: ' + (list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0]) + '.' : 'Tick what you are selling and it goes on the counter.';
    };
    $$('#skind input').forEach(function (i) { i.addEventListener('change', function () { touched = true; sync(); }); });
    sync();
    bc.classList.add('ready');
    window.V2sellFile = function (name, n) { $('#bcFile').textContent = name; $('#bcRows').textContent = plural(n, 'row'); bc.classList.add('has-file'); };
    validateForm(f, function () { $('#sellSent').hidden = false; f.hidden = true; $('#sellSent').focus(); });
  };

  /* ---------------- VISIT ---------------- */
  pages.visit = function () {
    var h = E.hours(), evs = todaysEvents();
    $('#openb').className = 'openb' + (h.open ? '' : ' c');
    $('#openb').innerHTML = '<i></i>' + esc(h.text);
    $('#hoursDl').innerHTML = h.table.map(function (r) { return '<dt' + (r[2] ? ' class="on"' : '') + '>' + r[0] + (r[2] ? ' (today)' : '') + '</dt><dd' + (r[2] ? ' class="on"' : '') + '>' + r[1] + '</dd>'; }).join('');
    $('#todayEv').innerHTML = evs.length ? '<ul class="elist flat">' + evs.map(function (e) { var c = gcol(e.tag); return '<li class="erow tw" style="--g:' + c[0] + '"><time>' + esc(e.time) + '</time><div><b>' + esc(e.title) + '</b><span><i class="gd" aria-hidden="true"></i>' + esc(e.game) + '</span></div></li>'; }).join('') + '</ul>' : '<p class="muted">No events on the calendar today. <a class="link" href="events.html">See the week</a></p>';
    $('#loadMap').onclick = function () { $('#mapbox').innerHTML = '<iframe title="Map to Elite 4 Trading Cards" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=5321+William+Flinn+Hwy+Suite+2+Gibsonia+PA+15044&output=embed"></iframe>'; };
    var ask = new URLSearchParams(location.search).get('ask');
    if (ask) { $('#cmsg').value = 'Question about: ' + ask + '\n\n'; $('#ctopic').value = 'product'; }
    validateForm($('#contactForm'), function () { $('#contactSent').hidden = false; $('#contactForm').hidden = true; $('#contactSent').focus(); });
    if (location.hash === '#form' && ask) setTimeout(function () { $('#cname').focus(); }, 300);
  };

  /* ---------------- 404 ---------------- */
  pages.nf = function () { var c = $('#nfchips'); if (c) c.innerHTML = popularChips(); };

  /* =========================================================
     BOOT
     ========================================================= */
  window.V2 = { add: addToCart, badge: cartBadge, L: L, toast: toast, RM: RM };
  initChrome();
  if (pages[PAGE]) pages[PAGE]();
  tokens.then(function () { requestAnimationFrame(function () { document.documentElement.classList.remove('boot'); }); });
})();
