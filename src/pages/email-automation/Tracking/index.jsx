import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Layers3,
  RefreshCw,
  Search,
  UsersRound,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BotActivityBadge } from "./BotActivityBadge";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { trackingApi } from "../../../api/tracking.api";
import { usePermissions } from "../../../hooks/usePermissions";
import { UserFilter } from "../../../components/UserFilter/UserFilter";
import { FilterPicker } from "../../../components/UserFilter/FilterPicker";
import {
  FaFacebookF,
  FaInstagram,
  FaThreads,
  FaWhatsapp,
} from "react-icons/fa6";

const NETWORK_TONES = {
  whatsapp: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
  instagram: "bg-pink-50 text-pink-600 dark:bg-pink-500/20 dark:text-pink-300",
  facebook: "bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
  threads: "bg-slate-100 text-slate-700 dark:bg-slate-700/50 dark:text-slate-200",
};

const STATUS_PILL_TONES = {
  sent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  opened: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  clicked: "bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  "qr-scanned": "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300",
  replied: "bg-green-50 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  interested: "bg-sky-50 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "not-interested": "bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

const dateRanges = ["Select Date Range", "Today", "Last 7 Days", "This Month"];
const statuses = [
  "All Status",
  "Pending",
  "Sent",
  "Opened",
  "Replied",
  "Interested",
  "Not Interested",
  "Failed",
];

function FilterMenu({ value, onChange, options, Icon }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);
  const values = options.map((item) =>
    typeof item === "string" ? { value: item, label: item } : item,
  );
  const selected = values.find((item) => item.value === value) || values[0];
  return (
    <div className="tracking-menu" ref={ref}>
      <button type="button" onClick={() => setOpen((state) => !state)}>
        <Icon size={18} />
        <span>{selected?.label}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div className="tracking-menu-list app-dropdown-menu">
          {values.map((item) => (
            <button
              type="button"
              key={item.value}
              className={item.value === value ? "selected" : ""}
              onClick={() => {
                onChange(item.value);
                setOpen(false);
              }}
            >
              {item.label}
              {item.value === value && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function formatDate(value) {
  return value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
}
function NetworkCount({ network, value }) {
  if (value == null) return <span aria-label={`${network} button not included`}>—</span>;
  const Icon = {
    whatsapp: FaWhatsapp,
    instagram: FaInstagram,
    facebook: FaFacebookF,
    threads: FaThreads,
  }[network];
  return (
    <span className={`network-count ${network} inline-flex items-center gap-1.5`}>
      <i className={`grid place-items-center w-7 h-7 rounded-lg ${NETWORK_TONES[network] || NETWORK_TONES.threads}`}>
        <Icon size={14} />
      </i>
      <b className="text-xs font-bold text-[#102a56] dark:text-slate-200">{value || 0}</b>
    </span>
  );
}

export function TrackingPage({ personal = false, initialFilters = {}, fixedStatus = "", title, reportLoader, activityKind = "" }) {
  const { can } = usePermissions() || { can: () => false };
  const [rows, setRows] = useState([]),
    [owners, setOwners] = useState([]),
    [businessTypes, setBusinessTypes] = useState([]),
    [steps, setSteps] = useState([]),
    [query, setQuery] = useState(""),
    [userId, setUserId] = useState(initialFilters.userId || ""),
    [business, setBusiness] = useState(initialFilters.businessType || ""),
    [step, setStep] = useState(initialFilters.step || ""),
    [status, setStatus] = useState(fixedStatus || "All Status"),
    [date, setDate] = useState(initialFilters.startDate || initialFilters.endDate ? "Dashboard period" : "Select Date Range"),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10),
    [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [variant, setVariant] = useState(initialFilters.variant || "");
  const [variants, setVariants] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  useAutoRefresh(() => setRefreshKey((value) => value + 1));
  const buildParams = (limit = pageSize, targetPage = page) => {
    const params = new URLSearchParams({
      limit: String(limit),
      page: String(targetPage),
    });
    if (query.trim()) params.set("search", query.trim());
    if (!personal && userId) params.set("userId", userId);
    if (business) params.set("businessType", business);
    if (step) params.set("step", step);
    if (reportLoader && variant) params.set("variant", variant);
    if (fixedStatus || status !== "All Status") params.set("status", fixedStatus || status);
    if (fixedStatus && !activityKind) params.set("dashboardCard", "true");
    if (date === "Dashboard period") {
      if (initialFilters.startDate) params.set("startDate", initialFilters.startDate);
      if (initialFilters.endDate) params.set("endDate", initialFilters.endDate);
    } else if (date !== "Select Date Range") {
      const now = new Date();
      const start = new Date(now);
      if (date === "Today") start.setHours(0, 0, 0, 0);
      if (date === "Last 7 Days") start.setDate(now.getDate() - 6);
      if (date === "This Month") start.setDate(1);
      params.set("startDate", `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`);
      params.set("endDate", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
    }
    return `?${params}`;
  };
  const loadVersion = useRef(0);
  const load = () => {
    const version = ++loadVersion.current;
    setLoading(true);
    (reportLoader || (personal ? trackingApi.personalReport : trackingApi.report))(buildParams())
      .then((response) => {
        if (version !== loadVersion.current) return;
        setRows(response.data || []);
        setOwners(personal ? [] : response.filterOptions?.users || []);
        setBusinessTypes(response.filterOptions?.businessTypes || []);
        setSteps(response.filterOptions?.steps || []);
        setVariants(response.filterOptions?.variants || []);
        setTotal(response.pagination?.total || 0);
        setError("");
      })
      .catch((requestError) =>
        version === loadVersion.current && setError(requestError.message || "Unable to load tracking report."),
      )
      .finally(() => { if (version === loadVersion.current) setLoading(false); });
    return () => { if (version === loadVersion.current) loadVersion.current++; };
  };
  useEffect(load, [
    personal,
    fixedStatus,
    reportLoader,
    query,
    userId,
    business,
    step,
    variant,
    status,
    date,
    page,
    pageSize,
    refreshKey,
  ]);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = rows.length ? (page - 1) * pageSize + 1 : 0;
  const end = rows.length ? start + rows.length - 1 : 0;
  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const reset = () => {
    setQuery("");
    if (!personal) setUserId("");
    setBusiness("");
    setStep("");
    setVariant("");
    setStatus(fixedStatus || "All Status");
    setDate("Select Date Range");
    setPage(1);
  };
  const exportCsv = async () => {
    try {
      const response = await (
        reportLoader || (personal ? trackingApi.personalReport : trackingApi.report)
      )(buildParams(100, 1));
      const header = [
        "Lead Name",
        "Lead Email",
        "Owner",
        "Owner Email",
        "Business Type",
        "Step",
        "Subject",
        "Status",
        "Scheduled At",
        "Sent At",
        "Opened At",
        "Suspected Bot Opens", "Suspected Bot Clicks",
        "WhatsApp Clicks",
        "Instagram Clicks",
        "Facebook Clicks",
        "Threads Clicks",
        "Total Clicks",
        ...(activityKind === "qr-scans" ? ["QR Scans"] : []),
      ];
      const csv = [
        header,
        ...(response.data || []).map((item) => [
          item.lead_name,
          item.lead_email,
          item.full_name,
          item.email,
          item.business_type,
          item.step,
          item.subject,
          item.status_badge,
          formatDate(item.scheduled_at),
          formatDate(item.sent_at),
          formatDate(item.seen_at),
          item.bot_activity?.openCount ?? "", item.bot_activity?.clickCount ?? "",
          item.whatsapp_clicks,
          item.instagram_clicks,
          item.facebook_messenger_clicks,
          item.threads_clicks,
          item.total_clicks,
          ...(activityKind === "qr-scans" ? [item.qr_scans] : []),
        ]),
      ]
        .map((line) =>
          line
            .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
            .join(","),
        )
        .join("\n");
      const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `${personal ? "my" : "all"}-tracking-report.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message || "Unable to export tracking report.");
    }
  };
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      {!activityKind && (
        <p className="mb-4 px-4 py-2.5 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 text-xs leading-relaxed">
          Bot Opens / Bot Clicks show suspected automated requests excluded from engagement counts. Hover over a badge for the reason. — means no detection data; 0 detected does not confirm human activity.
        </p>
      )}
      {activityKind && (
        <p className="mb-4 text-[#7183a3] dark:text-slate-400 text-[13px]">
          The card counts individual {activityKind === "qr-scans" ? "QR scans" : "clicks"}; a single record can have multiple events.
        </p>
      )}
      <header className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-4">
          <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
            <Layers3 size={28} />
          </i>
          <div>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">
              {title || (personal ? "Tracking Report" : "All Tracking Report")}
            </h2>
            <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
              {personal
                ? "View tracking details for your workspace."
                : "View email tracking details for all users across the platform."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_6px_16px_rgba(20,51,91,0.05)]">
          <CalendarDays size={22} className="text-[#2563eb] dark:text-blue-400 shrink-0" />
          <span>
            <strong className="block text-xs font-extrabold text-[#102a56] dark:text-slate-100">Live report</strong>
            <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Updated from delivery tracking</small>
          </span>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-[62px] px-4 rounded-[14px] border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 shadow-[0_7px_18px_rgba(24,59,112,0.045)] focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={19} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            placeholder="Search lead name, email, subject..."
            value={query}
            onChange={(event) => changeFilter(setQuery)(event.target.value)}
          />
        </label>
        {!personal && (
          <UserFilter value={userId} onChange={changeFilter(setUserId)} options={[{ value: "", label: "All Users", name: "All Users" }, ...owners.map((owner) => ({ value: owner.id, label: owner.name, name: owner.name, email: owner.email, profileImage: owner.profileImage, role: owner.role }))]} />
        )}
        {!activityKind && <>
        <FilterPicker label="Business type" icon={BriefcaseBusiness} value={business} onChange={changeFilter(setBusiness)} options={[
            { value: "", label: "All Business Types" },
            ...businessTypes.map((item) => ({ value: item, label: item })),
          ]} />
        <FilterPicker label="Step" icon={Layers3} value={step} onChange={changeFilter(setStep)} options={[
            { value: "", label: "All Steps" },
            ...steps.map((item) => ({
              value: String(item),
              label: `Step ${item}`,
            })),
          ]} />
        {reportLoader && <FilterPicker label="Variant" icon={Layers3} value={variant} onChange={changeFilter(setVariant)} options={[{ value: "", label: "All Variants" }, ...variants.map(value => ({ value, label: `Variant ${value}` }))]} />}
        </>}
        <FilterPicker label="Status" icon={Layers3} value={fixedStatus || status} onChange={changeFilter(setStatus)} options={fixedStatus ? [fixedStatus] : statuses} />
        <FilterPicker label="Date range" icon={CalendarDays} value={date} onChange={changeFilter(setDate)} options={initialFilters.startDate || initialFilters.endDate ? ["Dashboard period", ...dateRanges] : dateRanges} />
      </div>
      {error && (
        <p className="mb-4 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#516b94] dark:text-slate-300">
          <span className="flex items-center gap-2 font-semibold">
            Show{" "}
            <select
              className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#102a56] dark:text-slate-100 text-xs font-bold outline-none"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>{" "}
            entries
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="grid place-items-center w-9 h-9 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
              onClick={load}
              aria-label="Refresh report"
            >
              <RefreshCw size={17} />
            </button>
            <button
              type="button"
              className="h-9 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
              onClick={reset}
            >
              Reset
            </button>
            {can("exportTrackingReport") && (
              <button
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border-0 bg-[linear-gradient(135deg,#0f9f6e,#059669)] text-white text-xs font-bold cursor-pointer shadow-[0_4px_12px_rgba(5,150,105,0.22)] hover:brightness-105 transition-all"
                type="button"
                onClick={exportCsv}
              >
                <Download size={16} />
                <FileSpreadsheet size={15} /> Export CSV
              </button>
            )}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Lead Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Lead Email</th>
                {!personal && <th className="py-3.5 px-4 font-bold whitespace-nowrap">Owner</th>}
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Business Type</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Step</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Subject</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Scheduled At</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Sent At</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Opened At</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Bot Opens</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Bot Clicks</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">WhatsApp</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Instagram</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Facebook</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Threads</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Total Clicks</th>
                {fixedStatus === "Failed" && <><th className="py-3.5 px-4 font-bold whitespace-nowrap">Failed At</th><th className="py-3.5 px-4 font-bold whitespace-nowrap">Error</th></>}
                {activityKind === "qr-scans" && <th className="py-3.5 px-4 font-bold whitespace-nowrap">QR Scans</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {rows.map((item, index) => {
                const statusKey = String(item.status_badge).toLowerCase().replaceAll(" ", "-");
                const statusTone = STATUS_PILL_TONES[statusKey] || STATUS_PILL_TONES.pending;
                return (
                  <tr
                    key={`${item.owner_id}-${item.lead_email}-${item.sent_at}-${index}`}
                    className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors"
                  >
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{start + index}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-[#102a56] dark:text-slate-100">{item.lead_name}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{item.lead_email}</td>
                    {!personal && (
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 font-semibold text-[#102a56] dark:text-slate-100">
                          <i className="grid place-items-center w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] not-italic font-extrabold">
                            {String(item.full_name || "—")
                              .split(/\s+/)
                              .map((part) => part[0])
                              .slice(0, 2)
                              .join("")}
                          </i>
                          {item.full_name}
                        </span>
                      </td>
                    )}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold">
                        {item.business_type || "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                        {item.step}{reportLoader && item.variant && item.variant !== "—" ? ` · ${item.variant}` : ""}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 max-w-[260px] truncate text-[#162d52] dark:text-slate-200" title={item.subject}>
                      {item.subject}
                    </td>
                    <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{formatDate(item.scheduled_at)}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusTone}`}>
                        {item.status_badge}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{formatDate(item.sent_at)}</td>
                    <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{formatDate(item.seen_at)}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap"><BotActivityBadge activity={item.bot_activity} kind="open" /></td>
                    <td className="py-3.5 px-4 whitespace-nowrap"><BotActivityBadge activity={item.bot_activity} kind="click" /></td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <NetworkCount network="whatsapp" value={item.whatsapp_clicks} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <NetworkCount network="instagram" value={item.instagram_clicks} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <NetworkCount network="facebook" value={item.facebook_messenger_clicks} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <NetworkCount network="threads" value={item.threads_clicks} />
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#102a56] dark:text-slate-100 whitespace-nowrap">{item.total_clicks || 0}</td>
                    {fixedStatus === "Failed" && <><td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{formatDate(item.failed_at)}</td><td className="py-3.5 px-4 text-rose-600 dark:text-rose-400 whitespace-nowrap">{item.error_message || "—"}</td></>}
                    {activityKind === "qr-scans" && <td className="py-3.5 px-4 font-bold text-[#102a56] dark:text-slate-100 whitespace-nowrap">{item.qr_scans || 0}</td>}
                  </tr>
                );
              })}
              {!loading && !rows.length && (
                <tr>
                  <td className="py-10 px-4 text-center text-[#6d82a3] dark:text-slate-400" colSpan={(personal ? 17 : 18) + (activityKind === "qr-scans" ? 1 : 0) + (fixedStatus === "Failed" ? 2 : 0)}>
                    No tracking records match the selected filters.
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td className="py-10 px-4 text-center text-[#6d82a3] dark:text-slate-400" colSpan={(personal ? 17 : 18) + (activityKind === "qr-scans" ? 1 : 0) + (fixedStatus === "Failed" ? 2 : 0)}>Loading tracking report…</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {start} to {end} of {total} entries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              disabled={page === 1}
              onClick={() => setPage((value) => value - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="min-w-8 h-8 px-2.5 rounded-lg border border-transparent bg-[#2563eb] text-white font-bold"
              type="button"
            >
              {page}
            </button>
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              disabled={page >= pageCount}
              onClick={() => setPage((value) => value + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
