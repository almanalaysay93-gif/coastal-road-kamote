"""Build complementary fracture faces in Blender. Local X runs down the shaft."""
import bpy as b, pathlib
from math import sin, cos, tau
root=pathlib.Path(__file__).parent
b.ops.wm.read_factory_settings(use_empty=True)
for name in ['limb','rib','pelvis']:
 for side in [-1,1]:
  vertices=[]; faces=[]; N=48
  for j,d in enumerate([0,.055,.14,.32,.65,1,1.6,2.2,2.6,2.85,3.06,3.21,3.3]):
   for i in range(N):
    a=tau*i/N
    cut=.21*cos(a)+.12*sin(4*a)+.068*cos(9*a)+.04*sin(15*a)
    x=side*d+cut*max(0,1-d/.65)
    r=[.32,.32,.32,.32,.33,.35,.37,.43,.55,.65,.66,.51,.008][j]
    y=.09*sin(x*1.6)+r*cos(a)*(1+.09*sin(3*a+.6*x))
    z=r*sin(a)*(.83+.13*cos(2*a))
    if name=='rib': y=.17*cos(a)-x*x*.14; z=.24*sin(a)
    if name=='pelvis': y=(.6+.55*d)*cos(a)+.26*x*x; z=.22*sin(a)+.25*y*y
    vertices.append((x,y,z))
    if j:
     h=j*N+i; k=j*N+(i+1)%N
     faces.append([h-N,k-N,k,h][::side])
  vertices.append((0,0,0))
  for i in range(N): faces.append([i,len(vertices)-1,(i+1)%N][::side])
  faces.append(list(range(len(vertices)-1-N,len(vertices)-1))[::side])
  mesh=b.data.meshes.new(name)
  mesh.from_pydata(vertices,[],faces)
  for p in mesh.polygons: p.use_smooth=p.index<len(faces)-N-1
  obj=b.data.objects.new(name+('A' if side<0 else 'B'),mesh)
  b.context.collection.objects.link(obj)
  obj.location.y=['limb','rib','pelvis'].index(name)*5
b.ops.wm.save_as_mainfile(filepath=str(root/'fracture.blend'))
b.ops.export_scene.gltf(filepath=str(root.parent/'site/assets/fracture.glb'),export_yup=False)
