// Ortak giriş vakaları. Her vaka iki eski motora da aynı anlamda uygulanır.
// ap: Oto-Pilot state alanları, ck: Kokpit girdileri.
const allZeroAp = {};
const tgt = o => o;
module.exports = [
  { id: 'default-endgame-2', note: '4 oyun sonu ürünü 2/dk, META',
    ap: { targets: tgt({ 'Ballistic Warp Drive': 2, 'AI Expansion Server': 2, 'Biochemical Sculptor': 2, 'Nuclear Pasta': 2 }), recipeStrategy: 'META' },
    ck: { targets: { 'Ballistic Warp Drive': 2, 'AI Expansion Server': 2, 'Biochemical Sculptor': 2, 'Nuclear Pasta': 2 }, recipeMode: 'meta' } },
  { id: 'default-endgame-2-std', note: 'aynı hedefler, STD tarifler',
    ap: { targets: { 'Ballistic Warp Drive': 2, 'AI Expansion Server': 2, 'Biochemical Sculptor': 2, 'Nuclear Pasta': 2 }, recipeStrategy: 'STD' },
    ck: { targets: { 'Ballistic Warp Drive': 2, 'AI Expansion Server': 2, 'Biochemical Sculptor': 2, 'Nuclear Pasta': 2 }, recipeMode: 'std' } },
  { id: 'iron-rod-2', note: 'tek ürün, küçük hedef',
    ap: { targets: { 'Iron Rod': 2 }, recipeStrategy: 'STD' }, ck: { targets: { 'Iron Rod': 2 }, recipeMode: 'std' } },
  { id: 'iron-rod-100-std', note: 'tek ürün, tam sayı olmayan makine sayısı',
    ap: { targets: { 'Iron Rod': 100 }, recipeStrategy: 'STD' }, ck: { targets: { 'Iron Rod': 100 }, recipeMode: 'std' } },
  { id: 'multi-shared-intermediates', note: 'çoklu hedef, ortak ara ürünler',
    ap: { targets: { 'Iron Rod': 30, 'Computer': 10, 'Motor': 15, 'Heavy Modular Frame': 5 }, recipeStrategy: 'STD' },
    ck: { targets: { 'Iron Rod': 30, 'Computer': 10, 'Motor': 15, 'Heavy Modular Frame': 5 }, recipeMode: 'std' } },
  { id: 'multi-shared-intermediates-meta', note: 'aynı hedefler, META',
    ap: { targets: { 'Iron Rod': 30, 'Computer': 10, 'Motor': 15, 'Heavy Modular Frame': 5 }, recipeStrategy: 'META' },
    ck: { targets: { 'Iron Rod': 30, 'Computer': 10, 'Motor': 15, 'Heavy Modular Frame': 5 }, recipeMode: 'meta' } },
  { id: 'huge-target', note: 'yüksek hedef',
    ap: { targets: { 'Computer': 600 }, recipeStrategy: 'STD' }, ck: { targets: { 'Computer': 600 }, recipeMode: 'std' } }
];
