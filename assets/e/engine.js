/* Elite 4 mockup engine: data, search, filters, cart, hours, events.
   Shared by every version. No markup or styling here.
   Needs catalog.js (window.E4P, window.E4CDN) and, for events, events.js (window.E4EV). */
(function () {
  'use strict';
  /* where the shared assets live, from this script's own URL (works from any version folder) */
  var ASSET = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/e\/engine\.js.*$/, '') : '../assets/';
  })();
  /* three.js, loaded once on demand. Resolves THREE, or null when WebGL is missing. */
  var threeP = null;
  function webgl() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  }
  function three() {
    if (threeP) return threeP;
    threeP = new Promise(function (res) {
      if (!webgl()) return res(null);
      if (window.THREE) return res(window.THREE);
      var sc = document.createElement('script');
      sc.src = ASSET + 'vendor/three.r170.min.js';
      sc.onload = function () { res(window.THREE || null); };
      sc.onerror = function () { res(null); };
      document.head.appendChild(sc);
    });
    return threeP;
  }
  var P = window.E4P || [];
  var CDN = window.E4CDN || '';

  /* ---------- rows ---------- */
  function rec(r, i) {
    return {
      i: i, h: r[0], title: r[1], price: +r[2] || 0, compare: +r[3] || 0, imgs: r[4] || [],
      game: r[5] || 'Other', type: r[6] || '', grader: r[7] || '', grade: r[8] || '',
      date: r[9] || '', vendor: r[10] || '', body: r[11] || ''
    };
  }
  var ALL = P.map(rec);
  /* A few live listings are typed "Sealed" in Shopify but are single cards
     (card number or condition in the title). Show them as singles; listed in NOTES. */
  ALL.forEach(function (p) {
    if (p.type !== 'Sealed') return;
    var parts = p.title.split(' - ');
    if (/deck|box|pack|bundle|collection|tin\b|display|case|kit/i.test(parts[0])) return;
    if ((parts[1] && /^\s*[A-Z]{0,5}-?\d{1,4}(?:\/\d{1,4})?\s*$/.test(parts[1])) || /\s(?:NM|LP|MP|HP|DMG)\+?\s*$/.test(p.title)) {
      p.type = 'Singles'; p.fixed = 'type';
      if (p.game === 'Other' && /\b(?:SV|SWSH|ME\d\d|XY|SM)\b/.test(p.title)) p.game = 'Pokémon';
    }
  });
  var BY = {};
  ALL.forEach(function (p) { BY[p.h] = p; });

  var fold = function (s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  };
  var esc = function (t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var money = function (n) {
    return '$' + (+n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  function img(path, px) {
    if (!path) return '';
    if (path.indexOf('files/') !== 0 && path.indexOf('products/') !== 0) return path;
    var w = Math.min(2048, Math.max(64, Math.round(px || 600)));
    return CDN + path + (path.indexOf('?') > -1 ? '&' : '?') + 'width=' + w;
  }
  /* width for a box: CSS width x DPR, rounded up to a step so the CDN cache is reused */
  function size(cssW) {
    var w = cssW * Math.min(3, window.devicePixelRatio || 1);
    var steps = [160, 240, 360, 480, 640, 800, 1000, 1200, 1500, 1800, 2048];
    for (var k = 0; k < steps.length; k++) if (steps[k] >= w) return steps[k];
    return 2048;
  }

  /* ---------- display names ---------- */
  var GAME_NAME = { 'Magic': 'Magic: The Gathering', 'Other': 'Other games', 'Halo': 'Halo Flashpoint' };
  var gameName = function (g) { return GAME_NAME[g] || g; };
  var GROUPS = [
    ['Pokémon', ['Pokémon', 'Japanese Pokémon']],
    ['Card games', ['One Piece', 'Magic', 'Lorcana', 'Riftbound', 'Union Arena', 'Star Wars', 'Yu-Gi-Oh!', 'Grand Archive', 'Final Fantasy', 'Weiss Schwarz', 'Gundam']],
    ['Tabletop and minis', ['Warhammer 40k', 'Warhammer AoS', 'Malediction', 'StarCraft', 'BattleTech', 'Necromunda', 'Halo']],
    ['Everything else', ['Other']]
  ];
  var TYPES = ['Singles', 'Sealed', 'Graded', 'Tabletop', 'Supplies', 'Collectibles', 'Event tickets'];
  var GRADERS = ['PSA', 'CGC', 'TAG', 'BGS'];
  var PRICES = [['u25', 'Under $25', 0, 25], ['25-50', '$25 to $50', 25, 50], ['50-100', '$50 to $100', 50, 100], ['100-250', '$100 to $250', 100, 250], ['250', '$250 and up', 250, 1e9]];

  /* ---------- parsing (never guess: empty when it doesn't parse) ---------- */
  var COND = { NM: 'Near Mint', LP: 'Lightly Played', MP: 'Moderately Played', HP: 'Heavily Played', DMG: 'Damaged' };
  var FORMATS = [
    [/\bsleeves?\b/i, 'Card sleeves'], [/deck ?box/i, 'Deck box'], [/\bbinder\b|portfolio/i, 'Binder'], [/playmat/i, 'Playmat'], [/top ?loaders?/i, 'Toploaders'],
    [/elite trainer box plus/i, 'Elite Trainer Box Plus'], [/elite trainer box|\betb\b/i, 'Elite Trainer Box'],
    [/ultra[- ]premium collection/i, 'Ultra-Premium Collection'], [/premium collection/i, 'Premium Collection'],
    [/collector booster display|collector booster box/i, 'Collector Booster Display'],
    [/booster display|booster box|display box/i, 'Booster box'], [/booster bundle|\bbundle\b/i, 'Bundle'],
    [/booster pack|\bpack\b/i, 'Booster pack'], [/\bblister\b/i, 'Blister'], [/\btin\b/i, 'Tin'],
    [/starter deck|starter set|trial deck|precon|commander deck/i, 'Deck'], [/\bcollection\b/i, 'Collection'],
    [/prerelease kit/i, 'Prerelease kit'], [/\bcase\b/i, 'Case'], [/\bbox\b/i, 'Box']
  ];
  var cache = {};
  function parse(p) {
    if (typeof p === 'string') p = BY[p];
    if (!p) return {};
    if (cache[p.h]) return cache[p.h];
    var o = { kind: p.type === 'Graded' ? 'graded' : p.type === 'Singles' ? 'single' : p.type === 'Sealed' ? 'sealed' : 'other' };
    var m = p.body.match(/Card Number \/ Rarity:\s*([^\n]+?)\s+\/\s+([^\n]+)/i);
    if (m) { o.number = m[1].trim(); o.rarity = m[2].trim(); }
    var parts = p.title.split(' - ').map(function (s) { return s.trim(); });
    if (o.kind === 'single' || o.kind === 'graded') {
      o.name = parts[0].replace(/\s*\((?:PSA|CGC|TAG|BGS)[^)]*\)\s*$/i, '');
      var setPart = parts.filter(function (s, k) { return k > 0 && /\([A-Z0-9][A-Za-z0-9:\- ]{1,12}\)/.test(s); })[0];
      if (setPart) o.set = setPart.replace(/^[A-Za-z0-9&]+:\s*/, '').replace(/\s*\((?:NM|LP|MP|HP|DMG)\)\s*$/i, '').replace(/\s+(?:NM|LP|MP|HP|DMG)$/, '').replace(/\s*\((?:PSA|CGC|TAG|BGS)[^)]*\)\s*$/i, '').trim();
      if (!o.number && parts[1] && /^[A-Z]{0,5}-?\d{1,4}(?:\/[A-Z]{0,5}-?\d{1,4})?$/.test(parts[1])) o.number = parts[1];
      if (o.set) o.set = o.set.replace(/\s*\((?:PSA|CGC|TAG|BGS)[^)]*\).*$/i, '').trim();
      var c = p.title.match(/(?:\s-\s|\(|\s)(NM|LP|MP|HP|DMG)\)?\s*$/);
      if (c && o.kind === 'single') o.condition = COND[c[1]];
      if (!o.number) { var n = p.title.match(/#\s?([A-Z]{0,4}\d{1,4}[a-z]?)\b/); if (n) o.number = n[1]; }
    }
    if (o.kind === 'graded') {
      o.grader = p.grader; o.grade = p.grade;
      var g = p.title.match(/^(.+?)\s#\s?([A-Za-z]{0,4}\d{1,4}[a-z]?)\s+(.+?)\s*\((?:PSA|CGC|TAG|BGS)[^)]*\)\s*$/);
      if (g && !o.set) {
        o.name = g[1].replace(/\s*\[[^\]]*\]\s*/g, ' ').trim();
        o.number = o.number || g[2];
        var st = g[3].replace(/^(?:Pokemon|Pokémon)\s+/i, '').replace(/^Japanese\s+/i, '').trim();
        if (st && !/^(?:PSA|CGC|TAG|BGS)/.test(st)) o.set = st;
      }
      var cert = (p.title + ' ' + p.body).match(/cert(?:ification)?\s*(?:number|no\.?|#)?\s*:?\s*(\d{6,})/i);
      if (cert) o.cert = cert[1];
    }
    if (o.kind === 'sealed') {
      for (var k = 0; k < FORMATS.length; k++) if (FORMATS[k][0].test(p.title)) { o.format = FORMATS[k][1]; break; }
      var code = p.title.match(/\(([A-Za-z0-9-]{2,8})\)\s*(?:\(Japanese\))?\s*$/);
      if (code) o.code = code[1].toUpperCase();
    }
    if (/japanese/i.test(p.title) || p.game === 'Japanese Pokémon') o.lang = 'Japanese';
    if (/^presale item/i.test(p.body)) o.presale = true;
    cache[p.h] = o;
    return o;
  }
  /* shorter title for tight spots */
  function short(p) {
    var t = p.title.replace(/\s*\((?:NM|LP|MP)\)\s*$/, '').replace(/\s+-\s+(?:NM|LP|MP|HP)$/, '');
    if (p.type === 'Sealed' || p.type === 'Tabletop' || p.type === 'Supplies') t = t.split(' - ')[0];
    return t.replace(/\s{2,}/g, ' ').trim();
  }
  function plainBody(p) {
    return p.body.replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').trim();
  }

  /* ---------- search ---------- */
  function hay(p) {
    if (!p._hay) {
      var t = p.title, extra = [];
      if (/elite trainer box/i.test(t)) extra.push('etb');
      if (/ultra[- ]premium collection/i.test(t)) extra.push('upc');
      if (/booster (box|display)/i.test(t)) extra.push('bb');
      var h = fold([t, p.game, gameName(p.game), p.type, p.grader, p.grader && (p.grader + ' ' + p.grade), p.vendor, extra.join(' ')].join(' | '));
      p._hay = h + ' | ' + h.replace(/-/g, '');
    }
    return p._hay;
  }
  var reEsc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  function tokens(q) { return fold(q).replace(/[^a-z0-9#/.&!' -]/g, ' ').split(/\s+/).filter(Boolean); }
  function search(q, list) {
    var t = tokens(q);
    if (!t.length) return [];
    var res = [];
    (list || ALL).forEach(function (p) {
      var h = hay(p), ft = fold(p.title), s = 0;
      for (var k = 0; k < t.length; k++) {
        var w = t[k];
        if (h.indexOf(w) < 0 && h.indexOf(w.replace(/-/g, '')) < 0) return;
        if (ft.indexOf(w) === 0) s += 6;
        else if (new RegExp('(^|[^a-z0-9])' + reEsc(w)).test(ft)) s += 4;
        else if (ft.indexOf(w) > -1) s += 2;
        else s += 1;
      }
      if (t.length > 1 && ft.indexOf(t.join(' ')) > -1) s += 5;
      res.push({ p: p, s: s });
    });
    res.sort(function (a, b) { return b.s - a.s || b.p.price - a.p.price; });
    return res.map(function (o) { return o.p; });
  }

  /* ---------- filters + facet counts (OR inside a group, AND across groups) ---------- */
  var GROUP_KEYS = ['game', 'type', 'grader', 'price'];
  function priceRow(k) { return PRICES.filter(function (x) { return x[0] === k; })[0]; }
  function match(p, key, vals) {
    if (!vals || !vals.length) return true;
    if (key === 'price') return vals.some(function (k) { var r = priceRow(k); return r && p.price >= r[2] && p.price < r[3]; });
    return vals.indexOf(p[key]) > -1;
  }
  function filter(state) {
    state = state || {};
    var base = state.q ? search(state.q) : ALL.slice();
    var keep = function (skip) {
      return base.filter(function (p) { return GROUP_KEYS.every(function (k) { return k === skip || match(p, k, state[k]); }); });
    };
    var res = keep(null);
    var facets = {};
    GROUP_KEYS.forEach(function (k) {
      var pool = keep(k), counts = {};
      if (k === 'price') PRICES.forEach(function (r) { counts[r[0]] = pool.filter(function (p) { return p.price >= r[2] && p.price < r[3]; }).length; });
      else pool.forEach(function (p) { var v = p[k]; if (v) counts[v] = (counts[v] || 0) + 1; });
      facets[k] = counts;
    });
    /* grader group only when everything left (before the grader pick) is graded */
    var pre = keep('grader');
    facets.showGrader = pre.length > 0 && pre.every(function (p) { return p.type === 'Graded'; });
    if (state.sort && state.sort !== 'featured') res = sort(res, state.sort);
    return { list: res, facets: facets, base: base.length };
  }
  var SORTS = [['featured', 'Featured'], ['new', 'Newest'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['az', 'A to Z']];
  function sort(list, key) {
    var a = list.slice();
    if (key === 'new') a.sort(function (x, y) { return y.date < x.date ? -1 : y.date > x.date ? 1 : x.i - y.i; });
    else if (key === 'low') a.sort(function (x, y) { return x.price - y.price || x.i - y.i; });
    else if (key === 'high') a.sort(function (x, y) { return y.price - x.price || x.i - y.i; });
    else if (key === 'az') a.sort(function (x, y) { return x.title.localeCompare(y.title); });
    return a;
  }

  /* ---------- related: same game +3, same type +2, shared title words +1 ---------- */
  var STOP = {};
  'the and of a for with to in on pokemon box booster nm lp mp card cards sv swsh me psa cgc tag bgs edition deck pack display set'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function words(t) { return fold(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && !STOP[w] && !/^\d+$/.test(w); }); }
  function lineKey(p) {
    var o = parse(p);
    if (o.kind === 'sealed' && o.code) return 'c:' + o.code;
    return 'w:' + words(p.title.split(' - ')[0]).slice(0, 4).join(' ') + (o.number ? '#' + o.number : '');
  }
  function related(p, n) {
    if (typeof p === 'string') p = BY[p];
    if (!p) return [];
    var mine = {};
    words(p.title).forEach(function (w) { mine[w] = 1; });
    var scored = [];
    ALL.forEach(function (q) {
      if (q.h === p.h) return;
      var s = (q.game === p.game ? 3 : 0) + (q.type === p.type ? 2 : 0);
      words(q.title).forEach(function (w) { if (mine[w]) s += 1; });
      if (s >= 3) scored.push({ q: q, s: s });
    });
    scored.sort(function (a, b) { return b.s - a.s || (b.q.date > a.q.date ? 1 : b.q.date < a.q.date ? -1 : 0); });
    var seen = {}, out = [], base = p.h.replace(/-\d+$/, '');
    seen[lineKey(p)] = 1;
    for (var k = 0; k < scored.length && out.length < (n || 8); k++) {
      var q = scored[k].q, key = lineKey(q);
      var qb = q.h.replace(/-\d+$/, '');
      if (seen[key] || seen['h:' + qb] || qb === base) continue;
      seen[key] = 1; seen['h:' + qb] = 1; out.push(q);
    }
    return out;
  }
  /* n items from different product lines */
  /* product line of a sealed item: its set words with format and game words removed,
     so a booster pack and a booster display of the same set count as one line */
  var FMT = {};
  'booster boosters pack packs box boxes display displays bundle bundles core deck decks starter collection collections premium elite trainer etb tin tins case sleeved blister vol edition 1st english japanese set sets gift sealed tcg card cards game pokemon magic gathering disney lorcana one piece yugioh riftbound union arena gundam star wars final fantasy legends league play draft collector special ultra exclusive center'.split(' ').forEach(function (w) { FMT[w] = 1; });
  function setKey(p) {
    var t = fold(p.title).replace(/yu-gi-oh!?/g, 'yugioh').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w && !FMT[w] && !STOP[w]; });
    return t.length ? 's:' + p.game + ':' + t.slice(0, 2).join(' ') : '';
  }
  function distinct(list, n) {
    var seen = {}, out = [];
    for (var k = 0; k < list.length && out.length < n; k++) {
      var keys = [lineKey(list[k])];
      if (list[k].type === 'Sealed') { var sk = setKey(list[k]); if (sk) keys.push(sk); }
      if (keys.some(function (x) { return seen[x]; })) continue;
      keys.forEach(function (x) { seen[x] = 1; }); out.push(list[k]);
    }
    return out;
  }

  /* ---------- cart (localStorage e4cart = [{h,q}]) ---------- */
  var CK = 'e4cart';
  var cart = {
    get: function () {
      try { return (JSON.parse(localStorage.getItem(CK)) || []).filter(function (l) { return BY[l.h] && l.q > 0; }); } catch (e) { return []; }
    },
    save: function (lines) {
      try { localStorage.setItem(CK, JSON.stringify(lines)); } catch (e) { /* private mode: cart lives for this page only */ }
      document.dispatchEvent(new CustomEvent('e4:cart', { detail: lines }));
    },
    max: function (h) { var p = BY[h]; return p && p.type === 'Graded' ? 1 : 99; },
    add: function (h, q) {
      var lines = cart.get(), l = lines.filter(function (x) { return x.h === h; })[0], max = cart.max(h);
      if (l) {
        if (l.q >= max) return { capped: true, lines: lines };
        l.q = Math.min(max, l.q + (q || 1));
      } else lines.unshift({ h: h, q: Math.min(max, q || 1) });
      cart.save(lines);
      return { lines: lines };
    },
    set: function (h, q) {
      var lines = cart.get().map(function (l) { if (l.h === h) l.q = Math.max(0, Math.min(cart.max(h), q)); return l; }).filter(function (l) { return l.q > 0; });
      cart.save(lines);
      return lines;
    },
    remove: function (h) { cart.save(cart.get().filter(function (l) { return l.h !== h; })); },
    qty: function (h) { var l = cart.get().filter(function (x) { return x.h === h; })[0]; return l ? l.q : 0; },
    count: function () { return cart.get().reduce(function (a, l) { return a + l.q; }, 0); },
    subtotal: function () { return cart.get().reduce(function (a, l) { return a + BY[l.h].price * l.q; }, 0); }
  };
  addEventListener('storage', function (e) { if (e.key === CK) document.dispatchEvent(new CustomEvent('e4:cart', { detail: cart.get() })); });

  /* ---------- hours (shop time zone: America/New_York) ---------- */
  var HOURS = { 0: [630, 1110], 1: [630, 1050], 2: [630, 1050], 3: [630, 1110], 4: [630, 1110], 5: [630, 1110], 6: [630, 1110] };
  var DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function clock(min) {
    var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 && h < 24 ? 'PM' : 'AM', hh = h % 12 || 12;
    return hh + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap;
  }
  function shopNow(now) {
    var s = (now || new Date()).toLocaleString('en-US', { timeZone: 'America/New_York', hour12: false, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    var m = s.match(/(\w+), (\d+)\/(\d+)\/(\d+), (\d+):(\d+)/);
    return { wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(m[1]), y: +m[4], mo: +m[2], d: +m[3], min: (+m[5] % 24) * 60 + (+m[6]) };
  }
  function hours(now) {
    var t = shopNow(now), h = HOURS[t.wd], open = t.min >= h[0] && t.min < h[1];
    var r = { open: open, wd: t.wd, min: t.min, closesAt: clock(h[1]), opensAt: clock(h[0]), today: DAY[t.wd] };
    if (open) { r.text = 'Open now, closes ' + clock(h[1]); r.soon = h[1] - t.min <= 60; }
    else if (t.min < h[0]) r.text = 'Closed, opens ' + clock(h[0]);
    else r.text = 'Closed, opens tomorrow ' + clock(HOURS[(t.wd + 1) % 7][0]);
    r.table = [['Monday to Tuesday', '10:30 AM to 5:30 PM', t.wd === 1 || t.wd === 2], ['Wednesday to Sunday', '10:30 AM to 6:30 PM', t.wd === 0 || t.wd > 2]];
    return r;
  }
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function todayISO(now) { var t = shopNow(now); return t.y + '-' + pad(t.mo) + '-' + pad(t.d); }
  function nowISO(now) { var t = shopNow(now); return todayISO(now) + 'T' + pad(Math.floor(t.min / 60)) + ':' + pad(t.min % 60); }
  function addDays(iso, n) {
    var d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* ---------- events ---------- */
  var TAGS = {
    PKM: ['Pokémon', 'Pokémon'], OP: ['One Piece', 'One Piece'], LOR: ['Lorcana', 'Lorcana'], MTG: ['Magic', 'Magic'],
    RB: ['Riftbound', 'Riftbound'], UA: ['Union Arena', 'Union Arena'], YGH: ['Yu-Gi-Oh!', 'Yu-Gi-Oh!'], YGO: ['Yu-Gi-Oh!', 'Yu-Gi-Oh!'],
    GDM: ['Gundam', 'Gundam'], GDMA: ['Gundam', 'Gundam'], DGM: ['Digimon', ''], DB: ['Dragon Ball', ''], MAL: ['Malediction', 'Malediction'],
    NS: ['Neuroscape', ''], EC: ['Elemental Creatures', ''], OVP: ['OverPower', ''], CYP: ['Cyberpunk', ''], WS: ['Weiss Schwarz', 'Weiss Schwarz'],
    WH: ['Warhammer', 'Warhammer 40k'], PW: ['Palworld', ''], GA: ['Grand Archive', 'Grand Archive'], FB: ['Flesh and Blood', ''], FNB: ['Flesh and Blood', ''],
    MZ: ['MetaZoo', ''], BT: ['BattleTech', 'BattleTech'], E4: ['Shop night', '']
  };
  var tagName = function (t) { return (TAGS[t] || [t])[0]; };
  var tagGame = function (t) { return (TAGS[t] || ['', ''])[1]; };
  var EV = (window.E4EV || []).map(function (e) {
    var sm = +e[0].slice(11, 13) * 60 + +e[0].slice(14, 16), em = +e[1].slice(0, 2) * 60 + +e[1].slice(3, 5);
    return { start: e[0], end: e[1], tag: e[2], game: tagName(e[2]), catGame: tagGame(e[2]), title: e[3], note: e[4] || '', day: e[0].slice(0, 10), min: sm, endMin: em, time: clock(sm), endTime: clock(em) };
  });
  function events(from, to, tag) {
    return EV.filter(function (e) { return (!from || e.day >= from) && (!to || e.day <= to) && (!tag || e.tag === tag || e.game === tag); });
  }
  /* ticket products are named like "... (Fri 12/11 9:30 PM)" */
  var TICKETS = ALL.filter(function (p) { return p.type === 'Event tickets'; }).map(function (p) {
    var m = p.title.match(/\((?:\w{3}\s)?(\d{1,2})\/(\d{1,2})\s+(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\)/i);
    if (!m) return null;
    return { p: p, md: +m[1] + '/' + +m[2], min: ((+m[3] % 12) + (/pm/i.test(m[5]) ? 12 : 0)) * 60 + (+m[4] || 0) };
  }).filter(Boolean);
  function ticketFor(e) {
    var md = +e.start.slice(5, 7) + '/' + +e.start.slice(8, 10);
    var t = TICKETS.filter(function (x) { return x.md === md && Math.abs(x.min - e.min) <= 30; })[0];
    return t ? t.p : null;
  }
  function ics(e) {
    var st = e.start.replace(/[-:]/g, '') + '00';
    var endDay = e.endMin <= e.min ? addDays(e.day, 1) : e.day;
    var en = (endDay + 'T' + e.end).replace(/[-:]/g, '') + '00';
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elite 4 mockup//EN', 'BEGIN:VEVENT',
      'UID:' + st + '-' + e.tag + '@e4-mockup', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART;TZID=America/New_York:' + st, 'DTEND;TZID=America/New_York:' + en,
      'SUMMARY:' + (e.game + ': ' + e.title).replace(/[,;]/g, '\\$&'),
      'LOCATION:Elite 4 Trading Cards\\, 5321 William Flinn Hwy Suite 2\\, Gibsonia PA 15044',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
    a.download = (e.game + '-' + e.day).replace(/[^\w-]+/g, '-') + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ---------- URL state ---------- */
  var url = {
    read: function () {
      var u = new URLSearchParams(location.search), s = {};
      GROUP_KEYS.forEach(function (k) { var v = u.getAll(k).join(',').split(',').filter(Boolean); if (v.length) s[k] = v; });
      if (u.get('q')) s.q = u.get('q');
      s.sort = u.get('sort') || 'featured';
      s.page = Math.max(1, +u.get('page') || 1);
      return s;
    },
    href: function (s, base) {
      var u = new URLSearchParams();
      if (s.q) u.set('q', s.q);
      GROUP_KEYS.forEach(function (k) { if (s[k] && s[k].length) u.set(k, s[k].join(',')); });
      if (s.sort && s.sort !== 'featured') u.set('sort', s.sort);
      if (s.page > 1) u.set('page', s.page);
      var q = u.toString();
      return (base || location.pathname) + (q ? '?' + q : '');
    },
    write: function (s, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', url.href(s)); }
  };

  function countBy(key) { var c = {}; ALL.forEach(function (p) { if (p[key]) c[p[key]] = (c[p[key]] || 0) + 1; }); return c; }

  window.E4 = {
    all: ALL, by: BY, get: function (h) { return BY[h]; }, img: img, size: size, esc: esc, money: money, fold: fold,
    gameName: gameName, GROUPS: GROUPS, TYPES: TYPES, GRADERS: GRADERS, PRICES: PRICES, SORTS: SORTS,
    parse: parse, short: short, plainBody: plainBody, search: search, filter: filter, sort: sort,
    related: related, distinct: distinct, lineKey: lineKey, cart: cart, hours: hours, clock: clock,
    todayISO: todayISO, nowISO: nowISO, addDays: addDays, events: events, tagName: tagName, tagGame: tagGame,
    TAGS: TAGS, ticketFor: ticketFor, ics: ics, url: url, countBy: countBy,
    asset: ASSET, three: three
  };
})();
