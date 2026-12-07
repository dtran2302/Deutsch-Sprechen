// Các model được phép dùng
const ALLOWED_MODELS = ["gemini-2.5-flash"];

export async function onRequestPost({ request, env }) {
  const model = new URL(request.url).searchParams.get("model");
  if (!ALLOWED_MODELS.includes(model)) {
    return new Response("Model not allowed", { status: 400 });
  }
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: await request.text(),
    }
  );
  return new Response(res.body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
