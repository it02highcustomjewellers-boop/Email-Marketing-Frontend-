import { ArrowDown, ArrowUp } from "lucide-react";

const VARIANT_STYLES = {
  leads: {
    icon: "text-[#9333ea] bg-[#f3e8ff] dark:bg-purple-500/20 dark:text-purple-300",
    blob: "after:bg-[#f1dcff] dark:after:bg-purple-500/15",
  },
  mails: {
    icon: "text-[#087cf0] bg-[#e4f1ff] dark:bg-blue-500/20 dark:text-blue-300",
    blob: "after:bg-[#dbeeff] dark:after:bg-blue-500/15",
  },
  today: {
    icon: "text-[#d97706] bg-[#fff0df] dark:bg-amber-500/20 dark:text-amber-300",
    blob: "after:bg-[#ffead3] dark:after:bg-amber-500/15",
  },
  pending: {
    icon: "text-[#e99a00] bg-[#fff3cc] dark:bg-yellow-500/20 dark:text-yellow-300",
    blob: "after:bg-[#fff0ba] dark:after:bg-yellow-500/15",
  },
  sent: {
    icon: "text-[#05a968] bg-[#def8eb] dark:bg-emerald-500/20 dark:text-emerald-300",
    blob: "after:bg-[#d8f9e8] dark:after:bg-emerald-500/15",
  },
  seen: {
    icon: "text-[#ec3a8c] bg-[#ffe5f1] dark:bg-pink-500/20 dark:text-pink-300",
    blob: "after:bg-[#ffdcec] dark:after:bg-pink-500/15",
  },
  clicked: {
    icon: "text-[#9333ea] bg-[#f0e4ff] dark:bg-violet-500/20 dark:text-violet-300",
    blob: "after:bg-[#eadcff] dark:after:bg-violet-500/15",
  },
  replied: {
    icon: "text-[#0cab68] bg-[#ddf8eb] dark:bg-emerald-500/20 dark:text-emerald-300",
    blob: "after:bg-[#d9f8e8] dark:after:bg-emerald-500/15",
  },
  interested: {
    icon: "text-[#1682ee] bg-[#e5f1ff] dark:bg-sky-500/20 dark:text-sky-300",
    blob: "after:bg-[#dcebff] dark:after:bg-sky-500/15",
  },
  failed: {
    icon: "text-[#f43f5e] bg-[#ffe5eb] dark:bg-rose-500/20 dark:text-rose-300",
    blob: "after:bg-[#ffdce4] dark:after:bg-rose-500/15",
  },
  qr: {
    icon: "text-[#a32bf4] bg-[#f1e4ff] dark:bg-fuchsia-500/20 dark:text-fuchsia-300",
    blob: "after:bg-[#eddcff] dark:after:bg-fuchsia-500/15",
  },
};

const variants = {
  "Total Leads": "leads",
  "Total Mails": "mails",
  "Today Leads": "today",
  Pending: "pending",
  "Total Sent": "sent",
  "Total Seen": "seen",
  "Total Clicked": "clicked",
  Replied: "replied",
  Interested: "interested",
  Failed: "failed",
  "QR Scans": "qr",
};

export function StatCard({
  label,
  value,
  note,
  change,
  icon: Icon,
  down = false,
  onClick,
}) {
  const variant = variants[label] ?? "leads";
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.leads;
  return (
    <article
      className={`relative overflow-hidden min-h-[132px] max-[700px]:min-h-[112px] p-5 max-[700px]:p-3.5 border border-[#e9edf4] dark:border-[#1e354b] rounded-2xl bg-white dark:bg-[#0f2030] shadow-[0_3px_8px_rgba(15,23,42,0.03),0_8px_20px_rgba(15,23,42,0.05)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition-all duration-200 hover:-translate-y-1 hover:border-[#dde4ee] dark:hover:border-[#2e4e6e] hover:shadow-[0_8px_18px_rgba(15,23,42,0.06),0_14px_30px_rgba(15,23,42,0.08)] after:content-[""] after:absolute after:w-40 after:h-[70px] after:-right-[35px] after:-bottom-[50px] after:rounded-full after:opacity-75 after:-rotate-8 after:pointer-events-none ${styles.blob} ${onClick ? "cursor-pointer" : ""}`}
      onClick={onClick}
    >
      {onClick && (
        <button
          type="button"
          className="absolute inset-0 z-[4] border-0 rounded-[inherit] bg-transparent cursor-pointer focus-visible:outline-3 focus-visible:outline-[#1676ef] focus-visible:-outline-offset-3"
          aria-label={`View ${label}`}
        />
      )}
      <button
        className="absolute z-[3] top-2.5 right-[15px] flex gap-[3px] p-[3px] border-0 bg-transparent text-[#a2aec0] dark:text-slate-500 cursor-pointer"
        type="button"
        aria-label={`More options for ${label}`}
      >
        <span className="w-1 h-1 rounded-full bg-current" />
        <span className="w-1 h-1 rounded-full bg-current" />
        <span className="w-1 h-1 rounded-full bg-current" />
      </button>
      <div className="relative z-[2] flex items-center gap-4 max-[700px]:gap-2.5 h-full">
        <div className={`w-[58px] h-[58px] max-[700px]:w-11 max-[700px]:h-11 shrink-0 flex items-center justify-center rounded-[15px] ${styles.icon}`}>
          <Icon size={30} strokeWidth={2.25} />
        </div>
        <div className="flex-1 min-w-0">
          <h6 className="m-0 mb-1 text-[#16233b] dark:text-slate-200 text-[13px] font-bold">{label}</h6>
          <h2 className="m-0 mb-[3px] text-[#07152f] dark:text-white text-[27px] max-[576px]:text-2xl font-extrabold leading-none">{value}</h2>
          <small className="block overflow-hidden text-[#71809b] dark:text-slate-400 text-[11px] font-medium whitespace-nowrap text-ellipsis">{note}</small>
        </div>
      </div>
      <em
        className={`absolute z-[3] top-12 right-4 inline-flex items-center gap-1 px-[9px] py-1.5 rounded-[9px] text-[11px] not-italic font-bold ${
          down
            ? "text-[#e5484d] bg-[#ffe8ec] dark:bg-rose-500/20 dark:text-rose-300"
            : "text-[#079455] bg-[#dcfce7] dark:bg-emerald-500/20 dark:text-emerald-300"
        }`}
      >
        {down ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
        {change}
      </em>
    </article>
  );
}
