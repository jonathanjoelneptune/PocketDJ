const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const out=read('ui.html').replace('__RIG__',()=>read('rig.js')).replace('__ASSETS__',()=>read('assets.json')).replace('__APP__',()=>read('app.js'));
fs.writeFileSync(path.join(__dirname,'../../public/PocketDJ_Sprite_Studio.html'),out);
console.log('Built offline studio:',out.length,'bytes');
