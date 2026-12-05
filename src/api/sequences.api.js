import { request } from "./client";
export const sequencesApi = {
  preflight: (body) => request("/sequence/preflight", { method: "POST", body: JSON.stringify(body) }),
  list: (params = "", options = {}) => request(`/admin/sequences${params}`, options),
  update: (id, body) =>
    request(`/admin/sequences/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  remove: (id) => request(`/admin/sequences/${id}`, { method: "DELETE" }),
  // Personal workspace routes are singular on the backend (`/sequence`).
  // The plural URL is reserved for the separate admin/company-wide API.
  listMine: (params = "", options = {}) => request(`/sequence${params}`, options),
  createMine: (body) =>
    request("/sequence/create-sequence", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateMine: (id, body) =>
    request(`/sequence/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  removeMine: (id) => request(`/sequence/${id}`, { method: "DELETE" }),
};
