/* ===== دليل مدارس المنطقة الوسطى — WtdOsama 2026 ===== */
'use strict';

const GRADE_LABELS = {0:'تمهيدي',1:'الأول',2:'الثاني',3:'الثالث',4:'الرابع',5:'الخامس',6:'السادس',7:'السابع',8:'الثامن',9:'التاسع',10:'العاشر',11:'الحادي عشر',12:'الثاني عشر'};
const STATUS_LABELS = {active:'عاملة', closed:'لا تعمل حالياً', construction:'قيد الإنشاء'};

const state = {
  query: '', city: '', grade: '', status: '', sort: 'id',
};

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const escapeHTML = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* ============ الزوار (عداد محلي) ============ */
(function visitorCounter(){
  const KEY = 'schools_visitor_count';
  let n = 0;
  try { n = parseInt(localStorage.getItem(KEY) || '0', 10) || 0; }
  catch { n = 0; }
  n += 1;
  try { localStorage.setItem(KEY, String(n)); } catch {}
  const el = $('#visitorCount'); if (el) el.textContent = n;
  const elF = $('#visitorCountFooter'); if (elF) elF.textContent = n;
})();

/* ============ المظهر (نهاري / ليلي) ============ */
const themeBtn = $('#themeBtn');
const moonIcon = $('#moonIcon');
const sunIcon = $('#sunIcon');
const THEME_KEY = 'schools_theme';

function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  if (moonIcon) moonIcon.hidden = theme === 'dark';
  if (sunIcon) sunIcon.hidden = theme !== 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1220' : '#0d47a1');
  try { localStorage.setItem(THEME_KEY, theme); } catch {}
}
(function initTheme(){
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch {}
  const preferred = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(saved || preferred);
})();
if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

/* ============ البحث والفلترة ============ */
const searchInput = $('#searchInput');
const clearSearchBtn = $('#clearSearch');
const cityFilter = $('#cityFilter');
const gradeFilter = $('#gradeFilter');
const statusFilter = $('#statusFilter');
const sortSelect = $('#sortSelect');
const resetBtn = $('#resetBtn');
const cardsEl = $('#cards');
const emptyState = $('#emptyState');
const resultsCount = $('#resultsCount');

function uniqueCities(){
  return [...new Set(SCHOOLS_DATA.map(s => s.city).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'ar'));
}
function populateCities(){
  if (!cityFilter) return;
  for (const city of uniqueCities()) {
    const opt = document.createElement('option');
    opt.value = city;
    opt.textContent = city;
    cityFilter.appendChild(opt);
  }
}

function matchesQuery(school, q){
  if (!q) return true;
  const hay = [school.name, school.city, school.address, school.principal, school.note, school.gradeMin, school.gradeMax, school.phone]
    .join(' ');
  return q.split(/\s+/).filter(Boolean).every(part => hay.includes(part));
}
function matchesGrade(school, g){
  if (g === '' || g == null) return true;
  const target = Number(g);
  return school.gradeMinN <= target && school.gradeMaxN >= target;
}
function getFiltered(){
  let list = SCHOOLS_DATA.filter(s =>
    matchesQuery(s, state.query) &&
    (!state.city || s.city === state.city) &&
    matchesGrade(s, state.grade) &&
    (!state.status || s.status === state.status)
  );
  switch (state.sort) {
    case 'name': list.sort((a,b) => a.name.localeCompare(b.name, 'ar')); break;
    case 'city': list.sort((a,b) => a.city.localeCompare(b.city, 'ar') || a.name.localeCompare(b.name, 'ar')); break;
    default: list.sort((a,b) => a.id - b.id);
  }
  return list;
}

