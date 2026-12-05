import { useState } from "react";
import { Mail, Smartphone, Monitor, Signal, Wifi, BatteryMedium, ChevronLeft, Archive, Trash2, MoreVertical, Star, ShoppingBag, ArrowRight, CalendarDays, Globe2, Link2, Reply, ReplyAll, Forward, Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import LinkBrandIcon from "../../../components/LinkBrandIcon";
import { sequenceWhatsappUrl } from "../../../utils/sequenceWhatsapp";

export function SequencePreviewCard({ form, brand, hero, heroHref, content, selectedProducts = [], saved = false }) {
  const [preview, setPreview] = useState("mobile");
  const productDiscount = product => product.originalPrice > product.price ? Math.round((product.originalPrice - product.price) / product.originalPrice * 100) : 0;
  return (
    <aside
      className={`live-preview-card ${preview === "desktop" ? "desktop-mode" : ""} flex flex-col rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] overflow-hidden text-[#102a56] dark:text-slate-100`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940]">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">
            <Mail size={22} />
          </span>
          <div>
            <h3 className="m-0 text-base font-extrabold text-[#102a56] dark:text-white">{saved ? "Sequence Preview" : "Live Preview"}</h3>
            <p className="m-0 mt-0.5 text-xs text-[#6d82a3] dark:text-slate-400">See how your email will look on different devices.</p>
          </div>
        </div>
        <div className="inline-flex p-1 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0b1929]">
          <button
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-0 text-xs font-bold cursor-pointer transition-colors ${
              preview === "mobile"
                ? "bg-[#2563eb] text-white shadow-xs"
                : "bg-transparent text-[#5e7da9] dark:text-slate-400 hover:text-[#102a56]"
            }`}
            type="button"
            onClick={() => setPreview("mobile")}
          >
            <Smartphone size={14} /> Mobile
          </button>
          <button
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-0 text-xs font-bold cursor-pointer transition-colors ${
              preview === "desktop"
                ? "bg-[#2563eb] text-white shadow-xs"
                : "bg-transparent text-[#5e7da9] dark:text-slate-400 hover:text-[#102a56]"
            }`}
            type="button"
            onClick={() => setPreview("desktop")}
          >
            <Monitor size={15} /> Desktop
          </button>
        </div>
      </header>
      <div className="p-5 max-[640px]:p-3 bg-[#f3f7fd] dark:bg-[#0b1929] flex flex-col items-center gap-4">
        <div className={`w-full ${preview === "mobile" ? "max-w-[375px] rounded-[34px] border-[6px] border-[#102a56] dark:border-[#243d54] bg-white shadow-xl" : "max-w-full rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-white shadow-md"} overflow-hidden text-[#102a56]`}>
          <div className="flex flex-col">
            {preview === "desktop" && (
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#f1f5fe] border-b border-[#e2ebf7] text-xs font-bold text-[#516b94]">
                <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                  <i className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <i className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <i className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </span>
                <span className="inline-flex items-center gap-1.5"><Monitor size={13} />Email Preview</span>
                <span className="text-[11px] font-semibold">Desktop</span>
              </div>
            )}
            {preview === "mobile" && (
              <>
                <span className="block w-24 h-4 mx-auto mt-2 rounded-full bg-[#102a56]" />
                <div className="flex items-center justify-between px-5 py-1.5 text-[11px] font-bold text-[#102a56]">
                  <span>9:41</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Signal size={12} />
                    <Wifi size={12} />
                    <BatteryMedium size={15} />
                  </span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#edf2f8] text-[#5e7da9]">
              <div className="flex items-center gap-1">
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-current" type="button">
                  <ChevronLeft size={19} />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-current" type="button"><Archive size={16} /></button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-current" type="button"><Trash2 size={16} /></button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-current" type="button"><Mail size={16} /></button>
                <button className="grid place-items-center w-8 h-8 rounded-lg border-0 bg-transparent text-current" type="button"><MoreVertical size={16} /></button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#edf2f8]">
              <div className="flex items-center gap-2 min-w-0">
                <h4 className="m-0 text-sm font-extrabold text-[#102a56] truncate">{form.subject || "No subject"}</h4>
                <span className="px-2 py-0.5 rounded bg-[#eef4ff] text-[#2563eb] text-[10px] font-bold shrink-0">Inbox</span>
              </div>
              <Star size={17} className="text-[#8ba1c0] shrink-0" />
            </div>
            <div className="p-4 space-y-4 text-xs leading-relaxed text-[#2c4258]">
              {brand && (
                <div style={{ textAlign: form.logoPosition }}>
                  <img src={brand} alt="Company logo" className="inline-block max-h-14 max-w-full object-contain" />
                </div>
              )}
              {hero && (
                <div className="overflow-hidden rounded-xl">
                  {heroHref ? (
                    <a href={heroHref} target="_blank" rel="noopener noreferrer" aria-label="Open hero link">
                      <img src={hero} alt="Email banner" className="w-full max-h-56 object-cover block" />
                    </a>
                  ) : (
                    <img src={hero} alt="Email banner" className="w-full max-h-56 object-cover block" />
                  )}
                </div>
              )}
              <div className="prose prose-sm max-w-none break-words [&_a]:text-[#2563eb]" dangerouslySetInnerHTML={{ __html: content }} />
              {selectedProducts.length > 0 && (
                <div className="grid grid-cols-1 gap-3">
                  {selectedProducts.map((product) => (
                    <section className="overflow-hidden rounded-xl border border-[#e0e9f5] bg-[#fafcff]" aria-label={`Selected product card: ${product.name}`} key={String(product._id || product.id)}>
                      <div className="relative h-40 bg-white grid place-items-center overflow-hidden">
                        {productDiscount(product) > 0 && <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold">−{productDiscount(product)}%</span>}
                        {product.type && <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#eef4ff] text-[#2563eb] text-[10px] font-bold">{product.type}</span>}
                        {product.image ? <img src={product.image} alt={product.name || "Product"} className="w-full h-full object-contain" /> : <ShoppingBag size={40} className="text-[#8ba1c0]" />}
                      </div>
                      <div className="p-3 space-y-1.5">
                        <div className="flex flex-wrap gap-1">
                          {product.material && <span className="px-2 py-0.5 rounded bg-white border border-[#e0e9f5] text-[10px] font-semibold">{product.material}</span>}
                          {product.stone && <span className="px-2 py-0.5 rounded bg-white border border-[#e0e9f5] text-[10px] font-semibold">{product.stone}</span>}
                          {product.occasion && <span className="px-2 py-0.5 rounded bg-white border border-[#e0e9f5] text-[10px] font-semibold">{product.occasion}</span>}
                        </div>
                        <div><span className="text-xs font-extrabold text-[#102a56]">{product.brand || "Featured Collection"}</span></div>
                        {product.description && <p className="m-0 text-[11px] text-[#6d82a3] line-clamp-2">{product.description}</p>}
                        {product.url && <a className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563eb] no-underline" href={product.url} target="_blank" rel="noopener noreferrer">View Product <ArrowRight size={13} /></a>}
                      </div>
                    </section>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {form.whatsapp && (
                  <a className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold no-underline" href={sequenceWhatsappUrl(form.whatsapp, form.subject)} target="_blank" rel="noopener noreferrer" title="Chat on WhatsApp" aria-label="Chat on WhatsApp">
                    <span><FaWhatsapp size={18} /></span>
                    <span>Chat on WhatsApp</span>
                  </a>
                )}
                {form.primaryCtas.map((link) => {
                  let host = "";
                  try { host = new URL(link.url).hostname.replace(/^www\./, ""); } catch { /* Retain the generic link style for incomplete URLs. */ }
                  const isHost = domain => host === domain || host.endsWith(`.${domain}`);
                  const theme = isHost("instagram.com") ? "instagram" : isHost("whatsapp.com") || isHost("wa.me") ? "whatsapp" : isHost("facebook.com") ? "facebook" : isHost("linkedin.com") ? "linkedin" : isHost("youtube.com") || isHost("youtu.be") ? "youtube" : isHost("x.com") || isHost("twitter.com") ? "twitter" : "custom";
                  const label = theme === "instagram" && (!link.name || /^instagram$/i.test(link.name.trim())) ? "Follow on Instagram" : link.name || "Visit website";
                  const Icon = /shop|collection/i.test(link.name) ? ShoppingBag : /book|meeting/i.test(link.name) ? CalendarDays : /website/i.test(link.name) ? Globe2 : Link2;
                  return (
                    <a className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#f5f8fe] border border-[#dce6f5] text-[#17355f] text-xs font-bold no-underline" key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" title={label} aria-label={label}>
                      <span><LinkBrandIcon url={link.url} fallback={Icon} size={18} /></span>
                      <span>{label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 px-4 py-3 border-t border-[#edf2f8] bg-[#fafcff]">
              <button className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#dce6f5] bg-white text-[#516b94] text-[11px] font-bold" type="button">
                <Reply size={14} /> Reply
              </button>
              <button className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#dce6f5] bg-white text-[#516b94] text-[11px] font-bold" type="button">
                <ReplyAll size={14} /> Reply all
              </button>
              <button className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#dce6f5] bg-white text-[#516b94] text-[11px] font-bold" type="button">
                <Forward size={14} /> Forward
              </button>
            </div>
            {preview === "mobile" && (
              <span className="block w-28 h-1 mx-auto my-2.5 rounded-full bg-[#102a56]/25" />
            )}
          </div>
        </div>
        <div className="flex items-center gap-2.5 w-full px-4 py-2.5 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030]">
          <span className="grid place-items-center w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
            <Check size={14} />
          </span>
          <div className="text-xs">
            <strong className="block font-bold text-[#102a56] dark:text-white">{saved ? "Saved sequence preview" : "Live preview updates as you type"}</strong>
            <span className="block text-[11px] text-[#6d82a3] dark:text-slate-400">{saved ? "Preview of your saved email content." : "Your changes will be reflected instantly."}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
