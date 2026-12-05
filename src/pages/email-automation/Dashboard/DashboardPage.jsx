import { campaignChartData, donutSegments } from "./dashboardCharts";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CircleUserRound,
  Clock3,
  Eye,
  Link2,
  Mail,
  MessageCircleReply,
  ThumbsDown,
  ThumbsUp,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { useNavigate } from "react-router-dom";
import { ChartCard } from "../../../components/dashboard/ChartCard";
import { DashboardFilters } from "../../../components/dashboard/DashboardFilters";
import { StatCard } from "../../../components/dashboard/StatCard";
import {
  dashboardStats,
} from "./dashboard.data";
import { dashboardReports } from "./dashboardReports";
import { dashboardApi } from "../../../api/dashboard.api";
import { ROUTES } from "../../../config/routes";
import { useAuth } from "../../../hooks/useAuth";

const ACTIVITY_ICON_TONES = {
  green: "text-[#00a961] bg-[#def9e8] dark:bg-emerald-500/20 dark:text-emerald-300",
  blue: "text-[#097aee] bg-[#e0efff] dark:bg-blue-500/20 dark:text-blue-300",
  amber: "text-[#c78300] bg-[#fff3d6] dark:bg-amber-500/20 dark:text-amber-300",
  purple: "text-[#912de7] bg-[#f1ddff] dark:bg-purple-500/20 dark:text-purple-300",
  sand: "text-[#aa6530] bg-[#faeddf] dark:bg-orange-500/20 dark:text-orange-300",
  red: "text-[#f23951] bg-[#ffdee3] dark:bg-rose-500/20 dark:text-rose-300",
};

export function DonutChart({
  total,
  label,
  type,
  segments: providedSegments,
  colors: segmentColors,
}) {
  const [hovered, setHovered] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 50, y: 50 });
  // Dashboard data loads after the first render. Clear any hover item from a
  // previous chart dataset so a platform donut can never retain Campaign
  // Status text such as "Sent" or "Seen" in its tooltip.
  useEffect(() => {
    setHovered(null);
  }, [type, providedSegments]);
  const segments = providedSegments || [];
  let labelOffset = 0;
  const labels = segments.map(segment => {
    const midpoint = (labelOffset + segment.value / 2) / 100 * 2 * Math.PI;
    labelOffset += segment.value;
    return { text: `${segment.value.toFixed(1)}%`, value: segment.value,
      left: `${50 + Math.sin(midpoint) * 40}%`, top: `${50 - Math.cos(midpoint) * 40}%`, label: segment.label };
  });
  let offset = 0;
  const hoverSegment = (event, segment) => {
    const box = event.currentTarget.ownerSVGElement.getBoundingClientRect();
    setTooltipPosition({
      x: ((event.clientX - box.left) / box.width) * 100,
      y: ((event.clientY - box.top) / box.height) * 100,
    });
    setHovered(segment);
  };
  const donutBackground = providedSegments?.length
    ? `conic-gradient(${providedSegments.map((segment, index) => `${segmentColors?.[index] || "#64748b"} ${providedSegments.slice(0, index).reduce((sum, item) => sum + item.value, 0)}% ${providedSegments.slice(0, index + 1).reduce((sum, item) => sum + item.value, 0)}%`).join(", ")})`
    : "#e8edf5";
  return (
    <div
      style={donutBackground ? { background: donutBackground } : undefined}
      className="donut relative w-[220px] h-[220px] max-[620px]:w-[190px] max-[620px]:h-[190px] shrink-0 grid place-items-center rounded-full"
    >
      {labels.filter(item => item.value >= 5).map(item => (
        <b
          key={item.label}
          className="donut__label absolute z-[1] text-white text-[11px] font-extrabold leading-none -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{ left: item.left, top: item.top }}
        >
          {item.text}
        </b>
      ))}
      <svg
        className="absolute inset-0 w-full h-full z-[3] -rotate-90"
        viewBox="0 0 100 100"
        onMouseLeave={() => setHovered(null)}
      >
        {segments.map((segment) => {
          const segmentOffset = offset;
          offset += segment.value;
          return (
            <circle
              key={segment.label}
              cx="50"
              cy="50"
              r="37"
              pathLength="100"
              className="fill-none stroke-transparent stroke-[26] cursor-pointer hover:stroke-white/16 transition-colors"
              aria-label={`${segment.label}: ${segment.count}`}
              strokeDasharray={`${segment.value} ${100 - segment.value}`}
              strokeDashoffset={-segmentOffset}
              onMouseMove={(event) => hoverSegment(event, segment)}
            />
          );
        })}
      </svg>
      {hovered && (
        <span
          className="donut__tooltip absolute z-[5] min-w-[98px] px-2.5 py-2 rounded-[9px] bg-[#102542] text-white shadow-[0_8px_18px_rgba(8,28,55,0.25)] pointer-events-none -translate-x-1/2 -translate-y-[125%] text-left"
          style={{
            left: `${tooltipPosition.x}%`,
            top: `${tooltipPosition.y}%`,
          }}
        >
          <strong className="block m-0 text-white text-[11px] leading-[1.25]">{hovered.label}</strong>
          <small className="block mt-[3px] text-[#d9e5f5] text-[10px] font-semibold leading-[1.25]">
            {hovered.count} · {hovered.value.toFixed(hovered.value % 1 ? 1 : 0)}
            %
          </small>
        </span>
      )}
      <div className={`z-[2] w-[130px] h-[130px] grid place-content-center text-center rounded-full bg-white dark:bg-[#0f2030] transition-shadow ${hovered ? "shadow-[0_0_0_5px_rgba(255,255,255,0.32)]" : ""}`}>
        <span className="text-[#627799] dark:text-slate-400 text-xs">{label}</span>
        <strong className="mt-2 text-[28px] text-[#102a56] dark:text-white">{total}</strong>
      </div>
    </div>
  );
}

