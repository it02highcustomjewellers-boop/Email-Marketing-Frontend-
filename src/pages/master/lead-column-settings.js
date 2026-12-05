import { apiRequest } from '../../lib/api'

const empty = () => ({ selected: ['Lead ID', 'Full Name'], tableColumns: [], categories: [], fields: {}, locks: [] })
const CACHE_STORAGE_KEY = 'hcj-lead-form-config-cache-v1'

const VALID_BACKEND_TONES = new Set(['blue', 'teal', 'violet', 'rose', 'sky', 'red', 'orange', 'gold'])
export function normalizeTone(tone) {
  if (tone === 'indigo' || tone === 'slate') return 'blue'
  if (tone === 'purple') return 'violet'
  if (tone === 'amber') return 'gold'
  if (VALID_BACKEND_TONES.has(tone)) return tone
  return 'blue'
}

const sanitizeFieldName = (val) => String(val || '').replace(/[.$]/g, '').trim()

function normalize(saved) {
  const legacyCallingStatusFields = new Set(['Busy', 'Interest', 'Not Interest'])
  const deletedSet = new Set(Array.isArray(saved?.deleted) ? saved.deleted : [])
  try {
    const rawDeleted = localStorage.getItem("hcj-deleted-fields")
    if (rawDeleted) {
      const parsed = JSON.parse(rawDeleted)
      if (Array.isArray(parsed)) parsed.forEach((d) => deletedSet.add(d))
    }
  } catch {}

  const normalizeName = (f) => (f === 'TAN No.' ? 'TAN No' : f)

  const selected = Array.isArray(saved?.selected)
    ? saved.selected
        .map(normalizeName)
        .filter((field) => field && field !== 'full Name' && !legacyCallingStatusFields.has(field) && !deletedSet.has(field))
        .concat(saved.selected.some((field) => legacyCallingStatusFields.has(field) && !deletedSet.has('Calling Status')) ? ['Calling Status'] : [])
    : []

  const rawFields = saved?.fields && typeof saved.fields === 'object' ? saved.fields : {}
  const cleanFields = {}
  for (const [cat, arr] of Object.entries(rawFields)) {
    if (Array.isArray(arr)) {
      cleanFields[cat] = [...new Set(arr.map(normalizeName).filter((f) => f && !deletedSet.has(f)))]
    }
  }

  let localTypes = {}
  try {
    const rawTypes = localStorage.getItem('hcj-custom-field-types')
    if (rawTypes) localTypes = JSON.parse(rawTypes) || {}
  } catch {}

  let localParents = {}
  try {
    const rawParents = localStorage.getItem('hcj-custom-parent-map')
    if (rawParents) localParents = JSON.parse(rawParents) || {}
  } catch {}

  const fieldTypes = { ...localTypes, ...(saved?.fieldTypes ?? {}) }
  const parents = { ...localParents, ...(saved?.parents ?? {}) }
  const fieldDefinitions = Array.isArray(saved?.fieldDefinitions) ? saved.fieldDefinitions : []

  for (const def of fieldDefinitions) {
    if (def?.name) {
      if (def.type) {
        fieldTypes[def.name] = def.type === 'Dropdown' ? 'Select' : def.type
      }
      if (def.parentField) {
        parents[def.name] = def.parentField
      }
      if (def.categoryId) {
        if (!cleanFields[def.categoryId]) cleanFields[def.categoryId] = []
        if (!cleanFields[def.categoryId].includes(def.name)) {
          cleanFields[def.categoryId].push(def.name)
        }
      }
    }
  }

  const seenCatIds = new Set()
  const cleanCategories = (Array.isArray(saved?.categories) ? saved.categories : []).filter((cat) => {
    if (!cat || !cat.id || seenCatIds.has(cat.id)) return false
    seenCatIds.add(cat.id)
    return true
  })

  return {
    selected: [...new Set(['Lead ID', 'Full Name', ...selected])],
    tableColumns: Array.isArray(saved?.tableColumns)
      ? [...new Set(saved.tableColumns.map(normalizeName).filter((field) => field && !deletedSet.has(field)))]
      : [],
    categories: cleanCategories,
    fields: cleanFields,
    locks: Array.isArray(saved?.locks) ? [...new Set(saved.locks.filter((f) => !deletedSet.has(f)))] : [],
    fieldTypes,
    deleted: [...deletedSet],
    parents,
    fieldDefinitions,
    version: saved?.version,
    publishedVersion: saved?.publishedVersion,
  }
}

function getInitialCache() {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return normalize(parsed)
    }
  } catch {}
  return empty()
}

let cached = getInitialCache()

export function hasCachedColumnSettings() {
  return Array.isArray(cached?.categories) && cached.categories.length > 0
}

export function readColumnSettings() { return cached }

// Keep a browser-side snapshot of the configuration that was actually
// published from Lead Master.  It is used as a compatibility layer by the CRM
// pages when an older API response omits nested category fields.
export function cacheColumnSettings(settings) {
  cached = normalize(settings)
  if (settings?.publishedVersion !== undefined) {
    cached.publishedVersion = settings.publishedVersion
  }
  if (settings?.version !== undefined) {
    cached.version = settings.version
  }
  try { localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cached)) } catch {}
  window.dispatchEvent(new Event('lead-headers-changed'))
  return cached
}

export function clearColumnSettings() {
  cached = empty()
  try { localStorage.removeItem(CACHE_STORAGE_KEY) } catch {}
}

