// Zaman benzetimi: node benzet.cjs <plan.json> [saat] [mod]   mod: tohumsuz | duzbol | vanasiz | depodolu | esit (döngüye öncelik yok)
const J=require(process.argv[2]),H=+(process.argv[3]||40),mod=process.argv[4]||'';const n=i=>J.items[i].n,sol=i=>J.items[i].f==='Solid',DT=2/60; // dk
const R=J.rows.map(r=>({name:r.name,i:r.i.map(([i,q])=>({i,q})),o:r.o.map(([i,q])=>({i,q})),mw:r.mw,buf:{},run:0,late:0}));
const raw={};J.raw.forEach(r=>raw[r.item]=r.rate);(J.hand||[]).forEach(h=>{raw[h.item]=(raw[h.item]||0)+h.rate});
const tg={};J.targets.forEach(t=>tg[t.item]=(tg[t.item]||0)+t.rate);Object.entries(J.depotExtra||{}).forEach(([i,q])=>tg[i]=(tg[i]||0)+q);
const plants=J.fuels.filter(f=>f.fuel).map(f=>({name:f.gen+' '+f.fuel,i:[{i:f.fuel,q:f.rate},...(f.water?[{i:'Desc_Water_C',q:f.water}]:[])],o:[],mw:-(f.mw||f.powerMW||0),buf:{},run:0,late:0,plant:1}));
const M=R.concat(plants),items=[...new Set(M.flatMap(m=>[...m.i,...m.o].map(x=>x.i)).concat(Object.keys(raw)))];
const made={};R.forEach(r=>r.o.forEach(x=>made[x.i]=(made[x.i]||0)+x.q));Object.entries(raw).forEach(([i,q])=>made[i]=(made[i]||0)+q);
// sıfırdan başlayamayan döngüler: iç kenarlar öncelikli
const ok=new Set(Object.keys(raw));const close=()=>{for(let c=true;c;){c=false;R.forEach(r=>{if(r.i.every(x=>ok.has(x.i)))r.o.forEach(x=>{if(!ok.has(x.i)){ok.add(x.i);c=true}})})}};close();const seeds=[];
const stuck=()=>R.filter(r=>!r.i.every(x=>ok.has(x.i)));while(stuck().length){const cand=[...new Set(stuck().flatMap(r=>r.i.map(x=>x.i)))].filter(i=>!ok.has(i)&&sol(i));let best=null,bn=-1;for(const c of cand){const sv=new Set(ok);ok.add(c);close();const k=ok.size;ok.clear();sv.forEach(x=>ok.add(x));if(k>bn){bn=k;best=c}}seeds.push(best);ok.add(best);close()}
console.log('tohum gereken:',seeds.map(n).join(', ')||'yok');
// SCC ile tohumlu döngünün iç kenarları
const reach=(a,b)=>{const s=new Set([a]),q=[a];while(q.length){const v=q.pop();for(const x of R[v].o)R.forEach((r,k)=>{if(!s.has(k)&&r.i.some(y=>y.i===x.i)){s.add(k);q.push(k)}})}return s.has(b)};
const seedLoop=new Set();(seeds.length?seeds:['Desc_Rubber_C']).forEach(sd=>R.forEach((r,k)=>{if(r.i.some(x=>x.i===sd))R.forEach((q,m)=>{if(q.o.some(x=>x.i===sd)&&reach(k,m)){R.forEach((_,z)=>{if(reach(k,z)&&reach(z,k))seedLoop.add(z)})}})}));
console.log('öncelikli döngü:',[...seedLoop].map(k=>R[k].name).join(' ⇄ '));
const pool={},cap={},depot={},dcap={},sunk={};items.forEach(i=>{pool[i]=0;cap[i]=sol(i)?Math.max(50,(made[i]||0)*0.5):Math.max(20,(made[i]||0)*0.15);depot[i]=0;dcap[i]=tg[i]?tg[i]*120*(mod==='depodolu'?0.01:1):0;sunk[i]=0});
const cons={};M.forEach((m,k)=>m.i.forEach(x=>{(cons[x.i]=cons[x.i]||[]).push({m,q:x.q,pr:mod!=='esit'&&seedLoop.has(k)&&!m.plant?0:m.plant?0:1})}));
M.forEach(m=>m.i.forEach(x=>{m.buf[x.i]=0}));if(mod!=='tohumsuz')seeds.forEach(i=>{pool[i]=Math.min(cap[i],100)});
const water='Desc_Water_C',N=Math.round(H*60/DT),half=Math.round(N/2);let peak=0,low=1e9;const hist=[];
const waterBack=R.filter(r=>r.o.some(x=>x.i===water)).reduce((a,r)=>a+r.o.find(x=>x.i===water).q,0);
for(let t=0;t<N;t++){
 // madenler
 for(const i in raw){const sp=cap[i]-pool[i];let q=Math.min(raw[i]*DT,Math.max(0,sp));if(i===water&&mod!=='vanasiz')q=Math.min(q,Math.max(0,cap[i]*0.6-pool[i]));pool[i]+=q}
 // dağıtım
 for(const i of items){const cs=cons[i]||[];let av=pool[i];const bcap=c=>Math.max(c.q*0.5,c.q*DT*2);
  const give=(list)=>{let act=list.filter(c=>c.m.buf[i]<bcap(c)-1e-12);let g=0;while(av>1e-9&&act.length&&g++<6){const sh=av/act.length;act=act.filter(c=>{const v=Math.min(sh,bcap(c)-c.m.buf[i],c.q*DT*3);c.m.buf[i]+=v;av-=v;return bcap(c)-c.m.buf[i]>1e-9&&v>=sh-1e-12})}};
  if(mod==='duzbol'){const nD=dcap[i]>depot[i]?1:0,k=cs.length+nD;if(nD&&av>0){const v=Math.min(av/k,240*DT,dcap[i]-depot[i]);depot[i]+=v;av-=v}give(cs)}else{give(cs.filter(c=>c.pr===0));give(cs.filter(c=>c.pr===1))}
  if(mod!=='duzbol'&&dcap[i]>depot[i]&&av>cap[i]*0.5){const v=Math.min(av-cap[i]*0.5,240*DT,dcap[i]-depot[i]);depot[i]+=v;av-=v}
  if(sol(i)&&J.items[i].s>0&&av>cap[i]*0.9&&!(dcap[i]>depot[i]&&av<cap[i]*0.98)){const v=av-cap[i]*0.9;sunk[i]+=v;av-=v}
  pool[i]=av}
 // çalışma
 let mw=0,sup=0;for(const m of M){let f=1;for(const x of m.i)f=Math.min(f,m.buf[x.i]/(x.q*DT));for(const x of m.o)f=Math.min(f,Math.max(0,cap[x.i]*1.05-pool[x.i])/(x.q*DT));f=Math.max(0,Math.min(1,f));for(const x of m.i)m.buf[x.i]-=x.q*DT*f;for(const x of m.o)pool[x.i]+=x.q*DT*f;m.run+=f;if(t>=half)m.late+=f;if(m.plant)sup+=f*-m.mw;else mw+=m.mw*f}
 if(t>=half){peak=Math.max(peak,mw);low=Math.min(low,sup)}
 if(t%Math.round(N/8)===0)hist.push([Math.round(t*DT/60)+'sa',Math.round(mw)]);
}
const bw=R.find(r=>/Ballistic/.test(r.name));if(bw)console.log('BW dakikada (son yarı):',(bw.late/(N-half)*bw.o[0].q).toFixed(4));
const idle=M.map(m=>[m.late/(N-half),m.name]).sort((a,b)=>a[0]-b[0]);console.log('son yarıda en az çalışanlar:');idle.filter(x=>x[0]<0.995).slice(0,22).forEach(x=>console.log('  %'+(x[0]*100).toFixed(1),x[1]));if(!idle.some(x=>x[0]<0.995))console.log('  hepsi %99,5 üstü');
const empty=Object.keys(tg).filter(i=>depot[i]<dcap[i]*0.98);console.log('dolmayan Depot:',empty.map(i=>n(i)+' %'+(100*depot[i]/dcap[i]).toFixed(0)).join(', ')||'yok');console.log('güç zaman içinde',hist.map(h=>h.join(':')).join(' '),'| santral en düşük',Math.round(low));
