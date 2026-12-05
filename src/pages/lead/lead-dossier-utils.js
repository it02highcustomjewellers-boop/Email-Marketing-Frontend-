import {
  User,
  MapPin,
  PhoneCall,
  Mail,
  Home,
  Briefcase,
  GraduationCap,
  Building2,
  Users,
  UserCheck,
  History,
  Star,
  Globe,
  Sparkles,
  FileText,
} from "lucide-react";
import {
  parseFullDossierDetails,
  JUNK_DOSSIER_TEXT_REGEX,
  isValidPersonName,
} from "./auto-lead-parser.js";
import { isValidWebUrl, cleanLeadFullName } from "./extracted-lead-mapping.js";

export { cleanLeadFullName };

export const ATTRIBUTE_CATEGORIES = [
  {
    id: "personal",
    label: "Personal Information",
    icon: User,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-50/80 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/50",
    match: (k) => /^(full name|first name|middle name|last name|age|date of birth|dob|also seen|profile note|tags|personal|gender)/i.test(k),
  },
  {
    id: "current_address",
    label: "Current Address",
    icon: MapPin,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50/80 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/50",
    match: (k) => /^(current (residence|street|city|state|zip|country)|residence|county$|residency period|street address|city$|state$|state code|zip code|country$|area|postal code)/i.test(k),
  },
  {
    id: "phones",
    label: "Phone Numbers",
    icon: PhoneCall,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/50",
    match: (k) => /^(primary phone|alternate phone|phone \d+|other known phone|wireless|landline|mobile|contact|cell|whatsapp|all known phones|primary phone carrier|primary phone type)/i.test(k),
  },
  {
    id: "emails",
    label: "Email Addresses",
    icon: Mail,
    color: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-50/80 dark:bg-teal-950/40 border-teal-200/80 dark:border-teal-800/50",
    match: (k) => /email/i.test(k),
  },
  {
    id: "property",
    label: "Property Details",
    icon: Home,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/50",
    match: (k) => /^(property|bedrooms?|bathrooms?|year built|estimated|last sale|occupancy|ownership|square feet|apn|subdivision|school district|lot square|property class|land use|parcel)/i.test(k),
  },
  {
    id: "employment",
    label: "Employment History",
    icon: Briefcase,
    color: "text-orange-600 dark:text-orange-400",
    bg: "bg-orange-50/80 dark:bg-orange-950/40 border-orange-200/80 dark:border-orange-800/50",
    match: (k) => /^(current employer|employer|job title|employment|industry|designation|role|tenure|work experience|previous employer|previous job title)/i.test(k),
  },
  {
    id: "relatives",
    label: "Relatives & Family",
    icon: Users,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50/80 dark:bg-violet-950/40 border-violet-200/80 dark:border-violet-800/50",
    match: (k) => /^(spouse|immediate family|extended relatives|relative|family|children|parents|possible spouse|possible relatives|total relatives|marital status)/i.test(k),
  },
  {
    id: "associates",
    label: "Associates & Network",
    icon: UserCheck,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-50/80 dark:bg-purple-950/40 border-purple-200/80 dark:border-purple-800/50",
    match: (k) => /^(primary associates|other known associates|associate|possible associates|total associates|roommate|network)/i.test(k),
  },
  {
    id: "previous_addresses",
    label: "Previous Addresses",
    icon: History,
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/50",
    match: (k) => /^(previous (location|locations|address|addresses)|previous address \d+)/i.test(k),
  },
  {
    id: "background",
    label: "Background & Summary",
    icon: FileText,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50/80 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/50",
    match: (k) => /^(profile summary|background|dossier|summary)/i.test(k),
  },
  {
    id: "education",
    label: "Education History",
    icon: GraduationCap,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50/80 dark:bg-cyan-950/40 border-cyan-200/80 dark:border-cyan-800/50",
    match: (k) => /^(college|degree|field of study|education|university|school|alumni)/i.test(k),
  },
  {
    id: "business",
    label: "Business Connections",
    icon: Building2,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/50",
    match: (k) => /^(business connection|corporate affiliation|category|turnover|gst|cin|pan|booth|stall|specialization|company type|business category)/i.test(k),
  },
  {
    id: "reviews_hours",
    label: "Ratings & Hours",
    icon: Star,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/50",
    match: (k) =>
      !/attribution|review\s*status|debug|internal|audit/i.test(k) &&
      (/^(rating|reviews?|review\s*count|hours?|business\s*hours?|opening\s*(hours?|status)?)$/i.test(k) ||
        /\b(rating|stars?|operating\s*hours|business\s*hours)\b/i.test(k)),
  },
  {
    id: "web",
    label: "Web & Social",
    icon: Globe,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50/80 dark:bg-cyan-950/40 border-cyan-200/80 dark:border-cyan-800/50",
    match: (k) => /website|url|source|listing|facebook|instagram|linkedin|twitter|linktree|social/i.test(k),
  },
  {
    id: "other",
    label: "Other Details",
    icon: Sparkles,
    color: "text-slate-600 dark:text-slate-400",
    bg: "bg-slate-50/80 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-800",
    match: () => true,
  },
];

