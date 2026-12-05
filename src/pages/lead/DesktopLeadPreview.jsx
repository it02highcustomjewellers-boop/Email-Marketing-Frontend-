import { repeatedPreviewRows } from "./preview-repeatable-values";
import {
  Eye,
  UserRound,
  Phone,
  Building2,
  Share2,
  Hash,
  Mail,
  CalendarDays,
  Globe2,
  MapPin,
  BriefcaseBusiness,
  Heart,
} from "lucide-react";

const iconFor = (field) =>
  field === "Lead ID"
    ? Hash
    : /Email/.test(field)
      ? Mail
      : /Date|Birth/.test(field)
        ? CalendarDays
        : /Contact|Number|WhatsApp|Calling/.test(field)
          ? Phone
          : /URL|Website/.test(field)
            ? Globe2
            : /Address|City|State|Country|Street|Area|Zip/.test(field)
              ? MapPin
              : /Company|Business/.test(field)
                ? Building2
                : /Marital/.test(field)
                  ? Heart
                  : /Designation|Industry/.test(field)
                    ? BriefcaseBusiness
                    : UserRound;

function safeLink(value) {
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : "https://" + value,
    );
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

const SECTION_THEMES = {
  contact: {
    header:
      "bg-gradient-to-r from-[#effcf7] to-[#f0fcf7] dark:from-[#1e293b] dark:to-[#0f172a] dark:border-b dark:border-[#1e293b]",
    icon: "bg-[#ddfae9] text-[#00b295] dark:bg-[rgba(16,185,129,0.2)] dark:text-[#34d399] dark:border dark:border-[rgba(52,211,153,0.3)]",
  },
  company: {
    header:
      "bg-gradient-to-r from-[#fff7ed] to-[#fffaf4] dark:from-[#1e293b] dark:to-[#0f172a] dark:border-b dark:border-[#1e293b]",
    icon: "bg-[#fff0d8] text-[#f59400] dark:bg-[rgba(245,158,11,0.2)] dark:text-[#fbbf24] dark:border dark:border-[rgba(251,191,36,0.3)]",
  },
  social: {
    header:
      "bg-gradient-to-r from-[#f7f1ff] to-[#f8f5ff] dark:from-[#1e293b] dark:to-[#0f172a] dark:border-b dark:border-[#1e293b]",
    icon: "bg-[#ede1ff] text-[#8b35f2] dark:bg-[rgba(139,92,246,0.2)] dark:text-[#a78bfa] dark:border dark:border-[rgba(167,139,250,0.3)]",
  },
  calling: {
    header:
      "bg-gradient-to-r from-[#fffaf5] to-[#fff5ed] dark:from-[#1e293b] dark:to-[#0f172a] dark:border-b dark:border-[#1e293b]",
    icon: "bg-[#ffedd5] text-[#ea580c] dark:bg-[rgba(234,88,12,0.2)] dark:text-[#fb923c] dark:border dark:border-[rgba(251,146,60,0.3)]",
  },
  default: {
    header:
      "bg-gradient-to-r from-[#eff7ff] to-[#f4faff] dark:from-[#1e293b] dark:to-[#0f172a] dark:border-b dark:border-[#1e293b]",
    icon: "bg-[#deedff] text-[#076dff] dark:bg-[rgba(37,99,235,0.2)] dark:text-[#60a5fa] dark:border dark:border-[rgba(96,165,250,0.3)]",
  },
};

