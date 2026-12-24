// Kayıt (.sav) çıkarıcı: ayrıştırıcının (@etothepii/satisfactory-file-parser) nesnesinden YALNIZ OKUR, plana lazım alanları normalleştirir.
// Saf fonksiyon; Node'da, Web Worker'da ve tarayıcıda çalışır. Kişisel veri (oturum/kayıt adı, kimlik, mapOptions) çıktıya GİRMEZ.
// Durum: save'den okunan alanlar "real" (oyun kaydı), kullanıcıya ayrı gösterilir. Okunamayan alan null kalır ("bilinmiyor"), uydurulmaz.
(function (g) {
  const val = p => (p && p.value !== undefined ? p.value : undefined);
  const tail = p => (typeof p === 'string' ? p.slice(p.lastIndexOf('.') + 1) : '');
  const ref = p => { const v = val(p); return v && v.pathName ? v.pathName : ''; };
  const stacks = inv => (inv && inv.properties && inv.properties.mInventoryStacks ? inv.properties.mInventoryStacks.values : [])
    .map(s => { const it = s.properties && s.properties.Item && s.properties.Item.value; return { item: tail(it && it.itemReference && it.itemReference.pathName), n: val(s.properties.NumItems) || 0 }; })
    .filter(s => s.item && s.n > 0);
  const sum = list => { const o = {}; list.forEach(s => { o[s.item] = (o[s.item] || 0) + s.n; }); return o; };
  const NODE = { BP_ResourceNode_C: 'node', BP_FrackingSatellite_C: 'frackingSatellite', BP_FrackingCore_C: 'frackingCore' }, PURITY = { RP_Inpure: 'impure', RP_Normal: 'normal', RP_Pure: 'pure' }; // RP_Inpure: oyunun kendi yazımı
  const PRODUCTION = /^Build_(Smelter|Constructor|Assembler|Foundry|Manufacturer|OilRefinery|Blender|HadronCollider|Converter|QuantumEncoder|Packager)/;

  // save: Parser.ParseSave çıktısı. Dönüş: { ok, build, ... } veya { ok:false, error }.
  function extract(save) {
    if (!save || !save.levels) return { ok: false, error: 'ayrıştırıcı çıktısı beklenen biçimde değil (levels yok)' };
    const objs = [], byName = new Map(), collectedNames = [];
    for (const k of Object.keys(save.levels)) {
      const L = save.levels[k];
      for (const o of L.objects || []) { objs.push(o); byName.set(o.instanceName, o); }
      for (const c of L.collectables || []) collectedNames.push((c.pathName || '').replace(/^.*PersistentLevel\./, ''));
    }
    const first = re => objs.find(o => re.test(o.typePath || ''));
    const h = save.header || {};
    const out = { ok: true, status: 'real', build: h.buildVersion == null ? null : h.buildVersion, saveVersion: h.saveVersion == null ? null : h.saveVersion, playSeconds: h.playDurationSeconds == null ? null : h.playDurationSeconds, objectCount: objs.length, unknown: [] };

    const sm = first(/BP_SchematicManager_C$/);
    out.schematics = sm && sm.properties.mPurchasedSchematics ? sm.properties.mPurchasedSchematics.values.map(v => tail(v.pathName)) : (out.unknown.push('schematics'), []);
    const rm = first(/FGRecipeManager$/);
    out.recipes = rm && rm.properties.mAvailableRecipes ? rm.properties.mAvailableRecipes.values.map(v => tail(v.pathName)) : (out.unknown.push('recipes'), []);

    const cs = first(/FGCentralStorageSubsystem$/);
    out.depotStock = {};
    if (cs && cs.properties.mStoredItems) cs.properties.mStoredItems.values.forEach(v => { const it = tail(ref(v.properties.ItemClass)), n = val(v.properties.Amount); if (it && n > 0) out.depotStock[it] = (out.depotStock[it] || 0) + n; }); else out.unknown.push('depot');

    const gp = first(/BP_GamePhaseManager_C$/), ph = p => { const m = /Phase_(\d+)/.exec(ref(p)); return m ? +m[1] : null; };
    out.phase = gp ? { current: ph(gp.properties.mCurrentGamePhase), target: ph(gp.properties.mTargetGamePhase) } : (out.unknown.push('phase'), null);

    // Oyun ayarları (AFGGameState): düğüm saflığı (ENodePuritySettings::NPS_*) ve maliyet çarpanları. Oyun, varsayılanında kalan ayarı kayda yazmaz: yoksa 1.
    const gst = first(/BP_GameState_C$/), mul = k => { const v = gst && val(gst.properties[k]); return typeof v === 'number' ? v : 1; }, en = (k, dflt) => { const v = gst && gst.properties[k] && gst.properties[k].value; return v && v.value ? String(v.value).replace(/^.*::/, '') : dflt; };
    out.nodePurity = gst ? en('mNodePuritySettings', 'NPS_NoChange') : (out.unknown.push('nodePurity'), null); out.nodeMix = en('mNodeRandomization', 'NRM_None');
    out.mult = { power: mul('mEnergyCostMultiplier'), parts: mul('mPartsCostMultiplier'), elevator: mul('mSpacePartsCostMultiplier') };
    // Oyun, saflık ve tür karıştırma ayarlarının sonucunu her düğümün kendi kaydına yazar; düğümün yeri değişmez. Yazılmamış alan null: haritanın varsayılanı geçerli.
    out.nodes = []; objs.forEach(o => { const type = NODE[tail(o.typePath || '')], t = type && o.transform && o.transform.translation; if (!t) return; const pu = val(o.properties.mPurityOverride); out.nodes.push({ type, x: t.x, y: t.y, z: t.z, res: tail(ref(o.properties.mResourceClassOverride)) || null, purity: PURITY[pu && pu.value] || null }); });
    const se = first(/Build_SpaceElevator_C$/);
    out.elevatorDelivered = se && se.properties.mInputInventory ? sum(stacks(byName.get(ref(se.properties.mInputInventory)))) : (out.unknown.push('elevator'), null);

    const pl = first(/Char_Player_C$/);
    if (pl) {
      const t = pl.transform && pl.transform.translation;
      out.player = { x: t ? t.x : null, y: t ? t.y : null, z: t ? t.z : null, inventory: sum(stacks(byName.get(ref(pl.properties.mInventory)))) };
    } else { out.player = null; out.unknown.push('player'); }

    const rs = first(/BP_ResearchManager_C$/);
    out.unclaimedHardDrives = rs && rs.properties.mUnclaimedHardDriveData ? (rs.properties.mUnclaimedHardDriveData.values || []).length : null;

    // Hard Drive kapsülleri GUID ile saklanır (konuma eşlenemez); yalnız sayı. Haritada işaretlenen, collectables adı eşleşenlerdir (kısmi).
    const sc = first(/FGScannableSubsystem$/);
    out.lootedDropPods = sc && sc.properties.mLootedDropPods ? (sc.properties.mLootedDropPods.values || []).length : null;
    // Açılmış kapsül GUID'leri (4 x uint32) -> 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD'; collectibles.js harddrive 6. eleman (mDropPodGuid) ile eşlenir.
    out.lootedGuids = sc && sc.properties.mLootedDropPods ? (sc.properties.mLootedDropPods.values || []).filter(v => Array.isArray(v) && v.length === 4).map(v => v.map(n => (n >>> 0).toString(16).toUpperCase().padStart(8, '0')).join('-')) : [];
    const machines = {}; const buildings = [];
    for (const o of objs) {
      const t = tail(o.typePath || '');
      if (!PRODUCTION.test(t) || !o.properties || !o.properties.mCurrentRecipe) continue;
      const pot = val(o.properties.mCurrentPotential), boost = val(o.properties.mCurrentProductionBoost), tr = o.transform && o.transform.translation;
      buildings.push({ machine: t, recipe: tail(ref(o.properties.mCurrentRecipe)), clock: pot == null ? 1 : pot, boost: boost == null ? 1 : boost, x: tr ? Math.round(tr.x) : null, y: tr ? Math.round(tr.y) : null, z: tr ? Math.round(tr.z) : null });
      machines[t] = (machines[t] || 0) + 1;
    }
    out.buildings = buildings; out.machineCounts = machines;
    // Çıkarıcılar (madenci, petrol pompası, fracking merkezi; su pompası düğümsüz) ve santraller: tür, konum (cm), saat hızı. Düğüme eşleme summarize'da.
    out.extractors = []; out.generators = [];
    for (const o of objs) {
      const t = tail(o.typePath || ''), isEx = /^Build_(MinerMk\d|OilPump|FrackingSmasher|WaterPump)_C$/.test(t), isGen = /^Build_Generator\w+_C$/.test(t);
      if ((!isEx && !isGen) || !o.properties) continue;
      const pot = val(o.properties.mCurrentPotential), tr = o.transform && o.transform.translation, row = { machine: t, clock: pot == null ? 1 : pot };
      if (isGen) { out.generators.push(Object.assign(row, { x: tr ? Math.round(tr.x) : null, y: tr ? Math.round(tr.y) : null })); continue; }
      out.extractors.push(Object.assign(row, { x: tr ? Math.round(tr.x) : null, y: tr ? Math.round(tr.y) : null, z: tr ? Math.round(tr.z) : null }));
    }
    // Bağlantı grafiği: yalnız tarifli üretim makineleri için (portlar, hangi makinelerden/dış kaynaklardan beslendiği, ilk bant hızı).
    const NET = g.SFCore && g.SFCore.network || (typeof require !== 'undefined' ? require('./network.js') : null);
    if (NET) { const named = objs.filter(o => PRODUCTION.test(tail(o.typePath || '')) && o.properties && o.properties.mCurrentRecipe).map(o => ({ name: o.instanceName })); const net = NET.build(byName, named); buildings.forEach((b, i) => (b.net = net[i])); out.hasNet = true; } else out.unknown.push('network');
    out.collectedNames = collectedNames;
    return out;
  }

  // Çıkarılan veriyi SFData/SFCollect/SFDepot ile birleştirir (tarayıcı ana iş parçacığı veya Node). Sonuç oyun ayarına bağlı olmayan türetilmiş özet.
  function summarize(ex, D, C, DP) {
    if (!ex || !ex.ok) return ex;
    const recSet = new Set(ex.recipes), alts = D.recipes.filter(r => r.alt);
    const altOpen = alts.filter(r => recSet.has(r.id)).map(r => r.id);
    // Açık alternatif şematikler (Hard Drive araştırması) tarif listesine de yansır; ikisinin birleşimi açık sayılır.
    const sch = new Set(ex.schematics), open = new Set(altOpen);
    D.schematics.filter(x => x.t === 'Alternate' && sch.has(x.id)).forEach(x => x.rec.forEach(r => open.add(r)));
    const altOpenIds = alts.filter(r => open.has(r.id)).map(r => r.id);
    const names = new Set(ex.collectedNames), guids = new Set(ex.lootedGuids || []), collected = {};
    const byType = {};
    (C.items || []).forEach(it => { const [type, x, y, , nm, gd] = it; if ((nm && names.has(nm)) || (gd && guids.has(gd))) { collected[type + ':' + Math.round(x) + ',' + Math.round(y)] = true; byType[type] = (byType[type] || 0) + 1; } });
    // Kurulu çıkarıcı -> en yakın aynı tür düğüm (nodes.js; <= 30 m yoksa eşlenmez). Fracking: merkez (Smasher) çekirdek düğümüne. Santral: kurulu MW (gamedata ortalaması, clock ile).
    const NS = (typeof SFNodes !== 'undefined' && SFNodes) || g.SFNodes || (typeof require !== 'undefined' ? require('../data/nodes.js') : null), nodes = NS ? NS.nodes : [];
    // Kayıttaki düğüm -> bizim listemizdeki aynı tür en yakın düğüm (<= 10 m). nodeSet: haritanın varsayılanından farklı olanlar { indeks: [eşya, saflık] }; nodeLost: iki listenin eşleşmeyen düğümleri (oyun güncellemesi yer değiştirmişse 0'dan büyük olur).
    const nodeSet = {}, seen = new Set(), cores = (ex.nodes || []).filter(o => o.type === 'frackingCore'); let nodeLost = 0;
    const well = o => cores.reduce((a, c) => { const d = Math.hypot(c.x - o.x, c.y - o.y); return a && a.d <= d ? a : { d, res: c.res }; }, null); // kuyunun türü yalnız merkezinde yazıyorsa uyduları da o türdendir
    (ex.nodes || []).forEach(o => { let best = null; nodes.forEach((n, i) => { if (n[2] !== o.type) return; const d = Math.hypot(n[3] - o.x, n[4] - o.y, n[5] - o.z); if (d <= 1000 && (!best || d < best.d)) best = { i, d }; }); if (!best) { nodeLost++; return; } seen.add(best.i); const n = nodes[best.i], v = [o.res || o.type === 'frackingSatellite' && cores.length && well(o).res || n[0], o.purity || n[1]]; if (v[0] !== n[0] || v[1] !== n[1]) nodeSet[best.i] = v; });
    if (seen.size) nodeLost += nodes.filter((n, i) => Object.values(NODE).includes(n[2]) && !seen.has(i)).length;
    const kindOf = m => (/Miner/.test(m) ? ['node'] : /OilPump/.test(m) ? ['node'] : /Smasher/.test(m) ? ['frackingCore'] : null);
    const extractors = (ex.extractors || []).map(e => { const kinds = kindOf(e.machine); let best = null;
      if (kinds && e.x != null) nodes.forEach((n, i) => { if (!kinds.includes(n[2])) return; const d = Math.hypot(n[3] - e.x, n[4] - e.y); if (d <= 3000 && (!best || d < best.d)) best = { node: i, d }; });
      const [item, purity] = best ? nodeSet[best.node] || nodes[best.node] : [null, null]; return { machine: e.machine, clock: e.clock, node: best ? best.node : null, item, purity }; });
    const plants = {}; let installedMW = 0; (ex.generators || []).forEach(gn => { plants[gn.machine] = (plants[gn.machine] || 0) + 1; const m = D.machines[gn.machine]; if (m && m.gen) installedMW += m.gen.mw * gn.clock; });
    return {
      extractors, nodeSet, nodeLost, usedNodes: [...new Set(extractors.filter(e => e.node != null).map(e => e.node))], plants, installedMW,
      altOpen: altOpenIds, altClosed: alts.filter(r => !open.has(r.id)).map(r => r.id),
      depot: DP.fromSchematics(ex.schematics), collected, collectedByType: byType,
      sloops: { inventory: (ex.player && ex.player.inventory.Desc_WAT1_C) || 0, depot: ex.depotStock.Desc_WAT1_C || 0 },
      shards: (() => { const inv = (ex.player && ex.player.inventory) || {}, at = k => (inv[k] || 0) + (ex.depotStock[k] || 0); return { have: at('Desc_CrystalShard_C'), slugs: { Desc_Crystal_C: at('Desc_Crystal_C'), Desc_Crystal_mk2_C: at('Desc_Crystal_mk2_C'), Desc_Crystal_mk3_C: at('Desc_Crystal_mk3_C') } }; })()
    };
  }

  // Oyuncu konumuna en yakın toplanmamış toplanabilirler: yatay uzaklık (cm). collected: {tip:x,y}.
  function nearestUncollected(items, collected, type, pos, n) {
    if (!pos || pos.x == null) return [];
    return items.filter(it => it[0] === type && !collected[type + ':' + Math.round(it[1]) + ',' + Math.round(it[2])])
      .map(it => ({ x: it[1], y: it[2], z: it[3], dKm: Math.hypot(it[1] - pos.x, it[2] - pos.y) / 1e5 }))
      .sort((a, b) => a.dKm - b.dKm).slice(0, n || 5);
  }

  // Kurulu üretim binalarını yakınlığa göre kümeler (tek bağlantılı, ızgara karması; yarıçap cm, varsayılan 300 m). Dönüş: [{n, x, y, machines:{tür:adet}}] büyükten küçüğe. Durum: calculated.
  function clusters(buildings, radiusCm) {
    const R = radiusCm || 30000, bs = (buildings || []).filter(b => b.x != null && b.y != null), par = bs.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, grid = {};
    bs.forEach((b, i) => { const cx = Math.floor(b.x / R), cy = Math.floor(b.y / R); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) (grid[(cx + dx) + ',' + (cy + dy)] || []).forEach(j => { if (Math.hypot(b.x - bs[j].x, b.y - bs[j].y) <= R) par[find(i)] = find(j); }); (grid[cx + ',' + cy] = grid[cx + ',' + cy] || []).push(i); });
    const by = {}; bs.forEach((b, i) => { (by[find(i)] = by[find(i)] || []).push(b); });
    return Object.values(by).map(a => { const machines = {}; a.forEach(b => { machines[b.machine] = (machines[b.machine] || 0) + 1; }); return { n: a.length, x: a.reduce((t, b) => t + b.x, 0) / a.length, y: a.reduce((t, b) => t + b.y, 0) / a.length, machines }; }).sort((a, b) => b.n - a.n);
  }
  const api = { extract, summarize, nearestUncollected, clusters };
  g.SFCore = g.SFCore || {}; g.SFCore.save = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
