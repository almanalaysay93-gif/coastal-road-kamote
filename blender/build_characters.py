"""Builds the rigged cast (MakeHuman CC0 mesh + game_engine skeleton through the MPFB add-on) and exports one .glb per person.
usage: blender -b -P build_characters.py -- [name ...]      (needs MPFB + the MakeHuman system assets, and paint_characters.py run first)"""
import bpy, bmesh, importlib, math, sys
from pathlib import Path
from mathutils import Vector, Matrix

HERE = Path(__file__).parent; TEX = HERE / 'textures'; OUT = HERE.parent / 'site/assets/models'; SHOTS = Path('D:/tmp_kamote')
PK = next(m.module for m in bpy.context.preferences.addons if m.module.endswith('.mpfb'))
HS = importlib.import_module(PK + '.services.humanservice').HumanService
TS = importlib.import_module(PK + '.services.targetservice').TargetService
LS = importlib.import_module(PK + '.services.locationservice').LocationService
U = Path(LS.get_user_data())

LEG = ['calf_', 'foot_', 'ball_']; HAND = ['hand_', 'index_', 'middle_', 'ring_', 'pinky_', 'thumb_']
CAST = {   # macro body, cloth asset, painted cloth, shorts?, short sleeves?, hair, shoes, extras
    'rider':    dict(m=(.42, .55, .42, .50), skin='skin_young', suit='male_casualsuit02', cloth='rider_cloth', cut=.47, hair='short01', shoes=None, x=['shades', 'flipflops', 'brow'], tris=(5000, 5200)),
    'tatay':     dict(m=(.66, .60, .62, .52), skin='skin_mature', suit='male_casualsuit05', cloth='tatay_cloth', shoes='boots', x=['moto:0d0e11:c9ced3', 'shades', 'brow'], tris=(4200, 9000)),
    'patrol':    dict(m=(.52, .55, .50, .50), skin='skin_young', suit='male_casualsuit06', cloth='patrol_cloth', short=1, shoes='boots', x=['cap:16181c', 'belt'], tris=(3000, 3400)),
    'patrol_moto': dict(m=(.50, .60, .52, .52), skin='skin_young', suit='male_casualsuit06', cloth='patrol_cloth', short=1, shoes='boots', x=['moto:eceff2:f3c10c', 'shades', 'belt'], tris=(3000, 3400)),
    'lto':      dict(m=(.55, .58, .52, .53), skin='skin_mature', suit='male_casualsuit06', cloth='lto_cloth', short=1, shoes='boots', x=['cap:16294f', 'belt'], tris=(3000, 3400)),
    'runner_a': dict(m=(.45, .60, .35, .50), skin='skin_young', suit='male_casualsuit06', cloth='runner_a_cloth', short=1, cut=.60, hair='short04', shoes='trainers', x=[], tris=(2600, 2400)),
    'runner_b': dict(m=(.50, .52, .55, .46), skin='skin_mature', suit='male_casualsuit06', cloth='runner_b_cloth', short=1, cut=.60, hair='short01', shoes='trainers', x=[], tris=(2600, 2400)),
    'cyclist':  dict(m=(.48, .62, .35, .50), skin='skin_young', suit='male_casualsuit06', cloth='cyclist_cloth', short=1, cut=.52, shoes='trainers', x=['helmet', 'shades'], tris=(2600, 2400)),
}


def image(name):
    return bpy.data.images.load(str(next(TEX.glob(name + '.*'))), check_existing=True)


