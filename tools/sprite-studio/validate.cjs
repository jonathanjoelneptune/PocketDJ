/* Run with playwright and a Chromium executable or the installed Playwright browser. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]||'/tmp/pocketdj-studio-validation');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/clipped-arms-v2.json'),'utf8'));
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:1480,height:940},acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+path.resolve(__dirname,'../../public/PocketDJ_Sprite_Studio.html'));
 await p.evaluate(()=>SpriteStudio.ready);
 assert.equal(await p.locator('.pose').count(),10);
 const test=await p.evaluate(async fixtures=>{
  const studio=SpriteStudio,checks=[],rest=[],layerFrames=[],before=[],damage=[],gestureCounts={};
  let maxReach=0,integrityChecks=0,minCoverage=1,minWidth=1,maxDetached=0;
  let hash=c=>{let b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,h=2166136261;for(let i=0;i<b.length;i+=4){if(b[i+3]){h=Math.imul(h^i,16777619);h=Math.imul(h^b[i],16777619);h=Math.imul(h^b[i+1],16777619);}}return h>>>0};
  for(let p of studio.presets){
   if(!studio.valid(p))throw Error(p.id+' invalid');
   let base=studio.composite(p,0,0,0),changed=studio.composite(p,1,3,1),baseHash=hash(base.canvas);rest.push(baseHash);
   const h0=hash(base.layer.head),h1=hash(changed.layer.head),l0=hash(base.layer.left),l1=hash(changed.layer.left),r0=hash(base.layer.right),r1=hash(changed.layer.right);
   if(h0===h1)throw Error(p.id+' head stuck');
   for(let s of ['left','right']){
    const action=studio.actionFor(p[s]);gestureCounts[action]=(gestureCounts[action]||0)+1;
    const initial=hash(base.layer[s]),later=hash(changed.layer[s]);
    if(action!=='hold'&&initial===later)throw Error(p.id+' '+s+' '+action+' stuck');
    if(action==='hold'&&initial!==later)throw Error(p.id+' '+s+' hold moves');
    for(let k=0;k<4;k++){
     let r=studio.solve(p,s,k,12),d=studio.DECKS[r.target];maxReach=Math.max(maxReach,r.reach);
     if(!studio.contactIntegrity(r))throw Error(p.id+' contact leaves hardware '+s+' '+k);
     if(r.wrist[1]<=r.elbow[1]||r.elbow[1]<=r.shoulder[1])throw Error(p.id+' inverted sleeve');
     if(action!=='scratch'&&r.turn!==0)throw Error(p.id+' mixer gesture moves vinyl');
     if(action==='tap'&&r.controlValue!==(k===2?1:0))throw Error(p.id+' tap state');
     if(action==='knob'&&r.controlValue!==[0,18,0,-18][k])throw Error(p.id+' knob state');
     if(action==='fader'&&r.controlValue!==[0,-5,0,5][k])throw Error(p.id+' fader state');
    }
   }
   // Actual RGBA integrity checks, at maximum scratch and mixer travel too.
   for(let travel of [0,12,24])for(let amount of [100,150])for(let k=0;k<4;k++){
    let q=clone(p);q.left.amount=q.right.amount=amount;const rendered=studio.renderLayers(q,k,k,k,travel);
    for(let s of ['left','right']){
     const h=studio.armIntegrity(rendered.layer[s],rendered.layer.torso,rendered.rigs[s],studio.assets.arms[q[s].src][s]);
     integrityChecks++;minCoverage=Math.min(minCoverage,h.minCoverage);minWidth=Math.min(minWidth,h.minWidth);maxDetached=Math.max(maxDetached,h.detachedPixels);
     if(!h.pass)throw Error(q.id+' '+s+' travel='+travel+' amount='+amount+' key='+k+': '+h.faults.join(', '));
    }
   }
   for(let l=0;l<4;l++)for(let r=0;r<4;r++)for(let h=0;h<4;h++){
    const x=studio.composite(p,l,r,h);if(x.canvas.width!==582||x.canvas.height!==652)throw Error('wrong canvas');checks.push(p.id+':'+l+r+h);
   }
   layerFrames.push({id:p.id,rest:baseHash,headChanges:h0!==h1,leftChanges:l0!==l1,rightChanges:r0!==r1,actions:[studio.actionFor(p.left),studio.actionFor(p.right)]});
  }
  // Old P06/P09 screenshot problem is a real regression fixture, not a
  // fabricated failure. It must fail the SAME actual-pixel validator.
  for(let f of fixtures){
   const c=cn(),g=ctx(c);g.drawImage(await image(f.data),f.box[0],f.box[1]);const p=studio.presets.find(x=>x.id===f.pose),r=studio.renderLayers(p),h=studio.armIntegrity(c,r.layer.torso,f.rig);
   if(h.pass||!h.faults.includes('Insufficient sleeve coverage'))throw Error('Old clipped arm was not rejected '+f.pose+' '+f.side);
   before.push({pose:f.pose,side:f.side,pass:h.pass,coverage:h.minCoverage,faults:h.faults});
  }
  // Deliberately clip an underside, cut a wrist and detach a shoulder.
  const p=studio.presets[5],r=studio.renderLayers(p),rig=r.rigs.left;
  for(let mode of ['underside','wrist','shoulder']){
   const c=cn(),g=ctx(c);g.drawImage(r.layer.left,0,0);
   if(mode==='underside'){
    const q=sleeveSections(rig).find(x=>x.t>.28);g.save();g.translate(...q.center);g.rotate(Math.atan2(q.normal[1],q.normal[0]));g.clearRect(4,-17,40,34);g.restore();
   }else if(mode==='wrist')g.clearRect(rig.wrist[0]-42,rig.wrist[1]-11,84,8);
   else g.clearRect(rig.shoulder[0]-40,rig.shoulder[1]-29,80,50);
   const h=studio.armIntegrity(c,r.layer.torso,rig);
   if(h.pass)throw Error('Damaged '+mode+' passed');
   damage.push({mode,pass:h.pass,faults:h.faults});
  }
  let blocked=false;
  try{const p=clone(studio.presets[2]);p.left.contact=[300,350];await studio.poseFiles(p)}catch(e){blocked=/correct before export/.test(String(e))}
  if(!blocked)throw Error('Invalid pose export not blocked');
  return {count:checks.length,poses:layerFrames,distinct:new Set(rest).size,maxReach,integrity:{checks:integrityChecks,minCoverage,minWidth,maxDetached,before,damage,invalidExportBlocked:blocked},gestureCounts};
 },fixture);
 assert.equal(test.count,640);assert.equal(test.distinct,10);assert.equal(test.integrity.checks,480);assert.equal(test.integrity.before.length,4);assert.equal(test.integrity.damage.length,3);
 // Pointer manipulation plus JSON round trip and export.
 await p.getByRole('button',{name:'Reset pose'}).click();await p.screenshot({path:out+'/Studio.png'});
 let box=await p.locator('#preview').boundingBox();let fingertip=await p.evaluate(()=>SpriteStudio.presets[0].left.contact);
 await p.mouse.move(box.x+fingertip[0]*box.width/582,box.y+fingertip[1]*box.height/652);await p.mouse.down();await p.mouse.move(box.x+(fingertip[0]+10)*box.width/582,box.y+fingertip[1]*box.height/652,{steps:5});await p.mouse.up();
 assert.equal(await p.locator('#cx').inputValue(),String(fingertip[0]+10));
 const projectEvent=p.waitForEvent('download');await p.locator('#project').click();await (await projectEvent).saveAs(out+'/Edited.json');
 const project=JSON.parse(fs.readFileSync(out+'/Edited.json'));assert.equal(project.poses[0].left.contact[0],fingertip[0]+10);assert.equal(project.schema,'pocketdj-sprite-studio.v3');
 await p.locator('#reset').click();await p.locator('#load').setInputFiles(out+'/Edited.json');await p.waitForFunction(()=>document.querySelector('#status').textContent==='Project loaded.');assert.equal(await p.locator('#cx').inputValue(),String(fingertip[0]+10));await p.locator('#reset').click();
 // Independent mixer/scratch toggles, action change and custom pose.
 await p.locator('.pose').nth(2).click();await p.locator('#right').click();assert.equal(await p.locator('#action').inputValue(),'knob');
 await p.locator('#keys button').nth(1).click();assert.ok((await p.locator('#frameText').innerText()).includes('Turn +'));
 await p.locator('#mixing').uncheck();assert.equal(await p.locator('#mixing').isChecked(),false);await p.locator('#mixing').check();
 await p.locator('#action').selectOption('hold');assert.equal(await p.locator('#amount').isDisabled(),true);await p.locator('#reset').click();
 await p.locator('.pose').nth(1).click();await p.locator('#left').click();assert.equal(await p.locator('#action').inputValue(),'tap');await p.locator('#keys button').nth(2).click();assert.ok((await p.locator('#frameText').innerText()).includes('Tap'));await p.locator('#reset').click();
 const dl=p.waitForEvent('download',{timeout:120000});await p.locator('#all').click();const download=await dl;await download.saveAs(out+'/PocketDJ-Ten-Pose-Kit.zip');
 await p.locator('#guides').uncheck();await p.locator('.pose').nth(5).click();await p.screenshot({path:out+'/P06.png'});await p.locator('.pose').nth(8).click();await p.screenshot({path:out+'/P09.png'});
 const mobile=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await mobile.goto('file://'+path.resolve(__dirname,'../../public/PocketDJ_Sprite_Studio.html'));await mobile.evaluate(()=>SpriteStudio.ready);await mobile.screenshot({path:out+'/Mobile.png',fullPage:true});
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.equal(errors.length,0,errors.join('\n'));
 fs.writeFileSync(out+'/validation.json',JSON.stringify(test,null,2));console.log(JSON.stringify(test));await b.close();
})().catch(err=>{console.error(err);process.exit(1)});
