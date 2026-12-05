import { repeatedPreviewRows } from "./preview-repeatable-values";
import { UserRound } from "lucide-react";

export default function IphoneContactPreview({
  sections = [],
  values = {},
  name,
  initials,
  leadId,
  profilePhoto,
  methods = {},
}) {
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

  // 5. Any other active groups (e.g. social, additional/notes, calling, etc.)
  const otherGroups = sections.filter(
    (g) => !["person", "contact", "company", "address"].includes(g.id),
  );

  const displayGroups = [
    {
      id: "person",
      title: "Personal Information",
      fields: personalFields,
    },
    {
      id: "contact",
      title: "Contact Details",
      fields: contactFields,
    },
    {
      id: "company",
      title: "Company Information",
      fields: companyFields,
    },
    {
      id: "address",
      title: "Address Details",
      fields: addressFields,
    },
    ...otherGroups.map((g) => ({
      id: g.id,
      title: g.title,
      fields: g.fields.filter(
        (field) => field !== "Lead ID" && field !== "Full Name",
      ),
    })),
  ].filter((group) => group.fields.length > 0);

  const label = (field) =>
    field === "Contact"
      ? "Mobile"
      : field === "Company Name"
        ? "Company"
        : field === "Special Date"
          ? "Important Dates"
          : field.replace(" URL", "");

  const displayValue = (field) =>
    /Date|Birth/.test(field) && /^\d{4}-\d{2}-\d{2}$/.test(values[field] || "")
      ? values[field].split("-").reverse().join("-")
      : values[field]?.trim();

  const renderFieldRow = (field) => {
    const repeated = repeatedPreviewRows(field, values, methods);
    if (repeated)
      return repeated.map((item) => (
        <div
          className="crm-contact-clean-row py-2 transition-colors duration-150"
          key={item.key}
        >
          <span className="block text-[#8e8e93] text-[10.5px] leading-tight font-medium tracking-tight mb-0.5">
            {item.label}
          </span>
          <p
            className={`m-0 text-[13.5px] leading-snug font-normal tracking-tight whitespace-pre-wrap [overflow-wrap:anywhere] ${
              !item.value
                ? "text-[#c7c7cc] dark:text-[#636366]"
                : "text-black dark:text-white"
            }`}
          >
            {item.value || "Not specified"}
          </p>
        </div>
      ));
    return (
      <div
        className="crm-contact-clean-row py-2 transition-colors duration-150"
        key={field}
      >
        <span className="block text-[#8e8e93] text-[10.5px] leading-tight font-medium tracking-tight mb-0.5">
          {label(field)}
        </span>
        <p
          className={`m-0 text-[13.5px] leading-snug font-normal tracking-tight whitespace-pre-wrap [overflow-wrap:anywhere] ${
            !displayValue(field)
              ? "text-[#c7c7cc] dark:text-[#636366]"
              : "text-black dark:text-white"
          }`}
        >
          {displayValue(field) || "Not specified"}
        </p>
      </div>
    );
  };

  const subtitle = [values["Designation"], values["Company Name"]]
    .filter(Boolean)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="crm-iphone-edit bg-[#f2f2f7] dark:bg-black font-[-apple-system,BlinkMacSystemFont,'SF_Pro_Text','SF_Pro_Display','SF_Pro','Inter',-system-ui,sans-serif] antialiased subpixel-antialiased"
      aria-label="Live contact preview"
    >
      <div className="crm-iphone-edit-scroll bg-[#f2f2f7] dark:bg-black px-3 pt-2 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Contact Photo & Headline */}
        <div className="crm-iphone-photo flex flex-col items-center py-3.5 pb-2.5 gap-0">
          <div
            className="crm-iphone-photo-circle w-[72px] h-[72px] rounded-full bg-gradient-to-b from-[#9ab5db] to-[#688cb8] text-white text-[28px] font-semibold tracking-[-0.5px] shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.45),0_4px_14px_rgba(66,88,133,0.16)] grid place-items-center overflow-hidden mt-0.5"
            aria-hidden="true"
          >
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Lead profile"
                className="w-full h-full object-cover rounded-[inherit]"
              />
            ) : (
              initials || (
                <UserRound
                  className="crm-avatar-placeholder block text-white opacity-95"
                  size={38}
                  strokeWidth={1.4}
                />
              )
            )}
          </div>
          <h3 className="mt-2 text-black dark:text-white text-[19px] font-bold tracking-tight leading-tight text-center [overflow-wrap:anywhere] max-w-full m-0">
            {name}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[#8e8e93] text-[12px] font-normal tracking-tight text-center [overflow-wrap:anywhere] m-0">
              {subtitle}
            </p>
          )}
        </div>

        {/* Contact Field Groups */}
        {displayGroups.map((group) => (
          <div className="crm-iphone-group mb-2.5" key={group.id}>
            <h4 className="crm-iphone-group-heading text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73] dark:text-[#8e8e93] px-3.5 mb-1 leading-normal m-0">
              {group.title}
            </h4>
            <div className="crm-contact-clean-group bg-white dark:bg-[#1c1c1e] border border-black/6 dark:border-white/10 rounded-[12px] px-3.5 mb-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)] overflow-hidden divide-y divide-[#e5e5ea] dark:divide-white/10">
              {group.fields.map((field) => renderFieldRow(field))}
            </div>
          </div>
        ))}

        {/* Footer Lead ID */}
        {allFields.has("Lead ID") && (
          <div className="crm-iphone-lead-id mt-3 mb-2 text-center text-[10.5px] text-[#8e8e93] dark:text-[#636366] tracking-[0.1px] font-normal">
            Lead ID{" "}
            <span className="text-[#636366] dark:text-[#8e8e93] font-medium">
              {leadId}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
