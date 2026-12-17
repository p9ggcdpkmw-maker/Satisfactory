// Kullanım: node tools/data/import-collectibles.cjs <collectibles.json>
// satisfactorytools.com'un harita verisinden (oyun 1.2.5.0) shared/data/collectibles.js üretir.
const fs=require('fs');
const src=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const T={BP_WAT1_C:'sloop',BP_WAT2_C:'mercer',BP_Crystal_C:'slug_blue',BP_Crystal_mk2_C:'slug_yellow',BP_Crystal_mk3_C:'slug_purple'};
const r=v=>Math.round(v);
const items=[];
for(const p of src.pickups){const t=T[p.class];if(t)items.push([t,r(p.location[0]),r(p.location[1]),r(p.location[2]),p.name]);}
for(const d of src.dropPods)items.push(['harddrive',r(d.location[0]),r(d.location[1]),r(d.location[2]),d.name]);
const count={};items.forEach(i=>count[i[0]]=(count[i[0]]||0)+1);
const meta={source:'satisfactorytools.com (api.new.satisfactorytools.com/data/world/collectibles), oyun '+src.gameVersion,status:'imported',note:'Oyundan çıkarılmış konumlar; bu projede oyun içinde ayrıca doğrulanmadı.',count,types:['sloop','mercer','slug_blue','slug_yellow','slug_purple','harddrive']};
const head='// Toplanabilir konumları (Somersloop, Mercer Sphere, Power Slug, Hard Drive). items: [tür, x, y, z, oyun içi nesne adı] (cm, düğümlerle aynı koordinat sistemi).\n// Kaynak: satisfactorytools.com harita verisi, oyun '+src.gameVersion+'. Üretici: tools/data/import-collectibles.cjs\n';
fs.writeFileSync('shared/data/collectibles.js',head+'(function(g){g.SFCollect='+JSON.stringify({meta,items})+";if(typeof module!=='undefined')module.exports=g.SFCollect;})(typeof globalThis!=='undefined'?globalThis:this);\n");
console.log(count,items.length);
