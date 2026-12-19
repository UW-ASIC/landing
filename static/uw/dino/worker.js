/* Runs the Dino Game chip model (dino.wasm, compiled from the taped-out RTL) off the main thread.
   Advances the chip clock as fast as this machine allows, capped at the real 25.175 MHz, and posts the
   VGA frame plus one record per 60 Hz game tick (see tools/dino-rtl/dino_main.c). */
const CHIP_HZ = 25175000, REC = 12, RING = 1024;
let ex, fbPtr, ringPtr, readN = 0, pad = 0xFFF, paused = false;
// a tap shorter than a game tick would never be seen by the chip, so presses are held for at least 2 ticks
let sticky = 0, stickyUntil = 0;
const applyPad = () => ex && ex.set_pad(pad === 0xFFF ? pad : (pad | sticky));
let lastPost = 0, simStart = 0, cyclesAtStart = 0, rateT = 0, rateC = 0, mhz = 0;

function cycles() { return ex.cycles_hi() * 4294967296 + ex.cycles_lo(); }

self.onmessage = async ({ data }) => {
  if (data.cmd === 'init') {
    let instance;
    try { ({ instance } = await WebAssembly.instantiateStreaming(fetch(data.url))); }
    catch (_) { ({ instance } = await WebAssembly.instantiate(await (await fetch(data.url)).arrayBuffer())); }
    ex = instance.exports; fbPtr = ex.fb(); ringPtr = ex.ring();
    ex.set_pad(pad); ex.reset();
    rateT = performance.now(); rateC = 0;
    loop();
  } else if (data.cmd === 'pad') { pad = data.word; applyPad(); }
  else if (data.cmd === 'press') { if (ex) { sticky |= data.bits; stickyUntil = ex.ring_n() + 2; applyPad(); } }
  else if (data.cmd === 'reset') { if (ex) ex.reset(); }
  else if (data.cmd === 'pause') { paused = data.on; }
};

function loop() {
  if (paused) { setTimeout(loop, 50); return; }
  const t0 = performance.now();
  // run in small slices for ~24 ms, never faster than the real chip
  let ran = 0;
  while (performance.now() - t0 < 24) {
    const wall = performance.now() - rateT;
    const allowed = wall * CHIP_HZ / 1000 - rateC;
    if (allowed < 20000) break;
    const n = Math.min(sticky ? 20000 : 40000, allowed | 0);
    ex.run(n); ran += n; rateC += n;
    if (sticky && ex.ring_n() >= stickyUntil) { sticky = 0; applyPad(); }
  }
  const now = performance.now();
  if (now - rateT > 2000) {          // re-anchor the pacing window so a pause or tab switch doesn't cause a burst
    mhz = rateC / (now - rateT) / 1000; rateT = now; rateC = 0;
  } else if (now - rateT > 250) mhz = rateC / (now - rateT) / 1000;
  if (now - lastPost >= 30) {
    lastPost = now;
    const fb = new Uint8ClampedArray(ex.memory.buffer, fbPtr, 640 * 480 * 4).slice();
    const n = ex.ring_n(), recs = [];
    if (n - readN > RING) readN = n - RING;
    const ring = new Uint32Array(ex.memory.buffer, ringPtr, RING * REC);
    for (; readN < n; readN++) { const o = (readN % RING) * REC; recs.push(Array.from(ring.subarray(o, o + REC))); }
    self.postMessage({ fb, recs, mhz, cycles: cycles(), live: [ex.probe(3), ex.probe(4), ex.probe(5), ex.probe(6), ex.probe(7), ex.probe(8), ex.probe(9), ex.probe(22), ex.probe(20)],
      regs: new Uint32Array(ex.memory.buffer, ex.regs(), ex.nregs() * 2).slice(), ui: ex.ui_in() }, [fb.buffer]);
  }
  setTimeout(loop, ran ? 0 : 4);
}
