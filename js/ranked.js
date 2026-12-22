/* ===== الرانك: سلم أقسام أسبوعي (مثل FUT Champions/Division Rivals) =====
   الفكرة: كل قسم يلعب ضد بوتات أقوى من اللي قبله. الفوز +3، التعادل +1، الخسارة 0.
   10 نقاط = ترقية للقسم التالي. كل أسبوع يتصفّر الرصيد، وتأخذ مكافأة حسب أعلى قسم وصلت له.
   ما فيه هبوط: الخسارة ما تنزلك، عشان ما يتراجع الحماس. */

const RANK_DIVS = [
  {n:'برونز', c:'#b07a4a', diff:1},
  {n:'فضة',   c:'#c0c8d4', diff:1},
  {n:'ذهب',   c:'#f5c542', diff:2},
  {n:'بلاتيني', c:'#6fd6d0', diff:2},
  {n:'ألماس', c:'#4aa8ff', diff:3},
  {n:'نخبة',  c:'#d04bff', diff:3}
];
const RANK_NEED = 10;
const RANK_WEEK = 7 * 86400000;
const Ranked = {
  week(){ return Math.floor(Date.now() / RANK_WEEK); },
  /* تصفير أسبوعي + مكافأة الأسبوع السابق (مرة وحدة) */
  roll(){
    const r = SAVE.rank, w = this.week();
    if (r.wk === w) return;
    if (r.wk >= 0 && r.paid !== r.wk) {
      const gold = 150 + r.best * 120;
      r.paid = r.wk; SAVE.gold += gold; r.lastReward = gold;
    }
    r.wk = w; r.pts = 0; r.w = 0; r.d = 0; r.l = 0;
    persist();
  },
  start(){
    this.roll();
    const d = RANK_DIVS[SAVE.rank.div];
    G.start('match', {opp:'bot', diff:d.diff, ranked:true, stadium:SAVE.stadium});
  },
  /* يُستدعى من نهاية المباراة */
  report(mine, theirs){
    this.roll();
    const r = SAVE.rank;
    let delta, title;
    if (mine > theirs) { delta = 3; r.w++; title = 'فوز في الرانك 🏆'; }
    else if (mine === theirs) { delta = 1; r.d++; title = 'تعادل في الرانك'; }
    else { delta = 0; r.l++; title = 'خسارة في الرانك'; }
    r.pts += delta;
    let up = false;
    while (r.pts >= RANK_NEED && r.div < RANK_DIVS.length - 1) { r.pts -= RANK_NEED; r.div++; up = true; }
    if (r.div === RANK_DIVS.length - 1 && r.pts > RANK_NEED) r.pts = RANK_NEED;
    if (r.div > r.best) r.best = r.div;
    const on = !!(G.opts && G.opts.opp === 'online');
    G.rankQ = false; persist(); G.over = true;
    const d = RANK_DIVS[r.div];
    UI.overlay(up ? `⬆️ ترقّيت إلى ${d.n}` : title, `${mine} - ${theirs} · +${delta} نقطة`,
      [['مباراة الرانك التالية ▶', () => on ? this.online() : this.start(), 'primary'], ['القائمة', () => G.quit()]]);
  }
};

