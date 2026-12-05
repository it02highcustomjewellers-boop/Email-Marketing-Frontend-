import { getSession } from "../Auth/local-auth";

export const getAutoDraftStorageKey = () =>
  `hcj-auto-lead-draft-v1:${getSession()?.email || "default"}`;

export function readAutoLeadDraft() {
  try {
    const raw = localStorage.getItem(getAutoDraftStorageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      delete parsed.isOpen;
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAutoLeadDraft(draft) {
  try {
    if (!draft) {
      localStorage.removeItem(getAutoDraftStorageKey());
    } else {
      const { isOpen: _isOpen, ...cleanDraft } = draft;
      localStorage.setItem(
        getAutoDraftStorageKey(),
        JSON.stringify(cleanDraft),
      );
    }
  } catch {}
}

export function clearAutoLeadDraft() {
  try {
    localStorage.removeItem(getAutoDraftStorageKey());
  } catch {}
}

export function isSamplePhoneNumber(val) {
  if (!val) return false;
  const digits = String(val).replace(/\D/g, "");
  return (
    /^(.)\1{7,}$/.test(digits) ||
    digits === "1234567890" ||
    digits === "0123456789"
  );
}

export function isSampleEmail(val) {
  if (!val) return false;
  return /^(test@example\.com|sample@example\.com|placeholder@)/i.test(String(val).trim());
}

export function extractCleanLeadContacts(lead) {
  const phones = [];
  const emails = [];
  const seenLast10 = new Set();
  const seenEmails = new Set();

  const addPhone = (rawVal, rawDial, type = "Mobile", primary = false) => {
    if (!rawVal) return;
    const digits = String(rawVal).replace(/\D/g, "");
    if (!digits) return;
    const last10 = digits.slice(-10);
    if (seenLast10.has(last10)) return;
    seenLast10.add(last10);
    phones.push({
      id: `phone-${phones.length}`,
      dial: rawDial || "+91",
      value: last10,
      type: type || "Mobile",
      primary: !!primary,
    });
  };

  const addEmail = (rawVal, type = "Work", primary = false) => {
    if (!rawVal) return;
    const trimmed = String(rawVal).trim();
    if (!trimmed || !trimmed.includes("@")) return;
    const lower = trimmed.toLowerCase();
    if (seenEmails.has(lower)) return;
    seenEmails.add(lower);
    emails.push({
      id: `email-${emails.length}`,
      value: trimmed,
      type: type || "Work",
      primary: !!primary,
    });
  };

  // 1. Structured contactMethods.phones
  if (Array.isArray(lead?.contactMethods?.phones) && lead.contactMethods.phones.length > 0) {
    lead.contactMethods.phones.forEach((p, idx) => {
      if (p?.value) {
        addPhone(p.value, p.dial, p.type, p.primary ?? idx === 0);
      }
    });
  }

  // 2. Data Contact & WhatsApp fallback / augmentation
  if (lead?.data?.Contact) {
    addPhone(lead.data.Contact, "+91", "Mobile", phones.length === 0);
  }
  if (lead?.data?.WhatsApp) {
    addPhone(lead.data.WhatsApp, "+91", "WhatsApp", false);
  }
  if (lead?.data?.Phone) {
    addPhone(lead.data.Phone, "+91", "Mobile", phones.length === 0);
  }
  if (lead?.data?.Mobile) {
    addPhone(lead.data.Mobile, "+91", "Mobile", phones.length === 0);
  }

  // Filter dummy sample numbers if real numbers exist
  let filteredPhones = phones;
  if (phones.length > 1) {
    filteredPhones = phones.filter((p) => !isSamplePhoneNumber(p.value));
  }
  if (filteredPhones.length > 0 && !filteredPhones.some((p) => p.primary)) {
    filteredPhones[0].primary = true;
  }

  // 3. Structured contactMethods.emails
  if (Array.isArray(lead?.contactMethods?.emails) && lead.contactMethods.emails.length > 0) {
    lead.contactMethods.emails.forEach((e, idx) => {
      if (e?.value) {
        addEmail(e.value, e.type, e.primary ?? idx === 0);
      }
    });
  }
  if (lead?.data?.Email) {
    addEmail(lead.data.Email, "Work", emails.length === 0);
  }

  let filteredEmails = emails;
  if (emails.length > 1) {
    filteredEmails = emails.filter((e) => !isSampleEmail(e.value));
  }
  if (filteredEmails.length > 0 && !filteredEmails.some((e) => e.primary)) {
    filteredEmails[0].primary = true;
  }

  return { phones: filteredPhones, emails: filteredEmails };
}

export function leadToRawText(lead) {
  if (!lead) return "";
  const lines = [];
  const fullName = lead.data?.["Full Name"] || "";
  if (fullName) lines.push(`Full Name: ${fullName}`);

  // Contact methods / phones
  const contacts = extractCleanLeadContacts(lead);
  contacts.phones.forEach((p, i) => {
    const val = `${p.dial ? p.dial + " " : ""}${p.value || ""}`.trim();
    if (val) lines.push(`${i === 0 ? "Contact" : "Alternate Contact"}: ${val}`);
  });

  // Emails
  contacts.emails.forEach((e, i) => {
    if (e.value && e.value.trim()) {
      lines.push(`${i === 0 ? "Email" : "Alternate Email"}: ${e.value.trim()}`);
    }
  });

  // Other data fields
  if (lead.data) {
    const skip = new Set([
      "Full Name",
      "full Name",
      "First Name",
      "Middle Name",
      "Last Name",
      "Contact",
      "contact",
      "Phone",
      "phone",
      "Phone Number",
      "Contact Number",
      "Mobile",
      "mobile",
      "WhatsApp",
      "whatsapp",
      "Alternate Contact",
      "Alt Contact",
      "Email",
      "email",
      "Alternate Email",
      "Alt Email",
      "Status",
      "Lead ID",
      "Quick Contact",
      "Added",
      "Added On",
      "_id",
      "createdAt",
      "updatedAt",
      "__v",
    ]);
    Object.entries(lead.data).forEach(([key, val]) => {
      if (skip.has(key)) return;
      if (val !== undefined && val !== null && String(val).trim()) {
        lines.push(`${key}: ${String(val).trim()}`);
      }
    });
  }

  // Status
  const status = lead.status || lead.data?.Status || lead.data?.["Lead Status"];
  if (status) {
    lines.push(`Status: ${status}`);
  }

  return lines.join("\n");
}

