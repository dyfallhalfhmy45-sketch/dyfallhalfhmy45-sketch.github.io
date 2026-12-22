'use strict';
/* المحرك: الكاميرا، الفيزياء، المباراة الأركيد والكلاسيك */
const W = 480, H = 270;      /* مساحة ألعاب الأركيد الفردية */
let VW = W, VH = H, SCALE = 3; /* مساحة العرض: تملأ الشاشة كاملة */
const cv = $('#cv'), ctx = cv.getContext('2d');
function applyQuality(){
  const cw = cv.clientWidth || innerWidth || W, ch = cv.clientHeight || innerHeight || H, a = cw/ch;
  if (a >= W/H) { VH = H; VW = H*a; } else { VW = W; VH = W/a; }
  const px = Math.min(cw*Math.min(devicePixelRatio || 1, SAVE.quality === 'low' ? 1 : 2), SAVE.quality === 'low' ? 1100 : 2400);
  SCALE = px/VW; cv.width = Math.round(VW*SCALE); cv.height = Math.round(VH*SCALE);
}
addEventListener('resize', () => applyQuality());
document.addEventListener('fullscreenchange', () => applyQuality());

/* ---------- المؤثرات ---------- */
const FX = {
  parts:[], shake:0, msg:'', msgT:0,
  burst(x, y, color, n=12, sp=3){
    if (SAVE.quality === 'low') n = Math.ceil(n/3);
    for (let i = 0; i < n; i++) { const a = rand(0, 7), v = rand(.3, sp); this.parts.push({x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - 1, life:rand(15, 40), c:color, s:Math.random() < .3 ? 2.5 : 1.5}); }
    if (this.parts.length > 450) this.parts.splice(0, this.parts.length - 450);
  },
  say(m, t=90){ this.msg = m; this.msgT = t; },
  step(){
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += .1; p.life--; }
    this.parts = this.parts.filter(p => p.life > 0);
    this.shake *= .86; if (this.msgT > 0) this.msgT--;
  },
  drawParts(){ for (const p of this.parts) { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); } },
  drawMsg(){ if (this.msgT > 0) text(this.msg, W/2, 70, 24, '#ffcc33'); }
};
function emit(sound, x, y, color, shake=0, n=12){
  SFX.play(sound); if (color) FX.burst(x, y, color, n); FX.shake = Math.max(FX.shake, shake);
  if (shake >= 4) { rumble(0, Math.min(1, shake/9)); rumble(1, Math.min(1, shake/9)); }
  if (G.net && G.net.role === 'host') G.events.push([sound, Math.round(x), Math.round(y), color, shake, n]);
}
function text(s, x, y, size, color){
  ctx.font = `${size}px Lalezar,Tahoma,sans-serif`; ctx.textAlign = 'center'; ctx.direction = 'rtl';
  ctx.fillStyle = '#000c'; ctx.fillText(s, x+1.5, y+1.5); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function drawBall(x, y, type, t, z=0){
  ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(x, y+3, Math.max(2, 4 - z*.04), 1.8, 0, 0, 7); ctx.fill();
  const by = y - z, r = 3.6 + Math.min(2.5, z*.035);
  if (type && BALLS[type]) { ctx.fillStyle = BALLS[type].c + '66'; ctx.beginPath(); ctx.arc(x, by, r+3, 0, 7); ctx.fill(); }
  if (type === 'basket') {
    ctx.fillStyle = '#e8741c'; ctx.beginPath(); ctx.arc(x, by, r + .6, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a1a05'; ctx.lineWidth = .7;
    ctx.beginPath(); ctx.arc(x, by, r + .6, 0, 7); ctx.moveTo(x - r - .6, by); ctx.lineTo(x + r + .6, by); ctx.moveTo(x, by - r - .6); ctx.lineTo(x, by + r + .6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r*1.1, by, r*.9, -1, 1); ctx.arc(x + r*1.1, by, r*.9, Math.PI - 1, Math.PI + 1); ctx.stroke(); return;
  }
  if (type === 'discoball') {
    ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.arc(x, by, r+.8, 0, 7); ctx.fill();
    const cols = ['#ff3d8b', '#22d3ee', '#c6ff00', '#ffcc33', '#b388ff', '#fff'];
    for (let q = 0; q < 12; q++) { const a = q*.52 + t*.1, rr = r*(.25 + (q%3)*.3); ctx.fillStyle = cols[(q + Math.floor(t/5))%6]; ctx.fillRect(x + Math.cos(a)*rr - 1, by + Math.sin(a)*rr - 1, 2, 2); }
    ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = .5; ctx.beginPath(); ctx.arc(x, by, r*.8, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, by); ctx.lineTo(x + r, by); ctx.stroke();
    return;
  }
  ctx.fillStyle = '#101018'; ctx.beginPath(); ctx.arc(x, by, r+.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, by, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#222'; for (let k = 0; k < 3; k++) { const a = t*.2 + k*2.09; ctx.fillRect(x + Math.cos(a)*r*.55 - .8, by + Math.sin(a)*r*.55 - .8, 1.6, 1.6); }
}
const CELE_NAMES = ['الركض بالقميص','السلتو الخلفي','الانزلاق على الركبة','الدوران','القفز العالي','رقصة الفرحة'];
const CRATES = {speed:['⚡','#ffd23f','سرعة!'], power:['💥','#ff5a6a','تسديد مضاعف!'], wall:['🧱','#c97b4a','حاجز أمام المرمى!'], freeze:['❄','#8fe3ff','تجميد الخصم!']};

/* ---------- التشكيلات: [العمق 0..1 من مرمانا، العرض 0..1] ---------- */
const FORMS = {
  3:[[0,.5],[.38,.5],[.28,.22]],
  4:[[0,.5],[.22,.3],[.22,.7],[.55,.5]],
  5:[[0,.5],[.22,.28],[.22,.72],[.46,.5],[.6,.3]],
  7:[[0,.5],[.2,.25],[.2,.75],[.38,.5],[.45,.18],[.45,.82],[.62,.5]],
  11:[[0,.5],[.18,.14],[.15,.38],[.15,.62],[.18,.86],[.42,.14],[.36,.38],[.36,.62],[.42,.86],[.6,.38],[.6,.62]]
};

/* ---------- كائن اللعبة ---------- */
const G = {
  rec:[], replay:null, goalSeen:false,
  run:false, paused:false, over:false, net:null, events:[], raf:0, acc:0, last:0, m:null, mode:'match', opts:null, side:0,
  cam:{x:240, y:135, z:1},

  start(mode, opts={}){
    this.stop(); SFX.unlock(); clearInput();
    if (SAVE.league && SAVE.league.playing) opts = {...(opts || {}), league:true};
    this.mode = mode; this.opts = opts; this.over = false; this.paused = false; this.run = true; this.side = 0;
    FX.parts = []; FX.shake = 0; FX.msgT = 0; this.events = [];
    this.rec = []; this.replay = null; this.goalSeen = false; this.quiet = 0; this.jokes = 0; Voice.stop();
    const solo = ARCADE[mode];
    if (solo) solo.init(opts); else this.initMatch(mode, opts);
    UI.enterGame(mode, opts); applyQuality();
    if (!solo) { Crowd.start(); this.call('welcome', 0); this.call('kickoff', 0); }
    SFX.play('whistle'); this.last = performance.now(); this.acc = 0;
    this.raf = requestAnimationFrame(t => this.loop(t));
  },
  stop(){ this.run = false; cancelAnimationFrame(this.raf); Voice.stop(); Crowd.stop(); },
  cycleCam(){
    SAVE.cam = {tv:'full', full:'near', near:'tv'}[SAVE.cam]; persist();
    toast({tv:'كاميرا تلفزيونية', full:'كاميرا الملعب كامل', near:'كاميرا قريبة'}[SAVE.cam]);
  },
  quit(){ this.stop(); if (this.net) Net.close(); UI.leaveGame(); },
  pause(force){
    if (this.over) return;
    this.paused = force === undefined ? !this.paused : force; clearInput();
    if (this.paused) Voice.stop();
    if (this.paused) UI.overlay(this.net ? 'القائمة (المباراة مستمرة)' : 'إيقاف مؤقت', '', [['متابعة', () => this.pause(false), 'primary'], ...this.subButtons(), ['ملء الشاشة', () => UI.fullscreen()], ['خروج', () => this.quit()]]);
    else { UI.hideOverlay(); (this.subQ || []).splice(0).forEach((a, i) => setTimeout(() => UI.subCard(...a), 300 + i*4300)); }
  },
  subButtons(){
    const m = this.m; if (!m || !m.classic || ARCADE[this.mode] || !m.looks[0].lu) return [];
    const teams = this.net ? (this.net.role === 'host' ? [0] : []) : this.opts.opp === 'local' ? [0, 1] : [0];
    return teams.map(t => [`🔁 تبديلات${teams.length > 1 ? (t ? ' (أحمر)' : ' (أصفر)') : ''}`, () => this.subMenu(t)]);
  },
  subMenu(team){
    const m = this.m, o = $('#overlay'); o.hidden = false;
    Squad.open(o, {size:m.size, live:{team:m.looks[team].name ? {n:m.looks[team].name} : {n:''}, lineup:() => m.looks[team].lu, apply:(r, b) => this.sub(team, r, b)}, onClose:() => this.pause(true)});
  },
  loop(t){
    if (!this.run) return;
    /* حركة بطيئة أثناء الشحن الخارق */
    const focus = !ARCADE[this.mode] && !this.net && this.focusPlayer();
    this.acc = Math.min(this.acc + (t - this.last) * (focus ? .45 : 1), 250); this.last = t;
    while (this.acc >= 1000/60) { this.acc -= 1000/60; this.tick(); }
    this.draw();
    if (!ARCADE[this.mode] && this.m) this.crowdLevel();
    this.raf = requestAnimationFrame(n => this.loop(n));
  },
  tick(){
    const guest = this.net && this.net.role === 'guest';
    if (this.over || (this.paused && !this.net)) return;
    const solo = ARCADE[this.mode];
    if (guest) { Net.sendInput(this.paused ? NOINPUT() : readInput(0, true)); FX.step(); if (this.replay) this.stepReplay(); else this.trackGoal(); return; }
    if (solo) solo.step();
    else {
      if (this.replay) this.stepReplay();
      else { this.stepMatch(); this.trackGoal(); if (!this.over && !this.m.goalT) this.chatter(); }
      if (this.net) Net.sendState();
    }
    FX.step();
  },
  draw(){
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.imageSmoothingEnabled = true;
    const sx = FX.shake > .4 ? rand(-FX.shake, FX.shake) : 0, sy = FX.shake > .4 ? rand(-FX.shake, FX.shake) : 0;
    const solo = ARCADE[this.mode];
    const ox = (VW-W)/2, oy = (VH-H)/2;
    if (solo) {
      ctx.fillStyle = this.mode === 'crossbar' ? '#16213f' : STADIUMS[SAVE.stadium].g2; ctx.fillRect(0, 0, VW, VH);
      if (this.mode === 'crossbar') { ctx.fillStyle = STADIUMS[SAVE.stadium].g1; ctx.fillRect(0, oy+232, VW, VH); }
      ctx.save(); ctx.translate(ox + sx, oy + sy); solo.draw(); FX.drawParts(); FX.drawMsg(); ctx.restore();
    } else {
      if (this.replay) this.drawReplay(sx, sy);
      else { this.drawMatch(sx, sy); ctx.save(); ctx.translate((VW-W)/2, 0); if (!this.m.long || !this.m.goalT) FX.drawMsg(); ctx.restore(); }
      this.drawShout();
    }
  },

  /* ================= المعلق والجمهور ================= */
  call(cat, team=0){
    const m = this.m; if (!m || ARCADE[this.mode]) return;
    if (!['boring','wisdom','attack','story','st_ice','st_sand','late','second'].includes(cat)) this.quiet = 0;
    if (cat === 'goal' || cat === 'longgoal') Crowd.burst('cheer', .8);
    if (cat === 'end') Crowd.burst('champ', .65);
    Voice.on(cat);
    if (this.net && this.net.role === 'host') this.events.push(['@', cat, team]);
  },
  /* وقت الهدوء: يعلّق على الهجمة أو يذب أو يحكي، ويتابع مراحل المباراة */
  chatter(){
    const m = this.m, p = m.p[m.ball.owner];
    this.quiet++;
    if (m.classic && m.half === 2 && !m.secondSaid && !m.freeze) { m.secondSaid = true; this.call('second', 0); }
    else if (m.classic && m.half === 2 && !m.lateSaid && m.clock >= 82) { m.lateSaid = true; this.call('late', 0); }
    else if (p && this.quiet % 420 === 0 && Math.abs(p.x - this.oppX(p.team)) < (m.F.r - m.F.x)*.32) this.call(this.quiet % 840 ? 'chance' : 'attack', p.team);
    else if (this.quiet > 900) {
      const place = {ice:'st_ice', desert:'st_sand', snow:'st_ice'}[this.opts.stadium || SAVE.stadium];
      this.call(place && this.jokes % 4 === 0 ? place : ['boring','wisdom','attack','story'][this.jokes % 4], p ? p.team : 0);
      this.jokes++; this.quiet = 200;
    }
  },
  crowdLevel(){
    const m = this.m, F = m.F, b = m.ball, d = Math.min(Math.abs(b.x - F.x), Math.abs(b.x - F.r)) / (F.r - F.x);
    Crowd.set(this.over || this.paused ? .04 : m.goalT ? .12 : .07 + .45*clamp(1 - d/.3, 0, 1));
    Voice.sync();
  },

  /* ================= تسجيل اللقطات وإعادة الهدف ================= */
  trackGoal(){
    const m = this.m; if (!m || this.over || m.hold) return;
    this.rec.push({t:m.t, goalT:m.goalT, net:[...m.net], ball:{...m.ball}, p:m.p.map(p => ({...p}))});
    if (this.rec.length > 200) this.rec.shift();
    if (!m.goalT) { this.goalSeen = false; return; }
    if (!this.goalSeen) { this.goalSeen = true; this.replayed = false; if (m.long && SAVE.caster === 'off') SFX.shout(); }
    /* بعد لحظة احتفال قصيرة تبدأ الإعادة (الهدف البعيد يأخذ وقته للصيحة) */
    if (!this.replayed && m.goalT <= (m.long ? 80 : 125) && this.rec.length > 40) {
      this.replayed = true; this.replay = {frames:this.rec.slice(-190), i:0, skipHeld:true}; FX.parts = []; FX.msgT = 0;
    }
  },
  stepReplay(){
    const r = this.replay, f = Math.floor(r.i);
    if (r.var) { if (r.playing) { r.i += r.speed; if (r.i >= r.frames.length - 1) r.i = Math.max(0, r.frames.length - 110); } return; }
    r.i += .55;
    const n = Math.floor(r.i);
    if (n !== f && r.frames[n]) {
      const a = r.frames[n-1], b = r.frames[n];
      if (a && Math.hypot(b.ball.vx, b.ball.vy) - Math.hypot(a.ball.vx, a.ball.vy) > 2) SFX.play('hard');
      if (a && !a.goalT && b.goalT) { SFX.play('goal'); FX.shake = 6; }
    }
    /* التخطي بزر التسديد أو التمرير */
    const inp = readInput(0, this.opts.opp !== 'local'), two = this.opts.opp === 'local' ? readInput(1, false) : NOINPUT();
    const press = inp.shoot || inp.pass || two.shoot || two.pass;
    if ((press && !r.skipHeld && r.i > 15) || r.i >= r.frames.length) { this.replay = null; this.rec = []; }
    r.skipHeld = press;
  },
  drawReplay(sx, sy){
    const m = this.m, r = this.replay, frame = r.frames[Math.min(r.frames.length-1, Math.floor(r.i))];
    const keep = {t:m.t, goalT:m.goalT, net:m.net, ball:m.ball, p:m.p};
    Object.assign(m, {t:frame.t, goalT:frame.goalT, net:frame.net, ball:frame.ball, p:frame.p});
    if (r.i < 1) this.cam = {x:frame.ball.x, y:frame.ball.y, z:VW/520};
    this.drawMatch(sx, sy);
    Object.assign(m, keep);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 22); ctx.fillRect(0, VH-22, VW, 22);
    ctx.fillStyle = Math.floor(r.i/8) % 2 ? '#ff2d55' : '#ff8aa0'; ctx.beginPath(); ctx.arc(VW-22, 36, 5, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(VW - 60, 0); text(r.var ? '📺 الفار' : 'إعادة', 0, 42, 18, '#fff'); ctx.restore();
    if (!r.var) { ctx.save(); ctx.translate(VW/2, 0); text('اضغط تسديد أو تمرير للتخطي', 0, VH-7, 11, '#fff'); ctx.restore(); }
  },
  /* عبارة قووول للأهداف البعيدة */
  drawShout(){
    const m = this.m; if (!m.long || (!m.goalT && !this.replay)) return;
    const k = this.replay ? 1 : Math.min(1, (170 - m.goalT)/18), pulse = 1 + Math.sin(performance.now()/90)*.06;
    ctx.save(); ctx.translate(VW/2, this.replay ? 62 : VH*.4); ctx.rotate(-.06); ctx.scale(k*pulse, k*pulse);
    ctx.font = `${this.replay ? 34 : 72}px Lalezar,Tahoma`; ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.lineJoin = 'round';
    ctx.lineWidth = this.replay ? 5 : 10; ctx.strokeStyle = '#14101f'; ctx.strokeText('قوووووووول!', 0, 0); ctx.fillStyle = '#c6ff00'; ctx.fillText('قوووووووول!', 0, 0);
    if (!this.replay) { ctx.font = '22px Lalezar,Tahoma'; ctx.lineWidth = 5; ctx.strokeText(`صاروخ من ${m.long} متر`, 0, 32); ctx.fillStyle = '#fff'; ctx.fillText(`صاروخ من ${m.long} متر`, 0, 32); }
    ctx.restore();
  },

  /* ================= المباراة ================= */
  initMatch(mode, o){
    const classic = mode === 'classic', size = classic ? (o.size || 11) : mode === 'nofloor' ? 4 : 3;
    const big = classic ? {5:[640,380], 7:[800,470], 11:[1040,660]}[size] : [432, 232];
    const F = classic ? {x:40, y:44, r:40+big[0], b:44+big[1]} : {x:24, y:26, r:456, b:258};
    const gh = classic ? 46 : 34, cy = (F.y+F.b)/2;
    let looks;
    if (classic) {
      const mine = o.teams ? o.teams[0] : findTeam(o.lg, o.team), opp = o.teams ? o.teams[1] : findTeam(o.olg, o.oppTeam);
      let b = {...opp};
      if (colorDist(mine.a, b.a) < 110) b = {...b, a:opp.b, b:opp.a};
      if (colorDist(mine.a, b.a) < 110) b = {...b, a:'#22d3ee', b:'#111111'};
      const lu = [(o.sq && cleanLineup(o.sq[0], size)) || lineupOf(squadFor(o.lg, o.team, size)), (o.sq && cleanLineup(o.sq[1], size)) || lineupOf(squadFor(o.olg, o.oppTeam, size))];
      looks = [{kit:{...mine, gk:'#39d353'}, style:SAVE.style, ball:SAVE.ball, name:mine.n, r:mine.r, lu:lu[0]},
               {kit:{...b, gk:'#ff8c1a'}, style:(o.oppLook && o.oppLook.style) || 'classic', ball:'fire', name:opp.n, r:opp.r, lu:lu[1]}];
    } else {
      const opp = o.oppLook || {kit:(SAVE.kit + 1 + Math.floor(rand(0, KITS.length-1))) % KITS.length, style:pick(Object.keys(STYLES))};
      looks = [{kit:SAVE.kit, style:SAVE.style, ball:SAVE.ball, name:'أنت'}, {ball:'fire', name:'الخصم', ...opp}];
    }
    this.m = {
      classic, size, F, gh, cy, cx:(F.x+F.r)/2, stadium:o.stadium || SAVE.stadium, hoop:classic && ['gk','nogk','bb'].includes(o.hoop) ? o.hoop : '', t:0, score:[0,0], looks,
      time:mode === 'sudden' ? 15 : mode === 'nofloor' ? 150 : 120, clock:0, half:1, added:Math.ceil(rand(0, 3)), flip:1, round:1, speed:1, golden:false,
      freeze:70, beats:0, longCount:0, shot:null, long:0, restart:null, goalT:0, scorer:-1, offside:null, net:[0,0],
      crates:[], crateT:360, walls:[], blocks:[], shells:[], cannonT:200,
      ball:{x:0, y:0, z:0, vx:0, vy:0, vz:0, spin:0, owner:-1, lock:0, type:'', last:0},
      stats:{shots:[0,0], poss:[0,0], fouls:[0,0], corners:[0,0], cards:[[0,0],[0,0]]}, cele:0,
      ref:classic ? {x:(F.x+F.r)/2, y:(F.y+F.b)/2 + 70, vx:0, vy:0, fx:1, fy:0, frame:0, card:0, cardT:0, who:-1, whistle:0} : null,
      pt:[-99, -99], cs:null, hold:false, inc:null, tac:[0, 0], bub:[], prot:null, rv:{role:classic && o.role && ['ref','coach','both'].includes(o.role) ? o.role : 'player', ok:0, bad:0, half:0, coachCards:0}, p:[], ctl:[1, size+1]
    };
    const m = this.m;
    if (classic) { m.slots = looks.map(l => formSlots(size, l.lu.f)); m.lines = [0, 1].map(k => ({x:m.cx, y:k ? m.F.b + 7 : m.F.y - 7, vx:0, frame:0, flag:0})); m.board = null; }
    if (o.ch) { m.time = o.ch.time; if (o.ch.start) m.score = [...o.ch.start]; }
    for (let team = 0; team < 2; team++) for (let role = 0; role < size; role++)
      m.p.push({team, role, x:0, y:0, vx:0, vy:0, fx:team ? -1 : 1, fy:0, frame:0, charge:0, over:0, hold:0, slide:0, stun:0, cd:0,
        speed:0, power:0, energy:0, stam:1, off:0, yc:0, act:0, at:0, ad:1, foulCd:0, trick:0, tt:0, tdur:1, kick:0, jz:0, jv:0, combo:0, comboT:0, skillT:0, seed:(team*11 + role*7 + 3) % 97, prev:NOINPUT()});
    if (classic) for (const p of m.p) this.setPlayerFrom(p);
    if (m.hoop === 'nogk' || m.hoop === 'bb') for (const p of m.p) if (p.role === 0) p.role = 1;
    this.kickoff(0);
    if (classic && o.opp !== 'online') Fans.warn(m);
    this.cam = {x:m.cx, y:m.cy, z:1.2, snap:true};
    if (mode === 'chaos') this.buildBlocks();
    if (m.rv.role !== 'player') { this.roleBar(); Chat.ensure(); }
    else if (this.net) Chat.ensure();
    if (mode === 'nofloor') setTimeout(() => FX.say('🪂 الأرض ممنوعة! ولا تمسك الكرة أكثر من 3 ثواني', 160), 400);
  },
  /* يضبط قوة واسم اللاعب من التشكيلة */
  setPlayerFrom(p){
    const m = this.m, lu = m.looks[p.team].lu; if (!lu) return;
    const x = lu.st[p.role], pos = m.slots[p.team][p.role].pos;
    p.r = effRating(x, pos); p.nm = x.n; p.seed = (x.seed + p.team*11 + p.role) % 97; p.ce = Number.isInteger(x.ce) ? x.ce : (x.seed || 0) % 6;
  },
  /* تبديل: يدخل بديل مكان لاعب أساسي (الأقصى 5) */
  sub(team, role, bi){
    const m = this.m, lu = m && m.looks[team].lu;
    if (!lu || !m.classic || lu.subs >= SQ_MAX_SUBS || m.goalT) return false;
    const p = m.p[team*m.size + role], nb = lu.bn[bi];
    if (!p || !nb || p.off || m.ball.owner === team*m.size + role || (role === 0) !== (nb.pos === 'GK')) return false;
    const old = lu.st[role], oldNum = p.seed % 98 + 2;
    if (role && m.p.length < m.size*2 + 6) m.p.push({...p, off:1, vx:0, vy:0, slide:0, stun:0, charge:0, over:0, hold:0, trick:0, act:0});
    [lu.st[role], lu.bn[bi]] = [nb, lu.st[role]]; lu.subs++;
    this.setPlayerFrom(p); m.board = {t:420, out:oldNum, inn:p.seed % 98 + 2, team}; p.stam = 1; p.stun = 0; p.yc = 0; p.charge = 0;
    if (role) { p.y = p.y > m.cy ? m.F.b + 12 : m.F.y - 12; p.vx = p.vy = 0; p.off = 0; }
    FX.say(`تبديل · دخل ${nb.n}`, 90); emit('whistle', 0, 0, ''); UI.subCard(old, nb, m.looks[team].kit);
    if (this.net && this.net.role === 'host') Net.sendSub(team, role, nb);
    return true;
  },
  /* مخاطر الملاعب: زلزال البركان وصاعقة الرعد */
  hazard(st){
    const m = this.m, b = m.ball;
    if (st.quake) {
      FX.shake = Math.max(FX.shake, 9); FX.say('🌋 زلزال!', 70); emit('boom', b.x, b.y, '#ff7a1a', 6, 14);
      for (const p of m.p) if (!p.off) { p.vx += rand(-2.4, 2.4); p.vy += rand(-2.4, 2.4); if (Math.random() < .3) p.stun = Math.max(p.stun, 26); }
      if (b.owner < 0) { b.vz = 3.2; b.vx += rand(-1.6, 1.6); b.vy += rand(-1.6, 1.6); }
    } else {
      const live = m.p.filter(p => !p.off && p.role); if (!live.length) return;
      const v = live[Math.floor(Math.random()*live.length)];
      m.bolt = {x:v.x, y:v.y, t:14}; v.stun = 46; v.slide = 0; if (b.owner === m.p.indexOf(v)) { b.owner = -1; b.vx = rand(-2, 2); b.vy = rand(-2, 2); b.vz = 2.4; }
      FX.shake = Math.max(FX.shake, 10); FX.say('⚡ صاعقة!', 70); emit('boom', v.x, v.y, '#fff7a8', 6, 16);
    }
  },
  /* الأرض ممنوعة: الكرة ما تلمس العشب، وما تنمسك أكثر من 3 ثواني */
  stepNoFloor(){
    const m = this.m, b = m.ball, o = m.p[b.owner];
    if (o) {
      m.nfHold = (m.nfHold || 0) + 1;
      if (m.nfHold === 120) FX.say('مرّرها بسرعة!', 40);
      if (m.nfHold > 190) { m.nfHold = 0; FX.say('🔥 الكرة حرقتك!', 60); this.release(b.owner, o.fx*3, o.fy*3, 5, 0, ''); }
      return;
    }
    m.nfHold = 0;
    if (b.z <= .3 && m.t - (m.nfRel || 0) > 9 && b.last >= 0) {
      const ft = m.p[b.last].team; m.score[1-ft]++;
      FX.say('🚫 لمست الأرض! نقطة للخصم', 90); emit('whistle', b.x, b.y, '#ff5a6a', 4, 14); FX.shake = Math.max(FX.shake, 5);
      this.call('foul', ft); this.kickoff(ft);
    }
  },
  dir(team){ return (team ? -1 : 1) * this.m.flip; },
  ownX(team){ return this.dir(team) > 0 ? this.m.F.x : this.m.F.r; },
  oppX(team){ return this.dir(team) > 0 ? this.m.F.r : this.m.F.x; },
  home(p){
    const m = this.m, F = m.F, sl = m.slots && m.slots[p.team][p.role], [d, w] = sl ? [sl.d, sl.w] : FORMS[m.size][p.role];
    return {x:this.ownX(p.team) + this.dir(p.team) * (14 + d*(F.r-F.x)*.66), y:F.y + w*(F.b-F.y)};
  },
  kickoff(team){
    const m = this.m;
    for (const p of m.p) {
      if (p.off) continue;
      const h = this.home(p), dir = this.dir(p.team);
      p.x = dir > 0 ? Math.min(h.x, m.cx-14) : Math.max(h.x, m.cx+14); p.y = h.y;
      p.vx = p.vy = 0; p.slide = p.stun = p.charge = p.over = p.hold = 0; p.fx = dir; p.fy = 0;
    }
    const live = t => { for (let r = 1; r < m.size; r++) if (!m.p[t*m.size + r].off) return t*m.size + r; return t*m.size; };
    let ti = team*m.size + (m.size > 7 ? m.size-1 : 1); if (m.p[ti].off) ti = live(team);
    const k = m.p[ti];
    k.x = m.cx - this.dir(team)*10; k.y = m.cy;
    Object.assign(m.ball, {x:m.cx, y:m.cy, z:0, vx:0, vy:0, vz:0, spin:0, owner:-1, lock:0, type:''});
    m.ctl = [live(0), live(1)]; m.ctl[team] = ti; m.shot = null; m.long = 0; m.restart = null; m.offside = null; m.freeze = 60;
    if (this.mode === 'nofloor') { m.ball.vz = 4.6; m.nfRel = m.t + 60; m.nfHold = 0; m.ball.last = ti; }
  },
  buildBlocks(){
    this.m.blocks = [];
    for (const x of [150, 322]) for (const y of [50, 66, 82, 190, 206, 222]) this.m.blocks.push({x, y, w:9, h:15, hp:2});
  },
  stepGhosts(){
    const m = this.m, b = m.ball;
    const gx = m.gx || (m.gx = {amb:[], sent:[], ch:[2,2], cd:[0,0], re:0, ai:600});
    if (!gx.amb.length && m.t >= gx.re) {
      const F = m.F;
      for (const t of [0,1]) for (const k of [-1,1]) gx.amb.push({x:this.ownX(t) + this.dir(t)*34, y:m.cy + k*34, ph:rand(0,6)});
    }
    if (!this.gbtn) { const bt = this.gbtn = document.createElement('button'); bt.id = 'ghostbtn'; bt.style.cssText = 'position:fixed;right:10px;bottom:150px;z-index:30;padding:10px 14px;border-radius:14px;border:2px solid #9fffe0;background:#0b1a16cc;color:#9fffe0;font:700 15px Cairo,Tahoma,sans-serif'; const f = e => { e.preventDefault(); this.sendGhost(this.humanTeam()); }; bt.addEventListener('pointerdown', f); document.body.appendChild(bt); }
    this.gbtn.hidden = false; this.gbtn.textContent = '👻 أرسل شبح (G) ×' + gx.ch[this.humanTeam()];
    for (const a of gx.amb) {
      a.ph += .04; a.dy = Math.sin(a.ph)*5;
    }
    for (let i = gx.amb.length - 1; i >= 0; i--) {
      const a = gx.amb[i];
      if (Math.hypot(b.x - a.x, b.y - (a.y + a.dy)) < 17 && b.z < 20) { b.gx = {team:m.p[b.last].team, t:m.t}; FX.say('👻 لمست شبح — الهدف القادم × ٢', 90); gx.amb.splice(i, 1); if (!gx.amb.length) gx.re = m.t + 360; }
    }
    if (m.t % 2400 === 0) for (const t of [0,1]) gx.ch[t] = Math.min(3, gx.ch[t] + 1);
    for (let i = gx.sent.length - 1; i >= 0; i--) {
      const s = gx.sent[i], tg = m.p[s.tg];
      s.t++; s.ph = (s.ph || 0) + .15;
      if (!tg || tg.off || s.t > 420) { gx.sent.splice(i, 1); continue; }
      const d = Math.hypot(tg.x - s.x, tg.y - s.y) || 1, sp = 2.5;
      s.x += (tg.x - s.x)/d*sp; s.y += (tg.y - s.y)/d*sp;
      if (d < 10) {
        tg.stun = Math.max(tg.stun, 110); tg.slide = 0; tg.charge = 0; tg.vx = tg.vy = 0;
        if (m.ball.owner === s.tg) { m.ball.owner = -1; m.ball.vx = rand(-2, 2); m.ball.vy = rand(-2, 2); m.ball.vz = 1.5; m.ball.lock = 20; }
        FX.say('👻💥 الشبح أصاب لاعب الخصم', 80); gx.sent.splice(i, 1);
      }
    }
    for (const t of [0,1]) {
      if (gx.cd[t] > 0) gx.cd[t]--;
      if (!this.humanInput(t) && --gx.ai <= 0) { gx.ai = 1500 + Math.random()*900; this.sendGhost(t, true); }
    }
  },
  sendGhost(team, ai){
    const m = this.m; if (!m || !STADIUMS[m.stadium].ghost || m.hold || m.goalT) return false;
    const gx = m.gx; if (!gx || gx.ch[team] <= 0 || gx.cd[team] > 0) return false;
    const b = m.ball; let tg = -1, bd = 1e9;
    if (b.owner >= 0 && m.p[b.owner].team !== team && !m.p[b.owner].off) tg = b.owner;
    else for (let i = 0; i < m.p.length; i++) { const p = m.p[i]; if (p.team === team || p.off || p.role === 0) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; tg = i; } }
    if (tg < 0) return false;
    gx.ch[team]--; gx.cd[team] = 120;
    gx.sent.push({x:this.ownX(team) + this.dir(team)*20, y:m.cy, tg, t:0, team});
    FX.say(ai ? '👻 الخصم أرسل شبحاً!' : '👻 انطلق الشبح!', 80);
    return true;
  },
  humanTeam(){ return this.humanInput(0) ? 0 : this.humanInput(1) ? 1 : 0; },
  drawGhosts(m){
    const gx = m.gx, draw = (x, y, big, hue) => {
      ctx.save(); ctx.translate(x, y); ctx.shadowColor = hue; ctx.shadowBlur = 10; ctx.globalAlpha = .85;
      ctx.fillStyle = '#eafff6'; ctx.beginPath(); ctx.arc(0, -4, big, Math.PI, 0);
      ctx.lineTo(big, 6); for (let k = 0; k < 4; k++) ctx.quadraticCurveTo(big - (k + .5)*big/2, 9 + Math.sin(m.t/5 + k)*2, big - (k + 1)*big/2, 6);
      ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#123'; ctx.beginPath(); ctx.arc(-big*.35, -5, 1.8, 0, 7); ctx.arc(big*.35, -5, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 1.6, 2.4, 0, 0, 7); ctx.fill(); ctx.restore();
    };
    for (const a of gx.amb) draw(a.x, a.y + (a.dy || 0), 8, '#9fffe0');
    for (const s of gx.sent) draw(s.x, s.y - 6 + Math.sin(s.ph)*3, 10, s.team ? '#ff6b6b' : '#ffd84a');
  },
  rimX(team){ return team === 0 ? this.m.F.r - 10 : this.m.F.x + 10; },
  hoopShot(p, ax, ay, c, inp){
    const m = this.m, dir = this.dir(p.team);
    const R = this.oppX(p.team) + dir*-10, dx = R - p.x, dy = m.cy - p.y, d = Math.hypot(dx, dy);
    if (ax*dir < .15 || d > 460) return null;
    const st = STADIUMS[m.stadium], gr = st.gravity || .14, T = clamp(Math.round(d/3.1), 26, 95);
    const q = Math.pow(.995, T), hv = d*.005/(1 - q);
    const sigma = .015 + Math.abs(c - .62)*.09 + (1 - p.stam)*.03 + (d > 300 ? .03 : 0) + (p.r ? (75 - p.r)/1500 : 0);
    const ex = rand(-sigma, sigma)*d, ey = rand(-sigma, sigma)*d, tx = dx + ex*.5, ty = dy + ey, td = Math.hypot(tx, ty), z0 = 10;
    const vz = (30 - z0 + gr*T*(T - 1)/2)/T;
    this.m.ball.sd = d; FX.say(d > HOOP3 ? 'من بعيد!' : 'تسديدة سلة', 40);
    return [tx/td, ty/td, hv, vz, 0];
  },
  hoopStep(){
    const m = this.m, b = m.ball, F = m.F;
    for (const left of [true, false]) {
      const Rx = left ? F.x + 10 : F.r - 10, dx = b.x - Rx, dy = b.y - m.cy, d = Math.hypot(dx, dy);
      if (b.z > 22 && b.z < 40 && d < 9) {
        if (b.vz < 0 && d < 6.2) { b.sd = b.sd || 0; b.vx *= .1; b.vy *= .1; return this.goal(left ? F.x : F.r); }
        if (d >= 6.2 && b.rimT !== m.t - 1 && m.t - (b.rimT || -99) > 12) { b.rimT = m.t; m.net[left ? 0 : 1] = Math.max(m.net[left ? 0 : 1], 5); SFX.play && SFX.play('post'); b.vz = Math.abs(b.vz)*.45; b.vx += dx/(d || 1)*1.1; b.vy += dy/(d || 1)*1.1; emit('post', Rx, m.cy, '#ff8a3d', 6); }
      }
    }
  },
  shotClock(){
    const m = this.m, b = m.ball;
    if (m.goalT || m.restart || m.freeze) { m.scT = m.t; return; }
    if (b.owner < 0) { if (m.scTeam === undefined) m.scT = m.t; return; }
    const tm = m.p[b.owner].team; if (tm !== m.scTeam) { m.scTeam = tm; m.scT = m.t; }
    const left = 1440 - (m.t - m.scT); m.scLeft = Math.ceil(left/60);
    if (left <= 0) { b.owner = -1; b.lock = 30; b.vx = rand(-1, 1); b.vy = rand(-1, 1); m.scT = m.t; m.scTeam = undefined; FX.say('⏱ انتهت ساعة الهجمة!', 90); }
  },
  humanDefends(r){ return (r.type === 'penalty' || r.fk === 'near') && !!this.humanInput(1 - r.team); },
  /* من يتحكم به البشر؟ */
  humanInput(team){
    const o = this.opts;
    if (this.m && this.m.rv && this.m.rv.role !== 'player') return null;
    if (o.opp === 'online') {
      if (team === this.side) return this.paused ? NOINPUT() : readInput(0, true);
      return this.net ? Net.remote : null;
    }
    if (o.opp === 'coop') return team === 0 ? (this.paused ? NOINPUT() : readInput(0, false)) : null;
    if (o.opp === 'local') return team === 0 ? (this.paused ? NOINPUT() : readInput(0, false)) : readInput(1, false);
    return team === this.side ? (this.paused ? NOINPUT() : readInput(0, true)) : null;
  },
  /* اللاعب البشري في وضع الشحن الخارق (للكاميرا) */
  focusPlayer(){
    const m = this.m; if (!m) return null;
    return m.p.find(p => p.over > 0) || null;
  },
  stepMatch(){
    const m = this.m, b = m.ball, st = STADIUMS[m.stadium];
    if (m.hold) return;
    m.t++;
    m.net[0] *= .93; m.net[1] *= .93;
    if (m.ref) this.stepRef();
    if (m.pk && (m.t - m.pk.t > 70 || m.ball.owner >= 0)) m.pk = null;
    if (m.cs && --m.cs.t <= 0) m.cs = null;
    if (m.bolt && --m.bolt.t <= 0) m.bolt = null;
    if (m.bub.length || m.prot) this.stepProtest();
    if (m.pend || m.last) this.stepPend();
    if (m.freeze > 0) { m.freeze--; return; }
    if (m.goalT > 0) { this.celebrate(); return; }
    if (m.hoop === 'bb') { m.offside = null; this.shotClock(); }
    if (m.classic) Fans.step(m);
    if (st.ghost) this.stepGhosts(); else if (this.gbtn) this.gbtn.hidden = true;
    if ((st.quake && m.t % 780 === 520) || (st.bolt && m.t % 540 === 300 && Math.random() < .75)) this.hazard(st);
    const inputs = [this.humanInput(0), this.humanInput(1)];
    this.autoSwitch();
    const co = this.opts.opp === 'coop' && inputs[0] ? (this.paused ? NOINPUT() : readInput(1, false)) : null;
    if (co) {
      const ok = i => i !== m.ctl[0] && m.p[i] && m.p[i].team === 0 && !m.p[i].off && m.p[i].role !== 0;
      if (b.owner >= 0 && ok(b.owner)) m.ctl2 = b.owner;
      else if (!ok(m.ctl2 ?? -1) || m.t % 20 === 0 || m.ctl2 === m.ctl[0]) { let bi = -1, bd = 1e9; for (let i = 0; i < m.size; i++) if (ok(i)) { const d = Math.hypot(m.p[i].x - b.x, m.p[i].y - b.y); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) m.ctl2 = bi; }
      if (co.pass && !m.p[m.ctl2].prevSwitch2 && !(m.p[b.owner] && m.p[b.owner].team === 0)) { const c = m.ctl2; let bi = -1, bd = 1e9; for (let i = 0; i < m.size; i++) if (ok(i) && i !== c) { const d = Math.hypot(m.p[i].x - b.x, m.p[i].y - b.y); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) m.ctl2 = bi; }
      for (const p of m.p) p.prevSwitch2 = co.pass;
    }
    for (let i = 0; i < m.p.length; i++) {
      const p = m.p[i], h = inputs[p.team];
      if (h && p.role === 0 && b.owner === i) m.ctl[p.team] = i;
      const mine2 = co && i === m.ctl2 && p.team === 0 && i !== m.ctl[0];
      const mine = h && (i === m.ctl[p.team] || mine2);
      const pin = mine2 ? co : mine ? h : this.ai(p, i); if (m.hoop === 'bb') pin.slide = false;
      this.stepPlayer(p, i, pin, st, !!mine);
    }
    /* تبديل اللاعب بزر التمرير عند عدم امتلاك الكرة */
    for (let team = 0; team < 2; team++) {
      const h = inputs[team]; if (!h) continue;
      const cur = m.p[m.ctl[team]];
      const teamHas = m.p[b.owner] && m.p[b.owner].team === team;
      const gkI = team*m.size, L = m.F.r - m.F.x;
      if (h.pass && !cur.prevSwitch && !teamHas && !m.restart) {
        /* ضغطتان سريعتان على التمرير والكرة قرب مرماك: تتحكم بالحارس وتخرجه */
        if (m.classic && m.t - m.pt[team] < 20 && !m.p[gkI].off && !m.p[gkI].stun && Math.abs(b.x - this.ownX(team)) < L*.38) { m.ctl[team] = gkI; FX.say('🧤 الحارس معك — اخرج للكرة', 70); }
        else m.ctl[team] = this.nearest(team, m.ctl[team]);
        m.pt[team] = m.t;
      }
      if (m.classic && m.ctl[team] === gkI && !m.restart && b.owner !== gkI && (teamHas || Math.abs(b.x - this.ownX(team)) > L*.44)) m.ctl[team] = this.nearest(team);
      for (const p of m.p) if (p.team === team) p.prevSwitch = h.pass;
    }
    this.collidePlayers();
    if (m.restart) this.stepRestart(); else this.stepBall(st);
    if (this.mode === 'nofloor' && !m.goalT && !m.freeze) this.stepNoFloor();
    if (!m.classic) this.stepItems();
    if (m.p[b.owner]) m.stats.poss[m.p[b.owner].team]++;
    this.stepClock();
  },
  stepClock(){
    const m = this.m;
    if (this.mode === 'sudden') {
      m.time -= 1/60;
      if (m.time <= 0) { FX.say('انتهى وقت الهجمة!'); emit('whistle', 0, 0, ''); this.nextRound(m.round % 2); }
      return;
    }
    if (this.opts.ch) {
      const c = this.opts.ch;
      m.time -= 1/60;
      if (m.time <= 0 || (c.goals && m.score[0] >= c.goals) || (c.long && m.longCount >= c.long) || (c.beats && m.beats >= c.beats)) this.finish();
      return;
    }
    if (!m.classic) {
      m.time -= 1/60;
      if (m.time <= 0) {
        if (m.score[0] === m.score[1] && !m.golden) { m.golden = true; m.time = 45; FX.say('الهدف الذهبي!', 120); emit('whistle', 0, 0, ''); }
        else this.finish();
      }
      return;
    }
    /* 90 دقيقة لعب مضغوطة في المدة المختارة */
    m.clock += 90 / ((this.opts.len || 6) * 60) / 60;
    const end = m.half * 45 + m.added;
    if (m.clock < end) return;
    if (m.ball.z > 2 || Math.hypot(m.ball.vx, m.ball.vy) > 4) return; // لا يصفر والتسديدة في الطريق
    emit('whistle', 0, 0, '');
    if (m.half === 1) {
      m.half = 2; m.clock = 45; m.flip = -1; m.added = Math.ceil(rand(1, 4));
      for (const p of m.p) p.stam = 1;
      this.call('half', 0); this.kickoff(1); m.freeze = 180; FX.say('الشوط الثاني — تبديل المرمى', 170);
      if (this.opts && this.opts.league && typeof Studio !== 'undefined') { this.pause(true); Studio.show(() => this.pause(false)); }
    } else this.finish();
  },
  nextRound(kick){
    const m = this.m; m.round++;
    m.speed = Math.min(1.5, 1 + (m.round-1)*.07); m.time = Math.max(6, 15 - (m.round-1));
    this.kickoff(kick);
  },
  nearest(team, except=-1){
    const m = this.m, b = m.ball;
    let best = -1, d = 1e9;
    for (let i = team*m.size + 1; i < (team+1)*m.size; i++) {
      if (i === except || m.p[i].stun || m.p[i].off) continue;
      const n = Math.hypot(m.p[i].x - (b.x + b.vx*14), m.p[i].y - (b.y + b.vy*14));
      if (n < d) { d = n; best = i; }
    }
    return best < 0 ? except : best;
  },
  autoSwitch(){
    const m = this.m, b = m.ball, own = m.p[b.owner];
    for (let team = 0; team < 2; team++) {
      if (own && own.team === team && own.role) m.ctl[team] = b.owner;
      else if (m.t % 30 === 0 && m.p[m.ctl[team]].role && !m.p[m.ctl[team]].charge && !m.restart) {
        const n = this.nearest(team), d = i => Math.hypot(m.p[i].x-b.x, m.p[i].y-b.y);
        if (n >= 0 && d(n) < d(m.ctl[team]) - 60) m.ctl[team] = n;
      }
    }
  },
  stepPlayer(p, i, inp, st, human){
    const m = this.m, b = m.ball, F = m.F, has = b.owner === i;
    if (p.off) return;
    if (p.foulCd > 0) p.foulCd--; if (p.at > 0 && --p.at === 0) p.act = 0;
    if (p.stun > 0) p.stun--; if (p.cd > 0) p.cd--; if (p.speed > 0) p.speed--; if (p.power > 0) p.power--;
    if (p.trick > 0 && --p.tt <= 0) p.trick = 0;
    if (p.kick > 0) p.kick--; if (p.comboT > 0 && --p.comboT === 0) p.combo = 0;
    /* قفز وسقوط بالجاذبية */
    if (p.jz > 0 || p.jv > 0) { p.jz += p.jv; p.jv -= .22; if (p.jz <= 0) { if (p.jv < -1.6) FX.burst(p.x, p.y+7, '#ffffff66', 4, 1); p.jz = 0; p.jv = 0; } }
    const moving = Math.hypot(inp.x, inp.y);
    /* اللياقة: الركض يستنزفها والوقوف يعيدها */
    const sprint = inp.sprint && moving > .3 && p.stam > .05;
    p.stam = clamp(p.stam + (sprint ? -.0045 : moving < .2 ? .004 : .0016) + (SAVE.powers && powerOf(p) === "جدار" ? .0012*powerStr(p) : 0), 0, 1);
    const rating = m.classic ? ((p.r || m.looks[p.team].r) - 80) / 250 : 0;
    const perk = p.team === 0 && this.opts.opp === 'bot' ? SAVE.village.academy*.02 : 0;
    const st0 = STADIUMS[m.stadium];
    let max = (p.role === 0 ? 2.15 : 1.6 + perk) * (1 + rating) * m.speed * (st0.spd || 1) * (p.speed ? 1.45 : 1);
    if (sprint) max *= 1.38;
    if (SAVE.powers && powerOf(p) === "سرعة") max *= 1 + .1*powerStr(p);
    if (p.stam < .2) max *= .82;
    if (!human && this.opts.opp === 'bot' && p.team !== this.side) max *= .8 + (this.opts.diff || 2)*.046;
    if (has) max *= .9;
    if (p.slide > 0) { p.slide--; p.vx *= .945; p.vy *= .945; if (p.slide % 4 === 0) FX.burst(p.x, p.y+6, m.classic ? '#3f7d3f' : '#ffcc33', 3, 1.5); }
    else if (p.stun > 0 || p.hold || (p.act && p.at > 0)) { const k = p.act === 1 ? .955 : p.act === 4 ? .93 : .86; p.vx *= k; p.vy *= k; }
    else {
      /* قصور ذاتي: تسارع تدريجي وتباطؤ عند تغيير الاتجاه */
      const tx = inp.x*max, ty = inp.y*max, turn = (tx*p.vx + ty*p.vy) < 0 ? .09 : moving > .2 ? .13 : .2;
      p.vx += (tx - p.vx) * turn * st.grip; p.vy += (ty - p.vy) * turn * st.grip;
      /* انزلاق القدم عند الانعطاف الحاد يثير الغبار */
      if (turn === .09 && Math.hypot(p.vx, p.vy) > 1.3 && m.t % 4 === 0) FX.burst(p.x, p.y+7, '#d8d2c0aa', 3, 1);
    }
    if (moving > .2 && !p.stun && !p.slide) { p.fx = inp.x/moving; p.fy = inp.y/moving; }
    p.x = clamp(p.x + p.vx, F.x-10, F.r+10); p.y = clamp(p.y + p.vy, F.y-8, F.b+8);
    if (p.act === 1 && m.classic) p.y = clamp(p.y, m.cy - m.gh - 6, m.cy + m.gh + 6);
    if (p.act === 4 && p.at > 0 && b.owner >= 0) { const o = m.p[b.owner]; if (o.team !== p.team && !o.off && Math.hypot(o.x-p.x, o.y-p.y) < 13) this.shoulderHit(p, i, o, b.owner); }
    const v = Math.hypot(p.vx, p.vy);
    p.frame += v * .1;
    if (sprint && m.t % 9 === 0) FX.burst(p.x - p.fx*6, p.y+7, '#ffffff66', 2, .6);
    if (p.stam < .35 && v < .6 && m.t % 40 === i % 40) FX.burst(p.x + p.fx*6, p.y-9, '#ffffff88', 3, .4); // لهاث
    if (m.restart && m.restart.taker !== i) return void (p.prev = {...inp});
    /* المهارات: ضغطة = حسب الاتجاه، ضغط مطول بلا اتجاه = تنطيط */
    if (has && !p.stun && !m.restart) {
      const rs = Math.hypot(inp.sx || 0, inp.sy || 0) > .4;
      if (inp.skill) p.skillT++;
      if (p.skillT === 16 && moving < .3 && !rs) this.doTrick(p, i, inp, 'juggle');
      else if (inp.skill && !p.prev.skill && (moving > .3 || rs)) this.doTrick(p, i, rs ? {...inp, x:inp.sx, y:inp.sy} : inp);
      else if (!inp.skill && p.skillT > 0 && p.skillT < 16 && moving <= .3 && !rs && !p.trick) this.doTrick(p, i, inp);
      if (!inp.skill) p.skillT = 0;
    } else p.skillT = 0;
    if (inp.slide && !p.prev.slide && !p.cd && !p.stun && !m.restart && !p.act) {
      if (has) this.doTrick(p, i, inp);
      else if (p.role === 0) this.dive(p, inp);
      else { p.slide = 24; p.cd = 65; p.vx = p.fx*3.9; p.vy = p.fy*3.9; p.stam = Math.max(0, p.stam-.1); emit('slide', p.x, p.y, '#cfd8c0', 0, 8); }
    }
    /* حركات بدون كرة: كتف (زر المهارة) وضربة طائرة أو مقصية (زر التسديد) */
    if (!has && p.role && !p.stun && !m.restart && !p.cd && !p.act) {
      if (inp.skill && !p.prev.skill) this.shoulder(p, inp);
      else if (inp.shoot && !p.prev.shoot) this.volley(p, i, inp);
    }
    if (has) {
      /* التسديد: شحن، ثم شحن خارق يقرّب الكاميرا */
      if (inp.shoot && !p.stun) {
        if (p.charge < 1) p.charge = Math.min(1, p.charge + 1/45);
        else if (human) {
          p.over = Math.min(1.6, p.over + 1/55); p.hold = 1;
          if (p.over > .2 && m.t % 5 === 0) FX.burst(p.x + rand(-8, 8), p.y + 6, BALLS[m.looks[p.team].ball].c, 3, 1.4);
          if (p.over >= 1.6) this.shoot(p, i, inp);
        }
      } else if (p.charge > 0) this.shoot(p, i, inp);
      /* التمرير: ضغطة = أرضية، مطولة = عالية */
      if (b.owner === i) {
        if (inp.pass) p.passT = (p.passT || 0) + 1;
        if ((!inp.pass && p.passT) || p.passT > 28) { this.pass(p, i, p.passT > 15, inp); p.passT = 0; }
      }
    } else { p.charge = p.over = p.hold = p.passT = 0; }
    p.prev = {x:inp.x, y:inp.y, shoot:inp.shoot, pass:inp.pass, slide:inp.slide, skill:inp.skill};
  },
  /* حركات التدبيل: 1 مقص 2 دبل 3 دوامة 4 إلاستيكو 5 سحبة 6 كوبري 7 تنطيط 8 خداع جسم 9 روليت 10 كعب 11 كاسة */
  doTrick(p, i, inp, forced){
    const m = this.m, b = m.ball, mag = Math.hypot(inp.x, inp.y);
    if (p.cd > 0 || (p.trick && p.tt > 8)) return;
    const along = mag > .3 ? (inp.x*p.fx + inp.y*p.fy)/mag : 0;
    const side = (p.fx*inp.y - p.fy*inp.x) >= 0 ? 1 : -1, nx = -p.fy*side, ny = p.fx*side;
    const front = m.p.find(q => q.team !== p.team && q.role && !q.stun && Math.hypot(q.x-p.x, q.y-p.y) < 34 && (q.x-p.x)*p.fx + (q.y-p.y)*p.fy > 8);
    let type, name, dur = 28, reach = 30, chance = .65;
    if (forced === 'juggle') { type = 7; name = 'تنطيط'; dur = 100; reach = 0; }
    else if (mag <= .3 && p.combo >= 2) { type = 10; name = 'كعب'; chance = .75; reach = 30; dur = 32; p.vx += p.fx*1.6; p.vy += p.fy*1.6; }
    else if (mag <= .3) { type = p.combo % 2 ? 8 : 1; name = type === 1 ? 'المقص' : 'خداع الجسم'; reach = 36; p.vx += p.fx*1.2; p.vy += p.fy*1.2; }
    else if (along > .6 && front && inp.sprint) { type = 11; name = 'كاسة'; chance = .75; reach = 34; dur = 30; p.vx += p.fx*3; p.vy += p.fy*3; }
    else if (along > .6 && front) { type = 6; name = 'كوبري'; chance = .8; reach = 0; }
    else if (along > .6) { type = 2; name = 'دبل'; b.z = 6; b.vz = 2.8; p.vx += p.fx*3.2; p.vy += p.fy*3.2; }
    else if (along < -.6) { type = 5; name = 'السحبة'; p.vx = -p.fx*2.6; p.vy = -p.fy*2.6; reach = 32; }
    else if (inp.sprint) { type = 4; name = 'إلاستيكو'; chance = .75; p.vx += nx*3 + p.fx*2; p.vy += ny*3 + p.fy*2; }
    else if (p.combo >= 2) { type = 9; name = 'روليت'; chance = .8; dur = 34; p.vx += nx*3.2 + p.fx; p.vy += ny*3.2 + p.fy; }
    else { type = 3; name = 'الدوامة'; p.vx += nx*3.4 + p.fx; p.vy += ny*3.4 + p.fy; }
    p.trick = type; p.tt = p.tdur = dur; p.cd = type === 7 ? 20 : 24; p.stam = Math.max(0, p.stam - .045);
    let beaten = false;
    if (type === 6) {
      if (Math.random() < chance) {
        /* الكرة تمر بين قدمي المدافع واللاعب ينطلق خلفها */
        beaten = true; front.stun = 34; this.release(i, p.fx*4.4, p.fy*4.4, 0, 0, ''); b.lock = 24; p.trick = 6; p.tt = p.tdur = dur; p.kick = 0;
        p.vx = p.fx*3 - p.fy*1.6; p.vy = p.fy*3 + p.fx*1.6;
      } else this.release(i, p.fx*2.4 + rand(-1, 1), p.fy*2.4 + rand(-1, 1), .5, 0, '');
    } else if (reach) for (const q of m.p) if (q.team !== p.team && q.role && !q.stun && Math.hypot(q.x-p.x, q.y-p.y) < reach && Math.random() < chance) { q.stun = 34; q.slide = 0; q.vx += p.fx*.5 - p.vx*.4; q.vy += p.fy*.5 - p.vy*.4; beaten = true; }
    p.combo = p.comboT ? p.combo + 1 : 1; p.comboT = 100;
    p.energy = Math.min(100, p.energy + (beaten ? 30 : 7) + p.combo*3);
    if (beaten) { if (p.team === this.side) m.beats = (m.beats || 0) + 1; this.call('skill', p.team); name += type === 6 ? '!' : ' · عدّاه!'; if (p.team === this.side || this.opts.opp === 'local') earn(3); }
    if (p.combo > 1) name += ` ×${p.combo}`;
    if (i === m.ctl[p.team] && (p.team === this.side || this.opts.opp !== 'bot')) FX.say(name, 45);
    emit('power', p.x, p.y, beaten ? '#c6ff00' : '#ffffff', beaten ? 3 : 0, beaten ? 18 : 5);
  },
  release(i, vx, vy, vz, spin, type){
    const b = this.m.ball;
    if (this.mode === 'nofloor') { vz = Math.max(vz, 3.7 + Math.min(2, Math.hypot(vx, vy)*.18)); this.m.nfRel = this.m.t; }
    Object.assign(b, {owner:-1, lock:14, last:i, vx, vy, vz, spin, type, top:vz > 1.8 ? -.7 : .5, knuckle:0});
    this.m.p[i].kick = 14; this.m.p[i].trick = 0;
    this.m.restart = null;
  },
  shoot(p, i, inp){
    const m = this.m, b = m.ball, c = p.charge, over = p.over, gx = this.oppX(p.team) + this.dir(p.team)*10;
    const dir = this.dir(p.team), rs = m.restart, fk = rs && rs.type === 'free' && rs.fk ? rs.fk : '', wall = fk ? rs.wall : null;
    let ax = p.fx, ay = p.fy;
    const dist = Math.hypot(gx - p.x, m.cy - p.y);
    if (ax*dir > .2 && dist < (m.classic ? 420 : 500)) {
      const ty = m.cy + clamp(inp.y, -1, 1) * (m.gh - 7), n = Math.hypot(gx-p.x, ty-p.y); ax = (gx-p.x)/n; ay = (ty-p.y)/n;
    }
    /* خطأ بسيط يزيد مع التعب والإفراط في الشحن */
    const err = (1 - p.stam)*.07 + (over > 1.2 ? .22 : .015), a = rand(-err, err);
    [ax, ay] = [ax*Math.cos(a) - ay*Math.sin(a), ax*Math.sin(a) + ay*Math.cos(a)];
    let v = (STADIUMS[m.stadium].pw || 1) * (3.4 + c*3.8 + Math.min(over, 1.2)*2.2) * (p.power ? 1.35 : 1) * m.speed * (m.classic ? 1.12 * (1 + ((p.r || 75) - 75)/450) : 1);
    /* القدرات الخارقة: كل ما ارتفع تقييم اللاعب كانت قدرته أقوى */
    const pw = SAVE.powers && typeof powerOf === 'function' ? powerOf(p) : '', pst = clamp(((p.r || 0) - 70) / 25, 0, 1);
    if (pw === 'صاروخ') v *= 1 + .18*pst;
    if (pw === 'برق' && c > .5) { v *= 1 + .12*pst; FX.burst(p.x, p.y, '#7dd3ff', 16, 5); SFX.play('power'); }
    let type = '';
    /* كاسة: لمسة خفيفة أمام حارس متقدم داخل المنطقة */
    const gkp = m.p[(1-p.team)*m.size];
    const chip = m.classic && !fk && !rs && c > 0 && c < .3 && dist < (m.size > 7 ? 120 : 90) && !gkp.off && Math.hypot(gkp.x-p.x, gkp.y-p.y) < 46 && ax*dir > .3;
    if (over > .35 || (c >= .98 && p.energy >= 100) || (!m.classic && c >= .98)) { type = m.looks[p.team].ball; p.energy = 0; if (type === 'speed') v *= 1.25; }
    let vz = over > 1.2 ? 4.2 : over > .35 ? 1.2 : c*c*2.1, spin = c > .25 ? clamp((ax*p.fy - ay*p.fx) * .08, -.045, .045) : 0;
    if (chip) { v = 2.2 + dist*.012; vz = 2.9 + dist*.004; spin = 0; FX.say('كاسة!', 55); }
    /* الحرة: ارتفاع يتجاوز الحائط والتفاف نحو المرمى */
    if (fk) { v = (fk === 'near' ? 3.6 + c*3.2 : 4.2 + c*3.6) * m.speed; vz = fk === 'near' ? 2.3 + c*.7 : 2.0 + c*.6; spin = (m.cy > p.y ? 1 : -1)*(dir > 0 ? 1 : -1)*(fk === 'near' ? .034 : .018)*(.5 + c*.5); FX.say(fk === 'near' ? 'حرة مباشرة!' : 'تسديدة بعيدة!', 50); }
    if (rs && (rs.type === 'penalty' || rs.fk)) m.cs = {t:110, team:p.team, x:p.x, y:p.y};
    if (rs && rs.type === 'penalty') m.pk = {t:m.t, d:3 + Math.floor(rand(0, 4))};
    if (rs && rs.type === 'penalty') spin = 0;
    if (m.hoop && !fk && !(rs && rs.type === 'penalty')) { const r = this.hoopShot(p, ax, ay, c, inp); if (r) { [ax, ay, v, vz, spin] = r; type = ''; } }
    this.release(i, ax*v, ay*v, vz, spin, type);
    if (over > .5 && Math.abs(spin) < .012) b.knuckle = 1;
    m.shot = {team:p.team, x:p.x, y:p.y};
    if (dist < (m.F.r - m.F.x)*.45 && c > .3) this.call('shot', p.team);
    /* الحائط يقفز أمام التسديدة */
    for (const q of m.p) if (q.team !== p.team && q.role && !q.off && !q.jz && !q.stun && Math.hypot(q.x-p.x, q.y-p.y) < 70 && Math.random() < (wall && wall.some(w => m.p[w.i] === q) ? .92 : .55)) { q.jv = 2.3; q.jz = .1; }
    p.charge = p.over = p.hold = 0; m.stats.shots[p.team]++; m.offside = null;
    emit(c > .65 ? 'hard' : 'kick', b.x, b.y, type ? BALLS[type].c : '#ffffff', over > .35 ? 8 : c > .65 ? 4 : 0, over > .35 ? 30 : 6);
  },
  pass(p, i, lofted, inp){
    const m = this.m, b = m.ball;
    let best = null, score = -1e9;
    for (const q of m.p) if (q.team === p.team && q !== p && !q.off) {
      const dx = q.x-p.x, dy = q.y-p.y, d = Math.hypot(dx, dy) || 1;
      const mg = SAVE.powers && powerOf(p) === "سحر" ? powerStr(p) : 0;
      const s = (dx*p.fx + dy*p.fy)/d*130 - Math.abs(d - (lofted ? 250 : 110))*.18 - (q.role ? 0 : 60) + mg*(dx*p.fx/d)*40;
      if (s > score) { score = s; best = q; }
    }
    let tx = best.x + best.vx*16 - p.x, ty = best.y + best.vy*16 - p.y;
    const d = Math.hypot(tx, ty) || 1;
    let v = clamp(d*.022 + 1.2, 2.6, 6.2), vz = 0;
    if (lofted) { vz = clamp(d*.012, 2, 4); v = clamp(d / (2*vz/.14) * 1.12, 1.8, 6.5); }
    if (m.classic && m.size > 5 && !m.restart) this.markOffside(p);
    this.release(i, tx/d*v, ty/d*v, vz, 0, '');
    if (best.role) m.ctl[p.team] = m.p.indexOf(best);
    p.charge = 0; emit('kick', b.x, b.y, '');
  },
  markOffside(p){
    const m = this.m, dir = this.dir(p.team), deep = q => q.x*dir;
    const line = m.p.filter(q => q.team !== p.team && !q.off).map(deep).sort((a, c) => c-a)[1];
    const limit = Math.max(line, m.ball.x*dir, m.cx*dir);
    this.flagUp(p.y);
    m.offside = {team:p.team, list:m.p.map((q, i) => q.team === p.team && q !== p && !q.off && deep(q) > limit + 6 ? i : -1).filter(i => i >= 0)};
  },
  ai(p, i){
    const m = this.m, b = m.ball, F = m.F, diff = p.team === this.side || this.opts.opp !== 'bot' ? 3 : (this.opts.diff || 2), out = NOINPUT();
    const dir = this.dir(p.team), own = this.ownX(p.team), gx = this.oppX(p.team), gh = m.gh;
    const go = (tx, ty, s=1) => { const dx = tx-p.x, dy = ty-p.y, d = Math.hypot(dx, dy); if (d > 6) { out.x = dx/d*s; out.y = dy/d*s; } };
    if (m.restart) {
      if (m.restart.taker === i) {
        const r = m.restart, t = r.t, k = p.rnd*7 % 1;
        out.x = dir;
        if (r.type === 'penalty') { out.y = (p.rnd > .5 ? 1 : -1)*(.6 + k*.4); out.shoot = t > 50 && t < 66 + p.rnd*16; }
        else if (r.fk) { out.y = (p.rnd > .5 ? 1 : -1)*(.5 + k*.4); out.shoot = t > 45 && t < 150 && p.charge < (r.fk === 'near' ? .5 + k*.3 : .78 + k*.2); }
        else {
          if (r.type === 'corner' || r.type === 'throw') { out.x = m.cx > p.x ? .5 : -.5; out.y = m.cy > p.y ? 1 : -1; }
          out.pass = t > 55 && t < (r.type === 'corner' || r.cross ? 75 : 60);
        }
        return out;
      }
      const h = this.home(p), r = m.restart, setPiece = r.type === 'free' && (r.fk || r.cross);
      if (r.wall && r.wall.some(w => w.i === i)) return out; // الحائط يثبت مكانه
      if (setPiece && p.team === r.team) { if (p.role) go(this.oppX(r.team) - dir*(36 + (p.role%4)*20), m.cy + ((p.role%5)-2)*(r.fk ? 20 : 26)); return out; }
      if (setPiece && p.team !== r.team) { if (p.role) go(own + dir*(28 + (p.role%3)*16), m.cy + ((p.role%5)-2)*20, .8); else go(own + dir*6, m.cy + clamp((r.y - m.cy)*.22, -gh*.45, gh*.45)); return out; }
      if (r.type === 'corner' && p.role && p.role > m.size/2 - 2) go(this.oppX(r.team) - this.dir(r.team)*(40 + (p.role%3)*22), m.cy + ((p.role%5)-2)*24);
      else if (p.team !== r.team && Math.hypot(p.x-r.x, p.y-r.y) < 55) go(p.x + (p.x-r.x), p.y + (p.y-r.y));
      else if (p.role) go(h.x + (r.x - m.cx)*.45, h.y + (r.y - m.cy)*.3, .8);
      return out;
    }
    const foes = m.p.filter(q => q.team !== p.team && !q.off);
    if (b.owner === i) {
      if (p.role === 0) { out.x = dir; out.pass = (m.t % 50) < 20; return out; }
      const dist = Math.abs(gx - p.x);
      const foe = foes.find(q => Math.hypot(q.x-p.x, q.y-p.y) < 30 && (q.x-p.x)*dir > -6);
      go(gx, clamp(p.y + (m.cy - p.y)*.5 + Math.sin(m.t/40 + i)*30, F.y+20, F.b-20));
      out.sprint = !foe && p.stam > .4 && diff > 1;
      if ((dist < 110 + diff*14 && Math.abs(p.y - m.cy) < 120) || p.charge > 0) {
        go(gx, m.cy + (Math.sin(i + (m.t/90|0)) > 0 ? gh*.7 : -gh*.7));
        out.shoot = p.charge < .35 + diff*.09;
      } else if (foe && diff > 2 && !p.cd && Math.random() < .012*diff) { out.skill = true; return out; }
      else if (foe && diff > 1 && m.t % 24 < 6 && m.p.some(q => q.team === p.team && q !== p && q.role && (q.x-p.x)*dir > -30)) out.pass = true;
      else if (foe) out.y = p.y < foe.y ? -1 : 1;
      return out;
    }
    if (p.role === 0) {
      /* الحارس يقفز للتسديدات المتجهة لمرماه */
      if (m.pk) {
        /* ركلة جزاء: يختار جهة بعد لحظة تردد، وقد يخطئ */
        if (b.owner >= 0 || m.t - m.pk.t > 70) m.pk = null;
        else if (!m.pk.done && m.t - m.pk.t >= m.pk.d && !p.cd && !p.act) {
          const real = Math.sign(b.vy) || 1; m.pk.done = 1;
          out.slide = true; out.y = Math.random() < .22 + diff*.1 ? real : -real; return out;
        }
      } else if (b.owner < 0 && !p.cd && !p.act && b.z < 40 && Math.abs(b.x - own) < 150) {
        const tow = -dir*b.vx, away = Math.abs(b.x - own);
        if (tow > 2.2 && away > 12 && away < 150) {
          const tt = away/tow;
          let yp = b.y + b.vy*tt + rand(-1, 1)*(32 - diff*6);
          if (Math.random() < .2 - diff*.035) yp = m.cy*2 - yp; // يخمّن الجهة الخطأ أحياناً
          const dy = yp - p.y;
          if (tt < 15 && Math.abs(b.y + b.vy*tt - m.cy) < gh + 12 && Math.abs(dy) > 8 && Math.abs(dy) < 74 && Math.random() < .35 + diff*.12) { out.slide = true; out.y = Math.sign(dy); return out; }
        }
      }
      if (m.pk && !m.pk.done) return out; // في الجزاء يثبت إلى أن يقرر القفز
      const boxX = m.classic ? 90 : 70, near = Math.abs(b.x - own) < boxX && Math.abs(b.y - m.cy) < boxX && b.owner < 0 && b.z < 20;
      if (near) { go(b.x, b.y); out.sprint = true; }
      else go(own + dir*14, clamp(b.y + b.vy*diff*2.5, m.cy-gh+8, m.cy+gh-8), .85 + diff*.03);
      return out;
    }
    const owner = m.p[b.owner], h = this.home(p);
    if (b.owner < 0 && b.z > 5 && b.z < 40 && !p.cd && Math.hypot(b.x-p.x, b.y-p.y) < 18 && Math.abs(gx - p.x) < 220 && Math.random() < .02*diff) { out.shoot = true; out.y = rand(-.7, .7); return out; }
    /* الأقرب فقط (واثنان في الملعب الكبير) يضغطان على الكرة */
    const d = q => Math.hypot(q.x-b.x, q.y-b.y);
    let closer = 0; for (const q of m.p) if (q.team === p.team && q !== p && q.role && !q.off && d(q) < d(p)) closer++;
    const chase = closer < (owner && owner.team === p.team ? 0 : m.size > 5 ? 2 : 1);
    if (chase || (!owner && closer === 0)) {
      go(b.x + b.vx*12, b.y + b.vy*12); out.sprint = d(p) > 40 && p.stam > .4 && diff > 2;
      if (owner && owner.team !== p.team && diff > 1 && d(p) < 26 && Math.random() < diff*.0015) out.slide = true;
    } else {
      const push = (owner && owner.team === p.team ? dir*(F.r-F.x)*.17 : -dir*(F.r-F.x)*.04) + dir*(F.r-F.x)*.1*(m.tac ? m.tac[p.team] : 0);
      go(clamp(h.x + (b.x - m.cx)*.6 + push, F.x+20, F.r-20), clamp(h.y + (b.y - m.cy)*.35, F.y+14, F.b-14), .85);
    }
    return out;
  },
  collidePlayers(){
    const m = this.m, n = m.p.length;
    for (let i = 0; i < n; i++) for (let j = i+1; j < n; j++) {
      const a = m.p[i], b = m.p[j], dx = b.x-a.x, dy = b.y-a.y;
      if (a.off || b.off) continue;
      if (dx > 12 || dx < -12 || dy > 12 || dy < -12) continue;
      const d = Math.hypot(dx, dy) || .1; if (d >= 12) continue;
      const nx = dx/d, ny = dy/d, push = (12-d)/2;
      a.x -= nx*push; a.y -= ny*push; b.x += nx*push; b.y += ny*push;
      /* تصادم كتف: تبادل الزخم */
      const rel = (b.vx-a.vx)*nx + (b.vy-a.vy)*ny;
      if (rel < 0) { const imp = rel*.6; a.vx += nx*imp; a.vy += ny*imp; b.vx -= nx*imp; b.vy -= ny*imp; }
      for (const [s, t, si, ti] of [[a,b,i,j],[b,a,j,i]]) if (s.slide > 0 && s.team !== t.team && !t.stun) {
        const owned = m.ball.owner === ti;
        t.stun = 42; t.charge = t.over = t.hold = t.trick = 0; t.vx += s.vx*.55; t.vy += s.vy*.55; t.jv = 2.1; t.jz = .1;
        emit('kick', t.x, t.y, '#ffcc33', 3);
        const fromBehind = s.fx*t.fx + s.fy*t.fy > .45;
        if (m.classic && !m.restart && m.goalT === 0 && (fromBehind ? Math.random() < .75 : !owned)) { this.foul(t, ti, s.team, si, {behind:fromBehind, speed:Math.hypot(s.vx, s.vy)}); return; }
        if (owned) this.release(si, s.vx*1.15, s.vy*1.15, .6, 0, '');
      }
      /* اصطدام قوي بحامل الكرة من الخلف يحتسب خطأ */
      if (m.classic && !m.restart && !m.goalT && !m.freeze) for (const [s, t, si, ti] of [[a,b,i,j],[b,a,j,i]]) {
        if (s.team === t.team || m.ball.owner !== ti || s.slide || s.stun || t.stun || s.foulCd) continue;
        const sp = Math.hypot(s.vx - t.vx, s.vy - t.vy), behind = (s.x - t.x)*t.fx + (s.y - t.y)*t.fy < -2;
        if (sp > 2.1 && behind && Math.random() < .09) { s.foulCd = 90; t.stun = 30; this.foul(t, ti, s.team, si, {behind:true, speed:sp}); return; }
      }
    }
  },
  inBox(x, y, defTeam){
    const m = this.m, depth = m.size > 7 ? 130 : 90, half = m.size > 7 ? 150 : 100;
    return Math.abs(x - this.ownX(defTeam)) < depth && Math.abs(y - m.cy) < half;
  },
  /* ================= الحكم والأخطاء والكروت ================= */
  foul(victim, vi, offTeam, oi, o={}){
    const m = this.m, off = m.p[oi], L = m.F.r - m.F.x;
    if (m.hoop === 'bb') return;
    if (m.rv && (m.rv.role === 'ref' || m.rv.role === 'both') && !o.resolved) return this.incident(victim, vi, offTeam, oi, o);
    m.stats.fouls[offTeam]++; emit('whistle', 0, 0, ''); if (m.ref) m.ref.whistle = 24;
    const box = o.force ? o.force.pen : this.inBox(victim.x, victim.y, offTeam), near = Math.abs(victim.x - this.oppX(victim.team)) < L*.22;
    /* الكرت: الخطأ من الخلف وبسرعة أخطر، وقرب المرمى أشد */
    let kind = 0;
    if (off) {
      const sp = o.speed || 0, risk = (o.behind ? .28 : .06) + (sp > 2.6 ? .12 : 0) + (box || near ? .06 : 0);
      if (o.behind && sp > 3.2 && (near || box) && off.role && Math.random() < .18) kind = 3; // حرمان من فرصة: أحمر مباشر
      else if (Math.random() < risk) kind = 1;
    }
    if (o.force) kind = o.force.kind;
    const cardTxt = kind && off ? this.giveCard(off, oi, kind) : '';
    let lead;
    if (box) {
      const x = this.ownX(offTeam) + this.dir(offTeam)*(m.size > 7 ? 90 : 62);
      this.setRestart('penalty', victim.team, x, m.cy, vi); lead = 'ضربة جزاء!'; this.call('penalty', victim.team);
    } else { this.setRestart('free', victim.team, victim.x, victim.y, vi); lead = 'خطأ'; this.call('foul', victim.team); }
    if (cardTxt) { m.freeze = Math.max(m.freeze, m.ref.cardT); FX.say(`${lead} · ${cardTxt}`, Math.max(100, m.ref.cardT)); }
    else FX.say(lead, box ? 100 : 70);
  },
  /* يعطي كرتاً للاعب ويعيد نصه. الحارس لا يُطرد */
  giveCard(p, i, kind){
    const m = this.m, r = m.ref, t = p.team, num = p.seed % 98 + 2;
    let card = kind === 3 ? 2 : 1, second = false;
    if (card === 1 && p.yc) { if (!p.role) return ''; card = 2; second = true; }
    if (card === 1 || second) { m.stats.cards[t][0]++; p.yc = 1; }
    if (card === 2) {
      m.stats.cards[t][1]++; p.off = 1; p.charge = p.over = p.hold = p.trick = p.slide = p.act = 0;
      if (m.ball.owner === i) m.ball.owner = -1;
      if (m.ctl[t] === i) m.ctl[t] = this.nearest(t, i);
    }
    if (r) { r.card = card; r.cardT = card === 2 ? 170 : 120; r.who = i; r.whistle = 24; }
    if (card === 2) { SFX.play('boom'); FX.shake = Math.max(FX.shake, 4); }
    this.call('foul', t);
    return card === 1 ? `كرت أصفر 🟨 رقم ${num}` : second ? `أصفر ثاني ← كرت أحمر 🟥 رقم ${num}` : `كرت أحمر 🟥 رقم ${num}`;
  },
  /* الحكم يتابع اللعب بعيداً عن الكرة، ويقترب من اللاعب عند الكرت، ويمشي المطرود خارج الملعب */
  stepRef(){
    const m = this.m, r = m.ref, b = m.ball, F = m.F, rs = m.restart;
    if (r.whistle > 0) r.whistle--;
    if (r.cardT > 0 && --r.cardT === 0) r.card = 0;
    const who = r.cardT > 0 && r.who >= 0 ? m.p[r.who] : null;
    if (m.rv && (m.rv.role === 'ref' || m.rv.role === 'both') && !m.hold) {
      const inp = this.paused ? NOINPUT() : readInput(0, true), sp = inp.sprint ? 2.5 : 1.6;
      r.vx += (inp.x*sp - r.vx)*.25; r.vy += (inp.y*sp - r.vy)*.25;
      r.x = clamp(r.x + r.vx, F.x - 8, F.r + 8); r.y = clamp(r.y + r.vy, F.y - 6, F.b + 6); r.frame += Math.hypot(r.vx, r.vy)*.1;
      if (Math.abs(r.vx) > .2) r.fx = r.vx < 0 ? -1 : 1; r.fy = Math.abs(r.vy) > .9 ? Math.sign(r.vy) : 0;
      this.refKeys(inp); this.stepLines(); this.pruneGhosts(); return this.stepSentOff();
    }
    this.stepLines(); this.pruneGhosts();
    let tx, ty;
    if (who) { tx = who.x + (r.x > who.x ? 20 : -20); ty = who.y; }
    else if (rs) { tx = rs.x + (rs.x > m.cx ? -30 : 30); ty = rs.y + (rs.y > m.cy ? -30 : 30); }
    else { tx = b.x - Math.sign(b.x - m.cx || 1)*34; ty = b.y + (b.y > m.cy ? -38 : 38); }
    tx = clamp(tx, F.x+10, F.r-10); ty = clamp(ty, F.y+4, F.b-4);
    const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy), sp = Math.min(1.7, d*.05);
    r.vx += ((d > 2 ? dx/d*sp : 0) - r.vx)*.12; r.vy += ((d > 2 ? dy/d*sp : 0) - r.vy)*.12;
    r.x += r.vx; r.y += r.vy; r.frame += Math.hypot(r.vx, r.vy)*.1;
    const face = who ? who.x - r.x : Math.abs(r.vx) > .2 ? r.vx : b.x - r.x;
    r.fx = face < 0 ? -1 : 1; r.fy = Math.abs(r.vy) > .9 ? Math.sign(r.vy) : 0;
    this.stepSentOff();
  },
  stepSentOff(){
    const m = this.m, F = m.F;
    /* المطرود والمستبدَل يمشون نحو خط التماس ثم يختفون */
    for (const q of m.p) if (q.off === 1) {
      const ty2 = q.y > m.cy ? F.b + 34 : F.y - 34, dy2 = ty2 - q.y;
      q.vx = 0; q.vy = Math.sign(dy2)*1.1; q.y += q.vy; q.frame += .11; q.fx = 0; q.fy = q.vy;
      if (Math.abs(dy2) < 3) { q.off = 2; q.x = -5000; }
    }
  },
  stepLines(){
    const m = this.m, b = m.ball; if (!m.lines) return;
    m.lines.forEach((l, k) => {
      const tx = clamp(b.x + (k ? -1 : 1)*22, m.F.x + 6, m.F.r - 6); l.vx += (clamp(tx - l.x, -1.5, 1.5) - l.vx)*.1; l.x += l.vx; l.frame += Math.abs(l.vx)*.1; l.fx = Math.abs(l.vx) > .15 ? (l.vx < 0 ? -1 : 1) : (b.x < l.x ? -1 : 1);
      if (l.flag > 0) l.flag--;
    });
    if (m.board && --m.board.t <= 0) m.board = null;
  },
  flagUp(y){ const m = this.m; if (!m.lines) return; const l = m.lines[y > m.cy ? 1 : 0]; l.flag = 110; },
  pruneGhosts(){ const m = this.m; while (m.p.length > m.size*2 && m.p[m.p.length-1].off === 2) m.p.pop(); },
  setRestart(type, team, x, y, taker, direct=true){
    if (['throw', 'corner', 'goalkick'].includes(type)) this.flagUp(y);
    const m = this.m, F = m.F, L = F.r - F.x;
    x = clamp(x, F.x+2, F.r-2); y = clamp(y, F.y+2, F.b-2);
    if (taker === undefined) {
      if (type === 'goalkick') taker = team*m.size;
      else { let d = 1e9; for (let i = team*m.size+1; i < (team+1)*m.size; i++) { if (m.p[i].off) continue; const n = Math.hypot(m.p[i].x-x, m.p[i].y-y); if (n < d) { d = n; taker = i; } } }
      if (taker === undefined) taker = team*m.size;
    }
    const p = m.p[taker];
    Object.assign(p, {x:clamp(x - (x > m.cx ? -6 : 6)*(type === 'corner' || type === 'throw' ? 1 : 0) - (type === 'corner' || type === 'throw' ? 0 : this.dir(team)*8), F.x-8, F.r+8), y, vx:0, vy:0, stun:0, slide:0, charge:0, over:0, hold:0, passT:0, rnd:Math.random(), act:0, at:0});
    p.fx = this.dir(team); p.fy = 0; p.prev = NOINPUT(); p.prev.pass = p.prev.shoot = true;
    Object.assign(m.ball, {x, y, z:0, vx:0, vy:0, vz:0, spin:0, type:'', owner:taker, lock:0});
    if (type === 'penalty') for (const q of m.p) if (q !== p && q.role && !q.off && Math.abs(q.x - this.oppX(team)) < 150) q.x = this.oppX(team) - this.dir(team)*(150 + q.role*3);
    if (type === 'penalty') { const gk = m.p[(1-team)*m.size]; gk.x = this.oppX(team) - this.dir(team)*6; gk.y = m.cy; gk.vx = gk.vy = 0; }
    m.ctl[team] = taker; m.offside = null;
    const r = m.restart = {type, team, x, y, taker, t:0};
    /* ضربة حرة مباشرة: قريبة (حائط وتسديدة ملتفة) أو بعيدة (تسديدة قوية)، وأبعد من ذلك عرضية أو تمريرة */
    if (type === 'free' && direct && m.classic) {
      const gd = Math.abs(x - this.oppX(team));
      r.fk = gd < L*.21 ? 'near' : gd < L*.36 ? 'far' : '';
      r.cross = !r.fk && gd < L*.6;
      if (r.fk) this.buildWall(r);
    }
    /* من يدافع من البشر يتحكم بالحارس في الجزاء والحرة القريبة */
    if (type === 'penalty' || r.fk === 'near') { const dt = 1 - team; if (this.humanInput(dt)) m.ctl[dt] = dt*m.size; }
    m.freeze = 25;
  },
  buildWall(r){
    const m = this.m, F = m.F, gx = this.oppX(r.team), big = m.size > 7, mid = m.size > 5, near = r.fk === 'near';
    const n = big ? (near ? 4 : 3) : mid ? (near ? 3 : 2) : (near ? 2 : 1);
    const dx = gx - r.x, dy = m.cy - r.y, d = Math.hypot(dx, dy) || 1, ux = dx/d, uy = dy/d;
    const cx = r.x + ux*44, cy = r.y + uy*44, def = 1 - r.team, cand = [];
    for (let i = def*m.size + 1; i < (def+1)*m.size; i++) if (!m.p[i].off) cand.push(i);
    cand.sort((a, c) => Math.hypot(m.p[a].x-cx, m.p[a].y-cy) - Math.hypot(m.p[c].x-cx, m.p[c].y-cy));
    r.wall = cand.slice(0, n).map((i, k) => ({i, x:clamp(cx - uy*(k - (n-1)/2)*11, F.x+2, F.r-2), y:clamp(cy + ux*(k - (n-1)/2)*11, F.y+2, F.b-2)}));
    r.wux = ux; r.wuy = uy;
  },
  stepRestart(){
    const m = this.m, r = m.restart, p = m.p[r.taker], wall = r.wall || [];
    r.t++;
    p.x = clamp(p.x, r.x-10, r.x+10); p.y = clamp(p.y, r.y-10, r.y+10); p.vx = p.vy = 0;
    m.ball.x = r.x; m.ball.y = r.y; m.ball.z = 0;
    for (const w of wall) { const q = m.p[w.i]; q.x = w.x; q.y = w.y; q.vx = q.vy = 0; q.fx = -r.wux; q.fy = -r.wuy; q.stun = 0; }
    for (const q of m.p) if (q.team !== r.team && !q.off && (q.role || r.type !== 'penalty') && !wall.some(w => m.p[w.i] === q)) {
      const dx = q.x-r.x, dy = q.y-r.y, d = Math.hypot(dx, dy) || 1;
      if (d < 40) { q.x = r.x + dx/d*40; q.y = r.y + dy/d*40; }
    }
    if (r.type === 'penalty') { const gk = m.p[(1-r.team)*m.size]; gk.x = this.oppX(r.team) - this.dir(r.team)*6; gk.y = clamp(gk.y, m.cy - m.gh - 4, m.cy + m.gh + 4); gk.vx = 0; }
    if (r.t > 420) this.pass(p, r.taker, r.type === 'corner' || r.type === 'goalkick' || !!r.cross, NOINPUT()); // لا يطول الانتظار
  },
  /* قفزة الحارس: زر الانزلاق (يمين/يسار حسب العصا) */
  dive(p, inp){
    const m = this.m, sy = Math.abs(inp.y) > .25 ? Math.sign(inp.y) : (m.ball.y > p.y ? 1 : -1);
    p.act = 1; p.at = p.ad = 22; p.cd = 80; p.jv = 2.2; p.jz = .1; p.vx = p.fx*.8; p.vy = sy*2.8; p.slide = 0; p.stam = Math.max(0, p.stam - .08);
    emit('slide', p.x, p.y, '#cfd8c0', 0, 8);
  },
  /* كتف: زر المهارة بدون كرة. دفعة قصيرة تسرق الكرة، ومن الخلف تكون خطأ */
  shoulder(p, inp){
    const mag = Math.hypot(inp.x, inp.y), ux = mag > .3 ? inp.x/mag : p.fx, uy = mag > .3 ? inp.y/mag : p.fy;
    p.act = 4; p.at = p.ad = 14; p.cd = 55; p.fx = ux; p.fy = uy; p.vx = ux*3.6; p.vy = uy*3.6; p.stam = Math.max(0, p.stam - .05);
    emit('slide', p.x, p.y, '#ffffff', 0, 4);
  },
  shoulderHit(p, i, o, oi){
    const m = this.m, sp = Math.hypot(p.vx, p.vy);
    p.at = 0; p.act = 0;
    const behind = (p.x - o.x)*o.fx + (p.y - o.y)*o.fy < -2;
    if (m.classic && behind && sp > 2.2 && Math.random() < .7) { o.stun = 34; this.foul(o, oi, p.team, i, {behind:true, speed:sp}); return; }
    emit('kick', o.x, o.y, '#ffffff', 3, 6);
    if (Math.random() < (behind ? .9 : .62)) { o.stun = 26; this.release(oi, p.vx*.9 + o.vx*.3, p.vy*.9 + o.vy*.3, .4, 0, ''); m.ball.lock = 10; }
    else { p.vx *= .3; p.vy *= .3; }
  },
  /* ضربة طائرة أو مقصية: زر التسديد والكرة في الهواء قربك */
  volley(p, i, inp){
    const m = this.m, b = m.ball, d = Math.hypot(b.x-p.x, b.y-p.y);
    if (b.owner >= 0 || d > 22 || b.z < 3 || b.z > 44 || (b.lock && b.last === i)) return;
    const bike = b.z > 13, dir = this.dir(p.team), gx = this.oppX(p.team) + dir*10;
    let ax = dir, ay = 0;
    if (Math.abs(gx - p.x) < 330) { const ty = m.cy + clamp(inp.y, -1, 1)*(m.gh - 8), n = Math.hypot(gx-p.x, ty-p.y) || 1; ax = (gx-p.x)/n; ay = (ty-p.y)/n; }
    const a = rand(-(bike ? .1 : .05), bike ? .1 : .05); [ax, ay] = [ax*Math.cos(a) - ay*Math.sin(a), ax*Math.sin(a) + ay*Math.cos(a)];
    const v = bike ? 6.6 : 5.8;
    p.act = bike ? 2 : 3; p.at = p.ad = 26; p.cd = 70; p.jv = bike ? 3.1 : 2; p.jz = .1; p.fx = dir; p.fy = 0;
    this.release(i, ax*v, ay*v, bike ? .9 : .5, 0, '');
    m.shot = {team:p.team, x:p.x, y:p.y}; m.stats.shots[p.team]++; m.offside = null;
    emit('hard', b.x, b.y, '#ffffff', 6, 18); FX.say(bike ? 'مقصية!' : 'ضربة طائرة!', 60); this.call('skill', p.team);
  },
  stepBall(st){
    const m = this.m, b = m.ball, F = m.F;
    if (b.lock > 0) b.lock--;
    if (b.owner >= 0) {
      const p = m.p[b.owner];
      if (p.stun) { b.owner = -1; return; }
      /* مراوغة: الكرة تسبق اللاعب بلمسات متتالية */
      const v = Math.hypot(p.vx, p.vy), touchOff = 8 + Math.max(0, Math.sin(p.frame*2.4))*v*2.2;
      const k = st.grip < 1 ? .16 : .38, q = p.trick ? 1 - p.tt/p.tdur : 0;
      let ox = p.fx*touchOff, oy = p.fy*touchOff*.8, z = b.z*.6;
      if (p.trick === 7) { ox = p.fx*7; oy = p.fy*3; z = Math.abs(Math.sin(q*9.42))*(q > .6 ? 24 : 13); if (p.tt % 16 === 0) SFX.play('kick'); }
      else if (p.trick === 2) z = Math.sin(q*3.14)*30;
      else if (p.trick === 9) { const a = q*12.56; ox = Math.cos(a)*10*p.fx - Math.sin(a)*10*p.fy; oy = Math.sin(a)*10*p.fx + Math.cos(a)*10*p.fy; }
      else if (p.trick === 10) { const s = Math.sin(q*3.14); ox = p.fx*(10 - 18*s); oy = p.fy*(10 - 18*s); z = s*20; }
      else if (p.trick === 11) { const s = Math.sin(q*3.14); ox = p.fx*(8 + 16*q); oy = p.fy*(8 + 16*q)*.8; z = s*28; }
      else if (p.trick === 3) { const a = q*6.28; ox = Math.cos(a)*9*p.fx - Math.sin(a)*9*p.fy; oy = Math.sin(a)*9*p.fx + Math.cos(a)*9*p.fy; }
      else if (p.trick === 4) { const s = Math.sin(q*9.42)*10; ox += -p.fy*s; oy += p.fx*s; }
      else if (p.trick === 5) { ox = p.fx*(10 - 17*Math.sin(q*3.14)); oy = p.fy*(10 - 17*Math.sin(q*3.14)); }
      b.x += (p.x + ox - b.x)*k; b.y += (p.y + 4 + oy - b.y)*k; b.vx = p.vx; b.vy = p.vy; b.z = z; b.vz = 0;
      p.energy = Math.min(100, p.energy + .22);
      this.checkLines();
      return;
    }
    /* قوة ماغنوس (الانحناء) */
    if (b.spin) { const c = Math.cos(b.spin), s = Math.sin(b.spin); [b.vx, b.vy] = [b.vx*c - b.vy*s, b.vx*s + b.vy*c]; b.spin *= b.z > 0 ? .985 : .95; }
    const speed = Math.hypot(b.vx, b.vy);
    if (b.type === 'magnet') {
      const gx = this.oppX(m.p[b.last].team) + this.dir(m.p[b.last].team)*8, dx = gx-b.x, dy = m.cy-b.y, d = Math.hypot(dx, dy) || 1;
      b.vx += dx/d*.2; b.vy += dy/d*.2;
    }
    if (st.wind) { const dirW = st.flip && Math.floor(m.t/st.flip)%2 ? -1 : 1, gust = st.flip ? 1 : .6 + Math.sin(m.t/90)*.7 + Math.sin(m.t/37)*.3; b.vx += dirW*st.wind*gust*(b.z > 0 ? .08 : .018); }
    if (m.stadium === 'roof') b.vy += Math.sin(m.t/200)*(b.z > 0 ? .02 : .006); // الرياح
    if (b.knuckle && b.z > 1) { const w = Math.sin(m.t*.55)*.22; b.vx += -b.vy*w*.12; b.vy += b.vx*w*.12; }
    b.x += b.vx; b.y += b.vy;
    /* الجاذبية والارتداد ومقاومة الهواء والعشب */
    b.z += b.vz; b.vz -= st.gravity || .14;
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -.9) { b.vz *= -Math.min(.93, .58*(st.bnc || 1)); const grab = .88 + (b.top || 0)*.13; b.vx *= grab; b.vy *= grab; b.top = (b.top || 0)*.4; b.spin *= .6; b.knuckle = 0; if (b.vz > 1.2) FX.burst(b.x, b.y+2, '#ffffff55', 4, .8); }
      else b.vz = 0;
    }
    const fr = b.z > 0 ? .995 : st.friction - (m.classic ? .002 : 0);
    b.vx *= fr; b.vy *= fr;
    if (b.type && speed > 1) FX.burst(b.x, b.y - b.z, BALLS[b.type].c, 2, .6);
    if (speed < 1.5) b.type = '';
    if (m.hoop && !m.goalT) this.hoopStep();
    this.checkLines();
    if (b.owner >= 0 || m.restart || m.goalT || m.freeze) return;
    /* التقاط الكرة أو صدها */
    for (let i = 0; i < m.p.length; i++) {
      const p = m.p[i];
      if (p.stun || p.off || (b.lock && i === b.last)) continue;
      const gk = p.role === 0, reach = (gk ? (m.pk ? 13.5 : m.classic ? 17 : 14) * (m.classic && p.r ? 1 + (p.r - 75)/400 : 1) : 9) + (p.act === 1 && p.at > 0 ? 4 : 0);
      if (b.z > (gk ? 26 : 17) + p.jz) continue;
      if (Math.hypot(b.x-p.x, b.y-p.y-3) > reach) continue;
      const v = Math.hypot(b.vx, b.vy);
      if (m.offside && m.offside.team === p.team && m.offside.list.includes(i)) {
        emit('whistle', 0, 0, ''); FX.say('تسلل', 80); this.call('offside', p.team); this.setRestart('free', 1-p.team, p.x, p.y, undefined, false); return;
      }
      m.offside = null;
      if ((b.type === 'fire' || b.type === 'heavy') && p.team !== m.p[b.last].team && v > 3) {
        p.stun = 45; p.vx = b.vx*.6; p.vy = b.vy*.6; emit('boom', p.x, p.y, BALLS[b.type].c, 6);
        if (gk) { b.vx *= .55; b.vy *= .55; b.vz = 1.5; b.type = ''; }
        b.lock = 8; b.last = i; return;
      }
      if (b.z > 9 && !gk) { // كرة رأسية
        p.jv = 2.4; p.jz = .1;
        const d = this.dir(p.team), inBox = Math.abs(p.x - this.oppX(p.team)) < 130;
        const tx = inBox ? this.oppX(p.team) - p.x : d*60, ty = inBox ? m.cy - p.y + rand(-25, 25) : p.fy*30, n = Math.hypot(tx, ty) || 1;
        this.release(i, tx/n*4, ty/n*4, inBox ? -.3 : 1.6, 0, ''); b.lock = 10; emit('kick', b.x, b.y, '#fff', 2, 6); return;
      }
      if (gk && m.shot && m.shot.team !== p.team && v > 2.5) { this.call('save', p.team); m.shot = null; }
      if (v > (gk ? 6.8 : 4.3)) {
        const nx = (b.x-p.x)/reach, ny = (b.y-p.y)/reach;
        if (gk) { p.jv = 2.2; p.jz = .1; p.vy += ny*3; }
        b.vx = -b.vx*.35 + nx*2 + rand(-1, 1); b.vy = b.vy*.35 + ny*3 + rand(-1.5, 1.5); b.vz = rand(.8, 2.4); b.lock = 10; b.last = i; b.type = ''; b.spin = 0;
        emit('kick', b.x, b.y, '#fff', gk ? 4 : 2, 8); return;
      }
      b.owner = i; b.type = ''; b.spin = 0; b.last = i; return;
    }
  },
  checkLines(){
    const m = this.m, b = m.ball, F = m.F, top = m.cy - m.gh, bot = m.cy + m.gh, BAR = 24;
    if (m.goalT) return;
    if (m.hoop) { if (b.x < F.x + 1) { b.x = F.x + 1; b.vx = Math.abs(b.vx)*.5; } if (b.x > F.r - 1) { b.x = F.r - 1; b.vx = -Math.abs(b.vx)*.5; } }
    /* القائمان */
    if (!m.hoop) for (const px of [F.x, F.r]) for (const py of [top, bot]) {
      const dx = b.x-px, dy = b.y-py, d = Math.hypot(dx, dy);
      if (b.z < BAR && d < 5 && d > 0) {
        const nx = dx/d, ny = dy/d, dot = b.vx*nx + b.vy*ny;
        if (dot < 0) { b.vx -= 1.75*dot*nx; b.vy -= 1.75*dot*ny; emit('post', px, py, '#fff', 6); if (Math.hypot(b.vx, b.vy) > 2.5) this.call('post', m.p[b.last].team); }
        b.x = px+nx*5; b.y = py+ny*5; return;
      }
    }
    const outX = b.x < F.x || b.x > F.r, outY = b.y < F.y || b.y > F.b;
    if (!outX && !outY) return;
    if (outX && b.y > top && b.y < bot) {
      if (b.z < BAR - 2) return this.goal(b.x < m.cx ? F.x : F.r);
      if (b.z < BAR + 4) { b.vx *= -.6; b.vz = Math.abs(b.vz)*.5; b.x = clamp(b.x, F.x+2, F.r-2); b.owner = -1; emit('post', b.x, b.y, '#fff', 8); FX.say('العارضة!', 50); this.call('post', m.p[b.last].team); return; }
    }
    if (!m.classic) { /* جدران في الأركيد */
      if (outY) { b.y = clamp(b.y, F.y, F.b); b.vy *= -.75; b.spin = 0; }
      if (outX) { b.x = clamp(b.x, F.x, F.r); b.vx *= -.75; b.spin = 0; }
      return;
    }
    const lastTeam = m.p[b.last].team;
    if (outX && m.shot && m.shot.team === lastTeam && Math.abs(b.y - m.cy) < m.gh*3) { this.call('miss', lastTeam); m.shot = null; }
    emit('whistle', 0, 0, '');
    if (outY && !outX) { FX.say('رمية تماس', 50); return this.setRestart('throw', 1-lastTeam, b.x, b.y); }
    const defender = this.ownX(0) === (b.x < m.cx ? F.x : F.r) ? 0 : 1;
    if (lastTeam === defender) {
      m.stats.corners[1-defender]++; this.call('corner', 1-defender); FX.say('ركلة ركنية', 60);
      this.setRestart('corner', 1-defender, this.ownX(defender), b.y < m.cy ? F.y : F.b);
    } else { FX.say('ركلة مرمى', 50); this.setRestart('goalkick', defender, this.ownX(defender) + this.dir(defender)*40, m.cy); }
  },
  goal(lineX){
    const m = this.m, b = m.ball, scoredOn = this.ownX(0) === lineX ? 0 : 1, team = 1 - scoredOn;
    if (m.hoop === 'bb') FX.say((b.sd || 0) > HOOP3 ? '🏀 ثلاثية!' : '🏀 نقطتين!', 110); let gx2 = 0; if (STADIUMS[m.stadium].ghost && b.gx && b.gx.team === team && m.t - b.gx.t < 160) { gx2 = 1; FX.say('👻 هدف الشبح × ٢', 140); if (m.gx) m.gx.amb = []; }
    b.gx = null;
    m.score[team] += (m.hoop === 'bb' ? 2 + ((b.sd || 0) > HOOP3 ? 1 : 0) : this.mode === 'nofloor' ? 2 : 1) + gx2; m.net[lineX < m.cx ? 0 : 1] = 9; m.restart = null; m.offside = null;
    m.scorer = m.p[b.last].team === team ? b.last : team*m.size + m.size - 1;
    { const sp = m.p[m.scorer], lx = m.looks[sp.team].lu; if (lx && lx.st[sp.role]) lx.st[sp.role].g = (lx.st[sp.role].g || 0) + 1; }
    m.goalT = 170; m.conceded = scoredOn; m.cele = m.p[m.scorer].ce !== undefined ? m.p[m.scorer].ce : Math.floor(rand(0, 3));
    if (STADIUMS[m.stadium].dance) { m.dno = Math.floor(rand(0, 6)); FX.say(`💃 ${DANCE_NAMES[DANCES[m.dno]]} · وبكاء الخصم`, 130); }
    if (m.p[m.scorer].nm && m.classic) FX.say(`${m.p[m.scorer].nm} · ${CELE_NAMES[m.cele]}`, 110);
    /* هدف من بعيد؟ المسافة بالأمتار (طول الملعب 105) */
    const s = m.shot, dist = s && s.team === team && m.p[b.last].team === team ? Math.hypot(s.x - lineX, s.y - m.cy) : 0;
    m.long = dist > (m.F.r - m.F.x)*(m.classic ? .25 : .38) ? Math.round(dist/(m.F.r - m.F.x)*(m.classic ? 105 : 60)) : 0;
    m.shot = null; if (m.long && team === this.side) m.longCount = (m.longCount || 0) + 1;
    this.call(m.long ? 'longgoal' : 'goal', team);
    b.owner = -1; b.vx *= .25; b.vy *= .25;
    emit('goal', lineX, b.y, teamColor(m.looks[team].kit), 9, 70);
    FX.say('هـــدف!', 130);
    if (team === this.side && this.opts.opp !== 'local') { SAVE.stats.goals++; progress('goals'); }
  },
  celebrate(){
    const m = this.m, b = m.ball, s = m.p[m.scorer];
    m.goalT--;
    b.x += b.vx; b.y += b.vy; b.vx *= .94; b.vy *= .9;
    /* الشبكة تمتص الكرة */
    const deep = b.x < m.F.x ? m.F.x - b.x : b.x - m.F.r;
    if (deep > 14) { b.x = b.x < m.F.x ? m.F.x-14 : m.F.r+14; if (Math.abs(b.vx) > .3) m.net[b.x < m.cx ? 0 : 1] = 7; b.vx *= -.18; b.vy *= .5; }
    b.vz -= .14; b.z += b.vz; if (b.z < 0) { b.z = 0; b.vz *= -.45; }
    for (const p of m.p) {
      p.slide = p.stun = p.charge = p.over = p.hold = p.trick = p.kick = p.jz = p.jv = 0;
      let tx = p.x, ty = p.y;
      if (p === s) { tx = m.cx + (s.x > m.cx ? 1 : -1)*(m.F.r-m.cx)*.75; ty = m.F.b - 30; }
      else if (p.team === s.team && p.role) { tx = s.x - 14 + (p.role%4)*9; ty = s.y - 12 + (p.role%3)*12; }
      if (STADIUMS[m.stadium].dance) { p.vx = p.vy = 0; continue; }
      const dx = tx-p.x, dy = ty-p.y, d = Math.hypot(dx, dy);
      p.vx = d > 8 ? dx/d*1.7 : 0; p.vy = d > 8 ? dy/d*1.7 : 0; p.x += p.vx; p.y += p.vy; p.frame += Math.hypot(p.vx, p.vy)*.1;
      if (d > 8) { p.fx = dx/d; p.fy = dy/d; }
    }
    if (m.t % 6 === 0) FX.burst(s.x + rand(-30, 30), s.y - 30, pick(['#ffcc33','#3dffe0','#ff5a6a','#fff']), 5, 2);
    if (m.goalT) return;
    const team = 1 - m.conceded;
    if (this.mode === 'sudden') { if (m.score[team] >= 3) this.finish(); else this.nextRound(m.conceded); }
    else if (m.golden) this.finish();
    else this.kickoff(m.conceded);
  },
  stepItems(){
    const m = this.m, b = m.ball, F = m.F;
    if (--m.crateT <= 0) { m.crateT = 420; if (m.crates.length < 2) m.crates.push({x:rand(90, 390), y:rand(50, 235), k:pick(Object.keys(CRATES))}); }
    m.crates = m.crates.filter(c => {
      const p = m.p.find(q => q.role && Math.hypot(q.x-c.x, q.y-c.y) < 13);
      if (!p) return true;
      if (c.k === 'speed') p.speed = 360;
      if (c.k === 'power') p.power = 480;
      if (c.k === 'wall') m.walls.push({x:this.dir(p.team) > 0 ? F.x+18 : F.r-24, y:m.cy-26, w:6, h:52, life:360});
      if (c.k === 'freeze') for (const q of m.p) if (q.team !== p.team) q.stun = 90;
      p.energy = 100; p.stam = 1; FX.say(CRATES[c.k][2], 60); emit('power', c.x, c.y, CRATES[c.k][1]);
      return false;
    });
    m.walls = m.walls.filter(w => --w.life > 0);
    const bounce = r => {
      if (b.owner >= 0 || b.z > 20 || b.x < r.x-3 || b.x > r.x+r.w+3 || b.y < r.y-3 || b.y > r.y+r.h+3) return false;
      const left = b.x-(r.x-3), right = r.x+r.w+3-b.x, top = b.y-(r.y-3), bot = r.y+r.h+3-b.y, n = Math.min(left, right, top, bot);
      if (n === left) { b.x = r.x-3; b.vx = -Math.abs(b.vx)*.8; } else if (n === right) { b.x = r.x+r.w+3; b.vx = Math.abs(b.vx)*.8; }
      else if (n === top) { b.y = r.y-3; b.vy = -Math.abs(b.vy)*.8; } else { b.y = r.y+r.h+3; b.vy = Math.abs(b.vy)*.8; }
      return true;
    };
    for (const w of m.walls) if (b.type !== 'fire' && bounce(w)) emit('post', b.x, b.y, '#c97b4a', 2, 6);
    if (this.mode !== 'chaos') return;
    for (const bl of m.blocks) {
      if (bl.hp <= 0) continue;
      if (b.owner < 0 && b.type === 'fire' && Math.abs(b.x-bl.x-4) < 8 && Math.abs(b.y-bl.y-7) < 10) { bl.hp = 0; emit('boom', b.x, b.y, '#c97b4a', 5, 20); }
      else if (bounce(bl)) { bl.hp -= Math.hypot(b.vx, b.vy) > 3 ? 2 : 1; emit(bl.hp <= 0 ? 'boom' : 'post', b.x, b.y, '#c97b4a', bl.hp <= 0 ? 4 : 2); }
    }
    if (m.t % 1500 === 0) this.buildBlocks();
    for (const r of RAMPS) if (b.owner < 0 && b.z < 4 && Math.abs(b.x-r.x) < r.w/2 && Math.abs(b.y-r.y) < 14) { b.vy += r.dy*.16; if (Math.abs(b.vx) > 2.5) b.vz = 2; }
    if (--m.cannonT <= 0) {
      m.cannonT = rand(100, 190);
      const x = pick([m.cx-80, m.cx, m.cx+80]), y = Math.random() < .5 ? F.y : F.b, dx = b.x-x, dy = b.y-y, d = Math.hypot(dx, dy) || 1;
      m.shells.push({x, y, vx:dx/d*2.6, vy:dy/d*2.6, life:140}); emit('boom', x, y, '#ff8a3d', 3);
    }
    m.shells = m.shells.filter(s => {
      s.x += s.vx; s.y += s.vy; s.life--;
      const hitBall = b.z < 20 && Math.hypot(s.x-b.x, s.y-b.y) < 9, hit = m.p.find(p => Math.hypot(s.x-p.x, s.y-p.y) < 9);
      if (hitBall) { b.owner = -1; b.lock = 8; b.vx = s.vx*1.7; b.vy = s.vy*1.7; b.vz = 2; }
      if (hit) { hit.stun = 45; hit.charge = hit.over = hit.hold = 0; hit.vx = s.vx; hit.vy = s.vy; if (m.p[b.owner] === hit) b.owner = -1; }
      if (hit || hitBall) { emit('boom', s.x, s.y, '#ff8a3d', 7, 22); return false; }
      return s.life > 0;
    });
  },

  /* ================= الكاميرا والرسم ================= */
  updateCamera(){
    const m = this.m, b = m.ball, c = this.cam, F = m.F, focus = !this.replay && this.focusPlayer();
    const pw = F.r - F.x, ph = F.b - F.y;
    /* المنظر الكامل يترك مساحة فوق الملعب لتظهر خلفية المكان */
    const extra = m.classic ? 230 : 150, mid = m.cy - (extra - 90)*.55;
    const fit = Math.min(VW/(pw + 80), VH/(ph + extra));
    let tx = m.cx, ty = mid, tz = fit;
    if (m.classic && SAVE.cam !== 'full') {
      const span = (SAVE.cam === 'near' ? 470 : m.size === 5 ? 620 : 800) * Math.min(1, VW/VH*1.5);
      tz = Math.max(fit, VW/span); tx = b.x + b.vx*14; ty = b.y + b.vy*10;
    } else if (!m.classic && SAVE.cam === 'near') { tz = fit*1.45; tx = b.x; ty = b.y; }
    if (!this.replay && m.classic && m.pend && m.p[m.pend.vi] && !m.goalT) {
      /* كاميرا الاحتكاك: قريبة على اللاعب المتضرر، مثل تقطيعة الفاول في الكرة الحديثة */
      const v = m.p[m.pend.vi], o = m.p[m.pend.oi];
      tx = o ? (v.x + o.x)/2 : v.x; ty = o ? (v.y + o.y)/2 - 10 : v.y - 10;
    }
    const rr = m.restart, cs = !this.replay && m.classic && (rr && (rr.type === 'penalty' || rr.fk) ? {team:rr.team, x:rr.x, y:rr.y} : m.cs);
    if (cs && !m.goalT) {
      /* كاميرا الجزاء والحرة: قريبة وخلف الكرة باتجاه المرمى */
      const gx = this.oppX(cs.team), dist = Math.abs(gx - cs.x), dr = this.dir(cs.team);
      tz = clamp(VW/(dist + 420), 1.1, 1.35); tx = cs.x + dr*Math.min(dist*.5, VW/tz*.3); ty = (cs.y + m.cy)/2 - 8;
    }
    if (this.replay) { tz = VW/(m.classic ? 440 : 360); tx = b.x; ty = b.y - 10 + (this.replay.var ? 55 : 0); }
    else if (focus && !(cs && !m.goalT)) { const k = Math.min(1, focus.over); tz = (m.classic ? 1.6 : 1.3) + k*1.2; tx = focus.x + focus.fx*18; ty = focus.y - 4; }
    else if (m.goalT && m.goalT < 130) { const s = m.p[m.scorer]; tz = 2.1; tx = s.x; ty = s.y; }
    const ease = c.snap ? 1 : focus ? .09 : .07, pan = c.snap ? 1 : ease*1.4; c.snap = false;
    c.z += (tz - c.z)*ease; c.x += (tx - c.x)*pan; c.y += (ty - c.y)*pan;
    const hw = VW/2/c.z, hh = VH/2/c.z, pad = 44;
    const lim = (v, mid, lo, hi) => lo > hi ? mid : clamp(v, lo, hi);
    return {x:lim(c.x, m.cx, F.x - pad + hw, F.r + pad - hw), y:lim(c.y, mid, F.y - pad - 70 + hh, F.b + pad - hh), z:c.z};
  },
  /* الحكم: لباس أسود بشريط أخضر، يرفع الكرت ويصفّر */
  drawRef(m){
    const r = m.ref, v = Math.hypot(r.vx, r.vy), card = r.cardT > 0 ? r.card : 0, face = r.fx;
    ctx.save(); ctx.translate(r.x, r.y + 8); ctx.rotate(clamp(r.vx*.05, -.18, .18));
    drawChar(ctx, 0, -8, 'classic', REFKIT, r.frame, face, false, {seed:7, mood:card ? 'focus' : v > 1.2 ? 'run' : 'calm', t:m.t, fy:r.fy, moving:v > .25, pose:card ? 'card' : '', pk:0});
    ctx.restore();
    if (card) {
      const cx = r.x + face*3.5, cy = r.y - 31 + Math.sin(m.t/5)*.6;
      ctx.fillStyle = card === 2 ? '#e11d2e' : '#ffd400'; ctx.strokeStyle = '#000'; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.rect(cx - 3, cy - 5, 6, 9); ctx.fill(); ctx.stroke();
    }
    if (r.whistle > 0) { ctx.fillStyle = '#ffffffcc'; ctx.beginPath(); ctx.arc(r.x + face*6, r.y - 17, 1.2 + (24 - r.whistle)*.12, 0, 7); ctx.fill(); }
  },
  /* أي لاعب يرقص أو يبكي الآن؟ (هدف في الديسكو، أو نهاية المباراة في كل الملاعب) */
  danceFor(m, p, i){
    this.dnT = (this.dnT || 0) + (i === 0 ? .5 : 0);
    if (p.off) return '';
    if (this.over && m.endCele) { const w = m.endCele.win; if (w < 0) return ''; return p.team === w ? DANCES[(i + m.endCele.k)%6] : 'cry'; }
    if (m.goalT > 0 && STADIUMS[m.stadium].dance) return p.team !== m.conceded ? DANCES[(i + (m.dno || 0))%6] : 'cry';
    return '';
  },
  drawOfficials(m){
    const kit = {a:'#ffcc33', b:'#15151d', gk:'#ffcc33'};
    for (const l of m.lines) {
      ctx.save(); ctx.translate(l.x, l.y + 8);
      drawChar(ctx, 0, -8, 'classic', kit, l.frame, l.fx || 1, false, {seed:13, mood:'calm', t:m.t, fy:0, moving:Math.abs(l.vx) > .2, pose:'', pk:0});
      ctx.restore();
      const up = l.flag > 0, fx = l.x + (l.fx || 1)*5, fy = up ? l.y - 34 : l.y - 8;
      ctx.strokeStyle = '#222'; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(l.x + (l.fx || 1)*3, l.y - 6); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = '#ffd400'; ctx.fillRect(fx - (l.fx < 0 ? 6 : 0), fy - 5, 6, 5); ctx.fillStyle = '#e11d2e'; ctx.fillRect(fx - (l.fx < 0 ? 6 : 0), fy - 5, 3, 2.5);
    }
    /* الحكم الرابع ولوحة التبديلات */
    const x = m.cx + 70, y = m.F.b + 15;
    ctx.save(); ctx.translate(x, y + 8); drawChar(ctx, 0, -8, 'classic', {a:'#2a2f3d', b:'#ffcc33', gk:'#2a2f3d'}, 0, -1, false, {seed:21, mood:'calm', t:m.t, fy:0, moving:false, pose:'', pk:0}); ctx.restore();
    if (m.board) {
      const bd = m.board, k = Math.min(1, (420 - bd.t)/14, bd.t/14), bx = x - 18, by = y - 56;
      ctx.save(); ctx.globalAlpha = Math.max(0, k); ctx.fillStyle = '#0a0a0a'; ctx.fillRect(bx, by, 36, 26); ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, 36, 26);
      ctx.font = '700 11px Tahoma,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff4d5e'; ctx.fillText('▼' + bd.out, bx + 18, by + 11); ctx.fillStyle = '#43e07a'; ctx.fillText('▲' + bd.inn, bx + 18, by + 23); ctx.restore();
    }
  },
  drawMatch(sx, sy){
    const m = this.m, b = m.ball, cam = this.updateCamera();
    ctx.fillStyle = STADIUMS[m.stadium].out || (m.stadium === 'desert' ? '#7b5328' : m.stadium === 'ice' ? '#27485e' : '#191b24'); ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(VW/2 + sx, VH/2 + sy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    drawPitch(m);
    if (this.mode === 'chaos') {
      for (const r of RAMPS) { ctx.fillStyle = '#0004'; ctx.fillRect(r.x-r.w/2, r.y-14, r.w, 28); ctx.fillStyle = '#ffcc33'; for (let i = -18; i <= 18; i += 18) for (let j = 0; j < 4; j++) ctx.fillRect(r.x+i-j, r.y + r.dy*(6-j*3), j*2+1, 2); }
      for (const bl of m.blocks) if (bl.hp > 0) { ctx.fillStyle = '#0005'; ctx.fillRect(bl.x+3, bl.y+4, bl.w, bl.h); ctx.fillStyle = bl.hp > 1 ? '#c97b4a' : '#8d5635'; ctx.fillRect(bl.x, bl.y, bl.w, bl.h); ctx.fillStyle = '#fff3'; ctx.fillRect(bl.x, bl.y, bl.w, 2); }
      for (const x of [m.cx-80, m.cx, m.cx+80]) for (const y of [m.F.y-8, m.F.b]) { ctx.fillStyle = '#20232e'; ctx.fillRect(x-7, y, 14, 8); ctx.fillStyle = '#ff8a3d'; ctx.fillRect(x-2, y+2, 4, 4); }
    }
    for (const c of m.crates) { const bob = Math.sin(m.t/15 + c.x)*2; ctx.fillStyle = '#0005'; ctx.fillRect(c.x-7, c.y+7, 14, 3); ctx.fillStyle = CRATES[c.k][1]; ctx.fillRect(c.x-8, c.y-8+bob, 16, 16); ctx.fillStyle = '#0008'; ctx.fillRect(c.x-6, c.y-6+bob, 12, 12); text(CRATES[c.k][0], c.x, c.y+4+bob, 10, '#fff'); }
    for (const w of m.walls) { ctx.fillStyle = '#c97b4a'; ctx.fillRect(w.x, w.y, w.w, w.h); ctx.fillStyle = '#0005'; for (let y = w.y+6; y < w.y+w.h; y += 8) ctx.fillRect(w.x, y, w.w, 1); }
    const order = m.p.map((p, i) => i).filter(i => m.p[i].off !== 2), ref = m.ref && !this.replay ? m.p.length : -1;
    if (ref >= 0) order.push(ref);
    const yy = i => i === ref ? m.ref.y : m.p[i].y;
    order.sort((a, c) => yy(a) - yy(c));
    let ballDrawn = false;
    const ball = () => { if (!ballDrawn) { ballDrawn = true; drawBall(b.x, b.y, m.hoop ? 'basket' : STADIUMS[m.stadium].ballkind || b.type, m.t * (Math.hypot(b.vx, b.vy) > .2 ? 1 : 0), b.z); } };
    for (const i of order) {
      if (i === ref) { if (m.ref.y + 4 > b.y && b.z < 14) ball(); this.drawRef(m); continue; }
      const p = m.p[i], lk = m.looks[p.team];
      if (p.y + 4 > b.y && b.z < 14) ball();
      const human = i === m.ctl[p.team] && (this.opts.opp === 'local' || p.team === this.side);
      const mineRing = human ? (p.team ? '#ff5a6a' : '#ffcc33') : (this.opts.opp === 'coop' && i === m.ctl2 && p.team === 0 ? '#4ad7ff' : '');
      if (human && p.nm) { ctx.font = '700 6px Cairo,Tahoma,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 1.6; ctx.strokeStyle = '#000'; ctx.fillStyle = mineRing; const lb = p.nm.split(' ')[1] || p.nm; ctx.strokeText(lb, p.x, p.y - 32); ctx.fillText(lb, p.x, p.y - 32); }
      if (mineRing) { ctx.strokeStyle = mineRing; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.x, p.y+7, 10, 4, 0, 0, 7); ctx.stroke(); }
      if (p.over) { ctx.fillStyle = BALLS[lk.ball].c + '44'; ctx.beginPath(); ctx.arc(p.x, p.y-4, 16 + Math.sin(m.t/3)*3, 0, 7); ctx.fill(); }
      const scoring = m.goalT && p.team !== m.conceded; let cele = scoring ? Math.abs(Math.sin(m.t/8 + i))*7 : 0;
      const ck = m.goalT && i === m.scorer ? 170 - m.goalT : 0, kneel = m.cele === 2 && ck > 70, flipU = m.cele === 1 && ck > 15 && ck < 65 ? (ck - 15)/50 : -1;
      const v = Math.hypot(p.vx, p.vy), down = p.stun > 14 || p.slide || kneel;
      const mood = m.goalT ? (scoring ? 'happy' : 'sad') : p.off ? 'sad' : p.stun ? 'hurt' : p.charge || p.trick ? 'focus' : p.stam < .35 ? 'tired' : v > 1.9 ? 'sprint' : v > .5 ? 'run' : 'calm';
      const POSES = ['', 'stepover', 'rainbow', 'spin', 'elastico', 'drag', 'nutmeg', 'juggle', 'feint', 'spin', 'drag', 'rainbow'], ACTS = ['', 'dive', 'bike', 'volley', 'shoulder'];
      let pose = '', pk = 0, turn = 1;
      if (p.act && p.at > 0) { pose = ACTS[p.act]; pk = 1 - p.at/p.ad; }
      else if (p.trick) { pose = POSES[p.trick]; pk = 1 - p.tt/p.tdur; if (p.trick === 7) pk = (pk*3) % 1; if (p.trick === 3 || p.trick === 9) turn = Math.cos(pk*6.28) < 0 ? -1 : 1; }
      else if (p.kick) { pose = 'kick'; pk = 1 - p.kick/14; }
      else if (p.jz > 1) pose = 'jump';
      const face = (p.fx < 0 ? -1 : 1)*turn, look = {seed:p.seed, mood, t:m.t};
      if (p.jz > 0) { ctx.fillStyle = '#0005'; ctx.beginPath(); ctx.ellipse(p.x, p.y+8, 7, 2.4, 0, 0, 7); ctx.fill(); }
      if (down) { ctx.save(); ctx.translate(p.x, p.y - p.jz); ctx.rotate((p.fx < 0 ? 1 : -1)*(p.slide || kneel ? 1.05 : Math.min(1.45, (42 - p.stun)*.22 + .5))); drawChar(ctx, 0, 0, lk.style, lk.kit, 0, p.fx < 0 ? -1 : 1, p.role === 0, look); ctx.restore(); }
      else {
        /* ميلان الجسم مع السرعة حول القدمين */
        if (flipU >= 0) cele += Math.sin(flipU*3.14)*14;
        if (m.cele === 4 && ck > 10) cele += Math.abs(Math.sin(ck/7))*15;
        const celeRot = ck > 10 ? (m.cele === 3 ? ck/9*(face > 0 ? -1 : 1) : m.cele === 5 ? Math.sin(ck/5)*.4 : 0) : 0;
        const rot = flipU >= 0 ? flipU*6.283*(face > 0 ? -1 : 1) : celeRot ? celeRot : p.act === 2 ? -face*Math.sin(pk*3.14)*1.05 : clamp(p.vx*.06, -.22, .22);
        ctx.save(); ctx.translate(p.x, p.y + 8 - cele - p.jz); ctx.rotate(rot);
        const dnm = this.danceFor(m, p, i);
        if (dnm) { look.dn = dnm; look.dt = this.dnT; look.mood = dnm === 'cry' ? 'sad' : 'happy'; }
        drawChar(ctx, 0, -8, lk.style, lk.kit, p.frame, face, p.role === 0, {...look, fy:p.fy, moving:!dnm && v > .25, tired:p.stam < .4, pose, pk});
        ctx.restore();
      }
      if (mineRing && p.energy >= 100) { ctx.strokeStyle = '#c6ff00'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(p.x, p.y+7, 13 + Math.sin(m.t/5)*1.5, 5.5, 0, 0, 7); ctx.stroke(); }
      if (mineRing) {
        ctx.fillStyle = mineRing; ctx.beginPath(); ctx.moveTo(p.x-4, p.y-27); ctx.lineTo(p.x+4, p.y-27); ctx.lineTo(p.x, p.y-22); ctx.fill();
        ctx.fillStyle = '#000a'; ctx.fillRect(p.x-9, p.y+11, 18, 3.5); ctx.fillStyle = p.stam > .35 ? '#3ddc84' : '#ff5a6a'; ctx.fillRect(p.x-8.5, p.y+11.5, 17*p.stam, 1.5); ctx.fillStyle = '#3dffe0'; ctx.fillRect(p.x-8.5, p.y+13, 17*p.energy/100, 1);
      }
      if (p.charge) {
        ctx.fillStyle = '#000c'; ctx.fillRect(p.x-12, p.y-35, 24, 5);
        ctx.fillStyle = p.charge < 1 ? '#3ddc84' : '#ffcc33'; ctx.fillRect(p.x-11, p.y-34, 22*p.charge, 3);
        if (p.over) { ctx.fillStyle = p.over > 1.2 ? '#ff2d2d' : BALLS[lk.ball].c; ctx.fillRect(p.x-11, p.y-34, 22*Math.min(1, p.over/1.2), 3); }
      }
    }
    if (m.gx) this.drawGhosts(m);
    Fans.draw(m);
    if (m.hoop === 'bb' && m.ball.owner >= 0 && m.scLeft !== undefined) { const o = m.p[m.ball.owner]; ctx.font = '700 11px Cairo,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = m.scLeft <= 5 ? '#ff5a6a' : '#ffd84a'; ctx.fillText('⏱ ' + m.scLeft, o.x, o.y - 34); }
    for (const s of m.shells) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#ff8a3d'; ctx.fillRect(s.x-1, s.y-1, 3, 3); }
    ball();
    drawGoals(m);
    if (m.lines && !this.replay) this.drawOfficials(m);
    if (m.bub && m.bub.length && !this.replay) this.drawBubbles(m);
    FX.drawParts();
    ctx.restore();
    drawAtmosphere(m, this.focusPlayer());
    if (m.classic && SAVE.cam !== 'full') drawRadar(m);
    ctx.save(); ctx.translate((VW-W)/2, VH-H);
    const focus = !this.replay && this.focusPlayer();
    if (focus) text(focus.over > 1.2 ? 'كثير! ستطير' : 'تسديدة خارقة', W/2, H-9, 13, focus.over > 1.2 ? '#ff5a6a' : '#ffcc33');
    if (m.restart && !FX.msgT && (this.opts.opp === 'local' || m.restart.team === this.side)) text(m.restart.type === 'penalty' ? 'اختر الزاوية وسدّد' : m.restart.fk ? 'حرة مباشرة: اختر الزاوية واشحن التسديدة' : 'مرّر أو سدّد', W/2, 80 - (VH-H), 12, '#fff');
    if (m.restart && !FX.msgT && m.restart.t > 0 && this.humanDefends(m.restart)) text(m.restart.type === 'penalty' ? 'أنت الحارس: حرّك واضغط انزلاق للقفز' : 'أنت الحارس: انزلاق = قفزة', W/2, 80 - (VH-H), 12, '#c6ff00');
    if (m.freeze > 0 && !FX.msgT && !m.restart) text(this.mode === 'sudden' ? `الجولة ${m.round}` : 'استعد!', W/2, 80 - (VH-H), 20, '#fff');
    ctx.restore();
    let sub;
    if (m.classic) {
      const limit = m.half*45, min = Math.min(Math.floor(m.clock), limit), extra = m.clock > limit ? `+${Math.ceil(m.clock-limit)}` : '';
      sub = `${m.half === 1 ? 'الشوط الأول' : 'الشوط الثاني'} · ${min}${extra}'`;
    } else {
      const clock = Math.max(0, Math.ceil(m.time));
      sub = this.mode === 'nofloor' ? '🚫 الأرض ممنوعة · الهدف بهدفين' : this.mode === 'sudden' ? `جولة ${m.round} · ${clock}ث` : `${m.golden ? 'ذهبي ' : ''}${(clock/60)|0}:${String(clock%60).padStart(2,'0')}`;
    }
    if (m.classic) {
      const cd = m.stats.cards, fmt = t => `🟨${cd[t][0]}` + (cd[t][1] ? ` 🟥${cd[t][1]}` : '');
      if (cd[0][0] + cd[0][1] + cd[1][0] + cd[1][1]) sub += ` · ${fmt(0)} | ${fmt(1)}`;
    }
    if (m.rv && m.rv.role !== 'player' && m.rv.role !== 'coach') sub += ` · ✅${m.rv.ok} ❌${m.rv.bad}`;
    UI.score(`${m.score[0]} - ${m.score[1]}`, sub, m.looks, m.classic);
  },
  finish(){
    if (SAVE.league) { SAVE.league.playing = false; persist(); }
    if (this.over) return;
    this.over = true; emit('whistle', 0, 0, ''); this.call('end', 0);
    if (this.net && this.net.role === 'host') Net.sendState(true);
    const sc = this.m.score, m = this.m;
    m.endCele = {win:sc[0] > sc[1] ? 0 : sc[1] > sc[0] ? 1 : -1, k:Math.floor(rand(0, 6))};
    const ref = this.m;
    if (m.endCele.win >= 0 && m.classic) FX.say(`🏆 ${m.looks[m.endCele.win].name} يحتفل!`, 200);
    setTimeout(() => { if (this.m === ref && this.over) this.showResult(sc, this.side); }, m.classic || m.endCele.win >= 0 ? 4200 : 300);
  },
  showResult(score, side){
    if (this.m && this.m.rv && this.m.rv.role !== 'player') return this.refReport();
    const mine = score[side], theirs = score[1-side], o = this.opts, m = this.m;
    LB.push();
    if (o.tour && SAVE.tour) return Cup.report(score, side);
    if (o.story) return Story.report(score, side);
    if (o.train) return UI.overlay('أحسنت! 👏', `${score[side]} - ${score[1-side]}`, [['القائمة', () => this.quit(), 'primary']]);
    if (o.ranked) return Ranked.report(mine, theirs);
    if (o.seasonCh) return Season.report(o.seasonCh, mine, theirs, m);
    if (o.ch) {
      const c = o.ch, ok = c.goals ? mine >= c.goals : c.long ? m.longCount >= c.long : c.beats ? m.beats >= c.beats : c.clean ? mine > theirs && theirs === 0 : mine > theirs;
      return challengeDone(o.challenge, ok, `${mine} - ${theirs}`);
    }
    let title = mine > theirs ? 'فوز! 🏆' : mine < theirs ? 'خسارة' : 'تعادل', info = `${mine} - ${theirs}`;
    if (o.opp === 'local') title = mine === theirs ? 'تعادل' : mine > theirs ? 'فاز اللاعب 1' : 'فاز اللاعب 2';
    else {
      SAVE.stats.matches++;
      const diff = o.diff || 3, mult = m.classic ? 2 : 1;
      if (mine > theirs) {
        const cups = (8 + diff*4)*mult; SAVE.cups += cups; SAVE.stats.wins++; info += ` · +${cups} كأس · +${earn((60 + diff*30 + SAVE.village.stadium*20)*mult)} ذهب`; progress('wins');
      } else if (mine < theirs) {
        if (SAVE.shields > 0 && SAVE.cups > 0) { SAVE.shields--; info += ' · درع الحماية حفظ كؤوسك'; }
        else { const lose = Math.min(SAVE.cups, 8); SAVE.cups -= lose; info += ` · -${lose} كأس`; }
        info += ` · +${earn(25*mult)} ذهب`;
      } else info += ` · +${earn(40*mult)} ذهب`;
    }
    if (m.classic && o.opp !== 'local' && o.opp !== 'online') { const fr = Fans.report(m, side, score); if (fr) info += '\n' + fr; }
    if (m.classic) {
      const s = m.stats, tot = s.poss[0] + s.poss[1] || 1, mineP = Math.round(s.poss[side]/tot*100);
      info += `\nالاستحواذ ${mineP}% - ${100-mineP}% · التسديدات ${s.shots[side]} - ${s.shots[1-side]} · الركنيات ${s.corners[side]} - ${s.corners[1-side]} · الأخطاء ${s.fouls[side]} - ${s.fouls[1-side]} · الكروت 🟨${s.cards[side][0]} 🟥${s.cards[side][1]} - 🟨${s.cards[1-side][0]} 🟥${s.cards[1-side][1]}`;
    }
    persist();
    const btns = [['القائمة', () => this.quit()]];
    if (!this.net) btns.unshift(['إعادة', () => this.start(this.mode, this.opts), 'primary']);
    else if (this.net.role === 'host') btns.unshift(['مباراة جديدة', () => Net.rematch(), 'primary']);
    UI.overlay(title, info, btns);
  }
};
const REFKIT = {a:'#15151d', b:'#c6ff00', gk:'#15151d'};
const RAMPS = [{x:185, y:65, w:56, dy:1}, {x:295, y:220, w:56, dy:-1}];
function colorDist(a, b){ const n = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16)); const x = n(a), y = n(b); return Math.hypot(x[0]-y[0], x[1]-y[1], x[2]-y[2]); }
function teamColor(kit){ return typeof kit === 'object' ? kit.a : KITS[kit].a; }

