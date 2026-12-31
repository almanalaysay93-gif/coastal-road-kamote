import bpy as b, pathlib
from mathutils import Vector
root=pathlib.Path(__file__).parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=3
s.cycles.use_denoising=False
s.view_settings.view_transform='Standard'
s.render.resolution_x=440
s.render.resolution_y=960
s.render.resolution_percentage=100
b.ops.object.camera_add(location=(0,0,600))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=960
def mat(name):
 m=b.data.materials.new(name)
 m.use_nodes=True
 t=m.node_tree
 t.nodes.clear()
 N=t.nodes.new
 e=N('ShaderNodeEmission')
 L=t.links.new
 L(e.outputs[0],N('ShaderNodeOutputMaterial').inputs[0])
 return m,N,L,e
m,N,L,e=mat('Paulinabar EOS | CC BY-SA 4.0')
i=N('ShaderNodeTexImage')
i.image=b.data.images.load(str(root/'eos.jpg'))
i.image.pack()
sep=N('ShaderNodeSeparateColor')
L(i.outputs[0],sep.inputs[0])
mix=N('ShaderNodeMixRGB')
mix.inputs[0].default_value=.26
L(sep.outputs[1],mix.inputs[1])
L(sep.outputs[0],mix.inputs[2])
L(mix.outputs[0],e.inputs[0])
e.inputs[1].default_value=1.25
b.ops.mesh.primitive_plane_add(size=2)
o=b.context.object
o.scale=(96,464,1)
o.data.materials.append(m)
for p in o.data.uv_layers.active.data:
 u,v=p.uv
 p.uv=((443.5+192*u)/669,1-(966-928*v)/1023)
def tissue(name,low,high):
 m,N,L,e=mat(name)
 r=N('ShaderNodeValToRGB')
 for x,c in zip(r.color_ramp.elements,[low,high]): x.color=(c,c,c,1)
 L(N('ShaderNodeLayerWeight').outputs['Facing'],r.inputs[0])
 L(r.outputs[0],e.inputs[0])
 return m
bone=tissue('Cortex',.095,.62)
skin=tissue('Soft tissue',.019,.044)
for k in (-1,1):
 def line(x,y,u,v,w,m=bone):
  z=30 if m==bone else -30
  a,d=Vector((k*x,480-y,z)),Vector((k*u,480-v,z))
  b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=(a+d)/2)
  q=b.context.object
  q.scale=(w,w*.5,(d-a).length/2+w*.55)
  q.rotation_euler=(d-a).to_track_quat('Z','Y').to_euler()
  q.data.materials.append(m)
  b.ops.object.shade_smooth()
 line(93,198,137,364,27,skin)
 line(137,357,166,504,21,skin)
 line(166,505,174,553,21,skin)
 line(87,201,98,214,16)
 line(95,211,135,357,8)
 line(126,355,145,351,9)
 line(129,362,157,492,5)
 line(144,362,174,490,6)
 for j in range(4):
  x=152+j*9
  line(x,497,x+2,505,4)
  line(x+2,510,x+7,546,3)
  for y,l in [(550,19),(573,12),(588,8)]:
   a=x+7+(y-550)*.13
   line(a,y,a+2,y+l-abs(j-1)*2,2.7)
 line(154,515,145,541,4)
 line(145,546,144,563,3)
s.render.filepath=str(root.parent/'site/assets/rider-film.png')
b.ops.wm.save_as_mainfile(filepath=str(root/'rider-film.blend'))
b.ops.render.render(write_still=True)

