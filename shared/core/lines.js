// Üretim hatları: büyük bir fabrikayı (merkez) kendi içinde demir, çelik, bakır, elektronik... hatlarına ayırır. Her adım tam bir hattadır; hatlar arası geçiş `ins`/`outs` ile verilir.
// Hat, adımın ilk çıktısına göre seçilir; tabloda olmayan eşya en büyük girdisinin hattına yazılır. Durum: calculated (yalnız gruplama, plan sayıları değişmez).
(function (g) {
  const WATER = 'Desc_Water_C', EPS = 1e-6, SMALL = 10; // bu kadar adımı olan fabrika zaten okunur, bölünmez
  const TITLES = { demir: 'Demir', celik: 'Çelik ve beton', bakir: 'Bakır, tel ve kablo', aluminyum: 'Alüminyum', elektronik: 'Caterium ve elektronik', kuvars: 'Kuvars ve radyo', petrol: 'Petrol, plastik ve kauçuk', kimya: 'Kimya ve pil', motor: 'Motor ve soğutma', sam: 'SAM ve Ficsite', kuantum: 'Kuantum', nukleer: 'Nükleer', asansor: 'Uzay Asansörü parçaları', cephane: 'Cephane ve ekipman', diger: 'Diğer' };
  const LIST = {
    demir: 'OreIron IronIngot IronPlate IronRod IronScrew IronPlateReinforced ModularFrame', celik: 'SteelIngot SteelPipe SteelPlate SteelPlateReinforced Stone Cement ModularFrameHeavy ModularFrameFused',
    bakir: 'OreCopper CopperIngot CopperSheet CopperDust Wire Cable', aluminyum: 'OreBauxite AluminaSolution PackagedAlumina AluminumScrap AluminumIngot AluminumCasing AluminumPlate AluminumPlateReinforced',
    elektronik: 'OreGold GoldIngot HighSpeedWire CircuitBoard CircuitBoardHighSpeed HighSpeedConnector Computer ComputerSuper', kuvars: 'RawQuartz QuartzCrystal Silica DissolvedSilica CrystalOscillator ModularFrameLightweight',
    petrol: 'LiquidOil PackagedOil HeavyOilResidue PackagedOilResidue PolymerResin PetroleumCoke Plastic Rubber Fabric LiquidFuel Fuel LiquidTurboFuel TurboFuel RocketFuel PackagedRocketFuel IonizedFuel PackagedIonizedFuel CompactedCoal FluidCanister GasTank',
    kimya: 'Sulfur SulfuricAcid PackagedSulfuricAcid NitricAcid PackagedNitricAcid NitrogenGas PackagedNitrogenGas Battery', motor: 'Rotor Stator Motor MotorLightweight CoolingSystem ElectromagneticControlRod',
    sam: 'SAMIngot SAMFluctuator FicsiteIngot FicsiteMesh', kuantum: 'DarkEnergy QuantumEnergy DarkMatter QuantumOscillator TemporalProcessor TimeCrystal Diamond SingularityCell AlienPowerFuel',
    nukleer: 'OreUranium UraniumCell NuclearFuelRod NonFissibleUranium PlutoniumPellet PlutoniumCell PlutoniumFuelRod Ficsonium FicsoniumFuelRod',
    asansor: Array.from({ length: 12 }, (_, i) => 'SpaceElevatorPart_' + (i + 1)).join(' ') + ' PressureConversionCube', cephane: 'Gunpowder GunpowderMK2 Filter HazmatFilter SpikedRebar Rebar_Stunshot Rebar_Spreadshot Rebar_Explosive CartridgeStandard CartridgeSmartProjectile CartridgeChaos NobeliskExplosive NobeliskGas NobeliskShockwave NobeliskNuke NobeliskCluster'
  };
  const OF = {}; Object.entries(LIST).forEach(([l, s]) => s.split(' ').forEach(i => { OF['Desc_' + i + '_C'] = l; }));
  // f: chain.build().factories[i] -> [{ id, title, steps, miners: [madenci sırası], ins: [{ item, name, rate, from, letter, src }], outs: [{ item, name, rate, to }], machines, powerMW }]
  function split(f) {
    const needs = s => [...s.in, ...(s.water > EPS ? [{ item: WATER, name: 'Su', rate: s.water }] : [])], single = f.steps.length <= SMALL, of = {};
    const makers = (it, self) => f.steps.filter(s => s !== self && s.out.some(o => o.item === it));
    f.steps.forEach(s => { of['s' + s.n] = single ? 'tek' : OF[(s.out[0] || {}).item]; });
    f.steps.forEach(s => { if (of['s' + s.n]) return; const big = s.in.slice().sort((a, b) => b.rate - a.rate).map(x => OF[x.item] || (makers(x.item, s).map(p => of['s' + p.n]).find(Boolean))).find(Boolean); of['s' + s.n] = big || 'diger'; });
    // Madenci, ham maddesini en çok kullanan hatta durur; öbür hatlar oradan alır.
    f.miners.forEach((m, k) => { const u = {}; f.steps.forEach(s => needs(s).forEach(x => { if (x.item === m.item) u[of['s' + s.n]] = (u[of['s' + s.n]] || 0) + x.rate; })); of['m' + k] = (Object.entries(u).sort((a, b) => b[1] - a[1])[0] || [single ? 'tek' : OF[m.item] || 'diger'])[0]; });
    const L = {}, line = id => L[id] || (L[id] = { id, title: id === 'tek' ? null : TITLES[id], steps: [], miners: [], ins: [], outs: [], machines: 0, powerMW: 0 });
    f.miners.forEach((m, k) => { const l = line(of['m' + k]); l.miners.push(k); l.machines += m.count; l.powerMW += m.powerMW || 0; });
    f.steps.forEach(s => { const l = line(of['s' + s.n]); l.steps.push(s); l.machines += s.count; l.powerMW += s.powerMW; });
    const put = (a, key, o) => { const e = a.find(x => x.key === key); if (e) e.rate += o.rate; else a.push(Object.assign({ key }, o)); };
    // Bir girdinin kaynakları (madenci, adım, başka fabrika) verdikleri miktar oranında paylaşılır.
    f.steps.forEach(s => { const me = of['s' + s.n]; needs(s).forEach(x => {
      const src = [...f.miners.map((m, k) => m.item === x.item && { nid: 'm' + k, tag: 'M' + (k + 1), rate: m.rate }), ...makers(x.item, s).map(p => ({ nid: 's' + p.n, tag: '#' + p.n, rate: p.out.find(o => o.item === x.item).rate })), ...f.ins.filter(i => i.item === x.item).map(i => ({ letter: i.letter, rate: i.rate }))].filter(Boolean), tot = src.reduce((a, b) => a + b.rate, 0); if (!(tot > EPS)) return;
      src.forEach(p => { const from = p.nid ? of[p.nid] : null, rate = x.rate * p.rate / tot; if (from === me) return;
        put(L[me].ins, x.item + '|' + (from || 'Fab ' + p.letter), { item: x.item, name: x.name, rate, from, letter: p.letter || null }); const e = L[me].ins.find(q => q.key === x.item + '|' + (from || 'Fab ' + p.letter)); if (p.tag) (e.src = e.src || new Set()).add(p.tag); (e.users = e.users || new Set()).add('s' + s.n);
        if (from) put(L[from].outs, x.item + '|' + me, { item: x.item, name: x.name, rate, to: me }); }); }); });
    return Object.keys(TITLES).concat('tek').map(k => L[k]).filter(Boolean).map(l => (l.ins.forEach(i => { i.src = [...(i.src || [])]; i.users = [...i.users]; }), l));
  }
  const api = { split, TITLES, OF };
  g.SFCore = g.SFCore || {}; g.SFCore.lines = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
