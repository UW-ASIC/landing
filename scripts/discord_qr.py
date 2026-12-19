"""Regenerate static/uw/discord-qr.svg (the Discord invite QR) from the invite in config/_default/params.yaml.
Run from anywhere:  python3 scripts/discord_qr.py
Needs: pip install qrcode cairosvg opencv-contrib-python pillow numpy
It tries all 8 QR masks, decodes each at the site's display sizes (104 and 136 px) and 400 px, plain, blurred and
inverted, and keeps the most robust one; it prints whether every check passed. Check the output before committing.

Design ("ROUTED"): the code is the die. Hard square tiles in deep red, the favicon's I/O ring of grey pads around it,
and the XOR gate from static/favicon.svg wired by #FF2A1F leads to three red pads at the favicon's own positions.
"""

import re, sys, os, math
import qrcode, cairosvg, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
url = re.search(r'discord:\s*"([^"]+)"', open("config/_default/params.yaml").read()).group(1)
GATE_D = re.search(r'id="path32"', open("static/favicon.svg").read()) and \
    re.search(r'd="(M532 615[^"]+)"', open("static/favicon.svg").read()).group(1)

DIE, PADC, RED = "#111111", "#262626", "#FF2A1F"


def f(v):
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return re.sub(r"^(-?)0\.", r"\1.", s) if s not in ("", "-0") else "0"


EC = {"H": qrcode.constants.ERROR_CORRECT_H, "Q": qrcode.constants.ERROR_CORRECT_Q}
EC_LEVEL = os.environ.get("QRZ_EC", "H")


def matrix(mask):
    q = qrcode.QRCode(error_correction=EC[EC_LEVEL], border=0, mask_pattern=mask)
    q.add_data(url)
    q.make(fit=True)
    return q.get_matrix()


n = len(matrix(0))           # 33 (version 4-H)
C = n / 2                    # 16.5, centre of the symbol in module units


def is_finder(x, y):
    return (x < 8 and y < 8) or (x >= n - 8 and y < 8) or (x < 8 and y >= n - 8)


def is_align(x, y):
    return n - 9 <= x <= n - 5 and n - 9 <= y <= n - 5


def is_timing(x, y):
    return (y == 6 or x == 6) and 8 <= max(x, y) <= n - 9


def halo_cells(d, tx, ty, k, h):
    """symbol modules touched by the gate glyph grown by h modules (a placed cell's keep-out halo)."""
    S = 40                                     # raster px per module
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{n * S}" height="{n * S}" viewBox="0 0 {n} {n}">'
           f'<path transform="translate({tx} {ty}) scale({k})" d="{d}" fill="#fff" fill-rule="nonzero" '
           f'stroke="#fff" stroke-width="{2 * h / k}" stroke-linejoin="round"/></svg>')
    a = cv2.imdecode(np.frombuffer(cairosvg.svg2png(bytestring=svg.encode(), background_color="#000"), np.uint8), 0)
    return {(x, y) for y in range(n) for x in range(n)
            if a[y * S + 2:(y + 1) * S - 2, x * S + 2:(x + 1) * S - 2].max() > 127}


def is_format(x, y):
    return (y == 8 and (x < 9 or x >= n - 8)) or (x == 8 and (y < 9 or y >= n - 8))


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def poly_dist(px, py, pts):
    return min(seg_dist(px, py, *pts[i], *pts[i + 1]) for i in range(len(pts) - 1))


