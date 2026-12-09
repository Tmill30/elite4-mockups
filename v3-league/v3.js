/* V3 "League week": events first, one color per game everywhere.
   Data and logic come from ../assets/e/engine.js (window.E4). Behaviour pieces
   (search combobox, overlays, cart lines, gallery, forms) follow V1's tested code. */
(function () {
  'use strict';
  var E = window.E4, esc = E.esc, money = E.money;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PAGE = document.body.getAttribute('data-page');
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(pointer: fine)').matches;
  var LOGO = '../assets/logo-crop.png';
  var DISCORD = 'https://elite4tradingcards.com/pages/tournament-sign-up';
  var MAPS = 'https://www.google.com/maps/search/?api=1&query=Elite+4+Trading+Cards+5321+William+Flinn+Hwy+Suite+2+Gibsonia+PA+15044';
  var TEL = 'tel:+14124993525', PHONE = '412-499-3525', EMAIL = 'e4tradingcards@gmail.com';
  var LIVE = 'https://elite4tradingcards.com';
  var TAG = ' | Elite 4 Trading Cards (mockup V3)';

  var I = {
    search: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
    dots: '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="3" cy="3" r="1.8"/><circle cx="11" cy="3" r="1.8"/><circle cx="3" cy="11" r="1.8"/><circle cx="11" cy="11" r="1.8"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>',
    left: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>',
    right: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg>',
    disc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 7.2a14 14 0 0 1 7 0M7 17c1.6.9 3.3 1.3 5 1.3s3.4-.4 5-1.3M6.2 6.8C4.4 9.4 3.6 12.3 3.8 15.6c1.3 1 2.7 1.7 4.2 2.2l1-1.7M17.8 6.8c1.8 2.6 2.6 5.5 2.4 8.8-1.3 1-2.7 1.7-4.2 2.2l-1-1.7"/><circle cx="9.2" cy="12.6" r="1.3"/><circle cx="14.8" cy="12.6" r="1.3"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9zm0 0c2-4 6-4 6-1.5S15 9 12 9z"/></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg>',
    ask: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
    hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/></svg>',
    check: '<svg class="ck" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>'
  };

  /* =========================================================
     SIGNATURE: one muted color per game. The same value tags a calendar
     event, a product card corner, a filter chip and the header week ribbon.
     Tints and inks are mixed from it in CSS (.g class), so text stays readable.
     ========================================================= */
  var GCOL = {
    'Pokémon': '#C29516', 'Japanese Pokémon': '#C29516', 'One Piece': '#C24E48', 'Magic': '#4C8A4F', 'Lorcana': '#23898C',
    'Riftbound': '#2B86B6', 'Union Arena': '#C04F7D', 'Yu-Gi-Oh!': '#8E59A3', 'Gundam': '#6B63B5', 'Digimon': '#5A7D9C',
    'Dragon Ball': '#CF7A2B', 'Malediction': '#8B6B4E', 'Neuroscape': '#6E7788', 'Elemental Creatures': '#2F8F6A',
    'OverPower': '#A2503E', 'Cyberpunk': '#8F9A22', 'Weiss Schwarz': '#B95A9E', 'Warhammer': '#9A3A3A', 'Warhammer 40k': '#9A3A3A',
    'Warhammer AoS': '#9A7440', 'Palworld': '#3E92B5', 'Grand Archive': '#A68A3C', 'Flesh and Blood': '#A23B4A', 'MetaZoo': '#5C8A3A',
    'BattleTech': '#6F7440', 'StarCraft': '#4F6B85', 'Necromunda': '#A0583A', 'Halo': '#5B7A63', 'Star Wars': '#5F6670',
    'Final Fantasy': '#4A78A8', 'Shop night': '#4F5E8F', 'Other': '#6B6B76'
  };
  var gc = function (name) { return GCOL[name] || '#6B6B76'; };
  var gs = function (name) { return ' style="--g:' + gc(name) + '"'; };
  var evName = function (e) { return E.tagName(e.tag); };
  /* the catalog game an event plays, for links into the shop */
  var evGame = function (e) { return E.tagGame(e.tag); };

  /* ---------- links + names ---------- */
  var L = {
    shop: function (s) { return shopHref(s || {}); },
    product: function (h) { return 'product.html?h=' + encodeURIComponent(h); },
    ev: function (e) { return 'events.html?view=week&week=' + weekStart(e.day) + '&ev=' + encodeURIComponent(evId(e)); }
  };
  var typeName = function (t) { return t === 'Graded' ? 'Graded cards' : t; };
  var lowerType = function (t) { return ({ Singles: 'singles', Sealed: 'sealed', Graded: 'graded', Tabletop: 'tabletop', Supplies: 'supplies', Collectibles: 'collectibles', 'Event tickets': 'event tickets' })[t] || String(t).toLowerCase(); };

  /* ---------- dates ---------- */
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var dObj = function (iso) { return new Date(iso + 'T12:00:00'); };
  var dLong = function (iso) { var d = dObj(iso); return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); };
  var dMD = function (iso) { var d = dObj(iso); return MON[d.getMonth()] + ' ' + d.getDate(); };
  var weekStart = function (iso) { var d = dObj(iso), back = (d.getDay() + 6) % 7; return E.addDays(iso, -back); };
  var TODAY = E.todayISO(), NOW = E.nowISO(), NOWMIN = +NOW.slice(11, 13) * 60 + +NOW.slice(14, 16);
  var endOf = function (e) { return e.endMin > e.min ? e.endMin : 24 * 60; };
  var isLive = function (e) { return e.day === TODAY && e.min <= NOWMIN && endOf(e) > NOWMIN; };
  var isOver = function (e) { return e.day < TODAY || (e.day === TODAY && endOf(e) <= NOWMIN); };
  var evId = function (e) { return e.start + '_' + e.tag; };
  var ALLEV = E.events();
  var byId = {}; ALLEV.forEach(function (e) { byId[evId(e)] = e; });
  function upcoming() { return ALLEV.filter(function (e) { return !isOver(e); }); }
  function leadEvent() { var t = ALLEV.filter(function (e) { return e.day === TODAY && !isOver(e); }); return t[0] || upcoming()[0]; }
  function nextFor(game) {
    var g = game === 'Japanese Pokémon' ? 'Pokémon' : game;
    return upcoming().filter(function (e) { return evGame(e) === g; })[0];
  }
  var timeRange = function (e) { return e.time + ' to ' + e.endTime; };
  var whenWord = function (e) { return e.day === TODAY ? (isLive(e) ? 'Happening now' : 'Tonight') : e.day === E.addDays(TODAY, 1) ? 'Tomorrow' : DOWL[dObj(e.day).getDay()]; };

  /* ---------- small helpers ---------- */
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
  var gchip = function (name, extra) { return '<span class="gt g"' + gs(name) + '><i></i>' + esc(name) + (extra || '') + '</span>'; };

  /* =========================================================
     URL state (engine url + the "On sale" group, which the engine lacks)
     ========================================================= */
  function readState() { var s = E.url.read(); if (new URLSearchParams(location.search).get('sale') === '1') s.sale = true; return s; }
  function shopHref(s) { var h = E.url.href(s, 'shop.html'); return s.sale ? h + (h.indexOf('?') > -1 ? '&' : '?') + 'sale=1' : h; }

  /* =========================================================
     CHROME
     ========================================================= */
  var navKey = function (t) { return ({ Singles: 'singles', Sealed: 'sealed', Graded: 'graded' })[t]; };
  function activeNav() {
    var u = readState();
    if (PAGE === 'home' || PAGE === 'events' || PAGE === 'sell') return PAGE;
    if (PAGE === 'shop') return (!u.q && !u.game && u.type && u.type.length === 1 && navKey(u.type[0])) || 'shop';
    if (PAGE === 'product') { var p = E.get(new URLSearchParams(location.search).get('h')); return p ? (navKey(p.type) || 'shop') : ''; }
    return '';
  }
  /* header week ribbon: Mon to Sun with a dot per game that plays that day */
  function ribbonHTML() {
    var ws = weekStart(TODAY), cells = '', label = [];
    for (var k = 0; k < 7; k++) {
      var d = E.addDays(ws, k), evs = E.events(d, d), seen = {}, dots = [];
      evs.forEach(function (e) { var n = evName(e); if (!seen[n]) { seen[n] = 1; dots.push(n); } });
      cells += '<span class="rb-d' + (d === TODAY ? ' on' : '') + (d < TODAY ? ' past' : '') + '"><b>' + DOW[dObj(d).getDay()].charAt(0) + '</b><span class="rb-dots">' + dots.slice(0, 4).map(function (n) { return '<i class="g"' + gs(n) + '></i>'; }).join('') + '</span></span>';
      if (d >= TODAY && dots.length) label.push(DOWL[dObj(d).getDay()] + ': ' + dots.join(', '));
    }
    return '<a class="ribbon" href="events.html" aria-label="This week at the shop. ' + esc(label.join('. ')) + '. Open the calendar.">' + cells + '<span class="rb-t">This week</span></a>';
  }
  function renderChrome() {
    var act = activeNav();
    var nav = [['home', 'index.html', 'Home'], ['shop', 'shop.html', 'Shop all'], ['singles', L.shop({ type: ['Singles'] }), 'Singles'], ['sealed', L.shop({ type: ['Sealed'] }), 'Sealed'], ['graded', L.shop({ type: ['Graded'] }), 'Graded'], ['events', 'events.html', 'Events'], ['sell', 'sell.html', 'Sell your collection']];
    var top = '<a class="skip" href="#main">Skip to content</a>' +
      '<div class="hwrap" id="hwrap"><header class="hdr">' +
      '<div class="hrow">' +
      '<button class="menu" id="menuBtn" type="button" aria-expanded="false" aria-controls="menuPanel">' + I.dots + '<span>Menu</span></button>' +
      '<a class="logo" href="index.html" aria-label="Elite 4 Trading Cards, home"><img src="' + LOGO + '" alt="" width="52" height="48"><span>Elite 4</span></a>' +
      '<div class="sbox" id="sbox"><form action="shop.html" role="search" id="sform">' + I.search +
      '<label class="sr" for="sq">Search the shop</label><input id="sq" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search cards, boxes, games" role="combobox" aria-expanded="false" aria-controls="sres" aria-autocomplete="list">' +
      '<button class="clr" type="button" id="sclr" aria-label="Clear search" hidden>' + I.x + '</button></form>' +
      '<div class="sres" id="sres" role="listbox" aria-label="Search suggestions" hidden></div></div>' +
      '<a class="disc" href="' + DISCORD + '" target="_blank" rel="noopener">' + I.disc + '<span>Discord</span></a>' +
      '<button class="cartb" type="button" id="cartBtn" aria-controls="cartPanel" aria-expanded="false">' + I.bag + '<span class="cl">Cart</span><b class="n" id="cartN" hidden>0</b><span class="sr" id="cartSr"></span></button>' +
      '</div>' +
      '<nav class="nrow" aria-label="Main"><div class="nl">' + nav.map(function (n) { return '<a href="' + n[1] + '"' + (act === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '</a>'; }).join('') + '</div>' + ribbonHTML() + '</nav>' +
      '</header></div>';
    $('#chrome').outerHTML = top;

    var counts = E.countBy('game'), tcount = E.countBy('type'), ws = weekStart(TODAY);
    var plays = {};
    E.events(TODAY, E.addDays(ws, 6)).forEach(function (e) { var g = evGame(e); if (g && !plays[g]) plays[g] = DOW[dObj(e.day).getDay()]; });
    plays['Japanese Pokémon'] = plays['Japanese Pokémon'] || plays['Pokémon'];
    var menu = '<div class="scrim" id="scrim"></div>' +
      '<aside class="panel l" id="menuPanel" aria-label="Shop menu" aria-hidden="true" inert>' +
      '<div class="ph"><b>Shop</b><button class="x" type="button" data-close aria-label="Close menu">' + I.x + '</button></div>' +
      '<div class="pb"><div class="mquick">' +
      '<a href="shop.html">Shop all<span>' + E.all.length.toLocaleString() + '</span></a>' +
      ['Singles', 'Sealed', 'Graded', 'Supplies', 'Event tickets'].filter(function (t) { return tcount[t]; }).map(function (t) { return '<a href="' + L.shop({ type: [t] }) + '">' + esc(typeName(t)) + '<span>' + tcount[t] + '</span></a>'; }).join('') +
      '</div><p class="mnote">A day name means the game plays at the shop this week.</p>' +
      E.GROUPS.map(function (g) {
        var li = g[1].filter(function (x) { return counts[x]; });
        return li.length ? '<h3>' + esc(g[0]) + '</h3><ul class="mlist">' + li.map(function (x) { return '<li><a class="g" href="' + L.shop({ game: [x] }) + '"' + gs(x) + '><i></i><span class="mn">' + esc(E.gameName(x)) + '</span>' + (plays[x] ? '<em>' + plays[x] + '</em>' : '') + '<span class="mc">' + counts[x] + '</span></a></li>'; }).join('') + '</ul>' : '';
      }).join('') +
      '</div><div class="mfoot"><a href="events.html">Events</a><a href="sell.html">Sell your collection</a><a href="visit.html">Visit and contact</a><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></div></aside>' +
      '<aside class="panel r" id="cartPanel" aria-label="Cart" aria-hidden="true" inert>' +
      '<div class="ph"><b>Cart<span id="cartCount"></span></b><button class="x" type="button" data-close aria-label="Close cart">' + I.x + '</button></div>' +
      '<div class="pb" id="cartBody"></div><div class="cfoot" id="cartFoot"></div></aside>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
      '<button class="reward" id="reward" type="button" aria-expanded="false" aria-controls="rpop">' + I.gift + '<span>Reward</span></button>' +
      '<div class="rpop" id="rpop" role="dialog" aria-label="Rewards" hidden><button class="x" type="button" aria-label="Close">' + I.x + '</button><b>Rewards</b><p>On the live store this button opens the shop\'s rewards panel. It stays here so the layout leaves room for it.</p></div>' +
      '<span class="mock" aria-hidden="true">Mockup V3</span>';
    document.body.insertAdjacentHTML('beforeend', menu);

    var nx = upcoming().slice(0, 3);
    var foot = '<footer class="ft">' +
      '<div class="ft-next wrap"><div class="ft-nh"><h2>Next at the shop</h2><a class="btn" href="' + DISCORD + '" target="_blank" rel="noopener">Join on Discord</a></div>' +
      '<ul class="ft-evs">' + nx.map(function (e) { return '<li class="g"' + gs(evName(e)) + '><a href="' + L.ev(e) + '"><time>' + esc(whenWord(e)) + ', ' + esc(e.time) + '</time><b>' + esc(e.title) + '</b><span><i></i>' + esc(evName(e)) + '</span></a></li>'; }).join('') + '</ul></div>' +
      '<div class="ft-cols wrap">' +
      '<div class="ft-brand"><img src="' + LOGO + '" alt="Elite 4 Trading Cards" width="72" height="66"><address>5321 William Flinn Hwy, Suite 2<br>Gibsonia, PA 15044<br><a href="' + TEL + '">' + PHONE + '</a><br><a href="mailto:' + EMAIL + '">' + EMAIL + '</a></address></div>' +
      '<div><h3>Shop</h3><ul><li><a href="shop.html">Shop all</a></li><li><a href="' + L.shop({ type: ['Singles'] }) + '">Single cards</a></li><li><a href="' + L.shop({ type: ['Sealed'] }) + '">Sealed</a></li><li><a href="' + L.shop({ type: ['Graded'] }) + '">Graded cards</a></li><li><a href="' + L.shop({ type: ['Supplies'] }) + '">TCG supplies</a></li><li><a href="' + L.shop({ type: ['Event tickets'] }) + '">Event tickets</a></li></ul></div>' +
      '<div><h3>Play</h3><ul><li><a href="events.html">Event calendar</a></li><li><a href="events.html?view=list">Upcoming events</a></li><li><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></li></ul></div>' +
      '<div><h3>Help</h3><ul><li><a href="visit.html">Visit and contact</a></li><li><a href="sell.html">Sell your collection</a></li><li><a href="' + LIVE + '/policies/shipping-policy" target="_blank" rel="noopener">Shipping policy</a></li><li><a href="' + LIVE + '/policies/refund-policy" target="_blank" rel="noopener">Refund policy</a></li></ul></div>' +
      '<form class="ft-sign" id="signup" novalidate><h3>Deals and store updates</h3><label class="sr" for="em">Email address</label><div class="ft-in"><input id="em" type="email" placeholder="Email address" autocomplete="email"><button class="btn" type="submit">Subscribe</button></div></form>' +
      '</div><div class="ft-fine wrap"><span>© 2026 Elite 4 Trading Cards</span><span>Order online for pickup in Gibsonia or shipping.</span></div></footer>';
    $('#foot').outerHTML = foot;
  }

  /* ---------- overlays: one open at a time, focus trap, Esc ---------- */
  var openPanel = null, lastFocus = null;
  function focusables(el) { return $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', el).filter(function (x) { return x.offsetParent !== null || x === document.activeElement; }); }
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
  function trapIn(el, e) {
    var f = focusables(el); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    else if (!el.contains(document.activeElement)) { e.preventDefault(); f[0].focus(); }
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
    var max = E.cart.max(l.h), w = big ? 112 : 76, o = E.parse(p);
    var meta = p.type === 'Graded' ? (p.grader + ' ' + p.grade + ' graded') : (E.gameName(p.game) + ' ' + lowerType(p.type));
    return '<li class="ci" data-h="' + esc(p.h) + '"><a class="im g" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true"' + gs(p.game) + '><img src="' + E.img(p.imgs[0], E.size(w)) + '" alt="" width="' + w + '" height="' + w + '" loading="lazy"></a>' +
      '<div class="cm"><a class="nm" href="' + L.product(p.h) + '">' + esc(p.title) + '</a><div class="meta">' + esc(meta) + (o.condition ? ', ' + esc(o.condition) : '') + '</div>' +
      '<div class="qrow"><span class="qty" role="group" aria-label="Quantity for ' + esc(E.short(p)) + '"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span aria-live="polite">' + l.q + '</span><button type="button" data-q="1" aria-label="Increase quantity"' + (l.q >= max ? ' disabled' : '') + '>+</button></span>' +
      '<button class="rm" type="button" data-rm>Remove</button>' + (max === 1 ? '<span class="cap">One of one</span>' : '') + '</div></div>' +
      '<div class="pr">' + money(p.price * l.q) + (l.q > 1 ? '<small>' + money(p.price) + ' each</small>' : '') + '</div></li>';
  }
  function popularChips() { return ['Pokémon', 'One Piece', 'Magic', 'Lorcana'].map(function (g) { return '<a class="gchip g" href="' + L.shop({ game: [g] }) + '"' + gs(g) + '><i></i>' + esc(E.gameName(g)) + '</a>'; }).join(''); }
  function emptyCartHTML() {
    return '<div class="cempty"><b>Your cart is empty</b><p>Grab something for your next game night.</p>' +
      '<a class="btn" href="shop.html">Shop all</a><div class="chips">' + popularChips() + '</div></div>';
  }
  function renderCartDrawer() {
    var lines = E.cart.get(), n = E.cart.count();
    $('#cartCount').textContent = n ? ' (' + n + ')' : '';
    $('#cartBody').innerHTML = lines.length ? '<ul class="citems">' + lines.map(function (l) { return lineHTML(l, false); }).join('') + '</ul>' : emptyCartHTML();
    $('#cartFoot').innerHTML = lines.length ? '<div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>Taxes and shipping calculated at checkout.</small>' +
      '<button class="btn block" type="button" data-checkout>Check out</button><a class="btn line block" href="cart.html">View cart</a><p class="note" id="coNote" hidden>Mockup: checkout goes to Shopify on the real site.</p>' : '';
    $('#cartFoot').hidden = !lines.length;
  }
  function cartLineClicks(root) {
    root.addEventListener('click', function (e) {
      var li = e.target.closest('.ci'); if (!li) return;
      var h = li.getAttribute('data-h');
      var q = e.target.closest('[data-q]');
      if (q) { var keep = q.getAttribute('data-q'); E.cart.set(h, E.cart.qty(h) + (+keep)); var again = $('.ci[data-h="' + CSS.escape(h) + '"] [data-q="' + keep + '"]', root); if (again && !again.disabled) again.focus(); else { var any = $('.ci [data-q]', root) || $('.cempty a', root); if (any) any.focus(); } return; }
      if (e.target.closest('[data-rm]')) {
        var p = E.get(h), qn = E.cart.qty(h); E.cart.remove(h);
        toast({ title: 'Removed from cart', sub: E.short(p), act: 'Undo', fn: function () { E.cart.add(h, qn); } });
        var nx = $('.ci [data-rm]', root) || $('.cempty a', root); if (nx) nx.focus();
      }
    });
  }
  function addToCart(h, q, btn) {
    if (btn) { if (btn.dataset.busy) return; btn.dataset.busy = 1; setTimeout(function () { delete btn.dataset.busy; }, 900); }
    var p = E.get(h), r = E.cart.add(h, q || 1);
    if (r && r.capped) { toast({ title: 'Already in your cart', sub: 'Graded cards are one of one.', act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } }); return; }
    if (btn && btn.classList.contains('add')) {
      btn.classList.add('ok'); $('span', btn).textContent = 'Added';
      setTimeout(function () { btn.classList.remove('ok'); var inC = p.type === 'Graded'; $('span', btn).textContent = inC ? 'In cart' : 'Add'; btn.disabled = inC; }, 1400);
    }
    cartBadge(true);
    toast({ img: E.img(p.imgs[0], E.size(44)), title: 'Added to cart', sub: E.short(p), act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } });
  }

  /* ---------- product card: game color corner, one shared card ---------- */
  function card(p, o) {
    o = o || {};
    var x = E.parse(p), w = E.size(o.w || 280), slab = p.type === 'Graded';
    var badges = [];
    if (slab) badges.push('<span class="bg-gr">' + esc(p.grader + ' ' + p.grade) + '</span>');
    if (p.compare > p.price) badges.push('<span class="bg-sale">Sale</span>');
    if (x.presale) badges.push('<span class="bg-soft">Presale</span>');
    var kind = slab ? (x.set || 'Graded card') : x.kind === 'single' ? (x.set || 'Single card') : x.kind === 'sealed' ? (x.format || 'Sealed') : typeName(p.type);
    var two = p.imgs[1] && !slab;
    var inCart = slab && E.cart.qty(p.h) > 0;
    return '<article class="pc g' + (slab ? ' gr' : '') + ' t-' + String(p.type).toLowerCase().replace(/\W+/g, '') + '"' + gs(p.game) + '>' +
      '<a class="im" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true"><span class="corner"></span>' +
      '<img class="a' + (two ? ' has2' : '') + '" src="' + E.img(p.imgs[0], w) + '" alt="" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async" width="280" height="280">' +
      (two ? '<img class="b" src="' + E.img(p.imgs[1], w) + '" alt="" loading="lazy" decoding="async" width="280" height="280">' : '') +
      (badges.length ? '<span class="bdg">' + badges.join('') + '</span>' : '') + '</a>' +
      '<div class="tx"><span class="gl"><i></i>' + esc(E.gameName(p.game)) + '<span class="k">' + esc(kind) + '</span></span>' +
      '<a class="tt" href="' + L.product(p.h) + '" title="' + esc(p.title) + '">' + (o.q ? mark(p.title, o.q) : esc(p.title)) + '</a>' +
      '<div class="buyrow"><span class="pr">' + money(p.price) + (p.compare > p.price ? '<s>' + money(p.compare) + '</s>' : '') + '</span>' +
      '<button class="add" type="button" data-add="' + esc(p.h) + '" aria-label="Add ' + esc(E.short(p)) + ' to cart"' + (inCart ? ' disabled' : '') + '>' + I.bag + '<span>' + (inCart ? 'In cart' : 'Add') + '</span></button></div></div></article>';
  }

  /* ---------- search (combobox) ---------- */
  function recent() { try { return JSON.parse(localStorage.getItem('e4recent')) || []; } catch (e) { return []; } }
  function saveRecent(q) {
    q = (q || '').trim(); if (q.length < 2) return;
    var r = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q);
    try { localStorage.setItem('e4recent', JSON.stringify(r.slice(0, 5))); } catch (e) {}
  }
  function initSearch() {
    var input = $('#sq'), box = $('#sres'), form = $('#sform'), clr = $('#sclr'), sel = -1;
    var u = readState(); if (PAGE === 'shop' && u.q) { input.value = u.q; clr.hidden = false; }
    var popular = ['Pokémon', 'One Piece', 'Magic', 'Lorcana'];
    var opts = function () { return $$('[role=option]', box); };
    var show = function (html) { box.innerHTML = html; box.hidden = false; input.setAttribute('aria-expanded', 'true'); sel = -1; input.removeAttribute('aria-activedescendant'); };
    var hide = function () { box.hidden = true; input.setAttribute('aria-expanded', 'false'); sel = -1; input.removeAttribute('aria-activedescendant'); };
    var chipsPop = function () { return '<div class="chips" role="group" aria-label="Popular games">' + popular.map(function (g, i) { return '<a class="gchip g" role="option" id="so-p' + i + '" href="' + L.shop({ game: [g] }) + '"' + gs(g) + '><i></i>' + esc(E.gameName(g)) + '</a>'; }).join('') + '</div>'; };
    function render() {
      var q = input.value.trim(); clr.hidden = !input.value;
      if (q.length < 2) {
        var r = recent();
        show((r.length ? '<div class="srow"><h4>Recent searches</h4><button type="button" id="recClr">Clear</button></div><div class="rec" role="group" aria-label="Recent searches">' + r.map(function (x, i) { return '<a role="option" id="so-r' + i + '" href="' + L.shop({ q: x }) + '" data-q="' + esc(x) + '">' + I.hist + esc(x) + '</a>'; }).join('') + '</div>' : '') + '<h4>Popular games</h4>' + chipsPop());
        var rc = $('#recClr'); if (rc) rc.onclick = function (e) { e.stopPropagation(); try { localStorage.removeItem('e4recent'); } catch (x) {} render(); input.focus(); };
        return;
      }
      var res = E.search(q);
      if (!res.length) {
        show('<div class="none"><b>No results for “' + esc(q) + '”</b><p>Check the spelling, try a set name or card number, or pick a game.</p></div><h4>Popular games</h4>' + chipsPop() + '<a class="all" role="option" id="so-clr" href="#" data-clear>Clear search</a>');
        return;
      }
      var gcount = {}, tc = {};
      res.forEach(function (p) { gcount[p.game] = (gcount[p.game] || 0) + 1; tc[p.type] = (tc[p.type] || 0) + 1; });
      var g = Object.keys(gcount).sort(function (a, b) { return gcount[b] - gcount[a]; }).slice(0, 3), t = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 3);
      var chips = g.map(function (x, i) { return '<a class="gchip g" role="option" id="so-g' + i + '" href="' + L.shop({ q: q, game: [x] }) + '"' + gs(x) + '><i></i>' + esc(E.gameName(x)) + '<span>' + gcount[x] + '</span></a>'; }).concat(t.map(function (x, i) { return '<a class="tchip" role="option" id="so-t' + i + '" href="' + L.shop({ q: q, type: [x] }) + '">' + esc(typeName(x)) + '<span>' + tc[x] + '</span></a>'; }));
      show('<h4>Narrow it down</h4><div class="chips" role="group" aria-label="Games and types">' + chips.join('') + '</div><h4>Products</h4><div role="group" aria-label="Products">' +
        res.slice(0, 6).map(function (p, i) { var x = E.parse(p); return '<a class="hit g" role="option" id="so-h' + i + '" href="' + L.product(p.h) + '"' + gs(p.game) + '><span class="hi"><img src="' + E.img(p.imgs[0], E.size(52)) + '" alt="" width="52" height="52" loading="lazy"></span><span class="t"><span>' + mark(p.title, q) + '</span><small><i></i>' + esc(p.type === 'Graded' ? p.grader + ' ' + p.grade + ' graded' : E.gameName(p.game) + ' ' + lowerType(p.type)) + (x.number ? ', #' + esc(x.number) : '') + '</small></span><b>' + money(p.price) + '</b></a>'; }).join('') +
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
        if (!box.hidden) { e.stopPropagation(); hide(); input.focus(); }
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
      if (openPanel && e.key === 'Tab') trapIn(openPanel, e);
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
      $$('.pc.gr [data-add]').forEach(function (b) { var inC = E.cart.qty(b.getAttribute('data-add')) > 0; if (!b.classList.contains('ok')) { b.disabled = inC; $('span', b).textContent = inC ? 'In cart' : 'Add'; } });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (b) { e.preventDefault(); addToCart(b.getAttribute('data-add'), 1, b); return; }
      var ic = e.target.closest('[data-ics]');
      if (ic) { var ev = byId[ic.getAttribute('data-ics')]; if (ev) { E.ics(ev); toast({ title: 'Calendar file downloaded', sub: 'Open it to add ' + ev.title + ' to your calendar.' }); } }
    });
    var rw = $('#reward'), rp = $('#rpop');
    rw.onclick = function () { rp.hidden = !rp.hidden; rw.setAttribute('aria-expanded', !rp.hidden); if (!rp.hidden) $('.x', rp).focus(); };
    $('.x', rp).onclick = function () { rp.hidden = true; rw.setAttribute('aria-expanded', 'false'); rw.focus(); };
    $('#signup').addEventListener('submit', function (e) {
      e.preventDefault(); var v = $('#em').value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { $('#em').setAttribute('aria-invalid', 'true'); $('#em').focus(); toast({ title: 'Check your email address', sub: 'It should look like name@example.com.' }); return; }
      $('.ft-in', this).outerHTML = '<p class="ok" role="status">Thanks, you\'re on the list. Mockup: nothing was sent.</p>';
    });
    initSearch(); cartBadge();
    var setStick = function () { var hw = $('#hwrap'); if (hw) document.documentElement.style.setProperty('--stick', Math.round(hw.getBoundingClientRect().height + 12) + 'px'); };
    setStick(); addEventListener('resize', debounce(setStick, 100));
  }

  /* =========================================================
     PAGES
     ========================================================= */
  var pages = {};
  function crumbs(list) {
    return '<nav aria-label="Breadcrumb"><ol class="crumbs">' + list.map(function (c, i) { return '<li>' + (i < list.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>') + '</li>'; }).join('') + '</ol></nav>';
  }
  /* a next-event "ticket" for a game, used on home sections, shop and product pages */
  function ticketHTML(e, o) {
    o = o || {};
    if (!e) return '';
    var n = evName(e), tk = E.ticketFor(e), d = dObj(e.day);
    return '<div class="ticket g' + (o.cls ? ' ' + o.cls : '') + '"' + gs(n) + '>' +
      '<div class="tk-date" aria-hidden="true"><b>' + DOW[d.getDay()] + '</b><span>' + d.getDate() + '</span><small>' + MON[d.getMonth()] + '</small></div>' +
      '<div class="tk-body"><span class="tk-k">' + (o.label || 'Next ' + esc(n) + ' night') + '</span>' +
      '<b class="tk-t">' + esc(e.title) + '</b>' +
      '<span class="tk-w">' + esc(whenWord(e) === DOWL[d.getDay()] ? dLong(e.day) : whenWord(e) + ', ' + dMD(e.day)) + ', ' + esc(timeRange(e)) + '</span>' +
      (o.note && e.note ? '<span class="tk-n">' + esc(e.note) + '</span>' : '') +
      '<span class="tk-a"><button type="button" class="lnk" data-ics="' + esc(evId(e)) + '" aria-label="Add ' + esc(e.title) + ' on ' + esc(dLong(e.day)) + ' to calendar">' + I.cal + 'Add to calendar</button>' +
      (tk ? '<a class="lnk" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') +
      '<a class="lnk" href="' + L.ev(e) + '">Details</a></span></div></div>';
  }

  /* ---------------- HOME ---------------- */
  /* ---------- the poster wall: one gig poster per game that plays this week ----------
     Cutouts are the shared hull-masked boxes in ../assets/hero (cutouts.json): [file, product handle, aspect].
     Pokémon has several; every other game has one. */
  var CUTS = {
    'Pokémon': [['dri_box', 'destined-rivals-booster-box-sv10-destined-rivals-dri', .73], ['pre_etb', 'prismatic-evolutions-elite-trainer-box-sv-prismatic-evolutions-pre-1', 1.049], ['po_etb', 'pokemon-tcg-mega-evolutions-me3-perfect-order-elite-trainer', 1.049]],
    'Japanese Pokémon': [['abyss', 'abyss-eye-booster-box-m5-abyss-eye-m5', .852]],
    'One Piece': [['op_her', 'gift-collection-one-piece-heroines-set-one-piece-promotion-cards-op-pr', .944]],
    'Lorcana': [['lor_hyp', 'disney-lorcana-hyperia-city-booster-box-hyperia-city-14', 1.15]],
    'Magic': [['mtg_ava', 'avatar-the-last-airbender-play-booster-display-avatar-the-last-airbender-tla', 1.138]],
    'Riftbound': [['rb_rad', 'radiance-booster-display-radiance-rad', .76]],
    'Union Arena': [['ua_jjk', 'jujutsu-kaisen-booster-box-ue03bt-jujutsu-kaisen-ue03bt', .796]],
    'Star Wars': [['sw_hw', 'homeworlds-carbonite-edition-booster-display-homeworlds-hmw', .678]],
    'Warhammer 40k': [['w40k', 'warhammer-40k-introductory-set', .775]],
    'Warhammer AoS': [['aos', 'warhammer-age-of-sigmar-hedonites-of-slaanesh', .688]],
    'Malediction': [['mal', 'malediction-two-player-starter-box-sigrith-vs-thundersteps', 1.111]],
    'StarCraft': [['sc', 'starcraft-protoss-starter-set-founders-edition', .817]],
    'BattleTech': [['bt', 'battletech-kurita-command-lance-force-pack', 1.281]],
    'Yu-Gi-Oh!': [['ygo', 'battles-of-legend-glorious-gallery-booster-box-1st-edition-battles-of-legend-glorious-gallery-blgg', 1.073]],
    'Gundam': [['gun', 'gundam-starter-deck-12-raging-onslaught', .675]],
    'Grand Archive': [['ga', 'distorted-reflection-alter-edition-booster-box-distorted-reflections-alter-edition-dtrae', 1.459]]
  };
  var cutFor = function (g, skip) { var l = CUTS[g] || []; for (var j = 0; j < l.length; j++) if (E.get(l[j][1]) && !(skip && skip[E.lineKey(E.get(l[j][1]))])) return { k: l[j][0], h: l[j][1], a: l[j][2] }; return null; };
  /* game logos from the store's own collection images (data/collections.json) */
  var CDNC = 'https://cdn.shopify.com/s/files/1/0676/8918/5437/collections/';
  var LOGOS = {
    'Pokémon': 'pokemon-logo-png_c057f478-01d0-40b2-8948-2be5509a6cac.webp?v=1749671501', 'Japanese Pokémon': 'pokemon-logo-png_c057f478-01d0-40b2-8948-2be5509a6cac.webp?v=1749671501',
    'Magic': 'Magic-The-Gathering-Logo-1993.png?v=1749672860', 'One Piece': 'One-Piece-Logo.png?v=1764127748', 'Lorcana': '800px-Disney_Lorcana_TCG_Logo_transparent.png?v=1749828004',
    'Riftbound': 'RiftboundOG.webp?v=1771874949', 'Union Arena': 'images.png?v=1758901493', 'Yu-Gi-Oh!': 'yugioh-logo.webp?v=1749827392', 'Star Wars': 'SWTCG.webp?v=1749827883',
    'Gundam': 'bjpgcglogo.jpg?v=1775230125', 'Grand Archive': 'grand-archive.png?v=1796311737', 'Final Fantasy': 'FinalFantasyTCGLogo_JPG.webp?v=1763133181', 'Weiss Schwarz': 'Weiss_Schwarz.webp?v=1769700821'
  };
  var logoFor = function (g) { return LOGOS[g] ? CDNC + LOGOS[g] + '&width=360' : ''; };
  /* grain: an SVG noise tile, the print texture on both posters */
  var GRAIN = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%27.9%27 numOctaves=%272%27 stitchTiles=%27stitch%27/%3E%3CfeColorMatrix values=%270 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E")';
  document.documentElement.style.setProperty('--grain', GRAIN);

  function renderWall(used) {
    if (!$('#wall')) return; /* the depth round replaced the poster wall with the hall floor (hall.js) */
    var horizon = E.addDays(TODAY, 6), counts = E.countBy('game'), first = {}, also = {};
    upcoming().forEach(function (e) {
      var g = evGame(e); if (!g || e.day > horizon) return;
      if (!first[g]) first[g] = e; else if (!also[g]) also[g] = e;
    });
    var games = Object.keys(first).filter(function (g) { return counts[g] && cutFor(g); });
    /* date order: the next night first; same start time, the game with more stock first */
    games.sort(function (a, b) { return first[a].start.localeCompare(first[b].start) || counts[b] - counts[a] || a.localeCompare(b); });
    games = games.slice(0, 12);
    var wall = $('#wall');
    if (!games.length) { $('#lineup').hidden = true; return; }
    /* poster art is drawn at the poster's width times the .po-art zoom (1.15 in v3.css); ask the CDN for that
       many device pixels. Shopify never upscales, so a 1000px source caps itself. */
    var pw = innerWidth <= 700 ? Math.min(innerWidth * .74, 300) : Math.min(300, Math.max(250, innerWidth * .165)), artPx = E.size(pw * 1.15);
    wall.innerHTML = games.map(function (g, i) {
      var e = first[g], a2 = also[g], c = cutFor(g), p = E.get(c.h), d = dObj(e.day), soon = e.day === TODAY ? (isLive(e) ? 'Happening now' : 'Tonight') : e.day === E.addDays(TODAY, 1) ? 'Tomorrow' : '';
      used[E.lineKey(p)] = 1;
      var cw = Math.round(Math.min(150, 150 * Math.min(1.25, c.a))), chh = Math.round(cw / c.a);
      return '<li class="po g" style="--g:' + gc(g) + ';--tilt:' + ((i % 3) - 1) * .6 + 'deg">' +
        '<a class="po-a" href="' + L.shop({ game: [g] }) + '" aria-label="Shop ' + esc(E.gameName(g)) + ', ' + counts[g] + ' items. Next night ' + esc(dLong(e.day) + ', ' + e.time + ', ' + e.title) + '">' +
          '<span class="po-art" aria-hidden="true"><img src="' + E.img(p.imgs[0], artPx) + '" alt="" width="600" height="600" loading="lazy"></span>' +
          '<span class="po-ink" aria-hidden="true"></span>' +
          '<span class="po-cut" aria-hidden="true"><img src="../assets/hero/' + c.k + '.webp" alt="" width="' + cw + '" height="' + chh + '" style="width:' + cw + 'px"' + (i > 4 ? ' loading="lazy"' : '') + '></span>' +
          '<span class="po-txt">' +
            '<span class="po-g">' + esc(E.gameName(g)) + '</span>' +
            (soon ? '<span class="po-soon">' + soon + '</span>' : '') +
            '<b class="po-day">' + DOW[d.getDay()] + '<small>' + MON[d.getMonth()] + ' ' + d.getDate() + '</small></b>' +
            '<span class="po-time">' + esc(e.time) + '</span>' +
            (a2 ? '<span class="po-also">Also ' + (a2.day === e.day ? 'at ' : DOW[dObj(a2.day).getDay()] + ' ') + esc(a2.time) + ', ' + esc(a2.title) + '</span>' : '') +
            '<span class="po-shop">Shop ' + plural(counts[g], 'item') + '</span>' +
          '</span></a>' +
        '<button type="button" class="po-stub" data-ics="' + esc(evId(e)) + '" aria-label="Add ' + esc(E.gameName(g) + ' ' + e.title) + ', ' + esc(dLong(e.day)) + ' at ' + esc(e.time) + ', to calendar">' +
          '<span class="ps-t"><b>' + esc(e.title) + '</b><span>' + DOW[d.getDay()] + ' ' + esc(e.time) + '</span></span>' +
          '<span class="ps-c">' + I.cal + 'Add to calendar</span></button></li>';
    }).join('');
    $('#lineupN').textContent = plural(games.length, 'game');
    /* arrows, keyboard and pointer depth */
    var rail = $('#wallRail'), prev = $('#wallPrev'), next = $('#wallNext');
    var sync = function () { prev.disabled = rail.scrollLeft < 4; next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4; };
    var step = function (dir) { var w = $('.po', wall).getBoundingClientRect().width + 20; rail.scrollBy({ left: dir * Math.max(w, Math.floor(rail.clientWidth / w) * w - w), behavior: RM ? 'auto' : 'smooth' }); };
    prev.onclick = function () { step(-1); }; next.onclick = function () { step(1); };
    rail.addEventListener('scroll', debounce(sync, 60), { passive: true }); addEventListener('resize', debounce(sync, 150)); sync();
    wall.addEventListener('keydown', function (ev) {
      var k = ev.key; if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(k) < 0) return;
      var items = $$('.po', wall), cur = ev.target.closest('.po'), i = items.indexOf(cur), sel = ev.target.classList.contains('po-stub') ? '.po-stub' : '.po-a';
      var j = k === 'Home' ? 0 : k === 'End' ? items.length - 1 : i + (k === 'ArrowRight' ? 1 : -1);
      if (j < 0 || j >= items.length) return;
      ev.preventDefault(); var t = $(sel, items[j]); t.focus({ preventScroll: true }); items[j].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM ? 'auto' : 'smooth' });
    });
    if (FINE && !RM) {
      wall.addEventListener('pointermove', function (ev) {
        var po = ev.target.closest('.po'); if (!po) return;
        var r = po.getBoundingClientRect();
        po.style.setProperty('--px', ((ev.clientX - r.left) / r.width * 2 - 1).toFixed(3));
        po.style.setProperty('--py', ((ev.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      });
      wall.addEventListener('pointerout', function (ev) { var po = ev.target.closest('.po'); if (po && !po.contains(ev.relatedTarget)) { po.style.removeProperty('--px'); po.style.removeProperty('--py'); } });
    }
  }
  pages.home = function () {
    var ws = weekStart(TODAY), we = E.addDays(ws, 6), wk = E.events(ws, we), used = {};
    var lead = leadEvent();
    $('#lwSub').textContent = 'Trading card and tabletop games in Gibsonia, PA. ' + plural(wk.length, 'event') + ' on the calendar from ' + dMD(ws) + ' to ' + dMD(we) + '.';
    /* Tonight card */
    var tn = $('#tonight');
    if (lead) {
      var n = evName(lead), tk = E.ticketFor(lead), h = E.hours();
      var also = E.events(lead.day, lead.day).filter(function (e) { return e !== lead && !isOver(e); });
      tn.className = 'tonight g'; tn.style.setProperty('--g', gc(n));
      tn.innerHTML = '<div class="tn-top"><span class="tn-when' + (isLive(lead) ? ' live' : '') + '"><i aria-hidden="true"></i>' + esc(whenWord(lead)) + '</span><span class="tn-day">' + esc(dLong(lead.day)) + '</span></div>' +
        '<span class="tn-g"><i></i>' + esc(n) + '</span>' +
        '<h2>' + esc(lead.title) + '</h2>' +
        '<p class="tn-time">' + esc(timeRange(lead)) + '</p>' +
        (lead.note ? '<p class="tn-note">' + esc(lead.note) + '</p>' : '') +
        '<div class="tn-acts"><a class="btn light" href="' + DISCORD + '" target="_blank" rel="noopener">' + I.disc + 'Join on Discord</a><button class="btn ghost" type="button" data-ics="' + esc(evId(lead)) + '">' + I.cal + 'Add to calendar</button>' + (tk ? '<a class="btn ghost" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + '</div>' +
        (also.length ? '<div class="tn-also"><b>Also ' + (lead.day === TODAY ? 'tonight' : 'that day') + '</b><ul>' + also.slice(0, 3).map(function (e) { return '<li class="g"' + gs(evName(e)) + '><i></i>' + esc(e.time) + ', ' + esc(evName(e)) + ': ' + esc(e.title) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<p class="tn-shop">' + I.store + '<span>' + esc(h.text) + '. 5321 William Flinn Hwy, Gibsonia.</span></p>';
    } else tn.innerHTML = '<h2>No events on the calendar</h2><p class="tn-note">Check back soon, or ask on Discord.</p><div class="tn-acts"><a class="btn light" href="' + DISCORD + '" target="_blank" rel="noopener">Join on Discord</a></div>';
    /* the week strip */
    var out = '';
    for (var k = 0; k < 7; k++) {
      var d = E.addDays(ws, k), evs = wk.filter(function (e) { return e.day === d; }), past = d < TODAY, dd = dObj(d);
      var shown = evs.length > 4 ? evs.slice(0, 3) : evs, more = evs.length - shown.length;
      out += '<div class="day' + (d === TODAY ? ' today' : '') + (past ? ' past' : '') + '" role="listitem" aria-label="' + esc(DOWL[dd.getDay()] + ', ' + dMD(d) + (d === TODAY ? ', today' : '') + ', ' + plural(evs.length, 'event')) + '"' + (d === TODAY ? ' id="stripToday"' : '') + '>' +
        '<div class="dh"><b>' + (d === TODAY ? 'Today' : DOW[dd.getDay()]) + '</b><span>' + dd.getDate() + '</span></div>' +
        '<ul class="evs">' + (evs.length ? shown.map(function (e) {
          return '<li class="ev g' + (isOver(e) ? ' over' : '') + (isLive(e) ? ' now' : '') + '"' + gs(evName(e)) + '><a href="' + L.ev(e) + '"><time>' + esc(e.time) + '</time><span class="eg"><i></i>' + esc(evName(e)) + '</span><span class="et">' + esc(e.title) + '</span></a></li>';
        }).join('') + (more > 0 ? '<li class="more"><a href="events.html?view=week&amp;week=' + ws + '">' + more + ' more</a></li>' : '') : '<li class="quiet">' + (past ? 'No events' : 'Open play, no events') + '</li>') + '</ul>' +
        '</div>';
    }
    $('#strip').innerHTML = out;
    var st = $('#stripToday'), sw = $('.strip-wrap');
    if (st && sw.scrollWidth > sw.clientWidth) sw.scrollLeft = st.offsetLeft - 12;

    renderWall(used);

    /* game sections: games in calendar order, each opens with its next night */
    var order = [], seenG = {};
    upcoming().forEach(function (e) { var g = evGame(e); if (g && !seenG[g]) { seenG[g] = 1; order.push([g, e]); } });
    var by = function (g, t) { return E.all.filter(function (p) { return p.game === g && p.type === t; }); };
    var fresh = function (list, n) {
      var l = E.distinct(E.sort(list, 'new').filter(function (p) { return !used[E.lineKey(p)]; }), n);
      l.forEach(function (p) { used[E.lineKey(p)] = 1; });
      return l;
    };
    var secs = order.filter(function (o) { return by(o[0], 'Sealed').length >= 8; }).slice(0, 5);
    var html = secs.map(function (o, si) {
      var g = o[0], e = o[1], total = E.all.filter(function (p) { return p.game === g; }).length;
      var rows = [['Sealed', fresh(by(g, 'Sealed'), 10)]];
      ['Singles', 'Graded', 'Supplies'].some(function (t) { var l = by(g, t); if (l.length >= 4) { rows.push([t, fresh(l, 10)]); return true; } return false; });
      return '<section class="gsec g' + (si % 2 ? ' flip' : '') + '"' + gs(g) + ' aria-labelledby="gs-' + si + '"><div class="wrap gsec-in">' +
        '<div class="gsec-side"><h2 id="gs-' + si + '"><i></i>' + esc(E.gameName(g)) + '</h2>' + ticketHTML(e, { note: true }) +
        '<a class="more" href="' + L.shop({ game: [g] }) + '">Shop all ' + esc(E.gameName(g)) + ' <span>(' + total + ')</span></a></div>' +
        '<div class="gsec-rows">' + rows.map(function (r, ri) {
          return '<div class="row"><div class="rh"><h3>' + esc(typeName(r[0])) + '</h3><a class="more" href="' + L.shop({ game: [g], type: [r[0]] }) + '">See all ' + by(g, r[0]).length + '</a>' +
            '<span class="rnav"><button type="button" class="ib" data-scroll="-1" aria-label="Scroll ' + esc(E.gameName(g) + ' ' + lowerType(r[0])) + ' back">' + I.left + '</button><button type="button" class="ib" data-scroll="1" aria-label="Scroll ' + esc(E.gameName(g) + ' ' + lowerType(r[0])) + ' forward">' + I.right + '</button></span></div>' +
            '<div class="rail" tabindex="-1">' + r[1].map(function (p) { return card(p, { w: 240 }); }).join('') + '</div></div>';
        }).join('') + '</div></div></section>';
    }).join('');
    var rest = order.filter(function (o) { return secs.indexOf(o) < 0 && E.all.some(function (p) { return p.game === o[0]; }); });
    if (rest.length) html += '<section class="gmore wrap" aria-labelledby="gm-h"><h2 id="gm-h">Also on the calendar</h2><ul>' + rest.map(function (o) {
      return '<li class="g"' + gs(o[0]) + '><a href="' + L.shop({ game: [o[0]] }) + '"><i></i><b>' + esc(E.gameName(o[0])) + '</b><span>' + esc(whenWord(o[1]) === 'Tonight' || whenWord(o[1]) === 'Happening now' ? 'Tonight' : DOW[dObj(o[1].day).getDay()] + ' ' + dMD(o[1].day)) + ', ' + esc(o[1].time) + '. ' + esc(o[1].title) + '</span><em>Shop ' + E.all.filter(function (p) { return p.game === o[0]; }).length + '</em></a></li>';
    }).join('') + '</ul></section>';
    $('#gsecs').innerHTML = html;
    $('#gsecs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-scroll]'); if (!b) return;
      var rail = $('.rail', b.closest('.row'));
      rail.scrollBy({ left: (+b.getAttribute('data-scroll')) * rail.clientWidth * .85, behavior: RM ? 'auto' : 'smooth' });
    });
    var syncRails = function () { $$('.gsec .row').forEach(function (r) { var rail = $('.rail', r), b = $$('[data-scroll]', r); b[0].disabled = rail.scrollLeft < 4; b[1].disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4; }); };
    $$('.gsec .rail').forEach(function (r) { r.addEventListener('scroll', debounce(syncRails, 60), { passive: true }); });
    syncRails(); addEventListener('resize', debounce(syncRails, 150));

    /* every game: the color index */
    var counts = E.countBy('game'), plays = {};
    E.events(TODAY, we).forEach(function (e) { var g = evGame(e); if (g && !plays[g]) plays[g] = e; });
    $('#gindex').innerHTML = E.GROUPS.map(function (grp) {
      var li = grp[1].filter(function (x) { return counts[x]; });
      return '<div class="ig"><h3>' + esc(grp[0]) + '</h3><ul>' + li.map(function (x) {
        var pl = plays[x === 'Japanese Pokémon' ? 'Pokémon' : x];
        return '<li><a class="g" href="' + L.shop({ game: [x] }) + '"' + gs(x) + '><i></i><b>' + esc(E.gameName(x)) + '</b><span class="c">' + counts[x] + '</span>' + (pl ? '<em>' + (pl.day === TODAY ? 'Tonight' : DOW[dObj(pl.day).getDay()]) + '</em>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    var tc = E.countBy('type');
    $('#types').innerHTML = '<h3>Shop by type</h3><div>' + ['Singles', 'Sealed', 'Graded', 'Tabletop', 'Supplies', 'Event tickets'].filter(function (t) { return tc[t]; }).map(function (t) { return '<a href="' + L.shop({ type: [t] }) + '"><b>' + esc(typeName(t)) + '</b><span>' + tc[t] + '</span></a>'; }).join('') + '</div>';
    hoursBlock();
  };
  function hoursBlock() {
    var h = E.hours(), ob = $('#openb');
    if (!ob) return;
    ob.className = 'openb' + (h.open ? '' : ' c'); ob.innerHTML = '<i></i>' + esc(h.text);
    var rows = [['Monday', 1], ['Tuesday', 2], ['Wednesday', 3], ['Thursday', 4], ['Friday', 5], ['Saturday', 6], ['Sunday', 0]];
    $('#hrs').insertAdjacentHTML('beforeend', '<tbody>' + rows.map(function (r) { var on = r[1] === h.wd; return '<tr' + (on ? ' class="on"' : '') + '><th scope="row">' + r[0] + (on ? ' <span>(today)</span>' : '') + '</th><td>10:30 AM to ' + (r[1] === 1 || r[1] === 2 ? '5:30' : '6:30') + ' PM</td></tr>'; }).join('') + '</tbody>');
  }

  /* ---------------- SHOP ---------------- */
  /* Local copy of the engine filter with one extra group, "On sale" (noted in NOTES.md). */
  var PR = {}; E.PRICES.forEach(function (r) { PR[r[0]] = r; });
  function F(st) {
    var base = st.q ? E.search(st.q) : E.all.slice();
    var keys = ['game', 'type', 'grader', 'price', 'sale'];
    var m = function (p, k) {
      if (k === 'sale') return !st.sale || p.compare > p.price;
      var v = st[k]; if (!v || !v.length) return true;
      if (k === 'price') return v.some(function (id) { var r = PR[id]; return r && p.price >= r[2] && p.price < r[3]; });
      return v.indexOf(p[k]) > -1;
    };
    var keep = function (skip) { return base.filter(function (p) { return keys.every(function (k) { return k === skip || m(p, k); }); }); };
    var res = keep(null), fac = {};
    ['game', 'type', 'grader', 'price'].forEach(function (k) {
      var pool = keep(k), c = {};
      if (k === 'price') E.PRICES.forEach(function (r) { c[r[0]] = pool.filter(function (p) { return p.price >= r[2] && p.price < r[3]; }).length; });
      else pool.forEach(function (p) { var v = p[k]; if (v) c[v] = (c[v] || 0) + 1; });
      fac[k] = c;
    });
    fac.sale = keep('sale').filter(function (p) { return p.compare > p.price; }).length;
    var pre = keep('grader');
    fac.showGrader = pre.length > 0 && pre.every(function (p) { return p.type === 'Graded'; });
    if (st.sort && st.sort !== 'featured') res = E.sort(res, st.sort);
    return { list: res, facets: fac };
  }
  pages.shop = function () {
    var PER = 24, st = readState(), sheet = $('#sheet'), showAllGames = false, openDrop = null;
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
      if (g.length > 1 && g.length < 4 && !t.length) return g.map(E.gameName).join(', ');
      if (g.length > 1 && !t.length) return g.length + ' games';
      if (s.sale && !g.length && !t.length) return 'On sale';
      return 'Shop all';
    }
    var labelOf = function (k, v) { return k === 'price' ? (PR[v] || [0, v])[1] : k === 'game' ? E.gameName(v) : k === 'type' ? typeName(v) : v; };
    function listHTML(key, vals, counts, pre) {
      var sel = st[key] || [];
      return '<ul class="opts">' + vals.map(function (v) {
        var val = Array.isArray(v) ? v[0] : v, lab = Array.isArray(v) ? v[1] : labelOf(key, v);
        var c = counts[val] || 0, on = sel.indexOf(val) > -1, dis = !c && !on;
        return '<li><label' + (dis ? ' class="dis"' : '') + '><input type="checkbox" data-k="' + key + '" value="' + esc(val) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span class="bx">' + I.check + '</span><span class="lb">' + esc(lab) + '</span><small>(' + c + ')</small></label></li>';
      }).join('') + '</ul>';
    }
    function gameChips(f, all) {
      var vals = Object.keys(E.countBy('game')).sort(function (a, b) { return (f.game[b] || 0) - (f.game[a] || 0) || a.localeCompare(b); });
      var sel = st.game || [], items = vals;
      if (!all && vals.length > 10) { items = vals.slice(0, 9); sel.forEach(function (v) { if (items.indexOf(v) < 0) items.push(v); }); }
      return items.map(function (g) {
        var c = f.game[g] || 0, on = sel.indexOf(g) > -1, dis = !c && !on;
        return '<button type="button" class="gchip g" data-gk="' + esc(g) + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') + gs(g) + '><i></i>' + esc(E.gameName(g)) + '<small>(' + c + ')</small></button>';
      }).join('') + (!all && vals.length > 10 ? '<button type="button" class="tchip" data-moreg>All ' + vals.length + ' games</button>' : '');
    }
    function render(push) {
      var r = F(st), f = r.facets, n = r.list.length, pagesN = Math.max(1, Math.ceil(n / PER));
      if (st.page > pagesN) st.page = pagesN;
      var T = title(st);
      document.title = T + TAG;
      var base = [['Home', 'index.html'], ['Shop all', 'shop.html']];
      if (T !== 'Shop all') base.push([T, '#']);
      var one = st.game && st.game.length === 1 && !st.q ? st.game[0] : null, nx = one && nextFor(one);
      $('#pband').className = 'pband' + (one ? ' g' : '');
      if (one) $('#pband').style.setProperty('--g', gc(one)); else $('#pband').style.removeProperty('--g');
      $('#band').innerHTML = '<div class="pb-t">' + crumbs(base) + '<h1>' + (one ? '<i class="sw" aria-hidden="true"></i>' : '') + esc(T) + '</h1><p>' + (st.q ? n.toLocaleString() + ' ' + (n === 1 ? 'product matches' : 'products match') + ' your search.' : n.toLocaleString() + ' in stock.') + ' Order online for pickup in Gibsonia or shipping.</p></div>' + (nx ? ticketHTML(nx, { cls: 'inband' }) : '');
      /* filters */
      $('#gchips').innerHTML = gameChips(f, showAllGames);
      var typeVals = E.TYPES.filter(function (t) { return f.type[t] || (st.type || []).indexOf(t) > -1; });
      var groups = [['type', 'Type', typeVals, f.type]];
      if (f.showGrader) groups.push(['grader', 'Grader', E.GRADERS, f.grader]);
      groups.push(['price', 'Price', E.PRICES.map(function (p) { return [p[0], p[1]]; }), f.price]);
      $('#drops').innerHTML = groups.map(function (g) {
        var nsel = (st[g[0]] || []).length;
        return '<div class="drop' + (nsel ? ' has' : '') + '"><button type="button" class="dbtn" aria-expanded="' + (openDrop === g[0]) + '" aria-controls="dp-' + g[0] + '" data-drop="' + g[0] + '">' + g[1] + (nsel ? ' <b>' + nsel + '</b>' : '') + I.chev + '</button><div class="dpanel" id="dp-' + g[0] + '"' + (openDrop === g[0] ? '' : ' hidden') + '>' + listHTML(g[0], g[2], g[3]) + '</div></div>';
      }).join('') + '<button type="button" class="tchip sale" data-sale aria-pressed="' + !!st.sale + '"' + (!f.sale && !st.sale ? ' disabled' : '') + '>On sale <small>(' + f.sale + ')</small></button>';
      /* phone sheet: the same groups stacked */
      $('#sheetB').innerHTML = '<div class="sg"><label class="sgl" for="sortM">Sort by</label><select id="sortM" class="sel">' + E.SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (st.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>' +
        '<div class="sg"><h3>Game</h3><div class="chiprail">' + gameChips(f, true) + '</div></div>' +
        groups.map(function (g) { return '<div class="sg"><h3>' + g[1] + '</h3>' + listHTML(g[0], g[2], g[3]) + '</div>'; }).join('') +
        '<div class="sg"><h3>Deals</h3><button type="button" class="tchip sale" data-sale aria-pressed="' + !!st.sale + '"' + (!f.sale && !st.sale ? ' disabled' : '') + '>On sale <small>(' + f.sale + ')</small></button></div>';
      $('#sheetN').textContent = 'Show ' + n.toLocaleString() + ' ' + (n === 1 ? 'result' : 'results');
      /* applied pills, shown once */
      var pills = [];
      if (st.q) pills.push(['q', st.q, 'Search: ' + st.q]);
      ['game', 'type', 'grader', 'price'].forEach(function (k) { (st[k] || []).forEach(function (v) { pills.push([k, v, labelOf(k, v)]); }); });
      if (st.sale) pills.push(['sale', '1', 'On sale']);
      $('#applied').innerHTML = pills.map(function (p) { return '<button type="button"' + (p[0] === 'game' ? ' class="g"' + gs(p[1]) : '') + ' data-rm-k="' + p[0] + '" data-rm-v="' + esc(p[1]) + '" aria-label="Remove ' + esc(p[2]) + '">' + (p[0] === 'game' ? '<i></i>' : '') + esc(p[2]) + I.x + '</button>'; }).join('') + (pills.length ? '<button type="button" class="clear" data-clearall>Clear all</button>' : '');
      $('#fcount').textContent = pills.length ? pills.length : '';
      $('#cnt').innerHTML = n ? 'Showing <b>' + ((st.page - 1) * PER + 1) + '</b> to <b>' + Math.min(n, st.page * PER) + '</b> of <b>' + n.toLocaleString() + '</b>' : '<b>0</b> products';
      $('#sortD').value = st.sort;
      var grid = $('#grid');
      if (!n) {
        var last = pills[pills.length - 1];
        grid.className = 'gridempty';
        grid.innerHTML = '<div class="empty"><h2>' + (st.q && pills.length === 1 ? 'No results for “' + esc(st.q) + '”' : 'No products match') + '</h2><p>' + (pills.length > 1 ? 'Try removing a filter, or ' : '') + (st.q ? (pills.length > 1 ? 'check the spelling.' : 'Check the spelling, or start from a game below.') : (pills.length > 1 ? 'start' : 'Start') + ' from a game below.') + '</p><div class="acts">' +
          (last && pills.length > 1 ? '<button class="btn" type="button" data-rm-k="' + last[0] + '" data-rm-v="' + esc(last[1]) + '">Remove last filter (' + esc(last[2]) + ')</button>' : '') +
          '<button class="btn' + (pills.length > 1 ? ' line' : '') + '" type="button" data-clearall>Clear all</button></div><div class="chips">' + popularChips() + '</div></div>';
        $('#pager').innerHTML = '';
      } else {
        grid.className = 'grid';
        grid.innerHTML = r.list.slice((st.page - 1) * PER, st.page * PER).map(function (p, i) { return card(p, { w: 280, eager: i < 8, q: st.q }); }).join('');
        var ph = '';
        if (pagesN > 1) {
          var a = function (pg, lab, cur, aria) { var hh = shopHref(Object.assign({}, st, { page: pg })); return cur ? '<span aria-current="page">' + lab + '</span>' : '<a href="' + hh + '" data-page="' + pg + '"' + (aria ? ' aria-label="' + aria + '"' : '') + '>' + lab + '</a>'; };
          ph += st.page > 1 ? a(st.page - 1, I.left, false, 'Previous page') : '<span class="dis" aria-hidden="true">' + I.left + '</span>';
          var nums = [1, st.page - 1, st.page, st.page + 1, pagesN].filter(function (x, i, arr) { return x >= 1 && x <= pagesN && arr.indexOf(x) === i; }).sort(function (x, y) { return x - y; });
          nums.forEach(function (x, i) { if (i && x - nums[i - 1] > 1) ph += '<span class="gap" aria-hidden="true">…</span>'; ph += a(x, x, x === st.page, 'Page ' + x); });
          ph += st.page < pagesN ? a(st.page + 1, I.right, false, 'Next page') : '<span class="dis" aria-hidden="true">' + I.right + '</span>';
        }
        $('#pager').innerHTML = ph;
      }
      if (push) { var href = shopHref(st); if (push === 'replace') history.replaceState(null, '', href); else history.pushState(null, '', href); }
      var act = (!st.q && !st.game && st.type && st.type.length === 1 && ({ Singles: 'Singles', Sealed: 'Sealed', Graded: 'Graded' })[st.type[0]]) || 'Shop all';
      $$('.nl a').forEach(function (a) { if (a.textContent === act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
    function toTop() { var stick = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--stick'), 10) || 140; var y = $('#applied').getBoundingClientRect().top + scrollY - stick - 8; if (scrollY > y) scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); }
    function dropGraderIfHidden() { if (st.grader && !F(st).facets.showGrader) delete st.grader; }
    function toggle(k, v, on) {
      var arr = (st[k] || []).slice(), i = arr.indexOf(v);
      if (on && i < 0) arr.push(v); if (!on && i > -1) arr.splice(i, 1);
      if (arr.length) st[k] = arr; else delete st[k];
      dropGraderIfHidden(); st.page = 1; render(true);
    }
    var refocus = function (sel, root) { var el = $(sel, root); if (el && !el.disabled) el.focus(); };
    [$('#fbar'), sheet].forEach(function (root) {
      root.addEventListener('change', function (e) {
        var c = e.target;
        if (c.id === 'sortM') { st.sort = c.value; st.page = 1; render(true); refocus('#sortM', sheet); return; }
        var k = c.getAttribute('data-k'); if (!k) return;
        toggle(k, c.value, c.checked);
        refocus('input[data-k="' + k + '"][value="' + CSS.escape(c.value) + '"]', root);
      });
      root.addEventListener('click', function (e) {
        var g = e.target.closest('[data-gk]');
        if (g) { var v = g.getAttribute('data-gk'); toggle('game', v, g.getAttribute('aria-pressed') !== 'true'); refocus('[data-gk="' + CSS.escape(v) + '"]', root); return; }
        if (e.target.closest('[data-moreg]')) { showAllGames = true; render(); refocus('#gchips [data-gk]:not([disabled])', root); return; }
        if (e.target.closest('[data-sale]')) { st.sale = !st.sale; if (!st.sale) delete st.sale; st.page = 1; render(true); refocus('[data-sale]', root); return; }
        var d = e.target.closest('[data-drop]');
        if (d) { var k = d.getAttribute('data-drop'); openDrop = openDrop === k ? null : k; $$('.dpanel', root).forEach(function (p) { p.hidden = p.id !== 'dp-' + openDrop; }); $$('[data-drop]', root).forEach(function (b) { b.setAttribute('aria-expanded', b.getAttribute('data-drop') === openDrop); }); if (openDrop) refocus('#dp-' + openDrop + ' input:not([disabled])', root); }
      });
    });
    document.addEventListener('click', function (e) { if (openDrop && !e.target.closest('.drop')) { openDrop = null; $$('.dpanel').forEach(function (p) { p.hidden = true; }); $$('[data-drop]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); } });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (openDrop) { var b = $('[data-drop="' + openDrop + '"]'); openDrop = null; $$('.dpanel').forEach(function (p) { p.hidden = true; }); $$('[data-drop]').forEach(function (x) { x.setAttribute('aria-expanded', 'false'); }); if (b) b.focus(); }
      else if (sheet.classList.contains('on')) setSheet(false);
    });
    $('#sortD').addEventListener('change', function () { st.sort = this.value; st.page = 1; render(true); });
    document.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm-k]');
      if (rm) {
        var k = rm.getAttribute('data-rm-k'), v = rm.getAttribute('data-rm-v');
        if (k === 'q') { delete st.q; $('#sq').value = ''; } else if (k === 'sale') delete st.sale; else { st[k] = (st[k] || []).filter(function (x) { return x !== v; }); if (!st[k].length) delete st[k]; }
        dropGraderIfHidden(); st.page = 1; render(true); var f1 = $('#applied button') || $('#gchips button'); if (f1) f1.focus(); return;
      }
      if (e.target.closest('[data-clearall]')) { st = { sort: st.sort, page: 1 }; $('#sq').value = ''; render(true); if (!sheet.classList.contains('on')) { var f2 = $('#gchips button'); if (f2) f2.focus(); } return; }
      var pg = e.target.closest('[data-page]');
      if (pg && pg.closest('#pager')) { e.preventDefault(); st.page = +pg.getAttribute('data-page'); render(true); toTop(); }
    });
    window.__shopSearch = function (q) { st = { q: q, sort: st.sort, page: 1 }; render(true); toTop(); };
    addEventListener('popstate', function () { st = readState(); $('#sq').value = st.q || ''; render(); });
    /* phone sheet */
    var sb = $('#fopen');
    function setSheet(on) {
      sheet.classList.toggle('on', on); document.body.classList.toggle('lock', on); sb.setAttribute('aria-expanded', on);
      if (on) { sheet.removeAttribute('inert'); $('#fclose').focus(); } else { sheet.setAttribute('inert', ''); sb.focus(); }
    }
    sb.onclick = function () { setSheet(true); };
    $('#fclose').onclick = function () { setSheet(false); };
    $('#sheetN').onclick = function () { setSheet(false); toTop(); };
    sheet.addEventListener('keydown', function (e) { if (e.key === 'Tab' && sheet.classList.contains('on')) trapIn(sheet, e); });
    mq.addEventListener('change', function () { if (!mq.matches && sheet.classList.contains('on')) setSheet(false); });
    render();
  };

  /* ---------------- PRODUCT ---------------- */
  pages.product = function () {
    var h = new URLSearchParams(location.search).get('h'), p = E.get(h);
    var root = $('#pmain');
    if (!p) {
      document.title = 'Product not found' + TAG;
      root.innerHTML = '<div class="wrap"><div class="nf"><h1>Product not found</h1><p>This item may have sold, or the link is old. Search the shop, or start from a game.</p><form action="shop.html" role="search" class="nf-s"><label class="sr" for="nfq">Search the shop</label><input id="nfq" name="q" type="search" placeholder="Search cards, boxes, games"><button class="btn" type="submit">Search</button></form><div class="chips">' + popularChips() + '</div></div></div>';
      return;
    }
    var x = E.parse(p), slab = p.type === 'Graded', imgs = p.imgs.length ? p.imgs : [''], idx = 0;
    document.title = p.title + TAG;
    var sh = E.short(p);
    var cr = [['Home', 'index.html'], [E.gameName(p.game), L.shop({ game: [p.game] })], [typeName(p.type), L.shop({ game: [p.game], type: [p.type] })], [sh.length > 48 ? sh.slice(0, 46) + '…' : sh, '#']];
    var longT = p.title.length > 90, shownT = longT ? E.short(p) : p.title;
    var specs = [];
    if (x.kind === 'single') { if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.condition) specs.push(['Condition', x.condition]); }
    if (x.kind === 'graded') { specs.push(['Grader', p.grader]); specs.push(['Grade', p.grade]); if (x.name) specs.push(['Card', x.name]); if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.cert) specs.push(['Cert number', x.cert]); }
    if (x.kind === 'sealed') { if (x.format) specs.push(['What it is', x.format]); if (x.code) specs.push(['Set code', x.code]); }
    if (x.lang) specs.push(['Language', x.lang]);
    specs.push(['Game', E.gameName(p.game)]);
    if (longT) specs.push(['Full listing name', p.title]);
    if (p.vendor && !/^Elite 4/i.test(p.vendor)) specs.push(['Publisher', p.vendor]);
    var body = E.plainBody(p).replace(/^Product Details\s*/i, '');
    if (E.fold(body).replace(/[^a-z0-9]/g, '') === E.fold(p.title).replace(/[^a-z0-9]/g, '')) body = '';
    var inCart = E.cart.qty(p.h);
    var rel = E.related(p, 8);
    var nx = nextFor(p.game);
    var mainW = function () { return Math.min(760, innerWidth); };
    /* the print poster behind the top of the page: this product's photo as a navy and violet duotone,
       or for a graded card the game's own poster (its sealed cutout plus logo), never the slab blown up */
    var pg = p.game === 'Japanese Pokémon' && !cutFor(p.game) ? 'Pokémon' : p.game, pcut = slab ? cutFor(pg) || cutFor('Pokémon') : null;
    var artSrc = slab ? '../assets/hero/' + pcut.k + '.webp' : E.img(imgs[0], 600);
    var plogo = slab ? logoFor(pg) : '';
    var poster = '<div class="pp g' + (slab ? ' gr' : '') + '" id="pp" aria-hidden="true"' + gs(p.game) + '><span class="pp-art"><img src="' + artSrc + '" alt="" width="600" height="600" data-deco></span><span class="pp-ink"></span><span class="pp-word">' + esc(E.gameName(pg).replace(/:.*/, '')) + '</span></div>';
    var stub = nx ? '<div class="pp-stub g"' + gs(evName(nx)) + '><span class="pst"><small>Next ' + esc(evName(nx)) + ' night at the shop</small><b>' + esc(nx.title) + '</b><span>' + esc(dLong(nx.day)) + ', ' + esc(nx.time) + '</span></span>' +
      '<span class="pps-a"><button type="button" class="pps-c" data-ics="' + esc(evId(nx)) + '" aria-label="Add ' + esc(nx.title) + ' on ' + esc(dLong(nx.day)) + ' to calendar">' + I.cal + 'Add to calendar</button>' + (E.ticketFor(nx) ? '<a href="' + L.product(E.ticketFor(nx).h) + '">Ticket ' + money(E.ticketFor(nx).price) + '</a>' : '<a href="' + L.ev(nx) + '">Details</a>') + '</span></div>' : '';
    root.classList.add('has-pp');
    root.innerHTML = poster + '<div class="wrap pcr">' + crumbs(cr) + stub + '</div>' +
      '<div class="wrap"><div class="pdp g"' + gs(p.game) + '>' +
      '<div class="gal' + (imgs.length > 1 ? '' : ' one') + '">' +
      (plogo ? '<span class="pp-logo" aria-hidden="true"><img src="' + plogo + '" alt="" width="180" height="90"></span>' : '') + '<div class="main' + (slab ? ' slabbed' : '') + '" id="mainImg" tabindex="0" role="button" aria-label="Open photo full screen' + (imgs.length > 1 ? '. Use the arrow keys to change photos.' : '') + '"><span class="corner" aria-hidden="true"></span><img class="m" id="mimg" src="' + E.img(imgs[0], E.size(mainW())) + '" alt="' + esc(p.title) + '" width="760" height="760" fetchpriority="high"><div class="lens" id="lens"></div>' +
      (imgs.length > 1 ? '<button class="gn p" type="button" aria-label="Previous photo" data-step="-1">' + I.left + '</button><button class="gn n" type="button" aria-label="Next photo" data-step="1">' + I.right + '</button><span class="gcnt" id="gcnt">1 / ' + imgs.length + '</span>' : '') +
      '<span class="zh">' + I.zoom + '<span>' + (FINE ? 'Hover to zoom, click for full screen' : 'Tap for full screen') + '</span></span></div>' +
      (imgs.length > 1 ? '<div class="thumbs" role="group" aria-label="Product photos">' + imgs.map(function (im, i) { return '<button type="button" data-i="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + imgs.length + '" aria-current="' + (i === 0) + '"><img src="' + E.img(im, E.size(72)) + '" alt="" width="72" height="72"></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="info"><div class="kick"><a class="gt g" href="' + L.shop({ game: [p.game] }) + '"' + gs(p.game) + '><i></i>' + esc(E.gameName(p.game)) + '</a><a class="tchip" href="' + L.shop({ type: [p.type] }) + '">' + esc(typeName(p.type)) + '</a>' + (slab ? '<span class="bg-gr">' + esc(p.grader + ' ' + p.grade) + '</span>' : '') + (x.presale ? '<span class="tchip">Presale</span>' : '') + '</div>' +
      '<h1' + (longT ? ' title="' + esc(p.title) + '"' : '') + '>' + esc(shownT) + '</h1>' +
      '<div class="price"><b>' + money(p.price) + '</b>' + (p.compare > p.price ? '<s>' + money(p.compare) + '</s><span class="bg-sale">Sale</span>' : '') + '</div>' +
      '<p class="stock"><i></i>In stock</p>' +
      '<div class="buy" id="buy">' + (slab ? '' : '<span class="qty big" role="group" aria-label="Quantity"><button type="button" id="qm" aria-label="Decrease quantity" disabled>−</button><input id="qv" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Quantity"><button type="button" id="qp" aria-label="Increase quantity">+</button></span>') +
      '<button class="btn big" type="button" id="addMain"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button></div>' +
      (slab ? '<p class="onlyone">Graded cards are one of one, so the quantity is 1.' + (inCart ? ' <a class="link" href="cart.html">View cart</a>' : '') + '</p>' : '') +
      '<p class="spay">Pay in full or in installments with <b>Shop Pay</b> at checkout.</p>' +
      '<div class="pickup">' + I.store + '<div><b>Pickup available at Gibsonia</b><span>Usually ready in 24 hours. 5321 William Flinn Hwy, Suite 2.</span></div></div>' +
      '<p class="ask"><a class="link" href="visit.html?ask=' + encodeURIComponent(p.title) + '#form">' + I.ask + 'Ask a question</a></p>' +
      '<div class="specs"><h2>Details</h2><dl>' + specs.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' + (slab ? '<p class="note">Ask for more photos of this slab before you buy.</p>' : '') + '</div>' +
      (body ? '<div class="desc"><h2>Description</h2><div class="body" id="dbody">' + esc(body) + '</div><button class="lnk tog" type="button" id="dtog" hidden>Read more</button></div>' : '') +
      '</div></div>' +
      (rel.length ? '<section class="rel" aria-labelledby="relh"><div class="sh"><h2 id="relh">You may also like</h2><a class="more" href="' + L.shop({ game: [p.game], type: [p.type] }) + '">More ' + esc(E.gameName(p.game) + ' ' + lowerType(p.type)) + '</a></div><div class="grid">' + rel.map(function (q) { return card(q, { w: 240 }); }).join('') + '</div></section>' : '') + '</div>' +
      '<div class="sbar g" id="sbar" aria-hidden="true"' + gs(p.game) + '><div class="in wrap"><img src="' + E.img(imgs[0], E.size(52)) + '" alt="" width="52" height="52"><div class="t"><b>' + esc(p.title) + '</b><span>' + money(p.price) + '</span></div><button class="btn" type="button" id="addBar" tabindex="-1"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button></div></div>' +
      '<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden><div class="bar"><span id="lbc"></span><button class="x" type="button" id="lbx" aria-label="Close photo viewer">' + I.x + '</button></div><div class="stagez" id="lbs"><img id="lbi" alt=""></div><p class="hint">' + (FINE ? 'Scroll or press + and − to zoom. Drag to move. Arrow keys change photos.' : 'Pinch to zoom, drag to move, swipe to change photos.') + '</p></div>';

    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.title, image: imgs.filter(Boolean).map(function (i) { return E.img(i, 1200); }), offers: { '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock' } });
    document.head.appendChild(ld);

    /* gallery */
    var mimg = $('#mimg'), main = $('#mainImg'), lens = $('#lens');
    var setImg = function (i) {
      idx = (i + imgs.length) % imgs.length;
      mimg.src = E.img(imgs[idx], E.size(Math.min(main.clientWidth || mainW(), 760)));
      $$('.thumbs button').forEach(function (b, j) { b.setAttribute('aria-current', j === idx); });
      if ($('#gcnt')) $('#gcnt').textContent = (idx + 1) + ' / ' + imgs.length;
      lens.style.backgroundImage = '';
    };
    $$('.thumbs button').forEach(function (b) { b.onclick = function () { setImg(+b.getAttribute('data-i')); }; });
    main.addEventListener('click', function (e) { var s = e.target.closest('[data-step]'); if (s) { e.stopPropagation(); setImg(idx + (+s.getAttribute('data-step'))); return; } openLb(); });
    main.addEventListener('keydown', function (e) { if (e.target !== main) return; if (e.key === 'ArrowLeft') { e.preventDefault(); setImg(idx - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); setImg(idx + 1); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(); } });
    if (FINE) {
      main.addEventListener('pointermove', function (e) {
        if (e.target.closest('.gn')) { main.classList.remove('zoom'); return; }
        var r = main.getBoundingClientRect(), xx = (e.clientX - r.left) / r.width, yy = (e.clientY - r.top) / r.height;
        if (!lens.style.backgroundImage) { lens.style.backgroundImage = 'url("' + E.img(imgs[idx], 1800) + '")'; lens.style.backgroundSize = (r.width * 2.4) + 'px ' + (r.height * 2.4) + 'px'; }
        lens.style.backgroundPosition = (xx * 100) + '% ' + (yy * 100) + '%';
        main.classList.add('zoom');
      });
      main.addEventListener('pointerleave', function () { main.classList.remove('zoom'); });
    }
    var sx = null; main.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40 && imgs.length > 1) { setImg(idx + (dx < 0 ? 1 : -1)); main.dataset.swiped = 1; setTimeout(function () { delete main.dataset.swiped; }, 300); } });
    main.addEventListener('click', function (e) { if (main.dataset.swiped) e.stopImmediatePropagation(); }, true);
    setTimeout(function () { setImg(0); }, 0); /* refetch at the drawn width */
    /* poster height: desktop to below the buy box (and the photo), phones to just under the photo */
    var pp = $('#pp'), pdpEl = $('.pdp', root);
    var sizePP = function () {
      var top = root.getBoundingClientRect().top, pdpTop = pdpEl.getBoundingClientRect().top - top, stacked = innerWidth <= 1040;
      var inset = main.getBoundingClientRect().top - $('.gal', root).getBoundingClientRect().top;
      var galB = pdpTop + inset * 2 + main.offsetHeight, buyB = $('#buy').getBoundingClientRect().bottom - top + 40;
      pp.style.height = Math.round(stacked ? pdpTop + inset + main.offsetHeight * .92 : Math.max(galB, buyB)) + 'px';
    };
    sizePP(); addEventListener('resize', debounce(sizePP, 120)); if (document.fonts) document.fonts.ready.then(sizePP);

    /* lightbox with zoom + pan */
    var lb = $('#lb'), lbi = $('#lbi'), lbs = $('#lbs'), z = 1, tx = 0, ty = 0;
    var apply = function () { lbi.style.setProperty('--z', z); lbi.style.setProperty('--tx', tx + 'px'); lbi.style.setProperty('--ty', ty + 'px'); };
    var lbSet = function (i) { idx = (i + imgs.length) % imgs.length; lbi.src = E.img(imgs[idx], 2048); lbi.alt = p.title + ', photo ' + (idx + 1); $('#lbc').textContent = 'Photo ' + (idx + 1) + ' of ' + imgs.length; z = 1; tx = ty = 0; apply(); };
    var lbOpener;
    function openLb() { lbOpener = document.activeElement; lbSet(idx); lb.hidden = false; document.body.classList.add('lock'); $('#lbx').focus(); }
    function closeLb() { lb.hidden = true; document.body.classList.remove('lock'); setImg(idx); (lbOpener && lbOpener !== document.body && document.contains(lbOpener) ? lbOpener : main).focus(); }
    $('#lbx').onclick = closeLb;
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); closeLb(); }
      else if (e.key === 'ArrowRight') lbSet(idx + 1); else if (e.key === 'ArrowLeft') lbSet(idx - 1);
      else if (e.key === '+' || e.key === '=') { z = Math.min(4, z + 0.5); apply(); } else if (e.key === '-') { z = Math.max(1, z - 0.5); if (z === 1) tx = ty = 0; apply(); }
      else if (e.key === 'Tab') { e.preventDefault(); $('#lbx').focus(); }
    });
    lbs.addEventListener('wheel', function (e) { e.preventDefault(); z = Math.min(4, Math.max(1, z - e.deltaY * 0.0025)); if (z === 1) tx = ty = 0; apply(); }, { passive: false });
    var pts = {}, startD = 0, startZ = 1, last = null, swipeX = null;
    lbs.addEventListener('pointerdown', function (e) { lbs.setPointerCapture(e.pointerId); pts[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(pts); if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; startD = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; startZ = z; } last = [e.clientX, e.clientY]; swipeX = e.clientX; });
    lbs.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var k = Object.keys(pts);
      if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; z = Math.min(4, Math.max(1, startZ * Math.hypot(a[0] - b[0], a[1] - b[1]) / startD)); apply(); }
      else if (z > 1 && last) { tx += (e.clientX - last[0]) / z; ty += (e.clientY - last[1]) / z; last = [e.clientX, e.clientY]; apply(); }
    });
    var up = function (e) { var k = Object.keys(pts).length; delete pts[e.pointerId]; if (k === 1 && z === 1 && swipeX !== null && Math.abs(e.clientX - swipeX) > 60 && imgs.length > 1) lbSet(idx + (e.clientX < swipeX ? 1 : -1)); if (!Object.keys(pts).length) { last = null; swipeX = null; } };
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
    var db = $('#dbody'), dt = $('#dtog');
    if (db && db.scrollHeight > 280) { db.classList.add('clip'); dt.hidden = false; dt.setAttribute('aria-expanded', 'false'); dt.onclick = function () { var c = db.classList.toggle('clip'); dt.textContent = c ? 'Read more' : 'Show less'; dt.setAttribute('aria-expanded', !c); }; }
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
      if (!lines.length) { root.innerHTML = emptyCartHTML(); return; }
      var focusH = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ci') ? [document.activeElement.closest('.ci').getAttribute('data-h'), document.activeElement.getAttribute('data-q')] : null;
      /* games in the cart that play at the shop soon */
      var games = {}, nights = [];
      lines.forEach(function (l) { var p = E.get(l.h), e = nextFor(p.game); if (e && !games[evName(e)]) { games[evName(e)] = 1; nights.push(e); } });
      root.innerHTML = '<div class="cartp"><div><ul class="citems big" id="clines">' + lines.map(function (l) { return lineHTML(l, true); }).join('') + '</ul><p class="keep"><a class="more" href="shop.html">Keep shopping</a></p>' +
        (nights.length ? '<section class="cnights" aria-labelledby="cn-h"><h2 id="cn-h">Play these games at the shop</h2><div class="tks">' + nights.slice(0, 3).map(function (e) { return ticketHTML(e); }).join('') + '</div></section>' : '') + '</div>' +
        '<aside class="summary" aria-label="Order summary"><h2>Order summary</h2><div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>' + plural(n, 'item') + '. Taxes and shipping calculated at checkout.</small>' +
        '<button class="btn block big" type="button" id="co">Check out</button><p class="mn" id="coN" hidden>Mockup: checkout goes to Shopify on the real site. Nothing was charged.</p>' +
        '<p class="spay">Pay in full or in installments with <b>Shop Pay</b>.</p>' +
        '<div class="pickup">' + I.store + '<div><b>Pickup in Gibsonia</b><span>Usually ready in 24 hours. Choose pickup at checkout.</span></div></div></aside></div>';
      $('#co').onclick = function () { $('#coN').hidden = false; };
      if (focusH && focusH[1]) { var b = $('.ci[data-h="' + CSS.escape(focusH[0]) + '"] [data-q="' + focusH[1] + '"]', root); if (b && !b.disabled) b.focus(); }
    }
    cartLineClicks(root);
    document.addEventListener('e4:cart', render);
    render();
  };

  /* ---------------- EVENTS ---------------- */
  pages.events = function () {
    var u = new URLSearchParams(location.search), phone = matchMedia('(max-width:700px)');
    var st = { view: u.get('view') || (phone.matches ? 'list' : 'month'), anchor: u.get('week') || u.get('d') || TODAY, g: (u.get('game') || '').split(',').filter(Boolean) };
    var minDay = ALLEV[0].day, maxDay = ALLEV[ALLEV.length - 1].day;
    var lead = leadEvent(), leadT = lead && E.ticketFor(lead);
    $('#evtop').innerHTML = lead ? '<div class="ev-lead g"' + gs(evName(lead)) + '><div class="tn-top"><span class="tn-when' + (isLive(lead) ? ' live' : '') + '"><i aria-hidden="true"></i>' + esc(whenWord(lead)) + '</span><span class="tn-day">' + esc(dLong(lead.day)) + '</span></div><span class="tn-g"><i></i>' + esc(evName(lead)) + '</span><h2>' + esc(lead.title) + '</h2><p class="tn-time">' + esc(timeRange(lead)) + '</p>' + (lead.note ? '<p class="tn-note">' + esc(lead.note) + '</p>' : '') +
      '<div class="tn-acts"><a class="btn light" href="' + DISCORD + '" target="_blank" rel="noopener">' + I.disc + 'Join on Discord</a><button class="btn ghost" type="button" data-ics="' + esc(evId(lead)) + '">' + I.cal + 'Add to calendar</button>' + (leadT ? '<a class="btn ghost" href="' + L.product(leadT.h) + '">Ticket ' + money(leadT.price) + '</a>' : '') + '</div></div>' +
      '<div class="ev-side"><h2>Coming up next</h2><ul class="ev-mini">' + upcoming().filter(function (e) { return evId(e) !== evId(lead); }).slice(0, 4).map(function (e) { return '<li class="g"' + gs(evName(e)) + '><button type="button" data-open="' + esc(evId(e)) + '"><time>' + esc(whenWord(e)) + '<small>' + esc(e.time) + '</small></time><span><i></i>' + esc(evName(e)) + '</span><b>' + esc(e.title) + '</b></button></li>'; }).join('') + '</ul><p class="muted">Sign up and get updates on the shop\'s Discord. Events come from the store\'s Google Calendar.</p></div>' : '<div class="ev-lead"><h2>No events coming up</h2></div>';

    function range() {
      if (st.view === 'week') { var ws = weekStart(st.anchor); return [ws, E.addDays(ws, 6)]; }
      if (st.view === 'month') { var a = dObj(st.anchor), first = a.getFullYear() + '-' + String(a.getMonth() + 1).padStart(2, '0') + '-01'; var nm = new Date(a.getFullYear(), a.getMonth() + 1, 0); return [first, nm.getFullYear() + '-' + String(nm.getMonth() + 1).padStart(2, '0') + '-' + String(nm.getDate()).padStart(2, '0')]; }
      var s = st.anchor < TODAY && !u.get('d') ? TODAY : st.anchor; return [s, E.addDays(s, 27)];
    }
    var inG = function (e) { return !st.g.length || st.g.indexOf(evName(e)) > -1; };
    function pill(e, big) {
      var tk = big && E.ticketFor(e);
      return '<li class="ev g' + (isOver(e) ? ' over' : '') + (isLive(e) ? ' now' : '') + '"' + gs(evName(e)) + '><button type="button" data-open="' + esc(evId(e)) + '" aria-label="' + esc(e.time + ', ' + evName(e) + ': ' + e.title + ', ' + dLong(e.day)) + '"><time>' + esc(e.time) + '</time><span class="eg"><i></i>' + esc(evName(e)) + '</span>' + (big ? '<span class="et">' + esc(e.title) + '</span>' : '') + '</button>' +
        (big ? '<span class="ev-acts"><button type="button" class="lnk" data-ics="' + esc(evId(e)) + '" aria-label="Add ' + esc(e.title) + ' to calendar">' + I.cal + 'Add</button>' + (tk ? '<a class="lnk" href="' + L.product(tk.h) + '">Ticket</a>' : '') + '</span>' : '') + '</li>';
    }
    function render(push) {
      var r = range(), win = ALLEV.filter(function (e) { return e.day >= r[0] && e.day <= r[1]; });
      var cnt = {}; win.forEach(function (e) { var n = evName(e); cnt[n] = (cnt[n] || 0) + 1; });
      var names = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); });
      st.g.forEach(function (t) { if (names.indexOf(t) < 0) names.push(t); });
      $('#echips').innerHTML = '<button type="button" class="tchip" data-g="" aria-pressed="' + !st.g.length + '">All games <small>(' + win.length + ')</small></button>' + names.map(function (t) { return '<button type="button" class="gchip g" data-g="' + esc(t) + '" aria-pressed="' + (st.g.indexOf(t) > -1) + '"' + gs(t) + '><i></i>' + esc(t) + ' <small>(' + (cnt[t] || 0) + ')</small></button>'; }).join('');
      $$('#seg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === st.view); });
      var fmt = function (iso) { return dMD(iso); };
      var a = dObj(st.anchor);
      $('#rlab').textContent = st.view === 'month' ? MONL[a.getMonth()] + ' ' + a.getFullYear() : fmt(r[0]) + ' to ' + fmt(r[1]);
      $('#rprev').disabled = r[0] <= minDay;
      $('#rnext').disabled = r[1] >= maxDay;
      var shown = win.filter(inG), out = '', cal = $('#cal');
      if (st.view === 'month') {
        var gs0 = weekStart(r[0]), cells = '';
        out = '<div class="mo" role="grid" aria-label="' + esc(MONL[a.getMonth()] + ' ' + a.getFullYear()) + '"><div class="mo-h" role="row">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<span role="columnheader">' + d + '</span>'; }).join('') + '</div>';
        for (var wk = 0; wk < 6; wk++) {
          var ws = E.addDays(gs0, wk * 7); if (ws > r[1]) break;
          cells = '';
          for (var k = 0; k < 7; k++) {
            var d = E.addDays(ws, k), inM = d >= r[0] && d <= r[1], evs = inM ? shown.filter(function (e) { return e.day === d; }) : [];
            cells += '<div role="gridcell" class="mc' + (inM ? '' : ' out') + (d === TODAY ? ' today' : '') + (d < TODAY ? ' past' : '') + '"' + (inM ? ' data-d="' + d + '" aria-label="' + esc(dLong(d) + (d === TODAY ? ', today' : '') + ', ' + plural(evs.length, 'event')) + '"' : '') + '>' + (inM ? '<span class="mn">' + (d === TODAY ? '<em>Today</em>' : '') + dObj(d).getDate() + '</span><ul>' + evs.slice(0, 4).map(function (e) { return pill(e); }).join('') + (evs.length > 4 ? '<li class="more"><button type="button" data-day="' + d + '">' + (evs.length - 4) + ' more</button></li>' : '') + '</ul>' + '<span class="mdots" aria-hidden="true">' + evs.map(function (e) { return '<i class="g"' + gs(evName(e)) + '></i>'; }).join('') + '</span>' : '') + '</div>';
          }
          out += '<div class="mo-r" role="row">' + cells + '</div>';
        }
        out += '</div><div class="mo-day" id="moday"></div>';
        cal.className = 'cal-m'; cal.innerHTML = out;
        if (phone.matches) showDay(st.anchor >= r[0] && st.anchor <= r[1] ? st.anchor : r[0]);
      } else if (st.view === 'week') {
        for (var j = 0; j < 7; j++) {
          var dd = E.addDays(r[0], j), de = shown.filter(function (e) { return e.day === dd; }), o = dObj(dd);
          out += '<section class="wd' + (dd === TODAY ? ' today' : '') + (dd < TODAY ? ' past' : '') + '" aria-label="' + esc(dLong(dd)) + '"><h3><b>' + (dd === TODAY ? 'Today' : DOW[o.getDay()]) + '</b><span>' + o.getDate() + '</span></h3><ul>' + (de.length ? de.map(function (e) { return pill(e, true); }).join('') : '<li class="quiet">' + (st.g.length ? 'Nothing for these games' : 'No events') + '</li>') + '</ul></section>';
        }
        cal.className = 'cal-w'; cal.innerHTML = out;
      } else {
        var days = {}; shown.forEach(function (e) { (days[e.day] = days[e.day] || []).push(e); });
        var ks = Object.keys(days).sort();
        cal.className = 'cal-l';
        cal.innerHTML = ks.length ? ks.map(function (d) { return '<section class="ld' + (d === TODAY ? ' today' : '') + '" id="d-' + d + '"><h3>' + (d === TODAY ? 'Today, ' : '') + esc(dLong(d)) + '<small>' + plural(days[d].length, 'event') + '</small></h3><ul>' + days[d].map(function (e) { return rowHTML(e); }).join('') + '</ul></section>'; }).join('') : emptyHTML();
      }
      if (st.view !== 'list' && !shown.length) cal.insertAdjacentHTML('afterbegin', '<p class="cal-none">No events match these games in this ' + (st.view === 'week' ? 'week' : 'month') + '. <button type="button" class="lnk" data-g="">Show all games</button></p>');
      if (push) {
        var q = new URLSearchParams(); if (st.view !== (phone.matches ? 'list' : 'month')) q.set('view', st.view); if (st.anchor !== TODAY) q.set(st.view === 'week' ? 'week' : 'd', st.view === 'week' ? weekStart(st.anchor) : st.anchor); if (st.g.length) q.set('game', st.g.join(','));
        history.replaceState(null, '', 'events.html' + (q.toString() ? '?' + q : ''));
      }
    }
    function emptyHTML() { return '<div class="empty"><h2>No events match</h2><p>Try another game or another few weeks.</p><div class="acts"><button class="btn" type="button" data-g="">Show all games</button></div></div>'; }
    function rowHTML(e) {
      var tk = E.ticketFor(e);
      return '<li class="lrow g' + (isOver(e) ? ' over' : '') + (isLive(e) ? ' now' : '') + '"' + gs(evName(e)) + '><time>' + esc(e.time) + '<small>to ' + esc(e.endTime) + '</small></time><div class="lm"><span class="eg"><i></i>' + esc(evName(e)) + (isLive(e) ? ' <em>Happening now</em>' : '') + '</span><b>' + esc(e.title) + '</b>' + (e.note ? '<span class="ln">' + esc(e.note) + '</span>' : '') + '</div><div class="la"><button type="button" class="lnk" data-ics="' + esc(evId(e)) + '" aria-label="Add ' + esc(e.title) + ' on ' + esc(dLong(e.day)) + ' to calendar">' + I.cal + 'Add to calendar</button>' + (tk ? '<a class="lnk" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + '</div></li>';
    }
    function showDay(d) {
      var box = $('#moday'); if (!box) return;
      var evs = ALLEV.filter(function (e) { return e.day === d && inG(e); });
      $$('.mc').forEach(function (c) { c.classList.toggle('sel', c.getAttribute('data-d') === d); });
      box.innerHTML = '<h3>' + (d === TODAY ? 'Today, ' : '') + esc(dLong(d)) + '</h3>' + (evs.length ? '<ul>' + evs.map(rowHTML).join('') + '</ul>' : '<p class="muted">No events this day.</p>');
    }
    /* event detail dialog */
    var dlg = $('#evdlg'), dlgOpener = null;
    function openEv(id, from) {
      var e = byId[id]; if (!e) return;
      var tk = E.ticketFor(e), g = evGame(e);
      dlgOpener = from || document.activeElement;
      $('#evdIn').innerHTML = '<div class="g dlg-c"' + gs(evName(e)) + '><button class="x" type="button" id="evdX" aria-label="Close">' + I.x + '</button><span class="tn-g"><i></i>' + esc(evName(e)) + '</span><h2 id="evdT">' + esc(e.title) + '</h2><p class="dw">' + esc(dLong(e.day)) + ', ' + esc(timeRange(e)) + (isLive(e) ? '. Happening now.' : '') + '</p>' + (e.note ? '<p>' + esc(e.note) + '</p>' : '') +
        '<p class="muted">At Elite 4 Trading Cards, 5321 William Flinn Hwy, Suite 2, Gibsonia.</p><div class="acts"><a class="btn" href="' + DISCORD + '" target="_blank" rel="noopener">Join on Discord</a><button class="btn line" type="button" data-ics="' + esc(id) + '">' + I.cal + 'Add to calendar</button>' + (tk ? '<a class="btn line" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + (g ? '<a class="btn gray" href="' + L.shop({ game: [g] }) + '">Shop ' + esc(E.gameName(g)) + '</a>' : '') + '</div></div>';
      dlg.hidden = false; document.body.classList.add('lock');
      $('#evdX').onclick = closeEv; $('#evdX').focus();
    }
    function closeEv() { dlg.hidden = true; document.body.classList.remove('lock'); if (dlgOpener && document.contains(dlgOpener)) dlgOpener.focus(); }
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeEv(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeEv(); } else if (e.key === 'Tab') trapIn(dlg, e); });
    document.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]'); if (o) { openEv(o.getAttribute('data-open'), o); return; }
      var dy = e.target.closest('[data-day]'); if (dy) { if (phone.matches) showDay(dy.getAttribute('data-day')); else { st.view = 'week'; st.anchor = dy.getAttribute('data-day'); render(true); } return; }
      var g = e.target.closest('[data-g]'); if (g && (g.closest('#echips') || g.closest('#cal'))) { var t = g.getAttribute('data-g'); if (!t) st.g = []; else { var i = st.g.indexOf(t); if (i > -1) st.g.splice(i, 1); else st.g.push(t); } render(true); var f = $('#echips [data-g="' + CSS.escape(t) + '"]'); if (f) f.focus(); return; }
      var v = e.target.closest('#seg button'); if (v) { st.view = v.getAttribute('data-v'); render(true); }
      var mc = e.target.closest('.mc'); if (mc && phone.matches && st.view === 'month' && mc.hasAttribute('data-d')) showDay(mc.getAttribute('data-d'));
    });
    var step = function (dir) {
      if (st.view === 'month') { var a = dObj(st.anchor); var n = new Date(a.getFullYear(), a.getMonth() + dir, 1); st.anchor = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-01'; }
      else st.anchor = E.addDays(range()[0], dir * (st.view === 'week' ? 7 : 28));
      render(true);
    };
    $('#rprev').onclick = function () { step(-1); };
    $('#rnext').onclick = function () { step(1); };
    $('#rtoday').onclick = function () { st.anchor = TODAY; render(true); };
    render();
    var evp = u.get('ev'); if (evp && byId[evp]) setTimeout(function () { openEv(evp); }, 60);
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
      r.onload = function () { var rows = String(r.result).split(/\r?\n/).filter(function (l) { return l.trim(); }); var n = Math.max(0, rows.length - 1); ok.className = 'fileok'; ok.innerHTML = '<span>' + esc(fl.name) + ', ' + plural(n, 'row') + '</span><button type="button" class="lnk" id="unfile">Remove</button>'; $('#unfile').onclick = function () { file.value = ''; ok.hidden = true; file.focus(); }; };
      r.readAsText(fl.slice(0, 2e6));
    };
    file.addEventListener('change', function () { take(file.files[0]); });
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); if (t === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); }); });
    validateForm(f, function () { $('#sellSent').hidden = false; f.hidden = true; $('#sellSent').focus(); });
  };

  /* ---------------- VISIT ---------------- */
  pages.visit = function () {
    hoursBlock();
    var lead = leadEvent(), evs = lead ? E.events(lead.day, lead.day).filter(function (e) { return !isOver(e); }) : [];
    if (lead && lead.day !== TODAY) $('.v-hours .mt').textContent = 'Next at the shop, ' + dLong(lead.day);
    $('#todayEv').innerHTML = evs.length ? '<ul class="vlist">' + evs.map(function (e) { return '<li class="g"' + gs(evName(e)) + '><a href="' + L.ev(e) + '"><time>' + esc(timeRange(e)) + '</time><span><i></i>' + esc(evName(e)) + '</span><b>' + esc(e.title) + '</b></a></li>'; }).join('') + '</ul>' : '<p class="muted">No events on the calendar. <a class="link" href="events.html">See the calendar</a></p>';
    $('#loadMap').onclick = function () { $('#mapbox').innerHTML = '<iframe title="Map to Elite 4 Trading Cards" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=5321+William+Flinn+Hwy+Suite+2+Gibsonia+PA+15044&output=embed"></iframe>'; };
    var ask = new URLSearchParams(location.search).get('ask');
    if (ask) { $('#cmsg').value = 'Question about: ' + ask + '\n\n'; $('#ctopic').value = 'product'; }
    validateForm($('#contactForm'), function () { $('#contactSent').hidden = false; $('#contactForm').hidden = true; $('#contactSent').focus(); });
    if (location.hash === '#form' && ask) setTimeout(function () { $('#cname').focus(); }, 300);
  };

  /* ---------------- 404 ---------------- */
  pages.nf = function () {
    $('#nfchips').innerHTML = popularChips();
    var e = leadEvent(); if (e) $('#nfnext').innerHTML = ticketHTML(e, { label: 'Next at the shop' });
  };

  /* =========================================================
     BOOT
     ========================================================= */
  /* small API for hall.js (the 3D and CSS-3D pieces) */
  window.V3 = { E: E, esc: esc, money: money, gc: gc, evName: evName, evGame: evGame, evId: evId, byId: byId, dObj: dObj, dLong: dLong, dMD: dMD, DOW: DOW, DOWL: DOWL, MON: MON,
    timeRange: timeRange, whenWord: whenWord, upcoming: upcoming, isLive: isLive, TODAY: TODAY, L: L, addToCart: addToCart, toast: toast, RM: RM, FINE: FINE, I: I, cutFor: cutFor, CUTS: CUTS,
    MELEE: 'https://melee.gg/Hub/Organization/15859' };
  initChrome();
  if (pages[PAGE]) pages[PAGE]();
  requestAnimationFrame(function () { document.documentElement.classList.remove('boot'); });
})();
