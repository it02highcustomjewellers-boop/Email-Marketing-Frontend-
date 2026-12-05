import { useState, useRef, useEffect, useCallback } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  House,
  Layers,
  Search,
  X,
} from "lucide-react";

const CRM_TONE_STYLES = {
  rose: "bg-[#ffe4e6] text-[#e11d48] dark:bg-[#4c111e] dark:text-[#fda4af]",
  orange: "bg-[#ffedd5] text-[#c2410c] dark:bg-[#4a1d08] dark:text-[#fdba74]",
  gold: "bg-[#fef3c7] text-[#b7791f] dark:bg-[#443116] dark:text-[#fde68a]",
  purple: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#3b1159] dark:text-[#d8b4fe]",
  teal: "bg-[#ccfbf1] text-[#0f766e] dark:bg-[#0c3937] dark:text-[#5eead4]",
  blue: "bg-[#e3f2fd] text-[#1565c0] dark:bg-[#0c2d53] dark:text-[#93c5fd]",
  cyan: "bg-[#cffafe] text-[#0e7490] dark:bg-[#0e3745] dark:text-[#67e8f9]",
  violet: "bg-[#ede9fe] text-[#6d28d9] dark:bg-[#2f1254] dark:text-[#c4b5fd]",
  aqua: "bg-[#e0f2fe] text-[#0284c7] dark:bg-[#07384f] dark:text-[#7dd3fc]",
  sky: "bg-[#e0f2fe] text-[#0369a1] dark:bg-[#0c334d] dark:text-[#7dd3fc]",
  pink: "bg-[#fce7f3] text-[#be185d] dark:bg-[#4c0f2b] dark:text-[#f9a8d4]",
  plum: "bg-[#fae8ff] text-[#86198f] dark:bg-[#3f1042] dark:text-[#f0abfc]",
  amber: "bg-[#fef3c7] text-[#d97706] dark:bg-[#452b0c] dark:text-[#fcd34d]",
};

