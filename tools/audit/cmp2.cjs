const fs=require('fs'),vm=require('vm'),path=require('path');
const R=require('path').resolve(__dirname,'../..');
const rd=d=>fs.readdirSync(R+'/'+d).filter(f=>/^\d\d-.*\.js$/.test(f)&&!f.startsWith('99')).sort().map(f=>fs.readFileSync(R+'/'+d+'/'+f,'utf8')).join('\n');
const ctx={document:{getElementById:()=>null,addEventListener(){},querySelectorAll:()=>[],body:{}},localStorage:{getItem:()=>null,setItem(){}},window:{},console};
const A=vm.runInNewContext(rd('autopilot/js').split('\n// ====')[0]?'':'' ,ctx);
// autopilot: run only data sections 01-05
const shared=fs.readFileSync(R+'/shared/machines.js','utf8')+'\n'+fs.readFileSync(R+'/shared/recipes.js','utf8');
const apFiles=shared+'\n'+fs.readdirSync(R+'/autopilot/js').filter(f=>/^0[1-5]-/.test(f)).sort().map(f=>fs.readFileSync(R+'/autopilot/js/'+f,'utf8')).join('\n');
const ap=vm.runInNewContext(apFiles+'\n;({RECIPES_MULTI,MACHINES_DB,RAW_EXTRACTORS,WORLD_MAX_CAPS})',{...ctx});
const ck=vm.runInNewContext(shared+'\n'+fs.readFileSync(R+'/cockpit/js/app.js','utf8').split('\n').slice(0,1400).join('\n')+'\n;({RECIPES,ITEMS})',{...ctx}).RECIPES;
fs.writeFileSync(__dirname+'/app.json',JSON.stringify({ap,ck},null,0));
console.log(Object.keys(ap.RECIPES_MULTI).length,'ap items',Object.keys(ck).length,'ck items');
