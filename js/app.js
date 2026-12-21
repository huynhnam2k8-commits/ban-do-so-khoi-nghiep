// Bản đồ số Thanh niên khởi nghiệp Cần Thơ: 3 góc nhìn Cán bộ / Thanh niên / Công khai
import * as S from './store.js?v=12';
import { nenAnh, dungLuong, GIOI_HAN_KB } from './imageCompress.js?v=1';

/* ---------- Tiện ích ---------- */
function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(c));
  return n;
}
const $ = (s, r = document) => r.querySelector(s);
const nf = new Intl.NumberFormat('vi-VN');
// Tiền lưu theo đơn vị triệu đồng
function tien(trieu) {
  if (trieu == null || isNaN(trieu)) return '—';
  if (trieu >= 1000) return nf.format(Math.round(trieu / 100) / 10) + ' tỷ';
  return nf.format(Math.round(trieu)) + ' triệu';
}
const ngay = (s) => new Date(s).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const ngayGio = (s) => new Date(s).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
const soNgay = (s) => Math.floor((Date.now() - new Date(s).getTime()) / 86400000);
function tuoi(dob) {
  if (!dob) return null;
  const d = new Date(dob), n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
}
function nhomTuoi(dob) {
  const a = tuoi(dob);
  if (a == null) return '—';
  return a <= 22 ? '16–22 tuổi' : a <= 30 ? '23–30 tuổi' : a <= 35 ? '31–35 tuổi' : 'Trên 35 tuổi';
}
function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const count = (arr, f) => { const m = new Map(); arr.forEach((x) => [].concat(f(x)).forEach((k) => k && m.set(k, (m.get(k) || 0) + 1))); return [...m].sort((a, b) => b[1] - a[1]); };
let toastT;
// act: { label, fn } hiện thêm một nút trong thông báo (ví dụ Hoàn tác)
function toast(msg, act) {
  const t = $('#toast');
  t.replaceChildren(el('span', {}, msg));
  if (act) t.append(el('button', { type: 'button', class: 'toast-act', onclick: () => { t.classList.remove('on'); act.fn(); } }, act.label));
  t.classList.toggle('has-act', !!act);
  t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), act ? 7000 : 2600);
}
/* ---------- Hộp thoại dùng chung (thay cho alert, confirm, prompt) ---------- */
let modalEl = null;
function closeModal() {
  if (!modalEl) return;
  const { back } = modalEl;
  modalEl.remove(); modalEl = null;
  if (!loginEl && !locEl) document.body.classList.remove('no-scroll');
  if (back && back.isConnected) back.focus({ preventScroll: true });
}
function openModal(title, build, cls = '') {
  closeModal();
  const back = document.activeElement;
  const card = el('div', { class: 'login-card glass md-card ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'md-title' },
    el('button', { class: 'x-btn login-x', type: 'button', 'aria-label': 'Đóng', onclick: () => closeModal(), html: ICON.x }),
    el('h2', { id: 'md-title' }, title));
  card.append(...[].concat(build(closeModal)).filter(Boolean));
  modalEl = el('div', { class: 'login-wrap', onclick: (e) => { if (e.target === modalEl) closeModal(); } }, card);
  modalEl.back = back;
  document.body.append(modalEl);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => { if (modalEl) { modalEl.classList.add('on'); const f = card.querySelector('textarea, input:not([type=checkbox]):not([type=radio]), .btn-primary'); (f || card.querySelector('.x-btn')).focus({ preventScroll: true }); } });
  return card;
}
function askConfirm(title, msg, okLabel = 'Đồng ý', danger = false) {
  return new Promise((res) => {
    let xong = false, cu = null;
    const tra = (v) => { if (xong) return; xong = true; if (modalEl && modalEl === cu) closeModal(); res(v); };
    openModal(title, () => [el('p', {}, msg), el('div', { class: 'login-act' },
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => tra(false) }, 'Hủy'),
      el('button', { class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), type: 'button', onclick: () => tra(true) }, okLabel))]);
    cu = modalEl; const obs = new MutationObserver(() => { if (!cu.isConnected) { obs.disconnect(); tra(false); } });
    obs.observe(document.body, { childList: true });
  });
}
function askText(title, msg, value = '', okLabel = 'Gửi') {
  return new Promise((res) => {
    let xong = false;
    const ta = el('textarea', { class: 'input', rows: 3 }, value);
    let cu = null;
    const tra = (v) => { if (xong) return; xong = true; if (modalEl && modalEl === cu) closeModal(); res(v); };
    openModal(title, () => [el('label', { class: 'field' }, msg, ta), el('div', { class: 'login-act' },
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => tra(null) }, 'Hủy'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: () => tra(ta.value.trim() || null) }, okLabel))]);
    cu = modalEl; const obs = new MutationObserver(() => { if (!cu.isConnected) { obs.disconnect(); tra(null); } });
    obs.observe(document.body, { childList: true });
  });
}
function saoChep(text, msg = 'Đã sao chép') {
  const xong = () => toast(msg);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(xong, () => toast(text));
  else { const t = el('textarea', {}, text); document.body.append(t); t.select(); try { document.execCommand('copy'); xong(); } catch (e) { toast(text); } t.remove(); }
}
/* ---------- Số điện thoại ---------- */
// Chuẩn hóa: bỏ khoảng trắng, dấu chấm; +84 thành 0
function chuanSdt(v) {
  let x = String(v || '').replace(/[\s.\-()]/g, '');
  if (x.startsWith('+84')) x = '0' + x.slice(3);
  else if (/^84\d{9}$/.test(x)) x = '0' + x.slice(2);
  return x;
}
const sdtHopLe = (v) => /^0(3|5|7|8|9)\d{8}$/.test(chuanSdt(v)) || /^0900 ?000 ?\d{3}$/.test(String(v || '').trim());
const dinhDangSdt = (v) => { const x = chuanSdt(v); return x.length === 10 ? `${x.slice(0, 4)} ${x.slice(4, 7)} ${x.slice(7)}` : v; };
const ICON = {
  check: '<svg class="verified" viewBox="0 0 24 24" aria-label="Đã xác minh" role="img"><path fill="currentColor" d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path d="M8 12.2l2.6 2.6L16 9.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>',
  route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
};

/* ---------- Điểm sức khỏe mô hình (0–100) ---------- */
const DIEM_GD = { 'Mở rộng': 20, 'Đang hoạt động': 12, 'Thử nghiệm': 4, 'Ý tưởng': 0, 'Tạm ngưng': -25 };
function health(rec) {
  const d = S.latest(rec);
  let s = 60; const ly = [];
  const g = DIEM_GD[d.giai_doan] ?? 0;
  if (g) ly.push(`${d.giai_doan} (${g > 0 ? '+' : ''}${g})`);
  s += g;
  const prev = rec.lich_su.length > 1 ? rec.lich_su[rec.lich_su.length - 2].du_lieu : null;
  if (prev && d.von_dau_tu > prev.von_dau_tu) { s += 6; ly.push('Vốn tăng so với lần trước (+6)'); }
  if (prev && GIAI_DOAN_I(d.giai_doan) > GIAI_DOAN_I(prev.giai_doan)) { s += 8; ly.push('Giai đoạn tiến lên (+8)'); }
  const k = (d.kho_khan || []).length;
  if (k >= 5) { s -= 15; ly.push(`${k} khó khăn (−15)`); } else if (k >= 3) { s -= 8; ly.push(`${k} khó khăn (−8)`); }
  const age = soNgay(S.lastTime(rec));
  if (age > 180) { s -= 20; ly.push(`${age} ngày chưa cập nhật (−20)`); } else if (age > 90) { s -= 12; ly.push(`${age} ngày chưa cập nhật (−12)`); }
  const okHT = rec.ho_tro.some((h) => h.ket_qua === 'Đã giải quyết' && soNgay(h.luc) < 120);
  if (okHT) { s += 4; ly.push('Được hỗ trợ, đã giải quyết gần đây (+4)'); }
  s = Math.max(0, Math.min(100, s));
  return { score: s, level: s >= 75 ? 'healthy' : s >= 50 ? 'watch' : 'critical', reasons: ly, stale: age > 90 };
}
const GIAI_DOAN_I = (g) => (g === 'Tạm ngưng' ? -1 : S.GIAI_DOAN.indexOf(g));
const MUC = { healthy: 'Ổn định', watch: 'Cần lưu ý', critical: 'Cảnh báo' };
const hsBadge = (h) => el('span', { class: 'hs hs-' + h.level, title: MUC[h.level] }, `${h.score}/100`);

/* ---------- Vai trò, phân cấp và đăng nhập ----------
   Mặc định ai mở trang cũng ở chế độ Công khai. Các vai trò khác phải đăng nhập (Supabase Auth: tên đăng nhập và mật khẩu
   do chính người dùng đặt, trang không giữ mật khẩu nào).
   Phân cấp: TP Cần Thơ → Xã/Phường → mô hình.
   Cấp 3 CBQL Thành phố thấy toàn bộ; cấp 2 CBQL Xã/Phường chỉ quản xã/phường được giao;
   cấp 1 Thanh niên chỉ quản hồ sơ của mình. Tài khoản mới đăng ký được coi như Thanh niên (chờ cán bộ xác nhận).
   Quyền ở đây chỉ để vẽ giao diện; máy chủ kiểm tra lại mọi lần ghi theo đúng các luật này. */
let auth = null;
function napAuth() {
  const t = S.taiKhoan();
  auth = t ? { tk: t.ten_dang_nhap || t.email, ten: t.ho_ten || t.ten_dang_nhap || t.email, email: S.laEmailNoiBo(t.email) ? '' : t.email, vai: t.vai === 'cho_cap' ? 'youth' : t.vai, xa: t.xa || [], choCap: t.vai === 'cho_cap', uid: t.user_id } : null;
}
const params = new URLSearchParams(location.search);
let role = 'public';
if (params.get('mode') === 'public') role = 'public';
// Mức quyền nội bộ (giữ số cũ để các điều kiện >= 3 không đổi); số cấp hiển thị nằm ở CAP
const RANK = { public: 0, youth: 1, cbql_ward: 3, cbql_city: 4 };
const CAP = { youth: 1, cbql_ward: 2, cbql_city: 3 };
const VAI_TEN = { cbql_city: 'CBQL Thành phố', cbql_ward: 'CBQL Xã/Phường', youth: 'Thanh niên', public: 'Công khai' };
const VAI_DAI = { cbql_city: 'Cán bộ quản lý Thành phố', cbql_ward: 'Cán bộ quản lý Xã/Phường', youth: 'Thanh niên', public: 'Công khai' };
const rank = () => RANK[role] || 0;
const isPublic = () => role === 'public';
// Cán bộ quản lý (Xã/Phường, Thành phố): thấy chỉ số sức khỏe, cảnh báo, bộ lọc nâng cao
const isManager = () => rank() >= 2;
const xaNgan = (x) => (x || '').replace(/^Phường /, 'P. ').replace(/^Xã /, 'X. ');
function phamVi() {
  if (!auth) return '';
  if (role === 'cbql_city') return 'toàn TP. Cần Thơ';
  if (role === 'cbql_ward') return ((auth && auth.xa) || []).map(xaNgan).join(', ');
  if (role === 'youth') return auth && auth.choCap ? 'hồ sơ của mình (chờ cán bộ xác nhận tài khoản)' : 'hồ sơ của mình';
  return '';
}
const scopeText = () => (rank() && auth ? `Cấp ${CAP[role]} • ${VAI_TEN[role]} • Phụ trách: ${phamVi()}` : '');
// Hồ sơ nằm trong địa bàn tài khoản đang đăng nhập phụ trách
function inScope(rec) {
  if (!rec || !auth || isPublic()) return false;
  const d = S.latest(rec);
  if (role === 'cbql_city') return true;
  if (role === 'cbql_ward') return ((auth && auth.xa) || []).includes(d.xa_phuong);
  if (role === 'youth') return rec.id === S.myId();
  return false;
}
// Quyền theo cấp và địa bàn. Lý do từ chối ghi bằng tiếng Việt để báo cho người dùng.
const QUYEN = {
  create: () => rank() >= 1,
  edit: (r) => rank() >= 1 && inScope(r),
  archive: (r) => rank() >= 1 && inScope(r),
  support: (r) => rank() >= 2 && inScope(r),
  restore: (r) => rank() >= 3 && inScope(r),
  approve: (r) => rank() >= 3 && inScope(r),
  delete: (r) => rank() >= 3 && inScope(r),
  highlight: () => rank() === 4,
  ads: () => rank() === 4,
  media: () => rank() === 4,
};
const can = (act, rec) => !!(QUYEN[act] && QUYEN[act](rec));
S.setGuard(can);
function lyDoTuChoi(act, rec) {
  if (isPublic()) return 'Cần đăng nhập để làm việc này.';
  if (['restore', 'approve', 'delete'].includes(act) && rank() < 3) return 'Chỉ CBQL Xã/Phường trở lên mới làm được việc này.';
  if (['highlight', 'ads', 'media'].includes(act)) return 'Chỉ CBQL Thành phố mới làm được việc này.';
  if (rec && !inScope(rec)) return role === 'youth' ? 'Bạn chỉ sửa được hồ sơ của chính mình.' : 'Hồ sơ này thuộc địa bàn khác, tài khoản của bạn không phụ trách.';
  return 'Tài khoản này không có quyền làm việc này.';
}
// Chạy một thao tác ghi; nếu không có quyền thì báo lý do thay vì làm
function thu(act, rec, fn) {
  if (S.dangXemThu()) { toast(S.LOI_XEM_THU); return false; }
  if (!can(act, rec)) { toast(lyDoTuChoi(act, rec)); return false; }
  try { fn(); return true; } catch (e) { toast(e && e.code === 'quyen' ? lyDoTuChoi(act, rec) : 'Chưa lưu được, hãy thử lại.'); return false; }
}
// Được xem thông tin nhạy cảm (SĐT riêng, ngày sinh, địa chỉ, số tiền vay, khó khăn): người phụ trách hồ sơ
const canSee = (rec) => inScope(rec);
const laCongKhai = (r) => !r.luu_tru && r.xac_minh === 'da_xac_minh' && S.latest(r).dong_y_cong_khai;

// Hồ sơ hiển thị theo vai trò. Công khai: chỉ đã xác minh và chủ cơ sở đồng ý. Hồ sơ đã bỏ tiệm nằm trong kho lưu trữ.
function visible() {
  const all = S.records();
  if (loc.kho && rank() >= 2) return all.filter((r) => r.luu_tru && inScope(r));
  return all.filter((r) => !r.luu_tru && (laCongKhai(r) || inScope(r)));
}
// Hồ sơ dùng cho thống kê và cảnh báo của cán bộ: chỉ trong địa bàn phụ trách
const trongPhamVi = (rs) => (rank() >= 2 ? rs.filter(inScope) : rs);

/* ---------- Điều hướng ---------- */
const VIEWS = [
  { id: 'tong-quan', ten: 'Tổng quan', icon: '<path d="M4 11l8-7 8 7v9H4z"/>' },
  { id: 'ban-do', ten: 'Bản đồ số', icon: '<path d="M3 6.5l5.5-2.5 7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20zM8.5 4v13.5M15.5 6.5V20"/>' },
  { id: 'thong-ke', ten: 'Thống kê', icon: '<path d="M5 20V10M12 20V4M19 20v-7"/>' },
  { id: 'dieu-hanh', ten: 'Điều hành', icon: '<path d="M12 3l8 4v5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V7z"/>', min: 2 },
  { id: 'khai-bao', ten: 'Khai báo', icon: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>', min: 1 },
  { id: 'huong-dan', ten: 'Hướng dẫn', icon: '<circle cx="12" cy="12" r="9"/><path d="M10 9.5l5 2.5-5 2.5z"/>', tab: false },
];
const navVisible = () => VIEWS.filter((v) => !v.min || rank() >= v.min);
function curView() {
  const h = location.hash.slice(1);
  const ok = navVisible().map((v) => v.id);
  return ok.includes(h) ? h : 'tong-quan';
}
function renderNav() {
  const cur = curView();
  const canhBao = isManager() ? trongPhamVi(S.records().filter((r) => !r.luu_tru)).filter((r) => (rank() >= 3 && r.xac_minh !== 'da_xac_minh') || health(r).level === 'critical').length : 0;
  const make = (v, mobile) => el('a', { href: '#' + v.id, class: v.id === cur ? 'on' : '', 'aria-current': v.id === cur ? 'page' : null },
    mobile ? el('span', { class: 'tab-ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${v.icon}</svg>` }) : null,
    v.ten, v.id === 'dieu-hanh' && canhBao ? el('span', { class: 'badge-dot', 'aria-label': `${canhBao} việc cần xem` }, String(canhBao)) : null);
  $('#nav-links').replaceChildren(...navVisible().map((v) => make(v, false)));
  $('#tabbar').replaceChildren(...navVisible().filter((v) => v.tab !== false).map((v) => make(v, true)));
  const sb = $('#scope-bar');
  if (sb) {
    const xt = S.dangXemThu();
    sb.classList.toggle('xem-thu', !!xt);
    sb.hidden = !xt && (!rank() || !auth);
    if (xt) {
      sb.replaceChildren(
        el('span', { class: 'xt-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' }),
        el('span', { class: 'xt-text' }, el('strong', {}, `Đang xem thử: Cấp ${CAP[role]} · ${VAI_TEN[role]}`), el('span', {}, role === 'cbql_ward' ? ` · ${xaNgan(S.XA_XEM_THU)}` : ''), el('span', { class: 'xt-sub' }, ' · Dữ liệu minh họa, không lưu thay đổi')),
        el('span', { class: 'xt-acts' },
          el('button', { type: 'button', class: 'xt-btn', onclick: () => openLogin('xem-thu') }, 'Đổi vai'),
          el('button', { type: 'button', class: 'xt-btn xt-exit', onclick: thoatXemThu }, 'Thoát')));
    } else sb.replaceChildren(el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }), el('span', {}, scopeText()));
  }
  const lb = $('#btn-login');
  if (lb) {
    lb.classList.toggle('in', role !== 'public');
    lb.replaceChildren(role === 'public'
      ? el('span', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4"/></svg>' })
      : el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }),
    el('span', {}, role === 'public' ? 'Đăng nhập' : VAI_TEN[role]));
    lb.setAttribute('aria-label', role === 'public' ? 'Đăng nhập' : S.dangXemThu() ? `Đang xem thử: ${VAI_TEN[role]}. Mở để đổi vai hoặc thoát` : `Đang đăng nhập: ${VAI_TEN[role]}. Mở để đăng xuất`);
    lb.classList.toggle('xt', !!S.dangXemThu());
  }
  document.querySelectorAll('#menu-settings [data-act]').forEach((b) => { b.hidden = rank() < 3; });
}

