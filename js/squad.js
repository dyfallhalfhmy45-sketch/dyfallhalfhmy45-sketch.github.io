'use strict';
/* التشكيلة: 18 لاعباً لكل فريق (أساسي + احتياط)، تشكيلات، قوة اللاعب حسب مركزه، وتبديلات.
   كل الأسماء مخترعة ولا علاقة لها بلاعبين حقيقيين. */
const PCODE = {GK:'حارس', DEF:'مدافع', MID:'وسط', ATT:'مهاجم'};
const CODE_OF = {'حارس':'GK', 'مدافع':'DEF', 'وسط':'MID', 'مهاجم':'ATT'};
/* كل صف: [عدد اللاعبين، العمق من مرمانا 0..1] */
const FORMATIONS = {
  11:{'4-4-2':[[4,.17],[4,.38],[2,.6]], '4-3-3':[[4,.17],[3,.37],[3,.6]], '3-5-2':[[3,.16],[5,.38],[2,.6]],
      '4-2-3-1':[[4,.17],[2,.32],[3,.47],[1,.62]], '5-3-2':[[5,.15],[3,.38],[2,.6]]},
  7:{'3-2-1':[[3,.2],[2,.4],[1,.62]], '2-3-1':[[2,.2],[3,.42],[1,.62]], '3-1-2':[[3,.2],[1,.4],[2,.6]]},
  5:{'2-1-1':[[2,.22],[1,.46],[1,.6]], '1-2-1':[[1,.2],[2,.42],[1,.6]], '2-2':[[2,.22],[2,.55]]}
};
const DEF_FORM = {11:'4-4-2', 7:'3-2-1', 5:'2-1-1'};
const SQ_MAX_SUBS = 5;

/* خانات التشكيلة: [{pos, d, w}] والحارس أولاً */
function formSlots(size, f){
  const rows = (FORMATIONS[size] || FORMATIONS[11])[f] || FORMATIONS[size][DEF_FORM[size]];
  const slots = [{pos:'GK', d:0, w:.5}];
  rows.forEach(([n, d], ri) => {
    const pos = ri === 0 ? 'DEF' : ri === rows.length - 1 ? 'ATT' : 'MID';
    for (let i = 0; i < n; i++) slots.push({pos, d, w:n === 1 ? .5 : n === 2 ? .36 + .28*i : n === 3 ? .2 + .3*i : .13 + .74*i/(n-1)});
  });
  return slots;
}
/* خسارة القوة عند اللعب خارج المركز */
function fitPenalty(slotPos, pos){
  if (slotPos === pos) return 0;
  if (slotPos === 'GK' || pos === 'GK') return 30;
  return (slotPos === 'MID' || pos === 'MID') ? 6 : 14;
}
/* مهارات تقريبية مشتقة من القوة والمركز: للعرض فقط */
function playerStats(p){
  const k = {GK:[.8,.6,.7,.95], DEF:[.85,.68,.78,.95], MID:[.9,.86,.95,.8], ATT:[.98,.97,.82,.55]}[p.pos];
  const v = x => clamp(Math.round(p.r*x + ((p.seed || 0)%7) - 3), 30, 99);
  return p.pos === 'GK' ? [['تصدي', v(k[3]+.1)], ['ارتماء', v(k[0])], ['تمرير', v(k[1])], ['سرعة', v(k[2]-.2)]]
    : [['سرعة', v(k[0])], ['تسديد', v(k[1])], ['تمرير', v(k[2])], ['دفاع', v(k[3])]];
}

