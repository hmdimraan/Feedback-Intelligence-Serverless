export function validateFeedback(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const customerId =
    typeof input.customerId === "string" ? input.customerId.trim() : "";
  const feedbackText = typeof input.text === "string" ? input.text.trim() : "";
  const source =
    input.source === undefined
      ? "unspecified"
      : typeof input.source === "string"
        ? input.source.trim()
        : null;

  if (!customerId || customerId.length > 100) {
    return { ok: false, error: "customerId is required and must be at most 100 characters." };
  }
  if (!feedbackText || feedbackText.length > 5000) {
    return { ok: false, error: "text is required and must be at most 5000 characters." };
  }
  if (source === null || source.length > 100) {
    return { ok: false, error: "source must be a string of at most 100 characters." };
  }

  return {
    ok: true,
    value: { customerId, text: feedbackText, source: source || "unspecified" }
  };
}
