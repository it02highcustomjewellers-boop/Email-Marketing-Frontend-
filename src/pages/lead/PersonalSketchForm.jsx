import { useEffect, useRef, useState } from "react";
import {
  UserRound,
  Upload,
  CalendarDays,
  Plus,
  Trash2,
  X,
  Pencil,
  Check,
  Camera,
  Gift,
  Heart,
  BriefcaseBusiness,
  Circle,
  ChevronDown,
} from "lucide-react";

import UniversalDropdown from "../../components/UniversalDropdown";

const occasions = [
  "Birthday",
  "Marriage Anniversary",
  "Engagement Anniversary",
  "Work Anniversary",
  "Custom Date",
];

const toneStyles = {
  pink: "text-[#f43f74] bg-[#fff0f5]",
  purple: "text-[#7548e8] bg-[#f4efff]",
  green: "text-[#05a678] bg-[#eafaf4]",
  blue: "text-[#2563eb] bg-[#edf4ff]",
  orange: "text-[#ed8b15] bg-[#fff6e9]",
};

const dateMeta = (type) => {
  const options = {
    Birthday: { Icon: Gift, tone: "pink" },
    "Marriage Anniversary": { Icon: Heart, tone: "purple" },
    "Engagement Anniversary": { Icon: Circle, tone: "green" },
    "Work Anniversary": { Icon: BriefcaseBusiness, tone: "blue" },
    "Custom Date": { Icon: CalendarDays, tone: "orange" },
  };

  return options[type] || options["Custom Date"];
};

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function DateIcon({ type }) {
  const { Icon, tone } = dateMeta(type);
  const toneClass = toneStyles[tone] || toneStyles.orange;

  return (
    <span
      className={`pi-occasion-icon grid place-items-center w-[30px] h-[30px] shrink-0 rounded-[9px] ${toneClass}`}
    >
      <Icon size={18} />
    </span>
  );
}

async function resizePhoto(file) {
  const allowed = ["image/jpeg", "image/png", "image/webp"];

  if (!allowed.includes(file.type)) {
    throw new Error("Choose a JPG, PNG or WebP image.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a photo smaller than 5 MB.");
  }

  const image = await createImageBitmap(file);

  try {
    const canvas = document.createElement("canvas");

    const ratio = Math.min(1, 256 / Math.max(image.width, image.height));

    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Could not process the photo.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    let photo = canvas.toDataURL("image/jpeg", 0.8);

    if (photo.length > 60000) {
      photo = canvas.toDataURL("image/jpeg", 0.4);
    }

    if (photo.length > 60000) {
      throw new Error("Please choose a smaller photo.");
    }

    return photo;
  } finally {
    image.close();
  }
}

function parseDates(value) {
  if (!value || typeof value !== "string") return [];

  return value
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.*): (\d{4}-\d{2}-\d{2})$/);

      if (!match) return null;

      const [, title, date] = match;
      const known = occasions.includes(title);

      return {
        id: crypto.randomUUID(),
        type: known ? title : "Custom Date",
        date,
        label: known ? "" : title,
      };
    })
    .filter(Boolean);
}

