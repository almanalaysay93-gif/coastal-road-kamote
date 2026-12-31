"""Kit for the coast: eight barangay houses, street lamp, tetrapod, tree, banca. usage: blender -b -P build_props.py"""
import sys, random; sys.path.insert(0, __file__.rsplit('\\', 1)[0].rsplit('/', 1)[0])
from parts import *

R = random.Random(5)


def quad(m, p, uv):
    o = obj('q', p, [tuple(range(len(p)))], m, 0); u = o.data.uv_layers.new(name='UVMap')
    me = o.data; look = {tuple(round(c, 4) for c in a): b for a, b in zip(p, uv)}
    for l, d in zip(me.loops, u.data): d.uv = look[tuple(round(c, 4) for c in me.vertices[l.vertex_index].co)]
    return o


def face(o, n):
    """turns a single face towards n"""
    if o.data.polygons[0].normal.dot(Vector(n)) < 0: o.data.flip_normals()
    return o


def wall_box(m, x0, x1, y0, y1, z0, z1, tile):
    """four walls; tile 0..3 picks the picture, every storey of 3 m shows one full tile"""
    P = []; tu, tv = tile % 2 * .5, .5 - tile // 2 * .5
    for (a, b, n) in (((x1, y0), (x1, y1), (1, 0, 0)), ((x0, y1), (x0, y0), (-1, 0, 0)), ((x0, y0), (x1, y0), (0, -1, 0)), ((x1, y1), (x0, y1), (0, 1, 0))):
        L = math.dist(a, b); k = max(1, round(L / 6))
        for i in range(k):
            p, q = (tuple(a[c] + (b[c] - a[c]) * (i + j) / k for c in (0, 1)) for j in (0, 1)); z = z0
            while z < z1 - .05: t = min(z1, z + 3.0); f = (t - z) / 3.0; P.append(face(quad(m, [(*p, z), (*q, z), (*q, t), (*p, t)], [(tu + .002, tv + .002), (tu + .498, tv + .002), (tu + .498, tv + .498 * f), (tu + .002, tv + .498 * f)]), n)); z = t
    return P


def sheet(m, a, b, c, d, band, under=True):
    """roof plane: a-b eave, d-c ridge; band 0 rusty 1 half 2 red 3 zinc"""
    v = 1 - band * .25; w = math.dist(a, b) / 6; u0 = R.random(); o = quad(m, [a, b, c, d], [(u0, v - .245), (u0 + w, v - .245), (u0 + w, v - .005), (u0, v - .005)]); face(o, (0, 0, 1)); return modify(o, 'SOLIDIFY', 0, thickness=.05, offset=-1)


