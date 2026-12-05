import { SequencePreviewCard } from "./SequencePreviewCard";
import { sequenceWhatsappUrl } from "../../../utils/sequenceWhatsapp";
import LinkBrandIcon from "../../../components/LinkBrandIcon";
import { resolveBusinessDefaults } from "../../../utils/businessDefaults";
import { validateBusinessType } from "../../../utils/validators";
import {
  ShoppingBag,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  FileUp,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Link2,
  Mail,
  Maximize2,
  Paperclip,
  Plus,
  Save,
  Tag,
  Trash2,
  Underline,
  Redo2,
  RotateCcw,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../../config/routes";
import { useAuth } from "../../../hooks/useAuth";
import { sequenceDraftKey, readSequenceDraft, writeSequenceDraft, clearSequenceDraft } from "../../../utils/sequenceDraft";
import { normalizeSequenceActionLinks, readSequenceActionLinks } from "../../../utils/sequenceActionLinks";
import { sequencesApi } from "../../../api/sequences.api";
import { businessLinksApi, businessTypesApi } from "../../../api/social-links.api";
import { productLinksApi } from "../../../api/productLinks.api";
import { useClickOutside } from "../../../hooks/useClickOutside";

const CS_INPUT_CLASS =
  "w-full min-w-0 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0] outline-none focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-3 focus:ring-blue-500/15 disabled:opacity-55";

const demoCtaLinks = [];
const stripProductTokens = (value = "") => String(value)
  .replace(/\s*<!--\s*product-link:[^>]+-->\s*/gi, "")
  .replace(/\s*\[\[HC_PRODUCT:[A-Za-z0-9_-]+\]\]\s*/g, "");
const productIdsFromContent = (value = "") => [...String(value).matchAll(/<!--\s*product-link:([^\s>]+)\s*-->/gi)].map((match) => match[1]);
export function CreateSequencePage() {
  const { user } = useAuth() || {};
  const location = useLocation();
  const sequence = location.state?.editSequence;
  const draftKey = sequenceDraftKey(user?._id || user?.id || user?.email, sequence?._id || sequence?.id);
  return <SequenceEditor key={draftKey || "unscoped"} draftKey={draftKey} />;
}
function SequenceEditor({ draftKey }) {
  const navigate = useNavigate(),
    editorRef = useRef(null);
  const location = useLocation();
  const editSequence = location.state?.editSequence || null;
  const [restoredDraft] = useState(() => readSequenceDraft(draftKey));
  const logoChoice = useRef(restoredDraft?.logoTouched ?? Boolean(restoredDraft?.brand || editSequence?.brand?.logoUrl));
  const [logoTouched, setLogoTouched] = useState(logoChoice.current);
  const defaultsTouched = useRef({ whatsapp: Boolean(editSequence || restoredDraft), links: Boolean(editSequence || restoredDraft) });
  const [initialDefaults] = useState(() => resolveBusinessDefaults(""));
  const [availableBusinessTypes, setAvailableBusinessTypes] = useState([]);
  const [businessTypeMenuOpen, setBusinessTypeMenuOpen] = useState(false);
  const businessTypeMenuRef = useRef(null);
  const [usedSequencePairs, setUsedSequencePairs] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProductIds, setSelectedProductIds] = useState(restoredDraft?.selectedProductIds || []);
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const productMenuRef = useRef(null);
  useClickOutside(productMenuRef, () => setProductMenuOpen(false), productMenuOpen);
  useClickOutside(businessTypeMenuRef, () => setBusinessTypeMenuOpen(false), businessTypeMenuOpen);
  const [form, setForm] = useState(() => ({
    step: editSequence?.step ? String(editSequence.step) : "",
    gapDays: editSequence?.gapDays ?? "",
    variant: editSequence?.variant || "",
    businessType: editSequence?.businessType || "",
    subject: editSequence?.subject || "",
    whatsapp: editSequence?.actionLinks?.whatsapp?.url || initialDefaults.whatsapp,
    heroLink: editSequence?.heroImage?.link || "",
    logoPosition: String(editSequence?.brand?.logoPosition || "center").toLowerCase(),
    status: String(editSequence?.status || "draft").toLowerCase(),
    scheduledAt: editSequence?.scheduledAt ? new Date(editSequence.scheduledAt).toISOString().slice(0, 16) : "",
    ...restoredDraft?.form,
    primaryCtas: normalizeSequenceActionLinks(restoredDraft?.form?.primaryCtas ??
      (editSequence ? editSequence.actionLinks?.links : initialDefaults.actionLinks)),
  }));
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    businessTypesApi
      .list()
      .then((response) => {
        setAvailableBusinessTypes((response.data || []).map((item) => item.name).filter(Boolean));
      })
      .catch((error) => {
        setAvailableBusinessTypes([]);
        setSubmitError(error.message || "Unable to load business types.");
      });
  }, []);
  useEffect(() => {
    const businessType = form.businessType.trim();
    if (!businessType) { setUsedSequencePairs([]); return; }
    sequencesApi.listMine(`?businessType=${encodeURIComponent(businessType)}&limit=100&summary=true`)
      .then((response) => setUsedSequencePairs((response.data || []).filter((sequence) => String(sequence._id) !== String(editSequence?._id || editSequence?.id || "")).map((sequence) => ({ step: String(sequence.step || ""), variant: String(sequence.variant || "").toUpperCase() }))))
      .catch(() => setUsedSequencePairs([]));
  }, [form.businessType, editSequence?._id, editSequence?.id]);
  useEffect(() => {
    productLinksApi.list()
      .then((response) => setProducts(response.products || []))
      .catch(() => setProducts([]));
  }, []);
  useEffect(() => {
    let active = true;
    businessLinksApi.get(form.businessType).then((response) => {
      if (!active) return;
      const settings = response.data;
      if (!logoChoice.current) setBrand(settings?.logoSuppressed ? "" : settings?.logoUrl || "");
      if (!editSequence && !restoredDraft) {
        const links = normalizeSequenceActionLinks(settings?.actionLinks || []);
        setForm(current => ({ ...current,
          ...(!defaultsTouched.current.whatsapp && { whatsapp: settings?.whatsappUrl || "" }),
          ...(!defaultsTouched.current.links && { primaryCtas: links }),
        }));
        setActionLinks(current => normalizeSequenceActionLinks([...links, ...current]));
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [form.businessType]);
  const [attachmentName, setAttachmentName] = useState("");
  const attachmentRef = useRef(null);
  const [ctaDraft, setCtaDraft] = useState(restoredDraft?.ctaDraft || { name: "", url: "" });
  const [ctaError, setCtaError] = useState("");
  const addPrimaryCta = () => {
    defaultsTouched.current.links = true;
    const name = ctaDraft.name.trim();
    if (!name) { setCtaError("Enter button text."); return; }
    let url;
    try {
      const parsed = new URL(ctaDraft.url.trim());
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      url = parsed.href;
    } catch { setCtaError("Enter a valid URL starting with https:// or http://."); return; }
    if (actionLinks.some((link) => new URL(link.url).href === url)) {
      setCtaError("This URL is already in the list. Select the existing link."); return;
    }
    const link = { name, url };
    setActionLinks((current) => [...current, link]);
    setForm((current) => ({ ...current, primaryCtas: [...current.primaryCtas, link] }));
    setCtaDraft({ name: "", url: "" });
    setCtaError("");
  };
  const [actionLinks, setActionLinks] = useState(() => normalizeSequenceActionLinks([
    ...form.primaryCtas, ...(restoredDraft?.actionLinks || []),
    ...readSequenceActionLinks(), ...initialDefaults.actionLinks,
  ]));

  const toggleCta = (link) => { defaultsTouched.current.links = true; setForm((current) => ({ ...current, primaryCtas: current.primaryCtas.some((item) => item.url === link.url) ? current.primaryCtas.filter((item) => item.url !== link.url) : [...current.primaryCtas, link] })); };
  const [content, setContent] = useState(() => restoredDraft?.content ?? stripProductTokens(editSequence?.content || "")),
    [brand, setBrand] = useState(restoredDraft?.brand ?? editSequence?.brand?.logoUrl ?? initialDefaults.logo),
    [hero, setHero] = useState(restoredDraft?.hero ?? editSequence?.heroImage?.url ?? ""),
    [editorFullscreen, setEditorFullscreen] = useState(false);
  useEffect(() => {
    if (editSequence && !restoredDraft) setSelectedProductIds(productIdsFromContent(editSequence.content));
  }, [editSequence]);
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = content;
  }, []);
  const update = (name, value) => {
    if (name === "businessType") {
      const defaults = resolveBusinessDefaults(value);
      defaultsTouched.current = { whatsapp: false, links: false };
      logoChoice.current = false;
      setLogoTouched(false);
      setBrand(defaults.logo);
      setActionLinks((current) => normalizeSequenceActionLinks([
        ...defaults.actionLinks, ...current.filter((link) => !defaults.actionLinks.some((item) => item.url === link.url)),
      ]));
      setForm((current) => ({ ...current, businessType: value, variant: "", whatsapp: defaults.whatsapp, primaryCtas: normalizeSequenceActionLinks(defaults.actionLinks) }));
      return;
    }
    if (name === "whatsapp") defaultsTouched.current.whatsapp = true;
    if (name === "step") {
      setForm((current) => ({ ...current, step: value, gapDays: "", variant: "" }));
      return;
    }
    setForm((current) => ({ ...current, [name]: value }));
  };
  const heroHref = /^https?:\/\//i.test(form.heroLink.trim()) ? form.heroLink.trim() : "";
  const selectedProducts = products.filter((product) => selectedProductIds.includes(String(product._id || product.id)));
  const toggleProduct = (id) => setSelectedProductIds((current) => current.includes(id) ? current.filter((productId) => productId !== id) : [...current, id]);
  const [dragTarget, setDragTarget] = useState(null);
  const [imageErrors, setImageErrors] = useState({ brand: "", hero: "" });
  const imageReadVersion = useRef({ brand: 0, hero: 0 });
  const loadImage = (files, target) => {
    if (!files?.length) return;
    const setError = (message) => setImageErrors((current) => ({ ...current, [target]: message }));
    if (files.length !== 1) { setError("Please choose one image at a time."); return; }
    const file = files[0];
    const allowedTypes = target === "hero" ? ["image/jpeg", "image/png", "image/webp"] : ["image/jpeg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      setError(target === "hero" ? "Choose a JPG, PNG or WebP image." : "Choose a JPG or PNG logo."); return;
    }
    if (target === "hero" && file.size > 2 * 1024 * 1024) {
      setError("Hero image must be 2 MB or smaller."); return;
    }
    setError("");
    if (target === "brand") { logoChoice.current = true; setLogoTouched(true); }
    const version = ++imageReadVersion.current[target];
    const reader = new FileReader();
    reader.onload = () => {
      if (version !== imageReadVersion.current[target]) return;
      (target === "brand" ? setBrand : setHero)(String(reader.result));
    };
    reader.onerror = () => { if (version === imageReadVersion.current[target]) setError("Could not read this image. Please try again."); };
    reader.readAsDataURL(file);
  };
  const upload = (target) => (event) => {
    loadImage(event.target.files, target);
    event.target.value = "";
  };
  const imageDropHandlers = (target) => ({
    onDragEnter: (event) => { event.preventDefault(); event.stopPropagation(); setDragTarget(target); },
    onDragOver: (event) => { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = "copy"; },
    onDragLeave: (event) => {
      event.preventDefault(); event.stopPropagation();
      if (!event.currentTarget.contains(event.relatedTarget)) setDragTarget(null);
    },
    onDrop: (event) => {
      event.preventDefault(); event.stopPropagation(); setDragTarget(null);
      loadImage(event.dataTransfer.files, target);
    },
  });
  const editorSelection = useRef(null);
  const rememberSelection = () => {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode) && editorRef.current?.contains(selection.focusNode)) {
      editorSelection.current = selection.getRangeAt(0).cloneRange();
    }
  };
  const format = (command, value = null) => {
    const editor = editorRef.current;
    editor?.focus();
    const selection = window.getSelection();
    const range = editorSelection.current;
    if (range && editor?.contains(range.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
    document.execCommand(command, false, value);
    rememberSelection();
    setContent(editor?.innerHTML || "");
  };
  const formatBlock = (value) => format("formatBlock", value);
  const token = (value) => format("insertText", value);
  const body = (
    <>
      {brand && (
        <img className="sequence-preview-logo" src={brand} alt="Brand logo" />
      )}
      {hero && (
        <img className="sequence-preview-hero" src={hero} alt="Email banner" />
      )}
      <div
        dangerouslySetInnerHTML={{
          __html: content || "<p>Your email content will appear here…</p>",
        }}
      />
      {form.whatsapp && (
        <a className="sequence-preview-cta" href={sequenceWhatsappUrl(form.whatsapp, form.subject)}>
          WhatsApp
        </a>
      )}
    </>
  );
  const completedFields = [
    form.gapDays !== "",
    form.variant !== "",
    Boolean(form.businessType),
    Boolean(form.subject),
  ].filter(Boolean).length;
  const characterCount = content.replace(/<[^>]*>/g, "").length;
  const followUpFieldsLocked = !form.step;
  const isStepVariantUsed = (step, variant) => usedSequencePairs.some((item) => item.step === String(step) && item.variant === String(variant).toUpperCase());
  const unavailableVariants = form.step ? new Set(usedSequencePairs.filter((item) => item.step === String(form.step)).map((item) => item.variant)) : new Set();
  const savePending = useRef(false);
  const draftSaved = useRef(false);
  const [draftWarning, setDraftWarning] = useState("");
  const latestDraft = useRef(null);
  latestDraft.current = { form, content, brand, hero, actionLinks, ctaDraft, selectedProductIds, logoTouched };
  useEffect(() => {
    if (draftSaved.current || !draftKey) return;
    const persist = () => {
      if (draftSaved.current) return;
      try { writeSequenceDraft(draftKey, latestDraft.current); setDraftWarning(""); }
      catch { setDraftWarning("Browser draft storage is unavailable or full. Keep this page open until saved."); }
    };
    const timer = setTimeout(persist, 400);
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("beforeunload", persist);
    };
  }, [draftKey, form, content, brand, hero, actionLinks, ctaDraft, selectedProductIds, logoTouched]);
  useEffect(() => () => {
    if (!draftSaved.current) {
      try { writeSequenceDraft(draftKey, latestDraft.current); } catch { /* Existing draft remains. */ }
    }
  }, [draftKey]);
  const saveSequence = async (event) => {
    event.preventDefault();
    if (savePending.current) return;
    const step = Number(form.step);
    const gapDays = Number(form.gapDays);
    if (!Number.isInteger(step) || step < 1) return setSubmitError("Please enter a valid step greater than 0.");
    if (!Number.isInteger(gapDays) || gapDays < 0) return setSubmitError("Please enter valid gap days.");
    if (!form.variant.trim()) return setSubmitError("Variant is required.");
    if (form.businessType && isStepVariantUsed(step, form.variant)) return setSubmitError(`Step ${step}, Variant ${form.variant} already exists for ${form.businessType}. Choose a different variant.`);
    const businessTypeError = validateBusinessType(form.businessType);
    if (businessTypeError) return setSubmitError(businessTypeError);
    if (!form.subject.trim()) return setSubmitError("Email subject is required.");
    if (!content.trim()) return setSubmitError("Email content is required");
    if (form.status === "scheduled" && Number.isNaN(new Date(form.scheduledAt).getTime())) return setSubmitError("Scheduled date and time is required when status is scheduled");
    savePending.current = true;
    setSaving(true); setSubmitError("");
    try {
      const productCard = selectedProducts.map((product) => {
        const encodedProduct = btoa(unescape(encodeURIComponent(JSON.stringify({ id: String(product._id || product.id), name: product.name, description: product.description || "", url: product.url || "", image: product.image || "", brand: product.brand || "", type: product.type || "", material: product.material || "", stone: product.stone || "", occasion: product.occasion || "" })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        return `\n<!-- product-link:${product._id || product.id} -->\n[[HC_PRODUCT:${encodedProduct}]]\n`;
      }).join("");
      const payload = { step, gapDays, variant: form.variant.trim().toUpperCase(), businessType: form.businessType.trim(), subject: form.subject.trim(), content: `${content}${productCard}`, status: form.status, scheduledAt: form.status === "scheduled" ? new Date(form.scheduledAt).toISOString() : null, channel: "Email", brand: { logoUrl: brand || null, logoPosition: form.logoPosition }, heroImage: { url: hero || null, link: form.heroLink || null }, actionLinks: { whatsapp: { url: sequenceWhatsappUrl(form.whatsapp, form.subject) || null }, links: form.primaryCtas }, tracking: { enabled: true } };
      if (["active", "scheduled"].includes(payload.status)) {
        const { review } = await sequencesApi.preflight({ subject: payload.subject, content: payload.content,
          businessType: payload.businessType, ...(editSequence ? { sequenceId: editSequence._id || editSequence.id } : {}) });
        if (review.affected || review.unsupported.length) {
          setSubmitError(`Needs Review: ${review.affected} leads. ${Object.entries(review.missingCounts).map(([field, count]) => `${count} missing ${field}`).join("; ")}${review.unsupported.length ? ` Unsupported placeholders: ${review.unsupported.join(", ")}.` : ""} Fix these leads or use optional clauses. You can save as Draft.`);
          return;
        }
      }
      if (editSequence) await sequencesApi.updateMine(editSequence._id || editSequence.id, payload);
      else await sequencesApi.createMine(payload);
      draftSaved.current = true;
      clearSequenceDraft(draftKey);
      navigate(ROUTES.masterSequences);
    } catch (error) { setSubmitError(error.message || "Unable to save sequence."); } finally { savePending.current = false; setSaving(false); }
  };
  return (
    <section className="max-w-[1600px] mx-auto space-y-4 text-[#102a56] dark:text-slate-100">
      {restoredDraft && (
        <p className="px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 text-blue-800 dark:text-blue-200 text-xs font-semibold" role="status">
          Unsaved sequence draft restored in this tab.
        </p>
      )}
      {draftWarning && (
        <p className="px-4 py-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 text-xs font-semibold" role="alert">
          {draftWarning}
        </p>
      )}
      <div className="grid grid-cols-[1.2fr_0.9fr] max-[1200px]:grid-cols-1 gap-6 items-start">
        <form
          className="sequence-create-card space-y-5 p-6 max-[640px]:p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)]"
          onSubmit={saveSequence}
        >
          <header className="flex flex-wrap items-center gap-4 pb-5 border-b border-[#edf2f8] dark:border-[#1e354b]">
            <span className="grid place-items-center w-14 h-14 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
              <Mail size={28} />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="m-0 text-2xl font-extrabold tracking-[-0.5px] text-[#0d1f42] dark:text-white">
                {editSequence ? "Edit Email Sequence" : "Create New Email Sequence"}
              </h1>
              <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
                {editSequence ? "Update this sequence with the live sequence editor." : "Design engaging emails with the live sequence editor."}
              </p>
            </div>
            <div className="min-w-[170px] p-3 rounded-xl border border-[#e0e9f5] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#0b1929]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#6d82a3] dark:text-slate-400">Sequence setup</span>
                <b className="font-extrabold text-[#2563eb] dark:text-blue-400">{completedFields}/4 complete</b>
              </div>
              <i className="block w-full h-1.5 mt-2 rounded-full bg-[#e2ebf7] dark:bg-[#1e354b] overflow-hidden">
                <em className="block h-full rounded-full bg-[linear-gradient(90deg,#2563eb,#6344f5)] transition-all" style={{ width: `${completedFields * 25}%` }} />
              </i>
            </div>
          </header>
          <div className="grid grid-cols-2 max-[720px]:grid-cols-1 gap-4">
            <div className="flex flex-col gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                  <BriefcaseBusiness size={20} />
                </span>
                <span>
                  <b className="block text-xs font-extrabold text-[#102a56] dark:text-white">Business Type</b>
                  <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Choose the target audience first</small>
                </span>
              </div>
              <div className="relative" ref={businessTypeMenuRef}>
                <button
                  type="button"
                  className="w-full h-11 flex items-center justify-between gap-2 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-xs font-bold text-[#102a56] dark:text-slate-100 cursor-pointer"
                  aria-expanded={businessTypeMenuOpen}
                  onClick={() => setBusinessTypeMenuOpen((open) => !open)}
                >
                  <span>{form.businessType || "Choose type"}</span><ChevronDown size={16} />
                </button>
                {businessTypeMenuOpen && (
                  <div className="app-dropdown-menu absolute left-0 top-[calc(100%+6px)] z-40 w-full max-h-60 overflow-y-auto p-1.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-xl space-y-0.5" role="menu">
                    <button type="button" className={`w-full text-left px-3 py-2 rounded-lg border-0 text-xs cursor-pointer ${!form.businessType ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] font-bold" : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff]"}`} onClick={() => { update("businessType", ""); setBusinessTypeMenuOpen(false); }}>Choose type</button>
                    {availableBusinessTypes.map((type) => (
                      <button type="button" key={type} className={`w-full text-left px-3 py-2 rounded-lg border-0 text-xs cursor-pointer ${form.businessType === type ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] font-bold" : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff]"}`} onClick={() => { update("businessType", type); setBusinessTypeMenuOpen(false); }}>{type}</button>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[11px] text-[#6d82a3] dark:text-slate-400">
                Select the audience for this sequence
              </span>
            </div>
            <label className="flex flex-col gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                  <ListOrdered size={20} />
                </span>
                <span>
                  <b className="block text-xs font-extrabold text-[#102a56] dark:text-white">Step</b>
                  <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Sequence email order</small>
                </span>
              </div>
              <input
                className={CS_INPUT_CLASS}
                value={form.step}
                onChange={(event) => update("step", event.target.value)}
                type="number"
                min="1"
                placeholder="e.g. 1"
              />
              <span className="flex flex-wrap items-center gap-1.5">
                <b className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#6d82a3] mr-1">Quick Add</b>
                {[1, 2, 3, 4, 5, 6].map((step) => (
                  <button
                    className={`w-7 h-7 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      String(form.step) === String(step)
                        ? "border-transparent bg-[#2563eb] text-white"
                        : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 hover:bg-[#eff6ff]"
                    }`}
                    type="button"
                    key={step}
                    onClick={() => update("step", String(step))}
                  >
                    {step}
                  </button>
                ))}
              </span>
            </label>
            <label className={`flex flex-col gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] ${followUpFieldsLocked ? "opacity-65" : ""}`}>
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                  <CalendarDays size={20} />
                </span>
                <span>
                  <b className="block text-xs font-extrabold text-[#102a56] dark:text-white">Gap Days</b>
                  <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Days after previous email</small>
                </span>
              </div>
              <span className="flex items-center h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100"
                  value={form.gapDays}
                  onChange={(event) => update("gapDays", event.target.value)}
                  type="number"
                  min="0"
                  placeholder="e.g. 3"
                  disabled={followUpFieldsLocked}
                />
                <b className="text-xs font-bold text-[#6d82a3]">days</b>
              </span>
              <span className="flex flex-wrap items-center gap-1.5">
                <b className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#6d82a3] mr-1">Quick Add</b>
                {[0, 1, 3, 5, 7].map((day) => (
                  <button
                    className={`w-7 h-7 rounded-lg border text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                      String(form.gapDays) === String(day)
                        ? "border-transparent bg-[#2563eb] text-white"
                        : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 hover:bg-[#eff6ff]"
                    }`}
                    type="button"
                    key={day}
                    disabled={followUpFieldsLocked}
                    onClick={() => update("gapDays", String(day))}
                  >
                    {day}
                  </button>
                ))}
              </span>
            </label>
            <label className={`flex flex-col gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] ${followUpFieldsLocked ? "opacity-65" : ""}`}>
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                  <Tag size={20} />
                </span>
                <span>
                  <b className="block text-xs font-extrabold text-[#102a56] dark:text-white">Variant</b>
                  <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Email variation for A/B testing</small>
                </span>
              </div>
              <input
                className={`${CS_INPUT_CLASS} uppercase font-bold`}
                value={form.variant}
                onChange={(event) =>
                  update(
                    "variant",
                    event.target.value.slice(0, 1).toUpperCase(),
                  )
                }
                placeholder="e.g. A"
                maxLength="1"
                disabled={followUpFieldsLocked}
              />
              <span className="flex flex-wrap items-center gap-1.5">
                <b className="text-[10px] font-bold uppercase tracking-[0.5px] text-[#6d82a3] mr-1">Quick Add</b>
                {["A", "B", "C", "D", "E", "F"].filter((variant) => !unavailableVariants.has(variant)).map((variant) => (
                  <button
                    className={`w-7 h-7 rounded-lg border text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                      form.variant === variant
                        ? "border-transparent bg-[#2563eb] text-white"
                        : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 hover:bg-[#eff6ff]"
                    }`}
                    type="button"
                    key={variant}
                    disabled={followUpFieldsLocked}
                    onClick={() => update("variant", variant)}
                  >
                    {variant}
                  </button>
                ))}
              </span>
            </label>
          </div>
          <label className="flex flex-col gap-2.5 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
            <div className="flex items-center gap-3">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                <Mail size={20} />
              </span>
              <span>
                <b className="block text-xs font-extrabold text-[#102a56] dark:text-white">Email Subject</b>
                <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">Write an engaging subject line for this email.</small>
              </span>
            </div>
            <input
              className={CS_INPUT_CLASS}
              value={form.subject}
              onChange={(e) => update("subject", e.target.value)}
              placeholder="Write an engaging subject line..."
            />
          </label>
          <section className="p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-4">
            <header className="flex items-center gap-3">
              <span className="grid place-items-center w-11 h-11 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                <ImagePlus size={22} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Brand Identity</h3>
                <p className="m-0 mt-0.5 text-xs text-[#6d82a3] dark:text-slate-400">
                  Upload your logo or banner to maintain your brand identity.
                </p>
              </div>
            </header>
            <div className="grid grid-cols-[1.2fr_1fr] max-[720px]:grid-cols-1 gap-4 items-stretch">
              <label
                className={`relative flex flex-col items-center justify-center text-center p-5 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                  dragTarget === "brand"
                    ? "border-[#2563eb] bg-[#eff6ff] dark:bg-blue-500/15"
                    : "border-[#cbdcf3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] hover:border-[#2563eb]"
                }`}
                {...imageDropHandlers("brand")}
              >
                {brand ? (
                  <img
                    className="max-h-36 max-w-full object-contain"
                    src={brand}
                    alt="Brand upload preview"
                  />
                ) : (
                  <div className="space-y-1.5">
                    <span className="mx-auto grid place-items-center w-12 h-12 rounded-2xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                      <FileUp size={24} />
                    </span>
                    <h4 className="m-0 text-xs font-bold text-[#102a56] dark:text-white">Drag &amp; drop your file here</h4>
                    <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">or click to choose · JPG, PNG</p>
                    <span className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-300 text-xs font-bold">
                      <ImagePlus size={15} />
                      Choose File
                    </span>
                  </div>
                )}
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={upload("brand")}
                />
              </label>
              {imageErrors.brand && <p className="col-span-full text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{imageErrors.brand}</p>}
              <aside className="flex flex-col justify-between gap-3 p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030]">
                <div>
                  <h4 className="m-0 text-xs font-extrabold text-[#102a56] dark:text-white">Company Logo / Banner</h4>
                  <p className="m-0 mt-1 text-[11px] text-[#6d82a3] dark:text-slate-400">Recommended size:</p>
                  <p className="m-0 text-[11px] font-bold text-[#102a56] dark:text-slate-200">500 × 200 px or 800 × 300 px</p>
                </div>
                <div className="space-y-1.5" role="group" aria-labelledby="logo-position-label">
                  <span id="logo-position-label" className="block text-[11px] font-bold text-[#516b94] dark:text-slate-300">Logo Position</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]].map(([position, Icon]) => (
                      <button
                        key={position}
                        type="button"
                        className={`flex flex-col items-center gap-1 py-2 rounded-xl border text-[11px] font-bold capitalize cursor-pointer transition-colors ${
                          form.logoPosition === position
                            ? "border-[#2563eb] bg-[#eff6ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-300"
                            : "border-[#d6e2f3] dark:border-[#243d54] bg-[#fafcff] dark:bg-[#0b1929] text-[#5e7da9]"
                        }`}
                        aria-pressed={form.logoPosition === position}
                        onClick={() => update("logoPosition", position)}
                      >
                        <Icon size={16} /><span>{position}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer hover:bg-rose-100"
                  type="button"
                  onClick={() => { logoChoice.current = true; setLogoTouched(true); imageReadVersion.current.brand++; setBrand(""); }}
                >
                  <Trash2 size={15} />
                  Remove logo
                </button>
              </aside>
            </div>
          </section>
          <section
            className={`p-5 rounded-2xl border bg-[#fafcff] dark:bg-[#0b1929] space-y-4 ${dragTarget === "hero" ? "border-[#2563eb] bg-[#eff6ff]" : "border-[#e0e9f5] dark:border-[#1e354b]"}`}
            {...imageDropHandlers("hero")}
          >
            <header className="flex items-center gap-3">
              <span className="grid place-items-center w-11 h-11 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                <FileUp size={22} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Hero Image</h3>
                <p className="m-0 mt-0.5 text-xs text-[#6d82a3] dark:text-slate-400">Upload your image to use in this section.</p>
                <p className="m-0 mt-0.5 text-[11px] font-semibold text-[#516b94] dark:text-slate-400">
                  Recommended Size: 1200 × 400 px · Maximum file size: 2 MB
                </p>
              </div>
            </header>
            {hero ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030]">
                <img src={hero} alt="Hero preview" className="w-full max-h-60 object-cover block" />
                <div className="absolute top-3 right-3 flex gap-2">
                  <label className="grid place-items-center w-9 h-9 rounded-xl bg-white/90 dark:bg-[#0f2030]/90 border border-[#dce6f5] text-[#2563eb] cursor-pointer shadow" title="Replace image">
                    <ImagePlus size={17} />
                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={upload("hero")}
                    />
                  </label>
                  <button
                    className="grid place-items-center w-9 h-9 rounded-xl bg-white/90 dark:bg-[#0f2030]/90 border border-rose-200 text-rose-600 cursor-pointer shadow"
                    type="button"
                    title="Remove image"
                    onClick={() => setHero("")}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center text-center p-6 rounded-2xl border-2 border-dashed border-[#cbdcf3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] cursor-pointer hover:border-[#2563eb] transition-colors space-y-1.5">
                <span className="grid place-items-center w-12 h-12 rounded-2xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
                  <FileUp size={24} />
                </span>
                <h4 className="m-0 text-xs font-bold text-[#102a56] dark:text-white">Drag &amp; drop your file here</h4>
                <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">
                  or <span className="text-[#2563eb] font-bold">click to choose</span> · JPG, PNG, WebP
                </p>
                <input
                  hidden
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={upload("hero")}
                />
              </label>
            )}
            {imageErrors.hero && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{imageErrors.hero}</p>}
            <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300" htmlFor="sequence-hero-link">
              <span>Hero Link <small className="font-medium text-[#7285a5]">(optional)</small></span>
              <span className="flex items-center gap-2.5 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
                <Link2 size={17} aria-hidden="true" />
                <input
                  className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                  id="sequence-hero-link"
                  name="heroLink"
                  type="url"
                  placeholder="https://example.com"
                  value={form.heroLink}
                  onChange={(event) => update("heroLink", event.target.value)}
                  aria-describedby="hero-link-help"
                />
              </span>
              <small id="hero-link-help" className="font-normal text-[11px] text-[#6d82a3] dark:text-slate-400">Open this link when someone clicks the hero image.</small>
            </label>
          </section>
          <section
            className={`p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-4 ${
              editorFullscreen ? "fixed inset-4 z-[1300] flex flex-col bg-white dark:bg-[#0f2030] shadow-2xl" : ""
            }`}
          >
            <header className="flex items-center gap-3">
              <span className="grid place-items-center w-11 h-11 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
                <Mail size={22} />
              </span>
              <div>
                <h3 className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Email Content</h3>
                <p className="m-0 mt-0.5 text-xs text-[#6d82a3] dark:text-slate-400">Write and personalize your email content.</p>
              </div>
            </header>
            <div className="overflow-hidden rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] flex-1 flex flex-col">
              <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 border-b border-[#edf2f8] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940] text-[11px] font-bold text-[#516b94] dark:text-slate-300" aria-label="Editor settings">
                <label className="inline-flex items-center gap-1.5">Font
                  <select className="h-8 px-2 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0b1929] text-xs font-semibold text-[#102a56] dark:text-slate-100" aria-label="Font selection" defaultValue="" onChange={(event) => format("fontName", event.target.value)}>
                    <option value="" disabled>Select font</option>
                    {['Arial', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Courier New'].map((font) => <option key={font} value={font}>{font}</option>)}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5">Font size
                  <select className="h-8 px-2 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0b1929] text-xs font-semibold text-[#102a56] dark:text-slate-100" aria-label="Font size" defaultValue="" onChange={(event) => format("fontSize", event.target.value)}>
                    <option value="" disabled>Select size</option>
                    {[10, 13, 16, 18, 24, 32, 48].map((size, index) => <option key={size} value={index + 1}>{size} px</option>)}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5">Text colour
                  <input className="w-7 h-7 p-0.5 rounded border border-[#d6e2f3] bg-white cursor-pointer" type="color" aria-label="Text colour" defaultValue="#193a6b" onChange={(event) => format("foreColor", event.target.value)} />
                </label>
                <label className="inline-flex items-center gap-1.5">Text style
                  <select className="h-8 px-2 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0b1929] text-xs font-semibold text-[#102a56] dark:text-slate-100" aria-label="Text style" defaultValue="" onChange={(event) => formatBlock(event.target.value)}>
                    <option value="" disabled>Select style</option>
                    <option value="P">Paragraph</option>
                    <option value="H1">Heading 1</option>
                    <option value="H2">Heading 2</option>
                    <option value="H3">Heading 3</option>
                    <option value="BLOCKQUOTE">Quote</option>
                    <option value="PRE">Preformatted</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-1 px-4 py-2 border-b border-[#edf2f8] dark:border-[#1e354b] bg-white dark:bg-[#0f2030]">
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Bold" aria-label="Bold" onClick={() => format("bold")}>
                  <Bold size={16} />
                </button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Italic" aria-label="Italic" onClick={() => format("italic")}>
                  <Italic size={16} />
                </button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Underline" aria-label="Underline" onClick={() => format("underline")}>
                  <Underline size={16} />
                </button>
                <span className="w-px h-5 mx-1 bg-[#e2ebf7] dark:bg-[#1e354b]" />
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Align left" onClick={() => format("justifyLeft")}>
                  <AlignLeft size={16} />
                </button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Align center" onClick={() => format("justifyCenter")}>
                  <AlignCenter size={16} />
                </button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Align right" onClick={() => format("justifyRight")}>
                  <AlignRight size={16} />
                </button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="List" onClick={() => format("insertUnorderedList")}>
                  <List size={16} />
                </button>
                <span className="w-px h-5 mx-1 bg-[#e2ebf7] dark:bg-[#1e354b]" />
                <button className="h-7 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#2563eb] dark:text-blue-300 text-[11px] font-bold cursor-pointer hover:bg-[#eff6ff]" type="button" onClick={() => token("{{firstName}}")}>
                  First name
                </button>
                <button className="h-7 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#132940] text-[#2563eb] dark:text-blue-300 text-[11px] font-bold cursor-pointer hover:bg-[#eff6ff]" type="button" onClick={() => token("{{company}}")}>
                  Company name
                </button>
                <span className="ml-auto inline-flex items-center gap-1">
                  <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Undo" onClick={() => format("undo")}>
                    <RotateCcw size={15} />
                  </button>
                  <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Redo" onClick={() => format("redo")}>
                    <Redo2 size={15} />
                  </button>
                  <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-[#31527f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer" type="button" title="Full screen" onClick={() => setEditorFullscreen((value) => !value)}>
                    <Maximize2 size={15} />
                  </button>
                </span>
              </div>
              <div
                ref={editorRef}
                className="min-h-[220px] flex-1 p-4 text-[13px] leading-relaxed text-[#102a56] dark:text-slate-100 outline-none overflow-y-auto empty:before:content-[attr(data-placeholder)] empty:before:text-[#8ba1c0]"
                role="textbox"
                aria-label="Email content"
                aria-multiline="true"
                onMouseUp={rememberSelection}
                onKeyUp={rememberSelection}
                onBlur={rememberSelection}
                contentEditable
                onInput={(event) => setContent(event.currentTarget.innerHTML)}
                data-placeholder="Start typing your email here..."
              />
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6d82a3] dark:text-slate-400">
              <span className="font-bold">{characterCount} characters</span>
              <span>
                Tip: Use <strong>{"{{first_name}}"}</strong> or{" "}
                <strong>{"{{company_name}}"}</strong> for personalization.
              </span>
            </footer>
          </section>
          <div className="space-y-4">
            <section className="p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-4" aria-labelledby="primary-cta-title">
              <header className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0"><Link2 size={20} /></span>
                <div><h3 id="primary-cta-title" className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Primary CTA</h3><p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">Choose one or more action links for this email.</p></div>
              </header>
              <div className="p-4 rounded-xl border border-[#e0e9f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] space-y-3" onKeyDown={(event) => {
                if (event.key === "Enter" && event.target.tagName === "INPUT") { event.preventDefault(); addPrimaryCta(); }
              }}>
                <h4 className="m-0 text-xs font-extrabold text-[#102a56] dark:text-white">Add Primary CTA</h4>
                <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-3">
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">Button Text
                    <input className={CS_INPUT_CLASS} placeholder="e.g. View Collection" value={ctaDraft.name} onChange={(event) => { setCtaDraft((current) => ({ ...current, name: event.target.value })); setCtaError(""); }} />
                  </label>
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">Button URL
                    <input className={CS_INPUT_CLASS} inputMode="url" placeholder="https://example.com" value={ctaDraft.url} onChange={(event) => { setCtaDraft((current) => ({ ...current, url: event.target.value })); setCtaError(""); }} />
                  </label>
                </div>
                {ctaError && <p className="m-0 text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{ctaError}</p>}
                <button className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border-0 bg-[#2563eb] text-white text-xs font-bold cursor-pointer hover:bg-[#1d4ed8]" type="button" onClick={addPrimaryCta}><Plus size={15} />Add Primary CTA</button>
              </div>
              {actionLinks.length ? (
                <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-2">
                  {actionLinks.map((link) => {
                    const isSelected = form.primaryCtas.some((item) => item.url === link.url);
                    return (
                      <div key={link.url} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${isSelected ? "border-[#bfd6fb] dark:border-blue-500/40 bg-[#eff6ff] dark:bg-blue-500/15" : "border-[#e0e9f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030]"}`}>
                        <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                          <input className="w-4 h-4 accent-[#2563eb] shrink-0" type="checkbox" checked={isSelected} onChange={() => toggleCta(link)} />
                          <span className="min-w-0"><strong className="block text-xs font-bold text-[#102a56] dark:text-white truncate">{link.name}</strong><small className="block text-[11px] text-[#6d82a3] dark:text-slate-400 truncate" title={link.url}>{link.url}</small></span>
                        </label>
                        <button className="grid place-items-center w-7 h-7 rounded-lg border-0 bg-transparent text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0" type="button" title="Remove link" aria-label={`Remove ${link.name} link`} onClick={() => {
                          setActionLinks((current) => current.filter((item) => item.url !== link.url));
                          setForm((current) => ({ ...current, primaryCtas: current.primaryCtas.filter((item) => item.url !== link.url) }));
                        }}><Trash2 size={14} /></button>
                      </div>
                    );
                  })}
                </div>
              ) : <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">No action links added.</p>}
              <div className="pt-2 border-t border-[#e5edf7] dark:border-[#1e354b] space-y-2" aria-live="polite">
                <span className="block text-[11px] font-bold text-[#516b94] dark:text-slate-300">{form.primaryCtas.length} selected · No selection limit</span>
                <div className="flex flex-wrap gap-1.5">{form.primaryCtas.map((link) => <button className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-bold cursor-pointer" key={link.url} type="button" aria-label={`Remove ${link.name}`} onClick={() => toggleCta(link)}>{link.name}<Trash2 size={12} /></button>)}</div>
              </div>
            </section>
            <div className="grid grid-cols-3 max-[900px]:grid-cols-1 gap-4">
              <section className="p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-3" aria-labelledby="attachment-title">
                <header className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0"><Paperclip size={18} /></span>
                  <div>
                    <h3 id="attachment-title" className="m-0 text-xs font-extrabold text-[#102a56] dark:text-white">Attachment</h3>
                    <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">Add a file (optional).</p>
                  </div>
                </header>
                <div className="flex items-center gap-2 h-11 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030]">
                  <input ref={attachmentRef} id="sequence-attachment" hidden type="file" aria-label="Add attachment" onChange={(event) => setAttachmentName(event.target.files?.[0]?.name || "")} />
                  <label htmlFor="sequence-attachment" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] dark:text-blue-400 cursor-pointer shrink-0"><FileUp size={15} />Add attachment</label>
                  <span className="w-px h-5 bg-[#e2ebf7] dark:bg-[#243d54]" aria-hidden="true" />
                  <span className="flex-1 truncate text-[11px] text-[#6d82a3] dark:text-slate-400" title={attachmentName || "No file chosen"} aria-live="polite">{attachmentName || "No file chosen"}</span>
                  {attachmentName && (
                    <button type="button" className="border-0 bg-transparent text-rose-500 cursor-pointer" aria-label="Remove attachment" title="Remove attachment" onClick={() => {
                      attachmentRef.current.value = "";
                      setAttachmentName("");
                      attachmentRef.current.focus();
                    }}><Trash2 size={14} /></button>
                  )}
                </div>
                <small className="block text-[10px] text-[#6d82a3] dark:text-slate-400">After refreshing, select local attachment files again.</small>
              </section>
              <section className="p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-3" aria-labelledby="whatsapp-title">
                <header className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0"><FaWhatsapp size={19} /></span>
                  <div>
                    <h3 id="whatsapp-title" className="m-0 text-xs font-extrabold text-[#102a56] dark:text-white">WhatsApp Link</h3>
                    <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">Optional WhatsApp link.</p>
                  </div>
                </header>
                <div className="flex items-center gap-2 h-11 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9]">
                  <Link2 size={16} className="shrink-0" aria-hidden="true" />
                  <input className="w-full min-w-0 border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]" aria-labelledby="whatsapp-title" inputMode="url" value={form.whatsapp} onChange={(e) => update("whatsapp", e.target.value)} placeholder="https://wa.me/..." />
                </div>
              </section>
              <section className="p-4 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-3" aria-labelledby="product-card-title">
                <header className="flex items-center gap-2.5">
                  <span className="grid place-items-center w-9 h-9 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0"><ShoppingBag size={18} /></span>
                  <div>
                    <h3 id="product-card-title" className="m-0 text-xs font-extrabold text-[#102a56] dark:text-white">Product Card</h3>
                    <p className="m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">Optional product card.</p>
                  </div>
                </header>
                <div className="relative" ref={productMenuRef}>
                  <button type="button" className="w-full h-11 flex items-center justify-between gap-2 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-xs font-bold text-[#102a56] dark:text-slate-100 cursor-pointer" aria-labelledby="product-card-title" aria-expanded={productMenuOpen} onClick={() => setProductMenuOpen((open) => !open)}>
                    <span className="truncate">{selectedProducts.length ? `${selectedProducts.length} product${selectedProducts.length === 1 ? "" : "s"} selected` : "Select product cards"}</span>
                    <ChevronDown size={16} />
                  </button>
                  {productMenuOpen && (
                    <div className="app-dropdown-menu absolute left-0 top-[calc(100%+6px)] z-40 w-full max-h-56 overflow-y-auto p-1.5 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-xl space-y-0.5" role="menu">
                      <button type="button" className={`w-full text-left px-3 py-2 rounded-lg border-0 text-xs cursor-pointer ${!selectedProducts.length ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] font-bold" : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff]"}`} onClick={() => setSelectedProductIds([])}>Clear selected products</button>
                      {products.map((product) => {
                        const id = String(product._id || product.id);
                        const isSelected = selectedProductIds.includes(id);
                        return <button type="button" key={id} className={`w-full text-left px-3 py-2 rounded-lg border-0 text-xs cursor-pointer ${isSelected ? "bg-[#eff6ff] dark:bg-blue-500/20 text-[#1d4ed8] font-bold" : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff]"}`} onClick={() => toggleProduct(id)}>{isSelected ? "✓ " : ""}{product.name}</button>;
                      })}
                    </div>
                  )}
                </div>
              </section>
            </div>
            <section className="p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] space-y-4" aria-labelledby="delivery-title">
              <header className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0"><CalendarDays size={20} /></span>
                <div>
                  <h3 id="delivery-title" className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Delivery Status &amp; Scheduling</h3>
                  <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-400">Choose when this sequence can send.</p>
                </div>
              </header>
              <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-4">
                <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                  <span>Status</span>
                  <select className={CS_INPUT_CLASS} value={form.status} onChange={(e) => update("status", e.target.value)}>
                    <option value="draft">Draft</option>
                    <option value="active">Active — start sending</option>
                    <option value="paused">Paused</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </label>
                {form.status === "scheduled" && (
                  <label className="flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300">
                    <span>Schedule date &amp; time</span>
                    <input className={CS_INPUT_CLASS} type="datetime-local" value={form.scheduledAt} onChange={(e) => update("scheduledAt", e.target.value)} />
                  </label>
                )}
              </div>
            </section>
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#edf2f8] dark:border-[#1e354b]">
            <p className="mr-auto max-w-[460px] m-0 text-[11px] text-[#6d82a3] dark:text-slate-400">
              Optional phrase example: {"{{#if companyName}} at {{companyName}}{{/if}}"}. Use separately authored variants with subjects relevant to each audience.
            </p>
            <button
              type="button"
              className="h-11 px-5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer"
              onClick={() => navigate(ROUTES.masterSequences)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)] hover:brightness-105 disabled:opacity-60"
              disabled={saving}
            >
              <Save size={16} /> {saving ? "Saving…" : editSequence ? "Update Sequence" : "Save Sequence"}
            </button>
            {submitError && <p className="w-full m-0 text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{submitError}</p>}
          </footer>
        </form>
        <SequencePreviewCard form={form} brand={brand} hero={hero} heroHref={heroHref} content={content} selectedProducts={selectedProducts} />
      </div>
    </section>
  );
}
