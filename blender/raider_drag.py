"""Raider R150 sprint special. Rear axle and grip/peg targets match the player rig."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from parts import *
from math import sin,cos,tau
clear()
lime=mat('Acid lime','acfa12',.25,.14,.65)
red=mat('Candy red','ec162e',.24,.32,.8)
black=mat('Graphite','191c25',.29,.18,.55)
rubber=mat('Rubber','141517',.82)
metal=mat('Brushed alloy','ccd3db',.31,.52)
gold=mat('Titanium gold','efa72e',.28,.45)
bronze=mat('Engine bronze','92613d',.38,.38)
blue=mat('Heat tint','3e52bb',.26,.44)
tail=mat('Taillight','ff1422',.18,emit=2)
white=mat('Projector','e3f8ff',.12,emit=2)
def rod(m,a,b,r,n=10): return tube(m,[a,b],r,n,res=1)
def shaft(m,y,z,x1,x2,r,n=18):return rod(m,(x1,y,z),(x2,y,z),r,n)
def wheel(name,y,w):
 p=[lathe(rubber,[(.229,-w*.39),(.244,-w*.5),(.276,-w*.46),(.291,-w*.28),(.295,0),(.291,w*.28),(.276,w*.46),(.244,w*.5),(.229,w*.39)],n=64,smooth=65),
    lathe(red,[(.243,-.026),(.228,-.026),(.219,-.016),(.219,.016),(.228,.026),(.243,.026)],n=64),
    shaft(metal,0,0,-.054,.054,.032)]
 for s in [-1,1]:
  p.append(lathe(gold,[(.235,s*.0265),(.238,s*.0265),(.238,s*.025)],n=56))
  for i in range(18):
   a=tau*(i+.25*s)/18
   t=a+(.55 if i%2 else -.55)
   p.append(rod(metal,(s*.031,.029*cos(t),.029*sin(t)),(s*.012,.223*cos(a),.223*sin(a)),.0019,5))
 R=.117 if y else .09
 p.append(lathe(metal,[(R*.72,.045),(R,.045),(R,.051),(R*.72,.051),(R*.72,.045)],n=48))
 for i in range(24):
  a=tau*i/24
  p.append(shaft(black,R*.87*cos(a),R*.87*sin(a),.044,.052,.004,6))
  if not i%4:p.append(rod(gold,(.047,0,0),(.047,R*.78*cos(a),R*.78*sin(a)),.009))
 if not y:
  p.append(shaft(gold,0,0,-.061,-.052,.079,36))
  for i in range(10):p.append(shaft(black,.052*cos(tau*i/10),.052*sin(tau*i/10),-.062,-.061,.012,8))
 join(name,p).location=(0,y,0)
wheel('WheelR',0,.077)
wheel('WheelF',1.28,.059)
P=[]
add=P.append
for s in [-1,1]:
 x=.082*s
 add(tube(metal,[(x,-.025,0),(x,.21,.012),(x,.48,.045)],.022,8))
 add(shaft(gold,0,0,x,x+s*.024,.021))
 # Open twin rails, gussets and steering head
 for pts,r in [
  ([(x,.44,.018),(x,.48,.21),(x,.62,.255),(.046*s,1.095,.49)],.026),
  ([(x,.48,.215),(x,.21,.345),(.048*s,-.18,.505)],.017),
  ([(x,.62,.255),(x,.53,.393),(x,.25,.43),(.048*s,-.18,.512)],.016),
  ([(x,.18,.36),(x,.22,.433)],.012),
  ([(x,.46,.23),(x,.31,.43)],.011),
  ([(x,.53,.39),(x,.79,.38),(.046*s,1.095,.51)],.014)]:
  add(tube(lime,pts,r,10,res=1))
 add(shaft(black,.45,-.042,s*.09,s*.207,.016))
 add(shaft(gold,.45,-.042,s*.18,s*.207,.017))
 add(rod(metal,(x,.51,.14),(s*.13,.45,-.042),.014))
 for y,z in [(.45,.05),(.49,.22),(.305,.425),(.18,.36)]:
  add(shaft(gold,y,z,x,x+.022*s,.012,6))
 # Upside-down forks and clip-ons
 add(rod(metal,(s*.063,1.28,0),(s*.063,1.18,.273),.017))
 add(rod(gold,(s*.063,1.18,.273),(s*.063,1.057,.602),.023))
 add(rod(black,(s*.066,1.052,.58),(s*.285,.939,.65),.014))
 add(rod(rubber,(s*.214,.975,.63),(s*.35,.91,.66),.019))
 add(rod(red,(s*.35,.91,.66),(s*.367,.902,.664),.019))
 add(tube(metal,[(s*.21,.99,.637),(s*.245,1.029,.63),(s*.342,.982,.636)],.006))
 add(tube(rubber,[(s*.216,.99,.63),(s*.14,1.12,.68),(s*.043,1.15,.55),(s*.075,1.17,.32)],.004))
add(shaft(black,1.07,.55,-.097,.097,.036))
add(shaft(metal,1.105,.45,-.09,.09,.024))
add(box(red,(.065,1.21,.058),(.045,.066,.082),bevel=.01))
# Cylinder, crankcase, clutch and cooling fins
add(slab(black,[(.435,.07),(.48,-.097),(.725,-.1),(.8,.05),(.71,.155),(.51,.145)],.24,.88,.014,sub=1))
for s in [-1,1]:
 add(shaft(bronze,.619,.016,s*.09,s*.149,.106,36))
 add(shaft(black,.619,.016,s*.149,s*.152,.077,32))
 add(shaft(bronze,.619,.016,s*.152,s*.155,.067,32))
 for i in range(9):
  a=tau*i/9
  add(shaft(metal,.619+.09*cos(a),.016+.09*sin(a),s*.147,s*.156,.006,6))
add(rod(black,(0,.706,.065),(0,.928,.213),.084))
for i in range(8):
 add(box(metal,(0,.772+.019*i,.099+.012*i),(.175,.008,.153),rot=(.58,0,0),bevel=.003,seg=1))
add(box(bronze,(0,.951,.224),(.187,.069,.161),rot=(.58,0,0),bevel=.014))
add(tube(black,[(0,.88,.269),(0,.818,.304),(0,.725,.265)],.027))
add(rod(red,(0,.724,.265),(0,.634,.279),[.041,.058]))
# Rear shock and drive chain
add(rod(metal,(0,.386,.04),(0,.281,.402),.018))
add(tube(red,[(.043*cos(i*.45),.38-.0009*i+.043*sin(i*.45),.087+.00263*i+.012*sin(i*.45)) for i in range(110)],.006,7,res=1))
for s in [-1,1]:add(rod(gold,(-.057,0,s*.077),(-.112,.49,.03+s*.045),.006))
# Titanium pipe with weld bands and hollow slash-cut outlet
add(tube(bronze,[(.055,.94,.177),(.077,.998,.075),(.109,.912,-.118),(.141,.627,-.144),(.158,.37,-.08),(.158,.267,-.031)],.022))
def pipe(m,a,b,r):
 add(rod(m,(.158,a,.099-.49*a),(.158,b,.099-.49*b),r,24))
pipe(blue,.28,.174,[.023,.045])
pipe(metal,.183,-.113,[.043,.052])
for y in [.171,.147,-.071,-.103]:pipe(bronze,y,y-.006,.054 if y<0 else .046)
pipe(blue,-.112,-.151,[.052,.039])
pipe(rubber,-.155,-.162,.032)

# Upper and lower steering clamps, throttle cable, axle bolts.
add(shaft(metal,1.042,.583,-.097,.097,.022))
for s in (-1,1):
 add(shaft(gold,1.28,0,s*.058,s*.093,.015,6))
 add(shaft(metal,.62,.019,s*.153,s*.16,.02,8))
add(tube(black,[(.2,.97,.63),(.177,.899,.53),(.082,.785,.387),(.064,.72,.27)],.004))
add(rod(metal,(.158,.09,.064),(.082,.161,.363),.009))
# Slim drag saddle and blade tail with integrated stop lamp
for m,z0 in [(lime,-.025),(rubber,0)]:
 add(loft(m,[oval(y,z+z0,w,.045 if not z0 else .025,12,p=3) for y,z,w in [(.63,.423,.112),(.52,.431,.163),(.33,.456,.19),(.16,.475,.173),(-.08,.513,.12),(-.205,.545,.073)]],sub=1))
add(box(black,(0,-.184,.506),(.116,.055,.045),bevel=.012))
add(box(tail,(0,-.214,.507),(.099,.009,.019),bevel=.004))
add(slab(black,[(1.067,.594),(1.148,.594),(1.195,.491),(1.172,.425),(1.115,.465)],.152,.77,.013))
add(box(white,(0,1.187,.504),(.113,.023,.025),rot=(.24,0,0),bevel=.006))
add(box(black,(0,1.044,.63),(.132,.065,.07),rot=(.45,0,0),bevel=.01))
add(box(blue,(0,1.015,.651),(.103,.008,.039),rot=(.45,0,0)))
for s in [-1,1]:
 add(slab(lime,[(1.092,.585),(1.15,.575),(1.19,.494),(1.13,.518)],.008,x=s*.078))
 add(slab(black,[(.08,.45),(.48,.411),(.438,.348),(.301,.37)],.008,x=s*.094))
 add(slab(lime,[(.1,.448),(.438,.365),(.417,.386)],.005,x=s*.099))
# Race numbers on the two graphite cheek panels
for side in (-1,1):
 bpy.ops.object.text_add(location=(side*.104,.365,.398))
 o=bpy.context.object
 o.data.body='150'
 o.data.align_x='CENTER'
 o.data.align_y='CENTER'
 o.data.size=.037
 o.data.shear=.19
 o.data.materials.append(mat('Race ivory','fff3d5',.44))
 o.rotation_euler=Matrix(((0,0,side),(side,0,0),(0,1,0))).to_euler()
 bpy.ops.object.convert(target='MESH')
 add(bpy.context.object)
join('Bike',P)
export('bike_raider_drag.glb')
bpy.ops.wm.save_as_mainfile(filepath=str(HERE/'Raider-Drag.blend'))
shot('raider',2.3,(0,.64,.23),[(1,.08,.13),(.65,-1,.35)],(860,520))
