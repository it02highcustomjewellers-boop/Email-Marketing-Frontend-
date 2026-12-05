import { apiRequest } from "./api";
import * as Icons from "lucide-react";

export function createDefaultSchema() {
  return { fields: [
    { id: "fullName", label: "Full Name", type: "text", required: true, showInForm: true },
    { id: "company", label: "Company", type: "text", showInForm: true },
    { id: "email", label: "Email", type: "email", showInForm: true },
    { id: "phone", label: "Phone", type: "tel", showInForm: true },
  ], categories: [] };
}
export async function loadPublishedSchema(version) {
  const suffix = version ? `?version=${encodeURIComponent(version)}` : "";
  const result = await apiRequest(`/lead-form${suffix}`).catch(() => ({}));
  return { schema: result?.schema || createDefaultSchema(), version: result?.version || version || 1 };
}
export function isFieldVisible(field, values = {}) {
  if (field?.showInForm === false || field?.hidden) return false;
  if (!field?.parentField || !field?.parentValue) return true;
  return values[field.parentField] === field.parentValue;
}
export const resolveIcon = (name) => Icons[name] || Icons.FileText;
export function buildSubmissionPayload(schema, values, extras = {}) {
  const data = Object.fromEntries(Object.entries(values || {}).filter(([, value]) => value !== undefined && value !== ""));
  return { ...data, data, formVersion: extras.schemaVersion || schema?.version, ...extras };
}
