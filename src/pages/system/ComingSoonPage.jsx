export function ComingSoonPage({ title }) {
  return (
    <section className="grid place-items-center min-h-[320px] p-8 text-center rounded-2xl border border-[#dfe8f6] dark:border-[#1e354b] bg-white dark:bg-[#0f2030]">
      <div className="space-y-2">
        <p className="m-0 text-[11px] font-extrabold tracking-[1.6px] text-[#687bed] dark:text-[#8fa0ff]">
          HIGH CUSTOM ADMIN PANEL
        </p>
        <h2 className="m-0 text-2xl font-bold text-[#102a56] dark:text-slate-100">
          {title}
        </h2>
        <span className="inline-block px-3 py-1 rounded-full bg-[#eef2ff] dark:bg-[#1a314a] text-[#5c6be0] dark:text-[#93c5fd] text-xs font-semibold">
          Coming soon
        </span>
      </div>
    </section>
  );
}
