// Đăng nhập bằng tên đăng nhập cho tài khoản đã gắn email thật.
// Tài khoản chưa gắn email đăng nhập thẳng từ trình duyệt (tên@miền nội bộ), không qua hàm này.
// Hàm tra email của tên đăng nhập ở phía máy chủ rồi đăng nhập với Supabase Auth bằng mật khẩu người dùng gõ.
// Không trả email ra ngoài, không lưu mật khẩu, mọi lỗi đều trả cùng một câu.
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const MIEN_NOI_BO = "@huynhnam2k8-commits.github.io";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const tra = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const sai = () => tra(401, { error: "sai_thong_tin" });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return tra(405, { error: "method" });
  let ten = "", matKhau = "";
  try {
    const b = await req.json();
    ten = String(b?.ten ?? "").trim().toLowerCase();
    matKhau = String(b?.mat_khau ?? "");
  } catch { return sai(); }
  if (!/^[a-z0-9][a-z0-9._-]{2,40}$/.test(ten) || !matKhau || matKhau.length > 200) return sai();

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: tk } = await admin.from("tai_khoan").select("user_id").eq("ten_dang_nhap", ten).maybeSingle();
  if (!tk) return sai();
  const { data: u } = await admin.auth.admin.getUserById(tk.user_id);
  const email = u?.user?.email;
  // Chưa gắn email thật thì trình duyệt đã thử đúng địa chỉ nội bộ rồi; không thử lại.
  if (!email || email.toLowerCase().endsWith(MIEN_NOI_BO)) return sai();

  const khoa = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: khoa, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: matKhau }),
  });
  if (!r.ok) return sai();
  const j = await r.json();
  return tra(200, { access_token: j.access_token, refresh_token: j.refresh_token });
});
