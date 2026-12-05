import {
  Camera,
  ChevronDown,
  Eye,
  EyeOff,
  Hash,
  Lock,
  Mail,
  Save,
  UploadCloud,
  User,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";

const makeForm = (user) => ({
  firstName: user?.firstName || user?.name?.split(" ")[0] || "",
  lastName: user?.lastName || user?.name?.split(" ").slice(1).join(" ") || "",
  phone: user?.phone || "",
  email: user?.email || "",
  employerCode: user?.employerCode || user?.code || "",
  role: user?.role || "Employee",
  password: "",
});

const profileUrl = (path) => {
  if (!path || path.startsWith("data:") || /^https?:\/\//.test(path))
    return path || "";
  const base = (
    import.meta.env.VITE_API_URL || "http://localhost:3000/api"
  ).replace(/\/api\/?$/, "");
  return `${base}/${path.replace(/^\//, "")}`;
};

const MEMBER_LABEL_CLASS =
  "flex flex-col gap-2 text-xs font-bold text-[#2b4a78] dark:text-slate-300";

const MEMBER_FIELD_CLASS =
  "flex items-center gap-2.5 h-11 px-3 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-[#fcfdff] dark:bg-[#0b1929] text-[#5e7da9] dark:text-slate-400 transition-all focus-within:border-[#2563eb] dark:focus-within:border-[#60a5fa] focus-within:ring-3 focus-within:ring-blue-500/15";

const MEMBER_INPUT_CLASS =
  "w-full min-w-0 border-0 outline-none bg-transparent text-[13px] font-medium text-[#102a56] dark:text-slate-100 placeholder:text-[#8ba1c0] dark:placeholder:text-slate-500";

export function EditMemberModal({
  user,
  roles,
  saving,
  onClose,
  onSave,
  canChangeRole = false,
  creating = false,
}) {
  const [form, setForm] = useState(() => makeForm(user));
  const [showPassword, setShowPassword] = useState(false);
  const [preview, setPreview] = useState(() => profileUrl(user?.profileImage));
  const [photoFile, setPhotoFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setForm(makeForm(user));
    setPreview(profileUrl(user?.profileImage));
    setPhotoFile(null);
  }, [user, creating]);
  if (!user && !creating) return null;
  const initials = `${form.firstName[0] || ""}${form.lastName[0] || ""}` || "U";
  const protectedAdministrator =
    form.role === "Administrator" || form.role === "Admin";
  const set = (key) => (event) =>
    setForm((value) => ({ ...value, [key]: event.target.value }));
  const chooseImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    setPhotoFile(file);
    reader.onload = () => setPreview(String(reader.result));
    reader.readAsDataURL(file);
  };
  const submit = (event) => {
    event.preventDefault();
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      // The primary Administrator role is immutable. Do not send it while
      // updating their photo or profile fields, otherwise the backend treats
      // it as a role-change request.
      if (
        key === "role" &&
        (protectedAdministrator || !canChangeRole || value === user?.role)
      ) {
        return;
      }
      if (key !== "password" || value) payload.append(key, value);
    });
    if (photoFile) payload.append("profileImage", photoFile);
    onSave(payload);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] grid place-items-center p-4 max-[640px]:p-2.5 bg-[#0f2447]/45 dark:bg-black/65 backdrop-blur-[4px] animate-[modalFadeIn_0.16s_ease-out]"
      role="presentation"
      onMouseDown={onClose}
    >
      <form
        className="w-[min(920px,100%)] max-h-[92vh] flex flex-col overflow-hidden rounded-[22px] border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100 shadow-[0_28px_70px_rgba(12,30,62,0.28)] dark:shadow-[0_28px_70px_rgba(0,0,0,0.6)] animate-[modalScaleUp_0.18s_cubic-bezier(0.16,1,0.3,1)]"
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-center gap-3.5 px-6 py-5 max-[640px]:px-4 max-[640px]:py-4 border-b border-[#e5edf7] dark:border-[#1e354b] bg-[linear-gradient(120deg,#f8fbff,#f1f5ff)] dark:bg-[linear-gradient(120deg,#12263a,#0f2030)]">
          <i className="grid place-items-center shrink-0 w-12 h-12 rounded-[14px] bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white shadow-[0_8px_20px_rgba(37,99,235,0.25)]">
            <UserRound size={25} />
          </i>
          <span className="min-w-0 flex-1">
            <h2 className="m-0 text-lg font-extrabold tracking-[-0.3px] text-[#102a56] dark:text-white">
              {creating ? "Add User" : "Edit Member"}
            </h2>
            <p className="mt-0.5 mb-0 text-xs text-[#6b80a3] dark:text-slate-400">
              {creating ? "Create a new user account and role" : "Update member details, role and access"}
            </p>
          </span>
          {!creating && (
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                user.active
                  ? "bg-[#e7f8ef] text-[#0e8a52] dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-[#f1f5f9] text-[#64748b] dark:bg-slate-700/40 dark:text-slate-300"
              }`}
            >
              {user.active ? "Active Member" : "Inactive Member"}
            </span>
          )}
          <button
            className="grid place-items-center w-9 h-9 rounded-xl border border-[#dce6f5] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#5e7da9] dark:text-slate-300 cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors"
            type="button"
            onClick={onClose}
            aria-label="Close edit member"
          >
            <X size={20} />
          </button>
        </header>
        <div className="grid grid-cols-[260px_minmax(0,1fr)] max-[820px]:grid-cols-1 overflow-y-auto">
          <aside className="flex flex-col items-center text-center p-6 border-r max-[820px]:border-r-0 max-[820px]:border-b border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
            <h3 className="m-0 text-sm font-bold text-[#102a56] dark:text-slate-100">Profile Image</h3>
            <p className="mt-1 mb-5 text-xs text-[#7285a5] dark:text-slate-400">Upload a profile picture</p>
            <div className="mb-3.5">
              <button
                type="button"
                className="relative grid place-items-center w-24 h-24 p-0 rounded-[26px] border-4 border-white dark:border-[#132940] bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white shadow-[0_10px_24px_rgba(37,99,235,0.22)] cursor-pointer overflow-visible group"
                onClick={() => fileRef.current?.click()}
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Profile preview"
                    className="w-full h-full object-cover rounded-[22px]"
                    onError={() => setPreview("")}
                  />
                ) : (
                  <strong className="text-2xl font-extrabold">{initials.toUpperCase()}</strong>
                )}
                <b className="absolute -right-1.5 -bottom-1.5 grid place-items-center w-8 h-8 rounded-full border-2 border-white dark:border-[#0b1929] bg-[#2563eb] text-white shadow-md group-hover:scale-105 transition-transform">
                  <Camera size={16} />
                </b>
              </button>
            </div>
            <h4 className="m-0 text-[15px] font-bold text-[#102a56] dark:text-slate-100 [overflow-wrap:anywhere]">
              {`${form.firstName} ${form.lastName}`.trim() || "Member"}
            </h4>
            <span className="mt-1.5 mb-5 inline-block px-2.5 py-1 rounded-full bg-[#eef2ff] dark:bg-blue-500/20 text-[#4f46e5] dark:text-blue-300 text-[11px] font-bold">
              {form.role}
            </span>
            <button
              type="button"
              className="w-full flex flex-col items-center gap-1 p-4 rounded-2xl border-2 border-dashed border-[#cbdcf3] dark:border-[#243d54] bg-white dark:bg-[#0f2030] text-[#5e7da9] dark:text-slate-400 cursor-pointer hover:border-[#2563eb] dark:hover:border-[#60a5fa] hover:bg-[#f5f9ff] dark:hover:bg-[#132940] transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <UploadCloud size={24} className="text-[#2563eb] dark:text-blue-400" />
              <strong className="text-xs text-[#102a56] dark:text-slate-200">Click to upload</strong>
              <span className="text-[11px]">or drag and drop</span>
              <small className="text-[10px] text-[#8ba1c0]">JPG, PNG (Max 2MB)</small>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg"
              hidden
              onChange={chooseImage}
            />
          </aside>
          <section className="p-6 max-[640px]:p-4">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-[#edf2f8] dark:border-[#1e354b]">
              <i className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-blue-400">
                <User size={20} />
              </i>
              <span>
                <h3 className="m-0 text-[15px] font-bold text-[#102a56] dark:text-slate-100">Member Details</h3>
                <p className="mt-0.5 mb-0 text-xs text-[#7285a5] dark:text-slate-400">Fill in the information below to update this member</p>
              </span>
            </div>
            <div className="grid grid-cols-2 max-[580px]:grid-cols-1 gap-4">
              <Field
                label="First Name"
                icon={User}
                value={form.firstName}
                onChange={set("firstName")}
                required
              />
              <Field
                label="Last Name"
                icon={User}
                value={form.lastName}
                onChange={set("lastName")}
                required
              />
              <label className={MEMBER_LABEL_CLASS}>
                <span>Mobile Number <em className="not-italic text-rose-500">*</em></span>
                <span className={MEMBER_FIELD_CLASS}>
                  <Hash size={17} />
                  <b className="inline-flex items-center gap-0.5 pr-2 border-r border-[#dce6f5] dark:border-[#243d54] text-xs font-bold text-[#102a56] dark:text-slate-200 shrink-0">
                    +91 <ChevronDown size={14} />
                  </b>
                  <input className={MEMBER_INPUT_CLASS} value={form.phone} onChange={set("phone")} required />
                </span>
              </label>
              <Field
                label="Email"
                icon={Mail}
                type="email"
                value={form.email}
                onChange={set("email")}
                required
              />
              <Field
                label="User Code (E.CODE)"
                icon={Hash}
                value={form.employerCode}
                onChange={set("employerCode")}
                required
              />
              <label className={MEMBER_LABEL_CLASS}>
                <span>Role <em className="not-italic text-rose-500">*</em></span>
                <span className={MEMBER_FIELD_CLASS}>
                  <Users size={17} />
                  <select
                    className={`${MEMBER_INPUT_CLASS} appearance-none cursor-pointer disabled:opacity-60`}
                    value={form.role}
                    onChange={set("role")}
                    disabled={protectedAdministrator || !canChangeRole}
                  >
                    {[
                      ...new Set([
                        ...(protectedAdministrator ? ["Administrator"] : []),
                        "Employee",
                        ...roles.filter(
                          (role) =>
                            role !== "All Roles" &&
                            role !== "Administrator" &&
                            role !== "Admin",
                        ),
                      ]),
                    ].map((role) => (
                      <option key={role} className="bg-white dark:bg-[#0f2030] text-[#102a56] dark:text-slate-100">{role}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="shrink-0 pointer-events-none" />
                </span>
              </label>
              <label className={`${MEMBER_LABEL_CLASS} col-span-full`}>
                <span>Password <small className="font-medium text-[#7285a5] dark:text-slate-400">(optional)</small></span>
                <span className={MEMBER_FIELD_CLASS}>
                  <Lock size={17} />
                  <input
                    className={MEMBER_INPUT_CLASS}
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={set("password")}
                    placeholder={creating ? "Enter a secure password" : "Leave blank to keep unchanged"}
                    required={creating}
                  />
                  <button
                    type="button"
                    className="grid place-items-center p-1 border-0 bg-transparent text-[#5e7da9] dark:text-slate-400 hover:text-[#2563eb] cursor-pointer"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </span>
                <b className="flex items-center gap-2 mt-1 px-3 py-2 rounded-xl bg-[#f5f8fe] dark:bg-[#132940] text-[11px] font-medium text-[#5e7da9] dark:text-slate-300">
                  <Lock size={15} className="shrink-0 text-[#2563eb] dark:text-blue-400" />
                  {creating
                    ? "Use at least 8 characters. The user can change it later."
                    : "If you leave the password blank, the current password will remain unchanged."}
                </b>
              </label>
            </div>
          </section>
        </div>
        <footer className="flex items-center justify-between gap-4 max-[600px]:flex-col max-[600px]:items-stretch px-6 py-4 border-t border-[#e5edf7] dark:border-[#1e354b] bg-[#fafcff] dark:bg-[#0b1929]">
          <span className="flex items-center gap-3">
            <i className="grid place-items-center w-10 h-10 rounded-xl bg-[#eef4ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-blue-400">
              <Users size={19} />
            </i>
            <b className="block text-xs font-bold text-[#102a56] dark:text-slate-100">
              {creating ? "Add User" : "Update Member"}
              <small className="block font-medium text-[11px] text-[#7285a5] dark:text-slate-400">
                {creating ? "Create a new employee account" : "Keep member information up to date"}
              </small>
            </b>
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="h-10 px-4 rounded-xl border border-[#d6e2f3] dark:border-[#243d54] bg-white dark:bg-[#132940] text-[#17355f] dark:text-slate-200 text-xs font-bold cursor-pointer hover:bg-[#f1f5fe] dark:hover:bg-[#1b3654] transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl border-0 bg-[linear-gradient(135deg,#2563eb,#6344f5)] text-white text-xs font-bold cursor-pointer shadow-[0_6px_16px_rgba(37,99,235,0.25)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60"
              disabled={saving}
            >
              <Save size={16} />
              {saving ? "Saving..." : creating ? "Create User" : "Save Changes"}
            </button>
          </div>
        </footer>
      </form>
    </div>,
    document.body,
  );
}

function Field({
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  required,
}) {
  return (
    <label className={MEMBER_LABEL_CLASS}>
      <span>{label} {required && <em className="not-italic text-rose-500">*</em>}</span>
      <span className={MEMBER_FIELD_CLASS}>
        <Icon size={17} />
        <input
          className={MEMBER_INPUT_CLASS}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
        />
      </span>
    </label>
  );
}