export default function PersonalSketchForm({
  fields = [],
  values = {},
  onChange,
  photo = "",
  onPhotoChange,
  onUploadingChange,
}) {
  const fileInput = useRef(null);
  const drawer = useRef(null);

  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const [dates, setDates] = useState(() => parseDates(values["Special Date"]));

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [dateError, setDateError] = useState("");

  const savedDates = dates.filter((row) => row.date);

  const names = ["First Name", "Middle Name", "Last Name"].filter((field) =>
    fields.includes(field),
  );

  useEffect(() => {
    const dialog = drawer.current;

    if (!dialog) return;

    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const specialDateValue = values["Special Date"] || "";
  const lastSerializedRef = useRef(specialDateValue);

  useEffect(() => {
    if (specialDateValue !== lastSerializedRef.current) {
      lastSerializedRef.current = specialDateValue;
      setDates(parseDates(specialDateValue));
    }
  }, [specialDateValue]);

  const updateDates = (next) => {
    setDates(next);

    const serialized = next
      .filter((row) => row.date)
      .map((row) => {
        const name =
          row.type === "Custom Date" ? row.label.trim() || row.type : row.type;

        return `${name}: ${row.date}`;
      })
      .join("\n");

    lastSerializedRef.current = serialized;
    onChange("Special Date", serialized);
  };

  const addDate = () => {
    if (dates.length >= 50) return;

    const id = crypto.randomUUID();

    updateDates([
      ...dates,
      {
        id,
        type: "Birthday",
        date: "",
        label: "",
      },
    ]);

    setEditing(id);
    setDateError("");
    setDrawerOpen(true);
  };

  const changeDate = (id, patch) => {
    updateDates(
      dates.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const removeDate = (id) => {
    updateDates(dates.filter((row) => row.id !== id));
  };

  const finishEditing = (row) => {
    if (!row.date) {
      setDateError("Select a date before saving.");
      return;
    }

    if (row.type === "Custom Date" && !row.label.trim()) {
      setDateError("Enter a custom date name.");
      return;
    }

    setEditing(null);
    setDateError("");
  };

  const openDrawer = (id = null) => {
    setEditing(id);
    setDateError("");
    setDrawerOpen(true);
  };

  // Sync composed names into Full Name
  useEffect(() => {
    if (names.length === 0) return;

    const composed = [
      values["First Name"],
      values["Middle Name"],
      values["Last Name"],
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (composed && composed !== values["Full Name"]) {
      onChange("Full Name", composed);
    }
  }, [values["First Name"], values["Middle Name"], values["Last Name"]]); // eslint-disable-line react-hooks/exhaustive-deps

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPhotoError("");
    setUploading(true);
    onUploadingChange?.(true);

    try {
      const result = await resizePhoto(file);
      onPhotoChange(result);
    } catch (error) {
      setPhotoError(error.message || "Photo upload failed.");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="pi-section @container relative w-full box-border p-[22px] max-[600px]:p-4 border border-[#dbe6f5] dark:border-[#1e293b] rounded-[20px] max-[600px]:rounded-[16px] bg-white dark:bg-[#0f172a] text-[#0f244a] dark:text-[#f8fafc] shadow-[0_10px_30px_-10px_rgba(16,43,85,0.07),0_1px_3px_rgba(16,43,85,0.02)] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)] transition-[box-shadow,border-color] duration-250 ease-out overflow-visible group/pi">
      {/* HEADER */}
      <div className="pi-header flex items-center gap-[14px] max-[600px]:gap-2.5 mb-5">
        <div className="pi-section-icon grid place-items-center shrink-0 w-12 h-12 max-[600px]:w-11 max-[600px]:h-11 text-white bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#4338ca] rounded-[14px] shadow-[0_8px_20px_-3px_rgba(37,99,235,0.38),inset_0_1px_1px_rgba(255,255,255,0.3)] transition-all duration-200 group-hover/pi:scale-[1.04] group-hover/pi:-rotate-2 group-hover/pi:shadow-[0_10px_24px_-3px_rgba(37,99,235,0.45)]">
          <UserRound size={27} />
        </div>

        <div className="pi-header-content flex-1 min-w-0">
          <h2 className="pi-title m-0 text-[#0f244a] dark:text-[#f8fafc] text-[20px] max-[600px]:text-[18px] font-[750] tracking-[-0.025em] leading-[1.25]">Personal Information</h2>
          <p className="pi-subtitle mt-[3px] text-[#64748b] dark:text-[#94a3b8] text-[13px] font-[450] leading-[1.4]">Basic details about the lead.</p>
        </div>
      </div>

      {/* PROFILE PHOTO + NAME */}
      <div className="pi-layout grid grid-cols-[minmax(160px,20%)_minmax(0,1fr)] @max-[690px]:grid-cols-[minmax(130px,26%)_minmax(0,1fr)] @max-[510px]:grid-cols-1 gap-[14px] items-stretch min-w-0">
        <section className="pi-photo group/photo relative flex flex-col @max-[510px]:flex-row items-center justify-center @max-[510px]:justify-start @max-[510px]:gap-[14px] self-stretch min-w-0 p-[22px_14px] @max-[510px]:text-left border border-[#dce7f5] dark:border-[#334155] rounded-[18px] bg-gradient-to-b from-white to-[#f8faff] dark:from-[#1e293b] dark:to-[#0f172a] shadow-[0_2px_10px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-[border-color,box-shadow,transform] duration-200 hover:border-[#cbdcf4] hover:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.09)]" aria-label="Profile photo">
          <div className="pi-avatar-wrapper relative w-[104px] h-[104px] @max-[690px]:w-[86px] @max-[690px]:h-[86px] @max-[510px]:w-[72px] @max-[510px]:h-[72px] max-w-full mb-[15px] @max-[510px]:mb-0 shrink-0">
            <div className="pi-avatar grid place-items-center w-full h-full overflow-hidden text-[#476899] dark:text-[#94a3b8] bg-gradient-to-br from-[#eef4ff] to-[#d8e5f8] dark:from-[#1e293b] dark:to-[#0f172a] border-[3px] border-white dark:border-[#0f172a] rounded-full shadow-[0_0_0_4px_#ffffff,0_0_0_6.5px_#dbeafe,0_10px_24px_-4px_rgba(37,99,235,0.16)] dark:shadow-[0_0_0_4px_#0f172a,0_0_0_6.5px_#334155,0_10px_24px_rgba(0,0,0,0.4)] transition-[transform,box-shadow] duration-250 group-hover/photo:shadow-[0_0_0_4px_#ffffff,0_0_0_7.5px_#bfdbfe,0_12px_28px_-4px_rgba(37,99,235,0.22)] dark:group-hover/photo:shadow-[0_0_0_4px_#0f172a,0_0_0_7.5px_#334155,0_12px_28px_rgba(0,0,0,0.4)]">
              {photo ? (
                <img src={photo} alt="Lead profile" className="w-full h-full object-cover" />
              ) : (
                <UserRound size={50} strokeWidth={1.5} />
              )}
            </div>

            <button
              type="button"
              className="pi-camera absolute right-0 bottom-[2px] grid place-items-center w-[33px] h-[33px] p-0 text-white bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] border-[2.5px] border-white dark:border-[#0f172a] rounded-full cursor-pointer shadow-[0_4px_10px_rgba(37,99,235,0.35)] transition-all duration-200 hover:scale-[1.12] hover:shadow-[0_6px_16px_rgba(37,99,235,0.45)] hover:bg-gradient-to-br hover:from-[#1d4ed8] hover:to-[#1e40af] focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
              aria-label="Change profile photo"
              onClick={() => fileInput.current?.click()}
            >
              <Camera size={16} />
            </button>
          </div>

          <div className="pi-photo-actions w-full text-center @max-[510px]:flex-1">
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={uploadPhoto}
            />

            <button
              type="button"
              className="pi-btn pi-upload-btn w-full inline-flex items-center justify-center gap-[7px] min-h-[38px] px-3.5 py-2 text-[#2563eb] dark:text-[#60a5fa] bg-white dark:bg-[#1e293b] border-[1.5px] border-[#bfdbfe] dark:border-[#3b82f6] rounded-[10px] text-[12.5px] font-[650] cursor-pointer shadow-[0_2px_6px_rgba(37,99,235,0.05)] transition-all duration-200 hover:bg-[#eff6ff] dark:hover:bg-[#2563eb20] hover:border-[#93c5fd] hover:-translate-y-[1.5px] hover:shadow-[0_4px_12px_rgba(37,99,235,0.12)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
            >
              <Upload size={15} />
              {uploading
                ? "Uploading..."
                : photo
                  ? "Change Photo"
                  : "Upload Photo"}
            </button>

            <p className="mt-2.5 mx-auto mb-0 text-[#64748b] dark:text-[#94a3b8] text-[11px] font-medium leading-[1.5]">JPG, PNG, WebP · Max 5 MB</p>

            {photo && (
              <button
                type="button"
                className="pi-text-btn inline-block mt-1.5 mx-auto mb-0 px-2 py-1 text-[#ef4444] bg-transparent border-none text-[11.5px] font-semibold cursor-pointer rounded-md transition-all duration-150 hover:text-[#dc2626] hover:bg-[#fef2f2] hover:underline"
                onClick={() => onPhotoChange("")}
              >
                Remove photo
              </button>
            )}

            {photoError && (
              <p className="pi-error mt-2 text-[#ef4444] text-[11.5px] font-medium leading-[1.5]" role="alert">
                {photoError}
              </p>
            )}
          </div>
        </section>

        <div className="pi-fields flex flex-col gap-3 min-w-0">
          {fields.includes("Full Name") && (
            <div className="pi-field pi-full-name min-w-0 p-[16px_18px] bg-gradient-to-b from-white to-[#fafdff] dark:from-[#1e293b] dark:to-[#0f172a] border border-[#e0ebf9] dark:border-[#334155] rounded-[16px] shadow-[0_2px_8px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08)] focus-within:border-[#93c5fd] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.12),0_0_0_1px_#93c5fd] dark:focus-within:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_#3b82f6] focus-within:-translate-y-[1.5px]">
              <label htmlFor="pi-full-name" className="flex items-center gap-2.5 min-h-0 mb-2.5 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                <span className="pi-unified-icon shrink-0"><UserRound size={23}/></span>
                <span className="pi-unified-copy flex min-w-0 flex-col leading-tight">
                  <b className="block">Full Name <em className="text-[#ef4444] not-italic font-bold ml-0.5">*</em></b>
                  <small className="block mt-0.5 text-[11px] font-normal text-[#64748b] dark:text-[#94a3b8] leading-snug">Auto-filled from name or enter manually</small>
                </span>
              </label>

              <input
                id="pi-full-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Enter full name"
                value={values["Full Name"] || ""}
                onChange={(event) => onChange("Full Name", event.target.value)}
                className="block w-full min-w-0 h-[44px] px-3.5 text-[#0f244a] dark:text-[#f8fafc] bg-white dark:bg-[#0b1120] border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[10px] outline-none text-[13.5px] font-medium placeholder-[#94a3b8] transition-[border-color,box-shadow] duration-200 hover:border-[#94a3b8] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:shadow-[0_0_0_3.5px_rgba(37,99,235,0.14)] dark:focus:shadow-[0_0_0_3.5px_rgba(59,130,246,0.25)]"
              />
            </div>
          )}

          {names.length > 0 && (
            <div
              className="pi-name-row grid gap-3 min-w-0 @max-[690px]:!grid-cols-1"
              style={{
                gridTemplateColumns: `repeat(${names.length}, minmax(0, 1fr))`,
              }}
            >
              {names.map((field) => (
                <div className="pi-field pi-name-field min-w-0 p-[16px_18px] bg-gradient-to-b from-white to-[#fafdff] dark:from-[#1e293b] dark:to-[#0f172a] border border-[#e0ebf9] dark:border-[#334155] rounded-[16px] shadow-[0_2px_8px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08)] focus-within:border-[#93c5fd] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.12),0_0_0_1px_#93c5fd] dark:focus-within:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_#3b82f6] focus-within:-translate-y-[1.5px]" key={field}>
                  <label htmlFor={`pi-${field}`} className="flex items-center gap-2.5 min-h-0 mb-2.5 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                    <span className="pi-unified-icon shrink-0"><UserRound size={23}/></span>
                    <span className="pi-unified-copy flex min-w-0 flex-col leading-tight">
                      <b className="block truncate">{field}{field === "Middle Name"&&<span className="pi-optional text-[#64748b] dark:text-[#94a3b8] text-[11px] font-normal"> (optional)</span>}</b>
                      <small className="block mt-0.5 text-[11px] font-normal text-[#64748b] dark:text-[#94a3b8] leading-snug truncate">Enter {field.toLowerCase()}</small>
                    </span>
                  </label>

                  <input
                    id={`pi-${field}`}
                    type="text"
                    value={values[field] || ""}
                    autoComplete={
                      field === "First Name"
                        ? "given-name"
                        : field === "Middle Name"
                          ? "additional-name"
                          : "family-name"
                    }
                    placeholder={
                      field === "Middle Name" ? "Middle name (optional)" : field
                    }
                    onChange={(event) => onChange(field, event.target.value)}
                    className="block w-full min-w-0 h-[44px] px-3.5 text-[#0f244a] dark:text-[#f8fafc] bg-white dark:bg-[#0b1120] border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[10px] outline-none text-[13.5px] font-medium placeholder-[#94a3b8] transition-[border-color,box-shadow] duration-200 hover:border-[#94a3b8] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:shadow-[0_0_0_3.5px_rgba(37,99,235,0.14)] dark:focus:shadow-[0_0_0_3.5px_rgba(59,130,246,0.25)]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* GENDER + IMPORTANT DATES */}
      <div className="pi-bottom-layout grid grid-cols-[minmax(0,34%)_minmax(0,1fr)] @max-[510px]:grid-cols-1 [&>*:only-child]:col-span-full gap-[14px] items-stretch mt-[14px] min-w-0">
        {fields.includes("Gender") && (
          <section className="pi-field pi-gender w-full max-w-none min-w-0 p-[16px_18px] bg-gradient-to-b from-white to-[#fafdff] dark:from-[#1e293b] dark:to-[#0f172a] border border-[#e0ebf9] dark:border-[#334155] rounded-[16px] shadow-[0_2px_8px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.08)] focus-within:border-[#93c5fd] dark:focus-within:border-[#3b82f6] focus-within:bg-white dark:focus-within:bg-[#0f172a] focus-within:shadow-[0_8px_24px_-4px_rgba(37,99,235,0.12),0_0_0_1px_#93c5fd] dark:focus-within:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_#3b82f6] focus-within:-translate-y-[1.5px]">
            <div className="pi-small-heading flex items-center gap-3 mb-3">
              <span className="pi-small-icon grid place-items-center shrink-0 w-11 h-11 text-[#2563eb] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] rounded-xl border border-[#bfdbfe]/75 shadow-[0_2px_6px_rgba(37,99,235,0.08)] dark:bg-[rgba(37,99,235,0.15)] dark:text-[#60a5fa] dark:border-[rgba(96,165,250,0.3)]">
                <UserRound size={20} />
              </span>
              <label htmlFor="pi-gender" className="!m-0 flex items-center gap-2.5 min-h-0 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                <span className="pi-unified-copy flex min-w-0 flex-col leading-tight">
                  <b className="block">Gender</b>
                  <small className="block mt-0.5 text-[11px] font-normal text-[#64748b] dark:text-[#94a3b8] leading-snug">Choose gender</small>
                </span>
              </label>
            </div>

            <UniversalDropdown
              id="pi-gender"
              value={values.Gender || ""}
              placeholder="Select gender"
              options={["Male", "Female", "Others", "Prefer not to say"]}
              onChange={(val) => onChange("Gender", val)}
              ariaLabel="Select gender"
              className="pi-universal-select w-full max-w-none h-11 min-h-[44px] cursor-pointer"
            />
          </section>
        )}

        {fields.includes("Special Date") && (
          <section className="pi-field pi-date-section min-w-0 p-5 bg-gradient-to-b from-white to-[#f8faff] dark:from-[#1e293b] dark:to-[#0f172a] border border-[#e0ebf9] dark:border-[#334155] rounded-[18px] shadow-[0_2px_10px_-2px_rgba(18,48,92,0.04)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] transition-all duration-200 hover:border-[#cbdcf4] hover:shadow-[0_6px_20px_-3px_rgba(37,99,235,0.07)]">
            <div className="pi-date-header flex items-center justify-between flex-wrap gap-3">
              <div className="pi-date-heading flex items-center gap-3 flex-[1_1_200px] @max-[510px]:basis-full min-w-0">
                <span className="pi-small-icon pi-calendar-icon grid place-items-center shrink-0 w-11 h-11 text-[#2563eb] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] rounded-xl border border-[#bfdbfe]/75 shadow-[0_2px_6px_rgba(37,99,235,0.08)] dark:bg-[rgba(37,99,235,0.15)] dark:text-[#60a5fa] dark:border-[rgba(96,165,250,0.3)]">
                  <CalendarDays size={20} />
                </span>

                <div className="pi-unified-copy min-w-0">
                  <b className="text-[#0f244a] dark:text-[#f8fafc] text-[15px] font-bold tracking-[-0.01em]">Important Dates</b>
                  <small className="mt-[3px] text-[#64748b] dark:text-[#94a3b8] text-[12px] leading-[1.4]">Keep track of special dates</small>
                </div>
              </div>

              <div className="pi-date-actions flex items-center gap-2.5 shrink-0 @max-[690px]:w-full @max-[690px]:justify-between">
                {savedDates.length > 0 && (
                  <span className="pi-saved-count inline-flex items-center justify-center min-h-[36px] px-[13px] py-1.5 text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] rounded-full text-[11.5px] font-[650] whitespace-nowrap dark:bg-[rgba(37,99,235,0.15)] dark:border-[rgba(96,165,250,0.3)] dark:text-[#93c5fd]" aria-live="polite">
                    {savedDates.length}{" "}
                    {savedDates.length === 1 ? "date" : "dates"} added
                  </span>
                )}

                <button
                  type="button"
                  className="pi-btn pi-btn-primary pi-btn-add-date inline-flex items-center justify-center gap-1.5 px-4 py-2 text-white bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] border-none rounded-[10px] text-[12.5px] font-[650] shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition-all duration-200 hover:from-[#1d4ed8] hover:to-[#1e40af] hover:-translate-y-[1.5px] hover:shadow-[0_6px_16px_rgba(37,99,235,0.35)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px] cursor-pointer"
                  disabled={dates.length >= 50}
                  onClick={addDate}
                >
                  <Plus size={15} />
                  Add Date
                </button>
              </div>
            </div>

            <button
              type="button"
              className="pi-date-select-trigger w-full mt-3 flex items-center justify-between min-h-[44px] h-[44px] px-3.5 py-0 bg-white dark:bg-[#0b1120] border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[10px] text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-medium outline-none cursor-pointer text-left shadow-[0_1px_2px_rgba(18,48,92,0.02)] transition-all duration-200 hover:border-[#94a3b8] hover:bg-[#fcfdff] dark:hover:bg-[#0f172a] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:ring-[3.5px] focus:ring-[#2563eb]/15 dark:focus:ring-[#3b82f6]/25 focus-visible:outline-none"
              onClick={() => openDrawer()}
              aria-label="Manage important dates"
            >
              <span className="pi-date-select-text flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                {savedDates.length > 0 ? (
                  <>
                    <span className="pi-date-select-value truncate">
                      {savedDates[0].type === "Custom Date"
                        ? (savedDates[0].label || "Custom Date")
                        : savedDates[0].type}: {formatDate(savedDates[0].date)}
                    </span>
                    {savedDates.length > 1 && (
                      <span className="pi-date-select-badge shrink-0">
                        +{savedDates.length - 1} more
                      </span>
                    )}
                  </>
                ) : (
                  <span className="pi-date-select-placeholder">
                    Select or add date
                  </span>
                )}
              </span>
              <ChevronDown size={17} className="pi-date-select-arrow shrink-0" />
            </button>

            {/* RIGHT SIDE DRAWER */}
            <dialog
              ref={drawer}
              className="pi-drawer fixed inset-y-3 right-3 left-auto max-[600px]:inset-0 w-[min(440px,calc(100vw-24px))] max-[600px]:w-screen max-w-full h-[calc(100dvh-24px)] max-[600px]:h-[100dvh] max-h-[calc(100dvh-24px)] max-[600px]:max-h-[100dvh] m-0 p-6 max-[600px]:p-4 overflow-y-auto text-[#0f244a] dark:text-[#f8fafc] bg-white dark:bg-[#0f172a] border border-[#dbe6f5] dark:border-[#334155] rounded-[20px] max-[600px]:rounded-none shadow-[-12px_0_40px_rgba(15,36,74,0.14)] dark:shadow-[-12px_0_40px_rgba(0,0,0,0.6)] backdrop:bg-slate-900/45 backdrop:backdrop-blur-sm z-50"
              aria-labelledby="pi-drawer-title"
              onCancel={() => setDrawerOpen(false)}
              onClose={() => setDrawerOpen(false)}
            >
              <div className="pi-drawer-heading flex items-center gap-3.5 mb-[22px]">
                <span className="pi-drawer-calendar grid place-items-center w-12 h-12 shrink-0 text-[#2563eb] bg-gradient-to-br from-[#eff6ff] to-[#dbeafe] rounded-[14px] border border-[#bfdbfe]/75 shadow-[0_4px_12px_rgba(37,99,235,0.12)] dark:bg-[rgba(37,99,235,0.15)] dark:text-[#60a5fa] dark:border-[rgba(96,165,250,0.3)]">
                  <CalendarDays size={25} />
                </span>

                <div className="flex-1 min-w-0">
                  <h2 id="pi-drawer-title" className="m-0 text-[#0f244a] dark:text-[#f8fafc] text-[20px] font-[750] tracking-[-0.02em]">All Important Dates</h2>
                  <p className="mt-1 text-[#64748b] dark:text-[#94a3b8] text-[12px]">Manage important dates for this lead.</p>
                </div>

                <button
                  type="button"
                  className="pi-icon-btn grid place-items-center w-[34px] h-[34px] shrink-0 p-0 text-[#475569] bg-[#f1f5f9] border-none rounded-lg cursor-pointer transition-all duration-150 hover:text-[#0f172a] hover:bg-[#e2e8f0] dark:bg-[#334155] dark:text-[#f8fafc] dark:hover:bg-[#475569] focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
                  aria-label="Close drawer"
                  onClick={() => setDrawerOpen(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="pi-drawer-toolbar flex items-center justify-between gap-2.5 p-3 sm:p-[12px_14px] bg-[#f1f5f9] dark:bg-[#1e293b] rounded-xl text-[12.5px] font-[650] text-[#1e293b] dark:text-[#f8fafc]">
                <span>
                  {savedDates.length}{" "}
                  {savedDates.length === 1 ? "date" : "dates"}
                </span>

                <button
                  type="button"
                  className="pi-btn pi-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-white bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] border-none rounded-[10px] text-[12.5px] font-[650] shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition-all duration-200 hover:from-[#1d4ed8] hover:to-[#1e40af] hover:-translate-y-[1.5px] hover:shadow-[0_6px_16px_rgba(37,99,235,0.35)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px] cursor-pointer"
                  disabled={dates.length >= 50}
                  onClick={addDate}
                >
                  <Plus size={16} />
                  Add Date
                </button>
              </div>

              {dates.length === 0 && (
                <p className="pi-drawer-empty py-7 px-4 text-[#64748b] dark:text-[#94a3b8] text-[13px] text-center">No important dates yet.</p>
              )}

              <div className="pi-drawer-list mt-3.5 flex flex-col gap-2.5">
                {dates.map((row, index) => {
                  const isEditing = editing === row.id || !row.date;

                  return (
                    <div className="pi-drawer-item flex items-center gap-3 min-w-0 p-3.5 bg-white dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#334155] rounded-[14px] shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-200 hover:border-[#cbd5e1] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)]" key={row.id}>
                      {isEditing ? (
                        <div className="pi-date-editor grid gap-3 w-full min-w-0">
                          <div className="pi-field min-w-0">
                            <label htmlFor={`pi-type-${row.id}`} className="flex items-center gap-2.5 min-h-0 mb-2.5 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                              Date Type
                            </label>

                            <UniversalDropdown
                              id={`pi-type-${row.id}`}
                              value={row.type}
                              options={occasions}
                              onChange={(val) =>
                                changeDate(row.id, {
                                  type: val,
                                })
                              }
                              ariaLabel="Date Type"
                              className="pi-universal-select w-full h-11 min-h-[44px] cursor-pointer"
                            />
                          </div>

                          {row.type === "Custom Date" && (
                            <div className="pi-field min-w-0">
                              <label htmlFor={`pi-label-${row.id}`} className="flex items-center gap-2.5 min-h-0 mb-2.5 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                                Custom Date Name
                              </label>

                              <input
                                id={`pi-label-${row.id}`}
                                type="text"
                                maxLength={80}
                                value={row.label}
                                placeholder="e.g. Business Launch"
                                onChange={(event) =>
                                  changeDate(row.id, {
                                    label: event.target.value,
                                  })
                                }
                                className="block w-full min-w-0 h-[44px] px-3.5 text-[#0f244a] dark:text-[#f8fafc] bg-white dark:bg-[#0b1120] border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[10px] outline-none text-[13.5px] font-medium placeholder-[#94a3b8] transition-[border-color,box-shadow] duration-200 hover:border-[#94a3b8] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:shadow-[0_0_0_3.5px_rgba(37,99,235,0.14)] dark:focus:shadow-[0_0_0_3.5px_rgba(59,130,246,0.25)]"
                              />
                            </div>
                          )}

                          <div className="pi-field min-w-0">
                            <label htmlFor={`pi-date-${row.id}`} className="flex items-center gap-2.5 min-h-0 mb-2.5 text-[#0f244a] dark:text-[#f8fafc] text-[13.5px] font-[650] cursor-pointer">
                              Select Date
                            </label>

                            <input
                              id={`pi-date-${row.id}`}
                              type="date"
                              value={row.date}
                              max="9999-12-31"
                              aria-invalid={!!dateError && editing === row.id}
                              onChange={(event) =>
                                changeDate(row.id, {
                                  date: event.target.value,
                                })
                              }
                              className="block w-full min-w-0 h-[44px] px-3.5 text-[#0f244a] dark:text-[#f8fafc] bg-white dark:bg-[#0b1120] border-[1.5px] border-[#d1dced] dark:border-[#334155] rounded-[10px] outline-none text-[13.5px] font-medium transition-[border-color,box-shadow] duration-200 hover:border-[#94a3b8] focus:border-[#2563eb] dark:focus:border-[#3b82f6] focus:shadow-[0_0_0_3.5px_rgba(37,99,235,0.14)] dark:focus:shadow-[0_0_0_3.5px_rgba(59,130,246,0.25)]"
                            />
                          </div>

                          {dateError && editing === row.id && (
                            <p className="pi-error mt-2 text-[#ef4444] text-[11.5px] font-medium leading-[1.5]" role="alert">
                              {dateError}
                            </p>
                          )}

                          <div className="pi-editor-actions flex items-center justify-between mt-1">
                            <button
                              type="button"
                              className="pi-btn pi-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-white bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] border-none rounded-[10px] text-[12.5px] font-[650] shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition-all duration-200 hover:from-[#1d4ed8] hover:to-[#1e40af] hover:-translate-y-[1.5px] hover:shadow-[0_6px_16px_rgba(37,99,235,0.35)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px] cursor-pointer"
                              onClick={() => finishEditing(row)}
                            >
                              <Check size={15} />
                              Done
                            </button>

                            <button
                              type="button"
                              className="pi-icon-btn pi-delete grid place-items-center w-[34px] h-[34px] shrink-0 p-0 text-[#ef4444] bg-[#fef2f2] dark:bg-[#ef4444]/10 rounded-lg cursor-pointer transition-all duration-150 hover:text-[#dc2626] hover:bg-[#fee2e2] dark:hover:bg-[#ef4444]/20 focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
                              aria-label={`Delete date ${index + 1}`}
                              onClick={() => removeDate(row.id)}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <DateIcon type={row.type} />

                          <div className="pi-date-summary flex flex-1 flex-col gap-0.5 min-w-0 [overflow-wrap:anywhere]">
                            <b className="text-[#0f244a] dark:text-[#f8fafc] text-[13px] font-[650]">
                              {row.type === "Custom Date"
                                ? row.label || "Custom Date"
                                : row.type}
                            </b>
                            <span className="text-[#64748b] dark:text-[#94a3b8] text-[12px]">{formatDate(row.date)}</span>
                          </div>

                          <button
                            type="button"
                            className="pi-icon-btn grid place-items-center w-[34px] h-[34px] shrink-0 p-0 text-[#475569] bg-[#f1f5f9] border-none rounded-lg cursor-pointer transition-all duration-150 hover:text-[#0f172a] hover:bg-[#e2e8f0] dark:bg-[#334155] dark:text-[#f8fafc] dark:hover:bg-[#475569] focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
                            aria-label={`Edit date ${index + 1}`}
                            onClick={() => {
                              setEditing(row.id);
                              setDateError("");
                            }}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            className="pi-icon-btn pi-delete grid place-items-center w-[34px] h-[34px] shrink-0 p-0 text-[#ef4444] bg-[#fef2f2] dark:bg-[#ef4444]/10 rounded-lg cursor-pointer transition-all duration-150 hover:text-[#dc2626] hover:bg-[#fee2e2] dark:hover:bg-[#ef4444]/20 focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
                            aria-label={`Delete date ${index + 1}`}
                            onClick={() => removeDate(row.id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="pi-btn pi-close-drawer w-full mt-3.5 inline-flex items-center justify-center gap-[7px] min-h-[38px] px-3.5 py-2 text-[#2563eb] dark:text-[#60a5fa] bg-white dark:bg-[#1e293b] border-[1.5px] border-[#bfdbfe] dark:border-[#3b82f6] rounded-[10px] text-[12.5px] font-[650] cursor-pointer shadow-[0_2px_6px_rgba(37,99,235,0.05)] transition-all duration-200 hover:bg-[#eff6ff] dark:hover:bg-[#2563eb20] hover:border-[#93c5fd] hover:-translate-y-[1.5px] hover:shadow-[0_4px_12px_rgba(37,99,235,0.12)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-[#2563eb] focus-visible:outline-offset-[2.5px]"
                onClick={() => setDrawerOpen(false)}
              >
                Close
              </button>
            </dialog>
          </section>
        )}
      </div>
    </div>
  );
}
