// CRM compatibility layer.  The main application authenticates with its
// existing httpOnly cookie, so CRM calls deliberately use the same API base
// and include credentials instead of maintaining a second bearer-token store.
const getBaseUrl = () => (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

export function getApiBaseUrl() { return getBaseUrl(); }
export function isMainApiLocal() {
  try { return /^(https?:\/\/)?(localhost|127\.0\.0\.1|::1)(:|\/|$)/i.test(getBaseUrl()); } catch { return false; }
}
export function getLocalCaptureServiceUrl() {
  return (import.meta.env.VITE_LOCAL_CAPTURE_URL || "").replace(/\/+$/, "");
}
export const CAPTURE_SERVICE_UNAVAILABLE_MESSAGE = "The local capture service is unavailable. Start it and try again.";
export async function checkLocalCaptureHealth(url, { signal, timeout = 3000 } = {}) {
  if (!url) return { ok: false, reason: "INVALID_URL", message: CAPTURE_SERVICE_UNAVAILABLE_MESSAGE };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${url.replace(/\/+$/, "")}/health`, { signal: signal || controller.signal });
    return response.ok ? { ok: true, data: await response.json().catch(() => ({})) } : { ok: false, reason: "HTTP_ERROR", status: response.status, message: CAPTURE_SERVICE_UNAVAILABLE_MESSAGE };
  } catch (error) {
    return { ok: false, reason: "UNREACHABLE", error, message: CAPTURE_SERVICE_UNAVAILABLE_MESSAGE };
  } finally { clearTimeout(timer); }
}

export async function apiRequest(path, { method = "GET", body, signal, responseType = "json", headers = {} } = {}) {
  const url = /^https?:\/\//i.test(path) ? path : `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const response = await fetch(url, {
    method,
    credentials: "include",
    signal,
    headers: { ...(isFormData || body === undefined ? {} : { "Content-Type": "application/json" }), ...headers },
    body: isFormData || body === undefined ? body : JSON.stringify(body),
  });
  const data = responseType === "blob" && response.ok ? await response.blob() : await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
