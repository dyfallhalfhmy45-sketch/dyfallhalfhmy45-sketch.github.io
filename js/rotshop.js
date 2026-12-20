/* ===== متجر الدورة: عروض تتجدد كل 14 يوم، وفيها فئات (عادي، نادر، نخبة) =====
   كل اللاعبين يشوفون نفس العروض في نفس الدورة (مبنية على التاريخ، مو عشوائية لكل جهاز).
   كل عرض يُشترى مرة وحدة بالدورة، والأسعار مكتوبة بوضوح. الفئات النادرة أغلى، لكن تقدر تجمعها بالذهب من اللعب. */

const ROT_LEN = 14 * 86400000;
const ROT_TIERS = {
  common: {n:'عادي', c:'#9fb3c8'},
  rare:   {n:'نادر', c:'#3da9ff'},
  epic:   {n:'نخبة', c:'#d04bff'}
};
const ROT_POOL = [
  {id:'b24', t:'common', n:'⚡ بوست الذهب 24 ساعة', d:'الذهب ×1.5 لمدة يوم كامل', price:80, cur:'gold', act(){ SAVE.boost = Math.max(Date.now(), SAVE.boost) + 864e5; }},
  {id:'s2',  t:'common', n:'🛡️ درعان', d:'يحفظان كؤوسك من خسارتين', price:150, cur:'gold', act(){ SAVE.shields += 2; }},
  {id:'b48', t:'common', n:'⚡ بوست الذهب 48 ساعة', d:'الذهب ×1.5 لمدة يومين', price:120, cur:'gold', act(){ SAVE.boost = Math.max(Date.now(), SAVE.boost) + 2 * 864e5; }},
  {id:'sh3', t:'common', n:'🛡️ 3 دروع', d:'تحفظ كؤوسك من 3 خسارات', price:220, cur:'gold', act(){ SAVE.shields += 3; }},
  {id:'b72', t:'rare',   n:'⚡ بوست الذهب 72 ساعة', d:'الذهب ×1.5 لثلاثة أيام', price:200, cur:'gold', act(){ SAVE.boost = Math.max(Date.now(), SAVE.boost) + 3 * 864e5; }},
  {id:'pp',  t:'rare',   n:'⭐ باكج مميز', d:'حظ أكبر في اللاعبين النادرين', price:700, cur:'gold', open:true, pay:'gold'},
  {id:'vault', t:'epic', n:'🏦 خزنة نخبة', d:'2000 ذهب دفعة وحدة', price:60, cur:'gems', act(){ SAVE.gold += 2000; }},
  {id:'ppg', t:'epic',   n:'💎 باكج نخبة', d:'باكج مميز مدفوع بالجواهر', price:40, cur:'gems', open:true, pay:'gems'}
];

/* رقم الدورة الحالية (يتغير كل 14 يوم) */
function rotCycle(){ return Math.floor(Date.now() / ROT_LEN); }

/* اختيار 4 عروض للدورة: لازم يكون فيها عرض نخبة واحد على الأقل */
function rotOffers(cyc){
  let seed = (hashStr('rot' + cyc) >>> 0) || 1;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pool = ROT_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const epic = pool.find(o => o.t === 'epic');
  const rest = pool.filter(o => o !== epic).slice(0, 3);
  return [epic, ...rest];
}

/* عدد المشتريات لكل عرض بالدورة (حد واحد لكل عرض في الدورة) */
function rotBought(id){ const r = SAVE.rot; return r && r.c === rotCycle() && r.n[id]; }

function rotBuy(o){
  if (rotBought(o.id)) return toast('اشتريته في هذي الدورة');
  if (o.open) {
    if (o.pay === 'gems') Pack.open(true, () => rotMark(o), 'gems');
    else Pack.open(true, () => rotMark(o), 'gold');
    return;
  }
  const ok = o.cur === 'gems' ? spend(0, o.price) : spend(o.price);
  if (!ok) return;
  o.act(); rotMark(o); persist(); SFX.play('power'); toast('تم الشراء');
  UI.go('shop');
}
function rotMark(o){
  const c = rotCycle();
  if (!SAVE.rot || SAVE.rot.c !== c) SAVE.rot = {c, n:{}};
  SAVE.rot.n[o.id] = 1; persist();
}

/* حفظ الحالة: نضيف حقل rot في الحفظ الافتراضي والتنظيف */
const _rotDefault = defaultSave;
defaultSave = function(){ const d = _rotDefault(); d.rot = {c:-1, n:{}}; return d; };
const _rotSanitize = sanitizeSave;
sanitizeSave = function(o){
  const d = _rotSanitize(o);
  const r = o && o.rot;
  d.rot = r && Number.isInteger(r.c) && r.n && typeof r.n === 'object'
    ? {c: r.c, n: Object.fromEntries(Object.entries(r.n).filter(([k]) => ROT_POOL.some(x => x.id === k)).map(([k]) => [k, 1]))}
    : {c:-1, n:{}};
  return d;
};

/* تغليف شاشة المتجر: نضيف قسم متجر الدورة بعد العنوان */
const _shopScreen = UI.screens.shop;
UI.screens.shop = function(s){
  _shopScreen.call(this, s);
  const cyc = rotCycle();
  const next = new Date((cyc + 1) * ROT_LEN);
  const left = Math.max(0, Math.ceil(((cyc + 1) * ROT_LEN - Date.now()) / 864e5));
  const box = el('section', {className:'rotbox'},
    el('h2', {}, '🔄 متجر الدورة'),
    el('p', {className:'mute'}, `عروض جديدة كل 14 يوم. تتجدد بعد ${left} يوم (${next.toLocaleDateString('ar-SA')}). كل عرض يُشترى مرة وحدة في الدورة.`),
    el('div', {className:'grid'}, ...rotOffers(cyc).map(o => {
      const tier = ROT_TIERS[o.t];
      const bought = rotBought(o.id);
      const price = o.cur === 'gems' ? `${o.price} 💎` : `${o.price} 🪙`;
      return card(
        el('small', {style:`color:${tier.c};font-weight:700`}, `● ${tier.n}`),
        el('b', {}, o.n),
        small(o.d),
        bought ? el('b', {}, '✅ اشتريته') : btn(price, () => rotBuy(o), o.t === 'epic' ? 'primary' : '')
      );
    }))
  );
  const anchor = s.children[1];
  s.insertBefore(box, anchor || null);
};
