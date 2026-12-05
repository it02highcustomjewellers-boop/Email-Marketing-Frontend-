import { getSession } from "../Auth/local-auth";

export const getTableStorageKey = () =>
  `hcj-raw-data-visible-columns-v1:${getSession()?.email || "signed-out"}`;

export function readSavedTableColumns() {
  try {
    const raw = localStorage.getItem(getTableStorageKey());
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let mapped = parsed.map((c) => (c === "Added" ? "Added On" : c));
        if (
          !mapped.includes("Local Time & Date") &&
          localStorage.getItem("hcj-user-ticked-local-time") !== "false"
        ) {
          mapped.push("Local Time & Date");
        }
        return mapped;
      }
    }
  } catch {}
  return ["Full Name", "Company Name", "City", "Status", "Local Time & Date"];
}

export function saveTableColumnsToStorage(columnsList) {
  try {
    localStorage.setItem(getTableStorageKey(), JSON.stringify(columnsList));
    if (columnsList.includes("Lead ID")) {
      localStorage.setItem("hcj-user-ticked-lead-id", "true");
    } else {
      localStorage.removeItem("hcj-user-ticked-lead-id");
    }
    if (columnsList.includes("Source")) {
      localStorage.setItem("hcj-user-ticked-source", "true");
    } else {
      localStorage.removeItem("hcj-user-ticked-source");
    }
    if (columnsList.includes("Added On")) {
      localStorage.setItem("hcj-user-ticked-added-on", "true");
    } else {
      localStorage.removeItem("hcj-user-ticked-added-on");
    }
    if (columnsList.includes("Local Time & Date")) {
      localStorage.setItem("hcj-user-ticked-local-time", "true");
    } else {
      localStorage.setItem("hcj-user-ticked-local-time", "false");
    }
    window.dispatchEvent(new Event("lead-headers-changed"));
    window.dispatchEvent(new Event("crm-leads-updated"));
  } catch {}
}

