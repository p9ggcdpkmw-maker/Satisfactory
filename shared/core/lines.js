// Üretim hatları: büyük bir fabrikayı (merkez) kendi içinde demir, çelik, bakır, elektronik... hatlarına ayırır. Her adım tam bir hattadır; hatlar arası geçiş `ins`/`outs` ile verilir.
// Hat, adımın ilk çıktısına göre seçilir; tabloda olmayan eşya en büyük girdisinin hattına yazılır. Durum: calculated (yalnız gruplama, plan sayıları değişmez).
(function (g) {
  const WATER = 'Desc_Water_C', EPS = 1e-6, SMALL = 10; // bu kadar adımı olan fabrika zaten okunur, bölünmez
  const TITLES = { demir: 'Demir', celik: 'Çelik ve beton', bakir: 'Bakır, tel ve kablo', aluminyum: 'Alüminyum', elektronik: 'Caterium ve elektronik', kuvars: 'Kuvars ve radyo', petrol: 'Petrol, plastik ve kauçuk', kimya: 'Kimya ve pil', paketleme: 'Paketli sıvılar', motor: 'Motor ve soğutma', sam: 'SAM ve Ficsite', kuantum: 'Kuantum', nukleer: 'Nükleer', asansor: 'Uzay Asansörü parçaları', cephane: 'Cephane ve ekipman', biyo: 'Biyokütle ve canlı', diger: 'Diğer' };
  const LIST = {
    demir: 'OreIron IronIngot IronPlate IronRod IronScrew IronPlateReinforced ModularFrame', celik: 'SteelIngot SteelPipe SteelPlate SteelPlateReinforced Stone Cement ModularFrameHeavy ModularFrameFused',
    bakir: 'OreCopper CopperIngot CopperSheet CopperDust Wire Cable', aluminyum: 'OreBauxite AluminaSolution AluminumScrap AluminumIngot AluminumCasing AluminumPlate AluminumPlateReinforced',
    elektronik: 'OreGold GoldIngot HighSpeedWire CircuitBoard CircuitBoardHighSpeed HighSpeedConnector Computer ComputerSuper', kuvars: 'RawQuartz QuartzCrystal Silica DissolvedSilica CrystalOscillator ModularFrameLightweight',
    petrol: 'LiquidOil HeavyOilResidue PolymerResin PetroleumCoke Plastic Rubber Fabric LiquidFuel LiquidTurboFuel RocketFuel IonizedFuel CompactedCoal',
    paketleme: 'FluidCanister GasTank PackagedWater PackagedOil PackagedOilResidue Fuel TurboFuel PackagedRocketFuel PackagedIonizedFuel PackagedBiofuel PackagedAlumina PackagedSulfuricAcid PackagedNitricAcid PackagedNitrogenGas',
    kimya: 'Sulfur SulfuricAcid NitricAcid NitrogenGas Battery', motor: 'Rotor Stator Motor MotorLightweight CoolingSystem ElectromagneticControlRod',
    sam: 'SAMIngot SAMFluctuator FicsiteIngot FicsiteMesh', kuantum: 'DarkEnergy QuantumEnergy DarkMatter QuantumOscillator TemporalProcessor TimeCrystal Diamond SingularityCell AlienPowerFuel CrystalShard',
    nukleer: 'OreUranium UraniumCell NuclearFuelRod NonFissibleUranium PlutoniumPellet PlutoniumCell PlutoniumFuelRod Ficsonium FicsoniumFuelRod',
    asansor: Array.from({ length: 12 }, (_, i) => 'SpaceElevatorPart_' + (i + 1)).join(' ') + ' PressureConversionCube', cephane: 'Gunpowder GunpowderMK2 Filter HazmatFilter SpikedRebar Rebar_Stunshot Rebar_Spreadshot Rebar_Explosive CartridgeStandard CartridgeSmartProjectile CartridgeChaos NobeliskExplosive NobeliskGas NobeliskShockwave NobeliskNuke NobeliskCluster',
    biyo: 'GenericBiomass Biofuel LiquidBiofuel AlienProtein AlienDNACapsule'
  };
  const OF = {}; Object.entries(LIST).forEach(([l, s]) => s.split(' ').forEach(i => { OF['Desc_' + i + '_C'] = l; })); OF.BP_ItemDescriptorPortableMiner_C = 'cephane';
  // f: chain.build().factories[i] -> [{ id, title, steps, miners: [madenci sırası], ins: [{ item, name, rate, from, letter, src }], outs: [{ item, name, rate, to }], machines, powerMW }]
  // tierOf(adım) verilirse hatlar Tier'a göre de bölünür (id 'celik:5'): her parça tek seferde kurulan iştir.
  function split(f, tierOf) {
    const needs = s => [...s.in, ...(s.water > EPS ? [{ item: WATER, name: 'Su', rate: s.water }] : [])], single = f.steps.length <= SMALL, of = {};
    const makers = (it, self) => f.steps.filter(s => s !== self && s.out.some(o => o.item === it));
    f.steps.forEach(s => { of['s' + s.n] = single ? 'tek' : OF[(s.out[0] || {}).item]; });
    f.steps.forEach(s => { if (of['s' + s.n]) return; const big = s.in.slice().sort((a, b) => b.rate - a.rate).map(x => OF[x.item] || (makers(x.item, s).map(p => of['s' + p.n]).find(Boolean))).find(Boolean); of['s' + s.n] = big || 'diger'; });
    if (tierOf) f.steps.forEach(s => { of['s' + s.n] += ':' + tierOf(s); }); const tOf = id => +(id.split(':')[1] || 0);
    // Madenci, ham maddesini en çok kullanan hatta durur (Tier'lı bölmede önce en erken Tier); öbür hatlar oradan alır.
    f.miners.forEach((m, k) => { const u = {}; f.steps.forEach(s => needs(s).forEach(x => { if (x.item === m.item) u[of['s' + s.n]] = (u[of['s' + s.n]] || 0) + x.rate; })); of['m' + k] = (Object.entries(u).sort((a, b) => tOf(a[0]) - tOf(b[0]) || b[1] - a[1])[0] || [single ? 'tek' : OF[m.item] || 'diger'])[0]; });
    const L = {}, line = id => L[id] || (L[id] = { id, title: TITLES[id.split(':')[0]] || null, steps: [], miners: [], ins: [], outs: [], machines: 0, powerMW: 0 });
    f.miners.forEach((m, k) => { const l = line(of['m' + k]); l.miners.push(k); l.machines += m.count; l.powerMW += m.powerMW || 0; });
    f.steps.forEach(s => { const l = line(of['s' + s.n]); l.steps.push(s); l.machines += s.count; l.powerMW += s.powerMW; });
    const put = (a, key, o) => { const e = a.find(x => x.key === key); if (e) e.rate += o.rate; else a.push(Object.assign({ key }, o)); };
    // Bir girdinin kaynakları (madenci, adım, başka fabrika) verdikleri miktar oranında paylaşılır.
    f.steps.forEach(s => { const me = of['s' + s.n]; needs(s).forEach(x => {
      const src = [...f.miners.map((m, k) => m.item === x.item && { nid: 'm' + k, tag: 'M' + (k + 1), rate: m.rate }), ...makers(x.item, s).map(p => ({ nid: 's' + p.n, tag: '#' + p.n, rate: p.out.find(o => o.item === x.item).rate })), ...f.ins.filter(i => i.item === x.item).map(i => ({ letter: i.letter, rate: i.rate }))].filter(Boolean), tot = src.reduce((a, b) => a + b.rate, 0); if (!(tot > EPS)) return;
      src.forEach(p => { const from = p.nid ? of[p.nid] : null, rate = x.rate * p.rate / tot; if (from === me) return;
        put(L[me].ins, x.item + '|' + (from || 'Fab ' + p.letter), { item: x.item, name: x.name, rate, from, letter: p.letter || null }); const e = L[me].ins.find(q => q.key === x.item + '|' + (from || 'Fab ' + p.letter)); if (p.tag) (e.src = e.src || new Set()).add(p.tag); (e.users = e.users || new Set()).add('s' + s.n); (e.fullBy = e.fullBy || {})[p.tag || 'F'] = p.rate;
        if (from) put(L[from].outs, x.item + '|' + me, { item: x.item, name: x.name, rate, to: me }); }); }); });
    const ord = Object.keys(TITLES), rank = id => ord.indexOf(id.split(':')[0]); return Object.values(L).sort((a, b) => tOf(a.id) - tOf(b.id) || rank(a.id) - rank(b.id)).map(l => (l.ins.forEach(i => { i.src = [...(i.src || [])]; i.users = [...i.users]; i.full = Object.values(i.fullBy).reduce((a, b) => a + b, 0); delete i.fullBy; }), l));
  }
  // Kurulum sırası: bir adım, kendi tarifi + makinesi açılmadan VE girdileri üretilebilir olmadan kurulamaz (birden çok üretici varsa en erken olanı sayılır).
  // Dönen: tier['A5'] = Fab A #5'in en erken Tier'ı; byFac.A = Tier'lı split() parçaları sırayla. Aynı Tier'da, girdisi o Tier'daki başka hattan gelen hat sonra. Madenci Mk'sı sayılmaz (Mk.1 ile başlanabilir).
  function stages(facs) {
    const G = g.SFCore && g.SFCore.guide || require('./guide.js'), all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, s }))), by = {}, uses = {}, tier = {};
    all.forEach(x => x.s.in.forEach(i => (uses[i.item] = uses[i.item] || []).push(x.k)));
    all.forEach(x => { x.s.out.forEach(o => (by[o.item] = by[o.item] || []).push(x.k)); tier[x.k] = Math.max(G.unlockOf(G.bRec(x.s.machineId)).tier || 0, (x.s.alt ? G.altTier(x.s.id).buildTier : G.unlockOf(x.s.id).tier) || 0); });
    const first = (map, i) => map[i] ? Math.min(...map[i].map(k => tier[k])) : 0;
    // supplyMW: nükleer santral (yalnız ek plan) atığını harcayan adımdan önce kurulmaz, yoksa atık birikir
    for (let ch = true; ch;) { ch = false; all.forEach(x => { const t = Math.max(tier[x.k], ...x.s.in.map(i => first(by, i.item)), ...(x.s.supplyMW ? x.s.out.map(o => first(uses, o.item)) : [])); if (t > tier[x.k]) { tier[x.k] = t; ch = true; } }); }
    const byFac = {}; facs.forEach(f => { const left = split(f, s => tier[f.letter + s.n]).map(l => Object.assign(l, { tier: +(l.id.split(':')[1] || 0), title: l.title || f.name })), out = byFac[f.letter] = [];
      while (left.length) { const t = left[0].tier, n = left.map(x => x.tier > t ? Infinity : x.ins.filter(i => left.some(y => y.id === i.from && y.tier === t)).length); out.push(left.splice(n.indexOf(Math.min(...n)), 1)[0]); } });
    return { tier, byFac };
  }
  const api = { split, stages, TITLES, OF };
  g.SFCore = g.SFCore || {}; g.SFCore.lines = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
