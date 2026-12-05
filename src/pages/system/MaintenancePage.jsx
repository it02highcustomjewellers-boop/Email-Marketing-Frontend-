import { Clock3, RefreshCw, Wrench } from "lucide-react";

export function MaintenancePage() {
  return (
    <main className="min-h-screen grid place-items-center p-6 max-[520px]:p-4 bg-[radial-gradient(circle_at_15%_15%,#fff0cf,transparent_31%),radial-gradient(circle_at_82%_85%,#e6f0ff,transparent_34%),#f8fafc] dark:bg-[radial-gradient(circle_at_15%_15%,rgba(213,138,0,0.14),transparent_31%),radial-gradient(circle_at_82%_85%,rgba(29,112,232,0.14),transparent_34%),#071320]">
      <section className="w-[min(505px,100%)] box-border px-[38px] py-12 max-[520px]:px-[22px] max-[520px]:py-9 border border-[#e5e9ef] dark:border-[#1e354b] rounded-[25px] max-[520px]:rounded-[20px] bg-white dark:bg-[#0f2030] shadow-[0_22px_60px_rgba(22,47,83,0.12)] dark:shadow-[0_22px_60px_rgba(0,0,0,0.45)] text-center">
        <span className="inline-flex items-center gap-1.5 mb-[23px] px-[11px] py-[7px] rounded-[20px] bg-[#fff4d7] dark:bg-amber-500/20 text-[#ad7108] dark:text-amber-300 text-xs font-extrabold">
          <Clock3 size={15} /> Scheduled maintenance
        </span>
        <i className="w-[82px] h-[82px] mx-auto mb-5 grid place-items-center rounded-3xl text-[#d58a00] dark:text-amber-300 bg-[#fff0c9] dark:bg-amber-500/20">
          <Wrench size={43} strokeWidth={1.8} />
        </i>
        <h1 className="m-0 text-[#14284d] dark:text-slate-100 text-[29px] max-[520px]:text-[25px] font-bold tracking-[-0.7px]">
          We&apos;ll be back shortly
        </h1>
        <p className="max-w-[390px] mt-[13px] mx-auto mb-7 text-[#6d82a4] dark:text-slate-400 text-sm leading-[1.65]">
          High Custom Jewellers is currently undergoing maintenance to improve your experience. Please check back in a few minutes.
        </p>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-[17px] border-0 rounded-[10px] bg-[#1d70e8] hover:bg-[#1264d8] active:scale-[0.98] text-white text-[13px] font-extrabold cursor-pointer transition-all"
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={17} /> Try again
        </button>
      </section>
    </main>
  );
}
