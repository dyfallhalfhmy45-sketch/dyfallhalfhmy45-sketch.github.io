'use strict';
/* الجمهور والشعبية + المهام + الشرح وتخصيص التحكم + طور القصة */
const Fans = {
  face: p => p >= 80 ? '🤩' : p >= 60 ? '😀' : p >= 40 ? '😐' : p > 30 ? '😕' : '😡',
  price(p){ const pop = p.pop === undefined ? 50 : p.pop; return Math.round(Math.pow(Math.max(0, p.r - 40), 2) / 3 * (.6 + pop/125) / 10) * 10 + (p.kd ? 300 : 0); },
  booed: x => !!x && x.pop !== undefined && x.pop <= 30,
  /* بعد المباراة: يقيّم لاعبي ناديك، يغيّر الشعبية والطاقة */
  report(m, side, score){
    const lu = m.looks[side].lu; if (!lu) return '';
    const win = score[side] > score[1-side], lose = score[side] < score[1-side], cs = score[1-side] === 0, lines = [];
    const list = lu.st.map((x, i) => ({x, i, g:x.g || 0})).filter(o => o.x.ci !== undefined || o.x.cb !== undefined);
    if (!list.length) return '';
    const ref = o => o.x.ci !== undefined ? SAVE.club.players[o.x.ci] : SAVE.club.bench[o.x.cb];
    const sc = list.map(o => 6 + o.g*1.2 + (win ? .6 : lose ? -.6 : 0) + (cs && o.i <= 4 ? .6 : 0) + (Math.random() - .5)*1.8);
    const avg = sc.reduce((a, b) => a + b, 0) / sc.length;
    list.forEach((o, k) => {
      const p = ref(o); if (!p) return;
      p.rt = [...(p.rt || []), Math.round(sc[k]*10)/10].slice(-5);
      const before = p.pop === undefined ? 50 : p.pop;
      p.pop = clamp(Math.round(before + (sc[k] - avg)*7 + (sc[k] - 6)*3), 0, 100);
      p.en = clamp((p.en === undefined ? 100 : p.en) - 18, 0, 100);
      if (sc[k] >= 7.6) p.r = Math.min(95, (p.r || 60) + 1); else if (sc[k] <= 4.4) p.r = Math.max(50, (p.r || 60) - 1);
      if (p.pop >= before + 6) lines.push(`📈 ${p.n}: شعبيتك ارتفعت (${p.pop}%) والسعر صار ${Fans.price(p)}`);
      else if (p.pop <= before - 6) lines.push(`📉 ${p.n}: هبطت الشعبية (${p.pop}%) والسعر ${Fans.price(p)}${p.pop <= 30 ? ' — ⚠️ لا تلعبه!' : ''}`);
    });
    for (const p of [...SAVE.club.players, ...SAVE.club.bench]) if (!list.some(o => ref(o) === p)) p.en = clamp((p.en === undefined ? 100 : p.en) + 25, 0, 100);
    syncClub(); return lines.slice(0, 4).join('\n');
  },
  warn(m){
    for (const t of [0, 1]) { const lu = m.looks[t].lu; if (!lu || !this.human(m, t)) continue;
      const b = lu.st.filter(x => this.booed(x)); if (b.length) toast(`⚠️ الجمهور غاضب من ${b.map(x => x.n).join(' و ')} — بيرمون عليه موز وموية!`); }
  },
  human: (m, t) => G.humanInput && !!G.humanInput(t),
  step(m){
    if (!m.cr) m.cr = [];
    for (const t of [0, 1]) {
      const lu = m.looks[t].lu; if (!lu || !this.human(m, t)) continue;
      for (let i = t*m.size; i < (t + 1)*m.size; i++) {
        const p = m.p[i], x = lu.st[p.role];
        if (!p.off && this.booed(x) && m.t % 70 === 0 && !p.stun && (p.y < m.F.y + 18 || p.y > m.F.b - 18) && Math.random() < .85)
          m.cr.push({x:p.x + rand(-40, 40), y:p.y < m.cy ? m.F.y - 40 : m.F.b + 40, i, t:0, k:Math.random() < .5 ? '🍌' : '💧'});
      }
    }
    for (let k = m.cr.length - 1; k >= 0; k--) {
      const c = m.cr[k], p = m.p[c.i]; c.t++;
      c.x += (p.x - c.x)*.09; c.y += (p.y - c.y)*.09;
      if (c.t > 34 || Math.hypot(p.x - c.x, p.y - c.y) < 5) {
        if (!p.off) { p.stun = Math.max(p.stun, c.k === '🍌' ? 60 : 38); p.vx = p.vy = 0; if (m.ball.owner === c.i) { m.ball.owner = -1; m.ball.lock = 15; } FX.say(c.k === '🍌' ? '🍌 الجمهور رماه بموزة!' : '💧 الجمهور رش عليه موية!', 70); }
        m.cr.splice(k, 1);
      }
    }
  },
  draw(m){ if (!m.cr) return; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; for (const c of m.cr) ctx.fillText(c.k, c.x, c.y - Math.sin(Math.min(1, c.t/34)*Math.PI)*22); }
};

