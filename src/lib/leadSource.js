const SOURCE_STORAGE_KEY = "hcj-lead-source-origins-v1";

export const ALL_SOURCE_PLATFORMS = [
  "Google Maps",
  "Facebook",
  "Instagram",
  "LinkedIn",
  "Twitter / X",
  "Yelp",
  "JustDial",
  "BBB",
  "Website URL",
  "Paragraph",
];

/**
 * Check if a lead matches a selected source/social media filter
 */
export function leadMatchesSource(lead, selectedSource) {
  if (!selectedSource || selectedSource === "all" || selectedSource === "") return true;
  const target = String(selectedSource).trim().toLowerCase();

  const rawSource = String(
    lead.data?.Source || lead.data?.["Lead Source"] || lead.source || ""
  ).trim().toLowerCase();
  if (rawSource && rawSource === target) return true;

  const info = extractLeadSourceInfo(lead);
  if (info && info.label && info.label.toLowerCase() === target) return true;
  if (info && info.type) {
    const t = info.type.toLowerCase();
    if (target.includes("instagram") && t === "instagram") return true;
    if (target.includes("facebook") && t === "facebook") return true;
    if (target.includes("linkedin") && t === "linkedin") return true;
    if (target.includes("google") && (t === "google-maps" || t === "google")) return true;
    if (target.includes("twitter") && t === "twitter") return true;
    if (target.includes("yelp") && t === "yelp") return true;
    if (target.includes("justdial") && t === "justdial") return true;
    if (target.includes("bbb") && t === "bbb") return true;
    if (target.includes("paragraph") && t === "paragraph") return true;
    if (target.includes("website") && t === "website") return true;
  }

  const urlBlob = `${lead.data?.Website || ""} ${lead.data?.["Website URL"] || ""} ${lead.data?.["Source URL"] || ""} ${lead.website || ""} ${lead.sourceUrl || ""} ${lead.profile?.listingUrl || ""} ${lead.profile?.website || ""} ${lead.data?.Remarks || ""} ${lead.notes || ""}`.toLowerCase();

  if (target.includes("instagram") && urlBlob.includes("instagram.com")) return true;
  if (target.includes("facebook") && (urlBlob.includes("facebook.com") || urlBlob.includes("fb.com"))) return true;
  if (target.includes("linkedin") && urlBlob.includes("linkedin.com")) return true;
  if (target.includes("google") && (urlBlob.includes("maps.google") || urlBlob.includes("google.com/maps") || urlBlob.includes("goo.gl/maps"))) return true;
  if (target.includes("twitter") && (urlBlob.includes("twitter.com") || urlBlob.includes("x.com"))) return true;
  if (target.includes("yelp") && urlBlob.includes("yelp.com")) return true;
  if (target.includes("justdial") && urlBlob.includes("justdial.com")) return true;
  if (target.includes("bbb") && urlBlob.includes("bbb.org")) return true;
  if (target.includes("paragraph") && (urlBlob.includes("paragraph") || rawSource.includes("paragraph"))) return true;
  if (target.includes("website url") && (lead.data?.Website || lead.website || lead.sourceUrl)) return true;

  return false;
}

/**
 * Persistently save where a lead was added from
 */
