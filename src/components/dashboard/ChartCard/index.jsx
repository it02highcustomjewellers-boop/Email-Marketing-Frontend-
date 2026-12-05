export function ChartCard({ title, children, action }) {
  return (
    <section className="overflow-hidden rounded-xl border border-transparent dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_7px_18px_rgba(26,52,89,0.07)] dark:shadow-[0_8px_22px_rgba(0,0,0,0.35)] transition-all duration-200 hover:-translate-y-[3px] hover:border-[#d9e5f3] dark:hover:border-[#2e4e6e] hover:shadow-[0_10px_24px_rgba(26,52,89,0.13)]">
      <header className="min-h-[63px] flex items-center justify-between px-[18px] border-b border-[#e6ecf3] dark:border-[#1e354b]">
        <h2 className="flex items-center gap-[11px] m-0 text-base font-bold text-[#102a56] dark:text-slate-100 [&_svg]:text-[#00a867]">
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
