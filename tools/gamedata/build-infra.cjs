// Altyapı yapım maliyetleri (ray, istasyon, tren, direk, asansör, ayırıcı, temel) ve makine başına altyapı oranı.
// Maliyet, Türkçe ad ve MW: kullanıcının Docs dosyaları (en-US.json + tr.json). Oran: kullanıcının kaydındaki üretim makinelerine en çok 60 m uzaktaki parçalar / üretim makinesi sayısı.
// Kullanım: node tools/gamedata/build-infra.cjs [veri-ham/oyun]  → shared/data/infra.js (ham dosyalar repoya girmez)
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..'), dir = path.resolve(process.argv[2] || path.join(R, 'veri-ham/oyun'));
const D = require(path.join(R, 'shared/data/gamedata.js')), load = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf16le').replace(/^\uFEFF/, '')).flatMap(x => x.Classes);
const en = load('en-US.json'), tr = Object.fromEntries(load('tr.json').map(c => [c.ClassName, c.mDisplayName])), by = Object.fromEntries(en.map(c => [c.ClassName, c]));
// [kısa ad, tarif, MW'ı okunacak bina]
const WANT = { rail: ['RailroadTrack'], station: ['TrainStation', 'Build_TrainStation_C'], platform: ['TrainDockingStation', 'Build_TrainDockingStation_C'], platformFluid: ['TrainDockingStationLiquid', 'Build_TrainDockingStationLiquid_C'], loco: ['Locomotive'], wagon: ['FreightWagon'], signal: ['RailroadBlockSignal'],
  truckStation: ['TruckStation', 'Build_TruckStation_C'], truck: ['Truck'], dronePort: ['DroneStation', 'Build_DroneStation_C'], drone: ['DroneTransport'],
  splitter: ['ConveyorAttachmentSplitter'], merger: ['ConveyorAttachmentMerger'], beltPole: ['ConveyorPole'], beltPoleStack: ['ConveyorPoleStackable'], powerPole: ['PowerPoleMk1'], powerWall: ['PowerPoleWall'], pipeSupport: ['PipeSupport'], foundation: ['Foundation_8x1_01'], wall: ['Wall_Concrete_8x4'], window: ['Wall_Concrete_8x4_Window_01'], pillar: ['PillarMiddle_Concrete'], cable: ['PowerLine'], powerTower: ['PowerTower'], pump: ['PipelinePumpMK2', 'Build_PipelinePumpMk2_C'],
  uploader: ['CentralStorage'], smartSplitter: ['ConveyorAttachmentSplitterSmart'], chest: ['StorageContainerMk2'], sink: ['ResourceSink'],
  lift1: ['ConveyorLiftMk1'], lift2: ['ConveyorLiftMk2'], lift3: ['ConveyorLiftMk3'], lift4: ['ConveyorLiftMk4'], lift5: ['ConveyorLiftMk5'] };
