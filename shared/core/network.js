// Bant/boru bağlantı grafiği (save'den): her üretim makinesinin giriş/çıkış portlarını izler. Saf fonksiyon, oyun verisi (SFData) gerekmez.
// Bir port `mConnectedComponent` taşıyorsa bağlıdır. Bant/asansör/ayırıcı/birleştirici/boru ve vanalar "geçiş" sayılır, makine ve diğer binalar uçtur.
// SINIR: eşya bant üzerinde hangi karışımla akar bilinmez; ayırıcı/birleştirici mantığı (öncelik, akıllı ayırıcı süzgeci) yorumlanmaz,
// bağlı tüm yollar "ulaşılabilir" sayılır. Hız yalnız portun bağlı olduğu İLK banttan/borudan okunur.
(function (g) {
  const BELT = [60, 120, 270, 480, 780, 1200];
  const tail = p => p.slice(p.lastIndexOf('.') + 1), owner = p => p.slice(0, p.lastIndexOf('.'));
  const typeOf = o => (o && o.typePath ? tail(o.typePath) : '');
  const PASS = /Conveyor(Belt|Lift|Attachment)|Pipeline|Valve|PipeSupport|UndergroundBelt/;
  const speed = t => { const m = /Conveyor(?:Belt|Lift)Mk(\d)/.exec(t); if (m) return BELT[+m[1] - 1]; if (/Pipeline/.test(t)) return /MK2/i.test(t) ? 600 : 300; return null; };
  const isConn = o => o && /FGFactoryConnectionComponent|FGPipeConnectionComponent|FGPipeConnectionFactory/.test(o.typePath || '');

  // machines: [{ name: instanceName, ...}] sırası korunur; dönüş: her makine için { item:{in:[],out:[]}, fluid:{in:[],out:[]} }
  function build(byName, machines) {
    const idx = new Map(machines.map((m, i) => [m.name, i]));
    const peer = c => { const o = byName.get(c), p = o && o.properties && o.properties.mConnectedComponent; return p && p.value && p.value.pathName ? p.value.pathName : null; };
    const connsOf = ownerPath => { const o = byName.get(ownerPath); return o && o.components ? o.components.map(c => c.pathName).filter(n => isConn(byName.get(n))) : []; };
    // c'den başla; want 'Output' = üretici ara, 'Input' = tüketici ara
    function trace(c, want) {
      const p0 = peer(c), res = { connected: !!p0, machines: new Set(), ext: new Set(), beltMax: null };
      if (!p0) return res;
      const seen = new Set([c]), stack = [p0]; let first = true;
      while (stack.length) {
        const a = stack.pop(); if (seen.has(a)) continue; seen.add(a);
        const ow = owner(a), o = byName.get(ow), t = typeOf(o);
        if (first) { res.beltMax = speed(t); first = false; }
        if (idx.has(ow)) { if (tail(a).includes(want)) res.machines.add(idx.get(ow)); continue; }
        if (PASS.test(t)) { for (const k of connsOf(ow)) if (k !== a) { const q = peer(k); if (q) stack.push(q); } continue; }
        if (o) res.ext.add(t.replace(/^Build_|_C$/g, ''));
      }
      return res;
    }
    return machines.map(m => {
      const out = { item: { in: [], out: [] }, fluid: { in: [], out: [] } };
      for (const c of connsOf(m.name)) {
        const n = tail(c), fl = /Pipe/.test(typeOf(byName.get(c))), isIn = /Input/.test(n), isOut = /Output/.test(n);
        if (!isIn && !isOut) continue;
        const r = trace(c, isIn ? 'Output' : 'Input');
        (out[fl ? 'fluid' : 'item'][isIn ? 'in' : 'out']).push({ connected: r.connected, from: [...r.machines], ext: [...r.ext], beltMax: r.beltMax });
      }
      return out;
    });
  }
  const api = { build };
  g.SFCore = g.SFCore || {}; g.SFCore.network = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
