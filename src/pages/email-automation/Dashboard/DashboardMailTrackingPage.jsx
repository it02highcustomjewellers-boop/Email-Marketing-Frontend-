import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { TrackingPage } from "../Tracking";
import { useAuth } from "../../../hooks/useAuth";
import { ROUTES } from "../../../config/routes";
import { useCallback } from "react";
import { dashboardApi } from "../../../api/dashboard.api";

export function DashboardMailTrackingPage({ status = "", activityKind = "", label = "", report = "mails" }) {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const company = user?.role === "Administrator" || user?.appRights?.allTrackingReport === true;
  const loadActivity = useCallback(async (query) => {
    const options = new URLSearchParams(query.replace(/^\?/, "")); options.set("list", report);
    const response = await dashboardApi.summary(`?${options}`);
    return {
      data: (response.leads || []).map(row => ({
        lead_name: [row.firstName, row.lastName].filter(Boolean).join(" ") || row.name || "—",
        lead_email: row.email || row.url || "—", business_type: row.businessType || "—", step: row.step || "—", variant: row.variant || "—",
        subject: row.subject || row.name || row.url || "—", scheduled_at: row.scheduledAt, sent_at: row.sentAt, seen_at: row.openedAt, failed_at: row.failedAt, error_message: row.errorMessage,
        status_badge: activityKind === "qr-scans" ? "QR Scanned" : activityKind ? "Clicked" : row.status === "failed" ? "Failed" : row.response === "interested" ? "Interested" : row.response === "notInterested" ? "Not Interested" : row.repliedAt ? "Replied" : row.openedAt ? "Opened" : row.status || "Pending", total_clicks: row.clicks || 0, qr_scans: row.qrScans || 0,
        full_name: [row.owner?.[0]?.firstName, row.owner?.[0]?.lastName].filter(Boolean).join(" ") || "—", owner_id: row.owner?.[0]?._id || row._id,
        email: row.owner?.[0]?.email || "—",
        bot_activity: row.bot_activity,
        ...Object.fromEntries([["whatsapp_clicks", "whatsapp"], ["instagram_clicks", "instagram"], ["facebook_messenger_clicks", "messenger"], ["threads_clicks", "threads"]].map(([key, type]) => [key, (row.actionLinks || []).some(link => link.type === type) ? (row.actionLinks || []).filter(link => link.type === type).reduce((sum, link) => sum + Number(link.clickCount || 0), 0) : null])),
      })),
      pagination: { total: response.total }, filterOptions: response.filterOptions || {},
    };
  }, [activityKind, report]);
  return <>
    {report === "pending" && (
      <p className="my-3 px-4 py-3 bg-[#edf5ff] dark:bg-blue-500/15 border border-[#d5e5fb] dark:border-blue-500/30 rounded-xl text-[#426395] dark:text-blue-200 text-[13px]">
        Pending includes queued emails and the next follow-up waiting for its scheduled time. It shows all currently pending emails, including future dates.
      </p>
    )}
    <Link
      className="inline-flex items-center gap-2 mb-6 text-[#226de0] dark:text-blue-400 no-underline text-[13px] font-semibold hover:underline"
      to={ROUTES.dashboard}
    >
      <ArrowLeft size={17} /> Back to Dashboard
    </Link>
    <TrackingPage key={`${activityKind}:${status}:${params}`} personal={!company} fixedStatus={status || (activityKind === "qr-scans" ? "QR Scanned" : activityKind ? "Clicked" : "")} title={label ? `${label} Tracking Report` : status ? `${status} Tracking Report` : undefined} activityKind={activityKind} reportLoader={loadActivity} initialFilters={{ step: params.get("step") || "", variant: params.get("variant") || "", businessType: params.get("businessType") || "", userId: params.get("userId") || "", startDate: params.get("startDate") || "", endDate: params.get("endDate") || "" }} />
  </>;
}
