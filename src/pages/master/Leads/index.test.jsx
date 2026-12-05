import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { LeadsPage } from "./index";
import { leadsApi } from "../../../api/leads.api";

vi.mock("../../../api/leads.api", () => ({ leadsApi: { list: vi.fn(), removeAdmin: vi.fn(), updateAdmin: vi.fn() } }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock("../../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));

const lead = { id: "employee-lead", email: "lead@example.com", owner: { name: "Employee" }, createdAt: "2026-10-14T00:00:00Z" };
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true,
    value: function () { this.setAttribute("open", ""); } });
  vi.clearAllMocks();
  leadsApi.list.mockResolvedValue({ leads: [lead] });
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

test("edit saves employee lead through the admin endpoint without altering sending settings", async () => {
  leadsApi.updateAdmin.mockImplementation(async () => {
    leadsApi.list.mockResolvedValue({ leads: [{ ...lead, firstName: "Ana" }] });
    return { success: true };
  });
  render(<LeadsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Edit lead lead@example.com" }));
  expect(screen.getByLabelText("First name")).toHaveValue("");
  fireEvent.change(screen.getByLabelText("First name"), { target: { value: "Ana" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(leadsApi.updateAdmin).toHaveBeenCalledWith("employee-lead", {
    email: "lead@example.com", firstName: "Ana", lastName: "", company: "",
  }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(await screen.findByText("Ana")).toBeInTheDocument();
});

test("cancelled edit makes no request and failed save retains entered values for retry", async () => {
  leadsApi.updateAdmin.mockRejectedValue(new Error("Email already exists."));
  render(<LeadsPage />);
  const edit = await screen.findByRole("button", { name: "Edit lead lead@example.com" });
  fireEvent.click(edit);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(leadsApi.updateAdmin).not.toHaveBeenCalled();
  fireEvent.click(edit);
  fireEvent.change(screen.getByLabelText("First name"), { target: { value: "Ana" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Email already exists.");
  expect(screen.getByLabelText("First name")).toHaveValue("Ana");
  expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); delete HTMLDialogElement.prototype.showModal; });

test("admin delete calls the company endpoint and refreshes the list", async () => {
  leadsApi.removeAdmin.mockImplementation(async () => {
    leadsApi.list.mockResolvedValue({ leads: [] });
    return { success: true };
  });
  render(<LeadsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete lead lead@example.com" }));
  await waitFor(() => expect(leadsApi.removeAdmin).toHaveBeenCalledWith("employee-lead"));
  await waitFor(() => expect(screen.queryByRole("button", { name: "Delete lead lead@example.com" })).not.toBeInTheDocument());
  expect(leadsApi.list).toHaveBeenCalledTimes(2);
});

test("cancelled confirmation never deletes the lead", async () => {
  window.confirm.mockReturnValue(false);
  render(<LeadsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete lead lead@example.com" }));
  expect(leadsApi.removeAdmin).not.toHaveBeenCalled();
  expect(screen.getByText("lead@example.com")).toBeInTheDocument();
});

test("delete rejection displays the error and retains the lead", async () => {
  leadsApi.removeAdmin.mockRejectedValue(new Error("You do not have permission to perform this action."));
  render(<LeadsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Delete lead lead@example.com" }));
  expect(await screen.findByText("You do not have permission to perform this action.")).toBeInTheDocument();
  expect(screen.getByText("lead@example.com")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Delete lead lead@example.com" })).toBeEnabled();
});
