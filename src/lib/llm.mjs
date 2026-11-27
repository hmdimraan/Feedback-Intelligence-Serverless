const SYSTEM_PROMPT = `You analyze customer feedback.
Return only a valid JSON object with these keys:
sentiment: one of "positive", "negative", "mixed", "neutral"
summary: a concise summary of the feedback (max 500 characters)
topics: an array of 1 to 8 short topic labels
Do not invent facts. If the feedback is ambiguous, use neutral sentiment.`;

export function parseAnalysis(content) {
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("LLM returned invalid JSON.");
  }

  const allowed = new Set(["positive", "negative", "mixed", "neutral"]);
  if (!parsed || typeof parsed !== "object" || !allowed.has(parsed.sentiment)) {
    throw new Error("LLM response contains an invalid sentiment.");
  }
  if (typeof parsed.summary !== "string" || parsed.summary.length > 500) {
    throw new Error("LLM response contains an invalid summary.");
  }
  if (
    !Array.isArray(parsed.topics) ||
    parsed.topics.length < 1 ||
    parsed.topics.length > 8 ||
    parsed.topics.some((topic) => typeof topic !== "string" || topic.length > 80)
  ) {
    throw new Error("LLM response contains invalid topics.");
  }

  return {
    sentiment: parsed.sentiment,
    summary: parsed.summary,
    topics: parsed.topics
  };
}

export async function analyzeFeedback(feedbackText, {
  apiKey = process.env.LLM_API_KEY,
  baseUrl = process.env.LLM_BASE_URL || "https://api.openai.com/v1",
  model = process.env.LLM_MODEL || "gpt-4o-mini"
} = {}) {
  if (!apiKey) throw new Error("LLM_API_KEY is not configured.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: feedbackText }
        ]
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`LLM API request failed (${response.status}): ${detail.slice(0, 300)}`);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      throw new Error("LLM API response did not contain message content.");
    }
    return parseAnalysis(content);
  } finally {
    clearTimeout(timeout);
  }
}
