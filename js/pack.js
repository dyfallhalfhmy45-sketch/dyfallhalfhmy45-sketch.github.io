'use strict';
/* فتح الباقات على طريقة ألعاب الكرة الكلاسيكية: باقة تهتز، وميض، بطاقة لاعب بدرجتها، واحتفاليته الخاصة */
const CELE_LIST = ['الركض بالقميص','السلتو الخلفي','الانزلاق على الركبة','الدوران','القفز العالي','رقصة الفرحة','الزحف على العشب','رفع الكأس','الحضن الجماعي','التصفيق للجمهور','القفزة المزدوجة','رقصة الطائرة'];
const TIERS = [[90, 'legend', 'أسطوري'], [85, 'rare', 'نادر'], [75, 'gold', 'ذهبي'], [65, 'silver', 'فضي'], [0, 'bronze', 'برونزي']];
const tierOf = r => TIERS.find(t => r >= t[0]);
function cardEl(p, extra=''){
  const [, tcls, tlabel] = tierOf(p.r), KL = {totw:'فريق الأسبوع', icon:'أيقونة', hero:'بطل', occ:'بطاقة المناسبة'}, cls = p.kd || tcls, label = KL[p.kd] || tlabel, st = playerStats({...p, pos:CODE_OF[p.pos] || p.pos, seed:p.ce*13 + p.r});
  return el('div', {className:`fcard ${cls} ${extra}`},
    el('div', {className:'fc-top'}, el('b', {className:'fc-r'}, String(p.r)), el('i', {className:'fc-p'}, p.pos), el('span', {className:'fc-t'}, label)),
    el('div', {className:'fc-face cel'+(p.ce%3===0?' b1':p.ce%3===1?' b2':' b3')}, portrait(p)),
    el('div', {className:'fc-n'}, p.n),
    el('div', {className:'fc-s'}, ...st.map(([k, v]) => el('span', {}, el('b', {}, String(v)), ' ' + k))),
    el('div', {className:'fc-c'}, '🎉 ' + CELE_LIST[p.ce]));
}
const Pack = {
  open(premium, done, cur='gold'){
    if (cur !== 'free' && (cur === 'gems' ? !spend(0, premium ? 40 : 15) : !spend(premium ? 700 : 250))) return;
    const res = openPack(premium); syncClub(); persist();
    const old = $('#packlay'); if (old) old.remove();
    const o = el('div', {id:'packlay'}); document.body.append(o);
    const tier = tierOf(res.got.r)[1], hot = res.got.r >= 85;
    const box = el('div', {className:`pack ${premium ? 'prem' : ''} shake`}, el('div', {className:'pk-in'}, premium ? '⭐' : '📦'));
    const stage = el('div', {className:'pack-stage'}, box, el('p', {className:'mute'}, 'جاري فتح الباقة...'));
    o.replaceChildren(stage); SFX.play('whistle');
    const reveal = () => {
      SFX.play(hot ? 'goal' : 'power'); if (hot) FX.shake = 0;
      const flash = el('div', {className:`flash ${tier}`});
      /* دولخة: البطاقة تدور وتكبر قبل ما تستقر، زي فتح الباقات في ألعاب الكرة */
      const card = el('div', {className:'dolkha'}, cardEl(res.got, 'drop'));
      const msg = res.joined ? `🔥 انضم لتشكيلتك بدل ${res.old.n} (${res.old.r})` : `أضعف من ${res.old.n} (${res.old.r}) — انباع بـ 60 🪙`;
      stage.replaceChildren(...[flash, hot ? el('div', {className:'walk'}, '🚶 يمشي من النفق...') : null, card].filter(Boolean), el('p', {className:res.joined ? 'ok' : 'mute'}, msg),
        el('div', {className:'row'}, btn('تمام ✔', () => { o.remove(); done && done(); }, 'primary'), btn('افتح باقة ثانية', () => { o.remove(); done && done(true); }, 'small')));
      if (hot) for (let i = 0; i < 28; i++) stage.append(el('i', {className:'conf', style:`left:${Math.random()*100}%;animation-delay:${Math.random()*.8}s;background:hsl(${Math.random()*360} 90% 60%)`}));
    };
    setTimeout(() => box.classList.add('burst'), 1500); setTimeout(reveal, 2000);
  }
};
