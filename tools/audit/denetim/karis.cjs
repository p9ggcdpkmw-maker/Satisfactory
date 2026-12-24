// Yapay save haritaları: oyunun "Resource Node Randomization / Purity" ayarının sonucu gibi. karis_<ad>.json: nodes.js sırasıyla [tür,x,y,z,eşya,saflık]
const fs=require('fs'),N=require('/home/user/Satisfactory/shared/data/nodes.js').nodes,S='@DENET@/';
const rng=s=>()=>(s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0,((s^s>>>13)>>>0)/4294967296);
const kar=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const yaz=(ad,f)=>fs.writeFileSync(S+`karis_${ad}.json`,JSON.stringify(N.map((n,i)=>['node','frackingSatellite','frackingCore'].includes(n[2])?[n[2],n[3],n[4],n[5],...f(n,i)]:null)));
const P=['impure','normal','pure'];
for(const tohum of [1,2,3,4,5,6,7,8]){const r=rng(tohum*7919),ix=N.map((n,i)=>i).filter(i=>N[i][2]==='node'),yeni=kar(ix.map(i=>N[i][0]),r),res={};ix.forEach((i,k)=>res[i]=yeni[k]);
 const co=N.map((n,i)=>i).filter(i=>N[i][2]==='frackingCore'),cr=kar(co.map(i=>N[i][0]),r);co.forEach((i,k)=>res[i]=cr[k]);
 N.forEach((n,i)=>{if(n[2]!=='frackingSatellite')return;const c=co.reduce((a,b)=>Math.hypot(N[b][3]-n[3],N[b][4]-n[4])<Math.hypot(N[a][3]-n[3],N[a][4]-n[4])?b:a);res[i]=res[c]});
 yaz('rastgele'+tohum,(n,i)=>[res[i],P[Math.floor(r()*3)]])}
yaz('bozuk',n=>[n[0],'impure']);
yaz('boksitsiz',n=>[n[0]==='Desc_OreBauxite_C'?'Desc_OreIron_C':n[0],n[1]]);
yaz('varsayilan',n=>[n[0],n[1]]);

yaz('samsiz',n=>[n[0]==='Desc_SAM_C'?'Desc_OreIron_C':n[0],n[1]]);
{const say={};yaz('az',n=>{if(['Desc_OreIron_C','Desc_Water_C','Desc_NitrogenGas_C'].includes(n[0])||n[2]!=='node')return [n[0],'impure'];say[n[0]]=(say[n[0]]||0)+1;return say[n[0]]>2?['Desc_OreIron_C','impure']:[n[0],'impure']})}