function phoneBtn(s){
  return s.phone
    ? `<a class="btn btn-call" href="tel:${escapeHTML(s.phone)}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 11.91a16 16 0 0 0 6 6l3.27-1.27a2 2 0 0 1 2.11.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>اتصال</a>`
    : `<button class="btn btn-call" disabled>لا يوجد هاتف</button>`;
}
function waBtn(s){
  return s.whatsapp
    ? `<a class="btn btn-wa" href="https://wa.me/${escapeHTML(s.whatsapp)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6 0c-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.5-1.7-1.7-2-.2-.3 0-.4.1-.6.1-.1.3-.3.5-.5.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6 0-.2-.7-1.6-.9-2.2s-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.3 3.6 5.7 5 2 .9 2.9 1 3.9.9.6 0 1.8-.7 2.1-1.5.2-.7.2-1.4.2-1.5-.1-.2-.3-.3-.6-.4zM12 21c-1.9 0-3.7-.5-5.2-1.5L4 20l.7-2.6A8.8 8.8 0 1 1 12 21zm0-20C6 1 1 6 1 12c0 2.1.6 4.1 1.6 5.9L1 23l5.4-1.5A10.9 10.9 0 0 0 12 23c6 0 11-4.9 11-11S18 1 12 1z"/></svg>واتساب</a>`
    : `<button class="btn btn-wa" disabled>واتساب</button>`;
}

function cardHTML(s, i){
  const delay = Math.min(i * 40, 320);
  return `
  <article class="card" style="animation-delay:${delay}ms" data-id="${s.id}" tabindex="0" role="button" aria-label="عرض تفاصيل ${escapeHTML(s.name)}">
    <div class="card-head">
      <h3>${escapeHTML(s.name)}</h3>
      <span class="badge ${escapeHTML(s.status)}">${escapeHTML(STATUS_LABELS[s.status] || s.status)}</span>
    </div>
    <div class="row"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg><span><b>${escapeHTML(s.city || '—')}</b>${s.address ? ' · ' + escapeHTML(s.address) : ''}</span></div>
    <div class="row"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6.5 8-6.5s8 2.5 8 6.5"/></svg><span>${s.principal ? 'المدير/ة: <b>' + escapeHTML(s.principal) + '</b>' : 'بيانات المدير غير متوفرة'}</span></div>
    <div class="grades"><span class="grade-pill">من ${escapeHTML(s.gradeMin)} إلى ${escapeHTML(s.gradeMax)}</span>${s.note ? '<span class="grade-pill" title="ملاحظة">' + escapeHTML(s.note) + '</span>' : ''}</div>
    <div class="card-actions">${phoneBtn(s)}${waBtn(s)}<button class="btn btn-ghost details-btn" data-id="${s.id}">التفاصيل</button></div>
  </article>`;
}

function render(){
  const list = getFiltered();
  if (resultsCount) resultsCount.textContent = `عرض ${list.length} من ${SCHOOLS_DATA.length} مدرسة`;
  if (emptyState) emptyState.hidden = list.length !== 0;
  if (!cardsEl) return;
  cardsEl.innerHTML = list.map(cardHTML).join('');
}

function resetFilters(){
  state.query = ''; state.city = ''; state.grade = ''; state.status = ''; state.sort = 'id';
  if (searchInput) searchInput.value = '';
  if (clearSearchBtn) clearSearchBtn.hidden = true;
  if (cityFilter) cityFilter.value = '';
  if (gradeFilter) gradeFilter.value = '';
  if (statusFilter) statusFilter.value = '';
  if (sortSelect) sortSelect.value = 'id';
  render();
}
window.resetFilters = resetFilters;

if (searchInput) {
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value.trim();
    if (clearSearchBtn) clearSearchBtn.hidden = state.query.length === 0;
    render();
  });
}
if (clearSearchBtn) clearSearchBtn.addEventListener('click', () => { searchInput.value = ''; state.query = ''; clearSearchBtn.hidden = true; render(); searchInput.focus(); });
if (cityFilter) cityFilter.addEventListener('change', () => { state.city = cityFilter.value; render(); });
if (gradeFilter) gradeFilter.addEventListener('change', () => { state.grade = gradeFilter.value; render(); });
if (statusFilter) statusFilter.addEventListener('change', () => { state.status = statusFilter.value; render(); });
if (sortSelect) sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; render(); });
if (resetBtn) resetBtn.addEventListener('click', resetFilters);

/* ============ نافذة التفاصيل ============ */
const modal = $('#modal');
const modalBody = $('#modalBody');
const modalClose = $('#modalClose');
let lastFocus = null;