export default function WorkspaceTabBar({
  tabs = [],
  activeTabId,
  onTabChange,
  onCloseTab,
  onCloseOthers,
  onHomeClick,
}) {
  const scrollAreaRef = useRef(null);
  const dropdownRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [filterText, setFilterText] = useState("");

  // Check scroll boundary to show/hide scroll arrows
  const checkScroll = useCallback(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll, tabs]);

  // Auto-scroll to active tab when it changes
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const activeEl = el.querySelector(".workspace-tab.active");
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
    // Re-check scroll buttons after tab activation
    setTimeout(checkScroll, 250);
  }, [activeTabId, checkScroll, tabs]);

  // Smooth scroll left/right by delta
  const handleScrollBy = (delta) => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollBy({ left: delta, behavior: "smooth" });
      setTimeout(checkScroll, 200);
    }
  };

  // Convert vertical mouse wheel into horizontal scroll on tabs area
  const handleWheel = (e) => {
    if (scrollAreaRef.current && Math.abs(e.deltaY) > 0) {
      scrollAreaRef.current.scrollLeft += e.deltaY;
      checkScroll();
    }
  };

  const [prevIsDropdownOpen, setPrevIsDropdownOpen] = useState(isDropdownOpen);
  if (prevIsDropdownOpen !== isDropdownOpen) {
    setPrevIsDropdownOpen(isDropdownOpen);
    if (!isDropdownOpen) {
      setFilterText("");
    }
  }

  // Close dropdown on click outside or Escape
  useEffect(() => {
    if (!isDropdownOpen) return;

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  // Filter tabs in the dropdown
  const filteredTabs = tabs.filter((tab) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    const title = typeof tab === "object" ? tab.title || "" : tab;
    const crmTitle = typeof tab === "object" ? tab.crmTitle || "" : "";
    return title.toLowerCase().includes(q) || crmTitle.toLowerCase().includes(q);
  });

  return (
    <nav
      className="sticky top-[77px] max-[900px]:top-[76px] z-[95] h-12 max-[700px]:h-11 pl-5 pr-4 max-[700px]:px-2.5 flex items-end gap-2 border-b border-[#dfe7f2] dark:border-[#203a55] bg-[rgba(247,250,255,0.96)] dark:bg-[rgba(11,27,44,0.96)] backdrop-blur-md shadow-[0_4px_14px_rgba(16,43,85,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.3)] overflow-visible"
      aria-label="Open workspace tabs"
    >
      {/* Pinned Left Actions */}
      <div className="flex items-center shrink-0 mb-[5px]">
        {onHomeClick && (
          <button
            className="w-8 h-8 shrink-0 grid place-items-center rounded-lg border border-[#dce5f2] dark:border-[#24466d] bg-white dark:bg-[#142f4c] text-[#1a4175] dark:text-[#dbeaff] cursor-pointer transition-all duration-200 hover:border-[#ffd269] dark:hover:border-[#e5a832] hover:bg-[#fff8e8] dark:hover:bg-[#332610] hover:text-[#a46700] dark:hover:text-[#ffd678] hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            onClick={onHomeClick}
            title="All CRMs & Workspaces"
            type="button"
            aria-label="Open All CRMs"
          >
            <House size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      {/* Scroll Left Arrow */}
      {canScrollLeft && (
        <button
          className="w-6 h-[30px] shrink-0 mb-[5px] grid place-items-center rounded-[6px] border border-[#dbe5f2] dark:border-[#24476e] bg-white dark:bg-[#142f4c] text-[#163e72] dark:text-[#c6dcfa] cursor-pointer shadow-[0_2px_6px_rgba(18,48,92,0.08)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.3)] transition-all duration-200 z-[5] hover:bg-[#eef5ff] dark:hover:bg-[#1e436c] hover:border-[#bad3f5] dark:hover:border-[#3b71ab] hover:text-[#0d5bc3] dark:hover:text-white hover:scale-108 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          onClick={() => handleScrollBy(-240)}
          title="Scroll tabs left"
          type="button"
          aria-label="Scroll tabs left"
        >
          <ChevronLeft size={16} strokeWidth={2.4} />
        </button>
      )}

      {/* Scrollable Tabs Container */}
      <div
        className="flex-1 min-w-0 h-full overflow-x-auto scroll-smooth flex items-end [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        ref={scrollAreaRef}
        onScroll={checkScroll}
        onWheel={handleWheel}
      >
        <div className="h-full flex items-end min-w-max gap-1 pr-2">
          {tabs.map((tab) => {
            const isObj = typeof tab === "object" && tab !== null;
            const id = isObj ? tab.id || tab.path : tab;
            const title = isObj ? tab.title : tab;
            const crmTitle = isObj ? tab.crmTitle : null;
            const tone = isObj ? tab.tone : "";
            const isActive = id === activeTabId || (isObj && tab.path === activeTabId);
            const toneClass = CRM_TONE_STYLES[tone] || "";

            return (
              <div
                className={`workspace-tab group/tab h-[37px] max-[700px]:h-[34px] min-w-[120px] max-[700px]:min-w-[100px] max-w-[200px] pl-[13px] pr-1.5 max-[700px]:pl-2.5 max-[700px]:pr-[5px] gap-1 inline-flex items-center justify-between relative border border-b-0 rounded-t-[9px] shrink-0 transition-all duration-150 ${
                  isActive
                    ? "active border-[#dfe7f2] dark:border-[#294b69] text-[#102c5d] dark:text-[#f2f7ff] bg-white dark:bg-[#10283c] font-[750] before:content-[''] before:h-[3px] before:absolute before:-top-px before:right-[9px] before:left-[9px] before:rounded-t-[3px] before:bg-gradient-to-r before:from-[#ffca44] before:to-[#e99c0a]"
                    : "border-transparent text-[#627493] dark:text-[#a9bed8] bg-transparent hover:text-[#193966] dark:hover:text-[#f2f7ff] hover:bg-[#eef4fb] dark:hover:bg-[#132e45]"
                }`}
                key={id}
                title={crmTitle ? `${crmTitle} • ${title}` : title}
              >
                <button
                  className="min-w-0 flex-1 p-0 border-0 bg-transparent text-inherit font-inherit text-[13px] max-[700px]:text-xs text-left inline-flex items-center overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded-sm"
                  onClick={() => onTabChange?.(tab)}
                  type="button"
                >
                  {crmTitle && (
                    <span
                      className={`text-[9px] font-extrabold uppercase tracking-[0.35px] py-[1.5px] px-[5px] rounded mr-1.5 shrink-0 leading-[1.2] ${toneClass}`}
                    >
                      {crmTitle}
                    </span>
                  )}
                  <span className="truncate whitespace-nowrap">{title}</span>
                </button>
                <button
                  className={`w-[22px] h-[22px] shrink-0 grid place-items-center rounded-[5px] border-0 bg-transparent cursor-pointer transition-colors hover:text-[#a22d2d] hover:bg-[#fff0f0] dark:hover:bg-[#a22d2d]/20 dark:hover:text-[#fca5a5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-400 ${
                    isActive
                      ? "text-[#526989] dark:text-[#b9d1ec]"
                      : "text-[#8c9ab0]"
                  }`}
                  aria-label={`Close ${title} tab`}
                  title={`Close ${title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab?.(id);
                  }}
                  type="button"
                >
                  <X size={13} strokeWidth={2.4} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scroll Right Arrow */}
      {canScrollRight && (
        <button
          className="w-6 h-[30px] shrink-0 mb-[5px] grid place-items-center rounded-[6px] border border-[#dbe5f2] dark:border-[#24476e] bg-white dark:bg-[#142f4c] text-[#163e72] dark:text-[#c6dcfa] cursor-pointer shadow-[0_2px_6px_rgba(18,48,92,0.08)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.3)] transition-all duration-200 z-[5] hover:bg-[#eef5ff] dark:hover:bg-[#1e436c] hover:border-[#bad3f5] dark:hover:border-[#3b71ab] hover:text-[#0d5bc3] dark:hover:text-white hover:scale-108 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          onClick={() => handleScrollBy(240)}
          title="Scroll tabs right"
          type="button"
          aria-label="Scroll tabs right"
        >
          <ChevronRight size={16} strokeWidth={2.4} />
        </button>
      )}

      {/* Pinned Right Actions: Tabs List Dropdown */}
      <div className="flex items-center shrink-0 mb-[5px] relative z-10" ref={dropdownRef}>
        <button
          className={`h-[31px] px-[9px] gap-[5px] inline-flex items-center rounded-[7px] border border-[#dce5f2] dark:border-[#24476e] bg-white dark:bg-[#142f4c] text-[#173b6a] dark:text-[#c9ddf8] text-xs font-[650] cursor-pointer transition-all duration-200 shadow-[0_2px_5px_rgba(0,0,0,0.04)] hover:border-[#bad3f5] dark:hover:border-[#386ea8] hover:bg-[#f0f6ff] dark:hover:bg-[#1c426b] hover:text-[#0b59c2] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            isDropdownOpen
              ? "border-[#bad3f5] dark:border-[#386ea8] bg-[#f0f6ff] dark:bg-[#1c426b] text-[#0b59c2] dark:text-white"
              : ""
          }`}
          onClick={() => setIsDropdownOpen((prev) => !prev)}
          title="View all open tabs"
          type="button"
          aria-label="View all open tabs"
        >
          <Layers size={14} strokeWidth={2.2} />
          <span className="py-px px-1.5 rounded-full bg-[#e1edfc] dark:bg-[#1d3f63] text-[#0f5bc2] dark:text-[#93c5fd] text-[11px] font-[750]">
            {tabs.length}
          </span>
          <ChevronDown
            size={13}
            strokeWidth={2.4}
            className={`transition-transform duration-200 text-[#6a7f9e] ${
              isDropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isDropdownOpen && (
          <div className="absolute top-[calc(100%+8px)] right-0 w-[310px] max-h-[420px] bg-white dark:bg-[#0f243b] rounded-xl border border-[#dce5f2] dark:border-[#22456b] shadow-[0_14px_40px_rgba(18,48,92,0.16)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden z-[250] animate-[tabDropdownIn_0.2s_cubic-bezier(0.16,1,0.3,1)_forwards]">
            <div className="py-[11px] px-3.5 flex items-center justify-between border-b border-[#edf2f9] dark:border-[#1e3f64] bg-[#f9fbff] dark:bg-[#132d49] text-[12.5px] text-[#102547] dark:text-[#f0f6ff]">
              <strong>Open Tabs ({tabs.length})</strong>
              {tabs.length > 1 && onCloseOthers && (
                <button
                  className="border-0 bg-transparent text-[#c23838] text-[11.5px] font-[650] cursor-pointer py-0.5 px-1.5 rounded transition-colors hover:bg-[#ffecec] dark:hover:bg-[#c23838]/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-400"
                  onClick={() => {
                    onCloseOthers?.();
                    setIsDropdownOpen(false);
                  }}
                  title="Close all other tabs"
                  type="button"
                >
                  Close Others
                </button>
              )}
            </div>

            {tabs.length > 5 && (
              <div className="relative py-2 px-3 border-b border-[#f0f4fa] dark:border-[#1e3f64] bg-[#fafcff] dark:bg-[#112842]">
                <Search size={13} className="absolute left-5 top-1/2 -translate-y-1/2 text-[#8aa0be] pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter tabs..."
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  autoFocus
                  className="w-full h-8 pl-[30px] pr-2.5 rounded-md border border-[#dce5f2] dark:border-[#254b75] bg-white dark:bg-[#0b1a2a] text-[#11274c] dark:text-[#f1f7ff] text-xs font-inherit outline-none focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/15"
                />
              </div>
            )}

            <div className="p-1.5 overflow-y-auto max-h-[290px] flex-1 flex flex-col gap-0.5 [scrollbar-width:thin]">
              {filteredTabs.map((tab) => {
                const isObj = typeof tab === "object" && tab !== null;
                const id = isObj ? tab.id || tab.path : tab;
                const title = isObj ? tab.title : tab;
                const crmTitle = isObj ? tab.crmTitle : null;
                const tone = isObj ? tab.tone : "";
                const isActive =
                  id === activeTabId || (isObj && tab.path === activeTabId);
                const toneClass = CRM_TONE_STYLES[tone] || "";

                return (
                  <div
                    key={id}
                    className={`py-2 px-2.5 rounded-[7px] flex items-center justify-between gap-2 text-[12.5px] cursor-pointer transition-colors ${
                      isActive
                        ? "bg-[#e8f2fe] dark:bg-[#194069] font-bold text-[#0b50aa] dark:text-white"
                        : "text-[#1e3a64] dark:text-[#c4d7ef] hover:bg-[#f1f6fd] dark:hover:bg-[#163657]"
                    }`}
                    onClick={() => {
                      onTabChange?.(tab);
                      setIsDropdownOpen(false);
                    }}
                  >
                    {crmTitle && (
                      <span
                        className={`text-[9px] font-extrabold uppercase tracking-[0.35px] py-[1.5px] px-[5px] rounded mr-1.5 shrink-0 leading-[1.2] ${toneClass}`}
                      >
                        {crmTitle}
                      </span>
                    )}
                    <span className="flex-1 truncate whitespace-nowrap">
                      {title}
                    </span>
                    <button
                      className="w-5 h-5 shrink-0 grid place-items-center rounded border-0 bg-transparent text-[#8fa0ba] opacity-70 cursor-pointer transition-all hover:opacity-100 hover:bg-[#fedede] dark:hover:bg-[#fedede]/20 hover:text-[#c92c2c] dark:hover:text-[#fca5a5] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab?.(id);
                      }}
                      title={`Close ${title}`}
                      type="button"
                    >
                      <X size={12} strokeWidth={2.4} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
