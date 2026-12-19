/* Project image slideshows (layouts/partials/uw/slides.html): arrows, dots, swipe, and a slow auto-advance while
   the slideshow is on screen and not hovered or focused. Reduced motion: no auto-advance. */
(function () {
  var RM = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-slides]').forEach(function (box) {
    var imgs = [].slice.call(box.querySelectorAll('.slide')), dots = [].slice.call(box.querySelectorAll('.slide-dot'));
    var kind = box.querySelector('.slide-kind'), i = 0, timer = null, seen = false, hold = false;
    function show(k) {
      i = (k + imgs.length) % imgs.length;
      imgs.forEach(function (im, j) { im.classList.toggle('on', j === i); if (j === i) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === i); d.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      if (kind) kind.textContent = imgs[i].dataset.kind || '';
    }
    function arm() {
      clearInterval(timer); timer = null;
      if (seen && !hold && !RM.matches) timer = setInterval(function () { show(i + 1); }, 6000);
    }
    box.querySelectorAll('.slide-btn').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); show(i + Number(b.dataset.dir)); arm(); });
    });
    dots.forEach(function (d) { d.addEventListener('click', function (e) { e.preventDefault(); show(Number(d.dataset.i)); arm(); }); });
    /* swipe on touch screens */
    var x0 = null;
    box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    box.addEventListener('pointerup', function (e) {
      if (x0 === null) return; var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); arm(); }
    });
    box.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hold = true; arm(); } });
    box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { hold = false; arm(); } });
    box.addEventListener('focusin', function () { hold = true; arm(); });
    box.addEventListener('focusout', function () { hold = false; arm(); });
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; arm(); }, { threshold: 0.4 }).observe(box);
  });
})();
