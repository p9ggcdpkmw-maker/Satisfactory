// Ortak makine tablosu (MW). Değişken güçlü makinelerde mw=aralık ortalaması yalnızca yedek değerdir;
// tarife özgü güç shared/recipes.js içindeki power alanındadır.
const SHARED_MACHINES = {
  "Miner Mk.3": { tr: "Maden Çıkarıcı Mk.3", en: "Miner Mk.3", mw: 45 },
  "Water Extractor": { tr: "Su Çıkarıcı", en: "Water Extractor", mw: 20 },
  "Oil Extractor": { tr: "Petrol Çıkarıcı", en: "Oil Extractor", mw: 40 },
  "Resource Well Pressurizer": { tr: "Kaynak Kuyusu Basınçlandırıcı", en: "Resource Well Pressurizer", mw: 150 },
  "Smelter": { tr: "İzabe Fırını (Smelter)", en: "Smelter", mw: 4 },
  "Foundry": { tr: "Dökümhane (Foundry)", en: "Foundry", mw: 16 },
  "Constructor": { tr: "Üretici (Constructor)", en: "Constructor", mw: 4 },
  "Assembler": { tr: "Montajcı (Assembler)", en: "Assembler", mw: 15 },
  "Manufacturer": { tr: "İmalatçı (Manufacturer)", en: "Manufacturer", mw: 55 },
  "Packager": { tr: "Paketleyici (Packager)", en: "Packager", mw: 10 },
  "Refinery": { tr: "Rafineri (Refinery)", en: "Refinery", mw: 30 },
  "Blender": { tr: "Karıştırıcı (Blender)", en: "Blender", mw: 75 },
  "Particle Accelerator": { tr: "Parçacık Hızlandırıcı", en: "Particle Accelerator", mw: 875, mwMin: 250, mwMax: 1500 },
  "Converter": { tr: "Dönüştürücü (Converter)", en: "Converter", mw: 250, mwMin: 100, mwMax: 400 },
  "Quantum Encoder": { tr: "Kuantum Kodlayıcı", en: "Quantum Encoder", mw: 1000, mwMin: 0, mwMax: 2000 }
};
