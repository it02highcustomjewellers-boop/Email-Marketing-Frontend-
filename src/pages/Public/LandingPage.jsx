import { Link } from "react-router-dom";
import { ROUTES } from "../../config/routes";

export function LandingPage() {
  return (
    <main className="box-border h-full min-h-full px-5 overflow-x-hidden overflow-y-auto text-[#e8eff8] bg-[radial-gradient(circle_at_top_right,#183b59_0,#071525_48%,#040b14_100%)] font-sans">
      <header className="w-[min(1080px,100%)] mx-auto flex items-center justify-between gap-5 py-[26px]">
        <Link
          className="text-[#f5cd6d] font-extrabold tracking-[0.11em] no-underline hover:opacity-90 transition-opacity"
          to="/landing-page"
        >
          HIGH CUSTOM AI
        </Link>
        <Link
          className="rounded-lg bg-[#f5cd6d] text-[#071525] font-bold px-4 py-2.5 no-underline shadow-[0_6px_18px_rgba(245,205,109,0.2)] hover:brightness-105 active:scale-[0.98] transition-all"
          to={ROUTES.login}
        >
          Sign in
        </Link>
      </header>

      <section className="w-[min(1080px,100%)] max-w-[850px] mx-auto pt-[88px] pb-[54px] max-[720px]:pt-[55px] max-[720px]:pb-10">
        <p className="m-0 mb-3.5 text-[#f5cd6d] text-[0.82rem] font-extrabold tracking-[0.12em] uppercase">
          Business email workspace
        </p>
        <h1 className="max-w-[760px] m-0 text-white text-[clamp(2.5rem,6vw,5rem)] font-bold tracking-[-0.05em] leading-[1.02]">
          Email campaigns, leads, and follow-ups in one place.
        </h1>
        <p className="max-w-[690px] mt-5 text-[#c4d1df] text-[1.16rem] leading-[1.7]">
          High Custom AI is a business email campaign and lead-management
          platform. Teams can organize leads, build email sequences, send
          campaign emails, identify campaign replies, and manage campaign
          activity from one workspace.
        </p>
        <Link
          className="inline-block mt-3 px-5 py-[13px] rounded-lg bg-[#f5cd6d] text-[#071525] font-bold no-underline shadow-[0_10px_28px_rgba(245,205,109,0.22)] hover:brightness-105 active:scale-[0.99] transition-all"
          to={ROUTES.login}
        >
          Open High Custom AI
        </Link>
      </section>

      <section
        className="w-[min(1080px,100%)] mx-auto grid grid-cols-3 max-[720px]:grid-cols-1 gap-[18px] pb-[22px]"
        aria-label="Platform features"
      >
        <article className="p-[25px] border border-[#f5cd6d]/25 rounded-[14px] bg-white/[0.045] backdrop-blur-sm transition-colors hover:border-[#f5cd6d]/45">
          <h2 className="m-0 mb-2.5 text-[#f5cd6d] text-[1.18rem] font-bold">
            Lead management
          </h2>
          <p className="m-0 text-[#c4d1df] leading-[1.7]">
            Keep business leads, contact details, and campaign activity
            organized for your team.
          </p>
        </article>
        <article className="p-[25px] border border-[#f5cd6d]/25 rounded-[14px] bg-white/[0.045] backdrop-blur-sm transition-colors hover:border-[#f5cd6d]/45">
          <h2 className="m-0 mb-2.5 text-[#f5cd6d] text-[1.18rem] font-bold">
            Email campaigns
          </h2>
          <p className="m-0 text-[#c4d1df] leading-[1.7]">
            Create sequences and send business email campaigns through a
            connected Gmail account.
          </p>
        </article>
        <article className="p-[25px] border border-[#f5cd6d]/25 rounded-[14px] bg-white/[0.045] backdrop-blur-sm transition-colors hover:border-[#f5cd6d]/45">
          <h2 className="m-0 mb-2.5 text-[#f5cd6d] text-[1.18rem] font-bold">
            Gmail connection
          </h2>
          <p className="m-0 text-[#c4d1df] leading-[1.7]">
            Gmail is connected only when a user authorizes it. For campaign
            workflows, the app can send email, identify campaign replies, and
            apply labels to campaign-related messages.
          </p>
        </article>
      </section>

      <section className="w-[min(1080px,100%)] mx-auto p-7 border border-[#f5cd6d]/25 rounded-[14px] bg-white/[0.045] backdrop-blur-sm">
        <h2 className="m-0 mb-2.5 text-[#f5cd6d] text-[1.18rem] font-bold">
          Clear, responsible use of Google data
        </h2>
        <p className="m-0 text-[#c4d1df] leading-[1.7]">
          High Custom AI does not sell Google user data or use it for
          advertising. Users can revoke Google access at any time through their
          Google Account.
        </p>
      </section>

      <footer className="w-[min(1080px,100%)] mx-auto flex flex-wrap items-center justify-between gap-5 py-7 text-[#a9b7c8] text-[0.9rem]">
        <span>© {new Date().getFullYear()} High Custom AI</span>
        <div className="flex items-center gap-6">
          <Link
            className="text-[#d9e4ef] no-underline hover:text-[#f5cd6d] transition-colors"
            to={ROUTES.privacyPolicy}
          >
            Privacy Policy
          </Link>
          <Link
            className="text-[#d9e4ef] no-underline hover:text-[#f5cd6d] transition-colors"
            to={ROUTES.termsConditions}
          >
            Terms &amp; Conditions
          </Link>
        </div>
      </footer>
    </main>
  );
}
