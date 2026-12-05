import { Check, ChevronDown, Search, UsersRound } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../hooks/useClickOutside";

const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/api\/?$/, "");

const initials = (name) => String(name || "U").split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "U";

const normalize = (item) => {
  if (typeof item === "string") return { value: item, label: item, name: item };
  const [name = "", email = ""] = String(item.label || "").split(" · ");
  return { ...item, name: item.name || name, email: item.email || email };
};

const photoUrl = (path) => !path || path.startsWith("data:") || /^https?:\/\//.test(path)
  ? path || ""
  : `${apiBase}/${path.replace(/^\//, "")}`;

function Avatar({ user }) {
  const [broken, setBroken] = useState(false);
  const image = !broken && photoUrl(user.profileImage);
  return (
    <i className="grid place-items-center shrink-0 w-10 h-10 overflow-hidden rounded-full bg-[linear-gradient(135deg,#a5b9ee,#5366ca)] text-white text-xs not-italic font-extrabold">
      {image ? <img src={image} alt="" className="w-full h-full object-cover" onError={() => setBroken(true)} /> : initials(user.name)}
    </i>
  );
}

export function UserFilter({ value, options, onChange, className = "" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);
  useClickOutside(ref, () => { setOpen(false); setQuery(""); }, open);
  const users = useMemo(() => options.map(normalize), [options]);
  const selected = users.find((item) => item.value === value) || users[0] || { label: "All Users" };
  const visible = users.filter((item, index) => index === 0 || `${item.name} ${item.email} ${item.role || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const choose = (next) => { onChange(next.value); setOpen(false); setQuery(""); };

  return (
    <div className={`relative min-w-[205px] max-[700px]:min-w-0 max-[700px]:w-full ${className}`} ref={ref}>
      <button
        type="button"
        className="w-full h-[62px] flex items-center gap-[11px] px-3 py-2 border border-[#dce7f7] dark:border-[#243d54] rounded-[14px] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-[0_7px_18px_rgba(24,59,112,0.045)] cursor-pointer text-left transition-all duration-200 hover:border-[#b7cde8] dark:hover:border-[#375978] hover:shadow-[0_10px_22px_rgba(24,59,112,0.08)] focus:outline-none focus:ring-3 focus:ring-blue-500/15"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <span className="grid place-items-center shrink-0 w-[42px] h-[42px] rounded-[13px] bg-[#edf4ff] dark:bg-blue-500/15 text-[#1769ec] dark:text-blue-400">
          <UsersRound size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <small className="block overflow-hidden text-ellipsis whitespace-nowrap mb-[3px] text-[#7990b3] dark:text-slate-400 text-[10px]">User</small>
          <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-sm">{selected.label || "All Users"}</strong>
        </span>
        <ChevronDown className={`shrink-0 text-[#335582] dark:text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} size={18} />
      </button>
      {open && (
        <div className="app-dropdown-menu absolute z-30 top-[calc(100%+8px)] right-0 max-[700px]:left-0 max-[700px]:right-auto w-[min(360px,calc(100vw-32px))] max-[700px]:w-full p-2.5 border border-[#dbe7f7] dark:border-[#243d54] rounded-2xl bg-white dark:bg-[#0f2030] shadow-[0_18px_40px_rgba(23,60,114,0.15)] dark:shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
          <label className="flex items-center gap-2.5 h-[43px] px-3 border border-[#d7e4f6] dark:border-[#243d54] rounded-[11px] text-[#5e7da9] dark:text-slate-400 bg-white dark:bg-[#0b1929]">
            <Search size={18} />
            <input
              autoFocus
              className="min-w-0 flex-1 border-0 outline-none bg-transparent text-[#183a6b] dark:text-slate-100 placeholder:text-[#8ba1c0] text-[13px]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search users..."
            />
          </label>
          <div className="max-h-[310px] mt-2 overflow-y-auto space-y-0.5">
            {visible.map((item, index) => (
              <button
                type="button"
                key={item.value || "all"}
                className={`w-full flex items-center gap-[11px] p-2.5 border-0 rounded-[11px] text-[#17335f] dark:text-slate-200 cursor-pointer text-left transition-colors ${
                  item.value === value
                    ? "bg-[#edf5ff] dark:bg-blue-500/20"
                    : index === 0
                      ? "mb-1 bg-[#f5f9ff] dark:bg-[#132940] hover:bg-[#edf5ff] dark:hover:bg-blue-500/15"
                      : "bg-transparent hover:bg-[#edf5ff] dark:hover:bg-[#162d44]"
                }`}
                onClick={() => choose(item)}
              >
                {index === 0 ? (
                  <i className="grid place-items-center shrink-0 w-[42px] h-[42px] rounded-[13px] bg-[#edf4ff] dark:bg-blue-500/15 text-[#1769ec] dark:text-blue-400">
                    <UsersRound size={20} />
                  </i>
                ) : (
                  <Avatar user={item} />
                )}
                <span className="min-w-0 flex-1">
                  <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-[13px]">{item.name || item.label}</strong>
                  {item.email && <small className="block overflow-hidden text-ellipsis whitespace-nowrap mt-[3px] text-[#6f87aa] dark:text-slate-400 text-[11px]">{item.email}</small>}
                </span>
                {item.role && (
                  <em className="px-2 py-[5px] rounded-xl bg-[#eaf3ff] dark:bg-blue-500/20 text-[#1768d9] dark:text-blue-300 text-[10px] not-italic font-bold whitespace-nowrap">
                    {item.role}
                  </em>
                )}
                {item.value === value && <Check size={18} className="shrink-0 text-[#1468ea] dark:text-blue-400" />}
              </button>
            ))}
            {visible.length === 0 && <p className="my-3.5 mx-2 text-[#7990b1] dark:text-slate-400 text-xs text-center">No users found</p>}
          </div>
        </div>
      )}
    </div>
  );
}
