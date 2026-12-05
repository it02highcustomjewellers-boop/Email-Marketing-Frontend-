import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
  Fragment,
} from "react";
import {
  Sparkles,
  FileText,
  Globe,
  Link as LinkIcon,
  Plus,
  Search,
  Filter,
  FileDown,
  RotateCcw,
  CheckCircle2,
  Clock,
  XCircle,
  MoreVertical,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  Check,
  X,
  Calendar,
  UserPlus,
  Pencil,
  Save,
  PhoneCall,
  MessageSquare,
  Copy,
  UploadCloud,
  FileCode,
  AlertCircle,
  AlertTriangle,
  Loader2,
  MapPin,
  Building2,
  Star,
  Home,
  History,
  Users,
  UserCheck,
  Briefcase,
  GraduationCap,
  ShieldCheck,
  User,
  Mail,
  Clipboard,
  Phone,
} from "lucide-react";
import {
  apiRequest,
  isMainApiLocal,
  getLocalCaptureServiceUrl,
  checkLocalCaptureHealth,
  CAPTURE_SERVICE_UNAVAILABLE_MESSAGE,
} from "../../lib/api";
import { getSession, signOut } from "../Auth/local-auth";
import {
  buildAutoLeadsQueryParams,
  parseQueryParams,
  calculatePagination,
} from "../../features/leads/lead-query-utils";
import { readColumnSettings } from "../master/lead-column-settings";
import UniversalDropdown from "../../components/UniversalDropdown";
import LeadSourceLogo from "../../components/LeadSourceLogo";
import {
  saveLeadSourceOrigin,
  ALL_SOURCE_PLATFORMS,
  leadMatchesSource,
} from "../../lib/leadSource";
import {
  extractLeadsFromContent,
  cleanPhoneNumber,
  detectSourcePlatform,
} from "./url-lead-extractor";
import {
  extractIntelligentLeadInfo,
  prepareLeadTextForExtraction,
  parseFullDossierDetails,
} from "./auto-lead-parser";
import { sanitizeLeadDossierAttributes } from "./lead-dossier-utils";
import RemoteCaptureDialog from "./RemoteCaptureDialog";
import {
  SUPPORTED_FORMATS,
  validateTextLeadInput,
  buildTextExtractionPayload,
  parseExtractionResult,
  formatExtractionSummary,
} from "../../features/leads/text-lead-extraction";

const STORAGE_KEY_PREFIX = "hcj-auto-leads-list-v2:";
const getStorageKey = () =>
  `${STORAGE_KEY_PREFIX}${getSession()?.email || "default"}`;

const APPROVED_LEADS_PREFIX = "hcj-approved-lead-ids:";
const getApprovedStorageKey = () =>
  `${APPROVED_LEADS_PREFIX}${getSession()?.email || "default"}`;

const isNamePlaceholder = (value) =>
  /^(?:full(?:\s+name)?|first(?:\s+name)?|last(?:\s+name)?|name)$/i.test(
    String(value || "").trim(),
  );

const loadApprovedLeadIds = () => {
  try {
    const raw = localStorage.getItem(getApprovedStorageKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
};

const saveApprovedLeadId = (id) => {
  try {
    if (!id) return;
    const current = loadApprovedLeadIds();
    current.add(String(id));
    localStorage.setItem(
      getApprovedStorageKey(),
      JSON.stringify(Array.from(current)),
    );
  } catch {}
};

import {
  normalizeBackendLeads,
  collectAllLeadAttributes,
  contactValues,
  parseLocationDetails,
  buildCrmLeadPayload,
  formatAddressString,
  areLeadsDuplicate,
  deduplicateLeads,
  isValidWebUrl,
  formatWebUrl,
} from "./extracted-lead-mapping";

const ATTRIBUTE_CATEGORIES = [
  {
    id: "personal",
    label: "Personal Information",
    icon: User,
    color: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-50/80 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/50",
    match: (k) =>
      /^(full name|first name|middle name|last name|age|date of birth|dob|also seen|profile note|tags|personal|gender)/i.test(
        k,
      ),
  },
  {
    id: "current_address",
    label: "Current Address",
    icon: MapPin,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50/80 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/50",
    match: (k) =>
      /^(current (residence|street|city|state|zip|country)|residence|county$|residency period|street address|city$|state$|zip code|country$|area|postal code)/i.test(
        k,
      ),
  },
  {
    id: "phones",
    label: "Phone Numbers",
    icon: PhoneCall,
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/50",
    match: (k) =>
      /^(primary phone|alternate phone|phone \d+|other known phone|wireless|landline|mobile|contact|cell|whatsapp)/i.test(
        k,
      ),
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
    match: (k) =>
      /^(property|bedrooms?|bathrooms?|year built|estimated|last sale|occupancy|ownership|square feet|apn|subdivision|school district|lot square|property class|land use|parcel)/i.test(
        k,
      ),
  },
  {
    id: "employment",
    label: "Employment History",
    icon: Briefcase,
    color: "text-orange-600 dark:text-orange-400",
    bg: "bg-orange-50/80 dark:bg-orange-950/40 border-orange-200/80 dark:border-orange-800/50",
    match: (k) =>
      /^(current employer|employer|job title|employment|industry|designation|role|tenure|work experience|previous employer|previous job title)/i.test(
        k,
      ),
  },
  {
    id: "relatives",
    label: "Relatives & Family",
    icon: Users,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50/80 dark:bg-violet-950/40 border-violet-200/80 dark:border-violet-800/50",
    match: (k) =>
      /^(spouse|immediate family|extended relatives|relative|family|children|parents|possible spouse|possible relatives|marital status)/i.test(
        k,
      ),
  },
  {
    id: "associates",
    label: "Associates & Network",
    icon: UserCheck,
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-50/80 dark:bg-purple-950/40 border-purple-200/80 dark:border-purple-800/50",
    match: (k) =>
      /^(primary associates|other known associates|associate|possible associates|roommate|network)/i.test(
        k,
      ),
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
    match: (k) =>
      /^(college|degree|field of study|education|university|school|alumni)/i.test(k),
  },
  {
    id: "business",
    label: "Business Connections",
    icon: Building2,
    color: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-50/80 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/50",
    match: (k) =>
      /^(business connection|corporate affiliation|category|turnover|gst|cin|pan|booth|stall|specialization|company type|business category)/i.test(
        k,
      ),
  },
  {
    id: "reviews_hours",
    label: "Ratings & Hours",
    icon: Star,
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/50",
    match: (k) =>
      !/attribution|review\s*status|debug|internal|audit/i.test(k) &&
      (/^(rating|reviews?|review\s*count|hours?|business\s*hours?|opening\s*(hours?|status)?)$/i.test(
        k,
      ) ||
        /\b(rating|stars?|operating\s*hours|business\s*hours)\b/i.test(k)),
  },
  {
    id: "web",
    label: "Web & Social",
    icon: Globe,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-50/80 dark:bg-cyan-950/40 border-cyan-200/80 dark:border-cyan-800/50",
    match: (k) =>
      /website|url|source|listing|facebook|instagram|linkedin|twitter/i.test(k),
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

export function extractLeadAttributesForDisplay(lead) {
  if (!lead) return { pairs: [], groups: [], totalCount: 0 };
  const combined = { ...(lead.extraFields || {}) };

  const fullName = (lead.fullName || "").trim();
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const computedFirst = nameParts[0] || "";
  const computedLast = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";

  if (!combined["Full Name"] && fullName) combined["Full Name"] = fullName;
  if (!combined["First Name"] && computedFirst)
    combined["First Name"] = computedFirst;
  if (!combined["Last Name"] && computedLast)
    combined["Last Name"] = computedLast;

  if (lead.company && !combined["Company"]) combined["Company"] = lead.company;
  if (lead.contact && !combined["Primary Phone"] && !combined["Phone"])
    combined["Primary Phone"] = lead.contact;
  if (lead.email && !combined["Email"] && !combined["email"])
    combined["Email"] = lead.email;
  if (isValidWebUrl(lead.website) && !combined["Website"])
    combined["Website"] = lead.website;
  if (
    lead.address &&
    !combined["Current Residence Address"] &&
    !combined["Address"]
  ) {
    combined["Current Residence Address"] = lead.address;
  }
  if (lead.city && !combined["City"]) combined["City"] = lead.city;
  if (lead.state && !combined["State"]) combined["State"] = lead.state;
  if (lead.country && !combined["Country"]) combined["Country"] = lead.country;

  const pairs = Object.entries(combined).filter(([key, val]) => {
    if (!key) return false;
    if (
      /attribution|provenance|evidence|fieldSource|reviewStatus|audit|debug|internal/i.test(
        key,
      )
    ) {
      return false;
    }
    if (val === undefined || val === null) return false;
    const strVal = String(val).trim();
    if (
      !strVal ||
      /^(?:n\/?a|—|null|undefined|none|false)$/i.test(strVal) ||
      strVal.includes("[object Object]") ||
      strVal.includes("reviewStatus:") ||
      strVal.includes("Account ownership is not established")
    ) {
      return false;
    }
    if (/website/i.test(key) && !isValidWebUrl(strVal)) return false;
    return true;
  });

  const groups = ATTRIBUTE_CATEGORIES.map((cat) => ({
    ...cat,
    items: [],
  }));

  pairs.forEach(([key, val]) => {
    const target =
      groups.find((g) => g.match(key)) || groups[groups.length - 1];
    target.items.push([key, val]);
  });

  const activeGroups = groups.filter((g) => g.items.length > 0);
  return { pairs, groups: activeGroups, totalCount: pairs.length };
}

function formatLeadDate(val) {
  if (!val) return { date: "—", time: "" };
  const str = String(val).trim();
  const dmy = str.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(\d{1,2}:\d{2})(?::\d{2})?\s*(am|pm)?)?/i,
  );
  if (dmy) {
    const [, d, m, y, time, ampm] = dmy;
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const monthName = months[parseInt(m, 10) - 1] || m;
    const timeFormatted = time
      ? `${time} ${ampm || ""}`.trim().toLowerCase()
      : "";
    return { date: `${d} ${monthName} ${y}`, time: timeFormatted };
  }
  try {
    const date = new Date(val);
    if (!Number.isNaN(date.getTime())) {
      const d = date.getDate();
      const m = date.toLocaleString("en-US", { month: "short" });
      const y = date.getFullYear();
      const time = date.toLocaleString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      return { date: `${d} ${m} ${y}`, time: time.toLowerCase() };
    }
  } catch {}
  const cleaned = str.replace(/:\d{2}\s*(am|pm)/i, " $1");
  return { date: cleaned, time: "" };
}

/**
 * Gathers all phone numbers from a lead (primary, arrays, and extraFields)
 * with carrier metadata and clean digits.
 */
function getLeadPhoneList(lead) {
  if (!lead) return [];
  const list = [];
  const seenDigits = new Set();

  if (lead.extraFields && typeof lead.extraFields === "object") {
    const phoneKeys = Object.keys(lead.extraFields).filter((k) =>
      /^(Primary\s*Phone|Phone\s*\d+|Mobile|Cell|Alternate\s*Phone)/i.test(k),
    );
    phoneKeys.sort((a, b) => {
      if (/primary/i.test(a)) return -1;
      if (/primary/i.test(b)) return 1;
      const numA = parseInt(a.replace(/\D/g, ""), 10) || 99;
      const numB = parseInt(b.replace(/\D/g, ""), 10) || 99;
      return numA - numB;
    });

    phoneKeys.forEach((k) => {
      const rawVal = lead.extraFields[k];
      if (!rawVal || typeof rawVal !== "string") return;
      const m = rawVal.match(
        /(\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\+\d{1,3}[\s.-]?\d{4,14})/,
      );
      const number = m ? m[1].trim() : rawVal.split("(")[0].trim();
      const digits = number.replace(/\D/g, "");
      if (digits.length >= 7 && !seenDigits.has(digits)) {
        seenDigits.add(digits);
        const meta = rawVal
          .replace(number, "")
          .replace(/^\s*[(-]\s*|\s*\)\s*$/g, "")
          .trim();
        list.push({
          number,
          raw: rawVal,
          meta: meta || (/primary/i.test(k) ? "Primary Phone" : k),
          digits,
        });
      }
    });
  }

  const allPhones = contactValues(lead, "phone");
  allPhones.forEach((p, idx) => {
    const digits = p.replace(/\D/g, "");
    if (digits.length >= 7 && !seenDigits.has(digits)) {
      seenDigits.add(digits);
      list.push({
        number: p,
        raw: p,
        meta: idx === 0 ? "Primary" : `Phone ${idx + 1}`,
        digits,
      });
    }
  });

  return list;
}

/**
 * Gathers all emails from a lead (primary, arrays, and extraFields)
 */
function getLeadEmailList(lead) {
  if (!lead) return [];
  const list = [];
  const seen = new Set();

  if (lead.extraFields && typeof lead.extraFields === "object") {
    Object.entries(lead.extraFields).forEach(([k, v]) => {
      if (!v || typeof v !== "string") return;
      if (
        /email/i.test(k) ||
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v.trim())
      ) {
        const em = v.trim();
        const lower = em.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          list.push({
            email: em,
            label: /primary/i.test(k) || k === "Email" ? "Primary Email" : k,
          });
        }
      }
    });
  }

  const allEmails = contactValues(lead, "email");
  allEmails.forEach((em, idx) => {
    const lower = em.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      list.push({
        email: em,
        label: idx === 0 ? "Primary Email" : `Alternate Email ${idx}`,
      });
    }
  });

  return list;
}

/**
 * Generates standard vCard (.vcf) formatted string for instant 1-click import into contacts
 */
