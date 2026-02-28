import type { AnalysisRequest } from "@/types";

const VALID_ROLES = ["korean", "foreigner"] as const;
const MAX_CHAT_LENGTH = 100_000;

export function validateAnalysisRequest(
  body: unknown,
): { valid: true; data: AnalysisRequest } | { valid: false; error: string } {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "Invalid request body" };
  }

  const b = body as Record<string, unknown>;

  // chatLog
  if (typeof b.chatLog !== "string" || b.chatLog.trim().length === 0) {
    return { valid: false, error: "chatLog is required" };
  }
  if (b.chatLog.length > MAX_CHAT_LENGTH) {
    return {
      valid: false,
      error: `chatLog exceeds max length of ${MAX_CHAT_LENGTH}`,
    };
  }

  // locale
  if (b.locale !== "ko" && b.locale !== "en") {
    return { valid: false, error: "Invalid locale" };
  }

  // profiles
  for (const key of ["userProfile", "partnerProfile"] as const) {
    const profile = b[key];
    if (!profile || typeof profile !== "object") {
      return { valid: false, error: `${key} is required` };
    }
    const p = profile as Record<string, unknown>;
    if (!VALID_ROLES.includes(p.role as (typeof VALID_ROLES)[number])) {
      return { valid: false, error: `${key}.role is invalid` };
    }
    if (p.role === "foreigner" && typeof p.country !== "string") {
      return { valid: false, error: `${key}.country is required for foreigners` };
    }
  }

  return { valid: true, data: b as unknown as AnalysisRequest };
}