function Legend({ items }) {
  return (
    <ul className="grid gap-3 p-0 m-0 list-none text-xs text-[#102a56] dark:text-slate-200">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <i className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

const localDateValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function DashboardPage() {
  const navigate = useNavigate();
  const openCard = (label) => { const report = Object.values(dashboardReports).find(item => item.label === label); if (report) navigate(`${report.path}${query ? `?${query}` : ""}`); };
  const { user: currentUser } = useAuth();
  const [step, setStep] = useState("");
  const [variant, setVariant] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [userId, setUserId] = useState("");
  // A dashboard total should include existing records on first load. Users
  // can still narrow this to a reporting period from the filter.
  const [range, setRange] = useState("Today");
  const [dashboard, setDashboard] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useAutoRefresh(() => setRefreshKey(value => value + 1));
  const [error, setError] = useState("");
  const canViewAllUsers =
    currentUser?.role === "Administrator" ||
    (currentUser?.appRights?.allUserDashboard === true &&
      ["all", "company"].includes(currentUser?.dataScope));

  useEffect(() => {
    if (!canViewAllUsers) setUserId("");
  }, [canViewAllUsers]);

  const query = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    if (range === "Today") start.setHours(0, 0, 0, 0);
    if (range === "Last 7 Days") start.setDate(now.getDate() - 6);
    if (range === "Last 30 Days" || range === "This Month")
      start.setDate(range === "This Month" ? 1 : now.getDate() - 29);
    const params = new URLSearchParams();
    if (range !== "All Time") {
      params.set("startDate", localDateValue(start));
      params.set("endDate", localDateValue(now));
    }
    if (userId) params.set("userId", userId);
    if (step) params.set("step", step);
    if (variant) params.set("variant", variant);
    if (businessType) params.set("businessType", businessType);
    return params.toString();
  }, [range, userId, step, variant, businessType]);

  useEffect(() => {
    let active = true;
    dashboardApi
      .summary(query ? `?${query}` : "")
      .then((data) => {
        if (active) {
          setDashboard(data);
          setError("");
        }
      })
      .catch(
        (requestError) =>
          active &&
          setError(requestError.message || "Unable to load dashboard."),
      );
    return () => {
      active = false;
    };
  }, [query, refreshKey]);

  const stats = dashboard?.stats || {};
  const statValues = {
    "Total Leads": stats.totalLeads,
    "Total Mails": stats.totalMails,
    "Today Leads": stats.todayLeads,
    Pending: stats.pending,
    "Total Sent": stats.sent,
    "Total Seen": stats.opened,
    "Total Clicked": stats.clicked,
    Replied: stats.replied,
    Interested: stats.interested,
    Failed: stats.failed,
    "QR Scans": stats.qrScans,
  };
  const trendKey = {
    "Total Leads": "totalLeads",
    "Total Mails": "totalMails",
    "Today Leads": "todayLeads",
    Pending: "pending",
    "Total Sent": "sent",
    "Total Seen": "opened",
    "Total Clicked": "clicked",
    Replied: "replied",
    Interested: "interested",
    Failed: "failed",
    "QR Scans": "qrScans",
  };
  const liveStats = dashboardStats.map((stat) => {
    const trend = Number(dashboard?.trends?.[trendKey[stat.label]] ?? 0);
    const negativeMetric = ["Failed", "Pending"].includes(stat.label);
    return {
      ...stat,
      value: String(statValues[stat.label] ?? 0),
      change: `${Math.abs(trend)}%`,
      down: negativeMetric ? trend > 0 : trend < 0,
    };
  });
  const { total: campaignTotal, segments: campaignSegments } = campaignChartData(dashboard?.charts?.campaign);
  const platformSegments = donutSegments((dashboard?.charts?.platforms || []).map(item => ({ label: item.label, count: item.value })));
  const userOptions = [
    { value: "", label: "All Users", name: "All Users" },
    ...(dashboard?.users || []).map((item) => ({
      value: item.id,
      label: item.name,
      name: item.name,
      email: item.email,
      profileImage: item.profileImage,
      role: item.role,
    })),
  ];
  const colors = [
    "#15c48a",
    "#8b50ee",
    "#14b7cf",
    "#64748b",
    "#ff3d55",
    "#e8a33b",
  ];
  const campaignItems = campaignSegments.map((item, index) => ({
    label: item.label,
    color: item.color,
    count: item.count, value: item.value,
  }));
  const platformItems = platformSegments.map((item, index) => ({
    label: item.label,
    color: colors[index],
  }));
  const activities = dashboard?.activities || [];
  const activityStyle = {
    lead: { icon: UserPlus, color: "green" },
    sent: { icon: Mail, color: "blue" },
    pending: { icon: Clock3, color: "amber" },
    seen: { icon: Eye, color: "purple" },
    clicked: { icon: Link2, color: "purple" },
    interested: { icon: ThumbsUp, color: "green" },
    notInterested: { icon: ThumbsDown, color: "sand" },
    replied: { icon: MessageCircleReply, color: "blue" },
    user: { icon: CircleUserRound, color: "sand" },
    failed: { icon: X, color: "red" },
  };
  const activityTime = (value) => {
    const date = new Date(value);
    const difference = Date.now() - date.getTime();
    if (
      difference < 86400000 &&
      date.toDateString() === new Date().toDateString()
    )
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    if (difference < 172800000) return "Yesterday";
    return date.toLocaleDateString([], { day: "numeric", month: "short" });
  };
  return (
    <div className="max-w-[1600px] mx-auto">
      <section className="flex items-center gap-6 mb-3 max-[1050px]:flex-wrap">
        <DashboardFilters
          user={userId}
          range={range}
          step={step} variant={variant} businessType={businessType} filterOptions={dashboard?.filterOptions}
          onStepChange={setStep} onVariantChange={setVariant} onBusinessTypeChange={setBusinessType}
          users={userOptions}
          showUserFilter={canViewAllUsers}
          onUserChange={setUserId}
          onRangeChange={setRange}
        />
      </section>
      <section className="grid gap-4 max-[700px]:gap-2.5">
        <div className="grid grid-cols-5 max-[1400px]:grid-cols-3 max-[992px]:grid-cols-2 gap-4 max-[700px]:gap-2.5">
          {liveStats.slice(0, 5).map((stat) => (
            <StatCard key={stat.label} {...stat} onClick={() => openCard(stat.label)} />
          ))}
        </div>
        <div className="grid grid-cols-6 max-[1400px]:grid-cols-3 max-[992px]:grid-cols-2 gap-4 max-[700px]:gap-2.5">
          {liveStats.slice(5).map((stat) => (
            <StatCard key={stat.label} {...stat} onClick={() => openCard(stat.label)} />
          ))}
        </div>
      </section>
      <section className="grid grid-cols-[1.07fr_1.07fr_0.98fr] max-[1450px]:grid-cols-2 max-[1050px]:grid-cols-1 gap-[17px] mt-[18px]">
        <ChartCard
          title={
            <>
              <BarChart3 /> Campaign Status Overview
            </>
          }
          action={
            <button className="flex items-center gap-[5px] border border-[#e6ecf3] dark:border-[#243d54] rounded-lg px-2.5 py-2 bg-white dark:bg-[#132940] text-[#1f3150] dark:text-slate-200 text-[11px] font-extrabold hover:border-[#b9cee8] hover:bg-[#f8fbff] dark:hover:bg-[#193552] transition-all">
              <CalendarDays size={15} />
              {range}
            </button>
          }
        >
          <div className="min-h-[299px] flex items-center justify-center gap-7 max-[620px]:flex-col max-[620px]:gap-[18px] p-4">
            <DonutChart
              key="campaign-status-donut"
              label="Total Mails"
              total={String(campaignTotal)}
              type="campaign"
              segments={campaignSegments}
              colors={campaignSegments.map(item => item.color)}
            />
            {campaignItems.length ? <Legend items={campaignItems} /> : <p className="text-xs text-[#627799] dark:text-slate-400">No emails in this period.</p>}
          </div>
        </ChartCard>
        <ChartCard
          title={
            <>
              <BarChart3 /> Platform Click Tracking
            </>
          }
          action={
            <button className="flex items-center gap-[5px] border border-[#e6ecf3] dark:border-[#243d54] rounded-lg px-2.5 py-2 bg-white dark:bg-[#132940] text-[#1f3150] dark:text-slate-200 text-[11px] font-extrabold hover:border-[#b9cee8] hover:bg-[#f8fbff] dark:hover:bg-[#193552] transition-all">
              <CalendarDays size={15} />
              {range}
            </button>
          }
        >
          <div className="min-h-[299px] flex items-center justify-center gap-7 max-[620px]:flex-col max-[620px]:gap-[18px] p-4">
            <DonutChart
              key="platform-click-donut"
              label="Total Clicks"
              total={String(platformSegments.reduce((sum, item) => sum + item.count, 0))}
              type="platform"
              segments={platformSegments}
              colors={colors}
            />
            <Legend
              items={platformItems}
            />
          </div>
        </ChartCard>
        <section className="max-[1450px]:col-span-2 max-[1050px]:col-auto overflow-hidden rounded-xl border border-transparent dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_7px_18px_rgba(26,52,89,0.07)] dark:shadow-[0_8px_22px_rgba(0,0,0,0.35)] transition-all duration-200 hover:-translate-y-[3px] hover:border-[#d9e5f3] dark:hover:border-[#2e4e6e] hover:shadow-[0_10px_24px_rgba(26,52,89,0.13)]">
          <header className="min-h-[63px] flex items-center justify-between px-[18px] border-b border-[#e6ecf3] dark:border-[#1e354b]">
            <h2 className="flex items-center gap-[11px] m-0 text-base font-bold text-[#102a56] dark:text-slate-100 [&_svg]:text-[#00a867]">
              <BarChart3 /> Recent Activity
            </h2>
            <button
              type="button"
              className="flex items-center gap-[5px] border-0 rounded-lg px-2.5 py-2 bg-[#fff3d5] hover:bg-[#ffedbe] dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-[#ae7008] dark:text-amber-300 text-[11px] font-extrabold cursor-pointer transition-colors"
              onClick={() => navigate(ROUTES.allActivities)}
            >
              View All <ArrowRight size={15} />
            </button>
          </header>
          <div>
            {activities.length === 0 && (
              <div className="min-h-[285px] grid place-content-center justify-items-center p-7 text-center">
                <span className="grid place-items-center w-[52px] h-[52px] mb-3.5 border border-[#d7f1e4] dark:border-emerald-500/30 rounded-2xl text-[#00a867] dark:text-emerald-300 bg-[linear-gradient(145deg,#ecfff5,#dff8eb)] dark:bg-emerald-500/15">
                  <Clock3 size={23} />
                </span>
                <strong className="text-[#183256] dark:text-slate-100 text-sm">No activity yet</strong>
                <p className="max-w-[220px] mt-2 mb-0 text-[#7285a2] dark:text-slate-400 text-xs leading-[1.55]">
                  New leads, email activity, and link clicks will appear here.
                </p>
              </div>
            )}
            {activities.map((activity, index) => {
              const style = activityStyle[activity.type] || activityStyle.lead;
              const Icon = style.icon;
              return (
                <article
                  key={`${activity.type}-${activity.occurredAt}-${index}`}
                  className="min-h-[57px] grid grid-cols-[43px_1fr_auto] items-center gap-2.5 px-[18px] py-[7px] border-b border-[#e8edf3] dark:border-[#1e354b] last:border-b-0 transition-colors hover:bg-[#f8fbff] dark:hover:bg-[#132940]"
                >
                  <i className={`w-[35px] h-[35px] grid place-items-center rounded-[9px] ${ACTIVITY_ICON_TONES[style.color] || ACTIVITY_ICON_TONES.green}`}>
                    <Icon size={20} />
                  </i>
                  <div className="min-w-0">
                    <strong className="block text-xs text-[#102a56] dark:text-slate-100 truncate">{activity.title}</strong>
                    <span className="block text-[11px] text-[#61779c] dark:text-slate-400 truncate">{activity.detail}</span>
                  </div>
                  <time className="self-start pt-1 whitespace-nowrap text-[11px] text-[#61779c] dark:text-slate-400">{activityTime(activity.occurredAt)}</time>
                </article>
              );
            })}
          </div>
        </section>
      </section>
      {error && (
        <p className="mt-4 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