/* ---------- المهام ---------- */
const MISSIONS = [
  ['m1','افتح 3 بكجات','packs',3,200],['m2','افتح 10 بكجات','packs',10,600],['m3','فز بـ 3 مباريات','wins',3,250],['m4','فز بـ 15 مباراة','wins',15,900],
  ['m5','العب 10 مباريات','matches',10,300],['m6','سجّل 25 هدف','goals',25,500],['m7','ارفع قوة ناديك إلى 75','club',75,700],['m8','ارفع قوة ناديك إلى 85','club',85,2000],
  ['m9','انتصر في كأس كامل','cups',1,1500],['m10','أنجز 5 تحديات','done',5,600],['m11','أكمل طور القصة','story',3,1200]
];
const msProg = k => ({packs:SAVE.stats.packs, wins:SAVE.stats.wins, matches:SAVE.stats.matches, goals:SAVE.stats.goals, club:clubRating(), cups:SAVE.stats.cupsWon || 0, done:SAVE.done.length, story:SAVE.story})[k] || 0;

/* ---------- التحكم ---------- */
const ACT = [['up','فوق'],['down','تحت'],['left','يسار'],['right','يمين'],['shoot','تسديد'],['pass','تمرير'],['slide','انزلاق'],['sprint','ركض'],['skill','مهارة']];
const PACT = ACT.slice(4);
const KB_DEF = {up:'KeyW', down:'KeyS', left:'KeyA', right:'KeyD', shoot:'KeyJ', pass:'KeyK', slide:'KeyL', sprint:'ShiftLeft', skill:'KeyI'};
const KB_CONSOLE = {up:'ArrowUp', down:'ArrowDown', left:'ArrowLeft', right:'ArrowRight', shoot:'KeyD', pass:'KeyS', slide:'KeyA', sprint:'ShiftLeft', skill:'KeyW'};
const PB_DEF = {pass:0, shoot:1, slide:2, sprint:5, skill:4}, PB_CONSOLE = {pass:0, shoot:1, slide:2, sprint:7, skill:5};
const KB = () => ({...KB_DEF, ...(SAVE.kb || {})}), PB = () => ({...PB_DEF, ...(SAVE.pb || {})});
const keyName = c => c.replace('Key', '').replace('Arrow', '↔').replace('ShiftLeft', 'Shift').replace('Space', 'مسافة');
const PADN = {xbox:['A','B','X','Y','LB','RB','LT','RT'], ps:['✕','○','□','△','L1','R1','L2','R2']};
const Controls = {
  capture(kind, act, done){
    toast(kind === 'kb' ? 'اضغط الزر الجديد على الكيبورد...' : 'اضغط الزر الجديد على اليد...');
    if (kind === 'kb') { const f = e => { e.preventDefault(); e.stopPropagation(); removeEventListener('keydown', f, true); done(e.code); }; addEventListener('keydown', f, true); }
    else { let n = 0; const iv = setInterval(() => { const p = pads()[0]; if (p) for (let i = 0; i < 16; i++) if (p.buttons[i] && p.buttons[i].pressed) { clearInterval(iv); return done(i); } if (++n > 200) clearInterval(iv); }, 50); }
  },
  screen(s, back){
    const dev = SAVE.dev, pad = dev === 'xbox' || dev === 'ps', rows = [];
    const k = KB(), p = PB();
    const re = () => UI.go('controls', back);
    if (dev === 'pc') for (const [a, n] of ACT) rows.push(el('div', {className:'kbrow'}, el('span', {}, n), btn(keyName(k[a]) + '  ✎', () => this.capture('kb', a, c => { SAVE.kb = {...(SAVE.kb || {}), [a]:c}; persist(); re(); }), 'small')));
    else if (pad) for (const [a, n] of PACT) rows.push(el('div', {className:'kbrow'}, el('span', {}, n), btn((PADN[dev][p[a]] || ('زر ' + p[a])) + '  ✎', () => this.capture('pad', a, c => { SAVE.pb = {...(SAVE.pb || {}), [a]:c}; persist(); re(); }), 'small')));
    else rows.push(small('الجوال: أزرار اللمس على الشاشة (تسديد · تمرير · انزلاق · ركض · مهارة) والعصا الافتراضية للحركة. تغيّر موضعها تلقائياً مع اللعب.'));
    s.append(el('h2', {}, '🎮 تخصيص التحكم'),
      field('الجهاز', choices({pc:'💻 كمبيوتر', mobile:'📱 جوال', xbox:'🎮 Xbox', ps:'🕹️ PlayStation'}, dev, v => { SAVE.dev = v; persist(); re(); })),
      card(...rows),
      el('div', {className:'row tools'},
        btn('نمط كلاسيك', () => { SAVE.kb = null; SAVE.pb = null; persist(); re(); }),
        btn('نمط الكونسول', () => { SAVE.kb = {...KB_CONSOLE}; SAVE.pb = {...PB_CONSOLE}; persist(); re(); }),
        btn('رجوع', () => UI.go(back || 'home'), 'primary')));
  }
};
const Tutorial = {
  steps: {
    pc:['الحركة: WASD (أو حسب تخصيصك)','تسديد: J — اضغط مطولاً للقوة','تمرير: K · انزلاق: L · ركض: Shift · مهارة: I','C لتغيير الكاميرا · G لإرسال شبح في ملعب الأشباح · P إيقاف'],
    mobile:['العصا اليسرى للحركة','أزرار اليمين: تسديد (اضغط مطولاً) · تمرير · انزلاق','زر الركض يستنزف اللياقة','زر المهارة والكرة معك = دبل/مقص'],
    xbox:['العصا اليسرى: حركة · العصا اليمنى: مهارة','B تسديد (مطولاً للقوة) · A تمرير · X انزلاق','RB/RT ركض · LB مهارة','Menu إيقاف'],
    ps:['العصا اليسرى: حركة · العصا اليمنى: مهارة','○ تسديد (مطولاً للقوة) · ✕ تمرير · □ انزلاق','R1/R2 ركض · L1 مهارة','Options إيقاف']
  },
  screen(s){
    const k = KB(), dev = SAVE.dev, st = this.steps[dev].slice();
    if (dev === 'pc') st[0] = `الحركة: ${['up','left','down','right'].map(a => keyName(k[a])).join(' ')}`, st[1] = `تسديد: ${keyName(k.shoot)} — اضغط مطولاً للقوة`, st[2] = `تمرير: ${keyName(k.pass)} · انزلاق: ${keyName(k.slide)} · ركض: ${keyName(k.sprint)} · مهارة: ${keyName(k.skill)}`;
    s.append(el('h2', {}, '📘 شرح سريع'), field('جهازك', choices({pc:'💻 كمبيوتر', mobile:'📱 جوال', xbox:'🎮 Xbox', ps:'🕹️ PlayStation'}, dev, v => { SAVE.dev = v; persist(); UI.go('tutorial'); })),
      card(...st.map(t => el('p', {}, '• ' + t))),
      el('div', {className:'row tools'},
        btn('▶ جرّب فوراً (تدريب قصير)', () => G.start('classic', {opp:'bot', diff:1, size:5, len:1, role:'player', lg:SAVE.classic.lg, team:SAVE.classic.team, olg:'spl', oppTeam:1, stadium:'street', train:1}), 'primary'),
        btn('🎮 تخصيص التحكم', () => UI.go('controls', 'tutorial')), btn('تخطّي', () => UI.go('home'))));
  }
};

