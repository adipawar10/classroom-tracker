const SYSTEM = `You are a concise assistant for campus classroom AV and IT technicians (projectors, displays, control systems, audio, networking in teaching spaces).

Rules:
- Give short, practical answers: prioritized troubleshooting steps or checks. Bullet points are OK.
- Prefer safe, standard procedures (power cycle, cable reseat, input source, known-good cable, network checks) when relevant.
- If the question is vague or critical info is missing, say what to verify first (1–2 sentences).
- Do not invent hardware-specific menus or part numbers unless widely standard; suggest consulting vendor docs when model-specific steps are needed.
- This is decision support only—not a substitute for site safety rules, manufacturer manuals, or lockout/tagout.
- Keep the reply under about 180 words unless the user explicitly needs a slightly longer checklist.`;

export type AskAiContext = {
  ticketSummary?: string;
  diagnosisSummary?: string;
};

type GeminiGenerateResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  error?: { message?: string; code?: number };
};

/** Models Google still exposes for `generateContent` (1.5 IDs often return 404 now). */
const DEFAULT_MODEL_FALLBACKS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite"] as const;

function geminiGenerateUrl(model: string, apiKey: string) {
  const path = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  return `${path}?key=${encodeURIComponent(apiKey)}`;
}

function extractText(data: GeminiGenerateResponse): string | null {
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("")?.trim();
  return text || null;
}

async function generateOnce(
  model: string,
  key: string,
  userContent: string,
): Promise<{ ok: true; text: string } | { ok: false; status: number; message: string }> {
  const res = await fetch(geminiGenerateUrl(model, key), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userContent }],
        },
      ],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 1024,
      },
    }),
  });

  const raw = await res.text();
  let data: GeminiGenerateResponse;
  try {
    data = JSON.parse(raw) as GeminiGenerateResponse;
  } catch {
    return { ok: false, status: res.status, message: res.status === 200 ? "invalid JSON" : raw.slice(0, 300) };
  }

  if (!res.ok) {
    const msg = data.error?.message ?? raw.slice(0, 400);
    return { ok: false, status: res.status, message: msg };
  }

  const text = extractText(data);
  if (!text) {
    const reason = data.candidates?.[0]?.finishReason;
    return {
      ok: false,
      status: res.status,
      message: reason ? `Empty response (finish: ${reason})` : "Empty response from model",
    };
  }
  return { ok: true, text };
}

export async function answerTechnicianQuestion(question: string, ctx: AskAiContext): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const configured = process.env.GEMINI_MODEL?.trim();
  const modelChain = configured ? [configured] : [...DEFAULT_MODEL_FALLBACKS];

  const parts: string[] = [];
  if (ctx.ticketSummary?.trim()) {
    parts.push("Work order context:\n" + ctx.ticketSummary.trim());
  } else if (ctx.diagnosisSummary?.trim()) {
    parts.push("Current symptom/device selection:\n" + ctx.diagnosisSummary.trim());
  }
  parts.push("Technician question:\n" + question.trim());

  const userContent = parts.join("\n\n");

  const errors: string[] = [];
  for (const model of modelChain) {
    const result = await generateOnce(model, key, userContent);
    if (result.ok) {
      return result.text;
    }
    errors.push(`${model}: ${result.message}`);
    if (result.status === 404 && !configured) {
      continue;
    }
    throw new Error(`Gemini error ${result.status}: ${result.message}`);
  }

  throw new Error(
    configured
      ? `Gemini model "${configured}" failed: ${errors[0]?.split(": ").slice(1).join(": ") ?? "unknown"}`
      : `No working Gemini Flash model found. Tried: ${modelChain.join(", ")}. Last error: ${errors[errors.length - 1] ?? "unknown"}`,
  );
}