def house(i):
    w, r = mat('Walls', img='walls.jpg', rough=.92), mat('Roof', img='roof.jpg', rough=.62, metal=.15); conc = mat('Walls'); P = []
    G = lambda x0, x1, y0, y1, z, h, band, e=.5: [sheet(r, (x0 - e, y0 - e, z - .12), (x0 - e, y1 + e, z - .12), ((x0 + x1) / 2, y1 + e, z + h), ((x0 + x1) / 2, y0 - e, z + h), band), sheet(r, (x1 + e, y1 + e, z - .12), (x1 + e, y0 - e, z - .12), ((x0 + x1) / 2, y0 - e, z + h), ((x0 + x1) / 2, y1 + e, z + h), band)] + [face(quad(w, [(x0, y, z - .1), (x1, y, z - .1), ((x0 + x1) / 2, y, z + h - .08)], [(.51, .90), (.99, .90), (.75, .985)]), (0, s, 0)) for y, s in ((y0, -1), (y1, 1))]
    H = lambda x0, x1, y0, y1, za, zb, band, e=.45: [sheet(r, (x0 - e, y0 - e, za), (x0 - e, y1 + e, za), (x1 + e, y1 + e, zb), (x1 + e, y0 - e, zb), band)] + [face(quad(w, [(x0, y, za - .15), (x1, y, za - .15), (x1, y, zb)], [(.51, .90), (.99, .90), (.99, .985)]), (0, s, 0)) for y, s in ((y0, -1), (y1, 1))] + [face(quad(w, [(x1, y0, za - .15), (x1, y1, za - .15), (x1, y1, zb), (x1, y0, zb)], [(.51, .90), (.99, .90), (.99, .985), (.51, .985)]), (1, 0, 0))]
    F = lambda x0, x1, y0, y1, z: [flat(box(conc, ((x0 + x1) / 2, (y0 + y1) / 2, z + .08), (x1 - x0 + .5, y1 - y0 + .5, .18))), *[flat(box(conc, c, s)) for c, s in (((x0, (y0 + y1) / 2, z + .5), (.14, y1 - y0, .75)), ((x1, (y0 + y1) / 2, z + .5), (.14, y1 - y0, .75)), (((x0 + x1) / 2, y0, z + .5), (x1 - x0, .14, .75)), (((x0 + x1) / 2, y1, z + .5), (x1 - x0, .14, .75)))]]
    def flat(o): u = o.data.uv_layers.new(name='UVMap'); [setattr(d, 'uv', (.53 + (k % 4 in (1, 2)) * .03, .53 + (k % 4 in (2, 3)) * .02)) for k, d in enumerate(u.data)]; return o
    def tank(x, y, z): t = lathe(r, [(0, 0), (.55, 0), (.55, 1.25), (.25, 1.5), (0, 1.52)], (x, y, z + .5), 'Z', 12); u = t.data.uv_layers.new(name='UVMap'); [setattr(d, 'uv', (.1 + (k % 4) * .004, .12)) for k, d in enumerate(u.data)]; return [t] + [flat(box(conc, (x + a, y + b, z + .25), (.08, .08, .6))) for a in (-.4, .4) for b in (-.4, .4)]
    if i == 0: P = wall_box(w, -3.5, 3.5, -4, 4, -1, 3.0, 0) + G(-3.5, 3.5, -4, 4, 3.0, 1.35, 0) + H(3.5, 5.6, -3.5, 1.5, 2.9, 2.3, 1, .2)[:1]
    if i == 1: P = wall_box(w, -3.6, 3.6, -5, 5, -1, 5.6, 1) + F(-3.6, 3.6, -5, 5, 5.6) + tank(-1.8, 2.5, 5.7) + [flat(box(conc, (3.9, 0, 2.9), (1.3, 9.6, .16)))] + [flat(box(conc, (4.5, y, 3.35), (.05, .05, .9))) for y in range(-4, 5)] + [flat(box(conc, (4.5, 0, 3.8), (.07, 9.4, .07)))]
    if i == 2: P = wall_box(w, -3.2, 3.2, -3.4, 3.4, -1, 2.8, 3) + H(-3.2, 3.2, -3.4, 3.4, 2.75, 3.7, 0) + wall_box(w, -3.0, 1.0, 3.4, 6.4, -1, 2.3, 3) + H(-3.0, 1.0, 3.4, 6.4, 2.25, 2.8, 1, .3)
    if i == 3: P = wall_box(w, -3.8, 3.8, -4.4, 4.4, -1, 5.4, 2) + G(-3.8, 3.8, -4.4, 4.4, 5.4, 1.2, 2, .7) + H(3.8, 5.6, -4.4, 4.4, 3.1, 2.6, 1, .1)[:1]
    if i == 4: P = wall_box(w, -4, 4, -3.2, 3.2, -1, 3.1, 2) + H(-4, 4, -3.2, 3.2, 3.0, 4.1, 3) + [flat(box(conc, (0, 3.6, .6), (8, .2, 1.6)))]
    if i == 5: P = wall_box(w, -3.4, 3.4, -6, 6, -1, 3.0, 1) + G(-3.4, 3.4, -6, 6, 3.0, 1.2, 1) + wall_box(w, -3.2, 2.0, 1.0, 5.8, 3.0, 5.4, 3) + H(-3.2, 2.0, 1.0, 5.8, 5.4, 6.2, 0)
    if i == 6: P = wall_box(w, -3.4, 3.4, -3.8, 3.8, -1, 8.2, 1) + F(-3.4, 3.4, -3.8, 3.8, 8.2) + H(-3.4, 1, -3.8, 3.8, 9.9, 10.6, 3, .2)[:1] + [flat(box(conc, (x, y, 9.1), (.12, .12, 1.9))) for x in (-3.2, 1) for y in (-3.6, 3.6)] + tank(2.2, 2.2, 8.4)
    if i == 7: P = wall_box(w, -3, 3, -3, 3, -1, 2.7, 0) + G(-3, 3, -3, 3, 2.7, 1.1, 3) + wall_box(w, -5.4, -3, -2.5, 2, -1, 2.2, 3) + H(-5.4, -3, -2.5, 2, 2.1, 2.7, 0, .25)
    return join(f'House{i}', P)