const KNOWN_US_CITIES = new Set([
  "atlanta", "new york", "los angeles", "chicago", "houston", "phoenix", "philadelphia",
  "san antonio", "san diego", "dallas", "san jose", "austin", "southampton", "miami",
  "san francisco", "boston", "seattle", "denver", "las vegas", "orlando", "detroit",
  "minneapolis", "portland", "charlotte", "tampa", "nashville", "salt lake city",
  "niles", "morton grove", "cook county"
]);

const KNOWN_US_STATES = new Set([
  "al", "ak", "az", "ar", "ca", "co", "ct", "de", "fl", "ga", "hi", "id", "il", "in", "ia",
  "ks", "ky", "la", "me", "md", "ma", "mi", "mn", "ms", "mo", "mt", "ne", "nv", "nh", "nj",
  "nm", "ny", "nc", "nd", "oh", "ok", "or", "pa", "ri", "sc", "sd", "tn", "tx", "ut", "vt",
  "va", "wa", "wv", "wi", "wy", "georgia", "california", "texas", "florida", "new york",
  "illinois", "pennsylvania", "ohio", "michigan", "north carolina", "new jersey", "virginia",
  "washington", "arizona", "massachusetts", "tennessee", "indiana", "missouri", "maryland",
  "wisconsin", "colorado", "minnesota", "south carolina", "alabama", "louisiana", "kentucky",
  "oregon", "oklahoma", "connecticut", "utah", "iowa", "nevada", "arkansas", "mississippi",
  "kansas", "new mexico", "nebraska", "idaho", "west virginia", "hawaii", "new hampshire",
  "maine", "rhode island", "montana", "delaware", "south dakota", "north dakota", "alaska", "vermont", "wyoming"
]);

/**
 * Detects and purges legacy mock/placeholder fields (like Karachi University, Asurion, etc.)
 * that were mistakenly attached to unrelated leads.
 */
