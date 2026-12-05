import { request } from "./client";

export const socialLinksApi = {
  list: () => request("/social-links"),
  pushToUsers: (category, linkIds) => request("/social-links/push-to-users", { method: "POST", body: JSON.stringify({ category, linkIds }) }),
  create: (body) => request("/social-links", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/social-links/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  remove: (id) => request(`/social-links/${id}`, { method: "DELETE" }),
  generateQr: (linkIds) => request("/social-links/generate-qr", { method: "POST", body: JSON.stringify({ linkIds }) }),
  listQr: () => request("/social-links/qr"),
  removeQr: (id) => request(`/social-links/${id}/qr`, { method: "DELETE" }),
};

export const businessLinksApi = {
  get: (businessType = "") => request(`/business-link-settings${businessType ? `?businessType=${encodeURIComponent(businessType)}` : ""}`),
  save: (body) => request("/business-link-settings", { method: "PUT", body: JSON.stringify(body) }),
  setLogoPreference: (logoEnabled) => request("/business-link-settings/logo-preference", { method: "PUT", body: JSON.stringify({ logoEnabled }) }),
  uploadLogo: (file, businessType = "") => { const body = new FormData(); body.append("brandLogo", file); body.append("businessType", businessType); return request("/business-link-settings/logo", { method: "POST", body }); },
};

export const businessTypesApi = {
  list: () => request("/business-types"),
  create: (name) => request("/business-types", { method: "POST", body: JSON.stringify({ name }) }),
  update: (id, name) => request(`/business-types/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  remove: (id) => request(`/business-types/${id}`, { method: "DELETE" }),
};