/* حفظ الحالة */
const _rkDefault = defaultSave;
defaultSave = function(){ const d = _rkDefault(); d.rank = {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0}; return d; };
const _rkSanitize = sanitizeSave;
sanitizeSave = function(o){
  const d = _rkSanitize(o), r = o && o.rank;
  const n = (v, def, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : def;
  d.rank = r && typeof r === 'object' ? {
    div: n(r.div, 0, RANK_DIVS.length - 1), pts: n(r.pts, 0, 999), w: n(r.w, 0, 99999), d: n(r.d, 0, 99999), l: n(r.l, 0, 99999),
    wk: Number.isInteger(r.wk) ? r.wk : -1, paid: Number.isInteger(r.paid) ? r.paid : -1,
    best: n(r.best, 0, RANK_DIVS.length - 1), lastReward: n(r.lastReward, 0, 1e7)
  } : {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0};
  return d;
};

/* شاشة الرانك */
UI.screens.rank = function(s){
  Ranked.roll();
  const r = SAVE.rank, d = RANK_DIVS[r.div], next = RANK_DIVS[Math.min(r.div + 1, RANK_DIVS.length - 1)];
  const pct = r.div === RANK_DIVS.length - 1 ? 100 : Math.round(r.pts / RANK_NEED * 100);
  const daysLeft = Math.max(0, Math.ceil(((Ranked.week() + 1) * RANK_WEEK - Date.now()) / 864e5));
  s.append(el('h2', {}, '🥇 الرانك'),
    el('div', {className:'card hero'},
      el('span', {className:'ico', style:`color:${d.c}`}, '🏅'),
      el('b', {style:`color:${d.c}`}, `القسم: ${d.n}`),
      small(r.div === RANK_DIVS.length - 1 ? 'وصلت لأعلى قسم' : `${r.pts} / ${RANK_NEED} نقطة للترقية إلى ${next.n}`),
      el('div', {style:'height:12px;border-radius:8px;background:#0006;overflow:hidden;margin-top:8px'},
        el('div', {style:`height:100%;width:${pct}%;background:${d.c};transition:width .4s`}))),
    el('div', {className:'grid'},
      card(el('b', {}, 'الفوز'), el('span', {}, `${r.w} فوز · ${r.d} تعادل · ${r.l} خسارة`)),
      card(el('b', {}, 'الأسبوع يتجدد بعد'), el('span', {}, `${daysLeft} يوم`)),
      card(el('b', {}, 'مكافأة الأسبوع'), el('span', {}, `150 + ${r.best} × 120 🪙 حسب أعلى قسم`))),
    el('p', {className:'mute'}, 'الفوز +3 نقاط، التعادل +1، الخسارة 0. كل 10 نقاط ترقية. الخسارة ما تنزّلك.'),
    btn('ابدأ مباراة الرانك ▶', () => Ranked.start(), 'primary'),
    el('div', {className:'row'}, ...RANK_DIVS.map((x, i) => el('span', {className:'chip', style:`border-color:${x.c};${i === r.div ? 'background:'+x.c+'33' : 'opacity:.6'}`}, x.n))));
};

/* الحفظ الذي أُنشئ قبل تحميل هذا الملف ما فيه حقل الرانك، نضيفه هنا */
if (typeof SAVE !== 'undefined' && !SAVE.rank) SAVE.rank = {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0};

/* ===== رانك ناديك أونلاين: مطابقة حقيقية مع لاعب عبر الاتصال الموجود ===== */
const _rkStart = G.start;
G.start = function(mode, opts = {}){
  opts.ranked = !!this.rankQ && opts.opp === 'online';
  if (opts.opp !== 'online') this.rankQ = false;
  return _rkStart.call(this, mode, opts);
};
Ranked.online = function(){
  this.roll();
  G.rankQ = true;
  Net.quick(msg => toast(msg));
};
/* بطاقة تحت "قابل لاعب" في شاشة اللعب أونلاين */
const _rkOnline = UI.screens.online;
UI.screens.online = function(s, a){
  _rkOnline.call(this, s, a);
  const base = [...s.querySelectorAll('.card')].find(c => c.innerText.includes('قابل لاعب'));
  const box = el('div', {className:'card hero'},
    el('b', {}, '🏆 رانك ناديك'),
    small('مباراة رانك أونلاين ضد لاعب حقيقي. الفوز يرفع نقاط قسمك، وكل 10 نقاط ترقية.'),
    btn('ابحث عن خصم رانك', () => Ranked.online(), 'primary'));
  if (base) base.insertAdjacentElement('afterend', box); else s.append(box);
};
