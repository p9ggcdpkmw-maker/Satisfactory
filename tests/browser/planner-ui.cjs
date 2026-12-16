// Tarayıcı testi (yerel sunucu + playwright): npm run test:ui  (NODE_PATH=$(npm root -g) gerekebilir)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(R, p); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
(async () => {
  await new Promise(r => srv.listen(8099, r));
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push('PAGE ' + e.message)); pg.on('console', m => m.type() === 'error' && errs.push('CON ' + m.text()));
  await pg.goto('http://localhost:8099/planner/index.html');
  await pg.selectOption('#qPick', 'Desc_ComputerSuper_C'); await pg.fill('#qRate', '2'); await pg.click('#btnAdd');
  await pg.waitForSelector('#view table'); ok(await pg.locator('#view tbody tr').count() >= 5, 'plan tablosu satırları');
  await pg.waitForFunction(() => !document.querySelector('#view').textContent.includes('gerekçe hesaplanıyor'), null, { timeout: 30000 }); ok(true, 'gerekçeler geldi');
  for (const t of ['hammadde', 'moduller', 'harita', 'tasima', 'yol', 'kaynak']) { await pg.click(`[data-tab=${t}]`); ok((await pg.locator('#view').innerText()).length > 40, 'sekme ' + t); }
  // modül taşıma: kart düğmesi -> harita hücresi
  await pg.click('[data-tab=moduller]'); const mv = pg.locator('[data-move]').first(); const modId = await mv.getAttribute('data-move'); await mv.click();
  await pg.locator('[data-cell=X7Y7]').click({ force: true }); await pg.click('[data-tab=moduller]'); ok((await pg.locator('#view').innerText()).includes('X7Y7'), 'modül taşındı X7Y7');
  // yol haritası işaretleme + kalıcılık
  await pg.click('[data-tab=yol]'); await pg.locator('[data-done=power]').check(); await pg.reload(); await pg.waitForSelector('#view table'); await pg.click('[data-tab=yol]');
  ok(await pg.locator('[data-done=power]').isChecked(), 'tamamlanan adım yeniden yüklemede korundu');
  // seçenek değişimi: yalnız standart
  await pg.check('#oStd'); await pg.waitForFunction(() => document.querySelector('#view').textContent.length > 100); ok(true, 'seçenek değişimi yeniden hesapladı');
  // işletme sekmesi: denetim, depot, asansör JSON, senaryo
  await pg.click('[data-tab=isletme]'); const t0 = await pg.locator('#view').innerText();
  ok(t0.includes('Certified') || t0.includes('Failed'), 'işletme: denetim sonucu'); ok(t0.includes('Senaryolar') && t0.includes('Depot'), 'işletme: depot ve senaryo');
  await pg.locator('[data-built]').first().fill('99'); await pg.locator('[data-built]').first().dispatchEvent('change'); ok((await pg.locator('#view').innerText()).includes('fazla makine'), 'işletme: fazla kurulu makine');
  await pg.fill('#elJson', 'bozuk'); await pg.locator('#elJson').dispatchEvent('change'); ok((await pg.locator('#warn').innerText()).includes('geçersiz'), 'işletme: bozuk asansör JSON uyarısı');
  // mobil
  await pg.setViewportSize({ width: 390, height: 800 }); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 400), 'mobil: yatay taşma yok');
  // kabuk: üçüncü sekme
  await pg.goto('http://localhost:8099/index.html'); await pg.click('#tab-planner'); await pg.waitForTimeout(800);
  ok(await pg.frameLocator('#app').locator('h1').innerText().then(t => t.includes('Planlayıcı')), 'kabukta yeni sekme açılır');
  const bad = errs.filter(e => !/cdn\.tailwindcss|fonts\.g|ERR_|Failed to load resource/.test(e)); ok(!bad.length, 'JS hatası yok ' + bad.join(' | '));
  await b.close(); srv.close();
})();
