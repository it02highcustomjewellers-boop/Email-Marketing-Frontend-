import { request } from "./client";
export const leadsApi = {
  reviewImport: (file) => { const body = new FormData(); body.append("file", file); return request("/leads/import-excel?preview=true", { method: "POST", body }); },
  list: (params = "") => request(`/admin/leads${params}`),
  listMine: (params = "") => request(`/leads/get-leads${params}`),
  create: (body) =>
    request("/leads/create-lead", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  remove: (id) => request(`/leads/delete-lead/${id}`, { method: "DELETE" }),
  removeAdmin: (id) => request(`/admin/leads/${id}`, { method: "DELETE" }),
  update: (id, body) => request(`/leads/update-lead/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  updateAdmin: (id, body) => request(`/admin/leads/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  importExcel: (file) => { const body = new FormData(); body.append("file", file); return request("/leads/import-excel", { method: "POST", body }); },
};
export const interestedLeadsApi = {
  list: (params = "") => request(`/admin/interested-leads${params}`),
  listMine: (params = "") => request(`/leads/interested-leads${params}`),
  remove: (id) =>
    request(`/admin/interested-leads/${id}`, { method: "DELETE" }),
  removeMine: (id) =>
    request(`/leads/interested-leads/${id}`, { method: "DELETE" }),
};
