import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { headNodIntensityDuringTrack } from "../dj/headNodPolicy";
import { stepVinylAngle, type DeckSide } from "../dj/vinylMath";
import { speakerBeatPhase } from "../dj/speakerPulse";
import { crate } from "./architecture";
import { Batch, TAU, attach, basic, block, clamp, cylinder, glow, group, pool, smooth, surface } from "./geometry";
import { jacket, plaque, Pressings } from "./library";
import { Transport } from "./transport";
import type { RoomFrame } from "./state";

function vinyl(p:T.Object3D,art:Pressings,x:number){
  const pivot=group(p,"Printed vinyl",x,2.608,1.26),mat=basic(0xece7df,art.blank);
  const label=attach(pivot,new T.Mesh(new T.CircleGeometry(.526,64),mat));
  label.rotation.x=-Math.PI/2;
  cylinder(pivot,basic(0xffcd6b),.041,.014,0,.005,0);
  return {pivot,mat};
}

function displays(p:T.Group,art:Pressings){
  const now=group(p,"Now playing stand",-3.61,1.438,-8.69);
  now.rotation.y=.17;
  block(now,surface(0x39212c),2.055,.355,.72,0,0,0,.046);
  plaque(now,"NOW PLAYING",0,0,.345,1.81);
  const live=jacket(now,"Now playing",0,1.102,0,1.92,art);live.mesh.rotation.x=-.14;
  const bin=group(p,"Queue bin",2.887,0,2.32);
  bin.rotation.y=-.34;
  const b=new Batch(bin);crate(b,0,0,1.265,.847,1.48);b.finish();
  pool(bin,0,0,2.11,2.1,.95,undefined,.01);
  plaque(bin,"NEXT UP",0,.45,.763,1.057);
  const next=jacket(bin,"Next up",0,1.307,.541,1.076,art);
  next.mesh.rotation.x=-.2;
  const upNext=jacket(bin,"On deck",0,1.202,.337,1.076,art);upNext.mesh.rotation.x=-.23;
  const reveal=jacket(p,"Album reveal",0,3.396,1.04,1.24,art);
  const disc=vinyl(p,art,0);
  cylinder(disc.pivot,surface(0x0d0e18),.572,.043,0,-.024,0);
  const source=new T.Vector3(),dest=new T.Vector3();
  return {bin,now,live,next,upNext,reveal,disc,source,dest};
}

// Match the beat grid and use the exact sample phase for the hand and vinyl.
function beatAt(f:RoomFrame) {
  const b=f.timing;if(!b)return 0;
  if(b.phaseSource==="beat-map"&&b.beatTimesMs?.length){
    let lo=0,hi=b.beatTimesMs.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(b.beatTimesMs[mid]<=b.trackProgressMs)lo=mid+1;else hi=mid}
    return lo-1+speakerBeatPhase(b);
  }
  return (b.trackProgressMs-b.beatOffsetMs)*b.bpm/60000;
}