export default function DesktopLeadPreview({
  sections,
  values,
  name,
  initials,
  leadId,
  photo,
  methods,
  completed,
  total,
}) {
  const enabled = new Set(sections.flatMap((group) => group.fields));
  const all = sections
    .flatMap((group) => group.fields)
    .filter((field) => field !== "Full Name");

  const standard = [
    {
      id: "quick",
      title: "Quick Info",
      Icon: UserRound,
      fields: all.filter((field) =>
        [
          "Lead ID",
          "First Name",
          "Middle Name",
          "Last Name",
          "Gender",
          "Special Date",
          "Date of Birth",
          "Marital Status",
          "Industry",
          "Designation",
        ].includes(field),
      ),
    },
    {
      id: "contact",
      title: "Contact Information",
      Icon: Phone,
      fields: all.filter((field) =>
        [
          "Email",
          "Contact",
          "WhatsApp",
          "Address",
          "Alternate Number",
        ].includes(field),
      ),
    },
    {
      id: "company",
      title: "Company Information",
      Icon: Building2,
      fields: all.filter((field) =>
        [
          "Company Name",
          "Business Category",
          "Company Type",
          "Company Register No",
          "Website",
        ].includes(field),
      ),
    },
    {
      id: "social",
      title: "Social Media",
      Icon: Share2,
      fields: all.filter((field) =>
        /LinkedIn|Facebook|Instagram|Twitter/.test(field),
      ),
    },
  ];

  const used = new Set(standard.flatMap((group) => group.fields));
  const extra = sections
    .map((group) => ({
      ...group,
      Icon: group.icon || UserRound,
      fields: group.fields.filter(
        (field) => !used.has(field) && field !== "Full Name",
      ),
    }))
    .filter((group) => group.fields.length);

  const renderRow = (field, value, key, label) => {
    const Icon = iconFor(field);
    const link = value && /URL|Website/.test(field) ? safeLink(value) : null;
    return (
      <div
        className="dlp-row grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)] gap-2.5 items-start py-[7px] text-[12px] leading-[1.5]"
        key={key || field}
      >
        <dt className="flex gap-2 items-start text-[#768bb7] dark:text-[#94a3b8] min-w-0">
          <Icon size={15} className="text-[#5273ad] dark:text-[#60a5fa] shrink-0 mt-0.5" />
          <span>
            {label ||
              (field === "Contact"
                ? "Contact Number"
                : field === "Special Date"
                  ? "Important Dates"
                  : field.replace(/ URL$/, ""))}
          </span>
        </dt>
        <dd
          className={`m-0 min-w-0 [overflow-wrap:anywhere] whitespace-pre-wrap ${
            !value
              ? "is-empty italic text-[#93a2bf] dark:text-[#64748b]"
              : "text-[#131941] dark:text-[#f8fafc]"
          }`}
        >
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0873ff] dark:text-[#60a5fa] underline"
            >
              {value}
            </a>
          ) : (
            value || "Not specified"
          )}
        </dd>
      </div>
    );
  };

  return (
    <div className="dlp flex flex-col gap-3 w-full box-border pb-4 text-[#101846]">
      {/* Hidden heading kept for semantic parity */}
      <div className="dlp-heading hidden">
        <span>
          <Eye size={24} />
        </span>
        <div>
          <h2>Lead Preview</h2>
          <p>Live preview of entered details.</p>
        </div>
      </div>

      {/* Person Summary Card */}
      <section className="dlp-person relative flex items-center gap-3.5 min-w-0 w-full box-border p-[14px_16px] rounded-[14px] bg-white dark:bg-[#0f172a] border border-[#e1ebf7] dark:border-[#1e293b] shadow-[0_2px_8px_rgba(16,24,70,0.04)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
        <span className="dlp-avatar grid place-items-center w-[68px] h-[68px] shrink-0 rounded-full bg-[#e6efff] dark:bg-[#1e293b] text-[#5474b8] dark:text-[#93c5fd] text-[29px] font-bold overflow-hidden border-0 dark:border-2 dark:border-[#334155]">
          {photo ? (
            <img src={photo} alt="Lead profile" className="w-full h-full object-cover" />
          ) : (
            initials || <UserRound size={32} />
          )}
        </span>

        <div className="dlp-person-copy flex-1 min-w-0 pt-[22px]">
          <h3 className="text-[20px] tracking-[-0.5px] leading-[1.3] font-[750] text-[#080d3b] dark:text-[#f8fafc] [overflow-wrap:anywhere] m-0 mb-1.5">
            {name}
          </h3>
          {enabled.has("Designation") && (
            <p className="flex items-start gap-1.5 text-[12px] text-[#6980af] dark:text-[#94a3b8] leading-[1.5] my-1 [overflow-wrap:anywhere]">
              <BriefcaseBusiness size={16} className="shrink-0 mt-px text-[#5273ad] dark:text-[#60a5fa]" />
              {values.Designation || "Designation not specified"}
            </p>
          )}
          {enabled.has("Company Name") && (
            <p className="flex items-start gap-1.5 text-[12px] text-[#6980af] dark:text-[#94a3b8] leading-[1.5] my-1 [overflow-wrap:anywhere]">
              <Building2 size={16} className="shrink-0 mt-px text-[#5273ad] dark:text-[#60a5fa]" />
              {values["Company Name"] || "Company not specified"}
            </p>
          )}
        </div>

        <span className="dlp-status absolute right-3 top-3 flex items-center gap-1.5 py-1.5 px-[9px] rounded-[10px] bg-[#e0fbea] dark:bg-[rgba(5,150,105,0.25)] text-[#009e80] dark:text-[#34d399] border-0 dark:border dark:border-[rgba(16,185,129,0.3)] text-[10px] font-semibold">
          <i className="block w-[7px] h-[7px] rounded-full bg-[#0bb89b]" />
          New Lead
        </span>
      </section>

      {/* Categorized Sections */}
      <div className="dlp-sections flex flex-col gap-3 w-full">
        {[...standard, ...extra]
          .filter((group) => group.fields.length)
          .map(({ id, title, Icon, fields }) => {
            const theme = SECTION_THEMES[id] || SECTION_THEMES.default;
            return (
              <section
                className={`dlp-section dlp-${id} pt-2 px-2.5 pb-3 rounded-[14px] bg-white dark:bg-[#0f172a] border border-[#e1ebf7] dark:border-[#1e293b] shadow-[0_2px_8px_rgba(16,24,70,0.04)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.25)] min-w-0 w-full box-border`}
                key={id}
              >
                <header className={`flex items-center gap-3 py-1.5 px-2.5 rounded-[11px] mb-0 ${theme.header}`}>
                  <span className={`grid place-items-center w-9 h-9 rounded-[10px] shrink-0 ${theme.icon}`}>
                    <Icon size={21} />
                  </span>
                  <h3 className="m-0 text-[#080d3b] dark:text-[#f8fafc] text-base font-[750] tracking-[-0.3px]">
                    {title}
                  </h3>
                </header>

                <dl className="mt-1.5 mx-[9px] mb-0 divide-y divide-dashed divide-[#e1e9f8] dark:divide-[#1e293b]">
                  {fields.flatMap((field) => {
                    const repeated = repeatedPreviewRows(field, values, methods);
                    if (repeated)
                      return repeated.map((row) =>
                        renderRow(field, row.value, row.key, row.label),
                      );
                    return [
                      renderRow(
                        field,
                        field === "Lead ID" ? leadId : values[field],
                      ),
                    ];
                  })}
                </dl>
              </section>
            );
          })}
      </div>

      {/* Completion Details Footer */}
      <div
        className="dlp-details flex items-center justify-center gap-2.5 border-[1.5px] border-[#bfdbfe] dark:border-[#334155] rounded-[14px] min-h-[50px] py-3 px-[18px] bg-gradient-to-br from-[#eff6ff] to-[#f8faff] dark:from-[#1e293b] dark:to-[#0f172a] text-[#1d4ed8] dark:text-[#93c5fd] text-[13.5px] font-bold shadow-[0_4px_14px_rgba(37,99,235,0.08)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.3)] mt-1.5 mb-6 w-full box-border cursor-default hover:from-[#e0eeff] hover:to-[#f0f7ff] dark:hover:from-[#1e293b] dark:hover:to-[#0f172a]"
        role="status"
      >
        <Eye size={19} />
        <span>
          All Info{" "}
          <small className="text-[12px] font-semibold text-[#3b82f6] dark:text-[#60a5fa]">
            ({completed}/{total} fields completed)
          </small>
        </span>
      </div>
    </div>
  );
}
