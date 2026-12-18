// Bản đồ số Thanh niên khởi nghiệp TP. Cần Thơ: bản đồ, thẻ số liệu, thống kê, thẻ dự án.
// Hiện dùng dữ liệu ví dụ minh họa (data/du-lieu-minh-hoa.json), cùng tên trường với bảng phieu trên Supabase.
import { KHUNG, LINH_VUC, GIAI_DOAN, VAY, KIEU_MO_TA } from './khung.js';

const $ = (s, r = document) => r.querySelector(s);

// Tạo phần tử; chữ luôn đi qua textContent (dữ liệu do người dùng khai không được chèn dạng HTML)
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) n.append(c);
  return n;
}

const so = new Intl.NumberFormat('vi-VN');
const so1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const tien = (trieu) => (trieu >= 1000 ? `${so1.format(trieu / 1000)} tỷ đồng` : `${so.format(trieu)} triệu đồng`);
const ngay = (iso) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const ngaySinh = (s) => s.split('-').reverse().join('/');
function tuoi(s) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date();
  let a = t.getFullYear() - y;
  if (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d)) a -= 1;
  return a;
}
const boDau = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

const state = {
  data: [],
  xaPhuong: [],
  loc: { linh_vuc: '', giai_doan: '', xa_phuong: '', q: '' },
  chon: null,
};

// Lọc; boQua = chiều đang vẽ biểu đồ, để biểu đồ đó vẫn hiện mọi giá trị của chính nó
function khop(p, boQua) {
  const l = state.loc;
  if (boQua !== 'linh_vuc' && l.linh_vuc && p.linh_vuc !== l.linh_vuc) return false;
  if (boQua !== 'giai_doan' && l.giai_doan && p.giai_doan !== l.giai_doan) return false;
  if (boQua !== 'xa_phuong' && l.xa_phuong && p.xa_phuong !== l.xa_phuong) return false;
  if (l.q) {
    const hay = boDau([p.ten_mo_hinh, p.san_pham, p.ho_ten, p.xa_phuong, p.linh_vuc].join(' '));
    if (!hay.includes(boDau(l.q.trim()))) return false;
  }
  return true;
}

/* ---------- Nhãn dự án ---------- */
function nhan(p) {
  const i = GIAI_DOAN.indexOf(p.giai_doan);
  return el('span', { class: 'tags' },
    el('span', { class: 'tag tag-lv', text: p.linh_vuc }),
    el('span', { class: 'tag tag-gd' },
      el('span', { class: 'steps', 'aria-hidden': 'true' }, GIAI_DOAN.map((_, k) => el('i', { class: k <= i ? 'on' : '' }))),
      p.giai_doan),
    p.minh_hoa ? el('span', { class: 'tag tag-mh', text: 'Ví dụ minh họa' }) : null);
}

/* ---------- Bản đồ ---------- */
// Phạm vi thành phố Cần Thơ sau sắp xếp (gồm địa bàn Hậu Giang, Sóc Trăng cũ)
const PHAM_VI = L.latLngBounds([9.17, 105.27], [10.34, 106.33]);
let map, cum;
const diem = new Map();

function taoBanDo() {
  map = L.map('ban-do', {
    minZoom: 8,
    maxZoom: 18,
    zoomSnap: 0.5,
    maxBounds: PHAM_VI.pad(0.3),
    maxBoundsViscosity: 0.9,
    scrollWheelZoom: false,
    tap: true,
  });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  map.fitBounds(PHAM_VI);
  // Chỉ cuộn chuột để phóng to sau khi người dùng chạm vào bản đồ, tránh kẹt khi cuộn trang
  map.on('click focus', () => map.scrollWheelZoom.enable());
  map.on('mouseout', () => map.scrollWheelZoom.disable());

  cum = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 46,
    spiderfyOnMaxZoom: true,
    iconCreateFunction(c) {
      const n = c.getChildCount();
      const s = n < 5 ? 40 : n < 15 ? 48 : 56;
      return L.divIcon({ html: `<div class="cum" style="width:${s}px;height:${s}px">${n}</div>`, className: '', iconSize: [s, s] });
    },
  });
  map.addLayer(cum);

  const icon = L.divIcon({ className: '', html: '<div class="diem"></div>', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -12] });
  for (const p of state.data) {
    if (p.vi_do == null || p.kinh_do == null) continue;
    const m = L.marker([p.vi_do, p.kinh_do], { icon, title: p.ten_mo_hinh, riseOnHover: true, keyboard: true });
    m.bindPopup(() => taoPopup(p), { maxWidth: 290, autoPanPadding: [20, 20] });
    m.on('popupopen', () => { danhDau(p.id); m.getElement()?.querySelector('.diem')?.classList.add('chon'); });
    m.on('popupclose', () => m.getElement()?.querySelector('.diem')?.classList.remove('chon'));
    diem.set(p.id, m);
  }
}

