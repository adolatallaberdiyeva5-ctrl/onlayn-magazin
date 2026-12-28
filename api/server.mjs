/* Vercel uchun server. Mantiq public/js/core.js da, ma'lumotlar Postgres da (Neon yoki boshqa).
   Har yozuv alohida qator. Butun bazaning 'versiya' raqami bor: o'qilgandan keyin boshqa so'rov yozib qo'ygan bo'lsa,
   amal bekor qilinib, yangi ma'lumot ustida qaytadan bajariladi. Shunda bitta dona ikki marta sotilmaydi. */
import crypto from 'node:crypto';
import pg from 'pg';
import Core from '../public/js/core.js';
import seed from '../public/js/seed.js';
import tg from '../telegram.js';

const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
// Sinov (preview) deploylari haqiqiy mijozlar jadvaliga tegmasin
const P = process.env.VERCEL_ENV === 'preview' ? 'sinov_' : 'magazin_';
const REF = 'fayl:', TRIES = 12;
const pool = URL_ ? new pg.Pool({ connectionString: URL_, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 }) : null;
if (pool) pool.on('error', e => console.error('baza ulanishi uzildi:', e.message));

const token = () => crypto.randomBytes(16).toString('hex');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
let cache = { ver: 0, rows: new Map() }; // coll|id -> json matni

async function tx(fn) {
  const c = await pool.connect(); let bad;
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { bad = e; await c.query('ROLLBACK').catch(() => {}); throw e; }
  finally { c.release(bad && !bad.code ? true : undefined); }
}
async function read() {
  const base = cache;
  // Bitta so'rov: versiya va qatorlar aynan bir lahzaga tegishli bo'ladi
  const { rows } = await pool.query(`SELECT m.ver, r.coll, r.id, r.json FROM ${P}meta m LEFT JOIN ${P}rows r ON r.ver > $1`, [base.ver]);
  if (!rows.length) return null;
  const ver = Number(rows[0].ver); if (ver === base.ver) return base;
  const next = new Map(base.rows);
  for (const r of rows) if (r.coll) { const k = r.coll + '|' + r.id; if (r.json === null) next.delete(k); else next.set(k, r.json); }
  const got = { ver, rows: next }; if (ver > cache.ver) cache = got;
  return got;
}
async function write(c, s, ver) {
  const ch = [...s.changed.values()];
  if (ch.length) await c.query(`INSERT INTO ${P}rows (coll, id, json, ver) SELECT u.c, u.i, u.j, $4::bigint FROM unnest($1::text[], $2::text[], $3::text[]) AS u(c, i, j) ON CONFLICT (coll, id) DO UPDATE SET json = excluded.json, ver = excluded.ver`,
    [ch.map(x => x[0]), ch.map(x => x[1]), ch.map(([k, i]) => { const row = s.db.get(k, i); return row ? JSON.stringify(row) : null; }), ver]);
  for (const [name, type, buf] of s.files) await c.query(`INSERT INTO ${P}files (name, type, data) VALUES ($1, $2, $3)`, [name, type, buf]);
  if (s.drop.length) await c.query(`DELETE FROM ${P}files WHERE name = ANY($1)`, [s.drop]);
}
async function boot() {
  await tx(async c => {
    await c.query('SELECT pg_advisory_xact_lock(74120031)'); // birinchi so'rovlar birga kelsa, bittasi yaratadi
    await c.query(`CREATE TABLE IF NOT EXISTS ${P}meta (one boolean PRIMARY KEY DEFAULT true CHECK (one), ver bigint NOT NULL);
      CREATE TABLE IF NOT EXISTS ${P}rows (coll text, id text, json text, ver bigint NOT NULL, PRIMARY KEY (coll, id));
      CREATE INDEX IF NOT EXISTS ${P}rows_ver ON ${P}rows (ver);
      CREATE TABLE IF NOT EXISTS ${P}files (name text PRIMARY KEY, type text NOT NULL, data bytea NOT NULL);
      CREATE TABLE IF NOT EXISTS ${P}attempts (key text PRIMARY KEY, json text NOT NULL, at timestamptz NOT NULL DEFAULT now())`);
    if ((await c.query(`SELECT 1 FROM ${P}meta`)).rowCount) return;
    const s = session(new Map(), new Map()); seed(s.db, s.core, { token });
    if (process.env.ADMIN_PASSWORD) { const o = s.db.get('users', 'owner'); o.pass = hash(process.env.ADMIN_PASSWORD, o.salt); s.db.put('users', o); }
    await write(c, s, 1); await c.query(`INSERT INTO ${P}meta (ver) VALUES (1)`);
  });
  cache = { ver: 0, rows: new Map() }; return read();
}
async function state() {
  try { return await read() || await boot(); } catch (e) { if (e.code === '42P01') return boot(); throw e; } // jadval hali yo'q
}
/* Bitta so'rov uchun xotiradagi baza. Rasm va cheklar alohida jadvalda, bu yerda faqat havolasi. */
function session(rows, attempts) {
  const mem = {}, s = { changed: new Map(), files: [], drop: [], tg: [] };
  for (const c of Core.COLLS) mem[c] = new Map();
  for (const [k, j] of rows) { const i = k.indexOf('|'), c = k.slice(0, i); if (mem[c]) mem[c].set(k.slice(i + 1), JSON.parse(j)); }
  const keep = (d, pre = '') => { const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(d), name = pre + token() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]); s.files.push([name, 'image/' + m[1], Buffer.from(m[2], 'base64')]); return name; };
  const db = {
    all: c => [...mem[c].values()], get: (c, id) => mem[c].get(id),
    put(c, row) {
      if (c === 'receipts' && !row.data.startsWith(REF)) row = { ...row, data: REF + keep(row.data, 'chek-') };
      mem[c].set(row.id, row); s.changed.set(c + '|' + row.id, [c, row.id]);
    },
    del(c, id) { const old = mem[c].get(id); if (!old) return; if (c === 'receipts') s.drop.push(old.data.slice(REF.length)); mem[c].delete(id); s.changed.set(c + '|' + id, [c, id]); }
  };
  s.db = db; s.core = Core.create({ db, tg: s.tg, token, hash, attempts, saveImage: d => '/uploads/' + keep(d) });
  return s;
}
async function run(action, data, sid, ip) {
  // Parol terish urinishlari bazada: funksiya nusxalari xotirasi umumiy emas
  let lock = null, tries = null;
  if (action === 'login') {
    lock = crypto.createHash('sha256').update(ip + '|' + String(data && data.login).trim().toLowerCase()).digest('hex');
    await state(); const r = await pool.query(`SELECT json FROM ${P}attempts WHERE key = $1`, [lock]); if (r.rowCount) tries = JSON.parse(r.rows[0].json);
  }
  for (let i = 0; i < TRIES; i++) {
    const st = await state(), attempts = new Map(tries || []), s = session(st.rows, attempts); let out;
    try { out = s.core.call(action, data, { session: sid, ip }); }
    catch (e) {
      if (lock && e.code === 'badLogin') { await pool.query(`INSERT INTO ${P}attempts (key, json) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET json = excluded.json, at = now()`, [lock, JSON.stringify([...attempts])]); await pool.query(`DELETE FROM ${P}attempts WHERE at < now() - interval '1 day'`); }
      throw e;
    }
    if (typeof out === 'string' && out.startsWith(REF)) {
      const f = (await pool.query(`SELECT type, data FROM ${P}files WHERE name = $1`, [out.slice(REF.length)])).rows[0];
      if (!f) throw new Core.ShopError('notFound'); return `data:${f.type};base64,${f.data.toString('base64')}`;
    }
    if (!s.changed.size && !s.files.length) return out;
    const ok = await tx(async c => {
      if (s.changed.size) { const v = await c.query(`UPDATE ${P}meta SET ver = ver + 1 WHERE ver = $1`, [st.ver]); if (!v.rowCount) return false; }
      await write(c, s, st.ver + 1); return true;
    });
    if (ok) { await tg.flush(s.tg); if (lock && tries) await pool.query(`DELETE FROM ${P}attempts WHERE key = $1`, [lock]); return out; }
    await new Promise(r => setTimeout(r, 15 + Math.random() * 60 * (i + 1)));
  }
  throw new Core.ShopError('busy');
}

