'use strict';
/* الإضافات الجديدة: صور اللاعبين، القدرات الخارقة، متجر البطاقات (البيضاء للمعتزلين)، تحدي بناء التشكيلة،
   بطولة المناسبات (تسجيل 64 لاعب)، وتذكيرات يومية حسب الدولة.
   صور اللاعبين مرسومة من الكود (ما فيها صور حقيقية لأشخاص). */

/* ---------- صور اللاعبين: نفس رسم اللاعب اللي على أرض الملعب ---------- */
function portrait(p){
  const cv = document.createElement('canvas'); cv.width = 120; cv.height = 152; cv.className = 'pface';
  const g = cv.getContext('2d'), s = hashStr((p.n || 'p') + '|face');
  const styles = Object.keys(STYLES), style = styles[s % styles.length];
  const kit = {a:SAVE.club.a, b:SAVE.club.b};
  g.scale(3.9, 3.9);
  drawChar(g, 15, 28, style, kit, 0, 1, false, {fy:1, moving:false, mood:(p.ce || 0) % 2 ? 'happy' : 'calm', seed:s % 97});
  return cv;
}
function shade(hex, k){
  const n = parseInt(hex.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(k < 0 ? x*(1+k) : x + (255-x)*k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ---------- القدرات الخارقة ---------- */
const POWERS = {'برق':'⚡ برق: تسديد أقوى وشرارة عند الشوت القوي', 'صاروخ':'🚀 صاروخ: قوة إضافية في التسديد', 'جدار':'🧱 جدار: صمود أطول وتعافي أسرع', 'سحر':'🪄 سحر: تمريرات أدق للأمام', 'سرعة':'💨 سرعة: ركض أسرع'};
const powerStr = p => clamp(((p.r || 0) - 70) / 25, 0, 1);
const POWER_KEYS = Object.keys(POWERS);
const powerOf = p => (p.r || 0) >= 75 ? POWER_KEYS[hashStr(p.n || 'x') % POWER_KEYS.length] : '';
function teamPowerText(){
  const list = SAVE.club.players.filter(p => p.r >= 75).slice(0, 3);
  return list.length ? list.map(p => `${p.n}: ${POWERS[powerOf(p)]}`).join(' · ') : 'ما في قدرات بعد (تحتاج لاعبين 75 فأعلى)';
}
const basePlay = UI.screens.play;
UI.screens.play = function(s, a){
  basePlay.call(this, s, a);
  s.append(card(el('b', {}, '⚡ وضع المباراة'),
    el('div', {className:'row'},
      btn('قدرات خارقة', () => { SAVE.powers = true; persist(); this.go('play'); }, SAVE.powers ? 'primary' : ''),
      btn('تقليدي بدون قدرات', () => { SAVE.powers = false; persist(); this.go('play'); }, SAVE.powers ? '' : 'primary')),
    small('القدرات الخارقة: كل لاعب 75 فأعلى عنده قدرة، وكل ما ارتفع تقييمه كانت أقوى.'),
    small('قدرات فريقك: ' + teamPowerText())));
};

/* ---------- متجر البطاقات: الباكجات + البطاقات البيضاء (لاعبين معتزلين) ---------- */
const WHITE_COST = 800;
UI.screens.cardstore = function(s){
  const legends = SAVE.legends || [];
  s.append(el('h2', {className:'pg-title'}, '🃏 متجر البطاقات'),
    el('p', {className:'mute'}, 'الباكجات تفتح بالذهب أو الجواهر. البطاقات البيضاء للاعبين اعتزلوا، تقدر تستدعيهم لاحتياطك.'),
    card(el('b', {}, '📦 باكج عادي'), small('لاعبين عشوائيين، فرصة للنادر'),
      btn('250 🪙', () => Pack.open(false, () => UI.go('cardstore'))), btn('15 💎', () => Pack.open(false, () => UI.go('cardstore'), 'gems'))),
    card(el('b', {}, '⭐ باكج مميز'), small('حظ أكبر للأسطوري والنادر'),
      btn('700 🪙', () => Pack.open(true, () => UI.go('cardstore'))), btn('40 💎', () => Pack.open(true, () => UI.go('cardstore'), 'gems'))),
    el('h3', {}, '⚪ البطاقات البيضاء'),
    ...(legends.length ? legends.map((L, i) => {
      const code = ['GK','DEF','MID','ATT'][hashStr(L.n || 'x') % 4];
      return el('div', {className:'fcard white', style:'margin:8px auto'},
        el('div', {className:'fc-top'}, el('b', {className:'fc-r'}, String(L.s || 70)), el('i', {className:'fc-p'}, PCODE[code]), el('span', {className:'fc-t'}, 'معتزل')),
        el('div', {className:'fc-n'}, L.n),
        el('div', {className:'fc-s'}, el('span', {}, `🎮 ${L.m || 0} مباراة`), el('span', {}, `🏆 ${L.t || 0}`)),
        btn(`استدعاء للاحتياط · ${WHITE_COST} 🪙`, () => this.legendRecall(i, code)));
    }) : [small('ما عندك بطاقات بيضاء. لما تعتزل لاعب بيطلع هنا.')]));
};
UI.legendRecall = function(i, code){
  const L = SAVE.legends[i]; if (!L) return;
  const ar = PCODE[code], bench = SAVE.club.bench, same = bench.map((p, k) => ({p, k})).filter(x => x.p.pos === ar).sort((a, b) => a.p.r - b.p.r)[0];
  const r = L.s || 70;
  if (!same || same.p.r >= r) return toast('ما هو أحسن من احتياطك بنفس المركز');
  if (!spend(WHITE_COST)) return;
  bench[same.k] = {n:L.n, r, pos:ar, ce:Math.floor(Math.random()*12), pop:50, en:100, rt:[]};
  syncClub(); persist(); toast(`${L.n} انضم لاحتياطك ⚪`); this.go('cardstore');
};
UI.screens.cardstore.legendRecall = UI.legendRecall;

/* ---------- تحدي بناء التشكيلة: اختار 11 لاعب متوسطهم يوصل الهدف، وتكسب باكج مميز مجاني ---------- */
let LU_SEL = [];
UI.screens.lineupch = function(s){
  const cy = Season.info().cycle, target = 76 + (cy % 8), pool = [...SAVE.club.players, ...SAVE.club.bench];
  const done = SAVE.season && SAVE.season.lu === cy;
  const avg = LU_SEL.length ? Math.round(LU_SEL.reduce((a, i) => a + pool[i].r, 0) / LU_SEL.length) : 0;
  s.append(el('h2', {className:'pg-title'}, '🧩 تحدي بناء التشكيلة'),
    el('p', {className:'mute'}, `اختار 11 لاعب من ناديك (أساسي واحتياط). إذا وصل متوسطهم ${target} فأعلى تكسب باكج مميز مجاني + 300 🪙. التحدي يتغير كل 10 أيام.`),
    card(el('b', {}, `المتوسط: ${avg} / هدف ${target} · مختار ${LU_SEL.length}/11`),
      done ? small('✅ أخذت مكافأة هالدورة') : small('افز مرة وحدة بكل دورة'),
      btn('تأكيد التشكيلة ✔', () => this.luSubmit(target), 'primary'), btn('مسح الاختيار', () => { LU_SEL = []; this.go('lineupch'); }, 'small')),
    ...pool.map((p, i) => el('div', {className:'row' + (LU_SEL.includes(i) ? ' sel' : '')},
      el('span', {}, `${p.n} · ${p.r} · ${PCODE[p.pos] || p.pos}`),
      btn(LU_SEL.includes(i) ? 'احذف' : 'اختر', () => {
        if (LU_SEL.includes(i)) LU_SEL = LU_SEL.filter(x => x !== i);
        else if (LU_SEL.length < 11) LU_SEL.push(i);
        this.go('lineupch');
      }, 'small'))));
};
UI.luSubmit = function(target){
  const pool = [...SAVE.club.players, ...SAVE.club.bench];
  if (LU_SEL.length !== 11) return toast('لازم تختار 11 لاعب بالضبط');
  const avg = LU_SEL.reduce((a, i) => a + pool[i].r, 0) / 11;
  if (avg < target) return toast(`المتوسط ${Math.round(avg)} أقل من ${target}`);
  const cy = Season.info().cycle;
  SAVE.season = SAVE.season || {claimed:-1, bought:[]};
  if (SAVE.season.lu === cy) return toast('أخذت مكافأة هالدورة');
  SAVE.season.lu = cy; SAVE.gold += 300; LU_SEL = []; persist();
  Pack.open(true, () => UI.go('club'), 'free');
};
UI.screens.lineupch.luSubmit = UI.luSubmit;

/* ---------- البطولة: 64 لاعب، تسجيل بالإيميل، ورسائل تذكير ---------- */
const TOUR = {
  id:'eid-fitr-2027', name:'بطولة عيد الفطر', occasion:'عيد الفطر',
  regOpen:'2027-03-01', date:'2027-03-10', max:64,
  prizes:[['🥇','المركز الأول','3000 🪙 + 30 💎 + باكج مميز'], ['🥈','المركز الثاني','1500 🪙 + 15 💎'], ['🥉','المركز الثالث','800 🪙 + 8 💎']]
};
const TOUR_TIPS = ['🏟️ المدرجات: اشتر تذاكر المباريات الرسمية', '🃏 المتجر: الباكجات بالذهب أو الجواهر', '🏷️ المزاد: بيع احتياطك وانتظر المشتري', '🌙 الموسم: تحدي جديد كل 10 أيام', '🧩 تحدي التشكيلة: اختار 11 لاعب وافز بباكج مجاني', '⚡ وضع القدرات الخارقة من شاشة العب', '⚪ البطاقات البيضاء للاعبين المعتزلين'];
const MSGS = [
  'اللهم صلِّ وسلّم وبارك على نبينا محمد ﷺ 🤍',
  'من صلّى على النبي ﷺ صلاة، صلّى الله عليه بها عشراً (رواه مسلم). أكثر من الصلاة عليه 🤍',
  'ركعتا الفجر خير من الدنيا وما فيها، لا تفرّط فيهما 🌅',
  'ركعتا الضحى صدقة على كل مفصل من مفاصلك، فلا تنسها 🌤️',
  'اجعل آخر صلاتك بالليل وتراً، ولا تنم قبل الوتر 🌙',
  'قيام الليل نور ومعونة، ولو ركعتين قبل النوم 🌌',
  'الصلاة على النبي ﷺ تفرّج الهم وتغفر الذنب، فلا تكسل 🤍',
  'حافظ على السنن الرواتب، فهي تكمّل نقص الفرائض 🕌',
  'تحدي الموسم يتجدد كل 10 أيام، لا تفوته وافز بالجوائز 🔥',
  'البطولة قريبة، سجّل بإيميلك ولا تترك مكانك لغيرك 🏆',
  'بطاقة بيضاء لاعب معتزل؟ استدعه لاحتياطك من متجر البطاقات ⚪',
  'وقتك في الصلاة يبارك في لعبك، ابدأ بالصلاة أولاً ثم العب ⚽',
  'قدرات اللاعبين الخارقة تظهر من 75 فأعلى، ابنِ فريقك 💥',
  'أصحاب النوايا الطيبة يفوزون، قل: اللهم اجعل لعبي حلالاً ومباركاً 🤲',
];
const MSG_GRAD = ['g0','g1','g2','g3'];
function dailyMsg(){
  const day = Math.floor(Date.now() / 864e5), ci = Math.max(0, COUNTRIES.indexOf(SAVE.country));
  const idx = (day + ci * 5) % MSGS.length;
  return {text:MSGS[idx], grad:MSG_GRAD[idx % 4], idx};
}
const PRAY = ['صلّوا على النبي ﷺ عشراً الحين، وتذكّر أن النبي ﷺ قال: "صلّوا عليّ فإن صلاتكم معروضة عليّ".', 'اللهم صلِّ وسلّم على نبينا محمد ﷺ 🤍'];
const NAWAFIL = ['ركعتا الفجر (السنة الراتبة) قبل الفريضة 🌅', 'ركعتا الضحى، وأقلها ركعتان 🌤️', 'الوتر قبل النوم، وقيام الليل نور 🌙'];

const srvBase = () => (typeof SERVER_URL !== 'undefined' && SERVER_URL) ? SERVER_URL.replace(/\/$/, '') : '';
async function srvGet(path){ const b = srvBase(); if (!b) throw new Error('nosrv'); const r = await fetch(b + path); if (!r.ok) throw new Error(r.status); return r.json(); }
async function srvPost(path, body){
  const b = srvBase(); if (!b) throw new Error('nosrv');
  const r = await fetch(b + path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'خطأ');
  return j;
}
async function tourRegister(name, email, country){
  if (!name.trim()) return toast('اكتب الاسم');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast('الإيميل غير صحيح');
  if (SAVE.tourReg && SAVE.tourReg.id === TOUR.id) return toast('أنت مسجّل قبل');
  try {
    const j = await srvPost('/tour/register', {name:name.trim(), email:email.trim(), pid:SAVE.id, country});
    SAVE.tourReg = {id:TOUR.id, t:Date.now()}; persist();
    toast(j.mailed ? 'تم التسجيل ✅ وصلتك رسالة على إيميلك' : 'تم التسجيل ✅');
    UI.go('tour');
  } catch (e) { toast(e.message === 'nosrv' ? 'السيرفر ما هو مربوط بعد' : e.message); }
}
async function tourSubscribe(email){
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast('الإيميل غير صحيح');
  try { await srvPost('/subscribe', {email:email.trim()}); SAVE.subbed = true; persist(); toast('تم الاشتراك ✅ بتوصلك التذكيرات والعروض'); UI.go('tour'); }
  catch (e) { toast(e.message === 'nosrv' ? 'السيرفر ما هو مربوط بعد' : e.message); }
}
UI.screens.tour = function(s){
  const msg = dailyMsg();
  const info = el('div', {className:'tour-info'}, small('جاري تحميل معلومات البطولة...'));
  const offers = el('div', {}, small('جاري تحميل العروض...'));
  const bracket = el('div', {});
  const name = el('input', {type:'text', value:SAVE.name, className:'pinput', ariaLabel:'الاسم', maxLength:24});
  const email = el('input', {type:'email', placeholder:'بريدك الإلكتروني', className:'pinput', ariaLabel:'الإيميل'});
  const country = el('select', {className:'pinput', ariaLabel:'الدولة'}, ...COUNTRIES.map(c => el('option', {value:c, selected:c === SAVE.country}, c)));
  const regBox = card(el('b', {}, '🏆 ' + TOUR.name + ' · ' + TOUR.occasion), info,
    small('التسجيل يوصلك برسالة على إيميلك، وبعد 64 لاعب ما يقبل غيره.'),
    field('الاسم', name), field('الإيميل', email), field('الدولة', country),
    SAVE.tourReg && SAVE.tourReg.id === TOUR.id ? small('✅ أنت مسجّل في هذي البطولة') : btn('سجّلني في البطولة 🏆', () => tourRegister(name.value, email.value, country.value), 'primary'),
    el('h3', {}, 'الجوائز'), ...TOUR.prizes.map(([ic, t, v]) => small(ic + ' ' + t + ': ' + v)));
  const subEmail = el('input', {type:'email', placeholder:'إيميلك لتصلك التذكيرات', className:'pinput', ariaLabel:'إيميل التذكيرات'});
  const side = card(el('b', {}, '💡 تذكير داخل اللعبة'), ...TOUR_TIPS.map(t => small(t)),
    el('h3', {}, '🔔 التذكيرات والعروض'), field('الإيميل', subEmail), btn('اشترك', () => tourSubscribe(subEmail.value), 'small'));
  const prayer = card(el('b', {}, '🤍 الصلاة والنوافل'), ...PRAY.map(t => small(t)), el('h3', {}, 'النوافل'), ...NAWAFIL.map(t => small(t)));
  const today = el('div', {className:'msgday ' + msg.grad}, el('b', {}, '💌 رسالة اليوم · ' + SAVE.country), el('p', {}, msg.text));
  s.append(el('h2', {className:'pg-title'}, '🏆 بطولات المناسبات'),
    el('div', {className:'tour-grid'}, regBox, side), card(el('b', {}, '🔥 العروض القريبة'), offers), bracket, prayer, today);
  if (!srvBase()) { info.replaceChildren(small('السيرفر ما هو مربوط بعد. بعد ما تشغّل السيرفر وتحط عنوانه في config.js يشتغل التسجيل.')); offers.replaceChildren(small('ما في عروض الحين.')); return; }
  srvGet('/tour').then(t => {
    const left = Math.max(0, Math.ceil((new Date(TOUR.regOpen + 'T00:00:00+03:00') - Date.now()) / 864e5));
    info.replaceChildren(el('div', {className:'tour-state'}, t.state + (t.state === 'اقترب التسجيل' ? ' · باقي ' + left + ' يوم' : '')),
      el('div', {}, 'المسجلين: ' + t.count + ' / ' + t.max));
    offers.replaceChildren(...(t.offers.length ? t.offers.map(o => el('div', {className:'offer'}, el('b', {}, o.title), el('p', {}, o.text))) : [small('ما في عروض الحين، ترقّب!')]));
    if (t.bracket) srvGet('/tour/bracket').then(({bracket:b}) => { if (!b) return; bracket.replaceChildren(card(el('b', {}, '🧩 شجرة البطولة'), ...b.rounds[0].map(m => el('div', {className:'row' + (m.a === SAVE.id || m.b === SAVE.id ? ' sel' : '')}, el('span', {}, (m.a ? 'لاعب ' + m.a.slice(0, 6) : '—') + ' ضد ' + (m.b ? 'لاعب ' + m.b.slice(0, 6) : 'بايه')), small('غرفة: ' + m.room))))); }).catch(() => {});
  }).catch(() => info.replaceChildren(small('تعذّر الاتصال بالسيرفر الحين')));
};

/* ---------- العروض المتحركة في واجهة اللعبة (شريط يمر) ---------- */
let OFFERS_CACHE = null;
function offersTicker(){
  const wrap = el('div', {className:'ticker'}), track = el('div', {className:'tk-track'});
  const fill = list => track.replaceChildren(...[...list, ...list].map(o => el('span', {className:'tk-item'}, '🔥 ' + (o.title ? o.title + ' — ' : '') + (o.text || ''))));
  fill(OFFERS_CACHE && OFFERS_CACHE.length ? OFFERS_CACHE : [{title:'ترقّب العروض', text:'عروض ' + TOUR.occasion + ' قريباً'}]);
  wrap.append(track);
  if (srvBase() && !OFFERS_CACHE) srvGet('/offers').then(j => { OFFERS_CACHE = j.offers || []; if (OFFERS_CACHE.length) fill(OFFERS_CACHE); }).catch(() => {});
  return wrap;
}
const baseHome = UI.screens.home;
UI.screens.home = function(s, a){
  baseHome.call(this, s, a);
  const nav = s.querySelector('nav');
  if (nav) nav.after(offersTicker()); else s.prepend(offersTicker());
};

/* ---------- شارة القدرة فوق رأس اللاعب + التناغم بين اللاعبين ---------- */
const POWER_BADGE = {'برق':'⚡', 'صاروخ':'🚀', 'جدار':'🧱', 'سحر':'🪄', 'سرعة':'💨'};
function powerBadge(p){
  const k = powerOf(p); if (!k) return null;
  return {k, e:POWER_BADGE[k], t:POWERS[k]};
}
/* التناغم: نفس المركز +1، تقييم قريب (فرق 6 أو أقل) +1، نفس القدرة +1، نفس اسم العائلة +1 */
function chemistry(a, b){
  let s = 0;
  if (a.pos === b.pos) s++;
  if (Math.abs((a.r || 0) - (b.r || 0)) <= 6) s++;
  const pa = powerOf(a); if (pa && pa === powerOf(b)) s++;
  if (a.n && b.n && a.n.split(' ')[1] && a.n.split(' ')[1] === (b.n.split(' ')[1] || '')) s++;
  return s;
}

/* ===== حماية الرسم: لو صار خطأ في منتصف الإطار، ما تبقى حالات الرسم (zoom/إزاحة) متراكمة ===== */
(function(){
  const cvEl = document.getElementById('cv');
  const resetCanvas = () => { try { cvEl.width = cvEl.width; } catch (e) {} };
  const origDraw = G.draw, origTick = G.tick;
  G.draw = function(){
    try { return origDraw.apply(this, arguments); }
    catch (e) { console.error('draw', e); resetCanvas(); }
  };
  G.tick = function(){
    try { return origTick.apply(this, arguments); }
    catch (e) { console.error('tick', e); }
  };
})();
