"""Small modelling kit for the build_*.py scripts (Blender, no operators where plain mesh data will do)."""
import bpy, bmesh, math
from pathlib import Path
from mathutils import Vector, Matrix
HERE = Path(__file__).parent; TEX = HERE / 'textures'; OUT = HERE.parent / 'site/assets/models'; SHOTS = Path('D:/tmp_kamote')


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def lin(h): return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def mat(name, color='ffffff', rough=.5, metal=0., coat=0., emit=None, img=None, orm=None, emi=None, alpha=False, two=False):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    I = b.inputs; I['Base Color'].default_value = lin(color); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; m.diffuse_color = lin(color)
    if coat: I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .1
    if emit: I['Emission Color'].default_value = lin(color); I['Emission Strength'].default_value = emit

    def tex(n, data=False):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(TEX / n), check_existing=True)
        if data: t.image.colorspace_settings.name = 'Non-Color'
        return t
    if img:
        t = tex(img); nt.links.new(t.outputs['Color'], I['Base Color']); nt.nodes.active = t
        if alpha:
            g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .4; nt.links.new(t.outputs['Alpha'], g.inputs[0]); nt.links.new(g.outputs[0], I['Alpha'])
    if orm: t = tex(orm, True); s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs['Color'], s.inputs[0]); nt.links.new(s.outputs['Green'], I['Roughness']); nt.links.new(s.outputs['Blue'], I['Metallic'])
    if emi: t = tex(emi); nt.links.new(t.outputs['Color'], I['Emission Color']); I['Emission Strength'].default_value = 1
    if img: nt.nodes.active = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    m.use_backface_culling = not two
    return m


def obj(name, verts, faces, m=None, smooth=40):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if m: me.materials.append(m)
    return soft(o, smooth)


def only(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def soft(o, deg=40):
    only(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg)) if deg else bpy.ops.object.shade_flat(); return o


def modify(o, kind, smooth=40, **k):
    m = o.modifiers.new('m', kind); [setattr(m, a, v) for a, v in k.items()]; only(o); bpy.ops.object.modifier_apply(modifier='m'); return soft(o, smooth)