/* ---------- طور القصة ---------- */
const STORY = [
  ['البداية', 'الكل كان يقول إن الكورة لها أرض واحدة وقوانين ثابتة، وإن اللي يطلع من حارة الأسفلت عمره ما يواجه جنون الملاعب. كنت أتمرن في كل أرض لحالها... ألمس الكرة، أزلق على الجليد، أقاوم الرياح والعواصف، وأحس إن كل ملعب يختبر معدني من جديد.'],
  ['الثلاثين ملعب', 'جاني أول تحدٍ حقيقي... فرحة ما انوصفت، حسيت إن الثلاثين ملعب فتحت لي أبوابها مرة واحدة. بس الواقع كان أقسى! في صالة الجليد أزلق، وفي المستنقع أركض بثقل، وفي حلبة الحديد الكرة تطير كأنها رصاصة! أصعب شعور لما تحس إن الأرض كلها ضدك، والكل ينتظر زلتك في أول منعطف.'],
  ['ليلة الحسم', 'في ليلة الحسم، الأضواء تشتعل والضغط يخنق النفس؛ من قمة الثلج إلى العاصفة الرملية، كل خطوة محسوب حسابها! «انزل، واثبت إنك سيد الملاعب.»'],
  ['اللمسة', 'أول لمسة... توتر يرتجف في رجلي. ثاني لمسة... أستوعب إيقاع الأرض والهواء، أشم ريحة التحدي، وأنسى كل خوف. انطلاقة جنونية! مراوغة تفتح الطريق، مدافع يضيع، والوقت يمشي بسرعة البرق!'],
  ['اللحظة الأخيرة', 'اللحظة الأخيرة... الكرة على حدود المنطقة، الجمهور واقف على أعصابه، وصوت القلب أعلى من هدير الملعب. أرفع راسي... أشوف الزاوية البعيدة... وأشوت بكل ما فيني! الكرة تطير في الهواء... ترتطم بالعارضة... وتدخل الشباك!'],
  ['العرش', 'لحظة صمت لثانية واحدة، وبعدها انفجار جنوني في المدرجات! مو بس هدف... هذا إعلان اسم جديد على عرش ملاعب. والقصة... لسه ما خلصت!']
];
const STORY_MATCHES = [['ice','صالة الجليد',1,'الفصل الأول: اثبت على الجليد'], ['steel','حلبة الحديد',3,'الفصل الثاني: كرة الرصاص'], ['storm','العاصفة الرملية',5,'الفصل الأخير: ليلة الحسم']];
const Story = {
  audio:null,
  screen(s){
    const done = SAVE.story;
    s.append(el('h2', {}, '📖 أسطورة الملاعيب الثلاثين'), small('قصة بصوت الراوي، وبعدها ثلاث مباريات تمثّل فصولها. المباراة الأخيرة تنهي القصة.'),
      card(el('b', {}, 'الحكاية'), btn('🎧 استمع للقصة', () => this.play(0), 'primary'), small('تقدر تتخطاها في أي وقت')),
      ...STORY_MATCHES.map((m, i) => card(el('b', {}, `${done > i ? '✅ ' : ''}${m[3]}`), small(`${m[1]} · صعوبة ${m[2]}`), btn(done >= i ? 'العب الفصل' : '🔒 أنهِ الفصل السابق', () => done >= i ? this.match(i) : toast('أنهِ الفصل السابق أولاً')))),
      btn('رجوع', () => UI.go('home')));
  },
  play(from){
    const old = $('#storylay'); if (old) old.remove();
    const lay = el('div', {id:'storylay'}), h = el('h1', {}, 'أسطورة الملاعيب الثلاثين'), t = el('div', {className:'st-t'}), bar = el('div', {className:'bar'}, el('i')), a = new Audio('voice/story.mp3');
    const close = () => { clearInterval(iv); a.pause(); lay.remove(); this.audio = null; };
    lay.append(h, t, bar, btn('تخطّي ⏭', close, 'small')); document.body.append(lay); this.audio = a;
    const total = STORY.reduce((n, c) => n + c[1].length, 0); let ok = true;
    a.play().catch(() => { ok = false; });
    let fake = 0;
    const iv = setInterval(() => {
      const dur = a.duration && isFinite(a.duration) ? a.duration : 91, cur = ok && !a.paused ? a.currentTime : (fake += .2);
      const f = Math.min(1, cur / dur) * total; let acc = 0, ch = STORY.length - 1;
      for (let i = 0; i < STORY.length; i++) { if (f < acc + STORY[i][1].length) { ch = i; break; } acc += STORY[i][1].length; }
      const within = Math.min(STORY[ch][1].length, Math.floor(f - acc) + 20);
      t.textContent = '«' + STORY[ch][1].slice(0, within) + '»'; h.textContent = STORY[ch][0];
      bar.firstChild.style.width = (cur / dur * 100) + '%';
      if (cur >= dur || a.ended) { close(); toast('نهاية الحكاية... وبداية أسطورتك!'); }
    }, 200);
  },
  match(i){
    const m = STORY_MATCHES[i], ks = Object.keys(STADIUMS);
    G.start('classic', {opp:'bot', diff:m[2], role:'player', size:SAVE.classic.size, len:4, lg:SAVE.classic.lg, team:SAVE.classic.team, olg:'nat', oppTeam:10 + i, stadium:m[0], story:i + 1});
  },
  report(score, side){
    const o = G.opts, win = score[side] > score[1 - side], i = o.story - 1; let info = `${score[side]} - ${score[1 - side]}`, title = win ? '🔥 فصل منتصر!' : 'خسرت الفصل';
    if (win) { SAVE.story = Math.max(SAVE.story, i + 1); const g = 300 + i*300; SAVE.gold += g; info += `\n+${g} 🪙`; if (i === 2) { title = '👑 أسطورة الملاعيب!'; info += '\nأنهيت القصة. اسمك على العرش.'; } }
    persist(); UI.overlay(title, info, [['القصة', () => { G.quit(); UI.go('story'); }, 'primary'], ['إعادة', () => Story.match(i)]]);
  }
};
const MissionScreen = s => {
  s.append(el('h2', {}, '🎯 المهام'), el('div', {className:'grid'}, ...MISSIONS.map(([id, n, k, goal, gold]) => {
    const pr = msProg(k), ok = pr >= goal, got = SAVE.msDone.includes(id);
    return card(el('b', {}, `${got ? '✅ ' : ''}${n}`), small(`${Math.min(pr, goal)} / ${goal} · ${gold} 🪙`), el('div', {className:'bars'}, el('div', {}, el('i', {style:`width:${Math.min(100, pr / goal * 100)}%`}))),
      got ? small('تم الاستلام') : btn(ok ? 'استلم الجائزة' : 'غير مكتملة', () => { if (!ok) return toast('المهمة ما اكتملت بعد'); SAVE.msDone.push(id); SAVE.gold += gold; persist(); toast(`+${gold} 🪙`); UI.go('missions'); }, ok ? 'primary' : ''));
  })));
};

