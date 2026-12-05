import { useState, useEffect } from "react";
import {
  Sparkles,
  X,
  User,
  Phone,
  Building2,
  MapPin,
  Globe2,
  Loader2,
  Plus,
  Trash2,
  Clipboard,
  FileText,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import {
  readColumnSettings,
  loadColumnSettings,
} from "../master/lead-column-settings";
import { parseLeadParagraph, splitFullName } from "./auto-lead-parser";
import {
  readAutoLeadDraft,
  saveAutoLeadDraft,
  clearAutoLeadDraft,
  isSamplePhoneNumber,
  isSampleEmail,
  extractCleanLeadContacts,
  leadToRawText,
} from "./auto-lead-draft-utils";

const ALERT_TYPE_CLASSES = {
  error:
    "bg-[#fee2e2] dark:bg-[#dc2626]/20 border border-[#fecaca] dark:border-[#dc2626]/40 text-[#b91c1c] dark:text-[#f87171]",
  success:
    "bg-[#ecfdf5] dark:bg-[#059669]/20 border border-[#a7f3d0] dark:border-[#059669]/40 text-[#047857] dark:text-[#34d399]",
  info:
    "bg-[#eff6ff] dark:bg-[#2563eb]/20 border border-[#bfdbfe] dark:border-[#2563eb]/40 text-[#1d4ed8] dark:text-[#93c5fd]",
};

const SECTION_BADGE_TONE_CLASSES = {
  "tone-blue":
    "bg-[#eff6ff] text-[#2563eb] dark:bg-[#173252] dark:text-[#60a5fa]",
  "tone-emerald":
    "bg-[#ecfdf5] text-[#059669] dark:bg-[#13382c] dark:text-[#34d399]",
  "tone-violet":
    "bg-[#f5f3ff] text-[#7c3aed] dark:bg-[#291e45] dark:text-[#c084fc]",
  "tone-amber":
    "bg-[#fffbeb] text-[#d97706] dark:bg-[#3d2b12] dark:text-[#fbbf24]",
  "tone-sky":
    "bg-[#f0f9ff] text-[#0284c7] dark:bg-[#13334c] dark:text-[#38bdf8]",
  "tone-slate":
    "bg-[#f1f5f9] text-[#475569] dark:bg-[#1e2f42] dark:text-[#94a3b8]",
};

export default function AutoLeadModal({
  isOpen,
  onClose,
  onLeadCreated,
  onLeadUpdated,
  editingLead = null,
  writeSavedStatus,
}) {
  const [rawText, setRawText] = useState("");
  const [values, setValues] = useState({});
  const [contactMethods, setContactMethods] = useState({ phones: [], emails: [] });
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  // Synchronizes modal form state from external lead/draft when isOpen transitions to true or editingLead changes.
  const syncKey = isOpen ? `open_${editingLead?.id || editingLead?._id || 'new'}` : 'closed';
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (prevSyncKey !== syncKey) {
    setPrevSyncKey(syncKey);
    if (isOpen) {
      if (editingLead) {
        // 1. Clean editingLead data of any dummy sample numbers/emails
        const cleanData = { ...(editingLead.data || {}) };
        if (isSamplePhoneNumber(cleanData.WhatsApp)) {
          delete cleanData.WhatsApp;
        }
        if (
          isSamplePhoneNumber(cleanData.Contact) &&
          cleanData.Contact !== editingLead.contactMethods?.phones?.[0]?.value
        ) {
          delete cleanData.Contact;
        }
        if (isSampleEmail(cleanData.Email)) {
          delete cleanData.Email;
        }

        // 2. Extract clean contact methods
        const cleanContacts = extractCleanLeadContacts(editingLead);

        // 3. Synchronize primary phone to cleanData Contact & WhatsApp
        if (cleanContacts.phones.length > 0) {
          const prim =
            cleanContacts.phones.find((p) => p.primary) || cleanContacts.phones[0];
          const primFormatted = `${prim.dial} ${prim.value}`.trim();
          cleanData["Contact"] = primFormatted;
          cleanData["WhatsApp"] = primFormatted;
        }

        // 4. Build clean raw text representation
        const cleanLeadObj = {
          ...editingLead,
          data: cleanData,
          contactMethods: cleanContacts,
        };
        const text = leadToRawText(cleanLeadObj);
        setRawText(text);

        const parsed = parseLeadParagraph(text);
        setValues({
          ...parsed.values,
          ...cleanData,
          Status: editingLead.status || cleanData.Status || "New",
        });
        setContactMethods(cleanContacts);
        setStatusMessage({ type: "", text: "" });
      } else {
        // New lead mode: restore saved draft if present
        const draft = readAutoLeadDraft();
        if (draft && draft.rawText) {
          setRawText(draft.rawText || "");
          setValues(draft.values || {});
          setContactMethods(draft.contactMethods || { phones: [], emails: [] });
        } else {
          setRawText("");
          setValues({});
          setContactMethods({ phones: [], emails: [] });
        }
        setStatusMessage({ type: "", text: "" });
      }
    }
  }

  // Save draft to localStorage only for new lead creation
  useEffect(() => {
    if (!isOpen || editingLead) return;

    const hasContent =
      Boolean(rawText.trim()) ||
      Object.values(values).some((v) => typeof v === "string" && v.trim()) ||
      (contactMethods.phones && contactMethods.phones.length > 0) ||
      (contactMethods.emails && contactMethods.emails.length > 0);

    if (hasContent) {
      saveAutoLeadDraft({
        rawText,
        values,
        contactMethods,
      });
    } else {
      clearAutoLeadDraft();
    }
  }, [rawText, values, contactMethods, editingLead, isOpen]);

  // Handle typing / pasting into the raw text textarea with live parsing
  const handleRawTextChange = (text) => {
    setRawText(text);

    if (!text.trim()) {
      if (!editingLead) {
        setValues({});
        setContactMethods({ phones: [], emails: [] });
      }
      return;
    }

    const parsed = parseLeadParagraph(text);

    setValues((prev) => {
      const merged = { ...prev };
      Object.entries(parsed.values).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim()) {
          merged[k] = v;
        }
      });
      return merged;
    });

    if (
      (parsed.contactMethods?.phones && parsed.contactMethods.phones.length > 0) ||
      (parsed.contactMethods?.emails && parsed.contactMethods.emails.length > 0)
    ) {
      setContactMethods((prev) => {
        let newPhones = parsed.contactMethods?.phones?.length
          ? parsed.contactMethods.phones
          : prev.phones;
        let newEmails = parsed.contactMethods?.emails?.length
          ? parsed.contactMethods.emails
          : prev.emails;

        if (editingLead && newPhones.length > 1) {
          newPhones = newPhones.filter((p) => !isSamplePhoneNumber(p.value));
        }
        if (editingLead && newEmails.length > 1) {
          newEmails = newEmails.filter((e) => !isSampleEmail(e.value));
        }

        return {
          phones: newPhones,
          emails: newEmails,
        };
      });
    }
  };

  const handleResetLead = () => {
    if (!editingLead) return;
    const cleanContacts = extractCleanLeadContacts(editingLead);
    const cleanData = { ...(editingLead.data || {}) };
    if (isSamplePhoneNumber(cleanData.WhatsApp)) delete cleanData.WhatsApp;
    if (isSamplePhoneNumber(cleanData.Contact)) delete cleanData.Contact;
    if (isSampleEmail(cleanData.Email)) delete cleanData.Email;
    if (cleanContacts.phones.length > 0) {
      const prim = cleanContacts.phones.find((p) => p.primary) || cleanContacts.phones[0];
      cleanData["Contact"] = `${prim.dial} ${prim.value}`.trim();
      cleanData["WhatsApp"] = `${prim.dial} ${prim.value}`.trim();
    }
    const text = leadToRawText({
      ...editingLead,
      data: cleanData,
      contactMethods: cleanContacts,
    });
    setRawText(text);
    const parsed = parseLeadParagraph(text);
    setValues({
      ...parsed.values,
      ...cleanData,
      Status: editingLead.status || cleanData.Status || "New",
    });
    setContactMethods(cleanContacts);
    setStatusMessage({ type: "", text: "" });
  };

  if (!isOpen) return null;

  const handleValueChange = (field, val) => {
    setValues((prev) => {
      const next = { ...prev, [field]: val };
      if (field === "Full Name") {
        const split = splitFullName(val);
        next["First Name"] = split["First Name"];
        next["Middle Name"] = split["Middle Name"];
        next["Last Name"] = split["Last Name"];
      }
      return next;
    });
  };

  const handlePhoneChange = (index, field, val) => {
    setContactMethods((prev) => {
      const phones = [...prev.phones];
      phones[index] = { ...phones[index], [field]: val };
      return { ...prev, phones };
    });
  };

  const handleAddPhone = () => {
    setContactMethods((prev) => ({
      ...prev,
      phones: [
        ...prev.phones,
        {
          id: `phone-${Date.now()}`,
          dial: "+91",
          value: "",
          type: "Mobile",
          primary: prev.phones.length === 0,
        },
      ],
    }));
  };

  const handleRemovePhone = (index) => {
    setContactMethods((prev) => {
      const phones = prev.phones.filter((_, i) => i !== index);
      if (phones.length && !phones.some((p) => p.primary)) {
        phones[0].primary = true;
      }
      return { ...prev, phones };
    });
  };

  const handleEmailChange = (index, field, val) => {
    setContactMethods((prev) => {
      const emails = [...prev.emails];
      emails[index] = { ...emails[index], [field]: val };
      return { ...prev, emails };
    });
  };

  const handleAddEmail = () => {
    setContactMethods((prev) => ({
      ...prev,
      emails: [
        ...prev.emails,
        {
          id: `email-${Date.now()}`,
          value: "",
          type: "Work",
          primary: prev.emails.length === 0,
        },
      ],
    }));
  };

  const handleRemoveEmail = (index) => {
    setContactMethods((prev) => {
      const emails = prev.emails.filter((_, i) => i !== index);
      if (emails.length && !emails.some((e) => e.primary)) {
        emails[0].primary = true;
      }
      return { ...prev, emails };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMessage({ type: "", text: "" });

    const fullName = (values["Full Name"] || "").trim();
    if (!fullName) {
      setStatusMessage({
        type: "error",
        text: "Full Name is required to save the lead.",
      });
      return;
    }

    setSubmitting(true);
    try {
      let settings = readColumnSettings();
      if (!settings?.selected || settings.selected.length <= 2) {
        try {
          settings = await loadColumnSettings();
        } catch {}
      }
      const legacyCallingStatus = ["Busy", "Interest", "Not Interest"];
      const hasLegacyCalling = (settings?.selected || []).some((f) =>
        legacyCallingStatus.includes(f),
      );
      const allowedFields = new Set([
        ...(settings?.selected || [])
          .map((f) => (f === "full Name" ? "Full Name" : f))
          .filter(
            (field) =>
              field !== "Lead ID" &&
              field !== "Status" &&
              !legacyCallingStatus.includes(field),
          ),
        ...(hasLegacyCalling ||
        (settings?.selected || []).includes("Calling Status")
          ? ["Calling Status"]
          : []),
        "Full Name",
      ]);
      allowedFields.delete("Status");
      allowedFields.delete("Lead ID");

      // Preserve existing keys from editingLead
      if (editingLead?.data) {
        Object.keys(editingLead.data).forEach((key) => {
          if (!/^(status|lead id|quick contact)$/i.test(key.trim())) {
            allowedFields.add(key);
          }
        });
      }

      // 1. Clean & deduplicate phones
      let cleanedPhones = (contactMethods.phones || [])
        .filter((p) => p.value && String(p.value).trim())
        .map(({ value, dial, type, primary }) => {
          const digits = String(value).replace(/\D/g, "");
          const cleanVal = digits.length > 10 ? digits.slice(-10) : digits;
          return {
            value: cleanVal,
            dial: dial || "+91",
            type: type || "Mobile",
            primary: !!primary,
          };
        });

      const seenDigits = new Set();
      cleanedPhones = cleanedPhones.filter((p) => {
        if (!p.value) return false;
        if (seenDigits.has(p.value)) return false;
        if (cleanedPhones.length > 1 && isSamplePhoneNumber(p.value)) return false;
        seenDigits.add(p.value);
        return true;
      });

      if (cleanedPhones.length > 0 && !cleanedPhones.some((p) => p.primary)) {
        cleanedPhones[0].primary = true;
      }

      // 2. Clean & deduplicate emails
      let cleanedEmails = (contactMethods.emails || [])
        .filter((e) => e.value && String(e.value).trim())
        .map(({ value, type, primary }) => ({
          value: String(value).trim(),
          type: type || "Work",
          primary: !!primary,
        }));

      const seenEmails = new Set();
      cleanedEmails = cleanedEmails.filter((e) => {
        const lower = e.value.toLowerCase();
        if (seenEmails.has(lower)) return false;
        if (cleanedEmails.length > 1 && isSampleEmail(e.value)) return false;
        seenEmails.add(lower);
        return true;
      });

      if (cleanedEmails.length > 0 && !cleanedEmails.some((e) => e.primary)) {
        cleanedEmails[0].primary = true;
      }

      // 3. Build dataPayload
      const dataPayload = {};
      Object.entries(values).forEach(([field, val]) => {
        if (/^(status|lead id)$/i.test(field.trim())) return;
        // Skip phone/email keys here; they are strictly synchronized below
        if (/^(contact|email|whatsapp|alt contact|alternate contact)$/i.test(field.trim())) return;
        const strVal = String(val ?? "").trim();
        if (allowedFields.has(field) && strVal) {
          if (["City", "State", "Country"].includes(field)) {
            dataPayload[field] = strVal
              .split(/\s+/)
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
              .join(" ");
          } else {
            dataPayload[field] = strVal;
          }
        }
      });

      dataPayload["Full Name"] = fullName;

      // Strictly synchronize Contact & WhatsApp
      if (cleanedPhones.length > 0) {
        const prim = cleanedPhones.find((p) => p.primary) || cleanedPhones[0];
        const primFormatted = `${prim.dial} ${prim.value}`.trim();
        dataPayload["Contact"] = primFormatted;

        const waPhone = cleanedPhones.find((p) => (p.type || "").toLowerCase() === "whatsapp") || prim;
        const waFormatted = `${waPhone.dial} ${waPhone.value}`.trim();
        dataPayload["WhatsApp"] = waFormatted;
      } else {
        delete dataPayload["Contact"];
        delete dataPayload["WhatsApp"];
      }

      // Strictly synchronize Email
      if (cleanedEmails.length > 0) {
        const primEmail = cleanedEmails.find((e) => e.primary) || cleanedEmails[0];
        dataPayload["Email"] = primEmail.value;
      } else {
        delete dataPayload["Email"];
      }

      const statusToSave = values["Status"] || editingLead?.status || "New";

      const body = {
        data: dataPayload,
        profilePhoto: editingLead ? (editingLead.profilePhoto || "") : "",
        importantDates: editingLead ? (editingLead.importantDates || []) : [],
        contactMethods: {
          emails: cleanedEmails,
          phones: cleanedPhones,
        },
      };

      let result;
      if (editingLead?._id) {
        result = await apiRequest(`/leads/${editingLead._id}`, {
          method: "PUT",
          body: {
            ...body,
            status: statusToSave,
          },
        });
      } else {
        result = await apiRequest("/leads", {
          method: "POST",
          body,
        });
      }

      if (writeSavedStatus) {
        const leadId = editingLead?._id || result?.lead?._id;
        const shortLeadId = editingLead?.leadId || result?.lead?.leadId;
        if (leadId) writeSavedStatus(leadId, statusToSave);
        if (shortLeadId) writeSavedStatus(shortLeadId, statusToSave);
      }

      if (!editingLead) {
        clearAutoLeadDraft();
        setRawText("");
        setValues({});
        setContactMethods({ phones: [], emails: [] });
      }

      window.dispatchEvent(new Event("crm-leads-updated"));
      const finalLead = result?.lead || {
        ...(editingLead || {}),
        data: dataPayload,
        contactMethods: body.contactMethods,
        status: statusToSave,
      };

      if (editingLead) {
        onLeadUpdated?.(finalLead);
      } else {
        onLeadCreated?.(finalLead);
      }
      onClose();
    } catch (err) {
      setStatusMessage({
        type: "error",
        text: err.message || (editingLead ? "Failed to update lead." : "Failed to create lead."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClear = () => {
    setRawText("");
    setValues({});
    setContactMethods({ phones: [], emails: [] });
    setStatusMessage({ type: "", text: "" });
    clearAutoLeadDraft();
  };

  const detectedCount =
    Object.values(values).filter((v) => typeof v === "string" && v.trim())
      .length +
    contactMethods.phones.length +
    contactMethods.emails.length;

  return (
    <div
      className="tl-overlay fixed inset-0 z-[100] bg-[#0e254b]/70 backdrop-blur-[3px] flex items-center justify-center p-6 max-[760px]:p-2.5 overflow-hidden"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Auto Lead Creator"
        className="tl-dialog tl-auto-lead-dialog w-[1200px] max-w-[96vw] h-[90vh] max-h-[90vh] max-[980px]:h-[94vh] max-[980px]:max-h-[94vh] flex flex-col p-0 overflow-hidden rounded-[18px] border border-[#dce8f8] dark:border-[#27435f] bg-white dark:bg-[#102437] shadow-[0_24px_70px_rgba(15,30,60,0.25)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="tl-auto-lead-header flex items-center justify-between p-[20px_24px] max-[760px]:p-4 border-b border-[#eef4fb] dark:border-[#243e57] bg-gradient-to-br from-[#f8fbff] to-white dark:from-[#142c40] dark:to-[#142c40] shrink-0">
          <div className="tl-auto-lead-title-group flex items-center gap-3.5">
            <div className="tl-auto-lead-badge-icon w-11 h-11 rounded-xl bg-gradient-to-br from-[#e0edff] to-[#d3e5ff] dark:from-[#1e3a5f] dark:to-[#1e3a5f] text-[#147aff] dark:text-[#60a5fa] grid place-items-center shrink-0 shadow-[0_4px_10px_rgba(20,122,255,0.12)]">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-[20px] max-[760px]:text-[17px] font-bold text-[#0c1c40] dark:text-[#f1f5f9] m-0 tracking-[-0.4px]">
                {editingLead
                  ? `Edit Lead: ${editingLead.data?.["Full Name"] || editingLead.leadId || "Auto Lead"}`
                  : "Auto Lead from Paragraph"}
              </h2>
              <p className="m-0 mt-[3px] text-[13px] text-[#64748b] dark:text-[#94a3b8]">
                {editingLead
                  ? "Update lead details using smart text parsing or manual field inputs."
                  : "Paste or type any lead details or notes. Fields are parsed and organized automatically."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="tl-auto-lead-close w-8 h-8 min-h-[32px] p-0 rounded-lg border-0 bg-[#f1f5f9] dark:bg-[#1c3954] text-[#64748b] dark:text-[#94a3b8] cursor-pointer grid place-items-center transition-colors hover:bg-[#e2e8f0] dark:hover:bg-[#254b73] hover:text-[#0f172a] dark:hover:text-[#f1f5f9] focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="tl-auto-lead-form flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="tl-auto-split-layout grid grid-cols-[460px_1fr] max-[980px]:grid-cols-1 flex-1 min-h-0 overflow-hidden max-[980px]:overflow-y-auto bg-[#f8fbfe] dark:bg-[#0f1f2e]">
            {/* Left Pane: Raw text input and parsing actions */}
            <aside className="tl-auto-left-pane flex flex-col p-[18px_20px] max-[760px]:p-3.5 bg-gradient-to-b from-[#f5f9ff] to-[#edf4fc] dark:from-[#122436] dark:to-[#0d1a26] border-r max-[980px]:border-r-0 max-[980px]:border-b border-[#dbe7f5] dark:border-[#1e3850] overflow-y-auto max-[980px]:overflow-visible gap-3.5">
              <div className="tl-auto-input-card m-0 p-4 bg-white dark:bg-[#142a3e] border-[1.5px] border-[#bfdbfe] dark:border-[#254b73] rounded-[14px] flex flex-col gap-3 flex-1 min-h-[320px] shadow-[0_4px_14px_rgba(37,99,235,0.05)]">
                <div className="tl-auto-input-header flex items-center justify-between gap-3 flex-wrap">
                  <div className="tl-auto-input-title flex items-center gap-2.5">
                    <span className="tl-auto-title-icon w-8 h-8 rounded-lg bg-[#eff6ff] dark:bg-[#1e3a5f] text-[#2563eb] dark:text-[#60a5fa] grid place-items-center shrink-0">
                      <FileText size={16} />
                    </span>
                    <div>
                      <strong className="block text-[13.5px] font-bold text-[#0f172a] dark:text-[#f1f5f9] leading-[1.2]">
                        Lead Paragraph / Message
                      </strong>
                      <small className="block text-[11.5px] text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                        Paste notes, message or transcript
                      </small>
                    </div>
                  </div>
                  <div className="tl-auto-input-actions flex items-center gap-2 shrink-0">
                    {editingLead ? (
                      <button
                        type="button"
                        className="tl-auto-text-btn inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-lg text-[12px] font-semibold bg-white dark:bg-[#1c3954] border border-[#bfdbfe] dark:border-[#2a527a] text-[#2563eb] dark:text-[#93c5fd] cursor-pointer whitespace-nowrap transition-colors hover:bg-[#eff6ff] dark:hover:bg-[#254b73] hover:border-[#93c5fd] hover:text-[#1d4ed8] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                        onClick={handleResetLead}
                        title="Reset to current lead details"
                      >
                        <Clipboard size={13} />
                        <span>Reset Lead</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="tl-auto-text-btn inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-lg text-[12px] font-semibold bg-white dark:bg-[#1c3954] border border-[#bfdbfe] dark:border-[#2a527a] text-[#2563eb] dark:text-[#93c5fd] cursor-pointer whitespace-nowrap transition-colors hover:bg-[#eff6ff] dark:hover:bg-[#254b73] hover:border-[#93c5fd] hover:text-[#1d4ed8] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#3787f8] focus-visible:outline-offset-1"
                        onClick={async () => {
                          try {
                            const clip = await navigator.clipboard.readText();
                            if (clip?.trim()) handleRawTextChange(clip.trim());
                          } catch {}
                        }}
                        title="Paste lead text from clipboard"
                      >
                        <Clipboard size={13} />
                        <span>Paste</span>
                      </button>
                    )}
                    {(rawText ||
                      Object.values(values).some(Boolean) ||
                      contactMethods.phones.length > 0 ||
                      contactMethods.emails.length > 0) && (
                      <button
                        type="button"
                        className="tl-auto-text-btn tl-auto-clear-btn inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-lg text-[12px] font-semibold bg-white dark:bg-[#1c3954] border border-[#fecaca] dark:border-[#7f1d1d] text-[#dc2626] dark:text-[#f87171] cursor-pointer whitespace-nowrap transition-colors hover:bg-[#fef2f2] dark:hover:bg-[#450a0a] hover:border-[#fca5a5] hover:text-[#b91c1c] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#ef4444] focus-visible:outline-offset-1"
                        onClick={handleClear}
                        title="Clear raw text and parsed fields"
                      >
                        <Trash2 size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  id="lead-raw-paragraph"
                  className="tl-auto-textarea w-full flex-1 min-h-[240px] max-[980px]:min-h-[150px] p-[14px_15px] text-[13.5px] leading-[1.6] text-[#0f172a] dark:text-[#f1f5f9] bg-white dark:bg-[#0d1a26] border border-[#cbd5e1] dark:border-[#254363] rounded-[10px] resize-none font-inherit placeholder-[#94a3b8] dark:placeholder-[#64748b] outline-none transition-[border-color,box-shadow] focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20"
                  placeholder="Paste or type any lead message or notes here. For example:&#10;&#10;Prince Meghani, +91 823884369, example@gmail.com, Acme Diamonds Pvt Ltd, Surat. Interested in certified diamonds. Notes: Follow up next Tuesday."
                  value={rawText}
                  onChange={(e) => handleRawTextChange(e.target.value)}
                />

                <div className="tl-auto-parse-status flex items-center justify-end pt-1">
                  <span
                    className={`tl-parse-indicator ${
                      detectedCount > 0
                        ? "active inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1 rounded-[20px] bg-[#ecfdf5] dark:bg-[#064e3b]/30 border border-[#a7f3d0] dark:border-[#059669]/50 text-[#047857] dark:text-[#34d399]"
                        : "inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#64748b] dark:text-[#94a3b8] px-3 py-1 rounded-[20px] bg-[#f1f5f9] dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155]"
                    }`}
                  >
                    <Sparkles size={13} />
                    {detectedCount > 0
                      ? `Extracted ${detectedCount} details automatically`
                      : "Type or paste text above to auto-extract fields"}
                  </span>
                </div>
              </div>

              {statusMessage.text && (
                <div
                  className={`tl-auto-alert ${statusMessage.type} m-0 p-[10px_14px] rounded-[9px] text-[13px] font-medium ${
                    ALERT_TYPE_CLASSES[statusMessage.type] || ALERT_TYPE_CLASSES.error
                  }`}
                >
                  {statusMessage.text}
                </div>
              )}

              <div className="tl-auto-hints-card p-[14px_16px] rounded-xl bg-white dark:bg-[#152d44] border border-[#dce8f8] dark:border-[#1f4265] flex flex-col gap-2 shadow-[0_2px_8px_rgba(37,99,235,0.04)] dark:shadow-none">
                <div className="tl-auto-hints-header flex items-center gap-1.75 font-bold text-[12.5px] text-[#1d4ed8] dark:text-[#60a5fa]">
                  <Sparkles size={14} />
                  <span>Real-time Auto Parser</span>
                </div>
                <p className="m-0 text-[12px] leading-[1.5] text-[#475569] dark:text-[#93c5fd]">
                  As you paste or edit on the left, attributes are automatically structured into the fields on the right.
                </p>
                <div className="tl-auto-hints-tags flex flex-wrap gap-1.25 mt-0.5">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Name</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Phones</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Emails</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Company</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Address</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Social Links</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#eff6ff] dark:bg-[#1a3654] text-[#2563eb] dark:text-[#93c5fd] border border-[#dbeafe] dark:border-[#26496e]">Notes</span>
                </div>
              </div>
            </aside>

            {/* Right Pane: All extracted / editable form fields */}
            <div className="tl-auto-right-pane tl-auto-fields-container flex-1 overflow-y-auto max-[980px]:overflow-visible p-[20px_24px_28px] max-[760px]:p-4 flex flex-col gap-4 bg-[#f8fafc] dark:bg-[#0e1e2d] [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] dark:[scrollbar-color:#2a455e_transparent]">
            {/* 1. Personal Information */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-blue w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-blue"]}`}
                >
                  <User size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Personal Information</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Basic details about the lead</span>
                </div>
              </div>

              <div className="tl-auto-grid grid grid-cols-2 max-[600px]:grid-cols-1 gap-x-4 gap-y-3.5">
                <div className="tl-auto-field col-full col-span-2 max-[600px]:col-span-1 flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Full Name"] || ""}
                    onChange={(e) =>
                      handleValueChange("Full Name", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">First Name</label>
                  <input
                    type="text"
                    placeholder="First name"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["First Name"] || ""}
                    onChange={(e) =>
                      handleValueChange("First Name", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">Middle Name (optional)</label>
                  <input
                    type="text"
                    placeholder="Middle name"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Middle Name"] || ""}
                    onChange={(e) =>
                      handleValueChange("Middle Name", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">Last Name</label>
                  <input
                    type="text"
                    placeholder="Last name"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Last Name"] || ""}
                    onChange={(e) =>
                      handleValueChange("Last Name", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">Gender</label>
                  <select
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12"
                    value={values["Gender"] || ""}
                    onChange={(e) =>
                      handleValueChange("Gender", e.target.value)
                    }
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Others">Others</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Contact Numbers & Emails */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-emerald w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-emerald"]}`}
                >
                  <Phone size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Contact Numbers & Emails</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Reach out details for the lead</span>
                </div>
              </div>

              {/* Phone Numbers */}
              <div className="tl-auto-contacts-subgroup flex flex-col gap-2.5 pt-0.5">
                <div className="tl-auto-subgroup-header flex items-center justify-between text-[12.5px] font-[650] text-[#1e293b] dark:text-[#cbd5e1]">
                  <span>Contact Numbers ({contactMethods.phones.length})</span>
                  <button
                    type="button"
                    className="tl-auto-add-btn inline-flex items-center gap-1.25 px-2.5 py-1 min-h-[28px] text-[11.5px] font-semibold rounded-[7px] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#2563eb] hover:text-[#1d4ed8] border border-[#bfdbfe] dark:bg-[#1c3954] dark:hover:bg-[#254b73] dark:text-[#93c5fd] dark:hover:text-white dark:border-[#2a527a] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-1 dark:focus-visible:ring-[#60a5fa]"
                    onClick={handleAddPhone}
                  >
                    <Plus size={14} /> Add Number
                  </button>
                </div>
                {contactMethods.phones.length === 0 ? (
                  <p className="tl-auto-empty-hint m-0 text-[12.5px] text-[#94a3b8] dark:text-[#64748b] italic py-1">
                    No phone numbers detected yet. Paste above or click Add
                    Number.
                  </p>
                ) : (
                  contactMethods.phones.map((phone, idx) => (
                    <div key={phone.id || idx} className="tl-auto-contact-row flex items-center gap-2">
                      <select
                        className="tl-dial-select w-[104px] min-w-[104px] shrink-0 h-[38px] px-2.5 text-[12.5px] font-medium border border-[#cbd5e1] dark:border-[#26435f] rounded-lg bg-white dark:bg-[#0f2030] text-[#334155] dark:text-[#f1f5f9] transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 dark:focus-visible:border-[#60a5fa] dark:focus-visible:ring-[#60a5fa]/20 cursor-pointer"
                        value={phone.dial || "+91"}
                        onChange={(e) =>
                          handlePhoneChange(idx, "dial", e.target.value)
                        }
                      >
                        <option value="+91">+91 (IN)</option>
                        <option value="+1">+1 (US/CA)</option>
                        <option value="+44">+44 (UK)</option>
                        <option value="+971">+971 (UAE)</option>
                      </select>
                      <input
                        type="text"
                        placeholder="10-digit number"
                        className="flex-1 min-w-0 h-[38px] px-3 py-2 text-[13px] border border-[#cbd5e1] dark:border-[#26435f] rounded-lg bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] placeholder-[#94a3b8] dark:placeholder-[#64748b] transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 dark:focus-visible:border-[#60a5fa] dark:focus-visible:ring-[#60a5fa]/20"
                        value={phone.value || ""}
                        onChange={(e) =>
                          handlePhoneChange(idx, "value", e.target.value)
                        }
                      />
                      <select
                        className="tl-type-select w-[116px] min-w-[116px] shrink-0 h-[38px] px-2.5 text-[12.5px] font-medium border border-[#cbd5e1] dark:border-[#26435f] rounded-lg bg-white dark:bg-[#0f2030] text-[#334155] dark:text-[#f1f5f9] transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 dark:focus-visible:border-[#60a5fa] dark:focus-visible:ring-[#60a5fa]/20 cursor-pointer"
                        value={phone.type || "Mobile"}
                        onChange={(e) =>
                          handlePhoneChange(idx, "type", e.target.value)
                        }
                      >
                        <option value="Mobile">Mobile</option>
                        <option value="Office">Office</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Home">Home</option>
                        <option value="Other">Other</option>
                      </select>
                      <button
                        type="button"
                        className="tl-auto-del-btn inline-flex items-center justify-center w-9 h-[38px] min-h-[38px] p-0 rounded-lg border border-[#f1f5f9] dark:border-[#24425f] bg-[#f8fafc] dark:bg-[#1a3348] text-[#94a3b8] hover:bg-[#fee2e2] dark:hover:bg-[#451a1a] hover:border-[#fca5a5] dark:hover:border-[#7f1d1d] hover:text-[#dc2626] dark:hover:text-[#f87171] cursor-pointer shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444] focus-visible:ring-offset-1"
                        title="Remove number"
                        onClick={() => handleRemovePhone(idx)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Email Addresses */}
              <div className="tl-auto-contacts-subgroup flex flex-col gap-2.5 pt-0.5">
                <div className="tl-auto-subgroup-header flex items-center justify-between text-[12.5px] font-[650] text-[#1e293b] dark:text-[#cbd5e1]">
                  <span>Email Addresses ({contactMethods.emails.length})</span>
                  <button
                    type="button"
                    className="tl-auto-add-btn inline-flex items-center gap-1.25 px-2.5 py-1 min-h-[28px] text-[11.5px] font-semibold rounded-[7px] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#2563eb] hover:text-[#1d4ed8] border border-[#bfdbfe] dark:bg-[#1c3954] dark:hover:bg-[#254b73] dark:text-[#93c5fd] dark:hover:text-white dark:border-[#2a527a] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-1 dark:focus-visible:ring-[#60a5fa]"
                    onClick={handleAddEmail}
                  >
                    <Plus size={14} /> Add Email
                  </button>
                </div>
                {contactMethods.emails.length === 0 ? (
                  <p className="tl-auto-empty-hint m-0 text-[12.5px] text-[#94a3b8] dark:text-[#64748b] italic py-1">
                    No email addresses detected yet. Paste above or click Add
                    Email.
                  </p>
                ) : (
                  contactMethods.emails.map((email, idx) => (
                    <div key={email.id || idx} className="tl-auto-contact-row flex items-center gap-2">
                      <input
                        type="email"
                        placeholder="email@example.com"
                        className="flex-1 min-w-0 h-[38px] px-3 py-2 text-[13px] border border-[#cbd5e1] dark:border-[#26435f] rounded-lg bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] placeholder-[#94a3b8] dark:placeholder-[#64748b] transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 dark:focus-visible:border-[#60a5fa] dark:focus-visible:ring-[#60a5fa]/20"
                        value={email.value || ""}
                        onChange={(e) =>
                          handleEmailChange(idx, "value", e.target.value)
                        }
                      />
                      <select
                        className="tl-type-select w-[116px] min-w-[116px] shrink-0 h-[38px] px-2.5 text-[12.5px] font-medium border border-[#cbd5e1] dark:border-[#26435f] rounded-lg bg-white dark:bg-[#0f2030] text-[#334155] dark:text-[#f1f5f9] transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 dark:focus-visible:border-[#60a5fa] dark:focus-visible:ring-[#60a5fa]/20 cursor-pointer"
                        value={email.type || "Work"}
                        onChange={(e) =>
                          handleEmailChange(idx, "type", e.target.value)
                        }
                      >
                        <option value="Primary">Primary</option>
                        <option value="Work">Work</option>
                        <option value="Personal">Personal</option>
                        <option value="Other">Other</option>
                      </select>
                      <button
                        type="button"
                        className="tl-auto-del-btn inline-flex items-center justify-center w-9 h-[38px] min-h-[38px] p-0 rounded-lg border border-[#f1f5f9] dark:border-[#24425f] bg-[#f8fafc] dark:bg-[#1a3348] text-[#94a3b8] hover:bg-[#fee2e2] dark:hover:bg-[#451a1a] hover:border-[#fca5a5] dark:hover:border-[#7f1d1d] hover:text-[#dc2626] dark:hover:text-[#f87171] cursor-pointer shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444] focus-visible:ring-offset-1"
                        title="Remove email"
                        onClick={() => handleRemoveEmail(idx)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Company Information */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-violet w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-violet"]}`}
                >
                  <Building2 size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Company Information</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Company & business related details</span>
                </div>
              </div>

              <div className="tl-auto-grid grid grid-cols-2 max-[600px]:grid-cols-1 gap-x-4 gap-y-3.5">
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Company Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter company name"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Company Name"] || ""}
                    onChange={(e) =>
                      handleValueChange("Company Name", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Business Category
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Diamond Wholesaler, Retailer"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Business Category"] || ""}
                    onChange={(e) =>
                      handleValueChange("Business Category", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Company Type
                  </label>
                  <select
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 cursor-pointer"
                    value={values["Company Type"] || ""}
                    onChange={(e) =>
                      handleValueChange("Company Type", e.target.value)
                    }
                  >
                    <option value="">Select company type</option>
                    <option value="Private Limited">Private Limited</option>
                    <option value="Public Limited">Public Limited</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Sole Proprietorship">
                      Sole Proprietorship
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Company Register No
                  </label>
                  <input
                    type="text"
                    placeholder="GSTIN / CIN / Reg No"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Company Register No"] || ""}
                    onChange={(e) =>
                      handleValueChange("Company Register No", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>

            {/* 4. Address Information */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-amber w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-amber"]}`}
                >
                  <MapPin size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Address Information</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Location details of the lead</span>
                </div>
              </div>

              <div className="tl-auto-grid grid grid-cols-2 max-[600px]:grid-cols-1 gap-x-4 gap-y-3.5">
                <div className="tl-auto-field col-full col-span-2 max-[600px]:col-span-1 flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Full Address
                  </label>
                  <input
                    type="text"
                    placeholder="Enter full address"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Address"] || ""}
                    onChange={(e) =>
                      handleValueChange("Address", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="City"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["City"] || ""}
                    onChange={(e) => handleValueChange("City", e.target.value)}
                    onBlur={() => {
                      if (values["City"]) {
                        handleValueChange(
                          "City",
                          values["City"]
                            .trim()
                            .split(/\s+/)
                            .map(
                              (w) =>
                                w.charAt(0).toUpperCase() +
                                w.slice(1).toLowerCase(),
                            )
                            .join(" "),
                        );
                      }
                    }}
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="State"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["State"] || ""}
                    onChange={(e) => handleValueChange("State", e.target.value)}
                    onBlur={() => {
                      if (values["State"]) {
                        handleValueChange(
                          "State",
                          values["State"]
                            .trim()
                            .split(/\s+/)
                            .map(
                              (w) =>
                                w.charAt(0).toUpperCase() +
                                w.slice(1).toLowerCase(),
                            )
                            .join(" "),
                        );
                      }
                    }}
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Country
                  </label>
                  <input
                    type="text"
                    placeholder="Country"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Country"] || ""}
                    onChange={(e) => handleValueChange("Country", e.target.value)}
                    onBlur={() => {
                      if (values["Country"]) {
                        handleValueChange(
                          "Country",
                          values["Country"]
                            .trim()
                            .split(/\s+/)
                            .map(
                              (w) =>
                                w.charAt(0).toUpperCase() +
                                w.slice(1).toLowerCase(),
                            )
                            .join(" "),
                        );
                      }
                    }}
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Zip Code / Postal Code
                  </label>
                  <input
                    type="text"
                    placeholder="Postal code"
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Zip Code / Postal Code"] || ""}
                    onChange={(e) =>
                      handleValueChange(
                        "Zip Code / Postal Code",
                        e.target.value,
                      )
                    }
                  />
                </div>
              </div>
            </div>

            {/* 5. Online Presence & Social Media */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-sky w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-sky"]}`}
                >
                  <Globe2 size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Social Media & Web</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Online presence and links</span>
                </div>
              </div>

              <div className="tl-auto-grid grid grid-cols-2 max-[600px]:grid-cols-1 gap-x-4 gap-y-3.5">
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Website
                  </label>
                  <input
                    type="text"
                    placeholder="https://..."
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Website"] || ""}
                    onChange={(e) =>
                      handleValueChange("Website", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 ..."
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["WhatsApp"] || ""}
                    onChange={(e) =>
                      handleValueChange("WhatsApp", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    LinkedIn URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://linkedin.com/in/..."
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["LinkedIn URL"] || ""}
                    onChange={(e) =>
                      handleValueChange("LinkedIn URL", e.target.value)
                    }
                  />
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Instagram URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://instagram.com/..."
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Instagram URL"] || ""}
                    onChange={(e) =>
                      handleValueChange("Instagram URL", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>

            {/* 6. Lead Status & Notes */}
            <div className="tl-auto-section-card bg-white dark:bg-[#142c40] border border-[#e2e8f0] dark:border-[#26435f] rounded-[14px] p-[18px_20px] flex flex-col gap-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.04)] dark:shadow-none">
              <div className="tl-auto-sec-title flex items-center gap-3 pb-3 border-b border-[#f1f5f9] dark:border-[#213c56]">
                <div
                  className={`tl-auto-sec-badge tone-slate w-9 h-9 min-w-9 min-h-9 rounded-[10px] flex items-center justify-center shrink-0 m-0 p-0 ${SECTION_BADGE_TONE_CLASSES["tone-slate"]}`}
                >
                  <FileText size={18} />
                </div>
                <div>
                  <strong className="block text-[14px] font-bold text-[#0f172a] dark:text-[#f1f5f9]">Status & Additional Details</strong>
                  <span className="tl-auto-sec-desc block text-[12px] text-[#64748b] dark:text-[#94a3b8] mt-px">Calling preferences, status and notes</span>
                </div>
              </div>

              <div className="tl-auto-grid grid grid-cols-2 max-[600px]:grid-cols-1 gap-x-4 gap-y-3.5">
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Calling Status
                  </label>
                  <select
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 cursor-pointer"
                    value={values["Calling Status"] || ""}
                    onChange={(e) =>
                      handleValueChange("Calling Status", e.target.value)
                    }
                  >
                    <option value="">Choose calling status</option>
                    <option value="Interested">Interested</option>
                    <option value="Busy">Busy</option>
                    <option value="Not Interested">Not Interested</option>
                  </select>
                </div>
                <div className="tl-auto-field flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Lead Status
                  </label>
                  <select
                    className="w-full h-10 px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 cursor-pointer"
                    value={values["Status"] || "New"}
                    onChange={(e) =>
                      handleValueChange("Status", e.target.value)
                    }
                  >
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Follow Up">Follow Up</option>
                    <option value="Converted">Converted</option>
                    <option value="Not Interested">Not Interested</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
                <div className="tl-auto-field col-full col-span-2 max-[600px]:col-span-1 flex flex-col gap-1.5">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#cbd5e1]">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Additional notes about this lead..."
                    className="w-full min-h-[72px] px-[13px] py-2 text-[13.5px] border border-[#cbd5e1] dark:border-[#26435f] rounded-[9px] bg-white dark:bg-[#0f2030] text-[#0f172a] dark:text-[#f1f5f9] font-inherit resize-y transition-all outline-none focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/12 dark:focus:border-[#60a5fa] dark:focus:ring-[#60a5fa]/20 focus-visible:border-[#2563eb] focus-visible:ring-[3px] focus-visible:ring-[#2563eb]/12 placeholder-[#94a3b8] dark:placeholder-[#64748b]"
                    value={values["Notes"] || ""}
                    onChange={(e) => handleValueChange("Notes", e.target.value)}
                  />
                </div>
              </div>
            </div>
            </div>
          </div>

          {/* Footer Actions */}
          <footer className="tl-auto-lead-footer flex items-center justify-between gap-3 p-[14px_24px] max-[760px]:p-3.5 max-[600px]:flex-col max-[600px]:items-stretch border-t border-[#eef4fb] dark:border-[#243e57] bg-white dark:bg-[#142c40] shrink-0">
            <div className="tl-auto-footer-info flex items-center gap-2 max-[600px]:justify-center">
              {detectedCount > 0 ? (
                <span className="tl-auto-count-pill inline-flex items-center gap-2 text-[13px] text-[#1e293b] dark:text-[#86efac] font-medium px-[13px] py-[5px] rounded-[20px] bg-[#f0fdf4] dark:bg-[#132e24] border border-[#bbf7d0] dark:border-[#1b533d]">
                  <span className="tl-auto-dot w-2 h-2 rounded-full bg-[#16a34a] shadow-[0_0_0_3px_rgba(22,163,74,0.2)] shrink-0"></span>
                  <strong className="text-[#15803d] dark:text-[#4ade80] font-bold">{detectedCount} details</strong> extracted automatically
                </span>
              ) : (
                <span className="tl-auto-hint-text text-[13px] text-[#64748b] dark:text-[#94a3b8]">
                  Paste or type details on the left to extract fields
                </span>
              )}
            </div>
            <div className="tl-auto-footer-actions flex items-center gap-3 max-[600px]:justify-end">
              <button
                type="button"
                className="tl-auto-cancel-btn min-h-[42px] px-5 py-[9px] rounded-[10px] text-[13.5px] font-[550] bg-white dark:bg-[#19354d] hover:bg-[#f1f5f9] dark:hover:bg-[#234563] border border-[#cbd5e1] dark:border-[#2d4f6f] text-[#475569] dark:text-[#cbd5e1] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64748b] focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={submitting}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="tl-auto-submit-btn min-h-[42px] px-6 py-[9px] rounded-[10px] text-[13.5px] font-[650] bg-[#086aff] hover:enabled:bg-[#0657d4] border border-[#086aff] text-white shadow-[0_4px_14px_rgba(8,106,255,0.25)] hover:enabled:shadow-[0_4px_16px_rgba(8,106,255,0.35)] inline-flex items-center gap-2 cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086aff] focus-visible:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{editingLead ? "Updating Lead…" : "Creating Lead…"}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>{editingLead ? "Update Lead" : "Auto-Create Lead"}</span>
                  </>
                )}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
