// ============================================================================
// 7. DİL ANAHTARI VE STATİK ETİKET GÜNCELLEMELERİ
// ============================================================================
function setLanguage(lang) {
  state.lang = lang;
  saveState();
  renderAll();
}

function toggleBilingualLabels() {
  state.bilingualLabels = !state.bilingualLabels;
  saveState();
  renderAll();
  showToast(state.bilingualLabels
    ? (state.lang === "tr" ? "İki dilli eşya etiketleri (TR + EN) açıldı." : "Bilingual item labels (EN + TR) enabled.")
    : (state.lang === "tr" ? "Tek dil etiket moduna geçildi." : "Single-language item labels enabled.")
  );
}

function updateStaticLanguageTexts() {
  const t = UI_TEXT[state.lang];
  const tplCount = Object.values(state.selectedTemplates).reduce((a, b) => a + b, 0);

  const btnTr = document.getElementById("lang-btn-tr");
  const btnEn = document.getElementById("lang-btn-en");
  const btnBi = document.getElementById("lang-btn-bi");

  if (state.lang === "tr") {
    btnTr.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 bg-ficsit-orange text-ficsit-bg shadow";
    btnEn.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 text-slate-400 hover:text-white";
  } else {
    btnEn.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 bg-ficsit-cyan text-ficsit-bg shadow";
    btnTr.className = "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 text-slate-400 hover:text-white";
  }

  btnBi.className = state.bilingualLabels
    ? "px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer border border-ficsit-emerald bg-ficsit-emerald/20 text-ficsit-emerald"
    : "px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer border border-ficsit-border text-slate-400 hover:text-ficsit-cyan";

  document.getElementById("ui-app-title").textContent = t.appTitle;
  document.getElementById("ui-app-subtitle").textContent = t.appSubtitle;
  document.getElementById("hud-lbl-power").textContent = t.hudPower;
  document.getElementById("hud-lbl-machines").textContent = t.hudMachines;
  document.getElementById("hud-lbl-factories").textContent = t.hudFactories;
  document.getElementById("hud-lbl-world").textContent = t.hudWorld;
  document.getElementById("btn-export-json").textContent = t.btnExport;
  document.getElementById("btn-import-json").childNodes[0].textContent = t.btnImport + " ";

  document.getElementById("tab-btn-autopilot").textContent = t.tabAutopilot;
  document.getElementById("tab-btn-templates").innerHTML = t.tabTemplates(`<span id="badge-tpl-count">${tplCount}</span>`);
  document.getElementById("tab-btn-regional").textContent = t.tabRegional;
  document.getElementById("tab-btn-analytics").textContent = t.tabAnalytics;

  document.getElementById("ui-auto-badge").textContent = t.autoBadge;
  document.getElementById("ui-auto-heading").textContent = t.autoHeading;
  document.getElementById("ui-auto-desc").textContent = t.autoDesc;
  document.getElementById("ui-lbl-recipe-strategy").textContent = t.lblRecipeStrategy;
  document.getElementById("btn-strat-meta").textContent = t.btnStratMeta;
  document.getElementById("btn-strat-std").textContent = t.btnStratStd;
  document.getElementById("ui-lbl-synergy-title").textContent = t.lblSynergyTitle;
  document.getElementById("ui-lbl-synergy-sub").textContent = t.lblSynergySub;
  document.getElementById("ui-lbl-presets").textContent = t.lblPresets;
  document.getElementById("btn-scen-p5-2").textContent = t.btnScenP5_2;
  document.getElementById("btn-scen-p5-1").textContent = t.btnScenP5_1;
  document.getElementById("btn-scen-p5-5").textContent = t.btnScenP5_5;
  document.getElementById("btn-scen-rod2").textContent = t.btnScenRod2;
  document.getElementById("btn-scen-reset").textContent = t.btnScenReset;
  document.getElementById("btn-goto-regional").textContent = t.btnGotoRegional;
  document.getElementById("ui-targets-title").textContent = t.targetsTitle;
  document.getElementById("ui-targets-hint").textContent = t.targetsHint;
  document.getElementById("ui-chain-title").textContent = t.chainTitle;
  document.getElementById("ui-chain-sub").textContent = t.chainSub;
  document.getElementById("btn-clear-overrides").textContent = t.btnClearOverrides;
  document.getElementById("th-item").textContent = t.thItem;
  document.getElementById("th-netrate").textContent = t.thNetRate;
  document.getElementById("th-recipe").textContent = t.thRecipe;
  document.getElementById("th-machines").textContent = t.thMachines;
  document.getElementById("th-biome").textContent = t.thBiome;
  document.getElementById("th-power").textContent = t.thPower;

  const bMeta = document.getElementById("btn-strat-meta");
  const bStd = document.getElementById("btn-strat-std");
  if (state.recipeStrategy === "META") {
    bMeta.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-ficsit-emerald text-ficsit-bg transition cursor-pointer";
    bStd.className = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition cursor-pointer";
  } else {
    bStd.className = "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-ficsit-cyan text-ficsit-bg transition cursor-pointer";
    bMeta.className = "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white transition cursor-pointer";
  }

  document.getElementById("chk-smart-synergy").checked = state.smartSynergy;

  document.getElementById("ui-tpl-heading").textContent = t.tplHeading;
  document.getElementById("ui-tpl-desc").textContent = t.tplDesc;
  document.getElementById("btn-tpl-core8").textContent = t.btnTplCore8;
  document.getElementById("btn-tpl-all28").textContent = t.btnTplAll28;
  document.getElementById("btn-tpl-clear").textContent = t.btnTplClear;
  document.getElementById("tpl-search-input").placeholder = t.tplSearchPlaceholder;

  document.getElementById("ui-reg-heading").textContent = t.regHeading;
  document.getElementById("ui-reg-desc").textContent = t.regDesc;
  document.getElementById("reg-src-both").textContent = t.regSrcBoth;
  document.getElementById("reg-src-auto").textContent = t.regSrcAuto;
  document.getElementById("reg-src-tpl").textContent = t.regSrcTpl;
  document.getElementById("ui-reg-progress-lbl").textContent = t.regProgressLbl;

  ["BOTH", "AUTO", "TPL"].forEach(s => {
    const el = document.getElementById(`reg-src-${s.toLowerCase()}`);
    el.className = state.regionalSource === s
      ? "px-3 py-1.5 rounded-lg text-xs font-extrabold bg-ficsit-orange text-ficsit-bg cursor-pointer"
      : "px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white cursor-pointer";
  });

  document.getElementById("ui-ana-machines-title").textContent = t.anaMachinesTitle;
  document.getElementById("th-ana-mtype").textContent = t.thAnaMType;
  document.getElementById("th-ana-mexact").textContent = t.thAnaMExact;
  document.getElementById("th-ana-mcount").textContent = t.thAnaMCount;
  document.getElementById("th-ana-mtotal").textContent = t.thAnaMTotal;
  document.getElementById("ui-ana-res-title").textContent = t.anaResTitle;
  document.getElementById("ui-audit-title").textContent = t.auditTitle;
  document.getElementById("ui-audit-sub").textContent = t.auditSub;
  document.getElementById("audit-filter-all").textContent = t.auditAll;
  document.getElementById("audit-filter-auto").textContent = t.auditAuto;
  document.getElementById("audit-filter-manual").textContent = t.auditManual;
  document.getElementById("audit-search-input").placeholder = t.auditSearchPh;
  document.getElementById("ui-footer").textContent = t.footerText;
}

