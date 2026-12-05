import { useRef } from "react";
import {
  UserRound,
  Phone,
  Mail,
  CalendarDays,
  Cake,
  Building2,
  BriefcaseBusiness,
  Globe2,
  MapPin,
  FileText,
  Share2,
  Info,
  ArrowLeft,
  Signal,
  Wifi,
  Battery,
  MessageCircle,
} from "lucide-react";
import { repeatedPreviewRows } from "./preview-repeatable-values";

const iconFor = (field) => {
  if (/Email/i.test(field)) return Mail;
  if (/WhatsApp/i.test(field)) return MessageCircle;
  if (/Contact|Phone|Calling|Mobile|Number/i.test(field)) return Phone;
  if (/Birth|Cake/i.test(field)) return Cake;
  if (/Date/i.test(field)) return CalendarDays;
  if (/Company|Business/i.test(field)) return Building2;
  if (/Designation|Industry|Role|Job/i.test(field)) return BriefcaseBusiness;
  if (/Website|URL|Link/i.test(field)) return Globe2;
  if (/Address|City|Country|State|Street|Area|Zip|Pincode/i.test(field))
    return MapPin;
  if (/Notes|Remarks|Conversation|Description/i.test(field)) return FileText;
  if (/Share|Social|LinkedIn|Facebook|Twitter|Instagram/i.test(field))
    return Share2;
  if (/Name|Gender|Person|Father|Mother|Spouse/i.test(field)) return UserRound;
  return Info;
};

const toneFor = (field) => {
  if (/Email/i.test(field)) return "blue";
  if (/WhatsApp/i.test(field)) return "green";
  if (/Contact|Phone|Calling|Mobile|Number/i.test(field)) return "emerald";
  if (/Birth|Cake/i.test(field)) return "rose";
  if (/Date/i.test(field)) return "pink";
  if (/Company|Business/i.test(field)) return "indigo";
  if (/Designation|Industry|Role/i.test(field)) return "sky";
  if (/Website|URL|Link/i.test(field)) return "cyan";
  if (/Address|City|Country|State|Street|Area|Zip|Pincode/i.test(field))
    return "orange";
  if (/Notes|Remarks|Conversation/i.test(field)) return "amber";
  if (/Name|Gender|Person/i.test(field)) return "violet";
  return "slate";
};

const CHIP_TONE_CLASSES = {
  blue: "bg-[#eff6ff] text-[#1d4ed8] border border-[#dbeafe] dark:bg-[rgba(37,99,235,0.2)] dark:border-[rgba(59,130,246,0.3)] dark:text-[#93c5fd]",
  violet:
    "bg-[#faf5ff] text-[#6d28d9] border border-[#f3e8ff] dark:bg-[rgba(139,92,246,0.2)] dark:border-[rgba(167,139,250,0.3)] dark:text-[#c4b5fd]",
  indigo:
    "bg-[#eef2ff] text-[#4338ca] border border-[#e0e7ff] dark:bg-[rgba(99,102,241,0.2)] dark:border-[rgba(129,140,248,0.3)] dark:text-[#a5b4fc]",
  emerald:
    "bg-[#ecfdf5] text-[#047857] border border-[#d1fae5] dark:bg-[rgba(16,185,129,0.2)] dark:border-[rgba(52,211,153,0.3)] dark:text-[#6ee7b7]",
  slate:
    "bg-[#f1f5f9] text-[#475569] border border-[#e2e8f0] dark:bg-[rgba(148,163,184,0.15)] dark:border-[rgba(148,163,184,0.25)] dark:text-[#cbd5e1]",
};

const ROW_ICON_TONE_CLASSES = {
  blue: "bg-[#eff6ff] text-[#2563eb] dark:bg-[#282a32] dark:text-[#60a5fa]",
  green: "bg-[#f0fdf4] text-[#16a34a] dark:bg-[#282a32] dark:text-[#4ade80]",
  emerald: "bg-[#ecfdf5] text-[#059669] dark:bg-[#282a32] dark:text-[#34d399]",
  violet: "bg-[#f5f3ff] text-[#7c3aed] dark:bg-[#282a32] dark:text-[#a78bfa]",
  indigo: "bg-[#eef2ff] text-[#4f46e5] dark:bg-[#282a32] dark:text-[#818cf8]",
  sky: "bg-[#f0f9ff] text-[#0284c7] dark:bg-[#282a32] dark:text-[#38bdf8]",
  cyan: "bg-[#ecfeff] text-[#0891b2] dark:bg-[#282a32] dark:text-[#22d3ee]",
  rose: "bg-[#fff1f2] text-[#e11d48] dark:bg-[#282a32] dark:text-[#fb7185]",
  pink: "bg-[#fdf2f8] text-[#db2777] dark:bg-[#282a32] dark:text-[#f472b6]",
  orange: "bg-[#fff7ed] text-[#ea580c] dark:bg-[#282a32] dark:text-[#fb923c]",
  amber: "bg-[#fefce8] text-[#ca8a04] dark:bg-[#282a32] dark:text-[#facc15]",
  slate: "bg-[#f1f5f9] text-[#475569] dark:bg-[#282a32] dark:text-[#94a3b8]",
};

