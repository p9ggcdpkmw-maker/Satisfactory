// Sayfadaki planı (kullanıcının gördüğü) JSON'a döker; plan-denet.py onu ham oyun dosyasıyla karşılaştırır.
// NODE_PATH=$(npm root -g) node tools/audit/plan-dok.cjs <çıktı.json> [ek]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(), pg = await b.newPage();
  await pg.goto(`http://127.0.0.1:${srv.address().port}/planner/index.html${process.argv[3] === 'ek' ? '?plan=ek' : ''}`); await pg.waitForSelector('.mcard', { state: 'attached' }); await pg.waitForTimeout(800);
  const strip = () => pg.evaluate(() => [...document.querySelectorAll('.sumstrip .sc')].map(e => e.innerText.replace(/\n/g, ' ')).join(' | ')), before = await strip();
  // Aynı planı bir kez daha hesaplattırıp sayfanın kullandığı son sonucu yakalar
  await pg.evaluate(() => { const F = SFCore.freedom, o = F.compute; F.compute = (s, q) => { const c = o(s, q); if (s.extraMW != null && c.ok) window.__c = { c, x: s.extraMW }; return c; }; document.getElementById('oEven').dispatchEvent(new Event('change')); }); await pg.waitForFunction(() => window.__c); await pg.waitForTimeout(500);
  if (await strip() !== before) throw new Error('yeniden hesapta özet değişti: ' + await strip());
  const out = await pg.evaluate(() => { const { c, x } = window.__c, p = c.plan; return { extraMW: x, reserve: c.state.reserve, targets: c.state.targets, aug: c.aug || 0, fuels: c.fuels || [], hand: p.fromStock || [], mw: p.totals.powerMW, peak: SFCore.freedom.peakMW(p),
    rows: p.rows.map(r => ({ id: r.id, m: r.machine, n: r.stack.machines, clock: r.clock, k: r.sloops || 0, kn: r.sloops ? r.sloopN : 0, exact: r.exact, om: r.outMult })), raw: p.raw.map(e => ({ item: e.item, rate: e.rate, n: e.stack.machines, mw: e.powerMW })) }; });
  await b.close(); srv.close(); fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(before);
})().catch(e => { console.error(e); process.exit(1); });
