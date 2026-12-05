import { parseFullDossierDetails } from "./auto-lead-parser.js";
import {
  GLOBAL_CITIES,
  US_STATES,
  WORLD_COUNTRIES,
} from "./address-parser.js";

/**
 * Intelligent Mapping & Normalization for Extracted Leads
 * Extracts City, State, Country, Postal Code, Email, Phone, and builds CRM payloads.
 */

export const KNOWN_CITIES = [
  "Atlanta", "Denver", "Las Vegas", "Orlando", "Charlotte", "Detroit", "Minneapolis", "Portland", "Tampa",
  "Surat", "Mumbai", "Delhi", "New Delhi", "Ahmedabad", "Jaipur", "Kolkata", "Bengaluru", "Bangalore",
  "Chennai", "Hyderabad", "Pune", "Thane", "Vadodara", "Rajkot", "Indore", "Bhopal", "Lucknow", "Kanpur",
  "Nagpur", "Patna", "Coimbatore", "Kochi", "Chandigarh", "Amritsar", "Varanasi", "Agra", "Nashik",
  "Dubai", "Abu Dhabi", "Sharjah", "Ajman",
  "London", "Manchester", "Birmingham", "Leeds",
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego",
  "Dallas", "San Jose", "Austin", "Southampton", "Miami", "San Francisco", "Boston", "Seattle",
  "Toronto", "Vancouver", "Montreal",
  "Sydney", "Melbourne", "Brisbane", "Perth",
  "Singapore", "Hong Kong", "Tokyo", "Paris", "Rome", "Milan", "Berlin"
];

export const INDIAN_STATES = [
  "Gujarat", "Maharashtra", "Rajasthan", "Delhi", "Karnataka", "Tamil Nadu", "Telangana",
  "Andhra Pradesh", "Uttar Pradesh", "Madhya Pradesh", "West Bengal", "Punjab", "Haryana",
  "Bihar", "Kerala", "Odisha", "Goa", "Assam", "Uttarakhand", "Jharkhand", "Chhattisgarh", "Himachal Pradesh"
];

/**
 * Sanitizes and cleans lead full names to prevent raw sentences, company descriptions,
 * or paragraphs from being displayed or stored as a person's name.
 */
export function cleanLeadFullName(raw, fallbackCompany = "") {
  if (!raw && !fallbackCompany) return "Lead";
  let str = String(raw || fallbackCompany || "")
    .replace(/^(?:and\s+)?(?:full\s*name|name|client|contact(?:\s*person)?)\s*:\s*/i, "")
    .trim();

  // If the string starts with or contains sentence words like "provides...", "is an?...", "services include..."
  const sentenceVerbPattern = /\b(?:provides|services include|specializes in|located in|we are|is an?|offers|offering|repairs?|dealership|wholesale|retailer|manufactur(?:er|ing))\b/i;
  
  if (sentenceVerbPattern.test(str) || str.length > 50) {
    // 1. Try to extract clean business/person name before the verb or semicolon/newline
    const beforeVerb = str.split(/\s+(?:provides|services include|specializes in|is an?|offers|offering|located)\b|[;\n]/i)[0].trim().replace(/[,;:]+$/, "");
    if (beforeVerb && beforeVerb.length >= 2 && beforeVerb.length <= 45) {
      return beforeVerb;
    }
    // 2. Try split at first period followed by capital letter (sentence break)
    const beforeSentence = str.split(/\.\s+(?=[A-Z])/)[0].trim().replace(/[,;:]+$/, "");
    if (beforeSentence && beforeSentence.length >= 2 && beforeSentence.length <= 45) {
      return beforeSentence;
    }
    // 3. If fallbackCompany is clean and short, use that
    const cleanComp = String(fallbackCompany || "").trim();
    if (cleanComp && cleanComp.length <= 45 && !sentenceVerbPattern.test(cleanComp)) {
      return cleanComp;
    }
    // 4. Otherwise take first 3 words max
    const words = str.split(/\s+/).slice(0, 3).join(" ").replace(/[,;:]+$/, "");
    return words || "Lead";
  }

  return str || "Lead";
}

/**
 * Extracts valid emails from any text or content
 */
export function extractEmailsFromText(text) {
  if (!text) return [];
  const matches = String(text).match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi) || [];
  const seen = new Set();
  return matches.filter((e) => {
    const low = e.toLowerCase();
    if (low.endsWith(".png") || low.endsWith(".jpg") || low.endsWith(".svg") || low.includes("sentry.io")) return false;
    if (seen.has(low)) return false;
    seen.add(low);
    return true;
  });
}

/**
 * Converts any address representation (string or object) to a single formatted string
 */
export function formatAddressString(addr) {
  if (!addr) return "";
  if (typeof addr === "string") return addr.trim();
  if (typeof addr === "object") {
    const parts = [
      addr.street || addr.streetAddress || "",
      addr.city || addr.addressLocality || "",
      addr.state || addr.addressRegion || "",
      addr.zip || addr.postalCode || "",
      typeof addr.country === "string" ? addr.country : (addr.country?.name || addr.addressCountry || "")
    ].filter(Boolean);
    return parts.join(", ");
  }
  return "";
}

/**
 * Safely extracts string email from string or backend subdocument object
 */
export function extractStringFromEmail(v) {
  if (!v) return "";
  if (typeof v === "string") return v.trim();
  if (typeof v === "object") {
    return (v.address || v.value || v.email || "").trim();
  }
  return "";
}

/**
 * Safely extracts standardized phone string from string or backend subdocument object
 */
export function extractStringFromPhone(v) {
  if (!v) return "";
  if (typeof v === "string") {
    const match = v.match(/(\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\+\d{1,3}[\s.-]?\d{4,14})/);
    return (match ? match[1] : v).trim();
  }
  if (typeof v === "object") {
    const code = (v.countryCode || v.dial || "").trim();
    const num = String(v.number || v.value || v.raw || v.e164 || "").trim();
    if (code && num) {
      if (num.startsWith("+") || num.startsWith(code)) return num;
      return `${code} ${num}`.trim();
    }
    return num;
  }
  return "";
}

/**
 * Parse City, State, Country, and Postal Code from address, text, and phone hints
 */
