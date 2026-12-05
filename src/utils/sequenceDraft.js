export const sequenceDraftKey = (userId, sequenceId) => userId
  ? `high-custom:sequence-draft:v1:${userId}:${sequenceId || "new"}` : null;
export function readSequenceDraft(key) {
  try {
    const value = key && JSON.parse(sessionStorage.getItem(key));
    return value?.version === 1 && value.form && typeof value.content === "string" ? value : null;
  } catch { return null; }
}
export function writeSequenceDraft(key, draft) {
  if (key) sessionStorage.setItem(key, JSON.stringify({ ...draft, version: 1 }));
}
export function clearSequenceDraft(key) {
  try { if (key) sessionStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
}
