import {
  Check,
  ChevronDown,
  Grid2X2,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";

const appModules = [
  ["dashboard", "Dashboard Access", "Access the main dashboard."],
  ["ownDashboard", "Own Dashboard", "View personal dashboard data."],
  [
    "allUserDashboard",
    "All User Dashboard",
    "View dashboard data for all users.",
  ],
  ["users", "Users", "View and manage team members."],
  ["leads", "Leads", "Manage and track leads."],
  ["interestedLeads", "Interested Leads", "View interested contacts."],
  ["sequences", "Sequences", "Create and manage sequences."],
  ["trackingReport", "Tracking Report", "View email tracking reports."],
  ["socialLinks", "Social Links", "Manage social media links."],
  ["businessLink", "Business Link", "Manage business links."],
  ["integrations", "Integrations", "Connect email services."],
  ["notifications", "Notifications", "View account notifications."],
  ["profile", "Own Profile", "View and edit own profile."],
  ["appRightsManagement", "Manage App Rights", "Manage visible modules."],
  [
    "accessRightsManagement",
    "Manage Access Rights",
    "Manage in-module actions.",
  ],
  ["allSequences", "All Sequences", "View all users' sequences."],
  ["allLeads", "All Leads", "View all users' leads."],
  ["allTrackingReport", "All Tracking Report", "View all user reports."],
  ["allInterestedLeads", "All Interested Leads", "View all interested leads."],
];

const appGroups = [
  ["Dashboard", ["dashboard"]],
  [
    "Master",
    [
      "socialLinks",
      "businessLink",
      "sequences",
      "trackingReport",
      "leads",
      "interestedLeads",
    ],
  ],
  [
    "Administrator",
    [
      "users",
      "allSequences",
      "allLeads",
      "allTrackingReport",
      "allInterestedLeads",
    ],
  ],
  ["Integration", ["integrations"]],
  ["Own Profile", ["profile"]],
];

const appGroupColumns = [
  appGroups.filter(([group]) =>
    ["Dashboard", "Master", "Integration"].includes(group),
  ),
  appGroups.filter(
    ([group]) => !["Dashboard", "Master", "Integration"].includes(group),
  ),
];
const administratorAppKeys = new Set(
  appGroups.find(([group]) => group === "Administrator")?.[1] || [],
);

const accessGroups = [
  [
    "Leads",
    [
      "createLead",
      "editLead",
      "deleteLead",
      "viewLeads",
      "viewLeadDetails",
      "importLeads",
      "exportLeads",
      "bulkDeleteLeads",
    ],
  ],
  [
    "Users",
    [
      "createEmployee",
      "editEmployee",
      "deleteEmployee",
      "activateDeactivateEmployee",
      "changeEmployeeRole",
      "manageEmployeeAppRights",
      "manageEmployeeAccessRights",
    ],
  ],
  [
    "Sequences",
    [
      "createSequence",
      "editSequence",
      "deleteSequence",
      "runSequence",
      "duplicateSequence",
      "schedulePauseSequence",
    ],
  ],
  ["Tracking Report", ["exportTrackingReport"]],
  [
    "Integrations",
    ["viewIntegrations", "connectIntegration", "disconnectIntegration"],
  ],
  [
    "Business Link",
    [
      "createBusinessLink",
      "editBusinessLink",
      "deleteBusinessLink",
      "updateBusinessSettings",
      "uploadBrandLogo",
    ],
  ],
  [
    "Business Types (Master → Link)",
    ["manageBusinessTypes"],
  ],
  [
    "Social Link",
    [
      "viewSocialLinks",
      "createSocialLink",
      "editSocialLink",
      "deleteSocialLink",
      "pushSocialLinksToUsers",
      "generateSocialLinkQr",
      "deleteSocialLinkQr",
    ],
  ],
  [
    "Interested Leads",
    ["editInterestedLead", "deleteInterestedLead", "exportInterestedLeads"],
  ],
  ["Notifications", ["markNotificationRead", "deleteNotification"]],
  ["Own Profile", ["viewOwnProfile", "editOwnProfile"]],
];

const accessGroupColumns = [
  accessGroups.filter(([group]) =>
    ["Leads", "Business Link", "Tracking Report", "Users"].includes(group),
  ),
  accessGroups.filter(
    ([group]) =>
      !["Leads", "Business Link", "Tracking Report", "Users"].includes(group),
  ),
];

const label = (key) =>
  ({
    createLead: "Create",
    editLead: "Edit",
    deleteLead: "Delete",
    viewLeads: "View Leads",
    importLeads: "Import Excel",
    exportLeads: "Export Excel",
    viewLeadDetails: "View Lead Details",
    bulkDeleteLeads: "Bulk Delete",
    createBusinessLink: "Create",
    editBusinessLink: "Edit",
    deleteBusinessLink: "Delete",
    updateBusinessSettings: "Update Business Settings",
    uploadBrandLogo: "Upload / Change Brand Logo",
    manageBusinessTypes: "Add / Edit / Delete Business Types",
    exportTrackingReport: "Export Report / CSV",
    createEmployee: "Add User",
    editEmployee: "Edit User",
    deleteEmployee: "Delete User",
    activateDeactivateEmployee: "Activate / Deactivate User",
    changeEmployeeRole: "Change Employee Role",
    viewUserDetails: "View Profile",
    manageEmployeeAppRights: "Manage Application Rights",
    manageEmployeeAccessRights: "Manage Access Rights",
    createSocialLink: "Create",
    editSocialLink: "Edit",
    deleteSocialLink: "Delete",
    pushSocialLinksToUsers: "Push social links to users",
    generateSocialLinkQr: "Generate QR Code",
    deleteSocialLinkQr: "Delete QR Code",
    createSequence: "Create",
    editSequence: "Edit",
    deleteSequence: "Delete",
    runSequence: "Run Sequence",
    duplicateSequence: "Duplicate Sequence",
    schedulePauseSequence: "Schedule / Pause Sequence",
    connectIntegration: "Connect",
    disconnectIntegration: "Disconnect",
    editInterestedLead: "Edit",
    deleteInterestedLead: "Delete",
    exportInterestedLeads: "Export",
    markNotificationRead: "Mark as Read",
    deleteNotification: "Delete Notification",
    viewOwnProfile: "View Own Profile",
    editOwnProfile: "Edit Own Profile",
  })[key] ||
  key.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase());

