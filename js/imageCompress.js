// Nén ảnh ngay trên trình duyệt trước khi lưu: giữ đúng chiều xoay, hạ cạnh dài
// xuống tối đa 720px, xuất WebP (hoặc JPEG nếu máy không hỗ trợ) và giảm dần chất
// lượng tới khi ảnh nhẹ hơn khoảng 75 KB. Vẽ lại qua canvas nên thông tin EXIF bị bỏ.

export const GIOI_HAN_KB = 75;
const CANH_DAI = [720, 540];
const CHAT_LUONG = [0.55, 0.48, 0.4, 0.34];

export class LoiAnh extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const laHeic = (f) => /hei[cf]/i.test(f.type) || /\.(heic|heif)$/i.test(f.name || '');

async function giaiMa(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* thử cách khác */ }
    try { return await createImageBitmap(file); } catch (e) { /* thử cách khác */ }
  }
  // Dự phòng: thẻ <img> (trình duyệt hiện nay tự xoay theo EXIF khi vẽ ảnh)
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error('decode'));
      img.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function veLai(src, canhDai) {
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  const tiLe = Math.min(1, canhDai / Math.max(w0, h0)); // không phóng to ảnh nhỏ
  const w = Math.max(1, Math.round(w0 * tiLe)), h = Math.max(1, Math.round(h0 * tiLe));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; // ảnh PNG trong suốt khi xuất JPEG không bị nền đen
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

const xuat = (c, type, q) => new Promise((res) => c.toBlob(res, type, q));

let kieuXuat = null; // 'image/webp' hoặc 'image/jpeg', dò một lần
async function chonKieu(c) {
  if (kieuXuat) return kieuXuat;
  const thu = await xuat(c, 'image/webp', 0.5);
  kieuXuat = thu && thu.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  return kieuXuat;
}

// Trả về { blob, w, h, truoc, sau } với truoc, sau tính bằng byte
export async function nenAnh(file) {
  if (!file) throw new LoiAnh('empty', 'Chưa chọn ảnh.');
  if (laHeic(file)) {
    // Safari trên iPhone đọc được HEIC; trình duyệt khác thường không. Cứ thử, lỗi thì báo rõ.
  } else if (file.type && !file.type.startsWith('image/')) {
    throw new LoiAnh('type', 'Chỉ nhận tệp ảnh (JPG, PNG, WebP).');
  }
  let src;
  try { src = await giaiMa(file); } catch (e) {
    throw laHeic(file)
      ? new LoiAnh('heic', 'Máy này chưa đọc được ảnh HEIC. Hãy chụp bằng nút "Chụp ảnh" hoặc chọn ảnh JPG.')
      : new LoiAnh('decode', 'Không đọc được ảnh này, hãy thử ảnh khác.');
  }
  const gioiHan = GIOI_HAN_KB * 1000;
  let tot = null;
  for (const canh of CANH_DAI) {
    const c = veLai(src, canh);
    const type = await chonKieu(c);
    for (const q of CHAT_LUONG) {
      const b = await xuat(c, type, q);
      if (!b) continue;
      if (!tot || b.size < tot.blob.size) tot = { blob: b, w: c.width, h: c.height };
      if (b.size <= gioiHan) break;
    }
    if (tot && tot.blob.size <= gioiHan) break;
  }
  if (src.close) src.close();
  if (!tot) throw new LoiAnh('encode', 'Không nén được ảnh này, hãy thử ảnh khác.');
  return { ...tot, truoc: file.size, sau: tot.blob.size };
}

export function dungLuong(byte) {
  if (byte >= 1e6) return (byte / 1e6).toFixed(1).replace('.', ',') + ' MB';
  return Math.max(1, Math.round(byte / 1000)) + ' KB';
}
