// ============================================================================
// 3. ÇAPRAZ DENETİMLİ SATISFACTORY 1.2.5.3 TARİF VERİTABANI (GİRDİ/ÇIKTI/MAKİNE/GÜÇ)
// ============================================================================
const WORLD_MAX_CAPS = {
  "Iron Ore": { max: 92100, unit: "/dk", unitEn: "/min", color: "#fb923c" },
  "Copper Ore": { max: 36900, unit: "/dk", unitEn: "/min", color: "#f97316" },
  "Limestone": { max: 69300, unit: "/dk", unitEn: "/min", color: "#a8a29e" },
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

// Her ürün için %100 resmi Satisfactory 1.2.5.3 giriş/çıkış hızları (/dk)
const RECIPES_MULTI = buildAutopilotRecipes(SHARED_RECIPES, SHARED_AP_BIOMES); // veri: shared/recipes.js

