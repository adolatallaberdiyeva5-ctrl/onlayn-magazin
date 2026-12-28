/* Onlayn magazin serveri. Ishga tushirish: node server.js   (Node.js 22.13 yoki yangiroq) */
'use strict';
const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 13)) { console.error("Node.js 22.13 yoki yangiroq versiya kerak. Hozirgi: " + process.version + "\nYuklab olish: https://nodejs.org"); process.exit(1); }
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const warn = process.emitWarning; process.emitWarning = () => {};
const { DatabaseSync } = require('node:sqlite'); process.emitWarning = warn;
const Core = require('./public/js/core.js'), seed = require('./public/js/seed.js'), tg = require('./telegram.js');

const PORT = Number(process.env.PORT) || 3000;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC = path.join(__dirname, 'public'), UPLOADS = path.join(DATA, 'uploads');
const HTTPS = process.env.HTTPS === '1'; // sayt https orqali ochilsa, cookie faqat https da yuriladi
fs.mkdirSync(UPLOADS, { recursive: true });

/* --- ma'lumotlar bazasi: har bir yozuv SQLite da, tez o'qish uchun nusxasi xotirada --- */
const sql = new DatabaseSync(path.join(DATA, 'magazin.db'));
sql.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rows (coll TEXT, id TEXT, json TEXT NOT NULL, PRIMARY KEY (coll, id))');
const qPut = sql.prepare('INSERT INTO rows (coll,id,json) VALUES (?,?,?) ON CONFLICT(coll,id) DO UPDATE SET json=excluded.json');
const qDel = sql.prepare('DELETE FROM rows WHERE coll=? AND id=?');
const mem = {};
function load() {
  for (const c of Core.COLLS) mem[c] = new Map();
  for (const r of sql.prepare('SELECT coll,id,json FROM rows').iterate()) if (mem[r.coll]) mem[r.coll].set(r.id, JSON.parse(r.json));
}
load();
const db = {
  all: c => [...mem[c].values()], get: (c, id) => mem[c].get(id),
  put: (c, row) => { mem[c].set(row.id, row); qPut.run(c, row.id, JSON.stringify(row)); },
  del: (c, id) => { mem[c].delete(id); qDel.run(c, String(id)); }
};
const token = () => crypto.randomBytes(16).toString('hex');
const queue = []; // Telegram navbati
const core = Core.create({
  db, token, tg: queue,
  hash: (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex'),
  saveImage: d => {
    const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(d), name = token() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
    fs.writeFileSync(path.join(UPLOADS, name), Buffer.from(m[2], 'base64'));
    return '/uploads/' + name;
  }
});
const tx = fn => { sql.exec('BEGIN'); try { const r = fn(); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } };
if (!db.get('settings', 'shop')) tx(() => seed(db, core, { token }));
db.all('sessions').filter(s => Date.now() - s.at > 30 * Core.DAY).forEach(s => db.del('sessions', s.id));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
const HEAD = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob: https://tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
};
const json = (res, code, body, extra) => { res.writeHead(code, { ...HEAD, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra }); res.end(JSON.stringify(body)); };

function api(req, res, action) {
  // Boshqa saytdagi forma JSON yubora olmaydi, shu bilan CSRF to'siladi
  if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 405, { error: 'forbidden' });
  const parts = []; let size = 0, dead = false;
  req.on('data', c => { size += c.length; if (dead) return; if (size > 4e6) { dead = true; json(res, 413, { error: 'tooBig' }, { Connection: 'close' }); req.destroy(); } else parts.push(c); });
  req.on('error', () => {});
  req.on('end', async () => {
    if (dead) return;
    let data; try { data = JSON.parse(Buffer.concat(parts).toString() || '{}'); } catch { return json(res, 400, { error: 'badRequest' }); }
    const session = (/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || '') || [])[1];
    try {
      const one = (a, d) => { const r = tx(() => core.call(a, d, { session, ip: req.socket.remoteAddress })); if (queue.length) tg.flush(queue); return r; };
      const out = await tg.handle(action, data, one), extra = {};
      if (out && typeof out === 'object' && 'session' in out) {
        extra['Set-Cookie'] = `sid=${out.session || ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${out.session ? 2592000 : 0}${HTTPS ? '; Secure' : ''}`;
        delete out.session;
      }
      json(res, 200, { ok: out === undefined ? null : out }, extra);
    } catch (e) {
      queue.length = 0; load(); // yarim qolgan o'zgarish xotirada qolmasin
      if (e instanceof Core.ShopError) return json(res, e.code === 'needLogin' ? 401 : 400, { error: e.code, info: e.info });
      console.error(e); json(res, 500, { error: 'server' });
    }
  });
}
function file(req, res, base, rel) {
  const f = path.join(base, rel);
  if (!f.startsWith(base + path.sep)) { res.writeHead(403, HEAD); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404, { ...HEAD, 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { ...HEAD, 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': base === UPLOADS || rel.endsWith('.woff2') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    res.end(buf);
  });
}
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (p.includes('\0')) { res.writeHead(400); return res.end(); }
  if (p.startsWith('/api/')) return api(req, res, p.slice(5));
  if (p.startsWith('/uploads/')) return file(req, res, UPLOADS, p.slice(9));
  file(req, res, PUBLIC, p === '/' ? 'index.html' : p.slice(1));
});
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `${PORT}-port band. Boshqasini tanlang: PORT=3001 node server.js` : e); process.exit(1); });
server.listen(PORT, () => console.log(`\n  Onlayn magazin ishga tushdi:  http://localhost:${PORT}\n  Admin panel:                  http://localhost:${PORT}/#admin\n  To'xtatish: Ctrl+C\n`));
