// Harita simgeleri: kendi çizdiğimiz vektör şekiller (oyunun resmi ikonları DEĞİL).
// Gerçek oyun ikonları eklenirse REAL'e anahtar -> dosya yolu yazın (örn. 'Desc_OreIron_C': '../assets/ikon/iron-ore.png');
// o anahtar için resim kullanılır, yoksa vektör şekil. Oyun dosyası ikonları gizli repoda değil, kullanıcının izniyle eklenir.
(function (g) {
  const REAL = { Desc_Coal_C: '../assets/ikon/coal.png', harddrive: '../assets/ikon/harddrive.png', Desc_LiquidOil_C: '../assets/ikon/liquidoil.png', mercer: '../assets/ikon/mercer.png', Desc_NitrogenGas_C: '../assets/ikon/nitrogengas.png', Desc_OreBauxite_C: '../assets/ikon/orebauxite.png', Desc_OreCopper_C: '../assets/ikon/orecopper.png', Desc_OreGold_C: '../assets/ikon/oregold.png', Desc_OreIron_C: '../assets/ikon/oreiron.png', Desc_OreUranium_C: '../assets/ikon/oreuranium.png', Desc_RawQuartz_C: '../assets/ikon/rawquartz.png', Desc_SAM_C: '../assets/ikon/sam.png', sloop: '../assets/ikon/sloop.png', slug_blue: '../assets/ikon/slug_blue.png', slug_purple: '../assets/ikon/slug_purple.png', slug_yellow: '../assets/ikon/slug_yellow.png', Desc_Stone_C: '../assets/ikon/stone.png', Desc_Sulfur_C: '../assets/ikon/sulfur.png', Desc_Water_C: '../assets/ikon/water.png' }; // satisfactory.wiki.gg ikonları (CC BY-SA, Coffee Stain oyun görselleri); atıf README/HANDOFF'ta
  const poly = p => `<polygon points="${p}"/>`;
  const DROP = '<path d="M0 -1C.9 .1 .8 .9 0 .9C-.8 .9 -.9 .1 0 -1Z"/>';
  const SHAPE = {
    Desc_OreIron_C: poly('1,0 .5,.87 -.5,.87 -1,0 -.5,-.87 .5,-.87'),
    Desc_OreCopper_C: poly('0,-1 .95,-.31 .59,.81 -.59,.81 -.95,-.31'),
    Desc_OreGold_C: poly('0,-1 .87,.5 -.87,.5'),
    Desc_Stone_C: poly('-.8,-.8 .8,-.8 .8,.8 -.8,.8'),
    Desc_Coal_C: '<circle r=".9"/>',
    Desc_RawQuartz_C: poly('0,-1 .7,0 0,1 -.7,0'),
    Desc_Sulfur_C: poly('0,-1 .3,-.3 1,0 .3,.3 0,1 -.3,.3 -1,0 -.3,-.3'),
    Desc_OreBauxite_C: poly('-1,-.3 -.3,-1 .6,-.8 1,.1 .4,1 -.7,.8'),
    Desc_OreUranium_C: poly('0,1 .87,-.5 -.87,-.5'),
    Desc_SAM_C: poly('0,-1 1,0 0,1 -1,0'),
    Desc_LiquidOil_C: DROP, Desc_Water_C: DROP,
    Desc_NitrogenGas_C: '<circle r=".85" stroke-dasharray=".5 .3"/>',
    Desc_GeothermalEnergy_C: poly('0,-1 .9,.8 -.9,.8'),
    sloop: '<circle r=".95"/><path d="M0 -.2a.2 .2 0 1 1 -.2 .2a.45 .45 0 1 1 .45 -.45" fill="none" stroke="#000" stroke-width=".13"/>',
    mercer: '<circle r=".95"/><circle cx="-.3" cy="-.3" r=".25" fill="#fff" stroke="none"/>',
    slug: '<ellipse rx="1" ry=".8"/><circle cx="-.3" cy="-.1" r=".13" fill="#000" stroke="none"/><circle cx=".3" cy="-.1" r=".13" fill="#000" stroke="none"/>',
    harddrive: '<rect x="-.95" y="-.65" width="1.9" height="1.3" rx=".12"/><line x1="-.5" y1="-.2" x2=".5" y2="-.2" stroke="#000" stroke-width=".12"/>'
  };
  const shapeKey = k => (/^slug_/.test(k) ? 'slug' : k);
  // x,y: merkez; r: yarıçap (SVG birimi); fill: renk; extra: g özniteliği (opacity vb.)
  function glyph(key, x, y, r, fill, extra) {
    if (REAL[key]) return `<image href="${REAL[key]}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" ${extra || ''}/>`;
    return `<g transform="translate(${x} ${y}) scale(${r})" fill="${fill}" stroke="#000" stroke-width=".14" ${extra || ''}>${SHAPE[shapeKey(key)] || '<circle r=".9"/>'}</g>`;
  }
  const api = { glyph, REAL, SHAPE };
  g.SFIcons = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
