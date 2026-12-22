/* ===== الرانك: سلم أقسام أسبوعي =====
   الفوز +3، التعادل +1، الخسارة 0. الترقية تحتاج نقاط أكثر كل مستوى (الخط يبطأ).
   كل مستوى له شكل ومكافأة. الأسبوع يتصفّر كل 7 أيام، ومكافأة أسبوعية حسب أعلى قسم.
   ما فيه هبوط: الخسارة ما تنزّلك. */

const RANK_DIVS = [
  {n:'برونز',   c:'#b07a4a', diff:1, shape:'shield',  g:0,    m:0},
  {n:'فضة',     c:'#c0c8d4', diff:1, shape:'hex',     g:300,  m:0},
  {n:'ذهب',     c:'#f5c542', diff:2, shape:'star',    g:500,  m:5},
  {n:'بلاتيني', c:'#6fd6d0', diff:2, shape:'diamond', g:800,  m:10},
  {n:'ألماس',   c:'#4aa8ff', diff:3, shape:'crown',   g:1200, m:15},
  {n:'نخبة',    c:'#d04bff', diff:3, shape:'gem',     g:1800, m:25}
];
const rankNeed = d => 10 + d * 5;          // نقاط الترقية من هذا القسم للي بعده
const RANK_WEEK = 7 * 86400000;

