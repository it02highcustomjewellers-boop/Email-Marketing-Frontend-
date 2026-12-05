import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  MoreHorizontal,
  Pencil,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useClickOutside } from "../../../hooks/useClickOutside";
import { useAutoRefresh } from "../../../hooks/useAutoRefresh";
import { usersApi } from "../../../api/users.api";
import { authApi } from "../../../api/auth.api";
import { AuthContext } from "../../../context/AuthContext";
import { usePermissions } from "../../../hooks/usePermissions";
import { useToast } from "../../../context/ToastContext";
import { UserRightsModal } from "./UserRightsModal";
import { EditMemberModal } from "./EditMemberModal";
import { ViewProfileModal } from "./ViewProfileModal";
import { FilterPicker } from "../../../components/UserFilter/FilterPicker";

const AVATAR_TONES = {
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  rose: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  sand: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  peach: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  slate: "bg-slate-200 text-slate-700 dark:bg-slate-700/50 dark:text-slate-200",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
};

const ROLE_BADGE_TONES = {
  administrator: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30",
  admin: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30",
  "sub-admin": "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
  hr: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
  employee: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/40 dark:text-slate-300 dark:border-slate-600",
};

const actionItems = [
  { label: "View profile", detail: "See member information", icon: Eye },
  { label: "Edit member", detail: "Update personal details", icon: Pencil },
  {
    label: "Application rights",
    detail: "Manage visible modules",
    icon: Filter,
    featured: true,
  },
  {
    label: "Access rights",
    detail: "Manage actions and scope",
    icon: ShieldCheck,
  },
];
const users = [
  [
    "USR-001",
    "John Carter",
    "john.carter@highcustom.com",
    "Administrator",
    19,
    26,
    true,
    "JC",
    "blue",
    "Sales",
  ],
  [
    "USR-002",
    "Sarah Mitchell",
    "sarah.mitchell@highcustom.com",
    "Sub Admin",
    12,
    18,
    true,
    "SM",
    "rose",
    "Marketing",
  ],
  [
    "USR-003",
    "Michael Tan",
    "michael.tan@highcustom.com",
    "Employee",
    9,
    14,
    true,
    "MT",
    "sand",
    "Sales",
  ],
  [
    "USR-004",
    "Emma Wilson",
    "emma.wilson@highcustom.com",
    "Employee",
    6,
    8,
    false,
    "EW",
    "peach",
    "Operations",
  ],
  [
    "USR-005",
    "Daniel Brooks",
    "daniel.brooks@highcustom.com",
    "Sub Admin",
    15,
    22,
    true,
    "DB",
    "slate",
    "Marketing",
  ],
  [
    "USR-006",
    "Olivia Chen",
    "olivia.chen@highcustom.com",
    "Employee",
    7,
    26,
    true,
    "OC",
    "violet",
    "Operations",
  ],
].map(
  ([
    code,
    name,
    email,
    role,
    modules,
    rights,
    active,
    initials,
    tone,
    application,
  ]) => ({
    code,
    name,
    email,
    role,
    modules,
    rights,
    active,
    initials,
    tone,
    application,
  }),
);

const displayRole = (role) => (role === "Admin" ? "Administrator" : role);

const profileUrl = (path) => {
  if (!path || path.startsWith("data:") || /^https?:\/\//.test(path)) return path || "";
  const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/api\/?$/, "");
  return `${apiBase}/${path.replace(/^\//, "")}`;
};

function UserAvatar({ user }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = imageFailed ? "" : profileUrl(user.profileImage);
  const tone = AVATAR_TONES[user.tone] || AVATAR_TONES.blue;
  return (
    <i className={`grid place-items-center shrink-0 w-10 h-10 rounded-full overflow-hidden text-xs not-italic font-extrabold ${tone}`}>
      {image ? <img src={image} alt="" className="w-full h-full object-cover" onError={() => setImageFailed(true)} /> : user.initials}
    </i>
  );
}

