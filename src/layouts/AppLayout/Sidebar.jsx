import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  ContactRound,
  Crown,
  ClipboardList,
  House,
  Sparkles,
  Settings,
  UsersRound,
  ChevronRight,
  ChevronLeft,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import hcjLogo from "../../assets/hcj-logo.png";
import hcjEmblem from "../../assets/hcj-emblem.png";

const STORAGE_KEY = "hcj-sidebar-collapsed";

const navigationItems = [
  { label: "Dashboard", icon: House },
  { label: "Casting", icon: Sparkles, hasSubmenu: true },
  { label: "Workers", icon: UsersRound, hasSubmenu: true },
  { label: "Reports", icon: ClipboardList, hasSubmenu: true },
  { label: "Settings", icon: Settings },
];

export default function Sidebar({
  theme,
  isMobileOpen = false,
  onClose,
  onNavigate,
  items = navigationItems,
  initialActiveItem = "",
  brandSubtitle = "CRM",
  onHomeClick,
}) {
  const [activeItem, setActiveItem] = useState(initialActiveItem);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });

  // Reactive theme detection: works with theme prop or DOM dark-theme marker
  const [isDarkState, setIsDarkState] = useState(() => {
    if (theme) return theme === "dark";
    if (typeof document !== "undefined") {
      return (
        document.documentElement.classList.contains("dark-theme") ||
        document.body.classList.contains("dark-theme") ||
        Boolean(document.querySelector(".app-shell.dark-theme"))
      );
    }
    return false;
  });

  useEffect(() => {
    if (theme) {
      setIsDarkState(theme === "dark");
      return;
    }
    const checkDark = () => {
      const darkActive =
        document.documentElement.classList.contains("dark-theme") ||
        document.body.classList.contains("dark-theme") ||
        Boolean(document.querySelector(".app-shell.dark-theme"));
      setIsDarkState(darkActive);
    };
    checkDark();
    const observer = new MutationObserver(checkDark);
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [theme]);

  // Computed isDark value that is synchronous on theme prop
  const isDark = theme ? theme === "dark" : isDarkState;

  // Floating flyout / tooltip state for collapsed rail mode
  const [flyoutInfo, setFlyoutInfo] = useState(null);
  const flyoutTimerRef = useRef(null);

  // Track which groups are expanded in the sidebar dropdown
  const [expandedGroups, setExpandedGroups] = useState(() => {
    const initial = new Set();
    items.forEach((item) => {
      if (item.children && item.children.length > 0) {
        if (
          item.label === initialActiveItem ||
          item.children.some((c) => c.label === initialActiveItem)
        ) {
          initial.add(item.label);
        }
      }
    });
    return initial;
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
    setFlyoutInfo(null);
  };

  const [prevInitialItem, setPrevInitialItem] = useState(initialActiveItem);
  if (prevInitialItem !== initialActiveItem) {
    setPrevInitialItem(initialActiveItem);
    setActiveItem(initialActiveItem);
    items.forEach((item) => {
      if (item.children && item.children.length > 0) {
        if (
          item.label === initialActiveItem ||
          item.children.some((c) => c.label === initialActiveItem)
        ) {
          setExpandedGroups((prev) => new Set(prev).add(item.label));
        }
      }
    });
  }

  // Keyboard shortcut Ctrl+B / Cmd+B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
        const target = e.target;
        const isInput =
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable);
        if (!isInput) {
          e.preventDefault();
          toggleCollapse();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close flyout on scroll or window resize
  useEffect(() => {
    const handleScrollOrResize = () => {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
      setFlyoutInfo(null);
    };
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, []);

  const handleParentClick = (item) => {
    if (isCollapsed) {
      if (item.children && item.children.length > 0) {
        const firstChild = item.children[0].label;
        setActiveItem(firstChild);
        onNavigate?.(firstChild);
      } else {
        setActiveItem(item.label);
        onNavigate?.(item.label);
      }
      setFlyoutInfo(null);
      onClose?.();
      return;
    }

    if (item.children && item.children.length > 0) {
      setExpandedGroups((prev) => {
        const next = new Set(prev);
        if (next.has(item.label)) {
          next.delete(item.label);
        } else {
          next.add(item.label);
        }
        return next;
      });
    } else {
      setActiveItem(item.label);
      onNavigate?.(item.label);
      onClose?.();
    }
  };

  const handleChildClick = (childLabel) => {
    setActiveItem(childLabel);
    onNavigate?.(childLabel);
    setFlyoutInfo(null);
    onClose?.();
  };

  const handleItemMouseEnter = (item, Icon, children, e) => {
    if (!isCollapsed) return;
    if (flyoutTimerRef.current) {
      clearTimeout(flyoutTimerRef.current);
      flyoutTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setFlyoutInfo({
      label: item.label,
      Icon,
      children,
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  };

  const handleItemMouseLeave = () => {
    if (!isCollapsed) return;
    flyoutTimerRef.current = setTimeout(() => {
      setFlyoutInfo(null);
    }, 140);
  };

  const handleFlyoutMouseEnter = () => {
    if (flyoutTimerRef.current) {
      clearTimeout(flyoutTimerRef.current);
      flyoutTimerRef.current = null;
    }
  };

  const handleFlyoutMouseLeave = () => {
    flyoutTimerRef.current = setTimeout(() => {
      setFlyoutInfo(null);
    }, 120);
  };

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-[150] hidden max-[900px]:block border-0 bg-black/65 cursor-pointer"
          aria-label="Close navigation menu"
          onClick={onClose}
        />
      )}
      <aside
        className={`sticky top-0 self-start shrink-0 h-screen min-h-screen overflow-hidden select-none transition-[width,min-width] duration-[240ms] [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:z-[160] max-[900px]:w-[min(270px,calc(100vw-48px))] max-[900px]:min-w-0 max-[900px]:block max-[900px]:transition-transform max-[900px]:duration-[220ms] max-[900px]:ease-in-out ${
          isCollapsed ? "w-[74px] min-w-[74px]" : "w-[262px] min-w-[262px]"
        } ${isMobileOpen ? "max-[900px]:translate-x-0" : "max-[900px]:-translate-x-[105%]"} ${
          isDark
            ? "bg-gradient-to-b from-[#081525] via-[#071320] to-[#040c17] border-r border-[#1a2e44] text-slate-200 shadow-[4px_0_28px_rgba(0,0,0,0.45)]"
            : "bg-gradient-to-b from-white via-[#fcfdfe] to-[#f4f7fb] border-r border-[#e8eef7] text-slate-700 shadow-[2px_0_16px_rgba(0,30,70,0.03)]"
        }`}
        aria-label="Sidebar navigation"
      >
        <div
          className={`sidebar-scroll h-full flex flex-col relative z-[1] overflow-y-auto overflow-x-hidden transition-[padding] duration-200 ease-in-out ${
            isCollapsed
              ? "py-4 px-2 max-[900px]:pt-5 max-[900px]:pb-3.5 max-[900px]:px-3"
              : "pt-4 pb-3.5 px-3"
          }`}
        >
          <button
            type="button"
            className={`hidden max-[900px]:grid max-[900px]:place-items-center max-[900px]:absolute max-[900px]:top-3 max-[900px]:right-2.5 max-[900px]:z-[5] max-[900px]:w-8 max-[900px]:h-8 max-[900px]:rounded-[6px] max-[900px]:border max-[900px]:cursor-pointer ${
              isDark
                ? "border-[#203a55] bg-[#10263b] text-[#ffd057]"
                : "border-slate-200 bg-white text-[#003882]"
            }`}
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <X size={20} />
          </button>

          {/* Brand Header */}
          <div className="relative flex flex-col items-center w-full">
            {isCollapsed ? (
              <div
                className="relative text-center cursor-pointer group w-full"
                onClick={toggleCollapse}
                title="Click to expand sidebar (Ctrl+B)"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleCollapse();
                  }
                }}
              >
                <div
                  className="mx-auto flex items-center justify-center w-[46px] h-[46px] rounded-xl bg-white shadow-[0_2px_10px_rgba(0,0,0,0.22)] border border-[rgba(255,193,65,0.45)] p-1.5 transition-all duration-200 ease-in-out group-hover:scale-105 group-hover:border-[#ffd057] group-hover:shadow-[0_4px_14px_rgba(183,136,19,0.25)]"
                  title="High Custom Jewellers - Click to expand (Ctrl+B)"
                >
                  <img
                    src={hcjEmblem}
                    alt="High Custom Jewellers"
                    className="w-full h-full object-contain drop-shadow-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                <div
                  className={`relative text-center w-full ${
                    onHomeClick ? "cursor-pointer" : "cursor-default"
                  }`}
                  onClick={onHomeClick}
                  title={onHomeClick ? "Home / Switch CRM" : undefined}
                  role={onHomeClick ? "button" : undefined}
                  tabIndex={onHomeClick ? 0 : undefined}
                >
                  <div className="relative flex items-center justify-center w-[188px] max-w-full mx-auto px-3 py-2 rounded-xl bg-white shadow-[0_4px_16px_rgba(0,0,0,0.22)] border border-[rgba(255,193,65,0.4)] transition-all duration-200 ease-in-out hover:scale-[1.02]">
                    <img
                      src={hcjLogo}
                      alt="High Custom Jewellers"
                      className="w-full h-auto max-h-[46px] object-contain drop-shadow-sm"
                    />
                  </div>
                  <div
                    className={`mt-2.5 inline-flex items-center gap-1.5 py-0.5 px-2.5 rounded-[20px] transition-colors ${
                      isDark
                        ? "bg-[#10263b] border border-[#203a55] text-[#ffd057]"
                        : "bg-blue-50/90 border border-blue-200/80 text-[#003882]"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] shadow-[0_0_6px_#10b981]" />
                    <span className="text-[11px] font-semibold tracking-[0.04em] uppercase whitespace-nowrap">
                      {brandSubtitle}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            className={`border-none h-px mx-1.5 ${
              isCollapsed
                ? isDark
                  ? "my-3.5 bg-[#1e344e]"
                  : "my-3.5 bg-slate-200"
                : isDark
                  ? "mt-[18px] mb-3.5 bg-gradient-to-r from-transparent via-[#1e344e] to-transparent"
                  : "mt-[18px] mb-3.5 bg-gradient-to-r from-transparent via-slate-200 to-transparent"
            }`}
          />

          {/* Navigation Section */}
          <div className="flex flex-col">
            {isCollapsed ? (
              <div className="flex justify-center pb-2 max-[900px]:hidden">
                <button
                  type="button"
                  className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-all duration-150 ease-in-out ${
                    isDark
                      ? "text-slate-400 hover:text-[#ffd057] hover:bg-[#10263b] active:scale-95"
                      : "text-slate-400 hover:text-[#003882] hover:bg-[#003882]/10 active:scale-95"
                  }`}
                  onClick={toggleCollapse}
                  title="Expand sidebar (Ctrl+B)"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen size={16} strokeWidth={2.2} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between px-2.5 pb-2">
                <span
                  className={`text-[10.5px] font-bold tracking-[0.1em] uppercase ${
                    isDark ? "text-[#64748b]" : "text-[#829ab1]"
                  }`}
                >
                  NAVIGATION
                </span>
                <button
                  type="button"
                  className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer transition-all duration-150 ease-in-out max-[900px]:hidden ${
                    isDark
                      ? "text-slate-400 hover:text-[#ffd057] hover:bg-[#10263b] active:scale-95"
                      : "text-slate-400 hover:text-[#003882] hover:bg-[#003882]/10 active:scale-95"
                  }`}
                  onClick={toggleCollapse}
                  title="Collapse sidebar (Ctrl+B)"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose size={15} strokeWidth={2.2} />
                </button>
              </div>
            )}

            <nav
              className="flex flex-col gap-[5px]"
              aria-label="Main navigation"
            >
              {items.map(({ label, icon: Icon, hasSubmenu, children }) => {
                const hasChildren = Boolean(children && children.length > 0);
                const isExpanded = expandedGroups.has(label);
                const isChildActive = Boolean(
                  hasChildren && children.some((c) => c.label === activeItem),
                );
                const isItemActive = activeItem === label || isChildActive;

                return (
                  <div
                    className="flex flex-col gap-0.5 relative"
                    key={label}
                    onMouseEnter={(e) =>
                      handleItemMouseEnter({ label }, Icon, children, e)
                    }
                    onMouseLeave={handleItemMouseLeave}
                  >
                    <button
                      type="button"
                      className={`group flex items-center relative font-inherit text-[14.5px] text-left cursor-pointer transition-all duration-[180ms] ease-in-out ${
                        isCollapsed
                          ? isItemActive
                            ? isDark
                              ? "min-h-[44px] w-12 p-0 mx-auto justify-center rounded-[10px] gap-0 bg-[#132c4a] text-[#ffd057] border border-[#ffd057]/50 shadow-[0_0_16px_rgba(255,208,87,0.2)] font-semibold"
                              : "min-h-[44px] w-12 p-0 mx-auto justify-center rounded-[10px] gap-0 bg-[#003882]/10 text-[#003882] border border-[#003882]/30 shadow-[0_2px_8px_rgba(0,56,130,0.12)] font-semibold"
                            : isDark
                              ? "min-h-[44px] w-12 p-0 mx-auto justify-center rounded-[10px] gap-0 border border-transparent text-[#94a3b8] font-medium hover:bg-[#10263b] hover:text-[#ffd057] hover:scale-105"
                              : "min-h-[44px] w-12 p-0 mx-auto justify-center rounded-[10px] gap-0 border border-transparent text-[#475569] font-medium hover:bg-[#f0f4f9] hover:text-[#003882] hover:scale-105"
                          : isItemActive
                            ? isDark
                              ? "min-h-[46px] w-full px-3.5 gap-3 rounded-[10px] border border-[#ffd057]/40 bg-gradient-to-r from-[#132c4a] via-[#10263b] to-transparent text-[#ffd057] font-semibold shadow-[0_4px_16px_rgba(0,0,0,0.25)] before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3.5px] before:rounded-[4px] before:bg-gradient-to-b before:from-[#ffd057] before:to-[#d4af37] before:shadow-[0_0_8px_rgba(255,208,87,0.7)]"
                              : "min-h-[46px] w-full px-3.5 gap-3 rounded-[10px] border border-[#003882]/25 bg-gradient-to-r from-[#003882]/10 via-[#003882]/5 to-transparent text-[#003882] font-semibold shadow-[0_2px_8px_rgba(0,56,130,0.06)] before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3.5px] before:rounded-[4px] before:bg-gradient-to-b before:from-[#003882] before:to-[#c7974a] before:shadow-[0_0_8px_rgba(0,56,130,0.4)]"
                            : isDark
                              ? "min-h-[46px] w-full px-3.5 gap-3 rounded-[10px] border border-transparent text-[#94a3b8] font-medium hover:bg-[#10263b] hover:text-[#f8fafc] hover:border-[#1e344e]/60 hover:translate-x-0.5"
                              : "min-h-[46px] w-full px-3.5 gap-3 rounded-[10px] border border-transparent text-[#475569] font-medium hover:bg-[#f0f4f9] hover:text-[#003882] hover:border-slate-200/60 hover:translate-x-0.5"
                      }`}
                      aria-current={activeItem === label ? "page" : undefined}
                      aria-expanded={hasChildren ? isExpanded : undefined}
                      onClick={() => handleParentClick({ label, children })}
                    >
                      <span
                        className={`flex items-center justify-center transition-colors duration-[180ms] ease-in-out ${
                          isCollapsed
                            ? "w-auto min-w-0 m-0 max-[900px]:w-[22px] max-[900px]:min-w-[22px]"
                            : "w-[22px] min-w-[22px]"
                        } ${
                          isItemActive
                            ? isDark
                              ? "text-[#ffd057]"
                              : "text-[#003882]"
                            : "text-inherit"
                        }`}
                      >
                        <Icon size={20} strokeWidth={2.1} />
                      </span>
                      <span
                        className={`flex-1 whitespace-nowrap ${
                          isCollapsed ? "hidden max-[900px]:block" : "block"
                        }`}
                      >
                        {label}
                      </span>

                      {(hasChildren || hasSubmenu) && (
                        <ChevronRight
                          className={`transition-[transform,color] duration-200 ease-in-out shrink-0 ${
                            isCollapsed ? "hidden max-[900px]:block" : "block"
                          } ${
                            isExpanded
                              ? isDark
                                ? "rotate-90 text-[#ffd057]"
                                : "rotate-90 text-[#003882]"
                              : isItemActive
                                ? isDark
                                  ? "text-[#ffd057]"
                                  : "text-[#003882]"
                                : isDark
                                  ? "text-[#64748b] group-hover:text-slate-200"
                                  : "text-slate-400 group-hover:text-slate-600"
                          }`}
                          size={16}
                          strokeWidth={2.2}
                        />
                      )}
                    </button>

                    {hasChildren && isExpanded && (
                      <div
                        className={`mt-0.5 mb-1 ml-[22px] py-0.5 pl-3.5 flex flex-col gap-0.5 ${
                          isDark
                            ? "border-l border-[#1e344e]"
                            : "border-l border-slate-200"
                        } ${isCollapsed ? "hidden max-[900px]:flex" : "flex"}`}
                        role="group"
                        aria-label={`${label} sub-items`}
                      >
                        {children.map(
                          ({
                            label: childLabel,
                            icon: ChildIcon = ContactRound,
                          }) => {
                            const isThisChildActive = activeItem === childLabel;
                            return (
                              <button
                                key={childLabel}
                                type="button"
                                className={`min-h-[35px] px-2.5 gap-2 flex items-center border-0 font-inherit text-[13.5px] text-left cursor-pointer rounded-[6px] transition-all duration-150 ease-in-out hover:translate-x-0.5 ${
                                  isThisChildActive
                                    ? isDark
                                      ? "text-[#ffd057] font-semibold bg-[#132c4a]"
                                      : "text-[#003882] font-semibold bg-[#003882]/8"
                                    : isDark
                                      ? "text-[#94a3b8] bg-transparent hover:text-[#ffd057] hover:bg-[#10263b]"
                                      : "text-[#486581] bg-transparent hover:text-[#003882] hover:bg-[#f0f4f9]"
                                }`}
                                aria-current={
                                  isThisChildActive ? "page" : undefined
                                }
                                onClick={() => handleChildClick(childLabel)}
                              >
                                <ChildIcon size={15} strokeWidth={2} />
                                <span>{childLabel}</span>
                              </button>
                            );
                          },
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </div>
      </aside>

      {/* Floating Flyout / Tooltip for Collapsed Sidebar */}
      {isCollapsed &&
        flyoutInfo &&
        createPortal(
          <div
            className="fixed -translate-y-1/2 z-[99999] pointer-events-auto animate-[flyoutFadeIn_0.15s_ease_forwards]"
            style={{
              top: `${flyoutInfo.top}px`,
              left: `${flyoutInfo.left}px`,
            }}
            onMouseEnter={handleFlyoutMouseEnter}
            onMouseLeave={handleFlyoutMouseLeave}
          >
            {flyoutInfo.children && flyoutInfo.children.length > 0 ? (
              <div
                className={`min-w-[190px] max-w-[250px] rounded-[10px] p-1.5 ${
                  isDark
                    ? "bg-[#0b1b2c] border border-[#203a55] shadow-[0_12px_30px_rgba(0,0,0,0.65)]"
                    : "bg-white border border-slate-200 shadow-[0_12px_28px_rgba(0,30,70,0.12)]"
                }`}
                role="menu"
              >
                <div
                  className={`flex items-center gap-2 p-2 pb-2 text-[13.5px] font-semibold ${
                    isDark
                      ? "border-b border-[#203a55] text-[#ffd057]"
                      : "border-b border-slate-100 text-[#003882]"
                  }`}
                >
                  {flyoutInfo.Icon && (
                    <flyoutInfo.Icon size={16} strokeWidth={2.2} />
                  )}
                  <span className="flex-1">{flyoutInfo.label}</span>
                  <span
                    className={`py-px px-1.5 text-[11px] font-semibold rounded-[10px] ${
                      isDark
                        ? "bg-[#10263b] text-[#ffd057] border border-[#203a55]"
                        : "bg-blue-50 text-[#003882] border border-blue-200"
                    }`}
                  >
                    {flyoutInfo.children.length}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 pt-1">
                  {flyoutInfo.children.map(
                    ({ label: childLabel, icon: ChildIcon = ContactRound }) => {
                      const isThisChildActive = activeItem === childLabel;
                      return (
                        <button
                          key={childLabel}
                          type="button"
                          className={`flex items-center gap-2 py-[7px] px-2.5 border-0 rounded-[6px] font-inherit text-[13px] text-left cursor-pointer transition-all duration-150 ease-in-out hover:translate-x-0.5 ${
                            isThisChildActive
                              ? isDark
                                ? "bg-[#132c4a] text-[#ffd057] font-semibold"
                                : "bg-[#003882]/10 text-[#003882] font-semibold"
                              : isDark
                                ? "bg-transparent text-slate-300 hover:bg-[#10263b] hover:text-[#ffd057]"
                                : "bg-transparent text-slate-700 hover:bg-[#f0f4f9] hover:text-[#003882]"
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleChildClick(childLabel);
                          }}
                        >
                          <ChildIcon size={15} strokeWidth={2} />
                          <span>{childLabel}</span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            ) : (
              <div
                className={`py-[7px] px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap ${
                  isDark
                    ? "bg-[#0b1b2c] border border-[#203a55] text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
                    : "bg-white border border-slate-200 text-slate-800 shadow-[0_8px_20px_rgba(0,30,70,0.12)]"
                }`}
                role="tooltip"
              >
                <span>{flyoutInfo.label}</span>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