/* ---------- Màn đăng nhập ---------- */
let loginEl = null, loginBack = null;
function doiVai(vaiMoi) {
  role = vaiMoi;
  mauTheo = isManager() ? 'suc_khoe' : 'linh_vuc';
  clearFilter();
  tkMode = 'chi-tiet';
  form = null; editingId = null; step = 1; wizErr = '';
  if (drawerId) closeDrawer();
  if (sum) closeSummary();
  if (!navVisible().some((v) => v.id === location.hash.slice(1))) location.hash = 'tong-quan';
  rerender();
}
function apVaiTuTaiKhoan(baoTin) {
  napAuth();
  const moi = auth ? auth.vai : 'public';
  doiVai(moi);
  if (baoTin && auth) toast(`Đã đăng nhập ${VAI_TEN[moi]}: ${moi === 'youth' ? 'chỉ thấy hồ sơ của mình' : 'phụ trách ' + phamVi()}`);
}
async function dangXuat() {
  closeLogin();
  await S.dangXuat();
  auth = null;
  doiVai('public');
  toast('Đã đăng xuất, trang trở về chế độ Công khai');
}
// Xem thử theo vai: không mật khẩu, chỉ xem, dữ liệu minh họa (xem js/store.js)
const XT_URL = { 'cong-khai': 'public', 'thanh-nien': 'youth', 'cbql-xa-phuong': 'cbql_ward', 'cbql-thanh-pho': 'cbql_city' };
const XT_TRANG = { youth: 'khai-bao', cbql_ward: 'dieu-hanh', cbql_city: 'dieu-hanh' };
async function vaoXemThu(vai, imLang) {
  if (vai === 'public') { await thoatXemThu(true); closeLogin(); if (!imLang) toast('Đang xem ở chế độ Công khai, như mọi người dân'); return; }
  await S.batXemThu(vai);
  closeLogin();
  napAuth();
  doiVai(vai);
  const trang = XT_TRANG[vai];
  if (trang && location.hash.slice(1) !== trang) location.hash = trang;
  if (!imLang) toast(`Đang xem thử vai ${VAI_TEN[vai]}. Bấm thoải mái, không có gì được lưu.`);
}
async function thoatXemThu(imLang) {
  if (!S.dangXemThu()) return;
  closeLogin();
  const bar = $('#scope-bar'); if (bar) bar.classList.add('dang-thoat');
  if (params.has('xem-thu')) { params.delete('xem-thu'); const q = params.toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); }
  try { await S.thoatXemThu(); } finally { if (bar) bar.classList.remove('dang-thoat'); }
  auth = null;
  apVaiTuTaiKhoan(false);
  if (imLang !== true) toast('Đã thoát xem thử, trang trở về chế độ Công khai');
}
function openLogin(manHinh) {
  if (typeof manHinh !== 'string') manHinh = '';
  if (loginEl) closeLogin();
  loginBack = document.activeElement;
  const vai = (cls, ten, mo) => el('li', {}, el('span', { class: 'login-dot ' + cls, 'aria-hidden': 'true' }), el('div', {}, el('strong', {}, ten), el('span', {}, mo)));
  const giaiThich = el('ul', { class: 'role-list' },
    vai('public', 'Công khai (không cần đăng nhập)', 'Xem bản đồ, gian hàng, câu chuyện sản phẩm và thống kê đơn giản. Bấm "Liên hệ mua" để thấy SĐT công khai nếu chủ cơ sở cho phép.'),
    vai('youth', 'Cấp 1 · Thanh niên', 'Khai báo, sửa hoặc bỏ tiệm hồ sơ của chính mình, thêm ảnh và câu chuyện sản phẩm.'),
    vai('cbql_ward', 'Cấp 2 · CBQL Xã/Phường', 'Quản lý trong xã, phường được giao: duyệt hồ sơ, khôi phục từ kho lưu trữ, xóa vĩnh viễn, thống kê chi tiết.'),
    vai('cbql_city', 'Cấp 3 · CBQL Thành phố', 'Toàn quyền: mọi địa bàn, Tiêu điểm nổi bật, duyệt Booking quảng cáo, gắn clip hướng dẫn, cấp quyền tài khoản.'));
  const err = el('p', { class: 'err', role: 'alert', hidden: true });
  const ok = el('p', { class: 'notice notice-blue', role: 'status', hidden: true });
  const loi = (t) => { err.textContent = t; err.hidden = false; ok.hidden = true; };
  const bao = (t) => { ok.textContent = t; ok.hidden = false; err.hidden = true; };
  const o = (id, label, attrs) => [el('label', { class: 'field', for: id }, label), el('input', { class: 'input', id, ...attrs })];
  const val = (id) => (loginEl.querySelector('#' + id) || {}).value || '';
  const link = (t, m) => el('button', { type: 'button', class: 'btn-plain lg-link', onclick: () => openLogin(m) }, t);
  const nut = (t, cls = 'btn btn-primary', type = 'submit') => el('button', { class: cls, type }, t);
  const ban = (f) => async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button[type=submit]'); if (b) { b.disabled = true; b.classList.add('busy'); }
    try { await f(); } catch (x) { loi(x && x.message ? x.message : 'Có lỗi, hãy thử lại.'); }
    if (b && b.isConnected) { b.disabled = false; b.classList.remove('busy'); }
  };
  let body;
  const m = manHinh || (S.dangXemThu() ? 'xem-thu' : role !== 'public' && auth ? 'tai-khoan' : 'dang-nhap');
  if (m === 'xem-thu') {
    const xt = S.dangXemThu();
    const MO = {
      public: 'Như người dân: bản đồ, gian hàng, Liên hệ mua, thống kê đơn giản.',
      youth: 'Chủ mô hình minh họa ở Xã Phong Điền: phiếu khai báo, sửa, bỏ tiệm, ảnh, câu chuyện sản phẩm.',
      cbql_ward: 'Cán bộ phụ trách Phường Ninh Kiều: duyệt hồ sơ, kho lưu trữ, thống kê chi tiết.',
      cbql_city: 'Thành Đoàn: mọi địa bàn, Tiêu điểm, duyệt Booking, clip hướng dẫn, cấp quyền.',
    };
    const CAPV = { public: 'Không đăng nhập', youth: 'Cấp 1', cbql_ward: 'Cấp 2', cbql_city: 'Cấp 3' };
    const dangLa = (v) => (xt ? xt.vai === v : v === 'public' && role === 'public');
    const nutVai = (v) => el('button', { type: 'button', class: 'xt-role' + (dangLa(v) ? ' on' : ''), 'aria-pressed': String(dangLa(v)),
      onclick: async (e) => { const b = e.currentTarget; b.disabled = true; b.classList.add('busy'); try { await vaoXemThu(v); } catch (x) { b.disabled = false; b.classList.remove('busy'); toast(x && x.message ? x.message : 'Chưa mở được, hãy thử lại.'); } } },
      el('span', { class: 'login-dot ' + v, 'aria-hidden': 'true' }),
      el('span', { class: 'xt-role-tx' }, el('small', {}, CAPV[v]), el('strong', {}, v === 'public' ? 'Công khai' : VAI_TEN[v]), el('span', {}, MO[v])),
      el('span', { class: 'xt-go', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>' }));
    body = [el('h2', { id: 'lg-title' }, 'Xem thử theo vai'),
      el('p', { class: 'muted' }, 'Chọn một vai để thấy đúng giao diện, menu và quyền xem của vai đó. Không cần mật khẩu.'),
      el('div', { class: 'xt-grid' }, ...['public', 'youth', 'cbql_ward', 'cbql_city'].map(nutVai)),
      el('p', { class: 'notice notice-amber xt-note' }, 'Chỉ để xem: dùng dữ liệu minh họa, mọi nút Lưu, Sửa, Xóa, Duyệt, tải ảnh đều không ghi gì lên máy chủ.'),
      el('div', { class: 'login-act' },
        xt ? el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => thoatXemThu() }, 'Thoát xem thử') : link('Về màn đăng nhập', 'dang-nhap'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: closeLogin }, 'Đóng'))];
  } else if (m === 'tai-khoan') {
    body = [el('h2', { id: 'lg-title' }, 'Tài khoản'),
      el('div', { class: 'login-who' }, el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }),
        el('div', {}, el('strong', {}, auth.ten), el('span', {}, `Tên đăng nhập: ${auth.tk}`), el('span', {}, S.emailHienTai() ? `Email: ${S.emailHienTai()}` : 'Chưa gắn email'), el('span', {}, scopeText()))),
      S.emailChoXacNhan() ? el('p', { class: 'notice notice-blue' }, `Đang chờ xác nhận email ${S.emailChoXacNhan()}. Mở thư trong hộp thư đó và bấm liên kết xác nhận.`) : null,
      auth.choCap ? el('p', { class: 'notice notice-amber' }, 'Tài khoản đang chờ cán bộ quản lý cấp quyền. Trong lúc chờ, bạn vẫn khai báo được hồ sơ của mình; hồ sơ hiện công khai sau khi được duyệt.') : null,
      giaiThich,
      el('div', { class: 'login-act' },
        link(S.emailHienTai() ? 'Đổi email' : 'Gắn email', 'gan-email'),
        link('Đổi mật khẩu', 'doi-mat-khau'),
        el('button', { class: 'btn btn-ghost', type: 'button', onclick: closeLogin }, 'Đóng'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: dangXuat }, 'Đăng xuất'))];
  } else if (m === 'dang-ky') {
    body = [el('h2', { id: 'lg-title' }, 'Đăng ký tài khoản'),
      el('p', { class: 'muted' }, 'Chỉ cần tên đăng nhập và mật khẩu tự đặt, không cần email. Sau khi đăng ký, cán bộ quản lý sẽ cấp quyền (Thanh niên, CBQL Xã/Phường hoặc CBQL Thành phố). Sau khi đăng nhập, bạn có thể gắn email trong mục Tài khoản để tự lấy lại mật khẩu khi quên.'),
      el('form', { class: 'login-form', onsubmit: ban(async () => {
        const ten = val('dk-ten').trim().toLowerCase();
        if (val('dk-hoten').trim().length < 2) return loi('Nhập họ tên.');
        if (!/^[a-z0-9][a-z0-9._-]{2,40}$/.test(ten)) return loi('Tên đăng nhập chỉ gồm chữ thường không dấu, số, dấu chấm, gạch nối, ít nhất 3 ký tự.');
        if (val('dk-mk').length < 8) return loi('Mật khẩu cần ít nhất 8 ký tự.');
        if (val('dk-mk') !== val('dk-mk2')) return loi('Hai lần nhập mật khẩu chưa khớp.');
        const r = await S.dangKy({ matKhau: val('dk-mk'), ten, hoTen: val('dk-hoten') });
        if (r.error) return loi(r.error);
        closeLogin(); apVaiTuTaiKhoan(true); toast('Đã tạo tài khoản, đang chờ cấp quyền');
      }) },
        ...o('dk-hoten', 'Họ và tên', { autocomplete: 'name', maxlength: 120 }),
        ...o('dk-ten', 'Tên đăng nhập (ví dụ thanhdoanct)', { autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: 41 }),
        ...o('dk-mk', 'Mật khẩu (ít nhất 8 ký tự)', { type: 'password', autocomplete: 'new-password', minlength: 8 }),
        ...o('dk-mk2', 'Nhập lại mật khẩu', { type: 'password', autocomplete: 'new-password', minlength: 8 }),
        err, ok,
        el('div', { class: 'login-act' }, link('Đã có tài khoản', 'dang-nhap'), nut('Đăng ký')))];
  } else if (m === 'gan-email') {
    body = [el('h2', { id: 'lg-title' }, S.emailHienTai() ? 'Đổi email' : 'Gắn email'),
      el('p', { class: 'muted' }, 'Gắn email thật để tự lấy lại mật khẩu khi quên. Sau khi gắn, bạn vẫn đăng nhập bằng tên đăng nhập như cũ (hoặc bằng email).'),
      S.emailHienTai() ? el('p', { class: 'muted' }, `Email hiện tại: ${S.emailHienTai()}`) : null,
      el('form', { class: 'login-form', onsubmit: ban(async () => {
        const r = await S.ganEmail(val('ge-email'));
        if (r.error) return loi(r.error);
        if (r.xong) { closeLogin(); toast('Đã gắn email'); return; }
        loginEl.querySelector('form').replaceChildren(el('p', { class: 'notice notice-blue' }, `Đã gửi thư xác nhận tới ${val('ge-email').trim()}. Mở thư, bấm liên kết xác nhận là email được gắn vào tài khoản.`),
          el('div', { class: 'login-act' }, el('button', { class: 'btn btn-primary', type: 'button', onclick: closeLogin }, 'Đóng')));
      }) },
        ...o('ge-email', 'Email', { type: 'email', autocomplete: 'email', autocapitalize: 'none', spellcheck: 'false' }),
        err, ok,
        el('div', { class: 'login-act' }, link('Quay lại', 'tai-khoan'), nut('Lưu email')))];
  } else if (m === 'quen') {
    body = [el('h2', { id: 'lg-title' }, 'Quên mật khẩu'),
      el('p', { class: 'muted' }, 'Chỉ dùng được khi tài khoản đã gắn email (trong mục Tài khoản). Nhập email đó, trang sẽ gửi thư có liên kết để bạn tự đặt mật khẩu mới. Tài khoản chưa gắn email thì hãy báo cán bộ quản lý.'),
      el('form', { class: 'login-form', onsubmit: ban(async () => {
        const r = await S.quenMatKhau(val('qm-email'));
        if (r.error) return loi(r.error);
        bao('Đã gửi thư. Mở thư, bấm liên kết, trang sẽ hiện ô đặt mật khẩu mới.');
      }) },
        ...o('qm-email', 'Email', { type: 'email', autocomplete: 'email', autocapitalize: 'none' }),
        err, ok,
        el('div', { class: 'login-act' }, link('Về màn đăng nhập', 'dang-nhap'), nut('Gửi thư')))];
  } else if (m === 'doi-mat-khau') {
    body = [el('h2', { id: 'lg-title' }, 'Đặt mật khẩu mới'),
      el('form', { class: 'login-form', onsubmit: ban(async () => {
        if (val('dm-mk').length < 8) return loi('Mật khẩu cần ít nhất 8 ký tự.');
        if (val('dm-mk') !== val('dm-mk2')) return loi('Hai lần nhập mật khẩu chưa khớp.');
        const r = await S.datMatKhau(val('dm-mk'));
        if (r.error) return loi(r.error);
        closeLogin(); toast('Đã đổi mật khẩu');
      }) },
        ...o('dm-mk', 'Mật khẩu mới (ít nhất 8 ký tự)', { type: 'password', autocomplete: 'new-password', minlength: 8 }),
        ...o('dm-mk2', 'Nhập lại mật khẩu mới', { type: 'password', autocomplete: 'new-password', minlength: 8 }),
        err, ok,
        el('div', { class: 'login-act' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: closeLogin }, 'Để sau'), nut('Lưu mật khẩu')))];
  } else {
    body = [el('h2', { id: 'lg-title' }, 'Đăng nhập'),
      el('p', { class: 'muted' }, 'Không đăng nhập vẫn xem được bản đồ ở chế độ Công khai. Mỗi vai trò làm được những việc sau:'),
      giaiThich,
      el('button', { type: 'button', class: 'xt-entry', onclick: () => openLogin('xem-thu') },
        el('span', { class: 'xt-entry-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>' }),
        el('span', {}, el('strong', {}, 'Xem thử theo vai'), el('span', {}, 'Không cần mật khẩu, chỉ để xem, dữ liệu minh họa')),
        el('span', { class: 'xt-go', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>' })),
      el('form', { class: 'login-form', onsubmit: ban(async () => {
        const r = await S.dangNhap(val('lg-tk'), val('lg-mk'));
        if (r.error) { loi(r.error); const mk = loginEl.querySelector('#lg-mk'); if (mk) mk.select(); return; }
        closeLogin(); apVaiTuTaiKhoan(true);
      }) },
        ...o('lg-tk', 'Tên đăng nhập (hoặc email đã gắn)', { autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' }),
        ...o('lg-mk', 'Mật khẩu', { type: 'password', autocomplete: 'current-password' }),
        err, ok,
        el('div', { class: 'login-act' },
          el('button', { class: 'btn btn-ghost', type: 'button', onclick: closeLogin }, 'Để sau'),
          nut('Đăng nhập'))),
      el('p', { class: 'lg-links' }, link('Chưa có tài khoản? Đăng ký', 'dang-ky'), link('Quên mật khẩu', 'quen'))];
  }
  loginEl = el('div', { class: 'login-wrap', onclick: (e) => { if (e.target === loginEl) closeLogin(); } },
    el('div', { class: 'login-card glass', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lg-title' },
      el('button', { class: 'x-btn login-x', type: 'button', 'aria-label': 'Đóng', onclick: closeLogin, html: ICON.x }),
      body));
  document.body.append(loginEl);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => { if (loginEl) loginEl.classList.add('on'); });
  const f = loginEl.querySelector('input') || loginEl.querySelector('.login-act .btn-primary');
  if (f) setTimeout(() => f.focus(), 60);
}
function closeLogin() {
  if (!loginEl) return;
  loginEl.remove(); loginEl = null;
  document.body.classList.remove('no-scroll');
  if (loginBack && loginBack.isConnected) loginBack.focus();
}

/* ---------- Bộ lọc theo tính chất (nhiều trường) ----------
   Trong một nhóm: chọn nhiều thì lấy HOẶC. Giữa các nhóm: lấy VÀ. */
const loc = { q: '', kho: '', xa_phuong: [], linh_vuc: [], giai_doan: [], loai_hinh: [], von: [], vay: [], suc_khoe: [], xac_minh: [], du_lieu: [], cap_nhat: [] };
const NHOM_VON = { duoi100: ['Dưới 100 triệu', (v) => v < 100], '100-500': ['100–500 triệu', (v) => v >= 100 && v < 500], '500-1000': ['500 triệu – 1 tỷ', (v) => v >= 500 && v < 1000], tren1ty: ['Trên 1 tỷ', (v) => v >= 1000] };
const DU_LIEU = {
  co_anh: ['Có ảnh cơ sở', (r) => S.photos(r).length > 0],
  co_cau_chuyen: ['Có câu chuyện sản phẩm', (r, d) => !!(d.cau_chuyen && (d.cau_chuyen.nguon_goc || d.cau_chuyen.dac_trung))],
  co_sdt: ['Có SĐT công khai', (r, d) => !!(d.sdt_cong_khai && d.hien_sdt_lien_he)],
  co_cau_hoi: ['Có câu hỏi gửi cán bộ', (r, d) => !!(d.cau_hoi_cuhoi || '').trim(), 2],
};
const CAP_NHAT = { '30': ['Cập nhật trong 30 ngày', (n) => n <= 30], '90': ['Quá 90 ngày chưa cập nhật', (n) => n > 90] };
function khopNhom(r, d, key, ds = loc[key]) {
  if (!ds.length) return true;
  switch (key) {
    case 'von': return ds.some((k) => NHOM_VON[k][1](+d.von_dau_tu || 0));
    case 'vay': return ds.includes(d.vay_nhcsxh);
    case 'suc_khoe': return ds.includes(health(r).level);
    case 'xac_minh': return ds.includes(r.xac_minh);
    case 'du_lieu': return ds.every((k) => DU_LIEU[k][1](r, d)); // tiêu chí dữ liệu: cần đủ tất cả
    case 'cap_nhat': return ds.some((k) => CAP_NHAT[k][1](soNgay(S.lastTime(r))));
    default: return ds.includes(d[key]);
  }
}
function khopTu(r, d, q) {
  if (!q) return true;
  const cc = d.cau_chuyen || {};
  const rieng = canSee(r) ? [d.sdt, d.sdt_cong_khai, d.cau_hoi_cuhoi] : [d.hien_sdt_lien_he ? d.sdt_cong_khai : ''];
  return [d.ten_mo_hinh, d.san_pham, d.ho_ten, d.xa_phuong, d.slogan, cc.nguon_goc, cc.nguoi_lam, cc.dac_trung, ...rieng]
    .join(' ').toLowerCase().replace(/[\s.]/g, ' ').includes(q) || (q.replace(/\D/g, '').length >= 4 && rieng.join(' ').replace(/\D/g, '').includes(q.replace(/\D/g, '')));
}
const NHOM_KEYS = ['xa_phuong', 'linh_vuc', 'giai_doan', 'loai_hinh', 'von', 'vay', 'suc_khoe', 'xac_minh', 'du_lieu', 'cap_nhat'];
function filtered(boQua) {
  const q = loc.q.trim().toLowerCase();
  return visible().filter((r) => {
    const d = S.latest(r);
    for (const k of NHOM_KEYS) if (k !== boQua && !khopNhom(r, d, k)) return false;
    return khopTu(r, d, q);
  });
}
const soLoc = () => NHOM_KEYS.reduce((s, k) => s + loc[k].length, 0) + (loc.kho ? 1 : 0);
const hasFilter = () => !!loc.q.trim() || soLoc() > 0;
function clearFilter() { loc.q = ''; loc.kho = ''; NHOM_KEYS.forEach((k) => (loc[k] = [])); }
function nhanLoc(k, v) {
  if (k === 'von') return NHOM_VON[v][0];
  if (k === 'vay') return S.VAY[v];
  if (k === 'suc_khoe') return MUC[v];
  if (k === 'xac_minh') return S.XAC_MINH[v];
  if (k === 'du_lieu') return DU_LIEU[v][0];
  if (k === 'cap_nhat') return CAP_NHAT[v][0];
  return v;
}
// Các chip đang lọc, bấm để bỏ từng điều kiện
function chipDangLoc() {
  const out = [];
  NHOM_KEYS.forEach((k) => loc[k].forEach((v) => out.push(el('button', { class: 'chip chip-blue', type: 'button', 'aria-label': `Bỏ lọc ${nhanLoc(k, v)}`, onclick: () => { loc[k] = loc[k].filter((x) => x !== v); rerender(); } }, `${nhanLoc(k, v)}  ✕`))));
  if (loc.kho) out.push(el('button', { class: 'chip chip-amber', type: 'button', onclick: () => { loc.kho = ''; rerender(); } }, 'Kho lưu trữ  ✕'));
  return out;
}
let locEl = null;
// Ngăn "Lọc theo tính chất": chọn trong ngăn, số kết quả cập nhật ngay, bấm "Xem" để áp dụng
function openFilterSheet() {
  const nhap = JSON.parse(JSON.stringify(loc));
  const back = document.activeElement;
  const dem = el('strong');
  const body = el('div', { class: 'flt-body' });
  const tinh = () => {
    const cu = JSON.parse(JSON.stringify(loc));
    Object.assign(loc, nhap);
    const n = filtered().length;
    Object.assign(loc, cu);
    dem.textContent = `Xem ${n} kết quả`;
  };
  const nhom = (key, ten, opts, ghiChu) => {
    if (!opts.length) return null;
    return el('fieldset', { class: 'flt-group' }, el('legend', {}, ten, ghiChu ? el('span', { class: 'opt' }, ' ' + ghiChu) : null),
      el('div', { class: 'chips' }, opts.map(([v, t]) => {
        const b = el('button', { type: 'button', class: 'chip flt-chip' + (nhap[key].includes(v) ? ' on' : ''), 'aria-pressed': String(nhap[key].includes(v)) }, t);
        b.addEventListener('click', () => {
          nhap[key] = nhap[key].includes(v) ? nhap[key].filter((x) => x !== v) : [...nhap[key], v];
          ve();
        });
        return b;
      })));
  };
  const ve = () => {
    const nguon = visible();
    const xas = [...new Set(nguon.map((r) => S.latest(r).xa_phuong))].sort((a, b) => a.localeCompare(b, 'vi'));
    body.replaceChildren(...[
      nhom('xa_phuong', 'Xã, phường', xas.map((x) => [x, x]), `(${xas.length} nơi có mô hình)`),
      nhom('linh_vuc', 'Lĩnh vực', S.LINH_VUC.map((x) => [x, x])),
      nhom('giai_doan', 'Giai đoạn, trạng thái hoạt động', S.GIAI_DOAN.map((x) => [x, x])),
      nhom('loai_hinh', 'Loại hình', S.LOAI_HINH.map((x) => [x, x])),
      nhom('von', 'Quy mô vốn', Object.entries(NHOM_VON).map(([k, [t]]) => [k, t])),
      isManager() ? nhom('vay', 'Vay vốn NHCSXH', Object.entries(S.VAY)) : null,
      isManager() ? nhom('suc_khoe', 'Sức khỏe mô hình', Object.entries(MUC)) : null,
      isManager() ? nhom('xac_minh', 'Duyệt hồ sơ', Object.entries(S.XAC_MINH)) : null,
      nhom('du_lieu', 'Mức đầy đủ dữ liệu', Object.entries(DU_LIEU).filter(([, x]) => !x[2] || rank() >= x[2]).map(([k, [t]]) => [k, t]), '(cần đủ các ý đã chọn)'),
      isManager() ? nhom('cap_nhat', 'Thời gian cập nhật', Object.entries(CAP_NHAT).map(([k, [t]]) => [k, t])) : null,
      rank() >= 2 ? el('label', { class: 'consent flt-kho' }, el('input', { type: 'checkbox', checked: !!nhap.kho, onchange: (e) => { nhap.kho = e.target.checked ? '1' : ''; ve(); } }),
        el('span', {}, el('strong', {}, 'Chỉ xem kho lưu trữ. '), 'Các cơ sở đã bỏ tiệm, không còn hiện trên bản đồ.')) : null].filter(Boolean));
    tinh();
  };
  const dong = () => { if (!locEl) return; locEl.remove(); locEl = null; document.body.classList.remove('no-scroll'); if (back && back.isConnected) back.focus(); };
  locEl = el('div', { class: 'login-wrap', onclick: (e) => { if (e.target === locEl) dong(); } },
    el('div', { class: 'login-card glass flt-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'flt-title' },
      el('button', { class: 'x-btn login-x', type: 'button', 'aria-label': 'Đóng', onclick: dong, html: ICON.x }),
      el('h2', { id: 'flt-title' }, 'Lọc theo tính chất'),
      el('p', { class: 'muted' }, 'Chọn nhiều ý trong một nhóm để lấy thêm kết quả; chọn ở nhiều nhóm để thu hẹp.'),
      body,
      el('div', { class: 'login-act flt-act' },
        el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { const q = nhap.q; Object.keys(nhap).forEach((k) => { nhap[k] = Array.isArray(nhap[k]) ? [] : ''; }); nhap.q = q; ve(); } }, 'Bỏ chọn hết'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: () => { Object.assign(loc, nhap); dong(); rerender(); } }, dem))));
  locEl.dong = dong;
  ve();
  document.body.append(locEl);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => { if (locEl) locEl.classList.add('on'); });
}
const nutLoc = () => el('button', { class: 'btn btn-ghost btn-sm flt-btn', type: 'button', 'aria-haspopup': 'dialog', onclick: openFilterSheet },
  el('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>' }),
  `Lọc theo tính chất${soLoc() ? ` (${soLoc()})` : ''}`);

/* ---------- Màu ---------- */
const MAU_LV = ['#0071E3', '#10B981', '#0EA5E9', '#F59E0B', '#6366F1', '#EC4899', '#14B8A6', '#64748B'];
const mauLV = (lv) => MAU_LV[Math.max(0, S.LINH_VUC.indexOf(lv)) % MAU_LV.length];
const MAU_HS = { healthy: '#16A34A', watch: '#F59E0B', critical: '#EF4444' };
const MAU_GD = { 'Ý tưởng': '#94A3B8', 'Thử nghiệm': '#0EA5E9', 'Đang hoạt động': '#0071E3', 'Mở rộng': '#10B981', 'Tạm ngưng': '#EF4444' };

/* ---------- Bản đồ ---------- */
const PHAM_VI = L.latLngBounds([9.17, 105.27], [10.34, 106.33]); // TP. Cần Thơ mới, gồm Hậu Giang, Sóc Trăng cũ
function nenBanDo(map, kieu = 'sang') {
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' });
  const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Ảnh vệ tinh &copy; Esri' });
  const layers = { sang: osm, ve_tinh: sat };
  layers[kieu].addTo(map);
  return layers;
}
// Ghim có vùng chạm 44×44 (dễ bấm trên điện thoại); sel = đang chọn: phóng to và có vòng sáng
function pinIcon(color, sel = false) {
  return L.divIcon({ className: 'pin-ic', html: `<div class="pin-hit${sel ? ' sel' : ''}"><span class="ring"></span><div class="pin" style="background:${color}"><i></i></div></div>`, iconSize: [44, 44], iconAnchor: [22, 38] });
}
function dotIcon(color, sel = false) {
  return L.divIcon({ className: 'pin-ic', html: `<div class="dot-hit${sel ? ' sel' : ''}"><span class="ring"></span><span class="hdot" style="background:${color}"></span></div>`, iconSize: [36, 36], iconAnchor: [18, 18] });
}
const coViTri = (d) => typeof d.vi_do === 'number' && typeof d.kinh_do === 'number';

let me = null; // vị trí của tôi
/* ---------- Thẻ tóm tắt khi bấm vào ghim ---------- */
const LV_SVG = [
  '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7"/>',
  '<path d="M7 9h10l-1 11H8zM6 9h12M9 4h6v5H9z"/>',
  '<path d="M3 12c3-4 8-5 12-3l5-3v12l-5-3c-4 2-9 1-12-3z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>',
  '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  '<path d="M4 10h16l-2 10H6zM8 10l4-6 4 6"/>',
  '<circle cx="7" cy="7" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
];
const lvIcon = (lv) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LV_SVG[S.LINH_VUC.indexOf(lv)] || LV_SVG[7]}</svg>`;
const phTag = (r) => { const n = S.photos(r).length; return n ? el('span', { class: 'ph-tag', title: `Có ${n} ảnh cơ sở`, 'aria-label': `Có ${n} ảnh cơ sở`, html: ICON.cam + n }) : null; };

function thumbNode(rec, d) {
  const ps = S.photos(rec);
  if (ps.length) {
    return el('button', { class: 'sum-thumb has-img', type: 'button', 'aria-label': `Xem ${ps.length} ảnh cơ sở`, onclick: () => openLightbox(ps, 0) },
      el('img', { src: S.photoUrl(ps[0].id), alt: ps[0].chu_thich ? `${ps[0].chu_thich}, ${d.ten_mo_hinh}` : `Ảnh cơ sở ${d.ten_mo_hinh}`, decoding: 'async' }),
      ps.length > 1 ? el('span', { class: 'sum-n' }, `${ps.length} ảnh`) : null);
  }
  const c = mauLV(d.linh_vuc);
  return el('div', { class: 'sum-thumb', style: `background:${c};background:linear-gradient(145deg, color-mix(in srgb, ${c} 45%, #fff), ${c})`, html: lvIcon(d.linh_vuc) });
}
function summaryNode(rec, hero) {
  const d = S.latest(rec), pub = !canSee(rec);
  const coVay = d.vay_nhcsxh && d.vay_nhcsxh !== 'chua_co_nhu_cau';
  const hienTien = coVay && !pub && d.so_tien_vay;
  const kc = me && coViTri(d) ? km(me, { lat: d.vi_do, lng: d.kinh_do }) : null;
  const stat = (k, v, sub, chu) => el('div', { class: 'sum-stat' }, el('small', {}, k), el('strong', { class: chu ? 'txt' : null }, v), sub ? el('span', {}, sub) : null);
  return el('div', { class: 'sum-in' },
    el('div', { class: 'sum-top' }, thumbNode(rec, d),
      el('div', { class: 'sum-head' },
        el('div', { class: 'chips' },
          d.giai_doan ? el('span', { class: 'chip' }, el('i', { class: 'dot', style: `background:${MAU_GD[d.giai_doan] || '#64748B'}` }), d.giai_doan) : null,
          isManager() && canSee(rec) ? hsBadge(health(rec)) : null,
          isManager() && rec.xac_minh !== 'da_xac_minh' ? el('span', { class: 'chip chip-amber' }, S.XAC_MINH[rec.xac_minh]) : null,
          rec.minh_hoa ? el('span', { class: 'chip chip-amber' }, 'Minh họa') : null),
        el('h3', { id: 'sum-title', html: `${esc(d.ten_mo_hinh)} ${rec.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }),
        el('p', { class: 'sum-meta' }, [d.ho_ten, d.xa_phuong, d.linh_vuc].filter(Boolean).join(' • ')))),
    d.san_pham ? el('p', { class: 'sum-sp' }, d.san_pham) : null,
    el('div', { class: 'sum-stats' },
      stat('Quy mô đầu tư', tien(d.von_dau_tu)),
      stat('Vay NHCSXH', hienTien ? tien(d.so_tien_vay) : S.VAY[d.vay_nhcsxh] || '—', hienTien ? S.VAY[d.vay_nhcsxh] : coVay && pub ? 'Số tiền không công khai' : null, !hienTien)),
    el('p', { class: 'sum-date' }, `Cập nhật ${ngay(S.lastTime(rec))}${kc != null ? ` · cách bạn ${kc.toFixed(1).replace('.', ',')} km` : ''}`),
    coLienHe(d) ? lienHe(rec) : null,
    el('div', { class: 'sum-acts' },
      el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => openDrawer(rec.id) }, coCauChuyen(d) ? 'Gian hàng, câu chuyện' : 'Xem thêm'),
      nutSua(rec),
      coViTri(d) ? el('a', { class: 'btn btn-ghost btn-sm', href: `https://www.google.com/maps/dir/?api=1&destination=${d.vi_do},${d.kinh_do}`, target: '_blank', rel: 'noopener' }, el('span', { class: 'ico', html: ICON.route }), 'Chỉ đường') : null,
      hero ? el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { focusId = rec.id; closeSummary(); location.hash = 'ban-do'; } }, 'Mở bản đồ đầy đủ') : null));
}

let sum = null, heroMap = null;
function closeSummary(ngayLapTuc) {
  if (!sum) return;
  const s = sum; sum = null;
  try { s.sel(false); } catch (e) { /* ghim đã bị gỡ */ }
  if (s.host) s.host.classList.remove('sum-on');
  s.node.classList.remove('on');
  if (s.mobile && ngayLapTuc !== true) setTimeout(() => s.node.remove(), 280); else s.node.remove();
}
function openSummary(rec, o) {
  if (sum && sum.id === rec.id && sum.map === o.map) { if (o.center) giuTrongTam(o.map, o.marker.getLatLng(), sum.node, sum.mobile, true); return; }
  closeSummary(true);
  const mobile = window.innerWidth < 768;
  const node = el('div', { class: (mobile ? 'sum-sheet' : 'sum-card') + ' glass', role: 'dialog', 'aria-labelledby': 'sum-title' },
    mobile ? el('div', { class: 'sum-grab', 'aria-hidden': 'true' }, el('span')) : null,
    el('button', { class: 'x-btn sum-x', type: 'button', 'aria-label': 'Đóng thẻ tóm tắt', html: ICON.x, onclick: () => closeSummary() }),
    summaryNode(rec, o.hero));
  (mobile ? document.body : o.host).append(node);
  o.host.classList.add('sum-on');
  o.sel(true);
  sum = { id: rec.id, node, host: o.host, mobile, map: o.map, sel: o.sel };
  demXem(rec);
  if (mobile) keoDong(node);
  requestAnimationFrame(() => {
    node.classList.add('on');
    giuTrongTam(o.map, o.marker.getLatLng(), node, mobile, o.center);
    if (!mobile) node.querySelector('.sum-x').focus({ preventScroll: true });
  });
}
// Vuốt xuống ở tay nắm để đóng thẻ (điện thoại)
function keoDong(node) {
  const grab = node.querySelector('.sum-grab');
  let y0 = null, dy = 0;
  grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); node.style.transition = 'none'; });
  grab.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); node.style.transform = `translateY(${dy}px)`; });
  const tha = () => { if (y0 == null) return; y0 = null; node.style.transition = ''; node.style.transform = ''; if (dy > 70) closeSummary(); };
  grab.addEventListener('pointerup', tha); grab.addEventListener('pointercancel', tha);
}
// Dời bản đồ vừa đủ để thẻ không che ghim. center: đưa ghim vào giữa phần còn trống.
function giuTrongTam(map, ll, node, mobile, center) {
  if (!map || !map.getContainer().isConnected) return;
  map.invalidateSize({ pan: false });
  const box = map.getContainer(), W = box.clientWidth, H = box.clientHeight;
  let r;
  if (mobile) {
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 52;
    const day = window.innerHeight - node.offsetHeight;
    const vung = () => { const mr = box.getBoundingClientRect(); return { x0: 0, x1: W, y0: Math.max(0, navH - mr.top), y1: Math.min(H, day - mr.top) }; };
    r = vung();
    if (r.y1 - r.y0 < 170) {
      const mr = box.getBoundingClientRect();
      window.scrollBy({ top: mr.top - navH - 8, behavior: 'instant' });
      r = vung();
    }
  } else {
    const cl = node.offsetLeft, ct = node.offsetTop;
    r = cl > 220 ? { x0: 0, y0: 0, x1: cl - 12, y1: H } : { x0: 0, y0: 0, x1: W, y1: Math.max(120, ct - 12) };
  }
  const p = map.latLngToContainerPoint(ll);
  const lx = 30, lt = 56, ld = 18; // chừa chỗ cho thân ghim phía trên điểm neo
  const kep = (v, a, b) => (b < a ? (a + b) / 2 : Math.min(Math.max(v, a), b));
  const tx = center ? (r.x0 + r.x1) / 2 : kep(p.x, r.x0 + lx, r.x1 - lx);
  const ty = center ? (r.y0 + r.y1) / 2 + 16 : kep(p.y, r.y0 + lt, r.y1 - ld);
  if (Math.abs(p.x - tx) > 1 || Math.abs(p.y - ty) > 1) map.panBy([p.x - tx, p.y - ty], { animate: true, duration: 0.35 });
}

