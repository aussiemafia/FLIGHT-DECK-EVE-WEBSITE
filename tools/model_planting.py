import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi
random.seed(442)
bpy.ops.wm.read_factory_settings(use_empty=True)
def create(name, generator):
    verts=[]; faces=[]; colors=[]
    def patch(rows,cols,fn):
        start=len(verts)
        for j in range(rows+1):
            for i in range(cols+1):
                p,col=fn(i/cols,j/rows)
                verts.append(p); colors.append((*col,1))
        for j in range(rows):
            for i in range(cols):
                a=start+j*(cols+1)+i
                faces.append((a,a+1,a+cols+2,a+cols+1))
    def stem(a,b,r,clr):
        axis=(b-a).normalized()
        cross=axis.cross(Vector((0,0,1)))
        if cross.length<.001:cross=Vector((1,0,0))
        cross.normalize();side=axis.cross(cross)
        patch(1,5,lambda u,v:(a.lerp(b,v)+(cross*cos(u*2*pi)+side*sin(u*2*pi))*r*(1-.42*v),clr))
    def blade(root,tip,width,side,bow,clr,rows=8):
        def vertex(u,t):
            w=2*u-1
            vein=1-abs(w)
            arc=sin(pi*t)
            p=root.lerp(tip,t)+side*w*width*arc**.78
            p.z+=arc*bow+width*.24*vein*arc+abs(w)*arc*.028*sin(t*pi*6)
            light=.68+.25*t+.24*vein+.08*sin(t*pi*rows)
            return p,tuple(k*light for k in clr)
        patch(rows,4,vertex)
    generator(stem,blade)
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    attr=m.color_attributes.new(name='Leaf pigmentation',type='BYTE_COLOR',domain='POINT')
    for i,col in enumerate(colors):attr.data[i].color=col
    for p in m.polygons:p.use_smooth=True
    obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
def fern(stem,blade):
    for k in range(8):
        a=k*2.399+.13*random.random(); f=Vector((cos(a),sin(a),0));s=Vector((-sin(a),cos(a),0))
        length=.62+.45*random.random()
        def spine(t):return f*(length*t**1.32)+Vector((0,0,.08+.74*sin(t*pi*.81)))
        for j in range(12):
            t=j/12; p=spine(t);q=spine((j+1)/12);stem(p,q,.008,(.14,.24,.057))
            if j<2:continue
            for sign in (-1,1):
                width=.19*sin(pi*t)**.76+.018
                tip=p+s*sign*width+f*.096;tip.z+=.028
                blade(p,tip,.029,f,.019,(.058+.028*t,.24+.09*t,.044),5)
def bird(stem,blade):
    for k in range(9):
        a=k*2.4;f=Vector((cos(a),sin(a),0));s=Vector((-sin(a),cos(a),0))
        p=Vector((0,0,.015));base=f*(.1+.12*random.random());base.z=.44+.31*random.random()
        tip=base+f*(.40+.28*random.random());tip.z+=.33+.32*random.random()
        stem(p,base,.021,(.12,.27,.075));blade(base,tip,.13+.05*random.random(),s,.15,(.043,.235,.105),13)
        stem(base,base.lerp(tip,.82)+Vector((0,0,.085)),.006,(.20,.38,.105))
def brom(stem,blade):
    for k in range(22):
        a=k*2.4;f=Vector((cos(a),sin(a),0));s=Vector((-sin(a),cos(a),0))
        t=k/21;root=Vector((0,0,.01));tip=f*(.57-.43*t);tip.z=.19+.63*t
        col=(.071,.26,.089) if k<13 else (.53+.25*t,.075+.055*t,.033)
        blade(root,tip,.12-.055*t,s,.21-.15*t,col,9)
create('Sword fern',fern);create('Bird of paradise',bird);create('Bromeliad',brom)
for source in list(bpy.context.collection.objects):
    lod=source.copy();lod.data=source.data.copy();lod.name=source.name+' distant';lod.data.name=lod.name
    bpy.context.collection.objects.link(lod)
    mod=lod.modifiers.new('Distant silhouette','DECIMATE');mod.ratio=.19
bpy.ops.export_scene.gltf(export_apply=True,filepath=str(Path(sys.argv[sys.argv.index('--')+1]).resolve()),export_format='GLB',export_yup=True,export_normals=True,export_vertex_color='ACTIVE',export_materials='NONE')
