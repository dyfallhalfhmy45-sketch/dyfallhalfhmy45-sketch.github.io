'use strict';
/* صفحات التصميم الجديد: العب · الدوري · المدرجات · الأخبار (بيانات وهمية للعرض، تُحفظ محلياً) */

const LVL = () => Math.max(1, Math.min(99, 1 + Math.floor((SAVE.stats.matches || 0) / 4)));

UI.screens.play = function(s){
  const modes = [
    ['⚽', 'مباراة كلاسيك', '11 ضد 11 · الملعب الكامل', () => this.go('classic')],
    ['🔥', 'تحدي الشارع', 'أركيد وسلة بالقدم', () => this.go('challenges')],
    ['🌍', 'أونلاين', 'مباراة سريعة أو غرفة برقم', () => this.go('online', 'classic')],
    ['🏀', 'كرة السلة', 'ملعب سلة بقواعد القدم أو السلة', () => this.go('basket')],
    ['🏆', 'الكؤوس', 'كأس 32 نادي وكأس 32 منتخب', () => this.go('cup')],
    ['📖', 'طور القصة', 'أسطورة الملاعيب بصوت الراوي', () => this.go('story')]
  ];
  s.append(el('h1', {className:'pg-title'}, 'العب'), el('div', {className:'grid'}, ...modes.map(([ico, n, d, fn]) => card(el('span', {className:'ico'}, ico), el('b', {}, n), small(d), btn('ابدأ', fn, 'primary')))));
};

const LEAGUE_TEAMS = [
  {n:'نمور الجبل', p:1, w:1, d:0, l:0, gf:2, ga:0, pts:3},
  {n:'نادي الأبطال (أنت)', p:1, w:0, d:1, l:0, gf:1, ga:1, pts:1, me:true},
  {n:'صقور الحارة', p:1, w:0, d:1, l:0, gf:1, ga:1, pts:1},
  {n:'فهود الرمال', p:1, w:0, d:0, l:1, gf:0, ga:2, pts:0}
];
UI.screens.league = function(s){
  const reg = SAVE.league && SAVE.league.joined;
  const ok = LVL() >= 3 && SAVE.club && SAVE.club.made;
  const regBtn = reg ? small('✅ مسجّل في الدوري') : btn(ok ? 'سجّل ناديي في الدوري' : (LVL() < 3 ? 'يفتح من مستوى 3' : 'ابنِ ناديك أولاً'), () => { if (!ok) return toast(LVL() < 3 ? 'التسجيل يفتح من مستوى 3' : 'ابنِ ناديك أولاً'); SAVE.league = {joined:true}; persist(); toast('تم تسجيل ناديك في الدوري'); this.go('league'); }, ok ? 'primary' : '');
  s.append(el('h1', {className:'pg-title'}, 'دوري اللعيب الأول · الموسم 1', el('span', {className:'pill'}, reg ? 'مسجّل' : 'التسجيل مفتوح')));
  s.append(el('div', {className:'pg-2col'},
    card(el('b', {}, 'المجموعة أ'), el('table', {className:'tbl'},
      el('thead', {}, el('tr', {}, ...['الفريق','لعب','له:عليه','نقاط'].map(h => el('th', {}, h)))),
      el('tbody', {}, ...LEAGUE_TEAMS.map(t => el('tr', {className:t.me ? 'me' : ''}, el('td', {}, t.n), el('td', {}, String(t.p)), el('td', {}, `${t.gf}:${t.ga}`), el('td', {}, String(t.pts))))))),
    card(el('b', {}, 'المواعيد'), small('فتح التسجيل: قبل البداية بأسبوع · إغلاقه: قبل البداية بيومين'), small('أول مباراة وحفل الافتتاح: الجمعة 8 يناير 20:00'), small('كل مباراة 30 دقيقة (15+15) واستراحة 10 دقائق بتحليل محلّلين')),
    card(el('b', {}, 'شروط المشاركة'), small(`المستوى المطلوب 3 (مستواك ${LVL()})`), small(SAVE.club && SAVE.club.made ? 'النادي جاهز ✅' : 'النادي غير جاهز'), regBtn)));
  if (reg) s.append(btn('العب مباراة الدوري القادمة ⚽', () => { SAVE.league.playing = true; persist(); this.go('classic'); }, 'primary'));
  s.append(card(el('b', {}, 'المباريات'),
    ...[['الجولة 1','نادي الأبطال × صقور الحارة','الجمعة 20:00'],['الجولة 2','نادي الأبطال × نمور الجبل','السبت 20:00'],['نصف النهائي','يُحدد لاحقاً','الأربعاء 20:00'],['النهائي','يُحدد لاحقاً','الجمعة 20:00']].map(([r, m, t]) => el('div', {className:'mrow'}, el('b', {}, r), el('span', {}, m), small(t))),
    small('الحكم والمعلق والمحللان يظهرون تحت كل مباراة.')));
};

