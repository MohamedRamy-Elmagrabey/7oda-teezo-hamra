'use strict';

/* ============================================================
   admin-members.js – أعضاء + تقييمات + فعاليات + تصنيف
   ============================================================ */

var _addMemberImgFile = null;

/* ─── Load members list ─── */
async function loadMembers() {
  var wrap = document.getElementById('membersTableWrap');
  if (!wrap) return;
  wrap.innerHTML = '<p style="color:var(--tl);text-align:center;padding:1rem"><i class="fas fa-spinner fa-pulse"></i> جاري التحميل...</p>';
  try {
    var q = supabaseClient.from('members').select('*').order('created_at', { ascending: false });
    var { data, error } = await q;
    if (error) throw error;
    window._allMembers = data || [];
    filterMembers();
  } catch(e) {
    wrap.innerHTML = '<p style="color:var(--err)">❌ فشل التحميل: ' + esc(e.message) + '</p>';
  }
}

/* ─── Filter members (search + status + gov) ─── */
function filterMembers() {
  var data = window._allMembers || [];
  var q = (document.getElementById('membersSearch').value || '').trim();
  var st = document.getElementById('membersFilterStatus').value;
  var gv = document.getElementById('membersFilterGov').value;
  if (q) { var lq = q.toLowerCase(); data = data.filter(m => m.member_id.toLowerCase().includes(lq) || m.name.toLowerCase().includes(lq)); }
  if (st !== 'all') data = data.filter(m => m.status === st);
  if (gv !== 'all') data = data.filter(m => m.gov_code === gv);
  renderMembersTable(data);
}

