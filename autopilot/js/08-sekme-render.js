// ============================================================================
// 8. SEKME ETKİLEŞİMLERİ & RENDER FONKSİYONLARI
// ============================================================================
function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.add("hidden"));
  document.getElementById(`sec-${tabId}`).classList.remove("hidden");

  document.querySelectorAll(".nav-tab").forEach(b => {
    b.className = "nav-tab px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl border border-transparent text-slate-400 hover:text-white hover:bg-ficsit-card/60 whitespace-nowrap cursor-pointer";
  });
  const activeBtn = document.getElementById(`tab-btn-${tabId}`);
  activeBtn.className = "nav-tab px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-t-xl border border-b-0 border-ficsit-border bg-ficsit-bg text-ficsit-orange border-t-2 border-t-ficsit-orange whitespace-nowrap cursor-pointer";
  saveState();
}

function setRecipeStrategy(strat) {
  state.recipeStrategy = strat;
  saveState();
  renderAll();
}

function toggleSmartSynergy() {
  state.smartSynergy = !state.smartSynergy;
  saveState();
  renderAll();
}

function setItemRecipeOverride(itemName, recipeId) {
  state.recipeOverrides[itemName] = recipeId;
  saveState();
  renderAll();
  showToast(state.lang === "tr"
    ? `🔄 ${fmtItem(itemName)} tarifi güncellendi; tüm tedarik zinciri yeniden hesaplandı!`
    : `🔄 ${fmtItem(itemName)} recipe updated; entire supply chain recalculated!`
  );
}

function clearRecipeOverrides() {
  state.recipeOverrides = {};
  saveState();
  renderAll();
  showToast(state.lang === "tr" ? "Özel tarifler sıfırlandı, en mantıklı tariflere dönüldü." : "Custom recipe overrides cleared.");
}

function applyScenario(key) {
  Object.keys(state.targets).forEach(k => state.targets[k] = 0);
  if (key === "p5_2") {
    state.targets["Ballistic Warp Drive"] = 2;
    state.targets["AI Expansion Server"] = 2;
    state.targets["Biochemical Sculptor"] = 2;
    state.targets["Nuclear Pasta"] = 2;
  } else if (key === "p5_1") {
    state.targets["Ballistic Warp Drive"] = 1;
    state.targets["AI Expansion Server"] = 1;
    state.targets["Biochemical Sculptor"] = 1;
    state.targets["Nuclear Pasta"] = 1;
  } else if (key === "p5_5") {
    state.targets["Ballistic Warp Drive"] = 5;
    state.targets["AI Expansion Server"] = 5;
    state.targets["Biochemical Sculptor"] = 5;
    state.targets["Nuclear Pasta"] = 5;
  } else if (key === "rod2") {
    state.targets["Iron Rod"] = 2;
  }
  saveState();
  renderAll();
  showToast(state.lang === "tr" ? "⚡ Senaryo uygulandı ve 1:1 oyun oranlarıyla hesaplandı!" : "⚡ Scenario applied & calculated with 1:1 game ratios!");
}

function updateTargetRate(itemId, delta, directValue = null) {
  let val = state.targets[itemId] || 0;
  if (directValue !== null) {
    val = Math.max(0, Math.min(1000, parseFloat(directValue) || 0));
  } else {
    val = Math.max(0, Math.round((val + delta) * 100) / 100);
  }
  state.targets[itemId] = val;
  saveState();
  renderAll();
}

