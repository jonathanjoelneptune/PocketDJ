"""Write a layered, tagged 10-pose Aseprite document from a Studio ZIP."""
import io, sys, struct, zipfile, json, zlib
from pathlib import Path
from PIL import Image
W,H=582,652
def u16(n): return struct.pack('<H',n)
def u32(n): return struct.pack('<I',n)
def st(s): b=s.encode();return u16(len(b))+b
def chunk(code,b): return u32(len(b)+6)+u16(code)+b
def layer(name,flags): return chunk(0x2004,u16(flags)+u16(0)+u16(0)+u16(W)+u16(H)+u16(0)+bytes([255])+bytes(3)+st(name))
def cel(j,im,linked=False):
    base=u16(j)+bytes(4)+bytes([255])+u16(1 if linked else 2)+bytes(7)
    return chunk(0x2005,base+(u16(0) if linked else u16(W)+u16(H)+zlib.compress(im.tobytes(),9)))
def frame(chunks):
    payload=b''.join(chunks);return u32(len(payload)+16)+u16(0xf1fa)+u16(len(chunks))+u16(600)+bytes(2)+u32(len(chunks))+payload
z=zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
poses=json.loads(z.read('poses.json'))['poses']
def read(name):return Image.open(io.BytesIO(z.read(name))).convert('RGBA')
layers=[('Legs',3),('Canonical table (locked)',1),('Torso',3),('Left sleeve + hand',3),('Right sleeve + hand',3),('Master face (locked)',1)]
tags=chunk(0x2018,u16(len(poses))+bytes(8)+b''.join(u16(i)+u16(i)+bytes(1)+u16(0)+bytes(6)+bytes([245,157,86,0])+st(p['id']+' '+p['name']) for i,p in enumerate(poses)))
frames=[]
for i,p in enumerate(poses):
    id=p['id'];parts=[read(id+'/legs.png'),read('canonical-table.png'),read(id+'/torso.png')]+[read(id+'/'+part+'-strip.png').crop((0,0,W,H)) for part in ['left','right','head']]
    assert all(im.size==(W,H) for im in parts)
    frames.append(frame((([layer(*r) for r in layers]+[tags]) if i==0 else [])+[cel(j,a,linked=i>0 and j==1) for j,a in enumerate(parts)]))
header=u32(0)+u16(0xa5e0)+u16(len(poses))+u16(W)+u16(H)+u16(32)+u32(1)+u16(600)+bytes(12)+u16(0)+bytes([1,1])+bytes(4)+u16(8)+u16(8)+bytes(84)
assert len(header)==128
out=header+b''.join(frames);out=u32(len(out))+out[4:]
Path(sys.argv[2]).write_bytes(out)
print(len(poses),'frames',len(layers),'layers',len(out),'bytes')
