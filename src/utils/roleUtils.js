export const isAdministrator = (user) =>
  String(user?.role || "").toLowerCase() === "administrator";
