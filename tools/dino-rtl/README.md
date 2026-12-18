# Playable Dino Game chip

`static/uw/dino/dino.wasm` is the Dino Game chip (`tt_um_uwasic_dinogame`) compiled from its taped-out RTL into a
cycle-accurate C model, then to WebAssembly. The page (`static/uw/dino/play.js`, `worker.js`) drives it through an
emulated Gamepad Pmod on `ui_in[6:4]` and draws its VGA output (`uo_out`).

- `gen.py`: turns the Yosys netlist into C. Logic only re-evaluates on cycles where a register it depends on changed.
- `dino_main.c`: clock loop, VGA capture, Gamepad Pmod emulation, and a per-game-tick record of internal registers.
- `build.sh <rtl src dir>`: rebuilds the wasm (needs `pip install yowasp-yosys ziglang`).
- `check_vs_layout.js <frames>`: runs the model side by side with the gate netlist extracted from the chip's layout
  (`static/gds/10_tt_um_uwasic_dinogame.json`, simulated by `static/sim.js`) and compares `uo_out` and the sound pin
  on every clock cycle. 9 frames (3.78M cycles, including starting, running and ducking): 0 mismatches.
