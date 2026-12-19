/* UWASIC wire: the XOR gate's output, routed through the page as a real net.
   Logic levels as in the team's pulse animation: red #FF2A1F = 1, gray = 0. A level change travels from the driver
   (the "A" gate in the header) toward the loads at a finite speed, with the same soft front.
   Modes (data-mode on the script tag): trace | net | rail. Home page only. No dependencies. */
(function () {
  var S = document.currentScript, MODE = (S && S.dataset.mode) || 'trace';
  var hdr = document.getElementById('uw-intro'); if (!hdr) return;
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  var RM = matchMedia('(prefers-reduced-motion: reduce)');
  var V = 1400, E = 40, N = 8;                 /* edge speed px/s, soft front width px, steps used to draw the front */
  root.classList.add('uww', 'uww-' + MODE);

  /* ---------- geometry ---------- */
  function grid() {
    var bs = getComputedStyle(document.body), P = parseFloat(bs.getPropertyValue('--grid-p')) || 52.35;
    var ox = parseFloat(bs.getPropertyValue('--grid-x')), oy = parseFloat(bs.getPropertyValue('--grid-y'));
    var c = P * (46.4 + 52.35) / 2 / 52.35;  /* street centre offset inside a cell */
    return { P: P, vx: function (n) { return ox + n * P + c; }, hy: function (n) { return oy + n * P + c; },
      nv: function (x) { return Math.round((x - ox - c) / P); }, nh: function (y) { return Math.round((y - oy - c) / P); } };
  }
  function rect(el) { var r = el.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY, w: r.width, h: r.height }; }
  function textRect(el) {           /* the glyphs, not the block box */
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, rg = document.createRange(), out = null;
    while ((n = w.nextNode())) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n);
      var r = rg.getBoundingClientRect(); var q = { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY };
      out = out ? { l: Math.min(out.l, q.l), t: Math.min(out.t, q.t), r: Math.max(out.r, q.r), b: Math.max(out.b, q.b) } : q; }
    return out;
  }
  function hit(a, b, pad) { return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad; }
  function seg(x0, y0, x1, y1) { return { l: Math.min(x0, x1), r: Math.max(x0, x1), t: Math.min(y0, y1), b: Math.max(y0, y1) }; }
  /* an art element's box at rest (its own entry animation's transform ignored) */
  function artBox(e) {
    try { var b = e.getBBox(); if (!b.width) return null; var m = e.parentNode.getScreenCTM();
      var a = new DOMPoint(b.x, b.y).matrixTransform(m), c = new DOMPoint(b.x + b.width, b.y + b.height).matrixTransform(m);
      return { l: Math.min(a.x, c.x) + scrollX, t: Math.min(a.y, c.y) + scrollY, r: Math.max(a.x, c.x) + scrollX, b: Math.max(a.y, c.y) + scrollY };
    } catch (_) { return null; }
  }
  /* the gate's output: top centre of the A's output stub (art units 224..312 at y -86) */
  function stubTop() {
    var p = hdr.querySelector('.xr'), m = p.getScreenCTM();
    var a = new DOMPoint(224, -86).matrixTransform(m), b = new DOMPoint(312, -86).matrixTransform(m);
    return { x: (a.x + b.x) / 2 + scrollX, y: a.y + scrollY, w: b.x - a.x };
  }
  /* leave the gate up its own street, then along the first clear horizontal street toward side x */
  function headerRoute(g, side) {
    var st = stubTop(), x = Math.round(st.x);
    var tagEl = [].find.call(hdr.querySelectorAll('div'), function (d) { return d.textContent.trim() === 'UNIVERSITY OF WATERLOO'; });
    var tagR = textRect(tagEl), obs = [tagR], navHeight = document.querySelector('.uw-nav').offsetHeight;
    [].forEach.call(hdr.querySelectorAll('.lt, #uw-sprite'), function (e) { var b = artBox(e); if (b) obs.push(b); });
    for (var n = g.nh(st.y); n > 0; n--) {
      var y = g.hy(n); if (y > st.y - g.P * 0.9 || y > tagR.t - 6) continue; if (y < navHeight + 6) break;   /* turn only above the UNIVERSITY OF WATERLOO line */
      var run = side < x ? seg(side, y, x - 8, y) : seg(x + 8, y, side, y);
      var climb = seg(x, y, x, st.y - 1), ok = true;
      obs.forEach(function (o) { if (hit(run, o, 6) || (st.y - y > 3 && hit(climb, o, 4))) ok = false; });
      if (ok) { x = Math.round(x); if (Math.abs(y - st.y) > 3) { y = Math.round(y); return { pts: [[x, Math.round(st.y)], [x, y]], y: y, st: st }; }
        y = Math.round(st.y) + 1; return { pts: [[x, y]], y: y, st: st }; }
    }
    return { pts: [[x, st.y]], y: st.y, st: st, blocked: true };
  }
  /* a vertical street in the left margin, or the middle of the margin when the margin is narrower than a cell */
  function gutterX(g) {
    var w = document.querySelector('.uw-about .wrap'), r = rect(w), L = r.l + parseFloat(getComputedStyle(w).paddingLeft);
    var best = null;
    for (var n = g.nv(0) - 1; n <= g.nv(L) + 1; n++) { var x = g.vx(n); if (x > 8 && x < L - 14 && (!best || Math.abs(x - L * 0.55) < Math.abs(best - L * 0.55))) best = x; }
    return Math.round(best !== null ? best : L / 2);
  }

  /* ---------- polyline with 45-degree chamfers ---------- */
  function poly(pts, c) {
    pts = pts.filter(function (p, i) { return !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.5; });
    pts = pts.filter(function (p, i) {   /* drop collinear middle points */
      if (!i || i === pts.length - 1) return true; var a = pts[i - 1], b = pts[i + 1];
      return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 0.5; });
    var P = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1], b = pts[i], d = pts[i + 1];
      var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(d[0] - b[0], d[1] - b[1]);
      if (l1 < 0.5 || l2 < 0.5) continue;
      var k = Math.min(c, l1 / 2, l2 / 2);
      P.push([b[0] - (b[0] - a[0]) / l1 * k, b[1] - (b[1] - a[1]) / l1 * k], [b[0] + (d[0] - b[0]) / l2 * k, b[1] + (d[1] - b[1]) / l2 * k]);
    }
    P.push(pts[pts.length - 1]);
    var s = [0];
    for (i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P: P, s: s, L: s[s.length - 1], d: 'M' + P.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' L') };
  }
  function at(pl, x, y) {          /* arc length of the point on the polyline nearest (x, y) */
    var best = 1e9, bs = 0;
    for (var i = 1; i < pl.P.length; i++) {
      var a = pl.P[i - 1], b = pl.P[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
      var u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), px = a[0] + u * dx, py = a[1] + u * dy;
      var dd = Math.hypot(px - x, py - y); if (dd < best) { best = dd; bs = pl.s[i - 1] + u * Math.sqrt(L2); }
    }
    return bs;
  }
  function sAtY(pl, y, from) {       /* first arc length past `from` where the wire reaches page y */
    for (var i = 1; i < pl.P.length; i++) {
      if (pl.s[i] <= from) continue;
      var a = pl.P[i - 1], b = pl.P[i];
      if (b[1] >= y) { if (b[1] === a[1]) return pl.s[i - 1]; var u = Math.max(0, (y - a[1]) / (b[1] - a[1])); return Math.max(from, pl.s[i - 1] + u * (pl.s[i] - pl.s[i - 1])); }
    }
    return pl.L;
  }

  /* ---------- drawing: gray conductor, red where it is at 1, a soft front ---------- */
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function Wire(parent, pl, cls) {
    var g = el('g', { 'class': 'uww-w ' + (cls || '') }, parent);
    el('path', { d: pl.d, 'class': 'uww-0' }, g);
    var red = el('path', { d: pl.d, 'class': 'uww-1', 'stroke-dasharray': '0 1e6' }, g), heads = [];
    var tap = cls === 'uww-tap';
    var fade = tap ? Math.min(12, pl.L / 2) : E;
    for (var i = 0; i < N; i++) heads.push(el('path', { d: pl.d, 'class': 'uww-1', 'stroke-dasharray': '0 1e6', opacity: (1 - (i + 0.5) / N).toFixed(3) }, g));
    var last = -1;
    return { pl: pl, g: g, set: function (f) {
      f = Math.max(0, Math.min(f, pl.L + E)); if (Math.abs(f - last) < 0.25) return; last = f;
      // Keep the tap fade behind the tip so it never lights ahead of the junction.
      var a = f - (tap || f === 0 ? fade : fade / 2);
      red.setAttribute('stroke-dasharray', Math.max(0, Math.min(a, pl.L)).toFixed(2) + ' 1e6');
      for (var i = 0; i < heads.length; i++) {
        var s0 = Math.max(0, a + i * fade / N), s1 = Math.min(pl.L, a + (i + 1) * fade / N);
        heads[i].setAttribute('stroke-dasharray', s1 > s0 ? '0 ' + s0.toFixed(2) + ' ' + (s1 - s0).toFixed(2) + ' 1e6' : '0 1e6');
      }
    } };
  }
  function via(parent, x, y, sz) { return el('rect', { x: (x - sz / 2).toFixed(2), y: (y - sz / 2).toFixed(2), width: sz, height: sz, 'class': 'uww-via' }, parent); }

  /* ---------- the net for each mode ---------- */
  var svg, net = null;   /* net: { main: Wire, branches: [{wire, s, f, end}], vias: [{el, s}], loads: [{el, s}], target(), end } */
  function labels() { return [].slice.call(document.querySelectorAll('.page-body .sec-lab')); }
  function joinCard() { return document.querySelector('[data-net-end]') || document.querySelector('.uw-join .join-card'); }

  function buildTrace(g) {
    var gx = gutterX(g), h = headerRoute(g, gx), jc = rect(joinCard()), c = g.P * 0.2;
    var yb = jc.t + 1, pts = h.pts.concat([[gx, h.y], [gx, yb], [jc.l + 3, yb], [jc.r - 3, yb]]);
    var pl = poly(pts, c), n = { pl: pl, branches: [], vias: [], loads: [], endY: yb, descend: at(pl, gx, h.y) };
    n.main = Wire(svg, pl);
    labels().forEach(function (lab) {
      var t = textRect(lab), y = (t.t + t.b) / 2, s = sAtY(pl, y, n.descend);
      n.vias.push({ el: via(svg, gx, y, 7), s: s });
      if (t.l - 10 - (gx + 4) > 12) n.branches.push({ wire: Wire(svg, poly([[gx + 4, y], [t.l - 10, y]], 0)), s: s, f: 0, load: lab });
      else n.loads.push({ el: lab, s: s });
    });
    n.loads.push({ el: joinCard(), s: pl.L - 1 });
    return n;
  }

  function buildNet(g) {
    var gx = gutterX(g), h = headerRoute(g, gx), c = g.P * 0.2, wide = innerWidth > 860;
    root.style.setProperty('--net-gx', gx + 'px');   /* the trunk's street, for layouts that tap it */
    var pts = h.pts.concat([[gx, h.y]]), taps = [];
    var groups = [].slice.call(document.querySelectorAll('.uw-projects .pgroup'));
    groups.forEach(function (grp) {
      var hd = rect(grp.querySelector('.pgroup-head')), rows = [].slice.call(grp.querySelectorAll('.row'));
      if (!wide) { rows.forEach(function (row) { var rr = rect(row), b = row.querySelector('.bus-via'), br = rect(b);
          taps.push({ y: rr.t, pts: [[gx, rr.t], [(br.l + br.r) / 2, rr.t], [(br.l + br.r) / 2, (br.t + br.b) / 2]], v: [(br.l + br.r) / 2, (br.t + br.b) / 2] }); });
        return; }
      var yh = hd.b - 0.5;   /* the group's head rule carries the net across to its bus */
      rows.forEach(function (row, i) {
        var bv = rect(row.querySelector('.bus-v')), x = (bv.l + bv.r) / 2, rr = rect(row);
        var tp = rect(row.querySelector('.bus-tap')), yv = (tp.t + tp.b) / 2;
        if (i === 0) pts.push([pts[pts.length - 1][0], yh], [x, yh]);
        else pts.push([pts[pts.length - 1][0], rr.t - 0.5], [x, rr.t - 0.5]);
        var tx = Math.abs(tp.l - x) < Math.abs(tp.r - x) ? tp.r : tp.l;
        taps.push({ y: yv, pts: [[x, yv], [tx, yv]], v: [x, yv] });
      });
      pts.push([pts[pts.length - 1][0], rect(rows[rows.length - 1]).b - 0.5]);
    });
    var jc = rect(joinCard()), yb = jc.t + 1, xm;
    if (wide) {   /* down into the middle of the last card's top rule */
      xm = Math.round((jc.l + jc.r) / 2);
      var ym = rect(document.querySelector('.uw-projects .wrap')).b - 0.5;
      var tm = document.querySelector('.uw-team[data-net="margin"]');
      if (tm) {   /* the team section keeps its own space: the net passes it in the left street, then crosses over */
        var tw = rect(tm.querySelector('.wrap')), sl = rect(document.querySelector('.uw-sponsors .sec-lab'));
        var yx = Math.round((tw.b + sl.t) / 2);
        pts.push([pts[pts.length - 1][0], ym], [gx, ym], [gx, yx], [xm, yx], [xm, yb]);
      } else pts.push([pts[pts.length - 1][0], ym], [xm, ym], [xm, yb]);
    } else { xm = null; pts.push([gx, pts[pts.length - 1][1]], [gx, yb], [jc.l + 3, yb]); }
    var pl = poly(pts, c), n = { pl: pl, branches: [], vias: [], loads: [], endY: yb, descend: at(pl, gx, h.y) };
    // Horizontal project runs have no vertical span. Allocate scroll distance
    // after each turn, then rejoin the midpoint before the next tap or bend.
    n.turns = [];
    for (var i = 1; wide && i < pl.P.length - 1; i++) {
      var a = pl.P[i - 1], b = pl.P[i];
      if (a[1] !== b[1] || b[1] <= h.y || b[1] > ym) continue;
      var until = pl.P[Math.min(i + 2, pl.P.length - 1)][1];
      var nextTap = taps.find(function (t) { return t.y > b[1]; });
      if (nextTap) until = Math.min(until, nextTap.y);
      var span = Math.min(72, (until - b[1]) / 2, pl.s[i] - pl.s[i - 1]);
      if (span > 0) n.turns.push({ y: b[1], start: pl.s[i - 1], end: pl.s[i], span: span });
    }
    n.main = Wire(svg, pl);
    taps.forEach(function (t) { var s = at(pl, t.pts[0][0], t.pts[0][1]);
      n.vias.push({ el: via(svg, t.v[0], t.v[1], 7), s: s + (wide ? 0 : Math.hypot(t.v[0] - t.pts[0][0], t.v[1] - t.pts[0][1])) });
      n.branches.push({ wire: Wire(svg, poly(t.pts, 0), 'uww-tap'), project: true, s: s, f: 0 }); });
    labels().forEach(function (lab) { var t = textRect(lab); n.loads.push({ el: lab, s: sAtY(pl, (t.t + t.b) / 2, n.descend) }); });
    /* elements tapped off the trunk (data-net-tap) light when the trunk's edge passes them */
    [].forEach.call(document.querySelectorAll('[data-net-tap]'), function (e) { var t = rect(e); n.loads.push({ el: e, s: sAtY(pl, (t.t + t.b) / 2, n.descend) }); });
    if (xm !== null) {   /* the T into the Join rule: both halves are driven from the junction */
      n.branches.push({ wire: Wire(svg, poly([[xm, yb], [jc.l + 3, yb]], 0)), s: pl.L, f: 0 });
      n.branches.push({ wire: Wire(svg, poly([[xm, yb], [jc.r - 3, yb]], 0)), s: pl.L, f: 0, load: joinCard() });
      n.vias.push({ el: via(svg, xm, yb, 7), s: pl.L });
    } else n.loads.push({ el: joinCard(), s: pl.L - 1 });
    return n;
  }

  /* ---------- the rail: a fixed level line at the viewport's edge, fed by the gate through a header street ---------- */
  var rail = null;
  function buildRail(g) {
    var vw = root.clientWidth, w = document.querySelector('.uw-about .wrap'), r = rect(w), R = r.r - parseFloat(getComputedStyle(w).paddingRight);
    var best = null;
    for (var n = g.nv(R) - 1; n <= g.nv(vw) + 1; n++) { var x = g.vx(n); if (x > R + 14 && x < vw - 8 && (!best || x > best)) best = x; }
    var rx = best !== null ? best : (R + vw) / 2;
    var h = headerRoute(g, rx);
    if (h.blocked) {   /* no clear street from the gate to the rail (narrow screens): the rail is driven on its own */
      var n1 = { pl: { L: 1, P: [[0, 0]] }, main: { set: function () {} }, branches: [], vias: [], loads: [] };
      rail = rail || {}; rail.x = rx; rail.y0 = 0;
    } else {
      var pl = poly(h.pts.concat([[rx, h.y]]), g.P * 0.2), n1 = { pl: pl, branches: [], vias: [], loads: [] };
      n1.main = Wire(svg, pl);
      n1.vias.push({ el: via(svg, rx, h.y, 7), s: pl.L });
      rail = rail || {}; rail.x = rx; rail.y0 = h.y;
    }
    var n0 = n1;
    /* section marks on the rail, placed where each section's label sits on the scroll track */
    var max = Math.max(1, root.scrollHeight - innerHeight);
    rail.max = max;
    rail.marks = labels().map(function (lab) { var t = rect(lab); return { p: Math.min(1, Math.max(0, (t.t - innerHeight * 0.35) / max)), lab: lab }; });
    drawRail();
    return n0;
  }
  function drawRail() {
    if (!rail.svg) { rail.svg = el('svg', { 'class': 'uww-railsvg', 'aria-hidden': 'true' }); document.body.appendChild(rail.svg); }
    var s = rail.svg; s.textContent = '';
    var H = innerHeight; s.setAttribute('width', root.clientWidth); s.setAttribute('height', H);
    rail.wire = Wire(s, poly([[rail.x, 0], [rail.x, H - 10]], 0));
    rail.cap = via(s, rail.x, H - 10, 7);
    rail.m = rail.marks.map(function (m) { return { el: via(s, rail.x, 0, 7), p: m.p }; });
  }

  /* ---------- drive ---------- */
  var front = 0, last = 0, live = false, settled = RM.matches;
  function readTarget() {
    if (!net) return 0;
    if (MODE === 'rail') return net.pl.L + E;
    // Track the viewport midpoint in document coordinates.
    var view = window.visualViewport;
    var top = view ? view.pageTop : scrollY;
    var height = view ? view.height : innerHeight;
    var y = top + height / 2;
    // On short screens, cover the gap to Join Us over the last half-screen of scrolling.
    var remaining = root.scrollHeight - top - height;
    var gap = net.endY - (root.scrollHeight - height / 2);
    if (remaining <= 1) return net.pl.L + E;
    if (gap > 0 && remaining < height / 2) y += gap * (1 - remaining / (height / 2));
    if (y >= net.endY) return net.pl.L + E;
    if (net.turns) {
      for (var turn of net.turns) {
        var dy = y - turn.y;
        if (dy < 0) break;
        if (dy <= turn.span) return turn.start + (turn.end - turn.start) * dy / turn.span;
        if (dy < 2 * turn.span) {
          y = turn.y + 2 * (dy - turn.span);
          break;
        }
      }
    }
    return sAtY(net.pl, y, net.descend);
  }
  function apply(dt) {
    net.main.set(front);
    net.branches.forEach(function (b) {
      var end = b.wire.pl.L + E;
      b.target = front >= b.s ? end : 0;
      // Let the trailing fade clear the endpoint so the whole tap becomes solid.
      if (b.project) b.f = b.target = Math.max(0, Math.min(end, front - b.s));
      else if (settled || !b.target) b.f = b.target;
      else b.f = Math.min(b.target, b.f + V * dt);
      b.wire.set(b.f); if (b.load) b.load.classList.toggle('uww-lit', b.f >= b.wire.pl.L);
    });
    net.vias.forEach(function (v) { v.el.classList.toggle('uww-lit', front >= v.s); });
    net.loads.forEach(function (l) { l.el.classList.toggle('uww-lit', front >= l.s); });
    if (MODE === 'rail' && rail && rail.svg) rail.svg.style.display = window.__noscroll ? 'none' : '';
    if (MODE === 'rail' && rail && rail.wire) {
      var H = innerHeight, top = Math.max(0, rail.y0 - scrollY), p = Math.min(1, scrollY / rail.max), on = front >= net.pl.L;
      rail.wire.g.style.transform = 'translateY(' + top + 'px)';
      var len = H - 10 - top;
      rail.wire.pl.L = len;
      rail.wire.set(on ? E / 2 + p * len : 0);
      rail.cap.classList.toggle('uww-lit', on && p > 0.995);
      rail.m.forEach(function (m) { var y = top + m.p * len; m.el.setAttribute('y', (y - 3.5).toFixed(2)); m.el.classList.toggle('uww-lit', on && p >= m.p - 0.002); });
    }
  }
  // Sync the trunk immediately, including the first scroll and restored positions.
  // Only the side branches need animation frames.
  function sync() {
    if (!net) return;
    front = readTarget();
    apply(0);
    kick();
  }
  function tick(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    front = readTarget();
    apply(dt);
    if (net.branches.some(function (b) { return b.f !== b.target; })) {
      requestAnimationFrame(tick);
    } else { live = false; last = 0; }
  }
  function kick() { if (!live && net) { live = true; requestAnimationFrame(tick); } }

  var builtKey = '';
  function layoutKey() { return [innerWidth, innerHeight, root.scrollWidth, root.scrollHeight, document.fonts ? document.fonts.status : ''].join(); }
  function build() {
    builtKey = layoutKey();
    if (svg) svg.remove();
    var W = root.scrollWidth, H = root.scrollHeight;
    svg = el('svg', { 'class': 'uww-svg', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' });
    document.body.appendChild(svg);
    var g = grid(), keep = net && { f: front, b: net.branches.map(function (b) { return b.f; }) };
    net = MODE === 'net' ? buildNet(g) : MODE === 'rail' ? buildRail(g) : buildTrace(g);
    if (keep) net.branches.forEach(function (b, i) { b.f = keep.b[i] || 0; });
    if (MODE !== 'rail' || !net.blocked) { var st = stubTop(), pw = Math.max(8, Math.min(14, st.w * 0.75));
      net.vias.unshift({ el: el('rect', { x: (st.x - pw / 2).toFixed(2), y: (st.y - pw / 2).toFixed(2), width: pw.toFixed(2), height: pw.toFixed(2), rx: 1.5, 'class': 'uww-via uww-pad' }, svg), s: 0.5 }); }
    sync();
  }
  var pend = false;
  /* routing reads a lot of layout, so skip rebuilds when nothing it depends on has moved (ResizeObserver fires on
     observe, and load / font events arrive separately during the intro) */
  function rebuild() { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; if (layoutKey() !== builtKey) build(); }); }

  function start() {
    /* the gate's output wire stays hidden until the header's XOR lights up, so it never sits on top of the netlist
       animation; tied to the gate's own animation, so it also waits while the intro is held (intro.html) */
    var xr = hdr.querySelector('.xr'), an = xr && xr.getAnimations ? xr.getAnimations() : [];
    if (!RM.matches && an.length) {
      root.classList.add('uww-pre');
      var show = function () { root.classList.remove('uww-pre'); };
      Promise.all(an.map(function (a) { return a.finished; })).then(show, show);
    }
    build();
    /* once fonts and images are in, route again if anything moved, then tell the intro it can start (see intro.html) */
    var loaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); });
    Promise.all([document.fonts && document.fonts.ready, loaded]).then(function () {
      requestAnimationFrame(function () {
        if (layoutKey() !== builtKey) build();
        requestAnimationFrame(function () { document.dispatchEvent(new Event('uww-ready')); });
      });
    });
    addEventListener('scroll', sync, { passive: true });
    addEventListener('pageshow', sync);
    if (window.visualViewport) {
      visualViewport.addEventListener('scroll', sync, { passive: true });
      visualViewport.addEventListener('resize', sync);
    }
    addEventListener('resize', rebuild);
    new ResizeObserver(rebuild).observe(document.body);
    RM.addEventListener && RM.addEventListener('change', function (e) { settled = e.matches; kick(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