/* ---------- التصنيف العالمي (Firebase Realtime Database عبر REST، بدون مفاتيح) ---------- */
const LB = {
  clean: v => ({n:String(v.n || '').slice(0, 24), c:String(v.c || '').slice(0, 20), v:Math.max(0, Math.min(1e6, Math.floor(+v.v || 0))), w:Math.max(0, Math.min(1e6, Math.floor(+v.w || 0)))}),
  async push(){
    if (!LB_URL || !SAVE.lb) return;
    try { await fetch(`${LB_URL}/lb/${encodeURIComponent(SAVE.id)}.json`, {method:'PUT', body:JSON.stringify({n:SAVE.name.slice(0, 24), c:SAVE.country.slice(0, 20), v:SAVE.cups, w:SAVE.stats.wins, t:Date.now()})}); } catch (e) { /* بدون اتصال */ }
  },
  async top(){
    const r = await fetch(`${LB_URL}/lb.json?orderBy=%22v%22&limitToLast=50`); if (!r.ok) throw new Error(r.status);
    const d = await r.json() || {}; return Object.entries(d).map(([id, x]) => ({id, ...LB.clean(x)})).sort((a, b) => b.v - a.v || b.w - a.w);
  },
  screen(s){
    const body = el('div', {className:'mute'}, 'جاري التحميل...');
    s.append(el('h2', {}, '🌍 التصنيف العالمي'), small('اللاعبون الحقيقيون حسب عدد الكؤوس 🏆.'),
      SAVE.lb ? small('✅ اسمك ودولتك وكؤوسك تظهر للجميع في التصنيف.') : card(small('للمشاركة، اسمك ودولتك وعدد كؤوسك تُنشر علناً. اضغط للموافقة.'), btn('شارك في التصنيف', () => { SAVE.lb = true; persist(); LB.push().then(() => UI.go('board')); }, 'primary')),
      body, btn('تحديث', () => UI.go('board'), 'small'));
    (SAVE.lb ? this.push() : Promise.resolve()).then(() => this.top()).then(rows => {
      body.className = ''; body.replaceChildren(el('table', {}, el('tbody', {}, ...rows.map((r, i) => el('tr', {className:r.id === SAVE.id ? 'me' : ''}, el('td', {}, `#${i + 1}`), el('td', {}, r.n), el('td', {}, r.c), el('td', {}, `${r.v} 🏆`))))));
      if (!rows.length) body.textContent = 'ما أحد في التصنيف بعد — كن الأول!';
    }).catch(() => { body.textContent = 'تعذر تحميل التصنيف الآن. تأكد من الإنترنت.'; });
  }
};

