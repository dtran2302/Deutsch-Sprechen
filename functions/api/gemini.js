// Đổi tên model ở đây nếu muốn (xem tên trên openrouter.ai/models)
const MODEL_MAP = {
      "gemini-2.5-flash": "google/gemini-3.1-flash-lite",
};

export async function onRequestPost({ request, env }) {
  const key = (env.OPENROUTER_API_KEY || env.GEMINI_API_KEY || "").trim();
  if (!key) return json({ error: { message: "Cloudflare chua co API key" } }, 500);

  const model = MODEL_MAP[new URL(request.url).searchParams.get("model")];
  if (!model) return json({ error: { message: "Model not allowed" } }, 400);

  const g = await request.json(); // yêu cầu kiểu Gemini từ app

  // Chuyển sang định dạng OpenRouter
  const messages = [];
  const sys = (g.systemInstruction?.parts || []).map((p) => p.text).join("\n");
  if (sys) messages.push({ role: "system", content: sys });

  for (const c of g.contents || []) {
    const content = (c.parts || []).map((p) => {
      if (p.text !== undefined) return { type: "text", text: p.text };
      if (p.inlineData) {
        const format = (p.inlineData.mimeType || "audio/wav").split("/")[1].split(";")[0];
        return { type: "input_audio", input_audio: { data: p.inlineData.data, format } };
      }
      return null;
    }).filter(Boolean);
    messages.push({ role: c.role === "model" ? "assistant" : "user", content });
  }

  const wantJson = g.generationConfig?.responseMimeType === "application/json";
  const body = { model, messages };
  if (wantJson) body.response_format = { type: "json_object" };

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return json(data, res.status);

  let text = data.choices?.[0]?.message?.content || "";
  if (wantJson) text = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();

  // Trả về đúng định dạng Gemini để app không cần sửa
  return json({ candidates: [{ content: { parts: [{ text }] } }] });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
