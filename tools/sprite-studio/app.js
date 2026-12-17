const $=id=>document.getElementById(id);
let poses=clone(PRESETS),baselines=clone(PRESETS),index=0,side='left',playing=false,frame=0,amp=12,timer=0,started=0,startFrame=0,assetRevision=0,drag=null,thumbs=[],dirty=new Set(),overrides={};
const current=()=>poses[index];
let previewSignature='',previewCache=new Map();
const status=(s,bad=false)=>{$('status').textContent=s;$('status').classList.toggle('bad',bad)};
function setVal(id,v){$(id).value=v;if($(id+'Val'))$(id+'Val').textContent=v+(['angle','amp'].includes(id)?'°':id==='bpm'?' BPM':id==='amount'?'%':' px')}
function sync(){
 const p=current(),a=p[side];$('poseTitle').textContent=p.id+' · '+p.name;$('desc').textContent=p.desc;$('edited').textContent=dirty.has(index)?'Edited':'Preset';
 $('poseName').value=p.name;$('head').value=headId(p);$('headInfo').textContent='Original '+headId(p).toUpperCase()+' · collar registered';$('left').setAttribute('aria-pressed',side==='left');$('right').setAttribute('aria-pressed',side==='right');$('source').value=a.src;$('target').value=a.target;
 $('action').replaceChildren(...ACTIONS[a.target].map(key=>new Option(ACTION_NAMES[key],key)));$('action').value=actionFor(a);
 $('amount').disabled=!['knob','tap','fader'].includes(actionFor(a));setVal('amount',a.amount??100);
 for(let [k,v] of Object.entries({cx:a.contact[0],cy:a.contact[1],ex:a.elbow[0],ey:a.elbow[1],angle:a.angle,shiftX:p.shift[0],shiftY:p.shift[1],stance:p.stance,nod:p.nod,amp,bpm:+$('bpm').value}))setVal(k,Math.round(v));
 }