/* ---------- اعتزال اللاعب: وداع، تخليد في قاعة الأساطير، وبداية مسيرة جديدة ---------- */
const Retire = {
  show(){
    const st = SAVE.stats, title = st.wins >= 100 ? 'أسطورة الملاعب' : st.wins >= 30 ? 'نجم كبير' : st.wins >= 5 ? 'لاعب واعد' : 'موهبة البدايات';
    const bonus = Math.min(2000, Math.floor(st.wins * 8 + st.goals * 2 + SAVE.cups * 15));
    const old = $('#retlay'); if (old) old.remove();
    const lay = el('div', {id:'storylay'}); lay.id = 'retlay'; lay.style.background = 'radial-gradient(circle at 50% 25%,#4a3510,#07060a 70%)';
    const stats = el('div', {style:'display:flex;gap:14px;flex-wrap:wrap;justify-content:center'}, ...[['مباراة', st.matches], ['فوز', st.wins], ['هدف', st.goals], ['🏆 كأس', SAVE.cups]].map(([k, v]) => el('div', {style:'background:#ffffff12;border:1px solid #ffd84a66;border-radius:16px;padding:12px 20px;min-width:90px'}, el('div', {style:'font:700 30px Lalezar,Cairo;color:#ffd84a'}, String(v)), el('div', {}, k))));
    lay.append(el('div', {style:'font-size:56px'}, '🏅'), el('h1', {}, 'اعتزال ' + SAVE.name), el('div', {className:'st-t', style:'min-height:0;font-size:clamp(16px,2.6vw,24px)'}, `«${title}» — ${SAVE.country}\nمسيرة حافلة تستحق التصفيق. الجمهور واقف لك.`), stats,
      el('div', {className:'mute'}, `يتخلّد اسمك في قاعة الأساطير، وتبدأ مسيرة جديدة بهوية جديدة ومعك مكافأة اعتزال ${bonus} 🪙. إعداداتك وأزرارك وقاعة الأساطير تبقى.`),
      el('div', {className:'row'}, btn('أعتزل وأبدأ مسيرة جديدة', () => this.confirm(bonus), 'primary'), btn('أكمل اللعب', () => lay.remove())));
    document.body.append(lay); SFX.unlock && SFX.unlock();
  },
  confirm(bonus){
    const st = SAVE.stats, legends = [...SAVE.legends, {n:SAVE.name, c:SAVE.country, m:st.matches, w:st.wins, g:st.goals, t:SAVE.cups, s:Math.min(99, Math.floor(st.wins/3))}].slice(-12);
    const keep = {legends, kb:SAVE.kb, pb:SAVE.pb, dev:SAVE.dev, caster:SAVE.caster, quality:SAVE.quality, cam:SAVE.cam, muted:SAVE.muted, lb:SAVE.lb};
    if (LB_URL && SAVE.lb) fetch(`${LB_URL}/lb/${encodeURIComponent(SAVE.id)}.json`, {method:'DELETE'}).catch(() => {});
    Mail.notifyDev('اعتزال لاعب', `اعتزل ${SAVE.name} (${SAVE.country}) بعد ${SAVE.stats.matches} مباراة و${SAVE.cups} كأس.`);
    SAVE = Object.assign(defaultSave(), keep); SAVE.gold += bonus; persist();
    const l = $('#retlay'); if (l) l.remove(); toast('🏅 تم الاعتزال... وبدأت أسطورة جديدة'); UI.go('profile');
  }
};

