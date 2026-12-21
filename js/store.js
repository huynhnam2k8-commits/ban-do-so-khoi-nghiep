// Kho dữ liệu: hồ sơ mô hình, lịch sử cập nhật (snapshot), nhật ký đồng hành.
// Dữ liệu dùng chung trên Supabase (sql/04_supabase_chay_that.sql). Trang giữ một bản trong bộ nhớ để vẽ nhanh,
// mỗi lần ghi gửi lên máy chủ; máy chủ kiểm tra quyền theo cấp và địa bàn (RLS), không tin vào trang.
// Khóa công khai (publishable) được phép nằm trong trang; khóa quản trị (service) không bao giờ đưa vào đây.
export const SB_URL = 'https://oennxebazuqkxjantokw.supabase.co';
export const SB_KEY = 'sb_publishable_U8Q-9p7JjjmQMz3RDNQ2Uw_AT3i-us6';
const SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';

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
// Lý do bỏ tiệm (chuyển hồ sơ vào kho lưu trữ, không xóa)
export const LY_DO_BO = ['Trả mặt bằng / Hết hợp đồng', 'Thiếu vốn duy trì', 'Doanh thu không hiệu quả', 'Chuyển đổi ngành nghề', 'Chủ cơ sở đổi nơi cư trú', 'Khác'];
// Vị trí và gói Booking quảng cáo
export const VI_TRI_QC = { hero_spotlight: 'Dải Tiêu điểm trang chủ', featured_card: 'Thẻ nổi bật trong danh sách', map_top_card: 'Thẻ đầu trang Bản đồ số' };
export const GOI_QC = [7, 14, 30];
export const TRANG_THAI_QC = { cho_duyet: 'Chờ duyệt', da_duyet: 'Đã duyệt', tu_choi: 'Không duyệt' };

/* ---------- Trường don_vi cũ (bản thử vòng 5) ----------
   Giao diện không còn dùng; giữ hàm để hồ sơ cũ có trường này vẫn đọc được. */
