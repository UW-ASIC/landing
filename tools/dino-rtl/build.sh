#!/bin/bash
# Rebuild static/uw/dino/dino.wasm from the Dino Game chip's taped-out RTL.
#   RTL: TinyTapeout/tt10-ttihp25a-reharden, hdl/tt_um_uwasic_dinogame/src (same source as the TT10 tapeout)
#   Needs: pip install yowasp-yosys ziglang
# Usage: tools/dino-rtl/build.sh <path to the RTL src folder>
set -e
SRC=$1; HERE=$(cd "$(dirname "$0")" && pwd); OUT=$HERE/../../static/uw/dino; W=$(mktemp -d)
cp "$SRC"/*.v "$W"/ && cd "$W"
yowasp-yosys -q -p "read_verilog -sv $(ls *.v | tr '\n' ' '); hierarchy -top tt_um_uwasic_dinogame; proc; flatten; opt -full; memory; opt -full; wreduce; opt_clean; dffunmap; opt -full; opt_clean; write_json dino.json"
PROBES="graphics_inst.hvsync_gen.hpos,graphics_inst.hvsync_gen.vpos,graphics_inst.hvsync_gen.display_on,game_state,player_position,player_constroller_inst.u_player_physics.velocity,obstacle1_pos,obstacle2_pos,obstacle1_type,obstacle2_type,crash,jump_pulse,game_tick_60hz,game_tick_20hz,game_start_pulse,game_over_pulse,game_frozen,button_up,button_down,button_start,rng,bg_object_pos,score"
python3 "$HERE/gen.py" dino.json "$PROBES" dino_gen.c --guard
cp "$HERE/dino_main.c" .
ZIG=$(python3 -c "import ziglang,os;print(os.path.join(os.path.dirname(ziglang.__file__),'zig'))")
$ZIG build-exe dino_main.c -target wasm32-freestanding -DWASM -fno-entry -O ReleaseFast --stack 65536 -femit-bin="$OUT/dino.wasm"
echo "wrote $OUT/dino.wasm"
# Check against the layout's gate netlist: node tools/dino-rtl/check_vs_layout.js <frames>
