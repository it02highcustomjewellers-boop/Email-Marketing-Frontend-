const KEY = 'high-custom-sequence-defaults';
const normalize = (value) => value.trim().toLowerCase();
export function readBusinessCard() {
  try { return JSON.parse(localStorage.getItem('high-custom-business-card')) || {}; } catch { return {}; }
}
export function readDefaultsRegistry() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { types: {} }; } catch { return { types: {} }; }
}
export function saveBusinessDefaults(card) {
  const registry = readDefaultsRegistry();
  registry.types ||= {};
  if (card.businessType.length) {
    card.businessType.forEach((type) => { registry.types[normalize(type)] = { ...card, businessType: [type] }; });
  } else registry.global = card;
  localStorage.setItem(KEY, JSON.stringify(registry));
  localStorage.setItem('high-custom-business-card', JSON.stringify(card));
}
export function resolveBusinessDefaults(type) {
  const registry = readDefaultsRegistry();
  const legacy = readBusinessCard();
  const legacyTypes = Array.isArray(legacy.businessType) ? legacy.businessType : [];
  const card = registry.types?.[normalize(type)] || registry.global ||
    ((!legacyTypes.length || legacyTypes.some((item) => normalize(item) === normalize(type))) ? legacy : {});
  return { logo: typeof card.logo === 'string' ? card.logo : '', whatsapp: typeof card.whatsapp === 'string' ? card.whatsapp : '', actionLinks: Array.isArray(card.actionLinks) ? card.actionLinks : [] };
}
export function savedBusinessTypes() {
  const registry = readDefaultsRegistry();
  return [...new Set([...(readBusinessCard().businessTypes || []), ...(readBusinessCard().businessType || []), ...Object.values(registry.types || {}).flatMap((card) => card.businessType || [])])];
}