export async function loadColumnSettings() {
  try {
    const published = await apiRequest('/lead-form')
    if (published?.schema) {
      const cats = published.schema.categories || []
      const selected = []
      const tableColumns = []
      const locks = []
      const fields = {}
      const fieldTypes = {}
      const parents = {}
      const selectOptions = {}
      const cleanCategories = []

      for (const c of cats) {
        if (c.status === 'archived') continue
        const activeFields = (c.fields || []).filter((f) => f.status !== 'archived')
        const labels = activeFields.map((f) => f.label)
        cleanCategories.push({ id: c.key || c.id, title: c.name, tone: c.tone || 'blue', fields: labels })
        fields[c.key || c.id] = labels

        for (const f of activeFields) {
          if (f.showInForm) selected.push(f.label)
          if (f.showInTable) tableColumns.push(f.label)
          if (f.isLocked) locks.push(f.label)
          const rawType = (f.type || 'text').toString().toLowerCase()
          fieldTypes[f.label] = rawType === 'select' ? 'Select' : rawType[0].toUpperCase() + rawType.slice(1)
          if (Array.isArray(f.options) && f.options.length > 0) {
            selectOptions[f.label] = f.options.filter((o) => o.active !== false).map((o) => (typeof o === 'string' ? o : o.value || o.label))
          }
          if (f.parentFieldId) {
            const parentObj = activeFields.find((p) => p.id === f.parentFieldId) || cats.flatMap((cat) => cat.fields || []).find((p) => p.id === f.parentFieldId)
            if (parentObj) parents[f.label] = parentObj.label
          }
        }
      }

      cached = {
        selected: [...new Set(['Lead ID', 'Full Name', ...selected])],
        tableColumns: [...new Set(tableColumns)],
        categories: cleanCategories,
        fields,
        fieldTypes,
        parents,
        selectOptions,
        locks: [...new Set(locks)],
        deleted: [],
        version: published.version || 1,
      }
      try { localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cached)) } catch {}
      window.dispatchEvent(new Event('lead-headers-changed'))
      return cached
    }
  } catch {
    // Fall back to legacy endpoint
  }

  const result = await apiRequest('/leads/form-config')
  cached = normalize(result)
  try { localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cached)) } catch {}
  window.dispatchEvent(new Event('lead-headers-changed'))
  return cached
}

export async function saveColumnSettings(settings) {
  // Format body strictly to meet backend LeadFormConfig schema & safeName validations
  const cleanSelected = Array.isArray(settings?.selected)
    ? [...new Set(
        settings.selected
          .map(sanitizeFieldName)
          .filter((s) => s.length > 0)
      )]
    : ['Lead ID', 'Full Name']

  const cleanLocks = Array.isArray(settings?.locks)
    ? [...new Set(
        settings.locks
          .map(sanitizeFieldName)
          .filter((l) => l.length > 0)
      )]
    : []

  const seenSaveCatIds = new Set()
  const cleanCategories = Array.isArray(settings?.categories)
    ? settings.categories
        .map((c) => ({
          id: sanitizeFieldName(c.id),
          title: sanitizeFieldName(c.title),
          tone: normalizeTone(c.tone),
          fields: Array.isArray(c.fields)
            ? [...new Set(
                c.fields
                  .map((f) => (typeof f === 'string' ? f : f?.name))
                  .map(sanitizeFieldName)
                  .filter((f) => f.length > 0)
              )]
            : [],
        }))
        .filter((c) => {
          if (!c.id || !c.title || seenSaveCatIds.has(c.id)) return false
          seenSaveCatIds.add(c.id)
          return true
        })
    : []

  const cleanFields = {}
  if (settings?.fields && typeof settings.fields === 'object') {
    for (const [k, v] of Object.entries(settings.fields)) {
      const cleanKey = sanitizeFieldName(k)
      if (cleanKey && Array.isArray(v)) {
        cleanFields[cleanKey] = [
          ...new Set(
            v
              .map(sanitizeFieldName)
              .filter((item) => item.length > 0)
          ),
        ]
      }
    }
  }

  const payload = {
    selected: cleanSelected,
    locks: cleanLocks,
    categories: cleanCategories,
    fields: cleanFields,
  }

  const result = await apiRequest('/leads/form-config', { method: 'PUT', body: payload })

  if (settings?.fieldTypes && typeof settings.fieldTypes === 'object') {
    try { localStorage.setItem('hcj-custom-field-types', JSON.stringify(settings.fieldTypes)) } catch {}
  }
  if (settings?.parents && typeof settings.parents === 'object') {
    try { localStorage.setItem('hcj-custom-parent-map', JSON.stringify(settings.parents)) } catch {}
  }
  if (Array.isArray(settings?.deleted)) {
    try { localStorage.setItem('hcj-deleted-fields', JSON.stringify(settings.deleted)) } catch {}
  }

  const merged = {
    ...(result.config || {}),
    fieldTypes: settings.fieldTypes || {},
    deleted: settings.deleted || [],
    parents: settings.parents || {},
  }
  cached = normalize(merged)
  try { localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cached)) } catch {}
  window.dispatchEvent(new Event('lead-headers-changed'))
  return cached
}

/**
 * Creates a new category directly in the backend database.
 * Calls POST /api/leads/categories (lead-form.controller.js addCatagory)
 */
export async function createCategoryApi(title) {
  const result = await apiRequest('/leads/categories', {
    method: 'POST',
    body: { title: title.trim() },
  })
  return result
}

/**
 * Fetches all categories from the backend database.
 * Calls GET /api/leads/categories (lead-form.controller.js fetchCatagory)
 */
export async function fetchCategoriesApi() {
  return apiRequest('/leads/categories')
}
