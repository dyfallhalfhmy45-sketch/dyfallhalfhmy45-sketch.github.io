'use strict';
/* التصنيف العالمي: ضع هنا رابط قاعدة Firebase Realtime Database (مجاني) بدون / في النهاية.
   مثال: 'https://malaeeb-default-rtdb.firebaseio.com'  — الخطوات في ملف README (قسم التصنيف العالمي) */
/* تسجيل الدخول بحساب Google (معرّف العميل عام وآمن للنشر، ما فيه سر) */
const GOOGLE_CLIENT_ID = '660619844333-22bkq61k7e9ndcepmhggqhi4si63qv5h.apps.googleusercontent.com';
const LB_URL = 'https://malaeeb-lb-default-rtdb.firebaseio.com';

/* مشتريات حقيقية عبر Gumroad (اختيارية). كل منتج لازم يكون Published ومفعّل فيه في تبويب Content:
   «Generate a unique license key per sale». ضع في pid معرّف المنتج (Product ID) من صفحة Content → License key.
   give: ما يحصل عليه اللاعب. scale:true يضرب الكمية بالدولارات المدفوعة (للمنتجات اللي السعر فيها «$1+»). */
const GUM = {
  verify:'https://api.gumroad.com/v2/licenses/verify',
  items:[
    {id:'zxubnlo', pid:'ichhW3J2016AoL4_ehKD9g==', n:'🧲 الكرة المغناطيسية', d:'تنجذب نحو المرمى — دائمة', give:{ball:'magnet'}},
    {id:'meifhy',  pid:'0K3tGdcpD08U6EsgHXDz1A==', n:'🪙 كيس الذهب', d:'200 ذهب لكل دولار', give:{gold:200}, scale:true},
    {id:'dvlggo',  pid:'riHyGLeEQ0aoCX5GI8p3hw==', n:'💰 ذهب', d:'300 ذهب لكل دولار', give:{gold:300}, scale:true},
    {id:'klrqoq',  pid:'RTzLcFS5hH3IdLX8I6Tgkw==', n:'🥸 اللاعب الشنب', d:'شكل لاعب بشنب — دائم', give:{style:'stache'}},
    {id:'dpvvs',   pid:'a9-MczFvy0weSTVgPkBzQg==', n:'📏 اللاعب الطويل', d:'شكل لاعب طويل — دائم', give:{style:'tall'}},
    {id:'wsdztt',  pid:'VLtd5QMutzKrU-Tcu-xwcQ==', n:'🛡️ درع الحماية', d:'3 دروع لكل دولار', give:{shields:3}, scale:true}
  ]
};

/* إعلانات المكافأة: أنشئ في Monetag > Direct Link رابطاً (Create new > Direct Link) وضعه هنا.
   اللاعب يضغط «شاهد إعلان»، يفتح الرابط في تبويب جديد، وبعد 15 ثانية ياخذ مكافأته. بدون رابط يبقى الزر معطلاً. */
const AD_DIRECT_URL = '';   // فارغ = أزرار «شاهد إعلان» مخفية. ضع هنا رابط إعلان مكافأة موثوق عند توفره
const AD_REWARD = {gems:2, gold:150, cooldown:180, daily:8, wait:15};

/* لوحات الإعلانات داخل الملعب (فوق الخط الأحمر): نصوص رعاة/دعاية تظهر مع شعارات الحارة */
const SPONSORS = ['🛒 متجر ملاعيب','⭐ ادعم اللعبة'];

/* إعلانات Adsterra (تظهر فقط في الصفحة الرئيسية والمتجر، ولا تظهر أثناء المباراة).
   rect300.key: مفتاح إعلان 300x250 (الجزء الأول من الكود قبل invoke). إذا كان فارغاً لا يظهر هذا الإعلان. */
const ADSTERRA = {
  banner320: {key:'b7feaa334d90bb8f159f5f7a459115e2', src:'https://bauval.org/22/b7feaa334d90bb8f159f5f7a459115e2', w:320, h:50},
  rect300:   {key:'07e232aed456f2b8cb5c28e641cfba7a', src:'https://bauval.org/22/07e232aed456f2b8cb5c28e641cfba7a', w:300, h:250},
  native:    {src:'https://bauval.org/21/3fb41bb472077bde6c36fd6b1639eb6f', box:'container-3fb41bb472077bde6c36fd6b1639eb6f'}
};
