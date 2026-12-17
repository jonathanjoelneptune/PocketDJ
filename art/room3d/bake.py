"""Run in Blender 4.3 on DJ-NES.blend. Evaluate the live IK controls, collapse trim into
a few draw calls, and preserve the rig, facial targets and deck pivots in a standard GLB.
The artist's original .blend stays unmodified. See README in this folder.
"""
import bpy
import json
import math
import os
import struct
import numpy as np
from mathutils import Matrix as M, Vector as V, Quaternion as Q

D = bpy.data
C = bpy.context
S = C.scene
rig = next(o for o in S.objects if o.type == 'ARMATURE')
pose = rig.pose.bones
bone_names = [b.name for b in rig.data.bones if b.use_deform]
actions = [a for a in D.actions if a.name.startswith('0')]
out = dict(asset=dict(version='2.0', generator='PocketDJ | Blender rig bake'),
           scene=0, scenes=[dict(nodes=[])], nodes=[], skins=[], meshes=[], materials=[],
           animations=[], accessors=[], bufferViews=[], buffers=[])
binary = bytearray()

def add(kind, data):
    out[kind].append(data)
    return len(out[kind])-1

def acc(data, dim=3, code=5126, bounds=False):
    arr = np.array(data,dtype={5126:'<f4',5125:'<u4',5121:'u1'}[code]).reshape((-1, dim))
    view = add("bufferViews",dict(buffer=0,byteOffset=len(binary),byteLength=arr.nbytes))
    binary.extend(arr.tobytes())
    while len(binary)%4: binary.append(0)
    desc = dict(bufferView=view,componentType=code,count=len(arr),type={1:"SCALAR",3:"VEC3",4:"VEC4",16:"MAT4"}[dim])
    if bounds:desc.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
    return add("accessors",desc)

def xyz(v):return (v[0],v[2],-v[1])
def node(**kwargs):
    i=add('nodes',kwargs)
    out['scenes'][0]['nodes'].append(i)
    return i

# Store independent world-space bone tracks. All joints share the same root space,
# so crossfades are stable even when the IK pole changes.
basis=M.Rotation(-math.pi/2,4,'X')
joints=[];inv=[]
for i,name in enumerate(bone_names):
    h=V(xyz(rig.data.bones[name].head_local))
    joints.append(node(name='J'+str(i)+'_'+name.replace(' ','_'),translation=list(h)))
    inv.append(np.array(M.Translation(-h)).T)
add("skins",dict(joints=joints,inverseBindMatrices=acc(inv,16)))
out["nodes"].append(dict(name="Skeleton",children=joints))
out["scenes"][0]["nodes"]=[len(joints)]
out["skins"][0]["skeleton"]=len(joints)
binary_names=['Scratch','Standing','Thumbs','Quiet','Present','Mix']
clips=[]
def bake(name, source, frames, quiet=False):
    rig.animation_data.action=source;rig.update_tag()
    samples=[]
    for f in frames:
        S.frame_set(f)
        if quiet:
            # Sample out the beat from Head, Neck, Chest, Spine and Pelvis only.
            # The forearms still scratch to the master beat.
            for bn in ['Head','Neck','Chest','Spine','Pelvis']:
                pb=pose[bn]; mat=pb.bone.matrix_local.to_quaternion()
                e=(mat@pb.rotation_quaternion@mat.inverted()).to_euler('XYZ')
                if bn=='Pelvis':pb.location.y=-.024
                else:
                    e.x=math.radians({'Head':-2.2,'Neck':-1.7,'Chest':1.78,'Spine':1.9}[bn])
                    pb.rotation_quaternion=mat.inverted()@e.to_quaternion()@mat
            C.view_layer.update()
        sample=[]
        for bn in bone_names:
            pb=pose[bn]
            r=(basis@pb.matrix@pb.bone.matrix_local.inverted()@basis.inverted())
            _,q,sz=r.decompose()
            sample.append((xyz(pb.head),[q.x,q.y,q.z,q.w],list(sz)))
        samples.append((sample,[pose['Expression'][p] for p in ['Blink','Smile','Brow.L','Brow.R']]))
    clips.append((name,frames,samples))
    print("Baked",name,len(samples),flush=True)

for name,source in zip(binary_names[:3],actions):
    bake(name,source,range(1,98,2 if name=='Scratch' else 3))
