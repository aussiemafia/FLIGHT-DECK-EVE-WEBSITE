"""Generate the Oasis civic rotunda in metres. Run in Blender background mode."""
import bpy, math, random, sys
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(305)
target=Path(sys.argv[sys.argv.index('--')+1]).resolve()
target.mkdir(parents=True,exist_ok=True)
verts=[];faces=[];indices=[];materials=[]
def mat(name,color,metal=0,rough=.55):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    materials.append(m);return len(materials)-1
ivory=mat('Porcelain ceramic',(.78,.82,.79),.22,.38);chalk=mat('Balcony lip',(.92,.90,.78),.2,.4)
slate=mat('Inlaid graphite',(.051,.082,.094),.43,.49);steel=mat('Brushed titanium',(.28,.37,.40),.68,.35)
dark=mat('Recessed basalt',(.035,.056,.075),.26);bronze=mat('Champagne anodised metal',(.51,.34,.19),.65)
aqua=mat('Horizon light',(.18,.84,1));amber=mat('Cove light',(1,.64,.25))
glass=mat('Overhead glass',(.65,.86,.95));soil=mat('Planting earth',(.075,.105,.052))
paving=[mat('Limestone '+str(i),(.57+d,.60+d,.57+d),.1,.59) for i,d in enumerate([0,.035,.055,-.025])]
wood=mat('Ironbark',(.17,.105,.059)); greens=[mat('Leaf '+str(i),c) for i,c in enumerate([(.04,.19,.085),(.11,.32,.105),(.19,.40,.12),(.30,.48,.13),(.06,.25,.19)])]
water=mat('Reflecting basin',(.034,.25,.28),.54,.18)
def patch(v,f,m):
    start=len(verts);verts.extend(v);faces.extend(tuple(start+i for i in poly) for poly in f);indices.extend([m]*len(f))
def beam(a,b,r,m,r2=None,n=8):
    a,b=Vector(a),Vector(b);d=(b-a).normalized();u=d.cross(Vector((0,0,1)))
    if u.length<.01:u=d.cross(Vector((1,0,0)))
    u.normalize();v=d.cross(u);r2=r if r2 is None else r2
    pts=[tuple(o+(u*cos(t*2*pi/n)+v*sin(t*2*pi/n))*rad) for o,rad in [(a,r),(b,r2)] for t in range(n)]
    patch(pts,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,n*2))],m)
def arc(cx,cy,inner,outer,z0,z1,a,b,m,n=32):
    # Radial section with upper and lower bevels, an enclosed back and capped ends.
    bevel=min(.09,(outer-inner)*.22,(z1-z0)*.22)
    profile=[(inner+bevel,z0),(outer-bevel,z0),(outer,z0+bevel),(outer,z1-bevel),(outer-bevel,z1),(inner+bevel,z1),(inner,z1-bevel),(inner,z0+bevel)]
    pts=[]
    for i in range(n+1):
        t=a+(b-a)*i/n
        pts.extend((cx+r*cos(t),cy+r*sin(t),z) for r,z in profile)
    f=[(i*8+j,(i+1)*8+j,(i+1)*8+(j+1)%8,i*8+(j+1)%8) for i in range(n) for j in range(8)]
    f.extend([tuple(range(8)),tuple(reversed(range(n*8,n*8+8)))]);patch(pts,f,m)
def ring(cx,cy,ri,ro,lo,hi,m,n=48):arc(cx,cy,ri,ro,lo,hi,0,2*pi,m,n)
def polar(r,t,z):return (r*cos(t),r*sin(t),z)
def tapered(cx,cy,r1,r2,z0,z1,m):beam((cx,cy,z0),(cx,cy,z1),r1,m,r2,48)
def planted_tree(cx,cy,z,size):
    # A branching crown of individually folded leaves with sunlit outer growth.
    def vp(x,y,h):return Vector((cx+x*size,cy+y*size,z+h*size))
    beam(vp(0,0,0),vp(.12,0,2.15),size*.19,wood,size*.11)
    for j in range(16):
        t=j*2.39996; reach=rng.uniform(1.1,2.15); h=rng.uniform(2.7,4.1)
        tip=vp(reach*cos(t),reach*sin(t),h);join=vp(.12,0,1.35+j*.062)
        beam(join,tip,size*.07,wood,size*.018,6)
        for k in range(6):
            mid=tip+Vector((rng.uniform(-.6,.6),rng.uniform(-.6,.6),rng.uniform(-.3,.4)))*size
            for leaf in range(18):
                ang=rng.uniform(0,2*pi);root=mid+Vector((rng.uniform(-.55,.55),rng.uniform(-.55,.55),rng.uniform(-.38,.35)))*size
                f=Vector((cos(ang),sin(ang),rng.uniform(-.2,.5)))*rng.uniform(.30,.58)*size
                w=Vector((-sin(ang),cos(ang),.13))*rng.uniform(.09,.17)*size
                patch([root,root+f*.48+w,root+f*.52+Vector((0,0,.08*size)),root+f,root+f*.48-w],[(0,1,2),(1,3,2),(2,3,4),(0,2,4)],rng.choice(greens))