function guides(g,rigs){
 for(let d of Object.values(DECKS)){
  g.strokeStyle='#c9b2efcd';g.lineWidth=1.2;g.setLineDash([4,3]);g.beginPath();g.ellipse(d.x,d.y,d.rx,d.ry,0,0,Math.PI*2);g.stroke();g.setLineDash([]);
  g.beginPath();g.moveTo(d.x-5,d.y);g.lineTo(d.x+5,d.y);g.moveTo(d.x,d.y-5);g.lineTo(d.x,d.y+5);g.stroke();
 }
 for(let r of Object.values(rigs))if(MIXER_ZONES[r.target]){
  g.strokeStyle='#c9b2efcf';g.lineWidth=1.1;g.setLineDash([2,2]);g.beginPath();g.ellipse(r.anchor[0],r.anchor[1],6,4,0,0,Math.PI*2);g.stroke();g.setLineDash([]);
 }
 for(let [s,r] of Object.entries(rigs)){
  const color=s==='left'?'#ffbf7e':'#83deca';g.strokeStyle=color;g.fillStyle=color;g.lineWidth=s===side?2:1.2;g.beginPath();[r.shoulder,r.elbow,r.wrist,r.point].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke();
  for(let [key,q] of Object.entries({shoulder:r.shoulder,elbow:r.elbow,wrist:r.wrist,contact:r.point})){
    g.beginPath();g.arc(...q,key==='contact'?6:key==='elbow'?5:3,0,Math.PI*2);g.fill();g.strokeStyle='#17171c';g.stroke();g.strokeStyle=color;
  }
 }
}
const keyNames={scratch:['Rest','Forward','Return','Reverse'],knob:['Rest','Turn +','Return','Turn −'],tap:['Rest','Lift','Tap','Recover'],fader:['Rest','Slide up','Return','Slide down'],hold:['Rest','Hold','Hold','Hold']};
function check(p,rigs,layer,healths,headHealth){
 let rows=[];
 for(let [s,r] of Object.entries(rigs)){
  const d=DECKS[r.target],q=r.point,dist=d?Math.hypot((q[0]-d.x)/d.rx,(q[1]-d.y)/d.ry):null,
   health=healths[s];
  const inRange=contactIntegrity(r);
  rows.push('<div class="'+(inRange?'ok':'bad')+'">'+s.toUpperCase()+' · '+ACTION_NAMES[r.action]+' · '+(inRange?(dist===null?'contact aligned':'on platter · '+Math.round(dist*100)+'% radius'):'outside target')+'</div>');
  rows.push('<div class="'+(health.pass?'ok':'bad')+'">'+(health.pass?'✓ Sleeve intact · '+Math.round(health.minCoverage*100)+'% interior coverage':'✕ '+health.faults.join(' · '))+'</div>');
  rows.push('<div class="'+(health.ratio>.63&&health.ratio<1.6?'muted':'warn')+'">Shoulder / cuff '+(health.overlap>=80&&health.handConnected?'connected':'inspect')+' · reach '+Math.round(health.ratio*100)+'%</div>');
 }
 rows.push('<div class="'+(headHealth.pass?'ok':'bad')+'">'+(headHealth.pass?'✓ Head attached · '+Math.round(headHealth.neckCoverage*100)+'% collar coverage':'✕ Head: '+headHealth.faults.join(' · '))+'</div>');
 $('checks').innerHTML=rows.join('');
}
// A phone should not remesh the sleeves and flood-fill each arm ten
// times a second. Cache the actual four key combinations and their pixel
// integrity readbacks; draw the canvas and moving record marker cheaply.
function previewParts(p,kl,kr,kh){
 const signature=JSON.stringify([p,amp,assetRevision]);if(signature!==previewSignature){previewSignature=signature;previewCache.clear()}
 const key=[kl,kr,kh].join('/');let r=previewCache.get(key);
 if(!r){
  r=renderLayers(p,kl,kr,kh,amp);
  r.healths=Object.fromEntries(['left','right'].map(s=>[s,armIntegrity(r.layer[s],r.layer.torso,r.rigs[s],assets.arms[p[s].src][s])]));
  r.headHealth=headIntegrity(r.layer,p,r.headRig);
  if(previewCache.size>=8)previewCache.delete(previewCache.keys().next().value);
  previewCache.set(key,r);
 }
 return r;
}
function draw(){
 const p=current(),h=$('headbob').checked?frame:0,
  key=s=>actionFor(p[s])==='scratch'?($('scratching').checked?frame:0):($('mixing').checked?frame:0);
 const {layer,rigs,healths,headHealth}=previewParts(p,key('left'),key('right'),h);
 const g=ctx($('preview'));g.clearRect(0,0,W,H);
 g.drawImage(layer.legs,0,0);if($('deck').checked)g.drawImage(assets.deck,0,0);
 g.drawImage(layer.torso,0,0);
 if($('deck').checked&&playing)drawVinyl(g,rigs,performance.now()/900,$('scratching').checked);
 g.drawImage(layer.left,0,0);g.drawImage(layer.right,0,0);g.drawImage(layer.head,0,0);
 if($('guides').checked)guides(g,rigs);check(p,rigs,layer,healths,headHealth);
 const names=keyNames[actionFor(p[side])];$('frameText').textContent=names[frame]+' · '+(frame+1)+'/4';
 document.querySelectorAll('#keys button').forEach((b,i)=>{b.textContent=names[i];b.setAttribute('aria-pressed',i===frame)});
 return rigs;
}
function thumb(i){
 const g=ctx(thumbs[i]);g.clearRect(0,0,160,160);
 let c=composite(poses[i]).canvas;g.drawImage(c,88,60,416,390,0,0,160,150);
}
function choose(i){
 index=i;frame=0;pause();document.querySelectorAll('.pose').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));sync();draw();
}
function update(fn,thumbnail=true){fn(current(),current()[side]);dirty.add(index);sync();draw();if(thumbnail)thumb(index)}
function pause(){
 playing=false;clearTimeout(timer);timer=0;$('play').textContent='▶ Play';$('play').setAttribute('aria-pressed','false');
}
function loop(){
 if(!playing)return;
 try{
  const elapsed=Math.max(0,performance.now()-started),quarter=60000/Math.max(1,+$('bpm').value)/2;
  frame=(startFrame+Math.floor(elapsed/quarter))%4;draw();
  // Timer-based clock remains independent of requestAnimationFrame, which
  // is often throttled in mobile HTML viewers. The clock skips missed keys
  // rather than queueing work; the visible art itself is cached.
  timer=setTimeout(loop,Math.min(50,Math.max(8,quarter-elapsed%quarter)));
 }catch(err){pause();status('Preview playback failed: '+err.message,true)}
}
function play(){
 if(playing){pause();draw();status('Preview paused.');return}
 // Advance immediately so the tap visibly starts an actual movement.
 playing=true;started=performance.now();startFrame=(frame+1)%4;frame=startFrame;
 $('play').textContent='Ⅱ Pause';$('play').setAttribute('aria-pressed','true');status('Playing at '+$('bpm').value+' BPM.');
 loop();
}
function buildLibrary(){
 $('poses').replaceChildren();thumbs=[];
 for(let [i,p] of poses.entries()){
  let b=document.createElement('button');b.className='pose';b.innerHTML='<canvas width="160" height="160"></canvas><div><small></small><strong></strong></div>';
  b.querySelector('small').textContent=p.id;b.querySelector('strong').textContent=p.name;
  $('poses').append(b);thumbs.push(b.querySelector('canvas'));b.addEventListener('click',()=>choose(i));thumb(i)
 }
 $('all').textContent='Export all '+poses.length+' (.zip)';
}
function init(){
 buildLibrary();
 $('duplicate').onclick=()=>{if(poses.length>=128){status('Project limit: 128 poses.',true);return}let p=clone(current()),i=1;while(poses.some(p=>p.id==='P'+String(i).padStart(2,'0')))i++;p.id='P'+String(i).padStart(2,'0');p.name=(p.name+' copy').slice(0,60);poses.push(p);baselines.push(clone(p));buildLibrary();choose(poses.length-1);$('poseName').focus();$('poseName').select();status('Created '+p.id+'. Edit its name and silhouette.')};
 $('poseName').onchange=()=>{let name=$('poseName').value.trim().slice(0,60);if(!name){sync();return}update(p=>p.name=name,false);$('poses').children[index].querySelector('strong').textContent=name};
 for(let id of Object.keys(CAL))$('source').add(new Option(id.toUpperCase(),id));
 for(let [id,h] of Object.entries(assets.heads))$('head').add(new Option(id.toUpperCase()+' · '+h.label,id));
 $('head').onchange=()=>update(p=>p.head=$('head').value);
 $('nextHead').onclick=()=>update(p=>{const ids=Object.keys(assets.heads);p.head=ids[(ids.indexOf(headId(p))+1)%ids.length]});
 $('checkHeads').onclick=()=>{try{const results=headCompatibility(current(),null,amp),failed=Object.entries(results).filter(([id,h])=>!h.pass).map(([id])=>id.toUpperCase()),count=Object.keys(results).length;
  $('headInfo').textContent=(count-failed.length)+'/'+count+' head rigs compatible';status(failed.length?'Inspect head variants: '+failed.join(', '):'Every head passed all four keys for this pose.',failed.length>0)
 }catch(err){status(err.message,true)}};
 for(let [key,label] of Object.entries({left:'Left platter',right:'Right platter',mixer:'Mixer fader',eq:'EQ knob',pad:'Cue / button',brace:'Table brace',free:'Free hand'}))$('target').add(new Option(label,key));
 for(let [i,name] of ['Rest','Forward','Return','Reverse'].entries()){let b=document.createElement('button');b.textContent=name;b.onclick=()=>{pause();frame=i;draw()};$('keys').append(b)}
 for(let s of ['left','right'])$(s).onclick=()=>{side=s;sync();draw()};
 $('source').onchange=()=>update((p,a)=>a.src=$('source').value);
 $('target').onchange=()=>update((p,a)=>{a.target=$('target').value;a.contact=TARGETS[a.target].slice();a.action=ACTIONS[a.target][0]});
 $('action').onchange=()=>update((p,a)=>a.action=$('action').value);$('amount').oninput=()=>update((p,a)=>a.amount=+$('amount').value);
 for(let [id,key,axis,lo,hi] of [['cx','contact',0,100,490],['cy','contact',1,320,448],['ex','elbow',0,105,495],['ey','elbow',1,245,335]])$(id).onchange=()=>update((p,a)=>a[key][axis]=clamp(Math.round(+$(id).value),lo,hi));
 for(let id of ['angle','stance','nod','shiftX','shiftY'])$(id).oninput=()=>update((p,a)=>{let v=+$(id).value;if(id==='angle')a.angle=v;else if(id==='shiftX'||id==='shiftY')p.shift[id==='shiftX'?0:1]=v;else p[id]=v});
 $('amp').oninput=()=>{amp=+$('amp').value;setVal('amp',amp);draw()};$('bpm').oninput=()=>{setVal('bpm',+$('bpm').value);if(playing){started=performance.now();startFrame=frame;status('Playing at '+$('bpm').value+' BPM.')}};
 for(let id of ['guides','deck','scratching','mixing','headbob'])$(id).onchange=draw;
 $('play').onclick=play;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&playing){clearTimeout(timer);loop()}});$('reset').onclick=()=>{poses[index]=clone(baselines[index]);dirty.delete(index);buildLibrary();choose(index);status('Preset restored.')};
 $('preview').onpointerdown=e=>{
  if(!$('guides').checked)return;
  pause();frame=0;let rigs=draw(),point=loc(e),nearest=null,distance=18;
  for(let [s,r] of Object.entries(rigs))for(let [key,pos] of [['contact',r.point],['elbow',r.elbow]]){
   let d=Math.hypot(point[0]-pos[0],point[1]-pos[1]);if(d<distance){distance=d;nearest={side:s,key}}
  }
  if(nearest){drag=nearest;side=drag.side;$('preview').setPointerCapture(e.pointerId);sync();draw()}
 };
 $('preview').onpointermove=e=>{if(!drag)return;let q=loc(e);update((p,a)=>{a[drag.key]=drag.key==='contact'?[clamp(q[0],100,490),clamp(q[1],320,448)]:[clamp(q[0],105,495),clamp(q[1],245,335)]},false)};
 const stop=()=>{if(drag){drag=null;thumb(index)}};$('preview').onpointerup=stop;$('preview').onpointercancel=stop;
 $('importArm').onchange=async e=>{try{let file=e.target.files[0];if(!file)return;let uri=await fileData(file),im=await image(uri);if(im.width!==W||im.height!==H)throw Error('Use a 582 × 652 PNG.');let id=current()[side].src;assets.arms[id][side]=im;assetRevision++;overrides[id+'/'+side]=uri;poses.forEach((p,i)=>{if(p[side].src===id)thumb(i)});draw();status('Source replaced for all poses using it.')}catch(err){status(err.message,true)}e.target.value=''};
 $('restoreArm').onclick=async()=>{let id=current()[side].src;assets.arms[id][side]=await image(DATA.arms[id][side]);assetRevision++;delete overrides[id+'/'+side];poses.forEach((p,i)=>thumb(i));draw();status('Original source restored.')};
 $('png').onclick=async()=>{try{let p=current(),r=composite(p,0,0,0,{deck:$('deck').checked});for(let s of ['left','right']){
  const h=armIntegrity(r.layer[s],r.layer.torso,r.rigs[s],assets.arms[p[s].src][s]);if(!h.pass)throw Error(p.id+' '+s+': '+h.faults.join('; ')+' — correct before export.')
 }let h=headIntegrity(r.layer,p,r.headRig);if(!h.pass)throw Error(p.id+' head: '+h.faults.join('; ')+' — correct before export.');download(await png(r.canvas),p.id+'-base.png');status('Base PNG exported.')}catch(err){status(err.message,true)}};
 $('project').onclick=()=>download(new Blob([JSON.stringify({schema:'pocketdj-sprite-studio.v4',poses,overrides,amp},null,2)],{type:'application/json'}),'PocketDJ-Sprite-Project.json');
 $('load').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;let d=JSON.parse(await f.text());if(!['pocketdj-sprite-studio.v2','pocketdj-sprite-studio.v3','pocketdj-sprite-studio.v4'].includes(d.schema)||!Array.isArray(d.poses)||d.poses.length<1||d.poses.length>128||!d.poses.every(valid)||new Set(d.poses.map(p=>p.id)).size!==d.poses.length)throw Error('Invalid Sprite Studio project.');let next={};for(let [id,v] of Object.entries(d.overrides||{})){let [src,s]=id.split('/');if(!CAL[src]?.[s]||typeof v!=='string'||!v.startsWith('data:image/png;base64,'))throw Error('Invalid replacement source.');let im=await image(v);if(im.width!==W||im.height!==H)throw Error('Incorrect replacement dimensions.');next[id]=im}
  for(let [id,sides] of Object.entries(DATA.arms))for(let s of ['left','right'])assets.arms[id][s]=next[id+'/'+s]||await image(sides[s]);
  overrides=d.overrides||{};assetRevision++;poses=clone(d.poses);for(let p of poses)p.head=headId(p);
  if(d.schema==='pocketdj-sprite-studio.v2')for(let p of poses)for(let s of ['left','right']){
   let a=p[s];if(a.target==='mixer'&&a.contact[1]<424)a.target='eq';
   a.action=actionFor(a);a.amount=Number.isFinite(a.amount)?a.amount:100;
  }
  baselines=poses.map(p=>clone(PRESETS.find(x=>x.id===p.id)||p));amp=clamp(Number(d.amp)||0,0,24);dirty=new Set(poses.map((_,i)=>i));buildLibrary();choose(0);status('Project loaded.')
 }catch(err){status(err.message,true)}e.target.value=''};
 $('pack').onclick=()=>exportPack([current()],current().id+'-Pose-Kit.zip');
 $('all').onclick=()=>exportPack(poses,poses.length===10?'PocketDJ-Ten-Pose-Kit.zip':'PocketDJ-'+poses.length+'-Pose-Kit.zip');
 choose(0);status('10 poses · 12 interchangeable heads ready.');
}
function loc(e){let r=$('preview').getBoundingClientRect();return [Math.round((e.clientX-r.left)*W/r.width),Math.round((e.clientY-r.top)*H/r.height)]}
function fileData(file){return new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)})}
function png(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'))}
function download(blob,name){let link=document.createElement('a');let u=URL.createObjectURL(blob);link.href=u;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(u),15000)}
// Plain ZIP with CRC32. PNGs are already compressed, no external dependency.
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc=b=>{let c=0xffffffff;for(let v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
async function zip(files){let parts=[],records=[],offset=0,size=0;for(let [name,blob] of Object.entries(files)){let n=new TextEncoder().encode(name),b=new Uint8Array(await blob.arrayBuffer()),c=crc(b),l=new Uint8Array(30+n.length),v=new DataView(l.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);l.set(n,30);parts.push(l,b);
 let d=new Uint8Array(46+n.length),dv=new DataView(d.buffer);dv.setUint32(0,0x02014b50,true);dv.setUint16(4,20,true);dv.setUint16(6,20,true);dv.setUint16(8,0x800,true);dv.setUint32(16,c,true);dv.setUint32(20,b.length,true);dv.setUint32(24,b.length,true);dv.setUint16(28,n.length,true);dv.setUint32(42,offset,true);d.set(n,46);records.push(d);offset+=l.length+b.length;size+=d.length}
 let end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,records.length,true);v.setUint16(10,records.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...parts,...records,end],{type:'application/zip'})}
