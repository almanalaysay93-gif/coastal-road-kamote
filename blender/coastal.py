import bpy as b, pathlib, math
b.ops.wm.read_factory_settings(use_empty=True)
root=pathlib.Path(__file__).parent
s=b.context.scene
s.frame_end=25
def material(name,c):
 m=b.data.materials.new(name)
 m.use_nodes=True
 m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*c,1)
 m.diffuse_color=(*c,1)
 return m
yellow=material('Reflective amber',(1,.55,.006))
black=material('Rubber',(.013,.017,.021))
steel=material('Galvanised steel',(.53,.58,.63))
def cube(name,x,y,z,a,d,h,m):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
 o=b.context.object
 o.name=name
 o.dimensions=(a,d,h)
 o.data.materials.append(m)
 return o
# Rounded modular speed table with alternating paint.
v=[];f=[]
for i in range(24):
 for j in range(13):
  for x in [i,i+1]:
   v.append(((x-12)*.64,(j-6)*.25,.012+.15*math.sin(math.pi*j/12)**2))
  k=len(v)-2
  if j:f.append((k-2,k-1,k+1,k))
mesh=b.data.meshes.new('Hump')
mesh.from_pydata(v,[],f)
mesh.materials.append(black);mesh.materials.append(yellow)
for p in mesh.polygons:p.material_index=(p.index//12)%2
b.context.collection.objects.link(b.data.objects.new('Hump',mesh))
for side in [-1,1]:
 x=side*8.4
 cube('Post',x,0,1.3,.09,.09,2.6,steel)
 cube('Black plate',x,0,2.35,.54,.14,.86,black)
 for j in range(2):
  b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=(x,-.11,2.16+.38*j))
  o=b.context.object
  o.name='Amber'
  o.data.materials.append(yellow)
  for t in (1,11,13,23,25):
   a=.168 if (t in (1,11,25))==bool(j) else .032
   o.scale=(a,.06,a)
   o.keyframe_insert(data_path='scale',frame=t)
s.frame_set(1)
b.ops.wm.save_as_mainfile(filepath=str(root/'coastal.blend'))
b.ops.export_scene.gltf(filepath=str(root.parent/'site/assets/hump.glb'),export_animation_mode='SCENE')
