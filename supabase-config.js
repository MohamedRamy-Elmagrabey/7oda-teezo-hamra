'use strict';

/* ============================================================
   supabase-config.js – البيانات الأساسية للموقع
   ============================================================ */

/* ─── Default committees ─── */
var DEFAULT_COMMITTEES = [
  {id:'c1',name:'الشباب والرياضة',icon:'fas fa-running',shortDesc:'دعم الأنشطة الرياضية واكتشاف المواهب الرياضية',fullDesc:'هي لجنة تعمل على دعم وتدريب الشباب في جميع الألعاب الرياضية وعمل مسابقات وبطولات لاكتشاف الموهوبين رياضياً.'},
  {id:'c2',name:'التنظيم',icon:'fas fa-sitemap',shortDesc:'تنظيم الفعاليات والمؤتمرات والإشراف على سير الأنشطة',fullDesc:'هم واجهة الفريق التي تتعامل مع الزوار. يفترض على أعضاء اللجنة التنظيمية الالتزام بزي محدد في الفعاليات والأسلوب الراقي والتعامل السليم مع الضغط.'},
  {id:'c3',name:'الموارد البشرية',icon:'fas fa-users-cog',shortDesc:'إدارة الأعضاء ورعايتهم وتطوير الكوادر البشرية للاتحاد',fullDesc:'تستخدم الموارد البشرية لوصف كل الأشخاص الذين يعملون في الاتحاد والقسم المسؤول عن إدارة جميع الأمور المتعلقة بالأعضاء.'},
  {id:'c4',name:'العلاقات العامة',icon:'fas fa-handshake',shortDesc:'بناء الشراكات والتواصل الخارجي وتمثيل الاتحاد',fullDesc:'هي اللجنة المسئولة عن اختيار أنسب الوسائل للتعامل الناجح المتبادل بين فرق الاتحاد وبعضها والوسائل المناسبة للتواصل مع الجمهور. مسئولة عن اكتساب سمعة إيجابية في المجتمع، ونقل صورة للأنشطة والخدمات التي يقدمها الاتحاد.'},
  {id:'c5',name:'الميديا والإعلام',icon:'fas fa-bullhorn',shortDesc:'التصاميم والمحتوى البصري والتغطية الإعلامية وإدارة المنصات',fullDesc:'تتولى التصاميم وفقاً للمعايير وإعداد محتوى مبتكر بشكل احترافي، إلى جانب التغطية الشاملة لأنشطة وفعاليات الاتحاد وإدارة المنصات الرقمية ونشر الأخبار.'},
  {id:'c6',name:'التدريب والتثقيف',icon:'fas fa-chalkboard-teacher',shortDesc:'التدريب على المهارات القيادية والتثقيف والتوعية المجتمعية',fullDesc:'تعمل على تدريب الشباب على المهارات القيادية والحياتية، ونشر التوعية المجتمعية، وتنظيم المحاضرات والورش التدريبية لتطوير قدرات الأعضاء.'}
];

var DEFAULT_NEWS = [
  {id:'n1',title:'إطلاق اتحاد شباب الوطن تحت رعاية وزارة الشباب والرياضة',desc:'تم الإعلان رسمياً عن تأسيس كيان اتحاد شباب الوطن ضمن مبادرة وزارة الشباب والرياضة المصرية.',date:'1 مايو 2026',img:'',imgPos:'center',pinned:false},
  {id:'n2',title:'انطلاق تشكيل اللجان المتخصصة للاتحاد',desc:'بدأ الاتحاد رسمياً في تشكيل لجانه الـ6 المتخصصة واستقبال المتقدمين للانضمام.',date:'15 مايو 2026',img:'',imgPos:'center',pinned:false},
  {id:'n3',title:'الاتحاد يستقبل طلبات الانضمام للأعضاء الجدد',desc:'فُتح باب التسجيل رسمياً للراغبين في الانضمام. تواصل معنا الآن وكن جزءاً من منظومة التغيير!',date:'20 مايو 2026',img:'',imgPos:'center',pinned:false}
];

var supabaseClient = null;

/* ─── Helpers ─── */
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arabicDate(d = new Date()) {
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function esc(s) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(s || '')));
  return d.innerHTML;
}
function lsGet(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* ─── Upload image (uses base64 directly) ─── */
async function uploadImage(fileName, dataUrl) {
  return dataUrl;
}

/* ─── Resize image ─── */
function resizeImg(dataUrl, maxW, maxH, quality = 0.82) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > maxW || h > maxH) { const r = Math.min(maxW / w, maxH / h); w = Math.round(w * r); h = Math.round(h * r); }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      res(c.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}
