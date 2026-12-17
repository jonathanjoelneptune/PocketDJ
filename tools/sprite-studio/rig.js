/* PocketDJ Sprite Studio: original pixel layers, complete articulated sleeve skinning,
 * independent rigid hands, exact hardware targets, integer sprite canvas. */
const W=582,H=652;
const DECKS={left:{x:170,y:399,rx:55,ry:28},right:{x:425,y:397,rx:55,ry:28}};
const TARGETS={left:[170,399],right:[425,397],mixer:[305,432],eq:[323,400],pad:[246,412],brace:[302,441],free:[290,337]};
// Coordinates are native A8 table pixels. Mixer points are artwork contact
// anchors, not assumptions about a particular real-world mixer model.
const MIXER_ZONES={mixer:[250,424,346,441],eq:[261,389,329,412],pad:[241,400,349,420]};
const ACTIONS={left:['scratch','hold'],right:['scratch','hold'],mixer:['fader','hold'],eq:['knob','hold'],pad:['tap','hold'],brace:['hold'],free:['hold']};
const actionFor=a=>ACTIONS[a.target]?.includes(a.action)?a.action:ACTIONS[a.target]?.[0]||'hold';
const ACTION_NAMES={scratch:'Scratch',knob:'Turn knob',tap:'Tap button',fader:'Ride fader',hold:'Hold / rest'};
const CAL={
 a44:{left:[[225,202],[169,291],[168,345],[153,395]],right:[[363,203],[423,303],[432,345],[450,394]]},
 a47:{left:[[222,200],[169,291],[168,345],[153,395]],right:[[363,200],[423,303],[432,345],[450,394]]},
 a48:{left:[[232,209],[203,277],[178,352],[150,395]],right:[[377,199],[435,282],[434,344],[450,395]]},
 a10:{left:[[210,214],[190,294],[180,352],[160,395]],right:[[365,220],[398,312],[358,350],[332,386]]},
 a4:{left:[[212,229],[161,308],[159,345],[146,395]],right:[[361,237],[393,310],[354,349],[333,382]]},
 a14:{left:[[210,235],[193,319],[238,358],[259,402]],right:[[378,231],[418,312],[435,350],[445,400]]}
};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), rad=d=>d*Math.PI/180;
function arm(src,target,contact,elbow,angle=0){return {src,target,contact,elbow,angle,action:ACTIONS[target][0],amount:100};}
const PRESETS=[
 {id:'P01',head:'a44',name:'Crossfader focus',desc:'Left platter, right crossfader · compact reach',shift:[-4,0],stance:0,nod:3,left:arm('a44','left',[163,393],[169,287],-8),right:arm('a10','mixer',[305,432],[380,312],6)},
 {id:'P02',head:'a47',name:'Shoulder drop',desc:'Right platter · left cue-button taps',shift:[9,7],stance:4,nod:3,left:arm('a14','pad',[246,412],[198,316],-4),right:arm('a48','right',[446,393],[453,277],9)},
 {id:'P03',head:'a48',name:'Outer groove / EQ',desc:'Left outer groove · right rear mixer controls',shift:[-8,1],stance:6,nod:2,left:arm('a4','left',[129,400],[148,301],-12),right:arm('a4','eq',[323,400],[399,295],-7)},
 {id:'P04',head:'a10',name:'Reverse sweep',desc:'Right inner groove · left hand braced',shift:[3,0],stance:2,nod:4,left:arm('a14','brace',[262,438],[177,318],12),right:arm('a44','right',[403,408],[413,285],-15)},
 {id:'P05',head:'a36',name:'Tucked-in double',desc:'Both platters · close elbows',shift:[0,0],stance:-5,nod:3,left:arm('a10','left',[188,393],[207,301],4),right:arm('a48','right',[408,393],[393,301],-6)},
 {id:'P06',head:'i12',name:'Wide double',desc:'Outer records · wide elbows and stance',shift:[0,0],stance:10,nod:4,left:arm('a47','left',[132,392],[134,287],-14),right:arm('a48','right',[462,392],[478,286],14)},
 {id:'P07',head:'a14',name:'Low mix',desc:'Forward lean · left mixer, right platter',shift:[-12,13],stance:7,nod:2,left:arm('a14','eq',[269,400],[186,314],0),right:arm('a10','right',[422,406],[425,316],-6)},
 {id:'P08',head:'a4',name:'Relaxed pocket',desc:'Left platter · right button taps',shift:[4,-4],stance:-2,nod:3,left:arm('a48','left',[177,403],[190,286],7),right:arm('a4','pad',[341,408],[405,293],3)},
 {id:'P09',head:'a47',name:'Double-hand right',desc:'Two contact points on right platter',shift:[15,7],stance:6,nod:3,left:arm('a14','right',[388,398],[309,301],-14),right:arm('a48','right',[454,406],[462,296],9)},
 {id:'P10',head:'a48',name:'Cross-body scratch',desc:'Right hand crossing to left platter · left at mixer',shift:[-19,10],stance:8,nod:2,left:arm('a14','mixer',[267,432],[184,312],5),right:arm('a10','left',[207,400],[305,292],8)}
];
const clone=o=>JSON.parse(JSON.stringify(o));
const cn=()=>{let c=document.createElement('canvas');c.width=W;c.height=H;return c};
const ctx=c=>{let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return g};
const image=async url=>{let i=new Image();i.src=url;await i.decode();return i};
const assets={};
const headId=p=>p.head||'a44';
const HEAD_PIVOT=[295,216];

