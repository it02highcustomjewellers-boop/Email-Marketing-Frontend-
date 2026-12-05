/** Expand repeatable form values into separate preview rows. */
export function formatPreviewValue(value) {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value))
    return value.map(formatPreviewValue).filter(Boolean).join(", ");
  if (typeof value === "object")
    return Object.entries(value)
      .map(([key, item]) => {
        const formatted = formatPreviewValue(item);
        return formatted ? `${key}: ${formatted}` : "";
      })
      .filter(Boolean)
      .join(", ");
  return String(value);
}

export function repeatedPreviewRows(field, values, methods = {}) {
  if (field === "Email") {
    const rows = (methods.emails || []).filter((row) => row.value?.trim());
    if (rows.length)
      return rows.map((row, index) => ({
        key: "email-" + (row.id || index),
        label: row.primary ? "Primary Email" : (row.type || "Other") + " Email",
        value: row.value.trim(),
      }));
  }
  if (field === "Contact") {
    const rows = (methods.phones || []).filter((row) => row.value?.trim());
    if (rows.length)
      return rows.map((row, index) => ({
        key: "phone-" + (row.id || index),
        label: row.primary
          ? "Primary Number"
          : (row.type || "Mobile") + " Number",
        value: [row.dial, row.value.trim()].filter(Boolean).join(" "),
      }));
  }
  if (
    field === "Special Date" &&
    typeof values[field] === "string" &&
    values[field].trim()
  )
    return values[field]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const match = line.match(/^(.*): (\d{4}-\d{2}-\d{2})$/);
        return {
          key: "date-" + index,
          label: match ? match[1] : "Important Date",
          value: match ? match[2].split("-").reverse().join("-") : line,
        };
      });
  return null;
}
