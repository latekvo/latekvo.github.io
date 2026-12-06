# Writes the hero's plates to src/assets/hero.
#   python3 tools/hero/build.py MASTER_DIR   (needs numpy, Pillow and avifenc)
# MASTER_DIR is eroded/master on the lookdev-landscape branch: desk.png
# (2880x1800) and port.png (1170x2532), the eroded prototype's lossless frames,
# and desk-sky.webp and port-sky.webp, their sky coverage as alpha.
#
# Each plate is cropped, at its aspect ratio and keeping its summit's height,
# so the summit lands SUMMIT_X across. Then, per plate:
#   NAME-WIDTH.avif  the plate at each srcset width, the largest its own
#   NAME-lqip.webp   a placeholder the page inlines until the AVIF arrives
#   NAME-sky.svg     the sky as a vector mask, which puts the name behind the
#                    massif
# and frame.json: per plate, its aspect ratio, where the summit sits, and the
# sky's steps (see below); and public/favicon.svg, the desk plate's summit.
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
OUT = os.path.join(ROOT, "src/assets/hero")
PLATES = {
    # name: (SUMMIT_X, smaller srcset widths, placeholder size)
    "desk": (0.56, [1440, 1920], (48, 30)),
    "port": (0.09, [780], (24, 52)),
}


def simplify(pts, tol):
    # Ramer-Douglas-Peucker
    keep = np.zeros(len(pts), bool)
    keep[[0, -1]] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j - i < 2:
            continue
        a, b = pts[i], pts[j]
        d = b - a
        seg = pts[i + 1 : j] - a
        dist = np.abs(d[0] * seg[:, 1] - d[1] * seg[:, 0]) / np.hypot(*d)
        k = int(np.argmax(dist))
        if dist[k] > tol:
            keep[i + 1 + k] = True
            stack += [(i, i + 1 + k), (i + 1 + k, j)]
    return pts[keep]


def sky_svg(sky):
    H, W = sky.shape
    # The sky is contiguous from the top of every column, so its coverage
    # summed down a column is the skyline's height there, to a subpixel.
    y = sky.sum(axis=0)
    pts = np.column_stack([np.arange(W) + 0.5, y])
    pts = np.vstack([[0, y[0]], pts, [W, y[-1]]])
    # Right to left, from the top-right corner down to the skyline and back.
    pts = np.round(simplify(pts, 0.75)[::-1], 1)
    steps = "".join(
        f"l{dx:g}{' ' if dy >= 0 else ''}{dy:g}" for dx, dy in np.round(np.diff(pts, axis=0), 1)
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
        f'viewBox="0 0 {W} {H}" preserveAspectRatio="none">'
        f'<path d="M0 0H{W}V{pts[0][1]:g}{steps}Z"/></svg>\n'
    )


def favicon(sky, sx, sy):
    # A 32-unit tile, half a plate wide, with the summit in the middle 0.3 down:
    # the west face in alpenglow, the east in shadow, parted by the fall line,
    # which drops 0.19 east per unit down.
    y = sky.sum(axis=0)
    side = 0.5 * sky.shape[1]
    left, top = sx - side / 2, sy - 0.3 * side
    fall = lambda v: 16 + 0.19 * (v - 9.6)
    xs = np.arange(int(left), int(left + side) + 1)
    pts = simplify(np.column_stack([xs + 0.5 - left, y[xs] - top]) * 32 / side, 0.12)
    face = "M0 32L" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + "L32 32Z"
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="s" x2="0" y2="1">
      <stop offset="0" stop-color="#303c5a" />
      <stop offset=".6" stop-color="#7a7189" />
    </linearGradient>
    <clipPath id="t"><rect width="32" height="32" rx="7" /></clipPath>
    <clipPath id="w"><path d="M0 0H{fall(0):.1f}L{fall(32):.1f} 32H0Z" /></clipPath>
  </defs>
  <g clip-path="url(#t)">
    <rect width="32" height="32" fill="url(#s)" />
    <path d="{face}" fill="#3a4468" />
    <path d="{face}" fill="#d9897c" clip-path="url(#w)" />
  </g>
</svg>
"""


frame = {}
with tempfile.TemporaryDirectory() as stage:
    for name, (target, widths, lqip) in PLATES.items():
        plate = Image.open(os.path.join(sys.argv[1], f"{name}.png")).convert("RGB")
        sky = np.asarray(Image.open(os.path.join(sys.argv[1], f"{name}-sky.webp")))
        sky = sky[..., 3].astype(np.float64) / 255
        H, W = sky.shape
        # the summit: the skyline's highest point
        sx = int(np.argmin(sky.sum(axis=0))) + 0.5
        sy = sky.sum(axis=0).min()
        if name == "desk":
            with open(os.path.join(stage, "favicon.svg"), "w") as f:
                f.write(favicon(sky, sx, sy))
        x0 = round((sx - target * W) / (1 - target))
        if x0 < 0:
            sys.exit(f"{name}: the summit lies left of SUMMIT_X")
        w, h = W - x0, round((W - x0) * H / W)
        y0 = round(sy - sy / H * h)
        plate, sky = plate.crop((x0, y0, W, y0 + h)), sky[y0 : y0 + h, x0:]
        # Steps [u, v]: from the left edge to u across, the skyline stays below
        # v down (fractions of the plate). The name hangs from the top left, so
        # it clears the massif if its lower right corner is under any step.
        # A step is kept only if every wider one is higher, and none is
        # narrower than 0.28, where the name would be too small to want.
        line = sky.sum(axis=0) / h
        steps = []
        for u in np.arange(25, 6, -1) / 25:
            v = round(float(line[: round(u * w)].min()), 4)
            if not steps or v > steps[-1][1]:
                steps.append([round(float(u), 2), v])
        frame[name] = {
            "aspect": round(w / h, 4),
            "px": round((sx - x0) / w, 4),
            "py": round(float(sy - y0) / h, 4),
            "steps": steps[::-1],
        }

        png = os.path.join(stage, "plate.png")
        for width in widths + [w]:
            plate.resize((width, round(width * h / w)), Image.LANCZOS).save(png)
            avif = os.path.join(stage, f"{name}-{width}.avif")
            subprocess.run(
                ["avifenc", "-q", "60", "-s", "2", "-d", "10", "-y", "420", png, avif],
                check=True,
                capture_output=True,
            )
        os.remove(png)
        # near enough the plate's aspect ratio to crop alike
        plate.resize(lqip, Image.BOX).save(os.path.join(stage, f"{name}-lqip.webp"), quality=90, method=6)
        with open(os.path.join(stage, f"{name}-sky.svg"), "w") as f:
            f.write(sky_svg(sky))
        print(name, f"crop {w}x{h}+{x0}+{y0}", frame[name])

    with open(os.path.join(stage, "frame.json"), "w") as f:
        json.dump(frame, f, indent=2)
        f.write("\n")
    # All built: replace the old outputs. Hero.astro ships every AVIF in OUT.
    os.makedirs(OUT, exist_ok=True)
    for old in glob.glob(os.path.join(OUT, "*.avif")):
        os.remove(old)
    shutil.move(os.path.join(stage, "favicon.svg"), os.path.join(ROOT, "public/favicon.svg"))
    for f in os.listdir(stage):
        shutil.move(os.path.join(stage, f), os.path.join(OUT, f))