export function sanitizeContaminatedMockFields(attrs, lead) {
  if (!attrs || typeof attrs !== "object") return attrs || {};
  const leadName = String(
    lead?.fullName ||
    lead?.data?.["Full Name"] ||
    lead?.data?.Name ||
    lead?.company ||
    lead?.companyName ||
    lead?.profile?.businessName ||
    ""
  ).toLowerCase();

  const isActualMikeJooma = leadName.includes("jooma") || (leadName.includes("mike") && !leadName.includes("service"));
  if (isActualMikeJooma) return attrs;

  const isHcjCompany = leadName.includes("high custom");

  const cleaned = {};
  for (const [k, v] of Object.entries(attrs)) {
    const vStr = String(v || "");
    if (
      vStr.includes("Karachi University") ||
      vStr.includes("Asurion") ||
      vStr.includes("Arena Tower Two") ||
      vStr.includes("The Diamond Powerhouse") ||
      vStr.includes("A Focus Construction") ||
      vStr.includes("Dinar Jooma") ||
      vStr.includes("Aliya Jooma") ||
      vStr.includes("Rafi Jooma") ||
      vStr.includes("Moizz Jooma") ||
      vStr.includes("Mona Jooma") ||
      vStr.includes("Zahir Jooma") ||
      vStr.includes("Asha Jassani") ||
      vStr.includes("Gretchen Wilkie") ||
      vStr.includes("Bonnie Patel") ||
      vStr.includes("Amirbanu Muhammad") ||
      vStr.includes("Senior Manager Us And Asia Supply Chain") ||
      vStr.includes("13 years 3 months (PRESENT)")
    ) {
      continue; // Drop contaminated mock field!
    }
    if (isHcjCompany) {
      if (
        vStr.includes("3255 Peachtree") ||
        vStr.includes("4201 Wieuca") ||
        vStr.includes("2840 Peachtree") ||
        vStr.includes("19,081,400") ||
        vStr.includes("74,000 Sq Ft") ||
        vStr.includes("678)828-1569") ||
        vStr.includes("Non-Owner Occupied • Corporate")
      ) {
        continue;
      }
    }
    if ((k === "Full Name" || k === "Name") && /mike\s+jooma/i.test(vStr)) {
      continue;
    }
    if (k === "First Name" && /^mike$/i.test(vStr)) {
      continue;
    }
    if (k === "Last Name" && /^jooma$/i.test(vStr)) {
      continue;
    }
    cleaned[k] = v;
  }
  return cleaned;
}

export { JUNK_DOSSIER_TEXT_REGEX, isValidPersonName };

