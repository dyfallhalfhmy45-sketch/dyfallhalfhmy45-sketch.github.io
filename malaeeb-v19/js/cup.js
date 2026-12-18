'use strict';
/* بطولة الكأس: 32 نادي أو 32 منتخب — إقصاء مباشر، مباراتك تلعبها وباقي المباريات تُحاكى */
const Cup = {
  ROUNDS:['دور الـ32','دور الـ16','ربع النهائي','نصف النهائي','النهائي'],
  pool(kind){
    const out = [];
    for (const [lg, l] of Object.entries(LEAGUES)) { if ((kind === 'nat') !== (lg === 'nat') || lg === 'club') continue; l.teams.forEach((t, i) => out.push({lg, i, r:t.r})); }
    return out.sort((a, b) => b.r - a.r);
  },
  start(kind, me){
    let pool = this.pool(kind).slice(0, 32);
    if (!pool.some(t => t.lg === me.lg && t.i === me.i)) pool[31] = {lg:me.lg, i:me.i};
    pool = pool.map(t => ({lg:t.lg, i:t.i})).sort(() => Math.random() - .5);
    SAVE.tour = {kind, ids:pool, me:pool.findIndex(t => t.lg === me.lg && t.i === me.i), rnd:0, alive:pool.map((_, k) => k), log:[], out:false, won:false};
    persist();
  },
  team(k){ const t = SAVE.tour.ids[k]; return LEAGUES[t.lg] && findTeam(t.lg, t.i); },
  opponent(){ const T = SAVE.tour, p = T.alive.indexOf(T.me); return T.alive[p ^ 1]; },
  play(){
    const T = SAVE.tour, o = this.opponent(), mt = T.ids[T.me], ot = T.ids[o], c = SAVE.classic;
    G.start('classic', {opp:'bot', diff:3, role:'player', size:c.size, len:4, lg:mt.lg, team:mt.i, olg:ot.lg, oppTeam:ot.i, stadium:SAVE.stadium, tour:1});
  },
  sim(a, b){
    const ra = this.team(a).r, rb = this.team(b).r, ga = () => { let n = 0; for (let k = 0; k < 6; k++) if (Math.random() < .16 + (ra - rb)/260) n++; return n; };
    let x = ga(), y = (() => { let n = 0; for (let k = 0; k < 6; k++) if (Math.random() < .16 + (rb - ra)/260) n++; return n; })();
    if (x === y) { if (Math.random() < .5 + (ra - rb)/200) x++; else y++; }
    return x > y ? a : b;
  },
  /* نتيجة مباراة اللاعب: تحاكي بقية الدور وتتقدم */
  report(score, side){
    const T = SAVE.tour, o = this.opponent(); let mine = score[side], theirs = score[1 - side], pen = '';
    if (mine === theirs) { const w = Math.random() < .5 + (this.team(T.me).r - this.team(o).r)/220; pen = ' (ركلات ترجيح)'; w ? mine++ : theirs++; }
    const win = mine > theirs, next = [];
    for (let p = 0; p < T.alive.length; p += 2) {
      const a = T.alive[p], b = T.alive[p + 1];
      next.push(a === T.me || b === T.me ? (win ? T.me : (a === T.me ? b : a)) : this.sim(a, b));
    }
    T.log.push(`${this.ROUNDS[T.rnd]}: ${this.team(T.me).n} ${mine}-${theirs} ${this.team(o).n}${pen}`);
    const res = `${this.ROUNDS[T.rnd]} · ${mine} - ${theirs}${pen}`;
    T.alive = next; T.rnd++;
    let title, info = res, btns = [['البطولة', () => { G.quit(); UI.go('cup'); }, 'primary']];
    if (!win) { T.out = true; title = 'خرجت من الكأس 💔'; info += `\nطلعت من ${this.ROUNDS[T.rnd - 1]}`; SAVE.gold += 40 * T.rnd; }
    else if (T.alive.length === 1) { T.won = true; SAVE.stats.cupsWon = (SAVE.stats.cupsWon || 0) + 1; title = '🏆 بطل الكأس!'; const g = T.kind === 'nat' ? 1500 : 1000; SAVE.gold += g; SAVE.gems = (SAVE.gems || 0) + 20; info += `\n+${g} ذهب · +20 جوهرة`; }
    else { title = 'تأهلت! 🔥'; info += `\nالجاي: ${this.ROUNDS[T.rnd]} ضد ${this.team(this.opponent()).n}`; SAVE.gold += 30 * T.rnd; }
    persist(); UI.overlay(title, info, btns);
  },
  screen(s){
    const T = SAVE.tour, c = SAVE.classic;
    if (!T) {
      const pick = kind => { const me = kind === 'nat' ? {lg:'nat', i:Math.min(c.lg === 'nat' ? c.team : 0, LEAGUES.nat.teams.length - 1)} : {lg:c.lg === 'nat' ? 'spl' : c.lg, i:c.lg === 'nat' ? 0 : c.team}; this.start(kind, me); UI.go('cup'); };
      s.append(el('h2', {}, '🏆 الكؤوس'), small('إقصاء مباشر: تلعب مباراتك (4 دقائق) والباقي يُحاكى. بطل الكأس ياخذ جوائز كبيرة. فريقك هو المختار في «مباراة كلاسيك».'),
        card(el('b', {}, '🛡️ كأس الأندية (32 نادي)'), small('أقوى أندية العالم + فريقك'), btn('ابدأ كأس الأندية', () => pick('club'), 'primary')),
        card(el('b', {}, '🌍 كأس المنتخبات (32 منتخب)'), small('أقوى 32 منتخب + منتخبك'), btn('ابدأ كأس المنتخبات', () => pick('nat'), 'primary')));
      return;
    }
    const nm = k => this.team(k) ? this.team(k).n : '؟';
    s.append(el('h2', {}, T.kind === 'nat' ? '🌍 كأس المنتخبات' : '🛡️ كأس الأندية'), small(T.won ? '🏆 أنت البطل!' : T.out ? '💔 انتهت رحلتك' : `الدور الحالي: ${this.ROUNDS[T.rnd]} — أنت: ${nm(T.me)}`),
      T.won || T.out ? null : card(el('b', {}, `${nm(T.me)} ⚔ ${nm(this.opponent())}`), btn('العب المباراة ▶', () => this.play(), 'primary')),
      card(el('b', {}, 'الفرق المتبقية'), small(T.alive.map(nm).join(' · '))),
      T.log.length ? card(el('b', {}, 'مبارياتك'), ...T.log.map(l => small(l))) : null,
      btn(T.won || T.out ? 'كأس جديد' : 'إلغاء الكأس', () => { SAVE.tour = null; persist(); UI.go('cup'); }, 'small'));
  }
};
