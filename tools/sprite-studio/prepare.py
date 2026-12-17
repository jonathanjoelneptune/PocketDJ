"""Bundle existing user-approved source sprite layers, preserving exact pixels."""
import re, json, base64, io, sys
from pathlib import Path
from PIL import Image, ImageChops
import numpy as np
root=Path(__file__).resolve().parents[2]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root
lib=src/'public/assets/DJ NES Pose Library'
W,H=582,652
mask=np.zeros(W*H,dtype=bool)
for s in re.search(r'APPROVED_TABLE_REGION_RLE = `([^`]+)`',(root/'src/dj/tableRegion.ts').read_text())[1].split(';'):
    a,b=(int(v,36) for v in s.split(','));mask[a:a+b]=True
mask=mask.reshape(H,W)
table=np.array(Image.open(src/'public/assets/poses/final/a8.png').convert('RGBA'))
deck=table.copy();deck[~mask]=0
def clean(file):
    a=np.array(Image.open(file).convert('RGBA'))
    a[mask & (a==table).all(axis=2)]=0
    return a
def url(a):
    f=io.BytesIO();Image.fromarray(a).save(f,format='PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(f.getvalue()).decode()
master=np.array(Image.open(lib/'Head Bob lab/a44/a44_head_shared.png').convert('RGBA'))
body=clean(lib/'Scratch Rig lab/a44/a44_body.png')
data={'deck':url(deck),'body':url(body),'head':url(master),'arms':{}}
for id in ['a44','a47','a48','a10','a4','a14']:
    data['arms'][id]={s:url(clean(lib/f'Scratch Rig lab/{id}/{id}_arm_{s}.png')) for s in ['left','right']}
# The shared head artwork and original four-key rigs are exact generated
# source assets. Register each neck against the common A44 torso collar.
registration=json.loads((root/'tools/sprite-studio/head-registration.json').read_text())
data['heads']={}
for id,spec in registration.items():
    folder=lib/'Head Bob lab'/id
    r=json.loads((folder/'head_bob_rig.json').read_text())
    data['heads'][id]={**spec,'pivot':[r['rotationPivot']['x'],r['rotationPivot']['y']],
        'keys':r['headBobFrames'],'art':'data:image/png;base64,'+base64.b64encode((folder/(id+'_head_shared.png')).read_bytes()).decode()}
(root/'tools/sprite-studio/assets.json').write_text(json.dumps(data,separators=(',',':')))
# diagnostic assets
for n,a in [('deck',deck),('body',body),('head',master)]:
    Image.fromarray(a).save('/tmp/ss-'+n+'.png')
