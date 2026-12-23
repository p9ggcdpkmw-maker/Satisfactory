"""Arazi dokuları (FModel, LandscapeStreamingProxy klasörlerindeki Heightmap_N.png) -> shared/data/landscape.js

Kullanım: python3 -I tools/data/build-landscape.py <doku klasörü>
Klasör: <paket>/PersistentLevel/LandscapeStreamingProxy_<guid>_508_<X>_<Y>_0/Heightmap_<N>.png (128 x 128, R = üst bayt, G = alt bayt, 1 m/piksel).
z (m) = (R*256 + G - 32768) / 128 + 1 (ölçek ve kayma, eldeki 2289 karonun en düşük/en yüksek z'siyle bulundu; kalan fark 0,05 m altında).
Proxy adı haritadaki 4 x 4 karoluk bloğu verir. Blok içindeki sıra dosya adında yoktur: karonun bilinen en düşük/en yüksek z'siyle eşlenir,
aynı değerli karolar komşu kenarlar tutana dek takas edilir (komşu karolar ortak köşe satırını paylaşır).
Ham dokular repoya girmez; çıktı karo başına 8 x 8 hücrenin (15,9 m) en düşük ve en yüksek z'sidir.
"""
import base64, collections, glob, json, os, re, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'shared', 'data', 'landscape.js')
CELLS = 8
old = open(OUT, encoding='utf8').read()
T = {tuple(map(int, k.split(','))): v for k, v in json.loads(re.search(r'tiles: (\{.*?\})', old).group(1)).items()}  # karo -> [orta, en yüksek, en düşük]
zOf = lambda a: (a - 32768) / 128 + 1

tex = collections.defaultdict(dict)
for f in glob.glob(os.path.join(sys.argv[1], '**', 'Heightmap_*.png'), recursive=True):
    m = re.search(r'_508_(-?\d+)_(-?\d+)_-?\d+$', os.path.basename(os.path.dirname(f)))
    a = np.asarray(Image.open(f).convert('RGBA')).astype(np.int32)
    tex[(int(m.group(1)), int(m.group(2)))][f] = a[..., 0] * 256 + a[..., 1]

at, block = {}, {}
for (px, py), d in tex.items():
    cells = [(px * 4 + i - 4, py * 4 + j - 4) for i in range(4) for j in range(4) if (px * 4 + i - 4, py * 4 + j - 4) in T]
    if len(cells) != len(d): sys.exit(f'proxy {px},{py}: {len(d)} doku, {len(cells)} karo')
    fs = sorted(d); D = np.array([[abs(zOf(d[f].max()) - T[c][1]) + abs(zOf(d[f].min()) - T[c][2]) for c in cells] for f in fs])
    for _ in fs:
        i, j = np.unravel_index(np.argmin(D), D.shape); at[cells[j]] = d[fs[i]]; block[cells[j]] = cells; D[i, :] = 1e9; D[:, j] = 1e9
if len(at) != len(T): sys.exit(f'{len(at)} doku yerleşti, {len(T)} karo var')

SIDES = (((1, 0), np.s_[:, -1], np.s_[:, 0]), ((-1, 0), np.s_[:, 0], np.s_[:, -1]), ((0, 1), np.s_[-1, :], np.s_[0, :]), ((0, -1), np.s_[0, :], np.s_[-1, :]))
gap = lambda c: sum(min(640, int(np.abs(at[c][a] - at[(c[0] + d[0], c[1] + d[1])][b]).max())) for d, a, b in SIDES if (c[0] + d[0], c[1] + d[1]) in at)
fits = lambda a, c: abs(zOf(a.max()) - T[c][1]) < 0.2 and abs(zOf(a.min()) - T[c][2]) < 0.2
for _ in range(4):
    moved = 0
    for c in [c for c in at if gap(c) > 6]:
        best = (0, None)
        for o in block[c]:
            if o == c or not (fits(at[c], o) and fits(at[o], c)): continue
            before = gap(c) + gap(o); at[c], at[o] = at[o], at[c]; diff = gap(c) + gap(o) - before; at[c], at[o] = at[o], at[c]
            if diff < best[0]: best = (diff, o)
        if best[1]: at[c], at[best[1]] = at[best[1]], at[c]; moved += 1
    if not moved: break
seams = [np.array_equal(at[c][a], at[(c[0] + d[0], c[1] + d[1])][b]) for c in at for d, a, b in SIDES[::2] if (c[0] + d[0], c[1] + d[1]) in at]
print(f'karo {len(at)}, birebir tutan komşu kenar {sum(seams)}/{len(seams)}')
if sum(seams) < 0.999 * len(seams): sys.exit('kenarlar tutmuyor: karo sırası yanlış')

tiles, grid = {}, bytearray()
edge = [round(i * 127 / CELLS) for i in range(CELLS + 1)]
for c in T:
    z = zOf(at[c]); lo, hi = np.floor(z.min() * 10) / 10, np.ceil(z.max() * 10) / 10; k = 255 / max(hi - lo, 0.1); tiles['%d,%d' % c] = [round((lo + hi) / 2, 2), round(hi, 1), round(lo, 1)]
    for j in range(CELLS):
        for i in range(CELLS):
            q = z[edge[j]:edge[j + 1] + 1, edge[i]:edge[i + 1] + 1]; grid += bytes([max(0, int(np.floor((q.min() - lo) * k + 1e-6))), min(255, int(np.ceil((q.max() - lo) * k - 1e-6)))])
meta = {'source': 'FModel LandscapeStreamingProxy yükseklik dokuları, 1.2.5.3', 'status': 'estimated', 'cellM': 127, 'key': 'gx,gy = x_min_cm/12700, y_min_cm/12700', 'count': len(T)}
open(OUT, 'w', encoding='utf8').write(
    '// ÜRETİLDİ: tools/data/build-landscape.py. Elle düzenleme. Oyunun 1 m çözünürlüklü arazi dokuları (kullanıcı çıkardı) 127 m karolara ve karo başına 8 x 8 hücreye (15,9 m) küçültüldü.\n'
    '// tiles: karo -> [orta, en yüksek, en düşük] z (m). grid (base64): tiles sırasıyla karo başına 64 hücre x 2 bayt [en düşük, en yüksek], 0..255 = karonun en düşük..en yüksek z\'si; hücre sırası x hızlı, y yavaş. Durum: estimated (kaya ve mağara modelleri yok).\n'
    '(function (g) { const d = { meta: ' + json.dumps(meta, ensure_ascii=False) + ', cell: 12700, sub: ' + str(CELLS) + ', tiles: ' + json.dumps(tiles, separators=(',', ':')) + ', grid: "' + base64.b64encode(bytes(grid)).decode() + '" };'
    ' if (typeof module !== "undefined" && module.exports) module.exports = d; else g.SFLandscape = d; })(typeof globalThis !== "undefined" ? globalThis : this);\n')
print('yazıldı', os.path.getsize(OUT), 'bayt')
