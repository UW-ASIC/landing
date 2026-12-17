"""Regenerate static/uw/discord-qr.svg from the Discord invite in config/_default/params.yaml.
Run from the repo root after changing the invite:  python3 scripts/discord_qr.py   (needs: pip install qrcode)"""
import re, qrcode
url = re.search(r'discord:\s*"([^"]+)"', open("config/_default/params.yaml").read()).group(1)
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=3)
q.add_data(url); q.make(fit=True)
m = q.get_matrix(); n = len(m)
d = "".join(f"M{x} {y}h1v1h-1z" for y, row in enumerate(m) for x, v in enumerate(row) if v)
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
       f'<title>QR code: {url}</title><rect width="{n}" height="{n}" fill="#F2F2F2"/><path fill="#0E0E0E" d="{d}"/></svg>\n')
open("static/uw/discord-qr.svg", "w").write(svg)
print(url, n, "modules")