function taoPopup(p) {
  return el('div', { class: 'popup' },
    nhan(p),
    el('h3', { text: p.ten_mo_hinh }),
    el('p', { text: p.san_pham }),
    el('p', { text: `Địa bàn: ${p.xa_phuong}` }),
    el('p', { text: `Người phụ trách: ${p.ho_ten}` }),
    el('button', { class: 'btn btn-primary', type: 'button', text: 'Xem thẻ dự án', onclick: () => moThe(p) }));
}

function veBanDo(ds, canhLai) {
  cum.clearLayers();
  const lop = ds.map((p) => diem.get(p.id)).filter(Boolean);
  cum.addLayers(lop);
  if (canhLai) {
    if (lop.length) map.fitBounds(L.latLngBounds(lop.map((m) => m.getLatLng())).pad(0.25), { maxZoom: 13 });
    else map.fitBounds(PHAM_VI);
  }
}

function xemTrenBanDo(p) {
  const m = diem.get(p.id);
  if (!m) return;
  const khung = $('#ban-do').getBoundingClientRect();
  if (khung.top < 60 || khung.bottom > innerHeight) $('#ban-do').scrollIntoView({ block: 'center' });
  cum.zoomToShowLayer(m, () => m.openPopup());
}

/* ---------- Thẻ số liệu ---------- */
function veSoLieu(ds) {
  const tong = state.data.length;
  const loc = ds.length !== tong;
  $('#kpi-du-an').textContent = so.format(ds.length);
  $('#kpi-du-an-note').textContent = loc ? `trong tổng số ${so.format(tong)} dự án` : 'trên toàn thành phố';
  $('#kpi-dia-ban').textContent = so.format(new Set(ds.map((p) => p.xa_phuong)).size);

  const von = ds.reduce((s, p) => s + (p.von_dau_tu || 0), 0);
  const kv = $('#kpi-von');
  if (von >= 1000) kv.replaceChildren(so1.format(von / 1000), el('span', { class: 'kpi-of', text: ' tỷ đồng' }));
  else kv.replaceChildren(so.format(von), el('span', { class: 'kpi-of', text: ' triệu đồng' }));
  const coVon = ds.filter((p) => p.von_dau_tu > 0).length;
  $('#kpi-von-note').textContent = coVon ? `bình quân ${tien(Math.round(von / coVon))} một dự án` : 'chưa có dự án khai vốn';

  const daVay = ds.filter((p) => p.vay_nhcsxh === 'da_vay');
  const duKien = ds.filter((p) => p.vay_nhcsxh === 'du_kien').length;
  $('#kpi-vay').replaceChildren(so.format(daVay.length), el('span', { class: 'kpi-of', text: ' dự án' }));
  $('#kpi-vay-note').textContent = `${so.format(duKien)} dự án dự kiến vay`;
}

/* ---------- Danh sách ---------- */
function veDanhSach(ds) {
  const ul = $('#ds-du-an');
  $('#ds-dem').textContent = `${so.format(ds.length)} dự án`;
  if (!ds.length) {
    ul.replaceChildren(el('li', { class: 'empty', text: 'Không có dự án nào khớp bộ lọc. Thử bỏ bớt điều kiện lọc.' }));
    return;
  }
  const xep = [...ds].sort((a, b) => a.ten_mo_hinh.localeCompare(b.ten_mo_hinh, 'vi'));
  ul.replaceChildren(...xep.map((p) => el('li', {},
    el('button', { class: `pcard${state.chon === p.id ? ' selected' : ''}`, type: 'button', 'data-id': p.id, onclick: () => moThe(p) },
      el('span', { class: 'pcard-name', text: p.ten_mo_hinh }),
      nhan(p),
      el('span', { class: 'pcard-meta', text: `${p.xa_phuong}. ${p.san_pham}` })))));
}