/* ---------- رسم الملعب (يُخزن مرة واحدة) ---------- */
let pitchCache = {key:'', c:null};
const MARGIN = 170;
function drawPitch(m){
  const F = m.F, key = [m.stadium, F.r, F.b, m.classic].join();
  if (pitchCache.key !== key) {
    const c = document.createElement('canvas'); c.width = (F.r + F.x + MARGIN*2)*2; c.height = (F.b + F.y + MARGIN*2)*2;
    const g = c.getContext('2d'); g.scale(2, 2); g.translate(MARGIN, MARGIN);
    paintPitch(g, m); pitchCache = {key, c};
  }
  ctx.drawImage(pitchCache.c, -MARGIN, -MARGIN, pitchCache.c.width/2, pitchCache.c.height/2);
  /* جمهور متحرك */
  if (SAVE.quality !== 'low') for (let i = 0, x = F.x; x < F.r; x += 17, i++) {
    ctx.fillStyle = ['#ffcc33','#3dffe0','#ff5a6a','#fff'][i%4];
    const jump = Math.sin(m.t/(m.goalT ? 4 : 22) + i*2.3) > .6 ? (m.goalT ? 3 : 1) : 0;
    ctx.fillRect(x + (i*7)%11, F.y - 17 - jump - (i%3)*6, 2, 3);
  }
}
const HOOP3 = 200;
function paintCourt(g, m){
  const F = m.F, w = F.r - F.x, h = F.b - F.y, L = -MARGIN, R = F.r + F.x + MARGIN, B = F.b + F.y + MARGIN;
  g.fillStyle = '#12141b'; g.fillRect(L, L, R - L, B - L);
  for (let x = L; x < R; x += 9) for (const y of [L + 6, B - 14]) { g.fillStyle = ['#ffcc33', '#3dffe0', '#ff5a6a', '#cfd6ff'][(x / 9 | 0) % 4] + '88'; g.fillRect(x, y + ((x / 9 | 0) % 3) * 3, 5, 6); }
  g.fillStyle = '#7a4a22'; g.fillRect(F.x - 14, F.y - 14, w + 28, h + 28);
  for (let x = F.x - 14, i = 0; x < F.r + 14; x += 12, i++) { g.fillStyle = i % 2 ? '#c98a45' : '#d49650'; g.fillRect(x, F.y, Math.min(12, F.r + 14 - x), h); }
  g.fillStyle = '#c98a45'; g.fillRect(F.x - 14, F.y, 14, h); g.fillRect(F.r, F.y, 14, h);
  for (let y = F.y, i = 0; y < F.b; y += 11, i++) { g.fillStyle = i % 2 ? '#00000010' : '#ffffff0d'; g.fillRect(F.x, y, w, 1); }
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(F.x, F.y, w, h);
  g.beginPath(); g.moveTo(m.cx, F.y); g.lineTo(m.cx, F.b); g.stroke(); g.beginPath(); g.arc(m.cx, m.cy, Math.min(40, h*.14), 0, 7); g.stroke();
  const kd = w*.16, kh = h*.34;
  for (const left of [true, false]) {
    const bx = left ? F.x : F.r - kd, rx = left ? F.x + 10 : F.r - 10, dir = left ? 1 : -1;
    g.fillStyle = '#b5532b'; g.fillRect(bx, m.cy - kh/2, kd, kh); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(bx, m.cy - kh/2, kd, kh);
    g.beginPath(); g.arc(left ? F.x + kd : F.r - kd, m.cy, kh*.34, left ? -Math.PI/2 : Math.PI/2, left ? Math.PI/2 : Math.PI*1.5); g.stroke();
    g.save(); g.beginPath(); g.rect(F.x, F.y, w, h); g.clip(); g.beginPath(); g.arc(rx, m.cy, HOOP3, left ? -Math.PI/2 : Math.PI/2, left ? Math.PI/2 : Math.PI*1.5); g.stroke(); g.restore();
  }
}
const TAGS = ['ملاعيب','الحارة','مهارة','كوبري!','الملوك','يلا','99','هدّاف'].concat(typeof SPONSORS !== 'undefined' ? SPONSORS : []);
const NEON = ['#c6ff00','#ff3d8b','#22d3ee','#ff9f1c','#b388ff'];
function paintPitch(g, m){
  if (m.hoop) return paintCourt(g, m);
  const s = STADIUMS[m.stadium], F = m.F, w = F.r-F.x, h = F.b-F.y, id = m.stadium;
  let seed = 7; const rnd = () => (seed = seed*16807 % 2147483647) / 2147483647;
  const L = -MARGIN, R = F.r+F.x+MARGIN, B = F.b+F.y+MARGIN;
  /* أرض الحي المحيطة */
  g.fillStyle = s.out || (id === 'desert' ? '#7b5328' : id === 'ice' ? '#27485e' : '#191b24'); g.fillRect(L, L, R-L, B-L);
  for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() < .5 ? '#ffffff0c' : '#00000030'; g.fillRect(L + rnd()*(R-L), L + rnd()*(B-L), 2 + rnd()*5, 1.5); }
  if (!s.kind) {
  /* بيوت وشبابيك خلف الملعب */
  for (let x = L; x < R; ) {
    const bw = 44 + rnd()*46, bh = 34 + rnd()*40, top = F.y - 30 - bh;
    g.fillStyle = ['#3b2f3f','#2d3a4f','#4a3329','#283d39'][rnd()*4|0]; g.fillRect(x, top, bw-3, bh);
    g.fillStyle = '#0005'; g.fillRect(x, top, bw-3, 4);
    for (let wy = top+9; wy < F.y-42; wy += 14) for (let wx = x+6; wx < x+bw-13; wx += 13) { g.fillStyle = rnd() < .45 ? '#ffd772' : '#10131c'; g.fillRect(wx, wy, 7, 8); }
    x += bw;
  }
  /* جدار الجرافيتي */
  g.fillStyle = '#6d5a55'; g.fillRect(F.x-40, F.y-34, w+80, 22);
  g.strokeStyle = '#0003'; g.lineWidth = .7; for (let y = F.y-34; y < F.y-12; y += 5.5) { g.beginPath(); g.moveTo(F.x-40, y); g.lineTo(F.r+40, y); g.stroke(); }
  g.textAlign = 'center';
  for (let x = F.x, i = 0; x < F.r; x += 66, i++) {
    g.save(); g.translate(x + rnd()*16, F.y-18); g.rotate(rnd()*.16-.08); g.font = `${13 + rnd()*5}px Lalezar,Tahoma`;
    g.lineWidth = 3; g.strokeStyle = INK; g.strokeText(TAGS[i % TAGS.length], 0, 0); g.fillStyle = NEON[i % NEON.length]; g.fillText(TAGS[i % TAGS.length], 0, 0); g.restore();
  }
  } else paintScene(g, m, s.kind, rnd, L, R, B);
  /* المتفرجون على الجوانب */
  for (let i = 0; i < 110; i++) {
    const below = i % 3 === 0, x = below ? F.x + rnd()*w : (rnd() < .5 ? F.x - 34 - rnd()*30 : F.r + 34 + rnd()*30), y = below ? F.b + 26 + rnd()*34 : F.y + rnd()*h;
    g.fillStyle = NEON[rnd()*5|0]; g.beginPath(); g.ellipse(x, y, 3.5, 4.5, 0, 0, 7); g.fill(); g.fillStyle = SKINS[rnd()*5|0]; g.beginPath(); g.arc(x, y-6, 2.6, 0, 7); g.fill();
  }
  /* أرضية الملعب */
  g.fillStyle = s.g2; g.fillRect(F.x-24, F.y-12, w+48, h+22);
  const stripes = m.classic ? 14 : 6;
  for (let i = 0; i < stripes; i++) { g.fillStyle = i%2 ? s.g1 : s.g2; g.fillRect(F.x + i*w/stripes, F.y, w/stripes+.5, h); }
  for (let i = 0; i < w*h/60; i++) { g.fillStyle = rnd() < .5 ? '#ffffff12' : '#00000020'; g.fillRect(F.x + rnd()*w, F.y + rnd()*h, 1.2, 1.2); }
  /* بقع طلاء وتشققات */
  for (let i = 0; i < 16; i++) {
    const x = F.x + rnd()*w, y = F.y + rnd()*h, c = NEON[rnd()*5|0];
    g.fillStyle = c + '22'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + rnd()*22-11, y + rnd()*14-7, 1 + rnd()*5, 0, 7); g.fill(); }
  }
  g.strokeStyle = id === 'ice' ? '#ffffffaa' : '#00000040'; g.lineWidth = .6;
  for (let i = 0; i < (id === 'ice' ? 70 : 26); i++) { let x = F.x+rnd()*w, y = F.y+rnd()*h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x = clamp(x + rnd()*22-11, F.x, F.r); y = clamp(y + rnd()*12-6, F.y, F.b); g.lineTo(x, y); } g.stroke(); }
  /* شعار الوسط */
  g.save(); g.translate(m.cx, m.cy); g.rotate(-.14); g.globalAlpha = .32; g.font = `${m.size > 7 ? 66 : 38}px Lalezar,Tahoma`; g.textAlign = 'center';
  g.fillStyle = '#c6ff00'; g.fillText('ملاعيب', 0, m.size > 7 ? 20 : 12); g.restore();
  /* الخطوط */
  g.strokeStyle = s.line; g.lineWidth = 2; g.strokeRect(F.x, F.y, w, h);
  g.beginPath(); g.moveTo(m.cx, F.y); g.lineTo(m.cx, F.b); g.stroke();
  const rad = m.size > 7 ? 62 : 34;
  g.beginPath(); g.arc(m.cx, m.cy, rad, 0, 7); g.stroke(); g.fillStyle = s.line; g.fillRect(m.cx-2, m.cy-2, 4, 4);
  const bw = m.size > 7 ? 130 : m.classic ? 90 : 56, bh = m.size > 7 ? 150 : m.classic ? 100 : 60;
  for (const [x, d] of [[F.x, 1], [F.r, -1]]) {
    g.strokeRect(Math.min(x, x+d*bw), m.cy-bh, bw, bh*2);
    g.strokeRect(Math.min(x, x+d*bw*.38), m.cy-bh*.55, bw*.38, bh*1.1);
    if (m.classic) g.fillRect(x + d*(m.size > 7 ? 90 : 62) - 1.5, m.cy-1.5, 3, 3);
  }
  for (const [x, y, a] of [[F.x,F.y,0],[F.r,F.y,1.57],[F.r,F.b,3.14],[F.x,F.b,4.71]]) {
    g.beginPath(); g.arc(x, y, 8, a, a+1.57); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(x-.5, y-10, 1, 10); g.fillStyle = '#c6ff00'; g.fillRect(x+.5, y-10, 5, 4);
  }
  /* سياج القفص */
  g.save(); g.beginPath(); g.rect(F.x-34, F.y-12, w+68, h+36); g.rect(F.x-24, F.y-2, w+48, h+14); g.clip('evenodd');
  g.strokeStyle = '#c9d2e055'; g.lineWidth = .6; g.beginPath();
  for (let x = F.x-34-h-40; x < F.r+34+h+40; x += 7) { g.moveTo(x, F.y-12); g.lineTo(x+h+40, F.b+28); g.moveTo(x, F.b+28); g.lineTo(x+h+40, F.y-12); }
  g.stroke(); g.restore();
  g.strokeStyle = '#8d97ab'; g.lineWidth = 2; g.strokeRect(F.x-34, F.y-12, w+68, h+36);
  for (let x = F.x-34; x <= F.r+35; x += (w+68)/10) for (const y of [F.y-12, F.b+24]) { g.fillStyle = '#c3ccda'; g.fillRect(x-1.5, y-7, 3, 10); }
}
function drawGoals(m){
  const F = m.F;
  if (m.hoop) { for (const [x, d, kk] of [[F.x, 1, 0], [F.r, -1, 1]]) { const na = m.net[kk], wob = Math.sin(m.t/1.7)*na*.16, rx = x + d*10 + wob*d*.6, nl = 5.5 + na*.55;
    ctx.fillStyle = '#f4f7ff'; ctx.fillRect(x - (d > 0 ? 1 : -1), m.cy - 17, 3, 34); ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1; ctx.strokeRect(x + (d > 0 ? 0 : -2), m.cy - 6, 2, 12);
    ctx.strokeStyle = '#9aa3b2'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, m.cy); ctx.lineTo(rx - d*6, m.cy); ctx.stroke();
    ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = .7; ctx.beginPath(); for (let k = -2; k <= 2; k++) { ctx.moveTo(rx + k*2.4, m.cy - 5.5); ctx.lineTo(rx + k*1.2 + wob*.4, m.cy + nl); } ctx.stroke();
    ctx.strokeStyle = '#ff6a1a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(rx, m.cy + wob*.5, 6.4, 0, 7); ctx.stroke(); } return; }
  [[F.x, -1, 0], [F.r, 1, 1]].forEach(([x, d, k]) => {
    const top = m.cy-m.gh, bot = m.cy+m.gh, depth = 18 + m.net[k]*Math.abs(Math.sin(m.t/3)), H_ = 20;
    ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = .5; ctx.beginPath();
    for (let y = top; y <= bot; y += 6) { ctx.moveTo(x, y-H_); ctx.lineTo(x+d*depth, y-6); ctx.lineTo(x+d*depth, y+2); }
    for (let i = 0; i <= 3; i++) { const px = x+d*depth*i/3, h = H_ - (H_-6)*i/3; ctx.moveTo(px, top-h); ctx.lineTo(px, bot-h); ctx.moveTo(px, top-h); ctx.lineTo(px, top); ctx.moveTo(px, bot-h); ctx.lineTo(px, bot); }
    ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x-1.5, top-H_, 3, H_+1); ctx.fillRect(x-1.5, bot-H_, 3, H_+1); ctx.fillRect(x-1.5, top-H_-1.5, 3, bot-top+3);
  });
}
function drawAtmosphere(m, focus){
  const W = VW, H = VH;
  if (SAVE.quality !== 'low') {
    const g = ctx.createRadialGradient(W/2, H/2, H*.35, W/2, H/2, W*.62);
    g.addColorStop(0, '#0000'); g.addColorStop(1, focus ? '#000d' : m.stadium === 'night' ? '#0008' : '#0004');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (m.stadium === 'night') for (const x of [0, W]) { const l = ctx.createRadialGradient(x, 0, 0, x, 0, 190); l.addColorStop(0, '#fffbe044'); l.addColorStop(1, '#fffbe000'); ctx.fillStyle = l; ctx.fillRect(0, 0, W, H); }
    if (m.stadium === 'desert') { ctx.fillStyle = '#ffd59a55'; for (let i = 0; i < 24; i++) ctx.fillRect((i*67 + m.t*2.2) % W, (i*41 + Math.sin(m.t/30+i)*9) % H, 3, 1); }
    if (m.stadium === 'ice') { ctx.fillStyle = '#ffffffbb'; for (let i = 0; i < 40; i++) ctx.fillRect((i*53 + Math.sin(m.t/40+i)*14 + W) % W, (i*29 + m.t*.7) % H, 1.5, 1.5); }
  }
  const sx = STADIUMS[m.stadium].fx;
  if (sx && SAVE.quality !== 'low') {
    const T = m.t;
    if (sx.k === 'dark') { const g = ctx.createRadialGradient(W/2, H/2, 40, W/2, H/2, H*.62); g.addColorStop(0, '#0000'); g.addColorStop(.55, '#0007'); g.addColorStop(1, '#000b'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    else if (sx.k === 'disco') { for (let i = 0; i < 5; i++) { const a = T/40 + i*1.25, g = ctx.createRadialGradient(W/2 + Math.cos(a)*W*.35, H/2 + Math.sin(a*1.3)*H*.3, 0, W/2 + Math.cos(a)*W*.35, H/2 + Math.sin(a*1.3)*H*.3, 190); g.addColorStop(0, ['#ff3d8b55','#22d3ee55','#c6ff0055','#ff9f1c55','#b388ff55'][i]); g.addColorStop(1, '#0000'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } }
    else for (let i = 0; i < sx.n; i++) {
      let x, y;
      if (sx.k === 'fall') { x = (i*53 + Math.sin(T/40 + i)*16 + W) % W; y = (i*31 + T*(.5 + (i%4)*.25)) % H; }
      else if (sx.k === 'rise') { x = (i*61 + Math.sin(T/30 + i)*10 + W) % W; y = H - (i*29 + T*(.6 + (i%3)*.35)) % H; }
      else if (sx.k === 'drift') { x = (i*73 + T*.4 + Math.sin(T/25 + i)*22) % W; y = (i*47 + Math.cos(T/35 + i)*20 + H) % H; }
      else if (sx.k === 'gust') { x = (i*89 + T*(5 + (i%4))) % W; y = (i*41 + Math.sin(T/20 + i)*6 + H) % H; }
      else if (sx.k === 'rain') { x = (i*47 + T*2) % W; y = (i*83 + T*11) % H; ctx.strokeStyle = sx.c + '88'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 11); ctx.stroke(); continue; }
      else { x = (i*137) % W; y = (i*71) % H; ctx.globalAlpha = Math.sin(T/18 + i) > .2 ? 1 : .3; }
      ctx.fillStyle = sx.c; ctx.fillRect(x, y, sx.s, sx.s*(sx.k === 'gust' ? .5 : 1)); ctx.globalAlpha = 1;
    }
    if (m.bolt) { ctx.fillStyle = `rgba(255,255,220,${m.bolt.t/20})`; ctx.fillRect(0, 0, W, H); }
  }
  const kind = STADIUMS[m.stadium].kind;
  if (kind === 'city') { ctx.strokeStyle = '#bfe6ff66'; ctx.lineWidth = .7; ctx.beginPath(); for (let i = 0; i < 90; i++) { const x = (i*47 + m.t*2) % W, y = (i*83 + m.t*9) % H; ctx.moveTo(x, y); ctx.lineTo(x-2, y+9); } ctx.stroke(); }
  if (kind === 'snow') { ctx.fillStyle = '#fff'; for (let i = 0; i < 60; i++) ctx.fillRect((i*53 + Math.sin(m.t/40+i)*14 + W) % W, (i*29 + m.t*.8) % H, 2, 2); }
  if (kind === 'space' || kind === 'camp') { for (let i = 0; i < 26; i++) { ctx.fillStyle = Math.sin(m.t/20 + i) > .3 ? '#fff' : '#ffffff55'; ctx.fillRect((i*137) % W, (i*71) % (H*.45), 1.2, 1.2); } }
  if (focus) { /* شريطان سينمائيان وخطوط تركيز */
    const k = Math.min(1, focus.over*2.5);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 20*k); ctx.fillRect(0, H-24*k, W, 24*k);
    ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 26; i++) { const a = i*.242 + (m.t%3)*.05, r = 150 + (i*37 + m.t*9)%60; ctx.moveTo(W/2 + Math.cos(a)*r, H/2 + Math.sin(a)*r*.6); ctx.lineTo(W/2 + Math.cos(a)*300, H/2 + Math.sin(a)*180); }
    ctx.stroke();
  }
}
function drawRadar(m){
  const F = m.F, w = 90, h = w*(F.b-F.y)/(F.r-F.x), x = VW/2-w/2, y = document.body.classList.contains('touch') ? (VH > VW ? 76 : 34) : VH-h-4;
  ctx.save(); ctx.globalAlpha = .8;
  ctx.fillStyle = '#0008'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#fff5'; ctx.lineWidth = .5; ctx.strokeRect(x, y, w, h); ctx.beginPath(); ctx.moveTo(VW/2, y); ctx.lineTo(VW/2, y+h); ctx.stroke();
  const at = (px, py) => [x + (px-F.x)/(F.r-F.x)*w, y + (py-F.y)/(F.b-F.y)*h];
  for (const p of m.p) { const [a, b] = at(p.x, p.y); ctx.fillStyle = teamColor(m.looks[p.team].kit); ctx.fillRect(a-1.2, b-1.2, 2.4, 2.4); }
  const [a, b] = at(m.ball.x, m.ball.y); ctx.fillStyle = '#ffcc33'; ctx.fillRect(a-1.5, b-1.5, 3, 3);
  ctx.restore();
}
if (document.fonts) document.fonts.load('20px Lalezar', 'ملاعيب').then(() => { pitchCache.key = ''; }, () => {});

