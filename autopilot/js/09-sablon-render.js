// ============================================================================
// 9. HAZIR FABRİKALAR (28 ŞABLON) RENDER & ETKİLEŞİM
// ============================================================================
function setTemplateCategory(cat) {
  currentTplCategory = cat;
  renderTemplatesTab();
}

function updateTemplateQty(tplId, delta) {
  const cur = state.selectedTemplates[tplId] || 0;
  const next = Math.max(0, cur + delta);
  if (next === 0) delete state.selectedTemplates[tplId];
  else state.selectedTemplates[tplId] = next;
  saveState();
  renderAll();
}

function setTemplateBiomeOverride(tplId, biomeId) {
  state.templateBiomeOverrides[tplId] = biomeId;
  saveState();
  renderAll();
}

function addRecommendedCore8() {
  FACTORY_TEMPLATES_28.forEach(tpl => {
    if (tpl.isCore) state.selectedTemplates[tpl.id] = 1;
  });
  saveState();
  renderAll();
  showToast(state.lang === "tr" ? "✨ Önerilen 8 temel fabrika plana eklendi!" : "✨ Added 8 recommended core factories!");
}

function addAll28Once() {
  FACTORY_TEMPLATES_28.forEach(tpl => {
    state.selectedTemplates[tpl.id] = 1;
  });
  saveState();
  renderAll();
  showToast(state.lang === "tr" ? "🏭 Tüm 28 hazır fabrika 1'er adet plana eklendi!" : "🏭 Added all 28 ready-made factories (1x each)!");
}

function clearAllTemplates() {
  state.selectedTemplates = {};
  saveState();
  renderAll();
  showToast(state.lang === "tr" ? "Hazır fabrika seçimleri temizlendi." : "Ready-made factory selection cleared.");
}

function renderTemplatesTab() {
  const t = UI_TEXT[state.lang];
  const categories = ["ALL", ...new Set(FACTORY_TEMPLATES_28.map(x => x.catEn))];

  document.getElementById("tpl-category-bar").innerHTML = categories.map(catEn => {
    const sample = FACTORY_TEMPLATES_28.find(x => x.catEn === catEn);
    const label = catEn === "ALL"
      ? (state.lang === "tr" ? "Tümü (28)" : "All (28)")
      : (state.lang === "tr" ? sample.catTr : sample.catEn);
    const active = currentTplCategory === catEn;
    return `
      <button onclick="setTemplateCategory('${catEn}')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${active ? 'bg-ficsit-orange text-ficsit-bg' : 'bg-ficsit-bg text-slate-400 hover:text-white border border-ficsit-border'}">
        ${label}
      </button>
    `;
  }).join("");

  const q = (document.getElementById("tpl-search-input").value || "").toLowerCase().trim();
  const filtered = FACTORY_TEMPLATES_28.filter(tpl => {
    if (currentTplCategory !== "ALL" && tpl.catEn !== currentTplCategory) return false;
    if (q) {
      const hay = `${tpl.titleTr} ${tpl.titleEn} ${tpl.biome} ${Object.keys(tpl.outputs).join(" ")} ${Object.keys(tpl.inputs).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const grid = document.getElementById("templates-cards-grid");
  grid.innerHTML = filtered.map(tpl => {
    const qty = state.selectedTemplates[tpl.id] || 0;
    const activeBiome = state.templateBiomeOverrides[tpl.id] || tpl.biome;
    const isMoved = activeBiome !== tpl.biome;
    const title = state.lang === "tr" ? tpl.titleTr : tpl.titleEn;
    const cat = state.lang === "tr" ? tpl.catTr : tpl.catEn;
    const why = state.lang === "tr" ? tpl.whyTr : tpl.whyEn;

    const outStr = Object.entries(tpl.outputs).map(([k, v]) => `${v}${t.unitPerMin} ${fmtItem(k)}`).join(", ");
    const inStr = Object.entries(tpl.inputs).map(([k, v]) => `${v}${t.unitPerMin} ${fmtItem(k)}`).join(", ");
    const machStr = Object.entries(tpl.machines).map(([m, c]) => `${c}x ${fmtMachine(m)}`).join(", ");

    const biomeOptions = BIOMES_DB.map(b =>
      `<option value="${b.id}" ${b.id === activeBiome ? 'selected' : ''}>${fmtBiome(b.id)}${b.id === tpl.biome ? (state.lang === 'tr' ? ' ★ (En Mantıklı)' : ' ★ (Optimal)') : ''}</option>`
    ).join("");

    return `
      <div class="bg-ficsit-card border ${qty > 0 ? 'border-ficsit-emerald shadow-lg shadow-ficsit-emerald/10' : 'border-ficsit-border'} rounded-2xl p-4 flex flex-col justify-between gap-3 transition">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-ficsit-elevated text-ficsit-cyan border border-ficsit-border">${cat}</span>
            <span class="font-mono text-xs font-extrabold ${tpl.powerGenMW > 0 ? 'text-ficsit-emerald' : 'text-ficsit-amber'}">
              ${tpl.powerGenMW > 0 ? `+${tpl.powerGenMW.toLocaleString()} MW` : `${tpl.powerMW} MW`}
            </span>
          </div>

          <h3 class="text-sm font-extrabold text-white leading-snug">${title}</h3>

          <div class="space-y-1.5 text-xs">
            <div class="bg-ficsit-bg border border-ficsit-border/80 rounded-xl p-2.5">
              <span class="text-[10px] font-extrabold text-ficsit-emerald uppercase block">${t.tplOutputLbl}</span>
              <span class="text-slate-100 font-semibold">${outStr}</span>
            </div>
            <div class="bg-ficsit-bg border border-ficsit-border/80 rounded-xl p-2.5">
              <span class="text-[10px] font-extrabold text-ficsit-amber uppercase block">${t.tplInputLbl}</span>
              <span class="text-slate-300">${inStr}</span>
            </div>
          </div>

          <div class="text-[11px] text-slate-400">
            ⚙️ <span class="text-slate-200 font-medium">${machStr}</span>
          </div>

          <div class="bg-ficsit-emerald/10 border border-ficsit-emerald/30 rounded-xl p-2 text-[11px] text-slate-300">
            <strong class="text-ficsit-emerald">${t.tplWhyBiome}</strong> ${why}
          </div>
        </div>

        <div class="pt-2.5 border-t border-ficsit-border space-y-2.5">
          <div>
            <label class="text-[10px] font-bold text-slate-400 block mb-1">${t.tplMoveBiome}</label>
            <select onchange="setTemplateBiomeOverride(${tpl.id}, this.value)" class="w-full bg-ficsit-bg border ${isMoved ? 'border-ficsit-amber text-ficsit-amber' : 'border-ficsit-border text-slate-200'} rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer">
              ${biomeOptions}
            </select>
          </div>

          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold ${qty > 0 ? 'text-ficsit-emerald' : 'text-slate-400'}">
              ${qty > 0 ? t.tplAddedCount(qty) : t.tplAddLbl}
            </span>
            <div class="flex items-center gap-1.5">
              <button onclick="updateTemplateQty(${tpl.id}, -1)" class="w-8 h-8 rounded-lg bg-ficsit-bg hover:bg-ficsit-elevated border border-ficsit-border text-white font-bold cursor-pointer">-</button>
              <span class="w-8 text-center font-mono text-sm font-black text-white">${qty}</span>
              <button onclick="updateTemplateQty(${tpl.id}, 1)" class="w-8 h-8 rounded-lg bg-ficsit-orange text-ficsit-bg font-black cursor-pointer">+</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