def build(cfg, mask):
    m = matrix(mask)
    margin, pad, gap = cfg["margin"], cfg["pad"], cfg["gap"]
    O = margin + pad + gap               # code origin inside the tile
    N = n + 2 * O
    tile = cfg["tile"]
    ins = (1 - tile) / 2

    # ---- gate geometry (module units, symbol coordinates) -----------------------------------
    clear = set()
    leads = []
    gate_svg = ""
    if cfg.get("gate"):
        k = cfg["gate_w"] / 528.0                 # glyph is 528 units wide, stroke 88 units
        gh = 872 * k
        gy0 = C - gh / 2 + cfg.get("gate_dy", 0)  # top of the output stub
        tx, ty = C - 268 * k, gy0 + 86 * k
        gate_svg = (f'<path transform="translate({f(O + tx)} {f(O + ty)}) scale({k:.6f})" fill="{RED}" '
                    f'fill-rule="evenodd" d="{GATE_D}"/>')
        if cfg.get("halo") is not None:
            clear |= halo_cells(GATE_D, tx, ty, k, cfg["halo"])
        else:
            hw, hh = cfg["clear_w"], cfg["clear_h"]
            x0, y0 = int(round(C - hw / 2)), int(round(gy0 + gh / 2 - hh / 2))
            clear |= {(x, y) for y in range(y0, y0 + hh) for x in range(x0, x0 + hw)}
        ytop, ybot = gy0, gy0 + gh
        if cfg.get("leads"):
            lx = (180 - 268) * k                  # input legs sit 1 stroke either side of centre
            pin_top = -(gap + pad / 2)            # centre of the top / bottom ring pads (symbol coords)
            pin_bot = n + gap + pad / 2
            jog = cfg.get("jog", 4)
            out = [(C, ytop + 0.05), (C, pin_top)]
            inl = [(C + lx, ybot - 0.05), (C + lx, ybot + 1.0), (C - jog, ybot + 1.0 + (jog + lx)), (C - jog, pin_bot)]
            inr = [(2 * C - x, y) for x, y in inl]
            leads = [out, inl, inr]
            r = cfg.get("street", 1.15)
            for x in range(n):
                for y in range(n):
                    if any(poly_dist(x + .5, y + .5, p) < r for p in leads):
                        clear.add((x, y))

    # ---- data tiles ----------------------------------------------------------------------------
    finder_tiles = cfg["finders"] == "tiles"
    dpath, fpath, vias = [], [], []
    for y in range(n):
        for x in range(n):
            if not m[y][x] or (x, y) in clear and not (is_finder(x, y) or is_align(x, y) or is_format(x, y)
                                                     or is_timing(x, y)):
                continue
            rect = f"M{f(O + x + ins)} {f(O + y + ins)}h{f(tile)}v{f(tile)}h-{f(tile)}z"
            if (x, y) in clear and is_timing(x, y) and leads:   # a timing module under a lead becomes a via
                vias.append(rect)
                continue
            if is_finder(x, y) and not finder_tiles:
                continue
            (fpath if is_finder(x, y) else dpath).append(rect)

    eyes = ""
    if not finder_tiles:                  # solid, sharp, square eyes; pin-1 chamfer on the top-left one
        ch = cfg.get("pin1", 0)
        parts = []
        for ex, ey in ((0, 0), (n - 7, 0), (0, n - 7)):
            X, Y = O + ex + ins, O + ey + ins
            s = 7 - 2 * ins
            # outer square
            if ch and (ex, ey) == (0, 0):
                parts.append(f"M{f(X + ch)} {f(Y)}H{f(X + s)}V{f(Y + s)}H{f(X)}V{f(Y + ch)}z")
            else:
                parts.append(f"M{f(X)} {f(Y)}H{f(X + s)}V{f(Y + s)}H{f(X)}z")
            a, b = O + ex + 1 - ins, O + ey + 1 - ins   # inner hole spans modules 1..5 (+seam)
            w = 5 + 2 * ins
            parts.append(f"M{f(a)} {f(b)}v{f(w)}h{f(w)}v-{f(w)}z")
            parts.append(f"M{f(O + ex + 2 + ins)} {f(O + ey + 2 + ins)}h{f(3 - 2 * ins)}v{f(3 - 2 * ins)}h-{f(3 - 2 * ins)}z")
        eyes = f'<path fill="{cfg["finder_col"]}" fill-rule="evenodd" d="{"".join(parts)}"/>'

    # ---- I/O pad ring --------------------------------------------------------------------------
    ring = ""
    if cfg.get("ring"):
        red_pads = set()
        if cfg.get("leads") or cfg.get("red_pads"):
            jog = cfg.get("jog", 4)
            red_pads = {("t", C), ("b", C - jog), ("b", C + jog)}
        grey, red = [], []
        for side in "tblr":
            for i in range(7):
                c = C + (i - 3) * cfg.get("pitch", 4)
                if side == "t":
                    x, y = O + c - pad / 2, margin
                elif side == "b":
                    x, y = O + c - pad / 2, N - margin - pad
                elif side == "l":
                    x, y = margin, O + c - pad / 2
                else:
                    x, y = N - margin - pad, O + c - pad / 2
                rect = f"M{f(x)} {f(y)}h{f(pad)}v{f(pad)}h-{f(pad)}z"
                (red if (side, c) in red_pads else grey).append(rect)
        ring = f'<path fill="{cfg.get("pad_col", PADC)}" d="{"".join(grey)}"/>'
        if red:
            ring += f'<path fill="{RED}" d="{"".join(red)}"/>'

    lead_svg = ""
    if leads:
        lw = cfg.get("lead_w", 0.5)
        ds = "".join("M" + "L".join(f"{f(O + x)} {f(O + y)}" for x, y in p) for p in leads)
        lead_svg = (f'<path fill="none" stroke="{RED}" stroke-width="{f(lw)}" stroke-linejoin="miter" '
                    f'stroke-miterlimit="10" d="{ds}"/>')

    frame = ""
    if cfg.get("frame"):                   # hero-box hairline: die seal ring with chamfered pin-1 corner
        fi, fw, ch = cfg["frame"]
        a, b = fi, N - fi
        frame = (f'<path fill="none" stroke="{cfg.get("frame_col", "#2C2C2C")}" stroke-width="{f(fw)}" '
                 f'd="M{f(a + ch)} {f(a)}H{f(b)}V{f(b)}H{f(a)}V{f(a + ch)}z"/>')

    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(N)} {f(N)}" shape-rendering="geometricPrecision">'
           f'<title>Join the UWASIC Discord: {url}</title>'
           f'<rect width="{f(N)}" height="{f(N)}" fill="{DIE}"/>{frame}{ring}'
           f'<path fill="{cfg["data_col"]}" d="{"".join(dpath)}"/>'
           + (f'<path fill="{cfg["finder_col"]}" d="{"".join(fpath)}"/>' if fpath else "")
           + f'{eyes}{lead_svg}'
           + (f'<path fill="{RED}" d="{"".join(vias)}"/>' if vias else "") + f'{gate_svg}</svg>\n')
    return svg, len(clear)


