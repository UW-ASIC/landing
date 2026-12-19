/* Real-time model of the UWASIC Dino Game chip (tt_um_uwasic_dinogame), compiled from its taped-out RTL.
 * The page calls run(n) to advance n clock cycles at 25.175 MHz chip time; the chip's VGA output (uo_out)
 * is drawn into a 640x480 RGBA frame buffer, and a Gamepad Pmod is emulated on ui_in[6:4]. */
#include "dino_gen.c"

enum { P_HPOS, P_VPOS, P_DISPLAY_ON, P_STATE, P_POS, P_VEL, P_OB1, P_OB2, P_OT1, P_OT2, P_CRASH, P_JUMP,
       P_T60, P_T20, P_START, P_OVER, P_FROZEN, P_UP, P_DOWN, P_BSTART, P_RNG, P_BG, P_SCORE };

static uint8_t fb[640 * 480 * 4];
static uint32_t pad = 0xFFF;          /* 12-bit Gamepad Pmod word {b,y,select,start,up,down,left,right,a,x,l,r}; all ones = no gamepad */
static uint32_t pm_t;                 /* position in the Pmod's serial frame */
static uint32_t hits[NPROBE];         /* cycles each 1-bit probe was high during the last run() */
static uint64_t cycles;
/* one record per 60 Hz game tick: register values + which events fired since the previous tick */
#define RING 1024
#define REC 12
static uint32_t ring[RING * REC], ring_n, ev;
EXPORT("ring") uint32_t *get_ring(void) { return ring; }
/* every register's current value (two 32-bit words each), for loading the chip state into the layout's gate netlist */
static uint32_t regbuf[NREG * 2];
EXPORT("nregs") int nregs(void) { return NREG; }
EXPORT("regs") uint32_t *get_regs(void) {
  for (int k = 0; k < NREG; k++) { regbuf[2 * k] = (uint32_t)v[reg_var[k]]; regbuf[2 * k + 1] = (uint32_t)(v[reg_var[k]] >> 32); }
  return regbuf;
}
static uint32_t last_ui;
EXPORT("ui_in") uint32_t get_ui_in(void) { return last_ui; }
EXPORT("ring_n") uint32_t get_ring_n(void) { return ring_n; }
static int rst_cycles;
static uint32_t last_uo, last_uio;
EXPORT("uo") uint32_t get_uo(void) { return last_uo; }
EXPORT("uio") uint32_t get_uio(void) { return last_uio; }

EXPORT("fb") uint8_t *get_fb(void) { return fb; }
EXPORT("set_pad") void set_pad(uint32_t word) { pad = word & 0xFFF; }
EXPORT("probe") uint32_t probe_val(int i) { return (uint32_t)probe(i); }
EXPORT("hits") uint32_t probe_hits(int i) { return hits[i]; }
EXPORT("probe_width") int probe_width(int i) { return probe_w[i]; }
EXPORT("cycles_lo") uint32_t cycles_lo(void) { return (uint32_t)cycles; }
EXPORT("cycles_hi") uint32_t cycles_hi(void) { return (uint32_t)(cycles >> 32); }
EXPORT("reset") void reset(void) { rst_cycles = 16; }

/* Gamepad Pmod: 12 bits shifted out MSB first on pmod_clk (8 chip cycles per bit), then a latch pulse. */
static inline uint32_t pmod_pins(void) {
  uint32_t t = pm_t, data = 0, clk = 0, latch = 0;
  if (t < 12 * 8) { data = (pad >> (11 - t / 8)) & 1; clk = (t % 8) >= 4; }
  else latch = (t - 12 * 8) < 4;
  if (++pm_t == 12 * 8 + 8) pm_t = 0;
  return (latch << 4) | (clk << 5) | (data << 6);
}