function danhDau(id) {
  state.chon = id;
  document.querySelectorAll('.pcard').forEach((b) => b.classList.toggle('selected', b.dataset.id === id));
}

/* ---------- Biểu đồ thanh ngang ---------- */
const tip = $('#tooltip');
function hienTip(e, ten, n, tong) {
  tip.replaceChildren(el('b', { text: `${so.format(n)} dự án` }), el('br'), ten, el('br'),
    `${tong ? so1.format((n / tong) * 100) : 0}% số dự án đang xem`);
  tip.hidden = false;
  const r = e.currentTarget.getBoundingClientRect();
  const x = e.clientX ?? r.left + r.width / 2;
  const y = e.clientY ?? r.top;
  const w = tip.offsetWidth;
  tip.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, x - w / 2))}px`;
  tip.style.top = `${Math.max(8, (e.clientY ? y : r.top) - tip.offsetHeight - 12)}px`;
}
const anTip = () => { tip.hidden = true; };

function veBieuDo(sel, chieu, thuTu, { giamDan = false, top = 0 } = {}) {
  const box = $(sel);
  const ds = state.data.filter((p) => khop(p, chieu));
  const dem = new Map();
  for (const p of ds) dem.set(p[chieu], (dem.get(p[chieu]) || 0) + 1);
  let muc = thuTu ? thuTu.map((k) => [k, dem.get(k) || 0]) : [...dem.entries()];
  if (giamDan) muc.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'));
  const dangChon = state.loc[chieu];
  if (top) {
    const dau = muc.slice(0, top);
    if (dangChon && !dau.some(([k]) => k === dangChon)) {
      const m = muc.find(([k]) => k === dangChon);
      if (m) dau.push(m);
    }
    muc = dau;
  }
  box.classList.toggle('has-selection', Boolean(dangChon));
  if (!ds.length || !muc.length) {
    box.replaceChildren(el('p', { class: 'bar-empty', text: 'Chưa có dự án khớp bộ lọc.' }));
    return;
  }
  const max = Math.max(1, ...muc.map(([, n]) => n));
  box.replaceChildren(...muc.map(([k, n]) => el('button', {
    class: `bar-row${dangChon === k ? ' on' : ''}`,
    type: 'button',
    'aria-pressed': dangChon === k ? 'true' : 'false',
    'aria-label': `${k}: ${so.format(n)} dự án. Bấm để ${dangChon === k ? 'bỏ lọc' : 'lọc bản đồ'}.`,
    onclick: () => datLoc(chieu, dangChon === k ? '' : k),
    onpointermove: (e) => hienTip(e, k, n, ds.length),
    onpointerleave: anTip,
    onfocus: (e) => hienTip(e, k, n, ds.length),
    onblur: anTip,
  },
  el('span', { class: 'bar-label' }, el('span', { text: k }), el('span', { class: 'n', text: so.format(n) })),
  el('span', { class: 'bar-track', 'aria-hidden': 'true' },
    el('span', { class: 'bar-fill', style: `width:${n ? Math.max((n / max) * 100, 1.5) : 0}%` })))));
}

function veBangDiaBan() {
  const ds = state.data.filter((p) => khop(p, 'xa_phuong'));
  const g = new Map();
  for (const p of ds) {
    const r = g.get(p.xa_phuong) || { n: 0, von: 0, vay: 0 };
    r.n += 1;
    r.von += p.von_dau_tu || 0;
    if (p.vay_nhcsxh === 'da_vay') r.vay += 1;
    g.set(p.xa_phuong, r);
  }
  const dong = [...g.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0], 'vi'));
  $('#bang-dia-ban').replaceChildren(...(dong.length
    ? dong.map(([k, r]) => el('tr', {},
      el('th', { scope: 'row', text: k }),
      el('td', { class: 'num', text: so.format(r.n) }),
      el('td', { class: 'num', text: so.format(r.von) }),
      el('td', { class: 'num', text: so.format(r.vay) })))
    : [el('tr', {}, el('td', { colspan: '4', text: 'Chưa có dự án khớp bộ lọc.' }))]));
}

/* ---------- Thẻ dự án đầy đủ ---------- */
const the = $('#the-du-an');
let theDangMo = null;

function giaTri(p, f) {
  const v = p[f.id];
  switch (f.kieu) {
    case 'ngay': return v ? `${ngaySinh(v)} (${tuoi(v)} tuổi)` : null;
    case 'vi_tri':
      if (p.vi_do == null) return null;
      return `${p.vi_do.toFixed(5)}, ${p.kinh_do.toFixed(5)}${p.minh_hoa ? ' (vị trí minh họa)' : ''}`;
    case 'tien': return v != null ? tien(v) : null;
    case 'vay': {
      const t = VAY[p.vay_nhcsxh];
      if (!t) return null;
      return p.so_tien_vay != null && p.vay_nhcsxh !== 'chua_co_nhu_cau' ? `${t}, ${tien(p.so_tien_vay)}` : t;
    }
    case 'nhieu': {
      const ds = Array.isArray(v) ? v : [];
      const khac = p[`${f.id}_khac`];
      if (!ds.length && !khac) return null;
      return el('span', { class: 'chips' }, ds.map((x) => el('span', { class: 'chip', text: x })), khac ? el('span', { class: 'chip', text: `Khác: ${khac}` }) : null);
    }
    default: return v || null;
  }
}

function moThe(p) {
  theDangMo = p;
  danhDau(p.id);
  $('#the-tags').replaceChildren(nhan(p));
  $('#the-ten').textContent = p.ten_mo_hinh;
  $('#the-sub').textContent = `${p.xa_phuong}, thành phố Cần Thơ. Cập nhật ngày ${ngay(p.tao_luc)}.`;
  $('#the-body').replaceChildren(...KHUNG.map((m) => el('section', { class: 'the-section' },
    el('h3', { text: m.muc }),
    m.choBoSung
      ? el('p', { class: 'cho-bo-sung', text: m.ghiChu })
      : el('dl', {}, m.truong.map((f) => {
        const v = giaTri(p, f);
        const rong = f.kieu === 'nhieu' || f.id === 'san_pham' || f.id === 'dia_chi';
        return el('div', { class: `the-row${rong ? ' full' : ''}` },
          el('dt', { text: f.nhan }),
          el('dd', {}, v ?? el('span', { class: 'muted', text: 'Chưa trả lời' })));
      })))));
  $('#the-xem-ban-do').hidden = !diem.has(p.id);
  if (!the.open) the.showModal();
  $('#the-body').scrollTop = 0;
}

$('#the-dong').addEventListener('click', () => the.close());
the.addEventListener('click', (e) => { if (e.target === the) the.close(); });
$('#the-xem-ban-do').addEventListener('click', () => {
  const p = theDangMo;
  the.close();
  if (p) xemTrenBanDo(p);
});

/* ---------- Bộ lọc ---------- */
const chon = {
  linh_vuc: $('#loc-linh-vuc'),
  giai_doan: $('#loc-giai-doan'),
  xa_phuong: $('#loc-xa-phuong'),
};

function napBoLoc() {
  chon.linh_vuc.append(...LINH_VUC.map((v) => el('option', { value: v, text: v })));
  chon.giai_doan.append(...GIAI_DOAN.map((v) => el('option', { value: v, text: v })));
  for (const [loai, tenNhom] of [['phường', 'Phường'], ['xã', 'Xã']]) {
    const nhom = state.xaPhuong.filter((x) => x.loai === loai).sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
    chon.xa_phuong.append(el('optgroup', { label: `${tenNhom} (${nhom.length})` }, nhom.map((x) => el('option', { value: x.ten, text: x.ten }))));
  }
  for (const [k, s] of Object.entries(chon)) s.addEventListener('change', () => datLoc(k, s.value));
  let hen;
  $('#loc-tu-khoa').addEventListener('input', (e) => {
    clearTimeout(hen);
    hen = setTimeout(() => datLoc('q', e.target.value), 180);
  });
  $('#xoa-loc').addEventListener('click', () => {
    state.loc = { linh_vuc: '', giai_doan: '', xa_phuong: '', q: '' };
    $('#loc-tu-khoa').value = '';
    ve(true);
  });
}

function datLoc(k, v) {
  state.loc[k] = v;
  ve(true);
}

/* ---------- Vẽ lại toàn trang theo bộ lọc ---------- */
function ve(canhLai = false) {
  for (const [k, s] of Object.entries(chon)) {
    s.value = state.loc[k];
    s.classList.toggle('active', Boolean(state.loc[k]));
  }
  $('#xoa-loc').hidden = !Object.values(state.loc).some(Boolean);
  const ds = state.data.filter((p) => khop(p));
  veSoLieu(ds);
  veBanDo(ds, canhLai);
  veDanhSach(ds);
  veBieuDo('#bieu-do-linh-vuc', 'linh_vuc', LINH_VUC, { giamDan: true });
  veBieuDo('#bieu-do-giai-doan', 'giai_doan', GIAI_DOAN);
  veBieuDo('#bieu-do-dia-ban', 'xa_phuong', null, { giamDan: true, top: 10 });
  veBangDiaBan();
}

/* ---------- Khung phiếu khảo sát ---------- */
function veKhung() {
  $('#khung-noi-dung').replaceChildren(...KHUNG.map((m, i) => el('section', { class: `khung-muc${m.choBoSung ? ' cho' : ''}`, 'aria-labelledby': `muc-${i}` },
    el('h2', { id: `muc-${i}` }, el('span', { class: 'so-muc', 'aria-hidden': 'true', text: String(i + 1) }), m.muc),
    m.choBoSung
      ? el('p', { class: 'cho-bo-sung', text: m.ghiChu })
      : el('ol', {}, m.truong.map((f) => el('li', { class: 'khung-truong' },
        el('div', { class: 'dong1' },
          f.so ? el('span', { class: 'cau-so', text: `Câu ${f.so}` }) : null,
          el('span', { class: 'ten', text: f.nhan }),
          el('span', { class: 'kieu', text: KIEU_MO_TA[f.kieu] }),
          f.batBuoc ? el('span', { class: 'bat-buoc', text: 'Bắt buộc' }) : null,
          f.them ? el('span', { class: 'them', text: 'Thêm để thống kê' }) : null),
        f.goiY ? el('p', { class: 'goi-y', text: f.goiY }) : null,
        f.luaChon ? el('div', { class: 'chips' }, f.luaChon.map((o) => el('span', { class: 'chip', text: o }))) : null))))));
}

/* ---------- Chuyển trang ---------- */
function hienTrang() {
  const id = location.hash === '#khung-phieu' ? 'khung-phieu' : 'tong-quan';
  document.querySelectorAll('[data-view-id]').forEach((v) => { v.hidden = v.dataset.viewId !== id; });
  document.querySelectorAll('.nav a').forEach((a) => {
    if (a.dataset.view === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (id === 'tong-quan' && map) setTimeout(() => map.invalidateSize(), 0);
}
addEventListener('hashchange', () => { hienTrang(); scrollTo(0, 0); });

/* ---------- Khởi động ---------- */
async function khoiDong() {
  const [xp, data] = await Promise.all([
    fetch('data/xa-phuong.json').then((r) => r.json()),
    fetch('data/du-lieu-minh-hoa.json').then((r) => r.json()),
  ]);
  state.xaPhuong = xp;
  state.data = data;
  taoBanDo();
  napBoLoc();
  veKhung();
  hienTrang();
  ve(false);
}

khoiDong().catch((err) => {
  console.error(err);
  $('#ds-du-an').replaceChildren(el('li', { class: 'empty', text: 'Không tải được dữ liệu. Kiểm tra kết nối mạng rồi tải lại trang.' }));
});
