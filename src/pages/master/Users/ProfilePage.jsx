import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Upload,
  UserRound,
} from "lucide-react";
import { authApi } from "../../../api/auth.api";
import { useAuth } from "../../../hooks/useAuth";

const PROFILE_INPUT_CLASS =
  "w-full min-w-0 h-[50px] px-3.5 text-[13px] font-normal text-[#193a6b] dark:text-slate-100 bg-[#fcfdff] dark:bg-[#0b1929] border border-[#dbe5f2] dark:border-[#243d54] rounded-[11px] outline-none placeholder:text-[#98a7be] dark:placeholder:text-slate-500 transition-[border-color,box-shadow] duration-200 hover:border-[#b1c5e4] dark:hover:border-[#375978] focus:border-[#7472ed] dark:focus:border-[#60a5fa] focus:ring-3 focus:ring-[#7472ed]/10 dark:focus:ring-[#60a5fa]/15";

const PROFILE_LABEL_CLASS =
  "flex flex-col gap-[9px] text-xs font-bold text-[#31527f] dark:text-slate-300";

const apiBase = (
  import.meta.env.VITE_API_URL || "http://localhost:3000/api"
).replace(/\/api\/?$/, "");
const imageUrl = (value) =>
  value &&
  (value.startsWith("data:") || value.startsWith("http")
    ? value
    : `${apiBase}/${value.replace(/^\//, "")}`);

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const fileRef = useRef(null);
  const initial = useMemo(
    () => ({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      profileTitle: user?.profileTitle || "",
      profileCompany: user?.profileCompany || "",
      profileBio: user?.profileBio || "",
      profileImage: user?.profileImage || "",
    }),
    [user],
  );
  const [form, setForm] = useState(initial);
  const [photo, setPhoto] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setForm(initial);
  }, [initial]);
  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage("");
  };
  const name = `${form.firstName} ${form.lastName}`.trim();
  const initials =
    name
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U";
  const photoPreview = photo
    ? URL.createObjectURL(photo)
    : imageUrl(form.profileImage);
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const body = new FormData();
      [
        "firstName",
        "lastName",
        "email",
        "phone",
        "profileTitle",
        "profileCompany",
        "profileBio",
      ].forEach((key) => body.append(key, form[key].trim()));
      if (photo) body.append("profileImage", photo);
      const response = await authApi.updateProfile(body);
      const next = response.user;
      setForm((current) => ({ ...current, ...next }));
      setPhoto(null);
      updateUser(next);
      setMessage("Profile saved successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="max-w-[1320px] mx-auto pt-4 px-2 pb-[30px] max-[600px]:pt-2 max-[600px]:px-0 max-[600px]:pb-6 text-[#102a56] dark:text-slate-100">
      <header className="flex items-center gap-4 max-[600px]:gap-3 mb-7">
        <span className="inline-flex items-center justify-center shrink-0 w-14 h-14 rounded-2xl text-white bg-[linear-gradient(135deg,#1789ff,#6545f5)] shadow-[0_6px_16px_rgba(91,112,243,0.18)]">
          <UserRound />
        </span>
        <div>
          <p className="m-0 text-[10px] font-extrabold tracking-[1.7px] text-[#687bed] dark:text-[#8fa0ff]">
            YOUR ACCOUNT
          </p>
          <h2 className="mt-[3px] mb-[5px] text-[27px] max-[600px]:text-2xl font-bold tracking-[-0.6px]">
            My Profile
          </h2>
          <p className="m-0 text-[13px] text-[#7285a5] dark:text-slate-400 max-[600px]:leading-[1.6]">
            Manage your personal information and workspace identity.
          </p>
        </div>
      </header>
      <div className="grid grid-cols-[310px_minmax(0,1fr)] max-[1100px]:grid-cols-[260px_minmax(0,1fr)] max-[900px]:grid-cols-1 gap-[26px] max-[1100px]:gap-[18px] items-start">
        <aside className="bg-white dark:bg-[#0f2030] border border-[#dfe8f6] dark:border-[#1e354b] rounded-[22px] shadow-[0_5px_20px_rgba(36,68,119,0.03)] text-center overflow-hidden px-6 pb-6">
          <div className="relative h-[135px] max-[900px]:h-[115px] -mx-6 bg-[linear-gradient(125deg,#277fef,#6960ed)] overflow-hidden" />
          <button
            type="button"
            className="relative grid place-items-center w-[92px] h-[92px] -mt-[46px] mx-auto mb-[18px] p-0 border-[5px] border-white dark:border-[#0f2030] rounded-[28px] bg-[linear-gradient(140deg,#fafbff,#e7eaff)] dark:bg-[linear-gradient(140deg,#1c324a,#15283c)] text-[#5862cf] dark:text-[#93c5fd] shadow-[0_8px_18px_rgba(60,82,186,0.1)] text-[30px] font-extrabold cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-[#6755ed] focus-visible:outline-offset-[3px]"
            onClick={() => fileRef.current?.click()}
            aria-label="Change profile photo"
          >
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Profile"
                className="absolute inset-0 w-full h-full object-cover z-[1] block rounded-[inherit]"
              />
            ) : (
              initials
            )}
            <span className="absolute z-[2] -right-[3px] -bottom-[3px] grid place-items-center w-[27px] h-[27px] border-2 border-white dark:border-[#0f2030] rounded-full bg-white dark:bg-[#193048] text-[#5265e9] dark:text-[#93c5fd] shadow-[0_3px_10px_rgba(48,68,163,0.2)]">
              <Upload size={13} />
            </span>
          </button>
          <input
            ref={fileRef}
            hidden
            type="file"
            accept="image/png,image/jpeg"
            onChange={(event) => setPhoto(event.target.files?.[0] || null)}
          />
          <h3 className="m-0 mb-2.5 text-[22px] font-bold tracking-[-0.4px] [overflow-wrap:anywhere]">
            {name || "Your name"}
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded-[20px] bg-[#f1edff] dark:bg-[#23264d] text-[#7152da] dark:text-[#b4a3ff] px-2.5 py-1.5 text-[11px] font-bold">
            <ShieldCheck size={14} />{" "}
            {user?.effectiveRole || user?.role || "Employee"}
          </span>
          <p className="mt-3 mb-6 text-xs text-[#8290a8] dark:text-slate-400">
            {form.profileTitle || "Your High Custom workspace"}
          </p>
          <div className="flex items-center gap-3 py-[15px] border-t border-[#edf1f8] dark:border-[#1e354b] text-xs text-left text-[#627b9c] dark:text-slate-300 [overflow-wrap:anywhere]">
            <Mail size={17} className="shrink-0 p-[7px] box-content bg-[#f1f5ff] dark:bg-[#162b40] rounded-[9px] text-[#7189cf] dark:text-[#7fb0f5]" />
            <span>{form.email || "Add your email address"}</span>
          </div>
          <div className="flex items-center gap-3 py-[15px] border-t border-[#edf1f8] dark:border-[#1e354b] text-xs text-left text-[#627b9c] dark:text-slate-300 [overflow-wrap:anywhere]">
            <Building2 size={17} className="shrink-0 p-[7px] box-content bg-[#f1f5ff] dark:bg-[#162b40] rounded-[9px] text-[#7189cf] dark:text-[#7fb0f5]" />
            <span>{form.profileCompany || "Add your company"}</span>
          </div>
          <div className="flex items-center gap-3 py-[15px] border-t border-[#edf1f8] dark:border-[#1e354b] text-xs text-left text-[#627b9c] dark:text-slate-300 [overflow-wrap:anywhere]">
            <Phone size={17} className="shrink-0 p-[7px] box-content bg-[#f1f5ff] dark:bg-[#162b40] rounded-[9px] text-[#7189cf] dark:text-[#7fb0f5]" />
            <span>{form.phone || "Add your phone number"}</span>
          </div>
        </aside>
        <form
          className="bg-white dark:bg-[#0f2030] border border-[#dfe8f6] dark:border-[#1e354b] rounded-[22px] shadow-[0_5px_20px_rgba(36,68,119,0.03)] p-0 overflow-hidden"
          onSubmit={submit}
        >
          <div className="flex gap-3 items-center px-7 py-[25px] max-[1100px]:p-5 m-0 bg-[linear-gradient(110deg,#fff,#f6f8ff)] dark:bg-[linear-gradient(110deg,#12263a,#0f2030)] border-b border-[#e8eef8] dark:border-[#1e354b]">
            <span className="grid place-items-center bg-[#eef2ff] dark:bg-[#1a314a] text-[#6376e8] dark:text-[#8fa0ff] w-[46px] h-[46px] rounded-[14px]">
              <UserRound size={20} />
            </span>
            <div>
              <h3 className="text-[19px] font-bold m-0 mb-[5px]">
                Personal Information
              </h3>
              <p className="text-xs text-[#8290aa] dark:text-slate-400 m-0">
                Changes are securely saved to your account.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 max-[600px]:grid-cols-1 gap-5 max-[1100px]:gap-4 px-7 py-6 max-[1100px]:p-5">
            <label className={PROFILE_LABEL_CLASS}>
              First name
              <input
                className={PROFILE_INPUT_CLASS}
                required
                value={form.firstName}
                onChange={(event) => update("firstName", event.target.value)}
              />
            </label>
            <label className={PROFILE_LABEL_CLASS}>
              Last name
              <input
                className={PROFILE_INPUT_CLASS}
                required
                value={form.lastName}
                onChange={(event) => update("lastName", event.target.value)}
              />
            </label>
            <label className={PROFILE_LABEL_CLASS}>
              Email address
              <input
                className={PROFILE_INPUT_CLASS}
                required
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
              />
            </label>
            <label className={PROFILE_LABEL_CLASS}>
              Phone number
              <input
                className={PROFILE_INPUT_CLASS}
                required
                type="tel"
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
              />
            </label>
            <label className={PROFILE_LABEL_CLASS}>
              Job title
              <input
                className={PROFILE_INPUT_CLASS}
                value={form.profileTitle}
                onChange={(event) => update("profileTitle", event.target.value)}
              />
            </label>
            <label className={PROFILE_LABEL_CLASS}>
              Company
              <input
                className={PROFILE_INPUT_CLASS}
                value={form.profileCompany}
                onChange={(event) =>
                  update("profileCompany", event.target.value)
                }
              />
            </label>
            <label className={`${PROFILE_LABEL_CLASS} col-span-full`}>
              About you
              <textarea
                className="w-full min-w-0 min-h-[110px] p-3.5 text-[13px] font-normal text-[#193a6b] dark:text-slate-100 bg-[#fcfdff] dark:bg-[#0b1929] border border-[#dbe5f2] dark:border-[#243d54] rounded-[11px] outline-none resize-y leading-[1.6] placeholder:text-[#98a7be] dark:placeholder:text-slate-500 transition-[border-color,box-shadow] duration-200 hover:border-[#b1c5e4] dark:hover:border-[#375978] focus:border-[#7472ed] dark:focus:border-[#60a5fa] focus:ring-3 focus:ring-[#7472ed]/10 dark:focus:ring-[#60a5fa]/15"
                rows={4}
                maxLength={500}
                value={form.profileBio}
                onChange={(event) => update("profileBio", event.target.value)}
              />
              <small className="text-right text-[#98a7be] dark:text-slate-400 font-normal">
                {form.profileBio.length}/500 characters
              </small>
            </label>
          </div>
          <footer className="flex flex-wrap items-center justify-end gap-2.5 max-[600px]:gap-2 px-7 py-5 max-[1100px]:p-5 bg-[#fafbff] dark:bg-[#0b1929] border-t border-[#e8eef8] dark:border-[#1e354b]">
            <p
              className="mr-auto max-w-[230px] max-[600px]:max-w-none max-[600px]:basis-full max-[600px]:m-0 max-[600px]:mb-1.5 text-[#7f91ab] dark:text-slate-400 text-[11px] leading-[1.5]"
              role="status"
            >
              {message}
            </p>
            <button
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-[17px] py-3 rounded-[10px] text-xs font-bold cursor-pointer border border-transparent bg-[linear-gradient(110deg,#267ffc,#6650f1)] text-white shadow-[0_5px_12px_rgba(84,101,222,0.16)] whitespace-nowrap hover:brightness-95 active:scale-[0.99] transition-all disabled:opacity-65 disabled:cursor-wait max-[600px]:flex-1 focus-visible:outline-2 focus-visible:outline-[#6755ed] focus-visible:outline-offset-[3px]"
              disabled={saving}
              type="submit"
            >
              {saving ? (
                "Saving…"
              ) : (
                <>
                  <Save size={16} />
                  Save Changes
                </>
              )}
            </button>
          </footer>
        </form>
      </div>
    </section>
  );
}
