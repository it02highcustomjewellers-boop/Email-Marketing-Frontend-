import { useEffect, useMemo, useRef, useState } from "react";
import { validatePublicUrl } from "../../../utils/validators";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  Eye,
  Gem,
  Grid2X2,
  ImagePlus,
  Layers3,
  Link2,
  List,
  Mail,
  MoreHorizontal,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  WandSparkles,
  X,
} from "lucide-react";
import { productLinksApi } from "../../../api/productLinks.api";
import { sequencesApi } from "../../../api/sequences.api";

const PL_INPUT_CLASS =
  "w-full min-w-0 h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0] outline-none focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-3 focus:ring-blue-500/15";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const discountFor = (product) => product.originalPrice > product.price ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

const emptyForm = { name: "", url: "", price: "", originalPrice: "", brand: "", description: "", type: "", material: "", stone: "", occasion: "", image: "" };

export function ProductLinksPage() {
  const [products, setProducts] = useState([]);
  const [url, setUrl] = useState("");
  const [fetching, setFetching] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [layout, setLayout] = useState("grid");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [sequenceOpen, setSequenceOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [imageIndex, setImageIndex] = useState(0);
  const [previewMode, setPreviewMode] = useState("desktop");
  const [notice, setNotice] = useState("");
  const uploadRef = useRef(null);
  const fromApi = (product) => ({ ...product, id: product._id || product.id });

  useEffect(() => {
    productLinksApi.list()
      .then(({ products }) => setProducts((products || []).map(fromApi)))
      .catch(() => showNotice("Could not load saved products. Please try again."));
  }, []);

  const filtered = useMemo(() => {
    const next = products.filter((product) => `${product.name} ${product.brand}`.toLowerCase().includes(query.toLowerCase()));
    return sort === "price" ? [...next].sort((a, b) => a.price - b.price) : [...next].reverse();
  }, [products, query, sort]);
  const pageSize = layout === "list" ? 6 : 4;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const displayed = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const showNotice = (message) => { setNotice(message); window.setTimeout(() => setNotice(""), 2800); };
  const fetchProduct = async () => {
    const urlError = validatePublicUrl(url, "product URL");
    if (urlError) return showNotice(urlError);
    setFetching(true);
    try {
      const { product } = await productLinksApi.fetch(url.trim());
      setProducts((items) => items.some((item) => item.id === (product._id || product.id)) ? items.map((item) => item.id === (product._id || product.id) ? fromApi(product) : item) : [fromApi(product), ...items]);
      setUrl(""); setPage(1); showNotice("Real product details fetched and saved successfully.");
    } catch (error) {
      const message = error.message || "Product details could not be fetched from this link.";
      showNotice(message);
      if (/blocked automated access|did not expose product details/i.test(message)) {
        setForm({ ...emptyForm, url: url.trim() });
        setFormError(message);
        setManualOpen(true);
      }
    } finally { setFetching(false); }
  };
  const saveManual = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.url.trim() || !form.price) { setFormError("Product name, URL and current price are required."); return; }
    const urlError = validatePublicUrl(form.url, "product URL");
    if (urlError) { setFormError(urlError); return; }
    const payload = { ...form, price: Number(form.price), originalPrice: Number(form.originalPrice || form.price), image: form.image?.startsWith("blob:") ? "" : form.image };
    try {
      const { product } = form.id ? await productLinksApi.update(form.id, payload) : await productLinksApi.create(payload);
      const savedProduct = fromApi(product);
      setProducts((items) => form.id ? items.map((item) => item.id === form.id ? savedProduct : item) : [savedProduct, ...items]);
      setForm(emptyForm); setFormError(""); setManualOpen(false); setPage(1); showNotice("Product saved successfully.");
    } catch (error) { setFormError(error.message || "Product could not be saved."); }
  };
  const removeProduct = async (id) => { try { await productLinksApi.remove(id); setProducts((items) => items.filter((product) => product.id !== id)); showNotice("Product removed."); } catch (error) { showNotice(error.message || "Product could not be removed."); } finally { setMenuId(null); } };
  const openPreview = (product) => { setSelected(product); setImageIndex(0); setPreviewMode("desktop"); setMenuId(null); };
  const openEdit = (product) => { setForm({ ...product, price: String(product.price), originalPrice: String(product.originalPrice || "") }); setManualOpen(true); setMenuId(null); setSelected(null); };
  const copyLink = async (product) => { try { await navigator.clipboard.writeText(product.url || ""); showNotice("Product link copied."); } catch { showNotice("Copy the product link from preview."); } setMenuId(null); };

  return (
    <section className="max-w-[1600px] mx-auto space-y-5 text-[#102a56] dark:text-slate-100">
      {notice && (
        <div className="fixed bottom-6 right-6 z-[1500] inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#0f2447] dark:bg-[#173558] text-white text-xs font-bold shadow-[0_14px_32px_rgba(15,36,74,0.28)]">
          <Check size={17} className="text-emerald-400" /> {notice}
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.6px] text-[#0d1f42] dark:text-white">Product Links</h1>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            Add product links, generate product cards and use them in your email sequences.
          </p>
        </div>
        <button
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f4f8ff] dark:hover:bg-[#132940] transition-colors"
          onClick={() => showNotice("Paste a product URL, review its card, then push it to an email sequence.")}
        >
          <CircleHelp size={18} className="text-[#2563eb] dark:text-blue-400" /> How it works?
        </button>
      </header>

      <section className="grid grid-cols-[1.35fr_1fr] max-[1050px]:grid-cols-1 gap-5 p-6 max-[640px]:p-4 rounded-2xl border border-[#dce6f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)]">
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl bg-[linear-gradient(135deg,#1789ff,#6545f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.2)]">
              <Link2 size={22} />
            </div>
            <div>
              <h2 className="m-0 text-lg font-extrabold text-[#0d1f42] dark:text-white">Add Product from Link</h2>
              <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">
                Paste any product URL and we'll fetch the details automatically.
              </p>
            </div>
          </div>
          <div className="flex max-[640px]:flex-col gap-2.5">
            <label className="flex items-center gap-2.5 flex-1 h-12 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] focus-within:ring-3 focus-within:ring-blue-500/15">
              <Link2 size={19} className="shrink-0" />
              <input
                className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && fetchProduct()}
                placeholder="Paste product link here..."
              />
            </label>
            <button
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap"
              onClick={fetchProduct}
              disabled={fetching}
            >
              {fetching ? "Loading..." : <><WandSparkles size={17} /> Fetch Product</>}
            </button>
          </div>
        </div>
        <aside className="flex flex-col justify-between gap-4 p-5 rounded-2xl border border-[#e0e9f5] dark:border-[#243d54] bg-[linear-gradient(135deg,#f6f9ff,#f3f0ff)] dark:bg-[linear-gradient(135deg,#12263a,#15233d)]">
          <div className="flex items-start gap-3">
            <div className="grid place-items-center w-10 h-10 shrink-0 rounded-xl bg-white dark:bg-[#0f2030] text-[#2563eb] dark:text-blue-400 shadow-sm">
              <PackagePlus size={20} />
            </div>
            <div>
              <h3 className="m-0 text-sm font-extrabold text-[#102a56] dark:text-white">Create Stunning Product Cards</h3>
              <p className="mt-1 mb-0 text-xs text-[#6d82a3] dark:text-slate-300 leading-relaxed">
                Fetch product details, customize if needed and use them directly in your email sequences.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-bold text-[#1d4ed8] dark:text-blue-300">
            <span className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#0f2030] border border-[#dce6f5] dark:border-[#243d54]"><b>⚡</b> Auto Fetch Details</span>
            <span className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#0f2030] border border-[#dce6f5] dark:border-[#243d54]"><b>✎</b> Edit &amp; Customize</span>
            <span className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-[#0f2030] border border-[#dce6f5] dark:border-[#243d54]"><b>➤</b> Use in Sequences</span>
          </div>
        </aside>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)]">
        <header className="flex flex-wrap items-center justify-between gap-4 p-5 border-b border-[#e5edf7] dark:border-[#1e354b]">
          <div className="flex items-center gap-3.5">
            <i className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400">
              <Box size={24} />
            </i>
            <div>
              <h2 className="m-0 text-lg font-extrabold text-[#0d1f42] dark:text-white">All Products</h2>
              <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">
                Manage your saved products and use them in email sequences.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 h-10 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb]">
              <Search size={17} />
              <input
                className="w-44 max-[640px]:w-full border-0 outline-none bg-transparent text-xs text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                value={query}
                onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                placeholder="Search products..."
              />
            </label>
            <label className="relative flex items-center h-10 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-xs font-bold text-[#17355f] dark:text-slate-200">
              <select
                className="appearance-none pr-6 bg-transparent border-0 outline-none text-current cursor-pointer"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest" className="bg-white dark:bg-[#0f2030]">Newest First</option>
                <option value="price" className="bg-white dark:bg-[#0f2030]">Price: Low to High</option>
              </select>
              <ChevronDown size={15} className="pointer-events-none -ml-4 text-[#5e7da9]" />
            </label>
            <button
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-sm hover:brightness-105 transition-all"
              onClick={() => { setForm(emptyForm); setFormError(""); setManualOpen(true); }}
            >
              <Plus size={17} /> Add Manually
            </button>
            <span className="inline-flex p-1 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#0b1929]">
              <button
                className={`grid place-items-center w-8 h-8 rounded-lg border-0 cursor-pointer transition-colors ${
                  layout === "grid"
                    ? "bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shadow-xs"
                    : "bg-transparent text-[#6d82a3] dark:text-slate-400"
                }`}
                onClick={() => setLayout("grid")}
                aria-label="Grid view"
              >
                <Grid2X2 size={17} />
              </button>
              <button
                className={`grid place-items-center w-8 h-8 rounded-lg border-0 cursor-pointer transition-colors ${
                  layout === "list"
                    ? "bg-white dark:bg-[#132940] text-[#2563eb] dark:text-blue-400 shadow-xs"
                    : "bg-transparent text-[#6d82a3] dark:text-slate-400"
                }`}
                onClick={() => setLayout("list")}
                aria-label="List view"
              >
                <List size={18} />
              </button>
            </span>
          </div>
        </header>
        <div className={`p-5 grid gap-4 ${layout === "list" ? "grid-cols-1" : "grid-cols-4 max-[1280px]:grid-cols-2 max-[640px]:grid-cols-1"}`}>
          {displayed.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              layout={layout}
              menuOpen={menuId === product.id}
              onMenu={() => setMenuId(menuId === product.id ? null : product.id)}
              onPreview={() => openPreview(product)}
              onEdit={() => openEdit(product)}
              onPush={() => { setSelected(product); setSequenceOpen(true); setMenuId(null); }}
              onCopy={() => copyLink(product)}
              onDelete={() => removeProduct(product.id)}
            />
          ))}
        </div>
        {!displayed.length && (
          <div className="py-12 px-5 text-center text-sm text-[#6d82a3] dark:text-slate-400">
            No products found. Add a product link to get started.
          </div>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} products
          </span>
          <div className="flex items-center gap-1.5">
            <button
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              ‹
            </button>
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                key={index}
                className={`min-w-8 h-8 px-2.5 rounded-lg border text-xs font-bold cursor-pointer ${
                  currentPage === index + 1
                    ? "border-transparent bg-[#2563eb] text-white"
                    : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200"
                }`}
                onClick={() => setPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
            >
              ›
            </button>
          </div>
        </footer>
      </section>

      {manualOpen && <ManualModal form={form} setForm={setForm} formError={formError} onClose={() => { setManualOpen(false); setForm(emptyForm); setFormError(""); }} onSave={saveManual} uploadRef={uploadRef} />}
      {selected && !sequenceOpen && <PreviewModal product={selected} imageIndex={imageIndex} setImageIndex={setImageIndex} previewMode={previewMode} setPreviewMode={setPreviewMode} onClose={() => setSelected(null)} onEdit={() => openEdit(selected)} onPush={() => setSequenceOpen(true)} />}
      {sequenceOpen && selected && <SequenceModal product={selected} onClose={() => { setSequenceOpen(false); setSelected(null); }} onDone={() => { setSequenceOpen(false); setSelected(null); showNotice("Product added to sequence successfully."); }} />}
    </section>
  );
}

function ProductCard({ product, layout, menuOpen, onMenu, onPreview, onEdit, onPush, onCopy, onDelete }) {
  const isList = layout === "list";
  return (
    <article
      className={`group relative flex ${isList ? "flex-row items-center max-[640px]:flex-col max-[640px]:items-stretch" : "flex-col"} overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0b1929] shadow-xs hover:shadow-[0_12px_28px_rgba(20,51,91,0.1)] hover:border-[#b7cde8] dark:hover:border-[#375978] transition-all`}
    >
      <div className={`relative ${isList ? "w-32 h-28 max-[640px]:w-full max-[640px]:h-48 shrink-0" : "h-52 w-full"} bg-[#f5f8fe] dark:bg-[#132940] overflow-hidden`}>
        {product.image ? (
          <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />
        ) : (
          <div className="w-full h-full grid place-content-center justify-items-center gap-1.5 text-[#8ba1c0] dark:text-slate-500 text-xs">
            <Box size={32} />
            <span>No product image</span>
          </div>
        )}
        <input type="checkbox" className="absolute top-3 left-3 w-4 h-4 accent-[#2563eb] rounded cursor-pointer" aria-label={`Select ${product.name}`} />
        <button
          className="absolute top-2.5 right-2.5 grid place-items-center w-8 h-8 rounded-lg bg-white/90 dark:bg-[#0f2030]/90 border border-[#dce6f5] dark:border-[#243d54] text-[#17355f] dark:text-slate-200 cursor-pointer shadow-xs"
          onClick={onMenu}
        >
          <MoreHorizontal size={18} />
        </button>
        {menuOpen && (
          <div className="absolute top-12 right-2.5 z-30 w-48 p-1.5 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-xl space-y-0.5 text-xs font-semibold">
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-0 bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer text-left" onClick={onPreview}><Eye size={15} /> Preview</button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-0 bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer text-left" onClick={onEdit}><Pencil size={15} /> Edit Product</button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-0 bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#132940] cursor-pointer text-left" onClick={onCopy}><Copy size={15} /> Copy Product Link</button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-0 bg-transparent text-[#2563eb] dark:text-blue-400 hover:bg-[#eff6ff] dark:hover:bg-blue-500/15 cursor-pointer text-left" onClick={onPush}><Send size={15} /> Push to Sequence</button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border-0 bg-transparent text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer text-left" onClick={onDelete}><Trash2 size={15} /> Delete Product</button>
          </div>
        )}
      </div>
      <div className="flex-1 p-4 space-y-1.5 min-w-0">
        <h3 className="m-0 text-sm font-bold text-[#102a56] dark:text-white truncate" title={product.name}>{product.name}</h3>
        <p className="m-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#6d82a3] dark:text-slate-400">
          <Gem size={15} className="text-[#2563eb] dark:text-blue-400 shrink-0" /> {product.brand}
        </p>
      </div>
      <footer className={`flex items-center gap-2 p-3 ${isList ? "border-l max-[640px]:border-l-0 max-[640px]:border-t" : "border-t"} border-[#edf2f8] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0f2030]`}>
        <button className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#193552] transition-colors" onClick={onPreview}>
          <Eye size={15} /> Preview
        </button>
        <button className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer hover:brightness-105 transition-all" onClick={onPush}>
          <Send size={15} /> Push to Sequence
        </button>
        <button className="grid place-items-center w-9 h-9 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer" onClick={onMenu} aria-label="More actions">
          <MoreHorizontal size={17} />
        </button>
      </footer>
    </article>
  );
}

function ManualModal({ form, setForm, formError, onClose, onSave, uploadRef }) {
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  return (
    <Modal className="w-[min(780px,100%)]" onClose={onClose} title={form.id ? "Edit Product" : "Add Product Manually"} subtitle="Enter the details you want to use in your product card.">
      <form onSubmit={onSave} className="p-6 max-[640px]:p-4 space-y-5 overflow-y-auto">
        <div className="grid grid-cols-2 max-[640px]:grid-cols-1 gap-4">
          <Field label="Product Name *"><input className={PL_INPUT_CLASS} value={form.name} onChange={set("name")} required /></Field>
          <Field label="Product URL *"><input className={PL_INPUT_CLASS} type="url" value={form.url} onChange={set("url")} required /></Field>
          <Field label="Current Price *"><input className={PL_INPUT_CLASS} type="number" value={form.price} onChange={set("price")} required /></Field>
          <Field label="Original Price"><input className={PL_INPUT_CLASS} type="number" value={form.originalPrice} onChange={set("originalPrice")} /></Field>
          <Field label="Brand / Store"><input className={PL_INPUT_CLASS} value={form.brand} onChange={set("brand")} /></Field>
          <Field label="Product Type"><input className={PL_INPUT_CLASS} value={form.type} onChange={set("type")} /></Field>
          <Field label="Material"><input className={PL_INPUT_CLASS} value={form.material} onChange={set("material")} /></Field>
          <Field label="Main Stone"><input className={PL_INPUT_CLASS} value={form.stone} onChange={set("stone")} /></Field>
          <Field label="Occasion"><input className={PL_INPUT_CLASS} value={form.occasion} onChange={set("occasion")} /></Field>
          <Field label="Product Image Upload">
            <button
              type="button"
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#b7cde8] dark:border-[#243d54] bg-[#f8fbff] dark:bg-[#0b1929] text-xs font-bold text-[#2563eb] dark:text-blue-400 cursor-pointer hover:bg-[#eff6ff]"
              onClick={() => uploadRef.current?.click()}
            >
              <ImagePlus size={17} /> Choose image
            </button>
            <input ref={uploadRef} hidden type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) setForm((current) => ({ ...current, image: URL.createObjectURL(file) })); }} />
          </Field>
          <Field label="Description" wide>
            <textarea
              className="w-full min-w-0 p-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[13px] text-[#102a56] dark:text-slate-100 outline-none resize-y focus:border-[#2563eb] focus:ring-3 focus:ring-blue-500/15"
              value={form.description}
              onChange={set("description")}
              rows="3"
            />
          </Field>
        </div>
        {formError && <p className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">{formError}</p>}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-[#e5edf7] dark:border-[#1e354b]">
          <button type="button" className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer" onClick={onClose}>Cancel</button>
          <button className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer" type="submit">
            <Check size={17} /> {form.id ? "Save Changes" : "Save Product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PreviewModal({ product, imageIndex, setImageIndex, previewMode, setPreviewMode, onClose, onEdit, onPush }) {
  const images = [...new Set([product.image, ...(product.images || [])].filter(Boolean))];
  const discount = discountFor(product);
  const image = images[imageIndex] || "";
  return (
    <Modal className="w-[min(1080px,100%)]" onClose={onClose} title="Product Preview" subtitle="Review product details and see how it will look in your email sequence." icon={<Eye />}>
      <div className="grid grid-cols-2 max-[900px]:grid-cols-1 gap-6 p-6 max-[640px]:p-4 overflow-y-auto">
        <section className="space-y-4">
          <div className="relative h-72 rounded-2xl overflow-hidden bg-[#f5f8fe] dark:bg-[#0b1929] border border-[#e0e9f5] dark:border-[#1e354b]">
            <img src={image} alt={product.name} className="w-full h-full object-contain" />
            {images.length > 1 && (
              <>
                <button className="absolute left-3 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full bg-white/90 dark:bg-[#0f2030]/90 border border-[#dce6f5] shadow cursor-pointer" onClick={() => setImageIndex((imageIndex + images.length - 1) % images.length)}><ArrowLeft size={16} /></button>
                <button className="absolute right-3 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full bg-white/90 dark:bg-[#0f2030]/90 border border-[#dce6f5] shadow cursor-pointer" onClick={() => setImageIndex((imageIndex + 1) % images.length)}><ArrowRight size={16} /></button>
              </>
            )}
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[11px] font-bold">{images.length ? imageIndex + 1 : 0} / {images.length}</span>
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((item, index) => (
                <button
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 p-0 cursor-pointer shrink-0 ${index === imageIndex ? "border-[#2563eb]" : "border-transparent opacity-70"}`}
                  onClick={() => setImageIndex(index)}
                  key={item}
                >
                  <img src={item} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <h2 className="m-0 text-xl font-extrabold text-[#102a56] dark:text-white">{product.name}</h2>
          <p className="m-0 text-xs text-[#6d82a3] dark:text-slate-300 leading-relaxed">{product.description}</p>
          <div className="flex items-center gap-3">
            <strong className="text-2xl font-extrabold text-[#102a56] dark:text-white">{money(product.price)}</strong>
            {product.originalPrice > product.price && <del className="text-sm text-[#8ba1c0]">{money(product.originalPrice)}</del>}
            {discount > 0 && <em className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs not-italic font-bold">{discount}% OFF</em>}
          </div>
          <div className="grid grid-cols-2 max-[520px]:grid-cols-1 gap-2.5">
            <Meta icon={<Gem size={15} />} label="Brand / Store" value={product.brand} />
            <Meta icon={<Tag size={15} />} label="Product Type" value={product.type} />
            <Meta icon={<Layers3 size={15} />} label="Material" value={product.material} />
            <Meta icon={<Gem size={15} />} label="Main Stone" value={product.stone} />
            <Meta icon={<Sparkles size={15} />} label="Occasion" value={product.occasion} />
            <Meta icon={<Link2 size={15} />} label="Product Link" value={product.url || "https://your-store.com/product"} link />
          </div>
        </section>
        <section className="flex flex-col rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#0b1929] overflow-hidden">
          <header className="flex items-center justify-between gap-3 p-4 border-b border-[#e5edf7] dark:border-[#1e354b] bg-white dark:bg-[#0f2030]">
            <div>
              <h3 className="m-0 flex items-center gap-2 text-sm font-bold text-[#102a56] dark:text-white"><Mail size={16} className="text-[#2563eb]" /> Email Card Preview</h3>
              <p className="m-0 mt-0.5 text-[11px] text-[#6d82a3] dark:text-slate-400">This is how the product will appear in your email sequence.</p>
            </div>
            <span className="inline-flex p-1 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#0b1929]">
              <button className={`px-3 py-1 rounded-lg border-0 text-xs font-bold cursor-pointer ${previewMode === "desktop" ? "bg-white dark:bg-[#132940] text-[#2563eb] shadow-xs" : "bg-transparent text-[#6d82a3]"}`} onClick={() => setPreviewMode("desktop")}>Desktop</button>
              <button className={`px-3 py-1 rounded-lg border-0 text-xs font-bold cursor-pointer ${previewMode === "mobile" ? "bg-white dark:bg-[#132940] text-[#2563eb] shadow-xs" : "bg-transparent text-[#6d82a3]"}`} onClick={() => setPreviewMode("mobile")}>Mobile</button>
            </span>
          </header>
          <div className="flex-1 p-4 grid place-items-center overflow-y-auto">
            <EmailCard product={product} image={image} mobile={previewMode === "mobile"} />
          </div>
        </section>
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
        <button className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer" onClick={onEdit}><Pencil size={16} /> Edit Details</button>
        <span className="flex items-center gap-2.5">
          <button className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer" onClick={onPush}><Send size={16} /> Push to Sequence</button>
          <button className="h-10 px-4 rounded-xl border-0 bg-[#102a56] text-white text-xs font-bold cursor-pointer" onClick={onClose}>Close</button>
        </span>
      </footer>
    </Modal>
  );
}

function EmailCard({ product, image, mobile }) {
  const discount = discountFor(product);
  return (
    <div className={mobile ? "w-[320px] max-w-full" : "w-full max-w-[460px]"}>
      <article className="overflow-hidden rounded-2xl border border-[#e0e9f5] bg-white text-[#102a56] shadow-sm text-center p-5 space-y-3">
        <div className="relative h-52 rounded-xl overflow-hidden bg-[#f5f8fe]">
          <img src={image} alt="" className="w-full h-full object-contain" />
          {discount > 0 && <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">{discount}% OFF</span>}
        </div>
        <h2 className="m-0 text-base font-extrabold">{product.name}</h2>
        <p className="m-0 text-xs text-[#6d82a3] line-clamp-3">{product.description}</p>
        <div className="flex items-center justify-center gap-2">
          <strong className="text-lg font-extrabold">{money(product.price)}</strong>
          {product.originalPrice > product.price && <del className="text-xs text-[#8ba1c0]">{money(product.originalPrice)}</del>}
        </div>
        {discount > 0 && <em className="block text-xs not-italic font-bold text-emerald-600">You Save {money(product.originalPrice - product.price)} ({discount}%)</em>}
        <hr className="border-0 h-px bg-[#edf2f8]" />
        <h3 className="m-0 inline-flex items-center gap-1.5 text-xs font-bold text-[#102a56]"><Gem size={14} className="text-[#2563eb]" /> {product.brand}</h3>
        <small className="block text-[10px] tracking-[1.4px] text-[#8ba1c0] font-bold">FINE JEWELLERY, LASTING MEMORIES</small>
        <button className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border-0 bg-[#102a56] text-white text-xs font-bold">View Product <ArrowRight size={15} /></button>
        <footer className="grid grid-cols-3 gap-2 pt-3 border-t border-[#edf2f8] text-[10px] text-[#5e7da9]">
          <span className="flex flex-col items-center gap-1"><ShieldCheck size={16} className="text-[#2563eb]" /> <b>100% Genuine<small className="block font-normal">Certified Products</small></b></span>
          <span className="flex flex-col items-center gap-1"><Truck size={16} className="text-[#2563eb]" /> <b>Free Shipping<small className="block font-normal">Across India</small></b></span>
          <span className="flex flex-col items-center gap-1"><Gem size={16} className="text-[#2563eb]" /> <b>Easy Returns<small className="block font-normal">Hassle Free</small></b></span>
        </footer>
      </article>
    </div>
  );
}

function SequenceModal({ product, onClose, onDone }) {
  const [sequences, setSequences] = useState([]);
  const [sequenceId, setSequenceId] = useState("");
  const [placement, setPlacement] = useState("after-content");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selected = sequences.find((sequence) => String(sequence._id) === sequenceId);

  useEffect(() => {
    sequencesApi.listMine("?limit=100")
      .then((response) => setSequences(response.data || []))
      .catch((requestError) => setError(requestError.message || "Sequences could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  const push = async () => {
    if (!sequenceId) { setError("Select a sequence first."); return; }
    setSaving(true); setError("");
    try {
      await productLinksApi.pushToSequence(product.id, { sequenceId, placement });
      onDone();
    } catch (requestError) { setError(requestError.message || "Product could not be added to this sequence."); }
    finally { setSaving(false); }
  };

  return (
    <Modal className="w-[min(520px,100%)]" onClose={onClose} title="Push Product to Sequence" subtitle="Choose where you want to use this product.">
      <div className="p-6 space-y-4">
        <Field label="Select Sequence">
          <select className={PL_INPUT_CLASS} value={sequenceId} disabled={loading} onChange={(event) => setSequenceId(event.target.value)}>
            <option value="">{loading ? "Loading sequences..." : "Choose sequence"}</option>
            {sequences.map((sequence) => <option key={sequence._id} value={sequence._id}>{`${sequence.businessType || "Email sequence"} · Step ${sequence.step} · ${sequence.subject}`}</option>)}
          </select>
        </Field>
        <Field label="Selected Step"><input className={PL_INPUT_CLASS} value={selected ? `Step ${selected.step}` : "Choose a sequence first"} disabled /></Field>
        <Field label="Product Placement">
          <select className={PL_INPUT_CLASS} value={placement} onChange={(event) => setPlacement(event.target.value)}>
            <option value="after-content">After Email Content</option>
            <option value="before-content">Before Email Content</option>
          </select>
        </Field>
        {!loading && !sequences.length && <p className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">No personal sequences found. Create a sequence first.</p>}
        {error && <p className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">{error}</p>}
      </div>
      <div className="flex justify-end gap-2.5 px-6 py-4 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
        <button className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer" onClick={onClose}>Cancel</button>
        <button className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer disabled:opacity-60" disabled={loading || saving || !sequences.length} onClick={push}>
          <Send size={16} /> {saving ? "Adding..." : "Add to Sequence"}
        </button>
      </div>
    </Modal>
  );
}

function Modal({ children, title, subtitle, icon, onClose, className = "" }) {
  return (
    <div className="fixed inset-0 z-[1200] grid place-items-center p-4 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px]" role="dialog" aria-modal="true">
      <div className={`max-h-[92vh] flex flex-col overflow-hidden rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-2xl ${className}`}>
        <header className="flex items-center gap-3.5 px-6 py-4 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940]">
          {icon && <i className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/20 text-[#2563eb] dark:text-blue-400 shrink-0">{icon}</i>}
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-extrabold text-[#102a56] dark:text-white">{title}</h2>
            <p className="mt-0.5 mb-0 text-xs text-[#6d82a3] dark:text-slate-400">{subtitle}</p>
          </div>
          <button className="grid place-items-center w-9 h-9 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-300 cursor-pointer" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </header>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children, wide = false }) {
  return (
    <label className={`flex flex-col gap-1.5 text-xs font-bold text-[#31527f] dark:text-slate-300 ${wide ? "col-span-full" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Meta({ icon, label, value, link }) {
  return (
    <div className="flex items-start gap-2.5 p-2.5 rounded-xl border border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs">
      <i className="text-[#2563eb] dark:text-blue-400 mt-0.5 shrink-0">{icon}</i>
      <div className="min-w-0">
        <span className="block text-[10px] font-semibold text-[#6d82a3] dark:text-slate-400">{label}</span>
        {link ? (
          <a className="block truncate text-[#2563eb] dark:text-blue-400 font-semibold no-underline hover:underline" href={value} target="_blank" rel="noreferrer">{value}</a>
        ) : (
          <b className="block truncate font-bold text-[#102a56] dark:text-slate-100">{value || "—"}</b>
        )}
      </div>
    </div>
  );
}