/* ---------- مشتريات Gumroad: الشراء من صفحة المنتج، ثم تفعيل مفتاح الترخيص هنا ---------- */
const Gum = {
  async hash(k){ const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)); return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); },
  async redeem(it, key, out){
    key = key.trim(); if (key.length < 8) return out('اكتب مفتاح الترخيص كاملاً');
    let h; try { h = await this.hash(key); } catch (e) { return out('المتصفح لا يدعم التحقق'); }
    if (SAVE.lic.includes(h)) return out('هذا المفتاح مستخدم من قبل');
    out('جاري التحقق...');
    try {
      const body = new URLSearchParams({license_key:key, increment_uses_count:'true'}); body.set(it.pid ? 'product_id' : 'product_permalink', it.pid || it.id);
      const r = await fetch(GUM.verify, {method:'POST', body}), d = await r.json();
      if (!d.success) return out('المفتاح غير صحيح لهذا المنتج');
      const p = d.purchase || {};
      if (p.refunded || p.chargebacked || p.disputed) return out('هذه العملية مستردة أو معترض عليها');
      if ((d.uses || 1) > 2) return out('هذا المفتاح استُخدم على جهاز آخر');
      const dollars = Math.max(1, Math.round((p.price || 100) / 100)), mult = it.scale ? dollars : 1, g = it.give;
      if (g.gold) SAVE.gold += g.gold*mult;
      if (g.shields) SAVE.shields += g.shields*mult;
      if (g.boost) SAVE.boost = Math.max(Date.now(), SAVE.boost) + g.boost*36e5;
      if (g.ball && !SAVE.balls.includes(g.ball)) SAVE.balls.push(g.ball);
      if (g.style && !SAVE.styles.includes(g.style)) SAVE.styles.push(g.style);
      SAVE.lic.push(h); persist(); SFX.play('power'); toast('تم التفعيل! شكراً لدعمك 💚'); UI.go('shop');
    } catch (e) { out('تعذر الاتصال بالتحقق. جرّب لاحقاً أو تواصل معنا.'); }
  },
  cards(){
    return GUM.items.filter(it => it.id && it.pid).map(it => {
      const msg = el('small', {className:'mute'}, ''), inp = el('input', {placeholder:'مفتاح الترخيص من إيصال الشراء', dir:'ltr', style:'width:100%'});
      return card(el('b', {}, it.n), small(it.d),
        el('a', {href:`https://dyfall6.gumroad.com/l/${it.id}?wanted=true`, target:'_blank', rel:'noopener', className:'btn primary', style:'display:block;text-align:center'}, 'اشترِ من Gumroad ↗'),
        inp, btn('تفعيل المفتاح', () => this.redeem(it, inp.value, t => { msg.textContent = t; }), 'small'), msg);
    });
  }
};

/* ---------- إعلان مقابل مكافأة (حد يومي ومهلة بين كل إعلان) ---------- */
const Ads = {
  left(){ const d = SAVE.ad && SAVE.ad.d === today() ? SAVE.ad : {d:today(), n:0, t:0}; return d; },
  card(kind){
    const d = this.left(), cd = Math.max(0, AD_REWARD.cooldown - Math.floor((Date.now() - d.t)/1000)), off = !AD_DIRECT_URL, done = d.n >= AD_REWARD.daily;
    const isG = kind === 'gems', txt = isG ? `💎 +${AD_REWARD.gems} جواهر` : `🪙 +${AD_REWARD.gold} ذهب`;
    const b = btn(off ? 'قريباً' : done ? 'انتهى حد اليوم' : cd ? `بعد ${cd} ث` : '▶ شاهد إعلان', () => this.watch(kind, b), off || done || cd ? '' : 'primary');
    return card(el('b', {}, `🎬 ${txt}`), small(`مقابل مشاهدة إعلان · متبقي اليوم ${AD_REWARD.daily - d.n}`), b);
  },
  watch(kind, b){
    const d = this.left(); if (d.n >= AD_REWARD.daily || Date.now() - d.t < AD_REWARD.cooldown*1000) return;
    window.open(AD_DIRECT_URL, '_blank', 'noopener'); let s = AD_REWARD.wait; b.disabled = true;
    const iv = setInterval(() => {
      b.textContent = `⏳ ${s} ث`; if (--s >= 0) return; clearInterval(iv);
      SAVE.ad = {d:today(), n:d.n + 1, t:Date.now()};
      if (kind === 'gems') SAVE.gems += AD_REWARD.gems; else SAVE.gold += AD_REWARD.gold;
      persist(); SFX.play('power'); toast('شكراً لدعمك! وصلتك المكافأة 🎁'); UI.go('shop');
    }, 1000); b.textContent = `⏳ ${s} ث`;
  }
};

/* منع تكبير الشاشة عند الضغط المزدوج السريع (آيفون/أندرويد) */
(function(){ let last = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - last < 350 && e.target.closest && e.target.closest('button,#stage,#pads,.chatbox')) e.preventDefault(); last = n; }, {passive:false});
  ['gesturestart','gesturechange','gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault()));
  document.addEventListener('dblclick', e => { if (e.target.closest && e.target.closest('button,#stage')) e.preventDefault(); });
})();

