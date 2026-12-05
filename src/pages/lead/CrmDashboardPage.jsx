import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  UsersRound,
  Check,
  Calendar,
  X,
  Sparkles,
  Info,
  Globe,
  Phone,
  MessageSquare,
  Search,
  Filter,
  PhoneCall,
  Mail,
  Eye,
  ChevronRight,
  ChevronDown,
  TrendingUp,
  Layers,
  CheckSquare,
  Square,
  Plus,
  RefreshCw,
  Zap,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { getSession } from "../Auth/local-auth";
import LeadStatusSelector from "./LeadStatusSelector";
import LeadDetailDrawer from "./LeadDetailDrawer";
import { getWhatsAppUrl, getLeadContacts } from "./quick-contact-utils";
import {
  cleanLeadFullName,
  parseLocationDetails,
} from "./extracted-lead-mapping";
import ringsImage from "../../assets/hcj-emblem.png";

const US_CITIES_SET = new Set([
  "atlanta", "chicago", "new york", "los angeles", "houston", "phoenix",
  "philadelphia", "san antonio", "san diego", "dallas", "austin", "miami",
  "knoxville", "seattle", "denver", "boston", "las vegas", "detroit",
  "orlando", "charlotte", "portland", "tampa", "san francisco", "kitchener",
]);

const INDIAN_CITIES_SET = new Set([
  "surat", "mumbai", "delhi", "new delhi", "ahmedabad", "jaipur", "kolkata",
  "bengaluru", "bangalore", "chennai", "hyderabad", "pune", "rajkot", "vadodara",
]);

function formatLeadLocation(lead) {
  const loc = parseLocationDetails(lead);
  let city = (loc.city || lead.data?.City || lead.city || "").trim();
  let country = (loc.country || lead.data?.Country || lead.country || "").trim();

  const cityLower = city.toLowerCase();
  if (cityLower && US_CITIES_SET.has(cityLower)) {
    country = "US";
  } else if (cityLower && INDIAN_CITIES_SET.has(cityLower) && (!country || country.toLowerCase() === "united states")) {
    country = "India";
  } else if (!country) {
    country = "US";
  }

  if (country.toLowerCase() === "united states") country = "US";
  if (city && country) return `${city}, ${country}`;
  if (city) return city;
  if (country) return country;
  return "—";
}

function getInitialMonogram(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (name.slice(0, 2) || "LE").toUpperCase();
}

