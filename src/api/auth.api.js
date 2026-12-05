import { request } from "./client";
export const authApi = {
  register: (body) =>
    request("/user/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) =>
    request("/user/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/user/profile"),
  updateProfile: (body) => request("/user/edit-profile", { method: "PUT", body }),
  logout: () => request("/user/logout", { method: "POST" }),
};
