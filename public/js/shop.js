/* Mijoz sahifalari */
const V = {}, ACT = {}, FORM = {}, AFTER = {};
const stockOf = p => p.sizes.reduce((a, s) => a + s.stock, 0);
const saveCart = () => { store.set('cart', S.cart); paintBadges(); };
const cartLines = () => S.cart.map((c, i) => { const p = S.products.find(x => x.id === c.id), s = p && p.sizes.find(x => x.size === c.size); return { i, c, p: p && p.active && s ? p : null, s }; });
const cartSum = () => { const sub = cartLines().filter(l => l.p).reduce((a, l) => a + l.p.price * l.c.qty, 0), st = S.settings, del = st.freeFrom && sub >= st.freeFrom ? 0 : st.deliveryFee; return { sub, del, total: sub + del }; };
const telHref = n => 'tel:' + n.replace(/[^\d+]/g, '');
const back = (href, text) => h`<a class="backlink" href="${href}">${ic('left')}${text}</a>`;
const empty = (title, text, href, btn) => h`<div class="empty"><h2>${title}</h2><p>${text}</p>${href ? h`<a class="btn" href="${href}">${btn}</a>` : ''}</div>`;

const card = p => {
  const left = stockOf(p), off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return h`<li><a class="card" href="#product-${p.id}"><span class="ph">${pic(p.images[0], tr(p.name))}${off ? h`<b class="off">−${off}%</b>` : ''}${left ? '' : h`<b class="sold">${t('Tugagan', 'Нет в наличии')}</b>`}</span>
  <span class="cname">${tr(p.name)}</span><span class="cprice"><b>${money(p.price)}</b>${p.oldPrice ? h` <s>${money(p.oldPrice)}</s>` : ''}</span>
  <span class="csizes">${p.sizes.map(s => h`<i class="${s.stock ? '' : 'no'}">${sizeName(s.size)}</i>`)}</span>${p.reviews ? h`<span class="crate">${stars(p.rating)} ${p.reviews}</span>` : ''}</a></li>`;
};