export function UserRightsModal({
  user,
  mode,
  saving,
  viewer,
  readOnly: forceReadOnly = false,
  onClose,
  onSave,
}) {
  const sourceRights =
    mode === "app" ? user?.appRights ?? {} : user?.accessRights ?? {};
  const [rights, setRights] = useState(() => ({ ...sourceRights }));
  const [query, setQuery] = useState("");
  const [openGroup, setOpenGroup] = useState(accessGroups[0][0]);
  const [collapsedAppGroups, setCollapsedAppGroups] = useState({});
  const app = mode === "app";
  const entries = app
    ? appModules
    : accessGroups.flatMap(([, keys]) =>
        keys.map((key) => [key, label(key), ""]),
      );
  const viewerRole = String(viewer?.role || "").toLowerCase();
  const viewerIsPrimaryAdministrator = viewer?.isPrimaryAdministrator === true;
  const ownAccount =
    String(viewer?.id || "") === String(user?.id || user?._id || "");
  const readOnly = forceReadOnly ||
    (ownAccount && !viewerIsPrimaryAdministrator) ||
    (app && viewerRole === "hr") ||
    (!app &&
      viewerRole === "hr" &&
      String(user?.role || "").toLowerCase() !== "employee");
  const visible = useMemo(
    () =>
      entries.filter(([, title]) =>
        title.toLowerCase().includes(query.toLowerCase()),
      ),
    [entries, query],
  );
  const selectedCount = entries.filter(([key]) => rights[key]).length;
  const lockedAdministratorApps =
    app && user?.isPrimaryAdministrator === true;
  const toggle = (key) => {
    if (!readOnly && !(lockedAdministratorApps && administratorAppKeys.has(key)))
      setRights((current) => ({ ...current, [key]: !current[key] }));
  };
  const selectAll = (value) => {
    if (!readOnly)
      setRights(
        Object.fromEntries(
          entries.map(([key]) => [
            key,
            lockedAdministratorApps && administratorAppKeys.has(key)
              ? true
              : value,
          ]),
        ),
      );
  };
  const setAllAppGroups = (collapsed) =>
    setCollapsedAppGroups(
      Object.fromEntries(appGroups.map(([group]) => [group, collapsed])),
    );
  if (!user) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] grid place-items-center p-4 max-[640px]:p-2.5 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px] animate-[modalFadeIn_0.16s_ease-out]"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="w-[min(960px,100%)] max-h-[92vh] flex flex-col overflow-hidden rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-[0_28px_70px_rgba(12,30,62,0.28)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.6)] animate-[modalScaleUp_0.18s_cubic-bezier(0.16,1,0.3,1)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rights-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-3.5 max-[640px]:flex-wrap px-6 py-5 max-[640px]:px-4 max-[640px]:py-4 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[linear-gradient(120deg,#f8fbff,#f1f5ff)] dark:bg-[linear-gradient(120deg,#12263a,#0f2030)]">
          <i className="grid place-items-center shrink-0 w-12 h-12 rounded-[14px] bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.25)]">
            {app ? <Grid2X2 size={24} /> : <ShieldCheck size={24} />}
          </i>
          <span className="min-w-0 flex-1">
            <h2 id="rights-title" className="m-0 text-lg font-extrabold tracking-[-0.3px] text-[#102a56] dark:text-white">
              {app ? "Application Rights" : "Access Rights"}
            </h2>
            <strong className="block text-xs font-bold text-[#2563eb] dark:text-blue-400">{user.name}</strong>
            <small className="block text-xs text-[#6b80a3] dark:text-slate-400">
              {app
                ? "Choose which modules this person can see and access."
                : "Choose which actions this person can perform."}
            </small>
          </span>
          <b className="px-3.5 py-2 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-center shrink-0">
            <strong className="block text-sm font-extrabold text-[#102a56] dark:text-white">
              {selectedCount} / {entries.length}
            </strong>
            <small className="block text-[10px] font-semibold text-[#6b80a3] dark:text-slate-400">
              {app ? "Modules Selected" : "Rights Selected"}
            </small>
          </b>
          <button
            type="button"
            className="grid place-items-center w-9 h-9 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors shrink-0"
            onClick={onClose}
            aria-label="Close rights editor"
          >
            <X size={20} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-6 max-[640px]:p-4 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2.5 flex-1 min-w-[220px] h-11 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
              <Search size={18} />
              <input
                className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  app ? "Search modules..." : "Search permissions..."
                }
              />
            </label>
            {app ? (
              <>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors"
                  onClick={() => setAllAppGroups(false)}
                >
                  <Check size={16} /> Expand All
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                  onClick={() => setAllAppGroups(true)}
                >
                  Collapse All
                </button>
              </>
            ) : !readOnly ? (
              <>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors"
                  onClick={() => selectAll(true)}
                >
                  <Check size={16} /> Select All
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer hover:bg-rose-100 dark:hover:bg-rose-500/25 transition-colors"
                  onClick={() => selectAll(false)}
                >
                  Deselect All
                </button>
              </>
            ) : null}
          </div>
          {app ? (
            <div className="grid grid-cols-2 max-[760px]:grid-cols-1 gap-4 items-start">
              {appGroupColumns.map((column, columnIndex) => (
                <div className="space-y-4" key={columnIndex}>
                  {column.map(([group, keys]) => {
                    const modules = keys
                      .map((key) =>
                        appModules.find(([moduleKey]) => moduleKey === key),
                      )
                      .filter(Boolean)
                      .filter(([, title]) =>
                        title.toLowerCase().includes(query.toLowerCase()),
                      );
                    if (!modules.length) return null;
                    const collapsed = collapsedAppGroups[group] && !query;
                    const groupSelected = modules.every(([key]) => rights[key]);
                    const groupLocked =
                      lockedAdministratorApps && group === "Administrator";
                    return (
                      <section
                        className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]"
                        key={group}
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          className="flex items-center gap-3 px-4 py-3.5 bg-white dark:bg-[#132940] border-b border-[#edf2f8] dark:border-[#1e354b] cursor-pointer select-none"
                          onClick={(event) => {
                            if (event.target.closest("input")) return;
                            setCollapsedAppGroups((current) => ({
                              ...current,
                              [group]: !collapsed,
                            }));
                          }}
                        >
                          <input
                            className="w-4 h-4 accent-[#2563eb] cursor-pointer shrink-0"
                            type="checkbox"
                            checked={groupSelected}
                            disabled={readOnly || groupLocked}
                            onChange={(event) =>
                              !groupLocked && setRights((current) => ({
                                ...current,
                                ...Object.fromEntries(
                                  modules.map(([key]) => [
                                    key,
                                    event.target.checked,
                                  ]),
                                ),
                              }))
                            }
                          />
                          <i className="grid place-items-center w-9 h-9 rounded-xl bg-[#eef4ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-blue-400 shrink-0">
                            <Grid2X2 size={18} />
                          </i>
                          <span className="min-w-0 flex-1">
                            <strong className="block text-[13px] font-bold text-[#102a56] dark:text-slate-100">{group}</strong>
                            <small className="block text-[11px] text-[#7285a5] dark:text-slate-400">{modules.length} modules available</small>
                          </span>
                          <ChevronDown
                            className={`shrink-0 text-[#6b80a3] dark:text-slate-400 transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`}
                            size={18}
                          />
                        </div>
                        {!collapsed && (
                          <div className="p-3 space-y-2">
                            {modules.map(([key, title, description]) => (
                              <label
                                key={key}
                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                                  rights[key]
                                    ? "border-[#bfd6fb] dark:border-blue-500/40 bg-[#eff6ff] dark:bg-blue-500/15"
                                    : "border-[#e5edf7] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] hover:border-[#cbdcf3] dark:hover:border-[#2e4e6e]"
                                }`}
                              >
                                <input
                                  className="w-4 h-4 accent-[#2563eb] cursor-pointer shrink-0"
                                  type="checkbox"
                                  checked={Boolean(rights[key])}
                                  disabled={
                                    readOnly ||
                                    (lockedAdministratorApps &&
                                      administratorAppKeys.has(key))
                                  }
                                  onChange={() => toggle(key)}
                                />
                                <i className={`grid place-items-center w-8 h-8 rounded-lg shrink-0 ${rights[key] ? "bg-[#dbeafe] dark:bg-blue-500/25 text-[#2563eb] dark:text-blue-300" : "bg-[#f1f5fe] dark:bg-[#132940] text-[#5e7da9] dark:text-slate-400"}`}>
                                  <Grid2X2 size={16} />
                                </i>
                                <span className="min-w-0 flex-1">
                                  <strong className="block text-xs font-bold text-[#102a56] dark:text-slate-100">{title}</strong>
                                  <small className="block text-[11px] text-[#7285a5] dark:text-slate-400">{description}</small>
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 max-[760px]:grid-cols-1 gap-4 items-start">
              {accessGroupColumns.map((column, columnIndex) => (
                <div className="space-y-3" key={columnIndex}>
                  {column.map(([group, keys]) => {
                    const permitted = keys.filter((key) =>
                      label(key).toLowerCase().includes(query.toLowerCase()),
                    );
                    if (!permitted.length) return null;
                    const expanded = openGroup === group;
                    return (
                      <section
                        className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]"
                        key={group}
                      >
                        <button
                          type="button"
                          className="w-full flex items-center gap-3 px-4 py-3.5 border-0 bg-white dark:bg-[#132940] text-left cursor-pointer"
                          onClick={() => setOpenGroup(expanded ? "" : group)}
                        >
                          <i className="grid place-items-center w-9 h-9 rounded-xl bg-[#eef4ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-blue-400 shrink-0">
                            <ShieldCheck size={18} />
                          </i>
                          <span className="min-w-0 flex-1">
                            <strong className="block text-[13px] font-bold text-[#102a56] dark:text-slate-100">{group}</strong>
                            <small className="block text-[11px] text-[#7285a5] dark:text-slate-400">
                              {permitted.length} available permissions
                            </small>
                          </span>
                          <ChevronDown
                            size={18}
                            className={`shrink-0 text-[#6b80a3] dark:text-slate-400 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                          />
                        </button>
                        {expanded && (
                          <div className="p-3 pt-2 border-t border-[#edf2f8] dark:border-[#1e354b] space-y-1.5">
                            {permitted.map((key) => (
                              <label
                                key={key}
                                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer text-xs font-semibold transition-colors ${
                                  rights[key]
                                    ? "border-[#bfd6fb] dark:border-blue-500/40 bg-[#eff6ff] dark:bg-blue-500/15 text-[#17469e] dark:text-blue-200"
                                    : "border-[#e5edf7] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] text-[#1b365d] dark:text-slate-200 hover:border-[#cbdcf3]"
                                }`}
                              >
                                <input
                                  className="w-4 h-4 accent-[#2563eb] cursor-pointer shrink-0"
                                  type="checkbox"
                                  checked={Boolean(rights[key])}
                                  disabled={readOnly}
                                  onChange={() => toggle(key)}
                                />
                                <span>{label(key)}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          <aside className="flex items-start gap-3 p-4 rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-[#f5f8fe] dark:bg-[#132940] text-[#2563eb] dark:text-blue-400">
            <ShieldCheck size={20} className="shrink-0 mt-0.5" />
            <span>
              <strong className="block text-xs font-bold text-[#102a56] dark:text-slate-100">
                {readOnly ? "View only — you do not have permission to edit these rights." : app
                  ? "Application Rights control visibility"
                  : "Access Rights control actions"}
              </strong>
              <small className="block mt-0.5 text-[11px] text-[#6b80a3] dark:text-slate-400">
                {app
                  ? "Use access rights to decide actions within each allowed module."
                  : "Page and sidebar visibility is managed through Application Rights."}
              </small>
            </span>
          </aside>
        </div>
        <footer className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
          <button
            type="button"
            className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors"
            onClick={onClose}
          >
            Cancel
          </button>
          {!readOnly && (
            <button
              type="button"
              className="h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-[0_6px_16px_rgba(37,99,235,0.25)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
              disabled={saving}
              onClick={() =>
                onSave(app ? { appRights: rights } : { accessRights: rights })
              }
            >
              {saving ? "Saving..." : "Save Rights"}
            </button>
          )}
        </footer>
      </section>
    </div>,
    document.body,
  );
}
