// Khoá toàn bộ app bằng mật khẩu (mật khẩu lưu trên Cloudflare: Secret APP_PASSWORD)
const COOKIE = "app_auth";
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function onRequest({ request, env, next }) {
  const password = env.APP_PASSWORD;
  if (!password) {
    return new Response("Chưa đặt APP_PASSWORD trong Cloudflare.", { status: 500 });
  }

  const url = new URL(request.url);
  const token = await sha256("deutsch-sprechen:" + password);

  // Gửi mật khẩu từ trang đăng nhập
  if (url.pathname === "/__login" && request.method === "POST") {
    const form = await request.formData();
    if (form.get("password") === password) {
      return new Response(null, {
        status: 303,
        headers: {
          Location: "/",
          "Set-Cookie": `${COOKIE}=${token}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; Secure; SameSite=Lax`,
        },
      });
    }
    return loginPage("Sai mật khẩu, thử lại nhé.");
  }

  // Đã đăng nhập → cho vào
  const cookies = request.headers.get("Cookie") || "";
  if (cookies.split(/;\s*/).includes(`${COOKIE}=${token}`)) {
    return next();
  }

  // Chưa đăng nhập
  if (url.pathname.startsWith("/api/")) {
    return Response.json({ error: { message: "Chưa đăng nhập" } }, { status: 401 });
  }
  return loginPage();
}

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function loginPage(error = "") {
  const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Đăng nhập</title>
<style>
  body{font-family:system-ui,sans-serif;background:#f0f7f7;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
  form{background:#fff;padding:28px;border-radius:16px;box-shadow:0 2px 12px rgba(0,0,0,.06);width:90%;max-width:340px}
  h1{font-size:18px;margin:0 0 16px;color:#0f766e}
  input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd5e1;border-radius:10px;font-size:16px;margin-bottom:12px}
  button{width:100%;padding:12px;border:0;border-radius:10px;background:#0d9488;color:#fff;font-size:16px;font-weight:600}
  p{color:#e11d48;font-size:14px;margin:0 0 12px}
</style></head>
<body><form method="POST" action="/__login">
  <h1>Deutsch Pflege Trainer</h1>
  ${error ? `<p>${error}</p>` : ""}
  <input type="password" name="password" placeholder="Nhập mật khẩu" autofocus required>
  <button type="submit">Vào app</button>
</form></body></html>`;
  return new Response(html, {
    status: 401,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
