/**
 * Intelligent Multi-Lead URL and Web Directory Extractor
 * Capable of extracting 1 to 100s of leads from webpage HTML, exhibitor directories,
 * member lists, tables, and structured web content.
 */

import {
  parseLocationDetails,
  extractEmailsFromText,
  collectAllLeadAttributes,
} from "./extracted-lead-mapping.js";

/**
 * Standardizes phone numbers to clean format
 */
export function cleanPhoneNumber(raw) {
  if (!raw) return "";
  let cleaned = String(raw).trim();
  if (!cleaned) return "";
  const digits = cleaned.replace(/\D/g, "");
  if (!digits || digits.length < 7) return "";

  // If already formatted nicely with spaces, parentheses, dashes, or dots, or starts with +, preserve it
  if (/^\+?[\d\s().-]{7,25}$/.test(cleaned)) {
    return cleaned;
  }
  if (cleaned.startsWith("+")) {
    return `+${digits}`;
  }
  // Default to +91 if bare 10 digits
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return cleaned;
}

/**
 * Detects the social media platform or origin from a URL or source label
 */
export function detectSourcePlatform(url = "", fallback = "Website URL") {
  if (!url) return fallback;
  const lower = String(url).toLowerCase();
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("facebook.com") || lower.includes("fb.com"))
    return "Facebook";
  if (lower.includes("linkedin.com")) return "LinkedIn";
  if (
    lower.includes("google.com/maps") ||
    lower.includes("maps.google") ||
    lower.includes("goo.gl/maps")
  ) {
    return "Google Maps";
  }
  if (lower.includes("twitter.com") || lower.includes("x.com"))
    return "Twitter / X";
  if (lower.includes("yelp.com")) return "Yelp";
  if (lower.includes("justdial.com")) return "JustDial";
  if (lower.includes("bbb.org")) return "BBB";
  if (lower.includes("google.")) return "Google Maps";
  return fallback;
}

/**
 * Extracts multiple leads from webpage HTML or raw text
 */