clear(); hs = [house(i) for i in range(8)]
export('houses.glb')
for i, h in enumerate(hs): h.location = ((i % 4) * 13, -(i // 4) * 15, 0)
shot('houses', 50, (20, -7, 2), ((1.2, -1, .9),), (1600, 900))

clear(); P = []; zinc, led = mat('Galvanised', 'a9afb4', .45, .7), mat('Led', 'eef3f5', .3); conc = mat('Concrete', 'b9b7b0', .9); trunk = mat('Trunk', '5a4a38', .95); leaf = mat('Leaves', img='leaves.png', rough=.75, alpha=True, two=True)
join('Lamp', [tube(zinc, [(0, 0, 0), (0, 0, 7.6)], [.105, .06], 8, res=1), tube(zinc, [(0, 0, 7.5), (-.18, 0, 8.05), (-.9, 0, 8.5), (-2.3, 0, 8.75)], [.055, .05, .045, .04], 7), box(zinc, (-2.65, 0, 8.79), (.78, .28, .10), rot=(0, .13, 0), bevel=.03), box(led, (-2.68, 0, 8.735), (.60, .20, .02), rot=(0, .13, 0)), box(conc, (0, 0, .2), (.42, .42, .5), bevel=.03)])
T = [Vector((0, 0, 1)), Vector((.943, 0, -.333)), Vector((-.471, .816, -.333)), Vector((-.471, -.816, -.333))]
o = join('Tetrapod', [tube(conc, [(0, 0, 0), t * 1.15], [.50, .30], 9, res=1) for t in T])
random.seed(4); L = []; blobs = [(0, 0, 5.6, 2.5), (1.6, .5, 4.7, 1.7), (-1.5, .9, 4.9, 1.8), (.3, -1.7, 4.6, 1.7), (.2, .4, 7.2, 1.5)]; V, Fc, N, UV = [], [], [], []
for bx, by, bz, br in blobs:
    for k in range(int(9 * br)):
        n = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(.35, 1))).normalized(); c = Vector((bx, by, bz)) + n * br * (.55 + .4 * random.random()); a = n.cross(Vector((random.random(), random.random(), .3))).normalized(); b = n.cross(a); tilt = (a * random.uniform(-.5, .5)); a = (a + n * random.uniform(-.7, .7)).normalized(); s = br * random.uniform(.52, .74); i = len(V)
        for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(c + a * u * s + b * v * s); UV.append(((u + 1) / 2, (v + 1) / 2)); N.append((n + Vector((0, 0, .35))).normalized())
        Fc.append((i, i + 1, i + 2, i + 3))
me = bpy.data.meshes.new('crown'); me.from_pydata([tuple(v) for v in V], [], Fc); u = me.uv_layers.new(name='UVMap'); [setattr(u.data[l.index], 'uv', UV[l.vertex_index]) for l in me.loops]; me.normals_split_custom_set_from_vertices(N); me.materials.append(leaf); crown = bpy.data.objects.new('Crown', me); bpy.context.scene.collection.objects.link(crown)
join('Trunk', [tube(trunk, [(0, 0, -.5), (.1, .05, 1.8), (.0, .1, 3.6), (.1, .1, 5.2)], [.26, .19, .15, .07], 7)] + [tube(trunk, [(.05, .08, 2.6), (x * .6, y * .6, 3.6), (x, y, z)], [.11, .08, .04], 5) for x, y, z, _ in blobs[1:4]])
# banca: slim blue hull with a raised prow, bamboo outriggers, small white awning
blue, whit, bam, deck = mat('BancaBlue', '1f6fb5', .55), mat('BancaWhite', 'e9ebe6', .6), mat('Bamboo', 'b99a5c', .7), mat('Deck', '3f6f8c', .8)
def hull(m, zs, k0): return loft(m, [[(-w * .5 * a, y, zb + (zt - zb) * h) for a, h in ((1, zs[1]), (k0, zs[0]))] + [(w * .5 * a, y, zb + (zt - zb) * h) for a, h in ((k0, zs[0]), (1, zs[1]))] for y, w, zb, zt in ((-4.0, .05, .42, 1.02), (-3.4, .42, .10, .78), (-2.0, .86, -.12, .62), (0, 1.02, -.18, .58), (2.0, .84, -.10, .66), (3.5, .36, .20, .98), (4.4, .05, .82, 1.55))])
Q = [hull(blue, (0, .72), .45), hull(whit, (.70, 1.0), 1.0), box(deck, (0, -.2, .56), (.7, 5, .04))]
for s in (1, -1): Q += [tube(bam, [(s * 2.5, -3.2, .02), (s * 2.55, 0, -.06), (s * 2.5, 3.2, .10)], .06, 6)] + [tube(bam, [(0, y, .68), (s * 1.4, y, .62), (s * 2.5, y, .06)], .04, 5) for y in (-1.9, 1.7)] + [tube(whit, [(s * .42, y, .5), (s * .46, y, 1.75)], .025, 5, res=1) for y in (-1.5, .8)]
Q += [box(whit, (0, -.35, 1.78), (1.25, 2.8, .05), bevel=.02), box(blue, (0, -.35, 1.73), (1.27, 2.84, .04))]
b = join('Banca', Q); export('props.glb')
b.location = (6, 0, 0); bpy.data.objects['Tetrapod'].location = (-5, 0, 1); shot('props', 20, (0, 0, 4), ((1, -1.4, .5),), (1200, 800))
