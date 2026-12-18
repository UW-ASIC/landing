/* Front end for the playable Dino Game chip (see worker.js). Keyboard: Space / Up = jump, Down = duck. */
(() => {
  const root = document.getElementById('dp');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s);
  const scr = $('.dp-screen canvas'), sctx = scr.getContext('2d');
  const msg = $('.dp-msg'), clockEl = $('.dp-clock'), auto = $('.dp-auto input'), mode = $('.dp-mode');
  const wave = $('.dp-wave canvas'), wctx = wave.getContext('2d');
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
    if (started) { send({ cmd: 'pause', on: false }); return; }
    started = true;
    const init = () => { worker.postMessage({ cmd: 'init', url: $('.dp-wasm').href }); pushPad(); };
    try {
      worker = new Worker($('.dp-worker').href);
      worker.onmessage = ({ data }) => draw(data);
      worker.onerror = () => { worker.terminate(); inline().then(init); };
      init();
    } catch (_) { inline().then(init); }
  }
  function stop() { send({ cmd: 'pause', on: true }); }
  // where workers are blocked, run the same script on the page
  async function inline() {
    const src = await (await fetch($('.dp-worker').href)).text();
    const shim = { postMessage: d => draw(d) };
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
    drawWave();
  }

  function drawWave() {
    const W = wave.clientWidth, H = wave.height, dpr = devicePixelRatio || 1;
    if (wave.width !== Math.round(W * dpr)) { wave.width = Math.round(W * dpr); }
    const Hc = H; wave.style.height = Hc + 'px';
    wctx.setTransform(wave.width / W, 0, 0, 1, 0, 0);
    wctx.clearRect(0, 0, W, Hc);
    const rows = [['button up', r => r[9] & 16], ['jump_pulse', r => r[9] & 2], ['crash', r => r[9] & 1],
                  ['game_over', r => r[9] & 8], ['game_start', r => r[9] & 4]];
    const LW = 92, rowH = 16, n = Math.floor((W - LW) / 3), recs = hist.slice(-n), x0 = W - recs.length * 3;
    wctx.font = '11px "JetBrains Mono", ui-monospace, monospace'; wctx.textBaseline = 'middle';
    rows.forEach(([name, f], i) => {
      const y = 4 + i * rowH, lo = y + 12, hi = y + 2;
      wctx.fillStyle = '#8A8A8A'; wctx.fillText(name, 0, y + 7);
      wctx.fillStyle = '#2E2E2E'; wctx.fillRect(LW, lo, W - LW, 1);
      wctx.fillStyle = '#E5322D';
      recs.forEach((r, k) => { if (!f(r)) return; const x = x0 + k * 3; if (x < LW) return; wctx.fillRect(x, hi, 3, lo - hi + 1); });
    });
    // analog traces: position (height) and velocity
    const ay = 6 + rows.length * rowH + 4, ah = Hc - ay - 4;
    wctx.fillStyle = '#8A8A8A'; wctx.fillText('position', 0, ay + 8); wctx.fillText('velocity', 0, ay + 22);
    wctx.strokeStyle = '#2B2B2B'; wctx.beginPath(); wctx.moveTo(LW, ay + ah); wctx.lineTo(W, ay + ah); wctx.stroke();
    const trace = (f, lo, hi, col) => {
      wctx.strokeStyle = col; wctx.lineWidth = 1.5; wctx.beginPath();
      recs.forEach((r, k) => { const x = Math.max(x0 + k * 3, LW), yy = ay + ah - (f(r) - lo) / (hi - lo) * ah; k ? wctx.lineTo(x, yy) : wctx.moveTo(x, yy); });
      wctx.stroke();
    };
    trace(r => -sx(r[1], 6), 0, 28, '#E6E6E6');
    trace(r => sx(r[2], 4), -7, 7, '#5AA9E6');
  }

  window.uwDinoPlay = { start, stop };
})();
