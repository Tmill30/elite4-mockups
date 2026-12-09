/* V2 Showcase grids: product tiles you can handle (CSS only, no WebGL).
   Pointer tilts the tile and a light follows it; singles turn to their back photo
   on hover or a long press; boxed products with a model show their real side on hover. */
(function () {
  'use strict';
  var M = window.E4M, ASSET = window.E4 && window.E4.asset;
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var boxes = {};
  if (M && FINE) M.list().then(function (l) { l.forEach(function (m) { if (m.kind === 'box' && m.side) boxes[m.handle] = m; }); });

  /* tilt and glare follow the mouse */
  var cur = null, raf = 0, px = 0, py = 0;
  function reset(im) { im.classList.remove('tl'); im.style.removeProperty('--rx'); im.style.removeProperty('--ry'); }
  function apply() {
    raf = 0; if (!cur) return;
    var r = cur.getBoundingClientRect(), x = (px - r.left) / r.width, y = (py - r.top) / r.height, k = RM ? 0.4 : 1;
    cur.style.setProperty('--rx', ((0.5 - y) * 9 * k).toFixed(2) + 'deg');
    cur.style.setProperty('--ry', ((x - 0.5) * 13 * k).toFixed(2) + 'deg');
    cur.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    cur.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    cur.classList.add('tl');
  }
  if (FINE) {
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var im = e.target.closest ? e.target.closest('.pc .im') : null;
      if (cur && cur !== im) reset(cur);
      cur = im; if (!im) return;
      px = e.clientX; py = e.clientY;
      if (im.parentNode.classList.contains('bx3') === false) cube(im);
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (cur) reset(cur); cur = null; });
  }

  /* a boxed product shows its real side: a CSS box built from the model's own faces */
  function cube(im) {
    var pc = im.parentNode, a = pc.querySelector('.tt'); if (!a) return;
    var h = new URL(a.href, location.href).searchParams.get('h'), m = boxes[h];
    if (!m) { pc.classList.add('bx3'); pc.classList.add('no3'); return; }
    var S = im.clientWidth, H = Math.min(S * 0.7, S * 0.62 * m.h / m.w), W = H * m.w / m.h, D = Math.max(H * m.d / m.h, S * 0.08);
    var u = function (f) { return "url('" + ASSET + 'models/' + f + "')"; };
    var c = document.createElement('span'); c.className = 'cube ' + (m.sideAt === 'right' ? 'sr' : 'sl'); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = '--w:' + W.toFixed(1) + 'px;--h:' + H.toFixed(1) + 'px;--d:' + D.toFixed(1) + 'px';
    c.innerHTML = '<i class="f" style="background-image:' + u(m.front) + '"></i><i class="s" style="background-image:' + u(m.side) + '"></i><i class="t" style="background-image:' + u(m.top) + '"></i>';
    im.appendChild(c); pc.classList.add('bx3');
  }

  /* singles: long press turns the card over on touch screens */
  var lp = 0, lpEl = null, lpFired = false;
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    var pc = e.target.closest ? e.target.closest('.pc.flip') : null;
    document.querySelectorAll('.pc.flipped').forEach(function (o) { if (o !== pc) o.classList.remove('flipped'); });
    if (!pc) return;
    lpFired = false; lpEl = pc;
    lp = setTimeout(function () { lpFired = true; pc.classList.toggle('flipped'); if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {} }, 420);
  }, { passive: true });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (t === 'pointermove' && (Math.abs(e.movementX) + Math.abs(e.movementY) < 6)) return; clearTimeout(lp); }, { passive: true });
  });
  document.addEventListener('click', function (e) { if (lpFired && lpEl && lpEl.contains(e.target)) { e.preventDefault(); e.stopPropagation(); lpFired = false; } }, true);
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.pc.flip .im')) e.preventDefault(); });
})();