/* --- bosh sahifa --- */
const HANGS = /^art:(tshirt|shirt|hoodie|sweater|jacket|coat|dress|atlas|skirt|jeans):/;
V.home = () => {
  const st = S.settings, order = ['hoodie', 'trench', 'atlas', 'shirt', 'sweater', 'denim', 'rose', 'tee', 'pleated', 'jeans', 'kidhoodie', 'kidtee'];
  const live = S.products.filter(p => p.active), hang = live.filter(p => HANGS.test(p.images[0]) || !p.images[0].startsWith('art:')).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).slice(0, 12);
  const sale = live.filter(p => p.oldPrice), ns = S.categories.map(c => [c, live.filter(p => p.categoryId === c.id).length]).filter(x => x[1]);
  return h`<section class="hero"><div class="wrap herotext"><h1>${t('Ilgakdan tanlang, kuryer olib boradi', 'Выберите с вешалки, курьер привезёт')}</h1><div><p>${tr(st.about)}</p><a class="btn big" href="#catalog">${t("Katalogni ko'rish", 'Открыть каталог')}</a></div></div>
    <div class="railbox"><div class="rail" tabindex="0" aria-label="${t('Ilgakdagi kiyimlar', 'Одежда на вешалке')}">${hang.map(p => h`<a href="#product-${p.id}" class="hang ${p.images[0].startsWith('art:') ? '' : 'photo'}">${pic(p.images[0], tr(p.name))}<span>${tr(p.name)}<b>${money(p.price)}</b></span></a>`)}</div>
    <button class="railbtn l" data-act="rail" data-v="-1" aria-label="${t('Oldingi', 'Назад')}">${ic('left')}</button><button class="railbtn r" data-act="rail" data-v="1" aria-label="${t('Keyingi', 'Вперёд')}">${ic('right')}</button></div></section>
  <section class="wrap cats"><h2 class="vh">${t('Kataloglar', 'Категории')}</h2>${ns.map(([c, n]) => h`<a href="#catalog-${c.id}">${tr(c.name)}<small>${n}</small></a>`)}</section>
  <section class="wrap sec"><div class="sechead"><h2>${t('Yangi kelganlar', 'Новинки')}</h2><a href="#catalog">${t('Hammasi', 'Все товары')}</a></div><ul class="grid">${live.slice(0, 8).map(card)}</ul></section>
  ${sale.length ? h`<section class="saleband"><div class="wrap"><h2>${t('Narxi tushgan', 'Цены снижены')}</h2><ul class="grid">${sale.slice(0, 4).map(card)}</ul></div></section>` : ''}
  <section class="wrap sec terms"><h2>${t('Buyurtma qanday ishlaydi', 'Как работает заказ')}</h2><dl>
    <div>${ic('pin')}<dt>${t('Yetkazib berish', 'Доставка')}</dt><dd>${st.freeFrom ? t(`${money(st.deliveryFee)}. ${money(st.freeFrom)} dan boshlab bepul. Manzilni xaritada belgilaysiz.`, `${money(st.deliveryFee)}. Бесплатно от ${money(st.freeFrom)}. Адрес отмечаете на карте.`) : t(`${money(st.deliveryFee)}. Manzilni xaritada belgilaysiz.`, `${money(st.deliveryFee)}. Адрес отмечаете на карте.`)}</dd></div>
    <div>${ic('card')}<dt>${t("To'lov", 'Оплата')}</dt><dd>${t("Plastik karta orqali oldindan yoki kuryerga naqd.", 'Картой заранее или наличными курьеру.')}</dd></div>
    <div>${ic('back')}<dt>${t('Qaytarish', 'Возврат')}</dt><dd>${t(`Ma'qul kelmasa, yetkazilgan paytdan ${st.returnDays} kun ichida qaytarasiz.`, `Если не подошло, вернёте в течение ${st.returnDays} дн. после доставки.`)}</dd></div>
    <div>${ic('phone')}<dt>${t('Savol bormi?', 'Есть вопрос?')}</dt><dd><a href="${telHref(st.phone)}">${st.phone}</a><br><a href="#chat">${t('Chatda yozish', 'Написать в чат')}</a></dd></div></dl></section>`;
};
ACT.rail = el => $('.rail').scrollBy({ left: el.dataset.v * innerWidth * .6, behavior: 'smooth' });

/* --- katalog --- */
const SORTS = { new: ['Yangilari', 'Сначала новые'], cheap: ['Arzonlari', 'Сначала дешёвые'], dear: ['Qimmatlari', 'Сначала дорогие'], rate: ['Bahosi yuqorilari', 'По рейтингу'] };
const found = c => {
  const f = S.f, q = norm(f.q).split(/\s+/).filter(Boolean);
  const l = S.products.filter(p => p.active && (!c || p.categoryId === c) && (!f.size || p.sizes.some(s => s.size === f.size && s.stock)) && (!f.sale || p.oldPrice) && (!f.max || p.price <= +f.max) && q.every(w => norm([p.name.uz, p.name.ru, p.color.uz, p.color.ru, p.material.uz, p.material.ru, (cat(p.categoryId) || { name: {} }).name.uz, (cat(p.categoryId) || { name: {} }).name.ru].join(' ')).includes(w)));
  return l.sort({ new: (a, b) => b.createdAt - a.createdAt, cheap: (a, b) => a.price - b.price, dear: (a, b) => b.price - a.price, rate: (a, b) => b.rating - a.rating || b.reviews - a.reviews }[f.sort]);
};
const gridHtml = c => { const l = found(c); return l.length ? h`<p class="count">${t(`${l.length} ta mahsulot`, `${l.length} ${plural(l.length, 'товар', 'товара', 'товаров')}`)}</p><ul class="grid">${l.map(card)}</ul>` : h`<div class="empty"><h2>${t('Hech narsa topilmadi', 'Ничего не найдено')}</h2><p>${t("Boshqa so'z bilan qidiring yoki filtrlarni olib tashlang.", 'Попробуйте другое слово или сбросьте фильтры.')}</p><button class="btn" data-act="resetFilters">${t('Filtrlarni tozalash', 'Сбросить фильтры')}</button></div>`; };
V.catalog = c => {
  const inCat = S.products.filter(p => p.active && (!c || p.categoryId === c)), sizes = [...new Set(inCat.flatMap(p => p.sizes.map(s => s.size)))], f = S.f;
  if (f.size && !sizes.includes(f.size)) f.size = '';
  return h`<div class="wrap page"><h1>${c && cat(c) ? tr(cat(c).name) : t('Katalog', 'Каталог')}</h1>
  <nav class="tabs" aria-label="${t('Kataloglar', 'Категории')}"><a href="#catalog" class="${c ? '' : 'on'}">${t('Hammasi', 'Все')}</a>${S.categories.map(x => h`<a href="#catalog-${x.id}" class="${x.id === c ? 'on' : ''}">${tr(x.name)}</a>`)}</nav>
  <div class="filters"><label class="fld">${t('Qidirish', 'Поиск')}<input id="f-q" type="search" data-filter="q" value="${f.q}" placeholder="${t('Masalan, xudi', 'Например, худи')}"></label>
  <label class="fld">${t("O'lcham", 'Размер')}<select id="f-size" data-filter="size"><option value="">${t('Hammasi', 'Все')}</option>${sizes.map(s => h`<option ${s === f.size ? raw('selected') : ''} value="${s}">${sizeName(s)}</option>`)}</select></label>
  <label class="fld">${t("Narxi, gacha", 'Цена, до')}<select id="f-max" data-filter="max"><option value="">${t('Farqi yo\'q', 'Любая')}</option>${[100000, 250000, 400000, 600000].map(n => h`<option ${String(n) === f.max ? raw('selected') : ''} value="${n}">${money(n)}</option>`)}</select></label>
  <label class="fld">${t('Tartib', 'Порядок')}<select id="f-sort" data-filter="sort">${Object.keys(SORTS).map(k => h`<option value="${k}" ${k === f.sort ? raw('selected') : ''}>${t(...SORTS[k])}</option>`)}</select></label>
  <label class="chk"><input id="f-sale" type="checkbox" data-filter="sale" ${f.sale ? raw('checked') : ''}>${t('Faqat chegirmadagi', 'Только со скидкой')}</label></div>
  <div id="results" aria-live="polite">${gridHtml(c)}</div></div>`;
};
ACT.resetFilters = () => { S.f = { q: '', size: '', sort: 'new', sale: false, max: '' }; render(); };

/* --- mahsulot --- */
V.product = async id => {
  const d = await api('product.view', { id }), p = d.product, off = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0, only = p.sizes.length === 1 && p.sizes[0].stock ? p.sizes[0].size : '';
  S.pd = { id, size: only, qty: 1 }; const c = cat(p.categoryId);
  return h`<div class="wrap page">${back('#catalog' + (c ? '-' + c.id : ''), c ? tr(c.name) : t('Katalog', 'Каталог'))}<div class="pd"><div class="gal"><div class="ph main" id="mainpic">${pic(p.images[0], tr(p.name))}</div>${p.images.length > 1 ? h`<div class="thumbs">${p.images.map((s, i) => h`<button class="ph ${i ? '' : 'on'}" data-act="pic" data-v="${s}" aria-label="${t('Rasm', 'Фото')} ${i + 1}">${pic(s, '')}</button>`)}</div>` : ''}</div>
  <div class="pinfo"><h1>${tr(p.name)}</h1>${p.reviews ? h`<a class="crate" href="#product-${p.id}" data-act="toReviews">${stars(p.rating)} ${p.rating.toFixed(1)} · ${t(`${p.reviews} ta izoh`, `${p.reviews} ${plural(p.reviews, 'отзыв', 'отзыва', 'отзывов')}`)}</a>` : ''}
  <p class="price"><b>${money(p.price)}</b>${p.oldPrice ? h` <s>${money(p.oldPrice)}</s> <span class="off">−${off}%</span>` : ''}</p>
  <fieldset class="sizes"><legend>${t("O'lcham", 'Размер')}</legend>${p.sizes.map(s => h`<label class="${s.stock ? '' : 'no'}"><input type="radio" name="size" value="${s.size}" ${s.stock ? '' : raw('disabled')} ${s.size === only ? raw('checked') : ''}><span>${sizeName(s.size)}</span></label>`)}</fieldset>
  <p id="sizehint" class="hint">${stockOf(p) ? (only ? t(`${p.sizes[0].stock} dona bor`, `В наличии ${p.sizes[0].stock} шт.`) : t("O'lchamni tanlang", 'Выберите размер')) : t('Hozircha tugagan', 'Пока нет в наличии')}</p>
  <div class="row"><div class="qty"><button data-act="pdQty" data-v="-1" aria-label="${t('Kamaytirish', 'Меньше')}">${ic('minus')}</button><output id="pdq">1</output><button data-act="pdQty" data-v="1" aria-label="${t("Ko'paytirish", 'Больше')}">${ic('plus')}</button></div><button class="btn big grow" data-act="addCart" ${stockOf(p) ? '' : raw('disabled')}>${ic('cart')}${t("Savatga qo'shish", 'В корзину')}</button></div>
  <p class="desc">${tr(p.desc)}</p><dl class="spec"><div><dt>${t('Rang', 'Цвет')}</dt><dd>${tr(p.color)}</dd></div><div><dt>${t('Tarkibi', 'Состав')}</dt><dd>${tr(p.material)}</dd></div><div><dt>${t('Qaytarish', 'Возврат')}</dt><dd>${t(`${S.settings.returnDays} kun ichida`, `В течение ${S.settings.returnDays} дн.`)}</dd></div></dl>
  <div class="askbox"><p>${t("Mahsulot haqida batafsil bilish uchun qo'ng'iroq qiling yoki yozing", 'Подробнее о товаре: позвоните или напишите')}</p><a class="btn ghost" href="${telHref(S.settings.phone)}">${ic('phone')}${S.settings.phone}</a><a class="btn ghost" href="#chat">${ic('chat')}${t('Chat', 'Чат')}</a></div></div></div>
  <section class="reviews" id="reviews"><h2>${t('Izohlar', 'Отзывы')}</h2>${d.canReview ? h`<form data-form="review" class="panel"><input type="hidden" name="id" value="${p.id}"><fieldset class="rate"><legend>${t('Bahongiz', 'Ваша оценка')}</legend>${[5, 4, 3, 2, 1].map(n => h`<input type="radio" name="rating" id="r${n}" value="${n}" required><label for="r${n}" title="${n}">${ic('star')}<span class="vh">${n}</span></label>`)}</fieldset><label class="fld">${t('Izoh', 'Отзыв')}<textarea id="rv-text" name="text" rows="3" maxlength="1000" required></textarea></label><p class="err" role="alert"></p><button class="btn">${t('Izohni yuborish', 'Отправить отзыв')}</button></form>` : ''}
  ${d.reviews.length ? h`<ul>${d.reviews.map(r => h`<li><div class="rvh"><b>${r.name}</b>${stars(r.rating)}<time>${dayText(r.at)}</time></div><p>${r.text}</p>${r.reply ? h`<p class="reply"><b>${tr(S.settings.name)}:</b> ${r.reply}</p>` : ''}</li>`)}</ul>` : h`<p class="muted">${t("Hali izoh yo'q. Mahsulotni olgan mijozlar izoh yozishi mumkin.", 'Отзывов пока нет. Их могут оставить покупатели этого товара.')}</p>`}</section></div>`;
};
ACT.pic = el => { $('#mainpic').innerHTML = pic(el.dataset.v, ''); $$('.thumbs button').forEach(b => b.classList.toggle('on', b === el)); };
ACT.toReviews = (el, e) => { e.preventDefault(); $('#reviews').scrollIntoView({ behavior: 'smooth' }); };
const pdSize = () => { const p = S.products.find(x => x.id === S.pd.id); return p && p.sizes.find(s => s.size === S.pd.size); };
ACT.pdQty = el => { const s = pdSize(); S.pd.qty = Math.max(1, Math.min(s ? s.stock : 99, S.pd.qty + +el.dataset.v)); $('#pdq').textContent = S.pd.qty; };
ACT.addCart = () => {
  const s = pdSize(); if (!s) { const x = $('#sizehint'); x.textContent = t("Avval o'lchamni tanlang", 'Сначала выберите размер'); x.classList.add('warn'); const r = $('.sizes input:not(:disabled)'); if (r) r.focus(); return; }
  const c = S.cart.find(x => x.id === S.pd.id && x.size === S.pd.size), have = c ? c.qty : 0;
  if (have + S.pd.qty > s.stock) return toast(errText({ code: 'noStock', info: { product: S.products.find(x => x.id === S.pd.id).name, size: s.size, left: s.stock } }), 'bad');
  if (c) c.qty += S.pd.qty; else S.cart.push({ id: S.pd.id, size: S.pd.size, qty: S.pd.qty });
  saveCart(); toast(t("Savatga qo'shildi. Savatni ochish", 'Добавлено. Открыть корзину'), 'ok', '#cart');
};
FORM.review = async f => { await api('review.add', { productId: f.id.value, rating: +f.rating.value, text: f.text.value }); toast(t('Izohingiz uchun rahmat!', 'Спасибо за отзыв!'), 'ok'); await reload(); render(); };

/* --- savat va buyurtma --- */
const sumBox = s => h`<dl class="sum"><div><dt>${t('Mahsulotlar', 'Товары')}</dt><dd>${money(s.sub)}</dd></div><div><dt>${t('Yetkazib berish', 'Доставка')}</dt><dd>${s.del ? money(s.del) : t('Bepul', 'Бесплатно')}</dd></div><div class="tot"><dt>${t('Jami', 'Итого')}</dt><dd>${money(s.total)}</dd></div></dl>`;
V.cart = () => {
  const l = cartLines(); if (!l.length) return h`<div class="wrap page">${empty(t("Savat bo'sh", 'Корзина пуста'), t("Yoqqan kiyimni o'lchami bilan savatga qo'shing.", 'Добавьте понравившуюся вещь, выбрав размер.'), '#catalog', t("Katalogni ko'rish", 'Открыть каталог'))}</div>`;
  const s = cartSum(), st = S.settings, bad = l.some(x => !x.p || x.c.qty > x.s.stock);
  return h`<div class="wrap page"><h1>${t('Savat', 'Корзина')}</h1><div class="two"><ul class="lines">${l.map(({ i, c, p, s }) => p ? h`<li><a class="ph" href="#product-${p.id}">${pic(p.images[0], tr(p.name))}</a><div class="grow"><a href="#product-${p.id}"><b>${tr(p.name)}</b></a><small>${t("O'lcham", 'Размер')}: ${sizeName(c.size)}</small>${c.qty > s.stock ? h`<small class="warn">${s.stock ? t(`Faqat ${s.stock} dona qoldi`, `Осталось только ${s.stock} шт.`) : t('Tugagan', 'Закончился')}</small>` : ''}<div class="row"><div class="qty"><button data-act="cartQty" data-i="${i}" data-v="-1" aria-label="${t('Kamaytirish', 'Меньше')}">${ic('minus')}</button><output>${c.qty}</output><button data-act="cartQty" data-i="${i}" data-v="1" aria-label="${t("Ko'paytirish", 'Больше')}" ${c.qty >= s.stock ? raw('disabled') : ''}>${ic('plus')}</button></div><button class="icon" data-act="cartDel" data-i="${i}" aria-label="${t("O'chirish", 'Удалить')}: ${tr(p.name)}">${ic('trash')}</button></div></div><b class="nowrap">${money(p.price * c.qty)}</b></li>` : h`<li><div class="grow"><b>${t("Bu mahsulot endi sotuvda yo'q", 'Этот товар больше не продаётся')}</b></div><button class="icon" data-act="cartDel" data-i="${i}" aria-label="${t("O'chirish", 'Удалить')}">${ic('trash')}</button></li>`)}</ul>
  <aside class="panel side">${sumBox(s)}${s.del && st.freeFrom ? h`<p class="hint">${t(`Yana ${money(st.freeFrom - s.sub)} lik olsangiz, yetkazish bepul.`, `Ещё ${money(st.freeFrom - s.sub)}, и доставка бесплатна.`)}</p>` : ''}<a class="btn big ${bad ? 'off-btn' : ''}" ${bad ? raw('aria-disabled="true"') : raw('href="#checkout"')}>${t('Buyurtma berish', 'Оформить заказ')}</a>${bad ? h`<p class="warn">${t("Avval qizil yozuvli mahsulotlarni to'g'rilang.", 'Сначала исправьте отмеченные товары.')}</p>` : ''}</aside></div></div>`;
};
ACT.cartQty = el => { const c = S.cart[el.dataset.i]; c.qty += +el.dataset.v; if (c.qty < 1) S.cart.splice(el.dataset.i, 1); saveCart(); render(true); };
ACT.cartDel = el => { S.cart.splice(el.dataset.i, 1); saveCart(); render(true); };
const payChoice = cur => h`<div class="choice">${[['card', t('Plastik karta orqali oldindan', 'Картой, предоплата'), t("Buyurtmadan keyin magazin kartasiga o'tkazasiz va chekni yuklaysiz.", 'После заказа переводите на карту магазина и прикладываете чек.')], ['cash', t('Naqd, yetkazilganda', 'Наличными при получении'), t("Mahsulot yetib borganda kuryerga to'laysiz.", 'Платите курьеру, когда товар доставлен.')]].map(([k, a, b]) => h`<label><input type="radio" name="pay" value="${k}" ${k === cur ? raw('checked') : ''}>${ic(k)}<span><b>${a}</b><small>${b}</small></span></label>`)}</div>`;
V.checkout = () => {
  const l = cartLines().filter(x => x.p); if (!l.length) return V.cart(); if (!S.user) { S.next = '#checkout'; return V.login(t('Buyurtma berish uchun tizimga kiring', 'Войдите, чтобы оформить заказ')); }
  if (S.user.role === 'admin') return h`<div class="wrap page">${empty(t('Siz admin sifatida kirgansiz', 'Вы вошли как администратор'), errText({ code: 'customerOnly' }), '#admin', t('Admin panel', 'Админ-панель'))}</div>`;
  const u = S.user, s = cartSum();
  return h`<div class="wrap page">${back('#cart', t('Savat', 'Корзина'))}<h1>${t('Buyurtma berish', 'Оформление заказа')}</h1><form data-form="checkout" class="two"><div class="stack"><section class="panel"><h2>${t('Qabul qiluvchi', 'Получатель')}</h2><div class="cols"><label class="fld">${t('Ism', 'Имя')}<input id="co-name" name="name" value="${u.name}" required maxlength="80" autocomplete="name"></label><label class="fld">${t('Telefon', 'Телефон')}<input id="co-phone" name="phone" type="tel" value="${u.phone}" required autocomplete="tel"></label></div></section>
  <section class="panel"><h2>${t('Qayerga yetkazamiz', 'Куда доставить')}</h2>${addressField(u.address)}<label class="fld">${t('Kuryer uchun izoh (ixtiyoriy)', 'Комментарий курьеру (необязательно)')}<textarea id="co-note" name="note" rows="2" maxlength="500" placeholder="${t("Qavat, kirish kodi, mo'ljal", 'Этаж, код подъезда, ориентир')}"></textarea></label></section>
  <section class="panel"><h2>${t("To'lov usuli", 'Способ оплаты')}</h2>${payChoice(u.prefs.pay)}</section></div>
  <aside class="panel side"><h2>${t('Buyurtmangiz', 'Ваш заказ')}</h2><ul class="mini">${l.map(x => h`<li><span>${tr(x.p.name)}, ${sizeName(x.c.size)} × ${x.c.qty}</span><b class="nowrap">${money(x.p.price * x.c.qty)}</b></li>`)}</ul>${sumBox(s)}<p class="err" role="alert"></p><button class="btn big">${t('Buyurtmani tasdiqlash', 'Подтвердить заказ')}</button><p class="hint">${t(`Yetkazilgandan keyin ${S.settings.returnDays} kun ichida qaytarish mumkin.`, `Возврат в течение ${S.settings.returnDays} дн. после доставки.`)}</p></aside></form></div>`;
};
FORM.checkout = async f => {
  try {
    const o = await api('order.create', { items: S.cart, pay: f.pay.value, name: f.name.value, phone: f.phone.value, note: f.note.value, address: readAddress({ elements: f }), expected: cartSum().total });
    S.cart = []; saveCart(); await reload(); toast(t(`№${o.no} buyurtma qabul qilindi`, `Заказ №${o.no} принят`), 'ok'); go('#order-' + o.id);
  } catch (e) { if (['priceChanged', 'noStock', 'gone'].includes(e.code)) { await reload(); if (e.code === 'priceChanged') { await render(true); $('.err').textContent = errText(e); return; } } throw e; }
};

/* --- buyurtmalar --- */
const STEPS = ['new', 'confirmed', 'shipping', 'delivered'];
const track = o => o.status === 'cancelled' ? h`<p class="cancelled">${t('Buyurtma bekor qilingan', 'Заказ отменён')}, ${when(o.history[o.history.length - 1].at)}</p>` : h`<ol class="track">${STEPS.map(s => { const x = o.history.find(y => y.s === s); return h`<li class="${x ? 'done' : ''}"><b>${st(STATUS, s)}</b><small>${x ? when(x.at) : ''}</small></li>`; })}</ol>`;
const orderItems = o => h`<ul class="lines">${o.items.map(i => h`<li><a class="ph" href="#product-${i.productId}">${pic(i.image, tr(i.name))}</a><div class="grow"><a href="#product-${i.productId}"><b>${tr(i.name)}</b></a><small>${t("O'lcham", 'Размер')}: ${sizeName(i.size)} · ${pcs(i.qty)}</small></div><b class="nowrap">${money(i.price * i.qty)}</b></li>`)}</ul>`;
const orderSum = o => sumBox({ sub: o.subtotal, del: o.delivery, total: o.total });
V.orders = async () => {
  const l = await api('order.mine');
  return h`<div class="wrap page narrow"><h1>${t('Buyurtmalarim', 'Мои заказы')}</h1>${l.length ? h`<ul class="olist">${l.map(o => h`<li><a href="#order-${o.id}"><div class="othumbs">${o.items.slice(0, 3).map(i => h`<span class="ph">${pic(i.image, '')}</span>`)}</div><div class="grow"><b>№${o.no}</b><small>${t('Sotib olingan', 'Куплено')}: ${when(o.createdAt)}</small><small>${o.items.map(i => tr(i.name)).join(', ')}</small></div><div class="oright"><b class="nowrap">${money(o.total)}</b>${o.ret ? badge(RETST, o.ret.status) : badge(STATUS, o.status)}</div></a></li>`)}</ul>` : empty(t("Hali buyurtma yo'q", 'Заказов пока нет'), t('Sotib olgan mahsulotlaringiz sanasi bilan shu yerda saqlanadi.', 'Здесь будут храниться ваши покупки с датами.'), '#catalog', t("Katalogni ko'rish", 'Открыть каталог'))}</div>`;
};
const cardReady = () => /[1-9]/.test(S.settings.cardNumber);
const payPanel = o => {
  if (o.pay !== 'card' || o.status === 'cancelled') return '';
  if (o.payStatus === 'claimed') return h`<section class="panel"><h2>${t('Chek tekshirilmoqda', 'Чек проверяется')}</h2><p>${t("Magazin to'lovni tasdiqlasa, bildirishnoma keladi va buyurtma yo'lga chiqadi.", 'Когда магазин подтвердит оплату, придёт уведомление и заказ отправят.')}</p></section>`;
  if (o.payStatus !== 'pending') return '';
  return h`<section class="panel pay"><h2>${t("Karta orqali to'lash", 'Оплата картой')}</h2>${cardReady() ? '' : h`<p class="warn">${t("Magazin kartasi hali kiritilmagan. Pul o'tkazmang, avval chatda yozing.", 'Карта магазина ещё не указана. Не переводите деньги, сначала напишите в чат.')}</p>`}
  <ol><li>${t("Istalgan bank ilovasidan shu kartaga o'tkazing:", 'Переведите на эту карту из любого банковского приложения:')}<div class="bankcard"><small>${S.settings.cardHolder || t('Magazin kartasi', 'Карта магазина')}</small><b>${S.settings.cardNumber}</b><span>${money(o.total)}</span></div><button type="button" class="btn ghost" data-act="copyCard">${t('Karta raqamini nusxalash', 'Скопировать номер')}</button></li><li><form data-form="receipt"><input type="hidden" name="id" value="${o.id}"><label class="fld">${t("O'tkazma cheki (skrinshot)", 'Чек перевода (скриншот)')}<input type="file" name="file" accept="image/png,image/jpeg,image/webp" required></label><p class="err" role="alert"></p><button class="btn">${t("To'ladim, chekni yuborish", 'Я оплатил, отправить чек')}</button></form></li></ol></section>`;
};
ACT.copyCard = async () => { try { await navigator.clipboard.writeText(S.settings.cardNumber.replace(/\s/g, '')); toast(t('Nusxalandi', 'Скопировано'), 'ok'); } catch { toast(t("Nusxalab bo'lmadi, raqamni qo'lda yozing", 'Не удалось скопировать, введите вручную'), 'bad'); } };
FORM.receipt = async f => { const x = f.file.files[0]; if (!x) throw { code: 'needReceipt' }; await api('order.claimPaid', { id: f.id.value, receipt: await readImage(x, 1400) }); toast(t('Chek yuborildi', 'Чек отправлен'), 'ok'); render(); };
const retPanel = o => o.ret ? h`<section class="panel"><h2>${st(RETST, o.ret.status)}</h2><p>${o.ret.items.map(i => `${tr(i.name)}, ${sizeName(i.size)} × ${i.qty}`).join('; ')} · <b>${money(o.ret.amount)}</b></p><p>${t('Sabab', 'Причина')}: ${o.ret.reason}</p>${o.ret.answer ? h`<p class="reply"><b>${tr(S.settings.name)}:</b> ${o.ret.answer}</p>` : ''}</section>` : '';
V.order = async id => {
  const o = await api('order.get', { id }), can = o.returnUntil && Date.now() < o.returnUntil;
  return h`<div class="wrap page">${back('#orders', t('Buyurtmalarim', 'Мои заказы'))}<h1>${t('Buyurtma', 'Заказ')} №${o.no}</h1><p class="muted">${t('Sotib olingan sana', 'Дата покупки')}: ${when(o.createdAt)}</p>${track(o)}<div class="two"><div class="stack">${payPanel(o)}${retPanel(o)}<section class="panel"><h2>${t('Mahsulotlar', 'Товары')}</h2>${orderItems(o)}${o.status === 'delivered' ? h`<p class="hint">${t("Mahsulot sahifasida izoh qoldirishingiz mumkin.", 'Отзыв можно оставить на странице товара.')}</p>` : ''}</section>
  ${can ? h`<section class="panel"><h2>${t("Ma'qul kelmadimi?", 'Не подошло?')}</h2><p>${t(`${when(o.returnUntil)} gacha qaytarishingiz mumkin.`, `Вернуть можно до ${when(o.returnUntil)}.`)}</p><details><summary class="btn ghost">${t("Qaytarish so'rovini to'ldirish", 'Оформить возврат')}</summary><form data-form="return" class="stack"><input type="hidden" name="id" value="${o.id}"><fieldset class="plain"><legend>${t('Nimani qaytarasiz?', 'Что возвращаете?')}</legend>${o.items.map((i, k) => h`<div class="row"><label class="chk grow"><input type="checkbox" name="i${k}" ${o.items.length === 1 ? raw('checked') : ''}>${tr(i.name)}, ${sizeName(i.size)}</label>${i.qty > 1 ? h`<label class="inl">${t('Soni', 'Кол-во')} <select name="q${k}">${Array.from({ length: i.qty }, (_, n) => h`<option>${n + 1}</option>`)}</select></label>` : ''}</div>`)}</fieldset><label class="fld">${t('Sababi', 'Причина')}<textarea id="ret-reason" name="reason" rows="2" required maxlength="500" placeholder="${t("Masalan, o'lchami kichik keldi", 'Например, размер маловат')}"></textarea></label><p class="err" role="alert"></p><button class="btn">${t("So'rovni yuborish", 'Отправить запрос')}</button></form></details></section>` : o.status === 'delivered' && !o.ret ? h`<p class="muted">${t(`Qaytarish muddati ${when(o.returnUntil)} da tugagan.`, `Срок возврата истёк ${when(o.returnUntil)}.`)}</p>` : ''}</div>
  <aside class="panel side">${orderSum(o)}<p>${ic(o.pay)} ${payName(o.pay)}</p><p>${badge(PAYST, o.payStatus)}</p><hr><p>${ic('pin')} ${o.address.text}</p>${o.address.lat !== null ? h`<div class="map small" data-showmap="${o.address.lat},${o.address.lng}"></div>` : ''}<p>${o.name}, ${o.phone}</p><a class="btn ghost" href="#chat">${ic('chat')}${t('Savol berish', 'Задать вопрос')}</a>${o.status === 'new' ? h`<button class="btn text danger" data-act="cancelOrder" data-id="${o.id}">${t('Buyurtmani bekor qilish', 'Отменить заказ')}</button>` : ''}</aside></div></div>`;
};
ACT.cancelOrder = async el => { if (await ask(t('Buyurtma bekor qilinsinmi?', 'Отменить заказ?'), '', t('Bekor qilish', 'Отменить'), true)) { await api('order.cancel', { id: el.dataset.id }); await reload(); render(); } };
FORM.return = async (f, form) => { const items = []; $$('input[type=checkbox]', form).forEach((c, k) => { if (c.checked) items.push({ i: k, qty: f['q' + k] ? +f['q' + k].value : 1 }); }); await api('order.return', { id: f.id.value, items, reason: f.reason.value }); toast(t("Qaytarish so'rovi yuborildi", 'Запрос на возврат отправлен'), 'ok'); render(); };

/* --- kirish / ro'yxatdan o'tish --- */
V.login = (msg) => h`<div class="wrap page auth"><h1>${typeof msg === 'string' && msg ? msg : t('Kirish', 'Вход')}</h1><form data-form="login" class="panel"><label class="fld">${t('Telefon yoki login', 'Телефон или логин')}<input id="lg-login" name="login" required autocomplete="username" autocapitalize="none"></label><label class="fld">${t('Parol', 'Пароль')}<input id="lg-pass" name="password" type="password" required autocomplete="current-password"></label><p class="err" role="alert"></p><button class="btn big">${t('Kirish', 'Войти')}</button></form><p>${t("Hisobingiz yo'qmi?", 'Нет аккаунта?')} <a href="#register">${t("Ro'yxatdan o'tish", 'Зарегистрироваться')}</a></p>${window.DEMO ? h`<div class="demo-login"><p>${t('Demo hisoblar', 'Демо-аккаунты')}</p><button class="btn ghost" data-act="demoLogin" data-l="admin123" data-p="123456789">${t('Admin: admin123', 'Админ: admin123')}</button><button class="btn ghost" data-act="demoLogin" data-l="900000001" data-p="demo12345">${t('Mijoz: 90 000 00 01', 'Клиент: 90 000 00 01')}</button></div>` : ''}</div>`;
V.register = () => h`<div class="wrap page auth"><h1>${t("Ro'yxatdan o'tish", 'Регистрация')}</h1><form data-form="register" class="panel"><label class="fld">${t('Ismingiz', 'Ваше имя')}<input id="rg-name" name="name" required minlength="2" maxlength="80" autocomplete="name"></label><label class="fld">${t('Telefon', 'Телефон')}<input id="rg-phone" name="phone" type="tel" required placeholder="+998 90 123 45 67" autocomplete="tel"></label><label class="fld">${t('Parol (kamida 8 belgi)', 'Пароль (от 8 символов)')}<input id="rg-pass" name="password" type="password" required minlength="8" autocomplete="new-password"></label><p class="err" role="alert"></p><button class="btn big">${t("Ro'yxatdan o'tish", 'Зарегистрироваться')}</button></form><p>${t('Hisobingiz bormi?', 'Уже есть аккаунт?')} <a href="#login">${t('Kirish', 'Войти')}</a></p></div>`;
const entered = async r => { S.user = r.user; S.lang = r.user.prefs.lang; S.theme = r.user.prefs.theme; applyLook(); await reload(); S.unread.latest.forEach(x => seenNotes.add(x.id)); const n = S.next; S.next = null; go(r.user.role === 'admin' ? (n && n.startsWith('#admin') ? n : '#admin') : n && !n.startsWith('#admin') ? n : '#home'); };
FORM.login = async f => entered(await api('login', { login: f.login.value, password: f.password.value }));
FORM.register = async f => { const r = await api('register', { name: f.name.value, phone: f.phone.value, password: f.password.value, lang: S.lang }); r.user.prefs.theme = S.theme; S.user = r.user; api('me.prefs', { theme: S.theme }).catch(() => {}); await entered(r); toast(t(`Xush kelibsiz, ${r.user.name}!`, `Добро пожаловать, ${r.user.name}!`), 'ok'); };
ACT.demoLogin = async el => entered(await api('login', { login: el.dataset.l, password: el.dataset.p }));
ACT.logout = async () => { await api('logout'); S.user = null; S.unread = { notifs: 0, chat: 0, latest: [] }; await reload(); go('#home'); };

/* --- chat (mijoz) --- */
const bubbles = (l, mine) => l.length ? l.map((m, i) => h`${!i || isoDay(l[i - 1].at) !== isoDay(m.at) ? h`<p class="chatday">${dayText(m.at)}</p>` : ''}<div class="msg ${m.from === mine ? 'me' : ''}">${m.from !== mine ? h`<small>${m.name}</small>` : ''}<p>${m.text}</p><time>${clock(m.at)}</time></div>`) : h`<p class="muted center">${t("Hali xabar yo'q. Birinchi bo'lib yozing.", 'Сообщений пока нет. Напишите первым.')}</p>`;
const chatForm = id => h`<form data-form="chat" class="chatform"><input type="hidden" name="uid" value="${id || ''}"><label class="vh" for="chat-text">${t('Xabar', 'Сообщение')}</label><textarea id="chat-text" name="text" rows="1" maxlength="2000" required placeholder="${t('Xabar yozing', 'Напишите сообщение')}"></textarea><button class="btn" aria-label="${t('Yuborish', 'Отправить')}">${ic('send')}</button></form>`;
V.chat = async () => {
  if (S.user.role === 'admin') { go('#admin-chat'); return h``; }
  const l = await api('chat.list'); S.chatN = l.length;
  return h`<div class="wrap page narrow"><div class="sechead"><h1>${t('Magazin bilan chat', 'Чат с магазином')}</h1><a class="btn ghost" href="${telHref(S.settings.phone)}">${ic('phone')}${S.settings.phone}</a></div><div class="chatbox"><div class="msgs" id="msgs" tabindex="0" aria-live="polite">${bubbles(l, 'user')}</div>${chatForm()}</div><p class="hint">${tr(S.settings.hours)}</p></div>`;
};
const toBottom = () => { const m = $('#msgs'); if (m) m.scrollTop = m.scrollHeight; };
AFTER.chat = toBottom;
async function refreshChat() {
  const r = route(), adm = r.name === 'admin-chat'; if (!(r.name === 'chat' || (adm && r.id)) || !$('#msgs')) return;
  const l = await api('chat.list', { userId: r.id }); if (l.length !== S.chatN && $('#msgs')) { S.chatN = l.length; $('#msgs').innerHTML = out(bubbles(l, adm ? 'admin' : 'user')); toBottom(); }
}
FORM.chat = async f => { if (!f.text.value.trim()) return; await api('chat.send', { userId: f.uid.value || undefined, text: f.text.value }); f.text.value = ''; await refreshChat(); };

/* --- bildirishnomalar --- */
const noteView = n => {
  const i = n.info || {}, no = '№' + i.no, adm = S.user.role === 'admin', o = (adm ? '#admin-order-' : '#order-') + i.order;
  switch (n.type) {
    case 'newOrder': return ['box', t(`Yangi buyurtma ${no}: ${i.name}`, `Новый заказ ${no}: ${i.name}`), o]; case 'newCustomer': return ['user', t(`Yangi mijoz: ${i.name}`, `Новый клиент: ${i.name}`), '#admin-customers']; case 'cancelled': return ['x', t(`Mijoz ${no} buyurtmani bekor qildi`, `Клиент отменил заказ ${no}`), o]; case 'payClaim': return ['card', t(`${no}: mijoz to'lov chekini yubordi`, `${no}: клиент отправил чек`), o]; case 'returnReq': return ['back', t(`${no}: mijoz mahsulotni qaytarmoqchi`, `${no}: клиент запросил возврат`), o]; case 'review': return ['star', t(`${i.name} «${tr(i.product)}» haqida izoh yozdi`, `${i.name}: отзыв о «${tr(i.product)}»`), '#admin-reviews'];
    case 'status': return ['box', t(`${no} buyurtma: ${st(STATUS, i.s).toLowerCase()}`, `Заказ ${no}: ${st(STATUS, i.s).toLowerCase()}`), o]; case 'payOk': return ['check', t(`${no}: to'lovingiz tasdiqlandi`, `${no}: оплата подтверждена`), o]; case 'payNo': return ['x', t(`${no}: chek tasdiqlanmadi, qayta yuboring`, `${no}: чек не подтверждён, отправьте снова`), o]; case 'refunded': return ['cash', t(`${no}: pulingiz qaytarildi`, `${no}: деньги возвращены`), o]; case 'return': return ['back', `${no}: ${st(RETST, i.s).toLowerCase()}`, o]; case 'reviewReply': return ['star', t('Izohingizga javob berildi', 'На ваш отзыв ответили'), '#product-' + i.product];
    case 'chat': return ['chat', adm ? t(`${i.name} chatda yozdi`, `${i.name} написал(а) в чат`) : t('Magazin chatda javob yozdi', 'Магазин ответил в чате'), adm ? '#admin-chat-' + i.userId : '#chat'];
  } return ['bell', '', '#home'];
};
V.notifs = async () => {
  const l = await api('notif.list');
  return h`<div class="wrap page narrow"><div class="sechead"><h1>${t('Bildirishnomalar', 'Уведомления')}</h1>${l.some(n => !n.read) ? h`<button class="btn ghost" data-act="readAll">${t("Hammasini o'qildi deb belgilash", 'Отметить все прочитанными')}</button>` : ''}</div>${l.length ? h`<ul class="notes">${l.map(n => { const [i, text, href] = noteView(n); return h`<li class="${n.read ? '' : 'unread'}"><a href="${href}" data-act="readNote" data-id="${n.id}">${ic(i)}<span>${text}<time>${when(n.at)}</time></span></a></li>`; })}</ul>` : empty(t("Bildirishnoma yo'q", 'Уведомлений нет'), t("Buyurtma holati o'zgarsa yoki xabar kelsa, shu yerda ko'rasiz.", 'Здесь появятся изменения заказов и новые сообщения.'))}</div>`;
};
V['admin-notifs'] = () => V.notifs();
ACT.readAll = async () => { S.unread = await api('notif.read'); paintBadges(); render(); };
ACT.readNote = async el => { S.unread = await api('notif.read', { id: el.dataset.id }); paintBadges(); };

