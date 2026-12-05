import { useState, useMemo, useEffect, useRef, Fragment } from "react";
import {
  Table2,
  Plus,
  Search,
  Lock,
  Check,
  CheckCircle2,
  ChevronRight,
  X,
  GripVertical,
  CornerDownRight,
  Trash2,
  UserRound,
  UserCheck,
  Building2,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Briefcase,
  Globe,
  Globe2,
  Target,
  Activity,
  Sliders,
  FileText,
  FilePenLine,
  PhoneCall,
  Hash,
  ArrowUp,
  ArrowDown,
  Clock,
  Info,
  AlertCircle,
  Edit2,
  Gem,
} from "lucide-react";
import CastingMasterModal from "./CastingMasterModal";
import {
  readColumnSettings,
  saveColumnSettings,
  loadColumnSettings,
  cacheColumnSettings,
  normalizeTone,
} from "./lead-column-settings";
import {
  loadDraftSchema,
  saveLeadFormDraft,
  publishLeadFormSchema,
  createCategoryApi as createCategoryVersionApi,
  updateCategoryApi,
  archiveCategoryApi,
  createFieldApi,
  updateFieldApi,
  archiveFieldApi,
  reorderSchemaApi,
  detectLegacyLocalAdditions,
  clearLegacyLocalStorage,
  resolveIcon,
} from "../../lib/master-lead-form-schema";
import {
  getAllSelectOptions,
  addSelectOption,
  removeSelectOption,
  setSelectOptions,
} from "./lead-field-options";
import {
  readSavedTableColumns,
  saveTableColumnsToStorage,
} from "./lead-table-storage";
import UniversalDropdown from "../../components/UniversalDropdown";

// Default Hierarchical Sub-fields mapping (only where genuinely needed)
const DEFAULT_PARENT_MAP = {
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
};

const AVAILABLE_FIELD_TYPES = [
  { id: "Text", label: "Text", desc: "Single line text", icon: FileText },
  { id: "Email", label: "Email", desc: "Validated email", icon: Mail },
  { id: "Phone", label: "Phone", desc: "Dial code + digits", icon: Phone },
  { id: "Number", label: "Number", desc: "Numeric value", icon: Hash },
  { id: "Date", label: "Date", desc: "Calendar picker", icon: Calendar },
  { id: "Select", label: "Dropdown", desc: "Custom options", icon: Sliders },
  { id: "URL", label: "URL", desc: "Web address link", icon: Globe },
  { id: "User", label: "User", desc: "Team member", icon: UserRound },
];

function getFieldIconByType(type) {
  if (type === "Date") return Calendar;
  if (type === "Email") return Mail;
  if (type === "Phone") return Phone;
  if (type === "Number") return Hash;
  if (type === "Select") return Sliders;
  if (type === "User") return UserRound;
  if (type === "URL") return Globe;
  if (type === "Time") return Clock;
  return Hash;
}

const CATEGORY_TONE_STYLES = {
  blue: "bg-[#eff6ff] dark:bg-[#17385a] text-[#2563eb] dark:text-[#60a5fa]",
  indigo: "bg-[#eef2ff] dark:bg-[#1e295d] text-[#4f46e5] dark:text-[#818cf8]",
  amber: "bg-[#fffbeb] dark:bg-[#362710] text-[#d97706] dark:text-[#fbbf24]",
  emerald: "bg-[#ecfdf5] dark:bg-[#063223] text-[#059669] dark:text-[#34d399]",
  teal: "bg-[#f0fdfa] dark:bg-[#042f2e] text-[#0d9488] dark:text-[#2dd4bf]",
  purple: "bg-[#faf5ff] dark:bg-[#2b194d] text-[#9333ea] dark:text-[#c084fc]",
  rose: "bg-[#fff1f2] dark:bg-[#3e1422] text-[#e11d48] dark:text-[#fb7185]",
  slate: "bg-[#f1f5f9] dark:bg-[#1a2c3d] text-[#475569] dark:text-[#94a3b8]",
};

// Categories and fields matching the actual CRM Lead Form fields
export const SYSTEM_CATEGORY_IDS = new Set([
  "person",
  "contact",
  "company",
  "address",
  "social",
  "source",
  "assignment",
  "additional",
  "calling",
  "system_category_person",
  "system_category_contact",
  "system_category_company",
  "system_category_address",
  "system_category_social",
  "system_category_source",
  "system_category_assignment",
  "system_category_additional",
  "system_category_calling",
]);

export const SYSTEM_FIELD_NAMES = new Set([
  "Full Name",
  "First Name",
  "Middle Name",
  "Last Name",
  "Gender",
  "Special Date",
  "Lead ID",
  "Status",
  "Added On",
  "Local Time & Date",
  "Contact",
  "Email",
  "Company Name",
  "Business Category",
  "Company Type",
  "Company Register No",
  "TAN No",
  "Address",
  "Address Type",
  "Country",
  "State",
  "City",
  "Area",
  "Street",
  "Zip Code / Postal Code",
  "LinkedIn URL",
  "Facebook URL",
  "Instagram URL",
  "Twitter / X URL",
  "Website",
  "Source",
  "WhatsApp",
  "Assigned To",
  "Assigned By",
  "Notes",
  "Remarks",
  "Calling Status",
]);

const DEFAULT_CATEGORIES = [
  {
    id: "person",
    title: "Person Information",
    icon: UserRound,
    tone: "blue",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Full Name", type: "Text", defaultLocked: false, isLocked: false, isSystem: false, icon: UserRound },
      { name: "First Name", type: "Text", isLocked: false, isSystem: false, icon: UserRound },
      { name: "Middle Name", type: "Text", isLocked: false, isSystem: false, icon: UserRound },
      { name: "Last Name", type: "Text", isLocked: false, isSystem: false, icon: UserRound },
      { name: "Gender", type: "Select", isLocked: false, isSystem: false, icon: UserRound },
      { name: "Special Date", type: "Date", isLocked: false, isSystem: false, icon: Calendar },
      { name: "Lead ID", type: "Text", isLocked: false, isSystem: false, icon: Hash },
      { name: "Status", type: "Select", isLocked: false, isSystem: false, icon: Activity },
      { name: "Added On", type: "Date", isLocked: false, isSystem: false, icon: Calendar },
      { name: "Local Time & Date", type: "Time", isLocked: false, isSystem: false, icon: Clock },
    ],
  },
  {
    id: "contact",
    title: "Contact Information",
    icon: Phone,
    tone: "teal",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Contact", type: "Phone", isLocked: false, isSystem: false, icon: Phone },
      { name: "Email", type: "Email", isLocked: false, isSystem: false, icon: Mail },
    ],
  },
  {
    id: "company",
    title: "Company Information",
    icon: Building2,
    tone: "indigo",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Company Name", type: "Text", isLocked: false, isSystem: false, icon: Building2 },
      { name: "Business Category", type: "Text", isLocked: false, isSystem: false, icon: Briefcase },
      { name: "Company Type", type: "Select", isLocked: false, isSystem: false, icon: Building },
      { name: "Company Register No", type: "Text", isLocked: false, isSystem: false, icon: FileText },
      { name: "TAN No", type: "Text", isLocked: false, isSystem: false, icon: Hash },
    ],
  },
  {
    id: "address",
    title: "Address Information",
    icon: MapPin,
    tone: "rose",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Address", type: "Text", isLocked: false, isSystem: false, icon: MapPin },
      { name: "Address Type", type: "Select", isLocked: false, isSystem: false, icon: MapPin },
      { name: "Country", type: "Text", isLocked: false, isSystem: false, icon: Globe },
      { name: "State", type: "Text", isLocked: false, isSystem: false, icon: MapPin },
      { name: "City", type: "Text", isLocked: false, isSystem: false, icon: MapPin },
      { name: "Area", type: "Text", isLocked: false, isSystem: false, icon: MapPin },
      { name: "Street", type: "Text", isLocked: false, isSystem: false, icon: MapPin },
      { name: "Zip Code / Postal Code", type: "Text", isLocked: false, isSystem: false, icon: Hash },
    ],
  },
  {
    id: "social",
    title: "Social Media",
    icon: Globe2,
    tone: "sky",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "LinkedIn URL", type: "URL", isLocked: false, isSystem: false, icon: Globe2 },
      { name: "Facebook URL", type: "URL", isLocked: false, isSystem: false, icon: Globe2 },
      { name: "Instagram URL", type: "URL", isLocked: false, isSystem: false, icon: Globe2 },
      { name: "Twitter / X URL", type: "URL", isLocked: false, isSystem: false, icon: Globe2 },
      { name: "Website", type: "URL", isLocked: false, isSystem: false, icon: Globe },
    ],
  },
  {
    id: "source",
    title: "Lead Source",
    icon: Target,
    tone: "red",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Source", type: "Select", isLocked: false, isSystem: false, icon: Target },
      { name: "WhatsApp", type: "Phone", isLocked: false, isSystem: false, icon: Phone },
    ],
  },
  {
    id: "assignment",
    title: "Assignment Information",
    icon: UserCheck,
    tone: "purple",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Assigned To", type: "User", isLocked: false, isSystem: false, icon: UserCheck },
      { name: "Assigned By", type: "User", isLocked: false, isSystem: false, icon: UserCheck },
    ],
  },
  {
    id: "additional",
    title: "Additional Information",
    icon: FilePenLine,
    tone: "amber",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Notes", type: "Text", isLocked: false, isSystem: false, icon: FilePenLine },
      { name: "Remarks", type: "Text", isLocked: false, isSystem: false, icon: FilePenLine },
    ],
  },
  {
    id: "calling",
    title: "Calling Status",
    icon: PhoneCall,
    tone: "orange",
    isSystem: true,
    isLocked: false,
    fields: [
      { name: "Calling Status", type: "Select", isLocked: false, isSystem: false, icon: PhoneCall },
    ],
  },
];

