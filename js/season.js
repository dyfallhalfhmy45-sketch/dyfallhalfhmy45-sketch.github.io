'use strict';
/* المواسم والمناسبات (تقويم هجري + ميلادي)، تحدي يتغير كل 10 أيام، والمزاد وسوق اللاعبين.
   ملاحظة: مواعيد الأعياد الهجرية تعتمد على تقويم أم القرى في المتصفح، والأعياد الوطنية بتواريخها الميلادية الرسمية. */

const SEASONS = [
  {n:'محرم', c:'#2fa8ff'}, {n:'صفر', c:'#7c4dff'}, {n:'ربيع الأول', c:'#22d3ee'}, {n:'ربيع الآخر', c:'#5eead4'},
  {n:'جمادى الأولى', c:'#c6ff00'}, {n:'جمادى الآخرة', c:'#ffd166'}, {n:'رجب', c:'#ff8a1c'}, {n:'شعبان', c:'#ff4fa3'},
  {n:'رمضان', c:'#ffcc33'}, {n:'شوال', c:'#c6ff00'}, {n:'ذو القعدة', c:'#f472b6'}, {n:'ذو الحجة', c:'#a78bfa'}
];
const HIJRI_OCC = [
  [1, 1, 1, 'رأس السنة الهجرية'],
  [9, 1, 30, 'شهر رمضان'],
  [10, 1, 3, 'عيد الفطر'],
  [12, 9, 13, 'عيد الأضحى'],
];
/* الأعياد الوطنية للدول العربية (ميلادي) */
const NATIONAL_DAYS = [
  [1, 1, 'يوم السودان الوطني'], [2, 25, 'عيد الكويت الوطني'], [3, 20, 'عيد تونس الوطني'], [4, 17, 'عيد سوريا الوطني'],
  [5, 22, 'عيد اليمن الوطني'], [5, 25, 'عيد الأردن الوطني'], [7, 23, 'عيد مصر الوطني'], [9, 23, 'اليوم الوطني السعودي'],
  [10, 3, 'عيد العراق الوطني'], [11, 1, 'عيد الجزائر الوطني'], [11, 6, 'عيد المغرب الوطني'], [11, 18, 'عيد عُمان الوطني'],
  [11, 22, 'عيد لبنان الوطني'], [12, 2, 'اليوم الوطني الإماراتي'], [12, 16, 'اليوم الوطني البحريني'], [12, 18, 'اليوم الوطني القطري'],
];

/* تحديات كل 10 أيام: تدور على الموسم، كل تحدي له مكافأة */
const SEASON_CH = [
  {d:'سجّل ثلاثة أهداف في 150 ثانية', ch:{time:150, goals:3}, diff:3, gold:300},
  {d:'سجّل هدفين خلال 60 ثانية', ch:{time:60, goals:2}, diff:2, gold:200},
  {d:'فز دون أن تستقبل أي هدف', ch:{time:90, clean:true}, diff:3, gold:300},
  {d:'سجّل هدفاً من بعيد', ch:{time:120, long:1}, diff:2, gold:250},
  {d:'تخطَّ 4 مدافعين بالمهارات', ch:{time:120, beats:4}, diff:3, gold:300},
  {d:'أنت متأخر 0-2، اقلبها وفز', ch:{time:100, start:[0, 2], win:true}, diff:3, gold:400},
  {d:'تعادل 1-1 وباقي 30 ثانية، احسمها', ch:{time:30, start:[1, 1], win:true}, diff:3, gold:350},
  {d:'فز بأي فرق', ch:{time:120, win:true}, diff:4, gold:350},
  {d:'فز دون أن تستقبل، وأحرز 4 أهداف', ch:{time:150, goals:4, clean:true}, diff:4, gold:500},
  {d:'عشرة أيام، أربعة أهداف', ch:{time:150, goals:4}, diff:4, gold:450},
];

