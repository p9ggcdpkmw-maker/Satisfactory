// Su yüzeyi yüksekliği noktaları: FModel ile Persistent_Level.umap'tan süzülmüş water_geometry.json -> shared/data/water-z.js
// Kullanım: node tools/data/build-water-z.cjs <water_geometry.json>   (ham dosya repoya girmez)
// Kullanılan: BP_Water_C (düzlem), BP_LakeWater_C, BP_TranslucentWater_C, okyanus spline noktaları (z = yüzey). KULLANILMAYAN: FGWaterVolume (kutunun ortası yüzeyin ~25 m altında), şelale (dip/üst belirsiz).
// pts: [x_cm, y_cm, z_cm, tür(p düzlem, l göl, t yarı saydam, o okyanus), ölçek_x, ölçek_y]
const fs = require('fs'), d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), K = { BP_Water_C: 'p', BP_LakeWater_C: 'l', BP_TranslucentWater_C: 't', BPW_OceanSplineTool_02_C: 'o' }, r = Math.round, pts = [];
d.forEach(x => { const k = K[x.type]; if (!k) return; pts.push([r(x.center.x_cm), r(x.center.y_cm), r(x.center.z_cm), k, +(x.scale.x).toFixed(2), +(x.scale.y).toFixed(2)]); (x.spline_points || []).forEach(p => pts.push([r(p.x_cm), r(p.y_cm), r(p.z_cm), 'o', 0, 0])); });
const meta = { source: 'FModel, oyun 1.2.5.3 Persistent_Level.umap (kullanıcı çıkardı)', status: 'estimated', unit: 'cm (oyun koordinatı)', note: 'Su yüzeyi z noktaları; göl/nehir kıyı çizgisi yok, yalnız merkez (ve okyanus spline) noktası. Ölçek birimi doğrulanmadı.', count: pts.length };
fs.writeFileSync('shared/data/water-z.js', '// ÜRETİLDİ: tools/data/build-water-z.cjs. Elle düzenleme. ' + meta.source + '\n(function(g){g.SFWaterZ=' + JSON.stringify({ meta, pts }) + ";if(typeof module!=='undefined')module.exports=g.SFWaterZ;})(typeof globalThis!=='undefined'?globalThis:this);\n");
console.log(pts.length, 'nokta');