/* ---------- إعلانات Adsterra: أماكن ثابتة بمقاس محدد، بعيدة عن اللعب ---------- */
const AdSlots = {
  box(cls, h){ return el('div', {className:'adslot ' + cls, style:'min-height:' + h + 'px'}, el('small', {className:'adlbl'}, 'إعلان')); },
  inline(text){ const s = document.createElement('script'); s.textContent = text; return s; },
  ext(src){ const s = document.createElement('script'); s.src = src; s.async = true; return s; },
  iframe(box, c){ box.append(this.inline(`atOptions = {'key':'${c.key}','format':'iframe','height':${c.h},'width':${c.w},'params':{}};`), this.ext(c.src)); return box; },
  home(s){
    const n = this.box('ad-native', 200); const nb = ADSTERRA.native;
    n.append(this.ext(nb.src), el('div', {id: nb.box}));
    s.append(n);
    if (ADSTERRA.rect300.key) s.append(this.iframe(this.box('ad-rect', 250), {...ADSTERRA.rect300, w:300, h:250}));
  },
  shop(s){ const c = ADSTERRA.banner320; s.append(this.iframe(this.box('ad-banner', 50), c)); }
};

/* ---------- تسجيل الدخول بحساب Google (اختياري، يحفظ الاسم فقط في الجهاز) ---------- */
const GAuth = {
  decode(jwt){
    const b = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent([...atob(b)].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
  },
  onCred(r){
    try {
      const p = this.decode(r.credential);
      SAVE.google = {id:String(p.sub || ''), n:String(p.given_name || p.name || '').slice(0, 24)};
      if (SAVE.google.n) SAVE.name = SAVE.google.n;
      SAVE.gate = true; persist(); toast(`أهلاً ${SAVE.google.n || ''}! تم تسجيل الدخول`); if (document.getElementById('gatelay')) { Gate.close(); } else UI.go('profile');
    } catch(e) { toast('تعذّر تسجيل الدخول، جرّب مرة ثانية'); }
  },
  signOut(){
    SAVE.google = null; persist();
    try { google.accounts.id.disableAutoSelect(); } catch(e) {}
    toast('تم تسجيل الخروج'); UI.go('profile');
  },
  render(s){
    const box = el('div', {className:'gbox'});
    const ready = typeof google !== 'undefined' && google.accounts && google.accounts.id && GOOGLE_CLIENT_ID;
    if (SAVE.google) {
      box.append(el('b', {}, `مسجّل باسم: ${SAVE.google.n || 'لاعب'}`), btn('تسجيل الخروج', () => this.signOut(), 'small'));
    } else if (ready) {
      google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID, callback:r => this.onCred(r)});
      const slot = el('div', {});
      google.accounts.id.renderButton(slot, {theme:'filled_black', size:'large', text:'signin_with', shape:'pill', locale:'ar', width:260});
      box.append(el('div', {className:'mute'}, 'سجّل بحساب Google عشان يحفظ اسمك ويظهر في التصنيف'), slot);
    } else {
      box.append(el('div', {className:'mute'}, 'تسجيل Google يحتاج اتصال بالإنترنت'));
    }
    s.append(box);
  }
};

/* ---------- مقدمة الشخصيات: تظهر مرة واحدة عند أول دخول للقائمة ---------- */
const Intro = {
  LINES: [
    {who:'عمّو فهد', ico:'🎙️', t:'يا هلا ويا هلا! الحارات كلها طلعت للشارع، والجمهور جاي من كل مكان. اليوم ملاعيب تبدأ!'},
    {who:'خالد', ico:'🧑', t:'أنا خالد، أسرع واحد في الحارة. وإذا شفتني أمشي بالراحة، لا تصدق، هذا فخ 😂'},
    {who:'ريم المحللة', ico:'🧕', t:'الفريق اللي يلعب بقلبه أخطر من اللي يلعب بالورق. ركّز على التمرير وخلّ الكورة تشتغل عنك.'},
    {who:'أبو سليمان', ico:'🧔', t:'الكورة مو ركض بس يا ولد، لازم تقرا الملعب وتعرف وين الفراغ. الكوبري بعقل، مو بعصبية!'},
    {who:'صفّارة', ico:'🤖', t:'بيب! أنا الحكم الآلي. ما أحب الغش... إلا إذا كنت تبي تجربني 😏'},
    {who:'الجمهور', ico:'📣', t:'هييييه! ولّعها يا حارة! كل هدف ترفع الصوت وكل فاول نطلع الكرت!'},
    {who:'عمّو فهد', ico:'🎙️', t:'يلا، الملعب جاهز، والجمهور ينتظر. ابدأ المباراة وخلّ اسمك يطلع في الشاشة!'}
  ],
  show(){
    if (SAVE.intro || document.getElementById('introlay')) return;
    let i = 0;
    const box = el('div', {id:'introlay', className:'introlay', role:'dialog', ariaLabel:'مقدمة اللعبة'});
    const draw = () => {
      const L = this.LINES[i];
      box.replaceChildren(
        el('div', {className:'intro-chars'}, ...[...new Set(this.LINES.map(x => x.who))].map(n => el('div', {className:'intro-ch' + (n === L.who ? ' on' : '')}, el('span', {className:'intro-face'}, this.LINES.find(x => x.who === n).ico), el('small', {}, n)))),
        el('div', {className:'intro-box'}, el('b', {className:'intro-who'}, L.who), el('p', {className:'intro-t'}, L.t)),
        el('div', {className:'intro-btns'},
          btn('تخطي', () => this.end(), 'small'),
          btn(i < this.LINES.length - 1 ? 'التالي ◀' : 'يلا نلعب ⚽', () => { if (i < this.LINES.length - 1) { i++; draw(); } else this.end(); }, 'primary'))
      );
    };
    document.body.append(box); draw();
  },
  end(){
    SAVE.intro = true; persist();
    const b = document.getElementById('introlay'); if (b) b.remove();
  }
};

