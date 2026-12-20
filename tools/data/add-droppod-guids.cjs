// Hard Drive kapsüllerine GUID ekler: shared/data/collectibles.js harddrive satırlarının 6. elemanı = mDropPodGuid (HEX-HEX-HEX-HEX).
// Girdi: FModel ile Persistent_Level.umap'tan süzülmüş drop_pods_guid.json ([{name, props:{mDropPodGuid}}]); ham dosya repoya girmez.
// Kullanım: node tools/data/add-droppod-guids.cjs <drop_pods_guid.json>
const fs = require('fs'), f = 'shared/data/collectibles.js', G = new Map(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).map(g => [g.name, g.props.mDropPodGuid]));
let s = fs.readFileSync(f, 'utf8'), n = 0;
const C = require('../../' + f);
C.items.forEach(it => { if (it[0] === 'harddrive' && G.has(it[4])) { it[5] = G.get(it[4]); n++; } });
C.meta.guidNote = 'harddrive satırı 6. eleman: mDropPodGuid (oyun 1.2.5.3, FModel). Save mLootedDropPods (4 x uint32) ile eşlenir.';
const head = s.slice(0, s.indexOf('(function(g)'));
fs.writeFileSync(f, head + '(function(g){g.SFCollect=' + JSON.stringify({ meta: C.meta, items: C.items }) + ";if(typeof module!=='undefined')module.exports=g.SFCollect;})(typeof globalThis!=='undefined'?globalThis:this);\n");
console.log('guid eklendi:', n, '/', C.items.filter(i => i[0] === 'harddrive').length);
