// Bản đồ số Thanh niên khởi nghiệp Cần Thơ: 3 góc nhìn Cán bộ / Thanh niên / Công khai
import * as S from './store.js?v=5';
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
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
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

/* ---------- Vai trò và đăng nhập dùng thử ----------
   Mặc định ai mở trang cũng ở chế độ Công khai. Cán bộ và Thanh niên phải đăng nhập.
   Đây là đăng nhập DÙNG THỬ (tài khoản ghi sẵn, kiểm tra ngay trên trình duyệt), chưa phải bảo mật thật:
   dữ liệu vẫn lưu trên từng máy. Khi chuyển dữ liệu lên máy chủ (Supabase) sẽ thay bằng đăng nhập thật. */
const TK_THU = [
  { tk: 'canbo', mk: 'canbo123', vai: 'manager', ten: 'Cán bộ Đoàn (dùng thử)' },
  { tk: 'thanhnien', mk: 'thanhnien123', vai: 'youth', ten: 'Thanh niên (dùng thử)', ho_so: 'vd-01' },
];
const AUTH = 'ct_auth', YOUTH_LINK = 'ct_youth_link';
localStorage.removeItem('ct_role'); // khóa cũ của nút chuyển góc nhìn, không dùng nữa
let auth = null;
try { const a = JSON.parse(localStorage.getItem(AUTH) || 'null'); auth = a && TK_THU.find((t) => t.tk === a.tk) || null; } catch (e) { auth = null; }
const params = new URLSearchParams(location.search);
let role = auth ? auth.vai : 'public';
if (params.get('mode') === 'public') role = 'public';
const VAI_TEN = { manager: 'Cán bộ Đoàn', youth: 'Thanh niên', public: 'Công khai' };
const isPublic = () => role === 'public';
const isManager = () => role === 'manager';
// Được xem thông tin nhạy cảm (SĐT, ngày sinh, địa chỉ, số tiền vay): cán bộ, hoặc chính chủ hồ sơ
const canSee = (rec) => isManager() || (role === 'youth' && rec && rec.id === S.myId());

// Hồ sơ hiển thị theo vai trò. Công khai: chỉ đã xác minh và chủ cơ sở đồng ý.
function visible() {
  const all = S.records();
  if (role === 'manager') return all;
  return all.filter((r) => (r.xac_minh === 'da_xac_minh' && S.latest(r).dong_y_cong_khai) || (role === 'youth' && r.id === S.myId()));
}

