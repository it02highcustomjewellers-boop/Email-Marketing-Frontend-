import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { IntegrationsPage } from "./IntegrationsPage";
import { integrationsApi } from "../../../api/integrations.api";
vi.mock("../../../hooks/useAuth", () => ({ useAuth: () => ({ user: { appRights: { integrations: true } } }) }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock("../../../api/integrations.api", () => ({ integrationsApi: {
  getSendingPreferences: vi.fn(), saveSendingPreferences: vi.fn(),
  getYahooStatus: vi.fn(), connectYahoo: vi.fn(), disconnectYahoo: vi.fn(),
  getSheetsStatus: vi.fn(), connectSheets: vi.fn(), syncSheets: vi.fn(), disconnectSheets: vi.fn(),
  getGmailStatus: vi.fn(), getZohoStatus: vi.fn(), getGoDaddyStatus: vi.fn(),
} }));
beforeEach(() => {
  vi.clearAllMocks();
  integrationsApi.getSendingPreferences.mockResolvedValue({ provider: "gmail" });
  integrationsApi.getYahooStatus.mockResolvedValue({ connected: false });
  integrationsApi.getSheetsStatus.mockResolvedValue({ connected: false });
  integrationsApi.getGmailStatus.mockResolvedValue({ connected: true, email: "sales@example.com" });
  integrationsApi.getGoDaddyStatus.mockResolvedValue({ connected: true });
  integrationsApi.getZohoStatus.mockResolvedValue({ connected: false });
});
afterEach(cleanup);
test("integration cards load without removed sender controls or preferences requests", async () => {
  render(<IntegrationsPage />);
  await waitFor(() => expect(integrationsApi.getGmailStatus).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(document.querySelectorAll(".integration-connected-badge")).toHaveLength(2));
  expect(integrationsApi.getZohoStatus).toHaveBeenCalledTimes(1);
  expect(integrationsApi.getGoDaddyStatus).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("combobox", { name: "Default sending account" })).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "Gmail sender name" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Save sender name" })).not.toBeInTheDocument();
  expect(integrationsApi.getSendingPreferences).not.toHaveBeenCalled();
  expect(integrationsApi.saveSendingPreferences).not.toHaveBeenCalled();
});


test("connected accounts show real emails and Manage reveals disconnect", async () => {
  render(<IntegrationsPage />);
  expect(await screen.findByText("sales@example.com")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: "Manage" })[0]);
  expect(screen.getByRole("button", { name: "Disconnect Gmail" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Open help documentation/ })).toHaveAttribute("href", "https://support.google.com/mail");
  fireEvent.click(screen.getByRole("button", { name: "Help" }));
  expect(screen.getByRole("dialog", { name: "Connect your email account" })).toBeInTheDocument();
});

test("search, category and list controls work with the grouped card layout", async () => {
  render(<IntegrationsPage />);
  await screen.findByText("sales@example.com");
  fireEvent.change(screen.getByRole("textbox", { name: "Search integrations" }), { target: { value: "Zoho" } });
  expect(screen.getByRole("heading", { name: "Zoho Mail" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Gmail" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "List view" }));
  expect(document.querySelector(".integration-tiles.is-list")).not.toBeNull();
});


test("Yahoo connects with an App Password and moves into connected accounts", async () => {
  integrationsApi.connectYahoo.mockResolvedValue({ success: true });
  render(<IntegrationsPage />);
  const heading = await screen.findByRole("heading", { name: "Yahoo Mail" });
  fireEvent.click(heading.closest("article").querySelector("button"));
  expect(screen.getByRole("dialog", { name: "Connect Yahoo Mail" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "person@yahoo.com" } });
  fireEvent.change(screen.getByLabelText("App Password"), { target: { value: "generated-app-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect Mailbox" }));
  await waitFor(() => expect(integrationsApi.connectYahoo).toHaveBeenCalledWith({ email: "person@yahoo.com", password: "generated-app-password", senderName: "" }));
  expect(await screen.findByText("person@yahoo.com")).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("Google Sheets shows its real sync status, sheet link and manual sync action", async () => {
  integrationsApi.getSheetsStatus.mockResolvedValue({ connected: true, email: "sheet@example.com", spreadsheetUrl: "https://docs.google.com/spreadsheets/d/owned-sheet/edit", lastSyncedAt: "2026-10-23T10:00:00Z", rowCount: 8 });
  integrationsApi.syncSheets.mockResolvedValue({ success: true, message: "Tracking report synced to Google Sheets." });
  render(<IntegrationsPage />);
  expect(await screen.findByText("sheet@example.com")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Open Sheet/ })).toHaveAttribute("href", "https://docs.google.com/spreadsheets/d/owned-sheet/edit");
  expect(screen.getByText(/8 deliveries/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Sync Now" }));
  await waitFor(() => expect(integrationsApi.syncSheets).toHaveBeenCalledTimes(1));
  expect(await screen.findByText("Tracking report synced to Google Sheets.")).toBeInTheDocument();
});

test("Google Sheets is available in Productivity and disconnect keeps the sheet", async () => {
  integrationsApi.getSheetsStatus.mockResolvedValue({ connected: true, email: "sheet@example.com" });
  integrationsApi.disconnectSheets.mockResolvedValue({ success: true });
  render(<IntegrationsPage />);
  await screen.findByText("sheet@example.com");
  fireEvent.click(screen.getByRole("button", { name: "Productivity" }));
  fireEvent.click(screen.getByRole("button", { name: "Manage" }));
  fireEvent.click(screen.getByRole("button", { name: "Disconnect Google Sheets" }));
  await waitFor(() => expect(integrationsApi.disconnectSheets).toHaveBeenCalledTimes(1));
  expect(await screen.findByText(/Your spreadsheet is kept in Google Drive/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Google Sheets" })).toBeInTheDocument();
});
