// Compatibility helpers for the imported CRM pages. The primary app owns
// authentication through its cookie session; this module never creates a
// competing login session or clears the main session on CRM-only actions.
import { apiRequest } from "../../lib/api";

const cacheKey = "hcj-crm-session-cache";
export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(cacheKey) || "null"); } catch { return null; }
}
export function setSessionUser(user) {
  if (!user) return null;
  const session = { user, email: user.email || "", name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || user.username || "" };
  try { sessionStorage.setItem(cacheKey, JSON.stringify(session)); } catch { /* Storage is optional. */ }
  return session;
}
export async function getSessionUser() {
  const result = await apiRequest("/user/profile");
  return setSessionUser(result?.user || result?.data || result);
}
export function signOut() {
  try { sessionStorage.removeItem(cacheKey); } catch { /* Storage is optional. */ }
}
export function updateSessionUser(user) { return setSessionUser({ ...(getSession()?.user || {}), ...user }); }