export function splitRespectingParens(s) {
  if (!s || typeof s !== 'string') return [];
  const items = [];
  let current = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if ((ch === ',' || ch === ';' || ch === '\n') && depth === 0) {
      if (current.trim()) items.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

/**
 * Robustly sanitizes lead attributes:
 * 1. Purges scraped junk/property specs from Relatives, Family, Spouse & Associates
 * 2. Unpacks lumped "Alternate Phone Numbers" into distinct, individual Alternate Phone fields
 * 3. De-duplicates phone numbers and preserves richer carrier info
 * 4. Cleans leaked notes, area codes, and section bleed
 */
export function sanitizeLeadDossierAttributes(attrs, lead = null) {
  if (!attrs || typeof attrs !== 'object') return {};
  const initial = sanitizeContaminatedMockFields(attrs, lead);
  const cleaned = { ...initial };

  // 1. Purge junk from Family, Relatives, Spouse & Associates
  for (const [key, val] of Object.entries(cleaned)) {
    const k = key.toLowerCase();
    const vStr = String(val || '').trim();

    if (vStr.includes('Public Records Data') || JUNK_DOSSIER_TEXT_REGEX.test(vStr)) {
      if (/spouse|husband|wife/i.test(k)) {
        delete cleaned[key];
        continue;
      }
      if (/relatives?|family|associates?|network|roommate/i.test(k)) {
        const subItems = vStr.split(/[,;\n]/).map((s) => s.trim()).filter(isValidPersonName);
        if (subItems.length > 0) {
          cleaned[key] = subItems.slice(0, 5).join(', ');
        } else {
          delete cleaned[key];
        }
        continue;
      }
    }

    if (/spouse|husband|wife/i.test(k)) {
      if (!isValidPersonName(vStr)) {
        delete cleaned[key];
      }
      continue;
    }

    if (/relatives?|family|associates?|network|roommate/i.test(k)) {
      if (!isValidPersonName(vStr)) {
        const subItems = splitRespectingParens(vStr).filter(isValidPersonName);
        if (subItems.length > 0) {
          cleaned[key] = subItems.join(', ');
        } else {
          delete cleaned[key];
        }
      }
    }
  }

  // Purge fake relation notes (e.g. area codes like "847", "Sponsored", ads, or state names like "Illinois")
  if (cleaned['Profile Note / Relation']) {
    const pNote = String(cleaned['Profile Note / Relation']).trim();
    if (
      /^\d+$/.test(pNote) ||
      pNote.length <= 3 ||
      /sponsored|truthfinder|instantcheckmate|intelius|peoplefinders|ancestry|report|ad|advertise|review|warning|verify|browser/i.test(pNote) ||
      /^(?:illinois|georgia|texas|california|florida|new york|cook county)$/i.test(pNote)
    ) {
      delete cleaned['Profile Note / Relation'];
    }
  }

  // Ensure Middle Name is separated if Full Name has 3 parts or aliases contain middle name
  if (cleaned['Full Name'] && (!cleaned['Middle Name'] || !cleaned['Last Name'])) {
    const rawFn = String(cleaned['Full Name']).trim();
    const parts = rawFn.split(/\s+/).filter(Boolean);
    if (parts.length === 3) {
      if (!cleaned['First Name']) cleaned['First Name'] = parts[0];
      cleaned['Middle Name'] = parts[1];
      cleaned['Last Name'] = parts[2];
    } else if (parts.length > 3) {
      if (!cleaned['First Name']) cleaned['First Name'] = parts[0];
      cleaned['Middle Name'] = parts.slice(1, -1).join(' ');
      cleaned['Last Name'] = parts[parts.length - 1];
    }
  }
  if (!cleaned['Middle Name'] && cleaned['Also Seen As (Aliases)'] && cleaned['First Name']) {
    const aliases = String(cleaned['Also Seen As (Aliases)']).split(/[,;]/).map((s) => s.trim());
    for (const aka of aliases) {
      const parts = aka.split(/\s+/);
      if (parts.length === 3 && parts[0].toLowerCase() === cleaned['First Name'].toLowerCase()) {
        cleaned['Middle Name'] = parts[1];
        break;
      }
    }
  }

  // Clean leaked text in Previous Locations
  if (cleaned['Previous Locations']) {
    const pLoc = String(cleaned['Previous Locations']);
    const cutIdx = pLoc.search(/;\s*(?:Relatives|Possible Relatives|Associates|Is\s+[A-Za-z\s]+Currently\s+Married|Current Employment|Sponsored)/i);
    if (cutIdx !== -1) {
      cleaned['Previous Locations'] = pLoc.slice(0, cutIdx).trim();
    }
  }

  // 2. Separate and de-duplicate phone numbers
  const lumpedPhoneKeys = Object.keys(cleaned).filter((k) =>
    /alternate\s*phone\s*numbers|other\s*phone\s*numbers|other\s*known\s*phones|all\s*phones/i.test(k)
  );

  const lumpedPhonesFound = [];
  for (const lk of lumpedPhoneKeys) {
    const val = cleaned[lk];
    if (val && typeof val === 'string') {
      const matches = val.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}(?:\s*\([^)]*\))?/g) || [];
      lumpedPhonesFound.push(...matches.map((m) => m.trim()));
    }
    delete cleaned[lk];
  }

  const existingPhonesDigits = new Map();
  for (const [k, v] of Object.entries(cleaned)) {
    if (/phone|mobile|cell|wireless|contact/i.test(k) && typeof v === 'string') {
      const digits = v.replace(/\D/g, '');
      if (digits.length >= 7) {
        const last10 = digits.slice(-10);
        existingPhonesDigits.set(last10, {
          key: k,
          value: v,
          hasCarrier: /\([a-zA-Z\s•–-]+\)/.test(v),
        });
      }
    }
  }

  let altIndex = 1;
  for (const p of lumpedPhonesFound) {
    const digits = p.replace(/\D/g, '');
    if (digits.length < 7) continue;
    const last10 = digits.slice(-10);
    const existing = existingPhonesDigits.get(last10);

    if (existing) {
      const pHasCarrier = /\([a-zA-Z\s•–-]+\)/.test(p);
      if (pHasCarrier && !existing.hasCarrier) {
        cleaned[existing.key] = p;
        existing.value = p;
        existing.hasCarrier = true;
      }
    } else {
      while (cleaned[`Alternate Phone ${altIndex}`]) {
        altIndex++;
      }
      const newKey = `Alternate Phone ${altIndex}`;
      cleaned[newKey] = p;
      existingPhonesDigits.set(last10, {
        key: newKey,
        value: p,
        hasCarrier: /\([a-zA-Z\s•–-]+\)/.test(p),
      });
      altIndex++;
    }
  }

  // De-duplicate all Alternate Phone X fields
  const seenAlternateDigits = new Map();
  for (const [k, v] of Object.entries(cleaned)) {
    if (/^alternate\s*phone\s*\d+/i.test(k) && typeof v === 'string') {
      const digits = v.replace(/\D/g, '');
      if (digits.length >= 7) {
        const last10 = digits.slice(-10);
        if (seenAlternateDigits.has(last10)) {
          const prevKey = seenAlternateDigits.get(last10);
          const currentHasCarrier = /\([a-zA-Z\s•–-]+\)/.test(v);
          const prevHasCarrier = /\([a-zA-Z\s•–-]+\)/.test(cleaned[prevKey]);
          if (currentHasCarrier && !prevHasCarrier) {
            cleaned[prevKey] = v;
          }
          delete cleaned[k];
        } else {
          seenAlternateDigits.set(last10, k);
        }
      }
    }
  }

  return cleaned;
}