/* ---------- عجلة الحظ (جوائز عشوائية مرجّحة) ---------- */
const Wheel = {
  PRIZES: [
    {w:38, t:'+100 ذهب', f(){ SAVE.gold += 100; }},
    {w:25, t:'+250 ذهب', f(){ SAVE.gold += 250; }},
    {w:20, t:'+3 جواهر', f(){ SAVE.gems += 3; }},
    {w:10, t:'+1 درع حماية', f(){ SAVE.shields++; }},
    {w:4,  t:'+15 جوهرة', f(){ SAVE.gems += 15; }},
    {w:3,  t:'+1000 ذهب 🎉', f(){ SAVE.gold += 1000; }}
  ],
  spin(){
    const tot = this.PRIZES.reduce((a, p) => a + p.w, 0);
    let r = Math.random() * tot, pick = this.PRIZES[0];
    for (const p of this.PRIZES) { if ((r -= p.w) < 0) { pick = p; break; } }
    pick.f(); persist(); SFX.play('power');
    toast(`🎰 الحظ جاب لك: ${pick.t}`); UI.go('shop');
  }
};

/* ---------- بوابة الدخول: أول شي يشوفه اللاعب (Google أو تسجيل باسم) ---------- */
const Gate = {
  show(){
    if (document.getElementById('gatelay')) return;
    const box = el('div', {id:'gatelay', className:'introlay gate', role:'dialog', ariaLabel:'تسجيل الدخول'});
    const nameIn = el('input', {value:SAVE.name, maxLength:24, ariaLabel:'اسم اللاعب'});
    const country = el('select', {ariaLabel:'الدولة'}, ...COUNTRIES.map(c => el('option', {value:c, selected:c === SAVE.country}, c)));
    const gSlot = el('div', {className:'gate-g'});
    box.append(
      el('div', {className:'gate-logo'}, '⚽'),
      el('h1', {className:'gate-title'}, 'ملاعيب'),
      el('p', {className:'gate-sub'}, 'كورة على أصولها · لعبة كرة قدم سعودية الهوية'),
      el('div', {className:'gate-card'},
        el('b', {}, '🔑 سجّل بحساب Google'), gSlot,
        el('small', {className:'mute'}, 'يحفظ اسمك ويظهر لك في التصنيف'),
        el('hr'),
        el('b', {}, '✍️ أو سجّل اللعبة باسمك'),
        nameIn, country,
        btn('يلا نلعب ⚽', () => { SAVE.name = nameIn.value.trim().slice(0, 24) || SAVE.name; SAVE.country = country.value; this.close(); }, 'primary')
      ),
      el('small', {className:'mute gate-foot'}, 'بالدخول توافق على شروط الاستخدام وسياسة الخصوصية')
    );
    document.body.append(box);
    if (typeof GAuth !== 'undefined') {
      if (typeof google !== 'undefined' && google.accounts && google.accounts.id && GOOGLE_CLIENT_ID) {
        google.accounts.id.initialize({client_id:GOOGLE_CLIENT_ID, callback:r => GAuth.onCred(r)});
        google.accounts.id.renderButton(gSlot, {theme:'filled_black', size:'large', text:'signin_with', shape:'pill', locale:'ar', width:260});
      } else gSlot.append(el('small', {className:'mute'}, 'زر Google يحتاج اتصال بالإنترنت'));
    }
  },
  close(){
    SAVE.gate = true; persist();
    const g = document.getElementById('gatelay'); if (g) g.remove();
    if (!SAVE.intro && typeof Intro !== 'undefined') Intro.show();
    UI.go('home');
  }
};



/* ---------- البريد والإشعارات للمطوّر ---------- */
const Mail = {
  ready(){ return !!(MAIL.service && MAIL.template && MAIL.key); },
  async send(to, subject, body){
    if (!this.ready()) return false;
    try {
      const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({service_id:MAIL.service, template_id:MAIL.template, user_id:MAIL.key, template_params:{to_email:to, subject, body}})});
      return r.ok;
    } catch(e) { return false; }
  },
  notifyDev(subject, body){ return this.send(DEV_MAIL, subject, body); }
};