const RK_PATH = {
  shield:'M24 4 L42 10 V24 C42 36 34 42 24 46 C14 42 6 36 6 24 V10 Z',
  hex:'M24 3 L43 14 V34 L24 45 L5 34 V14 Z',
  diamond:'M24 3 L45 24 L24 45 L3 24 Z',
  crown:'M5 38 L3 13 L15 24 L24 6 L33 24 L45 13 L43 38 Z',
  gem:'M16 4 H32 L44 16 V32 L32 44 H16 L4 32 V16 Z'
};
const rkShape = (d, size=48) => {
  const div = RANK_DIVS[d];
  let inner = div.shape === 'star'
    ? `<polygon points="${Array.from({length:10}, (_, i) => { const a = -Math.PI/2 + i*Math.PI/5, r = i%2 ? 9 : 22; return (24 + r*Math.cos(a)).toFixed(1)+','+(24 + r*Math.sin(a)).toFixed(1); }).join(' ')}" fill="${div.c}" stroke="#fff" stroke-width="2"/>`
    : `<path d="${RK_PATH[div.shape]}" fill="${div.c}" stroke="#fff" stroke-width="2"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
};

const Ranked = {
  week(){ return Math.floor(Date.now() / RANK_WEEK); },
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
    G.start('match', {opp:'bot', diff:RANK_DIVS[SAVE.rank.div].diff, ranked:true, stadium:SAVE.stadium});
  },
  online(){
    this.roll();
    G.rankQ = true;
    Net.quick(msg => toast(msg));
  },
  /* مكافأة الوصول لكل قسم (مرة وحدة لكل قسم) */
  claim(d){
    const r = SAVE.rank, rw = RANK_DIVS[d];
    if (r.claimed.includes(d) || (rw.g === 0 && rw.m === 0)) return null;
    r.claimed.push(d); SAVE.gold += rw.g; SAVE.gems += rw.m;
    return rw;
  },
  /* نافذة الرانك: الخط يرتفع بالأنيميشن، ومع الترقية يطلع الشكل الجديد */
  modal(o){
    const wrap = el('div', {className:'rkm', style:'position:fixed;inset:0;z-index:300;background:#05030dd9;display:flex;align-items:center;justify-content:center;padding:16px'});
    const card = el('div', {style:'background:#1a1433;border:2px solid #7c4dff;border-radius:18px;padding:22px;width:min(92vw,380px);text-align:center;color:#fff;box-shadow:0 0 40px #7c4dff66'});
    const ico = el('div', {style:'transition:transform .6s'});
    ico.innerHTML = rkShape(o.div);
    const title = el('h2', {style:'margin:8px 0;color:#c8ff1a'}, o.title);
    const info = el('p', {style:'margin:0 0 12px;opacity:.9'}, o.info);
    const fill = el('div', {style:`height:100%;width:${o.oldPct}%;background:${RANK_DIVS[o.div].c};transition:width 1s ease`});
    const bar = el('div', {style:'height:16px;border-radius:9px;background:#0007;overflow:hidden;border:1px solid #fff3'}, fill);
    const reward = el('p', {style:'min-height:24px;margin:12px 0 0;color:#ffb347;font-weight:700'});
    const btns = el('div', {style:'display:flex;gap:8px;justify-content:center;margin-top:16px;opacity:0;transition:opacity .4s'},
      btn('مباراة الرانك التالية ▶', () => { wrap.remove(); o.next(); }, 'primary'),
      btn('القائمة', () => { wrap.remove(); G.quit(); }));
    card.append(ico, title, info, bar, reward, btns);
    wrap.append(card); document.body.append(wrap);
    const t = (ms, f) => setTimeout(() => { if (wrap.isConnected) f(); }, ms);
    t(400, () => { fill.style.width = o.newPct + '%'; });
    if (o.promoted) {
      t(1500, () => { fill.style.width = '100%'; reward.textContent = `⬆️ ترقّيت إلى ${RANK_DIVS[o.div].n}`; });
      t(2300, () => { fill.style.transition = 'none'; fill.style.width = '0%'; ico.innerHTML = rkShape(o.div, 72); ico.style.transform = 'scale(1.3)'; title.textContent = 'شكل جديد!'; });
      t(2500, () => { fill.style.transition = 'width 1s ease'; fill.style.width = o.newPct + '%'; ico.style.transform = 'scale(1)'; });
      t(3400, () => { if (o.reward) reward.textContent = `🎁 مكافأة ${RANK_DIVS[o.div].n}: ${o.reward.g} 🪙${o.reward.m ? ' · ' + o.reward.m + ' 💎' : ''}`; btns.style.opacity = 1; });
    } else t(1600, () => { btns.style.opacity = 1; });
  },
  /* يُستدعى من نهاية المباراة */
  report(mine, theirs){
    this.roll();
    const r = SAVE.rank, on = !!(G.opts && G.opts.opp === 'online');
    const oldDiv = r.div, oldPts = r.pts;
    let delta, title;
    if (mine > theirs) { delta = 3; r.w++; title = 'فوز في الرانك 🏆'; }
    else if (mine === theirs) { delta = 1; r.d++; title = 'تعادل في الرانك'; }
    else { delta = 0; r.l++; title = 'خسارة في الرانك'; }
    r.pts += delta;
    let reached = [];
    while (r.pts >= rankNeed(r.div) && r.div < RANK_DIVS.length - 1) { r.pts -= rankNeed(r.div); r.div++; reached.push(r.div); }
    if (r.div === RANK_DIVS.length - 1 && r.pts > rankNeed(r.div)) r.pts = rankNeed(r.div);
    if (r.div > r.best) r.best = r.div;
    const rewards = reached.map(d => this.claim(d)).filter(Boolean);
    const rw = rewards[rewards.length - 1] || null;
    G.rankQ = false; persist(); G.over = true;
    const need = rankNeed(r.div), start = rankNeed(oldDiv);
    this.modal({
      div: r.div, title, info: `${mine} - ${theirs} · +${delta} نقطة`,
      oldPct: Math.round(oldPts / start * 100), newPct: r.div === RANK_DIVS.length - 1 ? 100 : Math.round(r.pts / need * 100),
      promoted: reached.length > 0, reward: rw, next: () => on ? this.online() : this.start()
    });
  }
};

/* حفظ الحالة */
const _rkDefault = defaultSave;
defaultSave = function(){ const d = _rkDefault(); d.rank = {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0, claimed:[]}; return d; };
const _rkSanitize = sanitizeSave;
sanitizeSave = function(o){
  const d = _rkSanitize(o), r = o && o.rank;
  const n = (v, def, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : def;
  d.rank = r && typeof r === 'object' ? {
    div: n(r.div, 0, RANK_DIVS.length - 1), pts: n(r.pts, 0, 999), w: n(r.w, 0, 99999), d: n(r.d, 0, 99999), l: n(r.l, 0, 99999),
    wk: Number.isInteger(r.wk) ? r.wk : -1, paid: Number.isInteger(r.paid) ? r.paid : -1,
    best: n(r.best, 0, RANK_DIVS.length - 1), lastReward: n(r.lastReward, 0, 1e7),
    claimed: Array.isArray(r.claimed) ? r.claimed.filter(x => Number.isInteger(x) && x >= 0 && x < RANK_DIVS.length) : []
  } : {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0, claimed:[]};
  return d;
};
if (typeof SAVE !== 'undefined' && !SAVE.rank) SAVE.rank = {div:0, pts:0, w:0, d:0, l:0, wk:-1, paid:-1, best:0, lastReward:0, claimed:[]};
if (typeof SAVE !== 'undefined' && !Array.isArray(SAVE.rank.claimed)) SAVE.rank.claimed = [];

/* مباريات الرانك أونلاين */
const _rkStart = G.start;
G.start = function(mode, opts = {}){
  opts.ranked = !!this.rankQ && opts.opp === 'online';
  if (opts.opp !== 'online') this.rankQ = false;
  return _rkStart.call(this, mode, opts);
};
const _rkOnline = UI.screens.online;
UI.screens.online = function(s, a){
  _rkOnline.call(this, s, a);
  const base = [...s.querySelectorAll('.card')].find(c => c.innerText.includes('قابل لاعب'));
  const box = el('div', {className:'card hero'},
    el('b', {}, '🏆 رانك ناديك'),
    small('مباراة رانك أونلاين ضد لاعب حقيقي. الفوز يرفع نقاط قسمك.'),
    btn('ابحث عن خصم رانك', () => Ranked.online(), 'primary'));
  if (base) base.insertAdjacentElement('afterend', box); else s.append(box);
};

/* لوحة الرانك على يسار شاشة النادي، وتحتها السلم */
const rankPanel = () => {
  Ranked.roll();
  const r = SAVE.rank, d = RANK_DIVS[r.div];
  const top = r.div === RANK_DIVS.length - 1;
  const pct = top ? 100 : Math.round(r.pts / rankNeed(r.div) * 100);
  const daysLeft = Math.max(0, Math.ceil(((Ranked.week() + 1) * RANK_WEEK - Date.now()) / 864e5));
  const head = el('div', {className:'card hero', style:'display:flex;gap:12px;align-items:center'},
    el('div', {innerHTML: rkShape(r.div, 64)}),
    el('div', {style:'flex:1'},
      el('b', {style:`color:${d.c};font-size:20px`}, `${d.n} · الرانك الأسبوعي`),
      small(top ? 'وصلت لأعلى قسم' : `${r.pts} / ${rankNeed(r.div)} نقطة للترقية`),
      el('div', {style:'height:10px;border-radius:8px;background:#0006;overflow:hidden;margin-top:6px'},
        el('div', {style:`height:100%;width:${pct}%;background:${d.c};transition:width .6s`})),
      small(`${r.w} فوز · ${r.d} تعادل · ${r.l} خسارة · يتجدد بعد ${daysLeft} يوم`)));
  const ladder = el('div', {className:'card', style:'display:flex;flex-direction:column;gap:6px'},
    el('b', {}, '🪜 السلم والمكافآت'),
    ...RANK_DIVS.map((x, i) => {
      const state = i < r.div || r.claimed.includes(i) ? '✅' : i === r.div ? '▶' : '🔒';
      const rw = i === 0 ? 'البداية' : `${x.g} 🪙${x.m ? ' · ' + x.m + ' 💎' : ''}`;
      const need = i < RANK_DIVS.length - 1 ? `${rankNeed(i)} نقطة للتالي` : 'أعلى قسم';
      return el('div', {style:`display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;border:1px solid ${x.c}${i === r.div ? '' : '55'};background:${i === r.div ? x.c + '22' : 'transparent'}`},
        el('span', {innerHTML: rkShape(i, 30)}),
        el('div', {style:'flex:1'}, el('b', {style:`color:${x.c}`}, x.n), small(need)),
        el('span', {style:'font-size:13px'}, rw), el('span', {}, state));
    }));
  const panel = el('div', {style:'width:min(100%,400px);margin-inline-end:auto;margin-bottom:14px;display:flex;flex-direction:column;gap:10px'}, head, ladder);
  return panel;
};
const _rkClub = UI.screens.club;
UI.screens.club = function(s, a){
  _rkClub.call(this, s, a);
  s.prepend(rankPanel());
};
