/* Metrics bar: count each number up from 0 when the bar scrolls into view.
   The final value is already in the HTML, so without JS (or with reduced motion) it just shows. */
(function () {
  if (window.__uwCount) return; window.__uwCount = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var els = document.querySelectorAll('.metrics dd[data-count]');
  if (!els.length || reduce || !('IntersectionObserver' in window)) return;
  function run(el) {
    var to = +el.dataset.count, full = el.textContent, tail = full.slice(String(to).length);
    var dur = 900 + Math.min(to, 200) * 4, t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (k < 1 ? Math.round(to * e) : to) + (k < 1 ? '' : tail);
      if (k < 1) requestAnimationFrame(step); else el.textContent = full;
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); run(en.target); } });
  }, { threshold: 0.6 });
  els.forEach(function (el) { io.observe(el); });
})();
