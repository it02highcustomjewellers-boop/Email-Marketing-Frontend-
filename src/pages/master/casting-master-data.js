/**
 * Casting Master Data Model and Formula Calculation Engine
 * Matches High Custom Jewellers (HCJ) Casting Memo Master specifications.
 */

import { apiRequest } from '../../lib/api.js';

export const STORAGE_KEY = 'hcj_casting_master_fields_v6';
export const LAST_UPDATED_KEY = 'hcj_casting_master_last_updated_v6';

export const FIELD_TYPES = [
  { id: 'Text', label: 'Text', icon: 'T', description: 'Single line text input' },
  { id: 'Number', label: 'Number', icon: '#', description: 'Numeric or decimal value' },
  { id: 'Date', label: 'Date', icon: '📅', description: 'Calendar date picker' },
  { id: 'Dropdown', label: 'Dropdown', icon: '▾', description: 'Single select option list' },
  { id: 'Formula', label: 'Formula', icon: 'fx', description: 'Calculated from other fields' },
  { id: 'Textarea', label: 'Textarea', icon: '¶', description: 'Multi-line note or remarks' },
];

export const FIELD_SIZES = [
  { id: 'Small', label: 'Small (25%)' },
  { id: 'Medium', label: 'Medium (50%)' },
  { id: 'Large', label: 'Large (75%)' },
  { id: 'Full Width', label: 'Full Width (100%)' },
];

/**
 * Initial 12 fields matching the High Custom Jewellers Casting Metal Issue / Return Memo
 */
export const INITIAL_CASTING_FIELDS = [
  {
    id: 'f_1',
    name: 'Metal Type',
    key: 'metal_type',
    type: 'Dropdown',
    calculation: '',
    defaultValue: 'Gold',
    options: 'Gold, Silver, Platinum, Other',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 1,
  },
  {
    id: 'f_2',
    name: 'Metal Purity (KT)',
    key: 'purity',
    type: 'Dropdown',
    calculation: '',
    defaultValue: '14KT',
    options: 'S-925, 9KT, 10KT, 14KT, 18KT, 22KT, 24KT, PT950',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 2,
  },
  {
    id: 'f_3',
    name: 'Issue Wt (g)',
    key: 'issue_weight',
    type: 'Number',
    calculation: '',
    defaultValue: '0.000',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 3,
  },
  {
    id: 'f_4',
    name: 'Received Wt (g)',
    key: 'received_weight',
    type: 'Number',
    calculation: '',
    defaultValue: '0.000',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 4,
  },
  {
    id: 'f_5',
    name: 'Scrap Wt (g)',
    key: 'scrap_weight',
    type: 'Number',
    calculation: '',
    defaultValue: '0.000',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 5,
  },
  {
    id: 'f_6',
    name: 'Sprue Wt (g)',
    key: 'sprue_weight',
    type: 'Number',
    calculation: '',
    defaultValue: '0.000',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 6,
  },
  {
    id: 'f_7',
    name: 'Total Return Wt (g)',
    key: 'total_return_weight',
    type: 'Formula',
    calculation: '{received_weight} + {scrap_weight} + {sprue_weight}',
    defaultValue: '',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 7,
  },
  {
    id: 'f_8',
    name: 'Loss (g)',
    key: 'loss',
    type: 'Formula',
    calculation: '{issue_weight} - {total_return_weight}',
    defaultValue: '',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 8,
  },
  {
    id: 'f_9',
    name: 'Rate (₹/g)',
    key: 'rate',
    type: 'Number',
    calculation: '',
    defaultValue: '0',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 9,
  },
  {
    id: 'f_10',
    name: 'Total Making (₹)',
    key: 'total_making',
    type: 'Formula',
    calculation: '{received_weight} * {rate}',
    defaultValue: '',
    options: '',
    size: 'Medium',
    showOnScanner: true,
    status: 'Active',
    order: 10,
  },
  {
    id: 'f_11',
    name: 'Remarks',
    key: 'remarks',
    type: 'Textarea',
    calculation: '',
    defaultValue: '',
    options: '',
    size: 'Full Width',
    showOnScanner: false,
    status: 'Active',
    order: 11,
  },
  {
    id: 'f_12',
    name: 'Vendor Name',
    key: 'vendor_name',
    type: 'Text',
    calculation: '',
    defaultValue: '',
    options: '',
    size: 'Medium',
    showOnScanner: false,
    status: 'Active',
    order: 12,
  },
];