export default function AndroidContactPreview({
  sections = [],
  values = {},
  name,
  initials,
  leadId,
  profilePhoto,
  methods = {},
}) {
  const scrollRef = useRef(null);

  const allFields = new Set(sections.flatMap((group) => group.fields));

  // 1. Personal Information Group
  const personalGroup = sections.find((g) => g.id === "person");
  const personalFields = personalGroup
    ? personalGroup.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      )
    : [];

  // 2. Contact Details Group
  const contactGroup = sections.find((g) => g.id === "contact");
  const contactFields = contactGroup
    ? contactGroup.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      )
    : [];

  // 3. Company Information Group
  const companyGroup = sections.find((g) => g.id === "company");
  const companyFields = companyGroup
    ? companyGroup.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      )
    : [];

  // 4. Address Information Group
  const addressGroup = sections.find((g) => g.id === "address");
  const addressFields = addressGroup
    ? addressGroup.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      )
    : [];

  // 5. Any other active groups
  const otherGroups = sections.filter(
    (g) => !["person", "contact", "company", "address"].includes(g.id),
  );

  const displayGroups = [
    {
      id: "contact",
      title: "Contact info",
      tone: "blue",
      headingIcon: Phone,
      fields: contactFields,
    },
    {
      id: "person",
      title: "Personal details",
      tone: "violet",
      headingIcon: UserRound,
      fields: personalFields,
    },
    {
      id: "company",
      title: "Company details",
      tone: "indigo",
      headingIcon: Building2,
      fields: companyFields,
    },
    {
      id: "address",
      title: "Address details",
      tone: "emerald",
      headingIcon: MapPin,
      fields: addressFields,
    },
    ...otherGroups.map((g) => ({
      id: g.id,
      title: g.title,
      tone: "slate",
      headingIcon: Info,
      fields: g.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      ),
    })),
  ].filter((group) => group.fields.length > 0);

  // Compute clean name from parts if Full Name is not explicitly set
  const firstName = values["First Name"]?.trim() || "";
  const middleName = values["Middle Name"]?.trim() || "";
  const lastName = values["Last Name"]?.trim() || "";
  const nameFromParts = [firstName, middleName, lastName]
    .filter(Boolean)
    .join(" ");

  const resolvedName =
    (name && name !== "Full Name" ? name.trim() : "") ||
    values["Full Name"]?.trim() ||
    nameFromParts ||
    "New Lead";

  const resolvedInitials =
    (initials && initials !== "FN" && name !== "Full Name"
      ? initials
      : firstName || lastName
        ? (firstName[0] || "") + (lastName[0] || "")
        : resolvedName
            .split(/\s+/)
            .map((p) => p[0])
            .filter(Boolean)
            .slice(0, 2)
            .join("")
    ).toUpperCase() || "NL";

  const designation = values["Designation"]?.trim();
  const company = values["Company Name"]?.trim();
  const subtitle = [designation, company].filter(Boolean).join(" • ");

  const handleWheel = (e) => {
    if (scrollRef.current && !scrollRef.current.contains(e.target)) {
      scrollRef.current.scrollTop += e.deltaY;
    }
  };

  return (
    <div
      className="android-contact flex flex-col w-full h-full max-h-full min-h-0 flex-1 p-0 text-[#1a1c1e] dark:text-[#e2e2e6] font-['Roboto','Google_Sans',system-ui,-apple-system,sans-serif] box-border overflow-hidden relative bg-[#f8fafd] dark:bg-[#121318]"
      aria-label="Android contact preview"
      onWheel={handleWheel}
    >
      {/* Android Status Bar with Punch Hole Camera */}
      <div
        className="android-status-bar flex justify-between items-center h-[34px] min-h-[34px] px-4 pt-2 pb-0 text-[#1a1c1e] dark:text-[#e2e2e6] relative box-border shrink-0 bg-[#f8fafd] dark:bg-[#121318] z-10 select-none"
        aria-hidden="true"
      >
        <span className="android-status-time text-[12px] font-semibold font-['Roboto',sans-serif] tracking-[-0.1px] text-[#1a1c1e] dark:text-[#e2e2e6]">
          9:41
        </span>
        <div className="android-camera-wrap absolute top-[9px] left-1/2 -translate-x-1/2 w-3 h-3 grid place-items-center pointer-events-none">
          <span className="android-camera-icon w-[11px] h-[11px] bg-black rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.4),inset_0_0_2px_rgba(255,255,255,0.1)]" />
          <span className="android-camera-lens-glint absolute top-[2.5px] right-[2.5px] w-[2.5px] h-[2.5px] bg-[#60a5fa]/70 rounded-full blur-[0.2px]" />
        </div>
        <span className="android-status-icons flex items-center gap-[5px] text-[#1a1c1e] dark:text-[#e2e2e6]">
          <Signal size={12} strokeWidth={2.4} />
          <span className="android-network-badge text-[9px] font-bold leading-none py-px px-[3px] rounded-[3px] bg-black/8 dark:bg-white/12 text-[#1a1c1e] dark:text-[#e2e2e6] tracking-[-0.2px]">
            5G
          </span>
          <Wifi size={13} strokeWidth={2.4} />
          <Battery size={14} strokeWidth={2.4} />
        </span>
      </div>

      {/* Clean Top App Bar without star, edit, or triple dot */}
      <header className="android-contact-appbar flex items-center gap-2 h-12 min-h-12 pt-0.5 px-2.5 pb-1 text-[#1a1c1e] dark:text-[#e2e2e6] shrink-0 bg-[#f8fafd] dark:bg-[#121318] z-10 box-border border-b border-black/4 dark:border-white/8">
        <button
          type="button"
          className="android-appbar-btn grid place-items-center w-9 h-9 p-0 border-0 rounded-full bg-transparent text-[#444746] dark:text-[#c4c7c5] cursor-pointer transition-all duration-150 hover:bg-black/6 dark:hover:bg-white/8 hover:text-[#1a1c1e] dark:hover:text-white active:scale-90"
          aria-label="Back"
        >
          <ArrowLeft size={19} strokeWidth={2.2} />
        </button>
        <div className="android-appbar-text flex-1">
          <span className="android-appbar-title text-base font-semibold font-['Roboto',sans-serif] text-[#1a1c1e] dark:text-[#e2e2e6] tracking-[-0.15px]">
            Contact
          </span>
        </div>
      </header>

      {/* Scrollable Material 3 Contact Content Area (Scrollbar completely hidden) */}
      <div
        className="android-contact-scroll flex-auto min-h-0 h-full w-full overflow-y-auto overflow-x-hidden px-3 pt-2 pb-5 box-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden overscroll-y-contain focus-visible:outline-none"
        ref={scrollRef}
        tabIndex={0}
        role="region"
        aria-label="Contact information list"
      >
        {/* Contact Identity Hero Profile */}
        <div className="android-contact-identity flex flex-col items-center text-center px-1.5 pt-3 pb-[18px]">
          <div className="android-avatar-wrapper relative inline-block mt-0.5">
            <div className="android-contact-avatar grid place-items-center w-[86px] h-[86px] overflow-hidden rounded-full bg-gradient-to-br from-[#4285f4] via-[#1a73e8] to-[#0d47a1] text-white text-[32px] font-semibold font-['Roboto',sans-serif] tracking-[-0.5px] shadow-[0_8px_24px_-4px_rgba(26,115,232,0.32),inset_0_1px_1.5px_rgba(255,255,255,0.4)] dark:shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)] border-[2.5px] border-white dark:border-[#121318] transition-transform duration-200">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={resolvedName}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                resolvedInitials || <UserRound size={44} strokeWidth={1.5} />
              )}
            </div>
            <span className="android-avatar-badge absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[#10b981] border-[2.5px] border-white dark:border-[#121318] shadow-[0_1px_3px_rgba(0,0,0,0.15)]" />
          </div>

          <h3 className="android-contact-name text-[21px] font-[650] font-['Roboto',sans-serif] leading-[1.25] tracking-[-0.3px] mt-3 mb-[3px] text-[#1a1c1e] dark:text-[#f8fafc] [overflow-wrap:anywhere] max-w-full">
            {resolvedName}
          </h3>

          {subtitle ? (
            <p className="android-contact-subtitle mt-0.5 text-[#444746] dark:text-[#9ca3af] text-[13.5px] font-[450] font-['Roboto',sans-serif] inline-flex items-center justify-center gap-1.5 flex-wrap [overflow-wrap:anywhere]">
              {designation && (
                <span className="android-role">{designation}</span>
              )}
              {designation && company && (
                <span className="android-dot text-[#9ca3af] text-[11px]">
                  •
                </span>
              )}
              {company && <span className="android-company">{company}</span>}
            </p>
          ) : (
            <span className="android-status-pill inline-flex items-center py-0.5 px-2.5 rounded-xl bg-[#eef7ee] dark:bg-[#10b981]/20 text-[#1b8738] dark:text-[#34d399] text-[11px] font-semibold mt-1 tracking-[0.1px]">
              Active Contact
            </span>
          )}
        </div>

        {/* Material 3 Contact Cards */}
        {displayGroups.map((group) => {
          const GroupIcon = group.headingIcon || Info;
          const chipClasses =
            CHIP_TONE_CLASSES[group.tone] || CHIP_TONE_CLASSES.slate;
          return (
            <section
              className="android-contact-card p-3 pb-3.5 border border-[#e7ebf3] dark:border-[#2b2d35] rounded-[20px] bg-white dark:bg-[#1c1d22] shadow-[0_2px_8px_rgba(15,23,42,0.03)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.3)] mb-3 box-border transition-all duration-150 hover:shadow-[0_4px_14px_rgba(15,23,42,0.05)] dark:hover:border-[#383b45] dark:hover:shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
              key={group.id}
            >
              <header className="android-card-header flex items-center mb-2.5">
                <span
                  className={`android-card-chip inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-[11.5px] font-semibold font-['Roboto',sans-serif] tracking-[0.1px] ${chipClasses}`}
                >
                  <GroupIcon size={13} strokeWidth={2.4} />
                  <span>{group.title}</span>
                </span>
              </header>

              <div className="android-card-list flex flex-col divide-y divide-[#f1f4f8] dark:divide-[#282a32]">
                {group.fields.flatMap((field) => {
                  const rows = repeatedPreviewRows(field, values, methods) || [
                    {
                      key: field,
                      label:
                        field === "Contact"
                          ? "Mobile"
                          : field === "Company Name"
                            ? "Company"
                            : field === "Special Date"
                              ? "Important Dates"
                              : field.replace(" URL", ""),
                      value:
                        /Date|Birth/.test(field) &&
                        /^\d{4}-\d{2}-\d{2}$/.test(values[field] || "")
                          ? values[field].split("-").reverse().join("-")
                          : values[field],
                    },
                  ];
                  const Icon = iconFor(field);
                  const tone = toneFor(field);
                  const iconClasses =
                    ROW_ICON_TONE_CLASSES[tone] || ROW_ICON_TONE_CLASSES.slate;

                  return rows.map((row) => (
                    <div
                      className="android-contact-row flex items-center gap-3 py-2 min-h-11 first:pt-0.5 last:pb-0"
                      key={row.key}
                    >
                      <div
                        className={`android-row-icon grid place-items-center w-9 h-9 rounded-[11px] shrink-0 transition-transform duration-150 ${iconClasses}`}
                      >
                        <Icon size={17} strokeWidth={2.2} />
                      </div>
                      <div className="android-row-content flex-1 min-w-0">
                        <span className="android-row-label block text-[10px] font-semibold uppercase tracking-[0.4px] text-[#64748b] dark:text-[#9ca3af] font-['Roboto',sans-serif] mb-0.5">
                          {row.label}
                        </span>
                        <div className="android-contact-value block w-full">
                          <p
                            className={`m-0 text-sm font-[550] leading-[1.35] font-['Roboto','Google_Sans',system-ui,sans-serif] [word-break:break-word] [overflow-wrap:break-word] ${
                              !row.value
                                ? "text-[#94a3b8] dark:text-[#64748b] text-[13px] italic font-normal"
                                : "text-[#0f172a] dark:text-[#f8fafc]"
                            }`}
                          >
                            {row.value || "Not specified"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ));
                })}
              </div>
            </section>
          );
        })}

        {/* Lead ID Tag */}
        {allFields.has("Lead ID") && leadId && (
          <div className="android-lead-id-wrap flex justify-center mt-4 mb-1">
            <span className="android-lead-id-pill inline-flex items-center gap-1.5 py-1 px-3 rounded-full bg-[#eef2f7] dark:bg-[#1c1d22] border border-transparent dark:border-[#2b2d35] text-[#475569] dark:text-[#9ca3af] text-[11px] font-medium font-['Roboto',sans-serif] tracking-[0.1px] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <span className="android-lead-id-dot w-1.5 h-1.5 rounded-full bg-[#3b82f6]" />
              Lead ID{" "}
              <b className="text-[#1e293b] dark:text-[#f8fafc] font-semibold">
                {leadId}
              </b>
            </span>
          </div>
        )}
      </div>

      {/* Android Gesture Navigation Bar Pill */}
      <div
        className="android-bottom-bar group shrink-0 w-full pt-1.5 pb-1.25 bg-[#f8fafd] dark:bg-[#121318] flex justify-center items-center z-10 box-border"
        aria-hidden="true"
      >
        <div className="android-gesture-pill w-[72px] h-1 rounded-full bg-[#1e293b] dark:bg-white opacity-75 dark:opacity-60 mx-auto transition-all duration-150 group-hover:opacity-95 group-hover:w-20" />
      </div>
    </div>
  );
}