export function UsersPage() {
  const { updateUser } = useContext(AuthContext);
  const { showToast } = useToast();
  const { can } = usePermissions() || { can: () => false };
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All Roles");
  const [status, setStatus] = useState("All Statuses");
  const [application, setApplication] = useState("All Applications");
  const [userList, setUserList] = useState([]);
  const [roles, setRoles] = useState(["All Roles"]);
  const [viewer, setViewer] = useState({
    id: "",
    role: "",
    isPrimaryAdministrator: false,
  });
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openMenu, setOpenMenu] = useState(null);
  const [rightsEditor, setRightsEditor] = useState(null);
  const [savingRights, setSavingRights] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [addingMember, setAddingMember] = useState(false);
  const [viewingProfile, setViewingProfile] = useState(null);
  const [savingMember, setSavingMember] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const actionMenuRef = useRef(null);
  useAutoRefresh(() => setRefreshKey((value) => value + 1));
  useEffect(() => {
    usersApi
      .list()
      .then((response) => {
        const tones = ["blue", "rose", "sand", "peach", "slate", "violet"];
        setRoles(
          ["All Roles", ...(response.roles || []).map(displayRole)].filter(
            (item, index, list) => list.indexOf(item) === index,
          ),
        );
        setViewer({
          id: response.currentUserId || response.currentUser?._id || "",
          role: response.currentUserRole || response.currentUser?.role || "",
          isPrimaryAdministrator:
            response.currentUserIsPrimaryAdministrator === true,
        });
        setUserList(
          (response.data || []).map((item, index) => {
            const name =
              `${item.firstName || ""} ${item.lastName || ""}`.trim() ||
              item.email;
            return {
              ...item,
              id: item._id,
              code: item.employerCode,
              name,
              email: item.email,
              role: displayRole(item.role),
              modules: Object.values(item.appRights || {}).filter(Boolean)
                .length,
              rights: Object.values(item.accessRights || {}).filter(Boolean)
                .length,
              active: item.isActive,
              initials: name
                .split(/\s+/)
                .map((part) => part[0])
                .slice(0, 2)
                .join("")
                .toUpperCase(),
              tone: tones[index % tones.length],
              application: "—",
            };
          }),
        );
        setError("");
      })
      .catch((requestError) =>
        setError(requestError.message || "Unable to load users."),
      );
  }, [refreshKey]);
  useClickOutside(actionMenuRef, () => setOpenMenu(null), Boolean(openMenu));
  const visible = useMemo(
    () =>
      userList.filter(
        (user) =>
          `${user.name} ${user.email} ${user.code}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (role === "All Roles" || user.role === role) &&
          (status === "All Statuses" ||
            (status === "Active" ? user.active : !user.active)) &&
          (application === "All Applications" ||
            user.application === application),
      ),
    [application, query, role, status, userList],
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageUsers = visible.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const start = visible.length ? (currentPage - 1) * pageSize + 1 : 0;
  const end = Math.min(currentPage * pageSize, visible.length);
  const filterCount =
    Number(Boolean(query)) +
    Number(role !== "All Roles") +
    Number(status !== "All Statuses") +
    Number(application !== "All Applications");
  const reset = () => {
    setQuery("");
    setRole("All Roles");
    setStatus("All Statuses");
    setApplication("All Applications");
    setOpenMenu(null);
    setPage(1);
  };
  const toggleStatus = async (user) => {
    try {
      await usersApi.update(user.id, { isActive: !user.active });
      setUserList((current) =>
        current.map((item) =>
          item.id === user.id ? { ...item, active: !item.active } : item,
        ),
      );
      showToast(`User ${user.active ? "deactivated" : "activated"} successfully.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to update user status.");
    }
  };
  const deleteUser = async (user) => {
    if (!window.confirm(`Delete ${user.name}?`)) return;
    try {
      await usersApi.remove(user.id);
      setUserList((current) => current.filter((item) => item.id !== user.id));
      setOpenMenu(null);
      showToast("User deleted successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to delete user.");
    }
  };
  const saveRights = async (payload) => {
    if (!rightsEditor) return;
    setSavingRights(true);
    try {
      await usersApi.update(rightsEditor.user.id, payload);
      const key = rightsEditor.mode === "app" ? "appRights" : "accessRights";
      setUserList((current) =>
        current.map((item) =>
          item.id === rightsEditor.user.id
            ? {
                ...item,
                [key]: payload[key],
                modules: Object.values(
                  key === "appRights" ? payload[key] : item.appRights || {},
                ).filter(Boolean).length,
                rights: Object.values(
                  key === "accessRights"
                    ? payload[key]
                    : item.accessRights || {},
                ).filter(Boolean).length,
              }
            : item,
        ),
      );
      if (
        String(viewer?.id) === String(rightsEditor.user.id) &&
        typeof updateUser === "function"
      ) {
        // Permission defaults and administrator rules are resolved by the
        // server. Re-fetch them immediately so navigation uses the same
        // rights that a browser refresh would use.
        const profile = await authApi.me();
        updateUser(profile.user);
      }
      setRightsEditor(null);
      showToast(`${rightsEditor.mode === "app" ? "Application" : "Access"} rights saved successfully.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to save rights.");
    } finally {
      setSavingRights(false);
    }
  };
  const saveMember = async (payload) => {
    if (!editingMember) return;
    setSavingMember(true);
    try {
      const submitted = Object.fromEntries(
        [...payload.entries()].filter(([, value]) => typeof value === "string"),
      );
      const result = await usersApi.update(editingMember.id, payload);
      const updated = result?.data || submitted;
      setUserList((current) =>
        current.map((item) => {
          if (item.id !== editingMember.id) return item;
          const firstName = updated.firstName ?? submitted.firstName;
          const lastName = updated.lastName ?? submitted.lastName;
          const name = `${firstName} ${lastName}`.trim();
          return {
            ...item,
            ...updated,
            ...submitted,
            name,
            code: updated.employerCode ?? submitted.employerCode,
            initials: `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase(),
            modules: Object.values(updated.appRights || item.appRights || {})
              .filter(Boolean).length,
            rights: Object.values(
              updated.accessRights || item.accessRights || {},
            ).filter(Boolean).length,
          };
        }),
      );
      if (
        String(viewer?.id) === String(editingMember.id) &&
        typeof updateUser === "function"
      ) {
        updateUser(updated);
      }
      setEditingMember(null);
      showToast("Member updated successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to update member.");
    } finally {
      setSavingMember(false);
    }
  };
  const saveNewMember = async (payload) => {
    setSavingMember(true);
    try {
      await usersApi.create(payload);
      setAddingMember(false);
      setRefreshKey((value) => value + 1);
      showToast("User created successfully.");
    } catch (requestError) {
      setError(requestError.message || "Unable to create user.");
    } finally {
      setSavingMember(false);
    }
  };
  const isPrimaryAdministrator = viewer.isPrimaryAdministrator === true;
  const isOwnAccount = (user) => String(user.id) === String(viewer.id);
  // Keep actionable UI in lockstep with the backend's management hierarchy:
  // Administrator can manage all accounts; HR can manage Employees only.
  // Everyone else must never be offered an edit/upload action that the API
  // will reject.
  const canManageMember = (user) =>
    isPrimaryAdministrator ||
    viewer.role === "Administrator" ||
    (viewer.role === "HR" && user.role === "Employee");
  const canEditMember = (user) =>
    can("editEmployee") && canManageMember(user);
  const canChangeMemberStatus = (user) =>
    user.role !== "Administrator" && can("activateDeactivateEmployee") && canManageMember(user);
  const canManageAppRightsFor = (user) =>
    (!isOwnAccount(user) || isPrimaryAdministrator) &&
    canManageMember(user) &&
    (can("manageEmployeeAppRights") ||
      (isPrimaryAdministrator && isOwnAccount(user)));
  const canManageAccessRightsFor = (user) =>
    (!isOwnAccount(user) || isPrimaryAdministrator) &&
    canManageMember(user) &&
    (can("manageEmployeeAccessRights") ||
      (isPrimaryAdministrator && isOwnAccount(user)));
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      <header className="flex items-center justify-between gap-4 max-[640px]:flex-col max-[640px]:items-start mb-6">
        <div>
          <h1 className="m-0 text-[28px] font-extrabold tracking-[-0.6px] text-[#0d1f42] dark:text-white">
            Users Management
          </h1>
          <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">
            Manage users, roles and permissions.
          </p>
        </div>
        {can("createEmployee") &&
          (isPrimaryAdministrator || viewer.role === "Administrator") && (
            <button
              className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-[13px] font-bold cursor-pointer shadow-[0_8px_20px_rgba(37,99,235,0.22)] hover:brightness-105 active:scale-[0.98] transition-all"
              type="button"
              onClick={() => setAddingMember(true)}
            >
              <UserPlus size={19} /> Add User
            </button>
          )}
      </header>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <label className="flex items-center gap-2.5 flex-1 min-w-[240px] h-[62px] px-4 rounded-[14px] border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 shadow-[0_7px_18px_rgba(24,59,112,0.045)] focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15">
          <UserRound size={20} />
          <input
            className="w-full min-w-0 border-0 outline-none bg-transparent text-[13px] text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0]"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search users by name, code or email..."
          />
        </label>
        <FilterPicker label="Role" icon={UserRound} value={role} options={roles}
          onChange={(value) => {
            setRole(value);
            setPage(1);
          }}
        />
        <FilterPicker label="Status" icon={Check} value={status} options={["All Statuses", "Active", "Inactive"]}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        <FilterPicker label="Application" icon={Filter} value={application} options={["All Applications", "Sales", "Marketing", "Operations"]}
          onChange={(value) => {
            setApplication(value);
            setPage(1);
          }}
        />
        <button
          className="inline-flex items-center gap-2 h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f4f8ff] dark:hover:bg-[#132940] transition-colors"
          type="button"
        >
          <Filter size={18} />
          {filterCount > 0 && (
            <b className="grid place-items-center min-w-5 h-5 px-1 rounded-full bg-[#2563eb] text-white text-[10px]">
              {filterCount}
            </b>
          )}
          Filters
          {filterCount ? ` (${filterCount})` : ""}
        </button>
        <button
          className="h-11 px-4 rounded-xl border border-[#dce7f7] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 text-xs font-bold cursor-pointer hover:text-[#102a56] hover:bg-[#f4f8ff] dark:hover:bg-[#193552] transition-colors"
          onClick={reset}
        >
          Reset
        </button>
      </div>
      {error && (
        <p className="mb-4 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-medium">
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030] shadow-[0_8px_24px_rgba(20,51,91,0.06)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase tracking-[0.6px]">
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">#</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">User Code</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Name</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Role</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Application Rights</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap">Access Rights</th>
                <th className="py-3.5 px-4 font-bold whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">
              {pageUsers.map((user, index) => {
                const roleKey = user.role.toLowerCase().replace(/\s+/g, "-");
                const roleTone = ROLE_BADGE_TONES[roleKey] || ROLE_BADGE_TONES.employee;
                return (
                  <tr key={user.id} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70 transition-colors">
                    <td className="py-3.5 px-4 text-[#6d82a3] dark:text-slate-400 whitespace-nowrap">{start + index}</td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#31527f] dark:text-slate-300 whitespace-nowrap">{user.code}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <UserAvatar user={user} />
                        <span className="min-w-0">
                          <strong className="block text-[13px] font-bold text-[#102a56] dark:text-slate-100">{user.name}</strong>
                          <small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">{user.email}</small>
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-1 rounded-full border text-[11px] font-bold ${roleTone}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        {canChangeMemberStatus(user) && (
                          <button
                            onClick={() => toggleStatus(user)}
                            className={`relative w-10 h-5 rounded-full border-0 cursor-pointer transition-colors ${
                              user.active ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                            }`}
                            aria-label={`${user.name} status`}
                          >
                            <i
                              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                user.active ? "translate-x-5" : "translate-x-0"
                              }`}
                            />
                          </button>
                        )}
                        <span
                          className={`text-xs font-bold ${
                            user.active
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {user.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-full border border-[#d6e4ff] dark:border-blue-500/30 bg-[#eef4ff] dark:bg-blue-500/20 text-[#2255a4] dark:text-blue-300 text-[11px] font-bold cursor-pointer hover:bg-[#e0ecff] dark:hover:bg-blue-500/30 transition-colors"
                        onClick={() => setRightsEditor({ user, mode: "app" })}
                      >
                        {user.modules} modules
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-[11px] font-bold cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-500/30 transition-colors"
                        onClick={() => setRightsEditor({ user, mode: "access" })}
                      >
                        {user.rights} rights
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="relative inline-block" ref={openMenu === user.id ? actionMenuRef : null}>
                        <button
                          className="grid place-items-center w-9 h-9 rounded-xl border border-transparent hover:border-[#dce6f5] dark:hover:border-[#243d54] bg-transparent hover:bg-[#f1f5fe] dark:hover:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer transition-colors"
                          onClick={() =>
                            setOpenMenu(openMenu === user.id ? null : user.id)
                          }
                          aria-label={`Actions for ${user.name}`}
                        >
                          <MoreHorizontal size={20} />
                        </button>
                        {openMenu === user.id && (
                          <aside className="absolute right-0 top-[calc(100%+6px)] z-50 w-[265px] overflow-hidden rounded-2xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] shadow-[0_18px_45px_rgba(15,36,74,0.18)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.55)] text-left animate-[universalDropdownPopDown_0.16s_ease-out]">
                            <header className="flex items-center gap-3 p-3.5 border-b border-[#edf2f8] dark:border-[#1e354b] bg-[#f8fbff] dark:bg-[#132940]">
                              <UserAvatar user={user} />
                              <span className="min-w-0">
                                <strong className="block text-xs font-bold text-[#102a56] dark:text-slate-100 truncate">{user.name}</strong>
                                <em className="block text-[10px] not-italic font-semibold text-[#6d82a3] dark:text-slate-400">{user.role}</em>
                              </span>
                            </header>
                            <p className="px-3.5 pt-3 pb-1 m-0 text-[10px] font-extrabold tracking-[0.8px] text-[#8ba1c0] dark:text-slate-500">
                              EMPLOYEE ACTIONS
                            </p>
                            <div className="p-2 space-y-1">
                              {actionItems
                                .filter(
                                  ({ label }) =>
                                    (label === "View profile" &&
                                      can("viewUserDetails")) ||
                                    (label === "Edit member" &&
                                      canEditMember(user)) ||
                                    (label === "Application rights" &&
                                      canManageAppRightsFor(user)) ||
                                    (label === "Access rights" &&
                                      canManageAccessRightsFor(user)),
                                )
                                .map(({ label, detail, icon: Icon, featured }) => (
                                  <button
                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border-0 text-left cursor-pointer transition-colors ${
                                      featured
                                        ? "bg-[#eff6ff] dark:bg-blue-500/15 text-[#1d4ed8] dark:text-blue-300 hover:bg-[#e0edff] dark:hover:bg-blue-500/25"
                                        : "bg-transparent text-[#17355f] dark:text-slate-200 hover:bg-[#f4f8ff] dark:hover:bg-[#132940]"
                                    }`}
                                    key={label}
                                    type="button"
                                    onClick={() => {
                                      if (label === "Application rights")
                                        setRightsEditor({ user, mode: "app" });
                                      if (label === "Access rights")
                                        setRightsEditor({ user, mode: "access" });
                                      if (label === "Edit member")
                                        setEditingMember(user);
                                      if (label === "View profile")
                                        setViewingProfile(user);
                                      setOpenMenu(null);
                                    }}
                                  >
                                    <Icon size={18} className="shrink-0" />
                                    <span className="min-w-0">
                                      <strong className="block text-xs font-bold">{label}</strong>
                                      <small className="block text-[10px] opacity-75">{detail}</small>
                                    </span>
                                  </button>
                                ))}
                            </div>
                            {isPrimaryAdministrator &&
                              can("deleteEmployee") &&
                              user.role !== "Administrator" &&
                              canManageMember(user) && (
                              <div className="p-2 pt-1 border-t border-[#edf2f8] dark:border-[#1e354b]">
                                <button
                                  className="w-full flex items-center gap-3 p-2.5 rounded-xl border-0 bg-transparent text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 text-left cursor-pointer transition-colors"
                                  onClick={() => deleteUser(user)}
                                >
                                  <Trash2 size={18} className="shrink-0" />
                                  <span className="min-w-0">
                                    <strong className="block text-xs font-bold">Delete employee</strong>
                                    <small className="block text-[10px] opacity-80">Permanently remove this employee</small>
                                  </span>
                                </button>
                              </div>
                            )}
                          </aside>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-wrap px-5 py-3.5 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929] text-xs text-[#6d82a3] dark:text-slate-400">
          <span>
            Showing {start} - {end} of {visible.length} employees
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: pageCount }, (_, index) => (
              <button
                type="button"
                key={index + 1}
                className={`min-w-8 h-8 px-2.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                  currentPage === index + 1
                    ? "border-transparent bg-[#2563eb] text-white"
                    : "border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 hover:bg-[#f1f5fe] dark:hover:bg-[#193552]"
                }`}
                onClick={() => setPage(index + 1)}
              >
                {index + 1}
              </button>
            ))}
            <button
              type="button"
              className="grid place-items-center w-8 h-8 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 cursor-pointer disabled:opacity-45 disabled:cursor-default"
              onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
              disabled={currentPage === pageCount}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
            <select
              className="h-8 px-2.5 rounded-lg border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-semibold outline-none"
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              <option value="10">10 / page</option>
              <option value="25">25 / page</option>
            </select>
          </div>
        </footer>
      </div>
      <UserRightsModal
        key={
          rightsEditor
            ? `${rightsEditor.user.id}-${rightsEditor.mode}`
            : "closed"
        }
        user={rightsEditor?.user}
        mode={rightsEditor?.mode}
        saving={savingRights}
        viewer={viewer}
        readOnly={!rightsEditor || (rightsEditor.mode === 'app' ? !canManageAppRightsFor(rightsEditor.user) : !canManageAccessRightsFor(rightsEditor.user))}
        onClose={() => setRightsEditor(null)}
        onSave={saveRights}
      />
      <EditMemberModal
        user={addingMember ? null : editingMember}
        roles={roles}
        saving={savingMember}
        creating={addingMember}
        canChangeRole={
          addingMember ||
          (Boolean(editingMember) &&
            can("changeEmployeeRole") &&
            canManageMember(editingMember))
        }
        onClose={() => {
          setEditingMember(null);
          setAddingMember(false);
        }}
        onSave={addingMember ? saveNewMember : saveMember}
      />
      <ViewProfileModal
        user={viewingProfile}
        onClose={() => setViewingProfile(null)}
      />
    </section>
  );
}