/**
 * Read raw localStorage data for hcj_casting_master_fields_v6 without falling back to defaults.
 * Returns { hasData: boolean, fields: Array }.
 */
export function readLocalCastingFieldsRaw() {
  try {
    if (typeof localStorage === 'undefined') return { hasData: false, fields: [] };
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw === undefined || raw === '') {
      return { hasData: false, fields: [] };
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        hasData: true,
        fields: [...parsed].sort((a, b) => (a.order || 0) - (b.order || 0)),
      };
    }
  } catch (err) {
    console.warn('Failed to parse casting master fields from storage:', err);
  }
  return { hasData: false, fields: [] };
}

/**
 * Load fields from localStorage with fallback to default reference fields.
 * Preserves empty arrays when explicitly stored.
 */
export function loadCastingFields() {
  const { hasData, fields } = readLocalCastingFieldsRaw();
  if (hasData) return fields;
  return [...INITIAL_CASTING_FIELDS];
}

/**
 * Save fields to localStorage
 */
export function saveCastingFields(fields) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
    const nowStr = formatTimestamp(new Date());
    localStorage.setItem(LAST_UPDATED_KEY, nowStr);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('hcj-casting-master-fields-updated', { detail: fields })
      );
    }
    return { success: true, timestamp: nowStr };
  } catch (err) {
    console.error('Failed to save casting master fields:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Load last updated timestamp
 */
export function getLastUpdatedTimestamp() {
  try {
    const saved = localStorage.getItem(LAST_UPDATED_KEY);
    if (saved) return saved;
  } catch {}
  return '21 Nov 2026 • 11:45 AM';
}

/**
 * Reset to factory defaults
 */
export function resetCastingFieldsToDefaults() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_CASTING_FIELDS));
    const nowStr = formatTimestamp(new Date());
    localStorage.setItem(LAST_UPDATED_KEY, nowStr);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('hcj-casting-master-fields-updated', { detail: INITIAL_CASTING_FIELDS })
      );
    }
    return INITIAL_CASTING_FIELDS;
  } catch {
    return INITIAL_CASTING_FIELDS;
  }
}

/**
 * Formats a Date object into "21 Nov 2026 • 11:45 AM"
 */
export function formatTimestamp(date = new Date()) {
  const day = date.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;

  return `${day} ${month} ${year} • ${hours}:${minutes} ${ampm}`;
}

/**
 * Converts a label like "Gold Weight (g)" to a clean slug key like "gold_weight"
 */
export function toFieldKey(name = '') {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, '') // remove parentheses and contents
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Extracts all field tokens like {gold_weight} from a formula string
 */
export function extractFormulaTokens(formula = '') {
  const matches = formula.match(/\{([a-zA-Z0-9_]+)\}/g);
  if (!matches) return [];
  return matches.map((m) => m.slice(1, -1));
}

/**
 * Backend API path for the casting master config.
 */
export const CASTING_MASTER_API_PATH = '/mfg/casting-master';

/**
 * Load casting master config from the backend API.
 * Returns { exists, fields, revision, updatedAt, updatedBy }.
 * Throws on network or server error.
 */
export async function apiLoadCastingMaster() {
  const data = await apiRequest(CASTING_MASTER_API_PATH, { method: 'GET' });
  return {
    exists: Boolean(data.exists),
    fields: Array.isArray(data.fields) ? data.fields : [],
    revision: Number.isSafeInteger(data.revision) ? data.revision : 0,
    updatedAt: data.updatedAt || null,
    updatedBy: data.updatedBy || null,
  };
}

