import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Search, UsersRound } from "lucide-react";
import { dashboardApi } from "../../../api/dashboard.api";
import { ROUTES } from "../../../config/routes";
import { dashboardReports } from "./dashboardReports";

const STATUS_BADGE_STYLES = {
  sent: "bg-[#dff6ea] text-[#118452] dark:bg-emerald-500/20 dark:text-emerald-300",
  opened: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-500/20 dark:text-purple-300",
  clicked: "bg-[#e0efff] text-[#1d4ed8] dark:bg-blue-500/20 dark:text-blue-300",
  replied: "bg-[#dcfce7] text-[#15803d] dark:bg-emerald-500/20 dark:text-emerald-300",
  interested: "bg-[#dbeafe] text-[#1d4ed8] dark:bg-sky-500/20 dark:text-sky-300",
  failed: "bg-[#ffe4e8] text-[#be123c] dark:bg-rose-500/20 dark:text-rose-300",
  pending: "bg-[#fef3c7] text-[#b45309] dark:bg-amber-500/20 dark:text-amber-300",
};

export function DashboardLeadsPage({ report = "leads" }) {
  const config = dashboardReports[report];
  const columns = config.kind === "qr" ? [["name", "Link Name"], ["url", "URL"], ["qrScans", "Scans"], ["createdAt", "Created At"]]
    : config.kind === "click" ? [["email", "Email"], ["name", "Link Name"], ["url", "URL"], ["firstName", "First Name"], ["lastName", "Last Name"], ["clicks", "Clicks"], ["createdAt", "Created At"]]
    : [["email", "Email"], ["businessType", "Business Type"], ["firstName", "First Name"], ["lastName", "Last Name"], ["company", "Company"], ...(config.kind === "mail" ? [["step", "Step"], ["status", "Status"], ["scheduledAt", "Scheduled At"], ["sentAt", "Sent At"], ["openedAt", "Opened At"], ["repliedAt", "Replied At"], ["response", "Response"], ["errorMessage", "Error"]] : []), ["createdAt", "Created At"]];
  const cell = (row, key) => {
    const value = row[key];
    if (key.endsWith("At")) return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
    if (key === "businessType") {
      return (
        <b className="inline-block px-2.5 py-1 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold">
          {value || "—"}
        </b>
      );
    }
    if (key === "status") {
      const tone = STATUS_BADGE_STYLES[value || "pending"] || STATUS_BADGE_STYLES.pending;
      return (
        <b className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${tone}`}>
          {value || "—"}
        </b>
      );
    }
    return value ?? "—";
  };
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const query = params.toString();
  useEffect(() => { setSearch(params.get("search") || ""); }, [query]);
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    const requestParams = new URLSearchParams(query); requestParams.set("list", report);
    if (!requestParams.has("limit")) requestParams.set("limit", "10");
    dashboardApi.summary(`?${requestParams}`).then(result => { if (active) setData(result); })
      .catch(e => { if (active) setError(e.message || "Unable to load leads."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, retry, report]);
  const changePage = (page) => { const next = new URLSearchParams(params); next.set("page", String(page)); setParams(next); };
  const page = data?.page || 1, limit = data?.limit || 10, total = data?.total || 0;
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      <Link
        className="inline-flex items-center gap-2 mb-6 text-[#226de0] dark:text-blue-400 no-underline text-[13px] font-semibold hover:underline"
        to={ROUTES.dashboard}
      >
        <ArrowLeft size={17} /> Back to Dashboard
      </Link>
      <header className="flex items-center gap-4 mb-5">
        <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
          <UsersRound size={28} />
        </i>
        <div>
          <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px]">{config.label}</h2>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            Records for the user and period selected on the dashboard.
          </p>
        </div>
      </header>
      {(params.get("startDate") || params.get("endDate")) && (
        <p className="m-0 mb-[18px] text-[#7183a3] dark:text-slate-400 text-[13px]">
          Period: {params.get("startDate") || "Beginning"} to {params.get("endDate") || "Today"}
        </p>
      )}
      <form
        className="flex flex-wrap items-center gap-3.5 mb-5"
        onSubmit={event => { event.preventDefault(); const next = new URLSearchParams(params); search.trim() ? next.set("search", search.trim()) : next.delete("search"); next.delete("page"); setParams(next); }}
      >
        <label className="flex items-center gap-2.5 flex-1 max-w-[520px] h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={19} />
          <input
            aria-label="Search leads"
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0] text-[13px]"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search by email, name, company..."
          />
        </label>
        <button
          className="h-11 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-[13px] font-bold cursor-pointer hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors"
          type="submit"
        >
          Search
        </button>
      </form>
      {(config.kind === "click" || config.kind === "qr") && (
        <p className="m-0 mb-[18px] text-[#7183a3] dark:text-slate-400 text-[13px]">
          The card counts individual {config.kind === "qr" ? "scans" : "clicks"}. One record can have several.
        </p>
      )}
      {error && (
        <p className="mb-4 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium" role="alert">
          {error}{" "}
          <button
            type="button"
            className="ml-2 underline font-bold cursor-pointer bg-transparent border-0 text-current"
            onClick={() => setRetry(v => v + 1)}
          >
            Retry
          </button>
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        <div className="overflow-x-auto">
          <table className="leads-table w-full border-collapse text-left text-[13px]" aria-label={config.label}>
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                {columns.map(([key, title]) => (
                  <th key={key} className="py-3.5 px-4 font-bold whitespace-nowrap">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {loading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="py-10 px-4 text-center text-[#6d82a3] dark:text-slate-400" role="status">
                    Loading records…
                  </td>
                </tr>
              ) : !error && data?.leads?.length ? (
                data.leads.map((row, index) => (
                  <tr key={row._id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{(page - 1) * limit + index + 1}</td>
                    {columns.map(([key]) => (
                      <td key={key} className="py-3.5 px-4 text-[#162d52] dark:text-slate-200 whitespace-nowrap">{cell(row, key)}</td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length + 1} className="py-10 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    {error ? "Could not load records." : "No matching records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {total ? (page - 1) * limit + 1 : 0} to {Math.min(page * limit, total)} of {total} {config.kind === "lead" ? "leads" : "records"}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              aria-label="Previous page"
              disabled={loading || page <= 1}
              onClick={() => changePage(page - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="min-w-8 h-8 px-2.5 rounded-lg border border-transparent bg-[#2563eb] text-white font-bold"
              aria-current="page"
            >
              {page}
            </button>
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              aria-label="Next page"
              disabled={loading || page * limit >= total}
              onClick={() => changePage(page + 1)}
            >
              <ChevronRight size={16} />
            </button>
            <select
              className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-semibold outline-none"
              aria-label="Leads per page"
              value={params.get("limit") || "10"}
              onChange={event => { const next = new URLSearchParams(params); next.set("limit", event.target.value); next.delete("page"); setParams(next); }}
            >
              <option value="10">10 / page</option>
              <option value="25">25 / page</option>
            </select>
          </div>
        </footer>
      </div>
    </section>
  );
}
