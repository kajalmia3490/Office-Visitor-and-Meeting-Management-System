type ValidationDetail = {
  path?: string;
  message?: string;
  location?: string;
};

export function getApiErrorMessage(
  body: unknown,
  fallback = "Request failed",
): string {
  if (!body || typeof body !== "object") return fallback;

  const record = body as {
    message?: string;
    error?: { details?: ValidationDetail[] };
    details?: ValidationDetail[];
  };

  const details = record.error?.details ?? record.details;
  if (Array.isArray(details) && details.length > 0) {
    return details
      .map((detail) => {
        const path = [detail.location, detail.path].filter(Boolean).join(".");
        return path ? `${path}: ${detail.message}` : String(detail.message ?? "");
      })
      .filter(Boolean)
      .join(" · ");
  }

  return typeof record.message === "string" && record.message.trim()
    ? record.message
    : fallback;
}