/* ---------- Xem ảnh phóng to ---------- */
let lb = null;
function openLightbox(list, i) {
  closeLightbox();
  if (!list.length) return;
  const node = el('div', { class: 'lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Xem ảnh cơ sở' });
  lb = { node, list, i, back: document.activeElement };
  const ve = () => {
    const a = list[lb.i];
    node.replaceChildren(...[
      el('figure', {}, el('img', { src: S.photoUrl(a.id), alt: a.chu_thich || 'Ảnh cơ sở' }),
        el('figcaption', {}, [a.chu_thich, list.length > 1 ? `${lb.i + 1}/${list.length}` : '', a.luc ? `chụp ngày ${ngay(a.luc)}` : ''].filter(Boolean).join(' · '))),
      el('button', { class: 'x-btn lb-x', type: 'button', 'aria-label': 'Đóng ảnh', html: ICON.x, onclick: closeLightbox }),
      list.length > 1 ? el('button', { class: 'lb-nav lb-prev', type: 'button', 'aria-label': 'Ảnh trước', onclick: () => lb.buoc(-1) }, '‹') : null,
      list.length > 1 ? el('button', { class: 'lb-nav lb-next', type: 'button', 'aria-label': 'Ảnh sau', onclick: () => lb.buoc(1) }, '›') : null].filter(Boolean));
  };
  lb.buoc = (k) => { lb.i = (lb.i + k + list.length) % list.length; ve(); };
  node.addEventListener('click', (e) => { if (e.target === node || e.target.tagName === 'FIGURE') closeLightbox(); });
  ve();
  document.body.append(node);
  requestAnimationFrame(() => { node.classList.add('on'); const x = node.querySelector('.lb-x'); if (x) x.focus(); });
}
function closeLightbox() {
  if (!lb) return;
  const { node, back } = lb; lb = null;
  node.remove();
  if (back && back.isConnected) back.focus({ preventScroll: true });
}

/* ---------- Thêm ảnh cơ sở (tự nén nhẹ) ---------- */
const CHU_THICH = ['Mặt tiền', 'Sản phẩm', 'Khu sản xuất'];
const giam = (a) => (a.truoc ? Math.max(0, Math.round((1 - a.sau / a.truoc) * 100)) : 0);
// o: { list (sửa trực tiếp), max, onChange(list), hoiXoa, lost() khi khung đã bị vẽ lại }
function photoPicker(o) {
  const box = el('div', { class: 'ph-pick' });
  let busy = 0;
  const oFile = (multi, cam, thay) => el('input', { class: 'ph-file', type: 'file', accept: 'image/*', multiple: multi || null, capture: cam ? 'environment' : null, tabindex: '-1',
    onchange: (e) => { const fs = [...e.target.files]; e.target.value = ''; them(fs, thay); } });
  const goiY = () => CHU_THICH.find((c) => !o.list.some((a) => a.chu_thich === c)) || '';
  async function them(fs, thay) {
    fs = fs.filter(Boolean);
    if (!fs.length) return;
    if (thay == null) {
      const con = o.max - o.list.length - busy;
      if (con <= 0) { toast(`Đã đủ ${o.max} ảnh. Bấm "Đổi ảnh" để thay một ảnh.`); return; }
      if (fs.length > con) { toast(`Chỉ lấy thêm ${con} ảnh, tối đa ${o.max} ảnh.`); fs = fs.slice(0, con); }
    } else fs = fs.slice(0, 1);
    let doi = false;
    for (const f of fs) {
      busy++; ve();
      try {
        const r = await nenAnh(f);
        const id = await S.putPhoto(r.blob);
        const cu = thay != null ? o.list.find((a) => a.id === thay) : null;
        const item = { id, chu_thich: cu ? cu.chu_thich : goiY(), luc: new Date().toISOString(), truoc: r.truoc, sau: r.sau };
        if (cu) o.list.splice(o.list.indexOf(cu), 1, item); else o.list.push(item);
        doi = true;
        toast(`Đã nén ảnh: ${dungLuong(r.truoc)} → ${dungLuong(r.sau)} (giảm ${giam(item)}%)`);
      } catch (e) {
        toast(e && e.message ? e.message : 'Không đọc được ảnh này, hãy thử ảnh khác.');
      }
      busy--;
      if (box.isConnected) ve();
    }
    if (doi) o.onChange(o.list);
    if (!box.isConnected && o.lost) o.lost();
  }
  function xoa(a) {
    const lam = () => { o.list.splice(o.list.indexOf(a), 1); o.onChange(o.list); if (box.isConnected) ve(); };
    if (o.hoiXoa) askConfirm('Xóa ảnh này khỏi hồ sơ?', 'Ảnh sẽ bị gỡ khỏi hồ sơ.', 'Xóa ảnh', true).then((ok) => { if (ok) lam(); });
    else lam();
  }
  function ve() {
    const con = o.max - o.list.length - busy, full = con <= 0;
    const nut = (cls, icon, text, cam) => el('label', { class: `btn ${cls} btn-sm ph-btn${full ? ' is-off' : ''}`, 'aria-disabled': full ? 'true' : null },
      el('span', { class: 'ico', html: icon }), text, full ? null : oFile(!cam, cam, null));
    box.replaceChildren(
      el('div', { class: 'ph-acts' }, nut('btn-primary', ICON.cam, 'Chụp ảnh', true), nut('btn-ghost', ICON.img, 'Chọn từ máy', false),
        el('span', { class: 'ph-hint' }, full ? `Đã đủ ${o.max} ảnh` : `Còn thêm được ${con} ảnh. Ảnh tự thu nhỏ còn khoảng ${GIOI_HAN_KB} KB.`)),
      o.list.length || busy ? el('ul', { class: 'ph-list' },
        o.list.map((a) => el('li', { class: 'ph-item' },
          el('div', { class: 'ph-thumb' },
            el('button', { type: 'button', class: 'ph-zoom', 'aria-label': `Phóng to ảnh${a.chu_thich ? ' ' + a.chu_thich : ''}`, onclick: () => openLightbox(o.list, o.list.indexOf(a)) },
              el('img', { src: S.photoUrl(a.id), alt: a.chu_thich || 'Ảnh cơ sở' })),
            el('button', { type: 'button', class: 'ph-del', 'aria-label': 'Xóa ảnh này', html: ICON.x, onclick: () => xoa(a) })),
          el('div', { class: 'ph-meta' },
            el('div', { class: 'chips', role: 'group', 'aria-label': 'Chú thích ảnh' }, CHU_THICH.map((c) => el('button', { type: 'button', class: 'chip' + (a.chu_thich === c ? ' chip-blue' : ''), 'aria-pressed': String(a.chu_thich === c),
              onclick: () => { a.chu_thich = a.chu_thich === c ? '' : c; o.onChange(o.list); if (box.isConnected) ve(); } }, c))),
            el('div', { class: 'ph-row' },
              a.truoc ? el('span', { class: 'ph-badge' }, `${dungLuong(a.truoc)} → ${dungLuong(a.sau)} (giảm ${giam(a)}%)`) : null,
              el('label', { class: 'btn btn-plain btn-sm ph-swap' }, 'Đổi ảnh', oFile(false, false, a.id)))))),
        Array.from({ length: busy }, () => el('li', { class: 'ph-item ph-busy', role: 'status' },
          el('div', { class: 'ph-thumb' }, el('span', { class: 'spin', 'aria-hidden': 'true' })),
          el('div', { class: 'ph-meta' }, el('strong', {}, 'Đang tối ưu dung lượng…'), el('span', { class: 'ph-hint' }, 'Ảnh được thu nhỏ để nhẹ dữ liệu'))))) :
        el('p', { class: 'ph-drop' }, 'Chưa có ảnh. Có thể chụp mặt tiền, sản phẩm hoặc khu sản xuất', el('span', { class: 'ph-dd' }, ', hoặc kéo thả ảnh vào khung này'), '.'));
  }
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('drag'); });
  box.addEventListener('dragleave', (e) => { if (!box.contains(e.relatedTarget)) box.classList.remove('drag'); });
  box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('drag'); them([...(e.dataTransfer ? e.dataTransfer.files : [])], null); });
  ve();
  return box;
}

// Nhóm "Hình ảnh thực tế" trong ngăn hồ sơ
let suaAnh = false;
function photoGroup(rec) {
  const ps = S.photos(rec), sua = canSee(rec);
  if (!ps.length && !sua) return null;
  const dangSua = suaAnh && sua;
  return el('div', { class: 'group' },
    el('div', { class: 'ph-ghead' }, el('h4', {}, 'Hình ảnh thực tế cơ sở'),
      dangSua ? el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { suaAnh = false; renderDrawer(); } }, 'Xong') : null),
    el('div', { class: 'ph-wrap' },
      dangSua ? photoPicker({ list: ps.map((a) => ({ ...a })), max: 3, hoiXoa: true, onChange: (l) => S.setPhotos(rec.id, l) })
        : [ps.length ? el('div', { class: 'ph-grid' }, ps.map((a, i) => el('button', { type: 'button', class: 'ph-g', 'aria-label': `Phóng to ảnh${a.chu_thich ? ' ' + a.chu_thich : ''}`, onclick: () => openLightbox(ps, i) },
            el('img', { src: S.photoUrl(a.id), alt: a.chu_thich || 'Ảnh cơ sở', decoding: 'async' }), a.chu_thich ? el('span', {}, a.chu_thich) : null)))
            : el('p', { class: 'ph-empty' }, 'Chưa có ảnh cơ sở.'),
          sua ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { suaAnh = true; renderDrawer(); } }, '+ Cập nhật ảnh cơ sở') : null]));
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Liên hệ mua: bấm mới hiện SĐT công khai ---------- */
// Lượt xem: mỗi hồ sơ tính 1 lần mỗi phiên, chỉ tính người xem không phụ trách hồ sơ
function demXem(rec) {
  if (!rec || canSee(rec)) return;
  const k = 'ct_xem:' + rec.id;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* bỏ qua */ }
  S.bump(rec.id, 'luot_xem');
}
const coLienHe = (d) => !!(d.sdt_cong_khai && d.hien_sdt_lien_he);
function lienHe(rec, sm = true) {
  const d = S.latest(rec);
  if (!coLienHe(d)) return null;
  const so = chuanSdt(d.sdt_cong_khai);
  const box = el('div', { class: 'lh' });
  const mo = () => {
    // Lượt bấm liên hệ: cách nhau ít nhất 3 giây mới tính thêm
    const k = 'ct_lh:' + rec.id;
    let t = 0; try { t = +sessionStorage.getItem(k) || 0; } catch (e) { /* */ }
    if (Date.now() - t > 3000) { S.bump(rec.id, 'luot_lien_he'); try { sessionStorage.setItem(k, String(Date.now())); } catch (e) { /* */ } }
    box.replaceChildren(
      el('div', { class: 'lh-so' }, el('small', {}, 'Số liên hệ mua của chủ cơ sở'), el('strong', { class: 'num' }, dinhDangSdt(so))),
      el('div', { class: 'lh-acts' },
        el('a', { class: 'btn btn-primary btn-sm', href: 'tel:' + so }, 'Gọi'),
        d.zalo ? el('a', { class: 'btn btn-ghost btn-sm', href: 'https://zalo.me/' + so, target: '_blank', rel: 'noopener' }, 'Zalo') : null,
        el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => saoChep(so, 'Đã sao chép số điện thoại') }, 'Sao chép')));
    const b = box.querySelector('a'); if (b) b.focus({ preventScroll: true });
  };
  box.append(el('button', { class: `btn btn-green ${sm ? 'btn-sm' : ''} lh-btn`, type: 'button', onclick: mo },
    el('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>' }),
    'Liên hệ mua', el('span', { class: 'lh-mask num' }, `${so.slice(0, 4)} *** ${so.slice(-3)}`)));
  return box;
}

/* ---------- Gian hàng số và câu chuyện sản phẩm ---------- */
const dsSanPham = (d) => String(d.san_pham || '').split(/[,;]| và /).map((x) => x.trim()).filter((x) => x.length > 1).map((x) => x[0].toLocaleUpperCase('vi') + x.slice(1)).slice(0, 6);
const coCauChuyen = (d) => { const c = d.cau_chuyen || {}; return !!(c.nguon_goc || c.nguoi_lam || c.dac_trung); };
function gianHang(rec) {
  const d = S.latest(rec), cc = d.cau_chuyen || {}, ps = S.photos(rec), c = mauLV(d.linh_vuc);
  const linkGH = `${location.origin}${location.pathname}?startup=${encodeURIComponent(rec.id)}`;
  return [
    el('div', { class: 'gh-cover', style: ps.length ? null : `background:linear-gradient(135deg, color-mix(in srgb, ${c} 55%, #fff), ${c})` },
      ps.length ? el('button', { type: 'button', class: 'gh-img', 'aria-label': 'Xem ảnh cơ sở', onclick: () => openLightbox(ps, 0) }, el('img', { src: S.photoUrl(ps[0].id), alt: `Ảnh ${d.ten_mo_hinh}`, decoding: 'async' }))
        : el('div', { class: 'gh-art', 'aria-hidden': 'true', html: lvIcon(d.linh_vuc) + CAU_CT_SVG }),
      el('div', { class: 'gh-cap' }, el('span', { class: 'chip' }, d.linh_vuc), el('h3', {}, d.ten_mo_hinh), d.slogan ? el('p', {}, `“${d.slogan}”`) : null)),
    el('div', { class: 'group gh-block' }, el('h4', {}, 'Sản phẩm của cơ sở'),
      el('ul', { class: 'gh-sp' }, dsSanPham(d).map((x) => el('li', {}, x)))),
    coCauChuyen(d) ? el('div', { class: 'group gh-block' }, el('h4', {}, 'Câu chuyện sản phẩm'),
      el('ol', { class: 'gh-story' },
        cc.nguon_goc ? el('li', {}, el('strong', {}, 'Nguồn gốc'), el('p', {}, cc.nguon_goc)) : null,
        cc.nguoi_lam ? el('li', {}, el('strong', {}, 'Người làm ra'), el('p', {}, cc.nguoi_lam)) : null,
        cc.dac_trung ? el('li', {}, el('strong', {}, 'Điểm đặc trưng'), el('p', {}, cc.dac_trung)) : null))
      : can('edit', rec) ? el('p', { class: 'notice notice-blue' }, 'Chưa có câu chuyện sản phẩm. Bấm "Sửa" rồi "Mở phiếu cập nhật" để kể nguồn gốc, người làm ra và điểm đặc trưng.') : null,
    el('div', { class: 'group gh-block' }, el('h4', {}, 'Liên hệ, ghé thăm'),
      el('div', { class: 'gh-lh' },
        lienHe(rec, false) || el('p', { class: 'ph-empty' }, 'Chủ cơ sở chưa mở số liên hệ công khai.'),
        el('div', { class: 'toolbar' },
          coViTri(d) ? el('a', { class: 'btn btn-ghost btn-sm', href: `https://www.google.com/maps/dir/?api=1&destination=${d.vi_do},${d.kinh_do}`, target: '_blank', rel: 'noopener' }, el('span', { class: 'ico', html: ICON.route }), 'Chỉ đường') : null,
          el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => saoChep(linkGH, 'Đã sao chép liên kết gian hàng') }, 'Sao chép liên kết gian hàng')))),
  ];
}

/* ---------- Nút Sửa: cập nhật, bỏ tiệm, xóa vĩnh viễn ---------- */
function moPhieuSua(id) {
  closeModal();
  if (drawerId) closeDrawer();
  if (role !== 'youth') S.setMyId(id);
  startForm(id);
  if (location.hash.slice(1) === 'khai-bao') rerender(); else location.hash = 'khai-bao';
  window.scrollTo({ top: 0 });
}
function openEditSheet(id) {
  const rec = S.get(id);
  if (!can('edit', rec)) { toast(lyDoTuChoi('edit', rec)); return; }
  const d = S.latest(rec);
  let lyDo = '', ghiChu = '';
  openModal(`Sửa: ${d.ten_mo_hinh}`, (close) => {
    const khoi1 = el('section', { class: 'ed-block' },
      el('h3', {}, 'Cập nhật thông tin'),
      el('p', { class: 'muted' }, 'Sửa thông tin, SĐT công khai, ảnh và câu chuyện sản phẩm. Mỗi lần gửi được lưu thành một mốc lịch sử mới, mốc cũ vẫn giữ.'),
      el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => moPhieuSua(id) }, 'Mở phiếu cập nhật'));
    let khoi2;
    if (rec.luu_tru) {
      khoi2 = el('section', { class: 'ed-block' }, el('h3', {}, 'Đang trong kho lưu trữ'),
        el('p', { class: 'muted' }, `Đã bỏ tiệm ngày ${ngay(rec.luu_tru.luc)}. Lý do: ${rec.luu_tru.ly_do}${rec.luu_tru.ghi_chu ? '. ' + rec.luu_tru.ghi_chu : ''}.`),
        can('restore', rec) ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { if (thu('restore', rec, () => S.restore(id))) { close(); toast('Đã khôi phục, cơ sở hiện lại trên bản đồ'); } } }, 'Khôi phục lên bản đồ')
          : el('p', { class: 'notice notice-blue' }, 'Muốn hiện lại trên bản đồ, nhờ CBQL Xã/Phường khôi phục.'));
    } else {
      const nutBo = el('button', { class: 'btn btn-danger btn-sm', type: 'button', disabled: true }, 'Chuyển vào kho lưu trữ');
      const chips = el('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Lý do bỏ tiệm' }, S.LY_DO_BO.map((t) => {
        const b = el('button', { type: 'button', class: 'chip flt-chip', role: 'radio', 'aria-checked': 'false' }, t);
        b.addEventListener('click', () => { lyDo = t; chips.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); nutBo.disabled = false; });
        return b;
      }));
      nutBo.addEventListener('click', () => {
        if (!lyDo) return;
        if (thu('archive', rec, () => S.archive(id, lyDo, ghiChu.trim(), auth ? auth.ten : ''))) {
          close(); if (drawerId === id) closeDrawer();
          toast('Đã chuyển vào kho lưu trữ, cơ sở không còn hiện trên bản đồ', { label: 'Hoàn tác', fn: () => { S.undoArchive(id); toast('Đã hoàn tác'); } });
        }
      });
      khoi2 = el('section', { class: 'ed-block' }, el('h3', {}, 'Bỏ tiệm (ngừng hoạt động)'),
        el('p', { class: 'muted' }, 'Cơ sở được gỡ khỏi bản đồ và chuyển vào kho lưu trữ, không bị xóa. CBQL Xã/Phường có thể khôi phục.'),
        chips,
        el('label', { class: 'field' }, 'Ghi chú thêm (tùy chọn)', el('textarea', { class: 'input', rows: 2, oninput: (e) => { ghiChu = e.target.value; } })),
        nutBo);
    }
    let khoi3 = null;
    if (can('delete', rec)) {
      const xn = el('div', { class: 'ed-confirm', hidden: true });
      const cb = el('input', { type: 'checkbox' });
      const nutXoa = el('button', { class: 'btn btn-danger btn-sm', type: 'button', disabled: true }, 'Xóa vĩnh viễn');
      cb.addEventListener('change', () => { nutXoa.disabled = !cb.checked; });
      nutXoa.addEventListener('click', () => { if (thu('delete', rec, () => S.hardDelete(id))) { close(); if (drawerId === id) closeDrawer(); toast('Đã xóa vĩnh viễn hồ sơ'); } });
      if (d.vay_nhcsxh === 'da_vay') xn.append(el('p', { class: 'notice notice-amber' }, 'Cơ sở này đang có khoản vay NHCSXH. Nên chuyển vào kho lưu trữ để còn đối chiếu, thay vì xóa hẳn.'));
      xn.append(
        el('label', { class: 'consent' }, cb, el('span', {}, 'Tôi hiểu hồ sơ, lịch sử cập nhật và ảnh sẽ mất hẳn, không khôi phục được.')),
        nutXoa);
      khoi3 = el('section', { class: 'ed-block ed-danger' }, el('h3', {}, 'Xóa vĩnh viễn'),
        el('p', { class: 'muted' }, 'Chỉ dùng cho hồ sơ nhập nhầm hoặc trùng. Dành cho CBQL Xã/Phường trở lên.'),
        el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: (e) => { xn.hidden = false; e.currentTarget.hidden = true; } }, 'Tôi muốn xóa hồ sơ này'), xn);
    }
    return [el('p', { class: 'scope-note' }, el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }), scopeText()), khoi1, khoi2, khoi3];
  }, 'ed-card');
}
const nutSua = (rec, cls = 'btn-ghost') => (can('edit', rec) ? el('button', { class: `btn ${cls} btn-sm`, type: 'button', onclick: () => openEditSheet(rec.id) },
  el('span', { class: 'ico', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>' }), 'Sửa') : null);

/* ---------- Ảnh thật về Cần Thơ, miền Tây ----------
   Ảnh từ Pexels (giấy phép Pexels, dùng miễn phí) và Wikimedia Commons (giấy phép cho dùng lại), có ghi nguồn.
   Không tải được ảnh chính thì thử ảnh dự phòng; vẫn lỗi thì ẩn ảnh, khung giữ nền màu. */
const WM = 'https://upload.wikimedia.org/wikipedia/commons/thumb/';
const PX = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1280`;
const ANH_CT = [
  { id: 'cau', ten: 'Cầu Cần Thơ lúc hoàng hôn', ngan: 'Cầu Cần Thơ', src: PX(4318281), nguon: 'Pexels',
    tg: 'Van Long Bui', gp: 'giấy phép Pexels', trang: 'https://www.pexels.com/photo/silhouette-of-bridge-during-sunset-4318281/',
    dp: WM + '7/7b/Cau-can-tho-tuonglamphotos.jpg/1280px-Cau-can-tho-tuonglamphotos.jpg' },
  { id: 'cho-noi', ten: 'Chợ nổi Cái Răng buổi sớm', ngan: 'Chợ nổi Cái Răng', src: PX(9690987), nguon: 'Pexels',
    tg: 'Tran Le Tuan', gp: 'giấy phép Pexels', trang: 'https://www.pexels.com/photo/fishermen-on-boats-in-village-9690987/',
    dp: WM + 'd/d4/Cai_Rang_floating_market_%2815886375226%29.jpg/960px-Cai_Rang_floating_market_%2815886375226%29.jpg' },
  { id: 'ninh-kieu', ten: 'Bến Ninh Kiều về đêm', ngan: 'Bến Ninh Kiều', src: WM + '1/17/Ben_Ninh_Kieu_%2832514299085%29.jpg/960px-Ben_Ninh_Kieu_%2832514299085%29.jpg', nguon: 'Wikimedia Commons',
    tg: 'huynhloc', gp: 'phạm vi công cộng', trang: 'https://commons.wikimedia.org/wiki/File:Ben_Ninh_Kieu_(32514299085).jpg' },
];
const anhCT = (id) => ANH_CT.find((a) => a.id === id);
const imgCT = (a, cls = '', eager = false) => el('img', { class: 'ct-img ' + cls, src: a.src, alt: a.ten, loading: eager ? null : 'lazy', decoding: 'async', referrerpolicy: 'no-referrer',
  onerror: (e) => { const t = e.target; if (a.dp && t.dataset.dp !== '1') { t.dataset.dp = '1'; t.src = a.dp; } else t.hidden = true; } });
const ghiNguonCT = (ds = ANH_CT) => el('p', { class: 'ct-credit' }, 'Ảnh: ', ds.map((a, i) => [i ? '; ' : '', el('a', { href: a.trang, target: '_blank', rel: 'noopener' }, a.ngan), ` (${a.tg}, ${a.nguon}, ${a.gp})`]).flat(), '.');
function dayTayDo() {
  const [cau, cho, nk] = ANH_CT;
  const o = (a, cls) => el('figure', { class: 'td-photo ' + cls }, imgCT(a), el('figcaption', {}, a.ten));
  return el('section', { class: 'band tay-do', 'aria-label': 'Hình ảnh Cần Thơ' }, el('div', { class: 'wrap' },
    el('h2', { class: 'section-title' }, 'Tuổi trẻ Tây Đô, khởi nghiệp bên sông Hậu.'),
    el('p', { class: 'section-sub' }, 'Từ chợ nổi Cái Răng đến bến Ninh Kiều, mỗi mô hình trên bản đồ là một câu chuyện của miền sông nước.'),
    el('div', { class: 'td-mosaic' }, o(cau, 'big'), o(cho, ''), o(nk, '')),
    ghiNguonCT()));
}

/* ---------- Hình cầu Cần Thơ (cầu dây văng) và sông Hậu ---------- */
const CAU_CT_SVG = '<svg class="cau-ct" viewBox="0 0 600 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M0 92 C150 84 450 84 600 92" stroke-width="4"/><path d="M190 96V18M410 96V18" stroke-width="5"/><path d="M190 22L60 90M190 22L90 90M190 22L120 90M190 22L150 90M190 22L230 90M190 22L260 90M190 22L290 90M190 22L300 90M410 22L540 90M410 22L510 90M410 22L480 90M410 22L450 90M410 22L370 90M410 22L340 90M410 22L310 90M410 22L300 90" stroke-width="1.2" opacity=".75"/></g><path d="M0 104 Q30 98 60 104 T120 104 T180 104 T240 104 T300 104 T360 104 T420 104 T480 104 T540 104 T600 104 V120 H0Z" fill="currentColor" opacity=".18"/></svg>';

/* ---------- Clip giới thiệu, clip hướng dẫn ----------
   Chưa có clip thật thì hiện ảnh bìa và các bước bằng chữ. CBQL Thành phố dán liên kết ở Điều hành > Clip. */
function nhung(u) {
  if (!u || !URL_OK(u)) return null;
  const x = new URL(u);
  const h = x.hostname.replace(/^(www|m)\./, '');
  let id = null;
  if (h === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
  else if (h === 'youtube.com') id = x.searchParams.get('v') || (x.pathname.match(/^\/(embed|shorts|live)\/([\w-]+)/) || [])[2];
  if (id && /^[\w-]{6,20}$/.test(id)) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
  if (h === 'drive.google.com') {
    const f = (x.pathname.match(/\/file\/d\/([\w-]+)/) || [])[1] || x.searchParams.get('id');
    if (f && /^[\w-]{10,}$/.test(f)) return { kind: 'iframe', src: `https://drive.google.com/file/d/${f}/preview` };
  }
  if (/\.mp4$/i.test(x.pathname)) return { kind: 'video', src: x.href };
  return null;
}
const BAI_HOC = [
  { id: 'tn-khai-bao', nhom: 'Thanh niên', vai: 'youth', ten: 'Khai báo mô hình mới và bật định vị', thoi_luong: '01:40', di: 'khai-bao',
    buoc: ['Đăng nhập, vào mục Khai báo.', 'Bước 1: nhập họ tên, SĐT, chọn xã/phường, bật SĐT công khai nếu muốn khách gọi.', 'Bấm "Lấy vị trí hiện tại" hoặc chạm vào bản đồ để ghim cơ sở.', 'Điền mô hình, vốn vay rồi bấm "Gửi phiếu". Cán bộ sẽ xác minh.'] },
  { id: 'tn-gian-hang', nhom: 'Thanh niên', vai: 'youth', ten: 'Chụp ảnh nhẹ và viết câu chuyện sản phẩm', thoi_luong: '01:25', di: 'khai-bao',
    buoc: ['Ở bước 2 của phiếu, bấm "Chụp ảnh" hoặc "Chọn từ máy" (tối đa 3 ảnh, tự nén nhẹ).', 'Điền khẩu hiệu và 3 ý: Nguồn gốc, Người làm ra, Điểm đặc trưng.', 'Bật "Cho phép hiện SĐT khi khách bấm Liên hệ mua" nếu muốn khách gọi mua.', 'Gửi phiếu. Câu chuyện hiện ở thẻ Gian hàng của hồ sơ.'] },
  { id: 'cu-sua', nhom: 'Thanh niên', vai: 'youth', ten: 'Dùng nút Sửa để cập nhật hoặc bỏ tiệm', thoi_luong: '01:15', di: 'ban-do',
    buoc: ['Mở hồ sơ trên bản đồ hoặc trong Thống kê, bấm "Sửa".', 'Chọn "Mở phiếu cập nhật" để sửa thông tin, mỗi lần gửi là một mốc lịch sử.', 'Cơ sở ngừng hoạt động: chọn lý do ở mục "Bỏ tiệm" rồi bấm "Chuyển vào kho lưu trữ".', 'Bấm nhầm thì bấm "Hoàn tác" trên thông báo.'] },
  { id: 'cu-thong-ke', nhom: 'Công khai', vai: 'public', ten: 'Tìm gian hàng, bấm Liên hệ mua và xem thống kê đơn giản', thoi_luong: '01:05', di: 'thong-ke',
    buoc: ['Không cần đăng nhập. Vào Bản đồ số, gõ tên sản phẩm hoặc bấm "Lọc theo tính chất".', 'Mở gian hàng, bấm "Liên hệ mua" để hiện SĐT công khai, gọi hoặc nhắn Zalo.', 'Vào Thống kê: xem số mô hình, lượt xem, lượt bấm liên hệ và mô hình được quan tâm nhiều nhất.'] },
  { id: 'cb-loc', nhom: 'CBQL', vai: 'cbql_ward', ten: 'Phân quyền, lọc nhiều tính chất và so sánh Xã/Phường', thoi_luong: '01:55', di: 'thong-ke',
    buoc: ['Mỗi tài khoản chỉ thấy và sửa địa bàn được giao, ghi ở dải "Cấp… Phụ trách…" đầu trang.', 'Bấm "Lọc theo tính chất": chọn nhiều ý trong một nhóm, kết hợp nhiều nhóm.', 'Ở Thống kê > Chi tiết, bấm tên xã/phường trong bảng phân cấp để xem từng mô hình.'] },
  { id: 'cb-duyet', nhom: 'CBQL', vai: 'cbql_city', ten: 'Duyệt hồ sơ, quản lý Tiêu điểm và Booking quảng cáo', thoi_luong: '02:15', di: 'dieu-hanh',
    buoc: ['Điều hành > Kiểm duyệt: bấm "Xác minh" hoặc "Yêu cầu bổ sung".', 'Điều hành > Kho lưu trữ: khôi phục cơ sở đã bỏ tiệm nếu hoạt động lại.', 'CBQL Thành phố: Điều hành > Tiêu điểm để thêm thông báo, sự kiện.', 'Điều hành > Booking QC: duyệt, dừng quảng cáo, xem lượt hiển thị và lượt bấm.'] },
];
const DA_XEM = 'ct_bai_da_xem';
const daXem = () => { try { return JSON.parse(localStorage.getItem(DA_XEM) || '[]'); } catch (e) { return []; } };
const SLIDE_GT = [
  ['Định vị từng mô hình', 'Thanh niên tự khai báo trên điện thoại, ghim vị trí cơ sở lên bản đồ số TP. Cần Thơ.'],
  ['Gian hàng số, câu chuyện sản phẩm', 'Mỗi mô hình có gian hàng riêng: ảnh, nguồn gốc, người làm ra, nút Liên hệ mua.'],
  ['Cảnh báo sớm, đồng hành', 'Hệ thống chấm điểm sức khỏe, báo cơ sở cần hỏi thăm cho cán bộ phụ trách.'],
  ['Phân cấp rõ ràng', 'Thành phố, Xã/Phường, Thanh niên và người xem Công khai: mỗi cấp thấy và làm đúng phần việc của mình.'],
];
function khungClip(url, title) {
  const e = nhung(url);
  if (!e) return null;
  return el('div', { class: 'clip-frame' }, e.kind === 'iframe'
    ? el('iframe', { src: e.src, title, allow: 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen', allowfullscreen: true, loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin' })
    : el('video', { src: e.src, controls: true, playsinline: true, preload: 'metadata' }));
}
function moClipGioiThieu() {
  const url = S.media().gioi_thieu;
  openModal('Clip giới thiệu Bản đồ số', () => {
    const f = khungClip(url, 'Clip giới thiệu Bản đồ số Thanh niên khởi nghiệp Cần Thơ');
    if (f) return [f];
    let i = 0;
    const box = el('div', { class: 'clip-frame clip-poster' });
    const ve = () => box.replaceChildren(
      imgCT(ANH_CT[i % ANH_CT.length], 'cp-photo', true),
      el('div', { class: 'cp-art', 'aria-hidden': 'true', html: CAU_CT_SVG }),
      el('div', { class: 'cp-txt' }, el('small', {}, `${i + 1}/${SLIDE_GT.length}`), el('h3', {}, SLIDE_GT[i][0]), el('p', {}, SLIDE_GT[i][1])),
      el('button', { class: 'lb-nav lb-prev', type: 'button', 'aria-label': 'Ý trước', onclick: () => { i = (i + SLIDE_GT.length - 1) % SLIDE_GT.length; ve(); } }, '‹'),
      el('button', { class: 'lb-nav lb-next', type: 'button', 'aria-label': 'Ý sau', onclick: () => { i = (i + 1) % SLIDE_GT.length; ve(); } }, '›'));
    ve();
    return [box, el('p', { class: 'muted' }, 'Clip giới thiệu đang được thực hiện. Trong lúc chờ, xem nhanh 4 ý chính ở trên.'), ghiNguonCT()];
  }, 'clip-card');
}
function moBaiHoc(b) {
  const url = S.media().bai_hoc[b.id];
  openModal(b.ten, (close) => [
    khungClip(url, b.ten) || el('div', { class: 'clip-frame clip-poster' }, el('div', { class: 'cp-art', 'aria-hidden': 'true', html: CAU_CT_SVG }),
      el('div', { class: 'cp-txt' }, el('small', {}, b.nhom), el('h3', {}, b.ten), el('p', {}, 'Clip đang được thực hiện, làm theo các bước bên dưới.'))),
    el('ol', { class: 'steps-list' }, b.buoc.map((t) => el('li', {}, t))),
    el('div', { class: 'login-act' },
      el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { const ds = daXem(); if (!ds.includes(b.id)) { ds.push(b.id); localStorage.setItem(DA_XEM, JSON.stringify(ds)); } close(); toast('Đã đánh dấu đã xem'); if (curView() === 'huong-dan') rerender(); } }, daXem().includes(b.id) ? 'Đã xem ✓' : 'Đánh dấu đã xem'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: () => { close(); const v = VIEWS.find((x) => x.id === b.di); if (v && v.min && rank() < v.min) { openLogin(); return; } location.hash = b.di; } }, 'Thực hành ngay')),
  ], 'clip-card');
}
function cinemaCard() {
  return el('button', { type: 'button', class: 'cinema', onclick: moClipGioiThieu, 'aria-label': 'Mở clip giới thiệu' },
    imgCT(anhCT('cau'), 'cinema-photo'),
    el('div', { class: 'cinema-art', 'aria-hidden': 'true', html: CAU_CT_SVG }),
    el('span', { class: 'play', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>' }),
    el('span', { class: 'cinema-txt' }, el('small', {}, 'Clip giới thiệu'), el('strong', {}, 'Bản đồ số Thanh niên khởi nghiệp Cần Thơ'), el('em', {}, S.media().gioi_thieu ? 'Bấm để xem' : 'Clip đang thực hiện · xem nhanh 4 ý chính')));
}
let hdTab = 'tat-ca';
function viewHuongDan() {
  const NHOM = [['tat-ca', 'Tất cả'], ['Công khai', 'Công khai'], ['Thanh niên', 'Thanh niên'], ['CBQL', 'CBQL']];
  const ds = BAI_HOC.filter((b) => hdTab === 'tat-ca' || b.nhom === hdTab), xem = daXem();
  return el('div', { class: 'view' },
    el('section', { class: 'page-head' }, el('div', { class: 'wrap' }, el('h1', {}, 'Hướng dẫn sử dụng'), el('p', {}, 'Clip ngắn cho từng vai trò. Chưa có clip thì làm theo các bước bằng chữ.'),
      el('div', { class: 'seg', role: 'group', style: 'margin-top:16px' }, NHOM.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(hdTab === k), onclick: () => { hdTab = k; rerender(); } }, t))))),
    el('section', { class: 'band', style: 'padding-top:20px' }, el('div', { class: 'wrap grid' },
      cinemaCard(),
      el('p', { class: 'muted' }, `Đã xem ${xem.filter((id) => BAI_HOC.some((b) => b.id === id)).length}/${BAI_HOC.length} bài.`),
      el('div', { class: 'lesson-grid' }, ds.map((b) => el('button', { type: 'button', class: 'lesson card', onclick: () => moBaiHoc(b) },
        el('div', { class: 'lesson-art', 'aria-hidden': 'true' }, el('span', { class: 'play sm', html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>' }),
          el('span', { class: 'lesson-d' }, S.media().bai_hoc[b.id] ? b.thoi_luong : 'Các bước bằng chữ')),
        el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, b.nhom), xem.includes(b.id) ? el('span', { class: 'chip chip-green' }, 'Đã xem') : null),
        el('strong', {}, b.ten), el('small', {}, `${b.buoc.length} bước`)))))));
}

