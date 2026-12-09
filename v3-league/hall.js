/* V3 "League week": the tournament hall. Hands-on pieces for the depth round.
   - Home hero: a three.js play table under a hanging lamp. This week's event cards lie on the mat;
     drag to walk around, pick a card to stand it up and turn it over, pick a box to hold and turn it,
     Add to cart drops it into the tote at the table's edge.
   Uses window.E4M (shared kit: stage, product models, card, orbit, fly) and window.V3 (helpers from v3.js).
   One WebGL stage per page. The page is complete before anything moves: a pre-rendered still sits under
   the canvas, with real buttons over every card and box, and stays when WebGL is missing. */
(function () {
  'use strict';
  var V = window.V3, E = window.E4, M = window.E4M;
  if (!V || !E || !M) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = V.esc, PAGE = document.body.getAttribute('data-page'), RM = M.reduce;
  var CAPTURE = /[?&]capture=1/.test(location.search);
  var ease = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* tiny tween list, advanced by the stage loop; reduced motion jumps to the end */
  function Tweens() {
    var list = [];
    return {
      add: function (dur, fn, done) { if (RM || !dur) { fn(1); if (done) done(); return; } list.push({ t: 0, d: dur, fn: fn, done: done }); },
      step: function (dt) {
        for (var i = list.length - 1; i >= 0; i--) {
          var w = list[i]; w.t += dt; var k = Math.min(1, w.t / w.d); w.fn(ease(k));
          if (k >= 1) { list.splice(i, 1); if (w.done) w.done(); }
        }
        return list.length > 0;
      }
    };
  }

  /* ---------- canvas helpers for printed things (event cards, the playmat, the tote) ---------- */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
  function wrap(x, text, X, Y, maxW, lh, maxLines) {
    var words = String(text).split(/\s+/), line = '', n = 0;
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (x.measureText(t).width > maxW && line) {
        n++;
        if (n === maxLines) { while (x.measureText(line + '…').width > maxW && line.length) line = line.slice(0, -1); x.fillText(line + '…', X, Y); return Y + lh; }
        x.fillText(line, X, Y); Y += lh; line = words[i];
      } else line = t;
    }
    if (line) { x.fillText(line, X, Y); Y += lh; }
    return Y;
  }
  var CW = 768, CHH = 1073;
  var NAVY = '#0B1540', CYAN = '#6BDFF3', VIOLET = '#9410F9', PAPER = '#F4E7FE', FONT = 'Inter, system-ui, sans-serif';
  function ring(x, cx, cy, r, w, a) {
    var g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, CYAN); g.addColorStop(1, VIOLET);
    x.save(); x.globalAlpha = a; x.strokeStyle = g; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke(); x.restore();
  }
  var noteText = function (e) { return (e.note || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim(); };

  /* an event card: face up it shows the game and the night; turned over it shows the details */
  function cardFront(e) {
    var c = cv(CW, CHH), x = c.getContext('2d'), g = V.gc(V.evName(e)), d = V.dObj(e.day); x.scale(CW / 504, CW / 504);
    x.fillStyle = NAVY; x.fillRect(0, 0, 504, 704);
    x.fillStyle = g; x.fillRect(0, 0, 504, 132);
    x.strokeStyle = g; x.lineWidth = 16; x.strokeRect(8, 8, 488, 688);
    ring(x, 400, 300, 120, 16, 0.5);
    x.fillStyle = '#fff'; x.font = '700 42px ' + FONT;
    wrap(x, V.evName(e), 36, 86, 432, 44, 1);
    x.font = '800 184px ' + FONT; x.fillText(V.DOW[d.getDay()], 26, 330);
    x.font = '600 44px ' + FONT; x.fillStyle = '#C9D3FF'; x.fillText(V.MON[d.getMonth()] + ' ' + d.getDate(), 36, 396);
    x.font = '750 64px ' + FONT; x.fillStyle = CYAN; x.fillText(e.time, 36, 486);
    x.font = '600 36px ' + FONT; x.fillStyle = '#fff'; wrap(x, e.title, 36, 556, 432, 44, 3);
    return c;
  }
  function cardBack(e) {
    var c = cv(CW, CHH), x = c.getContext('2d'), g = V.gc(V.evName(e)); x.scale(CW / 504, CW / 504);
    x.fillStyle = PAPER; x.fillRect(0, 0, 504, 704);
    x.fillStyle = g; x.fillRect(0, 0, 504, 22);
    ring(x, 252, 600, 230, 10, 0.25);
    x.fillStyle = '#5B0CA0'; x.font = '700 32px ' + FONT; wrap(x, V.evName(e) + ' at Elite 4', 36, 82, 432, 38, 1);
    x.fillStyle = NAVY; x.font = '800 50px ' + FONT; var y = wrap(x, e.title, 36, 152, 432, 56, 3);
    x.font = '600 34px ' + FONT; x.fillStyle = '#33385A';
    y = wrap(x, V.dLong(e.day), 36, y + 24, 432, 42, 1); y = wrap(x, V.timeRange(e), 36, y, 432, 42, 1);
    x.font = '400 27px ' + FONT; if (noteText(e)) wrap(x, noteText(e), 36, y + 20, 432, 34, 4);
    x.fillStyle = '#5B0CA0'; x.font = '700 32px ' + FONT; x.fillText('Sign up on melee.gg', 36, 664);
    return c;
  }
  function playmat() {
    var W = 2048, H = 1160, c = cv(W, H), x = c.getContext('2d');
    rr(x, 0, 0, W, H, 70); x.fillStyle = '#101B4C'; x.fill(); x.save(); x.clip();
    var gr = x.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.62); gr.addColorStop(0, '#1C2D74'); gr.addColorStop(1, '#0B1338');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    ring(x, W / 2, H / 2, 380, 26, 0.42); ring(x, W / 2, H / 2, 430, 6, 0.25);
    x.fillStyle = 'rgba(255,255,255,.28)'; x.font = '700 40px ' + FONT; x.fillText('Elite 4 Trading Cards', 70, H - 64);
    x.font = '500 30px ' + FONT; x.fillStyle = 'rgba(255,255,255,.2)'; x.textAlign = 'right'; x.fillText('Gibsonia, PA', W - 70, H - 64);
    x.restore(); return c;
  }
  function totePrint() {
    var c = cv(512, 420), x = c.getContext('2d');
    x.fillStyle = '#3B2A8F'; x.fillRect(0, 0, 512, 420); ring(x, 256, 196, 118, 22, 1);
    x.fillStyle = '#fff'; x.font = '800 64px ' + FONT; x.textAlign = 'center'; x.fillText('E4', 256, 224);
    return c;
  }

  /* the tote you carry from the counter to your table */
  /* sealed box models sample their top face by stretching the front's top row into stripes;
     swap it for a solid lid in the box's own average colour */
  function cleanLid(T, g, st) {
    if (!g || g.userData.kind !== 'box') return;
    var mesh = g.children[0], lid = mesh && mesh.material && mesh.material[2];
    if (!lid || !lid.map) return;
    var src = lid.map;
    lid.map = null; lid.color.set(0x3a3f55); lid.roughness = 0.55; lid.needsUpdate = true;
    /* the glossy front catches the lamp as a white glare */
    mesh.material[4].roughness = 0.6;
    function paint(im) {
      try {
        var c = document.createElement('canvas'); c.width = c.height = 1;
        var x = c.getContext('2d'); x.drawImage(im, 0, 0, 1, 1);
        var d = x.getImageData(0, 0, 1, 1).data;
        lid.color.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, T.SRGBColorSpace);
        /* white boxes blow out under the table lamp: tone their faces down */
        if ((0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255 > 0.62) mesh.material.forEach(function (mt) { mt.color.multiplyScalar(0.56); });
        if (st) st.wake(150);
      } catch (e) {}
    }
    var im = src.image, m = g.userData.model;
    if (im && im.width) { paint(im); return; }
    im = new Image(); im.onload = function () { paint(im); }; im.src = E4.asset + 'models/' + m.top;
  }

  function makeTote(T, k) {
    var tote = new T.Group(), tp = new T.CanvasTexture(totePrint()); tp.colorSpace = T.SRGBColorSpace;
    var cloth = new T.MeshStandardMaterial({ color: 0x3b2a8f, roughness: 0.9 }), print = new T.MeshStandardMaterial({ map: tp, roughness: 0.95 });
    var bw = 0.62 * k, bh = 0.5 * k, bd = 0.24 * k;
    var body = new T.Mesh(new T.BoxGeometry(bw, bh, bd), [cloth, cloth, new T.MeshBasicMaterial({ visible: false }), cloth, print, cloth]);
    body.position.y = bh / 2; body.castShadow = true; tote.add(body);
    var lining = new T.Mesh(new T.BoxGeometry(bw * 0.97, bh * 0.98, bd * 0.94), new T.MeshStandardMaterial({ color: 0x070b22, roughness: 1, side: T.BackSide == null ? 1 : T.BackSide }));
    lining.position.y = bh / 2; tote.add(lining);
    [-1, 1].forEach(function (s) { var hnd = new T.Mesh(new T.TorusGeometry(0.15 * k, 0.018 * k, 8, 24, Math.PI), cloth); hnd.position.set(0, bh, s * bd * 0.42); tote.add(hnd); });
    tote.userData.h = bh;
    return tote;
  }
  function bump() { var cb = $('#cartBtn'); if (cb) { cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); } }

  /* ---------- singles: find the card in a shop photo (card on a stand, shop label above) ----------
     Returns a canvas of just the card at full resolution, or null when no card-shaped area is found. */
  var CARD = 63 / 88;
  function loadImg(url) {
    return new Promise(function (res, rej) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { res(im); }; im.onerror = rej; im.src = url; });
  }
  function findCard(im) {
    var W = im.naturalWidth, H = im.naturalHeight;
    if (Math.abs(W / H - CARD) < 0.03) return { x: 0, y: 0, w: W, h: H, full: true };
    var aw = 480, ah = Math.round(aw * H / W), c = cv(aw, ah), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, aw, ah);
    var d = x.getImageData(0, 0, aw, ah).data, n = aw * ah, i, j;
    /* background: median of a 6px border */
    var rs = [], gs = [], bs = [];
    for (j = 0; j < ah; j += 2) for (i = 0; i < aw; i += 2) if (i < 6 || j < 6 || i >= aw - 6 || j >= ah - 6) { var k = (j * aw + i) * 4; rs.push(d[k]); gs.push(d[k + 1]); bs.push(d[k + 2]); }
    var med = function (a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }, br = med(rs), bg = med(gs), bb = med(bs);
    var m = new Uint8Array(n);
    for (i = 0; i < n; i++) { var dr = d[i * 4] - br, dg = d[i * 4 + 1] - bg, db = d[i * 4 + 2] - bb; m[i] = dr * dr + dg * dg + db * db > 3600 ? 1 : 0; }
    /* largest card-shaped connected area */
    var lab = new Int32Array(n), best = null, id = 0, st = new Int32Array(n);
    for (i = 0; i < n; i++) {
      if (!m[i] || lab[i]) continue;
      id++; var sp = 0, x0 = aw, y0 = ah, x1 = 0, y1 = 0, area = 0; st[sp++] = i; lab[i] = id;
      while (sp) {
        var q = st[--sp], qx = q % aw, qy = (q / aw) | 0; area++;
        if (qx < x0) x0 = qx; if (qx > x1) x1 = qx; if (qy < y0) y0 = qy; if (qy > y1) y1 = qy;
        if (qx > 0 && m[q - 1] && !lab[q - 1]) { lab[q - 1] = id; st[sp++] = q - 1; }
        if (qx < aw - 1 && m[q + 1] && !lab[q + 1]) { lab[q + 1] = id; st[sp++] = q + 1; }
        if (qy > 0 && m[q - aw] && !lab[q - aw]) { lab[q - aw] = id; st[sp++] = q - aw; }
        if (qy < ah - 1 && m[q + aw] && !lab[q + aw]) { lab[q + aw] = id; st[sp++] = q + aw; }
      }
      if (x1 - x0 < aw * 0.12 || area < n * 0.01) continue;
      /* trim the stand and stray edges: keep rows and columns that are mostly this area */
      var rows = [], cols = [], yy, xx;
      for (yy = y0; yy <= y1; yy++) { var rc = 0; for (xx = x0; xx <= x1; xx++) if (lab[yy * aw + xx] === id) rc++; rows.push(rc); }
      for (xx = x0; xx <= x1; xx++) { var cc = 0; for (yy = y0; yy <= y1; yy++) if (lab[yy * aw + xx] === id) cc++; cols.push(cc); }
      var cut = function (a) { var b = a.slice().sort(function (p, q) { return p - q; }), lim = b[Math.floor(b.length * 0.7)] * 0.45, f = 0, l = a.length - 1; while (f < l && a[f] < lim) f++; while (l > f && a[l] < lim) l--; return [f, l]; };
      var rr2 = cut(rows), cc2 = cut(cols), bx = x0 + cc2[0], by = y0 + rr2[0], bw = cc2[1] - cc2[0] + 1, bh = rr2[1] - rr2[0] + 1;
      if (bw < aw * 0.12 || Math.abs(bw / bh - CARD) > 0.07) continue;
      /* a real card has detail; a flat patch of wall does not */
      var sum = 0, sq = 0, cnt = 0;
      for (yy = by; yy < by + bh; yy += 3) for (xx = bx; xx < bx + bw; xx += 3) { var L2 = d[(yy * aw + xx) * 4 + 1]; sum += L2; sq += L2 * L2; cnt++; }
      if (Math.sqrt(sq / cnt - (sum / cnt) * (sum / cnt)) < 22) continue;
      if (!best || bw * bh > best.w * best.h) best = { x: bx, y: by, w: bw, h: bh };
    }
    if (!best) return null;
    var s = W / aw, inset = 0.006;
    return { x: (best.x + best.w * inset) * s, y: (best.y + best.h * inset) * s, w: best.w * (1 - 2 * inset) * s, h: best.h * (1 - 2 * inset) * s };
  }
  function cropCard(url) {
    return loadImg(url).then(function (im) {
      var b = findCard(im); if (!b) return null;
      var c = cv(Math.round(b.w), Math.round(b.h)); c.getContext('2d').drawImage(im, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
      return c;
    }).catch(function () { return null; });
  }
  var cardSrc = function (path) { return E.img(path, 4000); };
  /* test hook: a contact sheet of crops for many singles */
  window.__cropTest = function (handles, tile) {
    tile = tile || 220;
    return Promise.all(handles.map(function (h) { var p = E.get(h); return Promise.all([cropCard(cardSrc(p.imgs[0])), p.imgs[1] ? cropCard(cardSrc(p.imgs[1])) : null]); })).then(function (rs) {
      var cols = 6, th = Math.round(tile / CARD), sh = cv(cols * (tile * 2 + 24), Math.ceil(rs.length / cols) * (th + 30)), x = sh.getContext('2d'), out = [];
      x.fillStyle = '#222'; x.fillRect(0, 0, sh.width, sh.height); x.font = '14px sans-serif';
      rs.forEach(function (r, i) {
        var X = (i % cols) * (tile * 2 + 24), Y = ((i / cols) | 0) * (th + 30);
        [0, 1].forEach(function (k) { if (r[k]) x.drawImage(r[k], X + k * (tile + 4), Y, tile, th); else { x.fillStyle = '#a33'; x.fillRect(X + k * (tile + 4), Y, tile, th); } });
        x.fillStyle = '#fff'; x.fillText(i + ' ' + (r[0] ? r[0].width + 'x' + r[0].height : 'NONE') + ' / ' + (r[1] ? r[1].width : 'NONE'), X, Y + th + 18);
        out.push([i, handles[i], r[0] ? r[0].width : 0, r[1] ? r[1].width : 0]);
      });
      return { png: sh.toDataURL('image/jpeg', 0.85), list: out };
    });
  };

  /* ======================= HOME: the play table ======================= */
  function hero() {
    var host = $('#t3d'), stageEl = $('#t3dStage'), hsEl = $('#t3dHs'), panel = $('#t3dPanel'), still = $('#t3dStill');
    if (!host) return;
    var horizon = E.addDays(V.TODAY, 6);
    var evs = V.upcoming().filter(function (e) { return e.day <= horizon; }).slice(0, 12);
    var games = [], seen = {};
    evs.forEach(function (e) { var g = V.evGame(e); if (g && !seen[g]) { seen[g] = 1; games.push(g); } });
    still.addEventListener('error', function () { still.hidden = true; host.classList.add('nostill'); });
    var evLabel = function (e) { return V.evName(e) + ', ' + e.title + ', ' + V.dLong(e.day) + ' at ' + e.time; };

    /* WebGL boots when the table nears the screen (phones: in view, or first tap) */
    var booted = false;
    function boot() {
      if (booted) return; booted = true;
      E.three().then(function (T) {
        if (!T) { noGL(); return; }
        M.list().then(function (list) { build(T, list); });
      });
    }
    if (CAPTURE || !('IntersectionObserver' in window)) boot();
    else {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); boot(); } }, { rootMargin: M.coarse ? '0px' : '300px' });
      io.observe(host);
      host.addEventListener('pointerdown', boot, { once: true });
    }

    /* no WebGL: the still stays, links sit where the still shows each card and box */
    function noGL() {
      host.classList.add('nogl');
      fetch('img/table-still.json').then(function (r) { return r.json(); }).then(function (j) {
        hsEl.innerHTML = j.spots.map(function (s) {
          var ev = s.kind === 'ev';
          return '<a class="hs hs-' + (ev ? 'ev' : 'pr') + '" href="' + esc(s.href) + '"' + (ev ? ' target="_blank" rel="noopener"' : '') +
            ' style="left:' + s.x + '%;top:' + s.y + '%" aria-label="' + esc(s.label + (ev ? '. Sign up on melee.gg' : '. View product')) + '"><i></i></a>';
        }).join('');
      }).catch(function () {});
      $('#t3dHint').innerHTML = '<b>Pick a card</b> to sign up on melee.gg, or a box to see it in the shop.';
    }

    function build(T, list) {
      /* one in-stock model per game playing this week, in date order; sealed boxes before display stands */
      var models = [];
      games.forEach(function (g) {
        if (models.length >= 6) return;
        var c = list.filter(function (m) { return m.game === g && m.p; });
        /* pre_etb's front shows the whole box face; po_etb and mcx_upc fronts are cropped through the name or art */
        var rank = { pre_etb: -1, po_etb: 1, mcx_upc: 1 };
        c.sort(function (a, b) { return (a.kind === 'box' ? 0 : 1) - (b.kind === 'box' ? 0 : 1) || (rank[a.key] || 0) - (rank[b.key] || 0); });
        if (c[0]) models.push(c[0]);
      });
      var st = M.stage(T, stageEl, { fov: 30, shadows: true, exposure: 1.18 });
      var S = st.scene, cam = st.camera, tw = Tweens();
      host.classList.add('gl');

      /* room, table, mat, lamp */
      var floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ color: 0x121a44, roughness: 1 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -0.95; floor.receiveShadow = true; S.add(floor);
      var wood = new T.MeshStandardMaterial({ color: 0x3a281c, roughness: 0.62 });
      var top = new T.Mesh(new T.BoxGeometry(4.5, 0.12, 2.8), wood); top.position.y = -0.06; top.receiveShadow = true; S.add(top);
      [[-2.05, -1.2], [2.05, -1.2], [-2.05, 1.2], [2.05, 1.2]].forEach(function (p) { var l = new T.Mesh(new T.BoxGeometry(0.12, 0.85, 0.12), wood); l.position.set(p[0], -0.55, p[1]); S.add(l); });
      var matTex = new T.CanvasTexture(playmat()); matTex.colorSpace = T.SRGBColorSpace; matTex.anisotropy = 8;
      var mat = new T.Mesh(new T.PlaneGeometry(3.9, 2.2), new T.MeshStandardMaterial({ map: matTex, roughness: 0.92, transparent: true, alphaTest: 0.5 }));
      mat.rotation.x = -Math.PI / 2; mat.position.y = 0.002; mat.receiveShadow = true; S.add(mat);
      var shade = new T.Mesh(new T.CylinderGeometry(0.22, 0.62, 0.42, 40, 1, true), new T.MeshStandardMaterial({ color: 0x323c80, roughness: 0.5, metalness: 0.15, side: T.DoubleSide }));
      shade.position.y = 2.75; S.add(shade);
      var bulb = new T.Mesh(new T.SphereGeometry(0.13, 20, 12), new T.MeshBasicMaterial({ color: 0xfff1d6 })); bulb.position.y = 2.58; S.add(bulb);
      var cord = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 6, 6), new T.MeshBasicMaterial({ color: 0x05081a })); cord.position.y = 5.96; S.add(cord);
      var spot = new T.SpotLight(0xfff0d8, 30, 11, 0.8, 0.7, 1.1); spot.position.set(0, 2.6, 0); spot.target.position.set(0, 0, 0.1);
      spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; S.add(spot); S.add(spot.target);
      S.add(new T.HemisphereLight(0xa9bbff, 0x1a2050, 0.75));
      var fill = new T.DirectionalLight(0xfff4e6, 0.45); fill.position.set(0, 3, 5); S.add(fill);
      var rim = new T.DirectionalLight(0x8f6bff, 0.55); rim.position.set(-3, 2, -4); S.add(rim);

      /* event cards, two rows in date order */
      var cards = [], CH = 0.56, cols = Math.ceil(evs.length / 2);
      function paint(i) {
        var g = cards[i], f = g.children[0].material, b = g.children[1].material;
        if (!f.map) { f.map = new T.CanvasTexture(cardFront(evs[i])); b.map = new T.CanvasTexture(cardBack(evs[i])); f.map.colorSpace = b.map.colorSpace = T.SRGBColorSpace; f.map.anisotropy = b.map.anisotropy = 8; f.color.set(0xffffff); b.color.set(0xffffff); [f, b].forEach(function (mt) { mt.emissive = new T.Color(0xffffff); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.08; }); f.needsUpdate = b.needsUpdate = true; }
        else { f.map.image = cardFront(evs[i]); b.map.image = cardBack(evs[i]); f.map.needsUpdate = b.map.needsUpdate = true; }
      }
      function glow(g, from, to) {
        var ms = [g.children[0].material, g.children[1].material];
        tw.add(0.5, function (k) { ms.forEach(function (mt) { mt.emissiveIntensity = from + (to - from) * k; }); });
      }
      evs.forEach(function (e, i) {
        var g = M.card(T, null, null, CH, {}, st);
        var row = i < cols ? 0 : 1, col = row ? i - cols : i, n = row ? evs.length - cols : cols;
        var x = (col - (n - 1) / 2) * 0.5, z = row ? 0.42 : -0.3, rz = Math.sin(i * 2.3) * 0.07;
        var home = { p: new T.Vector3(x, 0.006 + i * 0.0006, z), r: new T.Euler(-Math.PI / 2, 0, rz, 'YXZ') };
        g.position.copy(home.p); g.rotation.copy(home.r);
        g.userData.pick = { kind: 'ev', i: i }; g.userData.home = home;
        S.add(g); cards.push(g); paint(i);
      });

      /* sealed boxes along the far edge */
      var boxes = [], span = 2.9;
      models.forEach(function (m, i) {
        var g = M.product(T, m, m.kind === 'box' ? 0.46 : 0.52, st);
        /* display boxes are stacked cut-out layers; from the high table camera they ghost along the top edge, so pack them tight */
        cleanLid(T, g, st);
        if (g.userData.kind === 'standee') { g.children.forEach(function (c) { c.position.z *= 0.12; }); g.userData.d *= 0.12; }
        var x = models.length > 1 ? -span / 2 + span * i / (models.length - 1) : 0;
        g.position.set(x, 0, -1.02); g.rotation.y = -x * 0.08;
        g.userData.pick = { kind: 'pr', i: i, m: m }; g.userData.home = { p: g.position.clone(), ry: g.rotation.y };
        S.add(g); boxes.push(g);
      });

      /* the tote at the near right corner */
      var tote = makeTote(T, 1);
      tote.position.set(1.62, 0, 0.78); tote.rotation.y = -0.55; S.add(tote);

      /* camera: walk around the table (yaw within +-0.75), or hold a box / card */
      var mode = 'table', cur = null, ready = false, opener = null;
      var target = new T.Vector3(0, 0, 0.1), R = 5.2, el = 0.8, base = { target: target.clone(), R: R, el: el }, tableYaw = 0;
      var orb = M.orbit(stageEl, { speed: 0.006, friction: 0.88, pitchMin: -0.22, pitchMax: 0.24, onChange: function () { st.wake(200); }, onHover: hover });
      function fit() { var s = st.size(), a = s.w / s.h; return a < 1.5 ? Math.min(1.9, 1.5 / a) : 1; }
      function placeCam() {
        if (mode === 'table') { orb.yaw = clamp(orb.yaw, -0.75, 0.75); tableYaw = orb.yaw; }
        var yaw = mode === 'table' ? orb.yaw : tableYaw, e2 = el + (mode === 'table' ? orb.pitch : 0), r = R * (mode === 'box' ? 1 : fit());
        cam.position.set(target.x + Math.sin(yaw) * Math.cos(e2) * r, target.y + Math.sin(e2) * r, target.z + Math.cos(yaw) * Math.cos(e2) * r);
        cam.lookAt(target);
        if (mode === 'box' && cur) { var ud = cur.userData, lim = ud.kind === 'standee' ? ud.yawMax : Infinity; orb.yaw = clamp(orb.yaw, -lim, lim); cur.rotation.y = ud.home.ry + orb.yaw; }
        if (mode === 'card' && cur && ready) cur.quaternion.copy(cur.userData.faceQ).multiply(qy.setFromAxisAngle(Y, orb.yaw));
      }
      var lastKey = '', qy = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
      st.onFrame(function (dt) {
        var moving = orb.update(dt), tb = tw.step(dt);
        placeCam();
        var key = cam.position.x.toFixed(3) + ',' + cam.position.y.toFixed(3) + ',' + cam.position.z.toFixed(3);
        if (key !== lastKey || tb) { lastKey = key; spots(); }
        return moving || tb;
      });

      /* hotspot buttons follow the camera: the keyboard and screen-reader way into the scene */
      hsEl.innerHTML = evs.map(function (e, i) { return '<button type="button" class="hs hs-ev" data-k="e' + i + '" aria-label="' + esc(evLabel(e)) + '. Turn the card over"><i></i></button>'; }).join('') +
        models.map(function (m, i) { return '<button type="button" class="hs hs-pr" data-k="p' + i + '" aria-label="' + esc(m.p.title + ', ' + V.money(m.p.price)) + '. Pick it up"><i></i></button>'; }).join('');
      var hs = $$('.hs', hsEl), tmp = new T.Vector3();
      function objFor(k) { return k[0] === 'e' ? cards[+k.slice(1)] : boxes[+k.slice(1)]; }
      function spots() {
        var s = st.size();
        hs.forEach(function (b) {
          var o = objFor(b.getAttribute('data-k'));
          tmp.copy(o.home ? o.home.p : o.userData.home.p); if (o.userData.pick.kind === 'pr') tmp.y += o.userData.h * 0.55;
          var p = st.project(tmp), hide = mode !== 'table' || p.x < 0 || p.y < 0 || p.x > s.w || p.y > s.h;
          b.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
          b.classList.toggle('off', hide); b.tabIndex = hide ? -1 : 0;
        });
      }
      function hover(e) {
        if (mode !== 'table') { stageEl.style.cursor = ''; return; }
        stageEl.style.cursor = st.pick(e, cards.concat(boxes)).length ? 'pointer' : 'grab';
      }
      function pickObj(o) { while (o && !o.userData.pick) o = o.parent; return o; }
      stageEl.addEventListener('click', function (e) {
        if (mode !== 'table') return;
        var h = st.pick(e, cards.concat(boxes)); if (!h.length) return;
        var o = pickObj(h[0].object); opener = stageEl;
        if (o.userData.pick.kind === 'ev') openCard(o.userData.pick.i); else openBox(o.userData.pick.i);
      });
      hsEl.addEventListener('click', function (e) {
        var b = e.target.closest('.hs'); if (!b) return; var k = b.getAttribute('data-k');
        opener = b; if (k[0] === 'e') openCard(+k.slice(1)); else openBox(+k.slice(1));
      });

      /* ---- a card stands up in front of you and turns over; drag turns it back and forth ---- */
      function openCard(i) {
        if (mode !== 'table') return;
        var g = cards[i], e = evs[i]; mode = 'card'; cur = g; ready = false; orb.yaw = 0; orb.vy = orb.vp = 0;
        /* float it up in front of the camera, face first, then turn it over */
        var fwd = target.clone().sub(cam.position).normalize(), front = cam.position.clone().add(fwd.multiplyScalar(1.75));
        var p0 = g.position.clone(), q0 = g.quaternion.clone();
        var tmpO = new T.Object3D(); tmpO.position.copy(front); tmpO.lookAt(cam.position);
        var up = tmpO.quaternion.clone(), flip = up.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI));
        g.userData.faceQ = flip.clone(); glow(g, 0.08, 0.62);
        tw.add(0.45, function (k) { g.position.lerpVectors(p0, front, k); g.position.y += Math.sin(k * Math.PI) * 0.2; g.quaternion.slerpQuaternions(q0, up, k); }, function () {
          tw.add(0.5, function (k) { g.quaternion.slerpQuaternions(up, flip, k); }, function () { ready = true; });
        });
        st.wake(1400); spots();
        panel.innerHTML = '<button type="button" class="tp-x" aria-label="Lay the card back down">' + V.I.x + '</button>' +
          '<span class="tp-g g" style="--g:' + V.gc(V.evName(e)) + '"><i></i>' + esc(V.evName(e)) + '</span>' +
          '<h2 id="tpH" tabindex="-1">' + esc(e.title) + '</h2>' +
          '<p class="tp-w">' + esc(V.dLong(e.day)) + '<br>' + esc(V.timeRange(e)) + '</p>' +
          (noteText(e) ? '<p class="tp-n">' + esc(noteText(e)) + '</p>' : '') +
          '<div class="tp-a"><a class="btn" href="' + V.MELEE + '" target="_blank" rel="noopener">Sign up on melee.gg</a>' +
          '<button type="button" class="btn line" data-ics="' + esc(V.evId(e)) + '">' + V.I.cal + 'Add to calendar</button></div>' +
          (V.evGame(e) ? '<a class="lnk" href="' + V.L.shop({ game: [V.evGame(e)] }) + '">Shop ' + esc(E.gameName(V.evGame(e))) + '</a>' : '');
        showPanel('card');
      }
      function closeCard(done) {
        var g = cur, h = g.userData.home, p0 = g.position.clone(), q0 = g.quaternion.clone(), q1 = new T.Quaternion().setFromEuler(h.r);
        ready = false; glow(g, 0.62, 0.08);
        tw.add(0.45, function (k) { g.position.lerpVectors(p0, h.p, k); g.position.y += Math.sin(k * Math.PI) * 0.15; g.quaternion.slerpQuaternions(q0, q1, k); },
          function () { mode = 'table'; cur = null; orb.yaw = tableYaw; spots(); if (done) done(); });
        st.wake(800);
      }

      /* ---- a box comes up to you; drag to turn it; Add to cart drops it in the tote ---- */
      function openBox(i) {
        if (mode !== 'table') return;
        var g = boxes[i], m = g.userData.pick.m, p = m.p, night = evs.filter(function (e) { return V.evGame(e) === m.game; })[0]; mode = 'box'; cur = g; orb.yaw = 0; orb.pitch = 0; orb.vy = orb.vp = 0;
        var t0 = target.clone(), R0 = R, e0 = el, t1 = g.position.clone().add(new T.Vector3(0, g.userData.h * 0.5 + 0.1, 0)), y0 = g.position.y;
        tw.add(0.6, function (k) { target.lerpVectors(t0, t1, k); R = R0 + (2.3 - R0) * k; el = e0 + (0.24 - e0) * k; g.position.y = y0 + 0.1 * k; },
          function () { orb.to(g.userData.kind === 'standee' ? 0.32 : 0.55); st.wake(600); });
        st.wake(900); spots();
        panel.innerHTML = '<button type="button" class="tp-x" aria-label="Put the box back">' + V.I.x + '</button>' +
          '<span class="tp-g g" style="--g:' + V.gc(m.game) + '"><i></i>' + esc(E.gameName(p.game) || m.game) + '</span>' +
          '<h2 id="tpH" tabindex="-1">' + esc(p.title) + '</h2>' +
          '<p class="tp-p"><b>' + V.money(p.price) + '</b></p>' +
          (night ? '<p class="tp-night">' + esc(m.game) + ' at the shop: ' + esc(V.whenWord(night) + ', ' + night.time + ', ' + night.title) + '</p>' : '') +
          '<p class="tp-n">' + (M.coarse ? 'Swipe' : 'Drag') + ' or use the arrow keys to turn it' + (g.userData.kind === 'standee' ? ' (an open display box, so it turns part way)' : '') + '.</p>' +
          '<div class="tp-a"><button type="button" class="btn" id="tpAdd">' + V.I.bag + 'Add to cart</button><a class="btn line" href="' + V.L.product(p.h) + '">View product</a></div>';
        showPanel('box');
        $('#tpAdd').onclick = function () { toTote(g, p, this); };
      }
      function closeBox(done) {
        var g = cur, t0 = target.clone(), R0 = R, e0 = el, y0 = g.position.y, w0 = orb.yaw;
        orb.vy = orb.vp = 0; orb.target = null;
        tw.add(0.55, function (k) { target.lerpVectors(t0, base.target, k); R = R0 + (base.R - R0) * k; el = e0 + (base.el - e0) * k; g.position.y = y0 + (g.userData.home.p.y - y0) * k; orb.yaw = w0 * (1 - k); },
          function () { mode = 'table'; cur = null; orb.yaw = tableYaw; spots(); if (done) done(); });
        st.wake(900);
      }
      function toTote(g, p, btn) {
        btn.disabled = true;
        var ud = g.userData; g.userData = {}; var ghost = g.clone(); g.userData = ud;
        S.add(ghost); g.visible = false;
        var p0 = g.position.clone(), r0 = g.rotation.y, end = tote.position.clone().add(new T.Vector3(0, 0.1, 0));
        hidePanel(false);
        /* back to the table view so the tote is in shot, then the box arcs over and drops in */
        closeBox(function () {
          tw.add(0.85, function (k) {
            ghost.position.lerpVectors(p0, end, k); ghost.position.y += Math.sin(k * Math.PI) * 0.9;
            ghost.rotation.y = r0 + k * 1.4; var s = 1 - 0.6 * k; ghost.scale.set(s, s, s);
          }, function () {
            S.remove(ghost); g.visible = true; g.position.copy(ud.home.p); g.rotation.y = ud.home.ry;
            tw.add(0.3, function (k) { var b = Math.sin(k * Math.PI); tote.scale.set(1 + b * 0.12, 1 + b * 0.06, 1 + b * 0.12); });
            V.addToCart(p.h, 1, null);
            bump();
            var o = opener; opener = null; if (o && document.contains(o)) o.focus({ preventScroll: true });
          });
          st.wake(1400);
        });
      }

      /* slide the view so what you hold sits clear of the panel (left of it on desktop, above it on phones) */
      var off = 0;
      function setOff(k) {
        off = k; var s = st.size();
        if (k <= 0.001) { cam.clearViewOffset(); return; }
        if (innerWidth <= 700) cam.setViewOffset(s.w, s.h, 0, s.h * 0.26 * k, s.w, s.h);
        else cam.setViewOffset(s.w, s.h, Math.min(190, s.w * 0.17) * k, 0, s.w, s.h);
      }
      function shift(on) { var a = off, b = on ? 1 : 0; tw.add(0.5, function (k) { setOff(a + (b - a) * k); }); st.wake(700); }
      function showPanel(kind) {
        shift(true);
        panel.hidden = false; panel.setAttribute('data-kind', kind); host.classList.add('open');
        var h = $('#tpH'); setTimeout(function () { if (h) h.focus({ preventScroll: true }); }, RM ? 0 : 80);
        $('.tp-x', panel).onclick = back;
      }
      function hidePanel(refocus) {
        shift(false);
        panel.hidden = true; host.classList.remove('open');
        if (refocus) { var o = opener; opener = null; if (o && document.contains(o)) setTimeout(function () { o.focus({ preventScroll: true }); }, 30); }
      }
      function back() {
        var o = opener; opener = null;
        var done = function () { if (o && document.contains(o)) o.focus({ preventScroll: true }); };
        if (mode === 'card') closeCard(done); else if (mode === 'box') closeBox(done); else return;
        hidePanel(false); stageEl.focus({ preventScroll: true });
      }
      host.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mode !== 'table') { e.preventDefault(); back(); } });
      /* arrow keys work from the panel too (they turn the card or box you hold) */
      panel.addEventListener('keydown', function (e) {
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); orb.to(clamp(orb.yaw + (e.key === 'ArrowLeft' ? -0.5 : 0.5), -6, 6)); st.wake(600); }
      });
      stageEl.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && mode === 'table') { var b = hs.filter(function (x) { return x.tabIndex === 0; })[0]; if (b) { e.preventDefault(); b.focus(); } } });

      /* first frame drawn: fade the still under the canvas */
      var shown = false;
      st.onFrame(function () { if (!shown) { shown = true; requestAnimationFrame(function () { host.classList.add('live'); }); } return false; });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cards.forEach(function (g, i) { paint(i); }); st.wake(200); });
      placeCam(); spots();

      /* capture mode (?capture=1): hand the still and its link positions to the screenshot script */
      if (CAPTURE) window.__table = function () {
        placeCam(); st.renderer.render(S, cam);
        var s = st.size(), out = [];
        evs.forEach(function (e, i) { var p = st.project(cards[i].position); out.push({ kind: 'ev', x: +(p.x / s.w * 100).toFixed(2), y: +(p.y / s.h * 100).toFixed(2), href: V.MELEE, label: evLabel(e) }); });
        boxes.forEach(function (g) { var q = g.position.clone(); q.y += g.userData.h * 0.55; var p = st.project(q), m = g.userData.pick.m; out.push({ kind: 'pr', x: +(p.x / s.w * 100).toFixed(2), y: +(p.y / s.h * 100).toFixed(2), href: V.L.product(m.p.h), label: m.p.title }); });
        return { png: st.renderer.domElement.toDataURL('image/png'), meta: { w: s.w, h: s.h, week: V.TODAY, spots: out } };
      };
      window.__t3d = { st: st, orb: orb, openCard: openCard, openBox: openBox, back: back, mode: function () { return mode; } };
    }
  }

  /* ======================= PRODUCT PAGE: the product on a playmat ======================= */
  function matFor(color) {
    var W = 1600, H = 1000, c = cv(W, H), x = c.getContext('2d');
    rr(x, 0, 0, W, H, 60); x.fillStyle = '#0E1748'; x.fill(); x.save(); x.clip();
    var gr = x.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, W * 0.6); gr.addColorStop(0, '#22327E'); gr.addColorStop(1, '#0A1238');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.globalAlpha = 0.5; x.strokeStyle = color; x.lineWidth = 22; x.beginPath(); x.arc(W / 2, H * 0.46, 300, 0, Math.PI * 2); x.stroke();
    x.globalAlpha = 1; ring(x, W / 2, H * 0.46, 350, 6, 0.35);
    x.fillStyle = 'rgba(255,255,255,.22)'; x.font = '700 34px ' + FONT; x.fillText('Elite 4 Trading Cards', 56, H - 52);
    x.restore(); return c;
  }
  function backOnRequest() {
    var c = cv(CW, CHH), x = c.getContext('2d'); x.scale(CW / 504, CW / 504);
    x.fillStyle = '#1B2350'; x.fillRect(0, 0, 504, 704); ring(x, 252, 300, 150, 14, 0.55);
    x.fillStyle = '#fff'; x.font = '700 40px ' + FONT; x.textAlign = 'center'; x.fillText('Back photo', 252, 520); x.fillText('on request', 252, 568);
    return c;
  }
  var isFoil = function (p, x) { return /holo|rare|secret|illustration|hyper|ultra|foil|gold|rainbow|full art|\bex\b|\bgx\b|\bv(max|star)?\b/i.test((x.rarity || '') + ' ' + p.title) && !/^(common|uncommon)$/i.test(x.rarity || ''); };

  function product() {
    var h = new URLSearchParams(location.search).get('h'), p = h && E.get(h), main = $('#mainImg');
    if (!p || !main) return;
    var x = E.parse(p), mimg = $('#mimg');
    /* add to cart: whatever you are looking at goes into the tote */
    var sendTo = null;
    ['#addMain', '#addBar'].forEach(function (sel) {
      var b = $(sel); if (!b) return;
      b.addEventListener('click', function () {
        if (b.disabled || b.dataset.busy) return;
        if (sendTo && sendTo()) return;
        M.fly(mimg.currentSrc || mimg.src, main, $('#cartBtn'), { lift: -140, endScale: 0.1, spin: -10 }).then(bump);
      }, true);
    });
    if (p.type === 'Graded') { tiltPhoto(main); return; }
    M.list().then(function (list) {
      var m = M.forHandle(list, p.h);
      if (m) { inspector(main, p, { model: m }); return; }
      if (p.type !== 'Singles' || !p.imgs[0]) { tiltPhoto(main); return; }
      Promise.all([cropCard(cardSrc(p.imgs[0])), p.imgs[1] ? cropCard(cardSrc(p.imgs[1])) : null]).then(function (r) {
        var f = r[0], b = r[1];
        if (!f || Math.max(f.width, f.height) < 800) { tiltPhoto(main); return; }
        if (b && Math.max(b.width, b.height) < 800) b = null;
        inspector(main, p, { front: f, back: b, foil: isFoil(p, x) });
      });
    });

    /* ---- the 3D view inside the gallery's main box ---- */
    function inspector(main, p, o) {
      var host = document.createElement('div'); host.className = 'insp'; host.tabIndex = 0;
      host.setAttribute('role', 'application'); host.setAttribute('aria-roledescription', '3D view');
      var kind = o.model ? (o.model.kind === 'box' ? 'box' : 'stand') : 'card';
      host.setAttribute('aria-label', p.title + ', 3D. ' + (kind === 'card' ? 'Drag or press the arrow keys to flip the card.' : 'Drag or press the arrow keys to turn it.') + ' Escape faces it front again.');
      var seg = document.createElement('div'); seg.className = 'iv-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'View');
      seg.innerHTML = '<button type="button" data-v="3d" aria-pressed="true">' + (kind === 'card' ? 'Flip' : 'Turn') + ' in 3D</button><button type="button" data-v="ph" aria-pressed="false">Photos</button>';
      var hint = document.createElement('p'); hint.className = 'iv-hint'; hint.setAttribute('aria-hidden', 'true');
      hint.textContent = (M.coarse ? 'Swipe' : 'Drag') + (kind === 'card' ? ' to flip the card' : ' to turn it');
      main.appendChild(host); main.appendChild(hint); main.parentNode.insertBefore(seg, main.nextSibling);
      /* keep the photo gallery's own drag, zoom and lightbox out of the 3D view */
      ['click', 'pointermove', 'touchstart', 'touchend', 'keydown'].forEach(function (t) { host.addEventListener(t, function (e) { if (t !== 'keydown' || e.key !== 'Tab') e.stopPropagation(); }, { passive: t !== 'click' && t !== 'keydown' }); });
      var on = false, st = null, api = null;
      function view(v) {
        on = v === '3d'; main.classList.toggle('i3d', on); host.hidden = !on; hint.hidden = !on;
        main.tabIndex = on ? -1 : 0;
        $$('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v); });
        if (on && !st) boot(); else if (st) st.wake(200);
      }
      seg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; view(b.getAttribute('data-v')); if (on) host.focus({ preventScroll: true }); });
      $$('.thumbs button').forEach(function (b) { b.addEventListener('click', function () { if (on) view('ph'); }); });
      view('3d');

      function boot() {
        E.three().then(function (T) {
          if (!T) { view('ph'); seg.hidden = true; host.remove(); hint.remove(); tiltPhoto(main); return; }
          st = M.stage(T, host, { fov: 28, shadows: true, exposure: 1.08 });
          api = build(T, st);
        });
      }
      function build(T, st) {
        var S = st.scene, cam = st.camera, tw = Tweens(), color = V.gc(p.game);
        var mt = new T.CanvasTexture(matFor(color)); mt.colorSpace = T.SRGBColorSpace; mt.anisotropy = 8;
        var mat = new T.Mesh(new T.PlaneGeometry(3.2, 2), new T.MeshStandardMaterial({ map: mt, roughness: 0.9, transparent: true, alphaTest: 0.5 }));
        mat.rotation.x = -Math.PI / 2; mat.receiveShadow = true; S.add(mat);
        var key = new T.SpotLight(0xfff2de, 30, 10, 0.55, 0.6, 1.3); key.position.set(0.4, 3.2, 2.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; S.add(key); S.add(key.target);
        S.add(new T.HemisphereLight(0xb8c6ff, 0x141a3a, 0.9));
        var rim = new T.DirectionalLight(0x9b7bff, 0.8); rim.position.set(-2.5, 1.6, -2.5); S.add(rim);
        var sheen = new T.PointLight(0xffffff, 0, 4, 1.6); sheen.position.set(0, 1, 1.4); S.add(sheen);
        var obj, H, texW = 0;
        if (o.model) { obj = M.product(T, o.model, 1, st); cleanLid(T, obj, st); H = 1; }
        else {
          var fT = new T.CanvasTexture(o.front), bT = new T.CanvasTexture(o.back || backOnRequest());
          fT.colorSpace = bT.colorSpace = T.SRGBColorSpace; fT.anisotropy = bT.anisotropy = 8;
          obj = M.card(T, null, null, 1, { foil: o.foil }, st); H = 1;
          [[0, fT], [1, bT]].forEach(function (a) { var mm = obj.children[a[0]].material; mm.map = a[1]; mm.color.set(0xffffff); mm.needsUpdate = true; });
          var pivot = new T.Group(); obj.position.y = 0.5; pivot.add(obj); obj = pivot; obj.userData = { h: 1, kind: 'card' };
          texW = o.front.height; /* long side, card is 1 unit tall */
          if (o.foil) sheen.intensity = 1.2;
        }
        var turner = new T.Group(); turner.add(obj); S.add(turner);
        obj.traverse(function (q) { if (q.isMesh) q.castShadow = true; });
        var tote = makeTote(T, 0.5); tote.position.set(0.8, 0, 0.62); tote.rotation.y = -0.75; S.add(tote);
        var target = new T.Vector3(0, H * 0.5, 0), pr = Math.min(2, window.devicePixelRatio || 1);
        /* how close the camera may come: never draw the art bigger than its texture */
        function dist() {
          var s = st.size(), fv = Math.tan(cam.fov * Math.PI / 360), fill = kind === 'card' ? 0.72 : 0.54;
          var d = H / (2 * fv * fill) * Math.max(1, (s.h / s.w) * 0.85);
          if (kind === 'card' && texW) d = Math.max(d, H * s.h * pr / (2 * fv * texW));
          if (kind !== 'card') { var mm = obj.children[0].material, f = (Array.isArray(mm) ? mm[4] : mm).map, iw = f && f.image && f.image.width; if (iw) d = Math.max(d, obj.userData.w * s.h * 2 / (2 * fv * iw)); }
          return d;
        }
        var yawMax = kind === 'stand' ? obj.userData.yawMax : null;
        var orb = M.orbit(host, {
          yaw: kind === 'card' ? 0 : (kind === 'stand' ? 0.25 : 0.5), pitch: 0, pitchMin: -0.12, pitchMax: 0.3,
          yawMin: yawMax ? -yawMax : null, yawMax: yawMax, speed: kind === 'card' ? 0.009 : 0.007, friction: 0.9,
          keyStep: kind === 'card' ? Math.PI : 0.4,
          snap: kind === 'card' ? function (y) { return Math.round(y / Math.PI) * Math.PI; } : null,
          onChange: function () { st.wake(250); }, onHover: hover
        });
        var tilt = { x: 0, y: 0, tx: 0, ty: 0 };
        function hover(e) {
          if (RM || kind !== 'card') return;
          var b = host.getBoundingClientRect(); tilt.tx = ((e.clientX - b.left) / b.width - 0.5) * 2; tilt.ty = ((e.clientY - b.top) / b.height - 0.5) * 2; st.wake(400);
        }
        host.addEventListener('pointerleave', function () { tilt.tx = tilt.ty = 0; st.wake(400); });
        host.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); orb.to(kind === 'card' ? Math.round(orb.yaw / (2 * Math.PI)) * 2 * Math.PI : 0.5 * (kind === 'box' ? 1 : 0.5)); } });
        st.onFrame(function (dt) {
          var mv = orb.update(dt), tb = tw.step(dt);
          tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 8); tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 8);
          var tm = Math.abs(tilt.tx - tilt.x) + Math.abs(tilt.ty - tilt.y) > 0.002;
          turner.rotation.y = orb.yaw + tilt.x * 0.18; turner.rotation.x = tilt.y * 0.1;
          sheen.position.set(tilt.x * 1.2, 0.6 - tilt.y * 0.5, 1.3);
          if (o.foil) sheen.intensity = 1.2 + Math.min(1, Math.abs(tilt.x) + Math.abs(tilt.y)) * 3;
          var d = dist(), e2 = 0.32 + orb.pitch;
          cam.position.set(target.x, target.y + Math.sin(e2) * d, target.z + Math.cos(e2) * d); cam.lookAt(target);
          if (!tote.userData.busy) { var dep = cam.position.z - 0.55, sz = st.size(); tote.position.set(dep * Math.tan(cam.fov * Math.PI / 360) * (sz.w / sz.h) * 0.74, 0, 0.55); }
          return mv || tb || tm;
        });
        var shown = false;
        st.onFrame(function () { if (!shown) { shown = true; requestAnimationFrame(function () { main.classList.add('live'); }); } return false; });
        /* add to cart: the product slides across the mat into the tote */
        sendTo = function () {
          if (!on) return false;
          var p0 = turner.position.clone(), end = tote.position.clone(), s0 = 1;
          tw.add(0.75, function (k) {
            turner.position.lerpVectors(p0, end, k); turner.position.y = Math.sin(k * Math.PI) * 0.7 + k * 0.1; var sc = 1 - 0.72 * k; turner.scale.set(sc, sc, sc);
          }, function () {
            tw.add(0.3, function (k) { var bb = Math.sin(k * Math.PI); tote.scale.set(1 + bb * 0.14, 1 + bb * 0.07, 1 + bb * 0.14); });
            bump();
            turner.position.copy(p0); turner.scale.set(0.001, 0.001, 0.001);
            tw.add(0.45, function (k) { var sc = Math.max(0.001, k); turner.scale.set(sc, sc, sc); });
          });
          st.wake(1700);
          return true;
        };
        window.__insp = { st: st, orb: orb, kind: kind, texW: texW, dist: dist };
        return { st: st };
      }
    }
  }

  /* graded: the photo tilts toward the pointer with a glare across the slab (no spinning 3D slab) */
  function tiltPhoto(main) {
    main.classList.add('tilt');
    if (!$('.glare', main)) { var g = document.createElement('span'); g.className = 'glare'; g.setAttribute('aria-hidden', 'true'); main.appendChild(g); }
    if (RM || !V.FINE) return;
    var raf = 0, rx = 0, ry = 0, gx = 50, gy = 30;
    main.addEventListener('pointermove', function (e) {
      var b = main.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
      ry = (u - 0.5) * 10; rx = (0.5 - v) * 8; gx = u * 100; gy = v * 100;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; main.style.setProperty('--rx', rx.toFixed(2) + 'deg'); main.style.setProperty('--ry', ry.toFixed(2) + 'deg'); main.style.setProperty('--gx', gx.toFixed(1) + '%'); main.style.setProperty('--gy', gy.toFixed(1) + '%'); main.classList.add('tilting'); });
    });
    main.addEventListener('pointerleave', function () { main.classList.remove('tilting'); main.style.setProperty('--rx', '0deg'); main.style.setProperty('--ry', '0deg'); });
  }

  /* ======================= HOME: the hall floor (Shop by game), CSS 3D ======================= */
  var WAR = { 'Warhammer 40k': 1, 'Warhammer AoS': 1, 'BattleTech': 1, 'Malediction': 1, 'StarCraft': 1, 'Necromunda': 1, 'Halo': 1 };
  function hallFloor() {
    var vp = $('#hf'), cam = $('#hfCam'), floor = $('#hfFloor');
    if (!vp) return;
    var counts = E.countBy('game'), next = {};
    V.upcoming().forEach(function (e) { var g = V.evGame(e); if (g && !next[g]) next[g] = e; });
    var games = Object.keys(counts).filter(function (g) { return g !== 'Other' && counts[g] > 0; });
    var cards = games.filter(function (g) { return !WAR[g]; }), wars = games.filter(function (g) { return WAR[g]; });
    /* tables with a night coming up first, then by stock */
    var order = function (a, b) { var na = next[a], nb = next[b]; return (na && nb ? na.start.localeCompare(nb.start) : na ? -1 : nb ? 1 : 0) || counts[b] - counts[a]; };
    cards.sort(order); wars.sort(order);
    var CT = { w: 230, d: 140, gx: 300, gy: 300 }, WT = { w: 300, d: 190, gx: 380, gy: 380 }, colsC = Math.ceil(cards.length / 3), colsW = Math.ceil(wars.length / 2);
    var cardW = colsC * CT.gx, warX = cardW + 120, FW = warX + colsW * WT.gx + 80, FH = 3 * CT.gy + 170;
    floor.style.width = FW + 'px'; floor.style.height = FH + 'px';
    var seed = function (i) { var x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
    function terrain(i, w, d) {
      var out = '', n = 4;
      for (var k = 0; k < n; k++) {
        var r = seed(i * 7 + k), bw = 30 + r * 36, bd = 22 + seed(i * 3 + k) * 22, bh = k % 2 ? 10 + r * 10 : 28 + r * 22;
        /* terrain stays in the front half and the left side, clear of the box and sign at the back right */
        var x = k < 2 ? 18 + k * (w * 0.26) + seed(k + i) * 20 : 18 + (k - 2) * (w * 0.42) + seed(k + i) * 30, y = k < 2 ? d * 0.14 + seed(i + k * 5) * 16 : d * 0.58 + seed(i + k * 5) * (d * 0.14);
        out += '<span class="blk' + (k % 2 ? ' hill' : '') + '" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--w:' + bw.toFixed(0) + 'px;--d:' + bd.toFixed(0) + 'px;--h:' + bh.toFixed(0) + 'px"><i class="bt"></i><i class="bf"></i><i class="bs"></i></span>';
      }
      return out;
    }
    function table(g, i, war) {
      var T = war ? WT : CT, cols = war ? colsW : colsC, c = i % cols, r = Math.floor(i / cols);
      var x = (war ? warX : 60) + c * T.gx + (r % 2 ? T.gx * 0.18 : 0), y = 70 + r * (war ? WT.gy : CT.gy) + (war ? 40 : 0);
      var cut = V.cutFor(g), nx = next[g], name = E.gameName(g) || g;
      var when = nx ? V.whenWord(nx) + ' ' + nx.time : '';
      var label = name + ', ' + counts[g] + ' items' + (nx ? ', next night ' + when + ', ' + nx.title : '');
      return '<a class="tb g' + (war ? ' war' : '') + '" href="' + V.L.shop({ game: [g] }) + '" style="left:' + x + 'px;top:' + y + 'px;--w:' + T.w + 'px;--d:' + T.d + 'px;--g:' + V.gc(g) + '" aria-label="' + esc(label) + '" data-x="' + (x + T.w / 2) + '" data-y="' + (y + T.d / 2) + '">' +
        '<span class="tb-top"><i class="tb-mat"></i>' + (war ? terrain(i + 3, T.w, T.d) : '<i class="tb-ring"></i>') + '</span><span class="tb-f"></span><span class="tb-s"></span>' +
        '<span class="tb-up">' + (cut ? '<img src="../assets/hero/' + cut.k + '.webp" alt="" width="' + Math.round(110 * cut.a) + '" height="110" loading="lazy" decoding="async" style="--a:' + cut.a + '">' : '') +
        '<b class="tb-sign"><span>' + esc(name) + '</span><small>' + (nx ? esc(when) : counts[g] + ' items') + '</small></b></span></a>';
    }
    floor.innerHTML = '<span class="hf-zone" style="left:60px;top:' + (FH - 64) + 'px">Card games</span><span class="hf-zone" style="left:' + warX + 'px;top:' + (FH - 64) + 'px">Tabletop and wargames</span>' +
      cards.map(function (g, i) { return table(g, i, false); }).join('') + wars.map(function (g, i) { return table(g, i, true); }).join('');

    /* pan: drag, flick, arrow keys, the two buttons; a focused table pans into view */
    var px = 0, py = 0, vx = 0, vy = 0, raf = 0, dragging = false, moved = 0, lx = 0, ly = 0, id = null;
    function bounds() { var w = vp.clientWidth; return { minX: Math.min(0, w - FW * scale() - 40), maxX: 0, minY: -FH * 0.32, maxY: 0 }; }
    function scale() { return innerWidth <= 700 ? 0.62 : innerWidth <= 1040 ? 0.8 : 1; }
    function apply() { var b = bounds(); px = clamp(px, b.minX, b.maxX); py = clamp(py, b.minY, b.maxY); cam.style.setProperty('--px', px.toFixed(1) + 'px'); cam.style.setProperty('--py', py.toFixed(1) + 'px'); $('#hfPrev').disabled = px >= b.maxX - 1; $('#hfNext').disabled = px <= b.minX + 1; }
    function loop() {
      raf = 0; if (dragging) return;
      vx *= 0.92; vy *= 0.92; px += vx; py += vy; apply();
      if (Math.abs(vx) + Math.abs(vy) > 0.3) raf = requestAnimationFrame(loop);
    }
    function to(x, y) {
      var x0 = px, y0 = py, t0 = performance.now(), b = bounds(); x = clamp(x, b.minX, b.maxX); y = clamp(y == null ? py : y, b.minY, b.maxY);
      if (RM) { px = x; py = y; apply(); return; }
      cancelAnimationFrame(raf); raf = 0; vx = vy = 0;
      (function step(t) { var k = Math.min(1, (t - t0) / 420), e = ease(k); px = x0 + (x - x0) * e; py = y0 + (y - y0) * e; apply(); if (k < 1) requestAnimationFrame(step); })(t0);
    }
    vp.style.touchAction = 'pan-y';
    vp.addEventListener('pointerdown', function (e) { if (e.button) return; id = e.pointerId; dragging = true; moved = 0; lx = e.clientX; ly = e.clientY; vx = vy = 0; vp.classList.add('drag'); });
    vp.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== id) return;
      var dx = e.clientX - lx, dy = e.clientY - ly;
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) && moved < 6) { dragging = false; vp.classList.remove('drag'); return; }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && !vp.hasPointerCapture(e.pointerId)) { try { vp.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
      px += dx; py += dy * 1.4; vx = dx; vy = dy * 1.4; lx = e.clientX; ly = e.clientY; apply();
    });
    function end(e) { if (e.pointerId !== id) return; dragging = false; id = null; vp.classList.remove('drag'); if (!RM && !raf) raf = requestAnimationFrame(loop); }
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    vp.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
    vp.addEventListener('keydown', function (e) {
      var step = vp.clientWidth * 0.5;
      if (e.key === 'ArrowRight') to(px - step); else if (e.key === 'ArrowLeft') to(px + step);
      else if (e.key === 'ArrowDown') to(px, py - 120); else if (e.key === 'ArrowUp') to(px, py + 120);
      else if (e.key === 'Home') to(0, 0); else if (e.key === 'End') to(-1e6); else return;
      e.preventDefault();
    });
    $('#hfPrev').onclick = function () { to(px + vp.clientWidth * 0.6); };
    $('#hfNext').onclick = function () { to(px - vp.clientWidth * 0.6); };
    floor.addEventListener('focusin', function (e) {
      var a = e.target.closest('.tb'); if (!a) return;
      var s = scale(), cx = +a.getAttribute('data-x') * s; to(vp.clientWidth / 2 - cx, null);
    });
    addEventListener('resize', function () { apply(); });
    vp.tabIndex = 0;
    apply();
  }

  /* ======================= GRIDS: tilt with glare, singles turn over, sealed show a side ======================= */
  function grids() {
    if (V.FINE && !RM) {
      var cur = null, raf = 0, ev = null;
      document.addEventListener('pointermove', function (e) {
        var im = e.target.closest && e.target.closest('.pc .im');
        if (cur && cur !== im) { cur.classList.remove('tlt'); cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry'); }
        cur = im; if (!im) return; ev = e;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; if (!cur) return;
          var b = cur.getBoundingClientRect(), u = (ev.clientX - b.left) / b.width, v = (ev.clientY - b.top) / b.height;
          cur.style.setProperty('--rx', ((0.5 - v) * 10).toFixed(2) + 'deg'); cur.style.setProperty('--ry', ((u - 0.5) * 12).toFixed(2) + 'deg');
          cur.style.setProperty('--gx', (u * 100).toFixed(1) + '%'); cur.style.setProperty('--gy', (v * 100).toFixed(1) + '%'); cur.classList.add('tlt');
        });
      }, { passive: true });
    }
    /* touch: a long press turns a single over */
    var lp = 0;
    document.addEventListener('touchstart', function (e) {
      var im = e.target.closest && e.target.closest('.pc .im'); if (!im || !im.querySelector('img.b')) return;
      lp = setTimeout(function () { im.classList.toggle('flip'); im.dataset.lp = 1; }, 450);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(lp); }, { passive: true }); });
    document.addEventListener('click', function (e) { var im = e.target.closest && e.target.closest('.pc .im'); if (im && im.dataset.lp) { e.preventDefault(); delete im.dataset.lp; } }, true);
    /* add from a grid: the photo arcs into the tote in the header */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-add]'); if (!b || b.disabled || b.dataset.busy) return;
      var pc = b.closest('.pc'), im = pc && pc.querySelector('.im img.a');
      if (im) M.fly(im.currentSrc || im.src, pc.querySelector('.im'), $('#cartBtn'), { lift: -120, endScale: 0.12 }).then(bump); else bump();
    }, true);
  }

  /* ======================= SELL: a trade binder that fills a page per kind ======================= */
  function sellBinder() {
    var box = $('#skinds'), pages = $('#bdPages'); if (!box || !pages) return;
    var pick = function (type, n) {
      var l = E.all.filter(function (p) { return p.type === type && p.imgs[0]; }), out = [], seen = {};
      for (var i = 0; i < l.length && out.length < n; i += Math.max(1, Math.floor(l.length / (n * 2)))) { var k = E.lineKey(l[i]); if (!seen[k]) { seen[k] = 1; out.push(l[i]); } }
      return out;
    };
    var KIND = { Singles: { t: 'Singles', n: 9 }, Graded: { t: 'Graded', n: 4 }, Sealed: { t: 'Sealed', n: 4 } };
    function page(k) {
      var d = KIND[k], items = pick(d.t, d.n);
      return '<div class="bd-page k-' + k.toLowerCase() + '" data-k="' + k + '"><b class="bd-tab">' + k + '</b><div class="bd-grid">' +
        items.map(function (p, i) { return '<span class="pk" style="--i:' + i + '"><img src="' + E.img(p.imgs[0], E.size(k === 'Singles' ? 260 : 160)) + '" alt="" loading="lazy" decoding="async"></span>'; }).join('') + '</div></div>';
    }
    function sync() {
      var on = $$('input:checked', box).map(function (i) { return i.value; });
      $$('.bd-page', pages).forEach(function (pg) { if (on.indexOf(pg.getAttribute('data-k')) < 0) { pg.classList.add('out'); setTimeout(function () { if (pg.classList.contains('out')) pg.remove(); }, RM ? 0 : 450); } });
      on.forEach(function (k, i) {
        var pg = $('.bd-page[data-k="' + k + '"]', pages);
        if (!pg) { pages.insertAdjacentHTML('beforeend', page(k)); pg = pages.lastElementChild; requestAnimationFrame(function () { requestAnimationFrame(function () { pg.classList.add('in'); }); }); }
        else pg.classList.remove('out');
        pg.style.setProperty('--n', i);
      });
      $('#binder').classList.toggle('has', on.length > 0);
    }
    box.addEventListener('change', sync);
    var csv = $('#csv'); if (csv) csv.addEventListener('change', function () { $('#binder').classList.toggle('list', !!csv.files.length); });
  }

  /* ======================= EVENTS: the week as a row of numbered tables ======================= */
  function eventTables() {
    var row = $('#tbrow'); if (!row) return;
    var days = []; for (var i = 0; i < 7; i++) days.push(E.addDays(V.TODAY, i));
    row.innerHTML = days.map(function (d, i) {
      var evs = E.events(d, d).filter(function (e) { return !(e.day === V.TODAY && e.endMin <= +E.nowISO().slice(11, 13) * 60); }), o = V.dObj(d);
      return '<li class="wt' + (evs.length ? '' : ' wt-empty') + '"><span class="wt-n" aria-hidden="true">' + (i + 1) + '</span><h3 class="wt-d">' + (i === 0 ? 'Today, ' : '') + V.DOW[o.getDay()] + ' ' + V.MON[o.getMonth()] + ' ' + o.getDate() + '</h3>' +
        '<div class="wt-top">' + (evs.length ? evs.map(function (e) {
          var g = V.gc(V.evName(e));
          return '<div class="ec" style="--g:' + g + '"><button type="button" class="ec-in" aria-expanded="false" aria-label="' + esc(V.evName(e) + ', ' + e.title + ', ' + e.time + '. Turn the card over') + '">' +
            '<span class="ec-f"><i>' + esc(V.evName(e)) + '</i><b>' + esc(e.time) + '</b><span>' + esc(e.title) + '</span></span>' +
            '<span class="ec-b"><b>' + esc(e.title) + '</b><span>' + esc(V.timeRange(e)) + '</span></span></button>' +
            '<div class="ec-acts"><a href="' + V.MELEE + '" target="_blank" rel="noopener">Sign up on melee.gg</a><button type="button" data-ics="' + esc(V.evId(e)) + '">Add to calendar</button></div></div>';
        }).join('') : '<p class="wt-none">No events on the calendar</p>') + '</div></li>';
    }).join('');
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.ec-in'); if (!b) return;
      var c = b.parentNode, open = !c.classList.contains('on'); c.classList.toggle('on', open); b.setAttribute('aria-expanded', open);
    });
  }

  if (PAGE === 'home') { hero(); hallFloor(); }
  grids();
  if (PAGE === 'sell') sellBinder();
  if (PAGE === 'events') eventTables();
  if (PAGE === 'product') product();
  window.V3H = { Tweens: Tweens, cv: cv, rr: rr, ring: ring, wrap: wrap, cardFront: cardFront, cardBack: cardBack, playmat: playmat, noteText: noteText };
})();
