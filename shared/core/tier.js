// Tier profili: oyuncunun Tier'ında açık olan lojistik sınırları (bant Mk, boru Mk, madenci Mk; kilit açılışı Docs şematiklerinden, guide.unlockOf)
// ve planın o Tier'da kurulamayan tarif/makinelerinin denetimi. Denetim gizlice alternatif seçmez: kurulamayanı açıkça listeler.
(function (g) {
  const G = g.SFCore && g.SFCore.guide || require('./guide.js'), D = g.SFData || require('../data/gamedata.js');
  const PROFILES = [{ id: 'early', tier: 2, label: 'Erken oyun (Tier 2)' }, { id: 'mid', tier: 5, label: 'Orta oyun (Tier 5)' }, { id: 'late', tier: 9, label: 'Geç oyun (Tier 9)' }];
  const open = (id, tier) => { const t = G.unlockOf(G.bRec(id)).tier; return t != null && t <= tier; };
  // En yüksek açık Mk: bant ve madenci Mk1-6/1-3, boru Mk1-2. Açık olan yoksa 0.
  function limits(tier) {
    const top = (ids) => ids.reduce((best, id, k) => (open(id, tier) ? { mk: k + 1, id } : best), { mk: 0, id: null });
    const belt = top(['Build_ConveyorBeltMk1_C', 'Build_ConveyorBeltMk2_C', 'Build_ConveyorBeltMk3_C', 'Build_ConveyorBeltMk4_C', 'Build_ConveyorBeltMk5_C', 'Build_ConveyorBeltMk6_C']),
      pipe = top(['Build_Pipeline_C', 'Build_PipelineMK2_C']), miner = top(['Build_MinerMk1_C', 'Build_MinerMk2_C', 'Build_MinerMk3_C']);
    return { tier, beltMk: belt.mk, beltPerMin: belt.id ? D.machines[belt.id].perMin : 0, pipeMk: pipe.mk, pipePerMin: D.machines[pipe.id || 'Build_Pipeline_C'].perMin, // boru hiç açık değilse hesap yine Mk1 hızıyla yürür, denetim uyarır
       minerMk: Math.max(1, miner.mk) };
  }
  // Plan satırlarından o Tier'da kurulamayanlar: makine (bina tarifi açık değil), standart tarif (şematiği daha yüksek Tier), alternatif (girdi ya da makine daha yüksek Tier / hiç açılmıyor).
  function audit(plan, tier) {
    const out = [], seen = new Set(), add = (key, text) => { if (!seen.has(key)) { seen.add(key); out.push(text); } };
    plan.rows.forEach(r => {
      const mu = G.unlockOf(G.bRec(r.machine || '')), mn = r.machineName || r.machine;
      if (r.machine && mu.tier != null && mu.tier > tier) add('m' + r.machine, `${mn} Tier ${mu.tier}'de açılır (profil Tier ${tier}); ${r.name} bu Tier'da kurulamaz.`);
      if (r.alt) { const a = G.altTier(r.id); if (!a.ok) add('r' + r.id, `${r.name}: alternatif tarif hiçbir yerde açılmıyor görünüyor.`); else if (a.buildTier > tier) add('r' + r.id, `${r.name} alternatifi Tier ${a.buildTier}'den önce kurulamaz (Tier ${tier} profilinde).`); }
      else { const u = G.unlockOf(r.id); if (u.tier != null && u.tier > tier) add('r' + r.id, `${r.name} tarifi Tier ${u.tier}'de açılır (profil Tier ${tier}).`); }
    });
    const fl = i => D.items[i] && D.items[i].f !== 'Solid', lim = limits(tier);
    if (!lim.pipeMk && (plan.raw.some(r => fl(r.item)) || plan.rows.some(r => r.inputs && r.inputs.some(x => fl(x.item))))) add('pipe', `Boru hattı Tier ${G.unlockOf('Recipe_Pipeline_C').tier}'te açılır (profil Tier ${tier}); sıvı/gaz taşıyan adımlar bu Tier'da kurulamaz.`);
    return out;
  }
  const api = { PROFILES, limits, audit };
  g.SFCore = g.SFCore || {}; g.SFCore.tier = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