export async function makeBooth(scene:T.Scene,art:Pressings){
  const file=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("./assets/3d/dj-nes.glb");
  const p=group(scene,"DJ NES • performance",0,.089,0);
  p.add(file.scene);
  file.scene.traverse(o=>{if(o instanceof T.SkinnedMesh)o.frustumCulled=false});
  const mixer=new T.AnimationMixer(file.scene);
  const clips=file.animations.map(clip=>({name:clip.name,action:mixer.clipAction(clip).play(),weight:0}));
  const decks=(["left","right"] as DeckSide[]).map((side,i)=>{
    const s=i?1:-1;
    const record=file.scene.getObjectByName(i?"DeckB":"DeckA")!;
    return {side,s,record,...vinyl(p,art,1.329*s)};
  });
  const lamp=glow(p,0xf7a447,0,2.685,1.788,.61,.32,.54);
  pool(p,0,.68,6.52,4.52,.98,undefined,.004);
  for(const s of [-1,1])pool(p,s*1.989,1.86,1.22,1.12,.93,undefined,.008);
  const {bin,now,live,next,upNext,reveal,disc,source,dest}=displays(p,art);
  const transport=new Transport();
  let angle=0,beat=0,initialized=false,activeSeconds=0,queuedUrl="",swapAt=0;
  return (f:RoomFrame,dt:number,pulse:number,reduced:boolean)=>{
    const {track,queue,time}=f;
    const preload=art.fetch(queue[0]?.albumArtUrl,f);
    transport.update(dt,track,queue[0],f.upcomingId,!!preload,track.durationMs-(f.timing?.trackProgressMs??track.progressMs),reduced);
    const flight=transport.flight,t=flight?.elapsed??-1;
    const entering=smooth((t-.05)/.755),leaving=smooth((t-2.245)/1.08);
    const hold=f.holdSleeve?1:smooth((t-.082)/.69)*(1-smooth((t-2.101)/.618));
    const showTrack=flight?.id===queue[0]?.id&&flight?.predicted?1:0;
    const incoming=queue[showTrack]?.albumArtUrl;
    if(incoming&&queuedUrl!==incoming){swapAt=time;queuedUrl=incoming}
    next.mat.map=art.fetch(incoming,f)||art.blank;
    upNext.mat.map=art.fetch(queue[showTrack+1]?.albumArtUrl,f)||art.blank;
    bin.visible=f.showCrate;
    next.mesh.visible=!!(f.showQueue&&incoming);
    next.mesh.position.y=1.307-.37*(1-smooth((time-swapAt)/.49));
    upNext.mesh.visible=!!(next.mesh.visible&&queue[showTrack+1]);
    live.mat.map=art.fetch(transport.sleeve,f)||art.blank;
    now.visible=f.showCurrent&&!!transport.sleeve;
    live.mesh.scale.setScalar(1.92*(1-leaving*(t<3.32?1:0)));
    reveal.mesh.visible=!!(f.holdSleeve||(flight&&t<3.32));
    if(reveal.mesh.visible){
      const cover=art.fetch(flight?.url||track.albumArtUrl,f)||art.blank;
      reveal.mat.map=cover;
      const a=f.holdSleeve?1:entering,b=f.holdSleeve?0:leaving;
      source.set(0,1.307,.541).applyQuaternion(bin.quaternion).add(bin.position);
      dest.set(0,1.102,0).applyQuaternion(now.quaternion).add(now.position);
      reveal.mesh.position.set(source.x*(1-a)+b*dest.x,
        source.y+(3.396-source.y)*a+(dest.y-3.396)*b+Math.sin(Math.PI*(a+b))*1.14,
        source.z+(1.038-source.z)*a+(dest.z-1.038)*b+Math.sin(Math.PI*a)*.41);
      reveal.mesh.position.y+=Math.sin(Math.PI*b)*2.25;
      reveal.mesh.rotation.set(-.2*(1-a)-.14*b,-.34*(1-a)+.17*b-Math.sin(Math.PI*b)*1.12,.08*Math.sin(a*Math.PI));
      reveal.mesh.scale.setScalar(1.076+.164*a+(f.showCurrent?.68:-1.24)*b);
    }
    disc.pivot.visible=!!(flight&&t>=1.735&&t<2.77);
    if(flight&&disc.pivot.visible){
      const s=flight.side==="left"?-1:1,u=smooth((t-1.735)/1.035);
      disc.mat.map=art.fetch(flight.url,f)||art.blank;
      disc.pivot.position.set(s*1.329*u,3.396-.788*u+.273*Math.sin(u*Math.PI),.966+.294*u+.349*Math.sin(u*Math.PI));
      disc.pivot.rotation.set((1-u)*Math.PI/2,angle*u,0,"XYZ");
    }
    const playing=track.isPlaying&&!f.speaking;
    if(playing&&f.timing)beat=beatAt(f);
    if(playing)activeSeconds+=dt;
    const scratchTime=(((beat%8)+8)%8)/2;
    const nod=f.nod&&!reduced?headNodIntensityDuringTrack(track.trackId||"",f.timing?.trackProgressMs??0,track.durationMs):0;
    const phrase=activeSeconds%32;
    const mix=reduced?0:smooth((phrase-11)/.685)*(1-smooth((phrase-13.53)/.623));
    const weights:Record<string,number>=playing
      ?{Scratch:nod*(1-mix),Quiet:(1-nod)*(1-mix),Mix:mix}
      :f.speaking?{Thumbs:1}:{Standing:1};
    for(const c of clips) {
      c.weight+=((weights[c.name]||0)-c.weight)*(initialized?1-Math.exp(-dt*6.4):1);
      const w=c.name==="Present"?hold:c.weight*(1-hold);
      c.action.setEffectiveWeight(w);
      c.action.time=c.name==="Scratch"||c.name==="Quiet"?scratchTime:reduced?0:time%4;
    }
    initialized=true;
    mixer.update(0);
    angle=stepVinylAngle(angle,dt*1000,playing&&!reduced);
    const a=TAU*scratchTime/4;
    for(const d of decks){
      const power=.5-.5*d.s*Math.cos(a+.48);
      const kick=d.s*(3.25*Math.sin(2*a)+power*(23*Math.sin(4*a)+5*Math.sin(8*a))+(1-power)*4.7*Math.sin(4*a));
      const scratch=playing&&!reduced?(1-hold)*(1-mix)*kick*Math.PI/180:0;
      d.record.rotation.y=d.pivot.rotation.y=-angle+scratch;
      const target=flight?.side===d.side;
      const url=target?flight.url:transport.vinyl[d.side];
      const map=art.fetch(url,f);
      d.mat.map=map||art.blank;
      d.record.visible=!target||t>=2.77;
      d.pivot.visible=d.record.visible&&!!map;
    }
    lamp.material.opacity=.16+clamp(pulse)*.57;
  };
}
