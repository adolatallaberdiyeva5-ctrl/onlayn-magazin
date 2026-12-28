const test = require('node:test'), assert = require('node:assert'), crypto = require('node:crypto');
const Core = require('../public/js/core.js'), seed = require('../public/js/seed.js');
function boot() {
  const m = {}; Core.COLLS.forEach(c => m[c] = new Map());
  const db = { all: c => [...m[c].values()], get: (c, i) => m[c].get(i), put: (c, r) => m[c].set(r.id, r), del: (c, i) => m[c].delete(i) };
  const env = { db, t: 0, token: () => crypto.randomBytes(16).toString('hex'), hash: (p, s) => crypto.createHash('sha256').update(p + s).digest('hex'), saveImage: x => x };
  env.now = () => Date.now() + env.t;
  const core = Core.create(env); seed(db, core, env);
  const login = (l, p) => { const session = core.call('login', { login: l, password: p }, {}).session; return (a, d) => core.call(a, d, { session }); };
  return { db, env, core, login, admin: login('admin123', '123456789'), me: login('90 000 00 01', 'demo12345') };
}
const code = c => e => e.code === c;
const IMG = 'data:image/png;base64,iVBORw0KGgo=';
const body = (o) => ({ items: [{ id: 'cap', size: 'Standart', qty: 2 }], pay: 'cash', name: 'Test', phone: '901234567', address: { text: 'Toshkent, 1-uy', lat: 41.3, lng: 69.2 }, ...o });

