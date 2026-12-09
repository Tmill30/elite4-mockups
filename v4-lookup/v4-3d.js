/* V4 depth round: the light table on the home page and the 3D inspector on product pages.
   Built on the shared kit (../assets/e/models.js, window.E4M) and the hooks v4.js leaves in window.V4.
   One WebGL stage per page. The page is finished before this runs: the home page shows a
   pre-rendered still with links, the product page shows its photo. */
(function () {
  'use strict';
  var E = window.E4, M = window.E4M, V = window.V4;

  /* a V4-only model the shared kit does not have: Celebrations Pokemon Center ETB, faces flattened
     from the store's own photo into v4-lookup/models/. Added to the kit's list here, the kit is not edited. */
  var LOCAL = { clb_etb: { kind: 'box', game: 'Pok\u00e9mon', handle: 'celebrations-pokemon-center-elite-trainer-box-exclusive-celebrations-clb', title: 'Celebrations Pok\u00e9mon Center ETB', w: 585, h: 671, d: 362, front: '../../v4-lookup/models/clb_etb.front.webp', side: '../../v4-lookup/models/clb_etb.side.webp', top: '../../v4-lookup/models/clb_etb.top.webp', back: '../../v4-lookup/models/clb_etb.back.webp', sideAt: 'left' } };
  var kitList = M.list, listV4 = null;
  M.list = function () {
    if (!listV4) listV4 = kitList().then(function (list) {
      Object.keys(LOCAL).forEach(function (k) { var m = LOCAL[k]; m.key = k; m.p = E.get(m.handle) || null; if (m.p) list.push(m); });
      return list;
    });
    return listV4;
  };
  if (!E || !M || !V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = E.esc, money = E.money, RM = M.reduce, PAGE = document.body.getAttribute('data-page');
  var FINE = matchMedia('(pointer: fine)').matches;

  /* box lids: the kit's top texture is a stretched edge that reads as streaks from above,
     so boxes here get a plain lid in the colour of the front's top band */
  var LID = {};
  function lidColor(m) {
    if (!LID[m.key]) LID[m.key] = loadImg(E.asset + 'models/' + m.front).then(function (im) {
      var c = document.createElement('canvas'); c.width = 32; c.height = 32; var x = c.getContext('2d');
      x.drawImage(im, 0, 0, im.naturalWidth, Math.max(1, im.naturalHeight * 0.035), 0, 0, 32, 32);
      var px = x.getImageData(0, 0, 32, 32).data, r = 0, g = 0, b = 0, n = px.length / 4;
      for (var i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
      return [r / n, g / n, b / n].map(function (v) { return Math.round(v * (r + g + b < n * 300 ? 0.55 : 0.82)); });
    }).catch(function () { return [40, 46, 80]; });
    return LID[m.key];
  }
  function fixTop(T, g, m, st) {
    if (!m || m.kind !== 'box') return;
    var mesh = g.children[0]; if (!mesh || !Array.isArray(mesh.material)) return;
    lidColor(m).then(function (c) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d');
      var rgb = 'rgb(' + c.join(',') + ')', hi = 'rgb(' + c.map(function (v) { return Math.min(255, v + 28); }).join(',') + ')';
      var gr = x.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, hi); gr.addColorStop(1, rgb);
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 4; x.strokeRect(2, 2, 124, 124);
      var tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
      mesh.material[2] = new T.MeshStandardMaterial({ map: tx, roughness: 0.55 });
      if (st && st.wake) st.wake(200);
    });
  }
  /* ---------- card faces: the shop's front and back photos, cropped to the card ---------- */
  var binderP = null;
  function binder() { if (!binderP) binderP = fetch('cards/binder.json?v=1209j').then(function (r) { return r.json(); }).catch(function () { return []; }); return binderP; }
  function cropFor(h) {
    return binder().then(function (b) {
      for (var i = 0; i < b.length; i++) for (var j = 0; j < b[i].cards.length; j++) if (b[i].cards[j].h === h) return { front: 'cards/' + b[i].cards[j].img + '__0.webp', back: 'cards/' + b[i].cards[j].img + '__1.webp' };
      return null;
    });
  }
  function loadImg(src) {
    return new Promise(function (ok, no) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = no; im.src = src; });
  }
  /* Find the card in a photo of it on a stand: per-row backdrop colour, a cleaned mask, the
     biggest card-shaped blob, then the exact edges at full size. Null when unsure. */
  function findCard(im) {
    var W = im.naturalWidth, H = im.naturalHeight, k = 8, w = Math.floor(W / k), h = Math.floor(H / k);
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, e = Math.max(4, Math.floor(w / 10)), bg = new Float32Array(h * 3);
    var med = function (a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
    for (var y = 0; y < h; y++) {
      var r = [], g = [], b = [];
      for (var xx = 0; xx < w; xx++) { if (xx >= e && xx < w - e) continue; var o = (y * w + xx) * 4; r.push(d[o]); g.push(d[o + 1]); b.push(d[o + 2]); }
      bg[y * 3] = med(r); bg[y * 3 + 1] = med(g); bg[y * 3 + 2] = med(b);
    }
    var m = new Uint8Array(w * h);
    for (y = 0; y < h; y++) for (xx = 0; xx < w; xx++) { var q = (y * w + xx) * 4; m[y * w + xx] = Math.abs(d[q] - bg[y * 3]) + Math.abs(d[q + 1] - bg[y * 3 + 1]) + Math.abs(d[q + 2] - bg[y * 3 + 2]) > 60 ? 1 : 0; }
    var step = function (a, grow) {
      var o2 = new Uint8Array(w * h);
      for (var yy = 0; yy < h; yy++) for (var x2 = 0; x2 < w; x2++) {
        var i = yy * w + x2, v = a[i], n1 = yy > 0 ? a[i - w] : 0, n2 = yy < h - 1 ? a[i + w] : 0, n3 = x2 > 0 ? a[i - 1] : 0, n4 = x2 < w - 1 ? a[i + 1] : 0;
        o2[i] = grow ? (v | n1 | n2 | n3 | n4) : (v & n1 & n2 & n3 & n4);
      }
      return o2;
    };
    m = step(step(m, 1), 1); for (var it = 0; it < 4; it++) m = step(m, 0); m = step(step(m, 1), 1);
    var lab = new Int32Array(w * h), best = null, stack = [], nlab = 0;
    for (var s0 = 0; s0 < w * h; s0++) {
      if (!m[s0] || lab[s0]) continue;
      nlab++; lab[s0] = nlab; stack.push(s0);
      var area = 0, x1 = w, x2b = 0, y1 = h, y2 = 0;
      while (stack.length) {
        var p = stack.pop(), py = (p / w) | 0, px = p - py * w; area++;
        if (px < x1) x1 = px; if (px > x2b) x2b = px; if (py < y1) y1 = py; if (py > y2) y2 = py;
        if (py > 0 && m[p - w] && !lab[p - w]) { lab[p - w] = nlab; stack.push(p - w); }
        if (py < h - 1 && m[p + w] && !lab[p + w]) { lab[p + w] = nlab; stack.push(p + w); }
        if (px > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = nlab; stack.push(p - 1); }
        if (px < w - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = nlab; stack.push(p + 1); }
      }
      var bw = x2b - x1 + 1, bh = y2 - y1 + 1, asp = bw / bh;
      if (area > 0.01 * w * h && asp > 0.6 && asp < 0.82 && area / (bw * bh) > 0.5 && (!best || area > best.a)) best = { a: area, x: x1, y: y1, w: bw, h: bh };
    }
    if (!best) return null;
    var X1 = Math.max(0, (best.x - 3) * k), Y1 = Math.max(0, (best.y - 3) * k), X2 = Math.min(W, (best.x + best.w + 3) * k), Y2 = Math.min(H, (best.y + best.h + 3) * k);
    var rw = X2 - X1, rh = Y2 - Y1, c2 = document.createElement('canvas'); c2.width = rw; c2.height = rh;
    var x3 = c2.getContext('2d', { willReadFrequently: true }); x3.drawImage(im, X1, Y1, rw, rh, 0, 0, rw, rh);
    var dd = x3.getImageData(0, 0, rw, rh).data, col = new Float32Array(rw), row = new Float32Array(rh);
    for (y = 0; y < rh; y++) {
      var by = Math.min(h - 1, ((Y1 + y) / k) | 0);
      for (xx = 0; xx < rw; xx++) {
        var o3 = (y * rw + xx) * 4;
        if (Math.abs(dd[o3] - bg[by * 3]) + Math.abs(dd[o3 + 1] - bg[by * 3 + 1]) + Math.abs(dd[o3 + 2] - bg[by * 3 + 2]) > 60) { col[xx]++; row[y]++; }
      }
    }
    var L = -1, R = -1, T = -1, B = -1;
    for (xx = 0; xx < rw; xx++) if (col[xx] / rh > 0.5) { if (L < 0) L = xx; R = xx + 1; }
    for (y = 0; y < rh; y++) if (row[y] / rw > 0.5) { if (T < 0) T = y; B = y + 1; }
    if (L < 0 || T < 0 || R - L < 10 || B - T < 10) return null;
    var cw = R - L, ch = B - T;
    if (cw / ch < 0.705) ch = Math.round(cw / 0.716);
    if (cw / ch < 0.69 || cw / ch > 0.75 || ch < 600) return null;
    return { x: X1 + L, y: Y1 + T, w: cw, h: ch };
  }
  function cropURL(src) {
    return loadImg(src).then(function (im) {
      var r = findCard(im); if (!r) return null;
      var ins = Math.round(r.h * 0.004), c = document.createElement('canvas'); c.width = 600; c.height = 838;
      c.getContext('2d').drawImage(im, r.x + ins, r.y + ins, r.w - 2 * ins, r.h - 2 * ins, 0, 0, 600, 838);
      return new Promise(function (ok) { c.toBlob(function (b) { ok(b ? URL.createObjectURL(b) : null); }, 'image/webp', 0.9); });
    }).catch(function () { return null; });
  }
  /* front and back crops for a single: the binder's ready-made ones, else cut from the photos */
  var faceCache = {};
  function faces(p) {
    if (faceCache[p.h]) return faceCache[p.h];
    return (faceCache[p.h] = cropFor(p.h).then(function (c) {
      if (c) return c;
      if (p.type !== 'Singles' || !p.imgs[0]) return null;
      return Promise.all([cropURL(E.img(p.imgs[0], 2400)), p.imgs[1] ? cropURL(E.img(p.imgs[1], 2400)) : null]).then(function (a) { return a[0] ? { front: a[0], back: a[1] } : null; });
    }));
  }
  var shiny = function (p) { var r = (E.parse(p).rarity || '') + ' ' + p.title; return /holo|rare|illustration|full art| ex\b| gx\b| v\b|vmax|vstar|promo/i.test(r); };
  var cardName = function (p) { return p.title.split(' - ')[0].trim(); };
  var setLine = function (p) { var x = E.parse(p), m = p.title.match(/\(([A-Z0-9]{2,5})\)/); return [(m ? m[1] : x.set || ''), x.number || ''].filter(Boolean).join(' '); };

  /* ---------- small tween helper ---------- */
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function Tweens() {
    var list = [];
    return {
      add: function (ms, fn, done, key) { if (key) list = list.filter(function (w) { return w.key !== key; }); if (RM || ms <= 0) { fn(1); if (done) done(); return; } list.push({ t: 0, ms: ms, fn: fn, done: done, key: key }); },
      step: function (dt) {
        for (var i = list.length - 1; i >= 0; i--) {
          var w = list[i]; w.t = Math.min(1, w.t + dt * 1000 / w.ms); w.fn(ease(w.t));
          if (w.t >= 1) { list.splice(i, 1); if (w.done) w.done(); }
        }
        return list.length > 0;
      },
      busy: function () { return list.length > 0; }
    };
  }

  /* =========================================================
     HOME: the light table with an open binder
     ========================================================= */
  var CW = 0.63, CH = 0.88, MX = 0.1, MY = 0.1, GAP = 0.06, PW = 2 * MX + 2 * CW + GAP, PH = 2 * MY + 2 * CH + GAP, NSEG = 28;
  function pocketImg(i) { var c = i % 2, r = (i / 2) | 0; return { x: MX + c * (CW + GAP), y: MY + r * (CH + GAP) }; }

  function initTable() {
    var host = $('#lt'); if (!host) return;
    var stillMode = /[?&]still=1/.test(location.search);
    var started = false;
    function go() { if (started) return; started = true; boot(host, stillMode); }
    if (stillMode) { go(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: M.coarse ? '0px' : '240px' });
    io.observe(host);
    host.addEventListener('pointerdown', go, { once: true });
  }

  function boot(host, stillMode) {
    Promise.all([M.ready(), binder()]).then(function (a) {
      var T = a[0].T, list = a[0].list, pages = a[1];
      if (!T || !pages.length) { host.classList.add('nogl'); return; }
      buildTable(T, list, pages, host, stillMode);
    });
  }

  function buildTable(T, list, pages, host, stillMode) {
    var stage = M.stage(T, $('.lt-gl', host), { fov: 28, exposure: 1.05 });
    var scene = stage.scene, cam = stage.camera, tw = Tweens();
    var tall = function () { var s = stage.size(); return s.w / s.h < 1.15; };
    var nLeaves = Math.ceil(pages.length / 2), spread = 1, maxSpread = nLeaves;
    var loading = [];

    /* products by handle */
    var cardsByPage = pages.map(function (pg) { return pg.cards.map(function (c) { return { h: c.h, p: E.get(c.h), front: 'cards/' + c.img + '__0.webp', back: 'cards/' + c.img + '__1.webp' }; }).filter(function (c) { return c.p; }); });

    /* ---- page faces drawn on canvases ---- */
    var PX = 1024 / PW, imgs = {};
    function getImg(src) { if (!imgs[src]) imgs[src] = loadImg(src); return imgs[src]; }
    function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
    function faceCanvas() { var c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(PH * PX); return c; }
    function paintPage(c, pi, skip, outerRight) {
      var x = c.getContext('2d'), Wc = c.width, Hc = c.height;
      var cards = cardsByPage[pi] || [];
      return Promise.all(cards.map(function (cd) { return getImg(cd.front).catch(function () { return null; }); })).then(function (ims) {
        var g = x.createLinearGradient(0, 0, Wc, Hc); g.addColorStop(0, '#16214f'); g.addColorStop(1, '#0c1338'); x.fillStyle = g; x.fillRect(0, 0, Wc, Hc);
        var sg = x.createLinearGradient(outerRight ? 0 : Wc, 0, outerRight ? 60 : Wc - 60, 0); sg.addColorStop(0, 'rgba(0,0,0,.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = sg; x.fillRect(0, 0, Wc, Hc);
        for (var i = 0; i < 4; i++) {
          var p = pocketImg(i), X = p.x * PX, Y = p.y * PX, w = CW * PX, h = CH * PX;
          x.fillStyle = 'rgba(255,255,255,.07)'; rr(x, X - 6, Y - 6, w + 12, h + 12, 16); x.fill();
          if (ims[i] && skip !== i) { x.save(); rr(x, X, Y, w, h, 14); x.clip(); x.drawImage(ims[i], X, Y, w, h); x.restore(); }
          else { x.fillStyle = 'rgba(255,255,255,.05)'; rr(x, X, Y, w, h, 14); x.fill(); }
          /* the sleeve: a clear pocket with a lip at the top */
          var sl = x.createLinearGradient(X, Y, X + w, Y + h); sl.addColorStop(0, 'rgba(255,255,255,.16)'); sl.addColorStop(0.35, 'rgba(255,255,255,0)'); sl.addColorStop(0.7, 'rgba(255,255,255,.04)'); sl.addColorStop(1, 'rgba(255,255,255,.12)');
          x.fillStyle = sl; rr(x, X - 6, Y - 6, w + 12, h + 12, 16); x.fill();
          x.strokeStyle = 'rgba(255,255,255,.32)'; x.lineWidth = 2.5; rr(x, X - 6, Y - 6, w + 12, h + 12, 16); x.stroke();
          x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X + 10, Y + 22); x.lineTo(X + w - 10, Y + 22); x.stroke();
        }
        /* a lifted corner on the outer edge, to show it can be pulled */
        var cx = outerRight ? Wc : 0, cy = Hc, s = 70, dir = outerRight ? -1 : 1;
        x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + dir * s, cy); x.lineTo(cx, cy); x.closePath(); x.fill();
      });
    }
    function paintCover(c, front) {
      var x = c.getContext('2d'), Wc = c.width, Hc = c.height;
      var g = x.createLinearGradient(0, 0, Wc, Hc); g.addColorStop(0, '#111a45'); g.addColorStop(1, '#0a1030'); x.fillStyle = g; x.fillRect(0, 0, Wc, Hc);
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      if (front) {
        x.font = '700 58px Inter, system-ui, sans-serif'; x.fillText('Binder index', 90, 200);
        x.font = '500 34px Inter, system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.72)'; x.fillText('Singles in stock, one set per page', 90, 260);
        pages.forEach(function (pg, i) {
          var y = 380 + i * 110; x.fillStyle = 'rgba(107,223,243,.9)'; x.font = '800 46px Inter, system-ui, sans-serif'; x.fillText(pg.code, 90, y);
          x.fillStyle = 'rgba(255,255,255,.86)'; x.font = '500 34px Inter, system-ui, sans-serif'; var nm = pg.set.replace(/\s*\([A-Z0-9]+\)\s*$/, '').replace(/^[A-Z0-9]+:\s*/, ''); x.fillText(nm.length > 26 ? nm.slice(0, 25) + '…' : nm, 250, y);
          x.fillStyle = 'rgba(255,255,255,.5)'; x.fillText('p' + (i + 1), Wc - 150, y);
        });
        x.strokeStyle = 'rgba(148,16,249,.8)'; x.lineWidth = 6; x.beginPath(); x.moveTo(90, 300); x.lineTo(330, 300); x.stroke();
        return getImg('../assets/logo-crop.png').then(function (im) { var w = 220, h = w * im.naturalHeight / im.naturalWidth; x.globalAlpha = 0.9; x.drawImage(im, 90, Hc - h - 90, w, h); x.globalAlpha = 1; }).catch(function () {});
      }
      x.font = '700 56px Inter, system-ui, sans-serif'; x.fillText('Every single', 90, 220); x.fillText('in the shop', 90, 290);
      x.font = '500 34px Inter, system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.72)';
      x.fillText((E.countBy('type').Singles || 0) + ' singles, sorted by set', 90, 360);
      x.strokeStyle = 'rgba(107,223,243,.85)'; x.lineWidth = 6; x.beginPath(); x.moveTo(90, 400); x.lineTo(330, 400); x.stroke();
      return Promise.resolve();
    }
    function canvasTex(c) { var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
    function pageMat(map) {
      return new T.MeshPhysicalMaterial({ map: map, roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14, iridescence: 0.32, iridescenceIOR: 1.3, iridescenceThicknessRange: [220, 520] });
    }

    /* ---- the leaves: bendable planes hinged at the rings ---- */
    var root = new T.Group(); scene.add(root);
    function leafGeo() {
      var n = NSEG, pos = new Float32Array((n + 1) * 2 * 3), nor = new Float32Array((n + 1) * 2 * 3), uvF = new Float32Array((n + 1) * 2 * 2), uvB = new Float32Array((n + 1) * 2 * 2), idx = [];
      for (var i = 0; i <= n; i++) for (var j = 0; j < 2; j++) { var k = i * 2 + j; uvF[k * 2] = i / n; uvF[k * 2 + 1] = 1 - j; uvB[k * 2] = 1 - i / n; uvB[k * 2 + 1] = 1 - j; }
      for (i = 0; i < n; i++) { var a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d); }
      var P = new T.BufferAttribute(pos, 3), N = new T.BufferAttribute(nor, 3);
      var gf = new T.BufferGeometry(); gf.setAttribute('position', P); gf.setAttribute('normal', N); gf.setAttribute('uv', new T.BufferAttribute(uvF, 2)); gf.setIndex(idx);
      var gb = new T.BufferGeometry(); gb.setAttribute('position', P); gb.setAttribute('normal', N); gb.setAttribute('uv', new T.BufferAttribute(uvB, 2)); gb.setIndex(idx);
      return { f: gf, b: gb, P: P };
    }
    var leaves = [];
    for (var li = 0; li < nLeaves; li++) {
      var g = leafGeo(), cf = faceCanvas(), cb = faceCanvas();
      var lf = { i: li, geo: g, cf: cf, cb: cb, tf: canvasTex(cf), tb: canvasTex(cb), th: li < spread ? Math.PI : 0, dir: 1, pf: li * 2, pb: li * 2 + 1 };
      lf.front = new T.Mesh(g.f, pageMat(lf.tf)); lf.back = new T.Mesh(g.b, pageMat(lf.tb)); lf.back.material.side = T.BackSide == null ? 1 : T.BackSide;
      root.add(lf.front); root.add(lf.back); leaves.push(lf);
    }
    function baseY(lf, th) { var r = 0.034 + 0.005 * (nLeaves - lf.i), l = 0.034 + 0.005 * lf.i, k = th / Math.PI; return r + (l - r) * k + Math.sin(th) * 0.02; }
    function bend(lf, th) {
      lf.th = th;
      var a = lf.geo.P.array, n = NSEG, ds = PW / n, x = 0, y = baseY(lf, th), c = 0.95 * Math.sin(th) * lf.dir;
      for (var i = 0; i <= n; i++) {
        if (i > 0) { var u = (i - 0.5) / n, an = th - c * (u - 0.35); x += Math.cos(an) * ds; y += Math.sin(an) * ds; }
        for (var j = 0; j < 2; j++) { var k = (i * 2 + j) * 3; a[k] = x; a[k + 1] = y; a[k + 2] = j ? PH / 2 : -PH / 2; }
      }
      lf.geo.P.needsUpdate = true; lf.geo.f.computeVertexNormals(); lf.geo.f.computeBoundingSphere(); lf.geo.b.boundingSphere = lf.geo.f.boundingSphere;
    }
    leaves.forEach(function (lf) { bend(lf, lf.th); });
    if (/[?&]debug=1/.test(location.search)) window.__lt = { leaves: leaves, sp: function () { return spread; }, pages: pages, cbp: cardsByPage, zc: function () { return zoneCards.map(function (z) { return [z.g.position.toArray().map(function (v) { return +v.toFixed(2); }), z.g.rotation.toArray().slice(0, 3).map(function (v) { return +(+v).toFixed(2); }), z.g.scale.x]; }); }, zr: function () { return zrot; } };

    /* covers, spine and rings */
    var leather = new T.MeshStandardMaterial({ color: 0x0b1235, roughness: 0.62, metalness: 0 });
    var coverL = new T.Mesh(new T.BoxGeometry(PW + 0.12, 0.03, PH + 0.12), leather); coverL.position.set(-PW / 2 - 0.05, 0.005, 0); root.add(coverL);
    var coverR = coverL.clone(); coverR.position.x = PW / 2 + 0.05; root.add(coverR);
    var spineM = new T.Mesh(new T.BoxGeometry(0.2, 0.05, PH + 0.12), leather); root.add(spineM);
    var inL = faceCanvas(), inR = faceCanvas(), tInL = canvasTex(inL), tInR = canvasTex(inR);
    var inGeo = new T.PlaneGeometry(PW, PH); inGeo.rotateX(-Math.PI / 2);
    var inLM = new T.Mesh(inGeo, new T.MeshStandardMaterial({ map: tInL, roughness: 0.55 })); inLM.position.set(-PW / 2, 0.026, 0); root.add(inLM);
    var inRM = new T.Mesh(inGeo, new T.MeshStandardMaterial({ map: tInR, roughness: 0.55 })); inRM.position.set(PW / 2, 0.026, 0); root.add(inRM);
    var metal = new T.MeshStandardMaterial({ color: 0xd9dee8, roughness: 0.22, metalness: 1 });
    [-0.66, 0, 0.66].forEach(function (z) { var r = new T.Mesh(new T.TorusGeometry(0.11, 0.014, 10, 32, Math.PI), metal); r.position.set(0, 0.04, z); root.add(r); });

    /* the light table: a glowing surface with faint guide lines */
    var tc = document.createElement('canvas'); tc.width = 2048; tc.height = 1366;
    (function () {
      var x = tc.getContext('2d'), Wt = tc.width, Ht = tc.height;
      var g2 = x.createRadialGradient(Wt * 0.5, Ht * 0.5, 60, Wt * 0.5, Ht * 0.5, Wt * 0.62); g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.6, '#eef7ff'); g2.addColorStop(1, '#bcd7ee');
      x.fillStyle = g2; x.fillRect(0, 0, Wt, Ht);
      x.strokeStyle = 'rgba(80,170,210,.22)'; x.lineWidth = 2;
      for (var gx = 0; gx <= Wt; gx += 64) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, Ht); x.stroke(); }
      for (var gy = 0; gy <= Ht; gy += 64) { x.beginPath(); x.moveTo(0, gy); x.lineTo(Wt, gy); x.stroke(); }
      x.strokeStyle = 'rgba(80,170,210,.38)'; x.lineWidth = 3;
      for (gx = 0; gx <= Wt; gx += 320) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, Ht); x.stroke(); }
      for (gy = 0; gy <= Ht; gy += 320) { x.beginPath(); x.moveTo(0, gy); x.lineTo(Wt, gy); x.stroke(); }
    })();
    var TW = 12, TD = 8;
    var top = new T.Mesh(new T.PlaneGeometry(TW, TD), new T.MeshBasicMaterial({ map: canvasTex(tc), toneMapped: false }));
    top.rotation.x = -Math.PI / 2; top.position.y = -0.01; scene.add(top);
    var rim = new T.Mesh(new T.BoxGeometry(TW + 0.3, 0.32, TD + 0.3), new T.MeshStandardMaterial({ color: 0x1a2a66, roughness: 0.5 })); rim.position.y = -0.18; scene.add(rim);
    /* soft shadows baked into a texture: under the binder and the boxes */
    var shc = document.createElement('canvas'); shc.width = 256; shc.height = 256;
    (function () { var x = shc.getContext('2d'), g3 = x.createRadialGradient(128, 128, 20, 128, 128, 128); g3.addColorStop(0, 'rgba(5,13,47,.55)'); g3.addColorStop(0.6, 'rgba(5,13,47,.25)'); g3.addColorStop(1, 'rgba(5,13,47,0)'); x.fillStyle = g3; x.fillRect(0, 0, 256, 256); })();
    var shT = canvasTex(shc);
    function shadow(w, d) { var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = -0.004; return m; }
    root.add(shadow(PW * 2 + 0.9, PH + 0.9));

    /* three sealed boxes from three games stand at the far edge (the hero rule: several sealed products) */
    var boxes = new T.Group(); scene.add(boxes);
    var BOX_KEYS = ['clb_etb', 'op_her', 'w40k'];
    BOX_KEYS.map(function (k) { for (var i = 0; i < list.length; i++) if (list[i].key === k && list[i].p) return list[i]; return null; }).filter(Boolean).forEach(function (m) {
      var g4 = M.product(T, m, 1.15, stage); g4.userData.p = m.p; fixTop(T, g4, m, stage);
      g4.traverse(function (o) { if (o.isMesh) o.userData.box = g4; });
      g4.add(shadow(g4.userData.w * 1.8, g4.userData.d * 2.4 + 0.3));
      boxes.add(g4);
    });

    /* the compare strip: a dashed zone on the table */
    var zc = document.createElement('canvas'), zoneT = null; zc.width = 1024; zc.height = 512;
    function paintZone(on) {
      var x = zc.getContext('2d'); x.clearRect(0, 0, 1024, 512);
      x.fillStyle = on ? 'rgba(148,16,249,.12)' : 'rgba(5,13,47,.05)'; rr(x, 10, 10, 1004, 492, 40); x.fill();
      x.setLineDash([34, 22]); x.lineWidth = 9; x.strokeStyle = on ? 'rgba(148,16,249,.85)' : 'rgba(5,13,47,.38)'; rr(x, 10, 10, 1004, 492, 40); x.stroke();
      if (zoneT) { zoneT.needsUpdate = true; stage.wake(100); }
    }
    paintZone(false); zoneT = canvasTex(zc);
    var zone = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: zoneT, transparent: true, depthWrite: false, toneMapped: false }));
    zone.rotation.x = -Math.PI / 2; zone.position.y = 0.002; scene.add(zone);
    var Z = { x: 0, z: 0, w: 2.5, d: 1.25 };

    /* lights: soft room light, a key light, and a light that follows the pointer */
    scene.add(new T.HemisphereLight(0xffffff, 0x2a3570, 1.5));
    var key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 6, 5); scene.add(key);
    var spot = new T.PointLight(0xe6f9ff, 2.4, 4.5, 1.6); spot.position.set(0.8, 0.9, 0.5); scene.add(spot);

    /* ---- layout: wide puts the compare strip to the right, tall puts it in front ---- */
    var layoutTall = null;
    function layout() {
      var t = tall();
      if (t === layoutTall) return; layoutTall = t;
      if (!t) { root.position.set(-0.95, 0, 0.1); Z = { x: 1.95, z: 0.3, w: 2.3, d: 1.75 }; boxes.position.set(0.55, 0, -1.75); }
      else { root.position.set(0, 0, -0.5); Z = { x: 0, z: 1.55, w: 2.7, d: 1.3 }; boxes.position.set(0, 0, -2.3); }
      zone.position.set(Z.x, 0.002, Z.z); zone.scale.set(Z.w, Z.d, 1);
      boxes.children.forEach(function (b, i) { var n = boxes.children.length; b.position.set((i - (n - 1) / 2) * (t ? 1.2 : 1.35), 0, i === 1 ? -0.15 : 0); b.rotation.y = (i - (n - 1) / 2) * -0.22; });
      spot.position.set(root.position.x + 0.8, 0.9, root.position.z + 0.5);
      frame(); placeZoneCards(true);
    }
    /* frame everything: binder, strip, its rows and the boxes, centred, as close as fits */
    function frame() {
      var t = tall(), dir = (t ? new T.Vector3(0, 1.95, 1) : new T.Vector3(0.04, 1.5, 1)).normalize();
      var pts = [], bx = root.position.x, bz = root.position.z, rowsD = t ? 0.3 : 0.15;
      [[-PW - 0.1, -PH / 2 - 0.1], [PW + 0.1, -PH / 2 - 0.1], [-PW - 0.1, PH / 2 + 0.1], [PW + 0.1, PH / 2 + 0.1]].forEach(function (q) { pts.push(new T.Vector3(bx + q[0], 0.05, bz + q[1])); });
      pts.push(new T.Vector3(bx, 0.05, bz - PH / 2 - 0.32));
      pts.push(new T.Vector3(Z.x - Z.w / 2, 0, Z.z + Z.d / 2 + rowsD), new T.Vector3(Z.x + Z.w / 2, 0, Z.z + Z.d / 2 + rowsD), new T.Vector3(Z.x + Z.w / 2, CH + 0.05, Z.z), new T.Vector3(Z.x - Z.w / 2, CH + 0.05, Z.z));
      boxes.updateMatrixWorld(true);
      boxes.children.forEach(function (b) { var p = new T.Vector3(); b.getWorldPosition(p); pts.push(p.clone().add(new T.Vector3(0, b.userData.h * (t ? 1.1 : 0.95), 0))); });
      var lo3 = new T.Vector3(Infinity, 0.2, Infinity), hi3 = new T.Vector3(-Infinity, 0.2, -Infinity);
      pts.forEach(function (p) { lo3.x = Math.min(lo3.x, p.x); lo3.z = Math.min(lo3.z, p.z); hi3.x = Math.max(hi3.x, p.x); hi3.z = Math.max(hi3.z, p.z); });
      var look = new T.Vector3((lo3.x + hi3.x) / 2, 0.2, (lo3.z + hi3.z) / 2), mx = t ? 0.95 : 0.96, my = 0.94, d = 10;
      function place(dd) { cam.position.copy(look).addScaledVector(dir, dd); cam.lookAt(look); cam.updateMatrixWorld(); }
      function fitD() {
        var lo = 2, hi = 40;
        for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; place(m); var ok = pts.every(function (p) { var q = p.clone().project(cam); return Math.abs(q.x) < mx && Math.abs(q.y) < my; }); if (ok) hi = m; else lo = m; }
        d = hi; place(d);
      }
      cam.updateProjectionMatrix(); fitD();
      for (var it = 0; it < 3; it++) {
        var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        pts.forEach(function (p) { var q = p.clone().project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
        var hH = d * Math.tan(cam.fov * Math.PI / 360), hW = hH * cam.aspect;
        var right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
        look.addScaledVector(right, (x0 + x1) / 2 * hW).addScaledVector(up, (y0 + y1) / 2 * hH);
        fitD();
      }
      stage.wake(200); placeKeys();
    }
    stage.onResize = function () { layoutTall = null; layout(); };

    /* ---- page faces: paint all, then show ---- */
    function repaint(lf, side, skip) {
      var c = side === 'f' ? lf.cf : lf.cb, pi = side === 'f' ? lf.pf : lf.pb;
      return paintPage(c, pi, skip, side === 'f').then(function () { (side === 'f' ? lf.tf : lf.tb).needsUpdate = true; stage.wake(120); });
    }
    var painted = Promise.all([paintCover(inL, true), paintCover(inR, false)].concat(leaves.map(function (lf) { return Promise.all([repaint(lf, 'f'), repaint(lf, 'b')]); }))).then(function () { tInL.needsUpdate = true; tInR.needsUpdate = true; stage.wake(200); });

    /* which faces are up for the current spread */
    function upFaces() {
      var r = spread < nLeaves ? { mesh: leaves[spread].front, page: leaves[spread].pf } : { mesh: inRM, cover: 'R' };
      var l = spread > 0 ? { mesh: leaves[spread - 1].back, page: leaves[spread - 1].pb } : { mesh: inLM, cover: 'L' };
      return { l: l, r: r };
    }
    /* world position of a pocket on the left or right page */
    function pocketWorld(which, i) {
      var p = pocketImg(i), x = which === 'r' ? p.x + CW / 2 : p.x + CW / 2 - PW, z = -PH / 2 + p.y + CH / 2;
      var lf = which === 'r' ? leaves[spread] : leaves[spread - 1], y = lf ? baseY(lf, which === 'r' ? 0 : Math.PI) + 0.006 : 0.04;
      return root.localToWorld(new T.Vector3(x, y, z));
    }

    /* ---- DOM: page labels, keyboard hotspots, compare rows ---- */
    var keys = $('.lt-keys', host), labs = $('.lt-labs', host), stat = $('#ltStat'), prev = $('#ltPrev'), next = $('#ltNext');
    function cardAt(which, i) { var f = upFaces()[which]; if (f.cover) return null; return (cardsByPage[f.page] || [])[i] || null; }
    function rectOf(cen, w, h, flat) {
      var pts = flat ? [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(function (q) { return new T.Vector3(cen.x + q[0], cen.y, cen.z + q[1]); })
        : [[-w / 2, 0], [w / 2, 0], [-w / 2, h], [w / 2, h]].map(function (q) { return new T.Vector3(cen.x + q[0], cen.y + q[1], cen.z); });
      var xs = [], ys = []; pts.forEach(function (p) { var q = stage.project(p); xs.push(q.x); ys.push(q.y); });
      return { x: Math.min.apply(0, xs), y: Math.min.apply(0, ys), w: Math.max.apply(0, xs) - Math.min.apply(0, xs), h: Math.max.apply(0, ys) - Math.min.apply(0, ys) };
    }
    function placeKeys() {
      if (!keys || turning) return;
      var html = '', f = upFaces();
      ['l', 'r'].forEach(function (w) {
        for (var i = 0; i < 4; i++) {
          var cd = cardAt(w, i); if (!cd) continue;
          var r = rectOf(pocketWorld(w, i), CW, CH, true);
          html += '<button type="button" class="lt-k" data-w="' + w + '" data-i="' + i + '" style="left:' + r.x.toFixed(1) + 'px;top:' + r.y.toFixed(1) + 'px;width:' + r.w.toFixed(1) + 'px;height:' + r.h.toFixed(1) + 'px" aria-label="' + esc(cardName(cd.p)) + ', ' + esc(setLine(cd.p)) + ', ' + money(cd.p.price) + '. Slide it out"></button>';
        }
      });
      var ae = document.activeElement, kept = ae && ae.classList && ae.classList.contains('lt-k') ? [ae.getAttribute('data-w'), ae.getAttribute('data-i')] : null;
      keys.innerHTML = html;
      if (kept) { var b = $('.lt-k[data-w="' + kept[0] + '"][data-i="' + kept[1] + '"]', keys) || $('.lt-k', keys); if (b) b.focus({ preventScroll: true }); }
      var lh = '';
      ['l', 'r'].forEach(function (w) {
        var fc = f[w], q = stage.project(root.localToWorld(new T.Vector3(w === 'r' ? PW / 2 : -PW / 2, 0.05, -PH / 2))), qa = stage.project(root.localToWorld(new T.Vector3(w === 'r' ? 0.05 : -PW + 0.05, 0.05, -PH / 2))), qb = stage.project(root.localToWorld(new T.Vector3(w === 'r' ? PW - 0.05 : -0.05, 0.05, -PH / 2)));
        var txt = fc.cover ? (fc.cover === 'L' ? 'Index' : 'All singles') : (qb.x - qa.x < 150 ? pages[fc.page].code : pages[fc.page].code + ', ' + pages[fc.page].set);
        if (!fc.cover && pages[fc.page].code === 'Packs') return;
        lh += '<span class="lt-lab" style="left:' + q.x.toFixed(1) + 'px;top:' + q.y.toFixed(1) + 'px;max-width:' + (qb.x - qa.x).toFixed(0) + 'px" title="' + esc(txt) + '">' + esc(txt) + '</span>';
      });
      labs.innerHTML = lh;
      stat.textContent = f.l.cover ? 'Index and page 1 of ' + pages.length : f.r.cover ? 'Page ' + pages.length + ' of ' + pages.length : 'Pages ' + (f.l.page + 1) + ' and ' + (f.r.page + 1) + ' of ' + pages.length;
      prev.disabled = spread <= 0; next.disabled = spread >= maxSpread;
      var all = $('.lt-all', host); if (all) all.hidden = !f.r.cover;
    }

    /* ---- turning pages ---- */
    var turning = null;
    function turnTo(s) {
      s = Math.max(0, Math.min(maxSpread, s)); if (s === spread || turning) return;
      var fwd = s > spread, lf = leaves[fwd ? spread : spread - 1], a0 = lf.th, a1 = fwd ? Math.PI : 0;
      lf.dir = fwd ? 1 : -1; turning = lf; keys.innerHTML = ''; labs.innerHTML = '';
      tw.add(Math.abs(a1 - a0) / Math.PI * 760, function (t) { bend(lf, a0 + (a1 - a0) * t); }, function () { turning = null; spread += fwd ? 1 : -1; placeKeys(); if (spread !== s) turnTo(s); });
      stage.wake(900);
    }
    prev.onclick = function () { closeInspect(true); turnTo(spread - 1); };
    next.onclick = function () { closeInspect(true); turnTo(spread + 1); };

    /* ---- cards out of their sleeves ---- */
    var cardMeshes = {};
    function cardMesh(cd) {
      if (cardMeshes[cd.h]) return cardMeshes[cd.h];
      var g5 = M.card(T, cd.front, cd.back, CH, { foil: shiny(cd.p) }, stage); g5.userData.cd = cd;
      g5.traverse(function (o) { if (o.isMesh) o.userData.cardOf = g5; });
      return (cardMeshes[cd.h] = g5);
    }
    var FLAT = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));

    /* inspector: the card slides up out of its pocket and lifts toward you */
    var insp = null, ip = $('.lt-insp', host);
    function inspPose() {
      var t = tall(), s = stage.size(), fov = cam.fov * Math.PI / 180, d = CH / ((t ? 0.52 : 0.66) * 2 * Math.tan(fov / 2));
      var dirv = new T.Vector3(); cam.getWorldDirection(dirv);
      var right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      var visH = 2 * d * Math.tan(fov / 2), visW = visH * s.w / s.h;
      var pos = cam.position.clone().addScaledVector(dirv, d).addScaledVector(right, t ? 0 : -visW * 0.2).addScaledVector(up, t ? visH * 0.1 : 0);
      return { pos: pos, q: cam.quaternion.clone() };
    }
    function inspect(which, i, fromZone) {
      if (insp || turning) return;
      var cd = fromZone || cardAt(which, i); if (!cd) return;
      var g6 = cardMesh(cd), lf = !fromZone ? (which === 'r' ? leaves[spread] : leaves[spread - 1]) : null;
      var start = fromZone ? g6.position.clone() : pocketWorld(which, i), startQ = fromZone ? g6.quaternion.clone() : FLAT.clone();
      if (!fromZone) { scene.add(g6); g6.position.copy(start); g6.quaternion.copy(startQ); if (lf) repaint(lf, which === 'r' ? 'f' : 'b', i); }
      insp = { cd: cd, g: g6, which: which, i: i, lf: lf, fromZone: !!fromZone, yaw: 0, start: start, startQ: startQ };
      var out = start.clone().add(new T.Vector3(0, 0.06, -CH * 0.72)), pose = inspPose();
      if (fromZone) tw.add(520, function (t) { g6.position.lerpVectors(start, pose.pos, t); g6.quaternion.slerpQuaternions(startQ, pose.q, t); });
      else tw.add(260, function (t) { g6.position.lerpVectors(start, out, t); }, function () { tw.add(520, function (t) { g6.position.lerpVectors(out, pose.pos, t); g6.quaternion.slerpQuaternions(FLAT, pose.q, t); }); });
      stage.wake(1000);
      showPanel(cd);
    }
    function showPanel(cd) {
      var p = cd.p, onT = V.cmp.has(p.h), x = E.parse(p);
      ip.innerHTML = '<p class="lt-set">' + esc(setLine(p)) + (x.condition ? ', ' + esc(x.condition) : '') + '</p><h3 id="ltIt" tabindex="-1">' + esc(cardName(p)) + '</h3>' +
        '<p class="lt-pr">' + money(p.price) + '</p><p class="lt-hint">' + (FINE ? 'Drag the card, or press the arrow keys, to turn it over.' : 'Drag the card to turn it over.') + '</p>' +
        '<div class="lt-acts"><button class="btn" type="button" id="ltAdd">Add to cart</button><button class="btn line" type="button" id="ltCmp"' + (onT ? ' disabled' : '') + '>' + (onT ? 'On the table' : 'Lay on the table') + '</button></div>' +
        '<p class="lt-more"><a class="link" href="' + V.L.product(p.h) + '">Card details</a><button type="button" class="link" id="ltBack">Back in the binder</button></p>';
      ip.hidden = false; host.classList.add('inspecting');
      $('#ltAdd').onclick = function () { V.addToCart(p.h, 1, this, { el: $('.lt-gl', host), src: cd.front }); };
      $('#ltCmp').onclick = function () { var c = insp && insp.cd; closeInspect(false, function () { if (c && toZone(c)) { /* the strip picks it up through v4:cmp */ } }); };
      $('#ltBack').onclick = function () { closeInspect(); };
      $('#ltIt').focus({ preventScroll: true });
    }
    function closeInspect(now, then) {
      if (!insp) { if (then) then(); return; }
      var o = insp, g7 = o.g, from = g7.position.clone(), fq = g7.quaternion.clone(); insp = null;
      ip.hidden = true; ip.innerHTML = ''; host.classList.remove('inspecting');
      if (o.fromZone) { placeZoneCards(false); if (then) then(); return; }
      var back = o.start.clone().add(new T.Vector3(0, 0.06, -CH * 0.72));
      var done = function () { if (!zoneCards.some(function (z) { return z.g === g7; })) scene.remove(g7); if (o.lf) repaint(o.lf, o.which === 'r' ? 'f' : 'b'); var b = $('.lt-k[data-w="' + o.which + '"][data-i="' + o.i + '"]', keys); if (b && !then && !now) b.focus({ preventScroll: true }); if (then) then(); };
      if (now || then) { done(); return; }
      tw.add(420, function (t) { g7.position.lerpVectors(from, back, t); g7.quaternion.slerpQuaternions(fq, FLAT, t); }, function () { tw.add(220, function (t) { g7.position.lerpVectors(back, o.start, t); }, done); });
      stage.wake(800);
    }

    /* ---- the compare strip ---- */
    var zoneCards = [], zrot = 0, zv = 0, zrows = $('.lt-cmp', host), LEAN = 0.42;
    function zoneList() { return V.cmp.get().map(E.get).filter(Boolean); }
    function syncZone() {
      var want = zoneList(), hs = want.map(function (p) { return p.h; });
      zoneCards = zoneCards.filter(function (z) { if (hs.indexOf(z.cd.h) < 0) { if (!insp || insp.g !== z.g) scene.remove(z.g); return false; } return true; });
      var pending = want.filter(function (p) { return p.type === 'Singles' && !zoneCards.some(function (z) { return z.cd.h === p.h; }); });
      Promise.all(pending.map(function (p) { return faces(p).then(function (f) { return f ? { h: p.h, p: p, front: f.front, back: f.back || null } : null; }); })).then(function (cds) {
        cds.forEach(function (cd) {
          if (!cd || zoneCards.some(function (z) { return z.cd.h === cd.h; }) || V.cmp.get().indexOf(cd.h) < 0) return;
          var g8 = cardMesh(cd); if (!g8.parent) { scene.add(g8); g8.position.set(Z.x, 0.3, Z.z); g8.quaternion.copy(FLAT); }
          zoneCards.push({ cd: cd, g: g8 });
        });
        zoneCards.sort(function (a2, b2) { return V.cmp.get().indexOf(a2.cd.h) - V.cmp.get().indexOf(b2.cd.h); });
        placeZoneCards(false);
      });
      placeZoneCards(false);
    }
    function slotPos(i, n) { var gap = Math.min(0.74, (Z.w - 0.2) / Math.max(1, n)); return new T.Vector3(Z.x + (i - (n - 1) / 2) * gap, CH / 2 * Math.cos(0.42) + 0.03, Z.z - Z.d * 0.22 - CH / 2 * Math.sin(0.42)); }
    function placeZoneCards(now) {
      var n = zoneCards.length;
      zoneCards.forEach(function (z, i) {
        if (insp && insp.g === z.g) return;
        var to = slotPos(i, n), from = z.g.position.clone(), fq = z.g.quaternion.clone(), tq = new T.Quaternion().setFromEuler(new T.Euler(-LEAN, zrot, 0, 'YXZ'));
        if (now) { z.g.position.copy(to); z.g.quaternion.copy(tq); return; }
        tw.add(560, function (t) { z.g.position.lerpVectors(from, to, t); z.g.position.y += Math.sin(t * Math.PI) * 0.18 * (from.distanceTo(to) > 0.3 ? 1 : 0.3); z.g.quaternion.slerpQuaternions(fq, tq, t); }, null, z.g);
      });
      stage.wake(800); rowsHTML();
    }
    function rowsHTML() {
      if (!zrows) return;
      var list = zoneList(), n = zoneCards.length, cards3 = zoneCards.map(function (z) { return z.cd.p; });
      var extra = list.filter(function (p) { return cards3.indexOf(p) < 0; });
      posZone();
      if (!list.length) { zrows.innerHTML = '<p class="lt-zh">' + (FINE ? 'Drag up to 3 cards here to compare them' : 'Lay up to 3 cards here to compare') + '</p>'; return; }
      var cols = zoneCards.map(function (z, i) {
        var p = z.cd.p, x = E.parse(p), q = stage.project(new T.Vector3(slotPos(i, n).x, 0, Z.z - Z.d * 0.22 + 0.12));
        return '<div class="lt-col" style="left:' + q.x.toFixed(1) + 'px"><b>' + money(p.price) + '</b><span>' + esc(setLine(p) || 'Not listed') + '</span><span>' + esc(x.condition || 'Not listed') + '</span><span>Not graded</span><button type="button" class="lt-x" data-unt="' + esc(p.h) + '" aria-label="Take ' + esc(E.short(p)) + ' off the table">Remove</button></div>';
      }).join('');
      zrows.innerHTML = cols + '<div class="lt-zbar">' + (extra.length ? '<span>Also picked: ' + extra.map(function (p) { return esc(E.short(p)); }).join(', ') + '</span>' : '') + '<button type="button" class="btn sm" id="ltFull">Full compare</button><button type="button" class="link" id="ltClr">Clear the table</button></div>';
      $('#ltFull').onclick = function () { V.openCompare(this); };
      $('#ltClr').onclick = function () { V.cmp.clear(); };
    }
    function posZone() {
      var a = stage.project(new T.Vector3(Z.x - Z.w / 2, 0, Z.z + Z.d / 2)), b = stage.project(new T.Vector3(Z.x + Z.w / 2, 0, Z.z + Z.d / 2)), c = stage.project(new T.Vector3(Z.x, 0, Z.z - Z.d / 2));
      zrows.style.setProperty('--rt', (stage.project(new T.Vector3(Z.x, 0, Z.z - Z.d * 0.22 + 0.1)).y + 4).toFixed(1) + 'px'); zrows.style.setProperty('--zl', a.x.toFixed(1) + 'px'); zrows.style.setProperty('--zr', (stage.size().w - b.x).toFixed(1) + 'px'); zrows.style.setProperty('--zt', c.y.toFixed(1) + 'px'); zrows.style.setProperty('--zb', a.y.toFixed(1) + 'px');
    }
    zrows.addEventListener('click', function (e) { var b = e.target.closest('[data-unt]'); if (b) V.cmp.remove(b.getAttribute('data-unt')); });
    document.addEventListener('v4:cmp', syncZone);
    function toZone(cd) {
      var r = V.cmp.has(cd.h) ? 'on' : V.cmp.toggle(cd.h);
      if (r === 'full') { V.toast({ title: 'The table holds 3 cards', sub: 'Take one off to lay down ' + E.short(cd.p) + '.' }); return false; }
      return true;
    }

    /* ---- pointer: light, page corners, dragging cards out, turning the strip ---- */
    var gl = $('.lt-gl', host), ray = new T.Raycaster(), v2 = new T.Vector2();
    function onPlane(e, y) {
      var b = stage.canvas.getBoundingClientRect(); v2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(v2, cam); var o = ray.ray.origin, d = ray.ray.direction; if (Math.abs(d.y) < 1e-4) return null; var t = ((y || 0) - o.y) / d.y; return t > 0 ? o.clone().addScaledVector(d, t) : null;
    }
    function moveLight(e) {
      if (insp) {
        var pose = inspPose(), b = stage.canvas.getBoundingClientRect(), nx = (e.clientX - b.left) / b.width - 0.5, ny = (e.clientY - b.top) / b.height - 0.5;
        var right = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), fw = new T.Vector3(0, 0, 1).applyQuaternion(cam.quaternion);
        spot.position.copy(pose.pos).addScaledVector(right, nx * 2.4).addScaledVector(up, -ny * 2.4).addScaledVector(fw, 0.7);
      } else { var p = onPlane(e, 0.85); if (p) spot.position.copy(p); }
      stage.wake(120);
    }
    var drag = null;
    function hitTest(e) {
      var f = upFaces(), objs = [f.l.mesh, f.r.mesh, zone].concat(zoneCards.map(function (z) { return z.g; })).concat(boxes.children);
      var hs = stage.pick(e, objs); if (!hs.length) return null;
      var h0 = hs[0], o = h0.object;
      if (o.userData.cardOf) { var z = zoneCards.filter(function (zz) { return zz.g === o.userData.cardOf; })[0]; return z ? { zoneCard: z } : null; }
      if (o.userData.box) return { box: o.userData.box };
      if (o === zone) return { zone: true };
      var which = o === f.l.mesh ? 'l' : 'r', ix = h0.uv.x * PW, iy = (1 - h0.uv.y) * PH;
      if ((which === 'l' && f.l.cover) || (which === 'r' && f.r.cover)) return { which: which, i: -1, corner: true, outer: which === 'r' ? ix > PW * 0.5 : ix < PW * 0.5, cover: true };
      var outer = which === 'r' ? ix > PW * 0.8 : ix < PW * 0.2, corner = outer && (iy > PH * 0.82 || iy < PH * 0.18);
      for (var i = 0; i < 4; i++) { var pk = pocketImg(i); if (ix >= pk.x && ix <= pk.x + CW && iy >= pk.y && iy <= pk.y + CH) return { which: which, i: corner ? -1 : i, corner: corner, outer: outer }; }
      return { which: which, i: -1, corner: true, outer: outer };
    }
    gl.style.touchAction = 'pan-y';
    gl.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' || drag) moveLight(e);
      if (!drag) { if (e.pointerType === 'mouse' && !insp) { var h = hitTest(e); gl.style.cursor = h ? ((h.corner && h.outer && !(h.cover && h.which === 'l' ? spread === 0 : h.cover && spread >= maxSpread)) ? 'grab' : (h.i >= 0 || h.zoneCard || h.box) ? 'pointer' : 'default') : 'default'; } else if (insp) gl.style.cursor = 'grab'; return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.hypot(dx, dy) < 7) return;
        if (e.pointerType !== 'mouse' && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.on = true; try { gl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        if (drag.kind === 'card') {
          if (insp || turning) { drag = null; return; }
          var cd = cardAt(drag.h.which, drag.h.i); if (!cd) { drag = null; return; }
          var g9 = cardMesh(cd); scene.add(g9); g9.position.copy(pocketWorld(drag.h.which, drag.h.i)); g9.quaternion.copy(FLAT);
          drag.cd = cd; drag.g = g9; drag.lf = drag.h.which === 'r' ? leaves[spread] : leaves[spread - 1];
          if (drag.lf) repaint(drag.lf, drag.h.which === 'r' ? 'f' : 'b', drag.h.i);
        }
      }
      if (drag.kind === 'turn') {
        var p = onPlane(e, 0.1); if (!p) return; var lx = root.worldToLocal(p.clone()).x;
        drag.lf.dir = drag.fwd ? 1 : -1; bend(drag.lf, Math.acos(Math.max(-1, Math.min(1, lx / PW)))); keys.innerHTML = ''; labs.innerHTML = ''; stage.wake(200);
      } else if (drag.kind === 'card' && drag.g) {
        var q = onPlane(e, 0.22); if (!q) return; drag.g.position.copy(q);
        var inZ = Math.abs(q.x - Z.x) < Z.w / 2 + 0.1 && Math.abs(q.z - Z.z) < Z.d / 2 + 0.25; if (inZ !== drag.inZ) { drag.inZ = inZ; paintZone(inZ); }
        stage.wake(200);
      } else if (drag.kind === 'strip') {
        zrot = Math.max(-Math.PI, Math.min(Math.PI, drag.r0 + dx * 0.01)); zv = (e.movementX || 0) * 0.01; zoneCards.forEach(function (z) { z.g.quaternion.setFromEuler(new T.Euler(-LEAN, zrot, 0, 'YXZ')); }); stage.wake(200);
      } else if (drag.kind === 'insp' && insp) {
        insp.yaw = drag.r0 + dx * 0.012; applyInsp(); stage.wake(200);
      }
    });
    function applyInsp() { if (!insp) return; var pose = inspPose(); insp.g.position.copy(pose.pos); insp.g.quaternion.copy(pose.q).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, insp.yaw, 0))); }
    gl.addEventListener('pointerdown', function (e) {
      if (e.button) return; moveLight(e);
      if (insp) { drag = { kind: 'insp', x: e.clientX, y: e.clientY, r0: insp.yaw, off: !stage.pick(e, [insp.g]).length }; return; }
      if (turning) return;
      var h = hitTest(e); if (!h) { drag = null; return; }
      if (h.zoneCard || (h.zone && zoneCards.length)) drag = { kind: 'strip', x: e.clientX, y: e.clientY, r0: zrot, h: h };
      else if (h.box) drag = { kind: 'box', x: e.clientX, y: e.clientY, h: h };
      else if (h.which && (h.corner || h.i < 0)) {
        var fwd = h.which === 'r', lf = fwd ? leaves[spread] : leaves[spread - 1];
        drag = lf && h.outer ? { kind: 'turn', x: e.clientX, y: e.clientY, lf: lf, fwd: fwd } : null;
      } else if (h.which) drag = { kind: 'card', x: e.clientX, y: e.clientY, h: h };
    });
    function endDrag(e) {
      if (!drag) return; var d = drag; drag = null;
      if (!d.on) {
        if (d.kind === 'insp') { if (d.off && insp) closeInspect(); return; }
        if (d.kind === 'card') inspect(d.h.which, d.h.i);
        else if (d.kind === 'strip' && d.h.zoneCard) inspect(null, null, d.h.zoneCard.cd);
        else if (d.kind === 'box') location.href = V.L.product(d.h.box.userData.p.h);
        else if (d.kind === 'turn') turnTo(spread + (d.fwd ? 1 : -1));
        return;
      }
      if (d.kind === 'turn') {
        var lf = d.lf, done = d.fwd ? lf.th > Math.PI * 0.4 : lf.th < Math.PI * 0.6, a0 = lf.th, a1 = (d.fwd === done) ? Math.PI : 0;
        turning = lf;
        tw.add(Math.abs(a1 - a0) / Math.PI * 700 + 60, function (t) { bend(lf, a0 + (a1 - a0) * t); }, function () { turning = null; if (done) spread += d.fwd ? 1 : -1; placeKeys(); });
        stage.wake(900);
      } else if (d.kind === 'card' && d.g) {
        paintZone(false);
        var g10 = d.g, from = g10.position.clone();
        if (d.inZ && toZone(d.cd)) {
          if (!zoneCards.some(function (z) { return z.cd.h === d.cd.h; })) zoneCards.push({ cd: d.cd, g: g10 });
          if (d.lf) repaint(d.lf, d.h.which === 'r' ? 'f' : 'b');
          placeZoneCards(false);
        } else {
          var to = pocketWorld(d.h.which, d.h.i);
          tw.add(360, function (t) { g10.position.lerpVectors(from, to, t); }, function () { if (!zoneCards.some(function (z) { return z.g === g10; })) scene.remove(g10); if (d.lf) repaint(d.lf, d.h.which === 'r' ? 'f' : 'b'); });
          stage.wake(500);
        }
      } else if (d.kind === 'strip') { if (RM) zv = 0; stage.wake(300); }
      else if (d.kind === 'insp' && insp) {
        var snapTo = Math.round(insp.yaw / Math.PI) * Math.PI, y0 = insp.yaw;
        tw.add(380, function (t) { if (insp) { insp.yaw = y0 + (snapTo - y0) * t; applyInsp(); } }); stage.wake(500);
      }
    }
    gl.addEventListener('pointerup', endDrag);
    /* a click anywhere off the card and its panel puts it back */
    document.addEventListener('pointerdown', function (e) { if (insp && !gl.contains(e.target) && !ip.contains(e.target)) closeInspect(); });
    gl.addEventListener('pointercancel', function () { if (drag && drag.kind === 'card' && drag.g) { drag.inZ = false; endDrag({}); } else if (drag && drag.kind === 'turn' && drag.on) endDrag({}); else drag = null; });
    gl.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !drag && !insp) { spot.position.set(root.position.x + 0.8, 0.9, root.position.z + 0.5); stage.wake(100); } });

    /* gyro tilt moves the light on phones that allow it without asking */
    if (M.coarse && !RM && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      addEventListener('deviceorientation', function (e) {
        if (e.gamma == null || insp || drag) return; var r = host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        spot.position.set(root.position.x + Math.max(-1, Math.min(1, e.gamma / 30)) * 1.4, 0.85, root.position.z + Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 1.0); stage.wake(80);
      });
    }

    /* ---- keyboard ---- */
    keys.addEventListener('click', function (e) { var b = e.target.closest('.lt-k'); if (b) inspect(b.getAttribute('data-w'), +b.getAttribute('data-i')); });
    function turnInsp(dir) { var y0 = insp.yaw, y1 = Math.round((y0 + dir * Math.PI) / Math.PI) * Math.PI; tw.add(420, function (t) { if (insp) { insp.yaw = y0 + (y1 - y0) * t; applyInsp(); } }); stage.wake(500); }
    host.addEventListener('keydown', function (e) {
      if (insp) {
        if (e.key === 'Escape') { e.preventDefault(); closeInspect(); }
        else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.tagName !== 'INPUT') { e.preventDefault(); turnInsp(e.key === 'ArrowLeft' ? -1 : 1); }
        else if (e.key === 'Tab') {
          var f = $$('button:not([disabled]),a', ip); if (!f.length) return; var i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
        }
        return;
      }
      if (e.target === zrows && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && zoneCards.length) {
        e.preventDefault(); var z0 = zrot, z1 = Math.max(-Math.PI, Math.min(Math.PI, z0 + (e.key === 'ArrowLeft' ? -0.45 : 0.45)));
        tw.add(260, function (t) { zrot = z0 + (z1 - z0) * t; zoneCards.forEach(function (z) { z.g.quaternion.setFromEuler(new T.Euler(-LEAN, zrot, 0, 'YXZ')); }); }); stage.wake(400); return;
      }
      if (e.key === 'PageDown') { e.preventDefault(); turnTo(spread + 1); return; }
      if (e.key === 'PageUp') { e.preventDefault(); turnTo(spread - 1); return; }
      if (e.target.classList.contains('lt-k') && /^Arrow/.test(e.key)) {
        e.preventDefault(); var w = e.target.getAttribute('data-w'), i2 = +e.target.getAttribute('data-i');
        var gx = (w === 'r' ? 2 : 0) + (i2 % 2), gy = (i2 / 2) | 0;
        if (e.key === 'ArrowRight') gx++; if (e.key === 'ArrowLeft') gx--; if (e.key === 'ArrowDown') gy++; if (e.key === 'ArrowUp') gy--;
        if (gx > 3) { turnTo(spread + 1); return; } if (gx < 0) { turnTo(spread - 1); return; }
        gy = Math.max(0, Math.min(1, gy));
        var t2 = $('.lt-k[data-w="' + (gx > 1 ? 'r' : 'l') + '"][data-i="' + (gy * 2 + (gx % 2)) + '"]', keys); if (t2) t2.focus();
      }
    });
    zrows.setAttribute('tabindex', '0'); zrows.setAttribute('role', 'group'); zrows.setAttribute('aria-label', 'Compare strip on the table. The left and right arrow keys turn the cards.');

    /* ---- the loop: it only runs while something moves ---- */
    stage.onFrame(function (dt) {
      var busy = tw.step(dt);
      if (Math.abs(zv) > 0.0005 && !drag && !RM) { zrot = Math.max(-Math.PI, Math.min(Math.PI, zrot + zv)); zv *= Math.pow(0.9, dt * 60); zoneCards.forEach(function (z) { if (!insp || insp.g !== z.g) z.g.quaternion.setFromEuler(new T.Euler(-LEAN, zrot, 0, 'YXZ')); }); busy = true; }
      if (insp && !tw.busy() && !(drag && drag.kind === 'insp')) applyInsp();
      return busy;
    });
    var ro = new ResizeObserver(function () { if (!turning) { placeKeys(); rowsHTML(); } }); ro.observe(host);

    /* ---- first frame: wait for every texture, then swap the still for the live table ---- */
    layout(); syncZone();
    var texWait = new Promise(function (ok) {
      var n = 0, iv = setInterval(function () {
        var all = true; scene.traverse(function (o) { if (o.isMesh && o.material && o.material.map && o.material.map.image && o.material.map.image.tagName === 'IMG' && !(o.material.map.image.complete && o.material.map.image.naturalWidth)) all = false; });
        if (all || ++n > 120) { clearInterval(iv); ok(); }
      }, 80);
    });
    painted.then(function () { return texWait; }).then(function () {
      stage.wake(400);
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        host.classList.add('live'); placeKeys(); rowsHTML();
        if (stillMode) window.__ltStill = still();
      }); });
    });
    void loading;

    /* for the pre-rendered still: the picture and the link spots of every card and box in it */
    function still() {
      stage.renderer.render(scene, cam);
      var s = stage.size(), spots = [];
      var spot2 = function (h, r) { return { h: h, x: +(r.x / s.w * 100).toFixed(2), y: +(r.y / s.h * 100).toFixed(2), w: +(r.w / s.w * 100).toFixed(2), hh: +(r.h / s.h * 100).toFixed(2) }; };
      ['l', 'r'].forEach(function (w) { for (var i = 0; i < 4; i++) { var cd = cardAt(w, i); if (cd) spots.push(spot2(cd.h, rectOf(pocketWorld(w, i), CW, CH, true))); } });
      boxes.children.forEach(function (b) { var p = new T.Vector3(); b.getWorldPosition(p); spots.push(spot2(b.userData.p.h, rectOf(p, b.userData.w, b.userData.h, false))); });
      var za = stage.project(new T.Vector3(Z.x - Z.w / 2, 0, Z.z - Z.d / 2)), zb = stage.project(new T.Vector3(Z.x + Z.w / 2, 0, Z.z + Z.d / 2));
      spots.push({ zone: 1, x: +(za.x / s.w * 100).toFixed(2), y: +(za.y / s.h * 100).toFixed(2), w: +((zb.x - za.x) / s.w * 100).toFixed(2), hh: +((zb.y - za.y) / s.h * 100).toFixed(2) });
      return { url: stage.canvas.toDataURL('image/webp', 0.9), spots: spots, w: s.w, h: s.h };
    }
  }

  /* the still's links: there before WebGL, and kept when there is none */
  function stillLinks() {
    var host = $('#lt'); if (!host) return;
    fetch('still/spots.json?v=1209j').then(function (r) { return r.json(); }).then(function (o) {
      var sp = o[matchMedia('(min-width: 600px)').matches ? 'wide' : 'tall'] || [];
      $('.lt-links', host).innerHTML = sp.map(function (s) { if (s.zone) return '<p class="lt-zs" style="left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;height:' + s.hh + '%">Pick Compare on up to 3 cards to line them up here</p>'; var p = E.get(s.h); if (!p) return ''; return '<a href="' + V.L.product(s.h) + '" style="left:' + s.x + '%;top:' + s.y + '%;width:' + s.w + '%;height:' + s.hh + '%"><span class="sr">' + esc(E.short(p)) + ', ' + money(p.price) + '</span></a>'; }).join('');
    }).catch(function () {});
  }

  /* =========================================================
     PRODUCT PAGE: the inspector
     ========================================================= */
  function initInspector() {
    var h = new URLSearchParams(location.search).get('h'), p = E.get(h), mbox = $('.mbox'), main = $('#mainImg');
    if (!p || !mbox) return;
    if (p.type !== 'Singles' && p.type !== 'Sealed') { tiltGlare(mbox, main); return; }
    var go = function () {
      M.ready().then(function (a) {
        var T = a.T; if (!T) { tiltGlare(mbox, main); return; }
        if (p.type === 'Singles') return faces(p).then(function (f) { if (!f) tiltGlare(mbox, main); else { if (V.SRC) V.SRC[p.h] = f.front; stage3d(T, mbox, main, p, { card: f }); } });
        var m = M.forHandle(a.list, p.h); if (!m) { tiltGlare(mbox, main); return; }
        stage3d(T, mbox, main, p, { model: m });
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 900 }); else setTimeout(go, 300);
  }
  /* graded cards and products with no model: the photo tilts and catches a glare */
  function tiltGlare(mbox, main) {
    main.classList.add('tg'); if (!FINE || RM) return;
    var raf = 0, ev = null, im = $('.m', mbox);
    var gl = document.createElement('span'); gl.className = 'tg-glare'; gl.setAttribute('aria-hidden', 'true'); mbox.appendChild(gl);
    mbox.addEventListener('pointermove', function (e) { ev = e; if (!raf) raf = requestAnimationFrame(function () { raf = 0; var r = mbox.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height; im.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * 9).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 11).toFixed(2) + 'deg)'; gl.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); gl.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); gl.style.opacity = 1; }); });
    mbox.addEventListener('pointerleave', function () { im.style.transform = ''; gl.style.opacity = 0; });
  }
  function stage3d(T, mbox, main, p, o) {
    var wrap = document.createElement('div'), isCard = !!o.card; wrap.className = 'insp3'; wrap.setAttribute('tabindex', '0'); wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', (isCard ? '3D card: ' : '3D box: ') + E.short(p) + '. Drag, or press the left and right arrow keys, to turn it.');
    mbox.appendChild(wrap);
    var stage = M.stage(T, wrap, { fov: 26, exposure: 1.05 }), scene = stage.scene, cam = stage.camera;
    scene.add(new T.HemisphereLight(0xffffff, 0x2a3570, 1.6));
    var key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(-2, 4, 5); scene.add(key);
    var spot = new T.PointLight(0xffffff, 3.2, 6, 1.4); spot.position.set(0.8, 0.6, 1.6); scene.add(spot);
    var obj = isCard ? M.card(T, o.card.front, o.card.back || null, 1, { foil: shiny(p) }, stage) : M.product(T, o.model, 1, stage);
    if (!isCard) fixTop(T, obj, o.model, stage);
    if (!isCard) obj.position.y = -0.5;
    var pivot = new T.Group(); pivot.add(obj); scene.add(pivot);
    var c = document.createElement('canvas'); c.width = 128; c.height = 128; var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(5,13,47,.35)'); g.addColorStop(1, 'rgba(5,13,47,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    var sh = new T.Mesh(new T.PlaneGeometry(1.4, 0.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -0.56; scene.add(sh);
    var yawMax = obj.userData.yawMax || Infinity;
    function fit() {
      var s = stage.size(), fov = cam.fov * Math.PI / 180, w = isCard ? obj.userData.w : Math.hypot(obj.userData.w, obj.userData.d), hh = isCard ? 1.16 : 1.22 + obj.userData.d * 0.3;
      var dH = hh / (2 * Math.tan(fov / 2)), dW = (w * (isCard ? 1.32 : 1.3)) / (2 * Math.tan(fov / 2) * s.w / s.h);
      cam.position.set(0, isCard ? 0.02 : 0.2, Math.max(dH, dW)); cam.lookAt(0, isCard ? 0 : -0.02, 0); stage.wake(100);
    }
    stage.onResize = fit; fit();
    var orb = M.orbit(wrap, { yawMin: -yawMax, yawMax: yawMax, yawOnly: isCard, pitchMin: -0.25, pitchMax: 0.45, pitch: isCard ? 0 : 0.16, yaw: isCard ? 0 : -0.5, keyStep: isCard ? Math.PI : 0.35,
      snap: isCard ? function (y) { return Math.round(y / Math.PI) * Math.PI; } : null, onChange: function () { stage.wake(300); } });
    wrap.addEventListener('pointermove', function (e) { var b = wrap.getBoundingClientRect(); spot.position.set(((e.clientX - b.left) / b.width - 0.5) * 2.6, -((e.clientY - b.top) / b.height - 0.5) * 2.6, 1.4); stage.wake(120); });
    stage.onFrame(function (dt) { var busy = orb.update(dt); pivot.rotation.y = orb.yaw; pivot.rotation.x = isCard ? 0 : orb.pitch; return busy; });
    /* wait for its textures, then show it over the photo */
    var tries = 0, iv = setInterval(function () {
      var ok = true; obj.traverse(function (m) { var im = m.isMesh && m.material && m.material.map && m.material.map.image; if (im && im.tagName === 'IMG' && !(im.complete && im.naturalWidth)) ok = false; });
      if (ok || ++tries > 80) { clearInterval(iv); stage.wake(300); requestAnimationFrame(function () { main.classList.add('has3d', 'show3d'); modeBar(); }); }
    }, 80);
    function modeBar() {
      var bar = document.createElement('div'); bar.className = 'vmode'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'View');
      bar.innerHTML = '<button type="button" data-v="3d" aria-pressed="true">' + (isCard ? '3D card' : '3D box') + '</button><button type="button" data-v="ph" aria-pressed="false">Photos</button><span class="vh">' + (isCard ? 'Drag to turn it over' : 'Drag to turn it') + '</span>';
      main.parentNode.insertBefore(bar, main.nextSibling);
      var setMode = function (on) { main.classList.toggle('show3d', on); $$('[data-v]', bar).forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-v') === '3d') === on); }); if (on) stage.wake(200); };
      bar.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) setMode(b.getAttribute('data-v') === '3d'); });
      $$('.thumbs button, .gn').forEach(function (b) { b.addEventListener('click', function () { setMode(false); }); });
    }
    /* clicks and keys on the 3D view turn it; they do not open the photo viewer */
    wrap.addEventListener('click', function (e) { e.stopPropagation(); });
    wrap.addEventListener('keydown', function (e) { e.stopPropagation(); });
  }

  /* =========================================================
     HOME: Shop by game, a shelf of binder spines
     ========================================================= */
  var SPINE = ['#1B2A7A', '#4B1B8F', '#0D5C73', '#7A1F3D', '#22306A', '#1F5E3A', '#5A2E86', '#0E3F7A', '#6B3410', '#2D2D6E'];
  function initShelf() {
    var row = $('#sfRow'), open = $('#sfOpen'); if (!row || !open) return;
    var list = V.handGames(), cur = -1, wide = matchMedia('(min-width: 900px)');
    binder().then(function (b) {
      var crops = {}; b.forEach(function (pg) { pg.cards.forEach(function (c) { crops[c.h] = 'cards/' + c.img + '__0.webp'; }); });
      row.innerHTML = list.map(function (o, i) {
        var logo = o.g === 'Japanese Pokémon' ? '' : V.logoURL(o.g, 320), hgt = [100, 94, 97, 91, 99, 95, 92, 98, 93, 96][i % 10];
        return '<button type="button" class="spn" role="tab" id="sp' + i + '" aria-selected="false" aria-controls="sfOpen" tabindex="-1" data-i="' + i + '" style="--c:' + SPINE[i % SPINE.length] + ';--hh:' + hgt + '%">' +
          '<span class="sp-f"><span class="sp-lab">' + (logo ? '<img src="' + logo + '" alt="" loading="lazy" decoding="async">' : '<b style="font-size:' + (E.gameName(o.g).length > 13 ? 12 : 14) + 'px">' + esc(E.gameName(o.g)) + '</b>') + '</span>' +
          '<span class="sp-n">' + o.n.toLocaleString() + '</span><span class="sp-ring"></span><span class="sp-ring"></span></span>' +
          '<span class="sr">' + esc(E.gameName(o.g)) + ', ' + o.n.toLocaleString() + ' products</span></button>';
      }).join('');
      var spines = $$('.spn', row);
      function picks(o) {
        var all = E.all.filter(function (p) { return p.game === o.g && p.imgs.length && p.type !== 'Graded'; });
        var singles = E.distinct(E.sort(all.filter(function (p) { return p.type === 'Singles'; }).sort(function (a, c) { return (crops[c.h] ? 1 : 0) - (crops[a.h] ? 1 : 0); }), 'high'), 40);
        singles = singles.filter(function (p) { return crops[p.h]; }).concat(singles.filter(function (p) { return !crops[p.h]; })).slice(0, 4);
        var rest = E.distinct(E.sort(all.filter(function (p) { return p.type !== 'Singles'; }), 'high'), 6 - singles.length);
        return singles.concat(rest);
      }
      function pocket(p) {
        var src = crops[p.h] || E.img(p.imgs[0], 480), card = p.type === 'Singles';
        return '<li><a class="pk' + (card ? ' card' : '') + '" href="' + V.L.product(p.h) + '"><span class="pk-im"><img src="' + src + '" alt="" loading="lazy" decoding="async"></span>' +
          '<span class="pk-t">' + esc(card ? cardName(p) + ', ' + setLine(p) : E.short(p)) + '</span><b>' + money(p.price) + '</b></a></li>';
      }
      function show(i, focus) {
        if (i === cur) { if (focus) spines[i].focus(); return; }
        var o = list[i], logo = V.logoURL(o.g, 480), name = E.gameName(o.g), jp = o.g === 'Japanese Pokémon';
        spines.forEach(function (sp, k) { sp.setAttribute('aria-selected', k === i ? 'true' : 'false'); sp.tabIndex = k === i ? 0 : -1; sp.classList.toggle('on', k === i); });
        open.setAttribute('aria-labelledby', 'sp' + i);
        open.style.setProperty('--c', SPINE[i % SPINE.length]);
        open.innerHTML = '<div class="bk"><div class="bk-l"><div class="bk-in">' +
          (logo ? '<img class="bk-logo" src="' + logo + '" alt="' + esc(name) + '">' + (jp ? '<p class="bk-sub">Japanese</p>' : '') : '<h3 class="bk-name">' + esc(name) + '</h3>') +
          '<ul class="bk-rows">' + V.handRows(o).map(function (r) { return '<li><b>' + r[0].toLocaleString() + '</b> ' + r[1] + '</li>'; }).join('') + '</ul>' +
          '<a class="btn" href="' + V.L.shop({ game: [o.g] }) + '">Shop all ' + esc(name) + '</a></div></div>' +
          '<div class="bk-r"><ul class="pks">' + picks(o).map(pocket).join('') + '</ul></div>' +
          '<div class="bk-cov" aria-hidden="true"><span class="bk-cf"><span class="sp-lab">' + (logo ? '<img src="' + logo + '" alt="">' : '<b>' + esc(name) + '</b>') + '</span></span><span class="bk-cb"></span></div></div>';
        var bk = $('.bk', open);
        if (!RM && cur >= 0) { void bk.offsetWidth; requestAnimationFrame(function () { bk.classList.add('open'); }); } else bk.classList.add('open', 'now');
        cur = i; if (focus) spines[i].focus();
      }
      row.addEventListener('click', function (e) { var b = e.target.closest('.spn'); if (b) show(+b.getAttribute('data-i')); });
      row.addEventListener('keydown', function (e) {
        var k = e.key, i = cur, n = spines.length;
        if (k === 'ArrowRight' || k === 'ArrowDown') i = (cur + 1) % n; else if (k === 'ArrowLeft' || k === 'ArrowUp') i = (cur - 1 + n) % n; else if (k === 'Home') i = 0; else if (k === 'End') i = n - 1; else return;
        e.preventDefault(); show(i, true); spines[i].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: RM ? 'auto' : 'smooth' });
      });
      show(0);
    });
  }

  /* grids: sealed boxes that have a model get a CSS box, so hover shows the real side */
  function initBoxes() {
    M.list().then(function (list) {
      var by = {}; list.forEach(function (m) { if (m.kind === 'box' && m.side) by[m.handle] = m; });
      var base = E.asset + 'models/';
      function run(root) {
        $$('.lc[data-h]:not([data-bx])', root).forEach(function (lc) {
          lc.setAttribute('data-bx', '');
          var m = by[lc.getAttribute('data-h')], fl = m && $('.flp', lc); if (!fl) return;
          var mx = Math.max(m.w, m.h), k = 64 / mx, W = m.w * k, H = m.h * k, D = m.d * k, left = m.sideAt !== 'right';
          var b = document.createElement('span'); b.className = 'cbx'; b.setAttribute('aria-hidden', 'true');
          b.style.cssText = '--W:' + W.toFixed(2) + ';--H:' + H.toFixed(2) + ';--D:' + D.toFixed(2) + (left ? '' : ';--ry:-26deg');
          b.innerHTML = '<i class="f" style="background-image:url(' + base + m.front + ')"></i><i class="s' + (left ? '' : ' r') + '" style="background-image:url(' + base + m.side + ')"></i>' + '<i class="t"></i>' + '<i class="g"></i>';
          fl.appendChild(b); lc.classList.add('bx');
          lidColor(m).then(function (c) { var t = $('.t', b); if (t) t.style.background = 'linear-gradient(135deg,rgb(' + c.map(function (v) { return Math.min(255, v + 28); }).join(',') + '),rgb(' + c.join(',') + '))'; });
        });
      }
      run(document);
      new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length) { run(document); return; } }).observe(document.body, { childList: true, subtree: true });
    });
  }
  initBoxes();
  if (PAGE === 'home') { stillLinks(); initTable(); initShelf(); }
  if (PAGE === 'product') initInspector();
})();
