"""Traffic for the coastal road: lofted bodies with one painted atlas each. usage: blender -b -P build_vehicles.py"""
import sys; sys.path.insert(0, __file__.rsplit('\\', 1)[0].rsplit('/', 1)[0])
from parts import *
from vehicle_specs import *


def at(t, y):
    t = sorted(t); y = min(max(y, t[0][0]), t[-1][0])
    for (a, b), (c, d) in zip(t, t[1:]):
        if y <= c: return b + (d - b) * (y - a) / max(1e-6, c - a)
    return t[-1][1]


def uv_all(o, c, sign=False):
    """every face looks up its picture in the view it faces most"""
    me = o.data; uv = me.uv_layers.active or me.uv_layers.new(name='UVMap'); mw = o.matrix_world
    for p in me.polygons:
        q, n = p.center, p.normal; dark = False
        for y in c['wheels']:                                            # inside of the wheel arches, floor
            d = math.hypot(q.y - y, q.z - c['r']); dark |= d < c['r'] + .048 and abs(q.x) < c['track'] + .13
        dark |= n.z < -.6
        if dark: v = lambda co: DARK
        elif n.y > .72 or n.y < -.72: v = lambda co, k='front' if n.y > 0 else 'rear': px(c, k, co.x, co.z)
        elif abs(n.x) > .52: v = lambda co, k='right' if n.x > 0 else 'left': px(c, k, co.y, co.z)
        else: v = lambda co: px(c, 'top', co.y, co.x)
        for l in p.loop_indices: a, b = v(me.vertices[me.loops[l].vertex_index].co); uv.data[l].uv = (a / W, 1 - b / H)


def uv_flat(o, spot):
    uv = o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')
    for l in uv.data: l.uv = (spot[0] / W, 1 - spot[1] / H)
    return o


def uv_wheel(o):
    only(o); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); uv = o.data.uv_layers.new(name='UVMap'); R = max(math.hypot(v.co.y, v.co.z) for v in o.data.vertices)
    for l, d in zip(o.data.loops, uv.data): c = o.data.vertices[l.vertex_index].co; d.uv = ((WHEEL[0] + c.y / R * WHEEL[2] * .985) / W, 1 - (WHEEL[1] - c.z / R * WHEEL[2] * .985) / H)
    return o


def wheels(c, m):
    r, w = c['r'], c['tw'] / 2; out = []
    prof = [(r * .10, w * .72), (r * .60, w * .60), (r * .69, w * .95), (r * .75, w), (r * .93, w), (r, w * .72), (r, -w * .72), (r * .93, -w), (r * .5, -w)]
    for y in c['wheels']:
        for s in (1, -1): out.append(uv_wheel(lathe(m, [(.0, prof[0][1] * s)] + [(a, b * s) for a, b in prof], (s * (c['track'] + (c.get('rear_out', 0) if y < 0 else 0)), y, r), n=22)))
    return out


