/* Birinchi ishga tushishda yoziladigan demo ma'lumotlar. Sayt ishlagandan keyin hammasi admin panelda o'zgartiriladi. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f; else root.shopSeed = f; })(typeof self !== 'undefined' ? self : this, function (db, core, env) {
  const DAY = 864e5, now = Date.now();
  let s = 20260; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(rnd() * a.length)];
  const nid = () => env.token().slice(0, 12);
  const t = (uz, ru) => ({ uz, ru });

  db.put('settings', { id: 'shop', demo: true, name: t('Barg', 'Барг'),
    about: t("Har kunlik kiyim, poyabzal va aksessuarlar. O'lchamni tanlang, manzilni xaritada belgilang, kuryer olib boradi.", 'Повседневная одежда, обувь и аксессуары. Выберите размер, отметьте адрес на карте, курьер привезёт.'),
    address: t("Manzil hali kiritilmagan", 'Адрес пока не указан'), hours: t('Har kuni 9:00 dan 21:00 gacha', 'Ежедневно с 9:00 до 21:00'),
    phone: '+998 00 000 00 00', cardNumber: '0000 0000 0000 0000', cardHolder: '', deliveryFee: 25000, freeFrom: 600000, returnDays: 3 });

  [['men', 'Erkaklar', 'Мужчинам'], ['women', 'Ayollar', 'Женщинам'], ['kids', 'Bolalar', 'Детям'], ['shoes', 'Poyabzal', 'Обувь'], ['acc', 'Aksessuarlar', 'Аксессуары']]
    .forEach(([id, uz, ru], i) => db.put('categories', { id, sort: i + 1, name: t(uz, ru) }));

  const L = ['S', 'M', 'L', 'XL', 'XXL'], W = ['XS', 'S', 'M', 'L'], K = ['104', '110', '116', '122', '128'], M = ['40', '41', '42', '43', '44'], F = ['36', '37', '38', '39', '40'], J = ['30', '32', '34', '36'], ONE = ['Standart'];
  const cotton = t('Paxta 95%, elastan 5%', 'Хлопок 95%, эластан 5%');
  const P = [
    ['atlas', 'women', 'atlas:forest', W, 489000, 0, t("Atlas ko'ylak", 'Платье из атласа'), t("To'q yashil, rangli naqsh", 'Тёмно-зелёный, цветной узор'), t('Viskoza 70%, ipak 30%', 'Вискоза 70%, шёлк 30%'), t("Ikat naqshli keng bichimli ko'ylak. Yengi tirsakkacha, bo'yni yumaloq, etagi pastga kengayadi. Bayramga ham, issiq kunda ko'chaga ham mos.", 'Свободное платье с узором икат. Рукав до локтя, круглый вырез, расклешённый низ. Подходит и для праздника, и для прогулки в жару.')],
    ['hoodie', 'men', 'hoodie:sage', L, 329000, 399000, t('Kapyushonli xudi', 'Худи с капюшоном'), t('Och yashil', 'Светло-зелёный'), t('Paxta 80%, poliester 20%', 'Хлопок 80%, полиэстер 20%'), t("Ichi momiq, qalin xudi. Oldida katta cho'ntagi bor, kapyushoni ikki qavatli. Erkin bichim, odatdagi o'lchamingizni oling.", 'Плотное худи с начёсом. Большой карман спереди, двойной капюшон. Свободный крой, берите свой обычный размер.')],
    ['denim', 'men', 'jacket:denim', L, 549000, 0, t('Jinsi kurtka', 'Джинсовая куртка'), t("Ko'k", 'Синий'), t('Paxta 100%', 'Хлопок 100%'), t("Klassik bichimdagi jinsi kurtka. Ko'kragida ikkita cho'ntak, metall tugmalar, belida sozlagich. Bahor va kuz uchun.", 'Джинсовая куртка классического кроя. Два нагрудных кармана, металлические пуговицы, регулировка на поясе. Для весны и осени.')],
    ['trench', 'women', 'coat:sand', W, 899000, 1090000, t('Belbog\'li plash', 'Тренч с поясом'), t('Qum rang', 'Песочный'), t('Paxta 65%, poliester 35%', 'Хлопок 65%, полиэстер 35%'), t("Tizzadan pastga tushadigan plash. Matosi yengil yomg'irni o'tkazmaydi, belbog'i bilan qomatga moslanadi.", 'Тренч ниже колена. Ткань не пропускает лёгкий дождь, пояс подгоняет силуэт по фигуре.')],
    ['tee', 'men', 'tshirt:white', L, 99000, 0, t('Oq futbolka', 'Белая футболка'), t('Oq', 'Белый'), cotton, t("Zich to'qilgan oq futbolka, ichi ko'rinmaydi. Yoqasi cho'zilib ketmasligi uchun ikki qator tikilgan.", 'Белая футболка из плотного трикотажа, не просвечивает. Горловина прошита двойной строчкой и не растягивается.')],
    ['jeans', 'men', 'jeans:navy', J, 359000, 0, t("To'g'ri jinsi shim", 'Прямые джинсы'), t("To'q ko'k", 'Тёмно-синий'), t('Paxta 98%, elastan 2%', 'Хлопок 98%, эластан 2%'), t("Beli o'rtacha, pochasi to'g'ri tushadi. Mato biroz cho'ziladi. O'lcham beli aylanasi bo'yicha, dyuymda.", 'Средняя посадка, прямой крой. Ткань слегка тянется. Размер указан по обхвату талии в дюймах.')],
    ['shirt', 'men', 'shirt:sky', L, 249000, 0, t("Oksford ko'ylak", 'Рубашка оксфорд'), t('Havorang', 'Голубой'), t('Paxta 100%', 'Хлопок 100%'), t("Oksford matodan uzun yengli ko'ylak. Ko'kragida bitta cho'ntak. Ishga ham, jinsi bilan ham kiysa bo'ladi.", 'Рубашка из ткани оксфорд с длинным рукавом. Один нагрудный карман. Подходит и для работы, и с джинсами.')],
    ['sweater', 'women', 'sweater:brick', W, 319000, 379000, t('Naqshli sviter', 'Свитер с узором'), t("G'isht rang", 'Кирпичный'), t('Jun 40%, akril 60%', 'Шерсть 40%, акрил 60%'), t("Romb naqshli issiq sviter. Yengi va etagi rezinka to'qima bilan tugaydi. 30 darajada, qo'lda yuving.", 'Тёплый свитер с узором из ромбов. Манжеты и низ связаны резинкой. Стирать вручную при 30 градусах.')],
    ['pleated', 'women', 'skirt:forest', W, 229000, 0, t('Taxlama yubka', 'Плиссированная юбка'), t("To'q yashil", 'Тёмно-зелёный'), t('Poliester 100%', 'Полиэстер 100%'), t("Boldirgacha tushadigan mayda taxlama yubka. Beli rezinkali, dazmol talab qilmaydi.", 'Юбка в мелкую складку длиной до икры. Пояс на резинке, глажка не нужна.')],
    ['rose', 'women', 'dress:rose', W, 379000, 0, t("Yozgi ko'ylak", 'Летнее платье'), t('Pushti', 'Розовый'), t("Zig'ir 55%, paxta 45%", 'Лён 55%, хлопок 45%'), t("Beli ajratilgan, etagi keng yengil ko'ylak. Zig'ir aralash mato issiqda havo o'tkazadi.", 'Лёгкое платье с отрезной талией и широкой юбкой. Ткань со льном дышит в жару.')],
    ['kidtee', 'kids', 'tshirt:ochre', K, 79000, 0, t('Bolalar futbolkasi', 'Детская футболка'), t('Sariq', 'Жёлтый'), t('Paxta 100%', 'Хлопок 100%'), t("Yumshoq paxtadan futbolka. O'lcham bolaning bo'yi bo'yicha, santimetrda.", 'Футболка из мягкого хлопка. Размер указан по росту ребёнка в сантиметрах.')],
    ['kidhoodie', 'kids', 'hoodie:sky', K, 199000, 239000, t('Bolalar xudisi', 'Детское худи'), t('Havorang', 'Голубой'), t('Paxta 80%, poliester 20%', 'Хлопок 80%, полиэстер 20%'), t("Ichi momiq issiq xudi. O'lcham bolaning bo'yi bo'yicha, santimetrda.", 'Тёплое худи с начёсом. Размер указан по росту ребёнка в сантиметрах.')],
    ['runners', 'shoes', 'sneakers:forest', M, 459000, 0, t('Yengil krossovka', 'Лёгкие кроссовки'), t('Yashil', 'Зелёный'), t("To'r mato, EVA taglik", 'Сетка, подошва EVA'), t("Har kuni yurish uchun yengil krossovka. Usti havo o'tkazadigan to'r mato, tagi yumshoq.", 'Лёгкие кроссовки на каждый день. Верх из дышащей сетки, мягкая подошва.')],
    ['boots', 'shoes', 'boots:brown', F, 689000, 0, t('Charm etik', 'Кожаные ботинки'), t('Jigarrang', 'Коричневый'), t('Tabiiy charm', 'Натуральная кожа'), t("Yonida rezinkasi bor charm etik, oson kiyiladi. Poshnasi past, tagi sirpanmaydi.", 'Кожаные ботинки с резинкой сбоку, легко надеваются. Низкий каблук, нескользящая подошва.')],
    ['bag', 'acc', 'bag:brown', ONE, 419000, 0, t('Charm sumka', 'Кожаная сумка'), t('Jigarrang', 'Коричневый'), t('Tabiiy charm', 'Натуральная кожа'), t("Qopqoqli, qulflanadigan sumka. Ichida ikkita bo'lim va zamokli cho'ntak bor, A4 qog'oz sig'adi.", 'Сумка с клапаном и замком. Внутри два отделения и карман на молнии, помещается формат A4.')],
    ['cap', 'acc', 'cap:coal', ONE, 89000, 0, t('Kepka', 'Кепка'), t('Qora', 'Чёрный'), t('Paxta 100%', 'Хлопок 100%'), t("Orqasidan sozlanadigan paxta kepka. Aylanasi 55 dan 60 sm gacha.", 'Хлопковая кепка с регулировкой сзади. Обхват от 55 до 60 см.')],
    ['scarf', 'acc', 'scarf:ochre', ONE, 149000, 189000, t('Issiq sharf', 'Тёплый шарф'), t('Sariq', 'Горчичный'), t('Jun 30%, akril 70%', 'Шерсть 30%, акрил 70%'), t("Uchlari popukli yumshoq sharf. Uzunligi 180 sm, eni 30 sm.", 'Мягкий шарф с бахромой. Длина 180 см, ширина 30 см.')]
  ];
  P.forEach(([id, cat, a, sizes, price, oldPrice, name, color, material, desc], i) => db.put('products', {
    id, demo: true, categoryId: cat, name, color, material, desc, price, oldPrice, images: ['art:' + a, 'art:' + a + ':zoom'], active: true, views: 40 + Math.floor(rnd() * 260), createdAt: now - (i + 2) * DAY,
    sizes: sizes.map(size => ({ size, stock: size === 'Standart' ? 14 : Math.floor(rnd() * 14) + (rnd() > .15 ? 2 : 0) }))
  }));

  db.put('users', core.makeUser({ id: 'owner', role: 'admin', owner: true, login: 'admin123', name: 'Bosh admin', password: '123456789' }));
  const names = ['Demo mijoz 1', 'Demo mijoz 2', 'Demo mijoz 3', 'Demo mijoz 4', 'Demo mijoz 5', 'Demo mijoz 6'];
  const spots = [[41.3111, 69.2797], [41.3385, 69.3347], [41.2856, 69.2034], [39.6542, 66.9597], [40.7821, 72.3442], [41.3264, 69.2285]];
  const where = ['Toshkent, Amir Temur xiyoboni yaqini', "Toshkent, Mirzo Ulug'bek tumani", 'Toshkent, Chilonzor tumani', 'Samarqand, Registon yaqini', 'Andijon, markaz', 'Toshkent, Shayxontohur tumani'];
  const users = names.map((name, i) => { const ph = '+99890000000' + (i + 1); const u = core.makeUser({ id: 'demo' + (i + 1), demo: true, name, phone: ph, login: ph, password: i ? env.token() : 'demo12345', address: { text: where[i], lat: spots[i][0], lng: spots[i][1] }, createdAt: now - (80 - i * 9) * DAY }); db.put('users', u); return u; });

  let no = 1000;
  const order = (u, ago, status, o) => {
    o = o || {}; const at = now - ago * DAY, n = o.items ? 0 : 1 + Math.floor(rnd() * 2.6), ids = o.items || Array.from({ length: n }, () => pick(P)[0]);
    const items = [...new Set(ids)].map(pid => { const p = db.get('products', pid); return { productId: pid, name: p.name, size: pick(p.sizes).size, qty: rnd() > .85 ? 2 : 1, price: p.price, image: p.images[0] }; });
    const subtotal = items.reduce((a, i) => a + i.qty * i.price, 0), delivery = subtotal >= 600000 ? 0 : 25000, pay = o.pay || (rnd() > .45 ? 'card' : 'cash');
    const history = [{ s: 'new', at }], hop = Math.min(ago * .3, 1) * DAY;
    if (status !== 'cancelled') ['confirmed', 'shipping', 'delivered'].slice(0, ['new', 'confirmed', 'shipping', 'delivered'].indexOf(status)).forEach((x, i) => history.push({ s: x, at: at + hop * (i + 1) * .33 }));
    else history.push({ s: 'cancelled', at: at + hop * .2 });
    const done = status === 'delivered' ? history[history.length - 1].at : null;
    const row = { id: o.id || nid(), demo: true, no: ++no, userId: u.id, name: u.name, phone: u.phone, address: u.address, note: '', pay, payStatus: o.payStatus || (pay === 'cash' ? (done ? 'paid' : 'cod') : status === 'new' || status === 'cancelled' ? 'pending' : 'paid'), status, subtotal, delivery, total: subtotal + delivery, createdAt: at, deliveredAt: done, items, history, ret: null };
    if (o.ret) row.ret = { items: [Object.assign({ i: 0 }, items[0])].map(({ image, ...x }) => x), reason: o.ret[1], amount: items[0].price * items[0].qty, status: o.ret[0], at: done + DAY, answer: '' };
    db.put('orders', row); return row;
  };
  for (let d = 74; d > 9; d -= 1 + Math.floor(rnd() * 1.6)) { const k = d < 30 ? 1 + Math.floor(rnd() * 2.4) : 1; for (let j = 0; j < k; j++) order(pick(users), d + rnd() * .5, rnd() > .07 ? 'delivered' : 'cancelled'); }
  order(users[1], 9, 'delivered', { ret: ['completed', "O'lchami kichik keldi"] });
  order(users[0], 8, 'delivered', { items: ['shirt', 'jeans'] });
  order(users[3], 6, 'delivered'); order(users[4], 5.2, 'delivered'); order(users[2], 4.4, 'delivered'); order(users[5], 4, 'delivered');
  order(users[2], 3, 'delivered', { ret: ['requested', "Rangi yoqmadi, boshqasiga almashtirmoqchiman"] });
  order(users[0], 2, 'delivered', { items: ['hoodie', 'cap'], pay: 'card' });
  order(users[4], 1.6, 'shipping'); order(users[0], 1.1, 'shipping', { items: ['runners'], pay: 'cash' });
  order(users[1], .9, 'confirmed', { pay: 'card' }); order(users[3], .4, 'new', { pay: 'cash' }); order(users[5], .1, 'new', { pay: 'cash' });

  [['atlas', 1, 5, "Matosi yengil, rangi rasmdagidek chiqdi.", ''], ['hoodie', 3, 5, "Ichi yumshoq, qishda ham issiq.", ''], ['jeans', 2, 4, "Bichimi yaxshi, uzunligi biroz ortiqcha ekan.", "Rahmat! Pochasini qisqartirib berishimiz mumkin, chatda yozing."], ['sweater', 5, 4, 'Тёплый, узор аккуратный. Немного колется.', ''], ['runners', 4, 5, "Yengil, kun bo'yi yursam ham oyog'im charchamadi.", ''], ['trench', 1, 3, 'Цвет чуть темнее, чем ожидала.', ''], ['bag', 5, 5, "Hujjatlarim bemalol sig'adi.", ''], ['shirt', 0, 5, "O'lchami aynan keldi.", '']]
    .forEach(([p, u, rating, text, reply], i) => db.put('reviews', { id: nid(), demo: true, productId: p, userId: users[u].id, rating, text, reply, hidden: false, at: now - (i * 3 + 2) * DAY }));
  const msg = (from, text, h, read) => db.put('messages', { id: nid(), demo: true, userId: 'demo1', from, name: from === 'admin' ? 'Bosh admin' : users[0].name, text, at: now - h * 36e5, read });
  msg('user', "Salom! Yashil krossovkaning 45-o'lchami bo'ladimi?", 5, true); msg('admin', "Assalomu alaykum! Hozircha 44 gacha bor. 45 kelsa, shu yerga yozamiz.", 4.6, true); msg('user', "Rahmat, kutaman. Buyurtmam bugun yetib keladimi?", .4, false);
  const last = db.all('orders').filter(o => o.status === 'new').pop();
  const note = (to, type, info, h) => db.put('notifs', { id: nid(), demo: true, to, type, info, at: now - h * 36e5, read: false });
  note('admin', 'newOrder', { no: last.no, order: last.id, name: last.name }, 2.4); note('admin', 'chat', { userId: 'demo1', name: users[0].name }, .4);
  const mine = db.all('orders').find(o => o.userId === 'demo1' && o.status === 'shipping'); note('demo1', 'status', { no: mine.no, order: mine.id, s: 'shipping' }, 9);
});