/* ---------- Booking quảng cáo ---------- */
function xemQC(b, dem) {
  if (dem) S.bumpAd(b.id, 'bam');
  openModal(b.tieu_de, () => [
    el('span', { class: 'chip chip-amber tai-tro' }, 'Tài trợ'),
    b.anh && S.photoUrl(b.anh) ? el('img', { class: 'qc-img', src: S.photoUrl(b.anh), alt: `Ảnh quảng cáo ${b.tieu_de}` }) : null,
    el('p', {}, b.mo_ta || ''),
    el('p', { class: 'muted' }, `${b.don_vi}${b.minh_hoa ? ' · nội dung minh họa' : ''}`),
    el('div', { class: 'login-act' },
      el('a', { class: 'btn btn-ghost', href: 'tel:' + chuanSdt(b.sdt) }, 'Gọi ' + b.sdt),
      b.link && URL_OK(b.link) ? el('a', { class: 'btn btn-primary', href: b.link, target: '_blank', rel: 'noopener nofollow sponsored' }, 'Mở liên kết') : null),
  ]);
}
function openBooking() {
  const homNay = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const o = { don_vi: '', sdt: '', vi_tri: 'hero_spotlight', goi: 7, tieu_de: '', mo_ta: '', link: '', bat_dau: homNay, anh: '' };
  let dongY = false;
  openModal('Đăng ký Booking Quảng cáo', (close) => {
    const err = el('p', { class: 'err', role: 'alert', hidden: true });
    const anhBox = el('div', { class: 'qc-anh' });
    const veAnh = () => anhBox.replaceChildren(o.anh && S.photoUrl(o.anh) ? el('img', { src: S.photoUrl(o.anh), alt: 'Ảnh quảng cáo đã chọn' }) : el('span', { class: 'ph-hint' }, 'Chưa có ảnh (tùy chọn). Ảnh tự thu nhỏ còn khoảng 75 KB.'),
      el('label', { class: 'btn btn-ghost btn-sm ph-btn' }, el('span', { class: 'ico', html: ICON.img }), o.anh ? 'Đổi ảnh' : 'Chọn ảnh banner',
        el('input', { class: 'ph-file', type: 'file', accept: 'image/*', tabindex: '-1', onchange: async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const r = await nenAnh(f); o.anh = await S.putPhoto(r.blob, 'qc'); veAnh(); } catch (x) { toast(x && x.message ? x.message : 'Không đọc được ảnh này.'); } } })));
    veAnh();
    const seg = (key, opts) => el('div', { class: 'chips' }, opts.map(([v, t]) => { const b = el('button', { type: 'button', class: 'chip flt-chip' + (o[key] === v ? ' on' : ''), 'aria-pressed': String(o[key] === v) }, t); b.addEventListener('click', () => { o[key] = v; b.parentNode.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); }); return b; }));
    const f = (label, key, attrs = {}) => el('label', { class: 'field' }, label, el(attrs.tag || 'input', { class: 'input', value: o[key], ...attrs, tag: null, oninput: (e) => { o[key] = e.target.value; } }, attrs.tag ? o[key] : null));
    return [
      el('p', { class: 'muted' }, 'Đăng quảng cáo sản phẩm, dịch vụ trên Bản đồ số. CBQL Thành phố duyệt trước khi hiện, quảng cáo luôn có nhãn "Tài trợ".'),
      f('Đơn vị, cơ sở đăng ký', 'don_vi', { maxlength: 100, autocomplete: 'organization' }),
      f('Số điện thoại liên hệ', 'sdt', { type: 'tel', inputmode: 'tel', placeholder: '09xx xxx xxx' }),
      el('div', { class: 'field' }, 'Vị trí hiển thị', seg('vi_tri', Object.entries(S.VI_TRI_QC))),
      el('div', { class: 'field' }, 'Thời gian hiển thị', seg('goi', S.GOI_QC.map((n) => [n, `${n} ngày`]))),
      f('Ngày bắt đầu', 'bat_dau', { type: 'date', min: new Date().toISOString().slice(0, 10) }),
      f('Tiêu đề quảng cáo', 'tieu_de', { maxlength: 70 }),
      f('Mô tả ngắn', 'mo_ta', { tag: 'textarea', rows: 2, maxlength: 200 }),
      f('Liên kết (tùy chọn, https)', 'link', { type: 'url', placeholder: 'https://…' }),
      el('div', { class: 'field' }, 'Ảnh banner', anhBox),
      el('label', { class: 'consent' }, el('input', { type: 'checkbox', onchange: (e) => { dongY = e.target.checked; } }), el('span', {}, 'Nội dung đúng sự thật, không vi phạm pháp luật. Tôi đồng ý để cán bộ kiểm duyệt trước khi hiển thị.')),
      el('p', { class: 'notice notice-blue' }, 'Phiếu đăng ký gửi thẳng về CBQL Thành phố để duyệt trong mục Điều hành. Quảng cáo chỉ hiện sau khi được duyệt.'),
      err,
      el('div', { class: 'login-act' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: close }, 'Hủy'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: () => {
          const loi = o.don_vi.trim().length < 3 ? 'Nhập tên đơn vị, cơ sở.' : !sdtHopLe(o.sdt) ? 'Số điện thoại chưa đúng.' : o.tieu_de.trim().length < 5 ? 'Nhập tiêu đề (ít nhất 5 ký tự).'
            : !o.bat_dau || o.bat_dau < new Date().toISOString().slice(0, 10) ? 'Chọn ngày bắt đầu từ hôm nay trở đi.' : o.link && !URL_OK(o.link) ? 'Liên kết phải bắt đầu bằng https://' : !dongY ? 'Đánh dấu ô xác nhận nội dung.' : '';
          if (loi) { err.textContent = loi; err.hidden = false; return; }
          S.addBooking({ ...o, don_vi: o.don_vi.trim(), sdt: dinhDangSdt(o.sdt), tieu_de: o.tieu_de.trim(), mo_ta: o.mo_ta.trim(), goi: +o.goi })
            .then(() => { close(); toast('Đã gửi đăng ký, đang chờ CBQL Thành phố duyệt'); })
            .catch((x) => { err.textContent = 'Chưa gửi được: ' + (x && x.message ? x.message : 'hãy thử lại.'); err.hidden = false; });
        } }, 'Gửi đăng ký'))];
  });
}
// Quảng cáo đang chạy ở một vị trí; lượt hiển thị tính 1 lần mỗi phiên
function qcTai(viTri) {
  return S.bookings().filter((b) => b.vi_tri === viTri && qcDangChay(b));
}
function demHienQC(b) {
  const k = 'ct_qc:' + b.id;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* */ }
  S.bumpAd(b.id, 'xem');
}
function theQC(b) {
  demHienQC(b);
  return el('button', { type: 'button', class: 'td-card td-qc', onclick: () => xemQC(b, true) },
    b.anh && S.photoUrl(b.anh) ? el('img', { src: S.photoUrl(b.anh), alt: '' }) : null,
    el('span', { class: 'chip chip-amber tai-tro' }, 'Tài trợ'), el('strong', {}, b.tieu_de), el('small', {}, b.don_vi));
}

/* ---------- Tiêu điểm nổi bật (ngay dưới tiêu đề trang chủ) ---------- */
function tieuDiemItems() {
  const out = [];
  qcTai('hero_spotlight').forEach((b) => out.push({ loai: 'qc', b }));
  S.tieuDiem().filter((t) => !t.an).forEach((t) => out.push({ loai: t.loai, t }));
  visible().filter((r) => r.noi_bat).forEach((r) => out.push({ loai: 'mo_hinh', r }));
  return out;
}
function dayTieuDiem() {
  const ds = tieuDiemItems();
  if (!ds.length) return null;
  return el('section', { class: 'td-band', 'aria-label': 'Tiêu điểm nổi bật' }, el('div', { class: 'wrap' },
    el('div', { class: 'td-head' }, el('h2', {}, 'Tiêu điểm nổi bật'), rank() === 4 ? el('a', { class: 'btn btn-plain btn-sm', href: '#dieu-hanh', onclick: () => { dhTab = 'tieu-diem'; } }, 'Quản lý') : null),
    el('div', { class: 'td-strip' }, ds.map((x) => {
      if (x.loai === 'qc') return theQC(x.b);
      if (x.loai === 'mo_hinh') {
        const d = S.latest(x.r), ps = S.photos(x.r), c = mauLV(d.linh_vuc);
        return el('button', { type: 'button', class: 'td-card td-mh', onclick: () => openDrawer(x.r.id) },
          ps.length ? el('img', { src: S.photoUrl(ps[0].id), alt: '' }) : el('span', { class: 'td-ic', style: `background:${c}`, html: lvIcon(d.linh_vuc) }),
          el('span', { class: 'chip chip-blue' }, 'Sản phẩm tiêu biểu'), el('strong', {}, d.ten_mo_hinh), el('small', {}, d.slogan || d.san_pham));
      }
      const t = x.t;
      return el(t.link && URL_OK(t.link) ? 'a' : 'div', { class: 'td-card td-tb', href: t.link && URL_OK(t.link) ? t.link : null, target: t.link ? '_blank' : null, rel: t.link ? 'noopener' : null },
        el('span', { class: 'chip ' + (t.loai === 'su_kien' ? 'chip-green' : 'chip-blue') }, t.loai === 'su_kien' ? 'Sự kiện' : 'Thông báo'), el('strong', {}, t.tieu_de), el('small', {}, t.mo_ta || ngay(t.luc)));
    }))));
}

