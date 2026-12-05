import {
  BarChart3,
  CheckCircle2,
  LoaderCircle,
  X,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Globe2,
  Link2,
  MapPin,
  Phone,
  Plus,
  QrCode,
  Save,
  Share2,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import LinkBrandIcon from "../../../components/LinkBrandIcon";
import { detectLinkName, normalizeLinkUrl } from "../../../utils/linkName";
import { socialLinksApi } from "../../../api/social-links.api";
import { usePermissions } from "../../../hooks/usePermissions";
import {
  FaAmazon,
  FaEtsy,
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaPinterestP,
  FaShopify,
  FaSpotify,
  FaTiktok,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import {
  SiGooglepay,
  SiPaypal,
  SiPhonepe,
  SiRazorpay,
  SiSnapchat,
  SiStripe,
} from "react-icons/si";

const SECTION_ICON_TONES = {
  social: "bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400",
  ecommerce: "bg-amber-50 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  payment: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  custom: "bg-purple-50 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400",
};

const DefaultSiteIcon = ({ size }) => (
  <img src="/hcj-favicon.png" alt="" width={size} height={size} style={{ objectFit: "contain" }} />
);

const resolvePlatform = (url = "", label = "") => {
  const value = `${url} ${label}`.toLowerCase();
  if (value.includes("instagram"))
    return ["Instagram", FaInstagram, "instagram"];
  if (value.includes("facebook")) return ["Facebook", FaFacebookF, "facebook"];
  if (value.includes("whatsapp")) return ["WhatsApp", FaWhatsapp, "whatsapp"];
  if (value.includes("youtube")) return ["YouTube", FaYoutube, "youtube"];
  if (value.includes("linkedin")) return ["LinkedIn", FaLinkedinIn, "linkedin"];
  if (value.includes("tiktok")) return ["TikTok", FaTiktok, "tiktok"];
  if (value.includes("pinterest"))
    return ["Pinterest", FaPinterestP, "pinterest"];
  if (value.includes("snapchat")) return ["Snapchat", SiSnapchat, "snapchat"];
  if (value.includes("spotify")) return ["Spotify", FaSpotify, "spotify"];
  if (value.includes("twitter") || value.includes("x.com"))
    return ["X / Twitter", FaXTwitter, "twitter"];
  if (value.includes("shopify")) return ["Shopify", FaShopify, "shopify"];
  if (value.includes("amazon")) return ["Amazon", FaAmazon, "amazon"];
  if (value.includes("etsy")) return ["Etsy", FaEtsy, "etsy"];
  if (value.includes("flipkart")) return ["Flipkart", ShoppingCart, "flipkart"];
  if (value.includes("meesho")) return ["Meesho", Store, "meesho"];
  if (value.includes("razorpay") || value.includes("rzp.io"))
    return ["Razorpay", SiRazorpay, "razorpay"];
  if (value.includes("stripe") || value.includes("buy.stripe"))
    return ["Stripe", SiStripe, "stripe"];
  if (
    value.includes("paypal") ||
    value.includes("pay pal") ||
    value.includes("paypal.me")
  )
    return ["PayPal", SiPaypal, "paypal"];
  if (
    value.includes("phonepe") ||
    value.includes("phone pe") ||
    value.includes("phon.pe")
  )
    return ["PhonePe", SiPhonepe, "phonepe"];
  if (
    value.includes("gpay") ||
    value.includes("googlepay") ||
    value.includes("google pay") ||
    value.includes("pay.google") ||
    value.includes("goo.gl")
  )
    return ["Google Pay", SiGooglepay, "googlepay"];
  if (value.includes("official website") || value.includes("website"))
    return [label || "Official Website", Globe2, "website"];
  if (value.includes("portfolio"))
    return [label || "Portfolio", BriefcaseBusiness, "portfolio"];
  if (value.includes("book a meeting") || value.includes("book-demo"))
    return [label || "Book a Meeting", CalendarDays, "meeting"];
  if (value.includes("google maps") || value.includes("maps.google"))
    return [label || "Google Maps", MapPin, "maps"];
  if (value.includes("contact"))
    return [label || "Contact Us", Phone, "contact"];
  return [label || "Custom Link", Link2, "custom"];
};

const defaults = {
  social: [
    {
      id: 1,
      name: "Instagram",
      url: "https://instagram.com/highcustom",
      clicks: 0,
    },
  ],
  ecommerce: [],
  payment: [],
  custom: [
    { id: 2, name: "X / Twitter", url: "https://x.com/highcustom", clicks: 1 },
  ],
};

function Row({ item, remove, toggle, update, can }) {
  const [name, Icon, tone] = resolvePlatform(item.url, item.name);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftUrl, setDraftUrl] = useState(item.url);
  const [draftName, setDraftName] = useState(item.name);
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
  const saveEdit = async () => {
    const url = normalizeLinkUrl(draftUrl);
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol) || !draftName.trim()) throw new Error();
    } catch {
      setEditError("Enter a name and a valid http or https URL.");
      return;
    }
    setSaving(true);
    setEditError("");
    try {
      await update(item.id, { name: draftName.trim(), url });
      setEditing(false);
    } catch (error) {
      setEditError(error.message || "Unable to update this link.");
    } finally { setSaving(false); }
  };
  const copyTarget = item.trackingTarget;
  const copyLink = async () => {
    if (!copyTarget) return;
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(copyTarget);
      else {
        const input = document.createElement("textarea");
        input.value = copyTarget;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        input.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this tracked link:", copyTarget);
    }
  };
  return (
    <div
      className="flex flex-wrap items-center gap-3 p-3.5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fcfdff] dark:bg-[#0b1929] hover:border-[#b7cde8] dark:hover:border-[#375978] transition-colors"
    >
      <span className="text-[#94a3b8] cursor-grab select-none">⠿</span>
      <input
        className="w-4 h-4 accent-[#2563eb] rounded cursor-pointer shrink-0"
        type="checkbox"
        checked={item.enabled !== false}
        onChange={() => toggle(item.id)}
      />
      <span className="flex items-center gap-3 min-w-[170px]">
        <span className="grid place-items-center w-11 h-11 rounded-xl bg-white dark:bg-[#132940] border border-[#e5edf7] dark:border-[#243d54] shrink-0">
          <LinkBrandIcon url={item.url} fallback={tone === "custom" || tone === "website" ? DefaultSiteIcon : Icon} preferSite={tone === "custom" || tone === "website"} size={26} />
        </span>
        <span className="min-w-0">
          <strong className="block text-xs font-extrabold text-[#102a56] dark:text-white truncate">{name}</strong>
          <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Social Profile</small>
        </span>
      </span>
      <div className="flex items-center gap-2 flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-300 text-xs">
        <Link2 size={16} className="shrink-0 text-[#2563eb] dark:text-blue-400" />
        {editing ? (
          <div className="flex-1 space-y-1.5">
            <input className="w-full h-8 px-2.5 rounded-lg border border-[#cbdcf3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-xs text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb]" aria-label="Link name" value={draftName} onChange={(e) => setDraftName(e.target.value)} />
            <input className="w-full h-8 px-2.5 rounded-lg border border-[#cbdcf3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-xs text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb]" aria-label="Link URL" value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} />
            {editError && <small className="block text-[11px] text-rose-600 dark:text-rose-400" role="alert">{editError}</small>}
          </div>
        ) : (
          <span className="truncate" onCopy={(event) => { if (copyTarget) { event.preventDefault(); event.clipboardData.setData("text/plain", copyTarget); } }} title="Use Copy to share a tracked link">
            {item.url}
          </span>
        )}
      </div>
      <button
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
          copied
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30"
            : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe]"
        }`}
        onClick={copyLink}
        disabled={!copyTarget}
        title="Copy tracked link; visits are counted when opened"
      >
        <Copy size={15} />
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#f5f8fe] dark:bg-[#132940] text-xs font-bold text-[#102a56] dark:text-slate-200">
        <BarChart3 size={15} className="text-[#2563eb] dark:text-blue-400" />
        {item.clicks}
      </span>
      {can("editSocialLink") && (
        editing ? (
          <div className="inline-flex items-center gap-1.5">
            <button type="button" className="h-9 px-3 rounded-xl border-0 bg-[#2563eb] text-white text-xs font-bold cursor-pointer" onClick={saveEdit} disabled={saving} aria-label="Save link">Save</button>
            <button type="button" className="h-9 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer" disabled={saving} onClick={() => { setEditing(false); setEditError(""); }} aria-label="Cancel editing">Cancel</button>
          </div>
        ) : (
          <button type="button" className="grid place-items-center w-9 h-9 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff]" aria-label={`Edit ${item.name}`} onClick={() => { setDraftName(item.name); setDraftUrl(item.url); setEditing(true); }}>
            <Edit3 size={16} />
          </button>
        )
      )}
      {can("deleteSocialLink") && (
        <button className="grid place-items-center w-9 h-9 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-100" onClick={() => remove(item.id)}>
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}

function Section({
  title,
  detail,
  Icon,
  tone,
  items,
  setItems,
  opened,
  setOpened,
  onCreate,
  onRemove,
  onToggle,
  onUpdate,
  can,
}) {
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState({});
  const [pushing, setPushing] = useState(false);
  const [pushMessage, setPushMessage] = useState("");
  const [pushError, setPushError] = useState(false);
  const selectedIds = items.filter(item => item.enabled !== false).map(item => item.id);
  const pushToUsers = async () => {
    if (pushing || !selectedIds.length) return;
    setPushing(true);
    setPushMessage("");
    setPushError(false);
    try {
      const response = await socialLinksApi.pushToUsers(tone, selectedIds);
      setPushMessage(response.message || "Selected links pushed to users.");
    } catch (error) {
      setPushError(true);
      setPushMessage(error.message || "Unable to push links to users.");
    } finally { setPushing(false); }
  };
  const add = async () => {
    const cleanUrl = normalizeLinkUrl(url);
    const cleanName = detectLinkName(cleanUrl);
    const nextErrors = {};
    if (!cleanUrl) nextErrors.url = "Platform URL is required.";
    else {
      try {
        const parsed = new URL(cleanUrl);
        if (!["http:", "https:"].includes(parsed.protocol))
          nextErrors.url = "Use a valid http or https URL.";
      } catch {
        nextErrors.url =
          "Enter a valid URL, e.g. https://instagram.com/profile.";
      }
    }
    const [detected, , detectedTone] = resolvePlatform(cleanUrl, cleanName);

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try {
      await onCreate({
        name: cleanName || detected,
        url: cleanUrl,
        platform: detectedTone,
        category: tone,
      });
      setUrl("");
    } catch (error) {
      setErrors({ url: error.message || "Unable to add this link." });
    }
  };
  return (
    <section className={`link-section ${tone} overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_6px_20px_rgba(20,51,91,0.05)]`}>
      <div className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[#edf2f8] dark:border-[#1e354b]">
        <button type="button" className="flex-1 flex items-center gap-3.5 border-0 bg-transparent text-left cursor-pointer" aria-expanded={opened} onClick={() => setOpened((v) => !v)}>
          <span className={`grid place-items-center w-12 h-12 rounded-2xl shrink-0 ${SECTION_ICON_TONES[tone] || SECTION_ICON_TONES.social}`}><Icon size={24} /></span>
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <strong className="text-base font-extrabold text-[#102a56] dark:text-white">{title}</strong>
              <b className="px-2 py-0.5 rounded-full bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-300 text-[11px] font-extrabold">{items.length}</b>
            </span>
            <small className="block mt-0.5 text-xs text-[#6d82a3] dark:text-slate-400">{detail}</small>
          </span>
        </button>
        {tone !== "custom" && can("pushSocialLinksToUsers") && (
          <div className="social-push-actions flex items-center gap-2.5">
            <span className="px-2.5 py-1 rounded-full bg-[#f5f8fe] dark:bg-[#132940] text-xs font-bold text-[#516b94] dark:text-slate-300">{selectedIds.length} selected</span>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              onClick={pushToUsers}
              disabled={pushing || !selectedIds.length}
              title={selectedIds.length ? "Share selected links with employee panels" : "Select links to push to users"}
            >
              {pushing ? <LoaderCircle size={15} className="animate-spin" /> : <Share2 size={15} />}
              {pushing ? "Pushing..." : "Push to users"}
            </button>
          </div>
        )}
        <button type="button" className="grid place-items-center w-9 h-9 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer" aria-label={`${opened ? "Collapse" : "Expand"} ${title}`} aria-expanded={opened} onClick={() => setOpened((v) => !v)}>
          {opened ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>
      {pushMessage && (
        <div
          className={`mx-5 mt-4 flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold ${
            pushError
              ? "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          }`}
          role="status"
        >
          <CheckCircle2 size={16} /><span className="flex-1">{pushMessage}</span>
          <button type="button" className="border-0 bg-transparent text-current cursor-pointer" aria-label="Dismiss push message" onClick={() => setPushMessage("")}><X size={15} /></button>
        </div>
      )}
      {opened && (
        <div className="p-5 space-y-3">
          {items.map((item) => (
            <Row
              key={item.id}
              item={item}
              remove={onRemove}
              toggle={onToggle}
              update={onUpdate}
              can={can}
            />
          ))}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <label className={`flex items-center gap-2.5 flex-1 min-w-[240px] h-11 px-3.5 rounded-xl border bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] ${errors.url ? "border-rose-400" : "border-[#d6e2f3] dark:border-[#243d54] focus-within:border-[#2563eb]"}`}>
              <Link2 size={18} className="shrink-0" />
              <input
                className="w-full min-w-0 border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setErrors((value) => ({ ...value, url: "" }));
                }}
                aria-label={`${title} URL`}
                placeholder="Paste link (e.g. instagram.com/yourprofile)"
              />
              {errors.url && <small className="text-[11px] text-rose-600 dark:text-rose-400 whitespace-nowrap">{errors.url}</small>}
            </label>
            <span className="inline-flex items-center gap-2 h-11 px-3.5 rounded-xl border border-[#e0e9f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#0b1929] text-xs text-[#5e7da9] dark:text-slate-300" aria-live="polite">
              {detectLinkName(url) ? <><LinkBrandIcon url={normalizeLinkUrl(url)} fallback={DefaultSiteIcon} size={20} /><strong className="text-[#102a56] dark:text-white">{detectLinkName(url)}</strong></> : "Platform name detected automatically"}
            </span>
            {can("createSocialLink") && (
              <button
                className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer hover:brightness-105 transition-all"
                onClick={add}
              >
                <Plus size={18} /> ADD NEW
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function SocialLinksPage() {
  const { can } = usePermissions() || { can: () => false };
  const navigate = useNavigate();
  const [links, setLinks] = useState({
    social: [],
    ecommerce: [],
    payment: [],
    custom: [],
  });
  const [open, setOpen] = useState({
    social: true,
    ecommerce: false,
    payment: false,
    custom: true,
  });
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  const list = (key) => (fn) =>
    setLinks((all) => ({ ...all, [key]: fn(all[key]) }));
  const toggle = (key) => (fn) =>
    setOpen((all) => ({ ...all, [key]: fn(all[key]) }));
  const loadLinks = async () => {
    const response = await socialLinksApi.list();
    const groups = { social: [], ecommerce: [], payment: [], custom: [] };
    (response.data || []).forEach((item) => {
      const category = groups[item.category] ? item.category : "custom";
      groups[category].push({
        ...item,
        id: item._id,
        enabled: item.selected !== false,
        clicks: item.linkClicks || 0,
      });
    });
    setLinks(groups);
  };
  useAutoRefresh(() => loadLinks().catch(() => {}));

  useEffect(() => {
    loadLinks().catch(() =>
      setLinks({ social: [], ecommerce: [], payment: [], custom: [] }),
    );
  }, []);
  const createLink = async (item) => {
    await socialLinksApi.create(item);
    await loadLinks();
    setMessage("Link added successfully.");
  };
  const removeLink = async (id) => {
    await socialLinksApi.remove(id);
    await loadLinks();
    setMessage("Link deleted.");
  };
  const updateLink = async (id, data) => {
    await socialLinksApi.update(id, data);
    await loadLinks();
    setMessage("Link updated successfully.");
  };
  const toggleLink = async (id) => {
    const item = Object.values(links)
      .flat()
      .find((link) => link.id === id);
    if (!item) return;
    await socialLinksApi.update(id, { selected: item.enabled === false });
    await loadLinks();
  };
  const saveLinks = async () => {
    try {
      await Promise.all(
        Object.values(links)
          .flat()
          .map((item) =>
            socialLinksApi.update(item.id, {
              selected: item.enabled !== false,
            }),
          ),
      );
      setSaved(true);
      setMessage("Selected links saved.");
      window.setTimeout(() => setSaved(false), 1800);
    } catch (error) {
      setSaved(false);
      setMessage(error.message || "Unable to save links.");
    }
  };
  const generateQr = async () => {
    const selected = Object.values(links)
      .flat()
      .filter((item) => item.enabled !== false)
      .map((item) => item.id);
    if (!selected.length) {
      setMessage("Select at least one link before generating a QR code.");
      return;
    }
    try {
      await socialLinksApi.generateQr(selected);
      setMessage(`${selected.length} QR code(s) generated.`);
    } catch (error) {
      setMessage(error.message || "Unable to generate QR codes.");
    }
  };
  return (
    <section className="max-w-[1440px] mx-auto space-y-5 text-[#102a56] dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
            <QrCode size={28} />
          </i>
          <span>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">Digital Business Card</h2>
            <p className="mt-0.5 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">Smart Social Links Manager</p>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {can("generateSocialLinkQr") && (
            <button
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f4f8ff]"
              onClick={() => navigate("/social-links/qr-codes")}
            >
              <QrCode size={17} /> View All QR
            </button>
          )}
          {can("generateSocialLinkQr") && (
            <button
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer hover:brightness-105"
              onClick={generateQr}
            >
              <QrCode size={17} /> Generate QR Code
            </button>
          )}
          <button
            className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl border-0 text-white text-xs font-bold cursor-pointer transition-all ${
              saved ? "bg-emerald-600" : "bg-[#102a56] hover:bg-[#173a75]"
            }`}
            onClick={saveLinks}
          >
            <Save size={17} /> {saved ? "Saved" : "Save Links"}
          </button>
          <button className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer">
            <CreditCard size={17} /> BUSINESS CARD
          </button>
        </div>
      </header>
      {message && (
        <p className="px-4 py-3 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-200 text-xs font-semibold">
          {message}
        </p>
      )}
      <main className="space-y-4">
        <Section
          title="Social Media Links"
          detail="Add your social media profiles to your business card"
          Icon={Share2}
          tone="social"
          items={links.social}
          setItems={list("social")}
          onCreate={createLink}
          onRemove={removeLink}
          onToggle={toggleLink}
          onUpdate={updateLink}
          can={can}
          opened={open.social}
          setOpened={toggle("social")}
        />
        <Section
          title="Ecommerce Links"
          detail="Add your online store links (Shopify, Amazon, Flipkart, etc.)"
          Icon={ShoppingCart}
          tone="ecommerce"
          items={links.ecommerce}
          setItems={list("ecommerce")}
          onCreate={createLink}
          onRemove={removeLink}
          onToggle={toggleLink}
          onUpdate={updateLink}
          can={can}
          opened={open.ecommerce}
          setOpened={toggle("ecommerce")}
        />
        <Section
          title="Payment Gateways"
          detail="Add payment links to receive payments easily"
          Icon={CreditCard}
          tone="payment"
          items={links.payment}
          setItems={list("payment")}
          onCreate={createLink}
          onRemove={removeLink}
          onToggle={toggleLink}
          onUpdate={updateLink}
          can={can}
          opened={open.payment}
          setOpened={toggle("payment")}
        />
        <Section
          title="Custom Links"
          detail="Add your custom links (Website, Portfolio, Other Platforms)"
          Icon={Link2}
          tone="custom"
          items={links.custom}
          setItems={list("custom")}
          onCreate={createLink}
          onRemove={removeLink}
          onToggle={toggleLink}
          onUpdate={updateLink}
          can={can}
          opened={open.custom}
          setOpened={toggle("custom")}
        />
      </main>
    </section>
  );
}

export function GeneratedQrsPage() {
  const navigate = useNavigate();
  const [codes, setCodes] = useState([]);
  const [error, setError] = useState("");
  const loadCodes = () =>
    socialLinksApi
      .listQr()
      .then((response) =>
        setCodes(
          (response.data || []).map((item) => ({
            ...item,
            id: item._id,
            url: item.qrTarget || item.url,
            scans: item.qrScans || 0,
            clicks: item.linkClicks || 0,
          })),
        ),
      )
      .catch((requestError) =>
        setError(requestError.message || "Unable to load QR codes."),
      );
  useEffect(() => {
    loadCodes();
  }, []);
  const remove = async (id) => {
    if (id === "all-links") return;
    try {
      await socialLinksApi.removeQr(id);
      await loadCodes();
    } catch (requestError) {
      setError(requestError.message || "Unable to delete QR code.");
    }
  };
  const download = async (code) => {
    const src =
      code.qrCode ||
      `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(code.url)}`;
    const link = document.createElement("a");
    link.href = src;
    link.download = `${code.name}-qr.png`;
    link.target = "_blank";
    link.click();
  };
  const copy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copy this link:", url);
    }
  };
  return (
    <section className="max-w-[1440px] mx-auto space-y-5 text-[#102a56] dark:text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
            <QrCode size={28} />
          </i>
          <span>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">Generated QR Codes</h2>
            <p className="mt-0.5 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">Scan to open your selected platform links.</p>
          </span>
        </div>
        <div>
          <button
            className="h-10 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f4f8ff]"
            onClick={() => navigate("/social-links")}
          >
            Back to Social Links
          </button>
        </div>
      </header>
      {error && (
        <p className="px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
      <main className="grid grid-cols-3 max-[1100px]:grid-cols-2 max-[680px]:grid-cols-1 gap-5">
        {codes.map((code) => {
          const [name, Icon, tone] = resolvePlatform(code.url, code.name);
          const description =
            name === "Instagram"
              ? "Follow us on Instagram"
              : name === "Facebook"
                ? "Like our Facebook page"
                : name === "LinkedIn"
                  ? "Connect with us on LinkedIn"
                  : `Open ${name}`;
          return (
            <article
              key={code.id}
              className="flex flex-col gap-4 p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)]"
            >
              <div className="flex flex-col items-center p-4 rounded-2xl bg-[#f8fbff] dark:bg-[#0b1929] border border-[#e5edf7] dark:border-[#1e354b]">
                <img
                  className="w-40 h-40 object-contain rounded-xl bg-white p-2"
                  src={
                    code.qrCode ||
                    `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(code.url)}`
                  }
                  alt={`${name} QR code`}
                />
                <small className="mt-2 text-[11px] font-semibold text-[#6d82a3] dark:text-slate-400">Scan to open</small>
              </div>
              <div className="space-y-2.5 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#f5f8fe] dark:bg-[#132940]">
                    <LinkBrandIcon url={code.url} fallback={tone === "custom" || tone === "website" ? DefaultSiteIcon : Icon} preferSite={tone === "custom" || tone === "website"} size={24} />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">Active</span>
                </div>
                <h3 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">{name}</h3>
                <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">{description}</p>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-xs">
                  <span className="flex-1 truncate text-[#31527f] dark:text-slate-300">{code.url}</span>
                  <button className="border-0 bg-transparent text-[#2563eb] dark:text-blue-400 cursor-pointer" onClick={() => copy(code.trackingTarget || code.qrTarget || code.url)} aria-label="Copy link">
                    <Copy size={16} />
                  </button>
                </div>
                <div className="flex gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-300">Social</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">Growth</span>
                </div>
                <p className="flex items-center gap-4 m-0 text-xs font-bold text-[#516b94] dark:text-slate-300">
                  <span>Scans: {code.scans || 0}</span>
                  <span>Clicks: {code.clicks || 0}</span>
                </p>
                <div className="flex gap-2 pt-2 mt-auto">
                  <button
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe]"
                    onClick={() => download(code)}
                  >
                    <Download size={15} /> Download
                  </button>
                  {code.id !== "all-links" && (
                    <button
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer hover:bg-rose-100"
                      onClick={() => remove(code.id)}
                    >
                      <Trash2 size={15} /> Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </main>
    </section>
  );
}
