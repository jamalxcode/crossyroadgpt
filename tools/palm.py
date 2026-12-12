"""Blender 4.3 background script. Run from the project root."""
import bpy, math, random, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(31)
v, faces, colors = [],[],[]
def quad(points, rgb):
    n=len(v)
    v.extend(points)
    faces.append([n,n+1,n+2,n+3])
    colors.extend([(*rgb,1)]*4)
def ring(j,k):
    h=3*j/27
    radius=(.09+.082*(1-j/27)**4)*(.88 if j%2 else 1)
    a=k*math.tau/8
    return Vector((.04*h*h+radius*math.cos(a),radius*math.sin(a),h))
for j in range(27):
    for k in range(8):
        quad([ring(j,k),ring(j,k+1),ring(j+1,k+1),ring(j+1,k)],(.23,.117,.055) if j%2 else (.12,.058,.044))
for j in range(15):
    a=j*2.4
    d=Vector((math.cos(a),math.sin(a),0))
    p=Vector((-d.y,d.x,0))
    z=Vector((0,0,1))
    reach=1.3-j*.045
    base=Vector((.36,0,3))
    def at(t):
        return base+d*reach*t+z*(1.48*t-(2.45-j*.14)*t*t)
    for k in range(13):
        t=k/13
        b=at(t)
        c=at(t+.08)
        quad([b-p*.018,c-p*.014,c+p*.014,b+p*.018],(.195,.27,.052))
        for side in [-1,1]:
            reach2=.28*(.43+math.sin(math.pi*t))*(1-.6*t)*random.uniform(.85,1.1)
            offset=(p*side+d*(.32+t)-z*.59)*reach2
            quad([b,c,c+offset*.79,b+offset],(.035+j*.005,random.uniform(.13,.35),.058))
mesh=bpy.data.meshes.new('Coconut palm')
mesh.from_pydata(v,[],faces)
attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(colors):attr.data[i].color=c
obj=bpy.data.objects.new('Marina palm',mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/palm.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_materials='NONE')