/* ---------- View: Tổng quan ---------- */
function viewTongQuan() {
  const rs = visible();
  const ds = rs.map(S.latest);
  const tongVon = ds.reduce((s, d) => s + (+d.von_dau_tu || 0), 0);
  // Chỉ số nhạy cảm của cán bộ chỉ tính trong địa bàn phụ trách
  const rsP = trongPhamVi(rs), dsP = rsP.map(S.latest);
  const hs = rsP.map(health);
  const tb = hs.length ? Math.round(hs.reduce((s, h) => s + h.score, 0) / hs.length) : 0;
  const nOk = hs.filter((h) => h.level === 'healthy').length, nW = hs.filter((h) => h.level === 'watch').length, nC = hs.filter((h) => h.level === 'critical').length;

  const td = tieuDiemItems().filter((x) => x.loai !== 'qc')[0];
  const tdTen = td ? (td.loai === 'mo_hinh' ? `Sản phẩm tiêu biểu: ${S.latest(td.r).ten_mo_hinh}` : td.t.tieu_de) : '';
  const xemTong = rs.reduce((t, r) => t + (r.luot_xem || 0), 0);
  const moi30 = rs.filter((r) => soNgay(r.tao_luc) <= 30).length;
  const hero = el('section', { class: 'hero hero-ct' },
    el('div', { class: 'hero-bg', 'aria-hidden': 'true', html: CAU_CT_SVG }),
    el('span', { class: 'eyebrow' }, el('span', { class: 'pulse' }), 'TP. Cần Thơ • Nền tảng Dữ liệu & Bản đồ số'),
    tdTen ? el('a', { class: 'hero-news', href: '#tieu-diem', onclick: (e) => { e.preventDefault(); const t = document.getElementById('tieu-diem'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
      el('span', { class: 'chip chip-blue' }, 'Nổi bật'), el('span', {}, tdTen), el('span', { 'aria-hidden': 'true' }, '›')) : null,
    el('h1', {}, 'Bản đồ số Thanh niên ', el('br'), el('span', { class: 'grad-text' }, 'khởi nghiệp Cần Thơ.')),
    el('p', { class: 'hero-sub' }, 'Định vị từng mô hình sáng tạo, cảnh báo sớm điểm nghẽn và kết nối nguồn lực hỗ trợ tức thì cho tuổi trẻ Tây Đô.'),
    el('p', { class: 'hero-places' }, ['Cầu Cần Thơ', 'Bến Ninh Kiều', 'Chợ nổi Cái Răng', 'Sông Hậu'].map((t) => el('span', {}, t))),
    el('div', { class: 'hero-cta' },
      el('a', { class: 'btn btn-primary', href: '#ban-do' }, 'Khám phá Bản đồ số'),
      role !== 'public' ? el('a', { class: 'btn btn-ghost', href: '#khai-bao' }, role === 'youth' ? 'Cập nhật hồ sơ của tôi' : 'Khai báo / Cập nhật mô hình') : el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => openLogin() }, 'Đăng nhập để khai báo')),
    el('div', { class: 'hero-kpis', 'aria-label': 'Chỉ số trực tiếp' },
      [['Mô hình', nf.format(rs.length)], ['Xã, phường có mô hình', `${new Set(ds.map((d) => d.xa_phuong)).size}/103`], ['Lượt xem gian hàng', nf.format(xemTong)], ['Mới trong 30 ngày', nf.format(moi30)]]
        .map(([k, v]) => el('div', {}, el('strong', { class: 'num' }, v), el('small', {}, k)))),
    el('div', { class: 'hero-visual' },
      el('div', { class: 'hero-map', id: 'hero-map', 'aria-label': 'Bản đồ thu nhỏ TP. Cần Thơ' }),
      el('div', { class: 'float-cards' },
        el('div', { class: 'float-card glass' }, el('small', {}, 'Tổng mô hình'), el('strong', {}, nf.format(rs.length))),
        el('div', { class: 'float-card glass' }, el('small', {}, 'Tổng quy mô vốn'), el('strong', {}, tien(tongVon))),
        !isManager() ? el('div', { class: 'float-card glass' }, el('small', {}, 'Xã, phường có mô hình'), el('strong', {}, `${new Set(ds.map((d) => d.xa_phuong)).size}/103`))
          : el('div', { class: 'float-card glass' }, el('small', {}, 'Ổn định / Cần lưu ý'), el('strong', {}, `${nOk} / ${nW + nC}`)))),
    el('p', { style: 'margin-top:18px' }, el('span', { class: 'demo-pill' }, 'Dữ liệu minh họa: chưa phải kết quả khảo sát thật')));

  // Bento
  const lv = count(ds, (d) => d.linh_vuc);
  let acc = 0;
  const grad = lv.map(([k, n]) => { const a = (acc / ds.length) * 360; acc += n; return `${mauLV(k)} ${a}deg ${(acc / ds.length) * 360}deg`; }).join(',');
  const vay = count(ds, (d) => d.vay_nhcsxh);
  const vayN = (k) => (vay.find((x) => x[0] === k) || [0, 0])[1];
  const tienVay = dsP.filter((d) => d.vay_nhcsxh === 'da_vay').reduce((s, d) => s + (+d.so_tien_vay || 0), 0);
  const kk = count(dsP, (d) => d.kho_khan).slice(0, 3);
  const kn = count(dsP, (d) => d.kien_nghi).slice(0, 2);
  const feed = [];
  rs.forEach((r) => {
    const s = r.lich_su[r.lich_su.length - 1];
    feed.push({ luc: s.luc, t: `${S.latest(r).ten_mo_hinh}: ${s.ghi_chu.toLowerCase()}`, c: '#0071E3' });
    if (isManager() && canSee(r)) r.ho_tro.forEach((h) => feed.push({ luc: h.luc, t: `${h.loai} cho ${S.latest(r).ten_mo_hinh}`, c: '#10B981' }));
  });
  feed.sort((a, b) => b.luc.localeCompare(a.luc));
  const ringC = 2 * Math.PI * 52;

  const bento = el('section', { class: 'band band-grey' }, el('div', { class: 'wrap' },
    el('h2', { class: 'section-title' }, 'Toàn cảnh trong một màn hình.'),
    el('p', { class: 'section-sub' }, 'Số liệu tính trực tiếp từ các phiếu khai báo, tự cập nhật mỗi khi thanh niên gửi phiếu mới.'),
    el('div', { class: 'bento' },
      el('article', { class: 'card c7' }, el('h3', {}, 'Cơ cấu lĩnh vực khởi nghiệp'), el('p', { class: 'muted' }, 'Số mô hình theo lĩnh vực.'),
        el('div', { class: 'donut-row' },
          el('div', { class: 'donut', style: `background:conic-gradient(${grad || '#eee 0 360deg'})` }, el('div', { class: 'donut-c' }, el('div', {}, el('strong', {}, String(ds.length)), el('small', {}, 'mô hình')))),
          el('ul', { class: 'legend' }, lv.map(([k, n]) => el('li', {}, el('i', { style: `background:${mauLV(k)}` }), el('span', {}, k), el('b', {}, String(n))))))),
      el('article', { class: 'card c5' }, el('h3', {}, 'Vốn vay Ngân hàng CSXH'), el('p', { class: 'muted' }, 'Tình hình tiếp cận vốn vay chính sách.'),
        el('div', { class: 'stack', role: 'img', 'aria-label': `Đã vay ${vayN('da_vay')}, dự kiến ${vayN('du_kien')}, chưa có nhu cầu ${vayN('chua_co_nhu_cau')}` },
          el('div', { style: `width:${(vayN('da_vay') / (ds.length || 1)) * 100}%;background:#0071E3` }),
          el('div', { style: `width:${(vayN('du_kien') / (ds.length || 1)) * 100}%;background:#F59E0B` }),
          el('div', { style: `width:${(vayN('chua_co_nhu_cau') / (ds.length || 1)) * 100}%;background:#CBD5E1` })),
        el('ul', { class: 'legend' },
          el('li', {}, el('i', { style: 'background:#0071E3' }), el('span', {}, 'Đã vay'), el('b', {}, String(vayN('da_vay')))),
          el('li', {}, el('i', { style: 'background:#F59E0B' }), el('span', {}, 'Dự kiến vay'), el('b', {}, String(vayN('du_kien')))),
          el('li', {}, el('i', { style: 'background:#CBD5E1' }), el('span', {}, 'Chưa có nhu cầu'), el('b', {}, String(vayN('chua_co_nhu_cau'))))),
        !isManager() ? null : el('p', { style: 'margin-top:14px' }, el('span', { class: 'muted' }, rank() < 4 ? `Dư nợ đã vay trong ${phamVi()} ` : 'Tổng dư nợ đã vay '), el('br'), el('span', { class: 'big' }, tien(tienVay)))),
      !isManager() ? el('article', { class: 'card c4' }, el('h3', {}, 'Mô hình đã xác minh'), el('p', { class: 'muted' }, 'Được cán bộ Đoàn kiểm tra và chủ cơ sở đồng ý công khai.'), el('p', { class: 'big', style: 'margin-top:18px' }, String(rs.length)))
        : el('article', { class: 'card c4' }, el('h3', {}, 'Sức khỏe hệ sinh thái'), el('p', { class: 'muted' }, rank() < 4 ? `Điểm trung bình 0–100, trong ${phamVi()}.` : 'Điểm trung bình 0–100.'),
          el('div', { class: 'ring', html: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#EEF0F3" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="${tb >= 75 ? '#16A34A' : tb >= 50 ? '#F59E0B' : '#EF4444'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(tb / 100) * ringC} ${ringC}"/></svg><div class="ring-c"><div>${tb}<small>/100</small></div></div>` }),
          el('div', { class: 'health-split' }, el('span', {}, el('i', { class: 'dot', style: 'background:#16A34A' }), `${nOk} ổn định`), el('span', {}, el('i', { class: 'dot', style: 'background:#F59E0B' }), `${nW} lưu ý`), el('span', {}, el('i', { class: 'dot', style: 'background:#EF4444' }), `${nC} cảnh báo`))),
      !isManager() ? el('article', { class: 'card c4' }, el('h3', {}, 'Giai đoạn phát triển'), el('p', { class: 'muted' }, 'Số mô hình ở mỗi giai đoạn.'),
        el('ol', { class: 'ol' }, S.GIAI_DOAN.map((g) => [g, ds.filter((d) => d.giai_doan === g).length]).filter((x) => x[1]).map(([g, n]) => el('li', {}, el('span', {}, g), el('b', { class: 'num' }, String(n))))))
      : el('article', { class: 'card c4' }, el('h3', {}, 'Nút thắt nóng nhất'), el('p', { class: 'muted' }, rank() < 4 ? `Khó khăn và kiến nghị nêu nhiều nhất trong ${phamVi()}.` : 'Khó khăn và kiến nghị được nêu nhiều nhất.'),
        el('ol', { class: 'ol' }, kk.map(([k, n]) => el('li', {}, el('span', {}, k), el('b', { class: 'num' }, String(n)))), kn.map(([k, n]) => el('li', {}, el('span', {}, `Kiến nghị: ${k}`), el('b', { class: 'num' }, String(n)))))),
      el('article', { class: 'card c4' }, el('h3', {}, 'Hoạt động mới'), el('p', { class: 'muted' }, 'Lần cập nhật phiếu và lượt hỗ trợ gần nhất.'),
        el('ul', { class: 'feed' }, feed.slice(0, 5).map((f) => el('li', {}, el('i', { class: 'dot', style: `background:${f.c}` }), el('div', {}, f.t, el('small', {}, ngay(f.luc))))))))));

  const steps = el('section', { class: 'band' }, el('div', { class: 'wrap' },
    el('h2', { class: 'section-title' }, 'Vận hành hai chiều, ba bước.'),
    el('div', { class: 'steps3' },
      el('div', { class: 'step-card' }, el('span', { class: 'n' }, '01'), el('h3', {}, 'Khai báo và định vị'), el('p', {}, 'Thanh niên trả lời phiếu 3 bước trên điện thoại, bật định vị hoặc chạm vào bản đồ để ghim cơ sở.')),
      el('div', { class: 'step-card' }, el('span', { class: 'n' }, '02'), el('h3', {}, 'Lưu lịch sử, cảnh báo sớm'), el('p', {}, 'Mỗi lần cập nhật được giữ lại để so sánh. Hệ thống chấm điểm sức khỏe và báo mô hình cần đồng hành.')),
      el('div', { class: 'step-card' }, el('span', { class: 'n' }, '03'), el('h3', {}, 'Đồng hành và kết nối'), el('p', {}, 'Cán bộ Đoàn kiểm duyệt, ghi nhật ký hỗ trợ và theo dõi kết quả ngay trên hồ sơ.')))));

  const tieuBieu = rs.filter((r) => r.xac_minh === 'da_xac_minh').sort((a, b) => health(b).score - health(a).score).slice(0, 8);
  const carousel = el('section', { class: 'band band-grey' }, el('div', { class: 'wrap' },
    el('h2', { class: 'section-title' }, 'Mô hình tiêu biểu.'),
    el('div', { class: 'carousel' }, qcTai('featured_card').map((b) => { demHienQC(b); return el('article', { class: 'card qc-card' },
      el('div', { class: 'chips' }, el('span', { class: 'chip chip-amber tai-tro' }, 'Tài trợ')),
      el('h3', {}, b.tieu_de), el('p', { class: 'muted' }, b.mo_ta), el('p', { class: 'muted' }, b.don_vi),
      el('div', { class: 'actions' }, el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => xemQC(b, true) }, 'Xem chi tiết'))); }), tieuBieu.map((r) => {
      const d = S.latest(r);
      return el('article', { class: 'card' },
        el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, d.linh_vuc), !isManager() || !canSee(r) ? null : hsBadge(health(r))),
        el('h3', { html: `${esc(d.ten_mo_hinh)} ${ICON.check}` }),
        d.slogan ? el('p', { class: 'slogan' }, `“${d.slogan}”`) : null,
        el('p', { class: 'muted' }, d.san_pham),
        el('p', { class: 'muted' }, d.xa_phuong),
        el('div', { class: 'actions' },
          el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Gian hàng'),
          el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { focusId = r.id; location.hash = 'ban-do'; } }, 'Xem trên bản đồ')));
    }))));

  const td2 = dayTieuDiem();
  if (td2) td2.id = 'tieu-diem';
  const clip = el('section', { class: 'band' }, el('div', { class: 'wrap clip-row' },
    cinemaCard(),
    el('div', { class: 'clip-side' }, el('h2', { class: 'section-title' }, 'Xem để dùng ngay.'),
      el('p', { class: 'section-sub' }, 'Clip giới thiệu nền tảng và thư viện hướng dẫn ngắn cho người xem Công khai, Thanh niên, cán bộ quản lý.'),
      el('a', { class: 'btn btn-primary', href: '#huong-dan' }, 'Mở thư viện hướng dẫn'))));
  const qc = el('section', { class: 'band band-grey' }, el('div', { class: 'wrap' }, el('div', { class: 'card qc-cta' },
    el('div', {}, el('h3', {}, 'Muốn sản phẩm của đơn vị được nhiều người biết hơn?'), el('p', { class: 'muted' }, 'Đăng ký Booking quảng cáo: chọn vị trí, thời gian hiển thị. Nội dung được kiểm duyệt và gắn nhãn Tài trợ.')),
    el('button', { class: 'btn btn-primary', type: 'button', onclick: openBooking }, 'Đăng ký Booking Quảng cáo'))));
  const v = el('div', { class: 'view' }, hero, td2, dayTayDo(), bento, clip, steps, carousel, qc);
  requestAnimationFrame(() => {
    const box = v.querySelector('#hero-map');
    if (!box.isConnected || box._leaflet_id) return;
    const m = L.map(box, { zoomControl: false, scrollWheelZoom: false, attributionControl: true, minZoom: 8 });
    heroMap = m;
    nenBanDo(m);
    m.fitBounds(PHAM_VI);
    const host = box.closest('.hero-visual');
    rs.forEach((r) => {
      const d = S.latest(r);
      if (!coViTri(d)) return;
      const c = mauLV(d.linh_vuc);
      const mk = L.marker([d.vi_do, d.kinh_do], { icon: dotIcon(c), title: d.ten_mo_hinh, keyboard: true }).addTo(m);
      mk.on('click', () => openSummary(r, { map: m, marker: mk, host, hero: true, sel: (on) => { mk.setIcon(dotIcon(c, on)); mk.setZIndexOffset(on ? 1000 : 0); } }));
    });
    m.on('click', closeSummary);
  });
  return v;
}

/* ---------- View: Bản đồ số ---------- */
let focusId = null;
let mauTheo = isManager() ? 'suc_khoe' : 'linh_vuc';
let nenKieu = 'sang';
function filterPanel() {
  const chips = chipDangLoc();
  return el('div', { class: 'filters-grid' },
    el('label', { class: 'field' }, 'Tìm kiếm', el('input', { class: 'input', type: 'search', value: loc.q, placeholder: 'Tên, chủ cơ sở, sản phẩm, SĐT', oninput: debounce((e) => { loc.q = e.target.value; rerender(true); }, 250) })),
    el('div', { class: 'toolbar' }, nutLoc(), hasFilter() ? el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { clearFilter(); rerender(); } }, 'Bỏ lọc') : null),
    chips.length ? el('div', { class: 'chips' }, chips) : null);
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

