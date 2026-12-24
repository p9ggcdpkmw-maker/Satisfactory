// Sayfanın sürüm damgası: planner/index.html'in yüklediği dosyaların içeriğinden hesaplanır ve adreslerinin sonuna (?v=) yazılır.
// Tarayıcı eski ve yeni dosyaları karıştırmaz; planner/app.js de eski sürümde kaydedilmiş planı bu damgadan tanıyıp yeniden kurar.
// Kullanım: planner/ ya da shared/ değişince, yayından önce `node tools/surum.cjs`. tests/surum.test.js damga eskiyse düşer.
const fs = require('fs'), path = require('path'), HTML = path.join(__dirname, '../planner/index.html'), RE = /((?:src|href)=")([^"?]+\.(?:js|css))(?:\?v=\w+)?(")/g;
const stamp = html => { const h = require('crypto').createHash('sha1'); [...html.matchAll(RE)].forEach(m => h.update(m[2]).update(fs.readFileSync(path.join(path.dirname(HTML), m[2])))); return 'v' + h.digest('hex').slice(0, 10); };
const write = html => { const v = stamp(html); return html.replace(RE, (_, a, f, b) => `${a}${f}?v=${v}${b}`); };
if (require.main === module) fs.writeFileSync(HTML, write(fs.readFileSync(HTML, 'utf8')));
module.exports = { write, HTML };
