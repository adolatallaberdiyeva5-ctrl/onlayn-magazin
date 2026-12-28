/* demo.html: server kerak bo'lmagan, bitta fayldan iborat namoyish nusxasi. Ma'lumotlar faqat shu brauzerda saqlanadi. */
const fs = require('node:fs'), path = require('node:path'), P = path.join(__dirname, 'public'), read = f => fs.readFileSync(path.join(P, f), 'utf8');
let html = read('index.html');
html = html.replace(/<link rel="icon"[^>]*>/, () => `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(read('favicon.svg'))}">`)
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => { let c = read(f); if (f.includes('leaflet')) c = c.replace(/url\(images\/[^)]+\)/g, 'none'); c = c.replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, x) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(P, x)).toString('base64')})`); return `<style>\n${c}\n</style>`; })
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/gi, '<\\/script').replace(/\/\/# sourceMappingURL.*/g, '')}\n</script>`)
  .replace('</title>', `</title>\n<meta name="claude:search" content="Onlayn kiyim magazini demosi: katalog, qidiruv, savat, buyurtma, chat va admin panel. O'zbek va rus tilida, kunduzgi och yashil va tungi to'q yashil rejimda. Online clothing store demo with customer shop and admin panel.">`)
  .replace('<body>', '<body>\n<script>window.DEMO = true;</script>');
fs.writeFileSync(path.join(__dirname, 'demo.html'), html); console.log('demo.html', Math.round(html.length / 1024) + ' KB');