async function initAssets(data){
 for(let key of ['deck','body','head'])assets[key]=await image(data[key]);
 assets.heads={};for(let [id,h] of Object.entries(data.heads)){
  const art=await image(h.art),c=cn(),g=ctx(c);g.drawImage(art,0,0);const a=g.getImageData(0,0,W,H).data;
  let area=0;for(let i=3;i<a.length;i+=4)if(a[i]>=110)area++;
  assets.heads[id]={...h,art,area};
 }

 assets.arms={};
 for(let [id,v] of Object.entries(data.arms)){assets.arms[id]={};for(let side of ['left','right'])assets.arms[id][side]=await image(v[side]);}
 // Retain original torso pixels. Clip stray repaired sleeve edges at the
 // shoulder/armhole; restore the shoulder seam with the original upper sleeves.
 const c=cn(),g=ctx(c);
 g.save();g.beginPath();[[230,168],[362,168],[381,213],[392,263],[376,291],[373,388],[219,388],[217,294],[199,265],[213,214]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
 g.drawImage(assets.body,0,0);g.drawImage(assets.arms.a44.left,0,0);g.drawImage(assets.arms.a44.right,0,0);g.restore();
 // The old A44 head cutout left thin ear/hood slivers above the collar.
 // Keep the original shoulder art, trim those slivers, and rebuild ONLY
 // the transparent inside of the neck socket with actual hoodie pixels.
 g.clearRect(0,0,W,188);
 const torso=g.getImageData(0,0,W,H),original=torso.data.slice();
 for(let x=250;x<=342;x++){
  const top=207+Math.round(6*(1-Math.abs(x-296)/46));
  for(let y=top;y<=239;y++){
   let i=(y*W+x)*4;if(original[i+3]>=110)continue;
   let sy=232+((y-top)%6),sx=clamp(x,250,342);
   while(sy<244&&original[(sy*W+sx)*4+3]<110)sy++;
   const j=(sy*W+sx)*4;
   if(original[j+3]<110)continue;
   for(let k=0;k<3;k++)torso.data[i+k]=Math.round(original[j+k]*.79);torso.data[i+3]=255;
  }
 }
 g.putImageData(torso,0,0);assets.torso=c;
 const legs=cn();ctx(legs).drawImage(assets.body,0,538,W,H-538,0,538,W,H-538);assets.legs=legs;
 return assets;
}
function gesture(p,side,k,amplitude){
 const a=p[side],action=actionFor(a),t=DECKS[a.target],key=k%4,
  rate=clamp(Number.isFinite(a.amount)?a.amount:100,0,150)/100,osc=[0,1,0,-1][key];
 const point=a.contact.slice();
 if(action==='scratch'&&t){
  const turn=amplitude*osc,r=rad(turn),x=(point[0]-t.x)/t.rx,y=(point[1]-t.y)/t.ry;
  return {point:[t.x+t.rx*(x*Math.cos(r)-y*Math.sin(r)),t.y+t.ry*(x*Math.sin(r)+y*Math.cos(r))],turn,handTurn:turn*.22,action,controlValue:0};
 }
 // The knob stays under a fingertip. A small wrist twist turns it without
 // introducing record rotation. Tap alternates lift, press, recover.
 if(action==='knob'){
  const v=osc*rate;
  return {point:[point[0]+2*v,point[1]-.7*Math.abs(v)],turn:0,handTurn:9*v,action,controlValue:18*v};
 }
 if(action==='tap'){
  const lift=[0,-6,1,-3][key]*rate;
  return {point:[point[0],point[1]+lift],turn:0,handTurn:[0,-4,3,-2][key]*rate,action,controlValue:key===2&&rate>0?1:0};
 }
 if(action==='fader'){
  const shift=[0,-5,0,5][key]*rate;
  return {point:[point[0],point[1]+shift],turn:0,handTurn:osc*3*rate,action,controlValue:shift};
 }
 return {point,turn:0,handTurn:0,action,controlValue:0};
}
function solve(p,side,k=0,amplitude=12){
 let a=p[side],source=CAL[a.src][side].map(q=>q.slice());
 // Shoulder is the centre of the joint (inside the hoodie), not the
 // previous exposed arm-cutout's outer corner.
 let shoulder=[(side==='left'?229:367)+p.shift[0],(side==='left'?229:227)+p.shift[1]];
 let motion=gesture(p,side,k,amplitude),{point,turn,handTurn,action,controlValue}=motion,
  angle=clamp(a.angle+handTurn,-32,32),r=rad(angle);
 let vx=source[3][0]-source[2][0],vy=source[3][1]-source[2][1],wrist=[point[0]-(vx*Math.cos(r)-vy*Math.sin(r)),point[1]-(vx*Math.sin(r)+vy*Math.cos(r))];
 let elbow=[a.elbow[0],clamp(a.elbow[1],shoulder[1]+24,wrist[1]-17)];
 elbow[0]+=(point[0]-a.contact[0])*.28;elbow[1]+=(point[1]-a.contact[1])*.15;
 return {source,shoulder,elbow,wrist,point,angle,turn,target:a.target,anchor:a.contact.slice(),action,controlValue,reach:Math.hypot(wrist[0]-shoulder[0],wrist[1]-shoulder[1])};
}
const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return [x/l,y/l]};
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const fabricCache=new WeakMap();
// The approved arms were originally cropped at the torso overlap, leaving
// triangular missing underside pixels. A complete fabric cross-section
// is reconstructed using ONLY opaque texture rows of the source sleeve.
// This rectified fabric map is then wrapped across a two-bone sleeve mesh.
// Missing width is newly covered by the same olive fabric, not transparent
// pixels or a flat-colored polygon.
function fabric(img,rig){
 if(fabricCache.has(img))return fabricCache.get(img);
 const c=cn(),g=ctx(c);g.drawImage(img,0,0);
 const raw=g.getImageData(0,0,W,H),b=raw.data,[s,e,w]=rig.source;
 // Approved cutouts sometimes contain one to seven stray isolated pixels.
 // Strip only tiny detached components, never a disconnected hand.
 const seen=new Uint8Array(W*H),q=new Int32Array(W*H);
 for(let i=0;i<seen.length;i++)if(!seen[i]&&b[i*4+3]){
  let tail=1;q[0]=i;seen[i]=1;
  for(let head=0;head<tail;head++){const k=q[head],x=k%W,y=(k-x)/W;
   for(let yy=Math.max(0,y-1);yy<=Math.min(H-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(W-1,x+1);xx++){
    const n=yy*W+xx;if(!seen[n]&&b[n*4+3]){seen[n]=1;q[tail++]=n}
   }
  }
  if(tail<=12)for(let j=0;j<tail;j++)b[q[j]*4+3]=0;
 }
 g.putImageData(raw,0,0);

 const rows=[],sy0=s[1]+12,sy1=w[1]-5;
 for(let y=sy0;y<=sy1;y++){
  let runs=[],st=-1;
  for(let x=0;x<=W;x++){
   if(x<W&&b[(y*W+x)*4+3]>100){if(st<0)st=x}
   else if(st>=0){runs.push([st,x-1]);st=-1}
  }
  runs.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
  const q=runs[0];rows.push(q&&q[1]-q[0]>=5?{y,x0:q[0],x1:q[1]}:null);
 }
 const n=rows.length,available=rows.filter(Boolean),tw=80,th=160,tex=new Uint8ClampedArray(tw*th*4);
 // Invalid imports remain visible as invalid, instead of passing because
 // the generator fabricated an arm for them.
 if(!available.length){const v={tex,tw,th,sourceCoverage:0,hasHand:false,clean:c};fabricCache.set(img,v);return v}
 let elbowT=clamp((e[1]-sy0)/(sy1-sy0),.32,.78);
 for(let y=0;y<th;y++){
  const t=y/(th-1),j=Math.round((t<.57?mix(0,elbowT,t/.57):mix(elbowT,1,(t-.57)/.43))*(n-1));
  let row=rows[j];if(!row)row=available.reduce((best,a)=>Math.abs(a.y-(sy0+j))<Math.abs(best.y-(sy0+j))?a:best);
  // Exclude the cut edge and reconstitute a continuous cloth panel using
  // the source's folds and lighting. Retain the actual skin/cuff separately.
  for(let x=0;x<tw;x++){
   const sx=Math.round(mix(row.x0+1,row.x1-1,x/(tw-1))),ix=(row.y*W+sx)*4,o=(y*tw+x)*4;
   if(!b[ix+3]){let z=Math.round((row.x0+row.x1)/2);for(let dx=0;dx<=row.x1-row.x0;dx++){let xx=sx+(dx%2?-1:1)*Math.ceil(dx/2);if(xx>=row.x0&&xx<=row.x1&&b[(row.y*W+xx)*4+3]){z=xx;break}}const i=(row.y*W+z)*4;tex[o]=b[i];tex[o+1]=b[i+1];tex[o+2]=b[i+2];}
   else{tex[o]=b[ix];tex[o+1]=b[ix+1];tex[o+2]=b[ix+2]}
   tex[o+3]=255;
  }
 }
 const f=rig.source[3];let hasHand=false;for(let y=f[1]-4;y<=f[1]+4;y++)for(let x=f[0]-4;x<=f[0]+4;x++)if(b[(y*W+x)*4+3]>100)hasHand=true;
 const v={tex,tw,th,sourceCoverage:available.length/n,hasHand,clean:c};fabricCache.set(img,v);return v;
}
function hermite(a,b,da,db,t){
 const t2=t*t,t3=t2*t;
 return [0,1].map(i=>(2*t3-3*t2+1)*a[i]+(t3-2*t2+t)*da[i]+(-2*t3+3*t2)*b[i]+(t3-t2)*db[i]);
}
function sleeveSections(rig){
 const {shoulder:s,elbow:e,wrist:w}=rig,
  a=unit(...sub(e,s)),b=unit(...sub(w,e)),middle=unit(a[0]+b[0],a[1]+b[1]),
  l0=dist(s,e),l1=dist(e,w),mul=(q,n)=>q.map(x=>x*n);
 // A cap extends behind the shoulder, then waist tapers to the actual cuff.
 // Elbow volume is retained even when the arm bends or reaches sideways.
 const out=[];
 const cap=12;
 for(let i=0;i<5;i++){
  const t=i/5,center=[s[0]-a[0]*cap*(1-t),s[1]-a[1]*cap*(1-t)];
  out.push({center,t:0,radius:mix(4,26,Math.sqrt(t)),normal:[a[1],-a[0]],cap:true})
 }
 const centers=[];
 for(let i=0;i<=26;i++){let t=i/26;centers.push({center:hermite(s,e,mul(a,l0*.84),mul(middle,l0*.68),t),t:.57*t,radius:26+3*Math.sin(Math.PI*t)-2*t})}
 for(let i=1;i<=21;i++){let t=i/21;centers.push({center:hermite(e,w,mul(middle,l1*.68),mul(b,l1*.85),t),t:.57+.43*t,radius:24-6*t+1.8*Math.sin(Math.PI*t)})}
 // Extend the fabric into the original rotated cuff, which is painted above.
 centers.push({center:[w[0]+b[0]*4,w[1]+b[1]*4],t:1,radius:15});
 for(let i=0;i<centers.length;i++){
  const v=centers[i],d=unit(...sub(centers[Math.min(centers.length-1,i+1)].center,centers[Math.max(0,i-1)].center));
  out.push({...v,normal:[d[1],-d[0]],cap:false})
 }
 return out;
}
function rasterSleeve(g,texture,sections,rig,torso){
 const {tex,tw,th,sourceCoverage}=texture;if(!sourceCoverage)return;
 const edge=(q,u)=>[q.center[0]+q.normal[0]*q.radius*u,q.center[1]+q.normal[1]*q.radius*u];
 let points=sections.map(q=>({l:edge(q,-1),r:edge(q,1),t:q.t,radius:q.radius}));
 const xy=points.flatMap(p=>[p.l,p.r]),x0=clamp(Math.floor(Math.min(...xy.map(q=>q[0])))-1,0,W-1),y0=clamp(Math.floor(Math.min(...xy.map(q=>q[1])))-1,0,H-1),
  x1=clamp(Math.ceil(Math.max(...xy.map(q=>q[0])))+1,0,W-1),y1=clamp(Math.ceil(Math.max(...xy.map(q=>q[1])))+1,0,H-1),dx=x1-x0+1,dy=y1-y0+1;
 const im=g.createImageData(dx,dy),pixels=im.data,
  body=torso?ctx(torso).getImageData(x0,y0,dx,dy).data:null,
  along=unit(...sub(rig.elbow,rig.shoulder));
 // Overlap is cloth-to-cloth: blend from the precise torso colors on the
 // shoulder cap so the sleeve looks sewn into the hoodie, not pasted on.

 function tri(a,b,c,ua,ub,uc,va,vb,vc,ra,rb,rc){
  const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<.01)return;
  for(let y=Math.max(y0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(y1,Math.ceil(Math.max(a[1],b[1],c[1])));y++){
   for(let x=Math.max(x0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(x1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){
    const px=x+.5,py=y+.5,m=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/det,n=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/det,o=1-m-n;
    if(m<-.00001||n<-.00001||o<-.00001)continue;
    const u=clamp(m*ua+n*ub+o*uc,0,1),v=clamp(m*va+n*vb+o*vc,0,1),radius=m*ra+n*rb+o*rc,
     ix=(Math.round(v*(th-1))*tw+Math.round(u*(tw-1)))*4,i=((y-y0)*dx+x-x0)*4,
     d=Math.min(u,1-u)*2*radius;
    // Rich cloth folds come from original artwork; one-pixel dark edging
    // restores the outline where the old source was cut open at the torso.
    const outline=d<1.1?.63:d<2.4?.83:1,shade=outline*(1-.13*Math.max(0,(2*u-1)*(-along[0]))),
     projection=(px-rig.shoulder[0])*along[0]+(py-rig.shoulder[1])*along[1],
     fade=body&&body[i+3]>180?clamp((24-projection)/26,0,1):0;
    for(let k=0;k<3;k++)pixels[i+k]=Math.round(mix(tex[ix+k]*shade,body?body[i+k]:0,fade));
    pixels[i+3]=255;
   }
  }
 }
 for(let i=0;i<points.length-1;i++){
  let a=points[i],b=points[i+1];
  tri(a.l,a.r,b.l,0,1,0,a.t,a.t,b.t,a.radius,a.radius,b.radius);
  tri(a.r,b.r,b.l,1,1,0,a.t,b.t,b.t,a.radius,b.radius,b.radius);
 }
 g.putImageData(im,x0,y0);
}
function sleeve(g,img,rig,torso){
 const texture=fabric(img,rig),sections=sleeveSections(rig);
 rasterSleeve(g,texture,sections,rig,torso);
 let w=rig.source[2];
 // Use the entire original hand and overlapping cuff, never an invented
 // palm. The cuff covers the last few pixels of the filled fabric mesh.
 g.save();g.translate(Math.round(rig.wrist[0]),Math.round(rig.wrist[1]));g.rotate(rad(rig.angle));g.translate(-w[0],-w[1]);g.drawImage(texture.clean,0,w[1]-7,W,H-w[1]+7,0,w[1]-7,W,H-w[1]+7);g.restore();
 return texture;
}
function contactIntegrity(rig){
 const d=DECKS[rig.target],q=rig.point;
 if(d)return Math.hypot((q[0]-d.x)/d.rx,(q[1]-d.y)/d.ry)<=1.05;
 const zone=MIXER_ZONES[rig.target];if(!zone)return true;
 let anchor=rig.anchor||q,lift=rig.action==='tap'?9:0;
 return anchor[0]>=zone[0]-2&&anchor[0]<=zone[2]+2&&anchor[1]>=zone[1]-3&&anchor[1]<=zone[3]+3&&
  q[0]>=zone[0]-4&&q[0]<=zone[2]+4&&q[1]>=zone[1]-lift-4&&q[1]<=zone[3]+4;
}
// Inspect actual RENDERED alpha, not only the mathematical joints. A
// correct reach can still hide a severed sleeve or a hole in its underside.
function armIntegrity(layer,torso,rig,sourceImage){
 const sections=sleeveSections(rig),all=sections.map(q=>q.center).concat([rig.point]),
  x0=clamp(Math.floor(Math.min(...all.map(q=>q[0]))-43),0,W-1),x1=clamp(Math.ceil(Math.max(...all.map(q=>q[0]))+43),0,W-1),
  y0=clamp(Math.floor(Math.min(...all.map(q=>q[1]))-43),0,H-1),y1=clamp(Math.ceil(Math.max(...all.map(q=>q[1]))+43),0,H-1),
  dx=x1-x0+1,dy=y1-y0+1,b=ctx(layer).getImageData(x0,y0,dx,dy).data,tb=ctx(torso).getImageData(x0,y0,dx,dy).data;
 const ix=(x,y)=>{x=Math.round(x)-x0;y=Math.round(y)-y0;return x>=0&&x<dx&&y>=0&&y<dy?y*dx+x:-1};
 const opaque=(x,y)=>{const i=ix(x,y);return i>=0&&b[i*4+3]>=110};
 const faults=[];let minCoverage=1,minWidth=1,missing=0;
 // Measure both sides of actual sleeve cross-sections, including the
 // underside exposed by wide/cross-body poses. Interior samples require
 // opaque cover along the bone, never just a line of pixels from the top.
 for(let q of sections.filter(q=>!q.cap&&q.t>.07&&q.t<.92)){
  let total=0,filled=0;
  for(let u=-.78;u<=.781;u+=.13){
   total++;if(opaque(q.center[0]+q.normal[0]*q.radius*u,q.center[1]+q.normal[1]*q.radius*u))filled++;
  }
  minCoverage=Math.min(minCoverage,filled/total);
  if(!opaque(...q.center))missing++;
  let l=0,r=0;for(let u=0;u<=1.05;u+=.1){if(opaque(q.center[0]-q.normal[0]*q.radius*u,q.center[1]-q.normal[1]*q.radius*u))l=u;if(opaque(q.center[0]+q.normal[0]*q.radius*u,q.center[1]+q.normal[1]*q.radius*u))r=u}
  minWidth=Math.min(minWidth,l,r);
 }
 if(minCoverage<.90||minWidth<.78||missing)faults.push('Insufficient sleeve coverage');
 let overlap=0;for(let y=Math.round(rig.shoulder[1])-23;y<=rig.shoulder[1]+23;y++)for(let x=Math.round(rig.shoulder[0])-23;x<=rig.shoulder[0]+23;x++){let i=ix(x,y);if(i>=0&&b[i*4+3]>=110&&tb[i*4+3]>=110)overlap++}
 if(overlap<80)faults.push('Shoulder detached');
 // Flood-fill from shoulder: hand must be part of the same connected
 // rendered silhouette. A disconnected wrist or clipped cuff fails.
 const seed=ix(...rig.shoulder),seen=new Uint8Array(dx*dy),queue=new Int32Array(dx*dy);let end=0;
 if(seed>=0&&b[seed*4+3]>=110){seen[seed]=1;queue[end++]=seed}
 for(let start=0;start<end;start++){
  let i=queue[start],x=i%dx,y=(i-x)/dx;
  for(let yy=Math.max(0,y-1);yy<=Math.min(dy-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(dx-1,x+1);xx++){let k=yy*dx+xx;if(!seen[k]&&b[k*4+3]>=110){seen[k]=1;queue[end++]=k}}
 }
 let handConnected=false;
 for(let y=Math.round(rig.point[1])-4;y<=rig.point[1]+4;y++)for(let x=Math.round(rig.point[0])-4;x<=rig.point[0]+4;x++){let i=ix(x,y);if(i>=0&&seen[i])handConnected=true}
 if(!handConnected)faults.push('Hand or wrist disconnected');
 let detachedPixels=0;for(let i=0;i<seen.length;i++)if(b[i*4+3]>=110&&!seen[i])detachedPixels++;
 if(detachedPixels>15)faults.push('Detached arm artwork');
 let src=sourceImage?fabric(sourceImage,rig):null;
 if(src&&(src.sourceCoverage<.85||!src.hasHand))faults.push('Incomplete source sleeve or hand');
 const a=dist(rig.shoulder,rig.elbow),bLen=dist(rig.elbow,rig.wrist),srcUpper=dist(rig.source[0],rig.source[1]),srcLower=dist(rig.source[1],rig.source[2]),ratio=(a+bLen)/Math.max(1,srcUpper+srcLower),
  upperRatio=a/srcUpper,lowerRatio=bLen/srcLower,ua=unit(...sub(rig.elbow,rig.shoulder)),ub=unit(...sub(rig.wrist,rig.elbow)),
  bend=Math.acos(clamp(ua[0]*ub[0]+ua[1]*ub[1],-1,1))*180/Math.PI;
 // Screen-space projection tolerances allow a foreshortened forearm to
 // straighten, but reject extremely stretched or folded joints.
 if(rig.elbow[1]<=rig.shoulder[1]||rig.wrist[1]<=rig.elbow[1]||ratio<.58||ratio>1.8||a<25||bLen<18||upperRatio<.52||upperRatio>1.8||lowerRatio<.50||lowerRatio>2.3||bend>130)faults.push('Implausible joint reach');
 if(!contactIntegrity(rig))faults.push('Contact outside target');
 return {pass:!faults.length,faults,minCoverage,minWidth,overlap,handConnected,detachedPixels,ratio,upperRatio,lowerRatio,bend};
}
// Original shared head artwork remains a separate reusable layer. Each
// source carries its authored rig and a small integer collar registration.
function headRig(p,k=0){
 const id=headId(p),h=assets.heads[id],key=h.keys[k%4]||h.keys[0],
  strength=p.nod/2,offset=h.offset.slice(),motion=[Math.round(key.x*strength),Math.round(key.y*strength)],
  pivot=[HEAD_PIVOT[0]+Math.round(p.shift[0]),HEAD_PIVOT[1]+Math.round(p.shift[1])];
 return {id,offset,pivot,sourcePivot:h.pivot.slice(),motion,tilt:key.enabled===false?0:key.tilt*strength,nativeKey:k%4,sourceArea:h.area};
}
function drawHead(p,k=0,out=cn()){
 const rig=headRig(p,k),g=ctx(out),h=assets.heads[rig.id];
 g.save();g.translate(rig.pivot[0]+rig.motion[0],rig.pivot[1]+rig.motion[1]);g.rotate(rad(rig.tilt));
 g.translate(-HEAD_PIVOT[0],-HEAD_PIVOT[1]);g.drawImage(h.art,rig.offset[0],rig.offset[1]);g.restore();
 return {canvas:out,rig};
}
// Inspect actual rendered head alpha, connectivity, a real collar overlap,
// and the central closed neck socket. Upper-body/arm graphics cannot
// intrude into the protected upper-head region.
function headIntegrity(layer,p,rig){
 const {head,torso,left,right}=layer,sx=Math.round(p.shift[0]),sy=Math.round(p.shift[1]),
  x0=165+sx,y0=35+sy,dx=265,dy=240,
  hd=ctx(head).getImageData(x0,y0,dx,dy).data,td=ctx(torso).getImageData(x0,y0,dx,dy).data,
  ld=left?ctx(left).getImageData(x0,y0,dx,dy).data:null,rd=right?ctx(right).getImageData(x0,y0,dx,dy).data:null,
  pixel=(x,y)=>(y-y0)*dx+x-x0,opaque=(b,i)=>b&&b[i*4+3]>=110;
 let area=0,overlap=0,upperCollision=0,minX=W,maxX=0,minY=H,maxY=0,gap=0,samples=0;
 for(let y=0;y<dy;y++)for(let x=0;x<dx;x++){
  const i=y*dx+x,px=x+x0,py=y+y0;
  if(opaque(hd,i)){
   area++;minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
   if(py>=194+sy&&py<=247+sy&&opaque(td,i))overlap++;
   if(py<199+sy&&(opaque(ld,i)||opaque(rd,i)))upperCollision++;
  }
 }
 // The central collar under the chin must be fully covered; do not
 // confuse the intended dark opening or external space with a hole.
 for(let y=215+sy;y<=232+sy;y+=2)for(let x=266+sx;x<=326+sx;x+=2){
  samples++;const i=pixel(x,y);if(!opaque(hd,i)&&!opaque(td,i))gap++;
 }
 const seen=new Uint8Array(dx*dy),queue=new Int32Array(dx*dy);
 let seed=pixel(295+sx,145+sy),end=0;
 if(!opaque(hd,seed)){for(let i=0;i<dx*dy;i++)if(opaque(hd,i)){seed=i;break}}
 if(opaque(hd,seed)){seen[seed]=1;queue[end++]=seed;}
 for(let n=0;n<end;n++){
  let i=queue[n],x=i%dx,y=(i-x)/dx;
  for(let yy=Math.max(0,y-1);yy<=Math.min(dy-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(dx-1,x+1);xx++){
   let j=yy*dx+xx;if(!seen[j]&&opaque(hd,j)){seen[j]=1;queue[end++]=j}
  }
 }
 const areaRatio=area/Math.max(1,rig.sourceArea),connected=area?end/area:0,neckCoverage=1-gap/samples,faults=[];
 if(areaRatio<.96||areaRatio>1.04||minX<=x0||maxX>=x0+dx-1||minY<=y0||maxY>=y0+dy-1)faults.push('Head art clipped or incomplete');
 if(connected<.985)faults.push('Detached head artwork');
 if(overlap<85||maxY<225+sy)faults.push('Head detached from collar');
 if(neckCoverage<.98)faults.push('Visible neck socket gap');
 if(upperCollision>40)faults.push('Arm intrudes into upper head');
 return {pass:!faults.length,faults,areaRatio,connected,neckCoverage,neckOverlap:overlap,upperCollision};
}
function renderLayers(p,kl=0,kr=0,kh=0,amp=12){
 let layer={}; for(let k of ['legs','torso','left','right','head'])layer[k]=cn();
 let g=ctx(layer.legs),s=p.stance||0;
 g.drawImage(assets.legs,0,538,291,H-538,-s,538,291,H-538);g.drawImage(assets.legs,291,538,291,H-538,291+s,538,291,H-538);
 g=ctx(layer.torso);g.save();g.translate(Math.round(p.shift[0]),Math.round(p.shift[1]));
 // When a limb crosses the chest, remove the old outer sleeve silhouette
 // from the torso patch rather than leaving a second shoulder protruding.
 g.beginPath();[[230,166],[362,166],[379,211],[379,263],[373,291],[373,388],[219,388],[219,291],[215,263],[213,211]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
 g.drawImage(assets.torso,0,0);g.restore();
 let rigs={left:solve(p,'left',kl,amp),right:solve(p,'right',kr,amp)};
 for(let side of ['left','right'])sleeve(ctx(layer[side]),assets.arms[p[side].src][side],rigs[side],layer.torso);
 const head=drawHead(p,kh,layer.head);
 return {layer,rigs,headRig:head.rig};
}
// For custom pose authoring, inspect every head against the union of
// both arms' four independent keys. No assumption that the arms and nod
// will always advance together in the eventual runtime.
function headCompatibility(p,frames=null,amp=12){
 if(!frames)frames=[0,1,2,3].map(k=>renderLayers(p,k,k,k,amp));
 const union={left:cn(),right:cn()};
 for(let f of frames)for(let s of ['left','right'])ctx(union[s]).drawImage(f.layer[s],0,0);
 const results={};
 for(let id of Object.keys(assets.heads)){
  const q={...p,head:id},keys=[0,1,2,3].map(k=>{
   const h=drawHead(q,k);return headIntegrity({...frames[0].layer,...union,head:h.canvas},q,h.rig);
  });
  results[id]={pass:keys.every(x=>x.pass),keys};
 }
 return results;
}
function composite(p,kl=0,kr=0,kh=0,{deck=true,amp=12,vinyl=false,phase=0,scratchActive=true}={}){
 let c=cn(),g=ctx(c),{layer,rigs,headRig}=renderLayers(p,kl,kr,kh,amp);
 g.drawImage(layer.legs,0,0);if(deck)g.drawImage(assets.deck,0,0);
 g.drawImage(layer.torso,0,0);
 if(deck&&vinyl)drawVinyl(g,rigs,phase,scratchActive);
 g.drawImage(layer.left,0,0);g.drawImage(layer.right,0,0);g.drawImage(layer.head,0,0);
 return {canvas:c,layer,rigs,headRig};
}
function drawVinyl(g,rigs,phase,scratchActive=true){
 for(let [side,d] of Object.entries(DECKS)){
  let r=Object.values(rigs).find(r=>scratchActive&&r.target===side&&r.action==='scratch'),a=r?rad(r.turn):phase;
  g.save();g.translate(d.x,d.y);g.scale(1,d.ry/d.rx);g.rotate(a);
  g.strokeStyle='#c9a56d90';g.lineWidth=1.5;g.beginPath();g.arc(0,0,d.rx-3,.12,.56);g.stroke();g.strokeStyle='#d5bc8b';g.beginPath();g.moveTo(10,0);g.lineTo(d.rx-6,0);g.stroke();g.restore();
 }
}
function valid(p){
 if(!p||typeof p.id!=='string'||!/^P[0-9]{2,3}$/.test(p.id)||typeof p.name!=='string'||p.name.length>60||typeof p.desc!=='string'||!Array.isArray(p.shift)||p.shift.length!==2||!Number.isFinite(p.stance)||!Number.isFinite(p.nod))return false;
 if(p.head!==undefined&&!Object.hasOwn(assets.heads||{},p.head))return false;
 if(!p.shift.every(Number.isFinite)||Math.abs(p.shift[0])>28||Math.abs(p.shift[1])>20||Math.abs(p.stance)>16||p.nod<0||p.nod>6)return false;
 return ['left','right'].every(s=>{let a=p[s];return a&&CAL[a.src]?.[s]&&TARGETS[a.target]&&[a.contact,a.elbow].every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))&&a.contact[0]>=100&&a.contact[0]<=490&&a.contact[1]>=320&&a.contact[1]<=448&&a.elbow[0]>=105&&a.elbow[0]<=495&&a.elbow[1]>=245&&a.elbow[1]<=335&&Number.isFinite(a.angle)&&Math.abs(a.angle)<=25&&(!a.action||ACTIONS[a.target].includes(a.action))&&(a.amount===undefined||Number.isFinite(a.amount)&&a.amount>=0&&a.amount<=150);});
}