export default function LeadFormPage({ onNavigate }) {
  const [isCastingMasterModalOpen, setIsCastingMasterModalOpen] = useState(false);
  const [draftData, setDraftData] = useState(null);
  const [conflictError, setConflictError] = useState(null);
  const [legacyNotice, setLegacyNotice] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const [savedSettings, setSavedSettings] = useState(readColumnSettings);
  const [selectedList, setSelectedList] = useState(() => {
    const raw = savedSettings?.selected || [];
    const validNames = new Set(
      DEFAULT_CATEGORIES.flatMap((c) => c.fields.map((f) => f.name))
    );
    const filtered = raw.filter((name) => validNames.has(name));
    if (!filtered.length) {
      return [
        "Full Name",
        "Contact",
        "Email",
        "Company Name",
        "City",
        "Country",
        "WhatsApp",
        "Calling Status",
      ];
    }
    return filtered;
  });

  const [locks, setLocks] = useState(() => new Set());

  const [customCategories, setCustomCategories] = useState(() => {
    const defaultIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
    return (savedSettings?.categories || []).filter(
      (c) => c && c.id && !defaultIds.has(c.id)
    );
  });
  const [customFields, setCustomFields] = useState(() => {
    const raw = savedSettings?.fields || {};
    const clean = {};
    for (const [k, v] of Object.entries(raw)) {
      if (Array.isArray(v)) clean[k] = [...new Set(v.filter(Boolean))];
    }
    return clean;
  });

  const [activeCategoryId, setActiveCategoryId] = useState("person");
  const [categorySearch, setCategorySearch] = useState("");
  const [fieldSearch, setFieldSearch] = useState("");
  const [fieldFilterTab, setFieldFilterTab] = useState("all"); // 'all' | 'selected' | 'available' | 'locked'

  // Table Setting State (syncs with Leads table columns)
  const [tableColumnsList, setTableColumnsList] = useState(readSavedTableColumns);
  const tableColumnsSet = useMemo(() => new Set(tableColumnsList), [tableColumnsList]);
  const [rightActiveTab, setRightActiveTab] = useState("form"); // 'form' | 'table'

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("All changes saved");
  const [isDirty, setIsDirty] = useState(false);

  // Load versioned draft schema on mount
  const loadDraft = async () => {
    try {
      setConflictError(null);
      const res = await loadDraftSchema();
      setDraftData(res);
      if (res?.schema?.categories?.length) {
        const allF = res.schema.categories.flatMap((c) => c.fields || []).filter((f) => f.status !== 'archived');
        const fById = new Map(allF.map((f) => [f.id, f]));

        const loadedSelected = [];
        const loadedTable = [];
        const loadedLocks = new Set();
        const loadedOptions = {};
        const loadedParents = {};

        allF.forEach((f) => {
          if (f.showInForm !== false) loadedSelected.push(f.label);
          if (f.showInTable) loadedTable.push(f.label);
          if (f.isLocked || f.isSystem) loadedLocks.add(f.label);
          if (f.options?.length) {
            loadedOptions[f.label] = f.options.map((o) => typeof o === 'string' ? o : o.label || o.value);
          }
          if (f.parentFieldId && fById.has(f.parentFieldId)) {
            loadedParents[f.label] = fById.get(f.parentFieldId).label;
          }
        });

        if (loadedSelected.length > 1) {
          setSelectedList(loadedSelected);
        } else if (savedSettings?.selected?.length > 1) {
          setSelectedList(savedSettings.selected);
        } else if (loadedSelected.length === 1) {
          setSelectedList(loadedSelected);
        }
        setTableColumnsList(loadedTable);
        setLocks(new Set());
        setSelectOptionsMap((prev) => ({ ...prev, ...loadedOptions }));
        setCustomParentMap((prev) => ({ ...prev, ...loadedParents }));

        const found = res.schema.categories.some((c) => (c.key === activeCategoryId || c.id === activeCategoryId) && c.status !== 'archived');
        if (!found) {
          const first = res.schema.categories.find((c) => c.status !== 'archived');
          if (first) setActiveCategoryId(first.id || first.key);
        }
      }
      const legacy = detectLegacyLocalAdditions(res.schema);
      if (legacy && legacy.length > 0) {
        setLegacyNotice(legacy);
      }
    } catch (err) {
      console.warn('[LeadMaster] loadDraft failed:', err.message);
    }
  };

  useEffect(() => {
    loadDraft();
  }, []);

  // Modals
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isEditCategoryOpen, setIsEditCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [editCategoryError, setEditCategoryError] = useState("");
  const [isAddFieldOpen, setIsAddFieldOpen] = useState(false);
  const [isSubfieldMode, setIsSubfieldMode] = useState(false);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldCategory, setNewFieldCategory] = useState("person");
  const [newFieldType, setNewFieldType] = useState("Text");
  const [newFieldParent, setNewFieldParent] = useState("");
  const [createFieldError, setCreateFieldError] = useState("");

  // Edit Field Modal State
  const [isEditFieldOpen, setIsEditFieldOpen] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editFieldName, setEditFieldName] = useState("");
  const [editFieldType, setEditFieldType] = useState("text");
  const [editFieldLayout, setEditFieldLayout] = useState("full");
  const [editFieldRequired, setEditFieldRequired] = useState(false);
  const [editFieldOptions, setEditFieldOptions] = useState([]);
  const [editFieldOptionInput, setEditFieldOptionInput] = useState("");
  const [editFieldParent, setEditFieldParent] = useState("");
  const [editFieldError, setEditFieldError] = useState("");

  // Custom field types mapping
  const [customFieldTypes, setCustomFieldTypes] = useState(() => {
    try {
      const raw = localStorage.getItem("hcj-custom-field-types");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Options builder state for Add Field modal
  const [newFieldOptions, setNewFieldOptions] = useState([]);
  const [newFieldOptionInput, setNewFieldOptionInput] = useState("");

  // Select field options management
  const [selectOptionsMap, setSelectOptionsMap] = useState(getAllSelectOptions);
  const [optionsModalField, setOptionsModalField] = useState(null);
  const [newOptionInput, setNewOptionInput] = useState("");

  useEffect(() => {
    const syncOptions = () => setSelectOptionsMap(getAllSelectOptions());
    window.addEventListener("hcj-select-options-updated", syncOptions);
    return () => window.removeEventListener("hcj-select-options-updated", syncOptions);
  }, []);

  const handleOpenOptionsModal = (fieldName) => {
    setOptionsModalField(fieldName);
    setNewOptionInput("");
  };

  const handleAddNewOptionToField = (e) => {
    e.preventDefault();
    if (!optionsModalField) return;
    const trimmed = newOptionInput.trim();
    if (!trimmed) return;
    addSelectOption(optionsModalField, trimmed);
    setNewOptionInput("");
  };

  const handleRemoveOptionFromField = (fieldName, opt) => {
    removeSelectOption(fieldName, opt);
  };

  // Sub-fields mapping & expand/collapse state
  const [customParentMap, setCustomParentMap] = useState(() => {
    try {
      const raw = localStorage.getItem("hcj-custom-parent-map");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const parentMap = useMemo(
    () => ({ ...DEFAULT_PARENT_MAP, ...customParentMap }),
    [customParentMap]
  );

  const [expandedParents, setExpandedParents] = useState(
    () => new Set(["Full Name", "Address"])
  );

  const toggleParentExpand = (parentName) => {
    setExpandedParents((prev) => {
      const next = new Set(prev);
      if (next.has(parentName)) next.delete(parentName);
      else next.add(parentName);
      return next;
    });
  };

  const [deletedFieldNames, setDeletedFieldNames] = useState(() => {
    try {
      const raw = localStorage.getItem("hcj-deleted-fields");
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Drag and drop state for reordering selected columns
  const dragItemIndex = useRef(null);
  const dragOverItemIndex = useRef(null);

  // Sync initial settings on mount and clean out obsolete phantom fields
  useEffect(() => {
    loadColumnSettings()
      .then((cfg) => {
        if (cfg) {
          setSavedSettings(cfg);
          if (cfg.selected?.length) {
            const validNames = new Set(
              DEFAULT_CATEGORIES.flatMap((c) => c.fields.map((f) => f.name))
            );
            // Also include any user-defined custom fields
            if (cfg.fields) {
              Object.values(cfg.fields).forEach((arr) => {
                if (Array.isArray(arr)) arr.forEach((f) => validNames.add(f));
              });
            }
            const filtered = cfg.selected.filter((name) => validNames.has(name));
            setSelectedList(
              filtered.length
                ? filtered
                : [
                    "Full Name",
                    "Contact",
                    "Email",
                    "Company Name",
                    "City",
                    "Country",
                    "WhatsApp",
                    "Calling Status",
                  ],
            );
          }
          setLocks(new Set());
          if (cfg.categories?.length) {
            const defaultIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
            setCustomCategories(
              cfg.categories.filter((c) => c && c.id && !defaultIds.has(c.id))
            );
          }
          if (cfg.fields) {
            const clean = {};
            for (const [k, v] of Object.entries(cfg.fields)) {
              if (Array.isArray(v)) clean[k] = [...new Set(v.filter(Boolean))];
            }
            setCustomFields(clean);
          }
          if (cfg.parents && typeof cfg.parents === "object") {
            setCustomParentMap((prev) => ({ ...prev, ...cfg.parents }));
          }
          if (cfg.fieldTypes) {
            setCustomFieldTypes((prev) => ({ ...prev, ...cfg.fieldTypes }));
          }
          if (cfg.deleted?.length) {
            setDeletedFieldNames(new Set(cfg.deleted));
          }
        }
      })
      .catch(() => {});
  }, []);

  // Merge built-in categories with custom categories and custom fields (or draftData schema when loaded)
  const allCategories = useMemo(() => {
    if (draftData?.schema?.categories?.length) {
      return draftData.schema.categories
        .filter((c) => c.status !== 'archived')
        .map((c) => {
          let sourceFields = c.fields;
          if (!Array.isArray(sourceFields) || sourceFields.length === 0) {
            sourceFields = (draftData.schema.fields || []).filter(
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
          const catFields = (sourceFields || [])
            .filter((f) => f.status !== 'archived')
            .map((f) => {
              const rawType = (f.rawType || f.type || 'text').toString().toLowerCase();
              return {
                id: f.id,
                key: f.key,
                name: f.label || f.name,
                type: rawType === 'select' ? 'Select' : rawType[0].toUpperCase() + rawType.slice(1),
                rawType,
                icon: getFieldIconByType(rawType === 'select' ? 'Select' : rawType[0].toUpperCase() + rawType.slice(1)),
                isLocked: false,
                isSystem: false,
                required: Boolean(f.required),
                layout: f.layout || 'full',
                options: f.options || [],
                parentFieldId: f.parentFieldId || null,
                visibilityRule: f.visibilityRule || null,
                showInForm: f.showInForm !== false,
                showInTable: Boolean(f.showInTable),
              };
            });
          return {
            id: c.id,
            key: c.key || c.id,
            title: c.name || c.title,
            tone: c.tone || 'blue',
            icon: resolveIcon(c.icon),
            isSystem: false,
            isLocked: false,
            fields: catFields,
          };
        });
    }

    const defaultIds = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
    const seenCatIds = new Set();
    const result = [];

    // 1. Built-in categories
    DEFAULT_CATEGORIES.forEach((cat) => {
      seenCatIds.add(cat.id);
      const seenFieldNames = new Set();
      const combined = [];

      for (const f of cat.fields) {
        if (!f || !f.name) continue;
        if (!deletedFieldNames.has(f.name) && !seenFieldNames.has(f.name)) {
          seenFieldNames.add(f.name);
          combined.push(f);
        }
      }

      for (const fName of customFields[cat.id] || []) {
        if (!fName || deletedFieldNames.has(fName) || seenFieldNames.has(fName)) continue;
        seenFieldNames.add(fName);
        const fieldType = customFieldTypes[fName] || "Text";
        combined.push({
          name: fName,
          type: fieldType,
          icon: getFieldIconByType(fieldType),
        });
      }

      result.push({
        ...cat,
        fields: combined,
      });
    });

    // 2. Genuine custom categories only (excluding any duplicate built-in categories)
    customCategories.forEach((customCat) => {
      if (!customCat || !customCat.id || seenCatIds.has(customCat.id) || defaultIds.has(customCat.id)) return;
      seenCatIds.add(customCat.id);

      const seenFieldNames = new Set();
      const combined = [];

      for (const f of customCat.fields || []) {
        const fName = typeof f === "string" ? f : f?.name;
        if (!fName || deletedFieldNames.has(fName) || seenFieldNames.has(fName)) continue;
        seenFieldNames.add(fName);
        const fieldType = customFieldTypes[fName] || (typeof f === "object" ? f.type : null) || "Text";
        combined.push({
          name: fName,
          type: fieldType,
          icon: getFieldIconByType(fieldType),
        });
      }

      for (const fName of customFields[customCat.id] || []) {
        if (!fName || deletedFieldNames.has(fName) || seenFieldNames.has(fName)) continue;
        seenFieldNames.add(fName);
        const fieldType = customFieldTypes[fName] || "Text";
        combined.push({
          name: fName,
          type: fieldType,
          icon: getFieldIconByType(fieldType),
        });
      }

      result.push({
        id: customCat.id,
        title: customCat.title,
        icon: Sliders,
        tone: customCat.tone || "blue",
        fields: combined,
      });
    });

    return result;
  }, [draftData, deletedFieldNames, customFields, customFieldTypes, customCategories]);

  // Map of all available fields
  const allFieldsMap = new Map();
  allCategories.forEach((cat) => {
    cat.fields.forEach((f) => {
      if (!allFieldsMap.has(f.name)) {
        allFieldsMap.set(f.name, { ...f, categoryId: cat.id, categoryTitle: cat.title });
      }
    });
  });

  // Selected Set for O(1) lookups
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);

  // Overall metric counts
  const totalAvailableFields = allFieldsMap.size;
  const totalSelectedCount = selectedList.length;
  const totalLockedCount = locks.size;
  const availableCount = Math.max(0, totalAvailableFields - totalSelectedCount);

  // Active Category
  const activeCategory =
    allCategories.find((c) => c.id === activeCategoryId || c.key === activeCategoryId) ||
    allCategories[0] || { id: "", title: "", fields: [] };

  // Filtered fields in active category
  const visibleFieldsInActiveCategory = (() => {
    let list = activeCategory.fields || [];

    // Search filter
    if (fieldSearch.trim()) {
      const q = fieldSearch.toLowerCase();
      list = list.filter((f) => f.name.toLowerCase().includes(q) || f.type.toLowerCase().includes(q));
    }

    // Tab filter
    if (fieldFilterTab === "selected") {
      list = list.filter((f) => selectedSet.has(f.name));
    } else if (fieldFilterTab === "available") {
      list = list.filter((f) => !selectedSet.has(f.name));
    } else if (fieldFilterTab === "locked") {
      list = list.filter((f) => locks.has(f.name));
    }

    return list;
  })();

  // Toggle field selection
  const handleToggleField = (fieldName) => {
    // If locked as mandatory (like Full Name), don't allow unselecting
    if (fieldName === "Full Name") return;

    setSelectedList((prev) => {
      let next;
      if (prev.includes(fieldName)) {
        next = prev.filter((name) => name !== fieldName);
      } else {
        next = [...prev, fieldName];
      }
      return next;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // Toggle Select All in current category
  const handleToggleSelectAllCategory = () => {
    const categoryFieldNames = activeCategory.fields.map((f) => f.name);
    const nonMandatory = categoryFieldNames.filter((name) => name !== "Full Name");
    const allSelected = nonMandatory.every((name) => selectedSet.has(name));

    setSelectedList((prev) => {
      if (allSelected) {
        // Unselect all non-mandatory in this category
        return prev.filter((name) => !nonMandatory.includes(name));
      } else {
        // Select all
        const toAdd = nonMandatory.filter((name) => !prev.includes(name));
        return [...prev, ...toAdd];
      }
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // Remove from Selected
  const handleRemoveSelected = (fieldName) => {
    if (fieldName === "Full Name") return;
    setSelectedList((prev) => prev.filter((name) => name !== fieldName));
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // Clear all non-mandatory selected
  const handleClearAll = () => {
    setSelectedList(["Full Name"]);
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // Table Setting Handlers
  const handleToggleTableColumn = (fieldName) => {
    setTableColumnsList((prev) => {
      let next;
      if (prev.includes(fieldName)) {
        next = prev.filter((name) => name !== fieldName);
        if (fieldName === "Lead ID") localStorage.removeItem("hcj-user-ticked-lead-id");
        if (fieldName === "Source") localStorage.removeItem("hcj-user-ticked-source");
        if (fieldName === "Added On") localStorage.removeItem("hcj-user-ticked-added-on");
      } else {
        next = [...prev, fieldName];
        if (fieldName === "Lead ID") localStorage.setItem("hcj-user-ticked-lead-id", "true");
        if (fieldName === "Source") localStorage.setItem("hcj-user-ticked-source", "true");
        if (fieldName === "Added On") localStorage.setItem("hcj-user-ticked-added-on", "true");
      }
      saveTableColumnsToStorage(next);
      return next;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  const handleToggleSelectAllTableCategory = () => {
    const categoryFieldNames = activeCategory.fields.map((f) => f.name);
    const allInTable = categoryFieldNames.every((name) => tableColumnsSet.has(name));

    setTableColumnsList((prev) => {
      let next;
      if (allInTable) {
        next = prev.filter((name) => !categoryFieldNames.includes(name));
      } else {
        const toAdd = categoryFieldNames.filter((name) => !prev.includes(name));
        next = [...prev, ...toAdd];
      }
      saveTableColumnsToStorage(next);
      return next;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  const handleRemoveTableColumn = (colName) => {
    setTableColumnsList((prev) => {
      const next = prev.filter((n) => n !== colName);
      saveTableColumnsToStorage(next);
      return next;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  const handleMoveTableColumn = (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= tableColumnsList.length) return;
    setTableColumnsList((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      saveTableColumnsToStorage(copy);
      return copy;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // Drag and drop reordering
  const handleDragStart = (index) => {
    dragItemIndex.current = index;
  };

  const handleDragEnter = (index) => {
    dragOverItemIndex.current = index;
  };

  const handleDragEnd = () => {
    const fromIndex = dragItemIndex.current;
    const toIndex = dragOverItemIndex.current;
    if (fromIndex !== null && toIndex !== null && fromIndex !== toIndex) {
      if (rightActiveTab === "form") {
        setSelectedList((prev) => {
          const copy = [...prev];
          const [movedItem] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, movedItem);
          return copy;
        });
      } else {
        setTableColumnsList((prev) => {
          const copy = [...prev];
          const [movedItem] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, movedItem);
          saveTableColumnsToStorage(copy);
          return copy;
        });
      }
      setIsDirty(true);
      setSaveMessage("Unsaved changes");
    }
    dragItemIndex.current = null;
    dragOverItemIndex.current = null;
  };

  // Move column Up / Down via buttons
  const handleMoveColumn = (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= selectedList.length) return;
    setSelectedList((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  const handleClearAllTableColumns = () => {
    setTableColumnsList([]);
    saveTableColumnsToStorage([]);
    setIsDirty(true);
    setSaveMessage("Unsaved changes");
  };

  // The workspace controls are intentionally local for responsive editing, but
  // the API persists the schema. Materialize the UI state into that schema
  // immediately before saving or publishing so Add New Lead receives it.
  const schemaWithWorkspaceSettings = (schema) => {
    const next = JSON.parse(JSON.stringify(schema));
    const formOrder = new Map(selectedList.map((name, index) => [name, index]));
    const tableFields = new Set(tableColumnsList);
    const applyFieldSettings = (field) => {
      const fieldName = field?.label || field?.name;
      if (!field || !fieldName) return field;
      const order = formOrder.get(fieldName);
      const isSelected = order !== undefined;
      return {
        ...field,
        // The backend accepts label; older nested category fields may only
        // carry name, so normalize it before persisting selection state.
        label: fieldName,
        name: field.name || fieldName,
        showInForm: isSelected,
        selected: isSelected,
        showInTable: tableFields.has(fieldName),
        ...(order !== undefined ? { order } : {}),
      };
    };

    if (Array.isArray(next.fields)) next.fields = next.fields.map(applyFieldSettings);
    if (Array.isArray(next.categories)) {
      next.categories = next.categories.map((category) => ({
        ...category,
        fields: (() => {
          const currentFields = Array.isArray(category.fields) ? category.fields : [];
          const defaultCategory = DEFAULT_CATEGORIES.find((item) => (
            item.id === category.id || item.id === category.key
          ));
          const existingNames = new Set(currentFields.map((field) => field?.label || field?.name));
          // Older drafts may have retained only Full Name inside `person` even
          // though Lead Master shows every selected system field. Hydrate the
          // missing selected defaults before serializing so the published
          // schema and CRM form receive the complete set.
          const missingSelectedFields = (defaultCategory?.fields || [])
            .filter((field) => formOrder.has(field.name) && !existingNames.has(field.name))
            .map((field) => ({
              id: field.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
              key: field.name,
              label: field.name,
              name: field.name,
              type: field.type || 'Text',
              rawType: String(field.type || 'text').toLowerCase(),
              categoryId: category.id,
              categoryKey: category.key,
              parentFieldId: /^(First|Middle|Last) Name$/.test(field.name) ? 'full_name' : null,
              parentField: /^(First|Middle|Last) Name$/.test(field.name) ? 'Full Name' : null,
              required: field.name === 'Full Name',
              status: 'active',
            }));
          return [...currentFields, ...missingSelectedFields]
            .map(applyFieldSettings).sort((a, b) => {
              const aOrder = formOrder.get(a.label);
              const bOrder = formOrder.get(b.label);
              if (aOrder === undefined && bOrder === undefined) return 0;
              if (aOrder === undefined) return 1;
              if (bOrder === undefined) return -1;
              return aOrder - bOrder;
            });
        })(),
      }));

      // The versioned API serializer builds its payload from schema.fields.
      // Some older drafts keep the complete field list only inside categories,
      // which previously meant a save could send Full Name alone. Rebuild the
      // root list from the just-updated category fields so every checkbox
      // choice reaches the draft and published schema.
      const fieldsById = new Map();
      next.categories.forEach((category) => {
        (category.fields || []).forEach((field) => {
          const fieldName = field?.label || field?.name;
          if (!fieldName) return;
          const id = field.id || field.key || `${category.id}:${fieldName}`;
          fieldsById.set(id, {
            ...field,
            label: fieldName,
            name: field.name || fieldName,
            categoryId: category.id || field.categoryId,
            categoryKey: category.key || field.categoryKey,
          });
        });
      });
      if (fieldsById.size) next.fields = [...fieldsById.values()];
    }
    return next;
  };

  // Save Draft (PUT /api/lead-form/draft)
  const handleSaveDraft = async () => {
    if (!draftData) return;
    setSaving(true);
    setConflictError(null);
    try {
      const schema = schemaWithWorkspaceSettings(draftData.schema);
      const res = await saveLeadFormDraft(draftData.revision, schema);
      setDraftData(res);
      setIsDirty(false);
      setSaveMessage(`Draft v${res.draftVersion} saved.`);
      cacheColumnSettings({
        selected: selectedList,
        tableColumns: tableColumnsList,
      });
      window.dispatchEvent(new Event("lead-headers-changed"));
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft was modified by another session. Your unsaved input is preserved. Click 'Reload Latest Draft' to fetch the latest server draft.");
      } else {
        setSaveMessage(err.message || "Could not save draft.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Publish (POST /api/lead-form/publish)
  const handlePublish = async () => {
    if (!draftData) return;
    setIsPublishing(true);
    setConflictError(null);
    try {
      // Always save the schema that is currently visible in Lead Master before
      // publishing.  Older drafts can contain category fields in a shape that
      // the backend accepts but a published snapshot omits.  Re-serializing
      // here makes Publish deterministic even when the user had already
      // clicked Save Draft and `isDirty` is false.
      const schema = schemaWithWorkspaceSettings(draftData.schema);
      const saveRes = await saveLeadFormDraft(draftData.revision, schema);
      setDraftData(saveRes);
      const currentRev = saveRes.revision;
      const pubRes = await publishLeadFormSchema(currentRev);
      // The versioned schema is authoritative, but retain the exact published
      // selection locally too.  This protects the CRM form from older API
      // responses that return a category with only its first nested field.
      const fieldsByCategory = {};
      const categories = (schema.categories || []).map((category) => {
        const categoryId = category.key || category.id;
        const fieldNames = (category.fields || [])
          .map((field) => field.label || field.name)
          .filter(Boolean);
        fieldsByCategory[categoryId] = fieldNames;
        return {
          id: categoryId,
          title: category.name || category.title || categoryId,
          tone: category.tone || 'blue',
          fields: fieldNames,
        };
      });
      setDraftData((prev) => ({
        ...prev,
        currentPublishedVersion: pubRes.version,
        revision: pubRes.revision,
      }));
      setIsDirty(false);
      setSaveMessage(`Published v${pubRes.version} successfully!`);
      // Refresh the shared published-schema cache before notifying the CRM
      // pages, so form fields and table columns use the same version.
      await loadColumnSettings().catch(() => null);
      // loadColumnSettings reads the server response, which may be the
      // incomplete legacy shape.  Restore the exact just-published snapshot
      // after that refresh so the CRM page receives the full selection.
      cacheColumnSettings({
        selected: selectedList,
        tableColumns: tableColumnsList,
        categories,
        fields: fieldsByCategory,
        publishedVersion: pubRes.version,
      });
      saveTableColumnsToStorage(tableColumnsList);
      window.dispatchEvent(new Event("lead-headers-changed"));
      window.dispatchEvent(new Event("lead-schema-published"));
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft changed on the server. Reload draft before publishing.");
      } else {
        setSaveMessage(err.message || "Failed to publish.");
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleReloadDraft = async () => {
    setConflictError(null);
    await loadDraft();
  };

  const handleImportLegacy = async () => {
    if (!draftData || !legacyNotice?.length) return;
    setSaving(true);
    try {
      const clonedSchema = JSON.parse(JSON.stringify(draftData.schema));
      for (const item of legacyNotice) {
        const field = clonedSchema.fields?.find((f) => f.id === item.fieldId || f.label === item.label);
        if (field) {
          if (item.type === 'options' && item.missing?.length) {
            const existingVals = (field.options || []).map((o) => (typeof o === 'string' ? o : o.value || o.label));
            const newOpts = item.missing.filter((m) => !existingVals.includes(m)).map((val, idx) => ({
              id: `opt_legacy_${Date.now()}_${idx}`,
              label: val,
              value: val,
              order: (field.options?.length || 0) + idx,
              active: true,
            }));
            field.options = [...(field.options || []), ...newOpts];
          }
          if (item.type === 'parent' && item.parentFieldId) {
            field.parentFieldId = item.parentFieldId;
          }
          if (item.type === 'type' && item.localType) {
            field.rawType = String(item.localType).toLowerCase();
            field.type = String(item.localType).toLowerCase();
          }
        }
      }
      const res = await saveLeadFormDraft(draftData.revision, clonedSchema);
      setDraftData(res);
      clearLegacyLocalStorage();
      setLegacyNotice(null);
      setSaveMessage("Legacy browser settings imported into draft.");
    } catch (err) {
      setSaveMessage(err.message || "Failed to import settings.");
    } finally {
      setSaving(false);
    }
  };

  // Compatibility handleSave
  const handleSave = handleSaveDraft;

  // Open Edit Category Modal
  const handleOpenEditCategoryModal = (cat) => {
    setEditingCategory(cat);
    setEditCategoryName(cat.title || cat.name || "");
    setEditCategoryError("");
    setIsEditCategoryOpen(true);
  };

  // Submit Edit Category (PATCH /api/leads/categories/:categoryId)
  const handleEditCategorySubmit = async (e) => {
    e.preventDefault();
    setEditCategoryError("");
    const name = editCategoryName.trim();
    if (!name) {
      setEditCategoryError("Please enter a valid category name.");
      return;
    }

    setSaving(true);
    try {
      if (draftData && editingCategory) {
        const res = await updateCategoryApi(draftData.revision, editingCategory.id, {
          name,
        });
        setDraftData(res);
        setIsEditCategoryOpen(false);
        setEditingCategory(null);
        setIsDirty(false);
        setSaveMessage(`Category "${name}" updated in draft.`);
      }
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft was modified elsewhere. Your edits were preserved. Reload latest draft to retry.");
      } else {
        setEditCategoryError(err.message || "Failed to update category.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Delete Category Handler (DELETE /api/leads/categories/:id)
  const handleDeleteCategory = async (categoryId, categoryTitle) => {
    if (!window.confirm(`Are you sure you want to archive category "${categoryTitle}"?`)) return;
    setSaving(true);
    try {
      if (draftData) {
        const res = await archiveCategoryApi(draftData.revision, categoryId);
        setDraftData(res);
        if (activeCategoryId === categoryId) {
          const first = res.schema.categories.find((c) => c.status !== 'archived');
          if (first) setActiveCategoryId(first.id);
        }
        setSaveMessage(`Category "${categoryTitle}" archived.`);
      }
    } catch (err) {
      if (err.status === 403) {
        alert(`System or protected category cannot be archived: ${err.message}`);
      } else if (err.status === 409) {
        setConflictError("The draft was modified elsewhere. Reload draft to retry.");
      } else {
        alert(err.message || "Failed to archive category.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Add Category Handler (POST /api/lead-form/categories)
  const handleAddCategorySubmit = async (e) => {
    e.preventDefault();
    const title = newCategoryName.trim();
    if (!title) return;

    setSaving(true);
    try {
      if (draftData) {
        const res = await createCategoryVersionApi(draftData.revision, {
          name: title,
          tone: "blue",
          description: "",
          icon: "Folder",
        });
        setDraftData(res);
        if (res.item?.id) setActiveCategoryId(res.item.id);
      }
      setNewCategoryName("");
      setIsAddCategoryOpen(false);
      setIsDirty(false);
      setSaveMessage("Category added successfully");
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft was modified elsewhere. Reload draft to retry.");
      } else {
        alert(err.message || "Failed to create category");
      }
    } finally {
      setSaving(false);
    }
  };

  // Add Field Handler (POST /api/lead-form/fields)
  const handleAddFieldSubmit = async (e) => {
    e.preventDefault();
    setCreateFieldError("");
    const name = newFieldName.trim().replace(/[.$]/g, "");
    if (!name) {
      const msg = "Please enter a valid field name.";
      setCreateFieldError(msg);
      setSaveMessage(msg);
      return;
    }

    setSaving(true);
    try {
      if (draftData) {
        const targetCategory = newFieldCategory || activeCategoryId || "person";
        let resolvedParentId = null;
        if (isSubfieldMode && newFieldParent) {
          const p = draftData.schema.fields.find(
            (f) => (f.label === newFieldParent || f.id === newFieldParent || f.key === newFieldParent) && f.status !== 'archived'
          );
          if (p) resolvedParentId = p.id;
        }

        const rawType = (newFieldType || "Text").toString().toLowerCase();

        const res = await createFieldApi(draftData.revision, {
          categoryId: targetCategory,
          label: name,
          type: rawType,
          layout: "full",
          required: false,
          options: (rawType === "select" || rawType === "multiselect" || rawType === "radio") ? newFieldOptions : [],
          parentFieldId: resolvedParentId,
          showInForm: true,
          showInTable: false,
          isLocked: false,
        });

        setDraftData(res);
        setIsAddFieldOpen(false);
        setIsSubfieldMode(false);
        setNewFieldName("");
        setNewFieldParent("");
        setNewFieldOptions([]);
        setNewFieldOptionInput("");
        setCreateFieldError("");
        setIsDirty(false);
        setSaveMessage(`Field "${name}" created in draft.`);
      }
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft was updated elsewhere. Your inputs were preserved. Click 'Reload Latest Draft' to fetch latest server draft.");
      } else {
        setCreateFieldError(err.message || "Failed to create field.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Open Edit Modal for a custom field
  const handleOpenEditModal = (field) => {
    setEditingField(field);
    setEditFieldName(field.name || field.label || "");
    setEditFieldType((field.rawType || field.type || "text").toString().toLowerCase());
    setEditFieldLayout(field.layout || "full");
    setEditFieldRequired(Boolean(field.required));
    setEditFieldOptions(Array.isArray(field.options) ? [...field.options] : []);
    setEditFieldOptionInput("");
    setEditFieldParent(field.parentFieldId || "");
    setEditFieldError("");
    setIsEditFieldOpen(true);
  };

  // Submit Edit Field
  const handleEditFieldSubmit = async (e) => {
    e.preventDefault();
    setEditFieldError("");
    const name = editFieldName.trim().replace(/[.$]/g, "");
    if (!name) {
      setEditFieldError("Please enter a valid field name.");
      return;
    }

    setSaving(true);
    try {
      if (draftData && editingField) {
        const rawType = (editFieldType || "text").toString().toLowerCase();
        const layoutClean = editFieldLayout === "third" || editFieldLayout === "1/3" ? "third" : (editFieldLayout === "half" ? "half" : "full");

        const res = await updateFieldApi(draftData.revision, editingField.id, {
          label: name,
          type: rawType,
          layout: layoutClean,
          required: Boolean(editFieldRequired),
          options: ["select", "radio", "multiselect"].includes(rawType) ? editFieldOptions : [],
          parentFieldId: editFieldParent || null,
          validation: {},
        });

        setDraftData(res);
        setIsEditFieldOpen(false);
        setEditingField(null);
        setIsDirty(false);
        setSaveMessage(`Field "${name}" updated in draft.`);
      }
    } catch (err) {
      if (err.status === 409) {
        setConflictError("The draft was updated elsewhere. Your inputs were preserved. Click 'Reload Latest Draft' to fetch latest server draft.");
      } else {
        setEditFieldError(err.message || "Failed to update field.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Delete / Archive Field Handler (DELETE /api/leads/fields/:id)
  const handleDeleteField = async (fieldName) => {
    if (!window.confirm(`Are you sure you want to archive "${fieldName}"?`)) return;

    setSaving(true);
    try {
      if (draftData) {
        const targetField = draftData.schema.fields.find(
          (f) => (f.id === fieldName || f.label === fieldName || f.key === fieldName) && f.status !== 'archived'
        );
        if (!targetField) return;
        const res = await archiveFieldApi(draftData.revision, targetField.id);
        setDraftData(res);
        setSaveMessage(`Field "${targetField.label}" archived.`);
      }
    } catch (err) {
      if (err.status === 403) {
        alert(`System or locked field cannot be archived: ${err.message}`);
      } else if (err.status === 409) {
        setConflictError("The draft changed on the server. Reload draft to retry.");
      } else {
        alert(err.message || "Failed to archive field.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Category dropdown options for Add Field modal
  const categoryDropdownOptions = allCategories.map((c) => ({
    value: c.id,
    label: c.title,
    icon: c.icon || Hash,
  }));

  // Candidate parent fields for Add Field modal (non-subfields in selected category or across all categories)
  const currentCatForOptions = allCategories.find((c) => c.id === newFieldCategory);
  const catCandidates = (currentCatForOptions?.fields || []).filter((f) => !parentMap[f.name]);
  const parentFieldDropdownOptions =
    catCandidates.length > 0
      ? catCandidates.map((f) => ({
          value: f.name,
          label: f.name,
          icon: f.icon || getFieldIconByType(f.type || "Text"),
        }))
      : allCategories.flatMap((cat) =>
          (cat.fields || [])
            .filter((f) => !parentMap[f.name])
            .map((f) => ({
              value: f.name,
              label: `${f.name} (${cat.title})`,
              icon: f.icon || getFieldIconByType(f.type || "Text"),
            }))
        );

  // Filter categories by search
  const filteredCategories = !categorySearch.trim()
    ? allCategories
    : allCategories.filter((c) => c.title.toLowerCase().includes(categorySearch.toLowerCase()));

  return (
    <main className="lead-form-page slc-page min-h-[calc(100vh-77px)] p-[14px_20px_60px] bg-[#f8fafc] dark:bg-[#071624] text-[#0f172a] dark:text-[#e2eeff] font-sans box-border">
      {/* 1. TOP HEADER & METRICS BAR */}
      <header className="slc-top-bar flex items-center justify-between max-[900px]:flex-col max-[900px]:items-start gap-5 p-4 sm:p-[16px_20px] bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] flex-wrap">
        <div className="slc-title-group flex items-center gap-4">
          <div className="slc-icon-badge w-12 h-12 flex items-center justify-center shrink-0 bg-[#eff6ff] dark:bg-[#17385a] text-[#2563eb] dark:text-[#60a5fa] border border-[#dbeafe] dark:border-[#274d75] rounded-[12px]">
            <Table2 size={24} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="m-0 text-[21px] font-bold text-[#0f172a] dark:text-[#e2eeff] tracking-[-0.02em]">Select Lead Columns</h1>
            <p className="m-0 mt-[3px] text-[13.5px] text-[#64748b] dark:text-[#8da4be]">Choose the information shown in your leads table.</p>
          </div>
        </div>

        <div className="slc-header-actions flex items-center gap-2.5 flex-wrap max-[900px]:w-full">
          <button
            type="button"
            className="slc-btn slc-btn-outline inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#f59e0b]/50 dark:border-[#f59e0b]/40 bg-[#fffbeb] dark:bg-[#1f170c] text-[#b45309] dark:text-[#fbbf24] hover:bg-[#fef3c7] dark:hover:bg-[#2c1f0e] hover:border-[#f59e0b] shadow-sm"
            onClick={() => {
              if (onNavigate) {
                onNavigate('/master/casting-master');
              } else {
                setIsCastingMasterModalOpen(true);
              }
            }}
            title="Open Casting Master"
          >
            <Gem size={16} strokeWidth={2.2} className="text-[#f59e0b]" /> Casting Master
          </button>

          <button
            type="button"
            className="slc-btn slc-btn-outline inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white"
            onClick={() => setIsAddCategoryOpen(true)}
          >
            <Plus size={16} strokeWidth={2.4} /> Add Category
          </button>

          <button
            type="button"
            className="slc-btn slc-btn-outline inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white"
            onClick={() => {
              setNewFieldCategory(activeCategoryId);
              setNewFieldParent("");
              setIsSubfieldMode(false);
              setCreateFieldError("");
              setIsAddFieldOpen(true);
            }}
          >
            <Plus size={16} strokeWidth={2.4} /> Add Field
          </button>

          {/* Metric Badges */}
          <div className="slc-metric-pill metric-selected flex items-center gap-1.5 px-3 py-[7px] rounded-[9px] text-[12.5px] border bg-[#eff6ff] dark:bg-[#17385a] border-[#bfdbfe] dark:border-[#274d75]">
            <strong className="text-[13.5px] font-bold text-[#1d4ed8] dark:text-[#93c5fd]">{totalSelectedCount}</strong>
            <span className="text-[11.5px] font-medium text-[#2563eb] dark:text-[#60a5fa]">Selected</span>
          </div>

          <div className="slc-metric-pill metric-available flex items-center gap-1.5 px-3 py-[7px] rounded-[9px] text-[12.5px] border bg-[#f8fafc] dark:bg-[#122d46] border-[#e2e8f0] dark:border-[#1f4263]">
            <strong className="text-[13.5px] font-bold text-[#334155] dark:text-[#e2eeff]">{availableCount}</strong>
            <span className="text-[11.5px] font-medium text-[#64748b] dark:text-[#8da4be]">Available</span>
          </div>


          {/* Published Version Badge */}
          <div className="slc-metric-pill flex items-center gap-1.5 px-3 py-[7px] rounded-[9px] text-[12px] border bg-[#ecfdf5] dark:bg-[#064e3b]/30 border-[#a7f3d0] dark:border-[#047857]/50 text-[#047857] dark:text-[#34d399] font-medium">
            <span className="w-2 h-2 rounded-full bg-[#10b981]"></span>
            <span>Published <strong>v{draftData?.currentPublishedVersion || 1}</strong></span>
          </div>

          {/* Save Draft Button */}
          <button
            type="button"
            className="slc-btn slc-btn-outline inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white disabled:opacity-65 disabled:cursor-not-allowed"
            onClick={handleSaveDraft}
            disabled={saving || isPublishing}
          >
            {saving ? "Saving…" : "Save Draft"}
          </button>

          {/* Publish Button */}
          <button
            type="button"
            className={`slc-btn slc-btn-primary inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)] disabled:opacity-65 disabled:cursor-not-allowed ${isPublishing ? "is-loading" : ""}`}
            onClick={handlePublish}
            disabled={isPublishing || saving}
          >
            {isPublishing ? "Publishing…" : "Publish"}
          </button>
        </div>
      </header>

      {/* 409 Conflict Banner */}
      {conflictError && (
        <div className="mt-3.5 flex items-center justify-between p-3.5 rounded-[12px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-[13px] text-red-700 dark:text-red-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="text-red-600 shrink-0" />
            <span>{conflictError}</span>
          </div>
          <button
            type="button"
            onClick={handleReloadDraft}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-[12.5px] transition shadow-sm"
          >
            Reload Latest Draft
          </button>
        </div>
      )}

      {/* Legacy LocalStorage Notice Banner */}
      {legacyNotice && legacyNotice.length > 0 && (
        <div className="mt-3.5 flex items-center justify-between p-3.5 rounded-[12px] bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-[13px] text-blue-700 dark:text-blue-300 flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Info size={18} className="text-blue-600 shrink-0" />
            <span>Legacy browser configuration detected ({legacyNotice.length} custom options/hierarchy items). Would you like to import them into your server draft?</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleImportLegacy}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[12.5px] transition shadow-sm"
            >
              {saving ? "Importing…" : "Import to Draft"}
            </button>
            <button
              type="button"
              onClick={() => {
                clearLegacyLocalStorage();
                setLegacyNotice(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-transparent hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-semibold text-[12.5px] transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 2. THREE COLUMN WORKSPACE */}
      <section className="slc-workspace-grid grid grid-cols-[260px_1.15fr_360px] max-[1280px]:grid-cols-[240px_1fr] max-[900px]:grid-cols-1 gap-4 mt-3.5 items-start">
        {/* COLUMN 1: CATEGORIES */}
        <div className="slc-card slc-categories-panel flex flex-col self-start h-auto max-h-[calc(100vh-270px)] overflow-hidden p-4 bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
          <div className="slc-card-header">
            <h3 className="m-0 text-[15px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Categories</h3>
          </div>

          <div className="slc-search-box flex items-center gap-2 h-[38px] px-3 bg-[#f8fafc] dark:bg-[#091a2b] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[8px] mt-3 transition-all duration-[180ms] ease-out focus-within:bg-white dark:focus-within:bg-[#091a2b] focus-within:border-[#3b82f6] focus-within:ring-[3px] focus-within:ring-[#3b82f6]/12">
            <Search size={15} className="slc-search-icon text-[#94a3b8] shrink-0" />
            <input
              type="text"
              placeholder="Search categories..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              aria-label="Search categories"
              className="border-0 outline-none bg-transparent text-[13px] text-[#1e293b] dark:text-[#e2eeff] placeholder-[#94a3b8] w-full"
            />
          </div>

          <div className="slc-category-list flex flex-col gap-1 mt-3 overflow-y-auto max-h-[calc(100vh-350px)] min-h-0 pr-1 [scrollbar-width:thin]">
            {filteredCategories.map((cat) => {
              const IconComponent = cat.icon || Table2;
              const isCatActive = cat.id === activeCategoryId || cat.key === activeCategoryId;
              const catFieldNames = cat.fields.map((f) => f.name);
              const selectedInCat = catFieldNames.filter((name) =>
                selectedSet.has(name),
              ).length;
              const totalInCat = catFieldNames.length;
              const toneClasses = CATEGORY_TONE_STYLES[cat.tone] || CATEGORY_TONE_STYLES.blue;

              const isCustomCategory = !cat.isSystem && !cat.isLocked && !DEFAULT_CATEGORIES.some((d) => d.id === cat.id || d.id === cat.key) && !SYSTEM_CATEGORY_IDS.has(cat.id) && !SYSTEM_CATEGORY_IDS.has(cat.key);

              return (
                <div key={cat.id} className="group/cat relative flex items-center w-full">
                  <div
                    role="button"
                    tabIndex={0}
                    className={`slc-category-item flex items-center gap-2.5 p-[10px_12px] rounded-[9px] border text-left cursor-pointer transition-all duration-[160ms] ease-out w-full ${isCatActive ? "is-active bg-[#eff6ff] dark:bg-[#163c63] border-[#bfdbfe] dark:border-[#2a6199]" : "border-transparent bg-transparent hover:bg-[#f8fafc] dark:hover:bg-[#153450]"}`}
                    onClick={() => setActiveCategoryId(cat.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setActiveCategoryId(cat.id);
                      }
                    }}
                  >
                    <span className={`slc-cat-icon w-[30px] h-[30px] flex items-center justify-center rounded-[7px] shrink-0 ${toneClasses}`}>
                      <IconComponent size={18} strokeWidth={2.2} />
                    </span>
                    <span className={`slc-cat-title flex-1 text-[13.5px] truncate ${isCatActive ? "font-semibold text-[#1d4ed8] dark:text-[#93c5fd]" : "font-medium text-[#1e293b] dark:text-[#c9dcf0]"}`}>{cat.title}</span>
                    <span className={`slc-cat-badge text-[11px] font-semibold shrink-0 px-2 py-[3px] rounded-[12px] ${isCatActive ? "bg-[#dbeafe] dark:bg-[#1c446c] text-[#1e40af] dark:text-[#93c5fd]" : "bg-[#f1f5f9] dark:bg-[#14304b] text-[#64748b] dark:text-[#8da4be]"}`}>
                      {selectedInCat} / {totalInCat}
                    </span>
                    <div className="absolute right-8 flex items-center gap-1 opacity-0 pointer-events-none group-hover/cat:pointer-events-auto group-hover/cat:opacity-100 hover:!opacity-100 transition-all bg-inherit">
                      <button
                        type="button"
                        title={`Edit category "${cat.title}"`}
                        aria-label={`Edit category ${cat.title}`}
                        className="p-1 rounded hover:bg-[#eff6ff] dark:hover:bg-[#153450] text-[#94a3b8] hover:text-[#2563eb] dark:hover:text-[#60a5fa] transition-all cursor-pointer shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditCategoryModal(cat);
                        }}
                      >
                        <Edit2 size={13} strokeWidth={2.2} />
                      </button>
                      <button
                        type="button"
                        title={`Delete category "${cat.title}"`}
                        aria-label={`Delete category ${cat.title}`}
                        className="p-1 rounded hover:bg-[#fee2e2] dark:hover:bg-[#451214] text-[#94a3b8] hover:text-[#dc2626] dark:hover:text-[#f87171] transition-all cursor-pointer shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCategory(cat.id, cat.title);
                        }}
                      >
                        <Trash2 size={13} strokeWidth={2.2} />
                      </button>
                    </div>
                    <ChevronRight size={15} className={`slc-cat-arrow shrink-0 group-hover/cat:hidden ${isCatActive ? "text-[#2563eb] dark:text-[#60a5fa]" : "text-[#cbd5e1] dark:text-[#335678]"}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* COLUMN 2: FIELDS IN CATEGORY */}
        <div className="slc-card slc-fields-panel flex flex-col self-start h-auto max-h-[calc(100vh-270px)] overflow-hidden p-4 bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
          <div className="slc-fields-top flex items-center justify-between gap-4 flex-wrap shrink-0">
            <div className="slc-fields-heading">
              <h3 className="m-0 text-[16px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Fields in {activeCategory.title}</h3>
              <p className="m-0 mt-[3px] text-[13px] text-[#64748b] dark:text-[#8da4be]">Select the fields you want to display in your leads table.</p>
            </div>

            <div className="slc-search-box slc-fields-search flex items-center gap-2 h-[38px] px-3 bg-[#f8fafc] dark:bg-[#091a2b] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[8px] w-[220px] max-[600px]:w-full transition-all duration-[180ms] ease-out focus-within:bg-white dark:focus-within:bg-[#091a2b] focus-within:border-[#3b82f6] focus-within:ring-[3px] focus-within:ring-[#3b82f6]/12">
              <Search size={15} className="slc-search-icon text-[#94a3b8] shrink-0" />
              <input
                type="text"
                placeholder="Search fields..."
                value={fieldSearch}
                onChange={(e) => setFieldSearch(e.target.value)}
                aria-label="Search fields"
                className="border-0 outline-none bg-transparent text-[13px] text-[#1e293b] dark:text-[#e2eeff] placeholder-[#94a3b8] w-full"
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="slc-filter-pills flex items-center gap-2 mt-3.5 pb-3 border-b border-[#f1f5f9] dark:border-[#1a3c5d] flex-wrap shrink-0">
            <button
              type="button"
              className={`slc-filter-pill inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full text-[12.5px] font-medium cursor-pointer border transition-all duration-[160ms] ease-out ${
                fieldFilterTab === "all"
                  ? "active border-transparent bg-[#2563eb] text-white font-semibold shadow-[0_1px_3px_rgba(37,99,235,0.25)]"
                  : "border-transparent bg-[#f1f5f9] dark:bg-[#14304b] text-[#475569] dark:text-[#8da4be] hover:bg-[#e2e8f0] dark:hover:bg-[#1c446c] hover:text-[#0f172a] dark:hover:text-[#f8fafc]"
              }`}
              onClick={() => setFieldFilterTab("all")}
            >
              All <span className="font-semibold text-[11.5px]">{activeCategory.fields.length}</span>
            </button>

            <button
              type="button"
              className={`slc-filter-pill inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full text-[12.5px] font-medium cursor-pointer border transition-all duration-[160ms] ease-out ${
                fieldFilterTab === "selected"
                  ? "active border-transparent bg-[#2563eb] text-white font-semibold shadow-[0_1px_3px_rgba(37,99,235,0.25)]"
                  : "border-transparent bg-[#f1f5f9] dark:bg-[#14304b] text-[#475569] dark:text-[#8da4be] hover:bg-[#e2e8f0] dark:hover:bg-[#1c446c] hover:text-[#0f172a] dark:hover:text-[#f8fafc]"
              }`}
              onClick={() => setFieldFilterTab("selected")}
            >
              Selected{" "}
              <span className="font-semibold text-[11.5px]">
                {
                  activeCategory.fields.filter((f) => selectedSet.has(f.name))
                    .length
                }
              </span>
            </button>

            <button
              type="button"
              className={`slc-filter-pill inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full text-[12.5px] font-medium cursor-pointer border transition-all duration-[160ms] ease-out ${
                fieldFilterTab === "available"
                  ? "active border-transparent bg-[#2563eb] text-white font-semibold shadow-[0_1px_3px_rgba(37,99,235,0.25)]"
                  : "border-transparent bg-[#f1f5f9] dark:bg-[#14304b] text-[#475569] dark:text-[#8da4be] hover:bg-[#e2e8f0] dark:hover:bg-[#1c446c] hover:text-[#0f172a] dark:hover:text-[#f8fafc]"
              }`}
              onClick={() => setFieldFilterTab("available")}
            >
              Available{" "}
              <span className="font-semibold text-[11.5px]">
                {
                  activeCategory.fields.filter((f) => !selectedSet.has(f.name))
                    .length
                }
              </span>
            </button>
          </div>

          {/* Fields Table */}
          <div className="slc-table-wrapper mt-2 overflow-x-auto overflow-y-auto max-h-[calc(100vh-400px)] min-h-0 pr-0.5 [scrollbar-width:thin]">
            <table className="slc-table w-full border-collapse text-left">
              <thead>
                <tr>
                  <th className="slc-th-check sticky top-0 z-[5] bg-white dark:bg-[#0f273d] p-[10px_8px] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] border-b border-[#e2e8f0] dark:border-[#1f4263] w-10 text-center" title="Toggle form fields in this category">
                    <button
                      type="button"
                      className="slc-header-check-btn inline-flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer"
                      onClick={handleToggleSelectAllCategory}
                      title="Select / Deselect all in category (Lead Form)"
                      aria-label="Toggle all form fields"
                    >
                      <span
                        className={`slc-checkbox-box w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                          activeCategory.fields
                            .filter((f) => f.name !== "Full Name")
                            .every((f) => selectedSet.has(f.name))
                            ? "checked border-[#2563eb] bg-[#2563eb] text-white"
                            : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                        }`}
                      >
                        <Check size={12} strokeWidth={3} />
                      </span>
                    </button>
                  </th>
                  <th className="slc-th-name sticky top-0 z-[5] bg-white dark:bg-[#0f273d] p-[10px_8px] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] border-b border-[#e2e8f0] dark:border-[#1f4263]">Field name</th>
                  <th className="slc-th-type sticky top-0 z-[5] bg-white dark:bg-[#0f273d] p-[10px_8px] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] border-b border-[#e2e8f0] dark:border-[#1f4263]">Type</th>
                  <th className="slc-th-status sticky top-0 z-[5] bg-white dark:bg-[#0f273d] p-[10px_8px] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] border-b border-[#e2e8f0] dark:border-[#1f4263]">Status</th>
                  <th className="slc-th-table-setting sticky top-0 z-[5] bg-white dark:bg-[#0f273d] p-[10px_8px] text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] border-b border-[#e2e8f0] dark:border-[#1f4263] w-[145px]">
                    <div className="slc-th-table-heading flex items-center gap-2 font-bold text-[#0f172a] dark:text-[#e2eeff]">
                      <button
                        type="button"
                        className="slc-header-check-btn inline-flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer"
                        onClick={handleToggleSelectAllTableCategory}
                        title="Toggle all category fields in Leads Table"
                        aria-label="Toggle all in Leads Table"
                      >
                        <span
                          className={`slc-checkbox-box tone-teal w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                            activeCategory.fields.every((f) => tableColumnsSet.has(f.name))
                              ? "checked border-[#0284c7] bg-[#0284c7] text-white"
                              : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                      </button>
                      <span className="slc-th-table-title text-[11px] font-bold uppercase tracking-[0.05em] text-[#475569] dark:text-[#8da4be]">Table Setting</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  // Separate top-level fields from sub-fields in current category
                  const subsByParent = {};
                  const topLevels = [];
                  const seenInTable = new Set();

                  visibleFieldsInActiveCategory.forEach((field) => {
                    if (!field?.name || seenInTable.has(field.name)) return;
                    seenInTable.add(field.name);

                    const parent = parentMap[field.name];
                    if (parent) {
                      if (!subsByParent[parent]) subsByParent[parent] = [];
                      if (!subsByParent[parent].some((f) => f.name === field.name)) {
                        subsByParent[parent].push(field);
                      }
                    } else {
                      if (!topLevels.some((f) => f.name === field.name)) {
                        topLevels.push(field);
                      }
                    }
                  });

                  // If search matched a subfield whose parent isn't in topLevels, include parent
                  Object.keys(subsByParent).forEach((pName) => {
                    if (!topLevels.some((f) => f.name === pName)) {
                      const found = (activeCategory.fields || []).find((f) => f.name === pName);
                      if (found) topLevels.push(found);
                    }
                  });

                  return topLevels.map((field) => {
                    const isSelected = selectedSet.has(field.name);
                    const isMandatory = field.name === "Full Name";
                    const isLocked = false;
                    const isInTable = tableColumnsSet.has(field.name);
                    const FieldIcon = field.icon || FileText;
                    const childSubs = subsByParent[field.name] || [];
                    const hasSubs = childSubs.length > 0;
                    const isExpanded = expandedParents.has(field.name);

                    return (
                      <Fragment key={field.name}>
                        {/* Parent Field Row */}
                        <tr
                          className={`slc-field-row group/row border-b border-[#f1f5f9] dark:border-[#173754] transition-colors duration-150 hover:bg-[#f8fafc] dark:hover:bg-[#153450] ${
                            hasSubs ? "is-parent-row bg-white dark:bg-[#0f273d]" : ""
                          } ${isSelected ? "is-row-selected bg-[#fdfefe] dark:bg-[#0f2a42]" : ""}`}
                        >
                          {/* Checkbox (Lead Form selection) */}
                          <td className="slc-td-check p-[10px_8px] text-[13px] align-middle text-center">
                            <button
                              type="button"
                              className="slc-row-check-btn inline-flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer"
                              onClick={() => handleToggleField(field.name)}
                              aria-label={`Toggle ${field.name} for Lead Form`}
                              title={isSelected ? "In Lead Form (click to hide)" : "Hidden from Lead Form (click to add)"}
                            >
                              <span
                                className={`slc-checkbox-box w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                                  isSelected ? "checked border-[#2563eb] bg-[#2563eb] text-white" : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                                }`}
                              >
                                <Check size={12} strokeWidth={3} />
                              </span>
                            </button>
                          </td>

                          {/* Field Name & Icon */}
                          <td className="slc-td-name p-[10px_8px] text-[13px] align-middle text-[#334155] dark:text-[#c9dcf0]">
                            <div className="slc-field-identity flex items-center gap-[9px]">
                              {hasSubs && (
                                <button
                                  type="button"
                                  className={`slc-toggle-expand-btn inline-flex items-center justify-center w-[18px] h-[18px] p-0 border-0 rounded-[4px] bg-transparent text-[#64748b] dark:text-[#8da4be] hover:bg-[#f1f5f9] dark:hover:bg-[#1c446c] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150 mr-1 shrink-0 cursor-pointer ${
                                    isExpanded ? "is-expanded rotate-90 text-[#2563eb] dark:text-[#60a5fa]" : ""
                                  }`}
                                  onClick={() => toggleParentExpand(field.name)}
                                  title={isExpanded ? "Collapse sub-fields" : "Expand sub-fields"}
                                  aria-label={isExpanded ? "Collapse sub-fields" : "Expand sub-fields"}
                                >
                                  <ChevronRight size={13} strokeWidth={2.6} />
                                </button>
                              )}
                              <span className="slc-field-icon-wrap text-[#2563eb] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                                <FieldIcon size={16} strokeWidth={2} />
                              </span>
                              <span className="slc-field-label font-medium text-[#1e293b] dark:text-[#e2eeff]">{field.name}</span>
                              {hasSubs && (
                                <span className="slc-subfield-count text-[11.5px] font-medium text-[#94a3b8] dark:text-[#64748b] ml-1.5">
                                  ({childSubs.length})
                                </span>
                              )}
                              {!parentMap[field.name] && (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 h-[22px] px-1.5 border-0 rounded-[5px] bg-[#eff6ff] dark:bg-[#153450] text-[#2563eb] dark:text-[#60a5fa] text-[11px] font-semibold opacity-0 group-hover/row:opacity-100 max-[768px]:opacity-100 transition-all duration-150 ml-1.5 shrink-0 cursor-pointer hover:bg-[#dbeafe] dark:hover:bg-[#1d4368]"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setNewFieldCategory(activeCategoryId);
                                    setIsSubfieldMode(true);
                                    setNewFieldParent(field.name);
                                    setCreateFieldError("");
                                    setIsAddFieldOpen(true);
                                  }}
                                  title={`Add a nested sub-field under ${field.name}`}
                                >
                                  <CornerDownRight size={11} strokeWidth={2.6} /> Sub-field
                                </button>
                              )}
                              <button
                                type="button"
                                className="inline-flex items-center justify-center w-[22px] h-[22px] p-0 border-0 rounded-[5px] bg-transparent text-[#94a3b8] hover:bg-[#eff6ff] dark:hover:bg-[#153450] hover:text-[#2563eb] dark:hover:text-[#60a5fa] opacity-0 group-hover/row:opacity-100 max-[768px]:opacity-60 transition-all duration-150 ml-1 shrink-0 cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(field);
                                }}
                                title={`Edit field "${field.name}"`}
                                aria-label={`Edit ${field.name}`}
                              >
                                <Edit2 size={13} strokeWidth={2} />
                              </button>
                              <button
                                type="button"
                                className="slc-row-delete-btn inline-flex items-center justify-center w-[22px] h-[22px] p-0 border-0 rounded-[5px] bg-transparent text-[#94a3b8] hover:bg-[#fee2e2] dark:hover:bg-[#451a1a] hover:text-[#dc2626] dark:hover:text-[#f87171] opacity-0 group-hover/row:opacity-100 max-[768px]:opacity-60 transition-all duration-150 ml-1.5 shrink-0 cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteField(field.name);
                                }}
                                title={`Delete field "${field.name}"`}
                                aria-label={`Delete ${field.name}`}
                              >
                                <Trash2 size={13} strokeWidth={2} />
                              </button>
                            </div>
                          </td>

                          {/* Type */}
                          <td className="slc-td-type p-[10px_8px] text-[13px] align-middle">
                            {field.type === "Select" ? (
                              <button
                                type="button"
                                className="slc-type-pill is-clickable inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[6px] text-[11.5px] font-medium cursor-pointer border border-[#bfdbfe] dark:border-[#1d4ed8] bg-[#eff6ff] dark:bg-[#102a45] text-[#2563eb] dark:text-[#60a5fa] hover:bg-[#dbeafe] dark:hover:bg-[#173b61] hover:border-[#93c5fd] hover:text-[#1d4ed8] hover:-translate-y-px transition-all duration-150"
                                onClick={() => handleOpenOptionsModal(field.name)}
                                title={`Configure options for ${field.name}`}
                              >
                                <span>Select</span>
                                <span className="slc-type-opt-count text-[11px] font-bold text-[#1d4ed8] dark:text-[#93c5fd]">
                                  ({(selectOptionsMap[field.name] || []).length})
                                </span>
                                <Sliders size={11} strokeWidth={2.4} />
                              </button>
                            ) : (
                              <span className="slc-type-pill inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11.5px] font-medium text-[#64748b] dark:text-[#8da4be] bg-[#f8fafc] dark:bg-[#0d2238] border border-[#e2e8f0] dark:border-[#1a3c5d]">{field.type}</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="slc-td-status p-[10px_8px] text-[13px] align-middle">
                            {isSelected ? (
                              <span className="slc-status-badge status-selected inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11px] font-semibold tracking-[0.02em] bg-[#dcfce7] dark:bg-[#123824] text-[#15803d] dark:text-[#4ade80]">
                                Selected
                              </span>
                            ) : (
                              <span className="slc-status-badge status-available inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11px] font-semibold tracking-[0.02em] bg-[#f1f5f9] dark:bg-[#14304b] text-[#64748b] dark:text-[#8da4be]">
                                Available
                              </span>
                            )}
                          </td>

                          {/* Table Setting Checkbox & Badge */}
                          <td className="slc-td-table-setting p-[10px_8px] text-[13px] align-middle whitespace-nowrap">
                            <button
                              type="button"
                              className={`slc-table-check-btn inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] border cursor-pointer transition-all duration-150 ${
                                isInTable
                                  ? "is-active bg-[#eff6ff] dark:bg-[#0f3057] border-[#bfdbfe] dark:border-[#1d4ed8] hover:bg-[#dbeafe]"
                                  : "bg-[#f8fafc] dark:bg-[#0d2238] border-[#e2e8f0] dark:border-[#1c3c5c] hover:bg-[#f1f5f9] dark:hover:bg-[#153450] hover:border-[#cbd5e1]"
                              }`}
                              onClick={() => handleToggleTableColumn(field.name)}
                              aria-label={`Toggle table setting for ${field.name}`}
                              title={
                                isInTable
                                  ? "Visible as column in Leads Table (click to hide)"
                                  : "Hidden from Leads Table (click to show)"
                              }
                            >
                              <span
                                className={`slc-checkbox-box w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                                  isInTable ? "checked tone-teal border-[#0284c7] bg-[#0284c7] text-white" : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                                }`}
                              >
                                <Check size={12} strokeWidth={3} />
                              </span>
                              <span
                                className={`slc-table-check-label text-[11.5px] font-semibold tracking-[0.01em] transition-colors duration-150 ${
                                  isInTable ? "is-active text-[#1d4ed8] dark:text-[#60a5fa]" : "text-[#94a3b8] dark:text-[#64748b]"
                                }`}
                              >
                                {isInTable ? "In Table" : "Hidden"}
                              </span>
                            </button>
                          </td>
                        </tr>

                        {/* Indented Sub-field Rows */}
                        {isExpanded &&
                          childSubs.map((subField) => {
                            const isSubSelected = selectedSet.has(subField.name);
                            const isSubProtected = false;
                            const isSubLocked = false;
                            const isSubSystem = false;
                            const isSubInTable = tableColumnsSet.has(subField.name);
                            const SubIcon = subField.icon || FileText;

                            return (
                              <tr
                                key={subField.name}
                                className={`slc-field-row slc-subfield-row group/subrow border-b border-[#f1f5f9] dark:border-[#173754] bg-[#fbfcfe] dark:bg-[#0c1f33] hover:bg-[#f1f5f9] dark:hover:bg-[#153450] transition-colors duration-150 ${
                                  isSubSelected ? "is-row-selected bg-[#f5f9ff] dark:bg-[#0e2740]" : ""
                                }`}
                              >
                                <td className="slc-td-check p-[10px_8px] text-[13px] align-middle text-center !pl-7">
                                  <button
                                    type="button"
                                    className="slc-row-check-btn inline-flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer"
                                    onClick={() => handleToggleField(subField.name)}
                                    aria-label={`Toggle sub-field ${subField.name} for Lead Form`}
                                  >
                                    <span
                                      className={`slc-checkbox-box w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                                        isSubSelected ? "checked border-[#2563eb] bg-[#2563eb] text-white" : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                                      }`}
                                    >
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                  </button>
                                </td>

                                <td className="slc-td-name p-[10px_8px] text-[13px] align-middle">
                                  <div className="slc-subfield-identity flex items-center gap-[7px] pl-2.5">
                                    <span className="slc-tree-indicator text-[#cbd5e1] dark:text-[#254d73] flex items-center shrink-0">
                                      <CornerDownRight size={13} strokeWidth={2.2} />
                                    </span>
                                    <span className="slc-field-icon-wrap text-[#2563eb] dark:text-[#60a5fa] flex items-center justify-center shrink-0">
                                      <SubIcon size={14} strokeWidth={2} />
                                    </span>
                                    <span className="slc-subfield-label text-[13px] font-medium text-[#334155] dark:text-[#cbd5e1]">{subField.name}</span>
                                    {!isSubLocked && !isSubSystem && (
                                      <button
                                        type="button"
                                        className="inline-flex items-center justify-center w-[22px] h-[22px] p-0 border-0 rounded-[5px] bg-transparent text-[#94a3b8] hover:bg-[#eff6ff] dark:hover:bg-[#153450] hover:text-[#2563eb] dark:hover:text-[#60a5fa] opacity-0 group-hover/subrow:opacity-100 max-[768px]:opacity-60 transition-all duration-150 ml-1 shrink-0 cursor-pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenEditModal(subField);
                                        }}
                                        title={`Edit custom sub-field "${subField.name}"`}
                                        aria-label={`Edit ${subField.name}`}
                                      >
                                        <Edit2 size={13} strokeWidth={2} />
                                      </button>
                                    )}
                                    {!isSubLocked && !isSubSystem && (
                                      <button
                                        type="button"
                                        className="slc-row-delete-btn inline-flex items-center justify-center w-[22px] h-[22px] p-0 border-0 rounded-[5px] bg-transparent text-[#94a3b8] hover:bg-[#fee2e2] dark:hover:bg-[#451a1a] hover:text-[#dc2626] dark:hover:text-[#f87171] opacity-0 group-hover/subrow:opacity-100 max-[768px]:opacity-60 transition-all duration-150 ml-1.5 shrink-0 cursor-pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteField(subField.name);
                                        }}
                                        title={`Delete custom sub-field "${subField.name}"`}
                                        aria-label={`Delete ${subField.name}`}
                                      >
                                        <Trash2 size={13} strokeWidth={2} />
                                      </button>
                                    )}
                                  </div>
                                </td>

                                <td className="slc-td-type p-[10px_8px] text-[13px] align-middle">
                                  {subField.type === "Select" ? (
                                    <button
                                      type="button"
                                      className="slc-type-pill is-clickable inline-flex items-center gap-1.5 px-2.5 py-[3px] rounded-[6px] text-[11.5px] font-medium cursor-pointer border border-[#bfdbfe] dark:border-[#1d4ed8] bg-[#eff6ff] dark:bg-[#102a45] text-[#2563eb] dark:text-[#60a5fa] hover:bg-[#dbeafe] dark:hover:bg-[#173b61] hover:border-[#93c5fd] hover:text-[#1d4ed8] hover:-translate-y-px transition-all duration-150"
                                      onClick={() => handleOpenOptionsModal(subField.name)}
                                      title={`Configure options for ${subField.name}`}
                                    >
                                      <span>Select</span>
                                      <span className="slc-type-opt-count text-[11px] font-bold text-[#1d4ed8] dark:text-[#93c5fd]">
                                        ({(selectOptionsMap[subField.name] || []).length})
                                      </span>
                                      <Sliders size={11} strokeWidth={2.4} />
                                    </button>
                                  ) : (
                                    <span className="slc-type-pill inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11.5px] font-medium text-[#64748b] dark:text-[#8da4be] bg-[#f8fafc] dark:bg-[#0d2238] border border-[#e2e8f0] dark:border-[#1a3c5d]">{subField.type}</span>
                                  )}
                                </td>

                                <td className="slc-td-status p-[10px_8px] text-[13px] align-middle">
                                  {isSubSelected ? (
                                    <span className="slc-status-badge status-selected inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11px] font-semibold tracking-[0.02em] bg-[#dcfce7] dark:bg-[#123824] text-[#15803d] dark:text-[#4ade80]">
                                      Selected
                                    </span>
                                  ) : (
                                    <span className="slc-status-badge status-available inline-flex items-center gap-1 px-2 py-[3px] rounded-[6px] text-[11px] font-semibold tracking-[0.02em] bg-[#f1f5f9] dark:bg-[#14304b] text-[#64748b] dark:text-[#8da4be]">
                                      Available
                                    </span>
                                  )}
                                </td>

                                <td className="slc-td-table-setting p-[10px_8px] text-[13px] align-middle whitespace-nowrap">
                                  <button
                                    type="button"
                                    className={`slc-table-check-btn inline-flex items-center gap-1.5 px-2 py-1 rounded-[6px] border cursor-pointer transition-all duration-150 ${
                                      isSubInTable
                                        ? "is-active bg-[#eff6ff] dark:bg-[#0f3057] border-[#bfdbfe] dark:border-[#1d4ed8] hover:bg-[#dbeafe]"
                                        : "bg-[#f8fafc] dark:bg-[#0d2238] border-[#e2e8f0] dark:border-[#1c3c5c] hover:bg-[#f1f5f9] dark:hover:bg-[#153450] hover:border-[#cbd5e1]"
                                    }`}
                                    onClick={() => handleToggleTableColumn(subField.name)}
                                    aria-label={`Toggle table setting for ${subField.name}`}
                                  >
                                    <span
                                      className={`slc-checkbox-box w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-all duration-150 ${
                                        isSubInTable ? "checked tone-teal border-[#0284c7] bg-[#0284c7] text-white" : "border-[#cbd5e1] dark:border-[#2c547a] bg-white dark:bg-[#091a2b] text-transparent"
                                      }`}
                                    >
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                    <span
                                      className={`slc-table-check-label text-[11.5px] font-semibold tracking-[0.01em] transition-colors duration-150 ${
                                        isSubInTable ? "is-active text-[#1d4ed8] dark:text-[#60a5fa]" : "text-[#94a3b8] dark:text-[#64748b]"
                                      }`}
                                    >
                                      {isSubInTable ? "In Table" : "Hidden"}
                                    </span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </Fragment>
                    );
                  });
                })()}

                {visibleFieldsInActiveCategory.length === 0 && (
                  <tr>
                    <td colSpan={5} className="slc-empty-cell text-center py-9 px-3 text-[#94a3b8] text-[13px]">
                      No fields match your search or filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* COLUMN 3: SELECTED COLUMNS / TABLE SETTINGS (TAB SWITCHER) */}
        <div className="slc-right-stack flex flex-col gap-4 h-[calc(100vh-270px)] max-h-[calc(100vh-270px)] min-h-[400px] self-start max-[1280px]:col-span-2 max-[900px]:col-span-1">
          <div className="slc-card slc-selected-panel flex flex-col h-full max-h-full overflow-hidden min-h-0 p-4 bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
            {/* TABS: Form Fields vs Table Columns */}
            <div className="slc-right-tabs-bar flex bg-[#f1f5f9] dark:bg-[#091a2b] p-[3px] rounded-[8px] gap-1 mb-3 shrink-0">
              <button
                type="button"
                className={`slc-right-tab-btn flex-1 flex items-center justify-center gap-1.5 py-[7px] px-2.5 text-[12px] rounded-[6px] border-0 cursor-pointer transition-all duration-150 ${
                  rightActiveTab === "form"
                    ? "is-active bg-white dark:bg-[#102a45] text-[#0284c7] dark:text-[#38bdf8] font-bold shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                    : "bg-transparent text-[#64748b] dark:text-[#8da4be] font-semibold hover:text-[#0f172a] dark:hover:text-white"
                }`}
                onClick={() => setRightActiveTab("form")}
              >
                <FileText size={14} />
                <span>Form Fields ({selectedList.length})</span>
              </button>
              <button
                type="button"
                className={`slc-right-tab-btn flex-1 flex items-center justify-center gap-1.5 py-[7px] px-2.5 text-[12px] rounded-[6px] border-0 cursor-pointer transition-all duration-150 ${
                  rightActiveTab === "table"
                    ? "is-active bg-white dark:bg-[#102a45] text-[#0284c7] dark:text-[#38bdf8] font-bold shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                    : "bg-transparent text-[#64748b] dark:text-[#8da4be] font-semibold hover:text-[#0f172a] dark:hover:text-white"
                }`}
                onClick={() => setRightActiveTab("table")}
              >
                <Table2 size={14} />
                <span>Table Columns ({tableColumnsList.length})</span>
              </button>
            </div>

            {rightActiveTab === "form" ? (
              <>
                <div className="slc-card-header slc-selected-header flex items-start justify-between gap-3 shrink-0">
                  <div>
                    <h3 className="m-0 text-[15px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Selected Form Fields ({selectedList.length})</h3>
                    <p className="m-0 mt-[3px] text-[12px] text-[#64748b] dark:text-[#8da4be] leading-[1.4]">Drag to reorder fields as they appear in your lead form.</p>
                  </div>
                  <button
                    type="button"
                    className="slc-clear-all-btn bg-transparent border-0 text-[#2563eb] dark:text-[#60a5fa] text-[12px] font-semibold cursor-pointer p-0 whitespace-nowrap hover:underline"
                    onClick={handleClearAll}
                    title="Reset to default required fields"
                  >
                    Reset
                  </button>
                </div>

                <div className="slc-selected-list flex flex-col gap-1.5 mt-2.5 flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {selectedList.map((colName, index) => {
                    const fieldInfo = allFieldsMap.get(colName);
                    const FieldIcon = fieldInfo?.icon || FileText;
                    const isMandatory = colName === "Full Name";

                    return (
                      <div
                        key={colName}
                        className={`slc-selected-item flex items-center gap-2 p-[8px_10px] bg-white dark:bg-[#0f273d] border border-[#f1f5f9] dark:border-[#1a3c5d] rounded-[8px] cursor-grab transition-all duration-150 hover:border-[#cbd5e1] dark:hover:border-[#275480] hover:bg-[#f8fafc] dark:hover:bg-[#153654] ${
                          parentMap[colName] ? "is-sub-selected ml-3 border-l-[2.5px] border-l-[#cbd5e1] dark:border-l-[#254d73] bg-[#f8fafc] dark:bg-[#091a2b]" : ""
                        }`}
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragEnter={() => handleDragEnter(index)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                      >
                        <span className="slc-drag-handle text-[#94a3b8] flex items-center cursor-grab shrink-0" title="Drag to reorder">
                          <GripVertical size={14} />
                        </span>

                        <span className="slc-selected-icon text-[#2563eb] dark:text-[#60a5fa] flex items-center shrink-0">
                          <FieldIcon size={15} strokeWidth={2} />
                        </span>

                        <span className="slc-selected-name flex-1 text-[13px] font-medium text-[#1e293b] dark:text-[#e2eeff] truncate">{colName}</span>

                        <div className="slc-reorder-controls flex items-center gap-0.5">
                          <button
                            type="button"
                            className="slc-btn-arrow w-5 h-5 flex items-center justify-center bg-transparent border-0 rounded-[3px] text-[#94a3b8] dark:text-[#8da4be] enabled:hover:bg-[#e2e8f0] dark:enabled:hover:bg-[#1e3a56] enabled:hover:text-[#1e293b] dark:enabled:hover:text-white enabled:cursor-pointer disabled:opacity-25 disabled:cursor-default p-0 transition-colors duration-150"
                            disabled={index === 0}
                            onClick={() => handleMoveColumn(index, "up")}
                            title="Move Up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            className="slc-btn-arrow w-5 h-5 flex items-center justify-center bg-transparent border-0 rounded-[3px] text-[#94a3b8] dark:text-[#8da4be] enabled:hover:bg-[#e2e8f0] dark:enabled:hover:bg-[#1e3a56] enabled:hover:text-[#1e293b] dark:enabled:hover:text-white enabled:cursor-pointer disabled:opacity-25 disabled:cursor-default p-0 transition-colors duration-150"
                            disabled={index === selectedList.length - 1}
                            onClick={() => handleMoveColumn(index, "down")}
                            title="Move Down"
                          >
                            <ArrowDown size={12} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="slc-remove-col-btn w-[22px] h-[22px] flex items-center justify-center bg-transparent border-0 rounded-[4px] text-[#94a3b8] enabled:hover:bg-[#fee2e2] dark:enabled:hover:bg-[#451a1a] enabled:hover:text-[#dc2626] dark:enabled:hover:text-[#f87171] enabled:cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed p-0 shrink-0 transition-colors duration-150"
                          disabled={isMandatory}
                          onClick={() => handleRemoveSelected(colName)}
                          title={
                            isMandatory
                              ? "Full Name is required and cannot be removed"
                              : `Remove ${colName} from form`
                          }
                          aria-label={`Remove ${colName}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="slc-card-header slc-selected-header flex items-start justify-between gap-3 shrink-0">
                  <div>
                    <h3 className="m-0 text-[15px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Leads Table Columns ({tableColumnsList.length})</h3>
                    <p className="m-0 mt-[3px] text-[12px] text-[#64748b] dark:text-[#8da4be] leading-[1.4]">Drag to reorder columns as they appear in your leads table.</p>
                  </div>
                  <button
                    type="button"
                    className="slc-clear-all-btn bg-transparent border-0 text-[#2563eb] dark:text-[#60a5fa] text-[12px] font-semibold cursor-pointer p-0 whitespace-nowrap hover:underline"
                    onClick={handleClearAllTableColumns}
                    title="Clear all columns from leads table"
                  >
                    Clear all
                  </button>
                </div>

                <div className="slc-selected-list flex flex-col gap-1.5 mt-2.5 flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {tableColumnsList.map((colName, index) => {
                    const fieldInfo = allFieldsMap.get(colName);
                    const FieldIcon = fieldInfo?.icon || Table2;

                    return (
                      <div
                        key={colName}
                        className={`slc-selected-item slc-selected-item-table flex items-center gap-2 p-[8px_10px] bg-white dark:bg-[#0f273d] border border-[#f1f5f9] dark:border-[#1a3c5d] border-l-[3px] !border-l-[#0284c7] rounded-[8px] cursor-grab transition-all duration-150 hover:border-[#cbd5e1] dark:hover:border-[#275480] hover:bg-[#f8fafc] dark:hover:bg-[#153654] ${
                          parentMap[colName] ? "is-sub-selected ml-3 bg-[#f8fafc] dark:bg-[#091a2b]" : ""
                        }`}
                        draggable
                        onDragStart={() => handleDragStart(index)}
                        onDragEnter={() => handleDragEnter(index)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                      >
                        <span className="slc-drag-handle text-[#94a3b8] flex items-center cursor-grab shrink-0" title="Drag to reorder">
                          <GripVertical size={14} />
                        </span>

                        <span className="slc-selected-icon tone-teal text-[#0284c7] dark:text-[#38bdf8] flex items-center shrink-0">
                          <FieldIcon size={15} strokeWidth={2} />
                        </span>

                        <span className="slc-selected-name flex-1 text-[13px] font-medium text-[#1e293b] dark:text-[#e2eeff] truncate">{colName}</span>

                        <div className="slc-reorder-controls flex items-center gap-0.5">
                          <button
                            type="button"
                            className="slc-btn-arrow w-5 h-5 flex items-center justify-center bg-transparent border-0 rounded-[3px] text-[#94a3b8] dark:text-[#8da4be] enabled:hover:bg-[#e2e8f0] dark:enabled:hover:bg-[#1e3a56] enabled:hover:text-[#1e293b] dark:enabled:hover:text-white enabled:cursor-pointer disabled:opacity-25 disabled:cursor-default p-0 transition-colors duration-150"
                            disabled={index === 0}
                            onClick={() => handleMoveTableColumn(index, "up")}
                            title="Move Up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            className="slc-btn-arrow w-5 h-5 flex items-center justify-center bg-transparent border-0 rounded-[3px] text-[#94a3b8] dark:text-[#8da4be] enabled:hover:bg-[#e2e8f0] dark:enabled:hover:bg-[#1e3a56] enabled:hover:text-[#1e293b] dark:enabled:hover:text-white enabled:cursor-pointer disabled:opacity-25 disabled:cursor-default p-0 transition-colors duration-150"
                            disabled={index === tableColumnsList.length - 1}
                            onClick={() => handleMoveTableColumn(index, "down")}
                            title="Move Down"
                          >
                            <ArrowDown size={12} />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="slc-remove-col-btn w-[22px] h-[22px] flex items-center justify-center bg-transparent border-0 rounded-[4px] text-[#94a3b8] enabled:hover:bg-[#fee2e2] dark:enabled:hover:bg-[#451a1a] enabled:hover:text-[#dc2626] dark:enabled:hover:text-[#f87171] enabled:cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed p-0 shrink-0 transition-colors duration-150"
                          onClick={() => handleRemoveTableColumn(colName)}
                          title={`Remove ${colName} from table`}
                          aria-label={`Remove ${colName}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                  {tableColumnsList.length === 0 && (
                    <div className="slc-empty-selected-hint p-[24px_16px] text-center text-[13px] text-[#94a3b8] dark:text-[#64748b] leading-[1.5]">
                      No columns selected for Leads Table. Check boxes under "Table Setting" to add columns.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. BOTTOM FOOTER BAR */}
      <footer className="fixed bottom-0 left-0 right-0 h-12 bg-white dark:bg-[#0f273d] border-t border-[#e2e8f0] dark:border-[#1f4263] shadow-[0_-2px_10px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] flex items-center justify-between px-7 z-[80]">
        <div className="flex items-center gap-2 text-[13px] text-[#334155] dark:text-[#c9dcf0]">
          <CheckCircle2 size={16} className="text-[#16a34a] shrink-0" />
          <strong>{totalSelectedCount} columns selected</strong>
          <span className="text-[#cbd5e1] dark:text-[#254d73]">•</span>
          <span className={`text-[12.5px] ${isDirty ? "text-[#d97706] font-semibold" : "text-[#64748b] dark:text-[#8da4be]"}`}>
            {saveMessage}
          </span>
        </div>

        {isDirty && (
          <button
            type="button"
            className="inline-flex items-center justify-center gap-[7px] h-8 px-3.5 rounded-[9px] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)] disabled:opacity-65 disabled:cursor-not-allowed"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        )}
      </footer>

      {/* CASTING MASTER MODAL */}
      <CastingMasterModal
        isOpen={isCastingMasterModalOpen}
        onClose={() => setIsCastingMasterModalOpen(false)}
      />

      {/* MODAL: ADD CATEGORY */}
      {isAddCategoryOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0f172a]/45 backdrop-blur-[4px] flex items-center justify-center p-5"
          onClick={() => setIsAddCategoryOpen(false)}
        >
          <div
            className="w-[440px] max-w-full bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_20px_40px_-8px_rgba(15,23,42,0.2)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Add Category"
          >
            <header className="flex items-center justify-between pb-3 border-b border-[#f1f5f9] dark:border-[#1a3854]">
              <h3 className="m-0 text-[17px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Add New Category</h3>
              <button
                type="button"
                className="bg-transparent border-0 text-[#94a3b8] dark:text-[#8da4be] cursor-pointer p-1.5 flex rounded-md hover:bg-[#f1f5f9] dark:hover:bg-[#17395a] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150"
                onClick={() => setIsAddCategoryOpen(false)}
              >
                <X size={18} />
              </button>
            </header>
            <form onSubmit={handleAddCategorySubmit} className="flex flex-col gap-3.5 mt-4">
              <label className="flex flex-col gap-1.5 text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0]">
                <span>Category Name</span>
                <input
                  type="text"
                  placeholder="e.g. Compliance & Verification"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  autoFocus
                  required
                  className="h-[42px] px-3.5 border-[1.5px] border-[#cbd5e1] dark:border-[#1f4263] rounded-[10px] bg-white dark:bg-[#091a2b] text-[#1e293b] dark:text-[#e2eeff] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] text-[13.5px] outline-none transition-all duration-150 focus:border-[#3b82f6] focus:ring-[3.5px] focus:ring-[#3b82f6]/15"
                />
              </label>
              <footer className="flex items-center justify-end gap-2.5 mt-2 pt-3.5 border-t border-[#f1f5f9] dark:border-[#1a3854]">
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white"
                  onClick={() => setIsAddCategoryOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-[7px] h-10 px-4 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)] disabled:opacity-65 disabled:cursor-not-allowed"
                >
                  Create Category
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT CATEGORY */}
      {isEditCategoryOpen && editingCategory && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0f172a]/45 backdrop-blur-[4px] flex items-center justify-center p-5"
          onClick={() => {
            setIsEditCategoryOpen(false);
            setEditingCategory(null);
          }}
        >
          <div
            className="w-[440px] max-w-full bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_20px_40px_-8px_rgba(15,23,42,0.2)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Edit Category: ${editingCategory.title}`}
          >
            <header className="flex items-center justify-between pb-3.5 border-b border-[#f1f5f9] dark:border-[#1a3854]">
              <div>
                <h3 className="m-0 text-[18px] font-bold text-[#0f172a] dark:text-[#e2eeff]">
                  Edit Category
                </h3>
                <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b] dark:text-[#8da4be]">
                  Update category name in draft schema.
                </p>
              </div>
              <button
                type="button"
                className="bg-transparent border-0 text-[#94a3b8] dark:text-[#8da4be] cursor-pointer p-1.5 flex rounded-md hover:bg-[#f1f5f9] dark:hover:bg-[#17395a] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150"
                onClick={() => {
                  setIsEditCategoryOpen(false);
                  setEditingCategory(null);
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleEditCategorySubmit} className="flex flex-col gap-4 mt-[18px]">
              {editCategoryError && (
                <div className="p-3 rounded-lg text-[13px] bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{editCategoryError}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">
                  Category Name <span className="text-[10px] font-bold text-[#dc2626] bg-[#fee2e2] px-1.5 py-px rounded tracking-[0.02em]">Required</span>
                </label>
                <input
                  type="text"
                  value={editCategoryName}
                  onChange={(e) => setEditCategoryName(e.target.value)}
                  required
                  autoFocus
                  placeholder="e.g. Compliance & Verification"
                  className="h-[42px] px-3.5 border-[1.5px] border-[#cbd5e1] dark:border-[#1f4263] rounded-[10px] bg-white dark:bg-[#091a2b] text-[#1e293b] dark:text-[#e2eeff] text-[13.5px] outline-none transition-all duration-150 focus:border-[#3b82f6] focus:ring-[3.5px] focus:ring-[#3b82f6]/15"
                />
              </div>

              <footer className="flex items-center justify-end gap-2.5 mt-2 pt-4 border-t border-[#eef2f6] dark:border-[#1a3854]">
                <button
                  type="button"
                  className="px-4 h-10 rounded-lg text-[13px] font-semibold border border-[#cbd5e1] dark:border-[#254d73] text-[#475569] dark:text-[#cbd5e1] hover:bg-[#f8fafc]"
                  onClick={() => {
                    setIsEditCategoryOpen(false);
                    setEditingCategory(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !editCategoryName.trim()}
                  className="px-5 h-10 rounded-lg text-[13px] font-semibold bg-[#2563eb] text-white hover:bg-[#1d4ed8] shadow-sm disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save Category Changes"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* UNIFIED MODAL: ADD FIELD / SUB-FIELD */}
      {isAddFieldOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0f172a]/45 backdrop-blur-[4px] flex items-center justify-center p-5"
          onClick={() => setIsAddFieldOpen(false)}
        >
          <div
            className="w-[540px] max-w-full bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[18px] shadow-[0_24px_52px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_52px_-12px_rgba(0,0,0,0.6)] p-[22px_24px]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={newFieldParent ? "Add Sub-field" : "Add Field"}
          >
            <header className="flex items-center justify-between pb-4 border-b border-[#eef2f6] dark:border-[#1a3854]">
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${isSubfieldMode ? "bg-[#f0fdf4] border border-[#bbf7d0] text-[#16a34a]" : "bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb]"}`}>
                  {isSubfieldMode ? (
                    <CornerDownRight size={20} strokeWidth={2.4} />
                  ) : (
                    <FileText size={20} strokeWidth={2.4} />
                  )}
                </div>
                <div>
                  <h3 className="m-0 text-[17px] font-bold text-[#0f172a] dark:text-[#e2eeff]">
                    {isSubfieldMode ? "Add Sub-field" : "Add New Field"}
                  </h3>
                  <p className="m-0 mt-0.5 text-xs text-[#64748b] dark:text-[#8da4be] font-normal">
                    {isSubfieldMode
                      ? (newFieldParent ? `Create a nested attribute under ${newFieldParent}` : "Create a nested lead attribute")
                      : "Create a new lead attribute for this category"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="bg-transparent border-0 text-[#94a3b8] dark:text-[#8da4be] cursor-pointer p-1.5 flex rounded-md hover:bg-[#f1f5f9] dark:hover:bg-[#17395a] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150"
                onClick={() => {
                  setIsAddFieldOpen(false);
                  setIsSubfieldMode(false);
                  setNewFieldParent("");
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleAddFieldSubmit} className="flex flex-col gap-4 mt-[18px]">
              {createFieldError && (
                <div className="p-3 rounded-lg text-[13px] bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 flex items-center gap-2">
                  <span>{createFieldError}</span>
                </div>
              )}

              {/* Field Level Segmented Switch */}
              <div className="flex bg-[#f1f5f9] dark:bg-[#091a2b] p-[3px] rounded-[10px] gap-[3px]">
                <button
                  type="button"
                  className={`flex-1 flex items-center justify-center gap-1.5 h-[34px] border-0 rounded-lg text-[13px] font-semibold cursor-pointer transition-all duration-[160ms] ease-out ${!isSubfieldMode ? "bg-white dark:bg-[#163c63] text-[#2563eb] dark:text-[#60a5fa] shadow-[0_1px_4px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.4)]" : "bg-transparent text-[#64748b] dark:text-[#8da4be] hover:text-[#0f172a] dark:hover:text-white"}`}
                  onClick={() => {
                    setIsSubfieldMode(false);
                    setNewFieldParent("");
                  }}
                >
                  <FileText size={14} />
                  <span>Main Field</span>
                </button>
                <button
                  type="button"
                  className={`flex-1 flex items-center justify-center gap-1.5 h-[34px] border-0 rounded-lg text-[13px] font-semibold cursor-pointer transition-all duration-[160ms] ease-out ${isSubfieldMode ? "bg-white dark:bg-[#163c63] text-[#2563eb] dark:text-[#60a5fa] shadow-[0_1px_4px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.4)]" : "bg-transparent text-[#64748b] dark:text-[#8da4be] hover:text-[#0f172a] dark:hover:text-white"}`}
                  onClick={() => {
                    setIsSubfieldMode(true);
                    const currentCat = allCategories.find((c) => c.id === newFieldCategory);
                    let candidates = (currentCat?.fields || []).filter((f) => !parentMap[f.name]);
                    if (candidates.length === 0) {
                      candidates = allCategories.flatMap((c) =>
                        (c.fields || []).filter((f) => !parentMap[f.name])
                      );
                    }
                    const initialParent = candidates[0]?.name || "";
                    setNewFieldParent(initialParent);
                    if (initialParent) {
                      const foundCat = allCategories.find((c) =>
                        (c.fields || []).some((f) => (typeof f === "string" ? f : f.name) === initialParent)
                      );
                      if (foundCat && foundCat.id !== newFieldCategory) {
                        setNewFieldCategory(foundCat.id);
                      }
                    }
                  }}
                >
                  <CornerDownRight size={14} />
                  <span>Nested Sub-field</span>
                </button>
              </div>

              {/* Field Name */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="field-name-input" className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">
                  {isSubfieldMode ? "Sub-field Name" : "Field Name"}{" "}
                  <span className="text-[10px] font-bold text-[#dc2626] bg-[#fee2e2] px-1.5 py-px rounded tracking-[0.02em]">Required</span>
                </label>
                <input
                  id="field-name-input"
                  type="text"
                  placeholder={
                    isSubfieldMode
                      ? "e.g. Landmark, Flat / Suite, Alternate Mobile"
                      : "e.g. Secondary Mobile, Tax ID, Alternate Email"
                  }
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                  autoFocus
                  required
                  className="h-[42px] px-3.5 border-[1.5px] border-[#cbd5e1] dark:border-[#1f4263] rounded-[10px] bg-white dark:bg-[#091a2b] text-[#1e293b] dark:text-[#e2eeff] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] text-[13.5px] outline-none transition-all duration-150 focus:border-[#3b82f6] focus:ring-[3.5px] focus:ring-[#3b82f6]/15"
                />
              </div>

              {/* Category & Parent (Conditioned on field level) */}
              <div className={isSubfieldMode ? "grid grid-cols-2 gap-3" : "flex flex-col gap-1.5"}>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="field-cat-select" className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">Category</label>
                  <UniversalDropdown
                    id="field-cat-select"
                    value={newFieldCategory}
                    options={categoryDropdownOptions}
                    onChange={(nextCat) => {
                      setNewFieldCategory(nextCat);
                      if (isSubfieldMode) {
                        const nextCatObj = allCategories.find((c) => c.id === nextCat);
                        let candidates = (nextCatObj?.fields || []).filter((f) => !parentMap[f.name]);
                        if (candidates.length === 0) {
                          candidates = allCategories.flatMap((c) =>
                            (c.fields || []).filter((f) => !parentMap[f.name])
                          );
                        }
                        if (candidates.length > 0 && !candidates.some((f) => f.name === newFieldParent)) {
                          setNewFieldParent(candidates[0].name);
                        }
                      }
                    }}
                    placeholder="Select category..."
                    ariaLabel="Category"
                    className="w-full [&_.universal-dropdown-trigger]:h-[42px] [&_.universal-dropdown-trigger]:min-h-[42px] [&_.universal-dropdown-trigger]:px-3.5 [&_.universal-dropdown-trigger]:rounded-[10px] [&_.universal-dropdown-trigger]:border-[1.5px] [&_.universal-dropdown-trigger]:border-[#cbd5e1] dark:[&_.universal-dropdown-trigger]:border-[#1f4263] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#091a2b] [&_.universal-dropdown-trigger]:text-[#1e293b] dark:[&_.universal-dropdown-trigger]:text-[#e2eeff] [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:font-medium"
                  />
                </div>

                {isSubfieldMode && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="field-parent-select" className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">
                      Parent Field <span className="text-[10px] font-bold text-[#dc2626] bg-[#fee2e2] px-1.5 py-px rounded tracking-[0.02em]">Required</span>
                    </label>
                    <UniversalDropdown
                      id="field-parent-select"
                      value={newFieldParent}
                      options={parentFieldDropdownOptions}
                      onChange={(nextParent) => {
                        setNewFieldParent(nextParent);
                        const parentCat = allCategories.find((c) =>
                          (c.fields || []).some((f) => (typeof f === "string" ? f : f.name) === nextParent)
                        );
                        if (parentCat && parentCat.id !== newFieldCategory) {
                          setNewFieldCategory(parentCat.id);
                        }
                      }}
                      placeholder={parentFieldDropdownOptions.length ? "Select parent field..." : "No parent fields"}
                      ariaLabel="Parent Field"
                      disabled={parentFieldDropdownOptions.length === 0}
                      className="w-full [&_.universal-dropdown-trigger]:h-[42px] [&_.universal-dropdown-trigger]:min-h-[42px] [&_.universal-dropdown-trigger]:px-3.5 [&_.universal-dropdown-trigger]:rounded-[10px] [&_.universal-dropdown-trigger]:border-[1.5px] [&_.universal-dropdown-trigger]:border-[#cbd5e1] dark:[&_.universal-dropdown-trigger]:border-[#1f4263] [&_.universal-dropdown-trigger]:bg-white dark:[&_.universal-dropdown-trigger]:bg-[#091a2b] [&_.universal-dropdown-trigger]:text-[#1e293b] dark:[&_.universal-dropdown-trigger]:text-[#e2eeff] [&_.universal-dropdown-trigger]:text-[13px] [&_.universal-dropdown-trigger]:font-medium"
                    />
                  </div>
                )}
              </div>

              {/* Field Type Selector Grid */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">Field Type</label>
                <div className="grid grid-cols-2 min-[581px]:grid-cols-4 gap-2">
                  {AVAILABLE_FIELD_TYPES.map((t) => {
                    const TypeIcon = t.icon;
                    const isSelected = newFieldType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`relative flex flex-col items-start p-[10px_10px_9px] border-[1.5px] rounded-[10px] cursor-pointer text-left transition-all duration-[180ms] ease-out outline-none ${isSelected ? "border-[#2563eb] dark:border-[#3b82f6] bg-[#eff6ff] dark:bg-[#15385d] shadow-[0_0_0_1px_#2563eb,0_4px_12px_rgba(37,99,235,0.12)] dark:shadow-[0_0_0_1px_#3b82f6]" : "border-[#e2e8f0] dark:border-[#1c3c5c] bg-[#f8fafc] dark:bg-[#0d2238] hover:border-[#93c5fd] dark:hover:border-[#2a6199] hover:bg-white dark:hover:bg-[#143350] hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(37,99,235,0.08)]"}`}
                        onClick={() => setNewFieldType(t.id)}
                      >
                        <span className={`w-7 h-7 rounded-[7px] border flex items-center justify-center mb-1.5 transition-all duration-[180ms] ${isSelected ? "bg-[#2563eb] dark:bg-[#3b82f6] border-[#2563eb] dark:border-[#3b82f6] text-white" : "bg-white dark:bg-[#091a2b] border-[#e2e8f0] dark:border-[#1f4263] text-[#475569] dark:text-[#8da4be]"}`}>
                          <TypeIcon size={16} strokeWidth={2.2} />
                        </span>
                        <div className="flex flex-col gap-px w-full">
                          <span className={`text-[12.5px] font-bold leading-[1.2] ${isSelected ? "text-[#1d4ed8] dark:text-[#60a5fa]" : "text-[#1e293b] dark:text-[#e2eeff]"}`}>{t.label}</span>
                          <span className="text-[10px] text-[#64748b] dark:text-[#7b94b0] whitespace-nowrap overflow-hidden text-ellipsis max-w-full">{t.desc}</span>
                        </div>
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#2563eb] text-white flex items-center justify-center">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dropdown Options Builder */}
              {newFieldType === "Select" && (
                <div className="bg-[#f8fafc] dark:bg-[#091a2b] border-[1.5px] border-dashed border-[#cbd5e1] dark:border-[#1f4263] rounded-xl p-3.5 flex flex-col gap-2.5 mt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-[0.03em] text-[#475569] dark:text-[#cbd5e1]">Dropdown Choices</span>
                    <span className="text-[11.5px] text-[#64748b] dark:text-[#8da4be] font-medium">
                      {newFieldOptions.length} option{newFieldOptions.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type option name and press Enter..."
                      value={newFieldOptionInput}
                      onChange={(e) => setNewFieldOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const val = newFieldOptionInput.trim();
                          if (val && !newFieldOptions.includes(val)) {
                            setNewFieldOptions((prev) => [...prev, val]);
                            setNewFieldOptionInput("");
                          }
                        }
                      }}
                      className="flex-1 h-[38px] px-3 border border-[#cbd5e1] dark:border-[#1c3c5c] rounded-lg bg-white dark:bg-[#0d2238] text-[#1e293b] dark:text-[#e2eeff] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] text-[13px] outline-none transition-all duration-150 focus:border-[#3b82f6] focus:ring-[3px] focus:ring-[#3b82f6]/15"
                    />
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 rounded-lg text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white shrink-0"
                      onClick={() => {
                        const val = newFieldOptionInput.trim();
                        if (val && !newFieldOptions.includes(val)) {
                          setNewFieldOptions((prev) => [...prev, val]);
                          setNewFieldOptionInput("");
                        }
                      }}
                    >
                      <Plus size={14} /> Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 min-h-[28px] items-center">
                    {newFieldOptions.map((opt, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 bg-white dark:bg-[#102a45] border border-[#cbd5e1] dark:border-[#1d4ed8] rounded-md px-2 py-[3px] text-xs font-semibold text-[#1e293b] dark:text-[#60a5fa] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        <span>{opt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewFieldOptions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title={`Remove ${opt}`}
                          className="bg-transparent border-0 text-[#94a3b8] hover:text-[#ef4444] cursor-pointer p-0 text-[11px] flex items-center transition-colors duration-150"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                    {newFieldOptions.length === 0 && (
                      <span className="text-xs text-[#94a3b8] dark:text-[#64748b] italic">
                        Add the selectable choices for this dropdown field.
                      </span>
                    )}
                  </div>
                </div>
              )}

              <footer className="flex items-center justify-end gap-2.5 mt-1 pt-4 border-t border-[#eef2f6] dark:border-[#1a3854] flex-wrap">
                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-[7px] h-[42px] px-5 rounded-[10px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#cbd5e1] dark:border-[#254d73] bg-white dark:bg-[#122d46] text-[#334155] dark:text-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-[#17395a] hover:border-[#94a3b8] dark:hover:border-[#3b82f6] hover:text-[#0f172a] dark:hover:text-white"
                    onClick={() => {
                      setIsAddFieldOpen(false);
                      setIsSubfieldMode(false);
                      setNewFieldParent("");
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 h-[42px] px-5 rounded-[10px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)] disabled:opacity-65 disabled:cursor-not-allowed"
                    disabled={saving || !newFieldName.trim() || (isSubfieldMode && !newFieldParent.trim())}
                  >
                    <Plus size={15} strokeWidth={2.4} />{" "}
                    {saving ? "Creating…" : (isSubfieldMode ? "Create Sub-field" : "Create Field")}
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: EDIT CUSTOM FIELD */}
      {isEditFieldOpen && editingField && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0f172a]/45 backdrop-blur-[4px] flex items-center justify-center p-5"
          onClick={() => {
            setIsEditFieldOpen(false);
            setEditingField(null);
          }}
        >
          <div
            className="w-[520px] max-w-full max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_20px_40px_-8px_rgba(15,23,42,0.2)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] p-6 [scrollbar-width:thin]"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Edit Field: ${editingField.name}`}
          >
            <header className="flex items-center justify-between pb-3.5 border-b border-[#f1f5f9] dark:border-[#1a3854]">
              <div>
                <h3 className="m-0 text-[18px] font-bold text-[#0f172a] dark:text-[#e2eeff]">
                  Edit Field: {editingField.name}
                </h3>
                <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b] dark:text-[#8da4be]">
                  Configure settings, choices, and hierarchy for this custom field.
                </p>
              </div>
              <button
                type="button"
                className="bg-transparent border-0 text-[#94a3b8] dark:text-[#8da4be] cursor-pointer p-1.5 flex rounded-md hover:bg-[#f1f5f9] dark:hover:bg-[#17395a] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150"
                onClick={() => {
                  setIsEditFieldOpen(false);
                  setEditingField(null);
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={handleEditFieldSubmit} className="flex flex-col gap-4 mt-[18px]">
              {editFieldError && (
                <div className="p-3 rounded-lg text-[13px] bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{editFieldError}</span>
                </div>
              )}

              {/* Field Label */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0] flex items-center gap-1.5">
                  Field Name / Label <span className="text-[10px] font-bold text-[#dc2626] bg-[#fee2e2] px-1.5 py-px rounded tracking-[0.02em]">Required</span>
                </label>
                <input
                  type="text"
                  value={editFieldName}
                  onChange={(e) => setEditFieldName(e.target.value)}
                  required
                  className="h-[42px] px-3.5 border-[1.5px] border-[#cbd5e1] dark:border-[#1f4263] rounded-[10px] bg-white dark:bg-[#091a2b] text-[#1e293b] dark:text-[#e2eeff] text-[13.5px] outline-none transition-all duration-150 focus:border-[#3b82f6] focus:ring-[3.5px] focus:ring-[#3b82f6]/15"
                />
              </div>

              {/* Field Input Type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0]">
                  Field Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'text', label: 'Text' },
                    { id: 'textarea', label: 'Textarea' },
                    { id: 'number', label: 'Number' },
                    { id: 'select', label: 'Dropdown' },
                    { id: 'multiselect', label: 'Multi-Select' },
                    { id: 'date', label: 'Date' },
                    { id: 'phone', label: 'Phone' },
                    { id: 'email', label: 'Email' },
                    { id: 'checkbox', label: 'Checkbox' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEditFieldType(t.id)}
                      className={`h-9 px-3 rounded-lg text-[12.5px] font-semibold border transition-all cursor-pointer ${
                        editFieldType === t.id
                          ? 'border-[#2563eb] bg-[#eff6ff] dark:bg-[#153450] text-[#2563eb] dark:text-[#60a5fa]'
                          : 'border-[#e2e8f0] dark:border-[#1f4263] bg-white dark:bg-[#091a2b] text-[#475569] dark:text-[#8da4be] hover:bg-[#f8fafc]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout / Width */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0]">
                  Display Width in Lead Form
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'full', label: 'Full Width (100%)' },
                    { id: 'half', label: 'Half Width (50%)' },
                    { id: 'third', label: 'One Third (33%)' },
                  ].map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setEditFieldLayout(w.id)}
                      className={`h-9 px-2 rounded-lg text-[12px] font-semibold border transition-all cursor-pointer ${
                        editFieldLayout === w.id
                          ? 'border-[#2563eb] bg-[#eff6ff] dark:bg-[#153450] text-[#2563eb] dark:text-[#60a5fa]'
                          : 'border-[#e2e8f0] dark:border-[#1f4263] bg-white dark:bg-[#091a2b] text-[#475569] dark:text-[#8da4be] hover:bg-[#f8fafc]'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Required toggle */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editFieldRequired}
                  onChange={(e) => setEditFieldRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-[#2563eb] border-[#cbd5e1] focus:ring-0 cursor-pointer"
                />
                <span className="text-[13px] font-medium text-[#334155] dark:text-[#c9dcf0]">
                  Required Field (Mandatory in Lead Form)
                </span>
              </label>

              {/* Options Editor (for choice fields) */}
              {['select', 'radio', 'multiselect'].includes(editFieldType) && (
                <div className="flex flex-col gap-2 pt-2 border-t border-[#f1f5f9] dark:border-[#1a3854]">
                  <label className="text-[12.5px] font-semibold text-[#334155] dark:text-[#c9dcf0]">
                    Dropdown Choices ({editFieldOptions.length})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add an option..."
                      value={editFieldOptionInput}
                      onChange={(e) => setEditFieldOptionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = editFieldOptionInput.trim();
                          if (val && !editFieldOptions.some((o) => (typeof o === 'string' ? o : o.label || o.value) === val)) {
                            setEditFieldOptions((prev) => [...prev, val]);
                            setEditFieldOptionInput('');
                          }
                        }
                      }}
                      className="flex-1 h-9 px-3 border border-[#cbd5e1] dark:border-[#1f4263] rounded-lg text-[13px] bg-white dark:bg-[#091a2b] text-[#1e293b] dark:text-[#e2eeff]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = editFieldOptionInput.trim();
                        if (val && !editFieldOptions.some((o) => (typeof o === 'string' ? o : o.label || o.value) === val)) {
                          setEditFieldOptions((prev) => [...prev, val]);
                          setEditFieldOptionInput('');
                        }
                      }}
                      className="px-3.5 h-9 bg-[#2563eb] text-white rounded-lg text-[12.5px] font-semibold hover:bg-[#1d4ed8]"
                    >
                      Add
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pt-1">
                    {editFieldOptions.map((opt, idx) => {
                      const label = typeof opt === 'string' ? opt : opt.label || opt.value;
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium bg-[#f1f5f9] dark:bg-[#14304b] text-[#334155] dark:text-[#c9dcf0]"
                        >
                          {label}
                          <button
                            type="button"
                            onClick={() => setEditFieldOptions((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[#94a3b8] hover:text-[#ef4444] cursor-pointer"
                          >
                            ✕
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <footer className="flex items-center justify-end gap-2.5 mt-2 pt-4 border-t border-[#eef2f6] dark:border-[#1a3854]">
                <button
                  type="button"
                  className="px-4 h-10 rounded-lg text-[13px] font-semibold border border-[#cbd5e1] dark:border-[#254d73] text-[#475569] dark:text-[#cbd5e1] hover:bg-[#f8fafc]"
                  onClick={() => {
                    setIsEditFieldOpen(false);
                    setEditingField(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !editFieldName.trim()}
                  className="px-5 h-10 rounded-lg text-[13px] font-semibold bg-[#2563eb] text-white hover:bg-[#1d4ed8] shadow-sm disabled:opacity-60"
                >
                  {saving ? "Saving Changes…" : "Save Field Changes"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE FIELD OPTIONS */}
      {optionsModalField && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0f172a]/45 backdrop-blur-[4px] flex items-center justify-center p-5"
          onClick={() => setOptionsModalField(null)}
        >
          <div
            className="w-[440px] max-w-full bg-white dark:bg-[#0f273d] border border-[#e2e8f0] dark:border-[#1f4263] rounded-[14px] shadow-[0_20px_40px_-8px_rgba(15,23,42,0.2)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.3)] p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Manage Options: ${optionsModalField}`}
          >
            <header className="flex items-center justify-between pb-3 border-b border-[#f1f5f9] dark:border-[#1a3854]">
              <div>
                <h3 className="m-0 text-[17px] font-bold text-[#0f172a] dark:text-[#e2eeff]">Configure Dropdown Options</h3>
                <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b] dark:text-[#8da4be]">
                  Field: <strong>{optionsModalField}</strong>
                </p>
              </div>
              <button
                type="button"
                className="bg-transparent border-0 text-[#94a3b8] dark:text-[#8da4be] cursor-pointer p-1.5 flex rounded-md hover:bg-[#f1f5f9] dark:hover:bg-[#17395a] hover:text-[#0f172a] dark:hover:text-white transition-all duration-150"
                onClick={() => setOptionsModalField(null)}
              >
                <X size={18} />
              </button>
            </header>

            <div className="pt-4 flex flex-col gap-4">
              {/* Form to add a new option */}
              <form onSubmit={handleAddNewOptionToField} className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. LLP, Joint Venture, Government..."
                  value={newOptionInput}
                  onChange={(e) => setNewOptionInput(e.target.value)}
                  autoFocus
                  className="flex-1 min-w-0 h-[38px] px-3 border border-[#cbd5e1] dark:border-[#1f4263] rounded-lg text-[13.5px] text-[#0f172a] dark:text-[#e2eeff] bg-white dark:bg-[#091a2b] placeholder:text-[#94a3b8] dark:placeholder:text-[#64748b] outline-none transition-all duration-150 focus:border-[#2563eb] focus:ring-[3px] focus:ring-[#2563eb]/10"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 h-[38px] px-3.5 rounded-[9px] text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)] shrink-0"
                >
                  <Plus size={15} strokeWidth={2.4} /> Add Option
                </button>
              </form>

              {/* List of current options */}
              <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1 [scrollbar-width:thin]">
                <div className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#64748b] dark:text-[#8da4be] mb-0.5">
                  <span>Current Options ({(selectOptionsMap[optionsModalField] || []).length})</span>
                </div>
                {(selectOptionsMap[optionsModalField] || []).length === 0 ? (
                  <div className="p-4 text-center text-[13px] text-[#94a3b8] dark:text-[#8da4be] bg-[#f8fafc] dark:bg-[#0d2238] rounded-lg border border-dashed border-[#cbd5e1] dark:border-[#1c3c5c]">
                    No options configured yet. Add one above.
                  </div>
                ) : (
                  (selectOptionsMap[optionsModalField] || []).map((opt) => (
                    <div key={opt} className="flex items-center justify-between p-[8px_12px] bg-[#f8fafc] dark:bg-[#0d2238] border border-[#e2e8f0] dark:border-[#1c3c5c] rounded-[7px] text-[13px] text-[#1e293b] dark:text-[#c9dcf0] font-medium">
                      <span className="truncate pr-2">{opt}</span>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center w-6 h-6 border-0 bg-transparent text-[#94a3b8] cursor-pointer rounded hover:bg-[#fee2e2] dark:hover:bg-[#ef4444]/20 hover:text-[#dc2626] dark:hover:text-[#f87171] transition-all duration-150 shrink-0"
                        onClick={() => handleRemoveOptionFromField(optionsModalField, opt)}
                        title={`Remove option "${opt}"`}
                      >
                        <Trash2 size={13} strokeWidth={2} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <footer className="flex items-center justify-end gap-2.5 mt-2 pt-3.5 border-t border-[#f1f5f9] dark:border-[#1a3854]">
              <button
                type="button"
                className="inline-flex items-center justify-center gap-[7px] h-9 px-5 rounded-[9px] text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-all duration-[180ms] ease-out border border-[#2563eb] bg-[#2563eb] text-white shadow-[0_2px_6px_rgba(37,99,235,0.25)] hover:enabled:bg-[#1d4ed8] hover:enabled:border-[#1d4ed8] hover:enabled:shadow-[0_4px_12px_rgba(37,99,235,0.35)]"
                onClick={() => setOptionsModalField(null)}
              >
                Done
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
