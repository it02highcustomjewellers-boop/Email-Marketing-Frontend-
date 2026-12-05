import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SequencesPage } from "./SequencesPage";
import { sequencesApi } from "../../../api/sequences.api";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async importOriginal => ({ ...await importOriginal(), useNavigate: () => navigate }));
vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock("../../../api/sequences.api", () => ({ sequencesApi: { list: vi.fn(), listMine: vi.fn() } }));
beforeEach(() => { vi.clearAllMocks(); sequencesApi.list.mockResolvedValue({ data: [] }); sequencesApi.listMine.mockResolvedValue({ data: [] }); });
afterEach(cleanup);

test("personal and admin tables request lightweight summaries", async () => {
  const view = render(<MemoryRouter><SequencesPage master /></MemoryRouter>);
  await waitFor(() => expect(sequencesApi.listMine).toHaveBeenCalledWith(expect.stringContaining("summary=true"), expect.objectContaining({ signal: expect.any(AbortSignal) })));
  view.unmount();
  render(<MemoryRouter><SequencesPage /></MemoryRouter>);
  await waitFor(() => expect(sequencesApi.list).toHaveBeenCalledWith(expect.stringContaining("summary=true"), expect.any(Object)));
});

test("server content search results remain visible even when the subject does not match", async () => {
  sequencesApi.listMine.mockResolvedValue({ data: [{ _id: "s1", subject: "Jewellery enquiry", status: "active", createdAt: "2026-10-14" }] });
  render(<MemoryRouter><SequencesPage master /></MemoryRouter>);
  await screen.findByText("Jewellery enquiry");
  fireEvent.change(screen.getByPlaceholderText("Search by subject, content or keywords..."), { target: { value: "diamond" } });
  await waitFor(() => expect(sequencesApi.listMine).toHaveBeenLastCalledWith(expect.stringContaining("search=diamond"), expect.any(Object)));
  expect(screen.getByText("Jewellery enquiry")).toBeInTheDocument();
});

test("edit retrieves the full sequence before opening the editor", async () => {
  const summary = { _id: "s1", subject: "Saved sequence", createdAt: "2026-10-14" };
  const full = { ...summary, content: "Original body", heroImage: { url: "data:image/png;base64,original" } };
  sequencesApi.listMine.mockImplementation(async params => ({ data: [params.includes("sequenceId=") ? full : summary] }));
  render(<MemoryRouter><SequencesPage master /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "Edit Saved sequence" }));
  await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.any(String), { state: { editSequence: full } }));
});

test("fetch errors show an actionable retry instead of silently showing an empty list", async () => {
  sequencesApi.listMine.mockRejectedValueOnce(new Error("Database unavailable"));
  render(<MemoryRouter><SequencesPage master /></MemoryRouter>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() => expect(sequencesApi.listMine).toHaveBeenCalledTimes(2));
});

test("view loads the saved email into the shared preview and supports device switching and close", async () => {
  const summary = { _id: "s1", subject: "Preview email", createdAt: "2026-10-14" };
  const full = { ...summary, content: "<p>Saved email body</p>", brand: { logoUrl: "https://example.com/logo.png", logoPosition: "left" }, actionLinks: { links: [{ name: "Instagram", url: "https://instagram.com/test" }] } };
  sequencesApi.listMine.mockImplementation(async params => ({ data: [params.includes("sequenceId=") ? full : summary] }));
  render(<MemoryRouter><SequencesPage master /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: "View Preview email" }));
  expect(await screen.findByText("Saved email body")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Sequence Preview" })).toBeInTheDocument();
  expect(screen.queryByText("Live preview updates as you type")).not.toBeInTheDocument();
  expect(screen.getByAltText("Company logo").parentElement).toHaveStyle({ textAlign: "left" });
  expect(screen.getByRole("link", { name: "Follow on Instagram" })).toHaveAttribute("href", "https://instagram.com/test");
  fireEvent.click(screen.getByRole("button", { name: "Desktop" }));
  expect(document.querySelector(".live-preview-card.desktop-mode")).not.toBeNull();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(navigate).not.toHaveBeenCalled();
});
