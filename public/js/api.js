/* Serverga so'rov. window.DEMO yoqilgan bo'lsa (demo.html), server o'rnida shu brauzerning o'zi ishlaydi. */
const api = (() => {
  const demo = window.DEMO || location.protocol === 'file:';
  if (!demo) return async (action, data) => {
    let r, j;
    try { r = await fetch('api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) }); j = await r.json(); } catch { throw { code: 'offline' }; }
    if (j.error) throw { code: j.error, info: j.info };
    return j.ok;
  };
  window.DEMO = true;
  const KEY = 'barg-demo-db', mem = {}; let seen = null, sid = null, dirty = false;
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const db = { all: c => [...mem[c].values()], get: (c, i) => mem[c].get(i), put: (c, r) => { mem[c].set(r.id, r); dirty = true; }, del: (c, i) => { mem[c].delete(i); dirty = true; } };
  // Demo uchun oddiy xesh. Haqiqiy serverda scrypt ishlatiladi (server.js).
  const hash = (p, s) => { let a = 0x811c9dc5; for (const ch of s + p) a = Math.imul(a ^ ch.codePointAt(0), 16777619) >>> 0; return a.toString(16); };
  const core = ShopCore.create({ db, token, hash, saveImage: d => d });
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const fill = o => ShopCore.COLLS.forEach(c => mem[c] = new Map((o && o[c] || []).map(r => [r.id, r])));
  const save = () => { const s = JSON.stringify(Object.fromEntries(ShopCore.COLLS.map(c => [c, db.all(c)]))); try { localStorage.setItem(KEY, s); } catch (e) { if (e.name === 'QuotaExceededError' && seen) { fill(JSON.parse(seen)); throw { code: 'storageFull' }; } } seen = s; dirty = false; };
  const sync = () => { const s = read(); if (s && s !== seen) { try { fill(JSON.parse(s)); seen = s; return; } catch { /* buzilgan bo'lsa qayta to'ldiramiz */ } } if (!seen) { fill(null); shopSeed(db, core, { token }); save(); } };
  try { sid = sessionStorage.getItem('barg-sid'); } catch { /* */ }
  return async (action, data) => {
    sync(); let r;
    try { r = core.call(action, JSON.parse(JSON.stringify(data || {})), { session: sid, ip: 'demo' }); } catch (e) { if (seen) fill(JSON.parse(seen)); dirty = false; if (!e.code) console.error(e); throw { code: e.code || 'server', info: e.info }; }
    if (dirty) save();
    if (r && typeof r === 'object' && 'session' in r) { sid = r.session; try { sid ? sessionStorage.setItem('barg-sid', sid) : sessionStorage.removeItem('barg-sid'); } catch { /* */ } }
    return r === undefined ? null : JSON.parse(JSON.stringify(r));
  };
})();
