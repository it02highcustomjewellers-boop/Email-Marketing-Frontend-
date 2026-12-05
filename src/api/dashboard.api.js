import { request } from "./client";
export const dashboardApi = {
  summary: (params = "") => request(`/admin/dashboard${params}`),
  activities: (params = "") => request(`/admin/dashboard?activityLimit=500${params ? `&${params}` : ""}`),
};