const SEAT_ROWS = {A:[0,0,0,1,1,1,0,0,0,0],B:[0,0,0,0,0,0,0,0,0,0],C:[0,0,0,0,0,0,0,0,0,0],D:[0,0,0,0,0,0,0,0,0,0],E:[0,0,0,0,0,0,0,0,0,0],F:[0,0,0,0,0,0,0,0,0,0],G:[0,0,0,0,0,0,0,0,0,0]};
const INVITE_CODE = 'ALLAEEB-V7K2-0X9A';
UI.screens.stands = function(s){
  const seat = SAVE.ticket || null, M = typeof OFFICIAL_MATCH !== 'undefined' ? OFFICIAL_MATCH : null;
  const rows = Object.keys(SEAT_ROWS).map(r => el('div', {className:'srow'}, el('span', {className:'rlbl'}, r),
    ...Array.from({length:12}, (_, i) => {
      const id = r + (i + 1), price = r === 'A' ? 50 : r <= 'C' ? 35 : 20, cls = r === 'A' ? 'vvip' : r <= 'C' ? 'vip' : 'std';
      return el('button', {type:'button', className:`seat ${cls}${seat && seat.id === id ? ' on' : ''}`, ariaLabel:`مقعد ${id}`, onclick:() => { SAVE.ticket = {id, price}; persist(); this.go('stands'); }}, '');
    })));
  const emailIn = el('input', {type:'email', placeholder:'بريدك لاستلام التذكرة', ariaLabel:'البريد الإلكتروني', maxLength:120});
  const buy = async () => {
    if (!M) return toast('ما فيه مباراة رسمية الحين');
    if (!SAVE.ticket) return toast('اختر مقعد أولاً');
    const mail = emailIn.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return toast('اكتب بريداً صحيحاً');
    if (!SAVE.devMode && !spend(SAVE.ticket.price)) return;
    persist();
    const body = `تذكرتك لمباراة: ${M.home} × ${M.away}\nالموعد: ${M.time}\nالمقعد: ${SAVE.ticket.id}\nالمعلق: ${M.commentator} · الحكم: ${M.referee}\nطريقة الحضور: ادخل اللعبة من نفس الحساب واضغط «تذكرتي» في صفحة المدرجات قبل الموعد بعشر دقائق.`;
    const ok = await Mail.send(mail, 'تذكرتك لمباراة ملاعيب', body);
    toast(ok ? 'تم إرسال التذكرة على بريدك' : 'تم الحجز. البريد غير مفعّل بعد، والتذكرة ظاهرة في الصفحة');
    this.go('stands');
  };
  const codeIn = el('input', {placeholder:'ALLAEEB-XXXX-XXXX', ariaLabel:'كود الدعوة', maxLength:24});
  const devIn = el('input', {type:'password', placeholder:'كلمة المطور', ariaLabel:'كلمة المطور'});
  const unlockDev = async () => {
    if (!DEV_HASH) return toast('وضع المطور غير مفعّل');
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(devIn.value));
    const hex = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
    if (hex === DEV_HASH) { SAVE.devMode = true; persist(); toast('وضع المطور مفعّل: تذاكر بلا حدود'); this.go('stands'); } else toast('كلمة غير صحيحة');
  };
  s.append(el('h1', {className:'pg-title'}, 'المدرجات والتذاكر', el('span', {className:'pill'}, M ? 'مباراة رسمية' : 'لا توجد مباراة رسمية')));
  s.append(el('div', {className:'pg-2col'},
    card(el('b', {}, 'أرض الملعب'), el('div', {className:'pitch-bar'}, 'أرض الملعب'), ...rows, small('رمادي = عادي · بنفسجي = VIP · قوس قزح = VVIP · الأسعار من 20 إلى 50 ذهب.')),
    card(el('b', {}, 'تذكرتك'),
      M ? small(`${M.home} × ${M.away} · ${M.time}`) : small('التذاكر تُباع عند تحديد مباراة رسمية من المطور.'),
      seat ? el('div', {className:'ticket'}, el('b', {}, seat.id), small(`${seat.price} ذهب`)) : small('لم تختر مقعداً بعد'),
      M ? emailIn : null,
      M ? btn(SAVE.devMode ? 'احجز مجاناً (مطور)' : 'احجز التذكرة', buy, 'primary') : null,
      el('hr'), el('b', {}, 'عندك كود دعوة؟'), codeIn, btn('تفعيل', () => { if (codeIn.value.trim().toUpperCase() === INVITE_CODE) { SAVE.ticket = {id:'A4', price:0}; persist(); toast('تم تفعيل الدعوة: مقعد VVIP'); this.go('stands'); } else toast('الكود غير صحيح'); }, 'small'),
      el('hr'), small('وضع المطور:'), devIn, btn('فتح', unlockDev, 'small'))));
};