/**
 * Save casting master config to the backend API with revision-based concurrency.
 * Returns { fields, revision, updatedAt, updatedBy } from the server.
 * Throws on 409 REVISION_CONFLICT or other server/network error.
 */
export async function apiSaveCastingMaster(fields, revision) {
  const data = await apiRequest(CASTING_MASTER_API_PATH, {
    method: 'PUT',
    body: { revision, fields },
  });
  return {
    fields: Array.isArray(data.fields) ? data.fields : [],
    revision: Number.isSafeInteger(data.revision) ? data.revision : 0,
    updatedAt: data.updatedAt || null,
    updatedBy: data.updatedBy || null,
  };
}

/**
 * Formats server updatedAt timestamp for Last Updated display.
 * Never falls back to stale localStorage timestamps.
 */
export function formatMasterUpdatedAt(updatedAt) {
  if (!updatedAt) return 'Not saved yet';
  const parsed = new Date(updatedAt);
  if (Number.isNaN(parsed.getTime())) return String(updatedAt);
  return formatTimestamp(parsed);
}

/**
 * Built-in table column keys already rendered explicitly in the scanner table.
 */
export const BUILTIN_SCANNER_KEYS = new Set([
  'metal',
  'metal_type',
  'purity',
  'issue_weight',
  'issue_wt',
  'received_weight',
  'recv_wt',
  'scrap_weight',
  'scrap',
  'sprue_weight',
  'sprue',
  'total_return_weight',
  'total_return',
  'return_weight',
  'loss_weight',
  'loss',
  'rate',
  'total_making',
  'amount',
  'making',
  'action',
]);

/**
 * Filters master fields for active custom fields visible on the scanner.
 * Preserves field ordering and keeps empty arrays empty.
 */
export function filterActiveScannerCustomFields(fields = []) {
  if (!Array.isArray(fields)) return [];
  return fields.filter((f) => {
    if (!f || !f.showOnScanner || f.status === 'Inactive') return false;
    const key = (f.key || toFieldKey(f.name || '') || '').toLowerCase();
    return Boolean(key) && !BUILTIN_SCANNER_KEYS.has(key);
  });
}

/**
 * Returns all active Casting Master fields marked showOnScanner, sorted by order.
 * Keeps empty arrays empty.
 */
export function getScannerVisibleFields(fields = []) {
  if (!Array.isArray(fields)) return [];
  return [...fields]
    .filter((f) => f && f.showOnScanner && f.status !== 'Inactive')
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Read the locally-stored casting master fields (fallback when backend is unavailable).
 */
export function loadLocalCastingFields() {
  return loadCastingFields();
}

/**
 * Evaluates a mathematical formula safely using provided context dictionary
 */
export function evaluateFormula(formula = '', context = {}) {
  if (!formula || typeof formula !== 'string') return 0;

  try {
    let expr = formula;

    // Replace {token} or (token)
    expr = expr.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
      const val = context[key];
      return typeof val === 'number' && !Number.isNaN(val) ? String(val) : '0';
    });

    expr = expr.replace(/\(([a-zA-Z0-9_]+)\)/g, (match, key) => {
      if (context[key] !== undefined) {
        const val = context[key];
        return typeof val === 'number' && !Number.isNaN(val) ? String(val) : '0';
      }
      return match;
    });

    // Sanitize: allow only numbers, basic arithmetic symbols, dots, parentheses, whitespace
    if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
      return 'Invalid Expression';
    }

    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${expr})`)();
    if (typeof result === 'number' && !Number.isNaN(result) && Number.isFinite(result)) {
      return Math.round((result + Number.EPSILON) * 1000) / 1000;
    }
    return 0;
  } catch {
    return 'Formula Error';
  }
}
