import { useEffect, useId, useRef, useState } from "react";
import {
  Mail,
  Phone,
  Plus,
  Trash2,
  Pencil,
  Star,
  X,
  ChevronDown,
  Check,
} from "lucide-react";
import {
  emailTypes,
  phoneTypes,
  countryCodes,
  validateContact,
  normalizePrimary,
} from "./contact-method-utils";
import UniversalDropdown from "../../components/UniversalDropdown";

const CONTACT_TYPE_BADGE_CLASSES = {
  primary:
    "bg-[#dfe7ff] dark:bg-blue-600/25 text-[#2563eb] dark:text-[#93c5fd]",
  work: "bg-[#def8ed] dark:bg-emerald-600/25 text-[#059669] dark:text-[#34d399]",
  whatsapp:
    "bg-[#def8ed] dark:bg-emerald-600/25 text-[#059669] dark:text-[#34d399]",
  personal:
    "bg-[#fff0dc] dark:bg-amber-600/25 text-[#d97706] dark:text-[#fcd34d]",
  office:
    "bg-[#fff0dc] dark:bg-amber-600/25 text-[#d97706] dark:text-[#fcd34d]",
  mobile:
    "bg-[#ece7ff] dark:bg-purple-600/25 text-[#7c3aed] dark:text-[#c084fc]",
  home: "bg-[#e0f2fe] dark:bg-sky-600/25 text-[#0284c7] dark:text-[#7dd3fc]",
  default: "bg-[#f1f5f9] dark:bg-[#1e293b] text-[#64748b] dark:text-[#94a3b8]",
};

