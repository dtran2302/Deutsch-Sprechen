const MODEL = "gemini-2.5-flash"; // đổi thành model bạn đang dùng
const SYSTEM_PROMPT =
  "Du bist ein freundlicher Deutschlehrer. Sprich nur einfaches Deutsch (A1–A2), kurze Sätze. Korrigiere Fehler kurz und stelle dann eine Frage zurück.";

export async function onRequestPost({ request, env }) {
  const { messages } = await request.json();
  if (!Array.isArray(messages) || messages.length > 20) {
    return new Response("Bad request", { status: 400 });
  }
  const contents = messages.map((m) => ({
    role: m.role === "user" ? "user" : "model",
    parts: [{ text: String(m.text).slice(0, 500) }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents }),
    }
  );
  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return Response.json({ reply }, { status: res.ok ? 200 : 502 });
}
