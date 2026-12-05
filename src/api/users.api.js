import { request } from "./client";
export const usersApi = {
  list: () => request("/admin/users"),
  create: (body) =>
    request("/admin/users", {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  update: (id, body) =>
    request(`/admin/users/${id}`, {
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  remove: (id) => request(`/admin/users/${id}`, { method: "DELETE" }),
};