export function parseLocationDetails(raw = {}) {
  let city = raw.city || raw.City || raw.location || "";
  let state = raw.state || raw.State || "";
  let country = raw.country || raw.Country || "";
  let postalCode = raw.postalCode || raw.zip || raw["Zip Code / Postal Code"] || "";

  // 0. Check structuredData address if available (including backend v3 schema raw.address or raw.profile.address)
  const addrObj = (raw.address && typeof raw.address === "object")
    ? raw.address
    : (raw.profile?.address && typeof raw.profile.address === "object")
      ? raw.profile.address
      : (raw.additionalDetails?.structuredData?.address || {});

  if (addrObj && typeof addrObj === "object") {
    if (!city && (addrObj.city || addrObj.addressLocality)) {
      city = addrObj.city || addrObj.addressLocality;
    }
    if (!state && (addrObj.state || addrObj.addressRegion)) {
      state = addrObj.state || addrObj.addressRegion;
    }
    if (!country && (addrObj.country || addrObj.addressCountry)) {
      const c = addrObj.country || addrObj.addressCountry;
      country = typeof c === "string" ? c : c?.name || "";
    }
    if (!postalCode && (addrObj.zip || addrObj.postalCode)) {
      postalCode = addrObj.zip || addrObj.postalCode;
    }
  }

  const rawAddrList = [
    ...(Array.isArray(raw.addresses) ? raw.addresses : []),
    raw.address,
    raw.Address,
    raw.profile?.address,
  ];
  const addrStrings = rawAddrList.map(formatAddressString).filter(Boolean);

  const pool = [
    ...addrStrings,
    raw.location,
    raw.rawSnippet,
    raw.description,
    raw.notes,
  ].filter(Boolean).join(" \n ");

  // 1. Check if city is known or in GLOBAL_CITIES
  if (city) {
    const key = city.trim().toLowerCase();
    if (GLOBAL_CITIES[key]) {
      const match = GLOBAL_CITIES[key];
      city = match.city;
      if (!state) state = match.state;
      if (!country || (country.toLowerCase() === "india" && match.country !== "India")) {
        country = match.country;
      }
    }
  }

  // If city not found yet, match against GLOBAL_CITIES and KNOWN_CITIES
  if (!city && pool) {
    for (const [key, info] of Object.entries(GLOBAL_CITIES)) {
      const rx = new RegExp(`\\b${key}\\b`, "i");
      if (rx.test(pool)) {
        city = info.city;
        if (!state) state = info.state;
        if (!country) country = info.country;
        break;
      }
    }
    if (!city) {
      for (const c of KNOWN_CITIES) {
        const rx = new RegExp(`\\b${c}\\b`, "i");
        if (rx.test(pool)) {
          city = c;
          const key = c.toLowerCase();
          if (GLOBAL_CITIES[key]) {
            const match = GLOBAL_CITIES[key];
            if (!state) state = match.state;
            if (!country) country = match.country;
          }
          break;
        }
      }
    }
  }

  // 2. Pattern: "... Lal Darwaja, Naka, Surat, Gujarat 395003"
  if (!city && pool) {
    const m = pool.match(/,\s*([A-Za-z\s]{3,25}),\s*([A-Za-z\s]{3,20})\s*(\d{6})/i);
    if (m) {
      city = m[1].trim();
      if (!state) state = m[2].trim();
      if (!postalCode) postalCode = m[3];
      if (!country) country = "India";
    }
  }

  // 3. Pattern: "... Southampton, NY, 11968" or "... Atlanta, GA 30303"
  if (pool) {
    const usMatch = pool.match(/,\s*([A-Za-z\s]{3,30}),\s*([A-Z]{2}),?\s*(\d{5}(?:-\d{4})?)?/i);
    if (usMatch) {
      const stCode = usMatch[2].trim().toLowerCase();
      if (US_STATES[stCode]) {
        if (!city) city = usMatch[1].trim();
        if (!state) state = US_STATES[stCode];
        if (!postalCode && usMatch[3]) postalCode = usMatch[3];
        country = "United States";
      }
    }
  }

  // 4. Match State if missing
  if (!state && pool) {
    // Check US States first
    for (const [code, name] of Object.entries(US_STATES)) {
      const rx = code.length === 2
        ? new RegExp(`(?:,\\s*|\\b)${code}(?:\\s+\\d{5}|\\b)`, "i")
        : new RegExp(`\\b${code}\\b`, "i");
      if (rx.test(pool)) {
        state = name;
        country = "United States";
        break;
      }
    }
    // Check Indian States
    if (!state) {
      for (const s of INDIAN_STATES) {
        const rx = new RegExp(`\\b${s}\\b`, "i");
        if (rx.test(pool)) {
          state = s;
          country = "India";
          break;
        }
      }
    }
  }

  // 5. Match Postal Code if missing
  if (!postalCode && pool) {
    const usZip = pool.match(/\b(\d{5}(?:-\d{4})?)\b/);
    const inPin = pool.match(/\b(\d{6})\b/);
    if (country === "United States" && usZip) {
      postalCode = usZip[1];
    } else if (inPin) {
      postalCode = inPin[1];
    } else if (usZip) {
      postalCode = usZip[1];
    }
  }

  // 6. Match Country from pool if not set
  if (!country && pool) {
    for (const c of WORLD_COUNTRIES) {
      const matched = c.aliases.some((alias) =>
        new RegExp(`\\b${alias}\\b`, "i").test(pool)
      );
      if (matched) {
        country = c.name;
        break;
      }
    }
  }

  // 7. Contextual heuristics (phone, city/state cues)
  const phoneStr = String(
    raw.contact ||
    raw.phone ||
    (Array.isArray(raw.phones) ? raw.phones[0] : "") ||
    raw.contactMethods?.phones?.[0]?.value ||
    ""
  ).trim();
  const cleanPhone = phoneStr.replace(/\D/g, "");

  const cityLower = String(city).trim().toLowerCase();
  const stateLower = String(state).trim().toLowerCase();

  const isUsCityOrState =
    GLOBAL_CITIES[cityLower]?.country === "United States" ||
    Boolean(US_STATES[stateLower]) ||
    ["atlanta", "chicago", "new york", "los angeles", "houston", "phoenix", "philadelphia", "dallas", "miami", "austin", "seattle", "denver", "boston", "san francisco", "las vegas"].includes(cityLower) ||
    phoneStr.startsWith("+1") ||
    (cleanPhone.length === 11 && cleanPhone.startsWith("1"));

  if (isUsCityOrState) {
    country = "United States";
    if (GLOBAL_CITIES[cityLower] && !state) {
      state = GLOBAL_CITIES[cityLower].state;
    }
  } else if (!country) {
    if (phoneStr.startsWith("+91") || (cleanPhone.length === 12 && cleanPhone.startsWith("91")) || (phoneStr.startsWith("0") && cleanPhone.length === 11)) {
      country = "India";
    } else if (phoneStr.startsWith("+44") || (cleanPhone.length >= 10 && cleanPhone.startsWith("44"))) {
      country = "United Kingdom";
    } else if (phoneStr.startsWith("+971") || cleanPhone.startsWith("971")) {
      country = "United Arab Emirates";
    }
  }

  if (!city && postalCode === "395003") {
    city = "Surat";
    country = "India";
  }

  return { city, state, country, postalCode };
}

/**
 * Normalizes contact emails and phone numbers from a lead object
 */