const parts = {};
for (const [k, [r, b]] of Object.entries(WANT)) {
  const c = by['Recipe_' + r + '_C']; if (!c) throw new Error('tarif yok: ' + r);
  const cost = [...c.mIngredients.matchAll(/\.([A-Za-z0-9_]+)'?"?,Amount=(\d+)/g)].map(m => [m[1], +m[2]]); cost.forEach(([i]) => { if (!D.items[i]) throw new Error('bilinmeyen eşya: ' + i); });
  parts[k] = { n: c.mDisplayName, tr: tr[c.ClassName] || c.mDisplayName, cost }; if (b) parts[k].mw = +by[b].mPowerConsumption;
}
const lm = /Min=([\d.]+),Max=([\d.]+)/.exec(by.Desc_Locomotive_C.mPowerConsumption); parts.loco.mwRange = [+lm[1], +lm[2]];
parts.rail.perM = +by.Build_RailroadTrack_C.mMeshLength / 100; // parça boyu (m)
{ const w = by.Build_PowerLine_C; Object.assign(parts.cable, { perM: +w.mLengthPerCost / 100, poleM: +w.mMaxLength / 100, towerM: +w.mMaxPowerTowerLength / 100 }); } parts.pump.headM = +by.Build_PipelinePumpMk2_C.mDesignPressure;
const lift = by.Build_ConveyorLiftMk1_C.mMeshHeight / 100;

const P = new Function(fs.readFileSync(path.join(R, 'assets/vendor/sf-save-parser.js'), 'utf8') + ';return SFSaveParser')(), b = fs.readFileSync(path.join(dir, 'guncel.sav')), log = console.log; console.log = () => {};
const s = P.Parser.ParseSave('k', b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); console.log = log;
const objs = Object.values(s.levels).flatMap(L => L.objects || []), t = o => (o.typePath || '').split('.').pop(), pos = o => o.transform.translation;
const PROD = /^Build_(SmelterMk1|FoundryMk1|ConstructorMk1|AssemblerMk1|ManufacturerMk1|OilRefinery|Blender|HadronCollider|Converter|QuantumEncoder|Packager)_C$/;
const mach = objs.filter(o => PROD.test(t(o))).map(pos), near = o => { const p = pos(o); return mach.some(m => Math.hypot(m.x - p.x, m.y - p.y) <= 6000 && Math.abs(m.z - p.z) <= 6000); };
const MAP = { Build_ConveyorAttachmentSplitter_C: 'splitter', Build_ConveyorAttachmentMerger_C: 'merger', Build_ConveyorPole_C: 'beltPole', Build_ConveyorPoleStackable_C: 'beltPoleStack', Build_PowerPoleMk1_C: 'powerPole', Build_PowerPoleWall_C: 'powerWall', Build_PipelineSupport_C: 'pipeSupport' };
const sum = {}, add = (k, n) => { sum[k] = (sum[k] || 0) + n; };
objs.forEach(o => {
  if (/PowerLine_C$/.test(t(o))) { const W = o.properties.mWireInstances, q = W && W.values[0] && W.values[0].properties.Locations.map(l => l.value); if (q && q.length === 2 && near({ transform: { translation: q[0] } })) add('cable', Math.max(1, Math.ceil(Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y, q[1].z - q[0].z) / 100 / parts.cable.perM))); return; }
  const k = t(o), lf = /^Build_ConveyorLiftMk(\d)_C$/.exec(k), bl = /^Build_ConveyorBeltMk(\d)_C$/.exec(k), pp = /^Build_Pipeline(MK2)?(_NoIndicator)?_C$/.exec(k); if (!MAP[k] && !lf && !bl && !pp || !near(o)) return;
  if (MAP[k]) return add(MAP[k], 1);
  if (lf) { const T = o.properties.mTopTransform.value.properties.Translation, h = Math.abs(T ? T.value.z : 0) / 100; return add('lift' + lf[1], Math.max(1, Math.ceil(h / lift - 1e-6))); }
  const sp = o.properties.mSplineData && o.properties.mSplineData.values; if (!sp) return; const q = sp.map(v => v.properties.Location.value); let m = 0; for (let i = 1; i < q.length; i++) m += Math.hypot(q[i].x - q[i - 1].x, q[i].y - q[i - 1].y, q[i].z - q[i - 1].z) / 100; // düz parça toplamı
  add(bl ? 'beltM' + bl[1] : pp[1] ? 'pipeM2' : 'pipeM1', m);
});
const lw = objs.find(o => /LightweightBuildableSubsystem$/.test(o.typePath || '')); // duvarlar hafif yapı listesinde
lw.specialProperties.buildables.forEach(g => { const k = g.typeReference.pathName.split('.').pop(); if (/Wall/.test(k)) g.instances.forEach(i => { if (near(i)) add(/Window/.test(k) ? 'window' : 'wall', 1); }); });
const ratio = Object.fromEntries(Object.entries(sum).sort().map(([k, v]) => [k, Math.round(v / mach.length * 1000) / 1000]));
fs.writeFileSync(path.join(R, 'shared/data/infra.js'), `// ÜRETİLDİ: node tools/gamedata/build-infra.cjs. Maliyet ve MW oyunun Docs dosyasından (calculated).
// ratio: örnek bir kayıtta üretim makinesi başına altyapı (lift: 2 m asansör parçası, beltM/pipeM: metre); başka fabrikaya uygulanınca estimated.
(function (g) {
  const api = ${JSON.stringify({ parts, ratio, sampleMachines: mach.length }).replace(/("[A-Za-z0-9]+":\{"n")/g, '\n    $1').replace(',"ratio"', ',\n  "ratio"')};
  g.SFInfra = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`);
console.log(mach.length, 'makine', ratio, Object.values(parts).map(p => p.tr).join(' | '));
