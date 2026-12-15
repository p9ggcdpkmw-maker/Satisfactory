let currentLang = 'tr';
let recipeMode = 'meta';
let activeCanvasMode = 'biomes';
let activeTplCat = 'ALL';

let targets = {
  "Ballistic Warp Drive": 2,
  "AI Expansion Server": 2,
  "Biochemical Sculptor": 2,
  "Nuclear Pasta": 2
};

let customRecipes = {};
let customClocks = {};
let customBiomes = {};
let inspectedItem = "Ballistic Warp Drive";
let selectedTemplates = {};
let templateBiomes = {};
let completedTasks = {};

const BIOMES = {
  grass: { tr: "Grass Fields (Çayırlar)", en: "Grass Fields", railTr: "Ana Hat: Batı-Güney Besleme", railEn: "Mainline: West-South Feeder" },
  rocky: { tr: "Rocky Desert (Kayalık Çöl)", en: "Rocky Desert", railTr: "Kuzey Çelik & HMF Ekspres Hattı", railEn: "North Steel & HMF Express Line" },
  northern: { tr: "Northern Forest (Kuzey Ormanı)", en: "Northern Forest", railTr: "Elektronik & Kuvars Ring Hattı", railEn: "Electronics & Quartz Ring Line" },
  goldcoast: { tr: "Gold Coast / Petrol Kıyısı", en: "Gold Coast / Blue Crater", railTr: "Kıyı Yakıt & Plastik Tanker Hattı", railEn: "Coastal Fuel & Plastic Tanker Line" },
  swamp: { tr: "Red Jungle / Bataklık", en: "Red Jungle / Swamp", railTr: "Boksit & Nükleer İzole Ray Hattı", railEn: "Bauxite & Nuclear Isolated Rail" },
  dune: { tr: "Dune Desert (Kum Çölü)", en: "Dune Desert", railTr: "Doğu Kuantum & Ficsonium Ana Hattı", railEn: "East Quantum & Ficsonium Trunk Line" }
};

const ITEMS = {
  "Iron Ore": { tr: "Demir Cevheri", raw: true, biome: "rocky" },
  "Copper Ore": { tr: "Bakır Cevheri", raw: true, biome: "rocky" },
  "Limestone": { tr: "Kireçtaşı", raw: true, biome: "grass" },
  "Coal": { tr: "Kömür", raw: true, biome: "rocky" },
  "Caterium Ore": { tr: "Kateryum Cevheri", raw: true, biome: "northern" },
  "Raw Quartz": { tr: "Ham Kuvars", raw: true, biome: "northern" },
  "Sulfur": { tr: "Sülfür", raw: true, biome: "northern" },
  "Crude Oil": { tr: "Ham Petrol", raw: true, biome: "goldcoast" },
  "Bauxite": { tr: "Boksit", raw: true, biome: "swamp" },
  "Nitrogen Gas": { tr: "Azot Gazı", raw: true, biome: "swamp" },
  "Uranium": { tr: "Uranyum", raw: true, biome: "dune" },
  "SAM": { tr: "SAM Cevheri", raw: true, biome: "dune" },
  "Water": { tr: "Su", raw: true, biome: "goldcoast" },

  "Iron Ingot": { tr: "Demir Külçesi", biome: "rocky" },
  "Copper Ingot": { tr: "Bakır Külçesi", biome: "rocky" },
  "Caterium Ingot": { tr: "Kateryum Külçesi", biome: "northern" },
  "Steel Ingot": { tr: "Çelik Külçesi", biome: "rocky" },
  "Aluminum Ingot": { tr: "Alüminyum Külçesi", biome: "swamp" },
  "Ficsite Ingot": { tr: "Ficsite Külçesi", biome: "dune" },

  "Concrete": { tr: "Beton", biome: "grass" },
  "Iron Plate": { tr: "Demir Plaka", biome: "grass" },
  "Iron Rod": { tr: "Demir Çubuk", biome: "grass" },
  "Wire": { tr: "Kablo Teli", biome: "grass" },
  "Cable": { tr: "Kablo", biome: "grass" },
  "Screw": { tr: "Vida", biome: "grass" },
  "Copper Sheet": { tr: "Bakır Levha", biome: "northern" },
  "Steel Beam": { tr: "Çelik Kiriş", biome: "rocky" },
  "Steel Pipe": { tr: "Çelik Boru", biome: "rocky" },
  "Quickwire": { tr: "Hızlı Tel", biome: "northern" },
  "Quartz Crystal": { tr: "Kuvars Kristali", biome: "northern" },
  "Silica": { tr: "Silika", biome: "northern" },
  "Black Powder": { tr: "Barut", biome: "northern" },
  "Smokeless Powder": { tr: "Dumansız Barut", biome: "goldcoast" },
  "Empty Canister": { tr: "Boş Bidon", biome: "goldcoast" },
  "Empty Fluid Tank": { tr: "Boş Basınç Tankı", biome: "swamp" },
  "Packaged Water": { tr: "Paketli Su", biome: "goldcoast" },
  "Packaged Turbofuel": { tr: "Paketli Turbo Yakıt", biome: "goldcoast" },
  "Packaged Rocket Fuel": { tr: "Paketli Roket Yakıtı", biome: "goldcoast" },

  "Heavy Oil Residue": { tr: "Ağır Petrol Kalıntısı", biome: "goldcoast" },
  "Polymer Resin": { tr: "Polimer Reçine", biome: "goldcoast" },
  "Plastic": { tr: "Plastik", biome: "goldcoast" },
  "Rubber": { tr: "Kauçuk", biome: "goldcoast" },
  "Petroleum Coke": { tr: "Petrol Koku", biome: "goldcoast" },
  "Fuel": { tr: "Yakıt", biome: "goldcoast" },
  "Turbofuel": { tr: "Turbo Yakıt", biome: "goldcoast" },
  "Compacted Coal": { tr: "Sıkıştırılmış Kömür", biome: "northern" },
  "Sulfuric Acid": { tr: "Sülfürik Asit", biome: "swamp" },
  "Nitric Acid": { tr: "Nitrik Asit", biome: "swamp" },
  "Rocket Fuel": { tr: "Roket Yakıtı", biome: "goldcoast" },
  "Ionized Fuel": { tr: "İyonize Yakıt", biome: "dune" },

  "Alumina Solution": { tr: "Alümina Çözeltisi", biome: "swamp" },
  "Aluminum Scrap": { tr: "Alüminyum Hurdası", biome: "swamp" },
  "Alclad Aluminum Sheet": { tr: "Alclad Alüminyum Levha", biome: "swamp" },
  "Aluminum Casing": { tr: "Alüminyum Muhafaza", biome: "swamp" },

  "Reinforced Iron Plate": { tr: "Güçlendirilmiş Plaka", biome: "rocky" },
  "Rotor": { tr: "Rotor", biome: "rocky" },
  "Modular Frame": { tr: "Modüler Çerçeve", biome: "rocky" },
  "Encased Industrial Beam": { tr: "Kaplamalı Kiriş", biome: "rocky" },
  "Stator": { tr: "Stator", biome: "rocky" },
  "Motor": { tr: "Motor", biome: "rocky" },
  "Heavy Modular Frame": { tr: "Ağır Modüler Çerçeve", biome: "rocky" },
  "Circuit Board": { tr: "Devre Kartı", biome: "northern" },
  "AI Limiter": { tr: "YZ Sınırlayıcı", biome: "northern" },
  "High-Speed Connector": { tr: "Yüksek Hızlı Bağlayıcı", biome: "northern" },
  "Crystal Oscillator": { tr: "Kristal Osilatör", biome: "northern" },
  "Computer": { tr: "Bilgisayar", biome: "northern" },
  "Supercomputer": { tr: "Süper Bilgisayar", biome: "northern" },
  "Radio Control Unit": { tr: "Radyo Kontrol Ünitesi", biome: "swamp" },
  "Cooling System": { tr: "Soğutma Sistemi", biome: "swamp" },
  "Fused Modular Frame": { tr: "Kaynaşmış Modüler Çerçeve", biome: "swamp" },
  "Turbo Motor": { tr: "Turbo Motor", biome: "swamp" },
  "Heat Sink": { tr: "Isı Emici", biome: "swamp" },
  "Battery": { tr: "Batarya", biome: "swamp" },
  "Electromagnetic Control Rod": { tr: "Elektromanyetik Çubuk", biome: "northern" },
  "Copper Powder": { tr: "Bakır Tozu", biome: "dune" },
  "Pressure Conversion Cube": { tr: "Basınç Dönüşüm Küpü", biome: "swamp" },

  "Encased Uranium Cell": { tr: "Kaplamalı Uranyum Hücresi", biome: "swamp" },
  "Uranium Fuel Rod": { tr: "Uranyum Yakıt Çubuğu", biome: "swamp" },
  "Uranium Waste": { tr: "Uranyum Atığı", biome: "swamp" },
  "Non-fissile Uranium": { tr: "Bölünemeyen Uranyum", biome: "swamp" },
  "Plutonium Pellet": { tr: "Plütonyum Peleti", biome: "swamp" },
  "Encased Plutonium Cell": { tr: "Kaplamalı Plütonyum Hücresi", biome: "swamp" },
  "Plutonium Fuel Rod": { tr: "Plütonyum Yakıt Çubuğu", biome: "swamp" },
  "Plutonium Waste": { tr: "Plütonyum Atığı", biome: "dune" },
  "Ficsonium": { tr: "Ficsonium", biome: "dune" },
  "Ficsonium Fuel Rod": { tr: "Ficsonium Yakıt Çubuğu", biome: "dune" },

  "Reanimated SAM": { tr: "Canlandırılmış SAM", biome: "dune" },
  "SAM Fluctuator": { tr: "SAM Dalgalandırıcı", biome: "dune" },
  "Diamonds": { tr: "Elmas", biome: "dune" },
  "Time Crystal": { tr: "Zaman Kristali", biome: "dune" },
  "Dark Matter Residue": { tr: "Karanlık Madde Kalıntısı", biome: "dune" },
  "Dark Matter Crystal": { tr: "Karanlık Madde Kristali", biome: "dune" },
  "Excited Photonic Matter": { tr: "Uyarılmış Fotonik Madde", biome: "dune" },
  "Ficsite Trigon": { tr: "Ficsite Üçgeni", biome: "dune" },
  "Superposition Oscillator": { tr: "Süperpozisyon Osilatörü", biome: "dune" },
  "Neural-Quantum Processor": { tr: "Nöral-Kuantum İşlemci", biome: "dune" },
  "Singularity Cell": { tr: "Tekillik Hücresi", biome: "dune" },
  "Synthetic Power Shard": { tr: "Sentetik Güç Parçası", biome: "dune" },
  "Alien Power Matrix": { tr: "Uzaylı Güç Matrisi", biome: "dune" },

  "Smart Plating": { tr: "Akıllı Kaplama", biome: "rocky" },
  "Versatile Framework": { tr: "Çok Yönlü İskelet", biome: "rocky" },
  "Automated Wiring": { tr: "Otomatik Kablolama", biome: "northern" },
  "Modular Engine": { tr: "Modüler Motor", biome: "rocky" },
  "Adaptive Control Unit": { tr: "Uyarlanabilir Kontrol Ünitesi", biome: "northern" },
  "Assembly Director System": { tr: "Montaj Direktör Sistemi", biome: "northern" },
  "Magnetic Field Generator": { tr: "Manyetik Alan Jeneratörü", biome: "northern" },
  "Thermal Propulsion Rocket": { tr: "Termal İtki Roketi", biome: "swamp" },
  "Nuclear Pasta": { tr: "Nükleer Makarna", biome: "dune" },
  "Biochemical Sculptor": { tr: "Biyokimyasal Heykeltıraş", biome: "swamp" },
  "AI Expansion Server": { tr: "YZ Genişletme Sunucusu", biome: "dune" },
  "Ballistic Warp Drive": { tr: "Balistik Büküm Sürücüsü", biome: "dune" }
};

const TARGET_ITEMS = [
  "Ballistic Warp Drive",
  "AI Expansion Server",
  "Biochemical Sculptor",
  "Nuclear Pasta",
  "Thermal Propulsion Rocket",
  "Assembly Director System",
  "Magnetic Field Generator",
  "Ficsonium Fuel Rod",
  "Plutonium Fuel Rod",
  "Uranium Fuel Rod",
  "Ionized Fuel",
  "Rocket Fuel",
  "Supercomputer",
  "Turbo Motor",
  "Fused Modular Frame",
  "Heavy Modular Frame",
  "Alien Power Matrix",
  "Iron Rod"
];