function generateLeadVCard(lead) {
  if (!lead) return "";
  const name = lead.fullName || "Lead Contact";
  const nameParts = name.trim().split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";
  const company =
    lead.company || lead.extraFields?.["Employer / Company"] || "";
  const title =
    lead.designation || lead.extraFields?.["Job Title / Designation"] || "";

  const phones = getLeadPhoneList(lead);
  const emails = getLeadEmailList(lead);
  const address =
    lead.extraFields?.["Current Residence Address"] || lead.address || "";
  const city =
    lead.city ||
    lead.extraFields?.["City"] ||
    lead.extraFields?.["City / Hub"] ||
    "";
  const state =
    lead.state ||
    lead.extraFields?.["State"] ||
    lead.extraFields?.["State / Province"] ||
    "";
  const country = lead.country || lead.extraFields?.["Country"] || "";

  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${name}`,
    `N:${lastName};${firstName};;;`,
  ];
  if (company) lines.push(`ORG:${company}`);
  if (title) lines.push(`TITLE:${title}`);

  phones.forEach((p, idx) => {
    const cleanDigits =
      p.digits.length === 10 ? `+1${p.digits}` : `+${p.digits}`;
    const pref = idx === 0 ? ";TYPE=PREF" : "";
    const lineType = /landline/i.test(p.meta) ? "HOME" : "CELL";
    lines.push(`TEL;TYPE=${lineType}${pref}:${cleanDigits}`);
  });

  emails.forEach((em, idx) => {
    const pref = idx === 0 ? ";TYPE=PREF" : "";
    lines.push(`EMAIL;TYPE=INTERNET${pref}:${em.email}`);
  });

  if (address || city || state) {
    lines.push(
      `ADR;TYPE=HOME:;;${(address || "").replace(/;/g, " ")};${city};${state};;${country}`,
    );
  }

  const notes = [];
  if (lead.extraFields?.["Age"]) notes.push(`Age: ${lead.extraFields["Age"]}`);
  if (lead.extraFields?.["Date of Birth"])
    notes.push(`DOB: ${lead.extraFields["Date of Birth"]}`);
  if (lead.extraFields?.["Tags / Badges"])
    notes.push(`Tags: ${lead.extraFields["Tags / Badges"]}`);
  if (lead.extraFields?.["Profile Note / Relation"])
    notes.push(`Relation/Note: ${lead.extraFields["Profile Note / Relation"]}`);
  if (lead.extraFields?.["Property Last Sale Amount"])
    notes.push(
      `Property Sale: ${lead.extraFields["Property Last Sale Amount"]}`,
    );
  if (lead.extraFields?.["Spouse"])
    notes.push(`Spouse: ${lead.extraFields["Spouse"]}`);
  if (lead.extraFields?.["Also Seen As (Aliases)"])
    notes.push(`Aliases: ${lead.extraFields["Also Seen As (Aliases)"]}`);
  if (notes.length > 0) {
    lines.push(`NOTE:${notes.join(" | ")}`);
  }

  lines.push("END:VCARD");
  return lines.join("\r\n");
}

function downloadLeadVCard(lead) {
  const vcf = generateLeadVCard(lead);
  if (!vcf) return;
  const blob = new Blob([vcf], { type: "text/vcard;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(lead.fullName || "Lead").replace(/[^a-zA-Z0-9_-]/g, "_")}.vcf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AutoLeadsPage() {
  // Master Form Config and Database State
  const [allowedFormFields, setAllowedFormFields] = useState(null);
  const [approvingIds, setApprovingIds] = useState(new Set());

  // Load saved leads from localStorage with location enrichment and deduplication
  const [leads, setLeads] = useState(() => {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const isTempLead = (l) =>
            !l._id &&
            (!l.dbId ||
              String(l.dbId).startsWith("backend-extracted-") ||
              String(l.dbId).startsWith("al-") ||
              String(l.dbId).startsWith("url-lead-") ||
              String(l.dbId).startsWith("extracted-")) &&
            typeof l.id === "string" &&
            (l.id.startsWith("al-") ||
              l.id.startsWith("url-lead-") ||
              l.id.startsWith("backend-extracted-") ||
              l.id.startsWith("extracted-"));

          const realLeads = deduplicateLeads(
            parsed.filter((l) => l && !isTempLead(l)),
          );
          const mapped = realLeads.map((l) => {
            const loc = parseLocationDetails(l);
            const city = l.city || loc.city || "";
            const country = l.country || loc.country || "India";
            const state = l.state || loc.state || "";
            const postalCode = l.postalCode || loc.postalCode || "";
            const emails = contactValues(l, "email");
            const email = l.email || emails[0] || "";
            const rawAddresses = Array.isArray(l.addresses)
              ? l.addresses
              : l.address
                ? [l.address]
                : [];
            const cleanAddresses = rawAddresses
              .map(formatAddressString)
              .filter(Boolean);

            const cleanWeb = isValidWebUrl(l.website) ? l.website : "";
            const cleanSourceUrl = isValidWebUrl(l.sourceUrl)
              ? l.sourceUrl
              : "";
            return {
              ...l,
              city,
              country,
              state,
              postalCode,
              email,
              website: cleanWeb,
              sourceUrl: cleanSourceUrl,
              source:
                l.source === "Website URL" && !cleanSourceUrl
                  ? "Paragraph"
                  : l.source || "Paragraph",
              addresses: cleanAddresses,
              extraFields: collectAllLeadAttributes(l, {
                city,
                country,
                state,
                postalCode,
                cleanAddresses,
                existingExtraFields: l.extraFields,
              }),
            };
          });
          return deduplicateLeads(mapped);
        }
      }
    } catch {}
    return [];
  });

  // Persist leads whenever updated
  useEffect(() => {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(leads));
    } catch {}
  }, [leads]);

  // Synchronize Master Form Configuration from MongoDB
  const syncFormConfig = async () => {
    try {
      let formSelected = null;
      try {
        const pub = await apiRequest("/lead-form");
        if (pub?.schema?.categories) {
          const sel = [];
          for (const c of pub.schema.categories) {
            if (c.status === "archived") continue;
            for (const f of c.fields || []) {
              if (f.showInForm && f.status !== "archived") sel.push(f.label);
            }
          }
          if (sel.length > 0)
            formSelected = [...new Set(["Lead ID", "Full Name", ...sel])];
        }
      } catch {}

      if (!formSelected) {
        const cfg = await apiRequest("/leads/form-config").catch(() => null);
        if (cfg?.selected?.length) {
          formSelected = cfg.selected;
        }
      }

      if (formSelected?.length) {
        setAllowedFormFields(formSelected);
      }
    } catch {}
  };

  // UI state
  // Pagination state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [searchQuery, setSearchQuery] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'Created', 'Pending', 'Failed'
  const [sourceFilter, setSourceFilter] = useState("all"); // 'all', 'Paragraph', 'Website URL'
  const [contactFilter, setContactFilter] = useState("all"); // 'all', 'no_contact', 'no_email', 'no_both'
  const [timeFilter, setTimeFilter] = useState("All Time");
  const [sort, setSort] = useState({ field: "createdAt", direction: "desc" });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [total, setTotal] = useState(0);
  const [revision, setRevision] = useState(0);

  // Debounce search text input with 350ms delay
  useEffect(() => {
    const timer = setTimeout(() => {
      const q = (tableSearch || searchQuery).trim();
      setDebouncedSearch(q);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [tableSearch, searchQuery]);

  // Read URL query params on mount
  const initializedFromUrlRef = useRef(false);
  useEffect(() => {
    if (initializedFromUrlRef.current) return;
    initializedFromUrlRef.current = true;
    try {
      if (typeof window !== "undefined" && window.location.search) {
        const parsed = parseQueryParams(window.location.search);
        if (parsed.page && parseInt(parsed.page, 10) > 0) {
          setPage(parseInt(parsed.page, 10));
        }
        if (parsed.limit && [10, 20, 25, 50].includes(parseInt(parsed.limit, 10))) {
          setLimit(parseInt(parsed.limit, 10));
        }
        const s = parsed.search || parsed.q;
        if (s) {
          setTableSearch(s);
          setSearchQuery(s);
          setDebouncedSearch(s);
        }
        if (parsed.status && parsed.status !== "all") setStatusFilter(parsed.status);
        if (parsed.source && parsed.source !== "all") setSourceFilter(parsed.source);
        if (parsed.contact && parsed.contact !== "all") setContactFilter(parsed.contact);
        if (parsed.sort) {
          setSort({
            field: parsed.sort,
            direction: parsed.direction === "asc" ? "asc" : "desc",
          });
        }
      }
    } catch {}
  }, []);

  // Sync current search and filter values to URL query params
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.history?.replaceState) {
        const queryStr = buildAutoLeadsQueryParams({
          page,
          limit,
          search: debouncedSearch,
          status: statusFilter,
          source: sourceFilter,
          contact: contactFilter,
          time: timeFilter,
          sort: sort.field,
          direction: sort.direction,
        }).toString();
        const nextUrl = queryStr ? `${window.location.pathname}?${queryStr}` : window.location.pathname;
        window.history.replaceState(null, "", nextUrl);
      }
    } catch {}
  }, [page, limit, debouncedSearch, statusFilter, sourceFilter, contactFilter, timeFilter, sort]);

  // Fetch extracted leads whenever search, filter, page, limit, sort, or revision changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setIsUnauthorized(false);

    const queryParams = buildAutoLeadsQueryParams({
      page,
      limit,
      search: debouncedSearch,
      status: statusFilter,
      source: sourceFilter,
      contact: contactFilter,
      time: timeFilter,
      sort: sort.field,
      direction: sort.direction,
    });

    const queryString = queryParams.toString();
    const endpoint = `/leads/extract?${queryString}`;

    // Request extracted leads from authenticated backend API
    apiRequest(endpoint)
      .catch((err) => {
        // Fallback to /leads/get-extracted-leads if /leads/extract is not found
        if (err?.status === 404) {
          return apiRequest(`/leads/get-extracted-leads?${queryString}`);
        }
        throw err;
      })
      .then((res) => {
        if (!active) return;
        const rawExtracted = res?.leads || [];
        const resPagination = res?.pagination || calculatePagination({
          page,
          limit,
          total: res?.total ?? rawExtracted.length,
        });

        const approvedIds = loadApprovedLeadIds();
        const normalized = deduplicateLeads(
          normalizeBackendLeads(rawExtracted).filter(
            (lead) =>
              ![lead.id, lead.dbId, lead._id].some(
                (id) => id != null && approvedIds.has(String(id)),
              ),
          ),
        );

        setLeads(normalized);
        const resolvedTotal = resPagination.total ?? res?.total ?? normalized.length;
        setTotal(resolvedTotal);
        setPagination({
          ...resPagination,
          total: resolvedTotal,
        });
      })
      .catch((err) => {
        if (!active) return;
        // Purana data success ke roop mein mat dikhao
        setLeads([]);
        setTotal(0);
        setPagination(null);
        setError(err.message || "Failed to load extracted leads");
        if (
          err.status === 401 ||
          err.message?.toLowerCase().includes("sign in") ||
          err.message?.toLowerCase().includes("auth") ||
          err.message?.toLowerCase().includes("expired")
        ) {
          setIsUnauthorized(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    page,
    limit,
    debouncedSearch,
    statusFilter,
    sourceFilter,
    contactFilter,
    timeFilter,
    sort,
    revision,
  ]);

  // Synchronize form config on mount and reload on CRM updates
  useEffect(() => {
    syncFormConfig();
    const handleLeadsUpdated = () => setRevision((r) => r + 1);
    window.addEventListener("crm-leads-updated", handleLeadsUpdated);
    return () =>
      window.removeEventListener("crm-leads-updated", handleLeadsUpdated);
  }, []);

  const fetchAndSyncDatabase = () => {
    syncFormConfig();
    setRevision((r) => r + 1);
  };
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [rowMenu, setRowMenu] = useState(null); // { lead, top, bottom, right }
  const [selectedDrawerLead, setSelectedDrawerLead] = useState(null);
  const [isDrawerEditing, setIsDrawerEditing] = useState(false);
  const [drawerLeadForm, setDrawerLeadForm] = useState(null);
  const [newExtraKey, setNewExtraKey] = useState("");
  const [newExtraVal, setNewExtraVal] = useState("");
  const [copiedKey, setCopiedKey] = useState(null);
  const [isSnippetExpanded, setIsSnippetExpanded] = useState(false);
  const [drawerAttrSearch, setDrawerAttrSearch] = useState("");
  const [drawerActiveCategory, setDrawerActiveCategory] = useState("all");

  // Modals
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [isParagraphModalOpen, setIsParagraphModalOpen] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [toastNotice, setToastNotice] = useState("");

  // Extractor form state
  const [inputUrl, setInputUrl] = useState("");
  const [urlExtractTab, setUrlExtractTab] = useState("url"); // 'url' | 'file'
  const [selectedHtmlFile, setSelectedHtmlFile] = useState(null);
  const [extractError, setExtractError] = useState("");
  const [urlFallbackInfo, setUrlFallbackInfo] = useState(null);
  const [extractErrorAction, setExtractErrorAction] = useState(null);
  const [interactiveNotice, setInteractiveNotice] = useState("");
  const [extractedPreview, setExtractedPreview] = useState([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [hostedCaptureUrl, setHostedCaptureUrl] = useState("");
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Abort any pending extraction request on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Paragraph form state
  const [rawParagraphText, setRawParagraphText] = useState("");
  const [textExtractFormat, setTextExtractFormat] = useState("auto"); // 'auto' | 'paragraph' | 'labeled' | 'json' | 'csv' | 'tsv'
  const [isExtractingParagraph, setIsExtractingParagraph] = useState(false);
  const [paragraphError, setParagraphError] = useState("");
  const [multiLeadResult, setMultiLeadResult] = useState(null);
  const [showAllPreviewFields, setShowAllPreviewFields] = useState(false);

  const detectedPreview = useMemo(() => {
    if (!rawParagraphText.trim() || rawParagraphText.length < 5) return null;
    const basic = extractIntelligentLeadInfo(rawParagraphText);
    const full = parseFullDossierDetails(rawParagraphText);
    return {
      ...basic,
      fullDetails: full,
      totalCount: Object.keys(full).length,
    };
  }, [rawParagraphText]);

  const formatPlaceholder = useMemo(() => {
    switch (textExtractFormat) {
      case "paragraph":
        return "Paste unstructured notes, conversation transcripts, or WhatsApp messages...\ne.g. Spoke with Rahul Jain from Jain Solitaires Mumbai, mobile +91 98200 45678, email rahul@jainsolitaires.com. Looking for 3ct VS1 diamonds.";
      case "labeled":
        return "Full Name: Rahul Jain\nCompany: Jain Solitaires\nCity: Mumbai\nPhone: +91 98200 45678\nEmail: rahul@jainsolitaires.com\nDesignation: Founder\nNotes: Looking for 3ct diamonds";
      case "csv":
        return "Full Name,Company Name,Primary Phone,Primary Email,City\nRahul Jain,Jain Solitaires,+91 98200 45678,rahul@jainsolitaires.com,Mumbai\nPriya Patel,Patel Jewellers,+91 98765 43210,priya@patel.com,Surat";
      case "tsv":
        return "Full Name\tCompany Name\tPrimary Phone\tPrimary Email\tCity\nRahul Jain\tJain Solitaires\t+91 98200 45678\trahul@jainsolitaires.com\tMumbai";
      case "json":
        return '[\n  {\n    "fullName": "Rahul Jain",\n    "companyName": "Jain Solitaires",\n    "phone": "+91 98200 45678",\n    "email": "rahul@jainsolitaires.com",\n    "city": "Mumbai"\n  }\n]';
      case "auto":
      default:
        return "Paste notes, labeled fields (Name: Value), CSV/TSV table rows, or JSON leads...\ne.g. Spoke with Rahul Jain from Jain Solitaires Mumbai, mobile +91 98200 45678, email rahul@jainsolitaires.com.";
    }
  }, [textExtractFormat]);

  const addDropdownRef = useRef(null);
  const filtersDropdownRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleDocClick = (e) => {
      if (
        addDropdownRef.current &&
        !addDropdownRef.current.contains(e.target)
      ) {
        setIsAddMenuOpen(false);
      }
      if (
        filtersDropdownRef.current &&
        !filtersDropdownRef.current.contains(e.target)
      ) {
        setIsFiltersOpen(false);
      }
    };
    document.addEventListener("mousedown", handleDocClick);
    return () => document.removeEventListener("mousedown", handleDocClick);
  }, []);

  // Close row menu on window scroll
  useEffect(() => {
    const handleScroll = () => {
      if (rowMenu) setRowMenu(null);
    };
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
  }, [rowMenu]);

  // Quick toast notification
  const showToast = (msg) => {
    setToastNotice(msg);
    setTimeout(() => setToastNotice(""), 4500);
  };

  // Unique deduplicated leads
  const uniqueLeads = useMemo(() => deduplicateLeads(leads), [leads]);

  // Metrics computation
  const stats = useMemo(() => {
    const total = uniqueLeads.length;
    const created = uniqueLeads.filter((l) => l.status === "Created").length;
    const pending = uniqueLeads.filter(
      (l) => l.status === "Pending" || l.status === "Pending Review",
    ).length;
    const failed = uniqueLeads.filter((l) => l.status === "Failed").length;
    return { total, created, pending, failed };
  }, [uniqueLeads]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    const q = (tableSearch || searchQuery).trim().toLowerCase();

    return uniqueLeads.filter((lead) => {
      // Status filter
      if (statusFilter !== "all") {
        if (statusFilter === "Pending" || statusFilter === "Pending Review") {
          if (lead.status !== "Pending" && lead.status !== "Pending Review")
            return false;
        } else if (lead.status !== statusFilter) {
          return false;
        }
      }
      // Source filter
      if (sourceFilter !== "all" && !leadMatchesSource(lead, sourceFilter))
        return false;

      // Contact filter (Phone / Email presence)
      if (contactFilter !== "all") {
        const hasPhone = Boolean(
          (lead.contact && lead.contact.trim() && lead.contact !== "—") ||
          (Array.isArray(lead.phones) &&
            lead.phones.some((p) => Boolean(p && p.trim() && p !== "—"))) ||
          (lead.extraFields?.["Primary Phone"] &&
            lead.extraFields["Primary Phone"] !== "—") ||
          (lead.extraFields?.["Phone"] && lead.extraFields["Phone"] !== "—"),
        );
        const hasEmail = Boolean(
          (lead.email &&
            lead.email.trim() &&
            lead.email !== "—" &&
            lead.email.includes("@")) ||
          (Array.isArray(lead.emails) &&
            lead.emails.some((e) =>
              Boolean(e && e.trim() && e !== "—" && e.includes("@")),
            )) ||
          (lead.extraFields?.["Email"] &&
            lead.extraFields["Email"] !== "—" &&
            lead.extraFields["Email"].includes("@")),
        );

        if (contactFilter === "no_contact" && hasPhone) return false;
        if (contactFilter === "no_email" && hasEmail) return false;
        if (contactFilter === "no_both" && (hasPhone || hasEmail)) return false;
      }

      // Text search
      if (q) {
        const text =
          `${lead.fullName} ${lead.company} ${lead.contact} ${lead.email} ${lead.city || ""} ${lead.website || ""} ${lead.designation || ""} ${lead.sourceUrl || ""}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    uniqueLeads,
    tableSearch,
    searchQuery,
    statusFilter,
    sourceFilter,
    contactFilter,
  ]);

  // Reset to first page during render when search or filters change
  const [prevFilters, setPrevFilters] = useState({
    tableSearch,
    searchQuery,
    statusFilter,
    sourceFilter,
    contactFilter,
  });

  if (
    prevFilters.tableSearch !== tableSearch ||
    prevFilters.searchQuery !== searchQuery ||
    prevFilters.statusFilter !== statusFilter ||
    prevFilters.sourceFilter !== sourceFilter ||
    prevFilters.contactFilter !== contactFilter
  ) {
    setPrevFilters({
      tableSearch,
      searchQuery,
      statusFilter,
      sourceFilter,
      contactFilter,
    });
    setPage(1);
  }

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (sourceFilter !== "all" ? 1 : 0) +
    (contactFilter !== "all" ? 1 : 0);

  const handleResetFilters = () => {
    setStatusFilter("all");
    setSourceFilter("all");
    setContactFilter("all");
  };

  const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const hasPreviousPage = pagination?.hasPreviousPage !== undefined ? pagination.hasPreviousPage : page > 1;
  const hasNextPage = pagination?.hasNextPage !== undefined ? pagination.hasNextPage : page < totalPages;

  const pages = useMemo(() => {
    return [...new Set([1, page - 1, page, page + 1, totalPages])]
      .filter((number) => number >= 1 && number <= totalPages)
      .sort((a, b) => a - b);
  }, [page, totalPages]);

  const paginatedLeads = useMemo(() => {
    if (leads.length <= limit) {
      return filteredLeads;
    }
    const start = (page - 1) * limit;
    return filteredLeads.slice(start, start + limit);
  }, [leads.length, limit, page, filteredLeads]);

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(new Set(paginatedLeads.map((l) => l.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleRow = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Drawer handlers
  const getRichLeadFields = (lead) => {
    if (!lead) return {};
    let rich = {};
    const ids = [lead.id, lead.dbId, lead._id].filter(Boolean);
    for (const id of ids) {
      try {
        const raw = localStorage.getItem(`hcj-rich-lead-fields:${id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            rich = { ...rich, ...parsed };
          }
        }
      } catch {}
    }
    const textToParse =
      lead.rawSnippet || lead.description || lead.notes || lead.text;
    if (
      textToParse &&
      textToParse.length > 50 &&
      (!rich || Object.keys(rich).length < 10)
    ) {
      try {
        const parsedFromText = parseFullDossierDetails(textToParse);
        if (
          parsedFromText &&
          Object.keys(parsedFromText).length > Object.keys(rich).length
        ) {
          rich = { ...rich, ...parsedFromText };
        }
      } catch {}
    }
    return rich;
  };

  const handleOpenDrawer = (lead) => {
    const rich = getRichLeadFields(lead);
    const mergedExtra = { ...(lead.extraFields || {}), ...rich };
    const cleanLeadName = String(lead.fullName || "")
      .replace(/^(?:full\s*name|name)\s*:\s*/i, "")
      .trim();
    const leadWithRich = {
      ...lead,
      fullName: cleanLeadName || lead.fullName,
      extraFields: mergedExtra,
    };
    setSelectedDrawerLead(leadWithRich);
    setIsDrawerEditing(false);
    setDrawerLeadForm({
      ...leadWithRich,
      extraFields: { ...mergedExtra },
    });
    setNewExtraKey("");
    setNewExtraVal("");
    setDrawerAttrSearch("");
    setDrawerActiveCategory("all");
    setIsSnippetExpanded(false);
  };

  const handleCopyField = (val, keyLabel) => {
    if (!val) return;
    try {
      navigator.clipboard?.writeText(String(val)).then(() => {
        setCopiedKey(keyLabel);
        setTimeout(() => setCopiedKey(null), 1800);
      });
    } catch {}
  };

  const handleCopyAllLeadInfo = (lead) => {
    if (!lead) return;
    const lines = [
      `=== HCJ CRM EXTRACTED LEAD PROFILE ===`,
      `Name: ${lead.fullName || "—"}`,
      `Company: ${lead.company || "—"}`,
      `Designation: ${lead.designation || "—"}`,
      `Phone: ${contactValues(lead, "phone").join(", ") || "—"}`,
      `Email: ${contactValues(lead, "email").join(", ") || "—"}`,
      `City: ${lead.city || "—"}`,
      `Country: ${lead.country || ""}`,
      `Website: ${lead.website || "—"}`,
      `Status: ${lead.status || "Pending"}`,
      `Source: ${lead.source || "Auto Extractor"}`,
    ];

    if (lead.extraFields && Object.keys(lead.extraFields).length > 0) {
      lines.push(``, `--- DISCOVERED ATTRIBUTES ---`);
      Object.entries(lead.extraFields).forEach(([k, v]) => {
        lines.push(`${k}: ${v}`);
      });
    }

    if (lead.notes) {
      lines.push(``, `--- EXTRACTION NOTES ---`, lead.notes);
    }

    if (lead.sourceUrl) {
      lines.push(``, `Source URL: ${lead.sourceUrl}`);
    }

    try {
      navigator.clipboard?.writeText(lines.join("\n")).then(() => {
        showToast("All lead details copied to clipboard!");
      });
    } catch {
      showToast("Copied to clipboard.");
    }
  };

  const handleAddExtraField = () => {
    const k = newExtraKey.trim();
    const v = newExtraVal.trim();
    if (!k || !v) {
      showToast("Please enter both attribute name and value.");
      return;
    }

    const currentLead = drawerLeadForm || selectedDrawerLead;
    const currentFields = { ...(currentLead?.extraFields || {}) };
    currentFields[k] = v;

    const isEmail = /email/i.test(k);
    const isPhone = /primary phone|phone|contact|mobile|tel/i.test(k);
    const isCity = /city|hub/i.test(k);
    const isState = /state|province/i.test(k);
    const isCountry = /country/i.test(k);
    const isWebsite = /website|url/i.test(k);

    const emailVal = isEmail
      ? v
      : currentLead?.email ||
        currentFields["Email"] ||
        currentFields["email"] ||
        "";
    const contactVal = isPhone
      ? v
      : currentLead?.contact ||
        currentFields["Primary Phone"] ||
        currentFields["Phone"] ||
        "";
    const cityVal = isCity
      ? v
      : currentLead?.city ||
        currentFields["City / Hub"] ||
        currentFields["City"] ||
        "";
    const stateVal = isState
      ? v
      : currentLead?.state ||
        currentFields["State / Province"] ||
        currentFields["State"] ||
        "";
    const countryVal = isCountry
      ? v
      : currentLead?.country || currentFields["Country"] || "";
    const websiteVal = isWebsite
      ? v
      : currentLead?.website ||
        currentFields["Website"] ||
        currentFields["Website URL"] ||
        "";

    const updatedLead = {
      ...(selectedDrawerLead || currentLead),
      ...(drawerLeadForm || {}),
      extraFields: currentFields,
      email: emailVal,
      contact: contactVal,
      city: cityVal,
      state: stateVal,
      country: countryVal,
      website: websiteVal,
      emails: emailVal ? [emailVal] : currentLead?.emails || [],
      phones: contactVal ? [contactVal] : currentLead?.phones || [],
    };

    setDrawerLeadForm(updatedLead);
    if (selectedDrawerLead) {
      setSelectedDrawerLead(updatedLead);
      setLeads((prev) =>
        prev.map((l) => (l.id === selectedDrawerLead.id ? updatedLead : l)),
      );
      showToast(`Added attribute "${k}".`);
    }

    setNewExtraKey("");
    setNewExtraVal("");
  };

  const handleDeleteExtraField = (keyToDelete) => {
    const currentLead = drawerLeadForm || selectedDrawerLead;
    const currentFields = { ...(currentLead?.extraFields || {}) };

    const isEmail = /email/i.test(keyToDelete);
    const isPhone = /primary phone|phone|contact|mobile|tel/i.test(keyToDelete);
    const isCity = /city/i.test(keyToDelete);
    const isState = /state|province/i.test(keyToDelete);
    const isCountry = /country/i.test(keyToDelete);
    const isWebsite = /website|url/i.test(keyToDelete);

    // If it's a standard/core field, make it blank rather than removing it so the field stays visible as blank!
    const isCore =
      isEmail || isPhone || isCity || isState || isCountry || isWebsite;
    if (isCore) {
      currentFields[keyToDelete] = "";
    } else {
      delete currentFields[keyToDelete];
    }

    const updatedLead = {
      ...(selectedDrawerLead || currentLead),
      ...(drawerLeadForm || {}),
      extraFields: currentFields,
      email: isEmail ? "" : currentLead?.email || "",
      contact: isPhone ? "" : currentLead?.contact || "",
      city: isCity ? "" : currentLead?.city || "",
      state: isState ? "" : currentLead?.state || "",
      country: isCountry ? "" : currentLead?.country || "",
      website: isWebsite ? "" : currentLead?.website || "",
      emails: isEmail ? [] : currentLead?.emails || [],
      phones: isPhone ? [] : currentLead?.phones || [],
    };

    setDrawerLeadForm(updatedLead);
    if (selectedDrawerLead) {
      setSelectedDrawerLead(updatedLead);
      setLeads((prev) =>
        prev.map((l) => (l.id === selectedDrawerLead.id ? updatedLead : l)),
      );
      showToast(
        isCore
          ? `Cleared "${keyToDelete}".`
          : `Removed attribute "${keyToDelete}".`,
      );
    }
  };

  const handleSaveDrawerLead = () => {
    if (!drawerLeadForm || !selectedDrawerLead) return;
    const loc = parseLocationDetails(drawerLeadForm);
    const ef = drawerLeadForm.extraFields || {};

    const findEf = (keys) => {
      for (const k of keys) {
        if (k in ef) return ef[k];
      }
      return undefined;
    };

    const newEmail =
      findEf(["Email", "email", "Email Address"]) ?? drawerLeadForm.email ?? "";
    const newContact =
      findEf(["Primary Phone", "Phone", "phone", "contact", "Contact"]) ??
      drawerLeadForm.contact ??
      "";
    const newCity =
      findEf(["City / Hub", "City", "city"]) ??
      drawerLeadForm.city ??
      loc.city ??
      "";
    const newState =
      findEf(["State / Province", "State", "state"]) ??
      drawerLeadForm.state ??
      loc.state ??
      "";
    const newCountry =
      findEf(["Country", "country"]) ??
      drawerLeadForm.country ??
      loc.country ??
      "India";
    const newWebsite =
      findEf(["Website", "Website URL", "website", "url"]) ??
      drawerLeadForm.website ??
      "";

    const updatedLead = {
      ...drawerLeadForm,
      city: newCity,
      country: newCountry,
      state: newState,
      contact: newContact,
      email: newEmail,
      website: newWebsite,
      emails: newEmail ? [newEmail] : [],
      phones: newContact ? [newContact] : [],
      fullName:
        (drawerLeadForm.fullName || "").trim() || selectedDrawerLead.fullName,
      company:
        (drawerLeadForm.company || "").trim() || selectedDrawerLead.company,
      designation:
        (drawerLeadForm.designation || "").trim() ||
        selectedDrawerLead.designation,
    };

    setSelectedDrawerLead(updatedLead);
    setDrawerLeadForm(updatedLead);
    setLeads((prev) =>
      prev.map((l) => (l.id === selectedDrawerLead.id ? updatedLead : l)),
    );
    setIsDrawerEditing(false);
    showToast("Lead details updated successfully.");
  };

  // Approve single lead into MongoDB CRM Database and remove from Auto Leads
  const handlePushLeadToCrm = async (lead) => {
    if (!lead) return;
    if (approvingIds.has(lead.id)) return;

    setApprovingIds((prev) => new Set(prev).add(lead.id));
    showToast(`Approving lead "${lead.fullName}" into CRM...`);

    try {
      const effectiveAllowed =
        Array.isArray(allowedFormFields) && allowedFormFields.length > 0
          ? allowedFormFields
          : readColumnSettings()?.selected || null;
      const payload = buildCrmLeadPayload(lead, effectiveAllowed);
      let res;
      try {
        res = await apiRequest("/leads", { method: "POST", body: payload });
      } catch (apiErr) {
        if (
          apiErr?.message?.includes("Field is not enabled in Master") ||
          apiErr?.message?.includes("important date") ||
          apiErr?.message?.includes("Special Date") ||
          apiErr?.data?.fields ||
          apiErr?.data?.errors?.some((e) => /date/i.test(e.field || e.message || ""))
        ) {
          const rejected = new Set([
            ...(apiErr?.data?.fields || []),
            ...(apiErr?.data?.errors || []).map((e) => e.label || e.field),
          ]);
          if (apiErr?.message?.includes("important date") || apiErr?.message?.includes("Special Date")) {
            rejected.add("Special Date");
          }
          delete payload.contactMethods;
          delete payload.importantDates;
          if (payload.data) {
            delete payload.data["Special Date"];
            for (const f of rejected) delete payload.data[f];
            if (!payload.data["Full Name"]) {
              payload.data["Full Name"] =
                lead.fullName || lead.company || "Lead";
            }
          }
          res = await apiRequest("/leads", { method: "POST", body: payload });
        } else {
          throw apiErr;
        }
      }

      // Save origin so logo appears next to lead name after import into CRM
      const originInfo = {
        source: lead.source,
        sourceUrl: lead.sourceUrl || lead.website || "",
        website: lead.website || "",
      };
      if (res?.lead?.leadId) saveLeadSourceOrigin(res.lead.leadId, originInfo);
      saveLeadSourceOrigin(lead.id, originInfo);
      if (lead.dbId) saveLeadSourceOrigin(lead.dbId, originInfo);
      if (lead._id) saveLeadSourceOrigin(lead._id, originInfo);

      // Persistently record this lead as approved
      saveApprovedLeadId(lead.id);
      if (lead.dbId) saveApprovedLeadId(lead.dbId);
      if (lead._id) saveApprovedLeadId(lead._id);

      // Delete from MongoDB extracted leads collection
      const mongoId = lead.dbId || lead._id || lead.id;
      if (mongoId && /^[a-fA-F0-9]{24}$/.test(mongoId)) {
        await apiRequest(`/leads/extract/${mongoId}`, {
          method: "DELETE",
        }).catch(() => null);
      }

      // Remove from Auto Leads table immediately
      setLeads((prev) => prev.filter((item) => item.id !== lead.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
      if (selectedDrawerLead?.id === lead.id) {
        setSelectedDrawerLead(null);
      }

      showToast(
        `Lead "${lead.fullName}" approved into CRM and removed from Auto Leads!`,
      );
      window.dispatchEvent(new Event("crm-leads-updated"));
    } catch (err) {
      showToast(`Could not approve lead: ${err.message}`);
    } finally {
      setApprovingIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  };

  // Reject single lead: delete from extracted database and remove from table
  const handleRejectLead = async (lead) => {
    if (!lead) return;
    // Persistently mark so it never re-appears on refresh
    saveApprovedLeadId(lead.id);
    if (lead.dbId) saveApprovedLeadId(lead.dbId);
    if (lead._id) saveApprovedLeadId(lead._id);

    // Remove from Auto Leads table immediately
    setLeads((prev) => prev.filter((item) => item.id !== lead.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(lead.id);
      return next;
    });
    if (selectedDrawerLead?.id === lead.id) {
      setSelectedDrawerLead(null);
    }

    // Delete from MongoDB extracted leads collection
    const mongoId = lead.dbId || lead._id || lead.id;
    if (mongoId && /^[a-fA-F0-9]{24}$/.test(mongoId)) {
      await apiRequest(`/leads/extract/${mongoId}`, { method: "DELETE" }).catch(
        () => null,
      );
    }
    showToast(`Lead "${lead.fullName}" rejected and removed from Auto Leads.`);
  };

  // Batch Push / Approve Selected Leads to CRM Database
  const handleBatchCreateInCrm = async () => {
    const targets = leads.filter((l) => selectedIds.has(l.id));
    if (!targets.length) {
      showToast("Please select leads to approve into CRM.");
      return;
    }

    showToast(`Approving ${targets.length} leads into CRM database...`);
    let createdCount = 0;
    const createdIds = new Set();
    let lastError = "";

    const effectiveAllowed =
      Array.isArray(allowedFormFields) && allowedFormFields.length > 0
        ? allowedFormFields
        : readColumnSettings()?.selected || null;

    for (const lead of targets) {
      try {
        const payload = buildCrmLeadPayload(lead, effectiveAllowed);
        let res;
        try {
          res = await apiRequest("/leads", {
            method: "POST",
            body: payload,
          });
        } catch (apiErr) {
          if (
            apiErr?.message?.includes("Field is not enabled in Master") ||
            apiErr?.message?.includes("important date") ||
            apiErr?.message?.includes("Special Date") ||
            apiErr?.data?.fields ||
            apiErr?.data?.errors?.some((e) => /date/i.test(e.field || e.message || ""))
          ) {
            const rejected = new Set([
              ...(apiErr?.data?.fields || []),
              ...(apiErr?.data?.errors || []).map((e) => e.label || e.field),
            ]);
            if (apiErr?.message?.includes("important date") || apiErr?.message?.includes("Special Date")) {
              rejected.add("Special Date");
            }
            delete payload.contactMethods;
            delete payload.importantDates;
            if (payload.data) {
              delete payload.data["Special Date"];
              for (const f of rejected) delete payload.data[f];
              if (!payload.data["Full Name"]) {
                payload.data["Full Name"] =
                  lead.fullName || lead.company || "Lead";
              }
            }
            res = await apiRequest("/leads", {
              method: "POST",
              body: payload,
            });
          } else {
            throw apiErr;
          }
        }

        const originInfo = {
          source: lead.source,
          sourceUrl: lead.sourceUrl || lead.website || "",
          website: lead.website || "",
        };
        if (res?.lead?.leadId)
          saveLeadSourceOrigin(res.lead.leadId, originInfo);
        saveLeadSourceOrigin(lead.id, originInfo);
        if (lead.dbId) saveLeadSourceOrigin(lead.dbId, originInfo);
        if (lead._id) saveLeadSourceOrigin(lead._id, originInfo);

        saveApprovedLeadId(lead.id);
        if (lead.dbId) saveApprovedLeadId(lead.dbId);
        if (lead._id) saveApprovedLeadId(lead._id);

        const mongoId = lead.dbId || lead._id || lead.id;
        if (mongoId && /^[a-fA-F0-9]{24}$/.test(mongoId)) {
          await apiRequest(`/leads/extract/${mongoId}`, {
            method: "DELETE",
          }).catch(() => null);
        }

        createdCount++;
        createdIds.add(lead.id);
      } catch (error) {
        lastError = error.message;
      }
    }

    // Remove approved leads from Auto Leads table
    setLeads((prev) => prev.filter((item) => !createdIds.has(item.id)));
    setSelectedIds(new Set());
    showToast(
      `Approved ${createdCount} of ${targets.length} leads into CRM (removed from Auto Leads).${lastError ? ` ${lastError}` : ""}`,
    );
    window.dispatchEvent(new Event("crm-leads-updated"));
  };

  // Delete batch permanently from MongoDB and Auto Leads table
  const handleBatchDelete = async () => {
    if (!selectedIds.size) return;
    if (
      !confirm(
        `Are you sure you want to delete ${selectedIds.size} extracted leads from database?`,
      )
    )
      return;

    const idsToDelete = Array.from(selectedIds);
    const mongoIds = [];
    const crmLeadIds = [];

    leads.forEach((l) => {
      if (selectedIds.has(l.id)) {
        const mid = l.dbId || l._id || l.id;
        if (mid && /^[a-fA-F0-9]{24}$/.test(mid)) mongoIds.push(mid);
        if (l.leadId) crmLeadIds.push(l.leadId);
      }
    });

    setLeads((prev) => prev.filter((l) => !selectedIds.has(l.id)));
    setSelectedIds(new Set());

    if (mongoIds.length > 0) {
      await apiRequest("/leads/extract", {
        method: "DELETE",
        body: { ids: mongoIds },
      }).catch(() => null);
    }
    for (const lid of crmLeadIds) {
      await apiRequest(`/leads/${lid}`, { method: "DELETE" }).catch(() => null);
    }
    showToast(`Permanently deleted ${idsToDelete.length} leads from database.`);
  };

  // Determine interactive capture target and capability based on backend configuration
  const getInteractiveCaptureTarget = () => {
    const localServiceUrl = getLocalCaptureServiceUrl();
    if (localServiceUrl) {
      return {
        available: true,
        mode: "dedicated_local_service",
        url: `${localServiceUrl}/api/leads/extract`,
        serviceUrl: localServiceUrl,
        auth: false,
      };
    }
    if (isMainApiLocal()) {
      return {
        available: true,
        mode: "local_backend",
        url: "/leads/extract",
        auth: true,
      };
    }
    return {
      available: false,
      mode: "hosted_unavailable",
      reason: "hosted_backend_without_local_service",
    };
  };

  const openHostedCapture = async (targetUrl) => {
    try {
      const capabilities = await apiRequest("/capture/capabilities", {
        timeout: 10000,
      });
      if (capabilities?.enabled === true) {
        setHostedCaptureUrl(targetUrl);
        return true;
      }
      const errorMsg = `Automated browser capture is unavailable for "${targetUrl}". Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
      setUrlFallbackInfo({
        url: targetUrl,
        reason: "hosted_unavailable",
        error: errorMsg,
      });
      setExtractError(errorMsg);
      setUrlExtractTab("file");
    } catch (capabilityError) {
      const code = capabilityError?.code;
      const errorMsg =
        code === "REMOTE_CAPTURE_DISABLED"
          ? `Hosted browser capture is disabled for "${targetUrl}". Upload a saved HTML file instead.`
          : `Automated scraper could not bypass bot security on "${targetUrl}". Upload a saved HTML file instead.`;
      setUrlFallbackInfo({
        url: targetUrl,
        reason: "hosted_unavailable",
        error: errorMsg,
      });
      setExtractError(errorMsg);
      setUrlExtractTab("file");
    }
    setExtractErrorAction({ canRetryInteractive: false, canUploadHtml: true });
    return false;
  };

  const handleHostedCaptureResult = (data) => {
    const targetUrl = hostedCaptureUrl || inputUrl.trim();
    const parsedLeads = normalizeBackendLeads(
      data,
      targetUrl,
    );
    if (!parsedLeads.length) {
      const errorMsg = `The browser loaded the page, but no leads were found on "${targetUrl}". Switched to HTML upload mode — upload its saved HTML file.`;
      setUrlFallbackInfo({
        url: targetUrl,
        reason: "no_leads",
        error: errorMsg,
      });
      setExtractError(errorMsg);
      setUrlExtractTab("file");
      setExtractErrorAction({ canRetryInteractive: true, canUploadHtml: true });
      return;
    }
    setExtractedPreview(parsedLeads);
    setExtractError("");
    setUrlFallbackInfo(null);
    setExtractErrorAction(null);
    showToast(
      `Preview loaded with ${parsedLeads.length} leads. Click 'Import' to save to database.`,
    );
  };

  const handleHostedCaptureError = useCallback((message) => {
    const targetUrl = hostedCaptureUrl || inputUrl.trim();
    const errorMsg = message || `Browser capture failed for "${targetUrl}". Upload a saved HTML file instead.`;
    setUrlFallbackInfo({
      url: targetUrl,
      reason: "capture_error",
      error: errorMsg,
    });
    setExtractError(errorMsg);
    setUrlExtractTab("file");
    setExtractErrorAction({
      canRetryInteractive: false,
      canUploadHtml: true,
      canUseLocalCapture: true,
    });
  }, [hostedCaptureUrl, inputUrl]);

  const handleHostedHtmlFallback = () => {
    const targetUrl = hostedCaptureUrl || inputUrl.trim();
    const errorMsg =
      "Open the page in your normal browser, complete any website access check, then save it as HTML only and upload it here.";
    setHostedCaptureUrl("");
    setUrlFallbackInfo({
      url: targetUrl,
      reason: "manual_fallback",
      error: errorMsg,
    });
    setUrlExtractTab("file");
    setExtractError(errorMsg);
    setExtractErrorAction(null);
  };

  // Safely close URL scraper modal, aborting any active extraction request
  const handleCloseUrlModal = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsExtracting(false);
    setInteractiveNotice("");
    setIsUrlModalOpen(false);
    setExtractError("");
    setUrlFallbackInfo(null);
    setExtractErrorAction(null);
  };

  // Shared interactive extraction function for automatic fallback and manual retry
  const runInteractiveExtraction = async (targetUrl) => {
    if (!targetUrl) return;

    const captureTarget = getInteractiveCaptureTarget();
    if (!captureTarget.available) {
      const errorMsg = `Website access verification required for "${targetUrl}". The remote CRM backend cannot open Chrome directly on your computer. Switched to HTML upload mode — save the webpage as an HTML file in your browser and upload it here.`;
      setUrlFallbackInfo({
        url: targetUrl,
        reason: "verification_required",
        error: errorMsg,
      });
      setExtractError(errorMsg);
      setUrlExtractTab("file");
      setExtractErrorAction({
        canRetryInteractive: false,
        canUploadHtml: true,
      });
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setExtractError("");
    setExtractErrorAction(null);
    setIsExtracting(true);

    // Before using the dedicated capture service, check GET /health
    if (captureTarget.mode === "dedicated_local_service") {
      setInteractiveNotice("Checking local browser capture service...");
      let health;
      try {
        health = await checkLocalCaptureHealth(captureTarget.serviceUrl, {
          signal: controller.signal,
          timeout: 3000,
        });
      } catch (healthErr) {
        if (
          controller.signal.aborted ||
          healthErr.name === "AbortError" ||
          healthErr.code === "REQUEST_ABORTED"
        ) {
          return;
        }
        health = { ok: false, message: CAPTURE_SERVICE_UNAVAILABLE_MESSAGE };
      }

      if (controller.signal.aborted) {
        return;
      }

      if (!health.ok) {
        setInteractiveNotice("");
        const errorMsg = health.message || `Local capture service unavailable for "${targetUrl}". Switched to HTML upload mode.`;
        setUrlFallbackInfo({
          url: targetUrl,
          reason: "health_failed",
          error: errorMsg,
        });
        setExtractError(errorMsg);
        setUrlExtractTab("file");
        setExtractErrorAction({
          canRetryInteractive: true,
          canUploadHtml: true,
        });
        setIsExtracting(false);
        return;
      }
    }

    setInteractiveNotice(
      "Website verification required. Complete verification in the browser, then click ‘Use this loaded page in HCJ’.",
    );
    showToast(
      "Website verification required. Complete verification in the browser, then click ‘Use this loaded page in HCJ’.",
    );

    try {
      const data = await apiRequest(captureTarget.url, {
        method: "POST",
        body: {
          url: targetUrl,
          browserMode: "interactive",
          previewOnly: true,
        },
        auth: captureTarget.auth,
        signal: controller.signal,
        timeout: 100000,
      });

      setInteractiveNotice("");
      const parsedLeads = normalizeBackendLeads(data, targetUrl);
      if (parsedLeads.length === 0) {
        const errorMsg = `No leads could be detected on "${targetUrl}". Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
        setUrlFallbackInfo({
          url: targetUrl,
          reason: "no_leads",
          error: errorMsg,
        });
        setExtractError(errorMsg);
        setUrlExtractTab("file");
        setExtractErrorAction({
          canRetryInteractive: true,
          canUploadHtml: true,
        });
      } else {
        setExtractedPreview(parsedLeads);
        setExtractError("");
        setUrlFallbackInfo(null);
        setExtractErrorAction(null);
        showToast(
          `Preview loaded with ${parsedLeads.length} leads. Click 'Import' to save to database.`,
        );
      }
    } catch (err) {
      if (
        controller.signal.aborted ||
        err.name === "AbortError" ||
        err.code === "REQUEST_ABORTED"
      ) {
        return;
      }
      setInteractiveNotice("");
      console.error("Interactive extraction failed:", err);
      const iCode = err?.code;
      let msg = "";
      let canRetryInteractive = true;

      if (iCode === "INTERACTIVE_CAPTURE_CANCELLED") {
        msg =
          "Browser closed before capture. Switched to HTML upload mode — you can also upload the saved HTML file.";
      } else if (iCode === "INTERACTIVE_CAPTURE_TIMEOUT") {
        msg =
          "No page was captured within 60 seconds. Switched to HTML upload mode — save the page from your browser and upload it here.";
      } else if (iCode === "BROWSER_BUSY") {
        msg =
          "Browser workers are busy or another interactive capture session is active. Switched to HTML upload mode.";
      } else if (iCode === "INTERACTIVE_BROWSER_UNAVAILABLE") {
        msg =
          "Interactive Chrome could not start. Switched to HTML upload mode — save the webpage in your browser and upload it here.";
      } else if (iCode === "INTERACTIVE_CAPTURE_DISABLED") {
        msg =
          "Interactive capture is disabled on this backend. Switched to HTML upload mode — save the page as an HTML file and upload it here.";
        canRetryInteractive = false;
      } else if (iCode === "WEBSITE_BLOCKED") {
        msg =
          `The website "${targetUrl}" refused the automated browser session. Switched to HTML upload mode — save the page as an HTML file in your browser and upload it here.`;
      } else {
        const rawMsg = err.message || "";
        if (
          captureTarget.mode === "dedicated_local_service" &&
          /cannot reach|failed to fetch|networkerror/i.test(rawMsg)
        ) {
          msg = CAPTURE_SERVICE_UNAVAILABLE_MESSAGE;
        } else {
          msg =
            rawMsg ||
            `Interactive browser capture failed for "${targetUrl}". Switched to HTML upload mode.`;
        }
      }

      setUrlFallbackInfo({
        url: targetUrl,
        reason: "interactive_failed",
        error: msg,
      });
      setExtractError(msg);
      setUrlExtractTab("file");
      setExtractErrorAction({ canRetryInteractive, canUploadHtml: true });
    } finally {
      setIsExtracting(false);
    }
  };

  // Manual interactive retry handler delegating to shared function
  const handleRetryInteractive = async () => {
    const targetUrl = inputUrl.trim();
    if (!targetUrl || isExtracting) return;
    await runInteractiveExtraction(targetUrl);
  };

  const handleUseLocalBrowserCapture = (targetUrl) => {
    try {
      window.localStorage.setItem(
        "hcj_local_capture_url",
        "http://127.0.0.1:3001",
      );
    } catch {
      setHostedCaptureUrl("");
      setExtractError(
        "Could not enable local browser capture because browser storage is unavailable.",
      );
      setExtractErrorAction({
        canRetryInteractive: false,
        canUploadHtml: true,
      });
      return;
    }
    setHostedCaptureUrl("");
    void runInteractiveExtraction(targetUrl);
  };

  // Backend Scraper Lead Extraction (POST /api/leads/extract & POST /api/leads/extract-page)
  const handleTriggerUrlExtraction = async () => {
    if (isExtracting) return;
    setExtractError("");
    setExtractErrorAction(null);
    setInteractiveNotice("");
    setExtractedPreview([]); // Clear stale previews when starting a new extraction

    // 1. Website URL Scraping -> POST /api/leads/extract with link
    if (urlExtractTab === "url") {
      const targetUrl = inputUrl.trim();
      if (!targetUrl) {
        setExtractError(
          "Please enter a valid website or directory URL to scrape.",
        );
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsExtracting(true);
      showToast("Scraping leads from URL via backend scraper...");

      let data;
      try {
        data = await apiRequest("/leads/extract", {
          method: "POST",
          body: {
            url: targetUrl,
            previewOnly: true,
          },
          signal: controller.signal,
          timeout: 100000,
        });
      } catch (err) {
        if (
          controller.signal.aborted ||
          err.name === "AbortError" ||
          err.code === "REQUEST_ABORTED"
        ) {
          return;
        }

        const isBlockOrConnectionError =
          err?.code === "WEBSITE_BLOCKED" ||
          err?.code === "BROWSER_CONNECTION_FAILED" ||
          err?.code === "BROWSER_UNAVAILABLE" ||
          err?.code === "BROWSER_TIMEOUT";

        const captureTarget = getInteractiveCaptureTarget();

        if (err?.code === "WEBSITE_BLOCKED") {
          // This is deliberately code-based: HTTP 502 can represent several failures.
          if (captureTarget.available) {
            await runInteractiveExtraction(targetUrl);
            return;
          }
          const opened = await openHostedCapture(targetUrl);
          if (!opened) {
            const errorMsg = `Website blocked automated crawler for "${targetUrl}". Anti-bot protection or security challenge prevented direct URL scraping. Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
            setUrlFallbackInfo({
              url: targetUrl,
              reason: "blocked",
              error: errorMsg,
            });
            setExtractError(errorMsg);
            setUrlExtractTab("file");
            setExtractErrorAction({
              canRetryInteractive: false,
              canUploadHtml: true,
            });
          }
          return;
        }

        if (isBlockOrConnectionError) {
          if (captureTarget.available) {
            await runInteractiveExtraction(targetUrl);
            return;
          }
          const errorMsg = `Automated crawler could not reach or load "${targetUrl}". The website may block bots or timed out. Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
          setUrlFallbackInfo({
            url: targetUrl,
            reason: "connection_error",
            error: errorMsg,
          });
          setExtractError(errorMsg);
          setUrlExtractTab("file");
          setExtractErrorAction({
            canRetryInteractive: false,
            canUploadHtml: true,
          });
          return;
        } else {
          console.error("Backend URL Scrap error:", err);
          const rawMsg = (err.message || "").replace(/\.+$/, "");
          const isNetwork = /cannot reach|failed to fetch|networkerror/i.test(rawMsg);
          const errorMsg = isNetwork
            ? `${rawMsg}. Please ensure the backend server is running.`
            : `Could not extract leads from "${targetUrl}": ${rawMsg || "Scraper failed"}. Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
          setUrlFallbackInfo({
            url: targetUrl,
            reason: "scraper_error",
            error: errorMsg,
          });
          setExtractError(errorMsg);
          setUrlExtractTab("file");
          setExtractErrorAction({
            canRetryInteractive: false,
            canUploadHtml: true,
          });
          return;
        }
      } finally {
        setIsExtracting(false);
      }

      if (data) {
        const parsedLeads = normalizeBackendLeads(data, targetUrl);

        if (parsedLeads.length === 0) {
          if (
            data?.summary?.duplicates > 0 ||
            data?.message?.toLowerCase().includes("already saved")
          ) {
            setExtractError(
              data.message ||
                "This lead was already extracted and is saved in your database.",
            );
          } else {
            const errorMsg = `Backend returned 0 leads from "${targetUrl}". The page may require login, render content dynamically via JavaScript, or block automated bots. Switched to HTML upload mode — save the webpage in your browser and upload it here.`;
            setUrlFallbackInfo({
              url: targetUrl,
              reason: "no_leads",
              error: errorMsg,
            });
            setExtractError(errorMsg);
            setUrlExtractTab("file");
            setExtractErrorAction({
              canRetryInteractive: false,
              canUploadHtml: true,
            });
          }
        } else {
          setExtractedPreview(parsedLeads);
          setExtractError("");
          setUrlFallbackInfo(null);
          setExtractErrorAction(null);
          showToast(
            `Preview loaded with ${parsedLeads.length} leads. Click 'Import' to save to database.`,
          );
        }
      }
      return;
    }

    // 2. HTML File Upload Scraping -> POST /api/leads/extract-page with file
    if (urlExtractTab === "file") {
      if (!selectedHtmlFile) {
        setExtractError(
          "Please select or drop an HTML file (.html, .htm) to scrap.",
        );
        return;
      }

      setIsExtracting(true);
      showToast(
        `Uploading and scraping "${selectedHtmlFile.name}" via backend...`,
      );

      const fileName = /\.html?$/i.test(selectedHtmlFile.name)
        ? selectedHtmlFile.name
        : `${selectedHtmlFile.name}.html`;
      const fallbackUrl =
        inputUrl.trim() && /^https?:\/\//i.test(inputUrl.trim())
          ? inputUrl.trim()
          : "";

      try {
        const formData = new FormData();
        formData.append("file", selectedHtmlFile, fileName);
        if (fallbackUrl) {
          formData.append("url", fallbackUrl);
        }
        formData.append("previewOnly", "true");
        const data = await apiRequest("/leads/extract-page", {
          method: "POST",
          body: formData,
        });

        const parsedLeads = normalizeBackendLeads(
          data,
          fallbackUrl || selectedHtmlFile.name,
        );

        if (parsedLeads.length === 0) {
          // Client-side fallback if backend returns empty array
          const text = await selectedHtmlFile.text();
          const fallback = extractLeadsFromContent(
            text,
            fallbackUrl || selectedHtmlFile.name,
          );
          if (fallback.length > 0) {
            setExtractedPreview(fallback);
            setExtractError("");
            setUrlFallbackInfo(null);
            showToast(
              `Extracted ${fallback.length} leads in preview mode via local parser!`,
            );
          } else if (
            data?.summary?.duplicates > 0 ||
            data?.message?.toLowerCase().includes("already saved")
          ) {
            setExtractError(
              data.message ||
                "This lead was already extracted and is saved in your database.",
            );
          } else {
            setExtractError("No leads could be detected in this HTML file.");
          }
        } else {
          setExtractedPreview(parsedLeads);
          setExtractError("");
          setUrlFallbackInfo(null);
          showToast(
            `Preview loaded with ${parsedLeads.length} leads. Click 'Import' to save to database.`,
          );
        }
      } catch (err) {
        console.error("Backend file scrap error:", err);
        // Fallback to client-side parsing so the user still gets their leads!
        try {
          const text = await selectedHtmlFile.text();
          const fallback = extractLeadsFromContent(
            text,
            fallbackUrl || selectedHtmlFile.name,
          );
          if (fallback.length > 0) {
            setExtractedPreview(fallback);
            setExtractError("");
            setUrlFallbackInfo(null);
            showToast(
              `Extracted ${fallback.length} leads via local fallback parser!`,
            );
          } else {
            setExtractError(`Scraper error: ${err.message}`);
          }
        } catch (fallbackErr) {
          console.error("Client fallback error:", fallbackErr);
          setExtractError(`Upload error: ${err.message}`);
        }
      } finally {
        setIsExtracting(false);
      }
      return;
    }
  };

  // Confirm URL Extraction Import into Table for Review and Save to DB
  const handleConfirmUrlImport = async () => {
    if (!extractedPreview.length || isImporting) return;
    setIsImporting(true);

    // Sanitize leads to ensure valid URL and clean contacts so MongoDB validation never fails
    const toImport = extractedPreview.map((lead) => {
      let validSourceUrl = (lead.sourceUrl || inputUrl || "").trim();
      if (!/^https?:\/\//i.test(validSourceUrl)) {
        validSourceUrl = "https://web-extract.local";
      }
      const cleanEmails = (
        Array.isArray(lead.emails) ? lead.emails : [lead.email]
      )
        .filter((e) => typeof e === "string" && e.trim().includes("@"))
        .map((e) => e.trim().toLowerCase());
      const cleanPhones = (
        Array.isArray(lead.phones) ? lead.phones : [lead.contact]
      )
        .filter(
          (p) => typeof p === "string" && p.replace(/\D/g, "").length >= 5,
        )
        .map((p) => p.trim());

      return {
        ...lead,
        source: detectSourcePlatform(
          validSourceUrl || lead.website,
          lead.source || "Website URL",
        ),
        sourceUrl: validSourceUrl,
        sourcePages: [validSourceUrl],
        companyName:
          lead.company ||
          lead.companyName ||
          lead.fullName ||
          "Extracted Business",
        fullName: lead.fullName || lead.company || "",
        emails: cleanEmails,
        email: cleanEmails[0] || "",
        phones: cleanPhones,
        contact: cleanPhones[0] || "",
        addresses:
          Array.isArray(lead.addresses) && lead.addresses.length
            ? lead.addresses
            : lead.address
              ? [lead.address]
              : [],
        websites:
          Array.isArray(lead.websites) && lead.websites.length
            ? lead.websites
            : lead.website
              ? [lead.website]
              : [],
        description: lead.notes || lead.description || "",
        status: "Pending Review",
      };
    });

    try {
      showToast(`Saving ${toImport.length} lead(s) to database...`);
      // Call backend to persist extracted leads in MongoDB ExtractedLead collection
      const saveRes = await apiRequest("/leads/extract/save", {
        method: "POST",
        body: { leads: toImport },
      });

      const duplicatesCount = saveRes?.duplicates?.length || 0;
      const savedCount = saveRes?.leads?.length || 0;

      if (savedCount > 0) {
        showToast(
          duplicatesCount > 0
            ? `Saved ${savedCount} new lead(s). ${duplicatesCount} duplicate(s) already existed.`
            : `Saved ${savedCount} lead(s) to database!`,
        );
      } else if (duplicatesCount > 0) {
        showToast(
          `Lead is already saved in database (${duplicatesCount} duplicate skipped). Table refreshed.`,
        );
      } else {
        showToast(`Import processed.`);
      }

      // Optimistically update table with the saved/imported leads immediately
      const savedOrImported = saveRes?.leads?.length ? saveRes.leads : toImport;
      const normalizedNew = normalizeBackendLeads(savedOrImported);
      if (normalizedNew.length) {
        setLeads((prev) => deduplicateLeads([...normalizedNew, ...prev]));
        setTotal((prev) => Math.max(prev + normalizedNew.length, normalizedNew.length));
      }

      // Always reload the authoritative unique leads directly from MongoDB
      await fetchAndSyncDatabase();
    } catch (err) {
      console.warn("Could not save to /leads/extract/save:", err.message);
      showToast(`Database note: ${err.message}`);
      // Fallback: merge locally with strict deduplication
      setLeads((prev) => deduplicateLeads([...toImport, ...prev]));
    } finally {
      setIsImporting(false);
    }

    setIsUrlModalOpen(false);
    setExtractedPreview([]);
    setInputUrl("");
    setSelectedHtmlFile(null);
    setExtractError("");
  };

  // Paragraph / Multi-lead Extraction Execution using POST /api/leads/extract-text
  const handleParagraphExtractSubmit = async (e) => {
    e?.preventDefault?.();
    const rawInput = rawParagraphText.trim();
    if (!rawInput || isExtractingParagraph) return;

    // Validate limits (max 25 leads, 20k chars per single lead, 100k bytes)
    const validation = validateTextLeadInput(rawInput, textExtractFormat);
    if (!validation.valid) {
      setParagraphError(validation.error);
      return;
    }

    setIsExtractingParagraph(true);
    setParagraphError("");
    setMultiLeadResult(null);

    // Intelligently prepare text and dossier if in paragraph/auto mode with freeform text
    const isFreeform =
      textExtractFormat === "paragraph" ||
      (textExtractFormat === "auto" &&
        !rawInput.startsWith("[") &&
        !rawInput.startsWith("{") &&
        !rawInput.includes("\t") &&
        !rawInput.includes(","));
    const textToExtract = isFreeform ? prepareLeadTextForExtraction(rawInput) : rawInput;
    const fullDossier = isFreeform ? parseFullDossierDetails(rawInput) : {};

    const payload = buildTextExtractionPayload(textToExtract, textExtractFormat, {
      fieldSources: fullDossier,
    });

    try {
      const res = await apiRequest("/leads/extract-text", {
        method: "POST",
        body: payload,
      });

      const result = parseExtractionResult(res);

      if (result.savedCount > 0) {
        if (result.savedCount === 1) {
          const savedLead = result.savedLeads[0];
          const leadId = savedLead._id || savedLead.id;
          if (leadId && Object.keys(fullDossier).length > 0) {
            try {
              localStorage.setItem(
                `hcj-rich-lead-fields:${leadId}`,
                JSON.stringify(fullDossier),
              );
            } catch {}
          }
        }

        // Optimistically merge ONLY the successfully saved leads into local state
        const normalizedNew = normalizeBackendLeads(result.savedLeads);
        if (normalizedNew.length) {
          setLeads((prev) => deduplicateLeads([...normalizedNew, ...prev]));
          setTotal((prev) => Math.max(prev + normalizedNew.length, normalizedNew.length));
        }

        await fetchAndSyncDatabase();

        const summaryMsg = formatExtractionSummary(result);
        showToast(summaryMsg);

        // If partial success (some saved, some failed or duplicates), keep modal open to show row failures
        if (result.isPartialSuccess) {
          setMultiLeadResult(result);
        } else {
          // Total success
          setIsParagraphModalOpen(false);
          setRawParagraphText("");
          setParagraphError("");
          setMultiLeadResult(null);
          setShowAllPreviewFields(false);
        }
      } else {
        // No leads saved
        setMultiLeadResult(result);
        setParagraphError(result.message || "No valid leads could be extracted.");
      }
    } catch (err) {
      const parsedErr = parseExtractionResult(null, err);
      setMultiLeadResult(parsedErr);

      if (parsedErr.status === 401) {
        setParagraphError(parsedErr.message);
        setIsUnauthorized(true);
      } else if (parsedErr.status === 409) {
        setParagraphError(parsedErr.message);
        showToast(
          parsedErr.duplicatesCount > 1
            ? `${parsedErr.duplicatesCount} duplicate leads already exist in database.`
            : "Duplicate lead: already exists in database.",
        );
      } else if (parsedErr.status === 422) {
        setParagraphError(parsedErr.message);
      } else {
        setParagraphError(
          parsedErr.message ||
            "Lead extraction failed. Please check that the backend server is running.",
        );
      }
    } finally {
      setIsExtractingParagraph(false);
    }
  };

  // Export rows to CSV
  const handleExportCsv = () => {
    const list = selectedIds.size
      ? leads.filter((l) => selectedIds.has(l.id))
      : filteredLeads;
    const headers = [
      "Full Name",
      "Company",
      "Contact",
      "Email",
      "City",
      "Source",
      "Status",
      "Created On",
      "Notes",
    ];
    const rows = list.map((l) => [
      `"${l.fullName}"`,
      `"${l.company}"`,
      `"${l.contact}"`,
      `"${l.email}"`,
      `"${l.city}"`,
      `"${l.source}"`,
      `"${l.status}"`,
      `"${l.createdOn}"`,
      `"${(l.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `auto-leads-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`${list.length} extracted leads exported.`);
  };

  return (
    <div className="min-h-[calc(100vh-78px)] p-[28px_32px_48px] bg-gradient-to-br from-[#f4f8fe] to-[#eaf2fd] dark:from-[#0e1726] dark:to-[#121d30] text-[#152c4a] dark:text-[#d8e5f5]">
      {/* Toast Notice */}
      {toastNotice && (
        <div
          className="fixed bottom-6 right-6 z-[120] px-4 py-3 rounded-lg shadow-xl bg-slate-900/95 dark:bg-slate-100/95 text-white dark:text-slate-900 font-medium text-sm flex items-center gap-2 border border-slate-800 dark:border-slate-200 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2"
          role="status"
        >
          {toastNotice}
        </div>
      )}

      {/* 1. Page Header */}
      <header className="flex items-center justify-between gap-5 mb-6 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-[52px] h-[52px] rounded-[14px] bg-[#e1efff] dark:bg-[#192a44] text-[#0b72f5] dark:text-[#4da3ff] grid place-items-center shrink-0 shadow-[0_4px_12px_rgba(11,114,245,0.12)]">
            <Sparkles size={26} />
          </div>
          <div>
            <h1 className="m-0 text-[27px] font-[750] tracking-[-0.6px] text-[#0d223f] dark:text-[#f1f6fd] flex items-center gap-2.5">
              Auto Leads
            </h1>
            <p className="m-0 mt-1 text-[13.5px] text-[#637d9f] dark:text-[#8da3be] font-[450]">
              Extract and create leads automatically using text, notes or a
              website URL.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Header Search */}
          <div className="flex items-center gap-2.5 bg-white dark:bg-[#152238] border border-[#d4e2f2] dark:border-[#243650] rounded-[9px] h-[42px] px-3.5 min-w-[280px] text-[#7992af] dark:text-[#8da3be] shadow-[0_2px_6px_rgba(16,40,75,0.03)] transition-all duration-200 focus-within:border-[#0d70f0] focus-within:ring-3 focus-within:ring-[#0d70f0]/12">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search leads, company, email, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border-0 outline-none bg-transparent w-full text-[13px] text-[#193557] dark:text-[#f1f6fd] placeholder-[#8fa5c1] dark:placeholder-[#647b99]"
            />
          </div>

          {/* Time Filter */}
          <div className="relative">
            <button
              type="button"
              className="inline-flex items-center gap-2 h-[42px] px-3.5 bg-white dark:bg-[#152238] border border-[#d4e2f2] dark:border-[#243650] rounded-[9px] text-[13px] font-[550] text-[#2b4b70] dark:text-[#d8e5f5] cursor-pointer shadow-[0_2px_6px_rgba(16,40,75,0.03)] hover:bg-[#f7faff] dark:hover:bg-[#1c3050] hover:border-[#a8c7ed] dark:hover:border-[#3b82f6] transition-colors duration-150"
              onClick={() => {
                const times = ["All Time", "Today", "This Week", "This Month"];
                const next =
                  times[(times.indexOf(timeFilter) + 1) % times.length];
                setTimeFilter(next);
              }}
            >
              <Calendar size={15} />
              <span>{timeFilter}</span>
              <ChevronDown size={14} />
            </button>
          </div>

          {/* Add Auto Leads Dropdown */}
          <div className="relative" ref={addDropdownRef}>
            <button
              type="button"
              className="inline-flex items-center gap-2 h-[42px] px-[18px] bg-[#0876ff] hover:bg-[#0667e3] border border-[#0876ff] rounded-[9px] text-white text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-px transition-all duration-180"
              onClick={() => setIsAddMenuOpen((prev) => !prev)}
            >
              <Plus size={18} />
              <span>Add Auto Leads</span>
              <ChevronDown size={14} />
            </button>

            {isAddMenuOpen && (
              <div className="absolute top-[calc(100%+8px)] right-0 w-[290px] bg-white dark:bg-[#152238] border border-[#d6e4f4] dark:border-[#243650] rounded-xl shadow-[0_14px_34px_rgba(15,38,68,0.14)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.4)] p-2 z-[100] animate-in fade-in slide-in-from-top-1.5 duration-150">
                <button
                  type="button"
                  className="flex items-start gap-3 w-full p-[10px_12px] bg-transparent hover:bg-[#f0f6ff] dark:hover:bg-[#1a2c47] border-0 rounded-lg text-left cursor-pointer transition-colors duration-150"
                  onClick={() => {
                    setIsAddMenuOpen(false);
                    setParagraphError("");
                    setIsParagraphModalOpen(true);
                  }}
                >
                  <div className="w-[34px] h-[34px] rounded-lg bg-[#e7f2ff] dark:bg-[#1c3354] text-[#0d70f0] dark:text-[#4da3ff] grid place-items-center shrink-0 mt-0.5">
                    <FileText size={17} />
                  </div>
                  <div>
                    <strong className="block text-[13.5px] font-[650] text-[#122847] dark:text-[#f1f6fd]">
                      From Paragraph / Text
                    </strong>
                    <span className="block text-[11.5px] text-[#6882a2] dark:text-[#8da3be] mt-0.5 leading-[1.35]">
                      Paste notes, message or transcript
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="flex items-start gap-3 w-full p-[10px_12px] bg-transparent hover:bg-[#f0f6ff] dark:hover:bg-[#1a2c47] border-0 rounded-lg text-left cursor-pointer transition-colors duration-150"
                  onClick={() => {
                    setIsAddMenuOpen(false);
                    setIsUrlModalOpen(true);
                  }}
                >
                  <div className="w-[34px] h-[34px] rounded-lg bg-[#e7f2ff] dark:bg-[#1c3354] text-[#0d70f0] dark:text-[#4da3ff] grid place-items-center shrink-0 mt-0.5">
                    <LinkIcon size={17} />
                  </div>
                  <div>
                    <strong className="block text-[13.5px] font-[650] text-[#122847] dark:text-[#f1f6fd]">
                      From Website URL
                    </strong>
                    <span className="block text-[11.5px] text-[#6882a2] dark:text-[#8da3be] mt-0.5 leading-[1.35]">
                      Extract leads from any webpage
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. Stat Cards Grid */}
      <section className="grid grid-cols-1 min-[601px]:grid-cols-2 min-[1081px]:grid-cols-4 gap-[18px] mb-6">
        {/* Card 1: Total Extracted */}
        <div
          role="button"
          tabIndex={0}
          className={`flex items-center gap-4 bg-white dark:bg-[#152238] rounded-[14px] p-[18px_20px] cursor-pointer transition-all duration-200 relative text-left select-none hover:-translate-y-0.5 hover:border-[#bad3f3] dark:hover:border-[#335980] hover:shadow-[0_8px_24px_rgba(22,45,75,0.07)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
            statusFilter === "all"
              ? "border border-[#0b72f5] shadow-[0_0_0_2px_rgba(11,114,245,0.15),0_8px_24px_rgba(11,114,245,0.08)] dark:shadow-[0_0_0_2px_rgba(11,114,245,0.25),0_8px_24px_rgba(0,0,0,0.4)]"
              : "border border-[#e1ebf6] dark:border-[#243650] shadow-[0_4px_16px_rgba(22,45,75,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
          }`}
          onClick={() => setStatusFilter("all")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter("all");
            }
          }}
          title="Click to view all extracted leads"
        >
          <div className="w-12 h-12 rounded-xl grid place-items-center shrink-0 bg-[#e7f2ff] dark:bg-[#1a3354] text-[#0975ff] dark:text-[#38bdf8]">
            <FileText size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="text-[26px] font-[750] text-[#0d223f] dark:text-[#f1f6fd] leading-[1.1] tracking-[-0.5px]">
                {stats.total}
              </span>
              <span className="inline-flex items-center gap-0.5 px-[7px] py-0.5 rounded-xl text-[11px] font-bold leading-[1.3] bg-[#d4f8e6] dark:bg-[#13382c] text-[#059669] dark:text-[#34d399]">
                ↑ 12%
              </span>
            </div>
            <div className="mt-1 text-[13px] text-[#6a82a2] dark:text-[#8da3be] font-medium truncate">
              Total Extracted Leads
            </div>
          </div>
        </div>

        {/* Card 2: Successfully Created */}
        <div
          role="button"
          tabIndex={0}
          className={`flex items-center gap-4 bg-white dark:bg-[#152238] rounded-[14px] p-[18px_20px] cursor-pointer transition-all duration-200 relative text-left select-none hover:-translate-y-0.5 hover:border-[#bad3f3] dark:hover:border-[#335980] hover:shadow-[0_8px_24px_rgba(22,45,75,0.07)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
            statusFilter === "Created"
              ? "border border-[#0b72f5] shadow-[0_0_0_2px_rgba(11,114,245,0.15),0_8px_24px_rgba(11,114,245,0.08)] dark:shadow-[0_0_0_2px_rgba(11,114,245,0.25),0_8px_24px_rgba(0,0,0,0.4)]"
              : "border border-[#e1ebf6] dark:border-[#243650] shadow-[0_4px_16px_rgba(22,45,75,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
          }`}
          onClick={() => setStatusFilter("Created")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter("Created");
            }
          }}
          title="Click to filter by Successfully Created leads"
        >
          <div className="w-12 h-12 rounded-xl grid place-items-center shrink-0 bg-[#e2f9ee] dark:bg-[#13382c] text-[#059669] dark:text-[#34d399]">
            <CheckCircle2 size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="text-[26px] font-[750] text-[#0d223f] dark:text-[#f1f6fd] leading-[1.1] tracking-[-0.5px]">
                {stats.created}
              </span>
              <span className="inline-flex items-center gap-0.5 px-[7px] py-0.5 rounded-xl text-[11px] font-bold leading-[1.3] bg-[#d4f8e6] dark:bg-[#13382c] text-[#059669] dark:text-[#34d399]">
                ↑ 8%
              </span>
            </div>
            <div className="mt-1 text-[13px] text-[#6a82a2] dark:text-[#8da3be] font-medium truncate">
              Successfully Created
            </div>
          </div>
        </div>

        {/* Card 3: Pending Review */}
        <div
          role="button"
          tabIndex={0}
          className={`flex items-center gap-4 bg-white dark:bg-[#152238] rounded-[14px] p-[18px_20px] cursor-pointer transition-all duration-200 relative text-left select-none hover:-translate-y-0.5 hover:border-[#bad3f3] dark:hover:border-[#335980] hover:shadow-[0_8px_24px_rgba(22,45,75,0.07)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
            statusFilter === "Pending"
              ? "border border-[#0b72f5] shadow-[0_0_0_2px_rgba(11,114,245,0.15),0_8px_24px_rgba(11,114,245,0.08)] dark:shadow-[0_0_0_2px_rgba(11,114,245,0.25),0_8px_24px_rgba(0,0,0,0.4)]"
              : "border border-[#e1ebf6] dark:border-[#243650] shadow-[0_4px_16px_rgba(22,45,75,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
          }`}
          onClick={() => setStatusFilter("Pending")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter("Pending");
            }
          }}
          title="Click to filter by Pending Review leads"
        >
          <div className="w-12 h-12 rounded-xl grid place-items-center shrink-0 bg-[#fef4df] dark:bg-[#382b14] text-[#d97706] dark:text-[#fbbf24]">
            <Clock size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="text-[26px] font-[750] text-[#0d223f] dark:text-[#f1f6fd] leading-[1.1] tracking-[-0.5px]">
                {stats.pending}
              </span>
              <span className="inline-flex items-center gap-0.5 px-[7px] py-0.5 rounded-xl text-[11px] font-bold leading-[1.3] bg-[#ffe3e3] dark:bg-[#38181a] text-[#dc2626] dark:text-[#f87171]">
                ↓ 2%
              </span>
            </div>
            <div className="mt-1 text-[13px] text-[#6a82a2] dark:text-[#8da3be] font-medium truncate">
              Pending Review
            </div>
          </div>
        </div>

        {/* Card 4: Failed / Duplicate */}
        <div
          role="button"
          tabIndex={0}
          className={`flex items-center gap-4 bg-white dark:bg-[#152238] rounded-[14px] p-[18px_20px] cursor-pointer transition-all duration-200 relative text-left select-none hover:-translate-y-0.5 hover:border-[#bad3f3] dark:hover:border-[#335980] hover:shadow-[0_8px_24px_rgba(22,45,75,0.07)] dark:hover:shadow-[0_8px_24px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
            statusFilter === "Failed"
              ? "border border-[#0b72f5] shadow-[0_0_0_2px_rgba(11,114,245,0.15),0_8px_24px_rgba(11,114,245,0.08)] dark:shadow-[0_0_0_2px_rgba(11,114,245,0.25),0_8px_24px_rgba(0,0,0,0.4)]"
              : "border border-[#e1ebf6] dark:border-[#243650] shadow-[0_4px_16px_rgba(22,45,75,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.2)]"
          }`}
          onClick={() => setStatusFilter("Failed")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStatusFilter("Failed");
            }
          }}
          title="Click to filter by Failed / Duplicate leads"
        >
          <div className="w-12 h-12 rounded-xl grid place-items-center shrink-0 bg-[#fee7e7] dark:bg-[#38181a] text-[#dc2626] dark:text-[#f87171]">
            <XCircle size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="text-[26px] font-[750] text-[#0d223f] dark:text-[#f1f6fd] leading-[1.1] tracking-[-0.5px]">
                {stats.failed}
              </span>
            </div>
            <div className="mt-1 text-[13px] text-[#6a82a2] dark:text-[#8da3be] font-medium truncate">
              Failed / Duplicate
            </div>
          </div>
        </div>
      </section>

      {/* 3. Extracted Leads Table Card */}
      <section className="bg-white dark:bg-[#152238] border border-[#e1ebf6] dark:border-[#243650] rounded-2xl shadow-[0_4px_20px_rgba(22,45,75,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.25)] text-[#152c4a] dark:text-[#d8e5f5] overflow-hidden">
        {/* Table Top Bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#e8eff7] dark:border-[#243650] bg-white dark:bg-[#111b2b] flex-wrap">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-[750] text-[#0d223f] dark:text-[#f1f6fd] m-0 tracking-tight">
              Extracted Leads
            </h2>
            <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2.5 rounded-full text-xs font-bold bg-[#e8f2fe] text-[#0b72f5] dark:bg-[#192b45] dark:text-[#38bdf8] border border-[#cbe0fb] dark:border-[#24426b]">
              {filteredLeads.length}
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Table Search */}
            <div className="flex items-center gap-2 bg-[#f8fbff] dark:bg-[#142338] border border-[#d4e2f2] dark:border-[#253a54] rounded-lg h-9 px-3 min-w-[220px] sm:min-w-[260px] text-[#7d96b3] dark:text-[#8ea5c0] transition-all duration-150 focus-within:bg-white focus-within:dark:bg-[#15253b] focus-within:border-[#0d70f0] focus-within:ring-[2.5px] focus-within:ring-[#0d70f0]/12">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search extracted leads..."
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="border-0 outline-none bg-transparent w-full text-[12.5px] text-[#1a3658] dark:text-[#f1f6fd] placeholder-[#8fa5c1] dark:placeholder-[#647b99]"
              />
              {tableSearch && (
                <button
                  type="button"
                  className="bg-transparent border-0 cursor-pointer text-[#8fa5c1] hover:text-[#4b6a8d] dark:hover:text-[#cbd5e1] p-0.5 rounded transition-colors"
                  onClick={() => setTableSearch("")}
                  aria-label="Clear table search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Filters Menu Button */}
            <div className="relative" ref={filtersDropdownRef}>
              <button
                type="button"
                className={`inline-flex items-center gap-[7px] h-9 px-3.5 border rounded-lg text-[12.5px] font-[550] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
                  activeFilterCount > 0
                    ? "bg-[#eef5ff] dark:bg-[#132c4a] border-[#0b72f5] text-[#0b72f5] dark:text-[#38bdf8]"
                    : "bg-white dark:bg-[#142338] border-[#d4e2f2] dark:border-[#253a54] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1a2d48] hover:border-[#adcaf0] dark:hover:border-[#385980]"
                }`}
                onClick={() => setIsFiltersOpen((prev) => !prev)}
              >
                <Filter size={15} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="bg-[#0876ff] text-white px-1.5 py-px rounded-full text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {isFiltersOpen && (
                <div className="absolute top-[calc(100%+8px)] right-0 w-[270px] max-h-[460px] overflow-y-auto bg-white dark:bg-[#152238] border border-[#d6e4f4] dark:border-[#243650] rounded-xl shadow-[0_14px_34px_rgba(15,38,68,0.16)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.5)] p-2 z-[100] animate-in fade-in slide-in-from-top-1.5 duration-150 scrollbar-thin">
                  {/* Header & Reset all button */}
                  <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#e8eff7] dark:border-[#243650] mb-1">
                    <span className="text-xs font-bold text-[#142d4d] dark:text-[#f1f6fd]">
                      Filter Leads
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-[11px] font-semibold text-[#ef4444] hover:underline cursor-pointer bg-transparent border-0 p-0 flex items-center gap-1"
                      >
                        <RotateCcw size={10} />
                        <span>Reset all</span>
                      </button>
                    )}
                  </div>

                  {/* 1. Contact Details Filter */}
                  <div className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-bold text-[#7a95b5] dark:text-[#8fa5c1] uppercase tracking-wider flex items-center gap-1.5">
                    <PhoneCall size={11} className="text-[#0876ff]" />
                    <span>Contact Info</span>
                  </div>
                  {[
                    { id: "all", label: "All Contacts" },
                    { id: "no_contact", label: "No Contact" },
                    { id: "no_email", label: "No Email" },
                    { id: "no_both", label: "No Both" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`flex items-center gap-2 w-full px-2.5 py-1.5 border-0 bg-transparent rounded-[7px] text-[12px] text-left cursor-pointer transition-colors duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#1a2d48] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] ${
                        contactFilter === item.id
                          ? "font-bold text-[#0876ff] dark:text-[#38bdf8] bg-[#f0f6ff]/70 dark:bg-[#1a2d48]/70"
                          : "font-medium text-[#1e3a5f] dark:text-[#d8e5f5]"
                      }`}
                      onClick={() => {
                        setContactFilter(item.id);
                        setIsFiltersOpen(false);
                      }}
                    >
                      {contactFilter === item.id ? (
                        <Check
                          size={13}
                          className="shrink-0 text-[#0876ff] dark:text-[#38bdf8]"
                        />
                      ) : (
                        <span className="w-[13px] shrink-0" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}

                  {/* 2. Status Filter */}
                  <div className="px-2.5 pt-2.5 pb-1 text-[10.5px] font-bold text-[#7a95b5] dark:text-[#8fa5c1] uppercase tracking-wider border-t border-[#e5edf6] dark:border-[#243650] mt-1.5 flex items-center gap-1.5">
                    <CheckCircle2 size={11} className="text-[#059669]" />
                    <span>Status</span>
                  </div>
                  {["all", "Created", "Pending", "Failed"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`flex items-center gap-2 w-full px-2.5 py-1.5 border-0 bg-transparent rounded-[7px] text-[12px] text-left cursor-pointer transition-colors duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#1a2d48] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] ${
                        statusFilter === st
                          ? "font-bold text-[#0876ff] dark:text-[#38bdf8] bg-[#f0f6ff]/70 dark:bg-[#1a2d48]/70"
                          : "font-medium text-[#1e3a5f] dark:text-[#d8e5f5]"
                      }`}
                      onClick={() => {
                        setStatusFilter(st);
                        setIsFiltersOpen(false);
                      }}
                    >
                      {statusFilter === st ? (
                        <Check
                          size={13}
                          className="shrink-0 text-[#0876ff] dark:text-[#38bdf8]"
                        />
                      ) : (
                        <span className="w-[13px] shrink-0" />
                      )}
                      <span>{st === "all" ? "All Statuses" : st}</span>
                    </button>
                  ))}

                  {/* 3. Source Filter */}
                  <div className="px-2.5 pt-2.5 pb-1 text-[10.5px] font-bold text-[#7a95b5] dark:text-[#8fa5c1] uppercase tracking-wider border-t border-[#e5edf6] dark:border-[#243650] mt-1.5 flex items-center gap-1.5">
                    <Globe size={11} className="text-[#0876ff]" />
                    <span>Source</span>
                  </div>
                  {["all", ...ALL_SOURCE_PLATFORMS].map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      className={`flex items-center gap-2 w-full px-2.5 py-1.5 border-0 bg-transparent rounded-[7px] text-[12px] text-left cursor-pointer transition-colors duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#1a2d48] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] ${
                        sourceFilter === sc
                          ? "font-bold text-[#0876ff] dark:text-[#38bdf8] bg-[#f0f6ff]/70 dark:bg-[#1a2d48]/70"
                          : "font-medium text-[#1e3a5f] dark:text-[#d8e5f5]"
                      }`}
                      onClick={() => {
                        setSourceFilter(sc);
                        setIsFiltersOpen(false);
                      }}
                    >
                      {sourceFilter === sc ? (
                        <Check
                          size={13}
                          className="shrink-0 text-[#0876ff] dark:text-[#38bdf8]"
                        />
                      ) : (
                        <span className="w-[13px] shrink-0" />
                      )}
                      <span>{sc === "all" ? "All Sources" : sc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Export */}
            <button
              type="button"
              className="inline-flex items-center gap-[7px] h-9 px-3.5 bg-white dark:bg-[#142338] border border-[#d4e2f2] dark:border-[#253a54] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1a2d48] hover:border-[#adcaf0] dark:hover:border-[#385980] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5]"
              onClick={handleExportCsv}
              title="Export leads to CSV"
            >
              <FileDown size={15} />
              <span>Export</span>
            </button>

            {/* Refresh */}
            <button
              type="button"
              className="inline-flex items-center justify-center w-9 h-9 p-0 bg-white dark:bg-[#142338] border border-[#d4e2f2] dark:border-[#253a54] rounded-lg text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1a2d48] hover:border-[#adcaf0] dark:hover:border-[#385980] shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5]"
              title="Refresh extracted leads from MongoDB"
              onClick={() => {
                handleResetFilters();
                setTableSearch("");
                setSearchQuery("");
                fetchAndSyncDatabase();
                showToast("Extracted leads refreshed from MongoDB.");
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        {/* Active Filter Chips Bar (Visible when any filter is active) */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-2 px-6 py-2.5 bg-[#f8fbfe] dark:bg-[#121f33] border-b border-[#e8eff7] dark:border-[#243650] flex-wrap text-xs animate-in fade-in duration-150">
            <span className="text-[#718ca8] dark:text-[#8fa5c1] font-semibold text-[11px] uppercase tracking-wide">
              Active Filters ({activeFilterCount}):
            </span>
            {statusFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#182a44] border border-[#d6e4f4] dark:border-[#2b4162] text-[#1e3a5f] dark:text-[#e4eefb] text-[11.5px] font-semibold shadow-xs">
                <span>Status: {statusFilter}</span>
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className="hover:text-[#ef4444] cursor-pointer border-0 bg-transparent p-0 text-[#9cb1cb]"
                  title="Remove status filter"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            {sourceFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#182a44] border border-[#d6e4f4] dark:border-[#2b4162] text-[#1e3a5f] dark:text-[#e4eefb] text-[11.5px] font-semibold shadow-xs">
                <span>Source: {sourceFilter}</span>
                <button
                  type="button"
                  onClick={() => setSourceFilter("all")}
                  className="hover:text-[#ef4444] cursor-pointer border-0 bg-transparent p-0 text-[#9cb1cb]"
                  title="Remove source filter"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            {contactFilter !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#182a44] border border-[#d6e4f4] dark:border-[#2b4162] text-[#1e3a5f] dark:text-[#e4eefb] text-[11.5px] font-semibold shadow-xs">
                <span>
                  {contactFilter === "no_contact" && "No Contact"}
                  {contactFilter === "no_email" && "No Email"}
                  {contactFilter === "no_both" && "No Both"}
                </span>
                <button
                  type="button"
                  onClick={() => setContactFilter("all")}
                  className="hover:text-[#ef4444] cursor-pointer border-0 bg-transparent p-0 text-[#9cb1cb]"
                  title="Remove contact filter"
                >
                  <X size={12} />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[#ef4444] hover:underline font-semibold text-[11.5px] cursor-pointer border-0 bg-transparent p-0 ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Batch selection action bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between gap-4 px-6 py-2.5 bg-[#eaf3fe] dark:bg-[#132742] border-b border-[#d1e3f8] dark:border-[#223f66] text-[#0f4682] dark:text-[#9bc2ee] text-[13px] font-semibold flex-wrap">
            <span>
              {selectedIds.size} {selectedIds.size === 1 ? "lead" : "leads"}{" "}
              selected
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 bg-[#059669] hover:bg-[#047857] border-0 rounded-md text-white text-xs font-[650] cursor-pointer shadow-[0_2px_8px_rgba(5,150,105,0.25)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                onClick={handleBatchCreateInCrm}
              >
                <UserPlus size={14} /> Approve Selected into CRM
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-8 px-3 bg-[#fee2e2] hover:bg-[#fecaca] dark:bg-[#3d181a] dark:hover:bg-[#521c1f] border border-[#fca5a5] dark:border-[#7f2323] rounded-md text-[#dc2626] dark:text-[#f87171] text-xs font-semibold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc2626]"
                onClick={handleBatchDelete}
              >
                <Trash2 size={13} /> Delete Selected
              </button>
            </div>
          </div>
        )}

        {/* Main Data Table */}
        <div className="overflow-x-auto min-h-[160px] [scrollbar-width:thin] [scrollbar-color:#bdcfe5_transparent] dark:[scrollbar-color:#2a3d54_transparent]">
          <table className="w-full border-collapse text-left whitespace-nowrap">
            <thead className="bg-[#f8fafc] dark:bg-[#121c2e] border-b border-[#e2ecf7] dark:border-[#243650]">
              <tr>
                <th className="h-10 w-11 min-w-[44px] px-3.5 py-2 text-center text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-[#0b72f5] cursor-pointer align-middle rounded"
                    checked={
                      paginatedLeads.length > 0 &&
                      paginatedLeads.every((l) => selectedIds.has(l.id))
                    }
                    onChange={handleSelectAll}
                    aria-label="Select all leads"
                  />
                </th>
                <th className="h-10 w-11 min-w-[44px] px-2 py-2 text-center text-[11.5px] font-semibold text-[#8fa5c1] dark:text-[#6f8ba8] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  #
                </th>
                <th className="h-10 min-w-[220px] max-w-[260px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Full Name
                </th>
                <th className="h-10 min-w-[150px] max-w-[200px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Company
                </th>
                <th className="h-10 min-w-[130px] max-w-[160px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Contact
                </th>
                <th className="h-10 min-w-[160px] max-w-[210px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Email
                </th>
                <th className="h-10 min-w-[130px] max-w-[170px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Location
                </th>
                <th className="h-10 min-w-[125px] max-w-[155px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Website
                </th>
                <th className="h-10 min-w-[110px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Status
                </th>
                <th className="h-10 min-w-[105px] px-3.5 py-2 text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Created On
                </th>
                <th className="h-10 min-w-[175px] w-[175px] px-3.5 pr-5 py-2 text-right text-[11.5px] font-bold text-[#3b5373] dark:text-[#9cb1cc] bg-[#f8fafc] dark:bg-[#121c2e] select-none tracking-[0.02em]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={11}
                    className="text-center py-12 px-5 text-[#6a84a6] dark:text-[#8ba2be]"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <Loader2 size={24} className="animate-spin text-[#0876ff]" />
                      <span className="text-[13px] font-medium">Loading extracted leads...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={11}
                    className="text-center py-12 px-5 text-rose-500 dark:text-rose-400"
                    role="alert"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <AlertCircle size={28} className="text-rose-500" />
                      <p className="m-0 text-sm font-semibold">
                        {isUnauthorized ? "Session Expired" : "Error Loading Extracted Leads"}
                      </p>
                      <p className="m-0 text-[12.5px] text-[#64748b] dark:text-[#94a3b8] max-w-[420px]">
                        {error}
                      </p>
                      {isUnauthorized ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 h-9 px-4 mt-2 bg-[#0876ff] hover:bg-[#0667e3] text-white text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
                          onClick={() => {
                            try {
                              sessionStorage.removeItem("hcj-login-session");
                            } catch {}
                            window.dispatchEvent(new Event("auth-expired"));
                          }}
                        >
                          Sign In Again
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 h-9 px-3.5 mt-2 bg-white dark:bg-[#142338] border border-[#d4e2f2] dark:border-[#253a54] rounded-lg text-[12.5px] font-medium text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1a2d48] cursor-pointer transition-colors"
                          onClick={() => setRevision((r) => r + 1)}
                        >
                          <RotateCcw size={13} /> Try Again
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : paginatedLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="text-center py-12 px-5 text-[#6a84a6] dark:text-[#8ba2be]"
                  >
                    {leads.length === 0 ? (
                      <>
                        <p className="m-0 text-sm font-[550] text-[#425d7f] dark:text-[#a0b5cc]">
                          No extracted leads in database yet.
                        </p>
                        <button
                          type="button"
                          className="inline-flex items-center gap-2 h-[42px] px-[18px] mt-3 bg-[#0876ff] hover:bg-[#0667e3] border border-[#0876ff] rounded-[9px] text-white text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-px transition-all duration-180 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]"
                          onClick={() => setIsUrlModalOpen(true)}
                        >
                          <Sparkles size={15} />
                          <span>Scrap Leads via Backend</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="m-0 text-sm font-[550] text-[#425d7f] dark:text-[#a0b5cc]">
                          No extracted leads match your filters.
                        </p>
                        <button
                          type="button"
                          className="inline-flex items-center gap-[7px] h-[38px] px-3.5 mt-3 bg-white dark:bg-[#142338] border border-[#d4e2f2] dark:border-[#253a54] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1a2d48] hover:border-[#adcaf0] dark:hover:border-[#385980] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5]"
                          onClick={() => {
                            handleResetFilters();
                            setTableSearch("");
                            setSearchQuery("");
                          }}
                        >
                          Clear Filters
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedLeads.map((lead, index) => {
                  const isSelected = selectedIds.has(lead.id);
                  const initials = (lead.fullName || "?")
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();
                  const rowNumber = (page - 1) * limit + index + 1;

                  const statusConfig =
                    lead.status === "Created"
                      ? {
                          container:
                            "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50",
                          dot: "bg-emerald-500",
                        }
                      : lead.status === "Failed"
                        ? {
                            container:
                              "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/50",
                            dot: "bg-rose-500",
                          }
                        : {
                            container:
                              "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50",
                            dot: "bg-amber-500",
                          };

                  return (
                    <tr
                      key={lead.id}
                      className={`group transition-colors duration-150 ${
                        isSelected
                          ? "bg-[#eef6ff] dark:bg-[#1c3252]"
                          : "hover:bg-[#f8fbff] dark:hover:bg-[#182840]"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="h-14 w-11 min-w-[44px] px-3.5 py-2.5 text-center border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-[#0b72f5] cursor-pointer align-middle rounded"
                          checked={isSelected}
                          onChange={() => handleToggleRow(lead.id)}
                          aria-label={`Select ${lead.fullName}`}
                        />
                      </td>

                      {/* Index */}
                      <td className="h-14 w-11 min-w-[44px] px-2 py-2.5 text-center text-xs font-semibold text-[#8fa5c1] dark:text-[#6f8ba8] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {rowNumber}
                      </td>

                      {/* Full Name */}
                      <td className="h-14 min-w-[220px] max-w-[260px] px-3.5 py-2.5 border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        <div
                          className="flex items-center gap-3 cursor-pointer select-none"
                          onClick={() => handleOpenDrawer(lead)}
                          title="Click to view full details in side drawer"
                        >
                          <span className="w-8 h-8 rounded-full grid place-items-center text-xs font-bold text-[#0b72f5] dark:text-[#38bdf8] bg-gradient-to-br from-[#e1efff] to-[#d4e7fe] dark:from-[#1a3354] dark:to-[#142640] border border-[#cbe1fb] dark:border-[#24426b] shrink-0 shadow-xs">
                            {initials}
                          </span>
                          <div className="flex flex-col min-w-0 leading-tight">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-[13px] font-[650] text-[#0f2744] dark:text-[#f1f6fd] group-hover:text-[#0b72f5] dark:group-hover:text-[#38bdf8] transition-colors truncate">
                                {lead.fullName}
                              </span>
                              <LeadSourceLogo lead={lead} size="sm" />
                            </div>
                            {lead.extraFields?.["Age"] ||
                            lead.extraFields?.["Date of Birth"] ? (
                              <span className="text-[11px] text-[#0b72f5] dark:text-[#38bdf8] font-semibold truncate max-w-[190px] block mt-0.5">
                                🎂 {lead.extraFields["Age"] || ""}
                                {lead.extraFields["Date of Birth"]
                                  ? ` · ${lead.extraFields["Date of Birth"]}`
                                  : ""}
                              </span>
                            ) : lead.designation ||
                              lead.extraFields?.Category ? (
                              <span
                                className="text-[11px] text-[#718ba7] dark:text-[#8ea5c0] font-normal truncate max-w-[190px] block mt-0.5"
                                title={
                                  lead.designation || lead.extraFields?.Category
                                }
                              >
                                {lead.designation || lead.extraFields?.Category}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      {/* Company */}
                      <td className="h-14 min-w-[160px] max-w-[220px] px-3.5 py-2.5 text-[13px] font-medium text-[#1e3a5f] dark:text-[#d8e5f5] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        <div className="flex flex-col gap-1 min-w-0">
                          <span
                            className="truncate font-semibold text-[#142e4e] dark:text-[#e4eefb]"
                            title={lead.company || "—"}
                          >
                            {lead.company || (
                              <span className="text-[#a4b7cc] dark:text-[#5b738e] font-normal">
                                —
                              </span>
                            )}
                          </span>
                          {(lead.extraFields?.["Tags / Badges"] ||
                            lead.extraFields?.["Profile Note / Relation"]) && (
                            <div className="flex items-center gap-1 flex-wrap">
                              {lead.extraFields?.[
                                "Profile Note / Relation"
                              ] && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#fef3c7] dark:bg-[#78350f]/35 text-[#b45309] dark:text-[#fbbf24]">
                                  🏷️{" "}
                                  {lead.extraFields["Profile Note / Relation"]}
                                </span>
                              )}
                              {lead.extraFields?.["Tags / Badges"] &&
                                lead.extraFields["Tags / Badges"]
                                  .split(/[,;\s]+/)
                                  .filter(Boolean)
                                  .slice(0, 3)
                                  .map((tag, tIdx) => (
                                    <span
                                      key={tIdx}
                                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#e0f2fe] dark:bg-[#0369a1]/30 text-[#0284c7] dark:text-[#38bdf8]"
                                    >
                                      {tag.startsWith("#") ? tag : `#${tag}`}
                                    </span>
                                  ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="h-14 min-w-[130px] max-w-[170px] px-3.5 py-2.5 text-[12.5px] text-[#1e3a5f] dark:text-[#d8e5f5] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {(() => {
                          const phoneList = getLeadPhoneList(lead);
                          const primaryPhone =
                            phoneList[0]?.number ||
                            lead.contact ||
                            lead.extraFields?.["Primary Phone"] ||
                            lead.extraFields?.["Phone"] ||
                            (Array.isArray(lead.phones) && lead.phones[0]) ||
                            "";
                          const cleanNumber = primaryPhone
                            .replace(/\s*\(.*?\)\s*/g, "")
                            .trim();
                          return cleanNumber && cleanNumber !== "—" ? (
                            <a
                              href={`tel:${cleanNumber.replace(/[^\d+]/g, "")}`}
                              title="Click to call"
                              className="font-medium text-[#1e3a5f] dark:text-[#d8e5f5] hover:text-[#0876ff] dark:hover:text-[#38bdf8] hover:underline transition-colors duration-150 no-underline whitespace-nowrap"
                            >
                              {cleanNumber}
                            </a>
                          ) : (
                            <span className="text-[#a4b7cc] dark:text-[#5b738e]">
                              —
                            </span>
                          );
                        })()}
                      </td>

                      {/* Email */}
                      <td className="h-14 min-w-[160px] max-w-[210px] px-3.5 py-2.5 text-[12.5px] text-[#1e3a5f] dark:text-[#d8e5f5] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {(() => {
                          const emailList = getLeadEmailList(lead);
                          const primaryEmail =
                            emailList[0]?.email ||
                            lead.email ||
                            lead.extraFields?.["Email"] ||
                            lead.extraFields?.["email"] ||
                            (Array.isArray(lead.emails) && lead.emails[0]) ||
                            "";
                          return primaryEmail && primaryEmail !== "—" ? (
                            <a
                              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(primaryEmail)}`}
                              target="_blank"
                              rel="noreferrer"
                              title={`Compose email to ${primaryEmail}`}
                              className="font-medium text-[#0876ff] dark:text-[#38bdf8] hover:underline transition-colors duration-150 no-underline truncate max-w-[180px] block"
                            >
                              {primaryEmail}
                            </a>
                          ) : (
                            <span className="text-[#a4b7cc] dark:text-[#5b738e]">
                              —
                            </span>
                          );
                        })()}
                      </td>

                      {/* Location */}
                      <td className="h-14 min-w-[140px] max-w-[190px] px-3.5 py-2.5 text-[12.5px] text-[#3e5a7d] dark:text-[#cbd5e1] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {(() => {
                          const city =
                            lead.city ||
                            lead.extraFields?.["City / Hub"] ||
                            lead.extraFields?.["City"] ||
                            "";
                          const state =
                            lead.state ||
                            lead.extraFields?.["State / Province"] ||
                            lead.extraFields?.["State"] ||
                            "";
                          const country =
                            lead.country || lead.extraFields?.["Country"] || "";
                          const street =
                            lead.extraFields?.["Current Residence Address"] ||
                            lead.address ||
                            "";
                          const county = lead.extraFields?.["County"] || "";
                          const cityState =
                            [city, state].filter(Boolean).join(", ") ||
                            country ||
                            street ||
                            "—";
                          const subLine = [street, county]
                            .filter(Boolean)
                            .join(" • ");

                          return (
                            <div className="flex flex-col min-w-0 leading-tight">
                              <div className="flex items-center gap-1 min-w-0">
                                <span
                                  className="font-semibold text-[#1b3452] dark:text-[#dce7f5] truncate"
                                  title={cityState}
                                >
                                  {cityState}
                                </span>
                                {street && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${street}, ${cityState}`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#0b72f5] dark:text-[#38bdf8] hover:opacity-75 transition-opacity"
                                    title="View on Google Maps"
                                  >
                                    <MapPin size={11} />
                                  </a>
                                )}
                              </div>
                              {subLine && (
                                <span
                                  className="text-[10px] text-[#718aa6] dark:text-[#8ea5c0] truncate max-w-[175px] block mt-0.5"
                                  title={subLine}
                                >
                                  {subLine}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Website */}
                      <td className="h-14 min-w-[125px] max-w-[155px] px-3.5 py-2.5 border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {(() => {
                          const candidate =
                            (isValidWebUrl(lead.website) ? lead.website : "") ||
                            (isValidWebUrl(lead.sourceUrl)
                              ? lead.sourceUrl
                              : "") ||
                            (isValidWebUrl(lead.extraFields?.["Website"])
                              ? lead.extraFields["Website"]
                              : "") ||
                            (isValidWebUrl(lead.extraFields?.["Website URL"])
                              ? lead.extraFields["Website URL"]
                              : "") ||
                            "";
                          if (!candidate || !isValidWebUrl(candidate)) {
                            return (
                              <span className="text-[#a4b7cc] dark:text-[#5b738e] font-normal">
                                —
                              </span>
                            );
                          }
                          const finalUrl = formatWebUrl(candidate);
                          if (!finalUrl) {
                            return (
                              <span className="text-[#a4b7cc] dark:text-[#5b738e] font-normal">
                                —
                              </span>
                            );
                          }
                          const displayHost = finalUrl
                            .replace(/^https?:\/\/(www\.)?/, "")
                            .replace(/\/.*$/, "");

                          return (
                            <a
                              href={finalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#0b72f5] dark:text-[#38bdf8] hover:text-[#0452b5] dark:hover:text-[#7dd3fc] hover:underline no-underline text-[12.5px] truncate max-w-[145px] transition-colors duration-150"
                              title={finalUrl}
                            >
                              <Globe size={13} className="shrink-0" />
                              <span className="truncate">{displayHost}</span>
                              <ExternalLink
                                size={10}
                                className="shrink-0 opacity-70"
                              />
                            </a>
                          );
                        })()}
                      </td>

                      {/* Status */}
                      <td className="h-14 min-w-[110px] px-3.5 py-2.5 border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusConfig.container}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`}
                          />
                          {lead.status}
                        </span>
                      </td>

                      {/* Created On (Compact Stacked Date) */}
                      <td className="h-14 min-w-[105px] px-3.5 py-2.5 text-xs text-[#6e86a4] dark:text-[#8fa5c1] border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        {(() => {
                          const dateObj = formatLeadDate(lead.createdOn);
                          return (
                            <div
                              className="flex flex-col leading-tight gap-0.5"
                              title={lead.createdOn}
                            >
                              <span className="text-xs font-semibold text-[#1e3a5f] dark:text-[#e2ecf8] whitespace-nowrap">
                                {dateObj.date}
                              </span>
                              {dateObj.time && (
                                <span className="text-[10.5px] text-[#7b96b3] dark:text-[#8da4c2] whitespace-nowrap">
                                  {dateObj.time}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Actions */}
                      <td className="h-14 min-w-[175px] w-[175px] px-3.5 pr-5 py-2.5 text-right relative whitespace-nowrap border-b border-[#edf3fa] dark:border-[#1e2c42] align-middle">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 h-7 px-2.5 bg-[#059669] hover:bg-[#047857] text-white border-0 rounded-md text-xs font-semibold cursor-pointer shadow-xs hover:shadow-sm transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                            title="Approve and save lead into CRM (removes from Auto Leads)"
                            disabled={approvingIds.has(lead.id)}
                            onClick={() => handlePushLeadToCrm(lead)}
                          >
                            {approvingIds.has(lead.id) ? (
                              <>
                                <RotateCcw size={12} className="animate-spin" />
                                <span>Saving...</span>
                              </>
                            ) : (
                              <>
                                <Check size={13} strokeWidth={2.5} />
                                <span>Approve</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className="inline-flex items-center gap-1 h-7 px-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-[#dc2626] dark:text-[#f87171] border border-rose-200 dark:border-rose-800/60 rounded-md text-xs font-semibold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc2626]"
                            title="Reject and delete lead permanently"
                            onClick={() => handleRejectLead(lead)}
                          >
                            <X size={13} strokeWidth={2.5} />
                            <span>Reject</span>
                          </button>

                          <button
                            type="button"
                            className="w-7 h-7 grid place-items-center rounded-md border border-[#d4e2f2] dark:border-[#243650] bg-white dark:bg-[#152238] text-[#3b82f6] dark:text-[#38bdf8] hover:bg-[#f0f6ff] dark:hover:bg-[#1c3050] hover:border-[#3b82f6] dark:hover:border-[#38bdf8] hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
                            title="View all details & notes"
                            onClick={() => handleOpenDrawer(lead)}
                          >
                            <Eye size={13} />
                          </button>

                          <button
                            type="button"
                            className={`w-7 h-7 inline-grid place-items-center rounded-md border-0 bg-transparent text-[#7993b2] hover:bg-[#e8f1fc] dark:hover:bg-[#1c3050] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b72f5] ${
                              rowMenu?.lead?.id === lead.id
                                ? "bg-[#e8f1fc] dark:bg-[#1c3050] text-[#0b72f5] dark:text-[#38bdf8]"
                                : ""
                            }`}
                            title="Actions menu"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (rowMenu?.lead?.id === lead.id) {
                                setRowMenu(null);
                                return;
                              }
                              const rect =
                                e.currentTarget.getBoundingClientRect();
                              const spaceBelow =
                                window.innerHeight - rect.bottom;
                              const showAbove = spaceBelow < 260;
                              setRowMenu({
                                lead,
                                top: showAbove ? undefined : rect.bottom + 6,
                                bottom: showAbove
                                  ? window.innerHeight - rect.top + 6
                                  : undefined,
                                right: Math.max(
                                  14,
                                  window.innerWidth - rect.right,
                                ),
                              });
                            }}
                          >
                            <MoreVertical size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="flex items-center justify-between gap-4 flex-wrap px-6 py-4 border-t border-[#e8eff7] dark:border-[#243650] text-[#7b93af] dark:text-[#8da4c2] text-[13px] bg-white dark:bg-[#111b2b]">
          <span className="font-medium text-[#64748b] dark:text-[#94a3b8]">
            {loading
              ? "Loading…"
              : `Showing ${total ? (page - 1) * limit + 1 : 0}–${Math.min(page * limit, total)} of ${total} ${total === 1 ? "lead" : "leads"}`}
          </span>
          <div className="flex items-center gap-5 flex-wrap">
            <div className="flex items-center gap-2.5 text-[#637d9b] dark:text-[#8da4c2] text-[13px]">
              <span>Rows per page</span>
              <UniversalDropdown
                className="w-[78px] [&_.universal-dropdown-trigger]:h-9 [&_.universal-dropdown-trigger]:min-h-[36px] [&_.universal-dropdown-trigger]:px-2.5 [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:rounded-lg [&_.universal-dropdown-trigger]:border [&_.universal-dropdown-trigger]:border-[#dbe6f4] dark:[&_.universal-dropdown-trigger]:border-[#243650] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0e1726] [&_.universal-dropdown-trigger]:text-[#2b496d] dark:[&_.universal-dropdown-trigger]:text-[#e2ecf8]"
                value={limit}
                options={[
                  { value: 10, label: "10" },
                  { value: 25, label: "25" },
                  { value: 50, label: "50" },
                ]}
                onChange={(val) => {
                  setLimit(Number(val));
                  setPage(1);
                }}
                ariaLabel="Rows per page"
              />
            </div>
            <nav aria-label="Lead pages" className="flex items-center gap-1.5">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-9 px-3 text-[13px] font-medium rounded-lg border border-[#dbe6f4] dark:border-[#243650] bg-white dark:bg-[#0e1726] text-[#3b587a] dark:text-[#cbdcf2] cursor-pointer transition-all duration-150 hover:not-disabled:bg-[#f4f8fd] dark:hover:not-disabled:bg-[#19273c] hover:not-disabled:border-[#c4d7ec] dark:hover:not-disabled:border-[#243650] hover:not-disabled:text-[#0876ff] dark:hover:not-disabled:text-[#38bdf8] disabled:opacity-55 disabled:cursor-not-allowed disabled:text-[#a0b4cb] dark:disabled:text-[#4b6282] disabled:border-[#e5edf7] dark:disabled:border-[#1a273a] disabled:bg-[#fafcfe] dark:disabled:bg-[#0b121e]"
                disabled={!hasPreviousPage || loading}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              {pages.map((number, index) => (
                <span key={number} className="inline-flex items-center">
                  {index > 0 && number - pages[index - 1] > 1 && (
                    <span className="px-1 text-[#8fa5c1] font-semibold">…</span>
                  )}
                  <button
                    type="button"
                    aria-current={page === number ? "page" : undefined}
                    className={`inline-flex items-center justify-center min-w-9 h-9 px-2 text-[13px] font-semibold rounded-lg border cursor-pointer transition-all duration-150 ${
                      page === number
                        ? "bg-[#0876ff] border-[#0876ff] text-white shadow-[0_2px_8px_rgba(8,118,255,0.25)]"
                        : "bg-white dark:bg-[#0e1726] border-[#dbe6f4] dark:border-[#243650] text-[#3b587a] dark:text-[#cbdcf2] hover:bg-[#f4f8fe] dark:hover:bg-[#19273c] hover:border-[#c4d7ec] dark:hover:border-[#243650] hover:text-[#0876ff] dark:hover:text-[#38bdf8]"
                    }`}
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </button>
                </span>
              ))}
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-9 px-3 text-[13px] font-medium rounded-lg border border-[#dbe6f4] dark:border-[#243650] bg-white dark:bg-[#0e1726] text-[#3b587a] dark:text-[#cbdcf2] cursor-pointer transition-all duration-150 hover:not-disabled:bg-[#f4f8fd] dark:hover:not-disabled:bg-[#19273c] hover:not-disabled:border-[#c4d7ec] dark:hover:not-disabled:border-[#243650] hover:not-disabled:text-[#0876ff] dark:hover:not-disabled:text-[#38bdf8] disabled:opacity-55 disabled:cursor-not-allowed disabled:text-[#a0b4cb] dark:disabled:text-[#4b6282] disabled:border-[#e5edf7] dark:disabled:border-[#1a273a] disabled:bg-[#fafcfe] dark:disabled:bg-[#0b121e]"
                disabled={!hasNextPage || loading}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={15} />
              </button>
            </nav>
          </div>
        </footer>
      </section>

      {/* Fixed Row Actions Popover (Escapes all table overflows) */}
      {rowMenu && (
        <div
          className="fixed inset-0 z-[9998] bg-transparent"
          onClick={() => setRowMenu(null)}
        >
          <div
            className="fixed w-[180px] bg-white dark:bg-[#152238] border border-[#dce7f3] dark:border-[#243650] rounded-[10px] shadow-[0_10px_28px_rgba(15,38,68,0.16)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.5)] p-[5px] z-[9999] text-left select-none animate-in fade-in duration-100"
            style={{
              top: rowMenu.top !== undefined ? `${rowMenu.top}px` : "auto",
              bottom:
                rowMenu.bottom !== undefined ? `${rowMenu.bottom}px` : "auto",
              right: `${rowMenu.right}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="flex items-center gap-[9px] w-full px-2.5 py-2 border-0 bg-transparent rounded-[7px] text-[12.5px] font-[550] text-[#1e3a5f] dark:text-[#d8e5f5] hover:bg-[#f0f6ff] dark:hover:bg-[#1a2d48] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] cursor-pointer text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
              onClick={() => {
                const target = rowMenu.lead;
                setRowMenu(null);
                handleOpenDrawer(target);
              }}
            >
              <Eye size={14} className="text-[#0876ff] dark:text-[#38bdf8]" />
              <span>View Extra Details</span>
            </button>

            <button
              type="button"
              className="flex items-center gap-[9px] w-full px-2.5 py-2 border-0 bg-transparent rounded-[7px] text-[12.5px] font-[550] text-[#059669] dark:text-[#34d399] hover:bg-[#ecfdf5] dark:hover:bg-[#13382c] cursor-pointer text-left transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#059669]"
              disabled={approvingIds.has(rowMenu.lead.id)}
              onClick={() => {
                const target = rowMenu.lead;
                setRowMenu(null);
                handlePushLeadToCrm(target);
              }}
            >
              <Check
                size={14}
                className="text-[#059669] dark:text-[#34d399]"
                strokeWidth={2.5}
              />
              <span>Approve to CRM</span>
            </button>

            <button
              type="button"
              className="flex items-center gap-[9px] w-full px-2.5 py-2 border-0 bg-transparent rounded-[7px] text-[12.5px] font-[550] text-[#dc2626] dark:text-[#f87171] hover:bg-[#fef2f2] dark:hover:bg-[#38181a] hover:text-[#b91c1c] dark:hover:text-[#fca5a5] cursor-pointer text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#dc2626]"
              onClick={() => {
                const target = rowMenu.lead;
                setRowMenu(null);
                handleRejectLead(target);
              }}
            >
              <X
                size={14}
                className="text-[#dc2626] dark:text-[#f87171]"
                strokeWidth={2.5}
              />
              <span>Reject & Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. Slide-Over Drawer for Additional Extracted Data */}
      {selectedDrawerLead &&
        (() => {
          const activeLead =
            isDrawerEditing && drawerLeadForm
              ? drawerLeadForm
              : selectedDrawerLead;
          const rich = getRichLeadFields(activeLead);
          const rawMerged = {
            ...(activeLead.extraFields || {}),
            ...rich,
          };
          const combinedExtraFields = sanitizeLeadDossierAttributes(rawMerged, activeLead);

          // Automatically sanitize any malformed name prefixes or word splits
          const rawActiveFullName = String(activeLead.fullName || "")
            .replace(
              /^(?:full\s*name|name|client|contact(?:\s*person)?)\s*:\s*/i,
              "",
            )
            .trim();

          let cleanFullName = String(
            combinedExtraFields["Full Name"] || rawActiveFullName || "",
          )
            .replace(
              /^(?:full\s*name|name|client|contact(?:\s*person)?)\s*:\s*/i,
              "",
            )
            .trim();
          if (isNamePlaceholder(cleanFullName)) {
            cleanFullName = "";
          }
          if (!cleanFullName && !isNamePlaceholder(rawActiveFullName))
            cleanFullName = rawActiveFullName;
          combinedExtraFields["Full Name"] = cleanFullName;

          const nameWords = cleanFullName.split(/\s+/).filter(Boolean);
          const computedFirst = nameWords[0] || "";
          const computedLast = nameWords.slice(1).join(" ");

          let rawFirst = String(combinedExtraFields["First Name"] || "")
            .replace(/^(?:first\s*name|name)\s*:\s*/i, "")
            .trim();
          if (!rawFirst || isNamePlaceholder(rawFirst)) {
            rawFirst = computedFirst;
          }
          combinedExtraFields["First Name"] = rawFirst;

          let rawLast = String(combinedExtraFields["Last Name"] || "")
            .replace(/^(?:last\s*name|name)\s*:\s*/i, "")
            .trim();
          if (
            !rawLast ||
            isNamePlaceholder(rawLast) ||
            /^name\s*:\s*/i.test(rawLast)
          ) {
            rawLast = computedLast;
          }
          combinedExtraFields["Last Name"] = rawLast;

          // Sanitize contacts & locations (only keep non-empty, valid values)
          if (
            !combinedExtraFields["Primary Phone"] &&
            !combinedExtraFields["Phone"] &&
            activeLead.contact
          ) {
            combinedExtraFields["Primary Phone"] = activeLead.contact;
          }
          if (
            !combinedExtraFields["Email"] &&
            !combinedExtraFields["email"] &&
            activeLead.email
          ) {
            combinedExtraFields["Email"] = activeLead.email;
          }
          if (
            isValidWebUrl(activeLead.website) &&
            !combinedExtraFields["Website"] &&
            !combinedExtraFields["Website URL"]
          ) {
            combinedExtraFields["Website"] = activeLead.website;
          }
          if (
            combinedExtraFields["Website"] &&
            !isValidWebUrl(combinedExtraFields["Website"])
          ) {
            delete combinedExtraFields["Website"];
          }
          if (
            combinedExtraFields["Website URL"] &&
            !isValidWebUrl(combinedExtraFields["Website URL"])
          ) {
            delete combinedExtraFields["Website URL"];
          }

          const finalCombinedExtraFields = sanitizeLeadDossierAttributes(combinedExtraFields, activeLead);

          const extraPairs = Object.entries(finalCombinedExtraFields).filter(
            ([key, val]) => {
              if (!key) return false;
              if (
                /^(?:attribution|provenance|evidence|fieldSource|reviewStatus|audit|debug|internal)$/i.test(key)
              ) {
                return false;
              }
              if (val === undefined || val === null) return false;
              const strVal = String(val).trim();
              if (
                !strVal ||
                /^(?:n\/?a|—|null|undefined|none|false)$/i.test(strVal) ||
                strVal.includes("[object Object]") ||
                strVal.includes("reviewStatus:") ||
                strVal.includes("Account ownership is not established")
              ) {
                return false;
              }
              if (/website/i.test(key) && !isValidWebUrl(strVal)) {
                return false;
              }
              return true;
            },
          );
          const cleanPhoneDigits = (
            activeLead.contact ||
            finalCombinedExtraFields["Primary Phone"] ||
            finalCombinedExtraFields["Phone"] ||
            ""
          ).replace(/\D/g, "");

          const categorizedGroups = ATTRIBUTE_CATEGORIES.map((cat) => ({
            ...cat,
            items: [],
          }));

          extraPairs.forEach(([key, val]) => {
            if (drawerAttrSearch.trim()) {
              const q = drawerAttrSearch.toLowerCase();
              const matchKey = key.toLowerCase().includes(q);
              const matchVal = String(val).toLowerCase().includes(q);
              if (!matchKey && !matchVal) return;
            }
            const target =
              categorizedGroups.find((g) => g.match(key)) ||
              categorizedGroups[categorizedGroups.length - 1];
            target.items.push([key, val]);
          });

          const activeGroupsWithItems = categorizedGroups.filter(
            (g) => g.items.length > 0,
          );

          const displayedGroups =
            drawerActiveCategory === "all"
              ? activeGroupsWithItems
              : activeGroupsWithItems.filter(
                  (g) => g.id === drawerActiveCategory,
                );

          return (
            <div
              className="fixed inset-0 bg-[#0e1c30]/45 backdrop-blur-[3px] z-[1000] flex justify-end animate-in fade-in duration-200"
              onClick={() => setSelectedDrawerLead(null)}
            >
              <div
                className="w-full max-w-[540px] bg-white dark:bg-[#152238] h-full shadow-[-10px_0_35px_rgba(12,28,50,0.18)] dark:shadow-[-10px_0_35px_rgba(0,0,0,0.5)] flex flex-col text-[#29496f] dark:text-[#d8e5f5] animate-[alSlideLeft_0.22s_ease-out]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-6 py-5 border-b border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0">
                  <div>
                    <h2 className="m-0 text-lg font-bold text-[#0f2545] dark:text-[#f1f6fd]">
                      Extracted Lead Details
                    </h2>
                    <span className="text-xs text-[#6b83a3] dark:text-[#8ba3c7]">
                      {extraPairs.length} custom attributes discovered
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={`inline-flex items-center gap-[5px] h-8 px-2.5 rounded-[7px] text-xs font-semibold cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] ${
                        isDrawerEditing
                          ? "bg-[#0b72f5] border border-[#0b72f5] text-white hover:bg-[#0966de] hover:border-[#0966de]"
                          : "bg-white dark:bg-[#1a2942] border border-[#d4e2f2] dark:border-[#2b4162] text-[#29496f] dark:text-[#c4d7ed] hover:bg-[#f0f6ff] dark:hover:bg-[#203452] hover:border-[#9ac2f4] dark:hover:border-[#3d5a85] hover:text-[#0b72f5] dark:hover:text-[#38bdf8]"
                      }`}
                      onClick={() => {
                        if (isDrawerEditing) {
                          handleSaveDrawerLead();
                        } else {
                          setDrawerLeadForm({
                            ...activeLead,
                            extraFields: {
                              ...combinedExtraFields,
                            },
                          });
                          setIsDrawerEditing(true);
                        }
                      }}
                      title={
                        isDrawerEditing
                          ? "Save edited details"
                          : "Edit lead details"
                      }
                    >
                      {isDrawerEditing ? (
                        <>
                          <Save size={13} />
                          <span>Save</span>
                        </>
                      ) : (
                        <>
                          <Pencil size={13} />
                          <span>Edit</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="w-8 h-8 rounded-lg bg-transparent border-0 text-[#728ca9] dark:text-[#8ba3c7] hover:bg-[#eaf1fa] dark:hover:bg-[#1d2d46] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] grid place-items-center cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                      onClick={() => setSelectedDrawerLead(null)}
                      title="Close drawer"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto flex flex-col gap-5 flex-1 min-h-0">
                  {/* Primary Identity Header */}
                  {isDrawerEditing ? (
                    <div className="flex flex-col gap-2.5 p-3.5 bg-[#f8fbfe] dark:bg-[#111b2b] border border-[#dce8f5] dark:border-[#243650] rounded-xl">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10.5px] font-bold uppercase text-[#557295] dark:text-[#8ba3c7]">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={drawerLeadForm?.fullName || ""}
                          onChange={(e) =>
                            setDrawerLeadForm((p) => ({
                              ...p,
                              fullName: e.target.value,
                            }))
                          }
                          className="h-8 px-2.5 text-xs bg-white dark:bg-[#0e1726] border border-[#cddfef] dark:border-[#243650] rounded-lg text-[#173255] dark:text-[#f1f6fd] focus:border-[#0876ff] focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10.5px] font-bold uppercase text-[#557295] dark:text-[#8ba3c7]">
                            Company
                          </label>
                          <input
                            type="text"
                            value={drawerLeadForm?.company || ""}
                            onChange={(e) =>
                              setDrawerLeadForm((p) => ({
                                ...p,
                                company: e.target.value,
                              }))
                            }
                            className="h-8 px-2.5 text-xs bg-white dark:bg-[#0e1726] border border-[#cddfef] dark:border-[#243650] rounded-lg text-[#173255] dark:text-[#f1f6fd] focus:border-[#0876ff] focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10.5px] font-bold uppercase text-[#557295] dark:text-[#8ba3c7]">
                            Designation
                          </label>
                          <input
                            type="text"
                            value={drawerLeadForm?.designation || ""}
                            onChange={(e) =>
                              setDrawerLeadForm((p) => ({
                                ...p,
                                designation: e.target.value,
                              }))
                            }
                            className="h-8 px-2.5 text-xs bg-white dark:bg-[#0e1726] border border-[#cddfef] dark:border-[#243650] rounded-lg text-[#173255] dark:text-[#f1f6fd] focus:border-[#0876ff] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full grid place-items-center text-base font-[750] text-[#0b72f5] dark:text-[#38bdf8] bg-[#e1efff] dark:bg-[#1a3354] shrink-0 select-none">
                        {(cleanFullName || activeLead.fullName || "?")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="m-0 text-[17px] font-bold text-[#0d223f] dark:text-[#e4eefb] break-words">
                            {cleanFullName || activeLead.fullName}
                          </h3>
                          <LeadSourceLogo lead={activeLead} size="md" />
                        </div>
                        <div className="text-[13px] text-[#6580a1] dark:text-[#8ba3c7] mt-0.5">
                          {activeLead.designation || "Lead Contact"} ·{" "}
                          <strong className="text-[#173255] dark:text-[#c4d7ed]">
                            {activeLead.company}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Status & Source banner */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-[650] ${
                        activeLead.status === "Created"
                          ? "bg-[#d4f8e6] dark:bg-[#064e3b]/40 text-[#059669] dark:text-[#34d399]"
                          : activeLead.status === "Failed"
                            ? "bg-[#fee2e2] dark:bg-[#7f1d1d]/40 text-[#dc2626] dark:text-[#f87171]"
                            : "bg-[#fef3c7] dark:bg-[#78350f]/40 text-[#d97706] dark:text-[#fbbf24]"
                      }`}
                    >
                      Status: {activeLead.status}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                        activeLead.source === "Website URL"
                          ? "bg-[#dff6ed] dark:bg-[#064e3b]/35 text-[#059669] dark:text-[#34d399]"
                          : "bg-[#e7f2ff] dark:bg-[#1e3a8a]/35 text-[#0975ff] dark:text-[#60a5fa]"
                      }`}
                    >
                      Source: {activeLead.source}
                    </span>
                  </div>

                  {/* Quick Communication Action Chips */}
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    {activeLead.contact && (
                      <a
                        href={`tel:${activeLead.contact.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-xs font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        title="Click to call primary phone"
                      >
                        <PhoneCall size={12} />
                        <span>Call</span>
                      </a>
                    )}
                    {cleanPhoneDigits && (
                      <a
                        href={`https://wa.me/${cleanPhoneDigits.length === 10 ? `1${cleanPhoneDigits}` : cleanPhoneDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#e6f9f0] dark:bg-[#0e2f25] border border-[#bbf0d8] dark:border-[#1a5c48] text-[#059669] dark:text-[#34d399] text-xs font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#d4f5e5] dark:hover:bg-[#144335] hover:border-[#9ee4c3] dark:hover:border-[#247a61] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#059669]"
                        title="Open WhatsApp chat with lead"
                      >
                        <MessageSquare size={12} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {activeLead.email && (
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(activeLead.email)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-xs font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        title="Compose email to lead"
                      >
                        <FileText size={12} />
                        <span>Email</span>
                      </a>
                    )}
                    {isValidWebUrl(activeLead.website) && (
                      <a
                        href={formatWebUrl(activeLead.website)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-xs font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        title="Open company website in new tab"
                      >
                        <ExternalLink size={12} />
                        <span>Visit Website</span>
                      </a>
                    )}
                    {(activeLead.extraFields?.["Current Residence Address"] ||
                      activeLead.address) && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          activeLead.extraFields?.[
                            "Current Residence Address"
                          ] || activeLead.address,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-xs font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        title="Open residence address in Google Maps"
                      >
                        <MapPin size={12} />
                        <span>Map</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="inline-flex items-center gap-[5px] px-3 py-1.5 rounded-lg bg-[#f3f5f8] dark:bg-[#182333] border border-[#dbe1e8] dark:border-[#28384f] text-[#4b6382] dark:text-[#a0b3cc] text-xs font-semibold cursor-pointer transition-all duration-150 hover:bg-[#e9eef4] dark:hover:bg-[#202e42] hover:border-[#ccd5e0] dark:hover:border-[#354863] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4b6382]"
                      onClick={() => handleCopyAllLeadInfo(activeLead)}
                      title="Copy formatted full lead summary to clipboard"
                    >
                      <Copy size={12} />
                      <span>Copy All</span>
                    </button>
                  </div>

                  {/* Categorized Extracted Attributes Section */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-[0.4px] text-[#4f6b8e] dark:text-[#8ba3c7] m-0">
                          Extracted Attributes & Extra Details
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#0b72f5]/10 text-[#0b72f5] dark:text-[#38bdf8]">
                          {extraPairs.length} captured
                        </span>
                      </div>
                      {extraPairs.length > 5 && (
                        <span className="text-[11px] text-[#718ca8] dark:text-[#64748b]">
                          {activeGroupsWithItems.length} categories
                        </span>
                      )}
                    </div>

                    {/* Quick Search Bar */}
                    {extraPairs.length > 4 && (
                      <div className="relative">
                        <Search
                          size={13}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8ba3c7] pointer-events-none"
                        />
                        <input
                          type="text"
                          value={drawerAttrSearch}
                          onChange={(e) => setDrawerAttrSearch(e.target.value)}
                          placeholder={`Quick search ${extraPairs.length} attributes (e.g. state, hours, rating)...`}
                          className="w-full h-8 pl-8 pr-7 text-xs bg-white dark:bg-[#111b2b] border border-[#d6e4f3] dark:border-[#243650] rounded-lg text-[#132742] dark:text-[#e4eefb] placeholder:text-[#8ca1ba] dark:placeholder:text-[#64748b] transition-all focus:border-[#0876ff] focus:outline-none focus:ring-1 focus:ring-[#0876ff]"
                        />
                        {drawerAttrSearch && (
                          <button
                            type="button"
                            onClick={() => setDrawerAttrSearch("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8ba3c7] hover:text-[#0b72f5] p-0.5 rounded cursor-pointer border-0 bg-transparent"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Category Filter Pills */}
                    {extraPairs.length > 4 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDrawerActiveCategory("all")}
                          className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                            drawerActiveCategory === "all"
                              ? "bg-[#0b72f5] border-[#0b72f5] text-white shadow-xs"
                              : "bg-[#f1f5fa] dark:bg-[#18263a] border-transparent text-[#577395] dark:text-[#9bb2cd] hover:bg-[#e4edf8] dark:hover:bg-[#203450]"
                          }`}
                        >
                          All ({extraPairs.length})
                        </button>
                        {activeGroupsWithItems.map((group) => {
                          const Icon = group.icon;
                          const isActive = drawerActiveCategory === group.id;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              onClick={() => setDrawerActiveCategory(group.id)}
                              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                                isActive
                                  ? "bg-[#0b72f5] border-[#0b72f5] text-white shadow-xs"
                                  : "bg-[#f1f5fa] dark:bg-[#18263a] border-transparent text-[#577395] dark:text-[#9bb2cd] hover:bg-[#e4edf8] dark:hover:bg-[#203450]"
                              }`}
                            >
                              <Icon
                                size={11}
                                className={
                                  isActive ? "text-white" : group.color
                                }
                              />
                              <span className="whitespace-nowrap">
                                {group.label}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full whitespace-nowrap ${
                                  isActive
                                    ? "bg-white/20 text-white"
                                    : "bg-[#e2ebf5] dark:bg-[#243650] text-[#557193] dark:text-[#9bb2cd]"
                                }`}
                              >
                                {group.items.length}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Grouped Attributes Display */}
                    {displayedGroups.length === 0 ? (
                      <div className="text-center py-6 px-4 bg-[#f8fbff] dark:bg-[#111b2b] rounded-xl border border-dashed border-[#d6e4f3] dark:border-[#243650]">
                        <p className="text-xs font-medium text-[#738da8] dark:text-[#8ba3c7] m-0">
                          {drawerAttrSearch
                            ? `No attributes matching "${drawerAttrSearch}"`
                            : "No extra attributes recorded yet."}
                        </p>
                        {drawerAttrSearch && (
                          <button
                            type="button"
                            onClick={() => setDrawerAttrSearch("")}
                            className="mt-2 text-xs font-semibold text-[#0b72f5] hover:underline cursor-pointer bg-transparent border-0"
                          >
                            Clear filter
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {displayedGroups.map((group) => {
                          const GroupIcon = group.icon;
                          return (
                            <div
                              key={group.id}
                              className="bg-white dark:bg-[#111b2b] border border-[#dce8f5] dark:border-[#22354e] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(15,35,65,0.04)]"
                            >
                              {/* Group Header */}
                              <div className="flex items-center justify-between px-3.5 py-2 bg-[#f8fbfe] dark:bg-[#142338] border-b border-[#e5edf6] dark:border-[#22354e]">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`p-1 rounded-md ${group.bg}`}
                                  >
                                    <GroupIcon
                                      size={12}
                                      className={group.color}
                                    />
                                  </span>
                                  <span className="text-[12px] font-bold text-[#142d4d] dark:text-[#e4eefb]">
                                    {group.label}
                                  </span>
                                </div>
                                <span className="text-[10.5px] font-semibold text-[#6682a2] dark:text-[#8ba3c7] bg-[#edf3fa] dark:bg-[#1a2d46] px-2 py-0.5 rounded-full">
                                  {group.items.length}{" "}
                                  {group.items.length === 1
                                    ? "field"
                                    : "fields"}
                                </span>
                              </div>

                              {/* Group Items Grid */}
                              <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {group.items.map(([key, val]) => {
                                  const isUrl =
                                    typeof val === "string" &&
                                    isValidWebUrl(val);
                                  const isEmail =
                                    typeof val === "string" &&
                                    val.includes("@") &&
                                    !val.includes(" ");
                                  const isCopied = copiedKey === key;
                                  const isRating =
                                    key.toLowerCase() === "rating" ||
                                    (typeof val === "string" &&
                                      val.includes("★"));
                                  const isHours = /hour|opening|schedule/i.test(
                                    key,
                                  );
                                  const isPhone =
                                    !isRating &&
                                    !isHours &&
                                    !isUrl &&
                                    !isEmail &&
                                    /phone|mobile|tel|contact/i.test(key);
                                  const isPeopleList =
                                    !isRating &&
                                    !isHours &&
                                    !isUrl &&
                                    !isEmail &&
                                    !isPhone &&
                                    /relatives?|family|associates?|network|roommates?/i.test(key) &&
                                    typeof val === "string" &&
                                    (val.includes(",") || val.includes(";"));
                                  const isLongText =
                                    (typeof val === "string" &&
                                      (val.length > 32 ||
                                        val.includes("\n") ||
                                        val.includes(","))) ||
                                    /address|street|description|notes|services|products|url|website|source|relatives|family|associates|network|aliases|also seen|previous/i.test(
                                      key,
                                    );

                                  return (
                                    <div
                                      key={key}
                                      className={`flex flex-col justify-between p-2.5 rounded-lg bg-[#f9fbfe] dark:bg-[#0e1726] border border-[#e5edf6] dark:border-[#1d2d44] hover:border-[#adcaf0] dark:hover:border-[#2f496e] hover:bg-white dark:hover:bg-[#132238] transition-all group ${
                                        isLongText
                                          ? "sm:col-span-2"
                                          : "sm:col-span-1"
                                      }`}
                                    >
                                      {/* Top: Label + Action icons */}
                                      <div className="flex items-center justify-between gap-1 mb-1">
                                        <span
                                          className="text-[10px] font-bold uppercase tracking-wider text-[#607d9f] dark:text-[#8ba3c7] truncate"
                                          title={key}
                                        >
                                          {key}
                                        </span>
                                        <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                                          <button
                                            type="button"
                                            className="bg-transparent border-0 text-[#9cb1cb] hover:text-[#0876ff] hover:bg-[#e8f1fc] dark:hover:bg-[#1a2d48] cursor-pointer p-0.5 inline-flex items-center rounded transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] active:scale-95"
                                            title={`Copy ${key} value`}
                                            onClick={() =>
                                              handleCopyField(val, key)
                                            }
                                          >
                                            {isCopied ? (
                                              <Check
                                                size={11}
                                                className="text-[#059669] dark:text-[#34d399]"
                                              />
                                            ) : (
                                              <Copy size={11} />
                                            )}
                                          </button>
                                          {isDrawerEditing && (
                                            <button
                                              type="button"
                                              className="bg-transparent border-0 text-[#cbd5e1] dark:text-[#64748b] hover:text-[#ef4444] dark:hover:text-[#f87171] hover:bg-[#fee2e2] dark:hover:bg-[#451215] cursor-pointer p-0.5 inline-flex items-center rounded transition-all duration-150 active:scale-95"
                                              title={`Delete ${key}`}
                                              onClick={() =>
                                                handleDeleteExtraField(key)
                                              }
                                            >
                                              <Trash2 size={11} />
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {/* Value Row */}
                                      <div className="text-[12.5px] font-semibold text-[#112745] dark:text-[#e4eefb] break-words">
                                        {isDrawerEditing ? (
                                          <input
                                            type="text"
                                            value={val || ""}
                                            placeholder={`Enter ${key.toLowerCase()}...`}
                                            onChange={(e) => {
                                              const updatedVal = e.target.value;
                                              const isEmail = /email/i.test(
                                                key,
                                              );
                                              const isPhone =
                                                /primary phone|phone|contact|mobile|tel/i.test(
                                                  key,
                                                );
                                              const isCity = /city|hub/i.test(
                                                key,
                                              );
                                              const isState =
                                                /state|province/i.test(key);
                                              const isCountry = /country/i.test(
                                                key,
                                              );
                                              const isWebsite =
                                                /website|url/i.test(key);

                                              setDrawerLeadForm((prev) => {
                                                const nextLead = {
                                                  ...(prev || activeLead),
                                                  extraFields: {
                                                    ...(prev?.extraFields ||
                                                      activeLead?.extraFields ||
                                                      {}),
                                                    [key]: updatedVal,
                                                  },
                                                };
                                                if (isEmail) {
                                                  nextLead.email = updatedVal;
                                                  nextLead.emails = updatedVal
                                                    ? [updatedVal]
                                                    : [];
                                                }
                                                if (isPhone) {
                                                  nextLead.contact = updatedVal;
                                                  nextLead.phones = updatedVal
                                                    ? [updatedVal]
                                                    : [];
                                                }
                                                if (isCity)
                                                  nextLead.city = updatedVal;
                                                if (isState)
                                                  nextLead.state = updatedVal;
                                                if (isCountry)
                                                  nextLead.country = updatedVal;
                                                if (isWebsite)
                                                  nextLead.website = updatedVal;
                                                return nextLead;
                                              });
                                            }}
                                            className="h-7 px-2 text-xs bg-white dark:bg-[#090f1a] border border-[#c9daf0] dark:border-[#243650] rounded-[5px] text-[#122847] dark:text-[#f1f6fd] w-full focus:border-[#0876ff] focus:outline-none focus:ring-1 focus:ring-[#0876ff]"
                                          />
                                        ) : !val || val === "—" ? (
                                          <span className="text-[#a0b4cc] dark:text-[#5e7795] font-normal italic text-[12px] flex items-center justify-between">
                                            <span>Not provided</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setDrawerLeadForm({
                                                  ...activeLead,
                                                  extraFields: {
                                                    ...combinedExtraFields,
                                                  },
                                                });
                                                setIsDrawerEditing(true);
                                              }}
                                              className="text-[#0876ff] dark:text-[#38bdf8] not-italic hover:underline font-semibold text-[11px] bg-transparent border-0 cursor-pointer p-0"
                                            >
                                              + Add
                                            </button>
                                          </span>
                                        ) : isRating ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-[#fef3c7] dark:bg-[#78350f]/35 text-[#d97706] dark:text-[#fbbf24] border border-[#fde68a] dark:border-[#92400e]/50">
                                            <Star
                                              size={11}
                                              className="fill-current text-[#d97706] dark:text-[#fbbf24]"
                                            />
                                            <span>{String(val)}</span>
                                          </span>
                                        ) : isHours ? (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-[#ecfdf5] dark:bg-[#064e3b]/35 text-[#059669] dark:text-[#34d399] border border-[#a7f3d0] dark:border-[#065f46]">
                                            <Clock size={11} />
                                            <span className="break-words">
                                              {String(val)}
                                            </span>
                                          </span>
                                        ) : isUrl ? (
                                          <a
                                            href={formatWebUrl(val)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline inline-flex items-center gap-1 break-all"
                                          >
                                            <span className="break-all">
                                              {val}
                                            </span>
                                            <ExternalLink
                                              size={10}
                                              className="inline shrink-0"
                                            />
                                          </a>
                                        ) : isEmail ? (
                                          <a
                                            href={`mailto:${val}`}
                                            className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline break-all"
                                          >
                                            {val}
                                          </a>
                                        ) : isPeopleList ? (
                                          <div className="flex flex-wrap gap-1.5 mt-0.5">
                                            {String(val)
                                              .split(/[,;]/)
                                              .map((person) => person.trim())
                                              .filter(Boolean)
                                              .map((person, idx) => (
                                                <span
                                                  key={idx}
                                                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f5f3ff] dark:bg-[#4c1d95]/30 text-[#7c3aed] dark:text-[#c4b5fd] border border-[#ddd6fe] dark:border-[#6d28d9]/50"
                                                >
                                                  {person}
                                                </span>
                                              ))}
                                          </div>
                                        ) : isPhone ? (
                                          (() => {
                                            let phoneDisplay = String(val);
                                            let carrierBadge = "";
                                            const parenMatch = phoneDisplay.match(/\s*\(([^)]+)\)$/);
                                            if (parenMatch) {
                                              carrierBadge = parenMatch[1];
                                              phoneDisplay = phoneDisplay.replace(/\s*\([^)]+\)$/, "").trim();
                                            }
                                            const d = String(val).replace(/\D/g, "");
                                            const wa = d.length === 10 ? `1${d}` : d;
                                            return (
                                              <div className="flex items-center justify-between gap-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <a
                                                    href={`tel:${String(val).split("(")[0].replace(/[^\d+]/g, "")}`}
                                                    className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline inline-flex items-center gap-1.5 font-semibold"
                                                    title="Click to call"
                                                  >
                                                    <span>{phoneDisplay}</span>
                                                    <PhoneCall
                                                      size={11}
                                                      className="inline shrink-0 opacity-70"
                                                    />
                                                  </a>
                                                  {carrierBadge && (
                                                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
                                                      {carrierBadge}
                                                    </span>
                                                  )}
                                                </div>
                                                {d && (
                                                  <a
                                                    href={`https://wa.me/${wa}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    title="Chat on WhatsApp"
                                                    className="w-5 h-5 rounded bg-[#e6f9f0] dark:bg-[#0e2f25] text-[#059669] dark:text-[#34d399] grid place-items-center hover:bg-[#059669] hover:text-white transition-colors shrink-0"
                                                  >
                                                    <MessageSquare size={10} />
                                                  </a>
                                                )}
                                              </div>
                                            );
                                          })()
                                        ) : /address|residence|location/i.test(
                                            key,
                                          ) &&
                                          typeof val === "string" &&
                                          val.length > 5 ? (
                                          <div className="flex items-start justify-between gap-1">
                                            <span
                                              className="break-words leading-relaxed text-[#112745] dark:text-[#e4eefb]"
                                              title={String(val)}
                                            >
                                              {String(val)}
                                            </span>
                                            <a
                                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(val).split("(")[0])}`}
                                              target="_blank"
                                              rel="noreferrer"
                                              title="Open address in Google Maps"
                                              className="w-5 h-5 rounded bg-[#eaf3fe] dark:bg-[#1d3252] text-[#0b72f5] dark:text-[#38bdf8] grid place-items-center hover:bg-[#0b72f5] hover:text-white transition-colors shrink-0 mt-0.5"
                                            >
                                              <MapPin size={10} />
                                            </a>
                                          </div>
                                        ) : (
                                          <span
                                            className="break-words leading-relaxed text-[#112745] dark:text-[#e4eefb]"
                                            title={String(val)}
                                          >
                                            {String(val)}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Add Custom Detail Row */}
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        placeholder="Attribute (e.g. GST, Stall, Budget)"
                        value={newExtraKey}
                        onChange={(e) => setNewExtraKey(e.target.value)}
                        className="flex-[1.2] min-w-0 h-[34px] px-2.5 text-xs bg-white dark:bg-[#0e1726] border border-[#d4e2f2] dark:border-[#243650] rounded-md text-[#173255] dark:text-[#f1f6fd] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] transition-all duration-150 focus:border-[#0876ff] focus:ring-1 focus:ring-[#0876ff] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. 24AAACS1429B1Z5)"
                        value={newExtraVal}
                        onChange={(e) => setNewExtraVal(e.target.value)}
                        className="flex-[1.8] min-w-0 h-[34px] px-2.5 text-xs bg-white dark:bg-[#0e1726] border border-[#d4e2f2] dark:border-[#243650] rounded-md text-[#173255] dark:text-[#f1f6fd] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] transition-all duration-150 focus:border-[#0876ff] focus:ring-1 focus:ring-[#0876ff] focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddExtraField();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 h-[34px] px-3 bg-[#eaf3fe] dark:bg-[#142642] border border-[#bad5f8] dark:border-[#223d68] rounded-md text-[#0b72f5] dark:text-[#38bdf8] text-xs font-semibold whitespace-nowrap cursor-pointer transition-all duration-150 hover:bg-[#0b72f5] hover:border-[#0b72f5] hover:text-white dark:hover:bg-[#0b72f5] dark:hover:border-[#0b72f5] dark:hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] active:scale-95 shrink-0"
                        onClick={handleAddExtraField}
                      >
                        <Plus size={13} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.4px] text-[#637e9f] dark:text-[#8ba3c7] m-0">
                      <span>Extraction Notes</span>
                      {activeLead.notes && !isDrawerEditing && (
                        <button
                          type="button"
                          className="bg-transparent border-0 text-[#9cb1cb] hover:text-[#0876ff] hover:bg-[#e8f1fc] dark:hover:bg-[#1a2c47] cursor-pointer p-0.5 inline-flex items-center rounded transition-colors duration-150"
                          title="Copy notes"
                          onClick={() =>
                            handleCopyField(activeLead.notes, "notes")
                          }
                        >
                          {copiedKey === "notes" ? (
                            <Check size={11} className="text-[#059669]" />
                          ) : (
                            <Copy size={11} />
                          )}
                        </button>
                      )}
                    </div>

                    {isDrawerEditing ? (
                      <textarea
                        rows={3}
                        value={drawerLeadForm?.notes || ""}
                        onChange={(e) =>
                          setDrawerLeadForm((p) => ({
                            ...p,
                            notes: e.target.value,
                          }))
                        }
                        className="w-full text-[12.5px] p-2.5 rounded-lg border border-[#c9daf0] dark:border-[#243650] bg-white dark:bg-[#0e1726] text-[#173255] dark:text-[#f1f6fd] resize-y placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] transition-all duration-150 focus:border-[#0876ff] focus:ring-1 focus:ring-[#0876ff] focus:outline-none"
                        placeholder="Add follow-up notes, special requirements, or comments..."
                      />
                    ) : (
                      <div className="text-[13px] text-[#25446a] dark:text-[#d8e5f5] bg-[#f8fbff] dark:bg-[#111b2b] p-[11px_14px] rounded-lg border border-[#dce8f5] dark:border-[#243650] whitespace-pre-wrap">
                        {activeLead.notes || "No notes entered."}
                      </div>
                    )}
                  </div>

                  {/* Collapsible Raw Web Context */}
                  {activeLead.rawSnippet && (
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-expanded={isSnippetExpanded}
                        className={`flex items-center justify-between w-full px-3.5 py-2.5 text-[12.5px] font-semibold text-[#274467] dark:text-[#d8e5f5] bg-[#f7faff] dark:bg-[#111b2b] border border-[#dce8f5] dark:border-[#243650] cursor-pointer text-left transition-all duration-150 hover:bg-[#eef6ff] dark:hover:bg-[#162438] hover:border-[#bad6fa] dark:hover:border-[#38557a] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] ${
                          isSnippetExpanded
                            ? "rounded-t-lg rounded-b-none border-b-transparent dark:border-b-transparent"
                            : "rounded-lg"
                        }`}
                        onClick={() => setIsSnippetExpanded(!isSnippetExpanded)}
                      >
                        <div className="flex items-center gap-2">
                          <FileText
                            size={14}
                            className="text-[#0b72f5] dark:text-[#38bdf8] shrink-0"
                          />
                          <span>Raw Extracted Web Context</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            className="bg-transparent border-0 text-[#9cb1cb] hover:text-[#0876ff] hover:bg-[#e8f1fc] dark:hover:bg-[#1a2d48] cursor-pointer p-0.5 inline-flex items-center rounded transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] active:scale-95 shrink-0"
                            title="Copy raw text snippet"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyField(
                                activeLead.rawSnippet,
                                "raw_snippet",
                              );
                              showToast("Raw text snippet copied!");
                            }}
                          >
                            {copiedKey === "raw_snippet" ? (
                              <Check
                                size={12}
                                className="text-[#059669] dark:text-[#34d399]"
                              />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                          {isSnippetExpanded ? (
                            <ChevronUp
                              size={15}
                              className="text-[#728ca9] dark:text-[#8ba3c7] shrink-0"
                            />
                          ) : (
                            <ChevronDown
                              size={15}
                              className="text-[#728ca9] dark:text-[#8ba3c7] shrink-0"
                            />
                          )}
                        </div>
                      </button>

                      {isSnippetExpanded && (
                        <div className="px-3.5 py-3 bg-white dark:bg-[#0e1726] border border-[#dce8f5] dark:border-[#243650] border-t-0 rounded-b-lg text-xs text-[#3b5577] dark:text-[#c2d5ec] font-mono whitespace-pre-wrap break-words leading-relaxed">
                          {activeLead.sourceUrl && (
                            <div className="mb-2 text-[11.5px] text-[#0876ff] dark:text-[#38bdf8]">
                              <strong className="text-[#375577] dark:text-[#8ba3c7] font-semibold">
                                Webpage URL:{" "}
                              </strong>
                              <a
                                href={activeLead.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#0876ff] dark:text-[#38bdf8] hover:underline break-all"
                              >
                                {activeLead.sourceUrl}
                              </a>
                            </div>
                          )}
                          <div>{activeLead.rawSnippet}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 px-6 py-4 border-t border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0 flex-wrap sm:flex-nowrap">
                  {isDrawerEditing ? (
                    <>
                      <button
                        type="button"
                        className="flex-1 inline-flex items-center justify-center gap-2 h-[42px] px-4.5 bg-[#0876ff] border border-[#0876ff] rounded-[9px] text-[#ffffff] text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
                        onClick={handleSaveDrawerLead}
                      >
                        <Save size={15} />
                        <span>Save Changes</span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] cursor-pointer transition-all duration-150 hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30"
                        onClick={() => setIsDrawerEditing(false)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="flex-1 inline-flex items-center justify-center gap-2 h-[42px] px-4.5 bg-[#0876ff] border border-[#0876ff] rounded-[9px] text-[#ffffff] text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
                        disabled={approvingIds.has(activeLead.id)}
                        onClick={() => handlePushLeadToCrm(activeLead)}
                      >
                        {approvingIds.has(activeLead.id) ? (
                          <>
                            <RotateCcw size={15} className="animate-spin" />
                            <span>Approving into CRM...</span>
                          </>
                        ) : (
                          <>
                            <Check size={16} strokeWidth={2.5} />
                            <span>Approve & Add to CRM</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 bg-[#fff5f5] dark:bg-[#381619] border border-[#fee2e2] dark:border-[#5c1e22] rounded-lg text-[12.5px] font-[550] text-[#ef4444] dark:text-[#f87171] cursor-pointer transition-all duration-150 hover:bg-[#fee2e2] dark:hover:bg-[#4a1c20] hover:border-[#fca5a5] dark:hover:border-[#7f272c] hover:text-[#dc2626] dark:hover:text-[#fca5a5] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444]/30"
                        onClick={() => handleRejectLead(activeLead)}
                      >
                        <X size={15} strokeWidth={2.5} />
                        <span>Reject Lead</span>
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] cursor-pointer transition-all duration-150 hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30"
                        onClick={() => setSelectedDrawerLead(null)}
                      >
                        Close
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* 5. URL & HTML File Lead Scraper Modal */}
      {isUrlModalOpen && (
        <div
          className="fixed inset-0 bg-[#0e1c30]/50 backdrop-blur-[4px] z-[1000] grid place-items-center p-5 overflow-y-auto animate-in fade-in duration-200"
          onClick={handleCloseUrlModal}
        >
          <div
            className="w-full max-w-[680px] bg-white dark:bg-[#152238] border border-transparent dark:border-[#243650] rounded-2xl shadow-[0_20px_50px_rgba(12,28,50,0.22)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col max-h-[90vh] my-auto animate-in zoom-in-95 duration-200 text-[#152c4a] dark:text-[#d8e5f5]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0">
              <div>
                <h2 className="m-0 text-[19px] font-bold text-[#0e2442] dark:text-[#f1f6fd] flex items-center gap-2.5">
                  <Sparkles
                    size={20}
                    className="text-[#0876ff] dark:text-[#38bdf8] shrink-0"
                  />
                  <span>Scrap Leads via Backend</span>
                </h2>
              </div>
              <button
                type="button"
                className="w-8 h-8 rounded-lg bg-transparent border-0 text-[#728ca9] dark:text-[#8ba3c7] hover:bg-[#eaf1fa] dark:hover:bg-[#1d2d46] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] grid place-items-center cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] shrink-0"
                onClick={handleCloseUrlModal}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex flex-col gap-5 flex-1 min-h-0">
              {/* Method Tabs */}
              <div className="flex gap-2 border-b border-[#e1ebf6] dark:border-[#243650] pb-2.5">
                <button
                  type="button"
                  className={`inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-lg text-[12.5px] font-[550] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30 ${
                    urlExtractTab === "url"
                      ? "bg-[#eef5ff] dark:bg-[#1c304d] border border-[#0b72f5] dark:border-[#38bdf8] text-[#0b72f5] dark:text-[#38bdf8]"
                      : "bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d]"
                  }`}
                  onClick={() => {
                    setUrlExtractTab("url");
                    setExtractError("");
                    setUrlFallbackInfo(null);
                  }}
                >
                  <Globe size={14} /> Website URL (Link)
                </button>
                <button
                  type="button"
                  className={`inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-lg text-[12.5px] font-[550] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30 ${
                    urlExtractTab === "file"
                      ? "bg-[#eef5ff] dark:bg-[#1c304d] border border-[#0b72f5] dark:border-[#38bdf8] text-[#0b72f5] dark:text-[#38bdf8]"
                      : "bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d]"
                  }`}
                  onClick={() => {
                    setUrlExtractTab("file");
                  }}
                >
                  <UploadCloud size={14} /> Upload HTML File
                </button>
              </div>

              {/* 1. Website URL Tab (POST /api/leads/extract) */}
              {urlExtractTab === "url" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-[650] text-[#173255] dark:text-[#d8e5f5]">
                    Enter Webpage or Directory URL Link:
                  </label>
                  <input
                    type="url"
                    placeholder="https://hktdc.com/exhibitors/international-jewellery-show"
                    value={inputUrl}
                    onChange={(e) => {
                      setInputUrl(e.target.value);
                      if (extractError) setExtractError("");
                      if (urlFallbackInfo) setUrlFallbackInfo(null);
                    }}
                    className="w-full h-10 px-3.5 text-[13.5px] bg-white dark:bg-[#0e1726] border border-[#cddfef] dark:border-[#243650] rounded-lg text-[#173255] dark:text-[#f1f6fd] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] transition-all duration-150 focus:border-[#0876ff] focus:ring-2 focus:ring-[#0876ff]/15 focus:outline-none"
                  />
                  <small className="text-[#748ea9] dark:text-[#8ba3c7] text-[11.5px] mt-1 leading-normal">
                    Automatically crawl and extract all contact leads from the
                    provided URL.
                  </small>
                </div>
              )}

              {/* 2. HTML File Upload Tab (POST /api/leads/extract-page) */}
              {urlExtractTab === "file" && (
                <div className="flex flex-col gap-3">
                  {/* Dedicated URL Extraction Failure Banner */}
                  {urlFallbackInfo && (
                    <div className="p-3.5 bg-[#fff8f2] dark:bg-[#28150a] border border-[#fed7aa] dark:border-[#7c2d12] rounded-xl text-[#9a3412] dark:text-[#fdba74] text-[12.5px] leading-relaxed flex flex-col gap-2.5 shadow-sm animate-in fade-in duration-200">
                      <div className="flex items-start gap-2.5">
                        <div className="w-5 h-5 rounded-full bg-[#ffedd5] dark:bg-[#431407] grid place-items-center shrink-0 mt-0.5 text-[#ea580c] dark:text-[#fb923c]">
                          <AlertTriangle size={13} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[13px] text-[#9a3412] dark:text-[#fdba74] flex items-center justify-between gap-2">
                            <span>URL Extraction Failed — Switched to HTML File Upload</span>
                            <button
                              type="button"
                              className="text-[#9a3412] dark:text-[#fdba74] hover:opacity-75 p-0.5 rounded cursor-pointer transition-opacity"
                              onClick={() => {
                                setUrlFallbackInfo(null);
                                setExtractError("");
                              }}
                              title="Dismiss notice"
                            >
                              <X size={14} />
                            </button>
                          </div>
                          <p className="mt-1 text-[#7c2d12] dark:text-[#fed7aa] text-[12px] leading-normal break-words">
                            {urlFallbackInfo.error || extractError}
                          </p>
                        </div>
                      </div>

                      {/* URL context and how to extract instructions */}
                      <div className="bg-white/90 dark:bg-[#1d120a] p-2.5 rounded-lg border border-[#fed7aa]/70 dark:border-[#7c2d12]/70 flex flex-col gap-1.5 text-[11.5px]">
                        {urlFallbackInfo.url && (
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-semibold text-[#7c2d12] dark:text-[#fdba74] shrink-0">
                              Target Website:
                            </span>
                            <div className="flex items-center gap-2">
                              <a
                                href={urlFallbackInfo.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#0876ff] dark:text-[#38bdf8] font-medium hover:underline max-w-[260px] truncate"
                                title="Open website in your browser"
                              >
                                <span className="truncate">{urlFallbackInfo.url}</span>
                                <ExternalLink size={12} className="shrink-0" />
                              </a>
                            </div>
                          </div>
                        )}
                        <div className="text-[11px] text-[#7c2d12] dark:text-[#fed7aa] pt-1.5 border-t border-[#fed7aa]/40 dark:border-[#7c2d12]/40 leading-normal">
                          💡 <strong>How to extract:</strong> Open the link in your browser, press{" "}
                          <kbd className="px-1.5 py-0.5 bg-[#fef3c7] dark:bg-[#451a03] border border-[#fde68a] dark:border-[#78350f] rounded font-mono text-[10.5px]">Ctrl+S</kbd>{" "}
                          (or <kbd className="px-1.5 py-0.5 bg-[#fef3c7] dark:bg-[#451a03] border border-[#fde68a] dark:border-[#78350f] rounded font-mono text-[10.5px]">⌘+S</kbd> on Mac), save as <strong>"Webpage, HTML Only"</strong>, and upload the file below.
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-[650] text-[#173255] dark:text-[#d8e5f5]">
                      Upload Saved Webpage HTML File:
                    </label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".html,.htm,.txt"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setSelectedHtmlFile(e.target.files[0]);
                          setExtractError("");
                        }
                      }}
                    />

                    {!selectedHtmlFile ? (
                      <div
                        className="flex flex-col items-center justify-center gap-2.5 p-[30px_20px] bg-[#f8fbff] dark:bg-[#111b2b] border-2 border-dashed border-[#b8d4f7] dark:border-[#2b4466] rounded-[10px] text-center cursor-pointer transition-all duration-200 hover:bg-[#eef6ff] dark:hover:bg-[#162740] hover:border-[#0b72f5] dark:hover:border-[#38bdf8] [&.dragover]:bg-[#eef6ff] dark:[&.dragover]:bg-[#162740] [&.dragover]:border-[#0b72f5] dark:[&.dragover]:border-[#38bdf8]"
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.add("dragover");
                        }}
                        onDragLeave={(e) => {
                          e.currentTarget.classList.remove("dragover");
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.currentTarget.classList.remove("dragover");
                          if (e.dataTransfer.files?.[0]) {
                            setSelectedHtmlFile(e.dataTransfer.files[0]);
                            setExtractError("");
                          }
                        }}
                      >
                        <div className="w-[46px] h-[46px] rounded-xl bg-[#e1efff] dark:bg-[#192b45] text-[#0b72f5] dark:text-[#38bdf8] grid place-items-center">
                          <UploadCloud size={24} />
                        </div>
                        <div className="text-[13px] font-[650] text-[#163458] dark:text-[#f1f6fd]">
                          Click to select or drag & drop an HTML file
                        </div>
                        <span className="text-[11.5px] text-[#748ea9] dark:text-[#8ba3c7]">
                          Supports .html and .htm files saved from any trade show
                          or member directory
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-[10px_14px] bg-[#eff6ff] dark:bg-[#111f33] border border-[#c7e0fa] dark:border-[#223d63] rounded-lg mt-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileCode
                            size={22}
                            className="text-[#0b72f5] dark:text-[#38bdf8] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[13px] font-[650] text-[#0d223f] dark:text-[#f1f6fd] truncate">
                              {selectedHtmlFile.name}
                            </div>
                            <div className="text-[11.5px] text-[#748ea9] dark:text-[#8ba3c7]">
                              {(selectedHtmlFile.size / 1024).toFixed(1)} KB ·
                              Ready to upload
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="inline-flex items-center justify-center h-7 px-2.5 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-md text-[11.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] shrink-0 ml-2"
                          onClick={() => setSelectedHtmlFile(null)}
                        >
                          Change File
                        </button>
                      </div>
                    )}

                    <small className="text-[#748ea9] dark:text-[#8ba3c7] text-[11.5px] mt-1 leading-normal">
                      Direct HTML file extraction. Perfect for pages requiring
                      login or blocking crawlers.
                    </small>
                  </div>
                </div>
              )}

              {/* Interactive Verification Notice */}
              {interactiveNotice && (
                <div className="flex items-start gap-3 p-3.5 bg-[#eff6ff] dark:bg-[#111f33] border border-[#93c5fd] dark:border-[#1d4ed8] rounded-lg text-[#1e40af] dark:text-[#93c5fd] text-[13px] leading-snug mt-2">
                  <div className="w-5 h-5 grid place-items-center shrink-0 mt-0.5">
                    <Loader2
                      size={18}
                      className="animate-spin text-[#2563eb] dark:text-[#60a5fa]"
                    />
                  </div>
                  <div className="flex-1 font-medium">{interactiveNotice}</div>
                </div>
              )}

              {/* Extraction Error Notice */}
              {extractError && !urlFallbackInfo && (
                <div className="flex flex-col gap-2 p-3 bg-[#fef2f2] dark:bg-[#381619] border border-[#fecaca] dark:border-[#5c1e22] rounded-lg text-[#b91c1c] dark:text-[#f87171] text-[12.5px] leading-snug mt-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      size={16}
                      className="shrink-0 mt-0.5 text-[#ef4444] dark:text-[#f87171]"
                    />
                    <span>{extractError}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {extractErrorAction?.canUseLocalCapture && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-md font-[550] text-[#0876ff] dark:text-[#60a5fa] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        onClick={() =>
                          handleUseLocalBrowserCapture(
                            hostedCaptureUrl || inputUrl.trim(),
                          )
                        }
                        disabled={
                          isExtracting || !(hostedCaptureUrl || inputUrl.trim())
                        }
                      >
                        Use Chrome on this PC
                      </button>
                    )}
                    {extractErrorAction?.canRetryInteractive && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-md font-[550] text-[#0876ff] dark:text-[#60a5fa] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        onClick={handleRetryInteractive}
                        disabled={isExtracting}
                      >
                        <RotateCcw size={12} />
                        <span>Retry Interactive Capture</span>
                      </button>
                    )}
                    {(extractErrorAction?.canUploadHtml ||
                      (urlExtractTab === "url" &&
                        /listing|access challenge|blocks|verification/i.test(
                          extractError,
                        ))) && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-md font-[550] text-[#2a4c73] dark:text-[#c5d7ed] hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                        onClick={() => {
                          setUrlExtractTab("file");
                          setExtractError("");
                          setExtractErrorAction(null);
                        }}
                      >
                        Switch to "Upload HTML File"
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end w-full">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 h-[42px] px-4.5 bg-[#0876ff] border border-[#0876ff] rounded-[9px] text-white text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
                  disabled={isExtracting}
                  onClick={handleTriggerUrlExtraction}
                >
                  {isExtracting ? (
                    <Loader2 size={16} className="animate-spin shrink-0" />
                  ) : (
                    <Sparkles size={16} className="shrink-0" />
                  )}
                  <span>
                    {isExtracting
                      ? interactiveNotice
                        ? "Waiting for Browser Verification..."
                        : "Scraping Leads via Backend..."
                      : urlExtractTab === "url"
                        ? "Scrape Leads from URL"
                        : "Upload & Scrape HTML File"}
                  </span>
                </button>
              </div>

              {/* Extracted Preview List */}
              {extractedPreview.length > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-2">
                    <strong className="text-sm font-bold text-[#0d223f] dark:text-[#f8fafc]">
                      Scraper Results: {extractedPreview.length} Leads
                      Discovered
                    </strong>
                    <span className="text-xs text-[#059669] dark:text-[#34d399] font-[650]">
                      ✓ Parsed by backend
                    </span>
                  </div>

                  <div className="max-h-[220px] overflow-y-auto border border-[#d8e5f5] dark:border-[#243650] rounded-lg p-2 bg-[#f8fbff] dark:bg-[#0f172a]">
                    {extractedPreview.slice(0, 15).map((l, idx) => (
                      <div
                        key={l.id || idx}
                        className="flex justify-between text-xs px-2 py-1.25 border-b border-[#edf3fa] dark:border-[#1e293b] gap-2"
                      >
                        <span className="font-semibold text-[#193557] dark:text-[#cbd5e1] truncate flex-[1.2]">
                          {idx + 1}. {l.fullName}
                        </span>
                        <span className="text-[#647f9e] dark:text-[#94a3b8] truncate flex-1">
                          {l.company && l.company !== l.fullName
                            ? l.company
                            : l.city || l.country || ""}
                        </span>
                        <span className="text-[#0876ff] dark:text-[#60a5fa] font-[550] whitespace-nowrap">
                          {l.contact ||
                            l.email ||
                            (l.website ? "🌐 Website" : "")}
                        </span>
                      </div>
                    ))}
                    {extractedPreview.length > 15 && (
                      <div className="text-center p-1.5 text-[11.5px] text-[#748ea9] dark:text-[#94a3b8] font-semibold">
                        ...and {extractedPreview.length - 15} more leads ready
                        to import
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0 flex-wrap sm:flex-nowrap">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 h-[38px] px-4 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] cursor-pointer transition-all duration-150 hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30 w-full sm:w-auto"
                onClick={handleCloseUrlModal}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 h-[42px] px-4.5 bg-[#0876ff] border border-[#0876ff] rounded-[9px] text-white text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none w-full sm:w-auto"
                disabled={extractedPreview.length === 0 || isImporting}
                onClick={handleConfirmUrlImport}
              >
                {isImporting ? (
                  <>
                    <RotateCcw size={16} className="animate-spin shrink-0" />
                    <span>Saving to Database...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} className="shrink-0" />
                    <span>
                      Import {extractedPreview.length || 0} Leads to Table
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Paragraph / Text Extractor Modal */}
      {hostedCaptureUrl && (
        <RemoteCaptureDialog
          url={hostedCaptureUrl}
          onCaptured={handleHostedCaptureResult}
          onClose={() => setHostedCaptureUrl("")}
          onError={handleHostedCaptureError}
          onUseHtmlFallback={handleHostedHtmlFallback}
          onUseLocalBrowser={handleUseLocalBrowserCapture}
        />
      )}

            {isParagraphModalOpen && (
        <div
          className="fixed inset-0 bg-[#0e1c30]/50 backdrop-blur-[4px] z-[1000] grid place-items-center p-5 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => {
            if (!isExtractingParagraph) {
              setIsParagraphModalOpen(false);
              setParagraphError("");
              setMultiLeadResult(null);
            }
          }}
        >
          <div
            className="w-full max-w-[680px] bg-white dark:bg-[#152238] border border-transparent dark:border-[#243650] rounded-2xl shadow-[0_20px_50px_rgba(12,28,50,0.22)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col max-h-[90vh] my-auto animate-in zoom-in-95 duration-200 text-[#152c4a] dark:text-[#d8e5f5]"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleParagraphExtractSubmit}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="flex items-center justify-between px-6 py-4.5 border-b border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0876ff]/10 dark:bg-[#0876ff]/20 text-[#0876ff] dark:text-[#38bdf8] flex items-center justify-center shrink-0">
                    <FileText size={19} />
                  </div>
                  <div>
                    <h2 className="m-0 text-[16px] font-bold text-[#0e2442] dark:text-[#f1f6fd]">
                      Extract Leads from Text, CSV, TSV or JSON
                    </h2>
                    <p className="m-0 text-[12px] text-[#748ea9] dark:text-[#8ba3c7]">
                      Paste unstructured text, labeled fields, CSV rows, or JSON lead records (max 25 leads)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isExtractingParagraph}
                  className="w-8 h-8 rounded-lg bg-transparent border-0 text-[#728ca9] dark:text-[#8ba3c7] hover:bg-[#eaf1fa] dark:hover:bg-[#1d2d46] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] grid place-items-center cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff] shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    setIsParagraphModalOpen(false);
                    setParagraphError("");
                    setMultiLeadResult(null);
                  }}
                  aria-label="Close dialog"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex flex-col gap-5 flex-1 min-h-0">
                {paragraphError && (
                  <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-rose-700 dark:text-rose-300 text-[13px] flex items-start gap-2.5">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <span className="leading-relaxed flex-1">
                      {paragraphError}
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <label className="text-[12.5px] font-[650] text-[#173255] dark:text-[#d8e5f5]">
                        Format:
                      </label>
                      <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#edf3fb] dark:bg-[#0f1a2a] border border-[#d6e3f2] dark:border-[#1d2f47] text-xs">
                        {SUPPORTED_FORMATS.map((fmt) => (
                          <button
                            key={fmt.id}
                            type="button"
                            disabled={isExtractingParagraph}
                            onClick={() => {
                              setTextExtractFormat(fmt.id);
                              if (paragraphError) setParagraphError("");
                              setMultiLeadResult(null);
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all cursor-pointer ${
                              textExtractFormat === fmt.id
                                ? "bg-white dark:bg-[#1b2a40] text-[#0876ff] dark:text-[#38bdf8] shadow-2xs font-semibold"
                                : "text-[#5e7796] dark:text-[#8ba3c7] hover:text-[#183556] dark:hover:text-[#e2effd]"
                            }`}
                            title={fmt.hint}
                          >
                            {fmt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isExtractingParagraph}
                        onClick={async () => {
                          try {
                            const clip = await navigator.clipboard.readText();
                            if (clip?.trim()) {
                              setRawParagraphText(clip.trim());
                              if (paragraphError) setParagraphError("");
                              setMultiLeadResult(null);
                            }
                          } catch {
                            showToast("Please paste using Ctrl+V / Cmd+V");
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-semibold text-[#0876ff] dark:text-[#38bdf8] bg-[#0876ff]/10 hover:bg-[#0876ff]/15 dark:bg-[#0876ff]/20 dark:hover:bg-[#0876ff]/30 rounded-md transition-colors cursor-pointer"
                        title="Paste from clipboard"
                      >
                        <Clipboard size={12} />
                        <span>Paste Clipboard</span>
                      </button>
                      {rawParagraphText.length > 0 && (
                        <button
                          type="button"
                          disabled={isExtractingParagraph}
                          onClick={() => {
                            setRawParagraphText("");
                            setParagraphError("");
                            setMultiLeadResult(null);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-md transition-colors cursor-pointer"
                          title="Clear text"
                        >
                          <Trash2 size={12} />
                          <span>Clear</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    rows={8}
                    required
                    disabled={isExtractingParagraph}
                    placeholder={formatPlaceholder}
                    value={rawParagraphText}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        if (rawParagraphText.trim() && !isExtractingParagraph) {
                          handleParagraphExtractSubmit(e);
                        }
                      }
                    }}
                    onChange={(e) => {
                      setRawParagraphText(e.target.value);
                      if (paragraphError) setParagraphError("");
                    }}
                    className="w-full p-3.5 text-[13.5px] leading-relaxed bg-white dark:bg-[#0e1726] border border-[#cddfef] dark:border-[#243650] rounded-xl text-[#173255] dark:text-[#f1f6fd] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] transition-all duration-150 focus:border-[#0876ff] focus:ring-2 focus:ring-[#0876ff]/15 focus:outline-none resize-y disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                  <div className="flex items-center justify-between text-[#748ea9] dark:text-[#8ba3c7] text-[11.5px] mt-0.5">
                    <span>
                      Each record requires at least one usable <strong>Name</strong>, <strong>Company</strong>, <strong>Email</strong>, or <strong>Phone number</strong>. Max 25 leads per request.
                    </span>
                    <span
                      className={
                        rawParagraphText.length > 20000 && (textExtractFormat === "paragraph" || textExtractFormat === "labeled")
                          ? "text-rose-500 font-semibold"
                          : ""
                      }
                    >
                      {rawParagraphText.length.toLocaleString()} chars
                    </span>
                  </div>
                </div>

                {detectedPreview &&
                (detectedPreview.fullName ||
                  detectedPreview.companyName ||
                  detectedPreview.city ||
                  detectedPreview.emails.length > 0 ||
                  detectedPreview.phones.length > 0) ? (
                  <div className="p-3.5 bg-[#f0f6ff] dark:bg-[#11233d] border border-[#d2e4f8] dark:border-[#1d3557] rounded-xl flex flex-col gap-2.5 text-xs animate-in fade-in duration-150">
                    <div className="text-[11px] font-bold text-[#0876ff] dark:text-[#38bdf8] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={13} />
                      <span>Live Detected Lead Details</span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[12px]">
                      {detectedPreview.fullName && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#172c4c] border border-[#cfe2f8] dark:border-[#284873] text-[#123153] dark:text-[#e2effd] font-medium shadow-2xs">
                          <User size={12} className="text-[#0876ff] dark:text-[#38bdf8]" />
                          <strong className="text-[#0876ff] dark:text-[#38bdf8]">
                            Name:
                          </strong>{" "}
                          {detectedPreview.fullName}
                        </span>
                      )}
                      {detectedPreview.companyName && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#172c4c] border border-[#cfe2f8] dark:border-[#284873] text-[#123153] dark:text-[#e2effd] font-medium shadow-2xs">
                          <Building2 size={12} className="text-[#0876ff] dark:text-[#38bdf8]" />
                          <strong className="text-[#0876ff] dark:text-[#38bdf8]">
                            Company:
                          </strong>{" "}
                          {detectedPreview.companyName}
                        </span>
                      )}
                      {detectedPreview.city && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#172c4c] border border-[#cfe2f8] dark:border-[#284873] text-[#123153] dark:text-[#e2effd] font-medium shadow-2xs">
                          <MapPin size={12} className="text-[#0876ff] dark:text-[#38bdf8]" />
                          <strong className="text-[#0876ff] dark:text-[#38bdf8]">
                            City:
                          </strong>{" "}
                          {detectedPreview.city}
                        </span>
                      )}
                      {detectedPreview.phones.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#172c4c] border border-[#cfe2f8] dark:border-[#284873] text-[#123153] dark:text-[#e2effd] font-medium shadow-2xs">
                          <Phone size={12} className="text-[#0876ff] dark:text-[#38bdf8]" />
                          <strong className="text-[#0876ff] dark:text-[#38bdf8]">
                            Phone:
                          </strong>{" "}
                          {detectedPreview.phones[0]}
                        </span>
                      )}
                      {detectedPreview.emails.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#172c4c] border border-[#cfe2f8] dark:border-[#284873] text-[#123153] dark:text-[#e2effd] font-medium shadow-2xs">
                          <Mail size={12} className="text-[#0876ff] dark:text-[#38bdf8]" />
                          <strong className="text-[#0876ff] dark:text-[#38bdf8]">
                            Email:
                          </strong>{" "}
                          {detectedPreview.emails[0]}
                        </span>
                      )}
                      {detectedPreview.totalCount > 4 && (
                        <button
                          type="button"
                          onClick={() => setShowAllPreviewFields((p) => !p)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold shadow-2xs hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
                        >
                          <Sparkles size={11} className="text-emerald-500" />
                          <span>
                            {detectedPreview.totalCount} Extracted Details Separated
                          </span>
                          {showAllPreviewFields ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      )}
                    </div>

                    {showAllPreviewFields && detectedPreview.fullDetails && (
                      <div className="mt-2 pt-2.5 border-t border-[#d2e4f8] dark:border-[#1d3557] max-h-[220px] overflow-y-auto space-y-1.5 pr-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#456b92] dark:text-[#8ea9cb] uppercase tracking-wider mb-1">
                          <span>Separated Fields Breakdown ({detectedPreview.totalCount} fields)</span>
                          <span className="text-[10px] lowercase font-normal opacity-80">Saved individually on import</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {Object.entries(detectedPreview.fullDetails).map(([k, v]) => (
                            <div
                              key={k}
                              className="p-1.5 px-2 rounded-md bg-white dark:bg-[#152338] border border-[#dce8f5] dark:border-[#20334d] flex flex-col gap-0.5 text-[11px]"
                            >
                              <span className="font-semibold text-[#0876ff] dark:text-[#38bdf8] text-[10px] uppercase tracking-wide">
                                {k}
                              </span>
                              <span className="text-[#193554] dark:text-[#e4effb] truncate" title={String(v)}>
                                {String(v)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : rawParagraphText.trim().length >= 8 ? (
                  <div className="p-3 bg-[#f8fafc] dark:bg-[#101b2b] border border-[#e2e8f0] dark:border-[#1e2f47] rounded-xl text-[12px] text-[#64748b] dark:text-[#94a3b8] flex items-center gap-2">
                    <Sparkles size={14} className="text-[#0876ff] dark:text-[#38bdf8] shrink-0" />
                    <span>
                      Include at least a Contact Name, Company, Email, or Phone number for automatic recognition.
                    </span>
                  </div>
                ) : null}
                {multiLeadResult &&
                  (multiLeadResult.failedCount > 0 ||
                    multiLeadResult.duplicatesCount > 0 ||
                    multiLeadResult.savedCount > 0) && (
                    <div className="p-3.5 bg-white dark:bg-[#131f33] border border-[#d6e3f2] dark:border-[#223550] rounded-xl flex flex-col gap-2.5 text-xs shadow-2xs">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-bold text-[12.5px] text-[#152e4d] dark:text-[#e2effd]">
                          Batch Extraction Results:
                        </span>
                        <div className="flex items-center gap-2 text-[11px]">
                          {multiLeadResult.savedCount > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1">
                              <CheckCircle2 size={11} /> {multiLeadResult.savedCount} Saved
                            </span>
                          )}
                          {multiLeadResult.duplicatesCount > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1">
                              <Clock size={11} /> {multiLeadResult.duplicatesCount} Duplicates
                            </span>
                          )}
                          {multiLeadResult.failedCount > 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-1">
                              <XCircle size={11} /> {multiLeadResult.failedCount} Failed
                            </span>
                          )}
                        </div>
                      </div>

                      {multiLeadResult.failed?.length > 0 && (
                        <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-1 pt-1 border-t border-[#e2edf8] dark:border-[#1e304b]">
                          <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            Failed Records (row numbers are 1-based):
                          </div>
                          {multiLeadResult.failed.map((f, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 p-1.5 px-2 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 text-[11.5px] text-rose-800 dark:text-rose-300"
                            >
                              <span className="font-bold shrink-0 px-1.5 py-0.5 rounded bg-rose-200/60 dark:bg-rose-900/60 text-[10.5px]">
                                Row {f.rowNumber}
                              </span>
                              <span className="flex-1">{f.message}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {multiLeadResult.duplicates?.length > 0 && (
                        <div className="max-h-[100px] overflow-y-auto space-y-1 pr-1 pt-1 border-t border-[#e2edf8] dark:border-[#1e304b]">
                          <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                            Duplicate Records:
                          </div>
                          {multiLeadResult.duplicates.map((d, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 p-1 px-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 text-[11px] text-amber-800 dark:text-amber-300"
                            >
                              <span className="font-semibold shrink-0">Row {d.rowNumber}:</span>
                              <span className="flex-1">{d.message}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
              </div>

              <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0 flex-wrap sm:flex-nowrap">
                <span className="text-[11.5px] text-[#748ea9] dark:text-[#8ba3c7] hidden sm:inline">
                  Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-[#e8f1fa] dark:bg-[#1c2e47] text-[#1e3a5f] dark:text-[#cbd5e1] font-mono text-[10.5px]">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 rounded bg-[#e8f1fa] dark:bg-[#1c2e47] text-[#1e3a5f] dark:text-[#cbd5e1] font-mono text-[10.5px]">Enter</kbd> to submit
                </span>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    disabled={isExtractingParagraph}
                    className="inline-flex items-center justify-center gap-1.5 h-[38px] px-4 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-lg text-[12.5px] font-[550] text-[#2a4c73] dark:text-[#c5d7ed] cursor-pointer transition-all duration-150 hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] hover:border-[#adcaf0] dark:hover:border-[#3b587d] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/30 w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => {
                      setIsParagraphModalOpen(false);
                      setParagraphError("");
                      setMultiLeadResult(null);
                      setShowAllPreviewFields(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isExtractingParagraph || !rawParagraphText.trim()}
                    className="inline-flex items-center justify-center gap-2 h-[42px] px-5 bg-[#0876ff] border border-[#0876ff] rounded-[9px] text-white text-[13.5px] font-semibold cursor-pointer shadow-[0_4px_14px_rgba(8,118,255,0.28)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] hover:shadow-[0_6px_18px_rgba(8,118,255,0.35)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0876ff]/40 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none w-full sm:w-auto"
                  >
                    {isExtractingParagraph ? (
                      <>
                        <Loader2 size={16} className="animate-spin shrink-0" />
                        <span>Extracting Leads...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} className="shrink-0" />
                        <span>Extract and Save Leads</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
