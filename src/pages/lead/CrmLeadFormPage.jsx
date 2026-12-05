import { importantDatesPayload } from "./lead-save-payload";
import { ApplePlatformIcon, AndroidPlatformIcon } from "./MobilePlatformIcons";
import RepeatableContactFields from "./RepeatableContactFields";
import { apiRequest } from "../../lib/api";
import { parseAddress, lookupGlobalAddress } from "./address-parser";
import { getSession } from "../Auth/local-auth";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";

const AndroidContactPreview = lazy(() => import("./AndroidContactPreview"));
const DesktopLeadPreview = lazy(() => import("./DesktopLeadPreview"));
const PersonalSketchForm = lazy(() => import("./PersonalSketchForm"));
const IphoneContactPreview = lazy(() => import("./IphoneContactPreview"));
import {
  AlertCircle,
  CalendarDays,
  Check,
  FileText,
  Globe2,
  Hash,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  Table2,
  UserRound,
  Copy,
  Eye,
  Layers,
  BriefcaseBusiness,
  Building2,
  Heart,
  Smartphone,
  Monitor,
  Signal,
  Wifi,
  BatteryMedium,
  UserRoundPlus,
  CornerDownRight,
} from "lucide-react";
import { groups, extraGroups } from "../master/lead-field-groups";
import { readColumnSettings } from "../master/lead-column-settings";
import {
  loadPublishedSchema,
  createDefaultSchema,
  buildSubmissionPayload,
  isFieldVisible,
  resolveIcon,
} from "../../lib/lead-form-schema";
import UniversalDropdown from "../../components/UniversalDropdown";
import { getAllSelectOptions } from "../master/lead-field-options";

const SECTION_TONE_CLASSES = {
  blue: "bg-[#ecf4ff] text-[#3988ea] dark:bg-[#203f58] dark:text-[#9dc9f1]",
  sky: "bg-[#ecf4ff] text-[#3988ea] dark:bg-[#203f58] dark:text-[#9dc9f1]",
  teal: "bg-[#eaf9f1] text-[#38a977] dark:bg-[#193e38] dark:text-[#8ed5b8]",
  violet: "bg-[#f3edfc] text-[#9566d5] dark:bg-[#343352] dark:text-[#c0a7eb]",
  rose: "bg-[#fff0f0] text-[#e67a84] dark:bg-[#443240] dark:text-[#e7a4af]",
  red: "bg-[#fff0f0] text-[#e67a84] dark:bg-[#443240] dark:text-[#e7a4af]",
  orange: "bg-[#fff2e8] text-[#db945b] dark:bg-[#3f2f22] dark:text-[#f4ba87]",
  gold: "bg-[#fff8e4] text-[#c39d39] dark:bg-[#3b341f] dark:text-[#edd282]",
  default: "bg-[#ecf4ff] text-[#3988ea] dark:bg-[#203f58] dark:text-[#9dc9f1]",
};

const STATUS_ALERT_CLASSES = {
  error: "bg-[#fef2f2] dark:bg-[#381a1c] text-[#dc2626] dark:text-[#f87171] border-[#fecaca] dark:border-[#5c2427]",
  success: "bg-[#ecfdf5] dark:bg-[#132d24] text-[#059669] dark:text-[#34d399] border-[#a7f3d0] dark:border-[#1d523f]",
  info: "bg-[#eff6ff] dark:bg-[#152a45] text-[#2563eb] dark:text-[#60a5fa] border-[#bfdbfe] dark:border-[#1e4472]",
  default: "bg-[#eff6ff] dark:bg-[#152a45] text-[#2563eb] dark:text-[#60a5fa] border-[#bfdbfe] dark:border-[#1e4472]",
};

const descriptions = {
  person: "Basic details about the lead.",
  contact: "Reach out details for the lead.",
  company: "Company related details.",
  address: "Location details of the lead.",
  social: "Online presence and website.",
  source: "How did you get this lead?",
  assignment: "Lead ownership and assignment.",
  additional: "Additional details about the lead.",
  calling: "Calling preferences and status.",
};
function fieldIcon(field) {
  if (field === "Lead ID") return Hash;
  if (field === "Email") return Mail;
  if (/Company|Business Category/.test(field)) return Building2;
  if (field === "Marital Status") return Heart;
  if (/Industry|Designation/.test(field)) return BriefcaseBusiness;
  if (/Contact|WhatsApp/.test(field)) return Phone;
  if (/Name|Assigned/.test(field)) return UserRound;
  if (/Date/.test(field)) return CalendarDays;
  if (/URL|Website/.test(field)) return Globe2;
  if (/Address|Country|State|City|Area|Street|Zip/.test(field)) return MapPin;
  return FileText;
}
const draftStorageKey = () => `hcj-crm-lead-draft-v1:${getSession()?.email || "default"}`;