export function saveLeadSourceOrigin(leadId, origin) {
  if (!leadId) return;
  try {
    const raw = localStorage.getItem(SOURCE_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[String(leadId)] = {
      source: origin.source || "",
      sourceUrl: origin.sourceUrl || "",
      website: origin.website || "",
      timestamp: Date.now(),
    };
    // Keep map bounded to 2000 entries
    const keys = Object.keys(map);
    if (keys.length > 2000) {
      delete map[keys[0]];
    }
    localStorage.setItem(SOURCE_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

/**
 * Read saved source origin for a lead
 */
export function getLeadSourceOrigin(leadId) {
  if (!leadId) return null;
  try {
    const raw = localStorage.getItem(SOURCE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[String(leadId)] || null;
  } catch {
    return null;
  }
}

/**
 * Extract clean source info from any lead object (Auto Leads or CRM Leads)
 */
export function extractLeadSourceInfo(lead) {
  if (!lead) return { type: "unknown", label: "Unknown Source" };

  const saved =
    getLeadSourceOrigin(lead.leadId) ||
    getLeadSourceOrigin(lead.id) ||
    getLeadSourceOrigin(lead._id) ||
    getLeadSourceOrigin(lead.dbId);

  // 1. Determine raw source URL
  let sourceUrl =
    lead.sourceUrl ||
    lead.sourcePages?.[0] ||
    saved?.sourceUrl ||
    lead.profile?.listingUrl ||
    lead.profile?.website ||
    lead.data?.["Source URL"] ||
    lead.data?.["Website URL"] ||
    lead.data?.Website ||
    lead.website ||
    "";

  // If no direct URL, inspect Remarks or notes for extraction URL pattern
  if (!sourceUrl) {
    const textBlob = `${lead.notes || ""} ${lead.data?.Remarks || ""} ${lead.description || ""}`;
    const urlMatch = textBlob.match(/(?:Extracted from|Source URL:?)\s*(https?:\/\/[^\s\])<>]+)/i);
    if (urlMatch) {
      sourceUrl = urlMatch[1].trim();
    }
  }

  // 2. Determine raw source name
  const rawSource =
    lead.source ||
    saved?.source ||
    lead.profile?.detailEnrichment ||
    lead.data?.Source ||
    lead.data?.["Lead Source"] ||
    "";

  // 3. Extract hostname / domain if URL present
  let domain = "";
  if (sourceUrl) {
    try {
      const parsed = new URL(
        sourceUrl.startsWith("http") ? sourceUrl : `https://${sourceUrl}`
      );
      domain = parsed.hostname.replace(/^www\./i, "");
    } catch {
      const match = sourceUrl.match(/([a-zA-Z0-9-]+\.[a-zA-Z]{2,})/);
      if (match) domain = match[1];
    }
  }

  // 4. Classify known platform origins
  const lowerUrl = (sourceUrl || "").toLowerCase();
  const lowerSource = (rawSource || "").toLowerCase();
  const lowerDomain = (domain || "").toLowerCase();

  if (
    lowerUrl.includes("google.com/maps") ||
    lowerUrl.includes("maps.google") ||
    lowerUrl.includes("goo.gl/maps") ||
    lowerSource.includes("google maps") ||
    lowerDomain.includes("maps.google")
  ) {
    return {
      type: "google-maps",
      label: "Google Maps",
      tooltip: `Added from Google Maps${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "maps.google.com",
    };
  }

  if (
    lowerUrl.includes("google.") ||
    lowerSource.includes("google") ||
    lowerDomain.includes("google.")
  ) {
    return {
      type: "google",
      label: "Google",
      tooltip: `Added from Google Search${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "google.com",
    };
  }

  if (
    lowerUrl.includes("bbb.org") ||
    lowerSource.includes("bbb") ||
    lowerDomain.includes("bbb.org")
  ) {
    return {
      type: "bbb",
      label: "BBB",
      tooltip: `Added from Better Business Bureau (${sourceUrl || "bbb.org"})`,
      url: sourceUrl,
      domain: domain || "bbb.org",
    };
  }

  if (
    lowerUrl.includes("linkedin.com") ||
    lowerSource.includes("linkedin") ||
    lowerDomain.includes("linkedin.com")
  ) {
    return {
      type: "linkedin",
      label: "LinkedIn",
      tooltip: `Added from LinkedIn${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "linkedin.com",
    };
  }

  if (
    lowerUrl.includes("facebook.com") ||
    lowerUrl.includes("fb.com") ||
    lowerSource.includes("facebook") ||
    lowerDomain.includes("facebook.com")
  ) {
    return {
      type: "facebook",
      label: "Facebook",
      tooltip: `Added from Facebook${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "facebook.com",
    };
  }

  if (
    lowerUrl.includes("instagram.com") ||
    lowerSource.includes("instagram") ||
    lowerDomain.includes("instagram.com")
  ) {
    return {
      type: "instagram",
      label: "Instagram",
      tooltip: `Added from Instagram${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "instagram.com",
    };
  }

  if (
    lowerUrl.includes("yelp.com") ||
    lowerSource.includes("yelp") ||
    lowerDomain.includes("yelp.com")
  ) {
    return {
      type: "yelp",
      label: "Yelp",
      tooltip: `Added from Yelp${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "yelp.com",
    };
  }

  if (
    lowerUrl.includes("justdial.com") ||
    lowerSource.includes("justdial") ||
    lowerDomain.includes("justdial.com")
  ) {
    return {
      type: "justdial",
      label: "JustDial",
      tooltip: `Added from JustDial${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "justdial.com",
    };
  }

  if (
    lowerUrl.includes("twitter.com") ||
    lowerUrl.includes("x.com") ||
    lowerSource.includes("twitter") ||
    lowerSource.includes(" x ")
  ) {
    return {
      type: "twitter",
      label: "X (Twitter)",
      tooltip: `Added from X / Twitter${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "x.com",
    };
  }

  // Any other website domain
  if (domain && domain !== "web-extract.local") {
    return {
      type: "website",
      label: domain,
      tooltip: `Added from website: ${domain}${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain,
    };
  }

  if (
    lowerSource.includes("paragraph") ||
    lowerSource.includes("text") ||
    lowerSource.includes("snippet") ||
    (!sourceUrl && rawSource === "Paragraph")
  ) {
    return {
      type: "paragraph",
      label: "Text Extract",
      tooltip: "Added from raw paragraph / text snippet extraction",
      url: "",
      domain: "",
    };
  }

  if (
    lowerSource.includes("csv") ||
    lowerSource.includes("import") ||
    lowerSource.includes("excel")
  ) {
    return {
      type: "csv",
      label: "CSV Import",
      tooltip: "Imported via CSV file",
      url: "",
      domain: "",
    };
  }

  if (rawSource === "Website URL" || sourceUrl) {
    return {
      type: "website",
      label: domain || "Web",
      tooltip: `Added from Web URL${sourceUrl ? ` (${sourceUrl})` : ""}`,
      url: sourceUrl,
      domain: domain || "",
    };
  }

  return {
    type: "manual",
    label: rawSource || "Lead",
    tooltip: `Lead source: ${rawSource || "Manual Entry"}`,
    url: "",
    domain: "",
  };
}

