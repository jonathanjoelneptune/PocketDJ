import * as T from "three";
import { Batch, TAU, attach, basic, block, cable, canvas, cylinder, glow, group, plane, pool, ring, rng, surface, texture, timber } from "./geometry";

const spineColors=[0x75201c,0x604830,0xc17a44,0x183048,0xc7a784,0x192037,0x624752,0x402a28,0x282e36,0x33403b,0x865848];
export function crate(batch:Batch,x:number,z:number,w:number,h:number,d:number,turn=0,base=0) {
  const rand=rng(Math.round((x+120)*613+z*85));
  const box=(dx:number,dy:number,dz:number,width:number,height:number,depth:number,c:number,mat=batch.oak) =>
    batch.box(x+dx*Math.cos(turn)+dz*Math.sin(turn),base+dy,z+dz*Math.cos(turn)-dx*Math.sin(turn),width,height,depth,c,mat,turn);
  box(0,.1,0,w,.17,d,0x92857f);
  for(const s of [-1,1]){
    box(0,h/2,s*(d/2-.048),w,h,.096,0xdfb286);
    box(s*(w/2-.05),h/2,0,.1,h,d,0xf5c794);
    box(s*(w/2+.003),h*.69,0,.018,h*.14,d*.31,0x1d1011,batch.paint);
    for(const t of [-1,1])box(s*(w*.5-.125),h*(.5+t*.34),d/2+.004,.038,.038,.018,0x3b261e,batch.paint);
  }
  box(0,h*.69,d/2+.007,w*.32,h*.155,.02,0x190f0c,batch.paint);
  box(0,h*.59,d/2+.012,w*.33,.018,.02,0xffd69a);
  for(let i=0;i<24;i++){
    const height=h*(1.3+rand()*.1);
    box(0,height*.5,(i/23-.5)*(d-.3),w-.27+rand()*.06,height,(d-.3)/25,spineColors[Math.floor(rand()*spineColors.length)],batch.paint);
  }
}

function lamp(p:T.Group,b:Batch,x:number) {
  const z=-10.15, golden=surface(0xb68b53);
  b.box(x,1.22,z,1.77,.16,1.42,0xffd2a3,b.oak);
  b.box(x,.57,z,1.42,.09,1.06,0xb49071,b.oak);
  for(const s of [-1,1])for(const t of [-1,1]) b.box(x+s*.706,.595,z+t*.54,.117,1.19,.117,0xc5977a,b.oak);
  cylinder(p,golden,.318,.091,x,1.346,z);
  cylinder(p,golden,.065,.855,x,1.78,z);
  cylinder(p,golden,.177,.275,x,1.625,z,false,.08);
  const c=canvas(256,128);c.fillStyle="#ffba59";c.fillRect(0,0,256,128);
  for(let i=0;i<64;i++){c.fillStyle=i%2?'#ffcd79':'#ed9943';c.fillRect(i*4,0,3,128)}
  cylinder(p,basic(0xfffdfa,texture(c.canvas)),.52,.72,x,2.52,z,false,.302);
  for(const [dy,r] of [[-.36,.52],[.36,.3]])ring(p,basic(0xffde9d),r,.019,x,2.52+dy,z).rotation.x=Math.PI/2;
  glow(p,0xff9638,x,2.39,z+.55,3.8,4,.65);
  pool(p,x,z,5,4,.6,0xff842a);
  glow(p,0xff7223,x,2.6,-11.25,5,6,.47);
  addPractical(p,x,2.18,z,0xff9f50,6.8,5.6);
}

function addPractical(p:T.Group,x:number,y:number,z:number,c:number,intensity:number,d:number) {
  return attach(p,new T.PointLight(c,intensity,d,1.65),x,y,z);
}

