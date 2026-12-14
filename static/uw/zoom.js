/* Image zoom for project images: click opens a full-screen viewer; wheel / pinch / double-click zoom, drag to pan,
   arrows step through the page's images, Esc or the backdrop closes. Targets: a.ds-plate (datasheet figures) and
   img[data-full] (project rows). Without JS the links still open the full-size file. */
(function () {
  var items = [], i = 0, ov, im, cap, cnt, s = 1, x = 0, y = 0, pts = {}, d0 = 0, s0 = 1, drag = null, last = 0;
  function collect() {
    items = [];
    document.querySelectorAll('a.ds-plate, img[data-full]').forEach(function (el) {
      var img = el.tagName === 'IMG' ? el : el.querySelector('img');
      if (!img) return;
      var src = el.tagName === 'IMG' ? el.dataset.full : el.getAttribute('href');
      var k = items.length; items.push({ src: src, alt: img.alt || '' });
      el.addEventListener('click', function (e) { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(k); });
      if (el.tagName === 'IMG') { el.style.cursor = 'zoom-in'; el.tabIndex = 0; el.setAttribute('role', 'button');
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(k); } }); }
    });
  }
  function build() {
    ov = document.createElement('div'); ov.className = 'uwz'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Image viewer');
    ov.innerHTML = '<div class="uwz-stage"><img alt=""></div><div class="uwz-bar"><span class="uwz-cap"></span><span class="uwz-n mono"></span>' +
      '<button type="button" class="uwz-b" data-a="out" aria-label="Zoom out">−</button><button type="button" class="uwz-b" data-a="in" aria-label="Zoom in">+</button>' +
      '<button type="button" class="uwz-b" data-a="fit" aria-label="Fit to screen">Fit</button><button type="button" class="uwz-b" data-a="x" aria-label="Close">✕</button></div>' +
      '<button type="button" class="uwz-nav prev" data-a="prev" aria-label="Previous image">‹</button><button type="button" class="uwz-nav next" data-a="next" aria-label="Next image">›</button>';
    document.body.appendChild(ov);
    im = ov.querySelector('img'); cap = ov.querySelector('.uwz-cap'); cnt = ov.querySelector('.uwz-n');
    ov.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]');
      if (a) { var A = a.dataset.a; if (A === 'x') close(); else if (A === 'in') zoomAt(1.6); else if (A === 'out') zoomAt(1 / 1.6); else if (A === 'fit') fit(); else step(A === 'next' ? 1 : -1); return; }
      if (e.target.classList.contains('uwz-stage') && s <= 1.01) close();
    });
    var st = ov.querySelector('.uwz-stage');
    st.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
    st.addEventListener('dblclick', function (e) { if (s > 1.05) fit(); else zoomAt(2.5, e.clientX, e.clientY); });
    st.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = [e.clientX, e.clientY]; st.setPointerCapture(e.pointerId);
      var k = Object.keys(pts);
      if (k.length === 2) { var a = pts[k[0]], b = pts[k[1]]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); s0 = s; drag = null; }
      else drag = { x: e.clientX - x, y: e.clientY - y };
    });
    st.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = [e.clientX, e.clientY];
      var k = Object.keys(pts);
      if (k.length === 2 && d0) { var a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((s0 * d / d0) / s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      else if (drag && s > 1.01) { x = e.clientX - drag.x; y = e.clientY - drag.y; apply(); }
    });
    function up(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) d0 = 0; if (!Object.keys(pts).length) drag = null;
      var now = Date.now(); if (e.pointerType === 'touch' && now - last < 280) { if (s > 1.05) fit(); else zoomAt(2.5, e.clientX, e.clientY); } last = now; }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === '+' || e.key === '=') zoomAt(1.6); else if (e.key === '-') zoomAt(1 / 1.6); else if (e.key === '0') fit();
    });
  }
  function apply() { im.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; ov.classList.toggle('zoomed', s > 1.01); }
  function fit() { s = 1; x = 0; y = 0; apply(); }
  function zoomAt(f, cx, cy) {
    var ns = Math.min(8, Math.max(1, s * f)); f = ns / s;
    var r = ov.querySelector('.uwz-stage').getBoundingClientRect();
    if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
    var ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    x = ox - (ox - x) * f; y = oy - (oy - y) * f; s = ns; if (s <= 1) { x = 0; y = 0; } apply();
  }
  function show() { var it = items[i]; im.src = it.src; im.alt = it.alt; cap.textContent = it.alt; cnt.textContent = (i + 1) + ' / ' + items.length;
    ov.classList.toggle('single', items.length < 2); fit(); }
  function step(dir) { i = (i + dir + items.length) % items.length; show(); }
  var back = null;
  function open(k) { if (!ov) build(); back = document.activeElement; i = k; show(); ov.hidden = false; document.documentElement.classList.add('uwz-open');
    ov.querySelector('[data-a="x"]').focus(); }
  function close() { ov.hidden = true; document.documentElement.classList.remove('uwz-open'); im.removeAttribute('src'); if (back) back.focus(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', collect); else collect();
})();
