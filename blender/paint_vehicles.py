"""Paints the atlases of the traffic: colour, roughness + metal, and light. usage: python paint_vehicles.py"""
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from vehicle_specs import *

OUT = Path(__file__).parent / 'textures'; OUT.mkdir(exist_ok=True); Q = 2
FONT = lambda n, f='arialbd.ttf': ImageFont.truetype(f'C:/Windows/Fonts/{f}', int(n * Q))
GLASS = '#141b22'


class Atlas:
    def __init__(s, c, paint, rough=78, metal=0):
        s.c = c; s.col = Image.new('RGB', (W * Q, H * Q), paint); s.orm = Image.new('RGB', (W * Q, H * Q), (255, rough, metal)); s.emi = Image.new('RGB', (W * Q, H * Q), 0)
        s.d, s.o, s.e = (ImageDraw.Draw(i) for i in (s.col, s.orm, s.emi)); s.paint = paint

    def P(s, v, pts): return [tuple(k * Q for k in px(s.c, v, a, b)) for a, b in pts]

    def poly(s, v, pts, fill, rough=None, metal=0, emi=None, line=None, lw=2):
        for view in (('right', 'left') if v == 'side' else (v,)):
            for sg in ((1, -1) if v in ('front2', 'rear2') else (1,)):
                p = s.P(view.rstrip('2'), [(a * sg, b) for a, b in pts])
                if fill: s.d.polygon(p, fill=fill)
                if rough is not None: s.o.polygon(p, fill=(255, rough, metal))
                if emi: s.e.polygon(p, fill=emi)
                if line: s.d.line(p + [p[0]], fill=line, width=lw * Q, joint='curve')

    def line(s, v, pts, fill, lw=1.5):
        for view in (('right', 'left') if v == 'side' else (v,)):
            for sg in ((1, -1) if v in ('front2', 'rear2') else (1,)): s.d.line(s.P(view.rstrip('2'), [(a * sg, b) for a, b in pts]), fill=fill, width=int(lw * Q), joint='curve')

    def text(s, v, a, b, t, size, fill, f='arialbd.ttf', bg=None):
        for view in (('right', 'left') if v == 'side' else (v,)):
            x, y = s.P(view, [(a, b)])[0]
            if bg: w = s.d.textlength(t, font=FONT(size, f)) / 2 + 6 * Q; s.d.rectangle([x - w, y - size * .62 * Q, x + w, y + size * .62 * Q], fill=bg)
            s.d.text((x, y), t, font=FONT(size, f), fill=fill, anchor='mm')

    def plate(s, v, z, t, x=0):
        s.poly(v, [(x - .20, z - .065), (x + .20, z - .065), (x + .20, z + .065), (x - .20, z + .065)], '#f2f3ee', 120, line='#1d5b36', lw=1); s.text(v, x, z, t, 13, '#14603a')

    def lamp(s, v, pts, kind):
        c, e = {'head': ('#dfe6ea', '#6a6250'), 'tail': ('#a80f0c', '#8c0a06'), 'amber': ('#d9760f', '#4a2404')}[kind]; s.poly(v, pts, c, 25, 0, e, '#20242a', 1)

    def wheel(s, rim='#b9c0c7', spokes=5, steel=False):
        cx, cy, r = (k * Q for k in WHEEL); el = lambda d, k, f: d.ellipse([cx - k * r, cy - k * r, cx + k * r, cy + k * r], fill=f)
        s.d.rectangle([800 * Q, 896 * Q, W * Q, H * Q], fill='#121315'); s.o.rectangle([800 * Q, 896 * Q, W * Q, H * Q], fill=(255, 215, 0))
        el(s.d, 1, '#17181a'); el(s.d, .93, '#1e1f22'); el(s.d, .70, '#0c0d0f'); el(s.d, .69, rim); el(s.d, .62, '#101114')
        if steel: el(s.d, .60, rim); el(s.d, .34, '#5b6067'); [s.d.ellipse([cx + math.cos(a) * .47 * r - 9, cy + math.sin(a) * .47 * r - 9, cx + math.cos(a) * .47 * r + 9, cy + math.sin(a) * .47 * r + 9], fill='#1a1b1e') for a in np.arange(8) * math.pi / 4]
        else:
            for i in range(spokes):
                a = i * 2 * math.pi / spokes - math.pi / 2
                for o in (-.16, .16): s.d.line([cx + math.cos(a + o * .3) * .1 * r, cy + math.sin(a + o * .3) * .1 * r, cx + math.cos(a + o) * .65 * r, cy + math.sin(a + o) * .65 * r], fill=rim, width=int(.10 * r))
        el(s.d, .16, '#8d949b'); s.o.ellipse([cx - .69 * r, cy - .69 * r, cx + .69 * r, cy + .69 * r], fill=(255, 80, 150))
        s.d.rectangle([(STEEL[0] - 12) * Q, (STEEL[1] - 6) * Q, W * Q, (STEEL[1] + 14) * Q], fill='#c9ced3'); s.o.rectangle([(STEEL[0] - 12) * Q, (STEEL[1] - 6) * Q, W * Q, (STEEL[1] + 14) * Q], fill=(255, 50, 235))

    def sign(s, t='TAXI', bg='#ffd21c'):
        b = [k * Q for k in SIGN]; s.d.rectangle(b, fill=bg); s.e.rectangle(b, fill='#6b5205'); s.d.text(((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), t, font=FONT(44, 'ariblk.ttf'), fill='#111', anchor='mm'); s.o.rectangle(b, fill=(255, 90, 0))

    def save(s, name, dirt=.30):
        a = np.asarray(s.col.resize((W, H), Image.LANCZOS), np.float32)
        yy = np.arange(H)[:, None]; k = np.zeros((H, 1), np.float32)
        for r in ('right', 'left'): t = (yy - ROW[r]) / ROW_H; k = np.maximum(k, np.where((t >= 0) & (t < 1), np.clip((t - .60) / .32, 0, 1) ** 1.6, 0))   # road dust and shade towards the sill
        t = (yy - ROW['ends']) / 270; kk = np.where((t >= 0) & (t < 1), np.clip((t - .66) / .3, 0, 1) ** 1.6, 0) * (np.arange(W)[None] < 800); k = np.maximum(k * np.ones((1, W)), kk)
        rng = np.random.default_rng(1); n = np.asarray(Image.fromarray((rng.random((73, 64)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC), np.float32) / 255
        k = (k * (.6 + .8 * n) * dirt)[..., None]; a = a * (1 - k) + np.array([62, 54, 46.]) * k
        Image.fromarray(a.clip(0, 255).astype('uint8')).save(OUT / f'{name}.jpg', quality=90)
        s.orm.resize((W // 2, H // 2), Image.LANCZOS).save(OUT / f'{name}_orm.jpg', quality=85); s.emi.resize((W // 4, H // 4), Image.LANCZOS).save(OUT / f'{name}_emi.jpg', quality=85)


def glass(A, v, pts, sky=True):
    A.poly(v, pts, GLASS, 14, 0, line='#07080a', lw=3)


def sedan(name, paint, kind=None):
    A = Atlas(CARS['sedan'], paint); dark = kind == 'black'; seam = '#4a4d52' if dark else '#00000000'; seam = '#3c4046' if dark else '#6b6a66' if kind != 'yellow' else '#8a5f08'
    glass(A, 'side', [(.86, 1.005), (.30, 1.335), (-.24, 1.385), (-.24, 1.005)]); glass(A, 'side', [(-.32, 1.01), (-.32, 1.385), (-.86, 1.35), (-1.30, 1.10), (-1.24, 1.03)])
    A.line('side', [(-1.02, 1.03), (-1.02, 1.27)], '#07080a', 3)
    A.line('side', [(.94, .98), (1.0, .60), (.90, .28), (-.28, .27), (-.28, 1.0)], seam); A.line('side', [(-.28, .27), (-.92, .28), (-1.02, .55), (-1.32, .78), (-1.34, 1.02)], seam)
    A.line('side', [(1.9, .56), (1.0, .66), (-1.5, .74), (-2.1, .74)], seam, 1); A.line('side', [(1.75, .70), (1.82, .30)], seam, 1); A.line('side', [(-1.75, .92), (-1.72, .60), (-1.80, .32)], seam, 1)
    for y in (-.12, -1.12): A.poly('side', [(y - .10, .855), (y + .08, .85), (y + .08, .815), (y - .10, .82)], '#cfd3d6' if not dark else '#2b2d31', 50, line=seam, lw=1)
    A.poly('side', [(2.2, .30), (1.0, .23), (-2.2, .26), (-2.2, .10), (2.2, .10)], '#17181a', 200)
    A.lamp('side', [(2.18, .70), (1.98, .80), (1.66, .86), (1.72, .79), (2.0, .68), (2.18, .60)], 'head'); A.lamp('side', [(-2.2, .98), (-1.86, .96), (-1.70, .90), (-1.95, .80), (-2.2, .74)], 'tail')
    glass(A, 'top', [(1.00, 0), (.97, .55), (.86, .66), (.40, .505), (.36, 0)]); glass(A, 'top', [(-.99, 0), (-1.0, .46), (-1.48, .56), (-1.55, .50), (-1.57, 0)])
    A.line('top', [(1.06, 0), (1.06, .60), (1.5, .60), (2.0, .50), (2.12, 0)], seam); A.line('top', [(-1.68, 0), (-1.68, .55), (-2.1, .55)], seam); A.line('top', [(1.1, .30), (1.95, .22)], seam, 1)
    A.poly('front2', [(0, .66), (.34, .67), (.36, .60), (0, .585)], '#16181b', 120); A.line('front2', [(0, .67), (.38, .685), (.44, .64)], '#d5dade', 4); A.line('front2', [(0, .60), (.36, .61)], '#c4c9ce', 2)
    A.lamp('front2', [(.36, .68), (.66, .78), (.80, .80), (.80, .68), (.62, .60), (.40, .60)], 'head'); A.poly('front2', [(.46, .69), (.60, .72), (.60, .64), (.46, .63)], '#aab4bb', 20)
    A.poly('front2', [(0, .50), (.46, .50), (.58, .32), (.50, .24), (0, .24)], '#0e0f11', 160)
    for z in (.30, .37, .44): A.line('front2', [(0, z), (.50, z)], '#3a3e44', 1.5)
    A.poly('front2', [(.60, .48), (.76, .52), (.76, .36), (.64, .34)], '#121315', 150); A.lamp('front2', [(.66, .45), (.73, .46), (.73, .40), (.66, .39)], 'head')
    A.poly('front', [(-.055, .665), (.055, .665), (.055, .60), (-.055, .60)], '#dfe3e6', 40, 220); A.plate('front', .425, 'LAE 7241')
    A.lamp('rear2', [(.44, .97), (.60, 1.0), (.82, .98), (.82, .76), (.62, .74), (.50, .83)], 'tail'); A.poly('rear2', [(.56, .90), (.70, .90), (.70, .85), (.56, .85)], '#e9e4e0', 30); A.line('rear', [(-.42, .90), (.42, .90)], '#cfd4d8', 5); A.line('rear', [(-.6, .70), (.6, .70)], seam, 1.5)
    A.plate('rear', .80, 'LAE 7241'); A.poly('rear', [(-.55, .36), (.55, .36), (.50, .22), (-.50, .22)], '#17181a', 200); A.lamp('rear2', [(.62, .46), (.76, .47), (.76, .43), (.62, .42)], 'tail'); A.text('rear', -.34, .955, 'VIOS', 11, '#777c82')
    A.wheel(steel=kind == 'yellow')
    if kind:
        ink = '#f0b81a' if dark else '#16171a'
        if kind == 'white':
            s0, z0, n = -1.70, .70, 30; w = 2.9 / n
            for i in range(n):
                for r in (0, 1): A.poly('side', [(s0 + i * w, z0 + r * .055), (s0 + i * w + w, z0 + r * .055), (s0 + i * w + w, z0 + r * .055 + .055), (s0 + i * w, z0 + r * .055 + .055)], '#17181a' if (i + r) % 2 else '#f6bd13', 90)
            A.text('side', .36, .60, 'DAVAO TAXI', 21, ink); A.text('side', -.66, .60, 'TXT 7241', 15, ink)
        elif kind == 'yellow': A.text('side', .33, .72, 'DAVAO CITY', 24, ink, 'ariblk.ttf'); A.text('side', .33, .57, 'TAXI', 30, ink, 'ariblk.ttf'); A.text('side', -.66, .66, '0917 555', 14, ink)
        else:
            for z in (.70, .735): A.line('side', [(1.5, z - .02), (-2.0, z + .05)], '#d8a21a', 2)
            A.text('side', .33, .56, 'MABUHAY', 24, ink, 'ariblk.ttf'); A.text('side', -.66, .60, 'TAXI', 26, ink, 'ariblk.ttf')
        A.text('rear', 0, 1.0, 'TAXI', 20, ink); A.sign()
    A.save(name)


def suv(name, paint='#e6e8ea'):
    A = Atlas(CARS['suv'], paint); seam = '#767a7f'
    glass(A, 'side', [(.98, 1.09), (.52, 1.47), (.05, 1.56), (.05, 1.09)]); glass(A, 'side', [(-.03, 1.09), (-.03, 1.565), (-.92, 1.575), (-.92, 1.10)]); glass(A, 'side', [(-1.0, 1.10), (-1.0, 1.575), (-1.62, 1.55), (-1.80, 1.16)])
    A.line('side', [(1.06, 1.06), (1.0, .32), (0, .31), (0, 1.08)], seam); A.line('side', [(0, .31), (-.86, .32), (-.98, .60), (-.96, 1.1)], seam)
    for y in (.12, -.80): A.poly('side', [(y - .09, .955), (y + .09, .955), (y + .09, .92), (y - .09, .92)], '#c3c8cc', 60, line=seam, lw=1)
    A.poly('side', [(2.1, .42), (-2.1, .42), (-2.1, .1), (2.1, .1)], '#3a3d41', 190); A.poly('side', [(1.0, .60), (-.95, .60), (-.95, .53), (1.0, .53)], '#4a4e53', 170)
    A.lamp('side', [(2.1, .94), (1.72, .97), (1.74, .84), (2.1, .76)], 'head'); A.lamp('side', [(-2.1, 1.5), (-1.90, 1.46), (-1.96, 1.02), (-2.1, .98)], 'tail')
    glass(A, 'top', [(1.10, 0), (1.08, .60), (.98, .67), (.58, .56), (.55, 0)]); glass(A, 'top', [(-1.80, 0), (-1.80, .54), (-1.99, .58), (-1.99, 0)]); A.line('top', [(1.16, 0), (1.16, .62), (1.95, .52), (2.03, 0)], seam)
    A.poly('front2', [(0, .90), (.40, .90), (.38, .74), (0, .72)], '#1a1c1f', 120); [A.line('front2', [(0, z), (.39, z)], '#d2d7db', 3) for z in (.77, .82, .87)]
    A.lamp('front2', [(.42, .92), (.78, .96), (.79, .80), (.44, .74)], 'head'); A.poly('front2', [(0, .56), (.72, .58), (.66, .40), (0, .38)], '#26282b', 180); A.plate('front', .62, 'NCR 4180')
    glass(A, 'rear', [(-.62, 1.52), (.62, 1.52), (.68, 1.14), (-.68, 1.14)]); A.lamp('rear2', [(.70, 1.46), (.80, 1.40), (.82, 1.0), (.68, 1.0)], 'tail'); A.plate('rear', .90, 'NCR 4180'); A.poly('rear2', [(0, .56), (.8, .56), (.8, .30), (0, .30)], '#3a3d41', 190); A.line('rear', [(-.7, 1.04), (.7, 1.04)], seam)
    A.wheel(); A.save(name)


def van(name):
    A = Atlas(CARS['van'], '#e9eae6'); seam = '#83868a'
    glass(A, 'side', [(2.04, 1.14), (1.62, 1.70), (1.02, 1.72), (1.02, 1.14)]); A.line('side', [(2.12, 1.1), (2.08, .60), (1.86, .60)], seam); A.line('side', [(.94, 1.78), (.94, .46)], seam); A.poly('side', [(1.10, 1.0), (1.26, 1.0), (1.26, .96), (1.10, .96)], '#222', 90)
    A.poly('side', [(2.3, .46), (.8, .46), (.8, .1), (2.3, .1)], '#2a2c2f', 200); A.poly('side', [(.74, .75), (-2.33, .75), (-2.33, .1), (.74, .1)], '#1a1b1d', 210)
    # aluminium box: corrugated ribs
    A.poly('side', [(.70, 2.1), (-2.33, 2.1), (-2.33, .76), (.70, .76)], '#c3c7c9', 90, 90)
    for i in range(38): y = .68 - i * .079; A.line('side', [(y, 2.05), (y, .80)], '#a4a9ac' if i % 2 else '#d6dadb', 3)
    A.line('side', [(.70, 2.04), (-2.33, 2.04)], '#8b9093', 5); A.line('side', [(.70, .79), (-2.33, .79)], '#8b9093', 6); A.text('side', -.8, 1.5, 'DURIAN EXPRESS', 40, '#24613a', 'ariblk.ttf', '#d8dbd9'); A.text('side', -.8, 1.28, 'DAVAO CITY', 22, '#c2551a', 'arialbd.ttf', '#d8dbd9')
    A.poly('top', [(.70, 0), (.70, .9), (-2.33, .9), (-2.33, 0)], '#c8cccd', 110, 60); glass(A, 'top', [(2.18, 0), (2.17, .66), (1.80, .62), (1.78, 0)])
    glass(A, 'front', [(-.70, 1.18), (.70, 1.18), (.62, 1.72), (-.62, 1.72)]); A.poly('front2', [(0, .92), (.46, .92), (.46, .74), (0, .74)], '#26292c', 150); A.lamp('front2', [(.49, .93), (.76, .93), (.76, .73), (.49, .73)], 'head'); A.text('front', 0, 1.02, 'L300', 15, '#8a1c18'); A.poly('front2', [(0, .60), (.82, .60), (.82, .34), (0, .34)], '#33363a', 190); A.plate('front', .52, 'LGD 318')
    A.poly('rear', [(-.92, 2.1), (.92, 2.1), (.92, .76), (-.92, .76)], '#c3c7c9', 90, 90); [A.line('rear', [(x, 2.02), (x, .82)], '#a4a9ac', 2) for x in np.arange(-.8, .81, .1)]; A.line('rear', [(0, 2.05), (0, .78)], '#4a4e51', 4); A.line('rear2', [(.12, 1.95), (.12, .85)], '#7d8285', 5); A.line('rear2', [(.86, 2.06), (.86, .78), (0, .78)], '#83888b', 5)
    A.poly('rear', [(-.92, .75), (.92, .75), (.92, .1), (-.92, .1)], '#1a1b1d', 210); A.lamp('rear2', [(.56, .68), (.82, .68), (.82, .56), (.56, .56)], 'tail'); A.lamp('rear2', [(.46, .68), (.55, .68), (.55, .56), (.46, .56)], 'amber'); A.plate('rear', .62, 'LGD 318')
    A.wheel(steel=True, rim='#a5abb0'); A.save(name)


def jeepney(name, red, blue, yellow, route, saint):
    A = Atlas(CARS['jeepney'], red, 90); ink = '#17181a'
    # long body, y from 1.05 back to -2.75: red top band, yellow route band, blue flank with sun rays
    A.poly('side', [(1.1, 1.0), (-2.8, 1.0), (-2.8, .3), (1.1, .3)], blue); A.poly('side', [(1.1, .98), (-.3, .62), (1.1, .42)], yellow); A.poly('side', [(1.1, .86), (.1, .62), (1.1, .50)], red); A.poly('side', [(-2.8, .95), (-1.9, .55), (-2.8, .40)], yellow)
    A.line('side', [(1.1, .55), (-2.8, .55)], '#d8dcdf', 3); A.poly('side', [(.62, 1.22), (-2.8, 1.22), (-2.8, 1.03), (.62, 1.03)], yellow, line=ink, lw=2); A.text('side', -1.05, 1.125, route, 29, ink, 'ariblk.ttf')
    A.poly('side', [(-.05, 1.72), (-2.55, 1.72), (-2.55, 1.27), (-.05, 1.27)], '#101418', 60)                      # open passenger windows with a glimpse of benches
    A.poly('side', [(-.05, 1.36), (-2.55, 1.36), (-2.55, 1.27), (-.05, 1.27)], '#4b2018', 180)
    for i in range(6): y = -.05 - i * .5; A.poly('side', [(y + .03, 1.75), (y - .03, 1.75), (y - .03, 1.25), (y + .03, 1.25)], '#d3d7da', 60, 200)
    for y, c in ((-.45, '#7a4a35'), (-.95, '#5a6f8f'), (-1.42, '#8a5a40'), (-2.1, '#6d6f58')): A.poly('side', [(y + .11, 1.30), (y + .10, 1.44), (y, 1.47), (y - .10, 1.44), (y - .11, 1.30)], c, 200); A.poly('side', [(y + .05, 1.47), (y + .06, 1.58), (y - .06, 1.58), (y - .05, 1.47)], '#2b1c15', 200)
    A.poly('side', [(.98, 1.70), (.12, 1.72), (.12, 1.16), (.30, .50), (.86, .50), (.98, 1.10)], '#111316', 120, line='#d3d7da', lw=4); A.poly('side', [(.70, 1.12), (.28, 1.20), (.28, .62), (.66, .62)], '#5a241b', 190)      # driver's open door
    A.poly('side', [(1.1, 1.98), (-2.8, 1.98), (-2.8, 1.76), (1.1, 1.76)], red); A.text('side', -1.05, 1.86, saint, 24, yellow, 'ariblk.ttf'); A.line('side', [(1.1, 1.77), (-2.8, 1.77)], '#e2e6e8', 4)
    # stainless bonnet
    A.poly('side', [(2.8, 1.35), (1.1, 1.35), (1.1, .3), (2.8, .3)], '#bcc2c7', 60, 215); [A.poly('side', [(1.35 + i * .15, 1.02), (1.42 + i * .15, 1.02), (1.40 + i * .15, .84), (1.33 + i * .15, .84)], '#3b4046', 120) for i in range(5)]; A.line('side', [(2.7, 1.10), (1.1, 1.16)], '#8c9399', 3)
    A.poly('top', [(2.8, 0), (2.8, .95), (1.08, .95), (1.08, 0)], '#c4cacf', 60, 215); A.line('top', [(2.7, .02), (1.1, .02)], '#7e858b', 3); A.poly('top', [(1.08, 0), (1.08, .95), (-2.8, .95), (-2.8, 0)], '#b9b5ab', 170)
    [A.line('top', [(y, 0), (y, .95)], '#a29d92', 2) for y in np.arange(-2.6, 1.0, .3)]
    glass(A, 'front', [(-.80, 1.26), (.80, 1.26), (.80, 1.72), (-.80, 1.72)]); A.line('front', [(0, 1.26), (0, 1.72)], '#c9ced2', 5); A.poly('front', [(-.95, 2.0), (.95, 2.0), (.95, 1.76), (-.95, 1.76)], red); A.text('front', 0, 1.87, saint, 22, yellow, 'ariblk.ttf'); A.poly('front', [(-.95, 1.24), (.95, 1.24), (.95, .3), (-.95, .3)], '#aeb5ba', 60, 215)
    A.poly('front', [(-.38, 1.10), (.38, 1.10), (.34, .55), (-.34, .55)], '#1a1c1f', 110); [A.line('front', [(x, 1.08), (x * .9, .57)], '#dfe3e6', 3.5) for x in np.arange(-.34, .35, .075)]; A.plate('front', .47, 'LVA 562')
    A.poly('rear', [(-.95, 2.0), (.95, 2.0), (.95, .3), (-.95, .3)], red); A.poly('rear', [(-.95, .95), (.95, .95), (.95, .45), (-.95, .45)], blue); A.poly('rear', [(-.33, 1.74), (.33, 1.74), (.33, .52), (-.33, .52)], '#0d0f11', 170, line='#d3d7da', lw=4); A.poly('rear2', [(.18, 1.15), (.33, 1.15), (.33, .85), (.18, .85)], '#5a241b', 190)
    A.poly('rear2', [(.40, 1.70), (.84, 1.70), (.84, 1.28), (.40, 1.28)], '#12171c', 30, line='#d3d7da', lw=3); A.poly('rear2', [(.38, 1.20), (.92, 1.20), (.92, 1.02), (.38, 1.02)], yellow); A.text('rear', .65, 1.11, 'BAGO', 15, ink); A.text('rear', -.65, 1.11, 'TALOMO', 13, ink); A.lamp('rear2', [(.70, .86), (.88, .86), (.88, .70), (.70, .70)], 'tail'); A.lamp('rear2', [(.56, .86), (.68, .86), (.68, .70), (.56, .70)], 'amber'); A.text('rear', 0, 1.86, 'GOD BLESS OUR TRIP', 16, yellow, 'ariblk.ttf'); A.plate('rear', .40, 'LVA 562')
    A.wheel(rim='#c5cbd0', steel=True); A.save(name, .4)


sedan('taxi_white', '#eeefec', 'white'); sedan('taxi_yellow', '#f3b510', 'yellow'); sedan('taxi_black', '#111216', 'black'); sedan('sedan', '#eceded'); suv('suv'); van('van')
jeepney('jeepney_a', '#b3211c', '#1f4f9c', '#f0bb1c', 'TALOMO - BAGO APLAYA', 'SAN PEDRO'); jeepney('jeepney_b', '#1d5f45', '#c9ced2', '#f2c21d', 'ULAS - TIMES BEACH', 'STO. NIÑO')

# more colours for private cars: only the colour picture changes, the game swaps it on the same model
CARS_OUT = Path(__file__).parent.parent / 'site/assets/cars'; CARS_OUT.mkdir(exist_ok=True)
for f, n, cs in ((sedan, 'sedan', dict(silver='#a9afb4', red='#7d1614', blue='#27405e')), (suv, 'suv', dict(silver='#aeb3b6', green='#2d4a3e', grey='#474d54'))):
    for c, h in cs.items(): f(f'{n}_{c}', h); (OUT / f'{n}_{c}.jpg').replace(CARS_OUT / f'{n}_{c}.jpg'); [(OUT / f'{n}_{c}_{k}.jpg').unlink() for k in ('orm', 'emi')]
