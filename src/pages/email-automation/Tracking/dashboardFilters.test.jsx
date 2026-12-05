import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { TrackingPage } from "./index";
import { trackingApi } from "../../../api/tracking.api";
vi.mock("../../../api/tracking.api", () => ({ trackingApi: { report: vi.fn(), personalReport: vi.fn() } }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => false }) }));
vi.mock("../../../hooks/useAutoRefresh", () => ({ useAutoRefresh: () => {} }));
beforeEach(() => { vi.clearAllMocks(); for (const fn of Object.values(trackingApi)) fn.mockResolvedValue({ data: [], pagination: { total: 0 }, filterOptions: {} }); });
afterEach(cleanup);
test("Total Mails tracking view carries dashboard user and period and can reset", async () => {
  render(<TrackingPage initialFilters={{ userId: "owner", startDate: "2026-10-01", endDate: "2026-10-21" }} />);
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalled());
  let params = new URLSearchParams(trackingApi.report.mock.calls[0][0].slice(1));
  expect(params.get("userId")).toBe("owner"); expect(params.get("startDate")).toBe("2026-10-01"); expect(params.get("endDate")).toBe("2026-10-21");
  expect(screen.getByRole("heading", { name: "All Tracking Report" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalledTimes(2));
  params = new URLSearchParams(trackingApi.report.mock.calls[1][0].slice(1));
  expect(params.has("startDate")).toBe(false); expect(params.has("userId")).toBe(false);
});
test("personal tracking never forwards another owner's dashboard filter", async () => {
  render(<TrackingPage personal initialFilters={{ userId: "other-owner", startDate: "2026-10-21" }} />);
  await waitFor(() => expect(trackingApi.personalReport).toHaveBeenCalled());
  const params = new URLSearchParams(trackingApi.personalReport.mock.calls[0][0].slice(1));
  expect(params.has("userId")).toBe(false); expect(params.get("startDate")).toBe("2026-10-21");
});
test("Pending route retains its status after reset and further filtering", async () => {
  render(<TrackingPage fixedStatus="Pending" title="Pending Tracking Report" initialFilters={{ userId: "owner", startDate: "2026-10-21" }} />);
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalled());
  expect(screen.getByRole("heading", { name: "Pending Tracking Report" })).toBeInTheDocument();
  expect(new URLSearchParams(trackingApi.report.mock.calls[0][0].slice(1)).get("status")).toBe("Pending");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalledTimes(2));
  expect(new URLSearchParams(trackingApi.report.mock.calls[1][0].slice(1)).get("status")).toBe("Pending");
  fireEvent.change(screen.getByPlaceholderText("Search lead name, email, subject..."), { target: { value: "lead@example.com" } });
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalledTimes(3));
  expect(new URLSearchParams(trackingApi.report.mock.calls[2][0].slice(1)).get("status")).toBe("Pending");
});
test.each(["Sent", "Opened", "Replied", "Interested", "Failed"])("%s card keeps its status filter on reset", async status => {
  render(<TrackingPage fixedStatus={status} title={`${status} Tracking Report`} initialFilters={{ userId: "owner" }} />);
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalled());
  expect(new URLSearchParams(trackingApi.report.mock.calls[0][0].slice(1)).get("status")).toBe(status);
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(trackingApi.report).toHaveBeenCalledTimes(2));
  expect(new URLSearchParams(trackingApi.report.mock.calls[1][0].slice(1)).get("status")).toBe(status);
});
test("QR report uses Tracking Report table and shows actual scan counts", async () => {
  const loader = vi.fn().mockResolvedValue({ data: [{ lead_name: "Company QR", lead_email: "https://example.com", status_badge: "QR Scanned", qr_scans: 7 }], pagination: { total: 1 } });
  render(<TrackingPage activityKind="qr-scans" fixedStatus="QR Scanned" title="QR Scans Tracking Report" reportLoader={loader} />);
  expect(await screen.findByText("Company QR")).toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "QR Scans" })).toBeInTheDocument();
  expect(screen.getByRole("cell", { name: "7" })).toBeInTheDocument();
  expect(trackingApi.report).not.toHaveBeenCalled();
});
test("a slow old request cannot overwrite the Failed report's newer filtered result", async () => {
  let finishOld;
  const loader = vi.fn().mockImplementationOnce(() => new Promise(resolve => { finishOld = resolve; }))
    .mockResolvedValue({ data: [{ lead_name: "Failed Lead", lead_email: "failed@example.com", status_badge: "Failed", error_message: "Mailbox unavailable" }], pagination: { total: 1 } });
  render(<TrackingPage fixedStatus="Failed" title="Failed Tracking Report" reportLoader={loader} />);
  fireEvent.change(screen.getByPlaceholderText("Search lead name, email, subject..."), { target: { value: "failed" } });
  expect(await screen.findByText("failed@example.com")).toBeInTheDocument();
  expect(screen.getByText("Mailbox unavailable")).toBeInTheDocument();
  finishOld({ data: [], pagination: { total: 0 } });
  await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
  expect(screen.getByText("failed@example.com")).toBeInTheDocument();
});
test("absent social buttons show dashes while an included unclicked button shows zero", async () => {
  const loader = vi.fn().mockResolvedValue({ data: [{ lead_name: "Ana", lead_email: "ana@example.com", status_badge: "Sent", whatsapp_clicks: 0, instagram_clicks: null, facebook_messenger_clicks: null, threads_clicks: null }], pagination: { total: 1 } });
  render(<TrackingPage reportLoader={loader} />);
  expect(await screen.findByText("ana@example.com")).toBeInTheDocument();
  for (const network of ["instagram", "facebook", "threads"]) expect(screen.getByLabelText(`${network} button not included`)).toHaveTextContent("—");
  expect(screen.queryByLabelText("whatsapp button not included")).not.toBeInTheDocument();
  expect(document.querySelector(".network-count.whatsapp b")).toHaveTextContent("0");
});
