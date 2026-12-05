import {
  AlertTriangle,
  ArrowLeft,
  BadgeAlert,
  FileQuestion,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "../../config/routes";

const COLOR_STYLES = {
  amber: {
    icon: "text-[#c98300] bg-[#fff0cf] dark:bg-amber-500/20 dark:text-amber-300",
    button: "bg-[#c98300] hover:bg-[#b57600]",
  },
  blue: {
    icon: "text-[#1976ea] bg-[#e5f1ff] dark:bg-blue-500/20 dark:text-blue-300",
    button: "bg-[#176ee8] hover:bg-[#1260cf]",
  },
  purple: {
    icon: "text-[#8347e8] bg-[#efe5ff] dark:bg-purple-500/20 dark:text-purple-300",
    button: "bg-[#7c45dc] hover:bg-[#6d38cc]",
  },
  red: {
    icon: "text-[#e43f55] bg-[#ffe4e9] dark:bg-rose-500/20 dark:text-rose-300",
    button: "bg-[#dc3d53] hover:bg-[#c83046]",
  },
};

const errorDetails = {
  400: {
    title: "Bad request",
    message: "The information sent with this request is invalid or incomplete. Please review it and try again.",
    icon: BadgeAlert,
    action: "Go back",
    color: "amber",
  },
  401: {
    title: "Authorization required",
    message: "Your session has ended or you need to sign in before accessing this page.",
    icon: LockKeyhole,
    action: "Sign in",
    color: "blue",
  },
  403: {
    title: "Forbidden",
    message: "You do not have permission to access this page or perform this action.",
    icon: ShieldAlert,
    action: "Go to dashboard",
    color: "purple",
  },
  404: {
    title: "Page not found",
    message: "The page you are looking for does not exist, has moved, or is no longer available.",
    icon: FileQuestion,
    action: "Go to dashboard",
    color: "blue",
  },
  500: {
    title: "Internal server error",
    message: "Something went wrong on our side. Please refresh the page or try again in a moment.",
    icon: AlertTriangle,
    action: "Try again",
    color: "red",
  },
};

export function ErrorPage({ status: suppliedStatus }) {
  const { code } = useParams();
  const navigate = useNavigate();
  const status = Number(suppliedStatus || code || 404);
  const detail = errorDetails[status] || errorDetails[404];
  const colorStyle = COLOR_STYLES[detail.color] || COLOR_STYLES.blue;
  const Icon = detail.icon;

  const recover = () => {
    if (status === 400) return navigate(-1);
    if (status === 401) return navigate(ROUTES.login, { replace: true });
    if (status === 500) return window.location.reload();
    return navigate(ROUTES.dashboard, { replace: true });
  };

  return (
    <main className="min-h-screen grid place-items-center p-6 max-[520px]:p-4 bg-[radial-gradient(circle_at_18%_12%,#e7f1ff,transparent_32%),radial-gradient(circle_at_84%_82%,#eee9ff,transparent_34%),#f7f9fd] dark:bg-[radial-gradient(circle_at_18%_12%,rgba(37,99,235,0.14),transparent_32%),radial-gradient(circle_at_84%_82%,rgba(124,58,237,0.12),transparent_34%),#071320]">
      <section className="w-[min(480px,100%)] box-border px-9 py-[42px] max-[520px]:px-[22px] max-[520px]:py-8 border border-[#e0e8f4] dark:border-[#1e354b] rounded-3xl max-[520px]:rounded-[19px] bg-white dark:bg-[#0f2030] shadow-[0_22px_60px_rgba(23,55,99,0.13)] dark:shadow-[0_22px_60px_rgba(0,0,0,0.45)] text-center">
        <span className="block mb-4 text-[#102957] dark:text-slate-100 text-[68px] max-[520px]:text-[58px] font-black tracking-[-4px] leading-none">
          {status}
        </span>
        <i className={`w-[76px] h-[76px] mx-auto mb-[19px] grid place-items-center rounded-[22px] ${colorStyle.icon}`}>
          <Icon size={42} strokeWidth={1.8} />
        </i>
        <h1 className="m-0 text-[#11244a] dark:text-slate-100 text-[26px] font-bold">
          {detail.title}
        </h1>
        <p className="mt-3 mx-auto mb-[26px] max-w-[365px] text-[#6b80a4] dark:text-slate-400 text-sm leading-[1.6]">
          {detail.message}
        </p>
        <div className="flex justify-center gap-2.5 flex-wrap">
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-[7px] min-h-[43px] px-4 border-0 rounded-[10px] text-white text-[13px] font-extrabold cursor-pointer transition-all active:scale-[0.98] ${colorStyle.button}`}
            onClick={recover}
          >
            {status === 500 ? <RefreshCw size={17} /> : status === 400 ? <ArrowLeft size={17} /> : null}
            {detail.action}
          </button>
          {status !== 400 && (
            <button
              type="button"
              className="inline-flex items-center justify-center gap-[7px] min-h-[43px] px-4 border border-[#d7e2f1] dark:border-[#2a455e] rounded-[10px] bg-white dark:bg-[#162b40] text-[#234575] dark:text-slate-200 text-[13px] font-extrabold cursor-pointer hover:bg-[#f6f9fe] dark:hover:bg-[#1c354f] active:scale-[0.98] transition-all"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={17} /> Go back
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