function readDraft() {
  try {
    const raw = localStorage.getItem(draftStorageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed;
  } catch {}
  return null;
}

function splitFullName(fullName, selected = []) {
  const active = selected?.length ? selected : ["First Name", "Middle Name", "Last Name"];
  const hasFirst = active.includes("First Name");
  const hasMiddle = active.includes("Middle Name");
  const hasLast = active.includes("Last Name");

  if (!hasFirst && !hasMiddle && !hasLast) return {};

  const trimmed = (fullName || "").trim();
  const empty = {};
  if (hasFirst) empty["First Name"] = "";
  if (hasMiddle) empty["Middle Name"] = "";
  if (hasLast) empty["Last Name"] = "";

  if (!trimmed) {
    return empty;
  }

  const parts = trimmed.split(/\s+/).filter(Boolean);
  const result = { ...empty };

  if (hasFirst && hasMiddle && hasLast) {
    if (parts.length === 1) {
      result["First Name"] = parts[0];
    } else if (parts.length === 2) {
      result["First Name"] = parts[0];
      result["Last Name"] = parts[1];
    } else {
      result["First Name"] = parts[0];
      result["Middle Name"] = parts.slice(1, -1).join(" ");
      result["Last Name"] = parts[parts.length - 1];
    }
  } else if (hasFirst && hasLast) {
    if (parts.length === 1) {
      result["First Name"] = parts[0];
    } else {
      result["First Name"] = parts[0];
      result["Last Name"] = parts.slice(1).join(" ");
    }
  } else if (hasFirst && hasMiddle) {
    if (parts.length === 1) {
      result["First Name"] = parts[0];
    } else {
      result["First Name"] = parts[0];
      result["Middle Name"] = parts.slice(1).join(" ");
    }
  } else if (hasFirst) {
    result["First Name"] = trimmed;
  } else if (hasLast) {
    result["Last Name"] = trimmed;
  } else if (hasMiddle) {
    result["Middle Name"] = trimmed;
  }

  return result;
}

export default function CrmLeadFormPage({ onNavigate }) {
  const [initialDraft] = useState(readDraft);
  const [settings, setSettings] = useState(readColumnSettings);
  const [values, setValues] = useState(() => {
    const initial = initialDraft?.values || {};
    if (initial["Full Name"] && !initial["First Name"] && !initial["Last Name"]) {
      const splits = splitFullName(initial["Full Name"], readColumnSettings().selected);
      Object.assign(initial, splits);
    }
    if (initial["Address"] && (!initial["City"] || !initial["State"])) {
      const parsed = parseAddress(initial["Address"]);
      for (const [k, v] of Object.entries(parsed)) {
        if (v && !initial[k]) {
          initial[k] = v;
        }
      }
    }
    return initial;
  });
  const freshContacts = () => ({ emails: [], phones: [] });
  const [contactMethods, setContactMethods] = useState(
    () => initialDraft?.contactMethods || freshContacts(),
  );
  const [profilePhoto, setProfilePhoto] = useState(
    () => initialDraft?.profilePhoto || "",
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const [contactDrafts, setContactDrafts] = useState({ emails: false, phones: false });
  const [responsiveTab, setResponsiveTab] = useState("form");
  const formScrollPos = useRef(0);
  const addressLookupTimer = useRef(null);
  const toggleQuickPreview = () => {
    if (responsiveTab === "preview") {
      setResponsiveTab("form");
      setTimeout(() => {
        window.scrollTo({ top: formScrollPos.current, behavior: "smooth" });
      }, 50);
    } else {
      formScrollPos.current = window.scrollY;
      setResponsiveTab("preview");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [statusType, setStatusType] = useState("info");
  const getEditingId = () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('edit') || urlParams.get('id') || sessionStorage.getItem('hcj-edit-lead-id') || null;
    } catch {
      return null;
    }
  };
  const [editingLeadId] = useState(getEditingId);
  const [leadId, setLeadId] = useState(
    () => initialDraft?.leadId || `LD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
  );
  const [selectOptionsMap, setSelectOptionsMap] = useState(getAllSelectOptions);
  const [leadFormSchema, setLeadFormSchema] = useState(null);
  const [schemaVersion, setSchemaVersion] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const update = () => setSettings(readColumnSettings());
    const syncOptions = () => setSelectOptionsMap(getAllSelectOptions());
    window.addEventListener("lead-headers-changed", update);
    window.addEventListener("lead-headers-changed", syncOptions);
    window.addEventListener("hcj-select-options-updated", syncOptions);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("lead-headers-changed", update);
      window.removeEventListener("lead-headers-changed", syncOptions);
      window.removeEventListener("hcj-select-options-updated", syncOptions);
      window.removeEventListener("storage", update);
    };
  }, []);

  // Load published schema or historical version for editing. New leads also
  // refresh when Lead Master publishes a new version in another workspace tab.
  useEffect(() => {
    let active = true;
    if (!editingLeadId) {
      const loadCurrentPublishedSchema = () => loadPublishedSchema()
        .then((res) => {
          if (active && res?.schema) {
            setLeadFormSchema(res.schema);
            setSchemaVersion(res.version);
          }
        })
        .catch(() => {});
      loadCurrentPublishedSchema();
      window.addEventListener("lead-schema-published", loadCurrentPublishedSchema);
      return () => {
        active = false;
        window.removeEventListener("lead-schema-published", loadCurrentPublishedSchema);
      };
    } else {
      apiRequest('/leads/' + editingLeadId)
        .then(async (res) => {
          if (!active || !res?.lead) return;
          const lead = res.lead;

          // If versioned and not legacySchema, fetch its exact historical snapshot
          if (lead.formVersion && !lead.legacySchema) {
            try {
              const hist = await loadPublishedSchema(lead.formVersion);
              if (active && hist?.schema) {
                setLeadFormSchema(hist.schema);
                setSchemaVersion(hist.version);
              }
            } catch {
              // Fallback to published
              loadPublishedSchema().then((r) => { if (active && r?.schema) { setLeadFormSchema(r.schema); setSchemaVersion(r.version); } }).catch(() => {});
            }
          } else {
            loadPublishedSchema().then((r) => { if (active && r?.schema) { setLeadFormSchema(r.schema); setSchemaVersion(r.version); } }).catch(() => {});
          }

          const merged = {};
          if (lead.data && typeof lead.data === 'object') {
            Object.assign(merged, lead.data);
          }
          if (lead.customData && typeof lead.customData === 'object') {
            for (const [k, v] of Object.entries(lead.customData)) {
              merged[k] = v;
            }
          }
          if (active) {
            setValues((curr) => ({ ...curr, ...merged }));
            if (lead.leadId) setLeadId(lead.leadId);
            if (lead.profilePhoto) setProfilePhoto(lead.profilePhoto);
            if (lead.contactMethods && (lead.contactMethods.emails?.length || lead.contactMethods.phones?.length)) {
              setContactMethods({
                emails: lead.contactMethods.emails || [],
                phones: lead.contactMethods.phones || [],
              });
            }
          }
        })
        .catch((err) => {
          if (active) {
            setStatusType('error');
            setStatus(err.message || 'Could not load lead for editing');
          }
        });
    }
    return () => { active = false; };
  }, [editingLeadId]);

  const getFieldType = (fieldName) => {
    if (leadFormSchema?.fields?.length) {
      const f = leadFormSchema.fields.find((x) => x.label === fieldName || x.key === fieldName);
      if (f) {
        const raw = (f.rawType || f.type || 'text').toString().toLowerCase();
        return raw === 'select' ? 'Select' : raw[0].toUpperCase() + raw.slice(1);
      }
    }
    if (settings?.fieldTypes?.[fieldName]) return settings.fieldTypes[fieldName];
    try {
      const raw = localStorage.getItem("hcj-custom-field-types");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed[fieldName]) return parsed[fieldName];
      }
    } catch {}
    if (selectOptionsMap[fieldName]) return "Select";
    return null;
  };

  const parentMap = useMemo(() => {
    if (leadFormSchema?.fields?.length) {
      const map = {};
      const allF = leadFormSchema.fields;
      for (const f of allF) {
        if (f.parentFieldId) {
          const parent = allF.find((p) => p.id === f.parentFieldId);
          if (parent) map[f.label] = parent.label;
        }
      }
      return map;
    }
    let custom = settings?.parents || {};
    try {
      const raw = localStorage.getItem("hcj-custom-parent-map");
      if (raw) custom = { ...custom, ...JSON.parse(raw) };
    } catch {}
    return {
      "First Name": "Full Name",
      "Middle Name": "Full Name",
      "Last Name": "Full Name",
      "Address Type": "Address",
      "Country": "Address",
      "State": "Address",
      "City": "Address",
      "Area": "Address",
      "Street": "Address",
      "Zip Code / Postal Code": "Address",
      ...custom,
    };
  }, [leadFormSchema, settings?.parents]);

  useEffect(() => {
    if (editingLeadId) return;
    try {
      const key = draftStorageKey();
      const hasContent =
        Boolean(profilePhoto) ||
        (contactMethods.emails && contactMethods.emails.length > 0) ||
        (contactMethods.phones && contactMethods.phones.length > 0) ||
        Object.values(values).some((v) => typeof v === "string" ? v.trim() : Boolean(v));

      if (hasContent) {
        localStorage.setItem(
          key,
          JSON.stringify({ values, profilePhoto, contactMethods, leadId }),
        );
      } else {
        localStorage.removeItem(key);
      }
    } catch {}
  }, [values, profilePhoto, contactMethods, leadId, editingLeadId]);

  const sections = useMemo(() => {
    const SYSTEM_AUTO_FIELDS = new Set(["Lead ID", "Added On", "Local Time & Date"]);

    if (leadFormSchema?.categories?.length) {
      return leadFormSchema.categories
        .filter((c) => c.status !== 'archived')
        .map((c) => {
          let sourceFields = c.fields;
          if (!Array.isArray(sourceFields) || sourceFields.length === 0) {
            sourceFields = (leadFormSchema.fields || []).filter(
              (f) =>
                f.categoryId === c.id ||
                f.categoryId === c.key ||
                (f.categoryName && f.categoryName.toLowerCase() === c.name?.toLowerCase()) ||
                (c.id === 'system_category_personal' && (f.categoryId === 'person' || f.categoryId === 'personal')) ||
                (c.key === 'person' && f.categoryId === 'system_category_personal') ||
                (c.id === 'system_category_contact' && f.categoryId === 'contact') ||
                (c.key === 'contact' && f.categoryId === 'system_category_contact') ||
                (c.id === 'system_category_company' && f.categoryId === 'company') ||
                (c.key === 'company' && f.categoryId === 'system_category_company') ||
                (c.id === 'system_category_address' && f.categoryId === 'address') ||
                (c.key === 'address' && f.categoryId === 'system_category_address')
            );
          }

          // Some older published-schema responses retain the category but
          // omit its nested fields.  Lead Master stores a version-matched
          // published selection locally, so supplement that incomplete
          // response without resurrecting an old configuration.
          const publishedVersionMatches = String(settings?.publishedVersion ?? '') === String(schemaVersion ?? '');
          const categoryKey = c.key || c.id;
          const configuredNames = publishedVersionMatches
            ? (settings?.fields?.[categoryKey] || [])
            : [];
          if (configuredNames.length) {
            const presentNames = new Set((sourceFields || []).map((field) => field.label || field.name || field.key));
            const defaultFields = createDefaultSchema().fields;
            const missingFields = configuredNames
              .filter((name) => !presentNames.has(name))
              .map((name, index) => {
                const defaultField = defaultFields.find((field) => field.label === name || field.key === name);
                return defaultField
                  ? { ...defaultField, categoryId: c.id, categoryName: c.name, showInForm: true }
                  : { id: `cached_${categoryKey}_${index}`, key: name, label: name, name, categoryId: c.id, categoryName: c.name, order: (sourceFields || []).length + index, showInForm: true, status: 'active' };
              });
            sourceFields = [...(sourceFields || []), ...missingFields];
          }
          const catFields = (sourceFields || [])
            .filter((f) => {
              if (f.status === 'archived' || SYSTEM_AUTO_FIELDS.has(f.label)) return false;
              const isSelectedInSettings = Array.isArray(settings?.selected) && settings.selected.includes(f.label || f.name);
              const isShown = typeof f.showInForm === 'boolean'
                ? (f.showInForm || isSelectedInSettings)
                : (f.selected !== false || isSelectedInSettings);
              return isShown;
            })
            .filter((f) => isFieldVisible(f, values, leadFormSchema.fields));
          return {
            id: c.key || c.id,
            title: c.name,
            icon: resolveIcon(c.icon),
            tone: c.tone || 'blue',
            fields: catFields.map((f) => f.label),
            fieldObjects: catFields,
          };
        })
        .filter((group) => group.fields.length > 0);
    }

    const deletedSet = new Set([
      ...(settings.deleted || []),
      ...(() => {
        try {
          const raw = localStorage.getItem("hcj-deleted-fields");
          return raw ? JSON.parse(raw) : [];
        } catch {
          return [];
        }
      })(),
    ]);

    const selected = new Set(
      (settings.selected || []).filter((f) => !deletedSet.has(f) && !SYSTEM_AUTO_FIELDS.has(f)),
    );

    const all = [
      ...groups,
      ...extraGroups,
      ...settings.categories.map((category) => ({ ...category, icon: Table2 })),
    ].map((group) => ({
      ...group,
      fields: [
        ...new Set([...group.fields, ...(settings.fields[group.id] ?? [])]),
      ].filter((field) => selected.has(field) && !deletedSet.has(field) && !SYSTEM_AUTO_FIELDS.has(field)),
    }));

    return all.filter((group) => group.fields.length);
  }, [leadFormSchema, values, settings, schemaVersion]);

  // Immediately purge deleted fields from form values and draft
  useEffect(() => {
    const deletedSet = new Set([
      ...(settings.deleted || []),
      ...(() => {
        try {
          const raw = localStorage.getItem("hcj-deleted-fields");
          return raw ? JSON.parse(raw) : [];
        } catch {
          return [];
        }
      })(),
    ]);
    if (deletedSet.size > 0) {
      setValues((curr) => {
        let changed = false;
        const next = { ...curr };
        for (const k of Object.keys(next)) {
          if (deletedSet.has(k)) {
            delete next[k];
            changed = true;
          }
        }
        return changed ? next : curr;
      });
    }
  }, [settings]);
  const updateField = (field, value) => {
    setStatus("");
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (field === "Full Name") {
        const splits = splitFullName(value, settings.selected);
        Object.assign(next, splits);
      } else if (["First Name", "Middle Name", "Last Name"].includes(field)) {
        const activeNames = ["First Name", "Middle Name", "Last Name"].filter((name) =>
          settings.selected?.length ? settings.selected.includes(name) : true,
        );
        const nameParts = activeNames
          .map((name) => (name === field ? value : (next[name] ?? "")))
          .map((str) => (typeof str === "string" ? str.trim() : ""))
          .filter(Boolean);
        next["Full Name"] = nameParts.join(" ");
      } else if (field === "Address") {
        const trimmed = (value || "").trim();
        if (!trimmed) {
          // When address is removed, clear all other address fields
          next["Country"] = "";
          next["State"] = "";
          next["City"] = "";
          next["Area"] = "";
          next["Zip Code / Postal Code"] = "";
          next["Street"] = "";
        } else {
          const parsed = parseAddress(value);
          for (const [k, v] of Object.entries(parsed)) {
            if (v) {
              next[k] = v;
            }
          }
        }
      } else if (field === "Zip Code / Postal Code") {
        const pin = (value || "").trim();
        if (pin) {
          const parsed = parseAddress(pin);
          if (parsed.State && !next["State"]) next["State"] = parsed.State;
          if (parsed.Country && !next["Country"]) next["Country"] = parsed.Country;
        }
      }
      return next;
    });

    // Global address search & lookup (debounced to avoid unnecessary network calls)
    const trimmedVal = (value || "").trim();
    if (addressLookupTimer.current) {
      clearTimeout(addressLookupTimer.current);
      addressLookupTimer.current = null;
    }

    if ((field === "Address" && trimmedVal.length >= 4) || (field === "Zip Code / Postal Code" && trimmedVal.length >= 3)) {
      addressLookupTimer.current = setTimeout(() => {
        lookupGlobalAddress(trimmedVal).then((data) => {
          if (!data) return;
          setValues((curr) => {
            // Ensure address wasn't cleared while lookup was in flight
            if (field === "Address" && !(curr["Address"] || "").trim()) return curr;
            const enriched = { ...curr };
            let changed = false;
            if (data.country && !enriched["Country"]) {
              enriched["Country"] = data.country;
              changed = true;
            }
            if (data.state && !enriched["State"]) {
              enriched["State"] = data.state;
              changed = true;
            }
            if (data.city && !enriched["City"]) {
              enriched["City"] = data.city;
              changed = true;
            }
            if (data.area && !enriched["Area"]) {
              enriched["Area"] = data.area;
              changed = true;
            }
            if (data.postalCode && !enriched["Zip Code / Postal Code"]) {
              enriched["Zip Code / Postal Code"] = data.postalCode;
              changed = true;
            }
            if (data.street && !enriched["Street"]) {
              enriched["Street"] = data.street;
              changed = true;
            }
            return changed ? enriched : curr;
          });
        });
      }, 450);
    }
  };
  const reset = () => {
    try {
      localStorage.removeItem(draftStorageKey());
    } catch {}
    setContactDrafts({ emails: false, phones: false });
    setProfilePhoto("");
    setLeadId(`LD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
    setValues({});
    setContactMethods(freshContacts());
    setStatus("");
  };
  const save = async (event) => {
    event.preventDefault();
    if (saving || photoBusy) return;
    if (Object.values(contactDrafts).some(Boolean)) {
      setStatusType("error");
      setStatus("You have an unsaved contact draft. Save or cancel it before saving the lead.");
      return;
    }
    setSaving(true);
    setStatus("");
    setFieldErrors({});

    // Client-side required field check on visible fields
    if (leadFormSchema?.fields?.length) {
      const missing = [];
      const errs = {};
      for (const f of leadFormSchema.fields) {
        if (f.status === 'archived' || !f.showInForm || f.label === 'Lead ID') continue;
        if (f.required && isFieldVisible(f, values, leadFormSchema.fields)) {
          const val = values[f.label] !== undefined ? values[f.label] : values[f.key];
          if (val === undefined || val === null || (typeof val === 'string' && val.trim() === '')) {
            missing.push(f.label);
            errs[f.key] = `${f.label} is required`;
            errs[f.label] = `${f.label} is required`;
          }
        }
      }
      if (missing.length > 0) {
        setSaving(false);
        setStatusType("error");
        setStatus(`Please fill in required fields: ${missing.join(', ')}`);
        setFieldErrors(errs);
        return;
      }
    }

    let payload;
    if (leadFormSchema) {
      payload = buildSubmissionPayload(leadFormSchema, values, {
        profilePhoto,
        contactMethods: {
          emails: contactMethods.emails.filter((r) => r.value.trim()),
          phones: contactMethods.phones.filter((r) => r.value.trim()),
        },
        importantDates: values["Special Date"] ? importantDatesPayload(values["Special Date"]) : [],
        editingLeadId,
      });
    } else {
      const selectedSet = new Set(settings.selected);
      const data = Object.fromEntries(
        sections
          .flatMap((group) => group.fields)
          .filter((field) => field !== "Lead ID" && selectedSet.has(field))
          .map((field) => {
            let val = values[field] ?? "";
            if (typeof val === "string") {
              val = val.trim();
              if (["City", "State", "Country"].includes(field) && val) {
                val = val
                  .split(/\s+/)
                  .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
                  .join(" ");
              }
            }
            return [field, val];
          }),
      );
      payload = {
        data,
        profilePhoto,
        importantDates: settings.selected.includes("Special Date")
          ? importantDatesPayload(values["Special Date"])
          : [],
        contactMethods: {
          emails: settings.selected.includes("Email")
            ? contactMethods.emails
                .filter((row) => row.value.trim())
                .map(({ value, type, primary }) => ({
                  value: value.trim(),
                  type,
                  primary,
                }))
            : [],
          phones: settings.selected.includes("Contact")
            ? contactMethods.phones
                .filter((row) => row.value.trim())
                .map(({ value, dial, type, primary }) => ({
                  value: value.trim(),
                  dial,
                  type,
                  primary,
                }))
            : [],
        },
      };
    }

    const method = editingLeadId ? 'PUT' : 'POST';
    const endpoint = editingLeadId ? `/leads/${editingLeadId}` : '/leads';
    try {
      const result = await apiRequest(endpoint, {
        method,
        body: payload,
      });
      try {
        if (!editingLeadId) localStorage.removeItem(draftStorageKey());
      } catch {}
      setStatusType("success");
      setStatus(`Lead ${editingLeadId ? 'updated' : 'saved'} successfully. ${result.lead?.leadId || ''}`);
      window.dispatchEvent(new Event("crm-leads-updated"));
      if (editingLeadId) {
        try {
          sessionStorage.removeItem('hcj-edit-lead-id');
          sessionStorage.removeItem('hcj-auto-modal-open');
        } catch {}
        setTimeout(() => {
          if (onNavigate) onNavigate('/crm/total-lead');
        }, 1200);
      } else {
        setValues({});
        setContactMethods(freshContacts());
        setProfilePhoto("");
        setLeadId(`LD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
      }
    } catch (error) {
      setStatusType("error");
      if (error.data?.errors && Array.isArray(error.data.errors)) {
        const errs = {};
        for (const e of error.data.errors) {
          const k = e.key || e.fieldId || e.label;
          if (k) errs[k] = e.message;
        }
        setFieldErrors(errs);
      }
      setStatus(error.message || `Could not ${editingLeadId ? 'update' : 'save'} the lead. Please try again.`);
    } finally {
      setSaving(false);
    }
  };
  const [previewDevice, setPreviewDevice] = useState("mobile");
  const [mobilePlatform,setMobilePlatform]=useState("iphone");
  const allFormFields = useMemo(() => {
    const list = sections.flatMap((g) => g.fields).filter((f) => !["Lead ID", "Added On", "Local Time & Date"].includes(f));
    return list.length > 0 ? list : (settings.selected || []).filter((f) => !["Lead ID", "Added On", "Local Time & Date"].includes(f));
  }, [sections, settings.selected]);
  const completed = allFormFields.filter(
    (field) => values[field] !== undefined && values[field] !== null && String(values[field]).trim() !== "",
  ).length;
  const totalFields = Math.max(1, allFormFields.length);
  const progressPercent = Math.min(
    100,
    Math.round((completed / totalFields) * 100),
  );
  const name = values["Full Name"]?.trim() || "Full Name";
  const firstName = settings.selected.includes("First Name")
    ? values["First Name"]?.trim()
    : "";
  const lastName = settings.selected.includes("Last Name")
    ? values["Last Name"]?.trim()
    : "";
  const fullNameParts = (values["Full Name"]?.trim() || "")
    .split(/\s+/)
    .filter((part) => /\p{L}|\p{N}/u.test(part));
  const initialOf = (value) => value?.match(/[\p{L}\p{N}]/u)?.[0] || "";
  const initials = (
    firstName || lastName
      ? initialOf(firstName) + initialOf(lastName)
      : initialOf(fullNameParts[0]) +
        (fullNameParts.length > 1 ? initialOf(fullNameParts.at(-1)) : "")
  ).toUpperCase();

  const isPersonalGroup = (g) =>
    g && (g.id === "person" || g.id === "system_category_person" || g.key === "person" || String(g.title || "").toLowerCase().includes("personal") || String(g.title || "").toLowerCase().includes("person"));
  const isContactGroup = (g) =>
    g && (g.id === "contact" || g.id === "system_category_contact" || g.key === "contact" || String(g.title || "").toLowerCase().includes("contact"));

  const personalGroup = sections.find(isPersonalGroup);
  const contactGroup = sections.find(isContactGroup);
  const otherGroups = sections.filter(
    (g) => !isPersonalGroup(g) && !isContactGroup(g),
  );

  const MobileContactPreview =
    mobilePlatform === "android"
      ? AndroidContactPreview
      : IphoneContactPreview;

  return (
    <form
      className="crm-entry-page crm-preview-layout box-border w-full min-h-screen p-3 min-[481px]:p-4 min-[901px]:p-6 text-[#102a56] dark:text-[#d8e5f5] bg-[#f8fbff] dark:bg-[#071624] bg-[radial-gradient(circle_at_95%_0,#654aff12,transparent_420px)] dark:bg-[radial-gradient(circle_at_95%_0,rgba(56,189,248,0.08),transparent_420px)] font-sans"
      onSubmit={save}
    >
      {/* MOBILE / TABLET VIEW SWITCHER TABS */}
      <div
        className="hidden max-[1024px]:flex items-center justify-center gap-2 mb-5 p-1.5 w-full max-w-[420px] mx-auto bg-[#eef4fb] dark:bg-[#1e293b] border border-[#d8e5f5] dark:border-[#334155] rounded-[14px]"
        role="tablist"
        aria-label="Lead form and preview view switcher"
      >
        <button
          type="button"
          role="tab"
          aria-selected={responsiveTab === "form"}
          className={`flex-1 inline-flex items-center justify-center gap-2 h-[42px] px-4 border-0 rounded-[10px] text-[13.5px] cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
            responsiveTab === "form"
              ? "bg-white dark:bg-[#0f172a] text-[#2563eb] dark:text-[#60a5fa] font-bold shadow-[0_3px_12px_rgba(37,99,235,0.15),0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.4),0_0_0_1px_#2563eb]"
              : "bg-transparent text-[#64748b] dark:text-[#94a3b8] font-semibold hover:text-[#1e3a8a] dark:hover:text-[#f1f5f9]"
          }`}
          onClick={() => {
            if (responsiveTab !== "form") {
              setResponsiveTab("form");
              setTimeout(() => {
                window.scrollTo({
                  top: formScrollPos.current,
                  behavior: "smooth",
                });
              }, 50);
            }
          }}
        >
          <FileText size={16} />
          <span>Lead Form</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={responsiveTab === "preview"}
          className={`flex-1 inline-flex items-center justify-center gap-2 h-[42px] px-4 border-0 rounded-[10px] text-[13.5px] cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
            responsiveTab === "preview"
              ? "bg-white dark:bg-[#0f172a] text-[#2563eb] dark:text-[#60a5fa] font-bold shadow-[0_3px_12px_rgba(37,99,235,0.15),0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.4),0_0_0_1px_#2563eb]"
              : "bg-transparent text-[#64748b] dark:text-[#94a3b8] font-semibold hover:text-[#1e3a8a] dark:hover:text-[#f1f5f9]"
          }`}
          onClick={() => {
            if (responsiveTab !== "preview") {
              formScrollPos.current = window.scrollY;
              setResponsiveTab("preview");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        >
          <Eye size={16} />
          <span>Live Preview</span>
        </button>
      </div>

      <div className="grid grid-cols-1 min-[1281px]:grid-cols-[minmax(0,1fr)_minmax(320px,360px)] min-[1601px]:grid-cols-[minmax(0,1fr)_minmax(360px,400px)] gap-4 min-[1601px]:gap-5 items-start">
        <main
          className={`border border-[#dfe9f6] dark:border-[#243650] rounded-3xl bg-white dark:bg-[#152238] shadow-[0_16px_42px_rgba(32,73,133,0.08)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.35)] overflow-hidden min-w-0 ${
            responsiveTab === "preview"
              ? "max-[1024px]:hidden"
              : "max-[1024px]:block"
          }`}
        >
          {/* PAGE HERO HEADER */}
          <div className="flex items-center justify-between gap-4 p-[18px_16px] min-[641px]:p-[22px_28px] bg-gradient-to-b from-white to-[#f8faff] dark:from-[#152238] dark:to-[#111c2e] border-b border-[#e2e8f0] dark:border-[#243650] flex-wrap max-[640px]:flex-col max-[640px]:items-start group/title">
            <span className="w-11 h-11 min-[641px]:w-12 min-[641px]:h-12 rounded-[14px] grid place-items-center shrink-0 text-white bg-gradient-to-br from-[#2563eb] to-[#4f46e5] shadow-[0_8px_20px_-4px_rgba(37,99,235,0.35)] transition-all duration-200 group-hover/title:scale-105">
              <UserRoundPlus size={26} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="m-0 text-xl min-[641px]:text-2xl font-bold text-[#0d223f] dark:text-[#f1f6fd] tracking-tight">
                  {editingLeadId ? "Edit Lead" : "Add New Lead"}
                </h1>
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#eef4fb] dark:bg-[#1e293b] text-[#1e3a8a] dark:text-[#93c5fd] border border-[#d4e3f8] dark:border-[#334155]"
                  title="Lead ID"
                >
                  <Hash size={13} />
                  <span>{leadId}</span>
                  <button
                    className="grid place-items-center w-5 h-5 p-0 border-0 rounded bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#2563eb] dark:hover:text-[#60a5fa] cursor-pointer transition-colors focus-visible:outline-none"
                    type="button"
                    aria-label="Copy Lead ID"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(leadId);
                        setStatus("Lead ID copied to clipboard.");
                      } catch {
                        setStatus("Could not copy Lead ID.");
                      }
                    }}
                  >
                    <Copy size={13} />
                  </button>
                </span>
              </div>
              <p className="m-0 mt-1 text-[13px] text-[#64748b] dark:text-[#8da3be] leading-normal">
                {editingLeadId
                  ? "Update lead details and save changes."
                  : "Create a new lead and keep every important detail organized in one place."}
              </p>
            </div>
            <div
              className="w-full min-[641px]:w-[240px] shrink-0 p-2.5 rounded-xl bg-white dark:bg-[#0f172a] border border-[#e2e8f0] dark:border-[#243650] shadow-xs"
              aria-label="Form completion progress"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#64748b] dark:text-[#94a3b8] mb-1.5">
                <span className="inline-flex items-center gap-1 text-[#0f2854] dark:text-[#f8fafc] font-semibold">
                  <Layers size={14} /> Completion
                </span>
                <span className="text-xs text-[#64748b] dark:text-[#94a3b8]">
                  <b className="font-bold text-[#2563eb] dark:text-[#60a5fa]">
                    {completed}
                  </b>{" "}
                  / {totalFields} ({progressPercent}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#f1f5f9] dark:bg-[#1e293b] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#4f46e5] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* MAIN FORM SECTIONS */}
          <div className="p-4 min-[641px]:p-6 flex flex-col gap-5 min-[641px]:gap-6">
            {/* 1. PERSONAL INFORMATION SECTION */}
            {personalGroup && (
              <section
                id="lead-section-person"
                className="border border-[#e2e8f0] dark:border-[#243650] rounded-[18px] bg-white dark:bg-[#111d2c] p-4 min-[641px]:p-5.5 transition-all duration-200 hover:border-[#cbdcf4] dark:hover:border-[#334155] hover:shadow-[0_4px_16px_rgba(22,45,75,0.05)] dark:hover:shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
              >
                <Suspense fallback={<div className="p-4 text-xs text-slate-400">Loading form…</div>}>
                  <PersonalSketchForm
                    key={leadId}
                    fields={personalGroup.fields}
                    values={values}
                    onChange={updateField}
                    photo={profilePhoto}
                    onUploadingChange={setPhotoBusy}
                    onPhotoChange={(photo) => {
                      setProfilePhoto(photo);
                      setStatus("");
                    }}
                  />
                </Suspense>

                {/* Extra custom fields attached to person group */}
                {personalGroup.fields.some(
                  (f) =>
                    ![
                      "First Name",
                      "Middle Name",
                      "Last Name",
                      "Full Name",
                      "Gender",
                      "Special Date",
                      "Lead ID",
                    ].includes(f),
                ) && (
                  <div className="grid grid-cols-1 min-[641px]:grid-cols-2 gap-3 min-[641px]:gap-3.5 mt-4">
                    {personalGroup.fields
                      .filter(
                        (f) =>
                          ![
                            "First Name",
                            "Middle Name",
                            "Last Name",
                            "Full Name",
                            "Gender",
                            "Special Date",
                            "Lead ID",
                          ].includes(f),
                      )
                      .map((field) => {
                        const Icon = fieldIcon(field);
                        const isLong = [
                          "Address",
                          "Notes",
                          "Remarks",
                          "Conversation",
                        ].includes(field);
                        const fieldType = getFieldType(field);
                        const isSelect = fieldType === "Select" || Boolean(selectOptionsMap[field]);
                        const isDate = fieldType === "Date" || /Date/.test(field);
                        const isNumber = fieldType === "Number";
                        const isPhone = fieldType === "Phone" || /Contact|WhatsApp/.test(field);
                        const isEmail = fieldType === "Email" || field === "Email";
                        const isUrl = fieldType === "URL" || /URL|Website/.test(field);
                        const type = isEmail
                          ? "email"
                          : isPhone
                            ? "tel"
                            : isUrl
                              ? "url"
                              : isDate
                                ? "date"
                                : isNumber
                                  ? "number"
                                  : "text";
                        const required =
                          field === "Full Name" || field === "Email";
                        const parentName = parentMap[field];

                        const dialCode =
                          values[field]?.match(/^\+(971|91|44|1)/)?.[0] || "+91";
                        const phoneValue =
                          values[field]?.replace(
                            /^\+(971|91|44|1)\s*/,
                            "",
                          ) || "";

                        return (
                          <label
                            data-field={field}
                            className={`relative grid grid-cols-[44px_1fr] grid-rows-[44px_auto] gap-3 items-center p-[14px_16px] min-[641px]:p-[16px_18px] border border-[#e0ebf9] dark:border-[#334155] rounded-2xl bg-gradient-to-b from-white to-[#fafdff] dark:from-[#1e293b] dark:to-[#0f172a] shadow-[0_2px_8px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] dark:hover:border-[#475569] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08)] focus-within:border-[#93c5fd] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.12),0_0_0_1px_#93c5fd] dark:focus-within:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_#3b82f6] focus-within:-translate-y-[1.5px] cursor-pointer min-w-0 group/card ${
                              isLong ? "col-span-full" : ""
                            } ${
                              parentName
                                ? "border-l-[3.5px] border-l-[#3b82f6] dark:border-l-[#60a5fa] bg-gradient-to-b from-[#f8faff] to-white dark:from-[#0d2238] dark:to-[#0b1a2c]"
                                : ""
                            }`}
                            key={field}
                          >
                            <span className="col-start-1 row-start-1 w-11 h-11 rounded-xl grid place-items-center text-[#2563eb] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] border border-[#bfdbfe]/75 shadow-[0_2px_6px_rgba(37,99,235,0.08)] dark:bg-[rgba(37,99,235,0.15)] dark:text-[#60a5fa] dark:border-[rgba(96,165,250,0.3)] shrink-0 transition-transform duration-200 group-hover/card:scale-105">
                              <Icon size={20} />
                            </span>
                            <span className="col-start-2 row-start-1 flex flex-col justify-center min-w-0">
                              <b className="block text-[14px] min-[641px]:text-[14.5px] font-bold text-[#0f244a] dark:text-[#f8fafc] leading-snug tracking-[-0.015em] truncate m-0">
                                {field}
                                {parentName && (
                                  <span
                                    className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#1d4ed8] dark:text-[#93c5fd] bg-[#eff6ff] dark:bg-blue-600/20 border border-[#bfdbfe] dark:border-blue-400/35 align-middle"
                                    title={`Sub-field under ${parentName}`}
                                  >
                                    <CornerDownRight size={10} strokeWidth={2.4} /> {parentName}
                                  </span>
                                )}
                                {required && (
                                  <em className="text-[#ef4444] not-italic ml-0.5 font-bold"> *</em>
                                )}
                              </b>
                              <small className="block text-[#64748b] dark:text-[#94a3b8] text-[11.5px] font-normal leading-normal mt-0.5 truncate">
                                {isSelect
                                  ? "Choose " + field.toLowerCase()
                                  : isDate
                                    ? "Choose a date"
                                    : "Enter " + field.toLowerCase()}
                              </small>
                            </span>
                            <div className="col-span-full row-start-2 w-full min-h-[44px] flex items-center relative">
                              {isSelect ? (
                                <UniversalDropdown
                                  id={`field-${field}`}
                                  value={values[field] ?? ""}
                                  placeholder={`Select ${field.toLowerCase()}`}
                                  options={selectOptionsMap[field] || []}
                                  onChange={(val) =>
                                    updateField(field, val)
                                  }
                                  ariaLabel={`Select ${field}`}
                                  className="w-full [&_.universal-dropdown-trigger]:h-11 [&_.universal-dropdown-trigger]:rounded-xl [&_.universal-dropdown-trigger]:border-[#d6e3f2] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0f172a] [&_.universal-dropdown-trigger]:text-[#0f244a] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13.5px]"
                                />
                              ) : isPhone ? (
                                <>
                                  <UniversalDropdown
                                    className="crm-phone-dial-dropdown w-24 min-w-[96px] max-w-[96px] flex-[0_0_96px] shrink-0 [&_.universal-dropdown-trigger]:h-11 [&_.universal-dropdown-trigger]:rounded-l-[10px] [&_.universal-dropdown-trigger]:rounded-r-none [&_.universal-dropdown-trigger]:border-r-0 [&_.universal-dropdown-trigger]:p-[0_8px_0_10px] [&_.universal-dropdown-trigger]:border-[#d6e3f2] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0f172a] [&_.universal-dropdown-trigger]:text-[#0f244a] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13px]"
                                    value={dialCode}
                                    options={[
                                      { value: "+91", label: "🇮🇳 +91" },
                                      { value: "+1", label: "🇺🇸 +1" },
                                      { value: "+44", label: "🇬🇧 +44" },
                                      { value: "+971", label: "🇦🇪 +971" },
                                    ]}
                                    onChange={(newDial) =>
                                      updateField(
                                        field,
                                        `${newDial} ${phoneValue}`,
                                      )
                                    }
                                    ariaLabel={`${field} country code`}
                                  />
                                  <input
                                    type="tel"
                                    autoComplete="tel-national"
                                    value={phoneValue}
                                    placeholder={`${field} number`}
                                    className="flex-1 h-11 px-3.5 rounded-l-none rounded-r-[10px] border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                    onChange={(event) =>
                                      updateField(
                                        field,
                                        event.target.value
                                          ? `${dialCode} ${event.target.value}`
                                          : "",
                                      )
                                    }
                                  />
                                </>
                              ) : isLong ? (
                                <textarea
                                  value={values[field] ?? ""}
                                  className="w-full min-h-[96px] p-3.5 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 resize-y placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                  onChange={(event) =>
                                    updateField(field, event.target.value)
                                  }
                                  placeholder={`Enter ${field.toLowerCase()}`}
                                />
                              ) : (
                                <input
                                  type={type}
                                  required={required}
                                  step={isNumber ? "any" : undefined}
                                  pattern={
                                    isEmail
                                      ? "[^@\\s]+@[^@\\s]+\\.[^@\\s]+"
                                      : isUrl
                                        ? "https?://.+"
                                        : undefined
                                  }
                                  title={
                                    isEmail
                                      ? "Please enter a valid email address (e.g. name@company.com)"
                                      : isUrl
                                        ? "Please enter a web URL starting with https://"
                                        : undefined
                                  }
                                  placeholder={
                                    isEmail
                                      ? "name@company.com"
                                      : isUrl
                                        ? "https://example.com"
                                        : `Enter ${field.toLowerCase()}`
                                  }
                                  className="w-full h-11 px-3.5 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 disabled:bg-[#f1f5f9] dark:disabled:bg-[#1e293b] disabled:text-[#94a3b8] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                  value={values[field] ?? ""}
                                  onChange={(event) =>
                                    updateField(field, event.target.value)
                                  }
                                />
                              )}
                            </div>
                          </label>
                        );
                      })}
                  </div>
                )}
              </section>
            )}

            {/* 2. CONTACT INFORMATION SECTION */}
            {contactGroup && contactGroup.fields.length > 0 && (
              <section
                id="lead-section-contact"
                className="p-0 m-0 border-0 bg-transparent shadow-none"
              >
                <RepeatableContactFields
                  key={leadId}
                  fields={contactGroup.fields}
                  methods={contactMethods}
                  onChange={setContactMethods}
                  onFieldChange={updateField}
                  onDraftChange={setContactDrafts}
                />
              </section>
            )}

            {/* 3. OTHER COHESIVE VISUAL GROUPS (Company, Address, Social, Source, Assignment, Calling, Additional, Custom) */}
            {otherGroups.map((group) => {
              const Icon = group.icon || Table2;
              const displayFields = group.fields.filter(
                (f) => f !== "Lead ID",
              );
              if (displayFields.length === 0) return null;

              return (
                <section
                  id={`lead-section-${group.id}`}
                  className="border border-[#e2e8f0] dark:border-[#243650] rounded-[18px] bg-white dark:bg-[#111d2c] p-4 min-[641px]:p-5.5 transition-all duration-200 hover:border-[#cbdcf4] dark:hover:border-[#334155] hover:shadow-[0_4px_16px_rgba(22,45,75,0.05)] dark:hover:shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
                  key={group.id}
                >
                  <header className="flex items-center gap-3 min-[641px]:gap-3.5 mb-4.5 pb-3.5 border-b border-[#edf2f7] dark:border-[#1e293b]">
                    <span
                      className={`w-[34px] h-[34px] min-[641px]:w-[38px] min-[641px]:h-[38px] rounded-[11px] grid place-items-center shrink-0 shadow-[0_4px_12px_rgba(37,99,235,0.12)] ${
                        SECTION_TONE_CLASSES[group.tone] ||
                        SECTION_TONE_CLASSES.default
                      }`}
                    >
                      <Icon size={20} />
                    </span>
                    <div className="flex-1 min-w-0">
                      <h2 className="m-0 text-[15px] min-[641px]:text-base font-bold text-[#0f244a] dark:text-[#f8fafc] tracking-[-0.015em]">
                        {group.id === "person"
                          ? "Personal Information"
                          : group.title}
                      </h2>
                      <p className="m-0 mt-0.5 text-xs text-[#64748b] dark:text-[#8da3be] leading-normal">
                        {descriptions[group.id] ?? "Enter the lead details."}
                      </p>
                    </div>
                    <span className="text-[10.5px] min-[641px]:text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#f1f5f9] dark:bg-[#1e293b] text-[#64748b] dark:text-[#94a3b8] border border-[#e2e8f0] dark:border-[#334155] whitespace-nowrap">
                      {displayFields.length}{" "}
                      {displayFields.length === 1 ? "field" : "fields"}
                    </span>
                  </header>

                  <div className="grid grid-cols-1 min-[641px]:grid-cols-2 gap-3 min-[641px]:gap-3.5">
                    {displayFields.map((field) => {
                      const Icon = fieldIcon(field);
                      const isLong = [
                        "Address",
                        "Notes",
                        "Remarks",
                        "Conversation",
                      ].includes(field);
                      const isDate = /Date/.test(field);
                      const fieldType = getFieldType(field);
                      const isSelect = fieldType === "Select" || Boolean(selectOptionsMap[field]);
                      const isPhone = field === "Contact" || field === "WhatsApp";
                      const isNumber = fieldType === "Number";
                      const type =
                        fieldType === "Email" || field === "Email"
                          ? "email"
                          : isPhone
                            ? "tel"
                            : fieldType === "URL" || /URL|Website/.test(field)
                              ? "url"
                              : isDate
                                ? "date"
                                : isNumber
                                  ? "number"
                                  : "text";
                      const fieldObj = leadFormSchema?.fields?.find((f) => f.label === field || f.key === field);
                      const required = fieldObj ? Boolean(fieldObj.required) : (field === "Full Name" || field === "Email");
                      const isWide =
                        isLong ||
                        field === "Website" ||
                        field === "Address" ||
                        displayFields.length === 1;

                      const dialCode =
                        values[field]?.match(/^\+(971|91|44|1)/)?.[0] || "+91";
                      const phoneValue =
                        values[field]?.replace(
                          /^\+(971|91|44|1)\s*/,
                          "",
                        ) || "";

                      const parentName = parentMap[field];
                      const isEmail = fieldType === "Email" || field === "Email";
                      const isUrl = fieldType === "URL" || /URL|Website/.test(field);

                      const fieldOptions = (fieldObj?.options && fieldObj.options.length)
                        ? fieldObj.options.filter((o) => o.active !== false).map((o) => (typeof o === "string" ? o : o.value || o.label))
                        : (selectOptionsMap[field] || []);

                      return (
                        <label
                          data-field={field}
                          className={`relative grid grid-cols-[44px_1fr] grid-rows-[44px_auto] gap-3 items-center p-[14px_16px] min-[641px]:p-[16px_18px] border border-[#e0ebf9] dark:border-[#334155] rounded-2xl bg-gradient-to-b from-white to-[#fafdff] dark:from-[#1e293b] dark:to-[#0f172a] shadow-[0_2px_8px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] dark:hover:border-[#475569] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08)] focus-within:border-[#93c5fd] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.12),0_0_0_1px_#93c5fd] dark:focus-within:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_#3b82f6] focus-within:-translate-y-[1.5px] cursor-pointer min-w-0 group/card ${
                            isWide ? "col-span-full" : ""
                          } ${
                            parentName
                              ? "border-l-[3.5px] border-l-[#3b82f6] dark:border-l-[#60a5fa] bg-gradient-to-b from-[#f8faff] to-white dark:from-[#0d2238] dark:to-[#0b1a2c]"
                              : ""
                          }`}
                          key={field}
                        >
                          <span className="col-start-1 row-start-1 w-11 h-11 rounded-xl grid place-items-center text-[#2563eb] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] border border-[#bfdbfe]/75 shadow-[0_2px_6px_rgba(37,99,235,0.08)] dark:bg-[rgba(37,99,235,0.15)] dark:text-[#60a5fa] dark:border-[rgba(96,165,250,0.3)] shrink-0 transition-transform duration-200 group-hover/card:scale-105">
                            <Icon size={20} />
                          </span>
                          <span className="col-start-2 row-start-1 flex flex-col justify-center min-w-0">
                            <b className="block text-[14px] min-[641px]:text-[14.5px] font-bold text-[#0f244a] dark:text-[#f8fafc] leading-snug tracking-[-0.015em] truncate m-0">
                              {field === "Contact"
                                ? "Contact Number"
                                : field}
                              {parentName && (
                                <span
                                  className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-md text-[11px] font-semibold text-[#1d4ed8] dark:text-[#93c5fd] bg-[#eff6ff] dark:bg-blue-600/20 border border-[#bfdbfe] dark:border-blue-400/35 align-middle"
                                  title={`Sub-field under ${parentName}`}
                                >
                                  <CornerDownRight size={10} strokeWidth={2.4} /> {parentName}
                                </span>
                              )}
                              {required && (
                                <em className="text-[#ef4444] not-italic ml-0.5 font-bold"> *</em>
                              )}
                            </b>
                            <small className="block text-[#64748b] dark:text-[#94a3b8] text-[11.5px] font-normal leading-normal mt-0.5 truncate">
                              {isSelect
                                ? "Choose " + field.toLowerCase()
                                : isDate
                                  ? "Choose a date"
                                  : field === "Full Name"
                                    ? "Auto-filled from name or enter manually"
                                    : "Enter " +
                                      (field === "Contact"
                                        ? "contact number"
                                        : field.toLowerCase())}
                            </small>
                          </span>
                          <div className="col-span-full row-start-2 w-full min-h-[44px] flex items-center relative">
                            {isSelect ? (
                              <UniversalDropdown
                                id={`field-${field}`}
                                value={values[field] ?? ""}
                                placeholder={`Select ${field.toLowerCase()}`}
                                options={fieldOptions}
                                onChange={(val) =>
                                  updateField(field, val)
                                }
                                ariaLabel={`Select ${field}`}
                                className="w-full [&_.universal-dropdown-trigger]:h-11 [&_.universal-dropdown-trigger]:rounded-xl [&_.universal-dropdown-trigger]:border-[#d6e3f2] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0f172a] [&_.universal-dropdown-trigger]:text-[#0f244a] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13.5px]"
                              />
                            ) : isPhone ? (
                              <>
                                <UniversalDropdown
                                  className="crm-phone-dial-dropdown w-24 min-w-[96px] max-w-[96px] flex-[0_0_96px] shrink-0 [&_.universal-dropdown-trigger]:h-11 [&_.universal-dropdown-trigger]:rounded-l-[10px] [&_.universal-dropdown-trigger]:rounded-r-none [&_.universal-dropdown-trigger]:border-r-0 [&_.universal-dropdown-trigger]:p-[0_8px_0_10px] [&_.universal-dropdown-trigger]:border-[#d6e3f2] dark:[&_.universal-dropdown-trigger]:border-[#334155] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#0f172a] [&_.universal-dropdown-trigger]:text-[#0f244a] dark:[&_.universal-dropdown-trigger]:text-[#f8fafc] [&_.universal-dropdown-trigger]:text-[13px]"
                                  value={dialCode}
                                  options={[
                                    { value: "+91", label: "🇮🇳 +91" },
                                    { value: "+1", label: "🇺🇸 +1" },
                                    { value: "+44", label: "🇬🇧 +44" },
                                    { value: "+971", label: "🇦🇪 +971" },
                                  ]}
                                  onChange={(newDial) =>
                                    updateField(
                                      field,
                                      `${newDial} ${phoneValue}`,
                                    )
                                  }
                                  ariaLabel={`${field} country code`}
                                />
                                <input
                                  type="tel"
                                  autoComplete="tel-national"
                                  value={phoneValue}
                                  placeholder={`${field} number`}
                                  className="flex-1 h-11 px-3.5 rounded-l-none rounded-r-[10px] border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                  onChange={(event) =>
                                    updateField(
                                      field,
                                      event.target.value
                                        ? `${dialCode} ${event.target.value}`
                                        : "",
                                    )
                                  }
                                />
                              </>
                            ) : isLong ? (
                              <textarea
                                value={values[field] ?? ""}
                                className="w-full min-h-[96px] p-3.5 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 resize-y placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                onChange={(event) =>
                                  updateField(field, event.target.value)
                                }
                                placeholder={`Enter ${field.toLowerCase()}`}
                              />
                            ) : (
                              <input
                                type={type}
                                readOnly={field === "Lead ID"}
                                required={required}
                                step={isNumber ? "any" : undefined}
                                pattern={
                                  isEmail
                                    ? "[^@\\s]+@[^@\\s]+\\.[^@\\s]+"
                                    : isUrl
                                      ? "https?://.+"
                                      : undefined
                                }
                                title={
                                  isEmail
                                    ? "Please enter a valid email address (e.g. name@company.com)"
                                    : isUrl
                                      ? "Please enter a web URL starting with https://"
                                      : undefined
                                }
                                placeholder={
                                  field === "Full Name"
                                    ? "Enter full name"
                                    : isEmail
                                      ? "name@company.com"
                                      : isUrl
                                        ? "https://example.com"
                                        : `Enter ${field.toLowerCase()}`
                                }
                                className={
                                  field === "Lead ID"
                                    ? "w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-[#f8fafc] dark:bg-[#1e293b] text-[#64748b] dark:text-[#94a3b8] text-[13.5px] font-mono outline-none cursor-default"
                                    : "w-full h-11 px-3.5 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] outline-none transition-all duration-200 focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:ring-2 focus:ring-[#2563eb]/20 dark:focus:ring-[#60a5fa]/20 disabled:bg-[#f1f5f9] dark:disabled:bg-[#1e293b] disabled:text-[#94a3b8] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b]"
                                }
                                value={
                                  field === "Lead ID"
                                    ? leadId
                                    : (values[field] ?? "")
                                }
                                onChange={(event) =>
                                  updateField(field, event.target.value)
                                }
                                onBlur={() => {
                                  if (
                                    ["City", "State", "Country"].includes(field) &&
                                    values[field] &&
                                    typeof values[field] === "string"
                                  ) {
                                    const formatted = values[field]
                                      .trim()
                                      .split(/\s+/)
                                      .map(
                                        (w) =>
                                          w.charAt(0).toUpperCase() +
                                          w.slice(1).toLowerCase(),
                                      )
                                      .join(" ");
                                    if (formatted !== values[field]) {
                                      updateField(field, formatted);
                                    }
                                  }
                                }}
                              />
                            )}
                            {field === "Lead ID" && (
                              <button
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 grid place-items-center w-7 h-7 p-0 border-0 rounded-lg bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#2563eb] dark:hover:text-[#60a5fa] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors focus-visible:outline-none"
                                type="button"
                                aria-label="Copy Lead ID"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      leadId,
                                    );
                                    setStatus("Lead ID copied.");
                                  } catch {
                                    setStatus("Could not copy Lead ID.");
                                  }
                                }}
                              >
                                <Copy size={15} />
                              </button>
                            )}
                          </div>

                          {(() => {
                            const err = fieldErrors[field] || (fieldObj && (fieldErrors[fieldObj.key] || fieldErrors[fieldObj.id]));
                            if (!err) return null;
                            return (
                              <p className="col-span-full text-[12px] text-red-500 dark:text-red-400 flex items-center gap-1.5 mt-1.5 font-medium m-0">
                                <AlertCircle size={13} className="shrink-0" />
                                <span>{err}</span>
                              </p>
                            );
                          })()}
                        </label>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </main>

        {/* RIGHT SIDEBAR: LIVE PREVIEW & ACTIONS */}
        <aside
          id="lead-live-preview"
          className="sticky top-[86px] h-[calc(100vh-106px)] flex flex-col gap-4 min-w-0 max-[1280px]:static max-[1280px]:h-auto max-[1280px]:w-full max-[1280px]:max-w-full max-[1280px]:mx-auto"
          aria-label="Lead live preview and actions"
        >
          {/* ACTIONS CARD */}
          <div
            className={`p-4 min-[641px]:p-5 border border-[#dfe9f6] dark:border-[#243650] rounded-2xl bg-white dark:bg-[#152238] shadow-[0_8px_24px_rgba(32,73,133,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] shrink-0 w-full ${
              responsiveTab === "preview"
                ? "max-[1024px]:order-2 max-[1024px]:max-w-[480px] max-[1024px]:mx-auto"
                : "max-[1024px]:order-1"
            }`}
            aria-label="Lead actions"
          >
            {status ? (
              <div
                className={`flex items-center gap-2.5 p-3 rounded-xl mb-3 text-[13px] font-semibold border ${
                  STATUS_ALERT_CLASSES[statusType] || STATUS_ALERT_CLASSES.default
                }`}
                role="status"
              >
                {statusType === "error" ? (
                  <AlertCircle size={16} />
                ) : (
                  <Check size={16} />
                )}
                <span>{status}</span>
              </div>
            ) : null}
            {Object.values(contactDrafts).some(Boolean) && (
              <p
                className="m-0 mb-3 p-3 rounded-xl bg-[#fffbeb] dark:bg-[#332512] text-[#b45309] dark:text-[#fbbf24] border border-[#fde68a] dark:border-[#634817] text-[12.5px] font-medium leading-relaxed"
                role="alert"
              >
                Unsaved contact draft: save or cancel it before saving the lead.
              </p>
            )}
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-[#d6e3f2] dark:border-[#334155] bg-white dark:bg-[#1e293b] text-[#475569] dark:text-[#cbd5e1] text-[13.5px] font-semibold cursor-pointer shadow-xs transition-all duration-200 hover:bg-[#f1f5f9] dark:hover:bg-[#334155] hover:text-[#0f172a] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                onClick={reset}
                title="Reset all form fields"
              >
                <RotateCcw size={15} /> Reset
              </button>
              {!editingLeadId && (
                <button
                  className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-[#93c5fd] dark:border-[#1d4ed8] bg-[#eff6ff] dark:bg-[#1e3a8a]/30 text-[#1d4ed8] dark:text-[#93c5fd] text-[13.5px] font-semibold cursor-pointer shadow-xs transition-all duration-200 hover:bg-[#dbeafe] dark:hover:bg-[#1e3a8a]/50 hover:border-[#60a5fa] dark:hover:border-[#334155] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                  type="submit"
                  disabled={
                    saving ||
                    photoBusy ||
                    Object.values(contactDrafts).some(Boolean)
                  }
                  title="Save lead and add another"
                >
                  <Save size={15} /> Save &amp; Add Another
                </button>
              )}
              <button
                className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border-0 bg-gradient-to-r from-[#2563eb] to-[#4f46e5] text-white text-[13.5px] font-bold cursor-pointer shadow-[0_4px_14px_rgba(37,99,235,0.35)] transition-all duration-200 hover:shadow-[0_6px_20px_rgba(37,99,235,0.45)] hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                type="submit"
                disabled={
                  saving ||
                  photoBusy ||
                  Object.values(contactDrafts).some(Boolean)
                }
                title={editingLeadId ? "Update lead" : "Save lead"}
              >
                <Check size={16} /> {saving ? "Saving..." : editingLeadId ? "Update Lead" : "Save Lead"}
              </button>
            </div>
          </div>

          {/* LIVE PREVIEW CARD */}
          <div
            className={`border border-[#dfe9f6] dark:border-[#243650] rounded-2xl bg-white dark:bg-[#152238] shadow-[0_8px_24px_rgba(32,73,133,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col flex-1 min-h-0 w-full ${
              responsiveTab === "form"
                ? "max-[1024px]:hidden"
                : "max-[1024px]:flex max-[1024px]:order-1 max-[1024px]:h-[670px] max-[1024px]:min-h-[670px] max-[1024px]:max-w-[460px] max-[1024px]:mx-auto"
            }`}
            aria-label="Live lead preview"
          >
            <header className="flex items-center justify-between gap-3 p-[14px_18px] border-b border-[#e2e8f0] dark:border-[#243650] bg-gradient-to-b from-white to-[#f8faff] dark:from-[#152238] dark:to-[#111c2e] shrink-0">
              <div>
                <h2 className="m-0 text-sm font-bold text-[#0f244a] dark:text-[#f8fafc] tracking-tight">Live Preview</h2>
                <p className="m-0 mt-0.5 text-[11.5px] text-[#64748b] dark:text-[#8da3be]">See your lead on different devices.</p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-[#f1f5f9] dark:bg-[#0f172a] border border-[#e2e8f0] dark:border-[#334155]" aria-label="Preview device">
                <button
                  type="button"
                  aria-pressed={previewDevice === "mobile"}
                  onClick={() => setPreviewDevice("mobile")}
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-all duration-150 focus-visible:outline-none ${
                    previewDevice === "mobile"
                      ? "bg-white dark:bg-[#1e293b] text-[#2563eb] dark:text-[#60a5fa] shadow-xs"
                      : "bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f244a] dark:hover:text-[#f8fafc]"
                  }`}
                >
                  <Smartphone size={14} /> Mobile
                </button>
                <button
                  type="button"
                  aria-pressed={previewDevice === "desktop"}
                  onClick={() => setPreviewDevice("desktop")}
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-all duration-150 focus-visible:outline-none ${
                    previewDevice === "desktop"
                      ? "bg-white dark:bg-[#1e293b] text-[#2563eb] dark:text-[#60a5fa] shadow-xs"
                      : "bg-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f244a] dark:hover:text-[#f8fafc]"
                  }`}
                >
                  <Monitor size={14} /> Desktop
                </button>
              </div>
            </header>
            {previewDevice === "mobile" && (
              <div
                className="flex items-center justify-center gap-2 p-2 border-b border-[#e2e8f0] dark:border-[#243650] bg-[#f8faff] dark:bg-[#0f172a] shrink-0"
                role="group"
                aria-label="Mobile preview platform"
              >
                <button
                  type="button"
                  aria-pressed={mobilePlatform === "iphone"}
                  onClick={() => setMobilePlatform("iphone")}
                  className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-all duration-150 focus-visible:outline-none ${
                    mobilePlatform === "iphone"
                      ? "bg-white dark:bg-[#1e293b] border-[#cbdcf4] dark:border-[#334155] text-[#0f244a] dark:text-[#f8fafc] shadow-xs"
                      : "bg-transparent border-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f244a] dark:hover:text-[#f8fafc]"
                  }`}
                >
                  <ApplePlatformIcon />
                  iPhone
                </button>
                <button
                  type="button"
                  aria-pressed={mobilePlatform === "android"}
                  onClick={() => setMobilePlatform("android")}
                  className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-all duration-150 focus-visible:outline-none ${
                    mobilePlatform === "android"
                      ? "bg-white dark:bg-[#1e293b] border-[#cbdcf4] dark:border-[#334155] text-[#0f244a] dark:text-[#f8fafc] shadow-xs"
                      : "bg-transparent border-transparent text-[#64748b] dark:text-[#94a3b8] hover:text-[#0f244a] dark:hover:text-[#f8fafc]"
                  }`}
                >
                  <AndroidPlatformIcon />
                  Android
                </button>
              </div>
            )}
            <div
              className={`flex-1 min-h-0 flex justify-center ${
                previewDevice === "mobile"
                  ? "items-center p-3 min-[641px]:p-4 overflow-hidden bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#e8eef6]/60 dark:from-[#0d1522] dark:via-[#09101a] dark:to-[#060a12]"
                  : "items-start w-full p-3 min-[641px]:p-4 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:#bdcfe5_transparent] dark:[scrollbar-color:#2a3d54_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:rounded [&::-webkit-scrollbar-track]:bg-slate-200 dark:[&::-webkit-scrollbar-track]:bg-slate-900 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-slate-400 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700 hover:[&::-webkit-scrollbar-thumb]:bg-slate-500 bg-[#f2f8ff] dark:bg-[#0b1120]"
              }`}
            >
              {previewDevice === "mobile" ? (
                <div
                  className={`relative w-[280px] max-w-full h-full max-h-[530px] flex flex-col shrink-0 box-border select-none transition-all duration-200 ${
                    mobilePlatform === "android"
                      ? "rounded-[36px] p-[7px] bg-[#1a1d24] border-[2.5px] border-[#374151] dark:border-[#2b303c] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.06)] ring-1 ring-black/70"
                      : "rounded-[46px] p-[8px] bg-[#1a1c22] border-[3px] border-[#383d47] dark:border-[#282d37] shadow-[0_22px_55px_-12px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.08),inset_0_1px_2px_rgba(255,255,255,0.2)] ring-1 ring-black/80"
                  }`}
                >
                  {/* Android Hardware Side Buttons */}
                  {mobilePlatform === "android" && (
                    <>
                      <span className="absolute -right-[2.5px] top-[110px] w-[2.5px] h-[48px] rounded-r-[2px] bg-[#3a404e] pointer-events-none" />
                      <span className="absolute -right-[2.5px] top-[175px] w-[2.5px] h-[30px] rounded-r-[2px] bg-[#3a404e] pointer-events-none" />
                    </>
                  )}
                  {/* iPhone Hardware Side Buttons */}
                  {mobilePlatform === "iphone" && (
                    <>
                      <span className="absolute -left-[4.5px] top-[68px] w-[3px] h-[16px] rounded-l bg-[#383d47] pointer-events-none" />
                      <span className="absolute -left-[4.5px] top-[98px] w-[3px] h-[32px] rounded-l bg-[#383d47] pointer-events-none" />
                      <span className="absolute -left-[4.5px] top-[140px] w-[3px] h-[32px] rounded-l bg-[#383d47] pointer-events-none" />
                      <span className="absolute -right-[4.5px] top-[108px] w-[3px] h-[44px] rounded-r bg-[#383d47] pointer-events-none" />
                    </>
                  )}

                  <div
                    className={`relative flex-1 w-full overflow-hidden flex flex-col min-h-0 ${
                      mobilePlatform === "iphone"
                        ? "rounded-[38px] bg-[#f2f2f7] dark:bg-black"
                        : "rounded-[29px] bg-[#f8fafd] dark:bg-[#121318]"
                    }`}
                  >
                    {mobilePlatform === "iphone" ? (
                      <>
                        {/* Dynamic Island */}
                        <div className="absolute top-[8px] left-1/2 -translate-x-1/2 w-[76px] h-[20px] rounded-full bg-black z-30 flex items-center justify-between px-2 shadow-[0_2px_6px_rgba(0,0,0,0.5)] pointer-events-none">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#0a0a0f] border border-[#1e2029] relative flex items-center justify-center">
                            <span className="w-1 h-1 rounded-full bg-[#1e3a8a]/70" />
                          </span>
                          <span className="w-2 h-2 rounded-full bg-[#0a0a0f] border border-[#1e2029]" />
                        </div>

                        {/* iOS Status Bar */}
                        <div className="relative px-5 pt-2 pb-1 flex items-center justify-between text-[11px] font-semibold text-black dark:text-white z-20 shrink-0 pointer-events-none select-none">
                          <span className="tracking-tight">9:41</span>
                          <span className="flex items-center gap-1.5 text-black dark:text-white">
                            <Signal size={12} strokeWidth={2.4} />
                            <Wifi size={12} strokeWidth={2.4} />
                            <BatteryMedium size={15} strokeWidth={2.2} />
                          </span>
                        </div>
                      </>
                    ) : null}
                    <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      <Suspense fallback={<div className="p-4 text-xs text-slate-400">Loading preview…</div>}>
                        <MobileContactPreview
                          sections={sections}
                          values={values}
                          name={name}
                          initials={initials}
                          leadId={leadId}
                          profilePhoto={profilePhoto}
                          methods={contactMethods}
                        />
                      </Suspense>
                    </div>
                    {mobilePlatform === "iphone" && (
                      <div className="py-1 shrink-0 flex justify-center pointer-events-none">
                        <span className="w-28 h-1 rounded-full bg-black/35 dark:bg-white/35" />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <Suspense fallback={<div className="p-4 text-xs text-slate-400">Loading preview…</div>}>
                  <DesktopLeadPreview
                    sections={sections}
                    values={values}
                    name={name}
                    initials={initials}
                    leadId={leadId}
                    photo={profilePhoto}
                    methods={contactMethods}
                    completed={completed}
                    total={
                      settings.selected.filter(
                        (field) => field !== "Lead ID",
                      ).length
                    }
                  />
                </Suspense>
              )}
            </div>
          </div>
        </aside>
      </div>
      <button
        className="hidden max-[1024px]:inline-flex items-center gap-2 fixed bottom-6 right-6 z-[1000] px-5 py-3 rounded-full text-[13.5px] font-bold text-white bg-gradient-to-br from-[#2563eb] to-[#4f46e5] border border-white/25 shadow-[0_10px_28px_rgba(37,99,235,0.45)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.6)] cursor-pointer backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(37,99,235,0.55)] active:translate-y-0 active:scale-98"
        type="button"
        onClick={toggleQuickPreview}
        aria-label={
          responsiveTab === "preview" ? "Back to Form" : "View Live Preview"
        }
      >
        {responsiveTab === "preview" ? (
          <>
            <FileText size={18} />
            <span>Back to Form</span>
          </>
        ) : (
          <>
            <Eye size={18} />
            <span>Live Preview</span>
          </>
        )}
      </button>
    </form>
  );
}
