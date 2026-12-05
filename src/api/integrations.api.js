import { request } from "./client";

const withReturnUrl = (path, returnUrl) =>
  returnUrl ? `${path}?returnUrl=${encodeURIComponent(returnUrl)}` : path;

export const integrationsApi = {
  getSheetsStatus: () => request("/integrations/sheets/status"),
  connectSheets: () => request("/integrations/sheets/connect"),
  syncSheets: () => request("/integrations/sheets/sync", { method: "POST" }),
  disconnectSheets: () => request("/integrations/sheets/disconnect", { method: "DELETE" }),
  list: () => request("/integrations"),

  getGmailStatus: () => request("/integrations/gmail/status"),
  connectGmail: (returnUrl) =>
    request(withReturnUrl("/integrations/gmail/connect", returnUrl)),
  disconnectGmail: () =>
    request("/integrations/gmail/disconnect", { method: "DELETE" }),

  getZohoStatus: () => request("/integrations/zoho/status"),
  connectZoho: (returnUrl) =>
    request(withReturnUrl("/integrations/zoho/connect", returnUrl)),
  disconnectZoho: () =>
    request("/integrations/zoho/disconnect", { method: "DELETE" }),

  getYahooStatus: () => request("/integrations/yahoo/status"),
  connectYahoo: body => request("/integrations/yahoo/connect", { method: "POST", body: JSON.stringify(body) }),
  disconnectYahoo: () => request("/integrations/yahoo/disconnect", { method: "DELETE" }),

  getGoDaddyStatus: () => request("/integrations/godaddy/status"),
  connectGoDaddy: (body) =>
    request("/integrations/godaddy/connect", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  disconnectGoDaddy: () =>
    request("/integrations/godaddy/disconnect", { method: "DELETE" }),
};
