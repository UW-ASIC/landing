/* Front end for the playable Dino Game chip (see worker.js). Keyboard: Space / Up = jump, Down = duck. */
(() => {
  const root = document.getElementById('dp');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s);
  const scr = $('.dp-screen canvas'), sctx = scr.getContext('2d');
  const msg = $('.dp-msg'), clockEl = $('.dp-clock'), auto = $('.dp-auto input'), mode = $('.dp-mode');
  const UP = 0x080, DOWN = 0x040, START = 0x100;            // Gamepad Pmod bits {b,y,select,start,up,down,...}
  const TYPES = ['empty', 'cactus ×3', 'cactus ×2', 'thick cactus', 'thick cactus', 'thin cactus', 'bird, low', 'bird, high'];
  let worker, started = false, held = 0, autopilot = true, hist = [];

  const send = m => worker && worker.postMessage(m);
  function pushPad() { send({ cmd: 'pad', word: autopilot ? 0xFFF : held }); }
  function press(bits, on) {
    if (on && autopilot) { autopilot = false; auto.checked = false; }
    held = on ? held | bits : held & ~bits;
    pushPad();
    if (on && !autopilot) send({ cmd: 'press', bits });
  }

  function start() {
    window.uwDinoLayout && uwDinoLayout.start();
    if (started) { send({ cmd: 'pause', on: false }); return; }
    started = true;
    const init = () => { worker.postMessage({ cmd: 'init', url: $('.dp-wasm').href }); pushPad(); };
    try {
      worker = new Worker($('.dp-worker').href);
      worker.onmessage = ({ data }) => { draw(data); window.uwDinoLayout && uwDinoLayout.feed(data); };
      worker.onerror = () => { worker.terminate(); inline().then(init); };
      init();
    } catch (_) { inline().then(init); }
  }
  function stop() { send({ cmd: 'pause', on: true }); window.uwDinoLayout && uwDinoLayout.stop(); }
  // where workers are blocked, run the same script on the page
  async function inline() {
    const src = await (await fetch($('.dp-worker').href)).text();
    const shim = { postMessage: d => { draw(d); window.uwDinoLayout && uwDinoLayout.feed(d); } };
    new Function('self', src)(shim);
    worker = { postMessage: d => shim.onmessage({ data: d }), terminate() {} };
  }

  // keyboard, only while the player is on screen
  const visible = () => root.offsetParent !== null;
  const keyBits = { ' ': UP | START, ArrowUp: UP | START, w: UP | START, ArrowDown: DOWN, s: DOWN };
  addEventListener('keydown', e => {
    const b = keyBits[e.key]; if (!b || !visible() || e.target.closest('input,select,textarea')) return;
    e.preventDefault(); if (!e.repeat) press(b, true);
  });
  addEventListener('keyup', e => { const b = keyBits[e.key]; if (b && visible()) press(b, false); });
  const hold = (el, bits) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} press(bits, true); });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => press(bits, false)));
  };
  hold($('[data-act=jump]'), UP | START);
  hold($('[data-act=duck]'), DOWN);
  scr.addEventListener('pointerdown', e => { e.preventDefault(); press(UP | START, true); });
  scr.addEventListener('pointerup', () => press(UP | START, false));
  $('[data-act=reset]').addEventListener('click', () => { send({ cmd: 'reset' }); hist = []; });
  auto.addEventListener('change', () => { autopilot = auto.checked; held = 0; pushPad(); });

  const sx = (v, bits) => (v & (1 << (bits - 1))) ? v - (1 << bits) : v;
  const led = (name, on) => { const el = $(`[data-led="${name}"]`); if (el) el.classList.toggle('on', !!on); };
  const val = (name, t) => { const el = $(`[data-v="${name}"]`); if (el) el.textContent = t; };

  function draw(d) {
    sctx.putImageData(new ImageData(d.fb, 640, 480), 0, 0);
    const pct = d.mhz / 25.175 * 100;
    clockEl.textContent = `${d.mhz.toFixed(1)} MHz · ${pct >= 99 ? 'real time' : Math.round(pct) + '% of real time'}`;
    for (const r of d.recs) hist.push(r);
    if (hist.length > 600) hist.splice(0, hist.length - 600);
    const [state, pos, vel, ob1, ob2, ot1, ot2, score, rng] = d.live;
    msg.textContent = autopilot ? '' : state === 0 ? 'Press Space or Jump to start' : state === 5 ? 'Game over. Press Space to restart' : '';
    mode.textContent = autopilot ? 'autopilot: the chip’s own ai_controller' : 'you (gamepad)';
    const ev = hist.slice(-3).reduce((a, r) => a | r[9], 0);
    led('up', ev & 16); led('down', ev & 32); led('start', ev & 64); led('crash', state === 5 || (ev & 1));
    $$('.dp-fsm span').forEach(s => s.classList.toggle('on', +s.dataset.st === state));
    const p = sx(pos, 6), v = sx(vel, 4);
    val('pos', p); val('vel', (v > 0 ? '+' : '') + v);
    $('.dp-gauge i').style.height = Math.min(100, -p / 28 * 100).toFixed(1) + '%';
    const ob = (pos8, t, i) => {
      const el = $(`[data-ob="${i}"]`);
      el.style.left = (pos8 / 255 * 100).toFixed(2) + '%'; el.style.opacity = pos8 && t ? 1 : 0.15;
      el.className = t >= 6 ? 'bird' : '';
      val('o' + i, pos8 ? `x ${pos8 * 4}px · ${TYPES[t]}` : 'waiting');
    };
    ob(ob1, ot1, 1); ob(ob2, ot2, 2);
    val('rng', rng.toString(2).padStart(8, '0'));
    const digits = []; for (let i = 4; i >= 0; i--) digits.push((score >> (i * 4)) & 15);
    val('score', digits.join(''));
  }

  window.uwDinoPlay = { start, stop };
})();

