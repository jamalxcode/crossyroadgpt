"""Build a small diesel freight consist and bark-covered river log in Blender 4.3."""
import bpy, bmesh, os, random, math
from mathutils import Matrix, Vector
random.seed(84)
bpy.ops.wm.read_factory_settings(use_empty=True)
def start():
    global bm, col
    bm=bmesh.new()
    col=bm.verts.layers.float_color.new('Color')
def part(x,y,z,w,d,h,color,round=False):
    transform=Matrix.Translation((x,y,z)) @ Matrix.Diagonal((w,d,h,1))
    if round:
        verts=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=12,radius1=.5,radius2=.5,depth=1,matrix=transform @ Matrix.Rotation(math.pi/2,4,'X'))['verts']
    else:
        verts=bmesh.ops.create_cube(bm,size=1,matrix=transform)['verts']
    for v in verts:v[col]=(*color,1)
def export(name):
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color_index=0
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('art/'+name+'.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_materials='NONE')
    bpy.data.objects.remove(obj,do_unlink=True)
steel=(.105,.117,.137)
black=(.015,.019,.03)
gold=(1,.47,.036)
white=(.85,.84,.76)
blue=(.022,.07,.115)
start()
for k in [-1,0,1]:
    x=k*2.68
    part(x,0,.2,2.67,.69,.09,steel)
    for side in [-1,1]:
        for a in [-.99,-.76,.76,.99]:
            part(x+a,.29*side,.113,.22,.103,.22,black,True)
            part(x+a,.35*side,.113,.111,.026,.111,steel,True)
        part(x,.35*side,.224,2.58,.035,.035,gold)
    if k<1:
        c=(.54,.055,.019) if k==0 else (.025,.155,.27)
        part(x,0,.54,2.5,.64,.595,c)
        for j in range(-16,17):
            part(x+j*.073,0,.546,.039,.669,.621,tuple(i*.77 for i in c))
        for side in [-1,1]:
            for j in [-1,1]:
                part(x+1.25*side,.295*j,.552,.029,.035,.613,steel)
            part(x-.79,.34*side,.636,.46,.016,.148,white)
            for j in [-1,0,1]:part(x-.79+j*.107,.35*side,.636,.072,.013,.094,c)
    else:
        part(x-.275,0,.493,1.89,.50,.49,gold)
        part(x+.675,0,.569,.59,.665,.66,gold)
        part(x+.675,0,.766,.606,.68,.181,blue)
        part(x+.675,0,.905,.67,.724,.06,steel)
        part(x+1.078,0,.42,.316,.592,.36,gold)
        part(x+1.25,0,.477,.031,.49,.062,white)
        part(x-.27,0,.745,1.91,.52,.054,steel)
        for j in range(9):
            part(x-.99+j*.12,0,.61,.084,.518,.158,black)
        for side in [-1,1]:
            for j in range(8):part(x-1.2+j*.223,.337*side,.388,.018,.016,.3,steel)
            part(x-.42,.337*side,.539,1.599,.02,.019,white)
            part(x+.68,.347*side,.766,.038,.013,.181,steel)
export('freight')
start()
for i in range(42):
    a=math.tau*i/42
    rad=random.uniform(.231,.255)
    l=random.uniform(.96,1)
    c=random.uniform(.11,.36)
    part(0,math.sin(a)*rad,math.cos(a)*rad,l,.064,.062,(c,c*.425,c*.15))
for j in range(3):
    scale=[.475,.335,.236][j]
    mat=[(.48,.24,.075),(.29,.117,.036),(.45,.21,.07)][j]
    vs=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=20,radius1=scale/2,radius2=scale/2,depth=1+.004*j,matrix=Matrix.Rotation(math.pi/2,4,'Y'))['verts']
    for v in vs:v[col]=(*mat,1)
export('timber')