def shell(c, m, n=24):
    """body of a car: rings along y made of floor, flank, shoulder, side window and roof"""
    L = c['L'] / 2; ys = sorted(set([round(-L + i * 2 * L / n, 3) for i in range(n + 1)] + [y for y, _ in c['top']])); ys = [y for i, y in enumerate(ys) if i == 0 or y - ys[i - 1] > .035 or any(abs(y - a) < 1e-6 for a, _ in c['top'])]
    R = []
    for y in ys:
        zb, zs, zt, wb, wt = (at(c[k], y) for k in ('base', 'belt', 'top', 'wide', 'roof')); zs = min(zs, zt - .015); wt = min(wt, wb - .02); mid = zb + (zs - zb) * .48; h = zt - zs
        half = [(0, zb), (wb * .6, zb), (wb - .07, zb), (wb - .012, zb + .06), (wb + .012, mid), (wb - .002, zs - (zs - mid) * .35), (wb - .045, zs), (wb - .075 + (wt - wb + .075) * .12, zs + h * .10), (wt + (wb - .075 - wt) * .45, zs + h * .5), (wt + .012, zs + h * .86), (wt - .06, zs + h * .985), (wt * .5, zt + .012), (0, zt + .018)]
        R.append([(x, y, z) for x, z in half] + [(-x, y, z) for x, z in half[-2:0:-1]])
    o = loft(m, R, smooth=0); bm = bmesh.new(); bm.from_mesh(o.data)
    for f in [f for f in bm.faces if len(f.verts) > 4]:                    # nose and tail as a strip of quads so the rounding stays clean
        v = sorted(f.verts, key=lambda q: (round(q.co.x, 5)));
    bm.to_mesh(o.data); bm.free(); modify(o, 'SUBSURF', 42, levels=1)
    for y in c['wheels']:
        for s in (1, -1):
            k = lathe(m, [(0, -.17), (c['r'] + .05, -.17), (c['r'] + .05, .3), (0, .3)], (s * (c['track'] + .02), y, c['r'] + .005), n=28); k.scale.x = s
            only(k); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); b = bmesh.new(); b.from_mesh(k.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(k.data); b.free()
            q = o.modifiers.new('cut', 'BOOLEAN'); q.operation = 'DIFFERENCE'; q.object = k; q.solver = 'EXACT'; only(o); bpy.ops.object.modifier_apply(modifier='cut'); bpy.data.objects.remove(k)
    return soft(o, 38)


def mirrors(m, y, z, x, c):
    out = []
    for s in (1, -1): b = ball(m, (s * (x + .09), y, z), (.095, .055, .07), n=12); out.append(uv_flat(b, px(c, 'top', 1.4, .3))); out.append(uv_flat(box(m, (s * x, y, z - .05), (.10, .04, .03)), DARK))
    return out


def sign(m, z, y):
    """TAXI box on the roof, written on both faces"""
    o = box(m, (0, y, z), (.56, .17, .15), bevel=.018); only(o); bpy.ops.object.transform_apply(location=False); uv = o.data.uv_layers.new(name='UVMap'); a, b, c, d = SIGN
    for p in o.data.polygons:
        for l in p.loop_indices:
            q = o.data.vertices[o.data.loops[l].vertex_index].co; u = .5 + q.x / .56 * .98 * (1 if p.normal.y < 0 else -1); w = .5 - q.z / .15 * .98
            uv.data[l].uv = ((a + (c - a) * (u if abs(p.normal.y) > .6 else .04)) / W, 1 - (b + (d - b) * (w if abs(p.normal.y) > .6 else .1)) / H)
    return [o, uv_flat(box(m, (0, y, z - .095), (.66, .10, .04)), DARK)]


def paint(n): return mat('Paint_' + n, img=n + '.jpg', orm=n + '_orm.jpg', emi=n + '_emi.jpg', coat=.6)


def car(name, spec, skin, taxi=False):
    clear(); c = CARS[spec]; m = paint(skin); o = shell(c, m); uv_all(o, c); P = [o] + wheels(c, m)
    if spec == 'sedan': P += mirrors(m, .84, 1.02, .80, c)
    if spec == 'suv': P += mirrors(m, .92, 1.14, .80, c) + [uv_flat(tube(m, [(s * .46, .1, 1.66), (s * .46, 0, 1.715), (s * .46, -1.4, 1.71), (s * .46, -1.5, 1.65)], .016, 6), STEEL) for s in (1, -1)]
    if spec == 'van':
        b = box(m, (0, -.815, 1.43), (1.84, 3.03, 1.33), bevel=.025); only(b); bpy.ops.object.transform_apply(location=True); uv_all(b, dict(c, wheels=())); P += [b] + mirrors(m, 1.86, 1.32, .86, c)
    if taxi: P += sign(m, 1.585, -.12)
    join(name, P); export(f'car_{name}.glb'); shot('car_' + name)


def jeepney(name):
    clear(); c = CARS['jeepney']; m = paint(name); S = lambda o: uv_flat(o, STEEL); D = lambda o: uv_flat(o, DARK); P = []
    # passenger body, tapered rear, rounded roof
    ring = lambda y, w, z0, z1, crown=.07: [(-w, y, z0), (w, y, z0), (w + .015, y, .75), (w, y, 1.22), (w - .03, y, 1.75), (w - .02, y, z1 - .07), (w - .13, y, z1 + crown * .5), (w * .45, y, z1 + crown), (-w * .45, y, z1 + crown), (-w + .13, y, z1 + crown * .5), (-w + .02, y, z1 - .07), (-w + .03, y, 1.75), (-w, y, 1.22), (-w - .015, y, .75)]
    b = loft(m, [ring(-2.76, .88, .52, 1.88, .03), ring(-2.70, .93, .46, 1.92), ring(-1.4, .95, .44, 1.94), ring(0, .95, .44, 1.94), ring(1.0, .94, .46, 1.93), ring(1.10, .90, .48, 1.90, .04)]); uv_all(b, dict(c, wheels=())); P.append(b)
    # bonnet with a vertical nose and a raised spine
    nose = lambda y, w, z: [(-w, y, .55), (w, y, .55), (w + .02, y, .85), (w - .03, y, z - .08), (w - .14, y, z), (.05, y, z + .035), (-.05, y, z + .035), (-w + .14, y, z), (-w + .03, y, z - .08), (-w - .02, y, .85)]
    h = loft(m, [nose(1.08, .74, 1.24), nose(1.9, .58, 1.20), nose(2.42, .47, 1.15), nose(2.52, .43, 1.12)]); uv_all(h, dict(c, wheels=())); P.append(h)
    W0 = [lathe(m, [(0, 0), (.40, 0), (.42, .03), (.40, .06), (0, .06)], (s * .87, -.78, .0), n=6) for s in ()]
    for s in (1, -1):                                                      # front fenders, running boards, rear arches, headlamps, horns
        f = [(s * (.80), 1.95 + math.cos(a) * .53, .40 + math.sin(a) * .53) for a in [i / 9 * math.pi * 1.02 for i in range(10)]]
        v = []; [v.extend([(x - s * .24, y, z), (x - s * .22, y, z + .015), (x + s * .13, y, z + .02), (x + s * .17, y, z - .03)]) for x, y, z in f]; k = obj('fender', v, [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for i in range(9) for j in range(3)], m, 60); modify(k, 'SOLIDIFY', 50, thickness=.02); P.append(S(k))
        P += [S(box(m, (s * .80, .75, .44), (.30, 1.35, .05), bevel=.012)), D(box(m, (s * .62, -.8, .45), (.5, 3.6, .22)))]
        g = lathe(m, [(0, 0), (.47, 0), (.49, .03), (.47, .05), (0, .05)], (s * .95, -1.45, .40), n=26); g.scale.x = s; P.append(S(g)); g = lathe(m, [(0, 0), (.41, 0), (.41, .07), (0, .07)], (s * .945, -1.45, .39), n=26); g.scale.x = s; P.append(D(g))
        P += [S(lathe(m, [(0, -.14), (.09, -.12), (.135, 0), (.14, .03), (.125, .04)], (s * .56, 2.44, .98), 'Y', 16))]; l = ball(m, (s * .56, 2.47, .98), (.122, .03, .122), n=14); P.append(uv_flat(l, px(c, 'front', .58, 0) if False else (WHEEL[0], WHEEL[1])))
        P += [S(tube(m, [(s * .20, 2.0, 1.22), (s * .20, 2.2, 1.25), (s * .20, 2.38, 1.25)], [.02, .025, .06], 10)), S(tube(m, [(s * .92, 1.05, 1.35), (s * 1.10, 1.12, 1.45)], .012, 6)), S(ball(m, (s * 1.13, 1.12, 1.50), (.07, .03, .11), n=10)), S(tube(m, [(s * .74, 2.44, .52), (s * .74, 2.72, .52)], .03, 6)), S(tube(m, [(s * .74, .9, 1.99), (s * .74, .8, 2.10), (s * .74, -2.3, 2.10), (s * .74, -2.4, 1.99)], .017, 6))]
        P += [S(tube(m, [(s * .80, y, 1.97), (s * .74, y, 2.10)], .012, 5)) for y in (.2, -.6, -1.4)]
    P += [S(tube(m, [(-.74, y, 2.10), (.74, y, 2.10)], .013, 5)) for y in (.75, -.1, -.95, -1.8, -2.3)]
    P += [S(box(m, (0, 2.74, .50), (1.86, .09, .17), bevel=.03)), S(tube(m, [(-.62, 2.78, .58), (-.60, 2.78, .82), (0, 2.80, .84), (.60, 2.78, .82), (.62, 2.78, .58)], .024, 8)), S(tube(m, [(-.25, 2.78, .55), (-.25, 2.79, .83)], .018, 6)), S(tube(m, [(.25, 2.78, .55), (.25, 2.79, .83)], .018, 6)), S(box(m, (0, -2.80, .46), (1.8, .12, .10), bevel=.02)), D(box(m, (0, -.4, .50), (1.0, 5.0, .16)))]
    P += [S(loft(m, [[(-.93, 1.0, 1.98), (-.93, 1.24, 1.78), (-.93, 1.22, 1.76), (-.93, 1.0, 1.94)], [(.93, 1.0, 1.98), (.93, 1.24, 1.78), (.93, 1.22, 1.76), (.93, 1.0, 1.94)]]))]     # sun visor
    P += [S(ball(m, (0, 2.46, 1.24), (.03, .06, .07), n=8)), S(tube(m, [(0, 2.44, 1.18), (0, 2.46, 1.24)], .012, 6))] + wheels(c, m)
    join(name, P); export(f'car_{name}.glb'); shot('car_' + name, 6.6, (0, 0, 1))


for n in ('taxi_white', 'taxi_yellow', 'taxi_black'): car(n, 'sedan', n, True)
car('sedan', 'sedan', 'sedan'); car('suv', 'suv', 'suv'); car('van', 'van', 'van'); jeepney('jeepney_a'); jeepney('jeepney_b')
