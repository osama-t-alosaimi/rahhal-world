#!/usr/bin/env python3
"""Generate Android launcher icons (mipmap PNGs) for Rahhal World.

Source priority:
  1. icons/icon.svg   (rasterised with cairosvg or rsvg-convert if present)
  2. icons/icon-512.png / icons/icon.png
  3. A drawn placeholder (navy globe + gold meridians) so the APK always
     builds; replaced automatically once the real icon source exists.

Outputs android/res/mipmap-*/ic_launcher{,_round}.png,
android/res/drawable-nodpi/ic_launcher_foreground.png and the adaptive
icon XML under mipmap-anydpi-v26/. Run after changing icons/icon.svg.
"""
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "res")
DENSITIES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
NAVY = (11, 46, 79, 255)
GOLD = (201, 162, 39, 255)
SAND = (247, 241, 227, 255)


def load_source():
    """Return a 1024x1024 PIL image from the real icon source, or None."""
    from PIL import Image

    svg = os.path.join(ROOT, "icons", "icon.svg")
    if os.path.isfile(svg):
        tmp = os.path.join(ROOT, "android", "build", "icon-source.png")
        os.makedirs(os.path.dirname(tmp), exist_ok=True)
        try:
            import cairosvg

            cairosvg.svg2png(url=svg, write_to=tmp, output_width=1024, output_height=1024)
            print("icon source: icons/icon.svg (cairosvg)")
            return Image.open(tmp).convert("RGBA")
        except ImportError:
            pass
        if shutil.which("rsvg-convert"):
            subprocess.run(["rsvg-convert", "-w", "1024", "-h", "1024", svg, "-o", tmp],
                           check=True)
            print("icon source: icons/icon.svg (rsvg-convert)")
            return Image.open(tmp).convert("RGBA")
        print("WARNING: icons/icon.svg exists but no SVG rasteriser "
              "(cairosvg/rsvg-convert); falling back.", file=sys.stderr)
    for name in ("icon-512.png", "icon.png", "icon-192.png"):
        path = os.path.join(ROOT, "icons", name)
        if os.path.isfile(path):
            print(f"icon source: icons/{name}")
            img = Image.open(path).convert("RGBA")
            return img.resize((1024, 1024), Image.LANCZOS)
    return None


def placeholder(size=1024, transparent=False):
    """Drawn stand-in: gold globe with meridians on deep navy."""
    from PIL import Image, ImageDraw

    ss = 4  # supersample for clean edges
    n = size * ss
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0) if transparent else NAVY)
    d = ImageDraw.Draw(img)
    cx = cy = n // 2
    r = int(n * 0.34)
    w = max(2, int(n * 0.016))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=GOLD, width=w)
    for frac in (0.38, 0.72):  # meridians
        rx = int(r * frac)
        d.ellipse([cx - rx, cy - r, cx + rx, cy + r], outline=GOLD, width=w)
    d.line([cx, cy - r, cx, cy + r], fill=GOLD, width=w)
    for frac in (-0.55, 0.0, 0.55):  # parallels (chord-clipped)
        y = cy + int(r * frac)
        half = int((r * r - (r * frac) ** 2) ** 0.5)
        d.line([cx - half, y, cx + half, y], fill=GOLD, width=w)
    # location pin, upper right of the globe
    px, py, pr = cx + int(r * 0.62), cy - int(r * 0.72), int(n * 0.075)
    d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=SAND)
    d.polygon([(px - pr * 0.72, py + pr * 0.55), (px + pr * 0.72, py + pr * 0.55),
               (px, py + pr * 1.9)], fill=SAND)
    hr = int(pr * 0.42)
    d.ellipse([px - hr, py - hr, px + hr, py + hr], fill=NAVY)
    return img.resize((size, size), Image.LANCZOS)


def round_mask(img):
    from PIL import Image, ImageDraw

    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, img.size[0], img.size[1]], fill=255)
    out = img.copy()
    out.putalpha(mask)
    return out


def main():
    from PIL import Image

    src = load_source()
    if src is None:
        print("icon source: none yet -> drawn placeholder "
              "(replace by adding icons/icon.svg and re-running)")
        base = placeholder(1024)
        foreground = placeholder(432, transparent=True)
    else:
        base = src
        foreground = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
        inner = src.resize((int(432 * 0.72), int(432 * 0.72)), Image.LANCZOS)
        foreground.alpha_composite(inner, ((432 - inner.size[0]) // 2,
                                           (432 - inner.size[1]) // 2))
    for density, px in DENSITIES.items():
        folder = os.path.join(RES, f"mipmap-{density}")
        os.makedirs(folder, exist_ok=True)
        icon = base.resize((px, px), Image.LANCZOS)
        icon.save(os.path.join(folder, "ic_launcher.png"))
        round_mask(icon).save(os.path.join(folder, "ic_launcher_round.png"))
    nodpi = os.path.join(RES, "drawable-nodpi")
    os.makedirs(nodpi, exist_ok=True)
    foreground.save(os.path.join(nodpi, "ic_launcher_foreground.png"))
    anydpi = os.path.join(RES, "mipmap-anydpi-v26")
    os.makedirs(anydpi, exist_ok=True)
    adaptive = ('<?xml version="1.0" encoding="utf-8"?>\n'
                '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                '    <background android:drawable="@color/ic_launcher_background"/>\n'
                '    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
                '</adaptive-icon>\n')
    for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
        with open(os.path.join(anydpi, name), "w", encoding="utf-8") as fh:
            fh.write(adaptive)
    print(f"icons written: {len(DENSITIES)} densities + adaptive (v26)")


if __name__ == "__main__":
    main()
