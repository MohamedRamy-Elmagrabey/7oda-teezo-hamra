'use strict';

/* ============================================================
   supabase-config.js – اتحاد شباب الوطن - مصر  v7.0
   Supabase + Cloudinary + Helpers
   ============================================================ */

/* ─── Supabase ─── */
var SUPABASE_URL = 'https://eihrquhpnrsfjggrkzwm.supabase.co';
var SUPABASE_ANON_KEY = 'sb_publishable_1AiCPf7PHPHLvLDroTGLyg_cWK9Dvv4';
var supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* ─── Governorate codes ─── */
var GOV_CODES = {
  'AL':'الإسكندرية','CA':'القاهرة','QB':'القليوبية','MN':'المنوفية','SS':'جنوب سيناء'
};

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

/* ─── Helpers ─── */
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arabicDate(d) {
  if (!d) d = new Date();
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function esc(s) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(s || '')));
  return d.innerHTML;
}
function lsGet(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* ─── Upload image to Supabase Storage ─── */
async function uploadToSupabase(bucket, path, file) {
  const { data, error } = await supabaseClient.storage.from(bucket).upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: { publicUrl } } = supabaseClient.storage.from(bucket).getPublicUrl(path);
  return publicUrl;
}

/* ─── Delete image from Supabase Storage ─── */
async function deleteFromSupabase(bucket, path) {
  const { error } = await supabaseClient.storage.from(bucket).remove([path]);
  if (error) console.warn('delete error:', error);
}

/* ─── Resize image (client-side) ─── */
function resizeImg(dataUrl, maxW, maxH, quality) {
  if (!quality) quality = 0.82;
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

/* ─── Generate member_id from gov code + counter ─── */
async function generateMemberId(govCode) {
  // Count existing members in this governorate
  const { count, error } = await supabaseClient
    .from('members')
    .select('*', { count: 'exact', head: true })
    .eq('gov_code', govCode);
  const num = (count || 0) + 1;
  return govCode + '-' + String(num).padStart(4, '0');
}

/* ─── Generate QR code data (URL to card page) ─── */
function memberCardUrl(memberId) {
  return window.location.origin + '/files-v3/card.html?id=' + memberId;
}

/* ─── Get governorate name from code ─── */
function govName(code) {
  return GOV_CODES[code] || code;
}
