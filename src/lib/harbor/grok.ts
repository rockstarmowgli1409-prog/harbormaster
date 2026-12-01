import { createServerFn } from "@tanstack/react-start";

const MODEL = "grok-4.5";

type ChatResult = { ok: true; text: string } | { ok: false; error: string };

async function chat(system: string, user: string, maxTokens: number): Promise<ChatResult> {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return { ok: false, error: "AI is not available in this environment" };
  let res: Response;
  try {
    res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user.slice(0, 8000) },
        ],
      }),
    });
  } catch {
    return { ok: false, error: "Could not reach the model" };
  }
  if (!res.ok) return { ok: false, error: `Model request failed (${res.status})` };
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) return { ok: false, error: "The model returned an empty reply" };
  return { ok: true, text };
}

type Passage = { id: string; doc: string; section: string; text: string };

export const answerFromPassages = createServerFn({ method: "POST" })
  .validator((input: { question: string; passages: Passage[] }) => {
    const question = String(input?.question ?? "").trim().slice(0, 500);
    if (!question) throw new Error("Ask a question first");
    const passages = (Array.isArray(input?.passages) ? input.passages : []).slice(0, 4).map((p) => ({
      id: String(p.id).slice(0, 80),
      doc: String(p.doc).slice(0, 120),
      section: String(p.section).slice(0, 160),
      text: String(p.text).slice(0, 700),
    }));
    if (passages.length === 0) throw new Error("Nothing was retrieved");
    return { question, passages };
  })
  .handler(async ({ data }) => {
    const packed = data.passages
      .map((p) => `[${p.id}] ${p.doc} — ${p.section}\n${p.text}`)
      .join("\n\n");
    return chat(
      "You answer from the passages only. If they do not contain the answer, say so. Cite passage ids in square brackets. Do not invent rates, dates, or box numbers. Four sentences at most.",
      `Question: ${data.question}\n\nPassages:\n${packed}`,
      320,
    );
  });

export const writeRadioMemo = createServerFn({ method: "POST" })
  .validator((input: { recommendation: string; memo: string; checks: string }) => ({
    recommendation: String(input?.recommendation ?? "").slice(0, 200),
    memo: String(input?.memo ?? "").slice(0, 1200),
    checks: String(input?.checks ?? "").slice(0, 1200),
  }))
  .handler(async ({ data }) => {
    return chat(
      "You write the radio call a duty manager reads aloud. Keep the recommendation exactly. Do not add facts that are not in the notes. Four sentences at most. Plain speech, no bullets.",
      `Recommendation, do not change it: ${data.recommendation}\n\nNotes:\n${data.memo}\n\nChecks:\n${data.checks}`,
      280,
    );
  });

export const chooseBrowserAction = createServerFn({ method: "POST" })
  .validator((input: { goal: string; observation: string; history: string }) => ({
    goal: String(input?.goal ?? "").slice(0, 400),
    observation: String(input?.observation ?? "").slice(0, 3500),
    history: String(input?.history ?? "").slice(0, 2000),
  }))
  .handler(async ({ data }) => {
    return chat(
      `You drive a small terminal website one action at a time. Reply with one JSON object and nothing else.
{"action":"click","label":"exact link label"}
{"action":"fill","field":"container","value":"BOXID"}
{"action":"submit"}
{"action":"read"}
{"action":"back"}
{"action":"finish","answer":"short answer"}
Only click labels listed under Links. Read a page before finish. Every number in the answer must already appear in a page you read. If the page says 503, click Try again. Do not invent a yard row or a rate.`,
      `Goal: ${data.goal}\n\nHistory:\n${data.history || "(none)"}\n\n${data.observation}`,
      160,
    );
  });