bake('Quiet',actions[0],range(1,98,2),True)
S.frame_set(1)
rig.animation_data.action=None
for b in pose:b.matrix_basis=M.Identity(4)
for prop in ['Blink','Smile','Brow.L','Brow.R']:pose['Expression'][prop]=0.
def wrist(s,pt,q):
    b=pose['Wrist'+('.L' if s==1 else '.R')];r=b.bone.matrix_local.to_quaternion()
    b.location=r.inverted()@(V(pt)-b.bone.head_local)
    b.rotation_quaternion=r.inverted()@q@r
for s in [-1,1]:
    face=M(((0,s,0),(0,0,-1),(-s,0,0))).to_quaternion()
    wrist(s,(s*.835,-1.082,3.396),Q((0,0,1),s*.36)@face)
pose['Expression']['Smile']=.63
bake('Present',None,[1,25])
for b in pose:b.matrix_basis=M.Identity(4)
pose['Expression']['Smile']=.32
wrist(1,(.344,-.78,2.877),Q((0,0,1),-.18))
bake('Mix',None,[1,25])

# Resting phone and headphone-check gestures. Bake the same IK rig and keep
# the handset as a separately lit prop in the browser.
def turn(name,q):
    b=pose[name];r=b.bone.matrix_local.to_quaternion()
    b.rotation_quaternion=r.inverted()@q@r
def move(name,p):
    b=pose[name];r=b.bone.matrix_local.to_quaternion()
    b.location=r.inverted()@V(p)

for b in pose:b.matrix_basis=M.Identity(4)
pose['Expression']['Smile']=.07
pose['Expression']['Blink']=.36
turn("Head",Q((1,0,0),.269)@Q((0,0,1),.064))
turn("Neck",Q((1,0,0),.074))
move("Elbow.R",(-.06,.54,-.74))
move("Elbow.L",(.12,.29,-.62))
face=M(((0,-1,0),(0,0,-1),(1,0,0))).to_quaternion()
wrist(-1,(-.432,-1.194,3.012),Q((1,0,0),-.26)@Q((0,1,0),-.363)@Q((0,0,1),-.401)@face)
wrist(1,(.647,-.918,2.964),Q((0,0,1),-.12)@Q((1,0,0),.08))
bake('Phone',None,[1,25])

for b in pose:b.matrix_basis=M.Identity(4)
pose['Expression']['Blink']=.75
pose['Expression']['Smile']=.36
turn("Head",Q((0,1,0),.048))
move("Elbow.L",(.12,-.55,-.181))
ear=M(((0,0,1),(-1,0,0),(0,-1,0))).to_quaternion()
wrist(1,(1.089,-.148,4.267),Q((1,0,0),-.174)@ear)
bake('Monitor',None,[1,25])

for b in pose:b.matrix_basis=M.Identity(4)
pose['Expression']['Smile']=0.
rig.data.pose_position='REST'
# Extra subdivision is only useful for close-up studio renders.
for o in S.objects:
    if o.type!='MESH':continue
    for m in o.modifiers:
        if m.type=='SUBSURF':
            m.levels=1 if (m.levels>1 or o.name.startswith(('Brow','Palm','Upper lid','Lower lip','Thumb','Moustache','Hood '))) else 0
        if m.type=='BEVEL':m.segments=2 if m.width>.014 else 1
C.view_layer.update()
face_keys=['Blink','Smile','Brow.L','Brow.R']
char=next(c for c in D.collections if c.name.startswith('02 '))
booth=next(c for c in D.collections if c.name.startswith('03 '))
morphs={}
for o in char.all_objects:
    if o.type=='MESH' and o.data.shape_keys:morphs[o.name]=[]
for prop in face_keys:
    pose['Expression'][prop]=1.;rig.update_tag();C.view_layer.update()
    deps=C.evaluated_depsgraph_get()
    for name in morphs:
        o=D.objects[name].evaluated_get(deps)
        morphs[name].append([V(xyz(o.matrix_world@v.co)) for v in o.data.vertices])
    pose['Expression'][prop]=0.
