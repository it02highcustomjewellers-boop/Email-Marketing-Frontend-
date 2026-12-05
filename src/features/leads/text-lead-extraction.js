export const SUPPORTED_FORMATS = ["auto", "paragraph", "labeled", "csv", "tsv", "json"];
export function validateTextLeadInput(input) {
  const value = String(input || "").trim();
  return value ? { valid: true, value } : { valid: false, message: "Enter text to extract." };
}
export function buildTextExtractionPayload(text, format, options = {}) {
  return { text, content: text, format, ...options };
}
export function parseExtractionResult(result, error) {
  if (error) return { leads: [], error: error.message || "Extraction failed." };
  const data = result?.data || result || {};
  return { leads: data.leads || data.results || data.extractedLeads || [], message: data.message || "" };
}
export function formatExtractionSummary(result) {
  const count = result?.leads?.length || 0;
  return count ? `${count} lead${count === 1 ? "" : "s"} extracted.` : (result?.message || "No leads were extracted.");
}
