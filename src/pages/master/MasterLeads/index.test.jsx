import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MasterLeadsPage } from "./index";
import { leadsApi } from "../../../api/leads.api";
import { businessTypesApi } from "../../../api/social-links.api";

const permissions = vi.hoisted(() => ({ edit: true }));
vi.mock("../../../api/leads.api", () => ({ leadsApi: { listMine: vi.fn(), update: vi.fn() } }));
vi.mock("../../../api/social-links.api", () => ({ businessTypesApi: { list: vi.fn() } }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: (right) => right === "editLead" && permissions.edit }) }));
vi.mock("../../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
vi.mock("../../../context/ToastContext", () => ({ useToast: () => ({ showToast: vi.fn() }) }));

const lead = { id: "own-lead", email: "lead@example.com", firstName: "Ana", lastName: "—", company: "Shop",
  businessType: "B2C", type: "Email", tracking: false, trackingStatus: "Skip",
  mailTimezone: "Asia/Kolkata", mailLocalTime: "10:00" };
beforeEach(() => {
  vi.clearAllMocks(); permissions.edit = true;
  leadsApi.listMine.mockResolvedValue({ leads: [lead] });
  businessTypesApi.list.mockResolvedValue({ data: [{ name: "B2C" }, { name: "B2B" }, { name: "Custom" }] });
});
afterEach(cleanup);

test("business type persists through the owned-lead API and survives reloading", async () => {
  let complete;
  leadsApi.update.mockImplementation(() => new Promise((resolve) => { complete = resolve; }));
  const view = render(<MasterLeadsPage />);
  const select = await screen.findByRole("combobox", { name: "Business type for lead@example.com" });
  fireEvent.change(select, { target: { value: "Custom" } });
  expect(select).toBeDisabled();
  expect(leadsApi.update).toHaveBeenCalledWith("own-lead", {
    email: lead.email, firstName: "Ana", lastName: "—", company: "Shop", type: "Email", tracking: false,
    mailTimezone: "Asia/Kolkata", mailLocalTime: "10:00", businessType: "Custom",
  });
  leadsApi.listMine.mockResolvedValue({ leads: [{ ...lead, businessType: "Custom" }] });
  complete({ success: true });
  await waitFor(() => expect(select).toBeEnabled());
  expect(select).toHaveValue("Custom");
  view.unmount(); render(<MasterLeadsPage />);
  expect(await screen.findByRole("combobox", { name: "Business type for lead@example.com" })).toHaveValue("Custom");
});

test("save failure retains the old business type and allows retry", async () => {
  leadsApi.update.mockRejectedValue(new Error("Unable to save business type."));
  render(<MasterLeadsPage />);
  const select = await screen.findByRole("combobox", { name: "Business type for lead@example.com" });
  fireEvent.change(select, { target: { value: "B2B" } });
  expect(await screen.findByText("Unable to save business type.")).toBeInTheDocument();
  expect(select).toHaveValue("B2C");
  expect(select).toBeEnabled();
});

test("business type is read-only without edit permission", async () => {
  permissions.edit = false;
  render(<MasterLeadsPage />);
  await screen.findByText("lead@example.com");
  expect(screen.queryByRole("combobox", { name: "Business type for lead@example.com" })).not.toBeInTheDocument();
  expect(leadsApi.update).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Edit email for lead@example.com" })).not.toBeInTheDocument();
});

test.each([
  ["email", "Email", "new@example.com", "email"],
  ["name", "First name", "Anita", "firstName"],
  ["company", "Company", "New Shop", "company"],
])("click-to-edit %s saves and retains other lead fields", async (field, label, value, key) => {
  leadsApi.update.mockImplementation(async (_id, body) => {
    leadsApi.listMine.mockResolvedValue({ leads: [{ ...lead, ...body }] });
    return { success: true };
  });
  render(<MasterLeadsPage />);
  await screen.findByText("lead@example.com");
  fireEvent.click(screen.getByRole("button", { name: `Edit ${field} for lead@example.com` }));
  fireEvent.change(screen.getByLabelText(`${label} for lead@example.com`), { target: { value } });
  fireEvent.submit(screen.getByRole("button", { name: "Save", exact: true }).closest("form"));
  await waitFor(() => expect(leadsApi.update).toHaveBeenCalledWith("own-lead", {
    email: lead.email, firstName: "Ana", lastName: "—", company: "Shop", type: "Email", tracking: false,
    mailTimezone: "Asia/Kolkata", mailLocalTime: "10:00", businessType: "B2C", [key]: value,
  }));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Save", exact: true })).not.toBeInTheDocument());
  expect(screen.getByText(field === "name" ? `${value} —` : value)).toBeInTheDocument();
});

test("Escape cancels inline edit and a rejected save keeps the draft for retry", async () => {
  leadsApi.update.mockRejectedValue(new Error("Email already exists in your leads."));
  render(<MasterLeadsPage />);
  const trigger = await screen.findByRole("button", { name: "Edit email for lead@example.com" });
  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByLabelText("Email for lead@example.com"), { key: "Escape" });
  expect(leadsApi.update).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Email for lead@example.com")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit email for lead@example.com" }));
  fireEvent.change(screen.getByLabelText("Email for lead@example.com"), { target: { value: "duplicate@example.com" } });
  fireEvent.submit(screen.getByRole("button", { name: "Save", exact: true }).closest("form"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Email already exists");
  expect(screen.getByLabelText("Email for lead@example.com")).toHaveValue("duplicate@example.com");
  expect(screen.getByRole("button", { name: "Save", exact: true })).toBeEnabled();
});
