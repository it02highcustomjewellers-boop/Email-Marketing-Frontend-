import { render, screen, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DashboardMailTrackingPage } from "./DashboardMailTrackingPage";
import { dashboardApi } from "../../../api/dashboard.api";
import { dashboardReports } from "./dashboardReports";
vi.mock("../../../api/dashboard.api", () => ({ dashboardApi: { summary: vi.fn() } }));
vi.mock("../../../hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "Administrator" } }) }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => false }) }));
vi.mock("../../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
beforeEach(() => { vi.clearAllMocks(); dashboardApi.summary.mockResolvedValue({ leads: [{ _id: "delivery", email: "lead@example.com", firstName: "Ana", subject: "Hello Ana", status: "sent", step: 1, businessType: "B2B", clicks: 2, qrScans: 3 }], total: 1, filterOptions: {} }); });
afterEach(cleanup);

test("dashboard report displays detected bot activity and its reason", async () => {
  dashboardApi.summary.mockResolvedValue({ leads: [{ _id: "delivery", email: "lead@example.com", status: "sent", bot_activity: { openCount: 2, clickCount: 0, openReason: "HTTP client user-agent" } }], total: 1 });
  render(<MemoryRouter><DashboardMailTrackingPage /></MemoryRouter>);
  expect(await screen.findByText("Detected · 2")).toHaveAttribute("title", "HTTP client user-agent");
  expect(screen.getByText("0 detected")).toHaveAttribute("title", expect.stringContaining("does not confirm human"));
  expect(screen.getByRole("columnheader", { name: "Bot Opens" })).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Bot Clicks" })).toBeInTheDocument();
});
test.each(Object.entries(dashboardReports).filter(([, config]) => config.kind !== "lead"))("%s tracking UI uses the card's scoped data source", async (report, config) => {
  render(<MemoryRouter initialEntries={[`${config.path}?userId=owner&startDate=2026-10-21&endDate=2026-10-21`]}><DashboardMailTrackingPage report={report} status={report === "pending" ? "Pending" : config.status || ""} label={config.label} activityKind={["qr", "click"].includes(config.kind) ? report : ""} /></MemoryRouter>);
  expect(await screen.findByText("lead@example.com")).toBeInTheDocument();
  const params = new URLSearchParams(dashboardApi.summary.mock.calls[0][0].slice(1));
  expect(params.get("list")).toBe(report); expect(params.get("userId")).toBe("owner");
  expect(params.get("startDate")).toBe("2026-10-21"); expect(params.get("endDate")).toBe("2026-10-21");
  expect(screen.getByText("Hello Ana")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText("Showing 1 to 1 of 1 entries")).toBeInTheDocument());
});

test("dashboard step, variant and business filters reach the pending report", async () => {
  render(<MemoryRouter initialEntries={["/dashboard/pending?step=2&variant=A&businessType=B2B"]}><DashboardMailTrackingPage report="pending" status="Pending" /></MemoryRouter>);
  await screen.findByText("lead@example.com");
  const params = new URLSearchParams(dashboardApi.summary.mock.calls[0][0].slice(1));
  expect(params.get("step")).toBe("2");
  expect(params.get("variant")).toBe("A");
  expect(params.get("businessType")).toBe("B2B");
  expect(screen.getByText(/Pending includes queued emails/)).toBeInTheDocument();
});
