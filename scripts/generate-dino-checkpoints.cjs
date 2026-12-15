const fs = require('node:fs');
const path = require('node:path');
const { deflateSync } = require('node:zlib');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const VGASimulator = require('../static/sim.js');

const root = path.join(__dirname, '../static');
const dir = path.join(root, 'dino-checkpoints');
const wasm = fs.readFileSync(path.join(root, 'gates.wasm'));
const circuit = fs.readFileSync(path.join(root, 'gds/10_tt_um_uwasic_dinogame.json'), 'utf8').replaceAll('\r\n', '\n');
const hash = data => createHash('sha256').update(data).digest('hex');
const version = hash(circuit) + hash(wasm);

async function generate() {
    const sim = new VGASimulator(null, await WebAssembly.instantiate(wasm));
    sim.load_circuit(JSON.parse(circuit));
    fs.mkdirSync(dir, {recursive: true});
    const {checkpointInterval, lastCheckpoint} = VGASimulator;
    for (let cycles = 0; cycles <= lastCheckpoint; cycles += checkpointInterval) {
        const million = cycles / 1_000_000;
        const tick = cycles * 2;
        while (sim.tick < tick) sim.step();
        assert.equal(sim.main.queue_len(), 0);
        // Only settled gate values, scan position, current row and raster affect playback.
        const info = Buffer.alloc(12);
        info.writeUInt32LE(tick);
        info.writeUInt32LE(sim.ray[0], 4);
        info.writeUInt32LE(sim.ray[1], 8);
        const snapshot = deflateSync(Buffer.concat([info, sim.main.state, sim.screen_row, sim.pixels]));
        const file = Buffer.concat([Buffer.from(version), snapshot]);
        fs.writeFileSync(path.join(dir, million + 'm.bin'), file);
        console.log(million, 'million cycles:', file.length, 'bytes');
    }
}
generate().catch(error => { console.error(error); process.exitCode = 1; });
