import LinkBrandIcon from "../../../components/LinkBrandIcon";
import {
  readBusinessCard,
  saveBusinessDefaults,
} from "../../../utils/businessDefaults";
import { validateBusinessType } from "../../../utils/validators";
import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  Globe2,
  Image,
  Link2,
  LockKeyhole,
  MapPin,
  PackageOpen,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  FaFacebookF,
  FaAmazon,
  FaEtsy,
  FaInstagram,
  FaLinkedinIn,
  FaShopify,
  FaWhatsapp,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";
import {
  SiGooglepay,
  SiPaypal,
  SiPhonepe,
  SiRazorpay,
  SiStripe,
} from "react-icons/si";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { usePermissions } from "../../../hooks/usePermissions";
import {
  businessLinksApi,
  businessTypesApi,
  socialLinksApi,
} from "../../../api/social-links.api";

const PLATFORM_CHIP_TONES = {
  whatsapp: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
  instagram: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-500/20 dark:text-pink-300 dark:border-pink-500/30",
  facebook: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30",
  linkedin: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30",
  youtube: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30",
  twitter: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700/50 dark:text-slate-200 dark:border-slate-600",
  default: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30",
};

const defaultLinkOptions = [
  ["Instagram", FaInstagram, "instagram"],
  ["WhatsApp", FaWhatsapp, "whatsapp"],
  ["Facebook", FaFacebookF, "facebook"],
  ["LinkedIn", FaLinkedinIn, "linkedin"],
  ["YouTube", FaYoutube, "youtube"],
];
const socialLinkOption = (item) => {
  const value = `${item.name || ""} ${item.url || ""}`.toLowerCase();
  if (value.includes("instagram"))
    return ["Instagram", FaInstagram, "instagram"];
  if (value.includes("whatsapp")) return ["WhatsApp", FaWhatsapp, "whatsapp"];
  if (value.includes("facebook")) return ["Facebook", FaFacebookF, "facebook"];
  if (value.includes("linkedin")) return ["LinkedIn", FaLinkedinIn, "linkedin"];
  if (value.includes("youtube")) return ["YouTube", FaYoutube, "youtube"];
  if (value.includes("twitter") || value.includes("x.com"))
    return ["X / Twitter", FaXTwitter, "twitter"];
  if (value.includes("shopify")) return ["Shopify", FaShopify, "shopify"];
  if (value.includes("amazon")) return ["Amazon", FaAmazon, "amazon"];
  if (value.includes("etsy")) return ["Etsy", FaEtsy, "etsy"];
  if (value.includes("flipkart")) return ["Flipkart", ShoppingCart, "flipkart"];
  if (value.includes("meesho")) return ["Meesho", Store, "meesho"];
  if (value.includes("razorpay") || value.includes("rzp.io"))
    return ["Razorpay", SiRazorpay, "razorpay"];
  if (value.includes("paypal")) return ["PayPal", SiPaypal, "paypal"];
  if (value.includes("stripe")) return ["Stripe", SiStripe, "stripe"];
  if (value.includes("phonepe") || value.includes("phon.pe"))
    return ["PhonePe", SiPhonepe, "phonepe"];
  if (
    value.includes("gpay") ||
    value.includes("google pay") ||
    value.includes("pay.google")
  )
    return ["Google Pay", SiGooglepay, "googlepay"];
  if (value.includes("official website") || value.includes("website"))
    return [item.name?.trim() || "Official Website", Globe2, "website"];
  if (value.includes("portfolio"))
    return ["Portfolio", BriefcaseBusiness, "portfolio"];
  if (value.includes("book a meeting") || value.includes("book-demo"))
    return [item.name?.trim() || "Book a Meeting", CalendarDays, "meeting"];
  if (value.includes("google maps") || value.includes("maps.google"))
    return [item.name?.trim() || "Google Maps", MapPin, "maps"];
  if (value.includes("contact"))
    return [item.name?.trim() || "Contact Us", Phone, "contact"];
  return [item.name?.trim() || "Custom Link", Link2, "custom"];
};
const readSavedSocialLinkItems = () => {
  try {
    const groups = JSON.parse(localStorage.getItem("high-custom-social-links"));
    return Object.values(groups || {})
      .flat()
      .filter((item) => item.enabled !== false);
  } catch {
    return [];
  }
};
function Menu({ children }) {
  const [open, setOpen] = useState(false),
    ref = useRef(null),
    [opensUp, setOpensUp] = useState(false);
  useClickOutside(ref, () => setOpen(false), open);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    setOpensUp(below < 420 && rect.top > below);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      {children(open, setOpen, opensUp)}
    </div>
  );
}
function ActionMenu({ selected, toggle, options, onDelete }) {
  const [query, setQuery] = useState("");
  const safeOptions = Array.isArray(options)
    ? options.filter(
        (item) =>
          Array.isArray(item) &&
          typeof item[0] === "string" &&
          (typeof item[1] === "function" || typeof item[1] === "object"),
      )
    : [];
  const visibleLinks = safeOptions.filter(([label]) =>
    label.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <Menu>
      {(open, setOpen, opensUp) => (
        <>
          <button
            type="button"
            className={`w-full min-h-[48px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border bg-[#fcfdff] dark:bg-[#0b1929] text-left cursor-pointer transition-all ${
              open
                ? "border-[#2563eb] ring-3 ring-blue-500/15"
                : "border-[#d6e2f3] dark:border-[#243d54] hover:border-[#b7cde8] dark:hover:border-[#375978]"
            }`}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              {selected.length ? (
                <>
                  {selected.slice(0, 3).map((label) => {
                    const [, Icon, color] = safeOptions.find(
                      ([name]) => name === label,
                    ) || [label, Link2, "custom"];
                    const tone = PLATFORM_CHIP_TONES[color] || PLATFORM_CHIP_TONES.default;
                    return (
                      <i className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] not-italic font-bold ${tone}`} key={label}>
                        <Icon size={13} /> <b>{label}</b>
                        <em className="not-italic opacity-70">×</em>
                      </i>
                    );
                  })}
                  {selected.length > 3 && <small className="text-[11px] font-bold text-[#6d82a3] dark:text-slate-400">+{selected.length - 3}</small>}
                </>
              ) : (
                <b className="text-[13px] font-medium text-[#8ba1c0]">Select Action Links</b>
              )}
            </span>
            <ChevronDown size={17} className={`shrink-0 text-[#5e7da9] transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div
              className={`absolute left-0 ${opensUp ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]"} z-40 w-full p-2.5 rounded-2xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_18px_40px_rgba(20,51,91,0.18)]`}
            >
              <label className="flex items-center gap-2 h-10 px-3 mb-2 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9]">
                <Search size={16} />
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search action links..."
                />
              </label>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {visibleLinks.map(([label, Icon, color]) => {
                  const tone = PLATFORM_CHIP_TONES[color] || PLATFORM_CHIP_TONES.default;
                  return (
                    <label
                      className={`flex items-center gap-2.5 p-2 rounded-xl cursor-pointer text-xs font-semibold transition-colors ${
                        selected.includes(label)
                          ? "bg-[#eff6ff] dark:bg-blue-500/15 text-[#1d4ed8] dark:text-blue-200"
                          : "hover:bg-[#f4f8ff] dark:hover:bg-[#132940] text-[#17355f] dark:text-slate-200"
                      }`}
                      key={label}
                    >
                      <input
                        className="w-4 h-4 accent-[#2563eb] rounded cursor-pointer shrink-0"
                        type="checkbox"
                        checked={selected.includes(label)}
                        onChange={() => toggle(label)}
                      />
                      <span className={`grid place-items-center w-7 h-7 rounded-lg border shrink-0 ${tone}`}>
                        <Icon size={15} />
                      </span>
                      <span className="flex-1 truncate">{label}</span>
                      <button
                        className="grid place-items-center w-7 h-7 rounded-lg border-0 bg-transparent text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 cursor-pointer shrink-0"
                        type="button"
                        aria-label={`Remove ${label}`}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          onDelete(label);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </Menu>
  );
}
function TypeMenu({ value, setValue, options, onDelete, onEdit, can }) {
  const [query, setQuery] = useState("");
  const visibleTypes = options.filter((option) =>
    option.toLowerCase().includes(query.toLowerCase()),
  );
  const toggle = (option) =>
    setValue((types) =>
      types.includes(option)
        ? types.filter((type) => type !== option)
        : [...types, option],
    );
  return (
    <Menu>
      {(open, setOpen, opensUp) => (
        <>
          <button
            type="button"
            className={`w-full min-h-[48px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border bg-[#fcfdff] dark:bg-[#0b1929] text-left cursor-pointer transition-all ${
              open
                ? "border-[#2563eb] ring-3 ring-blue-500/15"
                : "border-[#d6e2f3] dark:border-[#243d54] hover:border-[#b7cde8] dark:hover:border-[#375978]"
            }`}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              {value.length ? (
                value.slice(0, 2).map((option) => (
                  <i className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] not-italic font-bold" key={option}>
                    <b>{option}</b>
                    <em className="not-italic opacity-70">×</em>
                  </i>
                ))
              ) : (
                <b className="text-[13px] font-medium text-[#8ba1c0]">Select Business Type</b>
              )}
              {value.length > 2 && <small className="text-[11px] font-bold text-[#6d82a3] dark:text-slate-400">+{value.length - 2}</small>}
            </span>
            <ChevronDown size={17} className={`shrink-0 text-[#5e7da9] transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div
              className={`app-dropdown-menu absolute left-0 ${opensUp ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]"} z-40 w-full p-2.5 rounded-2xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_18px_40px_rgba(20,51,91,0.18)]`}
            >
              <label className="flex items-center gap-2 h-10 px-3 mb-2 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9]">
                <Search size={16} />
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search business types..."
                />
              </label>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {visibleTypes.map((option) => (
                  <label
                    className={`flex items-center gap-2.5 p-2 rounded-xl cursor-pointer text-xs font-semibold transition-colors ${
                      value.includes(option)
                        ? "bg-[#eff6ff] dark:bg-blue-500/15 text-[#1d4ed8] dark:text-blue-200"
                        : "hover:bg-[#f4f8ff] dark:hover:bg-[#132940] text-[#17355f] dark:text-slate-200"
                    }`}
                    key={option}
                  >
                    <input
                      className="w-4 h-4 accent-[#2563eb] rounded cursor-pointer shrink-0"
                      type="checkbox"
                      checked={value.includes(option)}
                      onChange={() => toggle(option)}
                    />
                    <span className="grid place-items-center w-7 h-7 rounded-lg bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                      <BriefcaseBusiness size={15} />
                    </span>
                    <span className="flex-1 truncate">{option}</span>
                    {can("manageBusinessTypes") && (
                      <button
                        className="grid place-items-center w-7 h-7 rounded-lg border-0 bg-transparent text-[#2563eb] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/20 cursor-pointer shrink-0"
                        type="button"
                        aria-label={`Edit ${option}`}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          onEdit(option);
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                    {can("manageBusinessTypes") && (
                      <button
                        className="grid place-items-center w-7 h-7 rounded-lg border-0 bg-transparent text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/20 cursor-pointer shrink-0"
                        type="button"
                        aria-label={`Remove ${option}`}
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          onDelete(option);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Menu>
  );
}
export function BusinessLinksPage() {
  const { can } = usePermissions() || { can: () => false };
  const [savedCard] = useState(readBusinessCard);
  const [saveError, setSaveError] = useState("");
  const kitRequest = useRef(0);
  const logoVersion = useRef(0);
  const [logoPreview, setLogoPreview] = useState("");
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);
  const [failedLogo, setFailedLogo] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [type, setType] = useState(savedCard.type || "Logo"),
    [logo, setLogo] = useState(savedCard.logo ?? ""),
    [whatsapp, setWhatsapp] = useState(
      savedCard.whatsapp ?? "",
    ),
    [selected, setSelected] = useState([]),
    [actionOptions, setActionOptions] = useState([]),
    [businessType, setBusinessType] = useState([]),
    [businessTypes, setBusinessTypes] = useState([]),
    [newType, setNewType] = useState(""),
    [editingType, setEditingType] = useState(""),
    [showNewType, setShowNewType] = useState(false),
    [saved, setSaved] = useState(false),
    input = useRef(null);
  const upload = async (e) => {
    if (uploadingLogo) return;
    const file = e.target.files?.[0];
    if (
      !file ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setSaveError("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) { setSaveError("Choose a logo smaller than 10 MB."); return; }
    const version = ++logoVersion.current;
    ++kitRequest.current;
    setLogoPreview(URL.createObjectURL(file));
    setFailedLogo("");
    setSaveError("");
    setUploadingLogo(true);
    try {
      const response = await businessLinksApi.uploadLogo(
        file,
        businessType[0] || "",
      );
      if (version !== logoVersion.current) return;
      if (!response.data?.logoUrl) throw new Error("Upload did not return a saved logo.");
      setFailedLogo("");
      setLogo(response.data.logoUrl);
      setSaveError("");
    } catch (error) {
      if (version !== logoVersion.current) return;
      setLogoPreview("");
      setSaveError(error.message || "Unable to upload logo.");
    } finally {
      setUploadingLogo(false);
      if (input.current) input.current.value = "";
    }
  };
  const toggle = (label) =>
    setSelected((v) =>
      v.includes(label) ? v.filter((x) => x !== label) : [...v, label],
    );
  useEffect(() => {
    let active = true;
    const initialLogoVersion = logoVersion.current;
    Promise.all([
      socialLinksApi.list(),
      businessLinksApi.get(),
      businessTypesApi.list(),
    ])
      .then(([linksResponse, settingsResponse, typesResponse]) => {
        if (!active) return;
        const links = linksResponse.data || [];
        const options = links.map(link => {
          const [, Icon, color] = socialLinkOption(link);
          const BrandIcon = ({ size }) => <LinkBrandIcon url={link.url} fallback={Icon} preferSite={color === "custom" || color === "website" || color === "portfolio"} size={size} />;
          const name = link.name?.trim() || link.url;
          const duplicate = links.filter(item => (item.name?.trim() || item.url) === name).length > 1;
          return [duplicate ? `${name} — ${link.url}` : name, BrandIcon, color, String(link._id)];
        });
        setActionOptions(options);
        const serverTypes = (typesResponse.data || []).map((item) => item.name);
        setBusinessTypes(serverTypes);
        const settings = settingsResponse.data;
        if (!settings) { setSelected([]); if (initialLogoVersion === logoVersion.current) setLogo(""); setWhatsapp(""); return; }
        const savedIds = (settings.actionLinkIds || []).map(String);
        setSelected(settings.hasExplicitActionLinkSelection === true ? options.filter(option => savedIds.length ? savedIds.includes(option[3]) : (settings.actionLinkNames || []).includes(option[0])).map(option => option[0]) : []);
        setType(settings.imageType || "Logo");
        setWhatsapp(settings.whatsappUrl || "");
        if (initialLogoVersion === logoVersion.current) setLogo(settings.logoSuppressed ? "" : settings.logoUrl || "");
        if (settings.businessType && settings.businessType !== "__all__")
          setBusinessType([settings.businessType]);
      })
      .catch(() => {
        if (active)
          setSaveError("Unable to load saved business link settings.");
      });
    return () => {
      active = false;
    };
  }, []);
  const deleteActionLink = (label) => {
    setActionOptions((links) => links.filter(([name]) => name !== label));
    setSelected((links) => links.filter((name) => name !== label));
  };
  const deleteBusinessType = async (value) => {
    const response = await businessTypesApi.list();
    const item = (response.data || []).find((type) => type.name === value);
    if (!item) {
      setBusinessTypes((types) => types.filter((type) => type !== value));
      setBusinessType((types) => types.filter((type) => type !== value));
      return;
    }
    try {
      await businessTypesApi.remove(item._id);
      setBusinessTypes((types) => types.filter((type) => type !== value));
      setBusinessType((types) => types.filter((type) => type !== value));
    } catch (error) {
      setSaveError(error.message || "Unable to remove business type.");
    }
  };
  const addBusinessType = async () => {
    const value = newType.trim();
    const validationError = validateBusinessType(value);
    if (validationError) {
      setSaveError(validationError);
      return;
    }
    if (editingType) {
      if (
        businessTypes.some(
          (type) =>
            type !== editingType && type.toLowerCase() === value.toLowerCase(),
        )
      ) {
        setSaveError("This business type already exists.");
        return;
      }
      try {
        const response = await businessTypesApi.list();
        const item = (response.data || []).find(
          (type) => type.name === editingType,
        );
        if (item) await businessTypesApi.update(item._id, value);
      } catch (error) {
        setSaveError(error.message || "Unable to update business type.");
        return;
      }
      setBusinessTypes((types) =>
        types.map((type) => (type === editingType ? value : type)),
      );
      setBusinessType((types) =>
        types.map((type) => (type === editingType ? value : type)),
      );
      setEditingType("");
    } else if (
      !businessTypes.some((type) => type.toLowerCase() === value.toLowerCase())
    ) {
      try {
        await businessTypesApi.create(value);
      } catch (error) {
        setSaveError(error.message || "Unable to add business type.");
        return;
      }
      setBusinessTypes((types) => [...types, value]);
    } else {
      setSaveError("This business type already exists.");
      return;
    }
    if (!editingType) setBusinessType((types) => [...types, value]);
    setNewType("");
    setShowNewType(false);
  };
  const editBusinessType = (value) => {
    setEditingType(value);
    setNewType(value);
    setShowNewType(true);
  };
  const save = async () => {
    if (uploadingLogo) return;
    try {
      const linksResponse = await socialLinksApi.list();
      const selectedIds = (linksResponse.data || [])
        .filter((item) => actionOptions.some(option => option[3] === String(item._id) && selected.includes(option[0])))
        .map((item) => item._id);
      // Backend settings are applied per selected business type. With no type
      // selected, save the shared/default kit used by every sequence.
      const targetTypes = businessType.length ? businessType : [""];
      await Promise.all(
        targetTypes.map((value) =>
          businessLinksApi.save({
            businessType: value,
            actionLinkIds: selectedIds,
            whatsappUrl: whatsapp, logoUrl: logo, logoSuppressed: !logo, imageType: type,
          }),
        ),
      );
      saveBusinessDefaults({
        type,
        logo,
        whatsapp,
        selected,
        businessType,
        businessTypes,
        actionLinks: (linksResponse.data || [])
          .filter((item) => selectedIds.includes(item._id))
          .map((item) => ({ name: item.name, url: item.url })),
      });
      setSaveError("");
    } catch (error) {
      setSaved(false);
      setSaveError(
        error.message || "Could not save these settings. Please try again.",
      );
      return;
    }
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };
  return (
    <section className="max-w-[1320px] mx-auto text-[#102a56] dark:text-slate-100">
      <div className="space-y-5">
        {saveError && (
          <p className="px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium" role="alert">
            {saveError}
          </p>
        )}
        <header className="flex items-center gap-4">
          <i className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
            <Link2 size={28} />
          </i>
          <div>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">Business Links</h2>
            <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
              Upload your company image and manage all business social links professionally.
            </p>
          </div>
        </header>
        <main className="space-y-5">
          <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <i className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                  <Image size={21} />
                </i>
                <span>
                  <h4 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">Company Logo</h4>
                  <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">
                    Upload your company logo or banner. This will be used in your business card.
                  </p>
                </span>
              </div>
              {(logo || logoPreview) && can("uploadBrandLogo") && (
                <button
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer hover:bg-rose-100 disabled:opacity-60"
                  disabled={uploadingLogo}
                  onClick={() => { logoVersion.current++; kitRequest.current++; setLogoPreview(""); setLogo(""); setFailedLogo(""); }}
                >
                  <Trash2 size={15} /> Remove Logo
                </button>
              )}
            </div>
            <div className="inline-flex p-1 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#0b1929]">
              <button
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border-0 text-xs font-bold cursor-pointer transition-colors ${
                  type === "Logo"
                    ? "bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shadow-xs"
                    : "bg-transparent text-[#6d82a3] dark:text-slate-400"
                }`}
                onClick={() => setType("Logo")}
              >
                <Image size={15} /> Logo
              </button>
              <button
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border-0 text-xs font-bold cursor-pointer transition-colors ${
                  type === "Banner"
                    ? "bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shadow-xs"
                    : "bg-transparent text-[#6d82a3] dark:text-slate-400"
                }`}
                onClick={() => setType("Banner")}
              >
                <Image size={15} /> Banner
              </button>
            </div>
            <div className="grid grid-cols-[180px_1fr_240px] max-[1050px]:grid-cols-1 gap-5 items-stretch">
              <div className="relative grid place-items-center min-h-[160px] rounded-2xl border border-[#e0e9f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#0b1929] p-4 text-[#8ba1c0]">
                {(logoPreview || logo) && failedLogo !== (logoPreview || logo) ? (
                  <>
                    <img src={logoPreview || logo} alt="Company logo" className="max-w-full max-h-32 object-contain" onError={() => setFailedLogo(logoPreview || logo)} />
                    {can("uploadBrandLogo") && (
                      <button
                        className="absolute top-2.5 right-2.5 grid place-items-center w-8 h-8 rounded-lg border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#2563eb] cursor-pointer shadow-xs"
                        onClick={() => input.current?.click()}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                  </>
                ) : (
                  <Image size={44} />
                )}
              </div>
              <div className="flex flex-col items-center justify-center text-center p-6 rounded-2xl border-2 border-dashed border-[#cbdcf3] dark:border-[#243d54] bg-[#fafcff] dark:bg-[#0b1929] gap-1.5">
                {failedLogo === (logoPreview || logo) && (logoPreview || logo) && (
                  <p className="mb-1 text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
                    Saved logo could not be loaded. Please upload the image again.
                  </p>
                )}
                {uploadingLogo && <p className="mb-1 text-xs font-semibold text-[#2563eb]" role="status">Uploading logo…</p>}
                <UploadCloud size={36} className="text-[#2563eb] dark:text-blue-400" />
                <h5 className="m-0 text-sm font-bold text-[#102a56] dark:text-white">Drag & drop your image here</h5>
                <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">
                  or{" "}
                  {can("uploadBrandLogo") && (
                    <button
                      className="p-0 border-0 bg-transparent text-[#2563eb] dark:text-blue-400 font-bold cursor-pointer hover:underline"
                      onClick={() => input.current?.click()}
                    >
                      click to browse
                    </button>
                  )}
                </p>
                {can("uploadBrandLogo") && (
                  <button
                    className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] disabled:opacity-60"
                    disabled={uploadingLogo}
                    onClick={() => input.current?.click()}
                  >
                    <UploadCloud size={16} /> Choose File
                  </button>
                )}
                <small className="text-[11px] text-[#8ba1c0]">Supports: JPG, PNG, WEBP</small>
                <input
                  ref={input}
                  hidden
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={can("uploadBrandLogo") ? upload : undefined}
                />
              </div>
              <aside className="flex flex-col justify-center gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#0b1929]">
                <h5 className="m-0 text-xs font-extrabold uppercase tracking-[0.6px] text-[#516b94] dark:text-slate-300">Recommended Size</h5>
                <span className="flex items-center gap-2.5">
                  <i className="grid place-items-center w-9 h-9 rounded-xl bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shrink-0 shadow-2xs">
                    <Image size={18} />
                  </i>
                  <div>
                    <b className="block text-xs font-bold text-[#102a56] dark:text-slate-100">{type}</b>
                    <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">
                      {type === "Logo" ? "500 × 200 px or 800 × 300 px" : "800 × 300 px"}
                    </small>
                  </div>
                </span>
                <span className="flex items-center gap-2.5">
                  <i className="grid place-items-center w-9 h-9 rounded-xl bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shrink-0 shadow-2xs">
                    <PackageOpen size={18} />
                  </i>
                  <div>
                    <b className="block text-xs font-bold text-[#102a56] dark:text-slate-100">File Type</b>
                    <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">JPG, PNG, WEBP</small>
                  </div>
                </span>
              </aside>
            </div>
          </section>
          <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)] space-y-4">
            <div className="flex items-center gap-3">
              <i className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <FaWhatsapp size={22} />
              </i>
              <span>
                <h4 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">WhatsApp Link</h4>
                <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">Add a WhatsApp number or link for direct communication.</p>
              </span>
            </div>
            <div className="flex items-center gap-3 h-12 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-emerald-600 dark:text-emerald-400 focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
              <FaWhatsapp size={19} className="shrink-0" />
              <input
                className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100"
                aria-label="WhatsApp Link"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
              <Check size={16} className="shrink-0" />
            </div>
          </section>
          <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)] space-y-4">
            <div className="flex items-center gap-3">
              <i className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                <Link2 size={21} />
              </i>
              <span>
                <h4 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">Selected Action Links</h4>
                <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">These links will be displayed on your business card.</p>
              </span>
            </div>
            <div className="selected-action-links flex flex-wrap gap-2">
              {selected.length ? (
                selected.map((label) => {
                  const item = actionOptions.find((x) => x[0] === label) || [
                      label,
                      Link2,
                      "custom",
                    ],
                    Icon = item[1];
                  const tone = PLATFORM_CHIP_TONES[item[2]] || PLATFORM_CHIP_TONES.default;
                  return (
                    <button
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer hover:brightness-95 transition-all ${tone}`}
                      key={label}
                      type="button"
                      onClick={() => toggle(label)}
                      aria-label={`Remove ${label}`}
                    >
                      <Icon size={16} />
                      <b>{label}</b>
                      <X size={14} />
                    </button>
                  );
                })
              ) : (
                <small className="no-links text-xs text-[#6d82a3] dark:text-slate-400">
                  No action links selected yet.
                </small>
              )}
            </div>
          </section>
          <div className="grid grid-cols-2 max-[900px]:grid-cols-1 gap-5">
            <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)] space-y-4">
              <div className="flex items-center gap-3">
                <i className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                  <QrCode size={21} />
                </i>
                <span>
                  <h4 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">Select Action Links</h4>
                  <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">Choose which links to include on your business card.</p>
                </span>
              </div>
              <ActionMenu
                selected={selected}
                toggle={toggle}
                options={actionOptions}
                onDelete={deleteActionLink}
              />
            </section>
            <section className="p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.05)] space-y-4">
              <div className="flex items-center gap-3">
                <i className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                  <BriefcaseBusiness size={21} />
                </i>
                <span>
                  <h4 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">Business Type</h4>
                  <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">Select your business category.</p>
                </span>
              </div>
              <div className="flex items-center gap-2.5 max-[520px]:flex-col max-[520px]:items-stretch">
                <div className="flex-1 min-w-0">
                  <TypeMenu
                    value={businessType}
                    setValue={(change) => {
                      if (uploadingLogo) return;
                      const next = typeof change === "function" ? change(businessType) : change;
                      const version = ++kitRequest.current;
                      setBusinessType(next);
                      if (next.length > 1) return;
                      businessLinksApi.get(next[0] || "").then(response => {
                        if (version !== kitRequest.current) return;
                        const kit = response.data;
                        if (!kit) return;
                        logoVersion.current++;
                        setLogoPreview("");
                        setLogo(kit.logoSuppressed ? "" : kit.logoUrl || "");
                        setWhatsapp(kit.whatsappUrl || "");
                        setType(kit.imageType || "Logo");
                        const ids = (kit.actionLinkIds || []).map(String);
                        setSelected(actionOptions.filter(option => ids.includes(option[3])).map(option => option[0]));
                      }).catch(error => setSaveError(error.message || "Unable to load business defaults."));
                    }}
                    options={businessTypes}
                    onDelete={deleteBusinessType}
                    onEdit={editBusinessType}
                    can={can}
                  />
                </div>
                {can("manageBusinessTypes") && (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-1.5 h-12 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 text-xs font-bold cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/15 shrink-0"
                    onClick={() => {
                      setEditingType("");
                      setNewType("");
                      setShowNewType(true);
                    }}
                  >
                    <Plus size={16} /> Add New
                  </button>
                )}
              </div>
            </section>
          </div>
          <button
            className={`inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl border-0 text-white text-sm font-extrabold cursor-pointer shadow-[0_8px_22px_rgba(37,99,235,0.22)] transition-all disabled:opacity-60 ${
              saved
                ? "bg-[linear-gradient(135deg,#0f9f6e,#059669)]"
                : "bg-[linear-gradient(135deg,#2563eb,#6344f5)] hover:brightness-105"
            }`}
            onClick={save}
            disabled={uploadingLogo || !can("updateBusinessSettings")}
          >
            <LockKeyhole size={18} />
            {saved ? "Saved Successfully" : "Save Business Details"}
          </button>
        </main>
      </div>
      {showNewType && (
        <div
          className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]"
          role="presentation"
          onMouseDown={() => setShowNewType(false)}
        >
          <div
            className="relative w-[min(440px,100%)] p-6 rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-2xl space-y-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-business-type-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="absolute top-4 right-4 grid place-items-center w-8 h-8 rounded-lg border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] cursor-pointer"
              type="button"
              onClick={() => setShowNewType(false)}
              aria-label="Close"
            >
              <X size={16} />
            </button>
            <div className="grid place-items-center w-12 h-12 rounded-2xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
              <BriefcaseBusiness size={23} />
            </div>
            <div>
              <span className="block text-[10px] font-extrabold tracking-[1.4px] text-[#2563eb] dark:text-blue-400">
                {editingType ? "EDIT CATEGORY" : "NEW CATEGORY"}
              </span>
              <h3 id="add-business-type-title" className="m-0 mt-1 text-lg font-extrabold text-[#102a56] dark:text-white">
                {editingType ? "Update Business Type" : "Add Business Type"}
              </h3>
              <p className="mt-1 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">
                Create a custom category for your business card. It will be available in the dropdown immediately.
              </p>
            </div>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
              Business type
              <input
                className="h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
                autoFocus
                value={newType}
                onChange={(event) => setNewType(event.target.value)}
                onKeyDown={(event) =>
                  event.key === "Enter" && addBusinessType()
                }
                placeholder="e.g. Real Estate"
              />
              <small className="font-normal text-[11px] text-[#6d82a3] dark:text-slate-400">Use a clear category name for easy selection.</small>
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer"
                onClick={() => {
                  setNewType("");
                  setShowNewType(false);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer"
                onClick={addBusinessType}
              >
                {editingType ? <Pencil size={15} /> : <Plus size={15} />}{" "}
                {editingType ? "Update Type" : "Add Type"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