function renderAutoPilotTab(plan) {
  const t = UI_TEXT[state.lang];
  const grid = document.getElementById("autopilot-targets-grid");

  grid.innerHTML = TARGET_ITEMS_LIST.map(item => {
    const val = state.targets[item.id] || 0;
    const isActive = val > 0;
    const tierBadge = state.lang === "tr" ? item.tierTr : item.tierEn;
    return `
      <div class="bg-ficsit-bg border ${isActive ? 'border-ficsit-orange shadow-lg shadow-ficsit-orange/15' : 'border-ficsit-border'} rounded-xl p-3 flex flex-col justify-between gap-2.5 transition">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-ficsit-elevated text-ficsit-cyan border border-ficsit-border">
            ${tierBadge}
          </span>
          <span class="text-[10px] font-mono font-bold ${isActive ? 'text-ficsit-emerald' : 'text-slate-500'}">
            ${isActive ? t.activeTag : t.passiveTag}
          </span>
        </div>
        <div class="text-xs font-extrabold text-white leading-snug">${fmtItem(item.id)}</div>
        <div class="flex items-center gap-1 bg-ficsit-card p-1 rounded-lg border border-ficsit-border">
          <button onclick="updateTargetRate('${item.id}', -${item.step})" class="w-7 h-7 rounded bg-ficsit-elevated hover:bg-ficsit-border text-white font-bold cursor-pointer">-</button>
          <input type="number" step="0.5" min="0" value="${val}" onchange="updateTargetRate('${item.id}', 0, this.value)" class="w-full bg-ficsit-bg border border-ficsit-border rounded py-1 px-1 text-center font-mono text-xs font-extrabold text-ficsit-amber outline-none">
          <span class="text-[10px] text-slate-400 font-mono pr-0.5">${t.unitPerMin}</span>
          <button onclick="updateTargetRate('${item.id}', ${item.step})" class="w-7 h-7 rounded bg-ficsit-orange text-ficsit-bg font-black cursor-pointer">+</button>
        </div>
      </div>
    `;
  }).join("");

  // Akıllı Sinerji Rozeti
  const synBadge = document.getElementById("ui-synergy-live-badge");
  const hasSynergy = Object.keys(plan.autoSynergyCovered).length > 0;
  if (hasSynergy && state.smartSynergy) {
    synBadge.classList.remove("hidden");
    synBadge.textContent = t.synergyLiveBadge;
  } else {
    synBadge.classList.add("hidden");
  }

  // Özel Tarif Sıfırlama Butonu
  const overrideBtn = document.getElementById("btn-clear-overrides");
  if (Object.keys(state.recipeOverrides).length > 0) overrideBtn.classList.remove("hidden");
  else overrideBtn.classList.add("hidden");

  // Otomatik Yan Ürün Uyarıları
  const alertBox = document.getElementById("autopilot-byproduct-alerts");
  const alerts = [];
  if (plan.autoNetProduction["Alumina Solution"] > 0) {
    alerts.push(state.lang === "tr"
      ? "💧 Alüminyum Su Döngüsü Uyarısı: Aluminum Scrap rafinerilerinden çıkan atık suyu taze su borusuyla birleştirin (VIP Junction) veya Wet Concrete / Coal Generator ile tüketin; aksi halde boru tıkanır."
      : "💧 Aluminum Water Loop Alert: Merge byproduct water from Aluminum Scrap refineries back into Alumina Solution using a VIP Junction, or sink it into Wet Concrete."
    );
  }
  if (plan.autoNetProduction["Dark Matter Residue"] > 0 || plan.autoNetProduction["Superposition Oscillator"] > 0 || plan.autoNetProduction["AI Expansion Server"] > 0) {
    alerts.push(state.lang === "tr"
      ? "⚛️ Kuantum Karanlık Madde Döngüsü: Quantum Encoder makinelerinin ürettiği yan ürün Dark Matter Residue gazını doğrudan Dark Matter Crystal Particle Accelerator hattına geri bağlayın."
      : "⚛️ Quantum Dark Matter Loop: Route byproduct Dark Matter Residue from Quantum Encoders straight back into your Dark Matter Crystal Particle Accelerators."
    );
  }
  if (alerts.length > 0) {
    alertBox.classList.remove("hidden");
    alertBox.innerHTML = alerts.map(a => `<div class="bg-ficsit-cyan/10 border-l-4 border-ficsit-cyan rounded-r-xl px-3 py-2 text-xs text-slate-200 font-medium">${a}</div>`).join("");
  } else {
    alertBox.classList.add("hidden");
  }

  // Tablo Özeti
  const allItems = Object.keys(plan.autoGrossDemand);
  document.getElementById("ui-chain-summary-pill").textContent =
    `${allItems.length} ${state.lang === "tr" ? "Otomasyon Hattı" : "Automated Tiers"} • ${plan.autoConsumedMW.toFixed(1)} MW`;

  const tbody = document.getElementById("autopilot-chain-tbody");
  if (allItems.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-500">${state.lang === "tr" ? "Yukarıdan en az bir hedef ürün hızı (/dk) seçin." : "Select at least one target item rate (/min) above."}</td></tr>`;
    return;
  }

  tbody.innerHTML = allItems.map(itemName => {
    const gross = plan.autoGrossDemand[itemName] || 0;
    const net = plan.autoNetProduction[itemName] || 0;
    const covered = plan.autoSynergyCovered[itemName] || 0;
    const recEntry = RECIPES_MULTI[itemName];
    const activeRec = getActiveRecipeForItem(itemName);

    const exactM = net > 0 ? (net / activeRec.out) : 0;
    const ceilM = net > 0 ? Math.ceil(exactM - 0.0001) : 0;
    const clockPct = ceilM > 0 ? (exactM / ceilM) * 100 : 0;
    const mw = exactM * (MACHINES_DB[activeRec.machine]?.mw || 15);
    const isOverridden = !!state.recipeOverrides[itemName];

    // 1:1 Girdi oranlarını satır altında şeffaf göster
    const reqInputsStr = Object.entries(activeRec.inputs).length === 0
      ? (state.lang === "tr" ? "Girdisiz Sentez" : "No Input Required")
      : Object.entries(activeRec.inputs).map(([inK, inV]) => {
          const reqRate = (inV / activeRec.out) * net;
          return `${reqRate.toFixed(2)}${t.unitPerMin} ${fmtItem(inK)}`;
        }).join(" + ");

    const optionsHtml = recEntry.recipes.map(r => {
      const rLabel = state.lang === "tr" ? r.nameTr : r.nameEn;
      return `<option value="${r.id}" ${r.id === activeRec.id ? 'selected' : ''}>${rLabel}</option>`;
    }).join("");

    return `
      <tr class="hover:bg-ficsit-bg/80 transition">
        <td class="py-2.5 px-3 font-extrabold text-white">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span>${fmtItem(itemName)}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-ficsit-emerald/15 text-ficsit-emerald border border-ficsit-emerald/30">${t.autoTag}</span>
          </div>
          ${covered > 0 ? `<span class="block text-[10px] font-semibold text-ficsit-cyan mt-0.5">🔗 ${t.synergyCovered}: ${covered.toFixed(2)}${t.unitPerMin}</span>` : ''}
        </td>
        <td class="py-2.5 px-3 text-right font-mono">
          <strong class="${net > 0 ? 'text-ficsit-amber' : 'text-ficsit-emerald'}">${net.toFixed(2)}${t.unitPerMin}</strong>
          ${covered > 0 ? `<span class="block text-[10px] text-slate-400">(${state.lang === 'tr' ? 'Toplam' : 'Gross'}: ${gross.toFixed(2)})</span>` : ''}
        </td>
        <td class="py-2.5 px-3">
          <select onchange="setItemRecipeOverride('${itemName}', this.value)" class="w-full max-w-sm bg-ficsit-bg border ${isOverridden ? 'border-ficsit-amber text-ficsit-amber' : 'border-ficsit-border text-slate-200'} rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer">
            ${optionsHtml}
          </select>
          <div class="text-[11px] font-mono text-slate-400 mt-1">
            ⬅ ${state.lang === "tr" ? "Gereken:" : "Requires:"} <span class="text-slate-200">${reqInputsStr}</span>
          </div>
        </td>
        <td class="py-2.5 px-3 text-right font-mono">
          ${ceilM > 0 ? `
            <strong class="text-ficsit-cyan block">${exactM.toFixed(2)} → ${ceilM}x ${fmtMachine(activeRec.machine)}</strong>
            <span class="text-[10px] text-slate-400">@ %${clockPct.toFixed(1)} ${state.lang === 'tr' ? 'saat hızı' : 'clock'}</span>
          ` : '—'}
        </td>
        <td class="py-2.5 px-3 text-slate-300 font-semibold">
          📍 ${fmtBiome(recEntry.biome)}
        </td>
        <td class="py-2.5 px-3 text-right font-mono text-slate-300">
          ${mw.toFixed(1)} MW
        </td>
      </tr>
    `;
  }).join("");
}

