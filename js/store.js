// Kho dữ liệu: hồ sơ mô hình, lịch sử cập nhật (snapshot), nhật ký đồng hành.
// Bản này lưu trên trình duyệt (localStorage). Cơ sở dữ liệu Supabase (sql/) dùng cho giai đoạn chạy thật.

export const KEY = 'ct_youth_startup_map_v2';

export const LINH_VUC = [
  'Nông nghiệp công nghệ cao', 'Chế biến nông sản, thực phẩm', 'Thủy sản', 'Du lịch, dịch vụ',
  'Thương mại, bán hàng online', 'Công nghệ, chuyển đổi số', 'Thủ công mỹ nghệ', 'Khác',
];
export const GIAI_DOAN = ['Ý tưởng', 'Thử nghiệm', 'Đang hoạt động', 'Mở rộng', 'Tạm ngưng'];
export const LOAI_HINH = ['Hộ kinh doanh', 'Tổ hợp tác', 'Hợp tác xã', 'Doanh nghiệp', 'Chưa đăng ký'];
export const VAY = { da_vay: 'Đã vay', du_kien: 'Dự kiến vay', chua_co_nhu_cau: 'Chưa có nhu cầu' };
export const KHO_KHAN = ['Thiếu vốn', 'Khó tìm đầu ra', 'Thiếu lao động', 'Giá nguyên liệu biến động', 'Thiếu kỹ năng quản lý', 'Thủ tục pháp lý', 'Thời tiết, dịch bệnh', 'Chuyển đổi số', 'Khó khăn mặt bằng'];
export const THUAN_LOI = ['Thị trường ổn định', 'Gia đình hỗ trợ', 'Có chuyên môn, tay nghề', 'Được Đoàn, Hội hỗ trợ', 'Nguyên liệu tại chỗ', 'Chính sách của địa phương'];
export const KIEN_NGHI = ['Hỗ trợ vốn vay ưu đãi', 'Kết nối tiêu thụ', 'Quảng bá, chuyển đổi số', 'Đào tạo, tập huấn', 'Hỗ trợ mặt bằng', 'Hỗ trợ thủ tục, pháp lý'];
export const LOAI_HO_TRO = ['Tư vấn vốn', 'Tập huấn', 'Xúc tiến đầu ra', 'Hỗ trợ pháp lý/OCOP', 'Thăm thực địa', 'Kết nối chuyên gia', 'Khác'];
export const XAC_MINH = { da_xac_minh: 'Đã xác minh', cho_duyet: 'Chờ duyệt', can_bo_sung: 'Cần bổ sung' };

let state = null;
const subs = new Set();
export const onChange = (fn) => subs.add(fn);
const emit = () => subs.forEach((fn) => fn());

// Số ngẫu nhiên cố định theo hạt giống, để dữ liệu mẫu giống nhau mỗi lần khôi phục
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const day = 86400000;
const iso = (t) => new Date(t).toISOString();

function taoMau(raw) {
  const r = rng(2026);
  const now = Date.now();
  return raw.map((p, i) => {
    const base = { ...p };
    delete base.id; delete base.minh_hoa; delete base.tao_luc;
    base.sdt = '0900 000 ' + String(100 + i).padStart(3, '0');
    base.dong_y_cong_khai = i % 7 !== 3;
    base.kho_khan_khac = '';
    base.thuan_loi_khac = '';
    base.kien_nghi_khac = KIEN_NGHI_MAU[i % KIEN_NGHI_MAU.length];
    // Ngày cập nhật cuối: rải từ 3 đến 220 ngày trước
    const lastAgo = [3, 12, 25, 40, 60, 95, 130, 200][Math.floor(r() * 8)] + Math.floor(r() * 6);
    const last = now - lastAgo * day;
    const snaps = [];
    const soPhien = i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1;
    for (let k = soPhien - 1; k >= 1; k--) {
      const d = { ...base, kho_khan: [...base.kho_khan], thuan_loi: [...base.thuan_loi], kien_nghi: [...base.kien_nghi] };
      d.von_dau_tu = Math.max(10, Math.round(base.von_dau_tu * (1 - 0.22 * k)));
      const gi = GIAI_DOAN.indexOf(base.giai_doan);
      if (gi > 0 && gi < 4) d.giai_doan = GIAI_DOAN[Math.max(0, gi - k)];
      if (k === 1 && base.vay_nhcsxh === 'da_vay') { d.vay_nhcsxh = 'du_kien'; }
      snaps.push({ luc: iso(last - k * (45 + Math.floor(r() * 30)) * day), nguoi: 'thanh_nien', ghi_chu: k === soPhien - 1 ? 'Khai báo lần đầu' : 'Cập nhật định kỳ', du_lieu: d });
    }
    const cuoi = { ...base };
    if (i === 5 || i === 17 || i === 29) cuoi.giai_doan = 'Tạm ngưng';
    snaps.push({ luc: iso(last), nguoi: 'thanh_nien', ghi_chu: soPhien === 1 ? 'Khai báo lần đầu' : 'Cập nhật định kỳ', du_lieu: cuoi });
    const xac_minh = i % 9 === 4 ? 'cho_duyet' : i % 17 === 8 ? 'can_bo_sung' : i % 11 === 10 ? 'cho_duyet' : 'da_xac_minh';
    const ho_tro = [];
    if (i % 3 !== 2) {
      ho_tro.push({ luc: iso(last - 20 * day), can_bo: 'Cán bộ Đoàn (minh họa)', loai: LOAI_HO_TRO[i % 6], noi_dung: HO_TRO_MAU[i % HO_TRO_MAU.length], ket_qua: i % 2 ? 'Đã giải quyết' : 'Đang xử lý' });
    }
    return {
      id: p.id, minh_hoa: true, tao_luc: snaps[0].luc, xac_minh,
      ghi_chu_duyet: xac_minh === 'can_bo_sung' ? 'Bổ sung ảnh giấy đăng ký hộ kinh doanh và vị trí chính xác.' : '',
      lich_su: snaps, ho_tro,
    };
  });
}

