// ============================================================================
// 12. ANA RENDER & JSON DIŞA / İÇE AKTARMA
// ============================================================================
function renderAll() {
  updateStaticLanguageTexts();
  const plan = computeFullPlan();
  renderAutoPilotTab(plan);
  renderTemplatesTab();
  renderRegionalTab(plan);
  const stats = renderAnalyticsTab(plan);

  let totalActiveFactories = 0;
  BIOMES_DB.forEach(b => totalActiveFactories += (plan.mergedBiomeFactories[b.id] || []).length);

  const pVal = document.getElementById("hud-val-power");
  const pBox = document.getElementById("hud-power-box");
  pVal.textContent = `+${Math.round(plan.totalProducedMW).toLocaleString()} / -${Math.round(plan.totalConsumedMW).toLocaleString()} MW`;
  if (plan.totalConsumedMW > plan.totalProducedMW) {
    pVal.className = "font-mono text-ficsit-amber";
    pBox.className = "bg-ficsit-bg border border-ficsit-amber/60 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5";
  } else {
    pVal.className = "font-mono text-ficsit-emerald";
    pBox.className = "bg-ficsit-bg border border-ficsit-emerald/60 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5";
  }

  document.getElementById("hud-val-machines").textContent = stats.totalMachines.toLocaleString();
  document.getElementById("hud-val-factories").textContent = totalActiveFactories;
  document.getElementById("hud-val-world").textContent = `%${stats.maxWorldPct.toFixed(1)}`;
}

function exportPlanJSON() {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
  const a = document.createElement("a");
  a.setAttribute("href", dataStr);
  a.setAttribute("download", "Satisfactory_1_1_Akilli_OtoPilot_Plani.json");
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast(state.lang === "tr" ? "💾 Plan JSON olarak dışa aktarıldı!" : "💾 Plan exported as JSON!");
}

function importPlanJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const imported = JSON.parse(e.target.result);
      state = { ...state, ...imported };
      saveState();
      renderAll();
      showToast(state.lang === "tr" ? "📂 Plan başarıyla yüklendi!" : "📂 Plan imported successfully!");
    } catch (err) {
      showToast(state.lang === "tr" ? "❌ Geçersiz JSON dosyası." : "❌ Invalid JSON file.");
    }
  };
  reader.readAsText(file);
}

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  switchTab(state.activeTab || "autopilot");
  renderAll();
});
