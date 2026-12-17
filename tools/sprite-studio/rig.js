/* PocketDJ Sprite Studio: original pixel layers, scanline sleeve skinning,
 * independent rigid hands, exact hardware targets, integer sprite canvas. */
const W=582,H=652;
const DECKS={left:{x:170,y:399,rx:55,ry:28},right:{x:425,y:397,rx:55,ry:28}};
const TARGETS={left:[170,399],right:[425,397],mixer:[292,409],eq:[327,392],brace:[302,441],free:[290,337]};
const CAL={
 a44:{left:[[225,202],[169,291],[168,345],[153,395]],right:[[363,203],[423,303],[432,345],[450,394]]},
 a47:{left:[[222,200],[169,291],[168,345],[153,395]],right:[[363,200],[423,303],[432,345],[450,394]]},
 a48:{left:[[232,209],[203,277],[178,352],[150,395]],right:[[377,199],[435,282],[434,344],[450,395]]},
 a10:{left:[[210,214],[190,294],[180,352],[160,395]],right:[[365,220],[398,312],[358,350],[332,386]]},
 a4:{left:[[212,229],[161,308],[159,345],[146,395]],right:[[361,237],[393,310],[354,349],[333,382]]},
 a14:{left:[[210,235],[193,319],[238,358],[259,402]],right:[[378,231],[418,312],[435,350],[445,400]]}
};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), rad=d=>d*Math.PI/180;
function arm(src,target,contact,elbow,angle=0){return {src,target,contact,elbow,angle};}
const PRESETS=[
 {id:'P01',name:'Crossfader focus',desc:'Left platter, right crossfader · compact reach',shift:[-4,0],stance:0,nod:3,left:arm('a44','left',[163,393],[169,287],-8),right:arm('a10','mixer',[302,412],[380,312],6)},
 {id:'P02',name:'Shoulder drop',desc:'Right platter · asymmetric low shoulder',shift:[9,7],stance:4,nod:3,left:arm('a14','mixer',[283,410],[198,316],-4),right:arm('a48','right',[446,393],[453,277],9)},
 {id:'P03',name:'Outer groove / EQ',desc:'Left outer groove · right rear mixer controls',shift:[-8,1],stance:6,nod:2,left:arm('a4','left',[129,400],[148,301],-12),right:arm('a4','eq',[328,390],[399,295],-7)},
 {id:'P04',name:'Reverse sweep',desc:'Right inner groove · left hand braced',shift:[3,0],stance:2,nod:4,left:arm('a14','brace',[262,438],[177,318],12),right:arm('a44','right',[403,408],[413,285],-15)},
 {id:'P05',name:'Tucked-in double',desc:'Both platters · close elbows',shift:[0,0],stance:-5,nod:3,left:arm('a10','left',[188,393],[207,301],4),right:arm('a48','right',[408,393],[393,301],-6)},
 {id:'P06',name:'Wide double',desc:'Outer records · wide elbows and stance',shift:[0,0],stance:10,nod:4,left:arm('a47','left',[132,392],[134,287],-14),right:arm('a48','right',[462,392],[478,286],14)},
 {id:'P07',name:'Low mix',desc:'Forward lean · left mixer, right platter',shift:[-12,13],stance:7,nod:2,left:arm('a14','eq',[276,393],[186,314],0),right:arm('a10','right',[422,406],[425,316],-6)},
 {id:'P08',name:'Relaxed pocket',desc:'Left platter · loose right hand above mixer',shift:[4,-4],stance:-2,nod:3,left:arm('a48','left',[177,403],[190,286],7),right:arm('a4','free',[327,357],[405,280],3)},
 {id:'P09',name:'Double-hand right',desc:'Two contact points on right platter',shift:[15,7],stance:6,nod:3,left:arm('a14','right',[388,398],[309,301],-14),right:arm('a48','right',[454,406],[462,296],9)},
 {id:'P10',name:'Cross-body scratch',desc:'Right hand crossing to left platter · left at mixer',shift:[-19,10],stance:8,nod:2,left:arm('a14','mixer',[280,415],[184,312],5),right:arm('a10','left',[207,400],[305,292],8)}
];
const clone=o=>JSON.parse(JSON.stringify(o));
const cn=()=>{let c=document.createElement('canvas');c.width=W;c.height=H;return c};
const ctx=c=>{let g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return g};
const image=async url=>{let i=new Image();i.src=url;await i.decode();return i};
const assets={};
async function initAssets(data){
 for(let key of ['deck','body','head'])assets[key]=await image(data[key]);
 assets.arms={};
 for(let [id,v] of Object.entries(data.arms)){assets.arms[id]={};for(let side of ['left','right'])assets.arms[id][side]=await image(v[side]);}
 // Retain original torso pixels. Clip stray repaired sleeve edges at the
 // shoulder/armhole; restore the shoulder seam with the original upper sleeves.
 const c=cn(),g=ctx(c);
 g.save();g.beginPath();[[230,168],[362,168],[381,213],[392,263],[376,291],[373,388],[219,388],[217,294],[199,265],[213,214]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
 g.drawImage(assets.body,0,0);g.drawImage(assets.arms.a44.left,0,0);g.drawImage(assets.arms.a44.right,0,0);g.restore();assets.torso=c;
 const legs=cn();ctx(legs).drawImage(assets.body,0,538,W,H-538,0,538,W,H-538);assets.legs=legs;
 return assets;
}
function orbit(p,side,k,amplitude){
 let a=p[side],t=DECKS[a.target];if(!t||!amplitude)return {point:a.contact.slice(),turn:0};
 // normalized ellipse coordinates keep the fingertip on its calibrated
 // groove; same signed angle is used for the record graphic.
 const angle=amplitude*[0,1,0,-1][k%4],r=rad(angle),x=(a.contact[0]-t.x)/t.rx,y=(a.contact[1]-t.y)/t.ry;
 return {point:[t.x+t.rx*(x*Math.cos(r)-y*Math.sin(r)),t.y+t.ry*(x*Math.sin(r)+y*Math.cos(r))],turn:angle};
}
function solve(p,side,k=0,amplitude=12){
 let a=p[side],cal=CAL[a.src][side],source=cal.map(q=>q.slice());
 let shoulder=[(side==='left'?225:371)+p.shift[0],(side==='left'?210:208)+p.shift[1]];
 // Calibrated source-art fingertip, not sprite center, drives the wrist.
 let {point,turn}=orbit(p,side,k,amplitude),angle=clamp(a.angle+turn*.22,-25,25),r=rad(angle);
 let vx=source[3][0]-source[2][0],vy=source[3][1]-source[2][1],wrist=[point[0]-(vx*Math.cos(r)-vy*Math.sin(r)),point[1]-(vx*Math.sin(r)+vy*Math.cos(r))];
 let elbow=[a.elbow[0],clamp(a.elbow[1],shoulder[1]+40,wrist[1]-17)];
 // Preserve elbow silhouette while shifting naturally with the scratch stroke.
 elbow[0]+=(point[0]-a.contact[0])*.28;elbow[1]+=(point[1]-a.contact[1])*.15;
 return {source,shoulder,elbow,wrist,point,angle,turn,target:a.target,reach:Math.hypot(wrist[0]-shoulder[0],wrist[1]-shoulder[1])};
}
function sleeve(g,img,rig){
 let [s,e,w]=rig.source;
 // Source and destination landmarks are used as a strip skin. Each
 // scanline is sampled once, so no transparent triangle cracks or bilinear blur.
 let dy0=Math.round(rig.shoulder[1]-(s[1]-Math.max(0,s[1]-18))),dy1=Math.round(rig.wrist[1]);
 const off0=rig.shoulder[0]-s[0],off1=rig.elbow[0]-e[0],off2=rig.wrist[0]-w[0];
 const len0=Math.max(1,rig.elbow[1]-rig.shoulder[1]),len1=Math.max(1,rig.wrist[1]-rig.elbow[1]),m0=(off1-off0)/len0,m1=(off2-off1)/len1;
 const mid=(m0*m1<=0?0:2*m0*m1/(m0+m1));
 const cubic=(a,b,da,db,t)=>(2*t*t*t-3*t*t+1)*a+(t*t*t-2*t*t+t)*da+(-2*t*t*t+3*t*t)*b+(t*t*t-t*t)*db;
 for(let y=dy0;y<dy1;y++){
   let f,sy,offset;
   if(y<rig.shoulder[1]){
      sy=s[1]+y-rig.shoulder[1];offset=rig.shoulder[0]-s[0];
   } else if(y<rig.elbow[1]){
      f=(y-rig.shoulder[1])/Math.max(1,rig.elbow[1]-rig.shoulder[1]);
      sy=s[1]+f*(e[1]-s[1]);offset=cubic(off0,off1,m0*.7*len0,mid*len0,f);
   } else {
      f=(y-rig.elbow[1])/Math.max(1,rig.wrist[1]-rig.elbow[1]);
      sy=e[1]+f*(w[1]-e[1]);offset=cubic(off1,off2,mid*len1,m1*.65*len1,f);
   }
   if(sy>=0&&sy<H)g.drawImage(img,0,Math.floor(sy),W,1,Math.round(offset),y,W,1);
 }
 // Independent rigid hand: preserve all original skin pixels, nails and
 // contour. Two rows of cuff overlap keep wrist and hand connected.
 g.save();g.translate(Math.round(rig.wrist[0]),Math.round(rig.wrist[1]));g.rotate(rad(rig.angle));g.translate(-w[0],-w[1]);g.drawImage(img,0,w[1]-5,W,H-w[1]+5,0,w[1]-5,W,H-w[1]+5);g.restore();
}
function renderLayers(p,kl=0,kr=0,kh=0,amp=12){
 let layer={}; for(let k of ['legs','torso','left','right','head'])layer[k]=cn();
 let g=ctx(layer.legs),s=p.stance||0;
 g.drawImage(assets.legs,0,538,291,H-538,-s,538,291,H-538);g.drawImage(assets.legs,291,538,291,H-538,291+s,538,291,H-538);
 g=ctx(layer.torso);g.save();g.translate(Math.round(p.shift[0]),Math.round(p.shift[1]));
 // When a limb crosses the chest, remove the old outer sleeve silhouette
 // from the torso patch rather than leaving a second shoulder protruding.
 let lc=p.left.elbow[0]>(225+p.shift[0]+45),rc=p.right.elbow[0]<(371+p.shift[0]-45);
 if(lc||rc){g.beginPath();[[230,166],[362,166],[rc?367:381,213],[rc?370:393,264],[rc?371:377,292],[373,388],[219,388],[lc?220:216,292],[lc?225:198,264],[lc?224:212,213]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip()}
 g.drawImage(assets.torso,0,0);g.restore();
 let rigs={left:solve(p,'left',kl,amp),right:solve(p,'right',kr,amp)};
 for(let side of ['left','right'])sleeve(ctx(layer[side]),assets.arms[p[side].src][side],rigs[side]);
 g=ctx(layer.head);g.translate(Math.round(p.shift[0]),Math.round(p.shift[1]+[0,p.nod,1,-1][kh%4]));g.drawImage(assets.head,0,0);
 return {layer,rigs};
}
function composite(p,kl=0,kr=0,kh=0,{deck=true,amp=12,vinyl=false,phase=0}={}){
 let c=cn(),g=ctx(c),{layer,rigs}=renderLayers(p,kl,kr,kh,amp);
 g.drawImage(layer.legs,0,0);if(deck)g.drawImage(assets.deck,0,0);
 g.drawImage(layer.torso,0,0);
 if(deck&&vinyl)drawVinyl(g,rigs,phase);
 g.drawImage(layer.left,0,0);g.drawImage(layer.right,0,0);g.drawImage(layer.head,0,0);
 return {canvas:c,layer,rigs};
}
function drawVinyl(g,rigs,phase){
 for(let [side,d] of Object.entries(DECKS)){
  let r=Object.values(rigs).find(r=>r.target===side),a=r?rad(r.turn):phase;
  g.save();g.translate(d.x,d.y);g.scale(1,d.ry/d.rx);g.rotate(a);
  g.strokeStyle='#c9a56d90';g.lineWidth=1.5;g.beginPath();g.arc(0,0,d.rx-3,.12,.56);g.stroke();g.strokeStyle='#d5bc8b';g.beginPath();g.moveTo(10,0);g.lineTo(d.rx-6,0);g.stroke();g.restore();
 }
}
function valid(p){
 if(!p||typeof p.id!=='string'||!/^P[0-9]{2,3}$/.test(p.id)||typeof p.name!=='string'||p.name.length>60||typeof p.desc!=='string'||!Array.isArray(p.shift)||p.shift.length!==2||!Number.isFinite(p.stance)||!Number.isFinite(p.nod))return false;
 if(!p.shift.every(Number.isFinite)||Math.abs(p.shift[0])>28||Math.abs(p.shift[1])>20||Math.abs(p.stance)>16||p.nod<0||p.nod>6)return false;
 return ['left','right'].every(s=>{let a=p[s];return a&&CAL[a.src]?.[s]&&TARGETS[a.target]&&[a.contact,a.elbow].every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite))&&a.contact[0]>=100&&a.contact[0]<=490&&a.contact[1]>=320&&a.contact[1]<=448&&a.elbow[0]>=105&&a.elbow[0]<=495&&a.elbow[1]>=245&&a.elbow[1]<=335&&Number.isFinite(a.angle)&&Math.abs(a.angle)<=25;});
}
