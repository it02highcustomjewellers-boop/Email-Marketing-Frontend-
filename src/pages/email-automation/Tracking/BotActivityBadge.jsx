export function BotActivityBadge({ activity, kind }) {
  const count = activity?.[`${kind}Count`];
  const detected = Number(count) > 0;
  const at = activity?.[`${kind}At`];
  const reason = detected
    ? `${activity?.[`${kind}Reason`] || "Suspected automated request"}${at ? ` · ${new Date(at).toLocaleString()}` : ""}`
    : count == null ? "No detection data recorded. Historical activity cannot be classified retroactively."
    : "No bot identified in recorded requests. This does not confirm human activity.";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-help ${
        detected
          ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
          : "bg-slate-100 text-slate-500 dark:bg-slate-700/40 dark:text-slate-400"
      }`}
      title={reason}
      tabIndex={0}
    >
      {count == null ? "—" : detected ? `Detected · ${count}` : "0 detected"}
    </span>
  );
}