export function buildArchitecture(scene:T.Scene) {
  const room=group(scene,"Listening room"),b=new Batch(room);
  const grain=timber(true);grain.repeat.set(3.1,3.35);grain.rotation=Math.PI/2;
  plane(room,surface(0xe4c6b8,grain),25.5,31,0,0,3.2).rotation.x=-Math.PI/2;
  const fabric=canvas(512,512),rand=rng(793);
  fabric.fillStyle="#292a38";fabric.fillRect(0,0,512,512);
  for(let i=0;i<31000;i++){
    fabric.fillStyle=rand()<.52?"#fde6d61a":"#0302164a";
    fabric.fillRect(rand()*512,rand()*512,1+rand()*2,1.25);
  }
  for(const k of [6,11,14,492]){
    fabric.strokeStyle=k===492?"#131321":"#bb83546c";fabric.lineWidth=k===6?2:1;
    fabric.strokeRect(k,k,512-2*k,512-2*k);
  }
  block(room,surface(0xc9bdc6,texture(fabric.canvas)),11.18,.081,8.73,0,.042,-.78,.036);
  pool(room,0,.1,12.7,11.3,.52);
  // Wall built around the aperture. The skyline and snow live beyond the glass.
  const blue=0x293853;
  for(const s of [-1,1]){
    b.box(s*9.82,6.3,-11.61,5.58,12.64,.42,blue);
    b.box(s*12.47,6.3,-2,.28,12.64,24,0x13182a);
    b.box(s*12.11,.22,-2,.4,.44,24,0xae694f,b.oak);
    b.box(s*12.13,12.2,-2,.47,.44,24,0xc28454,b.oak);
  }
  b.box(0,.827,-11.61,14.18,1.654,.42,blue);
  b.box(0,10.48,-11.61,14.18,4.76,.42,blue);
  b.box(0,.21,-11.28,24.5,.42,.27,0xd18d6a,b.oak);
  b.box(0,12.33,-11.25,24.6,.41,.38,0xc69c84,b.oak);
  b.box(0,12.063,-11.25,24.6,.11,.41,0x4c2631);
  // Warm plaster and a much darker rim near the front of the room.
  const c=canvas(960,720),g=c.createRadialGradient(480,165,40,480,255,620);
  g.addColorStop(0,"#ca8866");g.addColorStop(.4,"#9d7166");g.addColorStop(.75,"#563d4d");g.addColorStop(1,"#29243b");
  c.fillStyle=g;c.fillRect(0,0,960,720);
  const plaster=basic(0x9e8e91,texture(c.canvas));
  plane(room,plaster,25.3,25.7,0,12.55,1.42).rotation.x=Math.PI/2;
  // Sill, brass lip, mullions and returning jambs provide actual occlusion.
  for(const y of [1.64,8.12]){
    b.box(0,y,-11.184,14.68,.238,.535,0x37242a);
    b.box(0,y+.045,-10.901,14.73,.062,.066,0xda9a64,b.oak);
  }
  for(const s of [-1,1]){
    b.box(s*7.091,4.89,-11.217,.25,6.51,.49,0x362634);
    b.box(s*7.21,4.89,-10.959,.074,6.55,.085,0xc89b75,b.oak);
    for(const distance of [3.51,5.45])b.box(distance*s,4.9,-11.244,.113,6.42,.224,0x0f1524);
  }
  b.box(0,6.94,-11.244,14.26,.117,.226,0x101324);
  b.box(0,1.545,-11.117,14.98,.162,1.096,0xc69d79,b.oak);
  for(const s of [-1,1]){
    lamp(room,b,s*9.21);
    for(const x of [3.67,5.97])crate(b,s*x,-9.93,1.85,1.055,1.815);
    // Album library on the two long walls.
    b.box(12.13*s,6.69,-3.756,.24,11.97,15.46,0x21161f);
    for(let i=0;i<=5;i++){
      const y=1.79+i*2.126;
      b.box(s*11.88,y,-3.725,.68,.161,14.92,0xb88b63,b.oak);
      b.box(s*11.522,y+.049,-3.725,.055,.041,14.96,0x9b6240);
      b.box(s*11.58,y-.094,-3.725,.09,.068,14.92,0x26171b);
    }
    for(let j=0;j<=6;j++) b.box(s*11.936,7.064,3.6-j*2.45,.272,10.649,.065,0x6a4836);
    for(let i=0;i<8;i++)crate(b,s*10.91,2.956-i*1.84,1.794,1.18,1.55,-s*Math.PI/2);
    // The two lower bays nearest the window store records spine-out.
    for(let j=0;j<68;j++){
      const h=1.69+rand()*.19;
      b.box(s*11.818,1.885+h*.5,-11.04+j*.069, .329+rand()*.137,h,.064,spineColors[Math.floor(rand()*spineColors.length)]);
    }
    pool(room,s*10.86,-3.55,3.94,20,.89);
    pool(room,s*4.86,-10.1,6.5,3.61,.91);
  }
  b.finish();
  return {plaster};
}

