const brands = {
  "instagram.com": "Instagram", "facebook.com": "Facebook", "fb.com": "Facebook",
  "wa.me": "WhatsApp", "whatsapp.com": "WhatsApp", "youtube.com": "YouTube", "youtu.be": "YouTube",
  "linkedin.com": "LinkedIn", "x.com": "X / Twitter", "twitter.com": "X / Twitter",
  "tiktok.com": "TikTok", "pinterest.com": "Pinterest", "snapchat.com": "Snapchat",
  "spotify.com": "Spotify", "canva.com": "Canva", "justdial.com": "Justdial",
  "amazon.com": "Amazon", "amazon.in": "Amazon", "shopify.com": "Shopify", "myshopify.com": "Shopify",
  "etsy.com": "Etsy", "flipkart.com": "Flipkart", "meesho.com": "Meesho",
  "paypal.com": "PayPal", "paypal.me": "PayPal", "razorpay.com": "Razorpay", "rzp.io": "Razorpay",
  "stripe.com": "Stripe", "phonepe.com": "PhonePe", "phon.pe": "PhonePe", "pay.google.com": "Google Pay",
  "github.com": "GitHub", "gitlab.com": "GitLab", "notion.so": "Notion", "notion.site": "Notion",
  "discord.com": "Discord", "discord.gg": "Discord", "figma.com": "Figma", "t.me": "Telegram", "telegram.org": "Telegram",
};

export function normalizeLinkUrl(value = "") {
  const text = value.trim();
  return text && !/^[a-z][a-z\d+.-]*:/i.test(text) ? `https://${text}` : text;
}

export function detectLinkName(value = "") {
  try {
    const url = new URL(normalizeLinkUrl(value));
    if (!["https:", "http:"].includes(url.protocol) || !url.hostname.includes(".")) return "";
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const brand = Object.entries(brands).find(([domain]) => host === domain || host.endsWith(`.${domain}`));
    if (brand) return brand[1];
    // Unknown sites keep their domain, avoiding guesses about their business name.
    return host;
  } catch { return ""; }
}