export function contactValues(lead, kind) {
  if (!lead) return [];
  const plural = kind === "email" ? "emails" : "phones";
  const primary = kind === "email" ? lead.email : lead.contact;
  const extractor = kind === "email" ? extractStringFromEmail : extractStringFromPhone;

  let rawList = [
    primary,
    ...(Array.isArray(lead[plural]) ? lead[plural] : []),
    ...(Array.isArray(lead.contactMethods?.[plural]) ? lead.contactMethods[plural] : []),
    ...(Array.isArray(lead.profile?.[plural]) ? lead.profile[plural] : []),
  ];

  // Inspect extraFields to gather all phone numbers and emails
  if (lead.extraFields && typeof lead.extraFields === "object") {
    Object.entries(lead.extraFields).forEach(([k, v]) => {
      if (!v || typeof v !== "string") return;
      const lower = k.toLowerCase();
      if (kind === "phone") {
        if (
          lower.includes("phone") ||
          lower.includes("mobile") ||
          lower.includes("tel") ||
          lower.includes("wireless") ||
          lower.includes("landline")
        ) {
          rawList.push(v);
        }
      } else if (kind === "email") {
        if (lower.includes("email") || lower.includes("mail")) {
          rawList.push(v);
        }
      }
    });
  }

  let values = rawList.map(extractor).filter(Boolean);

  // If email is missing, attempt to extract from other fields
  if (kind === "email" && values.length === 0) {
    const rawAddrList = [
      ...(Array.isArray(lead.addresses) ? lead.addresses : []),
      lead.address,
      lead.Address,
      lead.profile?.address,
    ];
    const addrStrings = rawAddrList.map(formatAddressString).filter(Boolean);

    const extracted = extractEmailsFromText([
      lead.rawSnippet,
      lead.notes,
      lead.description,
      ...addrStrings,
      JSON.stringify(lead.extraFields || {}),
    ].join(" "));
    if (extracted.length > 0) {
      values = extracted;
    }
  }

  const seen = new Set();
  return values.filter((v) => {
    const key = kind === "email" ? v.toLowerCase() : v.replace(/\D/g, "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Normalizes contact methods for POST /api/leads adhering strictly to backend validation
 */
export function crmContactMethods(lead) {
  const emails = contactValues(lead, "email").filter(Boolean);
  const phones = contactValues(lead, "phone").filter(Boolean);

  const cleanEmails = emails
    .filter((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    .slice(0, 10)
    .map((value, i) => ({
      value,
      type: i === 0 ? "Primary" : "Other",
      primary: i === 0,
    }));

  const cleanPhones = phones.slice(0, 10).map((rawPhone, i) => {
    let raw = String(rawPhone || "").trim();
    let digits = raw.replace(/\D/g, "");
    let dial = "+91";

    if (lead.country === "United States" || lead.country === "USA") {
      dial = "+1";
      if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
    } else if (lead.country === "United Kingdom" || lead.country === "UK") {
      dial = "+44";
      if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    } else if (lead.country === "United Arab Emirates" || lead.country === "UAE") {
      dial = "+971";
      if (digits.startsWith("971")) digits = digits.replace(/^971/, "");
    } else if (raw.startsWith("+971") || digits.startsWith("971")) {
      dial = "+971";
      digits = digits.replace(/^971/, "");
    } else if (raw.startsWith("+44") || digits.startsWith("44")) {
      dial = "+44";
      digits = digits.replace(/^44/, "");
    } else if (raw.startsWith("+1")) {
      dial = "+1";
      digits = digits.replace(/^1/, "");
    } else if (raw.startsWith("+91") || (digits.length === 12 && digits.startsWith("91"))) {
      dial = "+91";
      digits = digits.replace(/^91/, "");
    } else if (digits.length === 11 && digits.startsWith("0")) {
      // Indian local mobile or landline with leading 0 (e.g. 073834 22626)
      dial = "+91";
      digits = digits.slice(1);
    } else if (digits.length === 10 && /^[6-9]/.test(digits)) {
      dial = "+91";
    }

    // Ensure 7 to 15 digits
    if (digits.length < 7) {
      digits = digits.padStart(7, "0");
    } else if (digits.length > 15) {
      digits = digits.slice(0, 15);
    }

    return {
      value: digits,
      dial,
      type: i === 0 ? "Mobile" : "Other",
      primary: i === 0,
    };
  });

  return {
    emails: cleanEmails,
    phones: cleanPhones,
  };
}

/**
 * Normalizes a Date of Birth or human date string into an ISO YYYY-MM-DD date.
 * Strictly verifies date validity to avoid backend 422 "Enter a valid important date" rejection.
 */
export function normalizeDobToIsoDate(raw) {
  if (!raw || typeof raw !== "string") return "";
  let clean = raw
    .trim()
    .replace(/^(?:birthday|anniversary|special\s*date|dob|date\s*of\s*birth|born)\s*[:\-]?\s*/i, "")
    .trim();
  if (!clean) return "";

  // 1. Direct match YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return clean;
    }
  }

  // 2. Month YYYY (e.g. "July 1984", "Dec 1994", "December 1994")
  const MONTHS = {
    jan: "01", january: "01",
    feb: "02", february: "02",
    mar: "03", march: "03",
    apr: "04", april: "04",
    may: "05",
    jun: "06", june: "06",
    jul: "07", july: "07",
    aug: "08", august: "08",
    sep: "09", sept: "09", september: "09",
    oct: "10", october: "10",
    nov: "11", november: "11",
    dec: "12", december: "12",
  };
  const myMatch = clean.match(/^([a-zA-Z]+)\s+(\d{4})$/);
  if (myMatch) {
    const mKey = myMatch[1].toLowerCase();
    const monthNum = MONTHS[mKey];
    const year = parseInt(myMatch[2], 10);
    if (monthNum && year >= 1900 && year <= 2100) {
      return `${year}-${monthNum}-01`;
    }
  }

  // 3. Month Day, Year (e.g. "July 15, 1984" or "July 15 1984")
  const mdyMatch = clean.match(/^([a-zA-Z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (mdyMatch) {
    const mKey = mdyMatch[1].toLowerCase();
    const monthNum = MONTHS[mKey];
    const day = String(parseInt(mdyMatch[2], 10)).padStart(2, "0");
    const year = parseInt(mdyMatch[3], 10);
    if (monthNum && year >= 1900 && year <= 2100) {
      return `${year}-${monthNum}-${day}`;
    }
  }

  // 4. MM/DD/YYYY
  const slashMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const m = String(parseInt(slashMatch[1], 10)).padStart(2, "0");
    const d = String(parseInt(slashMatch[2], 10)).padStart(2, "0");
    const y = parseInt(slashMatch[3], 10);
    if (y >= 1900 && y <= 2100) {
      return `${y}-${m}-${d}`;
    }
  }

  return "";
}

/**
 * Builds the exact payload for POST /api/leads conforming strictly to user's Master Form Config
 */
export function buildCrmLeadPayload(lead, allowedFields = null) {
  const loc = parseLocationDetails(lead);
  const city = lead.city || loc.city || "";
  const state = lead.state || loc.state || "";
  const postalCode = lead.postalCode || loc.postalCode || "";
  const address = (lead.addresses && lead.addresses.join("\n")) || lead.address || "";

  // Accurate country determination
  const US_CITIES_SET = new Set([
    "atlanta", "new york", "los angeles", "chicago", "houston", "phoenix", "philadelphia",
    "san antonio", "san diego", "dallas", "san jose", "austin", "southampton", "miami",
    "san francisco", "boston", "seattle", "denver", "las vegas", "orlando", "detroit",
    "minneapolis", "portland", "charlotte", "tampa", "nashville", "salt lake city"
  ]);
  const US_STATES_SET = new Set([
    "ga", "georgia", "ny", "new york", "ca", "california", "tx", "texas", "fl", "florida",
    "il", "illinois", "pa", "pennsylvania", "oh", "ohio", "mi", "michigan", "nc", "north carolina",
    "nj", "new jersey", "va", "virginia", "wa", "washington", "az", "arizona", "ma", "massachusetts"
  ]);

  let country = lead.country || loc.country || "";
  const cityLower = String(city).trim().toLowerCase();
  const stateLower = String(state).trim().toLowerCase();
  const phoneStr = String(lead.contact || (lead.phones && lead.phones[0]) || "");
  const isUs =
    US_CITIES_SET.has(cityLower) ||
    US_STATES_SET.has(stateLower) ||
    GLOBAL_CITIES[cityLower]?.country === "United States" ||
    phoneStr.startsWith("+1") ||
    /^\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test(phoneStr);

  const isIndia =
    ["surat", "mumbai", "delhi", "ahmedabad", "jaipur", "pune", "bangalore", "bengaluru", "kolkata", "hyderabad", "chennai", "rajkot", "vadodara"].includes(cityLower) ||
    phoneStr.startsWith("+91") ||
    (phoneStr.startsWith("0") && phoneStr.replace(/\D/g, "").length === 11);

  if (isUs) {
    country = "United States";
  } else if (isIndia) {
    country = "India";
  }
  if (!country) country = loc.country || (isUs ? "United States" : "");

  const rawNotes = lead.rawSnippet || lead.description || lead.notes || lead.text || "";
  let cleanRemarks = lead.notes || `Extracted via Auto Leads (${lead.source || "Paragraph"})`;

  const cleanFullName = cleanLeadFullName(lead.fullName, lead.company);
  const nameParts = (cleanFullName || "").trim().split(/\s+/).filter(Boolean);
  const firstName = lead.firstName || (nameParts.length > 0 ? nameParts[0] : "");
  const lastName = lead.lastName || (nameParts.length > 1 ? nameParts[nameParts.length - 1] : "");
  const middleName = lead.middleName || (nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : "");
  const extraSources = { ...(lead.data || {}), ...(lead.extraFields || {}) };
  const rawDob =
    lead.dob ||
    lead.dateOfBirth ||
    extraSources["Date of Birth"] ||
    extraSources["DOB"] ||
    extraSources["Special Date"] ||
    "";
  const isoDob = normalizeDobToIsoDate(rawDob);
  const gender = lead.gender || extraSources.Gender || extraSources.gender || "";

  // Prepare sanitized fieldSources
  const safeFieldSources = {};
  for (const [k, v] of Object.entries(extraSources)) {
    if (v !== undefined && v !== null && String(v).trim()) {
      const cleanKey = String(k).replace(/[.$]/g, "_").trim();
      if (cleanKey) safeFieldSources[cleanKey] = String(v).trim();
    }
  }

  const allFieldData = {
    "Full Name": cleanFullName || lead.company || "Unnamed Lead",
    "First Name": firstName,
    "Middle Name": middleName,
    "Last Name": lastName,
    "Gender": gender,
    ...(isoDob ? { "Special Date": `Birthday: ${isoDob}` } : {}),
    "Company Name": lead.company || cleanFullName || "",
    Contact: lead.contact ? (lead.contact.startsWith("+") ? lead.contact : (country === "United States" ? `+1 ${lead.contact.replace(/^\+?1?/, "").trim()}` : `+91 ${lead.contact.replace(/^0/, "")}`)) : "",
    "Primary Phone": lead.contact || "",
    Email: lead.email || "",
    "Primary Email": lead.email || "",
    City: city,
    "City / Hub": city,
    Country: country,
    State: state,
    "State / Province": state,
    "Zip Code / Postal Code": postalCode,
    "Zip / Postal Code": postalCode,
    "Postal Code": postalCode,
    "Zip Code": postalCode,
    Website: lead.website || "",
    "Website URL": lead.website || "",
    Source: (() => {
      const raw = lead.source || "";
      if (raw && !["Website URL", "Web", "Auto Leads"].includes(raw)) return raw;
      const url = (lead.sourceUrl || lead.website || "").toLowerCase();
      if (url.includes("instagram.com")) return "Instagram";
      if (url.includes("facebook.com") || url.includes("fb.com")) return "Facebook";
      if (url.includes("linkedin.com")) return "LinkedIn";
      if (url.includes("google.com/maps") || url.includes("maps.google") || url.includes("goo.gl/maps")) return "Google Maps";
      if (url.includes("twitter.com") || url.includes("x.com")) return "Twitter / X";
      if (url.includes("yelp.com")) return "Yelp";
      if (url.includes("justdial.com")) return "JustDial";
      if (url.includes("bbb.org")) return "BBB";
      return raw || (lead.sourceUrl ? "Website URL" : "Paragraph");
    })(),
    "Lead Source": (() => {
      const raw = lead.source || "";
      if (raw && !["Website URL", "Web", "Auto Leads"].includes(raw)) return raw;
      const url = (lead.sourceUrl || lead.website || "").toLowerCase();
      if (url.includes("instagram.com")) return "Instagram";
      if (url.includes("facebook.com") || url.includes("fb.com")) return "Facebook";
      if (url.includes("linkedin.com")) return "LinkedIn";
      if (url.includes("google.com/maps") || url.includes("maps.google") || url.includes("goo.gl/maps")) return "Google Maps";
      if (url.includes("twitter.com") || url.includes("x.com")) return "Twitter / X";
      if (url.includes("yelp.com")) return "Yelp";
      if (url.includes("justdial.com")) return "JustDial";
      if (url.includes("bbb.org")) return "BBB";
      return raw || (lead.sourceUrl ? "Website URL" : "Paragraph");
    })(),
    "Source URL": lead.sourceUrl || lead.website || "",
    Address: address,
    "Full Address": address,
    Status: "New",
    Remarks: cleanRemarks,
    ...extraSources,
  };

  // Ensure "Special Date" is strictly valid Birthday: YYYY-MM-DD or omitted to prevent backend 422
  if (allFieldData["Special Date"]) {
    const validSpecialDate = normalizeDobToIsoDate(allFieldData["Special Date"]);
    if (validSpecialDate) {
      allFieldData["Special Date"] = `Birthday: ${validSpecialDate}`;
    } else {
      delete allFieldData["Special Date"];
    }
  }

  // Prevent contaminated or stale extraFields from overriding verified location
  if (country) {
    allFieldData["Country"] = country;
    safeFieldSources["Country"] = country;
  }
  if (city) {
    allFieldData["City"] = city;
    allFieldData["City / Hub"] = city;
    safeFieldSources["City"] = city;
  }
  if (state) {
    allFieldData["State"] = state;
    allFieldData["State / Province"] = state;
    safeFieldSources["State"] = state;
  }

  let filteredData = {};
  if (Array.isArray(allowedFields) && allowedFields.length > 0) {
    const allowedSet = new Set(allowedFields.filter((f) => f !== "Lead ID"));
    for (const [key, val] of Object.entries(allFieldData)) {
      if (allowedSet.has(key) && val !== undefined && val !== null) {
        filteredData[key] = String(val).slice(0, 5000);
      }
    }
  } else {
    filteredData = allFieldData;
  }

  if (!filteredData["Full Name"]) {
    filteredData["Full Name"] = lead.fullName || lead.company || "Unnamed Lead";
  }

  // Double check that "Special Date" cannot leak invalid strings into final data
  if (filteredData["Special Date"]) {
    const validSpecialDate = normalizeDobToIsoDate(filteredData["Special Date"]);
    if (validSpecialDate) {
      filteredData["Special Date"] = `Birthday: ${validSpecialDate}`;
    } else {
      delete filteredData["Special Date"];
    }
  }

  const methods = crmContactMethods({ ...lead, country });
  if (Array.isArray(allowedFields) && allowedFields.length > 0) {
    const allowedSet = new Set(allowedFields);
    if (!allowedSet.has("Email")) {
      methods.emails = [];
    }
    if (!allowedSet.has("Contact")) {
      methods.phones = [];
    }
  }

  return {
    data: filteredData,
    contactMethods: methods,
    profile: {
      businessName: lead.company || lead.fullName || "",
      website: lead.website || "",
      listingUrl: lead.sourceUrl || lead.website || "",
      detailEnrichment: lead.source || (lead.sourceUrl ? "Website URL" : "Paragraph"),
      description: rawNotes || cleanRemarks,
      fieldSources: safeFieldSources,
      city: city,
      country: country,
    },
  };
}

export const IGNORED_INTERNAL_KEYS = new Set([
  "_id",
  "id",
  "dbId",
  "__v",
  "dedupeKey",
  "createdBy",
  "createdAt",
  "updatedAt",
  "extractedAt",
  "extractionMethod",
  "fieldSources",
  "schemaVersion",
  "status",
  "rawSnippet",
  "snippet",
  "text",
  "sourcePages",
  "data",
  "profile",
  "additionalDetails",
  "extraFields",
  "detailExtraction",
  "supplierWebsiteLookup",
  "officialWebsiteLookup",
  "captureProvenance",
  "aiEvidence",
  "leads",
  "isInCrm",
  "raw",
  "contactMethods",
  "enrichment",
  "attributionReview",
  "attributionReviews",
  "fieldAttributions",
  "sourceEvidence",
  "reviewStatus",
  "validationErrors",
  "structuredData",
]);

export function isInternalKey(key) {
  if (!key || typeof key !== "string") return true;
  if (IGNORED_INTERNAL_KEYS.has(key)) return true;
  if (/attribution|provenance|evidence|fieldSource|reviewStatus|audit|debug|internal/i.test(key)) {
    return true;
  }
  return false;
}

export function isCleanAttributeValue(val) {
  if (val === null || val === undefined) return false;
  if (typeof val === "string") {
    if (val.includes("[object Object]")) return false;
    if (val.includes("reviewStatus:")) return false;
    if (val.includes("Account ownership is not established")) return false;
    if (val.includes("reviewStatus: 'pending'")) return false;
  }
  return true;
}

export function formatAttributeLabel(key) {
  if (!key || typeof key !== "string") return "";
  const knownMap = {
    gst: "GST No",
    gstin: "GSTIN",
    gstNo: "GST No",
    cin: "CIN / Reg No",
    pan: "PAN No",
    url: "URL",
    website: "Website",
    sourceUrl: "Source URL",
    listingUrl: "Listing URL",
    businessName: "Business Name",
    businessType: "Business Type",
    yearsInBusiness: "Years in Business",
    businessStarted: "Founded / Started",
    foundingDate: "Founded Date",
    openingStatus: "Business Hours",
    businessHours: "Business Hours",
    openingHours: "Business Hours",
    ratingCount: "Review Count",
    reviewsCount: "Review Count",
    reviewCount: "Review Count",
    employeeCount: "Employee Count",
    productCategories: "Product Categories",
    socialMedia: "Social Media",
    specializations: "Specializations",
    services: "Services",
    postalCode: "Postal Code",
    zipCode: "Zip Code",
    phoneNumber: "Phone Number",
    emailAddress: "Email Address",
    contactPerson: "Contact Person",
    annualTurnover: "Annual Turnover",
    boothNo: "Booth / Stall",
    stallNo: "Booth / Stall",
  };
  if (knownMap[key]) return knownMap[key];

  // Convert camelCase, snake_case or kebab-case into Title Case
  const clean = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return clean
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatAttributeValue(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val)) {
    if (val.length === 0) return "";
    if (val.every((item) => typeof item === "string" || typeof item === "number")) {
      return val.map((v) => String(v).trim()).filter(Boolean).join(", ");
    }
    return val
      .map((item) => {
        if (!item || typeof item !== "object") return String(item || "");
        if (item.platform && item.url) return `${item.platform}: ${item.url}`;
        if (item.name) {
          const parts = [item.name];
          if (item.title) parts.push(`(${item.title})`);
          if (item.phone) parts.push(item.phone);
          if (item.email) parts.push(item.email);
          return parts.join(" - ");
        }
        if (item.address) return item.address;
        if (item.number) return item.countryCode ? `${item.countryCode} ${item.number}` : item.number;
        return Object.entries(item)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
      })
      .filter(Boolean)
      .join("\n");
  }
  if (typeof val === "object") {
    if (val instanceof Date) return val.toLocaleDateString();
    if (val.street || val.city || val.state || val.country) {
      return formatAddressString(val);
    }
    const pairs = Object.entries(val)
      .map(([k, v]) => {
        const strVal = typeof v === "object" ? JSON.stringify(v) : String(v || "");
        return strVal ? `${formatAttributeLabel(k)}: ${strVal}` : "";
      })
      .filter(Boolean);
    return pairs.join(" · ");
  }
  return String(val).trim();
}

/**
 * Sweeps and collects 100% of discovered lead data into extraFields so no details are dropped.
 */
export function collectAllLeadAttributes(raw = {}, context = {}) {
  const extraFields = {};

  // Preserve any explicit user-added or already established extraFields
  const prior = { ...(raw.extraFields || {}), ...(context.existingExtraFields || {}) };

  const setAttr = (label, value) => {
    if (!label) return;
    if (isInternalKey(label)) return;
    const formatted = formatAttributeValue(value);
    if (
      formatted &&
      formatted !== "—" &&
      formatted !== "null" &&
      formatted !== "undefined" &&
      isCleanAttributeValue(formatted)
    ) {
      if (!extraFields[label]) {
        extraFields[label] = formatted;
      }
    }
  };

  // 1. Designation / Role
  const designation =
    context.designation ||
    raw.designation ||
    raw.Designation ||
    raw.role ||
    raw.title;
  if (designation) setAttr("Designation", designation);

  // 2. Contact details
  const phones =
    context.phones ||
    contactValues(
      {
        contact: raw.contact || raw.Contact || raw.phone || raw.phoneNumber,
        phones: raw.phones || raw.contactMethods?.phones || raw.profile?.phones,
      },
      "phone",
    );
  if (phones.length === 1) {
    setAttr("Primary Phone", phones[0]);
  } else if (phones.length > 1) {
    setAttr("Primary Phone", phones[0]);
    phones.slice(1).forEach((p, idx) => {
      setAttr(`Alternate Phone ${idx + 1}`, p);
    });
  }

  const emails =
    context.emails ||
    contactValues(
      {
        email: raw.email || raw.Email || raw.emailAddress,
        emails: raw.emails || raw.contactMethods?.emails || raw.profile?.emails,
      },
      "email",
    );
  if (emails.length === 1) {
    setAttr("Email", emails[0]);
  } else if (emails.length > 1) {
    setAttr("Email", emails[0]);
    emails.slice(1).forEach((e, idx) => {
      setAttr(`Alternate Email ${idx + 1}`, e);
    });
  }

  const fax = raw.profile?.fax || raw.fax || raw.Fax;
  if (fax) setAttr("Fax", fax);

  // 3. Location details
  const loc = context.loc || parseLocationDetails(raw);
  const city = context.city || loc.city;
  const state = context.state || loc.state;
  let country = context.country || loc.country;
  const postalCode = context.postalCode || loc.postalCode;
  const rawAddresses = Array.isArray(raw.addresses)
    ? raw.addresses
    : raw.address
      ? [raw.address]
      : raw.profile?.address
        ? [raw.profile.address]
        : [];
  const cleanAddresses =
    context.cleanAddresses ||
    rawAddresses.map(formatAddressString).filter(Boolean);

  const cityLower = String(city).trim().toLowerCase();
  const stateLower = String(state).trim().toLowerCase();
  const phoneStr = String(raw.contact || raw.phone || (phones && phones[0]) || "");
  const isUsCity =
    GLOBAL_CITIES[cityLower]?.country === "United States" ||
    Boolean(US_STATES[stateLower]) ||
    ["atlanta", "chicago", "new york", "los angeles", "houston", "phoenix", "dallas", "miami", "austin", "seattle", "denver", "boston", "san francisco", "las vegas"].includes(cityLower) ||
    phoneStr.startsWith("+1");

  if (isUsCity) {
    country = "United States";
  }

  if (city) setAttr("City / Hub", city);
  if (state) setAttr("State / Province", state);
  if (postalCode) setAttr("Zip / Postal Code", postalCode);
  if (country) {
    if (isUsCity || country !== "India") {
      extraFields["Country"] = country;
    } else if (!extraFields["Country"]) {
      extraFields["Country"] = country;
    }
  }

  if (raw.address && typeof raw.address === "object" && raw.address.street) {
    setAttr("Street Address", raw.address.street);
  }
  if (cleanAddresses.length > 0) {
    setAttr("Address", cleanAddresses[0]);
    if (cleanAddresses.length > 1) {
      cleanAddresses.slice(1).forEach((addr, idx) => {
        setAttr(`Additional Address ${idx + 1}`, addr);
      });
    }
  }

  // 4. Web & Social links
  const websites =
    raw.websites?.filter(Boolean) ||
    (raw.website ? [raw.website] : context.website ? [context.website] : []);
  if (websites.length === 1) {
    setAttr("Website", websites[0]);
  } else if (websites.length > 1) {
    setAttr("Website", websites[0]);
    websites.slice(1).forEach((w, idx) => {
      setAttr(`Alternate Website ${idx + 1}`, w);
    });
  }

  const sourceUrl = context.sourceUrl || raw.sourceUrl;
  if (sourceUrl) setAttr("Source URL", sourceUrl);
  if (raw.listingUrl) setAttr("Listing URL", raw.listingUrl);

  // 5. Business Profile details
  const profile = raw.profile || {};
  if (
    profile.businessName &&
    profile.businessName !== raw.companyName &&
    profile.businessName !== raw.company
  ) {
    setAttr("Business Name", profile.businessName);
  }
  const category = profile.category || raw.category || raw.Category;
  if (category) setAttr("Category", category);

  const businessType =
    profile.businessType || raw.businessType || raw.BusinessType;
  if (businessType) setAttr("Business Type", businessType);

  if (
    profile.yearsInBusiness !== null &&
    profile.yearsInBusiness !== undefined &&
    profile.yearsInBusiness !== ""
  ) {
    setAttr("Years in Business", `${profile.yearsInBusiness} years`);
  }
  if (
    profile.businessStarted !== null &&
    profile.businessStarted !== undefined &&
    profile.businessStarted !== ""
  ) {
    setAttr("Founded / Started", String(profile.businessStarted));
  }

  if (Array.isArray(profile.services) && profile.services.length > 0) {
    setAttr("Services", profile.services.join(", "));
  } else if (typeof profile.services === "string" && profile.services) {
    setAttr("Services", profile.services);
  }

  if (
    Array.isArray(profile.specializations) &&
    profile.specializations.length > 0
  ) {
    setAttr("Specializations", profile.specializations.join(", "));
  } else if (
    typeof profile.specializations === "string" &&
    profile.specializations
  ) {
    setAttr("Specializations", profile.specializations);
  }

  // Social media
  if (Array.isArray(profile.socialMedia) && profile.socialMedia.length > 0) {
    profile.socialMedia.forEach((sm) => {
      if (!sm) return;
      if (typeof sm === "string") {
        setAttr("Social Media", sm);
      } else if (typeof sm === "object" && sm.url) {
        const plat = sm.platform ? formatAttributeLabel(sm.platform) : "Social";
        setAttr(`${plat} URL`, sm.url);
      }
    });
  }

  // Contacts
  if (Array.isArray(profile.contacts) && profile.contacts.length > 0) {
    profile.contacts.forEach((c, idx) => {
      if (!c) return;
      const cName = c.name || `Contact ${idx + 1}`;
      const cDetails = [
        c.title ? `(${c.title})` : "",
        c.phone ? `Phone: ${c.phone}` : "",
        c.email ? `Email: ${c.email}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      setAttr(
        `Team Member ${idx + 1}`,
        cDetails ? `${cName} ${cDetails}` : cName,
      );
    });
  }

  // 6. Additional details (Map or plain Object)
  const details =
    raw.additionalDetails instanceof Map
      ? Object.fromEntries(raw.additionalDetails.entries())
      : raw.additionalDetails && typeof raw.additionalDetails === "object"
        ? raw.additionalDetails
        : {};

  if (details.rating !== undefined && details.rating !== null && details.rating !== "") {
    setAttr("Rating", `${details.rating} ★`);
  }
  if (details.ratingCount !== undefined && details.ratingCount !== null && details.ratingCount !== "") {
    setAttr("Reviews", `${details.ratingCount} reviews`);
  }
  const hours =
    details.openingStatus || details.openingHours || details.businessHours;
  if (hours) setAttr("Hours", hours);

  const gst =
    raw.gst ||
    raw.gstNo ||
    raw["GST No"] ||
    raw.gstin ||
    details.GSTIN ||
    details.gst;
  if (gst) setAttr("GST No", gst);

  const turnover =
    raw.turnover ||
    raw.Turnover ||
    details.annualTurnover ||
    details.turnover;
  if (turnover) setAttr("Annual Turnover", turnover);

  const booth = raw.booth || raw.boothNo || raw["Booth No"] || raw.stall;
  if (booth) setAttr("Booth / Stall", booth);

  const exhibition = raw.exhibition || raw.Exhibition;
  if (exhibition) setAttr("Exhibition", exhibition);

  const products =
    raw.products ||
    raw.Products ||
    details.productCategories ||
    details.products;
  if (products) setAttr("Products", products);

  // Dynamic scan of all remaining keys in additionalDetails
  for (const [key, val] of Object.entries(details)) {
    if (isInternalKey(key)) continue;
    if (
      [
        "rating",
        "ratingCount",
        "reviewsCount",
        "reviewCount",
        "openingStatus",
        "openingHours",
        "businessHours",
        "GSTIN",
        "gst",
        "annualTurnover",
        "turnover",
        "productCategories",
        "products",
        "structuredData",
      ].includes(key)
    ) {
      continue;
    }
    const label = formatAttributeLabel(key);
    if (!isInternalKey(label)) {
      setAttr(label, val);
    }
  }

  // Dynamic scan of all remaining keys in profile
  for (const [key, val] of Object.entries(profile)) {
    if (isInternalKey(key)) continue;
    if (
      [
        "businessName",
        "category",
        "businessType",
        "yearsInBusiness",
        "businessStarted",
        "fax",
        "socialMedia",
        "contacts",
        "services",
        "specializations",
      ].includes(key)
    ) {
      continue;
    }
    const label = formatAttributeLabel(key);
    if (!isInternalKey(label)) {
      setAttr(label, val);
    }
  }

  // 7. Dynamic scan of top-level raw
  for (const [key, val] of Object.entries(raw)) {
    if (isInternalKey(key)) continue;
    if (
      [
        "fullName",
        "name",
        "contactPerson",
        "contact_name",
        "company",
        "companyName",
        "organization",
        "contact",
        "Contact",
        "phone",
        "phones",
        "mobile",
        "phoneNumber",
        "email",
        "Email",
        "emails",
        "emailAddress",
        "website",
        "Website",
        "websites",
        "address",
        "Address",
        "addresses",
        "city",
        "City",
        "location",
        "state",
        "State",
        "country",
        "Country",
        "postalCode",
        "zip",
        "Zip Code / Postal Code",
        "designation",
        "Designation",
        "role",
        "title",
        "source",
        "sourceUrl",
        "listingUrl",
        "category",
        "Category",
        "businessType",
        "BusinessType",
        "turnover",
        "Turnover",
        "booth",
        "boothNo",
        "Booth No",
        "stall",
        "exhibition",
        "Exhibition",
        "products",
        "Products",
        "gst",
        "gstNo",
        "GST No",
        "gstin",
        "description",
        "notes",
      ].includes(key)
    ) {
      continue;
    }
    const label = formatAttributeLabel(key);
    if (!isInternalKey(label)) {
      setAttr(label, val);
    }
  }

  // Description / Notes
  if (raw.description) setAttr("Description", raw.description);

  // 8. Merge back any explicit prior custom extraFields so user edits always win
  for (const [key, val] of Object.entries(prior)) {
    if (isInternalKey(key)) continue;
    const formatted = formatAttributeValue(val);
    if (formatted && isCleanAttributeValue(formatted)) {
      if (key === "Country" && isUsCity && formatted.toLowerCase() === "india") {
        continue;
      }
      extraFields[key] = formatted;
    }
  }

  // 9. Check and parse full background dossier / public record report
  const dossierText =
    raw.description ||
    raw.rawSnippet ||
    raw.notes ||
    raw.text ||
    context.rawSnippet ||
    "";
  if (
    dossierText &&
    (dossierText.includes("Phone Numbers") ||
      dossierText.includes("Current Address") ||
      dossierText.includes("Also Seen As") ||
      dossierText.includes("Possible Relatives") ||
      dossierText.includes("Business Connections") ||
      dossierText.includes("Education and Employment") ||
      dossierText.includes("Background Profile"))
  ) {
    try {
      const fullDossier = parseFullDossierDetails(dossierText);
      for (const [k, v] of Object.entries(fullDossier)) {
        if (!extraFields[k] && v) {
          extraFields[k] = v;
        }
      }
    } catch {}
  }

  if (isUsCity) {
    extraFields["Country"] = "United States";
  }

  return extraFields;
}

/**
 * Validates whether a string is a real, accessible web URL (and not 'Manual Input' or notes)
 */
export function isValidWebUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "—") return false;
  // Any whitespace disqualifies it from being a single valid URL
  if (/\s/.test(trimmed)) return false;
  if (
    /^(manual.*|paragraph|text|auto\s*leads?|n\/?a|none|null|undefined|false|true|\d+)$/i.test(
      trimmed,
    )
  ) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.length > 8 && trimmed.includes(".");
  }
  return /^(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?$/i.test(trimmed);
}

/**
 * Ensures protocol is present on valid URLs
 */
export function formatWebUrl(url) {
  if (!isValidWebUrl(url)) return "";
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/**
 * Normalizes backend extracted leads and enriches City, State, Country, and Email
 */
export function normalizeBackendLeads(data, sourceUrl = "") {
  const list = Array.isArray(data)
    ? data
    : [
        data?.leads,
        data?.data,
        data?.results,
        data?.extractedLeads,
        data?.items,
      ].find(Array.isArray) ||
      (data && (
        data.fullName ||
        data.companyName ||
        data.company ||
        data.name ||
        data.profile?.businessName ||
        data.sourceUrl
      )
        ? [data]
        : []);

  return list.map((item, i) => {
    const raw =
      item.data && typeof item.data === "object"
        ? { ...item, ...item.data }
        : item;

    // 1. Resolve Company Name (including backend v3 profile.businessName)
    const company =
      raw.company ||
      raw["Company Name"] ||
      raw.companyName ||
      raw.organization ||
      raw.profile?.businessName ||
      raw.profile?.companyName ||
      raw.additionalDetails?.businessName ||
      "";

    // 2. Resolve Full Name / Contact Person
    const rawFullName =
      raw.fullName ||
      raw["Full Name"] ||
      raw.name ||
      raw.contactPerson ||
      raw.contact_name ||
      raw.profile?.contacts?.[0]?.name ||
      "";
    const fullName = String(rawFullName)
      .replace(/^(?:full\s*name|name)\s*:\s*/i, "")
      .trim();

    // 3. Resolve Emails (supports string, { address }, { value }, etc.)
    let emails = contactValues(
      {
        email: raw.email || raw.Email || raw.emailAddress,
        emails: raw.emails || raw.contactMethods?.emails || raw.profile?.emails,
      },
      "email",
    );

    // 4. Resolve Phones (supports string, { number, countryCode }, { value, dial }, etc.)
    const phones = contactValues(
      {
        contact:
          raw.contact ||
          raw.Contact ||
          raw.phone ||
          raw.mobile ||
          raw.phoneNumber,
        phones:
          raw.phones ||
          raw.contactMethods?.phones ||
          raw.profile?.phones,
      },
      "phone",
    );

    // 5. Parse location details
    const loc = parseLocationDetails(raw);
    const city = loc.city;
    const country = loc.country || "";
    const state = loc.state;
    const postalCode = loc.postalCode;

    // 6. Guarantee clean string addresses (NEVER objects!)
    const rawAddresses = Array.isArray(raw.addresses)
      ? raw.addresses
      : (raw.address ? [raw.address] : (raw.profile?.address ? [raw.profile.address] : []));
    const cleanAddresses = rawAddresses.map(formatAddressString).filter(Boolean);

    // If emails still empty, parse from snippet or description or addresses
    if (emails.length === 0) {
      emails = extractEmailsFromText([
        raw.rawSnippet,
        raw.description,
        raw.notes,
        raw.text,
        ...cleanAddresses,
      ].join(" "));
    }

    const designation =
      raw.designation || raw.Designation || raw.role || raw.title || "";
    const rawWebCandidate =
      raw.websites?.[0] ||
      raw.website ||
      raw.Website ||
      raw.profile?.website ||
      "";
    const website = isValidWebUrl(rawWebCandidate) ? rawWebCandidate : "";
    const cleanSourceUrl = isValidWebUrl(raw.sourceUrl)
      ? raw.sourceUrl
      : isValidWebUrl(sourceUrl)
        ? sourceUrl
        : "";
    const extraFields = collectAllLeadAttributes(raw, {
      city,
      country,
      state,
      postalCode,
      loc,
      cleanAddresses,
      phones,
      emails,
      website,
      designation,
      sourceUrl: cleanSourceUrl,
      existingExtraFields: raw.extraFields,
    });

    const displayFullName = String(fullName || company || `Lead #${i + 1}`)
      .replace(/^(?:full\s*name|name)\s*:\s*/i, "")
      .trim();
    const displayCompany = String(company || fullName || "")
      .replace(/^(?:company(?:\s*name)?)\s*:\s*/i, "")
      .trim();

    const isParagraphSource =
      raw.source === "Paragraph" ||
      raw.sourceUrl === "Manual Input" ||
      !cleanSourceUrl;
    const source = isParagraphSource ? "Paragraph" : (raw.source || "Website URL");

    return {
      id: raw.id || raw._id || `backend-extracted-${Date.now()}-${i}`,
      dbId: String(raw._id || raw.id || raw.dbId || ""),
      fullName: displayFullName,
      company: displayCompany,
      contact: phones[0] || "",
      email: emails[0] || "",
      phones,
      emails,
      websites: raw.websites?.filter(isValidWebUrl) || (website ? [website] : []),
      addresses: cleanAddresses,
      city,
      country,
      state,
      postalCode,
      designation,
      website,
      source,
      sourceUrl: cleanSourceUrl,
      status: ["Created", "Imported"].includes(raw.status)
        ? "Created"
        : raw.status === "Failed"
          ? "Failed"
          : "Pending Review",
      createdOn:
        raw.createdOn ||
        (raw.createdAt
          ? new Date(raw.createdAt).toLocaleString("en-IN")
          : new Date().toLocaleString("en-IN")),
      rawSnippet:
        raw.rawSnippet ||
        raw.snippet ||
        raw.text ||
        [displayFullName, displayCompany, ...phones, ...emails].filter(Boolean).join(" · "),
      notes: raw.notes || raw.description || "",
      extraFields,
    };
  });
}

/**
 * Check if two extracted lead records represent the exact same entity.
 */
export function areLeadsDuplicate(a, b) {
  if (!a || !b) return false;

  // 1. Exact Database ID or Client ID match
  const aId = String(a._id || a.id || a.dbId || "").trim();
  const bId = String(b._id || b.id || b.dbId || "").trim();
  if (aId && bId && aId === bId) return true;

  // 2. Exact dedupeKey match (MongoDB sha256)
  const aDedupe = (a.dedupeKey || a.rawSnippetDedupeKey || "").trim();
  const bDedupe = (b.dedupeKey || b.rawSnippetDedupeKey || "").trim();
  if (aDedupe && bDedupe && aDedupe === bDedupe) return true;

  // 3. Comprehensive phone comparison across all contact/phone fields
  const getCleanPhoneList = (l) => {
    const list = [];
    const collect = (val) => {
      if (!val) return;
      if (typeof val === "string") {
        const d = val.replace(/\D/g, "");
        if (d.length >= 7) list.push(d);
      } else if (typeof val === "object") {
        const num = val.number || val.value || val.raw || val.contact || val.phone || "";
        const d = String(num).replace(/\D/g, "");
        if (d.length >= 7) list.push(d);
      }
    };
    collect(l.contact);
    collect(l.phone);
    collect(l.extraFields?.["Primary Phone"]);
    (Array.isArray(l.phones) ? l.phones : []).forEach(collect);
    return list;
  };
  const aPhones = getCleanPhoneList(a);
  const bPhones = getCleanPhoneList(b);
  const phonesMatch = aPhones.some((ad) =>
    bPhones.some(
      (bd) =>
        ad === bd ||
        (ad.length > bd.length && ad.endsWith(bd)) ||
        (bd.length > ad.length && bd.endsWith(ad)),
    ),
  );

  // 4. Comprehensive email match across all email fields
  const getCleanEmailList = (l) => {
    const list = [];
    const collect = (val) => {
      if (!val) return;
      const str = typeof val === "string" ? val : val.address || val.value || val.email || "";
      const clean = String(str).trim().toLowerCase();
      if (clean && clean.includes("@")) list.push(clean);
    };
    collect(l.email);
    collect(l.extraFields?.["Email"]);
    (Array.isArray(l.emails) ? l.emails : []).forEach(collect);
    return list;
  };
  const aEmails = getCleanEmailList(a);
  const bEmails = getCleanEmailList(b);
  const emailsMatch = aEmails.some((ae) => bEmails.includes(ae));

  if (phonesMatch || emailsMatch) return true;

  // 5. Full Name & Company Name matching (intelligent & flexible)
  const aName = (a.fullName || a.name || "").trim().toLowerCase();
  const bName = (b.fullName || b.name || "").trim().toLowerCase();
  const aComp = (a.company || a.companyName || a.profile?.businessName || "").trim().toLowerCase();
  const bComp = (b.company || b.companyName || b.profile?.businessName || "").trim().toLowerCase();

  const validName = aName.length >= 3 && !aName.startsWith("lead #");
  const validComp = aComp.length >= 3;

  if (validName && validComp && aName === bName && (aComp === bComp || aComp.includes(bComp) || bComp.includes(aComp))) return true;

  // 6. Source URL / Website match
  const cleanUrl = (u) =>
    (u || "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, "")
      .replace(/\/+$/, "");
  const aSource = cleanUrl(a.sourceUrl);
  const bSource = cleanUrl(b.sourceUrl);
  const aWeb = cleanUrl(a.website || (Array.isArray(a.websites) ? a.websites[0] : ""));
  const bWeb = cleanUrl(b.website || (Array.isArray(b.websites) ? b.websites[0] : ""));

  const urlsMatch =
    (aSource && bSource && aSource === bSource && !aSource.includes("web-extract.local") && !aSource.includes("localhost")) ||
    (aWeb && bWeb && aWeb === bWeb && !aWeb.includes("localhost"));

  if (urlsMatch) {
    if ((validName && aName === bName) || (validComp && aComp === bComp)) return true;
    if (!validName && !validComp) return true;
    if (validName && !validComp) return true;
    if (!validName && validComp) return true;
  }

  return false;
}

/**
 * Deduplicate an array of leads, prioritizing real database documents over temporary client previews.
 */
export function deduplicateLeads(leadsList) {
  if (!Array.isArray(leadsList)) return [];
  const unique = [];

  for (const item of leadsList) {
    if (!item) continue;
    const matchIndex = unique.findIndex((u) => areLeadsDuplicate(u, item));
    if (matchIndex === -1) {
      unique.push(item);
    } else {
      const existing = unique[matchIndex];
      const isTempId = (id) =>
        !id ||
        String(id).startsWith("backend-extracted-") ||
        String(id).startsWith("al-") ||
        String(id).startsWith("url-lead-") ||
        String(id).startsWith("extracted-");

      const existingHasDb = Boolean(existing._id || (existing.dbId && !isTempId(existing.dbId)));
      const itemHasDb = Boolean(item._id || (item.dbId && !isTempId(item.dbId)));

      // If new item is from the real database and existing was a temporary client preview, replace it
      if (!existingHasDb && itemHasDb) {
        unique[matchIndex] = { ...existing, ...item };
      } else if (existingHasDb && !itemHasDb) {
        // Existing is already from database, merge missing attributes from item
        unique[matchIndex] = { ...item, ...existing };
      } else {
        // Keep the more detailed or recent record
        unique[matchIndex] = { ...item, ...existing };
      }
    }
  }

  return unique;
}
