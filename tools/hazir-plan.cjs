// En iyi planı (tools/en-iyi-plan.py çıktısı) koda gömer: tarif kümesi, Somersloop dağılımı ve fabrika yerleri shared/data/hazir-plan.js dosyasına yazılır.
// Motor, oyun verisi ya da varsayılan ayar değişince yeniden çalıştırılır (tests/hazir-plan.test.js eskidiğini haber verir):
//   NODE_PATH=$(npm root -g) node tools/hazir-plan.cjs <sonuç.json> [güç artırıcı adedi]
const path = require('path'), fs = require('fs'), http = require('http'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'shared/data/hazir-plan.js');
const F = require('../shared/core/freedom.js'), D = require('../shared/data/gamedata.js'), SH = require('../shared/core/shards.js'), MC = require('../shared/core/machine.js');
const wrap = o => '// Elle düzenlenmez: tools/hazir-plan.cjs üretir. Oyunda ölçülmedi, hesaplandı.\n(function (g) { const R = ' + JSON.stringify(o, null, 1) + ';\n  g.SFReady = R; if (typeof module !== \'undefined\') module.exports = R;\n})(typeof globalThis !== \'undefined\' ? globalThis : this);\n';
(async () => {
  const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), { chromium } = require('playwright'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  // clocks: yalnız çok güç çeken makinelerde, sistemin kendi seçeceğinden farklı hız (daha çok makine, daha az santral)
  const byId = Object.fromEntries(D.recipes.map(r => [r.id, r])), aug = Math.max(0, Math.floor(+process.argv[3] || 0)), out = { key: '', aug, recipes: [...new Set(src.rows.map(r => r.id))].sort(), sloops: Object.fromEntries(src.rows.filter(r => r.k).map(r => [r.id, src.rows.some(q => q.id === r.id && !q.k) ? { k: r.k, n: Math.round(r.n) } : r.k])), clocks: Object.fromEntries(src.rows.filter(r => MC.WEIGHT[byId[r.id].m] && r.n > 1 && r.c < r.cap * 0.98).map(r => [r.id, Math.ceil(r.c * 1e4) / 1e4])) };
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p === OUT) { r.setHeader('Content-Type', 'text/javascript'); return r.end(wrap(out)); } if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const br = await chromium.launch();
  const build = async () => { const cx = await br.newContext(), pg = await cx.newPage(); pg.setDefaultTimeout(300000); await pg.goto(`http://127.0.0.1:${srv.address().port}/planner/index.html`); await pg.waitForSelector('.mcard', { state: 'attached' }); const o = await pg.evaluate(() => JSON.parse(JSON.stringify(window.__plannerReady()))); await cx.close(); return o; };
  const a = await build(), st = Object.assign({}, a.state, { maxFactories: 0, sitePin: null, sloops: out.sloops }); out.key = a.key;
  globalThis.SFReady = out; const c = F.compute(st); if (!c.ok) throw new Error(c.error);
  out.rows = c.plan.rows.filter(r => r.sloops).map(r => ({ id: r.id, item: r.outputs[0].item, slots: r.sloops, machines: r.sloopN, sloops: SH.sloopsOf(r) })).sort((x, y) => (D.items[y.item].s || 0) - (D.items[x.item].s || 0)); out.used = SH.sloopsUsed(c.plan);
  const b = await build(); if (b.key !== a.key) throw new Error('girdiler iki kurulumda farklı'); // yerler bu dağıtımla seçilir
  Object.assign(out, { site: b.site, autoFac: b.autoFac, map: b.map, check: { rows: c.plan.rows.length, machines: c.plan.totals.machines, plants: c.fuels.map(f => [f.gen, f.count]), aug: c.aug, powerMW: Math.round(c.plan.totals.powerMW), targets: st.targets, depotExtra: st.depotExtra } });
  fs.writeFileSync(OUT, wrap(out)); console.log('yazıldı:', JSON.stringify(Object.assign({}, out.check, { targets: undefined })), 'Somersloop', out.used, 'yerler', out.site && out.site.labels); await br.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