/* ---------- Điều hướng ---------- */
const VIEWS = [
  { id: 'tong-quan', ten: 'Tổng quan', icon: '<path d="M4 11l8-7 8 7v9H4z"/>' },
  { id: 'ban-do', ten: 'Bản đồ số', icon: '<path d="M3 6.5l5.5-2.5 7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20zM8.5 4v13.5M15.5 6.5V20"/>' },
  { id: 'thong-ke', ten: 'Thống kê', icon: '<path d="M5 20V10M12 20V4M19 20v-7"/>' },
  { id: 'dieu-hanh', ten: 'Điều hành', icon: '<path d="M12 3l8 4v5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V7z"/>', role: ['manager'] },
  { id: 'khai-bao', ten: 'Khai báo', icon: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>', role: ['manager', 'youth'] },
];
const navVisible = () => VIEWS.filter((v) => !v.role || v.role.includes(role));
function curView() {
  const h = location.hash.slice(1);
  const ok = navVisible().map((v) => v.id);
  return ok.includes(h) ? h : 'tong-quan';
}
function renderNav() {
  const cur = curView();
  const canhBao = isManager() ? S.records().filter((r) => r.xac_minh !== 'da_xac_minh' || health(r).level === 'critical').length : 0;
  const make = (v, mobile) => el('a', { href: '#' + v.id, class: v.id === cur ? 'on' : '', 'aria-current': v.id === cur ? 'page' : null },
    mobile ? el('span', { class: 'tab-ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${v.icon}</svg>` }) : null,
    v.ten, v.id === 'dieu-hanh' && canhBao ? el('span', { class: 'badge-dot', 'aria-label': `${canhBao} việc cần xem` }, String(canhBao)) : null);
  $('#nav-links').replaceChildren(...navVisible().map((v) => make(v, false)));
  $('#tabbar').replaceChildren(...navVisible().map((v) => make(v, true)));
  const lb = $('#btn-login');
  if (lb) {
    lb.classList.toggle('in', role !== 'public');
    lb.replaceChildren(role === 'public'
      ? el('span', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4"/></svg>' })
      : el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }),
    el('span', {}, role === 'public' ? 'Đăng nhập' : VAI_TEN[role]));
    lb.setAttribute('aria-label', role === 'public' ? 'Đăng nhập' : `Đang đăng nhập: ${VAI_TEN[role]}. Mở để đăng xuất`);
  }
  document.querySelectorAll('#menu-settings [data-act]').forEach((b) => { b.hidden = !isManager(); });
}

/* ---------- Màn đăng nhập ---------- */
let loginEl = null, loginBack = null;
function doiVai(vaiMoi) {
  role = vaiMoi;
  mauTheo = role === 'manager' ? 'suc_khoe' : 'linh_vuc';
  if (role !== 'manager') { loc.vay = ''; loc.suc_khoe = ''; }
  form = null; editingId = null; step = 1; wizErr = '';
  if (drawerId) closeDrawer();
  if (sum) closeSummary();
  if (!navVisible().some((v) => v.id === location.hash.slice(1))) location.hash = 'tong-quan';
  rerender();
}
function dangNhap(tk, mk) {
  const t = TK_THU.find((x) => x.tk === tk.trim().toLowerCase() && x.mk === mk);
  if (!t) return false;
  auth = t; localStorage.setItem(AUTH, JSON.stringify({ tk: t.tk }));
  if (t.vai === 'youth') {
    const id = localStorage.getItem(YOUTH_LINK) || t.ho_so;
    S.setMyId(id && S.get(id) ? id : (S.get(t.ho_so) ? t.ho_so : null));
  }
  closeLogin();
  doiVai(t.vai);
  toast(t.vai === 'manager' ? 'Đã đăng nhập Cán bộ Đoàn: thấy đầy đủ hồ sơ' : 'Đã đăng nhập Thanh niên: chỉ thấy hồ sơ của mình');
  return true;
}
function dangXuat() {
  if (role === 'youth' && S.myId()) localStorage.setItem(YOUTH_LINK, S.myId());
  auth = null; localStorage.removeItem(AUTH);
  S.setMyId(null);
  closeLogin();
  doiVai('public');
  toast('Đã đăng xuất, trang trở về chế độ Công khai');
}
function openLogin() {
  if (loginEl) return;
  loginBack = document.activeElement;
  const err = el('p', { class: 'err', role: 'alert', hidden: true }, 'Sai tài khoản hoặc mật khẩu.');
  const tkIn = el('input', { class: 'input', id: 'lg-tk', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' });
  const mkIn = el('input', { class: 'input', id: 'lg-mk', type: 'password', autocomplete: 'current-password' });
  const vai = (cls, ten, mo) => el('li', {}, el('span', { class: 'login-dot ' + cls, 'aria-hidden': 'true' }), el('div', {}, el('strong', {}, ten), el('span', {}, mo)));
  const giaiThich = el('ul', { class: 'role-list' },
    vai('public', 'Công khai (không cần đăng nhập)', 'Xem bản đồ và thống kê các mô hình đã được xác minh, chủ cơ sở đồng ý công khai. Ẩn số điện thoại, ngày sinh, địa chỉ chi tiết, số tiền vay.'),
    vai('youth', 'Thanh niên', 'Khai báo mô hình mới hoặc cập nhật hồ sơ của chính mình, thêm ảnh cơ sở. Chỉ xem đầy đủ hồ sơ của mình.'),
    vai('manager', 'Cán bộ Đoàn', 'Xem tất cả hồ sơ kể cả hồ sơ chờ xác minh, xác minh hồ sơ, mục Điều hành, ghi nhật ký hỗ trợ, xuất dữ liệu.'));
  let body;
  if (role !== 'public' && auth) {
    body = [el('h2', { id: 'lg-title' }, 'Tài khoản'),
      el('div', { class: 'login-who' }, el('span', { class: 'login-dot ' + role, 'aria-hidden': 'true' }),
        el('div', {}, el('strong', {}, auth.ten), el('span', {}, `Tài khoản: ${auth.tk} · Vai trò: ${VAI_TEN[role]}`))),
      el('p', { class: 'notice notice-amber' }, 'Đây là đăng nhập dùng thử để xem thử các vai trò, chưa phải bảo mật thật.'),
      giaiThich,
      el('div', { class: 'login-act' },
        el('button', { class: 'btn btn-ghost', type: 'button', onclick: closeLogin }, 'Đóng'),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: dangXuat }, 'Đăng xuất'))];
  } else {
    const thu = (t) => el('button', { type: 'button', class: 'demo-acc', onclick: () => { tkIn.value = t.tk; mkIn.value = t.mk; err.hidden = true; } },
      el('span', { class: 'login-dot ' + t.vai, 'aria-hidden': 'true' }), el('span', {}, el('strong', {}, VAI_TEN[t.vai]), el('code', {}, `${t.tk} / ${t.mk}`)), el('em', {}, 'Điền sẵn'));
    body = [el('h2', { id: 'lg-title' }, 'Đăng nhập'),
      el('p', { class: 'muted' }, 'Không đăng nhập vẫn xem được bản đồ ở chế độ Công khai. Mỗi vai trò làm được những việc sau:'),
      giaiThich,
      el('form', { class: 'login-form', onsubmit: (e) => { e.preventDefault(); if (!dangNhap(tkIn.value, mkIn.value)) { err.hidden = false; mkIn.select(); } } },
        el('label', { class: 'field', for: 'lg-tk' }, 'Tài khoản'), tkIn,
        el('label', { class: 'field', for: 'lg-mk' }, 'Mật khẩu'), mkIn,
        err,
        el('div', { class: 'login-act' },
          el('button', { class: 'btn btn-ghost', type: 'button', onclick: closeLogin }, 'Để sau'),
          el('button', { class: 'btn btn-primary', type: 'submit' }, 'Đăng nhập'))),
      el('div', { class: 'notice notice-amber login-demo' },
        el('strong', {}, 'Tài khoản dùng thử'),
        el('p', {}, 'Đây là đăng nhập dùng thử để anh chị xem thử từng vai trò, chưa phải bảo mật thật. Tài khoản riêng cho từng người sẽ có khi dữ liệu được chuyển lên máy chủ.'),
        TK_THU.map(thu))];
  }
  loginEl = el('div', { class: 'login-wrap', onclick: (e) => { if (e.target === loginEl) closeLogin(); } },
    el('div', { class: 'login-card glass', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lg-title' },
      el('button', { class: 'x-btn login-x', type: 'button', 'aria-label': 'Đóng', onclick: closeLogin, html: ICON.x }),
      body));
  document.body.append(loginEl);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => { if (loginEl) loginEl.classList.add('on'); });
  const f = loginEl.querySelector('#lg-tk') || loginEl.querySelector('.login-act .btn-primary');
  if (f) setTimeout(() => f.focus(), 60);
}
function closeLogin() {
  if (!loginEl) return;
  loginEl.remove(); loginEl = null;
  document.body.classList.remove('no-scroll');
  if (loginBack && loginBack.isConnected) loginBack.focus();
}

/* ---------- Bộ lọc dùng chung ---------- */
const loc = { q: '', linh_vuc: '', xa_phuong: '', vay: '', suc_khoe: '' };
function filtered() {
  const q = loc.q.trim().toLowerCase();
  return visible().filter((r) => {
    const d = S.latest(r);
    if (loc.linh_vuc && d.linh_vuc !== loc.linh_vuc) return false;
    if (loc.xa_phuong && d.xa_phuong !== loc.xa_phuong) return false;
    if (loc.vay && d.vay_nhcsxh !== loc.vay) return false;
    if (loc.suc_khoe && health(r).level !== loc.suc_khoe) return false;
    if (q && ![d.ten_mo_hinh, d.san_pham, d.ho_ten, d.xa_phuong].join(' ').toLowerCase().includes(q)) return false;
    return true;
  });
}
const hasFilter = () => Object.values(loc).some(Boolean);
function clearFilter() { Object.keys(loc).forEach((k) => (loc[k] = '')); }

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
          isManager() ? hsBadge(health(rec)) : null,
          isManager() && rec.xac_minh !== 'da_xac_minh' ? el('span', { class: 'chip chip-amber' }, S.XAC_MINH[rec.xac_minh]) : null,
          rec.minh_hoa ? el('span', { class: 'chip chip-amber' }, 'Minh họa') : null),
        el('h3', { id: 'sum-title', html: `${esc(d.ten_mo_hinh)} ${rec.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }),
        el('p', { class: 'sum-meta' }, [d.ho_ten, d.xa_phuong, d.linh_vuc].filter(Boolean).join(' • ')))),
    d.san_pham ? el('p', { class: 'sum-sp' }, d.san_pham) : null,
    el('div', { class: 'sum-stats' },
      stat('Quy mô đầu tư', tien(d.von_dau_tu)),
      stat('Vay NHCSXH', hienTien ? tien(d.so_tien_vay) : S.VAY[d.vay_nhcsxh] || '—', hienTien ? S.VAY[d.vay_nhcsxh] : coVay && pub ? 'Số tiền không công khai' : null, !hienTien)),
    el('p', { class: 'sum-date' }, `Cập nhật ${ngay(S.lastTime(rec))}${kc != null ? ` · cách bạn ${kc.toFixed(1).replace('.', ',')} km` : ''}`),
    el('div', { class: 'sum-acts' },
      el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => openDrawer(rec.id) }, 'Xem thêm'),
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
    node.replaceChildren(
      el('figure', {}, el('img', { src: S.photoUrl(a.id), alt: a.chu_thich || 'Ảnh cơ sở' }),
        el('figcaption', {}, [a.chu_thich, list.length > 1 ? `${lb.i + 1}/${list.length}` : '', a.luc ? `chụp ngày ${ngay(a.luc)}` : ''].filter(Boolean).join(' · '))),
      el('button', { class: 'x-btn lb-x', type: 'button', 'aria-label': 'Đóng ảnh', html: ICON.x, onclick: closeLightbox }),
      list.length > 1 ? el('button', { class: 'lb-nav lb-prev', type: 'button', 'aria-label': 'Ảnh trước', onclick: () => lb.buoc(-1) }, '‹') : null,
      list.length > 1 ? el('button', { class: 'lb-nav lb-next', type: 'button', 'aria-label': 'Ảnh sau', onclick: () => lb.buoc(1) }, '›') : null);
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
    if (o.hoiXoa && !confirm('Xóa ảnh này khỏi hồ sơ?')) return;
    o.list.splice(o.list.indexOf(a), 1);
    o.onChange(o.list);
    if (box.isConnected) ve();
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

/* ---------- View: Tổng quan ---------- */
function viewTongQuan() {
  const rs = visible();
  const ds = rs.map(S.latest);
  const tongVon = ds.reduce((s, d) => s + (+d.von_dau_tu || 0), 0);
  const hs = rs.map(health);
  const tb = hs.length ? Math.round(hs.reduce((s, h) => s + h.score, 0) / hs.length) : 0;
  const nOk = hs.filter((h) => h.level === 'healthy').length, nW = hs.filter((h) => h.level === 'watch').length, nC = hs.filter((h) => h.level === 'critical').length;

  const hero = el('section', { class: 'hero' },
    el('span', { class: 'eyebrow' }, el('span', { class: 'pulse' }), 'TP. Cần Thơ • Nền tảng Dữ liệu & Bản đồ số'),
    el('h1', {}, 'Bản đồ số Thanh niên ', el('br'), el('span', { class: 'grad-text' }, 'khởi nghiệp Cần Thơ.')),
    el('p', { class: 'hero-sub' }, 'Định vị từng mô hình sáng tạo, cảnh báo sớm điểm nghẽn và kết nối nguồn lực hỗ trợ tức thì cho tuổi trẻ Tây Đô.'),
    el('div', { class: 'hero-cta' },
      el('a', { class: 'btn btn-primary', href: '#ban-do' }, 'Khám phá Bản đồ số'),
      role !== 'public' ? el('a', { class: 'btn btn-ghost', href: '#khai-bao' }, role === 'youth' ? 'Cập nhật hồ sơ của tôi' : 'Khai báo / Cập nhật mô hình') : el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => openLogin() }, 'Đăng nhập để khai báo')),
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
  const tienVay = ds.filter((d) => d.vay_nhcsxh === 'da_vay').reduce((s, d) => s + (+d.so_tien_vay || 0), 0);
  const kk = count(ds, (d) => d.kho_khan).slice(0, 3);
  const kn = count(ds, (d) => d.kien_nghi).slice(0, 2);
  const feed = [];
  rs.forEach((r) => {
    const s = r.lich_su[r.lich_su.length - 1];
    feed.push({ luc: s.luc, t: `${S.latest(r).ten_mo_hinh}: ${s.ghi_chu.toLowerCase()}`, c: '#0071E3' });
    if (isManager()) r.ho_tro.forEach((h) => feed.push({ luc: h.luc, t: `${h.loai} cho ${S.latest(r).ten_mo_hinh}`, c: '#10B981' }));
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
        !isManager() ? null : el('p', { style: 'margin-top:14px' }, el('span', { class: 'muted' }, 'Tổng dư nợ đã vay '), el('br'), el('span', { class: 'big' }, tien(tienVay)))),
      !isManager() ? el('article', { class: 'card c4' }, el('h3', {}, 'Mô hình đã xác minh'), el('p', { class: 'muted' }, 'Được cán bộ Đoàn kiểm tra và chủ cơ sở đồng ý công khai.'), el('p', { class: 'big', style: 'margin-top:18px' }, String(rs.length)))
        : el('article', { class: 'card c4' }, el('h3', {}, 'Sức khỏe hệ sinh thái'), el('p', { class: 'muted' }, 'Điểm trung bình 0–100.'),
          el('div', { class: 'ring', html: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#EEF0F3" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="${tb >= 75 ? '#16A34A' : tb >= 50 ? '#F59E0B' : '#EF4444'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(tb / 100) * ringC} ${ringC}"/></svg><div class="ring-c"><div>${tb}<small>/100</small></div></div>` }),
          el('div', { class: 'health-split' }, el('span', {}, el('i', { class: 'dot', style: 'background:#16A34A' }), `${nOk} ổn định`), el('span', {}, el('i', { class: 'dot', style: 'background:#F59E0B' }), `${nW} lưu ý`), el('span', {}, el('i', { class: 'dot', style: 'background:#EF4444' }), `${nC} cảnh báo`))),
      !isManager() ? el('article', { class: 'card c4' }, el('h3', {}, 'Giai đoạn phát triển'), el('p', { class: 'muted' }, 'Số mô hình ở mỗi giai đoạn.'),
        el('ol', { class: 'ol' }, S.GIAI_DOAN.map((g) => [g, ds.filter((d) => d.giai_doan === g).length]).filter((x) => x[1]).map(([g, n]) => el('li', {}, el('span', {}, g), el('b', { class: 'num' }, String(n))))))
      : el('article', { class: 'card c4' }, el('h3', {}, 'Nút thắt nóng nhất'), el('p', { class: 'muted' }, 'Khó khăn và kiến nghị được nêu nhiều nhất.'),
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
    el('div', { class: 'carousel' }, tieuBieu.map((r) => {
      const d = S.latest(r);
      return el('article', { class: 'card' },
        el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, d.linh_vuc), !isManager() ? null : hsBadge(health(r))),
        el('h3', { html: `${esc(d.ten_mo_hinh)} ${ICON.check}` }),
        el('p', { class: 'muted' }, d.san_pham),
        el('p', { class: 'muted' }, d.xa_phuong),
        el('div', { class: 'actions' },
          el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Xem hồ sơ'),
          el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { focusId = r.id; location.hash = 'ban-do'; } }, 'Xem trên bản đồ')));
    }))));

  const v = el('div', { class: 'view' }, hero, bento, steps, carousel);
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
function selectFilter(label, key, opts, allLabel) {
  return el('label', { class: 'field' }, label,
    el('select', { class: 'input', onchange: (e) => { loc[key] = e.target.value; rerender(); } },
      el('option', { value: '' }, allLabel),
      opts.map(([v, t]) => el('option', { value: v, selected: loc[key] === v }, t))));
}
function filterPanel() {
  const xa = [...new Set(visible().map((r) => S.latest(r).xa_phuong))].sort((a, b) => a.localeCompare(b, 'vi'));
  return el('div', { class: 'filters-grid' },
    el('label', { class: 'field' }, 'Tìm kiếm', el('input', { class: 'input', type: 'search', value: loc.q, placeholder: 'Tên mô hình, sản phẩm, chủ cơ sở', oninput: debounce((e) => { loc.q = e.target.value; rerender(true); }, 250) })),
    selectFilter('Lĩnh vực', 'linh_vuc', S.LINH_VUC.map((x) => [x, x]), 'Tất cả lĩnh vực'),
    selectFilter('Xã, phường', 'xa_phuong', xa.map((x) => [x, x]), `Tất cả (${xa.length} xã, phường có mô hình)`),
    !isManager() ? null : selectFilter('Vay vốn NHCSXH', 'vay', Object.entries(S.VAY), 'Tất cả'),
    !isManager() ? null : selectFilter('Sức khỏe mô hình', 'suc_khoe', Object.entries(MUC), 'Tất cả'),
    hasFilter() ? el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { clearFilter(); rerender(); } }, 'Bỏ lọc') : null);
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
          el('p', { class: 'muted', style: 'font-size:13px;color:var(--text-secondary);margin:4px 0 12px' }, `${rs.length} mô hình đang hiện${isPublic() ? ' (chỉ hồ sơ đã xác minh, đồng ý công khai)' : ''}.`), filterPanel()),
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

  list.append(...rs.slice().sort((a, b) => S.latest(a).ten_mo_hinh.localeCompare(S.latest(b).ten_mo_hinh, 'vi')).map((r) => {
    const d = S.latest(r);
    return el('li', {}, el('button', { type: 'button', onclick: () => flyTo(r.id) },
      el('strong', { html: `${esc(d.ten_mo_hinh)} ${r.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }),
      el('small', {}, `${d.xa_phuong} · ${d.linh_vuc}`, phTag(r)),
      !isManager() ? null : el('span', { class: 'chips' }, hsBadge(health(r)), r.xac_minh !== 'da_xac_minh' ? el('span', { class: 'chip chip-amber' }, S.XAC_MINH[r.xac_minh]) : null)));
  }));
  if (!rs.length) list.append(el('li', { class: 'muted', style: 'padding:12px;color:var(--text-secondary)' }, 'Không có mô hình nào khớp bộ lọc.'));

  requestAnimationFrame(() => drawMap(rs, v.querySelector('#ban-do')));
  return v;
}
const markers = new Map();
function mauGhim(r) {
  const d = S.latest(r);
  return mauTheo === 'suc_khoe' ? MAU_HS[health(r).level] : mauTheo === 'giai_doan' ? (MAU_GD[d.giai_doan] || '#64748B') : mauLV(d.linh_vuc);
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
  const items = mauTheo === 'suc_khoe' ? Object.entries(MUC).map(([k, t]) => [MAU_HS[k], t]) : mauTheo === 'giai_doan' ? Object.entries(MAU_GD).map(([k, c]) => [c, k]) : [...new Set(rs.map((r) => S.latest(r).linh_vuc))].map((k) => [mauLV(k), k]);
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
  drawerId = id; drawerTab = 'ho-so';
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
  const tabs = [['ho-so', 'Hồ sơ đầy đủ'], ['lich-su', `Lịch sử (${rec.lich_su.length})`]];
  if (isManager()) tabs.push(['dong-hanh', `Đồng hành (${rec.ho_tro.length})`]);
  let body;
  if (drawerTab === 'ho-so') {
    const vayTxt = S.VAY[d.vay_nhcsxh] + (d.vay_nhcsxh !== 'chua_co_nhu_cau' ? (pub ? '' : ` · ${tien(d.so_tien_vay)}`) : '');
    body = [
      !isManager() ? null : el('div', { class: 'group' }, el('h4', {}, 'Điểm sức khỏe mô hình'),
        el('div', { style: 'padding:6px 16px 14px' }, el('div', { class: 'chips' }, hsBadge(h), el('span', { class: 'chip' }, MUC[h.level]), el('span', { class: 'chip ' + (rec.xac_minh === 'da_xac_minh' ? 'chip-green' : 'chip-amber') }, S.XAC_MINH[rec.xac_minh])),
          el('ul', { class: 'reason-list' }, el('li', {}, 'Điểm nền 60'), h.reasons.map((x) => el('li', {}, x))),
          rec.ghi_chu_duyet ? el('p', { class: 'notice notice-amber', style: 'margin-top:10px' }, 'Yêu cầu bổ sung: ' + rec.ghi_chu_duyet) : null)),
      photoGroup(rec),
      el('div', { class: 'group' }, el('h4', {}, '1. Thông tin thanh niên'), el('dl', {},
        row('Họ và tên', d.ho_ten),
        row('Chức vụ trong cơ sở', d.chuc_vu || '—'),
        row('Ngày sinh', pub ? el('span', {}, nhomTuoi(d.ngay_sinh), ' ', an('(ngày sinh đầy đủ được ẩn)')) : `${ngay(d.ngay_sinh)} (${tuoi(d.ngay_sinh)} tuổi)`),
        row('Số điện thoại, Zalo', pub ? an() : d.sdt))),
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
      isManager() ? supportForm(rec) : null,
      rec.ho_tro.length ? el('ol', { class: 'timeline' }, rec.ho_tro.slice().reverse().map((h) => el('li', {}, el('div', { class: 'card', style: 'padding:14px 16px;border-radius:18px' },
        el('div', { class: 'chips' }, el('span', { class: 'chip chip-blue' }, h.loai), el('span', { class: 'chip ' + (h.ket_qua === 'Đã giải quyết' ? 'chip-green' : h.ket_qua === 'Đang xử lý' ? 'chip-amber' : '') }, h.ket_qua)),
        el('p', { style: 'margin-top:6px' }, h.noi_dung),
        el('p', { class: 'muted', style: 'font-size:12.5px;color:var(--text-tertiary)' }, `${h.can_bo} · ${ngay(h.luc)}`)))))
        : el('p', { class: 'notice notice-blue' }, 'Chưa có lượt hỗ trợ nào được ghi nhận.'),
    ];
  }
  const dr = $('#drawer');
  dr.replaceChildren(
    el('div', { class: 'drawer-head' },
      el('div', {}, el('h2', { id: 'dr-title', html: `${esc(d.ten_mo_hinh)} ${rec.xac_minh === 'da_xac_minh' ? ICON.check : ''}` }), el('p', { class: 'sub' }, `${d.linh_vuc} · ${d.xa_phuong}`),
        rec.minh_hoa ? el('span', { class: 'demo-pill', style: 'margin-top:6px' }, 'Dữ liệu minh họa') : null),
      el('button', { class: 'x-btn', type: 'button', 'aria-label': 'Đóng', onclick: closeDrawer, html: ICON.x })),
    el('div', { class: 'drawer-tabs' }, el('div', { class: 'seg', role: 'tablist' }, tabs.map(([k, t]) => el('button', { type: 'button', role: 'tab', 'aria-pressed': String(drawerTab === k), 'aria-selected': String(drawerTab === k), onclick: () => { drawerTab = k; renderDrawer(); } }, t)))),
    el('div', { class: 'drawer-body' }, body));
}
const TRUONG = [['ten_mo_hinh', 'Tên mô hình'], ['giai_doan', 'Giai đoạn'], ['linh_vuc', 'Lĩnh vực'], ['loai_hinh', 'Loại hình'], ['san_pham', 'Sản phẩm'], ['von_dau_tu', 'Vốn đầu tư'], ['vay_nhcsxh', 'Vay NHCSXH'], ['so_tien_vay', 'Số tiền vay'], ['xa_phuong', 'Xã, phường'], ['chuc_vu', 'Chức vụ'], ['kho_khan', 'Khó khăn'], ['thuan_loi', 'Thuận lợi'], ['kien_nghi', 'Kiến nghị']];
function diffList(a, b, pub) {
  const out = [];
  for (const [k, t] of TRUONG) {
    if (pub && ['so_tien_vay', 'kho_khan', 'thuan_loi', 'kien_nghi'].includes(k)) continue;
    const va = JSON.stringify(a[k] ?? ''), vb = JSON.stringify(b[k] ?? '');
    if (va === vb) continue;
    const fmt = (x) => (k === 'von_dau_tu' || k === 'so_tien_vay' ? tien(x) : k === 'vay_nhcsxh' ? S.VAY[x] : Array.isArray(x) ? x.join(', ') || '—' : x || '—');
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
    S.addSupport(rec.id, { can_bo: 'Cán bộ Đoàn', loai: fd.get('loai'), noi_dung: fd.get('noi_dung').trim(), ket_qua: fd.get('ket_qua') });
    toast('Đã lưu lượt hỗ trợ');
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
function pick(key, val) { loc[key] = loc[key] === val ? '' : val; rerender(); toast(loc[key] ? `Đang lọc: ${val}` : 'Đã bỏ lọc'); }
function viewThongKe() {
  const rs = filtered(), ds = rs.map(S.latest), pub = !isManager();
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
    pub ? null : el('div', { class: 'kpi' }, el('small', {}, 'Cập nhật 30 ngày qua'), el('strong', {}, String(capNhat30)), el('span', {}, `${qua90} hồ sơ quá 90 ngày chưa cập nhật`)));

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
    el('section', { class: 'page-head' }, el('div', { class: 'wrap' },
      el('h1', {}, 'Thống kê'),
      el('p', {}, 'Bấm vào một dòng trong biểu đồ để lọc chéo cả trang và bản đồ.'),
      el('div', { class: 'chips', style: 'margin-top:12px' }, el('span', { class: 'demo-pill' }, 'Dữ liệu minh họa'),
        Object.entries(loc).filter(([, v]) => v).map(([k, v]) => el('button', { class: 'chip chip-blue', type: 'button', onclick: () => { loc[k] = ''; rerender(); }, 'aria-label': `Bỏ lọc ${v}` }, `${k === 'vay' ? S.VAY[v] : k === 'suc_khoe' ? MUC[v] : v}  ✕`))))),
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

/* ---------- View: Điều hành (Cán bộ) ---------- */
let dhTab = 'canh-bao';
function viewDieuHanh() {
  const all = S.records();
  const warn = all.map((r) => ({ r, h: health(r) })).filter((x) => x.h.level !== 'healthy').sort((a, b) => a.h.score - b.h.score);
  const queue = all.filter((r) => r.xac_minh !== 'da_xac_minh');
  let body;
  if (dhTab === 'canh-bao') {
    body = el('article', { class: 'card' }, el('h3', {}, `Cảnh báo sớm (${warn.length})`), el('p', { class: 'muted' }, 'Mô hình vàng, đỏ xếp theo mức cấp bách, kèm lý do trừ điểm.'),
      el('div', { style: 'margin-top:8px' }, warn.map(({ r, h }) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, hsBadge(h), el('strong', {}, d.ten_mo_hinh)), el('p', {}, `${d.xa_phuong} · ${h.reasons.filter((x) => /−|Tạm/.test(x)).join(' + ') || 'Điểm dưới ngưỡng ổn định'}`)),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { openDrawer(r.id); drawerTab = 'dong-hanh'; renderDrawer(); } }, 'Ghi nhận hỗ trợ'),
            el('a', { class: 'btn btn-ghost btn-sm', href: 'tel:' + d.sdt.replace(/\s/g, '') }, 'Gọi'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => { focusId = r.id; location.hash = 'ban-do'; } }, 'Xem trên bản đồ')));
      })));
  } else {
    body = el('article', { class: 'card' }, el('h3', {}, `Kiểm duyệt hồ sơ (${queue.length})`), el('p', { class: 'muted' }, 'Xác minh để cấp tích xanh. Hồ sơ chỉ hiện ở chế độ Công khai khi đã xác minh và chủ cơ sở đồng ý.'),
      queue.length ? el('div', { style: 'margin-top:8px' }, queue.map((r) => {
        const d = S.latest(r);
        return el('div', { class: 'warn-item' },
          el('div', {}, el('div', { class: 'chips' }, el('span', { class: 'chip chip-amber' }, S.XAC_MINH[r.xac_minh]), el('strong', {}, d.ten_mo_hinh)),
            el('p', {}, `${d.ho_ten} · ${d.xa_phuong} · gửi ${ngay(S.lastTime(r))} · ${d.dong_y_cong_khai ? 'đồng ý công khai' : 'không đồng ý công khai'}`),
            r.ghi_chu_duyet ? el('p', {}, 'Đã yêu cầu: ' + r.ghi_chu_duyet) : null),
          el('div', { class: 'acts' },
            el('button', { class: 'btn btn-green btn-sm', type: 'button', onclick: () => { S.setVerify(r.id, 'da_xac_minh'); toast('Đã xác minh và cấp tích xanh'); } }, 'Xác minh'),
            el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { const note = prompt('Nội dung cần bổ sung (thanh niên sẽ thấy khi vào Khai báo):', r.ghi_chu_duyet || ''); if (note) { S.setVerify(r.id, 'can_bo_sung', note.trim()); toast('Đã gửi yêu cầu bổ sung'); } } }, 'Yêu cầu bổ sung'),
            el('button', { class: 'btn btn-plain btn-sm', type: 'button', onclick: () => openDrawer(r.id) }, 'Xem hồ sơ')));
      })) : el('p', { class: 'notice notice-blue', style: 'margin-top:12px' }, 'Không còn hồ sơ chờ duyệt.'));
  }
  return el('div', { class: 'view' },
    el('section', { class: 'page-head' }, el('div', { class: 'wrap' }, el('h1', {}, 'Điều hành'), el('p', {}, 'Dành cho cán bộ Đoàn, Hội: theo dõi mô hình cần đồng hành và duyệt hồ sơ thanh niên gửi lên.'),
      el('div', { class: 'seg', role: 'group', style: 'margin-top:16px' },
        [['canh-bao', `Cảnh báo sớm (${warn.length})`], ['kiem-duyet', `Kiểm duyệt (${queue.length})`]].map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(dhTab === k), onclick: () => { dhTab = k; rerender(); } }, t))))),
    el('section', { class: 'band', style: 'padding-top:20px' }, el('div', { class: 'wrap' }, body)));
}

/* ---------- View: Khai báo (Thanh niên) ---------- */
const DRAFT = 'ct_youth_draft_v2';
let step = 1, form = null, editingId = null, wizErr = '';
function blankForm() {
  return { ho_ten: '', sdt: '', ngay_sinh: '', chuc_vu: '', xa_phuong: '', dia_chi: '', vi_do: null, kinh_do: null, ten_mo_hinh: '', loai_hinh: '', linh_vuc: '', giai_doan: '', san_pham: '', von_dau_tu: '', vay_nhcsxh: '', so_tien_vay: '', thuan_loi: [], thuan_loi_khac: '', kho_khan: [], kho_khan_khac: '', kien_nghi: [], kien_nghi_khac: '', dong_y_cong_khai: false, ghi_chu: '', anh: [] };
}
function startForm(id) {
  editingId = id || null; step = 1; wizErr = '';
  if (id) { form = { ...blankForm(), ...JSON.parse(JSON.stringify(S.latest(S.get(id)))), ghi_chu: '', anh: S.photos(S.get(id)).map((a) => ({ ...a })) }; }
  else {
    const dr = localStorage.getItem(DRAFT);
    form = dr ? { ...blankForm(), ...JSON.parse(dr) } : blankForm();
    form.anh = (Array.isArray(form.anh) ? form.anh : []).filter((a) => S.photoUrl(a.id));
  }
}
function saveDraft() { if (!editingId) localStorage.setItem(DRAFT, JSON.stringify(form)); }
const VALID = {
  1: () => {
    if (form.ho_ten.trim().length < 2) return 'Nhập họ và tên.';
    if (!/^(0|\+84)(3|5|7|8|9)\d{8}$/.test(form.sdt.replace(/[\s.]/g, '')) && !/^0900 000 \d{3}$/.test(form.sdt)) return 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 03, 05, 07, 08, 09).';
    if (!form.ngay_sinh) return 'Chọn ngày tháng năm sinh.';
    if (!form.xa_phuong) return 'Chọn xã, phường.';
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
        el('p', { class: 'muted' }, 'Cán bộ có thể chọn một hồ sơ để cập nhật thay thanh niên, hoặc khai báo mô hình mới. Mỗi lần gửi được lưu thành một mốc lịch sử, không ghi đè mốc cũ.'),
        el('div', { class: 'toolbar' },
          el('select', { class: 'input', 'aria-label': 'Chọn hồ sơ', style: 'max-width:360px', onchange: (e) => { S.setMyId(e.target.value || null); startForm(e.target.value || null); rerender(); } },
            el('option', { value: '' }, 'Khai báo mô hình mới'),
            S.records().map((r) => el('option', { value: r.id, selected: r.id === S.myId() }, S.latest(r).ten_mo_hinh + (r.minh_hoa ? ' (minh họa)' : '')))),
          lichSu)],
    mine && mine.xac_minh === 'can_bo_sung' ? el('p', { class: 'notice notice-amber' }, 'Cán bộ yêu cầu bổ sung: ' + mine.ghi_chu_duyet) : null,
    mine ? el('div', { class: 'chips' }, el('span', { class: 'chip ' + (mine.xac_minh === 'da_xac_minh' ? 'chip-green' : 'chip-amber') }, S.XAC_MINH[mine.xac_minh]), hsBadge(health(mine)), el('span', { class: 'chip' }, `Cập nhật cuối ${ngay(S.lastTime(mine))}`)) : null);

  let fields;
  if (step === 1) {
    fields = el('div', { class: 'form-grid' },
      inp('Họ và tên thanh niên', 'ho_ten', { autocomplete: 'name' }, true),
      inp('Số điện thoại, Zalo', 'sdt', { type: 'tel', inputmode: 'tel', placeholder: '09xx xxx xxx' }, true),
      inp('Ngày tháng năm sinh', 'ngay_sinh', { type: 'date', max: new Date().toISOString().slice(0, 10) }, true),
      el('label', { class: 'field' }, 'Chức vụ trong cơ sở (nếu có)', el('input', { class: 'input', list: 'goi-y-cv', value: form.chuc_vu, oninput: (e) => { form.chuc_vu = e.target.value; saveDraft(); } }),
        el('datalist', { id: 'goi-y-cv' }, ['Chủ cơ sở', 'Chủ hộ kinh doanh', 'Đồng sáng lập', 'Giám đốc', 'Giám đốc hợp tác xã', 'Tổ trưởng tổ hợp tác', 'Quản lý vận hành'].map((x) => el('option', { value: x })))),
      el('label', { class: 'field' }, el('span', {}, 'Xã, phường tại TP. Cần Thơ', el('span', { class: 'req' }, ' *')),
        el('input', { class: 'input', list: 'ds-xa', value: form.xa_phuong, placeholder: 'Gõ để tìm trong 103 xã, phường', onchange: (e) => { const v = wardList.find((w) => w.ten.toLowerCase() === e.target.value.trim().toLowerCase()); form.xa_phuong = v ? v.ten : ''; if (!v) toast('Chọn đúng tên trong danh sách 103 xã, phường'); saveDraft(); } }),
        el('datalist', { id: 'ds-xa' }, wardList.map((w) => el('option', { value: w.ten }, w.truoc_day ? `Trước đây: ${w.truoc_day}` : '')))),
      inp('Địa chỉ cơ sở (ấp, khu vực, số nhà)', 'dia_chi', {}, true),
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
      editingId ? inp('Ghi chú lần cập nhật này', 'ghi_chu', { full: true, placeholder: 'Ví dụ: mở thêm điểm bán, đã nhận khoản vay…' }) : null,
      el('label', { class: 'consent full' }, el('input', { type: 'checkbox', checked: form.dong_y_cong_khai, onchange: (e) => { form.dong_y_cong_khai = e.target.checked; saveDraft(); } }),
        el('span', {}, el('strong', {}, 'Tôi đồng ý hiện hồ sơ và vị trí cơ sở ở chế độ Công khai. '), 'Khi công khai chỉ hiện tên mô hình, sản phẩm, lĩnh vực, xã/phường và vị trí; luôn ẩn số điện thoại, ngày sinh đầy đủ, địa chỉ chi tiết và số tiền vay. Có thể bỏ đồng ý bất cứ lúc nào bằng cách cập nhật phiếu.')));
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
  const d = { ...form };
  delete d.ghi_chu;
  delete d.anh; // ảnh không chép vào các mốc lịch sử, chỉ lưu mã ảnh trên hồ sơ
  const anh = form.anh || [];
  d.von_dau_tu = +d.von_dau_tu;
  d.so_tien_vay = d.vay_nhcsxh === 'chua_co_nhu_cau' ? null : +d.so_tien_vay;
  d.vi_do = +d.vi_do; d.kinh_do = +d.kinh_do;
  const rec = S.addSnapshot(editingId, d, form.ghi_chu.trim() || (editingId ? 'Cập nhật phiếu' : 'Khai báo lần đầu'));
  const anhCu = JSON.stringify((rec.anh || []).map((a) => [a.id, a.chu_thich]));
  if (anhCu !== JSON.stringify(anh.map((a) => [a.id, a.chu_thich]))) S.setPhotos(rec.id, anh);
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
  const node = v === 'ban-do' ? viewBanDo() : v === 'thong-ke' ? viewThongKe() : v === 'dieu-hanh' ? viewDieuHanh() : v === 'khai-bao' ? viewKhaiBao() : viewTongQuan();
  if (keepFocus) node.style.animation = 'none';
  main.replaceChildren(node);
  if (active && active.type === 'search') {
    const same = [...main.querySelectorAll('input[type=search]')].find((x) => x.placeholder === active.placeholder);
    if (same) { same.focus(); try { same.setSelectionRange(selStart, selStart); } catch (e) { /* */ } }
  }
  if (drawerId) renderDrawer();
}

async function boot() {
  await S.init();
  await S.loadPhotos();
  try { const dr = JSON.parse(localStorage.getItem(DRAFT) || '{}'); S.gcPhotos((dr.anh || []).map((a) => a.id)); } catch (e) { /* bản nháp hỏng: bỏ qua */ }
  S.onQuota(() => toast('Bộ nhớ trình duyệt đã đầy nên chưa lưu được. Hãy xóa bớt ảnh cũ hoặc xuất bản sao lưu.'));
  wardList = await fetch('data/xa-phuong.json').then((r) => r.json()).catch(() => []);
  // Hồ sơ của tài khoản Thanh niên dùng thử: giữ liên kết khi tải lại trang
  if (role === 'youth' && !S.myId()) { const id = localStorage.getItem(YOUTH_LINK) || auth.ho_so; if (S.get(id)) S.setMyId(id); }
  S.onChange(() => rerender());
  $('#btn-login').addEventListener('click', openLogin);
  // Mở liên kết tới mục cần đăng nhập (Khai báo, Điều hành) khi chưa đăng nhập: hiện màn đăng nhập
  const canDangNhap = () => { const h = location.hash.slice(1); if (role === 'public' && VIEWS.some((v) => v.id === h && v.role)) openLogin(); };
  window.addEventListener('hashchange', () => { canDangNhap(); rerender(); window.scrollTo({ top: 0 }); });
  $('#scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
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
    if (act === 'reset' && confirm('Khôi phục dữ liệu mẫu? Các phiếu đã nhập trên máy này sẽ bị xóa.')) { await S.reset(); toast('Đã khôi phục dữ liệu mẫu'); }
    if (act === 'export') { const a = el('a', { href: URL.createObjectURL(new Blob([S.exportJSON()], { type: 'application/json' })), download: 'sao-luu-ban-do-khoi-nghiep.json' }); document.body.append(a); a.click(); a.remove(); }
    if (act === 'import') $('#file-import').click();
  });
  $('#file-import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { S.importJSON(await f.text()); toast('Đã nhập bản sao lưu'); } catch (err) { toast('Tệp không hợp lệ'); }
    e.target.value = '';
  });
  const net = () => { $('#net-state').textContent = navigator.onLine ? 'Đang trực tuyến · dữ liệu lưu trên máy này' : 'Ngoại tuyến · vẫn lưu trên máy này'; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();

  rerender();
  canDangNhap();
  const sid = params.get('startup');
  if (sid && S.get(sid)) setTimeout(() => openDrawer(sid), 300);
}
boot();