/**
 * Gathers and normalizes ALL available rich attributes for any lead
 * whether from MongoDB backend, localStorage, profile.fieldSources, or dynamic dossier text.
 */
export function getComprehensiveLeadAttributes(lead) {
  if (!lead) return {};
  let combined = {};

  // 1. Check lead.profile?.fieldSources
  if (lead.profile?.fieldSources && typeof lead.profile.fieldSources === "object") {
    try {
      const sources =
        lead.profile.fieldSources instanceof Map
          ? Object.fromEntries(lead.profile.fieldSources)
          : lead.profile.fieldSources;
      combined = { ...combined, ...sources };
    } catch {}
  }

  // 2. Check lead.extraFields
  if (lead.extraFields && typeof lead.extraFields === "object") {
    combined = { ...combined, ...lead.extraFields };
  }

  // 3. Check browser localStorage under all associated IDs
  const lookupIds = [lead._id, lead.leadId, lead.id, lead.dbId].filter(Boolean);
  for (const id of lookupIds) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const raw = window.localStorage.getItem(`hcj-rich-lead-fields:${id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            const sanitizedParsed = sanitizeContaminatedMockFields(parsed, lead);
            combined = { ...combined, ...sanitizedParsed };
            if (Object.keys(sanitizedParsed).length !== Object.keys(parsed).length) {
              try {
                window.localStorage.setItem(`hcj-rich-lead-fields:${id}`, JSON.stringify(sanitizedParsed));
              } catch {}
            }
          }
        }
      }
    } catch {}
  }

  // 4. Dynamic extraction fallback from text/description/remarks if attributes are sparse
  const textCandidates = [
    lead.profile?.description,
    lead.profile?.fieldSources?.Description,
    lead.data?.Remarks,
    lead.data?.Notes,
    lead.data?.Description,
    lead.notes,
    lead.description,
    lead.rawSnippet,
    lead.text,
  ].filter((t) => typeof t === "string" && t.trim().length > 35);

  if (textCandidates.length > 0 && Object.keys(combined).length < 25) {
    for (const text of textCandidates) {
      try {
        const parsed = parseFullDossierDetails(text);
        if (parsed && Object.keys(parsed).length > 0) {
          combined = { ...parsed, ...combined };
          // Cache to localStorage for fast future loads
          if (lead._id && typeof window !== "undefined" && window.localStorage) {
            try {
              window.localStorage.setItem(`hcj-rich-lead-fields:${lead._id}`, JSON.stringify(combined));
            } catch {}
          }
          if (lead.leadId && typeof window !== "undefined" && window.localStorage) {
            try {
              window.localStorage.setItem(`hcj-rich-lead-fields:${lead.leadId}`, JSON.stringify(combined));
            } catch {}
          }
        }
      } catch {}
    }
  }

  // 5. Ensure core fields are mapped to friendly labels if missing
  const rawFullName =
    lead.data?.["Full Name"] ||
    lead.fullName ||
    lead.data?.Name ||
    combined["Full Name"] ||
    "";
  const rawCompany =
    lead.data?.["Company Name"] ||
    lead.data?.Company ||
    lead.profile?.businessName ||
    lead.company ||
    combined.Company ||
    combined["Company Name"] ||
    "";

  const cleanedFullName = cleanLeadFullName(rawFullName, rawCompany);
  if (cleanedFullName) combined["Full Name"] = cleanedFullName;

  const parts = String(cleanedFullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length > 0 && !combined["First Name"]) combined["First Name"] = parts[0];
  if (parts.length > 1 && !combined["Last Name"]) combined["Last Name"] = parts[parts.length - 1];

  const company =
    lead.data?.["Company Name"] ||
    lead.data?.Company ||
    lead.profile?.businessName ||
    lead.company ||
    combined.Company ||
    combined["Company Name"] ||
    combined["Current Employer / Company"] ||
    "";
  if (company && !combined["Company"]) combined["Company"] = company;

  const city =
    lead.data?.City ||
    lead.profile?.city ||
    lead.profile?.address?.city ||
    lead.city ||
    combined.City ||
    combined["Current Residence City"] ||
    "";
  if (city && !combined["City"]) combined["City"] = city;

  const state =
    lead.data?.State ||
    lead.profile?.state ||
    lead.profile?.address?.state ||
    lead.state ||
    combined.State ||
    combined["Current Residence State"] ||
    "";
  if (state && !combined["State"]) combined["State"] = state;

  let country =
    lead.data?.Country ||
    lead.profile?.country ||
    lead.profile?.address?.country ||
    lead.country ||
    combined.Country ||
    "";

  // Intelligently correct false "India" attribution for obvious US / international leads
  const cityLower = String(city).trim().toLowerCase();
  const stateLower = String(state).trim().toLowerCase();
  const phoneVal = String(
    lead.contactMethods?.phones?.[0]?.value ||
    lead.data?.Contact ||
    combined["Primary Phone"] ||
    lead.contact ||
    ""
  ).trim();
  const addrStr = String(
    combined["Address"] ||
    combined["Current Residence Address"] ||
    combined["Current Street Address"] ||
    lead.data?.Address ||
    lead.profile?.address ||
    ""
  ).toLowerCase();

  const isUsSignal =
    KNOWN_US_CITIES.has(cityLower) ||
    KNOWN_US_STATES.has(stateLower) ||
    phoneVal.startsWith("+1") ||
    String(lead.contactMethods?.phones?.[0]?.dial) === "+1" ||
    Array.from(KNOWN_US_CITIES).some((c) => addrStr.includes(c)) ||
    /\b(?:ga|ca|ny|tx|fl|il|wa|co|ma|az|nv|nc|georgia|california|new york|texas|florida|illinois)\b/i.test(addrStr);

  const isUkSignal =
    ["london", "birmingham", "manchester", "leeds", "glasgow", "liverpool"].includes(cityLower) ||
    phoneVal.startsWith("+44") ||
    /\b(?:united kingdom|uk|england|scotland|wales)\b/i.test(addrStr);

  const isUaeSignal =
    ["dubai", "abu dhabi", "sharjah", "ajman"].includes(cityLower) ||
    phoneVal.startsWith("+971") ||
    /\b(?:uae|united arab emirates|dubai|abu dhabi)\b/i.test(addrStr);

  const isIndiaSignal =
    ["surat", "mumbai", "delhi", "ahmedabad", "jaipur", "pune", "bangalore", "bengaluru", "kolkata", "hyderabad", "chennai", "rajkot", "vadodara"].includes(cityLower) ||
    phoneVal.startsWith("+91") ||
    /\b(?:gujarat|maharashtra|rajasthan|karnataka|delhi|india|bharat)\b/i.test(addrStr);

  if (isUsSignal) {
    country = "United States";
    combined["Country"] = "United States";
    if (combined["Current Country"]) combined["Current Country"] = "United States";
  } else if (isUkSignal) {
    country = "United Kingdom";
    combined["Country"] = "United Kingdom";
  } else if (isUaeSignal) {
    country = "United Arab Emirates";
    combined["Country"] = "United Arab Emirates";
  } else if (isIndiaSignal) {
    country = "India";
    combined["Country"] = "India";
  } else if (country) {
    if (!combined["Country"]) combined["Country"] = country;
  }

  // Contact methods
  const primaryPhone =
    lead.contactMethods?.phones?.[0]?.value
      ? `${lead.contactMethods.phones[0].dial || ""} ${lead.contactMethods.phones[0].value}`.trim()
      : lead.data?.Contact || lead.data?.Phone || combined["Primary Phone"] || "";
  if (primaryPhone && !combined["Primary Phone"]) combined["Primary Phone"] = primaryPhone;

  const primaryEmail =
    lead.contactMethods?.emails?.[0]?.value ||
    lead.data?.Email ||
    combined["Primary Email"] ||
    combined.Email ||
    "";
  if (primaryEmail && !combined["Primary Email"]) combined["Primary Email"] = primaryEmail;

  // 6. Filter out internal noise, debug keys, and null/empty attributes
  const cleaned = {};
  for (const [k, v] of Object.entries(combined)) {
    if (!k || v === undefined || v === null) continue;
    const str = String(v).trim();
    if (!str || /^(?:n\/?a|—|null|undefined|none|false)$/i.test(str)) continue;
    if (str.includes("[object Object]")) continue;
    if (/attribution|reviewStatus|provenance|evidence|debug|internal|audit|fieldSource/i.test(k)) continue;
    if (k.toLowerCase() === "description" && str.length > 200) continue; // Keep large paragraph in dedicated notes section
    cleaned[k] = str;
  }

  const fullySanitized = sanitizeLeadDossierAttributes(cleaned, lead);

  // If cached in localStorage, update cache with sanitized version
  const updateIds = [lead._id, lead.leadId, lead.id, lead.dbId].filter(Boolean);
  if (updateIds.length > 0 && typeof window !== 'undefined' && window.localStorage) {
    for (const uid of updateIds) {
      try {
        const cachedRaw = window.localStorage.getItem(`hcj-rich-lead-fields:${uid}`);
        if (cachedRaw) {
          window.localStorage.setItem(`hcj-rich-lead-fields:${uid}`, JSON.stringify(fullySanitized));
        }
      } catch {}
    }
  }

  return fullySanitized;
}

/**
 * Organizes lead attributes into categorized display groups
 */
export function extractLeadAttributesForDisplay(lead) {
  if (!lead) return { pairs: [], groups: [], totalCount: 0 };
  const combined = getComprehensiveLeadAttributes(lead);

  const pairs = Object.entries(combined).filter(([key, val]) => {
    if (!key) return false;
    if (val === undefined || val === null) return false;
    const strVal = String(val).trim();
    if (!strVal || /^(?:n\/?a|—|null|undefined|none|false)$/i.test(strVal)) return false;
    if (/website/i.test(key) && !isValidWebUrl(strVal)) return false;
    return true;
  });

  const groups = ATTRIBUTE_CATEGORIES.map((cat) => ({
    ...cat,
    items: [],
  }));

  pairs.forEach(([key, val]) => {
    const target = groups.find((g) => g.match(key)) || groups[groups.length - 1];
    target.items.push([key, val]);
  });

  const activeGroups = groups.filter((g) => g.items.length > 0);
  return { pairs, groups: activeGroups, totalCount: pairs.length };
}

/**
 * Gathers all phone numbers from a lead with carrier/type labels
 */
export function getLeadPhoneList(lead) {
  if (!lead) return [];
  const list = [];
  const seenDigits = new Set();

  const add = (rawVal, type = "Phone") => {
    if (!rawVal) return;
    const match = String(rawVal).match(/(\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\+\d{1,3}[\s.-]?\d{4,14})/);
    const num = match ? match[1].trim() : String(rawVal).split("(")[0].trim();
    const digits = num.replace(/\D/g, "");
    if (digits.length >= 7 && !seenDigits.has(digits)) {
      seenDigits.add(digits);
      list.push({ number: num, raw: rawVal, meta: type, digits });
    }
  };

  // 1. Structured contactMethods.phones
  if (Array.isArray(lead.contactMethods?.phones) && lead.contactMethods.phones.length > 0) {
    lead.contactMethods.phones.forEach((p, idx) => {
      const dial = p.dial ? `${p.dial} ` : "";
      add(`${dial}${p.value}`, p.primary ? "Primary Phone" : p.type || `Phone ${idx + 1}`);
    });
  }

  // 2. Extra fields & attributes
  const attrs = getComprehensiveLeadAttributes(lead);
  Object.entries(attrs).forEach(([k, v]) => {
    if (/phone|mobile|cell|whatsapp|contact/i.test(k) && typeof v === "string") {
      add(v, k);
    }
  });

  // 3. Fallbacks
  if (lead.contact) add(lead.contact, "Primary Phone");
  if (lead.data?.Contact) add(lead.data.Contact, "Primary Phone");
  if (lead.data?.Phone) add(lead.data.Phone, "Phone");

  return list;
}

/**
 * Gathers all emails from a lead
 */
export function getLeadEmailList(lead) {
  if (!lead) return [];
  const list = [];
  const seen = new Set();

  const add = (em, label = "Email") => {
    if (!em || typeof em !== "string") return;
    const trimmed = em.trim();
    const low = trimmed.toLowerCase();
    if (!seen.has(low) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(low)) {
      seen.add(low);
      list.push({ email: trimmed, label });
    }
  };

  // 1. Structured contactMethods.emails
  if (Array.isArray(lead.contactMethods?.emails) && lead.contactMethods.emails.length > 0) {
    lead.contactMethods.emails.forEach((e, idx) => {
      add(e.value, e.primary ? "Primary Email" : e.type ? `${e.type} Email` : `Email ${idx + 1}`);
    });
  }

  // 2. Extra fields & attributes
  const attrs = getComprehensiveLeadAttributes(lead);
  Object.entries(attrs).forEach(([k, v]) => {
    if (/email/i.test(k) && typeof v === "string") {
      add(v, k);
    }
  });

  // 3. Fallbacks
  if (lead.email) add(lead.email, "Primary Email");
  if (lead.data?.Email) add(lead.data.Email, "Primary Email");

  return list;
}

/**
 * Copies all formatted lead details and dossier to clipboard
 */
export function copyAllLeadDossierInfo(lead, onToast = null) {
  if (!lead) return;
  const name = lead.data?.["Full Name"] || lead.fullName || "Lead";
  const attrs = getComprehensiveLeadAttributes(lead);
  const pairs = Object.entries(attrs);

  const lines = [`=== ${name.toUpperCase()} - LEAD DOSSIER ===`];
  if (lead.leadId) lines.push(`Lead ID: ${lead.leadId}`);
  if (lead.status) lines.push(`Status: ${lead.status}`);
  if (lead.source || lead.data?.Source) lines.push(`Source: ${lead.source || lead.data?.Source}`);

  const phones = getLeadPhoneList(lead);
  if (phones.length > 0) {
    lines.push(`\n[Phone Numbers]`);
    phones.forEach((p) => lines.push(`- ${p.meta}: ${p.number}`));
  }

  const emails = getLeadEmailList(lead);
  if (emails.length > 0) {
    lines.push(`\n[Email Addresses]`);
    emails.forEach((e) => lines.push(`- ${e.label}: ${e.email}`));
  }

  lines.push(`\n[Captured Attributes (${pairs.length})]`);
  pairs.forEach(([k, v]) => {
    lines.push(`${k}: ${v}`);
  });

  const rawNotes =
    lead.profile?.description ||
    lead.data?.Remarks ||
    lead.data?.Notes ||
    lead.notes ||
    "";
  if (rawNotes && rawNotes.trim()) {
    lines.push(`\n[Background Notes & Dossier]`);
    lines.push(rawNotes.trim());
  }

  const text = lines.join("\n");
  try {
    navigator.clipboard?.writeText(text);
    if (typeof onToast === "function") {
      onToast(`All ${pairs.length} details for "${name}" copied to clipboard!`);
    }
  } catch {}
  return text;
}