const DAY_MS = 864e5;
const Season = {
  /* التقويم الهجري بالمتصفح (أم القرى)، والميلادي بالتاريخ المحلي */
  info(now = new Date()){
    const g = {d:now.getDate(), m:now.getMonth()+1, y:now.getFullYear()};
    let h = {d:1, m:1, y:1447, n:SEASONS[0].n};
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day:'numeric', month:'numeric', year:'numeric'}).formatToParts(now);
      const v = t => Number(parts.find(p => p.type === t)?.value);
      h = {d:v('day'), m:v('month'), y:v('year')};
    } catch (e) { /* متصفح قديم: نتجاوز الهجري */ }
    h.n = SEASONS[(h.m - 1 + 12) % 12].n;
    const day = Math.floor(now.getTime() / DAY_MS);
    const occ = HIJRI_OCC.find(([m, d1, d2]) => h.m === m && h.d >= d1 && h.d <= d2);
    const nat = NATIONAL_DAYS.find(([m, d]) => g.m === m && g.d === d);
    return {g, h, season:(h.m - 1 + 12) % 12, occ: occ ? occ[3] : nat ? nat[2] : null, cycle:Math.floor(day / 10), left:10 - (day % 10), day};
  },
  challenge(cycle){ return SEASON_CH[cycle % SEASON_CH.length]; },
  play(){
    const inf = this.info(), c = this.challenge(inf.cycle);
    G.start('match', {opp:'bot', diff:c.diff, ch:c.ch, seasonCh:{cycle:inf.cycle, ch:c.ch, reward:c.gold}, stadium:SAVE.stadium});
    FX.say(c.d, 160);
  },
  /* يُستدعى من نهاية المباراة */
  report(sc, mine, theirs, m){
    const c = sc.ch, ok = c.goals ? mine >= c.goals : c.long ? m.longCount >= c.long : c.beats ? m.beats >= c.beats : c.clean ? mine > theirs && theirs === 0 : mine > theirs;
    SAVE.season = SAVE.season || {claimed:-1, bought:[]};
    let info = `${mine} - ${theirs}`;
    if (ok && SAVE.season.claimed !== sc.cycle) { SAVE.season.claimed = sc.cycle; const g = earn(sc.reward); SAVE.gold += g; SAVE.gems += 2; info += ` · +${g} 🪙 · +2 💎`; }
    persist(); G.over = true;
    UI.overlay(ok ? '✅ أنجزت تحدي الـ10 أيام' : 'ما ضبطت التحدي، جرّب مرة ثانية', info, [['جرّب مرة ثانية', () => this.play(), 'primary'], ['القائمة', () => G.quit()]]);
  }
};
const fairOf = r => Math.round(Math.pow(Math.max(0, r - 45), 2) * 4);
const DAY_MARKET_SEED = day => hashStr('market|' + day);

/* المزاد: تعرض لاعب احتياط، يبقى 24 ساعة. إذا السعر معقول يشتريه أحد، وإلا يرجع لك. */
const Auction = {
  listings(){ return SAVE.auction || []; },
  /* يحدّث المعروض: بيع أو رجوع */
  resolve(now = Date.now()){
    let changed = false;
    SAVE.auction = (SAVE.auction || []).filter(L => {
      const fair = fairOf(L.r);
      if (L.ends > now && !(L.price <= fair && Math.random() < .25)) return true;
      changed = true;
      if (L.price <= fair * 1.15) { const g = Math.round(L.price * .9); SAVE.gold += g; toast(`بيع ${L.n} بـ ${L.price} 🪙 (بعد العمولة ${g})`); }
      else this.returnPlayer(L);
      return false;
    });
    if (changed) { syncClub(); persist(); }
  },
  returnPlayer(L){
    const bench = SAVE.club.bench, ar = PCODE[L.pos] || 'وسط', same = bench.map((p, i) => ({p, i})).filter(x => x.p.pos === ar).sort((a, b) => a.p.r - b.p.r)[0];
    if (same && same.p.r < L.r) bench[same.i] = {n:L.n, r:L.r, pos:ar, ce:L.ce, pop:50, en:100, rt:[]};
    else { SAVE.gold += Math.round(fairOf(L.r) * .6); toast(`${L.n} رجع لك، وانصرف لك تعويض 🪙`); }
  },
  list(i, price){
    const p = SAVE.club.bench[i];
    if (!p) return toast('هذا المركز فاضي');
    if (SAVE.auction.length >= 4) return toast('أقصى شي 4 لاعبين معروضين');
    if (!Number.isFinite(price) || price < 50 || price > 1e6) return toast('السعر لازم بين 50 و 1,000,000 🪙');
    SAVE.auction.push({id:Date.now().toString(36) + i, n:p.n, r:p.r, pos:CODE_OF[p.pos] || 'MID', ce:p.ce, price:Math.round(price), ends:Date.now() + DAY_MS, slot:i});
    SAVE.club.bench[i] = newPlayer(0, Math.max(46, p.r - 8), p.pos);
    syncClub(); persist(); UI.go('auction'); toast('تم عرض اللاعب للبيع 24 ساعة');
  },
  unlist(idx){
    const L = SAVE.auction[idx]; if (!L) return;
    SAVE.auction.splice(idx, 1); this.returnPlayer(L); syncClub(); persist(); UI.go('auction');
  },
  /* سوق اللاعبين: 6 لاعبين يتجددون كل يوم */
  market(){
    const day = Math.floor(Date.now() / DAY_MS), rnd = rng(DAY_MARKET_SEED(day)), POS = ['GK','DEF','MID','ATT'];
    return Array.from({length:6}, (_, k) => {
      const pos = POS[k % 4], r = 55 + Math.floor(rnd()*34), price = Math.round(fairOf(r) * (.9 + rnd()*.4));
      return {key:day + '-' + k, n:SQ_FIRST[Math.floor(rnd()*SQ_FIRST.length)] + ' ' + SQ_LAST[Math.floor(rnd()*SQ_LAST.length)], pos, r, price};
    });
  },
  buy(m){
    SAVE.season = SAVE.season || {claimed:-1, bought:[]};
    if (SAVE.season.bought.includes(m.key)) return toast('اشتريته قبل');
    const bench = SAVE.club.bench, ar = PCODE[m.pos], same = bench.map((p, i) => ({p, i})).filter(x => x.p.pos === ar).sort((a, b) => a.p.r - b.p.r)[0];
    if (!same || same.p.r >= m.r) return toast('ما هو أحسن من احتياطك بنفس المركز');
    if (!spend(m.price)) return;
    bench[same.i] = {n:m.n, r:m.r, pos:ar, ce:Math.floor(Math.random()*12), pop:50, en:100, rt:[]};
    SAVE.season.bought.push(m.key); syncClub(); persist(); toast(`انضم ${m.n} للاحتياط 🎉`); UI.go('auction');
  }
};

