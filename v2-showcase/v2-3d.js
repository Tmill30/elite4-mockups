/* V2 "Showcase", depth round: the hands-on glass cases.
   - home: the glass counter (hero) and the case aisle (Shop by game) share ONE WebGL context;
     the canvas moves to whichever of the two is on screen, the other shows its still.
   - product: the turntable case (sealed box models, singles as cards).
   Needs engine.js (E4), models.js (E4M) and v2.js (window.V2). three.js loads only when a scene nears the screen. */
(function () {
  'use strict';
  var E = window.E4, M = window.E4M, V = window.V2;
  if (!E || !M || !V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = E.esc, money = E.money, RM = M.reduce, PAGE = document.body.getAttribute('data-page');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var seg = function (t, a, b) { return ease((t - a) / (b - a)); };
  var CYAN = 0x6BDFF3, VIOLET = 0x9410F9;
  var STILL = new URLSearchParams(location.search).get('still');
  var X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>';

  /* ---------- one renderer, several views ---------- */
  function Engine(T) {
    var r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!STILL });
    r.setPixelRatio(STILL ? 2 : Math.min(2, window.devicePixelRatio || 1));
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    var cv = r.domElement; cv.className = 'gl-cv'; cv.setAttribute('aria-hidden', 'true');
    var views = [], cur = null, raf = 0, until = 0, last = 0, W = 1, H = 1;
    var en = { T: T, renderer: r, canvas: cv, frames: 0 };
    function size() {
      if (!cur) return;
      var b = cur.host.getBoundingClientRect(); W = Math.max(1, Math.round(b.width)); H = Math.max(1, Math.round(b.height));
      r.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cur.cam.aspect = W / H; if (cur.resize) cur.resize(W, H); cur.cam.updateProjectionMatrix(); wake(80);
    }
    function frame(t) {
      raf = 0; var dt = last ? clamp((t - last) / 1000, 0.008, 0.05) : 0.016; last = t;
      if (!cur) return;
      var busy = cur.frame(dt, t) === true;
      r.render(cur.scene, cur.cam); en.frames++;
      if (cur.after) cur.after();
      if (!cur.shown && cur.ready) { cur.shown = true; cur.host.classList.add('gl-on'); }
      if ((busy || performance.now() < until) && cur.seen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
    }
    function wake(ms) { until = Math.max(until, performance.now() + (ms || 200)); if (!raf && cur && cur.seen && !document.hidden) raf = requestAnimationFrame(frame); }
    function pickView() {
      var best = null;
      views.forEach(function (v) { if (v.seen && v.live() && (!best || v.ratio > best.ratio)) best = v; });
      if (best && best !== cur) use(best);
    }
    function use(v) {
      if (cur) { cur.host.classList.remove('gl-on'); cur.shown = false; if (cur.off) cur.off(); }
      cur = v; v.host.appendChild(cv); size(); if (v.on) v.on(); wake(400);
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var v = e.target.__view; v.seen = e.isIntersecting; v.ratio = e.intersectionRatio; });
      pickView(); if (cur && cur.seen) wake(150);
    }, { rootMargin: '120px 0px', threshold: [0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
    var ro = new ResizeObserver(function (es) { es.forEach(function (e) { if (e.target.__view === cur) size(); }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(150); });
    en.add = function (v) { v.seen = false; v.ratio = 0; v.live = v.live || function () { return true; }; v.host.__view = v; views.push(v); io.observe(v.host); ro.observe(v.host); };
    en.recheck = pickView;
    en.wake = wake;
    en.is = function (v) { return cur === v; };
    en.size = function () { return { w: W, h: H }; };
    var ray = new T.Raycaster(), v2 = new T.Vector2();
    en.pick = function (e, objs) {
      var b = cv.getBoundingClientRect();
      v2.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(v2, cur.cam); return ray.intersectObjects(objs, true);
    };
    en.project = function (p) { var q = p.clone().project(cur.cam); return { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, z: q.z }; };
    /* textures report in through the default manager, so the first shown frame waits for them */
    en.loaded = function (scene) {
      return new Promise(function (res) {
        var t0 = performance.now();
        (function poll() {
          var wait = false;
          scene.traverse(function (o) { [].concat(o.material || []).forEach(function (m) { var i = m.map && m.map.image; if (m.map && (!i || (i.tagName === 'IMG' && !(i.complete && i.naturalWidth)))) wait = true; }); });
          if (!wait || performance.now() - t0 > 6000) { res(); wake(200); } else setTimeout(poll, 120);
        })();
      });
    };
    return en;
  }

  /* ---------- painted textures (baked light, reflections, the bag) ---------- */
  function canvasTex(T, w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  var TX = {};
  function texRadial(T, inner, outer, key) {
    return TX[key] || (TX[key] = canvasTex(T, 256, 256, function (x, w, h) {
      var g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, inner); g.addColorStop(1, outer);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }));
  }
  function texBackWall(T) {
    return TX.back || (TX.back = canvasTex(T, 512, 512, function (x, w, h) {
      var g = x.createRadialGradient(w * 0.5, h * 0.18, 10, w * 0.5, h * 0.4, w * 0.8);
      g.addColorStop(0, '#8a1cf2'); g.addColorStop(0.42, '#3f0fa3'); g.addColorStop(1, '#0b1040');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.012 + (i % 3) * 0.006) + ')'; x.fillRect(0, i * 20, w, 1); }
    }));
  }
  /* baked reflection on glass: soft diagonal streaks and a bright top edge */
  function texGlass(T) {
    return TX.glass || (TX.glass = canvasTex(T, 512, 512, function (x, w, h) {
      var s = function (x0, wd, a) { var g = x.createLinearGradient(x0, 0, x0 + wd, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(225,240,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.transform(1, 0, -0.45, 1, 0, 0); x.fillStyle = g; x.fillRect(x0, 0, wd, h); x.restore(); };
      s(w * 0.22, w * 0.16, 0.15); s(w * 0.46, w * 0.05, 0.11); s(w * 0.9, w * 0.22, 0.07);
      var t = x.createLinearGradient(0, 0, 0, 14); t.addColorStop(0, 'rgba(255,255,255,.32)'); t.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = t; x.fillRect(0, 0, w, 14);
    }));
  }
  /* the store bag: navy paper, the logo printed on the front */
  function texBag(T, wake) {
    if (TX.bag) return TX.bag;
    var t = canvasTex(T, 512, 640, function () {}), img = new Image();
    var paint = function () {
      var c = t.image, x = c.getContext('2d'), w = c.width, h = c.height;
      x.fillStyle = '#0d1a52'; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.05)'; for (var i = 0; i < w; i += 9) x.fillRect(i, 0, 1, h);
      x.fillStyle = '#6BDFF3'; x.fillRect(0, h - 30, w, 6);
      var lw = w * 0.56, lh = img.naturalWidth ? lw * img.naturalHeight / img.naturalWidth : lw * 0.6;
      if (img.naturalWidth) x.drawImage(img, (w - lw) / 2, h * 0.26, lw, lh);
      x.fillStyle = '#fff'; x.font = '700 46px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('Elite 4', w / 2, h * 0.26 + lh + 56);
      t.needsUpdate = true; if (wake) wake(100);
    };
    img.onload = paint; img.src = E.asset + 'logo-crop.png'; paint();
    return (TX.bag = t);
  }
  function basic(T, o) { return new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, toneMapped: false }, o)); }

  /* ---------- a glass case bay: back wall, glass shelf, LED strips, light pools ---------- */
  function caseBay(T, w, h, d, o) {
    o = o || {};
    var g = new T.Group(), frame = new T.MeshStandardMaterial({ color: 0x0c1440, roughness: 0.35, metalness: 0.6 });
    var back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texBackWall(T), toneMapped: false }));
    back.position.set(0, h / 2, -d / 2); g.add(back);
    var flo = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: 0x141c55, roughness: 0.25, metalness: 0.2 }));
    flo.rotation.x = -Math.PI / 2; flo.position.y = 0.002; g.add(flo);
    var pool = function (y) { var m = new T.Mesh(new T.PlaneGeometry(w * 0.96, d * 0.95), basic(T, { map: texRadial(T, 'rgba(107,223,243,.4)', 'rgba(107,223,243,0)', 'pool'), blending: 2 })); m.rotation.x = -Math.PI / 2; m.position.y = y + 0.005; g.add(m); };
    pool(0);
    [-1, 1].forEach(function (s) {
      var post = new T.Mesh(new T.BoxGeometry(0.018, h, 0.018), frame); post.position.set(s * w / 2, h / 2, d / 2); g.add(post);
      if (o.walls !== false) { var wall = new T.Mesh(new T.PlaneGeometry(d, h), basic(T, { color: 0x8fb6ff, opacity: 0.07, side: T.DoubleSide })); wall.rotation.y = Math.PI / 2; wall.position.set(s * w / 2, h / 2, 0); g.add(wall); }
    });
    var ledM = new T.MeshBasicMaterial({ color: CYAN, toneMapped: false });
    (o.shelfY || []).forEach(function (y) {
      var sh = new T.Mesh(new T.BoxGeometry(w * 0.98, 0.008, d * 0.96), new T.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 }));
      sh.position.set(0, y, 0); g.add(sh);
      var edge = new T.Mesh(new T.BoxGeometry(w * 0.98, 0.006, 0.006), ledM); edge.position.set(0, y - 0.008, d * 0.47); g.add(edge);
      pool(y);
    });
    var led = new T.Mesh(new T.BoxGeometry(w * 0.98, 0.01, 0.012), ledM); led.position.set(0, h - 0.012, d / 2 - 0.02); g.add(led);
    var glow = new T.Mesh(new T.PlaneGeometry(w * 1.05, 0.16), basic(T, { map: texRadial(T, 'rgba(107,223,243,.55)', 'rgba(107,223,243,0)', 'glow'), blending: 2 })); glow.position.set(0, h - 0.02, d / 2 - 0.03); g.add(glow);
    [d / 2, -d / 2].forEach(function (z) { var rail = new T.Mesh(new T.BoxGeometry(w, 0.016, 0.02), frame); rail.position.set(0, h, z); g.add(rail); });
    g.userData = { glow: glow };
    return g;
  }
  function glassPane(T, w, h, op) {
    var g = new T.Group();
    var tint = new T.Mesh(new T.PlaneGeometry(w, h), basic(T, { color: 0x9fd8ff, opacity: 0.045 })); tint.position.z = -0.001; g.add(tint);
    var m = new T.Mesh(new T.PlaneGeometry(w, h), basic(T, { map: texGlass(T), opacity: op == null ? 1 : op })); g.add(m);
    g.userData.refl = m;
    return g;
  }
  function contactShadow(T, w, d) {
    var m = new T.Mesh(new T.PlaneGeometry(w, d), basic(T, { map: texRadial(T, 'rgba(0,0,10,.75)', 'rgba(0,0,10,0)', 'shadow') }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.006; return m;
  }
  function bagModel(T, wake, k) {
    k = k || 1;
    var w = 0.2 * k, h = 0.24 * k, d = 0.1 * k, g = new T.Group();
    var paper = new T.MeshStandardMaterial({ map: texBag(T, wake), roughness: 0.75 });
    var side = new T.MeshStandardMaterial({ color: 0x0b1648, roughness: 0.8 });
    var none = new T.MeshBasicMaterial({ visible: false });
    var body = new T.Mesh(new T.BoxGeometry(w, h, d), [side, side, none, side, paper, paper]); body.position.y = h / 2; g.add(body);
    var inner = new T.Mesh(new T.PlaneGeometry(w * 0.98, d * 0.96), new T.MeshBasicMaterial({ color: 0x02061c })); inner.rotation.x = -Math.PI / 2; inner.position.y = h - 0.03 * k; g.add(inner);
    var hm = new T.MeshStandardMaterial({ color: 0x6BDFF3, roughness: 0.5, emissive: 0x1b5a68 });
    [-1, 1].forEach(function (s) { var hd = new T.Mesh(new T.TorusGeometry(0.045 * k, 0.004 * k, 6, 20, Math.PI), hm); hd.position.set(0, h, s * d * 0.3); g.add(hd); });
    g.add(contactShadow(T, w * 1.8, d * 2.2));
    return g;
  }

  /* ---------- drag with inertia; touch keeps vertical page scroll ---------- */
  function dragger(el, o) {
    var s = { v: 0, dragging: false, moved: 0 }, lx = 0, ly = 0, lt = 0, id = null;
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', function (e) { if (e.button || (o.skip && o.skip(e))) return; id = e.pointerId; s.dragging = true; s.moved = 0; s.v = 0; lx = e.clientX; ly = e.clientY; lt = performance.now(); });
    el.addEventListener('pointermove', function (e) {
      if (!s.dragging || e.pointerId !== id) { if (o.hover && e.pointerType === 'mouse') o.hover(e); return; }
      var dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(), dt = Math.max(8, now - lt);
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) && s.moved < 8) { s.dragging = false; id = null; return; }
      s.moved += Math.abs(dx) + Math.abs(dy);
      if (s.moved > 6 && el.setPointerCapture && !el.hasPointerCapture(e.pointerId)) { try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } el.classList.add('grabbing'); }
      o.move(dx, dy); s.v = dx / dt * 16; lx = e.clientX; ly = e.clientY; lt = now;
    });
    var end = function (e) {
      if (e.pointerId !== id) return; var was = s.dragging; s.dragging = false; id = null; el.classList.remove('grabbing');
      if (RM) s.v = 0;
      if (was && s.moved <= 6 && o.tap) o.tap(e);
      if (o.end) o.end();
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', function (e) { s.moved = 99; end(e); });
    el.addEventListener('click', function (e) { if (s.moved > 6) { e.preventDefault(); e.stopPropagation(); s.moved = 0; } }, true);
    s.update = function (dt) {
      if (s.dragging) return true;
      if (Math.abs(s.v) < 0.05) { s.v = 0; return false; }
      o.move(s.v, 0, true); s.v *= Math.pow(0.9, dt * 60); return true;
    };
    return s;
  }

  /* =========================================================
     HOME: the glass counter
     ========================================================= */
  var HERO = [ /* bay by bay: upper shelf left/right, lower shelf left/right. One game each */
    ['po_etb', 'op_her', 'abyss', 'lor_hyp'],
    ['mtg_ava', 'rb_rad', 'ua_jjk', 'ygo'],
    ['sw_hw', 'gun', 'ga', 'mal'],
    ['w40k', 'aos', 'sc', 'bt']
  ];
  var BW = 0.84, CH = 1.0, CD = 0.62, SHELF = 0.56, PH = 0.3;

  function counterView(en, list, host, ui) {
    var T = en.T, scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.4, 0.05, 60);
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    scene.add(new T.HemisphereLight(0xc9dcff, 0x150d45, 1.25));
    var key = new T.DirectionalLight(0xffffff, 1.9); key.position.set(0.6, 2.2, 3.2); scene.add(key);
    var rim = new T.DirectionalLight(0xa070ff, 0.7); rim.position.set(-2, 1.5, -1.5); scene.add(rim);
    var world = new T.Group(); scene.add(world);
    var LEN = HERO.length * BW;
    var floor = new T.Mesh(new T.PlaneGeometry(LEN + 6, 5), basic(T, { map: texRadial(T, 'rgba(110,40,230,.5)', 'rgba(5,13,47,0)', 'floor') }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(LEN / 2, -0.12, 0.6); world.add(floor);
    var plinth = new T.Mesh(new T.BoxGeometry(LEN + 0.04, 0.12, CD + 0.04), new T.MeshStandardMaterial({ color: 0x0b1546, roughness: 0.4, metalness: 0.5 }));
    plinth.position.set(LEN / 2, -0.06, 0); world.add(plinth);
    var kick = new T.Mesh(new T.BoxGeometry(LEN + 0.04, 0.006, 0.006), new T.MeshBasicMaterial({ color: VIOLET, toneMapped: false })); kick.position.set(LEN / 2, -0.004, CD / 2 + 0.022); world.add(kick);
    [-0.02, LEN + 0.02].forEach(function (x) { var cap = new T.Mesh(new T.BoxGeometry(0.03, CH + 0.02, CD + 0.04), new T.MeshStandardMaterial({ color: 0x0c1440, roughness: 0.35, metalness: 0.6 })); cap.position.set(x, CH / 2, 0); world.add(cap); });
    var top = glassPane(T, LEN, CD, 0.8); top.rotation.x = -Math.PI / 2; top.position.set(LEN / 2, CH + 0.002, 0); world.add(top);

    var bays = [], items = [], pickables = [];
    HERO.forEach(function (keys, bi) {
      var bay = caseBay(T, BW, CH, CD, { shelfY: [SHELF], walls: bi > 0 }); bay.position.x = bi * BW + BW / 2; world.add(bay);
      var doors = [0, 1].map(function (k) {
        var d = glassPane(T, BW / 2, CH - 0.02, 1); d.position.set(bi * BW + BW / 4 + k * BW / 2, CH / 2, CD / 2 + (k ? 0.006 : 0.016)); world.add(d); return d;
      });
      bays.push({ g: bay, doors: doors, x: bi * BW + BW / 2 });
      keys.forEach(function (k, j) {
        var m = byKey[k]; if (!m || !m.p) return;
        var upper = j < 2, side = j % 2 ? 1 : -1;
        var obj = M.product(T, m, Math.min(PH, 0.34 * m.h / m.w), en);
        var x = bi * BW + BW / 2 + side * BW * 0.24, y = upper ? SHELF + 0.004 : 0.004;
        var yaw = side * -0.32 * (m.kind === 'box' ? 1 : 0.7);
        var holder = new T.Group(); holder.position.set(x, y, -0.03); holder.add(obj); obj.rotation.y = yaw;
        holder.add(contactShadow(T, obj.userData.w * 1.5, obj.userData.d * 2.4 + 0.08));
        world.add(holder);
        var it = { m: m, p: m.p, obj: obj, holder: holder, bay: bi, door: side < 0 ? 0 : 1, home: holder.position.clone(), yaw0: yaw, spin: 0, lift: 0 };
        obj.traverse(function (o) { o.__item = it; });
        items.push(it); pickables.push(obj);
      });
    });

    var phone = function () { var s = en.size(); return s.w / s.h < 1.1; };
    var X0 = 0.62, X1 = LEN - 0.62, camX = X0 + 0.2, camT = null;
    var view = { host: host, scene: scene, cam: cam, ready: false, items: items };
    view.resize = function (W, H) { cam.fov = W / H < 1.1 ? 33 : 25; X0 = W / H < 1.1 ? 0.45 : 0.62; X1 = LEN - X0; };

    var open = null, tray = null, bag = null, bagPop = 1, drops = [], openT = 0, goal = 0;
    var trayM = new T.MeshStandardMaterial({ color: 0x0c1546, roughness: 0.3, metalness: 0.5 });
    function makeTray(it) {
      var t = new T.Group(), w = Math.max(0.24, it.obj.userData.w * 1.15), d = Math.max(0.2, it.obj.userData.d * 1.5 + 0.06);
      var plate = new T.Mesh(new T.BoxGeometry(w, 0.012, d), trayM); plate.position.y = -0.002; t.add(plate);
      var lip = new T.Mesh(new T.BoxGeometry(w, 0.004, 0.004), new T.MeshBasicMaterial({ color: CYAN, toneMapped: false })); lip.position.set(0, 0.004, d / 2); t.add(lip);
      t.position.copy(it.home); world.add(t); return t;
    }
    function settle() {
      if (!open) return;
      var it = open; world.add(it.holder); it.holder.position.copy(it.home); it.obj.rotation.y = it.yaw0; it.spin = 0;
      if (tray) { world.remove(tray); tray = null; }
      bays[it.bay].doors[it.door].position.x = it.bay * BW + BW / 4 + it.door * BW / 2;
      open = null; openT = 0;
    }
    view.open = function (it) {
      if (open === it) return;
      if (open) settle();
      open = it; goal = 1; tray = makeTray(it); tray.add(it.holder); it.holder.position.set(0, 0.004, 0); it.spin = 0;
      if (RM) openT = 1;
      ui.show(it); en.wake(1500);
    };
    view.close = function () { if (!open) return; goal = 0; ui.hide(); if (RM) settle(); en.wake(1500); };
    view.isOpen = function () { return !!open; };
    view.current = function () { return open; };
    view.add = function () {
      if (!open) return 0;
      var it = open, from = new T.Vector3(); it.obj.getWorldPosition(from);
      var clone = it.obj.clone(true); clone.rotation.y = it.obj.rotation.y; world.add(clone); clone.position.copy(world.worldToLocal(from.clone()));
      if (!bag) { bag = bagModel(T, en.wake); world.add(bag); bagPop = 0; }
      bag.position.set(clamp(bays[it.bay].x + 0.27, 0.15, LEN - 0.15), CH + 0.002, 0.08);
      if (RM) { world.remove(clone); bag.scale.setScalar(1); bagPop = 1; } else drops.push({ o: clone, a: clone.position.clone(), t: 0 });
      view.close(); en.wake(1600);
      return RM ? 0 : 850;
    };
    var hot = null;
    view.hot = function (it) { hot = it; en.wake(300); };

    view.frame = function (dt) {
      var busy = false;
      if (drag.update(dt)) busy = true;
      if (camT != null) { var dd = camT - camX; camX += dd * Math.min(1, dt * 7); if (Math.abs(dd) < 0.001) { camX = camT; camT = null; } else busy = true; }
      camX = clamp(camX, X0, X1);
      if (open) {
        if (openT !== goal) { openT = goal > openT ? Math.min(goal, openT + dt / 1.05) : Math.max(goal, openT - dt / 0.8); busy = true; }
        if (!goal && openT === 0) settle();
      }
      if (open && tray) {
        var it = open, bx = it.bay * BW + BW / 4 + it.door * BW / 2;
        bays[it.bay].doors[it.door].position.x = bx + (it.door ? -1 : 1) * seg(openT, 0, 0.35) * BW * 0.48;
        var out = seg(openT, 0.28, 0.78);
        tray.position.set(it.home.x + (bays[it.bay].x - it.home.x) * out, it.home.y + out * 0.03, it.home.z + out * 0.64);
        it.obj.rotation.y = it.yaw0 * (1 - seg(openT, 0.55, 1)) + it.spin;
      }
      var o = open ? seg(openT, 0, 1) : 0, ph = phone();
      var wp = [camX, ph ? 1.78 : 1.86, ph ? 2.95 : 3.3], wl = [camX, ph ? 0.6 : 0.58, 0.1];
      if (open) {
        var P = [bays[open.bay].x, open.home.y + 0.18, open.home.z + 0.64], ox = ph ? 0 : 0.14;
        var op = [P[0] + ox, P[1] + 0.3, P[2] + (ph ? 1.7 : 1.45)], ol = [P[0] + ox, P[1] - (ph ? 0.12 : 0.02), P[2]];
        for (var q = 0; q < 3; q++) { wp[q] += (op[q] - wp[q]) * o; wl[q] += (ol[q] - wl[q]) * o; }
      }
      cam.position.set(wp[0], wp[1], wp[2]); cam.lookAt(wl[0], wl[1], wl[2]);
      items.forEach(function (it) {
        var tgt = (it === hot && !open) ? 1 : 0;
        if (it.lift !== tgt) { it.lift += (tgt - it.lift) * Math.min(1, dt * 10); if (Math.abs(tgt - it.lift) < 0.01) it.lift = tgt; else busy = true; }
        it.obj.position.y = it === open ? 0 : it.lift * 0.02;
      });
      bays.forEach(function (b, i) { var on = (hot && hot.bay === i) || (open && open.bay === i); b.g.userData.glow.material.opacity = on ? 1 : 0.55; });
      if (bag && bagPop < 1) { bagPop = Math.min(1, bagPop + dt * 3); bag.scale.setScalar(Math.max(0.001, ease(bagPop))); busy = true; }
      drops = drops.filter(function (d) {
        d.t += dt / 0.85; var t = clamp(d.t, 0, 1), b = bag.position, k = seg(t, 0.1, 0.8);
        var y = t < 0.6 ? d.a.y + (CH + 0.42 - d.a.y) * ease(t / 0.6) : CH + 0.42 - ease((t - 0.6) / 0.4) * 0.38;
        d.o.position.set(d.a.x + (b.x - d.a.x) * k, y, d.a.z + (b.z - d.a.z) * k);
        d.o.scale.setScalar(1 - 0.6 * k);
        if (t >= 1) { world.remove(d.o); bag.position.y = CH - 0.014; return false; }
        busy = true; return true;
      });
      if (bag && bag.position.y < CH + 0.002) { bag.position.y = Math.min(CH + 0.002, bag.position.y + dt * 0.05); busy = true; }
      return busy;
    };
    view.after = function () { ui.place(hot && !open ? hot : null, open); };

    var drag = dragger(host, {
      skip: function (e) { return !en.is(view) || e.target.closest('.ctr-label,.ctr-panel'); },
      move: function (dx) {
        if (open) { if (openT > 0.6) { var lim = open.m.kind === 'box' ? 99 : open.obj.userData.yawMax; open.spin = clamp(open.spin + dx * 0.012, -lim - open.yaw0, lim - open.yaw0); } }
        else { var s = en.size(), visW = 2 * Math.tan(cam.fov * Math.PI / 360) * 3.3 * (s.w / s.h); camX = clamp(camX - dx * visW / s.w, X0, X1); camT = null; }
        en.wake(100);
      },
      hover: function (e) {
        if (open || !en.is(view)) return;
        var h = en.pick(e, pickables)[0], it = h ? h.object.__item : null;
        if (it !== hot) { hot = it; host.style.cursor = it ? 'pointer' : ''; en.wake(300); }
      },
      tap: function (e) {
        if (!en.is(view) || open) return;
        var h = en.pick(e, pickables)[0];
        if (h) { ui.opener(null); view.open(h.object.__item); }
      }
    });
    view.walkTo = function (it) { camT = clamp(bays[it.bay].x + (it.home.x < bays[it.bay].x ? -0.12 : 0.12), X0, X1); en.wake(900); };
    view.step = function (dir) { camT = clamp((camT == null ? camX : camT) + dir * BW * 0.9, X0, X1); en.wake(900); };
    view.turn = function (d) { if (open) { open.spin += d; en.wake(600); } };
    view.rect = function (it) {
      var b = new T.Box3().setFromObject(it.obj), xs = [], ys = [], q = new T.Vector3();
      for (var i = 0; i < 8; i++) { q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); var p = en.project(q); xs.push(p.x); ys.push(p.y); }
      return { l: Math.min.apply(0, xs), r: Math.max.apply(0, xs), t: Math.min.apply(0, ys), b: Math.max.apply(0, ys) };
    };
    en.loaded(scene).then(function () { view.ready = true; en.wake(300); });
    return view;
  }

  /* =========================================================
     HOME hero: the shop shelf after hours, lit by a flashlight.
     The pointer is the beam (a SpotLight aimed at the raycast hit); idle, it sweeps then drifts.
     ========================================================= */
  var LINEUP = [['mcx_upc', 0.5], ['op_her', 0.47], ['pre_etb', 0.53], ['lor_hyp', 0.47], ['mtg_ava', 0.44], ['bt', 0.4]];
  function texSlat(T) {
    if (TX.slat) return TX.slat;
    var t = canvasTex(T, 256, 256, function (x, w, h) {
      x.fillStyle = '#1a2142'; x.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 32) { x.fillStyle = '#080b1f'; x.fillRect(0, y, w, 5); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, y + 5, w, 1); }
      for (var i = 0; i < 700; i++) { x.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.03).toFixed(3) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 4);
    return (TX.slat = t);
  }
  function tagTex(T, p) {
    return canvasTex(T, 320, 120, function (x, w, h) {
      x.fillStyle = '#f3f0e6'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#4163E5'; x.fillRect(0, 0, 10, h);
      x.fillStyle = '#0b1440'; x.textBaseline = 'top'; x.font = '600 22px Inter, system-ui, sans-serif';
      var n = E.short(p), full = n; while (x.measureText(n + '...').width > w - 40 && n.length > 4) n = n.slice(0, -1);
      x.fillText(n === full ? n : n.trim() + '...', 26, 16);
      x.font = '800 46px Inter, system-ui, sans-serif'; x.fillText(money(p.price), 26, 52);
    });
  }

  function shelfView(en, list, host, ui) {
    var T = en.T, r = en.renderer, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1.8, 0.05, 40);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    scene.add(new T.HemisphereLight(0x7484bd, 0x0b0f26, RM ? 0.95 : 0.55));
    var fill = new T.DirectionalLight(0xa9b8ff, RM ? 0.6 : 0.35); fill.position.set(-2, 2.5, 3); scene.add(fill);
    var spot = new T.SpotLight(0xfff1dc, RM ? 13 : 19, 10, 0.21, 0.68, 1.3);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.01;
    scene.add(spot); scene.add(spot.target);

    var wall = new T.Mesh(new T.PlaneGeometry(14, 4), new T.MeshStandardMaterial({ map: texSlat(T), roughness: 0.85 }));
    wall.position.set(0, 1.2, -0.42); wall.receiveShadow = true; scene.add(wall);
    var plank = new T.Mesh(new T.BoxGeometry(14, 0.035, 0.64), new T.MeshStandardMaterial({ color: 0x1e2548, roughness: 0.5, metalness: 0.35 }));
    plank.position.set(0, -0.0175, -0.1); plank.receiveShadow = true; scene.add(plank);
    var rail = new T.Mesh(new T.BoxGeometry(14, 0.075, 0.014), new T.MeshStandardMaterial({ color: 0x121a40, roughness: 0.6, metalness: 0.2 }));
    rail.position.set(0, -0.03, 0.225); scene.add(rail);
    var cab = new T.Mesh(new T.BoxGeometry(14, 2, 0.6), new T.MeshStandardMaterial({ color: 0x080c22, roughness: 0.9 }));
    cab.position.set(0, -1.07, -0.1); cab.receiveShadow = true; scene.add(cab);

    var items = [], pick = [wall, plank, rail, cab], GAP = 0.06, total = -GAP;
    LINEUP.forEach(function (e) {
      var m = byKey[e[0]]; if (!m || !m.p) return;
      var obj = M.product(T, m, e[1], en);
      obj.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      var u = obj.userData; total += u.w + GAP;
      items.push({ m: m, p: m.p, obj: obj, w: u.w, h: u.h, d: u.d || 0.02, box: m.kind === 'box', t: 0 });
    });
    var x = -total / 2;
    items.forEach(function (it) {
      var holder = new T.Group(); holder.add(it.obj);
      holder.position.set(x + it.w / 2, 0, it.box ? -0.33 + it.d / 2 : -0.2); x += it.w + GAP;
      it.holder = holder; it.home = holder.position.clone(); scene.add(holder);
      var tag = new T.Mesh(new T.PlaneGeometry(0.15, 0.056), new T.MeshStandardMaterial({ map: tagTex(T, it.p), roughness: 0.7 }));
      tag.position.set(it.home.x, -0.03, 0.233); scene.add(tag);
      it.obj.traverse(function (o) { o.__item = it; });
      pick.push(it.obj);
    });

    var view = { host: host, scene: scene, cam: cam, ready: false, items: items };
    var geo = { D: 3, ly: 0.2, cx: 0, A: 0.9, ph: false };
    var centre = items[2] || items[0];
    view.resize = function (W, H) {
      var a = W / H, ph = a < 1.1;
      cam.fov = ph ? 34 : 30;
      var visW = ph ? 0.98 : 2.55, visH = visW / a, f = ph ? 0.5 : 0.57;
      geo = { ph: ph, D: visH / (2 * Math.tan(cam.fov * Math.PI / 360)), ly: (2 * f - 1) * visH / 2, cx: ph && centre ? centre.home.x : 0, A: visW * 0.36 };
    };

    var aim = new T.Vector3(-0.9, 0.27, 0), goal = aim.clone(), lastIn = 0, lock = null, lockUntil = 0, open = null, t0 = -1;
    function litItem() {
      for (var i = 0; i < items.length; i++) { var it = items[i]; if (Math.abs(aim.x - it.holder.position.x) < it.w / 2 + 0.02 && aim.y < it.h + 0.12) return it; }
      return null;
    }
    view.lit = litItem;
    view.light = function (it) { lock = it; lockUntil = performance.now() + 9000; en.wake(1200); };
    view.open = function (it) {
      if (open === it) return;
      if (open) open.goal = 0;
      open = it; it.goal = 1; lock = it; lockUntil = Infinity;
      if (RM) it.t = 1;
      ui.show(it); en.wake(1500);
    };
    view.close = function () {
      if (!open) return; open.goal = 0; if (RM) open.t = 0;
      lockUntil = performance.now() + 2500; open = null; ui.hide(); en.wake(1500);
    };
    view.isOpen = function () { return !!open; };
    view.current = function () { return open; };

    view.frame = function (dt, now) {
      if (t0 < 0) t0 = now;
      var s = (now - t0) / 1000, busy = !RM || s < 5, A = geo.A, cx = geo.cx;
      if (lock && now > lockUntil) lock = null;
      if (lock) goal.set(lock.holder.position.x, lock.h * 0.55 + lock.holder.position.y, lock.holder.position.z + 0.1);
      else if (lastIn && now - lastIn < 3500) { /* the pointer holds the beam */ }
      else if (RM) goal.set(cx, 0.28, 0);
      else if (s < 2) goal.set(cx - A, 0.27, 0);
      else if (s < 4.6) { var k = ease((s - 2) / 2.6); goal.set(cx - A + 2 * A * k, 0.27 + 0.06 * Math.sin(k * Math.PI), 0); }
      else { var d = s - 4.6; goal.set(cx + A * Math.cos(d * 0.21), 0.27 + 0.08 * Math.sin(d * 0.37), 0); }
      var q = (RM && !lock) ? 1 : Math.min(1, dt * (lock || lastIn ? 9 : 3.5));
      aim.lerp(goal, q);
      if (aim.distanceTo(goal) > 0.002) busy = true;

      items.forEach(function (it) {
        var g = it.goal || 0;
        if (it.t !== g) { it.t = g > it.t ? Math.min(g, it.t + dt / 0.7) : Math.max(g, it.t - dt / 0.55); busy = true; }
        var e = ease(it.t);
        it.holder.position.set(it.home.x, it.home.y + 0.05 * e, it.home.z + (geo.ph ? 0.36 : 0.42) * e);
        it.obj.rotation.y = e * ((it.box ? -0.55 : -0.32) + (RM ? 0 : Math.sin(s * 0.7) * 0.12));
        if (it.t > 0 && !RM) busy = true;
      });
      var fo = open ? ease(open.t) : 0, ox = open ? (open.holder.position.x - cx) * 0.5 * fo : 0;
      var px = cx + ox + (RM ? 0 : (aim.x - cx) * 0.035), D = geo.D;
      cam.position.set(px, geo.ly + 0.12 + 0.12 * fo, D); cam.lookAt(px, geo.ly + 0.14 * fo, 0);
      spot.intensity = (RM ? 13 : 19) * (1 - 0.35 * fo);
      spot.position.set(cam.position.x + 0.3, cam.position.y + 0.12, cam.position.z - 0.25);
      spot.target.position.copy(aim); spot.target.updateMatrixWorld();
      return busy;
    };
    view.after = function () { if (open || ui.closing()) ui.place(open ? view.rect(open) : null); };
    view.rect = function (it) {
      var b = new T.Box3().setFromObject(it.obj), xs = [], ys = [], v = new T.Vector3();
      for (var i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); var p = en.project(v); xs.push(p.x); ys.push(p.y); }
      return { l: Math.min.apply(0, xs), r: Math.max.apply(0, xs), t: Math.min.apply(0, ys), b: Math.max.apply(0, ys) };
    };

    /* the pointer is the flashlight; a tap lights a box, a tap on a lit box takes it down */
    host.style.touchAction = 'pan-y';
    host.addEventListener('pointermove', function (e) {
      if (!en.is(view) || e.pointerType !== 'mouse') return;
      var h = en.pick(e, pick)[0], it = h && h.object.__item;
      host.style.cursor = it ? 'pointer' : '';
      if (RM || open || !h) return;
      goal.copy(h.point); lastIn = performance.now(); lock = null; en.wake(300);
    });
    host.addEventListener('pointerleave', function () { lastIn = 0; host.style.cursor = ''; });
    var down = null;
    host.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY, type: e.pointerType }; });
    host.addEventListener('pointerup', function (e) {
      if (!down || !en.is(view)) { down = null; return; }
      var d = down; down = null;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 10) return;
      var h = en.pick(e, pick)[0], it = h && h.object.__item;
      if (open) { if (it !== open) ui.putBack(); return; }
      if (!it) return;
      if (d.type !== 'mouse' && litItem() !== it) { view.light(it); return; }
      ui.opener(null); view.open(it);
    });
    en.loaded(scene).then(function () { view.ready = true; en.wake(300); });
    return view;
  }

  var enP = null;
  function engine() { if (!enP) enP = M.ready().then(function (r) { return { en: r.T ? (V.en || (V.en = Engine(r.T))) : null, list: r.list }; }); return enP; }

  /* =========================================================
     HOME: the case aisle (Shop by game). Scroll walks, drag looks left and right
     ========================================================= */
  var AISLE_MODELS = { 'Pokémon': ['pre_etb', 'dri_box', 'meg_pc'] };
  function aisleView(en, list, sec) {
    var T = en.T, host = $('.ai-view', sec), scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1.4, 0.05, 80);
    var cases = $$('.gc', sec), LV = Math.ceil(cases.length / 2), D = 1.75, XS = 0.92;
    scene.add(new T.HemisphereLight(0xc9dcff, 0x150d45, 1.2));
    var key = new T.DirectionalLight(0xffffff, 1.5); key.position.set(0, 3, 4); scene.add(key);
    scene.fog = new T.Fog(0x050d2f, 6, 14);
    var floor = new T.Mesh(new T.PlaneGeometry(4.2, LV * D + 10), new T.MeshStandardMaterial({ color: 0x0a1240, roughness: 0.35, metalness: 0.4 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -(LV * D) / 2 + 2); scene.add(floor);
    var lineM = new T.MeshBasicMaterial({ color: CYAN, toneMapped: false, transparent: true, opacity: 0.55 });
    var line = new T.Mesh(new T.PlaneGeometry(0.012, LV * D + 10), lineM); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.002, -(LV * D) / 2 + 2); scene.add(line);
    var endGlow = new T.Mesh(new T.PlaneGeometry(6, 4), basic(T, { map: texRadial(T, 'rgba(148,16,249,.7)', 'rgba(148,16,249,0)', 'end') })); endGlow.position.set(0, 1.2, -LV * D - 3); scene.add(endGlow);
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    var byGame = {}; list.forEach(function (m) { if (!byGame[m.game] && m.p) byGame[m.game] = m.key; });
    var cs = cases.map(function (a, i) {
      var g = a.getAttribute('data-game'), l = Math.floor(i / 2), s = i % 2 ? 1 : -1;
      var grp = new T.Group(); grp.position.set(s * XS, 0.38, -l * D); grp.rotation.y = s * -0.62; scene.add(grp);
      var stand = new T.Mesh(new T.BoxGeometry(0.92, 0.38, 0.52), new T.MeshStandardMaterial({ color: 0x0b1546, roughness: 0.4, metalness: 0.5 })); stand.position.y = -0.19; grp.add(stand);
      var bay = caseBay(T, 0.9, 0.78, 0.5, {}); grp.add(bay);
      var front = glassPane(T, 0.9, 0.78, 0.85); front.position.set(0, 0.39, 0.252); grp.add(front);
      var keys = (AISLE_MODELS[g] || [byGame[g]]).filter(function (k) { return k && byKey[k] && byKey[k].p; });
      keys.forEach(function (k, j) {
        var m = byKey[k], n = keys.length, hgt = n > 1 ? 0.36 : 0.46;
        hgt = Math.min(hgt, (n > 1 ? 0.26 : 0.62) * m.h / m.w);
        var o = M.product(T, m, hgt, en), hd = new T.Group();
        hd.position.set(n > 1 ? (j - (n - 1) / 2) * 0.27 : 0, 0.004, n > 1 && j === 1 ? -0.1 : 0); o.rotation.y = n > 1 ? (j - 1) * -0.3 : 0.12;
        hd.add(o); hd.add(contactShadow(T, o.userData.w * 1.5, o.userData.d * 2.4 + 0.08)); grp.add(hd);
      });
      return { a: a, g: g, l: l, s: s, grp: grp, anchor: new T.Vector3(0, 0.02, 0.27) };
    });
    var view = { host: host, scene: scene, cam: cam, ready: false };
    view.live = function () { return sec.classList.contains('fly'); };
    var prog = function () { var r = sec.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? clamp(-r.top / span, 0, 1) * (LV - 1) : 0; };
    var yaw = 0, links = [];
    var drag = dragger(host, { skip: function (e) { return !en.is(view) || e.target.closest('a'); }, move: function (dx) { yaw = clamp(yaw - dx * 0.0035, -0.75, 0.75); en.wake(100); } });
    view.frame = function (dt) {
      var p = prog(), busy = drag.update(dt);
      var z = -p * D + 3.05;
      cam.position.set(0, 1.3, z);
      cam.lookAt(Math.sin(yaw) * 3, 0.55, z - Math.cos(yaw) * 3);
      cs.forEach(function (c) { c.grp.visible = c.l * -D < z - 0.6; });
      return busy;
    };
    var wpos = new T.Vector3();
    view.after = function () {
      var p = prog(), s = en.size();
      cs.forEach(function (c, i) {
        var a = links[i]; if (!a) return;
        c.grp.updateMatrixWorld(); wpos.copy(c.anchor).applyMatrix4(c.grp.matrixWorld);
        var q = en.project(wpos), d = c.l - p, show = d > -0.45 && d < 2.6 && q.z < 1 && q.x > -40 && q.x < s.w + 40;
        if (show) { var k = clamp(1 - d * 0.26, 0.55, 1); a.style.transform = 'translate(' + Math.round(q.x) + 'px,' + Math.round(q.y) + 'px) translate(-50%,0) scale(' + k.toFixed(3) + ')'; a.style.opacity = clamp(1.6 - Math.abs(d - 0.4) * 0.7, 0, 1).toFixed(2); a.style.zIndex = 100 - c.l; }
        a.classList.toggle('off', !show);
      });
    };
    view.on = function () { sec.classList.add('gl'); };
    view.off = function () { sec.classList.remove('gl'); };
    view.links = function (ls) { links = ls; };
    addEventListener('scroll', function () { if (en.is(view)) en.wake(120); }, { passive: true });
    en.loaded(scene).then(function () { view.ready = true; en.wake(300); });
    return view;
  }
  function initAisle3D() {
    var sec = $('#aisle'); if (!sec) return;
    var go = function () {
      engine().then(function (r) {
        if (!r.en) return;
        var view = aisleView(r.en, r.list, sec), host = view.host;
        var wrap = document.createElement('div'); wrap.className = 'ai-links';
        wrap.innerHTML = $$('.gc', sec).map(function (a, i) { var b = a.querySelector('.gc-plate'); return '<a class="gl-shop off" href="' + a.getAttribute('href') + '" data-i="' + i + '"><b>' + esc(b.querySelector('b').textContent) + '</b><span>' + esc(b.querySelector('span').textContent) + '</span><em>Shop</em></a>'; }).join('');
        host.appendChild(wrap);
        var ls = $$('.gl-shop', wrap); view.links(ls);
        ls.forEach(function (a, i) {
          a.addEventListener('focus', function () { if (sec.__go) sec.__go(Math.floor(i / 2)); r.en.wake(400); });
          a.addEventListener('keydown', function (e) {
            var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ls.length - 1 : null;
            if (n == null) return; e.preventDefault(); n = clamp(n, 0, ls.length - 1); ls[n].focus({ preventScroll: true }); if (sec.__go) sec.__go(Math.floor(n / 2));
          });
        });
        r.en.add(view);
        if (sec.__onMode) sec.__onMode(function () { r.en.recheck(); });
      });
    };
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '100% 0px' });
    io.observe(sec);
  }


  /* =========================================================
     PRODUCT: the turntable case
     ========================================================= */
  /* a single's photo is the card on a stand with a note above it: find the card and crop to it */
  function cardCrop(url) {
    return new Promise(function (res) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () {
        try {
          var W = im.naturalWidth, H = im.naturalHeight, aw = 300, ah = Math.round(aw * H / W);
          var c = document.createElement('canvas'); c.width = aw; c.height = ah; var x = c.getContext('2d'); x.drawImage(im, 0, 0, aw, ah);
          var d = x.getImageData(0, 0, aw, ah).data, px = function (i, j) { var k = (j * aw + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
          var bgs = [[4, ah - 6], [aw - 6, ah - 6], [4, Math.round(ah * 0.4)], [aw - 6, Math.round(ah * 0.4)]].map(function (q) { return px(q[0], q[1]); });
          var bg = [0, 1, 2].map(function (ch) { var v = bgs.map(function (b) { return b[ch]; }).sort(function (a, b) { return a - b; }); return (v[1] + v[2]) / 2; });
          var y0 = Math.round(ah * 0.3), y1 = Math.round(ah * 0.985), mask = function (i, j) { var p = px(i, j); return Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 70; };
          var run = function (counts, thr) { var best = [0, -1], a = -1, gap = 0; for (var i = 0; i <= counts.length; i++) { if (i < counts.length && counts[i] > thr) { if (a < 0) a = i; gap = 0; } else if (a >= 0 && (++gap > 2 || i === counts.length)) { var e = i - gap; if (e - a > best[1] - best[0]) best = [a, e]; a = -1; gap = 0; } } return best; };
          var yc = Math.round(ah * 0.55), cols = []; for (var i = 0; i < aw; i++) { var n = 0; for (var j = yc; j < y1; j++) if (mask(i, j)) n++; cols.push(n); }
          var cx = run(cols, Math.max.apply(0, cols) * 0.35);
          /* the card's top edge is the first row that is mostly card; its height follows from the 63 x 88 mm shape */
          var bot = -1; for (var j2 = y1 - 1; j2 > y0 && bot < 0; j2--) { var m = 0; for (var i2 = cx[0]; i2 <= cx[1]; i2++) if (mask(i2, j2)) m++; if (m > (cx[1] - cx[0]) * 0.6) bot = j2 + 1; }
          if (bot < 0) { return res(null); }
          var frac = function (j) { var m = 0; for (var i3 = cx[0]; i3 <= cx[1]; i3++) if (mask(i3, j)) m++; return m / (cx[1] - cx[0] + 1); };
          /* walk up from the bottom edge until three rows in a row are background: that gap is between the card and the note */
          var top = -1, miss = 0; for (var j3 = bot - 1; j3 > ah * 0.12; j3--) { if (frac(j3) < 0.3) { if (++miss >= 3) { top = j3 + 3; break; } } else miss = 0; }
          if (top < 0) { return res(null); }
          var bw = (cx[1] - cx[0] + 1) / aw * W, ty = top / ah * H, bh = (bot - top) / ah * H, ar = bw / bh;
          if (ar < 0.62 || ar > 0.78) return res(null);
          /* the top edge is clean (gap above it); take the card's own 63 x 88 shape down from there */
          bh = bw * 88 / 63; ar = 63 / 88; if (ty + bh > H) return res(null);
          if (bh < 800 || bw < W * 0.15) { return res(null); }
          var oc = document.createElement('canvas'), sc = Math.min(1, 1400 / bh); oc.width = Math.round(bw * sc); oc.height = Math.round(bh * sc);
          oc.getContext('2d').drawImage(im, cx[0] / aw * W, ty, bw, bh, 0, 0, oc.width, oc.height);
          res({ canvas: oc, ar: ar });
        } catch (err) { res(null); }
      };
      im.onerror = function () { res(null); };
      im.src = url;
    });
  }
  function noteBack(T) {
    return canvasTex(T, 630, 880, function (x, w, h) {
      x.fillStyle = '#13235E'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6BDFF3'; x.lineWidth = 6; x.strokeRect(26, 26, w - 52, h - 52);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 46px Inter, system-ui, sans-serif'; x.fillText('Back photo', w / 2, h / 2 - 12); x.fillText('on request', w / 2, h / 2 + 46);
    });
  }
  function turntableView(en, host, build) {
    var T = en.T, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 40);
    scene.add(new T.HemisphereLight(0xd4e2ff, 0x1a1050, 1.15));
    var key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(1.2, 2, 3); scene.add(key);
    var pt = new T.PointLight(0xffffff, 0, 4, 1.6); pt.position.set(0, 0.6, 1); scene.add(pt);
    scene.background = new T.Color(0x0b1846);
    var bay = caseBay(T, 2.6, 1.7, 1.2, { walls: true }); bay.position.z = -0.2; scene.add(bay);
    var tt = new T.Group(); scene.add(tt);
    var disc = new T.Mesh(new T.CylinderGeometry(0.42, 0.44, 0.04, 64), new T.MeshStandardMaterial({ color: 0x0d1548, roughness: 0.25, metalness: 0.7 })); disc.position.y = 0.02; tt.add(disc);
    var ring = new T.Mesh(new T.TorusGeometry(0.43, 0.006, 8, 96), new T.MeshBasicMaterial({ color: CYAN, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; tt.add(ring);
    var spin = new T.Group(); spin.position.y = 0.04; tt.add(spin);
    var front = glassPane(T, 2.6, 1.7, 0.9); front.position.set(0, 0.85, 0.42); scene.add(front);
    var refl = front.userData.refl.material; refl.map = texGlass(T).clone(); refl.map.needsUpdate = true; refl.map.wrapS = T.RepeatWrapping;
    var b = build(T, spin);
    var h = b.h, lim = b.yawMax;
    var orb = M.orbit(host, { yaw: b.yaw || 0.5, yawMin: lim ? -lim : null, yawMax: lim || null, pitch: 0.1, pitchMin: -0.08, pitchMax: 0.42, speed: 0.01,
      onChange: function () { en.wake(200); }, onHover: function (e) { var r = host.getBoundingClientRect(); pt.position.set(((e.clientX - r.left) / r.width - 0.5) * 1.6, 0.9 - (e.clientY - r.top) / r.height * 0.9, 0.9); if (b.foil) en.wake(120); } });
    var dist = 2.4, view = { host: host, scene: scene, cam: cam, ready: false };
    pt.intensity = b.foil ? 3 : 0;
    view.resize = function (W, H) { var a = W / H; dist = (h * 1.5 + 0.16) / (2 * Math.tan(cam.fov * Math.PI / 360)) / Math.min(1, a * 0.95); };
    var capK = 1;
    view.frame = function (dt) {
      var busy = orb.update(dt);
      spin.rotation.y = orb.yaw; refl.map.offset.x = orb.yaw * 0.08;
      var d = dist * capK, el = 0.12 + orb.pitch;
      cam.position.set(0, h * 0.5 + Math.sin(el) * d, Math.cos(el) * d); cam.lookAt(0, h * 0.46, 0);
      return busy;
    };
    /* never draw the box front wider than its texture allows on this screen (keeps it sharp at 2x) */
    view.cap = function (texW) {
      var s = en.size(), dpr = Math.min(2, window.devicePixelRatio || 1);
      var visH = 2 * Math.tan(cam.fov * Math.PI / 360) * dist, px = b.w / visH * s.h;
      capK = Math.max(1, px * dpr / texW); en.wake(200);
    };
    view.add = function (bagHost) {
      /* the box rides off the turntable into a bag at the front of the case */
      var bag = view.bag || (view.bag = bagModel(T, en.wake, 1.05)); if (!bag.parent) { bag.position.set(0.5, 0, 0.02); scene.add(bag); bag.scale.setScalar(0.001); }
      var clone = spin.clone(true); clone.position.copy(spin.getWorldPosition(new T.Vector3())); clone.rotation.y = spin.rotation.y; scene.add(clone); spin.visible = false;
      var t = 0, a = clone.position.clone();
      view.anim = function (dt) {
        t += dt / (RM ? 0.01 : 0.95); var k = clamp(t, 0, 1);
        bag.scale.setScalar(Math.max(0.001, ease(Math.min(1, k * 3))));
        var m = seg(k, 0.15, 0.85), y = k < 0.55 ? a.y + ease(k / 0.55) * 0.45 : a.y + 0.45 - ease((k - 0.55) / 0.45) * 0.35;
        clone.position.set(a.x + (0.5 - a.x) * m, y, a.z + (0.02 - a.z) * m); clone.scale.setScalar(1 - 0.72 * m);
        if (k >= 1) { scene.remove(clone); spin.visible = true; spin.scale.setScalar(0.001); view.anim = null; view.regrow = 0; return false; }
        return true;
      };
      en.wake(1500);
      return RM ? 0 : 900;
    };
    var fr = view.frame;
    view.frame = function (dt) { var busy = fr(dt); if (view.anim && view.anim(dt)) busy = true; if (view.regrow != null) { view.regrow = Math.min(1, view.regrow + dt * 2.2); spin.scale.setScalar(Math.max(0.001, ease(view.regrow))); if (view.regrow >= 1) view.regrow = null; busy = true; } return busy; };
    en.loaded(scene).then(function () { view.ready = true; en.wake(300); if (b.onReady) b.onReady(view); });
    view.orbit = orb;
    return view;
  }
  function initInspector() {
    var p = E.get(new URLSearchParams(location.search).get('h')), stage = $('#cvStage');
    if (!p || !stage || p.type === 'Graded') return;
    var x = E.parse(p), single = x.kind === 'single' || p.type === 'Singles';
    var foil = single && /holo|rare|secret|alt|full art|illustration|special|hyper|ultra|promo|vmax|vstar|\bex\b|\bgx\b|\bv\b/i.test((x.rarity || '') + ' ' + p.title);
    M.list().then(function (list) {
      var m = M.forHandle(list, p.h);
      if (!m && !(single && p.imgs[0])) return;
      var prep = m ? Promise.resolve(null) : Promise.all([cardCrop(E.img(p.imgs[0], 2400)), p.imgs[1] ? cardCrop(E.img(p.imgs[1], 2400)) : Promise.resolve(null)]);
      Promise.all([engine(), prep]).then(function (a) {
        var r = a[0], crops = a[1];
        if (!r.en || m) return a;
        /* our cut-out missed a face: try the shared helper before falling back to photos */
        var fb = function (i) {
          if (crops[i] || !p.imgs[i] || !M.cardFace) return Promise.resolve(crops[i]);
          return M.cardFace(r.en.T, p.imgs[i], r.en).then(function (t) { return t && t.image ? { tex: t, canvas: t.image, ar: t.image.width / t.image.height, by: 'shared' } : null; }, function () { return null; });
        };
        return Promise.all([fb(0), fb(1)]).then(function (c) { return [r, c]; });
      }).then(function (a) {
        var r = a[0], crops = a[1];
        if (!r.en) return;
        if (!m && !(crops && crops[0])) return;
        var host = document.createElement('div'); host.className = 'cv-gl'; host.tabIndex = 0; host.setAttribute('role', 'img');
        host.setAttribute('aria-label', (m ? 'The box on a turntable. Drag or use the arrow keys to turn it.' : 'The card on a turntable. Drag or use the arrow keys to flip it.'));
        stage.appendChild(host); stage.classList.add('has3d'); if (!m) host.setAttribute('data-crop', (crops[0].by || 'own') + '/' + (crops[1] ? crops[1].by || 'own' : 'none'));
        var view = turntableView(r.en, host, function (T, spin) {
          if (m) {
            var hgt = m.kind === 'box' ? 0.62 : 0.6, o = M.product(T, m, hgt, r.en); spin.add(o); spin.add(contactShadow(T, o.userData.w * 1.4, o.userData.d * 2 + 0.1));
            return { h: hgt, w: o.userData.w, yawMax: m.kind === 'box' ? null : o.userData.yawMax, yaw: m.kind === 'box' ? 0.55 : 0.3,
              onReady: function (v) { var mat = o.children[0] && o.children[0].material, map = (Array.isArray(mat) ? mat[4] : mat).map; if (map && map.image) v.cap(map.image.naturalWidth || map.image.width); } };
          }
          var mk = function (c) { if (c.tex) return c.tex; var t = new T.CanvasTexture(c.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
          var card = M.card(T, null, null, 0.62, { foil: foil, ratio: crops[0].ar }, r.en);
          card.children[0].material.map = mk(crops[0]); card.children[0].material.color.set(0xffffff); card.children[0].material.needsUpdate = true;
          card.children[1].material.map = crops[1] ? mk(crops[1]) : noteBack(T); card.children[1].material.color.set(0xffffff); card.children[1].material.needsUpdate = true;
          card.position.y = card.userData.h / 2 + 0.05; spin.add(card);
          var foot = new T.Mesh(new T.BoxGeometry(card.userData.w * 0.5, 0.03, 0.08), new T.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.35, roughness: 0.05 })); foot.position.y = 0.055; spin.add(foot);
          return { h: 0.66, w: card.userData.w, yawMax: null, yaw: 0.35, foil: foil, onReady: function (v) { v.cap(crops[0].canvas.width); } };
        });
        r.en.add(view);
        V.turntable = view;
        /* 3D or photos */
        var bar = $('.cv-bar', stage), seg2 = document.createElement('div'); seg2.className = 'cv-mode'; seg2.setAttribute('role', 'group'); seg2.setAttribute('aria-label', 'View');
        seg2.innerHTML = '<button type="button" data-m="3d" aria-pressed="true">' + (m ? 'Turn it' : 'Flip it') + '</button><button type="button" data-m="ph" aria-pressed="false">Photos</button>';
        bar.insertBefore(seg2, bar.firstChild);
        var hint = $('.hint', bar), oldHint = hint.textContent;
        var setMode = function (on) { stage.classList.toggle('show3d', on); $$('button', seg2).forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-m') === '3d') === on)); }); hint.textContent = on ? (m ? 'Drag to turn the box.' : 'Drag to flip the card.') : oldHint; if (on) r.en.wake(300); };
        seg2.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) setMode(b.getAttribute('data-m') === '3d'); });
        $$('.minis button').forEach(function (b) { b.addEventListener('click', function () { setMode(false); }); });
        setMode(true);
        V.onAdd = function (btn) { if (!stage.classList.contains('show3d') || !host.classList.contains('gl-on')) return 0; return view.add(); };
      });
    });
  }

  /* the DOM around the counter: keyboard buttons, the hover label, the box-out panel */
  function initCounter() {
    var stage = $('#ctr'); if (!stage) return;
    var host = $('#ctrGl', stage), hero = $('#case') || stage;
    var boot = function () {
      engine().then(function (r) {
        if (!r.en) { stage.classList.add('no-gl'); return; }
        var en = r.en;
        var keys = document.createElement('div'); keys.className = 'ctr-keys';
        var panel = document.createElement('div'); panel.className = 'ctr-panel fl-tag'; panel.hidden = true;
        panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Box taken off the shelf');
        stage.appendChild(keys); hero.appendChild(panel);
        var opener = null, btns = [], shut = 0;
        var ui = {
          opener: function (b) { opener = b; },
          show: function (it) {
            var p = it.p;
            panel.innerHTML = '<p class="g">' + esc(E.gameName(p.game)) + '</p><h3 id="ctrT" tabindex="-1">' + esc(E.short(p)) + '</h3><p class="pr">' + money(p.price) + '</p>' +
              '<div class="acts"><button class="btn" type="button" data-a="add">Add to cart</button><a class="btn line" href="product.html?h=' + encodeURIComponent(p.h) + '">View</a></div>' +
              '<button class="x" type="button" data-a="close" aria-label="Put it back on the shelf">' + X + '</button>';
            panel.hidden = false; hero.classList.add('opened'); shut = 0;
            requestAnimationFrame(function () { panel.classList.add('on'); var t = $('#ctrT', panel); if (t) t.focus({ preventScroll: true }); });
          },
          hide: function () { panel.classList.remove('on'); hero.classList.remove('opened'); shut = performance.now() + 260; setTimeout(function () { if (!panel.classList.contains('on')) panel.hidden = true; }, 260); },
          closing: function () { return performance.now() < shut; },
          place: function (rc) {
            if (!rc || innerWidth <= 700) { panel.style.transform = ''; return; }
            var W = hero.clientWidth, pw = panel.offsetWidth || 260, ph = panel.offsetHeight || 200;
            var x = rc.r + 24; if (x + pw > W - 16) x = rc.l - 24 - pw;
            var y = clamp((rc.t + rc.b) / 2 - ph / 2, 96, hero.clientHeight - ph - 16);
            panel.style.transform = 'translate(' + Math.round(clamp(x, 16, W - pw - 16)) + 'px,' + Math.round(y) + 'px)';
          },
          putBack: function () { putBack(); }
        };
        var view = shelfView(en, r.list, host, ui);
        en.add(view);
        V.counter = view;
        keys.innerHTML = view.items.map(function (it, i) { return '<button type="button" data-i="' + i + '">Take down from the shelf: ' + esc(E.short(it.p)) + ', ' + money(it.p.price) + '</button>'; }).join('');
        btns = $$('button', keys);
        btns.forEach(function (b, i) {
          var it = view.items[i];
          b.addEventListener('focus', function () { view.light(it); });
          b.addEventListener('click', function () { opener = b; view.open(it); });
          b.addEventListener('keydown', function (e) {
            var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? btns.length - 1 : null;
            if (n == null) return; e.preventDefault(); btns[clamp(n, 0, btns.length - 1)].focus();
          });
        });
        var putBack = function () {
          var it = view.current(); view.close();
          var b = opener && document.contains(opener) ? opener : null;
          if (b) b.focus({ preventScroll: true }); else if (it && panel.contains(document.activeElement)) document.activeElement.blur();
        };
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && view.isOpen()) { e.preventDefault(); putBack(); } });
        panel.addEventListener('click', function (e) {
          var a = e.target.closest('[data-a]'); if (!a) return;
          if (a.getAttribute('data-a') === 'close') { putBack(); return; }
          var it = view.current(); if (!it) return;
          putBack(); V.add(it.p.h, 1, null);
        });
        var hint = $('#flHint');
        if (hint) hint.textContent = RM ? 'Tap or click a box to take it off the shelf.' : M.coarse ? 'Tap a box to light it, tap again to take it down.' : 'Your pointer is the flashlight. Click a lit box to take it down.';
        if (STILL) window.__still = view;
      });
    };
    var booted = false, go = function () { if (!booted) { booted = true; boot(); } };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 300); } }, { rootMargin: '200px' });
      io.observe(stage);
    } else go();
    stage.addEventListener('pointerdown', go, { once: true });
  }

  if (PAGE === 'home') { initCounter(); initAisle3D(); }
  if (PAGE === 'product') initInspector();
  V.gl = { cardCrop: cardCrop, Engine: Engine, caseBay: caseBay, glassPane: glassPane, contactShadow: contactShadow, bagModel: bagModel, dragger: dragger, basic: basic, texRadial: texRadial, texGlass: texGlass, seg: seg, ease: ease, clamp: clamp, STILL: STILL, X: X };
})();