# Jointed paving radiates around the central garden. The continuous subfloor sits below the joints.
tapered(0,0,36,36,-.3,-.04,slate)
for band in range(12):
    ri=max(.025,band*3);ro=ri+2.985;count=max(8,band*5)
    for j in range(count):
        start=(j+(band%2)*.5)*2*pi/count
        arc(0,0,ri,ro,-.046,0,start+.001,start+2*pi/count-.001,rng.choice(paving),max(3,42//count))
for r in [7.15,13.9,30.15]:
    ring(0,0,r,r+.07,.001,.012,bronze,128)
# Eight stacked pavilions give the concourse separate streets and framed views through their arcades.
for j in range(8):
    t=j*pi/4;cx,cy,_=polar(23,t,0)
    for level in range(3):
        lo=level*4.5;rad=[5.3,6.0,5.5][level]
        ring(cx,cy,.12,rad-.70,lo+.03,lo+.32,slate)
        ring(cx,cy,3.26,rad-.30,lo+.33,lo+.55,ivory)
        ring(cx,cy,3.26,rad,lo+3.70,lo+4.12,ivory)
        ring(cx,cy,3.26,rad-.10,lo+4.12,lo+4.39,chalk)
        ring(cx,cy,rad-.12,rad-.07,lo+4.15,lo+4.20,aqua)
        for k in range(7):
            a=t+k*2*pi/7; end=a+2*pi/7
            arc(cx,cy,3.2,3.52,lo+.3,lo+3.76,a+.08,end-.18,dark,8)
            arc(cx,cy,3.52,3.57,lo+1.04,lo+2.99,a+.15,end-.25,steel,7)
            arc(cx,cy,3.57,3.59,lo+2.89,lo+2.94,a+.16,end-.26,amber,7)
            foot=(cx+(rad-.82)*cos(a),cy+(rad-.82)*sin(a),lo+.50)
            top=(cx+(rad-.34)*cos(a),cy+(rad-.34)*sin(a),lo+3.83)
            beam(foot,top,.18,steel,.29)
            if level:
                arc(cx,cy,rad-.52,rad-.45,lo+.5,lo+1.23,a+.02,end-.025,glass,8)
                arc(cx,cy,rad-.54,rad-.42,lo+1.23,lo+1.29,a+.02,end-.025,bronze,8)
    tapered(cx,cy,4.56,4.5,13.32,13.53,soil)
    planted_tree(cx,cy,13.53,1.04)
    # Garden courts occupy alternate gaps, leaving axial boulevards through the hall.
    a=t+pi/8;gx,gy,_=polar(14.4,a,0)
    tapered(gx,gy,2.45,2.63,0,.52,ivory)
    tapered(gx,gy,2.54,2.42,.52,.65,soil)
    planted_tree(gx,gy,.64,1.09)
# The central basin is a continuous walk-around landmark with a raised rooted specimen tree.
tapered(0,0,5.7,5.85,0,.38,ivory)
tapered(0,0,5.72,5.72,.38,.43,water)
tapered(0,0,2.25,2.14,.43,1.12,soil)
ring(0,0,2.12,2.29,.76,1.14,bronze)
planted_tree(0,0,1.14,1.68)
# Seating ledges and bollards have physical feet, shoulders, light collars and flush baseplates.
for i in range(28):
    t=(i+.5)*2*pi/28;x,y,_=polar(8.1,t,0)
    tapered(x,y,.21,.23,0,.075,steel);tapered(x,y,.14,.12,.075,.61,slate)
    tapered(x,y,.127,.127,.59,.68,aqua);tapered(x,y,.15,.132,.68,.74,steel)
for i in range(8):
    a=i*pi/4+.12;b=a+.38
    arc(0,0,6.12,6.68,.08,.37,a,b,slate,10)
    arc(0,0,6.00,6.79,.37,.52,a-.015,b+.015,bronze,10)
# Two storeys of the outer gallery have end-to-end reveals and continuous walkable floors.
for i in range(32):
    a=i*2*pi/32;b=(i+1)*2*pi/32
    for z in [0,5.4,10.8]:
        arc(0,0,34.2,35.5,z,z+4.7,a+.013,b-.013,slate,5)
        arc(0,0,34.00,34.2,z+1.0,z+3.9,a+.026,b-.026,steel,5)
        arc(0,0,33.95,34.08,z+3.65,z+3.7,a+.03,b-.03,amber,5)
        arc(0,0,31,35.6,z+4.7,z+5.32,a,b,ivory,6)
        arc(0,0,30.97,31.06,z+5.03,z+5.09,a,b,aqua,6)
        beam(polar(32.1,a,z),polar(31.4,a,z+4.84),.31,ivory,.45)
# The glazed shell springs from a structural compression ring. Each triangular light has solid mullions.
ring(0,0,31.6,35.9,15.95,16.6,ivory,144)
rings=[]
for k in range(8):
    theta=(pi/2)*k/8;r=34.4*cos(theta);h=16.4+19*sin(theta)
    rings.append([polar(r,2*pi*(j+.5*(k%2))/32,h) for j in range(32)])
for k,row in enumerate(rings):
    for j,p in enumerate(row):
        q=row[(j+1)%32];beam(p,q,.095 if k else .21,ivory,n=6)
        if k==7:
            peak=(0,0,35.4);beam(p,peak,.085,steel,n=6);patch([p,q,peak],[(0,1,2)],glass)
        else:
            nxt=rings[k+1];u=nxt[j];v=nxt[(j+1)%32]
            beam(p,u,.105,ivory,n=6);beam(q,u,.075,steel,n=6)
            patch([p,q,u,v],[(0,1,2),(1,3,2)],glass)
for i in range(8):
    t=i*pi/4
    for k in range(8):
        a=k*pi/16;b=(k+1)*pi/16
        beam(polar(34.2*cos(a),t,16.4+18.8*sin(a)),polar(34.2*cos(b),t,16.4+18.8*sin(b)),.22,ivory,n=8)
mesh=bpy.data.meshes.new('Oasis civic rotunda');mesh.from_pydata(verts,[],faces);mesh.materials.clear()
for m in materials:mesh.materials.append(m)
mesh.polygons.foreach_set('material_index',indices);mesh.update()
obj=bpy.data.objects.new('Civic rotunda • architecture and planted courts',mesh);bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(target/'oasis-rotunda.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(target/'oasis-rotunda.glb'),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,export_animations=False)