let mapRef = null;
function viewBanDo() {
  const rs = filtered();
  const list = el('ul', { class: 'side-list', 'aria-label': 'Danh sách mô hình' });
  const v = el('div', { class: 'view' },
    el('div', { class: 'map-layout' },
      el('div', { class: 'side' },
        el('div', { class: 'card' }, el('h1', { style: 'font-size:22px;letter-spacing:-0.02em' }, 'Bản đồ số'),
          el('p', { class: 'muted', style: 'font-size:13px;color:var(--text-secondary);margin:4px 0 12px' }, loc.kho ? `${rs.length} cơ sở trong kho lưu trữ (không hiện trên bản đồ).` : `${rs.length} mô hình đang hiện${isPublic() ? ' (chỉ hồ sơ đã xác minh, đồng ý công khai)' : ''}.`), filterPanel()),
        list),
      el('div', { class: 'map-main' },
        el('div', { id: 'ban-do', 'aria-label': 'Bản đồ TP. Cần Thơ với các mô hình khởi nghiệp' }),
        el('div', { class: 'map-tools' },
          el('div', { class: 'seg glass', role: 'group', 'aria-label': 'Nền bản đồ' },
            [['sang', 'Bản đồ'], ['ve_tinh', 'Vệ tinh']].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(nenKieu === k), onclick: () => { nenKieu = k; rerender(); } }, t))),
          el('div', { class: 'seg glass', role: 'group', 'aria-label': 'Tô màu ghim theo' },
            [['linh_vuc', 'Lĩnh vực'], ['giai_doan', 'Giai đoạn'], ...(!isManager() ? [] : [['suc_khoe', 'Sức khỏe']])].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(mauTheo === k), onclick: () => { mauTheo = k; rerender(); } }, t))),
          el('button', { class: 'round-btn glass', type: 'button', title: 'Toàn TP. Cần Thơ', 'aria-label': 'Xem toàn TP. Cần Thơ', onclick: () => mapRef && mapRef.flyToBounds(PHAM_VI, { duration: 0.8 }), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>' }),
          el('button', { class: 'round-btn glass', type: 'button', title: 'Vị trí của tôi', 'aria-label': 'Vị trí của tôi', onclick: locateMe, html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/></svg>' })),
        el('div', { class: 'map-legend glass', id: 'map-legend' }))));

  qcTai('map_top_card').slice(0, 1).forEach((b) => { demHienQC(b); list.append(el('li', { class: 'qc-li' }, el('button', { type: 'button', onclick: () => xemQC(b, true) },
    el('strong', {}, el('span', { class: 'chip chip-amber tai-tro' }, 'Tài trợ'), ' ', b.tieu_de), el('small', {}, b.don_vi)))); });
  list.append(...rs.slice().sort((a, b) => S.latest(a).ten_mo_hinh.localeCompare(S.latest(b).ten_mo_hinh, 'vi')).map((r) => {
    const d = S.latest(r);
    return el('li', {}, el('button', { type: 'button', onclick: () => flyTo(r.id) },
      el('strong', { html: `${esc(d.ten_mo_hinh)} ${r.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }),
      el('small', {}, `${d.xa_phuong} · ${d.linh_vuc}`, phTag(r)),
      !isManager() || !canSee(r) ? null : el('span', { class: 'chips' }, hsBadge(health(r)), r.xac_minh !== 'da_xac_minh' ? el('span', { class: 'chip chip-amber' }, S.XAC_MINH[r.xac_minh]) : null)));
  }));
  if (!rs.length) list.append(el('li', { class: 'muted', style: 'padding:12px;color:var(--text-secondary)' }, 'Không có mô hình nào khớp bộ lọc.'));

  requestAnimationFrame(() => drawMap(rs, v.querySelector('#ban-do')));
  return v;
}
const markers = new Map();
function mauGhim(r) {
  const d = S.latest(r);
  return mauTheo === 'suc_khoe' ? (canSee(r) ? MAU_HS[health(r).level] : '#CBD5E1') : mauTheo === 'giai_doan' ? (MAU_GD[d.giai_doan] || '#64748B') : mauLV(d.linh_vuc);
}
function drawMap(rs, box) {
  if (!box || !box.isConnected || box._leaflet_id) return;
  const map = L.map(box, { minZoom: 8, maxZoom: 18, zoomSnap: 0.5, maxBounds: PHAM_VI.pad(0.35), maxBoundsViscosity: 0.8 });
  mapRef = map;
  nenBanDo(map, nenKieu);
  map.fitBounds(PHAM_VI);
  const cum = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 44 });
  markers.clear();
  rs.forEach((r) => {
    const d = S.latest(r);
    if (!coViTri(d)) return;
    const c = mauGhim(r);
    const m = L.marker([d.vi_do, d.kinh_do], { icon: pinIcon(c), title: d.ten_mo_hinh, keyboard: true });
    m.__mo = (center) => openSummary(r, { map, marker: m, host: box.closest('.map-main'), center, sel: (on) => { m.setIcon(pinIcon(c, on)); m.setZIndexOffset(on ? 1000 : 0); } });
    m.on('click', () => m.__mo(false));
    markers.set(r.id, m);
    cum.addLayer(m);
  });
  map.addLayer(cum);
  map.on('click', closeSummary);
  if (me) L.marker([me.lat, me.lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [16, 16] }) }).addTo(map);
  if (hasFilter() && markers.size) map.fitBounds(L.latLngBounds([...markers.values()].map((m) => m.getLatLng())).pad(0.3), { maxZoom: 14 });
  // Chú giải
  const lg = $('#map-legend');
  const items = mauTheo === 'suc_khoe' ? [...Object.entries(MUC).map(([k, t]) => [MAU_HS[k], t]), ...(rank() < 4 ? [['#CBD5E1', 'Ngoài địa bàn phụ trách']] : [])] : mauTheo === 'giai_doan' ? Object.entries(MAU_GD).map(([k, c]) => [c, k]) : [...new Set(rs.map((r) => S.latest(r).linh_vuc))].map((k) => [mauLV(k), k]);
  lg.replaceChildren(...items.map(([c, t]) => el('span', {}, el('i', { class: 'dot', style: `background:${c}` }), t)));
  if (focusId) { const id = focusId; focusId = null; setTimeout(() => flyTo(id), 300); }
  cum.__ref = true; drawMap.cum = cum;
}
function flyTo(id) {
  const m = markers.get(id);
  if (!m || !mapRef) { openDrawer(id); return; }
  if (window.innerWidth < 900) $('#ban-do').scrollIntoView({ behavior: 'instant', block: 'start' });
  drawMap.cum.zoomToShowLayer(m, () => m.__mo(true));
}
function locateMe() {
  if (!navigator.geolocation) { toast('Trình duyệt không hỗ trợ định vị'); return; }
  navigator.geolocation.getCurrentPosition((p) => {
    me = { lat: p.coords.latitude, lng: p.coords.longitude };
    toast('Đã lấy vị trí của bạn');
    rerender();
    setTimeout(() => mapRef && mapRef.flyTo([me.lat, me.lng], 13), 200);
  }, () => toast('Bạn chưa cấp quyền vị trí, bản đồ vẫn dùng bình thường'), { enableHighAccuracy: true, timeout: 10000 });
}

/* ---------- Ngăn chi tiết: Hồ sơ / Lịch sử / Đồng hành ---------- */
let drawerTab = 'ho-so';
let drawerId = null;
let lastFocus = null;
function openDrawer(id) {
  if (id !== drawerId) suaAnh = false;
  drawerId = id; drawerTab = 'gian-hang';
  demXem(S.get(id));
  lastFocus = document.activeElement;
  renderDrawer();
  const dr = $('#drawer'), sc = $('#scrim');
  dr.hidden = false; sc.hidden = false;
  requestAnimationFrame(() => { dr.classList.add('on'); sc.classList.add('on'); $('.x-btn', dr).focus(); });
}
function closeDrawer() {
  const dr = $('#drawer'), sc = $('#scrim');
  dr.classList.remove('on'); sc.classList.remove('on');
  setTimeout(() => { dr.hidden = true; sc.hidden = true; }, 400);
  drawerId = null;
  if (lastFocus) lastFocus.focus();
}
const row = (k, v) => el('div', { class: 'r' }, el('dt', {}, k), el('dd', {}, v ?? '—'));
const an = (t = 'Ẩn ở chế độ Công khai') => el('span', { class: 'hidden-note' }, t);
const list = (a, khac) => [...(a || []), khac].filter(Boolean).join('; ') || '—';
function renderDrawer() {
  const rec = S.get(drawerId);
  if (!rec) return;
  const d = S.latest(rec), h = health(rec), pub = !canSee(rec);
  const tabs = [['gian-hang', 'Gian hàng'], ['ho-so', 'Hồ sơ'], ['lich-su', `Lịch sử (${rec.lich_su.length})`]];
  if (can('support', rec)) tabs.push(['dong-hanh', `Đồng hành (${rec.ho_tro.length})`]);
  if (!tabs.some((t) => t[0] === drawerTab)) drawerTab = 'gian-hang';
  let body;
  if (drawerTab === 'gian-hang') {
    body = gianHang(rec);
  } else if (drawerTab === 'ho-so') {
    const vayTxt = S.VAY[d.vay_nhcsxh] + (d.vay_nhcsxh !== 'chua_co_nhu_cau' ? (pub ? '' : ` · ${tien(d.so_tien_vay)}`) : '');
    body = [
      !isManager() || !canSee(rec) ? null : el('div', { class: 'group' }, el('h4', {}, 'Điểm sức khỏe mô hình'),
        el('div', { style: 'padding:6px 16px 14px' }, el('div', { class: 'chips' }, hsBadge(h), el('span', { class: 'chip' }, MUC[h.level]), el('span', { class: 'chip ' + (rec.xac_minh === 'da_xac_minh' ? 'chip-green' : 'chip-amber') }, S.XAC_MINH[rec.xac_minh])),
          el('ul', { class: 'reason-list' }, el('li', {}, 'Điểm nền 60'), h.reasons.map((x) => el('li', {}, x))),
          rec.ghi_chu_duyet ? el('p', { class: 'notice notice-amber', style: 'margin-top:10px' }, 'Yêu cầu bổ sung: ' + rec.ghi_chu_duyet) : null)),
      photoGroup(rec),
      el('div', { class: 'group' }, el('h4', {}, '1. Thông tin thanh niên'), el('dl', {},
        row('Họ và tên', d.ho_ten),
        row('Chức vụ trong cơ sở', d.chuc_vu || '—'),
        row('Ngày sinh', pub ? el('span', {}, nhomTuoi(d.ngay_sinh), ' ', an('(ngày sinh đầy đủ được ẩn)')) : `${ngay(d.ngay_sinh)} (${tuoi(d.ngay_sinh)} tuổi)`),
        row('Số điện thoại, Zalo', pub ? an() : d.sdt),
        row('SĐT công khai (Liên hệ mua)', d.sdt_cong_khai && (!pub || d.hien_sdt_lien_he) ? `${dinhDangSdt(d.sdt_cong_khai)}${d.zalo ? ' · có Zalo' : ''}${d.hien_sdt_lien_he ? ' · cho hiện khi khách bấm' : ' · đang tắt'}` : pub ? 'Chưa mở' : '—'))),
      el('div', { class: 'group' }, el('h4', {}, 'Phân cấp quản lý'), el('dl', {},
        row('Thành phố', 'TP. Cần Thơ'),
        row('Xã, phường', d.xa_phuong),
        pub ? null : row('Câu hỏi, ghi chú gửi cán bộ', d.cau_hoi_cuhoi || '—'))),
      el('div', { class: 'group' }, el('h4', {}, '2. Địa chỉ cơ sở'), el('dl', {},
        row('Xã, phường', d.xa_phuong),
        row('Địa chỉ', pub ? an('Chỉ hiện xã, phường') : d.dia_chi),
        row('Vị trí', coViTri(d) ? el('a', { href: `https://www.google.com/maps/dir/?api=1&destination=${d.vi_do},${d.kinh_do}`, target: '_blank', rel: 'noopener' }, 'Chỉ đường bằng Google Maps') : 'Chưa định vị'))),
      el('div', { class: 'group' }, el('h4', {}, '3. Mô hình khởi nghiệp'), el('dl', {},
        row('Tên mô hình', d.ten_mo_hinh), row('Loại hình', d.loai_hinh), row('Lĩnh vực', d.linh_vuc), row('Giai đoạn', d.giai_doan),
        row('Sản phẩm, dịch vụ', d.san_pham), row('Quy mô đầu tư', el('span', { class: 'num' }, tien(d.von_dau_tu))))),
      el('div', { class: 'group' }, el('h4', {}, '4. Vốn vay và đánh giá'), el('dl', {},
        row('Vay vốn NHCSXH', vayTxt + (pub && d.vay_nhcsxh !== 'chua_co_nhu_cau' ? ' (số tiền được ẩn)' : '')),
        // Thuận lợi, khó khăn, kiến nghị: chỉ cán bộ Đoàn và chính chủ hồ sơ được xem
        pub ? row('Thuận lợi, khó khăn, kiến nghị', an('Chỉ cán bộ Đoàn được xem')) : [
          row('Thuận lợi', list(d.thuan_loi, d.thuan_loi_khac)),
          row('Khó khăn', list(d.kho_khan, d.kho_khan_khac)),
          row('Kiến nghị, đề xuất', list(d.kien_nghi, d.kien_nghi_khac))])),
      el('p', { class: 'muted', style: 'font-size:12.5px;color:var(--text-tertiary)' }, `Cập nhật lần cuối ${ngayGio(S.lastTime(rec))}${rec.minh_hoa ? ' · Dữ liệu minh họa' : ''}${pub ? '' : d.dong_y_cong_khai ? ' · Đồng ý hiện công khai' : ' · Không đồng ý hiện công khai'}`),
    ];
  } else if (drawerTab === 'lich-su') {
    const items = rec.lich_su.map((s, i) => ({ s, prev: i ? rec.lich_su[i - 1].du_lieu : null, i })).reverse();
    body = [el('ol', { class: 'timeline' }, items.map(({ s, prev, i }) => el('li', {}, el('div', { class: 'card', style: 'padding:14px 16px;border-radius:18px' },
      el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, `Lần ${i + 1}`), el('span', { class: 'chip' }, s.nguoi === 'can_bo' ? 'Cán bộ cập nhật' : 'Thanh niên cập nhật')),
      el('p', { style: 'font-weight:600;margin-top:6px' }, s.ghi_chu || 'Cập nhật'),
      el('p', { class: 'muted', style: 'font-size:12.5px;color:var(--text-tertiary)' }, ngayGio(s.luc)),
      prev ? diffList(prev, s.du_lieu, pub) : null))))];
  } else {
    body = [
      can('support', rec) ? supportForm(rec) : null,
      rec.ho_tro.length ? el('ol', { class: 'timeline' }, rec.ho_tro.slice().reverse().map((h) => el('li', {}, el('div', { class: 'card', style: 'padding:14px 16px;border-radius:18px' },
        el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, h.loai), el('span', { class: 'chip ' + (h.ket_qua === 'Đã giải quyết' ? 'chip-green' : h.ket_qua === 'Đang xử lý' ? 'chip-amber' : '') }, h.ket_qua)),
        el('p', { style: 'margin-top:6px' }, h.noi_dung),
        el('p', { class: 'muted', style: 'font-size:12.5px;color:var(--text-tertiary)' }, `${h.can_bo} · ${ngay(h.luc)}`)))))
        : el('p', { class: 'notice notice-blue' }, 'Chưa có lượt hỗ trợ nào được ghi nhận.'),
    ];
  }
  const dr = $('#drawer');
  dr.replaceChildren(...[
    el('div', { class: 'drawer-head' },
      el('div', {}, el('h2', { id: 'dr-title', html: `${esc(d.ten_mo_hinh)} ${rec.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }), el('p', { class: 'sub' }, `${d.linh_vuc} · ${d.xa_phuong}`),
        el('div', { class: 'chips', style: 'margin-top:6px' },
          rec.minh_hoa ? el('span', { class: 'demo-pill' }, 'Dữ liệu minh họa') : null,
          rec.luu_tru ? el('span', { class: 'chip chip-amber' }, 'Kho lưu trữ') : null,
          rec.noi_bat ? el('span', { class: 'chip chip-blue' }, 'Tiêu điểm') : null),
        el('div', { class: 'toolbar dr-acts' }, nutSua(rec, 'btn-primary'),
          can('highlight', rec) && !rec.luu_tru ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => thu('highlight', rec, () => { S.setHighlight(rec.id, !rec.noi_bat); toast(rec.noi_bat ? 'Đã đưa lên Tiêu điểm trang chủ' : 'Đã gỡ khỏi Tiêu điểm'); }) }, rec.noi_bat ? 'Gỡ khỏi Tiêu điểm' : 'Đưa lên Tiêu điểm') : null,
          isManager() && canSee(rec) ? el('span', { class: 'dr-count' }, `${nf.format(rec.luot_xem || 0)} lượt xem · ${nf.format(rec.luot_lien_he || 0)} lượt bấm liên hệ`) : null)),
      el('button', { class: 'x-btn', type: 'button', 'aria-label': 'Đóng', onclick: closeDrawer, html: ICON.x })),
    rec.luu_tru ? el('p', { class: 'notice notice-amber dr-arch' }, `Cơ sở đã bỏ tiệm ngày ${ngay(rec.luu_tru.luc)} (${rec.luu_tru.ly_do}), không còn hiện trên bản đồ.`) : null,
    el('div', { class: 'drawer-tabs' }, el('div', { class: 'seg', role: 'tablist' }, tabs.map(([k, t]) => el('button', { type: 'button', role: 'tab', 'aria-pressed': String(drawerTab === k), 'aria-selected': String(drawerTab === k), onclick: () => { drawerTab = k; renderDrawer(); } }, t)))),
    el('div', { class: 'drawer-body' }, body)].filter(Boolean));
}
const TRUONG = [['ten_mo_hinh', 'Tên mô hình'], ['giai_doan', 'Giai đoạn'], ['linh_vuc', 'Lĩnh vực'], ['loai_hinh', 'Loại hình'], ['san_pham', 'Sản phẩm'], ['von_dau_tu', 'Vốn đầu tư'], ['vay_nhcsxh', 'Vay NHCSXH'], ['so_tien_vay', 'Số tiền vay'], ['xa_phuong', 'Xã, phường'], ['sdt_cong_khai', 'SĐT công khai'], ['hien_sdt_lien_he', 'Hiện SĐT khi bấm Liên hệ mua'], ['slogan', 'Khẩu hiệu'], ['cau_chuyen', 'Câu chuyện sản phẩm'], ['chuc_vu', 'Chức vụ'], ['kho_khan', 'Khó khăn'], ['thuan_loi', 'Thuận lợi'], ['kien_nghi', 'Kiến nghị'], ['cau_hoi_cuhoi', 'Câu hỏi gửi cán bộ']];
function diffList(a, b, pub) {
  const out = [];
  for (const [k, t] of TRUONG) {
    if (pub && ['so_tien_vay', 'kho_khan', 'thuan_loi', 'kien_nghi', 'cau_hoi_cuhoi', 'sdt_cong_khai'].includes(k)) continue;
    const va = JSON.stringify(a[k] ?? ''), vb = JSON.stringify(b[k] ?? '');
    if (va === vb) continue;
    if (k === 'cau_chuyen') { out.push(el('li', {}, el('span', { style: 'color:var(--text-secondary)' }, t + ':'), el('ins', {}, 'đã cập nhật'))); continue; }
    const fmt = (x) => (k === 'von_dau_tu' || k === 'so_tien_vay' ? tien(x) : k === 'vay_nhcsxh' ? S.VAY[x] : typeof x === 'boolean' ? (x ? 'Bật' : 'Tắt') : Array.isArray(x) ? x.join(', ') || '—' : x || '—');
    let pct = null;
    if (k === 'von_dau_tu' && a[k]) { const p = Math.round(((b[k] - a[k]) / a[k]) * 100); pct = el('span', { class: p >= 0 ? 'up' : 'down' }, `${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}%`); }
    out.push(el('li', {}, el('span', { style: 'color:var(--text-secondary)' }, t + ':'), el('del', {}, fmt(a[k])), '→', el('ins', {}, fmt(b[k])), pct));
  }
  return out.length ? el('ul', { class: 'diff' }, out) : el('p', { class: 'muted', style: 'font-size:13px;color:var(--text-secondary);margin-top:6px' }, 'Không thay đổi trường nào.');
}
function supportForm(rec) {
  const f = el('form', { class: 'card', style: 'padding:16px;border-radius:18px;display:grid;gap:10px' },
    el('h3', { style: 'font-size:16px' }, 'Ghi nhận hỗ trợ mới'),
    el('label', { class: 'field' }, 'Loại hỗ trợ', el('select', { class: 'input', name: 'loai' }, S.LOAI_HO_TRO.map((x) => el('option', {}, x)))),
    el('label', { class: 'field' }, 'Nội dung', el('textarea', { class: 'input', name: 'noi_dung', required: true, placeholder: 'Ví dụ: Hướng dẫn hồ sơ vay vốn, hẹn thăm cơ sở…' })),
    el('label', { class: 'field' }, 'Kết quả', el('select', { class: 'input', name: 'ket_qua' }, ['Đang xử lý', 'Đã giải quyết', 'Cần theo dõi thêm'].map((x) => el('option', {}, x)))),
    el('button', { class: 'btn btn-primary btn-sm', type: 'submit' }, 'Lưu vào nhật ký'));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    if (thu('support', rec, () => S.addSupport(rec.id, { can_bo: auth ? `${auth.ten} (${VAI_TEN[role]})` : 'Cán bộ Đoàn', loai: fd.get('loai'), noi_dung: fd.get('noi_dung').trim(), ket_qua: fd.get('ket_qua') }))) toast('Đã lưu lượt hỗ trợ');
  });
  return f;
}

/* ---------- View: Thống kê ---------- */
let sortKey = 'cap_nhat', sortDir = -1, tblQ = '';
function bars(data, opts = {}) {
  const max = Math.max(1, ...data.map((x) => x[1]));
  return el('div', { class: 'bars' }, data.map(([k, n, c]) => {
    const inner = [el('span', { class: 'bar-label', title: k }, k), el('span', { class: 'bar-track' }, el('div', { style: `width:${(n / max) * 100}%;background:${c || opts.color || 'var(--brand-blue)'}` })), el('span', { class: 'bar-val' }, opts.fmt ? opts.fmt(n) : String(n))];
    return opts.onPick ? el('button', { class: 'bar', type: 'button', onclick: () => opts.onPick(k), 'aria-label': `Lọc theo ${k}` }, inner) : el('div', { class: 'bar' }, inner);
  }));
}
function pick(key, val) { const co = loc[key].includes(val); loc[key] = co ? loc[key].filter((x) => x !== val) : [...loc[key], val]; rerender(); toast(co ? 'Đã bỏ lọc' : `Đang lọc: ${nhanLoc(key, val)}`); }
let tkMode = 'chi-tiet';
const moXa = new Set();
function dauTrangTK() {
  const chips = chipDangLoc();
  return el('section', { class: 'page-head' }, el('div', { class: 'wrap' },
    el('h1', {}, 'Thống kê'),
    el('p', {}, isManager() ? `Số liệu trong địa bàn bạn phụ trách: ${phamVi()}.` : 'Thống kê đơn giản cho mọi người: chỉ tính mô hình đã xác minh và đồng ý công khai.'),
    rank() >= 3 ? el('div', { class: 'seg', role: 'group', 'aria-label': 'Mức thống kê', style: 'margin-top:14px' },
      [['don-gian', 'Đơn giản'], ['chi-tiet', 'Chi tiết']].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(tkMode === k), onclick: () => { tkMode = k; rerender(); } }, t))) : null,
    el('div', { class: 'chips', style: 'margin-top:12px' }, el('span', { class: 'demo-pill' }, 'Dữ liệu minh họa'), nutLoc(), chips)));
}
// Thống kê đơn giản: dành cho người xem Công khai (và CBQL khi chọn Đơn giản).
// pub = true: chỉ số liệu công khai, không có SĐT riêng, sức khỏe hay trạng thái duyệt.
function thongKeDonGian(rs, pub) {
  const daDuyet = rs.filter((r) => r.xac_minh === 'da_xac_minh').length;
  const xem = rs.reduce((t, r) => t + (r.luot_xem || 0), 0), lh = rs.reduce((t, r) => t + (r.luot_lien_he || 0), 0);
  const gd = S.GIAI_DOAN.map((g) => [g, rs.filter((r) => S.latest(r).giai_doan === g).length]).filter((x) => x[1]);
  let acc = 0;
  const grad = gd.map(([g, n]) => { const a = (acc / (rs.length || 1)) * 360; acc += n; return `${MAU_GD[g]} ${a}deg ${(acc / (rs.length || 1)) * 360}deg`; }).join(',');
  const top = (key) => rs.slice().sort((a, b) => (b[key] || 0) - (a[key] || 0)).slice(0, 5);
  const hoiTham = rs.map((r) => {
    const h = health(r), d = S.latest(r), ly = [];
    if (h.level === 'critical') ly.push('sức khỏe ở mức cảnh báo');
    else if (h.level === 'watch') ly.push('cần lưu ý');
    if (h.stale) ly.push(`${soNgay(S.lastTime(r))} ngày chưa cập nhật`);
    if ((d.cau_hoi_cuhoi || '').trim()) ly.push('có câu hỏi gửi cán bộ');
    if (r.xac_minh !== 'da_xac_minh') ly.push(S.XAC_MINH[r.xac_minh].toLowerCase());
    return { r, h, ly, diem: (h.level === 'critical' ? 3 : h.level === 'watch' ? 1 : 0) + (h.stale ? 2 : 0) + ((d.cau_hoi_cuhoi || '').trim() ? 2 : 0) };
  }).filter((x) => x.diem > 0).sort((a, b) => b.diem - a.diem || a.h.score - b.h.score).slice(0, 5);
  const listTop = (key, nhan) => el('ol', { class: 'ol' }, top(key).map((r) => el('li', {}, el('span', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); openDrawer(r.id); } }, S.latest(r).ten_mo_hinh)), el('b', { class: 'num' }, `${nf.format(r[key] || 0)} ${nhan}`))));
  const goi = (d) => { const so = chuanSdt(d.sdt); return [el('a', { class: 'btn btn-ghost btn-sm', href: 'tel:' + so }, 'Gọi'), el('a', { class: 'btn btn-plain btn-sm', href: 'https://zalo.me/' + so, target: '_blank', rel: 'noopener' }, 'Zalo')]; };
  return el('section', { class: 'band', style: 'padding-top:24px' }, el('div', { class: 'wrap grid' },
    el('section', { class: 'kpis kpis-4', 'aria-label': 'Chỉ số chính' },
      el('div', { class: 'kpi' }, el('small', {}, 'Tổng mô hình'), el('strong', {}, nf.format(rs.length)), el('span', {}, pub ? 'đã xác minh, công khai' : 'trong địa bàn')),
      pub ? el('div', { class: 'kpi' }, el('small', {}, 'Xã, phường có mô hình'), el('strong', {}, `${new Set(rs.map((r) => S.latest(r).xa_phuong)).size}/103`), el('span', {}, 'trên toàn thành phố'))
        : el('div', { class: 'kpi' }, el('small', {}, 'Đã duyệt / Chờ duyệt'), el('strong', {}, `${daDuyet} / ${rs.length - daDuyet}`), el('span', {}, 'hồ sơ')),
      el('div', { class: 'kpi' }, el('small', {}, 'Lượt xem gian hàng'), el('strong', {}, nf.format(xem)), el('span', {}, 'cộng dồn')),
      el('div', { class: 'kpi' }, el('small', {}, 'Lượt bấm liên hệ'), el('strong', {}, nf.format(lh)), el('span', {}, xem ? `${Math.round((lh / xem) * 1000) / 10}% số lượt xem`.replace('.', ',') : '—'))),
    pub ? null : el('article', { class: 'card' }, el('h3', {}, `Cần ghé hỏi thăm (${hoiTham.length})`), el('p', { class: 'muted' }, 'Tối đa 5 cơ sở cần liên hệ trước, xếp theo mức cấp bách.'),
      hoiTham.length ? el('div', { style: 'margin-top:8px' }, hoiTham.map(({ r, h, ly }) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, hsBadge(h), el('strong', {}, d.ten_mo_hinh)), el('p', {}, `${d.xa_phuong} · ${ly.join(', ')}`),
            (d.cau_hoi_cuhoi || '').trim() ? el('p', { class: 'q-note' }, `Câu hỏi: "${d.cau_hoi_cuhoi}"`) : null),
          el('div', { class: 'acts' }, goi(d), can('support', r) ? el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { openDrawer(r.id); drawerTab = 'dong-hanh'; renderDrawer(); } }, 'Ghi hỗ trợ') : null));
      })) : el('p', { class: 'notice notice-blue', style: 'margin-top:12px' }, 'Chưa có cơ sở nào cần hỏi thăm gấp.')),
    el('div', { class: 'charts-grid' },
      pub ? el('article', { class: 'card' }, el('h3', {}, 'Theo lĩnh vực'), el('p', { class: 'muted' }, 'Bấm một dòng để lọc bản đồ và danh sách.'), bars(count(rs.map(S.latest), (d) => d.linh_vuc).map(([k, n]) => [k, n, mauLV(k)]), { onPick: (k) => pick('linh_vuc', k) })) : null,
      el('article', { class: 'card' }, el('h3', {}, 'Trạng thái hoạt động'), el('p', { class: 'muted' }, 'Số mô hình theo giai đoạn.'),
        el('div', { class: 'donut-row' },
          el('div', { class: 'donut', style: `background:conic-gradient(${grad || '#eee 0 360deg'})` }, el('div', { class: 'donut-c' }, el('div', {}, el('strong', {}, String(rs.length)), el('small', {}, 'mô hình')))),
          el('ul', { class: 'legend' }, gd.map(([g, n]) => el('li', {}, el('i', { style: `background:${MAU_GD[g]}` }), el('span', {}, g), el('b', {}, String(n))))))),
      el('article', { class: 'card' }, el('h3', {}, 'Được quan tâm nhiều nhất'), el('p', { class: 'muted' }, 'Theo lượt xem và lượt bấm liên hệ.'),
        el('h4', { class: 'mini-h' }, 'Lượt xem'), listTop('luot_xem', 'lượt'), el('h4', { class: 'mini-h' }, 'Lượt bấm liên hệ'), listTop('luot_lien_he', 'lượt'))),
    el('article', { class: 'card' }, el('h3', {}, `Danh sách gọn (${rs.length})`),
      el('div', { class: 'table-wrap' }, el('table', { class: 'tbl-cards' },
        el('thead', { class: 'hide-m' }, el('tr', {}, el('th', {}, 'Mô hình'), el('th', {}, pub ? 'Lĩnh vực' : 'Trạng thái'), el('th', {}, pub ? 'Trạng thái' : 'Duyệt'), el('th', { class: 'n' }, 'Xem / Liên hệ'), el('th', {}, 'Cập nhật'))),
        el('tbody', {}, rs.slice().sort((a, b) => S.lastTime(b).localeCompare(S.lastTime(a))).map((r) => {
          const d = S.latest(r);
          return el('tr', {},
            el('td', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); openDrawer(r.id); } }, d.ten_mo_hinh), el('br'), el('small', { style: 'color:var(--text-secondary)' }, d.xa_phuong)),
            pub ? el('td', { 'data-l': 'Lĩnh vực' }, d.linh_vuc) : el('td', { 'data-l': 'Trạng thái' }, d.giai_doan),
            pub ? el('td', { 'data-l': 'Trạng thái' }, d.giai_doan) : el('td', { 'data-l': 'Duyệt' }, S.XAC_MINH[r.xac_minh]),
            el('td', { class: 'n', 'data-l': 'Xem / Liên hệ' }, `${nf.format(r.luot_xem || 0)} / ${nf.format(r.luot_lien_he || 0)}`),
            el('td', { 'data-l': 'Cập nhật' }, ngay(S.lastTime(r))));
        })))))));
}
// Bảng phân cấp: Thành phố → Xã/Phường, bấm để mở các mô hình bên trong
function bangPhanCap(rs) {
  const nhom = count(rs.map(S.latest), (d) => d.xa_phuong);
  const tk = (ds) => ({ n: ds.length, ok: ds.filter((r) => r.xac_minh === 'da_xac_minh').length, cb: ds.filter((r) => health(r).level === 'critical').length, xem: ds.reduce((t, r) => t + (r.luot_xem || 0), 0), lh: ds.reduce((t, r) => t + (r.luot_lien_he || 0), 0) });
  const o = (x) => [el('td', { class: 'n', 'data-l': 'Mô hình' }, String(x.n)), el('td', { class: 'n', 'data-l': 'Đã duyệt' }, String(x.ok)), el('td', { class: 'n', 'data-l': 'Cảnh báo' }, String(x.cb)), el('td', { class: 'n', 'data-l': 'Xem / Liên hệ' }, `${nf.format(x.xem)} / ${nf.format(x.lh)}`)];
  const rows = [];
  nhom.forEach(([xa]) => {
    const ds = rs.filter((r) => S.latest(r).xa_phuong === xa), mo = moXa.has(xa);
    rows.push(el('tr', { class: 'pc-xa' }, el('td', {}, el('button', { type: 'button', class: 'pc-btn', 'aria-expanded': String(mo), onclick: () => { if (mo) moXa.delete(xa); else moXa.add(xa); rerender(); } }, `${mo ? '▾' : '▸'} ${xa}`)), ...o(tk(ds))));
    if (mo) ds.forEach((r) => rows.push(el('tr', { class: 'pc-dv' }, el('td', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); openDrawer(r.id); } }, S.latest(r).ten_mo_hinh)), ...o(tk([r])))));
  });
  return el('article', { class: 'card' }, el('h3', {}, 'Theo phân cấp: Thành phố → Xã/Phường → Mô hình'), el('p', { class: 'muted' }, 'Bấm tên xã, phường để xem từng mô hình bên trong.'),
    el('div', { class: 'table-wrap' }, el('table', { class: 'tbl-cards' },
      el('thead', { class: 'hide-m' }, el('tr', {}, el('th', {}, 'Địa bàn'), el('th', { class: 'n' }, 'Mô hình'), el('th', { class: 'n' }, 'Đã duyệt'), el('th', { class: 'n' }, 'Cảnh báo'), el('th', { class: 'n' }, 'Xem / Liên hệ'))),
      el('tbody', {}, rows))));
}
// Mở mới và ngừng hoạt động theo tháng (6 tháng gần nhất)
function moMoiNgung() {
  const tat = trongPhamVi(S.records());
  const n = new Date(), out = [];
  for (let i = 5; i >= 0; i--) {
    const a = new Date(n.getFullYear(), n.getMonth() - i, 1), b = new Date(n.getFullYear(), n.getMonth() - i + 1, 1);
    const trong = (t) => t && new Date(t) >= a && new Date(t) < b;
    out.push([`T${a.getMonth() + 1}`, tat.filter((r) => trong(r.tao_luc)).length, tat.filter((r) => r.luu_tru && trong(r.luu_tru.luc)).length]);
  }
  const max = Math.max(1, ...out.flatMap((x) => [x[1], x[2]]));
  return el('article', { class: 'card' }, el('h3', {}, 'Mở mới và ngừng hoạt động'), el('p', { class: 'muted' }, 'Số mô hình khai báo mới và số cơ sở bỏ tiệm mỗi tháng.'),
    el('div', { class: 'trend trend-2' }, out.map(([t, m, d]) => el('div', {}, el('em', {}, `${m} / ${d}`), el('span', { class: 'tb2' }, el('b', { style: `height:${(m / max) * 100}%` }), el('b', { class: 'ng', style: `height:${(d / max) * 100}%` })), t))),
    el('div', { class: 'health-split', style: 'margin-top:10px' }, el('span', {}, el('i', { class: 'dot', style: 'background:var(--brand-blue)' }), 'Mở mới'), el('span', {}, el('i', { class: 'dot', style: 'background:var(--status-coral)' }), 'Ngừng hoạt động')));
}
function viewThongKe() {
  const rs = trongPhamVi(filtered()), ds = rs.map(S.latest), pub = !isManager();
  if (!isManager()) return el('div', { class: 'view' }, dauTrangTK(), thongKeDonGian(rs.filter(laCongKhai), true));
  if (tkMode === 'don-gian') return el('div', { class: 'view' }, dauTrangTK(), thongKeDonGian(rs, false));
  const tongVon = ds.reduce((s, d) => s + (+d.von_dau_tu || 0), 0);
  const daVay = ds.filter((d) => d.vay_nhcsxh === 'da_vay'), duKien = ds.filter((d) => d.vay_nhcsxh === 'du_kien');
  const hs = rs.map(health);
  const tb = hs.length ? Math.round(hs.reduce((s, h) => s + h.score, 0) / hs.length) : 0;
  const capNhat30 = S.records().filter((r) => rs.includes(r)).reduce((s, r) => s + r.lich_su.filter((x) => soNgay(x.luc) <= 30).length, 0);
  const qua90 = hs.filter((h) => h.stale).length;
  const xa = count(ds, (d) => d.xa_phuong);
  const kk = count(ds, (d) => d.kho_khan);
  const kn = count(ds, (d) => d.kien_nghi);

  const kpis = el('section', { class: 'kpis', 'aria-label': 'Chỉ số chính' },
    el('div', { class: 'kpi' }, el('small', {}, 'Tổng số mô hình'), el('strong', {}, nf.format(rs.length)), el('span', {}, `${rs.filter((r) => r.xac_minh === 'da_xac_minh').length} đã xác minh`)),
    el('div', { class: 'kpi' }, el('small', {}, 'Tổng vốn đầu tư'), el('strong', {}, tien(tongVon)), el('span', {}, `TB ${tien(rs.length ? tongVon / rs.length : 0)}/mô hình`)),
    el('div', { class: 'kpi' }, el('small', {}, 'Vay vốn NHCSXH'), el('strong', {}, `${daVay.length} / ${duKien.length}`), el('span', {}, pub ? 'đã vay / dự kiến vay' : `đã vay / dự kiến · ${tien(daVay.reduce((s, d) => s + (+d.so_tien_vay || 0), 0))}`)),
    el('div', { class: 'kpi' }, el('small', {}, 'Xã, phường có mô hình'), el('strong', {}, `${new Set(ds.map((d) => d.xa_phuong)).size}/103`), el('span', {}, 'trên toàn thành phố')),
    pub ? null : el('div', { class: 'kpi' }, el('small', {}, 'Sức khỏe trung bình'), el('strong', {}, `${tb}/100`), el('span', {}, `${hs.filter((h) => h.level === 'critical').length} mô hình cảnh báo đỏ`)),
    pub ? null : el('div', { class: 'kpi' }, el('small', {}, 'Cập nhật 30 ngày qua'), el('strong', {}, String(capNhat30)), el('span', {}, `${qua90} hồ sơ quá 90 ngày chưa cập nhật`)),
    pub ? null : el('div', { class: 'kpi' }, el('small', {}, 'Lượt xem / bấm liên hệ'), el('strong', {}, `${nf.format(rs.reduce((t, r) => t + (r.luot_xem || 0), 0))} / ${nf.format(rs.reduce((t, r) => t + (r.luot_lien_he || 0), 0))}`), el('span', {}, 'gian hàng trong địa bàn')),
    pub ? null : el('div', { class: 'kpi' }, el('small', {}, 'Kho lưu trữ (đã bỏ tiệm)'), el('strong', {}, String(trongPhamVi(S.records()).filter((r) => r.luu_tru).length)), el('span', {}, 'không hiện trên bản đồ')));

  const insight = [];
  if (xa[0]) {
    const top = xa.filter((x) => x[1] === xa[0][1]);
    insight.push(top.length === 1 ? `${xa[0][0]} dẫn đầu với ${xa[0][1]} mô hình.`
      : top.length <= 3 ? `${top.map((x) => x[0]).join(', ')} cùng dẫn đầu với ${xa[0][1]} mô hình mỗi nơi.`
      : `${top.length} xã, phường cùng dẫn đầu với ${xa[0][1]} mô hình mỗi nơi; mô hình đang trải khá đều.`);
  }
  if (!pub) insight.push(`${duKien.length} thanh niên dự kiến vay NHCSXH, tổng nhu cầu khoảng ${tien(duKien.reduce((s, d) => s + (+d.so_tien_vay || 0), 0))}.`);
  if (!pub && kk[0]) insight.push(`Khó khăn phổ biến nhất là "${kk[0][0].toLowerCase()}" (${kk[0][1]} mô hình nêu).`);
  if (!pub && hs.some((h) => h.level === 'critical')) insight.push(`${hs.filter((h) => h.level === 'critical').length} mô hình đang ở mức cảnh báo, nên ưu tiên liên hệ trong tuần.`);

  // Xu hướng: số mô hình tích lũy theo tháng (6 tháng gần nhất)
  const months = [];
  const n = new Date();
  for (let i = 5; i >= 0; i--) { const m = new Date(n.getFullYear(), n.getMonth() - i + 1, 1); months.push({ end: m, label: `T${m.getMonth() === 0 ? 12 : m.getMonth()}` }); }
  const trend = months.map((m) => [m.label, rs.filter((r) => new Date(r.tao_luc) < m.end).length]);
  const tmax = Math.max(1, ...trend.map((t) => t[1]));

  // Bảng
  let rows = rs.filter((r) => { const d = S.latest(r); return !tblQ || [d.ten_mo_hinh, d.ho_ten, d.xa_phuong, d.linh_vuc].join(' ').toLowerCase().includes(tblQ.toLowerCase()); });
  const keyOf = { ten: (r) => S.latest(r).ten_mo_hinh, xa: (r) => S.latest(r).xa_phuong, von: (r) => +S.latest(r).von_dau_tu, suc_khoe: (r) => health(r).score, cap_nhat: (r) => S.lastTime(r) };
  rows.sort((a, b) => { const x = keyOf[sortKey](a), y = keyOf[sortKey](b); return (x > y ? 1 : x < y ? -1 : 0) * sortDir; });
  const th = (k, t, cls) => el('th', { class: cls, scope: 'col', 'aria-sort': sortKey === k ? (sortDir > 0 ? 'ascending' : 'descending') : null }, el('button', { type: 'button', onclick: () => { if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = 1; } rerender(); } }, t + (sortKey === k ? (sortDir > 0 ? ' ↑' : ' ↓') : '')));
  const table = el('table', { class: 'tbl-cards' },
    el('thead', { class: 'hide-m' }, el('tr', {}, th('ten', 'Mô hình, chủ cơ sở'), th('xa', 'Xã, phường'), el('th', {}, 'Lĩnh vực'), pub ? null : th('suc_khoe', 'Sức khỏe', 'n'), th('von', 'Vốn', 'n'), el('th', {}, 'Vay NHCSXH'), pub ? null : el('th', {}, 'Xác minh'), th('cap_nhat', 'Cập nhật cuối'))),
    el('tbody', {}, rows.map((r) => {
      const d = S.latest(r);
      return el('tr', {},
        el('td', {}, el('a', { href: '#', onclick: (e) => { e.preventDefault(); openDrawer(r.id); } }, d.ten_mo_hinh), phTag(r), el('br'), el('small', { style: 'color:var(--text-secondary)' }, d.ho_ten)),
        el('td', { 'data-l': 'Địa bàn' }, d.xa_phuong), el('td', { 'data-l': 'Lĩnh vực' }, d.linh_vuc),
        pub ? null : el('td', { class: 'n', 'data-l': 'Sức khỏe' }, hsBadge(health(r))),
        el('td', { class: 'n', 'data-l': 'Vốn' }, tien(d.von_dau_tu)),
        el('td', { 'data-l': 'Vay' }, S.VAY[d.vay_nhcsxh] + (!pub && d.vay_nhcsxh !== 'chua_co_nhu_cau' && d.so_tien_vay ? ` · ${tien(d.so_tien_vay)}` : '')),
        pub ? null : el('td', { 'data-l': 'Xác minh' }, S.XAC_MINH[r.xac_minh]),
        el('td', { 'data-l': 'Cập nhật' }, ngay(S.lastTime(r))));
    })));

  return el('div', { class: 'view' },
    dauTrangTK(),
    el('section', { class: 'band', style: 'padding-top:24px' }, el('div', { class: 'wrap grid' },
      kpis,
      el('article', { class: 'card insights' }, el('h3', {}, 'Nhận định nhanh'), el('ul', {}, insight.map((t) => el('li', {}, t)))),
      el('div', { class: 'charts-grid' },
        el('article', { class: 'card' }, el('h3', {}, 'Theo lĩnh vực'), el('p', { class: 'muted' }, 'Số mô hình ở mỗi lĩnh vực.'), bars(count(ds, (d) => d.linh_vuc).map(([k, n]) => [k, n, mauLV(k)]), { onPick: (k) => pick('linh_vuc', k) })),
        el('article', { class: 'card' }, el('h3', {}, 'Theo xã, phường'), el('p', { class: 'muted' }, '10 địa bàn có nhiều mô hình nhất.'), bars(xa.slice(0, 10), { onPick: (k) => pick('xa_phuong', k), color: 'var(--brand-sky)' })),
        el('article', { class: 'card' }, el('h3', {}, 'Vay vốn NHCSXH'), el('p', { class: 'muted' }, pub ? 'Số hồ sơ theo tình trạng vay.' : 'Số hồ sơ và tổng số tiền.'),
          bars(Object.entries(S.VAY).map(([k, t]) => [t, ds.filter((d) => d.vay_nhcsxh === k).length, k === 'da_vay' ? '#0071E3' : k === 'du_kien' ? '#F59E0B' : '#94A3B8']), { onPick: (t) => pick('vay', Object.keys(S.VAY).find((k) => S.VAY[k] === t)) }),
          pub ? null : el('p', { style: 'margin-top:12px;font-size:14px' }, `Đã vay: ${tien(daVay.reduce((s, d) => s + (+d.so_tien_vay || 0), 0))} · Dự kiến: ${tien(duKien.reduce((s, d) => s + (+d.so_tien_vay || 0), 0))}`)),
        el('article', { class: 'card' }, el('h3', {}, 'Giai đoạn và quy mô đầu tư'), el('p', { class: 'muted' }, 'Từ ý tưởng đến mở rộng; nhóm vốn đầu tư.'),
          bars(S.GIAI_DOAN.map((g) => [g, ds.filter((d) => d.giai_doan === g).length, MAU_GD[g]])),
          bars([['Dưới 100 triệu', (d) => d.von_dau_tu < 100], ['100–500 triệu', (d) => d.von_dau_tu >= 100 && d.von_dau_tu < 500], ['500 triệu – 1 tỷ', (d) => d.von_dau_tu >= 500 && d.von_dau_tu < 1000], ['Trên 1 tỷ', (d) => d.von_dau_tu >= 1000]].map(([t, f]) => [t, ds.filter(f).length]), { color: 'var(--accent-emerald)' })),
        pub ? null : el('article', { class: 'card' }, el('h3', {}, 'Khó khăn và kiến nghị'), el('p', { class: 'muted' }, 'Số mô hình nêu mỗi ý.'), bars(kk.slice(0, 6), { color: 'var(--status-coral)' }), bars(kn.slice(0, 6), { color: 'var(--status-violet)' })),
        pub ? null : bangPhanCap(rs),
        pub ? null : moMoiNgung(),
        el('article', { class: 'card', style: pub ? 'grid-column:1/-1' : null }, el('h3', {}, 'Xu hướng theo thời gian'), el('p', { class: 'muted' }, 'Số mô hình đã khai báo, cộng dồn theo tháng.'),
          el('div', { class: 'trend' }, trend.map(([t, v]) => el('div', {}, el('em', {}, String(v)), el('b', { style: `height:${(v / tmax) * 100}%` }), t))))),
      el('article', { class: 'card' },
        el('div', { class: 'toolbar' }, el('h3', { style: 'margin-right:auto' }, `Bảng số liệu (${rows.length})`),
          el('input', { class: 'input', type: 'search', placeholder: 'Tìm trong bảng', value: tblQ, 'aria-label': 'Tìm trong bảng', oninput: debounce((e) => { tblQ = e.target.value; rerender(true); }, 300) }),
          el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => xuatCSV(rows) }, 'Xuất CSV (Excel)'),
          el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => window.print() }, 'In báo cáo')),
        el('div', { class: 'table-wrap' }, table)))));
}
function xuatCSV(rows) {
  const pub = !isManager();
  const head = ['Mô hình', 'Chủ cơ sở', 'Xã, phường', 'Lĩnh vực', 'Giai đoạn', 'Vốn đầu tư (triệu đồng)', 'Vay NHCSXH', ...(pub ? [] : ['Số tiền vay (triệu đồng)', 'Số điện thoại', 'Điểm sức khỏe', 'Xác minh']), 'Ảnh thực tế', 'Cập nhật cuối'];
  const lines = rows.map((r) => { const d = S.latest(r); return [d.ten_mo_hinh, d.ho_ten, d.xa_phuong, d.linh_vuc, d.giai_doan, d.von_dau_tu, S.VAY[d.vay_nhcsxh], ...(pub ? [] : [d.so_tien_vay ?? '', d.sdt, health(r).score, S.XAC_MINH[r.xac_minh]]), (r.anh || []).length ? `${r.anh.length} ảnh` : '', ngay(S.lastTime(r))]; });
  const csv = '\uFEFF' + [head, ...lines].map((l) => l.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), download: 'thong-ke-khoi-nghiep-can-tho.csv' });
  document.body.append(a); a.click(); a.remove();
  toast('Đã xuất tệp CSV');
}

/* ---------- View: Điều hành (Cán bộ các cấp) ---------- */
let dhTab = 'canh-bao';
const URL_OK = (u) => { try { const x = new URL(u); return x.protocol === 'https:'; } catch (e) { return false; } };
function qcDangChay(b, now = Date.now()) {
  if (b.trang_thai !== 'da_duyet' || !b.bat_dau) return false;
  const a = new Date(b.bat_dau + 'T00:00:00').getTime();
  return now >= a && now < a + b.goi * 86400000;
}
const qcHetHan = (b) => b.bat_dau && Date.now() >= new Date(b.bat_dau + 'T00:00:00').getTime() + b.goi * 86400000;
function viewDieuHanh() {
  const all = trongPhamVi(S.records());
  const dang = all.filter((r) => !r.luu_tru);
  const warn = dang.map((r) => ({ r, h: health(r) })).filter((x) => x.h.level !== 'healthy').sort((a, b) => a.h.score - b.h.score);
  const queue = dang.filter((r) => r.xac_minh !== 'da_xac_minh');
  const kho = all.filter((r) => r.luu_tru).sort((a, b) => b.luu_tru.luc.localeCompare(a.luu_tru.luc));
  const qcCho = S.bookings().filter((b) => b.trang_thai === 'cho_duyet');
  const tabs = [['canh-bao', `Cảnh báo sớm (${warn.length})`]];
  if (rank() >= 3) tabs.push(['kiem-duyet', `Kiểm duyệt (${queue.length})`], ['kho', `Kho lưu trữ (${kho.length})`]);
  if (rank() >= 3) tabs.push(['tai-khoan', 'Tài khoản']);
  if (rank() === 4) tabs.push(['tieu-diem', 'Tiêu điểm'], ['booking', `Booking QC (${qcCho.length})`], ['clip', 'Clip']);
  if (!tabs.some((t) => t[0] === dhTab)) dhTab = 'canh-bao';
  let body;
  if (dhTab === 'canh-bao') {
    body = el('article', { class: 'card' }, el('h3', {}, `Cảnh báo sớm (${warn.length})`), el('p', { class: 'muted' }, 'Mô hình vàng, đỏ trong địa bàn phụ trách, xếp theo mức cấp bách, kèm lý do trừ điểm.'),
      el('div', { style: 'margin-top:8px' }, warn.map(({ r, h }) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, hsBadge(h), el('strong', {}, d.ten_mo_hinh)), el('p', {}, `${d.xa_phuong} · ${h.reasons.filter((x) => /−|Tạm/.test(x)).join(' + ') || 'Điểm dưới ngưỡng ổn định'}`)),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { openDrawer(r.id); drawerTab = 'dong-hanh'; renderDrawer(); } }, 'Ghi nhận hỗ trợ'),
            el('a', { class: 'btn btn-ghost btn-sm', href: 'tel:' + chuanSdt(d.sdt) }, 'Gọi'),
            nutSua(r, 'btn-plain'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { focusId = r.id; location.hash = 'ban-do'; } }, 'Xem trên bản đồ')));
      })));
  } else if (dhTab === 'kiem-duyet') {
    body = el('article', { class: 'card' }, el('h3', {}, `Kiểm duyệt hồ sơ (${queue.length})`), el('p', { class: 'muted' }, 'Xác minh để cấp tích xanh. Hồ sơ chỉ hiện ở chế độ Công khai khi đã xác minh và chủ cơ sở đồng ý.'),
      queue.length ? el('div', { style: 'margin-top:8px' }, queue.map((r) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, el('span', { class: 'chip chip-amber' }, S.XAC_MINH[r.xac_minh]), el('strong', {}, d.ten_mo_hinh)),
            el('p', {}, `${d.ho_ten} · ${d.xa_phuong} · gửi ${ngay(S.lastTime(r))} · ${d.dong_y_cong_khai ? 'đồng ý công khai' : 'không đồng ý công khai'}`),
            r.ghi_chu_duyet ? el('p', {}, 'Đã yêu cầu: ' + r.ghi_chu_duyet) : null),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-green btn-sm', type: 'button', onclick: () => { if (thu('approve', r, () => S.setVerify(r.id, 'da_xac_minh'))) toast('Đã xác minh và cấp tích xanh'); } }, 'Xác minh'),
            el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => { const note = await askText('Yêu cầu bổ sung', 'Nội dung cần bổ sung (thanh niên sẽ thấy khi vào Khai báo):', r.ghi_chu_duyet || ''); if (note && thu('approve', r, () => S.setVerify(r.id, 'can_bo_sung', note))) toast('Đã gửi yêu cầu bổ sung'); } }, 'Yêu cầu bổ sung'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Xem hồ sơ')));
      })) : el('p', { class: 'notice notice-blue', style: 'margin-top:12px' }, 'Không còn hồ sơ chờ duyệt.'));
  } else if (dhTab === 'kho') {
    body = el('article', { class: 'card' }, el('h3', {}, `Kho lưu trữ (${kho.length})`), el('p', { class: 'muted' }, 'Cơ sở đã bỏ tiệm: không hiện trên bản đồ nhưng vẫn giữ hồ sơ, lịch sử để đối chiếu. Có thể khôi phục.'),
      kho.length ? el('div', { style: 'margin-top:8px' }, kho.map((r) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, el('span', { class: 'chip chip-amber' }, r.luu_tru.ly_do), el('strong', {}, d.ten_mo_hinh)),
            el('p', {}, `${d.xa_phuong} · bỏ tiệm ngày ${ngay(r.luu_tru.luc)}${r.luu_tru.nguoi ? ' · ' + r.luu_tru.nguoi : ''}${r.luu_tru.ghi_chu ? ' · ' + r.luu_tru.ghi_chu : ''}`)),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { if (thu('restore', r, () => S.restore(r.id))) toast('Đã khôi phục, cơ sở hiện lại trên bản đồ'); } }, 'Khôi phục'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Xem hồ sơ')));
      })) : el('p', { class: 'notice notice-blue', style: 'margin-top:12px' }, 'Kho lưu trữ đang trống.'));
  } else if (dhTab === 'tieu-diem') {
    const ds = S.tieuDiem();
    const noiBat = S.records().filter((r) => r.noi_bat && !r.luu_tru);
    body = el('div', { class: 'grid' },
      el('article', { class: 'card' }, el('h3', {}, 'Tiêu điểm nổi bật trên trang chủ'), el('p', { class: 'muted' }, 'Dải ngay dưới tiêu đề trang chủ: mô hình tiêu biểu, thông báo, sự kiện và quảng cáo đã duyệt (gắn nhãn Tài trợ).'),
        el('div', { class: 'toolbar', style: 'margin-top:10px' }, el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => suaTieuDiem() }, '+ Thêm thông báo, sự kiện')),
        el('div', { style: 'margin-top:8px' }, ds.map((t) => el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, el('span', { class: 'chip ' + (t.loai === 'su_kien' ? 'chip-green' : 'chip-blue') }, t.loai === 'su_kien' ? 'Sự kiện' : 'Thông báo'), t.an ? el('span', { class: 'chip' }, 'Đang ẩn') : null, el('strong', {}, t.tieu_de)), el('p', {}, t.mo_ta || '')),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => suaTieuDiem(t) }, 'Sửa'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => thu('highlight', null, () => S.saveTieuDiem({ id: t.id, an: !t.an })) }, t.an ? 'Hiện' : 'Ẩn')))))),
      el('article', { class: 'card' }, el('h3', {}, `Mô hình tiêu biểu (${noiBat.length})`), el('p', { class: 'muted' }, 'Mở một hồ sơ rồi bấm "Đưa lên Tiêu điểm" để thêm. Chỉ mô hình đã xác minh, đồng ý công khai mới hiện cho khách.'),
        el('div', { style: 'margin-top:8px' }, noiBat.map((r) => el('div', { class: 'warn-item' }, el('div', {}, el('strong', {}, S.latest(r).ten_mo_hinh), el('p', {}, S.latest(r).xa_phuong)),
          el('div', { class: 'acts' }, el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => thu('highlight', r, () => S.setHighlight(r.id, false)) }, 'Gỡ'), el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Xem')))))));
  } else if (dhTab === 'booking') {
    const ds = S.bookings();
    body = el('article', { class: 'card' }, el('h3', {}, 'Booking quảng cáo'), el('p', { class: 'muted' }, 'Chỉ CBQL Thành phố duyệt. Quảng cáo đã duyệt hiện đúng vị trí, gắn nhãn "Tài trợ", tự ẩn khi hết hạn.'),
      el('div', { style: 'margin-top:8px' }, ds.map((b) => {
        const chay = qcDangChay(b), ctr = b.xem ? Math.round((b.bam / b.xem) * 1000) / 10 : 0;
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' },
            el('span', { class: 'chip ' + (b.trang_thai === 'da_duyet' ? (chay ? 'chip-green' : '') : b.trang_thai === 'tu_choi' ? 'chip-coral' : 'chip-amber') }, b.trang_thai === 'da_duyet' ? (chay ? 'Đang chạy' : qcHetHan(b) ? 'Đã hết hạn' : 'Chờ đến ngày') : S.TRANG_THAI_QC[b.trang_thai]),
            b.minh_hoa ? el('span', { class: 'chip chip-amber' }, 'Minh họa') : null, el('strong', {}, b.tieu_de)),
            el('p', {}, `${b.don_vi} · ${S.VI_TRI_QC[b.vi_tri]} · gói ${b.goi} ngày từ ${ngay(b.bat_dau)} · SĐT ${b.sdt}`),
            b.trang_thai === 'da_duyet' ? el('p', {}, `${nf.format(b.xem || 0)} lượt hiển thị · ${nf.format(b.bam || 0)} lượt bấm · tỉ lệ bấm ${String(ctr).replace('.', ',')}%`) : null,
            b.ghi_chu ? el('p', {}, 'Ghi chú duyệt: ' + b.ghi_chu) : null),
          el('div', { class: 'acts' },
            b.trang_thai !== 'da_duyet' ? el('button', { class: 'btn btn-green btn-sm', type: 'button', onclick: () => { if (thu('ads', null, () => S.setBooking(b.id, 'da_duyet'))) toast('Đã duyệt quảng cáo'); } }, 'Duyệt') : null,
            b.trang_thai !== 'tu_choi' ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => { const n = await askText(b.trang_thai === 'da_duyet' ? 'Dừng quảng cáo' : 'Không duyệt', 'Lý do (người đăng ký sẽ được báo lại):', '', 'Xác nhận'); if (n && thu('ads', null, () => S.setBooking(b.id, 'tu_choi', n))) toast('Đã cập nhật'); } }, b.trang_thai === 'da_duyet' ? 'Dừng' : 'Không duyệt') : null,
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => xemQC(b) }, 'Xem')));
      })));
  } else {
    const m = S.media();
    const o = { gioi_thieu: m.gioi_thieu || '', bai_hoc: { ...m.bai_hoc } };
    body = el('article', { class: 'card' }, el('h3', {}, 'Gắn clip giới thiệu, clip hướng dẫn'), el('p', { class: 'muted' }, 'Dán liên kết YouTube, Google Drive (chia sẻ xem) hoặc tệp .mp4 (https). Để trống thì trang hiện ảnh bìa và các bước bằng chữ.'),
      el('div', { class: 'form-grid', style: 'margin-top:12px' },
        el('label', { class: 'field full' }, 'Clip giới thiệu nền tảng', el('input', { class: 'input', type: 'url', value: o.gioi_thieu, placeholder: 'https://youtu.be/…', oninput: (e) => { o.gioi_thieu = e.target.value.trim(); } })),
        BAI_HOC.map((b) => el('label', { class: 'field full' }, `${b.nhom}: ${b.ten}`, el('input', { class: 'input', type: 'url', value: o.bai_hoc[b.id] || '', placeholder: 'https://…', oninput: (e) => { o.bai_hoc[b.id] = e.target.value.trim(); } })))),
      el('div', { class: 'toolbar', style: 'margin-top:14px' }, el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => {
        const sai = [o.gioi_thieu, ...Object.values(o.bai_hoc)].filter((u) => u && !nhung(u));
        if (sai.length) { toast('Có liên kết chưa đúng: chỉ nhận YouTube, Google Drive hoặc tệp .mp4 (https).'); return; }
        if (thu('media', null, () => S.setMedia(o))) toast('Đã lưu liên kết clip');
      } }, 'Lưu')));
  }
  if (dhTab === 'tai-khoan') body = viewTaiKhoan();
  return el('div', { class: 'view' },
    el('section', { class: 'page-head' }, el('div', { class: 'wrap' }, el('h1', {}, 'Điều hành'), el('p', {}, `Theo dõi mô hình cần đồng hành trong địa bàn phụ trách: ${phamVi()}.`),
      el('div', { class: 'seg seg-scroll', role: 'group', style: 'margin-top:16px' },
        tabs.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(dhTab === k), onclick: () => { dhTab = k; rerender(); } }, t))))),
    el('section', { class: 'band', style: 'padding-top:20px' }, el('div', { class: 'wrap' }, body)));
}
// Tài khoản: người dùng tự đăng ký, CBQL cấp vai trò. Máy chủ kiểm tra lại quyền cấp (hàm cap_quyen).
const VAI_CAP = { cho_cap: 'Chờ cấp quyền', youth: 'Thanh niên', cbql_ward: 'CBQL Xã/Phường', cbql_city: 'CBQL Thành phố' };
let dsTK = null, dsTKLoi = '', tkLoc = 'cho_cap';
function viewTaiKhoan() {
  const card = el('article', { class: 'card' }, el('h3', {}, 'Tài khoản và quyền'),
    el('p', { class: 'muted' }, role === 'cbql_city'
      ? 'Người dùng tự đăng ký bằng tên đăng nhập và mật khẩu của họ. Anh chị chọn vai trò, xã/phường phụ trách hoặc hồ sơ của thanh niên rồi bấm Lưu.'
      : 'Anh chị cấp vai Thanh niên cho tài khoản mới đăng ký và gắn với hồ sơ trong xã, phường mình phụ trách.'));
  if (dsTK === null) {
    card.append(el('p', { class: 'muted' }, 'Đang tải danh sách tài khoản…'));
    S.dsTaiKhoan().then((d) => { dsTK = d; dsTKLoi = ''; }, (e) => { dsTK = []; dsTKLoi = e.message || 'Chưa tải được'; }).then(() => { if (curView() === 'dieu-hanh' && dhTab === 'tai-khoan') rerender(true); });
    return card;
  }
  if (dsTKLoi) card.append(el('p', { class: 'err' }, dsTKLoi));
  const nhom = [['cho_cap', 'Chờ cấp quyền'], ['tat-ca', 'Tất cả']];
  const ds = dsTK.filter((t) => t.user_id !== (auth && auth.uid) && (tkLoc === 'tat-ca' || t.vai === tkLoc));
  card.append(el('div', { class: 'seg', role: 'group', style: 'margin:10px 0' }, nhom.map(([k, t]) =>
    el('button', { type: 'button', 'aria-pressed': String(tkLoc === k), onclick: () => { tkLoc = k; rerender(true); } }, `${t} (${dsTK.filter((x) => x.user_id !== (auth && auth.uid) && (k === 'tat-ca' || x.vai === k)).length})`))));
  if (!ds.length) { card.append(el('p', { class: 'notice notice-blue' }, tkLoc === 'cho_cap' ? 'Không có tài khoản nào đang chờ cấp quyền.' : 'Chưa có tài khoản nào khác.')); return card; }
  const vaiDuoc = role === 'cbql_city' ? Object.keys(VAI_CAP) : ['cho_cap', 'youth'];
  const hoSo = S.records().filter((r) => !r.rut_gon && inScope(r));
  ds.forEach((t) => {
    const o = { vai: t.vai, xa: (t.xa || [])[0] || '', ho_so: (S.records().find((r) => !r.rut_gon && S.chuCua(r.id) === t.user_id) || {}).id || '' };
    const khu = el('div', { class: 'tk-khu' });
    const ve = () => khu.replaceChildren(
      o.vai === 'cbql_ward' ? el('label', { class: 'field' }, 'Xã, phường phụ trách',
        el('select', { class: 'input', onchange: (e) => { o.xa = e.target.value; } }, el('option', { value: '' }, 'Chọn xã, phường'), wardList.map((w) => el('option', { value: w.ten, selected: w.ten === o.xa }, w.ten)))) : null,
      o.vai === 'youth' ? el('label', { class: 'field' }, 'Gắn với hồ sơ (tùy chọn)',
        el('select', { class: 'input', onchange: (e) => { o.ho_so = e.target.value; } }, el('option', { value: '' }, 'Chưa gắn, thanh niên tự khai báo'), hoSo.map((r) => el('option', { value: r.id, selected: r.id === o.ho_so }, `${S.latest(r).ten_mo_hinh} · ${xaNgan(S.latest(r).xa_phuong)}`)))) : null);
    ve();
    card.append(el('div', { class: 'warn-item tk-dong' },
      el('div', {}, el('div', { class: 'chips' }, el('span', { class: 'chip ' + (t.vai === 'cho_cap' ? 'chip-amber' : '') }, VAI_CAP[t.vai]), el('strong', {}, t.ho_ten || t.ten_dang_nhap)),
        el('p', {}, `${t.ten_dang_nhap}${t.email && !S.laEmailNoiBo(t.email) ? ' · ' + t.email : ''}${t.xa && t.xa.length ? ' · ' + t.xa.map(xaNgan).join(', ') : ''} · đăng ký ${ngay(t.tao_luc)}`),
        el('label', { class: 'field' }, 'Vai trò', el('select', { class: 'input', onchange: (e) => { o.vai = e.target.value; ve(); } }, vaiDuoc.map((v) => el('option', { value: v, selected: v === o.vai }, VAI_CAP[v])))),
        khu),
      el('div', { class: 'acts' }, el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: async (e) => {
        if (o.vai === 'cbql_ward' && !o.xa) { toast('Chọn xã, phường phụ trách'); return; }
        if (o.vai === 'cbql_city' && !await askConfirm('Cấp quyền CBQL Thành phố?', `${t.ho_ten || t.ten_dang_nhap} sẽ có toàn quyền: mọi địa bàn, duyệt, xóa, cấp quyền tài khoản khác.`, 'Cấp quyền')) return;
        e.target.disabled = true;
        try { await S.capQuyen(t.user_id, o.vai, o.vai === 'cbql_ward' ? [o.xa] : [], o.vai === 'youth' ? o.ho_so : null); dsTK = null; toast(`Đã lưu quyền cho ${t.ho_ten || t.ten_dang_nhap}`); }
        catch (x) { toast('Chưa lưu được: ' + x.message); e.target.disabled = false; }
      } }, 'Lưu'))));
  });
  return card;
}
function suaTieuDiem(t) {
  const o = { loai: 'thong_bao', tieu_de: '', mo_ta: '', link: '', ...(t || {}) };
  openModal(t ? 'Sửa tiêu điểm' : 'Thêm thông báo, sự kiện', (close) => {
    const err = el('p', { class: 'err', role: 'alert', hidden: true });
    return [
      el('div', { class: 'seg', role: 'group' }, [['thong_bao', 'Thông báo'], ['su_kien', 'Sự kiện']].map(([k, n]) => { const b = el('button', { type: 'button', 'aria-pressed': String(o.loai === k) }, n); b.addEventListener('click', () => { o.loai = k; b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }); return b; })),
      el('label', { class: 'field' }, 'Tiêu đề', el('input', { class: 'input', value: o.tieu_de, maxlength: 90, oninput: (e) => { o.tieu_de = e.target.value; } })),
      el('label', { class: 'field' }, 'Mô tả ngắn', el('textarea', { class: 'input', rows: 2, maxlength: 200, oninput: (e) => { o.mo_ta = e.target.value; } }, o.mo_ta)),
      el('label', { class: 'field' }, 'Liên kết xem thêm (tùy chọn, https)', el('input', { class: 'input', type: 'url', value: o.link, oninput: (e) => { o.link = e.target.value.trim(); } })),
      err,
      el('div', { class: 'login-act' }, el('button', { class: 'btn btn-ghost', type: 'button', onclick: close }, 'Hủy'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: () => {
          if (o.tieu_de.trim().length < 5) { err.textContent = 'Nhập tiêu đề (ít nhất 5 ký tự).'; err.hidden = false; return; }
          if (o.link && !URL_OK(o.link)) { err.textContent = 'Liên kết phải bắt đầu bằng https://'; err.hidden = false; return; }
          if (thu('highlight', null, () => S.saveTieuDiem({ ...o, tieu_de: o.tieu_de.trim(), mo_ta: o.mo_ta.trim(), minh_hoa: false }))) { close(); toast('Đã lưu tiêu điểm'); }
        } }, 'Lưu'))];
  });
}

/* ---------- View: Khai báo (Thanh niên) ---------- */
const DRAFT = 'ct_youth_draft_v2';
let step = 1, form = null, editingId = null, wizErr = '';
function blankForm() {
  return { ho_ten: '', sdt: '', ngay_sinh: '', chuc_vu: '', xa_phuong: '', dia_chi: '', vi_do: null, kinh_do: null, ten_mo_hinh: '', loai_hinh: '', linh_vuc: '', giai_doan: '', san_pham: '', von_dau_tu: '', vay_nhcsxh: '', so_tien_vay: '', thuan_loi: [], thuan_loi_khac: '', kho_khan: [], kho_khan_khac: '', kien_nghi: [], kien_nghi_khac: '', dong_y_cong_khai: false, ghi_chu: '', anh: [],
    sdt_cong_khai: '', dung_chung: true, zalo: true, hien_sdt_lien_he: false, don_vi: '', cau_hoi_cuhoi: '', slogan: '', cau_chuyen: { nguon_goc: '', nguoi_lam: '', dac_trung: '' } };
}
function startForm(id) {
  editingId = id || null; step = 1; wizErr = '';
  if (id) {
    form = { ...blankForm(), ...JSON.parse(JSON.stringify(S.latest(S.get(id)))), ghi_chu: '', anh: S.photos(S.get(id)).map((a) => ({ ...a })) };
    form.cau_chuyen = { nguon_goc: '', nguoi_lam: '', dac_trung: '', ...(form.cau_chuyen || {}) };
    form.dung_chung = !form.sdt_cong_khai || chuanSdt(form.sdt_cong_khai) === chuanSdt(form.sdt);
  }
  else {
    const dr = localStorage.getItem(DRAFT);
    form = dr ? { ...blankForm(), ...JSON.parse(dr) } : blankForm();
    form.anh = (Array.isArray(form.anh) ? form.anh : []).filter((a) => S.photoUrl(a.id));
  }
}
function saveDraft() { if (!editingId && !S.dangXemThu()) localStorage.setItem(DRAFT, JSON.stringify(form)); }
const VALID = {
  1: () => {
    if (form.ho_ten.trim().length < 2) return 'Nhập họ và tên.';
    if (!sdtHopLe(form.sdt)) return 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 03, 05, 07, 08, 09; có thể ghi +84).';
    if (!form.dung_chung && form.sdt_cong_khai.trim() && !sdtHopLe(form.sdt_cong_khai)) return 'SĐT công khai chưa đúng (10 số, bắt đầu bằng 03, 05, 07, 08, 09).';
    if (form.hien_sdt_lien_he && !form.dung_chung && !form.sdt_cong_khai.trim()) return 'Nhập SĐT công khai hoặc tắt "Cho phép hiện SĐT khi khách bấm Liên hệ mua".';
    if (!form.ngay_sinh) return 'Chọn ngày tháng năm sinh.';
    if (!form.xa_phuong) return 'Chọn xã, phường.';
    if (role === 'cbql_ward' && !((auth && auth.xa) || []).includes(form.xa_phuong)) return `Tài khoản của bạn chỉ khai báo trong ${phamVi()}.`;
    if (form.dia_chi.trim().length < 3) return 'Nhập địa chỉ cơ sở.';
    if (form.vi_do == null) return 'Bấm "Lấy vị trí hiện tại" hoặc chạm vào bản đồ để ghim vị trí cơ sở.';
    return '';
  },
  2: () => {
    if (form.ten_mo_hinh.trim().length < 2) return 'Nhập tên mô hình.';
    if (!form.loai_hinh) return 'Chọn loại hình.';
    if (!form.linh_vuc) return 'Chọn lĩnh vực.';
    if (!form.giai_doan) return 'Chọn giai đoạn hiện tại.';
    if (form.san_pham.trim().length < 2) return 'Nhập sản phẩm, dịch vụ chính.';
    if (form.von_dau_tu === '' || +form.von_dau_tu < 0) return 'Nhập quy mô đầu tư.';
    return '';
  },
  3: () => {
    if (!form.vay_nhcsxh) return 'Chọn tình trạng vay vốn NHCSXH.';
    if (form.vay_nhcsxh !== 'chua_co_nhu_cau' && !(+form.so_tien_vay > 0)) return 'Nhập số tiền vay.';
    if (!form.thuan_loi.length && !form.thuan_loi_khac.trim()) return 'Chọn ít nhất một thuận lợi.';
    if (!form.kho_khan.length && !form.kho_khan_khac.trim()) return 'Chọn ít nhất một khó khăn.';
    return '';
  },
};
function inp(label, key, attrs = {}, req = false) {
  return el('label', { class: 'field' + (attrs.full ? ' full' : '') }, el('span', {}, label, req ? el('span', { class: 'req' }, ' *') : null),
    el('input', { class: 'input', value: form[key] ?? '', ...attrs, full: null, oninput: (e) => { form[key] = e.target.value; saveDraft(); } }));
}
function sel(label, key, opts, req = true, onch) {
  return el('label', { class: 'field' }, el('span', {}, label, req ? el('span', { class: 'req' }, ' *') : null),
    el('select', { class: 'input', onchange: (e) => { form[key] = e.target.value; saveDraft(); if (onch) onch(); } }, el('option', { value: '' }, 'Chọn…'), opts.map(([v, t]) => el('option', { value: v, selected: form[key] === v }, t))));
}
function tags(label, key, opts, req) {
  return el('fieldset', { class: 'field full', style: 'border:0;padding:0;margin:0' }, el('legend', { style: 'margin-bottom:6px' }, label, req ? el('span', { class: 'req' }, ' *') : null),
    el('div', { class: 'tag-pick' }, opts.map((o) => el('label', {}, el('input', { type: 'checkbox', checked: form[key].includes(o), onchange: (e) => { form[key] = e.target.checked ? [...form[key], o] : form[key].filter((x) => x !== o); saveDraft(); } }), el('span', {}, o)))));
}
// SĐT công khai cho khách liên hệ mua, tách khỏi SĐT riêng
function sdtCongKhaiField() {
  const trung = form.sdt && sdtHopLe(form.sdt) ? S.records().filter((r) => r.id !== editingId && chuanSdt(S.latest(r).sdt) === chuanSdt(form.sdt)) : [];
  const box = el('fieldset', { class: 'field full sdt-set' }, el('legend', {}, 'Số điện thoại công khai cho khách ', el('span', { class: 'opt' }, '(tùy chọn)')),
    trung.length ? el('p', { class: 'notice notice-amber' }, `Số điện thoại này đã có trong hồ sơ "${S.latest(trung[0]).ten_mo_hinh}". Nếu là cùng một cơ sở, hãy cập nhật hồ sơ cũ thay vì khai báo mới.`) : null,
    el('label', { class: 'consent' }, el('input', { type: 'checkbox', checked: form.dung_chung, onchange: (e) => { form.dung_chung = e.target.checked; saveDraft(); rerender(true); } }), el('span', {}, 'Dùng chung số điện thoại ở trên')),
    form.dung_chung ? null : el('input', { class: 'input', type: 'tel', inputmode: 'tel', value: form.sdt_cong_khai, placeholder: 'Số cho khách gọi mua hàng', 'aria-label': 'SĐT công khai', oninput: (e) => { form.sdt_cong_khai = e.target.value; saveDraft(); } }),
    el('label', { class: 'consent' }, el('input', { type: 'checkbox', checked: form.zalo, onchange: (e) => { form.zalo = e.target.checked; saveDraft(); } }), el('span', {}, 'Số này có dùng Zalo')),
    el('label', { class: 'consent' }, el('input', { type: 'checkbox', checked: form.hien_sdt_lien_he, onchange: (e) => { form.hien_sdt_lien_he = e.target.checked; saveDraft(); } }),
      el('span', {}, el('strong', {}, 'Cho phép hiện SĐT khi khách bấm "Liên hệ mua". '), 'Số chỉ hiện sau khi khách bấm nút, và chỉ với hồ sơ đã xác minh, đồng ý công khai.')));
  return box;
}
let wardList = [];
function viewKhaiBao() {
  const mine = S.myId() ? S.get(S.myId()) : null;
  // Thanh niên chỉ được sửa đúng hồ sơ của mình
  if (!form || (role === 'youth' && (editingId || null) !== (mine ? mine.id : null))) startForm(mine ? mine.id : null);
  const lichSu = mine ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openDrawer(mine.id) }, `Xem lịch sử (${mine.lich_su.length} lần)`) : null;
  const chooser = el('article', { class: 'card', style: 'display:grid;gap:12px' },
    role === 'youth'
      ? [el('h3', {}, mine ? 'Hồ sơ của tôi: ' + S.latest(mine).ten_mo_hinh : 'Khai báo mô hình của tôi'),
        el('p', { class: 'muted' }, mine ? `Chủ cơ sở ${S.latest(mine).ho_ten}. Bạn chỉ thấy và sửa được hồ sơ của mình. Mỗi lần gửi được lưu thành một mốc lịch sử, không ghi đè mốc cũ.` : 'Bạn chưa có hồ sơ. Điền phiếu bên dưới, gửi xong cán bộ Đoàn sẽ xác minh.'),
        lichSu ? el('div', { class: 'toolbar' }, lichSu) : null]
      : [el('h3', {}, 'Chọn hồ sơ để cập nhật'),
        el('p', { class: 'muted' }, `Chọn một hồ sơ trong địa bàn bạn phụ trách (${phamVi()}) để cập nhật thay thanh niên, hoặc khai báo mô hình mới. Mỗi lần gửi được lưu thành một mốc lịch sử, không ghi đè mốc cũ.`),
        el('div', { class: 'toolbar' },
          el('select', { class: 'input', 'aria-label': 'Chọn hồ sơ', style: 'max-width:360px', onchange: (e) => { S.setMyId(e.target.value || null); startForm(e.target.value || null); rerender(); } },
            el('option', { value: '' }, 'Khai báo mô hình mới'),
            S.records().filter(inScope).map((r) => el('option', { value: r.id, selected: r.id === S.myId() }, S.latest(r).ten_mo_hinh + (r.luu_tru ? ' (kho lưu trữ)' : r.minh_hoa ? ' (minh họa)' : '')))),
          lichSu)],
    mine && mine.xac_minh === 'can_bo_sung' ? el('p', { class: 'notice notice-amber' }, 'Cán bộ yêu cầu bổ sung: ' + mine.ghi_chu_duyet) : null,
    mine && mine.luu_tru ? el('p', { class: 'notice notice-amber' }, `Cơ sở đã bỏ tiệm ngày ${ngay(mine.luu_tru.luc)} (${mine.luu_tru.ly_do}) và đang nằm trong kho lưu trữ. Muốn hiện lại trên bản đồ, nhờ CBQL Xã/Phường khôi phục.`) : null,
    mine ? el('div', { class: 'toolbar' }, nutSua(mine)) : null,
    mine ? el('div', { class: 'chips' }, el('span', { class: 'chip ' + (mine.xac_minh === 'da_xac_minh' ? 'chip-green' : 'chip-amber') }, S.XAC_MINH[mine.xac_minh]), hsBadge(health(mine)), el('span', { class: 'chip' }, `Cập nhật cuối ${ngay(S.lastTime(mine))}`)) : null);

  let fields;
  if (step === 1) {
    fields = el('div', { class: 'form-grid' },
      inp('Họ và tên thanh niên', 'ho_ten', { autocomplete: 'name' }, true),
      inp('Số điện thoại, Zalo', 'sdt', { type: 'tel', inputmode: 'tel', placeholder: '09xx xxx xxx hoặc +84…' }, true),
      inp('Ngày tháng năm sinh', 'ngay_sinh', { type: 'date', max: new Date().toISOString().slice(0, 10) }, true),
      el('label', { class: 'field' }, 'Chức vụ trong cơ sở (nếu có)', el('input', { class: 'input', list: 'goi-y-cv', value: form.chuc_vu, oninput: (e) => { form.chuc_vu = e.target.value; saveDraft(); } }),
        el('datalist', { id: 'goi-y-cv' }, ['Chủ cơ sở', 'Chủ hộ kinh doanh', 'Đồng sáng lập', 'Giám đốc', 'Giám đốc hợp tác xã', 'Tổ trưởng tổ hợp tác', 'Quản lý vận hành'].map((x) => el('option', { value: x })))),
      el('label', { class: 'field' }, el('span', {}, 'Xã, phường tại TP. Cần Thơ', el('span', { class: 'req' }, ' *')),
        el('input', { class: 'input', list: 'ds-xa', value: form.xa_phuong, placeholder: 'Gõ để tìm trong 103 xã, phường', onchange: (e) => { const v = wardList.find((w) => w.ten.toLowerCase() === e.target.value.trim().toLowerCase()); form.xa_phuong = v ? v.ten : ''; if (!v) toast('Chọn đúng tên trong danh sách 103 xã, phường'); saveDraft(); rerender(true); } }),
        el('datalist', { id: 'ds-xa' }, wardList.map((w) => el('option', { value: w.ten }, w.truoc_day ? `Trước đây: ${w.truoc_day}` : '')))),
      inp('Địa chỉ cơ sở (ấp, khu vực, số nhà)', 'dia_chi', {}, true),
      sdtCongKhaiField(),
      el('div', { class: 'field full' }, el('span', {}, 'Vị trí cơ sở trên bản đồ', el('span', { class: 'req' }, ' *')),
        el('div', { class: 'toolbar' }, el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: gpsPick }, 'Lấy vị trí hiện tại'),
          el('span', { id: 'toa-do', style: 'font-size:13px;color:var(--text-secondary)' }, form.vi_do != null ? `Đã ghim: ${(+form.vi_do).toFixed(5)}, ${(+form.kinh_do).toFixed(5)}` : 'Hoặc chạm vào bản đồ bên dưới để ghim, kéo ghim để chỉnh.')),
        el('div', { class: 'mini-map', id: 'mini-map' })));
  } else if (step === 2) {
    fields = el('div', { class: 'form-grid' },
      inp('Tên mô hình, cơ sở', 'ten_mo_hinh', { full: true }, true),
      sel('Loại hình', 'loai_hinh', S.LOAI_HINH.map((x) => [x, x])),
      sel('Lĩnh vực', 'linh_vuc', S.LINH_VUC.map((x) => [x, x])),
      sel('Giai đoạn hiện tại', 'giai_doan', S.GIAI_DOAN.map((x) => [x, x])),
      inp('Quy mô đầu tư (triệu đồng)', 'von_dau_tu', { type: 'number', min: 0, step: 1, inputmode: 'numeric' }, true),
      el('div', { class: 'field full' }, 'Chọn nhanh quy mô', el('div', { class: 'chips' }, [[50, '50 triệu'], [100, '100 triệu'], [300, '300 triệu'], [500, '500 triệu'], [1000, '1 tỷ']].map(([v, t]) => el('button', { class: 'chip chip-blue', type: 'button', onclick: () => { form.von_dau_tu = v; saveDraft(); rerender(); } }, t)))),
      el('label', { class: 'field full' }, el('span', {}, 'Sản phẩm, dịch vụ chính', el('span', { class: 'req' }, ' *')), el('textarea', { class: 'input', oninput: (e) => { form.san_pham = e.target.value; saveDraft(); } }, form.san_pham)),
      inp('Khẩu hiệu gian hàng', 'slogan', { full: true, maxlength: 80, placeholder: 'Ví dụ: Sạch từ gốc, ngon tận tay' }),
      el('fieldset', { class: 'field full story-set' }, el('legend', {}, 'Câu chuyện sản phẩm ', el('span', { class: 'opt' }, '(tùy chọn, hiện ở Gian hàng để khách hiểu sản phẩm)')),
        [['nguon_goc', 'Nguồn gốc', 'Nguyên liệu từ đâu, vì sao chọn vùng này?'], ['nguoi_lam', 'Người làm ra', 'Ai làm, bao nhiêu người, gắn bó thế nào?'], ['dac_trung', 'Điểm đặc trưng', 'Khác gì sản phẩm cùng loại, nét riêng Cần Thơ?']].map(([k, t, ph]) =>
          el('label', { class: 'field' }, t, el('textarea', { class: 'input', rows: 2, maxlength: 400, placeholder: ph, oninput: (e) => { form.cau_chuyen[k] = e.target.value; saveDraft(); } }, form.cau_chuyen[k] || '')))),
      el('div', { class: 'field full' }, el('span', {}, 'Hình ảnh thực tế cơ sở / sản phẩm ', el('span', { class: 'opt' }, '(tùy chọn, tối đa 3 ảnh)')),
        photoPicker({ list: form.anh, max: 3, onChange: () => saveDraft(), lost: () => rerender(true) })));
  } else {
    fields = el('div', { class: 'form-grid' },
      sel('Vay vốn Ngân hàng Chính sách xã hội', 'vay_nhcsxh', Object.entries(S.VAY), true, () => rerender()),
      form.vay_nhcsxh && form.vay_nhcsxh !== 'chua_co_nhu_cau' ? inp(form.vay_nhcsxh === 'da_vay' ? 'Số tiền đã vay (triệu đồng)' : 'Số tiền dự kiến vay (triệu đồng)', 'so_tien_vay', { type: 'number', min: 0, inputmode: 'numeric' }, true) : el('span'),
      tags('Thuận lợi đang có', 'thuan_loi', S.THUAN_LOI, true),
      inp('Thuận lợi khác', 'thuan_loi_khac', { full: true }),
      tags('Khó khăn gặp phải', 'kho_khan', S.KHO_KHAN, true),
      inp('Khó khăn khác', 'kho_khan_khac', { full: true }),
      tags('Kiến nghị, đề xuất', 'kien_nghi', S.KIEN_NGHI, false),
      el('label', { class: 'field full' }, 'Kiến nghị cụ thể', el('textarea', { class: 'input', oninput: (e) => { form.kien_nghi_khac = e.target.value; saveDraft(); } }, form.kien_nghi_khac)),
      el('label', { class: 'field full' }, el('span', {}, 'Câu hỏi / Ghi chú trao đổi thêm với cán bộ Đoàn ', el('span', { class: 'opt' }, '(tùy chọn, chỉ cán bộ phụ trách thấy)')),
        el('textarea', { class: 'input', rows: 2, maxlength: 500, placeholder: 'Ví dụ: nhờ hướng dẫn thủ tục vay vốn, hỏi lịch tập huấn…', oninput: (e) => { form.cau_hoi_cuhoi = e.target.value; saveDraft(); } }, form.cau_hoi_cuhoi)),
      editingId ? inp('Ghi chú lần cập nhật này', 'ghi_chu', { full: true, placeholder: 'Ví dụ: mở thêm điểm bán, đã nhận khoản vay…' }) : null,
      el('label', { class: 'consent full' }, el('input', { type: 'checkbox', checked: form.dong_y_cong_khai, onchange: (e) => { form.dong_y_cong_khai = e.target.checked; saveDraft(); } }),
        el('span', {}, el('strong', {}, 'Tôi đồng ý hiện hồ sơ và vị trí cơ sở ở chế độ Công khai. '), 'Khi công khai chỉ hiện tên mô hình, sản phẩm, câu chuyện sản phẩm, lĩnh vực, xã/phường và vị trí; luôn ẩn số điện thoại riêng, ngày sinh đầy đủ, địa chỉ chi tiết và số tiền vay. SĐT công khai chỉ hiện khi bạn bật "Cho phép hiện SĐT khi khách bấm Liên hệ mua". Có thể bỏ đồng ý bất cứ lúc nào bằng cách cập nhật phiếu.')));
  }
  const wiz = el('article', { class: 'card wizard' },
    el('h3', {}, editingId ? 'Cập nhật phiếu khảo sát' : 'Phiếu khảo sát khởi nghiệp'),
    el('div', { class: 'progress', 'aria-label': `Bước ${step} trên 3` }, ['Thông tin và vị trí', 'Mô hình', 'Vốn vay và đề xuất'].map((t, i) => el('div', { class: i + 1 === step ? 'on' : i + 1 < step ? 'done' : '' }, `${i + 1}. ${t}`))),
    fields,
    wizErr ? el('p', { class: 'err', role: 'alert', style: 'margin-top:14px' }, wizErr) : null,
    el('div', { class: 'wiz-foot' },
      step > 1 ? el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { step--; wizErr = ''; rerender(); window.scrollTo({ top: 0 }); } }, 'Quay lại') : el('span', { style: 'font-size:12.5px;color:var(--text-tertiary)' }, editingId ? '' : 'Bản nháp tự lưu trên máy này'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: nextStep }, step < 3 ? 'Tiếp tục' : editingId ? 'Gửi cập nhật' : 'Gửi phiếu')));
  const v = el('div', { class: 'view' },
    el('section', { class: 'page-head' }, el('div', { class: 'wrap' }, el('h1', {}, 'Khai báo'), el('p', {}, 'Thanh niên tự khai và cập nhật tình hình khởi nghiệp. Nhập trên điện thoại khoảng 2–3 phút.'))),
    el('section', { class: 'band', style: 'padding-top:20px' }, el('div', { class: 'wrap grid', style: 'max-width:760px' }, chooser, wiz)));
  if (step === 1) requestAnimationFrame(miniMap);
  return v;
}
function nextStep() {
  wizErr = VALID[step]();
  if (wizErr) { rerender(); return; }
  if (step < 3) { step++; rerender(); window.scrollTo({ top: 0 }); return; }
  const d = { ...form, cau_chuyen: { ...form.cau_chuyen } };
  delete d.ghi_chu;
  delete d.dung_chung;
  delete d.anh; // ảnh không chép vào các mốc lịch sử, chỉ lưu mã ảnh trên hồ sơ
  d.sdt = /^0900 ?000/.test(d.sdt.trim()) ? d.sdt.trim() : dinhDangSdt(d.sdt);
  d.sdt_cong_khai = form.dung_chung ? d.sdt : (d.sdt_cong_khai.trim() ? dinhDangSdt(d.sdt_cong_khai) : '');
  ['slogan', 'cau_hoi_cuhoi'].forEach((k) => { d[k] = String(d[k] || '').trim(); });
  Object.keys(d.cau_chuyen).forEach((k) => { d.cau_chuyen[k] = String(d.cau_chuyen[k] || '').trim(); });
  const anh = form.anh || [];
  d.von_dau_tu = +d.von_dau_tu;
  d.so_tien_vay = d.vay_nhcsxh === 'chua_co_nhu_cau' ? null : +d.so_tien_vay;
  d.vi_do = +d.vi_do; d.kinh_do = +d.kinh_do;
  if (S.dangXemThu()) { wizErr = 'Đang xem thử: phiếu không được gửi lên máy chủ. Đăng nhập tài khoản thật để khai báo.'; rerender(); return; }
  let rec;
  try {
    rec = S.addSnapshot(editingId, d, form.ghi_chu.trim() || (editingId ? 'Cập nhật phiếu' : 'Khai báo lần đầu'), rank() >= 2 ? 'can_bo' : 'thanh_nien');
    const anhCu = JSON.stringify((rec.anh || []).map((a) => [a.id, a.chu_thich]));
    if (anhCu !== JSON.stringify(anh.map((a) => [a.id, a.chu_thich]))) S.setPhotos(rec.id, anh);
  } catch (e) {
    wizErr = e && e.code === 'quyen' ? lyDoTuChoi(editingId ? 'edit' : 'create', editingId ? S.get(editingId) : null) : 'Chưa lưu được, hãy thử lại.';
    rerender(); return;
  }
  localStorage.removeItem(DRAFT);
  toast(editingId ? 'Đã lưu cập nhật, mốc cũ vẫn được giữ' : 'Đã gửi phiếu, đang chờ cán bộ xác minh');
  startForm(rec.id);
  rerender();
  openDrawer(rec.id); drawerTab = 'lich-su'; renderDrawer();
}
let pickMarker = null, pickMap = null;
function miniMap() {
  const box = $('#mini-map'); if (!box || box._leaflet_id) return;
  pickMap = L.map(box, { minZoom: 8, maxBounds: PHAM_VI.pad(0.35) });
  nenBanDo(pickMap);
  const ref = form.vi_do != null ? [form.vi_do, form.kinh_do] : null;
  if (ref) pickMap.setView(ref, 15); else pickMap.fitBounds(PHAM_VI);
  const setPin = (ll) => {
    form.vi_do = +ll.lat.toFixed(6); form.kinh_do = +ll.lng.toFixed(6); saveDraft();
    if (!pickMarker) { pickMarker = L.marker(ll, { draggable: true, icon: pinIcon('#0071E3') }).addTo(pickMap); pickMarker.on('dragend', () => setPin(pickMarker.getLatLng())); }
    else pickMarker.setLatLng(ll);
    const t = $('#toa-do'); if (t) t.textContent = `Đã ghim: ${form.vi_do.toFixed(5)}, ${form.kinh_do.toFixed(5)}`;
  };
  pickMarker = null;
  if (ref) setPin(L.latLng(ref));
  pickMap.on('click', (e) => setPin(e.latlng));
  miniMap.setPin = setPin;
}
function gpsPick() {
  if (!navigator.geolocation) { toast('Trình duyệt không hỗ trợ định vị'); return; }
  toast('Đang lấy vị trí…');
  navigator.geolocation.getCurrentPosition((p) => {
    const ll = L.latLng(p.coords.latitude, p.coords.longitude);
    if (!PHAM_VI.pad(0.2).contains(ll)) toast('Vị trí hiện tại nằm ngoài TP. Cần Thơ, hãy chạm vào bản đồ để ghim');
    else { miniMap.setPin(ll); pickMap.setView(ll, 16); toast('Đã ghim vị trí hiện tại'); }
  }, () => toast('Chưa được cấp quyền vị trí, hãy chạm vào bản đồ để ghim'), { enableHighAccuracy: true, timeout: 12000 });
}

/* ---------- Vẽ trang ---------- */
function rerender(keepFocus) {
  const active = keepFocus ? document.activeElement : null;
  const selStart = active && active.selectionStart;
  closeSummary(true);
  if (mapRef) { mapRef.remove(); mapRef = null; }
  if (heroMap) { heroMap.remove(); heroMap = null; }
  if (pickMap) { pickMap.remove(); pickMap = null; }
  renderNav();
  const v = curView();
  const main = $('#noi-dung');
  const node = v === 'ban-do' ? viewBanDo() : v === 'thong-ke' ? viewThongKe() : v === 'dieu-hanh' ? viewDieuHanh() : v === 'khai-bao' ? viewKhaiBao() : v === 'huong-dan' ? viewHuongDan() : viewTongQuan();
  if (keepFocus) node.style.animation = 'none';
  main.replaceChildren(node);
  if (active && active.type === 'search') {
    const same = [...main.querySelectorAll('input[type=search]')].find((x) => x.placeholder === active.placeholder);
    if (same) { same.focus(); try { same.setSelectionRange(selStart, selStart); } catch (e) { /* */ } }
  }
  if (drawerId) renderDrawer();
}

async function boot() {
  localStorage.removeItem('ct_auth'); localStorage.removeItem('ct_youth_link'); // khóa của bản đăng nhập dùng thử cũ
  S.onError((m) => toast('Chưa lưu được lên máy chủ: ' + m));
  S.onPasswordRecovery(() => openLogin('doi-mat-khau'));
  S.onXemThuChan((m) => toast(m));
  try { await S.init(); } catch (e) {
    $('#noi-dung').replaceChildren(el('section', { class: 'band' }, el('div', { class: 'wrap' }, el('p', { class: 'notice notice-amber' }, 'Chưa kết nối được máy chủ dữ liệu. Hãy kiểm tra mạng rồi tải lại trang.'))));
    return;
  }
  napAuth();
  if (auth && params.get('mode') !== 'public') role = auth.vai;
  mauTheo = isManager() ? 'suc_khoe' : 'linh_vuc';
  wardList = await fetch('data/xa-phuong.json').then((r) => r.json()).catch(() => []);
  S.onChange(() => rerender());
  $('#btn-login').addEventListener('click', () => openLogin());
  const bq = $('#btn-booking'); if (bq) bq.addEventListener('click', openBooking);
  // Mở liên kết tới mục cần đăng nhập (Khai báo, Điều hành) khi chưa đăng nhập: hiện màn đăng nhập
  const canDangNhap = () => { const h = location.hash.slice(1); if (role === 'public' && VIEWS.some((v) => v.id === h && v.min)) openLogin(); };
  window.addEventListener('hashchange', () => { canDangNhap(); rerender(); window.scrollTo({ top: 0 }); });
  $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (modalEl) { if (e.key === 'Escape') closeModal(); return; }
    if (locEl) { if (e.key === 'Escape') locEl.dong(); return; }
    if (loginEl) { if (e.key === 'Escape') closeLogin(); return; }
    if (lb) { if (e.key === 'Escape') closeLightbox(); else if (e.key === 'ArrowRight') lb.buoc(1); else if (e.key === 'ArrowLeft') lb.buoc(-1); return; }
    if (e.key !== 'Escape') return;
    if (drawerId) closeDrawer(); else if (sum) closeSummary();
  });
  // Cài đặt
  const btn = $('#btn-settings'), menu = $('#menu-settings');
  btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('.settings')) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  menu.addEventListener('click', async (e) => {
    const act = e.target.dataset.act; if (!act) return;
    menu.hidden = true;
    if (act === 'export') { const a = el('a', { href: URL.createObjectURL(new Blob([S.exportJSON()], { type: 'application/json' })), download: 'sao-luu-ban-do-khoi-nghiep.json' }); document.body.append(a); a.click(); a.remove(); }
  });
  const net = () => { $('#net-state').textContent = navigator.onLine ? 'Đang trực tuyến · dữ liệu dùng chung trên máy chủ' : 'Ngoại tuyến · chưa lưu được thay đổi'; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();

  rerender();
  // Liên kết mở thẳng một vai xem thử: ?xem-thu=thanh-nien | cbql-xa-phuong | cbql-thanh-pho
  const xtv = XT_URL[params.get('xem-thu') || ''];
  if (xtv && xtv !== 'public' && !S.phienDangNhap()) { try { await vaoXemThu(xtv); } catch (e) { /* giữ chế độ Công khai */ } }
  else canDangNhap();
  const sid = params.get('startup');
  if (sid && S.get(sid)) setTimeout(() => openDrawer(sid), 300);
}
boot();
