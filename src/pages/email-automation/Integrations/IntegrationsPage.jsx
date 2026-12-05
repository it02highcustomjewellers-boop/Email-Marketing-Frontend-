import { FaYahoo } from "react-icons/fa6";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  Box,
  CircleCheck,
  CircleHelp,
  MoreHorizontal,
  Puzzle,
  RefreshCw,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  Grid2X2,
  LayoutList,
  Mail,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  SiGmail,
  SiGooglesheets,
  SiGodaddy,
  SiHubspot,
  SiMailchimp,
  SiWhatsapp,
  SiZoho,
} from "react-icons/si";
import { integrationsApi } from "../../../api/integrations.api";
import { useAuth } from "../../../hooks/useAuth";
import { usePermissions } from "../../../hooks/usePermissions";

// Each entry's `category` drives the filter tabs below, so every category in
// `filters` must have at least one integration or that tab will always show
// an empty state. `docsUrl` links to the tool's real site instead of a raw
// Google search of the integration's name.
const integrations = [
  {
    id: "sheets", name: "Google Sheets", Icon: SiGooglesheets, color: "#0f9d58", category: "Productivity",
    tags: ["Tracking report", "Auto sync"], description: "Keep your tracking report updated in Google Sheets automatically.",
    docsUrl: "https://support.google.com/docs/topic/9054603",
  },
  {
    id: "gmail",
    name: "Gmail",
    Icon: SiGmail,
    color: "#ea4335",
    category: "Email",
    tags: ["Email", "Productivity"],
    description:
      "Send emails and sync replies.",
    docsUrl: "https://support.google.com/mail",
  },
  {
    id: "zoho",
    name: "Zoho Mail",
    Icon: SiZoho,
    color: "#e9463f",
    category: "Email",
    tags: ["Email", "CRM"],
    description: "Send emails, manage campaigns and sync replies with Zoho Mail.",
    docsUrl: "https://www.zoho.com/mail/help/",
  },
  {
    id: "godaddy",
    name: "GoDaddy Email",
    Icon: SiGodaddy,
    color: "#00a4a6",
    category: "Email",
    tags: ["Email", "Business"],
    description: "Send professional emails using your GoDaddy domain.",
    docsUrl: "https://www.godaddy.com/help/email-25",
  },
  {
    id: "yahoo", name: "Yahoo Mail", Icon: FaYahoo, color: "#6001d2", category: "Email",
    tags: ["Email", "Reply sync"], description: "Send emails and track replies with your Yahoo Mail account.",
    docsUrl: "https://help.yahoo.com/kb/SLN4075.html",
  },
  {
    id: "outlook",
    name: "Outlook",
    Icon: Mail,
    color: "#0078d4",
    category: "Email",
    tags: ["Email", "Productivity"],
    description: "Connect Microsoft Outlook to send emails and sync replies.",
    docsUrl: "https://support.microsoft.com/outlook",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    Icon: SiWhatsapp,
    color: "#25d366",
    category: "Social",
    tags: ["Social", "CRM"],
    description: "Bring WhatsApp conversations together with your outreach.",
    docsUrl: "https://business.whatsapp.com/",
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    Icon: SiMailchimp,
    color: "#ffe01b",
    category: "Marketing",
    tags: ["Marketing", "Email"],
    description: "Sync audiences and keep newsletter campaigns in one place.",
    docsUrl: "https://mailchimp.com/help/",
  },
  {
    id: "hubspot",
    name: "HubSpot",
    Icon: SiHubspot,
    color: "#ff7a59",
    category: "CRM",
    tags: ["CRM", "Marketing"],
    description: "Push interested leads straight into your HubSpot pipeline.",
    docsUrl: "https://knowledge.hubspot.com/",
  },
];

const filters = [
  "All Categories",
  "Email",
  "Marketing",
  "CRM",
  "Social",
  "Productivity",
];

const supportedIntegrationIds = new Set(["gmail", "zoho", "godaddy", "yahoo", "sheets"]);

