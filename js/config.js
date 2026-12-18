'use strict';
/* التصنيف العالمي: ضع هنا رابط قاعدة Firebase Realtime Database (مجاني) بدون / في النهاية.
   مثال: 'https://malaeeb-default-rtdb.firebaseio.com'  — الخطوات في ملف README (قسم التصنيف العالمي) */
const LB_URL = 'https://malaeeb-lb-default-rtdb.firebaseio.com';

/* مشتريات حقيقية عبر Gumroad (اختيارية). كل منتج لازم يكون Published ومفعّل فيه في تبويب Content:
   «Generate a unique license key per sale». ضع في pid معرّف المنتج (Product ID) من صفحة Content → License key.
   give: ما يحصل عليه اللاعب. scale:true يضرب الكمية بالدولارات المدفوعة (للمنتجات اللي السعر فيها «$1+»). */
const GUM = {
  verify:'https://api.gumroad.com/v2/licenses/verify',
  items:[
    {id:'zxubnlo', pid:'ichhW3J2016AoL4_ehKD9g==', n:'🧲 الكرة المغناطيسية', d:'تنجذب نحو المرمى — دائمة', give:{ball:'magnet'}},
    {id:'meifhy',  pid:'0K3tGdcpD08U6EsgHXDz1A==', n:'🪙 كيس الذهب', d:'1000 ذهب لكل دولار', give:{gold:1000}, scale:true},
    {id:'dvlggo',  pid:'riHyGLeEQ0aoCX5GI8p3hw==', n:'💰 ذهب', d:'2500 ذهب لكل دولار', give:{gold:2500}, scale:true},
    {id:'klrqoq',  pid:'RTzLcFS5hH3IdLX8I6Tgkw==', n:'🥸 اللاعب الشنب', d:'شكل لاعب بشنب — دائم', give:{style:'stache'}},
    {id:'dpvvs',   pid:'a9-MczFvy0weSTVgPkBzQg==', n:'📏 اللاعب الطويل', d:'شكل لاعب طويل — دائم', give:{style:'tall'}},
    {id:'wsdztt',  pid:'VLtd5QMutzKrU-Tcu-xwcQ==', n:'🛡️ درع الحماية', d:'3 دروع لكل دولار', give:{shields:3}, scale:true}
  ]
};

/* إعلانات المكافأة: أنشئ في Monetag > Direct Link رابطاً (Create new > Direct Link) وضعه هنا.
   اللاعب يضغط «شاهد إعلان»، يفتح الرابط في تبويب جديد، وبعد 15 ثانية ياخذ مكافأته. بدون رابط يبقى الزر معطلاً. */
const AD_DIRECT_URL = 'https://uplcm.com/4/12522263';
const AD_REWARD = {gems:2, gold:150, cooldown:180, daily:8, wait:15};
