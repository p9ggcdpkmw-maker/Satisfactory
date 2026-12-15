// ============================================================================
// 3. %100 BİREBİR SATISFACTORY 1.1 TARİF VERİTABANI (GİRDİ/ÇIKTI/MAKİNE/GÜÇ)
// ============================================================================
const WORLD_MAX_CAPS = {
  "Iron Ore": { max: 92100, unit: "/dk", unitEn: "/min", color: "#fb923c" },
  "Copper Ore": { max: 36900, unit: "/dk", unitEn: "/min", color: "#f97316" },
  "Limestone": { max: 69900, unit: "/dk", unitEn: "/min", color: "#a8a29e" },
  "Coal": { max: 42300, unit: "/dk", unitEn: "/min", color: "#64748b" },
  "Caterium Ore": { max: 15000, unit: "/dk", unitEn: "/min", color: "#eab308" },
  "Raw Quartz": { max: 13500, unit: "/dk", unitEn: "/min", color: "#f472b6" },
  "Sulfur": { max: 10800, unit: "/dk", unitEn: "/min", color: "#facc15" },
  "Crude Oil": { max: 12600, unit: " m³/dk", unitEn: " m³/min", color: "#a855f7" },
  "Bauxite": { max: 12300, unit: "/dk", unitEn: "/min", color: "#ef4444" },
  "Nitrogen Gas": { max: 12000, unit: " m³/dk", unitEn: " m³/min", color: "#38bdf8" },
  "Uranium": { max: 2100, unit: "/dk", unitEn: "/min", color: "#10b981" },
  "SAM": { max: 10200, unit: "/dk", unitEn: "/min", color: "#d946ef" },
  "Water": { max: 500000, unit: " m³/dk", unitEn: " m³/min", color: "#0ea5e9" }
};

const RAW_EXTRACTORS = {
  "Iron Ore": { machine: "Miner Mk.3", rate: 480, biome: "Grass Fields" },
  "Copper Ore": { machine: "Miner Mk.3", rate: 480, biome: "Grass Fields" },
  "Limestone": { machine: "Miner Mk.3", rate: 480, biome: "Grass Fields" },
  "Coal": { machine: "Miner Mk.3", rate: 480, biome: "Rocky Desert" },
  "Caterium Ore": { machine: "Miner Mk.3", rate: 480, biome: "Northern Forest" },
  "Raw Quartz": { machine: "Miner Mk.3", rate: 480, biome: "Northern Forest" },
  "Sulfur": { machine: "Miner Mk.3", rate: 480, biome: "Gold Coast & Blue Crater" },
  "Crude Oil": { machine: "Oil Extractor", rate: 240, biome: "Gold Coast & Blue Crater" },
  "Bauxite": { machine: "Miner Mk.3", rate: 480, biome: "Red Jungle & Swamp" },
  "Nitrogen Gas": { machine: "Resource Well Pressurizer", rate: 600, biome: "Red Jungle & Swamp" },
  "Uranium": { machine: "Miner Mk.3", rate: 480, biome: "Red Jungle & Swamp" },
  "SAM": { machine: "Miner Mk.3", rate: 480, biome: "Dune Desert" },
  "Water": { machine: "Water Extractor", rate: 120, biome: "Gold Coast & Blue Crater" }
};

