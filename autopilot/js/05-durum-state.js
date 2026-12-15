// ============================================================================
// 5. UYGULAMA DURUMU (STATE) & KALICI HAFIZA
// ============================================================================
let state = {
  lang: "tr",
  bilingualLabels: false,
  activeTab: "autopilot",
  recipeStrategy: "META",
  smartSynergy: true,
  regionalSource: "BOTH",
  targets: {
    "Ballistic Warp Drive": 2,
    "AI Expansion Server": 2,
    "Biochemical Sculptor": 2,
    "Nuclear Pasta": 2,
    "Thermal Propulsion Rocket": 0,
    "Assembly Director System": 0,
    "Magnetic Field Generator": 0,
    "Supercomputer": 0,
    "Turbo Motor": 0,
    "Fused Modular Frame": 0,
    "Radio Control Unit": 0,
    "Heavy Modular Frame": 0,
    "Computer": 0,
    "Modular Frame": 0,
    "Motor": 0,
    "Iron Rod": 0
  },
  recipeOverrides: {},
  selectedTemplates: {},
  templateBiomeOverrides: {},
  completedSteps: {}
};

let currentTplCategory = "ALL";
let currentAuditFilter = "ALL";

function loadState() {
  try {
    const raw = localStorage.getItem("ficsit_1_1_exact_bilingual_v3");
    if (raw) {
      const saved = JSON.parse(raw);
      state = { ...state, ...saved };
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem("ficsit_1_1_exact_bilingual_v3", JSON.stringify(state));
  } catch (e) {}
}

function showToast(msg) {
  const box = document.getElementById("toast-box");
  box.textContent = msg;
  box.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => box.classList.add("hidden"), 3600);
}

