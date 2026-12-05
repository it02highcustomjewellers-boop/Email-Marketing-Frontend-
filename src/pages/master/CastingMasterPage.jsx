import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Gem,
  CheckCircle2,
  HelpCircle,
  AlertCircle,
  AlertTriangle,
  Wrench,
  Calculator,
  Eye,
  LayoutGrid,
  Settings,
  Plus,
  RotateCcw,
  Search,
  GripVertical,
  Pencil,
  Copy,
  Trash2,
  Info,
  Calendar,
  Hash,
  Type,
  ChevronDown,
  ListFilter,
  Check,
  X,
  FileSpreadsheet,
  Layers,
  Sparkles,
  Sliders,
  AlignLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  FIELD_TYPES,
  FIELD_SIZES,
  INITIAL_CASTING_FIELDS,
  readLocalCastingFieldsRaw,
  formatMasterUpdatedAt,
  apiLoadCastingMaster,
  apiSaveCastingMaster,
  STORAGE_KEY,
  toFieldKey,
  evaluateFormula,
} from './casting-master-data';

function makeSafeUniqueKey(baseKey, existingFields, excludeId = null) {
  let clean = (baseKey || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '');
  if (!clean || !/^[a-z]/.test(clean) || ['__proto__', 'prototype', 'constructor'].includes(clean)) {
    clean = `field_${clean || 'custom'}`;
  }
  clean = clean.slice(0, 72);
  const taken = new Set(
    existingFields.filter((f) => f.id !== excludeId).map((f) => f.key)
  );
  if (!taken.has(clean)) return clean;
  let counter = 2;
  while (taken.has(`${clean}_${counter}`)) counter += 1;
  return `${clean}_${counter}`.slice(0, 80);
}

