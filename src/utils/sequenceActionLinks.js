export function readSequenceActionLinks() {
  try {
    const groups = JSON.parse(localStorage.getItem('high-custom-social-links'));
    if (!groups || typeof groups !== 'object' || Array.isArray(groups)) return [];
    const links = new Map();
    for (const items of Object.values(groups)) {
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!item || item.enabled === false || typeof item.url !== 'string') continue;
        try {
          const url = new URL(item.url.trim());
          if (!['https:', 'http:'].includes(url.protocol)) continue;
          if (!links.has(url.href)) links.set(url.href, {
            url: url.href,
            name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : url.hostname,
          });
        } catch { /* Ignore incomplete saved links. */ }
      }
    }
    return [...links.values()];
  } catch { return []; }
}
export function normalizeSequenceActionLinks(items = []) {
  const links = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || item.enabled === false) continue;
    try {
      const url = new URL(String(item.url || "").trim());
      if (!["http:", "https:"].includes(url.protocol)) continue;
      const name = String(item.name || item.label || item.platform_name || url.hostname).trim();
      if (!links.has(url.href)) links.set(url.href, { ...item, name, url: url.href });
    } catch { /* Do not turn blank/relative URLs into editor-page links. */ }
  }
  return [...links.values()];
}
