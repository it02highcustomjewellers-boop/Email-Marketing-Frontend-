import { request } from "./client";
export const trackingApi = {
  report: (params = "") => request(`/admin/tracking-report${params}`),
  personalReport: (params = "") => request(`/email-tracking/report${params}`),
};
