/* Native lockstep: RTL model vs layout gate netlist. Samples both every SAMPLE cycles and hashes each signal's
   value history, to find which layout gates carry which register bits. */
#include "/home/claude/uw-asic/landing/static/gates.c"
#define run rtl_run
#define reset rtl_reset
#include "../map/dino_main_n.c"
#undef run
#undef reset
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void loadbin(const char *f, void *dst, size_t n) { FILE *fp = fopen(f, "rb"); size_t r = fread(dst, 1, n, fp); fclose(fp); (void)r; }
#define SAMPLE 61
static int P_CLK, P_RST, P_ENA, P_UI[8], P_UO[8];
int main(int argc, char **argv) {
  long ticks = argc > 1 ? atol(argv[1]) : 20;
  gate_n[0] = 3287;
  loadbin("luts.bin", luts, 3287 * 8); loadbin("inputs_start.bin", inputs_start, 3288 * 4); loadbin("outputs_start.bin", outputs_start, 3288 * 4);
  loadbin("inputs.bin", inputs, 8194 * 4); loadbin("outputs.bin", outputs, 8218 * 4);
  FILE *pf = fopen("pins.txt", "r"); char nm[64]; int id;
  while (fscanf(pf, "%63s %d", nm, &id) == 2) {
    if (!strcmp(nm, "clk")) P_CLK = id; else if (!strcmp(nm, "rst_n")) P_RST = id; else if (!strcmp(nm, "ena")) P_ENA = id;
    else if (!strncmp(nm, "ui_in[", 6)) P_UI[atoi(nm + 6)] = id; else if (!strncmp(nm, "uo_out[", 7)) P_UO[atoi(nm + 7)] = id;
  }
  fclose(pf);
  memset(state, 0, sizeof state); while (update_all());
  set_signal(P_ENA, 1); while (run_wave());
  int NB = 0; for (int k = 0; k < NREG; k++) NB += reg_w[k];
  uint64_t *hr = calloc(NB, 8), *hg = calloc(3287, 8), *hgi = calloc(3287, 8), *hri = calloc(NB, 8);
  rtl_reset();
  long mism = 0, cyc = 0, nsamp = 0;
  uint32_t rn0 = 0;
  for (;;) {
    uint32_t t = (uint32_t)(cyc / 420000);
    if (t >= ticks) break;
    uint32_t pad;
    if (t < 150) pad = 0xFFF; else if (t < 210) pad = 0; else if (t < 225) pad = 0x180; else if (t < 280) pad = (t % 12 < 3) ? 0x180 : 0;
    else if (t < 300) pad = 0x040; else pad = 0xFFF;
    set_pad(pad);
    int samp = (cyc % SAMPLE) == 0;
    if (samp) {
      for (int k = 0, o = 0; k < NREG; k++) { uint64_t x = v[reg_var[k]]; for (int b = 0; b < reg_w[k]; b++, o++) { uint64_t bit = (x >> b) & 1; hr[o] = (hr[o] ^ bit) * 1099511628211ull; hri[o] = (hri[o] ^ (bit ^ 1)) * 1099511628211ull; } }
    }
    rtl_run(1);
    uint32_t ui = last_ui;
    for (int i = 0; i < 8; i++) set_signal(P_UI[i], (ui >> i) & 1);
    set_signal(P_RST, cyc < 16 ? 0 : 1);
    set_signal(P_CLK, 0); while (run_wave());
    if (samp) {
      for (int g = 0; g < 3287; g++) { uint64_t bit = state[g] & 1; hg[g] = (hg[g] ^ bit) * 1099511628211ull; }
      nsamp++;
    }
    uint32_t go = 0; for (int i = 0; i < 8; i++) go |= (state[P_UO[i]] & 1) << i;
    if (go != last_uo) { if (!mism) fprintf(stderr, "mismatch at %ld\n", cyc); mism++; }
    set_signal(P_CLK, 1); while (run_wave());
    cyc++;
    if (t != rn0 && t % 25 == 0) { rn0 = t; fprintf(stderr, "tick %u cycles %ld state %u score %x mism %ld\n", t, cyc, (unsigned)probe(P_STATE), (unsigned)probe(P_SCORE), mism); }
  }
  /* match */
  FILE *out = fopen("map.txt", "w");
  int matched = 0, constg = 0;
  uint64_t c0 = 0, c1 = 0; for (long i = 0; i < nsamp; i++) { c0 = (c0 ^ 0) * 1099511628211ull; c1 = (c1 ^ 1) * 1099511628211ull; }
  for (int g = 0; g < 3287; g++) {
    if (hg[g] == c0 || hg[g] == c1) { constg++; continue; }
    for (int o = 0; o < NB; o++) {
      if (hg[g] == hr[o]) { fprintf(out, "%d %d 0\n", g, o); matched++; break; }
      if (hg[g] == hri[o]) { fprintf(out, "%d %d 1\n", g, o); matched++; break; }
    }
  }
  fclose(out);
  int rconst = 0, rmapped = 0;
  for (int o = 0; o < NB; o++) if (hr[o] == c0 || hr[o] == c1) rconst++;
  fprintf(stderr, "cycles %ld samples %ld mismatches %ld | gates matched to a register bit: %d, constant gates: %d | register bits constant in run: %d of %d\n", cyc, nsamp, mism, matched, constg, rconst, NB);
  return 0;
}