rig.update_tag();C.view_layer.update()
deps=C.evaluated_depsgraph_get()
bins={}
for collection in [char,booth]:
    for o in collection.all_objects:
        if o.type!='MESH':continue
        animated=collection==char
        part=('Features' if o.name in morphs else 'DJ') if animated else ('Booth' if not o.parent else ('DeckA' if o.parent.location.x<0 else 'DeckB'))
        data=bins.setdefault(part,dict(pos=[],n=[],rgb=[],idx=[],w=[],j=[],d=[[],[],[],[]]))
        ev=o.evaluated_get(deps);me=ev.data;world=ev.matrix_world
        if part.startswith('Deck'):world=ev.parent.matrix_world.inverted()@world
        rot=world.to_3x3().inverted().transposed()
        rigid=bone_names.index(o.parent_bone) if o.parent_type=='BONE' else None
        group_map={vg.index:bone_names.index(vg.name) for vg in o.vertex_groups if vg.name in bone_names}
        # Keep hard normals at case edges, smooth the organic surfaces.
        remap={}
        for tri in me.loop_triangles:
            ma=me.materials[tri.material_index]
            color=ma.diffuse_color[:3]
            for i in tri.vertices:
                v=me.vertices[i]
                normal=v.normal if tri.use_smooth else tri.normal
                k=(i,tri.material_index,None if tri.use_smooth else tuple(round(c,3) for c in normal))
                if k not in remap:
                    remap[k]=len(data['pos'])
                    pos=xyz(world@v.co)
                    data['pos'].append(pos)
                    data['n'].append(xyz((rot@normal).normalized()))
                    data['rgb'].append(color)
                    if part=='Features':
                        for j in range(4):data['d'][j].append(morphs[o.name][j][i]-V(pos))
                    if animated:
                        influences=[(1,rigid)] if rigid is not None else sorted([(g.weight,group_map[g.group]) for g in v.groups if g.group in group_map],reverse=True)[:4]
                        assert influences, o.name
                        tot=sum(w for w,_ in influences)
                        influences+=[(0,0)]*(4-len(influences))
                        data['w'].append([w/tot for w,_ in influences])
                        data['j'].append([j for _,j in influences])
                data['idx'].append(remap[k])

for part,a in bins.items():
    skinned=part in ('Features','DJ')
    mat=add('materials',dict(name=part,doubleSided=True,pbrMetallicRoughness=dict(
        metallicFactor=.04 if skinned else .35,roughnessFactor=.73 if skinned else .37)))
    attrs=dict(POSITION=acc(a['pos'],bounds=True),NORMAL=acc(a['n']),COLOR_0=acc(a['rgb']))
    if skinned:attrs.update(JOINTS_0=acc(a['j'],4,5121),WEIGHTS_0=acc(a['w'],4))
    prim=dict(attributes=attrs,indices=acc(a['idx'],1,5125),material=mat)
    mesh=dict(name=part,primitives=[prim])
    if part=='Features':
        prim['targets']=[dict(POSITION=acc(t,bounds=True)) for t in a['d']]
        mesh.update(weights=[0.,0.,0.,0.],extras={'targetNames':face_keys})
    n=node(name=part,mesh=add('meshes',mesh))
    if skinned:out['nodes'][n]['skin']=0
    if part=='Features':features=n
    if part.startswith('Deck'):out['nodes'][n]['translation']=[-1.329 if part=='DeckA' else 1.329,2.58,1.26]
    print(part,len(a['pos']),len(a['idx'])//3,flush=True)

for name,frames,samples in clips:
    anim=dict(name=name,channels=[],samplers=[])
    time=acc([(f-1)/24 for f in frames],1,bounds=True)
    def channel(node,path,values,dim):
        if path=='rotation':
            for j in range(1,len(values)):
                if np.dot(values[j],values[j-1])<0:values[j]=[-v for v in values[j]]
        sampler=dict(input=time,output=acc(values,dim),interpolation='LINEAR')
        anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=node,path=path)))
        anim['samplers'].append(sampler)
    for i,bn in enumerate(bone_names):
        for j,path in enumerate(['translation','rotation','scale']):
            channel(joints[i],path,[s[0][i][j] for s in samples],4 if j==1 else 3)
    channel(features,'weights',[s[1] for s in samples],1)
    add('animations',anim)

out['buffers'].append(dict(byteLength=len(binary)))
header=json.dumps(out,separators=(',',':')).encode('utf-8')
header+=b' '*(-len(header)%4)
with open('nes-raw.glb','wb') as fp:
    fp.write(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(binary),len(header),b'JSON'))
    fp.write(header)
    fp.write(struct.pack('<I4s',len(binary),b'BIN\0'))
    fp.write(binary)