/* ─── Render members table ─── */
function renderMembersTable(data) {
  var wrap = document.getElementById('membersTableWrap');
  if (!data || !data.length) { wrap.innerHTML = '<p style="color:var(--tl);text-align:center;padding:2rem">لا يوجد أعضاء</p>'; return; }
  var rows = data.map(m => {
    var cardLink = `<a href="card.html?id=${esc(m.member_id)}" target="_blank" class="btn btn-outline btn-sm" style="padding:.2rem .5rem;font-size:.72rem"><i class="fas fa-id-card"></i></a>`;
    var statusBadge = m.status === 'approved' ? '<span style="color:var(--ok);font-weight:700">✔ مقبول</span>'
      : m.status === 'rejected' ? '<span style="color:var(--err);font-weight:700">✘ مرفوض</span>'
      : '<span style="color:#f59e0b;font-weight:700">⏳ معلق</span>';
    var actions = `<div style="display:flex;gap:3px;flex-wrap:wrap">
      ${cardLink}
      ${m.status !== 'approved' ? `<button class="btn btn-primary btn-sm" style="padding:.2rem .5rem;font-size:.72rem" onclick="approveMember('${m.member_id}')"><i class="fas fa-check"></i></button>` : ''}
      ${m.status === 'approved' ? `<button class="btn btn-danger btn-sm" style="padding:.2rem .5rem;font-size:.72rem" onclick="rejectMember('${m.member_id}')"><i class="fas fa-ban"></i></button>` : ''}
      ${m.photo_url ? `<button class="btn btn-ghost btn-sm" style="padding:.2rem .5rem;font-size:.72rem;color:var(--err)" onclick="deleteMemberPhoto('${m.member_id}')" title="مسح الصورة"><i class="fas fa-trash"></i></button>` : ''}
    </div>`;
    return `<tr style="border-bottom:1px solid var(--mg)">
      <td style="padding:.35rem .5rem;white-space:nowrap;font-weight:700;font-size:.82rem">${esc(m.member_id)}</td>
      <td style="padding:.35rem .5rem;white-space:nowrap;font-size:.82rem">${esc(m.name)}</td>
      <td style="padding:.35rem .5rem;font-size:.78rem">${esc(m.national_id || '—')}</td>
      <td style="padding:.35rem .5rem;font-size:.78rem">${govName(m.gov_code || '')}</td>
      <td style="padding:.35rem .5rem;font-size:.78rem">${m.total_score || 0}</td>
      <td style="padding:.35rem .5rem;font-size:.78rem">${statusBadge}</td>
      <td style="padding:.35rem .5rem">${actions}</td>
    </tr>`;
  }).join('');
  wrap.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:.82rem">
    <thead><tr style="background:var(--og);position:sticky;top:0">
      <th style="padding:.4rem .5rem;text-align:right">رقم العضوية</th>
      <th style="padding:.4rem .5rem;text-align:right">الاسم</th>
      <th style="padding:.4rem .5rem;text-align:right">القومي</th>
      <th style="padding:.4rem .5rem;text-align:right">المحافظة</th>
      <th style="padding:.4rem .5rem;text-align:right">النقاط</th>
      <th style="padding:.4rem .5rem;text-align:right">الحالة</th>
      <th style="padding:.4rem .5rem;text-align:center">إجراءات</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <p style="font-size:.78rem;color:var(--tl);margin-top:.5rem">إجمالي: ${data.length}</p>`;
}

/* ─── Approve member ─── */
async function approveMember(memberId) {
  if (!confirm('قبول العضو ' + memberId + '؟ سيتم إنشاء الكارنيه.')) return;
  try {
    var { error } = await supabaseClient.from('members').update({ status: 'approved' }).eq('member_id', memberId);
    if (error) throw error;
    toast('✔ تم قبول العضو ' + memberId);
    loadMembers();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
}

/* ─── Reject member ─── */
async function rejectMember(memberId) {
  if (!confirm('رفض العضو ' + memberId + '؟')) return;
  try {
    var { error } = await supabaseClient.from('members').update({ status: 'rejected' }).eq('member_id', memberId);
    if (error) throw error;
    toast('تم رفض العضو ' + memberId);
    loadMembers();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
}

/* ─── Delete member photo ─── */
async function deleteMemberPhoto(memberId) {
  if (!confirm('مسح صورة العضو ' + memberId + '؟')) return;
  try {
    var { data, error } = await supabaseClient.from('members').select('photo_url').eq('member_id', memberId).single();
    if (error || !data || !data.photo_url) throw error || new Error('no photo');
    var url = data.photo_url;
    if (url.indexOf(SUPABASE_URL) > -1) {
      var parts = url.split('/');
      var bucket = 'member-photos';
      var idx = parts.indexOf(bucket);
      if (idx > -1) {
        var path = parts.slice(idx + 1).join('/');
        await deleteFromSupabase(bucket, path);
      }
    }
    await supabaseClient.from('members').update({ photo_url: null }).eq('member_id', memberId);
    toast('تم مسح الصورة');
    loadMembers();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
}

/* ─── Open add member modal ─── */
function openAddMemberModal() {
  document.getElementById('addMemberModal').style.display = 'flex';
  document.getElementById('amName').value = '';
  document.getElementById('amNational').value = '';
  document.getElementById('amPhone').value = '';
  document.getElementById('amWhatsapp').value = '';
  document.getElementById('amAddress').value = '';
  document.getElementById('amQual').value = '';
  document.getElementById('amImgPreview').style.display = 'none';
  _addMemberImgFile = null;
  // Fill governorates
  var sel = document.getElementById('amGov');
  sel.innerHTML = '<option value="">-- اختر --</option>';
  Object.keys(GOV_CODES).forEach(k => { sel.innerHTML += '<option value="' + k + '">' + GOV_CODES[k] + '</option>'; });
}

function handleAddMemberImg(e) {
  var file = e.target.files[0];
  if (!file) return;
  _addMemberImgFile = file;
  var reader = new FileReader();
  reader.onload = function(ev) {
    document.getElementById('amPreviewImg').src = ev.target.result;
    document.getElementById('amImgPreview').style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function clearAddMemberImg() {
  _addMemberImgFile = null;
  document.getElementById('amImgFile').value = '';
  document.getElementById('amImgPreview').style.display = 'none';
}

/* ─── Save new member ─── */
async function saveNewMember() {
  var name = document.getElementById('amName').value.trim();
  var national = document.getElementById('amNational').value.trim();
  var gov = document.getElementById('amGov').value;
  var phone = document.getElementById('amPhone').value.trim();
  var whatsapp = document.getElementById('amWhatsapp').value.trim();
  var address = document.getElementById('amAddress').value.trim();
  var qual = document.getElementById('amQual').value.trim();
  if (!name || name.length < 4) { toast('الاسم الرباعي مطلوب', 'err'); return; }
  if (!/^\d{14}$/.test(national)) { toast('الرقم القومي 14 رقم', 'err'); return; }
  if (!gov) { toast('اختر المحافظة', 'err'); return; }
  var btn = document.querySelector('#addMemberModal .btn-primary');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> جاري...';
  try {
    var memberId = await generateMemberId(gov);
    var photoUrl = null;
    if (_addMemberImgFile) {
      // Upload to Supabase Storage
      var ext = _addMemberImgFile.name.split('.').pop() || 'jpg';
      var path = memberId + '/' + Date.now() + '.' + ext;
      photoUrl = await uploadToSupabase('member-photos', path, _addMemberImgFile);
    }
    var { error } = await supabaseClient.from('members').insert({
      member_id: memberId, name: name, national_id: national,
      gov_code: gov, phone: phone, whatsapp: whatsapp,
      address: address, qualification: qual,
      photo_url: photoUrl, status: 'approved', total_score: 0
    });
    if (error) throw error;
    toast('✔ تم إضافة العضو ' + memberId);
    closeModal('addMemberModal');
    loadMembers();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
  btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> حفظ العضو';
}

/* ─── EVALUATIONS ─── */
var _evalMember = null;

async function searchEvalMember() {
  var q = document.getElementById('evalSearch').value.trim();
  var info = document.getElementById('evalMemberInfo');
  var btn = document.getElementById('evalBtn');
  if (!q) { info.textContent = ''; btn.disabled = true; _evalMember = null; document.getElementById('evalHistory').innerHTML = ''; return; }
  try {
    var { data, error } = await supabaseClient.from('members').select('*').eq('member_id', q).single();
    if (error || !data) { info.textContent = '❌ لا يوجد عضو بهذا الرقم'; btn.disabled = true; _evalMember = null; return; }
    _evalMember = data;
    info.innerHTML = '👤 <strong>' + esc(data.name) + '</strong> — ' + esc(data.member_id) + ' — النقاط: ' + (data.total_score || 0);
    btn.disabled = false;
    loadEvalHistory(data.member_id);
  } catch(e) { info.textContent = '❌ خطأ في البحث'; btn.disabled = true; _evalMember = null; }
}

async function loadEvalHistory(memberId) {
  var el = document.getElementById('evalHistory');
  el.innerHTML = '<p style="color:var(--tl);font-size:.82rem"><i class="fas fa-spinner fa-pulse"></i> جاري...</p>';
  try {
    var { data, error } = await supabaseClient.from('evaluations').select('*').eq('member_id', memberId).order('created_at', { ascending: false });
    if (error) throw error;
    if (!data || !data.length) { el.innerHTML = '<p style="color:var(--tl);font-size:.82rem">لا توجد تقييمات سابقة</p>'; return; }
    var avg = data.reduce((s, e) => s + e.score, 0) / data.length;
    el.innerHTML = '<p style="font-size:.82rem;margin-bottom:.5rem"><strong>متوسط التقييم:</strong> ' + avg.toFixed(1) + ' / 100 — (' + data.length + ' تقييم)</p>';
    el.innerHTML += data.map(e => {
      return '<div style="background:var(--og);border:1px solid var(--mg);border-radius:8px;padding:.5rem .75rem;margin-bottom:.4rem;display:flex;align-items:center;gap:.75rem;font-size:.82rem">' +
        '<span style="font-weight:700;color:' + (e.score >= 70 ? 'var(--ok)' : e.score >= 40 ? '#f59e0b' : 'var(--err)') + '">' + e.score + '</span>' +
        '<span style="flex:1;color:var(--tm)">' + esc(e.notes || '—') + '</span>' +
        '<span style="font-size:.72rem;color:var(--tl)">' + esc(e.evaluator || '') + '</span>' +
        '<span style="font-size:.7rem;color:var(--tl)">' + new Date(e.created_at).toLocaleDateString('ar-EG') + '</span>' +
      '</div>';
    }).join('');
  } catch(e) { el.innerHTML = '<p style="color:var(--err)">❌ خطأ</p>'; }
}

function openEvalModal() {
  if (!_evalMember) return;
  document.getElementById('evalMemberId').value = _evalMember.member_id;
  document.getElementById('evalModalTitle').textContent = _evalMember.member_id + ' - ' + _evalMember.name;
  document.getElementById('evalScore').value = '';
  document.getElementById('evalNotes').value = '';
  document.getElementById('evalModal').style.display = 'flex';
}

async function submitEval() {
  var memberId = document.getElementById('evalMemberId').value;
  var score = parseFloat(document.getElementById('evalScore').value);
  var notes = document.getElementById('evalNotes').value.trim();
  if (isNaN(score) || score < 0 || score > 100) { toast('الدرجة من 0 إلى 100', 'err'); return; }
  try {
    var { error } = await supabaseClient.from('evaluations').insert({
      member_id: memberId, score: score, notes: notes || null,
      evaluator: adminEmail || 'HR'
    });
    if (error) throw error;
    // Update total_score in members
    var { data: evals } = await supabaseClient.from('evaluations').select('score').eq('member_id', memberId);
    var total = evals ? evals.reduce((s, e) => s + e.score, 0) : 0;
    var avg = evals && evals.length ? Math.round(total / evals.length) : score;
    await supabaseClient.from('members').update({ total_score: avg }).eq('member_id', memberId);
    toast('✔ تم إضافة التقييم');
    closeModal('evalModal');
    searchEvalMember();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
}

/* ─── EVENTS ─── */
var _eventImgFile = null;

function handleEventImg(e) {
  var file = e.target.files[0];
  if (!file) return;
  _eventImgFile = file;
  var reader = new FileReader();
  reader.onload = function(ev) {
    document.getElementById('evPreviewImg').src = ev.target.result;
    document.getElementById('evImgPreview').style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function clearEventImg() {
  _eventImgFile = null;
  document.getElementById('evImgFile').value = '';
  document.getElementById('evImgPreview').style.display = 'none';
}

async function publishEvent() {
  var title = document.getElementById('evTitle').value.trim();
  var desc = document.getElementById('evDesc').value.trim();
  var date = document.getElementById('evDate').value;
  var loc = document.getElementById('evLocation').value.trim();
  if (!title) { toast('عنوان الفعالية مطلوب', 'err'); return; }
  var btn = document.querySelector('#page-events .btn-primary');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-pulse"></i> جاري...';
  try {
    var imgUrl = null;
    if (_eventImgFile) {
      var ext = _eventImgFile.name.split('.').pop() || 'jpg';
      var path = 'events/' + Date.now() + '.' + ext;
      imgUrl = await uploadToSupabase('event-images', path, _eventImgFile);
    }
    var { error } = await supabaseClient.from('events').insert({
      title: title, description: desc, date: date || null,
      location: loc || null, image_url: imgUrl
    });
    if (error) throw error;
    toast('✔ تم نشر الفعالية');
    document.getElementById('evTitle').value = '';
    document.getElementById('evDesc').value = '';
    document.getElementById('evDate').value = '';
    document.getElementById('evLocation').value = '';
    clearEventImg();
    loadEvents();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
  btn.disabled = false; btn.innerHTML = '<i class="fas fa-paper-plane"></i> نشر الفعالية';
}

async function loadEvents() {
  var el = document.getElementById('eventsList');
  if (!el) return;
  try {
    var { data, error } = await supabaseClient.from('events').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    if (!data || !data.length) { el.innerHTML = '<p style="color:var(--tl);text-align:center;padding:1rem">لا توجد فعاليات</p>'; return; }
    el.innerHTML = data.map(ev => {
      return `<div class="item-row">
        <div class="item-thumb">${ev.image_url ? '<img src="' + esc(ev.image_url) + '" alt="" />' : '<i class="fas fa-calendar-alt"></i>'}</div>
        <div class="item-info"><strong>${esc(ev.title)}</strong><span>${esc(ev.date || '')} ${ev.location ? '· ' + esc(ev.location) : ''}</span></div>
        <div class="item-actions">
          <button class="btn btn-danger btn-sm" onclick="deleteEvent(${ev.id})"><i class="fas fa-trash"></i></button>
        </div>
      </div>`;
    }).join('');
  } catch(e) { el.innerHTML = '<p style="color:var(--err)">❌ خطأ</p>'; }
}

async function deleteEvent(id) {
  if (!confirm('حذف الفعالية؟')) return;
  try {
    var { error } = await supabaseClient.from('events').delete().eq('id', id);
    if (error) throw error;
    toast('تم الحذف');
    loadEvents();
  } catch(e) { toast('❌ ' + e.message, 'err'); }
}

/* ─── RANKINGS ─── */
async function loadRankings() {
  var el = document.getElementById('rankingsContent');
  if (!el) return;
  try {
    // Get top members per governorate
    var govCodes = Object.keys(GOV_CODES);
    var html = '';
    for (var g of govCodes) {
      var { data, error } = await supabaseClient
        .from('members')
        .select('member_id, name, total_score')
        .eq('gov_code', g)
        .eq('status', 'approved')
        .order('total_score', { ascending: false })
        .limit(3);
      if (error) continue;
      var gname = GOV_CODES[g];
      if (!data || !data.length) {
        html += '<div style="margin-bottom:1.5rem"><h3 style="font-size:.9rem;font-weight:800;margin-bottom:.4rem;color:var(--td)">' + gname + '</h3><p style="font-size:.8rem;color:var(--tl)">لا يوجد أعضاء بعد</p></div>';
        continue;
      }
      html += '<div style="margin-bottom:1.5rem"><h3 style="font-size:.9rem;font-weight:800;margin-bottom:.4rem;color:var(--td)">' + gname + '</h3>';
      html += '<table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead><tr style="background:var(--og)"><th style="padding:.3rem .5rem;text-align:right">#</th><th style="padding:.3rem .5rem;text-align:right">الاسم</th><th style="padding:.3rem .5rem;text-align:right">رقم العضوية</th><th style="padding:.3rem .5rem;text-align:center">النقاط</th></tr></thead><tbody>';
      data.forEach((m, i) => {
        var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
        html += '<tr style="border-bottom:1px solid var(--mg)"><td style="padding:.3rem .5rem">' + medal + '</td><td style="padding:.3rem .5rem">' + esc(m.name) + '</td><td style="padding:.3rem .5rem">' + esc(m.member_id) + '</td><td style="padding:.3rem .5rem;text-align:center;font-weight:700;color:var(--p)">' + (m.total_score || 0) + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    el.innerHTML = html;
  } catch(e) { el.innerHTML = '<p style="color:var(--err)">❌ خطأ</p>'; }
}

/* ─── Top members overall ─── */
async function loadTopOverall() {
  var el = document.getElementById('topMembersOverall');
  if (!el) return;
  try {
    var { data, error } = await supabaseClient
      .from('members')
      .select('member_id, name, total_score, gov_code')
      .eq('status', 'approved')
      .order('total_score', { ascending: false })
      .limit(10);
    if (error) throw error;
    if (!data || !data.length) { el.innerHTML = '<p style="color:var(--tl)">لا يوجد أعضاء</p>'; return; }
    var rows = data.map((m, i) => {
      var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
      return '<tr style="border-bottom:1px solid var(--mg)"><td style="padding:.3rem .5rem">' + medal + '</td><td style="padding:.3rem .5rem">' + esc(m.name) + '</td><td style="padding:.3rem .5rem">' + esc(m.member_id) + '</td><td style="padding:.3rem .5rem">' + govName(m.gov_code) + '</td><td style="padding:.3rem .5rem;text-align:center;font-weight:700;color:var(--p)">' + (m.total_score || 0) + '</td></tr>';
    }).join('');
    el.innerHTML = '<table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead><tr style="background:var(--og)"><th style="padding:.3rem .5rem;text-align:right">#</th><th style="padding:.3rem .5rem;text-align:right">الاسم</th><th style="padding:.3rem .5rem;text-align:right">رقم العضوية</th><th style="padding:.3rem .5rem;text-align:right">المحافظة</th><th style="padding:.3rem .5rem;text-align:center">النقاط</th></tr></thead><tbody>' + rows + '</tbody></table>';
  } catch(e) { el.innerHTML = '<p style="color:var(--err)">❌ خطأ</p>'; }
}

/* ─── Fill governorates filter ─── */
(function fillGovFilters() {
  var fill = function(selId) {
    var sel = document.getElementById(selId);
    if (!sel) return;
    Object.keys(GOV_CODES).forEach(k => { sel.innerHTML += '<option value="' + k + '">' + GOV_CODES[k] + '</option>'; });
  };
  fill('membersFilterGov');
})();

/* ─── Override showPage to trigger load on tab switch ─── */
(function patchShowPage() {
  var orig = window.showPage;
  if (!orig) return;
  window.showPage = function(name) {
    orig(name);
    if (name === 'members') loadMembers();
    if (name === 'evaluations') { document.getElementById('evalHistory').innerHTML = ''; }
    if (name === 'events') loadEvents();
    if (name === 'rankings') { loadRankings(); loadTopOverall(); }
  };
})();

/* ─── Close modal helper ─── */
function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}