/* Live layout: the chip's gate netlist (extracted from its GDS) drawn with sim.js. Each frame from the worker carries
   every register value; layout-map.json says which layout gates hold which register bit, so those gates are set to
   the live values, the netlist settles, then it runs real gate-level clock cycles until the next update. */
(() => {
  const root = document.getElementById('dp');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const canvas = $('.dp-layout canvas');
  let sim, glsl, map, pins, started = false, pending = null, running = false, settledTick = 0;
  const load = src => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });

  async function init() {
    if (typeof SwissGL === 'undefined') await load($('.dp-l-gl').href);
    if (typeof VGASimulator === 'undefined') await load($('.dp-l-sim').href);
    glsl = SwissGL(canvas);
    const [wasm, gds, m] = await Promise.all([
      fetch($('.dp-l-gates').href).then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b)),
      fetch($('.dp-l-gds').href).then(r => r.json()),
      fetch($('.dp-l-map').href).then(r => r.json())]);
    sim = new VGASimulator(glsl, wasm);
    sim.load_circuit(gds);
    map = m; pins = gds.pins;
    sim.main.set_signal(pins.ena, 1);
    running = true;
    glsl.loop(frame);
  }

  function apply(d) {
    const { main } = sim, S = main.state;
    // flatten register words into bits in register order
    const bits = new Uint8Array(map.nbits);
    for (let k = 0, o = 0; k < map.widths.length; k++) {
      const lo = d.regs[2 * k], hi = d.regs[2 * k + 1];
      for (let b = 0; b < map.widths[k]; b++, o++) bits[o] = b < 32 ? (lo >>> b) & 1 : (hi >>> (b - 32)) & 1;
    }
    // lower the clock first: with it high the output latches are transparent and would overwrite the loaded bits
    main.set_signal(pins.clk, 0);
    let guard = 0; while (main.run_wave() && guard++ < 10000);
    for (let i = 0; i < map.gates.length; i += 3) {
      const g = map.gates[i], v = bits[map.gates[i + 1]] ^ map.gates[i + 2];
      if ((S[g] & 1) !== v) main.set_signal(g, v);
    }
    for (let i = 0; i < 8; i++) main.set_signal(pins[`ui_in[${i}]`], (d.ui >> i) & 1);
    main.set_signal(pins.rst_n, 1);
    guard = 0; while (main.run_wave() && guard++ < 10000);
    guard = 0; while (main.update_all() && guard++ < 50);   // latches not reached by the wave above
    sim.tick = 1000;           // even tick: the next step() raises the clock
  }

  function frame() {
    if (!running || root.offsetParent === null) return;
    if (pending) { apply(pending); pending = null; }
    const t0 = performance.now();
    let n = 0;
    while (performance.now() - t0 < 6 && n < 20000) { for (let i = 0; i < 256; i++) sim.step(); n += 256; }
    glsl.adjustCanvas();
    sim.draw_circuit(n);
  }

  window.uwDinoLayout = {
    start() { if (!started) { started = true; init().catch(e => { console.warn('layout view unavailable', e); $('.dp-layout').hidden = true; }); } else running = true; },
    stop() { running = false; },
    feed(d) { if (d.regs) pending = d; },
  };
})();
