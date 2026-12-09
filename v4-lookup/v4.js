/* V4 "Card lookup": search-first site for collectors who shop by card.
   Data and logic come from ../assets/e/engine.js (window.E4); this file only adds
   V4 markup, a filter wrapper (language and sale groups) and the Compare tray. */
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
  var SUFFIX = ' | Elite 4 Trading Cards (mockup V4)';

  var I = {
    search: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>',
    dots: '<svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="3" cy="3" r="1.8"/><circle cx="11" cy="3" r="1.8"/><circle cx="3" cy="11" r="1.8"/><circle cx="11" cy="11" r="1.8"/></svg>',
    left: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>',
    right: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S9 9 12 9zm0 0c2-4 6-4 6-1.5S15 9 12 9z"/></svg>',
    store: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    ask: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></svg>',
    hist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/></svg>',
    cmp: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="7" height="14" rx="1.5"/><rect x="14" y="5" width="7" height="14" rx="1.5"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3 3 7-7"/></svg>',
    plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>',
    grid: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/></svg>',
    list: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14"/></svg>',
    filter: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3"/></svg>'
  };

  /* ---------- small helpers ---------- */
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var dObj = function (iso) { return new Date(iso + 'T12:00:00'); };
  var dShort = function (iso) { var d = dObj(iso); return MON[d.getMonth()] + ' ' + d.getDate(); };
  var dLong = function (iso) { var d = dObj(iso); return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); };
  var weekStart = function (iso) { var d = dObj(iso), back = (d.getDay() + 6) % 7; return E.addDays(iso, -back); };
  var debounce = function (fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; };
  var plural = function (n, one, many) { return n.toLocaleString() + ' ' + (n === 1 ? one : (many || one + 's')); };
  var typeName = function (t) { return t === 'Graded' ? 'Graded cards' : t; };
  var lowerType = function (t) { return ({ Singles: 'single', Sealed: 'sealed', Graded: 'graded card', Tabletop: 'tabletop', Supplies: 'supplies', Collectibles: 'collectible', 'Event tickets': 'event ticket' })[t] || String(t).toLowerCase(); };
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
  var isCard = function (p) { return p.type === 'Singles' || p.type === 'Graded'; };

  /* Grade label: the Shopify grader field first; when it is empty, read it from the
     title's "(CGC Pristine 10)" style suffix. Empty when neither has it. */
  function gradeOf(p) {
    if (p.type !== 'Graded') return null;
    if (p.grader) return { g: p.grader, n: p.grade };
    var m = p.title.match(/\(\s*(PSA|CGC|TAG|BGS|AGS|Beckett)\s+((?:Pristine\s+)?\d{1,2}(?:\.\d)?)\s*\)/i);
    if (!m) return { g: '', n: '' };
    var g = /^beckett$/i.test(m[1]) ? 'Beckett' : m[1].toUpperCase();
    return { g: g, n: m[2].replace(/pristine/i, 'Pristine') };
  }
  var gradeText = function (p) { var o = gradeOf(p); return o && o.g ? o.g + ' ' + o.n : 'Graded'; };
  /* Language for cards only. "Japanese" when the title says so; otherwise English. */
  function langOf(p) { if (!isCard(p)) return ''; return E.parse(p).lang === 'Japanese' ? 'Japanese' : 'English'; }

  /* ---------- links + query state (engine url plus lang, sale, view) ---------- */
  var GK = ['type', 'game', 'grader', 'lang', 'price', 'sale'];
  var URLS = {
    read: function () {
      var u = new URLSearchParams(location.search), s = {};
      GK.forEach(function (k) { var v = u.getAll(k).join(',').split(',').filter(Boolean); if (v.length) s[k] = v; });
      if (u.get('q')) s.q = u.get('q');
      s.sort = u.get('sort') || 'featured';
      s.page = Math.max(1, +u.get('page') || 1);
      if (u.get('view') === 'list') s.view = 'list';
      return s;
    },
    href: function (s, base) {
      var u = new URLSearchParams();
      if (s.q) u.set('q', s.q);
      GK.forEach(function (k) { if (s[k] && s[k].length) u.set(k, s[k].join(',')); });
      if (s.sort && s.sort !== 'featured') u.set('sort', s.sort);
      if (s.page > 1) u.set('page', s.page);
      if (s.view === 'list') u.set('view', 'list');
      var q = u.toString();
      return (base || location.pathname) + (q ? '?' + q : '');
    }
  };
  var L = {
    shop: function (s) { return URLS.href(s || {}, 'shop.html'); },
    product: function (h) { return 'product.html?h=' + encodeURIComponent(h); }
  };

  /* ---------- filter with facet counts: OR inside a group, AND across groups ---------- */
  function val(p, k) { if (k === 'lang') return langOf(p); if (k === 'sale') return p.compare > p.price ? 'yes' : ''; return p[k]; }
  function priceRow(k) { return E.PRICES.filter(function (x) { return x[0] === k; })[0]; }
  function match(p, k, vals) {
    if (!vals || !vals.length) return true;
    if (k === 'price') return vals.some(function (v) { var r = priceRow(v); return r && p.price >= r[2] && p.price < r[3]; });
    return vals.indexOf(val(p, k)) > -1;
  }
  function filt(s) {
    var base = s.q ? E.search(s.q) : E.all.slice();
    var keep = function (skip) { return base.filter(function (p) { return GK.every(function (k) { return k === skip || match(p, k, s[k]); }); }); };
    var res = keep(null), facets = {};
    GK.forEach(function (k) {
      var pool = keep(k), c = {};
      if (k === 'price') E.PRICES.forEach(function (r) { c[r[0]] = pool.filter(function (p) { return p.price >= r[2] && p.price < r[3]; }).length; });
      else pool.forEach(function (p) { var v = val(p, k); if (v) c[v] = (c[v] || 0) + 1; });
      facets[k] = c;
    });
    var pre = keep('grader');
    facets.showGrader = pre.length > 0 && pre.every(function (p) { return p.type === 'Graded'; });
    facets.showLang = keep('lang').some(isCard);
    if (s.sort && s.sort !== 'featured') res = E.sort(res, s.sort);
    return { list: res, facets: facets };
  }

  /* ---------- quick lookup chips (hero + shop band) ---------- */
  var QUICK = [['type', 'Singles', 'Singles'], ['type', 'Graded', 'Graded'], ['grader', 'PSA', 'PSA'], ['grader', 'CGC', 'CGC'], ['grader', 'TAG', 'TAG'], ['grader', 'BGS', 'BGS'], ['lang', 'Japanese', 'Japanese'], ['lang', 'English', 'English']];
  /* a grader chip implies Graded, so it lands on a graded list */
  function toggleQuick(s, k, v) {
    var arr = (s[k] || []).slice(), i = arr.indexOf(v);
    if (i > -1) arr.splice(i, 1); else arr.push(v);
    if (arr.length) s[k] = arr; else delete s[k];
    if (k === 'grader' && s.grader) s.type = ['Graded'];
    if (k === 'type' && s.grader && (!s.type || s.type.join() !== 'Graded')) delete s.grader;
    s.page = 1;
    return s;
  }
  function quickCount(s, k, v) {
    var t = toggleQuick(JSON.parse(JSON.stringify(s)), k, v);
    if ((s[k] || []).indexOf(v) > -1) return null;
    return filt(t).list.length;
  }
  function quickHTML(s) {
    return QUICK.map(function (c) {
      var on = (s[c[0]] || []).indexOf(c[1]) > -1, n = on ? null : quickCount(s, c[0], c[1]);
      var dis = !on && !n;
      return '<button type="button" class="qc" data-qk="' + c[0] + '" data-qv="' + esc(c[1]) + '" aria-pressed="' + on + '"' + (dis ? ' disabled' : '') + '>' + (on ? I.check : '') + '<span>' + esc(c[2]) + '</span>' + (n !== null ? '<small>' + n.toLocaleString() + '</small>' : '') + '</button>';
    }).join('');
  }

  /* =========================================================
     CHROME
     ========================================================= */
  var navKey = function (t) { return ({ Singles: 'singles', Sealed: 'sealed', Graded: 'graded' })[t]; };
  function activeNav() {
    var u = URLS.read();
    if (PAGE === 'home' || PAGE === 'events' || PAGE === 'sell') return PAGE;
    if (PAGE === 'shop') return (!u.q && u.type && u.type.length === 1 && !u.game && navKey(u.type[0])) || 'shop';
    if (PAGE === 'product') { var p = E.get(new URLSearchParams(location.search).get('h')); return p ? (navKey(p.type) || 'shop') : ''; }
    return '';
  }

  function renderChrome() {
    var act = activeNav();
    var nav = [['home', 'index.html', 'Home'], ['shop', 'shop.html', 'Shop all'], ['singles', L.shop({ type: ['Singles'] }), 'Singles'], ['sealed', L.shop({ type: ['Sealed'] }), 'Sealed'], ['graded', L.shop({ type: ['Graded'] }), 'Graded'], ['events', 'events.html', 'Events'], ['sell', 'sell.html', 'Sell your collection']];
    var h = E.hours();
    var top = '<a class="skip" href="#main">Skip to content</a>' +
      '<div class="hwrap" id="hwrap"><header class="hdr">' +
      '<div class="hrow">' +
      '<button class="menu" id="menuBtn" type="button" aria-expanded="false" aria-controls="menuPanel">' + I.dots + '<span>Menu</span></button>' +
      '<a class="logo" href="index.html" aria-label="Elite 4 Trading Cards, home"><img src="' + LOGO + '" alt="" width="52" height="48"><span>Elite 4</span></a>' +
      '<div class="sbox" id="sbox"><form action="shop.html" role="search" id="sform">' + I.search +
      '<label class="sr" for="sq">Search the shop</label><input id="sq" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search cards, sets, boxes" role="combobox" aria-expanded="false" aria-controls="sres" aria-autocomplete="list">' +
      '<button class="clr" type="button" id="sclr" aria-label="Clear search" hidden>' + I.x + '</button></form>' +
      '<div class="sres" id="sres" role="listbox" aria-label="Search suggestions" hidden></div></div>' +
      '<div class="tools">' +
      '<a class="tl disc" href="' + DISCORD + '" target="_blank" rel="noopener">' + I.chat + '<span>Discord</span></a>' +
      '<button class="tl" type="button" id="cmpBtn" aria-controls="cmpDlg" aria-expanded="false">' + I.cmp + '<span>Compare</span><b class="n" id="cmpN" hidden>0</b><span class="sr" id="cmpSr" aria-live="polite"></span></button>' +
      '<button class="tl" type="button" id="cartBtn" aria-controls="cartPanel" aria-expanded="false">' + I.bag + '<span>Cart</span><b class="n" id="cartN" hidden>0</b><span class="sr" id="cartSr"></span></button>' +
      '</div></div>' +
      '<nav class="nrow" aria-label="Main">' + nav.map(function (n) { return '<a href="' + n[1] + '"' + (act === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '</a>'; }).join('') +
      '<span class="sp"></span><span class="hrs"><i class="' + (h.open ? 'on' : '') + '"></i>' + esc(h.open ? 'Open today until ' + h.closesAt : h.text) + '</span></nav>' +
      '</header></div>';
    $('#chrome').outerHTML = top;

    var counts = E.countBy('game'), tcount = E.countBy('type');
    var menu = '<div class="scrim" id="scrim"></div>' +
      '<aside class="panel l" id="menuPanel" aria-label="Shop menu" aria-hidden="true" inert>' +
      '<div class="ph"><b>Shop</b><button class="x" type="button" data-close aria-label="Close menu">' + I.x + '</button></div>' +
      '<div class="pb"><nav class="mnav" aria-label="Pages">' + nav.map(function (n) { return '<a href="' + n[1] + '"' + (act === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '</a>'; }).join('') + '</nav>' +
      '<h3>By type</h3><ul class="mlist">' + ['Singles', 'Graded', 'Sealed', 'Tabletop', 'Supplies', 'Collectibles', 'Event tickets'].filter(function (t) { return tcount[t]; }).map(function (t) { return '<li><a href="' + L.shop({ type: [t] }) + '">' + esc(typeName(t)) + '<span>' + tcount[t] + '</span></a></li>'; }).join('') + '</ul>' +
      E.GROUPS.map(function (g) {
        var li = g[1].filter(function (x) { return counts[x]; });
        return li.length ? '<h3>' + esc(g[0]) + '</h3><ul class="mlist">' + li.map(function (x) { return '<li><a href="' + L.shop({ game: [x] }) + '">' + esc(E.gameName(x)) + '<span>' + counts[x] + '</span></a></li>'; }).join('') + '</ul>' : '';
      }).join('') +
      '</div><div class="mfoot"><a href="visit.html">Visit and contact</a><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></div></aside>' +
      '<aside class="panel r" id="cartPanel" aria-label="Cart" aria-hidden="true" inert>' +
      '<div class="ph"><b>Cart<span id="cartCount"></span></b><button class="x" type="button" data-close aria-label="Close cart">' + I.x + '</button></div>' +
      '<div class="pb" id="cartBody"></div><div class="cfoot" id="cartFoot"></div></aside>' +
      '<div class="cmpdlg" id="cmpDlg" role="dialog" aria-modal="true" aria-labelledby="cmpT" aria-hidden="true" inert><div class="ch"><h2 id="cmpT">Compare cards</h2><button class="x" type="button" data-close aria-label="Close compare">' + I.x + '</button></div><div class="cb" id="cmpBody"></div></div>' +
      '<div class="tray" id="tray" role="region" aria-label="Compare tray" hidden></div>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
      '<button class="reward" id="reward" type="button" aria-expanded="false" aria-controls="rpop">' + I.gift + '<span>Rewards</span></button>' +
      '<div class="rpop" id="rpop" role="dialog" aria-label="Rewards" hidden><button class="x" type="button" aria-label="Close rewards">' + I.x + '</button><b>Rewards</b><p>On the live store this button opens the shop\'s rewards panel. It stays here so the layout leaves room for it.</p></div>' +
      '<span class="mock" aria-hidden="true">Mockup V4</span>';
    document.body.insertAdjacentHTML('beforeend', menu);

    var foot = '<footer class="ft">' +
      '<div class="wrap ft-in">' +
      '<div class="ft-sign"><h2>Sign up for discounts and recommendations</h2><p>Subscribe for deals and store updates.</p>' +
      '<form id="signup" novalidate><label class="sr" for="em">Email address</label><input id="em" type="email" placeholder="Enter email address" autocomplete="email"><button class="btn" type="submit">Subscribe</button></form></div>' +
      '<div class="ft-cols">' +
      '<div><h3>Look up</h3><ul><li><a href="' + L.shop({ type: ['Singles'] }) + '">Single cards</a></li><li><a href="' + L.shop({ type: ['Graded'] }) + '">Graded cards</a></li><li><a href="' + L.shop({ type: ['Graded'], grader: ['PSA'] }) + '">PSA slabs</a></li><li><a href="' + L.shop({ lang: ['Japanese'] }) + '">Japanese cards</a></li></ul></div>' +
      '<div><h3>Shop</h3><ul><li><a href="shop.html">Shop all</a></li><li><a href="' + L.shop({ type: ['Sealed'] }) + '">Sealed</a></li><li><a href="' + L.shop({ type: ['Tabletop'] }) + '">Tabletop</a></li><li><a href="' + L.shop({ type: ['Supplies'] }) + '">TCG supplies</a></li><li><a href="' + L.shop({ type: ['Event tickets'] }) + '">Event tickets</a></li></ul></div>' +
      '<div><h3>Shop info</h3><ul><li><a href="events.html">Events</a></li><li><a href="sell.html">Sell your collection</a></li><li><a href="visit.html">Visit and contact</a></li><li><a href="' + DISCORD + '" target="_blank" rel="noopener">Discord</a></li><li><a href="' + LIVE + '/policies/shipping-policy" target="_blank" rel="noopener">Shipping policy</a></li><li><a href="' + LIVE + '/policies/refund-policy" target="_blank" rel="noopener">Refund policy</a></li></ul></div>' +
      '</div></div>' +
      '<div class="wrap ft-name"><img src="' + LOGO + '" alt="" width="72" height="66"><div><b>Elite 4 Trading Cards</b><address>5321 William Flinn Hwy, Suite 2, Gibsonia, PA 15044. <a href="' + TEL + '">' + PHONE + '</a>, <a href="mailto:' + EMAIL + '">' + EMAIL + '</a></address></div></div>' +
      '<div class="wrap fine"><span>© 2026 Elite 4 Trading Cards</span><span>Mockup V4 "Card lookup". Not the live store.</span></div></footer>';
    $('#foot').outerHTML = foot;
  }

  /* ---------- overlays: one open at a time, focus trap, Esc ---------- */
  var openPanel = null, lastFocus = null;
  var OPENER = { menuPanel: 'menuBtn', cartPanel: 'cartBtn', cmpDlg: 'cmpBtn' };
  function focusables(el) { return $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', el).filter(function (x) { return x.offsetParent !== null || x === document.activeElement; }); }
  function open(panel, opener) {
    if (openPanel) close(true);
    lastFocus = opener || document.activeElement;
    openPanel = panel;
    panel.classList.add('on'); panel.removeAttribute('inert'); panel.setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('on'); document.body.classList.add('lock');
    var b = $('#' + OPENER[panel.id]); if (b) b.setAttribute('aria-expanded', 'true');
    setTimeout(function () { var f = $('[data-close]', panel); if (f) f.focus(); }, 30);
  }
  function close(silent) {
    if (!openPanel) return;
    var p = openPanel; openPanel = null;
    p.classList.remove('on'); p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('on'); document.body.classList.remove('lock');
    Object.keys(OPENER).forEach(function (k) { var b = $('#' + OPENER[k]); if (b) b.setAttribute('aria-expanded', 'false'); });
    if (!silent && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  }
  function trap(e) {
    if (!openPanel || e.key !== 'Tab') return;
    var f = focusables(openPanel); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  /* keep a product row to whole rows: one row on wide screens, two on phones */
  function oneRow(sel) { sel.forEach(function (s) { var el = $(s); if (!el) return; var n = getComputedStyle(el).gridTemplateColumns.split(' ').length * (innerWidth < 600 ? 2 : 1); $$('.lc', el).forEach(function (c, i) { c.hidden = i >= n; }); }); }

  /* ---------- toast ---------- */
  var toastT;
  function toast(o) {
    var t = $('#toast');
    t.innerHTML = (o.img ? '<img src="' + o.img + '" alt="" width="44" height="44">' : '') + '<span class="tm"><b>' + esc(o.title) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</span>' + (o.act ? '<button type="button">' + esc(o.act) + '</button>' : '');
    if (o.act) $('button', t).onclick = function () { hideToast(); o.fn(); };
    t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(hideToast, o.ms || 3600);
  }
  function hideToast() { $('#toast').classList.remove('on'); }

  /* ---------- cart ---------- */
  function cartBadge(pop) {
    var n = E.cart.count(), b = $('#cartN');
    b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
    $('#cartSr').textContent = n ? ', ' + plural(n, 'item') : ', empty';
    if (pop && !RM) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
  function metaLine(p) {
    var x = E.parse(p);
    if (p.type === 'Graded') return gradeText(p) + ' graded';
    if (p.type === 'Singles') return 'Single' + (x.condition ? ', ' + x.condition : '');
    return E.gameName(p.game) + ' ' + lowerType(p.type);
  }
  function lineHTML(l, big) {
    var p = E.get(l.h); if (!p) return '';
    var max = E.cart.max(l.h), w = big ? 96 : 72;
    return '<li class="ci" data-h="' + esc(p.h) + '"><a class="im" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true"><img src="' + E.img(p.imgs[0], E.size(w)) + '" alt="" width="' + w + '" height="' + w + '" loading="lazy"></a>' +
      '<div class="cm"><a class="nm" href="' + L.product(p.h) + '">' + esc(p.title) + '</a><div class="meta">' + esc(metaLine(p)) + '</div>' +
      '<div class="qrow"><span class="qty" role="group" aria-label="Quantity for ' + esc(E.short(p)) + '"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span aria-live="polite">' + l.q + '</span><button type="button" data-q="1" aria-label="Increase quantity"' + (l.q >= max ? ' disabled' : '') + '>+</button></span>' +
      '<button class="rm" type="button" data-rm>Remove</button>' + (max === 1 ? '<span class="cap">One of one</span>' : '') + '</div></div>' +
      '<div class="pr">' + money(p.price * l.q) + (l.q > 1 ? '<small>' + money(p.price) + ' each</small>' : '') + '</div></li>';
  }
  function popularChips() { return ['Pokémon', 'One Piece', 'Magic', 'Lorcana'].map(function (g) { return '<a class="pill" href="' + L.shop({ game: [g] }) + '">' + esc(E.gameName(g)) + '</a>'; }).join(''); }
  function emptyCartHTML() {
    return '<div class="cempty">' + I.bag + '<b>Your cart is empty</b><p>Look up a card, or start from a game.</p>' +
      '<a class="btn" href="shop.html">Shop all</a><div class="chips">' + popularChips() + '</div></div>';
  }
  function renderCartDrawer() {
    var lines = E.cart.get(), n = E.cart.count();
    $('#cartCount').textContent = n ? ' (' + n + ')' : '';
    $('#cartBody').innerHTML = lines.length ? '<ul class="citems">' + lines.map(function (l) { return lineHTML(l, false); }).join('') + '</ul>' : emptyCartHTML();
    $('#cartFoot').innerHTML = lines.length ? '<div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>Taxes and shipping calculated at checkout.</small>' +
      '<button class="btn block" type="button" data-checkout>Check out</button><a class="btn line block" href="cart.html">View cart</a><p class="note" id="coNote" hidden>Mockup: checkout goes to Shopify on the real site. Nothing was charged.</p>' : '';
    $('#cartFoot').hidden = !lines.length;
  }
  function cartLineClicks(root) {
    root.addEventListener('click', function (e) {
      var li = e.target.closest('.ci'); if (!li) return;
      var h = li.getAttribute('data-h');
      var q = e.target.closest('[data-q]');
      if (q) { var keep = q.getAttribute('data-q'); E.cart.set(h, E.cart.qty(h) + (+keep)); var again = $('.ci[data-h="' + CSS.escape(h) + '"] [data-q="' + keep + '"]', root); if (again && !again.disabled) again.focus(); return; }
      if (e.target.closest('[data-rm]')) { var p = E.get(h), qn = E.cart.qty(h); E.cart.remove(h); toast({ title: 'Removed from cart', sub: E.short(p), act: 'Undo', fn: function () { E.cart.add(h, qn); } }); var f = $('.ci .nm', root) || $('.cempty .btn', root); if (f) f.focus(); }
    });
  }
  /* add to cart: a single slides into a penny sleeve that drops into the cart; anything else just drops in */
  var SRC = {};
  function sleeveFly(p, btn, opt) {
    var to = $('#cartBtn'); if (RM || !to || !document.body.animate) return;
    var lc = btn && btn.closest('.lc'), box = (opt && opt.el) || (lc && $('.media', lc)) || $('#mainImg') || btn;
    var r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) r = btn.getBoundingClientRect();
    var card = p.type === 'Singles', w = Math.max(56, Math.min(card ? 150 : 170, r.width * 0.6)), hh = card ? w * 88 / 63 : w;
    var x0 = r.left + r.width / 2 - w / 2, y0 = Math.max(8, Math.min(innerHeight - hh - 8, r.top + r.height / 2 - hh / 2));
    var el = document.createElement('div');
    el.className = 'slv' + (card ? ' card' : ''); el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + w + 'px;height:' + hh + 'px';
    el.innerHTML = '<img src="' + ((opt && opt.src) || SRC[p.h] || E.img(p.imgs[0], E.size(200))) + '" alt="">' + (card ? '<span class="slv-p"></span>' : '');
    document.body.appendChild(el);
    var t = to.getBoundingClientRect(), dx = t.left + t.width / 2 - (x0 + w / 2), dy = t.top + t.height / 2 - (y0 + hh / 2), wait = card ? 520 : 60;
    if (card) {
      $('.slv-p', el).animate([{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out', fill: 'both' });
      $('img', el).animate([{ transform: 'translateY(-62%)' }, { transform: 'translateY(-62%)', offset: 0.3 }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' });
    }
    el.animate([
      { transform: 'none', opacity: 1 },
      { transform: 'translate(' + dx * 0.35 + 'px,' + (dy * 0.35 - 60) + 'px) scale(.7) rotate(-4deg)', opacity: 1, offset: 0.4 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.1) rotate(10deg)', opacity: 0.5 }
    ], { duration: 640, delay: wait, easing: 'cubic-bezier(.45,0,.7,.4)', fill: 'both' }).onfinish = function () { el.remove(); cartBadge(true); };
  }
  function addToCart(h, q, btn, opt) {
    if (btn) { if (btn.dataset.busy) return; btn.dataset.busy = 1; setTimeout(function () { delete btn.dataset.busy; }, 900); }
    var p = E.get(h), r = E.cart.add(h, q || 1);
    if (r && r.capped) { toast({ title: 'Already in your cart', sub: 'Graded cards are one of one.', act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } }); return; }
    if (btn && btn.classList.contains('add')) {
      btn.classList.add('ok'); btn.textContent = 'Added';
      setTimeout(function () { btn.classList.remove('ok'); if (p.type === 'Graded') { btn.textContent = btn.closest('tr') ? 'In cart' : 'In your cart'; btn.disabled = true; } else btn.textContent = btn.closest('tr') ? 'Add' : 'Add to cart'; }, 1400);
    }
    cartBadge(true); sleeveFly(p, btn, opt);
    toast({ img: E.img(p.imgs[0], E.size(44)), title: 'Added to cart', sub: E.short(p), act: 'View cart', fn: function () { renderCartDrawer(); open($('#cartPanel'), btn); } });
  }

  /* =========================================================
     SIGNATURE: COMPARE (up to 3 singles or slabs, kept in localStorage)
     ========================================================= */
  var CK = 'e4v4cmp', CMAX = 3;
  var cmp = {
    get: function () { try { return (JSON.parse(localStorage.getItem(CK)) || []).filter(function (h) { var p = E.get(h); return p && isCard(p); }).slice(0, CMAX); } catch (e) { return []; } },
    save: function (a) { try { localStorage.setItem(CK, JSON.stringify(a)); } catch (e) {} document.dispatchEvent(new CustomEvent('v4:cmp')); },
    has: function (h) { return cmp.get().indexOf(h) > -1; },
    toggle: function (h) {
      var a = cmp.get(), i = a.indexOf(h);
      if (i > -1) { a.splice(i, 1); cmp.save(a); return 'off'; }
      if (a.length >= CMAX) return 'full';
      a.push(h); cmp.save(a); return 'on';
    },
    remove: function (h) { cmp.save(cmp.get().filter(function (x) { return x !== h; })); },
    clear: function () { cmp.save([]); }
  };
  addEventListener('storage', function (e) { if (e.key === CK) document.dispatchEvent(new CustomEvent('v4:cmp')); });
  function cmpBtnHTML(p, big) {
    if (!isCard(p)) return '';
    var on = cmp.has(p.h);
    return '<button type="button" class="cmpt' + (big ? ' big' : '') + '" data-cmp="' + esc(p.h) + '" aria-pressed="' + on + '" aria-label="Compare ' + esc(E.short(p)) + '">' + (on ? I.check : I.plus) + '<span>' + (on ? 'Comparing' : 'Compare') + '</span></button>';
  }
  function syncCmpButtons() {
    var a = cmp.get();
    $$('[data-cmp]').forEach(function (b) {
      var on = a.indexOf(b.getAttribute('data-cmp')) > -1;
      if (b.getAttribute('aria-pressed') === String(on)) return;
      b.setAttribute('aria-pressed', on);
      b.innerHTML = (on ? I.check : I.plus) + '<span>' + (on ? 'Comparing' : 'Compare') + '</span>';
    });
  }
  function announce(t) { var a = $('#cmpSr'); a.textContent = ''; setTimeout(function () { a.textContent = t; }, 30); }
  function pickCompare(h, btn) {
    var r = cmp.toggle(h), p = E.get(h);
    if (r === 'full') {
      toast({ title: 'Compare holds 3 cards', sub: 'Remove one to add ' + E.short(p) + '.', act: 'Open compare', fn: function () { openCompare(btn); }, ms: 5200 });
      if (btn && !RM) { btn.classList.remove('no'); void btn.offsetWidth; btn.classList.add('no'); }
      return;
    }
    if (r === 'on') announce(E.short(p) + ' added to compare. ' + plural(cmp.get().length, 'card') + ' picked.');
    else announce(E.short(p) + ' removed from compare.');
  }
  function slabLabel(p) { var o = gradeOf(p); return '<span class="lab"><b>' + esc(o.g || 'Graded') + '</b><strong>' + esc(o.n || '') + '</strong></span>'; }
  function renderTray() {
    var a = cmp.get(), t = $('#tray'), n = a.length;
    $('#cmpN').hidden = !n; $('#cmpN').textContent = n;
    t.hidden = !n || PAGE === 'cart';
    document.body.classList.toggle('has-tray', !t.hidden);
    if (n) {
      var slots = '';
      for (var i = 0; i < CMAX; i++) {
        var p = E.get(a[i]);
        slots += p ? '<span class="ts"><img src="' + E.img(p.imgs[0], E.size(44)) + '" alt="" width="33" height="44"><button type="button" class="tx" data-uncmp="' + esc(p.h) + '" aria-label="Remove ' + esc(E.short(p)) + ' from compare">' + I.x + '</button></span>' : '<span class="ts empty" aria-hidden="true"></span>';
      }
      t.innerHTML = '<div class="slots">' + slots + '</div><p><b>' + n + ' of 3 picked</b><span>' + (n < 2 ? 'Pick one more to compare' : 'Ready to compare') + '</span></p><button type="button" class="btn" id="trayGo">Compare</button><button type="button" class="clr" id="trayClr">Clear</button>';
    }
    layoutFloat();
  }
  function cmpRows(list) {
    var rows = [['Price', function (p) { return money(p.price) + (p.compare > p.price ? ' <s>' + money(p.compare) + '</s>' : ''); }],
      ['Grade', function (p) { return p.type === 'Graded' ? esc(gradeText(p)) : 'Not graded'; }],
      ['Condition', function (p) { var c = E.parse(p).condition; return c ? esc(c) : ''; }],
      ['Set', function (p) { return esc(E.parse(p).set || ''); }],
      ['Card number', function (p) { return esc(E.parse(p).number || ''); }],
      ['Rarity', function (p) { return esc(E.parse(p).rarity || ''); }],
      ['Cert number', function (p) { return esc(E.parse(p).cert || ''); }],
      ['Language', function (p) { return E.parse(p).lang === 'Japanese' ? 'Japanese' : ''; }],
      ['Game', function (p) { return esc(E.gameName(p.game)); }]];
    return rows.filter(function (r) { return list.some(function (p) { return r[1](p) !== ''; }); });
  }
  function renderCompare() {
    var list = cmp.get().map(E.get), body = $('#cmpBody');
    if (!list.length) {
      body.innerHTML = '<div class="cmpe"><b>Nothing to compare yet</b><p>Press Compare on up to 3 singles or graded cards. They stay picked while you move between pages.</p><div class="acts"><a class="btn" href="' + L.shop({ type: ['Singles'] }) + '">Browse singles</a><a class="btn line" href="' + L.shop({ type: ['Graded'] }) + '">Browse graded</a></div></div>';
      return;
    }
    var low = list.length > 1 ? Math.min.apply(null, list.map(function (p) { return p.price; })) : -1;
    var rows = cmpRows(list);
    body.innerHTML = '<p class="cmph">' + plural(list.length, 'card') + ' side by side. Every field comes from the listing. "Not listed" means the listing does not say.</p>' +
      '<div class="cmpg" style="--n:' + list.length + '"><table><caption class="sr">Compare picked cards</caption><thead><tr><td></td>' + list.map(function (p) {
        var slab = p.type === 'Graded';
        return '<th scope="col"><div class="cc"><a class="cim' + (slab ? ' slab' : '') + '" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true">' + (slab ? slabLabel(p) : '') + '<img src="' + E.img(p.imgs[0], E.size(200)) + '" alt="" width="150" height="200"></a>' +
          '<a class="ct" href="' + L.product(p.h) + '">' + esc(p.title) + '</a>' + (p.price === low ? '<span class="lowp">Lowest price here</span>' : '') + '</div></th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + list.map(function (p) { var v = r[1](p); return '<td>' + (v === '' ? '<span class="nl">Not listed</span>' : v) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '<tr class="acts"><th scope="row"><span class="sr">Actions</span></th>' + list.map(function (p) {
        var inC = p.type === 'Graded' && E.cart.qty(p.h) > 0;
        return '<td><button class="btn sm" type="button" data-add="' + esc(p.h) + '"' + (inC ? ' disabled' : '') + '>' + (inC ? 'In your cart' : 'Add to cart') + '</button><button class="rmc" type="button" data-uncmp="' + esc(p.h) + '">Remove</button></td>';
      }).join('') + '</tr></tbody></table></div>' +
      (list.length < CMAX ? '<p class="cmpm">' + (CMAX - list.length) + ' open ' + (CMAX - list.length === 1 ? 'spot' : 'spots') + '. <a class="link" href="' + L.shop({ type: ['Singles', 'Graded'] }) + '">Find another card</a></p>' : '') +
      '<p class="cmpf"><button class="link" type="button" id="cmpClr">Clear compare</button></p>';
  }
  function openCompare(opener) { renderCompare(); open($('#cmpDlg'), opener || $('#cmpBtn')); }

  /* stack the floating bits above the sticky bar and tray so nothing covers a button */
  function layoutFloat() {
    var bar = $('#sbar'), tray = $('#tray');
    var bh = bar && bar.classList.contains('on') ? bar.offsetHeight : 0;
    var th = tray && !tray.hidden ? tray.offsetHeight + 12 : 0;
    document.documentElement.style.setProperty('--barH', bh + 'px');
    document.documentElement.style.setProperty('--trayH', th + 'px');
  }

  /* ---------- the lookup card, shared everywhere ---------- */
  function specHTML(p) {
    var x = E.parse(p), out = [];
    if (isCard(p)) {
      if (x.set) out.push(['Set', x.set]);
      if (x.number) out.push(['No.', x.number]);
      if (x.rarity) out.push(['Rarity', x.rarity]);
      if (p.type === 'Singles' && x.condition) out.push(['Cond.', x.condition]);
    } else if (p.type === 'Sealed') {
      if (x.format) out.push(['Format', x.format]);
      if (x.code) out.push(['Code', x.code]);
    }
    if (!out.length) out.push(['Game', E.gameName(p.game)]);
    return '<dl class="sp">' + out.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
  }
  function card(p, o) {
    o = o || {};
    var x = E.parse(p), w = E.size(o.w || 240), slab = p.type === 'Graded', tall = isCard(p);
    var bd = [];
    if (x.lang === 'Japanese') bd.push('<span>Japanese</span>');
    if (x.presale) bd.push('<span>Presale</span>');
    if (p.compare > p.price) bd.push('<span class="sale">Sale</span>');
    var two = p.imgs[1];
    var inCart = slab && E.cart.qty(p.h) > 0;
    var kind = slab ? 'Graded' : p.type === 'Singles' ? 'Single' : E.gameName(p.game) + ' ' + lowerType(p.type);
    if (!slab && p.type === 'Singles' && p.game !== 'Pokémon') kind = E.gameName(p.game) + ' single';
    if (slab && p.game !== 'Pokémon') kind = E.gameName(p.game) + ', graded';
    return '<article class="lc' + (slab ? ' slab' : '') + (tall ? ' tall' : '') + '" data-h="' + esc(p.h) + '"><div class="media">' +
      '<a class="lim" href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true">' + (slab ? slabLabel(p) : '') +
      '<span class="tilt"><span class="flp"><img class="a' + (two ? ' has2' : '') + '" src="' + E.img(p.imgs[0], w) + '" alt="" loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async" width="240" height="' + (tall ? 320 : 240) + '">' +
      (two ? '<img class="b" src="' + E.img(p.imgs[1], w) + '" alt="" loading="lazy" decoding="async" width="240" height="' + (tall ? 320 : 240) + '">' : '') +
      '</span><span class="foil"></span></span></a>' +
      (bd.length ? '<div class="bd">' + bd.join('') + '</div>' : '') + cmpBtnHTML(p) + '</div>' +
      '<div class="ltx"><span class="kind">' + esc(kind) + '</span><a class="tt" href="' + L.product(p.h) + '" title="' + esc(p.title) + '">' + (o.q ? mark(p.title, o.q) : esc(p.title)) + '</a>' + specHTML(p) +
      '<div class="pr"><b>' + money(p.price) + '</b>' + (p.compare > p.price ? '<s>' + money(p.compare) + '</s>' : '') + '</div>' +
      '<div class="lact"><button class="add" type="button" data-add="' + esc(p.h) + '"' + (inCart ? ' disabled' : '') + '>' + (inCart ? 'In your cart' : 'Add to cart') + '</button></div></div></article>';
  }
  /* list (table) row for the shop's list view */
  function rowHTML(p, q) {
    var x = E.parse(p), slab = p.type === 'Graded', inCart = slab && E.cart.qty(p.h) > 0;
    return '<tr data-h="' + esc(p.h) + '"><td class="ri"><a href="' + L.product(p.h) + '" tabindex="-1" aria-hidden="true"><img src="' + E.img(p.imgs[0], E.size(48)) + '" alt="" width="36" height="48" loading="lazy"></a></td>' +
      '<td class="rn"><a href="' + L.product(p.h) + '" title="' + esc(p.title) + '">' + (q ? mark(p.title, q) : esc(p.title)) + '</a><small>' + esc(isCard(p) ? (x.set || E.gameName(p.game)) : E.gameName(p.game) + ' ' + lowerType(p.type)) + '</small></td>' +
      '<td class="rno">' + esc(x.number || '') + '</td><td class="rr">' + esc(x.rarity || '') + '</td>' +
      '<td class="rg">' + (slab ? '<span class="gtag">' + esc(gradeText(p)) + '</span>' : esc(x.condition || '')) + '</td>' +
      '<td class="rp">' + money(p.price) + (p.compare > p.price ? '<s>' + money(p.compare) + '</s>' : '') + '</td>' +
      '<td class="ra">' + cmpBtnHTML(p) + '<button class="add" type="button" data-add="' + esc(p.h) + '"' + (inCart ? ' disabled' : '') + '>' + (inCart ? 'In cart' : 'Add') + '</button></td></tr>';
  }

  /* touch: a long press on a single turns it to its back while held */
  function initFlip() {
    var t = 0, el = null;
    function end() { clearTimeout(t); if (el) el.classList.remove('flip'); el = null; }
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      var lc = e.target.closest && e.target.closest('.lc.tall:not(.slab)');
      if (!lc || !$('img.b', lc)) return;
      end(); el = lc; t = setTimeout(function () { if (el) el.classList.add('flip'); }, 380);
    }, { passive: true });
    ['pointerup', 'pointercancel', 'scroll'].forEach(function (n) { document.addEventListener(n, end, { passive: true, capture: n === 'scroll' }); });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.lc.flip')) e.preventDefault(); });
  }
  /* foil sheen + small tilt that follow the pointer (transform and opacity only) */
  function initFoil() {
    if (!FINE || RM) return;
    var cur = null, raf = 0, ev = null;
    function paint() {
      raf = 0; if (!cur || !ev) return;
      var r = cur.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y));
      var t = $('.tilt', cur), f = $('.foil', cur);
      if (t) t.style.transform = 'perspective(700px) rotateX(' + ((0.5 - y) * 7).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 9).toFixed(2) + 'deg)';
      if (f) f.style.setProperty('--fx', ((x - 0.5) * 70).toFixed(1) + '%');
      if (f) f.style.setProperty('--fy', ((y - 0.5) * 70).toFixed(1) + '%');
    }
    function reset(el) { var t = $('.tilt', el); if (t) t.style.transform = ''; }
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest && e.target.closest('.lim');
      if (el !== cur) { if (cur) { cur.classList.remove('lit'); reset(cur); } cur = el; if (cur) cur.classList.add('lit'); }
      ev = e; if (cur && !raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (cur) { cur.classList.remove('lit'); reset(cur); cur = null; } });
  }

  /* ---------- header search ---------- */
  function recent() { try { return JSON.parse(localStorage.getItem('e4recent')) || []; } catch (e) { return []; } }
  function saveRecent(q) {
    q = (q || '').trim(); if (q.length < 2) return;
    var r = recent().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q);
    try { localStorage.setItem('e4recent', JSON.stringify(r.slice(0, 5))); } catch (e) {}
  }
  function initSearch() {
    var input = $('#sq'), box = $('#sres'), form = $('#sform'), clr = $('#sclr'), sel = -1;
    var u = URLS.read(); if (PAGE === 'shop' && u.q) { input.value = u.q; clr.hidden = false; }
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
        show('<div class="none"><b>No results for "' + esc(q) + '"</b><p>Check the spelling, or try a set name, set code or card number.</p></div><h4>Popular games</h4>' + chipsPop() + '<a class="all" role="option" id="so-clr" href="#" data-clear>Clear search</a>');
        return;
      }
      var gc = {}, tc = {};
      res.forEach(function (p) { gc[p.game] = (gc[p.game] || 0) + 1; tc[p.type] = (tc[p.type] || 0) + 1; });
      var g = Object.keys(gc).sort(function (a, b) { return gc[b] - gc[a]; }).slice(0, 3), t = Object.keys(tc).sort(function (a, b) { return tc[b] - tc[a]; }).slice(0, 3);
      var chips = g.map(function (x, i) { return '<a role="option" id="so-g' + i + '" href="' + L.shop({ q: q, game: [x] }) + '">' + esc(E.gameName(x)) + '<span>' + gc[x] + '</span></a>'; }).concat(t.map(function (x, i) { return '<a role="option" id="so-t' + i + '" href="' + L.shop({ q: q, type: [x] }) + '">' + esc(typeName(x)) + '<span>' + tc[x] + '</span></a>'; }));
      show('<h4>Narrow it down</h4><div class="chips" role="group" aria-label="Games and types">' + chips.join('') + '</div><h4>Products</h4><div role="group" aria-label="Products">' +
        res.slice(0, 6).map(function (p, i) { var x = E.parse(p); return '<a class="hit" role="option" id="so-h' + i + '" href="' + L.product(p.h) + '"><img src="' + E.img(p.imgs[0], E.size(52)) + '" alt="" width="52" height="52" loading="lazy"><span class="t"><span>' + mark(p.title, q) + '</span><small>' + esc(p.type === 'Graded' ? gradeText(p) + ' graded' : E.gameName(p.game) + ' ' + lowerType(p.type)) + (x.number && isCard(p) ? ', #' + esc(x.number) : '') + '</small></span><b>' + money(p.price) + '</b></a>'; }).join('') +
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
    $('#cmpBtn').onclick = function () { openCompare(this); };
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
      if (openPanel && openPanel.id === 'cmpDlg') { var a = document.activeElement && document.activeElement.getAttribute('data-add'); renderCompare(); var f = a && $('#cmpBody [data-uncmp="' + CSS.escape(a) + '"]'); if (f) f.focus(); }
      $$('.lc.slab [data-add], tr [data-add]').forEach(function (b) { var p = E.get(b.getAttribute('data-add')); if (!p || p.type !== 'Graded') return; var inC = E.cart.qty(p.h) > 0; if (!b.classList.contains('ok')) { b.disabled = inC; b.textContent = inC ? (b.closest('tr') ? 'In cart' : 'In your cart') : (b.closest('tr') ? 'Add' : 'Add to cart'); } });
    });
    document.addEventListener('v4:cmp', function () {
      renderTray(); syncCmpButtons();
      if (openPanel && openPanel.id === 'cmpDlg') renderCompare();
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (b) { e.preventDefault(); addToCart(b.getAttribute('data-add'), 1, b); return; }
      var c = e.target.closest('[data-cmp]');
      if (c) { e.preventDefault(); pickCompare(c.getAttribute('data-cmp'), c); return; }
      var u = e.target.closest('[data-uncmp]');
      if (u) {
        e.preventDefault();
        var inDlg = !!u.closest('#cmpDlg'), inTray = !!u.closest('#tray');
        cmp.remove(u.getAttribute('data-uncmp'));
        if (inDlg) { var nx = $('#cmpBody [data-uncmp]') || $('#cmpBody .btn') || $('#cmpDlg [data-close]'); if (nx) nx.focus(); }
        if (inTray) { var nt = $('#tray [data-uncmp]') || $('#cmpBtn'); if (nt) nt.focus(); }
        return;
      }
      if (e.target.closest('#trayGo')) { openCompare(e.target.closest('#trayGo')); return; }
      if (e.target.closest('#trayClr')) { cmp.clear(); $('#cmpBtn').focus(); toast({ title: 'Compare cleared' }); return; }
      if (e.target.closest('#cmpClr')) { cmp.clear(); $('#cmpDlg [data-close]').focus(); return; }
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
    initSearch(); cartBadge(); renderTray(); initFoil(); initFlip();
    var setStick = function () { var hw = $('#hwrap'); if (hw) document.documentElement.style.setProperty('--stick', Math.round(hw.getBoundingClientRect().height + 12) + 'px'); layoutFloat(); };
    setStick(); addEventListener('resize', debounce(setStick, 100));
  }

  /* =========================================================
     PAGES
     ========================================================= */
  var pages = {};
  function crumbs(list) {
    return '<nav aria-label="Breadcrumb"><ol class="crumbs">' + list.map(function (c, i) { return '<li>' + (i < list.length - 1 ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>') + '</li>'; }).join('') + '</ol></nav>';
  }
  function band(list, h1, sub) { $('#band').innerHTML = crumbs(list) + '<h1>' + esc(h1) + '</h1>' + (sub ? '<p>' + sub + '</p>' : ''); }
  function cols(el, min) { var w = el.getBoundingClientRect().width || innerWidth; return Math.max(2, Math.floor((w + 14) / (min + 14))); }

  /* example queries taken from the catalog: the commonest card name, a set code that
     only matches its own set, and a grade */
  function examples() {
    var cards = E.all.filter(isCard), names = {}, codes = {};
    cards.forEach(function (p) {
      var x = E.parse(p), n = (x.name || '').replace(/\s*[([].*$/, '').trim();
      if (/\s/.test(n) && n.length < 22 && !/^\d/.test(n)) names[n] = (names[n] || 0) + 1;
      var m = x.set && x.set.match(/\(([A-Z]{3})\)/); if (m) codes[m[1]] = (codes[m[1]] || 0) + 1;
    });
    var name = Object.keys(names).sort(function (a, b) { return names[b] - names[a]; })[0];
    var code = Object.keys(codes).sort(function (a, b) { return codes[b] - codes[a]; }).filter(function (c) { var r = E.search(c); return r.length > 2 && r.every(function (p) { return p.title.indexOf('(' + c) > -1; }); })[0];
    var ex = [];
    if (name) ex.push([name, 'card name']);
    var opN = ['Trafalgar Law', 'Kaido', 'Dracule Mihawk'].filter(function (n) { return E.search(n).length; })[0];
    if (opN) ex.push([opN, 'One Piece card']);
    var oSet = ['Hyperia City', 'Glorious Victors', 'Homeworlds'].filter(function (n) { return E.search(n).length; })[0];
    if (oSet) ex.push([oSet, 'set']); else if (code) ex.push([code, 'set code']);
    ex.push(['PSA 10', 'grade']);
    return ex;
  }

  /* ---------------- HOME ---------------- */
  /* ---------- the hand: each game is a trading card, fanned out on home ---------- */
  /* cutout key and its source width (assets/hero/cutouts.json); drawn at most w/2 CSS px on desktop, w/3 on phones */
  var CUTS = { 'Pokémon': ['meg_pc', 870], 'Japanese Pokémon': ['abyss', 852], 'One Piece': ['op_her', 940], 'Lorcana': ['lor_hyp', 891], 'Riftbound': ['rb_rad', 752], 'Magic': ['mtg_ava', 956], 'Union Arena': ['ua_jjk', 771], 'Star Wars': ['sw_hw', 678], 'Warhammer 40k': ['w40k', 529], 'Warhammer AoS': ['aos', 375], 'Malediction': ['mal', 549], 'StarCraft': ['sc', 575], 'BattleTech': ['bt', 1200], 'Yu-Gi-Oh!': ['ygo', 990], 'Gundam': ['gun', 674], 'Grand Archive': ['ga', 998] };
  /* collection logos from data/collections.json that are real logos; the rest are photos, so those games show their name */
  var PKL = 'pokemon-logo-png_c057f478-01d0-40b2-8948-2be5509a6cac.webp?v=1749671501';
  var LOGOS = { 'Pokémon': PKL, 'Japanese Pokémon': PKL, 'Magic': 'Magic-The-Gathering-Logo-1993.png?v=1749672860', 'One Piece': 'One-Piece-Logo.png?v=1764127748', 'Lorcana': '800px-Disney_Lorcana_TCG_Logo_transparent.png?v=1749828004', 'Star Wars': 'SWTCG.webp?v=1749827883', 'Warhammer 40k': 'warhammer-logo-png_seeklogo-438364.png?v=1785856296', 'Union Arena': 'images.png?v=1758901493', 'Yu-Gi-Oh!': 'yugioh-logo.webp?v=1749827392', 'Grand Archive': 'grand-archive.png?v=1796311737' };
  var logoURL = function (g, px) { return LOGOS[g] ? window.E4CDN + 'collections/' + LOGOS[g] + '&width=' + px : ''; };
  var cutURL = function (g) { return CUTS[g] ? '../assets/hero/' + CUTS[g][0] + '.webp' : ''; };
  var STATS = null;
  function gameStats() {
    if (STATS) return STATS;
    STATS = {};
    E.all.forEach(function (p) { var o = STATS[p.game] = STATS[p.game] || { g: p.game, n: 0, t: {} }; o.n++; o.t[p.type] = (o.t[p.type] || 0) + 1; });
    return STATS;
  }
  function handGames() {
    var c = gameStats();
    return Object.keys(c).filter(function (g) { return CUTS[g]; }).map(function (g) { return c[g]; })
      .sort(function (a, b) { return (b.g === 'Pokémon') - (a.g === 'Pokémon') || b.n - a.n; }).slice(0, 10);
  }
  var handRows = function (o) { return ['Singles', 'Graded', 'Sealed', 'Tabletop'].filter(function (t) { return o.t[t]; }).slice(0, 3).map(function (t) { return [o.t[t], t === 'Graded' ? 'graded' : t.toLowerCase()]; }); };
  function faceHTML(o) {
    var cut = CUTS[o.g], logo = logoURL(o.g, 480);
    return '<span class="hc-face">' +
      '<span class="hc-spine"><b>' + esc(E.gameName(o.g)) + '</b><span>' + o.n.toLocaleString() + '</span></span>' +
      '<span class="hc-main">' +
      (logo ? '<span class="hc-logo"><img src="' + logo + '" alt="" loading="lazy" decoding="async"></span>' : '<span class="hc-name">' + esc(E.gameName(o.g)) + '</span>') +
      '<span class="hc-art"><img src="' + cutURL(o.g) + '" alt="" style="--w2:' + Math.floor(cut[1] / 2) + 'px;--w3:' + Math.floor(cut[1] / 3) + 'px" loading="lazy" decoding="async"></span>' +
      '<span class="hc-rows">' + handRows(o).map(function (r) { return '<span><b>' + r[0].toLocaleString() + '</b> ' + r[1] + '</span>'; }).join('') + '</span>' +
      '<span class="hc-go">Shop ' + esc(o.g) + '</span>' +
      '</span><span class="hc-sheen" aria-hidden="true"></span></span>';
  }
  function bandCard(st) {
    var pb = $('.pband'), g = (st.game || []).length === 1 ? st.game[0] : '', o = g && CUTS[g] && gameStats()[g], el = $('#bandCard');
    pb.classList.toggle('hascard', !!o);
    if (!o) { if (el) el.remove(); return; }
    if (!el || el.getAttribute('data-g') !== g) {
      if (el) el.remove();
      el = document.createElement('div'); el.className = 'bandcard'; el.id = 'bandCard'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-g', g);
      el.innerHTML = '<span class="hc-rim">' + faceHTML(o) + '</span>';
      $('.wrap', pb).appendChild(el);
    }
  }

  /* ---------- product poster: the product's own photo in the logo's inks ---------- */
  function initPoster(p) {
    var slab = p.type === 'Graded', cut = cutURL(p.game), logo = logoURL(p.game, 800), art = '';
    if (slab) art = (logo ? '<img class="pl" src="' + logo + '" alt="">' : '') + (cut ? '<img class="pc" src="' + cut + '" alt="">' : '');
    else if (p.imgs[0]) art = '<img class="pi" src="' + E.img(p.imgs[0], 600) + '" alt="">';
    var el = document.createElement('div');
    el.className = 'poster' + (slab ? ' gp' : p.type === 'Singles' ? ' sg' : ''); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg class="pf" width="0" height="0" focusable="false"><filter id="tri" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>' +
      '<feFuncR type="table" tableValues=".020 .216 .580 .420"/><feFuncG type="table" tableValues=".051 .035 .063 .875"/><feFuncB type="table" tableValues=".184 .478 .976 .953"/></feComponentTransfer></filter></svg>' +
      '<div class="px">' + art + '</div><i class="ht"></i><i class="sc"></i><span class="pw">' + esc(E.gameName(p.game)) + '</span><i class="edge"></i>';
    document.body.insertBefore(el, document.body.firstChild);
    document.body.classList.add('hasposter');
    function size() {
      var top = $('.pband').getBoundingClientRect().top + scrollY, pdp = $('.pdp'), b;
      if (getComputedStyle(pdp).gridTemplateColumns.split(' ').length > 1) b = $('#buy').getBoundingClientRect().bottom + scrollY + 64;
      else { var m = $('#mainImg').getBoundingClientRect(); b = Math.min(m.top + scrollY + m.height * 0.62, top + innerHeight * 0.62); }
      el.style.top = Math.round(top) + 'px'; el.style.height = Math.max(240, Math.round(b - top)) + 'px';
    }
    size();
    addEventListener('resize', debounce(size, 120));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    var mi = $('#mimg'); if (mi && !mi.complete) mi.addEventListener('load', size, { once: true });
    if (FINE && !RM) {
      var px = $('.px', el), raf = 0, ev = null;
      document.addEventListener('pointermove', function (e) {
        ev = e; if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; if (ev.pageY > el.offsetTop + el.offsetHeight) return;
          px.style.transform = 'translate3d(' + ((ev.clientX / innerWidth - 0.5) * -20).toFixed(1) + 'px,' + ((ev.clientY / innerHeight - 0.5) * -14).toFixed(1) + 'px,0)';
        });
      }, { passive: true });
    }
  }

  pages.home = function () {
    var st = { sort: 'new', page: 1 }, ex = examples();
    var counts = E.countBy('type');
    $('#heroSub').textContent = 'Search ' + counts.Singles + ' singles and ' + counts.Graded + ' graded cards by name, set code, card number or grade.';
    $('#lq').placeholder = 'Try ' + ex.slice(0, innerWidth < 600 ? 1 : 2).map(function (e) { return e[0]; }).join(', ');
    $('#try').innerHTML = '<span>Try</span>' + ex.map(function (e) { return '<button type="button" data-try="' + esc(e[0]) + '" aria-label="Search ' + esc(e[0]) + ', a ' + e[1] + '">' + esc(e[0]) + '</button>'; }).join('');
    var input = $('#lq'), grid = $('#resGrid');
    function render() {
      var q = input.value.trim();
      var s = Object.assign({}, st, { q: q.length >= 2 ? q : '' });
      var looking = !!(s.q || s.type || s.grader || s.lang);
      var r = filt(looking ? s : Object.assign({}, s, { type: ['Singles', 'Graded'] }));
      var list = looking ? r.list : E.distinct(r.list, 60);
      $('#qchips').innerHTML = quickHTML(s);
      var n = cols(grid, innerWidth < 600 ? 150 : 190) * (innerWidth < 600 ? 3 : 2);
      $('#resH').textContent = looking ? (s.q ? 'Results for "' + q + '"' : 'Matching cards') : 'Newest singles and slabs';
      $('#resP').textContent = looking ? (r.list.length ? plural(r.list.length, 'match', 'matches') + (r.list.length > n ? ', showing the first ' + n : '') + '.' : 'No matches.') : 'Just listed in the shop. Search above to look up something else.';
      var link = L.shop(Object.assign({}, looking ? s : { type: ['Singles', 'Graded'], sort: 'new' }, { page: 1 }));
      $('#resAll').href = link; $('#resAll').textContent = looking ? 'Open all ' + r.list.length.toLocaleString() + ' in the shop' : 'Shop all singles and slabs';
      $('#resAll').hidden = looking && !r.list.length;
      grid.innerHTML = list.length ? list.slice(0, n).map(function (p, i) { return card(p, { w: 220, eager: i < 6, q: s.q }); }).join('') : '<div class="empty"><b>No cards match "' + esc(q || 'these filters') + '"</b><p>Check the spelling, or try a set code or card number.</p><div class="acts"><button class="btn" type="button" id="resClr">Clear search and filters</button></div><div class="chips">' + popularChips() + '</div></div>';
      grid.className = list.length ? 'lgrid' : '';
      var rc = $('#resClr'); if (rc) rc.onclick = function () { input.value = ''; st = { sort: 'new', page: 1 }; render(); input.focus(); };
    }
    input.addEventListener('input', debounce(render, 90));
    $('#look').addEventListener('submit', function (e) {
      e.preventDefault(); var q = input.value.trim();
      saveRecent(q);
      location.href = L.shop(Object.assign({}, st, { q: q, sort: 'featured', page: 1 }));
    });
    $('#try').addEventListener('click', function (e) { var b = e.target.closest('[data-try]'); if (!b) return; input.value = b.getAttribute('data-try'); st = { sort: 'new', page: 1 }; render(); input.focus(); });
    $('#qchips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-qk]'); if (!b) return;
      var k = b.getAttribute('data-qk'), v = b.getAttribute('data-qv');
      toggleQuick(st, k, v); render();
      var again = $('#qchips [data-qk="' + k + '"][data-qv="' + CSS.escape(v) + '"]'); if (again) again.focus();
    });
    render();
    var lastW = innerWidth; addEventListener('resize', debounce(function () { if (innerWidth !== lastW) { lastW = innerWidth; render(); } }, 200));

    /* shop by set: one set from each game, the one with the most in stock */
    var SETRX = / - ([^-]+?) \(([A-Za-z0-9\/]{2,8})\)\s*$/, NOTSET = /playmat|top ?loader|storage|sleeve|binder|deck box/i, bySet = {};
    E.all.forEach(function (p) {
      if (p.game === 'Other') return;
      var name, code, m;
      if (p.game === 'Pokémon') { if (!isCard(p)) return; m = (E.parse(p).set || '').match(/^(.*?)\s*\(([A-Z0-9:]{2,8})\)/); if (!m || /promo/i.test(m[1])) return; name = m[1]; code = m[2]; }
      else { m = p.title.match(SETRX); if (!m || NOTSET.test(m[1])) return; name = m[1].replace(/^[A-Za-z0-9]+:\s*/, ''); code = m[2].replace(/\/$/, ''); }
      var k = p.game + '|' + code, st = bySet[k] || (bySet[k] = { game: p.game, code: code, name: name, n: 0, list: [] });
      st.n++; st.list.push(p);
    });
    var gameN = E.countBy('game'), perGame = {};
    Object.keys(bySet).forEach(function (k) { var st = bySet[k], b = perGame[st.game]; if (!b || st.n > b.n) perGame[st.game] = st; });
    var topSets = Object.keys(perGame).sort(function (a, b) { return (gameN[b] || 0) - (gameN[a] || 0); }).map(function (g) { return perGame[g]; }).slice(0, 14);
    var setCard = function (st, i) {
      var nw = E.sort(st.list.filter(function (p) { return p.imgs.length; }), 'new')[0], pk = st.game === 'Pokémon';
      var href = pk ? L.shop({ q: st.name, type: ['Singles', 'Graded'] }) : L.shop({ q: st.name, game: [st.game] });
      var tab = /[A-Za-z]/.test(st.code) ? st.code.toUpperCase() : 'Set ' + st.code;
      return '<li style="--i:' + i + ';--x:' + (i % 3) + '"><a href="' + href + '"><span class="tab">' + esc(tab) + '</span><span class="ib"><span class="nm"><b>' + esc(st.name) + '</b><small>' + esc(E.gameName(st.game)) + ', ' + plural(st.n, pk ? 'card' : 'item') + ' in stock</small></span>' + (nw ? '<img src="' + E.img(nw.imgs[0], 160) + '" alt="" width="44" height="60" loading="lazy" decoding="async">' : '') + '</span></a></li>';
    };
    var half = Math.ceil(topSets.length / 2);
    $('#sets').innerHTML = [topSets.slice(0, half), topSets.slice(half)].filter(function (g) { return g.length; }).map(function (g) {
      return '<div class="drw"><ol>' + g.map(function (st, i) { return setCard(st, i); }).join('') + '</ol><div class="drw-f" aria-hidden="true"><span>' + esc(E.gameName(g[0].game)) + ' to ' + esc(E.gameName(g[g.length - 1].game)) + '</span></div></div>';
    }).join('');

    /* rows take turns across games so one game can't fill a row */
    var mixGames = function (list, n) {
      var b = {}, order = [], out = [];
      list.forEach(function (p) { if (!b[p.game]) { b[p.game] = []; order.push(p.game); } b[p.game].push(p); });
      order.forEach(function (g) { b[g] = E.distinct(b[g], n); });
      for (var r = 0; out.length < n; r++) { var any = false; order.forEach(function (g) { if (b[g][r] && out.length < n) { out.push(b[g][r]); any = true; } }); if (!any) break; }
      return out;
    };

    /* graded row */
    var gAll = E.all.filter(function (p) { return p.type === 'Graded'; }), gc = E.countBy('grader');
    $('#gchips').innerHTML = '<a class="pill" href="' + L.shop({ type: ['Graded'] }) + '">All graded <small>' + gAll.length + '</small></a>' + E.GRADERS.filter(function (g) { return gc[g]; }).map(function (g) { return '<a class="pill" href="' + L.shop({ type: ['Graded'], grader: [g] }) + '">' + g + ' <small>' + gc[g] + '</small></a>'; }).join('');
    var shownH = $$('#resGrid .lc').map(function (c) { return c.getAttribute('data-h'); });
    var slabs = mixGames(E.sort(gAll, 'high').filter(function (p) { return p.game !== 'Other' && shownH.indexOf(p.h) < 0; }), 12);
    $('#slabs').innerHTML = slabs.map(function (p) { return card(p, { w: 220 }); }).join('');

    /* sealed row: different product lines, not the ones already in the hero */
    var heroH = ['celebrations-pokemon-center-elite-trainer-box-exclusive-celebrations-clb', 'gift-collection-one-piece-heroines-set-one-piece-promotion-cards-op-pr']; /* boxes on the light table */
    var sealed = mixGames(E.sort(E.all.filter(function (p) { return p.type === 'Sealed' && p.game !== 'Other' && p.imgs.length && heroH.indexOf(p.h) < 0; }), 'new'), 12);
    $('#sealed').innerHTML = sealed.map(function (p) { return card(p, { w: 220 }); }).join('');
    var fit = function () { oneRow(['#slabs', '#sealed']); };
    fit(); addEventListener('resize', debounce(fit, 150));

    /* this week + visit */
    var now = E.nowISO(), today = E.todayISO(), nowMin = +now.slice(11, 13) * 60 + +now.slice(14, 16);
    var evs = E.events(today, E.addDays(today, 6)).filter(function (e) { return e.day > today || (e.endMin > e.min ? e.endMin : 1440) > nowMin; }).slice(0, 6);
    $('#week').innerHTML = evs.length ? evs.map(function (e) { return '<li' + (e.day === today ? ' class="td"' : '') + '><time datetime="' + esc(e.start) + '"><b>' + (e.day === today ? 'Today' : DOW[dObj(e.day).getDay()]) + '</b>' + esc(e.time) + '</time><span><b>' + esc(e.title) + '</b>' + esc(e.game) + '</span></li>'; }).join('') : '<li class="none">No events on the calendar this week.</li>';
    /* night tabs: one per day from today, coloured like the events binder, each opens that night */
    var DVC = ['#7A1F3D', '#1B2A7A', '#4B1B8F', '#0D5C73', '#1F5E3A', '#5A2E86', '#0E3F7A'];
    var wkAll = E.events(today, E.addDays(today, 6));
    $('#wkt').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      var d = E.addDays(today, i), dt = dObj(d), n = wkAll.filter(function (e) { return e.day === d; }).length;
      return '<a role="listitem" class="wkt-t' + (n ? '' : ' none') + '" style="--c:' + DVC[(dt.getDay() + 6) % 7] + '" href="events.html?d=' + d + '" aria-label="' + (i ? DOW[dt.getDay()] : 'Today') + ' ' + dt.getDate() + ', ' + plural(n, 'event') + '"><b>' + (i ? DOW[dt.getDay()] : 'Today') + '</b><span>' + dt.getDate() + '</span><small aria-hidden="true">' + (n ? new Array(Math.min(n, 4) + 1).join('\u25CF') : '\u00A0') + '</small></a>';
    }).join('');
    $$('#week li').forEach(function (li) { var t = $('time', li), d = t && t.getAttribute('datetime').slice(0, 10); if (d) li.style.setProperty('--c', DVC[(dObj(d).getDay() + 6) % 7]); });

    /* door sign */
    var h = E.hours();
    $('#door').className = 'door' + (h.open ? '' : ' c');
    $('#openb').innerHTML = '<b>' + (h.open ? 'Open' : 'Closed') + '</b><span>' + esc(h.text.replace(/^(Open now|Closed), /, '')) + '</span>';
    $$('#door .door-h li').forEach(function (li) { var mt = li.getAttribute('data-d') === 'mt'; li.classList.toggle('on', mt ? (h.wd === 1 || h.wd === 2) : (h.wd === 0 || h.wd > 2)); });

    /* mini sell table: the counts go along to the sell page */
    var MS = { single: 0, graded: 0, sealed: 0 };
    $('#ms').addEventListener('click', function (e) {
      var b = e.target.closest('.ms-b'); if (!b) return;
      var row = b.closest('.ms-row'), k = row.getAttribute('data-k'), d = +b.getAttribute('data-d');
      MS[k] = Math.max(0, Math.min(30, MS[k] + d));
      $('.ms-n', row).textContent = MS[k];
      $('[data-d="-1"]', row).disabled = !MS[k];
      var lay = $('.ms-lay', row);
      if (d > 0 && MS[k] <= 8) { var sp = document.createElement('i'); sp.style.setProperty('--r', ((Math.random() - 0.5) * 9).toFixed(1) + 'deg'); lay.appendChild(sp); if (!RM && sp.animate) sp.animate([{ transform: 'translateY(-14px) rotate(var(--r))', opacity: 0 }, { transform: 'rotate(var(--r))', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
      if (d < 0 && MS[k] < 8 && lay.lastElementChild) lay.removeChild(lay.lastElementChild);
      var q = Object.keys(MS).filter(function (x) { return MS[x]; }), go = $('#msGo');
      go.href = 'sell.html' + (q.length ? '?' + q.map(function (x) { return x + '=' + MS[x]; }).join('&') : '');
      go.textContent = q.length ? 'Take these to the sell page' : 'How selling works';
      if (b.disabled) $('[data-d="1"]', row).focus();
    });
  };

  /* ---------------- SHOP ---------------- */
  pages.shop = function () {
    var PER = 24, st = URLS.read(), sheet = $('#filters');
    var isOpen = { type: true, game: true, grader: true, lang: true, price: true, sale: true }, showAllGames = false;
    var mq = matchMedia('(max-width:900px)');
    $('#sortD').innerHTML = E.SORTS.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('');
    function title(s) {
      if (s.q) return 'Results for "' + s.q + '"';
      var g = s.game || [], t = s.type || [], r = s.grader || [], l = s.lang || [];
      if (t.length === 1 && t[0] === 'Graded' && r.length === 1 && !g.length) return r[0] + ' graded cards';
      if (l.length === 1 && !t.length && !g.length) return l[0] + ' cards';
      if (t.length === 2 && t.indexOf('Singles') > -1 && t.indexOf('Graded') > -1 && !g.length) return 'Singles and graded cards';
      if (g.length === 1 && t.length === 1) return E.gameName(g[0]) + ' ' + lowerType(t[0]) + (t[0] === 'Singles' || t[0] === 'Graded' ? 's' : '');
      if (g.length === 1 && !t.length) return E.gameName(g[0]);
      if (t.length === 1 && !g.length) return typeName(t[0]);
      if (s.sale && !t.length && !g.length) return 'On sale';
      return 'Shop all';
    }
    var LAB = { type: typeName, game: E.gameName, grader: function (v) { return v; }, lang: function (v) { return v; }, price: function (v) { return (priceRow(v) || [0, v])[1]; }, sale: function () { return 'On sale'; } };
    function groupHTML(key, label, vals, counts) {
      var sel = st[key] || [], items = vals, more = '';
      if (key === 'game' && !showAllGames && vals.length > 9) {
        items = vals.slice(0, 8);
        sel.forEach(function (v) { if (items.indexOf(v) < 0) items.push(v); });
        more = '<button type="button" class="moreb" data-more>Show all ' + vals.length + ' games</button>';
      }
      return '<div class="fg"><button type="button" class="fgh" aria-expanded="' + isOpen[key] + '" aria-controls="fg-' + key + '" data-tog="' + key + '">' + label + '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4"/></svg></button><ul id="fg-' + key + '"' + (isOpen[key] ? '' : ' hidden') + '>' +
        items.map(function (v) {
          var c = counts[v] || 0, on = sel.indexOf(v) > -1, dis = !c && !on;
          return '<li><label' + (dis ? ' class="dis"' : '') + '><input type="checkbox" data-k="' + key + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span>' + esc(LAB[key](v)) + '</span><small>' + c.toLocaleString() + '</small></label></li>';
        }).join('') + '</ul>' + more + '</div>';
    }
    function render(push) {
      var r = filt(st), f = r.facets, n = r.list.length, pages = Math.max(1, Math.ceil(n / PER));
      if (st.page > pages) st.page = pages;
      var T = title(st);
      document.title = T + SUFFIX;
      var base = [['Home', 'index.html'], ['Shop all', 'shop.html']];
      if (T !== 'Shop all') base.push([T, '#']);
      $('#band').innerHTML = crumbs(base) + '<h1>' + esc(T) + '</h1><p>' + (st.q ? plural(n, 'product') + ' ' + (n === 1 ? 'matches' : 'match') + ' your search.' : plural(n, 'product') + ' in stock.') + ' Order online for pickup in Gibsonia or shipping.</p>';
      bandCard(st);
      $('#qchips').innerHTML = quickHTML(st);
      var gameVals = Object.keys(E.countBy('game')).sort(function (a, b) { return (f.game[b] || 0) - (f.game[a] || 0) || a.localeCompare(b); });
      var body = groupHTML('type', 'Type', E.TYPES.filter(function (t) { return f.type[t] || (st.type || []).indexOf(t) > -1; }), f.type) +
        groupHTML('game', 'Game', gameVals.filter(function (g) { return f.game[g] || (st.game || []).indexOf(g) > -1; }), f.game) +
        (f.showGrader ? groupHTML('grader', 'Grader', E.GRADERS, f.grader) : '') +
        (f.showLang || st.lang ? groupHTML('lang', 'Language', ['English', 'Japanese'], f.lang) : '') +
        groupHTML('price', 'Price', E.PRICES.map(function (p) { return p[0]; }), f.price) +
        groupHTML('sale', 'Deals', ['yes'], f.sale);
      var sortM = '<div class="fg mob"' + (mq.matches ? '' : ' hidden') + '><label class="flab" for="sortM">Sort by</label><select id="sortM" class="sel">' + E.SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (st.sort === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></div>';
      $('#fbody').innerHTML = sortM + body;
      $('#sheetN').textContent = 'Show ' + plural(n, 'result');
      var pills = [];
      if (st.q) pills.push(['q', st.q, 'Search: ' + st.q]);
      GK.forEach(function (k) { (st[k] || []).forEach(function (v) { pills.push([k, v, LAB[k](v)]); }); });
      $('#applied').innerHTML = pills.map(function (p) { return '<button type="button" data-rm-k="' + p[0] + '" data-rm-v="' + esc(p[1]) + '" aria-label="Remove ' + esc(p[2]) + '">' + esc(p[2]) + I.x + '</button>'; }).join('') + (pills.length > 1 ? '<button type="button" class="clear" data-clearall>Clear all</button>' : '');
      $('#applied').hidden = !pills.length;
      $('#fcount').textContent = pills.length ? pills.length : '';
      $('#cnt').innerHTML = n ? 'Showing <b>' + ((st.page - 1) * PER + 1) + '</b> to <b>' + Math.min(n, st.page * PER) + '</b> of <b>' + n.toLocaleString() + '</b>' : '<b>0</b> products';
      $('#sortD').value = st.sort;
      $$('#viewSeg button').forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-view') === 'list') === (st.view === 'list')); });
      var grid = $('#grid'), slice = r.list.slice((st.page - 1) * PER, st.page * PER);
      if (!n) {
        var last = pills[pills.length - 1];
        grid.className = '';
        grid.innerHTML = '<div class="empty"><b>' + (st.q && pills.length === 1 ? 'No results for "' + esc(st.q) + '"' : 'No products match') + '</b><p>' + (pills.length > 1 ? 'Remove a filter to see more. ' : '') + 'Check the spelling, or start from a game below.</p><div class="acts">' +
          (last && pills.length > 1 ? '<button class="btn" type="button" data-rm-k="' + last[0] + '" data-rm-v="' + esc(last[1]) + '">Remove last filter</button>' : '') +
          '<button class="btn' + (pills.length > 1 ? ' line' : '') + '" type="button" data-clearall>Clear all</button></div><div class="chips">' + popularChips() + '</div></div>';
        $('#pager').innerHTML = ''; $('#showing').textContent = '';
      } else {
        if (st.view === 'list') {
          grid.className = 'ltable';
          grid.innerHTML = '<table><caption class="sr">' + esc(T) + ', list view</caption><thead><tr><th scope="col"><span class="sr">Photo</span></th><th scope="col">Card or product</th><th scope="col">No.</th><th scope="col">Rarity</th><th scope="col">Grade or condition</th><th scope="col">Price</th><th scope="col"><span class="sr">Actions</span></th></tr></thead><tbody>' + slice.map(function (p) { return rowHTML(p, st.q); }).join('') + '</tbody></table>';
        } else {
          grid.className = 'lgrid';
          grid.innerHTML = slice.map(function (p, i) { return card(p, { w: 220, eager: i < 8, q: st.q }); }).join('');
        }
        var ph = '';
        if (pages > 1) {
          var a = function (pg, lab, cur, aria) { var hh = URLS.href(Object.assign({}, st, { page: pg }), 'shop.html'); return cur ? '<span aria-current="page">' + lab + '</span>' : '<a href="' + hh + '" data-page="' + pg + '"' + (aria ? ' aria-label="' + aria + '"' : '') + '>' + lab + '</a>'; };
          ph += st.page > 1 ? a(st.page - 1, I.left, false, 'Previous page') : '<span class="dis" aria-hidden="true">' + I.left + '</span>';
          var nums = [1, st.page - 1, st.page, st.page + 1, pages].filter(function (x, i, arr) { return x >= 1 && x <= pages && arr.indexOf(x) === i; }).sort(function (x, y) { return x - y; });
          nums.forEach(function (x, i) { if (i && x - nums[i - 1] > 1) ph += '<span class="gap" aria-hidden="true">…</span>'; ph += a(x, x, x === st.page, 'Page ' + x); });
          ph += st.page < pages ? a(st.page + 1, I.right, false, 'Next page') : '<span class="dis" aria-hidden="true">' + I.right + '</span>';
        }
        $('#pager').innerHTML = ph;
        $('#showing').textContent = pages > 1 ? 'Page ' + st.page + ' of ' + pages : '';
      }
      if (push) history[push === 'replace' ? 'replaceState' : 'pushState'](null, '', URLS.href(st, 'shop.html'));
      var act = (!st.q && st.type && st.type.length === 1 && !st.game && ({ Singles: 'Singles', Sealed: 'Sealed', Graded: 'Graded' })[st.type[0]]) || 'Shop all';
      $$('.nrow a, .mnav a').forEach(function (a) { if (a.textContent === act) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
    function toTop() { var stick = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--stick'), 10) || 150; var y = $('#results').getBoundingClientRect().top + scrollY - stick; if (scrollY > y) scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); }
    function dropHidden() { var f = filt(st).facets; if (st.grader && !f.showGrader) delete st.grader; }
    sheet.addEventListener('change', function (e) {
      var c = e.target;
      if (c.id === 'sortM') { st.sort = c.value; st.page = 1; render(true); return; }
      var k = c.getAttribute('data-k'); if (!k) return;
      var arr = (st[k] || []).slice(), i = arr.indexOf(c.value);
      if (c.checked && i < 0) arr.push(c.value); if (!c.checked && i > -1) arr.splice(i, 1);
      if (arr.length) st[k] = arr; else delete st[k];
      dropHidden();
      st.page = 1; render(true);
      var again = $('input[data-k="' + k + '"][value="' + CSS.escape(c.value) + '"]', sheet); if (again) again.focus();
    });
    sheet.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tog]');
      if (t) { var k = t.getAttribute('data-tog'); isOpen[k] = !isOpen[k]; t.setAttribute('aria-expanded', isOpen[k]); $('#fg-' + k).hidden = !isOpen[k]; return; }
      if (e.target.closest('[data-more]')) { showAllGames = true; render(); var fi = $('#fg-game input:not([disabled])'); if (fi) fi.focus(); }
    });
    $('#sortD').addEventListener('change', function () { st.sort = this.value; st.page = 1; render(true); });
    $('#viewSeg').addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (!b) return; if (b.getAttribute('data-view') === 'list') st.view = 'list'; else delete st.view; render('replace'); b.focus(); });
    $('#qchips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-qk]'); if (!b) return;
      var k = b.getAttribute('data-qk'), v = b.getAttribute('data-qv');
      toggleQuick(st, k, v); dropHidden(); render(true);
      var again = $('#qchips [data-qk="' + k + '"][data-qv="' + CSS.escape(v) + '"]'); if (again) again.focus();
    });
    document.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm-k]');
      if (rm) { var k = rm.getAttribute('data-rm-k'), v = rm.getAttribute('data-rm-v'); if (k === 'q') { delete st.q; $('#sq').value = ''; } else { st[k] = (st[k] || []).filter(function (x) { return x !== v; }); if (!st[k].length) delete st[k]; } dropHidden(); st.page = 1; render(true); var f1 = $('#applied button'); if (!f1 || f1.offsetParent === null) f1 = $('#sortD').offsetParent ? $('#sortD') : $('#fopen'); f1.focus(); return; }
      if (e.target.closest('[data-clearall]')) { st = { sort: st.sort, page: 1, view: st.view }; $('#sq').value = ''; render(true); ($('#sortD').offsetParent ? $('#sortD') : $('#fopen')).focus(); return; }
      var pg = e.target.closest('[data-page]');
      if (pg && pg.closest('#pager')) { e.preventDefault(); st.page = +pg.getAttribute('data-page'); render(true); toTop(); }
    });
    window.__shopSearch = function (q) { st = { q: q, sort: st.sort, page: 1, view: st.view }; render(true); toTop(); };
    addEventListener('popstate', function () { st = URLS.read(); $('#sq').value = st.q || ''; render(); });
    var sb = $('#fopen');
    var setSheet = function (on) { sheet.classList.toggle('on', on); document.body.classList.toggle('lock', on); sb.setAttribute('aria-expanded', on); if (on) { sheet.removeAttribute('inert'); $('#fclose').focus(); } else { if (mq.matches) sheet.setAttribute('inert', ''); sb.focus(); } };
    sb.onclick = function () { setSheet(true); };
    $('#fclose').onclick = function () { setSheet(false); };
    $('#sheetN').onclick = function () { setSheet(false); toTop(); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.classList.contains('on')) setSheet(false);
      if (e.key === 'Tab' && sheet.classList.contains('on')) { var f = focusables(sheet); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
    });
    var syncMq = function () { if (mq.matches && !sheet.classList.contains('on')) sheet.setAttribute('inert', ''); else sheet.removeAttribute('inert'); if (!mq.matches && sheet.classList.contains('on')) { sheet.classList.remove('on'); document.body.classList.remove('lock'); } var m = $('#fbody .mob'); if (m) m.hidden = !mq.matches; };
    mq.addEventListener('change', syncMq);
    render(); syncMq();
  };

  /* ---------------- PRODUCT ---------------- */
  pages.product = function () {
    var h = new URLSearchParams(location.search).get('h'), p = E.get(h);
    var root = $('#pmain');
    if (!p) {
      document.title = 'Product not found' + SUFFIX;
      $('#band').innerHTML = crumbs([['Home', 'index.html'], ['Shop all', 'shop.html'], ['Not found', '#']]) + '<h1>Product not found</h1><p>This item may have sold, or the link is old.</p>';
      root.innerHTML = '<div class="wrap"><div class="nf"><h2>Look it up instead</h2><p>Search by card name, set code or card number.</p><form action="shop.html" class="nfs"><label class="sr" for="nfq">Search the shop</label><input id="nfq" name="q" type="search" placeholder="Search cards, sets, boxes"><button class="btn" type="submit">Search</button></form><div class="chips">' + popularChips() + '</div></div></div>';
      return;
    }
    var x = E.parse(p), slab = p.type === 'Graded', imgs = p.imgs.length ? p.imgs : [''], idx = 0, tall = isCard(p);
    document.title = p.title + SUFFIX;
    var sh = E.short(p);
    $('#band').innerHTML = crumbs([['Home', 'index.html'], [E.gameName(p.game), L.shop({ game: [p.game] })], [typeName(p.type), L.shop({ game: [p.game], type: [p.type] })], [sh.length > 48 ? sh.slice(0, 46) + '…' : sh, '#']]);
    var specs = [];
    if (x.kind === 'single') { if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.condition) specs.push(['Condition', x.condition]); }
    if (slab) { var go = gradeOf(p); if (go.g) { specs.push(['Grader', go.g]); specs.push(['Grade', go.n]); } if (x.set) specs.push(['Set', x.set]); if (x.number) specs.push(['Card number', x.number]); if (x.rarity) specs.push(['Rarity', x.rarity]); if (x.cert) specs.push(['Cert number', x.cert]); }
    if (x.kind === 'sealed') { if (x.format) specs.push(['What it is', x.format]); if (x.code) specs.push(['Set code', x.code]); }
    if (x.lang === 'Japanese') specs.push(['Language', 'Japanese']);
    specs.push(['Game', E.gameName(p.game)]);
    if (p.vendor && !/^Elite 4/i.test(p.vendor) && !tall) specs.push(['Publisher', p.vendor]);
    var body = E.plainBody(p).replace(/^Product Details\s*/i, '').replace(/Card Number \/ Rarity:[^\n]*/i, '').trim();
    if (E.fold(body).replace(/[^a-z0-9]/g, '') === E.fold(p.title).replace(/[^a-z0-9]/g, '') || body.length < 12) body = '';
    var inCart = E.cart.qty(p.h);
    var rel = E.related(p, 8);
    var mw = Math.min(640, innerWidth);
    root.innerHTML = '<div class="wrap"><div class="pdp' + (tall ? ' tallp' : '') + '">' +
      '<div class="gal">' +
      '<div class="main' + (slab ? ' slab' : '') + '" id="mainImg" tabindex="0" role="button" aria-label="Open photo full screen' + (imgs.length > 1 ? '. Use the arrow keys to change photos.' : '') + '">' + (slab ? slabLabel(p) : '') + '<div class="mbox"><img class="m" id="mimg" src="' + E.img(imgs[0], E.size(mw)) + '" alt="' + esc(p.title) + '" width="640" height="' + (tall ? 853 : 640) + '" fetchpriority="high"><div class="lens" id="lens"></div></div>' +
      (imgs.length > 1 ? '<button class="gn p" type="button" aria-label="Previous photo" data-step="-1">' + I.left + '</button><button class="gn n" type="button" aria-label="Next photo" data-step="1">' + I.right + '</button><span class="cnt" id="gcnt">1 / ' + imgs.length + '</span>' : '') +
      '<span class="zh">' + I.zoom + '<span>' + (FINE ? 'Hover to zoom, click for full screen' : 'Tap for full screen') + '</span></span></div>' +
      (imgs.length > 1 ? '<div class="thumbs" role="group" aria-label="Product photos">' + imgs.map(function (im, i) { return '<button type="button" data-i="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + imgs.length + '" aria-current="' + (i === 0) + '"><img src="' + E.img(im, E.size(72)) + '" alt="" width="72" height="' + (tall ? 96 : 72) + '"></button>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="info"><p class="kick"><a href="' + L.shop({ game: [p.game] }) + '">' + esc(E.gameName(p.game)) + '</a><a href="' + L.shop({ type: [p.type] }) + '">' + esc(typeName(p.type)) + '</a>' + (x.presale ? '<span>Presale</span>' : '') + '</p><h1' + (p.title.length > 95 ? ' class="l3"' : p.title.length > 64 ? ' class="l2"' : '') + '>' + esc(p.title) + '</h1>' +
      '<dl class="sheet">' + specs.map(function (s) { return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="price"><b>' + money(p.price) + '</b>' + (p.compare > p.price ? '<s>' + money(p.compare) + '</s><span class="sale">Sale</span>' : '') + '<span class="stock"><i></i>In stock</span></div>' +
      '<p class="spay">Pay in full or over time with <b>Shop Pay</b> installments at checkout.</p>' +
      '<div class="buy" id="buy">' + (slab ? '' : '<span class="qty" role="group" aria-label="Quantity"><button type="button" id="qm" aria-label="Decrease quantity" disabled>−</button><input id="qv" type="number" inputmode="numeric" min="1" max="99" value="1" aria-label="Quantity"><button type="button" id="qp" aria-label="Increase quantity">+</button></span>') +
      '<button class="btn" type="button" id="addMain"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button>' + cmpBtnHTML(p, true) + '</div>' +
      (slab ? '<p class="onlyone">Graded cards are one of one, so the quantity is 1.' + (inCart ? ' <a class="link" href="cart.html">View cart</a>' : '') + '</p>' : '') +
      '<div class="pickup">' + I.store + '<div><b>Pickup available at Gibsonia</b><span>Usually ready in 24 hours. 5321 William Flinn Hwy, Suite 2.</span></div><a href="' + MAPS + '" target="_blank" rel="noopener">Directions</a></div>' +
      '<div class="ask"><a href="visit.html?ask=' + encodeURIComponent(p.title) + '#form">' + I.ask + 'Ask a question</a><button type="button" id="share">' + I.share + 'Copy link</button></div>' +
      (body ? '<div class="desc"><h2>Description</h2><div class="body" id="dbody">' + esc(body) + '</div><button class="tog link" type="button" id="dtog" hidden>Read more</button></div>' : '') +
      '</div></div>' +
      (rel.length ? '<section class="sec" aria-labelledby="rel"><div class="sh"><h2 id="rel">You may also like</h2><a class="more" href="' + L.shop({ game: [p.game], type: [p.type] }) + '">More ' + esc(E.gameName(p.game)) + ' ' + esc(typeName(p.type).toLowerCase()) + '</a></div><div class="lgrid rel">' + rel.map(function (q) { return card(q, { w: 220 }); }).join('') + '</div></section>' : '') + '</div>' +
      '<div class="sbar" id="sbar" aria-hidden="true"><div class="in wrap"><img src="' + E.img(imgs[0], E.size(48)) + '" alt="" width="' + (tall ? 36 : 48) + '" height="48"><div class="t"><b>' + esc(p.title) + '</b><span>' + money(p.price) + (slab ? ', ' + esc(gradeText(p)) : '') + '</span></div><button class="btn" type="button" id="addBar" tabindex="-1"' + (slab && inCart ? ' disabled' : '') + '>' + (slab && inCart ? 'In your cart' : 'Add to cart') + '</button></div></div>' +
      '<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden><div class="bar"><span id="lbc"></span><button class="x" type="button" id="lbx" aria-label="Close photo viewer">' + I.x + '</button></div><div class="stagez" id="lbs"><img id="lbi" alt=""></div><p class="hint">' + (FINE ? 'Scroll or press + and − to zoom. Drag to move. Arrow keys change photos.' : 'Pinch to zoom, drag to move, swipe to change photos.') + '</p></div>';
    initPoster(p);

    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.title, image: imgs.filter(Boolean).map(function (i) { return E.img(i, 1200); }), offers: { '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'USD', availability: 'https://schema.org/InStock' } });
    document.head.appendChild(ld);
    var fitRel = function () { oneRow(['.lgrid.rel']); };
    fitRel(); addEventListener('resize', debounce(fitRel, 150));

    /* gallery */
    var mimg = $('#mimg'), main = $('#mainImg'), lens = $('#lens');
    var setImg = function (i) {
      idx = (i + imgs.length) % imgs.length;
      mimg.src = E.img(imgs[idx], E.size(Math.min(640, $('.mbox').getBoundingClientRect().width || 640)));
      $$('.thumbs button').forEach(function (b, j) { b.setAttribute('aria-current', j === idx); });
      if ($('#gcnt')) $('#gcnt').textContent = (idx + 1) + ' / ' + imgs.length;
      lens.style.backgroundImage = '';
    };
    setImg(0);
    $$('.thumbs button').forEach(function (b) { b.onclick = function () { setImg(+b.getAttribute('data-i')); }; });
    main.addEventListener('click', function (e) { var s = e.target.closest('[data-step]'); if (s) { e.stopPropagation(); setImg(idx + (+s.getAttribute('data-step'))); return; } openLb(); });
    main.addEventListener('keydown', function (e) { if (e.target !== main) return; if (e.key === 'ArrowLeft') { e.preventDefault(); setImg(idx - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); setImg(idx + 1); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(); } });
    if (FINE) {
      var mbox = $('.mbox');
      mbox.addEventListener('pointermove', function (e) {
        var r = mbox.getBoundingClientRect(), xx = (e.clientX - r.left) / r.width, yy = (e.clientY - r.top) / r.height;
        if (!lens.style.backgroundImage) { lens.style.backgroundImage = 'url("' + E.img(imgs[idx], 1800) + '")'; lens.style.backgroundSize = (r.width * 2.4) + 'px ' + (r.height * 2.4) + 'px'; }
        lens.style.backgroundPosition = (xx * 100) + '% ' + (yy * 100) + '%';
        main.classList.add('zoom');
      });
      mbox.addEventListener('pointerleave', function () { main.classList.remove('zoom'); });
    }
    var sx = null; main.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    main.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40 && imgs.length > 1) { setImg(idx + (dx < 0 ? 1 : -1)); main.dataset.swiped = 1; setTimeout(function () { delete main.dataset.swiped; }, 300); } });
    main.addEventListener('click', function (e) { if (main.dataset.swiped) e.stopImmediatePropagation(); }, true);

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
    $('#share').onclick = function () { var u = location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast({ title: 'Link copied' }); }, function () { toast({ title: 'Copy this link', sub: u, ms: 6000 }); }); };
    var db = $('#dbody'), dt = $('#dtog');
    if (db && db.scrollHeight > 240) { db.classList.add('clip'); dt.hidden = false; dt.setAttribute('aria-expanded', 'false'); dt.onclick = function () { var c = db.classList.toggle('clip'); dt.textContent = c ? 'Read more' : 'Show less'; dt.setAttribute('aria-expanded', !c); }; }
    /* sticky add-to-cart bar */
    var bar = $('#sbar'), buy = $('#buy');
    new IntersectionObserver(function (en) {
      var past = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
      bar.classList.toggle('on', past); bar.setAttribute('aria-hidden', !past); $('#addBar').tabIndex = past ? 0 : -1;
      document.body.classList.toggle('has-bar', past);
      layoutFloat();
    }, { threshold: 0 }).observe(buy);
  };

  /* ---------------- CART PAGE ---------------- */
  pages.cart = function () {
    var root = $('#cartPage');
    function render() {
      var lines = E.cart.get(), n = E.cart.count();
      band([['Home', 'index.html'], ['Cart', '#']], 'Your cart', n ? plural(n, 'item') + ' in your cart.' : 'Nothing here yet.');
      if (!lines.length) { root.innerHTML = emptyCartHTML(); return; }
      var ae = document.activeElement, focusH = ae && ae.closest && ae.closest('.ci') ? [ae.closest('.ci').getAttribute('data-h'), ae.getAttribute('data-q')] : null;
      root.innerHTML = '<div class="cartp"><div><ul class="citems big" id="clines">' + lines.map(function (l) { return lineHTML(l, true); }).join('') + '</ul><p class="keep"><a class="more" href="shop.html">Keep shopping</a></p></div>' +
        '<aside class="summary" aria-label="Order summary"><div class="sub"><span>Subtotal</span><span>' + money(E.cart.subtotal()) + '</span></div><small>' + plural(n, 'item') + '. Taxes and shipping calculated at checkout.</small>' +
        '<button class="btn block" type="button" id="co">Check out</button><p class="mn" id="coN" hidden>Mockup: checkout goes to Shopify on the real site. Nothing was charged.</p>' +
        '<p class="spay">Shop Pay installments available at checkout.</p>' +
        '<div class="pick">' + I.store + '<span><b>Pickup in Gibsonia</b>Usually ready in 24 hours. Choose pickup at checkout.</span></div></aside></div>';
      $('#co').onclick = function () { $('#coN').hidden = false; };
      if (focusH && focusH[1]) { var b = $('.ci[data-h="' + CSS.escape(focusH[0]) + '"] [data-q="' + focusH[1] + '"]', root); if (b && !b.disabled) b.focus(); }
    }
    cartLineClicks(root);
    document.addEventListener('e4:cart', render);
    render();
  };

  /* ---------------- EVENTS ---------------- */
  var MELEE = 'https://melee.gg/Hub/Organization/15859';
  pages.events = function () {
    var u = new URLSearchParams(location.search), today = E.todayISO(), now = E.nowISO();
    var nowMin = +now.slice(11, 13) * 60 + +now.slice(14, 16);
    var dQ = /^\d{4}-\d{2}-\d{2}$/.test(u.get('d') || '') ? u.get('d') : null;
    var st = { ws: u.get('week') || weekStart(dQ || today), g: (u.get('game') || '').split(',').filter(Boolean), d: dQ };
    var minWs = weekStart(today), maxWs = weekStart(E.addDays(today, 56));
    if (st.ws < minWs) st.ws = minWs; if (st.ws > maxWs) st.ws = maxWs;
    var all = E.events(minWs, E.addDays(today, 90));
    var tn = E.events(today, today).filter(function (e) { return (e.endMin > e.min ? e.endMin : 1440) > nowMin; });
    var lead = tn[0] || all.filter(function (e) { return e.start > now; })[0];
    var leadT = lead && E.ticketFor(lead);
    $('#tonight').innerHTML = lead ? '<p class="when">' + (lead.day === today ? (lead.min <= nowMin ? 'Happening now' : 'Tonight at the shop') : 'Next at the shop, ' + esc(dLong(lead.day))) + '</p><h2>' + esc(lead.title) + '</h2><p class="meta">' + esc(lead.game) + ', ' + esc(lead.time) + ' to ' + esc(lead.endTime) + '</p>' + (lead.note ? '<p class="note">' + esc(lead.note) + '</p>' : '') +
      (tn.length > 1 ? '<ul class="also">' + tn.slice(1).map(function (e) { return '<li>' + esc(e.time) + ', ' + esc(e.title) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="acts"><a class="btn light" href="' + DISCORD + '" target="_blank" rel="noopener">Join on Discord</a><button class="btn ghost" type="button" data-ics="' + all.indexOf(lead) + '">Add to calendar</button>' + (leadT ? '<a class="btn ghost" href="' + L.product(leadT.h) + '">Ticket ' + money(leadT.price) + '</a>' : '') + '</div>' : '<h2>No events coming up</h2><div class="acts"><a class="btn light" href="' + DISCORD + '" target="_blank" rel="noopener">Join on Discord</a></div>';
    function evRow(e) {
      var tk = E.ticketFor(e), past = e.day === today && (e.endMin > e.min ? e.endMin : 1440) <= nowMin, live = e.day === today && e.min <= nowMin && !past;
      return '<li class="ev' + (e.day === today ? ' td' : '') + (past ? ' past' : '') + '"><time datetime="' + esc(e.start) + '">' + esc(e.time) + '<small>to ' + esc(e.endTime) + '</small></time><div class="et"><b>' + esc(e.title) + '</b><span>' + esc(e.game) + (live ? ', happening now' : '') + '</span>' + (e.note ? '<small>' + esc(e.note.slice(0, 140)) + (e.note.length > 140 ? '…' : '') + '</small>' : '') + '</div><div class="acts">' + (tk ? '<a class="tix" href="' + L.product(tk.h) + '">Ticket ' + money(tk.price) + '</a>' : '') + '<a class="link" href="' + MELEE + '" target="_blank" rel="noopener" aria-label="' + esc(e.title) + ' on melee.gg (opens in a new tab)">melee.gg</a>' + '<button type="button" class="link" data-ics="' + all.indexOf(e) + '" aria-label="Add ' + esc(e.title) + ' on ' + esc(dLong(e.day)) + ' to calendar">Add to calendar</button></div></li>';
    }
    /* the week as a binder: a divider tab per night, that night's page in front */
    var DVC = ['#7A1F3D', '#1B2A7A', '#4B1B8F', '#0D5C73', '#1F5E3A', '#5A2E86', '#0E3F7A'], DAYS = [];
    function pick(days) {
      var ds = days.map(function (x) { return x.d; });
      if (st.d && ds.indexOf(st.d) > -1) return ds.indexOf(st.d);
      var i = ds.indexOf(today); if (i > -1) return i;
      for (i = 0; i < days.length; i++) if (days[i].n && days[i].d >= today) return i;
      return 0;
    }
    function dividers(days) {
      DAYS = days; if (!days.length) return '';
      var s = pick(days); st.d = days[s].d;
      return '<div class="dv"><div class="dv-pg" id="dvPg" role="tabpanel" tabindex="-1" aria-labelledby="dvt' + s + '">' + days[s].html + '</div>' +
        '<div class="dv-tabs" role="tablist" aria-label="Nights this week">' + days.map(function (x, i) {
          return '<button type="button" role="tab" class="dvt' + (x.d === today ? ' td' : '') + (x.d < today ? ' gone' : '') + '" id="dvt' + i + '" aria-selected="' + (i === s) + '" aria-controls="dvPg" tabindex="' + (i === s ? 0 : -1) + '" data-dv="' + i + '" style="--c:' + DVC[x.wd] + '">' +
            '<b>' + (x.d === today ? 'Today' : DOW[x.wd]) + '</b><span>' + esc(dShort(x.d)) + '</span><small>' + (x.n ? plural(x.n, 'event') : 'No events') + '</small></button>';
        }).join('') + '</div></div>';
    }
    function flipTo(i, focus) {
      var pg = $('#dvPg'), x = DAYS[i]; if (!pg || !x) return;
      var tabs = $$('.dvt'), was = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      if (was === i) return;
      st.d = x.d;
      if (!RM && pg.animate) {
        var old = pg.cloneNode(true); old.removeAttribute('id'); old.removeAttribute('role'); old.setAttribute('aria-hidden', 'true'); old.classList.add('dv-old');
        pg.parentNode.insertBefore(old, pg.nextSibling);
        var fwd = i > was;
        old.style.transformOrigin = fwd ? '0 50%' : '100% 50%';
        old.animate([{ transform: 'rotateY(0)', opacity: 1 }, { transform: 'rotateY(' + (fwd ? -96 : 96) + 'deg)', opacity: 0.6 }], { duration: 460, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }).onfinish = function () { old.remove(); };
      }
      pg.innerHTML = x.html; pg.setAttribute('aria-labelledby', 'dvt' + i);
    }
    function render(push) {
      var end = E.addDays(st.ws, 6);
      var inG = function (e) { return !st.g.length || st.g.indexOf(e.game) > -1; };
      var win = all.filter(function (e) { return e.day >= st.ws && e.day <= end; });
      var cnt = {}; win.forEach(function (e) { cnt[e.game] = (cnt[e.game] || 0) + 1; });
      var tags = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || a.localeCompare(b); });
      st.g.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
      $('#gchips').innerHTML = '<button type="button" class="qc" data-g="" aria-pressed="' + !st.g.length + '"><span>All games</span><small>' + win.length + '</small></button>' + tags.map(function (t) { var on = st.g.indexOf(t) > -1; return '<button type="button" class="qc" data-g="' + esc(t) + '" aria-pressed="' + on + '"' + (!cnt[t] && !on ? ' disabled' : '') + '>' + (on ? I.check : '') + '<span>' + esc(t) + '</span><small>' + (cnt[t] || 0) + '</small></button>'; }).join('');
      $('#wlab').textContent = dShort(st.ws) + ' to ' + dShort(end);
      $('#wprev').disabled = st.ws <= minWs; $('#wnext').disabled = st.ws >= maxWs; $('#wtoday').disabled = st.ws === minWs;
      var shown = win.filter(inG), out = '', days = [];
      for (var k = 0; k < 7; k++) {
        var d = E.addDays(st.ws, k), evs = shown.filter(function (e) { return e.day === d; });
        if (!evs.length && st.g.length) continue;
        var wd = dObj(d).getDay();
        days.push({ d: d, wd: wd, n: evs.length, html: '<section class="day' + (d === today ? ' today' : '') + (d < today ? ' gone' : '') + '" aria-label="' + esc(dLong(d)) + '"><h3><b>' + (d === today ? 'Today' : DOW[wd]) + '</b><span>' + esc(dShort(d)) + '</span></h3>' + (evs.length ? '<ul>' + evs.map(evRow).join('') + '</ul>' : '<p class="none">No events. Shop open ' + (wd === 1 || wd === 2 ? '10:30 AM to 5:30 PM' : '10:30 AM to 6:30 PM') + '.</p>') + '</section>' });
      }
      out = dividers(days);
      $('#cal').innerHTML = out || '<div class="empty"><b>No events match</b><p>Try another game or week.</p><div class="acts"><button class="btn" type="button" data-g="">Show all games</button></div></div>';
      if (push) { var q = new URLSearchParams(); if (st.ws !== minWs) q.set('week', st.ws); if (st.g.length) q.set('game', st.g.join(',')); history.replaceState(null, '', 'events.html' + (q.toString() ? '?' + q : '')); }
    }
    document.addEventListener('click', function (e) {
      var ic = e.target.closest('[data-ics]'); if (ic) { var ev = all[+ic.getAttribute('data-ics')]; if (ev) { E.ics(ev); toast({ title: 'Calendar file downloaded', sub: 'Open it to add ' + ev.title + ' to your calendar.' }); } return; }
      var g = e.target.closest('[data-g]'); if (g) { var t = g.getAttribute('data-g'); if (!t) st.g = []; else { var i = st.g.indexOf(t); if (i > -1) st.g.splice(i, 1); else st.g.push(t); } render(true); var f = $('#gchips [data-g="' + CSS.escape(t) + '"]'); if (f) f.focus(); }
    });
    $('#cal').addEventListener('click', function (e) { var t = e.target.closest('.dvt'); if (t) flipTo(+t.getAttribute('data-dv')); });
    $('#cal').addEventListener('keydown', function (e) {
      var t = e.target.closest('.dvt'); if (!t) return;
      var i = +t.getAttribute('data-dv'), n = DAYS.length, k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowRight') i = (i + 1) % n; else if (k === 'ArrowUp' || k === 'ArrowLeft') i = (i - 1 + n) % n; else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1; else return;
      e.preventDefault(); flipTo(i, true);
    });
    $('#wprev').onclick = function () { st.ws = E.addDays(st.ws, -7); render(true); };
    $('#wnext').onclick = function () { st.ws = E.addDays(st.ws, 7); render(true); };
    $('#wtoday').onclick = function () { st.ws = minWs; render(true); };
    render();
  };

  /* ---------------- forms ---------------- */
  function validateForm(f, done) {
    f.setAttribute('novalidate', '');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      $$('[data-req]', f).forEach(function (inp) {
        var wrap = inp.closest('.fld'), err = $('.err', wrap), v = inp.value.trim(), msg = '';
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
  /* sell: a light table with one row per kind; each tap lays a stand-in down */
  function initSellTable() {
    var t = $('.sl-table'); if (!t) return;
    var N = { single: 0, graded: 0, sealed: 0 }, ONE = { single: 'single', graded: 'graded card', sealed: 'sealed item' }, MAXV = 14;
    function words() { return Object.keys(N).filter(function (k) { return N[k]; }).map(function (k) { return plural(N[k], ONE[k]); }); }
    function sync(k) {
      var row = $('.sl-row[data-k="' + k + '"]', t);
      $('.sl-chip', row).textContent = N[k];
      $('[data-d="-1"]', row).disabled = !N[k];
      var w = words(), sel = $('#skind'), into = $('#slInto');
      $('#slSum').textContent = w.length ? 'On your table: ' + w.join(', ') + '.' : 'Your table is empty.';
      if (into) { into.hidden = !w.length; into.textContent = w.length ? 'From your table: ' + w.join(', ') + '.' : ''; }
      var kinds = Object.keys(N).filter(function (x) { return N[x]; });
      if (sel && kinds.length) sel.value = kinds.length > 1 ? 'A mix' : { single: 'Singles', graded: 'Graded cards', sealed: 'Sealed product' }[kinds[0]];
    }
    t.addEventListener('click', function (e) {
      var b = e.target.closest('.sl-b'); if (!b) return;
      var row = b.closest('.sl-row'), k = row.getAttribute('data-k'), lay = $('.sl-lay', row), d = +b.getAttribute('data-d');
      if (d > 0) {
        N[k]++;
        if (N[k] <= MAXV) {
          var s = document.createElement('span'); s.className = 'si ' + k;
          s.style.setProperty('--r', ((Math.random() - 0.5) * 7).toFixed(1) + 'deg');
          lay.appendChild(s);
          if (!RM && s.animate) s.animate([{ transform: 'translateY(-28px) rotate(calc(var(--r) * 3)) scale(1.08)', opacity: 0, boxShadow: '0 22px 18px -10px rgba(5,13,47,.35)' }, { transform: 'rotate(var(--r))', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
        } else row.classList.add('more');
      } else if (N[k]) {
        N[k]--;
        if (N[k] < MAXV) { row.classList.remove('more'); var last = lay.lastElementChild; if (last) last.remove(); }
      }
      sync(k);
      if (b.disabled) $('[data-d="1"]', row).focus();
    });
    var u = new URLSearchParams(location.search);
    Object.keys(N).forEach(function (k) { var n = Math.min(30, Math.max(0, parseInt(u.get(k), 10) || 0)), plus = $('.sl-row[data-k="' + k + '"] [data-d="1"]', t); for (var i = 0; i < n && plus; i++) plus.click(); });
  }
  pages.sell = function () {
    initSellTable();
    var f = $('#sellForm'), file = $('#csv'), drop = $('#drop'), ok = $('#fileok');
    var take = function (fl) {
      if (!fl) return;
      ok.hidden = false;
      if (!/\.csv$/i.test(fl.name)) { ok.className = 'fileok bad'; ok.innerHTML = '<span>That file isn\'t a CSV. Export a .csv from TCGplayer or Collectr.</span>'; return; }
      var r = new FileReader();
      r.onload = function () {
        var rows = String(r.result).split(/\r?\n/).filter(function (l) { return l.trim(); }), n = Math.max(0, rows.length - 1);
        ok.className = 'fileok'; ok.innerHTML = '<span><b>' + esc(fl.name) + '</b>' + plural(n, 'row') + ' read in your browser. Nothing was uploaded.</span><button type="button" class="link" id="unfile">Remove</button>';
        $('#unfile').onclick = function () { file.value = ''; ok.hidden = true; file.focus(); };
      };
      r.readAsText(fl.slice(0, 2e6));
    };
    file.addEventListener('change', function () { take(file.files[0]); });
    ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); if (t === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); }); });
    validateForm(f, function () { $('#sellSent').hidden = false; f.hidden = true; $('#sellSent').focus(); });
  };

  /* ---------------- VISIT ---------------- */
  pages.visit = function () {
    var h = E.hours(), t = E.todayISO(), evs = E.events(t, t);
    $('#openb').className = 'openb' + (h.open ? '' : ' c');
    $('#openb').innerHTML = '<i></i>' + esc(h.text);
    $('#hoursT').innerHTML = h.table.map(function (r) { return '<tr' + (r[2] ? ' class="on"' : '') + '><th scope="row">' + r[0] + (r[2] ? ' <small>Today</small>' : '') + '</th><td>' + r[1] + '</td></tr>'; }).join('');
    $('#todayEv').innerHTML = evs.length ? '<ul class="tev">' + evs.map(function (e) { return '<li><time>' + esc(e.time) + '</time><span><b>' + esc(e.title) + '</b>' + esc(e.game) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">No events on the calendar today. <a class="link" href="events.html">See the week</a></p>';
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
  initChrome();
  /* hooks for v4-3d.js (the light table and the 3D inspector) */
  window.V4 = { SRC: SRC, handGames: handGames, handRows: handRows, logoURL: logoURL, addToCart: addToCart, pickCompare: pickCompare, cmp: cmp, openCompare: openCompare, gradeText: gradeText, isCard: isCard, L: L, toast: toast, plural: plural };
  if (pages[PAGE]) pages[PAGE]();
  requestAnimationFrame(function () { document.documentElement.classList.remove('boot'); });
})();