UI.screens.season = function(s){
  const inf = Season.info(), c = Season.challenge(inf.cycle), se = SEASONS[inf.season];
  const claimed = SAVE.season && SAVE.season.claimed === inf.cycle;
  s.append(el('h2', {className:'pg-title'}, `🌙 ${inf.h.d} ${se.n} ${inf.h.y} هـ`),
    el('p', {className:'mute'}, `${inf.g.d}/${inf.g.m}/${inf.g.y} ميلادي · الموسم: ${se.n}`),
    inf.occ ? card(el('b', {}, '🎉 ' + inf.occ), small('بطاقات وتحديات خاصة بهالمناسبة طول المدة.')) : card(el('b', {}, 'مواسم السنة'), small('12 موسم حسب الشهر الهجري، وكل موسم له لونه وبطاقاته.')),
    card(el('b', {}, '🔥 تحدي الـ10 أيام'), small(c.d), small(`الباقي ${inf.left} ${inf.left === 1 ? 'يوم' : 'أيام'} · المكافأة ${c.gold} 🪙 + 2 💎`),
      small(claimed ? '✅ أخذت مكافأة هالدورة' : 'افز لتاخذ المكافأة (مرة وحدة بالدورة)'),
      btn('ابدأ التحدي ▶', () => Season.play(), 'primary')),
    card(el('b', {}, 'المواسم الـ12'), el('div', {className:'row'}, ...SEASONS.map((x, i) => el('span', {className:'chip' + (i === inf.season ? ' sel' : ''), style:`border-color:${x.c}`}, x.n)))),
    small('مواعيد الأعياد الوطنية ثابتة بتاريخها الميلادي، والهجرية حسب تقويم أم القرى.'));
};

UI.screens.auction = function(s){
  Auction.resolve();
  const bench = SAVE.club.bench, MKT = Auction.market(), bought = (SAVE.season && SAVE.season.bought) || [];
  const price = el('input', {type:'number', min:50, value:300, className:'pinput', ariaLabel:'السعر'});
  s.append(el('h2', {className:'pg-title'}, '🏷️ المزاد والتداول'),
    el('p', {className:'mute'}, 'عمولة البيع 10%. اللاعب المعروض يبقى 24 ساعة، فيه فرصة يشتريه أحد إذا السعر معقول. إذا ما انباع يرجع لك. الكل بالذهب داخل اللعبة.'),
    card(el('b', {}, 'عرض لاعب للبيع (من الاحتياط)'), price,
      ...bench.map((p, i) => el('div', {className:'row'}, el('span', {}, `${p.n} · ${p.r} · ${PCODE[p.pos] || p.pos}`), btn('عرض للبيع', () => Auction.list(i, Number(price.value)), 'small')))),
    card(el('b', {}, 'معروض الآن'), ...(SAVE.auction.length ? SAVE.auction.map((L, idx) => el('div', {className:'row'},
      el('span', {}, `${L.n} · ${L.r} · ${L.price} 🪙 · باقي ${Math.max(0, Math.round((L.ends - Date.now()) / 3600000))} ساعة`), btn('سحب', () => Auction.unlist(idx), 'small'))) : [small('ما في شي معروض.')])),
    card(el('b', {}, 'سوق اليوم (يتجدد كل يوم)'), ...MKT.map(m => el('div', {className:'row'},
      el('span', {}, `${m.n} · ${m.r} · ${PCODE[m.pos] || m.pos} · ${m.price} 🪙`),
      bought.includes(m.key) ? small('✔ اشتريته') : btn('اشتري', () => Auction.buy(m), 'small')))),
    small('السوق يضيف اللاعب للاحتياط بنفس المركز، إذا كان أحسن من أضعف لاعب بنفس المركز.'));
};