const KIEN_NGHI_MAU = [
  'Mong được hỗ trợ vay vốn NHCSXH để mở rộng nhà màng.',
  'Cần kết nối siêu thị, sàn thương mại điện tử để ổn định đầu ra.',
  'Đề nghị tập huấn bán hàng trên TikTok Shop và làm nội dung số.',
  'Mong được hướng dẫn thủ tục đăng ký OCOP và chứng nhận VSATTP.',
  'Cần hỗ trợ mặt bằng sản xuất và điện ba pha.',
  'Đề nghị mở lớp quản trị tài chính, nhân sự cho chủ cơ sở trẻ.',
];
const HO_TRO_MAU = [
  'Hướng dẫn hồ sơ vay vốn Quỹ hỗ trợ thanh niên khởi nghiệp.',
  'Mời tham gia lớp tập huấn livestream bán hàng.',
  'Giới thiệu gian hàng tại hội chợ nông sản thành phố.',
  'Kết nối chuyên gia hướng dẫn hồ sơ OCOP.',
  'Đến thăm cơ sở, ghi nhận khó khăn về lao động thời vụ.',
  'Kết nối với hợp tác xã cung cấp nguyên liệu.',
];

export async function init() {
  const saved = localStorage.getItem(KEY);
  if (saved) {
    try { state = JSON.parse(saved); if (Array.isArray(state.records)) return; } catch (e) { /* dữ liệu hỏng thì nạp lại mẫu */ }
  }
  await reset(false);
}

export async function reset(notify = true) {
  const raw = await fetch('data/du-lieu-minh-hoa.json').then((r) => r.json());
  state = { records: taoMau(raw), myId: null };
  save();
  if (notify) emit();
}

let baoDay = () => {};
export const onQuota = (fn) => { baoDay = fn; };
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { baoDay(e); /* dữ liệu vẫn còn trong phiên này */ }
}

export const records = () => state.records;
export const get = (id) => state.records.find((r) => r.id === id);
export const latest = (rec) => rec.lich_su[rec.lich_su.length - 1].du_lieu;
export const lastTime = (rec) => rec.lich_su[rec.lich_su.length - 1].luc;
export const myId = () => state.myId;
export function setMyId(id) { state.myId = id; save(); emit(); }

export function addSnapshot(id, du_lieu, ghi_chu, nguoi = 'thanh_nien') {
  let rec = id && get(id);
  const snap = { luc: new Date().toISOString(), nguoi, ghi_chu, du_lieu };
  if (!rec) {
    rec = { id: 'tn-' + Date.now().toString(36), minh_hoa: false, tao_luc: snap.luc, xac_minh: 'cho_duyet', ghi_chu_duyet: '', lich_su: [snap], ho_tro: [] };
    state.records.push(rec);
    state.myId = rec.id;
  } else {
    rec.lich_su.push(snap);
    if (rec.xac_minh === 'can_bo_sung') rec.xac_minh = 'cho_duyet';
  }
  save(); emit();
  return rec;
}