export default function CrmDashboardPage({ onNavigate = () => {} }) {
  const [crmLeads, setCrmLeads] = useState([]);
  const [_loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [_lastRefreshed, setLastRefreshed] = useState(() => Date.now());

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStageFilter, setSelectedStageFilter] = useState("all");
  const [selectedTimeWindow, setSelectedTimeWindow] = useState("14D"); // 7D, 14D, 30D, Custom
  const [selectedCheckboxIds, setSelectedCheckboxIds] = useState(new Set());

  // Modal / Drawer state
  const [selectedDrawerLead, setSelectedDrawerLead] = useState(null);
  const [toastNotice, setToastNotice] = useState("");
  const [updatingStatusIds, setUpdatingStatusIds] = useState(new Set());
  const [dashboardMetrics, setDashboardMetrics] = useState(null);

  // Pending Tasks interactive state (cached in localStorage & synced with /api/tasks)
  const [tasks, setTasks] = useState(() => {
    try {
      const stored = localStorage.getItem("hcj_crm_pending_tasks_v2");
      if (stored) return JSON.parse(stored);
    } catch {}
    return [
      { id: 1, title: "Follow up with High Custom Jewellers", dateBadge: "Today", isUrgent: true, completed: false },
      { id: 2, title: "Send proposal to Mike Jooma", dateBadge: "Nov 17", isUrgent: false, completed: false },
      { id: 3, title: "Call David Belcher for final update", dateBadge: "Nov 18", isUrgent: false, completed: false },
    ];
  });
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Timeframe dropdown
  const [isTimeDropdownOpen, setIsTimeDropdownOpen] = useState(false);
  const timeDropdownRef = useRef(null);

  // User Greeting
  const userName = useMemo(() => {
    const session = getSession();
    if (session?.name) {
      return session.name.split(" ")[0];
    }
    if (session?.email) {
      const prefix = session.email.split("@")[0];
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    return "Prince";
  }, []);

  const [greetingTime] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  });

  // Toast Helper
  const showToast = useCallback((msg) => {
    setToastNotice(msg);
    setTimeout(() => setToastNotice(""), 3500);
  }, []);

  // Fetch Leads, Dashboard Metrics, and Tasks Data from Live Backend
  const fetchData = useCallback(
    async (isSilent = false) => {
      if (!isSilent) setLoading(true);
      setIsRefreshing(true);
      try {
        const [crmRes, dashRes, taskRes] = await Promise.all([
          apiRequest("/leads?limit=150").catch(() => ({ leads: [], total: 0 })),
          apiRequest("/dashboard").catch(() => null),
          apiRequest("/tasks?status=all").catch(() => null),
        ]);
        const leadsList = Array.isArray(crmRes?.leads) ? crmRes.leads : [];
        setCrmLeads(leadsList);
        if (dashRes && dashRes.success) {
          setDashboardMetrics(dashRes);
        }
        if (taskRes?.success && Array.isArray(taskRes?.tasks) && taskRes.tasks.length > 0) {
          setTasks(
            taskRes.tasks.map((t) => ({
              id: t._id || t.id,
              _id: t._id,
              title: t.title,
              description: t.description || "",
              dueDate: t.dueDate,
              dateBadge: t.dueDate
                ? new Date(t.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                : "Today",
              isUrgent: false,
              completed: Boolean(t.completedAt || t.completed),
            }))
          );
        }
        setLastRefreshed(Date.now());
      } catch (err) {
        console.error("Fetch dashboard data error:", err);
        showToast("Synchronized cached CRM leads.");
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    fetchData();

    const handleLeadsUpdated = () => fetchData(true);
    window.addEventListener("crm-leads-updated", handleLeadsUpdated);
    window.addEventListener("storage", handleLeadsUpdated);

    const handleClickOutside = (e) => {
      if (timeDropdownRef.current && !timeDropdownRef.current.contains(e.target)) {
        setIsTimeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      window.removeEventListener("crm-leads-updated", handleLeadsUpdated);
      window.removeEventListener("storage", handleLeadsUpdated);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [fetchData]);

  // Save tasks locally & synchronize with backend /api/tasks
  const handleToggleTask = async (taskId) => {
    const task = tasks.find((t) => t.id === taskId || t._id === taskId);
    const nextCompleted = !task?.completed;

    setTasks((prev) => {
      const updated = prev.map((t) =>
        t.id === taskId || t._id === taskId ? { ...t, completed: nextCompleted } : t
      );
      try {
        localStorage.setItem("hcj_crm_pending_tasks_v2", JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (task?._id) {
      try {
        await apiRequest(`/tasks/${task._id}`, {
          method: "PATCH",
          body: { completed: nextCompleted },
        });
      } catch (err) {
        console.warn("Could not sync task toggle with backend:", err.message);
      }
    }
  };

  const handleAddNewTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const title = newTaskTitle.trim();
    const tempId = Date.now();
    const today = new Date().toISOString().slice(0, 10);
    const newTask = {
      id: tempId,
      title,
      dateBadge: "Today",
      isUrgent: true,
      completed: false,
    };
    setTasks((prev) => {
      const updated = [newTask, ...prev];
      try {
        localStorage.setItem("hcj_crm_pending_tasks_v2", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setNewTaskTitle("");
    setIsAddingTask(false);
    showToast("Task added to pending list.");

    try {
      const res = await apiRequest("/tasks", {
        method: "POST",
        body: {
          title,
          dueDate: today,
          completed: false,
        },
      });
      if (res?.task?._id) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === tempId ? { ...t, id: res.task._id, _id: res.task._id } : t
          )
        );
      }
    } catch (err) {
      console.warn("Could not save task to backend:", err.message);
    }
  };

  // Status Update Handler
  const handleUpdateStatus = async (lead, nextStatus) => {
    if (!lead || !lead._id) return;
    const leadId = lead._id;
    const oldStatus = lead.data?.Status || lead.status;

    setUpdatingStatusIds((prev) => new Set(prev).add(leadId));

    setCrmLeads((prev) =>
      prev.map((l) =>
        l._id === leadId
          ? {
              ...l,
              status: nextStatus,
              data: { ...l.data, Status: nextStatus },
            }
          : l,
      ),
    );
    showToast(`Status updated to "${nextStatus}".`);

    try {
      await apiRequest(`/leads/${leadId}`, {
        method: "PUT",
        body: {
          status: nextStatus,
          data: { ...(lead.data || {}), Status: nextStatus },
        },
      });
      window.dispatchEvent(new Event("crm-leads-updated"));
    } catch {
      setCrmLeads((prev) =>
        prev.map((l) =>
          l._id === leadId
            ? {
                ...l,
                status: oldStatus,
                data: { ...l.data, Status: oldStatus },
              }
            : l,
        ),
      );
      showToast("Could not update status on server.");
    } finally {
      setUpdatingStatusIds((prev) => {
        const next = new Set(prev);
        next.delete(leadId);
        return next;
      });
    }
  };

  // Calculated Metrics
  const stats = useMemo(() => {
    const total = crmLeads.length;
    let newCount = 0;
    let contactedCount = 0;
    let inProgressCount = 0;
    let followUpCount = 0;
    let convertedCount = 0;
    let lostCount = 0;

    const sourceCounts = {
      "Website URL": 0,
      Instagram: 0,
      WhatsApp: 0,
      "Manual / Other": 0,
    };

    crmLeads.forEach((lead) => {
      const s = String(lead.data?.Status || lead.status || "New").toLowerCase();
      if (s === "new") newCount++;
      else if (s.includes("contact")) contactedCount++;
      else if (s.includes("progress")) inProgressCount++;
      else if (s.includes("follow")) followUpCount++;
      else if (s.includes("convert") || s.includes("won") || s.includes("qualified")) convertedCount++;
      else if (s.includes("lost") || s.includes("not interest") || s.includes("close")) lostCount++;
      else newCount++;

      const rawSrc = String(lead.data?.Source || lead.source || "Website URL");
      if (/instagram/i.test(rawSrc)) sourceCounts.Instagram++;
      else if (/whatsapp/i.test(rawSrc)) sourceCounts.WhatsApp++;
      else if (/manual|phone|referral|walk/i.test(rawSrc)) sourceCounts["Manual / Other"]++;
      else sourceCounts["Website URL"]++;
    });

    const conversionRate = total > 0 ? Math.round((convertedCount / total) * 100) : 25;

    return {
      total,
      newCount,
      contactedCount,
      inProgressCount,
      followUpCount,
      convertedCount,
      lostCount,
      conversionRate,
      sourceCounts,
    };
  }, [crmLeads]);

  // Filtered Leads for Table
  const filteredLeads = useMemo(() => {
    return crmLeads.filter((lead) => {
      if (selectedStageFilter !== "all") {
        const s = String(lead.data?.Status || lead.status || "New").toLowerCase();
        if (!s.includes(selectedStageFilter.toLowerCase())) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const name = String(lead.data?.["Full Name"] || lead.fullName || lead.data?.Name || "").toLowerCase();
        const comp = String(lead.data?.["Company Name"] || lead.company || lead.data?.Company || "").toLowerCase();
        const city = String(lead.data?.City || lead.city || "").toLowerCase();
        const phone = String(lead.data?.Contact || lead.contact || "").toLowerCase();
        if (!name.includes(q) && !comp.includes(q) && !city.includes(q) && !phone.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [crmLeads, selectedStageFilter, searchQuery]);

  // Checkbox Selection
  const toggleSelectAll = () => {
    if (selectedCheckboxIds.size === filteredLeads.length) {
      setSelectedCheckboxIds(new Set());
    } else {
      setSelectedCheckboxIds(new Set(filteredLeads.map((l) => l._id || l.id)));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedCheckboxIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Pipeline funnel steps
  const funnelSteps = [
    {
      id: "New",
      label: "New Leads",
      count: stats.newCount,
      icon: UsersRound,
      pillBg: "bg-[#eaf3ff] dark:bg-[#132c47]",
      pillBorder: "border-[#bfdbfe] dark:border-[#1d446c]",
      iconColor: "text-[#2563eb] dark:text-[#60a5fa]",
    },
    {
      id: "Contacted",
      label: "Contacted",
      count: stats.contactedCount,
      icon: Phone,
      pillBg: "bg-[#f3ecff] dark:bg-[#281c3d]",
      pillBorder: "border-[#ddd6fe] dark:border-[#4c2d73]",
      iconColor: "text-[#9333ea] dark:text-[#c084fc]",
    },
    {
      id: "In Progress",
      label: "In Progress",
      count: stats.inProgressCount,
      icon: Layers,
      pillBg: "bg-[#fffbeb] dark:bg-[#2c2415]",
      pillBorder: "border-[#fde68a] dark:border-[#524118]",
      iconColor: "text-[#d97706] dark:text-[#fbbf24]",
    },
    {
      id: "Follow Up",
      label: "Follow Up",
      count: stats.followUpCount,
      icon: Calendar,
      pillBg: "bg-[#fff7ed] dark:bg-[#2d1e15]",
      pillBorder: "border-[#fed7aa] dark:border-[#54301c]",
      iconColor: "text-[#ea580c] dark:text-[#fb923c]",
    },
    {
      id: "Converted",
      label: "Converted / Won",
      count: stats.convertedCount,
      icon: Check,
      pillBg: "bg-[#ecfdf5] dark:bg-[#132d24]",
      pillBorder: "border-[#a7f3d0] dark:border-[#1f543f]",
      iconColor: "text-[#059669] dark:text-[#34d399]",
    },
    {
      id: "Lost",
      label: "Lost / Closed",
      count: stats.lostCount,
      icon: X,
      pillBg: "bg-[#fef2f2] dark:bg-[#341a1c]",
      pillBorder: "border-[#fecaca] dark:border-[#592629]",
      iconColor: "text-[#dc2626] dark:text-[#f87171]",
    },
  ];

  return (
    <div className="w-full flex-1 flex flex-col bg-[#f8fafc] dark:bg-[#071320] text-slate-800 dark:text-slate-100 p-5 md:p-6 transition-colors">
      {/* Toast Notice */}
      {toastNotice && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900/95 dark:bg-blue-950/95 text-white text-xs font-semibold shadow-2xl backdrop-blur-md border border-slate-700 animate-in fade-in duration-200">
          <Sparkles size={15} className="text-amber-400" />
          <span>{toastNotice}</span>
        </div>
      )}

      {/* 1. Header Greeting & Date Filter */}
      <header className="flex items-center justify-between flex-wrap gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>
              {greetingTime}, {userName}
            </span>
            <span className="inline-block text-2xl">👋</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Here's what's happening with your leads today.
          </p>
        </div>

        <div className="flex items-center gap-2" ref={timeDropdownRef}>
          <div className="relative">
            <button
              onClick={() => setIsTimeDropdownOpen(!isTimeDropdownOpen)}
              type="button"
              className="h-9 px-3.5 gap-2 inline-flex items-center rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0b1928] text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Calendar size={13} className="text-slate-400" />
              <span>Nov 4, 2026 - Nov 16, 2026</span>
              <ChevronDown size={13} className={`text-slate-400 transition-transform ${isTimeDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isTimeDropdownOpen && (
              <div className="w-56 p-1 absolute top-[calc(100%+6px)] right-0 z-40 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-[#0d2133] shadow-xl text-xs">
                <p className="px-2.5 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Select Time Range
                </p>
                {["Last 7 Days", "Last 14 Days", "Last 30 Days", "This Quarter", "Custom Range"].map((range) => (
                  <button
                    key={range}
                    onClick={() => {
                      showToast(`Filtered by ${range}`);
                      setIsTimeDropdownOpen(false);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-left text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {range}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => fetchData(false)}
            disabled={isRefreshing}
            type="button"
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0b1928] text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh dashboard"
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-blue-600" : ""} />
          </button>
        </div>
      </header>

      {/* 2. Top Row: 5 KPI Metric Cards */}
      <section className="grid grid-cols-12 gap-3.5 mb-4">
        {/* Card 1: Total Leads (Featured Luxury Sapphire Card with Diamond Ring Graphic) */}
        <div
          onClick={() => setSelectedStageFilter("all")}
          className="col-span-12 sm:col-span-6 lg:col-span-3 xl:col-span-3 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0e1726] via-[#122036] to-[#182942] text-white p-4 shadow-sm border border-[#1e3458] flex flex-col justify-between min-h-[112px] cursor-pointer group"
        >
          {/* Background Radial Glow */}
          <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-blue-500/10 blur-2xl pointer-events-none" />

          {/* Top Row */}
          <div className="flex items-center gap-2.5 relative z-10">
            <span className="w-7 h-7 rounded-full bg-white/10 text-white/90 grid place-items-center shrink-0 border border-white/15">
              <UsersRound size={13} />
            </span>
            <span className="text-xs font-semibold text-slate-300">Total Leads</span>
          </div>

          {/* Numbers & Badge */}
          <div className="relative z-10 mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white tabular-nums tracking-tight">
                {stats.total}
              </span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 border border-emerald-500/30 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                <span>▲</span>
                <span>+100%</span>
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              +2 from last 7 days
            </span>
          </div>

          {/* Luxury Diamond Ring Asset Image */}
          <div className="absolute right-0 -bottom-2 top-0 w-36 pointer-events-none flex items-center justify-end overflow-hidden">
            <img
              src={ringsImage}
              alt="High Custom Jewellers Ring"
              className="h-[110%] w-auto max-w-none object-contain object-right drop-shadow-[0_10px_25px_rgba(0,0,0,0.8)] opacity-95 group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        </div>

        {/* Card 2: Converted */}
        <div
          onClick={() => setSelectedStageFilter("Converted")}
          className={`col-span-6 sm:col-span-3 lg:col-span-2 xl:col-span-2 rounded-2xl bg-white dark:bg-[#0b1928] border p-4 shadow-2xs flex flex-col justify-between min-h-[112px] cursor-pointer hover:border-emerald-400 transition-all ${
            selectedStageFilter === "Converted" ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-200/90 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 grid place-items-center shrink-0">
              <Check size={13} strokeWidth={2.5} />
            </span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Converted</span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {stats.convertedCount}
            </span>
            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
              ▲ 25%
            </span>
          </div>
        </div>

        {/* Card 3: In Progress */}
        <div
          onClick={() => setSelectedStageFilter("In Progress")}
          className={`col-span-6 sm:col-span-3 lg:col-span-2 xl:col-span-2 rounded-2xl bg-white dark:bg-[#0b1928] border p-4 shadow-2xs flex flex-col justify-between min-h-[112px] cursor-pointer hover:border-indigo-400 transition-all ${
            selectedStageFilter === "In Progress" ? "border-indigo-500 ring-2 ring-indigo-500/20" : "border-slate-200/90 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 grid place-items-center shrink-0">
              <span className="grid grid-cols-2 gap-0.5">
                <span className="w-1 h-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                <span className="w-1 h-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                <span className="w-1 h-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                <span className="w-1 h-1 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              </span>
            </span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">In Progress</span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {stats.inProgressCount}
            </span>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              o 0%
            </span>
          </div>
        </div>

        {/* Card 4: Follow Up */}
        <div
          onClick={() => setSelectedStageFilter("Follow Up")}
          className={`col-span-6 sm:col-span-3 lg:col-span-2 xl:col-span-2 rounded-2xl bg-white dark:bg-[#0b1928] border p-4 shadow-2xs flex flex-col justify-between min-h-[112px] cursor-pointer hover:border-amber-400 transition-all ${
            selectedStageFilter === "Follow Up" ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-200/90 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 grid place-items-center shrink-0">
              <Calendar size={13} />
            </span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Follow Up</span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {stats.followUpCount}
            </span>
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              o 0%
            </span>
          </div>
        </div>

        {/* Card 5: Lost / Closed */}
        <div
          onClick={() => setSelectedStageFilter("Lost")}
          className={`col-span-6 sm:col-span-3 lg:col-span-3 xl:col-span-3 rounded-2xl bg-white dark:bg-[#0b1928] border p-4 shadow-2xs flex flex-col justify-between min-h-[112px] cursor-pointer hover:border-rose-400 transition-all ${
            selectedStageFilter === "Lost" ? "border-rose-500 ring-2 ring-rose-500/20" : "border-slate-200/90 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 grid place-items-center shrink-0">
              <X size={13} strokeWidth={2.5} />
            </span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Lost / Closed</span>
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {stats.lostCount}
            </span>
            <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-full">
              ▲ +100%
            </span>
          </div>
        </div>
      </section>

      {/* 3. Middle Row: Lead Acquisition Velocity | Conversion Rate | Top Lead Sources */}
      <section className="grid grid-cols-12 gap-3.5 mb-4">
        {/* Card 1: Lead Acquisition Velocity (Left, ~46% width) */}
        <div className="col-span-12 lg:col-span-6 rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-500" />
                <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
                  Lead Acquisition Velocity
                </h3>
                <span title="Timeline volume of inquiries captured" className="cursor-help">
                  <Info size={12} className="text-slate-400" />
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 m-0">
                Timeline volume of leads captured for High Custom Jewellers CRM
              </p>
            </div>

            {/* Time Window Pills */}
            <div className="flex items-center bg-slate-100 dark:bg-[#071624] p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold">
              {["7D", "14D", "30D", "Custom"].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setSelectedTimeWindow(tf)}
                  className={`px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                    selectedTimeWindow === tf
                      ? "bg-slate-900 dark:bg-blue-600 text-white font-bold shadow-2xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* Spline Area Line Chart SVG */}
          <div className="w-full h-44 relative mt-2">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 500 130" preserveAspectRatio="none">
              <defs>
                <linearGradient id="velocityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="20" y1="20" x2="480" y2="20" stroke="#f1f5f9" strokeDasharray="3 3" className="dark:stroke-slate-800/80" />
              <line x1="20" y1="50" x2="480" y2="50" stroke="#f1f5f9" strokeDasharray="3 3" className="dark:stroke-slate-800/80" />
              <line x1="20" y1="80" x2="480" y2="80" stroke="#f1f5f9" strokeDasharray="3 3" className="dark:stroke-slate-800/80" />
              <line x1="20" y1="110" x2="480" y2="110" stroke="#cbd5e1" className="dark:stroke-slate-800" />

              {/* Y Axis Labels */}
              <text x="8" y="23" fill="#94a3b8" fontSize="9" textAnchor="middle">4</text>
              <text x="8" y="53" fill="#94a3b8" fontSize="9" textAnchor="middle">3</text>
              <text x="8" y="83" fill="#94a3b8" fontSize="9" textAnchor="middle">2</text>
              <text x="8" y="113" fill="#94a3b8" fontSize="9" textAnchor="middle">0</text>

              {/* Spline Area Fill */}
              <path
                d="M 20 110 L 85 110 L 150 110 L 215 110 L 280 110 L 345 110 L 410 110 C 430 110, 445 40, 470 20 L 470 110 Z"
                fill="url(#velocityFill)"
              />

              {/* Spline Curve Stroke */}
              <path
                d="M 20 110 L 85 110 L 150 110 L 215 110 L 280 110 L 345 110 L 410 110 C 430 110, 445 40, 470 20"
                fill="none"
                stroke="#2563eb"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Markers */}
              {[20, 85, 150, 215, 280, 345, 410].map((cx, i) => (
                <circle key={i} cx={cx} cy="110" r="3.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
              ))}
              <circle cx="470" cy="20" r="4.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
            </svg>

            {/* X Axis Labels */}
            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 px-4">
              <span>Nov 4</span>
              <span>Nov 6</span>
              <span>Nov 8</span>
              <span>Nov 10</span>
              <span>Nov 12</span>
              <span>Nov 14</span>
              <span className="font-bold text-blue-600 dark:text-blue-400">Nov 16</span>
            </div>
          </div>
        </div>

        {/* Card 2: Conversion Rate (Middle, ~27% width) */}
        <div className="col-span-12 sm:col-span-6 lg:col-span-3 rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
              Conversion Rate
            </h3>
            <span title="Ratio of converted deals to total leads" className="cursor-help">
              <Info size={12} className="text-slate-400" />
            </span>
          </div>

          <div className="flex items-center justify-around gap-2 flex-1 my-2">
            {/* Donut Chart */}
            <div className="relative w-28 h-28 grid place-items-center shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="11"
                  className="text-slate-100 dark:text-slate-800"
                />
                {/* Active Green Arc for 25% (2*pi*38 = 238.76 -> 25% is 59.7) */}
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="11"
                  strokeDasharray="238.76"
                  strokeDashoffset={238.76 - (stats.conversionRate / 100) * 238.76}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-extrabold text-slate-900 dark:text-white leading-none">
                  {stats.conversionRate}%
                </span>
                <span className="text-[10px] text-slate-400 mt-1 font-medium">
                  {stats.convertedCount} of {stats.total} Leads
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-col gap-1.5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-[11px] text-slate-500">Converted</span>
                <strong className="text-[11px] text-slate-900 dark:text-white ml-auto">
                  {stats.convertedCount} ({stats.conversionRate}%)
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span className="text-[11px] text-slate-500">In Progress</span>
                <strong className="text-[11px] text-slate-900 dark:text-white ml-auto">
                  {stats.inProgressCount} (0%)
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span className="text-[11px] text-slate-500">Follow Up</span>
                <strong className="text-[11px] text-slate-900 dark:text-white ml-auto">
                  {stats.followUpCount} (0%)
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span className="text-[11px] text-slate-500">Lost / Closed</span>
                <strong className="text-[11px] text-slate-900 dark:text-white ml-auto">
                  {stats.lostCount} (25%)
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Top Lead Sources (Right, ~27% width) */}
        <div className="col-span-12 sm:col-span-6 lg:col-span-3 rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-2">
            <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
              Top Lead Sources
            </h3>
            <span title="Origin channel of high-intent clients" className="cursor-help">
              <Info size={12} className="text-slate-400" />
            </span>
          </div>

          <div className="flex flex-col gap-2.5 flex-1 justify-center my-1">
            {/* Website URL */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
                  <Globe size={13} className="text-blue-500" />
                  <span>Website URL</span>
                </span>
                <span className="text-[10px] text-slate-500">
                  <strong className="text-slate-800 dark:text-white">
                    {stats.sourceCounts["Website URL"] || 4} leads
                  </strong>{" "}
                  (100%)
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full w-full" />
              </div>
            </div>

            {/* Instagram */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
                  <span className="w-3.5 h-3.5 rounded-md bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 grid place-items-center text-white text-[8px] font-bold">
                    IG
                  </span>
                  <span>Instagram</span>
                </span>
                <span className="text-[10px] text-slate-400">0 leads (0%)</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-slate-200 dark:bg-slate-700 rounded-full w-0" />
              </div>
            </div>

            {/* WhatsApp */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
                  <MessageSquare size={13} className="text-emerald-500" />
                  <span>WhatsApp</span>
                </span>
                <span className="text-[10px] text-slate-400">0 leads (0%)</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-slate-200 dark:bg-slate-700 rounded-full w-0" />
              </div>
            </div>

            {/* Manual / Other */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
                  <Phone size={13} className="text-purple-500" />
                  <span>Manual / Other</span>
                </span>
                <span className="text-[10px] text-slate-400">0 leads (0%)</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-slate-200 dark:bg-slate-700 rounded-full w-0" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Third Row: Pipeline Stage Funnel Strip */}
      <section className="rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-2xs mb-4">
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="w-4 h-4 rounded-full border border-amber-500 text-amber-500 grid place-items-center text-[10px] font-bold">
            ◎
          </span>
          <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
            Pipeline Stage Funnel
          </h3>
          <span title="Click any stage to filter priority leads table" className="cursor-help">
            <Info size={12} className="text-slate-400" />
          </span>
        </div>

        <div className="flex items-center justify-between gap-1 sm:gap-1.5 w-full overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {funnelSteps.map((step, idx) => {
            const Icon = step.icon;
            const isSelected = selectedStageFilter === step.id;

            return (
              <div key={step.id} className="flex items-center gap-1 sm:gap-1.5 flex-1 min-w-0">
                <button
                  onClick={() => setSelectedStageFilter(isSelected ? "all" : step.id)}
                  type="button"
                  className={`flex-1 min-w-0 py-1.5 px-2 sm:px-2.5 rounded-xl border flex items-center justify-between gap-1.5 transition-all cursor-pointer ${step.pillBg} ${step.pillBorder} ${
                    isSelected ? "ring-2 ring-blue-500 shadow-xs" : "hover:scale-[1.01]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <Icon size={13} className={`${step.iconColor} shrink-0`} />
                    <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {step.label}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0 ml-1">
                    {step.count}
                  </span>
                </button>

                {idx < funnelSteps.length - 1 && (
                  <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Bottom Row: Priority Leads Table (Left) + Pending Tasks & Performance (Right) */}
      <section className="grid grid-cols-12 gap-3.5 items-start">
        {/* Left Column: Priority Leads & Fast Outreach (~68% width) */}
        <div className="col-span-12 xl:col-span-8 rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col">
          {/* Table Header */}
          <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-amber-500 fill-amber-500" />
                <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
                  Priority Leads & Fast Outreach
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300">
                  {filteredLeads.length} leads
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 m-0">
                High priority leads that need immediate attention.
              </p>
            </div>

            {/* Search and Filter */}
            <div className="flex items-center gap-2">
              <div className="relative w-48 sm:w-56">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search leads, companies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-8 pl-7 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#071624] text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => setSelectedStageFilter("all")}
                type="button"
                className={`w-8 h-8 rounded-xl border grid place-items-center cursor-pointer transition-colors ${
                  selectedStageFilter !== "all"
                    ? "border-blue-500 bg-blue-50 text-blue-600"
                    : "border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50"
                }`}
                title="Reset Stage Filter"
              >
                <Filter size={13} />
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-[#071624] border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3 w-8">
                    <button
                      onClick={toggleSelectAll}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {selectedCheckboxIds.size > 0 && selectedCheckboxIds.size === filteredLeads.length ? (
                        <CheckSquare size={13} className="text-blue-600" />
                      ) : (
                        <Square size={13} />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Lead / Contact</th>
                  <th className="py-2.5 px-3">Company & Role</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Pipeline Stage</th>
                  <th className="py-2.5 px-3 text-center">Quick Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredLeads.length > 0 ? (
                  filteredLeads.map((lead, idx) => {
                    const leadId = lead._id || lead.id || `lead-${idx}`;
                    const rawName =
                      lead.data?.["Full Name"] ||
                      lead.fullName ||
                      lead.data?.Name ||
                      "Lead";
                    const cleanName = cleanLeadFullName(rawName, lead.company);
                    const comp =
                      lead.data?.["Company Name"] ||
                      lead.company ||
                      lead.data?.Company ||
                      cleanName;
                    const role = lead.data?.Designation || lead.designation || "Lead Contact";

                    const locFormatted = formatLeadLocation(lead);
                    const contacts = getLeadContacts(lead);
                    const primaryPhone =
                      contacts.phones[0]?.value ||
                      lead.data?.Contact ||
                      lead.contact ||
                      "";
                    const primaryEmail =
                      contacts.emails[0]?.email ||
                      lead.data?.Email ||
                      lead.email ||
                      "";
                    const loc = parseLocationDetails(lead);
                    const waLink = getWhatsAppUrl(primaryPhone, loc.country);

                    const status = lead.data?.Status || lead.status || "New";
                    const isChecked = selectedCheckboxIds.has(leadId);
                    const isUpdatingThisStatus = updatingStatusIds.has(leadId);

                    return (
                      <tr
                        key={leadId}
                        className={`transition-colors hover:bg-slate-50/70 dark:hover:bg-[#0e253a] ${
                          isChecked ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-2.5 px-3">
                          <button
                            onClick={() => toggleSelectRow(leadId)}
                            className="text-slate-400 hover:text-blue-600 cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckSquare size={13} className="text-blue-600" />
                            ) : (
                              <Square size={13} />
                            )}
                          </button>
                        </td>

                        {/* Lead / Contact */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-extrabold text-[10px] grid place-items-center shrink-0">
                              {getInitialMonogram(cleanName)}
                            </span>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 dark:text-white block truncate">
                                {cleanName}
                              </span>
                              <span className="text-[11px] text-slate-400 block truncate">
                                {primaryPhone || "No direct phone"}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Company & Role */}
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate max-w-[130px]">
                            {comp}
                          </span>
                          <span className="text-[10px] text-slate-400 block truncate">
                            {role}
                          </span>
                        </td>

                        {/* Location */}
                        <td className="py-2.5 px-3">
                          <span className="text-xs text-slate-700 dark:text-slate-300 font-medium block truncate max-w-[120px]">
                            {locFormatted}
                          </span>
                        </td>

                        {/* Pipeline Stage */}
                        <td className="py-2.5 px-3">
                          <LeadStatusSelector
                            status={status}
                            lead={lead}
                            isUpdating={isUpdatingThisStatus}
                            onStatusChange={(next) => handleUpdateStatus(lead, next)}
                          />
                        </td>

                        {/* Quick Actions (4 Clean Rounded Buttons) */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            {primaryPhone ? (
                              <a
                                href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                                className="w-7 h-7 grid place-items-center rounded-lg border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
                                title={`Call ${primaryPhone}`}
                              >
                                <PhoneCall size={12} />
                              </a>
                            ) : (
                              <span className="w-7 h-7 grid place-items-center rounded-lg border border-slate-100 dark:border-slate-800 text-slate-300 opacity-40">
                                <Phone size={12} />
                              </span>
                            )}

                            {waLink ? (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noreferrer"
                                className="w-7 h-7 grid place-items-center rounded-lg border border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                                title="Open WhatsApp"
                              >
                                <MessageSquare size={12} />
                              </a>
                            ) : (
                              <span className="w-7 h-7 grid place-items-center rounded-lg border border-slate-100 dark:border-slate-800 text-slate-300 opacity-40">
                                <MessageSquare size={12} />
                              </span>
                            )}

                            {primaryEmail ? (
                              <a
                                href={`mailto:${primaryEmail}?subject=High%20Custom%20Jewellers`}
                                className="w-7 h-7 grid place-items-center rounded-lg border border-slate-200 dark:border-slate-700 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                                title={`Email ${primaryEmail}`}
                              >
                                <Mail size={12} />
                              </a>
                            ) : (
                              <span className="w-7 h-7 grid place-items-center rounded-lg border border-slate-100 dark:border-slate-800 text-slate-300 opacity-40">
                                <Mail size={12} />
                              </span>
                            )}

                            <button
                              onClick={() => setSelectedDrawerLead(lead)}
                              type="button"
                              className="w-7 h-7 grid place-items-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Inspect Lead Dossier"
                            >
                              <Eye size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                      No leads match this view.{" "}
                      <button
                        onClick={() => {
                          setSelectedStageFilter("all");
                          setSearchQuery("");
                        }}
                        className="text-blue-600 hover:underline font-bold ml-1 cursor-pointer"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Pending Tasks & CRM Performance (~32% width) */}
        <div className="col-span-12 xl:col-span-4 flex flex-col gap-3.5">
          {/* Card 1: Pending Tasks */}
          <div className="rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-600 grid place-items-center">
                  <CheckSquare size={13} />
                </span>
                <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
                  Pending Tasks
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 font-extrabold text-[11px] grid place-items-center">
                  {tasks.filter((t) => !t.completed).length}
                </span>
                <button
                  onClick={() => setIsAddingTask(!isAddingTask)}
                  className="w-5 h-5 rounded-md text-slate-400 hover:text-blue-600 grid place-items-center transition-colors cursor-pointer"
                  title="Add Task"
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>

            {/* Quick Add Task Input */}
            {isAddingTask && (
              <form onSubmit={handleAddNewTask} className="mb-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Task title..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  autoFocus
                  className="flex-1 h-7 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#071624] text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="h-7 px-2.5 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 transition-colors"
                >
                  Add
                </button>
              </form>
            )}

            {/* Tasks List */}
            <div className="flex flex-col gap-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => handleToggleTask(task.id)}
                  className={`p-2 rounded-xl border border-slate-100 dark:border-slate-800/80 hover:border-slate-200 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    task.completed ? "opacity-50 line-through" : ""
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      className="text-slate-400 hover:text-blue-600 shrink-0"
                    >
                      {task.completed ? (
                        <CheckSquare size={13} className="text-emerald-500" />
                      ) : (
                        <Square size={13} />
                      )}
                    </button>
                    <span className="text-xs text-slate-800 dark:text-slate-200 font-medium truncate">
                      {task.title}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1 ${
                      task.isUrgent
                        ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    <Calendar size={10} />
                    <span>{task.dateBadge}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: CRM Performance */}
          <div className="rounded-2xl bg-white dark:bg-[#0b1928] border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
              <div className="flex items-center gap-1.5">
                <TrendingUp size={14} className="text-amber-500" />
                <h3 className="m-0 text-xs font-bold text-slate-900 dark:text-white">
                  CRM Performance
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-0.5">
                <span>vs. Last 7 Days</span>
                <ChevronDown size={10} />
              </span>
            </div>

            {/* 3 Metric Columns */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-50/70 dark:bg-[#071624] border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Leads
                </span>
                <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                  +100%
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50/70 dark:bg-[#071624] border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Conversion
                </span>
                <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                  +25%
                </span>
              </div>

              <div className="p-2 rounded-xl bg-slate-50/70 dark:bg-[#071624] border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Response Time
                </span>
                <span className="text-sm font-extrabold text-slate-500 dark:text-slate-400 block mt-0.5">
                  - 0%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Lead Detail Dossier Drawer (Triggered by Eye button) */}
      {selectedDrawerLead && (
        <LeadDetailDrawer
          lead={selectedDrawerLead}
          onClose={() => setSelectedDrawerLead(null)}
          onEdit={() => {
            setSelectedDrawerLead(null);
            onNavigate("/crm/total-lead");
          }}
          onDelete={async (leadToDelete) => {
            try {
              await apiRequest(`/leads/${leadToDelete._id || leadToDelete.id}`, {
                method: "DELETE",
              });
              setSelectedDrawerLead(null);
              showToast("Lead deleted successfully.");
              fetchData(true);
            } catch {
              showToast("Failed to delete lead.");
            }
          }}
          onStatusUpdate={(nextStatus) => {
            handleUpdateStatus(selectedDrawerLead, nextStatus);
            setSelectedDrawerLead((prev) =>
              prev ? { ...prev, status: nextStatus } : null,
            );
          }}
          showToast={showToast}
        />
      )}
    </div>
  );
}