BASE = dict(margin=0.3, pad=1.0, gap=0.6, tile=0.94, finders="solid", ring=True, pad_col="#2C2C2C", jog=4)
GATE = dict(gate=True, gate_w=7, halo=1.0)   # glyph stroke = 7/6 module
DEEP = "#BC2018"          # brand red at ~72 % on the die: the core recedes, signal stays #FF2A1F
CONCEPTS = {
    "1": ("DIE: full-red tile core, I/O pad ring, gate in a keep-out",
          dict(BASE, **GATE, data_col=RED, finder_col=RED)),
    "2": ("SIGNAL: core in deep red, only the gate is #FF2A1F",
          dict(BASE, **GATE, data_col=DEEP, finder_col=DEEP)),
    "3": ("ROUTED: the favicon at QR scale, gate wired to 3 pads",
          dict(BASE, **GATE, data_col=DEEP, finder_col=DEEP, leads=True, lead_w=0.45, street=1.0)),
}

we, qd = cv2.wechat_qrcode_WeChatQRCode(), cv2.QRCodeDetector()


def png(svg, px):
    return cv2.imdecode(np.frombuffer(cairosvg.svg2png(bytestring=svg.encode(), output_width=px, output_height=px),
                                      np.uint8), cv2.IMREAD_COLOR)


def checks(svg):
    """per size: WeChat plain, WeChat inverted, WeChat 5x5 s1.5 blur (plain or inverted), QRCodeDetector inverted."""
    res = {}
    for px in (104, 136, 400):
        img = png(svg, px)
        p = max(8, px // 8)
        img = cv2.copyMakeBorder(img, p, p, p, p, cv2.BORDER_CONSTANT, value=(17, 17, 17))
        b = cv2.GaussianBlur(img, (5, 5), 1.5)
        wb, wbi = we.detectAndDecode(b)[0], we.detectAndDecode(255 - b)[0]
        res[px] = dict(we=list(we.detectAndDecode(img)[0]) == [url],
                       we_inv=list(we.detectAndDecode(255 - img)[0]) == [url],
                       we_blur=list(wb) == [url], we_blur_inv=list(wbi) == [url],
                       qd_inv=qd.detectAndDecode(255 - img)[0] == url)
    return res


def margin_score(svg):
    ok = 0
    for px in (92, 104, 112, 120, 136, 160):
        img = png(svg, px)
        img = cv2.copyMakeBorder(img, 14, 14, 14, 14, cv2.BORDER_CONSTANT, value=(17, 17, 17))
        for im in (img, cv2.GaussianBlur(img, (5, 5), 1.5), cv2.GaussianBlur(img, (5, 5), 2.0)):
            ok += (list(we.detectAndDecode(im)[0]) == [url]) + (list(we.detectAndDecode(255 - im)[0]) == [url]) + \
                  (qd.detectAndDecode(255 - im)[0] == url)
    return ok


def card(svg):
    c = np.full((136 + 48, 136 + 48, 3), 17, np.uint8)
    c[24:160, 24:160] = png(svg, 136)
    return cv2.resize(c, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)


if __name__ == "__main__":
    desc, cfg = CONCEPTS["3"]
    best = None
    for mask in range(8):
        svg, ncl = build(cfg, mask)
        c = checks(svg)
        req = sum(v for r in c.values() for v in r.values())
        key = (req, margin_score(svg))
        if best is None or key > best[0]:
            best = (key, mask, svg, c)
    (req, mar), mask, svg, c = best
    open("static/uw/discord-qr.svg", "w").write(svg)
    fails = [f"{name}@{px}" for px, r in c.items() for name, v in r.items() if not v]
    print(f"{url}: mask {mask}, required checks {req}/15, stress margin {mar}/54, {len(svg)} bytes, "
          f"{'FAILS: ' + ', '.join(fails) if fails else 'all pass'}")
