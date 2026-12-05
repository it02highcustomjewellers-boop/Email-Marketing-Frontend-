const DEFAULT_WHATSAPP_MESSAGE = "Hi High Custom Jewellers, I received your email and would like to know more about your diamond jewellery collection, pricing, and customization options.";

function sequenceWhatsappUrl(value, subject = "") {
  if (!value) return value;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || !["wa.me", "api.whatsapp.com", "web.whatsapp.com", "www.whatsapp.com", "whatsapp.com"].includes(url.hostname)) return value;
    const title = String(subject || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    url.searchParams.set("text", DEFAULT_WHATSAPP_MESSAGE + (title ? "\n\nRegarding your email: " + title : ""));
    return url.toString();
  } catch { return value; }
}

export { sequenceWhatsappUrl, DEFAULT_WHATSAPP_MESSAGE };
