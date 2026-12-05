import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Pencil, FileText, Sparkles, ArrowRight } from "lucide-react";

export default function LeadEditDropdown({
  lead,
  onEditWithForm,
  onEditWithAutoLead,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: "bottom" });
  const btnRef = useRef(null);
  const closeTimerRef = useRef(null);
  const menuRef = useRef(null);

  const calculateCoords = useCallback(() => {
    if (!btnRef.current) return null;
    const rect = btnRef.current.getBoundingClientRect();
    const menuWidth = 280;
    const menuHeight = 165;

    // Anchor to the right edge of the button so the menu opens towards the left (into view)
    let left = rect.right - menuWidth;
    if (left < 12) left = 12;
    if (left + menuWidth > window.innerWidth - 12) {
      left = window.innerWidth - 12 - menuWidth;
    }

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight + 12 && rect.top > spaceBelow;
    const top = openUp ? rect.top - menuHeight - 6 : rect.bottom + 6;

    return { top, left, placement: openUp ? "top" : "bottom" };
  }, []);

  const openMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const nextCoords = calculateCoords();
    if (nextCoords) {
      setCoords(nextCoords);
      setIsOpen(true);
    }
  };

  const scheduleClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const closeImmediately = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsOpen(false);
  };

  // Close when clicking outside or scrolling table
  useEffect(() => {
    if (!isOpen) return;

    const handleGlobalClick = (e) => {
      if (
        btnRef.current &&
        btnRef.current.contains(e.target)
      ) {
        return;
      }
      if (menuRef.current && menuRef.current.contains(e.target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsOpen(false);
    };

    window.addEventListener("mousedown", handleGlobalClick);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("mousedown", handleGlobalClick);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const leadName = lead?.data?.["Full Name"] || lead?.leadId || "Lead";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`tl-action-icon-btn tl-btn-edit ${
          isOpen
            ? "is-menu-open !bg-[#ede9fe] dark:!bg-[#2f2a5c] !border-[#c4b5fd] dark:!border-[#4c4488] !text-[#6d28d9] dark:!text-[#d8b4fe] !shadow-[0_0_0_3px_rgba(124,58,237,0.18)] dark:!shadow-[0_0_0_3px_rgba(167,139,250,0.22)]"
            : ""
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${className}`}
        title={`Edit ${leadName}`}
        aria-label={`Edit ${leadName}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={(e) => {
          e.stopPropagation();
          if (isOpen) {
            closeImmediately();
          } else {
            openMenu();
          }
        }}
        onMouseEnter={openMenu}
        onMouseLeave={scheduleClose}
      >
        <Pencil size={15} />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed z-[99999] w-[280px] bg-white dark:bg-[#14283c] border border-[#e2e8f0] dark:border-[#26435f] rounded-xl shadow-[0_14px_35px_-4px_rgba(15,23,42,0.15),0_6px_14px_-2px_rgba(15,23,42,0.08)] dark:shadow-[0_16px_40px_-4px_rgba(0,0,0,0.45),0_6px_16px_rgba(0,0,0,0.3)] p-2 font-sans select-none pointer-events-auto animate-[tlEditDropdownIn_0.16s_cubic-bezier(0.16,1,0.3,1)_forwards]"
            style={{
              top: `${coords.top}px`,
              left: `${coords.left}px`,
            }}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            onClick={(e) => e.stopPropagation()}
            role="menu"
            aria-label="Edit Options"
          >
            {/* Header */}
            <div className="flex items-center justify-between py-1.5 px-2.5 pb-2 border-b border-[#f1f5f9] dark:border-[#1e3752] mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748b] dark:text-[#8da4be]">
                Choose Edit Method
              </span>
              <small
                className="text-[10px] font-semibold text-[#94a3b8] dark:text-[#6a829f] max-w-[140px] truncate"
                title={leadName}
              >
                {leadName}
              </small>
            </div>

            {/* Options */}
            <div className="flex flex-col gap-1">
              {/* Option 1: My Form */}
              <button
                type="button"
                className="group flex items-center gap-3 w-full p-2.5 bg-white dark:bg-[#14283c] border border-transparent rounded-[9px] cursor-pointer text-left transition-all duration-150 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] relative hover:translate-x-0.5 hover:bg-[#f0f7ff] dark:hover:bg-[#173452] hover:border-[#dbeafe] dark:hover:border-[#2b5682] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                role="menuitem"
                onClick={() => {
                  closeImmediately();
                  onEditWithForm?.(lead);
                }}
              >
                <span className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-lg shrink-0 transition-transform duration-150 group-hover:scale-105 bg-[#eff6ff] dark:bg-[#17375a] text-[#2563eb] dark:text-[#60a5fa] border border-[#dbeafe] dark:border-[#274d75]">
                  <FileText size={16} />
                </span>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-[7px]">
                    <span className="text-[13px] font-semibold text-[#1e293b] dark:text-[#e2eeff]">
                      My Form
                    </span>
                    <span className="text-[10px] font-semibold py-px px-1.5 rounded-[10px] tracking-[0.02em] bg-[#e0f2fe] dark:bg-[#17395e] text-[#0284c7] dark:text-[#7dd3fc]">
                      Full Form
                    </span>
                  </div>
                  <span className="text-[11px] text-[#64748b] dark:text-[#8fa6c1] leading-[1.3] whitespace-normal">
                    Comprehensive tabbed lead editor
                  </span>
                </div>
                <ArrowRight
                  size={14}
                  className="text-[#94a3b8] dark:text-[#5c7490] opacity-60 shrink-0 transition-all duration-150 group-hover:opacity-100 group-hover:text-[#1e293b] dark:group-hover:text-[#d4e4f7] group-hover:translate-x-[3px]"
                />
              </button>

              {/* Option 2: By Auto Lead */}
              <button
                type="button"
                className="group flex items-center gap-3 w-full p-2.5 bg-white dark:bg-[#14283c] border border-transparent rounded-[9px] cursor-pointer text-left transition-all duration-150 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] relative hover:translate-x-0.5 hover:bg-[#faf5ff] dark:hover:bg-[#25244a] hover:border-[#ede9fe] dark:hover:border-[#3e3974] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                role="menuitem"
                onClick={() => {
                  closeImmediately();
                  onEditWithAutoLead?.(lead);
                }}
              >
                <span className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-lg shrink-0 transition-transform duration-150 group-hover:scale-105 bg-[#f5f3ff] dark:bg-[#292854] text-[#7c3aed] dark:text-[#c084fc] border border-[#ede9fe] dark:border-[#403875]">
                  <Sparkles size={16} />
                </span>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-[7px]">
                    <span className="text-[13px] font-semibold text-[#1e293b] dark:text-[#e2eeff]">
                      By Auto Lead
                    </span>
                    <span className="text-[10px] font-semibold py-px px-1.5 rounded-[10px] tracking-[0.02em] bg-[#ede9fe] dark:bg-[#342e61] text-[#7c3aed] dark:text-[#d8b4fe]">
                      Smart AI
                    </span>
                  </div>
                  <span className="text-[11px] text-[#64748b] dark:text-[#8fa6c1] leading-[1.3] whitespace-normal">
                    Smart paragraph parser & quick inputs
                  </span>
                </div>
                <ArrowRight
                  size={14}
                  className="text-[#94a3b8] dark:text-[#5c7490] opacity-60 shrink-0 transition-all duration-150 group-hover:opacity-100 group-hover:text-[#1e293b] dark:group-hover:text-[#d4e4f7] group-hover:translate-x-[3px]"
                />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
