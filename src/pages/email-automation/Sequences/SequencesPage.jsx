import { SequencePreviewCard } from "./SequencePreviewCard";
import { normalizeSequenceActionLinks } from "../../../utils/sequenceActionLinks";
import {
  CalendarDays,
  BriefcaseBusiness,
  Check,
  Info,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../config/routes";
import { sequencesApi } from "../../../api/sequences.api";
import { usePermissions } from "../../../hooks/usePermissions";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { UserFilter } from "../../../components/UserFilter/UserFilter";
import { FilterPicker } from "../../../components/UserFilter/FilterPicker";

const SEQ_STATUS_TONES = {
  active: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  draft: "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300",
  scheduled: "bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  paused: "bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  completed: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
};

const SEQ_AVATAR_TONES = {
  purple: "bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
};

const initialSequences = [
  [
    "A Personal Invitation from High Custom",
    "B2C",
    0,
    "Abhi Khupse",
    "AK",
    "purple",
    "16 Sept 2026, 17:09",
    "Active",
  ],
  [
    "A quick introduction from High Custom Jewellers",
    "B2C",
    0,
    "High Custom",
    "HC",
    "purple",
    "8 Sept 2026, 13:34",
    "Draft",
  ],
  [
    "Your chain should not look like everyone else's.",
    "B2C",
    1,
    "High Custom",
    "HC",
    "purple",
    "7 Sept 2026, 17:03",
    "Schedule",
  ],
  [
    "The ring arrived broken. It did not leave that way.",
    "B2C",
    1,
    "High Custom",
    "HC",
    "purple",
    "7 Sept 2026, 17:00",
    "Paused",
  ],
  [
    "You can design your own jewellery. Most people do not...",
    "B2C",
    0,
    "High Custom",
    "HC",
    "purple",
    "7 Sept 2026, 16:55",
    "Active",
  ],
  [
    "Discover jewellery crafted for every special moment",
    "B2C",
    0,
    "Abhishek Khupse",
    "AK",
    "gold",
    "1 Sept 2026, 16:06",
    "Schedule",
  ],
  [
    "Last Chance - Do not Miss Our Exclusive Collection",
    "B2C",
    1,
    "Abhishek Khupse",
    "AK",
    "gold",
    "27 Aug 2026, 11:14",
    "Draft",
  ],
  [
    "Jewellery crafted for your special moments",
    "B2C",
    0,
    "Akshay Solanki",
    "AS",
    "purple",
    "26 Aug 2026, 15:17",
    "Paused",
  ],
  [
    "A quick follow-up from High Custom Jewellers",
    "B2C",
    1,
    "Abhishek Khupse",
    "AK",
    "gold",
    "26 Aug 2026, 09:33",
    "Active",
  ],
].map(
  (
    [subject, businessType, gapDays, owner, initials, tone, createdAt, status],
    index,
  ) => ({
    id: index + 1,
    subject,
    businessType,
    gapDays,
    owner,
    initials,
    tone,
    createdAt,
    status,
  }),
);

const selectOptions = {
  user: ["All Users", "Abhi Khupse", "High Custom", "Akshay Solanki"],
  businessType: ["All Business Types", "B2C", "B2B"],
  status: ["All Statuses", "Active", "Draft", "Schedule", "Paused"],
};

export function SequencesPage({ master = false }) {
  const { can } = usePermissions() || { can: () => false };
  const navigate = useNavigate();
  const [viewingSequence, setViewingSequence] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewRequest = useRef(0);
  const [query, setQuery] = useState("");
  const [user, setUser] = useState("");
  const [businessType, setBusinessType] = useState("All Business Types");
  const [status, setStatus] = useState("");
  const [dateRange, setDateRange] = useState("Date Range");
  const [sequences, setSequences] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const loadingRef = useRef(false);
  const [businessTypes, setBusinessTypes] = useState([]);
  const [owners, setOwners] = useState([]);
  const [editingSequence, setEditingSequence] = useState(null);
  const [creatingSequence, setCreatingSequence] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useAutoRefresh(() => { if (!loadingRef.current) setRefreshKey((value) => value + 1); });
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    loadingRef.current = true;
    setLoading(true);
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    const params = new URLSearchParams({ limit: "100", summary: "true" });
    if (query.trim()) params.set("search", query.trim());
    if (!master && user) params.set("userId", user);
    if (businessType !== "All Business Types")
      params.set("businessType", businessType);
    if (status) params.set("status", status);
    const now = new Date();
    const start = new Date(now);
    if (dateRange === "Today") start.setHours(0, 0, 0, 0);
    if (dateRange === "Last 7 Days") start.setDate(now.getDate() - 6);
    if (dateRange === "Last 30 Days") start.setDate(now.getDate() - 29);
    if (dateRange !== "Date Range") {
      params.set("startDate", start.toISOString().slice(0, 10));
      params.set("endDate", now.toISOString().slice(0, 10));
    }
    (master
      ? sequencesApi.listMine(`?${params}`, { signal: controller.signal })
      : sequencesApi.list(`?${params}`, { signal: controller.signal })
    )
      .then((response) => {
        if (!active) return;
        const tones = ["purple", "gold"];
        setSequences(
          (response.data || []).map((item, index) => {
            const owner = item.owner?.name || "—";
            return {
              raw: item,
              id: item._id,
              subject: String(item.subject || "Untitled sequence"),
              step: item.step || 1,
              variant: item.variant || "A",
              businessType: item.businessType || "—",
              gapDays: item.gapDays || 0,
              content: item.content || "",
              scheduledAt: item.scheduledAt || "",
              owner,
              ownerId: item.owner?.id || "",
              initials: owner
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
              tone: tones[index % tones.length],
              createdAt: new Date(item.createdAt).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              }),
              status: item.status
                ? `${item.status[0].toUpperCase()}${item.status.slice(1)}`
                : "Draft",
            };
          }),
        );
        setBusinessTypes(response.filterOptions?.businessTypes || []);
        setOwners(master ? [] : response.filterOptions?.users || []);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.name === "AbortError" ? "Sequences are taking too long to load. Please retry." : requestError.message || "Unable to load sequences.");
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) { loadingRef.current = false; setLoading(false); }
      });
    return () => { active = false; controller.abort(); window.clearTimeout(timeout); };
  }, [master, query, user, businessType, status, dateRange, refreshKey]);
  const visibleSequences = sequences;
  const clearFilters = () => {
    setQuery("");
    if (!master) setUser("");
    setBusinessType("All Business Types");
    setStatus("");
    setDateRange("Date Range");
  };
  const deleteSequence = async (id) => {
    if (!window.confirm("Delete this sequence?")) return;
    try {
      await (master ? sequencesApi.removeMine(id) : sequencesApi.remove(id));
      setSequences((current) =>
        current.filter((sequence) => sequence.id !== id),
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to delete sequence.");
    }
  };
  const closePreview = () => {
    previewRequest.current += 1;
    setViewingSequence(null);
    setPreviewLoading(false);
  };
  useEffect(() => {
    if (!viewingSequence) return;
    const onKey = event => { if (event.key === "Escape") closePreview(); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKey); };
  }, [viewingSequence]);
  const openPreview = async (sequence) => {
    const request = ++previewRequest.current;
    setViewingSequence({ subject: sequence.subject });
    setPreviewLoading(true);
    try {
      const params = `?sequenceId=${encodeURIComponent(sequence.id)}&limit=1`;
      const response = await (master ? sequencesApi.listMine(params) : sequencesApi.list(params));
      if (request !== previewRequest.current) return;
      const fullSequence = response.data?.[0];
      if (!fullSequence) throw new Error("Sequence is no longer available. Refresh the list.");
      setViewingSequence(fullSequence);
    } catch (requestError) {
      if (request !== previewRequest.current) return;
      closePreview();
      setError(requestError.message || "Unable to load sequence preview.");
    } finally { if (request === previewRequest.current) setPreviewLoading(false); }
  };
  const openEdit = async (sequence) => {
    try {
      const params = `?sequenceId=${encodeURIComponent(sequence.id)}&limit=1`;
      const response = await (master ? sequencesApi.listMine(params) : sequencesApi.list(params));
      const fullSequence = response.data?.[0];
      if (!fullSequence) throw new Error("Sequence is no longer available. Refresh the list.");
      navigate(ROUTES.createMasterSequence, { state: { editSequence: fullSequence } });
    } catch (requestError) { setError(requestError.message || "Unable to open sequence."); }
  };
  const openCreate = () => {
    navigate(ROUTES.createMasterSequence);
  };
  const saveEdit = async (event) => {
    event.preventDefault();
    try {
      await (master
        ? sequencesApi.updateMine(editingSequence, {
            ...editForm,
            status: editForm.status.toLowerCase(),
            scheduledAt:
              editForm.status.toLowerCase() === "scheduled" &&
              editForm.scheduledAt
                ? new Date(editForm.scheduledAt).toISOString()
                : null,
          })
        : sequencesApi.update(editingSequence, {
            ...editForm,
            status: editForm.status.toLowerCase(),
          }));
      setSequences((current) =>
        current.map((sequence) =>
          sequence.id === editingSequence
            ? {
                ...sequence,
                ...editForm,
                gapDays: Number(editForm.gapDays) || 0,
              }
            : sequence,
        ),
      );
      setEditingSequence(null);
      setEditForm(null);
    } catch (requestError) {
      setError(requestError.message || "Unable to save sequence.");
    }
  };
  const copySequence = () => navigate(ROUTES.createMasterSequence);
  return (
    <section className="max-w-[1600px] mx-auto space-y-5 text-[#102a56] dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.6px] text-[#0d1f42] dark:text-white">
            {master ? "Sequence List" : "Sequences - All Users"}
          </h1>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            {master
              ? "Manage your automated email campaign sequences."
              : "View and manage sequences created by all users across the platform."}
          </p>
        </div>
        {master && can("createSequence") && (
          <button
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)] hover:brightness-105 active:scale-[0.98] transition-all"
            type="button"
            onClick={openCreate}
          >
            <Plus size={18} /> Create Sequence
          </button>
        )}
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-[62px] px-4 rounded-[14px] border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 shadow-[0_7px_18px_rgba(24,59,112,0.045)] focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={18} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by subject, content or keywords..."
          />
        </label>
        {!master && <UserFilter value={user} onChange={setUser} options={[{ value: "", label: "All Users", name: "All Users" }, ...owners.map((item) => ({ value: item.id, label: item.name, name: item.name, email: item.email, profileImage: item.profileImage, role: item.role }))]} />}
        <FilterPicker label="Business type" icon={BriefcaseBusiness} value={businessType} onChange={setBusinessType} options={["All Business Types", ...businessTypes]} />
        <FilterPicker label="Status" icon={Info} value={status} onChange={setStatus} options={[{ value: "", label: "All Statuses" }, { value: "active", label: "Active" }, { value: "draft", label: "Draft" }, { value: "scheduled", label: "Scheduled" }, { value: "paused", label: "Paused" }, { value: "completed", label: "Completed" }]} />
        <FilterPicker label="Date range" icon={CalendarDays} value={dateRange} onChange={setDateRange} options={["Date Range", "Today", "Last 7 Days", "Last 30 Days"]} />
        <button
          className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 text-xs font-bold cursor-pointer hover:text-[#102a56] hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors"
          type="button"
          onClick={clearFilters}
        >
          <RefreshCcw size={15} /> Clear
        </button>
      </div>
      {error && (
        <p className="px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium" role="alert">
          {error}{" "}
          <button type="button" className="ml-2 underline font-bold border-0 bg-transparent text-current cursor-pointer" onClick={() => setRefreshKey(value => value + 1)}>Retry</button>
        </p>
      )}
      {loading && <p className="text-xs text-[#6d82a3] dark:text-slate-400" role="status">Loading sequences...</p>}
      <div className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Subject</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Step / Variant</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Gap Days</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Business Type</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Status</th>
                {!master && <th className="py-3.5 px-4 font-bold whitespace-nowrap">Owner</th>}
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Created At</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {visibleSequences.map((sequence, index) => {
                const statusKey = sequence.status.toLowerCase();
                const statusTone = SEQ_STATUS_TONES[statusKey] || SEQ_STATUS_TONES.draft;
                const avatarTone = SEQ_AVATAR_TONES[sequence.tone] || SEQ_AVATAR_TONES.blue;
                return (
                  <tr key={sequence.id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{index + 1}</td>
                    <td className="py-3.5 px-4 max-w-[280px]">
                      <div className="font-bold text-[#102a56] dark:text-slate-100 truncate" title={sequence.subject}>
                        {sequence.subject}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-[11px] font-bold">
                        Step {sequence.step || 1} · {sequence.variant || "A"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{sequence.gapDays}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold">
                        {sequence.businessType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${statusTone}`}>
                        <i className="w-1.5 h-1.5 rounded-full bg-current" />
                        {sequence.status}
                      </span>
                    </td>
                    {!master && (
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <i className={`grid place-items-center w-7 h-7 rounded-full text-[10px] not-italic font-extrabold shrink-0 ${avatarTone}`}>
                            {sequence.initials}
                          </i>
                          <span className="font-semibold text-[#102a56] dark:text-slate-100">
                            {sequence.owner}
                          </span>
                        </div>
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} /> {sequence.createdAt}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {can("viewSequences") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
                            type="button"
                            aria-label={`View ${sequence.subject}`}
                            onClick={() => openPreview(sequence)}
                          >
                            <Eye size={16} />
                          </button>
                        )}
                        {can("editSequence") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/20 transition-colors"
                            type="button"
                            aria-label={`Edit ${sequence.subject}`}
                            onClick={() => openEdit(sequence)}
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        {can("duplicateSequence") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors"
                            type="button"
                            aria-label={`Duplicate ${sequence.subject}`}
                            onClick={() => copySequence(sequence)}
                          >
                            <Copy size={15} />
                          </button>
                        )}
                        {can("deleteSequence") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                            type="button"
                            aria-label={`Delete ${sequence.subject}`}
                            onClick={() => deleteSequence(sequence.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && !visibleSequences.length && (
                <tr>
                  <td colSpan={master ? 8 : 9} className="py-12 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    No sequences match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing 1 to {visibleSequences.length} of {sequences.length}{" "}
            sequences
          </span>
          <div className="flex items-center gap-1.5">
            <button
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer"
              type="button"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <button className="min-w-8 h-8 px-2.5 rounded-lg border border-transparent bg-[#2563eb] text-white font-bold" type="button">
              1
            </button>
            <button
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer"
              type="button"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
            <select className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-semibold outline-none" defaultValue="10">
              <option>10 / page</option>
              <option>25 / page</option>
            </select>
          </div>
        </footer>
      </div>
      {viewingSequence && (
        <div className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]" onMouseDown={closePreview}>
          <div className="relative w-[min(920px,100%)] max-h-[92vh] overflow-y-auto rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] p-5 shadow-2xl outline-none" role="dialog" aria-modal="true" aria-label="Sequence Preview" tabIndex={-1} ref={node => node?.focus()} onMouseDown={event => event.stopPropagation()}>
            <button type="button" className="absolute top-4 right-4 z-10 grid place-items-center w-9 h-9 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer" aria-label="Close sequence preview" onClick={closePreview}><X size={18} /></button>
            {previewLoading ? <div className="py-12 text-center text-sm text-[#6d82a3] dark:text-slate-400" role="status">Loading sequence preview…</div> : (
              <SequencePreviewCard key={viewingSequence._id} saved
                form={{ subject: viewingSequence.subject, logoPosition: String(viewingSequence.brand?.logoPosition || "center").toLowerCase(), whatsapp: viewingSequence.actionLinks?.whatsapp?.url || "", primaryCtas: normalizeSequenceActionLinks(viewingSequence.actionLinks?.links) }}
                brand={viewingSequence.brand?.logoUrl || ""} hero={viewingSequence.heroImage?.url || ""}
                heroHref={/^https?:\/\//i.test(viewingSequence.heroImage?.link || "") ? viewingSequence.heroImage.link : ""}
                content={viewingSequence.content || ""} />
            )}
          </div>
        </div>
      )}
      {(editingSequence || creatingSequence) && editForm && (
        <div
          className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]"
          role="presentation"
          onMouseDown={() => {
            setEditingSequence(null);
            setCreatingSequence(false);
          }}
        >
          <form
            className="w-[min(540px,100%)] overflow-hidden rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-2xl p-6 space-y-4"
            onSubmit={saveEdit}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3 pb-3 border-b border-[#edf2f8] dark:border-[#1e354b]">
              <div>
                <span className="block text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#2563eb] dark:text-blue-400">
                  {creatingSequence ? "New sequence" : "Edit sequence"}
                </span>
                <h2 className="m-0 mt-1 text-lg font-extrabold text-[#102a56] dark:text-white">
                  {creatingSequence
                    ? "Create a new sequence"
                    : "Update sequence details"}
                </h2>
              </div>
              <button
                type="button"
                className="grid place-items-center w-8 h-8 rounded-lg border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] cursor-pointer"
                aria-label="Close edit dialog"
                onClick={() => {
                  setEditingSequence(null);
                  setCreatingSequence(false);
                }}
              >
                <X size={18} />
              </button>
            </header>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
              Subject
              <input
                className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
                value={editForm.subject}
                onChange={(event) =>
                  setEditForm({ ...editForm, subject: event.target.value })
                }
              />
            </label>
            <div className="grid grid-cols-3 max-[540px]:grid-cols-1 gap-3">
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                Status
                <select
                  className="h-11 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none"
                  value={editForm.status}
                  onChange={(event) =>
                    setEditForm({ ...editForm, status: event.target.value })
                  }
                >
                  {selectOptions.status.slice(1).map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                Business type
                <select
                  className="h-11 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none"
                  value={editForm.businessType}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      businessType: event.target.value,
                    })
                  }
                >
                  {selectOptions.businessType.slice(1).map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                Gap days
                <input
                  className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none"
                  type="number"
                  min="0"
                  value={editForm.gapDays}
                  onChange={(event) =>
                    setEditForm({ ...editForm, gapDays: event.target.value })
                  }
                />
              </label>
            </div>
            <footer className="flex justify-end gap-2.5 pt-3 border-t border-[#edf2f8] dark:border-[#1e354b]">
              <button
                type="button"
                className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer"
                onClick={() => {
                  setEditingSequence(null);
                  setCreatingSequence(false);
                }}
              >
                Cancel
              </button>
              <button
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer"
                type="submit"
              >
                <Check size={16} />{" "}
                {creatingSequence ? "Create Sequence" : "Save changes"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
