"""Coastal Patrol recovery truck. Bed lip at origin, winch along +X."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from parts import *
clear()
steel=mat('Zinc','9ba9b5',.42,.4)
dark=mat('Frame','222c36',.52,.18)
tire=mat('Tread','12151a',.81)
blue=mat('City blue','0651ad',.32,.15,.65)
white=mat('Enamel','f4f6ed',.29,.12,.6)
glass=mat('Smoked','19334a',.19,.32,.8)
amber=mat('Beacon','ff9000',.24,emit=1.8)
red=mat('Reflector','ed2318',.29,emit=.5)
P=[]
def B(m,x,y,z,w,d,h,b=.01,ang=0):
 P.append(box(m,(x,y,z),(w,d,h),rot=(0,ang,0),bevel=b))
def axle(m,x,y,z,r,d):
 P.append(tube(m,[(x,y-d/2,z),(x,y+d/2,z)],r,32))
def label(txt,x,y,z,size,m):
 bpy.ops.object.text_add(location=(x,y,z),rotation=(math.pi/2,0,0))
 o=bpy.context.object
 o.data.body=txt;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=size
 o.data.extrude=.003;o.data.materials.append(m)
 bpy.ops.object.convert(target='MESH')
 P.append(bpy.context.object)
B(dark,2.6,0,.55,5,1.26,.23)
B(steel,1.76,0,.87,3.52,2.16,.14)
B(dark,1.76,0,.946,3.52,1.98,.016,.003)
angle=math.atan(.95/3)
B(steel,-1.5,0,.42,3.15,.83,.11,.008,-angle)
for i in range(25):
 x=-2.94+i*.12
 B(dark,x,0,(x+3)*.95/3,.038,.76,.016,.002,-angle)
for side in [-1,1]:
 B(steel,-1.5,.4*side,.53,3.15,.05,.11,.006,-angle)
 B(blue,1.76,1.06*side,.84,3.54,.085,.29)
 for i in range(12):B(red if i%2 else white,.15+i*.29,side*1.107,.75,.26,.01,.056,.002)
 for x in [.94,4.48]:
  axle(tire,x,.91*side,.404,.404,.31)
  axle(steel,x,1.073*side,.404,.255,.038)
  axle(dark,x,1.098*side,.404,.158,.033)
  axle(steel,x,1.126*side,.404,.081,.051)
  for i in range(8):
   a=i*math.pi/4
   axle(steel,x+.115*math.cos(a),1.122*side,.404+.115*math.sin(a),.017,.028)
 B(steel,3.37,side*.96,1.51,.086,.075,1.16)
 B(red,.02,side*.86,.733,.07,.25,.1)
B(steel,3.37,0,2.09,.08,2,.08)
for i in range(5): B(dark,3.37,0,1.16+i*.18,.055,1.93,.035)
axle(dark,3.13,0,1.08,.132,.44)
B(white,4.42,0,1.275,1.73,2.04,.94,.1)
B(blue,4.42,0,1.035,1.75,2.07,.36,.06)
B(glass,4.4,0,2.06,1.56,1.95,.87,.115)
B(white,4.4,0,2.52,1.68,2.06,.125,.05)
for side in [-1,1]:
 for x in [3.69,5.09]:B(white,x,side*.967,2.07,.092,.085,.87)
 B(dark,3.91,side*1.023,1.638,.19,.03,.04)
 B(dark,5.17,side*1.12,2.07,.07,.37,.042)
 B(dark,5.17,side*1.30,2.04,.16,.085,.29)
 B(white,5.3,side*.76,1.23,.08,.408,.19)
B(dark,5.27,0,1.34,.11,.94,.52)
for j in range(4):B(steel,5.34,0,1.19+j*.09,.04,.96,.025)
B(steel,5.27,0,.79,.21,2.13,.23)
B(dark,4.37,0,2.63,.33,1.5,.099)
B(amber,4.37,0,2.72,.28,1.39,.12)
label('COASTAL PATROL',4.43,-1.03,1.448,.150,blue)
label('DAVAO CITY',4.43,-1.044,1.056,.146,white)
label('COASTAL PATROL  /  IMPOUND',1.76,-1.111,.891,.159,white)
join('Recovery',P)
export('patrol_flatbed.glb')
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Patrol-Flatbed.blend'))
