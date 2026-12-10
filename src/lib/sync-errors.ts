/** Only explicit business-rule rejections stop automatic retries. Unknown errors remain retryable. */
export function syncErrorKind(error: unknown): "rejected" | "session" | "retry" {
  const message = error instanceof Error ? error.message : String(error);
  if (/unauthorized|authorization header|jwt expired|not authenticated|please sign in/i.test(message)) return "session";
  if (/insufficient balance|withdrawal currently unavailable|cashout unavailable|invalid (amount|funding|transaction|request)|amount must|unsupported (coin|transaction)|minimum withdrawal/i.test(message)) return "rejected";
  return "retry";
}