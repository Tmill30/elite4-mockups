/* V1 "Refreshed": the counter under the logo ring.
   Hands-on 3D on top of v1.js: the hero counter, the game turntable, the product inspector,
   the bag drop on Add to cart, and depth in the grids. Uses the shared kit (assets/e/models.js).
   Everything here adds to a page that is already complete: without WebGL the photos stay. */
(function () {
  'use strict';
  var E = window.E4, M = window.E4M;
  if (!E || !M) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = M.reduce, FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var CYAN = 0x6BDFF3, VIOLET = 0x9410F9, money = E.money;
  var page = document.body.getAttribute('data-page');
  var V1D = window.V1D = {};
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var near = function (a, b) { return Math.abs(a - b) < 0.0015; };
  var wrapPI = function (a) { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

  /* the logo's light: key light, cyan and violet rims */
  function lights(T, sc, o) {
    o = o || {};
    sc.add(new T.HemisphereLight(0xeef2ff, 0x0b1240, o.hemi || 1.25));
    var key = new T.DirectionalLight(0xffffff, o.key || 2.3); key.position.set(-2.5, 6, 5);
    if (o.shadow) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); var c = key.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -3; c.near = 1; c.far = 20; key.shadow.radius = 5; key.shadow.bias = -0.0008; }
    sc.add(key);
    var cy = new T.PointLight(CYAN, o.rim || 16, 14); cy.position.set(-5, 2.4, 2); sc.add(cy);
    var vi = new T.PointLight(VIOLET, o.rim || 16, 14); vi.position.set(5, 2.2, 1.5); sc.add(vi);
    return key;
  }
  /* a soft glowing ring texture in the logo's cyan to violet */
  var ringTex = null;
  function glowRing(T) {
    if (ringTex) return ringTex;
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d');
    var g = x.createConicGradient ? x.createConicGradient(-Math.PI / 2, 256, 256) : null;
    if (g) { g.addColorStop(0, '#6BDFF3'); g.addColorStop(0.5, '#9410F9'); g.addColorStop(1, '#6BDFF3'); }
    x.lineWidth = 22; x.strokeStyle = g || '#6BDFF3'; x.shadowColor = '#7f5bff'; x.shadowBlur = 34;
    x.beginPath(); x.arc(256, 256, 206, 0, Math.PI * 2); x.stroke(); x.shadowBlur = 0; x.lineWidth = 6; x.globalAlpha = 0.9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(256, 256, 206, 0, Math.PI * 2); x.stroke();
    var rg = x.createRadialGradient(256, 256, 60, 256, 256, 250); rg.addColorStop(0, 'rgba(110,90,255,.22)'); rg.addColorStop(0.8, 'rgba(107,223,243,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalAlpha = 1; x.fillStyle = rg; x.fillRect(0, 0, 512, 512);
    ringTex = new T.CanvasTexture(c); ringTex.colorSpace = T.SRGBColorSpace; return ringTex;
  }
  function glowMesh(T, size) {
    var m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: glowRing(T), transparent: true, blending: T.AdditiveBlending || 2, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
  }
  /* product height in scene units: displays stand taller than flat collections */
  function hOf(m, base) { var ar = m.w / m.h; return base * (ar > 1.3 ? 0.72 : ar > 1.05 ? 0.86 : 1); }
  /* cleaner products than the kit's defaults:
     cut-out displays keep only their front and a dark back (the stacked copies read as smears),
     boxes get a plain lid in the colour of the front's top band instead of a stretched top photo */
  var lidCache = {};
  function lidColor(img) {
    var c = document.createElement('canvas'); c.width = 32; c.height = 32; var x = c.getContext('2d');
    x.drawImage(img, 0, 0, img.width, Math.max(1, img.height * 0.06), 0, 0, 32, 32);
    var d = x.getImageData(0, 0, 32, 32).data, r = 0, g = 0, b = 0, n = 0;
    for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    return n ? [r / n / 255, g / n / 255, b / n / 255] : [0.1, 0.12, 0.3];
  }
  function prod(T, m, hgt, st) {
    var g = M.product(T, m, hgt, st);
    if (g.userData.kind === 'standee') {
      var keep = [g.children[0], g.children[g.children.length - 1]];
      g.children.slice().forEach(function (c) { if (keep.indexOf(c) < 0) g.remove(c); });
      keep[0].position.z = 0.01; keep[1].position.z = -0.01; keep[0].castShadow = true;
    } else {
      var mesh = g.children[0], mats = mesh.material, front = mats[4].map;
      var lid = new T.MeshStandardMaterial({ color: 0x1a2250, roughness: 0.5 });
      mats[2] = lid; mats[3] = lid; mats[5] = lid;
      var paint = function () {
        try { var k = m.key || m.front; var c = lidCache[k] || (lidCache[k] = lidColor(front.image)); lid.color.setRGB(c[0], c[1], c[2], T.SRGBColorSpace); lid.needsUpdate = true; if (st) st.wake(150); } catch (e) {}
      };
      if (front.image && front.image.width) paint(); else { var iv = setInterval(function () { if (front.image && front.image.width) { clearInterval(iv); paint(); } }, 80); setTimeout(function () { clearInterval(iv); }, 8000); }
    }
    return g;
  }
  /* run once the element nears the screen */
  function whenNear(el, fn) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: '300px' }); io.observe(el); }

  /* =================================================================
     HOME: the counter in the hero
     ================================================================= */
  function heroCounter(T, list) {
    var hero = $('#hero'); if (!hero) return;
    var keysOf = function (slide) { return $$('.prod img', slide).map(function (im) { var m = /hero\/([a-z0-9_]+)\.webp/.exec(im.getAttribute('src')); return m && m[1]; }).filter(Boolean); };
    var slides = $$('.slide', hero), byKey = {};
    list.forEach(function (m) { byKey[m.key] = m; });
    var host = document.createElement('div'); host.className = 'h3d'; host.tabIndex = 0;
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', 'Boxes on the counter. Drag or use the arrow keys to pick a box, then press Enter to look closer.');
    var tags = document.createElement('div'); tags.className = 'htags';
    var ins = document.createElement('div'); ins.className = 'hins'; ins.hidden = true;
    var hint = document.createElement('p'); hint.className = 'hhint'; hint.textContent = M.coarse ? 'Drag to turn the counter. Tap a box to look closer.' : 'Drag to turn the counter. Click a box to look closer.';
    host.appendChild(tags); host.appendChild(hint); hero.appendChild(host); hero.appendChild(ins);
    var st = M.stage(T, host, { fov: 30, shadows: true, exposure: 1.05 });
    var sc = st.scene, cam = st.camera;
    lights(T, sc, { shadow: true });
    /* the counter: a glossy navy top, a lit front lip, the ring of light on its surface */
    var counter = new T.Group(); sc.add(counter);
    /* glass-smooth navy top: the boxes show in it as a soft reflection */
    var top = new T.Mesh(new T.PlaneGeometry(18, 5), new T.MeshPhysicalMaterial({ color: 0x0d1a56, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.8 }));
    top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.renderOrder = 2; counter.add(top);
    /* the counter's front: solid, so the reflection only shows in the top */
    var front = new T.Mesh(new T.PlaneGeometry(18, 4), new T.MeshStandardMaterial({ color: 0x0a1648, roughness: 0.55, metalness: 0.1 }));
    front.position.set(0, -2, 2.5); counter.add(front);
    var mirror = new T.Group(); counter.add(mirror);
    var fade = function (mm) { var c = mm.clone(); c.transparent = true; c.opacity = 0.3; c.side = 2; c.depthWrite = false; return c; };
    var lip = new T.Mesh(new T.BoxGeometry(18.04, 0.035, 0.04), new T.MeshBasicMaterial({ color: CYAN })); lip.position.set(0, 0.0, 2.51); counter.add(lip);
    /* a hard white pool of light from a lamp above, instead of a glow ring */
    var lamp = new T.SpotLight(0xffffff, 120, 30, 0.42, 0.55, 1.4); lamp.position.set(0.6, 9, 4); lamp.target.position.set(0.6, 0, 0); sc.add(lamp); sc.add(lamp.target);
    var items = [], cur = -1, hover = -1, sel = 0, insp = -1, boxTurn = false;
    var orb = M.orbit(host, { yawOnly: true, yawMin: -0.55, yawMax: 0.55, speed: 0.006, onChange: function () { st.wake(400); }, onHover: hoverAt });
    function shortName(m, slide) { var d = $('.prod img[src*="/' + m.key + '.webp"]', slide); var ch = d && d.parentNode.querySelector('.chip small'); return ch ? ch.textContent : m.title; }
    /* boxes stand side by side by their real widths, alternating a little forward and back */
    var span = 7;
    function layout(gs) {
      var n = gs.length, gap = 0.15, ws = gs.map(function (g) { return g.userData.w * 0.94; }), tot = ws.reduce(function (a, b) { return a + b; }, 0) + gap * (n - 1), x = -tot / 2;
      span = Math.max(4.2, tot);
      return gs.map(function (g, i) { var c = x + ws[i] / 2; x += ws[i] + gap; var r = (i - (n - 1) / 2); return { x: c, z: 0.9 - Math.abs(r) * 0.9 + (i % 2 ? -0.35 : 0.2), yaw: r * -0.32 }; });
    }
    function live() { return items.filter(function (it) { return !it.leave; }); }
    function show(si) {
      if (si === cur) return; cur = si; exitInspect(true);
      items.forEach(function (it) { it.leave = true; it.ty = -0.2; it.tx = it.x + 6; it.ts = 0.6; it.delay = 0; });
      var keys = keysOf(slides[si]).filter(function (k) { return byKey[k]; });
      var gs = keys.map(function (k) { return prod(T, byKey[k], hOf(byKey[k], 3.0), st); }), L = layout(gs);
      if (st.onResize) st.onResize(st.size().w, st.size().h);
      keys.forEach(function (k, i) {
        var m = byKey[k], g = gs[i], it = { m: m, g: g, x: L[i].x, z: L[i].z, yaw: L[i].yaw, name: shortName(m, slides[si]) };
        g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.userData.item = it; } });
        /* new boxes drop onto the counter from above, one after another */
        it.cx = L[i].x - 1.2; it.cy = 3.2; it.cz = L[i].z; it.cs = 1; it.cyaw = L[i].yaw - 0.7;
        it.tx = L[i].x; it.ty = 0; it.tz = L[i].z; it.ts = 1; it.tyaw = L[i].yaw; it.delay = 0.25 + i * 0.1;
        if (RM) { it.cx = it.tx; it.cy = 0; it.cyaw = it.tyaw; it.delay = 0; }
        it.gm = prod(T, m, hOf(m, 3.0), st);
        it.gm.traverse(function (o) { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(fade) : fade(o.material); o.renderOrder = 1; });
        counter.add(g); mirror.add(it.gm); items.push(it);
      });
      tags.innerHTML = live().map(function (it) {
        var p = it.m.p;
        return '<a class="htag" href="product.html?h=' + encodeURIComponent(it.m.handle) + '"><small>' + E.esc(it.name) + '</small><b>' + (p ? money(p.price) : '') + '</b></a>';
      }).join('');
      tagEls = $$('.htag', tags); sel = 0; st.wake(1800);
    }
    function hoverAt(e) {
      if (insp > -1 || orb.dragging) return;
      var h = st.pick(e, live().map(function (it) { return it.g; })), it = h[0] && h[0].object.userData.item, i = it ? live().indexOf(it) : -1;
      if (i !== hover) { hover = i; host.style.cursor = i > -1 ? 'pointer' : ''; st.wake(500); }
    }
    host.addEventListener('pointerleave', function () { if (insp < 0) { hover = -1; st.wake(400); } });
    host.addEventListener('click', function (e) {
      if (e.target.closest('a,button') || insp > -1) return;
      var h = st.pick(e, live().map(function (it) { return it.g; })), it = h[0] && h[0].object.userData.item;
      if (it) inspect(live().indexOf(it));
    });
    host.addEventListener('keydown', function (e) {
      if (e.target !== host) return;
      var L2 = live();
      if (insp > -1) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); exitInspect(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); turnInsp(e.key === 'ArrowRight' ? 0.5 : -0.5); }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { sel = (Math.max(0, hover) + (e.key === 'ArrowRight' ? 1 : -1) + L2.length) % L2.length; hover = sel; st.wake(500); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inspect(hover > -1 ? hover : sel); }
    }, true);
    tags.addEventListener('focusin', function (e) { var a = e.target.closest('.htag'); if (a) { hover = tagEls.indexOf(a); st.wake(400); } });
    tags.addEventListener('focusout', function () { hover = -1; st.wake(400); });
    function turnInsp(d) { var it = live()[insp]; if (!it) return; it.tyaw += d; if (!boxTurn) it.tyaw = Math.max(-0.62, Math.min(0.62, it.tyaw)); st.wake(900); }
    function inspect(i) {
      var L2 = live(), it = L2[i]; if (!it) return;
      insp = i; hero.classList.add('inspecting'); hover = -1;
      L2.forEach(function (o, j) { if (j !== i) { o.tz = o.z - 1.7; o.ts = 0.8; o.ty = 0; } });
      it.tx = 0; it.tz = 1.05; it.ty = 0.1; it.ts = 1.3; it.tyaw = 0.42;
      var p = it.m.p; boxTurn = it.m.kind === 'box';
      ins.innerHTML = '<p class="hn">' + E.esc(p ? E.short(p) : it.m.title) + '</p><p class="hp">' + (p ? money(p.price) : '') + '</p><p class="hd">' + (boxTurn ? 'Drag to turn it all the way round.' : 'Drag to turn it.') + '</p>' +
        '<div class="hb">' + (p ? '<button class="btn" type="button" data-hadd>Add to cart</button>' : '') + '<a class="btn ghost" href="product.html?h=' + encodeURIComponent(it.m.handle) + '">View product</a><button class="hx" type="button" data-hx>Back to the counter</button></div>';
      ins.hidden = false; orb.yaw = 0; orb.vy = 0; if (window.V1H) window.V1H.hold(true);
      setTimeout(function () { var b = $('[data-hadd]', ins) || $('[data-hx]', ins); if (b) b.focus({ preventScroll: true }); }, 40);
      st.wake(1500);
    }
    function exitInspect(silent) {
      if (insp < 0) return;
      live().forEach(function (o) { o.tx = o.x; o.tz = o.z; o.ty = 0; o.ts = 1; o.tyaw = o.yaw; });
      insp = -1; ins.hidden = true; hero.classList.remove('inspecting'); if (window.V1H) window.V1H.hold(false);
      if (!silent) host.focus({ preventScroll: true });
      st.wake(1300);
    }
    ins.addEventListener('click', function (e) {
      if (e.target.closest('[data-hx]')) { exitInspect(); return; }
      var a = e.target.closest('[data-hadd]'); if (a) { var it = live()[insp]; if (it && it.m.p) window.V1add(it.m.p.h, 1, a); }
    });
    ins.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); exitInspect(); } });
    /* while inspecting, dragging turns the box instead of the counter */
    var dragX = null;
    host.addEventListener('pointerdown', function (e) { if (insp > -1 && !e.target.closest('.hins')) dragX = e.clientX; });
    host.addEventListener('pointermove', function (e) { if (insp > -1 && dragX !== null) { turnInsp((e.clientX - dragX) * 0.012); dragX = e.clientX; } });
    addEventListener('pointerup', function () { dragX = null; });
    var v3 = new T.Vector3(), tagEls = [];
    /* camera: starts nose to the box art, pulls back to the counter, then drifts */
    var camEnd = { x: 0, y: 2, z: 10, lx: 0, ly: 1.1 }, intro = RM ? 1 : 0, clock = 0;
    var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
    function place(e, sway) {
      cam.position.set(e.x + sway, e.y + sway * 0.12, e.z); cam.lookAt(e.lx + sway * 0.4, e.ly, 0);
    }
    st.onFrame(function (dt) {
      var busy = orb.update(dt), k = RM ? 1 : Math.min(1, dt * 7.5);
      clock += dt;
      if (intro < 1) {
        intro = Math.min(1, intro + dt / 3.0); var e = ease(intro), L0 = live(), c = L0[Math.min(1, L0.length - 1)];
        var fx = c ? c.tx : 0, fy = c ? c.g.userData.h * 0.55 : 1.2;
        cam.position.set(lerp(fx - 0.2, camEnd.x, e), lerp(fy, camEnd.y, e), lerp(2.3, camEnd.z, e));
        cam.lookAt(lerp(fx, camEnd.lx, e), lerp(fy, camEnd.ly, e), 0);
        busy = true;
      } else if (!RM && insp < 0) { place(camEnd, Math.sin(clock * 0.32) * 0.35); busy = true; }
      else place(camEnd, 0);
      if (insp > -1) orb.yaw = 0;
      counter.rotation.y = orb.yaw;
      var L2 = live();
      items = items.filter(function (it) {
        if (it.delay > 0) { it.delay -= dt; busy = true; it.g.visible = it.gm.visible = false; return true; }
        it.g.visible = it.gm.visible = true;
        var lift = (L2.indexOf(it) === hover && insp < 0) ? 0.16 : 0;
        it.cx = lerp(it.cx, it.tx, k); it.cy = lerp(it.cy, it.ty + lift, RM ? 1 : Math.min(1, dt * 8)); it.cz = lerp(it.cz, it.tz, k); it.cs = lerp(it.cs, it.ts, k); it.cyaw = lerp(it.cyaw, it.tyaw, k);
        it.g.position.set(it.cx, it.cy, it.cz); it.g.scale.setScalar(it.cs); it.g.rotation.y = it.cyaw;
        it.gm.position.set(it.cx, -it.cy, it.cz); it.gm.scale.set(it.cs, -it.cs, it.cs); it.gm.rotation.y = it.cyaw;
        if (!(near(it.cx, it.tx) && near(it.cy, it.ty + lift) && near(it.cz, it.tz) && near(it.cs, it.ts) && near(it.cyaw, it.tyaw))) busy = true;
        if (it.leave && Math.abs(it.cx - it.tx) < 0.2) { counter.remove(it.g); mirror.remove(it.gm); return false; }
        return true;
      });
      /* price tags ride above each box */
      L2.forEach(function (it, i) {
        var el = tagEls[i]; if (!el) return;
        v3.set(0, it.g.userData.h + 0.12, 0); it.g.localToWorld(v3);
        var s = st.project(v3);
        el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) translate(-50%,-100%)';
        el.classList.toggle('on', i === hover); el.classList.toggle('off', insp > -1 || !it.g.visible);
      });
      return busy;
    });
    st.onResize = function (w, h) {
      /* fit the row of boxes (about 7 units wide, 3.4 tall) into whatever shape the host has */
      var a = w / h, t = Math.tan(15 * Math.PI / 180), wide = w >= 900, share = wide ? 0.48 : 1;
      var dist = Math.max((span - 0.4) / (2 * t * a * share), 4.2 / (2 * t)) + 0.2;
      var off = wide ? -dist * t * a * 0.5 : 0;
      camEnd = { x: off, y: 1.5 + dist * 0.1, z: dist, lx: off, ly: wide ? 1.25 : 1.3 }; lip.visible = !wide;
      if (intro >= 1) place(camEnd, 0);
    };
    st.onResize(st.size().w, st.size().h);
    document.addEventListener('v1:slide', function (e) { show(e.detail); });
    show(Math.max(0, slides.indexOf($('.slide.on', hero))));
    hero.classList.add('gl');
  }

  /* =================================================================
     HOME: the game ring becomes a real turntable
     ================================================================= */
  function ringTurntable(T, list) {
    var R = window.V1R; if (!R || !R.ringEl) return;
    var byKey = {}; list.forEach(function (m) { byKey[m.key] = m; });
    var ringEl = R.ringEl, N = R.RG.length, STEP = Math.PI * 2 / N;
    var keyOf = function (i) { var im = $('img', R.items[i]); var m = im && /hero\/([a-z0-9_]+)\.webp/.exec(im.getAttribute('src')); return m && m[1]; };
    var host = document.createElement('div'); host.className = 'r3d'; host.setAttribute('aria-hidden', 'true');
    ringEl.appendChild(host);
    var st = M.stage(T, host, { fov: 28, exposure: 1.08 });
    var sc = st.scene, cam = st.camera, RAD = 5.4;
    lights(T, sc, { rim: 22, key: 2.1 });
    var spot = new T.SpotLight(0xd9c8ff, 60, 14, 0.42, 0.6); spot.position.set(0, 6.5, RAD + 1.2); spot.target.position.set(0, 0, RAD); sc.add(spot); sc.add(spot.target);
    /* the turntable: a glossy violet floor you see the boxes in, rimmed with the logo's light */
    var floor = new T.Mesh(new T.CircleGeometry(RAD + 1.35, 96), new T.MeshPhysicalMaterial({ color: 0x1a0d46, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.86 }));
    floor.rotation.x = -Math.PI / 2; floor.renderOrder = 2; sc.add(floor);
    var rim = new T.Mesh(new T.TorusGeometry(RAD + 1.35, 0.035, 10, 160), new T.MeshBasicMaterial({ color: VIOLET })); rim.rotation.x = Math.PI / 2; rim.visible = false; sc.add(rim);
    var rim2 = new T.Mesh(new T.TorusGeometry(RAD + 1.22, 0.012, 8, 160), new T.MeshBasicMaterial({ color: CYAN })); rim2.rotation.x = Math.PI / 2; rim2.visible = false; sc.add(rim2);
    var g2 = glowMesh(T, 3.2); g2.position.set(0, 0.01, RAD); g2.visible = false; sc.add(g2);
    var mir = new T.Group(); mir.scale.y = -1; sc.add(mir); /* the reflection under the glass */
    var fade = function (mm) { var c = mm.clone(); c.transparent = true; c.opacity = 0.32; return c; };
    var slots = [];
    for (var i = 0; i < N; i++) {
      var m = byKey[keyOf(i)]; if (!m) { slots.push(null); continue; }
      var hgt = hOf(m, 1.15), g = prod(T, m, hgt, st), gm = prod(T, m, hgt, st);
      g.traverse(function (o) { if (o.isMesh) o.userData.slot = i; });
      gm.traverse(function (o) { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(fade) : fade(o.material); });
      sc.add(g); mir.add(gm);
      slots.push({ g: g, gm: gm, th: i * STEP, kind: m.kind });
    }
    var ang = 0, front = 0;
    function place() {
      slots.forEach(function (s) {
        if (!s) return;
        var rel = wrapPI(s.th + ang), x = RAD * Math.sin(rel), z = RAD * Math.cos(rel), k = (Math.cos(rel) + 1) / 2;
        /* boxes show their sides as they swing round; open displays keep facing the shop */
        var face = s.kind === 'box' ? -rel * 0.4 : 0, s2 = 1 + 1.0 * Math.pow(k, 10);
        s.g.position.set(x, 0, z); s.g.rotation.y = face; s.g.scale.setScalar(s2);
        /* a short reflection that stays inside the glass */
        s.gm.position.set(x, 0, z); s.gm.rotation.y = face; s.gm.scale.set(s2, s2 * 0.4, s2);
      });
    }
    R.on = function (deg, f) { ang = deg * Math.PI / 180; front = f; place(); st.wake(120); };
    ringEl.addEventListener('click', function (e) {
      if (!ringEl.classList.contains('gl') || e.target.closest('a,button')) return;
      var h = st.pick(e, slots.filter(Boolean).map(function (s) { return s.g; })), j = h[0] && h[0].object.userData.slot;
      if (j == null) return;
      if (j === front) location.href = R.items[j].getAttribute('href'); else R.go(j);
    });
    if (FINE) ringEl.addEventListener('pointermove', function (e) { if (!ringEl.classList.contains('gl')) return; var h = st.pick(e, slots.filter(Boolean).map(function (s) { return s.g; })); ringEl.style.cursor = h.length ? 'pointer' : ''; });
    st.onResize = function (w, h) {
      /* the whole turntable in view, seen from a little above so the back row shows over the front */
      var a = w / h, D = Math.max(14.5, 9.6 / (Math.tan(14 * Math.PI / 180) * a));
      cam.position.set(0, D * 0.24, D); cam.lookAt(0, 0.35, 1.5);
    };
    st.onResize(st.size().w, st.size().h);
    R.on(R.ang(), R.front());
    var setOn = function () { ringEl.classList.toggle('gl', !R.phone.matches); st.wake(200); };
    R.phone.addEventListener('change', setOn); setOn();
  }

  /* =================================================================
     PRODUCT PAGE: the inspector
     ================================================================= */
  var FOIL = /holo|full art|illustration|secret|hyper|ultra|special|alternate|alt art|\bex\b|\bgx\b|\bv\b|vmax|vstar|gold|rainbow|shiny|foil|manga|\bsr\b|\bsar\b|\bir\b|\bsir\b|leader|super rare|enchanted|legendary/i;
  function inspector(T, list) {
    var main = $('#mainImg'), h = new URLSearchParams(location.search).get('h'), p = E.get(h);
    if (!main || !p) return;
    var x = E.parse(p), m = M.forHandle(list, p.h), single = x.kind === 'single' && p.type !== 'Graded';
    if (!m && !single) return tiltPhoto(main);
    var host = document.createElement('div'); host.className = 'p3d'; host.setAttribute('aria-hidden', 'true');
    main.appendChild(host); main.classList.add('is3d');
    var zh = $('.zh span', main), zhOld = zh && zh.textContent, zh3 = M.coarse ? 'Drag to turn. Tap for full screen photos.' : 'Drag to turn. Click for full screen photos.';
    if (zh) zh.textContent = zh3;
    var st = M.stage(T, host, { fov: 26, shadows: true, exposure: 1.06 }), sc = st.scene, cam = st.camera;
    var key = lights(T, sc, { shadow: true, rim: 12 }); key.position.set(-1.2, 8, 3.5); var fill = new T.DirectionalLight(0xffffff, single ? 1.6 : 0.7); fill.position.set(0.5, 1.5, 6); sc.add(fill);
    var ground = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: 0.16 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    var glow = glowMesh(T, single ? 2.2 : 2.8); glow.position.y = 0.004; sc.add(glow);
    var obj, hgt;
    if (m) { hgt = hOf(m, 1.9); obj = prod(T, m, hgt, st); obj.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); }
    else {
      hgt = 2.1;
      obj = M.storeCard(T, p.imgs[0], p.imgs[1] || null, hgt, { foil: FOIL.test(p.title + ' ' + (x.rarity || '')) }, st); obj.position.y = hgt / 2 + 0.16;
      var stand = new T.Mesh(new T.BoxGeometry(0.9, 0.06, 0.5), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.55 }));
      stand.position.y = 0.03; sc.add(stand);
    }
    var pivot = new T.Group(); pivot.add(obj); sc.add(pivot);
    var lim = m && m.kind === 'standee' ? 0.62 : null, y0 = single ? -0.35 : 0.68;
    var orb = M.orbit(main, { yaw: y0, yawMin: lim ? -lim : null, yawMax: lim, pitchMin: -0.12, pitchMax: 0.38, speed: 0.009, keyStep: single ? Math.PI : 0.45, onChange: function () { st.wake(500); } });
    var t0 = 0, touched = RM;
    main.addEventListener('pointerdown', function () { touched = true; });
    main.addEventListener('focus', function () { touched = true; });
    /* the card's foil catches a light that follows the pointer */
    var key2 = new T.PointLight(0xffffff, 0, 6); sc.add(key2);
    if (FINE) main.addEventListener('pointermove', function (e) { if (!main.classList.contains('is3d')) return; var r = main.getBoundingClientRect(); key2.position.set(((e.clientX - r.left) / r.width - 0.5) * 5, (0.5 - (e.clientY - r.top) / r.height) * 4 + 1.5, 3); key2.intensity = 9; st.wake(300); });
    main.addEventListener('pointerleave', function () { key2.intensity = 0; st.wake(300); });
    st.onFrame(function (dt) {
      var busy = orb.update(dt);
      /* one slow sway until the visitor takes over; it stops off screen with the loop */
      if (!touched && main.classList.contains('is3d')) { t0 += dt; orb.yaw = y0 + Math.sin(t0 * 0.55) * (lim ? 0.3 : 0.35); busy = true; }
      pivot.rotation.y = orb.yaw; pivot.rotation.x = orb.pitch * 0.5;
      return busy;
    });
    /* fit the model's height, or its width turned 45 degrees, with room to turn */
    var ow = obj.userData.w || hgt * 0.7, od = obj.userData.d || 0.1, reach = Math.sqrt(ow * ow + od * od);
    st.onResize = function (w, h2) { var t = Math.tan(13 * Math.PI / 180), d = Math.max((hgt * 1.45 + 0.4) / (2 * t), (reach * 1.3 + 0.4) / (2 * t * (w / h2))); cam.position.set(0, hgt * 0.5 + d * 0.16, d); cam.lookAt(0, hgt * 0.47, 0); };
    st.onResize(st.size().w, st.size().h);
    /* arrows turn the model; a photo thumb switches to photos; the 3D button switches back */
    main.addEventListener('keydown', function (e) { if (main.classList.contains('is3d') && /^Arrow/.test(e.key)) touched = true; }, true);
    V1D.inspect = { orb: orb, pivot: pivot, obj: obj };
    main.addEventListener('touchend', function (e) { if (main.classList.contains('is3d')) e.stopImmediatePropagation(); }, true);
    var back = document.createElement('button');
    back.type = 'button'; back.className = 'to3d'; back.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5 16.5 6v8L10 17.5 3.5 14V6z"/><path d="M3.5 6 10 9.5 16.5 6M10 9.5v8"/></svg><span>Turn it in 3D</span>';
    back.hidden = true; main.parentNode.insertBefore(back, main.nextSibling);
    var set3d = function (on) { main.classList.toggle('is3d', on); back.hidden = on; if (zh) zh.textContent = on ? zh3 : zhOld; st.wake(300); };
    $$('.thumbs button, .main .gn').forEach(function (b) { b.addEventListener('click', function () { set3d(false); }); });
    back.addEventListener('click', function () { set3d(true); main.focus({ preventScroll: true }); });
  }
  /* photos without a model: tilt with a glare that follows the pointer */
  function tiltPhoto(main) {
    if (!FINE || RM) return;
    main.classList.add('tilt');
    var raf = 0;
    main.addEventListener('pointermove', function (e) {
      if (raf) return; raf = requestAnimationFrame(function () {
        raf = 0; var r = main.getBoundingClientRect(), xx = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5;
        main.style.setProperty('--rx', (-yy * 9).toFixed(2) + 'deg'); main.style.setProperty('--ry', (xx * 11).toFixed(2) + 'deg');
        main.style.setProperty('--gx', ((xx + 0.5) * 100).toFixed(1) + '%'); main.style.setProperty('--gy', ((yy + 0.5) * 100).toFixed(1) + '%');
      });
    });
    main.addEventListener('pointerleave', function () { main.style.setProperty('--rx', '0deg'); main.style.setProperty('--ry', '0deg'); });
  }

  /* =================================================================
     ADD TO CART: the product drops into the paper bag in the header
     ================================================================= */
  V1D.fly = function (btn, p) {
    var bag = $('#cartBtn'); if (!bag || !p) return;
    var card = btn.closest('.pc'), fromImg = card && $('.im img', card);
    var from = fromImg || (btn.closest('.hins') ? $('.h3d') : null) || $('#mainImg') || btn;
    var src = (fromImg && fromImg.currentSrc) || E.img(p.imgs[0], 240);
    bag.classList.remove('dip');
    M.fly(src, from, bag, { lift: -140, endScale: 0.16, spin: -10, ms: 760, cls: 'v1fly' }).then(function () {
      void bag.offsetWidth; bag.classList.add('dip'); setTimeout(function () { bag.classList.remove('dip'); }, 700);
    });
  };

  /* =================================================================
     GRIDS: cards tilt toward the pointer and catch a light
     ================================================================= */
  function gridDepth() {
    if (!FINE || RM) return;
    var raf = 0, curEl = null, ev = null;
    document.addEventListener('pointermove', function (e) {
      var im = e.target.closest && e.target.closest('.pc .im');
      if (im !== curEl) { if (curEl) { curEl.style.removeProperty('--rx'); curEl.style.removeProperty('--ry'); curEl.classList.remove('lit'); } curEl = im; }
      ev = e; if (!im || raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; if (!curEl) return; var r = curEl.getBoundingClientRect(), xx = (ev.clientX - r.left) / r.width - 0.5, yy = (ev.clientY - r.top) / r.height - 0.5;
        curEl.classList.add('lit');
        curEl.style.setProperty('--rx', (-yy * 10).toFixed(2) + 'deg'); curEl.style.setProperty('--ry', (xx * 12).toFixed(2) + 'deg');
        curEl.style.setProperty('--gx', ((xx + 0.5) * 100).toFixed(1) + '%'); curEl.style.setProperty('--gy', ((yy + 0.5) * 100).toFixed(1) + '%');
      });
    }, { passive: true });
  }

  /* =================================================================
     SELL: the counter scale. What you pick lands on the pan; a CSV makes the stack grow
     ================================================================= */
  function sellScale() {
    var drop = $('#drop'), kind = $('#skind'), ok = $('#fileok'); if (!drop || !kind) return;
    var sc = document.createElement('div'); sc.className = 'scale'; sc.setAttribute('aria-hidden', 'true');
    sc.innerHTML = '<div class="sc-post"></div><div class="sc-pan"><div class="sc-stack"></div><span class="sc-tag"></span></div><div class="sc-base"></div>';
    drop.parentNode.insertBefore(sc, drop);
    var stack = $('.sc-stack', sc), tag = $('.sc-tag', sc), rows = 0;
    var piece = { 'Singles': 'card', 'Graded cards': 'slab', 'Sealed product': 'box' };
    function draw() {
      var k = kind.value, n = Math.max(rows, 0), kinds = piece[k] ? [piece[k]] : ['card', 'slab', 'box'];
      var count = Math.min(16, 6 + Math.round(Math.sqrt(n) * 1.4)), html = '';
      for (var i = 0; i < count; i++) { var t = kinds[i % kinds.length]; html += '<i class="sc-' + t + '" style="--i:' + i + '"></i>'; }
      stack.innerHTML = html;
      tag.textContent = n ? n + (n === 1 ? ' row' : ' rows') : k.toLowerCase();
      sc.style.setProperty('--dip', Math.min(16, 4 + count * 0.9) + 'px');
      sc.classList.remove('bump'); void sc.offsetWidth; if (!RM) sc.classList.add('bump');
    }
    kind.addEventListener('change', draw);
    new MutationObserver(function () { var m = /([\d,]+) rows?/.exec(ok.textContent || ''); rows = ok.hidden || !m || /bad/.test(ok.className) ? 0 : +m[1].replace(/,/g, ''); draw(); }).observe(ok, { childList: true, subtree: true, attributes: true });
    draw();
  }

  /* =================================================================
     EVENTS: tonight's event stands on the counter as a folded table tent
     ================================================================= */
  function tent() {
    var t = $('.tonight'); if (!t) return;
    t.classList.add('tent');
    if (!FINE || RM) return;
    var raf = 0;
    t.addEventListener('pointermove', function (e) {
      if (raf) return; raf = requestAnimationFrame(function () {
        raf = 0; var r = t.getBoundingClientRect(), xx = (e.clientX - r.left) / r.width - 0.5, yy = (e.clientY - r.top) / r.height - 0.5;
        t.style.setProperty('--ry', (xx * 8).toFixed(2) + 'deg'); t.style.setProperty('--rx', (4 - yy * 6).toFixed(2) + 'deg');
        t.style.setProperty('--gx', ((xx + 0.5) * 100).toFixed(1) + '%');
      });
    });
    t.addEventListener('pointerleave', function () { t.style.removeProperty('--ry'); t.style.removeProperty('--rx'); });
  }

  /* =================================================================
     BOOT
     ================================================================= */
  /* if the GPU says no, take the 3D layer away and leave the photos as they were */
  function safe(fn, sel, root, after) {
    try { fn(); } catch (err) {
      $$(sel, root).forEach(function (n) { n.parentNode.removeChild(n); });
      [root, $('#hero'), $('#ring')].forEach(function (n) { if (n) n.classList.remove('gl', 'inspecting'); });
      if (after) after();
      if (window.console) console.warn('3D view off:', err && err.message);
    }
  }
  gridDepth();
  if (page === 'sell') sellScale();
  if (page === 'events') tent();
  if (page === 'home') {
    var hero = $('#hero'), ring = $('#ring');
    if (hero) whenNear(hero, function () {
      M.ready().then(function (r) {
        if (!r.T) return;
        safe(function () { heroCounter(r.T, r.list); }, '.h3d,.hins', hero);
        if (window.V1R && window.V1R.ringEl && ring) whenNear(ring, function () { safe(function () { ringTurntable(r.T, r.list); }, '.r3d', ring); });
      });
    });
  } else if (page === 'product') {
    var mainEl = $('#mainImg');
    if (mainEl) whenNear(mainEl, function () { M.ready().then(function (r) { if (!r.T) return tiltPhoto(mainEl); safe(function () { inspector(r.T, r.list); }, '.p3d,.to3d', mainEl.parentNode, function () { mainEl.classList.remove('is3d'); tiltPhoto(mainEl); }); }); });
  }
})();
