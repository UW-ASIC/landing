"""Regenerate static/uw/discord-qr.svg from the Discord invite in config/_default/params.yaml.
Black modules on UWASIC red, with the XOR-gate favicon in the centre (high error correction leaves room for it).
Run from the repo root after changing the invite:  python3 scripts/discord_qr.py   (needs: pip install qrcode)"""
import re, qrcode

RED, BLACK = "#FF2A1F", "#0E0E0E"
url = re.search(r'discord:\s*"([^"]+)"', open("config/_default/params.yaml").read()).group(1)
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, border=3)
q.add_data(url); q.make(fit=True)
m = q.get_matrix(); n = len(m)

# centre plate: the favicon on a black square, about a fifth of the code's width, aligned to whole modules
inner = n - 6                                   # modules inside the quiet zone
size = max(7, round(inner * 0.24)) | 1          # odd, so it centres on a module
lo = (n - size) // 2
for y in range(lo - 1, lo + size + 1):          # clear the modules under the plate (plus a 1-module margin)
    for x in range(lo - 1, lo + size + 1):
        m[y][x] = False
d = "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(m) for x, v in enumerate(row) if v)

fav = open("static/favicon.svg").read()
body = re.search(r"<svg[^>]*>(.*)</svg>", fav, re.S).group(1)
body = re.sub(r"<sodipodi:namedview.*?/>|<defs[^>]*/>|<metadata.*?</metadata>", "", body, flags=re.S)
body = re.sub(r'\s(?:inkscape|sodipodi):[\w-]+="[^"]*"', "", body)
body = re.sub(r'\sid="[^"]*"', "", body)
body = re.sub(r"\s+", " ", body).strip()

svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}">'
       f'<title>QR code: {url}</title>'
       f'<rect width="{n}" height="{n}" fill="{RED}"/>'
       f'<path fill="{BLACK}" shape-rendering="crispEdges" d="{d}"/>'
       f'<rect x="{lo - 0.5}" y="{lo - 0.5}" width="{size + 1}" height="{size + 1}" rx="1" fill="{BLACK}"/>'
       f'<svg x="{lo}" y="{lo}" width="{size}" height="{size}" viewBox="0 0 1000 1000">{body}</svg>'
       f'</svg>\n')
open("static/uw/discord-qr.svg", "w").write(svg)
print(url, n, "modules, logo", size, "modules")
