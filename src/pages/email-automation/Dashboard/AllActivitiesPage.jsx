import {
  ArrowLeft,
  CheckCircle2,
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
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { dashboardApi } from "../../../api/dashboard.api";
import { ROUTES } from "../../../config/routes";

const ACTIVITY_ICON_TONES = {
  green: "text-[#00a961] bg-[#def9e8] dark:bg-emerald-500/20 dark:text-emerald-300",
  blue: "text-[#097aee] bg-[#e0efff] dark:bg-blue-500/20 dark:text-blue-300",
  amber: "text-[#c78300] bg-[#fff3d6] dark:bg-amber-500/20 dark:text-amber-300",
  purple: "text-[#912de7] bg-[#f1ddff] dark:bg-purple-500/20 dark:text-purple-300",
  sand: "text-[#aa6530] bg-[#faeddf] dark:bg-orange-500/20 dark:text-orange-300",
  red: "text-[#f23951] bg-[#ffdee3] dark:bg-rose-500/20 dark:text-rose-300",
};

const eventStyle = {
  lead: { icon: UserPlus, color: "green" },
  user: { icon: UserPlus, color: "sand" },
  pending: { icon: Clock3, color: "amber" },
  sent: { icon: Mail, color: "blue" },
  seen: { icon: Eye, color: "purple" },
  clicked: { icon: Link2, color: "purple" },
  interested: { icon: ThumbsUp, color: "green" },
  notInterested: { icon: ThumbsDown, color: "sand" },
  replied: { icon: MessageCircleReply, color: "blue" },
  failed: { icon: X, color: "red" },
};

function activityTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AllActivitiesPage() {
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    dashboardApi.activities()
      .then((data) => {
        if (active) setActivities(data.activities || []);
      })
      .catch((requestError) => active && setError(requestError.message || "Unable to load activities."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  return (
    <section className="max-w-[1100px] mx-auto">
      <header className="flex items-end justify-between gap-5 mb-5 max-[640px]:items-start max-[640px]:flex-col">
        <div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 mb-3 p-0 border-0 bg-transparent text-[#2663c9] dark:text-blue-400 text-[13px] font-bold cursor-pointer hover:underline"
            onClick={() => navigate(ROUTES.dashboard)}
          >
            <ArrowLeft size={17} /> Dashboard
          </button>
          <h1 className="m-0 text-[#102042] dark:text-slate-100 text-[32px] font-bold tracking-[-1px]">
            All Activities
          </h1>
          <p className="mt-[7px] mb-0 text-[#7184a6] dark:text-slate-400">
            Complete history of lead, email and link-tracking activity.
          </p>
        </div>
        <span className="inline-flex items-center gap-[7px] px-[13px] py-2.5 rounded-[9px] bg-[#eaf8ef] dark:bg-emerald-500/20 text-[#108450] dark:text-emerald-300 text-[13px] font-extrabold">
          <CheckCircle2 size={17} /> {activities.length} activities
        </span>
      </header>
      <div className="overflow-hidden border border-[#e2eaf4] dark:border-[#1e354b] rounded-[15px] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        {loading && <p className="py-12 px-5 m-0 text-center text-[#7184a6] dark:text-slate-400">Loading activities…</p>}
        {error && <p className="py-12 px-5 m-0 text-center text-[#d84454] dark:text-rose-400">{error}</p>}
        {!loading && !error && activities.length === 0 && (
          <p className="py-12 px-5 m-0 text-center text-[#7184a6] dark:text-slate-400">No activity found yet.</p>
        )}
        {activities.map((activity, index) => {
          const style = eventStyle[activity.type] || eventStyle.lead;
          const Icon = style.icon;
          return (
            <article
              key={`${activity.type}-${activity.occurredAt}-${index}`}
              className="grid grid-cols-[45px_1fr_auto] max-[640px]:grid-cols-[40px_1fr] items-center gap-3 min-h-[62px] px-5 py-2.5 max-[640px]:px-3.5 max-[640px]:py-[11px] border-b border-[#edf1f6] dark:border-[#1e354b] last:border-b-0 transition-colors hover:bg-[#f8fbff] dark:hover:bg-[#132940]"
            >
              <i className={`w-[35px] h-[35px] grid place-items-center rounded-[9px] ${ACTIVITY_ICON_TONES[style.color] || ACTIVITY_ICON_TONES.green}`}>
                <Icon size={20} />
              </i>
              <div className="min-w-0">
                <strong className="block text-[#1b2a46] dark:text-slate-100 text-sm truncate">{activity.title}</strong>
                <span className="block mt-[3px] text-[#6f83a5] dark:text-slate-400 text-xs truncate">{activity.detail}</span>
              </div>
              <time className="text-[#6f83a5] dark:text-slate-400 text-xs max-[640px]:text-[11px] max-[640px]:col-start-2 whitespace-nowrap">
                {activityTime(activity.occurredAt)}
              </time>
            </article>
          );
        })}
      </div>
    </section>
  );
}
