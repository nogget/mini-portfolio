"""Draws the site's retro GIFs from scratch (original art, released CC0)."""
import math, random, sys, os
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
TRANSP = (255, 0, 255)


def save(frames, name, ms, transparent=True):
    W, H = frames[0].size
    strip = Image.new('RGB', (W, H * len(frames)))
    for i, f in enumerate(frames):
        strip.paste(f.convert('RGB'), (0, i * H))
    master = strip.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = [f.convert('RGB').quantize(palette=master, dither=Image.Dither.NONE) for f in frames]
    kw = dict(save_all=True, append_images=pal[1:], duration=ms, loop=0, disposal=2)
    if transparent:
        pl = master.getpalette()
        n = len(pl) // 3
        kw['transparency'] = min(range(n), key=lambda i: sum((a - b) ** 2 for a, b in zip(pl[i * 3:i * 3 + 3], TRANSP)))
    pal[0].save(os.path.join(out, name), **kw)


# ---------- spinning globe: procedural continents on a sphere ----------
random.seed(7)
blobs = [(random.uniform(0, 2 * math.pi), random.uniform(-1.1, 1.1), random.uniform(0.25, 0.6)) for _ in range(14)]


def land(lon, lat):
    s = 0
    for bl, bt, r in blobs:
        d = math.acos(max(-1, min(1, math.sin(lat) * math.sin(bt) + math.cos(lat) * math.cos(bt) * math.cos(lon - bl))))
        s += max(0, 1 - d / r)
    return s > 0.4


S = 40
frames = []
for k in range(24):
    rot = 2 * math.pi * k / 24
    im = Image.new('RGB', (S, S), TRANSP)
    px = im.load()
    for y in range(S):
        for x in range(S):
            nx = (x + 0.5 - S / 2) / (S / 2 - 1)
            ny = (y + 0.5 - S / 2) / (S / 2 - 1)
            if nx * nx + ny * ny > 1:
                continue
            nz = math.sqrt(1 - nx * nx - ny * ny)
            # tilt the axis a little
            t = 0.4
            ty = ny * math.cos(t) - nz * math.sin(t)
            tz = ny * math.sin(t) + nz * math.cos(t)
            lat = math.asin(-ty)
            lon = math.atan2(nx, tz) + rot
            shade = 0.45 + 0.55 * max(0, (-nx * 0.5 - ny * 0.5 + nz * 0.7))
            if land(lon, lat):
                base = (88, 178, 74) if abs(lat) < 1.0 else (236, 240, 244)
            else:
                base = (38, 110, 214)
            c = tuple(min(255, int(v * shade + 14)) for v in base)
            px[x, y] = c
    # specular dot
    d = ImageDraw.Draw(im)
    d.ellipse((10, 8, 14, 12), fill=(220, 240, 255))
    frames.append(im)
save(frames, 'globe.gif', 90)

# ---------- envelope that bounces with a sparkle ----------
frames = []
for k in range(12):
    im = Image.new('RGB', (40, 32), TRANSP)
    d = ImageDraw.Draw(im)
    dy = int(round(2 * math.sin(2 * math.pi * k / 12)))
    x0, y0 = 4, 9 + dy
    d.rectangle((x0, y0, x0 + 28, y0 + 18), fill=(250, 246, 230), outline=(90, 90, 120))
    d.line((x0, y0, x0 + 14, y0 + 10, x0 + 28, y0), fill=(90, 90, 120))
    d.line((x0, y0 + 18, x0 + 11, y0 + 8), fill=(170, 170, 190))
    d.line((x0 + 28, y0 + 18, x0 + 17, y0 + 8), fill=(170, 170, 190))
    d.rectangle((x0 + 22, y0 + 2, x0 + 26, y0 + 6), fill=(220, 50, 90))
    if k % 6 < 3:
        sx, sy = 34, 4 + (k % 3)
        d.line((sx - 3, sy, sx + 3, sy), fill=(255, 220, 80))
        d.line((sx, sy - 3, sx, sy + 3), fill=(255, 220, 80))
    frames.append(im)
save(frames, 'mail.gif', 110)

# ---------- "NEW!" badge cycling colours ----------
font = ImageFont.load_default()
cols = [(255, 60, 60), (255, 170, 0), (250, 230, 40), (60, 210, 90), (60, 150, 255), (200, 90, 255)]
frames = []
for k in range(6):
    im = Image.new('RGB', (36, 16), TRANSP)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 35, 15), fill=cols[k], outline=(0, 0, 0))
    d.text((5, 2), 'NEW!', fill=(255, 255, 255) if k not in (2,) else (0, 0, 0), font=font)
    frames.append(im)
save(frames, 'new.gif', 160, transparent=False)

# ---------- under-construction stripe bar ----------
frames = []
W, H = 160, 22
for k in range(8):
    im = Image.new('RGB', (W, H), (0, 0, 0))
    d = ImageDraw.Draw(im)
    for i in range(-2, W // 8 + 3):
        x = i * 16 + k * 2
        d.polygon([(x, 0), (x + 8, 0), (x + 8 - H, H), (x - H, H)], fill=(250, 204, 0))
    d.rectangle((28, 4, W - 29, H - 5), fill=(0, 0, 0))
    d.text((34, 5), 'STILL BUILDING!', fill=(250, 204, 0) if k % 4 < 2 else (255, 255, 255), font=font)
    frames.append(im)
save(frames, 'construction.gif', 120, transparent=False)
print('ok')