const q1 = v => Array.isArray(v) ? v[0] : v;
export default async function handler(req, res) {
  const send = (code, body, extra) => { res.statusCode = code; for (const [k, v] of Object.entries({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra })) res.setHeader(k, v); res.end(JSON.stringify(body)); };
  const u = new URL(req.url, 'http://x'), action = q1(req.query && req.query.action) || u.searchParams.get('action') || '', file = q1(req.query && req.query.file) || u.searchParams.get('file');
  if (!pool) return send(503, { error: 'noDb' });
  try {
    if (file) {
      const ok = /^[a-f0-9]{32}\.(png|jpg|webp)$/.test(file) && ['GET', 'HEAD'].includes(req.method); // cheklar ('chek-...') bu yerdan ochilmaydi
      const f = ok ? (await pool.query(`SELECT type, data FROM ${P}files WHERE name = $1`, [file])).rows[0] : null;
      if (!f) { res.statusCode = 404; res.setHeader('Cache-Control', 'no-store'); return res.end('404'); }
      res.setHeader('Content-Type', f.type); res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable'); return res.end(f.data);
    }
    // Boshqa saytdagi forma JSON yubora olmaydi, shu bilan CSRF to'siladi
    if (req.method !== 'POST' || !/^application\/json/.test(req.headers['content-type'] || '')) return send(405, { error: 'forbidden' });
    let data; try { data = req.body; if (typeof data === 'string') data = JSON.parse(data || '{}');  } catch { return send(400, { error: 'badRequest' }); }
    const sid = (/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || '') || [])[1], ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    let out = await tg.handle(action, data, (a, d) => run(a, d, sid, ip)); const extra = {};
    if (out && typeof out === 'object' && 'session' in out) {
      extra['Set-Cookie'] = `sid=${out.session || ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${out.session ? 2592000 : 0}`;
      const { session: _, ...rest } = out; out = rest;
    }
    if (action === 'init') out = { ...out, slowPoll: true };
    return send(200, { ok: out === undefined ? null : out }, extra);
  } catch (e) {
    if (e instanceof Core.ShopError) return send(e.code === 'needLogin' ? 401 : e.code === 'busy' ? 503 : 400, { error: e.code, info: e.info });
    console.error(e); return send(500, { error: 'server' });
  }
}
