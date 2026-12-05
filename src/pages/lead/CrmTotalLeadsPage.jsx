import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  MapPin,
  LocateFixed,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileDown,
  Filter,
  Eye,
  Pencil,
  Trash2,
  Plus,
  Search,
  FileUp,
  UsersRound,
  X,
  Sparkles,
  Calendar,
  RotateCcw,
  GripVertical,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { readColumnSettings } from "../master/lead-column-settings";
import { getSession, signOut } from "../Auth/local-auth";
import {
  parseCsv,
  shortId,
  toCsv,
} from "../../features/leads/lead-table-utils";
import {
  buildCrmLeadsQueryParams,
  parseQueryParams,
} from "../../features/leads/lead-query-utils";
import QuickContactCell from "./QuickContactCell";
import { getLeadContacts } from "./quick-contact-utils";
import LeadStatusSelector from "./LeadStatusSelector";
import { STANDARD_STATUSES } from "./lead-status-utils";
import AutoLeadModal from "./AutoLeadModal";
import LeadEditDropdown from "./LeadEditDropdown";
import UniversalDropdown from "../../components/UniversalDropdown";
import LeadSourceLogo from "../../components/LeadSourceLogo";
import LeadDetailDrawer from "./LeadDetailDrawer";
import { getComprehensiveLeadAttributes, cleanLeadFullName } from "./lead-dossier-utils";
import {
  ALL_SOURCE_PLATFORMS,
  leadMatchesSource,
} from "../../lib/leadSource";

const FILTER_DROPDOWN_BASE =
  "tl-filter-dropdown flex-initial w-auto [&_.universal-dropdown-trigger]:h-12 [&_.universal-dropdown-trigger]:min-h-[48px] [&_.universal-dropdown-trigger]:px-[13px] [&_.universal-dropdown-trigger]:gap-2 [&_.universal-dropdown-trigger]:rounded-[10px] [&_.universal-dropdown-trigger]:border [&_.universal-dropdown-trigger]:border-[#dbe5f5] dark:[&_.universal-dropdown-trigger]:border-[#2c4861] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#17354d] [&_.universal-dropdown-trigger]:text-[#1a365d] dark:[&_.universal-dropdown-trigger]:text-[#e4efff] [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:font-medium [&_.universal-dropdown-trigger]:shadow-[0_1px_3px_rgba(15,40,84,0.04)] dark:[&_.universal-dropdown-trigger]:shadow-none hover:[&_.universal-dropdown-trigger]:border-[#9cbde8] dark:hover:[&_.universal-dropdown-trigger]:border-[#426789] hover:[&_.universal-dropdown-trigger]:bg-[#f7faff] dark:hover:[&_.universal-dropdown-trigger]:bg-[#1d405d] [&.is-open_.universal-dropdown-trigger]:border-[#0866ff] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:bg-white dark:[&.is-open_.universal-dropdown-trigger]:bg-[#17354d] [&.is-open_.universal-dropdown-trigger]:ring-[3px] [&.is-open_.universal-dropdown-trigger]:ring-[#0866ff]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/22 [&_.universal-dropdown-icon]:text-[#4b6b94] dark:[&_.universal-dropdown-icon]:text-[#8daac9] [&_.universal-dropdown-chevron]:text-[#7b94b2] dark:[&_.universal-dropdown-chevron]:text-[#728dae] hover:[&_.universal-dropdown-icon]:text-[#0866ff] dark:hover:[&_.universal-dropdown-icon]:text-[#60a5fa] [&.is-open_.universal-dropdown-icon]:text-[#0866ff] dark:[&.is-open_.universal-dropdown-icon]:text-[#60a5fa]";

const FILTER_DROPDOWN_ACTIVE =
  "[&_.universal-dropdown-trigger]:border-[#7bb0f8] dark:[&_.universal-dropdown-trigger]:border-[#3c72a3] [&_.universal-dropdown-trigger]:bg-[#f2f7ff] dark:[&_.universal-dropdown-trigger]:bg-[#1a4163] [&_.universal-dropdown-trigger]:text-[#085ad4] dark:[&_.universal-dropdown-trigger]:text-[#93c5fd] [&_.universal-dropdown-trigger]:font-semibold [&_.universal-dropdown-icon]:text-[#0866ff] dark:[&_.universal-dropdown-icon]:text-[#60a5fa]";

const AVATAR_TONE_CLASSES = [
  "bg-[#dff0ff] text-[#3583c9] dark:bg-[#1a3858] dark:text-[#7bb5e8]",
  "bg-[#f1dffc] text-[#9d5ac7] dark:bg-[#34244a] dark:text-[#c492ed]",
  "bg-[#dcf4e8] text-[#3e9b71] dark:bg-[#193a2b] dark:text-[#67c398]",
  "bg-[#fff0d5] text-[#ba8934] dark:bg-[#423218] dark:text-[#e0b25e]",
];

const BADGE_TONE_CLASSES = {
  green: "bg-[#e3faed] text-[#00a357] dark:bg-[#1c4e42] dark:text-[#8bdfbf]",
  purple: "bg-[#f3ecff] text-[#9360df] dark:bg-[#3c305b] dark:text-[#c9a4f6]",
  orange: "bg-[#fff1e3] text-[#f58a17] dark:bg-[#4f3b24] dark:text-[#efbf88]",
  blue: "bg-[#e4f1ff] text-[#0d75fb] dark:bg-[#1d456b] dark:text-[#91c8ff]",
  pink: "bg-[#ffe8ef] text-[#f25e83] dark:bg-[#512f40] dark:text-[#f2abc4]",
  gray: "bg-[#edf1f7] text-[#657b9b] dark:bg-[#2d4155] dark:text-[#b4c5da]",
};

const CITY_TIME_ZONES = {
  surat: "Asia/Kolkata", mumbai: "Asia/Kolkata", delhi: "Asia/Kolkata",
  kolkata: "Asia/Kolkata", bengaluru: "Asia/Kolkata", bangalore: "Asia/Kolkata",
  dubai: "Asia/Dubai", "abu dhabi": "Asia/Dubai",
  london: "Europe/London", manchester: "Europe/London",
  "new york": "America/New_York", atlanta: "America/New_York", miami: "America/New_York",
  chicago: "America/Chicago", houston: "America/Chicago", dallas: "America/Chicago",
  denver: "America/Denver", phoenix: "America/Phoenix",
  "los angeles": "America/Los_Angeles", seattle: "America/Los_Angeles",
  toronto: "America/Toronto", vancouver: "America/Vancouver",
  singapore: "Asia/Singapore", sydney: "Australia/Sydney", melbourne: "Australia/Melbourne",
  tokyo: "Asia/Tokyo", paris: "Europe/Paris", berlin: "Europe/Berlin",
  rome: "Europe/Rome", madrid: "Europe/Madrid", amsterdam: "Europe/Amsterdam",
  moscow: "Europe/Moscow", istanbul: "Europe/Istanbul", cairo: "Africa/Cairo",
  "johannesburg": "Africa/Johannesburg", lagos: "Africa/Lagos",
  "sao paulo": "America/Sao_Paulo", "mexico city": "America/Mexico_City",
  "hong kong": "Asia/Hong_Kong", shanghai: "Asia/Shanghai", beijing: "Asia/Shanghai",
  seoul: "Asia/Seoul", jakarta: "Asia/Jakarta", bangkok: "Asia/Bangkok",
  "kuala lumpur": "Asia/Kuala_Lumpur", manila: "Asia/Manila",
  karachi: "Asia/Karachi", dhaka: "Asia/Dhaka", kathmandu: "Asia/Kathmandu",
};

const COUNTRY_TIME_ZONES = {
  india: "Asia/Kolkata", "united arab emirates": "Asia/Dubai", uae: "Asia/Dubai",
  // A city/state, when available, takes priority above.  For US-only leads,
  // use Eastern time instead of leaving the local-time column empty.
  us: "America/New_York", usa: "America/New_York", "united states": "America/New_York",
  "united states of america": "America/New_York",
  "united kingdom": "Europe/London", uk: "Europe/London", england: "Europe/London",
  singapore: "Asia/Singapore", japan: "Asia/Tokyo", "south korea": "Asia/Seoul",
  china: "Asia/Shanghai", thailand: "Asia/Bangkok", indonesia: "Asia/Jakarta",
  malaysia: "Asia/Kuala_Lumpur", philippines: "Asia/Manila", pakistan: "Asia/Karachi",
  bangladesh: "Asia/Dhaka", nepal: "Asia/Kathmandu", "saudi arabia": "Asia/Riyadh",
  qatar: "Asia/Qatar", kuwait: "Asia/Kuwait", oman: "Asia/Muscat",
  turkey: "Europe/Istanbul", france: "Europe/Paris", germany: "Europe/Berlin",
  italy: "Europe/Rome", spain: "Europe/Madrid", netherlands: "Europe/Amsterdam",
  switzerland: "Europe/Zurich", sweden: "Europe/Stockholm", norway: "Europe/Oslo",
  denmark: "Europe/Copenhagen", poland: "Europe/Warsaw", portugal: "Europe/Lisbon",
  ireland: "Europe/Dublin", russia: "Europe/Moscow", egypt: "Africa/Cairo",
  "south africa": "Africa/Johannesburg", nigeria: "Africa/Lagos", kenya: "Africa/Nairobi",
  brazil: "America/Sao_Paulo", argentina: "America/Argentina/Buenos_Aires",
  colombia: "America/Bogota", chile: "America/Santiago", peru: "America/Lima",
  mexico: "America/Mexico_City", australia: "Australia/Sydney", "new zealand": "Pacific/Auckland",
};

function getLeadTimeZone(lead) {
  if (!lead) return null;
  const savedZone =
    lead.data?.["Time Zone"] ||
    lead.data?.Timezone ||
    lead.data?.timezone ||
    lead.profile?.timeZone ||
    lead.profile?.fieldSources?.["Time Zone"];
  if (savedZone && savedZone !== "—") return savedZone;

  const city = String(lead.data?.City || lead.profile?.city || lead.profile?.fieldSources?.["City"] || "")
    .trim()
    .toLowerCase();
  if (city && CITY_TIME_ZONES[city]) return CITY_TIME_ZONES[city];

  const state = String(lead.data?.State || lead.profile?.state || lead.profile?.fieldSources?.["State"] || "")
    .trim()
    .toUpperCase();
  if (state) {
    if (["GA", "GEORGIA", "NY", "NEW YORK", "FL", "FLORIDA", "NC", "SC", "VA", "PA", "OH", "MI", "MA", "NJ", "MD", "CT", "DC"].includes(state)) {
      return "America/New_York";
    }
    if (["IL", "ILLINOIS", "TX", "TEXAS", "MN", "WI", "MO", "IA", "IOWA", "KS", "NE", "OK", "AR", "LA", "TN"].includes(state)) {
      return "America/Chicago";
    }
    if (["CA", "CALIFORNIA", "WA", "WASHINGTON", "OR", "OREGON", "NV", "NEVADA"].includes(state)) {
      return "America/Los_Angeles";
    }
    if (["CO", "COLORADO", "AZ", "ARIZONA", "NM", "UT", "WY", "ID", "MT"].includes(state)) {
      return "America/Denver";
    }
  }

  // Address check for known US locations
  const addr = String(lead.data?.Address || lead.profile?.description || lead.data?.Remarks || "").toLowerCase();
  if (addr.includes("atlanta") || addr.includes("ga 30") || addr.includes("georgia")) return "America/New_York";
  if (addr.includes("houston") || addr.includes("texas") || addr.includes("tx 7")) return "America/Chicago";
  if (addr.includes("los angeles") || addr.includes("california") || addr.includes("ca 9")) return "America/Los_Angeles";

  const country = String(lead.data?.Country || lead.profile?.country || lead.profile?.fieldSources?.["Country"] || "")
    .trim()
    .toLowerCase();

  return COUNTRY_TIME_ZONES[country] || (country.includes("united states") || country === "usa" || country === "us" ? "America/New_York" : null);
}

