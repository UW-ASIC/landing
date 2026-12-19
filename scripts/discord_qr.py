"""Regenerate static/uw/discord-qr.svg from the Discord invite in config/_default/params.yaml.

Design: UWASIC red on near-black. Data modules are square pads on a die grid (0.8 pad, 0.2 street);
the finder eyes are a red seal ring and a centre pad drawn on the same grid; the XOR-gate favicon sits in
the centre like a die in its package. Error correction is H; the cleared centre is 9x9 modules.

The quiet zone in the file is one module: the site shows the code on a dark card, which continues it.

Run from the repo root after changing the invite:  python3 scripts/discord_qr.py
Needs `qrcode`. If `opencv-contrib-python` and `cairosvg` are installed it also tries all eight masks,
decodes each one at the sizes the site uses (plain, blurred and inverted) and keeps the most robust.
"""
import re
import qrcode

BG, RED, GREY, PLATE = "#0E0E0E", "#FF2A1F", "#3A3A3A", "#111"
QUIET = 1        # quiet-zone modules inside the SVG
CLEAR = 9        # cleared centre, in modules (odd so it centres); about a quarter of the drawn width
PAD = 0.8        # pad size within each 1x1 module cell
INSET = (1 - PAD) / 2
OUT = "static/uw/discord-qr.svg"

url = re.search(r'discord:\s*"([^"]+)"', open("config/_default/params.yaml").read()).group(1)


def favicon():
    """static/favicon.svg without the editor metadata and ids."""
    body = re.search(r"<svg[^>]*>(.*)</svg>", open("static/favicon.svg").read(), re.S).group(1)
    body = re.sub(r"<sodipodi:namedview.*?/>|<defs[^>]*/>|<metadata.*?</metadata>", "", body, flags=re.S)
    body = re.sub(r'\s(?:inkscape|sodipodi):[\w-]+="[^"]*"', "", body)
    body = re.sub(r'\sid="[^"]*"', "", body)
    return re.sub(r">\s+<", "><", re.sub(r"\s+", " ", body)).strip()


def f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return re.sub(r"^(-?)0\.", r"\1.", s)   # 0.8 -> .8


def build(mask):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=0, mask_pattern=mask)
    q.add_data(url)
    q.make(fit=True)
    m = q.get_matrix()
    n = len(m)
    lo = (n - CLEAR) // 2
    N = n + 2 * QUIET

    def skip(x, y):  # finder patterns and the logo's square are drawn separately
        return (x < 7 and y < 7) or (x >= n - 7 and y < 7) or (x < 7 and y >= n - 7) or \
               (lo <= x < lo + CLEAR and lo <= y < lo + CLEAR)

    # data pads: one path; after each z the pen is back at the pad's corner, so moves are whole modules
    d, px, py = [], -QUIET, 0
    for y in range(n):
        for x in range(n):
            if m[y][x] and not skip(x, y):
                d.append(f"M{f(x + QUIET + INSET)} {f(y + QUIET + INSET)}" if not d else f"m{x - px} {y - py}")
                d.append(f"h{f(PAD)}v{f(PAD)}h-{f(PAD)}z")
                px, py = x, y

    # finder eyes on the same grid: seal ring (outer edge and hole on pad edges) and a 3x3 centre pad
    eyes = []
    r, s = 0.5, 7 - 2 * INSET
    for ex, ey in ((0, 0), (n - 7, 0), (0, n - 7)):
        X, Y = ex + QUIET + INSET, ey + QUIET + INSET
        a, h = f(s - 2 * r), f(s - 2 * PAD)
        eyes.append(f"M{f(X + r)} {f(Y)}h{a}a{r} {r} 0 0 1 {r} {r}v{a}a{r} {r} 0 0 1-{r} {r}h-{a}"
                    f"a{r} {r} 0 0 1-{r}-{r}v-{a}a{r} {r} 0 0 1 {r}-{r}z"
                    f"M{f(X + PAD)} {f(Y + PAD)}v{h}h{h}v-{h}z")
    pupils = "".join(f'<rect x="{f(ex + QUIET + 2 + INSET)}" y="{f(ey + QUIET + 2 + INSET)}" width="{f(3 - 2 * INSET)}" '
                     f'height="{f(3 - 2 * INSET)}" rx=".25"/>' for ex, ey in ((0, 0), (n - 7, 0), (0, n - 7)))

    # centre: a package plate with a grey edge, the favicon cropped to its pin ring
    p0, ps = lo + QUIET + 0.5, CLEAR - 1
    logo = (f'<rect x="{f(p0)}" y="{f(p0)}" width="{ps}" height="{ps}" rx=".5" fill="{PLATE}" stroke="{GREY}" stroke-width=".3"/>'
            f'<svg x="{f(p0)}" y="{f(p0)}" width="{ps}" height="{ps}" viewBox="80 80 840 840">{favicon()}</svg>')

    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}">'
            f'<title>UWASIC Discord: {url}</title>'
            f'<rect width="{N}" height="{N}" fill="{BG}"/>'
            f'<g fill="{RED}"><path d="{"".join(d)}"/><path fill-rule="evenodd" d="{"".join(eyes)}"/>{pupils}</g>'
            f'{logo}</svg>\n'), m, n, lo


def decode_checks(svg):
    """(required checks passed, required total, extra checks passed) or None without opencv/cairosvg."""
    try:
        import cairosvg, cv2, numpy as np
    except ImportError:
        return None
    we, qd = cv2.wechat_qrcode_WeChatQRCode(), cv2.QRCodeDetector()
    req = extra = total = 0
    for px in (96, 104, 112, 120, 136, 160, 400):
        png = cairosvg.svg2png(bytestring=svg.encode(), output_width=px, output_height=px)
        img = cv2.imdecode(np.frombuffer(png, np.uint8), cv2.IMREAD_COLOR)
        pad = max(8, px // 8)
        img = cv2.copyMakeBorder(img, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(14, 14, 14))
        blur = cv2.GaussianBlur(img, (5, 5), 1.5)
        if px in (104, 136, 400):   # what the site needs: WeChat plain/blurred, either polarity; OpenCV inverted
            for ok in (url in we.detectAndDecode(img)[0], url in we.detectAndDecode(255 - img)[0],
                       url in we.detectAndDecode(blur)[0], url in we.detectAndDecode(255 - blur)[0],
                       qd.detectAndDecode(255 - img)[0] == url):
                req += ok
                total += 1
        for im in (img, blur, cv2.GaussianBlur(img, (5, 5), 1.8)):   # margin: nearby sizes, heavier blur
            extra += (url in we.detectAndDecode(255 - im)[0]) + (qd.detectAndDecode(255 - im)[0] == url)
    return req, total, extra


best = None
for mask in range(8):
    svg, m, n, lo = build(mask)
    lost = sum(m[y][x] for y in range(lo, lo + CLEAR) for x in range(lo, lo + CLEAR))
    checks = decode_checks(svg)
    key = (checks[0], checks[2], -lost) if checks else (0, 0, -lost)   # fallback: fewest modules under the logo
    if best is None or key > best[0]:
        best = (key, mask, svg, n, checks)

key, mask, svg, n, checks = best
open(OUT, "w").write(svg)
print(f"{url}: version {(n - 17) // 4}-H, {n} modules, mask {mask}, centre {CLEAR}x{CLEAR}, {len(svg)} bytes -> {OUT}")
if checks:
    print(f"decode checks: {checks[0]}/{checks[1]} required" + ("" if checks[0] == checks[1] else "  ** NOT ALL PASSING **"))
else:
    print("opencv/cairosvg not installed: mask chosen by fewest modules under the logo, decode not verified")