EXPORT("run") void run(int n) {
  for (int i = 0; i < NPROBE; i++) hits[i] = 0;
  SET_ENA(1);
  for (int k = 0; k < n; k++) {
    SET_RST_N(rst_cycles > 0 ? 0 : 1);
    if (rst_cycles > 0) rst_cycles--;
    last_ui = pmod_pins();
    SET_UI_IN(last_ui);
    eval();
    last_uo = (uint32_t)UO_OUT; last_uio = (uint32_t)UIO_OUT;
    if (probe(P_DISPLAY_ON)) {
      uint32_t h = (uint32_t)probe(P_HPOS), vv = (uint32_t)probe(P_VPOS);
      if (h < 640 && vv < 480) {
        uint32_t o = (uint32_t)UO_OUT;            /* {hsync, B0, G0, R0, vsync, B1, G1, R1} */
        uint8_t *p = fb + (vv * 640 + h) * 4;
        p[0] = ((o >> 0) & 1) * 170 + ((o >> 4) & 1) * 85;
        p[1] = ((o >> 1) & 1) * 170 + ((o >> 5) & 1) * 85;
        p[2] = ((o >> 2) & 1) * 170 + ((o >> 6) & 1) * 85;
        p[3] = 255;
      }
    }
    {
      uint32_t e = (uint32_t)(probe(P_CRASH) | probe(P_JUMP) << 1 | probe(P_START) << 2 | probe(P_OVER) << 3 |
                              probe(P_UP) << 4 | probe(P_DOWN) << 5 | probe(P_BSTART) << 6 | (probe(P_T20) & 1) << 7);
      ev |= e;
      if (probe(P_T60)) {
        uint32_t *r = ring + (ring_n % RING) * REC;
        r[0] = (uint32_t)probe(P_STATE); r[1] = (uint32_t)probe(P_POS); r[2] = (uint32_t)probe(P_VEL);
        r[3] = (uint32_t)probe(P_OB1); r[4] = (uint32_t)probe(P_OB2); r[5] = (uint32_t)probe(P_OT1); r[6] = (uint32_t)probe(P_OT2);
        r[7] = (uint32_t)probe(P_SCORE); r[8] = (uint32_t)probe(P_RNG); r[9] = ev; r[10] = (uint32_t)probe(P_BG); r[11] = (uint32_t)cycles;
        ring_n++; ev = 0;
      }
    }
    hits[P_CRASH] += probe(P_CRASH);
    hits[P_JUMP] += probe(P_JUMP);
    hits[P_T60] += probe(P_T60);
    hits[P_T20] += probe(P_T20) != 0;
    hits[P_START] += probe(P_START);
    hits[P_OVER] += probe(P_OVER);
    hits[P_UP] += probe(P_UP);
    hits[P_DOWN] += probe(P_DOWN);
    hits[P_BSTART] += probe(P_BSTART);
    tick_clock();
    cycles++;
  }
}

#ifndef WASM
#include <stdio.h>
#include <time.h>
int main(void) {
  reset();
  struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
  long N = 420000L * 60 * 4;   /* 4 seconds of chip time */
  uint32_t ticks = 0, jumps = 0, overs = 0, starts = 0;
  for (long f = 0; f < N / 420000; f++) {
    run(420000);
    ticks += hits[P_T60]; jumps += hits[P_JUMP] > 0; overs += hits[P_OVER] > 0; starts += hits[P_START] > 0;
  }
  clock_gettime(CLOCK_MONOTONIC, &b);
  double s = (b.tv_sec - a.tv_sec) + (b.tv_nsec - a.tv_nsec) / 1e9;
  printf("%.1f MHz (real time = 25.2), 60Hz ticks=%u frames with jump=%u start=%u over=%u state=%u pos=%u\n",
         N / s / 1e6, ticks, jumps, starts, overs, (unsigned)probe(P_STATE), (unsigned)probe(P_POS));
  FILE *f = fopen("frame.ppm", "wb"); fprintf(f, "P6 640 480 255\n");
  for (int i = 0; i < 640 * 480; i++) fwrite(fb + i * 4, 1, 3, f);
  fclose(f);
  return 0;
}
#endif
