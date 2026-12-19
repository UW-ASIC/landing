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

## Live layout view

`static/uw/dino/layout-map.json` lists which gates in the layout's netlist hold which register bit. The page loads
the game's register values into those gates many times a second, settles the netlist, and runs gate-level clock
cycles until the next update, so the layout lights up with the chip's real activity.

- `lockstep.c`: runs the model and the layout netlist side by side (native C) and hashes every signal's sampled
  history; gates whose history equals a register bit (or its inverse) are mapped. 320 game ticks: 0 output mismatches.
- `mkmap.py`: writes `layout-map.json` from the result.
- `validate.c`: loads model snapshots into the netlist through the map and compares outputs for 3000 cycles after
  each load. 26 of 30 snapshots matched on every cycle; the rest differed briefly (registers that never changed
  during the mapping run, such as the score's upper digits, aren't in the map yet).
