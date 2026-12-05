import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock3,
  Eye,
  Filter,
  Eye as EyeIcon,
  Mail,
  Pencil,
  Reply,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { leadsApi } from "../../../api/leads.api";
import { usePermissions } from "../../../hooks/usePermissions";
import { UserFilter } from "../../../components/UserFilter/UserFilter";
import { FilterPicker } from "../../../components/UserFilter/FilterPicker";

const LEAD_STATUS_BADGE_TONES = {
  pending: "bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  sent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  seen: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  opened: "bg-purple-50 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300",
  replied: "bg-green-50 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  interested: "bg-sky-50 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  "not-interested": "bg-orange-50 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  failed: "bg-rose-50 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
};
const seed = [
  [
    "abhi.khupse1009@gmail.com",
    "AK",
    "Abhi Khupse",
    "Pending",
    "Abhishek",
    "Khupse",
    "High Custom",
    "16 Sept 2026, 16:54",
  ],
  [
    "jems@highcustomjewellers.com",
    "HC",
    "High Custom",
    "Interested",
    "-",
    "-",
    "-",
    "9 Sept 2026, 12:47",
  ],
  [
    "abhi.khupse2001@gmail.com",
    "HC",
    "High Custom",
    "Pending",
    "-",
    "-",
    "-",
    "9 Sept 2026, 12:45",
  ],
  [
    "jemis@highcustomjewellers.com",
    "HC",
    "High Custom",
    "Sent",
    "-",
    "-",
    "-",
    "9 Sept 2026, 11:12",
  ],
  [
    "info@highcustomjewellers.com",
    "HC",
    "High Custom",
    "Replied",
    "-",
    "-",
    "High Custom Jewellers",
    "9 Sept 2026, 11:05",
  ],
  [
    "abhi.khupse1009@gmail.com",
    "HC",
    "High Custom",
    "Seen",
    "-",
    "-",
    "-",
    "9 Sept 2026, 10:03",
  ],
  [
    "abhi.khupsegamer@gmail.com",
    "HC",
    "High Custom",
    "Not Interested",
    "Abhishek",
    "—",
    "—",
    "8 Sept 2026, 13:56",
  ],
  [
    "it.highcustomjewellers@gmail.com",
    "HC",
    "High Custom",
    "Failed",
    "Akshay",
    "—",
    "—",
    "8 Sept 2026, 13:50",
  ],
  [
    "manjnwalamurtaza@gmail.com",
    "AK",
    "High Custom",
    "Pending",
    "Murtaza",
    "Manjnwala",
    "—",
    "8 Sept 2026, 13:35",
  ],
  [
    "it02.highcustomjewellers@gmail.com",
    "HC",
    "High Custom",
    "Sent",
    "High Custom",
    "Jewellers IT 02",
    "—",
    "8 Sept 2026, 13:35",
  ],
].map((x, i) => ({
  id: i + 1,
  email: x[0],
  initials: x[1],
  owner: x[2],
  status: x[3],
  first: x[4],
  last: x[5],
  company: x[6],
  created: x[7],
}));
function Select({ value, set, items, Icon }) {
  const [open, setOpen] = useState(false);
  const selectRef = useRef(null);
  useClickOutside(selectRef, () => setOpen(false), open);
  const options = items.map((item) =>
    typeof item === "string" ? { value: item, label: item } : item,
  );
  const selected = options.find((item) => item.value === value) ?? options[0];
  return (
    <div className="lead-select-menu" ref={selectRef}>
      <button
        type="button"
        className={open ? "is-open" : ""}
        onClick={() => setOpen((state) => !state)}
      >
        <Icon size={18} />
        <span>{selected?.label || ""}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="lead-select-menu__options app-dropdown-menu">
          {options.map((item) => (
            <button
              type="button"
              key={item.value}
              className={item.value === value ? "is-selected" : ""}
              onClick={() => {
                set(item.value);
                setOpen(false);
              }}
            >
              <span>{item.label}</span>
              {item.value === value && "✓"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function LeadsPage() {
  const { can } = usePermissions() || { can: () => false };
  const [leads, setLeads] = useState([]),
    [query, setQuery] = useState(""),
    [owner, setOwner] = useState(""),
    [status, setStatus] = useState("All Tracking Status"),
    [date, setDate] = useState("Date Range"),
    [error, setError] = useState(""),
    [owners, setOwners] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const editDialog = useRef(null);
  const editTrigger = useRef(null);
  useEffect(() => {
    if (editing && !editDialog.current.open) editDialog.current.showModal();
  }, [editing]);
  const closeEdit = () => {
    if (saving) return;
    setEditing(null);
    editTrigger.current?.focus();
  };
  const saveEdit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setEditError("");
    try {
      await leadsApi.updateAdmin(editing.id, {
        email: editing.email.trim().toLowerCase(),
        firstName: editing.firstName.trim(),
        lastName: editing.lastName.trim(),
        company: editing.company.trim(),
      });
      setEditing(null);
      editTrigger.current?.focus();
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setEditError(requestError.message || "Unable to update lead.");
    } finally {
      setSaving(false);
    }
  };
  const removeLead = async (lead) => {
    if (deletingId || !window.confirm(`Delete lead ${lead.email}?`)) return;
    setDeletingId(lead.id);
    try {
      await leadsApi.removeAdmin(lead.id);
      setLeads((items) => items.filter((item) => item.id !== lead.id));
      setError("");
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message || "Unable to delete lead.");
    } finally {
      setDeletingId(null);
    }
  };
  useAutoRefresh(() => setRefreshKey((value) => value + 1));
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ limit: "100" });
    if (query.trim()) params.set("search", query.trim());
    if (owner) params.set("userId", owner);
    const statusMap = {
      Pending: "pending",
      Sent: "sent",
      Seen: "seen",
      Replied: "replied",
      Interested: "interested",
      "Not Interested": "not-interested",
      Failed: "failed",
      Skip: "skip",
    };
    if (statusMap[status]) params.set("status", statusMap[status]);
    const now = new Date();
    const start = new Date(now);
    if (date === "Today") start.setHours(0, 0, 0, 0);
    if (date === "Last 7 Days") start.setDate(now.getDate() - 6);
    if (date === "This Month") start.setDate(1);
    if (date !== "Date Range") {
      params.set("startDate", start.toISOString().slice(0, 10));
      params.set("endDate", now.toISOString().slice(0, 10));
    }
    leadsApi
      .list(`?${params}`)
      .then((response) => {
        if (!active) return;
        setLeads(
          (response.leads || []).map((item) => {
            const owner = item.owner?.name || "—";
            return {
              id: item.id,
              email: item.email,
              firstName: item.firstName || "",
              lastName: item.lastName || "",
              companyValue: item.company || "",
              initials: owner
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
              owner,
              status: item.trackingStatus || "Pending",
              first: item.firstName || "—",
              last: item.lastName || "—",
              company: item.company || "—",
              type: item.businessType || "—",
              created: new Date(item.createdAt).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            };
          }),
        );
        setOwners(response.filterOptions?.users || []);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load leads.");
      });
    return () => {
      active = false;
    };
  }, [query, owner, status, date, refreshKey]);
  const visible = useMemo(() => leads, [leads]);
  const reset = () => {
    setQuery("");
    setOwner("");
    setStatus("All Tracking Status");
    setDate("Date Range");
  };
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      <header className="flex items-center gap-4 mb-5">
        <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
          <UsersRound size={28} />
        </i>
        <div>
          <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">Leads</h2>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            View and manage all your leads, their tracking status and activity.
          </p>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-[62px] px-4 rounded-[14px] border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 shadow-[0_7px_18px_rgba(24,59,112,0.045)] focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={19} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email, name, company..."
          />
        </label>
        <UserFilter value={owner} onChange={setOwner} options={[{ value: "", label: "All Users", name: "All Users" }, ...owners.map((item) => ({ value: item.id, label: item.name, name: item.name, email: item.email, profileImage: item.profileImage, role: item.role }))]} />
        <FilterPicker label="Tracking status" icon={Filter} value={status} onChange={setStatus} options={["All Tracking Status", "Pending", "Sent", "Seen", "Replied", "Interested", "Not Interested", "Failed"]} />
        <FilterPicker label="Date range" icon={CalendarDays} value={date} onChange={setDate} options={["Date Range", "Today", "Last 7 Days", "This Month"]} />
        <button
          className="h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 text-xs font-bold cursor-pointer hover:text-[#102a56] hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors"
          onClick={reset}
        >
          Reset
        </button>
      </div>
      {error && (
        <p className="mb-4 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Email</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Business Type</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Owner</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Tracking Status</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">First Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Last Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Company</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Created At</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {visible.map((x, i) => {
                const statusKey = x.status.toLowerCase().replace(/\s+/g, "-");
                const statusTone = LEAD_STATUS_BADGE_TONES[statusKey] || LEAD_STATUS_BADGE_TONES.pending;
                return (
                  <tr key={x.id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{i + 1}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#102a56] dark:text-slate-100 whitespace-nowrap">{x.email}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <b className="inline-block px-2.5 py-1 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold">
                        {x.type}
                      </b>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#102a56] dark:text-slate-100">
                        <i className="grid place-items-center w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] not-italic font-extrabold">
                          {x.initials}
                        </i>
                        {x.owner}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <b className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusTone}`}>
                        ● {x.status}
                      </b>
                    </td>
                    <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{x.first}</td>
                    <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{x.last}</td>
                    <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{x.company}</td>
                    <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{x.created}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {can("viewLeadDetails") && (
                          <button className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#4b658d] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors">
                            <Eye size={16} />
                          </button>
                        )}
                        {can("editLead") && (
                          <button
                            type="button"
                            className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/20 transition-colors"
                            aria-label={`Edit lead ${x.email}`}
                            onClick={(event) => {
                              editTrigger.current = event.currentTarget;
                              setEditError("");
                              setEditing({ id: x.id, email: x.email, firstName: x.firstName, lastName: x.lastName, company: x.companyValue });
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        {can("deleteLead") && (
                          <button
                            className="grid place-items-center w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors disabled:opacity-45"
                            type="button"
                            onClick={() => removeLead(x)}
                            disabled={deletingId !== null}
                            aria-label={`Delete lead ${x.email}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan={10} className="py-12 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    No matching leads found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing 1 to {visible.length} of {leads.length} leads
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
      {editing && (
        <dialog
          ref={editDialog}
          className="fixed inset-0 m-auto w-[min(460px,calc(100vw-32px))] p-6 rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-[0_24px_70px_rgba(15,36,74,0.25)]"
          aria-labelledby="lead-edit-title"
          onCancel={(event) => { event.preventDefault(); closeEdit(); }}
        >
          <form onSubmit={saveEdit} className="space-y-4">
            <h2 id="lead-edit-title" className="m-0 text-lg font-extrabold text-[#102a56] dark:text-white">Edit lead</h2>
            <fieldset disabled={saving} className="border-0 p-0 m-0 space-y-3">
              {[["email", "Email", "email"], ["firstName", "First name", "text"], ["lastName", "Last name", "text"], ["company", "Company", "text"]].map(([key, label, type]) => (
                <label key={key} className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                  {label}
                  <input
                    className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
                    autoFocus={key === "email"}
                    type={type}
                    required={key === "email"}
                    value={editing[key]}
                    onChange={(event) => setEditing((value) => ({ ...value, [key]: event.target.value }))}
                  />
                </label>
              ))}
            </fieldset>
            {editError && (
              <p className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium" role="alert">
                {editError}
              </p>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer"
                disabled={saving}
                onClick={closeEdit}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