export default function RepeatableContactFields({
  fields,
  methods,
  onChange,
  onFieldChange,
  onDraftChange,
}) {
  const [active, setActive] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");

  /* Inline email field state */
  const [inlineEmail, setInlineEmail] = useState("");
  const [inlineEmailType, setInlineEmailType] = useState("Work");
  const [inlineEmailError, setInlineEmailError] = useState("");
  const [editingEmailId, setEditingEmailId] = useState(null);

  /* Inline phone field state */
  const [inlineDial, setInlineDial] = useState("+91");
  const [inlinePhone, setInlinePhone] = useState("");
  const [inlinePhoneType, setInlinePhoneType] = useState("Mobile");
  const [inlinePhoneError, setInlinePhoneError] = useState("");
  const [editingPhoneId, setEditingPhoneId] = useState(null);

  const dialog = useRef(null);
  const valueInput = useRef(null);
  const uid = useId();

  useEffect(() => {
    if (active && draft) valueInput.current?.focus();
  }, [active, draft]);

  useEffect(() => {
    const el = dialog.current;
    if (active && !el.open) el.showModal();
    else if (!active && el.open) el.close();
  }, [active]);

  const kind = draft
    ? active || (fields.includes("Email") ? "emails" : "phones")
    : null;
  const original = kind
    ? methods[kind].find((row) => row.id === draft?.id)
    : null;
  const _dirty =
    Boolean(inlineEmail.trim()) ||
    Boolean(editingEmailId) ||
    Boolean(inlinePhone.trim()) ||
    Boolean(editingPhoneId) ||
    (Boolean(draft) &&
      Boolean(draft.value.trim() || original) &&
      ["value", "type", "dial", "primary"].some(
        (key) => draft[key] !== original?.[key],
      ));

  useEffect(() => {
    onDraftChange?.((current) => ({
      ...current,
      emails: Boolean(
        inlineEmail.trim() ||
          editingEmailId ||
          (active === "emails" && draft?.value.trim()),
      ),
      phones: Boolean(
        inlinePhone.trim() ||
          editingPhoneId ||
          (active === "phones" && draft?.value.trim()),
      ),
    }));
  }, [
    inlineEmail,
    editingEmailId,
    inlinePhone,
    editingPhoneId,
    draft,
    active,
    onDraftChange,
  ]);

  const rowsFor = (k) =>
    normalizePrimary(methods[k].filter((row) => row.value.trim()));

  const update = (k, rows) => {
    const normalized = normalizePrimary(rows);
    onChange({ ...methods, [k]: normalized });
    const primary = normalized.find((row) => row.primary);
    onFieldChange(
      k === "emails" ? "Email" : "Contact",
      k === "emails"
        ? primary?.value || ""
        : primary
          ? primary.dial + " " + primary.value
          : "",
    );
  };

  /* Inline Add / Update handlers */
  const addOrUpdateInlineEmail = (e) => {
    e?.preventDefault();
    const val = inlineEmail.trim();
    if (!val) {
      setInlineEmailError("Enter an email address.");
      return;
    }
    const rows = rowsFor("emails");
    const item = {
      id: editingEmailId || crypto.randomUUID(),
      value: val,
      type: inlineEmailType,
      dial: "+91",
      primary: editingEmailId
        ? rows.find((r) => r.id === editingEmailId)?.primary ?? false
        : !rows.length,
    };
    const err = validateContact(item, rows, true);
    if (err) {
      setInlineEmailError(err);
      return;
    }
    const next = editingEmailId
      ? rows.map((r) => (r.id === editingEmailId ? item : r))
      : [...rows, item];
    update("emails", next);
    setInlineEmail("");
    setInlineEmailError("");
    setEditingEmailId(null);
  };

  const addOrUpdateInlinePhone = (e) => {
    e?.preventDefault();
    const val = inlinePhone.trim();
    if (!val) {
      setInlinePhoneError("Enter a phone number.");
      return;
    }
    const rows = rowsFor("phones");
    const item = {
      id: editingPhoneId || crypto.randomUUID(),
      value: val,
      type: inlinePhoneType,
      dial: inlineDial,
      primary: editingPhoneId
        ? rows.find((r) => r.id === editingPhoneId)?.primary ?? false
        : !rows.length,
    };
    const err = validateContact(item, rows, false);
    if (err) {
      setInlinePhoneError(err);
      return;
    }
    const next = editingPhoneId
      ? rows.map((r) => (r.id === editingPhoneId ? item : r))
      : [...rows, item];
    update("phones", next);
    setInlinePhone("");
    setInlinePhoneError("");
    setEditingPhoneId(null);
  };

  const startInlineEdit = (k, row) => {
    if (k === "emails") {
      setEditingEmailId(row.id);
      setInlineEmail(row.value);
      setInlineEmailType(row.type);
      setInlineEmailError("");
    } else {
      setEditingPhoneId(row.id);
      setInlinePhone(row.value);
      setInlineDial(row.dial || "+91");
      setInlinePhoneType(row.type);
      setInlinePhoneError("");
    }
  };

  const cancelInlineEdit = (k) => {
    if (k === "emails") {
      setEditingEmailId(null);
      setInlineEmail("");
      setInlineEmailError("");
    } else {
      setEditingPhoneId(null);
      setInlinePhone("");
      setInlinePhoneError("");
    }
  };

  /* Modal Edit Handler (for View All dialog) */
  const edit = (k, row) => {
    setActive(k);
    setError("");
    setDraft(
      row
        ? { ...row }
        : {
            id: crypto.randomUUID(),
            value: "",
            type: k === "emails" ? "Work" : "Mobile",
            dial: "+91",
            primary: !rowsFor(k).length,
          },
    );
  };

  const remove = (k, id) => {
    if (editingEmailId === id) cancelInlineEdit("emails");
    if (editingPhoneId === id) cancelInlineEdit("phones");
    update(
      k,
      rowsFor(k).filter((row) => row.id !== id),
    );
    if (draft?.id === id) {
      setDraft(null);
      setError("");
    }
  };

  const markPrimary = (k, id) =>
    update(
      k,
      rowsFor(k).map((row) => ({ ...row, primary: row.id === id })),
    );

  const saveDraft = () => {
    const rows = rowsFor(active),
      isEmailActive = active === "emails";
    const message = validateContact(draft, rows, isEmailActive);
    if (message) {
      setError(message);
      return;
    }
    let next = rows.some((row) => row.id === draft.id)
      ? rows.map((row) =>
          row.id === draft.id ? { ...draft, value: draft.value.trim() } : row,
        )
      : [...rows, { ...draft, value: draft.value.trim() }];
    if (draft.primary)
      next = next.map((row) => ({ ...row, primary: row.id === draft.id }));
    update(active, next);
    setDraft(null);
    setError("");
  };

  const summary = (k, rows, full = false) => {
    const isEmailRow = k === "emails";
    const Icon = isEmailRow ? Mail : Phone;
    return rows.map((row) => {
      const isWhatsApp =
        !isEmailRow &&
        (row.type?.toLowerCase() === "whatsapp" || row.type === "WhatsApp");
      const typeKey = row.primary
        ? "primary"
        : (row.type?.toLowerCase() || "default");
      const typeBadgeClass =
        CONTACT_TYPE_BADGE_CLASSES[typeKey] ||
        CONTACT_TYPE_BADGE_CLASSES.default;

      return (
        <div
          className={`flex items-center gap-1.5 min-[421px]:gap-2 min-w-0 w-full rounded-[10px] border min-h-[42px] box-border transition-all duration-180 ${
            full ? "p-[10px_12px]" : "p-[6px_8px] min-[421px]:p-[7px_10px]"
          } ${
            row.primary
              ? "bg-[#f8faff] dark:bg-blue-600/15 border-[#bfdbfe] dark:border-blue-500/35"
              : "bg-white dark:bg-[#111d2c] border-[#e0ebf9] dark:border-[#1e293b]"
          }`}
          key={row.id}
        >
          <span
            className={`grid place-items-center w-[26px] h-[26px] rounded-full shrink-0 ${
              isWhatsApp
                ? "bg-[#dcfce7] dark:bg-emerald-600/20 text-[#059669] dark:text-[#34d399]"
                : "bg-[#eef2ff] dark:bg-[#1e293b] text-[#4f46e5] dark:text-[#60a5fa]"
            }`}
          >
            <Icon size={15} />
          </span>
          <span
            className={`flex-1 min-w-0 font-[550] truncate whitespace-nowrap text-[#0f2854] dark:text-[#f8fafc] ${
              full ? "text-[13px]" : "text-xs min-[421px]:text-[13px]"
            }`}
            title={isEmailRow ? row.value : `${row.dial} ${row.value}`}
          >
            {isEmailRow ? row.value : `${row.dial} ${row.value}`}
          </span>
          <span
            className={`font-semibold rounded-md whitespace-nowrap shrink-0 ${
              full
                ? "text-[11px] px-2 py-0.5"
                : "text-[9.5px] min-[421px]:text-[10px] p-[2px_6px] min-[421px]:p-[3px_8px]"
            } ${typeBadgeClass}`}
          >
            {row.primary ? "Primary" : row.type}
          </span>
          <button
            className={`grid place-items-center w-[26px] h-[26px] min-w-[26px] min-[421px]:w-7 min-[421px]:h-7 min-[421px]:min-w-7 shrink-0 p-0 border-0 rounded-[7px] bg-transparent cursor-pointer transition-colors duration-150 hover:bg-[#eef2ff] dark:hover:bg-[#1e293b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
              row.primary
                ? "text-[#f59e0b] dark:text-[#fbbf24]"
                : "text-[#94a3b8] dark:text-[#64748b] hover:text-[#f59e0b] dark:hover:text-[#fbbf24]"
            }`}
            type="button"
            aria-pressed={row.primary}
            aria-label={"Make " + row.value + " primary"}
            title={row.primary ? "Primary contact" : "Make primary"}
            onClick={() => markPrimary(k, row.id)}
          >
            <Star size={15} fill={row.primary ? "currentColor" : "none"} />
          </button>
          <button
            className="grid place-items-center w-[26px] h-[26px] min-w-[26px] min-[421px]:w-7 min-[421px]:h-7 min-[421px]:min-w-7 shrink-0 p-0 border-0 rounded-[7px] bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:bg-[#eef2ff] dark:hover:bg-[#1e293b] hover:text-[#2563eb] dark:hover:text-[#60a5fa] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
            type="button"
            aria-label={"Edit " + row.value}
            title={"Edit " + row.value}
            onClick={() => {
              if (full) {
                edit(k, row);
              } else {
                startInlineEdit(k, row);
              }
            }}
          >
            <Pencil size={14} />
          </button>
          <button
            className="grid place-items-center w-[26px] h-[26px] min-w-[26px] min-[421px]:w-7 min-[421px]:h-7 min-[421px]:min-w-7 shrink-0 p-0 border-0 rounded-[7px] bg-transparent text-[#94a3b8] dark:text-[#94a3b8] hover:bg-[#fee2e2] dark:hover:bg-red-500/20 hover:text-[#ef4444] dark:hover:text-[#fca5a5] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            type="button"
            aria-label={"Delete " + row.value}
            title={"Delete " + row.value}
            onClick={() => remove(k, row.id)}
          >
            <Trash2 size={14} />
          </button>
          {full && <span className="sr-only">{row.type}</span>}
        </div>
      );
    });
  };

  const activeRows = active ? rowsFor(active) : [];
  const isEmailActive = active === "emails";

  return (
    <div className="grid grid-cols-1 min-[821px]:grid-cols-2 gap-3.5 min-[821px]:gap-4 w-full min-w-0">
      {["emails", "phones"]
        .filter((k) => fields.includes(k === "emails" ? "Email" : "Contact"))
        .map((k) => {
          const isEmailCard = k === "emails";
          const Icon = isEmailCard ? Mail : Phone;
          const rows = rowsFor(k);
          return (
            <section
              className="flex flex-col gap-3 p-3 min-[421px]:p-3.5 min-[701px]:p-4 border border-[#dbe5f5] dark:border-[#1e293b] rounded-[14px] bg-gradient-to-br from-white to-[#f9fbff] dark:from-[#0f172a] dark:to-[#0f172a] dark:bg-[#0f172a] min-w-0 transition-all duration-200 hover:border-[#cbdcf4] dark:hover:border-[#334155] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08),0_2px_6px_rgba(37,99,235,0.03)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.25)]"
              key={k}
            >
              <header className="flex items-center gap-2 min-[421px]:gap-2.5 m-0 w-full">
                <span className="grid place-items-center w-[34px] h-[34px] min-[421px]:w-[38px] min-[421px]:h-[38px] shrink-0 rounded-[10px] bg-[#eef0ff] dark:bg-blue-600/15 text-[#4f46e5] dark:text-[#60a5fa] dark:border dark:border-blue-400/20">
                  <Icon size={20} />
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="m-0 text-[13px] min-[421px]:text-sm font-bold text-[#0f2854] dark:text-[#f8fafc] flex items-center gap-1.5">
                    {isEmailCard ? "Email Addresses" : "Contact Numbers"}{" "}
                    <span className="inline-flex items-center justify-center min-w-5 h-5 rounded-[10px] bg-[#eff6ff] dark:bg-[#1e293b] text-[#2563eb] dark:text-[#cbd5e1] border border-[#bfdbfe] dark:border-[#334155] text-[11px] font-bold px-1.5 ml-1">
                      {rows.length}
                    </span>
                  </h3>
                  <p className="m-0 mt-0.5 text-[10.5px] min-[421px]:text-[11px] leading-[1.4] text-[#64748b] dark:text-[#94a3b8]">
                    Add one or more{" "}
                    {isEmailCard ? "email addresses." : "contact numbers."}
                  </p>
                </div>
              </header>

              {/* Inline input form directly in the card */}
              {isEmailCard ? (
                <div className="flex flex-col gap-1.5 w-full">
                  <div className="flex items-center gap-2 w-full max-[520px]:flex-wrap">
                    <div className="flex items-center gap-2 flex-1 min-w-[120px] max-[520px]:flex-[1_1_100%] h-[38px] px-2.5 border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[9px] bg-white dark:bg-[#0b1120] transition-all duration-200 focus-within:border-[#2563eb] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:ring-3 focus-within:ring-[#2563eb]/12 dark:focus-within:ring-[#3b82f6]/20">
                      <Mail size={16} className="text-[#64748b] dark:text-[#94a3b8] shrink-0" />
                      <input
                        type="email"
                        value={inlineEmail}
                        placeholder={
                          editingEmailId
                            ? "Update email address"
                            : "Enter email address"
                        }
                        maxLength={254}
                        onChange={(e) => {
                          setInlineEmail(e.target.value);
                          setInlineEmailError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addOrUpdateInlineEmail(e);
                          }
                        }}
                        className="flex-1 min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#0f2854] dark:text-[#f8fafc] placeholder-[#94a3b8] dark:placeholder-[#64748b] p-0"
                      />
                    </div>
                    <div className="w-[95px] max-[520px]:flex-1 max-[520px]:w-auto shrink-0">
                      <UniversalDropdown
                        value={inlineEmailType}
                        options={emailTypes}
                        onChange={(type) => setInlineEmailType(type)}
                        ariaLabel="Email type"
                        className="w-full [&_.universal-dropdown-trigger]:h-[38px] [&_.universal-dropdown-trigger]:min-h-[38px] [&_.universal-dropdown-trigger]:px-2 [&_.universal-dropdown-trigger]:border-[1.5px] [&_.universal-dropdown-trigger]:border-[#d1dced] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:rounded-[9px] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0b1120] [&_.universal-dropdown-trigger]:text-[#0f2854] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-xs [&_.universal-dropdown-trigger]:font-semibold [&_.universal-dropdown-trigger]:transition-colors [&_.universal-dropdown-trigger:hover]:border-[#94a3b8] dark:[&_.universal-dropdown-trigger:hover]:border-[#475569] [&.is-open_.universal-dropdown-trigger]:border-[#2563eb] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:ring-3 [&.is-open_.universal-dropdown-trigger]:ring-[#2563eb]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/20"
                      />
                    </div>
                    <button
                      type="button"
                      className={`inline-flex items-center justify-center gap-1.25 h-[38px] min-h-[38px] px-3.5 border-0 rounded-[9px] text-white text-xs font-[650] whitespace-nowrap shrink-0 max-[520px]:flex-[0_0_auto] cursor-pointer transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        editingEmailId
                          ? "bg-gradient-to-br from-[#059669] to-[#047857] shadow-[0_2px_6px_rgba(5,150,105,0.25)] hover:not-disabled:from-[#047857] hover:not-disabled:to-[#065f46] hover:not-disabled:shadow-[0_4px_10px_rgba(5,150,105,0.35)] hover:not-disabled:-translate-y-px"
                          : "bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] shadow-[0_2px_6px_rgba(37,99,235,0.22)] hover:not-disabled:from-[#1d4ed8] hover:not-disabled:to-[#1e40af] hover:not-disabled:shadow-[0_4px_10px_rgba(37,99,235,0.32)] hover:not-disabled:-translate-y-px"
                      }`}
                      onClick={addOrUpdateInlineEmail}
                      disabled={!editingEmailId && rows.length >= 20}
                      title={editingEmailId ? "Save email" : "Add email"}
                    >
                      {editingEmailId ? (
                        <Check size={15} />
                      ) : (
                        <Plus size={15} />
                      )}
                      <span>{editingEmailId ? "Save" : "Add"}</span>
                    </button>
                    {editingEmailId && (
                      <button
                        type="button"
                        className="inline-flex items-center justify-center w-[38px] h-[38px] min-h-[38px] p-0 border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[9px] bg-white dark:bg-[#0b1120] text-[#64748b] dark:text-[#94a3b8] cursor-pointer shrink-0 transition-colors duration-150 hover:bg-[#fee2e2] dark:hover:bg-red-500/20 hover:border-[#fca5a5] dark:hover:border-red-500/40 hover:text-[#ef4444] dark:hover:text-[#fca5a5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        onClick={() => cancelInlineEdit("emails")}
                        title="Cancel edit"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  {inlineEmailError && (
                    <p className="m-0 mt-0.5 text-[11.5px] text-[#ef4444] dark:text-[#f87171] font-[550]" role="alert">
                      {inlineEmailError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 w-full">
                  <div className="flex items-center gap-2 w-full max-[520px]:flex-wrap">
                    <div className="w-[74px] min-[521px]:w-[78px] shrink-0">
                      <UniversalDropdown
                        value={inlineDial}
                        options={countryCodes}
                        onChange={(dial) => setInlineDial(dial)}
                        ariaLabel="Country code"
                        className="w-full [&_.universal-dropdown-trigger]:h-[38px] [&_.universal-dropdown-trigger]:min-h-[38px] [&_.universal-dropdown-trigger]:px-2 [&_.universal-dropdown-trigger]:border-[1.5px] [&_.universal-dropdown-trigger]:border-[#d1dced] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:rounded-[9px] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0b1120] [&_.universal-dropdown-trigger]:text-[#0f2854] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-xs [&_.universal-dropdown-trigger]:font-semibold [&_.universal-dropdown-trigger]:transition-colors [&_.universal-dropdown-trigger:hover]:border-[#94a3b8] dark:[&_.universal-dropdown-trigger:hover]:border-[#475569] [&.is-open_.universal-dropdown-trigger]:border-[#2563eb] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:ring-3 [&.is-open_.universal-dropdown-trigger]:ring-[#2563eb]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/20"
                      />
                    </div>
                    <div className="flex items-center gap-2 flex-1 min-w-[120px] max-[520px]:flex-[1_1_100%] h-[38px] px-2.5 border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[9px] bg-white dark:bg-[#0b1120] transition-all duration-200 focus-within:border-[#2563eb] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:ring-3 focus-within:ring-[#2563eb]/12 dark:focus-within:ring-[#3b82f6]/20">
                      <Phone size={16} className="text-[#64748b] dark:text-[#94a3b8] shrink-0" />
                      <input
                        type="tel"
                        value={inlinePhone}
                        placeholder={
                          editingPhoneId
                            ? "Update phone number"
                            : "Enter 10-digit number"
                        }
                        maxLength={10}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                          setInlinePhone(val);
                          setInlinePhoneError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addOrUpdateInlinePhone(e);
                          }
                        }}
                        className="flex-1 min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#0f2854] dark:text-[#f8fafc] placeholder-[#94a3b8] dark:placeholder-[#64748b] p-0"
                      />
                    </div>
                    <div className="w-[95px] max-[520px]:flex-1 max-[520px]:w-auto shrink-0">
                      <UniversalDropdown
                        value={inlinePhoneType}
                        options={phoneTypes}
                        onChange={(type) => setInlinePhoneType(type)}
                        ariaLabel="Phone type"
                        className="w-full [&_.universal-dropdown-trigger]:h-[38px] [&_.universal-dropdown-trigger]:min-h-[38px] [&_.universal-dropdown-trigger]:px-2 [&_.universal-dropdown-trigger]:border-[1.5px] [&_.universal-dropdown-trigger]:border-[#d1dced] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:rounded-[9px] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0b1120] [&_.universal-dropdown-trigger]:text-[#0f2854] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-xs [&_.universal-dropdown-trigger]:font-semibold [&_.universal-dropdown-trigger]:transition-colors [&_.universal-dropdown-trigger:hover]:border-[#94a3b8] dark:[&_.universal-dropdown-trigger:hover]:border-[#475569] [&.is-open_.universal-dropdown-trigger]:border-[#2563eb] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:ring-3 [&.is-open_.universal-dropdown-trigger]:ring-[#2563eb]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/20"
                      />
                    </div>
                    <button
                      type="button"
                      className={`inline-flex items-center justify-center gap-1.25 h-[38px] min-h-[38px] px-3.5 border-0 rounded-[9px] text-white text-xs font-[650] whitespace-nowrap shrink-0 max-[520px]:flex-[0_0_auto] cursor-pointer transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        editingPhoneId
                          ? "bg-gradient-to-br from-[#059669] to-[#047857] shadow-[0_2px_6px_rgba(5,150,105,0.25)] hover:not-disabled:from-[#047857] hover:not-disabled:to-[#065f46] hover:not-disabled:shadow-[0_4px_10px_rgba(5,150,105,0.35)] hover:not-disabled:-translate-y-px"
                          : "bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] shadow-[0_2px_6px_rgba(37,99,235,0.22)] hover:not-disabled:from-[#1d4ed8] hover:not-disabled:to-[#1e40af] hover:not-disabled:shadow-[0_4px_10px_rgba(37,99,235,0.32)] hover:not-disabled:-translate-y-px"
                      }`}
                      onClick={addOrUpdateInlinePhone}
                      disabled={!editingPhoneId && rows.length >= 20}
                      title={editingPhoneId ? "Save contact" : "Add contact"}
                    >
                      {editingPhoneId ? (
                        <Check size={15} />
                      ) : (
                        <Plus size={15} />
                      )}
                      <span>{editingPhoneId ? "Save" : "Add"}</span>
                    </button>
                    {editingPhoneId && (
                      <button
                        type="button"
                        className="inline-flex items-center justify-center w-[38px] h-[38px] min-h-[38px] p-0 border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[9px] bg-white dark:bg-[#0b1120] text-[#64748b] dark:text-[#94a3b8] cursor-pointer shrink-0 transition-colors duration-150 hover:bg-[#fee2e2] dark:hover:bg-red-500/20 hover:border-[#fca5a5] dark:hover:border-red-500/40 hover:text-[#ef4444] dark:hover:text-[#fca5a5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        onClick={() => cancelInlineEdit("phones")}
                        title="Cancel edit"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  {inlinePhoneError && (
                    <p className="m-0 mt-0.5 text-[11.5px] text-[#ef4444] dark:text-[#f87171] font-[550]" role="alert">
                      {inlinePhoneError}
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 w-full h-[34px] min-h-[34px] mt-0.5 border border-dashed border-[#cbd5e1] dark:border-[#334155] rounded-lg bg-[#f8fafc] dark:bg-[#111d2c] text-[#2563eb] dark:text-[#93c5fd] hover:bg-[#eff6ff] dark:hover:bg-[#1e293b] hover:border-[#93c5fd] dark:hover:border-[#475569] hover:text-[#1d4ed8] dark:hover:text-[#bfdbfe] text-[11.5px] font-semibold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                aria-haspopup="dialog"
                onClick={() => {
                  setActive(k);
                  setDraft(null);
                  setError("");
                }}
              >
                <ChevronDown size={15} />
                <span>View All ({rows.length})</span>
              </button>
            </section>
          );
        })}

      {/* View All Dialog Modal - Only displayed on clicking View All */}
      <dialog
        ref={dialog}
        className="ci-dialog fixed inset-0 m-auto w-[min(720px,calc(100vw-32px))] max-h-[92dvh] min-[701px]:max-h-[85dvh] box-border p-4 min-[701px]:p-[22px] border border-[#dbe5f5] dark:border-[#1e293b] rounded-2xl bg-white dark:bg-[#0f172a] text-[#0f2854] dark:text-[#f8fafc] shadow-[0_18px_70px_rgba(25,51,94,0.16)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)] overflow-auto backdrop:bg-[#0f2854]/35 backdrop:backdrop-blur-[3px] dark:backdrop:bg-black/70 dark:backdrop:backdrop-blur-[4px] [scrollbar-width:thin]"
        aria-labelledby={uid + "-title"}
        onCancel={() => {
          setActive(null);
          setDraft(null);
        }}
        onClose={() => {
          setActive(null);
          setDraft(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom
            ) {
              setActive(null);
              setDraft(null);
            }
          }
        }}
      >
        <header className="flex items-center gap-2.5 mb-3.5">
          <span className="grid place-items-center w-[38px] h-[38px] shrink-0 rounded-[10px] bg-[#eef0ff] dark:bg-blue-600/15 text-[#4f46e5] dark:text-[#60a5fa] dark:border dark:border-blue-400/20">
            {isEmailActive ? <Mail size={22} /> : <Phone size={22} />}
          </span>
          <h2
            id={uid + "-title"}
            className="flex-1 m-0 text-base min-[701px]:text-lg font-bold text-[#0f2854] dark:text-[#f8fafc]"
          >
            All {isEmailActive ? "Email Addresses" : "Contact Numbers"} (
            {activeRows.length})
          </h2>
          <button
            type="button"
            className="grid place-items-center w-7 h-7 min-w-7 shrink-0 p-0 border-0 rounded-[7px] bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:bg-[#eef2ff] dark:hover:bg-[#1e293b] hover:text-[#2563eb] dark:hover:text-[#60a5fa] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
            aria-label="Close contact manager"
            onClick={() => {
              setActive(null);
              setDraft(null);
            }}
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex items-center justify-between gap-3 mb-3.5">
          <p className="m-0 text-xs text-[#64748b] dark:text-[#94a3b8] leading-[1.5]">
            All {isEmailActive ? "email addresses" : "contact numbers"} added to
            this lead.
          </p>
        </div>

        {draft && (
          <section
            className="border border-[#dbe5f5] dark:border-[#1e293b] rounded-xl bg-[#f8fbff] dark:bg-[#111d2c] p-3.5 mb-4"
            aria-label="Contact editor"
            onKeyDown={(event) => {
              if (event.key === "Enter" && event.target.tagName === "INPUT") {
                event.preventDefault();
                saveDraft();
              }
            }}
          >
            <h3 className="m-0 mb-3 text-sm font-semibold text-[#0f2854] dark:text-[#f8fafc]">
              Edit {isEmailActive ? "email address" : "contact number"}
            </h3>
            <div className="flex flex-col min-[701px]:flex-row gap-2.5 flex-wrap">
              {!isEmailActive && (
                <div className="flex-1 min-w-0 min-[701px]:min-w-[90px]">
                  <label
                    htmlFor={uid + "-dial"}
                    className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold text-[#0f2854] dark:text-[#e2e8f0]"
                  >
                    <Phone size={18} />
                    <span>Country code</span>
                  </label>
                  <UniversalDropdown
                    id={uid + "-dial"}
                    value={draft.dial}
                    options={countryCodes}
                    onChange={(dial) => setDraft({ ...draft, dial })}
                    ariaLabel="Country code"
                    className="w-full [&_.universal-dropdown-trigger]:w-full [&_.universal-dropdown-trigger]:h-[42px] [&_.universal-dropdown-trigger]:min-h-[42px] [&_.universal-dropdown-trigger]:px-2.5 [&_.universal-dropdown-trigger]:border [&_.universal-dropdown-trigger]:border-[#cbdcf7] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:rounded-lg [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0b1120] [&_.universal-dropdown-trigger]:text-[#0f2854] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:box-border [&_.universal-dropdown-trigger:hover]:border-[#94a3b8] dark:[&_.universal-dropdown-trigger:hover]:border-[#475569] [&.is-open_.universal-dropdown-trigger]:border-[#2563eb] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:ring-3 [&.is-open_.universal-dropdown-trigger]:ring-[#2563eb]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/20"
                  />
                </div>
              )}
              <div className="flex-1 min-[701px]:flex-[3] min-w-0 min-[701px]:min-w-[180px]">
                <label
                  htmlFor={uid + "-value"}
                  className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold text-[#0f2854] dark:text-[#e2e8f0]"
                >
                  {isEmailActive ? <Mail size={18} /> : <Phone size={18} />}
                  <span>
                    {isEmailActive ? "Email address" : "Phone number"}
                  </span>
                </label>
                <input
                  ref={valueInput}
                  id={uid + "-value"}
                  type="text"
                  inputMode={isEmailActive ? "email" : "tel"}
                  value={draft.value}
                  maxLength={isEmailActive ? 254 : 10}
                  placeholder={
                    isEmailActive ? "name@example.com" : "Enter 10-digit number"
                  }
                  aria-invalid={!!error}
                  aria-describedby={error ? uid + "-error" : undefined}
                  onChange={(e) => {
                    const val = isEmailActive
                      ? e.target.value
                      : e.target.value.replace(/\D/g, "").slice(0, 10);
                    setDraft({ ...draft, value: val });
                    setError("");
                  }}
                  className="w-full h-[42px] min-h-[42px] px-2.5 box-border border border-[#cbdcf7] dark:border-[#334155] rounded-lg bg-white dark:bg-[#0b1120] text-[#0f2854] dark:text-[#f8fafc] text-[13px] outline-none transition-colors duration-150 placeholder-[#94a3b8] dark:placeholder-[#64748b] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:ring-3 focus:ring-[#2563eb]/12 dark:focus:ring-[#3b82f6]/20 aria-invalid:border-[#e55670] aria-invalid:focus:border-[#e55670] aria-invalid:focus:ring-rose-500/20"
                />
              </div>
              <div className="flex-1 min-w-0 min-[701px]:min-w-[90px]">
                <label
                  htmlFor={uid + "-type"}
                  className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold text-[#0f2854] dark:text-[#e2e8f0]"
                >
                  {isEmailActive ? <Mail size={18} /> : <Phone size={18} />}
                  <span>Type</span>
                </label>
                <UniversalDropdown
                  id={uid + "-type"}
                  value={draft.type}
                  options={isEmailActive ? emailTypes : phoneTypes}
                  onChange={(type) => setDraft({ ...draft, type })}
                  ariaLabel="Contact type"
                  className="w-full [&_.universal-dropdown-trigger]:w-full [&_.universal-dropdown-trigger]:h-[42px] [&_.universal-dropdown-trigger]:min-h-[42px] [&_.universal-dropdown-trigger]:px-2.5 [&_.universal-dropdown-trigger]:border [&_.universal-dropdown-trigger]:border-[#cbdcf7] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:rounded-lg [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0b1120] [&_.universal-dropdown-trigger]:text-[#0f2854] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:box-border [&_.universal-dropdown-trigger:hover]:border-[#94a3b8] dark:[&_.universal-dropdown-trigger:hover]:border-[#475569] [&.is-open_.universal-dropdown-trigger]:border-[#2563eb] dark:[&.is-open_.universal-dropdown-trigger]:border-[#3b82f6] [&.is-open_.universal-dropdown-trigger]:ring-3 [&.is-open_.universal-dropdown-trigger]:ring-[#2563eb]/12 dark:[&.is-open_.universal-dropdown-trigger]:ring-[#3b82f6]/20"
                />
              </div>
            </div>
            <label className="flex items-center gap-[7px] text-xs my-3 text-[#5e759b] dark:text-[#cbd5e1] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={draft.primary}
                onChange={(e) =>
                  setDraft({ ...draft, primary: e.target.checked })
                }
                className="accent-[#2563eb] w-4 h-4 rounded cursor-pointer"
              />
              <span>Set as primary</span>
            </label>
            {error && (
              <p
                id={uid + "-error"}
                className="m-0 my-2 text-xs font-medium text-[#d94460] dark:text-[#f87171]"
                role="alert"
              >
                {error}
              </p>
            )}
            <div className="flex items-center justify-end gap-2 mt-3">
              <button
                type="button"
                className="inline-flex items-center justify-center h-[34px] min-h-[34px] px-3.5 border border-[#cbdcf7] dark:border-[#334155] rounded-[9px] bg-white dark:bg-[#0b1120] text-[#475569] dark:text-[#cbd5e1] text-xs font-semibold whitespace-nowrap cursor-pointer transition-all duration-150 hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] hover:text-[#0f2854] dark:hover:text-[#f8fafc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                onClick={() => {
                  setDraft(null);
                  setError("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 h-[34px] min-h-[34px] px-3.5 border-0 rounded-[9px] bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white text-xs font-[650] whitespace-nowrap cursor-pointer shadow-[0_2px_6px_rgba(37,99,235,0.22)] hover:from-[#1d4ed8] hover:to-[#1e40af] hover:shadow-[0_4px_10px_rgba(37,99,235,0.32)] hover:-translate-y-px transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                onClick={saveDraft}
              >
                <Check size={15} />
                Save {isEmailActive ? "Email" : "Contact"}
              </button>
            </div>
          </section>
        )}

        <div className="grid gap-2">
          {summary(active, activeRows, true)}
          {!activeRows.length && !draft && (
            <p className="m-0 p-4 text-center text-xs font-medium text-[#8094b5] dark:text-[#94a3b8]">
              No{" "}
              {isEmailActive ? "email addresses" : "contact numbers"} added yet.
            </p>
          )}
        </div>

        <button
          className="inline-flex items-center justify-center gap-1.5 w-full h-[38px] min-h-[38px] mt-4 px-3.5 border-0 rounded-[9px] bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] text-white text-xs font-[650] whitespace-nowrap cursor-pointer shadow-[0_2px_6px_rgba(37,99,235,0.22)] hover:from-[#1d4ed8] hover:to-[#1e40af] hover:shadow-[0_4px_10px_rgba(37,99,235,0.32)] hover:-translate-y-px active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
          type="button"
          onClick={() => {
            setActive(null);
            setDraft(null);
          }}
        >
          Done
        </button>
      </dialog>
    </div>
  );
}