const SQ_FIRST = ['سالم','ماجد','تركي','نواف','فيصل','بدر','ريان','عمر','ياسر','حمزة','زياد','مشعل','عادل','أنس','وليد','سامي','خالد','رامي','هاني','جاسر','مروان','لؤي','نبيل','صالح','إياد','يزن','شهاب','كنان'];
const SQ_LAST = ['الصقر','البرق','المدفع','الجدار','الساحر','القناص','الريح','الهداف','الأسد','المايسترو','الطيار','الصخرة','النمر','الفارس','العاصفة','الذئب','السهم','الغيمة','الصاروخ','الدرع'];
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s){ let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

/* مجموعة اللاعبين الثابتة لفريق: 18 لاعباً مولّدين من اسم الفريق وقوته */
function poolFor(team){
  const rnd = rng(hashStr(team.n + '|' + team.r)), used = new Set(), out = [];
  const POOL = ['GK','DEF','DEF','DEF','DEF','MID','MID','MID','MID','ATT','ATT',  'GK','DEF','DEF','MID','MID','ATT','ATT'];
  POOL.forEach((pos, i) => {
    let n; do { n = SQ_FIRST[Math.floor(rnd()*SQ_FIRST.length)] + ' ' + SQ_LAST[Math.floor(rnd()*SQ_LAST.length)]; } while (used.has(n)); used.add(n);
    const sub = i >= 11, r = clamp(Math.round(team.r + (rnd()*10 - 4) - (sub ? 7 : 0) + (pos === 'ATT' ? 1 : 0)), 50, 97);
    out.push({n, r, pos, seed:Math.floor(rnd()*97), ce:Math.floor(rnd()*12)});
  });
  return out;
}
function clubPool(){
  const c = SAVE.club;
  return [...c.players.map((p, i) => ({n:p.n, r:p.r, pos:CODE_OF[p.pos] || 'MID', seed:i*5 + 3, ci:i, ce:p.ce, rar:p.rar, pop:p.pop, en:p.en, kd:p.kd})),
          ...c.bench.map((p, i) => ({n:p.n, r:p.r, pos:CODE_OF[p.pos] || 'MID', seed:i*7 + 11, cb:i, ce:p.ce, rar:p.rar, pop:p.pop, en:p.en, kd:p.kd}))];
}

/* أفضل توزيع تلقائي: لكل خانة أقوى لاعب متاح بنفس المركز، ثم أقل خسارة */
function autoFill(pool, slots){
  const left = pool.map((_, i) => i), ord = [];
  for (const s of slots) {
    let best = -1, bv = -1e9;
    for (const i of left) { const v = pool[i].r - fitPenalty(s.pos, pool[i].pos); if (v > bv) { bv = v; best = i; } }
    ord.push(best); left.splice(left.indexOf(best), 1);
  }
  const bench = left.sort((a, b) => pool[b].r - pool[a].r);
  return [...ord, ...bench];
}
const sqKey = (lg, idx, size) => `${lg}|${idx}|${size}`;
function sqSaved(key, size){
  const s = SAVE.sq && SAVE.sq[key];
  if (!s || !FORMATIONS[size][s.f] || !Array.isArray(s.o) || s.o.length !== 18) return null;
  return s;
}
/* يعيد تشكيلة جاهزة: {f, pool, ord, slots} */
function squadFor(lg, idx, size){
  const team = findTeam(lg, idx), pool = lg === 'club' ? clubPool() : poolFor(team), key = sqKey(lg, idx, size);
  let f = DEF_FORM[size], ord = null; const sv = sqSaved(key, size);
  if (sv) { f = sv.f; ord = sv.o; }
  const slots = formSlots(size, f);
  if (!ord || new Set(ord).size !== 18) ord = autoFill(pool, slots);
  return {lg, idx, size, key, team, f, pool, ord, slots};
}
function squadSave(sq){ SAVE.sq = SAVE.sq || {}; SAVE.sq[sq.key] = {f:sq.f, o:sq.ord.slice()}; persist(); }
function squadSetForm(sq, f){ sq.f = f; sq.slots = formSlots(sq.size, f); sq.ord = autoFill(sq.pool, sq.slots); squadSave(sq); }
/* قوة اللاعب في خانته */
const effRating = (pl, slotPos) => Math.max(40, pl.r - fitPenalty(slotPos, pl.pos));
function squadRating(sq){
  let t = 0; for (let i = 0; i < sq.size; i++) t += effRating(sq.pool[sq.ord[i]], sq.slots[i].pos);
  return Math.round(t / sq.size);
}
/* نسخة خفيفة تُرسل للمباراة والأونلاين */
function lineupOf(sq){
  const p = i => { const x = sq.pool[sq.ord[i]]; return {n:x.n, r:x.r, pos:x.pos, seed:x.seed, ce:x.ce, ci:x.ci, cb:x.cb, pop:x.pop}; };
  return {f:sq.f, st:sq.slots.slice(0, sq.size).map((_, i) => p(i)), bn:sq.ord.slice(sq.size).map((_, k) => p(sq.size + k)), subs:0};
}
function cleanLineup(l, size){
  if (!l || typeof l !== 'object' || !FORMATIONS[size][l.f] || !Array.isArray(l.st) || l.st.length !== size) return null;
  const c = x => x && typeof x.n === 'string' && Number.isFinite(x.r) && PCODE[x.pos] ? {n:x.n.slice(0, 24), r:clamp(Math.round(x.r), 40, 99), pos:x.pos, seed:Number.isFinite(x.seed) ? x.seed|0 : 0, ce:Number.isInteger(x.ce) && x.ce >= 0 && x.ce < 6 ? x.ce : undefined} : null;
  const st = l.st.map(c), bn = (Array.isArray(l.bn) ? l.bn.slice(0, 7) : []).map(c);
  return st.includes(null) || bn.includes(null) ? null : {f:l.f, st, bn, subs:0};
}
/* موقع الخانة للفريق داخل المباراة */
const lineupSlots = (l, size) => formSlots(size, l.f);

/* ================= واجهة التشكيلة (تشكيلة وبدلاء) ================= */
const Squad = {
  /* opts: {lg, idx, size, live:{lineup, apply(role, benchIdx)}, onClose} */
  open(host, opts){
    const sq = opts.live ? null : squadFor(opts.lg, opts.idx, opts.size);
    const st = {sel:null};   // {zone:'st'|'bn', i}
    const root = el('div', {className:'squad'});
    host.replaceChildren(root);
    const view = () => {
      /* مصدر موحد: قائمة أساسيين وبدلاء */
      const L = opts.live ? opts.live.lineup() : null, size = opts.size;
      const slots = opts.live ? formSlots(size, L.f) : sq.slots;
      const startersArr = opts.live ? L.st.map((x, i) => ({...x, eff:effRating(x, slots[i].pos), slot:slots[i].pos})) : slots.map((s, i) => { const x = sq.pool[sq.ord[i]]; return {...x, eff:effRating(x, s.pos), slot:s.pos}; });
      const benchArr = opts.live ? L.bn.map(x => ({...x, eff:x.r, slot:x.pos})) : sq.ord.slice(size).map(i => ({...sq.pool[i], eff:sq.pool[i].r, slot:sq.pool[i].pos}));
      const team = opts.live ? opts.live.team : sq.team;
      const total = Math.round(startersArr.reduce((s, p) => s + p.eff, 0) / size);
      const tone = r => r >= 85 ? 'gold' : r >= 75 ? 'green' : r >= 65 ? 'blue' : 'grey';
      const pc = (p, zone, i) => {
        const on = st.sel && st.sel.zone === zone && st.sel.i === i, off = p.eff < p.r, pw = powerBadge(p);
        return el('button', {type:'button', className:`pcard ${tone(p.eff)}${on ? ' on' : ''}${zone === 'st' ? ' pitchc' : ''}`, ariaLabel:`${p.n} ${PCODE[p.pos]} قوة ${p.eff}`, onclick:() => pick(zone, i)},
          pw ? el('em', {className:'pwr', title:pw.t}, pw.e + ' ' + pw.k) : null,
          el('b', {className:'pr'}, String(p.eff)), el('i', {className:'pp'}, PCODE[p.pos]),
          el('span', {className:'pport'}, portrait(p)),
          el('span', {className:'pn'}, p.n.split(' ')[1] || p.n), off ? el('em', {className:'pw'}, '⚠') : null);
      };
      const pitch = el('div', {className:'sq-pitch'});
      const maxD = Math.max(...slots.map(s => s.d)) || 1;
      /* التناغم: خط بين كل لاعبين متجاورين. أخضر = تناغم قوي، أصفر = شوي، أحمر = ما فيه تناغم */
      const coords = slots.map((sl, i) => ({x:sl.w*84 + 8, y:92 - (sl.d/maxD)*78, p:startersArr[i]}));
      const svgNS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'sq-links'); svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:20;overflow:visible'; svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
      const links = [];
      for (let x1 = 0; x1 < coords.length; x1++) for (let x2 = x1 + 1; x2 < coords.length; x2++) {
        const A = coords[x1], B = coords[x2];
        if (Math.hypot(A.x - B.x, (A.y - B.y) * 4/3) > 36) continue;
        const sc = chemistry(A.p, B.p), lvl = sc >= 3 ? 2 : sc >= 1 ? 1 : 0, ln = document.createElementNS(svgNS, 'line');
        ln.setAttribute('x1', A.x); ln.setAttribute('y1', A.y); ln.setAttribute('x2', B.x); ln.setAttribute('y2', B.y);
        ln.setAttribute('class', ['r', 'y', 'g'][lvl]); svg.append(ln); links.push(lvl);
      }
      const chemPct = links.length ? Math.round(links.reduce((t, l) => t + (l === 2 ? 1 : l === 1 ? .5 : 0), 0) / links.length * 100) : 0;
      pitch.append(svg);
      slots.forEach((s, i) => {
        const c = pc(startersArr[i], 'st', i);
        c.style.left = (s.w*84 + 8) + '%'; c.style.top = (92 - (s.d/maxD)*78 - (s.d ? 0 : 0)) + '%';
        pitch.append(c);
      });
      const info = (() => {
        const s = st.sel; if (!s) return el('div', {className:'mute'}, 'اضغط لاعباً لتشوف مهاراته، ثم اضغط لاعباً ثانياً لتبدلهما.');
        const p = (s.zone === 'st' ? startersArr : benchArr)[s.i];
        return el('div', {className:'sq-info'}, el('b', {}, `${p.n} · ${PCODE[p.pos]} · ${p.r}`), (p.pop !== undefined ? el('span', {className:p.pop <= 30 ? 'bad' : 'mute'}, `${Fans.face(p.pop)} الشعبية ${p.pop}% · 💰 ${Fans.price(p)} · ⚡ طاقة ${p.en === undefined ? 100 : p.en}%${p.pop <= 30 ? ' — تحذير: الجمهور غاضب، لا تلعبه!' : ''}`) : null), el('span', {className:'mute'}, '🎉 احتفاليته: ' + CELE_LIST[p.ce === undefined ? (p.seed || 0) % 6 : p.ce]),
          p.eff < p.r ? el('span', {className:'bad'}, `يلعب خارج مركزه (${PCODE[p.slot]}): القوة ${p.eff}`) : null,
          el('div', {className:'bars'}, ...playerStats(p).map(([k, v]) => el('div', {}, el('span', {}, k), el('i', {style:`width:${v}%`}), el('u', {}, String(v))))),
          !opts.live && sq.lg === 'club' && sq.pool[s.zone === 'st' ? sq.ord[s.i] : sq.ord[opts.size + s.i]].ci !== undefined ? btn('تدريب +1 · 100 🪙', () => {
            const o = sq.pool[s.zone === 'st' ? sq.ord[s.i] : sq.ord[opts.size + s.i]], cp = SAVE.club.players[o.ci];
            if (cp.r >= 95) return toast('وصل للحد'); if (spend(100)) { cp.r++; SFX.play('power'); syncClub(); persist(); Squad.open(host, opts); }
          }, 'small') : null);
      })();
      const formSel = opts.live ? null : el('select', {ariaLabel:'التشكيلة', onchange:e => { squadSetForm(sq, e.target.value); st.sel = null; view(); }},
        ...Object.keys(FORMATIONS[size]).map(f => el('option', {value:f, selected:f === sq.f}, f)));
      const left = opts.live ? SQ_MAX_SUBS - L.subs : 0;
      root.replaceChildren(
        el('h2', {}, opts.live ? `التبديلات · متبقي ${left}` : `التشكيلة · ${team.n}`),
        el('div', {className:'row'}, el('b', {}, `قوة الفريق ${total} · التناغم ${chemPct}%`), formSel ? field('الخطة', formSel) : el('b', {}, `الخطة ${L.f}`),
          opts.live ? null : btn('توزيع تلقائي', () => { sq.ord = autoFill(sq.pool, sq.slots); squadSave(sq); st.sel = null; view(); }, 'small')),
        el('div', {className:'sq-wrap'}, pitch, el('div', {className:'sq-side'}, el('h3', {}, 'الاحتياط'), el('div', {className:'bench'}, ...benchArr.map((p, i) => pc(p, 'bn', i))), info)),
        el('div', {className:'row'}, btn(opts.live ? 'رجوع للمباراة' : 'تم ✔', () => opts.onClose(), 'primary')));
    };
    const pick = (zone, i) => {
      const s = st.sel;
      if (!s || (s.zone === zone && s.i === i)) { st.sel = s && s.zone === zone && s.i === i ? null : {zone, i}; return view(); }
      if (opts.live) {
        if (s.zone === zone) { st.sel = {zone, i}; return view(); }
        const role = s.zone === 'st' ? s.i : i, bi = s.zone === 'bn' ? s.i : i;
        if (!role) { toast('الحارس يتبدل بحارس احتياطي فقط'); }
        const ok = opts.live.apply(role, bi);
        st.sel = null; if (!ok) toast('ما تقدر تبدل الحين'); else SFX.play('power');
        return view();
      }
      /* تبديل بين أي موضعين (أساسي/احتياط) */
      const a = s.zone === 'st' ? s.i : opts.size + s.i, b = zone === 'st' ? i : opts.size + i;
      [sq.ord[a], sq.ord[b]] = [sq.ord[b], sq.ord[a]];
      squadSave(sq); st.sel = null; SFX.play('power'); view();
    };
    view();
  }
};
