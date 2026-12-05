import { BarChart3 } from "lucide-react";

export default function HeaderLeft({
  title = "Gold & Silver Casting Dashboard",
  subtitle = "Real-time overview of your casting operations",
  onHomeClick,
}) {
  return (
    <div className="flex items-center gap-[13px] max-[900px]:flex-1 max-[900px]:min-w-0 max-[900px]:gap-[11px]">
      <button
        className={`group border-0 p-0 bg-transparent flex items-center transition-transform duration-200 ease-out rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
          onHomeClick ? "cursor-pointer" : "cursor-default"
        }`}
        onClick={onHomeClick}
        title={onHomeClick ? "Home / Switch CRM" : undefined}
        aria-label="Home / Switch CRM"
        type="button"
        disabled={!onHomeClick}
      >
        <div className="w-12 h-12 max-[900px]:w-[42px] max-[900px]:h-[42px] shrink-0 grid place-items-center rounded-[10px] text-[#31466d] dark:text-[#ffe09a] bg-gradient-to-br from-[#fffaf0] to-[#f7dfa1] dark:from-[#443116] dark:to-[#74500d] shadow-[0_5px_14px_rgba(183,136,19,0.16)] dark:shadow-none transition-all duration-200 group-hover:not-disabled:scale-105 group-hover:not-disabled:shadow-[0_6px_18px_rgba(183,136,19,0.28)]">
          <BarChart3 size={20} />
        </div>
      </button>

      <div className="min-w-0">
        <h1 className="m-0 text-[#101d3e] dark:text-[#f2f7ff] text-[26px] max-[900px]:text-[18px] leading-[1.15] max-[900px]:leading-[1.18] font-bold tracking-[-0.6px] truncate">
          {title}
        </h1>
        <p className="mt-1 mb-0 text-[#667aa2] dark:text-[#9fb4cf] text-[15px] max-[900px]:hidden truncate">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
