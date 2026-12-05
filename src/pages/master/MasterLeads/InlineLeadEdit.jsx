import { useRef, useState } from "react";

export function InlineLeadEdit({ row, field, disabled, onSave, children }) {
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const trigger = useRef(null);
  const label = field === "name" ? "Name" : field === "email" ? "Email" : "Company";
  const fields = field === "name" ? [["firstName", "First name"], ["lastName", "Last name"]] : [[field, label]];
  const close = () => { setDraft(null); setError(""); requestAnimationFrame(() => trigger.current?.focus()); };
  const submit = async (event) => {
    event.preventDefault();
    if (pending.current || disabled) return;
    pending.current = true; setSaving(true); setError("");
    try { await onSave(row.id, draft); close(); }
    catch (err) { setError(err.message || "Unable to update lead."); }
    finally { pending.current = false; setSaving(false); }
  };
  if (!draft) {
    return (
      <button
        ref={trigger}
        type="button"
        className="w-full text-left p-1 -m-1 rounded-lg border-0 bg-transparent cursor-pointer hover:bg-[#eff6ff] dark:hover:bg-blue-500/15 transition-colors disabled:cursor-default"
        disabled={disabled}
        aria-label={`Edit ${label.toLowerCase()} for ${row.email}`}
        onClick={() => {
          setDraft(Object.fromEntries(fields.map(([key]) => [key, row.editValues[key] || ""])));
        }}
      >
        {children}
      </button>
    );
  }
  return (
    <form
      className="min-w-[200px] p-2 rounded-xl border border-[#bfd6fb] dark:border-blue-500/40 bg-[#f8fbff] dark:bg-[#132940] shadow-sm"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); if (!saving) close(); }
      }}
    >
      <fieldset disabled={saving || disabled} className="border-0 p-0 m-0 space-y-2">
        {fields.map(([key, text], index) => (
          <label key={key} className="flex flex-col gap-1 text-[11px] font-bold text-[#31527f] dark:text-slate-300">
            {text}
            <input
              className="h-8 px-2.5 rounded-lg border border-[#cbdcf3] dark:border-[#243d54] bg-white dark:bg-[#0b1929] text-xs font-medium text-[#102a56] dark:text-slate-100 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20"
              autoFocus={index === 0}
              type={key === "email" ? "email" : "text"}
              required={key === "email"}
              aria-label={`${text} for ${row.email}`}
              value={draft[key]}
              onChange={(event) => setDraft((value) => ({ ...value, [key]: event.target.value }))}
            />
          </label>
        ))}
        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="submit"
            className="h-7 px-2.5 rounded-lg border-0 bg-[#2563eb] text-white text-[11px] font-bold cursor-pointer hover:bg-[#1d4ed8] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className="h-7 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#31527f] dark:text-slate-300 text-[11px] font-bold cursor-pointer hover:bg-[#f1f5fe]"
            onClick={close}
          >
            Cancel
          </button>
        </div>
      </fieldset>
      {error && <p className="mt-1.5 mb-0 text-[11px] font-semibold text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
    </form>
  );
}
