const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=require('path').resolve(__dirname,'../..');
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(R,p);if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(f)]||'');r.end(fs.readFileSync(f))}).listen(8098);
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];
pg.on('pageerror',e=>errs.push('PAGE '+e.message));pg.on('console',m=>m.type()==='error'&&errs.push('CON '+m.text()));
await pg.goto('http://localhost:8098/autopilot/index.html');await pg.waitForTimeout(2500);
console.log(await pg.evaluate(()=>{const d=RECIPES_MULTI['Diamonds'].recipes.map(r=>[r.id,r.machine,r.power,r.powerMin,r.powerMax]);return JSON.stringify({d,pa:MACHINES_DB['Particle Accelerator'].mw,fn:typeof recipeMW})}));
// exercise plan: every tab + a PA target
for(const t of ['templates','regional','analytics','autopilot']){await pg.evaluate(t=>switchTab(t),t);await pg.waitForTimeout(400)}
console.log(await pg.evaluate(()=>{state.targets={'Diamonds':30};const p=computeFullPlan();return JSON.stringify({ex:p.autoExactMachines,mw:p.autoMWByMachine,tot:p.autoConsumedMW})}));
await pg.goto('http://localhost:8098/cockpit/index.html');await pg.waitForTimeout(2000);
console.log(await pg.evaluate(()=>JSON.stringify(RECIPES['Diamonds'].map(r=>[r.id,r.power,r.powerMin,r.powerMax]))));
console.log(errs.filter(e=>!/cdn\.tailwindcss|fonts\.g/.test(e)).join('\n')||'NO ERRORS');await b.close();srv.close()})();
