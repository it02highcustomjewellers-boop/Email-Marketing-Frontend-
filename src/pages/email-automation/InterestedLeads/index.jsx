import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  MapPin,
  Phone,
  Search,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { interestedLeadsApi } from "../../../api/leads.api";
import { usePermissions } from "../../../hooks/usePermissions";
import { UserFilter } from "../../../components/UserFilter/UserFilter";
import { FilterPicker } from "../../../components/UserFilter/FilterPicker";
import { FaWhatsapp } from "react-icons/fa6";

const seed = [
  [
    "Delsi patel",
    "8936007799",
    "—",
    "Surat, Gujarat, India",
    "—",
    "AK",
    "Abhi Khupse",
    "abhi.khupse2001@gmail.com",
    "5 Sept 2026, 16:58",
  ],
  [
    "- -",
    "08767520042",
    "—",
    "Surat, Gujarat, India",
    "Discover jewellery crafted for every moment",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "5 Sept 2026, 10:07",
  ],
  [
    "it department 03",
    "52614614",
    "—",
    "Ikplo, Iopk",
    "Discover jewellery crafted for every moment",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "3 Sept 2026, 15:49",
  ],
  [
    "It Highcustomjewellers",
    "52614614",
    "—",
    "Ikplo, Iopk, kokp",
    "Discover jewellery crafted for every moment",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "1 Sept 2026, 16:37",
  ],
  [
    "It Highcustomjewellers",
    "855421154",
    "—",
    "jmjl., mklk",
    "Discover jewellery crafted for every moment",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "1 Sept 2026, 16:29",
  ],
  [
    "akshay",
    "93366845774",
    "jkaskljdq",
    "lsdjflk, lkdfjql",
    "Discover jewellery crafted for every moment",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "1 Sept 2026, 16:22",
  ],
  [
    "akshay",
    "9313436905",
    "High custom",
    "surat, abc, abc",
    "—",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "1 Sept 2026, 15:46",
  ],
  [
    "Abhishek",
    "7600490355",
    "Hcj jewels",
    "Surat, Gujrat, India",
    "—",
    "JV",
    "Jemish Viradiya",
    "jemisviradiya216@gmail.com",
    "31 Aug 2026, 17:38",
  ],
  [
    "Jemish",
    "8524674563",
    "—",
    "Surat, Gujrat, India",
    "—",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "31 Aug 2026, 10:08",
  ],
  [
    "dsawdas",
    "7096672573",
    "—",
    "Surat, Gujrat, India",
    "Lead from Website",
    "AK",
    "Abhishek Khupse",
    "abhikhupse1009@gmail.com",
    "27 Aug 2026, 17:32",
  ],
].map((x, i) => ({
  id: i + 1,
  name: x[0],
  phone: x[1],
  company: x[2],
  location: x[3],
  sequence: x[4],
  initials: x[5],
  submitted: x[6],
  email: x[7],
  date: x[8],
}));
const ownInterestedLeads = Array.from({ length: 20 }, (_, index) => ({
  ...seed[index % seed.length],
  id: 100 + index,
  name: `${seed[index % seed.length].name} ${index + 1}`,
  phone: `98${String(60000000 + index).padStart(8, "0")}`,
  submitted: "Abhi Khupse",
  email: "abhikhupse2001@gmail.com",
  date: `${18 - (index % 12)} Sept 2026, ${String(10 + (index % 8)).padStart(2, "0")}:30`,
}));
const WhatsAppIcon = FaWhatsapp;
function Menu({ value, set, items, Icon }) {
  const [open, setOpen] = useState(false),
    ref = useRef(null);
  useClickOutside(ref, () => setOpen(false), open);
  const options = items.map((item) =>
    typeof item === "string" ? { value: item, label: item } : item,
  );
  const selected = options.find((item) => item.value === value) ?? options[0];
  return (
    <div className="interested-menu" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} type="button">
        <Icon size={18} />
        <span>{selected?.label || ""}</span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div>
          {options.map((x) => (
            <button
              className={x.value === value ? "selected" : ""}
              type="button"
              key={x.value}
              onClick={() => {
                set(x.value);
                setOpen(false);
              }}
            >
              {x.label}
              {x.value === value && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function Pagination({ page, pageCount, pageSize, setPage, setPageSize }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
        onClick={() => setPage(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>
      {Array.from({ length: pageCount }, (_, index) => (
        <button
          type="button"
          key={index + 1}
          className={`min-w-8 h-8 px-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
            page === index + 1
              ? "border-transparent bg-[#2563eb] text-white"
              : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#193552]"
          }`}
          onClick={() => setPage(index + 1)}
        >
          {index + 1}
        </button>
      ))}
      <button
        type="button"
        className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
        onClick={() => setPage(Math.min(pageCount, page + 1))}
        disabled={page === pageCount}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
      <select
        className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-semibold outline-none"
        value={pageSize}
        onChange={(event) => {
          setPageSize(Number(event.target.value));
          setPage(1);
        }}
        aria-label="Rows per page"
      >
        <option value="10">10 / page</option>
        <option value="25">25 / page</option>
      </select>
    </div>
  );
}
export function InterestedLeadsPage({ personal = false }) {
  const { can } = usePermissions() || { can: () => false };
  const [list, setList] = useState([]),
    [query, setQuery] = useState(""),
    [user, setUser] = useState(""),
    [business, setBusiness] = useState("All Business Types"),
    [date, setDate] = useState("Date Range"),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10),
    [error, setError] = useState(""),
    [owners, setOwners] = useState([]),
    [businessTypes, setBusinessTypes] = useState([]),
    [total, setTotal] = useState(0);
  useEffect(() => {
    const params = new URLSearchParams({
      limit: String(pageSize),
      page: String(page),
    });
    if (query.trim()) params.set("search", query.trim());
    if (!personal && user) params.set("userId", user);
    if (business !== "All Business Types") params.set("businessType", business);
    const now = new Date();
    const start = new Date(now);
    if (date === "Today") start.setHours(0, 0, 0, 0);
    if (date === "Last 7 Days") start.setDate(now.getDate() - 6);
    if (date === "This Month") start.setDate(1);
    if (date !== "Date Range") {
      params.set("startDate", start.toISOString().slice(0, 10));
      params.set("endDate", now.toISOString().slice(0, 10));
    }
    (personal ? interestedLeadsApi.listMine : interestedLeadsApi.list)(
      `?${params}`,
    )
      .then((response) => {
        setList(
          (response.details || []).map((item) => {
            const owner = personal ? "You" : item.owner?.name || "—";
            return {
              id: item._id,
              name: item.name,
              phone: item.mobileNumber,
              company: item.companyName || "—",
              location:
                [item.city, item.state, item.country]
                  .filter(Boolean)
                  .join(", ") || "—",
              sequence: item.sequenceId?.subject || "—",
              initials: owner
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
              submitted: owner,
              email: personal ? "—" : item.owner?.email || "—",
              date: new Date(item.submittedAt).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            };
          }),
        );
        setOwners(personal ? [] : response.filterOptions?.users || []);
        setBusinessTypes(response.filterOptions?.businessTypes || []);
        setTotal(response.pagination?.total || 0);
        setError("");
      })
      .catch((requestError) =>
        setError(requestError.message || "Unable to load interested leads."),
      );
  }, [personal, query, user, business, date, page, pageSize]);
  // The backend applies every active filter and returns exactly this page.
  const rows = list;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows;
  const start = rows.length ? (currentPage - 1) * pageSize + 1 : 0;
  const end = rows.length ? start + rows.length - 1 : 0;
  const reset = () => {
    setQuery("");
    if (!personal) setUser("");
    setBusiness("All Business Types");
    setDate("Date Range");
    setPage(1);
  };
  const exportRows = () => {
    const header = [
      "Name",
      "Phone",
      "Company",
      "Location",
      "Related Sequence",
      "Submitted By",
      "Email",
      "Date",
    ];
    const csv = [
      header,
      ...rows.map((x) => [
        x.name,
        x.phone,
        x.company,
        x.location,
        x.sequence,
        x.submitted,
        x.email,
        x.date,
      ]),
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value).replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "interested-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      <header className="flex items-center gap-4 mb-5">
        <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
          <UsersRound size={28} />
        </i>
        <div>
          <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">
            {personal ? "Interested Leads" : "Interested Leads — All Users"}
          </h2>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            {personal
              ? "View and manage interested leads from your workspace."
              : "View and manage all interested leads from all users."}
          </p>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-[62px] px-4 rounded-[14px] border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 shadow-[0_7px_18px_rgba(24,59,112,0.045)] focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={19} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, phone, company..."
          />
        </label>
        {!personal && (
          <UserFilter value={user} onChange={(value) => { setUser(value); setPage(1); }} options={[{ value: "", label: "All Users", name: "All Users" }, ...owners.map((item) => ({ value: item.id, label: item.name, name: item.name, email: item.email, profileImage: item.profileImage, role: item.role }))]} />
        )}
        <FilterPicker label="Business type" icon={UsersRound} value={business} onChange={(value) => { setBusiness(value); setPage(1); }} options={["All Business Types", ...businessTypes]} />
        <FilterPicker label="Date range" icon={CalendarDays} value={date} onChange={(value) => { setDate(value); setPage(1); }} options={["Date Range", "Today", "Last 7 Days", "This Month"]} />
        {can("exportInterestedLeads") && (
          <button
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#0f9f6e,#059669)] text-white text-xs font-bold cursor-pointer shadow-[0_4px_12px_rgba(5,150,105,0.22)] hover:brightness-105 transition-all"
            type="button"
            onClick={exportRows}
          >
            <Download size={16} /> Export
          </button>
        )}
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
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Contact Details</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Company</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Location</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Related Sequence</th>
                {!personal && <th className="py-3.5 px-4 font-bold whitespace-nowrap">Submitted By</th>}
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Date</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {pageRows.map((x, i) => (
                <tr key={x.id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                  <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{start + i}</td>
                  {!personal && (
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <strong className="font-bold text-[#102a56] dark:text-slate-100">{x.name}</strong>
                    </td>
                  )}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-[#31527f] dark:text-slate-300 font-medium">
                      <Phone size={13} className="text-[#2563eb] dark:text-blue-400" />
                      {x.phone}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[#31527f] dark:text-slate-300 whitespace-nowrap">{x.company}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-[#5e7da9] dark:text-slate-400">
                      <MapPin size={14} />
                      {x.location}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 max-w-[240px] truncate text-[#31527f] dark:text-slate-300">{x.sequence}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2.5">
                      <i className="grid place-items-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] not-italic font-extrabold shrink-0">
                        {x.initials}
                      </i>
                      <span>
                        <strong className="block text-xs font-bold text-[#102a56] dark:text-slate-100">{x.submitted}</strong>
                        <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">{x.email}</small>
                      </span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[#5e7da9] dark:text-slate-400 whitespace-nowrap">{x.date}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/20 transition-colors">
                        <Phone size={16} />
                      </button>
                      {can("deleteInterestedLead") && (
                        <button
                          className="grid place-items-center w-8 h-8 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition-colors"
                          aria-label={`WhatsApp ${x.name}`}
                        >
                          <WhatsAppIcon />
                        </button>
                      )}
                      <button
                        className="grid place-items-center w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                        onClick={async () => {
                          if (!window.confirm(`Remove ${x.name}?`)) return;
                          try {
                            await (
                              personal
                                ? interestedLeadsApi.removeMine
                                : interestedLeadsApi.remove
                            )(x.id);
                            setList((items) =>
                              items.filter((item) => item.id !== x.id),
                            );
                            setTotal((count) => Math.max(0, count - 1));
                          } catch (requestError) {
                            setError(
                              requestError.message ||
                                "Unable to remove interested lead.",
                            );
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!pageRows.length && (
                <tr>
                  <td colSpan={personal ? 8 : 9} className="py-12 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    No interested leads found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {start} to {end} of {total} leads
          </span>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            pageSize={pageSize}
            setPage={setPage}
            setPageSize={setPageSize}
          />
        </footer>
      </div>
    </section>
  );
}

function LegacyMasterInterestedLeadsPage() {
  const [list, setList] = useState(ownInterestedLeads),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(10);
  const rows = useMemo(
    () =>
      list.filter((x) =>
        `${x.name} ${x.phone} ${x.company}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [list, query],
  );
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const start = rows.length ? (currentPage - 1) * pageSize + 1 : 0;
  const end = Math.min(currentPage * pageSize, rows.length);
  return (
    <section className="interested-leads-page master-interested-leads-page">
      <header className="interested-page-header">
        <i>
          <UsersRound size={29} />
        </i>
        <div>
          <h2>Interested Leads</h2>
          <p>View and manage your interested leads.</p>
        </div>
      </header>
      <div className="interested-filter-card">
        <label className="interested-search">
          <Search size={19} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, phone, company..."
          />
        </label>
        <Menu
          value="All Business Types"
          set={() => {}}
          items={["All Business Types", "B2C", "B2B"]}
          Icon={UsersRound}
        />
        <Menu
          value="Date Range"
          set={() => {}}
          items={["Date Range", "Today", "Last 7 Days", "This Month"]}
          Icon={CalendarDays}
        />
        <button
          className="interested-reset"
          onClick={() => {
            setQuery("");
            setPage(1);
          }}
        >
          Reset
        </button>
      </div>
      <div className="interested-table-card">
        <div className="interested-table-responsive">
          <table className="interested-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Contact Details</th>
                <th>Company</th>
                <th>Location</th>
                <th>Related Sequence</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((x, i) => (
                <tr key={x.id}>
                  <td>{start + i}</td>
                  <td>
                    <strong>{x.name}</strong>
                  </td>
                  <td>
                    <span className="contact">
                      <Phone size={13} />
                      {x.phone}
                    </span>
                  </td>
                  <td>{x.company}</td>
                  <td>
                    <span className="location">
                      <MapPin size={14} />
                      {x.location}
                    </span>
                  </td>
                  <td className="sequence">{x.sequence}</td>
                  <td>{x.date}</td>
                  <td>
                    <div className="interested-actions">
                      <button className="call">
                        <Phone size={17} />
                      </button>
                      <button className="whatsapp">
                        <WhatsAppIcon />
                      </button>
                      <button
                        className="remove"
                        onClick={() =>
                          setList((current) =>
                            current.filter((item) => item.id !== x.id),
                          )
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!pageRows.length && (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center text-[#6d82a3] dark:text-slate-400">
                    No interested leads found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer>
          <span>
            Showing {start} to {end} of {rows.length} leads
          </span>
          <Pagination
            page={currentPage}
            pageCount={pageCount}
            pageSize={pageSize}
            setPage={setPage}
            setPageSize={setPageSize}
          />
        </footer>
      </div>
    </section>
  );
}

export function MasterInterestedLeadsPage() {
  return <InterestedLeadsPage personal />;
}