// Her ürün için %100 resmi Satisfactory 1.1 giriş/çıkış hızları (/dk)
const RECIPES_MULTI = {
  // Phase 5 & Phase 4 Space Elevator Final Items
  "Ballistic Warp Drive": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Balistik Büküm Sürücüsü", nameEn: "Standard Ballistic Warp Drive", machine: "Manufacturer", out: 1, inputs: { "Thermal Propulsion Rocket": 1, "Singularity Cell": 5, "Superposition Oscillator": 2, "Dark Matter Crystal": 40 } }
    ]
  },
  "AI Expansion Server": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart YZ Genişletme Sunucusu", nameEn: "Standard AI Expansion Server", machine: "Quantum Encoder", out: 4, inputs: { "Magnetic Field Generator": 4, "Neural-Quantum Processor": 4, "Superposition Oscillator": 4, "Excited Photonic Matter": 100 } }
    ]
  },
  "Biochemical Sculptor": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Biyokimyasal Heykeltraş", nameEn: "Standard Biochemical Sculptor", machine: "Blender", out: 2, inputs: { "Assembly Director System": 0.5, "Ficsite Trigon": 40, "Water": 10 } }
    ]
  },
  "Nuclear Pasta": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Nükleer Makarna", nameEn: "Standard Nuclear Pasta", machine: "Particle Accelerator", out: 0.5, inputs: { "Copper Powder": 100, "Pressure Conversion Cube": 0.5 } }
    ]
  },
  "Thermal Propulsion Rocket": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Termal İtki Roketi", nameEn: "Standard Thermal Propulsion Rocket", machine: "Manufacturer", out: 1, inputs: { "Modular Engine": 2.5, "Turbo Motor": 1, "Cooling System": 3, "Fused Modular Frame": 1 } }
    ]
  },
  "Assembly Director System": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Montaj Direktör Sistemi", nameEn: "Standard Assembly Director System", machine: "Assembler", out: 0.75, inputs: { "Adaptive Control Unit": 1.5, "Supercomputer": 0.75 } }
    ]
  },
  "Magnetic Field Generator": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Manyetik Alan Üreteci", nameEn: "Standard Magnetic Field Generator", machine: "Assembler", out: 1, inputs: { "Versatile Framework": 2.5, "Electromagnetic Control Rod": 1 } }
    ]
  },

  // Tier 9 Quantum & SAM
  "Singularity Cell": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Tekillik Hücresi", nameEn: "Standard Singularity Cell", machine: "Manufacturer", out: 10, inputs: { "Nuclear Pasta": 1, "Dark Matter Crystal": 20, "Iron Plate": 100, "Concrete": 200 } }
    ]
  },
  "Superposition Oscillator": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Süperpozisyon Osilatörü", nameEn: "Standard Superposition Oscillator", machine: "Quantum Encoder", out: 5, inputs: { "Dark Matter Crystal": 30, "Crystal Oscillator": 5, "Alclad Aluminum Sheet": 45, "Excited Photonic Matter": 125 } }
    ]
  },
  "Neural-Quantum Processor": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Nöral-Kuantum İşlemci", nameEn: "Standard Neural-Quantum Processor", machine: "Quantum Encoder", out: 3, inputs: { "Time Crystal": 15, "Supercomputer": 3, "Ficsite Trigon": 45, "Excited Photonic Matter": 75 } }
    ]
  },
  "Dark Matter Crystal": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Karanlık Madde Kristali", nameEn: "Standard Dark Matter Crystal", machine: "Particle Accelerator", out: 30, inputs: { "Diamonds": 30, "Dark Matter Residue": 150 } }
    ]
  },
  "Dark Matter Residue": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "SAM Dönüşüm Kalıntısı", nameEn: "Dark Matter Residue (SAM)", machine: "Converter", out: 100, inputs: { "Reanimated SAM": 50 } }
    ]
  },
  "Excited Photonic Matter": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Kuantum Fotonik Sentez (Girdisiz)", nameEn: "Excited Photonic Synthesis (No Input)", machine: "Converter", out: 200, inputs: {} }
    ]
  },
  "Time Crystal": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Zaman Kristali", nameEn: "Standard Time Crystal", machine: "Converter", out: 6, inputs: { "Diamonds": 12 } }
    ]
  },
  "Diamonds": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "turbo_dia", isMeta: true, isStd: false, nameTr: "Turbo Diamonds [Önerilen: 600 Kömür + 40 Paketli Turbo Yakıt → 60/dk]", nameEn: "Turbo Diamonds [Optimal: 600 Coal + 40 Packaged Turbofuel → 60/min]", machine: "Particle Accelerator", out: 60, inputs: { "Coal": 600, "Packaged Turbofuel": 40 } },
      { id: "oil_dia", isMeta: false, isStd: false, nameTr: "Oil-Based Diamonds (200 Ham Petrol → 40/dk)", nameEn: "Oil-Based Diamonds (200 Crude Oil → 40/min)", machine: "Particle Accelerator", out: 40, inputs: { "Crude Oil": 200 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Elmas (600 Kömür → 30/dk)", nameEn: "Standard Diamonds (600 Coal → 30/min)", machine: "Particle Accelerator", out: 30, inputs: { "Coal": 600 } }
    ]
  },
  "Turbofuel": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "turbo_blend", isMeta: true, isStd: false, nameTr: "Turbo Blend Fuel [Önerilen: Sıkıştırılmış Kömür Gerektirmez]", nameEn: "Turbo Blend Fuel [Optimal: No Compacted Coal]", machine: "Blender", out: 45, inputs: { "Fuel": 15, "Heavy Oil Residue": 30, "Sulfur": 22.5, "Petroleum Coke": 22.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Turbo Yakıt (Yakıt + Sıkıştırılmış Kömür)", nameEn: "Standard Turbofuel (Fuel + Compacted Coal)", machine: "Refinery", out: 18.75, inputs: { "Fuel": 22.5, "Compacted Coal": 15 } }
    ]
  },
  "Packaged Turbofuel": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Paketli Turbo Yakıt (20 Turbo Yakıt + 20 Boş Bidon → 20/dk)", nameEn: "Standard Packaged Turbofuel (20 Turbofuel + 20 Empty Canister → 20/min)", machine: "Packager", out: 20, inputs: { "Turbofuel": 20, "Empty Canister": 20 } }
    ]
  },
  "Empty Canister": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Boş Bidon (30 Plastik → 60/dk)", nameEn: "Standard Empty Canister (30 Plastic → 60/min)", machine: "Constructor", out: 60, inputs: { "Plastic": 30 } }
    ]
  },
  "Compacted Coal": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Sıkıştırılmış Kömür (25 Kömür + 25 Kükürt → 25/dk)", nameEn: "Standard Compacted Coal (25 Coal + 25 Sulfur → 25/min)", machine: "Assembler", out: 25, inputs: { "Coal": 25, "Sulfur": 25 } }
    ]
  },
  "Ficsite Trigon": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Ficsite Trigon (10 Ficsite Külçesi → 30/dk)", nameEn: "Standard Ficsite Trigon (10 Ficsite Ingot → 30/min)", machine: "Constructor", out: 30, inputs: { "Ficsite Ingot": 10 } }
    ]
  },
  "Ficsite Ingot": {
    biome: "Dune Desert",
    recipes: [
      { id: "ficsite_alu", isMeta: true, isStd: false, nameTr: "Ficsite Ingot (Alüminyum) [Önerilen: Nadir Caterium Korur]", nameEn: "Ficsite Ingot (Aluminum) [Optimal: Saves Rare Caterium]", machine: "Converter", out: 30, inputs: { "Reanimated SAM": 60, "Aluminum Ingot": 120 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Ficsite Ingot (Caterium)", nameEn: "Ficsite Ingot (Caterium)", machine: "Converter", out: 15, inputs: { "Reanimated SAM": 45, "Caterium Ingot": 60 } },
      { id: "ficsite_iron", isMeta: false, isStd: false, nameTr: "Ficsite Ingot (Demir)", nameEn: "Ficsite Ingot (Iron)", machine: "Converter", out: 10, inputs: { "Reanimated SAM": 40, "Iron Ingot": 240 } }
    ]
  },
  "Reanimated SAM": {
    biome: "Dune Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Canlandırılmış SAM (120 SAM → 30/dk)", nameEn: "Standard Reanimated SAM (120 SAM → 30/min)", machine: "Constructor", out: 30, inputs: { "SAM": 120 } }
    ]
  },

  // Tier 7-8 Aluminum & Advanced Mechanics
  "Pressure Conversion Cube": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Basınç Dönüşüm Küpü", nameEn: "Standard Pressure Conversion Cube", machine: "Assembler", out: 1, inputs: { "Fused Modular Frame": 1, "Radio Control Unit": 2 } }
    ]
  },
  "Fused Modular Frame": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "heat_fused", isMeta: true, isStd: false, nameTr: "Heat-Fused Frame [Önerilen: 2x Hız, Azot Tasarrufu]", nameEn: "Heat-Fused Frame [Optimal: 2x Speed, Saves Nitrogen]", machine: "Blender", out: 3, inputs: { "Heavy Modular Frame": 3, "Aluminum Ingot": 150, "Nitric Acid": 24, "Fuel": 30 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Kaynaşmış Çerçeve", nameEn: "Standard Fused Modular Frame", machine: "Blender", out: 1.5, inputs: { "Heavy Modular Frame": 1.5, "Aluminum Casing": 75, "Nitrogen Gas": 37.5 } }
    ]
  },
  "Nitric Acid": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Nitrik Asit (120 Azot + 30 Su + 10 Plaka → 30/dk)", nameEn: "Standard Nitric Acid (120 Nitrogen + 30 Water + 10 Plate → 30/min)", machine: "Blender", out: 30, inputs: { "Nitrogen Gas": 120, "Water": 30, "Iron Plate": 10 } }
    ]
  },
  "Turbo Motor": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "turbo_elec", isMeta: true, isStd: false, nameTr: "Turbo Electric Motor [Önerilen: Kauçuk & Soğutma Yok]", nameEn: "Turbo Electric Motor [Optimal: No Rubber or Cooling]", machine: "Manufacturer", out: 2.8125, inputs: { "Motor": 6.5625, "Radio Control Unit": 8.4375, "Electromagnetic Control Rod": 4.6875, "Rotor": 6.5625 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Turbo Motor", nameEn: "Standard Turbo Motor", machine: "Manufacturer", out: 1.875, inputs: { "Cooling System": 7.5, "Radio Control Unit": 3.75, "Motor": 7.5, "Rubber": 45 } }
    ]
  },
  "Cooling System": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "cool_dev", isMeta: true, isStd: false, nameTr: "Cooling Device [Önerilen: -60% Azot, Kauçuk Yok]", nameEn: "Cooling Device [Optimal: -60% Nitrogen, No Rubber]", machine: "Blender", out: 5, inputs: { "Heat Sink": 10, "Motor": 2.5, "Nitrogen Gas": 60 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Soğutma Sistemi", nameEn: "Standard Cooling System", machine: "Blender", out: 6, inputs: { "Heat Sink": 12, "Rubber": 12, "Water": 30, "Nitrogen Gas": 150 } }
    ]
  },
  "Radio Control Unit": {
    biome: "Northern Forest",
    recipes: [
      { id: "rcu_conn", isMeta: true, isStd: false, nameTr: "Radio Connection Unit [Önerilen: Bilgisayar Gerektirmez]", nameEn: "Radio Connection Unit [Optimal: No Computers Needed]", machine: "Manufacturer", out: 3.75, inputs: { "Heat Sink": 15, "High-Speed Connector": 7.5, "Quartz Crystal": 45 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Radyo Kontrol Ünitesi", nameEn: "Standard Radio Control Unit", machine: "Manufacturer", out: 2.5, inputs: { "Aluminum Casing": 40, "Crystal Oscillator": 1.25, "Computer": 2.5 } }
    ]
  },
  "Heat Sink": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "heat_exch", isMeta: true, isStd: false, nameTr: "Heat Exchanger [Önerilen: Alüminyum Tasarrufu]", nameEn: "Heat Exchanger [Optimal: Saves Aluminum]", machine: "Assembler", out: 10, inputs: { "Aluminum Casing": 30, "Rubber": 30 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Isı Emici", nameEn: "Standard Heat Sink", machine: "Assembler", out: 7.5, inputs: { "Alclad Aluminum Sheet": 37.5, "Copper Sheet": 22.5 } }
    ]
  },
  "Supercomputer": {
    biome: "Northern Forest",
    recipes: [
      { id: "oc_super", isMeta: true, isStd: false, nameTr: "OC Supercomputer [Önerilen: Bilgisayar/Plastik Yok]", nameEn: "OC Supercomputer [Optimal: No Computers/Plastic]", machine: "Assembler", out: 3, inputs: { "Radio Control Unit": 6, "Cooling System": 6 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Süper Bilgisayar", nameEn: "Standard Supercomputer", machine: "Manufacturer", out: 1.875, inputs: { "Computer": 7.5, "AI Limiter": 3.75, "High-Speed Connector": 5.625, "Plastic": 52.5 } }
    ]
  },
  "Alclad Aluminum Sheet": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Alclad Alüminyum Levha (30 Alüminyum + 10 Bakır → 30/dk)", nameEn: "Standard Alclad Aluminum Sheet (30 Aluminum + 10 Copper → 30/min)", machine: "Assembler", out: 30, inputs: { "Aluminum Ingot": 30, "Copper Ingot": 10 } }
    ]
  },
  "Aluminum Casing": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Alüminyum Kasa (90 Alüminyum → 60/dk)", nameEn: "Standard Aluminum Casing (90 Aluminum → 60/min)", machine: "Constructor", out: 60, inputs: { "Aluminum Ingot": 90 } }
    ]
  },
  "Aluminum Ingot": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "pure_alu", isMeta: true, isStd: false, nameTr: "Pure Aluminum Ingot [Önerilen: 60 Hurda → 30/dk, Silikasız]", nameEn: "Pure Aluminum Ingot [Optimal: 60 Scrap → 30/min, No Silica]", machine: "Smelter", out: 30, inputs: { "Aluminum Scrap": 60 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Alüminyum Külçesi (90 Hurda + 75 Silika → 60/dk)", nameEn: "Standard Aluminum Ingot (90 Scrap + 75 Silica → 60/min)", machine: "Foundry", out: 60, inputs: { "Aluminum Scrap": 90, "Silica": 75 } }
    ]
  },
  "Aluminum Scrap": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "elec_scrap", isMeta: true, isStd: false, nameTr: "Electrode Aluminum Scrap [Önerilen: 180 Alümina + 60 Petrol Koku → 300/dk]", nameEn: "Electrode Aluminum Scrap [Optimal: 180 Alumina + 60 Petroleum Coke → 300/min]", machine: "Refinery", out: 300, inputs: { "Alumina Solution": 180, "Petroleum Coke": 60 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Alüminyum Hurdası (240 Alümina + 120 Kömür → 360/dk)", nameEn: "Standard Aluminum Scrap (240 Alumina + 120 Coal → 360/min)", machine: "Refinery", out: 360, inputs: { "Alumina Solution": 240, "Coal": 120 } }
    ]
  },
  "Alumina Solution": {
    biome: "Red Jungle & Swamp",
    recipes: [
      { id: "sloppy_alu", isMeta: true, isStd: false, nameTr: "Sloppy Alumina [Önerilen: 200 Boksit + 200 Su → 240/dk, Silikasız]", nameEn: "Sloppy Alumina [Optimal: 200 Bauxite + 200 Water → 240/min, No Silica]", machine: "Refinery", out: 240, inputs: { "Bauxite": 200, "Water": 200 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Alümina Çözeltisi (120 Boksit + 180 Su → 120/dk)", nameEn: "Standard Alumina Solution (120 Bauxite + 180 Water → 120/min)", machine: "Refinery", out: 120, inputs: { "Bauxite": 120, "Water": 180 } }
    ]
  },
  "Electromagnetic Control Rod": {
    biome: "Northern Forest",
    recipes: [
      { id: "em_conn", isMeta: true, isStd: false, nameTr: "Electromagnetic Connection Rod [Önerilen: 2x Hız]", nameEn: "Electromagnetic Connection Rod [Optimal: 2x Speed]", machine: "Assembler", out: 8, inputs: { "Stator": 8, "High-Speed Connector": 4 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Elektromanyetik Çubuk", nameEn: "Standard Electromagnetic Control Rod", machine: "Assembler", out: 4, inputs: { "Stator": 6, "AI Limiter": 4 } }
    ]
  },
  "Copper Powder": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Bakır Tozu (300 Bakır Külçesi → 50/dk)", nameEn: "Standard Copper Powder (300 Copper Ingot → 50/min)", machine: "Constructor", out: 50, inputs: { "Copper Ingot": 300 } }
    ]
  },

  // Tier 5-6 Electronics & Petrochemicals
  "Adaptive Control Unit": {
    biome: "Northern Forest",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Uyarlanabilir Kontrol Ünitesi", nameEn: "Standard Adaptive Control Unit", machine: "Manufacturer", out: 1, inputs: { "Automated Wiring": 5, "Circuit Board": 5, "Heavy Modular Frame": 1, "Computer": 2 } }
    ]
  },
  "Modular Engine": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Modüler Motor", nameEn: "Standard Modular Engine", machine: "Manufacturer", out: 1, inputs: { "Motor": 2, "Rubber": 15, "Smart Plating": 2 } }
    ]
  },
  "Computer": {
    biome: "Northern Forest",
    recipes: [
      { id: "cat_comp", isMeta: true, isStd: false, nameTr: "Caterium Computer [Önerilen: Vida & Kablo Yok]", nameEn: "Caterium Computer [Optimal: No Screws/Cable]", machine: "Manufacturer", out: 3.75, inputs: { "Circuit Board": 15, "Quickwire": 52.5, "Rubber": 22.5 } },
      { id: "crys_comp", isMeta: false, isStd: false, nameTr: "Crystal Computer (Kristal Osilatör ile)", nameEn: "Crystal Computer (Uses Oscillator)", machine: "Assembler", out: 3.3333, inputs: { "Circuit Board": 5, "Crystal Oscillator": 1.6667 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Bilgisayar", nameEn: "Standard Computer", machine: "Manufacturer", out: 2.5, inputs: { "Circuit Board": 10, "Cable": 20, "Plastic": 40 } }
    ]
  },
  "High-Speed Connector": {
    biome: "Northern Forest",
    recipes: [
      { id: "sil_hsc", isMeta: true, isStd: false, nameTr: "Silicon High-Speed Connector [Önerilen: -50% Tel]", nameEn: "Silicon High-Speed Connector [Optimal: -50% Quickwire]", machine: "Manufacturer", out: 3, inputs: { "Quickwire": 90, "Silica": 37.5, "Circuit Board": 3 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Yüksek Hızlı Konnektör", nameEn: "Standard High-Speed Connector", machine: "Manufacturer", out: 3.75, inputs: { "Quickwire": 210, "Cable": 37.5, "Circuit Board": 3.75 } }
    ]
  },
  "Crystal Oscillator": {
    biome: "Northern Forest",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Kristal Osilatör", nameEn: "Standard Crystal Oscillator", machine: "Manufacturer", out: 1, inputs: { "Quartz Crystal": 18, "Cable": 14, "Reinforced Iron Plate": 2.5 } }
    ]
  },
  "Circuit Board": {
    biome: "Northern Forest",
    recipes: [
      { id: "sil_cb", isMeta: true, isStd: false, nameTr: "Silicon Circuit Board [Önerilen: Petrol Kullanmaz]", nameEn: "Silicon Circuit Board [Optimal: Zero Oil Used]", machine: "Assembler", out: 12.5, inputs: { "Copper Sheet": 27.5, "Silica": 27.5 } },
      { id: "cat_cb", isMeta: false, isStd: false, nameTr: "Caterium Circuit Board (Plastik + Quickwire)", nameEn: "Caterium Circuit Board (Plastic + Quickwire)", machine: "Assembler", out: 8.75, inputs: { "Plastic": 12.5, "Quickwire": 37.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Devre Kartı (15 Bakır Levha + 30 Plastik → 7.5/dk)", nameEn: "Standard Circuit Board (15 Copper Sheet + 30 Plastic → 7.5/min)", machine: "Assembler", out: 7.5, inputs: { "Copper Sheet": 15, "Plastic": 30 } }
    ]
  },
  "AI Limiter": {
    biome: "Northern Forest",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart YZ Sınırlayıcı (25 Bakır Levha + 100 Quickwire → 5/dk)", nameEn: "Standard AI Limiter (25 Copper Sheet + 100 Quickwire → 5/min)", machine: "Assembler", out: 5, inputs: { "Copper Sheet": 25, "Quickwire": 100 } }
    ]
  },
  "Heavy Modular Frame": {
    biome: "Rocky Desert",
    recipes: [
      { id: "heavy_enc", isMeta: true, isStd: false, nameTr: "Heavy Encased Frame [Önerilen: -45% Çelik, Vidasız]", nameEn: "Heavy Encased Frame [Optimal: -45% Steel, Screwless]", machine: "Manufacturer", out: 2.8125, inputs: { "Modular Frame": 7.5, "Encased Industrial Beam": 9.375, "Steel Pipe": 33.75, "Concrete": 20.625 } },
      { id: "heavy_flex", isMeta: false, isStd: false, nameTr: "Heavy Flexible Frame (Kauçuk + Vida)", nameEn: "Heavy Flexible Frame (Rubber + Screws)", machine: "Manufacturer", out: 3.75, inputs: { "Modular Frame": 18.75, "Encased Industrial Beam": 11.25, "Rubber": 75, "Screw": 390 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Ağır Modüler Çerçeve", nameEn: "Standard Heavy Modular Frame", machine: "Manufacturer", out: 2, inputs: { "Modular Frame": 10, "Steel Pipe": 40, "Encased Industrial Beam": 10, "Screw": 240 } }
    ]
  },
  "Fuel": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "diluted_fuel", isMeta: true, isStd: false, nameTr: "Diluted Fuel [Önerilen: 50 HOR + 100 Su → 100/dk]", nameEn: "Diluted Fuel [Optimal: 50 HOR + 100 Water → 100/min]", machine: "Blender", out: 100, inputs: { "Heavy Oil Residue": 50, "Water": 100 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Yakıt (60 Ham Petrol → 40/dk)", nameEn: "Standard Fuel (60 Crude Oil → 40/min)", machine: "Refinery", out: 40, inputs: { "Crude Oil": 60 } }
    ]
  },
  "Heavy Oil Residue": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "hor_alt", isMeta: true, isStd: true, nameTr: "Heavy Oil Residue (30 Ham Petrol → 40/dk HOR)", nameEn: "Heavy Oil Residue (30 Crude Oil → 40/min HOR)", machine: "Refinery", out: 40, inputs: { "Crude Oil": 30 } }
    ]
  },
  "Plastic": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "rec_plastic", isMeta: true, isStd: false, nameTr: "Recycled Plastic [Önerilen: 30 Kauçuk + 30 Yakıt → 60/dk]", nameEn: "Recycled Plastic [Optimal: 30 Rubber + 30 Fuel → 60/min]", machine: "Refinery", out: 60, inputs: { "Fuel": 30, "Rubber": 30 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Plastik (30 Ham Petrol → 20/dk)", nameEn: "Standard Plastic (30 Crude Oil → 20/min)", machine: "Refinery", out: 20, inputs: { "Crude Oil": 30 } }
    ]
  },
  "Rubber": {
    biome: "Gold Coast & Blue Crater",
    recipes: [
      { id: "res_rubber", isMeta: true, isStd: false, nameTr: "Geri Dönüşümlü Kauçuk [Önerilen: 30 Plastik + 30 Yakıt → 60/dk]", nameEn: "Recycled Rubber [Optimal: 30 Plastic + 30 Fuel → 60/min]", machine: "Refinery", out: 60, inputs: { "Plastic": 30, "Fuel": 30 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Kauçuk (30 Ham Petrol → 20/dk)", nameEn: "Standard Rubber (30 Crude Oil → 20/min)", machine: "Refinery", out: 20, inputs: { "Crude Oil": 30 } }
    ]
  },

  // Tier 1-4 Basic & Steel (100% Exact 1:1 Ratios)
  "Versatile Framework": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Çok Yönlü İskelet (2.5 Çerçeve + 30 Kiriş → 5/dk)", nameEn: "Standard Versatile Framework (2.5 Frame + 30 Beam → 5/min)", machine: "Assembler", out: 5, inputs: { "Modular Frame": 2.5, "Steel Beam": 30 } }
    ]
  },
  "Automated Wiring": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Otomatik Kablolama (2.5 Stator + 50 Kablo → 2.5/dk)", nameEn: "Standard Automated Wiring (2.5 Stator + 50 Cable → 2.5/min)", machine: "Assembler", out: 2.5, inputs: { "Stator": 2.5, "Cable": 50 } }
    ]
  },
  "Smart Plating": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Akıllı Kaplama (2 Güçl. Plaka + 2 Rotor → 2/dk)", nameEn: "Standard Smart Plating (2 Reinf. Plate + 2 Rotor → 2/min)", machine: "Assembler", out: 2, inputs: { "Reinforced Iron Plate": 2, "Rotor": 2 } }
    ]
  },
  "Motor": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Motor (10 Rotor + 10 Stator → 5/dk)", nameEn: "Standard Motor (10 Rotor + 10 Stator → 5/min)", machine: "Assembler", out: 5, inputs: { "Rotor": 10, "Stator": 10 } }
    ]
  },
  "Stator": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Stator (15 Çelik Boru + 40 Bakır Tel → 5/dk)", nameEn: "Standard Stator (15 Steel Pipe + 40 Wire → 5/min)", machine: "Assembler", out: 5, inputs: { "Steel Pipe": 15, "Wire": 40 } }
    ]
  },
  "Rotor": {
    biome: "Rocky Desert",
    recipes: [
      { id: "steel_rotor", isMeta: true, isStd: false, nameTr: "Steel Rotor [Önerilen: 10 Çelik Boru + 30 Tel → 5/dk, Vidasız]", nameEn: "Steel Rotor [Optimal: 10 Steel Pipe + 30 Wire → 5/min, Screwless]", machine: "Assembler", out: 5, inputs: { "Steel Pipe": 10, "Wire": 30 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Rotor (20 Demir Çubuk + 100 Vida → 4/dk)", nameEn: "Standard Rotor (20 Iron Rod + 100 Screw → 4/min)", machine: "Assembler", out: 4, inputs: { "Iron Rod": 20, "Screw": 100 } }
    ]
  },
  "Modular Frame": {
    biome: "Rocky Desert",
    recipes: [
      { id: "steeled_frame", isMeta: true, isStd: false, nameTr: "Steeled Frame [Önerilen: 2 Güçl. Plaka + 10 Boru → 3/dk]", nameEn: "Steeled Frame [Optimal: 2 Reinf. Plate + 10 Pipe → 3/min]", machine: "Assembler", out: 3, inputs: { "Reinforced Iron Plate": 2, "Steel Pipe": 10 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Modüler Çerçeve (3 Güçl. Plaka + 12 Çubuk → 2/dk)", nameEn: "Standard Modular Frame (3 Reinf. Plate + 12 Rod → 2/min)", machine: "Assembler", out: 2, inputs: { "Reinforced Iron Plate": 3, "Iron Rod": 12 } }
    ]
  },
  "Encased Industrial Beam": {
    biome: "Rocky Desert",
    recipes: [
      { id: "enc_pipe", isMeta: true, isStd: false, nameTr: "Encased Industrial Pipe [Önerilen: 24 Boru + 20 Beton → 4/dk]", nameEn: "Encased Industrial Pipe [Optimal: 24 Pipe + 20 Concrete → 4/min]", machine: "Assembler", out: 4, inputs: { "Steel Pipe": 24, "Concrete": 20 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Kaplamalı Kiriş (18 Kiriş + 36 Beton → 6/dk)", nameEn: "Standard Encased Beam (18 Beam + 36 Concrete → 6/min)", machine: "Assembler", out: 6, inputs: { "Steel Beam": 18, "Concrete": 36 } }
    ]
  },
  "Reinforced Iron Plate": {
    biome: "Grass Fields",
    recipes: [
      { id: "stitched_rip", isMeta: true, isStd: false, nameTr: "Stitched Iron Plate [Önerilen: 18.75 Plaka + 37.5 Tel → 5.625/dk]", nameEn: "Stitched Iron Plate [Optimal: 18.75 Plate + 37.5 Wire → 5.625/min]", machine: "Assembler", out: 5.625, inputs: { "Iron Plate": 18.75, "Wire": 37.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Güçlendirilmiş Plaka (30 Plaka + 60 Vida → 5/dk)", nameEn: "Standard Reinforced Plate (30 Plate + 60 Screw → 5/min)", machine: "Assembler", out: 5, inputs: { "Iron Plate": 30, "Screw": 60 } }
    ]
  },
  "Steel Beam": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Çelik Kiriş (60 Çelik Külçesi → 15/dk)", nameEn: "Standard Steel Beam (60 Steel Ingot → 15/min)", machine: "Constructor", out: 15, inputs: { "Steel Ingot": 60 } }
    ]
  },
  "Steel Pipe": {
    biome: "Rocky Desert",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Çelik Boru (30 Çelik Külçesi → 20/dk)", nameEn: "Standard Steel Pipe (30 Steel Ingot → 20/min)", machine: "Constructor", out: 20, inputs: { "Steel Ingot": 30 } }
    ]
  },
  "Steel Ingot": {
    biome: "Rocky Desert",
    recipes: [
      { id: "solid_steel", isMeta: true, isStd: false, nameTr: "Solid Steel Ingot [Önerilen: 40 Demir Külçesi + 40 Kömür → 60/dk]", nameEn: "Solid Steel Ingot [Optimal: 40 Iron Ingot + 40 Coal → 60/min]", machine: "Foundry", out: 60, inputs: { "Iron Ingot": 40, "Coal": 40 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Çelik Külçesi (45 Demir Cevheri + 45 Kömür → 45/dk)", nameEn: "Standard Steel Ingot (45 Iron Ore + 45 Coal → 45/min)", machine: "Foundry", out: 45, inputs: { "Iron Ore": 45, "Coal": 45 } }
    ]
  },
  "Quickwire": {
    biome: "Northern Forest",
    recipes: [
      { id: "fused_qw", isMeta: true, isStd: false, nameTr: "Fused Quickwire [Önerilen: 7.5 Caterium + 37.5 Bakır → 90/dk]", nameEn: "Fused Quickwire [Optimal: 7.5 Caterium + 37.5 Copper → 90/min]", machine: "Assembler", out: 90, inputs: { "Caterium Ingot": 7.5, "Copper Ingot": 37.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Hızlı Tel (12 Caterium Külçesi → 60/dk)", nameEn: "Standard Quickwire (12 Caterium Ingot → 60/min)", machine: "Constructor", out: 60, inputs: { "Caterium Ingot": 12 } }
    ]
  },
  "Copper Sheet": {
    biome: "Grass Fields",
    recipes: [
      { id: "steamed_cs", isMeta: true, isStd: false, nameTr: "Steamed Copper Sheet [Önerilen: 22.5 Bakır + 22.5 Su → 22.5/dk]", nameEn: "Steamed Copper Sheet [Optimal: 22.5 Copper + 22.5 Water → 22.5/min]", machine: "Refinery", out: 22.5, inputs: { "Copper Ingot": 22.5, "Water": 22.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Bakır Levha (20 Bakır Külçesi → 10/dk)", nameEn: "Standard Copper Sheet (20 Copper Ingot → 10/min)", machine: "Constructor", out: 10, inputs: { "Copper Ingot": 20 } }
    ]
  },
  "Cable": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Kablo (60 Bakır Tel → 30/dk)", nameEn: "Standard Cable (60 Wire → 30/min)", machine: "Constructor", out: 30, inputs: { "Wire": 60 } }
    ]
  },
  "Wire": {
    biome: "Grass Fields",
    recipes: [
      { id: "fused_wire", isMeta: true, isStd: false, nameTr: "Fused Wire [Önerilen: 12 Bakır + 3 Caterium → 90/dk]", nameEn: "Fused Wire [Optimal: 12 Copper + 3 Caterium → 90/min]", machine: "Assembler", out: 90, inputs: { "Copper Ingot": 12, "Caterium Ingot": 3 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Bakır Tel (15 Bakır Külçesi → 30/dk)", nameEn: "Standard Wire (15 Copper Ingot → 30/min)", machine: "Constructor", out: 30, inputs: { "Copper Ingot": 15 } }
    ]
  },
  "Screw": {
    biome: "Grass Fields",
    recipes: [
      { id: "cast_screw", isMeta: true, isStd: false, nameTr: "Cast Screw [Önerilen: 12.5 Demir Külçesi → 50/dk]", nameEn: "Cast Screw [Optimal: 12.5 Iron Ingot → 50/min]", machine: "Constructor", out: 50, inputs: { "Iron Ingot": 12.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Vida (10 Demir Çubuk → 40/dk)", nameEn: "Standard Screw (10 Iron Rod → 40/min)", machine: "Constructor", out: 40, inputs: { "Iron Rod": 10 } }
    ]
  },
  "Iron Rod": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Demir Çubuk (15 Demir Külçesi → 15/dk | 1:1 Oran)", nameEn: "Standard Iron Rod (15 Iron Ingot → 15/min | 1:1 Ratio)", machine: "Constructor", out: 15, inputs: { "Iron Ingot": 15 } }
    ]
  },
  "Iron Plate": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Demir Plaka (30 Demir Külçesi → 20/dk)", nameEn: "Standard Iron Plate (30 Iron Ingot → 20/min)", machine: "Constructor", out: 20, inputs: { "Iron Ingot": 30 } }
    ]
  },
  "Concrete": {
    biome: "Grass Fields",
    recipes: [
      { id: "wet_conc", isMeta: true, isStd: false, nameTr: "Wet Concrete [Önerilen: 120 Kireçtaşı + 100 Su → 80/dk]", nameEn: "Wet Concrete [Optimal: 120 Limestone + 100 Water → 80/min]", machine: "Refinery", out: 80, inputs: { "Limestone": 120, "Water": 100 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Beton (45 Kireçtaşı → 15/dk)", nameEn: "Standard Concrete (45 Limestone → 15/min)", machine: "Constructor", out: 15, inputs: { "Limestone": 45 } }
    ]
  },
  "Quartz Crystal": {
    biome: "Northern Forest",
    recipes: [
      { id: "pure_quartz", isMeta: true, isStd: false, nameTr: "Pure Quartz Crystal [Önerilen: 67.5 Kuvars + 37.5 Su → 52.5/dk]", nameEn: "Pure Quartz Crystal [Optimal: 67.5 Quartz + 37.5 Water → 52.5/min]", machine: "Refinery", out: 52.5, inputs: { "Raw Quartz": 67.5, "Water": 37.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Kuvars Kristali (37.5 Ham Kuvars → 22.5/dk)", nameEn: "Standard Quartz Crystal (37.5 Raw Quartz → 22.5/min)", machine: "Constructor", out: 22.5, inputs: { "Raw Quartz": 37.5 } }
    ]
  },
  "Silica": {
    biome: "Northern Forest",
    recipes: [
      { id: "cheap_sil", isMeta: true, isStd: false, nameTr: "Cheap Silica [Önerilen: 22.5 Kuvars + 37.5 Kireçtaşı → 52.5/dk]", nameEn: "Cheap Silica [Optimal: 22.5 Quartz + 37.5 Limestone → 52.5/min]", machine: "Assembler", out: 52.5, inputs: { "Raw Quartz": 22.5, "Limestone": 37.5 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Silika (22.5 Ham Kuvars → 37.5/dk)", nameEn: "Standard Silica (22.5 Raw Quartz → 37.5/min)", machine: "Constructor", out: 37.5, inputs: { "Raw Quartz": 22.5 } }
    ]
  },
  "Iron Ingot": {
    biome: "Grass Fields",
    recipes: [
      { id: "std", isMeta: true, isStd: true, nameTr: "Standart Demir Külçesi (30 Demir Cevheri → 30/dk | 1:1 Oran)", nameEn: "Standard Iron Ingot (30 Iron Ore → 30/min | 1:1 Ratio)", machine: "Smelter", out: 30, inputs: { "Iron Ore": 30 } }
    ]
  },
  "Copper Ingot": {
    biome: "Grass Fields",
    recipes: [
      { id: "pure_cop", isMeta: true, isStd: false, nameTr: "Pure Copper Ingot [Önerilen: 15 Bakır Cevheri + 10 Su → 37.5/dk]", nameEn: "Pure Copper Ingot [Optimal: 15 Copper Ore + 10 Water → 37.5/min]", machine: "Refinery", out: 37.5, inputs: { "Copper Ore": 15, "Water": 10 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Bakır Külçesi (30 Bakır Cevheri → 30/dk)", nameEn: "Standard Copper Ingot (30 Copper Ore → 30/min)", machine: "Smelter", out: 30, inputs: { "Copper Ore": 30 } }
    ]
  },
  "Caterium Ingot": {
    biome: "Northern Forest",
    recipes: [
      { id: "pure_cat", isMeta: true, isStd: false, nameTr: "Pure Caterium Ingot [Önerilen: 24 Caterium + 24 Su → 12/dk]", nameEn: "Pure Caterium Ingot [Optimal: 24 Caterium + 24 Water → 12/min]", machine: "Refinery", out: 12, inputs: { "Caterium Ore": 24, "Water": 24 } },
      { id: "std", isMeta: false, isStd: true, nameTr: "Standart Caterium Külçesi (45 Caterium Cevheri → 15/dk)", nameEn: "Standard Caterium Ingot (45 Caterium Ore → 15/min)", machine: "Smelter", out: 15, inputs: { "Caterium Ore": 45 } }
    ]
  }
};

