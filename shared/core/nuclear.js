// Opsiyonel nükleer kompleks (ana fabrikalardan ayrı plan): Uranyum Yakıt Çubuğu yak -> Uranyum Atığı -> Non-fissile Uranyum + Plütonyum -> Plütonyum Yakıt Çubuğu.
// Atık çıkışı oyun Docs'tan (Build_GeneratorNuclear_C.mFuel[].mByproductAmount): Uranyum çubuğu başına 50 Uranyum Atığı, Plütonyum çubuğu başına 10 Plütonyum Atığı, Ficsonium çubuğu atıksız.
// Mod 'sink': Plütonyum çubukları AWESOME Sink'e gider (sıfır atık). Mod 'ficsonium': Plütonyum çubukları da yakılır, Plütonyum Atığı Ficsonium'a, Ficsonium çubuğuna çevrilip yakılır (atıksız, Sink'siz).
// Döngü kapalı formda çözülür (tarif sırası boyunca ilerler, sonsuz özyineleme yok): atık tüketimi doğrusal, hedef oran en çok 8 turda atık üretimine eşitlenir; tükenemeyen atık açıkça uyarılır.
(function (g) {
  const C = g.SFCore || {}, F = C.freedom || require('./freedom.js'), W = C.world || require('./world.js'), T = C.tier || require('./tier.js'), G = C.guide || require('./guide.js'), D = g.SFData || require('../data/gamedata.js');
  const GEN = 'Build_GeneratorNuclear_C', ROD = { u: 'Desc_NuclearFuelRod_C', p: 'Desc_PlutoniumFuelRod_C', f: 'Desc_FicsoniumFuelRod_C' }, WASTE = { u: 'Desc_NuclearWaste_C', p: 'Desc_PlutoniumWaste_C' }, WATER = 'Desc_Water_C';
  const PER_ROD = { u: 50, p: 10 }; // çubuk başına atık (Docs)
  const MODES = [{ id: 'off', label: 'Kapalı' }, { id: 'sink', label: 'Sink (sıfır atık)' }, { id: 'ficsonium', label: 'Ficsonium (Tier 9, Sink\'siz)' }];
  const fuel = k => D.genFuel.find(x => x.gen === GEN && x.fuel === ROD[k]), EPS = 1e-9;
  const used = (plan, item) => { const x = plan.fromStock.find(o => o.item === item); return x ? x.rate : 0; };

  function build(state, o) {
    o = Object.assign({ mode: 'sink', plants: 1 }, o); if (o.mode === 'off') return { ok: false, off: true };
    const gen = D.machines[GEN], gc = state.genClock || 1, n = Math.max(1, Math.floor(o.plants || 1)), fu = fuel('u'), fp = fuel('p'), ff = fuel('f'), fic = o.mode === 'ficsonium';
    const Ru = n * fu.perMin * gc, Wst = Ru * PER_ROD.u, tgt = r => { const Pw = r * PER_ROD.p, fr = Pw / 2, plants = Math.ceil(n + (fic ? r / (fp.perMin * gc) + fr / (ff.perMin * gc) : 0) - 1e-9), t = [{ item: ROD.u, rate: Ru }, { item: ROD.p, rate: r }]; if (fic) t.push({ item: ROD.f, rate: fr });
      const water = (n + (fic ? r / (fp.perMin * gc) + fr / (ff.perMin * gc) : 0)) * fu.water * gc; t.push({ item: WATER, rate: water }); return { t, Pw, fr, water, plants }; };
    const run = r => { W.setClaimed(o.claimed || []); try { return run0(r); } finally { W.setClaimed([]); } }, run0 = r => { const x = tgt(r), st = Object.assign({}, state, { targets: x.t, have: Object.assign({}, state.have, { [WASTE.u]: Wst }, fic ? { [WASTE.p]: x.Pw } : {}), fuelInPlan: false, maxFactories: 1, depotExtra: {}, sizing: null, exact: true }); return { x, res: F.compute(st), r }; };
    let r = Wst / 200, last = null, conv = false; // standart tarifte 200 atık / Plütonyum çubuğu
    for (let k = 0; k < 8; k++) {
      const c = run(r); if (!c.res.ok) { r *= 0.7; continue; }
      last = c; const u = used(c.res.plan, WASTE.u); if (u <= EPS) break; const ratio = Wst / u; if (Math.abs(ratio - 1) < 1e-3) { conv = true; break; } r *= ratio;
    }
    if (!last) return { ok: false, error: 'nükleer plan hesaplanamadı (hammadde/tarif kısıtı)' };
    const { x, res } = last, plan = res.plan, wu = used(plan, WASTE.u), wp = fic ? used(plan, WASTE.p) : 0, warn = [], tp = state.tierProfile;
    if (!conv) warn.push(`Atık döngüsü 8 turda tam kapanmadı: ${(Wst - wu).toFixed(2)}/dk Uranyum Atığı kullanılmıyor.`);
    if (Wst - wu > 1e-3 * Math.max(1, Wst)) warn.push(`${(Wst - wu).toFixed(2)}/dk Uranyum Atığı tüketilemiyor (açıkta kalır): plan bu atığı çubuğa çevirmiyor.`);
    if (fic && x.Pw - wp > 1e-3 * Math.max(1, x.Pw)) warn.push(`${(x.Pw - wp).toFixed(2)}/dk Plütonyum Atığı tüketilemiyor.`);
    if (tp != null) { const gu = G.unlockOf(G.bRec(GEN)).tier; if (gu != null && gu > tp) warn.push(`Nükleer santral Tier ${gu}'de açılır (profil Tier ${tp}).`); T.audit(plan, tp).forEach(m => warn.push(m)); }
    const short = (res.modules.modules || []).flatMap(m => m.extractors || []).filter(e => e.short > 1e-6);
    short.forEach(e => warn.push(`Kaynak çakışması: ${D.items[e.item] ? D.items[e.item].n : e.item} için ${e.short.toFixed(1)}/dk eksik; Güç, İnşaat/Depo ve Ana hedef daha yüksek öncelikli, bu düğümler kilitli (öncelik: 1 Güç, 2 İnşaat/Depo, 3 Ana hedef, 4 Nükleer).`));
    if (gen.sloops) warn.push('Veri tutarsız: santrale Somersloop yuvası görünüyor.'); // Docs: mCanChangeProductionBoost False, yuva 0
    const nU = n, nP = fic ? Math.ceil(last.r / (fp.perMin * gc) - 1e-9) : 0, nF = fic ? Math.ceil(x.fr / (ff.perMin * gc) - 1e-9) : 0;
    const mwGen = gen.gen.mw * gc * (Ru / (fu.perMin * gc) + (fic ? last.r / (fp.perMin * gc) + x.fr / (ff.perMin * gc) : 0)), mwUse = plan.totals.powerMW;
    return { ok: true, mode: o.mode, plan, res, conv, warnings: warn, rods: { uranium: Ru, plutonium: last.r, ficsonium: fic ? x.fr : 0 }, waste: { uranium: { made: Wst, used: wu }, plutonium: { made: x.Pw * (fic ? 1 : 0), used: wp } }, plants: { uranium: nU, plutonium: nP, ficsonium: nF, total: nU + nP + nF }, water: x.water, mwGen, mwUse, mwNet: mwGen - mwUse, sinkItems: fic ? [] : [ROD.p], status: 'calculated' };
  }
  const api = { MODES, GEN, ROD, WASTE, PER_ROD, build };
  g.SFCore = g.SFCore || {}; g.SFCore.nuclear = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
