"""Roof iron, house walls, leaves, tower facades for the inland side. usage: python paint_props.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = Path(__file__).parent / 'textures'; R = np.random.default_rng(7); S = 1024


def noise(n, s=S, stretch=1): return np.asarray(Image.fromarray((R.random((n, max(2, n // stretch))) * 255).astype('uint8')).resize((s, s), Image.BICUBIC), np.float32) / 255
def cloud(a, s=S): return sum(noise(a * 2 ** i, s) / 2 ** i for i in range(4)) / 1.875


# four bands of roof: rusty, half rusty, painted red, bare zinc. Ribs run down the slope (v), sheets lap every 256 px
x = np.arange(S); rib = .80 + .20 * np.sin(x / S * 2 * np.pi * 48); lap = 1 - .35 * (x % 128 < 3)
rows = []
for base, rust, amt in (((118, 66, 42), (74, 40, 27), .55), ((142, 140, 136), (122, 66, 38), .62), ((128, 48, 38), (92, 52, 38), .35), ((164, 168, 170), (120, 84, 60), .22)):
    c = cloud(6)[:256]; st = noise(64, S, 1)[:256] * .5 + np.repeat(R.random((1, 256)), 4, 1) * .5; k = np.clip((c * .65 + st * .35 - (1 - amt)) * 5, 0, 1)[..., None]; a = np.array(base, np.float32) * (1 - k) + np.array(rust, np.float32) * k; a *= (rib * lap)[None, :, None] * (.82 + .36 * noise(90)[:256, :, None]); a[:3] *= .5; a[126:129] *= .6; rows.append(a)
Image.fromarray(np.concatenate(rows).clip(0, 255).astype('uint8')).save(OUT / 'roof.jpg', quality=88)

# walls: 2 x 2 tiles, 6 m x 3 m each: raw hollow blocks, stained grey render, painted plaster, planks and shop front
W = Image.new('RGB', (S, S)); d = ImageDraw.Draw(W)
def window(x, y, w, h, bars=True):
    d.rectangle([x - 7, y - 7, x + w + 7, y + h + 7], fill='#8d8880'); d.rectangle([x, y, x + w, y + h], fill='#161b20')
    for i in range(1, 7): d.line([x, y + h * i // 7, x + w, y + h * i // 7], fill='#4c5a62', width=5)
    if bars: [d.line([x + w * i // 5, y, x + w * i // 5, y + h], fill='#cfcabd', width=3) for i in range(6)]
    d.rectangle([x - 12, y + h + 7, x + w + 12, y + h + 14], fill='#a39d92')
for ox, oy, c in ((0, 0, '#9a968e'), (512, 0, '#8b8a86'), (0, 512, '#c2b79f'), (512, 512, '#7d6a53')): d.rectangle([ox, oy, ox + 511, oy + 511], fill=c)
for r in range(22):
    for k in range(0, 11): d.rectangle([max(0, k * 46 + (r % 2) * 23), r * 24, min(511, k * 46 + (r % 2) * 23 + 45), r * 24 + 23], outline='#7b776f', fill=tuple(int(v) for v in np.array([150, 146, 138]) + R.integers(-10, 11)))
for i in range(26): d.rectangle([512 + i * 20, 512, 512 + i * 20 + 18, 1023], fill=tuple(int(v) for v in np.array([122, 102, 78]) + R.integers(-18, 19)))
window(70, 120, 130, 130); window(330, 120, 120, 130); d.rectangle([232, 200, 306, 511], fill='#4a3324'); window(570, 130, 150, 120); window(820, 130, 140, 120); d.rectangle([748, 210, 800, 511], fill='#30414e')
window(60, 640, 140, 130, False); window(320, 640, 140, 130); d.rectangle([228, 716, 300, 1023], fill='#6d2f24'); d.rectangle([560, 690, 800, 900], fill='#14110e'); d.rectangle([548, 640, 812, 692], fill='#b43328'); [d.rectangle([548 + i * 44, 640, 548 + i * 44 + 21, 692], fill='#e8e4da') for i in range(6)]
for i in range(26): d.rectangle([566 + i % 13 * 18, 740 + i // 13 * 70, 566 + i % 13 * 18 + 13, 772 + i // 13 * 70], fill=['#d9a520', '#c23b2b', '#2f7fbf', '#e9e4d6', '#3e9a56'][i % 5])
d.rectangle([850, 720, 930, 1023], fill='#3b2a1e')
a = np.asarray(W, np.float32); yy = np.arange(S) % 512; run = np.repeat(R.random((4, S // 8)), 8, 1); run = np.asarray(Image.fromarray((run * 255).astype('uint8')).resize((S, S), Image.BICUBIC), np.float32) / 255
a *= (.72 + .5 * cloud(5))[..., None]; a *= (1 - .42 * np.clip((yy - 380) / 130, 0, 1) * (.5 + noise(40).mean(1)))[:, None, None]; a *= (1 - .28 * np.clip(run - .55, 0, 1) * 2)[..., None]
Image.fromarray(a.clip(0, 255).astype('uint8')).save(OUT / 'walls.jpg', quality=88)

# tower facade 512: 6 floors x 6 bays with balconies
T = Image.new('RGB', (512, 512), '#d9d5cb'); d = ImageDraw.Draw(T)
for r in range(6):
    for c in range(6):
        X, Y = c * 85, r * 85; d.rectangle([X + 10, Y + 16, X + 74, Y + 66], fill='#33424f' if (r * 5 + c * 3) % 4 else '#55687a'); d.line([X + 42, Y + 16, X + 42, Y + 66], fill='#b9b6ae', width=4)
        if c % 3 == 1: d.rectangle([X + 4, Y + 50, X + 81, Y + 68], fill='#c3beb2'); d.line([X + 4, Y + 50, X + 81, Y + 50], fill='#8c887e', width=3)
    d.rectangle([0, r * 85 + 74, 511, r * 85 + 84], fill='#bdb8ac')
a = np.asarray(T, np.float32) * (.84 + .3 * cloud(4, 512))[..., None]; Image.fromarray(a.clip(0, 255).astype('uint8')).save(OUT / 'tower.jpg', quality=86)

# leaf card: a spray of mango / talisay leaves with alpha
L = Image.new('RGBA', (512, 512), (86, 118, 44, 0)); d = ImageDraw.Draw(L)
for i in range(420):
    r = 235 * R.random() ** .55; t = R.random() * 6.283; cx, cy = 256 + r * np.cos(t), 256 + r * np.sin(t) * .92; a0 = t + R.normal() * .7; ln, wd = 20 + 20 * R.random(), 7 + 5 * R.random(); g = .55 + .75 * R.random() * (1.25 - .5 * cy / 512)
    p = [(cx + np.cos(a0) * ln * u - np.sin(a0) * wd * v, cy + np.sin(a0) * ln * u + np.cos(a0) * wd * v) for u, v in ((-1, 0), (-.4, .8), (.3, .9), (1, 0), (.3, -.9), (-.4, -.8))]; d.polygon(p, fill=(int(104 * g), int(142 * g), int(52 * g), 255))
L.save(OUT / 'leaves.png')
print('ok')
