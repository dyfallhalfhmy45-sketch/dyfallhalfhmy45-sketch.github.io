'use strict';
/* ناديك: اسم وشعار وألوان وتشكيلة لاعبين مخترعين وبكجات */
const POS = ['حارس','مدافع','مدافع','مدافع','مدافع','وسط','وسط','وسط','مهاجم','مهاجم','مهاجم'];
const FIRST = ['سالم','ماجد','تركي','نواف','فيصل','بدر','ريان','عمر','ياسر','حمزة','زياد','مشعل','عادل','أنس','وليد','سامي'];
const LAST = ['الصقر','البرق','المدفع','الجدار','الساحر','القناص','الريح','الهداف','الأسد','المايسترو','الطيار','الصخرة'];
const SHAPES = {shield:'درع',circle:'دائرة',diamond:'معين'};
const BENCH_POS = ['حارس','مدافع','مدافع','وسط','وسط','مهاجم','مهاجم'];
const newPlayer = (i, r, pos) => ({n:pick(FIRST)+' '+pick(LAST), r, pos:pos || POS[i], ce:Math.floor(Math.random()*12), pop:50, en:100, rt:[]});
function defaultClub(){ return {made:false, name:'نادي الأبطال', a:'#0f9d58', b:'#ffffff', shape:'shield', players:POS.map((_, i) => newPlayer(i, 60 + Math.floor(Math.random()*9))), bench:BENCH_POS.map(pos => newPlayer(0, 52 + Math.floor(Math.random()*9), pos))}; }
const KINDS = ['totw','icon','hero','occ'];
const extraOf = q => ({pop:Number.isFinite(q.pop) ? clamp(Math.round(q.pop), 0, 100) : 50, en:Number.isFinite(q.en) ? clamp(Math.round(q.en), 0, 100) : 100, rt:Array.isArray(q.rt) ? q.rt.filter(Number.isFinite).slice(-5).map(x => Math.round(x*10)/10) : [], ...(KINDS.includes(q.kd) ? {kd:q.kd} : {})});
function sanitizeClub(c){
  const d = defaultClub(), col = v => /^#[0-9a-f]{6}$/i.test(v);
  if (!c || typeof c !== 'object') return d;
  d.made = !!c.made;
  if (typeof c.name === 'string' && c.name.trim()) d.name = c.name.slice(0, 20);
  if (col(c.a)) d.a = c.a; if (col(c.b)) d.b = c.b;
  if (Object.hasOwn(SHAPES, c.shape)) d.shape = c.shape;
  if (Array.isArray(c.players)) d.players = d.players.map((p, i) => { const q = c.players[i]; return q && typeof q.n === 'string' && Number.isFinite(q.r) ? {n:q.n.slice(0, 24), r:clamp(Math.floor(q.r), 50, 95), pos:POS[i], ce:Number.isInteger(q.ce) && q.ce >= 0 && q.ce < 12 ? q.ce : p.ce, ...extraOf(q)} : p; });
  if (Array.isArray(c.bench)) d.bench = d.bench.map((p, i) => { const q = c.bench[i]; return q && typeof q.n === 'string' && Number.isFinite(q.r) ? {n:q.n.slice(0, 24), r:clamp(Math.floor(q.r), 45, 95), pos:BENCH_POS[i], ce:Number.isInteger(q.ce) && q.ce >= 0 && q.ce < 12 ? q.ce : p.ce, ...extraOf(q)} : p; });
  return d;
}
const clubRating = () => Math.round(SAVE.club.players.reduce((s, p) => s + p.r, 0) / SAVE.club.players.length);
const clubTeam = () => ({n:SAVE.club.name, a:SAVE.club.a, b:SAVE.club.b, r:clubRating()});
function syncClub(){ LEAGUES.club = {n:'ناديي', teams:[clubTeam()]}; }
function badge(size=110){
  const c = SAVE.club, cv = document.createElement('canvas'); cv.width = cv.height = size; cv.className = 'badge-art';
  const g = cv.getContext('2d'); g.scale(size/100, size/100);
  g.beginPath();
  if (c.shape === 'circle') g.arc(50, 50, 45, 0, 7);
  else if (c.shape === 'diamond') { g.moveTo(50, 3); g.lineTo(96, 50); g.lineTo(50, 97); g.lineTo(4, 50); }
  else { g.moveTo(10, 8); g.lineTo(90, 8); g.lineTo(90, 52); g.quadraticCurveTo(86, 82, 50, 97); g.quadraticCurveTo(14, 82, 10, 52); }
  g.closePath(); g.fillStyle = c.a; g.fill(); g.lineWidth = 6; g.strokeStyle = c.b; g.stroke();
  g.fillStyle = c.b; g.font = '44px Lalezar,Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  g.fillText(c.name.replace(/^(نادي\s+)?(ال)?/, '').slice(0, 1), 50, 50);
  return cv;
}
/* يفتح باقة ويعيد نتيجة كاملة للعرض: اللاعب الجديد، القديم، هل انضم */
function openPack(premium){
  const luck = Math.pow(Math.random(), premium ? 1.2 : 2.4), r = Math.round((premium ? 72 : 60) + luck*(premium ? 24 : 28));
  const idx = Math.floor(Math.random()*18), isBench = idx >= 11, pos = isBench ? BENCH_POS[idx-11] : POS[idx];
  const got = newPlayer(0, r, pos); { const z = Math.random(); if (z < (premium ? .12 : .04)) { got.kd = z < (premium ? .03 : .008) ? 'icon' : z < (premium ? .08 : .025) ? 'hero' : 'totw'; got.r = Math.min(97, got.r + (got.kd === 'icon' ? 6 : 3)); } } SAVE.stats.packs = (SAVE.stats.packs || 0) + 1;
  const list = isBench ? SAVE.club.bench : SAVE.club.players, k = isBench ? idx-11 : idx, old = list[k];
  /* بطاقات المناسبة: أثناء العيد أو الشهر الخاص، تطلع بطاقة مناسبة بدرجة أعلى */
  if (!got.kd && typeof Season !== 'undefined' && Season.info().occ && Math.random() < (premium ? .12 : .06)) { got.kd = 'occ'; got.r = Math.min(97, got.r + 3); }
  const joined = got.r > old.r;
  if (joined) list[k] = got; else SAVE.gold += 60;
  return {got, old, joined, premium};
}
