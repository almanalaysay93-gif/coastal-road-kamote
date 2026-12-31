"""Repaints the CC0 MakeHuman clothes textures into the cast of the game: KAMOTE jersey, leather jacket, Coastal Patrol / LTO uniforms, runners, cyclist.
usage: python paint_characters.py MAKEHUMAN_ASSET_FOLDER"""
import sys, os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

U = Path(sys.argv[1]); OUT = Path(__file__).parent / 'textures'; OUT.mkdir(exist_ok=True)
S = 1024
FONT = lambda n, f='impact.ttf': ImageFont.truetype(f'C:/Windows/Fonts/{f}', n)
src = lambda p: Image.open(next((U / p).glob('*diffuse*.png'))).convert('RGB').resize((S, S), Image.LANCZOS)
lum = lambda im: np.asarray(im.convert('L'), np.float32) / 255
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def shade(base, im, gain=1.0):
    """Keeps folds and stitches of the source cloth: colour picture times its brightness against the local mean."""
    l = lum(im); m = np.asarray(Image.fromarray((l * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(40)), np.float32) / 255
    k = np.clip(1 + (l / np.maximum(m, .05) - 1) * gain, .45, 1.6)
    return np.clip(np.asarray(base, np.float32) * k[..., None], 0, 255).astype('uint8')


def cloth(top, trousers, im, trouser_box, keep_jeans=False):
    """top: PIL picture for the shirt, trousers: hex colour for the lower garment."""
    a = shade(top, im, .8)
    x0, y0, x1, y1 = trouser_box
    src_j = np.asarray(im)[y0:y1, x0:x1]
    a[y0:y1, x0:x1] = src_j if keep_jeans else shade(np.ones((S, S, 3), np.float32) * hexc(trousers), im, .55)[y0:y1, x0:x1]
    return Image.fromarray(a)


def text(d, xy, s, size, fill, f='impact.ttf', stroke=0, sf='#000'):
    d.text(xy, s, font=FONT(size, f), fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=sf)


def ph_flag(d, x, y, w):
    h = w // 2
    d.rectangle([x, y, x + w, y + h // 2], fill='#1238a8'); d.rectangle([x, y + h // 2, x + w, y + h], fill='#ce1126')
    d.polygon([(x, y), (x, y + h), (x + int(w * .45), y + h // 2)], fill='#fff'); d.ellipse([x + 3, y + h // 2 - 3, x + 9, y + h // 2 + 3], fill='#fcd116')


# --- Kamote rider: charcoal dry-fit with orange panels. Islands of male_casualsuit02 at 1024: back x 5-340 y 10-400, front x 415-740, sleeves x 730-990 (y 60-400 and y 610-950)
s2 = src('clothes/male_casualsuit02')
flat = Image.new('RGB', (S, S), '#5f6a78'); g2 = Image.composite(Image.new('RGB', (S, S), '#808080'), s2, Image.fromarray(((np.asarray(s2)[..., 0] > 120) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))  # drop the orange logo of the source
j = Image.new('RGB', (S, S), '#2b2e34'); d = ImageDraw.Draw(j)
O, G = '#ee5a10', '#5a5f68'
for x0, back in ((5, True), (415, False)):
    w = 330; cx = x0 + w // 2
    d.polygon([(x0, 0), (cx - 60, 0), (x0 + 40, 170), (x0, 170)], fill=O); d.polygon([(x0 + w, 0), (cx + 60, 0), (x0 + w - 40, 170), (x0 + w, 170)], fill=O)     # shoulders
    d.polygon([(x0 + 26, 150), (x0 + 48, 150), (x0 + 20, 170 + 60), (x0, 230), (x0, 180)], fill='#16181b'); d.polygon([(x0 + w - 26, 150), (x0 + w - 48, 150), (x0 + w - 20, 230), (x0 + w, 230), (x0 + w, 180)], fill='#16181b')
    for sgn, e in ((1, x0), (-1, x0 + w)):                                                                                                                  # orange flank flashes
        d.polygon([(e, 230), (e + sgn * 48, 290), (e + sgn * 26, 330), (e + sgn * 62, 420), (e, 420)], fill=O)
        d.polygon([(e + sgn * 62, 250), (e + sgn * 84, 320), (e + sgn * 70, 420), (e + sgn * 84, 420), (e + sgn * 100, 320)], fill=G)
    if back:
        text(d, (cx, 128), 'KAMOTE', 60, '#f6f3ec'); text(d, (cx, 178), 'DAVAO  150', 28, O)
    else:
        d.polygon([(cx - 120, 250), (cx + 120, 96), (cx + 120, 130), (cx - 120, 290)], fill=O); d.polygon([(cx - 120, 300), (cx + 120, 150), (cx + 120, 160), (cx - 120, 316)], fill='#f6f3ec')
        d.polygon([(cx + 10, 80), (cx + 74, 80), (cx + 44, 120), (cx + 84, 120), (cx + 6, 190), (cx + 30, 140), (cx - 10, 140)], fill='#f6f3ec')
for y0 in (60, 610):                                                                                                                                      # sleeves
    d.rectangle([725, y0, 1000, y0 + 110], fill=O); d.polygon([(725, y0 + 110), (1000, y0 + 110), (860, y0 + 190)], fill=O)
    d.polygon([(725, y0 + 225), (1000, y0 + 165), (1000, y0 + 195), (725, y0 + 258)], fill=G); d.rectangle([725, y0 + 300, 1000, y0 + 322], fill=O); d.rectangle([725, y0 + 322, 1000, y0 + 400], fill='#16181b')
    ph_flag(d, 830, y0 + 40, 60)
cloth(j, '#6d6a55', g2, (0, 412, 800, 1024)).save(OUT / 'rider_cloth.jpg', quality=88)

# --- Tatay D: green field jacket becomes black leather, striped shirt a dark tee, jeans stay jeans
s5 = src('clothes/male_casualsuit05'); a = np.asarray(s5, np.float32); l = lum(s5)
y, x = np.mgrid[0:S, 0:S]; jeans = (y > 560) & (x < 632)
red = (a[..., 0] - a[..., 1]) > 14
stripes = np.asarray(Image.fromarray((red & ~jeans).astype('uint8') * 255).filter(ImageFilter.MaxFilter(13))) > 0
leather = np.stack([(l * 1.0) ** 1.35 * v for v in (150, 152, 160)], -1)
rng = np.random.default_rng(3); n = np.asarray(Image.fromarray((rng.random((128, 128)) * 255).astype('uint8')).resize((S, S), Image.BICUBIC), np.float32) / 255
leather = leather * (.7 + .6 * n[..., None]); out = np.where(jeans[..., None], a * .82, leather); out = np.where(stripes[..., None], np.array([30, 30, 33.]), out)
Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(OUT / 'tatay_cloth.jpg', quality=88)

# --- shirts on male_casualsuit06. Islands: front x 50-300, back x 430-690 (y 40-400), sleeves x 730-990
s6 = src('clothes/male_casualsuit06'); clean = np.asarray(s6).copy(); m = np.zeros((S, S), 'uint8'); m[100:220, 190:680] = 255; m[150:190, 730:760] = 255
clean[m > 0] = np.array([208, 208, 208]); s6c = Image.fromarray(clean); BOX = (0, 430, 800, 1024)


def uniform(shirt, trim, trousers, label, name):
    j = Image.new('RGB', (S, S), shirt); d = ImageDraw.Draw(j); fx, bx = 175, 560
    d.line([fx, 60, fx, 420], fill=trim, width=3)
    for yy in range(90, 420, 42): d.ellipse([fx - 4, yy - 4, fx + 4, yy + 4], fill='#f3ecd0')
    for sx in (-70, 70):
        d.rectangle([fx + sx - 34, 130, fx + sx + 34, 205], outline=trim, width=4); d.rectangle([fx + sx - 34, 130, fx + sx + 34, 148], outline=trim, width=4)
    d.polygon([(fx + 52, 100), (fx + 86, 100), (fx + 82, 124), (fx + 69, 136), (fx + 56, 124)], fill='#d9b23a'); d.rectangle([fx - 100, 112, fx - 42, 126], fill='#15171b')
    text(d, (bx, 150), label, 66 if len(label) < 5 else 46, '#15171b' if name == 'patrol' else '#fff'); text(d, (bx, 200), 'PATROL' if name == 'patrol' else 'ENFORCER', 46 if name == 'patrol' else 26, '#15171b' if name == 'patrol' else '#fff')
    d.rectangle([720, 300, 1000, 330], fill=trim)
    cloth(j, trousers, s6c, BOX).save(OUT / f'{name}_cloth.jpg', quality=88)


uniform('#f3c40f', '#a77f05', '#1b1c20', 'COASTAL', 'patrol'); uniform('#2f66b4', '#1c3f78', '#1a2440', 'LTO', 'lto')
for name, c, tr, sh in (('runner_a', '#e8eaec', '#23365f', '#23252b'), ('runner_b', '#d9541e', '#f0f0ee', '#1b1d24'), ('runner_c', '#1f4f94', '#e8eaec', '#30343c')):
    j = Image.new('RGB', (S, S), c); d = ImageDraw.Draw(j)
    for x0 in (45, 425): d.rectangle([x0, 60, x0 + 14, 430], fill=tr); d.rectangle([x0 + 247, 60, x0 + 262, 430], fill=tr)
    text(d, (560, 170), 'RUN DVO', 44, tr, 'arialbd.ttf'); cloth(j, sh, s6c, BOX).save(OUT / f'{name}_cloth.jpg', quality=88)
j = Image.new('RGB', (S, S)); d = ImageDraw.Draw(j)
for yy in range(S):
    k = min(1, yy / 400); c0, c1, c2 = hexc('#f08a1c'), hexc('#c2317c'), hexc('#1d6fb8'); c = c0 + (c1 - c0) * k * 2 if k < .5 else c1 + (c2 - c1) * (k * 2 - 1); d.line([0, yy, S, yy], fill=tuple(int(v) for v in c))
cloth(j, '#1f2a44', s6c, BOX).save(OUT / 'cyclist_cloth.jpg', quality=88)

# --- skin: Filipino brown, warm. One picture per tone
for name, f, tint in (('skin_young', 'skins/young_asian_male', (.95, .82, .72)), ('skin_mature', 'skins/middleage_asian_male', (.93, .79, .68))):
    p = [q for q in (U / f).glob('*.png')][0]; a = np.asarray(Image.open(p).convert('RGB').resize((S, S), Image.LANCZOS), np.float32) / 255
    Image.fromarray((np.clip(a ** 1.12 * np.array(tint), 0, 1) * 255).astype('uint8')).save(OUT / f'{name}.jpg', quality=88)
for h in ('short01', 'short04', 'short02', 'short03'):
    im = Image.open(next((U / 'hair' / h).glob('*diffuse*.png'))).convert('RGBA').resize((512, 512), Image.LANCZOS); a = np.asarray(im, np.float32).copy(); l = a[..., :3].mean(-1, keepdims=True); a[..., :3] = np.clip(l / max(l[a[..., 3] > 128].mean(), 1) * 30, 6, 90) * np.array([1, .95, .92]); Image.fromarray(a.astype('uint8')).save(OUT / f'{h}.png')
for s, n in (('shoes03', 'boots'), ('shoes05', 'trainers')): src(f'clothes/{s}').resize((512, 512)).save(OUT / f'{n}.jpg', quality=88)
print('painted', len(list(OUT.glob('*.*'))))
