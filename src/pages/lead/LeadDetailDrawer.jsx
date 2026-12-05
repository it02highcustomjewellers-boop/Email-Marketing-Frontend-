import { useState, useMemo, useRef } from "react";
import {
  X,
  Pencil,
  Copy,
  Check,
  PhoneCall,
  MessageSquare,
  Mail,
  FileText,
  ExternalLink,
  MapPin,
  Sparkles,
  Search,
  ChevronDown,
  ChevronUp,
  Trash2,
  Calendar,
  Building2,
  Globe,
  FileCode,
} from "lucide-react";
import LeadSourceLogo from "../../components/LeadSourceLogo";
import LeadStatusSelector from "./LeadStatusSelector";
import { isValidWebUrl, formatWebUrl } from "./extracted-lead-mapping";
import {
  ATTRIBUTE_CATEGORIES,
  cleanLeadFullName,
  getComprehensiveLeadAttributes,
  getLeadPhoneList,
  getLeadEmailList,
  copyAllLeadDossierInfo,
} from "./lead-dossier-utils";

export default function LeadDetailDrawer({
  lead,
  onClose,
  onEdit,
  onDelete,
  onStatusUpdate,
  showToast,
}) {
  const [drawerAttrSearch, setDrawerAttrSearch] = useState("");
  const [drawerActiveCategory, setDrawerActiveCategory] = useState("all");
  const [copiedKey, setCopiedKey] = useState(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [isDossierNotesOpen, setIsDossierNotesOpen] = useState(false);

  // 1. Comprehensive Attribute Resolution
  const richAttrs = useMemo(() => {
    if (!lead) return {};
    return getComprehensiveLeadAttributes(lead);
  }, [lead]);

  // Clean full name & company
  const leadName = useMemo(() => {
    if (!lead) return "Lead";
    const raw =
      lead.data?.["Full Name"] ||
      lead.data?.Name ||
      lead.fullName ||
      richAttrs["Full Name"] ||
      "";
    const comp =
      lead.data?.["Company Name"] ||
      lead.data?.Company ||
      lead.profile?.businessName ||
      lead.company ||
      richAttrs["Company"] ||
      "";
    return cleanLeadFullName(raw, comp) || "Lead Details";
  }, [lead, richAttrs]);

  const companyName = useMemo(() => {
    if (!lead) return "";
    return (
      lead.data?.["Company Name"] ||
      lead.data?.Company ||
      lead.profile?.businessName ||
      richAttrs["Company"] ||
      richAttrs["Company Name"] ||
      richAttrs["Current Employer"] ||
      richAttrs["Employer"] ||
      richAttrs["Business Connections"] ||
      ""
    );
  }, [lead, richAttrs]);

  const designation = useMemo(() => {
    if (!lead) return "";
    return (
      lead.data?.Designation ||
      lead.designation ||
      richAttrs["Job Title"] ||
      richAttrs["Designation"] ||
      richAttrs["Current Title"] ||
      "Lead Contact"
    );
  }, [lead, richAttrs]);

  const leadStatus = useMemo(() => {
    return lead?.status || lead?.data?.Status || lead?.data?.["Lead Status"] || "New";
  }, [lead]);

  const leadSource = useMemo(() => {
    return (
      lead?.data?.Source ||
      lead?.data?.["Lead Source"] ||
      lead?.source ||
      richAttrs["Source"] ||
      "Paragraph"
    );
  }, [lead, richAttrs]);

  // Phone and Email lists
  const phoneList = useMemo(() => getLeadPhoneList(lead), [lead]);
  const emailList = useMemo(() => getLeadEmailList(lead), [lead]);

  const primaryPhone = phoneList[0] || null;
  const primaryEmail = emailList[0] || null;

  const cleanPhoneDigits = useMemo(() => {
    if (!primaryPhone) return "";
    let d = String(primaryPhone.number || primaryPhone.raw || "").replace(/\D/g, "");
    if (d.length === 11 && d.startsWith("1")) return d;
    if (d.length === 10) return `1${d}`;
    return d;
  }, [primaryPhone]);

  const mapQuery = useMemo(() => {
    const addr =
      richAttrs["Current Residence Address"] ||
      richAttrs["Current Street Address"] ||
      lead?.data?.Address ||
      lead?.profile?.address ||
      "";
    const city =
      richAttrs["Current City"] ||
      richAttrs["City"] ||
      lead?.data?.City ||
      lead?.profile?.city ||
      "";
    const state =
      richAttrs["Current State"] ||
      richAttrs["State"] ||
      lead?.data?.State ||
      lead?.profile?.state ||
      "";
    const zip =
      richAttrs["Current Zip Code"] ||
      richAttrs["Zip Code"] ||
      lead?.data?.Zip ||
      "";

    const parts = [addr, city, state, zip].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "";
  }, [richAttrs, lead]);

  const websiteUrl = useMemo(() => {
    const raw =
      lead?.data?.Website ||
      lead?.website ||
      richAttrs["Website"] ||
      richAttrs["LinkedIn Profile"] ||
      "";
    return isValidWebUrl(raw) ? formatWebUrl(raw) : "";
  }, [lead, richAttrs]);

  // Raw dossier / background notes text
  const rawNotes = useMemo(() => {
    const text =
      lead?.profile?.description ||
      lead?.data?.Remarks ||
      lead?.data?.Notes ||
      lead?.notes ||
      lead?.description ||
      "";
    return typeof text === "string" ? text.trim() : "";
  }, [lead]);

  // Clean attribute pairs (excluding internal fields and standard top fields)
  const extraPairs = useMemo(() => {
    return Object.entries(richAttrs).filter(([k, v]) => {
      if (!k) return false;
      const strVal = String(v || "").trim();
      if (!strVal || /^(?:n\/?a|—|null|undefined|none|false)$/i.test(strVal)) return false;
      if (k.toLowerCase() === "description" && strVal.length > 200) return false;
      return true;
    });
  }, [richAttrs]);

  // Categorize attributes
  const { categorizedGroups, activeGroupsWithItems, displayedGroups } = useMemo(() => {
    const groups = ATTRIBUTE_CATEGORIES.map((cat) => ({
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
      const target = groups.find((g) => g.match(key)) || groups[groups.length - 1];
      target.items.push([key, val]);
    });

    const activeGroups = groups.filter((g) => g.items.length > 0);
    const displayed =
      drawerActiveCategory === "all"
        ? activeGroups
        : activeGroups.filter((g) => g.id === drawerActiveCategory);

    return {
      categorizedGroups: groups,
      activeGroupsWithItems: activeGroups,
      displayedGroups: displayed,
    };
  }, [extraPairs, drawerAttrSearch, drawerActiveCategory]);

  const handleCopyValue = (key, val) => {
    try {
      navigator.clipboard?.writeText(String(val));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      showToast?.(`Copied ${key}: "${val}"`);
    } catch {}
  };

  const handleCopyAll = () => {
    copyAllLeadDossierInfo(lead, showToast);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  if (!lead) return null;

  return (
    <div
      className="fixed inset-0 bg-[#0e1c30]/50 backdrop-blur-[3px] z-[1000] flex justify-end animate-in fade-in duration-200"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Lead details and dossier"
        className="w-full max-w-[620px] bg-white dark:bg-[#152238] h-full shadow-[-10px_0_35px_rgba(12,28,50,0.22)] dark:shadow-[-10px_0_35px_rgba(0,0,0,0.6)] flex flex-col text-[#29496f] dark:text-[#d8e5f5] animate-[alSlideLeft_0.22s_ease-out] select-text"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose?.();
        }}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="m-0 text-[18px] font-bold text-[#0f2545] dark:text-[#f1f6fd]">
                Extracted Lead Details
              </h2>
              {lead.leadId && (
                <span className="text-[11px] font-mono text-[#627d9e] dark:text-[#8ba3c7] bg-[#ebf2fa] dark:bg-[#1a2d48] px-2 py-0.5 rounded">
                  {lead.leadId}
                </span>
              )}
            </div>
            <span className="text-[12px] text-[#6b83a3] dark:text-[#8ba3c7]">
              {extraPairs.length} custom attributes discovered
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] text-[12px] font-semibold bg-white dark:bg-[#1a2942] border border-[#d4e2f2] dark:border-[#2b4162] text-[#29496f] dark:text-[#c4d7ed] hover:bg-[#f0f6ff] dark:hover:bg-[#203452] hover:border-[#9ac2f4] dark:hover:border-[#3d5a85] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                onClick={() => onEdit(lead)}
                title="Edit lead details in form"
              >
                <Pencil size={13} />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className="w-8 h-8 rounded-lg bg-transparent border-0 text-[#728ca9] dark:text-[#8ba3c7] hover:bg-[#eaf1fa] dark:hover:bg-[#1d2d46] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] grid place-items-center cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
              onClick={onClose}
              title="Close drawer (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto flex flex-col gap-5 flex-1 min-h-0">
          {/* Identity Header */}
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full grid place-items-center text-lg font-bold text-[#0b72f5] dark:text-[#38bdf8] bg-[#e1efff] dark:bg-[#1a3354] shrink-0 select-none shadow-sm">
              {(leadName || "?").slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="m-0 text-[19px] font-bold text-[#0d223f] dark:text-[#e4eefb] break-words">
                  {leadName}
                </h3>
                <LeadSourceLogo lead={lead} size="md" />
              </div>
              <div className="text-[13px] text-[#6580a1] dark:text-[#8ba3c7] mt-0.5 truncate">
                {designation}
                {companyName && (
                  <>
                    {" · "}
                    <strong className="text-[#173255] dark:text-[#c4d7ed]">
                      {companyName}
                    </strong>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Status & Source banner */}
          <div className="flex items-center gap-2 flex-wrap">
            {onStatusUpdate ? (
              <LeadStatusSelector
                status={leadStatus}
                lead={lead}
                onStatusChange={(next) => onStatusUpdate(lead, next)}
              />
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-[650] bg-[#fef3c7] dark:bg-[#78350f]/40 text-[#d97706] dark:text-[#fbbf24]">
                Status: {leadStatus}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold ${
                leadSource === "Website URL"
                  ? "bg-[#dff6ed] dark:bg-[#064e3b]/35 text-[#059669] dark:text-[#34d399]"
                  : "bg-[#e7f2ff] dark:bg-[#1e3a8a]/35 text-[#0975ff] dark:text-[#60a5fa]"
              }`}
            >
              Source: {leadSource}
            </span>

            {extraPairs.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold px-2.5 py-1 rounded-full bg-[#f0fdf4] dark:bg-[#052e16]/40 text-[#16a34a] dark:text-[#4ade80] border border-[#bbf7d0] dark:border-[#14532d]">
                <Sparkles size={11} />
                <span>{extraPairs.length} Attributes</span>
              </span>
            )}
          </div>

          {/* Quick Communication Action Toolbar */}
          <div className="flex items-center gap-2 flex-wrap py-0.5">
            {primaryPhone && (
              <a
                href={`tel:${String(primaryPhone.number || primaryPhone.raw).replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-[12px] font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                title={`Call ${primaryPhone.number || primaryPhone.raw}`}
              >
                <PhoneCall size={13} />
                <span>Call</span>
              </a>
            )}
            {cleanPhoneDigits && (
              <a
                href={`https://wa.me/${cleanPhoneDigits}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e6f9f0] dark:bg-[#0e2f25] border border-[#bbf0d8] dark:border-[#1a5c48] text-[#059669] dark:text-[#34d399] text-[12px] font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#d4f5e5] dark:hover:bg-[#144335] hover:border-[#9ee4c3] dark:hover:border-[#247a61] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#059669]"
                title="Open WhatsApp chat"
              >
                <MessageSquare size={13} />
                <span>WhatsApp</span>
              </a>
            )}
            {primaryEmail && (
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(primaryEmail.email)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-[12px] font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                title={`Compose email to ${primaryEmail.email}`}
              >
                <FileText size={13} />
                <span>Email</span>
              </a>
            )}
            {mapQuery && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-[12px] font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                title={`Open ${mapQuery} on Google Maps`}
              >
                <MapPin size={13} />
                <span>Map</span>
              </a>
            )}
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0f6ff] dark:bg-[#142642] border border-[#d4e5f9] dark:border-[#223d68] text-[#0b72f5] dark:text-[#38bdf8] text-[12px] font-semibold no-underline cursor-pointer transition-all duration-150 hover:bg-[#e2efff] dark:hover:bg-[#1b345b] hover:border-[#bad8fb] dark:hover:border-[#325a96] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#0876ff]"
                title={`Visit ${websiteUrl}`}
              >
                <ExternalLink size={13} />
                <span>Website</span>
              </a>
            )}
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f3f5f8] dark:bg-[#182333] border border-[#dbe1e8] dark:border-[#28384f] text-[#4b6382] dark:text-[#a0b3cc] text-[12px] font-semibold cursor-pointer transition-all duration-150 hover:bg-[#e9eef4] dark:hover:bg-[#202e42] hover:border-[#ccd5e0] dark:hover:border-[#354863] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4b6382]"
              onClick={handleCopyAll}
              title="Copy complete lead dossier text to clipboard"
            >
              {copiedAll ? (
                <>
                  <Check size={13} className="text-[#16a34a]" />
                  <span className="text-[#16a34a]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy All</span>
                </>
              )}
            </button>
          </div>

          {/* Extracted Attributes Header Bar */}
          <div className="flex flex-col gap-3 pt-1 border-t border-[#edf2f8] dark:border-[#22344d]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-bold uppercase tracking-[0.4px] text-[#4f6b8e] dark:text-[#8ba3c7] m-0">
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

            {/* Quick Search */}
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7e99ba] dark:text-[#6a84a6] pointer-events-none"
              />
              <input
                type="text"
                value={drawerAttrSearch}
                onChange={(e) => setDrawerAttrSearch(e.target.value)}
                placeholder={`Quick search ${extraPairs.length} attributes (e.g. state, phone, employer)...`}
                className="w-full h-9 pl-9 pr-8 text-[12.5px] bg-[#f8fbfe] dark:bg-[#101b2d] border border-[#d6e3f2] dark:border-[#22354e] rounded-lg text-[#163359] dark:text-[#f1f6fd] placeholder-[#8ca6c5] dark:placeholder-[#5b7596] focus:bg-white dark:focus:bg-[#0e1726] focus:border-[#0876ff] focus:outline-none transition-colors"
              />
              {drawerAttrSearch && (
                <button
                  type="button"
                  onClick={() => setDrawerAttrSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7e99ba] hover:text-[#0b72f5] p-0.5 border-0 bg-transparent cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Category Filter Pills (Horizontal Scrollable) */}
            {activeGroupsWithItems.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
                <button
                  type="button"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-150 border ${
                    drawerActiveCategory === "all"
                      ? "bg-[#0b72f5] text-white border-[#0b72f5] shadow-xs"
                      : "bg-[#f2f6fb] dark:bg-[#18263a] text-[#4f6e94] dark:text-[#9bb4d4] border-[#d8e4f2] dark:border-[#263c5a] hover:border-[#adcaf0] dark:hover:border-[#3e5d8a]"
                  }`}
                  onClick={() => setDrawerActiveCategory("all")}
                >
                  <span>All</span>
                  <span
                    className={`text-[10px] px-1 py-0.2 rounded-full ${
                      drawerActiveCategory === "all"
                        ? "bg-white/20 text-white"
                        : "bg-black/5 dark:bg-white/10"
                    }`}
                  >
                    {extraPairs.length}
                  </span>
                </button>

                {activeGroupsWithItems.map((group) => {
                  const Icon = group.icon;
                  const isActive = drawerActiveCategory === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-150 border ${
                        isActive
                          ? "bg-[#0b72f5] text-white border-[#0b72f5] shadow-xs"
                          : "bg-[#f2f6fb] dark:bg-[#18263a] text-[#4f6e94] dark:text-[#9bb4d4] border-[#d8e4f2] dark:border-[#263c5a] hover:border-[#adcaf0] dark:hover:border-[#3e5d8a]"
                      }`}
                      onClick={() => setDrawerActiveCategory(group.id)}
                    >
                      <Icon size={12} className={isActive ? "text-white" : group.color} />
                      <span>{group.label}</span>
                      <span
                        className={`text-[10px] px-1 py-0.2 rounded-full ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-black/5 dark:bg-white/10"
                        }`}
                      >
                        {group.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Grouped Category Attribute Cards */}
          <div className="flex flex-col gap-4">
            {displayedGroups.length === 0 ? (
              <div className="p-8 text-center bg-[#f8fbfe] dark:bg-[#121d2f] border border-dashed border-[#d5e2f0] dark:border-[#243750] rounded-xl text-[#7590b0] dark:text-[#8ba3c7]">
                <Search size={24} className="mx-auto mb-2 opacity-60" />
                <p className="m-0 text-[13px] font-medium">
                  No attributes matched "{drawerAttrSearch}"
                </p>
                <button
                  type="button"
                  className="mt-2 text-[12px] font-semibold text-[#0b72f5] hover:underline bg-transparent border-0 cursor-pointer"
                  onClick={() => {
                    setDrawerAttrSearch("");
                    setDrawerActiveCategory("all");
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              displayedGroups.map((group) => {
                const Icon = group.icon;
                return (
                  <div
                    key={group.id}
                    className="border border-[#e2edf8] dark:border-[#223650] rounded-xl overflow-hidden bg-white dark:bg-[#152338] shadow-[0_1px_4px_rgba(15,35,60,0.03)]"
                  >
                    {/* Category Title Header */}
                    <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#f6f9fd] dark:bg-[#111c2e] border-b border-[#e5edf6] dark:border-[#223650]">
                      <div className="flex items-center gap-2">
                        <Icon size={14} className={group.color} />
                        <span className="text-[12.5px] font-bold text-[#142e50] dark:text-[#e4effb]">
                          {group.label}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#6682a3] dark:text-[#8ea9cb] bg-white dark:bg-[#17273d] px-2 py-0.5 rounded-md border border-[#e1ebf6] dark:border-[#243750]">
                        {group.items.length} {group.items.length === 1 ? "field" : "fields"}
                      </span>
                    </div>

                    {/* Field Attribute Grid */}
                    <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-white dark:bg-[#152338]">
                      {group.items.map(([key, val]) => {
                        const isPhone = /phone|contact|mobile|wireless|landline/i.test(key);
                        const isEmail = /email/i.test(key);
                        const isUrl = isValidWebUrl(val);
                        const isCopied = copiedKey === key;
                        const isPeopleList =
                          !isPhone &&
                          !isEmail &&
                          !isUrl &&
                          /relatives?|family|associates?|network|roommates?/i.test(key) &&
                          typeof val === "string" &&
                          (val.includes(",") || val.includes(";"));
                        const isLongText =
                          (typeof val === "string" && (val.length > 35 || val.includes("\n") || val.includes(","))) ||
                          /address|street|location|aliases|also seen|relatives|family|associates|network|notes|employer|description|previous/i.test(key);

                        return (
                          <div
                            key={key}
                            className={`group relative p-2.5 rounded-lg bg-[#f8fbfe] dark:bg-[#0e1828] border border-[#e2ecf7] dark:border-[#1e3452] flex flex-col justify-between transition-colors hover:border-[#b9d5f7] dark:hover:border-[#31537e] ${
                              isLongText ? "sm:col-span-2" : "sm:col-span-1"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider text-[#5c799c] dark:text-[#8ea9cb] truncate"
                                title={key}
                              >
                                {key}
                              </span>
                              <button
                                type="button"
                                className="p-1 -mr-1 -mt-1 text-[#8fa7c4] dark:text-[#6a87aa] hover:text-[#0b72f5] dark:hover:text-[#38bdf8] bg-transparent border-0 cursor-pointer rounded transition-colors opacity-80 group-hover:opacity-100"
                                onClick={() => handleCopyValue(key, val)}
                                title={`Copy ${key}`}
                              >
                                {isCopied ? (
                                  <Check size={12} className="text-[#16a34a]" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>

                            <div className="text-[12.5px] font-semibold text-[#0f2744] dark:text-[#f1f6fd] break-words">
                              {isPeopleList ? (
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
                                  const digits = String(val).replace(/\D/g, "");
                                  const telNum = digits.length >= 10 ? (digits.length === 11 && digits.startsWith("1") ? `+${digits}` : `+1${digits.slice(-10)}`) : digits;
                                  const waDigits = digits.length === 10 ? `1${digits}` : digits;

                                  return (
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <a
                                          href={`tel:${telNum || String(val).replace(/\s+/g, "")}`}
                                          className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline font-semibold"
                                        >
                                          {phoneDisplay}
                                        </a>
                                        {carrierBadge && (
                                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
                                            {carrierBadge}
                                          </span>
                                        )}
                                      </div>
                                      {digits.length >= 10 && (
                                        <a
                                          href={`https://wa.me/${waDigits}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          title="Chat on WhatsApp"
                                          className="w-5 h-5 rounded bg-[#e6f9f0] dark:bg-[#0e2f25] text-[#059669] dark:text-[#34d399] inline-flex items-center justify-center hover:bg-[#059669] hover:text-white transition-colors shrink-0"
                                        >
                                          <MessageSquare size={10} />
                                        </a>
                                      )}
                                    </div>
                                  );
                                })()
                              ) : isEmail ? (
                                <a
                                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(val)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline"
                                >
                                  {val}
                                </a>
                              ) : isUrl ? (
                                <a
                                  href={formatWebUrl(val)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[#0b72f5] dark:text-[#38bdf8] hover:underline inline-flex items-center gap-1"
                                >
                                  <span className="truncate">{val}</span>
                                  <ExternalLink size={11} className="shrink-0" />
                                </a>
                              ) : key === "Also Seen As (Aliases)" ? (
                                <div className="flex flex-wrap gap-1.5 mt-0.5">
                                  {String(val)
                                    .split(/[,;]/)
                                    .map((aka) => aka.trim())
                                    .filter(Boolean)
                                    .map((aka, idx) => (
                                      <span
                                        key={idx}
                                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f0f9ff] dark:bg-[#0c4a6e]/30 text-[#0284c7] dark:text-[#7dd3fc] border border-[#bae6fd] dark:border-[#0284c7]/40"
                                      >
                                        {aka}
                                      </span>
                                    ))}
                                </div>
                              ) : key === "Profile Summary / Background" ? (
                                <div className="p-2.5 rounded-lg bg-[#f8fafc] dark:bg-[#0b1322] border-l-2 border-[#0b72f5] text-[12px] leading-relaxed text-[#334155] dark:text-[#cbd5e1] font-normal italic">
                                  {String(val)}
                                </div>
                              ) : /estimated|equity|sale amount|value/i.test(key) && /\$\d+/.test(String(val)) ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                                  {String(val)}
                                </span>
                              ) : (
                                <span>{String(val)}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Dedicated Background Notes & Dossier Section */}
          {rawNotes && (
            <div className="border border-[#e2edf8] dark:border-[#223650] rounded-xl overflow-hidden bg-white dark:bg-[#152338]">
              <button
                type="button"
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-[#f6f9fd] dark:bg-[#111c2e] border-0 text-left cursor-pointer transition-colors hover:bg-[#edf4fc] dark:hover:bg-[#18283e]"
                onClick={() => setIsDossierNotesOpen((p) => !p)}
              >
                <div className="flex items-center gap-2">
                  <FileText size={14} className="text-[#6366f1]" />
                  <span className="text-[12.5px] font-bold text-[#142e50] dark:text-[#e4effb]">
                    Original Paragraph & Dossier Source Notes
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#718ca8] dark:text-[#64748b]">
                    {rawNotes.length} chars
                  </span>
                  {isDossierNotesOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </div>
              </button>

              {isDossierNotesOpen && (
                <div className="p-3.5 bg-[#fafcff] dark:bg-[#0c1624] border-t border-[#e5edf6] dark:border-[#223650]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] dark:text-[#8ea9cb]">
                      Extracted Text Snippet
                    </span>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0b72f5] dark:text-[#38bdf8] bg-transparent border-0 cursor-pointer hover:underline"
                      onClick={() => handleCopyValue("Dossier Notes", rawNotes)}
                    >
                      <Copy size={11} /> Copy Notes
                    </button>
                  </div>
                  <p className="m-0 text-[12px] leading-[1.6] text-[#244265] dark:text-[#d1e4fa] whitespace-pre-wrap font-sans bg-white dark:bg-[#132236] p-3 rounded-lg border border-[#e2ebf5] dark:border-[#1d324e]">
                    {rawNotes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="px-6 py-3.5 border-t border-[#e5edf6] dark:border-[#243650] bg-[#f9fbfe] dark:bg-[#111b2b] shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {onDelete && (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-[38px] px-3 bg-[#fff5f5] dark:bg-[#381619] border border-[#fee2e2] dark:border-[#5c1e22] rounded-lg text-[12px] font-semibold text-[#ef4444] dark:text-[#f87171] cursor-pointer transition-all duration-150 hover:bg-[#fee2e2] dark:hover:bg-[#4a1c20] hover:text-[#dc2626] active:scale-[0.98]"
                onClick={() => onDelete(lead)}
                title="Delete this lead from database"
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-[38px] px-4 bg-[#0876ff] border border-[#0876ff] rounded-lg text-[#ffffff] text-[13px] font-semibold cursor-pointer shadow-[0_3px_10px_rgba(8,118,255,0.22)] transition-all duration-150 hover:bg-[#0667e3] hover:border-[#0667e3] active:scale-[0.98]"
                onClick={() => onEdit(lead)}
              >
                <Pencil size={13} />
                <span>Edit Lead Form</span>
              </button>
            )}
            <button
              type="button"
              className="inline-flex items-center justify-center h-[38px] px-4 bg-white dark:bg-[#152338] border border-[#d4e2f2] dark:border-[#243650] rounded-lg text-[12.5px] font-semibold text-[#2a4c73] dark:text-[#c5d7ed] cursor-pointer transition-all duration-150 hover:bg-[#f4f8fe] dark:hover:bg-[#1c2e47] active:scale-[0.98]"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