function jsonBlob(d){return new Blob([JSON.stringify(d,null,2)],{type:'application/json'})}
async function poseFiles(p,travel=12){
 let files={},base=composite(p,0,0,0,{amp:travel}),noDeck=composite(p,0,0,0,{deck:false,amp:travel});
 let frames=[],integrity={left:[],right:[],head:[]};
 for(let i=0;i<4;i++){
  const rendered=renderLayers(p,i,i,i,travel);frames.push(rendered);
  for(let side of ['left','right']){
   const health=armIntegrity(rendered.layer[side],rendered.layer.torso,rendered.rigs[side],assets.arms[p[side].src][side]);integrity[side].push(health);
   if(!health.pass)throw Error(p.id+' '+side+' key '+(i+1)+': '+health.faults.join('; ')+' — correct before export.');
  }
  
 }
 const compatible=headCompatibility(p,frames,travel);integrity.head=compatible[headId(p)].keys;
 for(let [i,h] of integrity.head.entries())if(!h.pass)throw Error(p.id+' head key '+(i+1)+': '+h.faults.join('; ')+' — correct before export.');
 files[p.id+'/base.png']=await png(noDeck.canvas);files[p.id+'/preview.png']=await png(base.canvas);
 for(let part of ['legs','torso'])files[p.id+'/'+part+'.png']=await png(base.layer[part]);
 for(let part of ['left','right','head']){
  let strip=document.createElement('canvas');strip.width=W*4;strip.height=H;let g=ctx(strip);
  for(let i=0;i<4;i++)g.drawImage(frames[i].layer[part],i*W,0);
  files[p.id+'/'+part+'-strip.png']=await png(strip);
 }
 files[p.id+'/rig.json']=jsonBlob({schema:'pocketdj-pose-strip.v3',pose:p,canvas:{width:W,height:H},strip:{width:W*4,height:H,frames:4,frameOrder:['rest','action-a','return-or-press','action-b']},renderOrder:['legs','canonical table','torso','left','right','head'],scratchDegrees:travel,headPivot:[295+p.shift[0],216+p.shift[1]],headVariant:headId(p),headKeys:frames.map(f=>f.headRig),headCompatibility:Object.fromEntries(Object.entries(compatible).map(([id,h])=>[id,{pass:h.pass,faults:[...new Set(h.keys.flatMap(x=>x.faults))]}])),deckGeometry:DECKS,mixerZones:MIXER_ZONES,gestureActions:Object.fromEntries(['left','right'].map(s=>[s,actionFor(p[s])])),integrity,keys:Object.fromEntries(['left','right'].map(s=>[s,[0,1,2,3].map(i=>solve(p,s,i,travel))]))});
 return files;
}
async function headLibraryFiles(){
 const files={},meta={schema:'pocketdj-head-library.v1',canvas:{width:W,height:H},canonicalTorsoShift:[0,0],nativeNod:2,commonPivot:HEAD_PIVOT,render:'Draw the selected normalized head strip cell translated by the body pose shift. Or use original-art PNG with head registration and source rig keys for custom nod strength.',heads:{}};
 for(let [id,h] of Object.entries(assets.heads)){
  const strip=document.createElement('canvas');strip.width=W*4;strip.height=H;const g=ctx(strip),
   p={head:id,shift:[0,0],nod:2},keys=[];
  for(let k=0;k<4;k++){const r=drawHead(p,k);g.drawImage(r.canvas,k*W,0);keys.push(r.rig)}
  files['head-library/'+id+'-strip.png']=await png(strip);
  // Keep the original approved pixel art itself available without
  // re-encoding it, so the rest pose is reproducible exactly.
  files['head-library/'+id+'-original.png']=new Blob([Uint8Array.from(atob(DATA.heads[id].art.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/png'});
  meta.heads[id]={label:h.label,registration:h.offset,sourcePivot:h.pivot,originalKeys:h.keys,normalizedKeys:keys};
 }
 files['head-library/head-rigs.json']=jsonBlob(meta);return files;
}
async function packBlob(list,travel=12,progress=()=>{}){
 let files={'README.txt':new Blob(['PocketDJ Sprite Studio v4\nNative RGBA 582 × 652. Each pose has a transparent base, preview with canonical turntable table, independent legs and torso, and left/right/head strips with four 582 × 652 cells each. Render in order: legs, table, torso, left, right, head. Choose left, right and head frame independently. Use rig.json for exact targets, independent gesture types, record angles, mixer control values and per-frame integrity results. All exported sleeves and selected heads passed the rendered-pixel checks. Shared head-library contains 12 original approved head PNGs and canonical native-nod strips; add the body pose shift when swapping a head. The default head strips remain pose-specific. The strip format needs a runtime adapter before using it with PocketDJ. All artwork is retargeted from existing approved pixel sources.\n']), 'poses.json':jsonBlob({schema:'pocketdj-sprite-studio.v4',poses:list,amp:travel,overrides})};let table=cn();ctx(table).drawImage(assets.deck,0,0);files['canonical-table.png']=await png(table);
 for(let [i,p] of list.entries()){progress(i+1,list.length);Object.assign(files,await poseFiles(p,travel))}
 Object.assign(files,await headLibraryFiles());return zip(files);
}
async function exportPack(list,name){pause();$('pack').disabled=$('all').disabled=true;try{let blob=await packBlob(clone(list),amp,(i,n)=>status('Rendering '+i+' / '+n+'…'));download(blob,name);status('Exported '+list.length+' pose kit'+(list.length===1?'':'s')+'.')}catch(e){status(e.message,true)}finally{$('pack').disabled=$('all').disabled=false}}
window.SpriteStudio={presets:PRESETS,composite,renderLayers,solve,armIntegrity,headIntegrity,headCompatibility,headRig,drawHead,headId,contactIntegrity,actionFor,packBlob,poseFiles,valid,DECKS,MIXER_ZONES,assets,initAssets,ready:initAssets(DATA).then(init).catch(e=>{status(e.message,true);throw e})};