const STATUS_STORAGE_PREFIX = "hcj-lead-statuses-v1:";
const getStatusStorageKey = () =>
  `${STATUS_STORAGE_PREFIX}${getSession()?.email || "default"}`;

function readSavedStatuses() {
  try {
    const raw = localStorage.getItem(getStatusStorageKey());
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeSavedStatus(leadId, status) {
  try {
    const key = getStatusStorageKey();
    const current = readSavedStatuses();
    current[leadId] = status;
    localStorage.setItem(key, JSON.stringify(current));
  } catch {}
}

function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function badgeTone(value) {
  return /new|converted/i.test(value)
    ? "green"
    : /progress|follow/i.test(value)
      ? "orange"
      : /not interest|instagram/i.test(value)
        ? "pink"
        : /referral/i.test(value)
          ? "orange"
          : /website/i.test(value)
            ? "purple"
            : /facebook|linkedin|contacted/i.test(value)
              ? "blue"
              : "gray";
}

function valueFor(lead, field) {
  if (field === "Lead ID") return lead.leadId;
  if (field === "Quick Contact" || field === "Local Time & Date") return "";
  if (field === "Added" || field === "Added On")
    return dateLabel(lead.createdAt);
  if (field === "Source")
    return lead.data?.Source || lead.data?.["Lead Source"] || lead.source || "";
  if (field === "Status") {
    const savedStatuses = readSavedStatuses();
    return (
      savedStatuses[lead._id] ||
      savedStatuses[lead.leadId] ||
      lead.status ||
      lead.data?.Status ||
      lead.data?.["Lead Status"] ||
      "New"
    );
  }

  const richAttrs = getComprehensiveLeadAttributes(lead);

  if (field === "Full Name" || field === "Name") {
    const raw = lead.data?.["Full Name"] || lead.data?.Name || lead.fullName || richAttrs["Full Name"] || "";
    const comp = lead.data?.["Company Name"] || lead.data?.Company || lead.profile?.businessName || lead.company || richAttrs["Company"] || "";
    return cleanLeadFullName(raw, comp);
  }

  if (field === "Company" || field === "Company Name") {
    return (
      lead.data?.["Company Name"] ||
      lead.data?.Company ||
      lead.profile?.businessName ||
      richAttrs["Company"] ||
      richAttrs["Company Name"] ||
      richAttrs["Current Employer"] ||
      richAttrs["Employer"] ||
      richAttrs["Business Connections"] ||
      lead.profile?.fieldSources?.["Company"] ||
      lead.profile?.fieldSources?.["Company Name"] ||
      ""
    );
  }

  if (field === "Country") {
    const rawCountry = lead.data?.Country || lead.profile?.country || richAttrs["Country"] || richAttrs["Current Country"] || "";
    const addr = lead.data?.Address || lead.profile?.address || richAttrs["Current Residence Address"] || richAttrs["Current Street Address"] || "";
    const city = lead.data?.City || lead.profile?.city || richAttrs["City"] || richAttrs["Current City"] || "";
    const state = lead.data?.State || lead.profile?.state || richAttrs["State"] || richAttrs["Current State"] || "";
    const phone = lead.data?.Contact || lead.data?.["Primary Phone"] || lead.contactMethods?.phones?.[0]?.value || richAttrs["Primary Phone"] || "";

    const isUs =
      /(?:atlanta|chicago|new york|los angeles|miami|houston|dallas|austin|seattle|san francisco|denver|boston|phoenix|las vegas|orlando|charlotte)/i.test(`${city} ${addr}`) ||
      /\b(?:GA|CA|NY|TX|FL|IL|WA|CO|MA|AZ|NV|NC)\b/i.test(`${state} ${addr}`) ||
      /^\+?1\b/.test(phone) ||
      /\b(?:USA|United States)\b/i.test(`${rawCountry} ${addr}`);

    if (isUs) return "United States";
    return rawCountry || "";
  }

  if (field === "City") {
    return (
      lead.data?.City ||
      lead.profile?.city ||
      richAttrs["City"] ||
      richAttrs["Current City"] ||
      lead.profile?.fieldSources?.["City"] ||
      ""
    );
  }

  if (field === "State") {
    return (
      lead.data?.State ||
      lead.profile?.state ||
      richAttrs["State"] ||
      richAttrs["Current State"] ||
      ""
    );
  }

  if (field === "Contact" || field === "Phone" || field === "Primary Phone") {
    return (
      lead.data?.Contact ||
      lead.data?.["Primary Phone"] ||
      lead.contactMethods?.phones?.[0]?.value ||
      richAttrs["Primary Phone"] ||
      richAttrs["Contact"] ||
      ""
    );
  }

  if (field === "Email" || field === "Primary Email") {
    return (
      lead.data?.Email ||
      lead.data?.["Primary Email"] ||
      lead.contactMethods?.emails?.[0]?.value ||
      richAttrs["Email"] ||
      richAttrs["Primary Email"] ||
      ""
    );
  }

  return lead.data?.[field] || richAttrs[field] || "";
}

export default function CrmTotalLeadsPage({ onNavigate }) {
  const getStorageKey = () =>
    `hcj-raw-data-visible-columns-v1:${getSession()?.email || "signed-out"}`;
  const [settings, setSettings] = useState(readColumnSettings);
  const insertQuickContact = (savedList) => {
    if (!Array.isArray(savedList)) return [];
    let list = [...savedList];
    if (list.includes("Full Name") && !list.includes("Quick Contact")) {
      const idx = list.indexOf("Full Name");
      list.splice(idx + 1, 0, "Quick Contact");
    }
    return list;
  };

  const readTableColumns = () => {
    // 1. Check user's custom saved column order first
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved) && saved.length > 0) {
          const filtered = saved.filter(
            (col) => col !== "Email" && col !== "Contact",
          );
          if (filtered.length > 0) {
            let mapped = filtered.map((c) => (c === "Added" ? "Added On" : c));
            if (!mapped.includes("Quick Contact")) {
              const fnIdx = mapped.indexOf("Full Name");
              if (fnIdx !== -1) mapped.splice(fnIdx + 1, 0, "Quick Contact");
              else mapped.splice(1, 0, "Quick Contact");
            }
            if (!mapped.includes("Full Name")) mapped.unshift("Full Name");
            if (!mapped.includes("Status")) mapped.push("Status");
            if (!mapped.includes("Local Time & Date")) mapped.push("Local Time & Date");
            if (!mapped.includes("Company") && !mapped.includes("Company Name")) mapped.push("Company");
            if (!mapped.includes("Country")) mapped.push("Country");
            return [...new Set(mapped)];
          }
        }
      }
    } catch {}

    // 2. Fall back to master column settings
    const publishedSettings = readColumnSettings();
    const publishedColumns = publishedSettings.tableColumns;
    if (
      Array.isArray(publishedColumns) &&
      publishedColumns.length > 0 &&
      publishedColumns.some((col) => col !== "Email" && col !== "Contact") &&
      publishedSettings.categories?.length
    ) {
      let list = publishedColumns.filter(
        (col) => col !== "Email" && col !== "Contact",
      );
      if (!list.includes("Full Name")) list.unshift("Full Name");
      if (!list.includes("Quick Contact")) {
        const fnIdx = list.indexOf("Full Name");
        if (fnIdx !== -1) list.splice(fnIdx + 1, 0, "Quick Contact");
        else list.splice(1, 0, "Quick Contact");
      }
      if (!list.includes("Status")) list.push("Status");
      if (!list.includes("Local Time & Date")) list.push("Local Time & Date");
      if (!list.includes("Company") && !list.includes("Company Name")) list.push("Company");
      if (!list.includes("Country")) list.push("Country");
      return [...new Set(list)];
    }

    return [
      "Full Name",
      "Quick Contact",
      "Status",
      "Local Time & Date",
      "Company",
      "Country",
    ];
  };

  const [columns, setColumns] = useState(readTableColumns);

  const displayedColumns = useMemo(() => {
    const filtered = columns.filter(
      (col) => col !== "Email" && col !== "Contact",
    );
    if (filtered.length === 0) {
      return [
        "Full Name",
        "Quick Contact",
        "Status",
        "Local Time & Date",
        "Company",
        "Country",
      ];
    }
    const res = [...filtered];
    if (!res.includes("Full Name")) res.unshift("Full Name");
    if (!res.includes("Quick Contact")) {
      const fnIdx = res.indexOf("Full Name");
      if (fnIdx !== -1) res.splice(fnIdx + 1, 0, "Quick Contact");
      else res.splice(1, 0, "Quick Contact");
    }
    if (!res.includes("Status")) res.push("Status");
    return [...new Set(res)];
  }, [columns]);

  const getColWidthClass = (colField) => {
    if (colField === "Full Name") return "w-[240px] min-w-[200px] max-w-[260px]";
    if (colField === "Quick Contact") return "w-[120px] min-w-[120px] max-w-[130px] text-center";
    if (colField === "Status") return "w-[130px] min-w-[120px] max-w-[145px]";
    if (colField === "Local Time & Date") return "w-[140px] min-w-[130px] max-w-[155px]";
    if (colField === "Company" || colField === "Company Name") return "w-[180px] min-w-[140px] max-w-[220px]";
    if (colField === "Country") return "w-[120px] min-w-[100px] max-w-[135px]";
    return "w-[140px] min-w-[120px] max-w-[200px]";
  };

  // Column Drag and Drop Reordering state
  const [draggedColIndex, setDraggedColIndex] = useState(null);
  const [dragOverColIndex, setDragOverColIndex] = useState(null);
  const [dragPlacement, setDragPlacement] = useState(null); // "before" | "after"
  const isDraggingColRef = useRef(false);

  const handleColDragStart = (e, index, field) => {
    isDraggingColRef.current = true;
    setDraggedColIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", field);
  };

  const handleColDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedColIndex === null || draggedColIndex === index) {
      setDragOverColIndex(null);
      setDragPlacement(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const midX = rect.left + rect.width / 2;
    const placement = e.clientX < midX ? "before" : "after";
    setDragOverColIndex(index);
    setDragPlacement(placement);
  };

  const handleColDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverColIndex(null);
      setDragPlacement(null);
    }
  };

  const handleColDrop = (e, dropIndex) => {
    e.preventDefault();
    if (draggedColIndex === null || draggedColIndex === dropIndex) {
      setDraggedColIndex(null);
      setDragOverColIndex(null);
      setDragPlacement(null);
      setTimeout(() => {
        isDraggingColRef.current = false;
      }, 120);
      return;
    }

    const newCols = [...displayedColumns];
    const [movedCol] = newCols.splice(draggedColIndex, 1);

    let insertIndex = dropIndex;
    if (draggedColIndex < dropIndex) {
      insertIndex = dragPlacement === "after" ? dropIndex : dropIndex - 1;
    } else {
      insertIndex = dragPlacement === "after" ? dropIndex + 1 : dropIndex;
    }

    insertIndex = Math.max(0, Math.min(newCols.length, insertIndex));
    newCols.splice(insertIndex, 0, movedCol);

    setColumns(newCols);
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(newCols));
    } catch {}

    setNotice(`Moved "${columnLabel(movedCol)}" column.`);

    setDraggedColIndex(null);
    setDragOverColIndex(null);
    setDragPlacement(null);
    setTimeout(() => {
      isDraggingColRef.current = false;
    }, 120);
  };

  const handleColDragEnd = () => {
    setDraggedColIndex(null);
    setDragOverColIndex(null);
    setDragPlacement(null);
    setTimeout(() => {
      isDraggingColRef.current = false;
    }, 120);
  };
  const [result, setResult] = useState({ leads: [], total: 0 });
  const [page, setPage] = useState(1),
    [limit, setLimit] = useState(10);
  const [query, setQuery] = useState(""),
    [search, setSearch] = useState(""),
    [period, setPeriod] = useState("all"),
    [customDate, setCustomDate] = useState("");
  const [filters, setFilters] = useState({ company: "", city: "", source: "" });
  const [columnFilters, setColumnFilters] = useState({});
  const [showColumnFilters, setShowColumnFilters] = useState(true);
  const [facets, setFacets] = useState({
    companies: [],
    cities: [],
    sources: [],
  });
  const [sort, setSort] = useState({ field: "Added", direction: "desc" });
  const [error, setError] = useState(""),
    [isUnauthorized, setIsUnauthorized] = useState(false),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(new Set()),
    [detail, setDetail] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null),
    [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [autoModalOpen, setAutoModalOpen] = useState(() => {
    try {
      return sessionStorage.getItem("hcj-auto-modal-open") === "true";
    } catch {
      return false;
    }
  });

  const [autoEditLead, setAutoEditLead] = useState(null);

  const handleCloseAutoModal = () => {
    try {
      sessionStorage.removeItem("hcj-auto-modal-open");
    } catch {}
    setAutoModalOpen(false);
    setAutoEditLead(null);
  };
  const [notice, setNotice] = useState(""),
    [importData, setImportData] = useState(null),
    [importing, setImporting] = useState(false),
    [exporting, setExporting] = useState(false);
  const fileRef = useRef(null);

  const [clock, setClock] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30_000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const refresh = () => {
      setSettings(readColumnSettings());
      setColumns(readTableColumns());
      setRevision((value) => value + 1);
    };
    window.addEventListener("lead-headers-changed", refresh);
    window.addEventListener("crm-leads-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("lead-headers-changed", refresh);
      window.removeEventListener("crm-leads-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  // Initialize filter and pagination values from URL search params on mount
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
        if (parsed.limit && [10, 20, 25, 50, 100].includes(parseInt(parsed.limit, 10))) {
          setLimit(parseInt(parsed.limit, 10));
        }
        const sVal = parsed.q || parsed.search;
        if (sVal) {
          setQuery(sVal);
          setSearch(sVal);
        }
        if (parsed.company || parsed.companyName || parsed.city || parsed.source) {
          setFilters((prev) => ({
            ...prev,
            company: parsed.company || parsed.companyName || prev.company,
            city: parsed.city || prev.city,
            source: parsed.source || prev.source,
          }));
        }
        if (parsed.sort) {
          setSort({
            field: parsed.sort,
            direction: parsed.direction === "asc" ? "asc" : "desc",
          });
        }
      }
    } catch {}
  }, []);

  const params = useCallback(
    (targetPage, targetLimit) => {
      return buildCrmLeadsQueryParams({
        page: targetPage,
        limit: targetLimit,
        q: search,
        company: filters.company || columnFilters["Company Name"] || columnFilters["Company"] || "",
        companyName: filters.company || columnFilters["Company Name"] || columnFilters["Company"] || "",
        city: filters.city || columnFilters["City"] || "",
        source: filters.source || columnFilters["Lead Source"] || columnFilters["Source"] || "",
        status: filters.status || columnFilters["Lead Status"] || columnFilters["Status"] || "",
        country: filters.country || columnFilters["Country"] || "",
        name: filters.name || columnFilters["Full Name"] || "",
        contact: filters.contact || columnFilters["Contact"] || columnFilters["Quick Contact"] || "",
        timeZone: filters.timeZone || filters.timezone || columnFilters["Time Zone"] || columnFilters["Timezone"] || "",
        timezone: filters.timeZone || filters.timezone || columnFilters["Time Zone"] || columnFilters["Timezone"] || "",
        period,
        customDate,
        sort: sort.field,
        direction: sort.direction,
      });
    },
    [search, sort, period, customDate, filters, columnFilters],
  );

  // Sync current query/filter values to URL query params
  useEffect(() => {
    try {
      if (typeof window !== "undefined" && window.history?.replaceState) {
        const queryStr = params(page, limit).toString();
        const nextUrl = queryStr ? `${window.location.pathname}?${queryStr}` : window.location.pathname;
        window.history.replaceState(null, "", nextUrl);
      }
    } catch {}
  }, [page, limit, params]);

  // Intentional: Synchronously sets loading, clears errors, and resets row selection when query/pagination params change, ensuring clean loading UI while async request is in-flight.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setIsUnauthorized(false);
    setSelected(new Set());
    apiRequest(`/leads?${params(page, limit)}`)
      .then((data) => {
        if (active) {
          if (page > 1 && !data.leads?.length && data.total > 0) {
            setPage(Math.ceil(data.total / limit));
          } else {
            const leads = Array.isArray(data?.leads) ? data.leads : Array.isArray(data?.data) ? data.data : Array.isArray(data?.data?.leads) ? data.data.leads : [];
            setResult({ ...data, leads, total: data?.total ?? data?.data?.total ?? leads.length });
            if (data.facets) setFacets(data.facets);
          }
        }
      })
      .catch((failure) => {
        if (active) {
          // Do not present stale or previous data on failure
          setResult({ leads: [], total: 0 });
          setError(failure.message || "Failed to load leads");
          if (
            failure.status === 401 ||
            failure.message?.toLowerCase().includes("sign in") ||
            failure.message?.toLowerCase().includes("auth") ||
            failure.message?.toLowerCase().includes("expired")
          ) {
            setIsUnauthorized(true);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, limit, params, revision]);
  const openLead = async (lead) => {
    setDetail(lead);
    try {
      const result = await apiRequest("/leads/" + lead._id);
      setDetail((current) => {
        if (!current || current._id !== lead._id) return current;
        return {
          ...result.lead,
          extraFields: {
            ...(current?.extraFields || {}),
            ...(result.lead?.extraFields || {}),
          },
        };
      });
    } catch (error) {
      setNotice(error.message || "Could not refresh lead details.");
    }
  };
  const editLead = (lead) => {
    try {
      sessionStorage.setItem("hcj-edit-lead-id", lead._id);
      sessionStorage.removeItem("hcj-auto-modal-open");
    } catch {}
    onNavigate?.("/crm/lead-form?edit=" + lead._id);
  };
  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await apiRequest("/leads/" + deleteConfirm.leadId, { method: "DELETE" });
      const name = deleteConfirm.data?.["Full Name"] || deleteConfirm.leadId;
      setNotice(`Lead "${name}" was deleted successfully.`);
      setDeleteConfirm(null);
      setRevision((value) => value + 1);
      window.dispatchEvent(new Event("crm-leads-updated"));
    } catch (err) {
      setNotice(err.message || "Could not delete lead.");
    } finally {
      setDeleting(false);
    }
  };

  const updateLeadStatus = async (lead, nextStatus) => {
    const prevStatus = valueFor(lead, "Status");
    if (prevStatus === nextStatus) return;

    // 1. Immediately save to browser localStorage so it persists permanently
    writeSavedStatus(lead._id, nextStatus);
    if (lead.leadId) writeSavedStatus(lead.leadId, nextStatus);

    // 2. Optimistic local state update for zero latency
    setResult((prev) => ({
      ...prev,
      leads: prev.leads.map((item) => {
        if (item._id !== lead._id) return item;
        const updatedData = { ...(item.data || {}), Status: nextStatus };
        if (item.data?.["Lead Status"] !== undefined) {
          updatedData["Lead Status"] = nextStatus;
        }
        return { ...item, status: nextStatus, data: updatedData };
      }),
    }));

    setUpdatingStatusId(lead._id);
    try {
      const updatedData = { ...(lead.data || {}), Status: nextStatus };
      if (lead.data?.["Lead Status"] !== undefined) {
        updatedData["Lead Status"] = nextStatus;
      }
      await apiRequest("/leads/" + lead._id, {
        method: "PUT",
        body: {
          status: nextStatus,
          data: updatedData,
          profilePhoto: lead.profilePhoto,
          importantDates: lead.importantDates,
          contactMethods: lead.contactMethods,
        },
      });
      setNotice(
        `Status updated to "${nextStatus}" for ${lead.data?.["Full Name"] || lead.leadId}.`,
      );
    } catch (err) {
      // Local state is preserved even if the backend returns an error
      setNotice(`Status saved as "${nextStatus}". (${err.message})`);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Lead ID copied.");
    } catch {
      setNotice("Could not copy the Lead ID.");
    }
  };

  const localTimeFor = useCallback(
    (lead) => {
      const timeZone = getLeadTimeZone(lead);

      if (!timeZone) {
        return { time: "—", date: "", zone: "Add Time Zone" };
      }

      try {
        const now = new Date(clock);

        const time = new Intl.DateTimeFormat("en-IN", {
          timeZone,
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(now);

        const date = new Intl.DateTimeFormat("en-IN", {
          timeZone,
          day: "2-digit",
          month: "short",
          year: "numeric",
        }).format(now);

        const zone = new Intl.DateTimeFormat("en-IN", {
          timeZone,
          timeZoneName: "short",
        })
          .formatToParts(now)
          .find((part) => part.type === "timeZoneName")?.value;

        return { time, date, zone: zone || timeZone };
      } catch {
        return { time: "—", date: "", zone: "Invalid Time Zone" };
      }
    },
    [clock],
  );

  const exportRows = async () => {
    setExporting(true);
    setNotice("");
    try {
      // Export active displayed columns (Quick Contact excluded, Email/Phone commented out)
      const exportCols = displayedColumns.filter((c) => c !== "Quick Contact" && c !== "Local Time & Date");
      let leads = selected.size
        ? filteredLeads.filter((lead) => selected.has(lead._id))
        : [];
      if (!selected.size) {
        if (activeColFilterCount > 0) {
          leads = [...filteredLeads];
        } else {
          let current = 1,
            total = Infinity;
          while (leads.length < total) {
            const data = await apiRequest(`/leads?${params(current++, 100)}`);
            leads.push(...data.leads);
            total = data.total;
            if (!data.leads.length) break;
          }
        }
      }
      const content = toCsv(
        exportCols.map((c) => columnLabel(c)),
        leads.map((lead) =>
          exportCols.map((field) =>
            field === "Added" || field === "Added On"
              ? dateLabel(lead.createdAt)
              : valueFor(lead, field),
          ),
        ),
      );
      const url = URL.createObjectURL(
        new Blob([content], { type: "text/csv;charset=utf-8;" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = "total-leads.csv";
      link.click();
      URL.revokeObjectURL(url);
      setNotice(`${leads.length} leads exported.`);
    } catch (failure) {
      setNotice(failure.message);
    } finally {
      setExporting(false);
    }
  };
  const readImport = async (file) => {
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024)
        throw new Error("Choose a CSV file smaller than 2 MB.");
      const parsed = parseCsv(await file.text());
      if (parsed.rows.length > 100)
        throw new Error("Import up to 100 leads at a time.");
      const unknown = parsed.headers.filter(
        (field) =>
          field !== "Lead ID" &&
          field !== "Quick Contact" &&
          !settings.selected.includes(field),
      );
      if (unknown.length)
        throw new Error(`Fields not enabled in Master: ${unknown.join(", ")}`);
      if (!parsed.headers.includes("Full Name"))
        throw new Error("CSV must have a Full Name column.");
      if (
        parsed.rows.some(
          (row) => !row[parsed.headers.indexOf("Full Name")].trim(),
        )
      )
        throw new Error("Each lead must have a Full Name.");
      setImportData({ ...parsed, errors: [], imported: 0 });
    } catch (failure) {
      setNotice(failure.message);
    }
  };
  const runImport = async () => {
    setImporting(true);
    let imported = 0;
    const errors = [];
    for (const [index, row] of importData.rows.entries()) {
      try {
        const data = Object.fromEntries(
          importData.headers
            .map((field, i) => {
              let val = row[i];
              if (typeof val === "string") {
                val = val.trim();
                if (["City", "State", "Country"].includes(field) && val) {
                  val = val
                    .split(/\s+/)
                    .map(
                      (w) =>
                        w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
                    )
                    .join(" ");
                }
              }
              return [field, val];
            })
            .filter(([field]) => field !== "Lead ID"),
        );
        await apiRequest("/leads", { method: "POST", body: { data } });
        imported++;
      } catch (failure) {
        errors.push(`Row ${index + 2}: ${failure.message}`);
      }
    }
    setImporting(false);
    setRevision((value) => value + 1);
    setPage(1);
    if (errors.length)
      setImportData({
        headers: importData.headers,
        rows: [],
        imported,
        errors,
      });
    else {
      setImportData(null);
      setNotice(`${imported} leads imported successfully.`);
    }
  };
  const columnLabel = (field) =>
    ({
      "Full Name": "Full Name",
      "Quick Contact": "Quick Contact",
      Contact: "Phone",
      "Company Name": "Company",
      Added: "Added On",
      "Added On": "Added On",
    })[field] || field;

  const handleColumnFilterChange = (field, value) => {
    setColumnFilters((prev) => {
      const next = { ...prev };
      if (!value) {
        delete next[field];
      } else {
        next[field] = value;
      }
      return next;
    });
    setPage(1);
  };

  const activeColFilterCount = Object.values(columnFilters).filter(
    (v) => v && String(v).trim(),
  ).length;

  const matchesColumnFilter = useCallback(
    (lead, field, filterVal) => {
      if (!filterVal || !String(filterVal).trim()) return true;
      const query = String(filterVal).trim().toLowerCase();
      const queryTerms = query.split(/\s+/).filter(Boolean);

      const matchesTerms = (targetStr) => {
        const text = String(targetStr || "").toLowerCase();
        return queryTerms.every((term) => text.includes(term));
      };

      if (field === "Full Name") {
        const name = valueFor(lead, "Full Name") || lead.data?.["Full Name"] || "";
        return matchesTerms(name);
      }

      if (field === "Company Name" || field === "Company") {
        const comp =
          valueFor(lead, "Company Name") ||
          lead.data?.["Company Name"] ||
          lead.data?.Company ||
          "";
        return matchesTerms(comp);
      }

      if (field === "City") {
        const city = valueFor(lead, "City") || lead.data?.City || "";
        return matchesTerms(city);
      }

      if (field === "Status") {
        const st = valueFor(lead, "Status") || lead.status || "";
        return matchesTerms(st);
      }

      if (field === "Quick Contact") {
        const contacts = getLeadContacts(lead);
        const phones = (contacts.phones || [])
          .map((p) => `${p.value} ${p.digits}`)
          .join(" ");
        const emails = (contacts.emails || []).map((e) => e.value).join(" ");
        const rawContact = `${lead.data?.Contact || ""} ${lead.data?.Phone || ""} ${lead.data?.Email || ""}`;
        return matchesTerms(`${phones} ${emails} ${rawContact}`);
      }

      if (field === "Local Time & Date") {
        const local = localTimeFor(lead);
        const zone = getLeadTimeZone(lead) || "";
        return matchesTerms(`${local.time} ${local.date} ${local.zone} ${zone}`);
      }

      if (field === "Lead ID") {
        return matchesTerms(lead.leadId || "");
      }

      if (field === "Source") {
        return leadMatchesSource(lead, filterVal);
      }

      if (field === "Added" || field === "Added On") {
        const dt = dateLabel(lead.createdAt);
        const fullDate = lead.createdAt
          ? new Date(lead.createdAt).toLocaleDateString("en-IN")
          : "";
        return matchesTerms(`${dt} ${fullDate}`);
      }

      return matchesTerms(valueFor(lead, field) || lead.data?.[field] || "");
    },
    [localTimeFor],
  );

  // Intentional: Manual memoization avoids re-filtering up to 1,000 lead rows and re-parsing contact details on unrelated re-renders.
  const filteredLeads = useMemo(() => {
    let list = result.leads;
    if (filters.source) {
      list = list.filter((lead) => leadMatchesSource(lead, filters.source));
    }
    const activeEntries = Object.entries(columnFilters).filter(
      ([, val]) => val && String(val).trim(),
    );
    if (!activeEntries.length) return list;

    return list.filter((lead) =>
      activeEntries.every(([field, filterVal]) =>
        matchesColumnFilter(lead, field, filterVal),
      ),
    );
  }, [result.leads, filters.source, columnFilters, matchesColumnFilter]);

  const getFilterPlaceholder = (field) => {
    if (field === "Full Name") return "Filter name...";
    if (field === "Quick Contact") return "Filter contact...";
    if (field === "Status") return "Filter status...";
    if (field === "Company Name" || field === "Company") return "Filter company...";
    if (field === "City") return "Filter city...";
    if (field === "Local Time & Date") return "Filter time/zone...";
    if (field === "Lead ID") return "Filter ID...";
    if (field === "Source") return "Filter source...";
    if (field === "Added" || field === "Added On") return "Filter date...";
    return `Filter ${columnLabel(field).toLowerCase()}...`;
  };

  const pagination = result?.pagination || {};
  const total = pagination.total ?? result?.total ?? 0;
  const totalPages = pagination.totalPages ?? Math.max(1, Math.ceil(total / limit));
  const hasPreviousPage = pagination.hasPreviousPage !== undefined ? pagination.hasPreviousPage : page > 1;
  const hasNextPage = pagination.hasNextPage !== undefined ? pagination.hasNextPage : page < totalPages;
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter(
    (number) => number >= 1 && number <= totalPages,
  );
  return (
    <section className="total-leads-page p-[34px_28px] max-[1200px]:p-[22px] max-[760px]:p-[18px_14px] min-h-[calc(100vh-78px)] bg-gradient-to-br from-[#f8fbff] to-[#edf6ff] dark:from-[#071624] dark:to-[#0b1b2c] bg-[#f8fbff] dark:bg-[#071624] text-[#0f2854] dark:text-[#dceafb] font-sans">
      <header className="tl-page-header flex items-center gap-[22px] max-[760px]:gap-3 mb-7 max-[760px]:mb-[18px] px-0.5 max-[760px]:px-0 flex-wrap">
        <span className="tl-page-icon grid place-items-center w-[76px] h-[76px] max-[760px]:w-[54px] max-[760px]:h-[54px] rounded-[20px] max-[760px]:rounded-[16px] bg-[#e3efff] dark:bg-[#133651] text-[#147bff] dark:text-[#38bdf8] shrink-0 border border-[#d2e4fb] dark:border-[#214b6f] shadow-[0_4px_16px_rgba(20,123,255,0.12)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
          <UsersRound className="w-[30px] h-[30px] max-[760px]:w-7 max-[760px]:h-7" />
        </span>
        <div className="tl-page-copy flex-1 min-w-0">
          <div className="flex items-center gap-3.5 flex-wrap">
            <h1 className="m-0 text-[34px] max-[1250px]:text-[32px] max-[1200px]:text-[28px] max-[760px]:text-[26px] font-[750] text-[#080f38] dark:text-[#f8fafc] tracking-[-0.8px] leading-tight">
              Total Leads
            </h1>
            <span className="tl-count inline-flex items-center px-3.5 py-2 max-[760px]:px-2.5 max-[760px]:py-[7px] rounded-[22px] text-[13px] max-[760px]:text-[12px] font-semibold bg-[#dceaff] dark:bg-[#133651] text-[#215eb7] dark:text-[#38bdf8] border border-[#bed8fb] dark:border-[#204a70]">
              {activeColFilterCount > 0
                ? `${filteredLeads.length} of ${result.total} ${result.total === 1 ? "lead" : "leads"}`
                : `${result.total} ${result.total === 1 ? "lead" : "leads"}`}
            </span>
          </div>
          <p className="mt-[7px] mb-0 text-[14px] max-[760px]:text-[12px] text-[#7188ad] dark:text-[#94acca]">
            All your leads, organized in one place.
          </p>
        </div>
        <div className="tl-page-header-actions flex items-center gap-[11px] max-[760px]:w-full max-[760px]:gap-2.5 flex-wrap">
          <button
            type="button"
            className="tl-header-auto-btn inline-flex items-center justify-center gap-2 min-h-12 max-[760px]:min-h-[42px] px-4 py-2.5 max-[760px]:py-2 max-[760px]:flex-1 rounded-[10px] bg-white dark:bg-[#142c40] border border-[#d7e4f5] dark:border-[#2c4861] text-[#2b527c] dark:text-[#bad7f5] text-[13px] font-medium cursor-pointer transition-all duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#1c3a54] hover:border-[#9bc3fa] dark:hover:border-[#3b6288] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px] disabled:opacity-45 disabled:cursor-default"
            title="Auto-extract and create leads from text, notes or URLs"
            onClick={() => onNavigate?.("/crm/auto-leads")}
          >
            <Sparkles size={17} />
            Auto Lead
          </button>
          <button
            type="button"
            className="tl-primary tl-header-add inline-flex items-center justify-center gap-2 min-h-[50px] max-[760px]:min-h-[42px] px-[23px] py-3 max-[760px]:px-4 max-[760px]:py-2 max-[760px]:flex-1 rounded-[11px] bg-[#086aff] dark:bg-[#147bfa] border border-[#086aff] dark:border-[#147bfa] text-white text-[15px] max-[760px]:text-[14px] font-medium cursor-pointer shadow-[0_6px_15px_rgba(8,106,255,0.18)] transition-all duration-150 hover:bg-[#0867df] dark:hover:bg-[#0d70f0] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px] disabled:opacity-45 disabled:cursor-default"
            onClick={() => {
              try {
                sessionStorage.removeItem("hcj-edit-lead-id");
                sessionStorage.removeItem("hcj-auto-modal-open");
              } catch {}
              onNavigate("/crm/lead-form");
            }}
          >
            <Plus size={22} />
            Add Lead
          </button>
        </div>
      </header>
      <div className="tl-filter-card p-[18px] max-[760px]:p-3 mb-[18px] bg-white/93 dark:bg-[#142c40] border border-[#edf3fc] dark:border-[#2c4861] rounded-[18px] shadow-sm dark:shadow-[0_4px_18px_rgba(0,0,0,0.22)] backdrop-blur-sm">
        <div className="tl-toolbar flex items-center gap-2.5 max-[1500px]:flex-wrap m-0">
          <label className="tl-search flex items-center gap-[13px] h-12 min-w-[210px] flex-[2_1_340px] max-[1500px]:flex-[1_1_100%] px-[15px] border border-[#dbe5f5] dark:border-[#2c4861] rounded-[10px] bg-[#fafcff] dark:bg-[#17354d] text-[#6983a5] dark:text-[#bad7f5] transition-all duration-150 focus-within:border-[#5c9bf5] dark:focus-within:border-[#3b82f6] focus-within:ring-[3px] focus-within:ring-[#147bff]/10 dark:focus-within:ring-[#3b82f6]/20">
            <Search size={21} className="shrink-0" />
            <input
              aria-label="Search leads"
              placeholder="Search by name, email, phone or company..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full min-w-0 border-0 outline-none bg-transparent text-[#47638f] dark:text-[#e4efff] text-[14px] placeholder-[#879bb6] dark:placeholder-[#728dae] focus:outline-none"
            />
          </label>
          <div className="tl-date-filter-group flex items-center gap-2 shrink-0 max-[760px]:flex-wrap">
            <UniversalDropdown
              className={`${FILTER_DROPDOWN_BASE} tl-date-dropdown min-w-[145px] max-w-[175px] max-[760px]:max-w-none ${period !== "all" ? `has-value ${FILTER_DROPDOWN_ACTIVE}` : ""}`}
              icon={Calendar}
              showIcon={true}
              value={period}
              options={[
                { value: "all", label: "All Dates" },
                { value: "today", label: "Today" },
                { value: "yesterday", label: "Yesterday" },
                { value: "week", label: "This Week" },
                { value: "month", label: "This Month" },
                {
                  value: "custom",
                  label: customDate
                    ? new Date(customDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "Specific Date...",
                },
              ]}
              onChange={(val) => {
                setPeriod(val);
                setPage(1);
              }}
              ariaLabel="Filter leads by date"
            />
            {period === "custom" && (
              <div className="tl-custom-date-wrap relative flex items-center animate-[tlDateSlide_0.2s_ease]">
                <input
                  type="date"
                  className="tl-custom-date-input h-12 pl-3 pr-8 rounded-[10px] border border-[#dbe5f5] dark:border-[#2c4861] bg-white dark:bg-[#17354d] text-[#1e3a5f] dark:text-[#e4efff] text-[13px] font-medium font-inherit outline-none shadow-[0_1px_3px_rgba(15,40,84,0.04)] dark:shadow-none transition-all duration-200 focus:border-[#076bff] dark:focus:border-[#3b82f6] focus:ring-[3px] focus:ring-[#076bff]/12 dark:focus:ring-[#3b82f6]/25 dark:[color-scheme:dark]"
                  value={customDate}
                  onChange={(e) => {
                    setCustomDate(e.target.value);
                    setPage(1);
                  }}
                  title="Choose a specific date"
                />
                {customDate && (
                  <button
                    type="button"
                    className="tl-date-clear-btn absolute right-2 w-[22px] h-[22px] rounded-full border-0 bg-[#f1f5f9] dark:bg-[#234563] text-[#64748b] dark:text-[#9cb3cb] flex items-center justify-center cursor-pointer p-0 transition-all duration-150 hover:bg-[#e2e8f0] dark:hover:bg-[#2c5377] hover:text-[#0f172a] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                    title="Clear date"
                    onClick={() => {
                      setCustomDate("");
                      setPeriod("all");
                      setPage(1);
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
          {[
            {
              key: "company",
              label: "Company",
              options: facets.companies,
              Icon: Building2,
              widthClass: "min-w-[145px] max-w-[190px]",
            },
            {
              key: "city",
              label: "City",
              options: facets.cities,
              Icon: MapPin,
              widthClass: "min-w-[130px] max-w-[170px]",
            },
            {
              key: "source",
              label: "Source",
              options: [
                ...ALL_SOURCE_PLATFORMS,
                ...(facets.sources || []),
              ],
              Icon: LocateFixed,
              widthClass: "min-w-[145px] max-w-[195px]",
            },
          ].map(({ key, label, options, Icon, widthClass }) => {
            const hasFilter = Boolean(filters[key]);
            const allLabel = `All ${key === "company" ? "Companies" : key === "city" ? "Cities" : "Sources"}`;
            const uniqueOptions =
              key === "source"
                ? Array.from(
                    new Set([
                      ...ALL_SOURCE_PLATFORMS,
                      ...(facets.sources || [])
                        .map((s) => (typeof s === "string" ? s.trim() : ""))
                        .filter(Boolean),
                    ]),
                  )
                : Array.from(
                    (options || [])
                      .reduce((map, item) => {
                        const val = typeof item === "string" ? item.trim() : "";
                        if (!val) return map;
                        const lower = val.toLowerCase();
                        if (!map.has(lower)) {
                          map.set(lower, val);
                        } else if (
                          val[0] === val[0].toUpperCase() &&
                          map.get(lower)[0] !== map.get(lower)[0].toUpperCase()
                        ) {
                          map.set(lower, val);
                        }
                        return map;
                      }, new Map())
                      .values(),
                  ).sort((a, b) => a.localeCompare(b));
            const facetOptions = [
              { value: "", label: allLabel },
              ...uniqueOptions.map((val) => ({ value: val, label: val })),
            ];
            return (
              <UniversalDropdown
                key={key}
                className={`${FILTER_DROPDOWN_BASE} tl-${key}-dropdown ${widthClass} ${hasFilter ? `has-value ${FILTER_DROPDOWN_ACTIVE}` : ""}`}
                icon={Icon}
                showIcon={true}
                placeholder={label}
                value={filters[key]}
                options={facetOptions}
                onChange={(val) => {
                  setFilters((current) => ({
                    ...current,
                    [key]: val,
                  }));
                  setPage(1);
                }}
                ariaLabel={"Filter by " + label.toLowerCase()}
              />
            );
          })}
          <button
            type="button"
            className={`tl-toolbar-filter-toggle inline-flex items-center gap-[7px] px-3.5 h-[47px] rounded-lg text-[13px] font-semibold cursor-pointer transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px] border ${showColumnFilters ? "active bg-[#eef6ff] dark:bg-[#1c2e4a] border-[#79aef7] dark:border-[#3b82f6] text-[#1066de] dark:text-[#60a5fa]" : "bg-white dark:bg-[#172233] border-[#d9e5f5] dark:border-[#293a52] text-[#355575] dark:text-[#bcd0e8] hover:bg-[#f0f6ff] dark:hover:bg-[#1e2c42] hover:border-[#a9cdfc] dark:hover:border-[#3b82f6]"}`}
            title={showColumnFilters ? "Hide table column filter row" : "Show table column filter row"}
            onClick={() => setShowColumnFilters((prev) => !prev)}
          >
            <Filter size={15} />
            <span>Filter Row</span>
            {activeColFilterCount > 0 && (
              <span className="tl-toolbar-filter-count inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[10px] bg-[#147aff] text-white text-[10.5px] font-bold">
                {activeColFilterCount}
              </span>
            )}
          </button>
          {(Boolean(query.trim()) ||
            period !== "all" ||
            Boolean(customDate) ||
            Boolean(filters.company) ||
            Boolean(filters.city) ||
            Boolean(filters.source) ||
            activeColFilterCount > 0) && (
            <button
              type="button"
              className="tl-reset-filters-btn inline-flex items-center gap-1.5 h-12 px-3.5 rounded-[10px] border border-dashed border-[#c4d7f0] dark:border-[#5c3543] bg-[#f7faff] dark:bg-[#25202e] text-[#e11d48] dark:text-[#f87171] text-[13px] font-[550] cursor-pointer transition-all duration-150 whitespace-nowrap shrink-0 hover:border-[#e11d48] dark:hover:border-[#ef4444] hover:bg-[#fff1f2] dark:hover:bg-[#38212a] hover:text-[#be123c] dark:hover:text-[#fca5a5] hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px]"
              title="Reset all filters and search"
              onClick={() => {
                setQuery("");
                setSearch("");
                setPeriod("all");
                setCustomDate("");
                setFilters({ company: "", city: "", source: "" });
                setColumnFilters({});
                setPage(1);
              }}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
          <div className="tl-page-actions flex items-center gap-2.5 max-[1500px]:ml-auto max-[760px]:w-full max-[760px]:ml-0">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(event) => {
                readImport(event.target.files[0]);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 h-12 px-[15px] py-2.5 max-[760px]:flex-1 max-[760px]:text-[12px] max-[760px]:p-2.5 rounded-[10px] border border-[#a9c7ff] dark:border-[#2c4861] bg-white dark:bg-[#18364f] text-[#0d70f0] dark:text-[#bad7f5] text-[13px] font-medium cursor-pointer transition-all duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#204566] hover:border-[#9bc3fa] dark:hover:border-[#3f688e] hover:text-[#085ad4] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px]"
            >
              <FileDown size={18} /> Import
            </button>
            <button
              type="button"
              disabled={exporting || loading}
              onClick={exportRows}
              className="inline-flex items-center justify-center gap-2 h-12 px-[15px] py-2.5 max-[760px]:flex-1 max-[760px]:text-[12px] max-[760px]:p-2.5 rounded-[10px] border border-[#a9c7ff] dark:border-[#2c4861] bg-white dark:bg-[#18364f] text-[#0d70f0] dark:text-[#bad7f5] text-[13px] font-medium cursor-pointer transition-all duration-150 hover:bg-[#f0f6ff] dark:hover:bg-[#204566] hover:border-[#9bc3fa] dark:hover:border-[#3f688e] hover:text-[#085ad4] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[3px] disabled:opacity-45 disabled:cursor-default"
            >
              <FileUp size={18} /> {exporting ? "Exporting…" : "Export"}
            </button>
          </div>
        </div>
      </div>
<div className="tl-card border border-[#edf3fc] dark:border-[#2c4861] rounded-[18px] p-[18px_18px_0] max-[760px]:p-[12px_12px_0] bg-white/94 dark:bg-[#142c40] shadow-none">
        {selected.size > 0 && (
          <div className="tl-table-hint flex justify-between items-center p-0 min-h-0 mb-2 text-[11px] text-[#8196b4] dark:text-[#93b2d7]">
            <span>{selected.size} leads selected · Export selected leads</span>
          </div>
        )}
        {error ? (
          <div className="tl-empty text-center p-[45px_20px] text-[14px] text-[#8da0b8] dark:text-[#7f99b8]" role="alert">
            <span className="font-semibold text-rose-600 dark:text-rose-400 block mb-1">
              {isUnauthorized ? "Session Expired" : "Error Loading Leads"}
            </span>
            <p className="m-0 mb-3 text-[13px]">{error}</p>
            {isUnauthorized ? (
              <button
                type="button"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#076bff] text-white text-[13px] font-semibold hover:bg-[#055ad4] transition-colors cursor-pointer"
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
                className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-[#d7e4f5] dark:border-[#35516f] bg-white dark:bg-[#18364f] text-[#2b527c] dark:text-[#bad7f5] text-[13px] font-medium hover:bg-[#f0f6ff] dark:hover:bg-[#1f4260] hover:border-[#9bc3fa] dark:hover:border-[#426789] transition-colors focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2 cursor-pointer"
                onClick={() => setRevision((value) => value + 1)}
              >
                Try again
              </button>
            )}
          </div>
        ) : (
          <div className="tl-table-scroll overflow-auto border border-[#e1eafb] dark:border-[#2a455e] rounded-xl [scrollbar-width:thin] [scrollbar-color:#bdcfe5_transparent] dark:[scrollbar-color:#3b5c7d_transparent]">
            <table className="w-full border-collapse text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-[#e3ecf7] dark:border-[#34516d]">
                  <th className="tl-select-cell w-[45px] max-w-[45px] min-w-[45px] pl-[17px] pr-[9px] h-[52px] bg-gradient-to-r from-[#f2f7ff] to-[#f5f8fe] dark:bg-[#1c3953] dark:from-[#1c3953] dark:to-[#1c3953] border-b border-[#e3ecf7] dark:border-[#34516d] align-middle">
                    <input
                      type="checkbox"
                      aria-label="Select all leads on this page"
                      checked={
                        filteredLeads.length > 0 &&
                        filteredLeads.every((lead) => selected.has(lead._id))
                      }
                      onChange={(event) =>
                        setSelected(
                          new Set(
                            event.target.checked
                              ? filteredLeads.map((lead) => lead._id)
                              : [],
                          ),
                        )
                      }
                      className="w-[17px] h-[17px] accent-[#147aff] dark:accent-[#0866ff] cursor-pointer align-middle rounded dark:[color-scheme:dark]"
                    />
                  </th>
                  {displayedColumns.map((field, colIndex) => {
                    const isBeingDragged = draggedColIndex === colIndex;
                    const isDropTarget = dragOverColIndex === colIndex;
                    const dropIndicatorClass = isDropTarget
                      ? dragPlacement === "before"
                        ? "relative after:content-[''] after:absolute after:top-0 after:bottom-0 after:left-0 after:w-[3px] after:bg-[#0866ff] after:z-30 bg-[#0866ff]/10 dark:bg-[#3b82f6]/20"
                        : "relative after:content-[''] after:absolute after:top-0 after:bottom-0 after:right-0 after:w-[3px] after:bg-[#0866ff] after:z-30 bg-[#0866ff]/10 dark:bg-[#3b82f6]/20"
                      : "";
                    const dragOpacityClass = isBeingDragged ? "opacity-35 bg-[#0866ff]/15 cursor-grabbing" : "";

                    const dragProps = {
                      draggable: true,
                      onDragStart: (e) => handleColDragStart(e, colIndex, field),
                      onDragOver: (e) => handleColDragOver(e, colIndex),
                      onDragLeave: handleColDragLeave,
                      onDrop: (e) => handleColDrop(e, colIndex),
                      onDragEnd: handleColDragEnd,
                      title: `Drag & drop to reorder "${columnLabel(field)}" column`,
                    };

                    if (field === "Quick Contact") {
                      return (
                        <th
                          key={field}
                          {...dragProps}
                          className={`tl-contact-th ${getColWidthClass(field)} text-center px-2 h-[52px] bg-gradient-to-r from-[#f2f7ff] to-[#f5f8fe] dark:bg-[#1c3953] dark:from-[#1c3953] dark:to-[#1c3953] border-b border-[#e3ecf7] dark:border-[#34516d] align-middle select-none cursor-grab active:cursor-grabbing transition-all group/colth ${dropIndicatorClass} ${dragOpacityClass}`}
                        >
                          <span className="tl-contact-title inline-flex items-center justify-center gap-1.5 w-full text-[11px] uppercase tracking-[0.2px] font-bold text-[#5c76a0] dark:text-[#bcd5f1] whitespace-nowrap">
                            <span className="inline-flex items-center text-[#8ba3c7] opacity-60 group-hover/colth:opacity-100 transition-opacity shrink-0 cursor-grab active:cursor-grabbing" title="Drag to reorder column">
                              <GripVertical size={13} />
                            </span>
                            <span>{columnLabel(field)}</span>
                          </span>
                        </th>
                      );
                    }

                    if (field === "Local Time & Date") {
                      return (
                        <th
                          key={field}
                          {...dragProps}
                          className={`tl-local-time-header ${getColWidthClass(field)} text-left h-[52px] bg-gradient-to-r from-[#f2f7ff] to-[#f5f8fe] dark:bg-[#1c3953] dark:from-[#1c3953] dark:to-[#1c3953] border-b border-[#e3ecf7] dark:border-[#34516d] align-middle select-none cursor-grab active:cursor-grabbing transition-all group/colth ${dropIndicatorClass} ${dragOpacityClass}`}
                        >
                          <span className="tl-local-time-heading inline-flex items-center gap-1.5 px-[13px] text-xs font-bold uppercase tracking-[0.2px] text-[#5c76a0] dark:text-[#bcd5f1] whitespace-nowrap">
                            <span className="inline-flex items-center text-[#8ba3c7] opacity-60 group-hover/colth:opacity-100 transition-opacity shrink-0 cursor-grab active:cursor-grabbing" title="Drag to reorder column">
                              <GripVertical size={13} />
                            </span>
                            <span>Local Time &amp; Date</span>
                          </span>
                        </th>
                      );
                    }

                    return (
                      <th
                        key={field}
                        {...dragProps}
                        className={`${getColWidthClass(field)} h-[52px] bg-gradient-to-r from-[#f2f7ff] to-[#f5f8fe] dark:bg-[#1c3953] dark:from-[#1c3953] dark:to-[#1c3953] border-b border-[#e3ecf7] dark:border-[#34516d] p-0 align-middle select-none cursor-grab active:cursor-grabbing transition-all group/colth ${dropIndicatorClass} ${dragOpacityClass}`}
                      >
                        <button
                          type="button"
                          draggable={true}
                          onDragStart={(e) => {
                            e.stopPropagation();
                            handleColDragStart(e, colIndex, field);
                          }}
                          onDragOver={(e) => handleColDragOver(e, colIndex)}
                          onDrop={(e) => handleColDrop(e, colIndex)}
                          onDragEnd={handleColDragEnd}
                          className="w-full min-h-[52px] px-3 py-3 gap-1.5 inline-flex items-center justify-start border-0 bg-transparent text-[#5c76a0] dark:text-[#bcd5f1] text-[11px] font-bold uppercase tracking-[0.2px] cursor-grab active:cursor-grabbing transition-colors duration-150 hover:bg-[#0866ff]/5 dark:hover:bg-white/5 hover:text-[#102443] dark:hover:text-[#e4efff] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-[-2px] whitespace-nowrap"
                          onClick={() => {
                            if (isDraggingColRef.current) return;
                            setSort({
                              field,
                              direction:
                                sort.field === field && sort.direction === "asc"
                                  ? "desc"
                                  : "asc",
                            });
                            setPage(1);
                          }}
                        >
                          <span className="inline-flex items-center text-[#8ba3c7] opacity-60 group-hover/colth:opacity-100 transition-opacity shrink-0 cursor-grab active:cursor-grabbing" title="Drag to reorder column">
                            <GripVertical size={13} />
                          </span>
                          <span>{columnLabel(field)}</span>
                          {sort.field === field ? (
                            sort.direction === "asc" ? (
                              <ArrowUp size={13} className="text-[#87a1bf] dark:text-[#7da5ce] shrink-0" />
                            ) : (
                              <ArrowDown size={13} className="text-[#87a1bf] dark:text-[#7da5ce] shrink-0" />
                            )
                          ) : (
                            <ArrowUpDown size={13} className="text-[#87a1bf] dark:text-[#7da5ce] shrink-0" />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th className="tl-actions-header w-24 min-w-[96px] text-center h-[52px] bg-gradient-to-r from-[#f2f7ff] to-[#f5f8fe] dark:bg-[#1c3953] dark:from-[#1c3953] dark:to-[#1c3953] border-b border-[#e3ecf7] dark:border-[#34516d] align-middle">
                    <span className="tl-action-title inline-block px-[18px] text-[13px] font-[550] text-[#48668e] dark:text-[#bcd5f1]">
                      Actions
                    </span>
                  </th>
                </tr>
                {showColumnFilters && (
                  <tr className="tl-column-filter-row bg-[#f8fbff] dark:bg-[#1a2538] border-b border-[#dce9f8] dark:border-[#283750]">
                    <th className="tl-select-cell tl-col-filter-th w-[45px] pl-[17px] pr-[9px] h-auto p-[6px_8px_8px] bg-[#f7faff] dark:bg-[#1a2538] font-medium border-b border-[#dce9f8] dark:border-[#283750] align-middle">
                      <span className="tl-col-filter-badge flex items-center justify-center w-[22px] h-[22px] rounded-md bg-[#e2edff] dark:bg-[#243552] text-[#1a73e8] dark:text-[#60a5fa] mx-auto" title="Column Filters Active">
                        <Filter size={12} />
                      </span>
                    </th>
                    {displayedColumns.map((field) => (
                      <th
                        key={`col-filter-${field}`}
                        className={`tl-col-filter-th ${getColWidthClass(field)} h-auto p-[6px_8px_8px] bg-[#f7faff] dark:bg-[#1a2538] font-medium border-b border-[#dce9f8] dark:border-[#283750] align-middle`}
                      >
                        <div className="tl-col-filter-input-wrap relative flex items-center w-full min-w-[110px]">
                          <Search size={12} className="tl-col-filter-search-icon absolute left-2 text-[#9cb0ca] pointer-events-none" />
                          <input
                            type="text"
                            className="tl-col-filter-input w-full h-[31px] pl-[25px] pr-6 bg-white dark:bg-[#141e2e] border border-[#d4e2f2] dark:border-[#2e3e56] rounded-md text-[11.5px] text-[#19335a] dark:text-[#e2ecf8] placeholder-[#9cb0ca] dark:placeholder-[#627999] placeholder:text-[11px] placeholder:font-normal outline-none shadow-[0_1px_2px_rgba(20,50,90,0.04)] dark:shadow-none transition-all duration-150 focus:border-[#1a73e8] dark:focus:border-[#3b82f6] focus:ring-[2.5px] focus:ring-[#1a73e8]/20 dark:focus:ring-[#3b82f6]/25 dark:focus:bg-[#162235]"
                            placeholder={getFilterPlaceholder(field)}
                            value={columnFilters[field] || ""}
                            onChange={(e) =>
                              handleColumnFilterChange(field, e.target.value)
                            }
                            list={
                              field === "Status"
                                ? "tl-status-filter-options"
                                : field === "Company Name" || field === "Company"
                                  ? "tl-company-filter-options"
                                  : field === "City"
                                    ? "tl-city-filter-options"
                                    : undefined
                            }
                            aria-label={`Filter by ${columnLabel(field)}`}
                          />
                          {Boolean(columnFilters[field]) && (
                            <button
                              type="button"
                              className="tl-col-filter-clear-btn absolute right-[5px] flex items-center justify-center w-[18px] h-[18px] min-h-[18px] p-0 border-0 bg-transparent text-[#8fa5c2] rounded-full cursor-pointer transition-colors duration-150 hover:bg-[#fee2e2] dark:hover:bg-[#ef4444]/20 hover:text-[#ef4444] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                              title={`Clear ${columnLabel(field)} filter`}
                              onClick={() => handleColumnFilterChange(field, "")}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="tl-actions-header tl-col-filter-th tl-col-filter-actions-th w-24 min-w-[96px] text-center h-auto p-[6px_8px_8px] bg-[#f7faff] dark:bg-[#1a2538] font-medium border-b border-[#dce9f8] dark:border-[#283750] align-middle">
                      {activeColFilterCount > 0 ? (
                        <button
                          type="button"
                          className="tl-col-filter-clear-all-btn inline-flex items-center justify-center gap-1 h-[27px] min-h-[27px] px-2.25 py-0 text-[11px] font-semibold rounded-md bg-[#fee2e2] dark:bg-[#dc2626]/20 text-[#dc2626] dark:text-[#f87171] border border-[#fecaca] dark:border-[#dc2626]/40 cursor-pointer transition-all duration-150 whitespace-nowrap hover:bg-[#fecaca] dark:hover:bg-[#dc2626]/30 hover:border-[#fca5a5] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                          title="Clear all column filters"
                          onClick={() => setColumnFilters({})}
                        >
                          <RotateCcw size={12} />
                          <span>Clear</span>
                        </button>
                      ) : (
                        <span className="tl-col-filter-empty-label text-[11px] text-[#a4b7ce] dark:text-[#627999] font-medium">
                          Filter
                        </span>
                      )}
                    </th>
                  </tr>
                )}
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={displayedColumns.length + 2}
                      className="tl-empty text-center p-[45px_20px] text-[14px] text-[#8da0b8] dark:text-[#7f99b8]"
                    >
                      Loading leads…
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead, index) => {
                    const leadStatus = valueFor(lead, "Status");
                    const isConverted = /converted/i.test(leadStatus);
                    return (
                      <tr
                        key={lead._id}
                        className={`transition-colors duration-150 border-b border-[#e5edf9] dark:border-[#2c4861] last:border-b-0 hover:bg-[#eef6ff] dark:hover:bg-[#1d3d58] ${
                          selected.has(lead._id)
                            ? "tl-selected bg-[#eef6ff] dark:bg-[#1d3d58]"
                            : ""
                        }`}
                      >
                        <td className="tl-select-cell w-[45px] max-w-[45px] min-w-[45px] pl-[17px] pr-[9px] py-4 align-middle border-b border-[#e5edf9] dark:border-[#2c4861] [tr:last-child_&]:border-b-0">
                          <input
                            type="checkbox"
                            className="w-[17px] h-[17px] accent-[#147aff] dark:accent-[#0866ff] cursor-pointer align-middle rounded dark:[color-scheme:dark]"
                            aria-label={`Select ${lead.data?.["Full Name"] || lead.leadId}`}
                            checked={selected.has(lead._id)}
                            onChange={() =>
                              setSelected((current) => {
                                const next = new Set(current);
                                if (next.has(lead._id)) next.delete(lead._id);
                                else next.add(lead._id);
                                return next;
                              })
                            }
                          />
                        </td>
                        {displayedColumns.map((field) => (
                          <td
                            key={field}
                            className={`px-[13px] py-3.5 text-[14px] text-[#102952] dark:text-[#c4d9ef] border-b border-[#e5edf9] dark:border-[#2c4861] [tr:last-child_&]:border-b-0 align-middle whitespace-nowrap ${getColWidthClass(
                              field,
                            )} ${
                              field === "Quick Contact"
                                ? "tl-contact-cell !p-[10px_8px]"
                                : field === "Added" || field === "Added On"
                                  ? "tl-date text-[12px] text-[#7189af] dark:text-[#8ba3c7]"
                                  : ""
                            }`}
                          >
                            {field === "Quick Contact" ? (
                              <QuickContactCell
                                lead={lead}
                                isSelected={selected.has(lead._id)}
                              />
                            ) : field === "Local Time & Date" ? (
                              (() => {
                                const local = localTimeFor(lead);

                                return (
                                  <span
                                    className="tl-local-time flex flex-col gap-0.5 whitespace-nowrap"
                                    title={
                                      getLeadTimeZone(lead)
                                        ? `${local.date ? `${local.date} · ` : ""}${local.time} (${getLeadTimeZone(lead)})`
                                        : "No time zone saved for this lead"
                                    }
                                  >
                                    <strong className="text-[#12335e] dark:text-[#d9eaff] text-[13.5px] font-bold leading-[1.25]">
                                      {local.time}
                                    </strong>
                                    {local.date && (
                                      <span className="tl-local-date text-[#3b587d] dark:text-[#9cbddf] text-[12px] font-semibold leading-[1.2]">
                                        {local.date}
                                      </span>
                                    )}
                                    <small className="text-[#7890b2] dark:text-[#9eb5d0] text-[11px] leading-[1.2]">
                                      {local.zone}
                                    </small>
                                  </span>
                                );
                              })()
                            ) : field === "Lead ID" ? (
                              <span
                                className="tl-id flex items-center gap-[5px] max-w-[170px] text-[12px] [font-variant-numeric:tabular-nums] text-[#7b93b4] dark:text-[#8ea9cb]"
                                title={lead.leadId}
                              >
                                <span>{shortId(lead.leadId)}</span>
                                <button
                                  type="button"
                                  className="p-0 border-0 bg-transparent min-h-[20px] text-[#8ca3c0] dark:text-[#7896ba] cursor-pointer hover:text-[#0866ff] dark:hover:text-[#60a5fa] transition-colors focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1 rounded"
                                  aria-label="Copy full Lead ID"
                                  onClick={() => copy(lead.leadId)}
                                >
                                  <Copy size={15} />
                                </button>
                              </span>
                            ) : field === "Full Name" ? (
                              <button
                                type="button"
                                className="tl-person flex items-center justify-start gap-[10px] p-0 border-0 bg-transparent min-h-[35px] max-w-full text-left text-[14px] text-[#102952] dark:text-[#e4efff] font-[450] cursor-pointer hover:text-[#0866ff] dark:hover:text-[#60a5fa] transition-colors focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2 rounded group overflow-hidden"
                                onClick={() => openLead(lead)}
                              >
                                <span
                                  className={`tl-avatar tl-tone-${index % 4} grid place-items-center w-9 h-9 shrink-0 rounded-full text-[12.5px] font-semibold ${
                                    AVATAR_TONE_CLASSES[index % 4]
                                  }`}
                                >
                                  {(valueFor(lead, field) || "?")
                                    .split(/\s+/)
                                    .filter(Boolean)
                                    .map((part) => part[0])
                                    .slice(0, 2)
                                    .join("")}
                                </span>
                                <div className="flex flex-col items-start gap-0.5 min-w-0 max-w-[170px] overflow-hidden">
                                  <div className="flex items-center gap-1.5 max-w-full">
                                    <span
                                      className="tl-person-name font-medium text-[13.5px] text-[#102952] dark:text-[#e4efff] truncate max-w-[140px] block group-hover:underline"
                                      title={valueFor(lead, field)}
                                    >
                                      {valueFor(lead, field) || "Unnamed lead"}
                                    </span>
                                    <LeadSourceLogo lead={lead} size="sm" />
                                    {isConverted && (
                                      <span
                                        className="tl-converted-tick inline-flex items-center justify-center shrink-0 ml-1 align-middle animate-[tlTickPop_0.22s_cubic-bezier(0.175,0.885,0.32,1.275)] [&_svg]:block [&_svg]:drop-shadow-[0_1px_2px_rgba(24,119,242,0.35)]"
                                        title="Converted Lead"
                                        aria-label="Converted Lead"
                                      >
                                        <svg
                                          viewBox="0 0 16 16"
                                          width="14"
                                          height="14"
                                          fill="none"
                                          xmlns="http://www.w3.org/2000/svg"
                                        >
                                          <circle cx="8" cy="8" r="8" fill="#1877F2" />
                                          <path
                                            d="M4.5 8.2L6.8 10.5L11.5 5.8"
                                            stroke="#ffffff"
                                            strokeWidth="1.9"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      </span>
                                    )}
                                  </div>
                                  {(() => {
                                    const count = Object.keys(getComprehensiveLeadAttributes(lead) || {}).length;
                                    if (count >= 5) {
                                      return (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0876ff] dark:text-[#60a5fa] bg-[#edf5ff] dark:bg-[#1a3858] px-1.5 py-0.5 rounded-full border border-[#d0e4ff] dark:border-[#2a4e75] max-w-full truncate">
                                          <Sparkles size={9} className="shrink-0" />
                                          <span>{count} Attributes</span>
                                        </span>
                                      );
                                    }
                                    return null;
                                  })()}
                                </div>
                              </button>
                            ) : field === "Quick Contact" ? (
                              <QuickContactCell lead={lead} />
                            ) : field === "Email" && valueFor(lead, field) ? (
                              <a
                                className="tl-email text-[14px] text-[#0873ff] dark:text-[#60a5fa] no-underline hover:underline transition-colors focus-visible:outline-2 focus-visible:outline-[#3787f8] rounded-sm truncate block max-w-[170px]"
                                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(valueFor(lead, field))}`}
                                target="_blank"
                                rel="noreferrer"
                                title={`Compose in Gmail to ${valueFor(lead, field)}`}
                              >
                                {valueFor(lead, field)}
                              </a>
                            ) : field === "Status" ? (
                              <LeadStatusSelector
                                status={leadStatus}
                                lead={lead}
                                isUpdating={updatingStatusId === lead._id}
                                onStatusChange={(next) =>
                                   updateLeadStatus(lead, next)
                                }
                              />
                            ) : field === "Company" || field === "Company Name" ? (
                              <span
                                className="truncate block max-w-[170px] font-medium"
                                title={valueFor(lead, field)}
                              >
                                {valueFor(lead, field) || "—"}
                              </span>
                            ) : field === "Country" ? (
                              <span
                                className="truncate block max-w-[120px]"
                                title={valueFor(lead, field)}
                              >
                                {valueFor(lead, field) || "—"}
                              </span>
                            ) : field === "Source" && valueFor(lead, field) ? (
                              <span
                                className={`tl-badge ${badgeTone(valueFor(lead, field))} inline-flex items-center gap-[7px] rounded-[10px] px-[11px] py-2 text-[12px] font-medium leading-[1.4] whitespace-nowrap min-w-[65px] before:content-[''] before:w-[7px] before:h-[7px] before:rounded-full before:bg-current ${
                                  BADGE_TONE_CLASSES[badgeTone(valueFor(lead, field))] ||
                                  BADGE_TONE_CLASSES.gray
                                }`}
                              >
                                {valueFor(lead, field)}
                              </span>
                            ) : field === "Added" || field === "Added On" ? (
                              <>
                                <span className="block text-[12px] text-[#7189af] dark:text-[#8ba3c7]">
                                  {dateLabel(lead.createdAt)}
                                </span>
                                <small className="block mt-1.5 text-[12px] text-[#7189af] dark:text-[#8ba3c7]">
                                  {lead.createdAt
                                    ? new Date(
                                        lead.createdAt,
                                      ).toLocaleTimeString("en-IN", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                        hour12: true,
                                      })
                                    : ""}
                                </small>
                              </>
                            ) : (
                              <span
                                className="truncate block max-w-[170px]"
                                title={valueFor(lead, field)}
                              >
                                {valueFor(lead, field) || (
                                  <span className="tl-muted text-[#a3b3c7] dark:text-[#647f9e]">
                                    —
                                  </span>
                                )}
                              </span>
                            )}
                          </td>
                        ))}
                        <td className="tl-actions-cell w-24 min-w-[96px] text-center !p-[10px_12px] border-b border-[#e5edf9] dark:border-[#2c4861] [tr:last-child_&]:border-b-0 align-middle">
                          <div className="tl-actions-group inline-flex items-center justify-center gap-[7px]">
                            <button
                              type="button"
                              className="tl-action-icon-btn tl-btn-view inline-flex items-center justify-center w-8 h-8 min-h-[32px] p-0 rounded-lg border border-[#dbeafe] dark:border-[#2b4c7e] bg-[#eff6ff] dark:bg-[#1e3a5f] text-[#2563eb] dark:text-[#60a5fa] cursor-pointer transition-all duration-200 hover:bg-[#dbeafe] dark:hover:bg-[#254b7c] hover:border-[#bfdbfe] hover:text-[#1d4ed8] dark:hover:text-[#93c5fd] hover:-translate-y-0.5 hover:shadow-[0_3px_8px_rgba(37,99,235,0.15)] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                              title="View details"
                              aria-label={`View ${lead.data?.["Full Name"] || "lead"} details`}
                              onClick={() => openLead(lead)}
                            >
                              <Eye size={16} />
                            </button>
                            <LeadEditDropdown
                              lead={lead}
                              onEditWithForm={(targetLead) =>
                                editLead(targetLead)
                              }
                              onEditWithAutoLead={(targetLead) => {
                                setAutoEditLead(targetLead);
                                setAutoModalOpen(true);
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
                {!loading && !filteredLeads.length && (
                  <tr>
                    <td
                      colSpan={displayedColumns.length + 2}
                      className="tl-empty text-center p-[45px_20px] text-[14px] text-[#8da0b8] dark:text-[#7f99b8]"
                    >
                      <div className="tl-col-filter-no-results flex flex-col items-center justify-center gap-2.5 p-[24px_10px]">
                        <p className="m-0 text-[#647d9d] dark:text-[#8ea9cb] text-[13px]">
                          {activeColFilterCount > 0
                            ? "No leads match the specific column filter criteria."
                            : search ||
                              period !== "all" ||
                              Object.values(filters).some(Boolean)
                              ? "No leads match your filters."
                              : "No leads yet. Add your first lead to get started."}
                        </p>
                        {activeColFilterCount > 0 && (
                          <button
                            type="button"
                            className="tl-col-filter-reset-match-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[32px] rounded-[7px] bg-[#e9f2ff] dark:bg-[#1e3a5f] text-[#126ee2] dark:text-[#60a5fa] border border-[#bad6fd] dark:border-[#2b4c7e] text-[12px] font-medium cursor-pointer transition-all duration-150 hover:bg-[#d4e7ff] dark:hover:bg-[#254b7c] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                            onClick={() => setColumnFilters({})}
                          >
                            <RotateCcw size={13} /> Clear Column Filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <footer className="tl-footer flex items-center justify-between gap-4 flex-wrap py-4 px-0 text-[14px] text-[#7e94b5] dark:text-[#91a8c7]">
          <span>
            {loading
              ? "Loading…"
              : activeColFilterCount > 0
                ? `Showing ${filteredLeads.length} of ${total} ${total === 1 ? "lead" : "leads"} (filtered)`
                : `Showing ${total ? (page - 1) * limit + 1 : 0}–${Math.min(page * limit, total)} of ${total} ${total === 1 ? "lead" : "leads"}`}
          </span>
          <div className="flex items-center gap-5 max-[760px]:gap-3 flex-wrap max-[900px]:w-full max-[900px]:justify-between">
            <div className="tl-footer-rows-wrap flex items-center gap-2.5 text-inherit text-[13px]">
              <span>Rows per page</span>
              <UniversalDropdown
                className="tl-footer-limit-dropdown w-[78px] [&_.universal-dropdown-trigger]:h-[38px] [&_.universal-dropdown-trigger]:min-h-[38px] [&_.universal-dropdown-trigger]:px-2.5 [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:rounded-lg [&_.universal-dropdown-trigger]:border [&_.universal-dropdown-trigger]:border-[#dbe6f4] dark:[&_.universal-dropdown-trigger]:border-[#35516f] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#18364f] dark:[&_.universal-dropdown-trigger]:text-[#bad7f5]"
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
            <nav className="flex items-center gap-1.5 flex-wrap" aria-label="Lead pages">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 h-10 min-h-[40px] px-3 rounded-[10px] border border-[#d7e4f5] dark:border-[#35516f] bg-white dark:bg-[#18364f] text-[#2b527c] dark:text-[#bad7f5] text-[12px] font-medium cursor-pointer transition-colors hover:not-disabled:bg-[#f0f6ff] dark:hover:not-disabled:bg-[#1f4260] hover:not-disabled:border-[#9bc3fa] dark:hover:not-disabled:border-[#426789] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2"
                disabled={!hasPreviousPage || loading}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              {pages.map((number, index) => (
                <span key={number} className="inline-flex items-center gap-1.5">
                  {index > 0 && number - pages[index - 1] > 1 && (
                    <span className="tl-ellipsis px-1 text-[#8b9eb5] dark:text-[#6782a3] text-[12px] select-none">
                      …
                    </span>
                  )}
                  <button
                    type="button"
                    aria-current={page === number ? "page" : undefined}
                    className={`inline-flex items-center justify-center h-10 min-h-[40px] min-w-[37px] px-2.5 rounded-[10px] border text-[12px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                      page === number
                        ? "active bg-[#076bff] dark:bg-[#076bff] text-white dark:text-white border-[#076bff] dark:border-[#076bff] shadow-[0_3px_9px_rgba(7,107,255,0.15)] hover:not-disabled:bg-[#076bff] hover:not-disabled:border-[#076bff]"
                        : "border-[#d7e4f5] dark:border-[#35516f] bg-white dark:bg-[#18364f] text-[#2b527c] dark:text-[#bad7f5] hover:not-disabled:bg-[#f0f6ff] dark:hover:not-disabled:bg-[#1f4260] hover:not-disabled:border-[#9bc3fa] dark:hover:not-disabled:border-[#426789]"
                    }`}
                    disabled={loading}
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </button>
                </span>
              ))}
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 h-10 min-h-[40px] px-3 rounded-[10px] border border-[#d7e4f5] dark:border-[#35516f] bg-white dark:bg-[#18364f] text-[#2b527c] dark:text-[#bad7f5] text-[12px] font-medium cursor-pointer transition-colors hover:not-disabled:bg-[#f0f6ff] dark:hover:not-disabled:bg-[#1f4260] hover:not-disabled:border-[#9bc3fa] dark:hover:not-disabled:border-[#426789] disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2"
                disabled={!hasNextPage || loading}
                onClick={() => setPage(page + 1)}
              >
                Next <ChevronRight size={15} />
              </button>
            </nav>
          </div>
        </footer>
        {/* Datalists for autocomplete in column filter inputs */}
        <datalist id="tl-status-filter-options">
          {STANDARD_STATUSES.map((s) => (
            <option key={s.value} value={s.value} />
          ))}
        </datalist>
        <datalist id="tl-company-filter-options">
          {(facets.companies || []).map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <datalist id="tl-city-filter-options">
          {(facets.cities || []).map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <p className="tl-notice empty:hidden text-[13px] text-[#5884a4] dark:text-[#8cb3d4] min-h-[18px]" role="status">
        {notice}
      </p>
      {detail && (
        <LeadDetailDrawer
          lead={detail}
          onClose={() => setDetail(null)}
          onEdit={(targetLead) => {
            setDetail(null);
            editLead(targetLead);
          }}
          onDelete={(targetLead) => {
            setDetail(null);
            setDeleteConfirm(targetLead);
          }}
          onStatusUpdate={(targetLead, nextStatus) => {
            updateLeadStatus(targetLead, nextStatus);
            setDetail((cur) =>
              cur
                ? {
                    ...cur,
                    status: nextStatus,
                    data: { ...(cur.data || {}), Status: nextStatus },
                  }
                : null,
            );
          }}
          showToast={(msg) => setNotice(msg)}
        />
      )}
      {deleteConfirm && (
        <div
          className="tl-overlay fixed inset-0 z-[100] bg-[#0e254b]/70 backdrop-blur-[3px] flex items-center justify-center p-6 max-[760px]:p-3 overflow-y-auto"
          onClick={() => !deleting && setDeleteConfirm(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Lead Deletion"
            className="tl-dialog tl-delete-dialog w-full max-w-[440px] max-h-[85vh] overflow-y-auto rounded-[15px] border border-[#d9e6f5] dark:border-[#2c4861] bg-white dark:bg-[#142c40] p-6 shadow-[0_20px_70px_rgba(16,47,79,0.3)] dark:shadow-[0_20px_70px_rgba(0,0,0,0.5)] text-[#183052] dark:text-[#dceafb]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="tl-delete-header flex items-start gap-3.5 border-b-0 pb-0">
              <div className="tl-delete-icon-wrap w-[46px] h-[46px] rounded-xl bg-[#fee2e2] dark:bg-[#dc2626]/20 text-[#dc2626] dark:text-[#f87171] grid place-items-center shrink-0">
                <Trash2 size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-[20px] font-bold text-[#0f172a] dark:text-[#f1f5f9] m-0">
                  Delete Lead
                </h2>
                <p className="m-0 mt-1 text-[13px] text-[#64748b] dark:text-[#94a3b8]">
                  Are you sure you want to delete this lead?
                </p>
              </div>
              <button
                disabled={deleting}
                aria-label="Close"
                className="p-1 min-h-[28px] border-0 bg-transparent text-[#7c93b0] dark:text-[#8ea9cb] hover:text-[#102952] dark:hover:text-[#e4efff] cursor-pointer transition-colors rounded disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                onClick={() => setDeleteConfirm(null)}
              >
                <X size={20} />
              </button>
            </header>
            <div className="tl-delete-body my-4 p-[14px_16px] bg-[#f8fafc] dark:bg-[#0f1f2e] border border-[#e2e8f0] dark:border-[#1e3950] rounded-[10px]">
              <p className="tl-delete-lead-name m-0 mb-1.5 text-[14px] text-[#1e293b] dark:text-[#e2e8f0]">
                <strong>
                  {deleteConfirm.data?.["Full Name"] || "Unnamed Lead"}
                </strong>{" "}
                ({deleteConfirm.leadId})
              </p>
              <p className="tl-delete-lead-warn m-0 text-[12.5px] text-[#64748b] dark:text-[#94a3b8] leading-[1.4]">
                This action cannot be undone. All contact numbers, emails, and
                details for this lead will be permanently deleted.
              </p>
            </div>
            <footer className="tl-delete-actions flex items-center justify-end gap-2.5">
              <button
                type="button"
                className="tl-btn-cancel min-h-[38px] px-4 py-2 bg-white dark:bg-[#18364f] border border-[#cbd5e1] dark:border-[#35516f] text-[#475569] dark:text-[#bad7f5] rounded-lg font-medium text-[13px] cursor-pointer transition-colors hover:not-disabled:bg-[#f1f5f9] dark:hover:not-disabled:bg-[#1f4260] hover:not-disabled:border-[#94a3b8] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                disabled={deleting}
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="tl-btn-danger min-h-[38px] px-[18px] py-2 bg-[#dc2626] border border-[#dc2626] text-white rounded-lg font-semibold text-[13px] cursor-pointer transition-colors hover:not-disabled:bg-[#b91c1c] hover:not-disabled:border-[#b91c1c] disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#ef4444] focus-visible:outline-offset-1"
                disabled={deleting}
                onClick={handleDelete}
              >
                {deleting ? "Deleting…" : "Delete Lead"}
              </button>
            </footer>
          </section>
        </div>
      )}
      {importData && (
        <div className="tl-overlay fixed inset-0 z-[100] bg-[#0e254b]/70 backdrop-blur-[3px] flex items-center justify-center p-6 max-[760px]:p-3 overflow-y-auto">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Import leads"
            className="tl-dialog w-[560px] max-w-full max-h-[85vh] overflow-y-auto rounded-[15px] border border-[#d9e6f5] dark:border-[#2c4861] bg-white dark:bg-[#142c40] p-6 max-[760px]:p-4 shadow-[0_20px_70px_rgba(16,47,79,0.3)] dark:shadow-[0_20px_70px_rgba(0,0,0,0.5)] text-[#183052] dark:text-[#dceafb]"
          >
            <header className="flex items-center justify-between gap-3.5 pb-3.5 border-b border-[#edf2f8] dark:border-[#2c4861]">
              <h2 className="m-0 text-[22px] max-[760px]:text-[18px] font-bold text-[#102952] dark:text-[#e4efff]">
                Import leads
              </h2>
              <button
                disabled={importing}
                aria-label="Close import"
                className="p-1 min-h-[28px] border-0 bg-transparent text-[#7c93b0] dark:text-[#8ea9cb] hover:text-[#102952] dark:hover:text-[#e4efff] cursor-pointer transition-colors rounded disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                onClick={() => setImportData(null)}
              >
                <X size={20} />
              </button>
            </header>
            {importData.errors.length ? (
              <>
                <p className="text-[13px] leading-[1.7] text-[#6f87a4] dark:text-[#94a3b8] my-2">
                  {importData.imported} leads saved. The following rows failed:
                </p>
                {importData.errors.map((message) => (
                  <p key={message} className="text-[13px] leading-[1.7] text-[#ef4444] my-1">
                    {message}
                  </p>
                ))}
              </>
            ) : (
              <>
                <p className="text-[13px] leading-[1.7] text-[#6f87a4] dark:text-[#94a3b8] my-2">
                  {importData.rows.length} leads ready to import.
                </p>
                <p className="text-[13px] leading-[1.7] text-[#6f87a4] dark:text-[#94a3b8] my-2">
                  Fields: {importData.headers.join(", ")}
                </p>
                <p className="text-[13px] leading-[1.7] text-[#6f87a4] dark:text-[#94a3b8] my-2">
                  These leads will be saved to your account.
                </p>
                <button
                  className="tl-primary mt-4 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0876ff] hover:not-disabled:bg-[#0867df] text-white border border-[#0876ff] font-medium text-[13px] min-h-[40px] cursor-pointer shadow-[0_5px_12px_rgba(8,118,255,0.12)] transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-2"
                  disabled={importing}
                  onClick={runImport}
                >
                  {importing ? "Importing…" : "Import leads"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
      <AutoLeadModal
        isOpen={autoModalOpen}
        onClose={handleCloseAutoModal}
        editingLead={autoEditLead}
        writeSavedStatus={writeSavedStatus}
        onLeadCreated={(newLead) => {
          const name = newLead.data?.["Full Name"] || "New lead";
          setNotice(`Lead "${name}" was created successfully!`);
          setRevision((v) => v + 1);
        }}
        onLeadUpdated={(updatedLead) => {
          const name = updatedLead.data?.["Full Name"] || "Lead";
          setNotice(`Lead "${name}" was updated successfully.`);
          setResult((prev) => ({
            ...prev,
            leads: prev.leads.map((item) =>
              item._id === updatedLead._id ? { ...item, ...updatedLead } : item,
            ),
          }));
          setRevision((v) => v + 1);
        }}
      />
    </section>
  );
}