test('huquqlar: mijoz va mehmon admin amallarini bajara olmaydi', () => {
  const { core, me } = boot();
  for (const a of ['admin.stats', 'admin.orders', 'admin.customers', 'admin.product.save']) { assert.throws(() => core.call(a, {}, {}), code('needLogin')); assert.throws(() => me(a), code('forbidden')); }
  assert.throws(() => me('admin.admin.add', { login: 'x123', name: 'aa', password: '12345678' }), code('forbidden'));
  assert.throws(() => core.call('constructor', {}, {}), code('notFound'));
});
test("naqd buyurtma: narx serverda, qoldiq kamayadi, 3 kun ichida qaytarish", () => {
  const { me, admin, db, env } = boot(), left = () => db.get('products', 'cap').sizes[0].stock, was = left();
  const o = me('order.create', body({ items: [{ id: 'cap', size: 'Standart', qty: 2, price: 1 }] }));
  assert.equal(o.total, 89000 * 2 + 25000); assert.equal(left(), was - 2);
  assert.throws(() => me('order.return', { id: o.id, items: [{ i: 0, qty: 1 }], reason: 'abc' }), code('badStep'));
  for (const to of ['confirmed', 'shipping', 'delivered']) admin('admin.order.next', { id: o.id, to });
  assert.equal(me('order.get', { id: o.id }).payStatus, 'paid');
  env.t = 3 * Core.DAY + 1000;
  assert.throws(() => me('order.return', { id: o.id, items: [{ i: 0, qty: 1 }], reason: 'abc' }), code('returnLate'));
  env.t = 3 * Core.DAY - 1000;
  assert.throws(() => me('order.return', { id: o.id, items: [{ i: 0, qty: 3 }], reason: 'abc' }), code('badNumber'));
  me('order.return', { id: o.id, items: [{ i: 0, qty: 1 }], reason: 'abc' });
  admin('admin.order.return', { id: o.id, to: 'approved' }); admin('admin.order.return', { id: o.id, to: 'completed' });
  assert.equal(left(), was - 1); assert.throws(() => admin('admin.order.return', { id: o.id, to: 'completed' }), code('badStep'));
});
test("karta: to'lov tasdiqlanmaguncha jo'natilmaydi", () => {
  const { me, admin } = boot(), o = me('order.create', body({ pay: 'card' }));
  admin('admin.order.next', { id: o.id, to: 'confirmed' });
  assert.throws(() => admin('admin.order.next', { id: o.id, to: 'shipping' }), code('notPaid'));
  assert.throws(() => me('order.claimPaid', { id: o.id }), code('needReceipt'));
  me('order.claimPaid', { id: o.id, receipt: IMG }); admin('admin.order.pay', { id: o.id, to: 'paid' });
  admin('admin.order.next', { id: o.id, to: 'shipping' });
  assert.equal(admin('admin.order.cancel', { id: o.id }).payStatus, 'refund_due');
});
test("buyurtma cheklovlari", () => {
  const { me, core } = boot();
  assert.throws(() => me('order.create', body({ items: [{ id: 'cap', size: 'Standart', qty: 99 }] })), code('noStock'));
  assert.throws(() => me('order.create', body({ items: [{ id: 'cap', size: 'Standart', qty: 9 }, { id: 'cap', size: 'Standart', qty: 9 }] })), code('noStock'));
  assert.throws(() => me('order.create', body({ items: [{ id: 'cap', size: 'Standart', qty: -1 }] })), code('badNumber'));
  assert.throws(() => me('order.create', body({ address: { text: '' } })), code('needAddress'));
  assert.throws(() => me('order.create', body({ expected: 5 })), code('priceChanged'));
  const s = core.call('register', { name: 'Yangi', phone: '+998 91 111 22 33', password: '12345678' }, {}).session;
  const o = me('order.create', body());
  for (const a of ['order.get', 'order.cancel', 'order.receipt']) assert.throws(() => core.call(a, { id: o.id }, { session: s }), code('notFound'));
  assert.throws(() => core.call('review.add', { productId: 'cap', rating: 5, text: 'zor' }, { session: s }), code('buyFirst'));
});
test("qo'shimcha admin: qo'shish, cheklov, o'chirish", () => {
  const { admin, login } = boot(), a = admin('admin.admin.add', { login: 'yordamchi', name: 'Yordamchi', password: '12345678' });
  const h = login('yordamchi', '12345678'); assert.ok(h('admin.stats', { days: 7 }).products.length);
  assert.throws(() => h('admin.admin.add', { login: 'abc', name: 'aa', password: '12345678' }), code('forbidden'));
  admin('admin.admin.delete', { id: a.id }); assert.throws(() => h('admin.stats'), code('needLogin'));
  assert.throws(() => admin('admin.admin.delete', { id: 'owner' }), code('ownerKeep'));
});
test("statistika kunlik yig'indisi umumiy tushumga teng; demo tozalanadi", () => {
  const { admin, me, db } = boot(), was = db.get('products', 'cap').sizes[0].stock; me('order.create', body());
  for (const days of [7, 30, 90]) { const s = admin('admin.stats', { days }); assert.equal(s.series.reduce((a, x) => a + x.v, 0), s.now.revenue); assert.equal(s.products.reduce((a, x) => a + x.revenue, 0), s.now.revenue); }
  admin('admin.demo.clear'); assert.equal(db.all('orders').length, 0); assert.equal(db.all('notifs').length, 0); assert.equal(db.get('products', 'cap').sizes[0].stock, was); assert.equal(admin('admin.stats', { days: 30 }).now.revenue, 0); assert.throws(() => me('order.mine'), code('needLogin'));
});
test('login: 5 xato urinishdan keyin kutish', () => {
  const { core } = boot(); const go = p => core.call('login', { login: 'admin123', password: p }, { ip: '9' });
  for (let i = 0; i < 5; i++) assert.throws(() => go('xato'), code('badLogin'));
  assert.throws(() => go('123456789'), code('tooMany'));
});
test('telegram: buyurtma navbatga tushadi, kalit va ichki amallar yopiq', () => {
  const { env, core, admin, me } = boot(); const q = env.tg = [];
  me('order.create', body()); assert.equal(q.length, 0); // bot ulanmagan
  assert.throws(() => me('admin.tg'), code('forbidden')); assert.throws(() => me('_tg.get'), code('forbidden'));
  admin('_tg.set', { token: 'SIR', bot: 'b' }); admin('_tg.add', { chats: [{ id: '7', name: 'A' }] });
  me('order.create', body({ note: 'tez' }));
  assert.equal(q.length, 1); assert.match(q[0].text, /Yangi buyurtma №\d+[\s\S]*× 2: 178 000[\s\S]*Jami: 203 000[\s\S]*\+998901234567[\s\S]*Toshkent, 1-uy[\s\S]*tez/);
  assert.ok(!JSON.stringify([admin('admin.tg'), admin('init'), core.call('init', {}, {}), admin('admin.settings.save', admin('init').settings)]).includes('SIR'));
  admin('admin.tg.off'); me('chat.send', { text: 'salom' }); assert.equal(q.length, 1);
});
