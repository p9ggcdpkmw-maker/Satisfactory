// En iyi planı (tools/en-iyi-plan.py ya da onu iyileştiren tools/somersloop-yerleri.cjs çıktısı) koda gömer: tarif kümesi, Somersloop dağılımı ve fabrika yerleri shared/data/hazir-plan.js dosyasına yazılır.
// Motor, oyun verisi ya da varsayılan ayar değişince yeniden çalıştırılır (tests/hazir-plan.test.js eskidiğini haber verir):
//   NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <sonuç.json> [güç artırıcı adedi]
//   NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <sonuç.json> --ek      (ek fabrika: tools/ek-plan.py çıktısı -> shared/data/ek-plan.js; ana plan değişince de yenilenir)
const EK = process.argv.includes('--ek'), path = require('path'), fs = require('fs'), http = require('http'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, EK ? 'shared/data/ek-plan.js' : 'shared/data/hazir-plan.js');
if (EK) require('../shared/data/ek.js').on(); // hesap dosyalarından önce
const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js'), SH = require('../shared/core/shards.js'), { layoutOf } = require('./somersloop-yerleri.cjs');
const wrap = o => '// Elle düzenlenmez: tools/hazir-plan.cjs üretir. Oyunda ölçülmedi, hesaplandı.\n(function (g) { const R = ' + JSON.stringify(o, null, 1) + ';\n  g.' + (EK ? 'SFEkReady' : 'SFReady') + ' = R; if (typeof module !== \'undefined\') module.exports = R;\n})(typeof globalThis !== \'undefined\' ? globalThis : this);\n';
(async () => {
  const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), { chromium } = require('playwright'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  // clocks: yalnız sistemin kendi seçeceğinden farklı hız (daha çok ya da az makine); least: döngüyü atıktan başlatan hat
  const lay = layoutOf(src), aug = Math.max(0, Math.floor(+process.argv[3] || 0)), out = { key: '', aug, recipes: lay.recipes, sloops: lay.sloops, clocks: lay.clocks }, least = Object.keys(lay.least).length ? lay.least : null; if (src.recipes && least) out.least = least;
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p === OUT) { r.setHeader('Content-Type', 'text/javascript'); return r.end(wrap(out)); } if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const br = await chromium.launch();
  const build = async () => { const cx = await br.newContext(), pg = await cx.newPage(); pg.setDefaultTimeout(300000); for (const q of EK ? ['', '?plan=ek'] : ['']) { await pg.goto(`http://127.0.0.1:${srv.address().port}/planner/index.html${q}`); await pg.waitForSelector('.mcard', { state: 'attached' }); } /* ek plan, ana planın yazdığı yerleri okur */ const o = await pg.evaluate(() => JSON.parse(JSON.stringify(window.__plannerReady()))); await cx.close(); return o; };
  const a = await build(), st = Object.assign({}, a.state, { maxFactories: 0, sitePin: null, sloops: out.sloops }); out.key = a.key;
  globalThis.SFReady = out; const c = F.compute(st, src.recipes && least ? { least } : undefined); if (!c.ok) throw new Error(c.error); out.least = c.plan.opts.least; // döngüyü başlatan makine: sayfa bir daha aramaz
  out.rows = c.plan.rows.filter(r => r.sloops).map(r => ({ id: r.id, item: r.outputs[0].item, slots: r.sloops, machines: r.sloopN, sloops: SH.sloopsOf(r) })).sort((x, y) => (D.items[y.item].s || 0) - (D.items[x.item].s || 0)); out.used = SH.sloopsUsed(c.plan);
  const b = await build(); if (b.key !== a.key) throw new Error('girdiler iki kurulumda farklı'); // yerler bu dağıtımla seçilir
  Object.assign(out, { main: b.main, site: b.site, autoFac: b.autoFac, map: b.map, check: { rows: c.plan.rows.length, machines: c.plan.totals.machines, plants: c.fuels.map(f => [f.gen, f.count]), aug: c.aug, powerMW: Math.round(c.plan.totals.powerMW), targets: st.targets, depotExtra: st.depotExtra } });
  fs.writeFileSync(OUT, wrap(out)); console.log('yazıldı:', JSON.stringify(Object.assign({}, out.check, { targets: undefined })), 'Somersloop', out.used, 'yerler', out.site && out.site.labels); await br.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