/* خلفيات الأماكن */
function paintScene(g, m, kind, rnd, L, R, B){
  const F = m.F, top = F.y - 34;
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const tri = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w/2, y); g.lineTo(x, y - h); g.lineTo(x + w/2, y); g.fill(); };
  const palm = (x, y) => { g.fillStyle = '#7a5230'; g.fillRect(x-2, y-30, 4, 30); for (let i = 0; i < 6; i++) { g.strokeStyle = i%2 ? '#2f8a3a' : '#3fa34a'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, y-30); g.quadraticCurveTo(x + Math.cos(i*1.25)*14, y-40 + Math.sin(i)*4, x + Math.cos(i*1.25)*22, y-26 + Math.sin(i*2)*5); g.stroke(); } };
  if (kind === 'grand') {
    for (let row = 0; row < 9; row++) { g.fillStyle = row%2 ? '#2a3152' : '#232a47'; g.fillRect(L, top - 14 - row*11, R-L, 11); for (let x = L; x < R; x += 6) if (rnd() < .8) dot(x, top - 9 - row*11, 2.2, NEON[rnd()*5|0]); }
    for (let x = F.x; x <= F.r; x += (F.r-F.x)/4) { g.fillStyle = '#8b93ad'; g.fillRect(x-2, top-150, 4, 50); for (let i = -2; i <= 2; i++) dot(x + i*7, top-152, 3, '#fffbe0'); }
  } else if (kind === 'beach') {
    g.fillStyle = '#9fd8f0'; g.fillRect(L, L, R-L, top - 90 - L);
    for (let y = top-90; y < top; y += 9) { g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.beginPath(); for (let x = L; x < R; x += 14) { g.moveTo(x + (y%18), y); g.quadraticCurveTo(x+4 + (y%18), y-3, x+8 + (y%18), y); } g.stroke(); }
    dot(F.r - 60, top - 122, 20, '#ffd75e');
    for (let x = F.x - 20; x < F.r + 30; x += 120) palm(x + rnd()*30, F.y - 14);
  } else if (kind === 'heritage') {
    for (let x = L; x < R; ) { const w = 50 + rnd()*40, h = 40 + rnd()*44; g.fillStyle = ['#a9744a','#b98557','#96633e'][rnd()*3|0]; g.fillRect(x, top-h+20, w-4, h);
      for (let k = x; k < x+w-10; k += 10) tri(k+4, top-h+21, 9, 8, '#c99a6c');
      for (let k = x+8; k < x+w-16; k += 16) { tri(k+4, top-h+44, 8, 8, '#f3e2c0'); g.fillStyle = '#4a2b17'; g.fillRect(k, top-h+48, 8, 10); }
      g.fillStyle = '#3f7d6b'; g.fillRect(x + w/2 - 7, top-2, 12, 22); x += w; }
  } else if (kind === 'camp') {
    for (let i = 0; i < 9; i++) tri(L + i*(R-L)/8, top-20, 190 + rnd()*90, 40 + rnd()*40, '#4a2f45');
    dot(F.x + 70, top - 130, 16, '#f6efd0');
    for (let x = F.x; x < F.r; x += 130) { tri(x, top+18, 70, 40, '#8a2f2a'); tri(x, top+18, 24, 26, '#1b1020'); g.strokeStyle = '#e8d8b0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x-30, top+2); g.lineTo(x, top-22); g.lineTo(x+30, top+2); g.stroke(); dot(x+55, top+14, 5, '#ff9f1c'); dot(x+55, top+11, 3, '#ffe066'); }
  } else if (kind === 'city') {
    for (let x = L; x < R; x += 36) { const h = 50 + rnd()*100; g.fillStyle = '#161d2e'; g.fillRect(x, top+20-h, 32, h); for (let y = top+28-h; y < top+10; y += 10) for (let k = 0; k < 3; k++) if (rnd() < .4) { g.fillStyle = NEON[rnd()*5|0]; g.fillRect(x+4+k*9, y, 4, 5); } }
    for (let i = 0; i < 40; i++) { g.fillStyle = '#9fd0ff22'; g.beginPath(); g.ellipse(F.x + rnd()*(F.r-F.x), F.b + 20 + rnd()*60, 8+rnd()*20, 3+rnd()*5, 0, 0, 7); g.fill(); }
  } else if (kind === 'snow') {
    g.fillStyle = '#8fb4d8'; g.fillRect(L, L, R-L, top-L);
    for (let i = 0; i < 10; i++) { const x = L + i*(R-L)/9, h = 90 + rnd()*60; tri(x, top+10, 190, h, '#56718f'); tri(x, top+10-h*.65, 190*.35, h*.35, '#f4f9ff'); }
    for (let x = L; x < R; x += 34) tri(x + rnd()*14, F.y-13, 20, 30 + rnd()*14, '#1f4a3a');
  } else if (kind === 'jungle') {
    for (let i = 0; i < 700; i++) { const x = L + rnd()*(R-L), y = L + rnd()*(B-L); if (x > F.x-40 && x < F.r+40 && y > F.y-20 && y < F.b+30) continue; dot(x, y, 7 + rnd()*13, ['#1d4a1a','#256024','#2f7a2c','#153a14'][rnd()*4|0]); }
    for (let x = F.x; x < F.r; x += 170) palm(x + rnd()*60, F.y - 15);
  } else if (kind === 'space') {
    for (let i = 0; i < 500; i++) { g.fillStyle = '#ffffff' + (rnd() < .5 ? '55' : 'cc'); g.fillRect(L + rnd()*(R-L), L + rnd()*(B-L), 1.2, 1.2); }
    dot(F.r - 90, top - 70, 42, '#c96f4a'); g.strokeStyle = '#ffd9a0aa'; g.lineWidth = 5; g.beginPath(); g.ellipse(F.r - 90, top - 70, 68, 14, -.3, 0, 7); g.stroke(); dot(F.x + 100, top - 100, 18, '#7df9ff');
  }
}
