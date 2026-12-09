/* Elite 4 3D kit (window.E4M). Shared geometry, controls and loops only: no look.
   Each version builds and styles its own scene with these parts.
   Needs engine.js (E4.three, E4.asset). three.js loads only when a page calls E4M.ready(). */
(function () {
  'use strict';
  var E4 = window.E4;
  var M = {};
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  M.reduce = reduce;
  M.coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  /* ---------- data: which products have a 3D model ---------- */
  var listP = null;
  M.list = function () {
    if (!listP) listP = fetch(E4.asset + 'models/models.json').then(function (r) { return r.json(); }).then(function (o) {
      return Object.keys(o).map(function (k) { var m = o[k]; m.key = k; m.p = E4.get(m.handle) || null; return m; });
    }).catch(function () { return []; });
    return listP;
  };
  /* THREE + the model list, or THREE = null when WebGL is missing */
  M.ready = function () { return Promise.all([E4.three(), M.list()]).then(function (a) { return { T: a[0], list: a[1] }; }); };
  M.forHandle = function (list, h) { for (var i = 0; i < list.length; i++) if (list[i].handle === h) return list[i]; return null; };

  /* ---------- stage: renderer + camera + a loop that sleeps ---------- */
  M.stage = function (T, host, o) {
    o = o || {};
    var r = new T.WebGLRenderer({ antialias: true, alpha: o.alpha !== false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = o.tone === false ? T.NoToneMapping : T.ACESFilmicToneMapping;
    r.toneMappingExposure = o.exposure || 1;
    if (o.shadows) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; }
    var cv = r.domElement; cv.className = 'e4m-canvas'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var scene = new T.Scene();
    var cam = new T.PerspectiveCamera(o.fov || 32, 1, 0.1, 200);
    var fns = [], until = 0, raf = 0, seen = true, last = 0, W = 0, H = 0;
    function size() {
      var b = host.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height);
      r.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cam.aspect = W / H; cam.updateProjectionMatrix(); if (st.onResize) st.onResize(W, H); wake(60);
    }
    function frame(t) {
      raf = 0; var dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
      var busy = false;
      for (var i = 0; i < fns.length; i++) if (fns[i](dt, t) === true) busy = true;
      r.render(scene, cam);
      if ((busy || performance.now() < until) && seen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake(ms) {
      until = Math.max(until, performance.now() + (ms || 200));
      if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame);
    }
    var io = new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) wake(120); }, { rootMargin: '80px' });
    io.observe(host);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(120); });
    var ro = new ResizeObserver(size); ro.observe(host);
    var ray = new T.Raycaster(), v2 = new T.Vector2();
    var st = {
      T: T, renderer: r, scene: scene, camera: cam, canvas: cv, host: host,
      onFrame: function (fn) { fns.push(fn); wake(100); },
      wake: wake,
      size: function () { return { w: W, h: H }; },
      /* objects under a pointer event (client coords) */
      pick: function (e, objs) {
        var b = cv.getBoundingClientRect();
        v2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        ray.setFromCamera(v2, cam); return ray.intersectObjects(objs, true);
      },
      /* screen position (CSS px inside host) of a 3D point */
      project: function (p) { var q = p.clone().project(cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; },
      dispose: function () { io.disconnect(); ro.disconnect(); r.dispose(); cv.remove(); }
    };
    size();
    return st;
  };

  /* ---------- textures ---------- */
  var cache = {};
  M.tex = function (T, url, st) {
    if (cache[url]) return cache[url];
    var t = new T.TextureLoader().load(url, function () { if (st) st.wake(150); });
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    return (cache[url] = t);
  };
  function mat(T, map, o) {
    o = o || {};
    return new T.MeshStandardMaterial({ map: map, color: o.tint || 0xffffff, roughness: o.rough == null ? 0.42 : o.rough, metalness: 0, transparent: !!o.cut, alphaTest: o.cut ? 0.5 : 0, side: o.side || T.FrontSide });
  }

  /* ---------- a sealed box: real front and side art, sampled top and back ---------- */
  M.box = function (T, m, height, st) {
    var base = E4.asset + 'models/';
    var s = height / m.h, w = m.w * s, h = height, d = m.d * s;
    var F = M.tex(T, base + m.front, st), S = M.tex(T, base + m.side, st), TP = M.tex(T, base + m.top, st), B = M.tex(T, base + m.back, st);
    var real = mat(T, S), other = mat(T, S, { tint: 0x9a9a9a });
    /* BoxGeometry faces: +x, -x, +y, -y, +z, -z */
    var mats = [m.sideAt === 'right' ? real : other, m.sideAt === 'left' ? real : other, mat(T, TP), mat(T, B), mat(T, F, { rough: 0.32 }), mat(T, B)];
    var mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mats);
    mesh.castShadow = true; mesh.receiveShadow = false;
    var g = new T.Group(); mesh.position.y = h / 2; g.add(mesh);
    g.userData = { model: m, w: w, h: h, d: d, kind: 'box' };
    return g;
  };

  /* ---------- an open display box: its cut-out, layered for thickness ---------- */
  M.standee = function (T, m, height, st, layers) {
    var s = height / m.h, w = m.w * s, h = height, n = layers || 7, dep = Math.min(w, h) * 0.18;
    var map = M.tex(T, E4.asset + m.img.replace(/^\.\.\//, ''), st);
    var g = new T.Group(), geo = new T.PlaneGeometry(w, h);
    for (var i = 0; i < n; i++) {
      var k = i / (n - 1), sh = 1 - k * 0.72;
      var me = new T.Mesh(geo, mat(T, map, { cut: true, tint: new T.Color(sh, sh, sh), rough: i ? 0.8 : 0.34 }));
      me.position.set(0, h / 2, dep / 2 - k * dep); me.castShadow = i === 0; g.add(me);
    }
    var back = new T.Mesh(geo, mat(T, map, { cut: true, tint: 0x2a2f45, rough: 0.9 }));
    back.position.set(0, h / 2, -dep / 2 - 0.001); back.rotation.y = Math.PI; g.add(back);
    g.userData = { model: m, w: w, h: h, d: dep, kind: 'standee', yawMax: 0.62 };
    return g;
  };
  M.product = function (T, m, height, st) { return m.kind === 'box' ? M.box(T, m, height, st) : M.standee(T, m, height, st); };

  /* ---------- a single card: two photos, rounded, optional foil ---------- */
  var cornerTex = null;
  function corners(T) {
    if (cornerTex) return cornerTex;
    var c = document.createElement('canvas'); c.width = 252; c.height = 352;
    var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 252, 352); x.fillStyle = '#fff';
    var rr = 12; x.beginPath(); x.moveTo(rr, 0); x.arcTo(252, 0, 252, 352, rr); x.arcTo(252, 352, 0, 352, rr); x.arcTo(0, 352, 0, 0, rr); x.arcTo(0, 0, 252, 0, rr); x.fill();
    cornerTex = new T.CanvasTexture(c); return cornerTex;
  }
  M.card = function (T, front, back, height, o, st) {
    o = o || {};
    var h = height, w = h * (o.ratio || 63 / 88), t = h * 0.008, g = new T.Group();
    var geo = new T.PlaneGeometry(w, h), am = corners(T);
    function face(url, flip) {
      var mt = new T.MeshPhysicalMaterial({ map: url ? M.tex(T, url, st) : null, color: url ? 0xffffff : 0x1b2350, alphaMap: am, alphaTest: 0.5, roughness: o.foil ? 0.28 : 0.5, metalness: o.foil ? 0.25 : 0, clearcoat: 0.6, clearcoatRoughness: 0.25, iridescence: o.foil ? 0.9 : 0, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 620] });
      var me = new T.Mesh(geo, mt); me.position.z = flip ? -t / 2 : t / 2; if (flip) me.rotation.y = Math.PI; me.castShadow = !flip; return me;
    }
    g.add(face(front, false)); g.add(face(back, true));
    var edge = new T.Mesh(new T.BoxGeometry(w * 0.985, h * 0.99, t * 0.96), new T.MeshStandardMaterial({ color: 0xe9e9ee, roughness: 0.7 }));
    g.add(edge);
    g.userData = { w: w, h: h, d: t, kind: 'card' };
    return g;
  };

  /* ---------- a card face from a store photo ----------
     The store's single photos show the card in a bag on a stand, label above, beige wall behind.
     cardFace loads the photo large (CDN width), finds the card by colour against the wall, and
     returns a promise of a canvas texture cropped to the card. Scans that already fill the frame pass through. */
  M.cardFace = function (T, path, st, px) {
    var url = E4.img(path, px || 1400);
    return new Promise(function (res) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        var W = 180, H = Math.round(W * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
        var d; try { d = x.getImageData(0, 0, W, H).data; } catch (e) { return res(null); }
        var bg = [0, 0, 0], n = 0;
        [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3]].forEach(function (q) { var i = (q[1] * W + q[0]) * 4; bg[0] += d[i]; bg[1] += d[i + 1]; bg[2] += d[i + 2]; n++; });
        bg = bg.map(function (v) { return v / n; });
        var rows = new Array(H).fill(0), cols = new Array(W).fill(0), cnt = 0;
        for (var yy = 0; yy < H; yy++) for (var xx = 0; xx < W; xx++) {
          var i = (yy * W + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
          var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
          var dist = Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]);
          if (sat > 0.3 && dist > 60) { cnt++; rows[yy]++; cols[xx]++; }
        }
        /* dense rows and columns only: drops stray reflections and the stand */
        var rmax = Math.max.apply(null, rows), cmax = Math.max.apply(null, cols);
        var first = function (a, lim) { for (var k = 0; k < a.length; k++) if (a[k] > lim) return k; return 0; };
        var lastI = function (a, lim) { for (var k = a.length - 1; k >= 0; k--) if (a[k] > lim) return k; return a.length - 1; };
        var minY = first(rows, rmax * 0.22), maxY = lastI(rows, rmax * 0.22), minX = first(cols, cmax * 0.22), maxX = lastI(cols, cmax * 0.22);
        var bw = maxX - minX + 1, bh = maxY - minY + 1;
        var full = !cnt || bw > W * 0.86 || bh > H * 0.9 || bw < W * 0.12;
        var k2 = im.naturalWidth / W, want = 63 / 88;
        var cx = (minX + bw / 2) * k2, cy = (minY + bh / 2) * k2, sw = bw * k2 * 1.04, sh = bh * k2 * 1.03;
        /* grow the box to the 63 x 88 card shape around its centre */
        if (sw / sh > want) sh = sw / want; else sw = sh * want;
        var sx = cx - sw / 2, sy = cy - sh / 2;
        if (full) { sx = 0; sy = 0; sw = im.naturalWidth; sh = im.naturalHeight; if (sw / sh > want) { var nw = sh * want; sx = (sw - nw) / 2; sw = nw; } else { var nh = sw / want; sy = (sh - nh) / 2; sh = nh; } }
        var out = document.createElement('canvas'); out.width = Math.round(Math.min(sw, 1024)); out.height = Math.round(out.width / want);
        out.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, out.width, out.height);
        var t = new T.CanvasTexture(out); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
        t.userData = { srcW: sw, cropped: !full }; if (st) st.wake(150);
        res(t);
      };
      im.onerror = function () { res(null); };
      im.src = url;
    });
  };
  /* card with faces from store photos (front, optional back); texture maps fill in when ready */
  M.storeCard = function (T, frontPath, backPath, height, o, st) {
    var g = M.card(T, null, null, height, o, st);
    var faces = g.children.filter(function (c) { return c.material && c.material.alphaMap; });
    [[frontPath, 0], [backPath, 1]].forEach(function (a) {
      if (!a[0]) return;
      M.cardFace(T, a[0], st).then(function (t) { if (!t) return; var m = faces[a[1]].material; m.map = t; m.color.set(0xffffff); m.needsUpdate = true; if (st) st.wake(200); });
    });
    return g;
  };

  /* ---------- drag / flick / keys to turn something ---------- */
  M.orbit = function (el, o) {
    o = o || {};
    var s = { yaw: o.yaw || 0, pitch: o.pitch || 0, vy: 0, vp: 0, dragging: false, moved: 0, target: null };
    var yMin = o.yawMin == null ? -Infinity : o.yawMin, yMax = o.yawMax == null ? Infinity : o.yawMax;
    var pMin = o.pitchMin == null ? -0.35 : o.pitchMin, pMax = o.pitchMax == null ? 0.5 : o.pitchMax;
    var sp = o.speed || 0.008, lx = 0, ly = 0, lt = 0, id = null;
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return; id = e.pointerId; s.dragging = true; s.moved = 0; s.target = null;
      lx = e.clientX; ly = e.clientY; lt = performance.now(); s.vy = s.vp = 0;
      if (o.onStart) o.onStart(e);
    });
    el.addEventListener('pointermove', function (e) {
      if (!s.dragging || e.pointerId !== id) { if (o.onHover) o.onHover(e); return; }
      var dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(), dt = Math.max(8, now - lt);
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) && s.moved < 6) return; /* let the page scroll */
      s.moved += Math.abs(dx) + Math.abs(dy);
      if (s.moved > 6 && el.setPointerCapture && !el.hasPointerCapture(e.pointerId)) { try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
      s.yaw = clamp(s.yaw + dx * sp, yMin, yMax);
      if (!o.yawOnly) s.pitch = clamp(s.pitch + dy * sp * 0.6, pMin, pMax);
      s.vy = dx * sp / dt * 16; s.vp = o.yawOnly ? 0 : dy * sp * 0.6 / dt * 16;
      lx = e.clientX; ly = e.clientY; lt = now;
      if (o.onChange) o.onChange();
    });
    function end(e) { if (e.pointerId !== id) return; s.dragging = false; id = null; if (reduce) s.vy = s.vp = 0; if (o.onEnd) o.onEnd(e); if (o.onChange) o.onChange(); }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    /* a click right after a drag is not a click */
    el.addEventListener('click', function (e) { if (s.moved > 6) { e.stopImmediatePropagation(); e.preventDefault(); s.moved = 0; } }, true);
    el.addEventListener('keydown', function (e) {
      var k = e.key, step = o.keyStep || 0.35;
      if (k === 'ArrowLeft') s.target = clamp((s.target == null ? s.yaw : s.target) - step, yMin, yMax);
      else if (k === 'ArrowRight') s.target = clamp((s.target == null ? s.yaw : s.target) + step, yMin, yMax);
      else if (k === 'ArrowUp' && !o.yawOnly) s.pitch = clamp(s.pitch - 0.12, pMin, pMax);
      else if (k === 'ArrowDown' && !o.yawOnly) s.pitch = clamp(s.pitch + 0.12, pMin, pMax);
      else return;
      e.preventDefault(); if (reduce && s.target != null) { s.yaw = s.target; s.target = null; } if (o.onChange) o.onChange();
    });
    /* call each frame; returns true while still moving */
    s.update = function (dt) {
      if (s.dragging) return true;
      if (s.target != null) {
        var d = s.target - s.yaw; s.yaw += d * Math.min(1, dt * 9);
        if (Math.abs(d) < 0.002) { s.yaw = s.target; s.target = null; return false; } return true;
      }
      if (Math.abs(s.vy) < 0.0004 && Math.abs(s.vp) < 0.0004) {
        if (o.snap) { var t = o.snap(s.yaw); if (t != null && Math.abs(t - s.yaw) > 0.002) { s.target = t; return true; } }
        return false;
      }
      s.yaw = clamp(s.yaw + s.vy, yMin, yMax); s.pitch = clamp(s.pitch + s.vp, pMin, pMax);
      var f = Math.pow(o.friction || 0.9, dt * 60); s.vy *= f; s.vp *= f; return true;
    };
    s.to = function (y) { s.vy = s.vp = 0; if (reduce) s.yaw = y; else s.target = y; if (o.onChange) o.onChange(); };
    return s;
  };

  /* ---------- physical add to cart: a picture flies from a spot into a target ---------- */
  M.fly = function (src, from, toEl, o) {
    o = o || {};
    if (!toEl || !src) return Promise.resolve();
    var t = toEl.getBoundingClientRect(), f = from.getBoundingClientRect ? from.getBoundingClientRect() : from;
    var im = document.createElement('img'); im.src = src; im.alt = ''; im.className = 'e4m-fly' + (o.cls ? ' ' + o.cls : '');
    var w = Math.min(f.width, 220), h = f.height * (w / f.width);
    im.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;left:0;top:0;object-fit:contain;width:' + w + 'px;height:' + h + 'px;will-change:transform';
    document.body.appendChild(im);
    var x0 = f.left + (f.width - w) / 2, y0 = f.top + (f.height - h) / 2, x1 = t.left + t.width / 2 - w / 2, y1 = t.top + t.height / 2 - h / 2;
    var lift = o.lift == null ? -120 : o.lift, end = o.endScale || 0.12;
    if (reduce || !im.animate) { im.remove(); return Promise.resolve(); }
    var a = im.animate([
      { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1) rotate(0deg)', opacity: 1 },
      { transform: 'translate(' + (x0 + (x1 - x0) * 0.45) + 'px,' + (Math.min(y0, y1) + lift) + 'px) scale(' + (0.55 + end / 2) + ') rotate(' + (o.spin || -8) + 'deg)', opacity: 1, offset: 0.5 },
      { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + end + ') rotate(' + (o.spin || -8) * 2 + 'deg)', opacity: 0.4 }
    ], { duration: o.ms || 720, easing: 'cubic-bezier(.45,.05,.4,1)' });
    return a.finished.then(function () { im.remove(); }, function () { im.remove(); });
  };

  window.E4M = M;
})();