def box(m, c, s, rot=(0, 0, 0), bevel=0, seg=2):
    v = [(x * s[0] / 2, y * s[1] / 2, z * s[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    o = obj('box', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, 0)
    if bevel: modify(o, 'BEVEL', 50, width=bevel, segments=seg)
    o.rotation_euler = rot; o.location = c; return o


def lathe(m, prof, c=(0, 0, 0), axis='X', n=28, smooth=40, scale=(1, 1, 1)):
    """prof: (radius, along axis)"""
    v, f = [], []; k = len(prof)
    for i in range(n):
        a = i / n * 2 * math.pi
        for r, h in prof:
            p = {'X': (h, r * math.cos(a), r * math.sin(a)), 'Y': (r * math.cos(a), h, r * math.sin(a)), 'Z': (r * math.cos(a), r * math.sin(a), h)}[axis]; v.append(Vector(p) * Vector(scale) if False else (p[0] * scale[0], p[1] * scale[1], p[2] * scale[2]))
    for i in range(n):
        for j in range(k - 1): a, b = i * k + j, ((i + 1) % n) * k + j; f.append((a, a + 1, b + 1, b))
    o = obj('lathe', v, f, m, smooth); o.location = c; return o


def ball(m, c, s, rot=(0, 0, 0), n=20): o = lathe(m, [(math.sin(i / 10 * math.pi) if 0 < i < 10 else 0, math.cos(i / 10 * math.pi)) for i in range(11)], c, 'Z', n, 80, s); o.rotation_euler = rot; return o


def tube(m, pts, r, n=8, close=False, res=6):
    """a bent pipe through the points; r may be a list"""
    P = [Vector(p) for p in pts]
    if len(P) > 2 and res > 1:
        Q = []; N = len(P)
        for i in range(N if close else N - 1):
            a, b, c, d = (P[(i + k) % N] if close else P[min(max(i + k, 0), N - 1)] for k in (-1, 0, 1, 2))
            for j in range(res): t = j / res; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        P = Q + ([] if close else [P[-1]])
    N = len(P); R = [r] * N if not isinstance(r, (list, tuple)) else [r[min(len(r) - 1, int(i / max(1, N - 1) * (len(r) - 1)))] * (1 - (i / max(1, N - 1) * (len(r) - 1)) % 1) + r[min(len(r) - 1, int(i / max(1, N - 1) * (len(r) - 1)) + 1)] * ((i / max(1, N - 1) * (len(r) - 1)) % 1) for i in range(N)]
    v, f = [], []; up = Vector((.12, .33, 1)).normalized()
    for i, p in enumerate(P):
        t = ((P[(i + 1) % N] - P[i - 1]) if close else (P[min(i + 1, N - 1)] - P[max(i - 1, 0)])).normalized(); a = t.cross(up); a = a.normalized() if a.length > .05 else t.cross(Vector((1, 0, 0))).normalized(); b = t.cross(a); up = a.cross(t)
        for j in range(n): w = j / n * 2 * math.pi; v.append(p + (a * math.cos(w) + b * math.sin(w)) * R[i])
    for i in range(N if close else N - 1):
        for j in range(n): a, b = i * n, ((i + 1) % N) * n; f.append((a + j, a + (j + 1) % n, b + (j + 1) % n, b + j))
    if not close: f += [tuple(range(n)), tuple((N - 1) * n + j for j in range(n))]
    return obj('tube', v, f, m, 50)


def slab(m, poly, w, edge=.7, inset=.03, x=0, smooth=35, sub=0):
    """a moulded side panel: outline (y, z) drawn from the side, w wide in the middle, rounded towards the outline"""
    n = len(poly); c = Vector((sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n)); inn = []
    for i in range(n):
        a, b, d = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % n]); e = ((b - a).normalized() + (d - b).normalized()); nrm = Vector((-e.y, e.x)); nrm = nrm.normalized() if nrm.length > 1e-4 else (c - b).normalized()
        if nrm.dot(c - b) < 0 and sum((Vector(poly[k - 1]).x * poly[k][1] - poly[k][0] * poly[k - 1][1]) for k in range(n)) < 0: nrm = -nrm
        if sum((poly[k - 1][0] * poly[k][1] - poly[k][0] * poly[k - 1][1]) for k in range(n)) < 0: nrm = Vector((e.y, -e.x)).normalized() if e.length > 1e-4 else nrm
        else: nrm = Vector((-e.y, e.x)).normalized() if e.length > 1e-4 else nrm
        inn.append(b + nrm * inset)
    L = [(w / 2, inn), (w / 2 * edge, poly), (-w / 2 * edge, poly), (-w / 2, inn)]; v = [(x + h, p[0], p[1]) for h, q in L for p in q]; f = [tuple(range(n)), tuple(range(3 * n, 4 * n))]
    for k in range(3): f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    o = obj('slab', v, f, m, smooth)
    if sub: modify(o, 'SUBSURF', 60, levels=sub)
    return o


def loft(m, rings, cap=True, smooth=40, sub=0):
    n = len(rings[0]); v = [p for r in rings for p in r]; f = []
    for i in range(len(rings) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    if cap: f += [tuple(range(n)), tuple((len(rings) - 1) * n + j for j in range(n))]
    o = obj('loft', v, f, m, smooth)
    if sub: modify(o, 'SUBSURF', smooth, levels=sub)
    return o


def oval(y, z, w, h, n=12, x=0, p=2.0, tilt=0):
    """ring in the xz plane at y, superellipse"""
    r = []
    for i in range(n):
        a = i / n * 2 * math.pi; c, s = math.cos(a), math.sin(a); X = math.copysign(abs(c) ** (2 / p), c) * w / 2; Z = math.copysign(abs(s) ** (2 / p), s) * h / 2; r.append((x + X, y - Z * math.sin(tilt), z + Z * math.cos(tilt)))
    return r


def join(name, objs, origin=None):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; a = objs[0]; bpy.context.view_layer.objects.active = a; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    a.name = a.data.name = name
    if origin: a.data.transform(Matrix.Translation(-Vector(origin))); a.location = origin
    return a


def tris(): return sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)


def export(file):
    bpy.ops.export_scene.gltf(filepath=str(OUT / file), export_format='GLB', use_selection=False, export_apply=True, export_animations=False, export_yup=True, export_image_format='AUTO')
    print('BUILT', file, tris(), 'tris', (OUT / file).stat().st_size // 1024, 'KB')


def shot(name, size=5, at=(0, 0, .8), views=((1.5, 1.7, .8), (-1.4, -1.8, .9)), res=(900, 600)):
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; d = s.display.shading; d.light = 'STUDIO'; d.color_type = 'TEXTURE'; d.show_cavity = True; s.render.resolution_x, s.render.resolution_y = res; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = size
    for k, v in enumerate(views):
        cam.location = Vector(at) + Vector(v).normalized() * 20; cam.rotation_euler = (-Vector(v)).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = str(SHOTS / f'{name}_{k}.png'); bpy.ops.render.render(write_still=True)