const RECIPES = {
  "Iron Ingot": [
    { id: "std_iron", nameTr: "Standart: Demir Külçesi", nameEn: "Standard: Iron Ingot", alt: false, meta: false, machine: "Smelter", power: 4, out: 30, inputs: { "Iron Ore": 30 } },
    { id: "pure_iron", nameTr: "Alt: Saf Demir Külçesi", nameEn: "Alt: Pure Iron Ingot", alt: true, meta: true, machine: "Refinery", power: 30, out: 65, inputs: { "Iron Ore": 35, "Water": 20 } },
    { id: "alloy_iron", nameTr: "Alt: Demir Alaşım Külçesi", nameEn: "Alt: Iron Alloy Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 75, inputs: { "Iron Ore": 40, "Copper Ore": 10 } },
    { id: "basic_iron", nameTr: "Alt: Temel Demir Külçesi", nameEn: "Alt: Basic Iron Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 50, inputs: { "Iron Ore": 25, "Limestone": 40 } },
    { id: "leached_iron", nameTr: "Alt: Asitli Demir Külçesi", nameEn: "Alt: Leached Iron Ingot", alt: true, meta: false, machine: "Refinery", power: 30, out: 100, inputs: { "Iron Ore": 50, "Sulfuric Acid": 10 } }
  ],
  "Copper Ingot": [
    { id: "std_copper", nameTr: "Standart: Bakır Külçesi", nameEn: "Standard: Copper Ingot", alt: false, meta: false, machine: "Smelter", power: 4, out: 30, inputs: { "Copper Ore": 30 } },
    { id: "alloy_copper", nameTr: "Alt: Bakır Alaşım Külçesi", nameEn: "Alt: Copper Alloy Ingot", alt: true, meta: true, machine: "Foundry", power: 16, out: 100, inputs: { "Copper Ore": 50, "Iron Ore": 50 } },
    { id: "pure_copper", nameTr: "Alt: Saf Bakır Külçesi", nameEn: "Alt: Pure Copper Ingot", alt: true, meta: false, machine: "Refinery", power: 30, out: 37.5, inputs: { "Copper Ore": 15, "Water": 10 } },
    { id: "tempered_copper", nameTr: "Alt: Tavlanmış Bakır Külçesi", nameEn: "Alt: Tempered Copper Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 60, inputs: { "Copper Ore": 25, "Petroleum Coke": 40 } },
    { id: "leached_copper", nameTr: "Alt: Asitli Bakır Külçesi", nameEn: "Alt: Leached Copper Ingot", alt: true, meta: false, machine: "Refinery", power: 30, out: 110, inputs: { "Copper Ore": 45, "Sulfuric Acid": 25 } }
  ],
  "Caterium Ingot": [
    { id: "std_cat", nameTr: "Standart: Kateryum Külçesi", nameEn: "Standard: Caterium Ingot", alt: false, meta: false, machine: "Smelter", power: 4, out: 15, inputs: { "Caterium Ore": 45 } },
    { id: "pure_cat", nameTr: "Alt: Saf Kateryum Külçesi", nameEn: "Alt: Pure Caterium Ingot", alt: true, meta: true, machine: "Refinery", power: 30, out: 12, inputs: { "Caterium Ore": 24, "Water": 24 } },
    { id: "tempered_cat", nameTr: "Alt: Tavlanmış Kateryum Külçesi", nameEn: "Alt: Tempered Caterium Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 22.5, inputs: { "Caterium Ore": 45, "Petroleum Coke": 15 } },
    { id: "leached_cat", nameTr: "Alt: Asitli Kateryum Külçesi", nameEn: "Alt: Leached Caterium Ingot", alt: true, meta: false, machine: "Refinery", power: 30, out: 36, inputs: { "Caterium Ore": 54, "Sulfuric Acid": 30 } }
  ],
  "Steel Ingot": [
    { id: "std_steel", nameTr: "Standart: Çelik Külçesi", nameEn: "Standard: Steel Ingot", alt: false, meta: false, machine: "Foundry", power: 16, out: 45, inputs: { "Iron Ore": 45, "Coal": 45 } },
    { id: "solid_steel", nameTr: "Alt: Katı Çelik Külçesi", nameEn: "Alt: Solid Steel Ingot", alt: true, meta: true, machine: "Foundry", power: 16, out: 60, inputs: { "Iron Ingot": 40, "Coal": 40 } },
    { id: "coke_steel", nameTr: "Alt: Kok Çelik Külçesi", nameEn: "Alt: Coke Steel Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 100, inputs: { "Iron Ore": 75, "Petroleum Coke": 75 } },
    { id: "compacted_steel", nameTr: "Alt: Sıkıştırılmış Çelik Külçesi", nameEn: "Alt: Compacted Steel Ingot", alt: true, meta: false, machine: "Foundry", power: 16, out: 10, inputs: { "Iron Ore": 5, "Compacted Coal": 2.5 } }
  ],
  "Concrete": [
    { id: "std_conc", nameTr: "Standart: Beton", nameEn: "Standard: Concrete", alt: false, meta: false, machine: "Constructor", power: 4, out: 15, inputs: { "Limestone": 45 } },
    { id: "wet_conc", nameTr: "Alt: Islak Beton", nameEn: "Alt: Wet Concrete", alt: true, meta: true, machine: "Refinery", power: 30, out: 80, inputs: { "Limestone": 120, "Water": 100 } },
    { id: "rubber_conc", nameTr: "Alt: Kauçuklu Beton", nameEn: "Alt: Rubber Concrete", alt: true, meta: false, machine: "Assembler", power: 15, out: 90, inputs: { "Limestone": 100, "Rubber": 20 } },
    { id: "fine_conc", nameTr: "Alt: İnce Beton", nameEn: "Alt: Fine Concrete", alt: true, meta: false, machine: "Assembler", power: 15, out: 50, inputs: { "Silica": 15, "Limestone": 60 } }
  ],
  "Iron Plate": [
    { id: "std_plate", nameTr: "Standart: Demir Plaka", nameEn: "Standard: Iron Plate", alt: false, meta: true, machine: "Constructor", power: 4, out: 20, inputs: { "Iron Ingot": 30 } },
    { id: "coated_plate", nameTr: "Alt: Kaplamalı Demir Plaka", nameEn: "Alt: Coated Iron Plate", alt: true, meta: false, machine: "Assembler", power: 15, out: 75, inputs: { "Iron Ingot": 37.5, "Plastic": 7.5 } },
    { id: "steel_plate", nameTr: "Alt: Çelik Döküm Plaka", nameEn: "Alt: Steel Cast Plate", alt: true, meta: false, machine: "Foundry", power: 16, out: 45, inputs: { "Iron Ingot": 15, "Steel Ingot": 15 } }
  ],
  "Iron Rod": [
    { id: "std_rod", nameTr: "Standart: Demir Çubuk (15→15)", nameEn: "Standard: Iron Rod (15→15)", alt: false, meta: true, machine: "Constructor", power: 4, out: 15, inputs: { "Iron Ingot": 15 } },
    { id: "steel_rod", nameTr: "Alt: Çelik Çubuk", nameEn: "Alt: Steel Rod", alt: true, meta: false, machine: "Constructor", power: 4, out: 48, inputs: { "Steel Ingot": 12 } },
    { id: "alu_rod", nameTr: "Alt: Alüminyum Çubuk", nameEn: "Alt: Aluminum Rod", alt: true, meta: false, machine: "Constructor", power: 4, out: 52.5, inputs: { "Aluminum Ingot": 7.5 } }
  ],
  "Wire": [
    { id: "std_wire", nameTr: "Standart: Kablo Teli", nameEn: "Standard: Wire", alt: false, meta: false, machine: "Constructor", power: 4, out: 30, inputs: { "Copper Ingot": 15 } },
    { id: "fused_wire", nameTr: "Alt: Kaynaşmış Tel", nameEn: "Alt: Fused Wire", alt: true, meta: true, machine: "Assembler", power: 15, out: 90, inputs: { "Copper Ingot": 12, "Caterium Ingot": 3 } },
    { id: "iron_wire", nameTr: "Alt: Demir Tel", nameEn: "Alt: Iron Wire", alt: true, meta: false, machine: "Constructor", power: 4, out: 22.5, inputs: { "Iron Ingot": 12.5 } },
    { id: "cat_wire", nameTr: "Alt: Kateryum Tel", nameEn: "Alt: Caterium Wire", alt: true, meta: false, machine: "Constructor", power: 4, out: 120, inputs: { "Caterium Ingot": 15 } }
  ],
  "Cable": [
    { id: "std_cable", nameTr: "Standart: Kablo", nameEn: "Standard: Cable", alt: false, meta: true, machine: "Constructor", power: 4, out: 30, inputs: { "Wire": 60 } },
    { id: "ins_cable", nameTr: "Alt: Yalıtımlı Kablo", nameEn: "Alt: Insulated Cable", alt: true, meta: false, machine: "Assembler", power: 15, out: 100, inputs: { "Wire": 45, "Rubber": 30 } },
    { id: "coated_cable", nameTr: "Alt: Kaplamalı Kablo", nameEn: "Alt: Coated Cable", alt: true, meta: false, machine: "Refinery", power: 30, out: 67.5, inputs: { "Wire": 37.5, "Heavy Oil Residue": 15 } },
    { id: "qw_cable", nameTr: "Alt: Hızlı Telli Kablo", nameEn: "Alt: Quickwire Cable", alt: true, meta: false, machine: "Assembler", power: 15, out: 27.5, inputs: { "Quickwire": 7.5, "Rubber": 5 } }
  ],
  "Screw": [
    { id: "std_screw", nameTr: "Standart: Vida", nameEn: "Standard: Screw", alt: false, meta: false, machine: "Constructor", power: 4, out: 40, inputs: { "Iron Rod": 10 } },
    { id: "cast_screw", nameTr: "Alt: Döküm Vida", nameEn: "Alt: Cast Screw", alt: true, meta: true, machine: "Constructor", power: 4, out: 50, inputs: { "Iron Ingot": 12.5 } },
    { id: "steel_screw", nameTr: "Alt: Çelik Vida", nameEn: "Alt: Steel Screw", alt: true, meta: false, machine: "Constructor", power: 4, out: 260, inputs: { "Steel Beam": 5 } }
  ],
  "Copper Sheet": [
    { id: "std_csheet", nameTr: "Standart: Bakır Levha", nameEn: "Standard: Copper Sheet", alt: false, meta: false, machine: "Constructor", power: 4, out: 10, inputs: { "Copper Ingot": 20 } },
    { id: "steam_csheet", nameTr: "Alt: Buharlı Bakır Levha", nameEn: "Alt: Steamed Copper Sheet", alt: true, meta: true, machine: "Refinery", power: 30, out: 22.5, inputs: { "Copper Ingot": 22.5, "Water": 22.5 } }
  ],
  "Steel Beam": [
    { id: "std_sbeam", nameTr: "Standart: Çelik Kiriş", nameEn: "Standard: Steel Beam", alt: false, meta: true, machine: "Constructor", power: 4, out: 15, inputs: { "Steel Ingot": 60 } },
    { id: "molded_sbeam", nameTr: "Alt: Kalıplı Çelik Kiriş", nameEn: "Alt: Molded Beam", alt: true, meta: false, machine: "Foundry", power: 16, out: 45, inputs: { "Steel Ingot": 120, "Concrete": 80 } },
    { id: "alu_sbeam", nameTr: "Alt: Alüminyum Kiriş", nameEn: "Alt: Aluminum Beam", alt: true, meta: false, machine: "Constructor", power: 4, out: 22.5, inputs: { "Aluminum Ingot": 22.5 } }
  ],
  "Steel Pipe": [
    { id: "std_spipe", nameTr: "Standart: Çelik Boru", nameEn: "Standard: Steel Pipe", alt: false, meta: true, machine: "Constructor", power: 4, out: 20, inputs: { "Steel Ingot": 30 } },
    { id: "molded_spipe", nameTr: "Alt: Kalıplı Çelik Boru", nameEn: "Alt: Molded Steel Pipe", alt: true, meta: false, machine: "Foundry", power: 16, out: 50, inputs: { "Steel Ingot": 50, "Concrete": 30 } },
    { id: "iron_spipe", nameTr: "Alt: Demir Boru", nameEn: "Alt: Iron Pipe", alt: true, meta: false, machine: "Constructor", power: 4, out: 25, inputs: { "Iron Ingot": 100 } }
  ],
  "Quickwire": [
    { id: "std_qw", nameTr: "Standart: Hızlı Tel", nameEn: "Standard: Quickwire", alt: false, meta: false, machine: "Constructor", power: 4, out: 60, inputs: { "Caterium Ingot": 12 } },
    { id: "fused_qw", nameTr: "Alt: Kaynaşmış Hızlı Tel", nameEn: "Alt: Fused Quickwire", alt: true, meta: true, machine: "Assembler", power: 15, out: 90, inputs: { "Caterium Ingot": 7.5, "Copper Ingot": 37.5 } }
  ],
  "Quartz Crystal": [
    { id: "std_qc", nameTr: "Standart: Kuvars Kristali", nameEn: "Standard: Quartz Crystal", alt: false, meta: false, machine: "Constructor", power: 4, out: 22.5, inputs: { "Raw Quartz": 37.5 } },
    { id: "pure_qc", nameTr: "Alt: Saf Kuvars Kristali", nameEn: "Alt: Pure Quartz Crystal", alt: true, meta: true, machine: "Refinery", power: 30, out: 52.5, inputs: { "Raw Quartz": 67.5, "Water": 37.5 } },
    { id: "fused_qc", nameTr: "Alt: Kaynaşmış Kuvars Kristali", nameEn: "Alt: Fused Quartz Crystal", alt: true, meta: false, machine: "Foundry", power: 16, out: 54, inputs: { "Raw Quartz": 75, "Coal": 36 } }
  ],
  "Silica": [
    { id: "std_sil", nameTr: "Standart: Silika", nameEn: "Standard: Silica", alt: false, meta: false, machine: "Constructor", power: 4, out: 37.5, inputs: { "Raw Quartz": 22.5 } },
    { id: "cheap_sil", nameTr: "Alt: Ucuz Silika", nameEn: "Alt: Cheap Silica", alt: true, meta: true, machine: "Assembler", power: 15, out: 52.5, inputs: { "Raw Quartz": 22.5, "Limestone": 37.5 } }
  ],
  "Black Powder": [
    { id: "std_bp", nameTr: "Standart: Barut", nameEn: "Standard: Black Powder", alt: false, meta: false, machine: "Assembler", power: 15, out: 30, inputs: { "Coal": 15, "Sulfur": 15 } },
    { id: "fine_bp", nameTr: "Alt: İnce Barut", nameEn: "Alt: Fine Black Powder", alt: true, meta: true, machine: "Assembler", power: 15, out: 45, inputs: { "Sulfur": 7.5, "Compacted Coal": 15 } }
  ],
  "Smokeless Powder": [
    { id: "std_spow", nameTr: "Standart: Dumansız Barut", nameEn: "Standard: Smokeless Powder", alt: false, meta: true, machine: "Refinery", power: 30, out: 20, inputs: { "Black Powder": 20, "Heavy Oil Residue": 10 } }
  ],
  "Compacted Coal": [
    { id: "alt_ccoal", nameTr: "Alt: Sıkıştırılmış Kömür", nameEn: "Alt: Compacted Coal", alt: true, meta: true, machine: "Assembler", power: 15, out: 25, inputs: { "Coal": 25, "Sulfur": 25 } }
  ],
  "Heavy Oil Residue": [
    { id: "alt_hor", nameTr: "Alt: Ağır Petrol Kalıntısı", nameEn: "Alt: Heavy Oil Residue", alt: true, meta: true, machine: "Refinery", power: 30, out: 40, inputs: { "Crude Oil": 30 }, byprod: { "Polymer Resin": 20 } }
  ],
  "Polymer Resin": [
    { id: "alt_poly", nameTr: "Alt: Polimer Reçine", nameEn: "Alt: Polymer Resin", alt: true, meta: true, machine: "Refinery", power: 30, out: 130, inputs: { "Crude Oil": 60 }, byprod: { "Heavy Oil Residue": 20 } }
  ],
  "Petroleum Coke": [
    { id: "std_pcoke", nameTr: "Standart: Petrol Koku", nameEn: "Standard: Petroleum Coke", alt: false, meta: true, machine: "Refinery", power: 30, out: 120, inputs: { "Heavy Oil Residue": 40 } }
  ],
  "Fuel": [
    { id: "std_fuel", nameTr: "Standart: Yakıt", nameEn: "Standard: Fuel", alt: false, meta: false, machine: "Refinery", power: 30, out: 40, inputs: { "Crude Oil": 60 }, byprod: { "Polymer Resin": 30 } },
    { id: "res_fuel", nameTr: "Standart: Kalıntı Yakıt", nameEn: "Standard: Residual Fuel", alt: false, meta: false, machine: "Refinery", power: 30, out: 40, inputs: { "Heavy Oil Residue": 60 } },
    { id: "diluted_fuel", nameTr: "Alt: Seyreltilmiş Yakıt (Blender)", nameEn: "Alt: Diluted Fuel (Blender)", alt: true, meta: true, machine: "Blender", power: 75, out: 100, inputs: { "Heavy Oil Residue": 50, "Water": 100 } },
    { id: "diluted_pfuel", nameTr: "Alt: Seyreltilmiş Paketli Yakıt", nameEn: "Alt: Diluted Packaged Fuel", alt: true, meta: false, machine: "Refinery", power: 30, out: 60, inputs: { "Heavy Oil Residue": 30, "Packaged Water": 60 } }
  ],
  "Turbofuel": [
    { id: "std_tfuel", nameTr: "Standart: Turbo Yakıt", nameEn: "Standard: Turbofuel", alt: false, meta: false, machine: "Refinery", power: 30, out: 18.75, inputs: { "Fuel": 22.5, "Compacted Coal": 15 } },
    { id: "heavy_tfuel", nameTr: "Alt: Ağır Turbo Yakıt", nameEn: "Alt: Turbo Heavy Fuel", alt: true, meta: false, machine: "Refinery", power: 30, out: 30, inputs: { "Heavy Oil Residue": 37.5, "Compacted Coal": 30 } },
    { id: "blend_tfuel", nameTr: "Alt: Karışım Turbo Yakıt (Meta)", nameEn: "Alt: Turbo Blend Fuel (Meta)", alt: true, meta: true, machine: "Blender", power: 75, out: 45, inputs: { "Fuel": 15, "Heavy Oil Residue": 30, "Sulfur": 22.5, "Petroleum Coke": 22.5 } }
  ],
  "Rocket Fuel": [
    { id: "std_rfuel", nameTr: "Standart: Roket Yakıtı", nameEn: "Standard: Rocket Fuel", alt: false, meta: false, machine: "Blender", power: 75, out: 100, inputs: { "Turbofuel": 60, "Nitric Acid": 10 }, byprod: { "Compacted Coal": 10 } },
    { id: "nitro_rfuel", nameTr: "Alt: Nitro Roket Yakıtı (Meta)", nameEn: "Alt: Nitro Rocket Fuel (Meta)", alt: true, meta: true, machine: "Blender", power: 75, out: 150, inputs: { "Fuel": 100, "Nitrogen Gas": 75, "Sulfur": 100, "Coal": 50 }, byprod: { "Compacted Coal": 25 } }
  ],
  "Ionized Fuel": [
    { id: "std_ifuel", nameTr: "Standart: İyonize Yakıt", nameEn: "Standard: Ionized Fuel", alt: false, meta: true, machine: "Refinery", power: 30, out: 40, inputs: { "Rocket Fuel": 40, "Synthetic Power Shard": 2.5 }, byprod: { "Compacted Coal": 5 } },
    { id: "dark_ifuel", nameTr: "Alt: Karanlık İyonize Yakıt", nameEn: "Alt: Dark-Ion Fuel", alt: true, meta: false, machine: "Converter", power: 250, out: 200, inputs: { "Packaged Rocket Fuel": 240, "Dark Matter Crystal": 80 }, byprod: { "Compacted Coal": 40 } }
  ],
  "Plastic": [
    { id: "std_plas", nameTr: "Standart: Plastik", nameEn: "Standard: Plastic", alt: false, meta: true, machine: "Refinery", power: 30, out: 20, inputs: { "Crude Oil": 30 }, byprod: { "Heavy Oil Residue": 10 } },
    { id: "res_plas", nameTr: "Standart: Kalıntı Plastik", nameEn: "Standard: Residual Plastic", alt: false, meta: false, machine: "Refinery", power: 30, out: 20, inputs: { "Polymer Resin": 60, "Water": 20 } },
    { id: "rec_plas", nameTr: "Alt: Geri Dönüştürülmüş Plastik", nameEn: "Alt: Recycled Plastic", alt: true, meta: false, machine: "Refinery", power: 30, out: 60, inputs: { "Rubber": 30, "Fuel": 30 } }
  ],
  "Rubber": [
    { id: "std_rub", nameTr: "Standart: Kauçuk", nameEn: "Standard: Rubber", alt: false, meta: true, machine: "Refinery", power: 30, out: 20, inputs: { "Crude Oil": 30 }, byprod: { "Heavy Oil Residue": 20 } },
    { id: "res_rub", nameTr: "Standart: Kalıntı Kauçuk", nameEn: "Standard: Residual Rubber", alt: false, meta: false, machine: "Refinery", power: 30, out: 20, inputs: { "Polymer Resin": 40, "Water": 40 } },
    { id: "rec_rub", nameTr: "Alt: Geri Dönüştürülmüş Kauçuk", nameEn: "Alt: Recycled Rubber", alt: true, meta: false, machine: "Refinery", power: 30, out: 60, inputs: { "Plastic": 30, "Fuel": 30 } }
  ],
  "Sulfuric Acid": [
    { id: "std_sac", nameTr: "Standart: Sülfürik Asit", nameEn: "Standard: Sulfuric Acid", alt: false, meta: true, machine: "Refinery", power: 30, out: 50, inputs: { "Sulfur": 50, "Water": 50 } }
  ],
  "Nitric Acid": [
    { id: "std_nac", nameTr: "Standart: Nitrik Asit", nameEn: "Standard: Nitric Acid", alt: false, meta: true, machine: "Blender", power: 75, out: 30, inputs: { "Nitrogen Gas": 120, "Water": 30, "Iron Plate": 10 } }
  ],
  "Empty Canister": [
    { id: "std_can", nameTr: "Standart: Boş Bidon", nameEn: "Standard: Empty Canister", alt: false, meta: true, machine: "Constructor", power: 4, out: 60, inputs: { "Plastic": 30 } },
    { id: "steel_can", nameTr: "Alt: Kaplamalı Demir Bidon", nameEn: "Alt: Coated Iron Canister", alt: true, meta: false, machine: "Assembler", power: 15, out: 60, inputs: { "Iron Plate": 30, "Copper Sheet": 15 } },
    { id: "s_can", nameTr: "Alt: Çelik Bidon", nameEn: "Alt: Steel Canister", alt: true, meta: false, machine: "Constructor", power: 4, out: 40, inputs: { "Steel Ingot": 40 } }
  ],
  "Empty Fluid Tank": [
    { id: "std_tank", nameTr: "Standart: Boş Basınç Tankı", nameEn: "Standard: Empty Fluid Tank", alt: false, meta: true, machine: "Constructor", power: 4, out: 60, inputs: { "Aluminum Ingot": 60 } }
  ],
  "Packaged Water": [
    { id: "std_pwat", nameTr: "Standart: Paketli Su", nameEn: "Standard: Packaged Water", alt: false, meta: true, machine: "Packager", power: 10, out: 60, inputs: { "Water": 60, "Empty Canister": 60 } }
  ],
  "Packaged Rocket Fuel": [
    { id: "std_prf", nameTr: "Standart: Paketli Roket Yakıtı", nameEn: "Standard: Packaged Rocket Fuel", alt: false, meta: true, machine: "Packager", power: 10, out: 60, inputs: { "Rocket Fuel": 120, "Empty Fluid Tank": 60 } }
  ],
  "Reinforced Iron Plate": [
    { id: "std_rip", nameTr: "Standart: Güçlendirilmiş Plaka", nameEn: "Standard: Reinforced Iron Plate", alt: false, meta: false, machine: "Assembler", power: 15, out: 5, inputs: { "Iron Plate": 30, "Screw": 60 } },
    { id: "stitch_rip", nameTr: "Alt: Dikişli Demir Plaka (Meta)", nameEn: "Alt: Stitched Iron Plate (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 5.625, inputs: { "Iron Plate": 18.75, "Wire": 37.5 } },
    { id: "bolt_rip", nameTr: "Alt: Cıvatalı Demir Plaka", nameEn: "Alt: Bolted Iron Plate", alt: true, meta: false, machine: "Assembler", power: 15, out: 15, inputs: { "Iron Plate": 90, "Screw": 250 } },
    { id: "adh_rip", nameTr: "Alt: Yapışkanlı Demir Plaka", nameEn: "Alt: Adhered Iron Plate", alt: true, meta: false, machine: "Assembler", power: 15, out: 3.75, inputs: { "Iron Plate": 11.25, "Rubber": 3.75 } }
  ],
  "Rotor": [
    { id: "std_rot", nameTr: "Standart: Rotor", nameEn: "Standard: Rotor", alt: false, meta: false, machine: "Assembler", power: 15, out: 4, inputs: { "Iron Rod": 20, "Screw": 100 } },
    { id: "steel_rot", nameTr: "Alt: Çelik Rotor (Meta)", nameEn: "Alt: Steel Rotor (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 5, inputs: { "Steel Pipe": 10, "Wire": 30 } },
    { id: "cop_rot", nameTr: "Alt: Bakır Rotor", nameEn: "Alt: Copper Rotor", alt: true, meta: false, machine: "Assembler", power: 15, out: 11.25, inputs: { "Copper Sheet": 22.5, "Screw": 195 } }
  ],
  "Modular Frame": [
    { id: "std_mf", nameTr: "Standart: Modüler Çerçeve", nameEn: "Standard: Modular Frame", alt: false, meta: false, machine: "Assembler", power: 15, out: 2, inputs: { "Reinforced Iron Plate": 3, "Iron Rod": 12 } },
    { id: "steel_mf", nameTr: "Alt: Çelikli Çerçeve (Meta)", nameEn: "Alt: Steeled Frame (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 3, inputs: { "Reinforced Iron Plate": 2, "Steel Pipe": 10 } },
    { id: "bolt_mf", nameTr: "Alt: Cıvatalı Çerçeve", nameEn: "Alt: Bolted Frame", alt: true, meta: false, machine: "Assembler", power: 15, out: 5, inputs: { "Reinforced Iron Plate": 7.5, "Screw": 140 } }
  ],
  "Encased Industrial Beam": [
    { id: "std_eib", nameTr: "Standart: Kaplamalı Kiriş", nameEn: "Standard: Encased Industrial Beam", alt: false, meta: false, machine: "Assembler", power: 15, out: 6, inputs: { "Steel Beam": 18, "Concrete": 36 } },
    { id: "pipe_eib", nameTr: "Alt: Kaplamalı Endüstriyel Boru (Meta)", nameEn: "Alt: Encased Industrial Pipe (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 4, inputs: { "Steel Pipe": 24, "Concrete": 20 } }
  ],
  "Stator": [
    { id: "std_stat", nameTr: "Standart: Stator", nameEn: "Standard: Stator", alt: false, meta: true, machine: "Assembler", power: 15, out: 5, inputs: { "Steel Pipe": 15, "Wire": 40 } },
    { id: "qw_stat", nameTr: "Alt: Hızlı Telli Stator", nameEn: "Alt: Quickwire Stator", alt: true, meta: false, machine: "Assembler", power: 15, out: 8, inputs: { "Steel Pipe": 16, "Quickwire": 60 } }
  ],
  "Motor": [
    { id: "std_mot", nameTr: "Standart: Motor", nameEn: "Standard: Motor", alt: false, meta: true, machine: "Assembler", power: 15, out: 5, inputs: { "Rotor": 10, "Stator": 10 } },
    { id: "rig_mot", nameTr: "Alt: Rigor Motor", nameEn: "Alt: Rigor Motor", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 7.5, inputs: { "Rotor": 3.75, "Stator": 3.75, "Crystal Oscillator": 1.25 } },
    { id: "elec_mot", nameTr: "Alt: Elektrikli Motor", nameEn: "Alt: Electric Motor", alt: true, meta: false, machine: "Assembler", power: 15, out: 7.5, inputs: { "Electromagnetic Control Rod": 3.75, "Rotor": 7.5 } }
  ],
  "Heavy Modular Frame": [
    { id: "std_hmf", nameTr: "Standart: Ağır Modüler Çerçeve", nameEn: "Standard: Heavy Modular Frame", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 2, inputs: { "Modular Frame": 10, "Steel Pipe": 40, "Encased Industrial Beam": 10, "Screw": 240 } },
    { id: "enc_hmf", nameTr: "Alt: Ağır Kaplamalı Çerçeve (Meta)", nameEn: "Alt: Heavy Encased Frame (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 2.8125, inputs: { "Modular Frame": 7.5, "Encased Industrial Beam": 9.375, "Steel Pipe": 33.75, "Concrete": 20.625 } },
    { id: "flex_hmf", nameTr: "Alt: Ağır Esnek Çerçeve", nameEn: "Alt: Heavy Flexible Frame", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 3.75, inputs: { "Modular Frame": 18.75, "Encased Industrial Beam": 11.25, "Rubber": 75, "Screw": 390 } }
  ],
  "Circuit Board": [
    { id: "std_cb", nameTr: "Standart: Devre Kartı", nameEn: "Standard: Circuit Board", alt: false, meta: false, machine: "Assembler", power: 15, out: 7.5, inputs: { "Copper Sheet": 15, "Plastic": 30 } },
    { id: "sil_cb", nameTr: "Alt: Silikon Devre Kartı (Meta)", nameEn: "Alt: Silicon Circuit Board (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 12.5, inputs: { "Copper Sheet": 27.5, "Silica": 27.5 } },
    { id: "cat_cb", nameTr: "Alt: Kateryum Devre Kartı", nameEn: "Alt: Caterium Circuit Board", alt: true, meta: false, machine: "Assembler", power: 15, out: 8.75, inputs: { "Plastic": 12.5, "Quickwire": 37.5 } },
    { id: "elec_cb", nameTr: "Alt: Elektrot Devre Kartı", nameEn: "Alt: Electrode Circuit Board", alt: true, meta: false, machine: "Assembler", power: 15, out: 5, inputs: { "Rubber": 20, "Petroleum Coke": 40 } }
  ],
  "AI Limiter": [
    { id: "std_ail", nameTr: "Standart: YZ Sınırlayıcı", nameEn: "Standard: AI Limiter", alt: false, meta: true, machine: "Assembler", power: 15, out: 5, inputs: { "Copper Sheet": 25, "Quickwire": 100 } },
    { id: "plas_ail", nameTr: "Alt: Plastik YZ Sınırlayıcı", nameEn: "Alt: Plastic AI Limiter", alt: true, meta: false, machine: "Assembler", power: 15, out: 8, inputs: { "Quickwire": 120, "Plastic": 28 } }
  ],
  "High-Speed Connector": [
    { id: "std_hsc", nameTr: "Standart: Yüksek Hızlı Bağlayıcı", nameEn: "Standard: High-Speed Connector", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 3.75, inputs: { "Quickwire": 210, "Cable": 37.5, "Circuit Board": 3.75 } },
    { id: "sil_hsc", nameTr: "Alt: Silikon Yüksek Hızlı Bağlayıcı", nameEn: "Alt: Silicon High-Speed Connector", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 3, inputs: { "Quickwire": 90, "Silica": 37.5, "Circuit Board": 3 } }
  ],
  "Crystal Oscillator": [
    { id: "std_co", nameTr: "Standart: Kristal Osilatör", nameEn: "Standard: Crystal Oscillator", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 1, inputs: { "Quartz Crystal": 18, "Cable": 14, "Reinforced Iron Plate": 2.5 } },
    { id: "ins_co", nameTr: "Alt: Yalıtımlı Kristal Osilatör (Meta)", nameEn: "Alt: Insulated Crystal Oscillator (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 1.875, inputs: { "Quartz Crystal": 18.75, "Rubber": 13.125, "AI Limiter": 1.875 } }
  ],
  "Computer": [
    { id: "std_comp", nameTr: "Standart: Bilgisayar", nameEn: "Standard: Computer", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 2.5, inputs: { "Circuit Board": 10, "Cable": 20, "Plastic": 40 } },
    { id: "crys_comp", nameTr: "Alt: Kristal Bilgisayar (Meta)", nameEn: "Alt: Crystal Computer (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 3.3333, inputs: { "Circuit Board": 5, "Crystal Oscillator": 1.6667 } },
    { id: "cat_comp", nameTr: "Alt: Kateryum Bilgisayar", nameEn: "Alt: Caterium Computer", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 3.75, inputs: { "Circuit Board": 15, "Quickwire": 52.5, "Rubber": 22.5 } }
  ],
  "Supercomputer": [
    { id: "std_sc", nameTr: "Standart: Süper Bilgisayar", nameEn: "Standard: Supercomputer", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 1.875, inputs: { "Computer": 7.5, "AI Limiter": 3.75, "High-Speed Connector": 5.625, "Plastic": 52.5 } },
    { id: "ss_sc", nameTr: "Alt: Süper-Durum Bilgisayarı (Meta)", nameEn: "Alt: Super-State Computer (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 2.4, inputs: { "Computer": 7.2, "Electromagnetic Control Rod": 2.4, "Battery": 24, "Wire": 60 } },
    { id: "oc_sc", nameTr: "Alt: Hız Aşırtmalı Süper Bilgisayar", nameEn: "Alt: OC Supercomputer", alt: true, meta: false, machine: "Assembler", power: 15, out: 3, inputs: { "Radio Control Unit": 6, "Cooling System": 6 } }
  ],
  "Electromagnetic Control Rod": [
    { id: "std_ecr", nameTr: "Standart: Elektromanyetik Çubuk", nameEn: "Standard: Electromagnetic Control Rod", alt: false, meta: true, machine: "Assembler", power: 15, out: 4, inputs: { "Stator": 6, "AI Limiter": 4 } },
    { id: "conn_ecr", nameTr: "Alt: Elektromanyetik Bağlantı Çubuğu", nameEn: "Alt: Electromagnetic Connection Rod", alt: true, meta: false, machine: "Assembler", power: 15, out: 8, inputs: { "Stator": 8, "High-Speed Connector": 4 } }
  ],
  "Battery": [
    { id: "std_bat", nameTr: "Standart: Batarya", nameEn: "Standard: Battery", alt: false, meta: false, machine: "Blender", power: 75, out: 20, inputs: { "Sulfuric Acid": 50, "Alumina Solution": 40, "Aluminum Casing": 20 }, byprod: { "Water": 30 } },
    { id: "clas_bat", nameTr: "Alt: Klasik Batarya (Meta)", nameEn: "Alt: Classic Battery (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 30, inputs: { "Sulfur": 45, "Alclad Aluminum Sheet": 52.5, "Plastic": 60, "Wire": 90 } }
  ],
  "Alumina Solution": [
    { id: "std_alu", nameTr: "Standart: Alümina Çözeltisi", nameEn: "Standard: Alumina Solution", alt: false, meta: false, machine: "Refinery", power: 30, out: 120, inputs: { "Bauxite": 120, "Water": 180 }, byprod: { "Silica": 50 } },
    { id: "sloppy_alu", nameTr: "Alt: Sulu Alümina (Meta)", nameEn: "Alt: Sloppy Alumina (Meta)", alt: true, meta: true, machine: "Refinery", power: 30, out: 240, inputs: { "Bauxite": 200, "Water": 200 } }
  ],
  "Aluminum Scrap": [
    { id: "std_scrap", nameTr: "Standart: Alüminyum Hurdası", nameEn: "Standard: Aluminum Scrap", alt: false, meta: true, machine: "Refinery", power: 30, out: 360, inputs: { "Alumina Solution": 240, "Coal": 120 }, byprod: { "Water": 120 } },
    { id: "elec_scrap", nameTr: "Alt: Elektrot Alüminyum Hurdası", nameEn: "Alt: Electrode Aluminum Scrap", alt: true, meta: false, machine: "Refinery", power: 30, out: 300, inputs: { "Alumina Solution": 180, "Petroleum Coke": 60 }, byprod: { "Water": 105 } },
    { id: "inst_scrap", nameTr: "Alt: Anında Hurda (Blender)", nameEn: "Alt: Instant Scrap", alt: true, meta: false, machine: "Blender", power: 75, out: 300, inputs: { "Bauxite": 150, "Coal": 100, "Sulfuric Acid": 50, "Water": 60 }, byprod: { "Water": 50 } }
  ],
  "Aluminum Ingot": [
    { id: "std_aling", nameTr: "Standart: Alüminyum Külçesi", nameEn: "Standard: Aluminum Ingot", alt: false, meta: false, machine: "Foundry", power: 16, out: 60, inputs: { "Aluminum Scrap": 90, "Silica": 75 } },
    { id: "pure_aling", nameTr: "Alt: Saf Alüminyum Külçesi (Meta)", nameEn: "Alt: Pure Aluminum Ingot (Meta)", alt: true, meta: true, machine: "Smelter", power: 4, out: 30, inputs: { "Aluminum Scrap": 60 } }
  ],
  "Alclad Aluminum Sheet": [
    { id: "std_alclad", nameTr: "Standart: Alclad Alüminyum Levha", nameEn: "Standard: Alclad Aluminum Sheet", alt: false, meta: true, machine: "Assembler", power: 15, out: 30, inputs: { "Aluminum Ingot": 30, "Copper Ingot": 10 } }
  ],
  "Aluminum Casing": [
    { id: "std_alcas", nameTr: "Standart: Alüminyum Muhafaza", nameEn: "Standard: Aluminum Casing", alt: false, meta: true, machine: "Constructor", power: 4, out: 60, inputs: { "Aluminum Ingot": 90 } },
    { id: "alclad_cas", nameTr: "Alt: Alclad Muhafaza", nameEn: "Alt: Alclad Casing", alt: true, meta: false, machine: "Assembler", power: 15, out: 112.5, inputs: { "Aluminum Ingot": 150, "Copper Ingot": 75 } }
  ],
  "Heat Sink": [
    { id: "std_hs", nameTr: "Standart: Isı Emici", nameEn: "Standard: Heat Sink", alt: false, meta: true, machine: "Assembler", power: 15, out: 7.5, inputs: { "Alclad Aluminum Sheet": 37.5, "Copper Sheet": 22.5 } },
    { id: "exch_hs", nameTr: "Alt: Isı Değiştirici", nameEn: "Alt: Heat Exchanger", alt: true, meta: false, machine: "Assembler", power: 15, out: 10, inputs: { "Aluminum Casing": 30, "Rubber": 30 } }
  ],
  "Cooling System": [
    { id: "std_cs", nameTr: "Standart: Soğutma Sistemi", nameEn: "Standard: Cooling System", alt: false, meta: true, machine: "Blender", power: 75, out: 6, inputs: { "Heat Sink": 12, "Rubber": 12, "Water": 30, "Nitrogen Gas": 150 } },
    { id: "dev_cs", nameTr: "Alt: Soğutma Cihazı", nameEn: "Alt: Cooling Device", alt: true, meta: false, machine: "Blender", power: 75, out: 5, inputs: { "Heat Sink": 10, "Motor": 2.5, "Nitrogen Gas": 60 } }
  ],
  "Radio Control Unit": [
    { id: "std_rcu", nameTr: "Standart: Radyo Kontrol Ünitesi", nameEn: "Standard: Radio Control Unit", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 2.5, inputs: { "Aluminum Casing": 40, "Crystal Oscillator": 1.25, "Computer": 2.5 } },
    { id: "conn_rcu", nameTr: "Alt: Radyo Bağlantı Ünitesi", nameEn: "Alt: Radio Connection Unit", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 3.75, inputs: { "Heat Sink": 15, "High-Speed Connector": 7.5, "Quartz Crystal": 45 } },
    { id: "sys_rcu", nameTr: "Alt: Radyo Kontrol Sistemi", nameEn: "Alt: Radio Control System", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 4.5, inputs: { "Crystal Oscillator": 1.5, "Circuit Board": 15, "Aluminum Casing": 90, "Rubber": 45 } }
  ],
  "Fused Modular Frame": [
    { id: "std_fmf", nameTr: "Standart: Kaynaşmış Modüler Çerçeve", nameEn: "Standard: Fused Modular Frame", alt: false, meta: false, machine: "Blender", power: 75, out: 1.5, inputs: { "Heavy Modular Frame": 1.5, "Aluminum Casing": 75, "Nitrogen Gas": 37.5 } },
    { id: "heat_fmf", nameTr: "Alt: Isıyla Kaynaşmış Çerçeve (Meta)", nameEn: "Alt: Heat-Fused Frame (Meta)", alt: true, meta: true, machine: "Blender", power: 75, out: 3, inputs: { "Heavy Modular Frame": 3, "Aluminum Ingot": 150, "Nitric Acid": 24, "Fuel": 30 } }
  ],
  "Turbo Motor": [
    { id: "std_tm", nameTr: "Standart: Turbo Motor", nameEn: "Standard: Turbo Motor", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 1.875, inputs: { "Cooling System": 7.5, "Radio Control Unit": 3.75, "Motor": 7.5, "Rubber": 45 } },
    { id: "tp_tm", nameTr: "Alt: Turbo Elektrikli Motor", nameEn: "Alt: Turbo Electric Motor", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 2.8125, inputs: { "Motor": 6.5625, "Radio Control Unit": 8.4375, "Electromagnetic Control Rod": 4.6875, "Rotor": 6.5625 } },
    { id: "te_tm", nameTr: "Alt: Turbo Elektrikli Motor", nameEn: "Alt: Turbo Electric Motor", alt: true, meta: false, machine: "Manufacturer", power: 55, out: 2.8125, inputs: { "Motor": 6.5625, "Radio Control Unit": 8.4375, "Electromagnetic Control Rod": 4.6875, "Rotor": 6.5625 } }
  ],
  "Pressure Conversion Cube": [
    { id: "std_pcc", nameTr: "Standart: Basınç Dönüşüm Küpü", nameEn: "Standard: Pressure Conversion Cube", alt: false, meta: true, machine: "Assembler", power: 15, out: 1, inputs: { "Fused Modular Frame": 1, "Radio Control Unit": 2 } }
  ],
  "Copper Powder": [
    { id: "std_cpow", nameTr: "Standart: Bakır Tozu", nameEn: "Standard: Copper Powder", alt: false, meta: true, machine: "Constructor", power: 4, out: 50, inputs: { "Copper Ingot": 300 } }
  ],

  "Encased Uranium Cell": [
    { id: "std_euc", nameTr: "Standart: Kaplamalı Uranyum Hücresi", nameEn: "Standard: Encased Uranium Cell", alt: false, meta: false, machine: "Blender", power: 75, out: 25, inputs: { "Uranium": 50, "Concrete": 15, "Sulfuric Acid": 40 }, byprod: { "Sulfuric Acid": 10 } },
    { id: "inf_euc", nameTr: "Alt: Aşılanmış Uranyum Hücresi (Meta)", nameEn: "Alt: Infused Uranium Cell (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 20, inputs: { "Uranium": 25, "Silica": 15, "Sulfur": 25, "Quickwire": 75 } }
  ],
  "Uranium Fuel Rod": [
    { id: "std_ufr", nameTr: "Standart: Uranyum Yakıt Çubuğu", nameEn: "Standard: Uranium Fuel Rod", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 0.4, inputs: { "Encased Uranium Cell": 20, "Encased Industrial Beam": 1.2, "Electromagnetic Control Rod": 2 } },
    { id: "unit_ufr", nameTr: "Alt: Uranyum Yakıt Ünitesi (Meta)", nameEn: "Alt: Uranium Fuel Unit (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 0.6, inputs: { "Encased Uranium Cell": 20, "Electromagnetic Control Rod": 2, "Crystal Oscillator": 0.6, "Rotor": 2 } }
  ],
  "Non-fissile Uranium": [
    { id: "std_nfu", nameTr: "Standart: Bölünemeyen Uranyum", nameEn: "Standard: Non-fissile Uranium", alt: false, meta: true, machine: "Blender", power: 75, out: 50, inputs: { "Uranium Waste": 37.5, "Silica": 25, "Nitric Acid": 15, "Sulfuric Acid": 15 }, byprod: { "Water": 15 } },
    { id: "fert_nfu", nameTr: "Alt: Verimli Uranyum", nameEn: "Alt: Fertile Uranium", alt: true, meta: false, machine: "Blender", power: 75, out: 100, inputs: { "Uranium": 25, "Uranium Waste": 25, "Nitric Acid": 15, "Sulfuric Acid": 25 }, byprod: { "Water": 40 } }
  ],
  "Plutonium Pellet": [
    { id: "std_ppel", nameTr: "Standart: Plütonyum Peleti", nameEn: "Standard: Plutonium Pellet", alt: false, meta: true, machine: "Particle Accelerator", power: 1000, out: 30, inputs: { "Non-fissile Uranium": 100, "Uranium Waste": 25 } }
  ],
  "Encased Plutonium Cell": [
    { id: "std_epc", nameTr: "Standart: Kaplamalı Plütonyum Hücresi", nameEn: "Standard: Encased Plutonium Cell", alt: false, meta: false, machine: "Assembler", power: 15, out: 5, inputs: { "Plutonium Pellet": 10, "Concrete": 20 } },
    { id: "inst_epc", nameTr: "Alt: Anında Plütonyum Hücresi (Meta)", nameEn: "Alt: Instant Plutonium Cell (Meta)", alt: true, meta: true, machine: "Particle Accelerator", power: 1000, out: 10, inputs: { "Non-fissile Uranium": 75, "Aluminum Casing": 10 } }
  ],
  "Plutonium Fuel Rod": [
    { id: "std_pfr", nameTr: "Standart: Plütonyum Yakıt Çubuğu", nameEn: "Standard: Plutonium Fuel Rod", alt: false, meta: false, machine: "Manufacturer", power: 55, out: 0.25, inputs: { "Encased Plutonium Cell": 7.5, "Steel Beam": 4.5, "Electromagnetic Control Rod": 1.5, "Heat Sink": 2.5 } },
    { id: "unit_pfr", nameTr: "Alt: Plütonyum Yakıt Ünitesi (Meta)", nameEn: "Alt: Plutonium Fuel Unit (Meta)", alt: true, meta: true, machine: "Assembler", power: 15, out: 0.5, inputs: { "Encased Plutonium Cell": 10, "Pressure Conversion Cube": 0.5 } }
  ],
  "Uranium Waste": [
    { id: "react_uw", nameTr: "Reaktör Çıkışı (0.2 Çubuk/dk = 10 Atık/dk)", nameEn: "Reactor Output (0.2 Rod/min = 10 Waste/min)", alt: false, meta: true, machine: "Nuclear Power Plant", power: -2500, out: 10, inputs: { "Uranium Fuel Rod": 0.2, "Water": 240 } }
  ],
  "Plutonium Waste": [
    { id: "react_pw", nameTr: "Reaktör Çıkışı (0.1 Çubuk/dk = 1 Atık/dk)", nameEn: "Reactor Output (0.1 Rod/min = 1 Waste/min)", alt: false, meta: true, machine: "Nuclear Power Plant", power: -2500, out: 1, inputs: { "Plutonium Fuel Rod": 0.1, "Water": 240 } }
  ],
  "Ficsonium": [
    { id: "std_fics", nameTr: "Standart: Ficsonium (Sıfır Atık)", nameEn: "Standard: Ficsonium (Zero-Waste)", alt: false, meta: true, machine: "Particle Accelerator", power: 1000, out: 10, inputs: { "Plutonium Waste": 10, "Singularity Cell": 10, "Dark Matter Residue": 200 } }
  ],
  "Ficsonium Fuel Rod": [
    { id: "std_ffr", nameTr: "Standart: Ficsonium Yakıt Çubuğu", nameEn: "Standard: Ficsonium Fuel Rod", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 2.5, inputs: { "Ficsonium": 5, "Electromagnetic Control Rod": 5, "Ficsite Trigon": 100, "Excited Photonic Matter": 50 }, byprod: { "Dark Matter Residue": 50 } }
  ],

  "Reanimated SAM": [
    { id: "std_rsam", nameTr: "Standart: Canlandırılmış SAM", nameEn: "Standard: Reanimated SAM", alt: false, meta: true, machine: "Constructor", power: 4, out: 30, inputs: { "SAM": 120 } }
  ],
  "SAM Fluctuator": [
    { id: "std_samf", nameTr: "Standart: SAM Dalgalandırıcı", nameEn: "Standard: SAM Fluctuator", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 10, inputs: { "Reanimated SAM": 60, "Wire": 50, "Steel Pipe": 30 } }
  ],
  "Diamonds": [
    { id: "std_dia", nameTr: "Standart: Elmas (Kömür)", nameEn: "Standard: Diamonds (Coal)", alt: false, meta: false, machine: "Particle Accelerator", power: 1000, out: 30, inputs: { "Coal": 600 } },
    { id: "turbo_dia", nameTr: "Alt: Turbo Elmas (Meta)", nameEn: "Alt: Turbo Diamonds (Meta)", alt: true, meta: true, machine: "Particle Accelerator", power: 1000, out: 60, inputs: { "Coal": 600, "Packaged Turbofuel": 40 } },
    { id: "oil_dia", nameTr: "Alt: Petrol Bazlı Elmas", nameEn: "Alt: Oil-Based Diamonds", alt: true, meta: false, machine: "Particle Accelerator", power: 1000, out: 40, inputs: { "Crude Oil": 200 } },
    { id: "pink_dia", nameTr: "Alt: Pembe Elmas", nameEn: "Alt: Pink Diamonds", alt: true, meta: false, machine: "Converter", power: 250, out: 15, inputs: { "Coal": 120, "Quartz Crystal": 45 } },
    { id: "cloud_dia", nameTr: "Alt: Bulutlu Elmas", nameEn: "Alt: Cloudy Diamonds", alt: true, meta: false, machine: "Particle Accelerator", power: 1000, out: 20, inputs: { "Coal": 240, "Limestone": 480 } }
  ],
  "Packaged Turbofuel": [
    { id: "std_ptf", nameTr: "Standart: Paketli Turbo Yakıt", nameEn: "Standard: Packaged Turbofuel", alt: false, meta: true, machine: "Packager", power: 10, out: 20, inputs: { "Turbofuel": 20, "Empty Canister": 20 } }
  ],
  "Time Crystal": [
    { id: "std_tc", nameTr: "Standart: Zaman Kristali", nameEn: "Standard: Time Crystal", alt: false, meta: true, machine: "Converter", power: 250, out: 6, inputs: { "Diamonds": 12 } }
  ],
  "Dark Matter Residue": [
    { id: "std_dmr", nameTr: "Standart: Karanlık Madde Kalıntısı", nameEn: "Standard: Dark Matter Residue", alt: false, meta: true, machine: "Converter", power: 250, out: 100, inputs: { "Reanimated SAM": 50 } }
  ],
  "Dark Matter Crystal": [
    { id: "std_dmc", nameTr: "Standart: Karanlık Madde Kristali", nameEn: "Standard: Dark Matter Crystal", alt: false, meta: true, machine: "Particle Accelerator", power: 1000, out: 30, inputs: { "Diamonds": 30, "Dark Matter Residue": 150 } },
    { id: "trap_dmc", nameTr: "Alt: Karanlık Madde Tuzağı", nameEn: "Alt: Dark Matter Trap", alt: true, meta: false, machine: "Particle Accelerator", power: 1000, out: 60, inputs: { "Time Crystal": 30, "Dark Matter Residue": 150 } },
    { id: "crys_dmc", nameTr: "Alt: Karanlık Madde Kristalizasyonu", nameEn: "Alt: Dark Matter Crystallization", alt: true, meta: false, machine: "Particle Accelerator", power: 1000, out: 20, inputs: { "Dark Matter Residue": 200 } }
  ],
  "Excited Photonic Matter": [
    { id: "std_epm", nameTr: "Standart: Uyarılmış Fotonik Madde", nameEn: "Standard: Excited Photonic Matter", alt: false, meta: true, machine: "Converter", power: 250, out: 200, inputs: {} }
  ],
  "Ficsite Ingot": [
    { id: "std_fing_alu", nameTr: "Standart: Ficsite Külçesi (Alüminyum - Meta)", nameEn: "Standard: Ficsite Ingot (Aluminum - Meta)", alt: false, meta: true, machine: "Converter", power: 250, out: 30, inputs: { "Reanimated SAM": 60, "Aluminum Ingot": 120 } },
    { id: "std_fing_iron", nameTr: "Standart: Ficsite Külçesi (Demir)", nameEn: "Standard: Ficsite Ingot (Iron)", alt: false, meta: false, machine: "Converter", power: 250, out: 10, inputs: { "Reanimated SAM": 40, "Iron Ingot": 240 } },
    { id: "std_fing_cat", nameTr: "Standart: Ficsite Külçesi (Kateryum)", nameEn: "Standard: Ficsite Ingot (Caterium)", alt: false, meta: false, machine: "Converter", power: 250, out: 15, inputs: { "Reanimated SAM": 45, "Caterium Ingot": 60 } }
  ],
  "Ficsite Trigon": [
    { id: "std_ftrig", nameTr: "Standart: Ficsite Üçgeni", nameEn: "Standard: Ficsite Trigon", alt: false, meta: true, machine: "Constructor", power: 4, out: 30, inputs: { "Ficsite Ingot": 10 } }
  ],
  "Superposition Oscillator": [
    { id: "std_spo", nameTr: "Standart: Süperpozisyon Osilatörü", nameEn: "Standard: Superposition Oscillator", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 5, inputs: { "Dark Matter Crystal": 30, "Crystal Oscillator": 5, "Alclad Aluminum Sheet": 45, "Excited Photonic Matter": 125 }, byprod: { "Dark Matter Residue": 125 } }
  ],
  "Neural-Quantum Processor": [
    { id: "std_nqp", nameTr: "Standart: Nöral-Kuantum İşlemci", nameEn: "Standard: Neural-Quantum Processor", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 3, inputs: { "Time Crystal": 15, "Supercomputer": 3, "Ficsite Trigon": 45, "Excited Photonic Matter": 75 }, byprod: { "Dark Matter Residue": 75 } }
  ],
  "Singularity Cell": [
    { id: "std_scell", nameTr: "Standart: Tekillik Hücresi", nameEn: "Standard: Singularity Cell", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 10, inputs: { "Nuclear Pasta": 1, "Dark Matter Crystal": 20, "Iron Plate": 100, "Concrete": 200 } }
  ],
  "Synthetic Power Shard": [
    { id: "std_sps", nameTr: "Standart: Sentetik Güç Parçası", nameEn: "Standard: Synthetic Power Shard", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 5, inputs: { "Time Crystal": 10, "Dark Matter Crystal": 10, "Quartz Crystal": 60, "Excited Photonic Matter": 60 }, byprod: { "Dark Matter Residue": 60 } }
  ],
  "Alien Power Matrix": [
    { id: "std_apm", nameTr: "Standart: Uzaylı Güç Matrisi", nameEn: "Standard: Alien Power Matrix", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 2.5, inputs: { "SAM Fluctuator": 12.5, "Synthetic Power Shard": 7.5, "Superposition Oscillator": 7.5, "Excited Photonic Matter": 60 }, byprod: { "Dark Matter Residue": 60 } }
  ],

  "Smart Plating": [
    { id: "std_sp", nameTr: "Standart: Akıllı Kaplama", nameEn: "Standard: Smart Plating", alt: false, meta: false, machine: "Assembler", power: 15, out: 2, inputs: { "Reinforced Iron Plate": 2, "Rotor": 2 } },
    { id: "plas_sp", nameTr: "Alt: Plastik Akıllı Kaplama (Meta)", nameEn: "Alt: Plastic Smart Plating (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 5, inputs: { "Reinforced Iron Plate": 2.5, "Rotor": 2.5, "Plastic": 7.5 } }
  ],
  "Versatile Framework": [
    { id: "std_vf", nameTr: "Standart: Çok Yönlü İskelet", nameEn: "Standard: Versatile Framework", alt: false, meta: false, machine: "Assembler", power: 15, out: 5, inputs: { "Modular Frame": 2.5, "Steel Beam": 30 } },
    { id: "flex_vf", nameTr: "Alt: Esnek İskelet (Meta)", nameEn: "Alt: Flexible Framework (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 7.5, inputs: { "Modular Frame": 3.75, "Steel Beam": 22.5, "Rubber": 30 } }
  ],
  "Automated Wiring": [
    { id: "std_aw", nameTr: "Standart: Otomatik Kablolama", nameEn: "Standard: Automated Wiring", alt: false, meta: false, machine: "Assembler", power: 15, out: 2.5, inputs: { "Stator": 2.5, "Cable": 50 } },
    { id: "hs_aw", nameTr: "Alt: Yüksek Hızlı Kablolama (Meta)", nameEn: "Alt: Automated Speed Wiring (Meta)", alt: true, meta: true, machine: "Manufacturer", power: 55, out: 7.5, inputs: { "Stator": 3.75, "Wire": 75, "High-Speed Connector": 1.875 } }
  ],
  "Modular Engine": [
    { id: "std_me", nameTr: "Standart: Modüler Motor", nameEn: "Standard: Modular Engine", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 1, inputs: { "Motor": 2, "Rubber": 15, "Smart Plating": 2 } }
  ],
  "Adaptive Control Unit": [
    { id: "std_acu", nameTr: "Standart: Uyarlanabilir Kontrol Ünitesi", nameEn: "Standard: Adaptive Control Unit", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 1, inputs: { "Automated Wiring": 5, "Circuit Board": 5, "Heavy Modular Frame": 1, "Computer": 2 } }
  ],
  "Assembly Director System": [
    { id: "std_ads", nameTr: "Standart: Montaj Direktör Sistemi", nameEn: "Standard: Assembly Director System", alt: false, meta: true, machine: "Assembler", power: 15, out: 0.75, inputs: { "Adaptive Control Unit": 1.5, "Supercomputer": 0.75 } }
  ],
  "Magnetic Field Generator": [
    { id: "std_mfg", nameTr: "Standart: Manyetik Alan Jeneratörü", nameEn: "Standard: Magnetic Field Generator", alt: false, meta: true, machine: "Assembler", power: 15, out: 1, inputs: { "Versatile Framework": 2.5, "Electromagnetic Control Rod": 1 } }
  ],
  "Thermal Propulsion Rocket": [
    { id: "std_tpr", nameTr: "Standart: Termal İtki Roketi", nameEn: "Standard: Thermal Propulsion Rocket", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 1, inputs: { "Modular Engine": 2.5, "Turbo Motor": 1, "Cooling System": 3, "Fused Modular Frame": 1 } }
  ],
  "Nuclear Pasta": [
    { id: "std_np", nameTr: "Standart: Nükleer Makarna", nameEn: "Standard: Nuclear Pasta", alt: false, meta: true, machine: "Particle Accelerator", power: 1000, out: 0.5, inputs: { "Copper Powder": 100, "Pressure Conversion Cube": 0.5 } }
  ],
  "Biochemical Sculptor": [
    { id: "std_bs", nameTr: "Standart: Biyokimyasal Heykeltıraş", nameEn: "Standard: Biochemical Sculptor", alt: false, meta: true, machine: "Blender", power: 75, out: 2, inputs: { "Assembly Director System": 0.5, "Ficsite Trigon": 40, "Water": 10 } }
  ],
  "AI Expansion Server": [
    { id: "std_aies", nameTr: "Standart: YZ Genişletme Sunucusu", nameEn: "Standard: AI Expansion Server", alt: false, meta: true, machine: "Quantum Encoder", power: 1000, out: 4, inputs: { "Magnetic Field Generator": 4, "Neural-Quantum Processor": 4, "Superposition Oscillator": 4, "Excited Photonic Matter": 100 }, byprod: { "Dark Matter Residue": 100 } }
  ],
  "Ballistic Warp Drive": [
    { id: "std_bwd", nameTr: "Standart: Balistik Büküm Sürücüsü", nameEn: "Standard: Ballistic Warp Drive", alt: false, meta: true, machine: "Manufacturer", power: 55, out: 1, inputs: { "Thermal Propulsion Rocket": 1, "Singularity Cell": 5, "Dark Matter Crystal": 40, "Superposition Oscillator": 2 } }
  ]
};

const TEMPLATES = [
  { id: "t01", cat: "Starter", core: true, biome: "grass", tr: "Başlangıç Demir & Dimensional Depot", en: "Starter Iron & Dimensional Depot", out: { "Iron Plate": 60, "Iron Rod": 60, "Screw": 120, "Reinforced Iron Plate": 10 }, raw: { "Iron Ore": 240 }, mw: 120 },
  { id: "t02", cat: "Starter", core: true, biome: "grass", tr: "Bakır Tel, Kablo & Levha Tesisi", en: "Copper Wire, Cable & Sheet Plant", out: { "Wire": 180, "Cable": 60, "Copper Sheet": 40 }, raw: { "Copper Ore": 240 }, mw: 95 },
  { id: "t03", cat: "Starter", core: true, biome: "grass", tr: "Islak Beton Kulesi", en: "Wet Concrete Tower", out: { "Concrete": 240 }, raw: { "Limestone": 360, "Water": 300 }, mw: 110 },
  { id: "t04", cat: "Steel", core: true, biome: "rocky", tr: "Katı Çelik Kiriş & Boru Kompleksi", en: "Solid Steel Beam & Pipe Complex", out: { "Steel Beam": 60, "Steel Pipe": 120 }, raw: { "Iron Ore": 320, "Coal": 320 }, mw: 260 },
  { id: "t05", cat: "Steel", core: false, biome: "rocky", tr: "Modüler Çerçeve & Rotor Tesisi", en: "Modular Frame & Rotor Plant", out: { "Modular Frame": 15, "Rotor": 20 }, raw: { "Iron Ore": 270, "Coal": 90 }, mw: 185 },
  { id: "t06", cat: "Steel", core: false, biome: "rocky", tr: "Kaplamalı Kiriş & Motor Kulesi", en: "Encased Beam & Motor Tower", out: { "Encased Industrial Beam": 20, "Motor": 15 }, raw: { "Iron Ore": 360, "Coal": 240, "Limestone": 150 }, mw: 310 },
  { id: "t07", cat: "Heavy", core: true, biome: "rocky", tr: "10/dk Ağır Kaplamalı Çerçeve (HMF)", en: "10/min Heavy Encased Frame (HMF)", out: { "Heavy Modular Frame": 10 }, raw: { "Iron Ore": 480, "Coal": 260, "Limestone": 380 }, mw: 540 },
  { id: "t08", cat: "Electronics", core: true, biome: "northern", tr: "Hızlı Tel & YZ Sınırlayıcı Tesisi", en: "Quickwire & AI Limiter Plant", out: { "Quickwire": 360, "AI Limiter": 15 }, raw: { "Caterium Ore": 180, "Copper Ore": 150 }, mw: 210 },
  { id: "t09", cat: "Electronics", core: false, biome: "northern", tr: "Saf Kuvars & Ucuz Silika Kulesi", en: "Pure Quartz & Cheap Silica Tower", out: { "Quartz Crystal": 105, "Silica": 105 }, raw: { "Raw Quartz": 180, "Limestone": 75, "Water": 75 }, mw: 190 },
  { id: "t10", cat: "Electronics", core: false, biome: "northern", tr: "Silikon Devre Kartı & Osilatör Üssü", en: "Silicon Circuit Board & Oscillator Hub", out: { "Circuit Board": 50, "Crystal Oscillator": 7.5 }, raw: { "Copper Ore": 220, "Raw Quartz": 165, "Limestone": 90 }, mw: 390 },
  { id: "t11", cat: "Electronics", core: true, biome: "northern", tr: "Kristal Bilgisayar & Bağlayıcı Tesisi", en: "Crystal Computer & Connector Plant", out: { "Computer": 10, "High-Speed Connector": 7.5 }, raw: { "Copper Ore": 320, "Caterium Ore": 180, "Raw Quartz": 180 }, mw: 580 },
  { id: "t12", cat: "Electronics", core: false, biome: "northern", tr: "Süper Bilgisayar Mega Kompleksi", en: "Supercomputer Mega Complex", out: { "Supercomputer": 5 }, raw: { "Copper Ore": 420, "Caterium Ore": 240, "Raw Quartz": 220, "Crude Oil": 150 }, mw: 890 },
  { id: "t13", cat: "Oil & Power", core: true, biome: "goldcoast", tr: "600 Petrol -> Plastik & Kauçuk", en: "600 Oil -> Plastic & Rubber", out: { "Plastic": 200, "Rubber": 200 }, raw: { "Crude Oil": 600 }, mw: 720 },
  { id: "t14", cat: "Oil & Power", core: false, biome: "goldcoast", tr: "Seyreltilmiş Yakıt Santrali (+20 GW)", en: "Diluted Fuel Power Plant (+20 GW)", out: { "Fuel": 800 }, raw: { "Crude Oil": 600, "Water": 800 }, mw: -18500 },
  { id: "t15", cat: "Oil & Power", core: false, biome: "goldcoast", tr: "Nitro Roket Yakıtı Santrali (+75 GW)", en: "Nitro Rocket Fuel Plant (+75 GW)", out: { "Rocket Fuel": 600 }, raw: { "Crude Oil": 300, "Nitrogen Gas": 300, "Sulfur": 400, "Coal": 200 }, mw: -75000 },
  { id: "t16", cat: "Aluminum", core: false, biome: "swamp", tr: "Sulu Alümina & Saf Alüminyum Tesisi", en: "Sloppy Alumina & Pure Aluminum Plant", out: { "Aluminum Ingot": 360 }, raw: { "Bauxite": 600, "Coal": 360, "Water": 600 }, mw: 680 },
  { id: "t17", cat: "Aluminum", core: false, biome: "swamp", tr: "Alclad Levha, Muhafaza & Isı Emici", en: "Alclad Sheet, Casing & Heat Sink", out: { "Alclad Aluminum Sheet": 120, "Aluminum Casing": 180, "Heat Sink": 15 }, raw: { "Bauxite": 600, "Copper Ore": 180, "Coal": 360 }, mw: 840 },
  { id: "t18", cat: "Aluminum", core: false, biome: "swamp", tr: "Soğutma Sistemi & Radyo Kontrol", en: "Cooling System & Radio Control", out: { "Cooling System": 12, "Radio Control Unit": 5 }, raw: { "Bauxite": 480, "Nitrogen Gas": 300, "Raw Quartz": 120 }, mw: 960 },
  { id: "t19", cat: "Nuclear", core: false, biome: "swamp", tr: "Uranyum & Plütonyum Çubuk (+62.5 GW)", en: "Uranium & Plutonium Rods (+62.5 GW)", out: { "Uranium Fuel Rod": 3, "Plutonium Fuel Rod": 1.5 }, raw: { "Uranium": 300, "Sulfur": 300, "Nitrogen Gas": 240, "Bauxite": 240 }, mw: -62500 },
  { id: "t20", cat: "Space Elevator", core: false, biome: "rocky", tr: "Faz 2-3: Akıllı Kaplama & İskelet", en: "Phase 2-3: Smart Plating & Framework", out: { "Smart Plating": 6, "Versatile Framework": 10, "Automated Wiring": 5 }, raw: { "Iron Ore": 480, "Copper Ore": 240, "Coal": 180 }, mw: 420 },
  { id: "t21", cat: "Space Elevator", core: false, biome: "northern", tr: "Faz 4: Montaj Direktör & Manyetik Gen", en: "Phase 4: Director & Magnetic Gen", out: { "Assembly Director System": 1.5, "Magnetic Field Generator": 2 }, raw: { "Iron Ore": 540, "Copper Ore": 480, "Caterium Ore": 240 }, mw: 1150 },
  { id: "t22", cat: "Space Elevator", core: false, biome: "swamp", tr: "Faz 4: Termal İtki Roketi Tesisi", en: "Phase 4: Thermal Propulsion Rocket", out: { "Thermal Propulsion Rocket": 2 }, raw: { "Bauxite": 480, "Nitrogen Gas": 300, "Crude Oil": 300 }, mw: 1480 },
  { id: "t23", cat: "Quantum", core: false, biome: "dune", tr: "SAM Dalgalandırıcı & Ficsite Üçgeni", en: "SAM Fluctuator & Ficsite Trigon", out: { "SAM Fluctuator": 20, "Ficsite Trigon": 60 }, raw: { "SAM": 480, "Aluminum Ingot": 240, "Iron Ore": 180 }, mw: 1650 },
  { id: "t24", cat: "Quantum", core: false, biome: "dune", tr: "Turbo Elmas & Zaman Kristali", en: "Turbo Diamonds & Time Crystal", out: { "Diamonds": 60, "Time Crystal": 18 }, raw: { "Coal": 600, "Turbofuel": 40 }, mw: 2250 },
  { id: "t25", cat: "Quantum", core: false, biome: "dune", tr: "Karanlık Madde & Fotonik Madde", en: "Dark Matter & Photonic Matter", out: { "Dark Matter Crystal": 60, "Excited Photonic Matter": 400 }, raw: { "SAM": 300, "Coal": 600 }, mw: 2900 },
  { id: "t26", cat: "Quantum", core: false, biome: "dune", tr: "Nükleer Makarna & Tekillik Hücresi", en: "Nuclear Pasta & Singularity Cell", out: { "Nuclear Pasta": 1, "Singularity Cell": 10 }, raw: { "Copper Ore": 600, "Bauxite": 300, "SAM": 240 }, mw: 3400 },
  { id: "t27", cat: "Nuclear", core: false, biome: "dune", tr: "Sıfır Atık Ficsonium Yakıt Döngüsü", en: "Zero-Waste Ficsonium Fuel Loop", out: { "Ficsonium Fuel Rod": 2.5 }, raw: { "SAM": 480, "Bauxite": 300, "Coal": 600 }, mw: 4800 },
  { id: "t28", cat: "Quantum", core: false, biome: "dune", tr: "Faz 5: Balistik Büküm Sürücüsü (2/dk)", en: "Phase 5: Ballistic Warp Drive (2/min)", out: { "Ballistic Warp Drive": 2 }, raw: { "SAM": 600, "Copper Ore": 720, "Bauxite": 600, "Nitrogen Gas": 450 }, mw: 5600 }
];

const MANUAL_ITEMS = [
  { tr: "Mercer Sphere", en: "Mercer Sphere", howTr: "Harita keşfi (Dimensional Depot yükseltmeleri)", howEn: "Exploration (Dimensional Depot upgrades)" },
  { tr: "Somersloop", en: "Somersloop", howTr: "Harita keşfi (Makine çarpanı & Alien Power Augmenter)", howEn: "Exploration (Machine amplification & Power Augmenter)" },
  { tr: "Power Slug", en: "Power Slug", howTr: "Doğadan toplanır (Power Shard üretimi)", howEn: "Foraged in world (Power Shard crafting)" },
  { tr: "Hard Drive", en: "Hard Drive", howTr: "Crash Site kapsüllerinden toplanır, MAM'da taranır", howEn: "Crash Sites; researched in MAM for alternate recipes" },
  { tr: "Alien DNA Capsule", en: "Alien DNA Capsule", howTr: "Yaratık kalıntılarından üretilir, AWESOME Sink puanı verir", howEn: "Crafted from Alien Remains; sunk for AWESOME coupons" },
  { tr: "FICSIT Coupon", en: "FICSIT Coupon", howTr: "AWESOME Sink üzerinden basılır", howEn: "Printed via AWESOME Sink" },
  { tr: "Portable Miner", en: "Portable Miner", howTr: "Equipment Workshop el üretimi", howEn: "Hand-crafted in Equipment Workshop" },
  { tr: "Jetpack & Hoverpack", en: "Jetpack & Hoverpack", howTr: "Equipment Workshop uçuş ekipmanı", howEn: "Equipment Workshop flight gear" },
  { tr: "Chainsaw", en: "Chainsaw", howTr: "Equipment Workshop bitki temizleme aracı", howEn: "Equipment Workshop clearing tool" },
  { tr: "Xeno-Basher & Rifle", en: "Xeno-Basher & Rifle", howTr: "Equipment Workshop silahları", howEn: "Equipment Workshop weapons" },
  { tr: "Nobelisk Detonator", en: "Nobelisk Detonator", howTr: "Equipment Workshop patlayıcı tetikleyici", howEn: "Equipment Workshop detonator" },
  { tr: "Zipline", en: "Zipline", howTr: "Equipment Workshop hat kaydırıcı", howEn: "Equipment Workshop traversal tool" },
  { tr: "Object Scanner", en: "Object Scanner", howTr: "Equipment Workshop tarayıcı", howEn: "Equipment Workshop scanner" },
  { tr: "Factory Cart & Cyber Wagon", en: "Factory Cart & Cyber Wagon", howTr: "AWESOME Shop kupon açılımı", howEn: "Unlocked in AWESOME Shop" },
  { tr: "Beryl Nut / Paleberry / Bacon Agaric", en: "Beryl Nut / Paleberry / Bacon Agaric", howTr: "Doğadan toplanan iyileştirme bitkileri", howEn: "Foraged natural healing items" },
  { tr: "FICSMAS Gifts", en: "FICSMAS Gifts", howTr: "Aralık FICSMAS mevsimsel etkinliği", howEn: "December FICSMAS seasonal event" },
  { tr: "Lizard Doggo Finds", en: "Lizard Doggo Finds", howTr: "Evcil Lizard Doggo rastgele buluntuları", howEn: "Random items from tamed Lizard Doggos" }
];

const RESOURCE_CAPS = {
  "Iron Ore": 92100,
  "Copper Ore": 36900,
  "Limestone": 69300,
  "Coal": 42300,
  "Caterium Ore": 15000,
  "Raw Quartz": 13500,
  "Sulfur": 10800,
  "Crude Oil": 12600,
  "Bauxite": 12300,
  "Nitrogen Gas": 12000,
  "Uranium": 2100,
  "SAM": 10200
};

function fmtItem(k) {
  const it = ITEMS[k];
  if (!it) return k;
  if (currentLang === 'tr') return it.tr;
  if (currentLang === 'en') return k;
  return `${it.tr} (${k})`;
}

function fmtBiome(bk) {
  const b = BIOMES[bk] || BIOMES.rocky;
  if (currentLang === 'tr') return b.tr;
  if (currentLang === 'en') return b.en;
  return `${b.tr} / ${b.en}`;
}

function setLang(lang) {
  currentLang = lang;
  ['tr', 'en', 'both'].forEach(l => document.getElementById('btn-' + l).classList.toggle('active', l === lang));
  if (currentLang === 'en') {
    document.getElementById('ui-title').textContent = "Satisfactory 1.1 Industrial Cockpit & Live Factory Editor";
    document.getElementById('ui-sub').textContent = "100% Standard + Alternate Recipes • Interactive Biome & Rail Canvas • Live Clock Speed";
    document.getElementById('canvas-head').textContent = "🗺️ Interactive Biome, Machine Flow & Rail Network Canvas";
    document.getElementById('mtab-biomes').textContent = "Biome & Rail Map";
    document.getElementById('mtab-flow').textContent = "Production Chain & Flow";
    document.getElementById('mtab-tpl').textContent = "Ready Factories (28)";
    document.getElementById('mtab-codex').textContent = "Complete Recipe Codex";
    document.getElementById('res-head').textContent = "⛏️ World Raw Resource Cap Utilization (Satisfactory 1.1)";
    document.getElementById('insp-head').textContent = "🎛️ Live Recipe & Clock Speed Editor";
    document.getElementById('tgt-head').textContent = "🎯 Target Outputs (/min)";
    document.getElementById('quick-tpl-head').textContent = "🏭 Ready Factory Sync";
    document.getElementById('btn-reset-all').textContent = "Reset";
  } else {
    document.getElementById('ui-title').textContent = "Satisfactory 1.1 Endüstriyel Kokpit & Canlı Fabrika Editörü";
    document.getElementById('ui-sub').textContent = "Tüm Standart + Tüm Alternatif Tarifler • İnteraktif Biyom & Tren Tuvali • Canlı Saat Hızı";
    document.getElementById('canvas-head').textContent = "🗺️ İnteraktif Biyom, Makine Akışı & Tren Ağı Tuvali";
    document.getElementById('mtab-biomes').textContent = "Biyom & Tren Haritası";
    document.getElementById('mtab-flow').textContent = "Üretim Zinciri & Akış";
    document.getElementById('mtab-tpl').textContent = "Hazır Fabrikalar (28)";
    document.getElementById('mtab-codex').textContent = "Tam Tarif Ansiklopedisi";
    document.getElementById('res-head').textContent = "⛏️ Dünya Hammadde Kapasite Kullanımı (Satisfactory 1.1)";
    document.getElementById('insp-head').textContent = "🎛️ Canlı Tarif & Saat Hızı Editörü";
    document.getElementById('tgt-head').textContent = "🎯 Hedef Üretimler (/dk)";
    document.getElementById('quick-tpl-head').textContent = "🏭 Hazır Tesis Senkronizasyonu";
    document.getElementById('btn-reset-all').textContent = "Sıfırla";
  }
  renderAll();
}

function switchCanvasMode(mode, btn) {
  activeCanvasMode = mode;
  document.querySelectorAll('.mode-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.querySelectorAll('.subview').forEach(sv => sv.classList.remove('active'));
  document.getElementById('sub-' + mode).classList.add('active');
  recalculate();
}

function setRecipeMode(mode) {
  recipeMode = mode;
  customRecipes = {};
  recalculate();
}

function getChosenRecipe(item) {
  const list = RECIPES[item];
  if (!list || !list.length) return null;
  if (customRecipes[item]) {
    const found = list.find(r => r.id === customRecipes[item]);
    if (found) return found;
  }
  if (recipeMode === 'meta') return list.find(r => r.meta) || list[0];
  return list.find(r => !r.alt) || list[0];
}

function getClockFactor(item) {
  const pct = customClocks[item] || 100;
  return pct / 100;
}

function getItemBiome(item) {
  return customBiomes[item] || (ITEMS[item] && ITEMS[item].biome) || 'rocky';
}

function syncInspectorControls(chainItems) {
  const allEditable = Array.from(new Set([...Object.keys(RECIPES), ...chainItems]));
  if (!allEditable.includes(inspectedItem)) inspectedItem = allEditable[0] || "Ballistic Warp Drive";

  const itemSel = document.getElementById('insp-item-select');
  itemSel.innerHTML = allEditable.map(k => `<option value="${k}" ${k === inspectedItem ? 'selected' : ''}>${fmtItem(k)}</option>`).join('');

  const recList = RECIPES[inspectedItem] || [];
  const activeRec = getChosenRecipe(inspectedItem);
  const recSel = document.getElementById('insp-recipe-select');
  recSel.innerHTML = recList.map(r => {
    const lbl = currentLang === 'en' ? r.nameEn : r.nameTr;
    return `<option value="${r.id}" ${activeRec && r.id === activeRec.id ? 'selected' : ''}>${lbl}</option>`;
  }).join('');

  const clockPct = customClocks[inspectedItem] || 100;
  document.getElementById('insp-clock-slider').value = clockPct;
  document.getElementById('insp-clock-val').textContent = `${clockPct}%`;

  const bSel = document.getElementById('insp-biome-select');
  const curB = getItemBiome(inspectedItem);
  bSel.innerHTML = Object.keys(BIOMES).map(bk => `<option value="${bk}" ${bk === curB ? 'selected' : ''}>${fmtBiome(bk)}</option>`).join('');

  if (activeRec) {
    const effOut = (activeRec.out * (clockPct / 100)).toFixed(2);
    const effMw = (activeRec.power * Math.pow(clockPct / 100, 1.321928)).toFixed(1);
    document.getElementById('insp-summary').innerHTML =
      `<b>${activeRec.machine}</b> • Tek makine çıkış: <b>${effOut}/dk</b> • Güç: <b>${effMw} MW</b> • Konum: <b>${fmtBiome(curB)}</b>`;
  }
}

function selectInspectedItem(item) {
  inspectedItem = item;
  recalculate();
}

function applyInspectedRecipe(recId) {
  customRecipes[inspectedItem] = recId;
  recalculate();
}

function applyInspectedClock(pct) {
  customClocks[inspectedItem] = parseInt(pct, 10) || 100;
  recalculate();
}

function applyInspectedBiome(bKey) {
  customBiomes[inspectedItem] = bKey;
  recalculate();
}

function renderTargetGrid() {
  const grid = document.getElementById('target-mini-grid');
  grid.innerHTML = TARGET_ITEMS.map(item => `
    <div class="target-cell">
      <label title="${fmtItem(item)}">${fmtItem(item)}</label>
      <input type="number" min="0" step="0.5" value="${targets[item] || 0}" onchange="setTargetVal('${item}', this.value)" />
    </div>
  `).join('');
}

function setTargetVal(item, val) {
  const v = parseFloat(val) || 0;
  if (v <= 0) delete targets[item];
  else targets[item] = v;
  recalculate();
}

function applyPreset(key) {
  targets = {};
  if (key === 'endgame2') {
    targets = { "Ballistic Warp Drive": 2, "AI Expansion Server": 2, "Biochemical Sculptor": 2, "Nuclear Pasta": 2 };
  } else if (key === 'nuclear') {
    targets = { "Ficsonium Fuel Rod": 2.5, "Plutonium Fuel Rod": 1, "Uranium Fuel Rod": 3 };
  } else if (key === 'rocketfuel') {
    targets = { "Rocket Fuel": 600, "Ionized Fuel": 120 };
  } else if (key === 'rod2') {
    targets = { "Iron Rod": 2 };
  }
  renderTargetGrid();
  recalculate();
}

function resetAllState() {
  targets = {};
  customRecipes = {};
  customClocks = {};
  customBiomes = {};
  selectedTemplates = {};
  completedTasks = {};
  renderTargetGrid();
  recalculate();
}

function addCoreFactories() {
  TEMPLATES.forEach(t => { if (t.core) selectedTemplates[t.id] = 1; });
  recalculate();
}

function changeTpl(id, delta) {
  const next = Math.max(0, (selectedTemplates[id] || 0) + delta);
  if (next === 0) delete selectedTemplates[id];
  else selectedTemplates[id] = next;
  recalculate();
}

function changeTplBiome(id, bKey) {
  templateBiomes[id] = bKey;
  recalculate();
}

function toggleTask(id) {
  completedTasks[id] = !completedTasks[id];
  recalculate();
}

function recalculate() {
  const deduct = document.getElementById('chk-deduct') ? document.getElementById('chk-deduct').checked : true;

  const tplSupply = {};
  const tplRaw = {};
  let tplMw = 0;
  let activeTplCount = 0;

  TEMPLATES.forEach(tpl => {
    const q = selectedTemplates[tpl.id] || 0;
    if (q > 0) {
      activeTplCount += q;
      tplMw += tpl.mw * q;
      Object.entries(tpl.out).forEach(([k, v]) => { tplSupply[k] = (tplSupply[k] || 0) + v * q; });
      Object.entries(tpl.raw).forEach(([k, v]) => { tplRaw[k] = (tplRaw[k] || 0) + v * q; });
    }
  });

  const demand = {};
  const rawDemand = { ...tplRaw };
  // Consume ready-made template output at every level BEFORE expanding its recipe.
  // A shared remaining pool prevents the same template output being deducted twice.
  const tplRemaining = deduct ? { ...tplSupply } : {};

  function walkDemand(item, rate, depth = 0, path = []) {
    if (rate <= 0.0001) return;
    if (depth > 40 || path.includes(item)) return; // cycle/depth safety
    if (ITEMS[item] && ITEMS[item].raw) {
      rawDemand[item] = (rawDemand[item] || 0) + rate;
      return;
    }
    let netRate = rate;
    if (deduct && (tplRemaining[item] || 0) > 0) {
      const used = Math.min(netRate, tplRemaining[item]);
      netRate -= used;
      tplRemaining[item] -= used;
    }
    if (netRate <= 0.0001) return;
    demand[item] = (demand[item] || 0) + netRate;
    const rec = getChosenRecipe(item);
    if (!rec) return;
    const effOut = rec.out * getClockFactor(item);
    const mult = netRate / effOut;
    Object.entries(rec.inputs).forEach(([ik, iv]) => walkDemand(ik, iv * mult, depth + 1, [...path, item]));
  }

  Object.entries(targets).forEach(([item, rate]) => walkDemand(item, rate));

  const chainItems = Object.keys(demand).filter(k => demand[k] > 0.0001);

  let totalMachines = 0;
  let totalMw = tplMw;
  const biomeNodes = { grass: [], rocky: [], northern: [], goldcoast: [], swamp: [], dune: [] };
  const flowRows = [];

  chainItems.forEach(item => {
    const rate = demand[item];
    const rec = getChosenRecipe(item);
    const clk = getClockFactor(item);
    const effOut = rec.out * clk;
    const exactM = rate / effOut;
    const wholeM = Math.ceil(exactM - 0.0001);
    const actualClk = ((exactM / wholeM) * (clk * 100)).toFixed(1);
    const effectiveClock = Number(actualClk) / 100;
    const mw = wholeM * rec.power * Math.pow(effectiveClock, 1.321928);

    totalMachines += wholeM;
    totalMw += mw;

    const bk = getItemBiome(item);
    const taskId = `task_auto_${item}`;
    biomeNodes[bk].push({
      taskId,
      isTpl: false,
      item,
      label: `${fmtItem(item)} • ${rate.toFixed(1)}/dk`,
      sub: `${wholeM}x ${rec.machine} (@${actualClk}%)`
    });

    let byHtml = '';
    if (rec.byprod) {
      const bStr = Object.entries(rec.byprod).map(([b, v]) => `${(v * exactM).toFixed(1)} ${fmtItem(b)}`).join(', ');
      byHtml = ` <span class="badge b-by">♻️ ${bStr}</span>`;
    }

    flowRows.push(`
      <tr class="selected-row ${item === inspectedItem ? 'active-row' : ''}" onclick="selectInspectedItem('${item}')">
        <td><b>${fmtItem(item)}</b> ${rec.alt ? '<span class="badge b-alt">ALT</span>' : '<span class="badge b-std">STD</span>'}${byHtml}</td>
        <td><b>${rate.toFixed(2)}</b>/dk</td>
        <td>${currentLang === 'en' ? rec.nameEn : rec.nameTr}</td>
        <td><b>${wholeM}x</b> ${rec.machine} <span style="color:var(--accent)">(@${actualClk}%)</span></td>
        <td>${mw.toFixed(0)} MW</td>
        <td>${fmtBiome(bk)}</td>
      </tr>
    `);
  });

  TEMPLATES.forEach(tpl => {
    const q = selectedTemplates[tpl.id] || 0;
    if (q > 0) {
      const bk = templateBiomes[tpl.id] || tpl.biome;
      const taskId = `task_tpl_${tpl.id}`;
      biomeNodes[bk].push({
        taskId,
        isTpl: true,
        item: null,
        label: `🏭 ${q}x ${currentLang === 'en' ? tpl.en : tpl.tr}`,
        sub: tpl.mw < 0 ? `+${Math.abs(tpl.mw * q)} MW` : `${tpl.mw * q} MW`
      });
    }
  });

  // Update Cockpit Telemetry
  const powerClass = totalMw < 0 ? 'ok' : (totalMw > 45000 ? 'warn' : '');
  const powerLabel = totalMw < 0 ? `+${Math.abs(totalMw).toFixed(0)} MW (Net)` : `${totalMw.toFixed(0)} MW`;
  const activeBiomes = Object.values(biomeNodes).filter(arr => arr.length > 0).length;

  document.getElementById('cockpit-telemetry').innerHTML = `
    <div class="tele-pill"><span class="tele-lbl">${currentLang === 'en' ? 'Machines' : 'Toplam Makine'}</span><span class="tele-val info">${totalMachines}</span></div>
    <div class="tele-pill"><span class="tele-lbl">${currentLang === 'en' ? 'Power Balance' : 'Güç Dengesi'}</span><span class="tele-val ${powerClass}">${powerLabel}</span></div>
    <div class="tele-pill"><span class="tele-lbl">${currentLang === 'en' ? 'Active Biomes' : 'Aktif Bölge'}</span><span class="tele-val">${activeBiomes} / 6</span></div>
    <div class="tele-pill"><span class="tele-lbl">${currentLang === 'en' ? 'Ready Plants' : 'Hazır Tesis'}</span><span class="tele-val ok">${activeTplCount}</span></div>
  `;

  // Render Biome & Rail Interactive Canvas
  document.getElementById('biome-canvas-grid').innerHTML = Object.entries(BIOMES).map(([bk, bObj]) => {
    const nodes = biomeNodes[bk];
    const isSelBiome = getItemBiome(inspectedItem) === bk;
    const linesHtml = nodes.length === 0
      ? `<div style="font-size:11px; color:var(--muted); font-style:italic;">${currentLang === 'en' ? 'No assigned units yet' : 'Henüz atanmış hat yok'}</div>`
      : nodes.map(n => {
          const done = !!completedTasks[n.taskId];
          const clickAttr = n.item ? `onclick="event.stopPropagation(); selectInspectedItem('${n.item}')"` : '';
          return `
            <div class="node-line ${n.isTpl ? 'tpl-line' : ''} ${done ? 'done-line' : ''}" ${clickAttr}>
              <label style="display:flex; align-items:center; gap:6px; cursor:pointer; flex:1;" onclick="event.stopPropagation()">
                <input type="checkbox" ${done ? 'checked' : ''} onchange="toggleTask('${n.taskId}')" style="accent-color:var(--green);" />
                <span>${n.label}</span>
              </label>
              <span style="color:var(--muted); font-size:10.5px; white-space:nowrap;">${n.sub}</span>
            </div>
          `;
        }).join('');

    return `
      <div class="biome-node-card ${isSelBiome ? 'active' : ''}" onclick="applyInspectedBiome('${bk}')">
        <div class="biome-top">
          <span class="biome-name">${fmtBiome(bk)}</span>
          <span class="rail-tag">🚄 ${currentLang === 'en' ? bObj.railEn : bObj.railTr}</span>
        </div>
        ${linesHtml}
      </div>
    `;
  }).join('');

  document.getElementById('rail-corridor-bar').innerHTML = `
    <span>🚄 <b>${currentLang === 'en' ? 'Inter-Biome Train & Drone Bus:' : 'Bölgeler Arası Tren & Drone Lojistiği:'}</b> ${currentLang === 'en' ? 'Click any biome card to route the currently inspected item there.' : 'Seçili parçayı o bölgeye yönlendirmek için herhangi bir biyom kartına tıklayın.'}</span>
    <span><b>${currentLang === 'en' ? 'Active Feeders:' : 'Aktif Koridor:'}</b> ${activeBiomes} ${currentLang === 'en' ? 'Hubs Connected' : 'Merkez Bağlı'}</span>
  `;

  // Render Flow Table
  const ftbody = document.getElementById('flow-tbody');
  ftbody.innerHTML = flowRows.length
    ? flowRows.join('')
    : `<tr><td colspan="6" style="text-align:center; color:var(--muted); padding:18px;">${currentLang === 'en' ? 'Select target outputs on the right to generate the live chain.' : 'Canlı zinciri oluşturmak için sağdan hedef üretim girin.'}</td></tr>`;

  // Render World Resource Bars
  document.getElementById('res-bars').innerHTML = Object.entries(RESOURCE_CAPS).map(([rk, cap]) => {
    const used = rawDemand[rk] || 0;
    const pct = Math.min(100, (used / cap) * 100);
    const cls = pct > 85 ? 'bar-fill danger' : (pct > 55 ? 'bar-fill warn' : 'bar-fill');
    return `
      <div>
        <div style="display:flex; justify-content:space-between; font-size:11px;">
          <b>${fmtItem(rk)}</b>
          <span>${used.toFixed(0)} / ${cap.toLocaleString()} (${pct.toFixed(1)}%)</span>
        </div>
        <div class="bar-bg"><div class="${cls}" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join('');

  renderCompactTemplates();
  renderFullTemplates();
  syncInspectorControls(chainItems);
}

function renderCompactTemplates() {
  document.getElementById('tpl-compact-list').innerHTML = TEMPLATES.map(tpl => {
    const q = selectedTemplates[tpl.id] || 0;
    const name = currentLang === 'en' ? tpl.en : tpl.tr;
    return `
      <div class="tpl-row ${q > 0 ? 'on' : ''}">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${name}</div>
          <div style="font-size:10.5px; color:var(--muted);">${tpl.cat} • ${tpl.mw < 0 ? '+' + Math.abs(tpl.mw) + ' MW' : tpl.mw + ' MW'}</div>
        </div>
        <div class="stepper">
          <button onclick="changeTpl('${tpl.id}', -1)">-</button>
          <span style="min-width:16px; text-align:center; font-weight:800;">${q}</span>
          <button onclick="changeTpl('${tpl.id}', 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function renderFullTemplates() {
  const cats = ['ALL', ...new Set(TEMPLATES.map(t => t.cat))];
  document.getElementById('tpl-cat-bar').innerHTML = cats.map(c =>
    `<button class="btn ${activeTplCat === c ? 'btn-accent' : ''}" onclick="activeTplCat='${c}'; recalculate();">${c}</button>`
  ).join('');

  document.getElementById('tpl-full-tbody').innerHTML = TEMPLATES
    .filter(t => activeTplCat === 'ALL' || t.cat === activeTplCat)
    .map(tpl => {
      const q = selectedTemplates[tpl.id] || 0;
      const bk = templateBiomes[tpl.id] || tpl.biome;
      const outStr = Object.entries(tpl.out).map(([k, v]) => `${v}/dk ${fmtItem(k)}`).join(', ');
      const bOpts = Object.keys(BIOMES).map(k => `<option value="${k}" ${k === bk ? 'selected' : ''}>${fmtBiome(k)}</option>`).join('');
      return `
        <tr>
          <td><b>${currentLang === 'en' ? tpl.en : tpl.tr}</b></td>
          <td><span class="badge b-std">${tpl.cat}</span></td>
          <td>${outStr}</td>
          <td><select onchange="changeTplBiome('${tpl.id}', this.value)">${bOpts}</select></td>
          <td>${tpl.mw < 0 ? '+' + Math.abs(tpl.mw) + ' MW' : tpl.mw + ' MW'}</td>
          <td>
            <div class="stepper">
              <button onclick="changeTpl('${tpl.id}', -1)">-</button>
              <span style="min-width:18px; text-align:center; font-weight:800;">${q}</span>
              <button onclick="changeTpl('${tpl.id}', 1)">+</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
}

function renderCodex() {
  const qEl = document.getElementById('codex-q');
  const tEl = document.getElementById('codex-type');
  const query = qEl ? qEl.value.toLowerCase() : '';
  const typeFilter = tEl ? tEl.value : 'ALL';
  const rows = [];

  Object.entries(RECIPES).forEach(([item, rList]) => {
    rList.forEach(r => {
      if (typeFilter === 'STD' && r.alt) return;
      if (typeFilter === 'ALT' && !r.alt) return;
      const itemLbl = fmtItem(item);
      const rLbl = currentLang === 'en' ? r.nameEn : (currentLang === 'both' ? `${r.nameTr} / ${r.nameEn}` : r.nameTr);
      if (query && !itemLbl.toLowerCase().includes(query) && !rLbl.toLowerCase().includes(query) && !item.toLowerCase().includes(query)) return;
      const inStr = Object.entries(r.inputs).map(([ik, iv]) => `${iv} ${fmtItem(ik)}`).join(' + ') || '—';
      let outStr = `<b>${r.out} ${fmtItem(item)}</b>`;
      if (r.byprod) outStr += ' + ' + Object.entries(r.byprod).map(([bk, bv]) => `${bv} ${fmtItem(bk)}`).join(' + ');
      rows.push(`
        <tr>
          <td><b>${itemLbl}</b></td>
          <td>${rLbl} ${r.alt ? '<span class="badge b-alt">ALT</span>' : '<span class="badge b-std">STD</span>'}</td>
          <td>${r.machine}</td>
          <td>${inStr}</td>
          <td>${outStr}</td>
        </tr>
      `);
    });
  });

  document.getElementById('codex-tbody').innerHTML = rows.join('');
  document.getElementById('manual-tbody').innerHTML = MANUAL_ITEMS.map(m => `
    <tr>
      <td><b>${currentLang === 'en' ? m.en : (currentLang === 'both' ? `${m.tr} (${m.en})` : m.tr)}</b></td>
      <td><span class="badge b-man">${currentLang === 'en' ? 'Manual / Exploration' : 'Manuel / Keşif'}</span></td>
      <td>${currentLang === 'en' ? m.howEn : m.howTr}</td>
    </tr>
  `).join('');
}

function renderAll() {
  renderTargetGrid();
  renderCodex();
  recalculate();
}