/* --- sozlamalar --- */
const lookPanel = () => h`<section class="panel"><h2>${t("Ko'rinish va til", 'Оформление и язык')}</h2><fieldset class="seg"><legend>${t('Rejim', 'Режим')}</legend>${[['light', t('Kunduzgi', 'Дневной'), 'sun'], ['dark', t('Tungi', 'Ночной'), 'moon']].map(([k, n, i]) => h`<button type="button" data-act="setTheme" data-v="${k}" aria-pressed="${String(S.theme === k)}">${ic(i)}${n}</button>`)}</fieldset><fieldset class="seg"><legend>${t('Til', 'Язык')}</legend>${[['uz', "O'zbekcha"], ['ru', 'Русский']].map(([k, n]) => h`<button type="button" data-act="setLang" data-v="${k}" aria-pressed="${String(S.lang === k)}">${n}</button>`)}</fieldset></section>`;
const notePanel = () => h`<section class="panel"><h2>${t('Bildirishnomalar', 'Уведомления')}</h2>${[['nOrders', t("Buyurtma, to'lov va qaytarish", 'Заказы, оплата и возвраты')], ['nChat', t('Chatdagi yangi xabarlar', 'Новые сообщения в чате')], ['nBrowser', t("Brauzer oynasida ham ko'rsatish (sayt ochiq turganda)", 'Показывать в браузере (пока сайт открыт)')]].filter(x => S.user.role !== 'admin' || x[0] === 'nBrowser').map(([k, n]) => h`<label class="switch"><input type="checkbox" id="pf-${k}" data-pref="${k}" ${S.user.prefs[k] ? raw('checked') : ''}><i></i>${n}</label>`)}</section>`;
const passPanel = () => h`<section class="panel"><h2>${t("Parolni o'zgartirish", 'Сменить пароль')}</h2><form data-form="password"><label class="fld">${t('Hozirgi parol', 'Текущий пароль')}<input id="pw-old" type="password" name="old" required autocomplete="current-password"></label><label class="fld">${t('Yangi parol (kamida 8 belgi)', 'Новый пароль (от 8 символов)')}<input id="pw-new" type="password" name="password" required minlength="8" autocomplete="new-password"></label><p class="err" role="alert"></p><button class="btn">${t("Parolni almashtirish", 'Сменить пароль')}</button></form></section>`;
V.account = () => {
  if (S.user.role === 'admin') { go('#admin-shop'); return h``; } const u = S.user;
  return h`<div class="wrap page"><div class="sechead"><h1>${t('Sozlamalar', 'Настройки')}</h1><button class="btn ghost" data-act="logout">${ic('out')}${t('Chiqish', 'Выйти')}</button></div><nav class="quick"><a href="#orders">${ic('box')}${t('Buyurtmalarim', 'Мои заказы')}</a><a href="#chat">${ic('chat')}${t('Chat', 'Чат')}</a><a href="#notifs">${ic('bell')}${t('Bildirishnomalar', 'Уведомления')}</a></nav>
  <div class="setgrid"><div class="stack">${lookPanel()}<section class="panel"><h2>${t('Shaxsiy ma\'lumot', 'Личные данные')}</h2><form data-form="profile"><label class="fld">${t('Ism', 'Имя')}<input id="ac-name" name="name" value="${u.name}" required></label><label class="fld">${t('Telefon', 'Телефон')}<input id="ac-phone" name="phone" type="tel" value="${u.phone}" required></label><p class="err" role="alert"></p><button class="btn">${t('Saqlash', 'Сохранить')}</button></form></section>${notePanel()}</div>
  <div class="stack"><section class="panel"><h2>${t('Yetkazish manzili', 'Адрес доставки')}</h2><form data-form="address">${addressField(u.address)}<p class="err" role="alert"></p><button class="btn">${t('Manzilni saqlash', 'Сохранить адрес')}</button></form></section><section class="panel"><h2>${t("Odatiy to'lov usuli", 'Способ оплаты по умолчанию')}</h2><div data-paypref>${payChoice(u.prefs.pay)}</div></section>${passPanel()}</div></div></div>`;
};
const saved = () => toast(t('Saqlandi', 'Сохранено'), 'ok');
FORM.profile = async f => { S.user = await api('me.save', { name: f.name.value, phone: f.phone.value }); saved(); render(true); };
FORM.address = async (f, form) => { S.user = await api('me.save', { address: readAddress(form) }); saved(); };
FORM.password = async (f, form) => { await api('me.password', { old: f.old.value, password: f.password.value }); form.reset(); toast(t('Parol almashtirildi', 'Пароль изменён'), 'ok'); };
