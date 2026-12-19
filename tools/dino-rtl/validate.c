/* Load RTL register snapshots into the layout gate netlist via map.txt, then run both side by side and compare
   uo_out. Shows whether the live layout view reproduces the chip's real state. */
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
static int P_CLK, P_RST, P_ENA, P_UI[8], P_UO[8];
int mg[8000], mo[8000], mi[8000], nm;
int main(void) {
  gate_n[0] = 3287;
  loadbin("luts.bin", luts, 3287 * 8); loadbin("inputs_start.bin", inputs_start, 3288 * 4); loadbin("outputs_start.bin", outputs_start, 3288 * 4);
  loadbin("inputs.bin", inputs, 8194 * 4); loadbin("outputs.bin", outputs, 8218 * 4);
  FILE *pf = fopen("pins.txt", "r"); char nmx[64]; int id;
  while (fscanf(pf, "%63s %d", nmx, &id) == 2) {
    if (!strcmp(nmx, "clk")) P_CLK = id; else if (!strcmp(nmx, "rst_n")) P_RST = id; else if (!strcmp(nmx, "ena")) P_ENA = id;
    else if (!strncmp(nmx, "ui_in[", 6)) P_UI[atoi(nmx + 6)] = id; else if (!strncmp(nmx, "uo_out[", 7)) P_UO[atoi(nmx + 7)] = id;
  }
  FILE *mf = fopen("map.txt", "r"); while (fscanf(mf, "%d %d %d", &mg[nm], &mo[nm], &mi[nm]) == 3) nm++; fclose(mf);
  memset(state, 0, sizeof state); while (update_all());
  rtl_reset();
  long cyc = 0; int bad_snap = 0, tot = 0; long badcyc = 0;
  for (int snap = 0; snap < 30; snap++) {
    long target = (long)(snap + 1) * 420000 * 3 + snap * 7919;
    while (cyc < target) {
      uint32_t t = cyc / 420000;
      uint32_t pad = t < 60 ? 0xFFF : (t % 9 < 2 ? 0x180 : (t % 13 < 2 ? 0x040 : 0xFFF));
      set_pad(pad); rtl_run(1); cyc++;
    }
    /* snapshot -> gates */
    uint8_t bits[512]; int o = 0;
    for (int k = 0; k < NREG; k++) for (int b = 0; b < reg_w[k]; b++) bits[o++] = (v[reg_var[k]] >> b) & 1;
    set_signal(P_CLK, 0); while (run_wave());
    for (int i = 0; i < nm; i++) set_signal(mg[i], bits[mo[i]] ^ mi[i]);
    set_signal(P_ENA, 1); set_signal(P_RST, 1);
    { uint32_t ui0 = last_ui; for (int i = 0; i < 8; i++) set_signal(P_UI[i], (ui0 >> i) & 1); set_signal(P_CLK, 0); while (run_wave()); int it=0; while (update_all() && it++ < 50); queue_end[0] = queue_end[1] = 0; memset(is_queued, 0, sizeof is_queued); }
    /* side by side for 3000 cycles */
    int mism = 0;
    for (int c = 0; c < 3000; c++) {
      uint8_t pre[512]; { int oo = 0; for (int k = 0; k < NREG; k++) for (int b = 0; b < reg_w[k]; b++) pre[oo++] = (v[reg_var[k]] >> b) & 1; }
      rtl_run(1); cyc++;
      uint32_t ui = last_ui;
      for (int i = 0; i < 8; i++) set_signal(P_UI[i], (ui >> i) & 1);
      set_signal(P_CLK, 0); while (run_wave());
      uint32_t go = 0; for (int i = 0; i < 8; i++) go |= (state[P_UO[i]] & 1) << i;
      if (go != last_uo) mism++;
      if (0) {
        uint8_t bb[512]; int oo = 0;
        for (int k = 0; k < NREG; k++) for (int b = 0; b < reg_w[k]; b++) bb[oo++] = (v[reg_var[k]] >> b) & 1;
        /* after rtl_run the RTL regs are post-clock; gate is pre-clock here, so compare against pre-run copy */
        int bad = 0; for (int i = 0; i < nm; i++) if (((state[mg[i]] & 1) ^ mi[i]) != pre[mo[i]]) { if (bad < 6) fprintf(stderr, "  c%d gate %d bit %d gate=%d rtl=%d\n", c, mg[i], mo[i], state[mg[i]] & 1 ^ mi[i], pre[mo[i]]); bad++; }
        fprintf(stderr, "c%d: %d mapped gates disagree, uo gate %02x rtl %02x\n", c, bad, go, last_uo);
      }
      set_signal(P_CLK, 1); while (run_wave());
    }
    tot++; if (mism) { bad_snap++; badcyc += mism; }
    fprintf(stderr, "snap %d tick %ld state %u score %x: %d/3000 cycles differ\n", snap, cyc / 420000, (unsigned)probe(P_STATE), (unsigned)probe(P_SCORE), mism);
  }
  fprintf(stderr, "%d of %d snapshots had any difference\n", bad_snap, tot);
}
