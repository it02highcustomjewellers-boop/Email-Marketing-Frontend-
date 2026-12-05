import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../hooks/useClickOutside";

export function FilterPicker({ value, options, onChange, icon: Icon, label = "Filter", className = "" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);
  useClickOutside(ref, () => { setOpen(false); setQuery(""); }, open);
  const items = useMemo(() => options.map((item) => typeof item === "string" ? { value: item, label: item } : item), [options]);
  const selected = items.find((item) => item.value === value) || items[0] || { label };
  const visible = items.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className={`relative min-w-[205px] max-[700px]:min-w-0 max-[700px]:w-full ${className}`} ref={ref}>
      <button
        type="button"
        className="w-full h-[62px] flex items-center gap-[11px] px-3 py-2 border border-[#dce7f7] dark:border-[#243d54] rounded-[14px] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-[0_7px_18px_rgba(24,59,112,0.045)] cursor-pointer text-left transition-all duration-200 hover:border-[#b7cde8] dark:hover:border-[#375978] hover:shadow-[0_10px_22px_rgba(24,59,112,0.08)] focus:outline-none focus:ring-3 focus:ring-blue-500/15"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
      >
        <span className="grid place-items-center shrink-0 w-[42px] h-[42px] rounded-[13px] bg-[#edf4ff] dark:bg-blue-500/15 text-[#1769ec] dark:text-blue-400">
          {Icon && <Icon size={20} />}
        </span>
        <span className="min-w-0 flex-1">
          <small className="block overflow-hidden text-ellipsis whitespace-nowrap mb-[3px] text-[#7990b3] dark:text-slate-400 text-[10px]">{label}</small>
          <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-sm">{selected.label}</strong>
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
              placeholder={`Search ${label.toLowerCase()}...`}
            />
          </label>
          <div className="max-h-[310px] mt-2 overflow-y-auto space-y-0.5">
            {visible.map((item) => (
              <button
                type="button"
                key={item.value}
                className={`w-full flex items-center gap-[11px] p-2.5 border-0 rounded-[11px] text-[#17335f] dark:text-slate-200 cursor-pointer text-left transition-colors ${
                  item.value === value
                    ? "bg-[#edf5ff] dark:bg-blue-500/20"
                    : "bg-transparent hover:bg-[#edf5ff] dark:hover:bg-[#162d44]"
                }`}
                onClick={() => { onChange(item.value); setOpen(false); setQuery(""); }}
              >
                <span className="min-w-0 flex-1">
                  <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-[13px]">{item.label}</strong>
                </span>
                {item.value === value && <Check size={18} className="shrink-0 text-[#1468ea] dark:text-blue-400" />}
              </button>
            ))}
            {visible.length === 0 && <p className="my-3.5 mx-2 text-[#7990b1] dark:text-slate-400 text-xs text-center">No options found</p>}
          </div>
        </div>
      )}
    </div>
  );
}