function sheetsCallbackMessage() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("provider") !== "sheets") return { notice: "", error: "" };
  return params.get("success") === "true"
    ? { notice: "Google Sheets connected. Your tracking spreadsheet will be created on the next sync.", error: "" }
    : { notice: "", error: params.get("error") || "Google Sheets connection failed." };
}

export function IntegrationsPage() {
  const { user } = useAuth();
  const { can } = usePermissions() || { can: () => false };
  const canViewIntegrations =
    user?.appRights?.integrations === true && can("viewIntegrations");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All Categories");
  const [view, setView] = useState("grid");
  const [connected, setConnected] = useState({});
  const [managed, setManaged] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [accountEmails, setAccountEmails] = useState({});
  const [loading, setLoading] = useState({});
  const [error, setError] = useState(() => sheetsCallbackMessage().error);
  const [justConnected, setJustConnected] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [goDaddyModalOpen, setGoDaddyModalOpen] = useState(false);
  const [yahooModalOpen, setYahooModalOpen] = useState(false);
  const [sheetsStatus, setSheetsStatus] = useState({});
  const [sheetsNotice, setSheetsNotice] = useState(() => sheetsCallbackMessage().notice);

  const refreshConnectionStatus = async () => {
    setStatusLoading(true);
    try {
      const statuses = await Promise.all([
        integrationsApi.getGmailStatus().catch(() => ({ connected: false })),
        integrationsApi.getZohoStatus().catch(() => ({ connected: false })),
        integrationsApi.getGoDaddyStatus().catch(() => ({ connected: false })),
        integrationsApi.getYahooStatus().catch(() => ({ connected: false })),
        integrationsApi.getSheetsStatus().catch(() => ({ connected: false })),
      ]);

      setSheetsStatus(statuses[4] || {});
      setAccountEmails({ gmail: statuses[0]?.email || "", zoho: statuses[1]?.email || "", godaddy: statuses[2]?.email || "", yahoo: statuses[3]?.email || "", sheets: statuses[4]?.email || "" });
      setConnected({
        gmail: Boolean(statuses[0]?.connected),
        zoho: Boolean(statuses[1]?.connected),
        godaddy: Boolean(statuses[2]?.connected),
        yahoo: Boolean(statuses[3]?.connected),
        sheets: Boolean(statuses[4]?.connected),
      });
    } catch {
      setConnected({ gmail: false, zoho: false, godaddy: false, yahoo: false });
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewIntegrations) {
      setStatusLoading(false);
      return;
    }
    refreshConnectionStatus();
  }, [canViewIntegrations]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("provider") !== "sheets") return;
    ["provider", "success", "error"].forEach(key => params.delete(key));
    window.history.replaceState({}, "", `${window.location.pathname}${params.size ? `?${params}` : ""}`);
  }, []);

  useEffect(() => {
    if (!canViewIntegrations || !connected.sheets) return;
    let active = true;
    const timer = setInterval(() => {
      integrationsApi.getSheetsStatus().then(status => {
        if (!active) return;
        setSheetsStatus(status);
        setConnected(current => ({ ...current, sheets: Boolean(status.connected) }));
      }).catch(() => {});
    }, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [canViewIntegrations, connected.sheets]);

  const syncSheets = async () => {
    setLoading(current => ({ ...current, sheets: true }));
    setError("");
    try {
      const result = await integrationsApi.syncSheets();
      setSheetsNotice(result.message);
      setSheetsStatus(await integrationsApi.getSheetsStatus());
    } catch (requestError) { setError(requestError.message || "Unable to sync Google Sheets."); }
    finally { setLoading(current => ({ ...current, sheets: false })); }
  };

  // Auto-clear the "just connected" success badge after a moment, and the
  // error banner isn't force-dismissed here — the user closes it, or the
  // next action clears it.
  useEffect(() => {
    if (!justConnected) return;
    const timeout = setTimeout(() => setJustConnected(null), 2200);
    return () => clearTimeout(timeout);
  }, [justConnected]);

  const completeGoDaddyConnect = async (email, password, senderName) => {
    setLoading((current) => ({ ...current, godaddy: true }));
    setError("");
    try {
      const response = await integrationsApi.connectGoDaddy({
        email,
        password,
        senderName,
      });
      if (response?.success) {
        setAccountEmails(current => ({ ...current, godaddy: email }));
        setConnected((current) => ({ ...current, godaddy: true }));
        setJustConnected("godaddy");
        setGoDaddyModalOpen(false);
      } else {
        // Previously a non-throwing "success: false" response was silently
        // swallowed here and the card just went back to "Not Connected"
        // with no explanation. Surface it instead.
        setError(
          response?.message ||
            "GoDaddy couldn't verify those credentials. Please try again.",
        );
      }
    } catch (requestError) {
      setError(
        requestError.message || "Unable to connect the GoDaddy mailbox.",
      );
    } finally {
      setLoading((current) => ({ ...current, godaddy: false }));
    }
  };

  const completeYahooConnect = async (email, password, senderName) => {
    setLoading((current) => ({ ...current, yahoo: true }));
    setError("");
    try {
      const response = await integrationsApi.connectYahoo({
        email,
        password,
        senderName,
      });
      if (response?.success) {
        setAccountEmails(current => ({ ...current, yahoo: email }));
        setConnected((current) => ({ ...current, yahoo: true }));
        setJustConnected("yahoo");
        setYahooModalOpen(false);
      } else {
        // Previously a non-throwing "success: false" response was silently
        // swallowed here and the card just went back to "Not Connected"
        // with no explanation. Surface it instead.
        setError(
          response?.message ||
            "Yahoo couldn't verify those credentials. Please try again.",
        );
      }
    } catch (requestError) {
      setError(
        requestError.message || "Unable to connect the Yahoo mailbox.",
      );
    } finally {
      setLoading((current) => ({ ...current, yahoo: false }));
    }
  };

  const handleConnectToggle = async (item) => {
    if (!supportedIntegrationIds.has(item.id)) {
      setError(`${item.name} integration is not available yet.`);
      return;
    }

    const isConnected = Boolean(connected[item.id]);
    setError("");

    if (!isConnected && item.id === "yahoo") { setYahooModalOpen(true); return; }

    if (!isConnected && item.id === "godaddy") {
      setGoDaddyModalOpen(true);
      return;
    }

    setLoading((current) => ({ ...current, [item.id]: true }));

    try {
      if (isConnected) {
        if (item.id === "gmail") await integrationsApi.disconnectGmail();
        if (item.id === "zoho") await integrationsApi.disconnectZoho();
        if (item.id === "godaddy") await integrationsApi.disconnectGoDaddy();
        if (item.id === "yahoo") await integrationsApi.disconnectYahoo();
        if (item.id === "sheets") {
          await integrationsApi.disconnectSheets();
          setSheetsStatus({});
          setSheetsNotice("Automatic sync stopped. Your spreadsheet is kept in Google Drive.");
        }

        setConnected((current) => ({ ...current, [item.id]: false }));
        return;
      }

      if (item.id === "gmail") {
        const response = await integrationsApi.connectGmail(
          window.location.href,
        );
        if (response?.authUrl) {
          window.location.href = response.authUrl;
          return;
        }
        setError("Gmail didn't return an authorization link. Please retry.");
        return;
      }

      if (item.id === "sheets") {
        const response = await integrationsApi.connectSheets();
        if (response?.authUrl) window.location.href = response.authUrl;
        else setError("Google Sheets didn't return an authorization link. Please retry.");
        return;
      }

      if (item.id === "zoho") {
        const response = await integrationsApi.connectZoho(
          window.location.href,
        );
        if (response?.authUrl) {
          window.location.href = response.authUrl;
          return;
        }
        setError("Zoho didn't return an authorization link. Please retry.");
        return;
      }

      await refreshConnectionStatus();
    } catch (requestError) {
      setError(requestError.message || "Unable to update the integration.");
    } finally {
      setLoading((current) => ({ ...current, [item.id]: false }));
    }
  };

  const visible = useMemo(() => {
    const found = integrations.filter(
      (item) =>
        (filter === "All Categories" || item.category === filter) &&
        `${item.name} ${item.description} ${item.tags.join(" ")}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
    const order = ["gmail", "zoho", "godaddy", "yahoo", "sheets", "outlook", "mailchimp", "hubspot", "whatsapp"];
    return found.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }, [filter, query]);

  const connectedItems = visible.filter(item => connected[item.id]);
  const availableItems = visible.filter(item => !connected[item.id] && (item.category === "Email" || supportedIntegrationIds.has(item.id)));
  const otherItems = visible.filter(item => !connected[item.id] && item.category !== "Email" && !supportedIntegrationIds.has(item.id));
  const renderCard = (item, compact = false) => {
    const Icon = item.Icon;
    const supported = supportedIntegrationIds.has(item.id);
    return (
      <article
        key={item.id}
        className={`flex ${view === "list" ? "flex-row items-center max-[640px]:flex-col max-[640px]:items-stretch" : "flex-col"} gap-4 p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_6px_20px_rgba(20,51,91,0.05)] hover:border-[#b7cde8] dark:hover:border-[#375978] hover:shadow-[0_12px_28px_rgba(20,51,91,0.09)] transition-all ${compact ? "opacity-85" : ""}`}
      >
        <span className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[#f5f8fe] dark:bg-[#132940] border border-[#e5edf7] dark:border-[#243d54]" style={{ color: item.color }}>
          <IntegrationLogo item={item} Icon={Icon} />
        </span>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">{item.id === "godaddy" ? "GoDaddy" : item.name}</h3>
            {!supported && <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 text-[10px] font-bold">Coming soon</span>}
          </div>
          <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400 leading-relaxed">{item.description}</p>
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#516b94] dark:text-slate-300">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f5f8fe] dark:bg-[#132940]"><Mail size={13} /> {item.category === "Email" ? "Email" : item.category}</span>
            {item.category === "Email" && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f5f8fe] dark:bg-[#132940]"><RefreshCw size={13} /> Reply sync</span>}
          </div>
        </div>
        <div className={view === "list" ? "shrink-0" : "pt-2 border-t border-[#edf2f8] dark:border-[#1e354b]"}>
          {supported ? (
            <button
              type="button"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer hover:brightness-105 disabled:opacity-60 transition-all"
              disabled={Boolean(loading[item.id]) || !can("connectIntegration")}
              onClick={() => handleConnectToggle(item)}
            >
              {loading[item.id] ? "Connecting..." : "Connect"}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="w-full inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#6d82a3] dark:text-slate-400 text-xs font-bold cursor-not-allowed"
              disabled
              title="This integration is coming soon"
            >
              <Bell size={15} /> Notify me
            </button>
          )}
        </div>
      </article>
    );
  };
  return (
    <main className="max-w-[1440px] mx-auto space-y-6 text-[#102a56] dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-5 p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)]">
        <div className="flex items-center gap-4">
          <span className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
            <Puzzle size={30} />
          </span>
          <div>
            <h1 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">Integrations</h1>
            <p className="mt-0.5 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">Connect your tools. Manage your outreach in one place.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <CircleCheck size={20} />
            <span><strong className="block text-sm font-extrabold">{Object.values(connected).filter(Boolean).length}</strong><small className="block text-[11px]">Connected</small></span>
          </div>
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#2563eb] dark:text-blue-400">
            <Box size={20} />
            <span><strong className="block text-sm font-extrabold text-[#102a56] dark:text-white">{integrations.filter(item => supportedIntegrationIds.has(item.id) && !connected[item.id]).length}</strong><small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Available</small></span>
          </div>
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#2563eb] dark:text-blue-400">
            <ShieldCheck size={20} />
            <span><strong className="block text-xs font-extrabold text-[#102a56] dark:text-white">Secure connections</strong><small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Your data stays safe</small></span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe]"
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp size={18} className="text-[#2563eb]" /> Help
          </button>
        </div>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3" aria-label="Integration filters">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
          <Search size={18} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Search integrations (e.g. Gmail, Zoho, Mailchimp...)"
            aria-label="Search integrations"
          />
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map(item => (
            <button
              key={item}
              type="button"
              className={`h-10 px-3.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                filter === item
                  ? "border-transparent bg-[#2563eb] text-white"
                  : "border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#516b94] dark:text-slate-300 hover:bg-[#f4f8ff]"
              }`}
              onClick={() => setFilter(item)}
            >
              {item === "All Categories" ? "All integrations" : item}
            </button>
          ))}
        </div>
        <div className="inline-flex p-1 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030]">
          <button
            type="button"
            className={`grid place-items-center w-8 h-8 rounded-lg border-0 cursor-pointer ${view === "grid" ? "bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400" : "bg-transparent text-[#6d82a3]"}`}
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
          >
            <Grid2X2 size={18} />
          </button>
          <button
            type="button"
            className={`grid place-items-center w-8 h-8 rounded-lg border-0 cursor-pointer ${view === "list" ? "bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400" : "bg-transparent text-[#6d82a3]"}`}
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <LayoutList size={18} />
          </button>
        </div>
      </section>
      {statusLoading ? (
        <p className="py-10 text-center text-sm text-[#6d82a3] dark:text-slate-400" role="status">Loading integrations...</p>
      ) : (
        <>
          {connectedItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">
                Connected accounts <span className="text-[#6d82a3] font-semibold">({connectedItems.length})</span>
              </h2>
              <div className="grid grid-cols-2 max-[960px]:grid-cols-1 gap-4">
                {connectedItems.map(item => (
                  <article className="flex flex-wrap items-start gap-4 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-[#0f2030] shadow-xs" key={item.id}>
                    <span className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[#f5f8fe] dark:bg-[#132940] border border-[#e5edf7] dark:border-[#243d54]" style={{ color: item.color }}>
                      <IntegrationLogo item={item} Icon={item.Icon} />
                    </span>
                    <div className="flex-1 min-w-[200px] space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">{item.name}</h3>
                        <span className="integration-connected-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                          <Check size={13} />Connected
                        </span>
                      </div>
                      {accountEmails[item.id] && <strong className="block text-xs font-bold text-[#2563eb] dark:text-blue-400">{accountEmails[item.id]}</strong>}
                      <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">
                        {item.id === "sheets" ? "Your tracking report refreshes automatically, usually within 1–2 minutes." : "Send emails and sync replies."}
                      </p>
                      {item.id === "sheets" && (
                        <div className="pt-2 space-y-2">
                          <small className="block text-[11px] text-[#516b94] dark:text-slate-300">
                            {sheetsStatus.syncing ? "Syncing tracking report…" : sheetsStatus.lastSyncedAt ? `Last synced: ${new Date(sheetsStatus.lastSyncedAt).toLocaleString()} · ${sheetsStatus.rowCount || 0} deliveries` : "Waiting for first sync"}
                          </small>
                          {sheetsStatus.lastError && <p className="m-0 text-xs text-rose-600 dark:text-rose-400" role="alert">{sheetsStatus.lastError}</p>}
                          <div className="flex flex-wrap items-center gap-2">
                            {sheetsStatus.spreadsheetUrl && (
                              <a className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 text-xs font-bold no-underline" href={sheetsStatus.spreadsheetUrl} target="_blank" rel="noreferrer">
                                Open Sheet <ExternalLink size={13} />
                              </a>
                            )}
                            {can("connectIntegration") && (
                              <button type="button" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border-0 bg-[#2563eb] text-white text-xs font-bold cursor-pointer disabled:opacity-60" disabled={Boolean(loading.sheets) || sheetsStatus.syncing} onClick={syncSheets}>
                                <RefreshCw size={13} />{loading.sheets || sheetsStatus.syncing ? "Syncing…" : "Sync Now"}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" className="h-9 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer" onClick={() => setManaged(managed === item.id ? null : item.id)} aria-expanded={managed === item.id}>
                        Manage
                      </button>
                      <button type="button" className="grid place-items-center w-9 h-9 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] cursor-pointer" aria-label={`Manage ${item.name} options`} onClick={() => setManaged(managed === item.id ? null : item.id)}>
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                    {managed === item.id && (
                      <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#edf2f8] dark:border-[#1e354b]">
                        <a className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] dark:text-blue-400 no-underline hover:underline" href={item.docsUrl} target="_blank" rel="noreferrer">
                          Open help documentation <ExternalLink size={14} />
                        </a>
                        {can("disconnectIntegration") && (
                          <button type="button" className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer" disabled={Boolean(loading[item.id])} onClick={() => handleConnectToggle(item)}>
                            {loading[item.id] ? "Disconnecting..." : `Disconnect ${item.name}`}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}
          {availableItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">
                Available integrations <span className="text-[#6d82a3] font-semibold">({availableItems.length})</span>
              </h2>
              <div className={`integration-tiles ${view === "list" ? "is-list grid-cols-1" : "grid-cols-3 max-[1100px]:grid-cols-2 max-[680px]:grid-cols-1"} grid gap-4`}>
                {availableItems.map(item => renderCard(item))}
              </div>
            </section>
          )}
          {otherItems.length > 0 && (
            <section className="space-y-3">
              <h2 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">
                More integrations <span className="text-[#6d82a3] font-semibold">({otherItems.length})</span>
              </h2>
              <div className={`integration-tiles ${view === "list" ? "is-list grid-cols-1" : "grid-cols-3 max-[1100px]:grid-cols-2 max-[680px]:grid-cols-1"} grid gap-4`}>
                {otherItems.map(item => renderCard(item, true))}
              </div>
            </section>
          )}
          {!visible.length && (
            <div className="py-12 px-5 text-center rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] space-y-2">
              <Search size={24} className="mx-auto text-[#6d82a3]" />
              <h3 className="m-0 text-base font-bold">No integrations found</h3>
              <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">Try a different search term or category.</p>
            </div>
          )}
        </>
      )}
      {helpOpen && (
        <div className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]" onClick={() => setHelpOpen(false)}>
          <section className="w-[min(560px,100%)] p-6 rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-2xl space-y-3" role="dialog" aria-modal="true" aria-labelledby="integration-help-title" onClick={event => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#edf2f8] dark:border-[#1e354b]">
              <h2 id="integration-help-title" className="m-0 text-lg font-extrabold">Connect your email account</h2>
              <button type="button" className="grid place-items-center w-8 h-8 rounded-lg border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] cursor-pointer" aria-label="Close help" onClick={() => setHelpOpen(false)}><X size={18} /></button>
            </div>
            <p className="m-0 text-xs text-[#516b94] dark:text-slate-300 leading-relaxed">Choose Connect for Gmail or Zoho and follow the authorization steps. For Yahoo, use your email address and generated App Password. For GoDaddy, enter your mailbox credentials in the secure connection form.</p>
            <p className="m-0 text-xs text-[#516b94] dark:text-slate-300 leading-relaxed">Google Sheets creates a dedicated spreadsheet for your own tracking report. The report tab is automatically replaced on each sync, so keep your own notes in another tab. All dates are UTC. Deleted leads are removed on the next successful sync. Sync includes saved delivery records, not future follow-ups that have not been queued.</p>
            <p className="m-0 text-xs text-[#516b94] dark:text-slate-300 leading-relaxed">Use Manage on a connected account to open its documentation or disconnect it. Disconnecting Sheets stops sync and keeps your spreadsheet. Integrations marked Coming soon are not available yet.</p>
          </section>
        </div>
      )}

      {sheetsNotice && (
        <p className="px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold" role="status">
          {sheetsNotice}
        </p>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="border-0 bg-transparent text-current cursor-pointer"
            aria-label="Dismiss error"
            onClick={() => setError("")}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {yahooModalOpen && <GoDaddyConnectModal provider="yahoo" submitting={Boolean(loading.yahoo)} onCancel={() => setYahooModalOpen(false)} onSubmit={completeYahooConnect} />}
      {goDaddyModalOpen && (
        <GoDaddyConnectModal
          submitting={Boolean(loading.godaddy)}
          onCancel={() => setGoDaddyModalOpen(false)}
          onSubmit={completeGoDaddyConnect}
        />
      )}
    </main>
  );
}

function IntegrationLogo({ item, Icon }) {
  if (item.id === "gmail") return <svg viewBox="0 0 48 36" width="58" height="44" aria-hidden="true"><path fill="#4285f4" d="M0 7v25a4 4 0 004 4h4V13z"/><path fill="#34a853" d="M40 13v23h4a4 4 0 004-4V7z"/><path fill="#ea4335" d="M8 4l16 12L40 4v10L24 26 8 14z"/><path fill="#c5221f" d="M0 7V4a4 4 0 016-3l2 3v10z"/><path fill="#fbbc04" d="M40 4l2-3a4 4 0 016 3v3l-8 7z"/></svg>;
  if (item.id === "zoho") return <svg viewBox="0 0 60 60" width="54" height="54" fill="none" aria-hidden="true"><path d="M8 23L30 6l22 17v31H8z" stroke="#0867ba" strokeWidth="3.5" strokeLinejoin="round"/><path d="M17 31v-9h26v9" stroke="#ffb000" strokeWidth="3.5" strokeLinecap="round"/><path d="M9 34l21 12 21-12" stroke="#0867ba" strokeWidth="3.5" strokeLinejoin="round"/></svg>;
  if (item.id === "outlook") return <svg viewBox="0 0 64 60" width="54" height="54" aria-hidden="true"><rect x="23" y="4" width="34" height="47" rx="3" fill="#0078d4"/><path d="M25 16h30v11H25z" fill="#35a9ea"/><path d="M25 28h30v11H25z" fill="#0a94da"/><path d="M27 30h35v25a3 3 0 01-3 3H27z" fill="#1689cc"/><path d="M27 30l17 14 18-14" fill="#55b6ec"/><rect x="2" y="19" width="32" height="32" rx="3" fill="#0068b9"/><text x="18" y="42" fill="white" fontSize="25" fontFamily="Arial,sans-serif" textAnchor="middle" fontWeight="bold">O</text></svg>;
  return <Icon size={54} />;
}

function GoDaddyConnectModal({ onCancel, onSubmit, submitting, provider = "godaddy" }) {
  const isYahoo = provider === "yahoo";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [senderName, setSenderName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const canSubmit = email.trim() && password && !submitting;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(email.trim(), password, senderName.trim());
  };

  return (
    <div
      className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="w-[min(460px,100%)] overflow-hidden rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="godaddy-modal-title"
      >
        <div className="flex items-start gap-3.5 px-6 py-5 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940]">
          <span className="grid place-items-center w-11 h-11 rounded-xl bg-white dark:bg-[#0f2030] border border-[#dce6f5] dark:border-[#243d54] shrink-0" style={{ color: "#00a4a6" }}>
            {isYahoo ? <FaYahoo size={22} /> : <SiGodaddy size={22} />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="godaddy-modal-title" className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">{isYahoo ? "Connect Yahoo Mail" : "Connect GoDaddy Email"}</h2>
            <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">{isYahoo ? "Use a Yahoo App Password to connect sending and reply sync." : "Your credentials are sent directly and are never stored in this form."}</p>
          </div>
          <button
            type="button"
            className="grid place-items-center w-8 h-8 rounded-lg border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] cursor-pointer"
            aria-label="Close"
            onClick={onCancel}
          >
            <X size={16} />
          </button>
        </div>
        <form className="p-6 space-y-4" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
            <span>Email address</span>
            <input
              className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
              type="email"
              autoComplete="username"
              autoFocus
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={isYahoo ? "you@yahoo.com" : "you@yourdomain.com"}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
            <span>Sender name (optional)</span>
            <input
              className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
              type="text"
              autoComplete="name"
              maxLength={120}
              value={senderName}
              onChange={event => setSenderName(event.target.value)}
              placeholder="Your name or business name"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
            <span>{isYahoo ? "App Password" : "Mailbox password"}</span>
            <div className="flex items-center h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
              <input
                className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="border-0 bg-transparent text-[#5e7da9] cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          {isYahoo && (
            <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">
              Use a generated App Password, not your Yahoo login password.{" "}
              <a className="text-[#2563eb] dark:text-blue-400 font-semibold" href="https://help.yahoo.com/kb/SLN15241.html" target="_blank" rel="noreferrer">
                How to generate an App Password
              </a>
            </p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              disabled={!canSubmit}
            >
              {submitting ? (
                <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
              ) : (
                "Connect Mailbox"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