function openModal(id){
  const s = SCHOOLS_DATA.find(x => x.id === Number(id));
  if (!s || !modalBody) return;
  lastFocus = document.activeElement;
  modalBody.innerHTML = `
    <h2>${escapeHTML(s.name)}</h2>
    <p class="sub">${escapeHTML(s.city)}${s.address ? ' · ' + escapeHTML(s.address) : ''}</p>
    <div class="detail-grid">
      <div class="detail-item"><small>المدير / المديرة</small><b>${escapeHTML(s.principal) || '—'}</b></div>
      <div class="detail-item"><small>الهاتف / التواس</small><b>${escapeHTML(s.phone) || '—'}</b></div>
      <div class="detail-item"><small>من الصف</small><b>${escapeHTML(s.gradeMin)}</b></div>
      <div class="detail-item"><small>إلى الصف</small><b>${escapeHTML(s.gradeMax)}</b></div>
      <div class="detail-item"><small>الحالة</small><b>${escapeHTML(STATUS_LABELS[s.status] || s.status)}</b></div>
      <div class="detail-item"><small>رقم المعرف</small><b>#${s.id}</b></div>
      ${s.note ? `<div class="detail-item full"><small>ملاحظة</small><b>${escapeHTML(s.note)}</b></div>` : ''}
    </div>
    <div class="modal-actions">${phoneBtn(s)}${waBtn(s)}<button class="btn btn-ghost" id="shareBtn">مشاركة</button></div>`;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  const shareBtn = $('#shareBtn', modalBody);
  if (shareBtn) shareBtn.addEventListener('click', () => shareSchool(s));
}
function closeModal(){
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
async function shareSchool(s){
  const text = `${s.name} — ${s.city}${s.phone ? ' — هاتف: ' + s.phone : ''}`;
  try {
    if (navigator.share) { await navigator.share({title: s.name, text}); return; }
    throw new Error('no-share');
  } catch {
    try { await navigator.clipboard.writeText(text); showToast('تم نسخ بيانات المدرسة'); }
    catch { showToast('تعذرت المشاركة'); }
  }
}
function showToast(msg){
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { toast.hidden = true; }, 2600);
}
if (modalClose) modalClose.addEventListener('click', closeModal);
if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal && !modal.hidden) closeModal(); });
document.addEventListener('click', (e) => {
  const detailsBtn = e.target.closest('.details-btn');
  if (detailsBtn) { e.stopPropagation(); openModal(detailsBtn.dataset.id); return; }
  const card = e.target.closest('.card');
  if (card && !e.target.closest('a,button')) openModal(card.dataset.id);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const card = e.target.closest && e.target.closest('.card');
    if (card) openModal(card.dataset.id);
  }
});

/* ============ الإحصائيات ============ */
(function renderStats(){
  const total = SCHOOLS_DATA.length;
  const cities = uniqueCities().length;
  const principals = SCHOOLS_DATA.filter(s => s.principal).length;
  const active = SCHOOLS_DATA.filter(s => s.status === 'active').length;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('statSchools', total); set('statCities', cities); set('statPrincipals', principals); set('statActive', active);
})();

/* ============ التثبيت كـ PWA ============ */
const installBtn = $('#installBtn');
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtn) installBtn.hidden = false;
});
if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) { showToast('التطبيق مثبت أو غير قابل للتثبيت على هذا المتصفح'); return; }
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch {}
    deferredPrompt = null;
    installBtn.hidden = true;
  });
}
window.addEventListener('appinstalled', () => showToast('تم تثبيت التطبيق بنجاح'));

/* ============ حالة عدم الاتصال ============ */
const offlineBadge = $('#offlineBadge');
function updateOnlineStatus(){
  if (offlineBadge) offlineBadge.hidden = navigator.onLine;
}
window.addEventListener('online', () => { updateOnlineStatus(); showToast('عدت متصلاً بالإنترنت'); });
window.addEventListener('offline', () => { updateOnlineStatus(); showToast('أنت الآن بدون اتصال — البيانات ما زالت متاحة'); });

/* ============ Service Worker ============ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* ============ الإقلاع ============ */
populateCities();
updateOnlineStatus();
render();
