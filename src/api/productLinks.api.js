import { request } from "./client";

export const productLinksApi = {
  list: () => request("/product-links"),
  fetch: (url) => request("/product-links/fetch", { method: "POST", body: JSON.stringify({ url }) }),
  create: (product) => request("/product-links", { method: "POST", body: JSON.stringify(product) }),
  update: (id, product) => request(`/product-links/${id}`, { method: "PATCH", body: JSON.stringify(product) }),
  pushToSequence: (id, body) => request(`/product-links/${id}/push-to-sequence`, { method: "POST", body: JSON.stringify(body) }),
  remove: (id) => request(`/product-links/${id}`, { method: "DELETE" }),
};
