// Tarayıcı testi (yerel sunucu + playwright): npm run test:ui  (NODE_PATH=$(npm root -g) gerekebilir)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(R, p); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1; } else console.log('ok  ', m); };
(async () => {
  await new Promise(r => srv.listen(8099, r));
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; const go = async t => { await pg.evaluate(async t2 => { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); let b = document.querySelector('[data-tab=' + t2 + ']'); if (!b) { document.getElementById('tabs').insertAdjacentHTML('beforeend', '<button type="button" data-tab="' + t2 + '" style="display:none"></button>'); b = document.querySelector('[data-tab=' + t2 + ']'); } b.click(); }, t); if (t === 'harita' && (await pg.locator('.mapside').isHidden())) await pg.evaluate(() => document.querySelector('[data-ov="R"]').click()); }; // gizli sekmeleri (menüde yok) kod yoluyla açar
  // form alanları her sekmede erişilebilir kalsın (testler formu doğrudan sürer): her sayfa yüklemesinden sonra panel gösterilir, gelişmiş kutular açılır
  const prep = async () => { await pg.waitForSelector('#tabs button'); await pg.addStyleTag({ content: 'body .layout>aside{display:block!important;position:static!important;max-height:none!important}' }); await pg.evaluate(() => document.querySelectorAll('details.advbox').forEach(d => (d.open = true))); };
  const setC = (sel, v) => pg.locator(sel).first().evaluate((e, v2) => { if (e.checked !== v2) e.click(); }, v); pg.check = sel => setC(sel, true); pg.uncheck = sel => setC(sel, false); // harita üstü paneller onay kutusunu örtebilir; testler durumu doğrudan sürer
  const _reload = pg.reload.bind(pg), _goto = pg.goto.bind(pg); pg.reload = async (...x) => { const r = await _reload(...x); await prep(); return r; }; pg.goto = async (...x) => { const r = await _goto(...x); if (/planner\/index/.test(x[0])) await prep(); return r; };
  pg.on('pageerror', e => errs.push('PAGE ' + e.message)); pg.on('console', m => m.type() === 'error' && errs.push('CON ' + m.text()));
  await pg.goto('http://localhost:8099/planner/index.html');
  await pg.selectOption('#qPick', 'Desc_ComputerSuper_C'); await pg.fill('#qRate', '2'); await pg.click('#btnAdd');
  await go('plan'); await pg.waitForSelector('#view table'); ok(await pg.locator('#view tbody tr').count() >= 5, 'plan tablosu satırları');
  await pg.selectOption('#qPick', 'Desc_MotorLightweight_C'); await pg.fill('#qRate', '2'); await pg.click('#btnAdd'); await pg.waitForSelector('[data-focus]');
  const nAll = await pg.locator('#flowbox g.fn').count(); await pg.locator('[data-focus="Desc_MotorLightweight_C"]').click();
  ok((await pg.locator('#flowbox g.fn').count()) < nAll, 'şema: hedef odağı düğümleri azaltır'); await pg.locator('[data-focus=""]').click();
  await pg.waitForFunction(() => !document.querySelector('#view').textContent.includes('gerekçe hesaplanıyor'), null, { timeout: 30000 }); ok(true, 'gerekçeler geldi');
  for (const t of ['hammadde', 'moduller', 'harita', 'tasima', 'yol', 'kaynak']) { await go(t); ok((await pg.locator('#view').innerText()).length > 40, 'sekme ' + t); }
  // modül taşıma: kart düğmesi -> harita hücresi
  await go('moduller'); const mv = pg.locator('[data-move]').first(); const modId = await mv.getAttribute('data-move'); await mv.click();
  await pg.locator('[data-cell=X5Y3]').click({ force: true }); await go('moduller'); ok((await pg.locator('#view').innerText()).includes('X5Y3'), 'modül taşındı X5Y3');
  // harita: düğüm bilgisi, yakınlaştırma, kaydırma
  await go('harita');
  ok(await pg.evaluate(() => new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth >= 2000); i.onerror = () => r(false); i.src = document.querySelector('svg.map image').getAttribute('href'); })), 'harita: oyun görseli yüklendi');
  await pg.uncheck('[data-mapimg]'); ok((await pg.locator('svg.map image[href*="harita-biyom"]').count()) === 0, 'harita: görsel kapatılır'); await pg.check('[data-mapimg]');
  const tx = await pg.locator('#view').innerText();
  ok(tx.includes('Somersloop (0/106)') && tx.includes('Mercer Sphere (0/298)'), 'harita: toplanabilir sayıları filtrede');
  ok((await pg.locator('g[data-c]').count()) > 0, 'harita: toplanabilir işaretleri çizilir');
  await pg.uncheck('[data-coll=sloop]'); const nOff = await pg.locator('g[data-c]').count(); await pg.check('[data-coll=sloop]');
  ok(nOff < (await pg.locator('g[data-c]').count()), 'harita: Somersloop filtresi kapanınca işaretler azalır');
  const vb0 = await pg.getAttribute('svg.map', 'viewBox'); await pg.click('[data-zoom=in]'); const vb1 = await pg.getAttribute('svg.map', 'viewBox');
  ok(+vb1.split(' ')[2] < +vb0.split(' ')[2], 'harita: yakınlaştırma');
  await pg.click('[data-zoom=reset]'); await pg.locator('g[data-n]').first().dispatchEvent('click'); ok((await pg.locator('#view').innerText()).includes('Koordinat (m)'), 'harita: düğüm bilgisi');
  const box = await pg.locator('svg.map').boundingBox(); await pg.click('[data-zoom=in]'); await pg.click('[data-zoom=in]');
  const a = await pg.getAttribute('svg.map', 'viewBox'); await pg.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6); await pg.mouse.down(); await pg.mouse.move(box.x + box.width * 0.6 - 100, box.y + box.height * 0.6 - 80, { steps: 5 }); await pg.mouse.up();
  ok((await pg.getAttribute('svg.map', 'viewBox')) !== a, 'harita: sürükleyerek kaydırma');
  await pg.click('[data-zoom=reset]');
  // arama
  await pg.fill('#mapQ', 'iron pure'); await pg.locator('#mapQ').dispatchEvent('change'); const cnt = +(await pg.locator('.mapbar b').first().innerText()); ok(cnt > 0 && cnt < 459, 'harita arama: iron pure sonucu ' + cnt);
  const cellL = await pg.evaluate(() => { const n = SFCore.world.nodes.find(x => x.res === 'Desc_OreIron_C' && x.purity === 'pure'); return n.cell.label; }); await pg.fill('#mapQ', 'iron pure ' + cellL); await pg.locator('#mapQ').dispatchEvent('change');
  const vbA = await pg.getAttribute('svg.map', 'viewBox'); await pg.click('[data-mapfit]'); ok((await pg.getAttribute('svg.map', 'viewBox')) !== vbA, 'harita arama: sonuçlara git');
  await pg.fill('#mapQ', 'yokboyleşey'); await pg.locator('#mapQ').dispatchEvent('change'); ok((await pg.locator('.mapbar b').first().innerText()) === '0', 'harita arama: sonuç yok 0');
  await pg.fill('#mapQ', ''); await pg.locator('#mapQ').dispatchEvent('change'); await pg.click('[data-zoom=reset]');
  // mesafe ölçme
  await pg.click('[data-measure]'); const bx = await pg.locator('svg.map').boundingBox();
  await pg.locator('svg.map').click({ position: { x: bx.width * 0.3, y: bx.height * 0.5 } }); await pg.locator('svg.map').click({ position: { x: bx.width * 0.7, y: bx.height * 0.5 } });
  const mt = await pg.locator('#view').innerText(); ok(/yatay/.test(mt) && /temel/.test(mt), 'mesafe ölçme: iki tıkla sonuç'); const km = +/\(([\d.,]+) km/.exec(mt)[1].replace('.', '').replace(',', '.'); ok(km > 2 && km < 4, 'mesafe makul: ' + km + ' km (harita ≈ 7,5 km, %40 ≈ 3 km)');
  await pg.locator('[data-measure-clear]').dispatchEvent('click'); await pg.click('[data-measure]'); ok(!(await pg.locator('#view').innerText()).includes('(açık)'), 'mesafe ölçme kapanır');
  { await pg.click('[data-mapfull]'); await pg.waitForTimeout(500); const fs0 = await pg.evaluate(() => { const e = document.fullscreenElement, h = document.querySelector('header.ph'); return !!e && e.id === 'view' && Math.round(e.getBoundingClientRect().height) === innerHeight && !!document.querySelector('.mapwrap svg.map') && getComputedStyle(document.querySelector('.mapwrap')).display !== 'none' && Math.round(document.querySelector('.mapwrap svg.map').getBoundingClientRect().height) <= innerHeight; }); ok(fs0, 'harita: gerçek tam ekran (kaydırma yok, harita görünür)'); await pg.evaluate(() => document.exitFullscreen()); await pg.waitForTimeout(500); ok(!(await pg.evaluate(() => !!document.fullscreenElement)), 'harita: tam ekrandan çıkılır'); const n0 = await pg.locator('svg.map [data-n]').count(); await pg.check('[data-mapflt=pure]'); const n1 = await pg.locator('svg.map [data-n]').count(); ok(n1 > 0 && n1 < n0, 'harita: yalnız saf filtresi (' + n0 + ' -> ' + n1 + ')'); await pg.uncheck('[data-mapflt=pure]'); }
  // yol haritası işaretleme + kalıcılık
  await go('yol'); await pg.locator('[data-done=power]').check(); await pg.reload(); await pg.waitForSelector('#tabs button'); await go('plan'); await pg.waitForSelector('#view table'); await go('yol');
  ok(await pg.locator('[data-done=power]').isChecked(), 'tamamlanan adım yeniden yüklemede korundu');
  // seçenek değişimi: yalnız standart
  await pg.check('#oStd'); await pg.waitForFunction(() => document.querySelector('#view').textContent.length > 100); ok(true, 'seçenek değişimi yeniden hesapladı');
  await go('plan'); await pg.waitForSelector('#abBtn'); await pg.click('#abBtn'); await pg.waitForSelector('#view .card table', { timeout: 120000 }); { const t = await pg.locator('#view').innerText(); ok(t.includes('Yalnız standart tarifler') && /Su m³\/dk/.test(t) && /MW/.test(t), 'A/B: güç, yapı ve su/pompa sütunları'); } await pg.click('#abBtn');
  await pg.click('#placeAw'); await pg.waitForFunction(() => { const t = document.getElementById('placeAwOut').textContent; return t && !t.includes('hesaplanıyor'); }, null, { timeout: 90000 }); ok((await pg.locator('#placeAwOut').innerText()).length > 5, 'yerleşime göre sadeleştirme sonucu yazıldı');
  await go('zincirx'); await pg.waitForSelector('[data-trate]', { state: 'attached' }); { const el = pg.locator('[data-trate]').first(), v = +(await el.inputValue()); await el.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(v * 1.5)); await pg.waitForFunction(() => /hammadde [+-]/.test(document.querySelector('#warn').textContent), null, { timeout: 60000 }); ok(true, 'adım kutusu: hedef hız değişince etki satırı'); }
  await go('zincirx'); await pg.evaluate(() => document.querySelectorAll('details.stepctl').forEach(d => (d.open = true))); await pg.locator('[data-tstep]').first().evaluate(e => e.click()); await pg.waitForFunction(() => /hammadde [+-]/.test(document.querySelector('#warn').textContent)); ok((await pg.locator('#warn').innerText()).includes('adım etkilendi') && (await pg.locator('.chcard li.chg').count()) > 0, 'adım kutusu: +/- düğmesi, etki satırı ve vurgulu adımlar');
  { await pg.evaluate(() => document.querySelectorAll('details.stepctl').forEach(d => (d.open = true))); await pg.evaluate(() => { const e = document.querySelector('[data-clk]'); e.value = '2'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await pg.waitForFunction(() => /Makine hızı:/.test(document.querySelector('#warn').textContent)); ok(true, 'adım kutusu: tarif başına makine hızı'); await pg.evaluate(() => { const e = document.querySelector('[data-clk]'); e.value = '0'; e.dispatchEvent(new Event('change', { bubbles: true })); }); }
  ok((await pg.locator('.chfoot').count()) > 0, 'zincir: kutu altı toplam/girdi/çıkış satırı'); { const z = await pg.locator('#view').innerText(); ok(z.includes('Bugün ne kuruyorum') && z.includes('Kurulum sırası') && z.includes('Neden bu yer') && (await pg.locator('[data-print]').count()) === 1, 'zincir: bugün ne kuruyorum, kurulum sırası, neden bu yer, yazdır'); }
  { await go('zincirx'); const z = await pg.locator('#view').innerText(); ok(z.includes('Enerji (tek şebeke)') && z.includes('MW'), 'zincir: enerji şebekesi kutusu (tek şebeke, santral)'); ok(z.includes('Enerji takvimi (Tier Tier)'), 'zincir: enerji kutusunda Tier takvimi'); }
  await go('zincirx'); await pg.waitForSelector('[data-facdone]'); await pg.locator('[data-facdone]').first().check(); ok(/1\/\d+ fabrika kuruldu/.test(await pg.locator('#view').innerText()), 'zincir: kurdum işareti ilerlemeyi günceller'); await pg.locator('[data-facdone]').first().uncheck();
  { const wt = await pg.locator('#warn').innerHTML(); ok(!/class="err"/.test(wt) || /olmayan kaynak/.test(wt), 'uyarı: kırmızı yalnız plan çalışmaz durumunda'); }
  { await go('harita'); const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 60000 }), pg.click('[data-mappng]')]); ok(/harita\.png$/.test(dl.suggestedFilename()), 'harita: tüm harita PNG indirilir'); }
  { await go('plan'); await pg.selectOption('#nucMode', 'sink'); await pg.waitForFunction(() => /Uranyum Atığı/.test(document.getElementById('view').innerText), null, { timeout: 120000 }); const nt = await pg.locator('#view').innerText(); ok(/Sink/.test(nt) && /Water Extractor/.test(nt) && /Santrallere takılamaz/.test(nt), 'nükleer: Sink modu atık, su ve Somersloop notu'); await pg.selectOption('#nucMode', 'ficsonium'); await pg.waitForFunction(() => /Plütonyum Atığı/.test(document.getElementById('view').innerText), null, { timeout: 120000 }); ok(true, 'nükleer: Ficsonium modu'); await pg.selectOption('#nucMode', 'off'); }
  { await go('plan'); await pg.selectOption('#tierSel', '2'); await pg.waitForTimeout(1200); const w2 = await pg.locator('#warn').innerText(); ok(/Tier profili:/.test(w2), 'tier: erken profilde kurulamayan tarif/makine uyarısı'); ok(/madenci Mk\.1/.test(await pg.locator('#view').innerText()), 'tier: lojistik sınırları yazıyor'); await pg.selectOption('#tierSel', ''); await pg.waitForTimeout(1000); ok(!/Tier profili:/.test(await pg.locator('#warn').innerText()), 'tier: sınırsız profilde uyarı yok'); }
  { await go('plan'); await pg.fill('#qSloop', '4'); await pg.click('#abBtn'); await pg.waitForSelector('[data-ab]', { timeout: 120000 }); const rows = await pg.locator('#view .card table tbody tr').count(); ok(rows >= 2, 'A/B: karşılaştırma tablosu satırları'); const std = pg.locator('[data-ab^="std"]').first(); if (await std.count()) { await std.click(); await pg.waitForTimeout(1500); ok(await pg.locator('#oStd').isChecked(), 'A/B: "Bunu seç" yalnız standart tarifleri uygular'); } await pg.click('#abBtn'); await pg.evaluate(() => { const o = document.getElementById('oStd'); }); }
  { await go('zincirx'); const dr = pg.locator('[data-deprate]').first(); if (await dr.count()) { const v0 = +(await dr.inputValue()); await dr.fill(String(v0 / 2)); await dr.dispatchEvent('change'); await pg.waitForTimeout(800); ok(/baştan Sink'e/.test(await pg.locator('#view').innerText()), 'zincir: Depot hızı elle azalınca fazlası Sink\'e yazar'); await pg.locator('[data-deprate]').first().fill(''); await pg.locator('[data-deprate]').first().dispatchEvent('change'); await pg.waitForTimeout(500); } else ok(true, 'zincir: bu planda Depot çıkışı yok'); }
  { await go('zincirx'); await pg.locator('[data-facdone]').first().check(); const el = pg.locator('[data-trate="Desc_MotorLightweight_C"]').first(), v = +(await el.inputValue()); await el.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(v + 1)); await pg.waitForFunction(() => /tarifler sabit/.test(document.querySelector('#warn').textContent), null, { timeout: 60000 }); ok((await pg.locator('#warn [data-reselect]').count()) === 1, 'hız değişince tarifler sabit, "Tarifleri yeniden seç" düğmesi'); ok((await pg.locator('.chadd').count()) > 0, 'kurulu fabrikada yalnız eklenecekler yazılır'); await pg.locator('#warn [data-reselect]').click(); await pg.waitForFunction(() => !/tarifler sabit/.test(document.querySelector('#warn').textContent)); await go('zincirx'); await pg.locator('[data-facdone]').first().uncheck(); await el.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(v)); }
  // işletme sekmesi: denetim, depot, asansör JSON, senaryo
  await go('isletme'); const t0 = await pg.locator('#view').innerText();
  ok(/Uygun|Uyarı|Eksik/.test(t0), 'işletme: denetim sonucu'); ok(t0.includes('senaryolar') && t0.includes('Depot'), 'işletme: depot ve senaryo');
  await pg.locator('[data-built]').first().fill('99'); await pg.locator('[data-built]').first().dispatchEvent('change'); ok((await pg.locator('#view').innerText()).includes('fazla makine'), 'işletme: fazla kurulu makine');
  await pg.fill('#elJson', 'bozuk'); await pg.locator('#elJson').dispatchEvent('change'); ok((await pg.locator('#warn').innerText()).includes('geçersiz'), 'işletme: bozuk asansör JSON uyarısı');
  // formül izi + kayıtlı senaryo
  await go('plan'); await pg.locator('#btnSimple').dispatchEvent('click'); await pg.locator('details.trace summary').first().click(); ok((await pg.locator('details.trace').first().innerText()).includes('Makine adedi'), 'plan: formül izi görünür');
  await pg.uncheck('#oStd'); await pg.waitForTimeout(300); await go('isletme'); await pg.fill('#scName', 'deneme'); await pg.click('#scSave'); ok((await pg.locator('#view').innerText()).includes('deneme'), 'senaryo kaydedildi');
  await pg.check('#oStd'); await pg.waitForTimeout(300); await go('isletme'); await pg.click('[data-scload=deneme]'); await pg.waitForTimeout(300); ok(!(await pg.isChecked('#oStd')), 'senaryo yüklendi (kayıttaki seçenek geri geldi)');
  await go('isletme'); await pg.click('[data-scdel=deneme]'); ok(!(await pg.locator('#view').innerText()).includes('deneme'), 'senaryo silindi');
  // güç dengesi, bütçe, IndexedDB
  await go('isletme'); const t1 = await pg.locator('#view').innerText();
  ok(t1.includes('Güç dengesi') && t1.includes('Küresel kaynak bütçesi'), 'işletme: güç dengesi ve bütçe bölümleri');
  await pg.locator('[data-gen]').first().selectOption('Build_GeneratorFuel_C'); ok((await pg.locator('[data-gen]').first().inputValue()) === 'Build_GeneratorFuel_C', 'güç dengesi: santral seçimi kalıcı');
  const sup = async () => +(/kurulacak üretim ([\d.,]+)/.exec(await pg.locator('#view').innerText())[1].replace(/\./g, '').replace(',', '.')); const s0 = await sup(); await pg.fill('#pwReserve', '50'); await pg.locator('#pwReserve').dispatchEvent('change'); ok((await sup()) > s0, 'yedek kapasite üretimi artırır');
  await pg.selectOption('#bMode', 'priority'); ok((await pg.inputValue('#bMode')) === 'priority', 'bütçe: öncelik kuralı seçildi');
  ok((await pg.locator('#view').innerText()).includes('indexedDB'), 'kayıt deposu: IndexedDB kullanılıyor');
  await pg.fill('#idbName', 'idb1'); await pg.click('#idbSave'); await pg.waitForFunction(() => document.querySelector('#idbList').textContent.includes('idb1'), null, { timeout: 5000 }); ok(true, 'IndexedDB kayıt eklendi');
  await pg.reload(); await pg.waitForSelector('#tabs button'); await go('plan'); await pg.waitForSelector('#view table'); await go('isletme'); await pg.waitForFunction(() => document.querySelector('#idbList').textContent.includes('idb1'), null, { timeout: 5000 }); ok(true, 'IndexedDB kaydı yeniden yüklemede duruyor');
  await pg.click('[data-idbdel=idb1]'); await pg.waitForFunction(() => !document.querySelector('#idbList').textContent.includes('idb1'), null, { timeout: 5000 }); ok(true, 'IndexedDB kaydı silindi');
  // dengeli saat hızı: güç değişir, hata yok
  await go('plan'); const mw0 = (await pg.locator('#view p').first().innerText()); await pg.check('#oEven'); await pg.waitForTimeout(400); ok((await pg.locator('#view').innerText()).includes('MW'), 'dengeli saat hızı: plan yeniden hesaplandı'); await pg.uncheck('#oEven'); await pg.waitForTimeout(300);
  // kaynak kıtlığı tablosu: görünür, elle ağırlık plan değiştirir, sıfırlama çalışır
  await go('kaynak'); const wt = await pg.locator('#view').innerText();
  ok(wt.includes('Kaynak kıtlığı ve ağırlıkları') && wt.includes('Crude Oil') && wt.includes('Uranium'), 'kaynak: kıtlık tablosu görünür');
  ok(await pg.evaluate(() => document.getElementById('oObj').value) === 'scarce', 'amaç varsayılan: en az kıt kaynak');
  const inp = pg.locator('input[data-w=Desc_LiquidOil_C]'); const w0 = await inp.inputValue(); await inp.fill('0.1'); await inp.dispatchEvent('change'); await pg.waitForTimeout(400);
  ok(await pg.locator('input[data-w=Desc_LiquidOil_C]').inputValue() === '0.1' && !(await pg.locator('#wReset').isDisabled()), 'kaynak: elle ağırlık saklanır');
  await pg.click('#wReset'); await pg.waitForTimeout(300); ok(await pg.locator('input[data-w=Desc_LiquidOil_C]').inputValue() === w0, 'kaynak: ağırlıklar haritaya döner');
  // bölge modu: haritada merkez seç, daire çizilir, kıtlık tablosu bölgeye göre değişir, kaldırınca döner
  await go('harita'); await pg.click('[data-region]'); await pg.locator('svg.map').click({ position: { x: 300, y: 300 } }); await pg.waitForTimeout(400);
  ok((await pg.locator('svg.map circle[stroke="#ffd60a"]').count()) >= 1 && (await pg.locator('#regKm').count()) === 1, 'bölge: daire çizildi, yarıçap kutusu var');
  await pg.locator('#regKm').fill('0.5'); await pg.locator('#regKm').dispatchEvent('change'); await pg.waitForTimeout(400);
  await go('kaynak'); const rt = await pg.locator('#view').innerText();
  ok(rt.includes('Bölge modu açık') && rt.includes('(yok)'), 'bölge: tablo bölgeye göre, olmayan kaynak (yok)');
  await go('harita'); await pg.click('[data-region-clear]'); await pg.waitForTimeout(300); await go('kaynak');
  ok(!(await pg.locator('#view').innerText()).includes('Bölge modu açık'), 'bölge: kaldırılınca global ağırlıklar');
  await go('moduller'); ok((await pg.locator('#view').innerText()).includes('taşıma yükünü'), 'modüller: taşıma yükü kazancı gösterilir');
  // öneri rozeti: tarif seçenekleri açılır, en pahalı seçilince fark gösterilir, kilitler kaldırılınca öneriye döner
  await go('plan'); ok((await pg.locator('#view .tag.ok', { hasText: 'öneri' }).count()) > 0, 'öneri: plan satırlarında öneri rozeti');
  await pg.locator('button[data-rec]').first().click(); ok((await pg.locator('#view').innerText()).includes('Tarif seçenekleri:'), 'öneri: seçenek tablosu açıldı');
  const picks = pg.locator('button[data-pick]'); const nPick = await picks.count(); ok(nPick >= 2, 'öneri: en az iki seçenek');
  await picks.nth(nPick - 1).click(); await pg.waitForTimeout(500);
  ok((await pg.locator('#view').innerText()).includes('önerilenden %'), 'öneri: seçilen pahalı tarifin farkı gösterilir');
  await pg.click('#clrLocks'); await pg.waitForTimeout(400); ok(!(await pg.locator('#view').innerText()).includes('önerilenden %'), 'öneri: kilit kalkınca öneriye döner');
  // 4 oyun sonu ürünü varsayılanı (eskiden iterlimit): çözülür
  await pg.evaluate(() => { const D = SFData, id = n => Object.entries(D.items).find(([, v]) => v.n === n)[0]; window.__p4 = SFCore.planner.plan({ targets: ['Ballistic Warp Drive', 'AI Expansion Server', 'Biochemical Sculptor', 'Nuclear Pasta'].map(n => ({ item: id(n), rate: 2 })), explain: false }).ok; }); ok(await pg.evaluate(() => window.__p4), 'tarayıcıda 4 oyun sonu ürünü çözülür');
  // mobil
  await pg.setViewportSize({ width: 390, height: 800 }); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 400), 'mobil: yatay taşma yok');
  // kabuk: üçüncü sekme
  await pg.goto('http://localhost:8099/index.html'); await pg.waitForTimeout(800);
  ok(await pg.frameLocator('#app').locator('h1').innerText().then(t => /planlay/i.test(t)), 'kabukta planlayıcı varsayılan açılır');
  await pg.goto('http://localhost:8099/planner/index.html'); await pg.waitForSelector('#tabs button'); await pg.selectOption('#qPick', 'Desc_ComputerSuper_C'); await pg.fill('#qRate', '2'); await pg.click('#btnAdd'); await go('plan'); await pg.waitForSelector('svg[aria-label="Üretim akış şeması"]');
  ok((await pg.locator('svg[aria-label="Üretim akış şeması"] rect').count()) >= 6 && (await pg.locator('svg[aria-label="Üretim akış şeması"] path[marker-end]').count()) >= 6, 'plan: akış şeması kutu ve oklar');
  await pg.locator('svg[aria-label="Üretim akış şeması"]').screenshot({ path: '/tmp/claude-0/s/903510566499/scratchpad/flow.png' });
  { const sv = pg.locator('svg[aria-label="Üretim akış şeması"]'), t0 = await pg.getAttribute('#fg', 'transform'); await sv.hover(); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(100); ok((await pg.getAttribute('#fg', 'transform')) !== t0, 'akış şeması: tekerlekle yakınlaştırma'); }
  await pg.click('[data-lang=tr]'); await pg.waitForTimeout(300); ok((await pg.locator('#view').innerText()).includes('Demir Külçesi'), 'dil: TR adı görünür'); ok(await pg.locator('svg[aria-label="Üretim akış şeması"] text', { hasText: 'Demir Cevheri' }).count() > 0, 'dil: şemada TR');
  await pg.click('[data-lang=both]'); await pg.waitForTimeout(300); ok((await pg.locator('#view').innerText()).includes('Iron Ingot (Demir Külçesi)'), 'dil: EN+TR birlikte');
  await pg.click('[data-lang=en]'); await pg.waitForTimeout(300); ok(!(await pg.locator('#view').innerText()).includes('Demir Külçesi'), 'dil: EN'); await pg.click('[data-lang=both]'); await pg.waitForTimeout(200);
  { const n0 = pg.locator('svg[aria-label="Üretim akış şeması"] g.fn').nth(5); await n0.dispatchEvent('click'); await pg.waitForTimeout(100);
    ok((await pg.locator('#fg.hasSel').count()) === 1 && (await pg.locator('#fg .fe.hl').count()) > 0, 'şema: kutu seçince oklar vurgulanır'); await n0.dispatchEvent('click'); ok((await pg.locator('#fg.hasSel').count()) === 0, 'şema: ikinci tık seçimi kaldırır');
    ok((await pg.locator('svg[aria-label="Üretim akış şeması"] text', { hasText: 'HAMMADDE' }).count()) === 1, 'şema: sütun başlıkları'); }
  await pg.click('[data-flowfit]'); await pg.waitForTimeout(100);
  { const nd = pg.locator('svg[aria-label="Üretim akış şeması"] g.fn').nth(3), bb = await nd.boundingBox(), x0 = await nd.locator('rect').getAttribute('x'); await pg.mouse.move(bb.x + 10, bb.y + 5); await pg.mouse.down(); await pg.mouse.move(bb.x + 60, bb.y + 50, { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(150);
    ok((await pg.locator('svg[aria-label="Üretim akış şeması"] g.fn').nth(3).locator('rect').getAttribute('x')) !== x0, 'şema: kutu sürüklenip bırakılır'); ok((await pg.locator('#fg.hasSel').count()) === 0, 'şema: sürükleme seçimi tetiklemez');
    ok((await pg.locator('svg[aria-label="Üretim akış şeması"] text', { hasText: '×%100' }).count()) > 0, 'şema: saat dağılımı (tam makine × %100 + kesirli) yazılır'); }
  { await pg.click('[data-flowundo]'); await pg.waitForTimeout(150); ok((await pg.locator('[data-flowredo]:not([disabled])').count()) === 1, 'şema: geri al sonrası yinele açılır');
    await pg.click('[data-flowredo]'); await pg.click('[data-flowlab]'); ok((await pg.locator('#flowbox.nolab').count()) === 1, 'şema: etiketler gizlenir'); await pg.click('[data-flowlab]');
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.click('[data-flowpng]')]); ok(/\.png$/.test(dl.suggestedFilename()), 'şema: PNG indirilir');
    ok(/alternatif tarif açılmalı/.test(await pg.locator('.flowstat').innerText()), 'şema: özet şeridi (güç, yapı, alternatif sayısı)'); }
  await pg.fill('#qItem', 'Turbo Motor'); await pg.fill('#qRate', '17'); await pg.click('#btnAdd'); await pg.waitForTimeout(400); ok(!(await pg.locator('#warn').innerText()).includes('bulunamadı'), 'hedef: EN adı yazınca EN+TR modunda da bulunur');
  // FICSIT kabuğu: 15 sekme, plansız açılan sekmeler, toplandı işareti, dürüst kayıt kutusu
  await pg.goto('http://localhost:8099/planner/index.html'); await pg.waitForSelector('#tabs button');
  ok((await pg.locator('#tabs button').count()) === 3, 'kabuk: yalnız 3 sekme (Plan, Yapım şeması, Harita)');
  await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForSelector('#tabs button');
  for (const t of ['ana', 'harita', 'akis', 'yerlesim', 'ansiklopedi', 'alt', 'harddrive', 'kayit', 'kaynak']) { await go(t); ok((await pg.locator('#view').innerText()).length > 30, 'plansız sekme ' + t); }
  await go('kayit'); ok(await pg.locator('#saveDrop').isVisible(), 'kayıt: save kutusu görünür');
  await go('harita'); await pg.locator('g[data-c]').first().dispatchEvent('click'); await pg.check('[data-got]');
  ok((await pg.locator('#view').innerText()).match(/\(1\/\d+\)/) !== null, 'harita: toplandı sayacı 1 artar');
  await pg.reload(); await pg.waitForSelector('#tabs button'); await go('harita'); ok((await pg.locator('#view').innerText()).match(/\(1\/\d+\)/) !== null, 'harita: toplandı kalıcı');
  // Uzay Asansörü kalan fazlar + tam sayı yerleşim + Depot modu
  await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForSelector('#tabs button');
  await pg.selectOption('#qElevFrom', '5'); await pg.fill('#qElevMin', '600'); await pg.click('#btnElev');
  await go('plan'); await pg.waitForSelector('#view table'); ok((await pg.locator('#targets li').count()) >= 3, 'asansör: faz 5 hedefleri eklendi');
  await pg.click('[data-intlayout="1"]'); { const tx2 = await pg.locator('#view').innerText(); ok(tx2.includes('Tam sayı makine yerleşimi') && tx2.includes('Depot modu') && /Sink/.test(tx2), 'tam sayı yerleşim + Sink + Depot paneli'); }
  // gerçek .sav (yalnız yerel veri-ham/oyun/guncel.sav varsa; gitignore'lu, CI'da atlanır)
  const sav = path.join(R, 'veri-ham/oyun/guncel.sav');
  if (fs.existsSync(sav)) {
    await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForSelector('#tabs button'); await go('harita');
    await pg.setInputFiles('#saveFile', sav); await pg.waitForFunction(() => document.querySelector('#view').textContent.includes('Oyun sürümü'), null, { timeout: 120000 }); await pg.evaluate(() => document.querySelectorAll('.mapov details').forEach(d => (d.open = true)));
    ok((await pg.locator('.mapov .askq').count()) >= 3 && (await pg.locator('.mapov [data-savemode="keep"]').count()) === 1, 'save: haritada bulgular ve sorular (Koru / Önemseme, alternatifler)');
    const kt = await pg.locator('#view').innerText();
    ok(/588266/.test(kt) && /Açık alternatif tarif\s+\d+ \/ \d+/.test(kt), 'save: build ve açık alt tarif sayısı okundu');
    ok(/Depot kademesi\s+60\/dk/.test(kt), 'save: Depot kademesi 60/dk');
    await pg.selectOption('#qPick', 'Desc_ComputerSuper_C'); await pg.fill('#qRate', '2'); await pg.click('#btnAdd'); await go('plan'); await pg.waitForSelector('#view table'); await go('alt');
    ok((await pg.locator('#view').innerText()).includes('Açılması önerilenler'), 'save: kapalı alternatif tarif önerisi');
    await go('akis'); ok((await pg.locator('#view tbody tr').count()) > 20, 'save: üretim akışı tablosu');
    ok((await pg.locator('#view').innerText()).includes('Bağlantı denetimi'), 'save: bağlantı denetimi paneli');
    await go('yerlesim'); ok((await pg.locator('#view circle').count()) > 300, 'save: yerleşim noktaları');
    await go('harita'); ok((await pg.locator('#view svg.map title').filter({ hasText: 'Kurulu fabrika' }).count()) >= 1 && (await pg.locator('[data-mapflt=bld]').count()) === 1, 'save: kurulu fabrika kümeleri haritada'); ok((await pg.locator('svg.map image[data-mach]').count()) >= 1, 'save: kurulu fabrika kümesi makine ikonu'); await pg.locator('[data-mapplants]').dispatchEvent('click'); ok((await pg.locator('svg.map image[data-plant]').count()) >= 1, 'save: kurulu santraller haritada'); await pg.uncheck('[data-mapplants]'); ok((await pg.locator('#view').innerText()).match(/Somersloop \((\d+)\/106\)/)[1] > 0, 'save: toplananlar haritaya işlendi'); await go('rehber'); ok((await pg.locator('[data-have]').count()) > 5, 'save: kurulu fabrika say/sayma listesi'); await pg.evaluate(() => document.querySelector('[data-haveall="1"]').click()); await pg.waitForTimeout(1500); ok((await pg.locator('[data-have]:checked').count()) > 5, 'save: hepsini say işaretler'); await pg.evaluate(() => document.querySelector('[data-haveall="0"]').click()); await pg.waitForTimeout(1000);
  }
  // tek tuş: oyun sonu planı (Depot ayrımı + en fazla fabrika) ve grup
  await pg.click('#btnScen'); await pg.waitForSelector('#warn [data-scen]', { timeout: 120000 }); ok((await pg.locator('#warn [data-scen]').count()) === 6, 'oyun sonu: 6 senaryo ayrı ayrı gösterilir'); await pg.locator('#warn [data-scen]').nth(1).click(); await pg.waitForSelector('#view .mcard'); await go('rehber'); await pg.waitForSelector('#view .cards');
  { const gt = await pg.locator('#view').innerText(); ok(gt.includes('harita üzerinde') && /Fabrika A/.test(gt), 'rehber: harf ve harita yönü'); ok((await pg.locator('.bcard .bsteps li').count()) > 3 && (await pg.locator('.bcard .bchain .bbox').count()) > 3, 'rehber: fabrika yapım şeması ve adımlar'); ok(/Makineler, santraller ve bant\/boru/.test(await pg.locator('#view details').filter({ hasText: 'İnşaat malzemesi' }).first().textContent()), 'inşaat malzemesine bant/boru eklendi'); await pg.locator('[data-guide]').first().click(); await pg.waitForSelector('#flowbox svg'); ok((await pg.locator('#view').innerText()).includes('Kurulacak makineler'), 'rehber: fabrika şeması ve makine listesi'); { const n0 = await pg.locator('#flowbox g.fn').count(), bb = await pg.locator('#flowbox g.fn rect').first().boundingBox(); await pg.mouse.move(bb.x + 10, bb.y + 10); await pg.mouse.down(); await pg.mouse.move(bb.x + 40, bb.y + 30, { steps: 4 }); await pg.waitForTimeout(300); const n1 = await pg.locator('#flowbox g.fn').count(); await pg.mouse.up(); ok(n0 > 0 && n0 === n1, 'rehber: modül şemasında kutuya dokununca tüm plana dönmez'); } await go('moduller'); }
  { const tx = await pg.locator('#view').innerText(); ok(/\d+ fabrika \+ merkez/.test(tx), 'oyun sonu planı: fabrikalar ve merkez (Depot doldurma payı yok)'); }
  { const n = (await pg.locator('#view .cards > .card').allInnerTexts()).filter(t => /^(Merkez|.*(fabrikası|madeni) ·)/.test(t.trim())).length; ok(n >= 2 && n <= 13, 'oyun sonu planı: otomatik fabrika sayısı makul (' + n + ')'); }
  { await go('rehber'); if (await pg.locator('[data-guide=""]').count()) await pg.click('[data-guide=""]'); await pg.locator('summary', { hasText: 'Üretim hızları nereden geliyor' }).click(); const q = pg.locator('[data-szq]').first(), it = await q.getAttribute('data-szq'); await q.fill('1200'); await pg.locator(`[data-szm="${it}"]`).fill('60'); await pg.click(`[data-szapply="${it}"]`); await pg.waitForTimeout(1500);
    const row = await pg.locator(`tr:has([data-szq="${it}"])`).first().textContent(); ok(/kullanıcı/.test(row) && /\b20\b/.test(row.replace(/\s+/g, ' ')), 'rehber: eşya başına toplam adet + süre hızı değiştirir (1200 / 60 dk = 20/dk) ' + row.replace(/\s+/g, ' ')); }
  { await go('harita'); const vb = () => pg.locator('svg.map').first().getAttribute('viewBox'), v0 = await vb(); { const bb = await pg.locator('svg.map').first().boundingBox(); await pg.locator('svg.map').first().dispatchEvent('dblclick', { clientX: bb.x + 600, clientY: bb.y + 400, bubbles: true }); } const v1 = await vb(); ok(v0 !== v1 && +v1.split(' ')[2] < +v0.split(' ')[2], 'harita: çift tık yakınlaştırır'); }
  { await go('harita'); const n0 = await pg.locator('svg.map circle').count(); await pg.check('[data-mapwater]'); ok((await pg.locator('svg.map circle').count()) >= n0 + 300, 'harita: su noktaları katmanı'); await pg.uncheck('[data-mapwater]'); ok((await pg.locator('svg.map [data-fac]').count()) >= 2 && (await pg.locator('svg.map line[stroke-dasharray] title').count()) >= 1, 'harita: plan fabrika pinleri ve bağlantı çizgileri'); }
  await go('harita'); await pg.evaluate(() => document.querySelector('svg.map [data-fac]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForSelector('.mapov.drawer .mcard'); { const pinL = (await pg.locator('svg.map [data-fac]').evaluateAll(a => a.map(g => g.dataset.fac.replace('fac:', '')))).sort().join(''); await go('zincir'); const planL = (await pg.locator('.facsec h3').allInnerTexts()).map(t => t.replace('Fabrika ', '').trim()).sort().join(''); await go('harita'); await pg.locator('svg.map [data-fac]').first().dispatchEvent('click'); await pg.waitForSelector('.mapov.drawer .mcard'); ok(pinL === planL && pinL.length > 0, 'harita pinleri Plan sekmesindeki fabrikalarla aynı harfler (' + pinL + ')'); }
  ok((await pg.locator('.mapov.drawer .mcard').count()) > 1 && (await pg.locator('.mapov.drawer').innerText()).includes('Kurulum listesi'), 'harita: fabrikaya tıklayınca fabrika paneli açılır'); { const fn = pg.locator('.mapov.drawer input[data-fid]'); await fn.fill('Demir Bakır Fabrikası'); await fn.dispatchEvent('change'); await pg.waitForSelector('.mapov.drawer .facbar button.on'); const t = await pg.locator('#view').innerText(); ok(t.includes('Demir Bakır Fabrikası') && /Kurulum listesi/.test(t) && /Yer: x -?\d+ m/.test(t) && /saat %\d+/.test(t), 'fabrika: elle ad ve kurulum listesi (koordinat, saat %)'); await go('harita'); ok((await pg.locator('svg.map').innerHTML()).includes('Demir Bakır Fabrikası'), 'harita: elle fabrika adı pinde'); await go('harita'); await pg.evaluate(() => document.querySelector('svg.map [data-fac]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForSelector('.facbar'); }
  { // fabrikayı haritada elle yerleştir; çekmecede madenden taşıma listesi
    await go('harita'); await pg.locator('svg.map [data-fac]').first().dispatchEvent('click'); await pg.waitForSelector('.mapov.drawer [data-placefac]');
    const cx0 = await pg.locator('svg.map [data-fac]').first().locator('circle').first().getAttribute('cx'), dt = await pg.locator('.mapov.drawer').innerText(); ok((await pg.locator('.mapov.drawer h4', { hasText: 'Madenden fabrikaya taşıma' }).count()) === 1 && dt.length > 0, 'çekmece: madenden fabrikaya taşıma listesi');
    await pg.locator('.mapov.drawer [data-placefac]').first().dispatchEvent('click'); await pg.waitForTimeout(200); const bb = await pg.locator('svg.map').first().boundingBox(); await pg.locator('svg.map').first().dispatchEvent('click', { clientX: bb.x + bb.width * 0.3, clientY: bb.y + bb.height * 0.3, bubbles: true }); await pg.waitForSelector('svg.map [data-fac]');
    const cx1 = await pg.locator('svg.map [data-fac]').first().locator('circle').first().getAttribute('cx'); ok(cx0 !== cx1 && (await pg.evaluate(() => /facPos/.test(localStorage.getItem('sf-state') || JSON.stringify(Object.keys(localStorage))))) !== undefined, 'harita: fabrika elle yerleştirilince pin yeri değişir (' + cx0 + ' -> ' + cx1 + ')');
  }
  { // alan ihtiyacı çekmecede
    await pg.locator('svg.map [data-fac]').first().dispatchEvent('click'); await pg.waitForSelector('.mapov.drawer [data-placefac]'); ok(/Alan ihtiyacı \(tek kat\)/.test(await pg.locator('.mapov.drawer').innerText()), 'çekmece: alan ihtiyacı');
  }
  await go('moduller'); await pg.waitForSelector('#view .card');
  await pg.selectOption('#gA', 'Desc_OreIron_C'); await pg.selectOption('#gB', 'Desc_OreCopper_C'); await pg.click('[data-gadd]'); ok((await pg.locator('[data-grm]').count()) === 1, 'fabrika grubu eklendi');
  { // makine hızı kutusu: %250'de makine sayısı azalır, %100'e dönünce geri gelir; plan yeniden hesaplanır
    await go('zincir'); await pg.waitForSelector('.mcard [data-clkp]'); const cards = pg.locator('.mcard:has([data-clkp])'), nC = await cards.count(); let pick = null, c0 = 0;
    for (let i = 0; i < nC; i++) { const v = parseInt(await cards.nth(i).locator('.cnt').innerText(), 10); if (v >= 4) { pick = await cards.nth(i).locator('[data-clkp]').getAttribute('data-clkp'); c0 = v; break; } }
    const cnt = id => pg.locator('.mcard:has([data-clkp="' + id + '"]) .cnt').first().innerText().then(x => parseInt(x, 10));
    ok(pick != null, 'makine hızı: kartta hız kutusu var'); const inp = pg.locator('[data-clkp="' + pick + '"]').first(); await inp.fill('250'); await inp.dispatchEvent('change');
    await pg.waitForFunction(([id, c]) => { const e = document.querySelector('.mcard [data-clkp="' + id + '"]'); return e && e.value === '250' && parseInt(e.closest('.mcard').querySelector('.cnt').textContent, 10) < c; }, [pick, c0], { timeout: 120000 }); ok((await cnt(pick)) < c0, 'makine hızı %250: makine sayısı azaldı ve plan yeniden hesaplandı');
    const inp2 = pg.locator('[data-clkp="' + pick + '"]').first(); await inp2.fill('100'); await inp2.dispatchEvent('change'); await pg.waitForFunction(([id, c]) => parseInt(document.querySelector('.mcard [data-clkp="' + id + '"]').closest('.mcard').querySelector('.cnt').textContent, 10) === c, [pick, c0], { timeout: 120000 }); ok(true, 'makine hızı %100: eski adet geri geldi');
  }
  { // madenci hızı kutusu kartta var ve değer korunur; oyun sonu düğmesi tek plan kurar (senaryo tablosu yok)
    await go('zincir'); ok((await pg.locator('.mcard [data-mclk]').count()) > 0, 'madenci hızı: kartta kutu var'); const mi = pg.locator('[data-mclk]').first(), mid = await mi.getAttribute('data-mclk'); await mi.fill('200'); await mi.dispatchEvent('change'); await pg.waitForFunction(id => { const e = document.querySelector('[data-mclk="' + id + '"]'); return e && e.value === '200'; }, mid, { timeout: 120000 }); ok(true, 'madenci hızı %200 uygulandı');
    await pg.click('#btnEnd'); await pg.waitForFunction(() => !/Plan hesaplanıyor/.test(document.querySelector('#warn').textContent), null, { timeout: 120000 }); ok((await pg.locator('#warn [data-scen]').count()) === 0 && (await pg.locator('.mcard').count()) > 5, 'oyun sonu düğmesi: tek plan, senaryo tablosu yok');
  }
  { // Yapım şeması sekmesi: kompakt kutular sütunlarda, aralarında oklar; ⚙ ile ayar açılır
    await go('sema'); await pg.waitForSelector('svg.gedges .ed', { state: 'attached' }); ok((await pg.locator('.gn .cn').count()) > 5 && (await pg.locator('svg.gedges .ed').count()) > 5, 'yapım şeması: kompakt kutular ve oklar çizildi');
    { const n = pg.locator('.gn').nth(4); await n.scrollIntoViewIfNeeded(); const b0 = await n.boundingBox(); await pg.mouse.move(b0.x + 30, b0.y + 8); await pg.mouse.down(); await pg.mouse.move(b0.x + 130, b0.y + 90, { steps: 6 }); await pg.mouse.up(); const b1 = await n.boundingBox(); ok(Math.abs(b1.x - b0.x - 100) < 6 && Math.abs(b1.y - b0.y - 82) < 6, 'yapım şeması: kutu sürüklenir');
      await pg.locator('[data-gz="+"]').click(); await pg.waitForSelector('svg.gedges .ed', { state: 'attached' }); ok((await pg.evaluate(() => JSON.parse(localStorage.getItem('sf-gpos') || '{}'))) && Object.keys(await pg.evaluate(() => JSON.parse(localStorage.getItem('sf-gpos') || '{}'))).length === 1, 'yapım şeması: konum kaydedildi, yakınlaştırmada korunur');
      await pg.locator('.gn input[data-bk]').first().evaluate(e => e.click()); ok((await pg.locator('.gn.built').count()) === 1, 'yapım şeması: kuruldu işareti');
      await pg.locator('[data-gfull]').click(); await pg.waitForTimeout(600); ok(await pg.evaluate(() => !!document.fullscreenElement && document.querySelectorAll('.gn').length > 5), 'yapım şeması: tam ekran'); await pg.evaluate(() => document.exitFullscreen()); await pg.waitForTimeout(400);
      await pg.locator('[data-greset]').click(); await pg.waitForSelector('svg.gedges .ed', { state: 'attached' }); ok((await pg.evaluate(() => localStorage.getItem('sf-gpos'))) === null, 'yapım şeması: düzen sıfırlanır'); }
    await pg.locator('.cn .ed summary').first().evaluate(e => e.click()); ok(await pg.locator('.cn .edp input, .cn .edp select').first().isVisible(), 'yapım şeması: ⚙ ayar kutusu açılır');
  }
  { // eşya akışı tablosu: üretim = zincire + Depot'a, inşaat sütunu, "oyunda baktım" işareti kalıcı
    await go('zincir'); const fd = pg.locator('details.why', { hasText: 'Eşya akışı' }); await fd.locator('summary').click(); const fr = await fd.locator('tbody tr').evaluateAll(a => a.map(r => [...r.children].slice(0, 8).map(c => c.textContent.trim()))), num = s => parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0;
    ok(fr.some(r => /dk|saat|gün/.test(r[5])) && (await fd.locator('tbody tr', { hasText: 'Splitter' }).count()) > 0, 'eşya akışı: depo dolma süresi ve çıkış düzeni sütunları (' + fr.length + ' satır; ' + JSON.stringify(fr.slice(0, 2)).slice(0, 260) + ')');
    ok(fr.length > 20 && fr.every(r => r[3] === '-' || Math.abs(num(r[2]) + num(r[3]) - num(r[1])) < 0.2) && fr.some(r => r[4] !== '-'), 'eşya akışı: üretim = zincire + Depot, inşaat sütunu (' + fr.length + ' eşya)');
    await fd.locator('input[data-chk]').first().check(); ok(!!(await pg.evaluate(() => localStorage.getItem('sf-chk'))), 'eşya akışı: oyunda baktım işareti kaydedilir'); await fd.locator('input[data-chk]').first().uncheck();
  }
  { // çıkış eşyaları tablosu + doğrulama özeti; her kartta "neden bu sayı" satırı; kart sürükle-bırak sırası kalıcı
    await go('zincir'); await pg.waitForSelector('.outtab tbody tr'); const sm = await pg.locator('details.why summary', { hasText: 'Çıkış eşyaları' }).innerText(); ok((await pg.locator('.outtab tbody tr').count()) > 5 && /hedef karşılanıyor/.test(sm) && (await pg.locator('.outtab .err').count()) === 0, 'çıkış eşyaları: tablo ve doğrulama özeti (' + sm.replace(/\s+/g, ' ').slice(0, 70) + ')');
    ok(/Gerek: .* makine .* yapı/.test(await pg.locator('.why2').first().innerText()), 'kart: neden bu sayı satırı');
    const cards = pg.locator('.facsec').first().locator('.mcard'), k0 = await cards.evaluateAll(c => c.slice(0, 3).map(x => x.dataset.ck)); await cards.nth(0).evaluate(e => { e.draggable = true; }); await cards.nth(0).dragTo(cards.nth(2), { targetPosition: { x: 200, y: 30 } });
    ok((await pg.locator('.facsec').first().locator('.mcard').evaluateAll(c => c[0].dataset.ck)) !== k0[0] && (await pg.evaluate(() => !!localStorage.getItem('sf-corder'))), 'kart sırası sürüklenerek değişti ve kaydedildi'); await pg.locator('[data-creset]').click(); ok((await pg.evaluate(() => localStorage.getItem('sf-corder'))) === null, 'kart düzeni sıfırlanır');
  }
  { // sıfırla: her şey silinir, başlangıç ekranı
    await pg.selectOption('#qPick', 'Desc_ComputerSuper_C'); await pg.fill('#qRate', '1'); await pg.click('#btnAdd'); const had = await pg.locator('#targets li').count(); await Promise.all([pg.waitForNavigation(), (async () => { await pg.click('#btnReset'); await pg.click('#btnReset'); })()]); await pg.waitForSelector('#tabs button.on'); await prep();
    ok(had > 0 && (await pg.locator('#targets li').count()) === 0 && (await pg.locator('#tabs button.on').getAttribute('data-tab')) === 'zincir' && (await pg.evaluate(() => localStorage.length)) === 0 && (await pg.locator('#view').innerText()).includes('Soldan oyun sonu planını kur'), 'sıfırla: plan, ayarlar ve save silindi; başlangıç ekranı');
  }
  { // sıfırdan (kayıt yüklü değil) oyun sonu planı: santraller ayrı bölümde, fabrika kartlarında tekrar edilmez
    await pg.click('#btnEnd'); await pg.waitForSelector('.powsec .mcard.plant', { timeout: 120000 }); ok((await pg.locator('.mcard.plant').count()) === (await pg.locator('.powsec .mcard.plant').count()), 'plan: santraller ayrı bölümde');
    ok((await pg.locator('details.why', { hasText: 'Tren hatları' }).locator('tbody tr').count()) >= 1, 'plan: ortak tren hatları tablosu');
    const dr = pg.locator('[data-deprate]').first(), di = await dr.getAttribute('data-deprate'); await dr.evaluate(e => { e.value = '0'; e.dispatchEvent(new Event('change', { bubbles: true })); }); ok((await pg.locator(`[data-deprate="${di}"]`).inputValue()) === '0' && /\(hep\)/.test(await pg.locator(`tr:has([data-deprate="${di}"])`).evaluate(e => e.textContent)), 'eşya akışı: Depot hızı elle, kalanı Sink');
    await pg.locator('[data-liste="1"]').click(); await pg.waitForSelector('.sade [data-lbk]'); const n0 = await pg.locator('.sade [data-lbk]').count(); await pg.locator('.sade [data-lbk]').first().check(); await pg.locator('[data-liste="0"]').click(); await pg.waitForSelector('.facsec');
    { const nm0 = pg.locator('.facsec [data-fid]').first(); await nm0.fill('Benim Fabrikam'); await nm0.dispatchEvent('change'); } await pg.locator('[data-liste="1"]').click(); await pg.waitForSelector('.sade'); ok(n0 > 20 && (await pg.locator('.sade [data-lbk]').first().isChecked()) && (await pg.locator('.sade').innerText()).includes('Benim Fabrikam'), 'sade liste: işaret ad değişince kalır'); await pg.locator('[data-liste="0"]').click();
    await go('harita'); ok((await pg.locator('svg.map [data-rail]').count()) >= 1, 'harita: ortak ray çizgileri');
  }
  const bad = errs.filter(e => !/cdn\.tailwindcss|fonts\.g|ERR_|Failed to load resource/.test(e)); ok(!bad.length, 'JS hatası yok ' + bad.join(' | '));
  await b.close(); srv.close();
})();
