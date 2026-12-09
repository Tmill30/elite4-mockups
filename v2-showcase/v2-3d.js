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
    /* scroll holds at each pair of cases, then eases to the next; the camera follows smoothly so a fast flick never jumps */
    var prog = function () { var r = sec.getBoundingClientRect(), span = r.height - innerHeight, p = span > 0 ? clamp(-r.top / span, 0, 1) * (LV - 1) : 0, l = Math.floor(p); return l >= LV - 1 ? LV - 1 : l + ease(clamp((p - l - 0.3) / 0.4, 0, 1)); };
    var pc = null, yaw = 0, links = [];
    var drag = dragger(host, { skip: function (e) { return !en.is(view) || e.target.closest('a'); }, move: function (dx) { yaw = clamp(yaw - dx * 0.0035, -0.75, 0.75); en.wake(100); } });
    view.frame = function (dt) {
      var pt = prog(), busy = drag.update(dt);
      if (pc == null || RM) pc = pt; else { pc += (pt - pc) * Math.min(1, dt * 5); if (Math.abs(pt - pc) > 0.0015) busy = true; else pc = pt; }
      var p = pc, z = -p * D + 3.05;
      cam.position.set(0, 1.3, z);
      cam.lookAt(Math.sin(yaw) * 3, 0.55, z - Math.cos(yaw) * 3);
      cs.forEach(function (c) { c.grp.visible = c.l * -D < z - 0.6; });
      return busy;
    };
    var wpos = new T.Vector3();
    view.after = function () {
      var p = pc == null ? prog() : pc, s = en.size();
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
  /* =========================================================
     HOME hero: league night. The shop's play table, the real coming events dealt as cards,
     prize boxes along the back, dice that roll. One WebGL stage.
     ========================================================= */
  var DOWS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], EVC = ['#4163E5', '#9410F9', '#0e9f6e', '#e0582b', '#d4a20b'];
  function evInfo(e) {
    var d = new Date(e.day + 'T12:00:00'), isT = e.day === E.todayISO(), m = ((e.note || '').match(/https?:\/\/(?:www\.)?melee\.gg\S*/i) || [])[0];
    return { when: (isT ? 'Today' : DOWS[d.getDay()] + ' ' + (d.getMonth() + 1) + '/' + d.getDate()), time: e.time, title: e.title, game: e.game || '', href: m ? m.replace(/[).,]+$/, '') : 'events.html?view=list', melee: !!m, start: e.start };
  }
  function texWood(T) {
    if (TX.wood) return TX.wood;
    var t = canvasTex(T, 512, 512, function (x, w, h) {
      x.fillStyle = '#5a3a22'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 90; i++) { var y = Math.random() * h; x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '30,16,6' : '140,96,60') + ',' + (0.05 + Math.random() * 0.12).toFixed(2) + ')'; x.fillRect(0, y, w, 1 + Math.random() * 3); }
      for (var k = 0; k < 4; k++) { x.fillStyle = 'rgba(20,10,4,.5)'; x.fillRect(0, k * 128, w, 2); }
    });
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 3); return (TX.wood = t);
  }
  function texMat(T, wake) {
    var img = new Image(), t = canvasTex(T, 1600, 900, function () {});
    var paint = function () {
      var c = t.image, x = c.getContext('2d'), w = c.width, h = c.height;
      var g = x.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.62); g.addColorStop(0, '#3f5ae8'); g.addColorStop(0.55, '#2433a8'); g.addColorStop(1, '#101a5e');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (img.naturalWidth) { x.globalAlpha = 0.16; var lw = w * 0.34, lh = lw * img.naturalHeight / img.naturalWidth; x.drawImage(img, (w - lw) / 2, (h - lh) / 2, lw, lh); x.globalAlpha = 1; }
      x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 3;
      var zone = function (zx, zy, zw, zh) { x.beginPath(); if (x.roundRect) x.roundRect(zx, zy, zw, zh, 14); else x.rect(zx, zy, zw, zh); x.stroke(); };
      for (var i = 0; i < 5; i++) { zone(250 + i * 190, 70, 150, 210); zone(250 + i * 190, h - 280, 150, 210); }
      zone(70, 70, 150, 210); zone(w - 220, h - 280, 150, 210);
      x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '700 34px Inter, system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText('Elite 4 league night  ·  Gibsonia, PA', w / 2, h / 2 + 12);
      x.strokeStyle = 'rgba(107,223,243,.7)'; x.lineWidth = 6; x.strokeRect(14, 14, w - 28, h - 28);
      t.needsUpdate = true; if (wake) wake(100);
    };
    img.onload = paint; img.src = E.asset + 'logo-crop.png'; paint();
    return t;
  }
  function texEvCard(T, ev, col) {
    return canvasTex(T, 360, 504, function (x, w, h) {
      x.fillStyle = '#0b1440'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fbfaf5'; x.fillRect(10, 10, w - 20, h - 20);
      x.fillStyle = col; x.fillRect(10, 10, w - 20, 150);
      x.fillStyle = '#fff'; x.textBaseline = 'top'; x.font = '800 54px Inter, system-ui, sans-serif'; x.fillText(ev.when, 32, 32);
      x.font = '600 34px Inter, system-ui, sans-serif'; x.fillText(ev.time, 32, 100);
      x.fillStyle = '#0b1440'; x.font = '800 36px Inter, system-ui, sans-serif';
      var words = ev.title.split(' '), line = '', y = 190;
      words.forEach(function (wd) { var tl = line ? line + ' ' + wd : wd; if (x.measureText(tl).width > w - 64 && line) { if (y < 330) x.fillText(line, 32, y); line = wd; y += 46; } else line = tl; });
      if (y < 330) x.fillText(line, 32, y);
      x.fillStyle = '#4b5578'; x.font = '600 26px Inter, system-ui, sans-serif'; x.fillText(ev.game.slice(0, 22), 32, h - 110);
      x.fillStyle = col; x.font = '700 26px Inter, system-ui, sans-serif'; x.fillText(ev.melee ? 'Sign up on melee.gg' : 'In store', 32, h - 70);
    });
  }
  function dieMats(T) {
    if (TX.die) return TX.die;
    var face = function (n) {
      return new T.MeshStandardMaterial({ roughness: 0.35, map: canvasTex(T, 128, 128, function (x, w) {
        x.fillStyle = '#f5f3ec'; x.fillRect(0, 0, w, w); x.fillStyle = '#0b1440';
        var P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[n];
        P.forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], n === 1 ? 17 : 12, 0, 7); x.fill(); });
      }) });
    };
    return (TX.die = [face(1), face(6), face(2), face(5), face(3), face(4)]);
  }
  var UPS = [[0, 0, Math.PI / 2], [0, 0, -Math.PI / 2], [0, 0, 0], [Math.PI, 0, 0], [-Math.PI / 2, 0, 0], [Math.PI / 2, 0, 0]];

  function tableView(en, list, host, ui) {
    var T = en.T, r = en.renderer, scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1.8, 0.05, 40);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    scene.add(new T.HemisphereLight(0xdfe6ff, 0x2a1a10, 1.35));
    var sun = new T.DirectionalLight(0xfff2de, 2.4); sun.position.set(-0.8, 3.2, 1.4); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); var sc = sun.shadow.camera; sc.left = -2.6; sc.right = 2.6; sc.top = 2; sc.bottom = -2; sc.near = 0.5; sc.far = 7; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.01;
    scene.add(sun);
    var rim = new T.DirectionalLight(0x9db4ff, 0.6); rim.position.set(2, 1.2, -2); scene.add(rim);
    var table = new T.Mesh(new T.PlaneGeometry(12, 7), new T.MeshStandardMaterial({ map: texWood(T), roughness: 0.7 }));
    table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
    var mat = new T.Mesh(new T.PlaneGeometry(2.9, 1.63), new T.MeshStandardMaterial({ map: texMat(T, en.wake), roughness: 0.9 }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(0.15, 0.003, -0.05); mat.receiveShadow = true; scene.add(mat);

    var items = [], pick = [], dice = [];
    var add = function (it) { it.obj.traverse(function (o) { o.__item = it; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); items.push(it); pick.push(it.obj); return it; };

    /* prize boxes along the back of the table */
    [['dri_box', 0.42, -1.12, -1.0, 0.3], ['pre_etb', 0.44, -0.52, -1.05, 0.12], ['lor_hyp', 0.4, 0.08, -1.02, 0], ['mtg_ava', 0.38, 0.66, -1.04, -0.1], ['bt', 0.34, 1.32, -1.0, -0.35]].forEach(function (b) {
      var m = byKey[b[0]]; if (!m || !m.p) return;
      var obj = M.product(T, m, b[1], en), holder = new T.Group(); holder.add(obj);
      holder.position.set(b[2], 0, b[3]); obj.rotation.y = b[4]; scene.add(holder);
      add({ kind: 'box', p: m.p, m: m, obj: obj, holder: holder, home: holder.position.clone(), yaw: b[4], box: m.kind === 'box', t: 0, goal: 0, lift: 0 });
    });

    /* the coming events, dealt from the deck */
    var nowS = E.nowISO().slice(0, 16), evs = E.events(E.todayISO(), E.addDays(E.todayISO(), 21)).filter(function (e) { return e.start >= nowS; }).slice(0, 5).map(evInfo);
    var CW = 0.27, CHt = 0.378, deck = new T.Vector3(1.6, 0, 0.02);
    var back = new T.MeshStandardMaterial({ color: 0x0b1440, roughness: 0.6 }), edge = new T.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.8 });
    var pile = new T.Mesh(new T.BoxGeometry(CW, 0.05, CHt), [edge, edge, back, back, edge, edge]); pile.position.set(deck.x, 0.025, deck.z); pile.rotation.y = 0.12; pile.castShadow = true; scene.add(pile);
    evs.forEach(function (ev, i) {
      var face = new T.MeshStandardMaterial({ map: texEvCard(T, ev, EVC[i % EVC.length]), roughness: 0.55 });
      var card = new T.Mesh(new T.BoxGeometry(CW, 0.004, CHt), [edge, edge, face, back, edge, edge]);
      var holder = new T.Group(); holder.add(card); scene.add(holder);
      var n = evs.length, x = 0.66 + (i - (n - 1) / 2) * 0.31, yaw = (i - (n - 1) / 2) * -0.06 + (i % 2 ? 0.03 : -0.02);
      add({ kind: 'ev', ev: ev, obj: card, holder: holder, home: new T.Vector3(x, 0.003 + i * 0.0006, 0.1 + Math.abs(i - (n - 1) / 2) * 0.03), yaw: yaw, deal: RM ? 1 : 0, delay: 0.5 + i * 0.16, t: 0, goal: 0, lift: 0 });
    });

    /* dice */
    [[1.28, -0.4], [1.45, -0.32]].forEach(function (p, i) {
      var g = new T.Mesh(new T.BoxGeometry(0.075, 0.075, 0.075), dieMats(T)), holder = new T.Group(); holder.add(g); scene.add(holder);
      var it = add({ kind: 'die', obj: g, holder: holder, home: new T.Vector3(p[0], 0.0375, p[1]), t: 1, goal: 0, lift: 0, roll: RM ? 1 : -0.9 - i * 0.12 });
      it.face = UPS[(i * 3 + 2) % 6]; it.yaw = i * 0.5; dice.push(it);
    });
    var rollDice = function () {
      dice.forEach(function (d, i) {
        d.face = UPS[Math.floor(Math.random() * 6)]; d.yaw = Math.random() * 6.28;
        d.spin = [(Math.random() * 2 + 2) * Math.PI, (Math.random() - 0.5) * 2 * Math.PI, (Math.random() * 2 + 1) * Math.PI];
        d.from = new T.Vector3(d.home.x - 0.35 - i * 0.06, 0.32, d.home.z + 0.1); d.roll = RM ? 1 : -i * 0.08;
      });
      en.wake(1800);
    };
    dice.forEach(function (d, i) { d.spin = [3 * Math.PI, Math.PI, 2 * Math.PI]; d.from = new T.Vector3(d.home.x - 0.35 - i * 0.06, 0.32, d.home.z + 0.1); });

    var view = { host: host, scene: scene, cam: cam, ready: false, items: items };
    var geo = { ph: false, D: 2, H: 1.6, cx: 0.1, cz: 0 };
    view.resize = function (W, H) {
      var a = W / H, ph = a < 1.1, k = clamp(1.75 / a, 0.85, 1.25); cam.fov = ph ? 40 : 34;
      geo = ph ? { ph: true, cx: 0.5, cz: 0.2, D: 2.9, H: 1.45, lz: 0.28 } : { ph: false, cx: 0.32, cz: -0.2, D: 2.25 * k, H: 1.35 * k, lz: -0.55 };
    };
    var open = null, nx = 0, ny = 0, px = 0, py = 0, t0 = -1, hot = null;
    view.open = function (it) {
      if (it.kind === 'die') { rollDice(); return; }
      if (open === it) return; if (open) open.goal = 0;
      open = it; it.goal = 1; if (RM) it.t = 1; ui.show(it); en.wake(1500);
    };
    view.close = function () { if (!open) return; open.goal = 0; if (RM) open.t = 0; open = null; ui.hide(); en.wake(1500); };
    view.isOpen = function () { return !!open; };
    view.current = function () { return open; };
    view.light = function (it) { hot = it; en.wake(400); };
    view.next = evs[0] || null;

    var tmpE = new T.Euler();
    view.frame = function (dt, now) {
      if (t0 < 0) t0 = now; var s = (now - t0) / 1000, busy = !RM || s < 5;
      if (!RM) { px += (nx - px) * Math.min(1, dt * 4); py += (ny - py) * Math.min(1, dt * 4); }
      items.forEach(function (it) {
        var g = it.goal || 0;
        if (it.kind !== 'die' && it.t !== g) { it.t = g > it.t ? Math.min(g, it.t + dt / 0.65) : Math.max(g, it.t - dt / 0.5); busy = true; }
        var lt = (it === hot && !open) ? 1 : 0; if (it.lift !== lt) { it.lift += (lt - it.lift) * Math.min(1, dt * 10); if (Math.abs(lt - it.lift) < 0.01) it.lift = lt; busy = true; }
        var e = ease(it.t);
        if (it.kind === 'box') {
          it.holder.position.set(it.home.x + (geo.cx - it.home.x) * 0.25 * e, it.home.y + 0.02 * it.lift + 0.04 * e, it.home.z + 0.75 * e);
          it.obj.rotation.y = it.yaw * (1 - e) + e * ((it.box ? -0.5 : -0.3) + (RM ? 0 : Math.sin(s * 0.7) * 0.12));
        } else if (it.kind === 'ev') {
          if (s < it.delay && !RM) { it.holder.visible = false; busy = true; return; }
          if (it.deal < 1) { it.deal = Math.min(1, it.deal + dt / 0.55); busy = true; }
          it.holder.visible = true;
          var k = ease(it.deal), hx = deck.x + (it.home.x - deck.x) * k, hz = deck.z + (it.home.z - deck.z) * k, hy = 0.06 + (it.home.y - 0.06) * k + Math.sin(k * Math.PI) * 0.12;
          var ux = (geo.cx - 0.12 - it.home.x) * e;
          it.holder.position.set(hx + ux, hy + 0.3 * e + 0.025 * it.lift, hz - 0.05 * e);
          it.holder.rotation.set(e * 1.05, (it.yaw + (1 - k) * 1.4) * (1 - e), 0);
        } else {
          if (it.roll < 1) { it.roll = Math.min(1, it.roll + dt / 1.1); busy = true; }
          var rr = clamp(it.roll, 0, 1), b = 1 - rr, f = it.from || it.home;
          var bounce = Math.abs(Math.sin(rr * Math.PI * 2.5)) * Math.pow(b, 1.6) * 0.22;
          it.holder.position.set(f.x + (it.home.x - f.x) * ease(rr), it.home.y + bounce + 0.015 * it.lift, f.z + (it.home.z - f.z) * ease(rr));
          var sp = Math.pow(b, 2);
          tmpE.set(it.face[0] + it.spin[0] * sp, it.yaw + it.spin[1] * sp, it.face[2] + it.spin[2] * sp, 'YXZ');
          it.holder.rotation.copy(tmpE);
        }
      });
      var sway = RM ? 0 : Math.sin(s * 0.16) * 0.06;
      var fo = open ? ease(open.t) : 0;
      cam.position.set(geo.cx + sway + px * 0.18, geo.H - py * 0.08 - 0.15 * fo, geo.cz + geo.D - 0.2 * fo);
      cam.lookAt(geo.cx + sway * 0.5 + px * 0.05, 0.05 + 0.1 * fo, geo.lz + 0.1 * fo);
      return busy;
    };
    view.after = function () { ui.tick(view); if (open || ui.closing()) ui.place(open ? view.rect(open) : null); };
    view.rect = function (it) {
      var b = new T.Box3().setFromObject(it.obj), xs = [], ys = [], v = new T.Vector3();
      for (var i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); var p = en.project(v); xs.push(p.x); ys.push(p.y); }
      return { l: Math.min.apply(0, xs), r: Math.max.apply(0, xs), t: Math.min.apply(0, ys), b: Math.max.apply(0, ys) };
    };

    host.style.touchAction = 'pan-y';
    host.addEventListener('pointermove', function (e) {
      if (!en.is(view) || e.pointerType !== 'mouse') return;
      var b = host.getBoundingClientRect(); nx = (e.clientX - b.left) / b.width * 2 - 1; ny = (e.clientY - b.top) / b.height * 2 - 1;
      var h = en.pick(e, pick)[0], it = (h && h.object.__item) || null;
      if (it !== hot) { hot = it; host.style.cursor = it ? 'pointer' : ''; }
      en.wake(400);
    });
    host.addEventListener('pointerleave', function () { nx = ny = 0; hot = null; host.style.cursor = ''; en.wake(600); });
    var down = null;
    host.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
    host.addEventListener('pointerup', function (e) {
      if (!down || !en.is(view)) { down = null; return; }
      var d = down; down = null;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 10) return;
      var h = en.pick(e, pick)[0], it = h && h.object.__item;
      if (open) { if (it !== open) ui.putBack(); return; }
      if (!it) return;
      ui.opener(null); view.open(it);
    });
    en.loaded(scene).then(function () { view.ready = true; en.wake(300); });
    return view;
  }

  /* =========================================================
     HOME hero, variant "podium" (?hero=podium): three white podiums in a bright studio,
     real boxes drop in and turn, next set every 6 s.
     ========================================================= */
  var POD_SETS = [['lor_hyp', 'dri_box', 'mtg_ava'], ['ua_jjk', 'abyss', 'rb_rad'], ['ygo', 'sw_hw', 'ga'], ['op_her', 'pre_etb', 'bt']];
  var POD = [{ x: -1.2, h: 0.3, ph: 0.86, spd: 0.92 }, { x: 0, h: 0.45, ph: 1.08, spd: 1 }, { x: 1.2, h: 0.18, ph: 0.86, spd: 1.08 }];
  function texSweep(T) {
    return canvasTex(T, 4, 512, function (x, w, h) {
      var g = x.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, '#1b2a7a'); g.addColorStop(0.3, '#3a55c8'); g.addColorStop(0.42, '#b9c8ff'); g.addColorStop(0.62, '#eef2ff'); g.addColorStop(1, '#ffffff');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
  }
  function sweepGeo(T) {
    var pts = [], i, R = 1.3;
    for (i = 0; i <= 10; i++) pts.push([0, 7 - i * 0.8]);
    for (i = 1; i <= 16; i++) { var a = i / 16 * Math.PI / 2; pts.push([R - R * Math.cos(a), -1 - R * Math.sin(a)]); }
    for (i = 1; i <= 8; i++) pts.push([R + i * 1.4, -1 - R]);
    var len = [0]; for (i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var L = len[len.length - 1], pos = [], uv = [], idx = [], W = 40;
    pts.forEach(function (p, k) { [-W / 2, W / 2].forEach(function (x, s) { pos.push(x, p[0], p[1]); uv.push(s, len[k] / L); }); });
    for (i = 0; i < pts.length - 1; i++) { var a0 = i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function podLabel(T) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    t.set = function (txt) { var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#0b1240'; x.font = '800 96px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; var s = txt; while (x.measureText(s).width > 980 && s.length > 3) s = s.slice(0, -1); x.fillText(s, 512, 84); t.needsUpdate = true; };
    return t;
  }

  function podiumView(en, list, host, ui) {
    var T = en.T, r = en.renderer, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1.8, 0.1, 60);
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    scene.add(new T.HemisphereLight(0xffffff, 0x8090c8, 1.9));
    var key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(2.5, 5, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    var kc = key.shadow.camera; kc.left = -4; kc.right = 4; kc.top = 4; kc.bottom = -2; kc.near = 1; kc.far = 20; key.shadow.bias = -0.0006; key.shadow.radius = 6; scene.add(key);
    var fill = new T.DirectionalLight(0xdfe7ff, 1.2); fill.position.set(-5, 2.5, 4); scene.add(fill);
    var rim = new T.DirectionalLight(0xffffff, 1.4); rim.position.set(0, 4, -4); scene.add(rim);
    var sweep = new T.Mesh(sweepGeo(T), new T.MeshStandardMaterial({ map: texSweep(T), roughness: 0.95 })); sweep.receiveShadow = true; scene.add(sweep);

    var white = new T.MeshStandardMaterial({ color: 0xf7f8fc, roughness: 0.45 }), blue = new T.MeshStandardMaterial({ color: 0x4163E5, roughness: 0.4, emissive: 0x10206a });
    var group = new T.Group(); scene.add(group);
    var slots = POD.map(function (d) {
      var R = 0.5, g = new T.Group(); g.position.set(d.x, 0, 0); group.add(g);
      var cyl = new T.Mesh(new T.CylinderGeometry(R, R, d.h, 72), white); cyl.position.y = d.h / 2; cyl.castShadow = cyl.receiveShadow = true; g.add(cyl);
      var band = new T.Mesh(new T.CylinderGeometry(R + 0.004, R + 0.004, 0.018, 72, 1, true), blue); band.position.y = d.h - 0.012; g.add(band);
      var lt = podLabel(T), lab = new T.Mesh(new T.CylinderGeometry(R + 0.003, R + 0.003, Math.min(0.16, d.h * 0.55), 48, 1, true, -0.95, 1.9), new T.MeshBasicMaterial({ map: lt, transparent: true, toneMapped: false }));
      lab.position.y = d.h * 0.48; g.add(lab);
      var ring = new T.Mesh(new T.RingGeometry(0.3, 0.42, 64), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: 2, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = d.h + 0.004; g.add(ring);
      var hold = new T.Group(); hold.position.y = d.h; g.add(hold);
      return { d: d, g: g, hold: hold, ring: ring, label: lt, cur: null, old: null, t: 1, out: 1, off: 0, osc: 0 };
    });
    var setI = 0, lastSet = 0, paused = false, held = false, dragS = null;
    var build = function (k, slot) {
      var m = byKey[k]; if (!m || !m.p) return null;
      var obj = M.product(T, m, slot.d.ph, en), u = obj.userData;
      var cap = m.kind === 'box' ? 0.92 : 1.1; if (u.w > cap) { obj = M.product(T, m, slot.d.ph * cap / u.w, en); u = obj.userData; }
      obj.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } o.__slot = slot; });
      return { m: m, p: m.p, obj: obj, box: m.kind === 'box' };
    };
    var showSet = function (i, instant) {
      setI = (i + POD_SETS.length) % POD_SETS.length; lastSet = performance.now();
      POD_SETS[setI].forEach(function (k, j) {
        var s = slots[j], it = build(k, s);
        if (s.old) s.hold.remove(s.old.obj);
        if (instant && s.cur) { s.hold.remove(s.cur.obj); s.old = null; } else s.old = s.cur;
        s.cur = it; if (it) s.hold.add(it.obj);
        s.out = s.old ? 0 : 1; s.t = instant || RM ? 1 : 0; s.delay = j * 0.15 + (s.old ? 0.42 : 0); s.off = 0; s.osc = 0;
        if (RM && s.old) { s.hold.remove(s.old.obj); s.old = null; }
        s.label.set(it ? E.gameName(it.p.game) : '');
      });
      ui.set(slots.map(function (s) { return s.cur; }), setI, POD_SETS.length);
      en.wake(2500);
    };
    var view = { host: host, scene: scene, cam: cam, ready: false, slots: slots };
    var geo = { D: 6, ly: 1, cx: 0 };
    view.resize = function (W, H) {
      var a = W / H, ph = a < 1.1, tan = Math.tan(15 * Math.PI / 180); cam.fov = 30;
      if (ph) { var visW = 4.05, visH = visW / a; geo = { ph: true, D: visH / (2 * tan), ly: 0.66 * visH / 2, cx: 0 }; }
      else { var vH = 2.85 * clamp(1.75 / a, 0.9, 1.2), vW = vH * a; geo = { ph: false, D: vH / (2 * tan), ly: 0.76, cx: -0.12 * vW }; }
    };
    view.frame = function (dt, now) {
      if (!RM && !paused && !held && view.ready && now - lastSet > 6000) showSet(setI + 1);
      slots.forEach(function (s, j) {
        if (s.old) {
          s.out = Math.min(1, s.out + dt / 0.5); var e = ease(s.out);
          s.old.obj.position.set(e * 6, e * 0.35, 0); if (s.out >= 1) { s.hold.remove(s.old.obj); s.old = null; }
        }
        if (!s.cur) return;
        var o = s.cur.obj;
        if (s.t < 1) {
          s.delay -= dt;
          if (s.delay > 0) o.visible = false;
          else {
            o.visible = true; s.t = Math.min(1, s.t + dt / 0.7);
            var k = s.t, fall = clamp(k / 0.55, 0, 1), y = 2.6 * (1 - fall * fall), sq = k > 0.55 ? Math.sin(clamp((k - 0.55) / 0.45, 0, 1) * Math.PI) * Math.exp(-(k - 0.55) * 4) : 0;
            o.position.set(0, y, 0); o.scale.set(1 + sq * 0.09, 1 - sq * 0.13, 1 + sq * 0.09);
            if (k > 0.55) { var rk = clamp((k - 0.55) / 0.45, 0, 1); s.ring.material.opacity = 0.9 * (1 - rk); s.ring.scale.setScalar(1 + rk * 0.9); }
          }
        } else { o.visible = true; o.position.set(0, 0, 0); o.scale.set(1, 1, 1); s.ring.material.opacity = 0; }
        /* the cut-outs are photos of the real box: rock gently so the art always faces out */
        if (RM) { o.rotation.y = -0.22; return; }
        if (dragS !== s) s.off += (0 - s.off) * Math.min(1, dt * 2.2);
        if (s.t >= 1) s.osc += dt * s.d.spd * 0.55;
        o.rotation.y = Math.sin(s.osc - 0.6) * 0.3 + s.off;
      });
      cam.position.set(geo.cx, geo.ly, geo.D); cam.lookAt(geo.cx, geo.ly, 0);
      return true;
    };
    view.after = function () {
      var v = new T.Vector3();
      ui.place(slots.map(function (s) { s.g.getWorldPosition(v); v.z += 0.5; return en.project(v); }));
    };
    view.go = function (d) { showSet(setI + d, RM); };
    view.pause = function (p) { paused = p; lastSet = performance.now(); };
    view.hold = function (h) { held = h; if (!h) lastSet = performance.now(); };
    view.isPaused = function () { return paused; };

    host.style.touchAction = 'pan-y';
    var down = null, targets = function () { return slots.map(function (s) { return s.cur ? s.cur.obj : s.g; }); };
    host.addEventListener('pointerdown', function (e) {
      if (!en.is(view)) return;
      var h = en.pick(e, targets())[0];
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, s: h ? h.object.__slot : null, type: e.pointerType };
      if (down.s && e.pointerType === 'mouse') { dragS = down.s; try { host.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    });
    host.addEventListener('pointermove', function (e) {
      if (!down) {
        if (e.pointerType === 'mouse' && en.is(view)) { var h = en.pick(e, targets())[0]; host.style.cursor = h && h.object.__slot ? 'grab' : ''; }
        return;
      }
      var dx = e.clientX - down.lx; down.lx = e.clientX;
      if (dragS && !RM) dragS.off = clamp(dragS.off + dx * 0.012, -0.9, 0.9);
    });
    host.addEventListener('pointerup', function (e) {
      if (!down) return; var d = down; down = null; var s = dragS; dragS = null;
      var tdx = e.clientX - d.x, tdy = e.clientY - d.y;
      if (d.type !== 'mouse' && Math.abs(tdx) > 45 && Math.abs(tdx) > Math.abs(tdy) * 1.3) { view.go(tdx < 0 ? 1 : -1); return; }
      if (Math.abs(tdx) + Math.abs(tdy) < 8 && d.s && d.s.cur) { location.href = 'product.html?h=' + encodeURIComponent(d.s.cur.p.h); return; }
      
    });
    host.addEventListener('pointercancel', function () { down = null; dragS = null; });
    host.addEventListener('mouseenter', function () { view.hold(true); }); host.addEventListener('mouseleave', function () { view.hold(false); });
    showSet(0, true);
    if (!RM) slots.forEach(function (s, j) { s.t = 0; s.delay = 0.35 + j * 0.15; });
    en.loaded(scene).then(function () { view.ready = true; lastSet = performance.now(); en.wake(300); });
    return view;
  }

  function initPodium(hero, host, en, list) {
    hero.classList.add('pod');
    var h1 = $('#h-case'); if (h1) h1.textContent = 'Sealed cards, straight from our shelves';
    var hint = $('#flHint'); if (hint) hint.textContent = 'Drag a box to spin it. Click it for the details.';
    var tags = document.createElement('div'); tags.className = 'pd-tags';
    var ctl = document.createElement('div'); ctl.className = 'pd-ctl';
    ctl.innerHTML = '<button type="button" data-d="-1" aria-label="Previous set"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg></button><button type="button" class="pp" aria-label="Pause"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="pa" d="M7 4v12M13 4v12"/><path class="pl" d="M7 4l9 6-9 6z"/></svg></button><span aria-live="polite"></span><button type="button" data-d="1" aria-label="Next set"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 4 6 6-6 6"/></svg></button>';
    hero.appendChild(tags); hero.appendChild(ctl);
    var ui = {
      set: function (its, i, n) {
        tags.innerHTML = its.map(function (it) { return it ? '<a class="pd-tag" href="product.html?h=' + encodeURIComponent(it.p.h) + '"><b>' + esc(E.short(it.p)) + '</b><span>' + money(it.p.price) + '</span></a>' : '<span></span>'; }).join('');
        $('span', ctl).textContent = 'Set ' + (i + 1) + ' of ' + n;
      },
      place: function (pts) { $$('.pd-tag', tags).forEach(function (t, i) { var p = pts[i]; if (p) t.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y + 14) + 'px) translateX(-50%)'; }); }
    };
    var view = podiumView(en, list, host, ui);
    en.add(view); V.counter = view;
    ctl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('pp')) { var p = !view.isPaused(); view.pause(p); ctl.classList.toggle('paused', p); b.setAttribute('aria-label', p ? 'Play' : 'Pause'); }
      else view.go(+b.getAttribute('data-d'));
    });
    hero.addEventListener('focusin', function () { view.hold(true); }); hero.addEventListener('focusout', function () { view.hold(false); });
    if (RM) ctl.classList.add('paused');
  }

  function initCounter() {
    var stage = $('#ctr'); if (!stage) return;
    var host = $('#ctrGl', stage), hero = $('#case') || stage;
    var boot = function () {
      engine().then(function (r) {
        if (!r.en) { stage.classList.add('no-gl'); return; }
        var en = r.en;
        if (new URLSearchParams(location.search).get('hero') !== 'table') { initPodium(hero, host, en, r.list); return; }
        var keys = document.createElement('div'); keys.className = 'ctr-keys';
        var panel = document.createElement('div'); panel.className = 'ctr-panel fl-tag'; panel.hidden = true;
        panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Picked up from the table');
        stage.appendChild(keys); hero.appendChild(panel);
        var opener = null, btns = [], shut = 0, lastTick = 0, nextEl = document.createElement('a');
        nextEl.className = 'tb-next'; nextEl.href = 'events.html'; nextEl.hidden = true; hero.appendChild(nextEl);
        var ui = {
          opener: function (b) { opener = b; },
          show: function (it) {
            var p = it.p;
            if (it.kind === 'ev') {
              var v = it.ev;
              panel.innerHTML = '<p class="g">' + esc(v.when + ', ' + v.time) + '</p><h3 id="ctrT" tabindex="-1">' + esc(v.title) + '</h3><p class="gm">' + esc(v.game) + '</p>' +
                '<div class="acts"><a class="btn" href="' + esc(v.href) + '"' + (v.melee ? ' target="_blank" rel="noopener"' : '') + '>' + (v.melee ? 'Sign up' : 'Details') + '</a><a class="btn line" href="events.html">All events</a></div>' +
                '<button class="x" type="button" data-a="close" aria-label="Put the card back">' + X + '</button>';
              panel.hidden = false; hero.classList.add('opened'); shut = 0;
              requestAnimationFrame(function () { panel.classList.add('on'); var t = $('#ctrT', panel); if (t) t.focus({ preventScroll: true }); });
              return;
            }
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
          putBack: function () { putBack(); },
          tick: function (vw) {
            var now = Date.now(); if (now - lastTick < 1000 || !vw.next) return; lastTick = now;
            var ms = new Date(vw.next.start).getTime() - now, txt;
            if (ms <= 0) txt = 'On now'; else { var m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); txt = 'Starts in ' + (d ? d + ' d ' : '') + (d || h ? h + ' h ' : '') + (m % 60) + ' min'; }
            nextEl.innerHTML = '<span>Next at the table</span><b>' + esc(vw.next.title) + '</b><small>' + esc(vw.next.when + ', ' + vw.next.time) + '. ' + txt + '</small>';
            nextEl.hidden = false;
          }
        };
        var view = tableView(en, r.list, host, ui);
        en.add(view);
        V.counter = view;
        keys.innerHTML = view.items.map(function (it, i) { return '<button type="button" data-i="' + i + '">' + (it.kind === 'ev' ? 'Event card: ' + esc(it.ev.title + ', ' + it.ev.when + ' ' + it.ev.time) : it.kind === 'die' ? 'Roll the dice' : 'Take off the table: ' + esc(E.short(it.p)) + ', ' + money(it.p.price)) + '</button>'; }).join('');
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
        if (hint) hint.textContent = 'Pick up an event card or a prize box, or roll the dice.';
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