const boDau = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
export const slug = (t) => boDau(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const tenNgan = (xa) => String(xa || '').replace(/^(Phường|Xã)\s+/, '');
const tenDV = new Map();
export function donVi(xa) {
  if (!xa) return [];
  return [1, 2].map((n) => { const u = { id: `${slug(xa)}-${n}`, ten: `Đơn vị ${tenNgan(xa)} ${n}`, xa }; tenDV.set(u.id, u.ten); return u; });
}
export function tenDonVi(id) {
  if (!id) return '';
  if (!tenDV.has(id) && state) state.records.forEach((r) => donVi(latest(r).xa_phuong));
  return tenDV.get(id) || id;
}
let state = null;
const subs = new Set();
// Kiểm tra quyền ngay trong từng hàm ghi. Trang gắn hàm kiểm tra theo tài khoản đang đăng nhập.
let guard = () => true;
export const setGuard = (fn) => { guard = fn; };
function kiem(act, rec) {
  if (!guard(act, rec)) throw Object.assign(new Error('Tài khoản này không có quyền làm việc này.'), { code: 'quyen' });
}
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

const CAU_HOI_MAU = [
  'Nhờ anh chị hướng dẫn thủ tục vay vốn Quỹ hỗ trợ thanh niên khởi nghiệp.',
  'Có lớp tập huấn bán hàng online nào sắp tới không ạ?',
  'Em muốn tham gia hội chợ nông sản thành phố, đăng ký ở đâu?',
];
const SLOGAN = ['Sạch từ gốc, ngon tận tay', 'Vị miền Tây trong từng sản phẩm', 'Làm thật, bán thật, giữ chữ tín', 'Tuổi trẻ Tây Đô sáng tạo mỗi ngày'];
function cauChuyenMau(d, i) {
  return {
    nguon_goc: `Khởi nguồn tại ${d.xa_phuong}, từ nhu cầu thực tế của bà con và khách hàng quanh vùng.`,
    nguoi_lam: `${d.ho_ten} cùng ${2 + (i % 4)} lao động trẻ trong vùng trực tiếp làm ra sản phẩm.`,
    dac_trung: `${d.san_pham}: làm theo quy trình riêng của cơ sở, đậm chất Cần Thơ.`,
  };
}
// Thêm các trường mới của vòng 5 cho dữ liệu cũ, không làm mất hồ sơ nào
function nangCap(st) {
  if (!st || !Array.isArray(st.records)) return st;
  const r = rng(55);
  const demXa = new Map();
  st.records.forEach((rec, i) => {
    if (rec.rut_gon) { if (rec.luu_tru === undefined) rec.luu_tru = null; return; } // bản công khai từ máy chủ: không điền thêm
    const mau = !!rec.minh_hoa;
    const cuoi = rec.lich_su[rec.lich_su.length - 1].du_lieu;
    const thu = demXa.get(cuoi.xa_phuong) || 0; demXa.set(cuoi.xa_phuong, thu + 1);
    const them = {
      don_vi: cuoi.xa_phuong ? donVi(cuoi.xa_phuong)[mau ? thu % 2 : 0].id : '',
      sdt_cong_khai: mau && cuoi.dong_y_cong_khai ? cuoi.sdt : '',
      zalo: mau ? i % 3 !== 1 : false,
      hien_sdt_lien_he: mau ? cuoi.dong_y_cong_khai && i % 5 !== 2 : false,
      cau_hoi_cuhoi: mau && i % 4 === 0 ? CAU_HOI_MAU[i % CAU_HOI_MAU.length] : '',
      slogan: mau && i % 3 !== 2 ? SLOGAN[i % SLOGAN.length] : '',
      cau_chuyen: mau && i % 3 !== 2 ? cauChuyenMau(cuoi, i) : { nguon_goc: '', nguoi_lam: '', dac_trung: '' },
    };
    rec.lich_su.forEach((sn) => { for (const [k, v] of Object.entries(them)) if (sn.du_lieu[k] === undefined) sn.du_lieu[k] = typeof v === 'object' ? { ...v } : v; });
    if (typeof rec.luot_xem !== 'number') rec.luot_xem = mau ? 20 + Math.floor(r() * 380) : 0;
    if (typeof rec.luot_lien_he !== 'number') rec.luot_lien_he = mau ? Math.floor(rec.luot_xem * (0.04 + r() * 0.1)) : 0;
    if (rec.luu_tru === undefined) rec.luu_tru = null;
    if (rec.noi_bat === undefined) rec.noi_bat = mau && [1, 6, 12].includes(i);
  });
  if (!Array.isArray(st.tieu_diem)) {
    const now = Date.now();
    st.tieu_diem = [
      { id: 'td-1', loai: 'thong_bao', tieu_de: 'Mời thanh niên cập nhật hồ sơ khởi nghiệp trước 31/12', mo_ta: 'Cập nhật ảnh, câu chuyện sản phẩm và số điện thoại liên hệ để khách tìm đến gian hàng.', link: '', an: false, luc: iso(now - 2 * day), minh_hoa: true },
      { id: 'td-2', loai: 'su_kien', tieu_de: 'Phiên chợ sản phẩm khởi nghiệp thanh niên tại bến Ninh Kiều', mo_ta: 'Sự kiện minh họa: gian hàng miễn phí cho mô hình đã xác minh trên bản đồ số.', link: '', an: false, luc: iso(now - 5 * day), minh_hoa: true },
    ];
  }
  if (!Array.isArray(st.booking)) {
    const now = Date.now();
    st.booking = [
      { id: 'qc-1', don_vi: 'Hợp tác xã Rau sạch Phong Điền (minh họa)', sdt: '0900 000 901', vi_tri: 'hero_spotlight', goi: 14, tieu_de: 'Rau sạch giao tận nhà trong ngày', mo_ta: 'Đặt rau sạch từ nông trại thanh niên, giao nội thành Ninh Kiều.', link: '', bat_dau: iso(now - 3 * day).slice(0, 10), anh: '', trang_thai: 'da_duyet', luc: iso(now - 4 * day), xem: 128, bam: 9, minh_hoa: true },
      { id: 'qc-2', don_vi: 'Cà phê Tây Đô (minh họa)', sdt: '0900 000 902', vi_tri: 'featured_card', goi: 7, tieu_de: 'Cà phê rang mộc vùng Cần Thơ', mo_ta: 'Gói thử 7 ngày.', link: '', bat_dau: iso(now + day).slice(0, 10), anh: '', trang_thai: 'cho_duyet', luc: iso(now - day), xem: 0, bam: 0, minh_hoa: true },
    ];
  }
  if (!st.media || typeof st.media !== 'object') st.media = { gioi_thieu: '', bai_hoc: {} };
  if (!st.media.bai_hoc) st.media.bai_hoc = {};
  st.v = 5;
  return st;
}

/* ---------- Kết nối máy chủ, đăng nhập ---------- */
let sb = null, phien = null, taiKhoanCua = null, daCo = new Set(), chuMap = new Map(), loiGhi = () => {};
export const chuCua = (id) => chuMap.get(id) || null;
export const setClient = (c) => { sb = c; };   // dùng khi chạy thử tự động
export const onError = (fn) => { loiGhi = fn; };
export const taiKhoan = () => taiKhoanCua;
export const phienDangNhap = () => phien;

/* ---------- Xem thử theo vai ----------
   Cho người xem (ví dụ cán bộ Thành Đoàn) bấm thử giao diện từng vai mà không cần mật khẩu.
   Chỉ để xem: dùng dữ liệu minh họa dựng ngay trên trang (data/du-lieu-minh-hoa.json), không đọc hồ sơ riêng
   trên máy chủ, không tạo tài khoản, không gửi bất kỳ thay đổi nào lên máy chủ. Mọi hàm ghi bên dưới đều dừng ở chanGhi(). */
export const VAI_XEM_THU = ['youth', 'cbql_ward', 'cbql_city'];
export const XA_XEM_THU = 'Phường Ninh Kiều';
export const HO_SO_XEM_THU = 'vd-01';
export const LOI_XEM_THU = 'Đang xem thử: thao tác này không được lưu. Đăng nhập tài khoản thật để làm thật.';
let xemThu = null;
let baoXemThu = () => {};
export const dangXemThu = () => xemThu;
export const onXemThuChan = (fn) => { baoXemThu = fn; };
// true nghĩa là đang xem thử và thao tác ghi đã bị chặn (đã báo cho người xem)
function chanGhi(imLang) {
  if (!xemThu) return false;
  if (!imLang) baoXemThu(LOI_XEM_THU);
  return true;
}
const TK_XEM_THU = {
  youth: { ho_ten: 'Nguyễn Văn A (xem thử)', ten_dang_nhap: 'xem-thu-thanh-nien', xa: [] },
  cbql_ward: { ho_ten: 'Cán bộ Phường Ninh Kiều (xem thử)', ten_dang_nhap: 'xem-thu-cbql-phuong', xa: [XA_XEM_THU] },
  cbql_city: { ho_ten: 'Cán bộ Thành Đoàn (xem thử)', ten_dang_nhap: 'xem-thu-cbql-thanh-pho', xa: [] },
};
export async function batXemThu(vai) {
  if (!VAI_XEM_THU.includes(vai)) throw new Error('Vai này không có chế độ xem thử.');
  if (phien) throw new Error('Đang đăng nhập tài khoản thật. Hãy đăng xuất trước khi xem thử.');
  const raw = await fetch('data/du-lieu-minh-hoa.json').then((r) => r.json());
  const m = taoMauState(raw);
  m.myId = vai === 'youth' ? HO_SO_XEM_THU : null;
  m.media = { gioi_thieu: '', bai_hoc: {} };
  xemThu = { vai };
  state = m;
  state.records.sort((a, b) => String(a.tao_luc).localeCompare(String(b.tao_luc)));
  daCo = new Set(); chuMap = new Map();
  if (m.myId) chuMap.set(m.myId, 'xem-thu');
  taiKhoanCua = { user_id: 'xem-thu', email: '', vai, ...TK_XEM_THU[vai], xem_thu: true };
  emit();
}
export async function thoatXemThu() {
  if (!xemThu) return;
  xemThu = null; taiKhoanCua = null;
  await napTaiKhoan();
  await taiDuLieu();
  emit();
}

export async function init() {
  if (!sb) {
    const { createClient } = await import(SB_LIB);
    sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  state = { records: [], myId: null, tieu_diem: [], booking: [], media: { gioi_thieu: '', bai_hoc: {} }, v: 5 };
  const { data } = await sb.auth.getSession();
  phien = data && data.session ? data.session : null;
  await napTaiKhoan();
  await taiDuLieu();
  sb.auth.onAuthStateChange((ev, ss) => {
    if (ev === 'PASSWORD_RECOVERY') { phien = ss; doiMatKhauCho(); return; }
    if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') { phien = ss; }
  });
}
let doiMatKhauCho = () => {};
export const onPasswordRecovery = (fn) => { doiMatKhauCho = fn; };

async function napTaiKhoan() {
  taiKhoanCua = null;
  if (!phien) return;
  const uid = phien.user.id;
  let { data } = await sb.from('tai_khoan').select('user_id, ten_dang_nhap, ho_ten, email, vai, xa').eq('user_id', uid).maybeSingle();
  if (!data) {
    // Lần đầu đăng nhập sau khi xác nhận email: tạo hồ sơ tài khoản từ thông tin lúc đăng ký
    const md = phien.user.user_metadata || {};
    if (md.ten_dang_nhap) {
      const r = await sb.rpc('dang_ky_ho_so', { p_ten: md.ten_dang_nhap, p_ho_ten: md.ho_ten || '' });
      if (!r.error) ({ data } = await sb.from('tai_khoan').select('user_id, ten_dang_nhap, ho_ten, email, vai, xa').eq('user_id', uid).maybeSingle());
    }
  }
  if (data && phien.user.email && data.email !== phien.user.email) {
    // Người dùng vừa gắn hoặc đổi email: cập nhật bảng tài khoản cho khớp
    const r = await sb.rpc('dong_bo_email');
    if (!r.error) data = { ...data, email: phien.user.email };
  }
  taiKhoanCua = data || { user_id: uid, ten_dang_nhap: '', ho_ten: '', email: phien.user.email || '', vai: 'cho_cap', xa: [], thieu_ho_so: true };
}

function taoMauState(raw) { return nangCap({ records: taoMau(raw), myId: null }); }

async function taiDuLieu() {
  const [pub, ch] = await Promise.all([sb.rpc('ds_cong_khai'), sb.from('cau_hinh').select('khoa, doc')]);
  let cong = pub.error ? [] : (pub.data || []);
  if (!pub.error && cong.length === 0) {
    // Cơ sở dữ liệu còn trống: nạp dữ liệu minh họa một lần (máy chủ tự từ chối nếu đã có dữ liệu)
    try {
      const raw = await fetch('data/du-lieu-minh-hoa.json').then((r) => r.json());
      const m = taoMauState(raw);
      const r = await sb.rpc('nap_du_lieu_mau', { p: { records: m.records, tieu_diem: m.tieu_diem, booking: m.booking } });
      if (!r.error && String(r.data).startsWith('da_nap')) {
        const lai = await sb.rpc('ds_cong_khai'); cong = lai.data || [];
        const ch2 = await sb.from('cau_hinh').select('khoa, doc'); if (!ch2.error) ch.data = ch2.data;
      }
    } catch (e) { /* bỏ qua, trang vẫn chạy với dữ liệu đang có */ }
  }
  const theoId = new Map(cong.map((d) => [d.id, d]));
  daCo = new Set(); chuMap = new Map();
  let myId = null;
  if (phien) {
    const { data, error } = await sb.from('mo_hinh_ds').select('id, doc, chu');
    if (!error) (data || []).forEach((r) => {
      theoId.set(r.id, r.doc); daCo.add(r.id); if (r.chu) chuMap.set(r.id, r.chu);
      if (r.chu === phien.user.id && !myId) myId = r.id;
    });
  }
  const st = { records: [...theoId.values()], myId, tieu_diem: undefined, booking: [], media: undefined };
  (ch.data || []).forEach((c) => { if (c.khoa === 'tieu_diem') st.tieu_diem = c.doc; if (c.khoa === 'media') st.media = c.doc; });
  const laTp = taiKhoanCua && taiKhoanCua.vai === 'cbql_city';
  if (laTp) {
    const { data } = await sb.from('booking_qc').select('doc').order('tao_luc', { ascending: false });
    st.booking = (data || []).map((x) => x.doc);
  } else {
    const { data } = await sb.rpc('qc_cong_khai');
    st.booking = data || [];
  }
  if (!Array.isArray(st.tieu_diem)) st.tieu_diem = [];
  state = nangCap(st);
  state.records.sort((a, b) => String(a.tao_luc).localeCompare(String(b.tao_luc)));
}
export async function reload() { if (xemThu) { emit(); return; } await napTaiKhoan(); await taiDuLieu(); emit(); }

// Tài khoản chỉ cần tên đăng nhập và mật khẩu. Supabase Auth bắt buộc có email, nên mỗi tên đăng nhập được đổi
// nội bộ thành một địa chỉ không nhận thư được (tên@MIEN_NOI_BO). Người dùng không thấy địa chỉ này.
// Sau này nếu Đoàn muốn gắn email thật thì đăng nhập bằng email đó; đăng nhập bằng tên vẫn dùng như cũ.
export const MIEN_NOI_BO = 'huynhnam2k8-commits.github.io';
export const emailNoiBo = (ten) => String(ten).trim().toLowerCase() + '@' + MIEN_NOI_BO;
export const laEmailNoiBo = (e) => !!e && String(e).toLowerCase().endsWith('@' + MIEN_NOI_BO);
const veEmail = (tk) => { const t = String(tk || '').trim(); return t.includes('@') ? t : emailNoiBo(t); };
export async function dangNhap(tk, matKhau) {
  if (xemThu) { xemThu = null; taiKhoanCua = null; }
  const t = String(tk || '').trim();
  let { data, error } = await sb.auth.signInWithPassword({ email: veEmail(t), password: matKhau });
  if (error && !t.includes('@') && !/confirm/i.test(error.message)) {
    // Tài khoản đã gắn email thật: máy chủ tra email theo tên đăng nhập rồi đăng nhập giúp
    try {
      const r = await sb.functions.invoke('dang-nhap', { body: { ten: t.toLowerCase(), mat_khau: matKhau } });
      if (!r.error && r.data && r.data.access_token) {
        const s = await sb.auth.setSession({ access_token: r.data.access_token, refresh_token: r.data.refresh_token });
        if (!s.error && s.data && s.data.session) { data = s.data; error = null; }
      }
    } catch (e) { /* giữ lỗi ban đầu */ }
  }
  if (error) return { error: /confirm/i.test(error.message) ? 'Tài khoản này chưa được kích hoạt. Hãy báo cán bộ quản lý.' : 'Sai tên đăng nhập hoặc mật khẩu.' };
  phien = data.session;
  await reload();
  return { ok: true };
}
const veTrang = () => location.origin + location.pathname;
export async function dangKy({ matKhau, ten, hoTen }) {
  if (xemThu) return { error: 'Hãy thoát chế độ xem thử trước khi đăng ký.' };
  const tenSach = String(ten).trim().toLowerCase();
  const { data, error } = await sb.auth.signUp({ email: emailNoiBo(tenSach), password: matKhau,
    options: { emailRedirectTo: veTrang(), data: { ten_dang_nhap: tenSach, ho_ten: String(hoTen).trim() } } });
  if (error) return { error: /registered|exists/i.test(error.message) ? 'Tên đăng nhập này đã có người dùng. Hãy chọn tên khác hoặc đăng nhập.' : /password/i.test(error.message) ? 'Mật khẩu chưa đủ mạnh (ít nhất 8 ký tự).' : 'Chưa đăng ký được: ' + error.message };
  if (data.session) { phien = data.session; await reload(); return { ok: true, vao: true }; }
  // Không có phiên nghĩa là máy chủ vẫn đang bắt xác nhận email (hoặc tên đã có người dùng).
  return { error: 'Chưa tạo được tài khoản: tên đăng nhập này có thể đã có người dùng, hoặc máy chủ chưa tắt bước xác nhận email. Hãy báo quản trị viên.' };
}
export async function quenMatKhau(email) {
  const e = String(email).trim();
  if (!/^\S+@\S+\.\S+$/.test(e) || laEmailNoiBo(e)) return { error: 'Nhập đúng email đã gắn với tài khoản.' };
  const { error } = await sb.auth.resetPasswordForEmail(e, { redirectTo: veTrang() });
  return error ? { error: 'Chưa gửi được thư, hãy thử lại sau ít phút.' } : { ok: true };
}
// Gắn hoặc đổi email thật cho tài khoản đang đăng nhập (mục Tài khoản).
export const emailHienTai = () => (phien && phien.user && !laEmailNoiBo(phien.user.email) ? phien.user.email : '');
export const emailChoXacNhan = () => (phien && phien.user && phien.user.new_email) || '';
export async function ganEmail(email) {
  if (chanGhi(true)) return { error: LOI_XEM_THU };
  const e = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || laEmailNoiBo(e)) return { error: 'Email chưa đúng.' };
  const { data, error } = await sb.auth.updateUser({ email: e }, { emailRedirectTo: veTrang() });
  if (error) return { error: /registered|exists|already/i.test(error.message) ? 'Email này đã gắn với một tài khoản khác.' : /rate|limit/i.test(error.message) ? 'Đã gửi quá nhiều thư, hãy thử lại sau ít phút.' : 'Chưa gắn được email: ' + error.message };
  if (data && data.user) phien = { ...phien, user: data.user };
  if (data && data.user && String(data.user.email).toLowerCase() === e) { await reload(); return { ok: true, xong: true }; }
  return { ok: true, choXacNhan: true };
}
export async function datMatKhau(matKhau) {
  if (chanGhi(true)) return { error: LOI_XEM_THU };
  const { error } = await sb.auth.updateUser({ password: matKhau });
  return error ? { error: 'Chưa đổi được mật khẩu: ' + error.message } : { ok: true };
}
export async function dangXuat() {
  if (xemThu) { await thoatXemThu(); return; }
  await sb.auth.signOut();
  phien = null; taiKhoanCua = null;
  await taiDuLieu(); emit();
}
export async function dsTaiKhoan() {
  if (xemThu) {
    // Danh sách minh họa, không đọc tài khoản thật
    const luc = new Date().toISOString();
    return [
      { user_id: 'xt-1', ten_dang_nhap: 'nguyenvanb', ho_ten: 'Nguyễn Văn B (minh họa)', email: '', vai: 'cho_cap', xa: [], tao_luc: luc },
      { user_id: 'xt-2', ten_dang_nhap: 'tranthic', ho_ten: 'Trần Thị C (minh họa)', email: '', vai: 'youth', xa: [], tao_luc: luc },
      { user_id: 'xt-3', ten_dang_nhap: 'doanphuongcaikhe', ho_ten: 'Đoàn Phường Cái Khế (minh họa)', email: '', vai: 'cbql_ward', xa: ['Phường Cái Khế'], tao_luc: luc },
    ];
  }
  const { data, error } = await sb.from('tai_khoan').select('user_id, ten_dang_nhap, ho_ten, email, vai, xa, tao_luc').order('tao_luc', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function capQuyen(userId, vai, xa, hoSo) {
  if (chanGhi(true)) throw new Error(LOI_XEM_THU);
  const { error } = await sb.rpc('cap_quyen', { p_user: userId, p_vai: vai, p_xa: xa || [], p_ho_so: hoSo || null });
  if (error) throw new Error(error.message);
  await taiDuLieu(); emit();
}

/* ---------- Ghi lên máy chủ ---------- */
function bao(err) { loiGhi(err && err.message ? err.message : String(err)); }
async function taiLaiSauLoi(err) { bao(err); try { await taiDuLieu(); emit(); } catch (e) { /* */ } }
function ghi(rec) {
  if (chanGhi(true)) return Promise.resolve();
  if (rec.rut_gon) { bao(new Error('Hồ sơ này chỉ có bản công khai, không sửa được.')); return Promise.resolve(); }
  const { _ghi, ...doc } = rec;
  const moi = !daCo.has(rec.id);
  const q = moi ? sb.from('mo_hinh_ds').insert({ id: rec.id, doc }) : sb.from('mo_hinh_ds').update({ doc }).eq('id', rec.id);
  return q.select('id, doc, chu').then(({ data, error }) => {
    if (error) return taiLaiSauLoi(error);
    const r = data && data[0];
    if (!r) return taiLaiSauLoi(new Error('Máy chủ không nhận thay đổi này (không có quyền).'));
    daCo.add(r.id); if (r.chu) chuMap.set(r.id, r.chu); else chuMap.delete(r.id);
    const cur = get(r.id);
    if (cur) { Object.keys(cur).forEach((k) => delete cur[k]); Object.assign(cur, nangCap({ records: [r.doc] }).records[0]); }
    if (phien && r.chu === phien.user.id) state.myId = r.id;
    emit();
  });
}
let hangGhi = Promise.resolve();
const xepHang = (fn) => (hangGhi = hangGhi.then(fn, fn));
export const choGhiXong = () => hangGhi;
function save() { /* không còn lưu trên máy; giữ tên cho các hàm cũ */ }

export const records = () => state.records;
export const get = (id) => state.records.find((r) => r.id === id);
export const latest = (rec) => rec.lich_su[rec.lich_su.length - 1].du_lieu;
export const lastTime = (rec) => rec.lich_su[rec.lich_su.length - 1].luc;
export const myId = () => state.myId;
export function setMyId(id) { state.myId = id; emit(); }

export function addSnapshot(id, du_lieu, ghi_chu, nguoi = 'thanh_nien') {
  if (xemThu) throw Object.assign(new Error(LOI_XEM_THU), { code: 'xem_thu' });
  let rec = id && get(id);
  kiem(rec ? 'edit' : 'create', rec || null);
  const snap = { luc: new Date().toISOString(), nguoi, ghi_chu, du_lieu };
  if (!rec) {
    rec = { id: 'tn-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), minh_hoa: false, tao_luc: snap.luc, xac_minh: 'cho_duyet', ghi_chu_duyet: '', lich_su: [snap], ho_tro: [], luot_xem: 0, luot_lien_he: 0, luu_tru: null, noi_bat: false, anh: [] };
    state.records.push(rec);
    state.myId = rec.id;
  } else {
    rec.lich_su.push(snap);
    if (rec.xac_minh === 'can_bo_sung') rec.xac_minh = 'cho_duyet';
  }
  xepHang(() => ghi(rec)); emit();
  return rec;
}

export function addSupport(id, entry) {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('support', rec);
  rec.ho_tro.push({ luc: new Date().toISOString(), ...entry });
  xepHang(() => ghi(rec)); emit();
}

export function setVerify(id, status, note = '') {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('approve', rec);
  rec.xac_minh = status;
  rec.ghi_chu_duyet = note;
  xepHang(() => ghi(rec)); emit();
}

/* ---------- Bỏ tiệm, khôi phục, xóa vĩnh viễn ---------- */
export function archive(id, ly_do, ghi_chu, nguoi) {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('archive', rec);
  rec.luu_tru = { luc: new Date().toISOString(), ly_do, ghi_chu: ghi_chu || '', nguoi: nguoi || '' };
  rec.noi_bat = false;
  xepHang(() => ghi(rec)); emit();
}
export function restore(id) {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('restore', rec);
  rec.luu_tru = null;
  xepHang(() => ghi(rec)); emit();
}
// Chỉ khôi phục ngay sau khi bỏ tiệm (nút Hoàn tác), cùng người vừa bỏ
export function undoArchive(id) {
  if (chanGhi()) return;
  const rec = get(id);
  if (rec && rec.luu_tru) { rec.luu_tru = null; xepHang(() => ghi(rec)); emit(); }
}
export function hardDelete(id) {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('delete', rec);
  (rec.anh || []).forEach((a) => xoaAnh(a.id));
  state.records = state.records.filter((r) => r.id !== id);
  if (state.myId === id) state.myId = null;
  xepHang(() => sb.from('mo_hinh_ds').delete().eq('id', id).select('id').then(({ data, error }) => {
    if (error || !data || !data.length) return taiLaiSauLoi(error || new Error('Máy chủ chưa xóa hồ sơ này.'));
    daCo.delete(id);
  }));
  emit();
}
export function setHighlight(id, on) {
  if (chanGhi()) return;
  const rec = get(id);
  kiem('highlight', rec);
  rec.noi_bat = !!on;
  xepHang(() => ghi(rec)); emit();
}

/* ---------- Lượt xem, lượt bấm liên hệ (đã lọc trùng ở trang) ---------- */
export function bump(id, key) {
  if (chanGhi(true)) return; // xem thử: không đếm lượt
  const rec = get(id);
  if (!rec) return;
  rec[key] = (rec[key] || 0) + 1;
  sb.rpc('tang_luot', { p_id: id, p_loai: key }).then(() => {}, () => {});
}

/* ---------- Tiêu điểm nổi bật ---------- */
const ghiCauHinh = (khoa, doc) => (chanGhi(true) ? null : xepHang(() => sb.from('cau_hinh').upsert({ khoa, doc, cap_nhat: new Date().toISOString() })
  .then(({ error }) => { if (error) return taiLaiSauLoi(error); })));
export const tieuDiem = () => state.tieu_diem;
export function saveTieuDiem(item) {
  if (chanGhi()) return;
  kiem('highlight', null);
  const i = state.tieu_diem.findIndex((x) => x.id === item.id);
  if (i >= 0) state.tieu_diem[i] = { ...state.tieu_diem[i], ...item };
  else state.tieu_diem.unshift({ id: 'td-' + Date.now().toString(36), luc: new Date().toISOString(), an: false, ...item });
  ghiCauHinh('tieu_diem', state.tieu_diem); emit();
}

/* ---------- Booking quảng cáo ---------- */
export const bookings = () => state.booking;
export async function addBooking(b) {
  if (chanGhi(true)) throw new Error(LOI_XEM_THU);
  const { data, error } = await sb.rpc('gui_booking', { p: b });
  if (error) throw new Error(error.message);
  if (taiKhoanCua && taiKhoanCua.vai === 'cbql_city') {
    state.booking.unshift({ ...b, id: data, trang_thai: 'cho_duyet', luc: new Date().toISOString(), xem: 0, bam: 0 });
    emit();
  }
  return data;
}
export function setBooking(id, trang_thai, ghi_chu = '') {
  if (chanGhi()) return;
  kiem('ads', null);
  const b = state.booking.find((x) => x.id === id);
  if (!b) return;
  b.trang_thai = trang_thai; b.ghi_chu = ghi_chu; b.duyet_luc = new Date().toISOString();
  const doc = { ...b };
  xepHang(() => sb.from('booking_qc').update({ doc }).eq('id', id).select('id').then(({ data, error }) => {
    if (error || !data || !data.length) return taiLaiSauLoi(error || new Error('Máy chủ chưa nhận thay đổi Booking.'));
  }));
  emit();
}
export function bumpAd(id, key) {
  if (chanGhi(true)) return; // xem thử: không đếm lượt
  const b = state.booking.find((x) => x.id === id);
  if (b) { b[key] = (b[key] || 0) + 1; sb.rpc('tang_qc', { p_id: id, p_loai: key }).then(() => {}, () => {}); }
}

/* ---------- Clip giới thiệu, clip hướng dẫn ---------- */
export const media = () => state.media;
export function setMedia(m) {
  if (chanGhi()) return;
  kiem('media', null);
  state.media = { ...state.media, ...m, bai_hoc: { ...state.media.bai_hoc, ...(m.bai_hoc || {}) } };
  ghiCauHinh('media', state.media); emit();
}

export function exportJSON() { return JSON.stringify(state, null, 1); }
export async function reset() { /* dữ liệu nằm trên máy chủ, không khôi phục từ trang */ }
export const onQuota = () => {};

/* ---------- Ảnh cơ sở ----------
   Ảnh (đã nén ~75 KB) lưu trên Supabase Storage, thư mục 'anh'. Hồ sơ chỉ giữ danh sách đường dẫn ở rec.anh.
   Ảnh của người đã đăng nhập nằm trong thư mục mang mã tài khoản; ảnh banner quảng cáo của khách nằm trong qc/. */
const BUCKET = 'anh';
const tmpUrl = new Map(); // ảnh vừa tải lên: hiện ngay bằng bản trên máy
export async function loadPhotos() {}
export async function putPhoto(blob, thuMuc) {
  if (chanGhi(true)) throw new Error('Đang xem thử: ảnh không được tải lên máy chủ.');
  const ten = Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.webp';
  const dir = thuMuc === 'qc' ? 'qc' : phien ? phien.user.id : null;
  if (!dir) throw new Error('Cần đăng nhập để tải ảnh lên.');
  const path = `${dir}/${ten}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'image/webp', upsert: false });
  if (error) throw new Error(/size|large/i.test(error.message) ? 'Ảnh quá lớn, hãy chọn ảnh khác.' : 'Chưa tải ảnh lên được, hãy thử lại.');
  try { tmpUrl.set(path, URL.createObjectURL(blob)); } catch (e) { /* */ }
  return path;
}
function xoaAnh(path) {
  if (xemThu) return;
  if (!path || !path.includes('/') || !phien) return;
  sb.storage.from(BUCKET).remove([path]).then(() => {}, () => {});
}
export const photoUrl = (id) => (!id ? '' : tmpUrl.get(id) || (id.includes('/') ? `${SB_URL}/storage/v1/object/public/${BUCKET}/${id}` : ''));
export const photos = (rec) => (rec && Array.isArray(rec.anh) ? rec.anh.filter((a) => photoUrl(a.id)) : []);

// Thay danh sách ảnh của hồ sơ; ảnh bị bỏ ra được xóa khỏi máy chủ (nếu là ảnh mình tải lên)
export function setPhotos(id, list) {
  if (chanGhi()) return;
  const rec = get(id);
  if (!rec) return;
  kiem('edit', rec);
  const moi = new Set(list.map((a) => a.id));
  (rec.anh || []).forEach((a) => { if (!moi.has(a.id) && phien && a.id.startsWith(phien.user.id + '/')) xoaAnh(a.id); });
  rec.anh = list.map(({ id: i, chu_thich, luc, truoc, sau }) => ({ id: i, chu_thich: chu_thich || '', luc, truoc, sau }));
  rec.anh_luc = new Date().toISOString();
  xepHang(() => ghi(rec)); emit();
}
export async function gcPhotos() {}
