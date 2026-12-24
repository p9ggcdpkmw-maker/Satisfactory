// Üretim hatları: büyük bir fabrikayı (merkez) kendi içinde demir, çelik, bakır, elektronik... hatlarına ayırır. Her adım tam bir hattadır; hatlar arası geçiş `ins`/`outs` ile verilir.
// Hat, adımın ilk çıktısına göre seçilir; tabloda olmayan eşya en büyük girdisinin hattına yazılır. Durum: calculated (yalnız gruplama, plan sayıları değişmez).
(function (g) {
  const WATER = 'Desc_Water_C', EPS = 1e-6, SMALL = 10; // bu kadar adımı olan fabrika zaten okunur, bölünmez
  const TITLES = { demir: 'Demir', celik: 'Çelik ve beton', bakir: 'Bakır, tel ve kablo', aluminyum: 'Alüminyum', elektronik: 'Caterium ve elektronik', kuvars: 'Kuvars ve radyo', petrol: 'Petrol, plastik ve kauçuk', kimya: 'Kimya ve pil', paketleme: 'Paketli sıvılar', motor: 'Motor ve soğutma', sam: 'SAM ve Ficsite', kuantum: 'Kuantum', nukleer: 'Nükleer', asansor: 'Uzay Asansörü parçaları', cephane: 'Cephane ve ekipman', biyo: 'Biyokütle ve canlı', diger: 'Diğer', maden: 'Santral için maden, su ve gaz' };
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
  // f: chain.build().factories[i] -> [{ id, title, steps, miners: [madenci sırası], ins: [{ item, name, rate, from, letter, src, back }], outs: [{ item, name, rate, to, n }], flow: [{ a, b, item, rate, back }], machines, powerMW }]
  // flow: hattın içindeki bütün akışlar; a: 's5' adım, 'm0' madenci, 'x0' ins[0]; b: adım.
  // tierOf(adım) verilirse hatlar Tier'a göre de bölünür (id 'celik:5'): her parça tek seferde kurulan iştir.
  // own(ham madde) -> Tier verirse o madenci kendi işine ('maden:8') ayrılır: santralin yakıtı ve suyu, aynı fabrikanın makinelerini beklemeden kurulur.
  // back (loops) verilirse geri dönen sıvı yalnız bağlandığı girişe gider ve o kadarı taze sıvıdan düşülür (ins[].back, outs[].n: veren adım).
  function split(f, tierOf, own, back) {
    const needs = s => [...s.in, ...(s.water > EPS ? [{ item: WATER, name: 'Su', rate: s.water }] : [])], single = f.steps.length <= SMALL, of = {};
    const makers = (it, self) => f.steps.filter(s => s !== self && s.out.some(o => o.item === it));
    f.steps.forEach(s => { of['s' + s.n] = single ? 'tek' : OF[(s.out[0] || {}).item]; });
    f.steps.forEach(s => { if (of['s' + s.n]) return; const big = s.in.slice().sort((a, b) => b.rate - a.rate).map(x => OF[x.item] || (makers(x.item, s).map(p => of['s' + p.n]).find(Boolean))).find(Boolean); of['s' + s.n] = big || 'diger'; });
    if (tierOf) f.steps.forEach(s => { of['s' + s.n] += ':' + tierOf(s); }); const tOf = id => +(id.split(':')[1] || 0);
    // Madenci, ham maddesini en çok kullanan hatta durur (Tier'lı bölmede önce en erken Tier); öbür hatlar oradan alır.
    f.miners.forEach((m, k) => { const w = own && own(m.item); if (w) { of['m' + k] = 'maden:' + w; return; } const u = {}; f.steps.forEach(s => needs(s).forEach(x => { if (x.item === m.item) u[of['s' + s.n]] = (u[of['s' + s.n]] || 0) + x.rate; })); of['m' + k] = (Object.entries(u).sort((a, b) => tOf(a[0]) - tOf(b[0]) || b[1] - a[1])[0] || [single ? 'tek' : OF[m.item] || 'diger'])[0]; });
    const L = {}, line = id => L[id] || (L[id] = { id, title: TITLES[id.split(':')[0]] || null, steps: [], miners: [], ins: [], outs: [], flow: [], machines: 0, powerMW: 0 });
    f.miners.forEach((m, k) => { const l = line(of['m' + k]); l.miners.push(k); l.machines += m.count; l.powerMW += m.powerMW || 0; });
    f.steps.forEach(s => { const l = line(of['s' + s.n]); l.steps.push(s); l.machines += s.count; l.powerMW += s.powerMW; });
    const put = (a, key, o) => { const e = a.find(x => x.key === key); if (e) e.rate += o.rate; else a.push(Object.assign({ key }, o)); };
    const ret = (key, s, it) => (back || []).filter(b => b[key] === s.n && b.item === it), rates = a => a.reduce((x, y) => x + y.rate, 0);
    // Bir girdinin kaynakları (madenci, adım, başka fabrika) verdikleri miktar oranında paylaşılır.
    f.steps.forEach(s => { const me = of['s' + s.n]; needs(s).forEach(x => { const bk = ret('to', s, x.item), left = x.rate - rates(bk);
      const src = [...f.miners.map((m, k) => m.item === x.item && { nid: 'm' + k, tag: 'M' + (k + 1), rate: m.rate }), ...makers(x.item, s).map(p => ({ nid: 's' + p.n, tag: '#' + p.n, rate: p.out.find(o => o.item === x.item).rate - rates(ret('from', p, x.item)) })), ...f.ins.filter(i => i.item === x.item).map(i => ({ letter: i.letter, rate: i.rate }))].filter(p => p && p.rate > EPS), tot = rates(src);
      [...src.map(p => Object.assign(p, { q: left * p.rate / tot })), ...bk.map(b => ({ nid: 's' + b.from, tag: '#' + b.from, rate: b.rate, q: b.rate, n: b.from }))].forEach(p => { if (!(p.q > EPS)) return; const from = p.nid ? of[p.nid] : null, bck = p.n != null, L1 = L[me], go = a => put(L1.flow, a + '|s' + s.n + '|' + x.item, { a, b: 's' + s.n, item: x.item, rate: p.q, back: bck });
        if (from === me) return go(p.nid); const key = x.item + '|' + (from || 'Fab ' + p.letter) + (bck ? '|' + p.n : '');
        put(L1.ins, key, { item: x.item, name: x.name, rate: p.q, from, letter: p.letter || null, back: bck }); const k = L1.ins.findIndex(q => q.key === key), e = L1.ins[k]; if (p.tag) (e.src = e.src || new Set()).add(p.tag); go('x' + k);
        if (from) put(L[from].outs, x.item + '|' + me + (bck ? '|' + p.n : ''), { item: x.item, name: x.name, rate: p.q, to: me, n: bck ? p.n : null }); }); }); });
    const ord = Object.keys(TITLES), rank = id => ord.indexOf(id.split(':')[0]); return Object.values(L).sort((a, b) => tOf(a.id) - tOf(b.id) || rank(a.id) - rank(b.id)).map(l => (l.ins.forEach(i => { i.src = [...(i.src || [])]; }), l));
  }
  // Kurulum sırası: bir adım, kendi tarifi + makinesi açılmadan VE girdileri üretilebilir olmadan kurulamaz (birden çok üretici varsa en erken olanı sayılır).
  // Dönen: tier['A5'] = Fab A #5'in en erken Tier'ı; byFac.A = Tier'lı split() parçaları sırayla. Aynı Tier'da, girdisi o Tier'daki başka hattan gelen hat sonra. Madenci Mk'sı sayılmaz (Mk.1 ile başlanabilir);
  // kuyu, petrol ve su çıkarıcısı sayılır: azot isteyen adım, azot kuyusu açılmadan (Tier 8) kurulamaz.
  // plants (chain grid.plants) verilirse santralin yaktığı ham madde ve suyu kendi işine ayrılır, asıl (en güçlü) santralin yakıt zinciri de Tier'ında en öne gelir. main = asıl santral, mainTier = Tier'ı, fuel = zincirindeki adımlar ve ham maddeler. back = loops().
  const guide = () => g.SFCore && g.SFCore.guide || require('./guide.js'), DATA = () => g.SFData || require('../data/gamedata.js'), openAt = id => { const t = guide().unlockOf(guide().bRec(id)).tier; return t == null ? 99 : t; }, openTier = id => (/^Build_MinerMk/.test(id || '') ? 0 : guide().unlockOf(guide().bRec(id || '')).tier || 0), PURITY = { impure: 0.5, normal: 1, pure: 2 };
  const sum = (a, f) => a.reduce((x, y) => x + f(y), 0), plantMW = p => p.count * p.clock * DATA().machines[p.gen].gen.mw, solid = i => (DATA().items[i] || {}).f === 'Solid';
  const madeAt = (item, facs, tier) => { const a = facs.flatMap(f => f.steps.filter(s => s.out.some(o => o.item === item)).map(s => tier[f.letter + s.n])); return a.length ? Math.min(...a) : 0; };
  // Santral, kendisi açılmış ve yakıtı üretilebilir olduğu Tier'da kurulur; yakıt istemeyen güç artırıcı, yapım malzemesi üretilebildiğinde.
  const plantTier = (p, facs, tier) => Math.max(openTier(p.gen), ...(p.fuel ? [p.fuel] : (DATA().machines[p.gen].cost || []).map(c => c[0])).map(i => madeAt(i, facs, tier)));
  function stages(facs, plants) {
    const G = guide(), all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, s }))), by = {}, uses = {}, tier = {}, dig = {};
    facs.forEach(f => f.miners.forEach(m => { dig[m.item] = openTier(m.extractorId); }));
    all.forEach(x => { x.s.in.forEach(i => (uses[i.item] = uses[i.item] || []).push(x.k)); x.s.out.forEach(o => (by[o.item] = by[o.item] || []).push(x.k)); tier[x.k] = Math.max(openTier(x.s.machineId), (x.s.alt ? G.altTier(x.s.id).buildTier : G.unlockOf(x.s.id).tier) || 0, x.s.water > EPS ? dig[WATER] || 0 : 0); });
    const first = (map, i) => { const a = (map[i] || []).map(k => tier[k]).concat(map === by && dig[i] != null ? [dig[i]] : []); return a.length ? Math.min(...a) : 0; };
    // supplyMW: nükleer santral (yalnız ek plan) atığını harcayan adımdan önce kurulmaz, yoksa atık birikir
    for (let ch = true; ch;) { ch = false; all.forEach(x => { const t = Math.max(tier[x.k], ...x.s.in.map(i => first(by, i.item)), ...(x.s.supplyMW ? x.s.out.map(o => first(uses, o.item)) : [])); if (t > tier[x.k]) { tier[x.k] = t; ch = true; } }); }
    const burn = (plants || []).filter(p => p.fuel), main = burn.slice().sort((a, b) => plantMW(b) - plantMW(a))[0] || null, mainTier = main ? plantTier(main, facs, tier) : null, fuel = { steps: new Set(), raws: new Set() }, own = {};
    if (main) for (let q = [main.fuel]; q.length;) { const i = q.pop(); if (dig[i] != null) fuel.raws.add(i); (by[i] || []).forEach(k => { if (fuel.steps.has(k)) return; fuel.steps.add(k); q.push(...all.find(x => x.k === k).s.in.map(y => y.item)); }); }
    fuel.raws.forEach(i => { if (mainTier > 0 && dig[i] === mainTier) own[i] = mainTier; });
    burn.forEach(p => { if (dig[p.fuel] == null) return; const t = plantTier(p, facs, tier); [p.fuel, ...(p.water > EPS ? [WATER] : [])].forEach(i => { if (dig[i] != null) own[i] = Math.min(own[i] || 99, t); }); }); const back = loops(facs, tier);
    const lead = (f, l) => /^maden:/.test(l.id) || (main && l.tier === mainTier && l.steps.some(s => fuel.steps.has(f.letter + s.n)));
    const byFac = {}; facs.forEach(f => { const left = split(f, s => tier[f.letter + s.n], i => own[i], back.filter(b => b.letter === f.letter)).map(l => Object.assign(l, { tier: +(l.id.split(':')[1] || 0), title: /^maden:/.test(l.id) ? 'Santral için ' + l.miners.map(k => f.miners[k].name.replace(/ \(.*\)$/, '')).join(' ve ') : l.title || f.name })), out = byFac[f.letter] = [];
      while (left.length) { const t = left[0].tier, n = left.map(x => x.tier > t ? Infinity : x.ins.filter(i => !i.back && left.some(y => y.id === i.from && y.tier === t)).length - (lead(f, x) ? 1e3 : 0)); out.push(left.splice(n.indexOf(Math.min(...n)), 1)[0]); } });
    return { tier, byFac, main, mainTier, fuel, back };
  }
  // Güç sırası. Asıl santral geç açılır; yakıt zinciri kurulana dek yalnız küçük santraller (kömür) vardır. Ondan önce kurulan her adım yalnız o günkü işe (kendi Depot payı + kurulu adımların girdisi) yetecek adet ve hızda kurulursa küçük santraller yeter.
  // o: { targets: { eşya: /dk }, peak: adım -> tepe/ortalama güç, installed: kayıttaki santral gücü (MW), extra: tren gibi ek yük (MW), minerClock: en yüksek madenci hızı }
  // Dönen: tier = asıl santralin Tier'ı (0: kurulu güç zaten yeter, her şey baştan asıl hızında kurulur), first['A1'] = { n, clock } (o güne dek adet ve hız; null: iş yok), raw[ham madde] = o günkü ihtiyaç /dk, need[t] / have[t] = Tier t bitince gereken en yüksek / kurulu güç (MW),
  // fed[t] = Tier t'de yakıtı gelen ham madde (kömür) santrali sayısı: madencinin tek çıkışına o gün açık en hızlı bant takılır (Tier 3'te Mk.2, 120/dk). Asıl santralden önceki Tier'larda need ve have o günkü Miner ve bantla hesaplanır.
  // full = hepsi baştan asıl hızında kurulsaydı asıl santralden hemen önce gerekecek güç, start = { frac, plants, needMW }: yakıt zincirini ilk çalıştırma hızı ve onun beslediği santraller. Durum: calculated.
  function ramp(facs, S, plants, o) {
    o = o || {}; const M = DATA().machines, T = S.main ? S.mainTier : 0, tg = o.targets || {}, pk = o.peak || (() => 1), miners = facs.flatMap(f => f.miners), all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, s, t: S.tier[f.letter + s.n], mw: s.powerMW * pk(s) }))), on = all.filter(x => x.t < T), gens = plants.map(p => ({ p, t: plantTier(p, facs, S.tier) }));
    // Tier t bitince kurulu adımların ve santrallerin çektiği eşya ve su; f: adım -> çalışma payı
    const useAt = (t, f, run) => { const n = {}, add = (i, v) => { n[i] = (n[i] || 0) + v; }; gens.filter(x => x.p.fuel && x.t <= t).forEach(({ p }) => { const k = run ? run(p, t) : 1; add(p.fuel, p.rate * k); add(WATER, (p.water || 0) * k); }); all.filter(x => x.t <= t).forEach(x => { x.s.in.forEach(i => add(i.item, i.rate * f(x))); add(WATER, (x.s.water || 0) * f(x)); }); return n; };
    const d = {}, duty = x => d[x.k], madeOf = f => { const n = {}; on.forEach(x => x.s.out.forEach(q => { n[q.item] = (n[q.item] || 0) + q.rate * f(x); })); return n; }, cap = madeOf(() => 1), full = useAt(T - 1, () => 1), dug = new Set(miners.map(m => m.item)); on.forEach(x => { d[x.k] = 0; });
    // Sıvı fazlası Sink'e gidemez: onu harcayan adım en az üretildiği kadar çalışır (Silica için çalışan Alumina Solution, Aluminum Scrap'i de çalıştırır).
    for (let ch = true, it = 0; ch && it < 1e3; it++) { ch = false; const n = useAt(T - 1, duty), m = madeOf(duty); on.forEach(x => { const v = Math.min(1, Math.max(0, ...x.s.out.map(q => ((n[q.item] || 0) + (tg[q.item] || 0)) / cap[q.item]), ...x.s.in.map(i => (solid(i.item) || dug.has(i.item) || !((m[i.item] || 0) > n[i.item] + EPS) ? 0 : d[x.k] + (m[i.item] - n[i.item]) / full[i.item])))); if (v > d[x.k] + 1e-11) { d[x.k] = v; ch = true; } }); } // döngüde (Recycled Rubber/Plastic) erken durma, her turda biriken açık bırakırdı
    const first = {}, mw1 = {}; on.forEach(x => { const s = x.s, e = M[s.machineId].exp || 1.321929, tail = s.count > s.full ? s.clockLast * s.clock : 0, q = (s.full * s.clock + tail) * d[x.k]; mw1[x.k] = 0; if (!(q > EPS)) { first[x.k] = null; return; }
      const n = Math.max(1, Math.ceil(q / s.clock - 1e-9)), clock = Math.max(0.01, q / n); first[x.k] = { n, clock }; mw1[x.k] = x.mw * n * Math.pow(clock, e) / (s.full * Math.pow(s.clock, e) + Math.pow(tail, e)); });
    // Madenciler: ihtiyaca yeten kadar bina (asıl hızında); Sink fabrikanın ilk adımıyla (Tier 2'den itibaren)
    const dig = n => sum(miners, m => (m.powerMW && m.rate > EPS ? m.powerMW * Math.min(1, Math.ceil((n[m.item] || 0) / m.rate * m.count - 1e-6) / m.count) : 0)), sinks = t => sum(facs, f => (f.sink && t >= 2 && f.steps.some(s => S.tier[f.letter + s.n] <= t) ? f.sink.powerMW : 0)), need = [], have = [], fed = [];
    // Tier t'nin donanımı: açık olanların en hızlısı; spots: ham maddenin düğümleri, %100 hızda ve en çok kaç /dk verir
    const best = (re, rate, t) => Object.keys(M).filter(k => re.test(k) && openAt(k) <= t).map(k => M[k]).sort((a, b) => rate(b) - rate(a))[0], spots = (m, t) => { const belt = best(/^Build_ConveyorBeltMk/, x => x.perMin, t).perMin, d = best(/^Build_MinerMk/, x => x.ex.perMin, t); return (solid(m.item) && m.where || []).map(w => { const full = d.ex.perMin * (PURITY[w.purity] || 1); return { d, full, max: Math.min(belt, full * (o.minerClock || 2.5)) }; }).sort((a, b) => b.full - a.full); };
    const run = (p, t) => { const s = t < T ? miners.filter(m => m.item === p.fuel).flatMap(m => spots(m, t)) : []; return s.length ? Math.min(p.count, Math.max(0, Math.floor((sum(s, x => x.max) - (useAt(t, duty, () => 0)[p.fuel] || 0)) / (p.rate / p.count) + 1e-9))) / p.count : 1; };
    const digNow = (n, t) => sum(miners, m => { const s = spots(m, t); if (!s.length) return dig({ [m.item]: n[m.item] }); return sum(s, x => { const v = Math.min(n[m.item] || 0, x.max); n[m.item] -= v; return v > EPS ? x.d.mw * Math.pow(v / x.full, x.d.exp || 1.321929) : 0; }); });
    for (let t = 0; t <= 9; t++) { const up = gens.filter(x => x.t <= t), b = up.map(x => M[x.p.gen].boost && { n: x.p.count, b: M[x.p.gen].boost }).filter(Boolean);
      have[t] = (sum(up.filter(x => x.p.fuel), x => plantMW(x.p) * run(x.p, t)) + sum(all.filter(x => x.t <= t), x => x.s.supplyMW || 0) + (o.installed || 0) + sum(b, x => x.n * x.b.mw)) * (1 + sum(b, x => x.n * x.b.pct)); fed[t] = Math.round(sum(up.filter(x => solid(x.p.fuel)), x => x.p.count * run(x.p, t)));
      need[t] = t < T ? sum(all.filter(x => x.t <= t), x => mw1[x.k]) + digNow(useAt(t, duty, run), t) + sinks(t) : sum(all.filter(x => x.t <= t), x => x.mw) + dig(useAt(t, () => 1)) + sinks(t) + (o.extra || 0); }
    const all1 = T > 0 ? sum(on, x => x.mw) + dig(full) + sinks(T - 1) : 0; if (T > 0 && all1 <= have[T - 1]) return ramp(facs, Object.assign({}, S, { main: null }), plants, o); // kurulu güç (save) hepsine yetiyor: azaltmaya gerek yok
    const raw = T > 0 ? useAt(T - 1, duty) : {}, base = sum(on, x => mw1[x.k]) + dig(raw) + sinks(T - 1); let start = null; // base: madenciler Mk.3'e yükseltilmiş sayılır
    if (T > 0) { const chain = f => sum(all.filter(x => S.fuel.steps.has(x.k)), x => Math.max(0, x.mw * f - (mw1[x.k] || 0))) + sum(miners.filter(m => S.fuel.raws.has(m.item)), m => (m.powerMW || 0) * Math.max(0, f - (raw[m.item] || 0) / m.rate)), frac = [1, 0.5, 0.25, 0.1].find(f => base + chain(f) <= have[T - 1]); if (frac) start = { frac, plants: Math.max(1, Math.floor(frac * S.main.count)), needMW: base + chain(frac) }; }
    return { tier: T, first, raw, need, have, fed, full: all1, start };
  }
  // Sıvı yan ürün geri dönüyorsa (Aluminum Scrap'in suyu), taze sıvı boruyu doldurursa yan ürünü veren makine durur. Çözüm: yan ürün tek bir adımın girişine bağlanır, o girişin taze borusu Valve ile kalan kadara sınırlanır.
  // Seçilen adım, yan ürünün hepsini alabilen ve ondan geç kurulmayan adımdır: önce yan ürünü verenin girdisini yapan (Alumina Solution), yoksa en çok çeken. tier: stages().tier
  // Dönen: [{ letter, item, rate, from, to, take, fresh }]: from, to adım numarası; take: o girişe dönen toplam, fresh: Valve ayarı (ikisi de tam hızda).
  function loops(facs, tier) {
    return facs.flatMap(f => { const T = s => (tier ? tier[f.letter + s.n] : 0), got = {}, key = (s, i) => s.n + '|' + i, useOf = (s, i) => (i === WATER ? s.water || 0 : (s.in.find(x => x.item === i) || { rate: 0 }).rate), out = [];
      f.steps.forEach(s => [...s.out.slice(1).filter(q => !solid(q.item)), ...(s.waterOut > EPS ? [{ item: WATER, rate: s.waterOut }] : [])].forEach(q => { if (!f.miners.some(m => m.item === q.item) && !f.steps.some(x => x.out[0].item === q.item)) return; // başka kaynağı yoksa dolduracak taze sıvı da yok
        const c = f.steps.filter(x => T(x) <= T(s) && useOf(x, q.item) - (got[key(x, q.item)] || 0) >= q.rate - EPS), near = x => (x === s ? 2 : x.out.some(o => s.in.some(i => i.item === o.item)) ? 1 : 0), to = c.sort((a, b) => near(b) - near(a) || useOf(b, q.item) - useOf(a, q.item))[0]; if (!to) return;
        got[key(to, q.item)] = (got[key(to, q.item)] || 0) + q.rate; out.push({ letter: f.letter, item: q.item, rate: q.rate, from: s.n, to: to.n, use: useOf(to, q.item) }); }));
      return out.map(x => ({ letter: x.letter, item: x.item, rate: x.rate, from: x.from, to: x.to, take: got[x.to + '|' + x.item], fresh: x.use - got[x.to + '|' + x.item] })); });
  }
  // Birbirini besleyen adımlar (Recycled Rubber, Recycled Plastic) ham maddeden kendi kendine başlayamaz: ilk çalıştırmada elle bir miktar konur ve döngüye giden hat hep önce beslenir (dışarı eşit bölünürse döngü söner; zaman benzetimiyle görüldü).
  // Dönen: [{ item, into: 'B5', steps: ['B4', 'B5'], recipe }]; into: elle konacak makine, recipe: tohumu ham maddeden yapan standart tarif (yoksa null). Az sayıda tohum: her turda takılan adımların en çoğunu açan katı eşya.
  function seeds(facs) {
    const all = facs.flatMap(f => f.steps.map(s => ({ k: f.letter + s.n, i: s.in.map(x => x.item), o: s.out.map(x => x.item) }))), raw = [WATER, ...facs.flatMap(f => f.miners.map(m => m.item))], out = [];
    const open = extra => { const ok = new Set(raw.concat(extra)); for (let ch = true; ch;) { ch = false; all.forEach(x => { if (x.i.every(i => ok.has(i))) x.o.forEach(o => { if (!ok.has(o)) { ok.add(o); ch = true; } }); }); } return ok; };
    const reach = (a, b) => { const seen = new Set([a]), q = [a]; while (q.length) { const x = q.pop(); all.forEach(y => { if (!seen.has(y) && y.i.some(i => x.o.includes(i))) { seen.add(y); q.push(y); } }); } return seen.has(b); };
    for (;;) { const ok = open(out.map(x => x.item)), stuck = all.filter(x => !x.i.every(i => ok.has(i))), made = new Set(all.flatMap(x => x.o)), c = [...new Set(stuck.flatMap(x => x.i))].filter(i => !ok.has(i) && made.has(i) && solid(i)); if (!c.length) break;
      const item = c.map(i => [i, open(out.map(x => x.item).concat(i)).size]).sort((a, b) => b[1] - a[1])[0][0], ring = all.filter(x => x.o.includes(item)).flatMap(m => all.filter(x => reach(m, x) && reach(x, m))), std = DATA().recipes.find(r => !r.alt && r.o[0][0] === item && r.i.every(([i]) => raw.includes(i)));
      const now = open(out.map(x => x.item).concat(item)), into = ring.find(x => x.i.includes(item) && x.i.every(i => ok.has(i) || i === item)) || ring.find(x => x.i.includes(item) && x.i.every(i => now.has(i))); out.push({ item, into: into ? into.k : null, steps: [...new Set(ring.map(x => x.k))], recipe: std ? std.n : null }); }
    return out;
  }
  const api = { split, stages, ramp, loops, seeds, plantTier, TITLES, OF };
  g.SFCore = g.SFCore || {}; g.SFCore.lines = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
