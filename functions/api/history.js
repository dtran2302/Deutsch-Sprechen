// Lưu & đọc lịch sử học trên Cloudflare KV (biến liên kết tên HISTORY)

export async function onRequestGet({ env }) {
  if (!env.HISTORY) return noKV();
  const [state, audio] = await Promise.all([
    env.HISTORY.get("state", "json"),
    env.HISTORY.get("audio", "json"),
  ]);
  return Response.json({ state, audio });
}

export async function onRequestPut({ request, env }) {
  if (!env.HISTORY) return noKV();
  const part = new URL(request.url).searchParams.get("part") === "audio" ? "audio" : "state";
  const body = await request.text();

  // Giới hạn kích thước (KV cho tối đa 25 MB mỗi mục)
  if (body.length > 20 * 1024 * 1024) {
    return Response.json({ error: "Dữ liệu quá lớn" }, { status: 413 });
  }
  try {
    JSON.parse(body);
  } catch {
    return Response.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  await env.HISTORY.put(part, body);
  return Response.json({ ok: true });
}

function noKV() {
  return Response.json(
    { error: "Chưa liên kết KV tên HISTORY trong Cloudflare" },
    { status: 500 }
  );
}