export function addSupport(id, entry) {
  const rec = get(id);
  rec.ho_tro.push({ luc: new Date().toISOString(), ...entry });
  save(); emit();
}

export function setVerify(id, status, note = '') {
  const rec = get(id);
  rec.xac_minh = status;
  rec.ghi_chu_duyet = note;
  save(); emit();
}

export function exportJSON() { return JSON.stringify(state, null, 1); }
export function importJSON(text) {
  const s = JSON.parse(text);
  if (!Array.isArray(s.records)) throw new Error('Tệp không đúng định dạng');
  state = s; save(); emit();
}

/* ---------- Ảnh cơ sở ----------
   Ảnh (đã nén) lưu riêng trong IndexedDB. Hồ sơ chỉ giữ danh sách mã ảnh ở rec.anh,
   không chép ảnh vào các mốc lịch sử. Máy không dùng được IndexedDB thì lưu tạm vào
   localStorage và báo khi hết dung lượng. */
const PDB = 'ct_youth_photos', PST = 'anh', PLS = 'ct_photo_';
const urls = new Map();
let dbP = null;
function moDb() {
  if (!dbP) {
    dbP = new Promise((res, rej) => {
      if (typeof indexedDB === 'undefined') { rej(new Error('no-idb')); return; }
      const q = indexedDB.open(PDB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(PST, { keyPath: 'id' });
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
      q.onblocked = () => rej(new Error('blocked'));
    });
  }
  return dbP;
}
function giaoDich(mode, fn) {
  return moDb().then((d) => new Promise((res, rej) => {
    const t = d.transaction(PST, mode);
    const r = fn(t.objectStore(PST));
    t.oncomplete = () => res(r && r.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('abort'));
  }));
}
const laHetCho = (e) => e && (e.name === 'QuotaExceededError' || e.code === 22 || /quota/i.test(e.message || ''));
const loiHetCho = () => Object.assign(new Error('Bộ nhớ trình duyệt đã đầy. Hãy xóa bớt ảnh cũ hoặc xuất bản sao lưu.'), { code: 'quota' });

export async function loadPhotos() {
  try {
    const all = await giaoDich('readonly', (s) => s.getAll());
    (all || []).forEach((x) => { if (x && x.blob && !urls.has(x.id)) urls.set(x.id, URL.createObjectURL(x.blob)); });
  } catch (e) { /* không có IndexedDB: dùng bản lưu dự phòng bên dưới */ }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PLS)) urls.set(k.slice(PLS.length), localStorage.getItem(k));
  }
}

export async function putPhoto(blob) {
  const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  try {
    await giaoDich('readwrite', (s) => s.put({ id, blob }));
    urls.set(id, URL.createObjectURL(blob));
  } catch (e) {
    if (laHetCho(e)) throw loiHetCho();
    const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
    try { localStorage.setItem(PLS + id, data); } catch (e2) { throw laHetCho(e2) ? loiHetCho() : e2; }
    urls.set(id, data);
  }
  return id;
}

async function xoaAnh(id) {
  const u = urls.get(id);
  if (u && u.startsWith('blob:')) URL.revokeObjectURL(u);
  urls.delete(id);
  localStorage.removeItem(PLS + id);
  try { await giaoDich('readwrite', (s) => s.delete(id)); } catch (e) { /* bỏ qua */ }
}

export const photoUrl = (id) => urls.get(id) || '';
export const photos = (rec) => (rec && Array.isArray(rec.anh) ? rec.anh.filter((a) => urls.has(a.id)) : []);

// Thay danh sách ảnh của hồ sơ; ảnh bị bỏ ra được xóa khỏi máy
export function setPhotos(id, list) {
  const rec = get(id);
  if (!rec) return;
  const moi = new Set(list.map((a) => a.id));
  (rec.anh || []).forEach((a) => { if (!moi.has(a.id)) xoaAnh(a.id); });
  rec.anh = list.map(({ id: i, chu_thich, luc, truoc, sau }) => ({ id: i, chu_thich: chu_thich || '', luc, truoc, sau }));
  rec.anh_luc = new Date().toISOString();
  save(); emit();
}

// Dọn ảnh không còn hồ sơ nào dùng (ví dụ ảnh của phiếu bỏ dở). giu: mã ảnh trong bản nháp.
export async function gcPhotos(giu = []) {
  const dung = new Set(giu);
  state.records.forEach((r) => (r.anh || []).forEach((a) => dung.add(a.id)));
  [...urls.keys()].forEach((id) => { if (!dung.has(id)) xoaAnh(id); });
}
