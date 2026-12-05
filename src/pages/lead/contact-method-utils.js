export const emailTypes = ["Work", "Personal", "Other"];
export const phoneTypes = ["Mobile", "Office", "Home", "Other"];
export const countryCodes = ["+91", "+1", "+44", "+971"];
export const contactKey = (row, email) =>
  email
    ? row.value.trim().toLowerCase()
    : row.dial + row.value.replace(/\D/g, "");
export function validateContact(row, rows, email) {
  const value = row.value.trim();
  if (email) {
    if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      return "Enter a valid email address.";
    if (!emailTypes.includes(row.type) && row.type !== "Primary") return "Choose an email type.";
  } else {
    const digits = value.replace(/\D/g, "");
    if (!/^\d{10}$/.test(digits))
      return "Enter a valid 10-digit phone number.";
    if (!countryCodes.includes(row.dial) || (!phoneTypes.includes(row.type) && row.type !== "WhatsApp"))
      return "Choose a country code and number type.";
  }
  if (
    rows.some(
      (item) =>
        item.id !== row.id &&
        contactKey(item, email) === contactKey(row, email),
    )
  )
    return email
      ? "This email address is already added."
      : "This phone number is already added.";
  return "";
}
export function normalizePrimary(rows) {
  if (!rows.length) return [];
  const primary = rows.find((row) => row.primary) || rows[0];
  return rows.map((row) => ({ ...row, primary: row.id === primary.id }));
}