const NEWS = [
  {tag:'عاجل', c:'#ff4fa3', t:'حدث الشهر: كأس اليوم الوطني', d:'اختاره أقوى 10 لاعبين بالتصويت.'},
  {tag:'قرار الحكم', c:'#ff8a1c', t:'طرد الحكم أبو صافرة بعد تحكيم غير عادل', d:'أثار غضب الجماهير، والنتيجة تبقى كما هي.'},
  {tag:'دوري اللعيب', c:'#7c4dff', t:'الجولة 1: نادي الأبطال 1-2 صقور الحارة', d:'فوز يقرّب الفريق من المجد.'}
];
const MOMENT = ['كأس اليوم الوطني', 'ليلة النيون', 'تحدي الصحراء'];
const BASE_VOTES = {'كأس اليوم الوطني':4, 'ليلة النيون':3, 'تحدي الصحراء':2};

/* تحميل صورة من canvas */
function saveCanvas(c, name){
  const a = document.createElement('a'); a.download = name; a.href = c.toDataURL('image/png');
  document.body.append(a); a.click(); a.remove();
}
/* بطاقة خبر بصورة جاهزة للنشر */
function newsImage(n){
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1080, 1080); bg.addColorStop(0, '#231046'); bg.addColorStop(.55, '#7a1650'); bg.addColorStop(1, '#ff7a18');
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = n.c; g.fillRect(0, 0, 1080, 150); g.fillStyle = '#111'; g.font = '700 70px Lalezar,Tahoma'; g.textAlign = 'right'; g.direction = 'rtl'; g.fillText(n.tag, 1020, 100);
  g.fillStyle = '#c6ff00'; g.font = '200px Lalezar,Tahoma'; g.textAlign = 'center'; g.fillText('ملاعيب', 540, 480);
  g.fillStyle = '#fff'; g.font = '64px Lalezar,Tahoma'; g.fillText(n.t, 540, 660, 960);
  g.font = '44px Lalezar,Tahoma'; g.fillStyle = '#ffe7f5'; g.fillText(n.d, 540, 760, 960);
  g.font = '40px Lalezar,Tahoma'; g.fillStyle = '#c6ff00'; g.fillText('كورة على أصولها · ملاعيب', 540, 1000);
  return c;
}
/* لقطة الشهر بالتصميم */
function momentImage(){
  const c = document.createElement('canvas'); c.width = 1200; c.height = 800; const g = c.getContext('2d');
  g.fillStyle = '#1f8a4c'; g.fillRect(0, 0, 1200, 800);
  g.strokeStyle = '#c6ff00'; g.lineWidth = 8; g.setLineDash([18, 14]); g.beginPath(); g.arc(600, 620, 420, Math.PI, 0); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.direction = 'rtl'; g.font = '110px Lalezar,Tahoma'; g.fillText('ليث الحارة · 38 متراً', 600, 420);
  g.font = '50px Lalezar,Tahoma'; g.fillStyle = '#c6ff00'; g.fillText('لقطة الشهر · ملاعيب', 600, 540);
  return c;
}