export function extractLeadsFromContent(content, sourceUrl = "") {
  if (!content || typeof content !== "string") return [];

  const leads = [];
  const seenKeys = new Set();

  const addLead = (lead) => {
    const fullName = String(lead.fullName || "").trim();
    const company = String(lead.company || "").trim();
    let email = String(lead.email || "")
      .trim()
      .toLowerCase();
    const phone = cleanPhoneNumber(lead.contact || lead.phone || "");

    // Must have at least a Name or Company, and either Email or Phone or valid name
    if (!fullName && !company) return;
    if (!email && !phone && fullName.split(/\s+/).length < 2) return;

    // Location enrichment
    const loc = parseLocationDetails(lead);
    const city = lead.city || loc.city || "";
    const country = lead.country || loc.country || "";
    const state = lead.state || loc.state || "";

    if (!email) {
      const extracted = extractEmailsFromText(
        [
          lead.rawSnippet,
          lead.notes,
          lead.description,
          lead.address,
          ...(Array.isArray(lead.addresses) ? lead.addresses : []),
        ].join(" "),
      );
      if (extracted.length > 0) email = extracted[0].toLowerCase();
    }

    const dedupeKey = `${fullName.toLowerCase()}|${company.toLowerCase()}|${email}|${phone}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    let fallbackWebsite = lead.website || "";
    if (!fallbackWebsite && sourceUrl) {
      try {
        fallbackWebsite = new URL(sourceUrl).origin;
      } catch {
        fallbackWebsite = "";
      }
    }

    leads.push({
      id: `extracted-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      fullName: fullName || company,
      company: company || (fullName ? `${fullName} Enterprise` : "Independent"),
      contact: phone,
      email: email,
      city: city,
      state: state,
      country: country,
      website: fallbackWebsite,
      designation: lead.designation || "Owner / Director",
      source: detectSourcePlatform(sourceUrl || fallbackWebsite, "Website URL"),
      sourceUrl: sourceUrl || "",
      status: "Pending Review",
      createdOn: new Date().toISOString(),
      rawSnippet: lead.rawSnippet || "",
      notes: lead.notes || `Extracted from ${sourceUrl || "webpage"}`,
      extraFields: collectAllLeadAttributes(lead, {
        city,
        state,
        country,
        website: fallbackWebsite,
        designation: lead.designation || "Owner / Director",
        sourceUrl,
        existingExtraFields: lead.extraFields,
      }),
    });
  };

  // 0. Check for Schema.org JSON-LD scripts in HTML content
  if (content.includes("application/ld+json")) {
    try {
      const jsonLdMatches = content.matchAll(
        /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
      );
      for (const m of jsonLdMatches) {
        try {
          const parsed = JSON.parse(m[1].trim());
          const parseNode = (node) => {
            if (!node || typeof node !== "object") return;
            if (Array.isArray(node)) {
              node.forEach(parseNode);
              return;
            }
            if (node.itemListElement && Array.isArray(node.itemListElement)) {
              node.itemListElement.forEach((item) =>
                parseNode(item.item || item),
              );
            }
            const name = node.name || "";
            const phone = node.telephone || "";
            const email = node.email || "";
            const address = node.address;
            const city =
              typeof address === "string"
                ? address
                : address?.addressLocality || address?.addressRegion || "";
            if (name && (phone || email || node["@type"])) {
              addLead({
                fullName: node["@type"] === "Person" ? name : "",
                company: node["@type"] !== "Person" ? name : "",
                contact: phone,
                email: email,
                city: city,
                address:
                  typeof address === "string"
                    ? address
                    : address?.streetAddress || "",
                addresses: [
                  typeof address === "string"
                    ? address
                    : JSON.stringify(address),
                ],
                website: node.url || "",
                rawSnippet: JSON.stringify(node).slice(0, 200),
              });
            }
          };
          parseNode(parsed);
        } catch {}
      }
    } catch {}
  }

  // 1. Check if content is HTML with table rows
  if (content.includes("<tr") || content.includes("<table")) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(content, "text/html");
      const rows = doc.querySelectorAll("tr");

      rows.forEach((row) => {
        const text = row.innerText || row.textContent || "";
        const cells = Array.from(row.querySelectorAll("td, th")).map((c) =>
          c.textContent.trim(),
        );

        const emailMatch = text.match(
          /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
        );
        const phoneMatch = text.match(
          /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4,5}/,
        );

        if (cells.length >= 2 && (emailMatch || phoneMatch)) {
          let name = "";
          let company = "";
          let city = "";

          cells.forEach((cell) => {
            if (
              !emailMatch?.[0]?.includes(cell) &&
              !phoneMatch?.[0]?.includes(cell)
            ) {
              if (
                !name &&
                cell.length > 2 &&
                cell.length < 40 &&
                !/pvt|ltd|jewel|gem|gold/i.test(cell)
              ) {
                name = cell;
              } else if (
                !company &&
                /pvt|ltd|jewel|gem|gold|diamond|silver|impex|export/i.test(cell)
              ) {
                company = cell;
              } else if (
                !city &&
                cell.length < 25 &&
                /mumbai|surat|delhi|jaipur|kolkata|bangalore|dubai|new york|hong kong/i.test(
                  cell,
                )
              ) {
                city = cell;
              }
            }
          });

          addLead({
            fullName: name || cells[0] || "",
            company: company || cells[1] || "",
            contact: phoneMatch ? phoneMatch[0] : "",
            email: emailMatch ? emailMatch[0] : "",
            city,
            rawSnippet: text.slice(0, 200),
          });
        }
      });
    } catch {}
  }

  // 2. Check for repeatable blocks (e.g. div.card, div.exhibitor, or lines separated by double newlines)
  const blocks = content.split(
    /\n\s*\n+|(?=<div class="[^"]*(?:card|item|exhibitor|member|lead|vendor)[^"]*")/i,
  );
  if (blocks.length > 1) {
    blocks.forEach((block) => {
      const cleanBlock = block
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (cleanBlock.length < 15) return;

      const emailMatch = cleanBlock.match(
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
      );
      const phoneMatch = cleanBlock.match(
        /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4,5}/,
      );

      if (emailMatch || phoneMatch) {
        const words = cleanBlock
          .split(/[,|\n•-]/)
          .map((w) => w.trim())
          .filter(Boolean);
        let name = "";
        let company = "";
        let city = "";

        words.forEach((chunk) => {
          if (chunk.includes("@") || /\d{5,}/.test(chunk)) return;
          if (
            /jewel|gem|gold|diamond|silver|ltd|pvt|corporation|exports|industries/i.test(
              chunk,
            ) &&
            !company
          ) {
            company = chunk;
          } else if (
            chunk.length >= 3 &&
            chunk.length <= 35 &&
            !name &&
            !/\b(tel|phone|email|fax|web|contact)\b/i.test(chunk)
          ) {
            name = chunk;
          } else if (
            /mumbai|surat|delhi|jaipur|kolkata|bengaluru|dubai|london|new york/i.test(
              chunk,
            ) &&
            !city
          ) {
            city = chunk;
          }
        });

        addLead({
          fullName: name,
          company: company,
          contact: phoneMatch ? phoneMatch[0] : "",
          email: emailMatch ? emailMatch[0] : "",
          city,
          rawSnippet: cleanBlock.slice(0, 200),
        });
      }
    });
  }

  // 3. Fallback: line-by-line regex scanning for email & phone lists
  if (leads.length === 0) {
    const lines = content.split("\n");
    lines.forEach((line) => {
      const emailMatch = line.match(
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
      );
      const phoneMatch = line.match(
        /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4,5}/,
      );

      if (emailMatch || phoneMatch) {
        const parts = line
          .split(/[,\t|;]/)
          .map((p) => p.trim())
          .filter(Boolean);
        const nameCandidate = parts.find(
          (p) =>
            !p.includes("@") &&
            !/\d{5,}/.test(p) &&
            p.length > 2 &&
            p.length < 35,
        );
        const companyCandidate = parts.find((p) =>
          /jewel|gem|gold|diamond|ltd|pvt/i.test(p),
        );

        addLead({
          fullName: nameCandidate || "",
          company: companyCandidate || "",
          contact: phoneMatch ? phoneMatch[0] : "",
          email: emailMatch ? emailMatch[0] : "",
          rawSnippet: line.trim(),
        });
      }
    });
  }

  return leads;
}