export function buildCity(scene:T.Scene) {
  const city=group(scene,"Beyond the window"),r=rng(877),c=canvas(1024,512);
  const sky=c.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,"#040622");sky.addColorStop(.42,"#173b92");sky.addColorStop(.61,"#774673");sky.addColorStop(1,"#161a41");
  c.fillStyle=sky;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  for(let j=0;j<490;j++){c.fillStyle="rgba(170,207,255,"+r()+")";c.fillRect(r()*1024,r()*270,r()*1.7,r()*1.7)}
  plane(city,basic(0xffffff,texture(c.canvas)),69,32,0,4.35,-39);
  const b=new Batch(city),light=[0xed923c,0xffce81,0xd87254,0x98baf0,0xffd8bb,0x5076d0];
  const twinkles:T.Sprite[]=[];
  for(let layer=0;layer<3;layer++){
    const z=-32+layer*7.47;
    let x=-21;
    while(x<21){
      const w=.76+r()*1.615;
      const top=5.76-layer*1.69+r()*2.9;
      const color=[0x1c2b5b,0x12183d,0x0c1027][layer];
      b.box(x,top/2-2.5,z,w,top+5,1.08,color,b.unlit);
      if(r()>.55) {
        b.box(x,top+.23,z,w*.55,.51,.63,color,b.unlit);
        b.box(x,top+.86,z,.054,1.12,.059,color,b.unlit);
        twinkles.push(glow(city,0xff3738,x,top+1.452,z+.02,.579,.6,.94));
      }
      const cols=Math.floor(w/.177);
      for(let j=0;j<cols;j++){
        for(let y=top-.21;y>-.65;y-=.286){
          if(r()>.437)continue;
          const sx=x-w/2+.125+j*.17;
          const col=new T.Color(light[Math.floor(r()*light.length)]).multiplyScalar((.19+r()*.9)*(.45+.27*layer));
          b.box(sx,y,z+.552,.091,.143,.024,col,b.unlit);
          if(Math.abs(sx)<10&&r()<.0035)twinkles.push(glow(city,0xffb05e,sx,y,z+.595,.83,.83,.84));
        }
      }
      x+=w+.1+r()*.287;
    }
  }
  b.finish();
  const snow=new T.BufferGeometry(),pts=new Float32Array(430*3);
  const randoms=Array.from({length:430},()=>[r()*25-12.5,r()*13,r()*5,r()*TAU]);
  snow.setAttribute("position",new T.BufferAttribute(pts,3));
  const flakes=attach(city,new T.Points(snow,new T.PointsMaterial({color:0xe9f3ff,size:.074,transparent:true,opacity:.85,depthWrite:false})));
  flakes.frustumCulled=false;
  return (time:number,winter:boolean,twinkle:boolean)=>{
    twinkles.forEach((s,i)=>s.material.opacity=twinkle?.58+.4*Math.sin(time*(i%4+1)*.84+i*93):.49);
    flakes.visible=winter;
    if(!winter)return;
    for(let i=0;i<randoms.length;i++){
      const [x,y,z,phi]=randoms[i];
      pts[i*3]=x+.4*Math.sin(time*.67+phi)+.22*Math.cos(time*.22+z);
      pts[i*3+1]=10.9-((time*(.325+.135*phi)+y)%13);
      pts[i*3+2]=-12.13-z;
    }
    snow.attributes.position.needsUpdate=true;
  };
}

export function speakers(scene:T.Scene) {
  const walnut=surface(0x231e24), rubber=surface(0x0f111b),cone=surface(0x93492b),trim=surface(0x3a3038);
  const drivers:T.Group[]=[], boxes:T.Group[]=[];
  for(const s of [-1,1]) {
    const p=group(scene,s<0?"Monitor L":"Monitor R",s*4.377,.08,1.686);boxes.push(p);
    p.rotation.y=-s*.093;
    pool(p,0,0,2.91,2.1,.98,undefined,.025);
    block(p,rubber,1.47,.128,1.11,0,.079,0,.052);
    block(p,trim,1.26,.141,.931,0,.169,0,.072);
    cylinder(p,walnut,.172,.812,0,.548,0);
    block(p,walnut,2.09,2.743,1.198,0,2.317,0,.065);
    for(const y of [.976,3.665])block(p,trim,2.187,.178,1.252,0,y,0,.045);
    block(p,rubber,1.821,2.483,.045,0,2.317,.613,.019);
    block(p,trim,1.04,.407,.066,0,3.155,.641,.04);
    block(p,rubber,.57,.292,.081,0,3.155,.676,.04);
    block(p,basic(0x07080c),.383,.16,.02,0,3.155,.72,.01);
    for(const x of [-.727,.727]){
      cylinder(p,basic(0x070810),.134,.05,x,1.346,.665,true);
      ring(p,trim,.144,.024,x,1.346,.692);
    }
    const driver=group(p,"Woofer",0,2.1,.677);drivers.push(driver);
    cylinder(driver,rubber,.804,.105,0,0,0,true);
    ring(driver,trim,.754,.037,0,0,.06);
    ring(driver,rubber,.625,.098,0,0,.089);
    cylinder(driver,cone,.419,.103,0,0,.063,true,.564);
    for(let i=0;i<5;i++)ring(driver,surface(i%2?0x764331:0xaa5634),.287+.055*i,.012,0,0,.119);
    const cap=attach(driver,new T.Mesh(new T.SphereGeometry(.247,32,16),rubber),0,0,.124);cap.scale.z=.648;
    const steel=surface(0x6d625a);
    for(let k=0;k<8;k++)cylinder(driver,steel,.025,.02,.697*Math.sin(k*TAU/8),.697*Math.cos(k*TAU/8),.081,true,.025,6);
  }
  return (pulse:number,amount:number,size:number)=>{
    for(const d of drivers){d.scale.setScalar(1+amount*pulse*.097);d.position.z=.677+amount*pulse*.082}
    for(const p of boxes)p.scale.setScalar(size);
  };
}