export default function CastingMasterPage({ isModal = false, onClose, onNavigate }) {
  // State for all casting fields
  const [fields, setFields] = useState([]);
  const [revision, setRevision] = useState(0);
  const revisionRef = useRef(0);
  const [lastUpdated, setLastUpdated] = useState('Not saved yet');

  const syncRevision = (nextRev) => {
    const safeRev = Number.isSafeInteger(nextRev) ? nextRev : 0;
    revisionRef.current = safeRev;
    setRevision(safeRev);
  };

  // Active top tab
  const [activeTab, setActiveTab] = useState('Field Builder');

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Editing state for the left form
  const [editingFieldId, setEditingFieldId] = useState(null);

  // Left form fields
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState('Text');
  const [formDefaultValue, setFormDefaultValue] = useState('');
  const [formOptions, setFormOptions] = useState('');
  const [formSize, setFormSize] = useState('Medium');
  const [formCalculation, setFormCalculation] = useState('');
  const [formShowOnScanner, setFormShowOnScanner] = useState(true);
  const [formStatus, setFormStatus] = useState('Active');

  // Insert field popover in formula input
  const [isInsertFieldOpen, setIsInsertFieldOpen] = useState(false);
  const insertFieldRef = useRef(null);
  const formulaInputRef = useRef(null);

  // Field type dropdown
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const typeDropdownRef = useRef(null);

  // Help Guide Modal
  const [isHelpGuideOpen, setIsHelpGuideOpen] = useState(false);

  // Toast notification
  const [toastMessage, setToastMessage] = useState(null);

  // Drag and drop state
  const [draggedIndex, setDraggedIndex] = useState(null);

  // Backend integration state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [conflict, setConflict] = useState(null); // { type: '409' }
  const [importDialog, setImportDialog] = useState(false);
  const [hasLocalImportData, setHasLocalImportData] = useState(false);

  // Sequential save guard to avoid concurrent PUTs racing on revision
  const saveInProgress = useRef(false);
  const savePromiseRef = useRef(Promise.resolve());

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (insertFieldRef.current && !insertFieldRef.current.contains(e.target)) {
        setIsInsertFieldOpen(false);
      }
      if (typeDropdownRef.current && !typeDropdownRef.current.contains(e.target)) {
        setIsTypeDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadMasterFromServer = async (isCancelled = () => false) => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiLoadCastingMaster();
      if (isCancelled()) return;
      setFields(Array.isArray(result.fields) ? result.fields : []);
      syncRevision(result.revision);
      setLastUpdated(formatMasterUpdatedAt(result.updatedAt));
      if (!result.exists) {
        const localRaw = readLocalCastingFieldsRaw();
        setHasLocalImportData(localRaw.hasData);
        setImportDialog(true);
      } else {
        setImportDialog(false);
      }
    } catch (err) {
      if (isCancelled()) return;
      setError(err.message || 'Failed to load casting master from server.');
    } finally {
      if (!isCancelled()) setLoading(false);
    }
  };

  // Load casting master config from backend on mount
  useEffect(() => {
    let cancelled = false;
    loadMasterFromServer(() => cancelled);
    return () => { cancelled = true; };
  }, []);

  // Show temporary toast
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // KPIs
  const totalFieldsCount = fields.length;
  const visibleOnScannerCount = useMemo(
    () => fields.filter((f) => f.showOnScanner).length,
    [fields]
  );
  const scannerPercentage = totalFieldsCount > 0
    ? Math.round((visibleOnScannerCount / totalFieldsCount) * 100)
    : 0;

  const calculatedFieldsCount = useMemo(
    () => fields.filter((f) => f.calculation && f.calculation.trim() !== '').length,
    [fields]
  );
  const calculatedPercentage = totalFieldsCount > 0
    ? Math.round((calculatedFieldsCount / totalFieldsCount) * 100)
    : 0;

  // Filtered fields based on search and active tab
  const filteredFields = useMemo(() => {
    let list = fields;
    if (activeTab === 'Calculation Rules') {
      list = list.filter((f) => f.calculation && f.calculation.trim() !== '');
    }
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.key.toLowerCase().includes(q) ||
        f.type.toLowerCase().includes(q) ||
        (f.calculation && f.calculation.toLowerCase().includes(q))
    );
  }, [fields, activeTab, searchQuery]);

  // Persist fields to the backend with revision-based concurrency.
  // Saves are sequentialised so rapid edits never race on revision.
  const saveToServer = (nextFields) => {
    const normalized = (Array.isArray(nextFields) ? nextFields : []).map((f, idx) => ({
      ...f,
      order: Number.isSafeInteger(f.order) && f.order >= 0 ? f.order : idx + 1,
    }));
    const run = savePromiseRef.current
      .catch(() => {})
      .then(async () => {
        saveInProgress.current = true;
        setSaving(true);
        try {
          setError(null);
          const result = await apiSaveCastingMaster(normalized, revisionRef.current);
          setFields(result.fields);
          syncRevision(result.revision);
          setLastUpdated(formatMasterUpdatedAt(result.updatedAt));
          // Notify scanner and other components of the field change
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('hcj-casting-master-fields-updated', {
                detail: result.fields,
              })
            );
          }
          return result;
        } catch (err) {
          if (err.status === 409 || err.code === 'REVISION_CONFLICT') {
            setConflict({ type: '409' });
          } else {
            setError(err.message || 'Failed to save casting master.');
          }
          throw err;
        } finally {
          saveInProgress.current = false;
          setSaving(false);
        }
      });
    savePromiseRef.current = run.catch(() => {});
    return run;
  };

  // Reload config from server and replace local state (discards local edits)
  const handleConflictReload = async () => {
    setConflict(null);
    try {
      setLoading(true);
      setError(null);
      const result = await apiLoadCastingMaster();
      setFields(result.fields);
      syncRevision(result.revision);
      setLastUpdated(formatMasterUpdatedAt(result.updatedAt));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('hcj-casting-master-fields-updated', {
            detail: result.fields,
          })
        );
      }
      showToast('Reloaded casting master from server.');
    } catch (err) {
      setError(err.message || 'Failed to reload from server.');
    } finally {
      setLoading(false);
    }
  };

  // Retry the pending save using the latest server revision
  const handleConflictRetry = async () => {
    setConflict(null);
    try {
      setLoading(true);
      setError(null);
      const latest = await apiLoadCastingMaster();
      syncRevision(latest.revision);
      await saveToServer(fields);
      showToast('Casting master saved successfully.');
    } catch (err) {
      if (err.status === 409 || err.code === 'REVISION_CONFLICT') {
        setConflict({ type: '409' });
      } else {
        setError(err.message || 'Failed to save casting master.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Save fields after a local update, keeping unsaved edits if save fails or conflicts
  const persistFields = async (nextFields, successMsg) => {
    try {
      await saveToServer(nextFields);
      if (successMsg) showToast(successMsg);
      return true;
    } catch (err) {
      if (!(err.status === 409 || err.code === 'REVISION_CONFLICT')) {
        showToast('Save failed: ' + (err.message || 'Unknown error'));
      }
      return false;
    }
  };

  // Reset form
  const handleResetForm = () => {
    setEditingFieldId(null);
    setFormName('');
    setFormType('Text');
    setFormDefaultValue('');
    setFormOptions('');
    setFormSize('Medium');
    setFormCalculation('');
    setFormShowOnScanner(true);
    setFormStatus('Active');
  };

  // Populate form for editing
  const handleEditField = (field) => {
    setEditingFieldId(field.id);
    setFormName(field.name);
    setFormType(field.type);
    setFormDefaultValue(field.defaultValue || '');
    setFormOptions(field.options || '');
    setFormSize(field.size || 'Medium');
    setFormCalculation(field.calculation || '');
    setFormShowOnScanner(Boolean(field.showOnScanner));
    setFormStatus(field.status || 'Active');

    // Scroll smoothly to form if needed
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit form (Add or Update)
  const handleSubmitField = async (e) => {
    e?.preventDefault();
    if (!formName.trim()) {
      showToast('Please enter a Field Label');
      return;
    }

    const baseKey = toFieldKey(formName);

    if (editingFieldId) {
      // Update existing (preserve existing key if valid)
      const updated = fields.map((f) => {
        if (f.id === editingFieldId) {
          return {
            ...f,
            name: formName.trim(),
            key: f.key || makeSafeUniqueKey(baseKey, fields, f.id),
            type: formType,
            defaultValue: formDefaultValue.trim(),
            options: formOptions.trim(),
            size: formSize,
            calculation: formCalculation.trim(),
            showOnScanner: formShowOnScanner,
            status: formStatus,
          };
        }
        return f;
      });
      setFields(updated);
      const ok = await persistFields(updated, `Field "${formName}" updated successfully`);
      if (ok) handleResetForm();
    } else {
      // Create new with unique safe key
      const safeKey = makeSafeUniqueKey(baseKey, fields);
      const maxOrder = fields.reduce((max, f) => Math.max(max, f.order || 0), 0);
      const newField = {
        id: `f_${Date.now()}`,
        name: formName.trim(),
        key: safeKey,
        type: formType,
        defaultValue: formDefaultValue.trim(),
        options: formOptions.trim(),
        size: formSize,
        calculation: formCalculation.trim(),
        showOnScanner: formShowOnScanner,
        status: formStatus,
        order: maxOrder + 1,
      };
      const updated = [...fields, newField];
      setFields(updated);
      const ok = await persistFields(updated, `Field "${formName}" added successfully`);
      if (ok) handleResetForm();
    }
  };

  // Duplicate a field
  const handleDuplicateField = (field) => {
    const newName = `${field.name} (Copy)`;
    const newKey = makeSafeUniqueKey(`${field.key}_copy`, fields);
    const maxOrder = fields.reduce((max, f) => Math.max(max, f.order || 0), 0);
    const newField = {
      ...field,
      id: `f_${Date.now()}`,
      name: newName,
      key: newKey,
      order: maxOrder + 1,
    };
    const updated = [...fields, newField];
    setFields(updated);
    persistFields(updated, `Duplicated "${field.name}"`);
  };

  // Delete a field
  const handleDeleteField = (fieldId, fieldName) => {
    if (window.confirm(`Are you sure you want to delete "${fieldName}"?`)) {
      const updated = fields.filter((f) => f.id !== fieldId);
      setFields(updated);
      persistFields(updated, `Deleted "${fieldName}"`);
      if (editingFieldId === fieldId) {
        handleResetForm();
      }
    }
  };

  // Toggle inline Show on Scanner
  const handleToggleScanner = (fieldId) => {
    const updated = fields.map((f) => {
      if (f.id === fieldId) {
        return { ...f, showOnScanner: !f.showOnScanner };
      }
      return f;
    });
    setFields(updated);
    persistFields(updated);
  };

  // Toggle inline Status
  const handleToggleStatus = (fieldId) => {
    const updated = fields.map((f) => {
      if (f.id === fieldId) {
        return {
          ...f,
          status: f.status === 'Active' ? 'Inactive' : 'Active',
        };
      }
      return f;
    });
    setFields(updated);
    persistFields(updated);
  };

  // Save Changes button
  const handleSaveChanges = async () => {
    await persistFields(fields, 'All casting master changes saved successfully!');
  };

  // Shared helper to initialize server config when exists=false using revision 0.
  // On 409 REVISION_CONFLICT, reloads the existing server configuration without overwriting it.
  const initializeServerConfig = async (initialFields, successMsg) => {
    setImportDialog(false);
    try {
      setLoading(true);
      setError(null);
      const result = await apiSaveCastingMaster(initialFields, 0);
      setFields(result.fields);
      syncRevision(result.revision);
      setLastUpdated(formatMasterUpdatedAt(result.updatedAt));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('hcj-casting-master-fields-updated', {
            detail: result.fields,
          })
        );
      }
      showToast(successMsg);
    } catch (err) {
      if (err.status === 409 || err.code === 'REVISION_CONFLICT') {
        try {
          const latest = await apiLoadCastingMaster();
          setFields(latest.fields);
          syncRevision(latest.revision);
          setLastUpdated(formatMasterUpdatedAt(latest.updatedAt));
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('hcj-casting-master-fields-updated', {
                detail: latest.fields,
              })
            );
          }
          showToast('Server already had a configuration. Loaded latest from server.');
        } catch (reloadErr) {
          setError(reloadErr.message || 'Failed to reload casting master from server.');
        }
      } else {
        setError(err.message || 'Failed to initialize casting master.');
        setImportDialog(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Import localStorage fields to server (when exists=false)
  const handleImportLocalStorage = async () => {
    const { hasData, fields: localFields } = readLocalCastingFieldsRaw();
    await initializeServerConfig(
      hasData ? localFields : INITIAL_CASTING_FIELDS,
      'Imported local casting master settings to server.'
    );
  };

  // Use frontend defaults (when exists=false)
  const handleUseDefaults = async () => {
    await initializeServerConfig(
      INITIAL_CASTING_FIELDS,
      'Casting master initialized with frontend defaults.'
    );
  };

  // Reset to factory defaults
  const handleResetToDefaults = async () => {
    if (!window.confirm('Reset all casting fields to factory defaults? This cannot be undone.')) {
      return;
    }
    setFields(INITIAL_CASTING_FIELDS);
    await persistFields(INITIAL_CASTING_FIELDS, 'Casting master reset to defaults.');
  };

  // Insert token into formula input
  const handleInsertToken = (token) => {
    const tokenStr = `{${token}}`;
    setFormCalculation((prev) => (prev ? `${prev} ${tokenStr}` : tokenStr));
    setIsInsertFieldOpen(false);
    if (formulaInputRef.current) {
      formulaInputRef.current.focus();
    }
  };

  // HTML5 Drag and Drop Reordering
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const list = [...fields];
    const [draggedItem] = list.splice(draggedIndex, 1);
    list.splice(targetIndex, 0, draggedItem);

    // Re-index order numbers
    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }));
    setFields(reordered);
    persistFields(reordered, 'Fields reordered');
    setDraggedIndex(null);
  };

  // Reorder single step up/down
  const moveField = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= fields.length) return;
    const list = [...fields];
    const [moved] = list.splice(index, 1);
    list.splice(targetIndex, 0, moved);
    const reordered = list.map((item, idx) => ({ ...item, order: idx + 1 }));
    setFields(reordered);
    persistFields(reordered);
  };

  // Type Icon renderer with full Light & Dark mode support
  const renderTypeIcon = (type) => {
    switch (type) {
      case 'Number':
        return <Hash size={14} className="text-sky-600 dark:text-[#38bdf8]" />;
      case 'Date':
        return <Calendar size={14} className="text-purple-600 dark:text-[#a78bfa]" />;
      case 'Dropdown':
        return <ListFilter size={14} className="text-amber-600 dark:text-[#fb923c]" />;
      case 'Formula':
        return <span className="text-[12px] font-bold text-[#d97706] dark:text-[#f59e0b] italic font-serif">fx</span>;
      case 'Textarea':
        return <AlignLeft size={14} className="text-emerald-600 dark:text-[#34d399]" />;
      default:
        return <Type size={14} className="text-slate-500 dark:text-[#94a3b8]" />;
    }
  };

  return (
    <div
      className={`min-h-screen w-full bg-[#f6f9fd] dark:bg-[#071320] text-slate-800 dark:text-[#f1f5f9] font-sans antialiased pb-16 transition-colors selection:bg-[#f59e0b]/30 selection:text-white ${
        isModal ? 'p-4 sm:p-6' : 'p-4 sm:p-8'
      }`}
    >
      {/* Backend error banner */}
      {error && (
        <div className="fixed top-6 right-6 z-[9999] flex items-center gap-3 px-5 py-3 rounded-xl bg-rose-900/95 dark:bg-[#451a1a] border border-rose-500/40 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] animate-[slideDown_0.25s_ease-out]">
          <AlertCircle size={18} className="text-rose-400 shrink-0" />
          <div className="flex flex-col">
            <span className="text-sm font-medium">{error}</span>
            <div className="flex items-center gap-3 mt-1">
              <button
                type="button"
                onClick={() => loadMasterFromServer()}
                className="text-xs text-amber-200 underline hover:text-white cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setError(null)}
                className="text-xs text-rose-200 underline hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading indicator (only during initial load) */}
      {loading && !error && !fields.length && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="p-6 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] shadow-2xl text-center">
            <div className="w-10 h-10 rounded-full border-4 border-slate-200 dark:border-[#1e2f49] border-t-[#f59e0b] animate-spin mx-auto mb-3" />
            <span className="text-sm text-slate-600 dark:text-[#cbd5e1]">Loading casting master from server…</span>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[9999] flex items-center gap-3 px-5 py-3 rounded-xl bg-slate-900/95 dark:bg-[#1e293b] border border-[#f59e0b]/40 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)] animate-[slideDown_0.25s_ease-out]">
          <CheckCircle2 size={18} className="text-[#f59e0b] shrink-0" />
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Import choice dialog (shown when server has no config)} */}
      {importDialog && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[modalFadeIn_0.2s_ease-out]" role="dialog" aria-modal="true" aria-label="Import casting master settings">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#223552] shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#f59e0b]/20 text-[#d97706] dark:text-[#f59e0b] flex items-center justify-center shrink-0">
                <Gem size={22} />
              </div>
              <div>
                <h3 className="m-0 text-lg font-bold text-slate-900 dark:text-white">No casting master on server</h3>
                <p className="m-0 text-[13px] text-slate-500 dark:text-[#94a3b8] mt-0.5">
                  The server has no saved casting master configuration. Choose how to initialise it:
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {hasLocalImportData && (
                <button
                  type="button"
                  onClick={handleImportLocalStorage}
                  disabled={loading}
                  className={`w-full px-5 py-3 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                    loading
                      ? 'bg-slate-100 dark:bg-[#142033] text-slate-500 dark:text-[#64748b] border-slate-200 dark:border-[#22334d] cursor-not-allowed'
                      : 'bg-[#f59e0b] text-white border-[#f59e0b] hover:bg-[#fbbf24] shadow-[0_2px_8px_rgba(245,158,11,0.25)]'
                  }`}
                >
                  {loading ? 'Importing…' : `Import Local Settings (${STORAGE_KEY})`}
                </button>
              )}
              <button
                type="button"
                onClick={handleUseDefaults}
                disabled={loading}
                className={`w-full px-5 py-3 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  loading
                    ? 'bg-slate-100 dark:bg-[#142033] text-slate-500 dark:text-[#64748b] border-slate-200 dark:border-[#22334d] cursor-not-allowed'
                    : hasLocalImportData
                    ? 'bg-white dark:bg-[#142033] text-slate-900 dark:text-white border-slate-200 dark:border-[#22334d] hover:bg-slate-50 dark:hover:bg-[#1a283e]'
                    : 'bg-[#f59e0b] text-white border-[#f59e0b] hover:bg-[#fbbf24] shadow-[0_2px_8px_rgba(245,158,11,0.25)]'
                }`}
              >
                {loading ? 'Initialising…' : 'Use Frontend Defaults'}
              </button>
            </div>

            <p className="mt-4 text-[11px] text-slate-400 dark:text-[#64748b] text-center">
              {hasLocalImportData
                ? `Found saved fields in browser storage (${STORAGE_KEY}). Choose to import them or start with the 12 frontend defaults.`
                : `No saved data found in ${STORAGE_KEY}. Start with the 12 frontend default fields.`}
            </p>
          </div>
        </div>
      )}

      {/* Revision conflict dialog (shown on 409)} */}
      {conflict && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[modalFadeIn_0.2s_ease-out]" role="dialog" aria-modal="true" aria-label="Casting master conflict">
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#223552] shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-[#f59e0b]/20 text-[#d97706] dark:text-[#f59e0b] flex items-center justify-center shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="m-0 text-lg font-bold text-slate-900 dark:text-white">Casting master changed</h3>
                <p className="m-0 text-[13px] text-slate-500 dark:text-[#94a3b8] mt-0.5">
                  The casting master was modified by another session. Choose how to proceed:
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleConflictReload}
                disabled={loading}
                className={`w-full px-5 py-3 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  loading
                    ? 'bg-slate-100 dark:bg-[#142033] text-slate-500 dark:text-[#64748b] border-slate-200 dark:border-[#22334d] cursor-not-allowed'
                    : 'bg-white dark:bg-[#142033] text-slate-900 dark:text-white border-slate-200 dark:border-[#22334d] hover:bg-slate-50 dark:hover:bg-[#1a283e]'
                }`}
              >
                {loading ? 'Reloading…' : 'Reload from Server'}
              </button>
              <button
                type="button"
                onClick={handleConflictRetry}
                disabled={loading}
                className={`w-full px-5 py-3 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  loading
                    ? 'bg-slate-100 dark:bg-[#142033] text-slate-500 dark:text-[#64748b] border-slate-200 dark:border-[#22334d] cursor-not-allowed'
                    : 'bg-[#f59e0b] text-white border-[#f59e0b] hover:bg-[#fbbf24] shadow-[0_2px_8px_rgba(245,158,11,0.25)]'
                }`}
              >
                {loading ? 'Retrying…' : 'Retry with Latest'}
              </button>
            </div>

            <p className="mt-4 text-[11px] text-slate-400 dark:text-[#64748b] text-center">
              Reloading replaces your local edits with the server configuration. Retrying saves your changes using the latest server revision.
            </p>
          </div>
        </div>
      )}

      {/* Top Banner / Header */}
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#1c2a42]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-amber-300 dark:border-[#b47a16]/40 bg-amber-50 dark:bg-gradient-to-br dark:from-[#2a1d0d] dark:via-[#1e1509] dark:to-[#120d05] shadow-[0_2px_8px_rgba(217,119,6,0.15)] dark:shadow-[0_4px_16px_rgba(217,119,6,0.2)] text-[#d97706] dark:text-[#f59e0b]">
            <Gem size={26} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white m-0">
              Casting Master
            </h1>
            <p className="text-sm text-slate-500 dark:text-[#94a3b8] mt-1 m-0">
              Create and manage custom fields for casting memo, configure calculations and control visibility on scanner page.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => setIsHelpGuideOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-[#cbd5e1] bg-white dark:bg-[#121c2d] hover:bg-slate-50 dark:hover:bg-[#1a283e] border border-slate-200 dark:border-[#22334d] hover:border-slate-300 dark:hover:border-[#3b537a] transition-all cursor-pointer shadow-xs"
          >
            <HelpCircle size={17} className="text-slate-500 dark:text-[#94a3b8]" />
            <span>View Help Guide</span>
          </button>

          <button
            type="button"
            onClick={handleSaveChanges}
            disabled={loading || saving || Boolean(conflict)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-950 bg-[#f59e0b] hover:bg-[#fbbf24] shadow-[0_2px_12px_rgba(245,158,11,0.25)] transition-all cursor-pointer active:scale-[0.98] ${
              (loading || saving || conflict) ? 'opacity-60 cursor-not-allowed' : ''
            }`}
          >
            <CheckCircle2 size={18} strokeWidth={2.4} />
            <span>{saving ? 'Saving…' : 'Save Changes'}</span>
          </button>

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl text-slate-500 dark:text-[#94a3b8] hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#121c2d] hover:bg-slate-200 dark:hover:bg-[#1f2e47] border border-slate-200 dark:border-[#22334d] cursor-pointer"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </header>

      {/* Tabs Navigation */}
      <nav className="flex items-center gap-2 mt-6 overflow-x-auto pb-1 scrollbar-none" aria-label="Casting Master Views">
        {[
          { id: 'Field Builder', icon: Wrench, label: 'Field Builder' },
          { id: 'Calculation Rules', icon: FileSpreadsheet, label: 'Calculation Rules' },
          { id: 'Scanner Settings', icon: Eye, label: 'Scanner Settings' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white dark:bg-[#1b263b] text-amber-700 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/50 shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-[0_0_15px_rgba(245,158,11,0.12)]'
                  : 'bg-slate-200/60 dark:bg-[#10192a] text-slate-600 dark:text-[#94a3b8] hover:text-slate-900 dark:hover:text-[#cbd5e1] border border-slate-200 dark:border-[#1b283d] hover:border-slate-300 dark:hover:border-[#273a56] hover:bg-slate-200 dark:hover:bg-[#142035]'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-[#d97706] dark:text-[#f59e0b]' : 'text-slate-400 dark:text-[#64748b]'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6" aria-label="Field Metrics">
        {/* Card 1: Total Fields */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl grid place-items-center bg-sky-50 dark:bg-[#0d233e] text-sky-600 dark:text-[#38bdf8] border border-sky-100 dark:border-[#1e3e68] shrink-0">
            <LayoutGrid size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Total Fields</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{totalFieldsCount}</span>
              <span className="inline-flex items-center text-xs font-semibold text-emerald-600 dark:text-[#4ade80]">
                ↑ 1
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Visible on Scanner */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl grid place-items-center bg-amber-50 dark:bg-[#0d233e] text-amber-600 dark:text-[#38bdf8] border border-amber-100 dark:border-[#1e3e68] shrink-0">
            <Eye size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Visible on Scanner</span>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{visibleOnScannerCount}</span>
              <span className="text-xs font-bold text-slate-600 dark:text-[#cbd5e1]">{scannerPercentage}%</span>
            </div>
            {/* Progress Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#1e2b40] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#f59e0b] rounded-full transition-all duration-300"
                style={{ width: `${scannerPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Calculated Fields */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl grid place-items-center bg-indigo-50 dark:bg-[#0d233e] text-indigo-600 dark:text-[#38bdf8] border border-indigo-100 dark:border-[#1e3e68] shrink-0">
            <Calculator size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Calculated Fields</span>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{calculatedFieldsCount}</span>
              <span className="text-xs font-bold text-slate-600 dark:text-[#cbd5e1]">{calculatedPercentage}%</span>
            </div>
            {/* Progress Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#1e2b40] mt-2 overflow-hidden">
              <div
                className="h-full bg-sky-500 dark:bg-[#38bdf8] rounded-full transition-all duration-300"
                style={{ width: `${calculatedPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Last Updated */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] flex items-center gap-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl grid place-items-center bg-slate-100 dark:bg-[#182335] text-slate-500 dark:text-[#94a3b8] border border-slate-200 dark:border-[#263750] shrink-0">
            <Settings size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Last Updated</span>
            <span className="block text-sm font-semibold text-slate-800 dark:text-white mt-1 truncate">
              {lastUpdated}
            </span>
          </div>
        </div>
      </section>

      {/* Tab Content: Scanner Settings View OR Main Two-Column Workspace */}
      {activeTab === 'Scanner Settings' ? (
        <section className="mt-6 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] p-5 sm:p-6 shadow-xs" aria-labelledby="scanner-heading">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-[#1b2b42]">
            <div className="w-9 h-9 rounded-xl grid place-items-center bg-amber-50 dark:bg-[#f59e0b]/20 text-[#d97706] dark:text-[#f59e0b] border border-amber-200 dark:border-[#f59e0b]/40 shrink-0">
              <Eye size={19} />
            </div>
            <div>
              <h2 id="scanner-heading" className="text-lg font-bold text-slate-900 dark:text-white m-0">
                Memo Scanner Visibility &amp; OCR Mappings
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5 m-0">
                Configure which custom fields appear on the physical camera memo scanner review screen.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {fields.map((field) => (
              <div
                key={field.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-[#09111c] border border-slate-200 dark:border-[#1a293f] flex items-center justify-between gap-4 hover:border-slate-300 dark:hover:border-[#2a3f5f] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg grid place-items-center bg-white dark:bg-[#101b2b] border border-slate-200 dark:border-[#22334d] text-slate-700 dark:text-[#cbd5e1] shrink-0">
                    {renderTypeIcon(field.type)}
                  </div>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {field.name}
                    </span>
                    <span className="block text-[11px] font-mono text-slate-500 dark:text-[#64748b] truncate">
                      {`{${field.key}}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded tracking-wide ${
                      field.showOnScanner
                        ? 'bg-emerald-50 dark:bg-[#064e3b]/80 text-emerald-700 dark:text-[#34d399] border border-emerald-200 dark:border-[#059669]/40'
                        : 'bg-slate-100 dark:bg-[#1e293b] text-slate-500 dark:text-[#64748b] border border-slate-200 dark:border-[#334155]'
                    }`}
                  >
                    {field.showOnScanner ? 'SCANNER VISIBLE' : 'HIDDEN'}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleScanner(field.id)}
                    className={`relative inline-block w-9 h-5 rounded-full transition-colors cursor-pointer align-middle ${
                      field.showOnScanner ? 'bg-[#f59e0b]' : 'bg-slate-300 dark:bg-[#1e2a3c]'
                    }`}
                    role="switch"
                    aria-checked={field.showOnScanner}
                    title={field.showOnScanner ? 'Visible on scanner' : 'Hidden from scanner'}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform ${
                        field.showOnScanner ? 'translate-x-4 bg-white' : 'translate-x-0 bg-white dark:bg-[#64748b]'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        /* Main Two-Column Workspace (Matches Image 1) */
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-start">
          {/* Left Column: Add / Edit Field Form (lg:col-span-4 or 5) */}
          <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] p-5 sm:p-6 shadow-xs" aria-labelledby="form-heading">
            {/* Form Header */}
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-[#1b2b42]">
              <div className="w-9 h-9 rounded-xl grid place-items-center bg-amber-50 dark:bg-[#f59e0b]/20 text-[#d97706] dark:text-[#f59e0b] border border-amber-200 dark:border-[#f59e0b]/40 shrink-0">
                {editingFieldId ? <Pencil size={18} /> : <Plus size={20} strokeWidth={2.4} />}
              </div>
              <div>
                <h2 id="form-heading" className="text-lg font-bold text-slate-900 dark:text-white m-0">
                  {editingFieldId ? 'Edit Casting Field' : 'Add New Field'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5 m-0">
                  {editingFieldId
                    ? 'Update parameters for this memo attribute'
                    : 'Create custom field for your casting memo'}
                </p>
              </div>
            </div>

            {/* Form Inputs */}
            <form onSubmit={handleSubmitField} className="mt-5 space-y-4">
              {/* Row 1: Field Label & Field Type */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                {/* Field Label */}
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-1.5">
                    Field Label <span className="text-[#ef4444]">*</span>
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Enter field name (e.g. Making Charges)"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:bg-white dark:focus:bg-[#09111c] focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                    required
                  />
                </div>

                {/* Field Type */}
                <div className="sm:col-span-5 relative" ref={typeDropdownRef}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-1.5">
                    Field Type <span className="text-[#ef4444]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                    className="w-full h-10 px-3 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-sm flex items-center justify-between hover:border-slate-400 dark:hover:border-[#344866] transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2 truncate">
                      {renderTypeIcon(formType)}
                      <span className="truncate">{formType}</span>
                    </div>
                    <ChevronDown size={15} className="text-slate-400 dark:text-[#64748b] shrink-0" />
                  </button>

                  {/* Dropdown Menu */}
                  {isTypeDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl bg-white dark:bg-[#142033] border border-slate-200 dark:border-[#233550] shadow-xl dark:shadow-2xl py-1.5 overflow-hidden animate-[scaleUp_0.15s_ease-out]">
                      {FIELD_TYPES.map((type) => (
                        <button
                          key={type.id}
                          type="button"
                          onClick={() => {
                            setFormType(type.id);
                            setIsTypeDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center justify-between hover:bg-slate-100 dark:hover:bg-[#1e2f4a] transition-colors cursor-pointer ${
                            formType === type.id ? 'text-[#d97706] dark:text-[#f59e0b] bg-amber-50/60 dark:bg-[#1a273e]' : 'text-slate-700 dark:text-[#cbd5e1]'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {renderTypeIcon(type.id)}
                            <span>{type.label}</span>
                          </div>
                          {formType === type.id && <Check size={14} className="text-[#d97706] dark:text-[#f59e0b]" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Default Value */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-1.5">
                  Default Value
                </label>
                <input
                  type="text"
                  value={formDefaultValue}
                  onChange={(e) => setFormDefaultValue(e.target.value)}
                  placeholder="Enter default value (optional)"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:bg-white dark:focus:bg-[#09111c] focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                />
              </div>

              {/* Row 3: Options (for Select) & Size */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-1.5">
                    Field Options (for Select/Radio)
                  </label>
                  <input
                    type="text"
                    value={formOptions}
                    onChange={(e) => setFormOptions(e.target.value)}
                    placeholder="Add options separated by comma"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:bg-white dark:focus:bg-[#09111c] focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                  />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-1.5">
                    Field Size
                  </label>
                  <select
                    value={formSize}
                    onChange={(e) => setFormSize(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-sm focus:outline-none focus:border-[#f59e0b] cursor-pointer"
                  >
                    {FIELD_SIZES.map((size) => (
                      <option key={size.id} value={size.id} className="bg-white dark:bg-[#142033] text-slate-900 dark:text-white">
                        {size.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 4: Calculation (Optional) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#09121d] border border-slate-200 dark:border-[#1b2b42] relative">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Calculator size={14} className="text-[#d97706] dark:text-[#f59e0b]" />
                    <span className="text-xs font-bold text-slate-800 dark:text-white">Calculation (Optional)</span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-[#94a3b8]">Add formula using existing fields</span>
                </div>

                <div className="relative flex items-center">
                  <input
                    ref={formulaInputRef}
                    type="text"
                    value={formCalculation}
                    onChange={(e) => setFormCalculation(e.target.value)}
                    placeholder="e.g. {gold_weight} + {silver_weight}"
                    className="w-full h-10 pl-3.5 pr-28 rounded-xl bg-white dark:bg-[#060b13] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-xs font-mono placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:border-[#f59e0b] focus:ring-1 focus:ring-[#f59e0b] transition-all"
                  />

                  {/* Insert Field Button */}
                  <div className="absolute right-1" ref={insertFieldRef}>
                    <button
                      type="button"
                      onClick={() => setIsInsertFieldOpen(!isInsertFieldOpen)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-[#cbd5e1] bg-slate-100 dark:bg-[#142236] hover:bg-slate-200 dark:hover:bg-[#1e304b] border border-slate-300 dark:border-[#233857] hover:border-sky-500 dark:hover:border-[#38bdf8] transition-all cursor-pointer shadow-xs"
                    >
                      <ListFilter size={13} className="text-sky-600 dark:text-[#38bdf8]" />
                      <span>Insert Field</span>
                    </button>

                    {/* Available field tokens popover */}
                    {isInsertFieldOpen && (
                      <div className="absolute right-0 bottom-full mb-2 w-64 max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-[#142033] border border-slate-200 dark:border-[#2a3e5c] shadow-xl dark:shadow-2xl p-2 z-50">
                        <span className="block text-[11px] font-bold text-slate-500 dark:text-[#94a3b8] px-2 py-1 uppercase tracking-wider">
                          Select field token:
                        </span>
                        {fields.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => handleInsertToken(f.key)}
                            className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-mono text-slate-700 dark:text-[#cbd5e1] hover:text-[#d97706] dark:hover:text-[#fbbf24] hover:bg-slate-100 dark:hover:bg-[#1e2f4a] flex items-center justify-between transition-colors cursor-pointer"
                          >
                            <span className="truncate">{f.name}</span>
                            <span className="text-[10px] text-sky-600 dark:text-[#38bdf8] bg-sky-50 dark:bg-[#0c1c2e] px-1.5 py-0.5 rounded border border-sky-100 dark:border-transparent">
                              {`{${f.key}}`}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-blue-600 dark:text-[#60a5fa]">
                  <Info size={13} className="shrink-0" />
                  <span>Use {'{field_name}'} to use other field values in calculation</span>
                </div>
              </div>

              {/* Other Settings Section */}
              <div className="pt-2">
                <div className="flex items-center gap-1.5 mb-3 text-xs font-bold text-[#d97706] dark:text-[#f59e0b]">
                  <Settings size={14} />
                  <span>Other Settings</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Show on Scanner Switch */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-2">
                      Show on Scanner?
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormShowOnScanner(!formShowOnScanner)}
                      className={`relative inline-block w-11 h-6 rounded-full transition-colors cursor-pointer ${
                        formShowOnScanner ? 'bg-[#f59e0b]' : 'bg-slate-300 dark:bg-[#1e2b40]'
                      }`}
                      role="switch"
                      aria-checked={formShowOnScanner}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform ${
                          formShowOnScanner ? 'translate-x-5 bg-white' : 'translate-x-0 bg-white dark:bg-[#64748b]'
                        }`}
                      />
                    </button>
                    <p className="text-[11px] text-slate-500 dark:text-[#64748b] mt-1.5 leading-snug m-0">
                      Enable to show this field in Memo Scanner
                    </p>
                  </div>

                  {/* Field Status Switch */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] mb-2">
                      Field Status
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormStatus(formStatus === 'Active' ? 'Inactive' : 'Active')
                      }
                      className={`relative inline-block w-11 h-6 rounded-full transition-colors cursor-pointer ${
                        formStatus === 'Active' ? 'bg-[#f59e0b]' : 'bg-slate-300 dark:bg-[#1e2b40]'
                      }`}
                      role="switch"
                      aria-checked={formStatus === 'Active'}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform ${
                          formStatus === 'Active' ? 'translate-x-5 bg-white' : 'translate-x-0 bg-white dark:bg-[#64748b]'
                        }`}
                      />
                    </button>
                    <p className="text-[11px] text-slate-500 dark:text-[#64748b] mt-1.5 leading-snug m-0">
                      Field will be available in casting memo
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-bold text-slate-950 bg-[#f59e0b] hover:bg-[#fbbf24] shadow-[0_2px_12px_rgba(245,158,11,0.25)] transition-all cursor-pointer active:scale-[0.98]"
                >
                  {editingFieldId ? (
                    <>
                      <Check size={18} strokeWidth={2.5} />
                      <span>Update Field</span>
                    </>
                  ) : (
                    <>
                      <Plus size={18} strokeWidth={2.5} />
                      <span>Add Field</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl text-xs font-semibold text-slate-700 dark:text-[#cbd5e1] bg-slate-100 dark:bg-[#121c2d] hover:bg-slate-200 dark:hover:bg-[#1a283e] border border-slate-200 dark:border-[#22334d] hover:border-slate-300 dark:hover:border-[#3b537a] transition-all cursor-pointer"
                >
                  <RotateCcw size={15} />
                  <span>Reset</span>
                </button>
              </div>
            </form>
          </section>

          {/* Right Column: Manage Casting Fields Table (lg:col-span-7) */}
          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#1e2f49] p-5 sm:p-6 shadow-xs" aria-labelledby="manage-heading">
            {/* Table Header & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-[#1b2b42]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl grid place-items-center bg-amber-50 dark:bg-[#f59e0b]/20 text-[#d97706] dark:text-[#f59e0b] border border-amber-200 dark:border-[#f59e0b]/40 shrink-0">
                  <ListFilter size={19} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 id="manage-heading" className="text-lg font-bold text-slate-900 dark:text-white m-0">
                      Manage Casting Fields
                    </h2>
                    {activeTab === 'Calculation Rules' && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-[#f59e0b]/20 text-amber-800 dark:text-[#fbbf24] border border-amber-300 dark:border-[#f59e0b]/40">
                        Calculated Fields ({filteredFields.length})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5 m-0">
                    {activeTab === 'Calculation Rules'
                      ? 'Showing calculated and formula-based attributes'
                      : 'View, edit and manage all custom fields'}
                  </p>
                </div>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-56">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748b]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fields..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#f8fafc] dark:bg-[#09111c] border border-slate-300 dark:border-[#22334d] text-slate-900 dark:text-white text-xs placeholder-slate-400 dark:placeholder-[#64748b] focus:outline-none focus:bg-white dark:focus:bg-[#09111c] focus:border-[#f59e0b] transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:text-[#64748b] dark:hover:text-white"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Fields Table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1a293f] bg-white dark:bg-[#0c1524] shadow-xs">
              <table className="w-full border-collapse text-left text-xs text-slate-700 dark:text-[#cbd5e1]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#1a293f] bg-[#f8fafc] dark:bg-[#09111c] text-slate-600 dark:text-[#94a3b8] font-semibold text-xs">
                    <th className="py-3 px-2 w-8 text-center" aria-label="Drag Handle"></th>
                    <th className="py-3 px-2 w-8 text-center">#</th>
                    <th className="py-3 px-3">Field Name</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Calculation</th>
                    <th className="py-3 px-3 text-center">Show on Scanner</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#162338]">
                  {filteredFields.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400 dark:text-[#64748b]">
                        No casting fields found matching &quot;{searchQuery}&quot;
                      </td>
                    </tr>
                  ) : (
                    filteredFields.map((field, idx) => {
                      const isEditing = editingFieldId === field.id;
                      return (
                        <tr
                          key={field.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, idx)}
                          onDragOver={(e) => handleDragOver(e, idx)}
                          onDrop={(e) => handleDrop(e, idx)}
                          className={`transition-colors hover:bg-slate-50 dark:hover:bg-[#121e33] ${
                            isEditing ? 'bg-amber-50/60 dark:bg-[#18263e] border-l-2 border-l-[#f59e0b]' : ''
                          }`}
                        >
                          {/* Drag Handle */}
                          <td className="py-3.5 px-2 text-center text-slate-400 dark:text-[#475569] hover:text-slate-600 dark:hover:text-[#94a3b8] cursor-grab active:cursor-grabbing">
                            <GripVertical size={14} className="inline" />
                          </td>

                          {/* Index # */}
                          <td className="py-3.5 px-2 text-center font-bold text-slate-400 dark:text-[#64748b]">
                            {field.order || idx + 1}
                          </td>

                          {/* Field Name */}
                          <td className="py-3.5 px-3">
                            <span className="font-semibold text-slate-900 dark:text-white text-xs block truncate max-w-[150px]">
                              {field.name}
                            </span>
                          </td>

                          {/* Field Type */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-[#cbd5e1]">
                              {renderTypeIcon(field.type)}
                              <span>{field.type}</span>
                            </div>
                          </td>

                          {/* Calculation */}
                          <td className="py-3.5 px-3">
                            {field.calculation ? (
                              <span
                                className="font-mono text-xs text-slate-800 dark:text-[#cbd5e1] block max-w-[160px] truncate"
                                title={field.calculation}
                              >
                                {field.calculation}
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-[#64748b]">-</span>
                            )}
                          </td>

                          {/* Show on Scanner Toggle */}
                          <td className="py-3.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleScanner(field.id)}
                              className={`relative inline-block w-9 h-5 rounded-full transition-colors cursor-pointer align-middle ${
                                field.showOnScanner ? 'bg-[#f59e0b]' : 'bg-slate-300 dark:bg-[#2a384e]'
                              }`}
                              title={field.showOnScanner ? 'Visible on scanner' : 'Hidden from scanner'}
                            >
                              <span
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform ${
                                  field.showOnScanner ? 'translate-x-4 bg-white' : 'translate-x-0 bg-white dark:bg-[#94a3b8]'
                                }`}
                              />
                            </button>
                          </td>

                          {/* Status Badge */}
                          <td className="py-3.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(field.id)}
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full cursor-pointer transition-transform hover:scale-105 ${
                                field.status === 'Active'
                                  ? 'bg-emerald-50 dark:bg-[#064e3b]/80 text-emerald-700 dark:text-[#4ade80] border border-emerald-200 dark:border-[#059669]/40'
                                  : 'bg-rose-50 dark:bg-[#451a1a]/80 text-rose-700 dark:text-[#f87171] border border-rose-200 dark:border-[#dc2626]/40'
                              }`}
                              title="Click to toggle status"
                            >
                              {field.status}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-3 text-center">
                            <div className="inline-flex items-center gap-1">
                              {/* Edit Button */}
                              <button
                                type="button"
                                onClick={() => handleEditField(field)}
                                className="p-1.5 rounded-lg text-slate-400 dark:text-[#94a3b8] hover:text-amber-600 dark:hover:text-[#f59e0b] hover:bg-slate-100 dark:hover:bg-[#1c2c47] transition-colors cursor-pointer"
                                title="Edit field"
                              >
                                <Pencil size={14} />
                              </button>

                              {/* Copy / Duplicate Button */}
                              <button
                                type="button"
                                onClick={() => handleDuplicateField(field)}
                                className="p-1.5 rounded-lg text-slate-400 dark:text-[#94a3b8] hover:text-sky-600 dark:hover:text-[#38bdf8] hover:bg-slate-100 dark:hover:bg-[#1c2c47] transition-colors cursor-pointer"
                                title="Duplicate field"
                              >
                                <Copy size={14} />
                              </button>

                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteField(field.id, field.name)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-[#3f1519] dark:hover:bg-[#521c21] text-rose-600 dark:text-[#f87171] border border-rose-200 dark:border-[#7f1d1d]/40 transition-colors cursor-pointer"
                                title="Delete field"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Tip Bar */}
            <div className="mt-4 flex items-center gap-2 p-3 rounded-xl bg-sky-50 dark:bg-[#0a1626] border border-sky-100 dark:border-[#1b304c] text-xs text-sky-800 dark:text-[#93c5fd]">
              <Info size={16} className="text-sky-600 dark:text-[#38bdf8] shrink-0" />
              <span>
                Tip: You can reorder fields by dragging the handle, and use calculations to automate your casting memo.
              </span>
            </div>
          </section>
        </main>
      )}

      {/* Help Guide Modal */}
      {isHelpGuideOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-[modalFadeIn_0.2s_ease-out]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111c2e] border border-slate-200 dark:border-[#223552] shadow-2xl p-6 overflow-hidden text-slate-900 dark:text-white">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1c2a42]">
              <div className="flex items-center gap-2.5">
                <HelpCircle size={22} className="text-[#d97706] dark:text-[#f59e0b]" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white m-0">Casting Master Guide</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpGuideOpen(false)}
                className="p-2 rounded-xl text-slate-400 dark:text-[#94a3b8] hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#162338] hover:bg-slate-200 dark:hover:bg-[#1f304d] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-700 dark:text-[#cbd5e1] max-h-[60vh] overflow-y-auto pr-2">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1320] border border-slate-200 dark:border-[#1a293d]">
                <h4 className="font-bold text-[#d97706] dark:text-[#f59e0b] mb-1">1. Custom Field Attributes</h4>
                <p className="m-0 leading-relaxed text-slate-600 dark:text-[#94a3b8]">
                  Define flexible fields for your casting memos such as karigar slips, batch lots, metal karatages, and customer references.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1320] border border-slate-200 dark:border-[#1a293d]">
                <h4 className="font-bold text-[#d97706] dark:text-[#f59e0b] mb-1">2. Dynamic Calculations ({'{field_name}'})</h4>
                <p className="m-0 leading-relaxed text-slate-600 dark:text-[#94a3b8]">
                  Automate calculations like Total Weight with {'{gold_weight} + {silver_weight}'}, or Loss percentage with {'((loss) / {total_weight}) * 100'}. Click <b>&quot;Insert Field&quot;</b> to insert tokens directly.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0a1320] border border-slate-200 dark:border-[#1a293d]">
                <h4 className="font-bold text-[#d97706] dark:text-[#f59e0b] mb-1">3. Memo Scanner Visibility</h4>
                <p className="m-0 leading-relaxed text-slate-600 dark:text-[#94a3b8]">
                  Toggle the <b>Show on Scanner</b> switch on any field to control whether the physical camera memo scanner extracts and displays this value.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setIsHelpGuideOpen(false)}
                className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-[#f59e0b] hover:bg-[#fbbf24] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
