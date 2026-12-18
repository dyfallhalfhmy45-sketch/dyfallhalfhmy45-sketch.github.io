'use strict';
/* وضع الحكم والجهاز الفني: تحكّم المباراة بنفسك (مع الفار) أو درّب فريقك أو الاثنين معاً */
const PROTEST = ['فااااول!','ما لمسته يا حكم!','عيب عليك!','وش هالقرار؟!','راجع الفار!','هذا ما هو فاول','أعطه كرت!','يا حكم انتبه!'];
const REF_REPLY = ['الحكم: ركّز في فريقك يا مدرب','الحكم: القرار نهائي','الحكم: كرت أصفر لك! 🟨','الحكم: خلّنا نكمل المباراة','الحكم: ارجع لمنطقتك الفنية','الحكم: ما عندي وقت للنقاش'];
const ROLE_NAMES = {player:'لاعب', ref:'حكم', coach:'جهاز فني', both:'حكم + جهاز فني'};
const Officials = {
  clear(){ for (const id of ['offpanel', 'rolebar', 'roomlay', 'coachpanel']) { const e = document.getElementById(id); if (e) e.remove(); } },
  tName(m, t){ return m.looks[t].name || (t ? 'الأحمر' : 'الأصفر'); },
  /* لقطة تحتاج قرارك */
  say(txt){ return el('p', {className:'oc-line'}, txt); }
};
Object.assign(G, {
  snapFrame(){ const m = this.m; return {t:m.t, goalT:m.goalT, net:[...m.net], ball:{...m.ball}, p:m.p.map(p => ({...p}))}; },
  /* يفتح الفار على آخر لقطات: slider يقدّم ويرجّع */
  openClip(opts={}){
    const m = this.m; let frames = this.rec.slice(-opts.len || -170); if (frames.length < 6) frames = [...frames, this.snapFrame(), this.snapFrame(), this.snapFrame(), this.snapFrame(), this.snapFrame(), this.snapFrame()];
    this.replay = {frames, i:Math.max(0, frames.length - (opts.from || 120)), var:true, playing:true, speed:opts.speed || .5, skipHeld:true};
    FX.parts = [];
  },
  /* تحكم لوحة الفار */
  varControls(){
    const r = () => this.replay, mk = (t, f, cls='small') => btn(t, f, cls);
    const slider = el('input', {type:'range', min:0, max:Math.max(1, r().frames.length - 1), value:Math.floor(r().i), ariaLabel:'شريط الفيديو', oninput:e => { const x = r(); if (x) { x.i = +e.target.value; x.playing = false; } }});
    const tick = setInterval(() => { const x = r(); if (!x || !x.var) { clearInterval(tick); return; } if (document.activeElement !== slider) slider.value = Math.floor(x.i); }, 100);
    return el('div', {className:'varbar'}, el('b', {}, '📺 الفار'),
      mk('⏪', () => { const x = r(); if (x) { x.i = Math.max(0, x.i - 30); x.playing = false; } }), mk('⏯', () => { const x = r(); if (x) x.playing = !x.playing; }),
      mk('⏩', () => { const x = r(); if (x) { x.i = Math.min(x.frames.length - 1, x.i + 30); x.playing = false; } }), slider,
      ...[[.15, '×0.25'], [.5, '×0.5'], [1, '×1']].map(([s, l]) => mk(l, () => { const x = r(); if (x) { x.speed = s; x.playing = true; } })));
  },
  /* احتكاك: اللعب يكمل، وأنت تقرر: صفّر قبل ما تنتهي المهلة */
  incident(victim, vi, offTeam, oi, o){
    const m = this.m, off = m.p[oi]; if (m.pend || m.hold) return;
    const L = m.F.r - m.F.x, box = this.inBox(victim.x, victim.y, offTeam), near = Math.abs(victim.x - this.oppX(victim.team)) < L*.22;
    const real = Math.random() < .68; let kind = 0;
    if (real && off) {
      const sp = o.speed || 0, risk = (o.behind ? .28 : .06) + (sp > 2.6 ? .12 : 0) + (box || near ? .06 : 0);
      if (o.behind && sp > 3.2 && (near || box) && off.role && Math.random() < .18) kind = 3; else if (Math.random() < risk) kind = 1;
    }
    m.pend = {vi, oi, offTeam, o, box, until:m.t + 420, truth:{foul:real, kind, pen:real && box}};
    FX.say('⚠ احتكاك! صفّر أو كمّل', 70); Chat.coaches(this, victim, off);
  },
  coachSay(t, truth, box, vteam){
    /* الجهاز الفني: أحياناً صادق وأحياناً يميل لفريقه */
    const name = Officials.tName(this.m, t), honest = Math.random() < .5, victimSide = t === vteam;
    const truthTxt = truth.foul ? `فاول${truth.pen ? ' وجزاء' : ''}${truth.kind === 3 ? ' وتستحق أحمر' : truth.kind === 1 ? ' وتستحق أصفر' : ''}` : 'ما فيه شي، كمّل';
    if (honest) return `مدرب ${name}: ${truthTxt}`;
    return victimSide ? `مدرب ${name}: فاول واضح! ${box ? 'وجزاء!' : 'وكرت!'}` : `مدرب ${name}: ما لمسه! كمّل يا حكم`;
  },
  /* مفاتيح الحكم: تسديد=صفارة · تمرير=أصفر · مهارة=أحمر · انزلاق=فار */
  refKeys(inp){
    const prev = this.rkPrev || {}; this.rkPrev = inp;
    if (inp.shoot && !prev.shoot) this.blow();
    if (inp.pass && !prev.pass) this.showCard(1);
    if (inp.skill && !prev.skill) this.showCard(3);
    if (inp.slide && !prev.slide) this.openVarNow();
  },
  blow(){
    const m = this.m, pd = m.pend; if (m.hold) return;
    if (m.ref) m.ref.whistle = 24; emit('whistle', 0, 0, '');
    if (!pd) { FX.say('📣 صفارة بدون سبب', 50); m.freeze = Math.max(m.freeze, 20); m.rv.bad++; return; }
    m.pend = null; const victim = m.p[pd.vi], off = m.p[pd.oi];
    if (pd.truth.foul) {
      m.rv.ok++; this.foul(victim, pd.vi, pd.offTeam, pd.oi, {...pd.o, resolved:true, force:{kind:0, pen:pd.truth.pen}});
      m.last = {oi:pd.oi, until:m.t + 700, truthKind:pd.truth.kind, done:false};
      FX.say(`✅ صافرة صحيحة${pd.truth.pen ? ' · جزاء' : ''}${pd.truth.kind ? ' · الكرت مطلوب!' : ''}`, 110);
    } else {
      m.rv.bad++; FX.say('❌ ما كان فاول!', 110); m.freeze = Math.max(m.freeze, 30); this.protest(pd.offTeam);
    }
  },
  showCard(kind){
    const m = this.m, l = m.last; if (m.hold) return;
    if (!l || l.done) return toast('صفّر على فاول أولاً ثم أعطِ الكرت');
    const off = m.p[l.oi]; if (!off) return;
    l.done = true; const txt = this.giveCard(off, l.oi, kind);
    FX.say(txt || 'لا يمكن إعطاء كرت للحارس الأخير', 120);
    if (l.truthKind === kind) { m.rv.ok++; FX.say(`✅ ${kind === 3 ? 'أحمر' : 'أصفر'} صحيح`, 90); } else { m.rv.half++; this.protest(l.truthKind < kind ? off.team : 1 - off.team, 2); }
  },
  /* يتفقد انتهاء المهلة */
  stepPend(){
    const m = this.m, pd = m.pend;
    if (pd && m.t > pd.until) {
      m.pend = null;
      if (pd.truth.foul) { m.rv.bad++; FX.say('❌ فاتك الفاول!', 100); this.protest(1 - pd.offTeam); } else { m.rv.ok++; FX.say('✅ لعب مستمر وقرار صحيح', 70); }
    }
    const l = m.last; if (l && m.t > l.until) { m.last = null; if (!l.done && l.truthKind) { m.rv.half++; FX.say('⚠ نسيت الكرت!', 80); } }
  },
  openVarNow(){
    const m = this.m; if (m.hold) return;
    m.hold = true; this.openClip({from:170, speed:.5}); this.varOnly();
  },
  /* اعتراض اللاعبين: كلام فوق رؤوسهم ويتجمعون عند الحكم */
  protest(team, n){
    const m = this.m, r = m.ref; if (!r) return;
    const ids = m.p.map((p, i) => i).filter(i => m.p[i].team === team && m.p[i].role && !m.p[i].off).sort((a, b) => Math.hypot(m.p[a].x - r.x, m.p[a].y - r.y) - Math.hypot(m.p[b].x - r.x, m.p[b].y - r.y)).slice(0, n || 3);
    m.prot = {ids, t:110};
    ids.forEach((i, k) => m.bub.push({i, t:110 + k*8, txt:PROTEST[Math.floor(Math.random()*PROTEST.length)]}));
    FX.shake = Math.max(FX.shake, 2);
  },
  stepProtest(){
    const m = this.m;
    if (m.prot) { if (--m.prot.t <= 0) m.prot = null; else for (const i of m.prot.ids) { const p = m.p[i]; if (p.off || m.ball.owner === i) continue; p.vx += (m.ref.x - p.x)*.0035; p.vy += (m.ref.y - p.y)*.0035; } }
    for (const b of m.bub) b.t--; m.bub = m.bub.filter(b => b.t > 0);
  },
  drawBubbles(m){
    for (const b of m.bub) {
      const p = m.p[b.i]; if (!p || b.t > 110) continue;
      ctx.save(); ctx.font = '700 7px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'center';
      const w = ctx.measureText(b.txt).width + 8, x = p.x, y = p.y - 40 - (110 - b.t)*.05;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(x - w/2, y - 8, w, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 2, y + 4); ctx.lineTo(x + 2, y + 4); ctx.lineTo(x, y + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d3122e'; ctx.fillText(b.txt, x, y + 1); ctx.restore();
    }
  },
  /* أزرار الأدوار */
  roleBar(){
    const m = this.m, role = m.rv.role; Officials.clear();
    const bar = el('div', {id:'rolebar', className:'rolebar'}, el('b', {}, ROLE_NAMES[role]));
    if (role !== 'coach') bar.append(btn('📣 صفارة', () => this.blow(), 'primary'), btn('🟨', () => this.showCard(1), 'small'), btn('🟥', () => this.showCard(3), 'small'), btn('📺 الفار', () => this.openVarNow(), 'small'));
    if (role !== 'ref') bar.append(btn('🎽 المدرب', () => this.coachPanel(), 'small'));
    bar.append(btn('🏠 الغرفة', () => this.room(), 'small'));
    document.body.append(bar);
  },
  varOnly(){
    const old = document.getElementById('offpanel'); if (old) old.remove();
    const p = el('div', {id:'offpanel', className:'offpanel'}, el('h3', {}, '📺 مراجعة الفيديو'), this.varControls(),
      el('div', {className:'row'}, btn('إغلاق الفار', () => { p.remove(); this.replay = null; this.m.hold = false; }, 'primary')));
    document.body.append(p);
  },
  coachPanel(){
    const m = this.m, old = document.getElementById('coachpanel'); if (old) { old.remove(); return; }
    if (m.rv.coachOut) return toast('انطردت من المدرجات! ما تقدر تدرب');
    const lu = m.looks[0].lu, close = () => { const e = document.getElementById('coachpanel'); if (e) e.remove(); };
    const tacs = [['⚔️ هجوم شامل', 1], ['⚖️ متوازن', 0], ['🛡️ دفاع', -1]];
    const p = el('div', {id:'coachpanel', className:'offpanel coach'}, el('h3', {}, '🎽 غرفة التكتيك'),
      el('div', {className:'row'}, el('label', {}, 'الخطة'), el('select', {ariaLabel:'الخطة', onchange:e => { lu.f = e.target.value; m.slots[0] = formSlots(m.size, lu.f); m.p.filter(q => q.team === 0).forEach(q => this.setPlayerFrom(q)); FX.say(`تغيير الخطة إلى ${lu.f}`, 90); }},
        ...Object.keys(FORMATIONS[m.size]).map(f => el('option', {value:f, selected:f === lu.f}, f)))),
      el('div', {className:'row'}, ...tacs.map(([l, v]) => btn(l, () => { m.tac[0] = v; FX.say(`تعليمات: ${l}`, 80); }, m.tac[0] === v ? 'sel small' : 'small'))),
      el('div', {className:'row'},
        btn('🔁 تبديلات', () => { close(); this.pause(true); this.subMenu(0); }, 'small'),
        btn('📣 حمّسهم', () => { if (m.t - (m.rv.cheerT || -9999) < 1800) return toast('انتظر شوي قبل التحميس'); m.rv.cheerT = m.t; for (const q of m.p) if (q.team === 0 && !q.off) { q.stam = 1; q.speed = 240; } FX.say('📣 حماس! طاقة كاملة لفريقك', 100); }, 'small'),
        btn('🗣 كلّم الحكم', () => this.talkRef(), 'small'), btn('إغلاق', close, 'primary')));
    document.body.append(p);
  },
  talkRef(){
    const m = this.m, r = Math.random(), line = REF_REPLY[Math.floor(Math.random()*REF_REPLY.length)];
    FX.say(line, 120); if (m.ref) m.ref.whistle = 20;
    if (line.includes('أصفر') || (r < .12)) {
      m.rv.coachCards++; if (m.rv.coachCards >= 2) { m.rv.coachOut = true; FX.say('🟥 انطرد المدرب إلى المدرجات!', 150); const e = document.getElementById('coachpanel'); if (e) e.remove(); } else FX.say('🟨 كرت أصفر للمدرب', 120);
    }
  },
  /* الغرفة: شاشة وضيافة */
  room(){
    const m = this.m, old = document.getElementById('roomlay'); if (old) { old.remove(); if (!m.inc) m.hold = false; return; }
    const had = m.hold; m.hold = true;
    const tv = el('div', {className:'tv'}), upd = () => { tv.replaceChildren(el('b', {}, `${Officials.tName(m, 0)} ${m.score[0]} - ${m.score[1]} ${Officials.tName(m, 1)}`), el('span', {}, `الدقيقة ${Math.floor(m.clock)}' · ${m.half === 1 ? 'الشوط الأول' : 'الشوط الثاني'}`),
      el('span', {}, `قراراتك: ✅ ${m.rv.ok} · ⚠ ${m.rv.half} · ❌ ${m.rv.bad}`), el('span', {}, `🟨 ${m.stats.cards[0][0]}-${m.stats.cards[1][0]} · 🟥 ${m.stats.cards[0][1]}-${m.stats.cards[1][1]}`)); };
    upd(); const cups = el('div', {className:'cups'});
    const drink = (ico, name) => btn(`${ico} ${name}`, () => {
      const s = el('span', {className:'steam'}, ico); s.style.left = (20 + Math.random()*60) + '%'; cups.append(s); setTimeout(() => s.remove(), 2400);
      m.rv.drinks = (m.rv.drinks || 0) + 1; toast(['وصلتك الضيافة ✨', 'صحة وعافية!', 'قهوتك على السفرة', 'تفضل يا شيخ'][m.rv.drinks % 4]); SFX.play('power');
    });
    const lay = el('div', {id:'roomlay', className:'roomlay'}, el('div', {className:'room'}, el('h2', {}, role_title(m.rv.role)), tv, cups,
      el('div', {className:'row'}, drink('☕', 'قهوة عربية'), drink('🍵', 'شاي'), drink('🥤', 'عصير'), drink('🌴', 'تمر')),
      el('div', {className:'row'}, btn('رجوع للملعب', () => { lay.remove(); m.hold = had; }, 'primary'))));
    document.body.append(lay);
  },
  /* ملخص المباراة للحكم أو المدرب */
  refReport(){
    const m = this.m, rv = m.rv, tot = rv.ok + rv.bad + rv.half;
    const score = tot ? Math.round((rv.ok + rv.half*.5)/tot*10) : 10, grade = score >= 9 ? 'حكم دولي 🏅' : score >= 7 ? 'حكم ممتاز' : score >= 5 ? 'مقبول' : 'يحتاج تدريب';
    const info = rv.role === 'coach' ? `النتيجة ${m.score[0]} - ${m.score[1]}` : `النتيجة ${m.score[0]} - ${m.score[1]}\nقراراتك: ✅ ${rv.ok} صحيحة · ⚠ ${rv.half} ناقصة · ❌ ${rv.bad} خاطئة\nتقييمك ${score}/10 · ${grade}\nالكروت 🟨 ${m.stats.cards[0][0] + m.stats.cards[1][0]} · 🟥 ${m.stats.cards[0][1] + m.stats.cards[1][1]}`;
    UI.overlay(rv.role === 'coach' ? (m.score[0] > m.score[1] ? 'فاز فريقك! 🏆' : m.score[0] < m.score[1] ? 'خسر فريقك' : 'تعادل') : 'نهاية المباراة', info,
      [['القائمة', () => this.quit(), 'primary']]);
  }
});
const role_title = r => r === 'ref' ? '🏠 غرفة الحكام' : r === 'coach' ? '🏠 غرفة الجهاز الفني' : '🏠 غرفة الحكام والجهاز الفني';
const _stop = G.stop;  G.stop = function(){ Officials.clear(); Chat.box && Chat.box.remove(); Chat.box = null; Chat.log = []; return _stop.apply(this, arguments); };

/* الشات: رسائل نصية بين اللاعبين أونلاين، ومع الجهاز الفني في وضع الحكم */
const Chat = {
  log:[], box:null,
  ensure(){
    if (this.box && document.body.contains(this.box)) return;
    const list = el('div', {className:'chat-list', id:'chatlist'}), inp = el('input', {type:'text', maxLength:120, placeholder:'اكتب رسالة…', ariaLabel:'رسالة', onkeydown:e => { if (e.key === 'Enter') { this.send(inp.value); inp.value = ''; } }});
    this.box = el('div', {id:'chatbox', className:'chatbox'}, el('button', {type:'button', className:'chat-tg', ariaLabel:'الشات', onclick:() => this.box.classList.toggle('open')}, '💬'),
      el('div', {className:'chat-body'}, list, el('div', {className:'row'}, inp, btn('إرسال', () => { this.send(inp.value); inp.value = ''; }, 'small'))));
    document.body.append(this.box); this.redraw();
  },
  redraw(){ const l = document.getElementById('chatlist'); if (!l) return; l.replaceChildren(...this.log.slice(-30).map(([w, t]) => el('p', {}, el('b', {}, w + ': '), t))); l.scrollTop = 9e9; },
  add(who, txt){ this.log.push([who, String(txt).slice(0, 120)]); this.ensure(); this.redraw(); },
  recv(txt, who){ this.add(who, txt); if (this.box && !this.box.classList.contains('open')) { this.box.classList.add('ping'); setTimeout(() => this.box && this.box.classList.remove('ping'), 1600); } },
  send(txt){
    txt = String(txt || '').trim(); if (!txt) return;
    this.add('أنت', txt);
    if (G.net) Net.sendChat(txt);
    else if (G.m && G.m.rv && G.m.rv.role !== 'player') setTimeout(() => this.coachReply(txt), 700);
  },
  /* المدربون (كمبيوتر) يردون على سؤالك عن آخر لقطة */
  coachReply(txt){
    const m = G.m; if (!m) return;
    const inc = m.pend || (m.last && { truth:{foul:true, kind:m.last.truthKind, pen:false}, vteam:0, box:false });
    if (!inc) return this.add('المدرب', 'ما صار شي يستاهل يا حكم، كمّل');
    const pd = m.pend; if (pd) { const v = m.p[pd.vi]; this.add(...G.coachSay(v.team, pd.truth, pd.box, v.team).split(': ').map((x, i) => i ? x : x)); }
    else this.add('المدرب', 'كانت خطأ، راجع الكرت يا حكم');
  },
  coaches(g, victim, off){
    const m = g.m, pd = m.pend; if (!pd) return;
    [victim.team, off ? off.team : 1 - victim.team].forEach((t, k) => { const line = g.coachSay(t, pd.truth, pd.box, victim.team), [who, ...rest] = line.split(': '); setTimeout(() => this.add(who, rest.join(': ')), 500 + k*700); });
  }
};