UI.screens.news = function(s){
  const votes = {...BASE_VOTES, ...(SAVE.votes || {})};
  const voted = SAVE.votedMoment;
  const copy = async txt => { try { await navigator.clipboard.writeText(txt); toast('تم نسخ الكابشن'); } catch(e) { toast('ما قدرت أنسخ، انسخ يدوياً'); } };
  const act = (a, n) => {
    if (a === 'كابشن') return copy(`${n.t}\n${n.d}\n#ملاعيب #كورة_على_أصولها`);
    if (a === 'صورة للنشر') return saveCanvas(newsImage(n), 'malaeeb-news.png');
    if (a === 'أرسل للمطور') return window.location.href = `mailto:${DEV_MAIL}?subject=${encodeURIComponent('خبر للمطور: ' + n.t)}&body=${encodeURIComponent(n.t + '\n' + n.d)}`;
  };
  s.append(el('h1', {className:'pg-title'}, 'أخبار اللعيب', el('span', {className:'pill'}, 'أرسل الجديد للمطور')));
  s.append(el('div', {className:'pg-2col'},
    el('div', {className:'news-col'}, ...NEWS.map(n => el('div', {className:'news'}, el('div', {className:'news-h', style:`background:${n.c}`}, n.tag), el('b', {}, n.t), small(n.d),
      el('div', {className:'news-act'}, ...['كابشن', 'صورة للنشر', 'أرسل للمطور'].map(a => btn(a, () => act(a, n), 'small')))))),
    card(el('b', {}, 'لقطة الشهر'), el('div', {className:'moment'}, el('b', {}, 'ليث الحارة · 38 متراً')), btn('حمّل التصميم', () => saveCanvas(momentImage(), 'malaeeb-moment.png'), 'primary'),
    el('hr'), el('b', {}, 'تصويت حدث الشهر القادم (أقوى 10)'),
    ...MOMENT.map(n => el('div', {className:'vrow'}, el('span', {}, n), voted === n ? small(`✓ صوّتت · ${votes[n]}`) : btn(`صوّت · ${votes[n]}`, () => {
      if (SAVE.votedMoment) return toast('صوّتت بالفعل هذا الشهر');
      SAVE.votedMoment = n; SAVE.votes = {...votes, [n]: votes[n] + 1}; persist(); toast('تم تسجيل صوتك'); this.go('news'); }, 'small')))))); 
};

/* استوديو الاستراحة: يظهر في نص مباراة الدوري فقط */
const Studio = {
  show(done){
    if (document.getElementById('studiolay')) return;
    const box = el('div', {id:'studiolay', className:'introlay studio', role:'dialog', ariaLabel:'استوديو الاستراحة'},
      el('h2', {className:'st-h'}, 'استوديو اللعيب · استراحة'),
      el('div', {className:'an'}, el('span', {className:'an-ico'}, '🧔‍♂️'), el('div', {}, el('b', {}, 'محمد (محلل سعودي)'), el('p', {}, 'نادي الأبطال متقدم بالنتيجة، بس الشوط الثاني ما يرحم.'))),
      el('div', {className:'an'}, el('span', {className:'an-ico'}, '👨'), el('div', {}, el('b', {}, 'إسماعيل (محلل مصري)'), el('p', {}, 'بص يا محمد، الاستحواذ معاهم والخطورة واضحة.'))),
      btn('ابدأ الشوط الثاني', () => { box.remove(); done && done(); }, 'primary'));
    document.body.append(box);
  }
};

/* ---------- التدريب (داخل ناديي): تدريب يومي مجاني، وتمارين تسديد بالذهب، وتنبيه إذا غبت ---------- */
UI.screens.training = function(s){
  const T = SAVE.train, day = today(), freeLeft = T.d !== day, days = T.last ? Math.floor((Date.now() - T.last) / 86400000) : 0;
  const doTrain = (cost, gain) => { if (cost && !spend(cost)) return; T.acc = Math.min(100, T.acc + gain); T.d = day; T.last = Date.now(); persist(); toast(`دقة التسديد +${gain}%`); this.go('training'); };
  s.append(el('h1', {className:'pg-title'}, 'التدريب'));
  if (days >= 3) s.append(card(el('b', {}, 'لاعبوك يضعفون'), small(`غبت ${days} أيام بدون تدريب: انخفضت القوة ودقة التسديد.`)));
  s.append(el('div', {className:'pg-2col'},
    card(el('b', {}, `دقة التسديد ${T.acc}%`), el('progress', {max:100, value:T.acc, style:'width:100%'}), small('كل ما رفعت دقتك قلّت أخطاء تسديدك.')),
    card(el('b', {}, 'تدريب يومي'), small(freeLeft ? 'مجاني مرة باليوم' : 'تدربت اليوم، ارجع بكرة'), btn('تدرّب', () => doTrain(0, 2), freeLeft ? 'primary' : ''))),
  );
  s.append(card(el('b', {}, 'تمارين التسديد'), small('+6% دقة · 40 ذهب'), btn('ابدأ', () => doTrain(40, 6), 'small')));
};
