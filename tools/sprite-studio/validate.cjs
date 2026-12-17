/* Run with playwright and a Chromium executable or the installed Playwright browser. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(process.argv[2]||'/tmp/pocketdj-studio-validation');
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:1480,height:940},acceptDownloads:true});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('file://'+path.resolve(__dirname,'../../public/PocketDJ_Sprite_Studio.html'));
 await p.evaluate(()=>SpriteStudio.ready);
 assert.equal(await p.locator('.pose').count(),10);
 const test=await p.evaluate(async()=>{
  let studio=SpriteStudio,checks=[],rest=[],layerFrames=[],maxReach=0;
  let hash=c=>{let b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,h=2166136261;for(let i=0;i<b.length;i+=4){if(b[i+3]){h=Math.imul(h^i,16777619);h=Math.imul(h^b[i],16777619);h=Math.imul(h^b[i+1],16777619);}}return h>>>0};
  for(let p of studio.presets){
   if(!studio.valid(p))throw Error(p.id+' invalid');
   let base=studio.composite(p,0,0,0),changed=studio.composite(p,1,3,1),baseHash=hash(base.canvas),restHash=baseHash;rest.push(baseHash);
   const h0=hash(base.layer.head),h1=hash(changed.layer.head),l0=hash(base.layer.left),l1=hash(changed.layer.left),r0=hash(base.layer.right),r1=hash(changed.layer.right);
   if(h0===h1)throw Error(p.id+' head stuck');
   if(p.left.target==='left'||p.left.target==='right'){if(l0===l1)throw Error(p.id+' left arm stuck')}
   if(p.right.target==='left'||p.right.target==='right'){if(r0===r1)throw Error(p.id+' right arm stuck')}
   for(let s of ['left','right'])for(let k=0;k<4;k++){
    let r=studio.solve(p,s,k,12),d=studio.DECKS[r.target];maxReach=Math.max(maxReach,r.reach);
    if(d&&Math.hypot((r.point[0]-d.x)/d.rx,(r.point[1]-d.y)/d.ry)>1.05)throw Error(p.id+' contact leaves platter '+s+' '+k);
    if(r.wrist[1]<=r.elbow[1]||r.elbow[1]<=r.shoulder[1])throw Error(p.id+' inverted sleeve');
   }
   for(let l=0;l<4;l++)for(let r=0;r<4;r++)for(let h=0;h<4;h++){
     // Rendering all independent combinations tests every possible frame pairing.
     const x=studio.composite(p,l,r,h);if(x.canvas.width!==582||x.canvas.height!==652)throw Error('wrong canvas');checks.push(p.id+':'+l+r+h);
   }
   layerFrames.push({id:p.id,rest:baseHash,headChanges:h0!==h1,leftChanges:l0!==l1,rightChanges:r0!==r1});
  }
  return {count:checks.length,poses:layerFrames,distinct:new Set(rest).size,maxReach};
 });
 assert.equal(test.count,640);assert.equal(test.distinct,10);
 // Pointer manipulation plus JSON round trip and export.
 await p.getByRole('button',{name:'Reset pose'}).click();await p.screenshot({path:out+'/Studio.png'});
 let box=await p.locator('#preview').boundingBox();let fingertip=await p.evaluate(()=>SpriteStudio.presets[0].left.contact);
 await p.mouse.move(box.x+fingertip[0]*box.width/582,box.y+fingertip[1]*box.height/652);await p.mouse.down();await p.mouse.move(box.x+(fingertip[0]+10)*box.width/582,box.y+fingertip[1]*box.height/652,{steps:5});await p.mouse.up();
 assert.equal(await p.locator('#cx').inputValue(),String(fingertip[0]+10));
 const projectEvent=p.waitForEvent('download');await p.locator('#project').click();await (await projectEvent).saveAs(out+'/Edited.json');
 const project=JSON.parse(fs.readFileSync(out+'/Edited.json'));assert.equal(project.poses[0].left.contact[0],fingertip[0]+10);
 await p.locator('#reset').click();await p.locator('#load').setInputFiles(out+'/Edited.json');await p.waitForFunction(()=>document.querySelector('#status').textContent==='Project loaded.');assert.equal(await p.locator('#cx').inputValue(),String(fingertip[0]+10));await p.locator('#reset').click();
 const dl=p.waitForEvent('download',{timeout:120000});await p.locator('#all').click();const download=await dl;await download.saveAs(out+'/PocketDJ-Ten-Pose-Kit.zip');
 await p.locator('#guides').uncheck();
 await p.locator('.pose').nth(8).click();await p.screenshot({path:out+'/P09.png'});
 const mobile=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await mobile.goto('file://'+path.resolve(__dirname,'../../public/PocketDJ_Sprite_Studio.html'));await mobile.evaluate(()=>SpriteStudio.ready);await mobile.screenshot({path:out+'/Mobile.png',fullPage:true});
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.equal(errors.length,0,errors.join('\n'));
 fs.writeFileSync(out+'/validation.json',JSON.stringify(test,null,2));console.log(JSON.stringify(test));await b.close();
})().catch(err=>{console.error(err);process.exit(1)});
