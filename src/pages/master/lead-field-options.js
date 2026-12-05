// Storage and retrieval of options for Select-type fields in Lead Form
export const DEFAULT_SELECT_OPTIONS = {
  "Company Type": [
    "Private Limited",
    "Public Limited",
    "Partnership",
    "Sole Proprietorship",
    "Other",
  ],
  Gender: ["Male", "Female", "Others", "Prefer not to say"],
  "Calling Status": ["Busy", "Interested", "Not Interested"],
  "Address Type": ["Office", "Home", "Other"],
  "Status": ["New", "Follow Up", "Qualified", "Converted", "Lost"],
};

const STORAGE_KEY = "hcj-select-field-options-v1";

export function getAllSelectOptions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SELECT_OPTIONS };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (
        parsed.day &&
        Array.isArray(parsed.day) &&
        parsed.day.includes("Monday") &&
        parsed.day.includes("Sunday")
      ) {
        delete parsed.day;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        } catch {}
      }
    }
    const result = { ...DEFAULT_SELECT_OPTIONS };
    for (const key in parsed) {
      if (Array.isArray(parsed[key])) {
        const base = DEFAULT_SELECT_OPTIONS[key] || [];
        const merged = [...base];
        parsed[key].forEach((item) => {
          if (!merged.includes(item)) merged.push(item);
        });
        result[key] = merged;
      }
    }
    // Also include any custom keys that weren't in default
    for (const key in parsed) {
      if (!result[key] && Array.isArray(parsed[key])) {
        result[key] = parsed[key];
      }
    }
    return result;
  } catch {
    return { ...DEFAULT_SELECT_OPTIONS };
  }
}

export function getSelectOptions(fieldName) {
  const all = getAllSelectOptions();
  return all[fieldName] || DEFAULT_SELECT_OPTIONS[fieldName] || [];
}

export function addSelectOption(fieldName, newOption) {
  const trimmed = typeof newOption === "string" ? newOption.trim() : "";
  if (!trimmed || !fieldName) return getSelectOptions(fieldName);

  const all = getAllSelectOptions();
  const current = all[fieldName] || DEFAULT_SELECT_OPTIONS[fieldName] || [];
  if (!current.includes(trimmed)) {
    const updated = [...current, trimmed];
    all[fieldName] = updated;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {}
    window.dispatchEvent(
      new CustomEvent("hcj-select-options-updated", {
        detail: { fieldName, options: updated },
      })
    );
    return updated;
  }
  return current;
}

export function removeSelectOption(fieldName, optionToRemove) {
  if (!fieldName || !optionToRemove) return getSelectOptions(fieldName);
  const all = getAllSelectOptions();
  const current = all[fieldName] || DEFAULT_SELECT_OPTIONS[fieldName] || [];
  const updated = current.filter((opt) => opt !== optionToRemove);
  all[fieldName] = updated;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {}
  window.dispatchEvent(
    new CustomEvent("hcj-select-options-updated", {
      detail: { fieldName, options: updated },
    })
  );
  return updated;
}

export function setSelectOptions(fieldName, optionsList) {
  if (!fieldName || !Array.isArray(optionsList)) return;
  const all = getAllSelectOptions();
  all[fieldName] = optionsList;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {}
  window.dispatchEvent(
    new CustomEvent("hcj-select-options-updated", {
      detail: { fieldName, options: optionsList },
    })
  );
}
