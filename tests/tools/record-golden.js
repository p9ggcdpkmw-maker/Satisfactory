// Altın kayıtları ELLE üretir (testler bunu asla otomatik yapmaz). Kayıt "eski motor çıktısı"dır;
// doğruluk kanıtı DEĞİLDİR. Çalıştır: npm run golden:record
const fs = require('fs');
const path = require('path');
const cases = require('../helpers/cases');
const { runAutopilot, runCockpit } = require('../helpers/run-engines');
const dir = path.resolve(__dirname, '../golden');
const meta = { source: 'eski motor çıktısı (karakterizasyon)', verified: false, note: 'Beklenen doğru sonuç değildir. Doğrulama için docs/faz0 ve Docs.json/oyun içi ölçüm gerekir.' };
const ap = {}, ck = {};
cases.forEach(c => { ap[c.id] = runAutopilot(c); ck[c.id] = runCockpit(c); });
fs.writeFileSync(path.join(dir, 'autopilot.json'), JSON.stringify({ meta, cases: ap }, null, 2) + '\n');
fs.writeFileSync(path.join(dir, 'cockpit.json'), JSON.stringify({ meta, cases: ck }, null, 2) + '\n');
console.log('yazıldı:', Object.keys(ap).length, 'vaka x 2 motor');