def mat(name, color=None, img=None, rough=.8, metal=0., alpha=False, coat=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .15
    if color: b.inputs['Base Color'].default_value = (*[(int(color[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)], 1)
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha:
            r = nt.nodes.new('ShaderNodeMath'); r.operation = 'GREATER_THAN'; r.inputs[1].default_value = .4   # exported as alphaMode MASK
            nt.links.new(t.outputs['Alpha'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Alpha'])
    m.use_backface_culling = not alpha
    return m


def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o


def set_mat(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0


def drop(o, test):
    """deletes faces whose centre passes the test(centre, face)"""
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f.calc_center_median(), f)], context='FACES'); bm.to_mesh(o.data); bm.free()


def finish(o, tris):
    """bakes every modifier but the skeleton, then lowers the triangle count"""
    only(o)
    for m in list(o.modifiers):
        if m.type == 'ARMATURE': continue
        if m.type == 'SUBSURF': o.modifiers.remove(m); continue
        bpy.ops.object.modifier_apply(modifier=m.name)
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if tris and n > tris:
        d = o.modifiers.new('less', 'DECIMATE'); d.ratio = tris / n; d.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_to_index(modifier='less', index=0); bpy.ops.object.modifier_apply(modifier='less')
    bpy.ops.object.shade_smooth()


def rigid(o, rig, bone):
    """a hard thing (cap, belt buckle, shades) that follows one bone"""
    g = o.vertex_groups.new(name=bone); g.add(range(len(o.data.vertices)), 1, 'REPLACE'); o.parent = rig; a = o.modifiers.new('Armature', 'ARMATURE'); a.object = rig
    return o


def prim(kind, m, loc, scale=(1, 1, 1), rot=(0, 0, 0), bevel=0, **k):
    getattr(bpy.ops.mesh, f'primitive_{kind}_add')(location=loc, rotation=rot, **k); o = bpy.context.object; o.scale = scale; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth(); set_mat(o, m); return o


def build(name):
    c = CAST[name]
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for col in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures): [col.remove(x) for x in list(col) if not x.users]
    d = TS.get_default_macro_info_dict(); d.update(gender=1., age=c['m'][0], muscle=c['m'][1], weight=c['m'][2], height=c['m'][3], proportions=.65); d['race'] = {'asian': .85, 'caucasian': .0, 'african': .15}
    body = HS.create_human(macro_detail_dict=d); rig = HS.add_builtin_rig(body, 'game_engine')
    add = lambda p, t: HS.add_mhclo_asset(str(next((U / p).glob('*.mhclo'))), body, asset_type=t, subdiv_levels=0)
    H = max(v.co.z for v in body.data.vertices)
    suit = add('clothes/' + c['suit'], 'Clothes'); set_mat(suit, mat('Cloth', img=image(c['cloth']), rough=.42 if name == 'tatay' else .82))
    parts = [suit]
    if c.get('hair'): h = add('hair/' + c['hair'], 'Hair'); set_mat(h, mat('Hair', img=image(c['hair']), rough=.5, alpha=True)); parts.append(h)
    if c.get('shoes'): s = add('clothes/' + {'boots': 'shoes03', 'trainers': 'shoes05'}[c['shoes']], 'Clothes'); set_mat(s, mat('Shoes', img=image(c['shoes']), rough=.5)); finish(s, 900); parts.append(s)
    if 'brow' in c['x']:
        e = add('eyebrows/eyebrow003', 'Eyebrows'); im = bpy.data.images.load(str(U / 'eyebrows/eyebrow003/eyebrow003.png')); im.scale(256, 256); set_mat(e, mat('Brow', img=im, alpha=True)); parts.append(e)
    eyes = add('eyes/low-poly', 'Eyes'); ei = bpy.data.images.load(str(next((U / 'eyes/materials').glob('*brown*.png')))); ei.scale(128, 128); set_mat(eyes, mat('Eyes', img=ei, rough=.15)); parts.append(eyes)
    if c.get('hair'): finish(h, 1500)

    # --- cut trousers to shorts, flare the hem
    cut = c.get('cut'); cz = cut * .84 * H / 1.68 + .07 if cut else 0
    for m in list(body.modifiers):
        if m.type == 'MASK' and m.name != 'Hide helpers': body.modifiers.remove(m)
    only(suit)
    for m in list(suit.modifiers):
        if m.type == 'SUBSURF': suit.modifiers.remove(m)
    if cut:
        bm = bmesh.new(); bm.from_mesh(suit.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cz), plane_no=(0, 0, 1), clear_inner=False)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < cz], context='FACES')
        for v in bm.verts:
            if v.co.z < .86:
                k = min(1, (.86 - v.co.z) / max(.05, .86 - cz)); ax = Vector((math.copysign(.125, v.co.x), .0, v.co.z)); r = Vector((v.co.x - ax.x, v.co.y - ax.y, 0)); v.co += r * (.05 + .20 * k)
        bm.to_mesh(suit.data); bm.free()

    # --- body: keep only the skin that shows
    gn = {g.index: g.name for g in body.vertex_groups if g.name.startswith(tuple(LEG + HAND + ['head', 'neck_01', 'thigh_', 'lowerarm_', 'upperarm_', 'clavicle_', 'spine_', 'pelvis']))}
    only(body); bpy.ops.object.shape_key_remove(all=True, apply_mix=True) if body.data.shape_keys else None
    for m in list(body.modifiers):
        if m.type == 'MASK': bpy.ops.object.modifier_apply(modifier=m.name)
    top = [max(((g.weight, gn[g.group]) for g in v.groups if g.group in gn), default=(0, ''))[1] for v in body.data.vertices]
    nz = rig.data.bones['neck_01'].head_local.z
    wrist = {s: (rig.data.bones['hand_' + s].head_local, rig.data.bones['lowerarm_' + s].head_local) for s in 'lr'}

    def hidden(co, f):
        t = top[f.verts[0].index]
        if t.startswith(tuple(HAND)) or t == 'head': return False
        if t.startswith(('neck', 'clav', 'spine')): return co.z < nz - (.22 if name == 'tatay' else .035)      # his collar is open: keep the chest behind it
        if t.startswith(tuple(LEG)) or t.startswith('thigh'):
            if c['shoes'] and co.z < .07: return True
            return not cut or co.z > cz + .07
        if t.startswith(('lowerarm', 'upperarm')):
            if c.get('short'): return t.startswith('upperarm') and (co - rig.data.bones['upperarm_' + t[-1]].head_local).length < .13
            w, e = wrist[t[-1]]; return (co - w).length > .07
        return True
    drop(body, hidden); set_mat(body, mat('Skin', img=image(c['skin']), rough=.58)); finish(body, c['tris'][0]); finish(suit, c['tris'][1])
    parts.append(body)

    hb = rig.data.bones['head']; hv = [v.co for v in body.data.vertices if v.co.z > hb.head_local.z + .02]
    hx, back, front, crown = max(abs(v.x) for v in hv), max(v.y for v in hv), min(v.y for v in hv), max(v.z for v in hv); ez = sum(v.co.z for v in eyes.data.vertices) / len(eyes.data.vertices); ey = min(v.co.y for v in eyes.data.vertices); ex = sum(abs(v.co.x) for v in eyes.data.vertices) / len(eyes.data.vertices); mid = (front + back) / 2
    black = mat('Black', '14161a', rough=.45); gloss = mat('Shades', '08090c', rough=.08, coat=1.)
    for x in c['x']:
        if x == 'shades':
            for s in (-1, 1):
                l = prim('uv_sphere', gloss, (s * (ex + .003), ey - .008, ez - .002), (.031, .010, .021), rot=(0, 0, s * .22), segments=16, ring_count=8, radius=1); parts.append(rigid(l, rig, 'head'))
                parts.append(rigid(prim('cube', gloss, (s * (hx * .93), (ey + mid) / 2 + .01, ez + .006), (.004, abs(mid - ey) + .02, .007), size=1), rig, 'head'))
            parts.append(rigid(prim('cube', gloss, (0, ey - .014, ez + .006), (.03, .006, .006), size=1), rig, 'head'))
        elif x.startswith('cap'):
            cm = mat('Cap', x[4:], rough=.6); z = ez + .055; r = hx * 1.12
            parts.append(rigid(prim('cylinder', black, (0, mid, z + .012), (r, (back - front) / 2 * 1.06, .022), vertices=24, radius=1, depth=2), rig, 'head'))
            parts.append(rigid(prim('uv_sphere', cm, (0, mid - .004, z + .058), (r * 1.34, (back - front) / 2 * 1.26, .034), rot=(.10, 0, 0), segments=24, ring_count=10, radius=1), rig, 'head'))
            parts.append(rigid(prim('uv_sphere', gloss, (0, front - .012, z - .008), (r * .86, .058, .008), rot=(.42, 0, 0), segments=20, ring_count=8, radius=1), rig, 'head'))
            parts.append(rigid(prim('uv_sphere', mat('Badge', 'd9b23a', rough=.3, metal=.8), (0, front - .006, z + .032), (.017, .008, .021), segments=10, ring_count=6, radius=1), rig, 'head'))
        elif x.startswith('moto'):                                                  # open-face police helmet with a band and a short peak: moto:shell colour:band colour
            _, shell, band = x.split(':'); hm = mat('Helmet', shell, rough=.38, coat=.25); c0 = (0, mid + .012, ez + .035); r = (hx * 1.38, (back - front) / 2 * 1.30, .148)
            o = prim('uv_sphere', hm, c0, r, segments=28, ring_count=18, radius=1); drop(o, lambda co, f: co.z < -.115 or (co.z < .035 and co.y < -.035)); parts.append(rigid(o, rig, 'head'))
            o = prim('uv_sphere', mat('Band', band, rough=.25, metal=.8 if name == 'tatay' else 0.), c0, tuple(v * 1.012 for v in r), segments=28, ring_count=18, radius=1); drop(o, lambda co, f: not .035 < co.z < .075); parts.append(rigid(o, rig, 'head'))
            parts.append(rigid(prim('uv_sphere', black, (0, front - .02, ez + .075), (hx * 1.05, .06, .008), rot=(.25, 0, 0), segments=20, ring_count=8, radius=1), rig, 'head'))
        elif x == 'helmet':
            hm = mat('Helmet', 'eceff2', rough=.25, coat=.6)
            o = prim('uv_sphere', hm, (0, mid + .008, ez + .062), (hx * 1.22, (back - front) / 2 * 1.22, .098), segments=24, ring_count=14, radius=1); drop(o, lambda co, f: co.z < -.012); parts.append(rigid(o, rig, 'head'))
            for sx in (-.05, 0, .05): parts.append(rigid(prim('cube', black, (sx, mid + .01, ez + .154 - abs(sx) * .55), (.014, .15, .012), rot=(0, sx * 5, 0), size=1, bevel=.004), rig, 'head'))
        elif x == 'belt':
            pz = rig.data.bones['spine_01'].head_local.z + (.0 if name != 'tatay' else -.03); w = [v.co for v in suit.data.vertices if abs(v.co.z - pz) < .03 and abs(v.co.x) < .25]
            rx, y0, y1 = max(abs(v.x) for v in w), min(v.y for v in w), max(v.y for v in w)
            parts.append(rigid(prim('cylinder', black, (0, (y0 + y1) / 2, pz), (rx * 1.04, (y1 - y0) / 2 * 1.07, .022), vertices=28, radius=1, depth=2), rig, 'pelvis'))
            parts.append(rigid(prim('cube', mat('Buckle', 'c9cdd2', rough=.2, metal=.9), (0, y0 - .008, pz), (.05, .012, .038), size=1, bevel=.004), rig, 'pelvis'))
            if name != 'tatay':
                for s in (-1, 1): parts.append(rigid(prim('cube', black, (s * rx * .96, (y0 + y1) / 2 - .02, pz - .04), (.045, .08, .11), size=1, bevel=.01), rig, 'pelvis'))
        elif x == 'flipflops':
            sole = mat('Sandal', '21436f', rough=.8)
            for s, n in ((1, 'l'), (-1, 'r')):
                ft = [v.co for v in body.data.vertices if v.co.z < .05 and v.co.x * s > 0]; x0, x1, a, b = min(v.x for v in ft), max(v.x for v in ft), min(v.y for v in ft), max(v.y for v in ft); cx, cy = (x0 + x1) / 2, (a + b) / 2
                o = prim('cylinder', sole, (cx, cy, .0), ((x1 - x0) / 2 * 1.02, (b - a) / 2 * 1.06, .011), vertices=24, radius=1, depth=2); parts.append(rigid(o, rig, 'foot_' + n))
                for k in (-1, 1): parts.append(rigid(prim('cylinder', sole, (cx + k * .024, cy - .045, .054), (.0065, .0065, .052), rot=(1.05, k * .5, 0), vertices=6, radius=1, depth=2), rig, 'foot_' + n))

    # --- one skinned mesh, faces +Y (which is -Z, forward, in three.js)
    for o in parts:
        for m in o.modifiers:
            if m.type != 'ARMATURE': raise RuntimeError(o.name + ' keeps ' + m.type)
        if o.data.shape_keys: only(o); bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
        while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        if o.data.uv_layers: o.data.uv_layers[0].name = 'UVMap'
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = body; bpy.ops.object.join()
    for g in [g for g in body.vertex_groups if g.name not in rig.data.bones]: body.vertex_groups.remove(g)
    body.name = name
    rig.rotation_euler.z = math.pi; bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active = rig; bpy.ops.object.transform_apply(rotation=True, location=True, scale=True)
    print('BUILT', name, 'tris', sum(len(p.vertices) - 2 for p in body.data.polygons), 'mats', len(body.data.materials), 'height %.2f' % max(v.co.z for v in body.data.vertices))
    bpy.ops.export_scene.gltf(filepath=str(OUT / f'char_{name}.glb'), export_format='GLB', use_selection=True, export_apply=False, export_animations=False, export_morph=False, export_image_format='AUTO', export_yup=True)
    shot(name)


def shot(name):
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.light = 'STUDIO'; s.display.shading.color_type = 'TEXTURE'; s.render.resolution_x = 900; s.render.resolution_y = 800
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.0
    for k, (loc, rot) in enumerate((((0, 5, .86), (math.pi / 2, 0, math.pi)), ((0, -5, .86), (math.pi / 2, 0, 0)))):
        cam.location = loc; cam.rotation_euler = rot; s.render.filepath = str(SHOTS / f'char_{name}_{k}.png'); bpy.ops.render.render(write_still=True)


names = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for n in names or CAST: build(n)
