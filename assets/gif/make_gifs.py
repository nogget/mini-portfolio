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

# ---------- spinning CD with a rainbow glint ----------
frames = []
for k in range(12):
    im = Image.new('RGB', (32, 32), TRANSP)
    d = ImageDraw.Draw(im)
    d.ellipse((1, 1, 30, 30), fill=(200, 208, 220), outline=(120, 132, 150))
    a = 2 * math.pi * k / 12
    cols = [(255, 122, 209), (122, 215, 255), (157, 255, 154), (255, 240, 122)]
    for i, c in enumerate(cols):
        t = a + i * 0.32
        d.line((16 + 6 * math.cos(t), 16 + 6 * math.sin(t), 16 + 14 * math.cos(t), 16 + 14 * math.sin(t)), fill=c, width=3)
    d.ellipse((10, 10, 21, 21), fill=(230, 235, 242), outline=(150, 160, 178))
    d.ellipse((14, 14, 17, 17), fill=TRANSP)
    frames.append(im)
save(frames, 'cd.gif', 80)

# ---------- sparkle that twinkles ----------
frames = []
for k in range(8):
    im = Image.new('RGB', (24, 24), TRANSP)
    d = ImageDraw.Draw(im)
    r = [3, 6, 9, 11, 9, 6, 3, 1][k]
    c = (255, 230, 90) if k % 2 == 0 else (255, 255, 255)
    d.line((12 - r, 12, 12 + r, 12), fill=c, width=2)
    d.line((12, 12 - r, 12, 12 + r), fill=c, width=2)
    rr = r // 2
    d.line((12 - rr, 12 - rr, 12 + rr, 12 + rr), fill=(255, 200, 240))
    d.line((12 - rr, 12 + rr, 12 + rr, 12 - rr), fill=(255, 200, 240))
    frames.append(im)
save(frames, 'sparkle.gif', 110)

# ---------- little beige PC whose screen flickers ----------
frames = []
screens = [(40, 110, 220), (60, 160, 255), (40, 110, 220), (255, 255, 255)]
for k in range(8):
    im = Image.new('RGB', (36, 34), TRANSP)
    d = ImageDraw.Draw(im)
    d.rectangle((4, 1, 31, 22), fill=(233, 226, 205), outline=(110, 104, 80))
    d.rectangle((8, 4, 27, 18), fill=screens[k % 4] if k < 4 else (40, 110, 220))
    if k >= 4:
        d.rectangle((10, 6, 10 + (k - 3) * 4, 7), fill=(255, 255, 255))
        d.rectangle((10, 10, 12 + (k - 4) * 3, 11), fill=(255, 255, 255))
    d.rectangle((14, 23, 21, 25), fill=(190, 180, 150))
    d.rectangle((2, 26, 33, 32), fill=(233, 226, 205), outline=(110, 104, 80))
    for x in range(5, 31, 4):
        d.line((x, 29, x + 2, 29), fill=(150, 140, 110))
    d.point((29, 20), fill=(60, 220, 100) if k % 2 else (20, 80, 40))
    frames.append(im)
save(frames, 'computer.gif', 220)

# ---------- "WELCOME!" with a rainbow wave ----------
frames = []
word = 'WELCOME!'
rainbow = [(255, 60, 60), (255, 150, 0), (250, 220, 40), (60, 200, 90), (60, 150, 255), (150, 90, 255), (255, 90, 200)]
for k in range(14):
    im = Image.new('RGB', (88, 20), (247, 246, 242))  # the page's panel colour
    d = ImageDraw.Draw(im)
    for i, ch in enumerate(word):
        y = 4 + int(round(3 * math.sin(2 * math.pi * (k / 14) + i * 0.8)))
        c = rainbow[(i + k) % len(rainbow)]
        d.text((4 + i * 10 + 1, y + 1), ch, fill=(30, 30, 60), font=font)
        d.text((4 + i * 10, y), ch, fill=c, font=font)
    frames.append(im)
save(frames, 'welcome.gif', 90, transparent=False)

# ---------- a little hornet buzzing (Sac State spirit, original drawing) ----------
frames = []
for k in range(6):
    im = Image.new('RGB', (36, 28), TRANSP)
    d = ImageDraw.Draw(im)
    dy = [0, -1, -2, -1, 0, 1][k]
    wing = (225, 240, 255)
    if k % 2 == 0:
        d.ellipse((10, 2 + dy, 20, 12 + dy), fill=wing, outline=(140, 160, 190))
        d.ellipse((17, 1 + dy, 27, 11 + dy), fill=wing, outline=(140, 160, 190))
    else:
        d.ellipse((9, 7 + dy, 19, 13 + dy), fill=wing, outline=(140, 160, 190))
        d.ellipse((17, 6 + dy, 27, 12 + dy), fill=wing, outline=(140, 160, 190))
    d.ellipse((6, 11 + dy, 28, 24 + dy), fill=(196, 160, 40), outline=(40, 30, 10))
    for x in (12, 18):
        d.line((x, 12 + dy, x, 23 + dy), fill=(30, 50, 30), width=3)
    d.ellipse((24, 12 + dy, 33, 22 + dy), fill=(4, 57, 39))
    d.point((30, 15 + dy), fill=(255, 255, 255))
    d.polygon([(6, 17 + dy), (1, 18 + dy), (6, 19 + dy)], fill=(40, 30, 10))
    frames.append(im)
save(frames, 'hornet.gif', 90)
print('ok')
