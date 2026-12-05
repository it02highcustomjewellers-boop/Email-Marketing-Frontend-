import {
  Building2,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Download,
  Eye,
  FileUp,
  Globe2,
  Mail,
  MoreVertical,
  Pencil,
  Plus,
  Tag,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { leadsApi } from "../../../api/leads.api";
import { businessTypesApi } from "../../../api/social-links.api";
import { usePermissions } from "../../../hooks/usePermissions";
import { useToast } from "../../../context/ToastContext";
import { validateLeadEmail } from "../../../utils/validators";
import { InlineLeadEdit } from "./InlineLeadEdit";

const MASTER_TRACKING_TONES = {
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  sent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  opened: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  seen: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  replied: "bg-green-50 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  interested: "bg-sky-50 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  skip: "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300",
};

const defaultBusinessTypes = [];
const statusOptions = [
  "All Tracking Status",
  "Pending",
  "Sent",
  "Seen",
  "Replied",
  "Interested",
  "Not Interested",
  "Failed",
  "Skip",
];

function Select({ value, onChange, items, Icon }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);
  const options = items.map((item) =>
    typeof item === "string" ? { value: item, label: item } : item,
  );
  const selected = options.find((item) => item.value === value) ?? options[0];

  return (
    <div className="relative min-w-[180px]" ref={ref}>
      <button
        type="button"
        className="w-full h-11 flex items-center gap-2.5 px-3.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 text-xs font-bold cursor-pointer hover:border-[#b7cde8] dark:hover:border-[#375978] transition-colors"
        onClick={() => setOpen((current) => !current)}
      >
        <Icon size={17} className="text-[#2563eb] dark:text-blue-400 shrink-0" />
        <span className="flex-1 text-left truncate">{selected?.label || "Select"}</span>
        <ChevronDown size={15} className={`shrink-0 text-[#5e7da9] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-dropdown-menu absolute left-0 top-[calc(100%+6px)] z-40 w-full min-w-[200px] max-h-64 overflow-y-auto p-1.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_16px_36px_rgba(20,51,91,0.16)] space-y-0.5">
          {options.map((item) => (
            <button
              type="button"
              key={item.value || "empty"}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border-0 text-xs text-left cursor-pointer transition-colors ${
                item.value === value
                  ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] dark:text-blue-300 font-bold"
                  : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff] dark:hover:bg-[#132940]"
              }`}
              onClick={() => {
                onChange(item.value);
                setOpen(false);
              }}
            >
              <span className="truncate">{item.label}</span>
              {item.value === value && <Check size={15} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BusinessTypeSelect({
  value,
  onChange,
  options = [],
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);
  const items = [
    ["", "Select business type"],
    ...options.map((option) => [option, option]),
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="w-full h-11 flex items-center gap-2.5 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#102a56] dark:text-slate-100 text-[13px] font-medium cursor-pointer hover:border-[#b7cde8] dark:hover:border-[#375978] transition-colors"
        onClick={() => setOpen((current) => !current)}
      >
        <Tag size={17} className="text-[#5e7da9] dark:text-slate-400 shrink-0" />
        <span className="flex-1 text-left truncate">{value || "Select business type"}</span>
        <ChevronDown size={16} className={`shrink-0 text-[#5e7da9] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="app-dropdown-menu absolute left-0 top-[calc(100%+6px)] z-40 w-full max-h-60 overflow-y-auto p-1.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_16px_36px_rgba(20,51,91,0.16)] space-y-0.5">
          {items.map(([option, label]) => (
            <button
              type="button"
              key={option || "default"}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border-0 text-xs text-left cursor-pointer transition-colors ${
                option === value
                  ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] dark:text-blue-300 font-bold"
                  : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff] dark:hover:bg-[#132940]"
              }`}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
            >
              <span className="truncate">{label}</span>
              {option === value && <Check size={15} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MasterLeadsPage() {
  const { can } = usePermissions() || { can: () => false };
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    email: "",
    first: "",
    last: "",
    company: "",
    type: "",
    mailTimezone: "",
    mailLocalTime: "",
  });
  const [businessType, setBusinessType] = useState("All Business Types");
  const [status, setStatus] = useState("All Tracking Status");
  const [dateRange, setDateRange] = useState("Date Range");
  const [businessTypes, setBusinessTypes] = useState(defaultBusinessTypes);
  const [error, setError] = useState("");
  const [importReview, setImportReview] = useState(null);
  const uploadRef = useRef(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [todayAdded, setTodayAdded] = useState(0);
  const [savingTypeId, setSavingTypeId] = useState(null);
  const typeSavePending = useRef(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  useAutoRefresh(() => setReloadKey((value) => value + 1));

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (businessType !== "All Business Types") params.set("businessType", businessType);
    if (status !== "All Tracking Status") params.set("status", status);
    // Master Leads is the signed-in user's workspace. Company-wide leads are
    // available separately under Admin > Leads.
    params.set("limit", "100");
    if (dateRange !== "Date Range") { const now = new Date(); const start = new Date(now); if (dateRange === "Today") start.setHours(0, 0, 0, 0); if (dateRange === "Last 7 Days") start.setDate(now.getDate() - 6); if (dateRange === "This Month") start.setDate(1); params.set("startDate", start.toISOString().slice(0, 10)); params.set("endDate", now.toISOString().slice(0, 10)); }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    Promise.all([
      leadsApi.listMine(`?${params}`),
      leadsApi.listMine(`?startDate=${today.toISOString().slice(0, 10)}&endDate=${new Date().toISOString().slice(0, 10)}&limit=100`),
      businessTypesApi.list().catch(() => ({ data: [] })),
    ])
      .then(([response, todayResponse, typesResponse]) => {
        if (!active) return;

        const nextRows = (response.leads || []).map((item) => ({
          id: item.id,
          editValues: {
            email: item.email, firstName: item.firstName || "", lastName: item.lastName || "",
            company: item.company || "", type: item.type || "Email", tracking: item.tracking !== false,
            mailTimezone: item.mailTimezone || "", mailLocalTime: item.mailLocalTime || "",
          },
          email: item.email,
          first: item.firstName || "—",
          last: item.lastName || "—",
          company: item.company || "—",
          type: item.businessType || "—",
          mailTimezone: item.mailTimezone || "",
          mailLocalTime: item.mailLocalTime || "",
          tracking: item.trackingStatus || "Pending",
           owner: item.owner?.name || "—",
           addedDate: item.addedDate,
           added: item.addedDate ? new Date(item.addedDate).toLocaleString("en-IN", {
             dateStyle: "medium",
             timeStyle: "short",
           }) : "—",
        }));

        setRows(nextRows);
        setBusinessTypes([
          ...new Set([
            ...(typesResponse.data || []).map((type) => type.name).filter(Boolean),
            ...(response.filterOptions?.businessTypes || []),
          ]),
        ]);
        setTodayAdded((todayResponse.leads || []).length);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load leads.");
      });

    return () => {
      active = false;
    };
  }, [businessType, status, dateRange, reloadKey]);

  const visible = useMemo(
    () =>
      rows,
    [rows],
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const field = (key, label, Icon, placeholder, required = false) => (
    <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
      <b>
        {label} {required && <em className="not-italic text-rose-500">*</em>}
      </b>
      <span className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
        <Icon size={17} className="shrink-0" />
        <input
          className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
          value={form[key]}
          onChange={(event) => update(key, event.target.value)}
          placeholder={placeholder}
        />
      </span>
    </label>
  );

  const resetFilters = () => {
    setBusinessType("All Business Types");
    setStatus("All Tracking Status");
    setDateRange("Date Range");
    setPage(1);
  };

  const add = async () => {
    if (!form.email.trim()) {
      const message = "Please enter an email.";
      setError(message);
      showToast(message, "error");
      return;
    }

    if (!form.type.trim()) {
      const message = "Please select a business type.";
      setError(message);
      showToast(message, "error");
      return;
    }

    const emailError = validateLeadEmail(form.email);
    if (emailError) {
      setError(emailError);
      showToast(emailError, "error");
      return;
    }

    try {
      const payload = {
        firstName: form.first.trim(),
        lastName: form.last.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        businessType: form.type.trim(),
        mailTimezone: form.mailTimezone || "",
        mailLocalTime: form.mailLocalTime || "",
        tracking: true,
      };

      const response = await leadsApi.create(payload);
      setForm({ email: "", first: "", last: "", company: "", type: "" });
      setError("");
      setReloadKey((value) => value + 1);
      showToast(response.message || "Lead added successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to add lead.");
    }
  };

  const removeLead = async (leadId) => {
    if (!window.confirm("Delete this lead?")) return;

    try {
      await leadsApi.remove(leadId);
      setReloadKey((value) => value + 1);
      setError("");
      showToast("Lead deleted successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to delete lead.");
    }
  };
  const editLead = async (row) => {
    const email = window.prompt("Email", row.email); if (email === null) return;
    const firstName = window.prompt("First name", row.first === "—" ? "" : row.first); if (firstName === null) return;
    const lastName = window.prompt("Last name", row.last === "—" ? "" : row.last); if (lastName === null) return;
    const company = window.prompt("Company", row.company === "—" ? "" : row.company); if (company === null) return;
    const mailTimezone = window.prompt("Recipient timezone (blank for regular sending)", row.mailTimezone); if (mailTimezone === null) return;
    const mailLocalTime = window.prompt("Recipient local time HH:mm (blank for regular sending)", row.mailLocalTime); if (mailLocalTime === null) return;
    const emailError = validateLeadEmail(email);
    if (emailError) { setError(emailError); showToast(emailError, "error"); return; }
    try { await leadsApi.update(row.id, { email: email.trim().toLowerCase(), firstName, lastName, company, businessType: row.type, type: "Email", tracking: row.tracking !== "Skip", mailTimezone, mailLocalTime }); setReloadKey((value) => value + 1); setError(""); showToast("Lead updated successfully."); } catch (requestError) { setError(requestError.message || "Unable to update lead."); }
  };
  const changeBusinessType = async (row, value) => {
    if (typeSavePending.current || value === row.type) return;
    typeSavePending.current = true;
    setSavingTypeId(row.id);
    try {
      await leadsApi.update(row.id, { ...row.editValues, businessType: value });
      setRows((items) => items.map((item) => item.id === row.id ? { ...item, type: value } : item));
      setReloadKey((key) => key + 1);
      setError("");
      showToast("Business type updated successfully.");
    } catch (requestError) {
      const message = requestError.message || "Unable to update business type.";
      setError(message);
      showToast(message, "error");
    } finally {
      typeSavePending.current = false;
      setSavingTypeId(null);
    }
  };
  const saveInlineLead = async (id, changes) => {
    if (typeSavePending.current) throw new Error("Please wait for the current save to finish.");
    const row = rows.find((item) => item.id === id);
    if (!row) throw new Error("Lead is no longer available. Refresh and try again.");
    const values = Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value.trim()]));
    if (values.email !== undefined) {
      const message = validateLeadEmail(values.email);
      if (message) throw new Error(message);
      values.email = values.email.toLowerCase();
    }
    if (Object.entries(values).every(([key, value]) => value === row.editValues[key])) return;
    typeSavePending.current = true;
    setSavingTypeId(id);
    try {
      const updated = { ...row.editValues, ...values };
      await leadsApi.update(id, { ...updated, businessType: row.type });
      setRows((items) => items.map((item) => item.id === id ? {
        ...item, editValues: updated, email: updated.email, first: updated.firstName || "—",
        last: updated.lastName || "—", company: updated.company || "—",
      } : item));
      setReloadKey((key) => key + 1);
      setError(""); showToast("Lead updated successfully.");
    } finally {
      typeSavePending.current = false;
      setSavingTypeId(null);
    }
  };
  const inlineCell = (row, field, content) => can("editLead")
    ? <InlineLeadEdit row={row} field={field} disabled={savingTypeId !== null} onSave={saveInlineLead}>{content}</InlineLeadEdit>
    : content;
  const importExcel = async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const preview = await leadsApi.reviewImport(file);
      const warnings = preview.personalizationWarnings;
      const summary = (warnings?.sourceColumns || []).filter(column => column.emptyCount)
        .map(column => `${column.field}: ${column.emptyCount} empty source rows (${column.requirement})`).join("\n");
      setImportReview(preview);
      if ((summary || warnings?.unsupported?.length || preview.skipped) && !window.confirm(
        `Import review\n${summary}\n${preview.skipped} invalid/duplicate rows.\n${warnings?.affectedLeads || 0} leads need personalization review.\n${warnings?.unsupported?.length ? `Unsupported placeholders: ${warnings.unsupported.join(", ")}` : ""}\nImport valid rows? Required missing values will hold affected sends.`)) return;
      const response = await leadsApi.importExcel(file);
      setError(""); showToast(response.message || "Excel import completed."); setReloadKey(value => value + 1);
    } catch (requestError) { setError(requestError.message || "Unable to import Excel file."); }
    finally { event.target.value = ""; }
  };
  const exportExcel = async () => { try { const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:3000/api"}/leads/export-excel`, { credentials: "include" }); if (!response.ok) throw new Error("Unable to download Excel file."); const url=URL.createObjectURL(await response.blob()); const link=document.createElement("a"); link.href=url; link.download="leads.xlsx"; link.click(); URL.revokeObjectURL(url); showToast("Excel file downloaded successfully."); } catch (requestError) { const message = requestError.message || "Unable to download Excel file."; setError(message); showToast(message, "error"); } };

  return (
    <section className="max-w-[1600px] mx-auto space-y-5 text-[#102a56] dark:text-slate-100">
      {can("createLead") && (
        <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#dce6f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-center gap-4 mb-5 pb-4 border-b border-[#edf2f8] dark:border-[#1e354b]">
            <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
              <UsersRound size={28} />
            </i>
            <span className="min-w-0 flex-1">
              <h3 className="m-0 text-xl font-extrabold tracking-[-0.4px] text-[#0d1f42] dark:text-white">New Lead Entry</h3>
              <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">Add a new lead to your system.</p>
            </span>
            <aside className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              <div>
                <strong className="block text-xs font-bold text-emerald-800 dark:text-emerald-300">Ready to add leads</strong>
                <small className="block text-[11px] text-emerald-700/80 dark:text-emerald-300/80">Data will be saved securely</small>
              </div>
            </aside>
          </div>
          <div className="grid grid-cols-4 max-[1200px]:grid-cols-2 max-[640px]:grid-cols-1 gap-4 items-end">
            {field("email", "Email ID", Mail, "Enter email address", true)}
            {field("first", "First Name", UserRound, "Enter first name")}
            {field("last", "Last Name", UserRound, "Enter last name")}
            {field("company", "Company Name", Building2, "Enter company name")}
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
              <b>Business Type <em className="not-italic text-rose-500">*</em></b>
              <BusinessTypeSelect
                value={form.type}
                onChange={(value) => update("type", value)}
                options={businessTypes}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
              <b>Recipient timezone <small className="font-medium text-[#7285a5] dark:text-slate-400">(optional)</small></b>
              <span className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
                <Globe2 size={18} aria-hidden="true" />
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                  value={form.mailTimezone || ""}
                  onChange={e => update("mailTimezone", e.target.value)}
                  placeholder="Asia/Kolkata"
                  list="recipient-timezones"
                />
              </span>
            </label>
            <datalist id="recipient-timezones">{(Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : ["Asia/Kolkata", "Europe/London", "America/New_York"]).map(zone => <option key={zone} value={zone} />)}</datalist>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
              <b>Recipient local send time <small className="font-medium text-[#7285a5] dark:text-slate-400">(optional)</small></b>
              <span className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
                <Clock3 size={18} aria-hidden="true" />
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100"
                  type="time"
                  value={form.mailLocalTime || ""}
                  onChange={e => update("mailLocalTime", e.target.value)}
                />
              </span>
            </label>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-[13px] font-bold cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)] hover:brightness-105 active:scale-[0.98] transition-all"
              onClick={add}
            >
              <Plus size={20} /> Add Lead
            </button>
          </div>
        </section>
      )}

      <div className="p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_6px_18px_rgba(20,51,91,0.04)]">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={status}
            onChange={setStatus}
            items={statusOptions}
            Icon={BarChart3}
          />
          <Select
            value={dateRange}
            onChange={setDateRange}
            items={["Date Range", "Today", "Last 7 Days", "This Month"]}
            Icon={CalendarDays}
          />
          <Select
            value={businessType}
            onChange={setBusinessType}
            items={["All Business Types", ...businessTypes]}
            Icon={Tag}
          />

          <div className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#132940]">
            <div className="grid place-items-center w-7 h-7 rounded-lg bg-[#e0ecff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
              <CalendarDays size={16} />
            </div>
            <div className="leading-tight">
              <span className="block text-[10px] font-semibold text-[#6d82a3] dark:text-slate-400">Today Added</span>
              <strong className="block text-sm font-extrabold text-[#102a56] dark:text-white">{todayAdded}</strong>
            </div>
          </div>

          {can("importLeads") && (
            <button
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors"
              onClick={() => uploadRef.current?.click()}
            >
              <FileUp size={17} className="text-[#2563eb] dark:text-blue-400" /> Excel Upload
            </button>
          )}
          {can("importLeads") && <input ref={uploadRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={importExcel} />}

          {can("exportLeads") && (
            <button
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#0f9f6e,#059669)] text-white text-xs font-bold cursor-pointer shadow-[0_4px_12px_rgba(5,150,105,0.22)] hover:brightness-105 transition-all"
              onClick={exportExcel}
            >
              <Download size={17} /> Download Excel File
            </button>
          )}
          <button
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 text-xs font-bold cursor-pointer hover:text-[#102a56] hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors ml-auto"
            onClick={resetFilters}
          >
            <span>↻</span> Reset
          </button>
        </div>
      </div>

      {error && (
        <p className="px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
      {importReview && (
        <section className="p-4 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200 space-y-1.5" aria-label="Import validation summary">
          <h3 className="m-0 text-sm font-bold">Import review</h3>
          <p className="m-0">{importReview.totalRows} source rows; {importReview.eligibleRows} eligible; {importReview.skipped} invalid/duplicate rows.</p>
          <ul className="m-0 pl-4 list-disc">{(importReview.personalizationWarnings?.sourceColumns || []).map(column => <li key={column.field}>{column.field}: {column.emptyCount} empty rows — {column.requirement} in active/scheduled templates</li>)}</ul>
          <p className="m-0 font-semibold">{importReview.personalizationWarnings?.affectedLeads || 0} eligible leads need review before affected sequences can send.</p>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        {can("editLead") && (
          <p className="m-0 px-5 py-2.5 border-b border-[#edf2f8] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940] text-xs font-medium text-[#5e7da9] dark:text-slate-300">
            ✎ Click Email, Name or Company to edit. Press Enter to save or Escape to cancel.
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">
                  <input className="w-4 h-4 accent-[#2563eb] rounded cursor-pointer" type="checkbox" />
                </th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Email</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Company</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Business Type</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Tracking</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Added</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {pageRows.map((row, index) => {
                const initials =
                  `${String(row.first || "").charAt(0) || "N"}${String(row.last || "").charAt(0) || "A"}`.toUpperCase();
                const trackKey = String(row.tracking).toLowerCase().replace(/\s+/g, "-");
                const trackTone = MASTER_TRACKING_TONES[trackKey] || MASTER_TRACKING_TONES.pending;
                return (
                  <tr key={row.id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <input className="w-4 h-4 accent-[#2563eb] rounded cursor-pointer" type="checkbox" />
                    </td>
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{(currentPage - 1) * pageSize + index + 1}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {inlineCell(row, "email", (
                        <span className="inline-flex items-center gap-2 font-medium text-[#102a56] dark:text-slate-100">
                          <Mail size={16} className="text-[#2563eb] dark:text-blue-400 shrink-0" />
                          {row.email}
                        </span>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {inlineCell(row, "name", (
                        <span className="inline-flex items-center gap-2.5">
                          <i className="grid place-items-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] not-italic font-extrabold shrink-0">
                            {initials}
                          </i>
                          <strong className="font-bold text-[#102a56] dark:text-slate-100">
                            {row.first} {row.last}
                          </strong>
                        </span>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {inlineCell(row, "company", (
                        <span className="inline-flex items-center gap-2 text-[#31527f] dark:text-slate-300">
                          <Building2 size={16} className="text-[#6d82a3] shrink-0" />
                          {row.company}
                        </span>
                      ))}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {can("editLead") ? (
                        <div className="inline-flex items-center gap-2">
                          <select
                            className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-xs font-semibold text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb]"
                            aria-label={`Business type for ${row.email}`}
                            value={row.type}
                            disabled={savingTypeId !== null}
                            onChange={(event) => changeBusinessType(row, event.target.value)}
                          >
                            {[...new Set([row.type, ...businessTypes])].map((value) => (
                              <option key={value} value={value}>{value}</option>
                            ))}
                          </select>
                          {savingTypeId === row.id && <small className="text-[11px] text-[#2563eb] dark:text-blue-400 font-semibold" role="status">Saving…</small>}
                        </div>
                      ) : (
                        <b className="inline-block px-2.5 py-1 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold">
                          {row.type}
                        </b>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <b className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${trackTone}`}>
                        <i className="w-1.5 h-1.5 rounded-full bg-current" /> {row.tracking}
                      </b>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 text-[#5e7da9] dark:text-slate-400">
                        <CalendarDays size={17} className="shrink-0" />
                        <span>
                          {row.added.split("\n").map((text) => (
                            <small key={text} className="block text-[11px] leading-tight">{text}</small>
                          ))}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1.5">
                        {can("viewLeadDetails") && (
                          <button
                            type="button"
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
                            aria-label="View lead"
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        {can("editLead") && (
                          <button
                            type="button"
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/20 transition-colors"
                            onClick={() => editLead(row)}
                            aria-label="Edit lead"
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        {can("deleteLead") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                            onClick={() => removeLead(row.id)}
                            aria-label="Delete lead"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
                          aria-label="More lead actions"
                        >
                          <MoreVertical size={16} />
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!pageRows.length && (
                <tr>
                  <td colSpan={9} className="py-12 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    No leads match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {visible.length ? (currentPage - 1) * pageSize + 1 : 0} to {Math.min(currentPage * pageSize, visible.length)} of {visible.length} leads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              disabled={currentPage === 1}
              onClick={() => setPage((value) => value - 1)}
            >
              ‹
            </button>
            <b className="grid place-items-center min-w-8 h-8 px-2.5 rounded-lg bg-[#2563eb] text-white font-bold">
              {currentPage}
            </b>
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              disabled={currentPage >= pageCount}
              onClick={() => setPage((value) => value + 1)}
            >
              ›
            </button>
            <button className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-semibold">
              10 / page ⌄
            </button>
          </span>
        </footer>
      </section>
    </section>
  );
}
